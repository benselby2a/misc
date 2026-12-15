"""Builds index.html: a slot-car box-cover style map of a 5k run from Wattleton Road, Beaconsfield.
Street geometry: OpenStreetMap contributors (ODbL), fetched via Nominatim -> streets.json / wat.json."""
import json,math,heapq,collections,sys
HERE=__file__.rsplit('/',1)[0]
streets=json.load(open(HERE+'/data/streets.json'));wat=json.load(open(HERE+'/data/wattleton.json'))
ways=[]
for n,l in streets.items():
    for x in l:
        if x['geojson']['type']=='LineString':ways.append((x['name'],x['geojson']['coordinates']))
for x in wat:ways.append(('Wattleton Road',x['geojson']['coordinates']))
def d(a,b):
    la=math.radians((a[1]+b[1])/2);return math.hypot((a[0]-b[0])*111320*math.cos(la),(a[1]-b[1])*110574)
adj=collections.defaultdict(list)
for nm,c in ways:
    for a,b in zip(c,c[1:]):
        a=tuple(a);b=tuple(b);L=d(a,b);adj[a].append((b,L,nm));adj[b].append((a,L,nm))
ends=[n for n in adj if len(adj[n])==1]   # bridge tiny gaps in the source data (same junction)
for i,a in enumerate(ends):
    for b in ends[i+1:]:
        if 0<d(a,b)<45:
            L=d(a,b);adj[a].append((b,L,'link'));adj[b].append((a,L,'link'))
nodes=list(adj)
near=lambda p:min(nodes,key=lambda n:d(n,p))
def sp(a,b):
    D={a:0};P={};q=[(0,a)]
    while q:
        c,u=heapq.heappop(q)
        if u==b:break
        if c>D[u]:continue
        for v,L,nm in adj[u]:
            if c+L<D.get(v,1e18):D[v]=c+L;P[v]=(u,nm);heapq.heappush(q,(c+L,v))
    p=[b]
    while p[-1]!=a:p.append(P[p[-1]][0])
    return p[::-1]
def plen(p):return sum(d(a,b) for a,b in zip(p,p[1:]))
# ---- route (chosen with the runner; see README): HP9 1TS -> Walkwood Rise roundabout and back -> A40 west ->
# Burkes Rd -> left Ellwood Rd -> Burgess Wood Rd S -> North Drive -> Cherry Tree Rd -> Holtspur Top Lane -> A40 east -> home
R=json.load(open(HERE+'/data/route.json'))
path=[tuple(p) for p in R['path']];segnames=R['names']
plen=lambda p:sum(d(a,b) for a,b in zip(p,p[1:]))
total=plen(path);print('total m',round(total),file=sys.stderr)
# ---- repeated edges (out-and-back) -> offset so they draw as two side-by-side lanes
cnt=collections.Counter(frozenset((a,b)) for a,b in zip(path,path[1:]))
# ---- project + densify
lat0=51.604;kx=111320*math.cos(math.radians(lat0));ky=110574
pr=lambda p:((p[0]+0.64)*kx,-(p[1]-lat0)*ky)
pts=[];rep=[];names=[]
# lane slots: every pass over a stretch of road gets its own strip, spread evenly across the road;
# strips running the same way as the first pass sit on its right, the others on the left (right-hand traffic)
import os
_ORDER=os.environ.get('LANE_ORDER','fwd')
_passes=collections.defaultdict(list)
for si,(a,b) in enumerate(zip(path,path[1:])):_passes[frozenset((a,b))].append(si)
lane={}
for key,sis in _passes.items():
    k=len(sis)
    if k<2:lane[sis[0]]=0.0;continue
    a0,b0=path[sis[0]],path[sis[0]+1]
    dr={si:(1 if (path[si],path[si+1])==(a0,b0) else -1) for si in sis}
    backs=[si for si in sis if dr[si]<0];fwds=[si for si in sis if dr[si]>0]
    if _ORDER=='rev':backs=backs[::-1]
    posn=[j-(k-1)/2 for j in range(k)]
    for si,pz in zip(backs+fwds,posn):lane[si]=pz*dr[si]
