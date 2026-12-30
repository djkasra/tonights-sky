/* Phone strapped to the telescope tube: tells you which way to move it.
   No compass (motors and steel upset it). You centre one bright object, and turns are measured from there. */
window.Guide=(()=>{
const A=Astronomy,R=Math.PI/180,$=i=>document.getElementById('g-'+i),wrap=a=>((a+540)%360+360)%360-180;
const DIR=['north','northeast','east','southeast','south','southwest','west','northwest'],dir=a=>DIR[Math.round(((a%360)+360)%360/45)%8];
const STARS=[['Sirius',6.752,-16.72],['Arcturus',14.261,19.18],['Vega',18.616,38.78],['Capella',5.278,46],['Rigel',5.242,-8.2],['Procyon',7.655,5.22],['Betelgeuse',5.919,7.41],['Altair',19.846,8.87],['Aldebaran',4.599,16.51],['Antares',16.49,-26.43],['Spica',13.42,-11.16],['Pollux',7.755,28.03],['Fomalhaut',22.961,-29.62],['Deneb',20.69,45.28],['Regulus',10.139,11.97],['Polaris',2.53,89.26]];
document.body.insertAdjacentHTML('beforeend',`<dialog id="g-dlg" aria-labelledby="g-h"><div class="vh"><button type="button" id="g-back">‹ Back</button><h2 id="g-h"></h2></div>
<section id="g-one"><ol><li><b>Fix the phone to the tube.</b> On top or on the side, with its long side in line with the tube. Painter’s tape or a stretchy strap works. Cold and dew loosen tape, so use plenty.</li><li><b>Center something bright.</b> Pick it below, then put it in the middle of your lowest-power eyepiece.</li><li><b>Tap the button.</b> From then on the phone measures every move, so don’t shift it on the tube.</li></ol>
<label>I’m centering<select id="g-ref"></select></label><p id="g-where" class="dim"></p><p id="g-sun" hidden>The Sun is still up. Wait until it has fully set, and never sweep the telescope or its finder near it.</p><p id="g-err" role="alert"></p><button type="button" id="g-sync"></button></section>
<section id="g-two" hidden><div id="g-pads"><div id="g-lr"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 24h34M27 10l14 14-14 14" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg><b></b><span></span></div><div id="g-ud"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 24h34M27 10l14 14-14 14" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg><b></b><span></span></div></div>
<p id="g-say" role="status"></p><div class="row"><button type="button" id="g-voice" aria-pressed="false">Speak directions</button><button type="button" id="g-re">It’s centered now</button><button type="button" id="g-over">Start over</button></div>
<p class="small dim">Move with the arrow keys on the hand controller, so the telescope keeps its own alignment. Expect to land within a degree or two: look in the finder first, then the 26 mm eyepiece. When you have it centered, tap “It’s centered now” to sharpen the next move. If the phone shifts or comes off, tap Start over.</p></section></dialog>`);
let obs,target,trees=0,ref=null,ev=null,cal=null,tube=null,timer=0,lock=null,voice=false,said='',saidAt=0,pushed=false,refs=[],gen=0;
const hz=(ra,de)=>{const h=A.Horizon(new Date,obs,ra,de,'normal');return{al:h.altitude,az:h.azimuth}},body=n=>{const e=A.Equator(n,new Date,obs,true,true);return hz(e.ra,e.dec)},where=o=>o.ra!=null?hz(o.ra,o.de):body(o.n);
/* east, north, up */
const vec=p=>[Math.cos(p.al*R)*Math.sin(p.az*R),Math.cos(p.al*R)*Math.cos(p.az*R),Math.sin(p.al*R)],pol=v=>({al:Math.asin(Math.max(-1,Math.min(1,v[2])))/R,az:(Math.atan2(v[0],v[1])/R+360)%360});
/* phone frame to earth frame, from the three reported angles */
function mat(e){const a=e.alpha*R,b=e.beta*R,g=e.gamma*R,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cg=Math.cos(g),sg=Math.sin(g);return[[ca*cg-sa*sb*sg,-sa*cb,ca*sg+sa*sb*cg],[sa*cg+ca*sb*sg,ca*cb,sa*sg-ca*sb*cg],[-cb*sg,sb,cb*cg]]}
const mul=(m,v)=>m.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2]),tmul=(m,v)=>[0,1,2].map(i=>m[0][i]*v[0]+m[1][i]*v[1]+m[2][i]*v[2]),turn=(v,d)=>{const c=Math.cos(d*R),s=Math.sin(d*R);return[v[0]*c+v[1]*s,v[1]*c-v[0]*s,v[2]]};
const read=e=>{if(e.alpha!=null&&e.beta!=null)ev={alpha:e.alpha,beta:e.beta,gamma:e.gamma}};
async function sensors(){const D=window.DeviceOrientationEvent,ask=D?.requestPermission?D.requestPermission():Promise.resolve('granted');let r='denied';try{r=await ask}catch(e){}if(r!=='granted')throw'The app needs motion access to feel the telescope move. Close the app fully, open it again and choose Allow, or turn on motion sensors in your browser’s site settings.';
 removeEventListener('deviceorientation',read);addEventListener('deviceorientation',read);for(let i=0;i<25&&!ev;i++)await new Promise(r=>setTimeout(r,100));if(!ev)throw'This device doesn’t report how it is turned, so it can’t guide the telescope.'}
