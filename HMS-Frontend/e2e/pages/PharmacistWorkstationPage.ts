import { Page, Locator, expect } from '@playwright/test';
import { WorkstationPage } from './WorkstationPage';

/**
 * 药师工作站页面对象
 * 封装药师工作站的所有交互
 */
export class PharmacistWorkstationPage extends WorkstationPage {
  // 页面元素
  readonly headerTitle: Locator;
  readonly pendingPrescriptionList: Locator;
  readonly prescriptionTable: Locator;
  readonly searchInput: Locator;
  readonly dispenseButton: Locator;
  readonly refreshButton: Locator;
  
  // 发药相关
  readonly dispenseModal: Locator;
  readonly prescriptionDetail: Locator;
  readonly medicineChecklist: Locator;
  readonly confirmDispenseButton: Locator;
  readonly cancelDispenseButton: Locator;
  
  // 库存相关
  readonly inventoryTab: Locator;
  readonly inventorySearch: Locator;
  readonly inventoryTable: Locator;
  readonly stockAlertBadge: Locator;
  readonly lowStockFilter: Locator;

  constructor(page: Page) {
    super(page);
    // 页面标题 - 根据实际代码: <h2 className="text-2xl font-bold...">药师工作站</h2>
    this.headerTitle = page.locator('main').getByRole('heading', { name: '药师工作站' }).first();
    
    // 处方列表 - PendingPrescriptionsTable 组件
    this.pendingPrescriptionList = page.locator('table tbody');
    this.prescriptionTable = page.locator('table tbody tr');
    
    // 搜索
    this.searchInput = page.getByPlaceholder(/搜索|处方号|患者/).or(page.locator('input[type="search"]'));
    
    // 发药按钮 - 根据代码: <Button ...>发药</Button>
    this.dispenseButton = page.getByRole('button', { name: '发药' });
    this.refreshButton = page.getByRole('button', { name: '刷新' });
    
    // 发药弹窗 - DispenseDialog 组件
    this.dispenseModal = page.getByLabel('发药确认');
    this.prescriptionDetail = page.getByRole('dialog', { name: '处方详情' });
    this.medicineChecklist = page.locator('[data-testid="medicine-checklist"]').or(page.locator('input[type="checkbox"]').locator('..'));
    this.confirmDispenseButton = this.dispenseModal.getByRole('button', { name: /确认发药|处理中/ });
    this.cancelDispenseButton = this.dispenseModal.getByRole('button', { name: '取消' });
    
    // 库存管理 - Tabs: 待发药、待审核、发药记录
    this.inventoryTab = page.getByRole('tab', { name: /库存|发药记录/ });
    this.inventorySearch = page.getByPlaceholder(/搜索药品/).or(page.locator('input[type="search"]'));
    this.inventoryTable = page.locator('table tbody');
    this.stockAlertBadge = page.locator('.text-red-500').or(page.locator('[data-testid="stock-alert"]'));
    this.lowStockFilter = page.getByRole('checkbox', { name: /低库存/ });
  }

  getHeaderTitle(): Locator {
    return this.headerTitle;
  }

  /**
   * 导航到药师工作站
   */
  async goto() {
    await this.page.goto('/pharmacist');
    await this.expectPageLoaded();
  }

  /**
   * 导航到发药窗口
   */
  async gotoDispense() {
    await this.page.goto('/pharmacist/dispense');
    await expect(this.pendingPrescriptionList).toBeVisible();
  }

  /**
   * 导航到库存管理
   */
  async gotoInventory() {
    await this.page.goto('/pharmacist/inventory');
    await expect(this.inventoryTable).toBeVisible();
  }

  /**
   * 选择处方
   */
  async selectPrescription(prescriptionNo: string) {
    const prescriptionRow = this.pendingPrescriptionList.getByText(prescriptionNo).first();
    await expect(prescriptionRow).toBeVisible();
    await prescriptionRow.click();
  }

  /**
   * 查看处方详情
   */
  async viewPrescriptionDetail(prescriptionNo: string) {
    const row = this.pendingPrescriptionList.locator('tr').filter({ hasText: prescriptionNo }).first();
    await row.locator('td').last().locator('button').first().click({ force: true });
    await this.page.getByRole('menuitem', { name: '查看详情' }).click();
    await expect(this.prescriptionDetail).toBeVisible();
  }

