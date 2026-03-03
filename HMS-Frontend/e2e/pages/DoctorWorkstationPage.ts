import { Page, Locator, expect } from '@playwright/test';
import { WorkstationPage } from './WorkstationPage';

/**
 * 医生工作站页面对象
 * 封装医生工作站的所有交互
 */
export class DoctorWorkstationPage extends WorkstationPage {
  // 页面元素
  readonly headerTitle: Locator;
  readonly patientList: Locator;
  readonly patientTable: Locator;
  readonly searchInput: Locator;
  readonly startDiagnosisButton: Locator;
  readonly refreshButton: Locator;
  
  // 诊疗相关
  readonly diagnosisForm: Locator;
  readonly chiefComplaintInput: Locator;
  readonly presentIllnessInput: Locator;
  readonly diagnosisInput: Locator;
  readonly treatmentInput: Locator;
  readonly saveRecordButton: Locator;
  
  // 处方相关
  readonly createPrescriptionButton: Locator;
  readonly prescriptionForm: Locator;
  readonly addMedicineButton: Locator;
  readonly medicineSelect: Locator;
  readonly quantityInput: Locator;
  readonly usageInput: Locator;
  readonly submitPrescriptionButton: Locator;
  readonly prescriptionPreview: Locator;

  constructor(page: Page) {
    super(page);
    // 页面标题 - 根据实际代码: <h2 className="text-2xl font-bold...">医生工作站</h2>
    this.headerTitle = page.locator('h2').filter({ hasText: '医生工作站' });
    
    // 患者列表 - 使用 Table 组件
    this.patientList = page.locator('table tbody');
    this.patientTable = page.locator('table tbody tr');
    
    // 搜索输入 - 如果存在的话
    this.searchInput = page.getByPlaceholder(/搜索|姓名/).or(page.locator('input[type="search"]'));
    
    // 接诊按钮 - 根据代码: <Button ...>接诊</Button>
    this.startDiagnosisButton = page.getByRole('button', { name: '接诊' });
    this.refreshButton = page.getByRole('button', { name: '刷新' });
    
    // 诊疗表单 - 在 DiagnosisWorkbench 组件中
    this.diagnosisForm = page.locator('[data-testid="diagnosis-form"]').or(page.locator('form'));
    this.chiefComplaintInput = page.getByLabel(/主诉/i).or(page.locator('textarea').first());
    this.presentIllnessInput = page.getByLabel(/现病史/i).or(page.locator('textarea').nth(1));
    this.diagnosisInput = page.getByLabel(/诊断/i).or(page.locator('input[placeholder*="诊断"]'));
    this.treatmentInput = page.getByLabel(/治疗方案/i).or(page.locator('textarea').nth(2));
    this.saveRecordButton = page.getByRole('button', { name: /保存|确认/ });
    
    // 处方表单
    this.createPrescriptionButton = page.getByRole('button', { name: /开处方|处方/ });
    this.prescriptionForm = page.locator('[data-testid="prescription-form"]').or(page.locator('form'));
    this.addMedicineButton = page.getByRole('button', { name: /添加|新增/ });
    this.medicineSelect = page.getByLabel(/药品/i).or(page.locator('select').first());
    this.quantityInput = page.getByLabel(/数量/i).or(page.locator('input[type="number"]').first());
    this.usageInput = page.getByLabel(/用法/i).or(page.locator('input[placeholder*="用法"]'));
    this.submitPrescriptionButton = page.getByRole('button', { name: /提交|确认|保存/ });
    this.prescriptionPreview = page.locator('[data-testid="prescription-preview"]').or(page.locator('.prescription-preview'));
  }

  getHeaderTitle(): Locator {
    return this.headerTitle;
  }

  /**
   * 导航到医生工作站
   */
  async goto() {
    await this.page.goto('/doctor');
    await this.expectPageLoaded();
  }

  /**
   * 选择患者
   */
  async selectPatient(patientName: string) {
    const patientRow = this.patientList.getByText(patientName).first();
    await expect(patientRow).toBeVisible();
    await patientRow.click();
  }

  /**
   * 开始诊疗
   */
  async startDiagnosis() {
    await this.startDiagnosisButton.click();
    // 等待跳转到诊疗页面
    await expect(this.page).toHaveURL(/\/doctor\/patient\/\d+/, { timeout: 10000 });
    await expect(this.diagnosisForm).toBeVisible();
  }

  /**
   * 填写病历
   */
  async fillMedicalRecord(data: {
    chiefComplaint: string;
    presentIllness: string;
    diagnosis: string;
    treatment: string;
  }) {
    await this.chiefComplaintInput.fill(data.chiefComplaint);
    await this.presentIllnessInput.fill(data.presentIllness);
    await this.diagnosisInput.fill(data.diagnosis);
    await this.treatmentInput.fill(data.treatment);
  }

  /**
   * 保存病历
   */
  async saveMedicalRecord() {
    await this.saveRecordButton.click();
    // 等待保存成功提示
    await expect(this.page.getByText(/保存成功|已保存/)).toBeVisible({ timeout: 5000 });
  }

  /**
   * 创建处方
   */
  async createPrescription(medicines: Array<{
    name: string;
    quantity: number;
    usage: string;
  }>) {
    await this.createPrescriptionButton.click();
    await expect(this.prescriptionForm).toBeVisible();
    
    for (const medicine of medicines) {
      await this.addMedicineButton.click();
      // 选择药品
      await this.medicineSelect.selectOption({ label: medicine.name });
      await this.quantityInput.fill(medicine.quantity.toString());
      await this.usageInput.fill(medicine.usage);
    }
  }

