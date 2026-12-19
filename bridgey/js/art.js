const K='#2b2233';
const OL=`stroke="${K}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const OL2=`stroke="${K}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;

/* wrapper: outer = position, tap = tap bounce, inner = looping animation */
function W(x,y,s,inner,o={}){
  const sx=o.flip?-s:s;
  return `<g transform="translate(${x} ${y}) scale(${sx} ${s})"${o.say?` data-say="${o.say}" data-char="${o.char||''}" data-pitch="${o.pitch||1}" data-rate="${o.rate||.95}"`:''}><g><g class="${o.cls||''}"${o.delay!=null?` style="animation-delay:${o.delay}s"`:''}>${inner}</g></g></g>`;
}
function defs(){return `<defs>
<linearGradient id="day" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc4ec"/><stop offset="1" stop-color="#d3f0fb"/></linearGradient>
<linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121a3c"/><stop offset="1" stop-color="#3a3f78"/></linearGradient>
<linearGradient id="storm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f5b70"/><stop offset="1" stop-color="#9aa5b5"/></linearGradient>
<linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f2350"/><stop offset="1" stop-color="#7f6aa6"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#7dff8a" stop-opacity=".85"/><stop offset="1" stop-color="#7dff8a" stop-opacity="0"/></radialGradient>
<pattern id="check" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#fff"/><rect width="10" height="10" fill="#e8667e"/><rect x="10" y="10" width="10" height="10" fill="#e8667e"/></pattern>
</defs>`}
const sky=id=>`<rect width="400" height="260" fill="url(#${id})"/>`;
const sun=(x,y)=>`<g transform="translate(${x} ${y})"><g class="spin"><path d="M0 -36 V-27 M0 36 V27 M-36 0 H-27 M36 0 H27 M-25 -25 l6 6 M25 25 l-6 -6 M-25 25 l6 -6 M25 -25 l-6 6" stroke="#f2a51f" stroke-width="4" stroke-linecap="round"/></g><circle r="20" fill="#ffd84a" ${OL}/></g>`;
const cloud=(x,y,s,d=0,cls='drift')=>`<g transform="translate(${x} ${y}) scale(${s})"><g class="${cls}" style="animation-delay:-${d}s"><path d="M-30 10 a14 14 0 0 1 8 -24 a18 18 0 0 1 32 -4 a14 14 0 0 1 22 14 a10 10 0 0 1 -2 14 Z" fill="#fff" ${OL}/></g></g>`;
const moon=(x,y)=>`<g transform="translate(${x} ${y})"><circle r="18" fill="#fff3b0" ${OL}/><circle cx="-5" cy="-4" r="4" fill="#efdf8f"/><circle cx="6" cy="6" r="3" fill="#efdf8f"/></g>`;
function stars(n=14){let s='';const pts=[[30,20],[70,44],[120,16],[160,50],[210,22],[250,46],[290,14],[330,40],[370,22],[20,70],[100,80],[190,76],[280,72],[360,80]];for(let i=0;i<n;i++){const[a,b]=pts[i%pts.length];s+=`<circle cx="${a}" cy="${b}" r="2" fill="#fff6c8" class="twinkle" style="animation-delay:-${(i*.37)%2}s"/>`}return s}
const wind=(d,c='#fff',w=4)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" class="wind" opacity=".9"/>`;
function sfx(x,y,txt,size=30,rot=0,fill='#ffd84a',cls=''){return `<g transform="translate(${x} ${y}) rotate(${rot})"><g class="${cls}"><text class="sfx" font-size="${size}" text-anchor="middle" fill="${fill}">${txt}</text></g></g>`}
function bubble(x,y,txt,tx,ty){const w=txt.length*7.4+24,h=30;const bx=Math.max(x+16,Math.min(tx,x+w-16));
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#fff" ${OL}/><path d="M${bx-7} ${y+h-3} L${tx} ${ty} L${bx+7} ${y+h-3}" fill="#fff" ${OL}/><text x="${x+w/2}" y="${y+20}" text-anchor="middle" class="bt">${txt}</text></g>`}
function star(x,y,r,c='#ffd84a',cls='pulse',d=0){const q=r*.35;return `<g transform="translate(${x} ${y})"><g class="${cls}" style="animation-delay:-${d}s"><path d="M0 ${-r} L${q} ${-q} L${r} 0 L${q} ${q} L0 ${r} L${-q} ${q} L${-r} 0 L${-q} ${-q} Z" fill="${c}" ${OL2}/></g></g>`}
const heart=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><g class="pulse"><path d="M0 8 C-14 -2 -14 -14 -6 -14 C-2 -14 0 -10 0 -8 C0 -10 2 -14 6 -14 C14 -14 14 -2 0 8 Z" fill="#e8506e" ${OL2}/></g></g>`;
function sign(x,y,txt){const w=txt.length*8.5+18;return `<g><rect x="${x-3}" y="${y-32}" width="6" height="34" fill="#8a5a34" ${OL2}/><rect x="${x-w/2}" y="${y-54}" width="${w}" height="24" rx="4" fill="#e2b376" ${OL}/><text x="${x}" y="${y-37}" text-anchor="middle" class="bt" font-size="12">${txt}</text></g>`}
function flag(x,y,txt){const w=txt.length*7+14;return `<g><line x1="${x}" y1="${y}" x2="${x}" y2="${y-40}" stroke="${K}" stroke-width="3"/><rect x="${x}" y="${y-40}" width="${w}" height="18" rx="3" fill="#fff" ${OL2}/><text x="${x+w/2}" y="${y-27}" text-anchor="middle" class="bt" font-size="10.5">${txt}</text></g>`}
function flowers(list){return list.map(([x,y,c],i)=>`<g transform="translate(${x} ${y})"><line y2="8" stroke="#3d7a35" stroke-width="2"/><circle r="4" fill="${c}" ${OL2}/><circle r="1.5" fill="#ffd84a"/></g>`).join('')}

/* ---------- props ---------- */
function prawn(x,y,r=1,rot=0){return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${r})"><path d="M8 -2 A8 8 0 1 0 -2 8" fill="none" stroke="${K}" stroke-width="8.5" stroke-linecap="round"/><path d="M8 -2 A8 8 0 1 0 -2 8" fill="none" stroke="#f08a74" stroke-width="5.5" stroke-linecap="round"/><path d="M8 -2 A8 8 0 1 0 -2 8" fill="none" stroke="#fbc0b0" stroke-width="2" stroke-dasharray="2 3"/><path d="M-2 8 l-6 4 M-2 8 l-1 7" stroke="#d96a55" stroke-width="2.5" stroke-linecap="round"/></g>`}
function sandwich(x,y,s,o={}){const n=o.prawns??12;let p='';
  for(let i=0;i<n;i++){const row=i<6?0:1;p+=prawn(-30+(i%6)*12+(row?6:0),row?-13:-5,.5,row?-20:20)}
  return W(x,y,s,`${o.cursed?`<ellipse cx="0" cy="-10" rx="64" ry="38" fill="url(#glow)" class="pulse"/>`:''}
  <rect x="-40" y="-6" width="80" height="14" rx="6" fill="#f5deb0" ${OL}/>
  <path d="M-42 -6 q6 -7 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0" fill="#7ac74f" stroke="${K}" stroke-width="2.5"/>
  <path d="M-34 -10 q34 -6 68 0" stroke="#f29bb0" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${p}
  <g transform="rotate(-6)"><rect x="-40" y="-31" width="80" height="13" rx="6" fill="#f5deb0" ${OL}/><path d="M-32 -26 h64" stroke="#e2bd80" stroke-width="2"/></g>
  ${o.cursed?`<path d="M-52 -42 l4 -8 l4 8 M46 -46 l4 -8 l4 8 M-8 -52 l4 -8 l4 8" stroke="#3fcf54" stroke-width="3" fill="none" stroke-linecap="round"/>`:''}`,o)}
const plate=(x,y,rx)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx*.2}" fill="#dfe4ea" ${OL}/><ellipse cx="${x}" cy="${y-1}" rx="${rx*.72}" ry="${rx*.13}" fill="#eef1f4"/>`;
const lettuce=(x,y,s,cls,d=0)=>`<g transform="translate(${x} ${y}) scale(${s})"><g class="${cls}" style="animation-delay:-${d}s"><path d="M0 0 q10 -16 24 -6 q-4 14 -24 6 Z" fill="#7ac74f" ${OL2}/><path d="M3 -1 q10 -6 18 -4" stroke="#4f9a30" stroke-width="1.5" fill="none"/></g></g>`;
function brick(x,y,w,h,c,cls='',d=0){let st='';const n=Math.max(1,Math.round(w/10));for(let i=0;i<n;i++)st+=`<rect x="${x+w/n/2-2.5+i*w/n}" y="${y-3.5}" width="5" height="3.5" rx="1" fill="${c}" stroke="${K}" stroke-width="1.4"/>`;
  return `<g class="${cls}" style="animation-delay:${d}s">${st}<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="${c}" stroke="${K}" stroke-width="2"/></g>`}

