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
# ---- key points
# Start: postcode HP9 1TS (centroid -0.65386,51.59945), snapped to Wattleton Road.
START=near((-0.65386,51.59945))
W=near((-0.6564,51.6001))                     # west end of Wattleton Road in the OSM extract
A=near((-0.6567683,51.5991568))               # nearest A40 (Wycombe End) vertex; the two meet in reality
adj[W].append((A,d(W,A),'link'));adj[A].append((W,d(W,A),'link'))
J=near((-0.63866,51.6042)); L1=near((-0.6370,51.6018)); L2=near((-0.6320,51.6025))
L3=near((-0.6333,51.6051)); C=near((-0.6409,51.6068))
def chain(way):
    p=[]
    for x,y in zip(way,way[1:]):
        s_=sp(x,y);p+=s_ if not p else s_[1:]
    return p
a_=chain([START,J,C]); b_=chain([C,L3,L2,L1,A,W,START])
mx=sp(C,near((-0.6305,51.6120)))
need=(5000-plen(a_)-plen(b_))/2
spur=[C];acc=0
for x,y in zip(mx,mx[1:]):
    seg=d(x,y)
    if acc+seg>=need:
        t=(need-acc)/seg;spur.append((x[0]+(y[0]-x[0])*t,x[1]+(y[1]-x[1])*t));break
    acc+=seg;spur.append(y)
path=a_+spur[1:]+list(reversed(spur))[1:]+b_[1:]
total=plen(path);print('total m',round(total),'spur',round(need),file=sys.stderr)
# ---- repeated edges (out-and-back) -> offset so they draw as two side-by-side lanes
cnt=collections.Counter(frozenset((a,b)) for a,b in zip(path,path[1:]))
# ---- project + densify
lat0=51.604;kx=111320*math.cos(math.radians(lat0));ky=110574
pr=lambda p:((p[0]+0.64)*kx,-(p[1]-lat0)*ky)
pts=[];rep=[];names=[]
for a,b in zip(path,path[1:]):
    A=pr(a);B=pr(b);n=max(1,int(d(a,b)//6))
    nm=([x[2] for x in adj[a] if x[0]==b] or [x[2] for x in adj[b] if x[0]==a] or ['Maxwell Road'])[0]
    for i in range(n):
        pts.append((A[0]+(B[0]-A[0])*i/n,A[1]+(B[1]-A[1])*i/n));rep.append(cnt[frozenset((a,b))]>1);names.append(nm)
pts.append(pr(path[-1]));rep.append(rep[-1]);names.append(names[-1])
N=len(pts);OFF=11.0 if len(sys.argv)>1 else 7.0
off=[]
for i in range(N):
    a=pts[max(0,i-2)];b=pts[min(N-1,i+2)];dx,dy=b[0]-a[0],b[1]-a[1];h=math.hypot(dx,dy) or 1
    nx,ny=-dy/h,dx/h  # right-hand normal in y-down coords
    off.append((nx*OFF*rep[i],ny*OFF*rep[i]))
def smooth(v,w):
    out=[]
    for i in range(len(v)):
        lo=max(0,i-w);hi=min(len(v)-1,i+w);k=hi-lo+1
        out.append((sum(x[0] for x in v[lo:hi+1])/k,sum(x[1] for x in v[lo:hi+1])/k))
    return out
off=smooth(off,10)
tr=[(p[0]+o[0],p[1]+o[1]) for p,o in zip(pts,off)]
tr=smooth(tr,3);tr[-1]=tr[0]
# cumulative distance (along centreline)
cum=[0]
for a,b in zip(pts,pts[1:]):cum.append(cum[-1]+math.hypot(a[0]-b[0],a[1]-b[1]))
# ---- fit to canvas
xs=[p[0] for p in tr];ys=[p[1] for p in tr]
WIDE=len(sys.argv)>1
MAPX,MAPY,MAPW,MAPH=(80,110,1040,690) if WIDE else (60,200,700,520)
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
    if nm=='link' or nm=='Shepherds Lane':continue
    mid=idx[len(idx)//3] if nm in('Station Road','Wattleton Road') else idx[len(idx)//2];labels.append((nm,)+sp_[mid]+(tang(mid),len(idx)))
json.dump({'tf':[sc,ox,oy,lat0],'track':pathd(sp_),'marks':marks,'labels':labels,'start':sp_[0],'startang':tang(2),'total':total,
           'poi':{k:T(pr(v)) for k,v in {
 'Beaconsfield School':(-0.6412,51.6031),'High School':(-0.6462,51.6046),'Old Town':(-0.6366,51.6015)}.items()}},
 open(HERE+('/layout_wide.json' if WIDE else '/layout.json'),'w'))
