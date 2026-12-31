/* The 3D view: the solar system, and the sky dome above the house.
   Loads its drawing library the first time it is opened, then keeps it for offline use. */
window.Sky3D=(()=>{
const A=Astronomy,R=Math.PI/180,DAY=864e5,$=i=>document.getElementById('k-'+i),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const B=[['Moon','#cfcac0',.32,1737,8,-1],['Mercury','#a89a8c',.45,2440,5,-4],['Venus','#f0dcae',.72,6052,7,-3],['Mars','#d9764a',.55,3396,15,-6],['Jupiter','#dcb990',2,71492,12,-6],['Saturn','#e6cf98',1.6,60268,12,-6],['Uranus','#a4dfe2',1.1,25559,20,-12],['Neptune','#5f86e8',1.1,24764,20,-12]].map(([n,c,r,km,min,sun])=>({n,c,r,km,min,sun}));
const by=Object.fromEntries(B.map(b=>[b.n,b]));
const STARS=[['Sirius',6.752,-16.72],['Betelgeuse',5.919,7.41],['Rigel',5.242,-8.2],['Aldebaran',4.599,16.51],['Capella',5.278,46],['Procyon',7.655,5.22],['Pollux',7.755,28.03],['Castor',7.577,31.89],['Regulus',10.139,11.97],['Spica',13.42,-11.16],['Arcturus',14.261,19.18],['Vega',18.616,38.78],['Deneb',20.69,45.28],['Altair',19.846,8.87],['Antares',16.49,-26.43],['Fomalhaut',22.961,-29.62],['Polaris',2.53,89.26],['Canopus',6.399,-52.7]];
const tf=d=>d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}),md=d=>d.toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'});
const DIR=['north','northeast','east','southeast','south','southwest','west','northwest'],dir=a=>DIR[Math.round(a/45)%8];
let obs,night,t=new Date,info={},mode='space',sel='Saturn',pick2=null,list=[],trees=0,onTele,kit3,gen=0;
const hor=(b,d)=>{const e=A.Equator(b,d,obs,true,true);return A.Horizon(d,obs,e.ra,e.dec,'normal')};
document.body.insertAdjacentHTML('beforeend',`<dialog id="k-dlg" aria-label="3D view"><section id="k-stage"><video id="k-video" playsinline muted autoplay hidden></video><div id="k-head"><button type="button" id="k-back">‹ Back</button><div><button type="button" id="k-mSpace" aria-pressed="true">Solar system</button><button type="button" id="k-mSky" aria-pressed="false">My sky</button></div></div><p id="k-msg" role="status"></p><div id="k-labels"></div><div id="k-ring" hidden></div><div id="k-arrow" hidden><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 24h28M25 12l12 12-12 12" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></div><p id="k-guide" role="status" hidden></p><div id="k-zoom"><button type="button" id="k-zin" aria-label="Zoom in">+</button><button type="button" id="k-zout" aria-label="Zoom out">−</button></div></section>
<section id="k-foot"><p id="k-cap"></p><button type="button" id="k-cam">Point my phone at the sky</button><div id="k-info"><div><b id="k-name"></b><span id="k-pos"></span><span id="k-num" hidden></span></div><button type="button" id="k-tele">In my telescope</button></div>
<div id="k-slide"><div><span id="k-t0"></span><b id="k-tn"></b><span id="k-t1"></span></div><input type="range" id="k-hour" min="0" max="1000" aria-label="Time of night"></div><label id="k-mix" hidden><span>Camera</span><input type="range" id="k-op" min="0" max="100" value="50" aria-label="Mix of camera and 3D sky"><span>3D sky</span></label><button type="button" id="k-play" aria-pressed="false">Play orbits</button></section></dialog>`);
const dlg=$('dlg'),stage=$('stage');
/* the drawing library, checked against known fingerprints */
const lib=(src,integrity)=>new Promise((ok,no)=>{const s=document.createElement('script');Object.assign(s,{src,integrity,crossOrigin:'anonymous',onload:ok,onerror:()=>{s.remove();no()}});document.head.append(s)});
let libs;const load=()=>libs??=(async()=>{const u='https://cdn.jsdelivr.net/npm/three@0.128.0/';if(!window.THREE)await lib(u+'build/three.min.js','sha384-CI3ELBVUz9XQO+97x6nwMDPosPR5XvsxW2ua7N1Xeygeh1IxtgqtCkGfQY9WWdHu');if(!THREE.OrbitControls)await lib(u+'examples/js/controls/OrbitControls.js','sha384-wagZhIFgY4hD+7awjQjR4e2E294y6J2HSnd8eTNc15ZubTeQeVRZwhQJ+W6hnBsf')})().catch(e=>{libs=null;throw e});
function make(){
const gl=new THREE.WebGLRenderer({antialias:true,alpha:true});gl.setPixelRatio(Math.min(2,devicePixelRatio));stage.prepend(gl.domElement);
/* surface colours, shared by the 3D model and the eyepiece */
const hs=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
const vn=(x,y,z)=>{const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z),f=q=>q*q*(3-2*q),u=f(x-a),v=f(y-b),w=f(z-c),m=(p,q,k)=>p+(q-p)*k,g=k=>m(m(hs(a,b,k),hs(a+1,b,k),u),m(hs(a,b+1,k),hs(a+1,b+1,k),u),v);return m(g(c),g(c+1),w)};
const fb=(x,y,z)=>vn(x,y,z)*.55+vn(x*2.1,y*2.1,z*2.1)*.3+vn(x*4.3,y*4.3,z*4.3)*.15;
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*Math.max(0,Math.min(1,k))),sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const MARE=[[-57,18,24],[-16,33,17],[17,28,11],[31,8,13],[51,-8,11],[34,-15,8],[59,17,7],[-39,-24,9],[-17,-21,11],[-23,-10,9]],JB=[[90,'9a8a7a'],[50,'b9a48c'],[32,'d9c6a6'],[24,'c39a72'],[19,'9c5f3e'],[9,'a8683f'],[6,'efe2c4'],[-6,'f0e4c8'],[-9,'a3613c'],[-19,'955637'],[-23,'e2d0b0'],[-34,'cdb491'],[-50,'a8927a'],[-90,'87796c']],SB=[[90,'9f9468'],[60,'c4ac74'],[35,'ddc48c'],[18,'c9a56c'],[8,'f0dcaa'],[-8,'f0dcaa'],[-18,'cda970'],[-40,'dcc38c'],[-90,'a7946a']];
const hx=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));[JB,SB].forEach(a=>a.forEach(q=>q[1]=hx(q[1])));
const band=(T,l)=>{for(let i=0;i<T.length-1;i++)if(l>=T[i+1][0])return mix(T[i+1][1],T[i][1],(l-T[i+1][0])/(T[i][0]-T[i+1][0]));return T[T.length-1][1]};
const away=(l,p,L,P)=>Math.acos(Math.min(1,Math.sin(p*R)*Math.sin(P*R)+Math.cos(p*R)*Math.cos(P*R)*Math.cos((l-L)*R)))/R;
function tex(n,lon,lat){const c=Math.cos(lat*R),x=c*Math.cos(lon*R),y=c*Math.sin(lon*R),z=Math.sin(lat*R),f=fb(x*3+9,y*3+9,z*3+9);
 if(n==='Moon'){let k=0;for(const m of MARE)k=Math.max(k,1-sm(m[2]*.75,m[2]*1.15,away(lon,lat,m[0],m[1])+f*8-4));let q=mix([214,209,199],[112,110,110],k*.9);const ty=away(lon,lat,-11,-43);q=mix(q,[245,242,234],(1-sm(1.5,5,ty))*.9+(1-sm(5,38,ty))*.22);const g=fb(x*14+9,y*14+9,z*14+9);return q.map(v=>v*(.78+g*.45))}
 if(n==='Mercury')return mix([98,90,84],[186,172,156],fb(x*7+9,y*7+9,z*7+9)*1.5-.25);
 if(n==='Venus')return mix([236,214,164],[255,246,222],vn(x*2+9,y*2+9,z*6+9+Math.abs(z)*2));
 if(n==='Mars'){let q=mix([176,86,50],[230,146,92],f*1.5-.2);const d=Math.max(1-sm(6,16,away(lon,lat,70,6)),1-sm(8,20,away(lon,lat*1.7,20,-22)),1-sm(8,22,away(lon,lat*1.7,-155,-38)),(1-sm(10,24,away(lon,lat*1.4,-30,58)))*.7);q=mix(q,[82,58,50],d*(.55+f*.5));return mix(q,[250,246,240],Math.max(sm(76,82,lat+f*5),sm(80,85,-lat+f*5)))}
 if(n==='Jupiter'){const w=(vn(x*5+9,y*5+9,z*16+9)-.5)*4+(vn(x*17+9,y*17+9,z*34+9)-.5)*3.4;let q=band(JB,lat+w);const fz=vn(x*22+4,y*22+4,z*48+4);q=q.map(v=>v*(.9+.2*fz));if(Math.abs(lat-7)<4)q=mix(q,[112,106,116],sm(.62,.8,vn(x*9+2,y*9+2,z*5+2))*.6);const u=((lon+40+540)%360-180)/11,v=(lat+22)/6,s=u*u+v*v;if(s<1.5)q=mix([200,92,58],s<1?[214,120,84]:[238,224,198],s<1?s:1);return q}
 if(n==='Saturn')return band(SB,lat);
 if(n==='Uranus')return mix([150,214,220],[190,236,236],Math.abs(z));
 if(n==='Neptune')return mix([70,108,214],[118,156,240],vn(x*2+9,y*2+9,z*7+9));
 if(n==='Pluto')return mix([120,92,74],[232,212,186],f*1.7-.3);
 if(n==='Earth'){const g=fb(x*2.2+4,y*2.2+7,z*2.2+3);let q=g>.53?mix([92,122,66],[176,152,100],(g-.53)*7):mix([18,58,112],[36,96,150],g*1.6);q=mix(q,[244,248,250],sm(66,74,Math.abs(lat)+f*8));return mix(q,[250,250,250],sm(.55,.72,fb(x*4+31,y*4+31,z*7+31)))}
 return[255,220,150]}

