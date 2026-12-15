import json,math
L=json.load(open(__file__.rsplit('/',1)[0]+'/layout.json'))
track=L['track'];sx,sy=L['start'];ang=L['startang']
o=[]
a=o.append
a('''<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Beaconsfield 5K – Wattleton Road Grand Prix</title>
<meta name="claude:search" content="A retro slot-car style box cover showing a 5 km running route as a toy race track on green grass, with kilometre markers, a start/finish gantry, street-name plates and a red toy car. Also known as a route map poster or racing-set box art.">
<style>
html,body{margin:0;background:#2b2118;display:grid;place-items:center;min-height:100vh;font-family:"Arial Black","Helvetica Neue",Arial,sans-serif}
svg{width:min(98vw,calc(98vh*1.5));height:auto;display:block;box-shadow:0 20px 60px #000a}
.ital{font-style:italic;font-weight:900}
.lab{font:700 11px Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase}
</style></head><body>
<svg viewBox="0 0 1200 800" xmlns="http://www.w3.org/2000/svg">
<defs>
 <pattern id="chk" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#111"/><rect x="12" y="12" width="12" height="12" fill="#111"/><rect x="12" width="12" height="12" fill="#fff"/><rect y="12" width="12" height="12" fill="#fff"/></pattern>
 <pattern id="stripe" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)"><rect width="22" height="22" fill="#4aa83a"/><rect width="11" height="22" fill="#52b341"/></pattern>
 <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e41c1c"/><stop offset="1" stop-color="#b30f12"/></linearGradient>
 <linearGradient id="car" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4b2e"/><stop offset="1" stop-color="#b01012"/></linearGradient>
 <filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-opacity=".45"/></filter>
</defs>
<rect width="1200" height="800" fill="#16213f"/><rect x="8" y="8" width="1184" height="784" fill="none" stroke="#d3171b" stroke-width="6"/>
<!-- map panel -->
<rect x="30" y="168" width="760" height="604" rx="6" fill="url(#stripe)" stroke="#f4f4f4" stroke-width="4"/>
<g opacity=".9">''')
# scattered trees
import random;random.seed(7)
for _ in range(90):
    x=random.uniform(48,772);y=random.uniform(186,754);r=random.uniform(5,9)
    a(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.1f}" fill="#2e7d2a" opacity=".55"/>')
a('</g>')
# track: shadow, kerb, tarmac, lane lines
a(f'<path d="{track}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" transform="translate(3,5)"/>')
a(f'<path d="{track}" fill="none" stroke="#fff" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/>')
a(f'<path d="{track}" fill="none" stroke="#d3171b" stroke-width="19" stroke-dasharray="7 7" stroke-linejoin="round"/>')
a(f'<path d="{track}" fill="none" stroke="#2a2a2e" stroke-width="14.5" stroke-linecap="round" stroke-linejoin="round"/>')
a(f'<path d="{track}" fill="none" stroke="#e9e9e9" stroke-width="1.6" stroke-dasharray="5 5" stroke-linejoin="round" opacity=".8"/>')
a(f'<path d="{track}" fill="none" stroke="#9aa" stroke-width="1" stroke-dasharray="1 7" transform="translate(0,0)" opacity=".0"/>')
# street name plates
for nm,x,y,t,n in L['labels']:
    if n<12:continue
    t2=t+180 if abs(((t+180)%360)-180)>90 else t
    t2=t if -90<=((t+180)%360)-180<=90 else t+180
    a(f'<g transform="translate({x:.0f},{y:.0f}) rotate({t2:.0f})"><rect x="{-len(nm)*3.6-7}" y="-27" width="{len(nm)*7.2+14}" height="17" rx="3" fill="#fff" stroke="#111" stroke-width="1.4"/><text y="-14.5" text-anchor="middle" class="lab" fill="#111" font-size="10">{nm}</text></g>')
# km markers
for km,x,y,t in L['marks']:
    a(f'<g filter="url(#sh)"><circle cx="{x:.0f}" cy="{y:.0f}" r="15" fill="#ffd400" stroke="#111" stroke-width="3"/><text x="{x:.0f}" y="{y+6:.0f}" text-anchor="middle" font-size="16" font-weight="900" fill="#111" font-family="Arial Black,Arial">{km}</text></g>')
