import test from "node:test";
import assert from "node:assert/strict";
import {screen,economics} from "../shared/etsy-research.mjs";
import {runEtsyPipelineJob} from "../shared/etsy-pipeline-job.mjs";
import {setRuntimeEnv} from "../shared/runtime-env.mjs";

const date=new Date().toISOString();
const fixture=()=>({
  query:"test worksheet",buyer:"test buyer",problem:"missed tasks",gap:"automatic reset",
  observed:date,sourceType:"Etsy Marketplace Insights",source:"synthetic fixture",searches:900,listings:100,type:"digital",
  sample:Array.from({length:10},(_,i)=>({url:"https://www.etsy.com/listing/"+(100+i),solves:i<2,note:"fixture only"})),
  cost:{price:1000,shippingPaid:0,production:0,postage:0,labor:50,support:25,returns:25,ads:0,
    other:0,taxCollected:0,setup:10000,discountPct:20,recoveryOrders:25,basis:"fixture only",checked:date}
});
const final=()=>({
  title:"Test routine worksheet",description:"Test download",mechanism:"reset button",demonstration:"show reset",
  objection:"offline access",channel:"organic search",experiment:"compare covers",version:"rev1",reviewed:date,
  reviewer:"test reviewer",images:["https://example.test/front","https://example.test/detail"],category:"Templates",
  tags:Array.from({length:13},(_,i)=>"tag "+i),
  tests:Object.fromEntries("rights delivery buyerTask edgeCase mobileCrop proof copyMatch marketing".split(" ")
    .map(k=>[k,{pass:true,version:"rev1",evidence:"test record "+k}]))
});
test("one unit fees, discount, advertising and setup recovery",()=>{
  const {base,stress}=economics(fixture().cost);
  assert.equal(base.contribution,760);
  assert.equal(stress.contribution,459);
  assert.equal(stress.breakEven,22);
});
for (const [name,mutate] of Object.entries({
  stale:r=>r.observed="2020-01-01T00:00:00Z",future:r=>r.observed="2099-01-01T00:00:00Z",
  duplicate:r=>r.sample[0]=r.sample[1],crowded:r=>r.sample[2].solves=true,
  sparse:r=>r.searches=50,supply:r=>r.listings=1000,loss:r=>r.cost.labor=810,
  missing:r=>delete r.cost.support,physical:r=>r.type="physical",setup:r=>r.cost.recoveryOrders=21
})) test("hold "+name,()=>{const r=fixture();mutate(r);assert.equal(screen(r).rank,0);});

const original=globalThis.fetch;
test.afterEach(()=>{globalThis.fetch=original});
function mock(rows,reply,history=[]) {
  setRuntimeEnv({SUPABASE_URL:"https://db.test",SUPABASE_SERVICE_ROLE_KEY:"fake",
    ETSY_RESEARCH_JSON:JSON.stringify(rows),OPENAI_API_KEY:"fake"});
  const requests=[];
  globalThis.fetch=async(url,init)=>{
    const body=init.body && JSON.parse(init.body);
    requests.push({url,method:init.method,body});
    if(url.includes("api.openai.com"))return reply ? Response.json({output_text:JSON.stringify(reply)}) : new Response("",{status:503});
    return Response.json(body ? [body] : history);
  };
  return requests;
}
const audit={thumbnail:"visible",hierarchy:"clear",contrast:"readable",accuracy:"matches",marketing:"buyer fit",fix:"none",pass:true};
test("dashboard cannot supply its own approval evidence",async()=>{
  const requests=mock([]);
  const out=await runEtsyPipelineJob({research:[fixture()]});
  assert.equal(out.listings.length,0);assert.equal(requests.length,1);
});
test("three concepts stay out of approvals",async()=>{
  const ideas=["abc","xyz","qrs"].map(x=>({...final(),title:x,mechanism:x}));
  mock([fixture()],{ideas});
  const out=await runEtsyPipelineJob();
  assert.equal(out.topProducts.length,3);assert.equal(out.listings.length,0);
  assert.match(out.topProducts[0].visual,/Day 30/);
});
test("AI outage cannot manufacture listings",async()=>{
  const requests=mock([fixture()]);
  await assert.rejects(runEtsyPipelineJob(),/503/);
  assert.ok(requests.every(x=>!x.url.includes("db.test") || !x.method));
});
test("dated product proof must match revision",async()=>{
  const d=final();d.tests.edgeCase.version="old";
  mock([{...fixture(),final:d}],audit);
  assert.equal((await runEtsyPipelineJob()).listings.length,0);
});
test("gallery failure blocks approval and returns feedback",async()=>{
  mock([{...fixture(),final:final()}],{...audit,pass:false,fix:"increase contrast"});
  const out=await runEtsyPipelineJob();
  assert.match(out.opportunities[0].reason,/increase contrast/);assert.equal(out.listings.length,0);
});
test("review submits real gallery inputs and only inserts pending rows",async()=>{
  const requests=mock([{...fixture(),final:final()}],audit);
  const out=await runEtsyPipelineJob();
  assert.equal(requests[1].body.input[1].content[1].image_url,final().images[0]);
  assert.equal(out.listings[0].publisherReady,false);
  assert.equal(requests[2].body[0].status,"pending");
  assert.ok(requests.every(x=>!x.method||x.method==="POST"));
});
test("prior title prevents repeat",async()=>{
  mock([{...fixture(),final:final()}],audit,[{title:final().title}]);
  assert.equal((await runEtsyPipelineJob()).listings.length,0);
});

import review from "../netlify/functions/etsy-review.mjs";
for (const [name,status,decision,change,expected] of [
  ["valid owner review","pending","approved",()=>{},200],
  ["revision","pending","approved",p=>delete p.research,409],
  ["changed product","pending","approved",p=>p.finalAssetPack="rev2",409],
  ["expired observation","approved","ready_to_publish",p=>p.research.observed="2020-01-01",409],
  ["missing design check","approved","ready_to_publish",p=>p.research.audit.pass=false,409],
  ["skip owner approval","pending","ready_to_publish",()=>{},409],
  ["skip ready","approved","published",()=>{},409],
  ["request changes","approved","changes_requested",()=>{},200],
  ["ready after approval","approved","ready_to_publish",()=>{},200]
]) test("review gate "+name, async()=>{
  const listingId="etsy-research-example";
  const payload={finalAssetPack:"rev1",research:{version:"rev1",audit:{...audit},observed:date,reviewed:date}};
  change(payload);
  const calls=mock([],null,[{listing_id:listingId,status,payload,updated_at:date}]);
  const response=await review(new Request("https://test.invalid/api/etsy-review",{
    method:"POST",body:JSON.stringify({listingId,decision,listing:{research:{audit:{pass:true}}}})}));
  assert.equal(response.status,expected);
  assert.equal(calls.length,expected===200?2:1);
  if(decision==="changes_requested")assert.equal(calls[1].body.payload.research,undefined);
});
