import { Page, Locator, expect } from '@playwright/test';

/**
 * 等待元素稳定（不再变化）
 */
export async function waitForStable(
  locator: Locator,
  options: { timeout?: number; interval?: number } = {}
): Promise<void> {
  const { timeout = 5000, interval = 100 } = options;
  const startTime = Date.now();

  let lastText: string | null = null;

  while (Date.now() - startTime < timeout) {
    const currentText = await locator.textContent().catch(() => null);
    if (currentText === lastText && currentText !== null && currentText !== '') {
      return; // 元素已稳定
    }
    lastText = currentText;
    await new Promise(resolve => setTimeout(resolve, interval));
  }

  throw new Error(`元素未在 ${timeout}ms 内稳定`);
}

/**
 * 等待网络空闲
 */
export async function waitForNetworkIdle(page: Page, timeout = 5000): Promise<void> {
  await page.waitForLoadState('networkidle', { timeout });
}

/**
 * 安全点击（处理可能的遮罩层）
 */
export async function safeClick(
  locator: Locator,
  options: { timeout?: number; force?: boolean } = {}
): Promise<void> {
  const { timeout = 5000, force = false } = options;

  // 等待元素可见并可点击
  await expect(locator).toBeVisible({ timeout });
  await expect(locator).toBeEnabled({ timeout });

  // 滚动到元素
  await locator.scrollIntoViewIfNeeded({ timeout });

  // 点击
  await locator.click({ force, timeout });
}

/**
 * 安全填充（清空后填充）
 */
export async function safeFill(
  locator: Locator,
  text: string,
  options: { timeout?: number; clearFirst?: boolean } = {}
): Promise<void> {
  const { timeout = 5000, clearFirst = true } = options;

  await expect(locator).toBeVisible({ timeout });
  await locator.scrollIntoViewIfNeeded({ timeout });

  if (clearFirst) {
    await locator.clear();
  }

  await locator.fill(text, { timeout });
}

/**
 * 等待 API 响应
 */
export async function waitForAPIResponse(
  page: Page,
  urlPattern: string | RegExp,
  options: { timeout?: number; status?: number } = {}
): Promise<import('@playwright/test').Response> {
  const { timeout = 10000, status = 200 } = options;

  const responsePromise = page.waitForResponse(
    response => {
      const matches = typeof urlPattern === 'string'
        ? response.url().includes(urlPattern)
        : urlPattern.test(response.url());
      return matches && response.status() === status;
    },
    { timeout }
  );

  return responsePromise;
}

export async function waitForRequestCount(
  page: Page,
  urlPattern: string | RegExp,
  expectedCount: number,
  options: { timeout?: number } = {}
): Promise<number> {
  const { timeout = 10000 } = options;

  let count = 0;
  const matcher = (url: string) =>
    typeof urlPattern === 'string' ? url.includes(urlPattern) : urlPattern.test(url);

  const handler = (req: import('@playwright/test').Request) => {
    if (matcher(req.url())) count += 1;
  };

  page.on('request', handler);
  try {
    await expect.poll(() => count, { timeout }).toBeGreaterThanOrEqual(expectedCount);
    return count;
  } finally {
    page.off('request', handler);
  }
}

/**
 * 模拟 API 错误
 */
export async function mockAPIError(
  page: Page,
  urlPattern: string | RegExp,
  statusCode: number,
  responseBody?: object
): Promise<void> {
  await page.route(urlPattern, async (route) => {
    await route.fulfill({
      status: statusCode,
      contentType: 'application/json',
      body: JSON.stringify(responseBody || {
        code: statusCode,
        message: 'Mock API Error',
      }),
    });
  });
}

/**
 * 模拟 API 成功响应
 */
export async function mockAPISuccess<T>(
  page: Page,
  urlPattern: string | RegExp,
  data: T
): Promise<void> {
  await page.route(urlPattern, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 200,
        data,
        message: 'success',
      }),
    });
  });
}

/**
 * 清除所有 API 拦截
 */
export async function clearAPIMocks(page: Page): Promise<void> {
  await page.unrouteAll();
}

/**
 * 检查元素是否存在（不抛出错误）
 */
export async function elementExists(locator: Locator, timeout = 1000): Promise<boolean> {
  try {
    await locator.waitFor({ state: 'visible', timeout });
    return true;
  } catch {
    return false;
  }
}

/**
 * 等待多个元素中的任意一个可见
 */
export async function waitForAnyVisible(
  locators: Locator[],
  options: { timeout?: number } = {}
): Promise<Locator> {
  const { timeout = 5000 } = options;
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    for (const locator of locators) {
      if (await locator.isVisible().catch(() => false)) {
        return locator;
      }
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  throw new Error('没有元素在超时时间内变为可见');
}

/**
 * 获取测试截图
 */
export async function takeScreenshot(
  page: Page,
  name: string,
  options: { fullPage?: boolean } = {}
): Promise<void> {
  const { fullPage = true } = options;
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

  await page.screenshot({
    path: `./test-results/screenshots/${name}-${timestamp}.png`,
    fullPage,
  });
}

/**
 * 生成唯一测试数据
 */
export function generateTestData() {
  const timestamp = Date.now();
  return {
    email: `test-${timestamp}@example.com`,
    username: `user${timestamp}`,
    phone: `1${String(timestamp).slice(-10).padStart(10, '0')}`,
    regNo: `REG${timestamp}`,
    patientName: `患者${timestamp.toString().slice(-4)}`,
  };
}

/**
 * 延迟执行
 */
export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 重试函数
 */
export async function retry<T>(
  fn: () => Promise<T>,
  options: { retries?: number; delay?: number } = {}
): Promise<T> {
  const { retries = 3, delay: delayMs = 500 } = options;

  let lastError: Error | undefined;

  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      if (i < retries - 1) {
        await delay(delayMs * (i + 1)); // 指数退避
      }
    }
  }

  throw lastError;
}
