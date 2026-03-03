import { test, expect } from './fixtures';
import { recordFunctionalCoverage } from './coverage/runtime';

test.describe('管理员-核心页面', { tag: ['@smoke', '@regression'] }, () => {
  test('可以访问审计日志与报表页面', async ({ authenticatedAdminPage }, testInfo) => {
    recordFunctionalCoverage(testInfo, { pages: ['/admin', '/admin/audit-logs', '/admin/reports'] });

    const { page } = authenticatedAdminPage;

    await expect(page).toHaveURL(/\/admin/, { timeout: 10000 });

    await page.goto('/admin/audit-logs');
    await expect(page.getByRole('heading', { name: '审计日志' })).toBeVisible();

    await page.goto('/admin/reports', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: '数据统计报表' })).toBeVisible();
  });
});
