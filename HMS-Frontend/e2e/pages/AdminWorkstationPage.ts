import { Page, Locator, expect } from '@playwright/test';
import { WorkstationPage } from './WorkstationPage';
import { PASSWORD_FROM_ENV, resolveTestPassword } from '../fixtures/test-users';

/**
 * 管理员工作站页面对象
 * 封装管理员工作站的所有交互
 */
export class AdminWorkstationPage extends WorkstationPage {
  // 页面元素
  readonly headerTitle: Locator;
  readonly userManagementTab: Locator;
  readonly systemSettingsTab: Locator;
  readonly reportCenterTab: Locator;
  
  // 用户管理相关
  readonly userTable: Locator;
  readonly addUserButton: Locator;
  readonly editUserButton: Locator;
  readonly deleteUserButton: Locator;
  readonly resetPasswordButton: Locator;
  readonly searchUserInput: Locator;
  readonly roleFilter: Locator;
  readonly statusFilter: Locator;
  readonly applyFiltersButton: Locator;
  
  // 用户表单
  readonly userForm: Locator;
  readonly usernameInput: Locator;
  readonly realNameInput: Locator;
  readonly phoneInput: Locator;
  readonly emailInput: Locator;
  readonly roleSelect: Locator;
  readonly departmentSelect: Locator;
  readonly statusSwitch: Locator;
  readonly saveUserButton: Locator;
  readonly cancelButton: Locator;

  constructor(page: Page) {
    super(page);
    // 页面标题
    this.headerTitle = page.getByRole('heading', { name: '用户管理' })
      .or(page.locator('h2').filter({ hasText: /管理员|管理后台/ }));
    
    // 标签页
    this.userManagementTab = page.getByRole('tab', { name: /用户管理/ });
    this.systemSettingsTab = page.getByRole('tab', { name: /系统设置/ });
    this.reportCenterTab = page.getByRole('tab', { name: /报表中心/ });
    
    // 用户管理
    this.userTable = page.locator('table tbody');
    this.addUserButton = page.getByRole('button', { name: /新增用户|添加用户/ });
    this.editUserButton = page.getByRole('button', { name: /编辑/ });
    this.deleteUserButton = page.getByRole('button', { name: /删除/ });
    this.resetPasswordButton = page.getByRole('button', { name: /重置密码/ });
    this.searchUserInput = page.getByPlaceholder(/搜索用户|用户名|姓名/);
    this.roleFilter = page.getByText('角色').locator('..').locator('[data-slot="select-trigger"]');
    this.statusFilter = page.getByText('状态').locator('..').locator('[data-slot="select-trigger"]');
    this.applyFiltersButton = page.getByRole('button', { name: '查询' });
    
    // 用户表单
    this.userForm = page.locator('[data-testid="user-form"]').or(page.locator('form'));
    this.usernameInput = page.getByLabel(/用户名/).or(page.locator('input[name="username"]'));
    this.realNameInput = page.getByLabel(/真实姓名/).or(page.locator('input[name="realName"]'));
    this.phoneInput = page.getByLabel(/手机号/).or(page.locator('input[name="phone"]'));
    this.emailInput = page.getByLabel(/邮箱/).or(page.locator('input[name="email"]'));
    this.roleSelect = page.getByLabel(/角色权限/).or(page.locator('select[name="role"]'));
    this.departmentSelect = page.getByLabel(/所属科室/).or(page.locator('select[name="department"]'));
    this.statusSwitch = page.getByRole('switch').or(page.locator('input[type="checkbox"]'));
    this.saveUserButton = page.getByRole('button', { name: /保存|确认|创建/ });
    this.cancelButton = page.getByRole('button', { name: /取消/ });
  }

  getHeaderTitle(): Locator {
    return this.headerTitle;
  }

  /**
   * 导航到管理员工作站
   */
  async goto() {
    await this.page.goto('/admin');
    await this.expectPageLoaded();
  }

  /**
   * 导航到用户管理页面
   */
  async gotoUserManagement() {
    await this.page.goto('/admin/users');
    await this.expectPageLoaded();
  }

