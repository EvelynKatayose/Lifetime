const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test'),{parseHTML}=require('../.sites-runtime/qa/node_modules/linkedom');
const source=fs.readFileSync('public/theme.js','utf8');
const pages=['health.html','health-en.html','demo.html','privacy/index.html','privacy/en.html','terms/index.html','terms/en.html'];
for(const name of pages)test(name+' uses the same light/dark preference',()=>{
 const {window}=parseHTML(fs.readFileSync('public/'+name,'utf8')),{document}=window;
 const cache=new Map(),pref={matches:true,addEventListener(type,fn){this.change=fn;}};
 window.matchMedia=()=>pref;window.localStorage={setItem:(k,v)=>cache.set(k,v),getItem:k=>cache.get(k)};
 vm.runInNewContext(source,{window,document});
 const root=document.documentElement, control=document.querySelector('[data-theme-toggle],#theme-toggle');
 assert.ok(control,name);
 assert.ok(document.querySelector('script[src="/theme.js?v=1"]'));assert.ok(document.querySelector('link[href^="/theme.css?v="]'));
 assert.equal(root.dataset.theme,'dark');
 pref.matches=false;pref.change();assert.equal(root.dataset.theme,'light');
 const click=()=>control.dispatchEvent(new window.Event('click',{bubbles:true}));
 click();assert.equal(root.dataset.theme,'dark');assert.equal(control.getAttribute('aria-pressed'),'true');assert.equal(cache.get('zhiji-theme'),'dark');assert.equal(document.body.classList.contains('dark'),true);
 pref.change();assert.equal(root.dataset.theme,'dark','manual preference wins');
 click();assert.equal(root.dataset.theme,'light');assert.equal(control.getAttribute('aria-pressed'),'false');assert.equal(document.body.classList.contains('dark'),false);
 assert.equal(document.querySelector('meta[name="theme-color"]').content,'#f5f5fa');
});
