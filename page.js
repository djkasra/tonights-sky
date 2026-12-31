/* While a page is open on top, hold the list behind it still. Without this, swiping past the end of a page
   on a phone scrolls the hidden list instead, and the page on top stops answering. */
(()=>{
document.head.insertAdjacentHTML('beforeend','<style>dialog{overscroll-behavior:contain}dialog:focus{outline:none}body.held{position:fixed;left:0;right:0;width:100%;overflow:hidden}</style>');
let y=0;const b=document.body,sync=()=>{const on=!!document.querySelector('dialog[open]');if(on===b.classList.contains('held'))return;if(on){y=scrollY;b.style.top=-y+'px';b.classList.add('held')}else{b.classList.remove('held');b.style.top='';scrollTo(0,y)}};
if('scrollRestoration'in history)history.scrollRestoration='manual';
const D=HTMLDialogElement.prototype,show=D.showModal,close=D.close;
D.showModal=function(){show.call(this);sync();this.tabIndex=-1;this.focus({preventScroll:true})};
D.close=function(v){close.call(this,v);sync()};
document.addEventListener('close',sync,true)})();