  /**
   * 提交处方
   */
  async submitPrescription() {
    await this.submitPrescriptionButton.click();
    // 等待提交成功
    await expect(this.page.getByText(/处方创建成功|已开具/)).toBeVisible({ timeout: 5000 });
  }

  /**
   * 获取候诊患者数量
   */
  async getPatientCount(): Promise<number> {
    return this.patientTable.count();
  }

  /**
   * 搜索患者
   */
  async searchPatient(query: string) {
    await this.searchInput.fill(query);
    await this.searchInput.press('Enter');
    await this.waitForDataLoaded();
  }

  /**
   * 设置候诊患者列表 Mock
   */
  async setupPatientListMock(patients: Array<{
    id: number;
    regNo: string;
    patientName: string;
    gender: number;
    age: number;
    queueNo?: string;
    status: number;
    statusDesc: string;
  }>) {
    await this.page.route('**/api/doctor/waiting-list**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: patients,
        }),
      });
    });
  }

  /**
   * 设置患者详情 Mock
   */
  async setupPatientDetailMock(patientId: number, data: unknown) {
    await this.page.route(`**/api/doctor/patients/${patientId}`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data,
        }),
      });
    });
  }

  /**
   * 设置病历保存 Mock
   */
  async setupSaveMedicalRecordMock(response: unknown) {
    await this.page.route('**/api/doctor/medical-records', async (route) => {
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
   * 设置处方创建 Mock
   */
  async setupCreatePrescriptionMock(response: { prescriptionNo: string; status: string }) {
    await this.page.route('**/api/doctor/prescriptions', async (route) => {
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
   * 设置药品列表 Mock
   */
  async setupMedicineListMock(medicines: unknown[]) {
    await this.page.route('**/api/medicines', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: medicines,
        }),
      });
    });
  }

  /**
   * 期望处方预览可见
   */
  async expectPrescriptionPreviewVisible() {
    await expect(this.prescriptionPreview).toBeVisible({ timeout: 5000 });
  }

  /**
   * 期望处方中包含特定药品
   */
  async expectMedicineInPrescription(medicineName: string) {
    await expect(this.prescriptionPreview.getByText(medicineName)).toBeVisible();
  }

  // ==================== 病历查看功能 ====================

  medicalRecordView!: Locator;
  medicalRecordList!: Locator;
  medicalRecordDetail!: Locator;
  viewRecordButton!: Locator;
  printRecordButton!: Locator;
  backToListButton!: Locator;

  /**
   * 初始化病历查看相关元素
   */
  initMedicalRecordViewElements() {
    this.medicalRecordView = this.page.locator('[data-testid="medical-record-view"]');
    this.medicalRecordList = this.page.locator('[data-testid="medical-record-list"]').or(this.page.locator('table tbody'));
    this.medicalRecordDetail = this.page.locator('[data-testid="medical-record-detail"]');
    this.viewRecordButton = this.page.getByRole('button', { name: /查看病历|查看详情/ });
    this.printRecordButton = this.page.getByRole('button', { name: /打印|导出/ });
    this.backToListButton = this.page.getByRole('button', { name: /返回|返回列表/ });
  }

  /**
   * 导航到病历查看页面
   */
  async gotoMedicalRecordView(patientId?: number) {
    if (patientId) {
      await this.page.goto(`/doctor/medical-record/${patientId}`);
    } else {
      await this.page.goto('/doctor/medical-records');
    }
    await this.expectPageLoaded();
    this.initMedicalRecordViewElements();
  }

  /**
   * 查看患者历史病历列表
   */
  async viewPatientMedicalRecords(patientName: string) {
    // 搜索或选择患者
    await this.searchPatient(patientName);
    // 点击查看病历按钮
    const row = this.patientList.getByText(patientName).locator('..');
    await row.locator(this.viewRecordButton).click();
    await expect(this.medicalRecordList).toBeVisible();
  }

  /**
   * 查看特定病历详情
   */
  async viewMedicalRecordDetail(recordDate: string) {
    const row = this.medicalRecordList.getByText(recordDate).locator('..');
    await row.getByRole('button', { name: /详情|查看/ }).click();
    await expect(this.medicalRecordDetail).toBeVisible();
  }

  /**
   * 返回病历列表
   */
  async backToMedicalRecordList() {
    await this.backToListButton.click();
    await expect(this.medicalRecordList).toBeVisible();
  }

  /**
   * 打印病历
   */
  async printMedicalRecord() {
    await this.printRecordButton.click();
    // 等待打印对话框或确认
    await expect(this.page.getByText(/打印成功|准备打印/)).toBeVisible({ timeout: 5000 });
  }

  /**
   * 获取病历数量
   */
  async getMedicalRecordCount(): Promise<number> {
    return this.medicalRecordList.locator('tr').count();
  }

  /**
   * 设置病历列表 Mock
   */
  async setupMedicalRecordListMock(patientId: number, records: Array<{
    id: number;
    visitDate: string;
    chiefComplaint: string;
    diagnosis: string;
    doctorName: string;
    deptName: string;
  }>) {
    await this.page.route(`**/api/doctor/medical-records/${patientId}`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: records,
        }),
      });
    });
  }

  /**
   * 设置病历详情 Mock
   */
  async setupMedicalRecordDetailMock(recordId: number, data: {
    id: number;
    visitDate: string;
    patientName: string;
    patientAge: number;
    patientGender: string;
    chiefComplaint: string;
    presentIllness: string;
    pastHistory: string;
    diagnosis: string;
    treatment: string;
    doctorName: string;
    deptName: string;
    prescription?: {
      prescriptionNo: string;
      medicines: Array<{
        name: string;
        quantity: number;
        usage: string;
      }>;
    };
  }) {
    await this.page.route(`**/api/doctor/medical-records/detail/${recordId}`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data,
        }),
      });
    });
  }
}
