/* The number to key in for each target, so the telescope can find it by itself.
   LX200: M, STAR and CNGC keys, star and planet numbers from Meade's LX200 manual. ETX-90: Autostar menus. */
window.Codes=(()=>{
const PLANET={Mercury:901,Venus:902,Moon:903,Mars:904,Jupiter:905,Saturn:906,Uranus:907,Neptune:908},STAR={Albireo:223,Castor:78,'Mizar and Alcor':137,Almach:16,Algieba:102},named=n=>n==='Mizar and Alcor'?'Mizar':n;
document.head.insertAdjacentHTML('beforeend','<style>.p .num,.codes h3 .num{font-weight:500;font-size:20px;color:var(--good);font-variant-numeric:tabular-nums}.codes{background:var(--up);border-radius:12px;padding:16px 18px;margin:18px 0}.codes h3{margin:0 0 10px;font-size:21px;font-weight:500}.codes h4{margin:14px 0 6px;font-size:16px;font-weight:500;color:var(--dim)}.codes .keys{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.codes kbd{font:inherit;font-weight:500;font-variant-numeric:tabular-nums;border:1px solid var(--line);border-bottom-width:3px;border-radius:7px;padding:5px 10px;background:var(--bg)}.codes kbd.n{color:var(--good);border-color:var(--good);font-size:20px}.codes p{margin:12px 0 0;font-size:15px;line-height:1.4;color:var(--dim)}</style>');
/* {key,num,short,menu,also} or null when the telescope has no entry for it */
function get(o){if(o.k==='sun'||o.kind==='Meteor shower'||o.kind==='Comet')return null;const n={'Shadow crossing':'Jupiter','Close pairing':'Moon'}[o.kind]||o.n;
 if(PLANET[n])return{key:'STAR',num:PLANET[n],short:'STAR '+PLANET[n],menu:['Solar System',n]};
 if(STAR[n])return{key:'STAR',num:STAR[n],short:'STAR '+STAR[n],menu:['Star','Named',named(n)]};
 if(n==='Sigma Orionis')return{key:'STAR',list:'SAO',num:132406,short:'SAO 132406',menu:['Star','SAO Catalog','132406']};
 if(n.startsWith('Double Cluster'))return{key:'CNGC',num:869,short:'NGC 869',menu:['Deep Sky','NGC Catalog','869'],also:'NGC 884 is the other half, right beside it.'};
 let m=n.match(/\bM(\d+)/g);if(m){m=m.map(x=>x.slice(1));return{key:'M',num:m[0],short:'M '+m.join(' and M '),menu:['Deep Sky','Messier Objects',m[0]],also:m[1]?`M ${m[1]} is the second one, close by.`:''}}
 m=n.match(/NGC (\d+)/);return m?{key:'CNGC',num:m[1],short:'NGC '+m[1],menu:['Deep Sky','NGC Catalog',m[1]]}:null}
const row=o=>{const c=get(o);return c?`<dt>Number</dt><dd class="num">${c.short}</dd>`:''};
function block(o){const c=get(o);if(!c)return o.kind==='Comet'?'<section class="codes"><h3>Send the telescope there</h3><p style="margin:0">The LX200 has no number for this comet, because comets keep moving. Use a star chart app to find it.</p></section>':'';
 const k=x=>`<kbd>${x}</kbd>`,n=x=>`<kbd class="n">${x}</kbd>`,db=c.list||(c.key==='CNGC'?'NGC':'');
 return`<section class="codes"><h3>Send the telescope there<br><span class="num">${c.short}</span></h3><h4>LX200 keypad</h4><div class="keys">${k(c.key)}${n(c.num)}${k('ENTER')}${k('GO TO')}</div>${db?`<p>After ${c.key}, the display should say ${db}. If it shows another list, press ENTER and choose ${db} first.</p>`:c.key==='STAR'?'<p>If the display asks for SAO or another list after STAR, press ENTER and choose STAR first.</p>':''}
 <h4>ETX-90 with an Autostar</h4><div class="keys">${k('Object')}${c.menu.map((x,i)=>i===c.menu.length-1?n(x):k(x)).join('')}${k('ENTER')}${k('GO TO')}</div><p>${c.also?c.also+' ':''}The plain ETX controller, with no display, can’t look things up.</p><p>Align the telescope first, or it will miss.</p><button data-align type="button">How to align</button></section>`}
return{get,row,block}})();
