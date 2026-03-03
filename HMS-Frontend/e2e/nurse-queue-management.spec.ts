import { test, expect } from './fixtures';
import { LoginPage } from './pages/LoginPage';
import { NurseWorkstationPage } from './pages/NurseWorkstationPage';
import { UserFactory } from './fixtures/data-factory';
import { waitForRequestCount } from './utils/test-helpers';

/**
 * 护士排队管理测试
 * 任务 2.5: /nurse/queue/manage
 */
test.describe('护士排队管理', () => {
  let loginPage: LoginPage;
  let nursePage: NurseWorkstationPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    nursePage = new NurseWorkstationPage(page);
    
    // 登录护士账号
    const nurseUser = UserFactory.createNurse();
    await loginPage.loginAs(nurseUser);
    
    // 导航到排队管理页面
    await nursePage.gotoQueueManagement();
  });

  test('护士可以查看排队列表', async ({ page }) => {
    // Mock 排队数据
    const queueData = [
      {
        id: 1,
        queueNo: 'A001',
        patientName: '张三',
        deptName: '内科',
        doctorName: '李医生',
        status: 'waiting',
        waitTime: 15,
      },
      {
        id: 2,
        queueNo: 'A002',
        patientName: '李四',
        deptName: '内科',
        doctorName: '王医生',
        status: 'waiting',
        waitTime: 10,
      },
      {
        id: 3,
        queueNo: 'A003',
        patientName: '王五',
        deptName: '外科',
        doctorName: '张医生',
        status: 'called',
        waitTime: 0,
      },
    ];
    await nursePage.setupQueueMock(queueData);
    await page.reload();
    
    // 验证排队列表显示
    await expect(nursePage.queueList).toBeVisible();
    
    // 验证排队人数
    const queueCount = await nursePage.getQueueCount();
    expect(queueCount).toBeGreaterThan(0);
    
    // 验证患者信息显示
    await expect(page.getByText('张三')).toBeVisible();
    await expect(page.getByText('A001')).toBeVisible();
    await expect(page.getByText('内科')).toBeVisible();
  });

  test('护士可以按科室筛选排队列表', async ({ page }) => {
    const queueData = [
      { id: 1, queueNo: 'A001', patientName: '张三', deptName: '内科', doctorName: '李医生', status: 'waiting', waitTime: 15 },
      { id: 2, queueNo: 'A002', patientName: '李四', deptName: '外科', doctorName: '王医生', status: 'waiting', waitTime: 10 },
    ];
    await nursePage.setupQueueMock(queueData);
    await page.reload();
    
    // 按内科筛选
    await nursePage.filterByDepartment('内科');
    
    // 验证只显示内科患者
    await expect(page.getByText('张三')).toBeVisible();
    await expect(page.getByText('李四')).not.toBeVisible();
  });

  test('护士可以按状态筛选排队列表', async ({ page }) => {
    const queueData = [
      { id: 1, queueNo: 'A001', patientName: '张三', deptName: '内科', doctorName: '李医生', status: 'waiting', waitTime: 15 },
      { id: 2, queueNo: 'A002', patientName: '李四', deptName: '内科', doctorName: '王医生', status: 'called', waitTime: 0 },
    ];
    await nursePage.setupQueueMock(queueData);
    await page.reload();
    
    // 按候诊状态筛选
    await nursePage.filterByStatus('waiting');
    
    // 验证只显示候诊患者
    await expect(page.getByText('张三')).toBeVisible();
    await expect(page.getByText('李四')).not.toBeVisible();
  });

  test('护士可以呼叫下一位患者', async ({ page }) => {
    const queueData = [
      { id: 1, queueNo: 'A001', patientName: '张三', deptName: '内科', doctorName: '李医生', status: 'waiting', waitTime: 15 },
    ];
    await nursePage.setupQueueMock(queueData);
    await nursePage.setupCallNextMock({ queueNo: 'A001', patientName: '张三' });
    await page.reload();
    
    // 点击叫号按钮
    await nursePage.callNext();
    
    // 验证叫号成功提示
    await expect(page.getByText(/叫号成功|正在呼叫/)).toBeVisible();
    
    // 验证显示当前叫号信息
    await expect(page.getByText('当前叫号: A001')).toBeVisible();
    await expect(page.getByText('患者: 张三')).toBeVisible();
  });

  test('护士可以过号处理', async ({ page }) => {
    const queueData = [
      { id: 1, queueNo: 'A001', patientName: '张三', deptName: '内科', doctorName: '李医生', status: 'waiting', waitTime: 15 },
    ];
    await nursePage.setupQueueMock(queueData);
    await page.reload();
    
    // 点击过号按钮
    await nursePage.passPatient('张三');
    
    // 验证过号成功
    await expect(page.getByText(/已过号/)).toBeVisible();
    
    // 验证状态更新
    await expect(page.getByText('张三').locator('..').getByText('已过号')).toBeVisible();
  });

  test('护士可以转诊患者', async ({ page }) => {
    const queueData = [
      { id: 1, queueNo: 'A001', patientName: '张三', deptName: '内科', doctorName: '李医生', status: 'waiting', waitTime: 15 },
    ];
    await nursePage.setupQueueMock(queueData);
    await page.reload();
    
    // 转诊到外科
    await nursePage.transferPatient('张三', '外科');
    
    // 验证转诊成功
    await expect(page.getByText(/转诊成功/)).toBeVisible();
  });

  test('空排队列表显示提示', async ({ page }) => {
    await nursePage.setupQueueMock([]);
    await page.reload();
    
    // 验证空状态提示
    await expect(page.getByText(/暂无排队患者|当前无候诊/)).toBeVisible();
  });

  test('排队列表自动刷新', async ({ page }) => {
    const queueData = [
      { id: 1, queueNo: 'A001', patientName: '张三', deptName: '内科', doctorName: '李医生', status: 'waiting', waitTime: 15 },
    ];

    await page.route('**/api/nurse/queue/list', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: queueData,
        }),
      });
    });
    await page.reload();
    
    await waitForRequestCount(page, /\/api\/nurse\/queue\/list/, 2, { timeout: 35000 });
    
    // 验证数据仍然显示
    await expect(page.getByText('张三')).toBeVisible();
  });
});

test.describe('护士排队管理 - 权限控制', () => {
  test('非护士角色无法访问排队管理', async ({ page }) => {
    const loginPage = new LoginPage(page);
    
    // 使用医生账号登录
    const doctorUser = UserFactory.createDoctor();
    await loginPage.loginAs(doctorUser);
    
    // 尝试访问排队管理页面
    await page.goto('/nurse/queue/manage');
    
    // 验证被重定向或显示权限不足
    await expect(page.getByText(/权限不足|无权限访问/)).toBeVisible();
  });
});

test.describe('护士排队管理 - 响应式布局', () => {
  test('排队管理在移动端正常显示', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const nursePage = new NurseWorkstationPage(page);
    
    // 设置移动端视口
    await page.setViewportSize({ width: 375, height: 667 });
    
    // 登录并导航
    await loginPage.loginAs(UserFactory.createNurse());
    await nursePage.gotoQueueManagement();
    
    // Mock 数据
    await nursePage.setupQueueMock([
      { id: 1, queueNo: 'A001', patientName: '张三', deptName: '内科', doctorName: '李医生', status: 'waiting', waitTime: 15 },
    ]);
    await page.reload();
    
    // 验证移动端布局正常
    await expect(nursePage.queueList).toBeVisible();
    
    // 验证叫号按钮可用
    await expect(nursePage.callNextButton).toBeVisible();
  });
});
