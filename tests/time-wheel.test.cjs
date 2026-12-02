const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {parseHTML}=require('../.sites-runtime/qa/node_modules/linkedom');
const code=fs.readFileSync('public/time-wheel.js','utf8');
for(const lang of ['en','zh-CN']) test(lang+' date/time/duration wheels keep native form values and dispatch changes',()=>{
 const {window}=parseHTML(`<html lang="${lang}"><body><form><label>Record date<input id="date" type="date" min="1900-01-01" max="2028-02-29" value="2028-01-31"></label><label>Meal time<input id="meal" type="datetime-local" value="2028-01-02T08:00"></label><label>Rest<input id="rest" type="number" data-lt-duration max="600" value="90"></label><label>Reps<input id="reps" data-lt-duration-text value="8–10"></label></form></body></html>`);
 const {document}=window;
 vm.runInNewContext(code,{window,document,Intl,Date,MutationObserver:window.MutationObserver,Event:window.Event,requestAnimationFrame:()=>0,setTimeout,clearTimeout});
 const click=e=>{assert.ok(e);e.dispatchEvent(new window.Event('click',{bubbles:true}));}, q=s=>document.querySelector(s), trigger=id=>q(id).closest('.lt-time-field').querySelector('.lt-time-trigger');
 const choose=(p,n)=>click(q('.lt-time-track[data-part="'+p+'"] [data-value="'+n+'"]'));
 const done=()=>click(q('.lt-time-apply')), cancel=()=>click(q('.lt-time-cancel'));
 let changes=0;q('#date').addEventListener('change',()=>changes++);
 click(trigger('#date'));choose('mo',2);assert.equal(q('.lt-time-track[data-part=d]').getAttribute('aria-valuenow'),'29');assert.equal(q('#date').value,'2028-01-31');done();assert.equal(q('#date').value,'2028-02-29');assert.equal(changes,1);
 click(q('#meal').closest('.lt-time-field').querySelectorAll('.lt-time-trigger')[1]);choose('h',19);choose('m',45);cancel();assert.equal(q('#meal').value,'2028-01-02T08:00');
 click(q('#meal').closest('.lt-time-field').querySelectorAll('.lt-time-trigger')[1]);choose('h',19);choose('m',45);done();assert.equal(q('#meal').value,'2028-01-02T19:45');
 click(trigger('#rest'));choose('m',10);assert.equal(q('.lt-time-track[data-part=s]').getAttribute('aria-valuemax'),'0');done();assert.equal(q('#rest').value,'600');
 click(trigger('#reps'));choose('s',42);done();assert.equal(q('#reps').value,'0:42');
 const input=document.createElement('input');input.id='dynamic';input.type='date';input.value='2028-01-02';document.body.append(input);window.LifetimeTimeWheel.refresh();assert.ok(trigger('#dynamic'));
});