const scene=new THREE.Scene,cam=new THREE.PerspectiveCamera(45,1,.1,2000),ctl=new THREE.OrbitControls(cam,gl.domElement);
Object.assign(ctl,{enablePan:false,enableDamping:!still,enableZoom:false});
gl.domElement.addEventListener('pointerdown',()=>ctl.enableZoom=true,true);stage.addEventListener('pointerleave',()=>ctl.enableZoom=false);
const space=new THREE.Group,sky=new THREE.Group;scene.add(space,sky);
{const p=[];for(let i=0;i<1600;i++){const u=hs(i,1,2)*2-1,a=hs(i,3,4)*6.283,s=Math.sqrt(1-u*u);p.push(700*s*Math.cos(a),700*u,700*s*Math.sin(a))}
const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));space.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xb9b4ac,size:1.5,sizeAttenuation:false,transparent:true,opacity:.6})))}
const ball=(n,r,w)=>{const c=document.createElement('canvas');c.width=w;c.height=w/2;const x=c.getContext('2d'),im=x.createImageData(w,w/2);for(let j=0;j<w/2;j++)for(let i=0;i<w;i++){const q=tex(n,i/w*360-180,90-(j+.5)/w*360),k=(j*w+i)*4;im.data[k]=q[0];im.data[k+1]=q[1];im.data[k+2]=q[2];im.data[k+3]=255}x.putImageData(im,0,0);
 const m=new THREE.Mesh(new THREE.SphereGeometry(r,40,24),new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(c)}));m.userData.n=n;return m};