# schools (landmarks)
def flag(name,x,y,dx=0,dy=-30):
    a(f'<g filter="url(#sh)"><line x1="{x}" y1="{y}" x2="{x+dx}" y2="{y+dy}" stroke="#111" stroke-width="2"/><rect x="{x+dx-5}" y="{y+dy-15}" width="{len(name)*7.4+14}" height="16" rx="3" fill="#2457c5" stroke="#111" stroke-width="1.5"/><text x="{x+dx+1}" y="{y+dy-4}" class="lab" font-size="9.5" fill="#fff">{name}</text></g>')
p=L['poi']
flag('Beaconsfield School',*p['Beaconsfield School'],dx=-40,dy=44)
flag('Beaconsfield High',*p['High School'],dx=-6,dy=-40)
flag('Old Town · A40',*p['Old Town'],dx=-40,dy=24)
# grandstand + start gantry
a(f'<g transform="translate({sx:.0f},{sy:.0f}) rotate({ang:.0f})"><rect x="-4" y="-23" width="8" height="46" fill="url(#chk)" stroke="#111" stroke-width="1.5"/>'
  f'<rect x="-14" y="-24" width="4" height="12" fill="#111"/><rect x="-14" y="12" width="4" height="12" fill="#111"/></g>')
a(f'<g filter="url(#sh)"><rect x="{sx-74:.0f}" y="{sy+22:.0f}" width="148" height="34" rx="5" fill="#ffd400" stroke="#111" stroke-width="2.5"/>'
  f'<text x="{sx:.0f}" y="{sy+37:.0f}" text-anchor="middle" font-size="11" font-weight="900" fill="#111" font-family="Arial Black,Arial">START / FINISH</text>'
  f'<text x="{sx:.0f}" y="{sy+50:.0f}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#111" font-family="Arial,sans-serif">2a Wattleton Road (approx.)</text></g>')
# cars on track near start (top-down)
def topcar(x,y,r,col,num):
    a(f'<g transform="translate({x:.0f},{y:.0f}) rotate({r:.0f})" filter="url(#sh)"><rect x="-11" y="-5" width="22" height="10" rx="4" fill="{col}" stroke="#111" stroke-width="1.2"/><rect x="-2" y="-3.5" width="7" height="7" rx="2" fill="#bfe6ff" stroke="#111" stroke-width=".8"/><rect x="-10" y="-6.5" width="4" height="2.5" fill="#111"/><rect x="-10" y="4" width="4" height="2.5" fill="#111"/><rect x="5" y="-6.5" width="4" height="2.5" fill="#111"/><rect x="5" y="4" width="4" height="2.5" fill="#111"/><text x="-7" y="3" font-size="6" font-weight="900" fill="#fff" font-family="Arial Black,Arial,sans-serif">{num}</text></g>')