/* ---------- buildings & landscapes ---------- */
function castle(x,y,s){const cr=(a)=>[0,8,16].map(d=>`<rect x="${a+d}" y="-82" width="6" height="8" fill="#c9c3b8" ${OL2}/>`).join('');
  return `<g transform="translate(${x} ${y}) scale(${s})">
  <rect x="-30" y="-50" width="60" height="50" fill="#b9b3a8" ${OL}/>
  ${cr(-44)}${cr(22)}
  <rect x="-44" y="-74" width="22" height="74" fill="#c9c3b8" ${OL}/><rect x="22" y="-74" width="22" height="74" fill="#c9c3b8" ${OL}/>
  <path d="M-10 0 v-18 a10 10 0 0 1 20 0 v18 Z" fill="#5a3b28" ${OL}/>
  <rect x="-36" y="-56" width="6" height="10" rx="3" fill="#3a2a22"/><rect x="30" y="-56" width="6" height="10" rx="3" fill="#3a2a22"/>
  <line x1="-33" y1="-82" x2="-33" y2="-108" stroke="${K}" stroke-width="3"/>
  <g class="flap"><path d="M-33 -108 l24 6 l-24 7 Z" fill="#d9486a" ${OL2}/></g></g>`}
function oldCathedral(x,y,s,o={}){
  const roof=`<path d="M-54 -34 L-44 -54 L26 -54 L34 -34 Z" fill="#8a5a44" ${OL}/>`;
  const win=[-40,-20,0].map(w=>`<path d="M${w} -8 v-12 a5 5 0 0 1 10 0 v12 Z" fill="#4a6fa5" ${OL2}/>`).join('');
  return `<g transform="translate(${x} ${y}) scale(${s})"${o.say?` data-say="${o.say}"`:''}><g>
  <rect x="-50" y="-34" width="82" height="34" fill="#e3dccb" ${OL}/>${win}
  <rect x="30" y="-64" width="22" height="64" fill="#e3dccb" ${OL}/><path d="M28 -64 L41 -82 L54 -64 Z" fill="#8a5a44" ${OL}/>
  <path d="M41 -82 V-94 M36 -89 H46" stroke="${K}" stroke-width="2.5"/><path d="M36 -30 v-10 a5 5 0 0 1 10 0 v10 Z" fill="#4a6fa5" ${OL2}/>
  ${o.roofOff?`<g class="roofoff">${roof}</g>`:roof}</g></g>`}
function salisbury(x,y,s,o={}){const win=[-96,-76,-56,30,50,70,90].map(w=>`<path d="M${w} -10 v-16 a4 4 0 0 1 8 0 v16 Z" fill="#4a6fa5" ${OL2}/>`).join('');
  return `<g transform="translate(${x} ${y}) scale(${s})"${o.say?` data-say="${o.say}"`:''}><g>
  <rect x="-108" y="-40" width="216" height="40" fill="#e3dccb" ${OL}/>
  <path d="M-112 -40 L-104 -56 L104 -56 L112 -40 Z" fill="#8f8a80" ${OL}/>
  <rect x="-122" y="-68" width="22" height="68" fill="#e3dccb" ${OL}/><path d="M-122 -68 l5 -10 l6 10 l5 -10 l6 10" fill="#e3dccb" ${OL2}/>
  <rect x="-36" y="-60" width="24" height="60" fill="#e3dccb" ${OL}/><path d="M-38 -60 L-24 -74 L-10 -60 Z" fill="#8f8a80" ${OL}/>
  ${win}
  <g class="grow"><rect x="-14" y="-98" width="28" height="58" fill="#e3dccb" ${OL}/><path d="M-6 -60 v-14 a4 4 0 0 1 12 0 v14 Z" fill="#4a6fa5" ${OL2}/>
  <path d="M-14 -98 L0 -192 L14 -98 Z" fill="#cfc8b6" ${OL}/><path d="M-9 -130 h18 M-6 -150 h12" stroke="#a9a293" stroke-width="2"/>
  <path d="M0 -192 V-204 M-5 -199 H5" stroke="${K}" stroke-width="2.5"/></g></g></g>`}
function hill(o={}){
  let s=`<path d="M-20 270 L-20 200 Q70 112 200 104 Q330 112 420 200 L420 270 Z" fill="#79bd62" ${OL}/>
  <ellipse cx="200" cy="124" rx="138" ry="26" fill="#93d37a" ${OL}/>
  <ellipse cx="200" cy="124" rx="118" ry="20" fill="#5c9a4b"/>
  <ellipse cx="200" cy="122" rx="102" ry="16" fill="#93d37a" ${OL}/>
  <ellipse cx="200" cy="121" rx="80" ry="11" fill="#5c9a4b"/>
  <ellipse cx="200" cy="119" rx="66" ry="8" fill="#a5dc8d" ${OL}/>`;
  s+=castle(176,120,.5)+oldCathedral(236,121,.48);
  return s}
function throneRoom(){return `<rect width="400" height="260" fill="#e9dcc2"/>
  <path d="M0 60 H400 M0 120 H400 M0 180 H400 M60 0 V60 M180 0 V60 M300 0 V60 M120 60 V120 M240 60 V120 M360 60 V120 M60 120 V180 M180 120 V180 M300 120 V180" stroke="#d6c6a6" stroke-width="3"/>
  <path d="M30 14 h44 v84 l-22 -13 l-22 13 Z" fill="#b8324a" ${OL}/><path d="M42 40 l4 -8 l6 6 l6 -6 l4 8 Z" fill="#f2c230" ${OL2}/>
  <path d="M326 14 h44 v84 l-22 -13 l-22 13 Z" fill="#b8324a" ${OL}/><path d="M338 40 l4 -8 l6 6 l6 -6 l4 8 Z" fill="#f2c230" ${OL2}/>
  <rect x="-10" y="215" width="420" height="50" fill="#a7754e" ${OL}/>`}
const throne=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-44 0 V-150 Q0 -186 44 -150 V0 Z" fill="#d9a520" ${OL}/><path d="M-34 0 V-142 Q0 -170 34 -142 V0 Z" fill="#7d2a3a" ${OL}/></g>`;
function meadow(){return sky('day')+sun(345,42)+cloud(80,46,.9,3)+cloud(240,28,.7,9)+
  `<path d="M-10 182 Q40 128 110 150 Q150 160 170 182 Z" fill="#79bd62" ${OL}/>`+castle(70,148,.28)+
  `<rect x="-10" y="178" width="420" height="90" fill="#8fcf78" ${OL}/>
  <path d="M-10 186 Q100 180 200 188 T410 184 V202 Q300 210 200 200 T-10 204 Z" fill="#6fb6e0" ${OL}/>
  <path d="M40 193 h20 M150 195 h24 M280 194 h18" stroke="#fff" stroke-width="2.5" stroke-linecap="round" class="wind"/>`+
  flowers([[30,232,'#fff'],[370,236,'#ffd84a'],[60,252,'#e8667e'],[350,252,'#fff'],[200,250,'#b48ce0']])}