space.add(new THREE.PointLight(0xffffff,1.25),new THREE.AmbientLight(0xffffff,.55));
const glow=(col,s)=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,col);g.addColorStop(.25,col+'99');g.addColorStop(1,col+'00');x.fillStyle=g;x.fillRect(0,0,128,128);const p=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));p.scale.set(s,s,1);return p};
space.add(new THREE.Mesh(new THREE.SphereGeometry(2.3,40,24),new THREE.MeshBasicMaterial({color:0xfff0c4})),glow('#ffcf7a',8));
const ob=23.4393*R,ecl=v=>new THREE.Vector3(v.x,v.z*Math.cos(ob)-v.y*Math.sin(ob),-(v.y*Math.cos(ob)+v.z*Math.sin(ob)));
const squeeze=v=>{const p=ecl(v),r=p.length();return p.multiplyScalar(10*Math.sqrt(r)/r)};
const line=(pts,col,o,dash)=>{const g=new THREE.BufferGeometry().setFromPoints(pts),l=new THREE.Line(g,dash?new THREE.LineDashedMaterial({color:col,transparent:true,opacity:o,dashSize:.8,gapSize:.6}):new THREE.LineBasicMaterial({color:col,transparent:true,opacity:o}));if(dash)l.computeLineDistances();return l};
const mesh={},sight={},dots={},lab={};
const earth=ball('Earth',.78,256);space.add(earth);
B.forEach(b=>{const m=mesh[b.n]=ball(b.n,b.r,256);space.add(m);
 if(b.n==='Saturn'){const g=new THREE.RingGeometry(b.r*1.24,b.r*2.27,96,1),c=document.createElement('canvas');c.width=128;c.height=1;const x=c.getContext('2d');for(let i=0;i<128;i++){const q=ringC(1.24+i/127*1.03);x.fillStyle=q?`rgba(${q[0]},${q[1]},${q[2]},${q[3]})`:'rgba(0,0,0,0)';x.fillRect(i,0,1,1)}
  const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(Math.hypot(p.getX(i),p.getY(i))/b.r-1.24)/1.03,.5);const ring=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),side:THREE.DoubleSide,transparent:true}));ring.rotation.x=Math.PI/2;m.add(ring)}
 if(b.n!=='Moon'){const P=A.PlanetOrbitalPeriod(b.n),q=[];for(let i=0;i<=120;i++)q.push(squeeze(A.HelioVector(b.n,new Date(Date.now()+i/120*P*DAY))));space.add(line(q,b.c,.42))}
 const s=sight[b.n]=line([new THREE.Vector3,new THREE.Vector3(1,0,0)],0xffffff,.8,b.n!=='Moon');s.frustumCulled=false;space.add(s);
 const d=dots[b.n]=new THREE.Group;d.add(new THREE.Mesh(new THREE.SphereGeometry(b.n==='Moon'?1.3:.65+b.r*.22,24,16),new THREE.MeshBasicMaterial({color:b.c})),glow(b.c,5));sky.add(d);d.children[0].userData.n=b.n;
 const e=lab[b.n]=document.createElement('button');e.type='button';e.textContent=b.n;e.onclick=()=>pick(b.n);$('labels').append(e)});
{const q=[];for(let i=0;i<=120;i++)q.push(squeeze(A.HelioVector('Earth',new Date(Date.now()+i/120*365.26*DAY))));space.add(line(q,'#7fb2e8',.6))}
function ringC(r){return r<1.24||r>2.27?0:r<1.53?[132,118,92,.45]:r<1.95?[236,216,168,.96]:r<2.03?0:[196,178,138,.85]}
const tag=s=>{const e=document.createElement('span');e.textContent=s;$('labels').append(e);return e};
const extra=[['Sun',new THREE.Vector3,'space'],['Earth (you)',earth.position,'space']].map(([n,p,m])=>({e:tag(n),p,m}));
/* sky dome: 1 unit up, x east, z south */
const D=30,az=(h,a,r=D)=>new THREE.Vector3(r*Math.cos(h*R)*Math.sin(a*R),r*Math.sin(h*R),-r*Math.cos(h*R)*Math.cos(a*R));
{const g=new THREE.Mesh(new THREE.CircleGeometry(D,96),new THREE.MeshBasicMaterial({color:0x17201b,side:THREE.DoubleSide}));g.rotation.x=-Math.PI/2;g.position.y=-.05;g.name='ground';sky.add(g);
for(const h of[0,30,60]){const p=[];for(let a=0;a<=360;a+=4)p.push(az(h,a));sky.add(line(p,'#8d8a99',h?.28:.8))}
for(let a=0;a<180;a+=45){const p=[];for(let h=0;h<=180;h+=4)p.push(az(h,a));sky.add(line(p,'#8d8a99',.2))}
['North','East','South','West'].forEach((n,i)=>extra.push({e:tag(n),p:az(0,i*90,D*1.07),m:'sky'}))}
/* the two telescopes: fork mount on a tripod, tube on an altitude pivot. Built along +z so it can be aimed. */
sky.add(new THREE.AmbientLight(0xffffff,.62));{const a=new THREE.DirectionalLight(0xfff4e2,.95),b=new THREE.DirectionalLight(0x9db8ff,.45);a.position.set(20,40,30);b.position.set(-30,15,-25);sky.add(a,b)}
function scopeModel(o){const G=new THREE.Group,yaw=new THREE.Group,ota=new THREE.Group,M=(c,r=.5,m=.15)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m}),blk=M(0x2a2b31,.6),arm=M(o.arm,.55),paint=M(o.paint,.32,.25),steel=M(0xc3c6cc,.35,.45),glass=M(0x14263a,.08,.6);
 const add=(p,g,m,x=0,y=0,z=0)=>{const q=new THREE.Mesh(g,m);q.position.set(x,y,z);p.add(q);return q},cyl=(p,r1,r2,h,m,x,y,z)=>add(p,new THREE.CylinderGeometry(r1,r2,h,40),m,x,y,z),bar=(p,r1,r2,h,m,x,y,z)=>{const q=cyl(p,r1,r2,h,m,x,y,z);q.rotation.x=Math.PI/2;return q},box=(p,w,h,d,m,x,y,z)=>add(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);
 const rod=(a,b,r1,r2,m)=>{const d=b.clone().sub(a),q=cyl(G,r1,r2,d.length(),m,0,0,0);q.position.copy(a).add(b).multiplyScalar(.5);q.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),d.normalize())},v=(x,y,z)=>new THREE.Vector3(x,y,z);
 /* tripod with a spreader */
 const H=4.2;for(let i=0;i<3;i++){const a=i*2.0944+.5,c=Math.cos(a),s=Math.sin(a),at=f=>v(c*(.75+2.15*f),H-H*f,s*(.75+2.15*f));rod(at(0),at(.58),.21,.21,steel);rod(at(.5),at(1),.14,.14,steel);rod(at(.55),at(.62),.27,.27,blk);rod(at(.97),at(1),.2,.24,blk);rod(v(0,H*.52,0),at(.5),.07,.07,steel)}cyl(G,.3,.3,.22,blk,0,H*.52,0);cyl(G,.07,.07,H*.5,steel,0,H*.75,0);cyl(G,1.1,.95,.5,blk,0,H+.05,0);
 /* drive base and fork */
 yaw.position.y=H+.3;G.add(yaw);cyl(yaw,1.45,1.55,.8,arm,0,.4,0);cyl(yaw,1.57,1.57,.1,steel,0,.12,0);box(yaw,1.3,.42,.12,blk,0,.42,-1.5);const w=o.r+.42,P=o.pivot;box(yaw,w*2+.5,.5,1.7,arm,0,1,0);
 const sh=new THREE.Shape;sh.moveTo(-.95,.8);sh.lineTo(.95,.8);sh.lineTo(.62,P-.1);sh.absarc(0,P,.63,0,Math.PI);sh.lineTo(-.95,.8);const ex=new THREE.ExtrudeGeometry(sh,{depth:.44,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:2,curveSegments:16});
 for(const k of[-1,1]){const q=add(yaw,ex,arm,k*w-.22,0,0);q.rotation.y=Math.PI/2;q.position.z=0;const n=cyl(yaw,.4,.4,.2,k>0?steel:blk,k*(w+.34),P,0);n.rotation.z=Math.PI/2}
 /* tube */
 ota.position.y=P;yaw.add(ota);const r=o.r,a=o.back,b=o.front,L=b-a;bar(ota,r,r,L,paint,0,0,(a+b)/2);bar(ota,r+.09,r+.09,.42,blk,0,0,b);bar(ota,r-.08,r-.08,.02,glass,0,0,b+.215);bar(ota,r*.33,r*.36,.16,blk,0,0,b+.28);bar(ota,r+.08,r+.08,.36,blk,0,0,a);bar(ota,r*.98,r*.6,.36,blk,0,0,a-.34);for(const k of[-1,1])box(ota,.3,.9,.9,blk,k*(r+.1),0,0);
 if(o.big){bar(ota,.3,.3,.5,steel,0,0,a-.72);box(ota,.52,.52,.52,blk,0,0,a-1.15);cyl(ota,.21,.21,.5,steel,0,.45,a-1.15);cyl(ota,.29,.24,.55,blk,0,.92,a-1.15);bar(ota,.13,.13,.35,steel,.62,-.35,a-.62);
  bar(ota,.24,.24,2.3,blk,.35,r+.5,a+1.1);bar(ota,.33,.27,.6,blk,.35,r+.5,a+2.4);bar(ota,.3,.3,.02,glass,.35,r+.5,a+2.71);bar(ota,.16,.2,.4,blk,.35,r+.5,a-.2);for(const z of[.55,1.75])box(ota,.16,.5,.18,steel,.35,r+.16,a+z)}
 else{cyl(ota,.24,.24,.5,steel,0,r+.2,a+.1);cyl(ota,.34,.28,.7,blk,0,r+.75,a+.1);bar(ota,.13,.13,.4,steel,.55,-.3,a-.55);bar(ota,.16,.16,1.7,blk,.62,r+.3,a+.9);bar(ota,.22,.2,.4,blk,.62,r+.3,a+1.8);for(const z of[.5,1.3])box(ota,.12,.4,.14,blk,.62,r+.05,a+z)}
 G.scale.setScalar(o.size);G.userData={yaw,ota,eye:(H+.3+P)*o.size,tip:(b+.3)*o.size};sky.add(G);return G}
