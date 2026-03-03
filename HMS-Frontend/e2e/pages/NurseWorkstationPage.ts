import { Page, Locator, expect } from '@playwright/test';
import { WorkstationPage } from './WorkstationPage';

/**
 * 护士工作站页面对象
 */
export class NurseWorkstationPage extends WorkstationPage {
  // 页面元素
  readonly headerTitle: Locator;
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly refreshButton: Locator;
  readonly patientTable: Locator;
  readonly emptyState: Locator;

  constructor(page: Page) {
    super(page);
    this.headerTitle = page.locator('h1').filter({ hasText: /HMS.*护士/ });
    this.searchInput = page.getByPlaceholder(/搜索|姓名|身份证号/);
    this.searchButton = page.getByRole('button', { name: '搜索' });
    this.refreshButton = page.getByRole('button', { name: /刷新/ });
    this.patientTable = page.locator('table, [data-testid="patient-list"]');
    this.emptyState = page.getByText(/暂无数据|无患者/);
  }

  getHeaderTitle(): Locator {
    return this.headerTitle;
  }

  /**
   * 导航到护士工作站
   */
  async goto() {
    await this.page.goto('/nurse');
    await this.expectPageLoaded();
  }

  /**
   * 搜索患者
   */
  async searchPatient(query: string) {
    await this.searchInput.fill(query);
    await this.searchButton.click();
    // 等待搜索结果加载
    await this.waitForDataLoaded();
  }

  /**
   * 获取患者列表中的患者数量
   */
  async getPatientCount(): Promise<number> {
    const rows = this.patientTable.locator('tbody tr, [data-testid="patient-item"]');
    return rows.count();
  }

  /**
   * 期望患者列表有数据
   */
  async expectPatientsVisible() {
    const count = await this.getPatientCount();
    expect(count).toBeGreaterThan(0);
  }

  /**
   * 期望显示空状态
   */
  async expectEmptyState() {
    await expect(this.emptyState).toBeVisible({ timeout: 5000 });
  }

  /**
   * 点击刷新按钮
   */
  async clickRefresh() {
    await this.refreshButton.click();
    await this.waitForDataLoaded();
  }

