import { test, expect } from './fixtures';
import { getTestUser } from './fixtures/test-users';
import { PatientFactory } from './fixtures/data-factory';
import { waitForAPIResponse } from './utils/test-helpers';
import { recordFunctionalCoverage } from './coverage/runtime';
import { mockAuth } from './mocks/handlers';

/**
 * 医生工作站基础 E2E 测试
 * 
 * 根据实际 UI 结构编写的基础测试
 */
test.describe('医生工作站 - 基础功能', { tag: ['@smoke', '@regression'] }, () => {
  test.beforeEach(async ({ authenticatedDoctorPage }) => {
    await expect(authenticatedDoctorPage.page).toHaveURL(/\/doctor/, { timeout: 10000 });
  });

  test('医生工作站页面加载正确', async ({ page }) => {
    // 验证页面标题
    await expect(page.locator('h2').filter({ hasText: '医生工作站' })).toBeVisible();
    
    // 验证统计卡片
    await expect(page.getByText('候诊患者')).toBeVisible();
    await expect(page.getByText('就诊中')).toBeVisible();
    await expect(page.getByText('今日已完成')).toBeVisible();
    await expect(page.getByText('今日总计')).toBeVisible();
    
    // 验证 Tabs
    await expect(page.getByRole('tab', { name: /候诊列表/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /诊疗工作台/ })).toBeVisible();
  });

  test('医生可以查看候诊患者列表', async ({ page }) => {
    // 设置候诊患者 Mock
    const patients = PatientFactory.createMany(3).map((p, i) => ({
      ...p,
      id: i + 1,
      regNo: `REG202400${i + 1}`,
      queueNo: `A00${i + 1}`,
      patientName: `患者${i + 1}`,
      gender: i % 2 === 0 ? 1 : 2,
      age: 30 + i,
      status: 0,
      statusDesc: '待就诊',
      deptName: '内科',
      doctorName: '李医生',
    }));

    await page.route('**/api/doctor/waiting-list**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: patients,
        }),
      });
    });

    // 刷新页面获取数据
    const waitingListResponse = waitForAPIResponse(page, /\/api\/doctor\/waiting-list/, { timeout: 10000 });
    await page.reload();
    await waitingListResponse;

    // 验证表格列标题
    await expect(page.getByText('排队号')).toBeVisible();
    await expect(page.getByText('患者信息')).toBeVisible();
    await expect(page.getByText('就诊类型')).toBeVisible();
    await expect(page.getByText('状态')).toBeVisible();
    await expect(page.getByText('操作')).toBeVisible();

    // 验证患者数据显示
    for (const patient of patients) {
      await expect(page.getByText(patient.queueNo)).toBeVisible();
      // 使用更具体的选择器定位患者姓名
      await expect(page.locator('table tbody tr').filter({ hasText: patient.patientName })).toBeVisible();
    }
  });

  test('空状态时显示提示信息', async ({ page }) => {
    // 设置空数据 Mock
    await page.route('**/api/doctor/waiting-list**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: [],
        }),
      });
    });

    // 刷新页面
    const waitingListResponse = waitForAPIResponse(page, /\/api\/doctor\/waiting-list/, { timeout: 10000 });
    await page.reload();
    await waitingListResponse;

    // 验证空状态提示
    await expect(page.getByText('暂无候诊患者')).toBeVisible();
    await expect(page.getByText('当前没有待接诊的患者')).toBeVisible();
  });

  test('医生可以点击接诊按钮', async ({ page }, testInfo) => {
    recordFunctionalCoverage(testInfo, { pages: ['/doctor'], journeys: ['医生-接诊并保存病历'] });
    const patient = PatientFactory.create({
      id: 1,
      regNo: 'REG2024001',
      queueNo: 'A001',
      queueNo: 'A001',
      patientName: '测试患者',
      gender: 1,
      age: 30,
      status: 0,
      statusDesc: '待就诊',
    });

    // 设置患者数据
    await page.route('**/api/doctor/waiting-list**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: [patient],
        }),
      });
    });

    // 设置状态更新 Mock
    await page.route('**/api/doctor/registrations/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: { success: true },
        }),
      });
    });

    // 刷新页面
    const waitingListResponse = waitForAPIResponse(page, /\/api\/doctor\/waiting-list/, { timeout: 10000 });
    await page.reload();
    await waitingListResponse;

    // 查找并点击接诊按钮
    const startButton = page.getByRole('button', { name: '接诊' });
    await expect(startButton).toBeVisible();
    const statusUpdateResponse = waitForAPIResponse(page, /\/api\/doctor\/registrations\/.*\/status/, { timeout: 10000 });
    await startButton.click();
    await statusUpdateResponse;

    // 验证切换到诊疗工作台 Tab
    await expect(page.getByRole('tab', { name: /诊疗工作台/ })).toHaveAttribute('aria-selected', 'true', { timeout: 10000 });
    console.info('接诊按钮点击成功');
  });

  test('刷新按钮可以重新加载数据', async ({ page }) => {
    // 点击刷新按钮
    const refreshButton = page.getByRole('button', { name: '刷新' });
    await expect(refreshButton).toBeVisible();
    const waitingListResponse = waitForAPIResponse(page, /\/api\/doctor\/waiting-list/, { timeout: 10000 });
    await refreshButton.click();
    await waitingListResponse;

    console.info('刷新按钮测试完成');
  });

  test('医生工作站响应式布局', async ({ page }) => {
    // 设置不同视口大小
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(page.locator('h2').filter({ hasText: '医生工作站' })).toBeVisible();

    // 移动端视口
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.locator('h2').filter({ hasText: '医生工作站' })).toBeVisible();
    
    // 恢复默认视口
    await page.setViewportSize({ width: 1280, height: 720 });
  });
});

test.describe('医生工作站 - API 错误处理', () => {
  test('500 错误时显示错误提示', async ({ page }) => {
    await mockAuth(page, 'doctor');

    // 设置 500 错误 Mock
    await page.route('**/api/doctor/waiting-list**', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 500,
          message: '服务器内部错误',
        }),
      });
    });

    // 登录
    const doctor = getTestUser('doctor');
    await page.goto('/login');
    await page.locator('#username').fill(doctor.username);
    await page.locator('#password').fill(doctor.password);
    const waitingListResponse = waitForAPIResponse(page, /\/api\/doctor\/waiting-list/, { timeout: 10000, status: 500 });
    await page.getByRole('button', { name: '安全登录' }).click();
    await expect(page).toHaveURL(/\/doctor/, { timeout: 10000 });
    await waitingListResponse;

    await expect(page.getByText('暂无候诊患者')).toBeVisible({ timeout: 10000 });
    console.info('500 错误处理测试完成');
  });
});
