/**
 * 测试用户数据
 * 用于 E2E 测试的预定义用户
 */

export interface TestUser {
  username: string;
  password: string;
  role: 'nurse' | 'doctor' | 'pharmacist' | 'cashier' | 'admin';
  name: string;
}

export const PASSWORD_FROM_ENV = '__E2E_PASSWORD__';

export function resolveTestPassword(password: string): string {
  if (password !== PASSWORD_FROM_ENV) return password;
  const envPassword = process.env.E2E_PASSWORD;
  if (envPassword && envPassword.trim()) return envPassword;
  if (process.env.E2E_STRICT_PASSWORD === 'true') {
    throw new Error('E2E_PASSWORD is required to run Playwright tests');
  }
  return 'test-password';
}

export const testUsers: Record<string, TestUser> = {
  nurse: {
    username: 'nurse001',
    password: PASSWORD_FROM_ENV,
    role: 'nurse',
    name: '张护士',
  },
  doctor: {
    username: 'doctor001',
    password: PASSWORD_FROM_ENV,
    role: 'doctor',
    name: '李医生',
  },
  pharmacist: {
    username: 'pharmacist001',
    password: PASSWORD_FROM_ENV,
    role: 'pharmacist',
    name: '王药师',
  },
  cashier: {
    username: 'cashier001',
    password: PASSWORD_FROM_ENV,
    role: 'cashier',
    name: '赵收费员',
  },
  admin: {
    username: 'admin',
    password: PASSWORD_FROM_ENV,
    role: 'admin',
    name: '管理员',
  },
};

/**
 * 获取测试用户
 */
export function getTestUser(role: TestUser['role']): TestUser {
  const user = testUsers[role];
  return { ...user, password: resolveTestPassword(user.password) };
}

/**
 * 用户数据工厂
 * 用于动态生成测试用户数据
 */
export const UserFactory = {
  /**
   * 创建护士用户
   */
  createNurse(overrides: Partial<TestUser> = {}): TestUser {
    const timestamp = Date.now().toString().slice(-4);
    return {
      username: `nurse_${timestamp}`,
      password: PASSWORD_FROM_ENV,
      role: 'nurse',
      name: `护士${timestamp}`,
      ...overrides,
    };
  },

  /**
   * 创建医生用户
   */
  createDoctor(overrides: Partial<TestUser> = {}): TestUser {
    const timestamp = Date.now().toString().slice(-4);
    return {
      username: `doctor_${timestamp}`,
      password: PASSWORD_FROM_ENV,
      role: 'doctor',
      name: `医生${timestamp}`,
      ...overrides,
    };
  },

  /**
   * 创建药师用户
   */
  createPharmacist(overrides: Partial<TestUser> = {}): TestUser {
    const timestamp = Date.now().toString().slice(-4);
    return {
      username: `pharmacist_${timestamp}`,
      password: PASSWORD_FROM_ENV,
      role: 'pharmacist',
      name: `药师${timestamp}`,
      ...overrides,
    };
  },

  /**
   * 创建收费员用户
   */
  createCashier(overrides: Partial<TestUser> = {}): TestUser {
    const timestamp = Date.now().toString().slice(-4);
    return {
      username: `cashier_${timestamp}`,
      password: PASSWORD_FROM_ENV,
      role: 'cashier',
      name: `收费员${timestamp}`,
      ...overrides,
    };
  },

  /**
   * 创建管理员用户
   */
  createAdmin(overrides: Partial<TestUser> = {}): TestUser {
    const timestamp = Date.now().toString().slice(-4);
    return {
      username: `admin_${timestamp}`,
      password: PASSWORD_FROM_ENV,
      role: 'admin',
      name: `管理员${timestamp}`,
      ...overrides,
    };
  },

  /**
   * 创建指定角色的用户
   */
  create(role: TestUser['role'], overrides: Partial<TestUser> = {}): TestUser {
    switch (role) {
      case 'nurse':
        return this.createNurse(overrides);
      case 'doctor':
        return this.createDoctor(overrides);
      case 'pharmacist':
        return this.createPharmacist(overrides);
      case 'cashier':
        return this.createCashier(overrides);
      case 'admin':
        return this.createAdmin(overrides);
      default:
        throw new Error(`Unknown role: ${role}`);
    }
  },
};
