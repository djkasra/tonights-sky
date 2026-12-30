/* Where the phone is pointing: compass, tilt and the camera picture. The picture stays on the phone and is never saved or sent. */
window.PhoneAim=(()=>{
const R=Math.PI/180;
/* true north minus magnetic north, from the World Magnetic Model 2025 (NOAA/BGS, public domain), first 8 degrees, mid-2027 */
const G=[0,-29322,-1387,-2586,2938,1629,1358,-2415,1245,415,891,794,41,-267,-5,-232,372,187,-137,-136,23,64,63,79,-113,-43,16,-58,80,-77,-9,61,16,0,-13,16,23,11,-18,3,-22,18,16,-17,1],H=[0,0,4492,0,-3203,-845,0,-47,237,-560,0,276,-124,216,-387,0,44,226,-122,47,111,0,-18,13,48,-58,13,75,0,-47,-13,-3,23,-10,-24,-3,0,7,-11,10,-9,11,-1,-4,4];
function declination(lat,lon){const e2=.00669438,s=Math.sin(lat*R),c=Math.cos(lat*R),N=6378.137/Math.sqrt(1-e2*s*s),p=N*c,z=N*(1-e2)*s,r=Math.hypot(p,z),th=Math.max(1e-4,Math.min(Math.PI-1e-4,Math.atan2(p,z))),ct=Math.cos(th),st=Math.sin(th),P=[[1]],Q=[[0]];let X=0,Y=0,Z=0;
 for(let n=1;n<=8;n++){P[n]=[];Q[n]=[];for(let m=0;m<=n;m++){if(m===n){const k=n===1?1:Math.sqrt(1-1/(2*n));P[n][m]=k*st*P[n-1][n-1];Q[n][m]=k*(st*Q[n-1][n-1]+ct*P[n-1][n-1])}else{const k=Math.sqrt(n*n-m*m),b=n>1&&m<=n-2?Math.sqrt((n-1)**2-m*m):0;P[n][m]=((2*n-1)*ct*P[n-1][m]-b*(P[n-2]?.[m]||0))/k;Q[n][m]=((2*n-1)*(ct*Q[n-1][m]-st*P[n-1][m])-b*(Q[n-2]?.[m]||0))/k}
  const i=n*(n+1)/2+m,f=(6371.2/r)**(n+2),C=Math.cos(m*lon*R),S=Math.sin(m*lon*R),u=G[i]*C+H[i]*S;X+=f*u*Q[n][m];Y+=f*m*(G[i]*S-H[i]*C)*P[n][m]/st;Z-=f*(n+1)*u*P[n][m]}}
 const psi=lat*R-(Math.PI/2-th);return Math.atan2(Y,X*Math.cos(psi)+Z*Math.sin(psi))/R}
let ev=null,stream=null,off=null,rel=0,decl=0,n=0,onEv=null;
/* off: degrees to add to the phone's own bearing to get true bearing */
const wrap=a=>((a+540)%360+360)%360-180;
function read(e){if(e.alpha==null||e.beta==null)return;ev=e;n++;
 if(typeof e.webkitCompassHeading==='number'&&e.webkitCompassHeading>=0){ /* iPhone: the heading is only trustworthy while the top edge points away from you */
  const top=topAz(e);if(e.beta>-25&&e.beta<55&&Math.abs(e.gamma)<50&&!(e.webkitCompassAccuracy<0)){const o=wrap(e.webkitCompassHeading+decl-top);off=off==null?o:wrap(off+wrap(o-off)*.12)}}
 else if(e.absolute||e.type==='deviceorientationabsolute')off=decl}
/* bearing of the phone's top edge in its own frame */
function topAz(e){const a=e.alpha*R,b=e.beta*R;return Math.atan2(-Math.sin(a)*Math.cos(b),Math.cos(a)*Math.cos(b))/R}
async function start(video,lat,lon){decl=declination(lat,lon);off=null;ev=null;n=0;
 /* both questions have to be asked straight from the tap */
 const D=window.DeviceOrientationEvent,ask=D&&D.requestPermission?D.requestPermission():Promise.resolve('granted'),cam=navigator.mediaDevices?.getUserMedia?navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}}):Promise.reject({name:'none'});
 const[m,c]=await Promise.allSettled([ask,cam]);if(c.status==='fulfilled')stream=c.value;
 const fail=x=>{stop();throw x};
 if(c.status!=='fulfilled')fail(c.reason?.name==='NotAllowedError'?'The camera is blocked for this page. Allow it in your browser’s site settings, then try again.':'Couldn’t open a camera on this device.');
 if(m.status!=='fulfilled'||m.value!=='granted')fail('The app also needs motion access to know where the phone is pointing. Close the app fully, open it again and choose Allow, or turn on motion sensors in your browser’s site settings.');
 onEv='ondeviceorientationabsolute'in window?'deviceorientationabsolute':'deviceorientation';addEventListener(onEv,read);
 video.srcObject=stream;try{await video.play()}catch(e){}
 for(let i=0;i<25&&!n;i++)await new Promise(r=>setTimeout(r,100));
 if(!stream)throw'';if(!n)fail('This device doesn’t report which way it is pointing, so the sky can’t be lined up.')}
function stop(){if(onEv)removeEventListener(onEv,read);onEv=null;stream?.getTracks().forEach(t=>t.stop());stream=null;ev=null}
return{start,stop,declination,wrap,get event(){return ev},get offset(){return off},get on(){return !!stream}}})();
