import { test, expect } from './fixtures';
import { getTestUser } from './fixtures/test-users';
import { waitForAPIResponse } from './utils/test-helpers';
import { PrescriptionFactory } from './fixtures/data-factory';
import { recordFunctionalCoverage } from './coverage/runtime';
import { mockAuth } from './mocks/handlers';

/**
 * 药师工作站基础 E2E 测试
 */
test.describe('药师工作站 - 基础功能', { tag: ['@smoke', '@regression'] }, () => {
  test.beforeEach(async ({ authenticatedPharmacistPage }) => {
    await expect(authenticatedPharmacistPage.page).toHaveURL(/\/pharmacist/, { timeout: 10000 });
  });

  test('药师工作站页面加载正确', async ({ page }, testInfo) => {
    recordFunctionalCoverage(testInfo, { pages: ['/pharmacist'] });
    // 验证页面标题
    await expect(page.locator('h2').filter({ hasText: '药师工作站' })).toBeVisible();
    
    // 验证统计卡片
    await expect(page.locator('[data-slot="card-title"]').filter({ hasText: '待发药' }).first()).toBeVisible();
    await expect(page.locator('[data-slot="card-title"]').filter({ hasText: '今日发药' }).first()).toBeVisible();
    await expect(page.locator('[data-slot="card-title"]').filter({ hasText: '处方审核' }).first()).toBeVisible();
    await expect(page.locator('[data-slot="card-title"]').filter({ hasText: '库存预警' }).first()).toBeVisible();
    
    // 验证 Tabs
    await expect(page.getByRole('tab', { name: '待发药' })).toBeVisible();
    await expect(page.getByRole('tab', { name: '待审核' })).toBeVisible();
    await expect(page.getByRole('tab', { name: '发药记录' })).toBeVisible();
  });

  test('药师可以查看待发药处方列表', async ({ page }, testInfo) => {
    recordFunctionalCoverage(testInfo, { journeys: ['药师-待发药列表'] });
    // 设置待发药处方 Mock
    const prescriptions = PrescriptionFactory.createMany(2).map((p, i) => ({
      ...p,
      id: i + 1,
      prescriptionNo: `P202400${i + 1}`,
      patientName: `患者${i + 1}`,
      status: 3,
      statusDesc: '待发药',
    }));

    await page.route('**/api/pharmacist/prescriptions/pending**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: prescriptions,
        }),
      });
    });

    // 刷新页面获取数据
    const pendingResponse = waitForAPIResponse(page, /\/api\/pharmacist\/prescriptions\/pending/, { timeout: 10000 });
    await page.reload();
    await pendingResponse;

    // 验证待发药 Tab 是活跃的
    await expect(page.getByRole('tab', { name: /待发药/ })).toHaveAttribute('data-state', 'active');
  });

  test('药师可以切换 Tabs', async ({ page }) => {
    // 点击待审核 Tab
    await page.getByRole('tab', { name: /待审核/ }).click();
    await expect(page.getByRole('tab', { name: /待审核/ })).toHaveAttribute('data-state', 'active');

    // 点击发药记录 Tab
    await page.getByRole('tab', { name: /发药记录/ }).click();
    await expect(page.getByRole('tab', { name: /发药记录/ })).toHaveAttribute('data-state', 'active');

    // 点击待发药 Tab
    await page.getByRole('tab', { name: /待发药/ }).click();
    await expect(page.getByRole('tab', { name: /待发药/ })).toHaveAttribute('data-state', 'active');
  });

  test('刷新按钮可以重新加载数据', async ({ page }) => {
    // 点击刷新按钮
    const refreshButton = page.getByRole('button', { name: '刷新' });
    await expect(refreshButton).toBeVisible();
    const pendingResponse = waitForAPIResponse(page, /\/api\/pharmacist\/prescriptions\/pending/, { timeout: 10000 });
    await refreshButton.click();
    await pendingResponse;

    console.info('药师工作站刷新按钮测试完成');
  });
});

test.describe('药师工作站 - API 错误处理', { tag: ['@regression'] }, () => {
  test('API 500 错误处理', async ({ page }) => {
    await mockAuth(page, 'pharmacist');

    // 设置 500 错误 Mock
    await page.route('**/api/pharmacist/prescriptions/pending**', async (route) => {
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
    const pharmacist = getTestUser('pharmacist');
    await page.goto('/login');
    await page.locator('#username').fill(pharmacist.username);
    await page.locator('#password').fill(pharmacist.password);
    const pendingResponse = waitForAPIResponse(page, /\/api\/pharmacist\/prescriptions\/pending/, { timeout: 10000, status: 500 });
    await page.getByRole('button', { name: '安全登录' }).click();
    await expect(page).toHaveURL(/\/pharmacist/, { timeout: 10000 });
    await pendingResponse;

    console.info('药师工作站 500 错误处理测试完成');
  });
});
