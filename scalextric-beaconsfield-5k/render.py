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
a('''<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Beaconsfield Speedway – 5K from Wattleton Road</title>
<meta name="claude:search" content="A full-screen slot-car style race track map of a 5 km running route, with red and white kerbs, crash barriers, kilometre markers, a start/finish gantry and two toy cars lapping the circuit. Styled like a retro rally-set box lid. Also known as a route map poster or toy race track layout.">
<link href="https://fonts.googleapis.com/css2?family=Michroma&display=swap" rel="stylesheet">
<style>
html,body{margin:0;height:100%;background:#2f7d2a;overflow:hidden}
svg{width:100vw;height:100vh;display:block}
.f{font-family:"Michroma","Arial Black",Arial,sans-serif}
.lab{font:700 11.5px Arial,sans-serif;letter-spacing:.07em;text-transform:uppercase}
</style></head><body>
<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
<defs>
<pattern id="chk" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#111"/><rect x="8" y="8" width="8" height="8" fill="#111"/><rect x="8" width="8" height="8" fill="#fff"/><rect y="8" width="8" height="8" fill="#fff"/></pattern>
<pattern id="stripe" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)"><rect width="40" height="40" fill="#3f9a35"/><rect width="20" height="40" fill="#47a83b"/></pattern>
<linearGradient id="chrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#cfd6e0"/><stop offset=".5" stop-color="#6c7686"/><stop offset=".62" stop-color="#e8edf4"/><stop offset="1" stop-color="#fff"/></linearGradient>
<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-opacity=".5"/></filter>
</defs>
<rect width="1600" height="900" fill="url(#stripe)"/>''')
random.seed(11)
a('<g id="realmap">'+basemap()+'</g>')
_rp=" ".join("%.1f,%.1f"%tuple(q) for q in L["pts"])
a(f'<g fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="{_rp}" stroke="#1a4a1d" stroke-opacity=".6" stroke-width="23"/><polyline points="{_rp}" stroke="#fbf5dc" stroke-width="19"/></g>')
# pond, hills, trees, away from the track
for (x,y,rx,ry) in [(1020,790,70,34),(150,760,60,30)]:
    if far(x,y,60):
        a(f'<ellipse cx="{x}" cy="{y}" rx="{rx+10}" ry="{ry+8}" fill="#8a7a5a"/><ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="#3a8fd0" stroke="#1d5f96" stroke-width="3"/>')
n=0
while n<170:
    x=random.uniform(10,1190);y=random.uniform(10,890)
    if far(x,y,42):
        r=random.uniform(7,14);n+=1
        a(f'<circle cx="{x+3:.0f}" cy="{y+4:.0f}" r="{r:.0f}" fill="#000" opacity=".18"/><circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.0f}" fill="#1f6a2a"/><circle cx="{x-r*.25:.0f}" cy="{y-r*.25:.0f}" r="{r*.55:.0f}" fill="#2f8a38"/>')
# TRACK: shadow, barrier, kerbs, tarmac, edge lines, slot line
for st,w,extra in [('#000',54,' opacity=".3" transform="translate(4,6)"'),('#9aa3ab',50,''),('#5d656d',50,' stroke-dasharray="2 14"'),('#fff',40,''),('#d3171b',40,' stroke-dasharray="14 14"'),('#25252a',31,''),('#f2f2f2',27,' stroke-width="1" '),]:
    pass
import sys;sys.path.insert(0,H)
from trackart import track_svg
_svg,_nk,_nx=track_svg(track,0.68);a(_svg);print('kerb runs',_nk,'crossovers',_nx)
p=L['poi']
# street plates: one per stretch of every road the track uses, placed clear of the track and of each other
SP=L['pts'];NM=L['names'][:len(SP)]
while len(NM)<len(SP):NM.append(NM[-1])
for i,nm in enumerate(NM):              # unnamed connectors take the name of the road they join
    if nm=='link':NM[i]=NM[i-1] if i and NM[i-1]!='link' else 'link'
for i in range(len(NM)-1,-1,-1):
    if NM[i]=='link' and i+1<len(NM):NM[i]=NM[i+1]
SHOW={'Wycombe End':'A40 Wycombe End'}
runs=[];cur=None
for i,nm in enumerate(NM):
    if cur and cur[0]==nm:cur[2]=i
    else:cur=[nm,i,i];runs.append(cur)
