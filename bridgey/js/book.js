const updVoices=()=>{const f=i===0;document.body.classList.toggle('first',f);if(!f)document.body.classList.remove('showv');const v=document.getElementById('voices');if(!f&&v)v.open=false};
const _render=render;render=function(){_render();updVoices();fitLater();cap.scrollTop=0;if(W3.on&&W3.setPage){const k=P[i].s;if(setDelay){setTimeout(()=>{if(P[i].s===k)W3.setPage(k)},setDelay)}else W3.setPage(k)}};
updVoices();
let ok=false;try{ok=init3D()}catch(e){console.error(e);ok=false}
if(ok){panel.classList.add('is3d');W3.setPage(P[i].s);}
else{document.getElementById('hint').textContent='3D isn’t available on this device, so here is the picture book.'}

/* ===== turning the page like a book: only in the side-by-side layout, and not with reduced motion ===== */
const wideMQ=matchMedia('(min-width:820px)'),calmMQ=matchMedia('(prefers-reduced-motion: reduce)'),capwrap=document.querySelector('.capwrap');
let turning=false;
const canTurn=()=>wideMQ.matches&&!calmMQ.matches&&!!capwrap.animate;
function turn(n,d){turning=true;capwrap.classList.add('turning');
  const dur=950,mk=html=>{const c=cap.cloneNode(false);c.removeAttribute('id');c.removeAttribute('aria-live');c.innerHTML=html;c.style.fontSize=cap.style.fontSize;return c};
  const fl=document.createElement('div');fl.className='flip';
  const oldHtml=cap.innerHTML,oldSize=cap.style.fontSize;
  let finish,front,back;
  const oldCount=count.textContent;setDelay=dur+60;i=n;render();setDelay=0;const newCount=count.textContent;count.textContent=oldCount;
  count.getAnimations().forEach(x=>x.cancel());count.style.opacity=1;const cout=count.animate([{opacity:1},{opacity:0}],{duration:320,fill:'forwards'});
  setTimeout(()=>{count.textContent=newCount},dur*.6);setTimeout(()=>{cout.cancel();count.animate([{opacity:0},{opacity:1}],{duration:450,easing:'ease-out'})},dur+80);
  if(d>0){front=mk(oldHtml);front.style.fontSize=oldSize;back=document.createElement('div');back.className='caption back'}
  else{const nh=cap.innerHTML,ns=cap.style.fontSize;cap.innerHTML=oldHtml;cap.style.fontSize=oldSize;
    front=mk(nh);front.style.fontSize=ns;back=mk(nh);back.style.fontSize=ns;back.classList.add('back');
    finish=()=>{cap.innerHTML=nh;cap.style.fontSize=ns}}
  fl.append(front,back);capwrap.appendChild(fl);
  const t0=performance.now(),ez=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
  (function step(){const p=Math.min(1,(performance.now()-t0)/dur),e=ez(p),ang=d>0?-180*e:-180*(1-e),past=Math.abs(ang)>90;
    fl.style.transform=`rotateY(${ang}deg)`;front.style.visibility=past?'hidden':'visible';back.style.visibility=past?'visible':'hidden';
    const o=d>0?(p>.6?1-(p-.6)/.4:1):(p<.4?p/.4:1);front.style.opacity=back.style.opacity=o;
    if(p<1)requestAnimationFrame(step)})();
  /* the left page dims while the page folds over, then the new scene comes up once the fold is done */
  const out=panel.animate([{opacity:1},{opacity:0}],{duration:dur*.7,easing:'ease-in',fill:'forwards'});
  setTimeout(()=>{panel.animate([{opacity:0},{opacity:1}],{duration:900,easing:'ease-out'});out.cancel()},dur+80);
  setTimeout(()=>{if(finish)finish();fl.remove();capwrap.classList.remove('turning');turning=false;fitLater()},dur+30)}
