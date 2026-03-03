import { Page, Locator, expect } from '@playwright/test';
import { TestUser, resolveTestPassword } from '../fixtures/test-users';
import { mockAuth } from '../mocks/handlers';

/**
 * 登录页面对象
 * 封装登录页面的所有交互
 */
export class LoginPage {
  readonly page: Page;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;
  readonly pageTitle: Locator;
  readonly formTitle: Locator;

  constructor(page: Page) {
    this.page = page;
    // 使用语义化选择器，优先使用 role 和 label
    this.usernameInput = page.locator('#username');
    this.passwordInput = page.locator('#password');
    this.loginButton = page.getByRole('button', { name: '安全登录' });
    this.errorMessage = page.getByRole('alert');
    // 使用更具体的选择器避免严格模式错误
    // 登录表单区域的h2标题
    this.pageTitle = page.locator('.w-full.max-w-sm h2, [class*="text-2xl"]').first();
    this.formTitle = page.getByRole('heading', { name: '账号登录' });
  }

  /**
   * 导航到登录页面
   */
  async goto() {
    await this.page.goto('/login');
    // 等待页面标题或表单标题可见
    await expect(this.pageTitle.or(this.formTitle)).toBeVisible({ timeout: 10000 });
  }

  /**
   * 填写并提交登录表单
   */
  async login(username: string, password: string) {
    await expect(this.usernameInput).toBeVisible({ timeout: 10000 });
    await expect(this.passwordInput).toBeVisible({ timeout: 10000 });
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  /**
   * 快速登录 - 使用 fixture 中的用户数据
   */
  async loginAs(user: TestUser) {
    await this.goto();
    await this.setupLoginMock(user.role);
    await this.login(user.username, resolveTestPassword(user.password));
    await this.expectLoginSuccess(user.role);
  }

  /**
   * 设置登录 API Mock
   */
  async setupLoginMock(role: TestUser['role']) {
    await mockAuth(this.page, role);
  }

  /**
   * 期望登录成功并跳转到工作站
   */
  async expectLoginSuccess(role: string) {
    const rolePaths: Record<string, string> = {
      admin: '/admin',
      doctor: '/doctor',
      pharmacist: '/pharmacist',
      cashier: '/cashier',
      nurse: '/nurse',
    };

    const expectedPath = rolePaths[role] || '/nurse';
    await expect(this.page).toHaveURL(new RegExp(expectedPath), { timeout: 30000 });
  }

  /**
   * 期望显示特定错误信息
   */
  async expectError(message: string | RegExp) {
    const errorLocator = typeof message === 'string'
      ? this.page.getByText(message)
      : this.page.getByText(message);
    await expect(errorLocator).toBeVisible({ timeout: 5000 });
  }

  /**
   * 期望登录按钮禁用状态
   */
  async expectLoginButtonDisabled() {
    await expect(this.loginButton).toBeDisabled({ timeout: 2000 });
  }

  /**
   * 期望登录按钮启用状态
   */
  async expectLoginButtonEnabled() {
    await expect(this.loginButton).toBeEnabled({ timeout: 2000 });
  }

  /**
   * 清空表单
   */
  async clearForm() {
    await this.usernameInput.clear();
    await this.passwordInput.clear();
  }

  /**
   * 截图 - 用于调试
   */
  async screenshot(name: string) {
    await this.page.screenshot({
      path: `./test-results/screenshots/${name}-${Date.now()}.png`,
      fullPage: true,
    });
  }
}
