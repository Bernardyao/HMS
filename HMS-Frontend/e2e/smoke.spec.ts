import { test, expect } from './fixtures';
import { recordFunctionalCoverage } from './coverage/runtime';

/**
 * 冒烟测试
 * 验证应用基本功能可用
 */
test.describe('冒烟测试', { tag: ['@smoke', '@regression'] }, () => {
  test('首页可以访问并重定向到登录页', async ({ page }, testInfo) => {
    recordFunctionalCoverage(testInfo, { pages: ['/login'] });
    await page.goto('/');
    await expect(page).toHaveURL('/login');
  });

  test('登录页面可以正常加载', async ({ page }, testInfo) => {
    recordFunctionalCoverage(testInfo, { pages: ['/login'] });
    await page.goto('/login');
    
    // 验证关键元素存在 - 使用 id 选择器
    await expect(page.locator('#username')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('响应式设计 - 移动端适配', async ({ page }, testInfo) => {
    recordFunctionalCoverage(testInfo, { pages: ['/login'] });
    // 设置移动端视口
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/login');
    
    // 验证登录表单在移动端可见
    await expect(page.locator('#username')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
  });
});
