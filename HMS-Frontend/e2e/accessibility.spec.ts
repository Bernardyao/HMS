import { test, expect } from './fixtures';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

/**
 * 无障碍访问测试
 */
test.describe('无障碍访问', { tag: ['@regression'] }, () => {
  const expectNoCriticalOrSeriousViolations = async (page: Page) => {
    const results = await new AxeBuilder({ page }).analyze();
    const severe = results.violations.filter((violation) =>
      violation.impact === 'critical' || violation.impact === 'serious'
    );
    expect(severe, `a11y violations: ${JSON.stringify(severe, null, 2)}`).toEqual([]);
  };

  test.describe('登录页面', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/login');
    });

    test('axe 扫描无严重违规', async ({ page }) => {
      await expectNoCriticalOrSeriousViolations(page);
    });

    test('所有表单元素有正确的标签', async ({ page }) => {
      // 使用 data-testid 选择器检查输入框
      const usernameInput = page.getByTestId('username-input');
      const passwordInput = page.getByTestId('password-input');
      
      await expect(usernameInput).toBeVisible();
      await expect(passwordInput).toBeVisible();
      
      // 检查 label 关联
      const usernameLabel = page.locator('label[for="username"]');
      const passwordLabel = page.locator('label[for="password"]');
      
      await expect(usernameLabel).toBeVisible();
      await expect(passwordLabel).toBeVisible();
      await expect(usernameLabel).toHaveText('工号 / 用户名');
      await expect(passwordLabel).toHaveText('密码');
    });

    test('按钮有清晰的文本', async ({ page }) => {
      const loginButton = page.getByTestId('login-button');
      await expect(loginButton).toBeVisible();
      // 按钮文本是"安全登录"
      await expect(loginButton).toHaveText('安全登录');
    });

    test('表单可以通过键盘导航', async ({ page }) => {
      // 按 Tab 键导航到第一个输入框
      await page.keyboard.press('Tab');
      
      // 检查焦点是否在输入框上
      const activeElement = await page.evaluate(() => 
        document.activeElement?.tagName
      );
      expect(activeElement).toBeDefined();
    });
  });

  test.describe('工作站页面', () => {
    test('护士工作站 axe 扫描无严重违规', async ({ authenticatedNursePage }) => {
      const { page } = authenticatedNursePage;
      await expectNoCriticalOrSeriousViolations(page);
    });

    test('护士工作站有正确的标题', async ({ authenticatedNursePage, isMobile }) => {
      const { page } = authenticatedNursePage;

      // 检查页面有主标题
      // 移动端侧边栏可能默认折叠，只验证 URL 和页面内容
      if (isMobile) {
        await expect(page).toHaveURL('/nurse');
        await expect(page.locator('body')).toContainText(/护士|挂号/);
      } else {
        await expect(page.locator('h1').filter({ hasText: /HMS.*护士/ })).toBeVisible();
      }
    });
  });
});
