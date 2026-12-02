/* eslint-disable @typescript-eslint/no-require-imports -- repository test harness uses CommonJS */

const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
for(const lang of ['en','zh-CN']){
 const controls=[],prompts=[];let card;
 const element=()=>({children:[],append(...x){this.children.push(...x)},set textContent(x){this.text=x},set value(v){this.v=v},get value(){return this.v}});
 const window={HealthCareBridge:{prompt:p=>prompts.push(p)}};
 const document={documentElement:{lang},getElementById:()=>({value:'2026-11-18'}),querySelector:()=>({after:x=>card=x}),createElement:tag=>{const e=element();if(tag==='select')controls.push(e);return e;}};
 vm.runInNewContext(fs.readFileSync('public/conversation-coach.js','utf8'),{window,document});
 assert.equal(prompts.length,0);assert.equal(controls.length,3);controls[1].value='food';controls[1].onchange();controls[2].value='5';controls[2].onchange();card.children.at(-1).onclick();card.children.at(-1).onclick();assert.equal(prompts.length,2);assert.equal(prompts[0],prompts[1]);assert.match(prompts[0],/2026-11-18/);assert.match(prompts[0],/5/);
 const c=window.ConversationCoach;assert.match(c.followups([{role:'user',text:'What should I eat?'},{role:'assistant',text:'exercise'}])[0][1],/ingredient|食材/);assert.match(c.followups([{role:'user',text:'运动'}])[0][1],/minutes|分钟/);assert.match(c.followups([])[0][1],/listen|听/);
}
assert.ok(fs.readFileSync('public/health-en.html','utf8').includes('/conversation-coach.js'));
console.log('PASS bilingual draft controls, no automatic send, repeated clicks, topic-specific followups and asset inclusion');
