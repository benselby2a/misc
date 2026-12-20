
/* ---------- reader ---------- */
const stage=document.getElementById('stage'),cap=document.getElementById('cap'),count=document.getElementById('count'),
  prev=document.getElementById('prev'),next=document.getElementById('next'),bar=document.getElementById('bar'),panel=document.getElementById('panel'),hint=document.getElementById('hint');
let i=0;
try{const v=parseInt(localStorage.getItem('bridgey-xmas-page'),10);if(v>=0&&v<P.length)i=v}catch(e){}
function render(){
  const p=P[i];
  stage.innerHTML=`<svg viewBox="0 0 400 260" role="img" aria-label="Story picture ${i+1}">${defs()}${S[p.s]()}</svg>`;
  cap.innerHTML=p.t;fitText();
  count.textContent=i===0?'':`Page ${i} of ${P.length-1}`;
  bar.style.width=((i+1)/P.length*100)+'%';
  prev.disabled=i===0;
  next.textContent=i===P.length-1?'Read again':i===0?'Open the book':'Next';
  if(document.body.classList.toggle('iscover',i===0)!==!!window.__wasCover){window.__wasCover=i===0;setTimeout(()=>window.dispatchEvent(new Event('resize')),30)}
  hint.hidden=i>1;
  try{localStorage.setItem('bridgey-xmas-page',i)}catch(e){}
}
function go(d){const n=i+d;if(n<0)return;i=n>=P.length?0:n;render();if(cap.getBoundingClientRect().top<0)panel.scrollIntoView({behavior:'smooth',block:'start'})}
prev.addEventListener('click',()=>go(-1));
next.addEventListener('click',()=>go(1));
document.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)});
let sx=null,sy=null;
panel.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
panel.addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;sx=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)go(dx<0?1:-1)});
let sayEl=null,sayT=null;
stage.addEventListener('click',e=>{
  const t=e.target.closest('[data-say]');if(!t)return;
  const tap=t.firstElementChild;
  if(tap&&tap.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)tap.animate([{transform:'translateY(0)'},{transform:'translateY(-12px)'},{transform:'translateY(0)'}],{duration:360,easing:'ease-out'});
  const r=panel.getBoundingClientRect();
  if(sayEl)sayEl.remove();clearTimeout(sayT);
  speak(t.dataset.say,+t.dataset.pitch||1,+t.dataset.rate||.95,t.dataset.char);
  sayEl=document.createElement('div');sayEl.className='say';sayEl.textContent=t.dataset.say;
  panel.appendChild(sayEl);
  const w=sayEl.offsetWidth;
  let x=e.clientX-r.left;x=Math.max(w/2+8,Math.min(r.width-w/2-8,x));
  const y=Math.max(sayEl.offsetHeight+10,e.clientY-r.top);
  sayEl.style.left=x+'px';sayEl.style.top=y+'px';
  sayT=setTimeout(()=>{if(sayEl){sayEl.remove();sayEl=null}},2200);
});
/* ---------- character voices ---------- */
const synth=window.speechSynthesis;
/* Chrome keeps speaking across a refresh, so stop any leftover speech on load and on leaving */
if(synth){try{synth.cancel()}catch(e){}['pagehide','beforeunload'].forEach(ev=>addEventListener(ev,()=>{try{synth.cancel()}catch(e){}}))}
const PREF={bridgey:/ryan|thomas|daniel|arthur|george|uk english male/i,roger:/elliot|oliver|ethan|rishi|guy/i,pudding:/noah|aaron|thomas|fred|ralph/i,
  witch:/libby|serena|martha|kate|hollie|abbi/i,keith:/maisie|alfie|bella|fiona|moira|karen/i,dog:/ethan|alfie|maisie|samantha|aria|guy/i,
  cat:/bella|olivia|sonia|tessa|stephanie/i,gull:/hollie|abbi|olivia|sonia|jenny/i,person:/thomas|ryan|daniel|oliver/i,ben:/guy|ryan|elliot|alfie|tom|rishi/i,freya:/hollie|libby|olivia|sonia|aria|female/i,ted:/alfie|maisie|ryan|oliver|samantha/i,squirrel:/maisie|aria|samantha|bella|jenny/i,joanna:/hollie|libby|sonia|serena|kate|olivia|female/i};
