const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict'),{test}=require('node:test');
function load(file,imports={},other={}){
 const exports={};
 vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:id=>{if(id in imports)return imports[id];throw Error('Unexpected import: '+id);},Request,Response,URL,AbortSignal,...other});
 return exports;
}
const models=load('lib/openai-model.ts');
test('all workflows share the documented flagship default and preserve overrides',()=>{
 assert.equal(models.resolveOpenAIModel(),'gpt-6.2-astra');
 assert.equal(models.resolveOpenAIModel('  '),'gpt-6.2-astra');
 assert.equal(models.resolveOpenAIModel(' gpt-6.2-sol '),'gpt-6.2-sol');
});
test('meal route sends text and a fictional image with structured output and the shared model',async()=>{
 const base='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jX8sAAAAASUVORK5CYII=';
 const env={OPENAI_API_KEY:'mock',OPENAI_MODEL:undefined};
 const inputs=[],fixture={identifiable:true,title:'Rice',kcal:260,protein:4,carbs:57,fat:1,low:220,high:300,assumptions:'Illustrative portion.'};
 const p='../../../lib/', route=load('app/api/nutrition/route.ts',{
  'cloudflare:workers':{env},[p+'oura']:{identity:async()=>({}),checkOrigin:()=>{},json:Response.json.bind(Response),failure:e=>Response.json({error:e.message},{status:400})},
  [p+'chat-context']:{responseText:x=>x.text},[p+'nutrition']:{validateNutrition:x=>x},[p+'openai-model']:models
 },{fetch:async(url,options)=>{assert.equal(url,'https://api.openai.com/v1/responses');const payload=JSON.parse(options.body);inputs.push(payload);return Response.json({text:JSON.stringify(fixture)});}});
 const send=()=>route.POST(new Request('https://example.com/api/nutrition',{method:'POST',body:JSON.stringify({text:'Example food only',image:base,language:'en'})}));
 assert.equal((await send()).status,200);
 assert.equal(inputs[0].model,'gpt-6.2-astra');
 assert.equal(inputs[0].store,false);
 assert.equal(inputs[0].text.format.strict,true);
 assert.ok(inputs[0].input[0].content.some(x=>x.type==='input_image'&&x.image_url===base));
 env.OPENAI_MODEL='gpt-6.2-sol';assert.equal((await send()).status,200);assert.equal(inputs[1].model,'gpt-6.2-sol');
});
