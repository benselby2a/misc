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
<rect width="1200" height="800" fill="#fff6d6"/>
<!-- map panel -->
<rect x="30" y="120" width="860" height="650" rx="10" fill="url(#stripe)" stroke="#111" stroke-width="5"/>
<g opacity=".9">''')
# scattered trees
import random;random.seed(7)
for _ in range(90):
    x=random.uniform(48,872);y=random.uniform(138,752);r=random.uniform(5,9)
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
    a(f'<g transform="translate({x:.0f},{y:.0f}) rotate({r:.0f})" filter="url(#sh)"><rect x="-11" y="-5" width="22" height="10" rx="4" fill="{col}" stroke="#111" stroke-width="1.2"/><rect x="-2" y="-3.5" width="7" height="7" rx="2" fill="#bfe6ff" stroke="#111" stroke-width=".8"/><rect x="-10" y="-6.5" width="4" height="2.5" fill="#111"/><rect x="-10" y="4" width="4" height="2.5" fill="#111"/><rect x="5" y="-6.5" width="4" height="2.5" fill="#111"/><rect x="5" y="4" width="4" height="2.5" fill="#111"/><text x="-7" y="3" font-size="6" font-weight="900" fill="#fff" font-family="Arial Black">{num}</text></g>')
topcar(sx+34*math.cos(math.radians(ang)),sy+34*math.sin(math.radians(ang))-5,ang,'#d3171b',1)
topcar(sx+58*math.cos(math.radians(ang)),sy+58*math.sin(math.radians(ang))+5,ang,'#1f5fd6',2)
# compass
a('<g transform="translate(838,160)"><circle r="22" fill="#fff" stroke="#111" stroke-width="3"/><path d="M0,-17 L6,4 L0,0 L-6,4Z" fill="#d3171b" stroke="#111" stroke-width="1.2"/><text y="-26" text-anchor="middle" font-size="11" font-weight="900" fill="#111">N</text></g>')
# ---- header banner
a('''<rect width="1200" height="108" fill="url(#sky)"/><rect y="104" width="1200" height="8" fill="#111"/>
<rect y="96" width="1200" height="8" fill="url(#chk)"/>
<g class="ital" font-family="Arial Black,Arial"><text x="36" y="66" font-size="58" fill="#111" transform="translate(3,3)" font-style="italic">BEACONSFIELD</text><text x="36" y="66" font-size="58" fill="#ffd400" stroke="#111" stroke-width="2" font-style="italic">BEACONSFIELD</text>
<text x="660" y="50" font-size="22" fill="#fff" font-style="italic">WATTLETON ROAD</text><text x="660" y="80" font-size="30" fill="#fff" font-style="italic">GRAND PRIX · 5K</text></g>
<g transform="translate(1100,54)"><circle r="42" fill="#ffd400" stroke="#111" stroke-width="4"/><text y="-8" text-anchor="middle" font-size="30" font-weight="900" fill="#111" font-family="Arial Black">5K</text><text y="12" text-anchor="middle" font-size="12" font-weight="900" fill="#111" font-family="Arial Black">FLAT</text><text y="27" text-anchor="middle" font-size="12" font-weight="900" fill="#111" font-family="Arial Black">RUN</text></g>''')
# ---- right panel: contents + hero car
a('''<g transform="translate(910,130)">
<rect width="262" height="330" rx="10" fill="#fff" stroke="#111" stroke-width="4"/>
<rect width="262" height="34" rx="6" fill="#111"/><text x="131" y="24" text-anchor="middle" font-size="16" font-weight="900" fill="#ffd400" font-family="Arial Black">SET CONTENTS</text>
<g font-family="Arial,sans-serif" font-size="14" font-weight="700" fill="#111">
<text x="18" y="66">● 5,000 m of road circuit</text>
<text x="18" y="92">● 1 Start / Finish gantry</text>
<text x="18" y="118">● 4 kilometre markers</text>
<text x="18" y="144">● 2 schools on the grid</text>
<text x="18" y="170">● 1 hairpin (Maxwell Rd)</text>
<text x="18" y="196">● 0 hills*  · 1 out &amp; back</text>
</g>
<line x1="18" y1="212" x2="244" y2="212" stroke="#111" stroke-width="2" stroke-dasharray="4 4"/>
<text x="131" y="244" text-anchor="middle" font-size="26" font-weight="900" fill="#d3171b" font-style="italic" font-family="Arial Black">1 LAP = 5 KM</text>
<text x="131" y="270" text-anchor="middle" font-size="12" font-weight="700" fill="#333" font-family="Arial,sans-serif">Out Wattleton Rd · down Aylesbury End</text>
<text x="131" y="288" text-anchor="middle" font-size="12" font-weight="700" fill="#333" font-family="Arial,sans-serif">A40 · Park Lane · Candlemas Lane</text>
<text x="131" y="306" text-anchor="middle" font-size="12" font-weight="700" fill="#333" font-family="Arial,sans-serif">Station Rd · Maxwell Rd · and home</text>
</g>
<g transform="translate(905,480)" filter="url(#sh)">
 <path d="M10,60 C20,20 70,2 120,6 C150,8 168,28 190,30 L262,36 C275,38 280,52 276,64 L6,70 Z" fill="url(#car)" stroke="#111" stroke-width="4" stroke-linejoin="round"/>
 <path d="M84,10 C104,-8 140,-2 160,26 L84,26Z" fill="#bfe6ff" stroke="#111" stroke-width="3.5" transform="translate(0,6)"/>
 <rect x="118" y="30" width="64" height="22" rx="4" fill="#fff" stroke="#111" stroke-width="3"/><text x="150" y="48" text-anchor="middle" font-size="19" font-weight="900" fill="#111" font-family="Arial Black">5</text>
 <circle cx="70" cy="70" r="20" fill="#111"/><circle cx="70" cy="70" r="9" fill="#ccc" stroke="#111" stroke-width="2"/>
 <circle cx="222" cy="70" r="20" fill="#111"/><circle cx="222" cy="70" r="9" fill="#ccc" stroke="#111" stroke-width="2"/>
 <g stroke="#111" stroke-width="4" stroke-linecap="round" opacity=".7"><line x1="-30" y1="22" x2="-4" y2="22"/><line x1="-44" y1="42" x2="-8" y2="42"/><line x1="-26" y1="60" x2="-2" y2="60"/></g>
</g>
<g transform="translate(910,600)" font-family="Arial,sans-serif">
<rect width="262" height="170" rx="10" fill="#ffd400" stroke="#111" stroke-width="4"/>
<text x="131" y="44" text-anchor="middle" font-size="22" font-weight="900" fill="#111" font-style="italic" font-family="Arial Black">RUN IT. LAP IT.</text>
<text x="131" y="74" text-anchor="middle" font-size="13" font-weight="700" fill="#111">Slot-car style route map</text>
<text x="131" y="100" text-anchor="middle" font-size="12" font-weight="700" fill="#111">Lap length: 5.00 km (measured)</text>
<text x="131" y="126" text-anchor="middle" font-size="10.5" fill="#111">Map data © OpenStreetMap contributors</text>
<text x="131" y="146" text-anchor="middle" font-size="10.5" fill="#111">*Flatness not checked against elevation data</text>
</g>
<rect x="30" y="772" width="1140" height="20" fill="none"/>
<text x="30" y="790" font-size="11" font-family="Arial,sans-serif" font-weight="700" fill="#555">Hobby artwork – not an official product. Route approximates real roads; check before you run.</text>
</svg></body></html>''')
open(__file__.rsplit('/',1)[0]+'/index.html','w').write("\n".join(o))
