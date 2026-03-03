import { test, expect } from './fixtures';
import { LoginPage } from './pages/LoginPage';
import { DoctorWorkstationPage } from './pages/DoctorWorkstationPage';
import { UserFactory } from './fixtures/data-factory';

/**
 * 医生病历查看测试
 * 任务 3.1: /doctor/medical-record/:id
 */
test.describe('医生病历查看', () => {
  let loginPage: LoginPage;
  let doctorPage: DoctorWorkstationPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    doctorPage = new DoctorWorkstationPage(page);
    
    // 登录医生账号
    await loginPage.loginAs(UserFactory.createDoctor());
  });

  test('医生可以查看患者的病历列表', async ({ page }) => {
    const mockPatientId = 12345;
    const medicalRecords = [
      {
        id: 1,
        visitDate: '2024-01-15',
        chiefComplaint: '头痛、发热3天',
        diagnosis: '上呼吸道感染',
        doctorName: '李医生',
        deptName: '内科',
      },
      {
        id: 2,
        visitDate: '2024-03-20',
        chiefComplaint: '血压升高1周',
        diagnosis: '高血压',
        doctorName: '王医生',
        deptName: '心内科',
      },
      {
        id: 3,
        visitDate: '2024-06-10',
        chiefComplaint: '复查',
        diagnosis: '高血压随访',
        doctorName: '李医生',
        deptName: '心内科',
      },
    ];
    
    await doctorPage.setupMedicalRecordListMock(mockPatientId, medicalRecords);
    
    // Mock 候诊患者列表
    await doctorPage.setupPatientListMock([
      { id: mockPatientId, regNo: 'R001', patientName: '张三', gender: 1, age: 35, queueNo: 'A001', status: 1, statusDesc: '候诊' },
    ]);
    
    // 导航到医生工作站
    await doctorPage.goto();
    await page.reload();
    
    // 查看患者病历列表
    await doctorPage.viewPatientMedicalRecords('张三');
    
    // 验证病历列表显示
    await expect(doctorPage.medicalRecordList).toBeVisible();
    
    // 验证病历信息
    await expect(page.getByText('2024-01-15')).toBeVisible();
    await expect(page.getByText('上呼吸道感染')).toBeVisible();
    await expect(page.getByText('2024-03-20')).toBeVisible();
    await expect(page.getByText('高血压')).toBeVisible();
  });

  test('医生可以查看特定病历详情', async ({ page }) => {
    const recordId = 1;
    const recordDetail = {
      id: recordId,
      visitDate: '2024-01-15',
      patientName: '张三',
      patientAge: 35,
      patientGender: '男',
      chiefComplaint: '头痛、发热3天，伴有咳嗽',
      presentIllness: '患者3天前开始出现头痛、发热症状，体温最高38.5℃，伴有咳嗽、咽痛...',
      pastHistory: '无特殊病史',
      diagnosis: '上呼吸道感染',
      treatment: '1. 休息，多饮水\n2. 口服药物治疗\n3. 3天后复诊',
      doctorName: '李医生',
      deptName: '内科',
      prescription: {
        prescriptionNo: 'P2024001',
        medicines: [
          { name: '阿莫西林胶囊', quantity: 2, usage: '口服，每日3次，每次1粒' },
          { name: '布洛芬缓释胶囊', quantity: 1, usage: '口服，每日2次，每次1粒' },
        ],
      },
    };
    
    await doctorPage.setupMedicalRecordDetailMock(recordId, recordDetail);
    
    // Mock 病历列表
    await doctorPage.setupMedicalRecordListMock(12345, [
      { id: 1, visitDate: '2024-01-15', chiefComplaint: '头痛、发热3天', diagnosis: '上呼吸道感染', doctorName: '李医生', deptName: '内科' },
    ]);
    await doctorPage.setupPatientListMock([
      { id: 12345, regNo: 'R001', patientName: '张三', gender: 1, age: 35, queueNo: 'A001', status: 1, statusDesc: '候诊' },
    ]);
    
    await doctorPage.goto();
    await page.reload();
    await doctorPage.viewPatientMedicalRecords('张三');
    
    // 点击病历详情
    await doctorPage.viewMedicalRecordDetail('2024-01-15');
    
    // 验证病历详情显示
    await expect(doctorPage.medicalRecordDetail).toBeVisible();
    await expect(page.getByText('头痛、发热3天，伴有咳嗽')).toBeVisible();
    await expect(page.getByText('患者3天前开始出现头痛、发热症状')).toBeVisible();
    await expect(page.getByText('上呼吸道感染')).toBeVisible();
    
    // 验证处方信息显示
    await expect(page.getByText('P2024001')).toBeVisible();
    await expect(page.getByText('阿莫西林胶囊')).toBeVisible();
    await expect(page.getByText('口服，每日3次，每次1粒')).toBeVisible();
  });

  test('病历详情可以返回列表', async ({ page }) => {
    const recordId = 1;
    const recordDetail = {
      id: recordId,
      visitDate: '2024-01-15',
      patientName: '张三',
      patientAge: 35,
      patientGender: '男',
      chiefComplaint: '头痛、发热3天',
      presentIllness: '患者3天前开始出现头痛、发热症状...',
      pastHistory: '无特殊病史',
      diagnosis: '上呼吸道感染',
      treatment: '休息，多饮水',
      doctorName: '李医生',
      deptName: '内科',
    };
    
    await doctorPage.setupMedicalRecordDetailMock(recordId, recordDetail);
    await doctorPage.setupMedicalRecordListMock(12345, [
      { id: 1, visitDate: '2024-01-15', chiefComplaint: '头痛、发热3天', diagnosis: '上呼吸道感染', doctorName: '李医生', deptName: '内科' },
    ]);
    await doctorPage.setupPatientListMock([
      { id: 12345, regNo: 'R001', patientName: '张三', gender: 1, age: 35, queueNo: 'A001', status: 1, statusDesc: '候诊' },
    ]);
    
    await doctorPage.goto();
    await page.reload();
    await doctorPage.viewPatientMedicalRecords('张三');
    await doctorPage.viewMedicalRecordDetail('2024-01-15');
    
    // 返回列表
    await doctorPage.backToMedicalRecordList();
    
    // 验证返回列表页
    await expect(doctorPage.medicalRecordList).toBeVisible();
  });

  test('空病历列表显示提示', async ({ page }) => {
    await doctorPage.setupMedicalRecordListMock(12345, []);
    await doctorPage.setupPatientListMock([
      { id: 12345, regNo: 'R001', patientName: '张三', gender: 1, age: 35, queueNo: 'A001', status: 1, statusDesc: '候诊' },
    ]);
    
    await doctorPage.goto();
    await page.reload();
    await doctorPage.viewPatientMedicalRecords('张三');
    
    // 验证空状态提示
    await expect(page.getByText(/暂无病历记录|该患者暂无就诊记录/)).toBeVisible();
  });

  test('病历详情显示患者基本信息', async ({ page }) => {
    const recordId = 1;
    const recordDetail = {
      id: recordId,
      visitDate: '2024-01-15',
      patientName: '张三',
      patientAge: 35,
      patientGender: '男',
      chiefComplaint: '头痛、发热3天',
      presentIllness: '患者3天前...',
      pastHistory: '无特殊病史',
      diagnosis: '上呼吸道感染',
      treatment: '休息，多饮水',
      doctorName: '李医生',
      deptName: '内科',
    };
    
    await doctorPage.setupMedicalRecordDetailMock(recordId, recordDetail);
    await doctorPage.setupMedicalRecordListMock(12345, [
      { id: 1, visitDate: '2024-01-15', chiefComplaint: '头痛、发热3天', diagnosis: '上呼吸道感染', doctorName: '李医生', deptName: '内科' },
    ]);
    await doctorPage.setupPatientListMock([
      { id: 12345, regNo: 'R001', patientName: '张三', gender: 1, age: 35, queueNo: 'A001', status: 1, statusDesc: '候诊' },
    ]);
    
    await doctorPage.goto();
    await page.reload();
    await doctorPage.viewPatientMedicalRecords('张三');
    await doctorPage.viewMedicalRecordDetail('2024-01-15');
    
    // 验证患者基本信息
    await expect(page.getByText('张三')).toBeVisible();
    await expect(page.getByText('35')).toBeVisible();
    await expect(page.getByText('男')).toBeVisible();
    await expect(page.getByText('李医生')).toBeVisible();
    await expect(page.getByText('内科')).toBeVisible();
  });

  test('打印病历功能', async ({ page }) => {
    const recordId = 1;
    const recordDetail = {
      id: recordId,
      visitDate: '2024-01-15',
      patientName: '张三',
      patientAge: 35,
      patientGender: '男',
      chiefComplaint: '头痛、发热3天',
      presentIllness: '患者3天前...',
      pastHistory: '无特殊病史',
      diagnosis: '上呼吸道感染',
      treatment: '休息，多饮水',
      doctorName: '李医生',
      deptName: '内科',
    };
    
    await doctorPage.setupMedicalRecordDetailMock(recordId, recordDetail);
    await doctorPage.setupMedicalRecordListMock(12345, [
      { id: 1, visitDate: '2024-01-15', chiefComplaint: '头痛、发热3天', diagnosis: '上呼吸道感染', doctorName: '李医生', deptName: '内科' },
    ]);
    await doctorPage.setupPatientListMock([
      { id: 12345, regNo: 'R001', patientName: '张三', gender: 1, age: 35, queueNo: 'A001', status: 1, statusDesc: '候诊' },
    ]);
    
    await doctorPage.goto();
    await page.reload();
    await doctorPage.viewPatientMedicalRecords('张三');
    await doctorPage.viewMedicalRecordDetail('2024-01-15');
    
    // 点击打印按钮
    await doctorPage.printMedicalRecord();
    
    // 验证打印成功提示
    await expect(page.getByText(/打印成功|准备打印/)).toBeVisible();
  });

  test('直接从 URL 访问病历详情页', async ({ page }) => {
    const mockPatientId = 12345;
    const medicalRecords = [
      { id: 1, visitDate: '2024-01-15', chiefComplaint: '头痛、发热3天', diagnosis: '上呼吸道感染', doctorName: '李医生', deptName: '内科' },
    ];
    
    await doctorPage.setupMedicalRecordListMock(mockPatientId, medicalRecords);
    
    // 直接导航到病历查看页面
    await doctorPage.gotoMedicalRecordView(mockPatientId);
    
    // 验证页面加载成功
    await expect(doctorPage.medicalRecordList).toBeVisible();
    await expect(page.getByText('2024-01-15')).toBeVisible();
  });
});

