import { test, expect } from './fixtures';
import { LoginPage } from './pages/LoginPage';
import { NurseWorkstationPage } from './pages/NurseWorkstationPage';
import { getTestUser } from './fixtures/test-users';

/**
 * 护士工作站 E2E 测试
 * 
 * 使用网络拦截模拟后端响应
 */
test.describe('护士工作站', () => {
  test.beforeEach(async ({ page }) => {
    // 设置登录 API 拦截
    await page.route('**/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: {
            token: 'mock-jwt-token-nurse',
            userId: 1,
            realName: '张护士',
            role: 'NURSE'
          },
          message: '登录成功'
        })
      });
    });

    // 设置今日挂号列表 API 拦截
    await page.route('**/api/nurse/registrations/today', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: [
            {
              id: 1,
              regNo: 'REG2024001',
              patientName: '张三',
              gender: 1,
              age: 30,
              deptName: '内科',
              doctorName: '李医生',
              status: 0,
              statusDesc: '待就诊',
              registrationFee: 50
            },
            {
              id: 2,
              regNo: 'REG2024002',
              patientName: '李四',
              gender: 0,
              age: 25,
              deptName: '外科',
              doctorName: '王医生',
              status: 0,
              statusDesc: '待就诊',
              registrationFee: 50
            }
          ]
        })
      });
    });

    // 登录护士账号
    const loginPage = new LoginPage(page);
    const nurse = getTestUser('nurse');
    await loginPage.goto();
    await loginPage.login(nurse.username, nurse.password);
    await loginPage.expectLoginSuccess('nurse');
  });

  test('今日挂号页面显示正确标题', async ({ page }) => {
    const nursePage = new NurseWorkstationPage(page);
    await nursePage.expectPageLoaded();
    
    // 验证表格中有数据
    const rowCount = await nursePage.getRegistrationCount();
    expect(rowCount).toBeGreaterThan(0);
  });

  test('可以导航到现场挂号页面', async ({ page }) => {
    const nursePage = new NurseWorkstationPage(page);
    await nursePage.clickNewRegistration();
    
    // 验证页面跳转
    await expect(page).toHaveURL('/nurse/registration/new');
    await expect(page.getByRole('heading', { name: '现场挂号' })).toBeVisible();
  });

  test('可以导航到患者查询页面', async ({ page }) => {
    const nursePage = new NurseWorkstationPage(page);
    await nursePage.clickSearchPatient();
    
    await expect(page).toHaveURL('/nurse/patient/search');
    await expect(page.getByRole('heading', { name: '患者查询' })).toBeVisible();
  });
});
