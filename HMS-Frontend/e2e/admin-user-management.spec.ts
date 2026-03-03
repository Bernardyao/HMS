import { test, expect } from './fixtures';
import { getTestUser } from './fixtures/test-users';
import { LoginPage } from './pages/LoginPage';
import { AdminWorkstationPage } from './pages/AdminWorkstationPage';

test.describe('管理员用户管理', () => {
  test.describe.configure({ mode: 'serial' });
  let loginPage: LoginPage;
  let adminPage: AdminWorkstationPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    adminPage = new AdminWorkstationPage(page);

    await adminPage.setupUserListMock([]);
    await loginPage.loginAs(getTestUser('admin'));
    await adminPage.gotoUserManagement();
  });

  test('管理员可以查看用户列表', async ({ page }) => {
    const users = [
      { id: 1, username: 'doctor1', realName: '李医生', role: 'DOCTOR', department: '内科', phone: '', email: '', status: 'active', lastLoginTime: '2024-01-20 09:30:00' },
      { id: 2, username: 'nurse1', realName: '张护士', role: 'NURSE', department: '门诊部', phone: '', email: '', status: 'active', lastLoginTime: '2024-01-19 18:00:00' },
      { id: 3, username: 'pharmacist1', realName: '王药师', role: 'PHARMACIST', department: '药房', phone: '', email: '', status: 'inactive', lastLoginTime: '2024-01-10 10:00:00' },
    ];
    await adminPage.setupUserListMock(users);
    await page.reload();

    await expect(adminPage.userTable).toBeVisible();
    await expect(page.getByText('doctor1')).toBeVisible();
    await expect(page.getByText('李医生')).toBeVisible();
    await expect(page.getByText('内科')).toBeVisible();

    const count = await adminPage.getUserCount();
    expect(count).toBe(3);
  });

  test('管理员可以搜索用户', async ({ page }) => {
    const users = [
      { id: 1, username: 'doctor1', realName: '李医生', role: 'DOCTOR', department: '内科', phone: '', email: '', status: 'active', lastLoginTime: '' },
      { id: 2, username: 'nurse1', realName: '张护士', role: 'NURSE', department: '门诊部', phone: '', email: '', status: 'active', lastLoginTime: '' },
    ];
    await adminPage.setupUserListMock(users);
    await page.reload();

    await adminPage.searchUser('doctor1');
    await expect(page.getByText('doctor1')).toBeVisible();
    await expect(page.getByText('nurse1')).not.toBeVisible();
  });

  test('管理员可以按角色筛选用户', async ({ page }) => {
    const users = [
      { id: 1, username: 'doctor1', realName: '李医生', role: 'DOCTOR', department: '内科', phone: '', email: '', status: 'active', lastLoginTime: '' },
      { id: 2, username: 'nurse1', realName: '张护士', role: 'NURSE', department: '门诊部', phone: '', email: '', status: 'active', lastLoginTime: '' },
    ];
    await adminPage.setupUserListMock(users);
    await page.reload();

    await adminPage.filterByRole('DOCTOR');
    await expect(page.getByText('doctor1')).toBeVisible();
    await expect(page.getByText('nurse1')).not.toBeVisible();
  });

  test('管理员可以按状态筛选用户', async ({ page }) => {
    const users = [
      { id: 1, username: 'active_user', realName: '正常用户', role: 'DOCTOR', department: '内科', phone: '', email: '', status: 'active', lastLoginTime: '' },
      { id: 2, username: 'inactive_user', realName: '禁用用户', role: 'NURSE', department: '门诊部', phone: '', email: '', status: 'inactive', lastLoginTime: '' },
    ];
    await adminPage.setupUserListMock(users);
    await page.reload();

    await adminPage.filterByStatus('active');
    await expect(page.getByText('active_user')).toBeVisible();
    await expect(page.getByText('inactive_user')).not.toBeVisible();
  });

  test('添加用户表单验证', async ({ page }) => {
    await adminPage.addUserButton.click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await adminPage.saveUserButton.click();

    await expect(page.getByText(/用户名至少3个字符/)).toBeVisible();
    await expect(page.getByText(/密码至少6个字符/)).toBeVisible();
    await expect(page.getByText(/请输入真实姓名/)).toBeVisible();
  });

  test('管理员可以添加新用户', async ({ page }) => {
    await adminPage.setupUserListMock([]);
    await adminPage.setupAddUserMock({ id: 4, username: 'new_doctor' });
    await page.reload();

    await adminPage.addUser({
      username: 'new_doctor',
      realName: '新医生',
      role: 'DOCTOR',
    });
  });

  test('管理员可以编辑用户信息', async ({ page }) => {
    const users = [
      { id: 1, username: 'doctor1', realName: '李医生', role: 'DOCTOR', department: '内科', phone: '', email: '', status: 'active', lastLoginTime: '' },
    ];
    await adminPage.setupUserListMock(users);
    await adminPage.setupUpdateUserMock(1, { id: 1, realName: '李主任' });
    await page.reload();

    await adminPage.editUser('doctor1', { realName: '李主任' });
  });

  test('管理员可以删除用户', async ({ page }) => {
    const users = [
      { id: 1, username: 'to_delete', realName: '待删除用户', role: 'NURSE', department: '门诊部', phone: '', email: '', status: 'active', lastLoginTime: '' },
    ];
    await adminPage.setupUserListMock(users);
    await adminPage.setupDeleteUserMock(1);
    await page.reload();

    await adminPage.deleteUser('to_delete');
  });

  test('管理员可以重置用户密码', async ({ page }) => {
    const users = [
      { id: 1, username: 'doctor1', realName: '李医生', role: 'DOCTOR', department: '内科', phone: '', email: '', status: 'active', lastLoginTime: '' },
    ];
    await adminPage.setupUserListMock(users);
    await adminPage.setupResetPasswordMock(1, { newPassword: 'Reset@TEMP' });
    await page.reload();

    await adminPage.resetUserPassword('doctor1');
    await expect(page.getByText(/新密码: Reset@TEMP/)).toBeVisible();
  });

  test('管理员可以启用/禁用用户', async ({ page }) => {
    const users = [
      { id: 1, username: 'user1', realName: '用户一', role: 'DOCTOR', department: '内科', phone: '', email: '', status: 'active', lastLoginTime: '' },
    ];
    await adminPage.setupUserListMock(users);
    await page.route('**/api/admin/users/1/status**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ code: 200, data: { id: 1, status: 0 } }),
      });
    });
    await page.reload();

    await adminPage.toggleUserStatus('user1', false);
  });

  test('重复用户名添加失败', async ({ page }) => {
    const users = [
      { id: 1, username: 'existing_user', realName: '已存在用户', role: 'DOCTOR', department: '内科', phone: '', email: '', status: 'active', lastLoginTime: '' },
    ];
    await adminPage.setupUserListMock(users);

    await page.route('**/api/admin/users', async (route) => {
      if (route.request().method() !== 'POST') {
        await route.fallback();
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ code: 400, message: '用户名已存在' }),
      });
    });

    await page.reload();
    await adminPage.addUserButton.click();

    await page.getByLabel('用户名').fill('existing_user');
    await page.getByLabel('密码').fill('test-password');
    await page.getByLabel('真实姓名').fill('新用户');
    const roleSelectTrigger = page.getByRole('dialog').getByText('角色').locator('..').locator('[data-slot="select-trigger"]');
    await roleSelectTrigger.click();
    await page.getByRole('option', { name: '医生' }).click();

    await page.getByRole('button', { name: '创建' }).click();
    await expect(page.getByText(/创建用户失败/)).toBeVisible();
    await expect(page.getByText(/用户名已存在/)).toBeVisible();
  });
});