const _go=go;
const fadeEl=document.createElement('div');fadeEl.style.cssText='position:fixed;inset:0;background:#3b1219;opacity:0;pointer-events:none;z-index:50;transition:opacity .45s ease';document.body.appendChild(fadeEl);
function fadeGo(n){turning=true;fadeEl.style.pointerEvents='auto';fadeEl.style.opacity='1';setTimeout(()=>{i=n;render();setTimeout(()=>{fadeEl.style.opacity='0';setTimeout(()=>{fadeEl.style.pointerEvents='none';turning=false},470)},250)},470)}
go=function(d){if(turning)return;const n=i+d;if(n<0)return;const t=n>=P.length?0:n;if(i===0||t===0){if(calmMQ.matches||!wideMQ.matches)return _go(d);return fadeGo(t)}if(!canTurn())return _go(d);turn(t,d)};
/* landscape = open book */
const bookMQ=matchMedia('(min-width:820px) and (orientation:landscape)');
const setBook=()=>{document.body.classList.toggle('bookmode',bookMQ.matches);if(!bookMQ.matches)document.body.classList.remove('showv');window.dispatchEvent(new Event('resize'));try{fitText()}catch(e){}};
(bookMQ.addEventListener?bookMQ.addEventListener('change',setBook):bookMQ.addListener(setBook));setBook();
document.getElementById('voicesBtn').addEventListener('click',()=>{const on=document.body.classList.toggle('showv');const v=document.getElementById('voices');if(v)v.open=on});
/* full screen button: only shown where the browser can do it (not iPhone Safari) */
const fsBtn=document.getElementById('fsBtn'),de=document.documentElement,fsReq=de.requestFullscreen||de.webkitRequestFullscreen,fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
fsBtn.addEventListener('click',()=>{try{if(fsEl()){(document.exitFullscreen||document.webkitExitFullscreen).call(document)}else{const r=fsReq.call(de);if(r&&r.catch)r.catch(()=>{})}}catch(e){}});
if(fsReq&&(document.fullscreenEnabled||document.webkitFullscreenEnabled)){fsBtn.hidden=false;const fsChange=()=>{fsBtn.textContent=fsEl()?'Exit full screen':'Full screen';setTimeout(()=>{window.dispatchEvent(new Event('resize'));try{fitText()}catch(e){}},150)};
  document.addEventListener('fullscreenchange',fsChange);document.addEventListener('webkitfullscreenchange',fsChange)}
/* start again, after asking */
const rdlg=document.getElementById('rdlg');
function restartStory(){if(turning)return;if(i===0)return;if(canTurn())turn(0,-1);else{i=0;render()}}
document.getElementById('restart').addEventListener('click',()=>{
  if(rdlg&&rdlg.showModal){rdlg.returnValue='';rdlg.showModal()}else if(confirm('Start the story again from the beginning?'))restartStory()});
if(rdlg)rdlg.addEventListener('close',()=>{if(rdlg.returnValue==='yes')restartStory()});

/* jump to any page from the front cover */
(function(){const jump=document.getElementById('jump');if(!jump)return;
  const T={snowfall:'The snow starts',court:'The castle court',sandwich:'The giant sandwich',store:'The store room',tree:'The Christmas tree',choir:'The carol choir',verses:'Eleven verses',louise:'Louise the spotter',clock:'The great clock',eve:'Christmas Eve',stop:'The clock stops',panic:'Panic!',crack:'The cracked cog',legocog:'The Lego cog',dogrun:'Super Dog runs',noreach:'Who can reach?',ladder:'Ben climbs',bonk:'BONK!',midnight:'Midnight',sleigh:'The sleigh',party:'The party',feast:'The feast',night:'Goodnight',message:'The message',end:'The end'};
  jump.innerHTML='<option value="">Jump to page\u2026</option>'+P.map((p,n)=>n?`<option value="${n}">Page ${n} \u2013 ${T[p.s]||p.s}</option>`:'').join('');
  jump.addEventListener('change',()=>{const n=+jump.value;jump.value='';if(!n||turning)return;if(wideMQ.matches&&!calmMQ.matches)fadeGo(n);else{i=n;render()}})})();
