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
    out=['<g fill="none" stroke-linecap="round" stroke-linejoin="round">']
    for w in json.load(open(H+'/data/roads.json')):
        pts=" ".join("%.1f,%.1f"%proj(c) for c in w['c'])
        if w['k']=='railway':out.append(f'<polyline points="{pts}" stroke="#fff" stroke-opacity=".28" stroke-width="3" stroke-dasharray="2 7"/>')
        elif w['t'] in('trunk','primary','motorway','secondary'):out.append(f'<polyline points="{pts}" stroke="#fff" stroke-opacity=".5" stroke-width="7"/>')
        elif w['t'] in('footway','path','cycleway','track','pedestrian'):out.append(f'<polyline points="{pts}" stroke="#fff" stroke-opacity=".16" stroke-width="1.5" stroke-dasharray="3 4"/>')
        else:out.append(f'<polyline points="{pts}" stroke="#fff" stroke-opacity=".42" stroke-width="3.5"/>')
    out.append('</g>');return "".join(out)
a('''<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Beaconsfield 5K – Wattleton Road Rally</title>
<meta name="claude:search" content="A full-screen slot-car style race track map of a 5 km running route, with red and white kerbs, crash barriers, kilometre markers, a start/finish gantry and two toy cars lapping the circuit. Styled like a retro rally-set box lid. Also known as a route map poster or toy race track layout.">
<link href="https://fonts.googleapis.com/css2?family=Michroma&display=swap" rel="stylesheet">
<style>
html,body{margin:0;height:100%;background:#2f7d2a;overflow:hidden}
svg{width:100vw;height:100vh;display:block}
.f{font-family:"Michroma","Arial Black",Arial,sans-serif}
.lab{font:700 13px Arial,sans-serif;letter-spacing:.07em;text-transform:uppercase}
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
a(f'<g fill="none" stroke-linecap="round" stroke-linejoin="round">'
  f'<path d="{track}" stroke="#000" stroke-width="54" opacity=".3" transform="translate(4,6)"/>'
  f'<path d="{track}" stroke="#aab2ba" stroke-width="50"/><path d="{track}" stroke="#5d656d" stroke-width="50" stroke-dasharray="2 16" stroke-linecap="butt"/>'
  f'<path d="{track}" stroke="#7b848c" stroke-width="43"/>'
  f'<path d="{track}" stroke="#fff" stroke-width="38"/><path d="{track}" stroke="#d3171b" stroke-width="38" stroke-dasharray="16 16" stroke-linecap="butt"/>'
  f'<path d="{track}" stroke="#26262b" stroke-width="29"/>'
  f'<path d="{track}" stroke="#e9e9e9" stroke-width="1.8" stroke-dasharray="9 8" stroke-linecap="butt" opacity=".85"/>'
  f'<path d="{track}" stroke="#fff" stroke-width="26" stroke-opacity=".0"/></g>')
# street plates
for nm,x,y,t,n in L['labels']:
    if n<12:continue
    t2=t if -90<=((t+180)%360)-180<=90 else t+180
    w=len(nm)*9.2+18
    a(f'<g transform="translate({x:.0f},{y:.0f}) rotate({t2:.0f})" filter="url(#sh)"><rect x="{-w/2:.0f}" y="-49" width="{w:.0f}" height="22" rx="4" fill="#fff" stroke="#111" stroke-width="2"/><text y="-33" text-anchor="middle" class="lab" fill="#111">{nm}</text></g>')
# km markers
for km,x,y,t in L['marks']:
    a(f'<g filter="url(#sh)"><circle cx="{x:.0f}" cy="{y:.0f}" r="22" fill="#ffd400" stroke="#111" stroke-width="4"/><text x="{x:.0f}" y="{y+9:.0f}" text-anchor="middle" font-size="24" font-weight="900" fill="#111" font-family="Arial Black,Arial">{km}</text><text x="{x:.0f}" y="{y+40:.0f}" text-anchor="middle" font-size="11" font-weight="900" fill="#111" stroke="#fff" stroke-width="3" paint-order="stroke" font-family="Arial Black,Arial">KM</text></g>')
# landmarks
def flag(name,x,y,dx,dy):
    w=len(name)*8.4+16
    a(f'<g filter="url(#sh)"><line x1="{x}" y1="{y}" x2="{x+dx}" y2="{y+dy}" stroke="#111" stroke-width="2.5"/><circle cx="{x}" cy="{y}" r="4" fill="#111"/><rect x="{x+dx-w/2}" y="{y+dy-10}" width="{w}" height="22" rx="4" fill="#1b3f9a" stroke="#fff" stroke-width="2"/><text x="{x+dx}" y="{y+dy+6}" text-anchor="middle" class="lab" font-size="11" fill="#fff" style="font-size:11px">{name}</text></g>')
p=L['poi']
flag('Beaconsfield School',*p['Beaconsfield School'],-70,52)
flag('Beaconsfield High',*p['High School'],-40,-50)
flag('Old Town · A40',*p['Old Town'],-60,40)
# start gantry
a(f'<g transform="translate({sx:.0f},{sy:.0f}) rotate({ang:.0f})"><rect x="-6" y="-26" width="12" height="52" fill="url(#chk)" stroke="#111" stroke-width="2"/><rect x="-22" y="-30" width="7" height="14" fill="#111"/><rect x="-22" y="16" width="7" height="14" fill="#111"/></g>')
a(f'<g filter="url(#sh)"><rect x="{sx-100:.0f}" y="{sy+36:.0f}" width="200" height="48" rx="6" fill="#ffd400" stroke="#111" stroke-width="3"/><text x="{sx:.0f}" y="{sy+57:.0f}" text-anchor="middle" font-size="15" font-weight="900" fill="#111" font-family="Arial Black,Arial">START / FINISH</text><text x="{sx:.0f}" y="{sy+75:.0f}" text-anchor="middle" font-size="12" font-weight="700" fill="#111" font-family="Arial,sans-serif">2a Wattleton Road (approx.)</text></g>')
# lapping cars (animated along the track)
def car(col,num,dur,begin):
    return (f'<g><animateMotion dur="{dur}s" begin="{begin}s" repeatCount="indefinite" rotate="auto" path="{track}"/>'
            f'<g filter="url(#sh)"><rect x="-15" y="-7" width="30" height="14" rx="5" fill="{col}" stroke="#111" stroke-width="1.6"/><rect x="-2" y="-5" width="9" height="10" rx="2.5" fill="#bfe6ff" stroke="#111" stroke-width="1"/>'
            f'<rect x="-14" y="-9" width="6" height="3.5" fill="#111"/><rect x="-14" y="5.5" width="6" height="3.5" fill="#111"/><rect x="7" y="-9" width="6" height="3.5" fill="#111"/><rect x="7" y="5.5" width="6" height="3.5" fill="#111"/>'
            f'<text x="-9" y="3.5" font-size="8" font-weight="900" fill="#fff" font-family="Arial Black,Arial">{num}</text></g></g>')
a(car('#d3171b',1,36,0));a(car('#f08a1c',2,36,-11))
a(car('#1b6fd6',3,36,-23))
# right-hand title panel
a('''<rect x="1182" y="0" width="418" height="900" fill="#0b0b0e" opacity=".9"/><rect x="1182" y="0" width="6" height="900" fill="#d3171b"/>
<g transform="skewX(-10)" class="f">
<text x="1262" y="92" font-size="30" fill="#000" transform="translate(3,3)">WATTLETON</text><text x="1262" y="92" font-size="30" fill="url(#chrome)" stroke="#222" stroke-width="1">WATTLETON</text>
<text x="1262" y="146" font-size="37" fill="#000" transform="translate(3,3)">ROAD RALLY</text><text x="1262" y="146" font-size="37" fill="url(#chrome)" stroke="#222" stroke-width="1">ROAD RALLY</text></g>
<rect x="1188" y="170" width="412" height="52" fill="#1b3f9a"/><rect x="1188" y="170" width="412" height="4" fill="#d3171b"/>
<g transform="skewX(-10)" class="f"><text x="1260" y="208" font-size="22" fill="#ffd400">BEACONSFIELD 5K</text></g>
<g font-family="Arial,sans-serif" font-weight="700" fill="#fff" font-size="17">
<text x="1218" y="290" font-family="Michroma,Arial Black,sans-serif" font-size="17" fill="#ffd400">1 LAP = 5.00 KM</text>
<text x="1218" y="330">● Flat run · start on Wattleton Road</text>
<text x="1218" y="360">● 4 kilometre markers</text>
<text x="1218" y="390">● 2 schools on the grid</text>
<text x="1218" y="420">● 1 hairpin at Maxwell Road</text>
<text x="1218" y="450">● 3 cars on track</text></g>
<line x1="1218" y1="478" x2="1566" y2="478" stroke="#d3171b" stroke-width="3"/>
<g font-family="Arial,sans-serif" font-weight="700" fill="#ccc" font-size="14"><text x="1218" y="510">Wattleton Rd → Aylesbury End → A40 London</text><text x="1218" y="532">End → Park Lane → Candlemas Lane →</text><text x="1218" y="554">Station Rd → Maxwell Rd → and home.</text></g>
<g transform="translate(1390,700)"><circle r="62" fill="#ffd400" stroke="#d3171b" stroke-width="7"/><text y="-8" text-anchor="middle" font-size="42" font-weight="900" font-style="italic" fill="#d3171b" font-family="Arial Black,Arial">5K</text><text y="18" text-anchor="middle" font-size="14" font-weight="900" fill="#111" font-family="Arial Black,Arial">FLAT RUN</text><text y="36" text-anchor="middle" font-size="11" font-weight="900" fill="#111" font-family="Arial Black,Arial">1 LAP</text></g>
<g transform="translate(1250,640)"><circle r="26" fill="#fff" stroke="#111" stroke-width="3"/><path d="M0,-20 L7,5 L0,0 L-7,5Z" fill="#d3171b" stroke="#111" stroke-width="1.4"/><text y="-31" text-anchor="middle" font-size="12" font-weight="900" fill="#fff">N</text></g>
<text x="1218" y="860" font-family="Arial,sans-serif" font-size="11" fill="#999">Map © OpenStreetMap contributors · flatness not checked · hobby artwork</text>
<text x="1218" y="878" font-family="Arial,sans-serif" font-size="11" fill="#999">Route approximates real roads – check before you run.</text>
</svg></body></html>''')
open(H+'/index.html','w').write("\n".join(o))