const rigs=[scopeModel({big:1,r:1.38,back:-1.9,front:2.9,pivot:4.5,paint:0x2f5fa8,arm:0x3a3c44,size:1.15}),scopeModel({r:.98,back:-1.75,front:2.75,pivot:3.7,paint:0x4b3fa0,arm:0x26272d,size:.8})];
/* things on the viewer's side of the dome would block the view, so only the far side shows */
let tgtAz=180,arOn=false;const inWay=p=>p.x*cam.position.x+p.z*cam.position.z>.16*D*Math.hypot(cam.position.x,cam.position.z);
function cull(){if(mode!=='sky')return;B.forEach(b=>dots[b.n].visible=b.alt>0&&(b.n===sel&&!pick2||!inWay(dots[b.n].position)));for(const x of extra)if(x.s){x.near=inWay(x.p)&&!(x.o&&pick2&&x.o.n===pick2.n);x.s.visible=!!x.hide&&!x.near}else if(x.hour)x.near=inWay(x.p)}
const stars=STARS.map(([n,ra,de])=>{const s=glow('#f3efe6',1.5);sky.add(s);const x={e:tag(n),p:s.position,m:'sky',s,ra,de};extra.push(x);return x});
const track=new THREE.Group;track.mat=new THREE.MeshBasicMaterial({color:0xff6250});sky.add(track);
const aim=line([new THREE.Vector3,new THREE.Vector3],0xff6250,.9);aim.frustumCulled=false;sky.add(aim);
const beads=new THREE.Points(new THREE.BufferGeometry,new THREE.PointsMaterial({color:0xffd9d2,size:7,sizeAttenuation:false}));beads.frustumCulled=false;sky.add(beads);const fig=new THREE.LineSegments(new THREE.BufferGeometry,new THREE.LineBasicMaterial({color:0x93e6d6,transparent:true,opacity:.75}));fig.frustumCulled=false;sky.add(fig);
const cone=new THREE.Mesh(new THREE.ConeGeometry(.75,2.2,20),new THREE.MeshBasicMaterial({color:0xff6250}));sky.add(cone);
const halo=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.strokeStyle='#ff6250';x.lineWidth=9;x.beginPath();x.arc(64,64,54,0,7);x.stroke();const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(4.6,4.6,1);sky.add(s);return s})();
const hours=[...Array(12)].map(()=>{const x={e:tag(''),p:new THREE.Vector3,m:'sky',hide:false,hour:1};x.e.style.color='#ffb3a8';extra.push(x);return x});
const setPts=(l,p)=>{l.geometry.dispose();l.geometry=new THREE.BufferGeometry().setFromPoints(p);if(l.material.isLineDashedMaterial)l.computeLineDistances()};
function place(){ /* positions at time t */
 const E=A.HelioVector('Earth',t);earth.position.copy(squeeze(E));
 const orient=(m,n)=>{const x=A.RotationAxis(n,t);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),ecl(x.north).normalize());m.rotateY(x.spin%360*R)};orient(earth,'Earth');
 B.forEach(b=>{const m=mesh[b.n];if(b.n==='Moon')m.position.copy(ecl(A.GeoVector('Moon',t,true)).normalize().multiplyScalar(1.9).add(earth.position));else m.position.copy(squeeze(A.HelioVector(b.n,t)));orient(m,b.n);
  const k=info[b.n]?.k||'no',s=sight[b.n],on=b.n===sel;setPts(s,[earth.position.clone(),m.position.clone()]);s.material.color.set(on?0xff6250:k==='good'?0x93e6d6:0xc9b3f2);s.material.opacity=on?1:.6;s.visible=on||k!=='no'})}
