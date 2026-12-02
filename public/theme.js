/* One appearance preference for the workspace, public demo, and reading pages. */
(()=>{
'use strict';
const root=document.documentElement, key='zhiji-theme';
const device=window.matchMedia?.('(prefers-color-scheme: dark)');
const stored=()=>{try{const v=window.localStorage.getItem(key);return v==='dark'||v==='light'?v:null;}catch{return null;}};
let choice=stored();
function apply(){
 const dark=(choice??(device?.matches?'dark':'light'))==='dark';
 root.dataset.theme=dark?'dark':'light';
 if(document.body)document.body.classList.toggle('dark',dark);
 const meta=document.querySelector('meta[name="theme-color"]');
 if(meta)meta.content=dark?'#101014':'#f5f5fa';
 for(const control of document.querySelectorAll('[data-theme-toggle], #theme-toggle')){
  control.setAttribute('aria-pressed',String(dark));
  const glyph=dark?'☀':'☾';
  if(!control.querySelector('svg')&&control.textContent!==glyph)control.textContent=glyph;
 }
}
apply();
document.addEventListener('DOMContentLoaded',apply,{once:true});
document.addEventListener('click',e=>{
 const control=e.target.closest?.('[data-theme-toggle], #theme-toggle');if(!control||control.disabled)return;
 choice=root.dataset.theme==='dark'?'light':'dark';
 try{window.localStorage.setItem(key,choice);}catch{}
 apply();
});
device?.addEventListener?.('change',()=>{if(!choice)apply();});
window.addEventListener('storage',event=>{if(event.key===key||event.key===null){choice=stored();apply();}});
})();
