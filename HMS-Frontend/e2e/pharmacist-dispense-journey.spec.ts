import { test, expect } from './fixtures';
import { recordFunctionalCoverage } from './coverage/runtime';

test.describe('药师旅程：发药', { tag: ['@journey', '@regression', '@quarantine'] }, () => {
  test('发药成功并提示成功信息', async ({ authenticatedPharmacistPage }, testInfo) => {
    recordFunctionalCoverage(testInfo, {
      pages: ['/pharmacist'],
      journeys: ['药师-发药'],
    });

    const { page } = authenticatedPharmacistPage;

    await page.route('**/api/pharmacist/prescriptions/pending**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: [
            {
              id: 1,
              prescriptionNo: 'PRE-0001',
              registrationId: 1,
              patientId: 101,
              patientName: '张三',
              gender: 1,
              age: 30,
              diagnosis: '上呼吸道感染',
              doctorId: 11,
              doctorName: '李医生',
              deptName: '内科',
              items: [
                {
                  id: 1,
                  medicineId: 1,
                  medicineName: '阿莫西林',
                  specification: '0.25g*24粒',
                  unit: '盒',
                  unitPrice: 5.5,
                  quantity: 1,
                  totalPrice: 5.5,
                  dosage: '每日2次',
                  stock: 100,
                },
              ],
              totalAmount: 5.5,
              status: 3,
              statusDesc: '已缴费',
              createdAt: '2026-02-11T10:00:00',
              paidAt: '2026-02-11T10:01:00',
            },
          ],
        }),
      });
    });

    await page.route('**/api/pharmacist/prescriptions/1/dispense', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ code: 200, data: { success: true } }),
      });
    });

    await expect(page.getByRole('heading', { name: '药师工作站' })).toBeVisible();

    const row = page.getByRole('row', { name: /PRE-0001/ });
    await expect(row).toBeVisible();
    await row.locator('button').last().click();
    await page.getByRole('menuitem', { name: '发药' }).click();

    await expect(page.getByText('发药确认')).toBeVisible();
    await page.getByRole('button', { name: '确认发药' }).click();

    await expect(page.getByText('发药成功')).toBeVisible();
  });
});