/* ---------- characters ---------- */
function bridgey(x,y,s,o={}){o={char:'bridgey',pitch:0.85,rate:0.9,...o};
  const m=o.mode||'happy';
  let eyes=`<circle cx="-8" cy="-91" r="3.2" fill="${K}"/><circle cx="8" cy="-91" r="3.2" fill="${K}"/>`;
  let mouth=`<path d="M-7 -67 q7 6 14 0" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round"/>`,extra='';
  if(m==='asleep'){eyes=`<path d="M-13 -91 q5 4 10 0 M3 -91 q5 4 10 0" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round"/>`;mouth=`<ellipse cx="0" cy="-66" rx="5" ry="6" fill="#7a2a33" ${OL2}/>`}
  if(m==='sad'){mouth=`<path d="M-7 -64 q7 -6 14 0" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round"/>`;extra=`<path d="M-11 -86 q-4 7 0 10 q4 -3 0 -10 Z" fill="#7cc4ec" ${OL2}/>`}
  if(m==='wide'){eyes=`<circle cx="-8" cy="-91" r="6" fill="#fff" ${OL2}/><circle cx="8" cy="-91" r="6" fill="#fff" ${OL2}/><circle cx="-7" cy="-91" r="2.6" fill="${K}"/><circle cx="9" cy="-91" r="2.6" fill="${K}"/>`;mouth=`<path d="M-8 -68 q8 9 16 0 Z" fill="#7a2a33" ${OL2}/>`}
  const crownShape=`<path d="M-20 -102 L-20 -120 L-10 -110 L0 -124 L10 -110 L20 -120 L20 -102 Z" fill="#f2c230" ${OL}/><circle cx="0" cy="-108" r="3" fill="#d62f3a"/>`;
  let crown;
  if(o.nightcap) crown=`<path d="M-22 -98 Q-6 -130 36 -96 Q12 -112 22 -98 Z" fill="#5b7bd5" ${OL}/><rect x="-23" y="-102" width="46" height="8" rx="4" fill="#fff" ${OL2}/><circle cx="38" cy="-94" r="5" fill="#fff" ${OL2}/>`;
  else if(m==='asleep') crown=`<g transform="translate(1 15) rotate(-8 0 -110)">${crownShape}</g>`;
  else crown=`<g transform="rotate(-16 -10 -104)"><g class="crownslip">${crownShape}</g></g>`;
  const arms=o.sandwich
    ? `<ellipse cx="-30" cy="-38" rx="8" ry="15" fill="#b8324a" transform="rotate(14 -30 -38)" ${OL}/><circle cx="-34" cy="-24" r="6" fill="#f6c9a4" ${OL2}/>
       <ellipse cx="28" cy="-52" rx="8" ry="15" fill="#b8324a" transform="rotate(-50 28 -52)" ${OL}/>`+sandwich(42,-62,.34)+`<circle cx="36" cy="-62" r="6" fill="#f6c9a4" ${OL2}/>`
    : `<ellipse cx="-30" cy="-38" rx="8" ry="15" fill="#b8324a" transform="rotate(14 -30 -38)" ${OL}/><circle cx="-34" cy="-24" r="6" fill="#f6c9a4" ${OL2}/><ellipse cx="30" cy="-38" rx="8" ry="15" fill="#b8324a" transform="rotate(-14 30 -38)" ${OL}/><circle cx="34" cy="-24" r="6" fill="#f6c9a4" ${OL2}/>`;
  return W(x,y,s,`
  <ellipse cx="-12" cy="-4" rx="12" ry="6" fill="#3b2a20" ${OL}/><ellipse cx="12" cy="-4" rx="12" ry="6" fill="#3b2a20" ${OL}/>
  <path d="M-32 -6 Q-36 -62 0 -66 Q36 -62 32 -6 Z" fill="#b8324a" ${OL}/>
  <path d="M-32 -6 Q0 2 32 -6 L31 -15 Q0 -7 -31 -15 Z" fill="#fbf6ea" ${OL2}/>
  <circle cx="0" cy="-50" r="3" fill="#f2c230" ${OL2}/><circle cx="0" cy="-38" r="3" fill="#f2c230" ${OL2}/><circle cx="0" cy="-26" r="3" fill="#f2c230" ${OL2}/>
  ${arms}
  <circle cx="-22" cy="-86" r="5" fill="#f6c9a4" ${OL2}/><circle cx="22" cy="-86" r="5" fill="#f6c9a4" ${OL2}/>
  <circle cx="0" cy="-88" r="22" fill="#f6c9a4" ${OL}/>
  <circle cx="-14" cy="-78" r="4" fill="#f3a3a0" opacity=".7"/><circle cx="14" cy="-78" r="4" fill="#f3a3a0" opacity=".7"/>
  ${eyes}${extra}
  <circle cx="0" cy="-82" r="4.5" fill="#eaa184" ${OL2}/>
  ${mouth}
  <path d="M0 -76 C-8 -80 -16 -78 -19 -72 C-21 -68 -17 -65 -15 -68" fill="none" stroke="#5b3a22" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M0 -76 C8 -80 16 -78 19 -72 C21 -68 17 -65 15 -68" fill="none" stroke="#5b3a22" stroke-width="4.5" stroke-linecap="round"/>
  ${crown}`,o)}

function bishop(x,y,s,o={}){if(o.wide)o={char:'pudding',pitch:.85,rate:.88,...o};o={char:'roger',pitch:1,rate:0.95,...o};
  const robe=o.robe||'#f3efe6',trim=o.trim||'#d9a520';
  const body=o.wide?`<path d="M-40 -6 Q-42 -62 0 -66 Q42 -62 40 -6 Z" fill="${robe}" ${OL}/>`:`<path d="M-30 -6 Q-32 -62 0 -66 Q32 -62 30 -6 Z" fill="${robe}" ${OL}/>`;
  let eyes=`<circle cx="-7" cy="-88" r="3" fill="${K}"/><circle cx="7" cy="-88" r="3" fill="${K}"/>`;
  if(o.sleepy) eyes=`<path d="M-13 -87 h9 M4 -87 h9" stroke="${K}" stroke-width="3" stroke-linecap="round"/><path d="M-13 -88 q4.5 -5 9 0 M4 -88 q4.5 -5 9 0" fill="#f3c7a2" stroke="${K}" stroke-width="2"/>`;
  if(o.glasses) eyes+=`<circle cx="-7" cy="-88" r="7" fill="none" stroke="${K}" stroke-width="2"/><circle cx="7" cy="-88" r="7" fill="none" stroke="${K}" stroke-width="2"/>`;
  const scroll=o.scroll?`<g transform="translate(26 -40) rotate(-20)"><rect x="-4" y="-22" width="30" height="34" fill="#fbf1d0" ${OL2}/><path d="M2 -12 h18 M2 -4 h18 M2 4 h12" stroke="#8a7a5a" stroke-width="2"/><path d="M8 -18 l6 -6 l6 6" stroke="#4a6fa5" stroke-width="2" fill="none"/></g><circle cx="22" cy="-36" r="6" fill="#f3c7a2" ${OL2}/>`:'';
  return W(x,y,s,`
  <ellipse cx="-11" cy="-3" rx="10" ry="5" fill="#3b2a20" ${OL}/><ellipse cx="11" cy="-3" rx="10" ry="5" fill="#3b2a20" ${OL}/>
  ${body}<path d="M-6 -64 L-6 -6 L6 -6 L6 -64 Z" fill="${trim}" ${OL2}/>
  ${scroll}
  <circle cx="0" cy="-86" r="20" fill="#f3c7a2" ${OL}/>
  <circle cx="-12" cy="-78" r="4" fill="#f3a3a0" opacity=".7"/><circle cx="12" cy="-78" r="4" fill="#f3a3a0" opacity=".7"/>
  ${eyes}
  <path d="M-6 -76 q6 5 12 0" fill="none" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M-17 -100 L-17 -116 Q-8 -128 0 -138 Q8 -128 17 -116 L17 -100 Z" fill="${robe}" ${OL}/>
  <path d="M0 -132 V-104 M-7 -116 H7" stroke="${trim}" stroke-width="3.5"/>`,o)}

function keith(x,y,s,o={}){o={char:'keith',pitch:1.3,rate:1.05,...o};
  const tail=r=>`<g transform="rotate(${r} -12 -20)"><path d="M-10 -24 L-80 -40 L-76 -32 L-10 -16 Z" fill="#c98a4a" ${OL}/><path d="M-28 -27 l3 -6 M-44 -31 l3 -6 M-60 -35 l3 -6" stroke="${K}" stroke-width="2"/></g>`;
  const tails=o.duster?tail(48)+tail(66)+tail(84):tail(0);
  const legs=o.oneLeg
    ?`<path d="M3 -10 L3 0 M-3 0 h11 M-6 -12 l-8 -4 l-2 4" stroke="#a0662e" stroke-width="3" stroke-linecap="round" fill="none"/>`
    :`<path d="M-5 -10 L-7 0 M5 -10 L7 0 M-12 0 h8 M4 0 h8" stroke="#a0662e" stroke-width="3" stroke-linecap="round" fill="none"/>`;
  return W(x,y,s,`${tails}${legs}
  <path d="M6 -28 Q12 -38 12 -46 L26 -46 Q24 -34 18 -24 Z" fill="#1f5a5a" ${OL}/>
  <ellipse cx="0" cy="-22" rx="22" ry="14" fill="#b5562a" ${OL}/>
  <path d="M-15 -24 Q0 -35 10 -22 Q0 -13 -15 -24 Z" fill="#8a3f1e" ${OL2}/>
  <path d="M-8 -20 l3 3 l3 -3 M2 -16 l3 3 l3 -3 M-12 -12 l3 3 l3 -3" stroke="#e6a35f" stroke-width="1.5" fill="none"/>
  <ellipse cx="16" cy="-33" rx="7" ry="3" fill="#fff" ${OL2}/>
  <path d="M12 -55 l-3 -9 l7 5 Z M22 -56 l1 -9 l4 8 Z" fill="#1f5a5a" ${OL2}/>
  <circle cx="19" cy="-47" r="10" fill="#1f5a5a" ${OL}/>
  <ellipse cx="22" cy="-47" rx="5" ry="6" fill="#d8323a"/>
  <circle cx="22" cy="-48" r="2.5" fill="#fff"/><circle cx="22.6" cy="-48" r="1.3" fill="${K}"/>
  <path d="M28 -46 l9 2 l-9 3 Z" fill="#f2c230" ${OL2}/>`,o)}

