import { test as base, expect, type Page } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { getTestUser, type TestUser } from './test-users';
import {
  mockAdminDefaults,
  mockAuth,
  mockCashierDailySettlement,
  mockCashierPendingCharges,
  mockCommonData,
  mockDoctorWaitingList,
  mockNurseCreateRegistration,
  mockNursePatientSearch,
  mockNurseTodayRegistrations,
  mockPharmacistDefaults,
} from '../mocks/handlers';

const isRealE2E = process.env.E2E_MODE === 'real';

/**
 * 扩展的 Playwright test，提供 fixtures
 */

// 定义 fixtures 类型
interface Fixtures {
  /** 通用基础数据 Mock（自动注入） */
  mockCommonData: void;
  /** 已登录的护士用户 */
  authenticatedNursePage: { page: Page; user: TestUser };
  /** 已登录的医生用户 */
  authenticatedDoctorPage: { page: Page; user: TestUser };
  /** 已登录的药师用户 */
  authenticatedPharmacistPage: { page: Page; user: TestUser };
  /** 已登录的收费员用户 */
  authenticatedCashierPage: { page: Page; user: TestUser };
  /** 已登录的管理员用户 */
  authenticatedAdminPage: { page: Page; user: TestUser };
  /** 清除存储 */
  clearStorage: () => Promise<void>;
}

/**
 * 扩展的 test 对象
 */
export const test = base.extend<Fixtures>({
  mockCommonData: [async ({ page }, use) => {
    if (!isRealE2E) {
      await mockCommonData(page);
    }
    await use(undefined);
  }, { auto: true }],

  /**
   * Fixture: 清除存储
   */
  clearStorage: async ({ page }, use) => {
    const clear = async () => {
      await page.evaluate(() => {
        localStorage.clear();
        sessionStorage.clear();
      });
    };
    await use(clear);
  },

  /**
   * Fixture: 已登录的护士用户
   * 自动完成登录并返回 page 和 user
   */
  authenticatedNursePage: async ({ page }, use) => {
    const user = getTestUser('nurse');

    // 设置 API 拦截
    if (!isRealE2E) {
      await mockAuth(page, 'nurse');
      await mockNursePatientSearch(page, (keyword) => {
        if (keyword.includes('张三')) {
          return [
            {
              patientId: 101,
              patientNo: 'P000101',
              name: '张三',
              gender: 1,
              age: 30,
              phone: '13800138000',
              idCard: '110105199001011234',
            },
          ];
        }
        return [];
      });
      await mockNurseCreateRegistration(page, { regNo: 'REG2024001' });
      await mockNurseTodayRegistrations(page, [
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
          registrationFee: 50,
        },
      ]);
    }

    // 执行登录
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(user.username, user.password);
    await loginPage.expectLoginSuccess('nurse');

    // 提供给测试使用
    await use({ page, user });

    // 清理：登出
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
  },

  /**
   * Fixture: 已登录的医生用户
   */
  authenticatedDoctorPage: async ({ page }, use) => {
    const user = getTestUser('doctor');

    if (!isRealE2E) {
      await mockAuth(page, 'doctor');
      await mockDoctorWaitingList(page, [
        {
          id: 1,
          regNo: 'REG2024001',
          patientId: 101,
          patientName: '张三',
          gender: 1,
          age: 30,
          deptName: '内科',
          doctorName: '李医生',
          status: 0,
          statusDesc: '待就诊',
          queueNo: 'A001',
        },
      ]);
    }

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(user.username, user.password);
    await loginPage.expectLoginSuccess('doctor');

    await use({ page, user });

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
  },

  /**
   * Fixture: 已登录的药师用户
   */
  authenticatedPharmacistPage: async ({ page }, use) => {
    const user = getTestUser('pharmacist');

    if (!isRealE2E) {
      await mockAuth(page, 'pharmacist');
      await mockPharmacistDefaults(page);
    }

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(user.username, user.password);
    await loginPage.expectLoginSuccess('pharmacist');

    await use({ page, user });

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
  },

  /**
   * Fixture: 已登录的收费员用户
   */
  authenticatedCashierPage: async ({ page }, use) => {
    const user = getTestUser('cashier');

    if (!isRealE2E) {
      await mockAuth(page, 'cashier');
      await mockCashierPendingCharges(page, []);
      await mockCashierDailySettlement(page, (date) => ({
        date: date || new Date().toISOString().split('T')[0],
        cashierName: '赵收费员',
        totalCharges: 2,
        totalAmount: 200,
        refunds: { count: 0, amount: 0 },
        netCollection: 200,
        paymentBreakdown: {
          WECHAT: { count: 1, amount: 100 },
          ALIPAY: { count: 1, amount: 100 },
        },
      }));
    }

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(user.username, user.password);
    await loginPage.expectLoginSuccess('cashier');

    await use({ page, user });

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
  },

  /**
   * Fixture: 已登录的管理员用户
   */
  authenticatedAdminPage: async ({ page }, use) => {
    const user = getTestUser('admin');

    if (!isRealE2E) {
      await mockAuth(page, 'admin');
      await mockAdminDefaults(page);
    }

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(user.username, user.password);
    await loginPage.expectLoginSuccess('admin');

    await use({ page, user });

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
  },
});

// 导出 expect
export { expect };

const perTestLogs = new Map<string, string[]>();

test.beforeEach(async ({ page }, testInfo) => {
  const logs: string[] = [];
  perTestLogs.set(testInfo.testId, logs);

  page.on('console', (msg) => {
    const type = msg.type();
    if (type === 'error' || type === 'warning') {
      logs.push(`[console.${type}] ${msg.text()}`);
    }
  });

  page.on('pageerror', (err) => {
    logs.push(`[pageerror] ${String(err)}`);
  });

  page.on('requestfailed', (request) => {
    const failure = request.failure();
    logs.push(`[requestfailed] ${request.method()} ${request.url()} ${failure?.errorText || ''}`.trim());
  });
});

test.afterEach(async ({}, testInfo) => {
  const logs = perTestLogs.get(testInfo.testId);
  perTestLogs.delete(testInfo.testId);

  if (!logs || logs.length === 0) return;
  if (testInfo.status === testInfo.expectedStatus) return;

  await testInfo.attach('browser-logs', {
    body: logs.join('\n'),
    contentType: 'text/plain',
  });
});
