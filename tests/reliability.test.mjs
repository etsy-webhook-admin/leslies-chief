import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import review from '../netlify/functions/etsy-review.mjs';
import snapshot from '../netlify/functions/chief-snapshot.mjs';
import { setRuntimeEnv } from '../shared/runtime-env.mjs';
import { reviseEtsyListingJob, runEtsyPipelineJob } from '../shared/etsy-pipeline-job.mjs';

const originalFetch = globalThis.fetch;
const row = () => ({listing_id:'design-a',title:'Stored title',badge:'Art',ai_score:0,
  status:'pending',comment:'Keep note',updated_at:'2026-07-15T12:00:00Z',
  payload:{status:'pending',title:'Stored title',description:'Full description',printFileUrl:'https://example.test/art.png'}});
const request = (body) => new Request('https://chief.test/api/etsy-review',{
  method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
const json = (data,status=200) => new Response(JSON.stringify(data),{status});
function configured() { setRuntimeEnv({SUPABASE_URL:'https://db.test',SUPABASE_SERVICE_ROLE_KEY:'test-only',OPENAI_API_KEY:''}); }
test.afterEach(()=>{globalThis.fetch=originalFetch;setRuntimeEnv({SUPABASE_URL:'',SUPABASE_SERVICE_ROLE_KEY:'',OPENAI_API_KEY:''});});

test('missing storage never acknowledges a review',async()=>{
  setRuntimeEnv({SUPABASE_URL:'',SUPABASE_SERVICE_ROLE_KEY:''});
  const res=await review(request({listingId:'design-a',decision:'approved'}));
  assert.equal(res.status,503);assert.equal((await res.json()).ok,false);
});
test('malformed and unsupported decisions never write',async()=>{
  configured();globalThis.fetch=()=>{throw Error('must not fetch');};
  for(const body of [null,[],{listingId:4,decision:'approved'}, {listingId:'a',decision:'delete_all'}, {listingId:'a',decision:'approved',comment:[]}]) {
    assert.equal((await review(request(body))).status,400);
  }
});
test('review preserves canonical artwork and copy despite stale browser payload',async()=>{
  configured();let written;
  globalThis.fetch=async(url,init)=>{
    if(init.method==='PATCH'){written=JSON.parse(init.body);assert.match(url,/updated_at=eq\./);return json([{...row(),...written}]);}
    return json([row()]);
  };
  const res=await review(request({listingId:'design-a',decision:'approved',listing:{description:'stale',printFileUrl:''}}));
  assert.equal(res.status,200);assert.equal(written.payload.description,'Full description');
  assert.equal(written.payload.printFileUrl,'https://example.test/art.png');assert.equal(written.comment,'Keep note');
  assert.equal(written.payload.publisherReady,false);assert.equal(written.payload.status,'approved');
  assert.equal(Object.hasOwn(written,'title'),false);assert.equal(Object.hasOwn(written,'ai_score'),false);
});
test('an explicitly blank comment clears the saved note',async()=>{
  configured();globalThis.fetch=async(url,init)=>{
    if(init.method==='PATCH'){assert.equal(JSON.parse(init.body).comment,'');return json([row()]);}return json([row()]);
  };
  assert.equal((await review(request({listingId:'design-a',decision:'pending',comment:''}))).status,200);
});
test('deleted listing is not recreated by a stale review',async()=>{
  configured();globalThis.fetch=async(url,init)=>{assert.equal(init.method,undefined);return json([]);};
  assert.equal((await review(request({listingId:'design-a',decision:'approved'}))).status,404);
});
test('concurrent updates produce a conflict instead of success',async()=>{
  configured();globalThis.fetch=async(url,init)=>json(init.method==='PATCH'?[]:[row()]);
  assert.equal((await review(request({listingId:'design-a',decision:'approved'}))).status,409);
});
test('storage failure is returned as a failure',async()=>{
  configured();globalThis.fetch=async()=>json({},500);
  const res=await review(request({listingId:'design-a',decision:'approved'}));assert.equal(res.status,500);assert.equal((await res.json()).ok,false);
});
test('snapshot keeps older unresolved work and canonical cleared/zero fields',async()=>{
  configured();globalThis.fetch=async(url)=>{
    if(url.includes('/agent_metrics'))return json([]);
    if(url.includes('/etsy_queue'))return json([{...row(),status:'approved',comment:''},{...row(),listing_id:'older',status:'changes_requested'}]);
    return json([{payload:{listings:[{id:'design-a',status:'pending'}]}}]);
  };
  const d=await (await snapshot()).json();assert.equal(d.etsy.listings.length,2);
  assert.equal(d.etsy.listings[0].status,'approved');assert.equal(d.etsy.listings[0].comment,'');assert.equal(d.etsy.listings[0].aiScore,0);
  assert.equal(d.agents.every(a=>a.status==='Awaiting data'),true);assert.deepEqual(d.kpis,[]);
});
test('outage and unconfigured snapshots never show fabricated revenue or tasks',async()=>{
  configured();globalThis.fetch=async()=>{throw Error('offline');};
  let d=await (await snapshot()).json();assert.equal(d.backendMode,'unavailable');assert.deepEqual(d.kpis,[]);assert.deepEqual(d.quickActions,[]);
  setRuntimeEnv({SUPABASE_URL:'',SUPABASE_SERVICE_ROLE_KEY:''});d=await(await snapshot()).json();assert.equal(d.backendMode,'unconfigured');assert.deepEqual(d.kpis,[]);
});
test('revision with no AI service does not save a fake completed revision',async()=>{
  configured();globalThis.fetch=()=>{throw Error('must not write');};
  await assert.rejects(()=>reviseEtsyListingJob({id:'design-a'},'make art blue'),/not configured/);
});
test('missing evidence records a hold without modifying outstanding items',async()=>{
  configured();let writes=0;
  globalThis.fetch=async(url,init)=>{
    if(init.method==='PATCH') {assert.match(url,/listing_id=eq\./);writes++;return json([{}]);}
    if(init.method==='POST')return json([{}]);return json([]);
  };
  const batch=await runEtsyPipelineJob({trigger:'test'});assert.equal(writes,0);
  assert.equal(batch.listings.length,0);assert.equal(batch.opportunities[0].score,'Hold');
});

function browserHarness(fetch) {
  const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
  const code=source.slice(source.indexOf('const pendingReviewIds ='),source.indexOf('\nfunction handlePreviewOpen'));
  const calls={saved:0,advanced:0};
  const state={listings:[{id:'design-a',name:'Design',status:'pending'}],lastAgentRun:'before',focusLaneKey:'review'};
  const context=vm.createContext({state,structuredClone,fetch,STORAGE_KEYS:{etsyListings:'items'},
    persistState:()=>calls.saved++,renderDashboard:()=>{},renderConnectionStatus:()=>{},
    hydrateLiveSnapshot:async()=>{},advanceReviewFlow:()=>calls.advanced++,closePreviewModal:()=>{}});
  vm.runInContext(code,context);return {state,calls,run:context.performApprovalAction};
}
test('failed browser save keeps review item and does not advance',async()=>{
  const h=browserHarness(async()=>json({error:'offline'},503));await h.run('approve','design-a','note');
  assert.equal(h.state.listings[0].status,'pending');assert.equal(h.calls.saved,0);assert.equal(h.calls.advanced,0);assert.match(h.state.backendError,/not confirmed/);
});
test('browser rejects old endpoint false-success responses',async()=>{
  const h=browserHarness(async()=>json({ok:true,backendReady:false}));await h.run('approve','design-a');
  assert.equal(h.state.listings[0].status,'pending');assert.equal(h.calls.saved,0);
});
test('duplicate clicks send one save and advance once after confirmed persistence',async()=>{
  let finish,count=0;const h=browserHarness(()=>{count++;return new Promise(r=>finish=r);});
  const first=h.run('approve','design-a');await h.run('approve','design-a');
  assert.equal(count,1);assert.equal(h.state.listings[0].status,'pending');
  finish(json({ok:true,backendReady:true,listing:{id:'design-a',status:'approved'}}));await first;
  assert.equal(h.state.listings[0].status,'approved');assert.equal(h.calls.saved,1);assert.equal(h.calls.advanced,1);
});
test('retired worker deletes only CHIEF caches and never intercepts requests',async()=>{
  const events={},deleted=[];let unregistered=false;
  const context=vm.createContext({self:{addEventListener:(name,fn)=>events[name]=fn,skipWaiting:()=>{},registration:{unregister:async()=>{unregistered=true;}}},
    caches:{keys:async()=>['chief-cache-v5','another-app'],delete:async key=>deleted.push(key)}});
  vm.runInContext(readFileSync(new URL('../service-worker.js',import.meta.url),'utf8'),context);
  let pending;events.activate({waitUntil:p=>pending=p});await pending;
  assert.deepEqual(deleted,['chief-cache-v5']);assert.equal(unregistered,true);assert.equal(events.fetch,undefined);
});

test('stale browser version is rejected before any write',async()=>{
  configured();globalThis.fetch=async(url,init)=>{assert.equal(init.method,undefined);return json([row()]);};
  const res=await review(request({listingId:'design-a',decision:'approved',expectedUpdatedAt:'2026-07-01T00:00:00Z'}));
  assert.equal(res.status,409);
});
test('successful text revision preserves the original preview and labels artwork as unchecked',async()=>{
  configured();setRuntimeEnv({OPENAI_API_KEY:'test-only'});
  const original={id:'design-a',listingId:'design-a',name:'Floral mug',printFileUrl:'https://example.test/print.png',previewImage:'https://example.test/original.png',previewGallery:['https://example.test/original.png'],title:'Floral mug'};
  globalThis.fetch=async(url,init)=>{
    if(url.includes('api.openai.com'))return json({output_text:JSON.stringify({name:'Floral mug',title:'Improved title',description:'New copy',variations:[]})});
    assert.equal(init.method,'PATCH');return json([{}]);
  };
  const result=await reviseEtsyListingJob(original,'Improve the description');
  assert.equal(result.listing.printFileUrl,original.printFileUrl);assert.equal(result.listing.title,'Improved title');assert.equal(result.listing.previewImage,original.previewImage);
  assert.equal(result.listing.revisionScope,'listing_text_only');assert.match(result.listing.revisionSummary,/not been regenerated/);
});
test('AI failure cannot return a fallback revision marked as applied',async()=>{
  configured();setRuntimeEnv({OPENAI_API_KEY:'test-only'});
  globalThis.fetch=async(url)=>{assert.ok(url.includes('api.openai.com'));return json({error:'unavailable'},503);};
  await assert.rejects(()=>reviseEtsyListingJob({id:'design-a'},'Change artwork'),/not completed/);
});

