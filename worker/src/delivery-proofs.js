import {deliveryCapabilities} from './delivery-dispatch.js';
import {deliveryRequest} from './delivery-client.js';
const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});
// No PIN is generated or persisted here. Only the authorized source party can
// ask Delivery to issue its own proof for this exact existing order snapshot.
export async function deliveryProof(request,env,withDb,id,subject,purpose){
 if(!['collection','handover'].includes(purpose))return json({error:'Invalid verification purpose'},400);
 if(!deliveryCapabilities(env).verification_enabled)return json({error:'Delivery verification unavailable'},503);
 try{
  if(new URL(request.url).search)return json({error:'Invalid verification request'},400);
  const reader=request.body?.getReader();let bytes=new Uint8Array();
  if(!reader)return json({error:'Send an empty JSON object'},400);
  try{for(;;){const {done,value}=await reader.read();if(done)break;if(bytes.length+value.length>128){await reader.cancel();return json({error:'Send an empty JSON object'},400);}const next=new Uint8Array(bytes.length+value.length);next.set(bytes);next.set(value,bytes.length);bytes=next;}}finally{reader.releaseLock();}
  let body;try{body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{return json({error:'Send an empty JSON object'},400);}
  if(!body||Array.isArray(body)||typeof body!=='object'||Object.keys(body).length)return json({error:'Send an empty JSON object'},400);
  const order=await withDb(env,async db=>(await db.query(`SELECT o.customer_subject,o.test_order,o.fulfillment_type,o.status,s.owner_subject,s.approved,
    COALESCE(st.job_id,d.job_id) AS job_id,COALESCE(st.status,d.intake_status) AS delivery_status
    FROM cc_orders o JOIN cc_shops s ON s.id=o.shop_id
    LEFT JOIN cc_delivery_dispatches d ON d.order_id=o.id LEFT JOIN cc_delivery_state st ON st.order_id=o.id WHERE o.id=$1`,[id])).rows[0]);
  if(!order||(purpose==='collection'?order.owner_subject:order.customer_subject)!==subject)return json({error:'Order not found'},404);
  const stage=purpose==='collection'?['assigned','ready']:['enroute'];
  if(order.test_order!==true||order.approved!==true||order.fulfillment_type!=='delivery'||!['ready_for_collection','out_for_delivery'].includes(order.status)||!order.job_id||!stage.includes(order.delivery_status))return json({error:'Waiting for the assigned driver and correct verification stage'},409);
  const response=await deliveryRequest(env,'/v1/delivery/source-verification','konexa-delivery-proof-v1',{version:1,source_order_id:id,purpose});
  if(response.status!==200)return json({error:'Verification unavailable or already issued; ask the delivery administrator to review a lost code'},response.status===409?409:503);
  const result=response.body;
  if(!result||typeof result.pin!=='string'||!/^\d{6}$/.test(result.pin)||result.purpose!==purpose||result.expires_in!==900)return json({error:'Invalid delivery verification response'},502);
  return json({pin:result.pin,purpose,expires_in:900});
 }catch{return json({error:'Delivery verification unavailable; do not guess or reuse a code'},503);}
}
