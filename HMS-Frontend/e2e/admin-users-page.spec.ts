import { test, expect } from './fixtures';
import { recordFunctionalCoverage } from './coverage/runtime';

test.describe('管理员-用户管理页面', { tag: ['@smoke', '@regression'] }, () => {
  test('可以打开用户管理并看到列表区域', async ({ authenticatedAdminPage }, testInfo) => {
    recordFunctionalCoverage(testInfo, { pages: ['/admin/users'], journeys: ['管理员-用户管理可用'] });

    const { page } = authenticatedAdminPage;
    await page.goto('/admin/users');

    await expect(page.getByRole('heading', { name: '用户管理' })).toBeVisible();
    await expect(page.getByText(/暂无用户数据|ID/)).toBeVisible();
  });
});