  /**
   * 切换到用户管理标签
   */
  async switchToUserManagementTab() {
    await this.userManagementTab.click();
    await expect(this.userTable).toBeVisible();
  }

  /**
   * 搜索用户
   */
  async searchUser(query: string) {
    await this.searchUserInput.fill(query);
    await this.applyFiltersButton.click();
    await this.waitForDataLoaded();
  }

  /**
   * 按角色筛选
   */
  async filterByRole(role: string) {
    const roleLabel: Record<string, string> = {
      ADMIN: '超级管理员',
      DOCTOR: '医生',
      NURSE: '护士',
      PHARMACIST: '药师',
      CASHIER: '收费员',
    };
    await this.roleFilter.click();
    await this.page.getByRole('option', { name: roleLabel[role] || role }).click();
    await this.applyFiltersButton.click();
    await this.waitForDataLoaded();
  }

  /**
   * 按状态筛选
   */
  async filterByStatus(status: 'active' | 'inactive' | 'all') {
    const statusMap = {
      active: '启用',
      inactive: '禁用',
      all: '全部'
    };
    await this.statusFilter.click();
    await this.page.getByRole('option', { name: statusMap[status] }).click();
    await this.applyFiltersButton.click();
    await this.waitForDataLoaded();
  }

  /**
   * 添加新用户
   */
  async addUser(data: {
    username: string;
    realName: string;
    role: string;
    password?: string;
  }) {
    await this.addUserButton.click();
    await expect(this.userForm).toBeVisible();
    
    await this.usernameInput.fill(data.username);
    const passwordInput = this.page.getByLabel(/密码/);
    await passwordInput.fill(resolveTestPassword(data.password ?? PASSWORD_FROM_ENV));
    await this.realNameInput.fill(data.realName);
    const roleLabel: Record<string, string> = {
      ADMIN: '超级管理员',
      DOCTOR: '医生',
      NURSE: '护士',
      PHARMACIST: '药师',
      CASHIER: '收费员',
    };
    const roleSelectTrigger = this.page.getByRole('dialog').getByText('角色').locator('..').locator('[data-slot="select-trigger"]');
    await roleSelectTrigger.click();
    await this.page.getByRole('option', { name: roleLabel[data.role] || data.role }).click();
    
    await this.saveUserButton.click();
    await expect(this.page.getByText(/用户创建成功|创建用户失败/)).toBeVisible({ timeout: 5000 });
  }

  /**
   * 编辑用户
   */
  async editUser(username: string, updates: {
    realName?: string;
    role?: string;
  }) {
    const row = this.userTable.locator('tr').filter({ hasText: username }).first();
    await row.locator('td').last().locator('button').first().click({ force: true });
    await this.page.getByRole('menuitem', { name: '编辑' }).click();
    
    await expect(this.userForm).toBeVisible();
    
    if (updates.realName) {
      await this.realNameInput.clear();
      await this.realNameInput.fill(updates.realName);
    }
    if (updates.role) {
      const roleLabel: Record<string, string> = {
        ADMIN: '超级管理员',
        DOCTOR: '医生',
        NURSE: '护士',
        PHARMACIST: '药师',
        CASHIER: '收费员',
      };
      const roleSelectTrigger = this.page.getByRole('dialog').getByText('角色').locator('..').locator('[data-slot="select-trigger"]');
      await roleSelectTrigger.click();
      await this.page.getByRole('option', { name: roleLabel[updates.role] || updates.role }).click();
    }
    
    await this.saveUserButton.click();
    await expect(this.page.getByText(/用户更新成功|更新用户失败/)).toBeVisible({ timeout: 5000 });
  }

  /**
   * 删除用户
   */
  async deleteUser(username: string) {
    const row = this.userTable.locator('tr').filter({ hasText: username }).first();
    await row.locator('td').last().locator('button').first().click({ force: true });
    await this.page.getByRole('menuitem', { name: '删除' }).click();
    
    // 确认删除
    await this.page.getByRole('button', { name: '删除' }).click();
    await expect(this.page.getByText(/用户删除成功|删除用户失败/)).toBeVisible({ timeout: 5000 });
  }

