import { expect, test } from '@playwright/test';

test('changing stores clears the old menu and ignores late results', async ({page}) => {
  const first = '10000000-0000-4000-8000-000000000001';
  const second = '10000000-0000-4000-8000-000000000002';
  const itemA = '20000000-0000-4000-8000-000000000001';
  const itemB = '20000000-0000-4000-8000-000000000002';
  const auth = "export function createAuthClient(){return {getSession:async()=>({data:null}),token:async()=>({data:null})};}";
  await page.route('https://esm.sh/**', route => route.fulfill({contentType:'application/javascript',body:auth}));
  await page.route('**/vendor/neon-auth.js', route => route.fulfill({contentType:'application/javascript',body:auth}));

  const releases = new Map();
  await page.route('https://unconfigured.invalid/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/shops') return route.fulfill({json:{shops:[
      {id:first,name:'First test shop',area:'Newcastle'}, {id:second,name:'Second test shop',area:'Newcastle'}
    ]}});
    if (path.endsWith('/menu')) {
      const id = path.split('/')[3];
      await new Promise(resolve => releases.set(id, resolve));
      const item = id === first ? {id:itemA,name:'First test meal'} : {id:itemB,name:'Second test meal'};
      return route.fulfill({json:{items:[{...item,price_cents:5500,available:true}]}});
    }
    return route.fulfill({json:{}});
  });

  await page.goto('/neon-customer.html');
  await page.locator('#loadShops').click();
  const shop = page.locator('#shop');
  const items = page.locator('#item option');
  await shop.selectOption(first);
  await expect.poll(() => releases.has(first)).toBe(true);
  await shop.selectOption(second);
  await expect.poll(() => releases.has(second)).toBe(true);
  releases.get(second)();
  await expect(items.last()).toContainText('Second test meal');

  const stale = page.waitForResponse(response => response.url().endsWith('/' + first + '/menu'));
  releases.get(first)();
  const response = await stale;
  await response.finished();
  await page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
  });
  await expect(items.last()).toContainText('Second test meal', {timeout: 1500});

  await shop.selectOption('');
  await expect(items).toHaveCount(1);
  await expect(page.locator('#cart')).toHaveText('Cart empty');
});

test('the preview dialog keeps keyboard focus and restores it when closed', async ({page}) => {
  await page.goto('/');
  await page.getByRole('button', {name:'Owner preview',exact:true}).click();
  const trigger = page.locator("[data-modal='manage-shop']");
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const close = dialog.getByRole('button', {name:'Close dialog'});
  await expect(close).toBeFocused({timeout:1500});
  await page.keyboard.press('Shift+Tab');
  expect(await dialog.evaluate(element => element.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});