placed=[];trk=SP[::2]
blocked=[(x,y,34) for _,x,y,_ in L['marks']]+[(p['Roundabout'][0],p['Roundabout'][1],70),(p['Holtspur'][0],p['Holtspur'][1],60)] if False else []
def tang_at(i):
    a_=SP[max(0,i-3)];b_=SP[min(len(SP)-1,i+3)];return math.atan2(b_[1]-a_[1],b_[0]-a_[0])
def axis_pts(cx,cy,th,w):
    return [(cx+math.cos(th)*s,cy+math.sin(th)*s) for s in range(int(-w/2),int(w/2)+1,14)]
def clear(cx,cy,th,w):
    if not(w/2<cx<1182-w/2-6 and 16<cy<884):return False
    pts_=axis_pts(cx,cy,th,w)
    for x,y in pts_:
        if min((x-tx)**2+(y-ty)**2 for tx,ty in trk)<30**2:return False
        if sx-170<x<sx+60 and sy+20<y<sy+100:return False          # start/finish sign
        if any((x-mx)**2+(y-my)**2<38**2 for _,mx,my,_ in L['marks']):return False
        if any((x-fx)**2+(y-fy)**2<62**2 for fx,fy in FL):return False
        for (qx,qy) in placed_pts:
            if (x-qx)**2+(y-qy)**2<26**2:return False
        if any(x0-4<x<x1+4 and y0-14<y<y1+14 for x0,y0,x1,y1 in RECTS):return False
    return True
