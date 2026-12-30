import { test, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';

const core = JSON.parse(readFileSync('public/data/legends.json', 'utf8'));
const count = Array.isArray(core) ? core.length : core.legends.length;
const samples = 5;
const viewports = [{ width: 1280, height: 800 }, { width: 390, height: 844 }];

test('Ehime expansion: fixed-condition baseline timings (cold isolated contexts)', async ({ browser }) => {
  test.setTimeout(240_000);
  const report = { articleCount: count, browser: browser.version(), browserName: browser.browserType().name(),
    runtime: process.version, platform: process.platform, cache: 'new context per sample',
    network: 'local HTTP, unthrottled', samples, results: [] };
  for (const viewport of viewports) {
    const timings = [];
    for (let i = 0; i < samples; i++) {
      const context = await browser.newContext({ viewport });
      try {
        const page = await context.newPage();
        const failures = [];
        page.on('pageerror', error => failures.push(error.message));
        page.on('console', message => { if (message.type() === 'error') failures.push(message.text()); });
        page.on('response', response => {
          if (response.status() >= 400 && new URL(response.url()).hostname === '127.0.0.1')
            failures.push(response.status() + ' ' + response.url());
        });
        const times = {};
        const measure = async (name, action) => {
          const start = performance.now();
          await action();
          times[name] = Number((performance.now() - start).toFixed(2));
        };
        await measure('initialSkipAvailable', async () => {
          await page.goto('http://127.0.0.1:4173/ehime.html', { waitUntil: 'domcontentloaded' });
          await expect(page.getByRole('button', { name: 'スキップ' })).toBeVisible();
        });
        await measure('openingSkipToReady', async () => {
          await page.getByRole('button', { name: 'スキップ' }).click();
          await expect(page.locator('#ehimeOpening')).toBeHidden();
          await expect(page.locator('#legendGrid .legend-card')).toHaveCount(count);
        });
        await measure('listReady', async () => {
          await page.getByRole('button', { name: '図鑑', exact: true }).click();
          await expect(page.locator('#legendGrid .legend-card').first()).toBeVisible();
          await expect(page.locator('#legendGrid .legend-card')).toHaveCount(count);
        });
        await measure('searchReady', async () => {
          await page.locator('#ehimeSearch').fill('牛鬼');
          await expect(page.locator('#legendGrid .legend-card').first()).toBeVisible();
          await expect(page.locator('#legendGrid .legend-card').first()).toContainText('牛鬼');
          await expect(page.locator('#resultCount')).not.toContainText(count + '件');
        });
        await measure('mapReady', async () => {
          await page.getByRole('button', { name: '地図', exact: true }).click();
          await expect(page.locator('#ehimeMap .map-marker').first()).toBeVisible();
          await expect(page.locator('#mapLegendList button')).toHaveCount(count);
        });
        await measure('detailSourcesReady', async () => {
          await page.locator('#ehimeMap .map-marker').first().click();
          await expect(page.locator('#detailContent')).toBeVisible();
          await page.locator('.ehime-research-v2 summary').click();
          await expect(page.locator('.ehime-research-v2').getByRole('link', { name: '資料を見る' }).first()).toBeVisible();
        });
        expect(failures).toEqual([]);
        timings.push(times);
      } finally {
        await context.close();
      }
    }
    const mediansMs = Object.fromEntries(Object.keys(timings[0]).map(key => [key, timings.map(row => row[key]).sort((a,b) => a-b)[2]]));
    report.results.push({ viewport, timingsMs: timings, mediansMs });
  }
  await mkdir('test-results', { recursive: true });
  await writeFile('test-results/ehime-expansion-performance.json', JSON.stringify(report, null, 2) + '\n');
});
