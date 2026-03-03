import { test, expect } from './fixtures';
import { LoginPage } from './pages/LoginPage';
import { NurseWorkstationPage } from './pages/NurseWorkstationPage';
import { DoctorWorkstationPage } from './pages/DoctorWorkstationPage';
import { PharmacistWorkstationPage } from './pages/PharmacistWorkstationPage';
import { CashierWorkstationPage } from './pages/CashierWorkstationPage';
import { AdminWorkstationPage } from './pages/AdminWorkstationPage';
import { UserFactory } from './fixtures/data-factory';

/**
 * 登出功能测试
 * 任务 3.4: /logout
 */
test.describe('用户登出功能', () => {
  test('护士可以正常登出系统', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const nursePage = new NurseWorkstationPage(page);
    
    // 登录护士账号
    await loginPage.loginAs(UserFactory.createNurse());
    await nursePage.goto();
    
    // 验证已登录
    await expect(page.getByText(/护士工作站|HIS/)).toBeVisible();
    
    // 点击登出按钮
    await nursePage.clickLogout();
    
    // 验证确认对话框
    await expect(page.getByText(/确认登出|确定要退出/)).toBeVisible();
    await page.getByRole('button', { name: /确认|确定/ }).click();
    
    // 验证重定向到登录页
    await expect(page).toHaveURL('/login');
    
    // 验证 localStorage 被清除
    const token = await page.evaluate(() => localStorage.getItem('token'));
    expect(token).toBeNull();
    
    const user = await page.evaluate(() => localStorage.getItem('user'));
    expect(user).toBeNull();
  });

  test('医生可以正常登出系统', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const doctorPage = new DoctorWorkstationPage(page);
    
    // 登录医生账号
    await loginPage.loginAs(UserFactory.createDoctor());
    await doctorPage.goto();
    
    // 验证已登录
    await expect(page.getByText(/医生工作站/)).toBeVisible();
    
    // 点击登出
    await doctorPage.clickLogout();
    await page.getByRole('button', { name: /确认|确定/ }).click();
    
    // 验证重定向到登录页
    await expect(page).toHaveURL('/login');
  });

  test('药师可以正常登出系统', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const pharmacistPage = new PharmacistWorkstationPage(page);
    
    // 登录药师账号
    await loginPage.loginAs(UserFactory.createPharmacist());
    await pharmacistPage.goto();
    
    // 验证已登录
    await expect(page.getByText(/药师工作站/)).toBeVisible();
    
    // 点击登出
    await pharmacistPage.clickLogout();
    await page.getByRole('button', { name: /确认|确定/ }).click();
    
    // 验证重定向到登录页
    await expect(page).toHaveURL('/login');
  });

  test('收费员可以正常登出系统', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const cashierPage = new CashierWorkstationPage(page);
    
    // 登录收费员账号
    await loginPage.loginAs(UserFactory.createCashier());
    await cashierPage.goto();
    
    // 验证已登录
    await expect(page.getByText(/收费员工作站|收费/)).toBeVisible();
    
    // 点击登出
    await cashierPage.clickLogout();
    await page.getByRole('button', { name: /确认|确定/ }).click();
    
    // 验证重定向到登录页
    await expect(page).toHaveURL('/login');
  });

  test('管理员可以正常登出系统', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const adminPage = new AdminWorkstationPage(page);
    
    // 登录管理员账号
    await loginPage.loginAs(UserFactory.createAdmin());
    await adminPage.goto();
    
    // 验证已登录
    await expect(page.getByText(/管理员|管理后台/)).toBeVisible();
    
    // 点击登出
    await adminPage.clickLogout();
    await page.getByRole('button', { name: /确认|确定/ }).click();
    
    // 验证重定向到登录页
    await expect(page).toHaveURL('/login');
  });

  test('取消登出后保持在当前页面', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const nursePage = new NurseWorkstationPage(page);
    
    // 登录
    await loginPage.loginAs(UserFactory.createNurse());
    await nursePage.goto();
    
    // 记录当前 URL
    const currentUrl = page.url();
    
    // 点击登出
    await nursePage.clickLogout();
    
    // 点击取消
    await page.getByRole('button', { name: /取消/ }).click();
    
    // 验证留在当前页面
    await expect(page).toHaveURL(currentUrl);
    
    // 验证 still logged in
    const token = await page.evaluate(() => localStorage.getItem('token'));
    expect(token).not.toBeNull();
  });

  test('登出后无法访问受保护页面', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const nursePage = new NurseWorkstationPage(page);
    
    // 登录
    await loginPage.loginAs(UserFactory.createNurse());
    await nursePage.goto();
    
    // 登出
    await nursePage.clickLogout();
    await page.getByRole('button', { name: /确认|确定/ }).click();
    
    // 尝试访问受保护页面
    await page.goto('/nurse');
    
    // 验证被重定向到登录页
    await expect(page).toHaveURL('/login');
  });

  test('登出时清除所有用户相关数据', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const nursePage = new NurseWorkstationPage(page);
    
    // 登录
    await loginPage.loginAs(UserFactory.createNurse());
    await nursePage.goto();
    
    // 设置一些额外的 localStorage 数据
    await page.evaluate(() => {
      localStorage.setItem('userPreferences', JSON.stringify({ theme: 'dark' }));
      localStorage.setItem('recentPatients', JSON.stringify([1, 2, 3]));
    });
    
    // 登出
    await nursePage.clickLogout();
    await page.getByRole('button', { name: /确认|确定/ }).click();
    
    // 验证所有用户相关数据被清除
    const token = await page.evaluate(() => localStorage.getItem('token'));
    const user = await page.evaluate(() => localStorage.getItem('user'));
    const recentPatients = await page.evaluate(() => localStorage.getItem('recentPatients'));
    
    expect(token).toBeNull();
    expect(user).toBeNull();
    expect(recentPatients).toBeNull();
  });

  test('登出 API 调用失败时显示错误提示', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const nursePage = new NurseWorkstationPage(page);
    
    // 登录
    await loginPage.loginAs(UserFactory.createNurse());
    await nursePage.goto();
    
    // Mock 登出 API 失败
    await page.route('**/api/auth/logout', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 500,
          message: '登出失败，请稍后重试',
        }),
      });
    });
    
    // 点击登出
    await nursePage.clickLogout();
    await page.getByRole('button', { name: /确认|确定/ }).click();
    
    // 验证错误提示
    await expect(page.getByText(/登出失败|请稍后重试/)).toBeVisible();
  });

  test('登出按钮在页面头部可见', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const nursePage = new NurseWorkstationPage(page);
    
    // 登录
    await loginPage.loginAs(UserFactory.createNurse());
    await nursePage.goto();
    
    // 验证登出按钮可见
    const logoutButton = page.getByRole('button', { name: /登出|退出|注销/ });
    await expect(logoutButton).toBeVisible();
    
    // 验证在页面头部区域
    const header = page.locator('header');
    await expect(header.getByRole('button', { name: /登出|退出|注销/ })).toBeVisible();
  });

  test('长时间不活动后自动登出', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const nursePage = new NurseWorkstationPage(page);
    
    // 登录
    await loginPage.loginAs(UserFactory.createNurse());
    await nursePage.goto();
    
    // Mock Token 过期
    await page.route('**/api/nurse/registrations/today', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 401,
          message: 'Token已过期',
        }),
      });
    });
    
    // 刷新页面触发 Token 验证
    await page.reload();
    
    // 验证被重定向到登录页
    await expect(page).toHaveURL('/login');
    
    // 验证提示信息
    await expect(page.getByText(/会话已过期|请重新登录/)).toBeVisible();
  });

  test('多标签页登出同步', async ({ browser }) => {
    // 创建两个页面（模拟多标签页）
    const context = await browser.newContext();
    const page1 = await context.newPage();
    const page2 = await context.newPage();
    
    const loginPage1 = new LoginPage(page1);
    const nursePage1 = new NurseWorkstationPage(page1);
    const nursePage2 = new NurseWorkstationPage(page2);
    
    // 在两个标签页都登录
    await loginPage1.loginAs(UserFactory.createNurse());
    await nursePage1.goto();
    await nursePage2.goto();
    
    // 在 page1 登出
    await nursePage1.clickLogout();
    await page1.getByRole('button', { name: /确认|确定/ }).click();
    
    // 验证 page1 已登出
    await expect(page1).toHaveURL('/login');
    
    // 刷新 page2，验证也被登出
    await page2.reload();
    await expect(page2).toHaveURL('/login');
    
    await context.close();
  });
});

test.describe('登出功能 - 响应式布局', () => {
  test('登出按钮在移动端正常显示', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const nursePage = new NurseWorkstationPage(page);
    
    // 设置移动端视口
    await page.setViewportSize({ width: 375, height: 667 });
    
    // 登录
    await loginPage.loginAs(UserFactory.createNurse());
    await nursePage.goto();
    
    // 验证移动端登出按钮可见（可能在菜单中）
    const logoutButton = page.getByRole('button', { name: /登出|退出|注销/ });
    await expect(logoutButton).toBeVisible();
  });
});
