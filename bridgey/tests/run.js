/* Fast checks for the 3D story. `node run.js --fast` skips WebGL (text/layout only, ~seconds).
   One browser, one page load per viewport, every page checked in a single evaluate. */
const {chromium}=require('playwright-core'),path=require('path'),fs=require('fs');
const fast=process.argv.includes('--fast');
const url='file://'+path.resolve(__dirname,'../bridgey-christmas-3d.html');
const three=p=>require.resolve('three/'+p);
const BAD=[/Turkey is for Tuesdays/i,/royal cat ended up/i,/sherry/i];
let fails=0;const bad=m=>{fails++;console.log('FAIL',m)};
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROME||'/opt/pw-browsers/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 async function open(w,h,gl){
  const pg=await (await br.newContext({viewport:{width:w,height:h}})).newPage();const errs=[];
  pg.on('pageerror',e=>errs.push(e.message));
  await pg.route('**/*',r=>{const u=r.request().url();
   if(u.startsWith('file:'))return r.continue();
   if(gl&&u.includes('three.min.js'))return r.fulfill({path:three('build/three.min.js'),contentType:'text/javascript'});
   if(gl&&u.includes('OrbitControls.js'))return r.fulfill({path:three('examples/js/controls/OrbitControls.js'),contentType:'text/javascript'});
   return r.abort()});
  await pg.goto(url);await pg.waitForTimeout(gl?1500:300);return {pg,errs}}
 /* 1. layout: no page should need a scrollbar in the open-book layout */
 for(const [w,h] of [[1440,780],[1180,820],[1366,650],[1024,700],[844,390],[820,380]]){
  const {pg,errs}=await open(w,h,false);
  const r=await pg.evaluate(async()=>{const o=[];for(let k=0;k<P.length;k++){i=k;render();await new Promise(r=>setTimeout(r,20));o.push([P[k].s,cap.scrollHeight-cap.clientHeight,getComputedStyle(cap).overflowY])}return o});
  r.filter(x=>x[1]>6).forEach(x=>bad(`${w}x${h} ${x[0]} overflows by ${x[1]}px`));
  if(errs.length)bad(`${w}x${h} errors ${errs}`);
  console.log(`layout ${w}x${h}: ${r.length} pages ok`);await pg.close()}
 /* 2. story text */
 {const {pg}=await open(1180,820,false);const t=await pg.evaluate(()=>P.map(p=>p.t).join('\n'));
  BAD.forEach(b=>{if(b.test(t))bad('story contains '+b)});console.log('text ok');await pg.close()}
 if(!fast){
  /* 3. 3D smoke: every page renders without errors */
  const {pg,errs}=await open(1180,820,true);
  if(!await pg.evaluate(()=>W3.on))bad('3D did not start');
  await pg.evaluate(async()=>{for(let k=0;k<P.length;k++){i=k;render();await new Promise(r=>setTimeout(r,350))}});
  if(errs.length)bad('3D errors '+errs);console.log('3D smoke: 26 pages');await pg.close()}
 await br.close();console.log(fails?fails+' failure(s)':'all passed');process.exit(fails?1:0)})();
