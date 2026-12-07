import test from 'node:test';import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';import {PGlite} from '@electric-sql/pglite';
import {createHash,createHmac} from 'node:crypto';
import {databaseTarget} from '../worker/src/database-target.js';
import {eligibleDeliverySnapshot} from '../worker/src/delivery-source-orders.js';
import {deliveryEvents} from '../worker/src/delivery-events.js';
import {notifyDelivery} from '../worker/src/delivery-notifications.js';
const host='ep-lingering-sun-bekugkhi.c-9.us-east-2.aws.neon.tech',env={EXPECTED_NEON_HOST:host,EXPECTED_NEON_ROLE:'cc_worker',EXPECTED_DELIVERY_NEON_ROLE:'cc_delivery_bridge',DATABASE_URL:'postgresql://cc_worker:fixture@'+host+'/neondb',DELIVERY_DATABASE_URL:'postgresql://cc_delivery_bridge:fixture@'+host+'/neondb'};
test('Cake browser and internal source roles cannot borrow owner, foreign-host or wrong-database connections',()=>{
 assert.equal(databaseTarget(env),env.DATABASE_URL);assert.equal(databaseTarget(env,true),env.DELIVERY_DATABASE_URL);
 for(const patch of [{DELIVERY_DATABASE_URL:undefined},{EXPECTED_DELIVERY_NEON_ROLE:'cc_worker'},{DELIVERY_DATABASE_URL:env.DATABASE_URL},{DELIVERY_DATABASE_URL:env.DELIVERY_DATABASE_URL.replace(host,'other.neon.tech')},{DELIVERY_DATABASE_URL:env.DELIVERY_DATABASE_URL.replace('/neondb','/otherdb')}])assert.throws(()=>databaseTarget({...env,...patch},true));
 assert.equal(databaseTarget({...env,DELIVERY_DATABASE_URL:undefined}),env.DATABASE_URL,'Normal API never depends on a bridge credential');
});
test('proposed Cake bridge grants/RLS allow signed callbacks and immutable car lookup while blocking normal-user forgery and financial/order writes',async()=>{
 const db=new PGlite(),id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',shop='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',job='cccccccc-cccc-4ccc-8ccc-cccccccccccc',live='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
 try{
  for(const name of (await readdir(new URL('../neon/migrations/',import.meta.url))).filter(x=>/^\d{3}_.*\.sql$/.test(x)).sort())await db.exec(await readFile(new URL('../neon/migrations/'+name,import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../docs/release/delivery-source-quote-schema.PROPOSED.sql',import.meta.url),'utf8'));
  await db.exec('CREATE ROLE neondb_owner NOLOGIN; CREATE ROLE cc_worker LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS; CREATE ROLE cc_delivery_bridge LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS; GRANT USAGE ON SCHEMA public TO cc_worker; GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA public TO cc_worker');
  await db.query("INSERT INTO cc_shops(id,owner_subject,name,area,approved) VALUES($1,'owner','TEST car bakery','TEST',true)",[shop]);
  for(const [order,synthetic] of [[id,true],[live,false]]){
   await db.query("INSERT INTO cc_orders(id,order_number,shop_id,customer_subject,customer_name,customer_phone,area,fulfillment_type,subtotal_cents,delivery_cents,total_cents,test_order) VALUES($1,$2,$3,'buyer','TEST buyer','0000000000','TEST','delivery',100,20,120,$4)",[order,'TEST-'+order,shop,synthetic]);
   for(const status of ['accepted','preparing','out_for_delivery'])await db.query('UPDATE cc_orders SET status=$2 WHERE id=$1',[order,status]);
   await db.query("INSERT INTO cc_delivery_quotes(order_id,pickup_lat,pickup_lon,dropoff_lat,dropoff_lon,route_distance_m,weight_grams,fee_cents,payout_cents,payment_verified,dispatch_ready,approved_at,approved_by) VALUES($1,-27,30,-28,31,1000,1000,20,10,true,true,now(),'TEST reviewed quote')",[order]);
  }
  const actualDatabase=(await db.query('SELECT current_database() AS name')).rows[0].name;
  let plan=await readFile(new URL('../docs/release/cake-delivery-bridge-runtime.PROPOSED.sql',import.meta.url),'utf8');assert.match(plan,/current_database\(\)<>'neondb'/);
  // Only the explicit database-name guard is adapted to this disposable PGlite
  // database. The real migration remains pinned to neondb and the QA branch.
  plan=plan.replace("current_database()<>'neondb'",`current_database()<>'${actualDatabase}'`);await db.exec(plan);
  await db.exec('SET ROLE cc_delivery_bridge');await db.query("SELECT set_config('app.current_subject','',false)");
  assert.equal((await db.query('SELECT count(*)::int n FROM cc_orders')).rows[0].n,1,'Bridge cannot read non-test orders');
  assert.equal((await db.query('SELECT count(*)::int n FROM cc_admins')).rows[0].n,0);
  const snapshot=await eligibleDeliverySnapshot({NEON_AUTH_URL:'https://cake-auth.example.test/neondb/auth'},async(_,fn)=>fn(db),id);assert.equal(snapshot.status,200);assert.equal((await snapshot.json()).delivery.required_vehicle,'car');
  for(const [table,permission] of [['cc_orders','UPDATE'],['cc_orders','DELETE'],['cc_delivery_quotes','INSERT'],['cc_delivery_quotes','UPDATE'],['cc_commission_entries','INSERT'],['cc_admins','UPDATE']])assert.equal((await db.query('SELECT has_table_privilege(current_user,$1,$2) AS allowed',[table,permission])).rows[0].allowed,false,table+' '+permission);
  const secret='TEST-callback-private-credential-at-least32bytes',payload=JSON.stringify({version:1,event_id:'dddddddd-dddd-4ddd-8ddd-dddddddddddd',sequence:'1',source_order_id:id,job_id:job,status:'assigned',occurred_at:new Date().toISOString()}),timestamp=String(Math.floor(Date.now()/1000));
  const canonical=['konexa-delivery-events-v1','POST','/internal/delivery/events','cake',timestamp,createHash('sha256').update(payload).digest('hex')].join('\n');
  const request=new Request('https://cake-api.example/internal/delivery/events',{method:'POST',body:payload,headers:{'x-konexa-source':'cake','x-konexa-delivery-timestamp':timestamp,'x-konexa-delivery-signature':'v1='+createHmac('sha256',secret).update(canonical).digest('hex')}});
  let bridgeFailure;const bridgeDb=async(_,fn)=>fn({query:async(...args)=>{try{return await db.query(...args);}catch(error){bridgeFailure=error;throw error;}}});
  assert.equal((await deliveryEvents(request,{DELIVERY_CALLBACKS_ENABLED:'true',DELIVERY_CALLBACK_SECRET:secret},bridgeDb)).status,200,bridgeFailure?.message);
  await assert.rejects(db.query("INSERT INTO cc_notifications(recipient_subject,order_id,kind,title,body) VALUES('outsider',$1,'order_status','Delivery update','Delivery status: assigned')",[id]),/row-level security/);
  await db.exec('RESET ROLE; SET ROLE cc_worker');await db.query("SELECT set_config('app.current_subject','owner',false)");
  assert.equal((await db.query('SELECT status FROM cc_delivery_state WHERE order_id=$1',[id])).rows[0].status,'assigned');
  assert.equal((await db.query('SELECT count(*)::int n FROM cc_delivery_quotes')).rows[0].n,2,'Owner sees only quotes through its own order relationship');
  await assert.rejects(db.query("INSERT INTO cc_delivery_state(order_id,job_id,sequence,status,occurred_at) VALUES($1,$2,2,'delivered',now())",[id,job]),/permission denied/);
  await db.query("INSERT INTO cc_delivery_dispatches(order_id,job_id,intake_status) VALUES($1,$2,'assigned')",[id,job]);await notifyDelivery(db,id,'assigned');
  await db.exec('RESET ROLE');assert.equal((await db.query('SELECT count(*)::int n FROM cc_notifications WHERE order_id=$1',[id])).rows[0].n,4);
  assert.deepEqual((await db.query('SELECT status,total_cents FROM cc_orders WHERE id=$1',[id])).rows[0],{status:'out_for_delivery',total_cents:120});
 }finally{await db.close();}
});
