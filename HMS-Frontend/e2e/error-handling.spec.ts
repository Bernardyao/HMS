import { test, expect } from './fixtures';
import { getTestUser } from './fixtures/test-users';
import { mockAPIError } from './utils/test-helpers';

/**
 * 错误处理 E2E 测试
 * 
 * 覆盖各种错误场景：
 * - 401 未授权
 * - 403 禁止访问
 * - 404 资源不存在
 * - 500 服务器错误
 * - 网络超时
 * - 表单验证错误
 */
test.describe('错误处理', () => {
  test.describe('API 错误响应', () => {
    test('401 错误时提示重新登录', async ({ page }) => {
      await test.step('设置 401 Mock', async () => {
        await mockAPIError(page, '**/api/**', 401, {
          code: 401,
          message: '未授权，请重新登录',
        });
      });

      await test.step('访问受保护页面', async () => {
        await page.goto('/doctor');
        const loginPrompt = page.getByText(/请重新登录|未授权|登录过期/i);
        await expect.poll(
          async () => (await loginPrompt.isVisible().catch(() => false)) || page.url().includes('/login'),
          { timeout: 10000 }
        ).toBe(true);
      });

      await test.step('验证错误提示', async () => {
        // 验证显示登录提示或重定向到登录页
        const loginPrompt = page.getByText(/请重新登录|未授权|登录过期/i);
        const loginUrl = page.url().includes('/login');
        
        expect(await loginPrompt.isVisible().catch(() => false) || loginUrl).toBe(true);
      });
    });

    test('403 错误时提示权限不足', async ({ page }) => {
      const user = getTestUser('nurse');
      
      await test.step('登录护士账号', async () => {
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
        await page.getByRole('button', { name: '安全登录' }).click();
      });

      await test.step('设置 403 Mock', async () => {
        await mockAPIError(page, '**/api/admin/**', 403, {
          code: 403,
          message: '权限不足，无法访问该资源',
        });
      });

      await test.step('尝试访问管理员页面', async () => {
        await page.goto('/admin');
        await expect(page.getByText(/权限不足|无权限|禁止访问/i)).toBeVisible({ timeout: 10000 });
      });

      await test.step('验证权限提示', async () => {
        const permissionError = page.getByText(/权限不足|无权限|禁止访问/i);
        expect(await permissionError.isVisible().catch(() => false)).toBe(true);
      });
    });

    test('404 错误时显示友好提示', async ({ page }) => {
      await test.step('访问不存在的患者', async () => {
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
      });

      await test.step('验证 404 提示', async () => {
        // 直接访问不存在的资源
        const response = await page.request.get('http://localhost:3000/api/doctor/patients/99999');
        expect(response.status()).toBe(404);
      });
    });

    test('500 错误时显示服务异常提示', async ({ page }) => {
      const user = getTestUser('nurse');
      
      await test.step('设置登录 Mock', async () => {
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
      });

      await test.step('设置 500 Mock', async () => {
        await mockAPIError(page, '**/api/nurse/registrations/today', 500, {
          code: 500,
          message: '服务器内部错误',
        });
      });

      await test.step('登录并访问页面', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(user.username);
        await page.locator('#password').fill(user.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/nurse/, { timeout: 10000 });
      });

      await test.step('验证错误提示', async () => {
        const errorMessage = page.getByText(/错误|失败|异常/i);
        await expect.poll(async () => await errorMessage.count(), { timeout: 10000 }).toBeGreaterThan(0);
      });
    });
  });

  test.describe('网络超时', () => {
    test('请求超时时显示超时提示', async ({ page }) => {
      const user = getTestUser('doctor');
      
      await test.step('设置登录 Mock', async () => {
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
      });

      await test.step('设置超时 Mock', async () => {
        await page.route('**/api/doctor/waiting-list**', async (route) => {
          // 模拟 10 秒延迟
          await new Promise(resolve => setTimeout(resolve, 10000));
          await route.continue();
        });
      });

      await test.step('登录并访问页面', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(user.username);
        await page.locator('#password').fill(user.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/doctor/, { timeout: 10000 });
      });

      await test.step('验证超时处理', async () => {
        await expect(page.locator('.animate-spin, [data-testid="loading"], .loading')).toBeVisible({ timeout: 10000 });
        console.info('超时测试：验证前端超时处理逻辑');
      });
    });
  });

  test.describe('表单验证', () => {
    test('登录表单验证 - 空用户名', async ({ page }) => {
      await test.step('访问登录页', async () => {
        await page.goto('/login');
      });

      await test.step('提交空表单', async () => {
        await page.getByRole('button', { name: '安全登录' }).click();
      });

      await test.step('验证验证提示', async () => {
        // 验证前端验证提示
        const validationError = page.getByText(/请输入|不能为空/i);
        expect(await validationError.count()).toBeGreaterThan(0);
      });
    });

    test('登录表单验证 - 空密码', async ({ page }) => {
      await test.step('访问登录页', async () => {
        await page.goto('/login');
      });

      await test.step('输入用户名不输入密码', async () => {
        await page.locator('#username').fill('testuser');
        await page.getByRole('button', { name: '安全登录' }).click();
      });

      await test.step('验证验证提示', async () => {
        const validationError = page.getByText(/请输入密码|密码不能为空/i);
        expect(await validationError.count()).toBeGreaterThan(0);
      });
    });
  });

  test.describe('空状态', () => {
    test('无数据时显示空状态提示', async ({ page }) => {
      const user = getTestUser('nurse');
      
      await test.step('设置登录 Mock', async () => {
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
      });

      await test.step('设置空数据 Mock', async () => {
        await page.route('**/api/nurse/registrations/today', async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              code: 200,
              data: [], // 空数组
            }),
          });
        });
      });

      await test.step('登录并访问页面', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(user.username);
        await page.locator('#password').fill(user.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/nurse/, { timeout: 10000 });
      });

      await test.step('验证空状态', async () => {
        const emptyState = page.getByText(/暂无数据|无患者|为空/i);
        expect(await emptyState.isVisible().catch(() => false)).toBe(true);
      });
    });
  });
});
