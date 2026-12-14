import { test, expect } from '@playwright/test';

test('checkout blocks duplicate submits and keeps the request ID after a failed confirmation', async ({ page }) => {
  const shopId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const itemId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const orderId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  const requests = [];
  let releaseFirst;
  const firstResponse = new Promise(resolve => { releaseFirst = resolve; });

  await page.route('https://esm.sh/**', route => route.fulfill({
    contentType: 'application/javascript',
    body: "export function createAuthClient(){return {getSession:async()=>({data:{user:{email:'TEST user'}}}),token:async()=>({data:{token:'TEST fixture token'}})};}",
  }));
  await page.route('https://unconfigured.invalid/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/shops') return route.fulfill({ json: { shops: [{ id: shopId, name: 'Test Bakery', area: 'Newcastle' }] } });
    if (path.endsWith('/menu')) return route.fulfill({ json: { items: [{ id: itemId, name: 'Test Cake', price_cents: 10000 }] } });
    if (path === '/api/orders' && route.request().method() === 'POST') {
      requests.push(route.request().postDataJSON());
      if (requests.length === 1) {
        await firstResponse;
        return route.fulfill({ status: 503, json: { error: 'Confirmation unavailable' } });
      }
      return route.fulfill({ json: { order: { id: orderId } } });
    }
    return route.fulfill({ json: {} });
  });

  await page.goto('/neon-customer.html');
  await page.locator('#loadShops').click();
  await page.locator('#shop').selectOption(shopId);
  await page.locator('#item').selectOption(itemId);
  await page.locator('#customerName').fill('Test Customer');
  await page.locator('#customerPhone').fill('0712345678');
  const submit = page.getByRole('button', { name: 'Submit order', exact: true });
  await submit.click();
  await expect.poll(() => requests.length).toBe(1);
  try {
    await expect(submit).toBeDisabled({ timeout: 1500 });
    await page.locator('#checkout').dispatchEvent('submit');
  } finally {
    releaseFirst();
  }
  await expect(page.locator('#result')).toContainText('Confirmation unavailable');
  expect(requests).toHaveLength(1);
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.locator('#orderId')).toHaveValue(orderId);
  expect(requests).toHaveLength(2);
  expect(requests[1]).toEqual(requests[0]);
});