test.describe('医生病历查看 - 权限控制', () => {
  test('非医生角色无法访问病历查看页面', async ({ page }) => {
    const loginPage = new LoginPage(page);
    
    // 使用护士账号登录
    await loginPage.loginAs(UserFactory.createNurse());
    
    // 尝试访问医生病历页面
    await page.goto('/doctor/medical-records');
    
    // 验证被重定向或显示权限不足
    await expect(page.getByText(/权限不足|无权限访问/)).toBeVisible();
  });
});

test.describe('医生病历查看 - 响应式布局', () => {
  test('病历查看在移动端正常显示', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const doctorPage = new DoctorWorkstationPage(page);
    
    // 设置移动端视口
    await page.setViewportSize({ width: 375, height: 667 });
    
    // 登录并导航
    await loginPage.loginAs(UserFactory.createDoctor());
    
    const medicalRecords = [
      { id: 1, visitDate: '2024-01-15', chiefComplaint: '头痛、发热3天', diagnosis: '上呼吸道感染', doctorName: '李医生', deptName: '内科' },
    ];
    await doctorPage.setupMedicalRecordListMock(12345, medicalRecords);
    await doctorPage.setupPatientListMock([
      { id: 12345, regNo: 'R001', patientName: '张三', gender: 1, age: 35, queueNo: 'A001', status: 1, statusDesc: '候诊' },
    ]);
    
    await doctorPage.goto();
    await page.reload();
    await doctorPage.viewPatientMedicalRecords('张三');
    
    // 验证移动端布局正常
    await expect(doctorPage.medicalRecordList).toBeVisible();
    await expect(page.getByText('2024-01-15')).toBeVisible();
  });
});
