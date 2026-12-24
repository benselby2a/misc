import json,math,random,re
H=__file__.rsplit('/',1)[0]
L=json.load(open(H+'/layout_wide.json'))
track=L['track'];sx,sy=L['start'];ang=L['startang']
tp=[tuple(map(float,m)) for m in re.findall(r'(-?[\d.]+),(-?[\d.]+)',track)]
def far(x,y,m):return all(math.hypot(x-a,y-b)>m for a,b in tp[::3])
o=[];a=o.append
sc_,ox_,oy_,lat0_=L['tf'];kx_=111320*math.cos(math.radians(lat0_));ky_=110574
def proj(p):return ((p[0]+0.64)*kx_*sc_+ox_,-(p[1]-lat0_)*ky_*sc_+oy_)
def basemap():
    out=['<g fill="none" stroke-linecap="round" stroke-linejoin="round">'];ways=json.load(open(H+'/data/roads.json'))+json.load(open(H+'/data/roads_west.json'))
    for lay in (0,1):
      for w in ways:
        pts=" ".join("%.1f,%.1f"%proj(c) for c in w['c'])
        if w['k']=='railway':
            if lay:out.append(f'<polyline points="{pts}" stroke="#fff" stroke-opacity=".28" stroke-width="3" stroke-dasharray="2 7"/>')
        elif w['t'] in('footway','path','cycleway','track','pedestrian'):
            if lay:out.append(f'<polyline points="{pts}" stroke="#fff" stroke-opacity=".2" stroke-width="1.5" stroke-dasharray="3 4"/>')
        else:
            big=w['t'] in('trunk','primary','motorway','secondary');wd=9 if big else 6
            if lay==0:out.append(f'<polyline points="{pts}" stroke="#1f5a22" stroke-opacity=".45" stroke-width="{wd+2.5}"/>')
            else:out.append(f'<polyline points="{pts}" stroke="#efe8cf" stroke-opacity="{.8 if big else .62}" stroke-width="{wd}"/>')
    out.append('</g>');return "".join(out)
