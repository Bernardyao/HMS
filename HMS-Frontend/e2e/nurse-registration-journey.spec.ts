import { test, expect } from './fixtures';
import { recordFunctionalCoverage } from './coverage/runtime';

test.describe('护士-现场挂号', { tag: ['@smoke', '@journey', '@regression'] }, () => {
  test('可以完成现场挂号并返回工作站', async ({ authenticatedNursePage }, testInfo) => {
    recordFunctionalCoverage(testInfo, {
      pages: ['/nurse/registration/new', '/nurse'],
      journeys: ['护士-现场挂号'],
    });

    const { page } = authenticatedNursePage;

    await page.goto('/nurse/registration/new');
    await expect(page.getByRole('heading', { name: '现场挂号' })).toBeVisible();

    await page.getByPlaceholder('请输入患者姓名').fill('张三');
    await page.getByPlaceholder('请输入18位身份证号').fill('110105199001011234');
    await page.getByPlaceholder('请输入11位手机号码').fill('13800138000');

    const deptTrigger = page.locator('[data-slot="select-trigger"]').nth(0);
    await deptTrigger.click();
    await page.locator('[data-slot="select-item"]').filter({ hasText: '内科' }).first().click();

    const doctorTrigger = page.locator('[data-slot="select-trigger"]').nth(1);
    await doctorTrigger.click();
    await page.locator('[data-slot="select-item"]').filter({ hasText: '李医生' }).first().click();

    await page.getByRole('button', { name: '确认挂号' }).click();
    await expect(page).toHaveURL(/\/nurse/, { timeout: 10000 });
  });
});
