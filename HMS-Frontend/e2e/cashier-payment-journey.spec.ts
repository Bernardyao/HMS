import { test, expect } from './fixtures';
import { recordFunctionalCoverage } from './coverage/runtime';

test.describe('收费员旅程：收费确认', { tag: ['@journey', '@regression', '@quarantine'] }, () => {
  test('完成一次收费并展示成功提示', async ({ authenticatedCashierPage }, testInfo) => {
    recordFunctionalCoverage(testInfo, {
      pages: ['/cashier'],
      journeys: ['收费员-收费确认'],
    });

    const { page } = authenticatedCashierPage;

    await page.route('**/api/cashier/charges?status=0', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: [
            {
              id: 1,
              billNo: 'CHG001',
              registrationId: 1,
              patientId: 101,
              patientName: '张三',
              gender: 1,
              age: 30,
              deptName: '内科',
              doctorName: '李医生',
              items: [
                {
                  id: 1,
                  itemType: 'REGISTRATION',
                  itemTypeDesc: '挂号费',
                  itemName: '普通门诊挂号',
                  quantity: 1,
                  unitPrice: 50,
                  totalPrice: 50,
                },
              ],
              totalAmount: 50,
              discountAmount: 0,
              payableAmount: 50,
              status: 0,
              statusDesc: '待收费',
              createdAt: '2026-02-11T10:00:00',
            },
          ],
        }),
      });
    });

    await page.route('**/api/cashier/charges/1/pay', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: {
            success: true,
            billId: 1,
            receiptNo: 'RCPT-0001',
            paidAmount: 50,
            payMethod: 4,
            payMethodDesc: '微信支付',
            paidAt: '2026-02-11T10:01:00',
            cashierName: '收费员A',
          },
        }),
      });
    });

    await expect(page.getByRole('heading', { name: '收费员工作站' })).toBeVisible();

    const row = page.getByRole('row', { name: /CHG001/ });
    await expect(row).toBeVisible();
    await row.locator('button').last().click();
    await page.getByRole('menuitem', { name: '收费' }).click();

    await expect(page.getByText('收费确认')).toBeVisible();
    await page.getByText('微信支付').click();
    await page.getByRole('button', { name: /确认收费/ }).click();

    await expect(page.getByText(/支付成功，收据号/)).toBeVisible();
  });
});