function placeSky(){B.forEach(b=>{const h=hor(b.n,t);dots[b.n].position.copy(az(h.altitude,h.azimuth));dots[b.n].visible=h.altitude>0&&info[b.n].k!=='no';b.alt=dots[b.n].visible?h.altitude:-1;b.real=h.altitude;b.az=h.azimuth});
 stars.forEach(s=>{const h=A.Horizon(t,obs,s.ra,s.de,'normal');s.s.position.copy(az(h.altitude,h.azimuth));s.s.visible=h.altitude>0;s.hide=h.altitude>0&&!s.dup});
 placeDeep();const T2=pick2,ho=d=>!T2?hor(sel,d):T2.ds?A.Horizon(d,obs,T2.ds.ra,T2.ds.de,'normal'):T2.al==null?{altitude:-1,azimuth:0}:{altitude:T2.al,azimuth:T2.az};const p=[];const seg=[],HR=36e5,at=d=>{const h=ho(new Date(d));return h.altitude>0?az(h.altitude,h.azimuth):null};let was=null;for(let i=0;i<=96;i++){const v=at(+night.a+(night.z-night.a)*i/96);if(v&&was)seg.push(was,v);if(v)p.push(v);was=v}const key=chosen.o.n+night.a+night.z;if(key!==track.key){track.key=key;track.children.slice().forEach(c=>{c.geometry.dispose();track.remove(c)});let run=[];const end=()=>{if(run.length>2)track.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(run),run.length*2,.17,6),track.mat));run=[]};for(let i=0;i<seg.length;i+=2){if(run.length&&run[run.length-1]!==seg[i])end();if(!run.length)run.push(seg[i]);run.push(seg[i+1])}end()}
 /* a bead on every hour, a label on every second or third */
 const bd=[],step=p.length/96*(night.z-night.a)/HR>13?3:2;let hi=0;const h0=new Date(night.a);h0.setMinutes(0,0,0);if(p.length)for(let d=+h0+HR;d<night.z;d+=HR){const v=at(d);if(!v)continue;bd.push(v);const H=new Date(d).getHours();if(H%step===0&&hi<hours.length&&Math.abs(d-t)>.7*HR){const x=hours[hi++];x.p.copy(v);x.hide=true;const s=H===0?'Midnight':H===12?'Noon':(H%12||12)+(H<12?' AM':' PM');if(x.e.textContent!==s){x.e.textContent=s;x.e._w=0}}}for(;hi<hours.length;hi++)hours[hi].hide=false;setPts(beads,bd);beads.visible=bd.length>0;
 const f1=at(+t+.7*HR),f2=at(+t+.85*HR);cone.visible=!!(f1&&f2)&&!arOn;if(cone.visible){cone.position.copy(f1);cone.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),f2.sub(f1).normalize())}
 const F=T2?.ds?.fig,fp=[];if(F)for(const l of F){let b=null;for(const[ra,de]of l){const h=A.Horizon(t,obs,ra,de,'normal'),v=h.altitude>0?az(h.altitude,h.azimuth):null;if(v&&b)fp.push(b,v);b=v}}setPts(fig,fp);fig.visible=fp.length>0;
 const nh=ho(t),up=nh.altitude>0,k=scopeOf()==='1'?1:0,u=rigs[k].userData,o=new THREE.Vector3(0,u.eye,0),q=az(nh.altitude,nh.azimuth),d=up?q.clone().sub(o).normalize():az(35,nh.azimuth,1);tgtAz=up||nh.azimuth?nh.azimuth:180;rigs.forEach((g,i)=>g.visible=i===k);u.yaw.rotation.y=Math.atan2(d.x,d.z);u.ota.rotation.x=-Math.asin(d.y);aim.visible=up;halo.visible=up&&!F&&!arOn;halo.position.copy(q);setPts(aim,[o.clone().addScaledVector(d,u.tip),q])}
const view=()=>{const n=stage.clientWidth<620;mode==='space'?(cam.position.copy(earth.position).setY(0).applyAxisAngle(new THREE.Vector3(0,1,0),.5).setLength(n?66:50).setY(n?72:44),ctl.target.set(0,0,0),ctl.minDistance=8,ctl.maxDistance=190):(cam.position.copy(az(0,tgtAz+168,n?104:66)).setY(n?46:32),ctl.target.set(0,n?10:9,0),ctl.minDistance=20,ctl.maxDistance=150);ctl.maxPolarAngle=mode==='space'?Math.PI:Math.PI/2-.03;ctl.update()};
function setMode(m){mode=m;space.visible=m==='space';sky.visible=m==='sky';$('mSpace').setAttribute('aria-pressed',m==='space');$('mSky').setAttribute('aria-pressed',m==='sky');
 $('cap').textContent=m==='space'?'Drag to turn, pinch to zoom. Lines run from Earth to what you can see this night. Sizes and distances are squeezed to fit.':'Drag to turn, pinch to zoom. Your telescope is aimed at the target. Turn the view to bring the rest of the sky round. Tap a name to choose it.';view()}
