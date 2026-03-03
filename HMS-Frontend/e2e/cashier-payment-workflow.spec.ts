import { test, expect } from './fixtures';
import { BillFactory } from './fixtures/data-factory';
import { waitForAPIResponse } from './utils/test-helpers';

/**
 * 收费员收费/退费流程 E2E 测试
 * 
 * 覆盖 J010 收费员收费确认 和 J012 收费员退费处理
 * 完整流程：查看待收费账单 -> 选择支付方式 -> 确认收费
 *          查看已收费账单 -> 申请退费 -> 确认退费
 */
test.describe('收费员收费/退费完整流程', () => {
  test.beforeEach(async ({ authenticatedCashierPage }) => {
    await expect(authenticatedCashierPage.page).toHaveURL(/\/cashier/, { timeout: 10000 });
  });

  test('收费员可以完成完整收费流程', async ({ page }) => {
    const bill = BillFactory.create({
      id: 1,
      billNo: 'B2024001',
      patientName: '张三',
      gender: 1,
      age: 35,
      status: 0,
      payableAmount: 150.00,
      discountAmount: 0,
      items: [
        { itemName: '挂号费', quantity: 1, unitPrice: 50, amount: 50 },
        { itemName: '诊疗费', quantity: 1, unitPrice: 50, amount: 50 },
        { itemName: '药品费', quantity: 1, unitPrice: 50, amount: 50 },
      ],
    });

    await test.step('1. 设置 Mock 数据', async () => {
      // 待收费账单列表
      await page.route('**/api/cashier/bills**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [bill],
          }),
        });
      });

      // 支付确认
      await page.route('**/api/cashier/bills/**/pay', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              success: true,
              receiptNo: 'R2024001',
              payTime: new Date().toISOString(),
            },
          }),
        });
      });

      // 刷新页面获取数据
      const billsResponse = waitForAPIResponse(page, /\/api\/cashier\/bills/, { timeout: 10000 });
      await page.reload();
      await billsResponse;
    });

    await test.step('2. 验证待收费列表显示', async () => {
      // 验证在待收费 Tab
      await expect(page.getByRole('tab', { name: /待收费/ })).toHaveAttribute('data-state', 'active');

      // 验证账单信息显示
      await expect(page.getByText(bill.billNo)).toBeVisible();
      await expect(page.getByText(bill.patientName)).toBeVisible();
    });

    await test.step('3. 点击收费按钮', async () => {
      // 查找并点击收费按钮
      const payButton = page.getByRole('button', { name: /收费|收款/ }).first();
      await expect(payButton).toBeVisible();
      await payButton.click();

      // 等待支付对话框打开
      await expect(page.getByText('收费确认')).toBeVisible({ timeout: 10000 });
    });

    await test.step('4. 验证支付对话框内容', async () => {
      // 验证对话框标题
      await expect(page.getByText('收费确认')).toBeVisible();

      // 验证账单信息
      await expect(page.getByText(`账单号: ${bill.billNo}`)).toBeVisible();
      await expect(page.getByText(`患者: ${bill.patientName}`)).toBeVisible();
      await expect(page.getByText(`项目数: ${bill.items.length} 项`)).toBeVisible();

      // 验证应付金额
      await expect(page.getByText(`¥${(bill.payableAmount ?? bill.amount).toFixed(2)}`)).toBeVisible();

      // 验证支付方式选项
      await expect(page.getByText('现金')).toBeVisible();
      await expect(page.getByText('医保')).toBeVisible();
      await expect(page.getByText('银行卡')).toBeVisible();
      await expect(page.getByText('微信支付')).toBeVisible();
      await expect(page.getByText('支付宝')).toBeVisible();
    });

    await test.step('5. 选择支付方式', async () => {
      // 选择微信支付
      const wechatPayOption = page.locator('label').filter({ hasText: '微信支付' });
      await wechatPayOption.click();

      // 验证选中状态
      await expect(wechatPayOption).toHaveClass(/border-\[\#F39C12\]/);
    });

    await test.step('6. 确认收费', async () => {
      // 点击确认收费按钮
      const confirmButton = page.getByRole('button', { name: /确认收费/ });
      await expect(confirmButton).toBeVisible();
      const payResponse = waitForAPIResponse(page, /\/api\/cashier\/bills\/.*\/pay/, { timeout: 10000 });
      await confirmButton.click();
      await payResponse;

      // 验证对话框关闭
      await expect(page.getByText('收费确认')).not.toBeVisible({ timeout: 10000 });
    });
  });

  test('收费员可以选择不同支付方式', async ({ page }) => {
    const bill = BillFactory.create({
      id: 2,
      billNo: 'B2024002',
      patientName: '李四',
      payableAmount: 200.00,
    });

    await test.step('设置 Mock 并打开支付对话框', async () => {
      await page.route('**/api/cashier/bills**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [bill],
          }),
        });
      });

      const billsResponse = waitForAPIResponse(page, /\/api\/cashier\/bills/, { timeout: 10000 });
      await page.reload();
      await billsResponse;

      // 打开支付对话框
      await page.getByRole('button', { name: /收费/ }).first().click();
      await expect(page.getByText('收费确认')).toBeVisible({ timeout: 10000 });
    });

    await test.step('测试各种支付方式', async () => {
      const paymentMethods = ['现金', '医保', '银行卡', '微信支付', '支付宝'];

      for (const method of paymentMethods) {
        const option = page.locator('label').filter({ hasText: method });
        await option.click();
        await expect(option).toHaveClass(/border-\[\#F39C12\]/);
      }
    });
  });

  test('收费员可以取消收费', async ({ page }) => {
    const bill = BillFactory.create({
      id: 3,
      billNo: 'B2024003',
      patientName: '王五',
    });

    await test.step('设置 Mock 并打开支付对话框', async () => {
      await page.route('**/api/cashier/bills**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [bill],
          }),
        });
      });

      const billsResponse = waitForAPIResponse(page, /\/api\/cashier\/bills/, { timeout: 10000 });
      await page.reload();
      await billsResponse;

      // 打开支付对话框
      await page.getByRole('button', { name: /收费/ }).first().click();
      await expect(page.getByText('收费确认')).toBeVisible({ timeout: 10000 });
    });

    await test.step('点击取消', async () => {
      // 验证对话框打开
      await expect(page.getByText('收费确认')).toBeVisible();

      // 点击取消
      await page.getByRole('button', { name: /取消/ }).first().click();

      // 验证对话框关闭
      await expect(page.getByText('收费确认')).not.toBeVisible({ timeout: 10000 });
    });
  });

  test('收费员可以完成退费流程', async ({ page }) => {
    const bill = BillFactory.create({
      id: 4,
      billNo: 'B2024004',
      patientName: '赵六',
      status: 1, // 已支付
      payableAmount: 100.00,
    });

    await test.step('1. 设置 Mock 数据', async () => {
      // 已收费账单列表
      await page.route('**/api/cashier/bills**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [bill],
          }),
        });
      });

      // 退费确认
      await page.route('**/api/cashier/bills/**/refund', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              success: true,
              refundTime: new Date().toISOString(),
            },
          }),
        });
      });

      const billsResponse = waitForAPIResponse(page, /\/api\/cashier\/bills/, { timeout: 10000 });
      await page.reload();
      await billsResponse;
    });

    await test.step('2. 切换到已收费 Tab', async () => {
      await page.getByRole('tab', { name: /已收费/ }).click();

      // 验证在已收费 Tab
      await expect(page.getByRole('tab', { name: /已收费/ })).toHaveAttribute('data-state', 'active');
    });

    await test.step('3. 点击退费按钮', async () => {
      // 查找并点击退费按钮
      const refundButton = page.getByRole('button', { name: /退费|退款/ }).first();
      await expect(refundButton).toBeVisible();
      await refundButton.click();

      // 等待退费对话框打开
      await expect(page.getByText(/确认退费/)).toBeVisible({ timeout: 10000 });
    });

    await test.step('4. 验证退费对话框内容', async () => {
      // 验证标题
      await expect(page.getByText(/确认退费/)).toBeVisible();

      // 验证账单信息
      await expect(page.getByText(`账单号: ${bill.billNo}`)).toBeVisible();
      await expect(page.getByText(`患者: ${bill.patientName}`)).toBeVisible();
      await expect(page.getByText(`¥${(bill.payableAmount ?? bill.amount).toFixed(2)}`)).toBeVisible();
    });

    await test.step('5. 填写退费原因', async () => {
      // 填写退费原因
      const reasonInput = page.locator('textarea[placeholder*="原因"]');
      await reasonInput.fill('患者要求退费');
    });

    await test.step('6. 确认退费', async () => {
      // 点击确认退费按钮
      const confirmButton = page.getByRole('button', { name: /确认退费/ });
      await expect(confirmButton).toBeVisible();
      const refundResponse = waitForAPIResponse(page, /\/api\/cashier\/bills\/.*\/refund/, { timeout: 10000 });
      await confirmButton.click();
      await refundResponse;
      await expect(page.getByText(/确认退费/)).not.toBeVisible({ timeout: 10000 });
    });
  });

  test('退费必须填写原因', async ({ page }) => {
    const bill = BillFactory.create({
      id: 5,
      billNo: 'B2024005',
      patientName: '钱七',
      status: 1,
      payableAmount: 80.00,
    });

    await test.step('设置 Mock 并打开退费对话框', async () => {
      await page.route('**/api/cashier/bills**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [bill],
          }),
        });
      });

      const billsResponse = waitForAPIResponse(page, /\/api\/cashier\/bills/, { timeout: 10000 });
      await page.reload();
      await billsResponse;

      // 切换到已收费并点击退费
      await page.getByRole('tab', { name: /已收费/ }).click();
      await expect(page.getByRole('tab', { name: /已收费/ })).toHaveAttribute('data-state', 'active');
      await page.getByRole('button', { name: /退费/ }).first().click();
      await expect(page.getByText(/确认退费/)).toBeVisible({ timeout: 10000 });
    });

    await test.step('验证必须填写原因', async () => {
      // 不填写原因，直接点击确认
      const confirmButton = page.getByRole('button', { name: /确认退费/ });

      // 按钮应该禁用或点击后提示错误
      const isDisabled = await confirmButton.evaluate(el =>
        el.hasAttribute('disabled')
      );

      if (isDisabled) {
        console.info('退费按钮在未填写原因时禁用 - 验证通过');
      } else {
        await confirmButton.click();
        await expect.poll(async () => await page.getByText(/请输入|不能为空|必填/i).count(), { timeout: 10000 }).toBeGreaterThan(0);
        console.info('退费按钮点击后应有错误提示');
      }
    });
  });

  test('统计卡片显示正确', async ({ page }) => {
    await test.step('设置统计数据 Mock', async () => {
      await page.route('**/api/cashier/stats/today', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              todayIncome: 2580.00,
              todayRefund: 200.00,
              transactionCount: 28,
            },
          }),
        });
      });

      const statsResponse = waitForAPIResponse(page, /\/api\/cashier\/stats\/today/, { timeout: 10000 });
      await page.reload();
      await statsResponse;
    });

    await test.step('验证统计卡片', async () => {
      // 验证统计值显示
      await expect(page.getByText('待收费')).toBeVisible();
      await expect(page.getByText('今日收费')).toBeVisible();
      await expect(page.getByText('退费金额')).toBeVisible();
      await expect(page.getByText('交易笔数')).toBeVisible();
    });
  });
});