topcar(sx+34*math.cos(math.radians(ang)),sy+34*math.sin(math.radians(ang))-5,ang,'#d3171b',1)
topcar(sx+58*math.cos(math.radians(ang)),sy+58*math.sin(math.radians(ang))+5,ang,'#1f5fd6',2)
# compass
a('<g transform="translate(745,215)"><circle r="22" fill="#fff" stroke="#111" stroke-width="3"/><path d="M0,-17 L6,4 L0,0 L-6,4Z" fill="#d3171b" stroke="#111" stroke-width="1.2"/><text y="-26" text-anchor="middle" font-size="11" font-weight="900" fill="#111">N</text></g>')
# ---- header: black title band, chrome italic title, yellow-on-blue sub band
a('''<defs><linearGradient id="chrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#cfd6e0"/><stop offset=".5" stop-color="#6c7686"/><stop offset=".62" stop-color="#e8edf4"/><stop offset="1" stop-color="#fff"/></linearGradient>
<linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2a66"/><stop offset=".55" stop-color="#e8742a"/><stop offset="1" stop-color="#ffc13a"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#fff4b0"/><stop offset="1" stop-color="#fff4b0" stop-opacity="0"/></radialGradient>
<linearGradient id="yel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe45a"/><stop offset="1" stop-color="#e9a800"/></linearGradient>
<linearGradient id="wht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9c2cf"/></linearGradient></defs>
<rect x="14" y="14" width="1172" height="88" fill="#0b0b0e"/>
<text x="600" y="88" text-anchor="middle" font-size="76" font-weight="900" font-style="italic" font-family="Arial Black,Arial" fill="#000" transform="translate(4,4)" textLength="1060" lengthAdjust="spacingAndGlyphs">WATTLETON ROAD RALLY</text>
<text x="600" y="88" text-anchor="middle" font-size="76" font-weight="900" font-style="italic" font-family="Arial Black,Arial" fill="url(#chrome)" stroke="#222" stroke-width="1.5" textLength="1060" lengthAdjust="spacingAndGlyphs">WATTLETON ROAD RALLY</text>
<rect x="14" y="102" width="1172" height="50" fill="#1b3f9a"/><rect x="14" y="102" width="1172" height="4" fill="#d3171b"/>
<text x="600" y="140" text-anchor="middle" font-size="36" font-weight="900" font-style="italic" font-family="Arial Black,Arial" fill="#000" transform="translate(2,2)" textLength="560" lengthAdjust="spacingAndGlyphs">BEACONSFIELD 5K</text>
<text x="600" y="140" text-anchor="middle" font-size="36" font-weight="900" font-style="italic" font-family="Arial Black,Arial" fill="#ffd400" textLength="560" lengthAdjust="spacingAndGlyphs">BEACONSFIELD 5K</text>''')
def spark(x,y,s):
    a(f'<path transform="translate({x},{y}) scale({s})" d="M0,-20 L3,-3 L20,0 L3,3 L0,20 L-3,3 L-20,0 L-3,-3Z" fill="#fff" opacity=".95"/>')
for x,y,s in [(330,44,1.2),(905,30,1),(610,60,.8),(95,38,.8)]:spark(x,y,s)
# ---- scene panel (right): dusk sky, crowd lights, two rally cars
a('''<g transform="translate(806,168)"><clipPath id="sc"><rect width="364" height="400" rx="6"/></clipPath>
<g clip-path="url(#sc)"><rect width="364" height="400" fill="url(#dusk)"/>''')
random.seed(3)
for _ in range(40):
    a(f'<circle cx="{random.uniform(0,364):.0f}" cy="{random.uniform(150,250):.0f}" r="{random.uniform(2,5):.1f}" fill="#fff" opacity="{random.uniform(.3,.8):.2f}"/>')
a('''<path d="M0,250 L60,220 L120,245 L190,205 L260,240 L320,215 L364,235 L364,400 L0,400Z" fill="#2a1d3a" opacity=".85"/>
<path d="M-20,400 L150,250 L214,250 L400,400Z" fill="#3b3b40"/><path d="M175,250 L189,250 L215,400 L130,400Z" fill="#e9d9a0" opacity=".25"/>
<g stroke="#fff" stroke-width="3" opacity=".6"><line x1="20" y1="300" x2="150" y2="262"/><line x1="344" y1="300" x2="214" y2="262"/></g>''')
def lamp(x,y,r):
    a(f'<circle cx="{x}" cy="{y}" r="{r*3.2}" fill="url(#glow)" opacity=".85"/><circle cx="{x}" cy="{y}" r="{r}" fill="#fff" stroke="#222" stroke-width="2"/>')