  /**
   * 开始发药流程
   */
  async startDispense(prescriptionNo: string) {
    const row = this.pendingPrescriptionList.locator('tr').filter({ hasText: prescriptionNo }).first();
    await row.locator('td').last().locator('button').first().click({ force: true });
    await this.page.getByRole('menuitem', { name: '发药' }).click();
    await expect(this.dispenseModal).toBeVisible();

    const detailDialog = this.page.getByRole('dialog', { name: '处方详情' });
    if (await detailDialog.isVisible().catch(() => false)) {
      await this.page.keyboard.press('Escape');
    }
  }

  /**
   * 勾选药品核对
   */
  async checkMedicine(medicineName: string) {
    const itemRow = this.dispenseModal.getByText(medicineName).locator('..');
    await expect(itemRow).toBeVisible();
  }

  /**
   * 确认发药
   */
  async confirmDispense() {
    await this.confirmDispenseButton.click({ force: true });
    // 等待发药成功
    await expect(this.page.getByText(/发药成功|已完成/)).toBeVisible({ timeout: 5000 });
  }

  /**
   * 获取待配药数量
   */
  async getPendingPrescriptionCount(): Promise<number> {
    return this.prescriptionTable.count();
  }

  /**
   * 搜索处方
   */
  async searchPrescription(query: string) {
    await this.searchInput.fill(query);
    await this.searchInput.press('Enter');
    await this.waitForDataLoaded();
  }

  /**
   * 切换到库存标签
   */
  async switchToInventoryTab() {
    await this.inventoryTab.click();
    await expect(this.inventoryTable).toBeVisible();
  }

  /**
   * 搜索库存
   */
  async searchInventory(medicineName: string) {
    await this.inventorySearch.fill(medicineName);
    await this.inventorySearch.press('Enter');
    await this.waitForDataLoaded();
  }

  /**
   * 筛选低库存药品
   */
  async filterLowStock() {
    await this.lowStockFilter.check();
    await this.waitForDataLoaded();
  }

  /**
   * 获取库存预警数量
   */
  async getStockAlertCount(): Promise<number> {
    const badge = this.stockAlertBadge;
    if (await badge.isVisible().catch(() => false)) {
      const text = await badge.textContent();
      return parseInt(text || '0', 10);
    }
    return 0;
  }

