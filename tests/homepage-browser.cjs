/* Run with Playwright available on NODE_PATH. All external traffic is stubbed;
   these tests never create a real CRM enquiry. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const server = http.createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const target = path.resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
  if (!target.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
  fs.readFile(target, (error, data) => {
    if (error) { response.writeHead(404).end(); return; }
    const type = ({'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp'})[path.extname(target)] || 'application/octet-stream';
    response.writeHead(200, {'Content-Type':type}); response.end(data);
  });
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({channel: 'msedge', headless: true});
  try {
    for (const locale of ['', 'en/', 'de/']) {
      const context = await browser.newContext({viewport:{width:390,height:844}, reducedMotion:'reduce'});
      // Private/restricted browser storage must not break form setup.
      await context.addInitScript(() => Object.defineProperty(window, 'sessionStorage', {get(){throw new DOMException('Storage denied', 'SecurityError')}}));
      const page = await context.newPage(), errors = [], sent = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('https://**/*', route => {
        if (route.request().url().endsWith('/api/public/leads')) {
          sent.push(route.request().postDataJSON());
          return route.fulfill({status:201,contentType:'application/json',body:'{"ok":true}'});
        }
        if (route.request().url().includes('/api/public/catalog-prices')) return route.fulfill({status:503,body:'unavailable'});
        return route.abort();
      });
      await page.goto(base + '/' + locale + '?utm_source=regression');
      assert.equal(await page.locator('#leadUsageKwh').getAttribute('step'), 'any', 'form helpers run before the first navigation click');
      assert.equal(await page.locator('#progressBar').evaluate(bar=>bar.parentElement.getAttribute('aria-valuenow')), '1');
      const menu = page.locator('.mobile-toggle');
      await menu.click(); assert.equal(await menu.getAttribute('aria-expanded'), 'true');
      await page.keyboard.press('Escape'); assert.equal(await menu.getAttribute('aria-expanded'), 'false');
      await menu.click(); await page.mouse.click(5,150); assert.equal(await menu.getAttribute('aria-expanded'), 'false');
      await page.locator('input[name="calc"][value="pv"]').check();
      assert.equal((await page.locator('#estimate').textContent()).replace(/[^0-9]/g,''), '22900');
      await page.locator('input[name="calc"][value="combo"]').check();
      assert.equal((await page.locator('#estimate').textContent()).replace(/[^0-9]/g,''), '120000');
      await page.locator('input[name="calc"][value="battery"]').check();
      assert.equal(await page.locator('#heatFields').isVisible(), false);
      assert.equal(await page.locator('#pvRange').isVisible(), false);
      assert.equal(await page.locator('#storageRange').isVisible(), true);
      assert.equal(await page.locator('#storageRange option[value="0"]').isDisabled(), true);
      for (const [capacity, price] of [[5,17500],[10,23100],[15,28900],[20,37600]]) {
        await page.locator('#storageRange').selectOption(String(capacity));
        const amount = (await page.locator('#estimate').textContent()).replace(/[^0-9]/g,'');
        assert.equal(amount, String(price));
      }
      await page.locator('#storageRange').selectOption('10');
      if (!locale && process.env.GE_SCREENSHOT_DIR) await page.locator('#ceny').screenshot({path:path.join(process.env.GE_SCREENSHOT_DIR,'homepage-mobile-battery.png')});
      await page.locator('#calcToForm').click();
      assert.equal(await page.locator('input[name="services"]:checked').count(), 1);
      await page.locator('[data-step="1"] [data-next]').click();
      assert.equal(await page.locator('#area').isDisabled(), true);
      assert.equal(await page.locator('#leadPvKwp').isDisabled(), true);
      assert.equal(await page.locator('#leadStorageKwh').isVisible(), true);
      await page.locator('#leadStorageKwh').fill('-1');
      await page.locator('[data-step="2"] [data-next]').click();
      assert.equal(await page.locator('[data-step="2"]').isVisible(), true);
      await page.locator('#leadStorageKwh').fill('15');
      await page.locator('[data-step="2"] [data-next]').click();
      await page.locator('#name').fill('Test GreenExperts');
      await page.locator('#phone').fill('1      ');
      assert.equal(await page.locator('#phone').evaluate(input=>input.checkValidity()), false);
      await page.locator('#phone').fill('+48 600 100 200');
      await page.locator('#postal').fill('65-001');
      await page.locator('#city').fill('Zielona Góra');
      await page.locator('input[name="consent"]').check();
      assert.equal(await page.locator('#phone').evaluate(input=>input.checkValidity()), true);
      await page.locator('#submitLead').click();
      await page.locator('#formStatus.ok').waitFor();
      assert.equal(sent.length, 1);
      assert.equal(sent[0].area_m2, null);
      assert.equal(sent[0].pv_kwp, null);
      assert.equal(sent[0].storage_kwh, 15);
      assert.equal(sent[0].estimate_low, null); // changed after transfer: never send stale price
      assert.equal(sent[0].estimate_high, null);
      // Copying a quote without changing requirements preserves that exact price.
      await page.goto(base + '/' + locale);
      await page.locator('input[name="calc"][value="pv"]').check();
      await page.locator('#pvRange').selectOption('3');
      await page.locator('#calcToForm').click();
      await page.locator('[data-step="1"] [data-next]').click();
      await page.locator('[data-step="2"] [data-next]').click();
      await page.locator('#name').fill('Test GreenExperts');
      await page.locator('#phone').fill('600100200');
      await page.locator('#postal').fill('65001');
      await page.locator('#city').fill('Zielona Góra');
      await page.locator('input[name="consent"]').check();
      await page.locator('#submitLead').click();
      await page.locator('#formStatus.ok').waitFor();
      assert.equal(sent.length, 2);
      assert.equal(sent[1].pv_kwp, 3);
      assert.equal(sent[1].storage_kwh, null);
      assert.equal(sent[1].area_m2, null);
      assert.equal(sent[1].estimate_low, 15900);
      assert.equal(sent[1].estimate_high, 15900);
      assert.deepEqual(errors, []);
      await context.close();
      console.log(`PASS ${locale || 'pl/'} battery, scope, validation, no storage, mobile menu, mocked CRM enquiry`);
    }
  } finally { await browser.close(); await new Promise(resolve=>server.close(resolve)); }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
