import { test, expect } from './fixtures';
import { getTestUser } from './fixtures/test-users';
import { LoginPage } from './pages/LoginPage';

test.describe('药师库存预警', () => {
  test('库存预警卡片显示低库存数量', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const pharmacist = getTestUser('pharmacist');

    await page.route('**/api/pharmacist/prescriptions/pending**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ code: 200, data: [] }),
      });
    });

    await page.route('**/api/pharmacist/prescriptions/statistics/today', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ code: 200, data: { dispensedCount: 1 } }),
      });
    });

    await page.route('**/api/pharmacist/medicines/inventory-stats', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: { totalMedicines: 100, lowStockCount: 2, expiredCount: 0, nearExpiryCount: 0 },
        }),
      });
    });

    await loginPage.goto();
    await loginPage.setupLoginMock('pharmacist');
    await loginPage.login(pharmacist.username, pharmacist.password);
    await loginPage.expectLoginSuccess('pharmacist');

    await expect(page.getByText('库存预警')).toBeVisible();
    const card = page.locator('div').filter({ has: page.getByText('库存预警') }).filter({ has: page.locator('.text-2xl') }).first();
    await expect(card.locator('.text-2xl')).toHaveText('2');
  });
});
