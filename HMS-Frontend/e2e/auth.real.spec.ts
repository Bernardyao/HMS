import { test, expect } from './fixtures';
import { getTestUser } from './fixtures/test-users';
import { LoginPage } from './pages/LoginPage';

test.describe('Real E2E - 登录', { tag: ['@real'] }, () => {
  test('护士账号可以成功登录', async ({ page }) => {
    test.skip(process.env.E2E_MODE !== 'real', '仅在 real 模式运行');

    const loginPage = new LoginPage(page);
    const nurse = getTestUser('nurse');
    await loginPage.goto();
    await loginPage.login(nurse.username, nurse.password);
    await loginPage.expectLoginSuccess('nurse');
    await expect(page).toHaveURL(/\/nurse/, { timeout: 10000 });
  });

  test('医生账号可以成功登录', async ({ page }) => {
    test.skip(process.env.E2E_MODE !== 'real', '仅在 real 模式运行');

    const loginPage = new LoginPage(page);
    const doctor = getTestUser('doctor');
    await loginPage.goto();
    await loginPage.login(doctor.username, doctor.password);
    await loginPage.expectLoginSuccess('doctor');
    await expect(page).toHaveURL(/\/doctor/, { timeout: 10000 });
  });
});