  /**
   * 设置患者列表 Mock 数据
   */
  async setupPatientListMock(patients: Array<{
    id: number;
    regNo: string;
    patientName: string;
    gender: number;
    age: number;
    deptName: string;
    doctorName: string;
    status: number;
    statusDesc: string;
  }>) {
    await this.page.route('**/api/nurse/registrations/today', async (route) => {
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
   * 设置搜索 Mock 数据
   */
  async setupSearchMock(query: string, results: unknown[]) {
    await this.page.route(`**/api/nurse/patients/search**q=${query}**`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: results,
        }),
      });
    });
  }

  /**
   * 期望表格包含特定患者
   */
  async expectPatientInTable(patientName: string) {
    const patientCell = this.patientTable.getByText(patientName);
    await expect(patientCell).toBeVisible({ timeout: 5000 });
  }

  /**
   * 获取挂号数量（兼容旧测试）
   */
  async getRegistrationCount(): Promise<number> {
    return this.getPatientCount();
  }

  /**
   * 点击现场挂号菜单（兼容旧测试）
   */
  async clickNewRegistration() {
    await this.openSidebarMenu('现场挂号');
  }

  /**
   * 点击患者查询菜单（兼容旧测试）
   */
  async clickSearchPatient() {
    await this.openSidebarMenu('患者查询');
  }

  // ==================== 排队管理功能 ====================
  
  queueManagementTab!: Locator;
  queueList!: Locator;
  queueTable!: Locator;
  callNextButton!: Locator;
  passButton!: Locator;
  transferButton!: Locator;
  deptFilter!: Locator;
  statusFilter!: Locator;

  /**
   * 初始化排队管理相关元素
   */
  initQueueManagementElements() {
    this.queueManagementTab = this.page.getByRole('tab', { name: /排队|队列|叫号/ });
    this.queueList = this.page.locator('[data-testid="queue-list"]').or(this.page.locator('table tbody'));
    this.queueTable = this.page.locator('table tbody tr');
    this.callNextButton = this.page.getByRole('button', { name: /叫号|下一位/ });
    this.passButton = this.page.getByRole('button', { name: /过号|跳过/ });
    this.transferButton = this.page.getByRole('button', { name: /转诊|转科/ });
    this.deptFilter = this.page.getByLabel(/科室/).or(this.page.locator('select').first());
    this.statusFilter = this.page.getByLabel(/状态/).or(this.page.locator('select').nth(1));
  }

  /**
   * 导航到排队管理页面
   */
  async gotoQueueManagement() {
    await this.page.goto('/nurse/queue/manage');
    await this.expectPageLoaded();
    this.initQueueManagementElements();
  }

  /**
   * 切换到排队管理标签
   */
  async switchToQueueTab() {
    await this.queueManagementTab.click();
    await expect(this.queueList).toBeVisible();
  }

  /**
   * 叫号 - 呼叫下一位患者
   */
  async callNext() {
    await this.callNextButton.click();
    await expect(this.page.getByText(/叫号成功|正在呼叫/)).toBeVisible({ timeout: 5000 });
  }

  /**
   * 过号 - 跳过当前患者
   */
  async passPatient(patientName: string) {
    const row = this.queueList.getByText(patientName).locator('..');
    await row.locator(this.passButton).click();
    await expect(this.page.getByText(/已过号/)).toBeVisible({ timeout: 5000 });
  }

  /**
   * 转诊 - 将患者转到其他科室
   */
  async transferPatient(patientName: string, targetDept: string) {
    const row = this.queueList.getByText(patientName).locator('..');
    await row.locator(this.transferButton).click();
    // 选择目标科室
    await this.page.getByLabel(/目标科室/).selectOption(targetDept);
    await this.page.getByRole('button', { name: /确认/ }).click();
    await expect(this.page.getByText(/转诊成功/)).toBeVisible({ timeout: 5000 });
  }

  /**
   * 按科室筛选排队列表
   */
  async filterByDepartment(deptName: string) {
    await this.deptFilter.selectOption(deptName);
    await this.waitForDataLoaded();
  }

  /**
   * 按状态筛选排队列表
   */
  async filterByStatus(status: 'waiting' | 'called' | 'passed' | 'completed') {
    const statusMap = {
      waiting: '候诊',
      called: '已叫号',
      passed: '已过号',
      completed: '已完成'
    };
    await this.statusFilter.selectOption(statusMap[status]);
    await this.waitForDataLoaded();
  }

  /**
   * 获取排队人数
   */
  async getQueueCount(): Promise<number> {
    return this.queueTable.count();
  }

  /**
   * 设置排队列表 Mock
   */
  async setupQueueMock(queueData: Array<{
    id: number;
    queueNo: string;
    patientName: string;
    deptName: string;
    doctorName: string;
    status: string;
    waitTime: number;
  }>) {
    await this.page.route('**/api/nurse/queue/list', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: queueData,
        }),
      });
    });
  }

  /**
   * 设置叫号 Mock
   */
  async setupCallNextMock(response: { queueNo: string; patientName: string }) {
    await this.page.route('**/api/nurse/queue/call-next', async (route) => {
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

  // ==================== 患者详情功能 ====================

  patientDetailModal!: Locator;
  patientInfo!: Locator;
  medicalHistory!: Locator;
  visitRecords!: Locator;
  closeDetailButton!: Locator;

  /**
   * 初始化患者详情相关元素
   */
  initPatientDetailElements() {
    this.patientDetailModal = this.page.locator('[data-testid="patient-detail-modal"]').or(this.page.locator('[role="dialog"]'));
    this.patientInfo = this.page.locator('[data-testid="patient-info"]');
    this.medicalHistory = this.page.locator('[data-testid="medical-history"]');
    this.visitRecords = this.page.locator('[data-testid="visit-records"]');
    this.closeDetailButton = this.page.getByRole('button', { name: /关闭|返回/ });
  }

  /**
   * 导航到患者详情页
   */
  async gotoPatientDetail(patientId: number) {
    await this.page.goto(`/nurse/patient/${patientId}`);
    await this.expectPageLoaded();
    this.initPatientDetailElements();
  }

  /**
   * 查看患者详情
   */
  async viewPatientDetail(patientName: string) {
    const row = this.patientTable.getByText(patientName).locator('..');
    await row.getByRole('button', { name: /详情|查看/ }).click();
    await expect(this.patientDetailModal).toBeVisible();
  }

  /**
   * 关闭患者详情
   */
  async closePatientDetail() {
    await this.closeDetailButton.click();
    await expect(this.patientDetailModal).not.toBeVisible();
  }

  /**
   * 切换到病历标签
   */
  async switchToMedicalHistoryTab() {
    await this.page.getByRole('tab', { name: /病历|病史/ }).click();
    await expect(this.medicalHistory).toBeVisible();
  }

  /**
   * 切换到就诊记录标签
   */
  async switchToVisitRecordsTab() {
    await this.page.getByRole('tab', { name: /就诊记录|历史/ }).click();
    await expect(this.visitRecords).toBeVisible();
  }

  /**
   * 设置患者详情 Mock
   */
  async setupPatientDetailMock(patientId: number, data: {
    id: number;
    name: string;
    gender: string;
    age: number;
    phone: string;
    idCard: string;
    address: string;
    medicalHistory: Array<{
      date: string;
      diagnosis: string;
      doctor: string;
    }>;
    visitRecords: Array<{
      date: string;
      dept: string;
      doctor: string;
      diagnosis: string;
    }>;
  }) {
    await this.page.route(`**/api/nurse/patients/${patientId}`, async (route) => {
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
