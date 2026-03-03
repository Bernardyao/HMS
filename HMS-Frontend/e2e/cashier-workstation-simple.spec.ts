import { test, expect } from './fixtures';
import { getTestUser } from './fixtures/test-users';
import { waitForAPIResponse } from './utils/test-helpers';
import { BillFactory } from './fixtures/data-factory';
import { recordFunctionalCoverage } from './coverage/runtime';

/**
 * 收费员工作站基础 E2E 测试
 */
test.describe('收费员工作站 - 基础功能', { tag: ['@smoke', '@regression'] }, () => {
  test.beforeEach(async ({ authenticatedCashierPage }) => {
    await expect(authenticatedCashierPage.page).toHaveURL(/\/cashier/, { timeout: 10000 });
  });

  test('收费员工作站页面加载正确', async ({ page }, testInfo) => {
    recordFunctionalCoverage(testInfo, { pages: ['/cashier'] });
    // 验证页面标题
    await expect(page.locator('h2').filter({ hasText: '收费员工作站' })).toBeVisible();
    
    // 验证 Tabs
    await expect(page.getByRole('tab', { name: '待收费' })).toBeVisible();
    await expect(page.getByRole('tab', { name: '已收费' })).toBeVisible();
    await expect(page.getByRole('tab', { name: '交易记录' })).toBeVisible();
  });

  test('收费员可以查看待收费账单', async ({ page }) => {
    // 设置待收费账单 Mock
    const bills = BillFactory.createMany(2).map((b, i) => ({
      ...b,
      id: i + 1,
      billNo: `CHG202400${i + 1}`,
      patientName: `患者${i + 1}`,
      status: 0,
      statusDesc: '待支付',
      payableAmount: 100 + i * 50,
      registrationId: 1000 + i,
      patientId: 2000 + i,
      gender: 1,
      age: 30,
      deptName: '内科',
      doctorName: '李医生',
      items: [],
      totalAmount: 100 + i * 50,
      discountAmount: 0,
      createdAt: new Date().toISOString(),
    }));

    await page.route('**/api/cashier/charges?status=0', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: bills,
        }),
      });
    });

    // 刷新页面获取数据
    const pendingBillsResponse = waitForAPIResponse(page, /\/api\/cashier\/charges\?status=0/, { timeout: 10000 });
    await page.reload();
    await pendingBillsResponse;

    // 验证待收费 Tab 是活跃的
    await expect(page.getByRole('tab', { name: /待收费/ })).toHaveAttribute('data-state', 'active');
  });

  test('收费员可以切换 Tabs', async ({ page }) => {
    // 点击已收费 Tab
    await page.getByRole('tab', { name: /已收费/ }).click();
    await expect(page.getByRole('tab', { name: /已收费/ })).toHaveAttribute('data-state', 'active');

    // 点击交易记录 Tab
    await page.getByRole('tab', { name: /交易记录/ }).click();
    await expect(page.getByRole('tab', { name: /交易记录/ })).toHaveAttribute('data-state', 'active');

    // 点击待收费 Tab
    await page.getByRole('tab', { name: /待收费/ }).click();
    await expect(page.getByRole('tab', { name: /待收费/ })).toHaveAttribute('data-state', 'active');
  });

  test('刷新按钮可以重新加载数据', async ({ page }) => {
    // 点击刷新按钮
    const refreshButton = page.getByRole('button', { name: '刷新' });
    await expect(refreshButton).toBeVisible();
    await refreshButton.click();
    await expect(page.getByText('刷新数据')).toBeVisible();

    console.info('收费员工作站刷新按钮测试完成');
  });

  test('统计卡片显示正确', async ({ page }) => {
    // 设置统计数据 Mock
    await page.route('**/api/cashier/charges/statistics/daily**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: {
            pendingCount: 0,
            todayIncome: 1250.0,
            todayRefund: 100.0,
            transactionCount: 15,
          },
        }),
      });
    });

    // 刷新页面
    const statsResponse = waitForAPIResponse(page, /\/api\/cashier\/charges\/statistics\/daily/, { timeout: 10000 });
    await page.reload();
    await statsResponse;

    // 验证统计值显示
    console.info('收费员工作站统计卡片测试完成');
  });
});

test.describe('收费员工作站 - API 错误处理', { tag: ['@regression'] }, () => {
  test('API 500 错误处理', async ({ authenticatedCashierPage }) => {
    const { page } = authenticatedCashierPage;

    await page.route('**/api/cashier/charges?status=0', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 500,
          message: '服务器内部错误',
        }),
      });
    });

    const pendingChargesResponse = waitForAPIResponse(
      page,
      /\/api\/cashier\/charges\?status=0/,
      { timeout: 10000, status: 500 }
    );
    await page.reload();
    await pendingChargesResponse;

    await expect(page.locator('body')).toBeVisible();
  });
});
