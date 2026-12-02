const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test'),{parseHTML}=require('../.sites-runtime/qa/node_modules/linkedom');
const code=fs.readFileSync('public/model-welcome.js','utf8');
for(const lang of ['en','zh-CN']) test(lang+' model notice reappears on a separate visit, not on navigation',()=>{
 function visit(){
  const {window}=parseHTML('<html lang="'+lang+'"><body><section id="overview"></section></body></html>'),{document}=window;
  let target=null,time=0;window.HealthCareBridge={view:x=>target=x};
  vm.runInNewContext(code,{window,document,location:{hash:''},MutationObserver:window.MutationObserver,requestAnimationFrame:f=>f(),Date:{now:()=>time}});
  const dialog=document.getElementById('model-welcome');
  assert.ok(dialog.hasAttribute('open'));
  assert.match(dialog.textContent,/GPT-6\.2 Astra/);
  dialog.querySelector('.model-welcome-go').onclick();assert.equal(target,'chat');assert.ok(!dialog.hasAttribute('open'));
  window.dispatchEvent(new window.Event('pageshow'));assert.ok(!dialog.hasAttribute('open'),'does not repeat during one visit');
  document.hidden=true;document.dispatchEvent(new window.Event('visibilitychange'));time=3000;document.hidden=false;document.dispatchEvent(new window.Event('visibilitychange'));
  assert.ok(dialog.hasAttribute('open'),'reopening the workspace displays the message again');
 }
 visit();visit();
});
test('private pages include the notice; fictional public demo does not',()=>{
 for(const file of ['health.html','health-en.html'])assert.match(fs.readFileSync('public/'+file,'utf8'),/model-welcome\.js\?v=1/);
 assert.doesNotMatch(fs.readFileSync('public/demo.html','utf8'),/model-welcome/);
});
