import { test, expect } from '@playwright/test';

test('轮播、暂停、进入视口和返回顶部', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.slide-wind')).toHaveClass(/shown/);
  await expect(page.locator('.slide-hero')).toHaveClass(/shown/, { timeout: 7500 });
  await page.getByLabel('暂停轮播').click();
  await page.getByLabel('下一张').click();
  await expect(page.locator('.slide-travel')).toHaveClass(/shown/);
  await page.getByLabel('上一张').click();
  await expect(page.locator('.slide-hero')).toHaveClass(/shown/);
  const first = page.locator('.editorial>.reveal').first();
  await expect(first).toHaveClass(/waiting/);
  await page.getByLabel('向下浏览精选作品').click();
  await expect(first).toHaveCSS('opacity', '1');
  const work = first.locator('img');
  await work.hover();
  await expect(work).toHaveCSS('transform', 'matrix(1.045, 0, 0, 1.045, 0, 0)');
  await work.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByText('返回顶部').click();
  await expect(page.locator('.header')).toBeInViewport();
});

for (const width of [1440, 768, 390, 320]) {
  test(width + 'px · 作品分类、全屏翻页和关闭', async ({ page }) => {
    await page.setViewportSize({ width, height: width === 768 ? 1130 : 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.goto('/');
    await expect(page.getByLabel('播放轮播')).toBeVisible();
    for (const target of ['.header', '.hero', '.selected', '.footer']) {
      const bounds = await page.locator(target).boundingBox();
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width + 1);
    }
    await page.getByRole('navigation').getByText('作品集').click();
    await expect(page.locator('.work')).toHaveCount(9);
    await page
      .locator('.work img')
      .evaluateAll((list) => Promise.all(list.map((i) => (i as HTMLImageElement).decode())));
    for (const category of ['情侣', '旅行', '人像']) {
      await page.getByRole('button', { name: category, exact: true }).click();
      const works = page.locator('.work');
      await expect(works).toHaveCount(3);
      const photos = await works
        .locator('img')
        .evaluateAll((els) => els.map((e) => e.getAttribute('src')));
      await works.first().click();
      const preview = page.getByRole('dialog');
      await expect(preview.locator('img')).toHaveAttribute('src', photos[0]!);
      await page.keyboard.press('ArrowLeft');
      await expect(preview.locator('img')).toHaveAttribute('src', photos[2]!);
      await preview.getByLabel('下一张').click();
      await expect(preview.locator('img')).toHaveAttribute('src', photos[0]!);
      await preview.getByLabel('关闭预览').click();
      await expect(preview).not.toBeVisible();
      await expect(works.first()).toBeFocused();
    }
    await page.getByRole('button', { name: '全部', exact: true }).click();
    await expect(page.locator('.work')).toHaveCount(9);
    // Linux Chrome 的纵向滚动条会占用视口宽度，按实际可用宽度检查横向溢出。
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    expect(errors).toEqual([]);
  });
}

test('关于与预约单', async ({ page }) => {
  await page.goto('/about/');
  await page.locator('main').getByText('联系预约').click();
  const prepare = page.getByText('生成预约单');
  await prepare.click();
  await expect(page.locator('form').getByRole('alert')).toContainText('姓名');
  await page.getByLabel('姓名').fill('测试用户');
  await page.getByLabel('联系方式').fill('test@example.org');
  await page.getByLabel('预约日期').fill('2020-01-01');
  await prepare.click();
  await expect(page.locator('form').getByRole('alert')).toContainText('日期');
  await page.getByLabel('预约日期').fill('2099-01-01');
  await prepare.click();
  await expect(page.locator('.draft')).toContainText('测试用户');
  await page.getByText('返回修改').click();
  await expect(page.getByLabel('姓名')).toHaveValue('测试用户');
});

test('手机滑动切换首屏与全屏作品', async ({ browser }) => {
  const ctx = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:3038/');
  const cdp = await ctx.newCDPSession(page);
  const swipe = async () => {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: 340, y: 360 }],
    });
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: 60, y: 360 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await expect(page.getByLabel('播放轮播')).toBeVisible();
  await swipe();
  await expect(page.locator('.slide-hero')).toHaveClass(/shown/);
  await page.getByRole('navigation').getByText('作品集').click();
  await page.getByRole('button', { name: '情侣', exact: true }).click();
  await expect(page.locator('.work')).toHaveCount(3);
  await page.locator('.work').first().tap();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('dialog img')).toHaveAttribute('src', '/photos/mono.webp');
  await swipe();
  await expect(page.locator('dialog img')).toHaveAttribute('src', '/photos/train.webp');
  await ctx.close();
});

test('复制预约单仅写入剪贴板，不发送网络请求', async ({ context, page }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/contact/');
  await page.getByLabel('姓名').fill('拍摄测试');
  await page.getByLabel('联系方式').fill('test@example.org');
  await page.getByLabel('预约日期').fill('2099-05-01');
  await page.getByLabel('留言（选填）').fill('想拍旅行照');
  const sent: string[] = [];
  page.on('request', (req) => {
    if (req.method() === 'POST' || req.url().includes('example.org')) sent.push(req.url());
  });
  await page.getByText('生成预约单').click();
  await page.getByText('复制预约单', { exact: true }).click();
  await expect(page.getByRole('status')).toContainText('已复制');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('想拍旅行照');
  expect(sent).toEqual([]);
});
