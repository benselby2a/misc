render();
/* ---------- 3D adventure: three sets (Square, Hall, Tower) in one scene ---------- */
const W3={on:false};
function init3D(){
  if(!window.THREE||!THREE.OrbitControls)return false;
  const panel=document.getElementById('panel');
  const canvas=document.createElement('canvas');canvas.id='c3d';canvas.setAttribute('aria-label','3D picture. Drag to look around, tap a character to hear them.');
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true});}catch(e){return false}
  if(!renderer.getContext())return false;
  panel.appendChild(canvas);
  renderer.setPixelRatio(3);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#2c2350');scene.fog=new THREE.Fog('#2c2350',30,80);
  const camera=new THREE.PerspectiveCamera(50,400/260,.1,160);camera.position.set(0,3.6,9.5);
  const controls=new THREE.OrbitControls(camera,canvas);
  controls.target.set(0,3.4,-3);controls.enablePan=false;controls.enableZoom=false;controls.enableDamping=true;controls.dampingFactor=.08;
  ['touchstart','touchend'].forEach(ev=>canvas.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);

  /* lights (their strength and colour change with each page's "env") */
  const hemi=new THREE.HemisphereLight('#fff2d8','#6a4a5a',.42);scene.add(hemi);
  const key=new THREE.DirectionalLight('#fff0d0',.42);key.position.set(4,9,7);scene.add(key);
  const moonL=new THREE.DirectionalLight('#a9bdff',.3);moonL.position.set(-5,8,3);scene.add(moonL);
  const lamp=new THREE.PointLight('#ffc163',.9,10,1.6);lamp.position.set(-1.2,1.4,-.6);scene.add(lamp);
  const warm=new THREE.PointLight('#ffd890',.35,16,1.4);warm.position.set(2,6,-1);scene.add(warm);

  /* textures and materials */
  function ctex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1])}return t}
  function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
  const gm=new THREE.DataTexture(new Uint8Array([110,110,110,255,190,190,190,255,255,255,255,255]),3,1,THREE.RGBAFormat);gm.minFilter=gm.magFilter=THREE.NearestFilter;gm.needsUpdate=true;
  const lam=c=>new THREE.MeshToonMaterial({color:c,gradientMap:gm});
  const lamCache={};const L=c=>lamCache[c]||(lamCache[c]=lam(c));
  const inkM=new THREE.MeshBasicMaterial({color:'#2b2233',side:THREE.BackSide});
  /* old outline (scale about origin) used by the tower; inkAll gives an even outline on every face */
  function ink(root,t=.05){const list=[];root.traverse(o=>{if(o.isMesh&&!o.userData.ink)list.push(o)});
    list.forEach(m=>{m.geometry.computeBoundingSphere();const r=m.geometry.boundingSphere.radius||1;const o=new THREE.Mesh(m.geometry,inkM);o.userData.ink=true;
      o.position.copy(m.position);o.rotation.copy(m.rotation);o.scale.copy(m.scale).multiplyScalar(1+t/r);m.parent.add(o)})}
  function inkAll(root,t=.05){const list=[];root.traverse(o=>{if(o.isMesh&&!o.userData.ink&&o.material!==inkM&&!o.userData.noInk)list.push(o)});
    list.forEach(m=>{const g=m.geometry;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox;
      const f=(a,c)=>1+t/Math.max((c-a)/2,t*4);
      const o=new THREE.Mesh(g,inkM);o.userData.ink=true;o.position.copy(m.position);o.quaternion.copy(m.quaternion);
      o.scale.set(m.scale.x*f(b.min.x,b.max.x),m.scale.y*f(b.min.y,b.max.y),m.scale.z*f(b.min.z,b.max.z));m.parent.add(o)})}
  const G=()=>new THREE.Group();
  const put=(parent,mesh,x=0,y=0,z=0)=>{mesh.position.set(x,y,z);parent.add(mesh);return mesh};
  const boxG=(w,h,d,m)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
  const cylG=(rt,rb,h,m,s=16)=>new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,s),m);
  const sphG=(r,m,ws=16,hs=12)=>new THREE.Mesh(new THREE.SphereGeometry(r,ws,hs),m);
  const coneG=(r,h,m,s=16)=>new THREE.Mesh(new THREE.ConeGeometry(r,h,s),m);
  function prismG(w,h,len,m){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:len,bevelEnabled:false});g.center();return new THREE.Mesh(g,m)}
  function starG(r,m,depth=.25){const s=new THREE.Shape();for(let k=0;k<10;k++){const a=k/10*Math.PI*2+Math.PI/2,rad=k%2?r*.45:r;k?s.lineTo(Math.cos(a)*rad,Math.sin(a)*rad):s.moveTo(Math.cos(a)*rad,Math.sin(a)*rad)}s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false});g.center();return new THREE.Mesh(g,m)}
  const glowTex=ctex(64,64,(g,w,h)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
  const dotTex=ctex(32,32,(g)=>{g.fillStyle='#fff';g.beginPath();g.arc(16,16,14,0,7);g.fill()});
  const haloM=new THREE.SpriteMaterial({map:glowTex,color:'#ffd35a',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
  const halos=[];function halo(parent,x,y,z,s=1.8){const h=new THREE.Sprite(haloM);h.scale.set(s,s,1);h.position.set(x,y,z);parent.add(h);halos.push(h);return h}
  const winM=new THREE.MeshBasicMaterial({color:'#a9cdea'});

  /* the three sets, and optional props that pages switch on */
  const TOWER=G(),SQ=G(),HALL=G();scene.add(TOWER,SQ,HALL);
  const SETS={tower:TOWER,square:SQ,hall:HALL};
  const OPT={};function opt(name,g,parent){OPT[name]=g;g.visible=false;parent.add(g);return g}

  /* ================= TOWER (inside the clock tower) ================= */
  const towerStart=scene.children.length;
  const stone=ctex(512,512,(g,w,h)=>{g.fillStyle='#2b2233';g.fillRect(0,0,w,h);const cols=['#c9a98a','#bf9c7c','#d4b596','#c4a283'];
    for(let r=0;r<8;r++)for(let c=-1;c<5;c++){const x=c*128+(r%2?64:0),y=r*64;g.fillStyle=cols[(r*3+c+8)%4];rr(g,x+6,y+6,116,52,10);g.fill();
      g.fillStyle='rgba(255,255,255,.25)';rr(g,x+14,y+12,60,10,5);g.fill()}},[3,2]);
  const wood=ctex(512,512,(g,w,h)=>{for(let k=0;k<8;k++){g.fillStyle=k%2?'#e0a868':'#d49a5c';g.fillRect(0,k*64,w,64);g.fillStyle='#2b2233';g.fillRect(0,k*64,w,6);g.fillRect((k*137)%w,k*64,6,64);
    g.strokeStyle='rgba(120,70,30,.45)';g.lineWidth=3;g.beginPath();g.moveTo(40+(k*90)%300,k*64+22);g.quadraticCurveTo(140+(k*90)%300,k*64+14,240+(k*90)%300,k*64+26);g.stroke()}},[3,3]);
  const skyTex=ctex(256,320,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#121a3c');gr.addColorStop(1,'#3a3f78');g.fillStyle=gr;
    g.beginPath();g.moveTo(0,h);g.lineTo(0,110);g.arc(w/2,110,w/2,Math.PI,0);g.lineTo(w,h);g.closePath();g.fill();
    g.fillStyle='#fff3b0';g.beginPath();g.arc(170,100,30,0,7);g.fill();g.fillStyle='#fff';for(let k=0;k<30;k++){g.globalAlpha=.6+((k*7)%4)/10;g.fillRect((k*67)%w,(k*41)%h,2,2)}g.globalAlpha=1;
    g.fillStyle='#e8edf5';g.fillRect(0,h-40,w,40);g.beginPath();g.moveTo(60,h-40);g.lineTo(76,h-140);g.lineTo(92,h-40);g.fill();
    g.strokeStyle='#2b2233';g.lineWidth=14;g.beginPath();g.moveTo(7,h);g.lineTo(7,110);g.arc(w/2,110,w/2-7,Math.PI,0);g.lineTo(w-7,h);g.stroke();g.lineWidth=8;g.beginPath();g.moveTo(w/2,4);g.lineTo(w/2,h);g.moveTo(0,190);g.lineTo(w,190);g.stroke()});
  skyTex.minFilter=THREE.LinearFilter;
  const floorT=new THREE.Mesh(new THREE.PlaneGeometry(14,12),new THREE.MeshToonMaterial({map:wood,gradientMap:gm}));floorT.rotation.x=-Math.PI/2;scene.add(floorT);
  const wallM=new THREE.MeshToonMaterial({map:stone,gradientMap:gm});
  const back=new THREE.Mesh(new THREE.PlaneGeometry(14,9),wallM);back.position.set(0,4.5,-5);scene.add(back);
  const left=new THREE.Mesh(new THREE.PlaneGeometry(12,9),wallM);left.rotation.y=Math.PI/2;left.position.set(-7,4.5,1);scene.add(left);
  const right=left.clone();right.rotation.y=-Math.PI/2;right.position.x=7;scene.add(right);
  const towerWin=new THREE.Mesh(new THREE.PlaneGeometry(1.7,2.1),new THREE.MeshBasicMaterial({map:skyTex,transparent:true}));towerWin.position.set(-4.4,5.4,-4.97);scene.add(towerWin);
  const flakes=[];for(let k=0;k<14;k++){const f=new THREE.Mesh(new THREE.CircleGeometry(.035,6),new THREE.MeshBasicMaterial({color:'#fff'}));f.position.set(-4.4+(Math.random()-.5)*1.4,4.6+Math.random()*1.4,-4.95);f.userData.v=.2+Math.random()*.3;scene.add(f);flakes.push(f)}
  const door=new THREE.Mesh(new THREE.PlaneGeometry(1.6,2.6),lam('#1a1210'));door.rotation.y=Math.PI/2;door.position.set(-6.97,1.3,2.4);scene.add(door);
  const beamM=lam('#9a5a2e');
  [[0,7.9,-4.2,14,.4,.5],[0,7.9,-1,14,.4,.5],[-5.6,4,-4.6,.5,8,.4],[5.6,4,-4.6,.5,8,.4]].forEach(([x,y,z,a,b,c])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),beamM);m.position.set(x,y,z);scene.add(m)});
  [[-7,4.5,-5,.08,9,.08],[7,4.5,-5,.08,9,.08],[0,.02,-5,14,.08,.08]].forEach(([x,y,z,a,b,c])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),inkM.clone());m.material.side=THREE.FrontSide;m.position.set(x,y,z);scene.add(m)});
  const board=new THREE.Mesh(new THREE.BoxGeometry(6.4,4.6,.2),lam('#7a4a2a'));board.position.set(-.7,4.6,-4.85);scene.add(board);
  function cog(r,color,o={}){const g=new THREE.Group(),m=lam(color),dark=lam('#3a2416');
    const d=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.26,40),m);d.rotation.x=Math.PI/2;g.add(d);
    const n=Math.round(r*11);for(let k=0;k<n;k++){const a=k/n*Math.PI*2,t=new THREE.Mesh(new THREE.BoxGeometry(.2,.28,.26),m);t.position.set(Math.cos(a)*(r+.1),Math.sin(a)*(r+.1),0);t.rotation.z=a-Math.PI/2;g.add(t)}
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(r*.2,r*.2,.4,20),dark);hub.rotation.x=Math.PI/2;g.add(hub);
    if(o.lego){[[-.4,-.4],[.4,-.4],[-.4,.4],[.4,.4],[0,.62],[0,-.62],[.62,0],[-.62,0]].forEach(([a,b])=>{const s=new THREE.Mesh(new THREE.CylinderGeometry(r*.11,r*.11,.14,16),m);s.rotation.x=Math.PI/2;s.position.set(a*r,b*r,.18);g.add(s)})}
    else{for(let k=0;k<4;k++){const s=new THREE.Mesh(new THREE.BoxGeometry(r*1.7,.1,.06),dark);s.rotation.z=k*Math.PI/4;s.position.z=.14;g.add(s)}}
    if(o.crack){/* a bold zig-zag split from the rim to the hub, glowing at the edges, with a chunk missing from the rim */
      const cm=lam('#120a06'),gm=new THREE.MeshBasicMaterial({color:'#ffb347'});
      const pts=[[.22,.98],[.05,.76],[.2,.56],[-.02,.36],[.08,.2]];
      for(let k=0;k<pts.length-1;k++){const [x1,y1]=pts[k],[x2,y2]=pts[k+1],dx=(x2-x1)*r,dy=(y2-y1)*r,len=Math.hypot(dx,dy),mx=(x1+x2)/2*r,my=(y1+y2)/2*r,rz=Math.atan2(dy,dx)+Math.PI/2;
        const gl=new THREE.Mesh(new THREE.BoxGeometry(.2,len+.08,.04),gm);gl.position.set(mx,my,.16);gl.rotation.z=rz;gl.userData.noInk=true;g.add(gl);
        const c=new THREE.Mesh(new THREE.BoxGeometry(.11,len+.06,.06),cm);c.position.set(mx,my,.19);c.rotation.z=rz;c.userData.noInk=true;g.add(c)}
      const sh=new THREE.Shape();sh.moveTo(.08*r,.97*r);sh.lineTo(.42*r,.96*r);sh.lineTo(.3*r,.72*r);sh.lineTo(.18*r,.8*r);sh.closePath();
      const w=new THREE.Mesh(new THREE.ShapeGeometry(sh),cm);w.position.z=.2;w.userData.noInk=true;g.add(w);
      const wg=new THREE.Mesh(new THREE.ShapeGeometry(sh),gm);wg.scale.setScalar(1.18);wg.position.set(-.04*r,-.12*r,.17);wg.userData.noInk=true;g.add(wg)}
    return g}
  const cogA=cog(1.4,'#f0a24a'),cogB=cog(.75,'#4aa3df'),cogC=cog(1.05,'#f0c24a',{crack:true}),lego=cog(1.05,'#e8323f',{lego:true});
  cogA.position.set(-2.5,4.3,-4.6);cogB.position.set(-.55,5.75,-4.6);cogC.position.set(.95,4.0,-4.6);[cogA,cogB,cogC,lego].forEach(c=>scene.add(c));
  const gold=lam('#ffc93a');
  const pend=new THREE.Group();pend.position.set(2.5,7.6,-4.1);
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,3,8),gold);rod.position.y=-1.5;pend.add(rod);
  const bob=new THREE.Mesh(new THREE.SphereGeometry(.4,24,16),gold);bob.position.y=-3.15;pend.add(bob);scene.add(pend);
  const bell=new THREE.Group();bell.position.set(4.6,7.6,-3.2);
  const pts=[[0,0],[.25,-.05],[.45,-.3],[.55,-.8],[.75,-1.25],[.85,-1.4],[0,-1.4]].map(([x,y])=>new THREE.Vector2(x,y));
  const bm=new THREE.Mesh(new THREE.LatheGeometry(pts,28),new THREE.MeshToonMaterial({color:'#ffc93a',gradientMap:gm,side:THREE.DoubleSide}));bm.position.y=-.2;bell.add(bm);
  const clap=new THREE.Mesh(new THREE.SphereGeometry(.14,12,8),lam('#8a6a20'));clap.position.y=-1.5;bell.add(clap);scene.add(bell);
  const ladder=new THREE.Group();const lm=lam('#c97a3a');
  [-.45,.45].forEach(x=>{const r=new THREE.Mesh(new THREE.BoxGeometry(.12,5.2,.12),lm);r.position.set(x,2.6,0);ladder.add(r)});
  for(let k=0;k<10;k++){const r=new THREE.Mesh(new THREE.BoxGeometry(.9,.08,.08),lm);r.position.set(0,.35+k*.5,0);ladder.add(r)}
  ladder.position.set(3.1,0,-2.6);ladder.rotation.x=-.22;scene.add(ladder);
  const lant=new THREE.Group();const lb=new THREE.Mesh(new THREE.BoxGeometry(.3,.4,.3),new THREE.MeshBasicMaterial({color:'#ffe27a'}));lb.position.y=.2;lant.add(lb);
  const lt=new THREE.Mesh(new THREE.ConeGeometry(.24,.18,4),lam('#3b2a20'));lt.position.y=.5;lt.rotation.y=Math.PI/4;lant.add(lt);lant.position.set(-1.2,0,-.6);scene.add(lant);
  [cogA,cogB,cogC,lego].forEach(c=>ink(c,.05));ink(pend,.04);ink(clap,.03);{const rim=new THREE.Mesh(new THREE.TorusGeometry(.86,.06,8,32),inkM.clone());rim.material.side=THREE.FrontSide;rim.rotation.x=Math.PI/2;rim.position.y=-1.6;bell.add(rim)}ink(ladder,.035);ink(lant,.03);
  scene.children.filter(o=>o.isMesh&&o.geometry.type==='BoxGeometry'&&o.material===beamM).forEach(b=>ink(b,.06));ink(board,.06);
  scene.children.slice(towerStart).forEach(o=>TOWER.add(o));

  /* ================= SQUARE (cathedral, snowy town, tree) ================= */
  const snowM=L('#e6eef7');
  const groundM=lam('#e6eef7');const ground=new THREE.Mesh(new THREE.CircleGeometry(95,48),groundM);ground.rotation.x=-Math.PI/2;SQ.add(ground);
  const plazaM=L('#cfdcec');const plaza=new THREE.Mesh(new THREE.CircleGeometry(10,40),plazaM);plaza.rotation.x=-Math.PI/2;plaza.position.y=.02;SQ.add(plaza);
  [[-17,-6,3.4],[16,-7,3.8],[-26,-20,5],[24,-22,6],[0,-34,7],[-12,-26,4],[13,-28,4.5]].forEach(([x,z,r])=>{const m=sphG(r,snowM,20,10);m.scale.y=.38;put(SQ,m,x,0,z);m.userData.mound=true});
  const wallC=L('#d6c8aa'),roofC=L('#9fb0c6'),snowRoof=L('#e3edf8');
  /* cathedral: long nave, transept, tower, tall spire */
  const cath=G();cath.position.set(0,0,-15);SQ.add(cath);
  put(cath,boxG(15,4.4,4.2,wallC),0,2.2,0);
  put(cath,prismG(4.9,2.1,15.4,snowRoof),0,4.4+1.05,0).rotation.y=Math.PI/2;
  put(cath,boxG(4.4,5.4,11,wallC),0,2.7,0);
  put(cath,prismG(5.0,2.2,11.4,snowRoof),0,5.4+1.1,0);
  put(cath,boxG(3.3,9.4,3.3,wallC),0,4.7,0);
  [[-1.5,-1.5],[1.5,-1.5],[-1.5,1.5],[1.5,1.5]].forEach(([x,z])=>put(cath,coneG(.32,1.5,roofC,6),x,10.1,z));
  const spire=put(cath,coneG(1.75,9.5,snowRoof,4),0,9.4+4.75,0);spire.rotation.y=Math.PI/4;
  {const cm=new THREE.MeshBasicMaterial({color:'#2b2233'});const v=put(cath,boxG(.2,1.5,.2,cm),0,9.4+9.5+.7,0),h=put(cath,boxG(.8,.2,.26,cm),0,9.4+9.5+1.0,0);v.userData.noInk=h.userData.noInk=true}
  put(cath,boxG(2.2,2.8,1.8,wallC),4.6,1.4,3.0);put(cath,prismG(2.6,1.2,2.2,snowRoof),4.6,2.8+.6,3.0);
  const doorGlow=new THREE.Mesh(new THREE.PlaneGeometry(1.0,1.7),new THREE.MeshBasicMaterial({color:'#ffd27a'}));doorGlow.position.set(4.6,.95,3.92);cath.add(doorGlow);
  for(let k=0;k<5;k++){const x=-6.4+k*1.9;if(Math.abs(x)<2.4)continue;const w=new THREE.Mesh(new THREE.PlaneGeometry(.75,1.9),winM);w.position.set(x,2.3,2.12);cath.add(w)}
  for(let k=0;k<3;k++){const w=new THREE.Mesh(new THREE.PlaneGeometry(.7,1.7),winM);w.position.set(-1.1+k*1.1,6.2,1.66);cath.add(w)}
  [-1.6,1.6].forEach(z=>{const w=new THREE.Mesh(new THREE.PlaneGeometry(.8,2.1),winM);w.position.set(2.24,2.6,z*1.3);w.rotation.y=Math.PI/2;cath.add(w)});
  { /* big arched door, flung open, in the nave front (z=5.5 local) */
    const sh=new THREE.Shape();sh.moveTo(-1.2,0);sh.lineTo(-1.2,2.1);sh.absarc(0,2.1,1.2,Math.PI,0,true);sh.lineTo(1.2,0);sh.lineTo(-1.2,0);
    const fr=new THREE.Mesh(new THREE.ShapeGeometry(sh),new THREE.MeshBasicMaterial({color:'#9a8d78'}));fr.scale.set(1.18,1.1,1);fr.position.set(0,0,5.51);cath.add(fr);
    const op=new THREE.Mesh(new THREE.ShapeGeometry(sh),new THREE.MeshBasicMaterial({color:'#05040a'}));op.position.set(0,0,5.53);cath.add(op);
    const inner=new THREE.Mesh(new THREE.ShapeGeometry(sh),new THREE.MeshBasicMaterial({color:'#0b0810'}));inner.scale.set(.5,.62,1);inner.position.set(0,.08,5.54);cath.add(inner);
    const lm=new THREE.MeshLambertMaterial({color:'#7a4a28'});
    [-1,1].forEach(sd=>{const hg=G();hg.position.set(sd*1.2,0,5.55);hg.rotation.y=-sd*1.25;const lf=new THREE.Mesh(new THREE.BoxGeometry(1.15,2.7,.1),lm);lf.position.set(-sd*.575,1.35,0);hg.add(lf);
      const bd=new THREE.Mesh(new THREE.BoxGeometry(1.0,.1,.12),new THREE.MeshLambertMaterial({color:'#caa24a'}));bd.position.set(-sd*.575,1.5,.01);hg.add(bd);cath.add(hg)});
    const gl=new THREE.Mesh(new THREE.CircleGeometry(2.2,24),new THREE.MeshBasicMaterial({map:glowTex,color:'#ffcf7a',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));gl.position.set(0,1.4,5.7);cath.add(gl)}
  inkAll(cath,.1);
  /* clock face on the front of the cathedral tower */
  const faceTex=ctex(256,256,(g)=>{g.fillStyle='#fffdf0';g.beginPath();g.arc(128,128,124,0,7);g.fill();g.strokeStyle='#2b2233';g.fillStyle='#2b2233';g.lineCap='round';
    for(let k=0;k<12;k++){const a=k/12*Math.PI*2;g.lineWidth=k%3===0?12:6;g.beginPath();g.moveTo(128+Math.sin(a)*(k%3===0?84:96),128-Math.cos(a)*(k%3===0?84:96));g.lineTo(128+Math.sin(a)*112,128-Math.cos(a)*112);g.stroke()}});
  const CLOCKG=G();CLOCKG.position.set(0,8.0,1.72);CLOCKG.scale.setScalar(1.25);cath.add(CLOCKG);
  CLOCKG.add(new THREE.Mesh(new THREE.CircleGeometry(1.05,40),new THREE.MeshBasicMaterial({map:faceTex})));
  {const rim=new THREE.Mesh(new THREE.TorusGeometry(1.05,.09,8,40),inkM.clone());rim.material.side=THREE.FrontSide;rim.position.z=.02;CLOCKG.add(rim)}
  const handM=new THREE.MeshBasicMaterial({color:'#2b2233'});
  const hourH=G(),minH=G();[[hourH,.58,.2,.03],[minH,.92,.14,.04]].forEach(([g,len,w,z])=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,len,.03),handM);b.position.set(0,len/2-.08,z);g.add(b);g.position.z=z;CLOCKG.add(g)});
  const pin=new THREE.Mesh(new THREE.CircleGeometry(.09,12),new THREE.MeshBasicMaterial({color:'#d62f3a'}));pin.position.z=.08;CLOCKG.add(pin);
  function setClock(h,m){minH.rotation.z=-m/60*Math.PI*2;hourH.rotation.z=-((h%12)+m/60)/12*Math.PI*2}
  const smokes=[];
  /* houses (some square, some round) */
  const HC=['#f0b4a0','#f6d58e','#a8d4c0','#b4c4ec','#f2a8c0','#d6c0ec'];
  const CHIMS=[],HW=[];
  function mkHouse(x,z,round,ci){const g=G();g.position.set(x,0,z);g.rotation.y=Math.atan2(-x*.35,-z+12)*.6;SQ.add(g);
    if(round){put(g,cylG(1.3,1.3,2.4,L(HC[ci%6]),16),0,1.2,0);put(g,coneG(1.75,1.7,snowRoof,16),0,2.4+.85,0)}
    else{put(g,boxG(2.7,2.4,2.5,L(HC[ci%6])),0,1.2,0);put(g,prismG(3.2,1.5,2.9,snowRoof),0,2.4+.75,0);put(g,boxG(.4,1,.4,L('#b0765a')),.8,3.5,-.4);CHIMS.push(g)}
    put(g,boxG(.55,1.1,.1,L('#7a4a2a')),0,.55,round?1.3:1.27);
    put(g,new THREE.Mesh(new THREE.TorusGeometry(.19,.07,6,14),L('#2f8a4a')),0,.8,round?1.37:1.34);put(g,sphG(.07,L('#d62f3a'),6,5),.12,.68,round?1.42:1.39);
    if(!round)for(let k=0;k<4;k++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:'#eef3fa',transparent:true,depthWrite:false,opacity:.5}));sp.userData.ph=k/4;g.add(sp);smokes.push(sp)}
    const hwm=winM.clone();HW.push(hwm);[[-.78],[.78]].forEach(([wx])=>{const w=new THREE.Mesh(new THREE.PlaneGeometry(.5,.55),hwm);w.position.set(wx,1.45,round?1.31:1.27);if(round){w.position.x=wx*.9;w.position.z=1.0;w.rotation.y=wx>0?.55:-.55}g.add(w)});
    inkAll(g,.05);return g}
  [[-9,-3.5,0],[-11.8,-8.5,1],[-6.2,-10,0],[9.8,-4.5,1],[12.5,-9,0],[7.5,-10.6,1],[-15.5,-14,1],[15.5,-14.5,0],[3.4,-6.3,0],[-3.6,-7.6,1]].forEach(([x,z,r],i)=>mkHouse(x,z,r,i));
  /* lamp posts with glowing lanterns */
  [[-6,-1.5],[-1.6,.8],[-4,-6],[1.2,-7.4],[9.5,2],[-9.5,2]].forEach(([x,z])=>{const g=G();g.position.set(x,0,z);SQ.add(g);
    put(g,cylG(.07,.09,2.0,L('#2b2233'),8),0,1,0);put(g,boxG(.34,.44,.34,new THREE.MeshBasicMaterial({color:'#ffe27a'})),0,2.12,0);put(g,coneG(.3,.22,L('#2b2233'),4),0,2.45,0).rotation.y=Math.PI/4;
    halo(g,0,2.12,0,2.0);inkAll(g,.03)});
  /* the big Christmas tree */
  const TREE=G();TREE.position.set(6.2,0,-1.5);SQ.add(TREE);
  put(TREE,cylG(.3,.35,1.2,L('#7a4f2a'),10),0,.6,0);
  [[2.5,2.6,1.2],[2.0,2.5,2.9],[1.5,2.4,4.6]].forEach(([r,h,y],i)=>put(TREE,coneG(r,h,L(i%2?'#2f8a4a':'#38975a'),18),0,y+h/2,0));
  const BC=['#d62f3a','#2f6fd0','#f2c230','#f29bb0','#9dff7a'];
  const baubles=[];for(let k=0;k<32;k++){const tier=k%3,r=[2.0,1.55,1.05][tier]*(.96-(k%2)*.12),y=[1.5,3.2,4.9][tier]+((k*7)%10)/10*.9,a=k*2.4;
    const b=sphG(.3,new THREE.MeshToonMaterial({color:BC[k%5],gradientMap:gm,emissive:BC[k%5],emissiveIntensity:.25}),10,8);put(TREE,b,Math.cos(a)*1.1*r*(1-(y-[1.5,3.2,4.9][tier])/[2.6,2.5,2.4][tier]*.9),y,Math.sin(a)*1.1*r*(1-(y-[1.5,3.2,4.9][tier])/[2.6,2.5,2.4][tier]*.9));baubles.push(b)}
  inkAll(TREE,.06);
  const STARG=G();STARG.position.set(6.2,7.5,-1.5);SQ.add(STARG);put(STARG,starG(.55,new THREE.MeshBasicMaterial({color:'#ffd84a'}),.3),0,0,0);inkAll(STARG,.05);
  halo(STARG,0,0,0,3.2);
  /* sky objects */
  const discTex=(c)=>ctex(128,128,(g)=>{g.fillStyle=c;g.strokeStyle='#2b2233';g.lineWidth=7;g.beginPath();g.arc(64,64,56,0,7);g.fill();g.stroke()});
  const moonT=ctex(128,128,(g)=>{g.fillStyle='#fff3b0';g.strokeStyle='#2b2233';g.lineWidth=7;g.beginPath();g.arc(64,64,56,0,7);g.fill();g.stroke();g.fillStyle='#efdf8f';g.beginPath();g.arc(48,52,10,0,7);g.arc(78,76,7,0,7);g.arc(80,46,5,0,7);g.fill()});
  const sunSp=new THREE.Sprite(new THREE.SpriteMaterial({map:discTex('#ffd84a'),transparent:true,fog:false,depthWrite:false}));sunSp.scale.set(8,8,1);sunSp.position.set(-22,24,-60);SQ.add(sunSp);
  const moonSp=new THREE.Sprite(new THREE.SpriteMaterial({map:moonT,transparent:true,fog:false,depthWrite:false}));moonSp.scale.set(9,9,1);moonSp.position.set(9,16,-52);SQ.add(moonSp);
  const starPts=(()=>{const n=260,p=new Float32Array(n*3);for(let k=0;k<n;k++){const a=k*2.399,y=.1+((k*37)%100)/100*.9,r=Math.sqrt(1-y*y)*70;p[k*3]=Math.cos(a)*r;p[k*3+1]=y*60+4;p[k*3+2]=-Math.abs(Math.sin(a))*r-5}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));return new THREE.Points(g,new THREE.PointsMaterial({color:'#fff6c8',size:1.1,map:dotTex,transparent:true,fog:false,depthWrite:false,alphaTest:.1}))})();SQ.add(starPts);
  /* falling snow (a few hundred flat dots) */
  const SN=340;const snowPos=new Float32Array(SN*3),snowSeed=[];for(let k=0;k<SN;k++){snowPos[k*3]=(Math.random()-.5)*34;snowPos[k*3+1]=Math.random()*14;snowPos[k*3+2]=-20+Math.random()*38;snowSeed.push(Math.random()*6)}
  const snowGeo=new THREE.BufferGeometry();snowGeo.setAttribute('position',new THREE.BufferAttribute(snowPos,3));
  const snowPts=new THREE.Points(snowGeo,new THREE.PointsMaterial({color:'#fff',size:.2,map:dotTex,transparent:true,opacity:.95,depthWrite:false,alphaTest:.1}));snowPts.frustumCulled=false;SQ.add(snowPts);
  /* lantern strings for the party */
  const PRD=opt('prawnDrop',G(),SQ);{const p=new THREE.Mesh(new THREE.TorusGeometry(.16,.07,8,14,Math.PI*1.3),L('#f08a74'));PRD.add(p);[-1,1].forEach(sx=>{const b=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),L('#ffd84a'));b.position.set(sx*.1,.12,0);PRD.add(b)})}
  const STR=opt('strings',G(),SQ);
  const bulbMs=['#ff6a6a','#ffd84a','#7dff8a','#6ab8ff','#ff9be0'].map(c=>new THREE.MeshBasicMaterial({color:c}));const bulbs=[];
  function mkString(a,b,sag,n){const crv=new THREE.QuadraticBezierCurve3(a,V((a.x+b.x)/2,(a.y+b.y)/2-sag,(a.z+b.z)/2),b);
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(crv.getPoints(30)),new THREE.LineBasicMaterial({color:'#2b2233'}));STR.add(line);
    for(let k=1;k<n;k++){const p=crv.getPoint(k/n);const m=sphG(.17,bulbMs[(k+bulbs.length)%5],8,6);m.position.copy(p);STR.add(m);bulbs.push(m);halo(STR,p.x,p.y,p.z,.9)}}
  mkString(V(-9.5,4.5,2),V(9.5,4.5,2),1.0,18);mkString(V(-9,4.9,-4.5),V(9,4.9,-4.5),1.2,16);mkString(V(-9.5,4.5,2),V(-9,4.9,-4.5),.4,6);mkString(V(9.5,4.5,2),V(9,4.9,-4.5),.4,6);
  [[-9.5,2],[9.5,2],[-9,-4.5],[9,-4.5]].forEach(([x,z])=>{put(STR,cylG(.08,.1,4.6,L('#2b2233'),8),x,2.3,z)});
  /* a pile of Lego bricks Roger is building (court) */
  {const sp=G();const col=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,7,16),lam('#8d7d68'));col.position.set(-3,3.3,-1);sp.add(col);
   for(let k=0;k<34;k++){const a=k*.285,st=new THREE.Mesh(new THREE.BoxGeometry(1.7,.2,.9),lam(k%2?'#c4b498':'#b2a187'));st.position.set(-3+Math.cos(a)*2.1,.15+k*.125,-1+Math.sin(a)*2.1);st.rotation.y=-a;sp.add(st)}
   {const a=33*.285,P=V(-3+Math.cos(a)*2.1,.25+33*.125,-1+Math.sin(a)*2.1),T=V(-Math.sin(a),0,Math.cos(a));
    const lm=lam('#b2a187'),wm=lam('#6b4a2a');
    const land=new THREE.Mesh(new THREE.BoxGeometry(1.8,.2,2.8),lm);land.position.copy(P).addScaledVector(T,1.4);land.position.y=P.y-.1+.0;land.rotation.y=-a;sp.add(land);
    const dg=G();dg.position.copy(P).addScaledVector(T,2.7);dg.position.y=P.y;dg.rotation.y=-a;sp.add(dg);
    const hole=new THREE.Mesh(new THREE.PlaneGeometry(1.3,1.9),new THREE.MeshBasicMaterial({color:'#05040a'}));hole.position.set(0,.95,0);dg.add(hole);
    [[-.72,.95,.14,1.95],[.72,.95,.14,1.95]].forEach(([x,y,w,h])=>{const p=new THREE.Mesh(new THREE.BoxGeometry(w,h,.3),wm);p.position.set(x,y,0);dg.add(p)});
    const lin=new THREE.Mesh(new THREE.BoxGeometry(1.6,.16,.3),wm);lin.position.set(0,1.98,0);dg.add(lin);
    const lf=new THREE.Mesh(new THREE.BoxGeometry(.7,1.9,.07),wm);lf.position.set(-1.0,.95,.45);lf.rotation.y=.9;dg.add(lf);
    sp.userData.P=P;sp.userData.T=T;sp.userData.a=a}
   opt('spiral',sp,TOWER)}
  const SNT=opt('snowtrail',G(),SQ);const snPatch=[];
  for(let k=0;k<18;k++){const px=-5.2+k*.42,m=sphG(.5+.12*((k*7)%3),snowM,14,8);m.scale.set(1.5,.22,1.1);put(SNT,m,px,.04,3.4+Math.sin(k*1.7)*.3);m.userData.x=px;snPatch.push(m);
    if(k%2){const m2=sphG(.28,snowM,10,6);m2.scale.set(1.3,.4,1);put(SNT,m2,px+.1,.05,3.4+.55*(k%4<2?1:-1));m2.userData.x=px;snPatch.push(m2)}}
  const CDR=opt('coverdrift',G(),SQ);const CDM=lam('#b8c4d2');
  [[-6.5,5.2,1.9],[-3.8,6.4,1.4],[-.5,7.2,1.7],[2.6,6.3,1.5],[5.8,5.4,2.0],[-8.2,1.2,1.6],[8.4,1.6,1.8],[-5.2,-1.6,1.3],[6.6,-2.2,1.5],[-1.6,4.9,.9],[3.4,4.6,1.0],[0,-3.4,1.6],[-9.5,-3,2],[10,-4,2.2]].forEach(([x,z,r],k)=>{const m=sphG(r,CDM,18,10);m.scale.set(1.4,.2+.04*(k%3),1);put(CDR,m,x,.02,z)});
  { /* provisions stored in the clock tower: labelled sacks, crates, barrels, jars and a very secret cheese box */
    const SK=opt('sacks',G(),TOWER);
    SK.scale.setScalar(1.25);SK.position.set(1.3,0,.9);
    const labTex=(lines,bg,fg,w=256,h=160)=>ctex(w,h,(g)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle='#2b2233';g.lineWidth=8;g.strokeRect(4,4,w-8,h-8);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
      const n=lines.length,lh=(h-24)/n;lines.forEach((t,k)=>{let fs=Math.min(lh*.9,64);g.font='800 '+fs+'px Grandstander, "Comic Sans MS", sans-serif';while(g.measureText(t).width>w-30&&fs>10){fs-=2;g.font='800 '+fs+'px Grandstander, "Comic Sans MS", sans-serif'}g.fillText(t,w/2,12+lh*(k+.5))})});
    const plane=(par,tex,pw,ph,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(pw,ph),new THREE.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);par.add(m);return m};
    const sackM=lam('#d9b878'),plainM=lam('#c9a45f'),tieM=lam('#8a5a34'),woodM=lam('#b98a52'),woodD=lam('#8a6236');
    const sack=(x,y,z,ry,lines,bg,fg,sc=1)=>{const g=G();const b=new THREE.Mesh(new THREE.SphereGeometry(.62,18,14),sackM);b.scale.set(1,.85,.78);b.position.y=.52;g.add(b);
      const neck=new THREE.Mesh(new THREE.ConeGeometry(.2,.4,10),plainM);neck.position.y=1.12;g.add(neck);const tie=new THREE.Mesh(new THREE.TorusGeometry(.17,.04,6,12),tieM);tie.rotation.x=Math.PI/2;tie.position.y=.98;g.add(tie);
      plane(g,labTex(lines,bg,fg),.62,.4,0,.5,.49);
      g.position.set(x,y,z);g.rotation.y=ry;g.scale.setScalar(sc);SK.add(g);return g};
    const crate=(x,y,z,ry,w,h,d,lines,bg,fg)=>{const g=G();const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),woodM);b.position.y=h/2;g.add(b);
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,c])=>{const p=new THREE.Mesh(new THREE.BoxGeometry(.1,h+.04,.1),woodD);p.position.set(a*(w/2),h/2,c*(d/2));g.add(p)});
      plane(g,labTex(lines,bg,fg),w*.8,h*.62,0,h/2,d/2+.01);g.position.set(x,y,z);g.rotation.y=ry;SK.add(g);return g};
    const barrel=(x,y,z,ry,lines,col,bg,fg)=>{const g=G();const b=new THREE.Mesh(new THREE.CylinderGeometry(.5,.45,.95,18),lam(col));b.position.y=.48;g.add(b);
      [.2,.75].forEach(yy=>{const r=new THREE.Mesh(new THREE.TorusGeometry(.49,.04,6,20),lam('#4a3a30'));r.rotation.x=Math.PI/2;r.position.y=yy;g.add(r)});
      plane(g,labTex(lines,bg,fg),.6,.4,0,.48,.5);g.position.set(x,y,z);g.rotation.y=ry;SK.add(g);return g};
    /* back pile (against the wall, left) */
    crate(-4.6,0,-3.7,.15,1.3,.9,.9,['PRAWN','CAVIAR','(VERY SMALL)'],'#fff3d2','#d62f3a');
    crate(-3.2,0,-3.8,-.1,1.3,.9,.9,['PRAWN RIB-EYE','STEAKS'],'#fde4e4','#b01e2a');
    sack(-1.9,0,-3.7,.2,['PRAWN','CRACKERS'],'#fff3d2','#d62f3a');
    sack(-2.6,.95,-3.8,.1,['EXTRA','CRUNCHY'],'#ffe9a8','#8a4a24',.95);
    sack(-4.0,.95,-3.7,-.3,['PRAWN TOAST','(MOSTLY TOAST)'],'#e8f2d0','#3a6a2a',.95);
    sack(-3.2,1.85,-3.8,.1,['SPARE','PRAWNS'],'#e0efff','#2a4a8a',.9);
    /* front pile */
    barrel(-1.0,0,-2.5,.3,['PINK','SAUCE'],'#b85a7a','#ffd6e4','#b01e5a');
    barrel(-2.0,0,-2.4,-.2,['MORE','PINK SAUCE'],'#b85a7a','#ffd6e4','#b01e5a');
    crate(-3.4,0,-2.6,.2,1.1,.75,.8,['HOLLY','(DO NOT EAT)'],'#d6f0d0','#2a6a2a');
        /* the secret cheese: a small box with a cheese wedge on top */
    {const cg=crate(2.7,0,-1.7,-.25,1.7,1.1,1.15,['LORD BRIDGEY\'S','SECRET CHEESE','SUPPLY  (SHH!)'],'#ffe38a','#7a4a10');
     const ch=new THREE.Mesh(new THREE.CylinderGeometry(.4,.4,.34,3),lam('#ffd84a'));ch.rotation.z=Math.PI/2;ch.rotation.y=.3;ch.position.set(.2,1.28,0);cg.add(ch);
     const lk=G();lk.position.set(.76,.5,1.15/2+.1);lk.scale.setScalar(.55);cg.add(lk);
     const lb=new THREE.Mesh(new THREE.BoxGeometry(.62,.52,.2),lam('#d8b030'));lk.add(lb);
     const sh=new THREE.Mesh(new THREE.TorusGeometry(.2,.06,8,16,Math.PI),lam('#9aa4ad'));sh.position.y=.26;lk.add(sh);
     const kh=new THREE.Mesh(new THREE.CircleGeometry(.07,10),new THREE.MeshBasicMaterial({color:'#2b2233'}));kh.position.set(0,-.02,.11);lk.add(kh)}
    crate(-5.0,0,-2.4,.35,1.2,.8,.85,['MINCE PIES','(PUDDING: HANDS OFF!)'],'#ffe9d6','#8a3a1a');
    sack(-5.0,.8,-2.4,.35,['TURKEY','(JUST IN CASE)'],'#f3e3d0','#6a3a2a',.8);
    /* jars on top of the pile */
    [[-2.1,1.9],[-1.6,1.9]].forEach(([x,y],k)=>{const j=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.34,12),lam(k?'#f2a0b8':'#ffd84a'));j.position.set(x,y-.05,-3.2);SK.add(j)})}
  {const D=opt('drawing',G(),SQ);
    const dt=ctex(256,320,(g,w,h)=>{g.fillStyle='#fff8e0';g.fillRect(0,0,w,h);g.strokeStyle='#2b2233';g.lineWidth=8;g.strokeRect(6,6,w-12,h-12);g.strokeStyle='#8a5a34';g.lineWidth=14;g.beginPath();g.arc(128,150,70,0,7);g.stroke();
      for(let k=0;k<12;k++){const a=k/12*6.283;g.save();g.translate(128+Math.cos(a)*84,150+Math.sin(a)*84);g.rotate(a);g.fillStyle='#8a5a34';g.fillRect(-9,-9,18,18);g.restore()}
      g.strokeStyle='#d62f3a';g.lineWidth=9;g.beginPath();g.moveTo(120,86);g.lineTo(138,120);g.lineTo(116,142);g.lineTo(140,176);g.stroke();g.fillStyle='#2b2233';g.font='800 30px Grandstander, sans-serif';g.textAlign='center';g.fillText('BROKEN COG',128,282)});
    const m=new THREE.Mesh(new THREE.PlaneGeometry(.95,1.2),new THREE.MeshBasicMaterial({map:dt,side:THREE.DoubleSide}));m.position.set(-1.9,1.55,1.6);m.rotation.y=.15;m.scale.setScalar(1);D.add(m)}
  const LEGO=opt('legoTower',G(),SQ);LEGO.position.set(-1.7,0,1.2);const legoBricks=[];
  ['#d62f3a','#2f6fd0','#f2c230','#3fa65a','#d62f3a','#2f6fd0','#f2c230'].forEach((c,k)=>{const b=G();b.position.set((k%2?.06:-.06),.14+k*.28,0);LEGO.add(b);legoBricks.push(b);
    put(b,boxG(.8,.26,.5,L(c)),0,0,0);[-.22,.22].forEach(sx=>put(b,cylG(.09,.09,.08,L(c),8),sx,.16,0));inkAll(b,.02)});
  /* Grizelda's cauldron with steam (grizelda) */
  const CAULD=opt('cauldron',G(),SQ);CAULD.position.set(0,0,.9);
  put(CAULD,sphG(.85,L('#2b2233'),18,12),0,.75,0).scale.y=.8;put(CAULD,new THREE.Mesh(new THREE.TorusGeometry(.62,.08,8,20),L('#4a4258')),0,1.2,0).rotation.x=Math.PI/2;
  put(CAULD,new THREE.Mesh(new THREE.CircleGeometry(.6,18),L('#d9644a')),0,1.22,0).rotation.x=-Math.PI/2;
  [-.5,.5].forEach(x=>put(CAULD,cylG(.08,.08,.35,L('#2b2233'),6),x,.16,0));inkAll(CAULD,.03);
  const steam=[];for(let k=0;k<6;k++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:'#ffffff',transparent:true,depthWrite:false,opacity:.5}));s.userData.ph=k/6;CAULD.add(s);steam.push(s)}
  /* a pie table (panic) */
  const PIET=opt('pieTable',G(),SQ);PIET.position.set(0,0,-1.8);
  put(PIET,cylG(1.7,1.7,.12,L('#f4f0e6'),24),0,1.15,0);put(PIET,cylG(.12,.2,1.1,L('#8a5a34'),8),0,.55,0);put(PIET,cylG(.8,.8,.1,L('#8a5a34'),12),0,.05,0);
  put(PIET,cylG(1.74,1.74,.5,new THREE.MeshToonMaterial({map:null,color:'#e8667e',gradientMap:gm}),24),0,.95,0);
  const pies=[];[[-.9,.2],[-.3,.7],[.4,.3],[.9,-.2],[-.4,-.5],[.3,-.7],[0,0]].forEach(([x,z],k)=>{const p=G();p.position.set(x,1.27,z);PIET.add(p);pies.push(p);put(p,cylG(.28,.32,.2,L('#d9a35c'),12),0,0,0);put(p,starG(.12,L('#f6dcb0'),.04),0,.12,0).rotation.x=-Math.PI/2;inkAll(p,.02)});
  inkAll(PIET,.04);
  /* a long scroll with eleven verses (verses) */
  const scrollTex=ctex(128,320,(g,w,h)=>{g.fillStyle='#fbf1d0';g.fillRect(0,0,w,h);g.strokeStyle='#8a7a5a';g.lineWidth=5;for(let k=0;k<11;k++){g.beginPath();g.moveTo(16,20+k*28);g.lineTo(112,20+k*28);g.stroke();g.beginPath();g.moveTo(16,32+k*28);g.lineTo(80,32+k*28);g.stroke()}g.strokeStyle='#2b2233';g.lineWidth=8;g.strokeRect(0,0,w,h)});
  const SCROLL=opt('scroll',G(),SQ);SCROLL.position.set(-.1,3.4,2.9);
  const scrollMesh=new THREE.Mesh(new THREE.PlaneGeometry(1.3,3.3),new THREE.MeshBasicMaterial({map:scrollTex,side:THREE.DoubleSide}));scrollMesh.position.y=-1.65;SCROLL.add(scrollMesh);
  put(SCROLL,cylG(.1,.1,1.5,L('#8a5a34'),8),0,0,0).rotation.z=Math.PI/2;
  /* a lantern Ben drops (panic) */
  const DROPL=opt('dropLantern',G(),SQ);put(DROPL,boxG(.34,.44,.34,new THREE.MeshBasicMaterial({color:'#ffe27a'})),0,0,0);put(DROPL,coneG(.3,.22,L('#2b2233'),4),0,.32,0).rotation.y=Math.PI/4;halo(DROPL,0,0,0,1.6);inkAll(DROPL,.03);

  /* ================= HALL (warm room with a long table) ================= */
  const plaster=L('#ecd49c');
  const hallFloor=new THREE.Mesh(new THREE.PlaneGeometry(22,15),new THREE.MeshToonMaterial({map:wood,gradientMap:gm}));hallFloor.rotation.x=-Math.PI/2;HALL.add(hallFloor);
  put(HALL,new THREE.Mesh(new THREE.PlaneGeometry(22,9),plaster),0,4.5,-6.5);
  [-11,11].forEach((x,i)=>{const w=new THREE.Mesh(new THREE.PlaneGeometry(15,9),plaster);w.rotation.y=i?-Math.PI/2:Math.PI/2;put(HALL,w,x,4.5,1)});
  put(HALL,boxG(22,1.3,.2,L('#b6824f')),0,.65,-6.4);put(HALL,boxG(22,.18,.3,L('#8a5a34')),0,1.35,-6.35);
  put(HALL,boxG(22,.5,.6,L('#9a5a2e')),0,8.6,-6.2);put(HALL,boxG(.6,9,.5,L('#9a5a2e')),-10.7,4.5,-6.2);put(HALL,boxG(.6,9,.5,L('#9a5a2e')),10.7,4.5,-6.2);
  const hwinTex=ctex(128,192,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.strokeStyle='#2b2233';g.lineWidth=10;g.strokeRect(5,5,w-10,h-10);g.lineWidth=7;g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.moveTo(0,h*.42);g.lineTo(w,h*.42);g.stroke()});
  const hwinM=new THREE.MeshBasicMaterial({map:hwinTex,color:'#cfe8f5'});
  [-6.5,6.5].forEach(x=>put(HALL,new THREE.Mesh(new THREE.PlaneGeometry(2.4,3.6),hwinM),x,4.3,-6.28));
  /* fireplace */
  put(HALL,boxG(.9,4.2,4.6,L('#b4604a')),-10.5,2.1,-2.5);put(HALL,boxG(.5,.3,5,L('#8a5a34')),-10.3,4.3,-2.5);
  const fire=put(HALL,new THREE.Mesh(new THREE.PlaneGeometry(2.2,2.0),new THREE.MeshBasicMaterial({color:'#ff9a3a'})),-10.02,1.2,-2.5);fire.rotation.y=Math.PI/2;
  [-4.1,-1.4].forEach(z=>{const st=put(HALL,new THREE.Mesh(new THREE.PlaneGeometry(.7,1.1),new THREE.MeshBasicMaterial({color:'#d62f3a'})),-9.99,3.7,z);st.rotation.y=Math.PI/2});
  /* holly garland along the back */
  for(let k=0;k<26;k++){const x=-10+k*.8,y=7.2-Math.sin(k/25*Math.PI)*.9;put(HALL,sphG(.22,L('#2f8a4a'),8,6),x,y,-6.1);if(k%3===0)put(HALL,sphG(.1,L('#d62f3a'),6,5),x+.12,y-.12,-5.9)}
  inkAll(HALL,.05);
  /* long table with checked cloth */
  const clothTex=ctex(256,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#e8667e';for(let a=0;a<8;a++)for(let b=0;b<8;b++)if((a+b)%2===0)g.fillRect(a*32,b*32,32,32)},[5,2]);
  const clothM=new THREE.MeshToonMaterial({map:clothTex,gradientMap:gm});
  const TABLE=opt('table',G(),HALL);
  put(TABLE,boxG(10.4,.2,3.4,clothM),0,1.5,-2.5);put(TABLE,boxG(10.6,.9,3.6,clothM),0,1.05,-2.5);[[-4.8,-3.9],[4.8,-3.9],[-4.8,-1.1],[4.8,-1.1]].forEach(([x,z])=>put(TABLE,boxG(.3,1,.3,L('#8a5a34')),x,.5,z));inkAll(TABLE,.05);
  /* the giant prawn sandwich */
  const SAND=opt('sandwich',G(),HALL);SAND.position.set(0,1.62,-2.5);
  const breadM=L('#f5deb0');
  put(SAND,cylG(2.0,2.0,.08,L('#dfe4ea'),32),0,0,0);
  put(SAND,sphG(1,breadM,24,12),0,.28,0).scale.set(1.9,.26,1.15);
  put(SAND,cylG(1.7,1.7,.12,L('#7ac74f'),20),0,.66,0).scale.set(1,1,.62);
  put(SAND,cylG(1.4,1.4,.06,L('#f29bb0'),18),0,.74,0).scale.set(1,1,.5);
  for(let k=0;k<12;k++){const a=k/12*Math.PI*2,p=new THREE.Mesh(new THREE.TorusGeometry(.26,.1,8,14,Math.PI*1.25),L('#f08a74'));p.position.set(Math.cos(a)*1.1,.98,Math.sin(a)*.62);p.rotation.set(Math.PI/2*.4,a,0);SAND.add(p)}
  const topBread=put(SAND,sphG(1,breadM,24,12),0,1.55,0);topBread.scale.set(1.9,.26,1.15);topBread.rotation.z=-.08;
  put(SAND,coneG(.2,.45,L('#2f8a4a'),6),-.3,2.0,0);put(SAND,coneG(.2,.45,L('#2f8a4a'),6),.3,2.0,0).rotation.z=.9;[[-.1,2.0],[.12,2.04],[0,2.14]].forEach(([x,y])=>put(SAND,sphG(.11,L('#d62f3a'),8,6),x,y,.1));
  inkAll(SAND,.05);
  const PRAWN13=opt('prawn13',G(),HALL);{const p=new THREE.Mesh(new THREE.TorusGeometry(.3,.12,8,14,Math.PI*1.25),L('#f08a74'));PRAWN13.add(p);inkAll(PRAWN13,.03);PRAWN13.position.set(3.7,.7,-.2)}
  /* mince pies and crackers on the table */
  const PIES=opt('pies',G(),HALL);PIES.position.set(-2.2,1.62,-2.4);
  put(PIES,cylG(1.2,1.2,.07,L('#dfe4ea'),24),0,0,0);[[-.5,0],[.1,.5],[.6,-.1],[-.1,-.5],[.2,0]].forEach(([x,z],k)=>{put(PIES,cylG(.3,.34,.22,L('#d9a35c'),12),x,.15+(k===4?.18:0),z);put(PIES,starG(.12,L('#f6dcb0'),.04),x,.3+(k===4?.18:0),z).rotation.x=-Math.PI/2});inkAll(PIES,.03);
  /* the storeroom menu, modelled on the table: prawn crackers, prawn toast, prawn caviar, prawn steaks */
  const FOODS=opt('foods',G(),HALL);FOODS.position.set(0,1.62,-2.0);FOODS.scale.setScalar(1.3);
  {const plate=x=>{put(FOODS,cylG(1.0,1.0,.07,L('#dfe4ea'),28),x,0,0);put(FOODS,cylG(.8,.8,.04,L('#f4f6f8'),28),x,.05,0)};
   /* prawn crackers: a heap of pale, curly discs */
   plate(-3.6);[[0,0,0],[.35,.1,.25],[-.3,.08,.3],[.1,.18,-.3],[-.35,.16,-.2],[.05,.3,.05],[.4,.28,-.1],[-.1,.4,.1]].forEach(([dx,dy,dz],k)=>{const d=put(FOODS,sphG(.42,L(['#f8d9d0','#f4e4d4','#f9cfc4'][k%3]),12,8),-3.6+dx,.18+dy,dz);d.scale.set(1,.28,1);d.rotation.set(dz*.5,k,dx*.5)});
   /* prawn toast: golden squares topped with a pink prawn and sesame seeds */
   plate(-1.2);[[0,0],[.1,.16],[-.08,.32],[.04,.48]].forEach(([dx,dy],k)=>{const t=put(FOODS,boxG(1.0,.15,1.0,L('#e3a94a')),-1.2+dx,.15+dy,(k%2?.08:-.06));t.rotation.y=k*.35;put(FOODS,boxG(.85,.04,.85,L('#f1d28a')),-1.2+dx,.24+dy,(k%2?.08:-.06)).rotation.y=k*.35});
   {const p=put(FOODS,new THREE.Mesh(new THREE.TorusGeometry(.2,.07,8,14,Math.PI*1.3),L('#f08a74')),-1.2+.04,.74,0);p.rotation.set(Math.PI/2,0,.4);for(let k=0;k<8;k++)put(FOODS,sphG(.035,L('#f6f0d6'),5,4),-1.2+Math.cos(k*.8)*.3,.72,Math.sin(k*.8)*.3)}
   /* prawn caviar: one tiny jar of tiny prawn eggs */
   plate(1.2);{const jm=new THREE.MeshToonMaterial({color:'#cfe9f2',transparent:true,opacity:.5,gradientMap:gm});const jar=put(FOODS,cylG(.42,.42,.8,jm,18),1.2,.47,0);jar.userData.noInk=true;
    for(let k=0;k<70;k++){const a=k*2.4,r=Math.sqrt(k/70)*.34,y=.14+(k%7)*.09;put(FOODS,sphG(.06,L('#ff8aa6'),6,5),1.2+Math.cos(a)*r,y,Math.sin(a)*r)}
    put(FOODS,cylG(.44,.44,.14,L('#d8b030'),18),1.2,.94,0);FOODS.userData.cav=1}
   /* prawn steaks: thick brown steaks, plain thick steaks */
   plate(3.6);[[-.28,-.2],[.3,.15]].forEach(([dx,dz],k)=>{const st=put(FOODS,sphG(.5,L('#a8683a'),14,8),3.6+dx,.28,dz);st.scale.set(1,.45,.8);st.rotation.y=k*1.1;
     for(let g=-1;g<=1;g++)put(FOODS,boxG(.7,.02,.07,L('#4b2a14')),3.6+dx,.5,dz+g*.2).rotation.y=k*1.1;
     });
   inkAll(FOODS,.03)}
  { /* more store-room stock: cheese wheel, mouse-sized cheese, ginger pie and two labelled barrels */
    const X=opt('storeextra',G(),HALL);
    const labTex=(lines,bg,fg,w=256,h=160)=>ctex(w,h,(g)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle='#2b2233';g.lineWidth=8;g.strokeRect(4,4,w-8,h-8);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
      const n=lines.length,lh=(h-24)/n;lines.forEach((t,k)=>{let fs=Math.min(lh*.9,60);g.font='800 '+fs+'px Grandstander, "Comic Sans MS", sans-serif';while(g.measureText(t).width>w-30&&fs>10){fs-=2;g.font='800 '+fs+'px Grandstander, "Comic Sans MS", sans-serif'}g.fillText(t,w/2,12+lh*(k+.5))})});
    const plane=(par,tex,pw,ph,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(pw,ph),new THREE.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);par.add(m);return m};
    const barrel=(x,z,ry,lines,col,bg,fg)=>{const g=G();const b=new THREE.Mesh(new THREE.CylinderGeometry(.62,.55,1.2,20),L(col));b.position.y=.6;g.add(b);
      [.22,.95].forEach(yy=>{const r=new THREE.Mesh(new THREE.TorusGeometry(.61,.05,6,22),L('#4a3a30'));r.rotation.x=Math.PI/2;r.position.y=yy;g.add(r)});
      const tap=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.3,8),L('#c9a24a'));tap.rotation.x=Math.PI/2;tap.position.set(0,.4,.68);g.add(tap);
      plane(g,labTex(lines,bg,fg),.95,.62,0,.68,.64);g.position.set(x,0,z);g.rotation.y=ry;g.scale.setScalar(.8);X.add(g)};
    /* a little standing sign in front of every dish on the table */
    [[-3.6,['PRAWN','CRACKERS'],'#d62f3a'],[-1.2,['PRAWN','TOAST'],'#a0601a'],[1.2,['PRAWN CAVIAR','(VERY SMALL)'],'#7a2a4a'],[3.6,['PRAWN RIB-EYE','STEAKS'],'#8a3a1a']].forEach(([x,t,c])=>{
      const p=plane(FOODS,labTex(t,'#fff3b0',c),.95,.55,x,.36,1.08);p.rotation.x=-.35;p.material.side=THREE.DoubleSide});
    barrel(-3.5,.3,.2,['SLEEPY ALE','(Bishop Pudding\'s)'],'#9a6a3a','#e6e0ff','#4a3a8a');
    barrel(-2.0,.8,0,['WET-NOSE','LAGER','(Super Dog\'s)'],'#8a5a30','#fff1c0','#7a4a10');
    /* wheel of cheese with a wedge cut out, and a sign */
    {const g=G();g.position.set(1.5,0,.5);g.scale.setScalar(.75);X.add(g);const m=L('#f2c230');m.side=THREE.DoubleSide;
      const w=new THREE.Mesh(new THREE.CylinderGeometry(.95,.95,.55,36,1,false,.5,Math.PI*2-.9),m);w.position.y=.28;g.add(w);
      [[.3,.1],[-.35,.3],[.1,-.45],[-.2,-.2],[.55,-.1]].forEach(([x,z])=>{const h=new THREE.Mesh(new THREE.CircleGeometry(.09,10),L('#c99a1a'));h.rotation.x=-Math.PI/2;h.position.set(x,.565,z);g.add(h)});
      const wedge=new THREE.Mesh(new THREE.CylinderGeometry(.95,.95,.55,12,1,false,-.4,.9),m);wedge.position.set(1.25,.28,-.6);wedge.scale.setScalar(.8);g.add(wedge);
      /* solid cut faces so the missing slice is not see-through */
      const cap=(par,th)=>{const c=new THREE.Mesh(new THREE.PlaneGeometry(.95,.55),m);c.rotation.y=th-Math.PI/2;c.position.set(.475*Math.sin(th),0,.475*Math.cos(th));c.userData.noInk=true;par.add(c)};
      cap(w,.5);cap(w,-.4);cap(wedge,.5);cap(wedge,-.4);
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.0,6),L('#6b4a2a'));pole.position.set(-.5,.5,.9);g.add(pole);plane(g,labTex(['NOT','A COG!'],'#fff3b0','#d62f3a'),.8,.5,-.5,1.28,.95);{const p=plane(g,labTex(['WHEEL OF','CHEESE'],'#fff3b0','#7a4a10'),1.0,.6,.55,.3,1.15);p.rotation.x=-.3}}
    /* mouse-sized cheese: tiny wedges on a tiny plate, with a tiny sign */
    {const g=G();g.position.set(2.2,0,2.3);X.add(g);const pl=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.03,16),L('#dfe4ea'));pl.position.y=.02;g.add(pl);
      [[0,0],[.12,.1],[-.1,.12]].forEach(([x,z],k)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,.07,3),L('#ffd84a'));c.position.set(x,.08,z);c.rotation.y=k;g.add(c)});
      plane(g,labTex(['MOUSE-SIZED','CHEESE'],'#fff3b0','#7a4a10'),.5,.3,0,.4,.36).rotation.x=-.2}
    /* prawn and ginger pie */
    {const g=G();g.position.set(3.2,0,.1);g.scale.setScalar(.8);X.add(g);const st=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.55,14),L('#8a6236'));st.position.y=.28;g.add(st);
      const base=new THREE.Mesh(new THREE.CylinderGeometry(.62,.58,.28,24),L('#d9a24a'));base.position.y=.69;g.add(base);
      const top=new THREE.Mesh(new THREE.CylinderGeometry(.56,.6,.1,24),L('#e8b85c'));top.position.y=.88;g.add(top);
      [0,1,2,3,4].forEach(k=>{const p=new THREE.Mesh(new THREE.TorusGeometry(.09,.04,6,10,Math.PI*1.3),L('#f08a74'));p.rotation.x=Math.PI/2;p.position.set(Math.cos(k*1.26)*.3,.95,Math.sin(k*1.26)*.3);g.add(p)});
      const gm3=new THREE.Mesh(new THREE.ConeGeometry(.07,.3,5),L('#e8c070'));gm3.position.set(0,1.08,0);g.add(gm3);
      plane(g,labTex(['PRAWN &','GINGER PIE'],'#ffe7d0','#a03a1a'),1.0,.62,0,.3,1.0).rotation.x=-.25}
    inkAll(X,.03)}
  { /* page 4: Ye Olde Store Room, built like the clock tower (stone walls, plank floor, beams) but with no cogs */
    const SR=opt('storeroom',G(),HALL);
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(16.4,13),new THREE.MeshToonMaterial({map:wood,gradientMap:gm}));fl.rotation.x=-Math.PI/2;fl.position.set(0,.015,.6);SR.add(fl);
    const bk=new THREE.Mesh(new THREE.PlaneGeometry(16.4,9.5),wallM);bk.position.set(0,4.75,-5.4);SR.add(bk);
    [-1,1].forEach(sx=>{const w=new THREE.Mesh(new THREE.PlaneGeometry(13,9.5),wallM);w.rotation.y=-sx*Math.PI/2;w.position.set(sx*8.2,4.75,1.1);SR.add(w)});
    const bm=lam('#9a5a2e');[[0,7.9,-4.9,16.4,.4,.5],[-6.2,4,-5.1,.5,8,.4],[6.2,4,-5.1,.5,8,.4],[-8,4,-1,.4,8,.5],[8,4,-1,.4,8,.5]].forEach(([x,y,z,a,b,c])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),bm);m.position.set(x,y,z);SR.add(m);ink(m,.06)});
    const sign=ctex(1024,200,(g,w,h)=>{g.fillStyle='#7a4a2a';g.fillRect(0,0,w,h);g.fillStyle='#8a5a34';for(let k=0;k<4;k++)g.fillRect(0,k*50+4,w,40);
      g.strokeStyle='#2b2233';g.lineWidth=14;g.strokeRect(7,7,w-14,h-14);g.font='800 84px Grandstander, "Comic Sans MS", sans-serif';g.textAlign='center';g.textBaseline='middle';
      g.lineWidth=12;g.strokeText('YE OLDE STORE ROOM',w/2,h/2+6);g.fillStyle='#ffe9b0';g.fillText('YE OLDE STORE ROOM',w/2,h/2+6)});
    const sg=new THREE.Mesh(new THREE.PlaneGeometry(6.2,1.21),new THREE.MeshBasicMaterial({map:sign}));sg.position.set(0,4.25,-5.36);SR.add(sg);
    [-3.4,3.4].forEach(x=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.9,6),lam('#2b2233'));c.position.set(x*.6,5.3,-5.3);SR.add(c)})}
  const CRK=opt('crackers',G(),HALL);
  function mkCracker(c,x,y,z,rz){const g=G();g.position.set(x,y,z);g.rotation.z=rz;CRK.add(g);put(g,cylG(.2,.2,1.0,L(c),12),0,0,0).rotation.z=Math.PI/2;[-1,1].forEach(s=>put(g,coneG(.2,.4,L(c),12),s*.7,0,0).rotation.z=-s*Math.PI/2);put(g,cylG(.21,.21,.1,L('#f2c230'),12),-.25,0,0).rotation.z=Math.PI/2;put(g,cylG(.21,.21,.1,L('#f2c230'),12),.25,0,0).rotation.z=Math.PI/2;inkAll(g,.03)}
  mkCracker('#d62f3a',.6,1.78,-2.0,.1);mkCracker('#2f6fd0',2.2,1.78,-2.7,-.08);mkCracker('#3fa65a',3.6,1.78,-1.9,.12);
  /* the cracker Bridgey and Ben pull (crackers page) */
  const PULL=opt('pull',G(),HALL);PULL.position.set(0,2.2,.5);
  const pullL=G(),pullR=G();PULL.add(pullL,pullR);[[pullL,-1,'#d62f3a'],[pullR,1,'#2f6fd0']].forEach(([g,s,c])=>{put(g,cylG(.24,.24,.8,L(c),12),s*.4,0,0).rotation.z=Math.PI/2;put(g,coneG(.24,.45,L(c),12),s*.95,0,0).rotation.z=-s*Math.PI/2;put(g,cylG(.25,.25,.1,L('#f2c230'),12),s*.55,0,0).rotation.z=Math.PI/2});inkAll(PULL,.03);
  /* Bridgey's bed (night) */
  const BED=opt('bed',G(),HALL);BED.position.set(0,0,-3.4);
  put(BED,boxG(5.4,.7,3.6,L('#8a5a34')),0,.35,0);put(BED,boxG(5.5,3.0,.3,L('#9a5a2e')),0,1.5,-1.85);put(BED,boxG(5.5,1.2,.3,L('#9a5a2e')),0,.8,1.85);
  put(BED,boxG(5.0,.45,3.2,L('#fff')),0,.9,0);put(BED,boxG(5.1,.55,2.0,L('#d62f3a')),0,1.2,.7);put(BED,boxG(5.12,.12,.4,L('#fff')),0,1.5,-.25);
  put(BED,sphG(.75,L('#fff'),14,10),-1.1,1.25,-1.1).scale.set(1.2,.4,.9);put(BED,sphG(.75,L('#fff'),14,10),1.1,1.25,-1.1).scale.set(1.2,.4,.9);
  inkAll(BED,.05);
  const sideTable=put(BED,boxG(1.1,1.4,1.1,L('#9a5a2e')),3.7,.7,-1.2);put(BED,cylG(.18,.2,.35,L('#ffe27a'),8),3.7,1.55,-1.2).material=new THREE.MeshBasicMaterial({color:'#ffe27a'});
  /* confetti and bursts */
  const CF=90;const cfPos=new Float32Array(CF*3),cfCol=new Float32Array(CF*3),cfV=[];const CFC=['#ff6a6a','#ffd84a','#7dff8a','#6ab8ff','#ff9be0'].map(c=>new THREE.Color(c));
  for(let k=0;k<CF;k++){cfPos[k*3]=(Math.random()-.5)*16;cfPos[k*3+1]=Math.random()*9;cfPos[k*3+2]=-5+Math.random()*10;const c=CFC[k%5];cfCol.set([c.r,c.g,c.b],k*3);cfV.push(.5+Math.random()*.7)}
  const cfGeo=new THREE.BufferGeometry();cfGeo.setAttribute('position',new THREE.BufferAttribute(cfPos,3));cfGeo.setAttribute('color',new THREE.BufferAttribute(cfCol,3));
  const confetti=new THREE.Points(cfGeo,new THREE.PointsMaterial({size:.26,vertexColors:true,depthWrite:false}));confetti.frustumCulled=false;confetti.visible=false;scene.add(confetti);
  const BN=260,bPos=new Float32Array(BN*3).fill(-100),bCol=new Float32Array(BN*3),bVel=new Float32Array(BN*3),bLife=new Float32Array(BN);let bNext=0;
  const bGeo=new THREE.BufferGeometry();bGeo.setAttribute('position',new THREE.BufferAttribute(bPos,3));bGeo.setAttribute('color',new THREE.BufferAttribute(bCol,3));
  const bursts=new THREE.Points(bGeo,new THREE.PointsMaterial({size:.3,vertexColors:true,depthWrite:false,transparent:true}));bursts.frustumCulled=false;scene.add(bursts);
  function burst(x,y,z,n=36,cols=CFC,sp=3.4){for(let k=0;k<n;k++){const i=bNext++%BN,a=Math.random()*6.283,b=Math.random()*2-.4,c=cols[k%cols.length];
    bPos.set([x,y,z],i*3);bVel.set([Math.cos(a)*sp*(.4+Math.random()),b*sp+1.5,Math.sin(a)*sp*(.4+Math.random())*.6],i*3);bCol.set([c.r,c.g,c.b],i*3);bLife[i]=1.4+Math.random()*.6}}
  const SNOWP=[new THREE.Color('#ffffff'),new THREE.Color('#dfeaff')];
  const GOLDS=[new THREE.Color('#ffd84a'),new THREE.Color('#fff6c8'),new THREE.Color('#ffb02a')];
  /* ================= extra scenery, art work and effects ================= */
  const fxList=[];
  function mkFir(parent,x,z,sc,c1){const g=G();g.position.set(x,0,z);g.scale.setScalar(sc);parent.add(g);put(g,cylG(.15,.2,.7,L('#6a4426'),6),0,.35,0);
    [[1.3,1.8,.7],[1.0,1.6,1.7],[.7,1.4,2.7]].forEach(([r,h,y],i)=>{put(g,coneG(r,h,L(i%2?c1:'#34915a'),8),0,y+h/2,0);put(g,coneG(r*.78,h*.4,snowRoof,8),0,y+h*.8,0)});inkAll(g,.05);return g}
  [[-20,-12,1.7],[-23,-5,2],[21,-10,1.8],[24,-4,2.1],[-14,-30,2.2],[-6,-33,2.4],[5,-35,2.2],[14,-31,2.3],[-27,-18,2.3],[28,-20,2.4],[-18,-22,1.9],[19,-24,2],[-9,-25,1.7],[10,-27,1.8],[-30,-8,2.2],[31,-9,2.1],[-3,-38,2.6],[-21,-33,2.5],[22,-34,2.4]].forEach(([x,z,sc],i)=>mkFir(SQ,x,z,sc,i%2?'#2a7a45':'#2f8a4e'));
  /* snowmen */
  function mkSnowman(x,z,sc,ry){const g=G();g.position.set(x,0,z);g.scale.setScalar(sc);g.rotation.y=ry||0;SQ.add(g);
    put(g,sphG(.7,snowM,16,12),0,.6,0);put(g,sphG(.52,snowM,16,12),0,1.5,0);put(g,sphG(.38,snowM,16,12),0,2.2,0);
    [-.13,.13].forEach(ex=>put(g,sphG(.045,L('#2b2233'),6,5),ex,2.28,.34));
    put(g,coneG(.06,.4,L('#f08a3a'),8),0,2.18,.5).rotation.x=Math.PI/2;
    put(g,new THREE.Mesh(new THREE.TorusGeometry(.36,.09,8,16),L('#d62f3a')),0,1.93,0).rotation.x=Math.PI/2;
    put(g,cylG(.3,.3,.04,L('#2b2233'),12),0,2.5,0);put(g,cylG(.2,.2,.36,L('#2b2233'),12),0,2.7,0);put(g,cylG(.21,.21,.07,L('#d62f3a'),12),0,2.58,0);
    [-1,1].forEach(sx=>{const a=put(g,cylG(.03,.03,.9,L('#6a4426'),5),sx*.75,1.65,0);a.rotation.z=-sx*1.0});
    [0,.4,.8].forEach(y=>put(g,sphG(.06,L('#2b2233'),6,5),0,1.7-y*.4-0,.5-y*.05));
    inkAll(g,.04);return g}
  mkSnowman(-8.2,3.8,1.2,.3);mkSnowman(8.8,4.6,1,-.4);mkSnowman(-10.6,6,.7,.5);mkSnowman(-6.4,-4.6,1.1,.2);
  /* presents under the tree */
  [[4.0,-.2,.8,'#d62f3a','#f2c230'],[8.2,-.3,.7,'#2f6fd0','#fff'],[6.8,1.4,.9,'#3fa65a','#d62f3a'],[5.0,1.2,.55,'#f2c230','#2f6fd0'],[7.7,.8,.5,'#f29bb0','#fff'],[3.8,-1.9,.6,'#9dff7a','#d62f3a']].forEach(([x,z,sz,c,rb],i)=>{
    const g=G();g.position.set(x,sz/2,z);g.rotation.y=i*.7;SQ.add(g);put(g,boxG(sz,sz,sz,L(c)),0,0,0);put(g,boxG(sz*1.04,sz*1.04,sz*.18,L(rb)),0,0,0);put(g,boxG(sz*.18,sz*1.04,sz*1.04,L(rb)),0,0,0);
    put(g,sphG(sz*.17,L(rb),8,6),-sz*.12,sz*.55,0);put(g,sphG(sz*.17,L(rb),8,6),sz*.12,sz*.55,0);inkAll(g,.03)});
  /* frozen pond */
  {const g=G();g.position.set(-13,0,3);SQ.add(g);const ice=new THREE.Mesh(new THREE.CircleGeometry(3.2,32),L('#bfe3f2'));ice.rotation.x=-Math.PI/2;ice.position.y=.04;ice.scale.set(1.4,1,1);g.add(ice);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(3.2,.18,6,32),snowM);rim.rotation.x=-Math.PI/2;rim.scale.set(1.4,1,1);rim.position.y=.08;g.add(rim);
    [[-3.6,1.5],[-4,-.6],[3.8,1.2],[4.2,-.8],[3.3,-2]].forEach(([x,z])=>{[0,1,2].forEach(k=>put(g,cylG(.025,.03,.9+k*.25,L('#8a7a44'),4),x+k*.12,.5+k*.12,z+k*.06));put(g,cylG(.07,.07,.3,L('#5a3b28'),6),x+.12,1.2,z+.06)});
    const gl=new THREE.Mesh(new THREE.CircleGeometry(1.2,20),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.35}));gl.rotation.x=-Math.PI/2;gl.position.set(-.8,.06,.4);gl.scale.set(1.6,1,.5);g.add(gl);inkAll(g,.04)}
  /* market stall with a striped awning */
  {const g=G();g.position.set(8,0,-6.6);g.rotation.y=-.35;SQ.add(g);
    const stripe=ctex(128,32,(c)=>{for(let k=0;k<8;k++){c.fillStyle=k%2?'#fff':'#d62f3a';c.fillRect(k*16,0,16,32)}});
    put(g,boxG(2.6,.9,1.0,L('#9a5a2e')),0,.45,0);[-1.2,1.2].forEach(x=>put(g,cylG(.06,.06,2.4,L('#6a4426'),6),x,1.2,-.4));
    const aw=new THREE.Mesh(new THREE.BoxGeometry(2.9,.08,1.7),new THREE.MeshToonMaterial({map:stripe,gradientMap:gm}));aw.position.set(0,2.45,.1);aw.rotation.x=.28;g.add(aw);
    [[-.8,'#d62f3a'],[-.2,'#f2c230'],[.4,'#3fa65a'],[1.0,'#2f6fd0']].forEach(([x,c])=>put(g,sphG(.17,L(c),8,6),x,1.07,.1));
    put(g,boxG(.5,.3,.4,L('#f6dcb0')),-.9,1.05,-.2);put(g,cylG(.09,.09,.3,L('#fff'),8),.9,1.05,-.2);inkAll(g,.04)}
  /* frosty clouds, shooting star */
  const clouds=[];for(let k=0;k<7;k++){const g=G();g.position.set(-60+k*20,19+(k%3)*4,-55-(k%2)*8);[[0,0,0,3.2],[2.8,-.4,0,2.4],[-2.8,-.5,0,2.2],[1,1.2,0,2.2]].forEach(([x,y,z,r])=>{const m=sphG(r,new THREE.MeshBasicMaterial({color:'#fff',fog:false}),10,8);m.position.set(x,y,z);m.scale.y=.6;g.add(m)});SQ.add(g);clouds.push(g)}
  const shoot=[];for(let k=0;k<7;k++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:'#fff6c8',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));sp.visible=false;SQ.add(sp);shoot.push(sp)}
  let shootT=-1,nextShoot=5;
  /* art work on the Hall walls */
  function painting(draw,w,h,x,y,r){const tex=ctex(512,Math.round(512*h/w),draw);const g=G();g.position.set(x,y,-6.28);g.rotation.z=r||0;HALL.add(g);
    put(g,boxG(w+.35,h+.35,.12,L('#c9962e')),0,0,-.04);put(g,new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex})),0,0,.04);inkAll(g,.05)}
  painting((c,w,h)=>{const gr=c.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#121a3c');gr.addColorStop(1,'#4a4f98');c.fillStyle=gr;c.fillRect(0,0,w,h);c.fillStyle='#fff6c8';for(let k=0;k<30;k++)c.fillRect((k*97)%w,(k*53)%(h*.6),4,4);
    c.fillStyle='#fff3b0';c.beginPath();c.arc(w*.8,h*.2,34,0,7);c.fill();c.fillStyle='#e8edf5';c.fillRect(0,h*.82,w,h*.18);
    c.fillStyle='#e3dccb';c.strokeStyle='#2b2233';c.lineWidth=7;c.fillRect(w*.3,h*.55,w*.4,h*.27);c.strokeRect(w*.3,h*.55,w*.4,h*.27);c.fillRect(w*.45,h*.38,w*.1,h*.2);c.beginPath();c.moveTo(w*.46,h*.4);c.lineTo(w*.5,h*.08);c.lineTo(w*.54,h*.4);c.closePath();c.fill();c.stroke()},3.4,2.5,0,4.9);
  painting((c,w,h)=>{c.fillStyle='#f6e3ae';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.beginPath();c.ellipse(w/2,h*.62,w*.38,h*.18,0,0,7);c.fill();c.strokeStyle='#2b2233';c.lineWidth=7;c.stroke();
    for(let k=0;k<5;k++){c.strokeStyle='#2b2233';c.lineWidth=26;c.beginPath();c.arc(w*.22+k*w*.14,h*.5,34,Math.PI*.9,Math.PI*2.1);c.stroke();c.strokeStyle='#f08a74';c.lineWidth=16;c.stroke()}},2.2,2.2,-3.7,4.7);
  painting((c,w,h)=>{c.fillStyle='#bfe0f0';c.fillRect(0,0,w,h);c.fillStyle='#f6c9a4';c.strokeStyle='#2b2233';c.lineWidth=7;c.beginPath();c.arc(w/2,h*.58,w*.26,0,7);c.fill();c.stroke();
    c.fillStyle='#f2c230';c.beginPath();c.moveTo(w*.28,h*.36);c.lineTo(w*.28,h*.18);c.lineTo(w*.4,h*.28);c.lineTo(w*.5,h*.12);c.lineTo(w*.6,h*.28);c.lineTo(w*.72,h*.18);c.lineTo(w*.72,h*.36);c.closePath();c.fill();c.stroke();
    c.fillStyle='#2b2233';c.beginPath();c.arc(w*.4,h*.56,9,0,7);c.arc(w*.6,h*.56,9,0,7);c.fill();c.strokeStyle='#5b3a22';c.lineWidth=14;c.lineCap='round';c.beginPath();c.moveTo(w*.5,h*.68);c.quadraticCurveTo(w*.34,h*.64,w*.3,h*.76);c.moveTo(w*.5,h*.68);c.quadraticCurveTo(w*.66,h*.64,w*.7,h*.76);c.stroke();c.lineWidth=9;c.beginPath();c.arc(w/2,h*.7,w*.1,.2*Math.PI,.8*Math.PI);c.stroke()},2.2,2.2,3.7,4.7);
  /* rug, corner tree, bunting, candles, fire glow */
  {const rugT=ctex(256,256,(c)=>{c.fillStyle='#b8324a';c.fillRect(0,0,256,256);[[120,'#d9b45a'],[96,'#3d7a4a'],[70,'#f6ecd2'],[44,'#a02a40']].forEach(([r,col])=>{c.fillStyle=col;c.beginPath();c.arc(128,128,r,0,7);c.fill()})});
    const rug=new THREE.Mesh(new THREE.CircleGeometry(3.4,40),new THREE.MeshToonMaterial({map:rugT,gradientMap:gm}));rug.rotation.x=-Math.PI/2;rug.position.set(0,.03,-2.2);rug.scale.set(2.3,1,.95);HALL.add(rug)}
  {const t=mkFir(HALL,8.7,-4.7,1.5,'#2a7a45');const bc=['#d62f3a','#f2c230','#2f6fd0','#f29bb0'];for(let k=0;k<10;k++){const a=k*2.1,y=.9+k*.38,r=1.1*(1-k/13);put(t,sphG(.1,new THREE.MeshBasicMaterial({color:bc[k%4]}),6,5),Math.cos(a)*r,y,Math.sin(a)*r)}
    put(t,starG(.34,new THREE.MeshBasicMaterial({color:'#ffd84a'}),.15),0,3.9,0);
    [[0,.15,1.0,'#d62f3a'],[.9,.15,.8,'#2f6fd0']].forEach(([x,y,z,c])=>put(t,boxG(.35,.3,.35,L(c)),x-1.2,y+.0,z))}
  {const pen=['#d62f3a','#f2c230','#2f6fd0','#3fa65a','#f29bb0'];[[-10,7.4,-5.6,10,7.4,-5.6,.9],[-10,6.4,2,10,6.4,2,.8]].forEach(([x0,y0,z0,x1,y1,z1,sag])=>{const crv=new THREE.QuadraticBezierCurve3(V(x0,y0,z0),V((x0+x1)/2,(y0+y1)/2-sag,(z0+z1)/2),V(x1,y1,z1));
      HALL.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(crv.getPoints(24)),new THREE.LineBasicMaterial({color:'#2b2233'})));
      for(let k=1;k<22;k++){const p=crv.getPoint(k/22);const m=coneG(.22,.5,L(pen[k%5]),3);m.position.set(p.x,p.y-.28,p.z);m.rotation.x=Math.PI;HALL.add(m)}})}
  const flames=[];[-3.9,3.9].forEach(x=>{const g=G();g.position.set(x,0,0);TABLE.add(g);put(g,cylG(.22,.28,.1,L('#c9962e'),10),0,1.65,-3.4);put(g,cylG(.07,.07,.32,L('#fff6dc'),8),0,1.86,-3.4);
    const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:'#ffcf6a',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));fl.position.set(0,2.1,-3.4);fl.scale.set(.6,.8,1);g.add(fl);flames.push(fl);inkAll(g,.02)});
  const fireGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:'#ff8a3a',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.7}));fireGlow.position.set(-9.4,1.4,-2.5);fireGlow.scale.set(5,5,1);HALL.add(fireGlow);
  /* floating dust and sparkles */
  function mkMotes(parent,n,w,h,d,cx,cy,cz,col,sz){const p=new Float32Array(n*3),ph=[];for(let k=0;k<n;k++){p[k*3]=cx+(Math.random()-.5)*w;p[k*3+1]=cy+Math.random()*h;p[k*3+2]=cz+(Math.random()-.5)*d;ph.push(Math.random()*6)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const pts=new THREE.Points(g,new THREE.PointsMaterial({color:col,size:sz,map:dotTex,transparent:true,opacity:.7,depthWrite:false,alphaTest:.1}));pts.frustumCulled=false;parent.add(pts);
    fxList.push((dt,t)=>{if(!parent.visible)return;for(let k=0;k<n;k++){p[k*3]+=Math.sin(t*.4+ph[k])*dt*.12;p[k*3+1]+=Math.cos(t*.3+ph[k])*dt*.08;if(p[k*3+1]>cy+h)p[k*3+1]=cy}g.attributes.position.needsUpdate=true});return pts}
  mkMotes(TOWER,50,12,7,8,0,.5,-1,'#ffe9b0',.09);mkMotes(HALL,60,18,6,10,0,.5,-1,'#fff2c8',.07);
  function fxUpdate(dt,t){
    fxList.forEach(f=>f(dt,t));
    if(page&&page.set==='square'){
      smokes.forEach((sp,k)=>{const p=(t*.22+sp.userData.ph)%1;sp.position.set(.8+Math.sin(p*5+k)*.25,3.9+p*2.6,-.4);sp.scale.setScalar(.45+p*1.3);sp.material.opacity=.5*(1-p)});
      baubles.forEach((b,k)=>{b.material.emissiveIntensity=.3+.35*Math.sin(t*3+k*1.7)});
      const showCl=E.moon<.5;clouds.forEach((c,k)=>{c.visible=showCl;c.position.x+=dt*.5*(1+k%3*.2);if(c.position.x>80)c.position.x=-80});
      if(E.stars>.5&&shootT<0&&t>nextShoot){shootT=0;nextShoot=t+8+Math.random()*6}
      if(shootT>=0){shootT+=dt;shoot.forEach((sp,k)=>{const u=Math.max(0,shootT/1.1-k*.04);sp.visible=u>0&&u<1;sp.position.set(-30+u*55,38-u*22,-62);sp.scale.setScalar(2.4-k*.28);sp.material.opacity=1-k*.12});if(shootT>1.3){shootT=-1;shoot.forEach(sp=>sp.visible=false)}}
    }
    if(page&&page.set==='hall'){flames.forEach((f,k)=>{const q=1+Math.sin(t*11+k*2)*.12+Math.sin(t*17+k)*.06;f.scale.set(.6*q,.8*q,1)});fireGlow.material.opacity=.55+Math.sin(t*9)*.12}
  }


  /* ================= characters: 3D versions of the book's own drawings (same shapes, colours and bold outlines) ================= */
  const actors={};
  const U=.0135;                       /* one drawing unit in world units */
  const gm2=new THREE.DataTexture(new Uint8Array([185,185,185,255,224,224,224,255,255,255,255,255]),3,1,THREE.RGBAFormat);gm2.minFilter=gm2.magFilter=THREE.NearestFilter;gm2.needsUpdate=true;
  const _mc={},_mb={};const Mc=c=>_mc[c]||(_mc[c]=new THREE.MeshToonMaterial({color:c,gradientMap:gm2})),Mb=c=>_mb[c]||(_mb[c]=new THREE.MeshBasicMaterial({color:c}));
  const SKN='#f6c9a4',SKN2='#f3c7a2',GLD='#f2c230',DK='#2b2233';
  const rad=a=>a*Math.PI/180;
  /* shapes are placed at drawing coordinates (x, y down, like the book); o.r = clockwise degrees */
  function sp3(par,rx,ry,rz,col,x,y,z,o){o=o||{};const m=new THREE.Mesh(new THREE.SphereGeometry(1,20,14).scale(rx,ry,rz),o.b?Mb(col):Mc(col));m.position.set(x,-y,z||0);if(o.r)m.rotation.z=-rad(o.r);if(o.ni||o.b)m.userData.noInk=true;par.add(m);return m}
  function cy3(par,rt,rb,h,col,x,y,z,o){o=o||{};const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,o.seg||20),Mc(col));m.position.set(x,-y,z||0);if(o.r)m.rotation.z=-rad(o.r);if(o.rx)m.rotation.x=o.rx;par.add(m);return m}
  function co3(par,r,h,col,x,y,z,o){o=o||{};const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,o.seg||14),Mc(col));m.position.set(x,-y,z||0);if(o.r)m.rotation.z=-rad(o.r);if(o.rx)m.rotation.x=o.rx;par.add(m);return m}
  function bx3(par,w,h,d,col,x,y,z,o){o=o||{};const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),o.b?Mb(col):Mc(col));m.position.set(x,-y,z||0);if(o.r)m.rotation.z=-rad(o.r);if(o.ni||o.b)m.userData.noInk=true;par.add(m);return m}
  /* a flat drawn outline pushed out into a slab. segs: [x,y] lines or [cx,cy,x,y] curves, in drawing coords */
  function ex3(par,segs,depth,col,x,y,z){const s=new THREE.Shape();segs.forEach((p,k)=>{if(k===0)s.moveTo(p[0],-p[1]);else if(p.length===4)s.quadraticCurveTo(p[0],-p[1],p[2],-p[3]);else s.lineTo(p[0],-p[1])});s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:1,bevelSize:1,bevelSegments:2,curveSegments:8});g.translate(0,0,-depth/2);g.computeBoundingBox();const bc=g.boundingBox.getCenter(new THREE.Vector3());g.translate(-bc.x,-bc.y,0);const m=new THREE.Mesh(g,Mc(col));m.position.set((x||0)+bc.x,-(y||0)+bc.y,z||0);par.add(m);return m}
  const fz=(R,dx,dy)=>Math.sqrt(Math.max(1,R*R-dx*dx-dy*dy))*.97;
  /* a head: sphere + face. f={eye:[dx,dy,r],cheek:[dx,dy,r],nose:[dy,r,col],mouth:[type,dy,w],wide,closed,brows,glasses}; offsets are from the head centre */
  function head3(R,skin,f){const h=new THREE.Group();h.add(new THREE.Mesh(new THREE.SphereGeometry(R,24,18),Mc(skin)));
    const ex=f.eye[0],ey=f.eye[1],er=f.eye[2];const eg=new THREE.Group();eg.position.y=-ey;h.add(eg);h.eyes=eg;const z0=fz(R,ex,ey);
    [-1,1].forEach(s=>{if(f.closed==='flat'){}else if(f.closed){const t=new THREE.Mesh(new THREE.TorusGeometry(er*1.5,er*.4,6,12,Math.PI),Mb(DK));t.scale.y=.6;if(f.closed==='down')t.rotation.z=Math.PI;t.position.set(s*ex,0,z0);eg.add(t)}
      else if(f.wide){sp3(eg,er*1.9,er*1.9,er*.8,'#ffffff',s*ex,0,z0,{b:true});sp3(eg,er*.8,er*.8,er*.5,DK,s*ex+s*.6,0,z0+er*.8,{b:true})}
      else sp3(eg,er,er*1.15,er*.5,DK,s*ex,0,z0,{b:true})});
    if(f.cheek){const cx=f.cheek[0],cy=f.cheek[1],cr=f.cheek[2];[-1,1].forEach(s=>sp3(h,cr,cr*.8,cr*.3,'#f2a59f',s*cx,cy,fz(R,cx,cy),{b:true}))}
    if(f.nose){const ny=f.nose[0],nr=f.nose[1];sp3(h,nr,nr,nr,f.nose[2]||'#eaa184',0,ny,fz(R,0,ny)+nr*.25)}
    if(f.mouth){const mt=f.mouth[0],my=f.mouth[1],mw=f.mouth[2],mz=fz(R,0,my)+.5;
      if(mt==='open')sp3(h,mw*.34,mw*.4,mw*.2,'#7a2a33',0,my,mz,{b:true});
      else if(mt==='wide'){const t=new THREE.Mesh(new THREE.CircleGeometry(mw/2,14,Math.PI,Math.PI),Mb('#7a2a33'));t.position.set(0,-my+mw*.15,mz);h.add(t)}
      else{const t=new THREE.Mesh(new THREE.TorusGeometry(mw/2,1.3,6,12,Math.PI),Mb(DK));t.scale.y=.5;if(mt!=='frown')t.rotation.z=Math.PI;t.position.set(0,-my+(mt==='frown'?-1.5:1.5),mz);h.add(t)}}
    if(f.brows)[-1,1].forEach(s=>{const b=bx3(h,9,2.2,1.5,DK,s*ex,ey-5.5,fz(R,ex,ey-5)+.5,{b:true});b.rotation.z=-s*.3});
    if(f.glasses)[-1,1].forEach(s=>{const t=new THREE.Mesh(new THREE.TorusGeometry(f.glasses,1.1,6,18),Mb(DK));t.position.set(s*ex,-ey,z0+1);h.add(t)});
    return h}
  function bell3(par,W,H,rz,col,yb){const pts=[new THREE.Vector2(0,0)];for(let k=0;k<=24;k++){const t=k/24;pts.push(new THREE.Vector2(W*Math.pow(1-Math.pow(t,2.4),1/2.4)+.01,H*t))}
    const g=new THREE.LatheGeometry(pts,28);g.scale(1,1,rz/W);const m=new THREE.Mesh(g,Mc(col));m.position.set(0,-yb,0);par.add(m);return m}
  function arm3(par,s,px,py,len,rx,sleeve,hand,hr){const p=new THREE.Group();p.position.set(s*px,-py,0);par.add(p);p.userData.s=s;
    sp3(p,rx,len/2+2,rx*.9,sleeve,s*2,len/2-1,0);sp3(p,hr||6,hr||6,hr||6,hand,s*4,len+3,0);p.rotation.z=s*.2;return p}
  function shoe3(par,s,x,y,rx,col){const p=new THREE.Group();p.position.set(s*x,-y,0);par.add(p);sp3(p,rx,5,rx*1.3,col||'#3b2a20',0,3,rx*.25);return p}
  const crown3=(par,x,y,tilt,col,n)=>{const g=new THREE.Group();g.position.set(x,-y,0);g.rotation.z=-rad(tilt);par.add(g);cy3(g,20,19,12,col,0,-6,0,{seg:14});
    for(let k=0;k<n;k++){const mid=n===3&&k===1;co3(g,6.5,mid?18:14,col,(k-(n-1)/2)*(26/(n-1)),mid?-21:-18,0,{seg:6})}return g};
  const sandwich3=()=>{const g=new THREE.Group();const br=Mc('#e8c27a'),pr=Mc('#ff8a8a'),gr=Mc('#3f9a52');const add=(m,x,y,z)=>{m.position.set(x,y,z);g.add(m);return m};
    add(new THREE.Mesh(new THREE.BoxGeometry(.62,.1,.4),br),0,0,0);add(new THREE.Mesh(new THREE.BoxGeometry(.58,.05,.36),gr),0,.07,0);
    for(let k=0;k<5;k++){const p=add(new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),pr),-.2+k*.1,.14,0);p.scale.set(1.4,.8,1)}
    add(new THREE.Mesh(new THREE.BoxGeometry(.62,.1,.4),br),0,.22,0);return g};
  function humAnim(rig,c){const o=rig.o,p=c.ph;rig.legs.forEach((l,k)=>l.rotation.x=(k?1:-1)*c.s*.9);
    rig.arms.forEach((a,k)=>{const s=a.userData.s;let x=(k?-1:1)*c.s*.8,z=s*(.2+(o.armsUp?1.4+Math.sin(c.t*6+k)*.2:0)+Math.sin(c.t*1.7+p+k)*.03);
      if(o.hold&&s>0){x=-1.25;z=s*.2}a.rotation.x=x;a.rotation.z=z});
    rig.head.rotation.y=Math.sin(c.t*.8+p)*.16*(o.sleep?.3:1);rig.head.rotation.z=o.sleep?Math.sin(c.t*.9+p)*.12+.14:Math.sin(c.t*1.1+p)*.04;
    rig.head.eyes.scale.y=(o.sleep||((c.t+p)%3.6)<.12)&&!o.noBlink?.12:1;
    rig.body.position.y=Math.abs(Math.sin(c.wk))*4.5*c.w+(o.sleep?0:Math.sin(c.t*2+p)*.9)}
  const mkNoSleep=r=>r;
  /* ---------- Lord Bridgey ---------- */
  function mkBridgey(v){v=v||{};const g=new THREE.Group(),rig={};
    const sh=[-1,1].map(s=>shoe3(g,s,12,4,12));
    bell3(g,33,61,25,'#b8324a',-5);sp3(g,33.4,7,26,'#fbf6ea',0,-9,.6);
    [-50,-38,-26].forEach(y=>sp3(g,3,3,2,GLD,0,y,23.5));
    const arms=[-1,1].map(s=>arm3(g,s,27,-52,30,8,'#b8324a',SKN));
    const hd=head3(22,SKN,{eye:[8,-3,3.2],cheek:[14,9,4],nose:[6,4.5],mouth:[v.sleep?'open':v.wide?'wide':'smile',20,v.wide?16:14],wide:v.wide,closed:v.sleep?'down':false});hd.position.set(0,88,0);g.add(hd);
    [-1,1].forEach(s=>sp3(hd,5,5,3,SKN,s*22,2,-2));
    [-1,1].forEach(s=>{sp3(hd,10.5,4.5,5,'#5b3a22',s*9,12,fz(22,s*9,12)-2,{r:s*-8});sp3(hd,3.4,3.4,3.4,'#5b3a22',s*18.5,16,fz(22,s*18.5,16)-3)});
    if(v.sleep){const nc=new THREE.Group();nc.position.set(0,12,0);hd.add(nc);co3(nc,22,34,'#5b7bd5',8,-14,0,{seg:16,r:-52});cy3(nc,23,23,8,'#ffffff',0,-4,0,{seg:16});sp3(nc,5.5,5.5,5.5,'#ffffff',34,-30,0)}
    else{const c=crown3(hd,-1,-14,-16,GLD,3);sp3(c,3,3,2,'#d62f3a',0,-7,19,{b:true});
      if(v.paper){const p=crown3(hd,-4,-26,-26,'#ff7ab0',5);p.scale.setScalar(1.1)}}
    if(v.sandwich){const s=sandwich3();s.scale.setScalar(70);s.position.set(34,62,26);s.rotation.z=.25;g.add(s)}
    Object.assign(rig,{head:hd,legs:sh,arms,body:g,o:{sleep:v.sleep,armsUp:v.wide,hold:v.sandwich}});rig.anim=c=>humAnim(rig,c);if(v.sleep)g.rotation.x=-.25;
    return {g,rig}}
  /* ---------- the bishops ---------- */
  function mkBishop(v){const g=new THREE.Group(),rig={};const W2=v.wide?41:31,T='#d9a520',rb=v.robe||'#f3efe6',rz=v.wide?28:23;
    const sh=[-1,1].map(s=>shoe3(g,s,11,3,10));
    bell3(g,W2,60,rz,rb,-6);sp3(g,6,31,rz+1.2,v.trim||T,0,-36,0);
    const arms=[-1,1].map(s=>arm3(g,s,W2*.76,-52,28,8,rb,SKN2,6));
    const hd=head3(20,SKN2,{eye:[7,-2,3],cheek:[12,8,4],mouth:['smile',10,12],closed:v.sleepy?'flat':false,glasses:v.glasses?7:0});hd.position.set(0,86,0);g.add(hd);
    if(v.beard){const BR='#b4b1c2';sp3(hd,12,10,9,BR,0,15,fz(20,0,15)-3.5);[-1,1].forEach(s=>{sp3(hd,6,9,6,BR,s*12.5,6,fz(20,12.5,6)-4);sp3(hd,6,6,5,BR,s*7,14,fz(20,7,14)-3)})}
    if(v.sleepy)[-1,1].forEach(s=>bx3(hd,10,2,1,DK,s*7,2,fz(20,7,2)+.5,{b:true}));
    ex3(hd,[[-17,-14],[-17,-30],[-8,-42,0,-52],[8,-42,17,-30],[17,-14]],13,rb,0,0,0);
    const cr=v.trim||T;bx3(hd,3.6,28,16.5,cr,0,-32,0,{ni:true});bx3(hd,14,3.6,17.5,cr,0,-30,0,{ni:true});
    Object.assign(rig,{head:hd,legs:sh,arms,body:g,o:{sleep:v.sleepy}});rig.anim=c=>humAnim(rig,c);
    return {g,rig}}
  /* ---------- Ben, soldiers, priests, the cook ---------- */
  function mkPerson(v){const g=new THREE.Group(),rig={};const k=v.kind||'priest';const robe=k==='soldier'?'#8d939e':k==='roman'?'#b8324a':(v.robe||'#5b4636');
    let sh,hd,arms,top=0;
    if(k==='roman'){[-1,1].forEach(s=>{cy3(g,4,4,40,SKN2,s*8,-22,0,{seg:10});[-14,-24].forEach(y=>bx3(g,8.4,1.6,8.4,'#8a5a34',s*8,y,0))});
      sh=[-1,1].map(s=>shoe3(g,s,9,2,8,'#8a5a34'));bell3(g,19,46,15,robe,-40);bx3(g,28,18,2,'#d9a520',0,-69,13.5);
      arms=[-1,1].map(s=>arm3(g,s,18,-80,24,6,robe,SKN2,5));
      hd=head3(14,SKN2,{eye:[5,-2,2],mouth:['smile',6,10],brows:false});hd.position.set(0,100,0);g.add(hd);
      const dome=new THREE.Mesh(new THREE.SphereGeometry(1,18,10,0,Math.PI*2,0,Math.PI/2).scale(15.6,22,15.6),Mc('#d9a520'));dome.position.set(0,4,0);hd.add(dome);
      sp3(hd,12,7,3,'#d62f3a',1,-26,0);
      if(v.crown){const c=crown3(hd,0,-24,-12,'#9dff7a',5);c.scale.setScalar(.6)}
      const stars=new THREE.Group();stars.visible=false;for(let n=0;n<3;n++){const s=new THREE.Mesh(new THREE.OctahedronGeometry(4),Mb('#ffd84a'));s.position.set(Math.cos(n*2.09)*18,0,Math.sin(n*2.09)*18);stars.add(s)}stars.position.y=24;hd.add(stars);
      const bump=sp3(hd,5,5,5,'#f08a8a',4,-26+4,fz(14,4,-10)-1,{});bump.visible=false;
      rig.setAlt=on=>{stars.visible=on;bump.visible=on;rig.dizzy=on};
      Object.assign(rig,{head:hd,legs:sh,arms,body:g,o:{}});const an=c=>humAnim(rig,c);rig.anim=c=>{an(c);if(rig.dizzy){hd.eyes.scale.y=.3;stars.rotation.y=c.t*5;hd.rotation.z=.25}};return {g,rig}}
    sh=[-1,1].map(s=>shoe3(g,s,8,3,8));bell3(g,19,46,16,robe,-4);
    arms=[-1,1].map(s=>arm3(g,s,17,-42,22,6,robe,SKN2,5));
    if(v.hood){sp3(g,24,29,21,robe,0,-66,-5);hd=head3(13,SKN2,{eye:[5,-2,2],mouth:['smile',7,10]});hd.position.set(0,66,3)}
    else{hd=head3(14,SKN2,{eye:[5,-2,2],mouth:['smile',6,10]});hd.position.set(0,64,0);
      if(k==='soldier'){const h=new THREE.Mesh(new THREE.SphereGeometry(1,16,10,0,Math.PI*2,0,Math.PI/2).scale(15.6,21,15.6),Mc('#9aa3ad'));h.position.y=4;hd.add(h);bx3(hd,4,11,2,'#9aa3ad',0,-6,14)}
      else if(v.hair!==false)sp3(hd,16,17,14,robe,0,3,-4)}
    g.add(hd);
    if(k==='soldier'){const sp=new THREE.Group();sp.position.set(26,0,6);g.add(sp);cy3(sp,1.6,1.6,82,'#8a5a34',0,-41,0,{seg:8});co3(sp,5,10,'#c9cfd6',0,-87,0,{seg:8})}
    Object.assign(rig,{head:hd,legs:sh,arms,body:g,o:{}});rig.anim=c=>humAnim(rig,c);return {g,rig}}
  /* ---------- Joanna ---------- */
  function mkBard(){const g=new THREE.Group(),rig={};const sh=[-1,1].map(s=>shoe3(g,s,9,3,8));
    bell3(g,26,56,20,'#2f8a6a',-4);ex3(g,[[-10,-58],[0,-40],[10,-58],[7,-58],[0,-47],[-7,-58]],3,GLD,0,0,20);
    [-1,1].forEach(s=>sp3(g,7,16,6,'#8a4a24',s*16,-67,-6));
    const arms=[-1,1].map(s=>arm3(g,s,22,-50,22,6,'#2f8a6a',SKN,6));
    const hd=head3(17,SKN,{eye:[6,-4,2.2],closed:'up',cheek:[10,5,3.5],mouth:['open',9,9]});hd.position.set(0,78,0);g.add(hd);
    sp3(hd,22,8,19,'#7d2a3a',1,-17,0,{r:-6});
    const f=ex3(hd,[[10,-22],[20,-42,40,-46],[28,-32,14,-20]],3,GLD,0,0,0);
    const lu=new THREE.Group();lu.position.set(6,26,22);lu.rotation.z=rad(30);g.add(lu);sp3(lu,15,12,7,'#b07a3e',0,2,0);sp3(lu,4,4,2,'#5a3b28',0,2,7,{b:true});bx3(lu,7,26,4,'#8a5a34',0,-22,0);
    Object.assign(rig,{head:hd,legs:sh,arms,body:g,o:{hold:true,noBlink:true}});rig.anim=c=>{humAnim(rig,c);hd.rotation.z=Math.sin(c.t*2+c.ph)*.08};return {g,rig}}
  /* ---------- Grizelda ---------- */
  function mkWitch(){const g=new THREE.Group(),rig={};const sk='#cfe0b0';
    cy3(g,14,28,66,'#5b3f7a',0,-33,0,{seg:22});cy3(g,24.2,25.6,4,'#8a6aae',0,-14,0,{seg:22});
    const arms=[];const hl=sp3(g,6,6,6,sk,-22,-30,6);
    const wa=new THREE.Group();wa.position.set(20,52,2);g.add(wa);sp3(wa,5,2,2,'#5b3f7a',0,0,0);
    cy3(wa,2.6,2.6,66,'#6b4a2a',15,-26,0,{r:-26,seg:8});    const star=new THREE.Mesh(new THREE.OctahedronGeometry(9),Mc('#9dff7a'));star.scale.set(1,1,.45);star.position.set(30,52,0);wa.add(star);sp3(wa,6,6,6,sk,0,0,0);
    [-1,1].forEach(s=>sp3(g,5,14,5,'#b6b2bd',s*19,-76,-4));
    const hd=head3(18,sk,{eye:[6.5,-4,2.6],cheek:[11,6,3.5],mouth:['smile',10,14]});hd.position.set(0,84,0);g.add(hd);
    const np=new THREE.Group();np.position.set(4,-1,15);np.rotation.y=.6;hd.add(np);co3(np,4.5,28,'#f4a6b4',0,0,14,{seg:8,rx:Math.PI/2});
    const hat=new THREE.Group();hat.position.set(0,12,0);hd.add(hat);cy3(hat,30,30,7,'#f07a2a',0,0,0,{seg:24});co3(hat,22,54,'#f07a2a',0,-27,0,{seg:24});
    [[18,'#ffffff',6],[35,'#ffffff',4.5]].forEach(([h,c,t])=>{const rr=22*(1-h/54)+.5;cy3(hat,rr-.2,rr+1.2,t,c,0,-h,0,{seg:24})});
    Object.assign(rig,{head:hd,body:g,legs:[],arms:[]});
    rig.anim=c=>{wa.rotation.z=-Math.sin(c.t*6)*.22;hd.rotation.y=Math.sin(c.t*.8+c.ph)*.15;hd.rotation.z=Math.sin(c.t*1.1+c.ph)*.04;hd.eyes.scale.y=((c.t+c.ph)%3.6)<.12?.12:1;g.position.y=Math.abs(Math.sin(c.wk))*4*c.w};
    return {g,rig}}
  /* ---------- the creatures (drawn side-on in the book, facing right) ---------- */
  function mkDog(){const g=new THREE.Group(),rig={};const fur='#e8b46a',dk='#d9a35c';
    const body=new THREE.Group();g.add(body);
    const legs=[[-16,-9],[-16,9],[16,-9],[16,9]].map(([x,z])=>{const p=new THREE.Group();p.position.set(x,22,z);g.add(p);cy3(p,4.5,4.5,22,dk,0,11,0,{seg:10});return p});
    sp3(body,28,16,15,fur,0,-30,0);sp3(body,14,6,12,'#f6dcb0',4,-22,0,{ni:true});
    sp3(body,25,17.5,17.2,'#d62f3a',-2,-31,0);
    [-1,1].forEach(s=>{for(let k=-2;k<=2;k++)bx3(body,9,2.6,1.4,'#ffffff',k*7,-26+(k%2?-2:2),s*17.6*0+ s*17.4,{r:k%2?-35:35,b:true});
      [[-9,-38],[11,-38]].forEach(([x,y])=>{const o=new THREE.Mesh(new THREE.OctahedronGeometry(3.4),Mb('#ffffff'));o.position.set(x,-y,s*15.5);body.add(o)})});
    const hd=new THREE.Group();hd.position.set(28,52,0);body.add(hd);hd.add(new THREE.Mesh(new THREE.SphereGeometry(17,22,16),Mc(fur)));
    [-1,1].forEach(s=>{sp3(hd,7,14,4,'#8a5a34',-11,-2+0,s*13,{r:-18});
      sp3(hd,3.2,3.6,2,DK,4,-5,s*12.5*1.1,{b:true});sp3(hd,1,1,1,'#fff',5,-6,s*14.5,{b:true})});
    sp3(hd,12,8,10,'#f6dcb0',14,6,0);sp3(hd,4,4,4,DK,24,3,0,{ni:true});
    ex3(hd,[[0,0],[2,6,6,2],[0,8]],2,'#e8506e',16,9,0);
    sp3(body,4,4,2,GLD,27,-35,14);
    const tail=new THREE.Group();tail.position.set(-24,32,0);body.add(tail);cy3(tail,2.6,3.4,28,fur,-4,-13,0,{r:-22,seg:8});tail.visible=false;
    const cape=new THREE.Group();cape.position.set(-6,42,0);body.add(cape);ex3(cape,[[0,-2],[-44,-18,-70,10],[-52,8,-46,20],[-30,8,-2,10]],16,'#d62f3a',0,0,0);
    Object.assign(rig,{});
    rig.anim=c=>{const sw=Math.sin(c.wk*1.3)*c.w*.8;legs.forEach((l,k)=>l.rotation.z=(k%2?-1:1)*sw*(k<2?1:-1));body.position.y=Math.abs(Math.sin(c.wk*1.3))*3*c.w;
      tail.rotation.y=Math.sin(c.t*(c.w>.3?14:7)+c.ph)*.7;tail.rotation.z=c.w*.4;cape.rotation.z=(.12+c.w*.35+Math.sin(c.t*9+c.ph)*.07*(.4+c.w));cape.rotation.y=Math.sin(c.t*5+c.ph)*.08;hd.rotation.z=Math.sin(c.t*.9+c.ph)*.06};
    rig.eyes=null;return {g,rig,prof:1}}
  function mkKeith(mit){const g=new THREE.Group(),rig={};const teal='#1f5a5a';const body=new THREE.Group();g.add(body);
    const legs=[-1,1].map(s=>{const p=new THREE.Group();p.position.set(s*5,10,s*5);body.add(p);cy3(p,2.2,2.2,10,'#a0662e',0,5,0,{seg:6});bx3(p,10,2.4,3,'#a0662e',3,10,0);return p});
    const tail=new THREE.Group();tail.position.set(-12,20,0);body.add(tail);ex3(tail,[[0,-4],[-70,-20],[-66,-12],[0,4]],5,'#c98a4a',0,0,0);
    sp3(body,22,14,15,'#b5562a',0,-22,0);sp3(body,14,8,10,'#8a3f1e',-3,-25,0);sp3(body,8,3,8,'#ffffff',16,-33,0);
    sp3(body,7,13,7,teal,14,-38,0,{r:-20});
    const hd=new THREE.Group();hd.position.set(19,47,0);body.add(hd);hd.add(new THREE.Mesh(new THREE.SphereGeometry(10,18,14),Mc(teal)));
    [-1,1].forEach(s=>{sp3(hd,5,6,2,'#d8323a',3,0,s*8.3);sp3(hd,2.5,2.5,1.6,'#ffffff',3,1,s*9.8,{b:true});sp3(hd,1.3,1.3,1,DK,3.6,1,s*10.9,{b:true})});
    co3(hd,3.4,10,GLD,14,3,0,{r:90,seg:8});co3(hd,2.4,9,teal,-7,-9,3,{r:20,seg:5});co3(hd,2.4,9,teal,3,-10,-3,{r:-5,seg:5});
    if(mit){const m=new THREE.Group();m.position.set(1,-9,0);m.rotation.z=rad(-8);hd.add(m);ex3(m,[[-8,0],[-8,10],[-4,16,0,24],[4,16,8,10],[8,0]],8,'#7d5aa6',0,0,0);bx3(m,2.4,14,10,GLD,0,-12,0,{ni:true});bx3(m,8,2.4,11,GLD,0,-10,0,{ni:true})}
    Object.assign(rig,{});
    rig.anim=c=>{const sw=Math.sin(c.wk*1.3)*c.w*.7;legs.forEach((l,k)=>l.rotation.z=(k?1:-1)*sw);body.position.y=Math.abs(Math.sin(c.wk*1.3))*2.5*c.w;
      hd.position.x=19+Math.max(0,Math.sin(c.t*3.1+c.ph))*3;hd.position.y=47+Math.sin(c.t*2.2+c.ph)*1;tail.rotation.z=Math.sin(c.t*2+c.ph)*.06+c.w*.1;tail.rotation.y=Math.sin(c.t*1.3+c.ph)*.12};
    return {g,rig,prof:1}}
  function mkGull(stand){const g=new THREE.Group(),rig={};const gy0=(stand?.7+19*U*1.5:1.1)/U;const inner=new THREE.Group();g.add(inner);inner.position.y=gy0;
    const b=new THREE.Group();inner.add(b);b.scale.setScalar(1.5);
    sp3(b,18,9,9,'#ffffff',0,0,0);const hd=new THREE.Group();hd.position.set(16,6,0);b.add(hd);hd.add(new THREE.Mesh(new THREE.SphereGeometry(7,16,12),Mc('#ffffff')));
    co3(hd,2.6,10,GLD,12,0,0,{r:90,seg:8});/* little round glasses perched on the beak (clear of the head and body) */
    [-1,1].forEach(s=>{const t=new THREE.Mesh(new THREE.TorusGeometry(3,.7,6,18),Mb(DK));t.position.set(11.4,1.4,s*3.7);hd.add(t);
      const gl=new THREE.Mesh(new THREE.CircleGeometry(2.9,16),new THREE.MeshBasicMaterial({color:'#bfe6f6',transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false}));gl.position.set(11.4,1.4,s*3.7);hd.add(gl);
      const arm=new THREE.Mesh(new THREE.BoxGeometry(3.4,.7,.7),Mb(DK));arm.position.set(7.9,2.4,s*4.1);hd.add(arm)});
    {const br=new THREE.Mesh(new THREE.BoxGeometry(.7,.7,7.4),Mb(DK));br.position.set(11.4,3.2,0);hd.add(br)}
    ex3(b,[[-17,2],[-26,7],[-24,-2]],3,'#c9cfd6',0,0,0);
    const wings=[-1,1].map(s=>{const w=new THREE.Group();w.position.set(-1,4,s*5);b.add(w);sp3(w,9,2.2,24,'#c9cfd6',0,0,s*18);return w});
    const legs=stand?[-1,1].map(s=>{const p=new THREE.Group();p.position.set(s*3.5,-8,s*3);b.add(p);cy3(p,1.4,1.4,12,'#f2a51f',0,6,0,{seg:6});bx3(p,9,1.8,3,'#f2a51f',2,12,0);return p}):[];
    rig.anim=c=>{const rest=stand&&!c.fly,a=rest?.12:(c.fly?1:.5);wings.forEach((w,k)=>w.rotation.x=(k?-1:1)*(Math.sin(c.t*(rest?2:11)+c.ph)*.6*a+(rest?.7:.15)));inner.position.y=gy0+(stand?0:Math.sin(c.t*11+c.ph)*4);
      hd.rotation.z=Math.sin(c.t*1.4+c.ph)*.08;legs.forEach((l,k)=>l.rotation.z=(k?1:-1)*Math.sin(c.wk)*c.w*.6)};
    return {g,rig,prof:1}}
  function mkSquirrel(v){v=v||{};const g=new THREE.Group(),rig={};const fur='#d9783a',dk='#b85a22',cream='#f6dcb0';const body=new THREE.Group();g.add(body);
    const tail=new THREE.Group();tail.position.set(-7,8,0);body.add(tail);
    {const crv=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(-14,3,0),new THREE.Vector3(-20,18,0),new THREE.Vector3(-14,32,0),new THREE.Vector3(-6,30,0)]);const tb=new THREE.Mesh(new THREE.TubeGeometry(crv,16,6,8),Mc('#c8682c'));tail.add(tb);sp3(tail,5,5,5,'#e8955a',-6,-30,0)}
    sp3(body,10,14,9,fur,0,-17,0);sp3(body,5.5,10,5,cream,5,-16,0);
    [-1,1].forEach(s=>{sp3(body,5.5,2.6,3,dk,3,-1,s*4.5);sp3(body,2.6,5,2.6,fur,6,-20,s*8,{r:-20})});
    const hd=new THREE.Group();hd.position.set(5,38,0);body.add(hd);hd.add(new THREE.Mesh(new THREE.SphereGeometry(9,18,14),Mc(fur)));
    sp3(hd,5,3.6,4.2,cream,8,2,0);sp3(hd,1.6,1.4,1.6,'#e8667e',12.6,-.2,0,{b:true});
    [-1,1].forEach(s=>{sp3(hd,1.7,1.7,1,DK,5,-3,s*7.4,{b:true});co3(hd,2.8,7,fur,-1,-10,s*4.5,{seg:4,r:s*4})});
    if(v.who==='freya'){sp3(hd,10,3,10,'#d62f3a',0,-8.6,0);sp3(hd,1.6,1.6,1.6,'#d62f3a',0,-12,0);
      cy3(body,.7,.7,14,'#8a5a34',12,-24,9,{r:-45});sp3(body,1.6,2.6,1.6,'#2f6fd0',17.5,-29.5,9,{r:-45})}
    else if(v.who==='ted'){const dome=new THREE.Mesh(new THREE.SphereGeometry(9.6,16,10,0,Math.PI*2,0,Math.PI/2),Mc('#f2c230'));dome.position.set(0,-7,0);hd.add(dome);bx3(hd,22,1.6,14,'#f2c230',3,-7,0);
      bx3(body,9,5,6,'#d62f3a',12,-22,6);[-2,2].forEach(x=>cy3(body,1.2,1.2,1.4,'#d62f3a',12+x,-25.4,6,{seg:8}))}
    else{const tor=new THREE.Mesh(new THREE.TorusGeometry(6.6,2,8,18),Mc(v.scarf||'#2f9e5a'));tor.rotation.x=Math.PI/2;tor.position.set(4,29,0);body.add(tor)}
    rig.anim=c=>{const sw=Math.sin(c.t*3+c.ph);body.rotation.z=sw*.04;hd.rotation.z=Math.sin(c.t*3+c.ph+1)*.1;tail.rotation.z=Math.sin(c.t*2.2+c.ph)*.1;body.position.y=Math.abs(Math.sin(c.wk*1.3))*2*c.w};
    return {g,rig,prof:1}}
  function mkCat(v){v=v||{};const g=new THREE.Group(),rig={};const f='#8e8aa0';
    sp3(g,16,14,13,f,0,-14,0);
    const tail=new THREE.Group();tail.position.set(12,6,0);g.add(tail);const crv=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(18,-2,0),new THREE.Vector3(24,12,0),new THREE.Vector3(22,28,0)]);tail.add(new THREE.Mesh(new THREE.TubeGeometry(crv,14,3.6,8),Mc(f)));
    const hd=head3(11,f,{eye:[4.5,-2,2.2],closed:v.asleep?'down':false});hd.position.set(-4,34,0);g.add(hd);
    if(!v.asleep)hd.eyes.children.forEach(e=>{e.material=Mb('#3aa65a')});
    [[-6,-13],[3,-13]].forEach(([x,y],k)=>co3(hd,5.5,11,f,x,y,0,{seg:3,r:k?-8:8}));
    sp3(hd,2.4,2,2,'#f29bb0',1,4,fz(11,1,4),{b:true});
    const wh=[];[-1,1].forEach(s=>[0,1].forEach(k=>{const w=cy3(hd,.6,.6,14,DK,s*10,5+k*3,fz(11,s*8,4)-1,{r:90+s*(k?-14:14),seg:4});wh.push(w)}));
    if(v.sauce){sp3(hd,5,5,3,'#f29bb0',-2,-9,fz(11,-2,-9)-1);sp3(g,6,6,6,'#f29bb0',7,-14,10);sp3(hd,3,3,3,'#f29bb0',6,10,fz(11,6,10)-1)}
    rig.anim=c=>{tail.rotation.z=Math.sin(c.t*(v.asleep?1:2.4)+c.ph)*.18;tail.rotation.y=Math.sin(c.t*2+c.ph)*.2;hd.rotation.y=v.asleep?0:Math.sin(c.t*.8+c.ph)*.25;hd.eyes.scale.y=((c.t+c.ph)%3.8)<.12&&!v.asleep?.12:1;
      wh.forEach((w,k)=>w.rotation.x=(v.whisk||v.asleep)?Math.sin(c.t*18+k)*.25:0);g.scale.y=1+Math.sin(c.t*(v.asleep?1.6:2.4)+c.ph)*.02};
    return {g,rig}}
  const mitreG=(col,trim,hh,w)=>{const g=new THREE.Group();ex3(g,[[-w,0],[-w,hh*.3],[-w*.5,hh*.75,0,hh],[w*.5,hh*.75,w,hh*.3],[w,0]],w*.6,col,0,0,0);bx3(g,w*.14,hh*.55,w*.72,trim,0,-hh*.55,0,{ni:true});bx3(g,w*.6,w*.14,w*.8,trim,0,-hh*.5,0,{ni:true});return g};
  function mkMitre(){const g=new THREE.Group();const m=mitreG('#7d5aa6',GLD,36,15);const i=new THREE.Group();i.add(m);m.position.y=0;g.add(i);i.scale.setScalar(1);return {g,rig:{anim(){}},noFace:true}}
  function mkSleigh(){const g=new THREE.Group();g.rotation.y=Math.PI;const d=Mc('#2a2230'),red=Mc('#c0392b');
    const car=new THREE.Group();car.position.x=2.6;g.add(car);const add=(p,m,x,y,z)=>{m.position.set(x,y,z);p.add(m);return m};
    add(car,new THREE.Mesh(new THREE.BoxGeometry(2.4,.5,1.2),red),0,.3,0);add(car,new THREE.Mesh(new THREE.BoxGeometry(2,.5,1),red),-.5,.7,0);
    add(car,new THREE.Mesh(new THREE.BoxGeometry(3,.08,.12),Mc(GLD)),0,-.1,.5);add(car,new THREE.Mesh(new THREE.BoxGeometry(3,.08,.12),Mc(GLD)),0,-.1,-.5);
    add(car,new THREE.Mesh(new THREE.SphereGeometry(.3,10,8),d),-.3,1.15,0);add(car,new THREE.Mesh(new THREE.SphereGeometry(.2,8,6),d),-.1,1.55,0);add(car,new THREE.Mesh(new THREE.ConeGeometry(.2,.4,8),red),-.1,1.85,0);add(car,new THREE.Mesh(new THREE.SphereGeometry(.55,10,8),Mc('#8a5a34')),-1.1,1.0,0);
    for(let i=0;i<3;i++){const dr=new THREE.Group();dr.position.set(-.8-i*1.6,.55,0);dr.rotation.y=Math.PI;g.add(dr);const bd=add(dr,new THREE.Mesh(new THREE.SphereGeometry(.4,10,8),d),0,.3,0);bd.scale.set(1.5,.8,.7);
      const nk=add(dr,new THREE.Mesh(new THREE.CylinderGeometry(.1,.15,.5,6),d),.5,.65,0);nk.rotation.z=-.8;add(dr,new THREE.Mesh(new THREE.SphereGeometry(.17,8,6),d),.75,.95,0);
      [0,1,2,3].forEach(k=>add(dr,new THREE.Mesh(new THREE.CylinderGeometry(.05,.04,.5,5),d),(k%2?.35:-.35),-.05,(k<2?.15:-.15)));
      [-1,1].forEach(s=>{const a=add(dr,new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.5,4),d),.75,1.3,s*.15);a.rotation.z=-.3;a.rotation.x=s*.4});
      if(i===2){const nose=add(dr,new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),Mb('#ff4a4a')),.95,.95,0);nose.userData.noInk=true}dr.userData.i=i}
    return {g,rig:{anim:c=>{g.children.forEach(ch=>{if(ch.userData.i!=null)ch.position.y=.55+Math.sin(c.t*4+ch.userData.i*1.2)*.12})}},noFace:true,raw:true}}
  /* an actor: a group holding the model; models are built in drawing units so are shrunk by U unless raw */
  function actor(key,mk,ch,lines,o={}){const m=mk();const a=new THREE.Group(),yawG=new THREE.Group();a.add(yawG);
    const wrap=new THREE.Group();wrap.add(m.g);if(!m.raw)wrap.scale.setScalar(U*(o.s||1));else if(o.s)wrap.scale.setScalar(o.s);yawG.add(wrap);inkAll(m.g,m.raw?.035:2.3);
    const sh=new THREE.Mesh(new THREE.CircleGeometry(o.shr||.5,16),new THREE.MeshBasicMaterial({color:'#1a1030',transparent:true,opacity:.2,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}));sh.rotation.x=-Math.PI/2;sh.visible=false;scene.add(sh);
    a.visible=false;a.userData={key,ch,lines:lines||[],def:lines||[],n:0,ph:Math.random()*6,k:1,show:false,sh,gy:0,rig:m.rig,yawG,yaw:0,roll:0,spd:0,wk:0,was:false,born:0,px:0,pz:0,noFace:!!m.noFace,prof:!!m.prof,dir:o.dir||1,shr:o.shr,setAlt:m.rig.setAlt||null};
    const u=a.userData;Object.defineProperty(a,'material',{value:{get rotation(){return u.roll},set rotation(v){u.roll=v}}});
    scene.add(a);actors[key]=a;return a}
  const BRI=['Good morning Salisbury!','The biggest feast EVER!','Turkey is for peasants!','I am Lord Bridgey!'];
  actor('bridgey',()=>mkBridgey(),'bridgey',BRI);
  actor('bridgeyW',()=>mkBridgey({wide:true}),'bridgey',['Clickety-clack! One Lego cog!','We can’t reach the pendulum!','It’s CHRISTMAS!']);
  actor('bridgeyS',()=>mkBridgey({sandwich:true}),'bridgey',['Twelve prawns, holly and extra sauce!','Have a slice!','Turkey is for peasants!']);
  actor('bridgeyZ',()=>mkBridgey({sleep:true}),'bridgey',['honk… shoo…','Zzz…']);
  actor('bridgeyC',()=>mkBridgey({paper:true}),'bridgey',['BANG! Ooh, a paper hat!','Two crowns are better than one!']);
  actor('roger',()=>mkBishop({beard:true}),'roger',['Just one more brick…','It fits exactly!','Christmas can’t come!','Merry Christmas!']);
  actor('puddingZ',()=>mkBishop({wide:true,robe:'#7d5aa6',trim:'#f2c230',sleepy:true}),'pudding',['Zzzzz… amen… zzzzz…','Zzz… lovely waltz… zzz…','Oof! Mince pies!'],{shr:.7});
  actor('puddingA',()=>mkBishop({wide:true,robe:'#7d5aa6',trim:'#f2c230'}),'pudding',['This tastes suspiciously of prawns.','Hmm. Is that a prawn?'],{shr:.7});
  actor('keith',()=>mkKeith(false),'keith',['Kok-kok! I’m Keith!','Kok-kok! Good morning, everybody!'],{shr:.4,s:1.2});
  [['sqF','freya',-5],['sqT','ted',-3.6],['sq1','a',-2.2],['sq2','b',-4.3],['sq3','c',-2.9],['sq4','d',-1.5]].forEach(([k,w])=>actor(k,()=>mkSquirrel({who:w,scarf:{a:'#2f9e5a',b:'#2f6fd0',c:'#7d5aa6',d:'#f2a51f'}[w]}),w==='freya'?'freya':w==='ted'?'ted':'squirrel',['La la laaa!','Kok-kok says sing!','Every carol, in tune!'],{shr:.3,s:1.7}));
  actor('keithM',()=>mkKeith(),'keith',['Kok-kok! I’m the conductor!','Kok-kok! (That means: everybody sing!)','Kok-kok! Merry Christmas!'],{shr:.4,s:1.2});
  actor('dog',mkDog,'dog',['Woof! Zoom! Any prawns?','Woof! Special delivery!','Woof! Victory lap!','Woof! The thirteenth prawn!'],{shr:.5,s:1.15});
  actor('louise',()=>mkGull(false),'gull',['Squawk! The cog is cracked!','Squawk! It needs a push!','Squawk! He’s coming!','Squawk! No sleigh yet!'],{shr:.4});
  actor('louiseS',()=>mkGull(true),'gull',['Squawk! Fourteen chimneys. All present!','Squawk! Look! He’s coming!','Squawk! Chief Sleigh Spotter on duty!'],{shr:.4});
  actor('ben',()=>mkPerson({kind:'roman'}),'ben',['Ouch! Who put that there?','Up I go!','Brilliant!'],{shr:.45});
  actor('benC',()=>mkPerson({kind:'roman',crown:true}),'ben',['A crown for my helmet!','Ouch! Who put that there?'],{shr:.45});
  actor('cook',()=>mkPerson({kind:'priest'}),'person',['Mince pies and crackers for everyone!','I’ll hold the ladder!','We’re having prawns!'],{s:1.15});
  ['pr1','pr2','pr3'].forEach(k=>actor(k,()=>mkPerson({kind:'priest',hood:true}),'person',['La la laaa!','Kok-kok means everybody sing!'],{s:1.15}));
  actor('pr4',()=>mkPerson({kind:'priest'}),'person',['Merry Christmas!','Nearly midnight!'],{s:1.15});
  ['sol1','sol2'].forEach(k=>actor(k,()=>mkPerson({kind:'soldier'}),'person',['Nearly midnight!','Hum hum hum…'],{s:1.15}));
  actor('joanna',mkBard,'joanna',['What rhymes with prawn? Yawn? Dawn? Cornflakes?','Only eleven verses!','Snow on the spire and frost on the hill!']);
  actor('witch',mkWitch,'witch',['Hello, Salisbury! Sparkly wave!','Mulled apple juice! And a jumper!','More sparkles!','Lovely!']);
  actor('cat',()=>mkCat(),'cat',['Mrrow! Is that sauce?','Sniff… sniff… Mrrow!'],{shr:.35,s:.95});
  actor('catS',()=>mkCat({sauce:true}),'cat',['Mrrow! Pink sauce AGAIN!'],{shr:.35,s:.95});
  actor('catZ',()=>mkCat({asleep:true,whisk:true}),'cat',['(my whiskers are wobbling!)'],{shr:.4,s:.95});
  actor('mitre',mkMitre,null,[],{s:1.5});
  actor('sleigh',mkSleigh,null,[],{shr:0});

  /* what each character says when tapped, written for each page so nothing from another scene leaks in */
  const GRP={bridgey:'bridgey',bridgeyW:'bridgey',bridgeyS:'bridgey',bridgeyZ:'bridgey',bridgeyC:'bridgey',puddingZ:'pudding',puddingA:'pudding',keith:'keith',keithM:'keith',louise:'gull',louiseS:'gull',joanna:'bard',cook:'person',pr1:'person',pr2:'person',pr3:'person',pr4:'person',sqF:'sqF',sqT:'sqT',sq1:'sq1',sq2:'sq2',sq3:'sq3',sq4:'sq4',sol1:'person',sol2:'person',benC:'ben',catS:'cat',catZ:'cat'};
  const NEUTRAL={bridgey:['I am Lord Bridgey!'],roger:['Merry Christmas!'],pudding:['Zzz…'],keith:['Kok-kok!'],dog:['Woof! Woof!'],gull:['Squawk!'],ben:['Ouch! Who put that there?'],bard:['La la la!'],person:['Merry Christmas!']};
  Object.values(actors).forEach(a=>{const u=a.userData,g=GRP[u.key]||u.key;if(NEUTRAL[g])u.def=NEUTRAL[g];if(u.ch&&NEUTRAL[u.ch])u.def=NEUTRAL[u.ch];u.lines=u.def});
  const PRAWN_CAROLS=[['sqF','We three prawns of Orient are, bearing sauce from near and far!'],['sqT','Silent night, prawny night, all is pink and all is bright!'],['sq1','Ding dong merrily on high, a prawn sandwich in the sky!'],['sq2','Away in a manger, just prawns in the hay!'],['sq3','Jingle prawns, jingle prawns, jingle all the way!'],['sq4','Deck the halls with prawn crackers, fa la la la la!']];
  const SAY={
    cover:{bridgey:['I am Lord Bridgey!'],dog:['Woof! Look at my jumper!'],keith:['Kok-kok! Merry Christmas!']},
    snowfall:{bridgey:['Good morning Salisbury!','The biggest Christmas feast EVER!']},
    court:{bridgey:['Good morning Salisbury!'],roger:['Just one more brick…'],pudding:['Zzzzz… amen… zzzzz…'],keith:['Kok-kok! I’m Keith!'],dog:['Woof! Zoom! Any prawns?']},
    town:{ben:['Ouch! Who put that there?'],gull:['Squawk! Fourteen chimneys. All present!'],bard:['What rhymes with prawn? Yawn? Dawn? Cornflakes?']},
    sandwich:{bridgey:['Turkey is for peasants!','Twelve prawns, holly and extra sauce!'],person:['We’re having prawns!']},
    tree:{ben:['The star is on! Ouch!'],roger:['The biggest tree in Salisbury!']},
    choir:{keith:['Kok-kok! (That means: everybody sing!)'],sqF:[PRAWN_CAROLS[0][1]],sqT:[PRAWN_CAROLS[1][1]],sq1:[PRAWN_CAROLS[2][1]],sq2:[PRAWN_CAROLS[3][1]],sq3:[PRAWN_CAROLS[4][1]],sq4:[PRAWN_CAROLS[5][1]],ben:['LA LA LAAA! (very wrong, very loud)']},
    verses:{bard:['What rhymes with prawn? Yawn? Dawn? Cornflakes?','Only eleven verses!'],bridgey:['Only eleven?']},
    louise:{gull:['Squawk! No sleigh yet!','Squawk! Chief Sleigh Spotter on duty!']},
    store:{bridgey:['Not a turkey in sight!'],roger:['Prawn Rib-eye Steaks!'],bard:['Very small prawn eggs!']},
    grizelda:{witch:['Mulled apple juice! And a jumper!'],pudding:['This tastes suspiciously of prawns.'],person:['Mince pies for everyone!'],},
    cook:{person:['Mince pies and crackers for everyone!'],},
    clock:{bard:['One of the oldest clocks in the world!'],bridgey:['The great clock never goes wrong!'],roger:['Look at all those cogs!']},
    birdbishop:{pudding:['Your mitre, Bishop Keith!'],keith:['Kok-kok! I’m the Bird Bishop!']},
    eve:{sqF:['Squeak! Nearly midnight!'],sqT:['Squeak! Listen for the clock!'],sq1:['Squeak!'],sq2:['Squeak! So cold!'],bridgey:['Nearly midnight!'],dog:['Woof! Look at my new jumper!'],keith:['Kok-kok! Listen for the clock!'],person:['Nearly midnight!']},
    stop:{},
    panic:{roger:['If it never strikes midnight, Christmas can’t come, and neither can the feast!'],pudding:['Oof! Mince pies!'],ben:['Oh no! My lantern!'],keith:['Kok-kok! My music!']},
    crack:{gull:['Squawk! The cog is cracked!']},
    legocog:{bridgey:['Oops! My fault. Too many prawns!','Clickety-clack! One Lego cog!'],roger:['It fits exactly!']},
    dogrun:{dog:['Woof! Special delivery!']},
    noreach:{bridgey:['We can’t reach the pendulum!'],gull:['It needs a push!'],roger:['The pendulum needs a push!'],dog:['Woof! It’s too high!'],keith:['Kok-kok! (Not high enough!)']},
    ladder:{ben:['Up I go!'],person:['I’ll hold the ladder!']},
    bonk:{ben:['Ouch!'],person:['Mind your head, Ben!']},
    midnight:{ben:['Ouch! Who put that there? Brilliant!'],bridgey:['It’s CHRISTMAS!'],roger:['Merry Christmas!'],dog:['Woof! Merry Christmas!'],person:['Hooray!'],gull:['Squawk! Merry Christmas!']},
    sleigh:{gull:['Squawk! Look! He’s coming!'],bridgey:['Hooray! He’s here!'],ben:['Hooray!'],dog:['Woof! Woof! Hooray!']},
    party:{bard:['There was snow on the spire and a frost on the hill!'],bridgey:['Everybody dance!'],dog:['Woof! Victory lap!'],keith:['Kok-kok! One, two, three!'],pudding:['Zzz… lovely waltz… zzz…'],ben:['Ouch! Who put that there?'],gull:['Squawk! Loop-the-loop!']},
    feast:{bridgey:['Have a slice! BANG!'],dog:['Woof! The thirteenth prawn!'],gull:['Squawk! Pass the prawns!'],person:['What a feast!'],ben:['Delicious!'],bard:['What rhymes with feast? Yeast?'],roger:['Pass the sauce, please!'],pudding:['Zzz… is that a prawn?'],},
    crackers:{bridgey:['BANG! Ooh, a paper hat!'],ben:['A crown for my helmet!'],},
    carol:{bard:['Snow on the spire and frost on the hill!'],keith:['Kok-kok! Kok-kok!']},
    message:{bridgey:['Merry Christmas, everybody!'],dog:['Woof! Together!'],roger:['What a team!'],ben:['Merry Christmas!'],bard:['A carol for everyone!'],keith:['Kok-kok! Merry Christmas!'],pudding:['Zzz… lovely…']},
    night:{bridgey:['honk… shoo…'],},
    end:{}
  };

  /* sound-effect words */
  function word(txt,col){return ctex(1536,480,(g,w,h)=>{let fs=288;g.font='800 '+fs+'px Grandstander, "Comic Sans MS", sans-serif';while(g.measureText(txt).width>1410&&fs>90){fs-=12;g.font='800 '+fs+'px Grandstander, "Comic Sans MS", sans-serif'}g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=54;g.strokeStyle='#2b2233';g.strokeText(txt,w/2,h/2);g.fillStyle=col;g.fillText(txt,w/2,h/2)})}
  const fx=[];
  function pop(txt,col,pos,life=1.6,size=1.6){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:word(txt,col),transparent:true,depthTest:false,fog:false}));sp.position.set(...pos);sp.userData={t:0,life,size};sp.renderOrder=10;scene.add(sp);fx.push(sp)}

  /* ================= pages ================= */
  const at=(key,x,y,z,k,o)=>{const a=actors[key],u=a.userData;u.show=true;u.k=k||1;u.noSh=!!(o&&o.noSh);u.fly=u.noSh;u.gy=y;a.position.set(x,y+(u.fly?0:.07),z);u.roll=0;return a};
  const look=(key,alt)=>{const u=actors[key].userData;if(u.setAlt&&u.alt!==!!alt){u.alt=!!alt;u.setAlt(!!alt)}};
  const hp=(a,t,f=3,m=.08,ph=0)=>{a.position.y+=Math.abs(Math.sin(t*f+ph))*m;return a};
  const orb=(cx,cz,r,y,amp,sp,ty)=>t=>{const a=Math.sin(t*sp)*amp;return{cam:V(cx+Math.sin(a)*r,y+Math.sin(t*sp*.7)*.35,cz+Math.cos(a)*r),tgt:V(cx,ty,cz)}};
  /* a lap in front of the tree: it runs off the right edge of the picture and back round, at an even pace */
  const lap=(t,s=1.6,rx=7,rz=1.5,cz=2.8)=>[Math.cos(t*s)*rx,cz+Math.sin(t*s)*rz];
  const ENV={
    day:{bg:'#8fd0ee',hs:'#ffffff',hg:'#a9bbd2',hi:.62,kc:'#fff4dc',ki:.5,mi:0,li:.25,wi:0,tint:'#ffffff',win:'#a9cdea',glow:0,stars:0,sun:1,moon:0,fn:34,ff:90},
    snowy:{bg:'#b9c8d8',hs:'#f4f8ff',hg:'#a8b6c8',hi:.62,kc:'#f2f4ff',ki:.35,mi:0,li:.25,wi:0,tint:'#f4f6fb',win:'#d8e4f0',glow:.2,stars:0,sun:0,moon:0,fn:20,ff:62},
    dusk:{bg:'#7b66a8',hs:'#d8c8f0',hg:'#7a7098',hi:.6,kc:'#ffd9b0',ki:.4,mi:.15,li:.55,wi:.4,tint:'#f3e8f4',win:'#ffd890',glow:.7,stars:.4,sun:0,moon:.6,fn:26,ff:80},
    night:{bg:'#161d48',hs:'#9fb0e8',hg:'#4a4f7a',hi:.55,kc:'#c6d0ff',ki:.3,mi:.45,li:.65,wi:.5,tint:'#e8e9fb',win:'#ffd84a',glow:1,stars:1,sun:0,moon:1,fn:30,ff:90},
    tower:{bg:'#2c2350',hs:'#fff2d8',hg:'#6a4a5a',hi:.4,kc:'#fff0d0',ki:.36,mi:.3,li:.5,wi:.3,tint:'#ffffff',win:'#4a6fa5',glow:0,stars:0,sun:0,moon:0,fn:60,ff:200},
    hall:{bg:'#f1dca8',hs:'#fff6e0',hg:'#a98e6a',hi:.58,kc:'#fff0d0',ki:.38,mi:0,li:.5,wi:.4,tint:'#ffffff',win:'#cfe8f5',glow:0,stars:0,sun:0,moon:0,fn:60,ff:200},
    hallNight:{bg:'#2b2f57',hs:'#aab4ee',hg:'#5a4a5e',hi:.45,kc:'#ffd9a0',ki:.2,mi:.3,li:.9,wi:.5,tint:'#f1ecf6',win:'#2a3470',glow:0,stars:0,sun:0,moon:0,fn:60,ff:200}
  };
  const SETLIGHT={tower:{lamp:[-1.2,1.4,-.6,10],warm:[2,6,-1,16]},square:{lamp:[0,3.4,3.5,18],warm:[0,9,-4,26]},hall:{lamp:[0,6,1,18],warm:[0,3,-4,16]}};
  const CHIPS={stop:'11:55 · five minutes to midnight',panic:'11:55 · five minutes to midnight',crack:'Four minutes to midnight',legocog:'Three minutes to midnight',dogrun:'Two minutes to midnight!',noreach:'One minute to midnight!',ladder:'Seconds to go!',bonk:'Hurry, Ben!',midnight:'Midnight, with three seconds to spare!'};
  const CLK={eve:t=>[11,50+Math.min(t,10)*.5],panic:[11,55],legocog:[11,57],louise:[9,30],sleigh:[12,0],party:[12,0],carol:[12,0],message:[12,0],end:[12,0]};
  let curKey='cover';
  const COVER={cover:.45,snowfall:.3,court:.5,tree:.65,verses:.8,louise:.9},GRASS=new THREE.Color('#7f9f6a'),GSNOW=new THREE.Color('#e6eef7'),gTar=new THREE.Color();let groundJump=true;
  let cstart=null,lastT=0,endShown=false,again=false,dashFade=null,cidx=null,cph='wait',cph0=0,spoken=false,holdMin=2.4;
  /* the dash: through the snowy streets (phase 1), then up the tower stairs (phase 2) */
  const DRC=new THREE.CatmullRomCurve3([[-14,0,7],[-8,0,2.5],[-3,0,5.5],[3,0,3.5],[1.9,0,1.0],[1.5,0,-2.5],[0,0,-6],[0,0,-9.3],[0,0,-11]].map(p=>new THREE.Vector3(...p)));
  const DR={x:0,y:0,z:0,on:0},DT1=8.5,DT2=7,DW=10;
  const dashU=t=>Math.min(1,Math.max(0,t/DT1)),dashV=t=>{const v=Math.min(1,Math.max(0,(t-DT1-.6)/DT2));return v*v*(3-2*v)};
  const dashPath=t=>{if(t<DT1+.6){const u=dashU(t),p=DRC.getPointAt(u),T=DRC.getTangentAt(Math.min(.999,u)),side=new THREE.Vector3(-T.z,0,T.x);
      const cam=p.clone().add(T.clone().multiplyScalar(-5.2-1.5*Math.sin(t*1.3))).add(side.multiplyScalar((2.4+Math.sin(t*.9)*1.1)*(1-Math.pow(u,3))));cam.y=1.7+.5*Math.sin(t*1.7);
      const tg=p.clone().add(T.clone().multiplyScalar(1.8));tg.y=1.0;return{cam,tgt:tg}}
    const v=dashV(t),y=.25+v*4.15;return{cam:new THREE.Vector3(2.4,1.8+v*3.6,5),tgt:new THREE.Vector3(-3.6,y+.7,-1.6)}};
  const T=(o)=>({set:'tower',env:'tower',show:['sacks'],...o});
  const PG={
    /* ---- the Square ---- */
    cover:{set:'square',env:'night',snow:.75,show:['coverdrift'],cover0:0,path:orb(0,3.0,7.2,4.0,.06,.18,2.7),
      act:t=>{hp(at('bridgeyS',0,0,3.4),t,2,.06);hp(at('dog',2.1,0,4.9,.95),t,4,.1);hp(at('keithM',-2.1,0,4.8,.9),t,3,.05,1);
        hp(at('roger',-3.3,0,2.9,.9),t,2.5,.05,.5);hp(at('joanna',3.2,0,3.0,.85),t,2.2,.05,1.2);
        hp(at('puddingZ',2.0,0,1.2,.85),t,2,.03,2);hp(at('ben',-.9,0,-.4,.85),t,2.4,.05,1.7);hp(at('louiseS',.2,0,6.2,.55),t,3,.06,.3)},
      once:[[1.2,()=>pop('MERRY CHRISTMAS!','#ffd84a',[.2,5,1],3.2,1.9)]]},
    snowfall:{set:'square',env:'snowy',snow:.7,show:['snowtrail'],cam:V(2.2,2.5,9.4),tgt:V(0,3,-5),
      act:t=>{const k=ease(t/12),bx=-4.5+6.2*k;hp(at('bridgey',bx,0,3.4),t,k<1?5:2,.07)},
      },
    court:{set:'square',env:'day',snow:.35,show:['legoTower'],cam:V(0,1.9,8.6),tgt:V(0,1.9,0),
      act:t=>{hp(at('roger',-3.6,0,.8),t,3,.07);legoBricks.forEach((b,k)=>b.visible=k<4+Math.floor(t*.6)%4);
        at('puddingZ',.2,0,-.4);hp(at('keith',2.4+Math.sin(t*1.1)*.9,0,.6),t,5,.05);
        const[x,z]=lap(t);hp(at('dog',x,0,z,1,{}),t,10,.16)},
      every:[[2.4,()=>pop('Zzz…','#9db2ff',[.4,2.6,-.4],1.8,1.2)]]},
    town:{set:'square',env:'day',snow:.5,
      path:t=>{const k=ease(t/9);return{cam:V(-2+k*4.5,1.7,7.6),tgt:V(-1.2+k*4.5,2.1,0)}},
      act:t=>{const k=ease(t/3),x=-4.8+3.3*k+(t>3?Math.min((t-3)*.5,1.6):0);hp(at('ben',x,0,.8),t,t<3?4:2,.07);look('ben',t>3.1);
        hp(at('louiseS',3.2,3.8-.7,-6.2),t,2,.04);at('joanna',1.4+Math.sin(t*.5)*.8,0,1.8)},
      once:[[3.05,()=>pop('BONK!','#ffd84a',[-1.6,2.8,.8],1.8,1.4)]]},
    tree:{set:'square',env:'day',snow:.5,cam:V(5,1.6,8.4),tgt:V(6,4.2,-1.5),
      act:t=>{hp(at('ben',8.8,0,1.6),t,t<2?3:2,.06);look('ben',t>3.4);hp(at('roger',2.4,0,2.2),t,3,.05);
        const k=ease((t-1.4)/1.4);STARG.position.set(8.2+(6.2-8.2)*k,2.6+(7.5-2.6)*k+Math.sin(k*Math.PI)*1.2,1.6+(-1.5-1.6)*k)},
      once:[[2.8,()=>burst(6.2,7.5,-1.5,26,GOLDS,2.6)],[3.4,()=>pop('BONK!','#ffd84a',[8.4,3.6,1.6],1.8,1.4)]]},
    verses:{set:'square',env:'dusk',snow:.6,show:['scroll'],cam:V(-.4,1.6,8.8),tgt:V(.2,1.9,-.5),
      act:t=>{hp(at('joanna',-2.0,0,4.3),t,3,.05);hp(at('bridgey',1.8,0,-1.4),t,2,.04);SCROLL.scale.y=.05+.95*ease(t/2)},
      once:[[2.2,()=>pop('ELEVEN VERSES?!','#ffd84a',[.6,4.4,1],2.4,1.6)]]},
    louise:{set:'square',env:'night',snow:.8,
      path:t=>{const e=ease(t/6);return{cam:V(3-2*e,2.2+5.5*e,8.5-1*e),tgt:V(0,3.2+4.6*e,-6)}},
      act:t=>{const e=ease(t/6);const a=at('louise',1+Math.sin(t*.8)*2.2,3.4+5.2*e,-3.5,1.1,{noSh:true});a.material.rotation=Math.sin(t*5)*.08},
      once:[[2,()=>streak()],[3.4,()=>pop('No sleigh yet!','#fff',[0,8.6,-3],2.4,1.4)],[5,()=>streak()]]},
    store:{set:'hall',env:'hall',show:['table','foods','storeextra','storeroom'],
      path:t=>{const k=ease(t/6);return{cam:V(-1.5+3*k,4.4,6.6),tgt:V(0,1.4,-2.2)}},
      act:t=>{hp(at('bridgey',-4.3,0,1),t,2,.04);hp(at('roger',0,0,1.4),t,2,.04,1);hp(at('joanna',4.3,0,1,1.1),t,2,.04,.5)},
      every:[[1.4,n=>{const F=[['Prawn crackers','#ffd84a'],['Prawn toast','#ffb347'],['Prawn caviar','#ff8aa6'],['Prawn Rib-eye Steaks','#ff9b73'],['Wheel of cheese','#ffe066'],['Mouse-sized cheese','#fff3b0'],['Sleepy Ale','#c9b8ff'],['Wet-Nose Lager','#9fd8ff'],['Prawn & ginger pie','#9be0a8']][n%9];pop(F[0],F[1],[-3+(n*1.9)%6,4.6,-2.2],2.6,1.4)}]]},
    grizelda:{set:'square',env:'dusk',snow:.4,show:['cauldron'],cam:V(0,1.9,6.6),tgt:V(0,1.5,.6),
      act:t=>{hp(at('witch',-2.8,0,.8),t,3,.05);at('puddingA',3.0,0,.6);hp(at('joanna',1.1,0,2.5,.9),t,2,.04);at('cat',-.7,0,2.7,.95)},
      once:[[2.4,()=>pop('Suspiciously prawny…','#ffd84a',[1.6,3.6,.4],2.8,1.2)]]},
    eve:{set:'square',env:'night',snow:1,
      path:t=>{const e=ease(t/8);return{cam:V(0,2.4+6.5*e,9.5-1.5*e),tgt:V(0,3+5.5*e,-4-8*e)}},
      act:t=>{const L=[['sol1',-7,1.6],['sqF',-5.2,.8],['sol2',-3.4,1.6],['sqT',3.4,1.6],['sq1',5.2,.8],['sq2',7,1.6]];
        L.forEach(([k,x,z],i)=>{const sq=k[0]==='s'&&k[1]==='q';hp(at(k,x,0,z,sq?1:.9),t,2,.03,i);lanterns[i].position.set(x+(sq?.45:.55),sq?.75:1.15,z+.2);lanterns[i].visible=true});
        hp(at('bridgey',0,0,2.8),t,2,.04);hp(at('dog',-2,0,3.3),t,4,.08);hp(at('keithM',2.4,0,3.1),t,3,.05);hp(at('joanna',-3.7,0,4.2),t,3,.05,1)}},
    panic:{set:'square',env:'night',snow:.8,show:['pieTable','dropLantern'],
      path:t=>{const e=ease(t/4);return{cam:V(0,2.6+1.4*e,6+6*e),tgt:V(0,1.8+2.4*e,-.8)}},
      act:t=>{hp(at('roger',-2.8,0,.8),t,t<2?10:2,t<2?.1:.02);const b=at('ben',3.8,0,.4);look('ben',false);
        const fall=ease((t-1)/.8);const p=at('puddingZ',.2,0,-.9-.9*fall);p.material.rotation=fall*1.35;p.position.y=fall*1.3;
        const kh=at('keith',1.7,0,1.2);DROPL.position.set(4.5,Math.max(.25,2.2-(t>.4?(t-.4)*(t-.4)*5:0)),.9);
        pies.forEach((q,k)=>{q.position.y=1.27+(t>1.7?Math.abs(Math.sin((t-1.7)*5-k))*Math.max(0,1-(t-1.7)*.4)*.5:0)})},
      once:[[.4,()=>pop('Oh no!','#fff',[-2.8,3.4,.8],1.8,1.2)],[1.8,()=>{pop('SPLAT!','#ffd84a',[.2,3.2,-1.6],2.2,1.8);burst(.2,1.6,-1.8,28,[new THREE.Color('#d9a35c'),new THREE.Color('#f6dcb0')],2.6)}]]},
    sleigh:{aurora:true,trail:true,set:'square',env:'night',snow:.6,show:['prawnDrop'],cam:V(0,2.8,13),tgt:V(1.5,9,-24),
      act:t=>{at('louiseS',1.7,17.6,-10.5,2,{noSh:true});const x=-24+((t*3.4)%48);const s=at('sleigh',x,14+Math.sin(t*.7)*1.2,-34,1.7,{noSh:true});
        hp(at('bridgey',-1.8,0,4),t,3,.1);hp(at('ben',2.6,0,3.6),t,3,.1,1);hp(at('dog',-4.4,0,4.4),t,4,.14);{const f=ease((t-5.2)/2.2);PRD.visible=t>5.2;PRD.position.set(-4.4+(1-f)*2.2,.95+(1-f)*11,4.5);PRD.rotation.z=(1-f)*5}},
      once:[[.8,()=>streak()],[2.8,()=>pop('He’s coming!','#fff',[0,8.4,-6],2.4,1.6)],[5,()=>pop('Hooray!','#ffd84a',[-.4,4.4,6],2.2,1.5)]]},
    party:{set:'square',env:'night',snow:.7,show:['strings'],confetti:true,path:orb(0,-1,10.5,3.4,.55,.3,2.6),
      act:t=>{hp(at('bridgey',-1.6,0,2.2),t,4,.18);const[x,z]=lap(t,1.4,6.5,1,3.6);hp(at('dog',x,0,z),t,10,.15);hp(at('keithM',2.4,0,1.6),t,3,.1,1);
        const pu=at('puddingZ',-3.4+Math.sin(t*.8)*.8,0,.4);pu.material.rotation=Math.sin(t*1.6)*.14;
        hp(at('ben',5.4,0,1.4),t,2.5,.06);look('ben',(t%4)>3);hp(at('joanna',3.4,0,2.6,1.1),t,2,.05);
        const a=t*2.2;const lo=at('louise',-1+Math.sin(t*.5)*4+Math.cos(a)*1.1,6.4+Math.sin(a)*1.1,-3,1,{noSh:true});lo.material.rotation=a},
      every:[[4,()=>pop('BONK!','#ffd84a',[5.4,2.8,1.4],1.4,1.3)]]},
    carol:{set:'square',env:'night',snow:.8,show:['strings'],cam:V(3.4,2.6,9),tgt:V(3,2.4,-2),
      act:t=>{hp(at('joanna',4.4,0,.8,1.15),t,2,.04);hp(at('keith',2.4,0,1.3),t,5,.08);hp(at('witch',.4,0,.8),t,2,.04)},
      every:[[1.3,n=>pop('♪',n%2?'#ffd84a':'#fff',[3.6+(n%3)*.8,3.9+(n%2)*.5,.8],1.8,1.6)]]},
    message:{aurora:true,set:'square',env:'night',snow:.7,show:['strings'],
      path:t=>{const e=ease(Math.min(t,8)/8);return{cam:V(0,2.6+.5*e,11-2.8*e),tgt:V(0,2.3,-1)}},
      act:t=>{[['roger',-5.2],['bridgey',-1],['dog',1.2],['joanna',3.2],['ben',5.2]].forEach(([k,x],i)=>hp(at(k,x,0,.6+(i%2)*.5),t,2.4,.05,i));hp(at('keithM',-7,0,1.2),t,3,.08,1.2);hp(at('puddingZ',7,0,1.2),t,2,.04,2)},
      every:[[1.8,n=>pop('♥',['#ff7ab0','#ffd84a','#fff'][n%3],[-5+(n*2.3)%10,5+(n%2)*.6,-1],1.2,1.2)]]},
    end:{aurora:true,set:'square',env:'night',snow:.8,show:['strings'],
      path:t=>{const tc=cstart==null?0:Math.max(0,t-cstart);const e=.6*ease(Math.min(1,t/9))+.4*ease(Math.min(1,tc/36));return{cam:V(0,2.4+3.4*e,8+11*e),tgt:V(0,2.2+2*e,-2-6*e)}},
      act:t=>{creditAct(t)}},
    /* ---- the Hall ---- */
    sandwich:{set:'hall',env:'hall',show:['table','sandwich'],
      path:t=>{const k=ease(t/3);return{cam:V(0,3.3-.7*k,9-3.4*k),tgt:V(0,2.0-.1*k,-2.5)}},
      act:t=>{hp(at('bridgey',-3.4,0,-.4),t,2,.05);hp(at('roger',3.4,0,-.4),t,2,.04,1)},
      once:[[3.2,()=>pop('PRAWNS!','#f29bb0',[0,4.6,-2.4],2.4,1.8)]]},
    choir:{set:'hall',env:'hall',cam:V(0,2.7,7.2),tgt:V(0,2.1,-2.5),
      act:t=>{[['sq1',-4.6,-.2],['sq2',-3.5,-.2],['sq3',-2.4,-.2],['sq4',-1.3,-.2],['sqF',1.0,1.6],['sqT',2.6,1.6]].forEach(([k,x,z],i)=>hp(at(k,x,0,z),t,3.5,.06,i));
        actors.keithM.userData.dir=-1;const kk=at('keithM',2.6,0,-1.1,1.5);kk.position.y+=Math.abs(Math.sin(t*3))*.06;hp(at('ben',4.6,0,-.6),t,2.5,.08)},
      every:[[.9,n=>pop('♪',['#ffd84a','#fff','#ff9be0'][n%3],[-5+(n*1.7)%9,3.9+(n%2)*.5,-1.6],1.8,1.6)]]},
    cook:{set:'hall',env:'hall',show:['table','pies','crackers'],
      path:t=>{const k=ease(t/7);return{cam:V(-4+8*k,2.5,5.2),tgt:V(-4.2+8.4*k,1.9,-2.6)}},
      act:t=>{hp(at('cook',-5.2,0,-.6),t,2,.04);const c=at('cat',-.6,1.62,-2.3,.9);c.material.rotation=Math.sin(t*2)*.05},
      once:[[1.4,()=>pop('Mince pies!','#ffd84a',[-3.2,3.8,-2.4],2.2,1.4)],[4.6,()=>pop('Crackers!','#ff7ab0',[2.2,3.8,-2.4],2.2,1.4)]]},
    birdbishop:{set:'hall',env:'hall',cam:V(.4,2.4,5.8),tgt:V(.3,1.7,-1.6),
      act:t=>{at('puddingZ',-2.2,0,-1.4,1.1);const m=t>2.3;at(m?'keithM':'keith',1.2,0,-1.2,1.4);
        if(t>1.2&&t<2.3){const k=ease((t-1.2)/1.1);at('mitre',-1.2+2.6*k,2.6-.3*k+Math.sin(k*Math.PI)*.8,-1.3,1.3,{noSh:true})}},
      once:[[2.4,()=>{pop('BIRD BISHOP!','#ffd84a',[.4,4.4,-1.4],2.6,1.6);burst(1.5,2.4,-1.2,24,GOLDS,2.4)}]]},
    feast:{set:'hall',env:'hall',show:['table','sandwich','prawn13'],cam:V(0,2.4,7.6),tgt:V(0,1.9,-2.6),
      act:t=>{[['roger',-4.4],['ben',2.1],['joanna',3.9],['puddingZ',5.3]].forEach(([k,x],i)=>{hp(at(k,x,.45,-4.6,k==='ben'?1:1),t,2.2,.03,i);if(k==='ben')look('ben',false)});
        hp(at('bridgeyS',-3.4,0,.8),t,2.4,.05);hp(at('dog',3.6,0,.8),t,4,.1);hp(at('louiseS',3.0,1.62-.7,-2.0,.9),t,2.4,.03)},
      once:[[2.2,()=>pop('A slice for everyone!','#ffd84a',[0,4.9,-2.6],2.6,1.5)],[4,()=>pop('The 13th prawn!','#f29bb0',[3.8,3.4,.5],2.6,1.3)],[6.5,()=>{pop('BANG!','#ffd84a',[0,3.9,.4],1.8,1.5);burst(0,2.4,.5,44)}]]},
    crackers:{set:'hall',env:'hall',show:['table','pull'],cam:V(0,2.6,7),tgt:V(0,1.9,-1.4),
      act:t=>{hp(at('bridgeyC',-2.6,0,.7),t,2,.05);hp(at('benC',2.6,0,.5),t,2,.05);at('catS',4.9,0,.9);
        const k=ease((t-1.3)/.9);pullL.position.set(-k*.9,-k*.5,k*.4);pullR.position.set(k*.9,-k*.5,k*.4);pullL.rotation.z=k*.6;pullR.rotation.z=-k*.6;
        pullL.visible=pullR.visible=t<3.2},
      once:[[1.3,()=>{pop('BANG!','#ffd84a',[0,3.9,.4],1.8,1.5);burst(0,2.2,.5,44)}]]},
    night:{set:'hall',env:'hallNight',show:['bed'],cam:V(0,2.7,5.6),tgt:V(0,1.7,-3.4),
      act:t=>{const b=at('bridgeyZ',0,1.15,-4.0,1);const c=at('catZ',3.6,0,-.9,1);c.scale.x*=1;},
      every:[[1.3,n=>pop(n%2?'shoo…':'honk…','#bfe6f6',[-.6+(n%2)*.8,4.3,-3.6],1.4,1.2)]]},
    /* ---- the Tower (as built) ---- */
    clock:T({cam:V(0,3.6,8.2),tgt:V(-.2,3.8,-3),spin:1,swing:1,mount:'crack',
      act:t=>{hp(at('bridgey',-1.6,0,.6),t,2,.08);at('roger',.8,0,.3);hp(at('joanna',2.3,0,1.2),t,2,.04)}}),
    stop:T({hush:true,cam:V(.4,4.4,6.4),tgt:V(-.6,4.6,-4),spin:'stop',swing:'stop',mount:'crack',act:t=>{},
      once:[[1.3,()=>pop('CLUNK.','#ffd84a',[.95,5.6,-3.6],2.2)]]}),
    crack:T({show:['sacks'],cam:V(2.4,4.5,1.4),tgt:V(.4,4.4,-4.4),mount:'crack',
      act:t=>{const k=ease(t/2.2),a=at('louise',-3.0+3.8*k,4.4-.1*k+Math.sin(t*6)*.08,-3.3,1,{noSh:true});a.material.rotation=Math.sin(t*5)*.08;hp(at('sqF',a.position.x-.05,a.position.y+1.3,a.position.z+.15,.55,{noSh:true}),t,7,.025)},
      once:[[1.2,()=>pop('swish swish','#ffd84a',[1.1,6.5,-3.2],1.8,1.2)],[2.4,()=>pop('CRACK!','#fff',[1.6,3.2,-3.6],2.2,1.2)]]}),
    legocog:{once:[[1.5,()=>{ring(-.1,1,1.5,'#ffffff',3.4,.9);burst(-.1,1,1.5,26,GOLDS,2.6)}]],every:[[.55,()=>{const W=[new THREE.Color('#fff'),new THREE.Color('#ffd84a')];burst(-.5+Math.random()*.8,.5+Math.random()*1,1.5,6,W,1.4)}]],set:'square',env:'night',snow:.9,show:['drawing'],cam:V(0,2,6.2),tgt:V(0,1.5,-3),floorLego:true,legoPos:[-.1,1,1.2],
      act:t=>{hp(at('bridgeyW',-.9,0,1.5),t,3,.06);at('roger',1.2,0,1.5);actors.sqT.userData.dir=-1;hp(at('sqT',2.5,0,1.9,1.0),t,5,.07,1);hp(at('sqF',-2.5,0,2.3,1.0),t,2.5,.04,.4);const l=lanterns[0];l.position.set(.9,.3,2.4);l.visible=true}},
    dogrun:{set:'square',env:'night',snow:1,mount:'crack',carryLego:true,show:['spiral'],aurora:false,
      path:t=>dashPath(Math.max(0,t-DW)),
      act:t0=>{const t=Math.max(0,t0-DW);
        if(t>=DT1+.5&&!page.in2){page.in2=true;showSet('tower');envSet('tower',true);snowPts.visible=false;if(canvas.animate)canvas.animate([{opacity:0},{opacity:1}],{duration:500})}
        if(t<DT1+.5){const p=DRC.getPointAt(dashU(t));const a=at('dog',p.x,0,p.z,1.1);hp(a,t,12,.16);DR.x=p.x;DR.y=.1;DR.z=p.z;DR.on=t0<DW?0:1;a.material.rotation=Math.sin(t*12)*.06}
        else{const v=dashV(t),tt=t-(DT1+.6+DT2),SA=33*.285,ang=v*SA,y=.25+(ang/.285)*.125,u=OPT.spiral.userData;
          if(tt>0){const d=tt*3.4;if(d>=3.0){actors.dog.userData.show=false;DR.on=0}else{const a=at('dog',u.P.x+u.T.x*d,u.P.y,u.P.z+u.T.z*d,1.1);hp(a,t,12,.05);DR.x=a.position.x;DR.y=u.P.y+.1;DR.z=a.position.z;DR.on=2}}
          else{const a=at('dog',-3+Math.cos(ang)*2.1,y,-1+Math.sin(ang)*2.1,1.1);hp(a,t,12,.04);DR.x=a.position.x;DR.y=y+.1;DR.z=a.position.z;DR.on=2}}},
      every:[[.1,()=>{if(DR.on===1)burst(DR.x,DR.y,DR.z,3,SNOWP,1.4);else if(DR.on===2)burst(DR.x,DR.y,DR.z,2,GOLDS,1)}]],
      once:[[.2,()=>pop('ZOOM!','#fff',[-6,2.6,4],1.8,1.4)],[3,()=>pop('WHOOSH!','#9fd4ff',[2,2.4,3],2,1.5)],[6.2,()=>pop('Faster!','#ffd84a',[3,2.6,-3],1.8,1.3)],
        [10.6,()=>pop('100 steps!','#fff',[-1,3.6,1.6],2,1.3)],[12.6,()=>pop('200 steps!','#fff',[-1,5.4,1.6],2,1.3)],[14.6,()=>pop('332 steps!','#ffd84a',[-1,7.2,1.6],2.4,1.6)]].map(([a,f])=>[a+DW,f])},
    noreach:T({show:['sacks'],once:[[1.2,()=>{ring(.95,4,-4.2,'#ffffff',3,.8);burst(.95,4,-4.2,22,GOLDS,2.4);pop('CLICK!','#fff',[1.4,5.2,-3.6],1.4,1.1)}]],cam:V(.6,3.1,5.6),tgt:V(1.4,3.4,-4),mount:'lego',
      act:t=>{hp(at('bridgeyW',2.3,0,-.3),t,3.2,.5);at('roger',.7,0,.1);at('dog',-.7,0,-.1);at('keith',-2.1,0,.5);at('louiseS',3.0,3.4,-2.6,1,{noSh:true}).position.y+=Math.sin(t*5)*.12}}),
    ladder:T({show:['sacks'],cam:V(5.6,3.4,4.2),tgt:V(2.6,2.8,-3.2),mount:'lego',ladder:true,
      act:t=>{const k=ease(t/3);at('ben',3.1,2.3*k,-2.15-.5*k).material.rotation=Math.sin(t*4)*.05*(1-k);at('roger',3.9,0,-1.9)}}),
    bonk:T({show:['sacks'],cam:V(4.6,4.5,1.6),tgt:V(2.6,4.3,-3.8),mount:'lego',ladder:true,
      act:t=>{const b=at('ben',3.1,2.3,-2.65);b.material.rotation=Math.sin(t*5)*.14*Math.min(1,t/1.5);look('ben',false);at('roger',3.9,0,-1.9)}}),
    midnight:T({show:['sacks'],cam:V(0,3.8,9.5),tgt:V(0,4.2,-3),mount:'lego',ladder:true,spin:1,swing:1,bell:true,bongs:true,confetti:true,
      act:t=>{hp(at('bridgeyW',-1.8,0,.4),t,3,.3);hp(at('roger',.2,0,-.4),t,3,.25,1);hp(at('dog',-3.4,0,.6),t,4,.3);look('ben',true);hp(at('ben',2.2,0,-.6),t,3,.2,.5);
        at('louise',Math.cos(t*.8)*3,6.4+Math.sin(t*2)*.2,-1.5+Math.sin(t*.8)*1.5,1,{noSh:true}).material.rotation=Math.sin(t*6)*.1},
      once:[[.15,()=>pop('BONK!','#ffd84a',[1.6,5.4,-2],2.4,2)]]})
  };
  /* the book pages the tower hall etc. use the same name as the 2D scene */
  Object.values(PG).forEach(p=>{if(p.path){const g=p.path(0);p.cam=g.cam;p.tgt=g.tgt}});
  /* people holding lanterns on Christmas Eve, and a mitre that tumbles in the panic */
  const lanterns=[];for(let k=0;k<6;k++){const g=G();put(g,boxG(.3,.4,.3,new THREE.MeshBasicMaterial({color:'#ffe27a'})),0,0,0);put(g,coneG(.24,.18,L('#2b2233'),4),0,.3,0).rotation.y=Math.PI/4;halo(g,0,0,0,1.6);inkAll(g,.03);g.visible=false;SQ.add(g);lanterns.push(g)}
  function mitreFall(t){if(t>.5){const k=Math.min(1,(t-.5)/.8);at('mitre',2.6-.5*k,2.4*(1-k*k)+.1,1.2,1.3,{noSh:true})}}


  /* ================= chunk 1 effects: hush, heartbeat, bell rings, aurora, sleigh trail, shooting stars ================= */
  const vig=document.createElement('div');vig.className='fxv';const flashEl=document.createElement('div');flashEl.className='fxf';panel.appendChild(vig);panel.appendChild(flashEl);
  const PULSE={crack:1.1,legocog:1.4,dogrun:1.7,noreach:2.1,ladder:2.5,bonk:3};
  let hushV=0,vigV=0,flashV=0,shakeV=0,trailT=0,rings=[],streaks=[];
  const ringGeo=new THREE.RingGeometry(.9,1,56);
  function ring(x,y,z,col='#ffd84a',max=5,life=1){const m=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,side:THREE.DoubleSide,fog:false}));m.position.set(x,y,z);m.renderOrder=9;m.userData={t:0,max,life};scene.add(m);rings.push(m)}
  function bongFx(){if(reduce)return;ring(4.6,6.9,-2.8,'#ffd84a',6,1.1);flashV=.55;shakeV=.7;burst(4.6,6.4,-2.6,16,[new THREE.Color('#fff'),new THREE.Color('#ffd84a')],2.2)}
  const streakTex=ctex(128,16,g=>{const gr=g.createLinearGradient(0,0,128,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.85,'rgba(255,246,200,.9)');gr.addColorStop(1,'#fff');g.fillStyle=gr;g.beginPath();g.moveTo(0,8);g.lineTo(122,4);g.lineTo(128,8);g.lineTo(122,12);g.closePath();g.fill()});
  function streak(){if(reduce)return;const m=new THREE.Sprite(new THREE.SpriteMaterial({map:streakTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
    const fw=new THREE.Vector3();camera.getWorldDirection(fw);const rt=new THREE.Vector3().crossVectors(fw,camera.up).normalize(),up=new THREE.Vector3().crossVectors(rt,fw).normalize();
    const sx=-.3-Math.random()*.2;const p=camera.position.clone().addScaledVector(fw,50).addScaledVector(rt,sx*50*.9).addScaledVector(up,10+Math.random()*4);
    m.position.copy(p);m.scale.set(9,.7,1);m.material.rotation=Math.atan2(-9,38)*-1*-1;m.userData={t:0,v:rt.clone().multiplyScalar(36).addScaledVector(up,-9)};m.renderOrder=8;scene.add(m);streaks.push(m)}
  const auroraU={t:{value:0}};
  const aurora=new THREE.Mesh(new THREE.PlaneGeometry(260,34),new THREE.ShaderMaterial({uniforms:auroraU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vUv;uniform float t;void main(){float b=sin(vUv.x*9.+t*.5+sin(vUv.x*4.+t*.3)*2.)*.5+.5;float c=sin(vUv.x*23.-t*.4)*.5+.5;float a=pow(1.-vUv.y,1.6)*smoothstep(0.,.12,vUv.y)*(.25+.55*b)*(.7+.3*c);vec3 col=mix(vec3(.15,1.,.55),vec3(.6,.3,.95),clamp(vUv.y*1.6+b*.3,0.,1.));gl_FragColor=vec4(col*a*1.5,1.);}'}));
  aurora.position.set(0,26,-70);aurora.visible=false;aurora.renderOrder=-1;scene.add(aurora);
  function fx2(dt){
    /* aurora */
    aurora.visible=!!page.aurora&&page.set==='square';if(aurora.visible){auroraU.t.value=reduce?2:tsec;aurora.position.x=camera.position.x*.9}
    /* hush: colour drains when the clock stops */
    const hT=page.hush&&(reduce||pt>.9)?1:0;hushV+=(hT-hushV)*Math.min(1,dt*(hT?3:2));
    if(Math.abs(hushV)>.005||canvas.style.filter){canvas.style.filter=hushV>.01?'saturate('+(1-.85*hushV).toFixed(3)+') brightness('+(1-.22*hushV).toFixed(3)+')':''}
    /* heartbeat vignette as midnight closes in */
    const hz=PULSE[curKey]||0;const vT=hz?(reduce?.22:.12+.28*Math.pow(.5+.5*Math.sin(tsec*hz*6.283),3)):0;vigV+=(vT-vigV)*Math.min(1,dt*(hz?14:4));vig.style.opacity=vigV>.004?vigV.toFixed(3):0;
    /* bell flash and shake */
    if(flashV>0){flashV=Math.max(0,flashV-dt*1.8);flashEl.style.opacity=flashV.toFixed(3)}
    if(shakeV>0){shakeV=Math.max(0,shakeV-dt*3.2);canvas.style.transform=shakeV>.02?'translate('+((Math.random()-.5)*shakeV*7).toFixed(1)+'px,'+((Math.random()-.5)*shakeV*5).toFixed(1)+'px)':''}
    /* rings */
    for(let k=rings.length-1;k>=0;k--){const m=rings[k],u=m.userData;u.t+=dt;const p=u.t/u.life;if(p>=1){scene.remove(m);m.material.dispose();rings.splice(k,1);continue}m.quaternion.copy(camera.quaternion);const s=.3+u.max*ease(p);m.scale.set(s,s,1);m.material.opacity=.8*(1-p)}
    /* shooting stars */
    for(let k=streaks.length-1;k>=0;k--){const m=streaks[k],u=m.userData;u.t+=dt;if(u.t>1.1){scene.remove(m);m.material.dispose();streaks.splice(k,1);continue}m.position.addScaledVector(u.v,dt);m.material.opacity=Math.min(1,u.t*6)*Math.max(0,1-u.t/1.1)}
    fx3(dt);fx4(dt);
    /* sleigh sparkle trail */
    if(page.trail&&!reduce&&actors.sleigh.visible){trailT-=dt;if(trailT<=0){trailT=.045;const p=actors.sleigh.position;burst(p.x-1.6,p.y-.2,p.z,2,GOLDS,.6);if(Math.random()<.4)burst(p.x-1.2,p.y+.4,p.z,1,[new THREE.Color('#fff')],.4)}}
  }

  /* ================= chunk 2 effects: breath puffs, footprints, chimney smoke ================= */
  const softTex=ctex(64,64,g=>{const gr=g.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(.55,'rgba(255,255,255,.4)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64)});
  const puffs=[];for(let k=0;k<34;k++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex,color:'#ffffff',transparent:true,depthWrite:false,fog:false,opacity:0}));s.visible=false;s.userData={t:9,life:1};scene.add(s);puffs.push(s)}let puffN=0;
  function puff(x,y,z,sz=.5,life=1.1,op=.5,rise=.35){const s=puffs[puffN++%puffs.length],u=s.userData;u.t=0;u.life=life;u.sz=sz;u.op=op;u.rise=rise;u.dx=(Math.random()-.5)*.12;s.position.set(x,y,z);s.visible=true}
  const smoke=[];CHIMS.forEach((g,ci)=>{for(let k=0;k<4;k++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex,color:'#e9edf6',transparent:true,depthWrite:false,fog:true,opacity:0}));s.userData={g,ph:k/4+ci*.19};s.visible=false;scene.add(s);smoke.push(s)}});
  const prints=[],printGeo=new THREE.CircleGeometry(.09,8);let printN=0,lastKey2='';
  for(let k=0;k<70;k++){const m=new THREE.Mesh(printGeo,new THREE.MeshBasicMaterial({color:'#8c9fbd',transparent:true,opacity:0,depthWrite:false}));m.rotation.x=-Math.PI/2;m.visible=false;m.userData={t:99};scene.add(m);prints.push(m)}
  const _v=new THREE.Vector3(),_b=new THREE.Box3();
  function fx3(dt){
    const sq=page.set==='square';
    /* breath: little clouds in the cold */
    if(sq&&!reduce){Object.entries(actors).forEach(([key,a])=>{const u=a.userData;if(!a.visible||u.fly||key==='sleigh'||key==='mitre'||key==='louise'||key==='louiseS')return;
      u.bt=(u.bt==null?Math.random()*1.5:u.bt)-dt*(u.spd>1.5?3.2:1);
      if(u.bt<=0){u.bt=1.5+Math.random()*1.2;_b.setFromObject(a);_b.getCenter(_v);const hy=_b.max.y-(_b.max.y-_b.min.y)*.16;const dx=camera.position.x-_v.x,dz=camera.position.z-_v.z,dl=Math.hypot(dx,dz)||1,wd=(_b.max.x-_b.min.x)*.3;
        puff(_v.x+dx/dl*wd+(u.vx>.3?.2:u.vx<-.3?-.2:0),hy,_v.z+dz/dl*wd,(_b.max.y-_b.min.y)*.16+.12,1.2,.5,.3)}})}
    puffs.forEach(s=>{const u=s.userData;if(!s.visible)return;u.t+=dt;const p=u.t/u.life;if(p>=1||!sq){s.visible=false;return}s.position.y+=dt*u.rise;s.position.x+=dt*u.dx;const sc=u.sz*(.4+.9*p);s.scale.set(sc,sc,1);s.material.opacity=u.op*Math.sin(Math.min(1,p*1.4)*Math.PI*.5)*(1-p)})
    /* chimney smoke */
    smoke.forEach(s=>{const u=s.userData;s.visible=sq;if(!sq)return;const p=((reduce?.4:tsec*.12)+u.ph)%1;u.g.localToWorld(_v.set(.8,4.05,-.4));s.position.set(_v.x+Math.sin(p*5+u.ph*9)*.18+p*.7,_v.y+p*2.4,_v.z);const sc=.35+p*1.1;s.scale.set(sc,sc,1);s.material.opacity=.5*Math.sin(p*Math.PI)*(page.snow?.8:.5)})
    /* footprints in the snow */
    if(curKey!==lastKey2){lastKey2=curKey;prints.forEach(m=>{m.userData.t=99;m.visible=false})}
    if(sq&&page.snow&&!reduce)Object.entries(actors).forEach(([key,a])=>{const u=a.userData;if(!a.visible||u.fly||key==='sleigh'||key==='mitre')return;
      if(u.spd>.8&&a.position.y<.15){const lx=u.lx==null?a.position.x:u.lx,lz=u.lz==null?a.position.z:u.lz,d=Math.hypot(a.position.x-lx,a.position.z-lz),step=key.indexOf('dog')===0?.45:.8;
        if(d>step){const m=prints[printN++%prints.length];const sd=(printN%2?1:-1)*(step*.16);const ang=Math.atan2(a.position.x-lx,a.position.z-lz);const sz=key.indexOf('dog')===0?.7:1.3;
          m.position.set(a.position.x+Math.cos(ang)*sd,.05,a.position.z-Math.sin(ang)*sd);m.rotation.z=ang;m.scale.set(sz,sz*1.5,1);m.userData.t=0;m.visible=true;u.lx=a.position.x;u.lz=a.position.z}}
      else{u.lx=a.position.x;u.lz=a.position.z}});
    prints.forEach(m=>{const u=m.userData;if(u.t>=99)return;u.t+=dt;if(u.t>7||!sq){m.visible=false;u.t=99;return}m.material.opacity=Math.min(.55,u.t*3)*(1-Math.max(0,(u.t-4.5)/2.5))})
  }

  /* ================= chunk 3 effects: tree lights, feast steam, tower light rays, dust, paper sparkles, tilt-shift ================= */
  panel.appendChild(Object.assign(document.createElement('div'),{className:'tilt'}));
  const twk=[];for(let k=0;k<40;k++){const y=1.5+k/40*5.3,r=Math.max(.25,2.15*(1-(y-1.4)/5.9)),a=k*2.4;const m=new THREE.SpriteMaterial({map:glowTex,color:BC[k%5],transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});const s=new THREE.Sprite(m);s.scale.set(.5,.5,1);s.position.set(Math.cos(a)*r,y,Math.sin(a)*r);TREE.add(s);twk.push(m)}
  const steamS=[];for(let k=0;k<7;k++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex,color:'#ffffff',transparent:true,depthWrite:false,fog:false,opacity:0}));s.userData={ph:k/7};s.visible=false;scene.add(s);steamS.push(s)}
  const p13m=new THREE.SpriteMaterial({map:glowTex,color:'#ffb8c8',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});const p13=new THREE.Sprite(p13m);p13.scale.set(1.8,1.8,1);p13.position.set(0,.15,0);OPT.prawn13.add(p13);let p13T=0;
  const beams=[];{const bm=new THREE.MeshBasicMaterial({color:'#b9ccff',transparent:true,opacity:.07,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
    [[-.5,.55],[.1,.4],[.7,.5]].forEach(([dx,w],k)=>{const A=new THREE.Vector3(-4.4+dx,5.7-k*.3,-4.7),B=A.clone().add(new THREE.Vector3(3.4+k*.5,-5.8+k*.3,3.3));const d=A.clone().sub(B),L_=d.length();
      const m=new THREE.Mesh(new THREE.CylinderGeometry(.12,w,L_,14,1,true),bm.clone());m.material.opacity=.075;m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.visible=false;m.renderOrder=3;scene.add(m);beams.push(m)})}
  const DN=46,dPos=new Float32Array(DN*3),dSeed=[];for(let k=0;k<DN;k++){dPos.set([-4.5+Math.random()*9,.5+Math.random()*7,-4.5+Math.random()*7],k*3);dSeed.push(Math.random()*6.28)}
  const dGeo=new THREE.BufferGeometry();dGeo.setAttribute('position',new THREE.BufferAttribute(dPos,3));
  const dust=new THREE.Points(dGeo,new THREE.PointsMaterial({color:'#ffe9a8',size:.16,map:softTex,transparent:true,opacity:.7,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));dust.frustumCulled=false;dust.visible=false;scene.add(dust);
  function fx4(dt){
    const sq=page.set==='square',tw=page.set==='tower';
    /* tree lights chase */
    if(sq&&TREE.parent&&TREE.parent.visible)twk.forEach((m,k)=>{m.opacity=reduce?.7:.25+.75*Math.pow(Math.max(0,Math.sin(tsec*2.6-k*.55)),2)});
    /* sandwich steam + glowing 13th prawn */
    const sv=!!(OPT.sandwich&&OPT.sandwich.visible&&page.set==='hall');
    steamS.forEach(s=>{s.visible=sv;if(!sv)return;const p=((reduce?.3:tsec*.28)+s.userData.ph)%1;s.position.set(Math.sin(p*7+s.userData.ph*12)*.35,2.3+p*1.9,-2.5);const sc=.5+p*1.1;s.scale.set(sc,sc,1);s.material.opacity=.5*Math.sin(p*Math.PI)});
    if(OPT.prawn13&&OPT.prawn13.visible){p13T+=dt;p13m.opacity=.45+.3*Math.sin(tsec*3);if(!reduce&&p13T>.35){p13T=0;const w=new THREE.Vector3();OPT.prawn13.getWorldPosition(w);burst(w.x,w.y+.2,w.z,3,GOLDS,.9)}}
    /* tower light shafts and dust */
    beams.forEach((m,k)=>{m.visible=tw;if(tw)m.material.opacity=(reduce?.12:.1+.04*Math.sin(tsec*.6+k*2))*(1-.8*hushV)});
    dust.visible=tw;if(tw&&!reduce){for(let k=0;k<DN;k++){const s=dSeed[k];dPos[k*3]+=Math.sin(tsec*.3+s)*dt*.12;dPos[k*3+1]+=Math.cos(tsec*.25+s*2)*dt*.1+dt*.04*(1-hushV);if(dPos[k*3+1]>8)dPos[k*3+1]=.4}dGeo.attributes.position.needsUpdate=true}
  }
  const capw=document.querySelector('.capwrap');
  const SPARK=['midnight','sleigh','party','feast','message','end'];
  function paperSparkles(k){if(reduce||!capw||SPARK.indexOf(k)<0)return;for(let n=0;n<16;n++){const s=document.createElement('span');s.className='pspark';s.textContent=n%3?'✦':'✧';s.style.left=(8+Math.random()*84)+'%';s.style.top=(35+Math.random()*55)+'%';s.style.fontSize=(10+Math.random()*14)+'px';s.style.animationDelay=(Math.random()*1.6)+'s';capw.appendChild(s);setTimeout(()=>s.remove(),4600)}}
  /* ================= running a page ================= */
  let lastGc=0,SC=1,page=null,pt=0,camFrom=null,tgtFrom=null,camT=1,spin=0,swingAmp=0,bellAmp=0,bongN=0,fired=new Set(),everyN=[],userCam=false,first=true;
  const EN=['hi','ki','mi','li','wi','glow','stars','sun','moon','fn','ff'],EC=['bg','hs','hg','kc','tint','win'];
  const E={};EN.forEach(k=>E[k]=0);EC.forEach(k=>E[k]=new THREE.Color());
  let envFrom=null,envTo=ENV.tower,envT=1;const cB=new THREE.Color();
  function envApply(k){EN.forEach(n=>E[n]=envFrom[n]+(envTo[n]-envFrom[n])*k);EC.forEach(n=>{cB.set(envTo[n]);E[n].copy(envFrom[n]).lerp(cB,k)})}
  function envSet(name,jump){envFrom={};EN.forEach(k=>envFrom[k]=E[k]);EC.forEach(k=>envFrom[k]=E[k].clone());envTo=ENV[name]||ENV.tower;envT=jump||reduce?1:0;if(envT===1)envApply(1)}
  function showSet(name){Object.entries(SETS).forEach(([k,g])=>g.visible=k===name);const s=SETLIGHT[name];lamp.position.set(s.lamp[0],s.lamp[1],s.lamp[2]);lamp.distance=s.lamp[3];warm.position.set(s.warm[0],s.warm[1],s.warm[2]);warm.distance=s.warm[3];
    key.position.set(name==='hall'?2:4,9,7);SC={square:1.45,hall:1.3,tower:1.12}[name]||1}
  function applyLimits(){const o0=[];for(let k=0;k<=20;k++){const g=page.path&&!reduce?page.path(k*.9):{cam:page.cam,tgt:page.tgt};const d=g.cam.clone().sub(g.tgt),r=d.length();o0.push([Math.atan2(d.x,d.z),Math.acos(Math.max(-1,Math.min(1,d.y/r))),r])}
    const mn=i=>Math.min(...o0.map(a=>a[i])),mx=i=>Math.max(...o0.map(a=>a[i]));
    controls.minAzimuthAngle=mn(0)-.4;controls.maxAzimuthAngle=mx(0)+.4;controls.minPolarAngle=Math.max(.1*Math.PI,mn(1)-.18);controls.maxPolarAngle=Math.min(.8*Math.PI,mx(1)+.18);
    controls.minDistance=mn(2);controls.maxDistance=mx(2)}
  function freeLimits(){controls.minAzimuthAngle=-Infinity;controls.maxAzimuthAngle=Infinity;controls.minPolarAngle=0;controls.maxPolarAngle=Math.PI;controls.minDistance=0;controls.maxDistance=Infinity}
  const chip=document.createElement('div');chip.className='chip';chip.hidden=true;panel.appendChild(chip);
  const dimEl=document.createElement('div');dimEl.className='dimmer';panel.appendChild(dimEl);let said=new Set();const beginBtn=document.createElement('button');beginBtn.type='button';beginBtn.className='begin';beginBtn.textContent='Meet the cast ▶';panel.appendChild(beginBtn);const posterEl=document.createElement('div');posterEl.className='posterend';posterEl.innerHTML='<img alt="Lord Bridgey and the Christmas Clock poster">';panel.appendChild(posterEl);const posterImg=posterEl.firstChild;let _bg=0;const go=e=>{if(e&&e.preventDefault)e.preventDefault();const n=performance.now();if(n-_bg<600)return;_bg=n;cidx=null;posterEl.classList.remove('on');posterImg.classList.remove('ready');cstart=lastT;said=new Set();endShown=false;beginBtn.classList.remove('on');beginBtn.style.visibility='hidden';setTimeout(()=>{beginBtn.style.visibility=''},50)};beginBtn.addEventListener('pointerdown',go);beginBtn.addEventListener('click',go);
  const coverT=document.createElement('div');coverT.className='covertitle';coverT.innerHTML='<small>A Christmas story from Salisbury</small><b>LORD BRIDGEY</b><span>and the Christmas Clock</span>';panel.appendChild(coverT);{const bs=document.createElement('div');bs.className='buildstamp';bs.textContent='Updated '+(window.BUILD_STAMP||'');panel.appendChild(bs)}
  const creditEl=document.createElement('div');creditEl.className='credit';creditEl.innerHTML='<small>You have been watching…</small><b></b>';panel.appendChild(creditEl);
  const spotG=new THREE.Group();spotG.visible=false;scene.add(spotG);
  {const beam=new THREE.Mesh(new THREE.CylinderGeometry(.9,2.1,12,28,1,true),new THREE.MeshBasicMaterial({color:0xfff1c0,transparent:true,opacity:.2,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));beam.position.y=6;spotG.add(beam);
   const pool=new THREE.Mesh(new THREE.CircleGeometry(2.1,32),new THREE.MeshBasicMaterial({color:0xfff1c0,transparent:true,opacity:.34,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));pool.rotation.x=-Math.PI/2;pool.position.y=.03;spotG.add(pool);spotG.userData={beam,pool}}
  const CREDITS=[['bridgey','Lord Bridgey'],['dog','Super Dog'],['roger','Bishop Roger'],['louiseS','Louise the Gull'],['ben','Ben the Roman'],['joanna','Joanna the Bard'],['keithM','Keith the Pheasant'],['puddingZ','Bishop Pudding'],['sqF','Freya the Squirrel'],['sqT','Ted the Squirrel']];
  const credK=k=>k==='dog'||k==='keithM'?1.25:(k==='sqF'||k==='sqT'?1.6:1.1);
  const CR0=1.2,CRD=3.6;
  const HI={bridgey:'Merry Christmas Salisbury!',dog:'Woof woof! Merry Christmas!',roger:'Merry Christmas! Mind the clock!',louiseS:'Squawk! Merry Christmas! Squawk!',ben:'Merry Christmas! Mind your heads!',joanna:'Merry Christmas, and a happy new year!',keithM:'Kok-kok! Merry kok-kok Christmas!',puddingZ:'Zzz… merry… Christmas… zzz…',sqF:'Squeak! Merry Christmas! Paintings for everyone!',sqT:'Squeak! Merry Christmas! Who wants a brick?'};
  function creditAct(t0){lastT=t0;dimEl.style.opacity=(cstart==null?(again?1:0):Math.min(1,(t0-cstart)/2.5)).toFixed(3);
    const showBtn=cstart==null&&t0>3.5&&!posterEl.classList.contains('on')||cstart==null&&again;
    beginBtn.classList.toggle('on',!!showBtn);
    if(cstart==null){beginBtn.textContent=again?'Watch again \u21ba':'Meet the cast \u25b6';spotG.visible=false;creditEl.classList.remove('on');return}
    const tc=t0-cstart,e=p=>p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;let name='',sp=0;
    if(cidx==null){cidx=0;cph='wait';cph0=tc}
    if(cidx<CREDITS.length){const [k,nm]=CREDITS[cidx];let x=-10;
      if(cph==='wait'){if(tc-cph0>=CR0){cph='in';cph0=tc}}
      if(cph==='in'){const u=tc-cph0;x=-10+10*e(Math.min(1,u/1.3));if(u>.9)sp=Math.min(1,(u-.9)/.4);if(u>=1.3){cph='hold';cph0=tc;spoken=false}}
      else if(cph==='hold'){x=0;sp=1;name=nm;const u=tc-cph0;
        if(!spoken){const h=W3.headOf&&W3.headOf(k,k==='sqF'||k==='sqT'?1.2:1.7);if(h&&window.sayAt){spoken=true;sayAt(HI[k],h[0],h[1]);holdMin=Math.max(2.4,.09*HI[k].length+1.4);try{speak(HI[k],1,1,actors[k].userData.ch)}catch(err){}}}
        const talking=window.speechSynthesis&&speechSynthesis.speaking&&u<holdMin+4;
        if(spoken&&u>=holdMin&&!talking){cph='out';cph0=tc}}
      else if(cph==='out'){const u=tc-cph0;x=10*e(Math.min(1,u/1.3));sp=Math.max(0,1-u/.3);if(cidx+1<CREDITS.length){const k2=CREDITS[cidx+1][0],a2=at(k2,-10+10*e(Math.min(1,u/1.3)),0,3,credK(k2));if(k2==='louiseS')a2.position.y=.3;hp(a2,t0,6,.07)}
        if(u>=1.3){cidx++;cph=cidx<CREDITS.length?'hold':'in';cph0=tc;spoken=false;sp=0}}
      if(cph!=='wait'&&cidx<CREDITS.length){const a=at(k,x,0,3,credK(k));if(k==='louiseS')a.position.y=.3;hp(a,t0,cph==='hold'?2.4:6,.07)}
      if(cph==='in'&&sp>0)name=nm}
    else if(!endShown){endShown=true;pop('THE END','#ffd84a',[0,8,-8],5,3);setTimeout(()=>pop('Merry Christmas!','#fff',[0,5.6,-8],4,2),1800);
      setTimeout(()=>{if(curKey!=='end'||!endShown)return;if(!posterImg.getAttribute('src'))posterImg.src='poster.png';posterImg.onload=()=>posterImg.classList.add('ready');if(posterImg.complete&&posterImg.naturalWidth)posterImg.classList.add('ready');posterEl.classList.add('on');creditEl.classList.remove('on')},7500);
      setTimeout(()=>{if(curKey==='end'&&endShown){again=true;cstart=null;lastT=0;cidx=null;beginBtn.classList.add('on')}},12500)}
    spotG.visible=sp>0;if(sp>0){spotG.position.set(0,0,3);spotG.userData.beam.material.opacity=.2*sp;spotG.userData.pool.material.opacity=.34*sp}
    creditEl.classList.toggle('on',!!name);if(name)creditEl.lastChild.textContent=name}
  function setPage(k){
    curKey=k;polishClear();setGrade(k);groundJump=groundJump||false;paperSparkles(k);const nx=PG[k]||PG.cover;const sw=first||nx.set!==page.set;first=false;page=nx;pt=reduce?9:0;fired=new Set();everyN=[];bongN=0;userCam=false;
    Object.values(actors).forEach(a=>{const u=a.userData;a.visible=false;u.show=false;u.was=false;u.k=1;u.n=0;u.roll=0;u.dir=1;if(u.alt&&u.setAlt){u.alt=false;u.setAlt(false)}u.lines=((SAY[k]||{})[GRP[u.key]||u.key])||u.def});
    fx.splice(0).forEach(s=>scene.remove(s));
    showSet(page.set);envSet(page.env,sw);
    Object.entries(OPT).forEach(([n,g])=>g.visible=!!(page.show&&page.show.includes(n)));
    legoBricks.forEach(b=>b.visible=true);SCROLL.scale.y=1;pullL.position.set(0,0,0);pullR.position.set(0,0,0);pullL.rotation.z=pullR.rotation.z=0;pullL.visible=pullR.visible=true;STARG.position.set(6.2,7.5,-1.5);
    snowPts.visible=!!page.snow&&page.set==='square';snowGeo.setDrawRange(0,Math.floor(SN*Math.min(1,page.snow||0)));confetti.visible=!!page.confetti;
    chip.hidden=!CHIPS[k];chip.textContent=CHIPS[k]||'';if(dashFade){dashFade.cancel();dashFade=null}cidx=null;page.in2=false;posterEl.classList.remove('on');posterImg.classList.remove('ready');creditEl.classList.remove('on');spotG.visible=false;dimEl.style.opacity=0;said=new Set();cstart=null;lastT=0;endShown=false;again=false;beginBtn.classList.remove('on');
    camFrom=camera.position.clone();tgtFrom=controls.target.clone();
    spin=page.spin===1||page.spin==='stop'?.5:0;swingAmp=page.swing===1||page.swing==='stop'?.22:0;bellAmp=0;
    if(!window.__lh&&lego.parent&&lego.parent!==scene)window.__lh=lego.parent;if(window.__lh)((page.floorLego||page.carryLego)?scene:window.__lh).add(lego);
    cogC.visible=page.mount==='crack';lego.visible=!!(page.mount==='lego'||page.floorLego||page.carryLego);
    if(page.mount==='lego'){lego.position.set(.95,4,-4.6);lego.rotation.set(0,0,0);lego.scale.setScalar(1)}
    ladder.visible=!!page.ladder;
    if(sw||reduce){camT=1;camera.position.copy(page.cam);controls.target.copy(page.tgt);applyLimits();controls.update();if(sw&&!reduce&&canvas.animate)canvas.animate([{opacity:0},{opacity:1}],{duration:380,easing:'ease-out'})}
    else{camT=0;freeLimits()}
  }
  W3.setPage=setPage;
  W3.headOf=(key,f)=>{const a=actors[key];if(!a||!a.visible)return null;const v=a.position.clone();v.y+=(f||2.0)*a.userData.k*SC;v.project(camera);const r=canvas.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]};
  /* tap a character */
  const ray=new THREE.Raycaster(),ptr=new THREE.Vector2();let down=null;
  canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
  canvas.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;const r=canvas.getBoundingClientRect();
    ptr.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ptr,camera);
    const hits=ray.intersectObjects(Object.values(actors).filter(a=>a.visible&&a.userData.lines.length),true);if(!hits.length)return;
    let a=hits[0].object;while(a&&!a.userData.key)a=a.parent;if(!a)return;const u=a.userData,line=u.lines[0];
    u.hop=0;if(window.sayAt)sayAt(line,e.clientX,e.clientY);try{speak(line,1,1,u.ch)}catch(err){}});
  function size(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setPixelRatio(Math.min(3,Math.sqrt(1.3e7/(w*h))));renderer.setSize(w,h,false);camera.aspect=w/h;{const f0=50*Math.PI/180,asp=w/h;camera.fov=asp<1.54?Math.min(85,2*Math.atan(Math.tan(f0/2)*1.54/asp)*180/Math.PI):50}camera.updateProjectionMatrix()}
  new ResizeObserver(size).observe(canvas);size();
  /* loop */
  const clock=new THREE.Clock();let tsec=0,bornN=0;
  let _lf=performance.now(),_ema=16,_slow=0,_pr=3;
  /* ---- polish: Super Dog's speed streaks, and a colour grade that cools towards midnight ---- */
  const dogStr=[];{const sg=new THREE.BoxGeometry(1,.035,.035);for(let k=0;k<24;k++){const m=new THREE.Mesh(sg,new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,depthWrite:false}));m.visible=false;m.userData.life=0;scene.add(m);dogStr.push(m)}}
  let strI=0,strT=0;function dogStreak(a,u){const m=dogStr[strI++%dogStr.length],sp=Math.hypot(u.vx,u.vz)||1,dx=u.vx/sp,dz=u.vz/sp,back=.7+Math.random()*.6,side=(Math.random()-.5)*.5;
    m.position.set(a.position.x-dx*back-dz*side,a.position.y+.3+Math.random()*.6,a.position.z-dz*back+dx*side);m.rotation.set(0,Math.atan2(-dz,dx),0);m.scale.x=.5+Math.random()*.6;m.userData.life=.35;m.visible=true}
  function polishTick(dt){dogStr.forEach(m=>{if(!m.visible)return;m.userData.life-=dt;m.material.opacity=Math.max(0,m.userData.life/.35*.6);if(m.userData.life<=0)m.visible=false})}
  function polishClear(){dogStr.forEach(m=>{m.visible=false;m.userData.life=0})}
  const grade=document.createElement('div');grade.style.cssText='position:absolute;inset:0;pointer-events:none;mix-blend-mode:soft-light;opacity:0;transition:opacity 1.6s ease,background-color 1.6s ease;border-radius:inherit;z-index:1';canvas.after(grade);
  function setGrade(k){const n=P.findIndex(p=>p.s===k),mid=P.findIndex(p=>p.s==='midnight'),eve=P.findIndex(p=>p.s==='eve');let c='#ffb060',o=0;
    if(k==='cover'||n<0)o=0;else if(n<eve){c='#ffb060';o=.22}else if(n<mid){c='#3a5cff';o=.14+.24*(n-eve)/Math.max(1,mid-1-eve)}else if(k==='night'){c='#4a64ff';o=.2}else{c='#ffc060';o=.26}
    grade.style.backgroundColor=c;grade.style.opacity=reduce?0:o}
  function loop(){requestAnimationFrame(loop);const dt=Math.min(.05,clock.getDelta());if(!W3.on||!page)return;if(!reduce)pt+=dt;tsec+=dt;polishTick(dt);
    if(envT<1){envT=Math.min(1,envT+dt/1.2);envApply(ease(envT))}
    scene.background.copy(E.bg);scene.fog.color.copy(E.bg);scene.fog.near=E.fn;scene.fog.far=E.ff;
    hemi.color.copy(E.hs);hemi.groundColor.copy(E.hg);const sf=curKey==='cover'?.74:1;hemi.intensity=E.hi*sf;key.color.copy(E.kc);key.intensity=E.ki*sf;moonL.intensity=E.mi;lamp.intensity=E.li+(page.set==='tower'?Math.sin(pt*7)*.06:0);warm.intensity=E.wi*sf;
    haloM.opacity=E.glow*.85;starPts.material.opacity=E.stars;starPts.visible=E.stars>.02;sunSp.material.opacity=E.sun;sunSp.visible=E.sun>.02;moonSp.material.opacity=E.moon;moonSp.visible=E.moon>.02;winM.color.copy(E.win);hwinM.color.copy(E.win);HW.forEach((m,k)=>{m.color.copy(E.win);if(E.glow>.3&&!reduce)m.color.multiplyScalar(.84+.16*Math.sin(tsec*(1.3+k*.29)+k*2.1)*Math.sin(tsec*(.7+k*.11)+k)+.04*Math.sin(tsec*9+k*5))});
    /* camera */
    if(!userCam){const g=page.path&&!reduce?page.path(pt):{cam:page.cam,tgt:page.tgt};
      if(camT<1){camT=Math.min(1,camT+dt/1.4);const k=ease(camT);camera.position.lerpVectors(camFrom,g.cam,k);controls.target.lerpVectors(tgtFrom,g.tgt,k);if(camT>=1)applyLimits()}
      else if(page.path&&!reduce){camera.position.copy(g.cam);controls.target.copy(g.tgt)}}
    if(page.set==='square'){const c=CLK[curKey]||[10,10],v=typeof c==='function'?c(pt):c;setClock(v[0],v[1])}
    {const cov=COVER[curKey]!=null?COVER[curKey]:1;gTar.copy(GRASS).lerp(GSNOW,cov);if(curKey==='cover')gTar.multiplyScalar(.86);if(reduce||groundJump){groundM.color.copy(gTar);groundJump=false}else groundM.color.lerp(gTar,Math.min(1,dt*1.2));plaza.visible=cov>=.5;plazaM.color.set('#a9a58c').lerp(new THREE.Color('#cfdcec'),Math.min(1,cov*1.2))}
    if(page.floorLego){const k=ease(pt/1.2);const lp=page.legoPos||[-.5,.9,-.8];lego.position.set(lp[0],lp[1]+Math.sin(pt*2)*.05,lp[2]);lego.scale.setScalar(.2+.6*k);lego.rotation.set(0,Math.sin(pt)*.3,0)}
    if(page.carryLego&&actors.dog.visible){const d=actors.dog.position;lego.scale.setScalar(.36);lego.position.set(d.x,d.y+1.22,d.z);lego.rotation.set(-Math.PI/2,0,pt*4)}
    /* tower machinery */
    if(page.set==='tower'){
      if(page.spin==='stop')spin=Math.max(0,.5*(1-pt/1.3));if(page.swing==='stop')swingAmp=Math.max(0,.22*(1-pt/1.3));
      if(page.spinAt&&pt>page.spinAt)spin=Math.min(.5,spin+dt*.4);if(page.swingAt&&pt>page.swingAt)swingAmp=Math.min(.26,swingAmp+dt*.6);
      if(!reduce){cogA.rotation.z+=spin*dt;cogB.rotation.z-=spin*dt*1.87;cogC.rotation.z-=spin*dt*1.33;if(page.mount==='lego')lego.rotation.z-=spin*dt*1.33;pend.rotation.z=Math.sin(pt*2.4)*swingAmp}
      if(page.bongs){bellAmp=.35;if(!reduce&&pt>.6+bongN*.75&&bongN<12){bongN++;bongFx();pop(bongN===12?'MIDNIGHT!':'BONG!',bongN===12?'#ff7ab0':'#ffd84a',[4.6+(Math.random()-.5)*1.5,5.4+Math.random()*1.4,-2.4],1.4,bongN===12?2.2:1.3)}}
      bell.rotation.z=reduce?0:Math.sin(pt*3.2)*bellAmp;
      flakes.forEach(f=>{if(!reduce)f.position.y-=f.userData.v*dt;if(f.position.y<4.5)f.position.y=6.3});
    }
    if(!reduce){
      if(page.once)page.once.forEach(([at0,f],k)=>{if(pt>=at0&&!fired.has(k)){fired.add(k);f()}});
      if(page.every)page.every.forEach(([per,f],k)=>{const n=Math.floor(pt/per);if(n>(everyN[k]||0)){everyN[k]=n;f(n)}})}
    /* actors */
    Object.values(actors).forEach(a=>a.userData.show=false);lanterns.forEach(l=>l.visible=false);
    if(page.act)page.act(pt);
    Object.values(actors).forEach(a=>{const u=a.userData;
      if(u.show&&!u.was){u.born=reduce?-99:tsec+(bornN++%7)*.07;u.px=a.position.x;u.pz=a.position.z;u.spd=0;u.vx=0}
      u.was=u.show;const age=tsec-u.born;a.visible=u.show&&age>=0;
      if(!a.visible){u.sh.visible=false;return}
      const mv=Math.hypot(a.position.x-u.px,a.position.z-u.pz)/Math.max(dt,.001),vx=(a.position.x-u.px)/Math.max(dt,.001),vz=(a.position.z-u.pz)/Math.max(dt,.001);u.px=a.position.x;u.pz=a.position.z;
      const kk=Math.min(1,dt*8);u.spd+=(Math.min(mv,7)-u.spd)*kk;u.vx+=(Math.max(-9,Math.min(9,vx))-u.vx)*kk;u.vz=(u.vz||0)+(Math.max(-9,Math.min(9,vz))-(u.vz||0))*kk;
      const w=reduce?0:Math.min(1,u.spd/2.2);u.wk+=dt*(5+u.spd*1.8);
      if(!reduce&&u.key==='dog'&&u.spd>2.4){strT+=dt;while(strT>.035){strT-=.035;dogStreak(a,u)}}
      let tgt=0;if(u.prof){if(u.spd>.7&&Math.abs(u.vx)>.3)u.dir=u.vx>0?1:-1;tgt=u.dir>0?-.6:Math.PI+.6}
      else if(!u.noFace){tgt=Math.max(-.9,Math.min(.9,Math.atan2(camera.position.x-a.position.x,camera.position.z-a.position.z)));if(u.spd>.7)tgt+=Math.sign(u.vx)*.6*Math.min(1,u.spd/2.5);}
      if(u.key==='dog'&&u.spd>1.2)tgt=Math.atan2(-u.vz,u.vx);
      const dy_=((tgt-u.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;u.yaw+=dy_*kk;u.yawG.rotation.y=u.yaw;a.rotation.z=u.roll;
      const p=Math.min(1,age/.5),pp=p<1?1+2.7*Math.pow(p-1,3)+1.7*Math.pow(p-1,2):1;
      const sq=reduce?0:Math.sin(pt*3.2+u.ph)*.012+(u.hop!=null?Math.sin(u.hop/.35*Math.PI)*.1:0);const f=u.k*SC*Math.max(.001,pp);a.scale.set(f*(1-sq*.6),f*(1+sq),f*(1-sq*.6));
      if(u.hop!=null){u.hop+=dt;if(u.hop<.35)a.position.y+=Math.sin(u.hop/.35*Math.PI)*.35;else u.hop=null}
      u.rig.anim({t:reduce?0:tsec,w,wk:u.wk,ph:u.ph,s:Math.sin(u.wk)*w*.7,fly:u.fly});
      u.sh.visible=!u.noSh&&page.set!=='none'&&(u.shr!==0);u.sh.renderOrder=1;u.sh.position.set(a.position.x,u.gy+.05,a.position.z);u.sh.scale.setScalar(u.k*SC*Math.max(.001,pp))});
    /* particles and words */
    for(let k=fx.length-1;k>=0;k--){const s=fx[k],u=s.userData;u.t+=dt;const p=Math.min(1,u.t/.25),sc=u.size*(p<1?.3+.7*p:1);s.scale.set(sc*3.2,sc,1);s.position.y+=dt*.25;s.material.opacity=u.t>u.life-.4?Math.max(0,(u.life-u.t)/.4):1;if(u.t>u.life){scene.remove(s);fx.splice(k,1)}}
    fx2(dt);
    if(snowPts.visible&&!reduce){for(let k=0;k<SN;k++){snowPos[k*3+1]-=dt*(1.1+(k%5)*.18);snowPos[k*3]+=Math.sin(tsec*.7+snowSeed[k])*dt*.35;if(snowPos[k*3+1]<0)snowPos[k*3+1]=14}snowGeo.attributes.position.needsUpdate=true}
    if(confetti.visible&&!reduce){for(let k=0;k<CF;k++){cfPos[k*3+1]-=dt*cfV[k];cfPos[k*3]+=Math.sin(tsec*1.3+k)*dt*.3;if(cfPos[k*3+1]<0)cfPos[k*3+1]=9}cfGeo.attributes.position.needsUpdate=true}
    for(let k=0;k<BN;k++){if(bLife[k]>0){bLife[k]-=dt;bVel[k*3+1]-=6*dt;bPos[k*3]+=bVel[k*3]*dt;bPos[k*3+1]+=bVel[k*3+1]*dt;bPos[k*3+2]+=bVel[k*3+2]*dt;if(bLife[k]<=0)bPos[k*3+1]=-100}}bGeo.attributes.position.needsUpdate=true;bGeo.attributes.color.needsUpdate=true;
    if(page.set==='square'){bulbs.forEach((b,k)=>{const s=OPT.strings.visible?Math.min(1,Math.max(0,pt*5-k*.12)):1;b.scale.setScalar(reduce?1:s)})}
    if(OPT.cauldron.visible)steam.forEach(s=>{const p=((reduce?.5:pt*.35)+s.userData.ph)%1;s.position.set(Math.sin(p*6+s.userData.ph*9)*.25,1.4+p*2.2,0);s.scale.setScalar(.5+p*1.4);s.material.opacity=.55*(1-p)});
    fxUpdate(reduce?0:dt,tsec);
    controls.update();if(camera.position.y<.45){camera.position.y=.45;controls.update()}renderer.render(scene,camera)}
  controls.addEventListener('start',()=>{if(!userCam&&page.path&&!reduce){const d=camera.position.clone().sub(controls.target),r=d.length(),az=Math.atan2(d.x,d.z),po=Math.acos(Math.max(-1,Math.min(1,d.y/r)));controls.minAzimuthAngle=az-.4;controls.maxAzimuthAngle=az+.4;controls.minPolarAngle=Math.max(.1*Math.PI,po-.18);controls.maxPolarAngle=Math.min(.8*Math.PI,po+.18);controls.minDistance=r;controls.maxDistance=r}W3.dragging=true;userCam=true;camT=1});controls.addEventListener('end',()=>{W3.dragging=false});
  W3.on=true;loop();return true}

function sayAt(text,cx,cy){const r=panel.getBoundingClientRect();const old=panel.querySelector('.say');if(old)old.remove();
  const el=document.createElement('div');el.className='say';el.textContent=text;panel.appendChild(el);const w=el.offsetWidth;
  el.style.left=Math.max(w/2+8,Math.min(r.width-w/2-8,cx-r.left))+'px';el.style.top=Math.max(el.offsetHeight+10,cy-r.top)+'px';
  setTimeout(()=>el.remove(),2200)}
let setDelay=0;
(function(){const w=document.querySelector('.capwrap'),c=document.getElementById('cap');if(!w||!c)return;
  const b=document.createElement('button');b.type='button';b.className='morehint';b.textContent='More ↓';b.setAttribute('aria-label','Scroll down for more of the story');w.appendChild(b);
  const upd=()=>{const o=c.scrollHeight>c.clientHeight+6&&c.scrollTop+c.clientHeight<c.scrollHeight-8;w.classList.toggle('more',o)};
  b.addEventListener('click',()=>c.scrollBy({top:c.clientHeight*.8,behavior:'smooth'}));
  c.addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);
  new MutationObserver(()=>{c.scrollTop=0;setTimeout(upd,60);setTimeout(upd,1100)}).observe(c,{childList:true,subtree:true});
  if(window.ResizeObserver)new ResizeObserver(upd).observe(c);setTimeout(upd,300)})();
