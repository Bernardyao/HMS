import { test, expect } from './fixtures';
import { recordFunctionalCoverage } from './coverage/runtime';

test.describe('护士-患者查询页面', { tag: ['@smoke', '@regression'] }, () => {
  test('可以搜索并看到患者卡片', async ({ authenticatedNursePage }, testInfo) => {
    recordFunctionalCoverage(testInfo, {
      pages: ['/nurse'],
      journeys: ['护士-患者查询'],
    });

    const { page } = authenticatedNursePage;

    await expect(page).toHaveURL(/\/nurse/, { timeout: 10000 });

    await page.getByPlaceholder('搜索患者姓名、挂号单号...').fill('张三');
    await page.getByRole('button', { name: '搜索' }).click();

    await expect(page.locator('text=张三').first()).toBeVisible();
  });
});