RECTS=[]
FL=[tuple(p['Roundabout']),tuple(p['Holtspur'])]
placed_pts=[];placed_names=set();placed_at={}
def place(nm,i0,i1,final):
    _m=SP[(i0+i1)//2]
    if any(math.hypot(_m[0]-qx,_m[1]-qy)<260 for qx,qy in placed_at.get(nm,[])):return True   # this stretch is already covered by a nearby plate
    txt=SHOW.get(nm,nm);w=len(txt)*8.3+16
    best=None
    for dist in (56,74,96,124,160,200,250):
        for frac in (.5,.4,.6,.3,.7,.2,.8,.1,.9):
            for side in (-1,1):
                i=int(i0+(i1-i0)*frac);th=tang_at(i)
                cx=SP[i][0]-math.sin(th)*side*dist;cy=SP[i][1]+math.cos(th)*side*dist
                for tha in (th if -90<=((math.degrees(th)+180)%360)-180<=90 else th+math.pi,0.0):
                    if clear(cx,cy,tha,w):best=(cx,cy,tha,i,dist);break
                if best:break
            if best:break
        if best:break
    if not best:
        if not final:return False
        if nm in placed_names:return True
        i=int((i0+i1)/2);th=tang_at(i);best=(SP[i][0]-math.sin(th)*56,SP[i][1]+math.cos(th)*56,th if -90<=((math.degrees(th)+180)%360)-180<=90 else th+math.pi,i,56);print('no clear spot for',nm)
    placed_names.add(nm);cx,cy,th,i,dist=best;cy=min(cy,868);cx=max(w/2+8,min(cx,1182-w/2-8));placed_at.setdefault(nm,[]).append((SP[i][0],SP[i][1]));placed_pts.extend(axis_pts(cx,cy,th,w))
    if dist>80:a(f'<line x1="{SP[i][0]:.0f}" y1="{SP[i][1]:.0f}" x2="{cx:.0f}" y2="{cy:.0f}" stroke="#111" stroke-width="2" stroke-dasharray="4 3"/><circle cx="{SP[i][0]:.0f}" cy="{SP[i][1]:.0f}" r="3.5" fill="#111"/>')
    rot=math.degrees(th)
    a(f'<g transform="translate({cx:.0f},{cy:.0f}) rotate({rot:.0f})" filter="url(#sh)"><rect x="{-w/2:.0f}" y="-11" width="{w:.0f}" height="22" rx="4" fill="#fff" stroke="#111" stroke-width="2"/><text y="4.5" text-anchor="middle" class="lab" fill="#111">{txt}</text></g>')
    return True

# ---- racing-circuit names for the corners and straights
_R=json.load(open(H+'/data/route.json'));_P=[tuple(q) for q in _R['path']]
def _d(a_,b_):
    la=math.radians((a_[1]+b_[1])/2);return math.hypot((a_[0]-b_[0])*111320*math.cos(la),(a_[1]-b_[1])*110574)
_ix=[0]
for a_,b_ in zip(_P,_P[1:]):_ix.append(_ix[-1]+max(1,int(_d(a_,b_)//6)))
FEAT=[('Wattleton Straight',0,3),('Walkwood Corner',4,4),('Roundabout Hairpin',9,15),('Wycombe End Straight',24,28),('South Drive Esses',29,33),('Cromerton Chicane',39,43),('North Drive Hairpin',43,47),
('Cherry Tree Corner',67,69),('Burkes Climb',79,82),('Back Straight',92,97),('Burgess Curve',99,105),
('Westfield Hairpin',106,107),('Walkwood End Sweep',110,112)]
def rect_clear(cx,cy,w,h=20,m=3):
    if not(w/2+6<cx<1182-w/2-6 and h/2+6<cy<894-h/2):return False
    for x in [cx+k_*w/2 for k_ in (-1,-.5,0,.5,1)]:
        for y in (cy-h/2,cy,cy+h/2):
            if min((x-tx)**2+(y-ty)**2 for tx,ty in trk)<26**2:return False
            if any((x-qx)**2+(y-qy)**2<22**2 for qx,qy in placed_pts):return False
            if any((x-mx)**2+(y-my)**2<34**2 for _,mx,my,_ in L['marks']):return False
            if any((x-fx)**2+(y-fy)**2<58**2 for fx,fy in FL):return False
            if sx-175<x<sx+65 and sy+15<y<sy+105:return False
    for (x0,y0,x1,y1) in RECTS:
        if cx-w/2-m<x1 and cx+w/2+m>x0 and cy-h/2-m<y1 and cy+h/2+m>y0:return False
    return True
for nm,na,nb in FEAT:
    i=(_ix[na]+_ix[nb])//2;i=max(1,min(len(SP)-2,i));px,py=SP[i];w=len(nm)*7.4+16;done=False
    for dist in (30,42,56,74,96,124,160):
        for k_ in range(16):
            an=math.radians(k_*22.5+(11 if k_%2 else 0));cx=px+math.cos(an)*(dist+w/2*abs(math.cos(an)));cy=py+math.sin(an)*(dist+10*abs(math.sin(an)))
            if rect_clear(cx,cy,w):
                RECTS.append((cx-w/2,cy-10,cx+w/2,cy+10))
                if dist>44:a(f'<line x1="{px:.0f}" y1="{py:.0f}" x2="{cx:.0f}" y2="{cy:.0f}" stroke="#d3171b" stroke-width="2" stroke-dasharray="3 3"/><circle cx="{px:.0f}" cy="{py:.0f}" r="3" fill="#d3171b" stroke="#fff" stroke-width="1"/>')
                a(f'<g transform="translate({cx:.0f},{cy:.0f}) skewX(-10)" filter="url(#sh)"><rect x="{-w/2:.0f}" y="-10" width="{w:.0f}" height="20" rx="3" fill="#d3171b" stroke="#fff" stroke-width="1.8"/><text y="4" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-style="italic" font-size="11" letter-spacing=".04em" fill="#fff" style="text-transform:uppercase">{nm}</text></g>')
                done=True;break
        if done:break
    if not done:print('no spot for feature',nm)
_deferred=[]
for nm,i0,i1 in sorted(runs,key=lambda r_:-(r_[2]-r_[1])):
    if i1-i0<2:continue
    if not place(nm,i0,i1,False):_deferred.append((nm,i0,i1))
for nm,i0,i1 in _deferred:
    if nm not in placed_names:place(nm,i0,i1,True)

# ---- faint names for the other roads
_used={q for q in set(NM)}|{'link'}
_byname={}
for w_ in json.load(open(H+'/data/roads.json'))+json.load(open(H+'/data/roads_west.json')):
    if w_['k']=='highway' and w_.get('n') and w_['t'] not in('footway','path','cycleway','track','pedestrian','steps') and w_['n'] not in _used and w_['n'] not in ('Wycombe End',):
        c_=[proj(q) for q in w_['c']];_byname.setdefault(w_['n'],[]).append(c_)
faint=[]
for nm,ws in sorted(_byname.items(),key=lambda kv:-max(sum(math.hypot(a_[0]-b_[0],a_[1]-b_[1]) for a_,b_ in zip(c_,c_[1:])) for c_ in kv[1])):
    wl=len(nm)*6.2+8;spots=0
    for c_ in sorted(ws,key=lambda c_:-sum(math.hypot(a_[0]-b_[0],a_[1]-b_[1]) for a_,b_ in zip(c_,c_[1:]))):
        # resample to 8 px and slide a window
        pp=[c_[0]];
        for q in c_[1:]:
            while math.hypot(q[0]-pp[-1][0],q[1]-pp[-1][1])>8:
                a_=pp[-1];dd=math.hypot(q[0]-a_[0],q[1]-a_[1]);pp.append((a_[0]+(q[0]-a_[0])*8/dd,a_[1]+(q[1]-a_[1])*8/dd))
        m=int(wl/8)+1
        for st in range(0,len(pp)-m,max(1,m//2)):
            seg=pp[st:st+m];A_,B_=seg[0],seg[-1];th=math.atan2(B_[1]-A_[1],B_[0]-A_[0])
            if math.hypot(B_[0]-A_[0],B_[1]-A_[1])<wl*.9:continue
            cx=(A_[0]+B_[0])/2;cy=(A_[1]+B_[1])/2
            if max(abs(math.degrees(math.atan2(q[1]-A_[1],q[0]-A_[0])-th)+180)%360-180 for q in seg[1:])>14 if False else False:continue
            if th>math.pi/2 or th<-math.pi/2:th+=math.pi
            if not rect_clear(cx,cy,wl,12,2):continue
            if any(math.hypot(cx-fx,cy-fy)<150 for fx,fy in [(x_,y_) for n_,x_,y_ in faint if n_==nm]):continue
            RECTS.append((cx-wl/2,cy-6,cx+wl/2,cy+6))
            faint.append((nm,cx,cy));a(f'<text transform="translate({cx:.0f},{cy+3:.0f}) rotate({math.degrees(th):.0f})" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="9.5" letter-spacing=".05em" fill="#fff" fill-opacity=".62" stroke="#1d5a22" stroke-opacity=".5" stroke-width="2.4" paint-order="stroke" style="text-transform:uppercase">{nm}</text>');spots+=1
            if spots>=2:break
        if spots>=2:break
print('faint names',len(faint))
# km markers
for km,x,y,t in L['marks']:
    a(f'<g filter="url(#sh)"><circle cx="{x:.0f}" cy="{y:.0f}" r="22" fill="#ffd400" stroke="#111" stroke-width="4"/><text x="{x:.0f}" y="{y+9:.0f}" text-anchor="middle" font-size="24" font-weight="900" fill="#111" font-family="Arial Black,Arial">{km}</text><text x="{x:.0f}" y="{y+40:.0f}" text-anchor="middle" font-size="11" font-weight="900" fill="#111" stroke="#fff" stroke-width="3" paint-order="stroke" font-family="Arial Black,Arial">KM</text></g>')
# landmarks
def flag(name,x,y,dx,dy):
    w=len(name)*8.4+16
    a(f'<g filter="url(#sh)"><line x1="{x}" y1="{y}" x2="{x+dx}" y2="{y+dy}" stroke="#111" stroke-width="2.5"/><circle cx="{x}" cy="{y}" r="4" fill="#111"/><rect x="{x+dx-w/2}" y="{y+dy-10}" width="{w}" height="22" rx="4" fill="#1b3f9a" stroke="#fff" stroke-width="2"/><text x="{x+dx}" y="{y+dy+6}" text-anchor="middle" class="lab" font-size="11" fill="#fff" style="font-size:11px">{name}</text></g>')
p=L['poi']
flag('Roundabout',*p['Roundabout'],95,28)
flag('Holtspur',*p['Holtspur'],-20,-60)
# start gantry
a(f'<g transform="translate({sx:.0f},{sy:.0f}) rotate({ang:.0f})"><rect x="-6" y="-26" width="12" height="52" fill="url(#chk)" stroke="#111" stroke-width="2"/><rect x="-22" y="-30" width="7" height="14" fill="#111"/><rect x="-22" y="16" width="7" height="14" fill="#111"/></g>')
a(f'<g filter="url(#sh)"><rect x="{sx-150:.0f}" y="{sy+36:.0f}" width="200" height="48" rx="6" fill="#ffd400" stroke="#111" stroke-width="3"/><text x="{sx-50:.0f}" y="{sy+57:.0f}" text-anchor="middle" font-size="15" font-weight="900" fill="#111" font-family="Arial Black,Arial">START / FINISH</text><text x="{sx-50:.0f}" y="{sy+75:.0f}" text-anchor="middle" font-size="12" font-weight="700" fill="#111" font-family="Arial,sans-serif">Start: HP9 1TS</text></g>')
# lapping cars (animated along the track)
def car(col,num,dur,begin):
    return (f'<g><animateMotion dur="{dur}s" begin="{begin}s" repeatCount="indefinite" rotate="auto" path="{track}"/>'
            f'<g filter="url(#sh)" transform="scale(.8)"><rect x="-15" y="-7" width="30" height="14" rx="5" fill="{col}" stroke="#111" stroke-width="1.6"/><rect x="-2" y="-5" width="9" height="10" rx="2.5" fill="#bfe6ff" stroke="#111" stroke-width="1"/>'
            f'<rect x="-14" y="-9" width="6" height="3.5" fill="#111"/><rect x="-14" y="5.5" width="6" height="3.5" fill="#111"/><rect x="7" y="-9" width="6" height="3.5" fill="#111"/><rect x="7" y="5.5" width="6" height="3.5" fill="#111"/>'
            f'<text x="-9" y="3.5" font-size="8" font-weight="900" fill="#fff" font-family="Arial Black,Arial">{num}</text></g></g>')
a(car('#d3171b',1,36,0));a(car('#f08a1c',2,36,-11))
a(car('#1b6fd6',3,36,-23))
# right-hand title panel
a('''<rect x="1182" y="0" width="418" height="900" fill="#0b0b0e" opacity=".9"/><rect x="1182" y="0" width="6" height="900" fill="#d3171b"/>
<g transform="skewX(-10)" class="f">
<text x="1262" y="92" font-size="26" fill="#000" transform="translate(3,3)">BEACONSFIELD</text><text x="1262" y="92" font-size="26" fill="url(#chrome)" stroke="#222" stroke-width="1">BEACONSFIELD</text>
<text x="1262" y="146" font-size="37" fill="#000" transform="translate(3,3)">SPEEDWAY</text><text x="1262" y="146" font-size="37" fill="url(#chrome)" stroke="#222" stroke-width="1">SPEEDWAY</text></g>
<rect x="1188" y="170" width="412" height="52" fill="#1b3f9a"/><rect x="1188" y="170" width="412" height="4" fill="#d3171b"/>
<g transform="skewX(-10)" class="f"><text x="1260" y="208" font-size="19" fill="#ffd400">WATTLETON ROAD 5K</text></g>
<g font-family="Arial,sans-serif" font-weight="700" fill="#fff" font-size="17">
<text x="1218" y="290" font-family="Michroma,Arial Black,sans-serif" font-size="17" fill="#ffd400">1 LAP = 5.04 KM</text>
<text x="1218" y="330">● Flat run · start at HP9 1TS</text>
<text x="1218" y="360">● 4 kilometre markers</text>
<text x="1218" y="390">● 1 roundabout to double back</text>
<text x="1218" y="420">● 1 hairpin at Walkwood Rise</text>
<text x="1218" y="450">● 3 cars on track</text></g>
<line x1="1218" y1="478" x2="1566" y2="478" stroke="#d3171b" stroke-width="3"/>
<g font-family="Arial,sans-serif" font-weight="700" fill="#ccc" font-size="14"><text x="1218" y="510">Wattleton Rd → Walkwood Rise roundabout →</text><text x="1218" y="532">A40 → Burgess Wood Rd S → North Drive → Cherry</text><text x="1218" y="554">Tree Rd → Chestnut Rd → Penington Rd → Burkes</text><text x="1218" y="576">→ Ellwood Rd → Westfield Rd → home.</text><text x="1218" y="598" fill="#ffd400">About 0.5 km on the A40.</text></g>
<g transform="translate(1390,700)"><circle r="62" fill="#ffd400" stroke="#d3171b" stroke-width="7"/><text y="-8" text-anchor="middle" font-size="42" font-weight="900" font-style="italic" fill="#d3171b" font-family="Arial Black,Arial">5K</text><text y="18" text-anchor="middle" font-size="14" font-weight="900" fill="#111" font-family="Arial Black,Arial">FLAT RUN</text><text y="36" text-anchor="middle" font-size="11" font-weight="900" fill="#111" font-family="Arial Black,Arial">1 LAP</text></g>
<g transform="translate(1250,640)"><circle r="26" fill="#fff" stroke="#111" stroke-width="3"/><path d="M0,-20 L7,5 L0,0 L-7,5Z" fill="#d3171b" stroke="#111" stroke-width="1.4"/><text y="-31" text-anchor="middle" font-size="12" font-weight="900" fill="#fff">N</text></g>
<text x="1218" y="860" font-family="Arial,sans-serif" font-size="11" fill="#999">Map © OpenStreetMap contributors · flatness not checked · hobby artwork</text>
<text x="1218" y="878" font-family="Arial,sans-serif" font-size="11" fill="#999">Route approximates real roads – check before you run.</text>
</svg></body></html>''')
open(H+'/index.html','w').write("\n".join(o))