const NOVELTY=/zarvox|trinoids|bad news|good news|bells|boing|bubbles|cellos|whisper|wobble|albert|jester|organ|superstar|ralph|fred|junior|grandpa|grandma|rocko|eddy|flo|reed|sandy|shelley/i;
const QUALITY=/natural|neural|online|premium|enhanced|google/i;
let vmap={};
const NAMES={bridgey:'Lord Bridgey',roger:'Bishop Roger',pudding:'Bishop Pudding',keith:'Keith',dog:'Super Dog',gull:'Louise the seagull',person:'Soldiers',ben:'Ben the Roman',joanna:'Joanna the bard',freya:'Freya the squirrel',ted:'Ted the squirrel',squirrel:'Choir squirrels'};
const SAMPLE={bridgey:'Hello! I am Lord Bridgey!',roger:'I love building things!',pudding:'Zzz… is that a prawn sandwich?',witch:'Prawns and bread and sauce so pink!',keith:'Kok-kok! I am Keith the pheasant!',dog:'Woof! Super Dog to the rescue!',cat:'Mrrow! Pink sauce!',gull:'Squawk! I am Louise! Free prawns!',person:'Your trumpets are too loud!',ben:'Ouch! Who put that there?',joanna:'Twelve prawns, a dog, a pheasant too!',freya:'Squeak! Paintings for everyone!',ted:'Squeak! Who wants a brick?',squirrel:'La la laaa! Every carol, in tune!'};
const PV={bridgey:[.85,.9],roger:[1,.95],pudding:[.8,.85],witch:[1.15,.9],keith:[1.3,1.05],dog:[1.2,1.05],cat:[1.35,1],gull:[1.3,1.1],person:[.95,.95],ben:[.9,1.05],joanna:[1.1,.95],squirrel:[1.5,1.1],freya:[1.55,1.1],ted:[1.4,1.05]};
const WIDE={bridgey:.65,roger:1,pudding:.5,witch:1.45,keith:1.8,dog:1.35,cat:1.95,gull:1.65,person:.85,ben:.75,joanna:1.25,freya:1.9,ted:1.6,squirrel:1.75};
let chosen={};try{chosen=JSON.parse(localStorage.getItem('bridgey-voices')||'{}')||{}}catch(e){}
function pickVoices(){if(!synth)return;const raw=synth.getVoices();const all=raw.filter(v=>!NOVELTY.test(v.name));const en=all.filter(v=>/^en/i.test(v.lang));const pool=en.length?en:(all.length?all:raw);vmap={};const used=new Set();
  const score=(v,c)=>(QUALITY.test(v.name)?4:0)+(PREF[c].test(v.name)?3:0)+(/en[-_]GB/i.test(v.lang)?1:0)-(used.has(v.name)?10:0);
  Object.keys(PREF).forEach(c=>{const pick=chosen[c]&&raw.find(v=>v.name===chosen[c]);const v=pick||[...pool].sort((a,b)=>score(b,c)-score(a,c))[0];if(v){vmap[c]=v;used.add(v.name)}})}
function speak(t,p,r,ch){
  if(!synth||!window.SpeechSynthesisUtterance)return;
  synth.cancel();pickVoices();
  const u=new SpeechSynthesisUtterance(t.replace(/[()]/g,'').replace(/([A-Za-z])\1{3,}/g,'$1$1$1'));
  const v=vmap[ch];if(v){u.voice=v;u.lang=v.lang}else u.lang='en-GB';
  const shared=!v||Object.values(vmap).filter(x=>x.name===v.name).length>1;
  const [bp,br]=PV[ch]||[p||1,r||.95];
  u.pitch=Math.min(2,shared?(WIDE[ch]||bp):bp);u.rate=br;synth.speak(u)}
const vlist=document.getElementById('vlist'),vnote=document.getElementById('vnote'),vbox=document.getElementById('voices');
function esc(t){return t.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function buildVoiceUI(){
  const vs=synth?synth.getVoices():[];
  if(!vs.length){vlist.innerHTML='';vnote.textContent="This browser doesn't offer any voices here. Try opening the page in Microsoft Edge or Chrome.";return}
  pickVoices();
  const en=vs.filter(v=>/^en/i.test(v.lang)),list=en.length?en:vs;
  vlist.innerHTML=Object.keys(NAMES).map(c=>`<label for="v-${c}">${NAMES[c]}</label><select id="v-${c}" data-c="${c}"><option value="">Automatic${vmap[c]?' ('+esc(vmap[c].name)+')':''}</option>${list.map(v=>`<option value="${esc(v.name)}"${chosen[c]===v.name?' selected':''}>${esc(v.name)} · ${v.lang}</option>`).join('')}</select><button type="button" data-test="${c}">Hear</button>`).join('');
  vnote.textContent=list.length<4?`Your browser only has ${list.length} English voice${list.length===1?'':'s'}, so characters share voices and get higher or lower pitches instead. Microsoft Edge has many more natural voices.`:`Your browser has ${list.length} English voices. Your choices are remembered on this device.`}
vlist.addEventListener('change',e=>{const c=e.target.dataset.c;if(!c)return;if(e.target.value)chosen[c]=e.target.value;else delete chosen[c];try{localStorage.setItem('bridgey-voices',JSON.stringify(chosen))}catch(err){}pickVoices();speak(SAMPLE[c],1,1,c)});
vlist.addEventListener('click',e=>{const c=e.target.dataset&&e.target.dataset.test;if(c)speak(SAMPLE[c],1,1,c)});
if(synth&&synth.addEventListener)synth.addEventListener('voiceschanged',()=>{pickVoices();if(vbox.open)buildVoiceUI()});
vbox.addEventListener('toggle',()=>{if(vbox.open)buildVoiceUI();fitText()});
/* ---------- shrink text to fit its box ---------- */
const capwrap0=document.querySelector('.capwrap');
function fitText(){cap.classList.remove('nos');fitText0();cap.classList.toggle('nos',cap.scrollHeight-cap.clientHeight<=6)}
function fitText0(){
  cap.style.fontSize='';
  if(getComputedStyle(cap).position!=='absolute')return;
  /* biggest comfortable size that still fits: more room (desktop) = bigger storybook text */
  let lo=.5,hi=Math.min(2.3,Math.max(1.35,cap.clientWidth/260));
  const fits=z=>{cap.style.fontSize=z.toFixed(3)+'rem';return cap.scrollHeight<=cap.clientHeight+1};
  if(fits(hi)){cap.style.fontSize=(hi*.985).toFixed(3)+'rem';return}
  for(let k=0;k<9;k++){const m=(lo+hi)/2;if(fits(m))lo=m;else hi=m}
  fits(lo*.97)
}
let _ft=0;function fitLater(){clearTimeout(_ft);_ft=setTimeout(()=>{try{fitText()}catch(e){}},350);setTimeout(()=>{try{fitText()}catch(e){}},1400)}
window.addEventListener('resize',fitText);
if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',()=>fitText());
if(window.ResizeObserver){let ro0=0;new ResizeObserver(()=>{if(Math.abs(capwrap0.clientHeight-ro0)>2){ro0=capwrap0.clientHeight;fitText()}}).observe(capwrap0)}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitText);
