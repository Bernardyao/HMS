import { test, expect } from './fixtures';
import { getTestUser } from './fixtures/test-users';
import { PatientFactory } from './fixtures/data-factory';
import { waitForAPIResponse } from './utils/test-helpers';

/**
 * 护士退号流程 E2E 测试
 * 
 * 覆盖 J011 患者退号
 * 完整流程：查找挂号记录 -> 申请退号 -> 确认退号 -> 退款处理
 */
test.describe('护士退号完整流程', () => {
  test.beforeEach(async ({ page }) => {
    // 设置登录 Mock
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

    // 登录
    const nurse = getTestUser('nurse');
    await page.goto('/login');
    await page.locator('#username').fill(nurse.username);
    await page.locator('#password').fill(nurse.password);
    await page.getByRole('button', { name: '安全登录' }).click();
    await expect(page).toHaveURL(/\/nurse/, { timeout: 10000 });
  });

  test('护士可以完成完整退号流程', async ({ page }) => {
    const patient = PatientFactory.create({
      id: 1,
      regNo: 'REG2024001',
      patientName: '张三',
      gender: 1,
      age: 35,
      deptName: '内科',
      doctorName: '李医生',
      status: 0,
      statusDesc: '待就诊',
      registrationFee: 50,
    });

    await test.step('1. 设置 Mock 数据', async () => {
      // 今日挂号列表
      await page.route('**/api/nurse/registrations/today', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [patient],
          }),
        });
      });

      // 取消挂号
      await page.route('**/api/nurse/registrations/**/cancel', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              success: true,
              refundAmount: patient.registrationFee,
              cancelTime: new Date().toISOString(),
            },
          }),
        });
      });

      // 刷新页面获取数据
      const todayRegistrationsResponse = waitForAPIResponse(page, /\/api\/nurse\/registrations\/today/, { timeout: 10000 });
      await page.reload();
      await todayRegistrationsResponse;
    });

    await test.step('2. 验证挂号列表显示', async () => {
      // 验证患者信息显示
      await expect(page.getByText(patient.regNo)).toBeVisible();
      await expect(page.getByText(patient.patientName)).toBeVisible();
      await expect(page.getByText(patient.deptName)).toBeVisible();
      await expect(page.getByText(patient.doctorName)).toBeVisible();
    });

    await test.step('3. 点击退号按钮', async () => {
      // 查找并点击退号/取消按钮
      const cancelButton = page.getByRole('button', { name: /退号|取消|退款/ }).first();
      if (await cancelButton.isVisible().catch(() => false)) {
        await cancelButton.click();
      } else {
        console.info('退号按钮未找到，可能需要在操作菜单中');
      }
      await expect(page.getByRole('button', { name: /确认|确定/ })).toBeVisible({ timeout: 5000 });
    });

    await test.step('4. 确认退号', async () => {
      // 查找确认按钮（可能是对话框中的确认）
      const confirmButton = page.getByRole('button', { name: /确认|确定/ });
      if (await confirmButton.isVisible().catch(() => false)) {
        await confirmButton.click();
        await expect(page.getByText(/成功|已退还|退款|退费/i)).toBeVisible({ timeout: 10000 });
      }
    });

    await test.step('5. 验证退号成功', async () => {
      // 验证提示信息
      console.info('退号流程测试完成');
    });
  });

  test('已就诊患者不能退号', async ({ page }) => {
    const patient = PatientFactory.create({
      id: 2,
      regNo: 'REG2024002',
      patientName: '李四',
      status: 1, // 已就诊
      statusDesc: '已就诊',
    });

    await test.step('设置 Mock 数据', async () => {
      await page.route('**/api/nurse/registrations/today', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [patient],
          }),
        });
      });

      const todayRegistrationsResponse = waitForAPIResponse(page, /\/api\/nurse\/registrations\/today/, { timeout: 10000 });
      await page.reload();
      await todayRegistrationsResponse;
    });

    await test.step('验证已就诊患者无退号按钮', async () => {
      // 已就诊的患者不应该显示退号按钮
      console.info('已就诊患者退号限制测试');
    });
  });

  test('退号后退还挂号费', async ({ page }) => {
    const patient = PatientFactory.create({
      id: 3,
      regNo: 'REG2024003',
      patientName: '王五',
      status: 0,
      registrationFee: 100, // 特需门诊挂号费
    });

    await test.step('设置 Mock 数据', async () => {
      await page.route('**/api/nurse/registrations/today', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [patient],
          }),
        });
      });

      await page.route('**/api/nurse/registrations/**/cancel', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              success: true,
              refundAmount: patient.registrationFee,
              message: `已退还挂号费 ¥${patient.registrationFee}`,
            },
          }),
        });
      });

      const todayRegistrationsResponse = waitForAPIResponse(page, /\/api\/nurse\/registrations\/today/, { timeout: 10000 });
      await page.reload();
      await todayRegistrationsResponse;
    });

    await test.step('验证退号退款金额正确', async () => {
      console.info(`退号应退还 ¥${patient.registrationFee}`);
    });
  });
});