const V=new THREE.Vector3;
function labels(){cull();const w=stage.clientWidth,h=stage.clientHeight,done=[],tb=$('find')||$('head'),top=tb.offsetTop+tb.offsetHeight+6;
 const put=(e,p,on,dy)=>{V.copy(p).project(cam);if(!on||V.z>1||Math.abs(V.x)>1||Math.abs(V.y)>1){e.style.visibility='hidden';return}
  let x=(V.x+1)/2*w+8,y=(1-V.y)/2*h+dy;const ew=e._w||(e._w=e.offsetWidth);x=Math.min(x,w-ew-4);let free=0;const y0=y,x0=x,hit=()=>done.some(d=>x<d[0]+d[2]+3&&x+ew+3>d[0]&&Math.abs(y-d[1])<27);for(const[l,o]of[[0,0],[1,0],[0,-28],[1,-28],[0,28],[1,28],[0,-56],[1,56],[1,-56],[0,56]]){x=l?Math.max(4,x0-ew-18):x0;y=y0+o;if(!hit()){free=1;break}}if(!free&&done.length&&e.className!=='sel'){e.style.visibility='hidden';return}
  if(e.className==='sel')y=Math.max(y,top);else if(y<top){e.style.visibility='hidden';return}done.push([x,y,ew]);e.style.visibility='visible';e.style.transform=`translate(${x}px,${y}px)`};
 const own=extra.find(x=>x.o&&pick2&&x.o.n===pick2.n);const o=[...B].sort((a,b)=>(b.n===sel)-(a.n===sel));B.forEach(b=>lab[b.n].className=b.n===sel&&!pick2?'sel':'');dlab.forEach(x=>x.e.className=x===own?'sel':'');if(own)put(own.e,own.p,mode==='sky'&&own.hide,-10);put(extra[1].e,extra[1].p,mode==='space',-10);o.forEach(b=>{put(lab[b.n],mode==='space'?mesh[b.n].position:dots[b.n].position,mode==='space'||dots[b.n].visible,-12)});
 [...dlab,...extra.filter(x=>!x.s),...stars].forEach(x=>x!==extra[1]&&x!==own&&put(x.e,x.p,x.m===mode&&(x.hide===undefined||x.hide&&!x.near),-10));}
const ray=new THREE.Raycaster;let down;
gl.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
gl.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;const r=gl.domElement.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
 const h=ray.intersectObjects(mode==='space'?B.map(b=>mesh[b.n]):B.filter(b=>dots[b.n].visible).map(b=>dots[b.n].children[0]))[0];if(h)pick(h.object.userData.n)});
/* camera mode: stand at the middle of the dome and look where the phone looks */
const qa=new THREE.Quaternion,qb=new THREE.Quaternion,eu=new THREE.Euler,Yax=new THREE.Vector3(0,1,0),tip=new THREE.Quaternion(-Math.SQRT1_2,0,0,Math.SQRT1_2);let first=true;
function arMode(on){arOn=on;ctl.enabled=!on;first=true;sky.getObjectByName('ground').visible=!on;aim.material.opacity=on?0:.9;B.forEach(b=>dots[b.n].scale.setScalar(on?.45:1));for(const x of extra)if(x.s)x.s.scale.setScalar(x.o!==undefined||dlab.includes(x)?on?1.3:2.6:on?.8:1.5);if(on){rigs.forEach(g=>g.visible=false);cone.visible=halo.visible=false;cam.position.set(0,0,0);cam.up.set(0,1,0)}else{cam.fov=45;cam.updateProjectionMatrix();placeSky();view()}}
function arFrame(e,off,video){const w=stage.clientWidth,h=stage.clientHeight,vw=video.videoWidth||1080,vh=video.videoHeight||1920,k=Math.max(w/vw,h/vh),f=Math.max(vw,vh)/2/Math.tan(32*R),fov=2*Math.atan(h/k/2/f)/R;
 if(Math.abs(fov-cam.fov)>.05){cam.fov=fov;cam.updateProjectionMatrix()}
 if(e){eu.set(e.beta*R,e.alpha*R,-e.gamma*R,'YXZ');qa.setFromEuler(eu).multiply(tip).multiply(qb.setFromAxisAngle(new THREE.Vector3(0,0,1),-(screen.orientation?.angle??window.orientation??0)*R)).premultiply(qb.setFromAxisAngle(Yax,-off*R));first?cam.quaternion.copy(qa):cam.quaternion.slerp(qa,.22);first=false}
 rigs.forEach(g=>g.visible=false);cam.updateMatrixWorld();gl.render(scene,cam);labels();
 /* where the chosen target is from the middle of the screen */
 const T=pick2?pick2.ds?A.Horizon(t,obs,pick2.ds.ra,pick2.ds.de,'normal'):pick2.al==null?null:{altitude:pick2.al,azimuth:pick2.az}:hor(sel,t);if(!T)return null;
 const p=az(T.altitude,T.azimuth),v=p.clone().applyMatrix4(cam.matrixWorldInverse),n=p.clone().project(cam),d=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion);
 return{alt:T.altitude,in:v.z<0&&Math.abs(n.x)<.96&&Math.abs(n.y)<.96,x:(n.x+1)/2*w,y:(1-n.y)/2*h,turn:Math.atan2(-v.y,v.x)/R,gap:Math.acos(Math.max(-1,Math.min(1,d.dot(p)/D)))/R,side:PhoneAim.wrap(T.azimuth-Math.atan2(d.x,-d.z)/R),up:T.altitude-Math.asin(d.y)/R,fovw:2*Math.atan(Math.tan(cam.fov/2*R)*cam.aspect)/R}}