def rally(x,y,s,fill,num,logo):
    a(f'<g transform="translate({x},{y}) scale({s})"><ellipse cx="100" cy="150" rx="105" ry="12" fill="#000" opacity=".5"/>'
      f'<rect x="2" y="96" width="30" height="54" rx="8" fill="#111"/><rect x="168" y="96" width="30" height="54" rx="8" fill="#111"/>'
      f'<path d="M18,100 L40,40 Q100,22 160,40 L182,100 Z" fill="{fill}" stroke="#111" stroke-width="3"/>'
      f'<path d="M48,44 Q100,32 152,44 L162,86 L38,86Z" fill="#14202e" stroke="#111" stroke-width="3"/><path d="M60,48 L92,46 L80,84 L52,84Z" fill="#fff" opacity=".18"/>'
      f'<path d="M6,96 L194,96 L190,138 Q100,150 10,138Z" fill="{fill}" stroke="#111" stroke-width="3"/>'
      f'<rect x="62" y="110" width="76" height="22" rx="4" fill="#15151a" stroke="#000" stroke-width="2"/><g stroke="#555" stroke-width="2"><line x1="72" y1="110" x2="72" y2="132"/><line x1="86" y1="110" x2="86" y2="132"/><line x1="100" y1="110" x2="100" y2="132"/><line x1="114" y1="110" x2="114" y2="132"/><line x1="128" y1="110" x2="128" y2="132"/></g>'
      f'<rect x="10" y="132" width="180" height="10" rx="4" fill="#15151a"/>'
      f'<circle cx="100" cy="64" r="0" fill="none"/><rect x="82" y="88" width="36" height="14" rx="3" fill="#fff" stroke="#111" stroke-width="2"/><text x="100" y="99" text-anchor="middle" font-size="11" font-weight="900" fill="#111" font-family="Arial Black,Arial,sans-serif">{num}</text>'
      f'<text x="100" y="31" text-anchor="middle" font-size="10" font-weight="900" fill="#fff" stroke="#111" stroke-width=".6" font-family="Arial Black,Arial,sans-serif">{logo}</text></g>')
    lamp(x+34*s,y+112*s,13*s);lamp(x+166*s,y+112*s,13*s)
    a(f'<circle cx="{x+10*s}" cy="{y+120*s}" r="0"/>')
rally(-22,196,1.12,'url(#yel)','9','WATTLETON')
rally(150,168,1.12,'url(#wht)','5','BEACONSFIELD')
for x,y,s in [(120,150,1),(300,140,.8),(190,195,.7)]:spark(x,y,s)
a('</g></g>')
# round badge like the "anniversary" sticker
a('''<g transform="translate(838,205)" filter="url(#sh)"><circle r="38" fill="#ffd400" stroke="#d3171b" stroke-width="5"/><text y="-6" text-anchor="middle" font-size="26" font-weight="900" font-style="italic" fill="#d3171b" font-family="Arial Black,Arial,sans-serif">5K</text><text y="12" text-anchor="middle" font-size="11" font-weight="900" fill="#111" font-family="Arial Black,Arial,sans-serif">FLAT RUN</text><text y="26" text-anchor="middle" font-size="9" font-weight="900" fill="#111" font-family="Arial Black,Arial,sans-serif">1 LAP</text></g>''')
# ---- contents card (bottom right) + inset thumbnails like the box
a('''<g transform="translate(806,582)" font-family="Arial,sans-serif">
<rect width="364" height="190" rx="6" fill="#0b0b0e" stroke="#f4f4f4" stroke-width="3"/>
<text x="16" y="30" font-size="17" font-weight="900" fill="#ffd400" font-style="italic" font-family="Arial Black,Arial,sans-serif">SET CONTENTS</text>
<g font-size="13" font-weight="700" fill="#fff"><text x="16" y="56">● 5,000 m of road circuit  ● 4 km markers</text><text x="16" y="78">● Start / Finish gantry  ● 2 schools on the grid</text><text x="16" y="100">● 1 hairpin (Maxwell Rd)  ● 2 rally cars</text></g>
<line x1="16" y1="112" x2="348" y2="112" stroke="#d3171b" stroke-width="2"/>
<text x="16" y="138" font-size="12" fill="#ddd" font-weight="700">Wattleton Rd · Aylesbury End · A40 London End</text>
<text x="16" y="156" font-size="12" fill="#ddd" font-weight="700">Park Lane · Candlemas Lane · Station Rd · Maxwell Rd</text>
<text x="16" y="178" font-size="10" fill="#999">Map © OpenStreetMap contributors · flatness not checked · hobby artwork</text>
</g>''')
a('</svg></body></html>')
open(__file__.rsplit('/',1)[0]+'/index.html','w').write("\n".join(o))
