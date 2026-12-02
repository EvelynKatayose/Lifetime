/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS test harness. */
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
function load(file,imports={},extras={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:id=>{if(!(id in imports))throw Error('Unexpected import '+id);return imports[id];},Error,Response,Request,URL,URLSearchParams,TextDecoder,Uint8Array,AbortSignal,...extras});return exports;}
const errors=load('lib/oura-errors.ts');
(async()=>{
 for(const [body,code] of [[{title:'Missing Scopes'},'missing_scopes'],[{error:'invalid_scope'},'missing_scopes'],[{title:'Expired Token'},'expired_token'],[{title:'Token Already Used Or Revoked'},'revoked_token'],[{error:'invalid_token'},'invalid_token'],[{error:'unauthorized_client'},'unauthorized_client']]){
  const r=errors.classifyOuraError(401,{...body,detail:'Bearer PRIVATE_TOKEN secret@example.com',access_token:'SECRET'});assert.equal(r.errorCode,code);assert.equal(r.status,'auth_error');assert.doesNotMatch(JSON.stringify(r),/PRIVATE|SECRET|example.com/);
 }
 const unknown=errors.classifyOuraError(401,{title:'Private secret@example.com',detail:'Missing Scopes: SECRET'});assert.equal(unknown.errorCode,'unauthorized_unknown');assert.doesNotMatch(JSON.stringify(unknown),/SECRET|example/);
 assert.equal(errors.classifyOuraError(403,{}).errorCode,'forbidden_unknown');assert.equal(errors.classifyOuraError(429,{}).status,'rate_limited');
 const malformed=await errors.safeOuraError(new Response('<html>private</html>',{status:401}));assert.equal(malformed.errorCode,'unauthorized_unknown');
 const oversized=await errors.safeOuraError(Response.json({title:'Missing Scopes',detail:'SECRET'.repeat(4000)},{status:401}));assert.equal(oversized.errorCode,'unauthorized_unknown');
 let saved=[],healthWrites=0,refreshing=false;
 const route=load('app/api/oura/sync/route.ts',{
  '../../../../lib/oura-errors':errors,
  '../../../../lib/latest-heart':{recentHeart:async()=>({checks:[],samples:[]}),mergeHeart:x=>x},
  '../../../../lib/oura':{identity:async()=>'test',connection:async()=>({}),checkOrigin:()=>{},json:(v,s)=>Response.json(v,{status:s||200}),failure:()=>Response.json({error:'failed'},{status:400}),accessToken:async()=>{if(refreshing)throw Error('授权正在刷新，请稍后重试');return 'synthetic-test-token';}},
  '../../../../lib/health':{RESOURCES:['daily_resilience'],range:()=>({start:'2026-11-01',end:'2026-11-18'}),saveStatus:async(...v)=>saved.push(v),saveHealth:async()=>healthWrites++}
 },{fetch:async()=>Response.json({title:'Missing Scopes',detail:'PRIVATE_TOKEN required scope internal_secret'},{status:401})});
 const request=()=>new Request('http://127.0.0.1/api/oura/sync',{method:'POST',body:JSON.stringify({resource:'daily_resilience',days:30})});
 const rejected=await (await route.POST(request())).json();assert.equal(rejected.errorCode,'missing_scopes');assert.equal(rejected.status,'auth_error');assert.equal(healthWrites,0);assert.doesNotMatch(JSON.stringify(saved),/PRIVATE|internal_secret/);
 refreshing=true;saved=[];const pending=await (await route.POST(request())).json();assert.equal(pending.status,'refreshing');assert.equal(pending.retryAfterSeconds,60);assert.equal(saved[0][2],'refreshing');assert.equal(healthWrites,0);
 console.log('Passed: allowlisted error classification, no raw error/credential persistence, bounded malformed/oversized response fallback, 401 route diagnostics, pending refresh classification and retained health records.');
})().catch(e=>{console.error(e);process.exit(1)});