const size=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;gl.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()};
const treeG=new THREE.Group;sky.add(treeG);
function trees3d(tr){treeG.children.slice().forEach(c=>{c.geometry.dispose();treeG.remove(c)});if(!tr)return;const v=[],ix=[],N=180;for(let i=0;i<=N;i++){const a=i/N*360,h=Math.max(2,tr-(i%2?0:3)-3*hs(i%N,2,5));for(const e of[0,h]){const p=az(e,a,D*.985);v.push(p.x,p.y,p.z)}if(i<N){const j=i*2;ix.push(j,j+1,j+2,j+1,j+3,j+2)}}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);treeG.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x2f5a3c,transparent:true,opacity:.5,side:THREE.BackSide,depthWrite:false})))}
const dlab=[...Array(9)].map(()=>{const s=glow('#93e6d6',2.6);sky.add(s);const e=document.createElement('button');e.type='button';$('labels').append(e);const x={e,p:s.position,m:'sky',s,hide:false};e.onclick=()=>x.o&&pick(x.o.n);e.style.color='#93e6d6';extra.push(x);return x});
function placeDeep(){dlab.forEach(x=>{const h=x.o&&A.Horizon(t,obs,x.o.ra,x.o.de,'normal');x.hide=x.s.visible=!!h&&h.altitude>0;if(h)x.s.position.copy(az(h.altitude,h.azimuth))})}
/* the best deep-sky targets of the night, with the chosen one always among them */
function deep(){const q=list.filter(p=>p.o.k!=='sol'&&p.o.k!=='ev'&&p.q>.55).map(p=>p.o),c=pick2?.ds,L=chosen?.find?c?[c]:[]:(c?[c,...q.filter(o=>o!==c)]:q);dlab.forEach((x,i)=>{x.o=L[i];x.e._w=0;if(L[i])x.e.textContent=L[i].n.replace(/ \(.*/,'')});stars.forEach(s=>s.dup=dlab.some(x=>x.o?.n===s.e.textContent))}
const zoom=k=>{cam.position.sub(ctl.target).multiplyScalar(k);const l=Math.min(ctl.maxDistance,Math.max(ctl.minDistance,cam.position.length()));cam.position.setLength(l).add(ctl.target);ctl.update()};
return{arMode,arFrame,canvas:gl.domElement,size,place,placeSky,setMode,trees3d,deep,zoom,frame(){ctl.update();gl.render(scene,cam);labels()}}}
/* which target is chosen */
function pick(n){if(n===chosen?.o.n)return;const p=list.find(x=>x.o.n===n);choose(p||{o:{n,k:'sol'}});moment()}
let chosen=null,scopeFor=()=>'0';const scopeOf=()=>chosen.t?scopeFor(chosen):'0';
function choose(p){chosen=p;const o=p.o,near={'Shadow crossing':'Jupiter','Close pairing':'Moon'}[o.kind];if(o.k==='sol'||near){sel=near||o.n;pick2=null}else pick2={n:o.n,ds:o.k==='ev'?null:o,al:p.al,az:p.az};kit3?.deep()}
function moment(){if(!kit3)return;kit3.place();kit3.placeSky();$('tn').textContent=play?md(t):tw(t);$('hour').value=(t-night.a)/(night.z-night.a)*1000;
 const p=chosen;$('name').textContent=p.o.n;$('tele').hidden=!p.t;$('num').textContent=p.find?.num||'';$('num').hidden=!p.find?.num;$('cap').style.display=p.find?'none':'';let h=null;if(pick2)h=pick2.ds?A.Horizon(t,obs,pick2.ds.ra,pick2.ds.de,'normal'):p.al==null?null:{altitude:p.al,azimuth:p.az};else h=hor(sel,t);
 $('pos').textContent=p.find?(h&&p.find.ever?`${tf(t)}: ${h.altitude<0?'below the horizon':Math.round(h.altitude)+'° up, '+dir(h.azimuth)+(h.altitude<trees?', behind your trees':'')}. `:'')+p.find.say:!p.t?'Not visible this night':(h?`${tf(t)}: ${h.altitude<0?'below the horizon':Math.round(h.altitude)+'° up, '+dir(h.azimuth)+(h.altitude<trees?', behind your trees':'')}. `:'')+`Best around ${tf(new Date(Math.round(p.t/9e5)*9e5))}`}
const tw=d=>(night.z-night.a>20*36e5?d.toLocaleDateString([],{weekday:'short'})+' ':'')+tf(d);
function clock(){$('t0').textContent=tw(night.a);$('t1').textContent=tw(night.z)}
/* something chosen from the search: follow it through a full day from the start of this night's window */
function find(o){if(!kit3)return;stop();live=false;night={a:night.a,z:new Date(+night.a+DAY)};clock();const base=list.find(x=>x.o.n===o.n),ho=d=>o.k==='sol'?hor(o.n,d):A.Horizon(d,obs,o.ra,o.de,'normal');
 if(o.k==='sol'&&info[o.n].k==='no')info[o.n].k='low';const S=[];for(let i=0;i<=288;i++){const d=+night.a+i*3e5;S.push([d,ho(new Date(d)).altitude])}
 const mx=L=>L.reduce((a,b)=>b[1]>a[1]?b:a,[0,-99]),any=mx(S),day=o.k==='sun'||o.n==='Moon',dk=day?any:mx(S.filter(s=>s[1]>0&&hor('Sun',new Date(s[0])).altitude<-6)),top=dk[1]>0?dk:any,r=d=>tf(new Date(d));let rise=null,set=null;for(let i=1;i<S.length;i++){if(S[i-1][1]<0&&S[i][1]>=0)rise??=S[i][0];if(S[i-1][1]>=0&&S[i][1]<0)set??=S[i][0]}
 const best=dk[1]>0?`${day?'Highest':'Best after dark'} at ${r(top[0])}, ${Math.round(top[1])}° up.`:'Only up in daylight right now.',say=top[1]<=0?'It never rises above your horizon.':rise==null&&set==null&&top[1]-Math.min(...S.map(s=>s[1]))<4?'It never sets here, and hardly moves all night.':rise==null&&set==null?`It never sets here. ${best}`:`Rises ${r(rise)}, sets ${r(set)}. ${best}`,now=new Date;
 choose({...(base||{o}),find:{say:(o.warn?o.warn+' ':'')+say,ever:top[1]>0,num:o.num}});const t1=now>=night.a&&now<=night.z?now:t;t=top[1]>0&&ho(t1).altitude<=0?new Date(top[0]):t1;moment();if(!ar)mode2('sky')}
/* live camera with the sky laid over it */
let ar=false,arBusy=false,live=false,nudge=0,lastNow=0;
const mix=()=>{const v=$('op').value/100;if(kit3)kit3.canvas.style.opacity=ar?v:1};$('op').oninput=mix;
function arUi(){dlg.classList.toggle('ar',ar);$('video').hidden=!ar;$('mix').hidden=!ar;$('guide').hidden=!ar;$('zoom').hidden=ar;$('cap').hidden=ar;$('cam').textContent=ar?'Stop camera':'Point my phone at the sky';if(!ar){$('ring').hidden=true;$('arrow').hidden=true}mix();kit3?.size()}
function arStop(){PhoneAim.stop();$('video').srcObject=null;if(!ar)return;ar=false;kit3.arMode(false);arUi()}
async function arStart(){if(arBusy||!kit3)return;arBusy=true;const me=gen;$('cam').textContent='Starting the camera…';$('msg').textContent='';
 try{await PhoneAim.start($('video'),obs.latitude,obs.longitude)}catch(e){arBusy=false;$('cam').textContent='Point my phone at the sky';if(e&&me===gen){$('cap').textContent=typeof e==='string'?e:'Couldn’t start the camera view.'}return}
 arBusy=false;if(me!==gen||!dlg.open||mode!=='sky'){PhoneAim.stop();return}
 ar=true;nudge=0;const now=new Date;live=now>=night.a&&now<=night.z;if(live){t=now;moment()}kit3.arMode(true);arUi()}
