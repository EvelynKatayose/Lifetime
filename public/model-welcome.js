/* Display once per opening of the owner workspace; not a persistent read receipt. */
(()=>{
'use strict';
const doc=document, home=doc.getElementById('overview');
if(!home)return;
const en=doc.documentElement.lang==='en';
const labels=en?{eyebrow:'WHAT\u2019S NEW',title:'Good news!',body:'Lifetime now uses OpenAI\u2019s latest flagship, GPT-6.2 Astra, for chat, meal analysis, and weekly plans.',go:'Try the new model',close:'Not now',dismiss:'Close'}:{eyebrow:'LIFETIME 新消息',title:'有个好消息！',body:'Lifetime 的聊天、餐食分析和七日计划已升级为 OpenAI 最新旗舰 GPT-6.2 Astra。',go:'试试新模型',close:'稍后再说',dismiss:'关闭'};
const dlg=doc.createElement('dialog');
dlg.className='model-welcome';dlg.id='model-welcome';dlg.setAttribute('aria-labelledby','model-welcome-title');
dlg.innerHTML=`<div class="model-welcome-content"><button type="button" class="model-welcome-x" aria-label="${labels.dismiss}">&times;</button><img src="/icons/lifetime-sky.svg" width="64" height="64" alt=""><p class="model-welcome-eyebrow">${labels.eyebrow}</p><h2 id="model-welcome-title">${labels.title}</h2><p class="model-welcome-copy">${labels.body}</p><button type="button" class="model-welcome-go">${labels.go}</button><button type="button" class="model-welcome-later">${labels.close}</button></div>`;
doc.body.append(dlg);
let shown=false,hiddenAt=null;
function open(){
 if(shown||home.hidden||doc.hidden||doc.querySelector('dialog[open]'))return;
 if(location.hash&&location.hash!=='#overview'&&location.hash!=='#home'&&!home.dataset.modelWelcomeVisited)return;
 shown=true;
 if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','');
}
function close(){if(dlg.close)dlg.close();else dlg.removeAttribute('open');}
dlg.querySelector('.model-welcome-x').onclick=close;
dlg.querySelector('.model-welcome-later').onclick=close;
dlg.querySelector('.model-welcome-go').onclick=()=>{close();if(window.HealthCareBridge?.view)window.HealthCareBridge.view('chat');else location.hash='chat';};
new MutationObserver(()=>{if(!home.hidden){home.dataset.modelWelcomeVisited='1';open();}}).observe(home,{attributes:true,attributeFilter:['hidden']});
doc.addEventListener('visibilitychange',()=>{
 if(doc.hidden){hiddenAt=Date.now();return;}
 if(hiddenAt!==null&&Date.now()-hiddenAt>=2500)shown=dlg.hasAttribute('open');
 hiddenAt=null;
 open();
});
window.addEventListener('pageshow',open);
requestAnimationFrame(open);
})();
