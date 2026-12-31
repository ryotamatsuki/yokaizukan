import { test, expect } from '@playwright/test';

test('愛媛版は地図・11灯・伝承レイヤーを持つオープニングを表示する', async ({ page }) => {
  await page.goto('/ehime.html', { waitUntil: 'domcontentloaded' });

  const opening = page.locator('#ehimeOpening');
  await expect(opening).toBeVisible();
  await expect(opening.getByRole('heading', { name: '愛媛ふしぎ伝承図鑑' })).toBeVisible();
  await expect(opening.locator('.ehime-opening__map')).toHaveAttribute('src', /ehime_generated_map\.png$/);
  await expect(opening.locator('.ehime-opening__light')).toHaveCount(11);
  await expect(opening.locator('.ehime-opening__figure')).toHaveCount(3);

  await opening.getByRole('button', { name: 'スキップ' }).click();
  await expect(opening).toBeHidden();
  await expect(page.locator('.ehime-hero')).toBeVisible();
});

test('Heroからオープニングを再生できる', async ({ page }) => {
  await page.goto('/ehime.html', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'スキップ' }).click();
  await expect(page.locator('#ehimeOpening')).toBeHidden();

  await page.getByRole('button', { name: 'もう一度オープニングを見る' }).click();
  await expect(page.locator('#ehimeOpening')).toBeVisible();
  await expect(page.locator('.ehime-opening__title')).toContainText('愛媛ふしぎ伝承図鑑');
});

test('390px幅でもオープニングから愛媛版本体へ遷移できる', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/ehime.html', { waitUntil: 'domcontentloaded' });

  await expect(page.locator('#ehimeOpening')).toBeVisible();
  await page.getByRole('button', { name: 'スキップ' }).click();
  await expect(page.locator('#ehimeOpening')).toBeHidden();
  await expect(page.getByRole('heading', { name: '愛媛ふしぎ伝承図鑑' }).last()).toBeVisible();
  await expect(page.getByRole('button', { name: '地図で探す' })).toBeVisible();
});

test('地図画像が遅延しても準備中のスキップが操作できる', async ({ page }) => {
  // Delay the opening map longer than the normal 3350ms + 760ms + 720ms exit.
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/ehime_generated_map.png', async route => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto('/ehime.html', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(5200);
    const opening = page.locator('#ehimeOpening');
    await expect(opening.getByRole('button', { name: 'スキップ' })).toBeVisible({ timeout: 500 });
    await opening.getByRole('button', { name: 'スキップ' }).click({ timeout: 1000 });
    await expect(opening).toBeHidden();
  } finally {
    release();
  }
  await page.waitForLoadState('load');
  await expect(page.locator('#ehimeOpening')).toBeHidden();
  await expect(page.locator('.ehime-hero')).toBeVisible();
});

test('画像準備後は自然終了して本体と再生操作が利用できる', async ({ page }) => {
  await page.goto('/ehime.html', { waitUntil: 'domcontentloaded' });
  const opening = page.locator('#ehimeOpening');
  await expect(opening).not.toHaveClass(/is-waiting-assets/);
  await expect(opening).toBeVisible();
  await expect(opening).toBeHidden();
  await expect(opening).toHaveAttribute('hidden', '');
  await expect(opening).toHaveCSS('display', 'none');
  await expect(page.locator('.ehime-hero')).toBeVisible();
  await page.getByRole('button', { name: 'もう一度オープニングを見る' }).click();
  await expect(opening).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(opening).toBeHidden();
});

test('画像取得失敗・動き軽減設定でも自然終了する', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/ehime_generated_map.png', route => route.abort());
  await page.goto('/ehime.html', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#ehimeOpening')).toBeHidden({ timeout: 3000 });
  await expect(page.locator('.ehime-hero')).toBeVisible();
});

test('画像が応答しなくても上限時間後に自動終了する', async ({ page }) => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/ehime_generated_map.png', async route => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto('/ehime.html', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#ehimeOpening')).toBeHidden({ timeout: 15000 });
    await expect(page.locator('.ehime-hero')).toBeVisible();
  } finally {
    release();
  }
  await page.waitForLoadState('load');
  await expect(page.locator('#ehimeOpening')).toBeHidden();
});