function dog(x,y,s,o={}){o={char:'dog',pitch:1.2,rate:1.05,...o};
  return W(x,y,s,`
  <g transform="translate(-6 -42)"><g class="cape"><path d="M0 -2 Q-44 -18 -70 10 Q-52 8 -46 20 Q-30 8 -2 10 Z" fill="#d62f3a" ${OL}/></g></g>
  <g class="wag"><path d="M-24 -32 q-12 -8 -10 -26" fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="M-24 -32 q-12 -8 -10 -26" fill="none" stroke="#e8b46a" stroke-width="4.5" stroke-linecap="round"/></g>
  <rect x="-22" y="-22" width="9" height="22" rx="4" fill="#d9a35c" ${OL}/><rect x="-9" y="-22" width="9" height="22" rx="4" fill="#d9a35c" ${OL}/>
  <rect x="7" y="-22" width="9" height="22" rx="4" fill="#d9a35c" ${OL}/><rect x="18" y="-22" width="9" height="22" rx="4" fill="#d9a35c" ${OL}/>
  <ellipse cx="0" cy="-30" rx="28" ry="16" fill="#e8b46a" ${OL}/>
  <ellipse cx="4" cy="-23" rx="13" ry="6" fill="#f6dcb0"/>
  <path d="M12 -40 q14 8 26 -2" stroke="#2f6fd0" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="25" cy="-34" r="4" fill="#f2c230" ${OL2}/>
  <circle cx="28" cy="-52" r="17" fill="#e8b46a" ${OL}/>
  <ellipse cx="17" cy="-50" rx="7" ry="14" transform="rotate(18 17 -50)" fill="#8a5a34" ${OL}/>
  <ellipse cx="42" cy="-46" rx="11" ry="8" fill="#f6dcb0" ${OL}/>
  <circle cx="52" cy="-49" r="4" fill="${K}"/>
  <circle cx="32" cy="-57" r="3.2" fill="${K}"/><circle cx="33" cy="-58" r="1" fill="#fff"/>
  <path d="M40 -40 q5 4 10 0" fill="none" stroke="${K}" stroke-width="2" stroke-linecap="round"/>
  <path d="M43 -39 q2 6 6 2" fill="#e8506e" ${OL2}/>`,o)}

function witch(x,y,s,o={}){o={char:'witch',pitch:1.15,rate:0.9,...o};
  const skin='#cfe0b0';
  let arm=`<circle cx="22" cy="-30" r="6" fill="${skin}" ${OL2}/>`;
  if(o.wave) arm=`<g class="wave"><path d="M20 -50 L50 -102" stroke="#6b4a2a" stroke-width="5" stroke-linecap="round"/><path d="M50 -104 l3 -10 l3 10 l10 3 l-10 3 l-3 10 l-3 -10 l-10 -3 Z" fill="#9dff7a" ${OL2}/><circle cx="20" cy="-52" r="6" fill="${skin}" ${OL2}/></g>`;
  if(o.reach) arm=`<path d="M14 -56 L36 -96" stroke="#5b3f7a" stroke-width="10" stroke-linecap="round"/><circle cx="38" cy="-100" r="7" fill="${skin}" ${OL2}/>`;
  if(o.prawn) arm=`<path d="M14 -56 L24 -76" stroke="#5b3f7a" stroke-width="10" stroke-linecap="round"/>`+prawn(30,-90,.8,20)+`<circle cx="26" cy="-80" r="6" fill="${skin}" ${OL2}/>`;
  const brows=o.smile?'':`<path d="M-11 -94 l7 3 M9 -94 l-7 3" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/>`;
  const mouth=o.smile?`<path d="M-8 -74 q7 7 14 0" fill="none" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/>`:`<path d="M-8 -71 q7 -5 14 0" fill="none" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/>`;
  const nose=o.smile?'#f4a6b4':'#efe1b0';
  return W(x,y,s,`
  <path d="M-28 0 L-14 -66 L14 -66 L28 0 Z" fill="#5b3f7a" ${OL}/>
  <path d="M-20 -14 L20 -14" stroke="#8a6aae" stroke-width="3"/>
  <circle cx="-22" cy="-30" r="6" fill="${skin}" ${OL2}/>
  ${arm}
  <path d="M-18 -88 q-12 10 -6 26 M18 -88 q12 10 6 26" fill="none" stroke="#b6b2bd" stroke-width="5" stroke-linecap="round"/>
  <circle cx="0" cy="-84" r="18" fill="${skin}" ${OL}/>
  <circle cx="-6" cy="-88" r="2.6" fill="${K}"/><circle cx="7" cy="-88" r="2.6" fill="${K}"/>${brows}
  ${o.smile?`<circle cx="-11" cy="-78" r="3.5" fill="#f3a3a0" opacity=".8"/><circle cx="12" cy="-78" r="3.5" fill="#f3a3a0" opacity=".8"/>`:''}
  ${mouth}
  <path d="M3 -86 L32 -77 L3 -78 Z" fill="${nose}" ${OL2}/><path d="M12 -82 l2 3 M20 -80 l2 3" stroke="#b49d63" stroke-width="1.5"/><path d="M3 -86 l-4 -6 M3 -86 l0 -7" stroke="#5e9a3c" stroke-width="2"/>
  <path d="M-22 -98 L0 -152 L22 -98 Z" fill="#f07a2a" ${OL}/>
  <path d="M-17 -110 L-13.5 -118 L13.5 -118 L17 -110 Z M-10 -128 L-7.5 -134 L7.5 -134 L10 -128 Z" fill="#fff"/>
  <rect x="-30" y="-102" width="60" height="7" rx="3" fill="#f07a2a" ${OL}/>`,o)}

function cat(x,y,s,o={}){o={char:'cat',pitch:1.35,rate:1,...o};
  return W(x,y,s,`
  <path d="M12 -6 q26 -2 22 -28" fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="M12 -6 q26 -2 22 -28" fill="none" stroke="#8e8aa0" stroke-width="4.5" stroke-linecap="round"/>
  <ellipse cx="0" cy="-14" rx="16" ry="14" fill="#8e8aa0" ${OL}/>
  <path d="M-14 -40 L-12 -53 L-5 -44 Z M-3 -44 L4 -53 L6 -40 Z" fill="#8e8aa0" ${OL2}/>
  <circle cx="-4" cy="-34" r="11" fill="#8e8aa0" ${OL}/>
  ${o.asleep?`<path d="M-10 -35 q2.5 2 5 0 M0 -35 q2.5 2 5 0" stroke="${K}" stroke-width="2" fill="none"/>`:`<circle cx="-8" cy="-36" r="2.2" fill="#3aa65a"/><circle cx="1" cy="-36" r="2.2" fill="#3aa65a"/>`}
  <path d="M-5 -31 l2 2 l2 -2 Z" fill="#f29bb0"/>
  <g class="${o.whisk?'whisk':''}"><path d="M3 -31 h13 M3 -28 l13 3 M-13 -31 h-13 M-13 -28 l-13 3" stroke="${K}" stroke-width="1.5"/></g>
  ${o.sauce?`<circle cx="-6" cy="-44" r="5" fill="#f29bb0" ${OL2}/><circle cx="3" cy="-20" r="6" fill="#f29bb0" ${OL2}/><circle cx="-10" cy="-14" r="3" fill="#f29bb0"/>`:''}`,o)}

