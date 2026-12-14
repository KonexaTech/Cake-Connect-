import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac,createHash} from 'node:crypto';
import {deliveryProof} from '../worker/src/delivery-proofs.js';
import {deliveryTracking,validatedCourierLocation,deliveryCapabilities} from '../worker/src/delivery-dispatch.js';
import {deliveryRequest,privateAccessReady} from '../worker/src/delivery-client.js';
const id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',job='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const env={DELIVERY_SOURCE_LOOKUP_ENABLED:'true',DELIVERY_LOOKUP_TOKEN:'TEST-look-up-secret-not-a-live-key-32bytes',DELIVERY_DISPATCH_ENABLED:'true',DELIVERY_SOURCE_PROOFS_ENABLED:'true',DELIVERY_SOURCE_TRACKING_ENABLED:'true',DELIVERY_SERVICE_URL:'https://konexa-delivery-private-staging.pages.dev',DELIVERY_INTAKE_SECRET:'TEST-signing-secret-not-a-live-key-32bytes',DELIVERY_CF_ACCESS_CLIENT_ID:'TEST-service-client-id',DELIVERY_CF_ACCESS_CLIENT_SECRET:'TEST-service-client-secret',DELIVERY_ACCESS_EXPIRES_AT:new Date(Date.now()+3600000).toISOString()};
const request=(body='{}')=>new Request('https://cake-connect-neon-staging.pages.dev/api/owner/orders/'+id+'/delivery-code',{method:'POST',body});
const row={customer_subject:'buyer',owner_subject:'owner',test_order:true,approved:true,fulfillment_type:'delivery',status:'out_for_delivery',delivery_status:'assigned',job_id:job};
function database(overrides={}){return async(_,fn)=>fn({query:async(sql,parameters)=>{assert.equal(parameters[0],id);return {rows:[{...row,...overrides}]};}});}
function signed(options,path,domain,payload){
 assert.deepEqual(JSON.parse(options.body),payload);assert.equal(options.headers['x-konexa-source'],'cake');
 assert.equal(options.headers['CF-Access-Client-Id'],env.DELIVERY_CF_ACCESS_CLIENT_ID);assert.equal(options.headers['CF-Access-Client-Secret'],env.DELIVERY_CF_ACCESS_CLIENT_SECRET);
 assert.equal(options.redirect,'manual');assert.ok(options.signal instanceof AbortSignal);
 assert.equal(Object.hasOwn(options.headers,'authorization'),false);assert.equal(Object.hasOwn(options.headers,'cookie'),false);
 const canonical=[domain,'POST',path,'cake',options.headers['x-konexa-timestamp'],createHash('sha256').update(options.body).digest('hex')].join('\n');
 assert.equal(options.headers['x-konexa-signature'],'v1='+createHmac('sha256',env.DELIVERY_INTAKE_SECRET).update(canonical).digest('hex'));
}
test('Cake pickup/customer proofs authorize exact existing party and stage, preserve leading-zero six-digit codes and never send browser identity',async t=>{
 let calls=0;
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  calls++;const purpose=JSON.parse(options.body).purpose;
  assert.equal(url,env.DELIVERY_SERVICE_URL+'/v1/delivery/source-verification');
  signed(options,'/v1/delivery/source-verification','konexa-delivery-proof-v1',{version:1,source_order_id:id,purpose});
  return Response.json({pin:'001234',purpose,expires_in:900});
 });
 for(const [purpose,subject] of [['collection','buyer'],['collection','outsider'],['handover','owner'],['handover','admin']])assert.equal((await deliveryProof(request(),env,database(),id,subject,purpose)).status,404);
 for(const overrides of [{test_order:false},{approved:false},{fulfillment_type:'pickup'},{status:'pending'},{job_id:null},{delivery_status:'searching'},{delivery_status:'delivered'}])assert.equal((await deliveryProof(request(),env,database(overrides),id,'owner','collection')).status,409);
 assert.equal((await deliveryProof(request(),env,database(),id,'buyer','handover')).status,409);
 for(const body of ['[]','null','{"job_id":"forged"}','{"purpose":"handover"}','{"pin":"123456"}','x'.repeat(129)])assert.equal((await deliveryProof(request(body),env,database(),id,'owner','collection')).status,400);
 assert.equal(calls,0);
 const pickup=await deliveryProof(request(),env,database(),id,'owner','collection');assert.equal(pickup.status,200);assert.equal(pickup.headers.get('cache-control'),'no-store');assert.deepEqual(await pickup.json(),{pin:'001234',purpose:'collection',expires_in:900});
 const handover=await deliveryProof(request(),env,database({delivery_status:'enroute'}),id,'buyer','handover');assert.equal(handover.status,200);assert.equal(calls,2);
});
test('Cake proof refuses malformed responses, expiry/missing private credentials, disabled flags and backend failures without persisting/retrying codes',async t=>{
 let calls=0,result; t.mock.method(globalThis,'fetch',async()=>{calls++;if(result instanceof Error)throw result;return result;});
 for(const patch of [{DELIVERY_SOURCE_PROOFS_ENABLED:'false'},{DELIVERY_CF_ACCESS_CLIENT_SECRET:''},{DELIVERY_ACCESS_EXPIRES_AT:new Date(0).toISOString()},{DELIVERY_INTAKE_SECRET:'short'}])assert.equal((await deliveryProof(request(),{...env,...patch},database(),id,'owner','collection')).status,503);
 assert.equal(calls,0);
 for(const payload of [{pin:'1234',purpose:'collection',expires_in:900},{pin:123456,purpose:'collection',expires_in:900},{pin:'123456',purpose:'handover',expires_in:900},{pin:'123456',purpose:'collection',expires_in:901}]){result=Response.json(payload);assert.equal((await deliveryProof(request(),env,database(),id,'owner','collection')).status,502);}
 result=Response.json({error:'already_issued'},{status:409});assert.equal((await deliveryProof(request(),env,database(),id,'owner','collection')).status,409);
 result=Error('TEST private key and hostname');const failed=await deliveryProof(request(),env,database(),id,'owner','collection');assert.equal(failed.status,503);assert(!JSON.stringify(await failed.json()).includes('private key'));assert.equal(calls,6,'No implicit retry after a possibly issued proof');
});
test('Cake tracking reveals only fresh bounded courier GPS to the actual test-order customer or shop after collection',async t=>{
 let calls=0;const location={latitude:-27.75,longitude:30.03,accuracy_m:8,observed_at:new Date().toISOString()};
 t.mock.method(globalThis,'fetch',async(url,options)=>{calls++;assert.equal(url,env.DELIVERY_SERVICE_URL+'/v1/delivery/source-tracking');signed(options,'/v1/delivery/source-tracking','konexa-delivery-tracking-v1',{version:1,source_order_id:id});return Response.json({location});});
 const local=(party,status='enroute')=>async(_,fn)=>fn({query:async(sql)=>({rows:[sql.includes('EXISTS')?party:{job_id:job,status,occurred_at:new Date().toISOString()}]})});
 assert.equal((await deliveryTracking(env,local(null),id,'outsider')).status,404);assert.equal(calls,0);
 for(const [party,status] of [[row,'assigned'],[{...row,customer_subject:'other',owner_subject:'other',admin:true},'enroute'],[{...row,test_order:false},'enroute'],[{...row,approved:false},'enroute']])assert.equal((await (await deliveryTracking(env,local(party,status),id,'buyer')).json()).delivery.courier_location,null);
 assert.equal(calls,0);
 const tracked=await deliveryTracking(env,local(row),id,'buyer');assert.equal(tracked.headers.get('cache-control'),'no-store');assert.deepEqual((await tracked.json()).delivery.courier_location,location);assert.equal(calls,1);
 for(const patch of [{latitude:91},{longitude:181},{accuracy_m:101},{observed_at:new Date(Date.now()-91000).toISOString()},{observed_at:new Date(Date.now()+10000).toISOString()},{pin:'secret'}])assert.equal(validatedCourierLocation({...location,...patch}),null);
 assert.equal((await (await deliveryTracking({...env,DELIVERY_SOURCE_TRACKING_ENABLED:'false'},local(row),id,'buyer')).json()).delivery.courier_location,null);assert.equal(calls,1);
});
test('Cake private transport pins signing domains, bounds acknowledgements and refuses expired Access without public fallback',async t=>{
 assert.equal(privateAccessReady({...env,DELIVERY_SERVICE_URL:env.DELIVERY_SERVICE_URL+'/',DELIVERY_CF_ACCESS_CLIENT_SECRET:''}),false);
 assert.equal(deliveryCapabilities({...env,DELIVERY_SOURCE_PROOFS_ENABLED:'false'}).verification_enabled,false);
 await assert.rejects(deliveryRequest(env,'/v1/delivery/source-tracking','konexa-delivery-proof-v1',{}),/protocol/);
 let calls=0;t.mock.method(globalThis,'fetch',async()=>{calls++;return new Response('x'.repeat(4097),{headers:{'content-type':'application/json'}});});
 await assert.rejects(deliveryRequest(env,'/v1/delivery/source-tracking','konexa-delivery-tracking-v1',{version:1,source_order_id:id}),/Unbounded/);assert.equal(calls,1);
});

