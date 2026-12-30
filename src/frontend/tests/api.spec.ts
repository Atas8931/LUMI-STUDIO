import { expect, test, type Page } from '@playwright/test';
import type { HomeData, Photo, PortfolioData } from '../app/photos';

const api = 'http://127.0.0.1:8000/api';

async function responseFor<T>(page: Page, path: string) {
  const response = await page.waitForResponse((r) => decodeURI(r.url()) === api + path);
  expect(response.status()).toBe(200);
  expect(response.headers()['access-control-allow-origin']).toBe(new URL(page.url()).origin);
  return (await response.json()) as T;
}

test('本机接口与页面逐项比对，含全部分类、9 张图片和详情', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const homeRequest = responseFor<HomeData>(page, '/home');
  await page.goto('/');
  const home = await homeRequest;
  await expect(page.locator('.intro h1')).toHaveText(home.studio.name);
  await expect(page.locator('.intro p')).toHaveText(home.studio.tagline);
  await expect(page.locator('.selected .eyebrow')).toHaveText(home.studio.selected_title);
  await expect(page.locator('.selected h2')).toHaveText(home.studio.selected_title_en);
  await expect(page.locator('nav a')).toHaveText(home.navigation.map((n) => n.label));
  for (const [i, link] of home.navigation.entries()) {
    await expect(page.locator('nav a').nth(i)).toHaveAttribute('href', link.href);
  }
  for (const [i, slide] of home.slides.entries()) {
    await expect(page.locator('.slide').nth(i)).toHaveAttribute('src', slide.src);
  }
  for (const [i, work] of home.selected.entries()) {
    const button = page.locator('.work').nth(i);
    await expect(button.locator('img')).toHaveAttribute('src', work.src);
    await expect(button).toContainText(work.name);
    await expect(button).toContainText(work.category_en);
  }

  const allRequest = responseFor<PortfolioData>(page, '/photos');
  await page.locator('nav a[href="/portfolio/"]').click();
  const all = await allRequest;
  await expect(page.locator('.filters button')).toHaveText(all.categories);
  await expect(page.locator('.work')).toHaveCount(all.photos.length);
  for (const [i, photo] of all.photos.entries()) {
    const button = page.locator('.work').nth(i);
    const image = button.locator('img');
    await expect(image).toHaveAttribute('alt', photo.alt);
    await expect(image).toHaveAttribute('src', photo.src);
    await button.scrollIntoViewIfNeeded();
    const size = await image.evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    });
    expect(size).toEqual([photo.w, photo.h]);
    const detail = responseFor<Photo>(page, '/photos/' + photo.id);
    await button.click();
    expect(await detail).toEqual(photo);
    await expect(page.locator('dialog p')).toContainText(photo.name);
    await page.keyboard.press('Escape');
  }
  for (const category of [...all.categories.slice(1), '全部']) {
    const filtered = responseFor<PortfolioData>(
      page,
      category === '全部' ? '/photos' : '/photos?category=' + category,
    );
    await page.getByRole('button', { name: category, exact: true }).click();
    const { photos } = await filtered;
    await expect(page.locator('.work')).toHaveCount(photos.length);
    for (const [i, photo] of photos.entries()) {
      await expect(page.locator('.work img').nth(i)).toHaveAttribute('src', photo.src);
    }
  }
});

test('首页 503 可重试，替换接口文案和顺序后页面同步变化', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route(api + '/home', async (route) => {
    const response = await route.fetch();
    const home: HomeData = await response.json();
    home.studio.name = 'Lumi Photo';
    home.studio.tagline = 'Test tagline';
    home.navigation[1].label = '浏览照片';
    home.slides.reverse();
    home.selected.reverse();
    await route.fulfill({ response, json: home });
  });
  await page.route(api + '/home', (route) => route.fulfill({ status: 503 }), { times: 1 });
  await page.goto('/');
  await expect(page.locator('main').getByRole('alert')).toContainText('首页暂时无法加载');
  await expect(page.locator('nav a[href="/contact/"]')).toBeVisible();
  await page.getByRole('button', { name: '重新加载' }).click();
  await expect(page.locator('.intro h1')).toHaveText('Lumi Photo');
  await expect(page.locator('.intro p')).toHaveText('Test tagline');
  await expect(page.getByRole('navigation')).toContainText('浏览照片');
  await expect(page.locator('.slide.shown')).toHaveAttribute('src', '/photos/travel.webp');
  await expect(page.locator('.work img').first()).toHaveAttribute('src', '/photos/mono.webp');
});

test('分类请求中断可恢复，空列表可切换，迟到的结果不会覆盖新分类', async ({ page }) => {
  await page.route(api + '/photos', (route) => route.abort(), { times: 1 });
  await page.goto('/portfolio/');
  await expect(page.locator('main').getByRole('alert')).toContainText('作品集暂时无法加载');
  await page.getByText('重新加载').click();
  await expect(page.locator('.work')).toHaveCount(9);
  const filter = (name: string) => page.getByRole('button', { name, exact: true }).click();
  await page.route(
    (url) => url.searchParams.get('category') === '情侣',
    (route) =>
      route.fulfill({ json: { categories: ['全部', '人像', '情侣', '旅行'], photos: [] } }),
  );
  await filter('情侣');
  await expect(page.getByRole('status')).toHaveText('暂无作品');

  let release!: () => void;
  const delayed = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    (url) => url.searchParams.get('category') === '人像',
    async (route) => {
      await delayed;
      await route.continue();
    },
  );
  const pending = page.waitForRequest(
    (r) => new URL(r.url()).searchParams.get('category') === '人像',
  );
  await filter('人像');
  const request = await pending;
  await expect(page.getByRole('status')).toContainText('正在加载');
  await filter('旅行');
  await expect(page.locator('.work')).toHaveCount(3);
  release();
  expect(await request.response()).toBeNull();
  await expect(page.locator('.work .caption span')).toHaveText(['旅行', '旅行', '旅行']);
});

test('单张详情失败保留预览，重试读取详情并可继续翻页', async ({ page }) => {
  const url = api + '/photos/portrait';
  await page.route(url, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), name: '更新后的片名' } });
  });
  await page.route(url, (route) => route.fulfill({ status: 404 }), { times: 1 });
  await page.goto('/portfolio/');
  await page.locator('.work').first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('alert')).toContainText('详情加载失败');
  await expect(dialog.locator('img')).toHaveAttribute('src', '/photos/portrait.webp');
  await dialog.getByText('重试').click();
  await expect(dialog.locator('p')).toContainText('更新后的片名');
  await dialog.getByLabel('下一张').click();
  await expect(dialog.locator('img')).toHaveAttribute('src', '/photos/mono.webp');
});