function gull(x,y,s,o={}){o={char:'gull',pitch:1.3,rate:1.1,...o};return W(x,y,s,`
  <ellipse cx="0" cy="0" rx="18" ry="9" fill="#fff" ${OL}/><circle cx="16" cy="-6" r="7" fill="#fff" ${OL}/>
  <path d="M22 -6 l10 2 l-10 3 Z" fill="#f2c230" ${OL2}/><circle cx="18" cy="-8" r="1.6" fill="${K}"/>
  <circle cx="18.5" cy="-8" r="4.6" fill="#dff3ff" fill-opacity=".55" stroke="${K}" stroke-width="1.8"/><path d="M14 -9 l-7 -2" stroke="${K}" stroke-width="1.6" stroke-linecap="round"/>
  ${o.steamy?`<path d="M16 -16 q2 -4 0 -7 M21 -16 q2 -4 0 -7" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" class="twinkle"/>`:''}
  ${o.stand?`<path d="M-3 8 V19 M5 8 V19 M-7 19 h6 M1 19 h7" stroke="#f2a51f" stroke-width="3" stroke-linecap="round"/>`:''}
  <path d="M-17 -2 l-9 -5 l2 9 Z" fill="#c9cfd6" ${OL2}/>
  <g class="wing"><path d="M-6 -4 Q0 -28 14 -30 Q8 -14 6 -4 Z" fill="#c9cfd6" ${OL}/></g>`,o)}

function person(x,y,s,o={}){o=o.tall?{char:'ben',pitch:.9,rate:1.05,...o}:{char:'person',pitch:0.95,rate:0.95,...o};
  const k=o.kind||'priest';
  const robe=k==='soldier'?'#8d939e':k==='roman'?'#b8324a':'#5b4636';
  let body=`<ellipse cx="-8" cy="-3" rx="8" ry="4" fill="#3b2a20" ${OL2}/><ellipse cx="8" cy="-3" rx="8" ry="4" fill="#3b2a20" ${OL2}/><path d="M-18 -4 Q-20 -46 0 -50 Q20 -46 18 -4 Z" fill="${robe}" ${OL}/>`;
  if(k==='soldier') body+=`<path d="M-12 -40 h24 M-14 -30 h28 M-15 -20 h30" stroke="#6f7580" stroke-width="2" stroke-dasharray="2 3"/><line x1="24" y1="0" x2="24" y2="-82" stroke="#8a5a34" stroke-width="3"/><path d="M24 -92 l-5 10 h10 Z" fill="#c9cfd6" ${OL2}/>`;
  if(k==='roman') body+=`<rect x="-14" y="-42" width="28" height="18" fill="#d9a520" ${OL2}/>`;
  const brows=o.mood==='cross'?`<path d="M-10 -72 l6 2 M10 -72 l-6 2" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/>`:'';
  const mouth=o.mood==='cross'?`<path d="M-5 -56 q5 -4 10 0" fill="none" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/>`:`<path d="M-5 -58 q5 4 10 0" fill="none" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/>`;
  let head;
  if(o.hood) head=`<path d="M-22 -40 Q-26 -94 0 -96 Q26 -94 22 -40 Z" fill="${robe}" ${OL}/><path d="M-19 -48 l-14 -16 M19 -48 l14 -16" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M-19 -48 l-14 -16 M19 -48 l14 -16" stroke="${robe}" stroke-width="2.5" stroke-linecap="round"/>`;
  else{
    head=`<circle cx="0" cy="-64" r="14" fill="#f3c7a2" ${OL}/><circle cx="-5" cy="-66" r="2" fill="${K}"/><circle cx="5" cy="-66" r="2" fill="${K}"/>${brows}${mouth}`;
    if(k==='soldier') head+=`<path d="M-15 -68 Q-15 -88 0 -90 Q15 -88 15 -68 Z" fill="#9aa3ad" ${OL}/><rect x="-2" y="-70" width="4" height="11" fill="#9aa3ad" ${OL2}/>`;
    if(k==='roman') head+=`<path d="M-15 -68 Q-15 -88 0 -90 Q15 -88 15 -68 Z" fill="#d9a520" ${OL}/><path d="M-10 -88 Q0 -104 12 -88 Z" fill="#d62f3a" ${OL2}/>`;
    if(k==='priest') head+=`<path d="M-15 -58 Q-19 -84 0 -84 Q19 -84 15 -58" fill="none" stroke="${K}" stroke-width="7"/><path d="M-15 -58 Q-19 -84 0 -84 Q19 -84 15 -58" fill="none" stroke="${robe}" stroke-width="4"/>`;
  }
  if(o.tall){
    body=body.replace(/<ellipse cx="-8".*?\/><ellipse cx="8".*?\/>/,'');
    const legs=`<rect x="-12" y="-42" width="8" height="40" rx="3" fill="#f3c7a2" ${OL2}/><rect x="4" y="-42" width="8" height="40" rx="3" fill="#f3c7a2" ${OL2}/><path d="M-12 -14 h8 M-12 -24 h8 M4 -14 h8 M4 -24 h8" stroke="#8a5a34" stroke-width="2"/><ellipse cx="-9" cy="-2" rx="8" ry="4" fill="#8a5a34" ${OL2}/><ellipse cx="9" cy="-2" rx="8" ry="4" fill="#8a5a34" ${OL2}/>`;
    const bonk=o.bonk?`<circle cx="4" cy="-128" r="5" fill="#f08a8a" ${OL2}/><g transform="translate(0 -146)"><g class="spin" style="animation-duration:2s">${[0,1,2].map(i=>{const a=i*2.09;return `<path transform="translate(${Math.cos(a)*18} ${Math.sin(a)*6})" d="M0 -5 L1.5 -1.5 L5 0 L1.5 1.5 L0 5 L-1.5 1.5 L-5 0 L-1.5 -1.5 Z" fill="#ffd84a" stroke="${K}" stroke-width="1.2"/>`}).join('')}</g></g>`:'';
    return W(x,y,s,legs+`<g transform="translate(0 -36)">${body}${head}</g>`+bonk,o)}
  return W(x,y,s,body+head,o)}

function bard(x,y,s,o={}){o={char:'joanna',pitch:1.1,rate:.95,...o};
  return W(x,y,s,`
  <ellipse cx="-9" cy="-3" rx="8" ry="4" fill="#3b2a20" ${OL2}/><ellipse cx="9" cy="-3" rx="8" ry="4" fill="#3b2a20" ${OL2}/>
  <path d="M-26 -4 Q-24 -56 0 -60 Q24 -56 26 -4 Z" fill="#2f8a6a" ${OL}/>
  <path d="M-10 -58 L0 -40 L10 -58" fill="none" stroke="#f2c230" stroke-width="3"/>
  <path d="M-16 -82 q-6 18 2 30 M16 -82 q6 18 -2 30" fill="none" stroke="#8a4a24" stroke-width="7" stroke-linecap="round"/>
  <circle cx="0" cy="-78" r="17" fill="#f6c9a4" ${OL}/>
  <path d="M-6 -82 q2.5 -3 5 0 M2 -82 q2.5 -3 5 0" stroke="${K}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <circle cx="-10" cy="-73" r="3.5" fill="#f3a3a0" opacity=".7"/><circle cx="10" cy="-73" r="3.5" fill="#f3a3a0" opacity=".7"/>
  <ellipse cx="0" cy="-69" rx="4" ry="3.5" fill="#7a2a33" ${OL2}/>
  <path d="M-20 -92 Q0 -108 22 -92 Q2 -86 -20 -92 Z" fill="#7d2a3a" ${OL}/>
  <path d="M10 -100 Q30 -128 40 -126 Q28 -112 14 -98" fill="#f2c230" ${OL2}/>
  <g transform="rotate(-30 4 -32)"><ellipse cx="4" cy="-26" rx="15" ry="12" fill="#b07a3e" ${OL}/><circle cx="4" cy="-26" r="4" fill="#5a3b28"/><rect x="0" y="-62" width="7" height="26" fill="#8a5a34" ${OL2}/><path d="M2 -60 V-24 M5 -60 V-24" stroke="#fbf1d0" stroke-width="1"/></g>
  <circle cx="-14" cy="-34" r="6" fill="#f6c9a4" ${OL2}/>
  ${[0,1,2].map(i=>`<g transform="translate(${28+i*12} ${-80-i*14})"><g class="zzz" style="animation-delay:-${i}s"><path d="M0 0 V-12 l7 -3" fill="none" stroke="${K}" stroke-width="2"/><ellipse cx="-2" cy="0" rx="3.5" ry="2.6" fill="${K}"/></g></g>`).join('')}`,o)}

/* ---------- christmas helpers ---------- */
const nightSky=()=>sky('night')+stars(14)+moon(350,36);
function snow(n=26){let s='';for(let i=0;i<n;i++){const x=(i*53)%400+((i*7)%11),d=(i*0.37)%6;s+=`<g transform="translate(${x} -10)"><g class="snow" style="animation-delay:-${d.toFixed(2)}s;animation-duration:${5+(i%4)}s"><circle r="${1.6+(i%3)}" fill="#fff" opacity=".9"/></g></g>`}return s}
const snowGround=(y=222,c='#f4f8fb')=>`<path d="M-10 ${y} Q100 ${y-8} 200 ${y} T410 ${y-4} V270 H-10 Z" fill="${c}" ${OL}/>`;
function tree(x,y,s,o={}){const tiers=[[-56,0,56,0,0,-50],[-46,-36,46,-36,0,-84],[-36,-68,36,-68,0,-112]];
  let t=`<rect x="-8" y="-14" width="16" height="16" fill="#7a4f2a" ${OL2}/>`;
  tiers.forEach(([a,b,c,d,e,f])=>t+=`<path d="M${a} ${b-12} L${c} ${d-12} L${e} ${f-12} Z" fill="#2f8a4a" ${OL}/>`);
  t+=`<path d="M-44 -26 Q0 -14 44 -30 M-34 -60 Q0 -48 34 -62 M-24 -92 Q0 -82 24 -92" fill="none" stroke="#f2c230" stroke-width="3"/>`;
  [[-30,-20,'#d62f3a'],[22,-24,'#2f6fd0'],[-12,-52,'#f2c230'],[18,-56,'#d62f3a'],[-4,-84,'#2f6fd0'],[30,-12,'#f29bb0'],[-20,-70,'#9dff7a']].forEach(([a,b,c],i)=>t+=`<circle cx="${a}" cy="${b}" r="5" fill="${c}" ${OL2} class="twinkle" style="animation-delay:-${i*.3}s"/>`);
  if(o.star!==false)t+=`<g transform="translate(0 -128)">${star(0,0,14,'#ffd84a','pulse',0)}</g>`;
  return `<g transform="translate(${x} ${y}) scale(${s})">${t}</g>`}
function cog(x,y,r,c,o={}){let teeth='';const n=Math.max(8,Math.round(r/3));for(let i=0;i<n;i++){const a=i*360/n;teeth+=`<rect x="-4" y="${-r-7}" width="8" height="10" rx="1.5" fill="${c}" ${OL2} transform="rotate(${a})"/>`}
  const crack=o.crack?`<path d="M${r*.1} ${-r*1.12} L${r*.42} ${-r*.98} L${r*.3} ${-r*.74} L${r*.18} ${-r*.8} Z" fill="#1c1410" stroke="${K}" stroke-width="2"/><path d="M${r*.2} ${-r*.98} L${r*.04} ${-r*.76} L${r*.2} ${-r*.56} L${-r*.02} ${-r*.36} L${r*.08} ${-r*.2}" fill="none" stroke="#ffb347" stroke-width="${Math.max(5,r*.12)}" stroke-linecap="round" stroke-linejoin="round"/><path d="M${r*.2} ${-r*.98} L${r*.04} ${-r*.76} L${r*.2} ${-r*.56} L${-r*.02} ${-r*.36} L${r*.08} ${-r*.2}" fill="none" stroke="${K}" stroke-width="${Math.max(2.5,r*.05)}" stroke-linecap="round" stroke-linejoin="round"/>`:'';
  const studs=o.lego?[[-r*.4,-r*.4],[r*.4,-r*.4],[-r*.4,r*.4],[r*.4,r*.4]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="${r*.13}" fill="${c}" stroke="${K}" stroke-width="1.5"/>`).join(''):'';
  return `<g transform="translate(${x} ${y})"><g class="${o.spin||''}" style="${o.rev?'animation-direction:reverse;':''}">${teeth}<circle r="${r}" fill="${c}" ${OL}/><circle r="${r*.25}" fill="#5a3b28" ${OL2}/>${o.lego?'':`<path d="M0 ${-r*.8} V${r*.8} M${-r*.8} 0 H${r*.8}" stroke="${K}" stroke-width="2.5" opacity=".5"/>`}${studs}${crack}</g></g>`}
function towerInside(){return `<rect width="400" height="260" fill="#4a3a30"/><path d="M0 50 H400 M0 110 H400 M0 170 H400 M70 0 V50 M210 0 V50 M330 0 V50 M140 50 V110 M280 50 V110 M60 110 V170 M200 110 V170 M340 110 V170" stroke="#3d2f27" stroke-width="3"/><rect x="-10" y="232" width="420" height="40" fill="#6a5040" ${OL}/>`}
function bell(x,y,s){return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30 0 Q-28 -46 0 -50 Q28 -46 30 0 L36 8 H-36 Z" fill="#d9a520" ${OL}/><circle cy="12" r="7" fill="#a8781a" ${OL2}/><rect x="-6" y="-60" width="12" height="12" fill="#8a5a34" ${OL2}/></g>`}
function pendulum(x,y,len,cls){return `<g transform="translate(${x} ${y})"><g class="${cls||''}"><line x1="0" y1="0" x2="0" y2="${len}" stroke="${K}" stroke-width="7"/><line x1="0" y1="0" x2="0" y2="${len}" stroke="#a8781a" stroke-width="4"/><circle cy="${len}" r="18" fill="#d9a520" ${OL}/></g></g>`}
function sleigh(x,y,s){const deer=i=>`<g transform="translate(${-70-i*34} ${-6-i*4}) scale(-1 1)"><ellipse rx="13" ry="6" fill="#1b1720"/><path d="M8 -4 l8 -10 M10 -10 l4 -4 M12 -8 l6 -2 M-8 4 v8 M8 4 v8" stroke="#1b1720" stroke-width="2.5" stroke-linecap="round"/><circle cx="12" cy="-6" r="4" fill="#1b1720"/>${i===2?'<circle cx="17" cy="-6" r="2.4" fill="#ff4a4a"/>':''}</g>`;
  return `<g transform="translate(${x} ${y}) scale(${-s} ${s})"><g class="drift">${[0,1,2].map(deer).join('')}<path d="M-56 -6 L-20 0" stroke="#1b1720" stroke-width="1.5"/><path d="M-22 -10 H20 Q28 -10 26 4 H-18 Q-26 4 -22 -10 Z" fill="#1b1720"/><path d="M-26 8 H28 Q34 8 34 2" fill="none" stroke="#1b1720" stroke-width="2.5"/><circle cx="2" cy="-18" r="7" fill="#1b1720"/><path d="M14 -14 l10 -6 l4 8 Z" fill="#1b1720"/></g></g>`}
const holly=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 q-10 -6 -18 0 q4 -6 0 -12 q8 2 18 12 Z" fill="#2f8a4a" ${OL2}/><path d="M0 0 q10 -6 18 0 q-4 -6 0 -12 q-8 2 -18 12 Z" fill="#2f8a4a" ${OL2}/><circle cx="-3" cy="-2" r="3.5" fill="#d62f3a" ${OL2}/><circle cx="3" cy="-4" r="3.5" fill="#d62f3a" ${OL2}/></g>`;
function mitre(x,y,s,c='#7d5aa6'){return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-10 0 L-10 -14 Q-4 -22 0 -28 Q4 -22 10 -14 L10 0 Z" fill="${c}" ${OL2}/><path d="M0 -24 V-4 M-5 -14 H5" stroke="#f2c230" stroke-width="2.5"/></g>`}
function jumper(x,y,s){return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="-30" rx="27" ry="15" fill="#d62f3a" ${OL}/><path d="M-22 -24 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6" fill="none" stroke="#fff" stroke-width="2.5"/>${star(-6,-36,4,'#fff','',0)}${star(10,-38,3,'#fff','',0)}</g>`}
function paperCrown(x,y,s,c='#f2c230'){return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 0 V-10 L-8 -4 L-3 -12 L2 -4 L7 -12 L12 -4 L14 -10 V0 Z" fill="${c}" ${OL2}/></g>`}
function cracker(x,y,s,c='#d62f3a',rot=0){return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M-34 -8 L-22 -4 L-22 4 L-34 8 Z M34 -8 L22 -4 L22 4 L34 8 Z" fill="${c}" ${OL2}/><rect x="-22" y="-6" width="44" height="12" rx="3" fill="${c}" ${OL2}/><path d="M-12 -6 V6 M12 -6 V6" stroke="#f2c230" stroke-width="3"/></g>`}
function mincepies(x,y,s){return `<g transform="translate(${x} ${y}) scale(${s})">${plate(0,0,40)}${[-18,0,18,-9,9].map((a,i)=>`<g transform="translate(${a} ${i<3?-6:-14})"><ellipse rx="9" ry="5" fill="#d9a35c" ${OL2}/>${star(0,-2,3.5,'#f6dcb0','',0)}</g>`).join('')}</g>`}
const lanternGlow=(x,y)=>`<g transform="translate(${x} ${y})"><circle r="22" fill="#ffd84a" opacity=".25" class="pulse"/><rect x="-6" y="-8" width="12" height="16" fill="#ffe27a" ${OL2}/><path d="M-7 -8 h14 l-3 -4 h-8 Z" fill="#3b2a20"/></g>`;
const notes=(x,y)=>[0,1,2].map(i=>`<g transform="translate(${x+i*16} ${y-i*12})"><g class="zzz" style="animation-delay:-${i}s"><path d="M0 0 V-12 l7 -3" fill="none" stroke="${K}" stroke-width="2"/><ellipse cx="-2" cy="0" rx="3.5" ry="2.6" fill="${K}"/></g></g>`).join('');
const cathedralNight=(x,y,s)=>salisbury(x,y,s)+`<g transform="translate(${x} ${y}) scale(${s})">${[-92,-72,-52,34,54,74,94].map(w=>`<path d="M${w-4} -10 v-16 a4 4 0 0 1 8 0 v16 Z" fill="#ffd84a" opacity=".8"/>`).join('')}</g>`;
const ben=(x,y,s,o={})=>person(x,y,s,{kind:'roman',tall:true,...o});
const pudding=(x,y,s,o={})=>bishop(x,y,s,{wide:true,robe:'#7d5aa6',trim:'#f2c230',...o});
const roger=(x,y,s,o={})=>bishop(x,y,s,{glasses:true,...o});

/* ---------- scenes ---------- */
const S={
cover:()=>nightSky()+snow()+cathedralNight(200,214,.8)+snowGround(214)+tree(330,236,.75)+
  bridgey(80,254,.85,{sandwich:true,say:'I am Lord Bridgey!'})+dog(190,256,.8,{say:'Woof! Look at my jumper!'})+jumper(190,256,.8)+
  keith(262,256,.8,{say:'Kok-kok! Merry Christmas!'})+sfx(200,46,'MERRY CHRISTMAS!',26,-4,'#ffd84a'),
snowfall:()=>sky('storm')+snow(34)+salisbury(255,226,.72)+snowGround(222)+bridgey(100,254,1.15,{say:'The biggest Christmas feast EVER!'})+
  bubble(14,24,'Biggest feast EVER!',100,100)+holly(360,236,1.4),
court:()=>sky('day')+snow(12)+salisbury(330,208,.45)+snowGround(222)+
  bubble(10,14,'Good morning Salisbury!',48,150)+
  bridgey(48,254,.78,{say:'Good morning Salisbury!'})+
  roger(122,254,.78,{say:'Just one more brick…'})+brick(78,254,20,9,'#d62f3a')+brick(150,254,20,9,'#2f6fd0')+brick(112,253,18,9,'#f2c230')+
  pudding(196,254,.78,{sleepy:true,say:'Zzzzz… amen… zzzzz…'})+sfx(204,120,'Zzz…',18,-4,'#5a6fa0','zzz')+
  keith(292,254,.78,{say:'Kok-kok! I’m Keith!',cls:'bob'})+
  `<path d="M338 226 h-14 M342 214 h-20 M340 238 h-12" stroke="#8a97ab" stroke-width="3" stroke-linecap="round" opacity=".6"/>`+
  dog(366,254,.55,{say:'Woof! Zoom! Any prawns?'})+jumper(366,254,.55),

town:()=>sky('day')+snow(14)+snowGround(222)+
  `<rect x="128" y="124" width="76" height="98" fill="#e3dccb" ${OL}/><path d="M118 126 L166 94 L214 126 Z" fill="#8f8a80" ${OL}/><rect x="150" y="150" width="30" height="34" rx="3" fill="#4a6fa5" ${OL2}/><rect x="188" y="84" width="12" height="26" fill="#b9b3a8" ${OL2}/>`+
  `<g transform="translate(96 0)"><line x1="0" y1="140" x2="0" y2="226" stroke="${K}" stroke-width="4"/><rect x="-12" y="136" width="24" height="9" fill="#ffe27a" ${OL2}/></g>`+
  ben(80,254,.82,{bonk:true,say:'Ouch! Who put that there?'})+
  gull(166,86,1.4,{cls:'bob',say:'Squawk! Fourteen chimneys. All present!'})+
  bard(250,254,.9,{say:'What rhymes with prawn? Yawn? Dawn? Cornflakes?'})+
  witch(332,254,.82,{smile:true,wave:true,say:'Hello, Salisbury! Sparkly wave!'}),

party:()=>nightSky()+snow(10)+cathedralNight(200,210,.6)+snowGround(212)+
  `<path d="M-10 78 Q60 112 130 82 T270 82 T410 78" fill="none" stroke="${K}" stroke-width="2.5"/>`+
  [20,80,140,200,260,320,380].map((x,i)=>lanternGlow(x,[96,104,92,88,98,96,86][i])).join('')+
  sfx(200,40,'PARTY!',30,-3,'#ffd84a','pulse')+
  bridgey(40,256,.72,{mode:'wide',cls:'bob',say:'Everybody dance!'})+
  dog(100,256,.62,{cls:'bob',say:'Woof! Victory lap!'})+jumper(100,256,.62)+
  keith(188,256,.7,{say:'Kok-kok! One, two, three!',cls:'bob'})+
  pudding(258,256,.72,{sleepy:true,say:'Zzz… lovely waltz… zzz…'})+
  ben(318,256,.74,{bonk:true,say:'Ouch! Who put that there?'})+
  witch(372,256,.66,{smile:true,wave:true,say:'More sparkles!'})+
  gull(300,60,1,{cls:'bob',say:'Squawk! Loop-the-loop!'}),

sandwich:()=>`<rect width="400" height="260" fill="#f6e3ae"/><rect x="-10" y="168" width="420" height="100" fill="url(#check)" ${OL}/>`+plate(210,214,118)+
  sandwich(210,206,2.2,{say:'Twelve prawns, holly and extra sauce!'})+holly(210,128,2)+bridgey(60,254,.85,{say:'Turkey is for peasants!'})+
  bubble(220,20,'We’re having prawns!',280,60),
clock:()=>towerInside()+cog(110,120,46,'#a87a4a',{spin:'spin'})+cog(186,92,28,'#8a6a40',{spin:'spin',rev:true})+cog(240,150,36,'#a87a4a',{spin:'spin'})+bell(330,110,1.2)+pendulum(160,150,70,'swing')+
  bard(330,254,1.05,{say:'One of the oldest clocks in the world!'})+sfx(120,40,'TICK… TOCK…',22,-4,'#ffd84a'),
tree:()=>sky('day')+snow(14)+snowGround(226)+tree(200,236,1.5,{star:false})+
  ben(300,254,1.05,{bonk:true,say:'The star is on! Ouch!'})+`<g transform="translate(200 48)">${star(0,0,14,'#ffd84a','pulse',0)}</g>`+
  roger(80,254,1.05,{say:'The biggest tree in Salisbury!'}),
choir:()=>`<rect width="400" height="260" fill="#ddd3c1"/><path d="M290 200 V80 Q330 30 370 80 V200 Z" fill="#4a6fa5" ${OL}/><path d="M330 46 V200 M290 120 H370" stroke="${K}" stroke-width="3"/><rect x="-10" y="215" width="420" height="50" fill="#9a8a72" ${OL}/>`+
  person(60,252,.95,{kind:'priest',hood:true})+person(112,252,.95,{kind:'priest',hood:true})+person(164,252,.95,{kind:'priest',hood:true})+
  keith(250,250,1.25,{say:'Kok-kok! (That means: everybody sing!)',cls:'bob'})+notes(110,150)+notes(260,150),
verses:()=>sky('dusk')+stars(5)+snowGround(222,'#d9e2ee')+bard(150,252,1.3,{say:'Only eleven verses!'})+
  `<g transform="translate(240 200) rotate(-8)"><rect x="-20" y="-60" width="40" height="88" fill="#fbf1d0" ${OL2}/>${[0,1,2,3,4,5,6,7,8,9,10].map(i=>`<path d="M-14 ${-52+i*7} h28" stroke="#8a7a5a" stroke-width="2"/>`).join('')}</g>`+
  bridgey(340,254,.8,{say:'Is that the time?'})+sfx(320,60,'ELEVEN VERSES?!',22,-6,'#ffd84a'),
louise:()=>nightSky()+snow(16)+cloud(110,80,.6,3)+cathedralNight(140,240,.55)+snowGround(236,'#dfe8f2')+gull(250,110,1.8,{cls:'bob',say:'Squawk! Chief Sleigh Spotter on duty!'})+
  bubble(150,20,'No sleigh yet!',240,90),
cook:()=>`<rect width="400" height="260" fill="#f6e3ae"/><rect x="40" y="30" width="80" height="64" rx="6" fill="#c9dcec" ${OL}/>${snow(6)}<rect x="-10" y="176" width="420" height="90" fill="#a7754e" ${OL}/>`+
  mincepies(130,196,1.1)+cracker(250,186,1,'#d62f3a',-10)+cracker(300,200,1,'#2f6fd0',8)+cracker(340,176,.9,'#3fa65a',-4)+
  person(60,256,1,{kind:'priest',say:'Mince pies and crackers for everyone!'})+cat(370,256,.9,{say:'Mrrow! Is that sauce?'}),
birdbishop:()=>`<rect width="400" height="260" fill="#ddd3c1"/><rect x="-10" y="215" width="420" height="50" fill="#9a8a72" ${OL}/>`+
  pudding(110,252,1.35,{sleepy:true,say:'Your mitre, Bishop Keith!'})+keith(270,252,1.5,{say:'Kok-kok! I’m the Bird Bishop!'})+mitre(270+19*1.5,252-56*1.5,1.5)+
  sfx(270,40,'BIRD BISHOP!',28,-4,'#ffd84a'),
store:()=>`<rect width="400" height="260" fill="#7b6a58"/><rect x="-10" y="190" width="420" height="80" fill="#5a4636" ${OL}/>`+
  [30,150,270].map(x=>`<rect x="${x}" y="40" width="100" height="108" fill="#8a5a34" ${OL}/><path d="M${x} 76 H${x+100} M${x} 112 H${x+100}" stroke="${K}" stroke-width="3"/>`+[0,1,2].map(r=>[0,1,2,3].map(c=>`<rect x="${x+8+c*23}" y="${50+r*36-(r?0:0)}" width="16" height="22" rx="3" fill="${['#f29bb0','#f6c96a','#ff9b73','#e8d4b0'][(r+c)%4]}" ${OL2}/>`).join('')).join('')).join('')+
  `<rect x="150" y="150" width="40" height="40" fill="#a7754e" ${OL}/><rect x="195" y="160" width="34" height="30" fill="#a7754e" ${OL}/>`+
  sfx(200,24,'PRAWN TOAST x 900',20,-2,'#ffd84a')+
  bridgey(110,256,.8,{say:'Not a turkey in sight!'})+roger(215,256,.7,{say:'Prawns wearing hats?'})+bard(305,256,.72,{say:'Very small prawn eggs!'}),
grizelda:()=>sky('dusk')+stars(6)+snowGround(222,'#d9e2ee')+
  `<g transform="translate(200 236)"><path d="M-36 0 Q-40 -34 -30 -40 H30 Q40 -34 36 0 Z" fill="#2b2233" ${OL}/>${[0,1,2].map(i=>`<g transform="translate(${-12+i*12} -46)"><g class="zzz" style="animation-delay:-${i}s"><path d="M0 0 q-4 -6 0 -12 q4 -6 0 -12" fill="none" stroke="#fff" stroke-width="2"/></g></g>`).join('')}</g>`+
  witch(90,252,1.15,{smile:true,say:'Mulled apple juice! And a jumper!'})+pudding(330,254,.95,{say:'This tastes suspiciously of prawns.'})+
  bubble(214,24,'Suspiciously prawny…',330,110),
eve:()=>nightSky()+snow(20)+cathedralNight(200,214,.85)+snowGround(214)+
  [60,110,290,340].map((x,i)=>person(x,252,.75,{kind:i%2?'soldier':'priest'})+lanternGlow(x+18,212)).join('')+
  bridgey(200,256,.8,{say:'Nearly midnight!'}),
stop:()=>towerInside()+cog(110,120,46,'#a87a4a')+cog(186,92,28,'#8a6a40')+cog(240,150,36,'#a87a4a',{crack:true})+bell(330,110,1.2)+pendulum(160,150,70,'')+
  sfx(200,40,'BONG… BONG… CLUNK.',26,-3,'#ffd84a')+sfx(300,220,'11:55',30,0,'#fff'),
panic:()=>nightSky()+snow(12)+snowGround(222)+roger(100,252,1.15,{say:'If it never strikes midnight, Christmas can’t come, and neither can the feast!'})+
  mincepies(290,232,1.2)+pudding(290,226,.8,{sleepy:true,cls:'shake',say:'Oof! Mince pies!'})+bubble(10,22,'Christmas can’t come!',100,100)+sfx(300,80,'SPLAT!',30,8,'#ffd84a'),
crack:()=>towerInside()+cog(150,140,70,'#a87a4a',{crack:true})+lanternGlow(60,100)+
  gull(300,120,1.7,{cls:'bob',say:'Squawk! The cog is cracked!'})+bubble(214,24,'It’s cracked!',300,90),
legocog:()=>nightSky()+snow(18)+cathedralNight(200,206,.5)+snowGround(222)+lanternGlow(200,200)+cog(200,196,34,'#d62f3a',{lego:true})+brick(250,240,20,10,'#d62f3a')+brick(276,244,14,8,'#d62f3a')+
  bridgey(80,254,1.05,{mode:'wide',say:'Clickety-clack! One Lego cog!'})+roger(330,254,1,{say:'It fits exactly!'}),
dogrun:()=>nightSky()+snow(24)+cathedralNight(290,226,.6)+snowGround(226)+dog(150,240,1.1,{say:'Woof! Special delivery!'})+jumper(150,240,1.1)+
  `<g transform="translate(212 186)">${cog(0,0,12,'#d62f3a',{lego:true})}</g>`+sfx(80,80,'ZOOM!',30,-8,'#fff'),
noreach:()=>towerInside()+cog(110,90,40,'#a87a4a')+cog(200,80,36,'#d62f3a',{lego:true})+pendulum(300,40,130,'')+
  bridgey(90,254,1,{say:'We can’t reach the pendulum!'})+gull(220,214,1,{stand:true,say:'It needs a push!'})+bubble(150,112,'Too high!',112,150),
ladder:()=>towerInside()+`<g transform="translate(250 0)"><path d="M-20 260 L-6 20 M20 260 L34 20" stroke="#8a5a34" stroke-width="6"/>${[0,1,2,3,4,5,6,7,8].map(i=>`<path d="M${-18+i*1.6} ${240-i*26} H${22+i*1.6}" stroke="#8a5a34" stroke-width="5"/>`).join('')}</g>`+
  ben(262,196,.95,{say:'Up I go!'})+person(90,254,1.05,{kind:'priest',say:'I’ll hold the ladder!'})+bubble(10,24,'I’ll hold the ladder!',90,120),
bonk:()=>towerInside()+cog(80,70,34,'#a87a4a')+cog(150,60,30,'#d62f3a',{lego:true})+pendulum(270,30,120,'swing')+
  ben(220,254,1.25,{bonk:true,say:'Ouch!'}),
midnight:()=>nightSky()+burstStars()+cathedralNight(200,214,.85)+snowGround(214)+
  ben(110,254,.85,{bonk:true,say:'Ouch! Who put that there? Brilliant!'})+bridgey(290,254,.9,{mode:'wide',say:'It’s CHRISTMAS!'})+
  sfx(200,44,'BONG! BONG! BONG!',26,-3,'#ffd84a','pulse'),
sleigh:()=>nightSky()+snow(10)+`<circle cx="230" cy="80" r="48" fill="#fff3b0" ${OL}/>`+sleigh(210,92,1.1)+cathedralNight(110,236,.45)+snowGround(232,'#dfe8f2')+
  gull(110,120,1.3,{cls:'bob',say:'Squawk! He’s coming!'})+bubble(10,20,'He’s coming!',100,96),
feast:()=>`<rect width="400" height="260" fill="#f6e3ae"/>${holly(40,30,1.6)}${holly(360,30,1.6)}<rect x="-10" y="176" width="420" height="90" fill="url(#check)" ${OL}/>`+
  plate(200,210,90)+sandwich(200,202,1.7)+holly(200,140,1.4)+bridgey(60,254,.8,{sandwich:true,say:'Have a slice!'})+
  dog(330,256,.85,{say:'Woof! The thirteenth prawn!'})+jumper(330,256,.85)+prawn(372,214,1,0),
crackers:()=>`<rect width="400" height="260" fill="#f6e3ae"/><rect x="-10" y="200" width="420" height="70" fill="#a7754e" ${OL}/>`+
  bridgey(90,254,1.05,{say:'BANG! Ooh, a paper hat!'})+cracker(160,150,1.1,'#d62f3a',-6)+ben(240,254,.9,{say:'A crown for my helmet!'})+paperCrown(240,254-126*.9,.9,'#9dff7a')+
  cat(350,256,1,{sauce:true,say:'Mrrow! Pink sauce AGAIN!'})+sfx(160,110,'BANG!',32,-8,'#ffd84a','pulse'),
carol:()=>nightSky()+snow(16)+tree(330,234,.8)+snowGround(222)+bard(160,252,1.25,{say:'Snow on the spire and frost on the hill!'})+
  keith(250,252,.9,{say:'Kok-kok! Kok-kok!',cls:'bob'})+notes(190,120)+witch(60,254,.8,{smile:true,say:'Lovely!'}),
night:()=>`<rect width="400" height="260" fill="#2b2f57"/><rect x="40" y="30" width="90" height="80" rx="4" fill="url(#night)" ${OL}/>${snow(5)}<path d="M85 30 V110 M40 70 H130" stroke="${K}" stroke-width="3"/>`+
  `<rect x="110" y="112" width="180" height="80" rx="10" fill="#8a5a34" ${OL}/><ellipse cx="200" cy="150" rx="46" ry="16" fill="#fff" ${OL}/>`+
  bridgey(200,232,1.15,{mode:'asleep',nightcap:true,say:'honk… shoo…'})+`<path d="M86 166 Q200 150 314 166 L326 262 L74 262 Z" fill="#d62f3a" ${OL}/>`+holly(200,200,1.2)+
  cat(345,252,.9,{whisk:true,asleep:true,say:'(my whiskers are wobbling!)'})+`<g class="alt1">${sfx(300,96,'honk…',18,-6,'#bfe6f6')}</g><g class="alt2">${sfx(300,96,'shoo…',18,4,'#bfe6f6')}</g>`,
message:()=>nightSky()+snow(18)+cathedralNight(200,206,.55)+snowGround(212)+tree(200,236,.7)+
  [30,100,170,230,300,370].map((x,i)=>lanternGlow(x,[96,104,92,92,104,96][i])).join('')+
  roger(60,256,.66,{say:'Merry Christmas!'})+witch(125,256,.62,{smile:true,wave:true,say:'Merry Christmas!'})+bridgey(200,258,.85,{mode:'wide',cls:'bob',say:'Merry Christmas, everybody!'})+dog(276,256,.6,{cls:'bob',say:'Woof! Together!'})+jumper(276,256,.6)+ben(340,256,.7,{say:'Merry Christmas!'})+
  sfx(200,40,'Together!',26,-3,'#ffd84a','pulse'),
end:()=>nightSky()+snow(20)+cathedralNight(200,214,.85)+snowGround(214)+tree(60,240,.6)+tree(340,240,.6)+sfx(200,48,'THE END',38,-4,'#ffd84a')+sfx(200,90,'Merry Christmas!',20,0,'#fff')
};
function burstStars(){let s='';[[70,70,'#ff7ab0'],[330,64,'#ffd84a'],[200,110,'#9dff7a']].forEach(([x,y,c],k)=>s+=star(x,y,16,c,'pulse',k*.4));return s}

