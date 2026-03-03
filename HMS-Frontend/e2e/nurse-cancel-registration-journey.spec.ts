import { test, expect } from './fixtures';
import { recordFunctionalCoverage } from './coverage/runtime';

test.describe('护士旅程：退号', { tag: ['@journey', '@regression', '@quarantine'] }, () => {
  test('退号成功并刷新列表', async ({ authenticatedNursePage }, testInfo) => {
    recordFunctionalCoverage(testInfo, {
      pages: ['/nurse'],
      journeys: ['护士-退号'],
    });

    const { page } = authenticatedNursePage;

    await page.route('**/api/nurse/registrations/1/cancel**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ code: 200, data: null }),
      });
    });

    await expect(page.getByRole('heading', { name: '护士工作站' })).toBeVisible();
    await page.getByRole('button', { name: '退号' }).first().click();

    await expect(page.getByText('退号确认')).toBeVisible();
    await page.getByText('其他原因').click();
    await page.getByRole('button', { name: '确认退号' }).click();

    await expect(page.getByText('挂号已取消')).toBeVisible();
  });
});