  /**
   * 设置待配药列表 Mock
   */
  async setupPendingPrescriptionMock(prescriptions: Array<{
    id: number;
    prescriptionNo: string;
    patientName: string;
    doctorName?: string;
    status: number | string;
    statusDesc: string;
    items?: Array<{
      id?: number;
      medicineId?: number;
      medicineName: string;
      specification?: string;
      unit?: string;
      unitPrice?: number;
      quantity: number;
      totalPrice?: number;
      dosage?: string;
      stock?: number;
    }>;
  }>) {
    await this.page.route('**/api/pharmacist/prescriptions/pending**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: prescriptions,
        }),
      });
    });
  }

  /**
   * 设置处方详情 Mock
   */
  async setupPrescriptionDetailMock(prescriptionId: number, data: unknown) {
    await this.page.route(`**/api/common/prescriptions/${prescriptionId}`, async (route) => {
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
   * 设置发药确认 Mock
   */
  async setupDispenseConfirmMock(prescriptionId: number, response: unknown) {
    await this.page.route(`**/api/pharmacist/prescriptions/${prescriptionId}/dispense`, async (route) => {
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
   * 设置库存列表 Mock
   */
  async setupInventoryMock(inventory: Array<{
    id: number;
    name: string;
    specification: string;
    stock: number;
    minStock: number;
    status: string;
  }>) {
    await this.page.route('**/api/pharmacist/inventory', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: inventory,
        }),
      });
    });
  }

  /**
   * 期望处方包含特定药品
   */
  async expectPrescriptionContainsMedicine(prescriptionNo: string, medicineName: string) {
    const row = this.pendingPrescriptionList.getByText(prescriptionNo).locator('..');
    await expect(row.getByText(medicineName)).toBeVisible();
  }

  /**
   * 期望库存药品显示
   */
  async expectMedicineInInventory(medicineName: string) {
    await expect(this.inventoryTable.getByText(medicineName)).toBeVisible();
  }

  /**
   * 期望显示库存预警
   */
  async expectStockAlert() {
    await expect(this.stockAlertBadge).toBeVisible();
  }

  // ==================== 库存管理功能 ====================

  inventoryPage!: Locator;
  addInventoryButton!: Locator;
  adjustStockButton!: Locator;
  inventoryForm!: Locator;
  medicineNameInput!: Locator;
  specificationInput!: Locator;
  manufacturerInput!: Locator;
  stockInput!: Locator;
  minStockInput!: Locator;
  saveInventoryButton!: Locator;
  inventoryHistory!: Locator;

  /**
   * 初始化库存管理元素
   */
  initInventoryManagementElements() {
    this.inventoryPage = this.page.locator('[data-testid="inventory-page"]');
    this.addInventoryButton = this.page.getByRole('button', { name: /新增药品|添加库存/ });
    this.adjustStockButton = this.page.getByRole('button', { name: /调整库存|修改数量/ });
    this.inventoryForm = this.page.locator('[data-testid="inventory-form"]').or(this.page.locator('form'));
    this.medicineNameInput = this.page.getByLabel(/药品名称/).or(this.page.locator('input[name="name"]'));
    this.specificationInput = this.page.getByLabel(/规格/).or(this.page.locator('input[name="specification"]'));
    this.manufacturerInput = this.page.getByLabel(/生产厂家/).or(this.page.locator('input[name="manufacturer"]'));
    this.stockInput = this.page.getByLabel(/库存数量/).or(this.page.locator('input[name="stock"]'));
    this.minStockInput = this.page.getByLabel(/最低库存/).or(this.page.locator('input[name="minStock"]'));
    this.saveInventoryButton = this.page.getByRole('button', { name: /保存|确认/ });
    this.inventoryHistory = this.page.locator('[data-testid="inventory-history"]');
  }

  /**
   * 导航到库存管理页面
   */
  async gotoInventoryPage() {
    await this.page.goto('/pharmacist/inventory');
    await this.expectPageLoaded();
    this.initInventoryManagementElements();
  }

  /**
   * 添加新药品到库存
   */
  async addMedicine(data: {
    name: string;
    specification: string;
    manufacturer: string;
    stock: number;
    minStock: number;
  }) {
    await this.addInventoryButton.click();
    await expect(this.inventoryForm).toBeVisible();
    
    await this.medicineNameInput.fill(data.name);
    await this.specificationInput.fill(data.specification);
    await this.manufacturerInput.fill(data.manufacturer);
    await this.stockInput.fill(data.stock.toString());
    await this.minStockInput.fill(data.minStock.toString());
    
    await this.saveInventoryButton.click();
    await expect(this.page.getByText(/添加成功|保存成功/)).toBeVisible({ timeout: 5000 });
  }

  /**
   * 调整药品库存
   */
  async adjustStock(medicineName: string, newStock: number, reason?: string) {
    const row = this.inventoryTable.getByText(medicineName).locator('..');
    await row.locator(this.adjustStockButton).click();
    
    // 填写新的库存数量
    await this.stockInput.fill(newStock.toString());
    
    // 如果有原因输入框，填写调整原因
    if (reason) {
      const reasonInput = this.page.getByLabel(/调整原因/).or(this.page.locator('textarea'));
      if (await reasonInput.isVisible().catch(() => false)) {
        await reasonInput.fill(reason);
      }
    }
    
    await this.saveInventoryButton.click();
    await expect(this.page.getByText(/调整成功|保存成功/)).toBeVisible({ timeout: 5000 });
  }

  /**
   * 查看库存调整历史
   */
  async viewInventoryHistory(medicineName: string) {
    const row = this.inventoryTable.getByText(medicineName).locator('..');
    await row.getByRole('button', { name: /历史|记录/ }).click();
    await expect(this.inventoryHistory).toBeVisible();
  }

  /**
   * 获取库存药品数量
   */
  async getInventoryCount(): Promise<number> {
    return this.inventoryTable.count();
  }

  /**
   * 设置库存管理列表 Mock
   */
  async setupInventoryListMock(inventory: Array<{
    id: number;
    name: string;
    specification: string;
    manufacturer: string;
    stock: number;
    minStock: number;
    status: string;
    lastUpdated: string;
  }>) {
    await this.page.route('**/api/pharmacist/inventory/list', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: inventory,
        }),
      });
    });
  }

  /**
   * 设置添加药品 Mock
   */
  async setupAddMedicineMock(response: { id: number; name: string }) {
    await this.page.route('**/api/pharmacist/inventory', async (route) => {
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
   * 设置库存调整 Mock
   */
  async setupAdjustStockMock(medicineId: number, response: { stock: number; adjustTime: string }) {
    await this.page.route(`**/api/pharmacist/inventory/${medicineId}/adjust`, async (route) => {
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
}