$('cam').onclick=()=>{if(ar){arStop();kit3.setMode('sky')}else arStart()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ar){arStop();kit3.setMode('sky')}});
/* drag sideways to fix a compass that is a little off */
let gx=null,fw=50,slant=1;stage.addEventListener('pointerdown',e=>{if(ar)gx=e.clientX});stage.addEventListener('pointermove',e=>{if(ar&&gx!=null){nudge-=(e.clientX-gx)/stage.clientWidth*fw/slant;gx=e.clientX}});for(const k of['pointerup','pointercancel'])addEventListener(k,()=>gx=null);
function arTick(q){if(live&&q-lastNow>2e4){lastNow=q;t=new Date;moment()}const off=PhoneAim.offset,g=kit3.arFrame(PhoneAim.event,(off||0)+nudge,$('video')),G=$('guide'),ring=$('ring'),arw=$('arrow');
 if(off==null&&!nudge){G.textContent='Hold the phone flat for a moment, like a compass, then lift it to the sky.';ring.hidden=arw.hidden=true;return}
 if(!g){G.textContent='This one is all over the sky. Just look up.';ring.hidden=arw.hidden=true;return}fw=g.fovw;slant=Math.max(.3,Math.cos(g.alt*R));const n=chosen.o.n.replace(/ \(.*/,'');
 ring.hidden=!g.in;arw.hidden=g.in;if(g.in){ring.style.transform=`translate(${g.x}px,${g.y}px)`;G.textContent=g.alt<0?`${n} is here, below the horizon at ${tf(t)}.`:g.alt<trees?`${n} is here at ${tf(t)}, low enough that trees may hide it.`:`${n} is in the ring at ${tf(t)}. Off a bit? Drag sideways to line it up.`}
 else{const w=stage.clientWidth,h=stage.clientHeight,a=g.turn*R,k=Math.min((w/2-44)/Math.max(.01,Math.abs(Math.cos(a))),(h/2-110)/Math.max(.01,Math.abs(Math.sin(a))));arw.style.transform=`translate(${w/2+Math.cos(a)*k}px,${h/2+Math.sin(a)*k}px) rotate(${g.turn}deg)`;
  const s=Math.abs(g.side)>8?`turn ${g.side>0?'right':'left'} ${Math.round(Math.abs(g.side)/5)*5}°`:'',u=Math.abs(g.up)>8?`tilt ${g.up>0?'up':'down'} ${Math.round(Math.abs(g.up)/5)*5}°`:'';G.textContent=`${n}: ${[s,u].filter(Boolean).join(', ')||'almost there'}`}}
let play=0,keep,last=0,run=0;
const stop=()=>{if(!play)return;play=0;$('play').setAttribute('aria-pressed','false');$('play').textContent='Play orbits';t=keep;moment()};
const loop=q=>{if(!dlg.open){run=0;return}requestAnimationFrame(loop);if(!kit3)return;if(play&&q-last>33){last=q;t=new Date(+t+DAY);if(t.getFullYear()>2100)return stop();kit3.place();$('tn').textContent=md(t)}ar?arTick(q):kit3.frame()};
const mode2=m=>{arStop();if(m==='sky')stop();$('cam').hidden=m!=='sky';mode=m;kit3?.setMode(m);$('play').hidden=m!=='space';$('slide').hidden=false;if(kit3)kit3.size()};
$('mSpace').onclick=()=>mode2('space');$('mSky').onclick=()=>mode2('sky');$('zin').onclick=()=>kit3?.zoom(.8);$('zout').onclick=()=>kit3?.zoom(1.25);
$('play').onclick=()=>{if(play)return stop();if(!kit3)return;keep=t;play=1;$('play').setAttribute('aria-pressed','true');$('play').textContent='Stop'};
$('hour').oninput=()=>{live=false;const v=$('hour').value;stop();t=new Date(+night.a+(night.z-night.a)*v/1000);moment()};
$('tele').onclick=()=>{arStop();stop();onTele(chosen)};
const shut=()=>{gen++;arStop();stop();if(dlg.open)dlg.close()};let pushed=false;$('back').onclick=()=>pushed?history.back():shut();dlg.addEventListener('cancel',e=>{e.preventDefault();$('back').onclick()});
addEventListener('popstate',e=>{if(e.state?.sky)return;pushed=false;shut()});
new ResizeObserver(()=>kit3?.size()).observe(stage);
function aim(p){choose(p);t=new Date(p.t);moment();mode2('sky')}
async function open(q){const me=++gen;obs=new A.Observer(q.lat,q.lon,0);night={a:new Date(q.set),z:new Date(q.rise)};list=q.list;trees=q.trees;onTele=q.tele;scopeFor=q.scope;info={};B.forEach(b=>{const p=list.find(x=>x.o.n===b.n);info[b.n]={k:!p?'no':p.al>=25?'good':'low'}});
 const p=q.target||list.find(x=>x.o.k==='sol')||list[0]||{o:{n:'Moon',k:'sol'}};choose(p);t=new Date(p.t||(q.set+q.rise)/2);mode=q.target?'sky':'space';
 if(!dlg.open)dlg.showModal();if(!pushed)try{history.pushState({sky:1},'');pushed=true}catch(e){}clock();$('msg').textContent=kit3?'':'Loading the 3D view…';$('foot').style.visibility=kit3?'':'hidden';
 if(!kit3){try{await load()}catch(e){if(me===gen)$('msg').textContent='The 3D view needs a connection the first time you open it. Go back and try again when you’re online.';return}await new Promise(r=>setTimeout(r,30));if(me!==gen)return;try{kit3=make()}catch(e){$('msg').textContent='This device couldn’t start the 3D view.';return}$('msg').textContent=''}
 $('foot').style.visibility='';kit3.trees3d(trees);kit3.deep();kit3.size();moment();mode2(mode);if(!run){run=1;requestAnimationFrame(loop)}}
return{open,aim,find,look:()=>({t:new Date>=night.a&&new Date<=night.z?new Date:t,obs,trees,ready:!!kit3}),back:()=>$('back').onclick(),get isOpen(){return dlg.open}}})();
