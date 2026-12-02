/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test harness, matching existing tests. */
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const {parseHTML}=require('../.sites-runtime/qa/node_modules/linkedom');
const exportsObject={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/report-coverage.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:exportsObject});
const {reportCoverage}=exportsObject;
const rows=reportCoverage({daily_activity:[{day:'2026-11-17',steps:0},{day:'2026-11-18',steps:null}],daily_sleep:[{day:'2026-11-17',score:0},{day:'2026-11-18',score:200}],daily_readiness:[{day:'2026-11-17',score:80},{day:'2026-11-17',score:80}]},[{day:'2026-11-18',kind:'meal'},{day:'2026-11-18',weight:55}], '2026-11-12','2026-11-18');
assert.equal(rows.length,7);assert.equal(rows[5].activity,true);assert.equal(rows[5].sleep,true);assert.equal(rows[6].activity,false);assert.equal(rows[6].sleep,false);assert.equal(rows[6].meals,true);assert.equal(rows[6].weight,true);assert.equal(reportCoverage({},[],'2026-10-20','2026-11-18').length,30);
for(const lang of ['en','zh-CN']){
 const {window,document}=parseHTML(`<html lang="${lang}"><body><div id="root"></div></body></html>`);let date,view;
 window.HealthCareBridge={selectDate:d=>date=d,view:v=>view=v};
 vm.runInNewContext(fs.readFileSync('public/report-coverage.js','utf8'),{window,document,Date});
 const root=document.getElementById('root');window.ReportCoverage.render(root,{dailyCoverage:rows,generatedAt:'2026-11-18T12:00:00Z'});
 const buttons=root.querySelectorAll('.coverage-day');assert.equal(buttons.length,7);assert.equal(buttons[6].getAttribute('aria-pressed'),'true');buttons[0].onclick();assert.equal(buttons[0].getAttribute('aria-pressed'),'true');assert.equal(buttons[6].getAttribute('aria-pressed'),'false');root.querySelector('.coverage-detail button').onclick();assert.equal(date,'2026-11-12');assert.equal(view,'data');buttons[0].onclick();buttons[5].onclick();assert.equal(root.querySelectorAll('[aria-pressed=true]').length,1);
 if(lang==='en')assert.equal(/\p{Script=Han}/u.test(root.textContent),false);
 root.replaceChildren();window.ReportCoverage.render(root,{dailyCoverage:reportCoverage({},[],'2026-10-20','2026-11-18')});assert.equal(root.querySelectorAll('.coverage-day').length,30);assert.equal(root.querySelectorAll('.has-records').length,0);assert.doesNotMatch(root.textContent,/NaN|undefined/);
}
assert.doesNotMatch(fs.readFileSync('public/report-coverage.js','utf8'),/fetch\(|localStorage|sessionStorage/);
assert.match(fs.readFileSync('public/health.html','utf8'),/report-coverage.js/);
console.log('Passed: daily presence, real zeroes, invalid/missing values, duplicate days, week/month ranges, English/Chinese calendar, repeated selection, date navigation, empty records and no extra network/storage.');
