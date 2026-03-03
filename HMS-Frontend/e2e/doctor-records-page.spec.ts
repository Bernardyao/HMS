import { test, expect } from './fixtures';
import { recordFunctionalCoverage } from './coverage/runtime';

test.describe('医生-病历管理页面', { tag: ['@smoke', '@regression'] }, () => {
  test('可以打开病历管理页面', async ({ authenticatedDoctorPage }, testInfo) => {
    recordFunctionalCoverage(testInfo, { pages: ['/doctor/records'] });

    const { page } = authenticatedDoctorPage;
    await page.goto('/doctor/records');
    await expect(page.getByRole('heading', { name: '病历管理' })).toBeVisible();
    await expect(page.getByText('病历记录列表')).toBeVisible();
  });
});