test('Cake car proof adapter uses existing SQL participants, pinned dispatch and immutable approved quote without rewriting source records',async t=>{
 const {PGlite}=await import('@electric-sql/pglite');const {readdir,readFile}=await import('node:fs/promises');
 const {eligibleDeliverySnapshot}=await import('../worker/src/delivery-source-orders.js');
 const db=new PGlite(),shop='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';const withDb=async(_,fn)=>fn(db);
 try{
  for(const name of (await readdir(new URL('../neon/migrations/',import.meta.url))).filter(x=>/^\d{3}_.*\.sql$/.test(x)).sort())await db.exec(await readFile(new URL('../neon/migrations/'+name,import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../docs/release/delivery-source-quote-schema.PROPOSED.sql',import.meta.url),'utf8'));
  await db.query("INSERT INTO cc_shops(id,owner_subject,name,area,approved) VALUES($1,'owner','TEST bakery','TEST',true)",[shop]);
  await db.query("INSERT INTO cc_orders(id,order_number,shop_id,customer_subject,customer_name,customer_phone,area,fulfillment_type,subtotal_cents,delivery_cents,total_cents,test_order) VALUES($1,'TEST-CAR',$2,'buyer','TEST buyer','0000000000','TEST','delivery',100,20,120,true)",[id,shop]);
  for(const status of ['accepted','preparing','out_for_delivery'])await db.query('UPDATE cc_orders SET status=$2 WHERE id=$1',[id,status]);
  await db.query("INSERT INTO cc_delivery_quotes(order_id,pickup_lat,pickup_lon,dropoff_lat,dropoff_lon,route_distance_m,weight_grams,fee_cents,payout_cents,payment_verified,dispatch_ready,approved_at,approved_by) VALUES($1,-27,30,-28,31,1000,1000,20,10,true,true,now(),'TEST approved fixture')",[id]);
  await db.query("INSERT INTO cc_delivery_dispatches(order_id,job_id,intake_status) VALUES($1,$2,'assigned')",[id,job]);
  let calls=0;t.mock.method(globalThis,'fetch',async(url,options)=>{
   calls++;signed(options,'/v1/delivery/source-verification','konexa-delivery-proof-v1',{version:1,source_order_id:id,purpose:'collection'});
   const snapshot=await eligibleDeliverySnapshot({...env,NEON_AUTH_URL:'https://cake-auth.example.test/neondb/auth'},withDb,id);assert.equal(snapshot.status,200);
   const data=(await snapshot.json()).delivery;assert.equal(data.required_vehicle,'car');assert.equal(data.source_app,'cake');assert.equal(data.shop_subject,'cake:https://cake-auth.example.test:owner');assert.equal(data.customer_subject,'cake:https://cake-auth.example.test:buyer');assert.equal(data.shop_name,'TEST bakery');assert.equal(Object.hasOwn(data,'pickup_address'),false);assert.equal(data.weight_grams,1000);assert.equal(data.fee_cents,20);assert.equal(data.payout_cents,10);
   return Response.json({pin:'000123',purpose:'collection',expires_in:900});
  });
  assert.equal((await deliveryProof(request(),env,withDb,id,'buyer','collection')).status,404);assert.equal(calls,0);
  const proof=await deliveryProof(request(),env,withDb,id,'owner','collection');assert.equal(proof.status,200);assert.equal((await proof.json()).pin,'000123');assert.equal(calls,1);
  assert.deepEqual((await db.query('SELECT status,subtotal_cents,delivery_cents,total_cents FROM cc_orders WHERE id=$1',[id])).rows[0],{status:'out_for_delivery',subtotal_cents:100,delivery_cents:20,total_cents:120});
  assert.equal((await db.query('SELECT count(*)::int n FROM cc_delivery_dispatches')).rows[0].n,1);
  await assert.rejects(db.query('UPDATE cc_delivery_quotes SET fee_cents=21 WHERE order_id=$1',[id]),/immutable/);
 }finally{await db.close();}
});


test('Cake outgoing private binding stays pinned to Delivery origin and never falls back to public HTTP or borrows Access credentials',async t=>{
 let boundCalls=0,publicCalls=0;t.mock.method(globalThis,'fetch',async()=>{publicCalls++;throw Error('Public fallback forbidden');});
 const bound={...env,DELIVERY_CF_ACCESS_CLIENT_ID:undefined,DELIVERY_CF_ACCESS_CLIENT_SECRET:undefined,DELIVERY_ACCESS_EXPIRES_AT:undefined,DELIVERY_API:{fetch:async request=>{
  boundCalls++;assert.equal(request.url,env.DELIVERY_SERVICE_URL+'/v1/delivery/source-tracking');assert.equal(request.headers.get('cf-access-client-id'),null);assert.equal(request.headers.get('cf-access-client-secret'),null);assert.equal(request.headers.get('x-konexa-source'),'cake');assert.deepEqual(await request.json(),{version:1,source_order_id:id});return Response.json({location:null});
 }}};
 assert.equal(privateAccessReady(bound),true);
 assert.equal((await deliveryRequest(bound,'/v1/delivery/source-tracking','konexa-delivery-tracking-v1',{version:1,source_order_id:id})).status,200);assert.equal(boundCalls,1);assert.equal(publicCalls,0);
 await assert.rejects(deliveryRequest({...bound,DELIVERY_SERVICE_URL:'https://other.example'},'/v1/delivery/source-tracking','konexa-delivery-tracking-v1',{version:1,source_order_id:id}),/Private delivery access|binding origin/);assert.equal(boundCalls,1);assert.equal(publicCalls,0);
});
