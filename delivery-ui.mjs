// Delivery proofs stay in the current screen only; no storage, logging, retries
// or background location cache. The server enforces party, job and stage.
export function installDeliveryControls({api,role}){
 const $=id=>document.getElementById(id),order=$('orderId');
 if(!['customer','owner'].includes(role)||!order||!$('deliveryCode'))return {clear(){},refreshCapabilities:async()=>{},revision:()=>0,current:()=>false,showTracking(){}};
 let epoch=0,capabilities={},codeTimer=null,locationTimer=null,trackingOrder=null,locationBusy=false;
 const current=(revision,id)=>revision===epoch&&order.value.trim()===id;
 function clearCode(){if(codeTimer!==null)clearTimeout(codeTimer);codeTimer=null;$('deliveryCodeValue').textContent='';$('deliveryCodeStatus').textContent='';}
 function clearLocation(){if(locationTimer!==null)clearTimeout(locationTimer);locationTimer=null;trackingOrder=null;if($('courierLocation'))$('courierLocation').textContent='';if($('courierMap')){$('courierMap').hidden=true;$('courierMap').removeAttribute('href');}}
 function clear(){epoch++;capabilities={};clearCode();clearLocation();$('deliveryVerification').hidden=true;$('deliveryCode').disabled=false;if($('deliveryLocation'))$('deliveryLocation').hidden=true;}
 function location(value){
  if(!value||!Number.isFinite(value.latitude)||Math.abs(value.latitude)>90||!Number.isFinite(value.longitude)||Math.abs(value.longitude)>180||!Number.isFinite(value.accuracy_m)||value.accuracy_m<0||value.accuracy_m>100||typeof value.observed_at!=='string')return null;
  const age=Date.now()-Date.parse(value.observed_at);return Number.isFinite(age)&&age>=0&&age<90000?value:null;
 }
 function scheduleLocation(){
  if(locationTimer!==null)clearTimeout(locationTimer);locationTimer=null;
  if(!trackingOrder||!capabilities.tracking_enabled||document.hidden||!navigator.onLine)return;
  const revision=epoch,id=trackingOrder;locationTimer=setTimeout(()=>{locationTimer=null;if(current(revision,id))void refreshLocation();},15000);
 }
 function showTracking(delivery,id,revision=epoch){
  if(!current(revision,id)||!capabilities.tracking_enabled||role!=='customer')return;
  $('deliveryLocation').hidden=false;
  const value=['collected','enroute'].includes(delivery?.status)?location(delivery.courier_location):null;
  if(value){$('courierLocation').textContent=`Driver GPS: ${value.latitude.toFixed(5)}, ${value.longitude.toFixed(5)} · accuracy ${Math.round(value.accuracy_m)} m · ${new Date(value.observed_at).toLocaleTimeString()}`;const link=$('courierMap');link.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(value.latitude+','+value.longitude);link.hidden=false;}
  else{$('courierLocation').textContent='A fresh driver location is not available at this delivery stage.';$('courierMap').hidden=true;$('courierMap').removeAttribute('href');}
  trackingOrder=['collected','enroute'].includes(delivery?.status)?id:null;scheduleLocation();
 }
 async function refreshLocation(){
  const id=order.value.trim(),revision=epoch;if(!id||!capabilities.tracking_enabled||locationBusy||document.hidden||!navigator.onLine)return;
  locationBusy=true;$('courierLocation').textContent='Checking current driver location…';$('courierMap').hidden=true;$('courierMap').removeAttribute('href');
  try{const result=await api('/api/orders/'+encodeURIComponent(id)+'/delivery');showTracking(result.delivery,id,revision);}
  catch(error){if(current(revision,id)){clearLocation();$('courierLocation').textContent=error?.message||'Driver location unavailable. Retry when connected.';}}
  finally{locationBusy=false;}
 }
 $('deliveryCode').onclick=async()=>{
  const id=order.value.trim(),revision=epoch;clearCode();
  if(!capabilities.verification_enabled||!id){$('deliveryCodeStatus').textContent='Select your delivery order first.';return;}
  $('deliveryCode').disabled=true;$('deliveryCodeStatus').textContent='Checking this order and verification stage…';
  try{
   const result=await api('/api/'+(role==='owner'?'owner/':'')+'orders/'+encodeURIComponent(id)+'/delivery-code','POST',{});
   if(!current(revision,id))return;
   if(typeof result.pin!=='string'||!/^\d{6}$/.test(result.pin)||result.purpose!==(role==='owner'?'collection':'handover')||result.expires_in!==900)throw Error('Verification response unavailable. Ask the delivery administrator to review.');
   $('deliveryCodeValue').textContent=result.pin;$('deliveryCodeStatus').textContent=role==='owner'?'Share this pickup code only with the assigned driver at the shop. Expires in 15 minutes.':'Share this delivery code only when the assigned driver hands over your order. Expires in 15 minutes.';
   codeTimer=setTimeout(()=>{if(current(revision,id)){clearCode();$('deliveryCodeStatus').textContent='Code cleared after its 15-minute lifetime. Ask the delivery administrator to review an expired code.';}},900000);
  }catch(error){if(current(revision,id)){clearCode();$('deliveryCodeStatus').textContent=error?.message||'Code unavailable. Ask the delivery administrator to review.';}}
  finally{if(revision===epoch)$('deliveryCode').disabled=false;}
 };
 $('refreshCourierLocation')?.addEventListener('click',()=>{void refreshLocation();});
 order.addEventListener('input',()=>{epoch++;clearCode();clearLocation();$('deliveryCode').disabled=false;});
 addEventListener('offline',()=>{epoch++;clearCode();clearLocation();$('deliveryCode').disabled=false;});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){epoch++;clearCode();clearLocation();$('deliveryCode').disabled=false;}});
 return {clear,revision:()=>epoch,current,showTracking,async refreshCapabilities(){const revision=epoch;try{const value=await api('/api/delivery/capabilities');if(revision!==epoch)return;capabilities=value||{};$('deliveryVerification').hidden=!capabilities.verification_enabled;if($('deliveryLocation'))$('deliveryLocation').hidden=role!=='customer'||!capabilities.tracking_enabled;}catch{if(revision===epoch)clear();}}};
}