  /**
   * 重置用户密码
   */
  async resetUserPassword(username: string) {
    const row = this.userTable.locator('tr').filter({ hasText: username }).first();
    await row.locator('td').last().locator('button').first().click({ force: true });
    await this.page.getByRole('menuitem', { name: '重置密码' }).click();
    
    // 确认重置
    await this.page.getByRole('button', { name: '重置' }).click();
    await expect(this.page.getByText(/密码重置成功|重置密码失败/)).toBeVisible({ timeout: 5000 });
  }

  /**
   * 启用/禁用用户
   */
  async toggleUserStatus(username: string, enable: boolean) {
    const row = this.userTable.locator('tr').filter({ hasText: username }).first();
    const switch_ = row.getByRole('switch').first();

    const isChecked = (await switch_.getAttribute('aria-checked')) === 'true';
    if ((enable && !isChecked) || (!enable && isChecked)) {
      await switch_.click();
      await expect(this.page.getByText(/用户已启用|用户已禁用|修改用户状态失败/)).toBeVisible({ timeout: 5000 });
    }
  }

  /**
   * 获取用户数量
   */
  async getUserCount(): Promise<number> {
    return this.userTable.locator('tr').count();
  }

  /**
   * 设置用户列表 Mock
   */
  async setupUserListMock(users: Array<{
    id: number;
    username: string;
    realName: string;
    role: string;
    department: string;
    phone: string;
    email: string;
    status: string;
    lastLoginTime: string;
  }>) {
    await this.page.unroute('**/api/admin/users**');
    await this.page.route('**/api/admin/users**', async (route) => {
      if (route.request().method() !== 'GET') {
        await route.fallback();
        return;
      }
      const url = new URL(route.request().url());
      const username = url.searchParams.get('username') || '';
      const role = url.searchParams.get('role') || '';
      const status = url.searchParams.get('status');
      const page = parseInt(url.searchParams.get('page') || '0', 10);
      const size = parseInt(url.searchParams.get('size') || '20', 10);

      const normalized = users.map((u) => ({
        id: u.id,
        username: u.username,
        realName: u.realName,
        role: u.role,
        departmentName: u.department,
        status: u.status === 'inactive' ? 0 : 1,
        createdAt: '2024-01-01T00:00:00',
        lastLoginTime: u.lastLoginTime,
      }));

      const filtered = normalized.filter((u) => {
        if (username && !u.username.includes(username) && !u.realName.includes(username)) return false;
        if (role && u.role !== role) return false;
        if (status !== null && status !== undefined && status !== '' && u.status !== parseInt(status, 10)) return false;
        return true;
      });

      const start = page * size;
      const content = filtered.slice(start, start + size);
      const totalElements = filtered.length;
      const totalPages = Math.max(1, Math.ceil(totalElements / size));

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: {
            content,
            totalElements,
            totalPages,
            number: page,
            size,
          },
        }),
      });
    });
  }

  /**
   * 设置添加用户 Mock
   */
  async setupAddUserMock(response: { id: number; username: string }) {
    await this.page.route('**/api/admin/users', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: response,
        }),
      });
    });
  }

  /**
   * 设置更新用户 Mock
   */
  async setupUpdateUserMock(userId: number, response: unknown) {
    await this.page.route(`**/api/admin/users/${userId}`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: response,
        }),
      });
    });
  }

  /**
   * 设置删除用户 Mock
   */
  async setupDeleteUserMock(userId: number) {
    await this.page.route(`**/api/admin/users/${userId}`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: null,
        }),
      });
    });
  }

  /**
   * 设置重置密码 Mock
   */
  async setupResetPasswordMock(userId: number, response: { newPassword: string }) {
    await this.page.route(`**/api/admin/users/${userId}/reset-password`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: {
            userId,
            newPassword: response.newPassword,
          },
        }),
      });
    });
  }

  /**
   * 期望用户存在于列表中
   */
  async expectUserInList(username: string) {
    await expect(this.userTable.getByText(username)).toBeVisible();
  }

  /**
   * 期望用户不在列表中
   */
  async expectUserNotInList(username: string) {
    await expect(this.userTable.getByText(username)).not.toBeVisible();
  }
}
