import { Page, Locator, expect } from '@playwright/test';

/**
 * 工作站页面基类
 * 所有工作站页面都继承此基类
 */
export abstract class WorkstationPage {
  readonly page: Page;
  abstract readonly headerTitle: Locator;
  readonly sidebar: Locator;
  readonly userMenu: Locator;

  constructor(page: Page) {
    this.page = page;
    this.sidebar = page.locator('[data-testid="sidebar"], aside, nav').first();
    this.userMenu = page.getByRole('button', { name: /用户|菜单/ }).first();
  }

  /**
   * 获取工作站标题
   */
  abstract getHeaderTitle(): Locator;

  /**
   * 导航到工作站首页
   */
  abstract goto(): Promise<void>;

  /**
   * 期望页面加载完成
   */
  async expectPageLoaded() {
    await expect(this.getHeaderTitle()).toBeVisible({ timeout: 10000 });
  }

  /**
   * 打开侧边栏菜单项
   */
  async openSidebarMenu(menuName: string) {
    const isMobile = await this.isMobileViewport();

    if (isMobile) {
      // 移动端：先打开抽屉
      const menuButton = this.page.getByRole('button', { name: '打开菜单' });
      if (await menuButton.isVisible().catch(() => false)) {
        await menuButton.click();
      }
    }

    // 使用 first() 避免多个匹配元素，使用更具体的选择器（侧边栏中的链接）
    await this.page.locator('aside, nav, [data-testid="sidebar"]')
      .getByRole('link', { name: menuName })
      .first()
      .click();
  }

  /**
   * 登出
   */
  async logout() {
    const logoutButton = this.page.getByRole('button', { name: /退出|登出|注销/ });
    if (await logoutButton.isVisible().catch(() => false)) {
      await logoutButton.click();
    }
  }

  /**
   * 点击登出按钮（打开确认对话框）
   */
  async clickLogout() {
    // 查找登出按钮，可能在头部或在用户菜单中
    const logoutButton = this.page.getByRole('button', { name: /登出|退出|注销/ })
      .or(this.page.locator('header').getByRole('button').last());
    
    // 如果登出按钮不在直接可见位置，尝试先打开用户菜单
    if (!(await logoutButton.isVisible().catch(() => false))) {
      const userMenu = this.page.getByRole('button', { name: /用户|菜单|account/ });
      if (await userMenu.isVisible().catch(() => false)) {
        await userMenu.click();
        await expect(this.page.getByRole('button', { name: /登出|退出|注销/ }).first()).toBeVisible({ timeout: 5000 });
      }
    }
    
    // 点击登出按钮
    await this.page.getByRole('button', { name: /登出|退出|注销/ }).first().click();
  }

  /**
   * 检查是否为移动端视口
   */
  async isMobileViewport(): Promise<boolean> {
    const viewport = this.page.viewportSize();
    return viewport ? viewport.width < 768 : false;
  }

  /**
   * 截图
   */
  async screenshot(name: string) {
    await this.page.screenshot({
      path: `./test-results/screenshots/${name}-${Date.now()}.png`,
      fullPage: true,
    });
  }

  /**
   * 等待数据加载完成
   */
  async waitForDataLoaded() {
    // 等待加载指示器消失
    const loadingIndicators = this.page.locator('.animate-spin, [data-testid="loading"], .loading');
    await expect(loadingIndicators).toHaveCount(0, { timeout: 15000 });
  }

  /**
   * 清除 localStorage 并刷新
   */
  async clearAndReload() {
    await this.page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    await this.page.reload();
  }
}