a('''<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8">
<link rel="icon" href="favicon.svg" type="image/svg+xml"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Beaconsfield Speedway – 5K from Wattleton Road</title>
<meta name="claude:search" content="A full-screen slot-car style race track map of a 5 km running route, with red and white kerbs, crash barriers, kilometre markers, a start/finish gantry and two toy cars lapping the circuit. Styled like a retro rally-set box lid. Also known as a route map poster or toy race track layout.">
<link href="https://fonts.googleapis.com/css2?family=Michroma&display=swap" rel="stylesheet">
<style>
html,body{margin:0;height:100%;background:#173d1b;overflow:hidden;overscroll-behavior:none;touch-action:none}
#board{position:fixed;left:0;right:0;top:var(--bh);bottom:0;width:100vw;height:calc(100vh - var(--bh));display:block;touch-action:none;cursor:grab;user-select:none}#board.drag{cursor:grabbing}
:root{--bh:62px}
#bar{position:fixed;left:0;right:0;top:0;z-index:4;background:#0b0b0e;border-bottom:5px solid #d3171b;box-sizing:border-box;display:flex;align-items:stretch;gap:22px;padding:8px 14px 8px 18px;box-shadow:0 4px 14px #0009;color:#fff;font-family:Arial,sans-serif}
#bar .c1{flex:none;display:flex;flex-direction:column;justify-content:center;gap:6px}
#bar .ttl{display:flex;flex-direction:column;line-height:1.08;transform:skewX(-10deg);background:linear-gradient(#fff 0,#cfd6e0 45%,#6c7686 50%,#e8edf4 62%,#fff 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(2px 2px 0 #000)}
#bar .ttl span:first-child{font-size:clamp(15px,1.7vw,22px)}#bar .ttl span:last-child{font-size:clamp(22px,2.5vw,33px)}
#bar .sub{background:#1b3f9a;color:#ffd400;font-style:italic;font-size:clamp(10px,1.05vw,14px);padding:6px 12px;border-top:3px solid #d3171b;white-space:nowrap;transform:skewX(-10deg)}
#bar .c2{flex:none;display:flex;flex-direction:column;justify-content:center;gap:4px}#bar .lap{color:#ffd400;font:400 14px Michroma,Arial Black,sans-serif}
#bar ul{margin:0;padding:0;list-style:none;columns:2;column-gap:18px;font-weight:700;font-size:13.5px;line-height:1.4;white-space:nowrap}#bar li:before{content:"● "}
#bar .c3{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:3px;border-left:3px solid #d3171b;padding-left:18px}
#bar .c3 p{margin:0}#bar .rt{font-weight:700;font-size:13px;color:#ccc;line-height:1.35}#bar .a40{color:#ffd400;font-weight:700;font-size:13px}#bar .cr{color:#999;font-size:10.5px}
#bar .c4{flex:none;display:flex;align-items:center;gap:14px;margin-right:96px}#bar .cmp{width:42px;height:46px}
#bar .bdg{width:78px;height:78px;border-radius:50%;background:#ffd400;border:5px solid #d3171b;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#111}#bar .bdg i{font:900 italic 30px/1 Arial Black,Arial;color:#d3171b}#bar .bdg small{font:900 8.5px Arial;margin-top:1px}
#more{position:fixed;left:0;right:0;top:var(--bh);max-height:60vh;overflow:auto;z-index:4;background:#0b0b0ef0;color:#ddd;font:600 14px/1.45 Arial,sans-serif;padding:10px 20px;border-bottom:4px solid #d3171b;display:none}#more p{margin:3px 0}#more .cr{color:#999;font-size:11px}body.showinfo #more{display:block}
@media(max-width:1250px){#bar .c3{display:none}#bar .c4{margin-left:auto}}@media(max-width:860px){#bar .c2,#bar .c4 .cmp{display:none}}@media(max-width:560px){#bar .c4{display:none}#bar .sub{display:none}}
.ctl{position:fixed;z-index:5;background:#ffd400;color:#111;border:3px solid #111;border-radius:6px;font:900 18px "Arial Black",Arial,sans-serif;width:42px;height:42px;cursor:pointer;box-shadow:0 3px 8px #0008;padding:0}
#info{width:auto;font-size:12px;padding:0 12px;letter-spacing:.08em;height:auto;padding:8px 12px;left:140px;bottom:12px}
#board .rline{display:none}#board.rv .rline{display:inline}#board.rv .gtrack,#board.rv .ftag,#board.rv .car{display:none}
#ctls{position:fixed;z-index:5;left:12px;top:calc(var(--bh) + 12px);display:flex;gap:8px;align-items:stretch}#ctls .ctl{position:static}#rv{width:auto;height:auto;padding:0 12px;font-size:12px;letter-spacing:.06em}
.f{font-family:"Michroma","Arial Black",Arial,sans-serif}
.lab{font:700 11.5px Arial,sans-serif;letter-spacing:.07em;text-transform:uppercase}
</style></head><body>
<svg id="board" viewBox="38 16 1110 868" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
<defs>
<pattern id="chk" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#111"/><rect x="8" y="8" width="8" height="8" fill="#111"/><rect x="8" width="8" height="8" fill="#fff"/><rect y="8" width="8" height="8" fill="#fff"/></pattern>
<pattern id="stripe" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)"><rect width="40" height="40" fill="#3f9a35"/><rect width="20" height="40" fill="#47a83b"/></pattern>
<linearGradient id="chrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#cfd6e0"/><stop offset=".5" stop-color="#6c7686"/><stop offset=".62" stop-color="#e8edf4"/><stop offset="1" stop-color="#fff"/></linearGradient>
<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-opacity=".5"/></filter>
</defs>
<rect width="1600" height="900" fill="url(#stripe)"/>''')
random.seed(11)
a('<defs><clipPath id="fr"><rect x="50" y="28" width="1086" height="844" rx="10"/></clipPath></defs><g id="realmap" clip-path="url(#fr)">'+basemap()+'</g>')
_HW=19.0
# the real road, drawn wide enough to surround every strip that runs along it (edges = the actual road line)
_C=L['pts'];_nT=len(tp);_ext=[]
for i in range(_nT):
    c=_C[min(len(_C)-1,2*i)];_ext.append(math.hypot(c[0]-tp[i][0],c[1]-tp[i][1]))
