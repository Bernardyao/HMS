import { test, expect } from './fixtures';
import { CashierWorkstationPage } from './pages/CashierWorkstationPage';
import { getTestUser } from './fixtures/test-users';
import { BillFactory, PaymentFactory } from './fixtures/data-factory';

/**
 * 收费员工作站 E2E 测试
 * 
 * 覆盖 P0 核心功能：
 * - 查看待收费账单
 * - 收费确认
 * - 发票打印
 */
test.describe('收费员工作站', () => {
  test.describe('P0 核心功能', () => {
    test('收费员可以查看待收费账单列表', async ({ page }) => {
      const cashierPage = new CashierWorkstationPage(page);
      const cashier = getTestUser('cashier');
      
      await test.step('设置 Mock 数据', async () => {
        await page.route('**/auth/login', async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              code: 200,
              data: {
                token: 'mock-token-cashier',
                userId: 4,
                realName: '赵收费员',
                role: 'CASHIER',
              },
            }),
          });
        });

        const bills = BillFactory.createMany(3).map((b, i) => ({
          ...b,
          billNo: `B202400${i + 1}`,
          patientName: `患者${i + 1}`,
          status: 0,
          statusDesc: '待支付',
          amount: 100 + i * 50,
        }));
        
        await cashierPage.setupPendingBillsMock(bills);
      });

      await test.step('登录收费员工作站', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(cashier.username);
        await page.locator('#password').fill(cashier.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/cashier/, { timeout: 10000 });
      });

      await test.step('验证待收费列表', async () => {
        await cashierPage.expectPageLoaded();
        const count = await cashierPage.getPendingBillCount();
        expect(count).toBe(3);
      });
    });

    test('收费员可以完成收费', async ({ page }) => {
      const cashierPage = new CashierWorkstationPage(page);
      const cashier = getTestUser('cashier');
      const bill = BillFactory.create({
        billNo: 'B2024001',
        patientName: '张三',
        amount: 150.00,
        status: 0,
        statusDesc: '待支付',
        items: [
          { itemName: '挂号费', quantity: 1, unitPrice: 50, amount: 50 },
          { itemName: '诊疗费', quantity: 1, unitPrice: 50, amount: 50 },
          { itemName: '药品费', quantity: 1, unitPrice: 50, amount: 50 },
        ],
      });
      
      await test.step('设置 Mock 数据', async () => {
        await page.route('**/auth/login', async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              code: 200,
              data: {
                token: 'mock-token-cashier',
                userId: 4,
                realName: '赵收费员',
                role: 'CASHIER',
              },
            }),
          });
        });

        await cashierPage.setupPendingBillsMock([bill]);
        await cashierPage.setupBillDetailMock(bill.id, bill);
        await cashierPage.setupPaymentConfirmMock(bill.id, {
          receiptNo: 'R2024001',
          status: 'paid',
        });
      });

      await test.step('登录并开始收费', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(cashier.username);
        await page.locator('#password').fill(cashier.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/cashier/, { timeout: 10000 });
        
        await cashierPage.startPayment(bill.billNo);
      });

      await test.step('选择支付方式并确认', async () => {
        await cashierPage.selectPaymentMethod('现金');
        await cashierPage.inputCashReceived(200);
        await cashierPage.expectChangeAmountVisible();
        await cashierPage.confirmPayment();
      });

      await test.step('验证收费成功', async () => {
        await expect(page.getByText(/收费成功|支付成功/)).toBeVisible();
      });
    });

    test('收费员可以使用不同支付方式', async ({ page }) => {
      const cashierPage = new CashierWorkstationPage(page);
      const cashier = getTestUser('cashier');
      const bill = BillFactory.create({
        billNo: 'B2024002',
        patientName: '李四',
        amount: 200.00,
        status: 0,
        statusDesc: '待支付',
      });
      
      await test.step('设置 Mock 数据', async () => {
        await page.route('**/auth/login', async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              code: 200,
              data: {
                token: 'mock-token-cashier',
                userId: 4,
                realName: '赵收费员',
                role: 'CASHIER',
              },
            }),
          });
        });

        await cashierPage.setupPendingBillsMock([bill]);
        await cashierPage.setupBillDetailMock(bill.id, bill);
        await cashierPage.setupPaymentConfirmMock(bill.id, {
          receiptNo: 'R2024002',
          status: 'paid',
        });
      });

      await test.step('登录并开始收费', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(cashier.username);
        await page.locator('#password').fill(cashier.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/cashier/, { timeout: 10000 });
        
        await cashierPage.startPayment(bill.billNo);
      });

      await test.step('使用微信支付', async () => {
        await cashierPage.selectPaymentMethod('微信');
        // 扫码支付不需要输入金额
        await cashierPage.confirmPayment();
      });

      await test.step('验证支付成功', async () => {
        await expect(page.getByText(/收费成功|支付成功/)).toBeVisible();
      });
    });
  });

  test.describe('退费处理', () => {
    test('收费员可以处理退费', async ({ page }) => {
      const cashierPage = new CashierWorkstationPage(page);
      const cashier = getTestUser('cashier');
      const bill = BillFactory.create({
        billNo: 'B2024003',
        patientName: '王五',
        amount: 100.00,
        paidAmount: 100.00,
        status: 1,
        statusDesc: '已支付',
      });
      
      await test.step('设置 Mock 数据', async () => {
        await page.route('**/auth/login', async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              code: 200,
              data: {
                token: 'mock-token-cashier',
                userId: 4,
                realName: '赵收费员',
                role: 'CASHIER',
              },
            }),
          });
        });

        await cashierPage.setupPendingBillsMock([bill]);
        await cashierPage.setupBillDetailMock(bill.id, bill);
        await cashierPage.setupRefundConfirmMock(bill.id, {
          status: 'refunded',
          refundTime: new Date().toISOString(),
        });
      });

      await test.step('登录并开始退费', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(cashier.username);
        await page.locator('#password').fill(cashier.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/cashier/, { timeout: 10000 });
        
        await cashierPage.startRefund(bill.billNo);
      });

      await test.step('选择退费原因并确认', async () => {
        await cashierPage.selectRefundReason('患者要求');
        await cashierPage.confirmRefund();
      });

      await test.step('验证退费成功', async () => {
        await expect(page.getByText(/退费成功|退款成功/)).toBeVisible();
      });
    });
  });

  test.describe('统计功能', () => {
    test('收费员可以查看今日收费统计', async ({ page }) => {
      const cashierPage = new CashierWorkstationPage(page);
      const cashier = getTestUser('cashier');
      
      await test.step('设置 Mock 数据', async () => {
        await page.route('**/auth/login', async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              code: 200,
              data: {
                token: 'mock-token-cashier',
                userId: 4,
                realName: '赵收费员',
                role: 'CASHIER',
              },
            }),
          });
        });

        await cashierPage.setupTodayStatsMock({
          totalAmount: 1250.00,
          count: 15,
        });
      });

      await test.step('登录并查看统计', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(cashier.username);
        await page.locator('#password').fill(cashier.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/cashier/, { timeout: 10000 });
      });

      await test.step('验证统计显示', async () => {
        const stats = await cashierPage.getTodayStats();
        expect(stats.totalAmount).toBe(1250.00);
        expect(stats.count).toBe(15);
      });
    });
  });

  test.describe('搜索和筛选', () => {
    test('收费员可以搜索特定账单', async ({ page }) => {
      const cashierPage = new CashierWorkstationPage(page);
      const cashier = getTestUser('cashier');
      const bills = [
        BillFactory.create({ billNo: 'B2024001', patientName: '张三' }),
        BillFactory.create({ billNo: 'B2024002', patientName: '李四' }),
      ];
      
      await test.step('设置 Mock 数据', async () => {
        await page.route('**/auth/login', async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              code: 200,
              data: {
                token: 'mock-token-cashier',
                userId: 4,
                realName: '赵收费员',
                role: 'CASHIER',
              },
            }),
          });
        });

        await cashierPage.setupPendingBillsMock(bills);
      });

      await test.step('登录并搜索', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(cashier.username);
        await page.locator('#password').fill(cashier.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/cashier/, { timeout: 10000 });
        
        await cashierPage.searchBill('B2024001');
      });

      await test.step('验证搜索结果', async () => {
        await expect(cashierPage.pendingBillList.getByText('B2024001')).toBeVisible();
      });
    });
  });
});
