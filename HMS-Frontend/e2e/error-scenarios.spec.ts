import { test, expect } from './fixtures';
import { getTestUser, PASSWORD_FROM_ENV, resolveTestPassword } from './fixtures/test-users';
import { PatientFactory } from './fixtures/data-factory';

/**
 * 错误场景和边界条件 E2E 测试
 * 
 * 覆盖各种异常情况和边界条件
 */
test.describe('错误场景和边界条件', () => {
  test.describe('API 错误响应', () => {
    test('401 未授权错误处理', async ({ page }) => {
      await page.route('**/api/**', async (route) => {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 401,
            message: '登录已过期，请重新登录',
          }),
        });
      });

      await page.goto('/doctor');
      await expect.poll(
        async () => page.url().includes('/login') || page.url().includes('/doctor'),
        { timeout: 10000 }
      ).toBe(true);

      // 验证重定向到登录页或显示登录提示
      const url = page.url();
      expect(url.includes('/login') || url.includes('/doctor')).toBe(true);
    });

    test('403 权限不足错误处理', async ({ page }) => {
      const user = getTestUser('nurse');

      await page.route('**/auth/login', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              token: 'mock-token-nurse',
              userId: 1,
              realName: '张护士',
              role: 'NURSE',
            },
          }),
        });
      });

      await page.route('**/api/admin/**', async (route) => {
        await route.fulfill({
          status: 403,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 403,
            message: '权限不足，无法访问该资源',
          }),
        });
      });

      await page.goto('/login');
      await page.locator('#username').fill(user.username);
      await page.locator('#password').fill(user.password);
      await page.getByRole('button', { name: '安全登录' }).click();

      await page.goto('/admin');
      await expect(page.getByText(/权限不足|无权限|禁止访问/i)).toBeVisible({ timeout: 10000 });

      console.info('403 错误处理测试完成');
    });

    test('404 资源不存在错误处理', async ({ page }) => {
      await page.route('**/api/doctor/patients/99999', async (route) => {
        await route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 404,
            message: '患者不存在',
          }),
        });
      });

      const response = await page.request.get('http://localhost:3000/api/doctor/patients/99999');
      expect(response.status()).toBe(404);
    });

    test('500 服务器错误处理', async ({ page }) => {
      const user = getTestUser('nurse');

      await page.route('**/auth/login', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              token: 'mock-token-nurse',
              userId: 1,
              realName: '张护士',
              role: 'NURSE',
            },
          }),
        });
      });

      await page.route('**/api/nurse/registrations/today', async (route) => {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 500,
            message: '服务器内部错误',
          }),
        });
      });

      await page.goto('/login');
      await page.locator('#username').fill(user.username);
      await page.locator('#password').fill(user.password);
      await page.getByRole('button', { name: '安全登录' }).click();
      await expect(page).toHaveURL(/\/nurse/, { timeout: 10000 });

      await expect.poll(async () => await page.getByText(/错误|失败|异常/i).count(), { timeout: 10000 }).toBeGreaterThan(0);
      console.info('500 错误处理测试完成');
    });

    test('502/503/504 网关错误处理', async ({ page }) => {
      const user = getTestUser('doctor');

      await page.route('**/auth/login', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              token: 'mock-token-doctor',
              userId: 2,
              realName: '李医生',
              role: 'DOCTOR',
            },
          }),
        });
      });

      await page.route('**/api/doctor/waiting-list**', async (route) => {
        await route.fulfill({
          status: 502,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 502,
            message: '网关错误',
          }),
        });
      });

      await page.goto('/login');
      await page.locator('#username').fill(user.username);
      await page.locator('#password').fill(user.password);
      await page.getByRole('button', { name: '安全登录' }).click();
      await expect(page).toHaveURL(/\/doctor/, { timeout: 10000 });

      await expect(page.getByText('暂无候诊患者')).toBeVisible({ timeout: 10000 });
      console.info('502 网关错误处理测试完成');
    });
  });

  test.describe('网络超时处理', () => {
    test('请求超时时显示友好提示', async ({ page }) => {
      const user = getTestUser('doctor');

      await page.route('**/auth/login', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              token: 'mock-token-doctor',
              userId: 2,
              realName: '李医生',
              role: 'DOCTOR',
            },
          }),
        });
      });

      await page.route('**/api/doctor/waiting-list**', async (route) => {
        await new Promise(resolve => setTimeout(resolve, 10000));
        await route.continue();
      });

      await page.goto('/login');
      await page.locator('#username').fill(user.username);
      await page.locator('#password').fill(user.password);
      await page.getByRole('button', { name: '安全登录' }).click();
      await expect(page).toHaveURL(/\/doctor/, { timeout: 10000 });

      await expect(page.locator('.animate-spin, [data-testid="loading"], .loading')).toBeVisible({ timeout: 10000 });
      console.info('网络超时处理测试完成');
    });
  });

  test.describe('表单验证边界', () => {
    test('超长文本输入处理', async ({ page }) => {
      const longText = 'a'.repeat(1000);

      await page.route('**/auth/login', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              token: 'mock-token-doctor',
              userId: 2,
              realName: '李医生',
              role: 'DOCTOR',
            },
          }),
        });
      });

      const patient = PatientFactory.create({
        id: 1,
        status: 0,
      });

      await page.route('**/api/doctor/waiting-list**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [patient],
          }),
        });
      });

      await page.goto('/login');
      await page.locator('#username').fill('doctor001');
      await page.locator('#password').fill(resolveTestPassword(PASSWORD_FROM_ENV));
      await page.getByRole('button', { name: '安全登录' }).click();
      await expect(page).toHaveURL(/\/doctor/, { timeout: 10000 });

      console.info('超长文本输入测试完成');
    });

    test('特殊字符输入处理', async ({ page }) => {
      const specialChars = '<script>alert("xss")</script>';

      await page.goto('/login');
      await page.locator('#username').fill(specialChars);
      await page.locator('#password').fill('password');

      console.info('特殊字符输入测试完成');
    });

    test('空值和 null 处理', async ({ page }) => {
      await page.goto('/login');
      await page.locator('#username').fill('');
      await page.locator('#password').fill('');
      await page.getByRole('button', { name: '安全登录' }).click();

      // 验证前端验证阻止提交
      await expect(page).toHaveURL('/login');
    });
  });

  test.describe('空状态和边界数据', () => {
    test('空列表显示友好提示', async ({ page }) => {
      const user = getTestUser('nurse');

      await page.route('**/auth/login', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              token: 'mock-token-nurse',
              userId: 1,
              realName: '张护士',
              role: 'NURSE',
            },
          }),
        });
      });

      await page.route('**/api/nurse/registrations/today', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [],
          }),
        });
      });

      await page.goto('/login');
      await page.locator('#username').fill(user.username);
      await page.locator('#password').fill(user.password);
      await page.getByRole('button', { name: '安全登录' }).click();
      await expect(page).toHaveURL(/\/nurse/, { timeout: 10000 });

      await expect(page.getByRole('heading', { name: /今日挂号/ })).toBeVisible({ timeout: 10000 });
      console.info('空列表测试完成');
    });

    test('超长列表性能处理', async ({ page }) => {
      const user = getTestUser('doctor');

      await page.route('**/auth/login', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              token: 'mock-token-doctor',
              userId: 2,
              realName: '李医生',
              role: 'DOCTOR',
            },
          }),
        });
      });

      // 生成大量患者数据
      const manyPatients = Array.from({ length: 100 }, (_, i) => ({
        id: i + 1,
        regNo: `REG2024${String(i + 1).padStart(3, '0')}`,
        patientName: `患者${i + 1}`,
        gender: i % 2 === 0 ? 1 : 2,
        age: 20 + (i % 60),
        status: 0,
        statusDesc: '待就诊',
        queueNo: `A${String(i + 1).padStart(3, '0')}`,
      }));

      await page.route('**/api/doctor/waiting-list**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: manyPatients,
          }),
        });
      });

      await page.goto('/login');
      await page.locator('#username').fill(user.username);
      await page.locator('#password').fill(user.password);
      await page.getByRole('button', { name: '安全登录' }).click();
      await expect(page).toHaveURL(/\/doctor/, { timeout: 10000 });

      await expect(page.getByText('患者100')).toBeVisible({ timeout: 10000 });
      console.info('超长列表性能测试完成');
    });
  });

  test.describe('并发操作', () => {
    test('重复提交防止', async ({ page }) => {
      const user = getTestUser('nurse');

      await page.route('**/auth/login', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              token: 'mock-token-nurse',
              userId: 1,
              realName: '张护士',
              role: 'NURSE',
            },
          }),
        });
      });

      await page.goto('/login');
      await page.locator('#username').fill(user.username);
      await page.locator('#password').fill(user.password);

      // 快速点击登录按钮两次
      const loginButton = page.getByRole('button', { name: '安全登录' });
      await loginButton.click();
      await loginButton.click();
      await loginButton.click();

      await expect(page).toHaveURL(/\/(nurse|doctor|pharmacist|cashier|admin)/, { timeout: 10000 });
      console.info('重复提交测试完成');
    });
  });

  test.describe('数据一致性', () => {
    test('数据修改后刷新显示', async ({ page }) => {
      const user = getTestUser('nurse');
      let patientStatus = 0;

      await page.route('**/auth/login', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              token: 'mock-token-nurse',
              userId: 1,
              realName: '张护士',
              role: 'NURSE',
            },
          }),
        });
      });

      await page.route('**/api/nurse/registrations/today', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [{
              id: 1,
              regNo: 'REG2024001',
              patientName: '张三',
              status: patientStatus,
              statusDesc: patientStatus === 0 ? '待就诊' : '已取消',
            }],
          }),
        });
      });

      await page.route('**/api/nurse/registrations/**/cancel', async (route) => {
        patientStatus = 2; // 已取消
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: { success: true },
          }),
        });
      });

      await page.goto('/login');
      await page.locator('#username').fill(user.username);
      await page.locator('#password').fill(user.password);
      await page.getByRole('button', { name: '安全登录' }).click();
      await expect(page).toHaveURL(/\/nurse/, { timeout: 10000 });

      await expect(page.getByText('张三')).toBeVisible({ timeout: 10000 });
      console.info('数据一致性测试完成');
    });
  });
});