for si,(a,b) in enumerate(zip(path,path[1:])):
    A=pr(a);B=pr(b);n=max(1,int(d(a,b)//6))
    nm=segnames[si]
    for i in range(n):
        pts.append((A[0]+(B[0]-A[0])*i/n,A[1]+(B[1]-A[1])*i/n));rep.append(lane[si]);names.append(nm)
pts.append(pr(path[-1]));rep.append(rep[-1]);names.append(names[-1])
N=len(pts)
# keep every direction of an out-and-back on its own side of the road (right of travel, which keeps the strips from crossing at the junctions),
# far enough apart that the two tracks read as separate strips: ~half a track width + gap, in canvas px
_mw,_mh=((1000,690) if len(sys.argv)>1 else (610,520))
_xs=[p[0] for p in pts];_ys=[p[1] for p in pts]
_sc=min(_mw/(max(_xs)-min(_xs)),_mh/(max(_ys)-min(_ys)))
OFF=(66.0 if len(sys.argv)>1 else 34.0)/_sc   # distance between neighbouring strips
off=[]
for i in range(N):
    a=pts[max(0,i-2)];b=pts[min(N-1,i+2)];dx,dy=b[0]-a[0],b[1]-a[1];h=math.hypot(dx,dy) or 1
    nx,ny=-dy/h,dx/h  # right-hand normal in y-down coords
    fe=min(1,i/12,(N-1-i)/12)   # lanes merge into one strip at the start/finish so the loop closes without crossing
    off.append((nx*OFF*rep[i]*fe,ny*OFF*rep[i]*fe))
def smooth(v,w):
    out=[]
    for i in range(len(v)):
        lo=max(0,i-w);hi=min(len(v)-1,i+w);k=hi-lo+1
        out.append((sum(x[0] for x in v[lo:hi+1])/k,sum(x[1] for x in v[lo:hi+1])/k))
    return out
off=smooth(off,10)
tr=[(p[0]+o[0],p[1]+o[1]) for p,o in zip(pts,off)]
# cut inside-of-corner swallowtail loops: where the offset curve crosses itself within a short run, snap that run to the crossing point
def _x(p,q,r,s):
    d1=(q[0]-p[0],q[1]-p[1]);d2=(s[0]-r[0],s[1]-r[1]);den=d1[0]*d2[1]-d1[1]*d2[0]
    if abs(den)<1e-12:return None
    t=((r[0]-p[0])*d2[1]-(r[1]-p[1])*d2[0])/den;u=((r[0]-p[0])*d1[1]-(r[1]-p[1])*d1[0])/den
    return (p[0]+t*d1[0],p[1]+t*d1[1]) if 0<=t<=1 and 0<=u<=1 else None
_i=0;_cut=0
while _i<len(tr)-3:
    for _j in range(min(len(tr)-2,_i+60),_i+1,-1):
        _p=_x(tr[_i],tr[_i+1],tr[_j],tr[_j+1])
        if _p:
            for _k in range(_i+1,_j+1):tr[_k]=_p
            _i=_j;_cut+=1;break
    _i+=1
print('loops cut',_cut,file=sys.stderr)
tr=smooth(tr,3);tr[-1]=tr[0]
# cumulative distance (along centreline)
cum=[0]
for a,b in zip(pts,pts[1:]):cum.append(cum[-1]+math.hypot(a[0]-b[0],a[1]-b[1]))
# ---- fit to canvas
xs=[p[0] for p in tr];ys=[p[1] for p in tr]
WIDE=len(sys.argv)>1
MAPX,MAPY,MAPW,MAPH=(60,110,1000,690) if WIDE else (50,205,610,520)
sc=min(MAPW/(max(xs)-min(xs)),MAPH/(max(ys)-min(ys)))
ox=MAPX+(MAPW-(max(xs)-min(xs))*sc)/2-min(xs)*sc;oy=MAPY+(MAPH-(max(ys)-min(ys))*sc)/2-min(ys)*sc
T=lambda p:(p[0]*sc+ox,p[1]*sc+oy)
sp_=[T(p) for p in tr]
def pathd(P):return "M"+" L".join(f"{x:.1f},{y:.1f}" for x,y in P[::2]+[P[-1]])
def at(dist):
    i=min(range(N),key=lambda k:abs(cum[k]-dist));return i
def tang(i):
    a=sp_[max(0,i-4)];b=sp_[min(N-1,i+4)];return math.degrees(math.atan2(b[1]-a[1],b[0]-a[0]))
# distance markers
marks=[]
for km in range(1,5):
    i=at(km*1000);marks.append((km,)+sp_[i]+(tang(i),))
# street labels: pick middle of the longest run per street name
runs=collections.defaultdict(list)
for i,nm in enumerate(names):runs[nm].append(i)
labels=[]
for nm,idx in runs.items():
    if nm in('link','Cromerton Close','Broad Lane'):continue
    mid=idx[len(idx)//3] if nm in('Station Road','Wattleton Road') else idx[len(idx)//2];labels.append((nm,)+sp_[mid]+(tang(mid),len(idx)))
json.dump({'pts':[[round(x,1),round(y,1)] for x,y in sp_],'names':names,'tf':[sc,ox,oy,lat0],'track':pathd(sp_),'marks':marks,'labels':labels,'start':sp_[0],'startang':tang(2),'total':total,
           'poi':{k:T(pr(v)) for k,v in {
 'Roundabout':(-0.6555,51.6023),'Ellwood':(-0.6579,51.6028),'Holtspur':(-0.6670,51.6030)}.items()}},
 open(HERE+('/layout_wide.json' if WIDE else '/layout.json'),'w'))