/* tie the phone to the sky using an object that is centred in the eyepiece */
function tie(o){const p=where(o),m=mat(ev),c=[1,-1].map(s=>{const v=mul(m,[0,s,0]);return{v,off:Math.abs(pol(v).al-p.al)}}).sort((a,b)=>a.off-b.off)[0];
 if(c.off>15)throw`The phone is tilted ${Math.round(Math.max(...[1,-1].map(s=>pol(mul(m,[0,s,0])).al)))}°, but ${o.n} is ${Math.round(p.al)}° up. Check that the phone’s long side runs along the tube, and that this is the object you centered.`;
 const psi=wrap(p.az-pol(c.v).az);cal={psi,axis:tmul(m,turn(vec(p),-psi))};tube=null}
const now=()=>turn(mul(mat(ev),cal.axis),cal.psi);
const amt=x=>{x=Math.abs(x);return x<10?(Math.round(x*2)/2).toString():Math.round(x).toString()};
function tick(){if(!cal||!ev)return;const n=now();tube=tube?tube.map((x,i)=>x+(n[i]-x)*.35):n;const l=Math.hypot(...tube),T=pol(tube.map(x=>x/l)),p=where(target),dz=wrap(p.az-T.az),du=p.al-T.al,cz=Math.cos(p.al*R),okZ=Math.abs(dz)*cz<.6,okU=Math.abs(du)<.6;
 const pad=(e,ok,rot,w,x)=>{e.className=ok?'ok':'';e.querySelector('svg').style.transform=`rotate(${rot}deg)`;e.querySelector('svg').style.visibility=ok?'hidden':'';e.querySelector('b').textContent=ok?'OK':amt(x)+'°';e.querySelector('span').textContent=ok?'':w};
 pad($('lr'),okZ,dz>0?0:180,dz>0?'Right':'Left',dz);pad($('ud'),okU,du>0?-90:90,du>0?'Up':'Down',du);
 const n0=target.n.replace(/ \(.*/,''),s=p.al<0?`${n0} is below the horizon right now.`:okZ&&okU?`On ${n0}. Look in the finder, then the eyepiece.`:p.al>80?`${n0} is almost overhead, where left and right get twitchy. Trust the finder for the last bit.`:p.al<trees?`${n0} is only ${Math.round(p.al)}° up, so trees may be in the way.`:`${n0} is ${Math.round(p.al)}° up in the ${dir(p.az)}.`;if($('say').textContent!==s)$('say').textContent=s;
 if(voice&&window.speechSynthesis&&!speechSynthesis.speaking){const w=okZ&&okU?'On target':[okZ?'':(dz>0?'Right ':'Left ')+amt(dz),okU?'':(du>0?'Up ':'Down ')+amt(du)].filter(Boolean).join(', '),t=Date.now();if(w!==said?t-saidAt>2500:w!=='On target'&&t-saidAt>9000){said=w;saidAt=t;speechSynthesis.speak(new SpeechSynthesisUtterance(w))}}}
function list(){const sun=body('Sun').al,keep=$('ref').value,low=Math.max(12,Math.min(trees,30));$('sun').hidden=sun<-.8;refs=[...['Moon','Venus','Jupiter','Saturn','Mars'].map(n=>({n})),...STARS.map(([n,ra,de])=>({n,ra,de}))].map(o=>({...o,...where(o)})).filter(o=>o.al>low&&o.al<78);
 $('ref').innerHTML=refs.map(o=>`<option>${o.n}</option>`).join('');if(refs.some(o=>o.n===keep))$('ref').value=keep;pickRef()}
function pickRef(){ref=refs.find(o=>o.n===$('ref').value)||null;$('where').textContent=ref?`Right now it is ${Math.round(ref.al)}° up in the ${dir(ref.az)}.`:'Nothing bright is well placed right now. Try again a little later.';$('sync').disabled=!ref;$('sync').textContent=ref?`${ref.n} is centered`:'Nothing to center yet'}
const awake=async()=>{try{lock=await navigator.wakeLock?.request('screen')}catch(e){}};
function step(two){$('one').hidden=two;$('two').hidden=!two;clearInterval(timer);if(two){timer=setInterval(tick,100);awake()}else{cal=null;list();timer=setInterval(()=>{if(document.activeElement!==$('ref'))list()},3e4)}}
$('ref').onchange=pickRef;
$('sync').onclick=async()=>{const me=gen,o=ref;$('err').textContent='';$('sync').disabled=true;try{await sensors();if(me!==gen)return;tie(o);step(true);tick()}catch(e){if(me===gen)$('err').textContent=typeof e==='string'?e:'Something went wrong. Try again.'}$('sync').disabled=false};
$('re').onclick=()=>{try{tie(target);tick();$('say').textContent='Lined up on '+target.n.replace(/ \(.*/,'')+'.'}catch(e){$('say').textContent=e}};
$('over').onclick=()=>step(false);
$('voice').onclick=()=>{voice=!voice;said='';saidAt=0;$('voice').setAttribute('aria-pressed',voice);if(!voice)window.speechSynthesis?.cancel()};
function shut(){gen++;clearInterval(timer);if(!cal){removeEventListener('deviceorientation',read);ev=null}window.speechSynthesis?.cancel();lock?.release?.().catch(()=>{});lock=null;if($('dlg').open)$('dlg').close()}
$('back').onclick=()=>pushed?history.back():shut();$('dlg').addEventListener('cancel',e=>{e.preventDefault();$('back').onclick()});
addEventListener('popstate',e=>{if(e.state?.g)return;pushed=false;shut()});
/* sensors restart from a new zero after the screen sleeps, so the line-up has to be done again */
document.addEventListener('visibilitychange',()=>{if(!document.hidden||!cal)return;cal=null;removeEventListener('deviceorientation',read);ev=null;if($('dlg').open){step(false);$('err').textContent='The phone went to sleep or left the app, so it needs lining up again.'}});
/* the last line-up is kept while the app stays open, so the next target can start straight away */
return{open(q){obs=new A.Observer(q.lat,q.lon,0);target=q.target;trees=q.trees;$('h').textContent='Guide me to '+target.n.replace(/ \(.*/,'');$('err').textContent='';if(!$('dlg').open)$('dlg').showModal();if(!pushed)try{history.pushState({...history.state,g:1},'');pushed=true}catch(e){}$('dlg').scrollTop=0;
 if(cal){tube=null;step(true);tick()}else step(false)}}})();