_cells={}
for i,c in enumerate(_C[::2][:_nT]):_cells.setdefault((int(c[0]//6),int(c[1]//6)),[]).append(i)
_W=[]
for i in range(_nT):
    c=_C[min(len(_C)-1,2*i)];m=0
    for gx in (-1,0,1):
        for gy in (-1,0,1):
            for j in _cells.get((int(c[0]//6)+gx,int(c[1]//6)+gy),()):
                cj=_C[min(len(_C)-1,2*j)]
                if (cj[0]-c[0])**2+(cj[1]-c[1])**2<36:m=max(m,_ext[j])
    _W.append(m+_HW)
_segs=[(_C[min(len(_C)-1,2*i)],_C[min(len(_C)-1,2*i+2)],_W[i]) for i in range(_nT-1)]
a('<g class="gtrack">')
a('<g fill="none" stroke-linecap="round">'+"".join(f'<line x1="{p1[0]:.1f}" y1="{p1[1]:.1f}" x2="{p2[0]:.1f}" y2="{p2[1]:.1f}" stroke="#4d3f22" stroke-opacity=".8" stroke-width="{2*w+3.5:.1f}"/>' for p1,p2,w in _segs)+"".join(f'<line x1="{p1[0]:.1f}" y1="{p1[1]:.1f}" x2="{p2[0]:.1f}" y2="{p2[1]:.1f}" stroke="#efe6c8" stroke-width="{2*w:.1f}"/>' for p1,p2,w in _segs)+'</g>')
# pond, hills, trees, away from the track
for (x,y,rx,ry) in [(150,760,60,30)]:
    if far(x,y,60):
        a(f'<ellipse cx="{x}" cy="{y}" rx="{rx+10}" ry="{ry+8}" fill="#8a7a5a"/><ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="#3a8fd0" stroke="#1d5f96" stroke-width="3"/>')
n=0
while n<170:
    x=random.uniform(62,1124);y=random.uniform(40,860)
    if far(x,y,42):
        r=random.uniform(7,14);n+=1
        a(f'<circle cx="{x+3:.0f}" cy="{y+4:.0f}" r="{r:.0f}" fill="#000" opacity=".18"/><circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.0f}" fill="#1f6a2a"/><circle cx="{x-r*.25:.0f}" cy="{y-r*.25:.0f}" r="{r*.55:.0f}" fill="#2f8a38"/>')
# TRACK: shadow, barrier, kerbs, tarmac, edge lines, slot line
for st,w,extra in [('#000',54,' opacity=".3" transform="translate(4,6)"'),('#9aa3ab',50,''),('#5d656d',50,' stroke-dasharray="2 14"'),('#fff',40,''),('#d3171b',40,' stroke-dasharray="14 14"'),('#25252a',31,''),('#f2f2f2',27,' stroke-width="1" '),]:
    pass
import sys;sys.path.insert(0,H)
from trackart import track_svg
_svg,_nk,_nx=track_svg(track,0.5);a(_svg);print('kerb runs',_nk,'crossovers',_nx)
a('</g>')
# route view: the road centreline highlighted with direction chevrons (hidden unless the ROUTE VIEW toggle is on)
_rl=L['pts'];_rp="M"+" L".join(f"{x:.1f},{y:.1f}" for x,y in _rl[::2]+[_rl[-1]])
_ch=[]
_acc=0
for _i in range(1,len(_rl)-1):
    _acc+=math.hypot(_rl[_i][0]-_rl[_i-1][0],_rl[_i][1]-_rl[_i-1][1])
    if _acc>=70:
        _acc=0;_a=_rl[max(0,_i-3)];_b=_rl[min(len(_rl)-1,_i+3)];_ch.append(f'<path transform="translate({_rl[_i][0]:.1f},{_rl[_i][1]:.1f}) rotate({math.degrees(math.atan2(_b[1]-_a[1],_b[0]-_a[0])):.0f})" d="M-5,-5 L4,0 L-5,5" fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>')
a(f'<g class="rline"><path d="{_rp}" fill="none" stroke="#111" stroke-opacity=".55" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="{_rp}" fill="none" stroke="#ffd400" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/>'+"".join(_ch)+'</g>')

p=L['poi']
# ---- labels: every label is a rotated rectangle; none may overlap the track, another label, a marker or the frame edge
SP=L['pts'];NM=L['names'][:len(SP)]
while len(NM)<len(SP):NM.append(NM[-1])
for i,nm in enumerate(NM):              # unnamed connectors take the name of the road they join
    if nm=='link':NM[i]=NM[i-1] if i and NM[i-1]!='link' else 'link'
for i in range(len(NM)-1,-1,-1):
    if NM[i]=='link' and i+1<len(NM):NM[i]=NM[i+1]
SHOW={'Wycombe End':'A40 Wycombe End'}
FR=(50,28,1136,872)
def poly(cx,cy,w,h,th,pad=0):
    c,s=math.cos(th),math.sin(th);w=w/2+pad;h=h/2+pad
    return [(cx+c*x-s*y,cy+s*x+c*y) for x,y in((-w,-h),(w,-h),(w,h),(-w,h))]
def sat(P,Q):
    for A in (P,Q):
        for k in range(4):
            ex=A[(k+1)%4][0]-A[k][0];ey=A[(k+1)%4][1]-A[k][1];nx,ny=-ey,ex
            a0=[nx*x+ny*y for x,y in P];b0=[nx*x+ny*y for x,y in Q]
            if max(a0)<min(b0) or max(b0)<min(a0):return False
    return True
_G={}
for x,y in tp:_G.setdefault((int(x//8),int(y//8)),[]).append((x,y))
def trackdist(x,y,lim):
    cx,cy=int(x//8),int(y//8);k=int(lim//8)+1;best=1e9
    for gx in range(cx-k,cx+k+1):
        for gy in range(cy-k,cy+k+1):
            for tx,ty in _G.get((gx,gy),()):
                d_=(x-tx)**2+(y-ty)**2
                if d_<best:best=d_
    return best**.5
OBST=[poly(x,y-4,80,44,0) for _,x,y,_ in L['marks']]
OBST.append(poly(sx-50,sy+60,206,54,0));OBST.append(poly(sx,sy,40,64,0))
for _n,(fx_,fy_,fdx,fdy) in {'Roundabout':(*p['Roundabout'],95,28),'Holtspur':(*p['Holtspur'],-20,-60)}.items():
    OBST.append(poly(fx_+fdx,fy_+fdy,len(_n)*8.4+20,26,0));OBST.append(poly(fx_,fy_,10,10,0))
# ---- Walkwood Rise is driven three times: numbered chips on each strip + a small key
_R0=json.load(open(H+'/data/route.json'));_P0=[tuple(q) for q in _R0['path']]
def _dd(a_,b_):
    la=math.radians((a_[1]+b_[1])/2);return math.hypot((a_[0]-b_[0])*111320*math.cos(la),(a_[1]-b_[1])*110574)
_ix0=[0]
for a_,b_ in zip(_P0,_P0[1:]):_ix0.append(_ix0[-1]+max(1,int(_dd(a_,b_)//6)))
CHIPS=[]
for num,(na,nb) in enumerate([(4,5),(21,22),(len(_P0)-6,len(_P0)-5)] if len(_P0)>121 and _R0.get('rise3') else [],1):
    for fr_ in (.18,.8):
        k_=int(_ix0[na]+(_ix0[nb]-_ix0[na])*fr_);k_=min(k_*len(tp)//len(SP),len(tp)-1);x_,y_=tp[k_]
        CHIPS.append(f'<g><circle cx="{x_:.1f}" cy="{y_:.1f}" r="8" fill="#ffd400" stroke="#111" stroke-width="1.8"/><text x="{x_:.1f}" y="{y_+4.2:.1f}" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="11.5" fill="#111">{num}</text></g>')
        OBST.append(poly(x_,y_,22,22,0))
# a house south of Wattleton Road, beside the start/finish (2a Wattleton Road)
HX,HY=sx+92,sy+52
OBST.append(poly(HX,HY,78,66,0))
HOUSE=(f'<g transform="translate({HX:.0f},{HY:.0f})" filter="url(#sh)"><rect x="-26" y="-6" width="52" height="30" fill="#f3e6c8" stroke="#111" stroke-width="2"/>'
 '<rect x="9" y="-24" width="8" height="14" fill="#b5532f" stroke="#111" stroke-width="2"/><path d="M-32,-4 L0,-28 L32,-4Z" fill="#c4452b" stroke="#111" stroke-width="2.4" stroke-linejoin="round"/>'
 '<rect x="-5" y="6" width="10" height="18" fill="#6b3f1d" stroke="#111" stroke-width="1.6"/><circle cx="2.5" cy="15" r="1.1" fill="#ffd400"/>'
 '<rect x="-21" y="3" width="11" height="9" fill="#9fd3f2" stroke="#111" stroke-width="1.5"/><rect x="10" y="3" width="11" height="9" fill="#9fd3f2" stroke="#111" stroke-width="1.5"/>'
 '<rect x="-11" y="27" width="22" height="11" rx="2" fill="#fff" stroke="#111" stroke-width="1.6"/><text y="36" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="9.5" fill="#111">2a</text></g>')
def free(cx,cy,w,h,th,tcl=22):
    P=poly(cx,cy,w,h,th,2)
    if any(not(FR[0]+3<x<FR[2]-3 and FR[1]+3<y<FR[3]-3) for x,y in P):return False
    for Q in OBST:
        if sat(P,Q):return False
    c,s=math.cos(th),math.sin(th)
    for u in range(-int(w/2),int(w/2)+1,9):
        for v in (-h/2,0,h/2):
            if trackdist(cx+c*u-s*v,cy+s*u+c*v,tcl)<tcl:return False
    return True
def commit(cx,cy,w,h,th):OBST.append(poly(cx,cy,w,h,th,2))
def norm(th):return th if -math.pi/2<=th<=math.pi/2 else th+math.pi
def tang_at(i):
    a_=SP[max(0,i-3)];b_=SP[min(len(SP)-1,i+3)];return math.atan2(b_[1]-a_[1],b_[0]-a_[0])
def spiral(px,py,w,h,th=0.0,tcl=22):
    for dist in range(26,420,12):
        for k_ in range(24):
            an=math.radians(k_*15+(7 if (dist//12)%2 else 0));cx=px+math.cos(an)*(dist+w/2*abs(math.cos(an)));cy=py+math.sin(an)*(dist+h/2*abs(math.sin(an)))
            if free(cx,cy,w,h,th,tcl):return cx,cy
    return None
def leader(px,py,cx,cy,w,h,th,col):
    # dotted pointer from the label back to the stretch of road it names
    if math.hypot(cx-px,cy-py)>max(w,h)/2+34:
        a(f'<line x1="{px:.0f}" y1="{py:.0f}" x2="{cx:.0f}" y2="{cy:.0f}" stroke="{col}" stroke-width="1.8" stroke-dasharray="3 3"/><circle cx="{px:.0f}" cy="{py:.0f}" r="3.2" fill="{col}" stroke="#fff" stroke-width="1"/>')
runs=[];cur=None
for i,nm in enumerate(NM):
    if cur and cur[0]==nm:cur[2]=i
    else:cur=[nm,i,i];runs.append(cur)
placed_at={};LAB=[]
def plate(nm,i0,i1):
    _m=SP[(i0+i1)//2]
    if any(math.hypot(_m[0]-qx,_m[1]-qy)<260 for qx,qy in placed_at.get(nm,[])):return
    txt=SHOW.get(nm,nm);w=len(txt)*8.3+16;h=22;best=None
    for dist in (44,58,74,96,124,160,210,270):
        for frac in (.5,.4,.6,.3,.7,.2,.8,.1,.9):
            i=int(i0+(i1-i0)*frac);th=tang_at(i)
            for side in (-1,1):
                cx=SP[i][0]-math.sin(th)*side*dist;cy=SP[i][1]+math.cos(th)*side*dist
                for tha in (norm(th),0.0):
                    if free(cx,cy,w,h,tha):best=(cx,cy,tha,i);break
                if best:break
            if best:break
        if best:break
    if not best:
        i=(i0+i1)//2;q=spiral(SP[i][0],SP[i][1],w,h)
        if not q:print('NO SPOT for',nm);return
        best=(q[0],q[1],0.0,i)
    cx,cy,th,i=best;commit(cx,cy,w,h,th);placed_at.setdefault(nm,[]).append((SP[i][0],SP[i][1]))
    leader(SP[i][0],SP[i][1],cx,cy,w,h,th,'#111')
    LAB.append(f'<g transform="translate({cx:.0f},{cy:.0f}) rotate({math.degrees(th):.0f})" filter="url(#sh)"><rect x="{-w/2:.0f}" y="-11" width="{w:.0f}" height="22" rx="4" fill="#fff" stroke="#111" stroke-width="2"/><text y="4.5" text-anchor="middle" class="lab" fill="#111">{txt}</text></g>')
for nm,i0,i1 in sorted(runs,key=lambda r_:-(r_[2]-r_[1])):
    if i1-i0>=2:plate(nm,i0,i1)
# key for the three passes
_kw,_kh=178,62;_q=spiral(*SP[(_ix0[4]+_ix0[5])//2],_kw,_kh,0.0,24) if CHIPS else None
if _q:
    commit(_q[0],_q[1],_kw,_kh,0);_kx,_ky=_q[0]-_kw/2,_q[1]-_kh/2
    LAB.append(f'<g filter="url(#sh)"><rect x="{_kx:.0f}" y="{_ky:.0f}" width="{_kw}" height="{_kh}" rx="6" fill="#fff" stroke="#111" stroke-width="2"/><text x="{_kx+9:.0f}" y="{_ky+16:.0f}" font-family="Arial,sans-serif" font-weight="900" font-size="11" fill="#111">WALKWOOD RISE – 3 PASSES</text>'
        +"".join(f'<circle cx="{_kx+16:.0f}" cy="{_ky+30+j*13:.0f}" r="5.2" fill="#ffd400" stroke="#111" stroke-width="1.4"/><text x="{_kx+16:.0f}" y="{_ky+33+j*13:.0f}" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="7.5" fill="#111">{j+1}</text><text x="{_kx+28:.0f}" y="{_ky+33+j*13:.0f}" font-family="Arial,sans-serif" font-weight="700" font-size="10" fill="#111">{t}</text>' for j,t in enumerate(["Out to the roundabout","Round it and back down","Final run home"]))+'</g>')
elif CHIPS:print('NO SPOT for key')
# racing-circuit names for the corners and straights
_R=json.load(open(H+'/data/route.json'));_P=[tuple(q) for q in _R['path']]
def _d(a_,b_):
    la=math.radians((a_[1]+b_[1])/2);return math.hypot((a_[0]-b_[0])*111320*math.cos(la),(a_[1]-b_[1])*110574)
_ix=[0]
for a_,b_ in zip(_P,_P[1:]):_ix.append(_ix[-1]+max(1,int(_d(a_,b_)//6)))
_SN=list(_R['names'])
for _i in range(len(_SN)):
    if _SN[_i]=='link' and _i:_SN[_i]=_SN[_i-1]
_RUNS={}
for _i,_n in enumerate(_SN):
    if _RUNS.get(_n) and _RUNS[_n][-1][1]==_i-1:_RUNS[_n][-1][1]=_i
    else:_RUNS.setdefault(_n,[]).append([_i,_i])
def _at(road,occ,fr):
    rr=_RUNS.get(road)
    if not rr:return None
    a_,b_=rr[occ];n_=int(a_+(b_+1-a_)*fr);return n_
FEATSPEC=[('Wattleton Straight','Wattleton Road',0,.6),('Walkwood Corner','Walkwood Rise',0,0),('Roundabout Hairpin',None,0,0),
('Wycombe End Straight','Wycombe End',0,.5),('North Drive Hairpin','North Drive',0,.5),('A40 Dash','A40',0,.5),('Holtspur Corner','Holtspur Top Lane',0,0.05),
('Mayflower Straight','Mayflower Way',0,.5),('Holtspur Straight','Holtspur Top Lane',0,.6),('Cherry Tree Sweeps','Cherry Tree Road',0,.5),('Chestnut Straight','Chestnut Road',0,.5),
('Burgess Curve','Burgess Wood Road South',0,.5),('Penington Straight','Penington Road',0,.5),('Back Straight','Burgess Wood Road',0,.5),('Westfield Hairpin','Westfield Road',0,.1),
('Burkes Climb','Burkes Road',-1,.5),('Walkwood End Sweep','Walkwood End',0,.5)]
FEAT=[]
for _l,_rd,_o,_f in FEATSPEC:
    if _l=='Roundabout Hairpin':continue
    _n=_at(_rd,_o,_f)
    if _n is not None:FEAT.append((_l,_n,_n))
for nm,na,nb in FEAT:
    i=max(1,min(len(SP)-2,(_ix[na]+_ix[nb])//2));px,py=SP[i];w=len(nm)*7.4+16;h=20
    q=spiral(px,py,w,h,0.0,24)
    if not q:print('NO SPOT for feature',nm);continue
    cx,cy=q;commit(cx,cy,w,h,0)
    leader(px,py,cx,cy,w,h,0,'#d3171b')
    LAB.append(f'<g class="ftag" transform="translate({cx:.0f},{cy:.0f}) skewX(-10)" filter="url(#sh)"><rect x="{-w/2:.0f}" y="-10" width="{w:.0f}" height="20" rx="3" fill="#d3171b" stroke="#fff" stroke-width="1.8"/><text y="4" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-style="italic" font-size="11" letter-spacing=".04em" fill="#fff" style="text-transform:uppercase">{nm}</text></g>')
# faint names for the other roads
_used=set(NM)|{'link','Wycombe End'}
_byname={}
for w_ in json.load(open(H+'/data/roads.json'))+json.load(open(H+'/data/roads_west.json')):
    if w_['k']=='highway' and w_.get('n') and w_['t'] not in('footway','path','cycleway','track','pedestrian','steps') and w_['n'] not in _used:
        _byname.setdefault(w_['n'],[]).append([proj(q) for q in w_['c']])
def _len(c_):return sum(math.hypot(a_[0]-b_[0],a_[1]-b_[1]) for a_,b_ in zip(c_,c_[1:]))
FAINT=[]
for nm,ws in sorted(_byname.items(),key=lambda kv:-max(_len(c_) for c_ in kv[1])):
    wl=len(nm)*6.2+8;spots=[]
    for c_ in sorted(ws,key=lambda c_:-_len(c_)):
        pp=[c_[0]]
        for q in c_[1:]:
            while math.hypot(q[0]-pp[-1][0],q[1]-pp[-1][1])>8:
                a_=pp[-1];dd=math.hypot(q[0]-a_[0],q[1]-a_[1]);pp.append((a_[0]+(q[0]-a_[0])*8/dd,a_[1]+(q[1]-a_[1])*8/dd))
        m=int(wl/8)+1
        for st in range(0,len(pp)-m,max(1,m//2)):
            seg=pp[st:st+m];A_,B_=seg[0],seg[-1]
            if math.hypot(B_[0]-A_[0],B_[1]-A_[1])<wl*.92:continue
            th=norm(math.atan2(B_[1]-A_[1],B_[0]-A_[0]));cx=(A_[0]+B_[0])/2;cy=(A_[1]+B_[1])/2
            if any(math.hypot(cx-x_,cy-y_)<170 for x_,y_ in spots):continue
            if not free(cx,cy,wl,12,th,16):continue
            commit(cx,cy,wl,12,th);spots.append((cx,cy))
            FAINT.append(f'<text transform="translate({cx:.0f},{cy+3:.0f}) rotate({math.degrees(th):.0f})" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="9.5" letter-spacing=".05em" fill="#fff" fill-opacity=".7" stroke="#1d5a22" stroke-opacity=".55" stroke-width="2.4" paint-order="stroke" style="text-transform:uppercase">{nm}</text>')
            if len(spots)>=2:break
        if len(spots)>=2:break
print('faint names',len(FAINT))
for t in FAINT:a(t)
a(HOUSE)
for t in CHIPS:a(t)
for t in LAB:a(t)
# km markers: a roadside kilometre post -- yellow plate with a big number and "KM", a bar across the track at the exact point
for km,x,y,t in L['marks']:
    a(f'<g filter="url(#sh)"><rect x="{x-20:.1f}" y="{y-3:.1f}" width="40" height="6" fill="#fff" stroke="#111" stroke-width="1.4"/>'
      f'<rect x="{x-35:.0f}" y="{y-21:.0f}" width="70" height="34" rx="6" fill="#ffd400" stroke="#111" stroke-width="3"/>'
      f'<rect x="{x-31:.0f}" y="{y-17:.0f}" width="62" height="26" rx="3" fill="none" stroke="#111" stroke-width="1.2"/>'
      f'<text x="{x-8:.0f}" y="{y+4:.0f}" text-anchor="end" font-size="23" font-weight="900" fill="#111" font-family="Arial Black,Arial">{km}</text>'
      f'<text x="{x-3:.0f}" y="{y+3.5:.0f}" font-size="15" font-weight="900" fill="#111" font-family="Arial Black,Arial" letter-spacing=".5">KM</text></g>')
# landmarks
def flag(name,x,y,dx,dy):
    w=len(name)*8.4+16
    a(f'<g filter="url(#sh)"><line x1="{x}" y1="{y}" x2="{x+dx}" y2="{y+dy}" stroke="#111" stroke-width="2.5"/><circle cx="{x}" cy="{y}" r="4" fill="#111"/><rect x="{x+dx-w/2}" y="{y+dy-10}" width="{w}" height="22" rx="4" fill="#1b3f9a" stroke="#fff" stroke-width="2"/><text x="{x+dx}" y="{y+dy+6}" text-anchor="middle" class="lab" font-size="11" fill="#fff" style="font-size:11px">{name}</text></g>')
p=L['poi']
flag('Roundabout',*p['Roundabout'],95,28)
flag('Holtspur',*p['Holtspur'],-20,-60)
# start gantry
a(f'<g transform="translate({sx:.0f},{sy:.0f}) rotate({ang:.0f})"><rect x="-6" y="-26" width="12" height="52" fill="url(#chk)" stroke="#111" stroke-width="2"/><rect x="-22" y="-30" width="7" height="14" fill="#111"/><rect x="-22" y="16" width="7" height="14" fill="#111"/></g>')
a(f'<g filter="url(#sh)"><rect x="{sx-150:.0f}" y="{sy+36:.0f}" width="200" height="48" rx="6" fill="#ffd400" stroke="#111" stroke-width="3"/><text x="{sx-50:.0f}" y="{sy+57:.0f}" text-anchor="middle" font-size="15" font-weight="900" fill="#111" font-family="Arial Black,Arial">START / FINISH</text><text x="{sx-50:.0f}" y="{sy+75:.0f}" text-anchor="middle" font-size="12" font-weight="700" fill="#111" font-family="Arial,sans-serif">Wattleton Rd / Walkwood Rise</text></g>')
# lapping cars (animated along the track)
def car(col,num,dur,begin):
    return (f'<g class="car"><animateMotion dur="{dur}s" begin="{begin}s" repeatCount="indefinite" rotate="auto" path="{track}"/>'
            f'<g filter="url(#sh)" transform="scale(.8)"><rect x="-15" y="-7" width="30" height="14" rx="5" fill="{col}" stroke="#111" stroke-width="1.6"/><rect x="-2" y="-5" width="9" height="10" rx="2.5" fill="#bfe6ff" stroke="#111" stroke-width="1"/>'
            f'<rect x="-14" y="-9" width="6" height="3.5" fill="#111"/><rect x="-14" y="5.5" width="6" height="3.5" fill="#111"/><rect x="7" y="-9" width="6" height="3.5" fill="#111"/><rect x="7" y="5.5" width="6" height="3.5" fill="#111"/>'
            f'<text x="-9" y="3.5" font-size="8" font-weight="900" fill="#fff" font-family="Arial Black,Arial">{num}</text></g></g>')
a(car('#d3171b',1,36,0));a(car('#f08a1c',2,36,-11))
a(car('#1b6fd6',3,36,-23))
a('<path fill-rule="evenodd" d="M-3000,-3000H5000V5000H-3000Z M50,38 Q50,28 60,28 H1126 Q1136,28 1136,38 V862 Q1136,872 1126,872 H60 Q50,872 50,862Z" fill="#173d1b"/><rect x="50" y="28" width="1086" height="844" rx="10" fill="none" stroke="#f4efe0" stroke-width="5"/><rect x="56" y="34" width="1074" height="832" rx="6" fill="none" stroke="#d3171b" stroke-width="2" stroke-dasharray="14 10"/>')
# right-hand title panel
a('''</svg>
<div id="bar"><div class="c1"><div class="ttl f"><span>BEACONSFIELD</span><span>SPEEDWAY</span></div><div class="sub f">WATTLETON ROAD 5K</div></div>
<div class="c2"><b class="lap">1 LAP = 4.95 KM</b><ul><li>Flat run · start at Wattleton Rd / Walkwood Rise</li><li>4 kilometre markers</li><li>1 roundabout, straight on</li><li>Penington Rd on the way back</li><li>3 cars on track</li></ul></div>
<div class="c3"><p class="rt">Walkwood Rise → roundabout → Walkwood End → Burkes Rd → Westfield Rd → Burgess Wood Rd → Chestnut Rd → Cherry Tree Rd → Holtspur Top Lane → Mayflower Way → A40 → North Drive → Wycombe End → Penington Rd → Burkes Rd → home.</p><p class="a40">About 0.45 km on the A40 / Wycombe End.</p><p class="cr">Map © OpenStreetMap contributors · flatness not checked · hobby artwork · route approximates real roads – check before you run.</p></div>
<div class="c4"><svg class="cmp" viewBox="-32 -38 64 70"><circle r="26" fill="#fff" stroke="#111" stroke-width="3"/><path d="M0,-20 L7,5 L0,0 L-7,5Z" fill="#d3171b" stroke="#111" stroke-width="1.4"/><text y="-30" text-anchor="middle" font-size="13" font-weight="900" fill="#fff" font-family="Arial">N</text></svg><div class="bdg"><i>5K</i><small>FLAT RUN</small></div></div></div>

''')
a('''
<div id="ctls"><button class="ctl" id="zi" aria-label="Zoom in">+</button><button class="ctl" id="zo" aria-label="Zoom out">−</button><button class="ctl" id="zr" style="font-size:15px" aria-label="Reset view">⌂</button><button class="ctl" id="rv" aria-pressed="false">ROUTE VIEW</button></div>
<script>
(function(){
var svg=document.getElementById("board"),B={x:50,y:28,w:1086,h:844},M=14,z=1,cx=B.x+B.w/2,cy=B.y+B.h/2,MAXZ=10;
function pf(){return 0}
function base(){var f=pf(),ar=svg.clientWidth*(1-f)/svg.clientHeight,w=B.w+2*M,h=B.h+2*M;if(ar>w/h)w=h*ar;else h=w/ar;return{w:w,h:h,vw:w/(1-f)}}
function apply(){var b=base(),w=b.w/z,h=b.h/z,vw=b.vw/z;
 var lx=B.x-M+w/2,hx=B.x+B.w+M-w/2;cx=lx>hx?B.x+B.w/2:Math.min(hx,Math.max(lx,cx));
 var ly=B.y-M+h/2,hy=B.y+B.h+M-h/2;cy=ly>hy?B.y+B.h/2:Math.min(hy,Math.max(ly,cy));
 svg.setAttribute("viewBox",(cx-w/2)+" "+(cy-h/2)+" "+vw+" "+h)}
function pt(px,py){var r=svg.getBoundingClientRect(),v=svg.viewBox.baseVal;return[v.x+(px-r.left)/r.width*v.width,v.y+(py-r.top)/r.height*v.height]}
function zoomAt(f,px,py){var p=pt(px,py),nz=Math.min(MAXZ,Math.max(1,z*f));f=nz/z;z=nz;
 var b=base(),w=b.w/z,h=b.h/z,vw=b.vw/z,r=svg.getBoundingClientRect();
 cx=p[0]-(px-r.left)/r.width*vw+w/2;cy=p[1]-((py-r.top)/r.height-.5)*h;apply()}
svg.addEventListener("wheel",function(e){e.preventDefault();zoomAt(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)),e.clientX,e.clientY)},{passive:false});
var P={},last=null;
svg.addEventListener("pointerdown",function(e){P[e.pointerId]=[e.clientX,e.clientY];svg.setPointerCapture(e.pointerId);svg.classList.add("drag");last=null});
svg.addEventListener("pointermove",function(e){if(!P[e.pointerId])return;var ids=Object.keys(P),o=P[e.pointerId];
 if(ids.length===1){var r=svg.getBoundingClientRect(),v=svg.viewBox.baseVal;cx-=(e.clientX-o[0])/r.width*v.width;cy-=(e.clientY-o[1])/r.height*v.height;P[e.pointerId]=[e.clientX,e.clientY];apply()}
 else{var q=P[ids[0]==e.pointerId?ids[1]:ids[0]],d0=Math.hypot(o[0]-q[0],o[1]-q[1]);P[e.pointerId]=[e.clientX,e.clientY];var d1=Math.hypot(e.clientX-q[0],e.clientY-q[1]);
  if(d0>0)zoomAt(d1/d0,(e.clientX+q[0])/2,(e.clientY+q[1])/2)}});
function up(e){delete P[e.pointerId];svg.classList.remove("drag")}
svg.addEventListener("pointerup",up);svg.addEventListener("pointercancel",up);
svg.addEventListener("dblclick",function(e){zoomAt(z>=4?1/z:2.2,e.clientX,e.clientY)});
function cz(f){var q=svg.getBoundingClientRect();zoomAt(f,q.left+q.width/2,q.top+q.height/2)}
document.getElementById("zi").onclick=function(){cz(1.6)};document.getElementById("zo").onclick=function(){cz(1/1.6)};
document.getElementById("rv").onclick=function(){var on=svg.classList.toggle("rv");this.setAttribute("aria-pressed",on);this.textContent=on?"TRACK VIEW":"ROUTE VIEW"};
document.getElementById("zr").onclick=function(){z=1;cx=B.x+B.w/2;cy=B.y+B.h/2;apply()};

apply();
addEventListener("keydown",function(e){if(document.body.classList.contains("open")===false&&document.getElementById("lid"))return;var s=60/z;
 if(e.key==="+"||e.key==="=")cz(1.4);else if(e.key==="-")cz(1/1.4);else if(e.key==="0"){z=1;cx=B.x+B.w/2;cy=B.y+B.h/2;apply()}
 else if(e.key==="ArrowLeft"){cx-=s;apply()}else if(e.key==="ArrowRight"){cx+=s;apply()}else if(e.key==="ArrowUp"){cy-=s;apply()}else if(e.key==="ArrowDown"){cy+=s;apply()}});
function bh(){document.documentElement.style.setProperty('--bh',document.getElementById('bar').offsetHeight+'px');apply()}
addEventListener("resize",bh);document.fonts&&document.fonts.ready.then(bh);bh();})();
</script></body></html>''')
open(H+'/index.html','w').write("\n".join(o))
