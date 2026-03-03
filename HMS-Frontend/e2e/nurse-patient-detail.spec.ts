import { test, expect } from './fixtures';
import { LoginPage } from './pages/LoginPage';
import { NurseWorkstationPage } from './pages/NurseWorkstationPage';
import { UserFactory, PatientFactory } from './fixtures/data-factory';

/**
 * 护士患者详情页测试
 * 任务 2.4: /nurse/patient/:id
 */
test.describe('护士患者详情页', () => {
  let loginPage: LoginPage;
  let nursePage: NurseWorkstationPage;
  const mockPatientId = 12345;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    nursePage = new NurseWorkstationPage(page);
    
    // 登录护士账号
    await loginPage.loginAs(UserFactory.createNurse());
  });

  test('护士可以查看患者详情页面', async ({ page }) => {
    // Mock 患者详情数据
    const patientDetail = {
      id: mockPatientId,
      name: '张三',
      gender: '男',
      age: 35,
      phone: '13800138000',
      idCard: '110101199001011234',
      address: '北京市朝阳区xxx街道',
      medicalHistory: [
        { date: '2024-01-15', diagnosis: '上呼吸道感染', doctor: '李医生' },
        { date: '2024-03-20', diagnosis: '高血压', doctor: '王医生' },
      ],
      visitRecords: [
        { date: '2024-01-15', dept: '内科', doctor: '李医生', diagnosis: '上呼吸道感染' },
        { date: '2024-06-10', dept: '心内科', doctor: '王医生', diagnosis: '高血压随访' },
      ],
    };
    await nursePage.setupPatientDetailMock(mockPatientId, patientDetail);
    
    // 导航到患者详情页
    await nursePage.gotoPatientDetail(mockPatientId);
    
    // 验证患者信息正确显示
    await expect(page.getByText('张三')).toBeVisible();
    await expect(page.getByText('男')).toBeVisible();
    await expect(page.getByText('35')).toBeVisible();
    await expect(page.getByText('138****8000')).toBeVisible(); // 脱敏显示
    await expect(page.getByText('北京市朝阳区xxx街道')).toBeVisible();
  });

  test('患者详情显示病历历史', async ({ page }) => {
    const patientDetail = {
      id: mockPatientId,
      name: '张三',
      gender: '男',
      age: 35,
      phone: '13800138000',
      idCard: '110101199001011234',
      address: '北京市',
      medicalHistory: [
        { date: '2024-01-15', diagnosis: '上呼吸道感染', doctor: '李医生' },
        { date: '2024-03-20', diagnosis: '高血压', doctor: '王医生' },
      ],
      visitRecords: [],
    };
    await nursePage.setupPatientDetailMock(mockPatientId, patientDetail);
    await nursePage.gotoPatientDetail(mockPatientId);
    
    // 切换到病历标签
    await nursePage.switchToMedicalHistoryTab();
    
    // 验证病历历史显示
    await expect(page.getByText('2024-01-15')).toBeVisible();
    await expect(page.getByText('上呼吸道感染')).toBeVisible();
    await expect(page.getByText('李医生')).toBeVisible();
    await expect(page.getByText('2024-03-20')).toBeVisible();
    await expect(page.getByText('高血压')).toBeVisible();
  });

  test('患者详情显示就诊记录', async ({ page }) => {
    const patientDetail = {
      id: mockPatientId,
      name: '张三',
      gender: '男',
      age: 35,
      phone: '13800138000',
      idCard: '110101199001011234',
      address: '北京市',
      medicalHistory: [],
      visitRecords: [
        { date: '2024-01-15', dept: '内科', doctor: '李医生', diagnosis: '上呼吸道感染' },
        { date: '2024-06-10', dept: '心内科', doctor: '王医生', diagnosis: '高血压随访' },
      ],
    };
    await nursePage.setupPatientDetailMock(mockPatientId, patientDetail);
    await nursePage.gotoPatientDetail(mockPatientId);
    
    // 切换到就诊记录标签
    await nursePage.switchToVisitRecordsTab();
    
    // 验证就诊记录显示
    await expect(page.getByText('2024-01-15')).toBeVisible();
    await expect(page.getByText('内科')).toBeVisible();
    await expect(page.getByText('李医生')).toBeVisible();
    await expect(page.getByText('上呼吸道感染')).toBeVisible();
  });

  test('从患者列表打开详情', async ({ page }) => {
    // 先导航到护士工作站
    await nursePage.goto();
    
    // Mock 患者列表
    const patients = [
      PatientFactory.create({ id: 1, patientName: '张三', regNo: 'R001' }),
      PatientFactory.create({ id: 2, patientName: '李四', regNo: 'R002' }),
    ];
    await nursePage.setupPatientListMock(patients);
    await page.reload();
    
    // Mock 患者详情
    const patientDetail = {
      id: 1,
      name: '张三',
      gender: '男',
      age: 35,
      phone: '13800138000',
      idCard: '110101199001011234',
      address: '北京市',
      medicalHistory: [],
      visitRecords: [],
    };
    await nursePage.setupPatientDetailMock(1, patientDetail);
    
    // 点击患者详情按钮
    await nursePage.viewPatientDetail('张三');
    
    // 验证详情弹窗显示
    await expect(nursePage.patientDetailModal).toBeVisible();
    await expect(page.getByText('张三').nth(0)).toBeVisible();
  });

  test('关闭患者详情弹窗', async ({ page }) => {
    const patientDetail = {
      id: mockPatientId,
      name: '张三',
      gender: '男',
      age: 35,
      phone: '13800138000',
      idCard: '110101199001011234',
      address: '北京市',
      medicalHistory: [],
      visitRecords: [],
    };
    await nursePage.setupPatientDetailMock(mockPatientId, patientDetail);
    await nursePage.goto();
    
    // 从列表打开详情
    const patients = [PatientFactory.create({ id: mockPatientId, patientName: '张三', regNo: 'R001' })];
    await nursePage.setupPatientListMock(patients);
    await page.reload();
    await nursePage.viewPatientDetail('张三');
    
    // 关闭详情
    await nursePage.closePatientDetail();
    
    // 验证弹窗关闭
    await expect(nursePage.patientDetailModal).not.toBeVisible();
  });

  test('患者详情数据脱敏显示', async ({ page }) => {
    const patientDetail = {
      id: mockPatientId,
      name: '张三',
      gender: '男',
      age: 35,
      phone: '13800138000',
      idCard: '110101199001011234',
      address: '北京市朝阳区建国路1号',
      medicalHistory: [],
      visitRecords: [],
    };
    await nursePage.setupPatientDetailMock(mockPatientId, patientDetail);
    await nursePage.gotoPatientDetail(mockPatientId);
    
    // 验证敏感信息脱敏
    await expect(page.getByText('138****8000')).toBeVisible(); // 手机号脱敏
    await expect(page.getByText('110101********1234')).toBeVisible(); // 身份证号脱敏
  });

  test('404 患者不存在时显示错误', async ({ page }) => {
    // Mock 404 响应
    await page.route(`**/api/nurse/patients/99999`, async (route) => {
      await route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 404,
          message: '患者不存在',
        }),
      });
    });
    
    // 导航到不存在的患者
    await nursePage.gotoPatientDetail(99999);
    
    // 验证错误提示
    await expect(page.getByText(/患者不存在|未找到/)).toBeVisible();
  });

  test('患者详情页返回按钮', async ({ page }) => {
    const patientDetail = {
      id: mockPatientId,
      name: '张三',
      gender: '男',
      age: 35,
      phone: '13800138000',
      idCard: '110101199001011234',
      address: '北京市',
      medicalHistory: [],
      visitRecords: [],
    };
    await nursePage.setupPatientDetailMock(mockPatientId, patientDetail);
    await nursePage.gotoPatientDetail(mockPatientId);
    
    // 点击返回按钮
    await page.getByRole('button', { name: /返回|返回列表/ }).click();
    
    // 验证返回患者列表
    await expect(page).toHaveURL(/\/nurse/);
  });
});

test.describe('护士患者详情 - 响应式布局', () => {
  test('患者详情在移动端正常显示', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const nursePage = new NurseWorkstationPage(page);
    
    // 设置移动端视口
    await page.setViewportSize({ width: 375, height: 667 });
    
    // 登录并导航
    await loginPage.loginAs(UserFactory.createNurse());
    
    const patientDetail = {
      id: 12345,
      name: '张三',
      gender: '男',
      age: 35,
      phone: '13800138000',
      idCard: '110101199001011234',
      address: '北京市',
      medicalHistory: [],
      visitRecords: [],
    };
    await nursePage.setupPatientDetailMock(12345, patientDetail);
    await nursePage.gotoPatientDetail(12345);
    
    // 验证页面元素在移动端可见
    await expect(page.getByText('张三')).toBeVisible();
    await expect(page.getByText('男')).toBeVisible();
    
    // 验证标签页可点击
    await expect(page.getByRole('tab', { name: /病历|病史/ })).toBeVisible();
  });
});
