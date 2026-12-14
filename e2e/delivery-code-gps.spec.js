import {test,expect} from '@playwright/test';
const order='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
async function controls(page,role,enabled=true){
 await page.route('https://esm.sh/**',route=>route.abort());await page.goto('/neon-'+role+'.html');
 await page.evaluate(async({role,order,enabled})=>{
  const {installDeliveryControls}=await import('/delivery-ui.mjs');
  document.getElementById('orderId').value=order;document.getElementById('orderId').closest('section').hidden=false;
  window.__deliveryCalls=[];window.__deliveryEnabled=enabled;
  window.__deliveryControls=installDeliveryControls({role,api:async(path,method='GET',body)=>{
   window.__deliveryCalls.push({path,method,body});
   if(path.endsWith('/capabilities'))return {verification_enabled:window.__deliveryEnabled,tracking_enabled:window.__deliveryEnabled};
   if(window.__deliveryDenied)throw Error('Order not found');
   if(window.__deliveryDelay)return new Promise(resolve=>{window.__deliveryRelease=()=>resolve({pin:'009876',purpose:role==='owner'?'collection':'handover',expires_in:900});});
   if(path.endsWith('/delivery-code'))return {pin:'001234',purpose:role==='owner'?'collection':'handover',expires_in:900};
   return {delivery:{status:'enroute',courier_location:window.__staleLocation?{latitude:-27,longitude:30,accuracy_m:8,observed_at:new Date(Date.now()-100000).toISOString()}:{latitude:-27.75,longitude:30.03,accuracy_m:8,observed_at:new Date().toISOString()}}};
  }});
  await window.__deliveryControls.refreshCapabilities();
 },{role,order,enabled});
}
test('bakery displays only server-issued pickup code for selected order, clears it on account/order changes and discards late responses',async({page})=>{
 await controls(page,'owner');await page.getByRole('button',{name:'Show pickup verification code'}).click();await expect(page.locator('#deliveryCodeValue')).toHaveText('001234');
 expect(await page.evaluate(()=>window.__deliveryCalls.find(x=>x.path.endsWith('/delivery-code')))).toEqual({path:'/api/owner/orders/'+order+'/delivery-code',method:'POST',body:{}});
 expect(await page.evaluate(()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage))).not.toContain('001234');
 await page.locator('#orderId').fill('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');await expect(page.locator('#deliveryCodeValue')).toHaveText('');
 await page.evaluate(()=>{window.__deliveryDelay=true;});await page.locator('#deliveryCode').click();await page.waitForFunction(()=>typeof window.__deliveryRelease==='function');
 await page.evaluate(()=>{window.__deliveryControls.clear();window.__deliveryRelease();});await expect(page.locator('#deliveryCodeValue')).toHaveText('');await expect(page.locator('#deliveryVerification')).toBeHidden();await expect(page.getByText('009876')).toHaveCount(0);
});
test('customer uses implicit handover purpose and only fresh GPS from authorized tracking, with offline privacy clearing',async({page})=>{
 await controls(page,'customer');await page.getByRole('button',{name:'Show customer delivery verification code'}).click();await expect(page.locator('#deliveryCodeValue')).toHaveText('001234');
 expect(await page.evaluate(()=>window.__deliveryCalls.find(x=>x.path.endsWith('/delivery-code')))).toEqual({path:'/api/orders/'+order+'/delivery-code',method:'POST',body:{}});
 await page.getByRole('button',{name:'Refresh driver location'}).click();await expect(page.locator('#courierLocation')).toContainText('-27.75000, 30.03000');await expect(page.locator('#courierMap')).toHaveAttribute('href',/query=-27.75%2C30.03/);
 await page.evaluate(()=>{window.__staleLocation=true;});await page.locator('#refreshCourierLocation').click();await expect(page.locator('#courierMap')).toBeHidden();await expect(page.locator('#courierLocation')).toContainText('fresh driver location is not available');
 await page.evaluate(()=>dispatchEvent(new Event('offline')));await expect(page.locator('#deliveryCodeValue')).toHaveText('');await expect(page.locator('#courierLocation')).toHaveText('');
});
test('verification controls stay hidden when disabled and a correct-looking order cannot bypass backend denial',async({page})=>{
 await controls(page,'customer',false);await expect(page.locator('#deliveryVerification')).toBeHidden();await expect(page.locator('#deliveryLocation')).toBeHidden();
 expect(await page.evaluate(()=>window.__deliveryCalls.filter(x=>x.path.endsWith('/delivery-code')))).toHaveLength(0);
 await page.evaluate(async()=>{window.__deliveryEnabled=true;window.__deliveryDenied=false;await window.__deliveryControls.refreshCapabilities();window.__deliveryDenied=true;});
 await page.locator('#deliveryCode').click();await expect(page.locator('#deliveryCodeStatus')).toHaveText('Order not found');await expect(page.locator('#deliveryCodeValue')).toHaveText('');
});
