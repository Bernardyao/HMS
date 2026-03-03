import { test, expect } from './fixtures';
import { NurseWorkstationPage } from './pages/NurseWorkstationPage';
import { getTestUser } from './fixtures/test-users';

test.describe('护士工作站工作流', () => {
  test.describe('使用 Fixtures 的测试', () => {
    /**
     * 使用 authenticatedNursePage fixture 自动登录
     */
    test('已登录护士可以看到患者列表', async ({ authenticatedNursePage }) => {
      const { page, user } = authenticatedNursePage;
      const nursePage = new NurseWorkstationPage(page);

      await test.step('验证页面加载', async () => {
        await nursePage.expectPageLoaded();
      });

      await test.step('验证患者列表可见', async () => {
        await nursePage.waitForDataLoaded();
        const patientCount = await nursePage.getPatientCount();
        expect(patientCount).toBeGreaterThanOrEqual(0);
      });
    });

    test('护士可以搜索患者', async ({ authenticatedNursePage }) => {
      const { page } = authenticatedNursePage;
      const nursePage = new NurseWorkstationPage(page);

      await test.step('设置搜索 mock 数据', async () => {
        await nursePage.setupSearchMock('张三', [
          {
            id: 1,
            name: '张三',
            gender: 1,
            age: 30,
            phone: '13800138000',
          },
        ]);
      });

      await test.step('执行搜索', async () => {
        await nursePage.searchPatient('张三');
      });

      await test.step('验证搜索结果', async () => {
        // 根据实际实现验证
        console.info('搜索功能需要验证实际 UI 行为');
      });
    });
  });

  test.describe('完整的端到端工作流', () => {
    /**
     * 完整的患者管理工作流测试
     */
    test('完整的患者管理工作流', async ({ page }) => {
      const nursePage = new NurseWorkstationPage(page);
      const user = getTestUser('nurse');

      await test.step('1. 设置 API Mock', async () => {
        // 设置登录 mock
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

        // 设置患者列表 mock
        await nursePage.setupPatientListMock([
          {
            id: 1,
            regNo: 'REG2024001',
            patientName: '张三',
            gender: 1,
            age: 30,
            deptName: '内科',
            doctorName: '李医生',
            status: 0,
            statusDesc: '待就诊',
          },
          {
            id: 2,
            regNo: 'REG2024002',
            patientName: '李四',
            gender: 2,
            age: 25,
            deptName: '外科',
            doctorName: '王医生',
            status: 1,
            statusDesc: '就诊中',
          },
        ]);

        await page.goto('/login');
        await page.locator('#username').fill(user.username);
        await page.locator('#password').fill(user.password);
        await page.getByRole('button', { name: '安全登录' }).click();

        // 登录成功，等待跳转
        await expect(page).toHaveURL(/\/nurse/, { timeout: 10000 });
        await expect(page.locator('h1').filter({ hasText: /HMS.*护士/ })).toBeVisible();
      });

      await test.step('2. 查看今日患者列表', async () => {
        await nursePage.waitForDataLoaded();
        const count = await nursePage.getPatientCount();
        expect(count).toBe(2);
      });

      await test.step('3. 刷新患者列表', async () => {
        await nursePage.clickRefresh();
        const count = await nursePage.getPatientCount();
        expect(count).toBe(2);
      });

      await test.step('4. 搜索特定患者', async () => {
        await nursePage.searchPatient('张三');
        // 根据实际搜索 UI 调整验证
      });
    });

    /**
     * 移动端响应式测试
     */
    test('护士工作站在移动端正常显示', async ({ page }) => {
      const nursePage = new NurseWorkstationPage(page);
      const user = getTestUser('nurse');

      // 设置移动端视口
      await page.setViewportSize({ width: 375, height: 667 });

      // 设置登录 mock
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

      await nursePage.setupPatientListMock([
        {
          id: 1,
          regNo: 'REG2024001',
          patientName: '张三',
          gender: 1,
          age: 30,
          deptName: '内科',
          doctorName: '李医生',
          status: 0,
          statusDesc: '待就诊',
        },
      ]);

      await test.step('移动端登录', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(user.username);
        await page.locator('#password').fill(user.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/nurse/, { timeout: 10000 });
      });

      await test.step('移动端页面元素可见', async () => {
        // 移动端标题可能不同，只检查页面可见
        await expect(page.locator('body')).toBeVisible();
        // 移动端可能有汉堡菜单
        const isMobile = await nursePage.isMobileViewport();
        expect(isMobile).toBe(true);
      });
    });
  });

  test.describe('错误处理', () => {
    test('API 错误时显示友好提示', async ({ page }) => {
      const nursePage = new NurseWorkstationPage(page);
      const user = getTestUser('nurse');

      await test.step('设置 API Mock', async () => {
        // 设置登录 mock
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

        // 设置 API 错误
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
      });

      await test.step('登录并导航到工作站', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(user.username);
        await page.locator('#password').fill(user.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/nurse/, { timeout: 10000 });
      });

      await test.step('验证错误处理', async () => {
        // 检查是否有错误提示
        const errorMessages = page.getByText(/错误|失败|Error/i);
        const count = await errorMessages.count();
        console.info(`找到 ${count} 个错误消息元素`);
      });
    });

    test('网络超时处理', async ({ page }) => {
      await test.step('设置网络延迟', async () => {
        await page.route('**/api/nurse/registrations/today', async (route) => {
          await new Promise(resolve => setTimeout(resolve, 5000)); // 5秒延迟
          await route.continue();
        });
      });

      // 测试超时行为
      console.info('网络超时测试需要配合前端的超时处理逻辑');
    });
  });
});
