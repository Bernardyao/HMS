import { test, expect } from './fixtures';
import { recordFunctionalCoverage } from './coverage/runtime';

test.describe('收费-日结算报表', { tag: ['@smoke', '@regression'] }, () => {
  test('可以查看日结算统计', async ({ authenticatedCashierPage }, testInfo) => {
    recordFunctionalCoverage(testInfo, {
      pages: ['/cashier/settlement'],
      journeys: ['收费-结算收费'],
    });

    const { page } = authenticatedCashierPage;

    await page.goto('/cashier/settlement');
    await expect(page.getByText('日结算报表')).toBeVisible();

    await expect(page.getByText('总收费笔数')).toBeVisible();
    await expect(page.getByText('总金额')).toBeVisible();
    await expect(page.getByText('实收净额')).toBeVisible();

    const totalChargesCard = page.locator('div').filter({ has: page.getByText('总收费笔数') }).first();
    await expect(totalChargesCard.locator('div.text-2xl').first()).toHaveText('2');
  });
});
