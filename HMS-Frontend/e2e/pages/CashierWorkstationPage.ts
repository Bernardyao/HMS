import { Page, Locator, expect } from '@playwright/test';
import { WorkstationPage } from './WorkstationPage';

/**
 * 收费员工作站页面对象
 * 封装收费员工作站的所有交互
 */
export class CashierWorkstationPage extends WorkstationPage {
  // 页面元素
  readonly headerTitle: Locator;
  readonly pendingBillList: Locator;
  readonly billTable: Locator;
  readonly searchInput: Locator;
  readonly refreshButton: Locator;
  
  // 收费相关
  readonly collectPaymentButton: Locator;
  readonly paymentModal: Locator;
  readonly billDetail: Locator;
  readonly paymentMethodSelect: Locator;
  readonly cashReceivedInput: Locator;
  readonly changeAmountDisplay: Locator;
  readonly confirmPaymentButton: Locator;
  readonly printReceiptButton: Locator;
  readonly receiptPreview: Locator;
  
  // 退费相关
  readonly refundButton: Locator;
  readonly refundModal: Locator;
  readonly refundReasonSelect: Locator;
  readonly refundReasonInput: Locator;
  readonly refundAmountDisplay: Locator;
  readonly confirmRefundButton: Locator;
  
  // 统计相关
  readonly todayStats: Locator;
  readonly totalAmountDisplay: Locator;
  readonly transactionCountDisplay: Locator;

  constructor(page: Page) {
    super(page);
    // 页面标题 - 根据实际代码: <h2 className="text-2xl font-bold...">收费员工作站</h2>
    this.headerTitle = page.locator('h2').filter({ hasText: '收费员工作站' });
    
    // 账单列表 - PendingBillsTable 组件
    this.pendingBillList = page.locator('table tbody');
    this.billTable = page.locator('table tbody tr');
    
    // 搜索
    this.searchInput = page.getByPlaceholder(/搜索|账单号|患者/).or(page.locator('input[type="search"]'));
    this.refreshButton = page.getByRole('button', { name: '刷新' });
    
    // 收费操作 - PaymentDialog 组件
    this.collectPaymentButton = page.getByRole('button', { name: /收费|收款|支付/ });
    this.paymentModal = page.locator('[role="dialog"]').or(page.locator('.modal'));
    this.billDetail = page.locator('dialog').or(page.locator('[data-testid="bill-detail"]'));
    this.paymentMethodSelect = page.getByLabel(/支付方式/i).or(page.locator('select').first());
    this.cashReceivedInput = page.getByLabel(/实收/i).or(page.locator('input[type="number"]').first());
    this.changeAmountDisplay = page.locator('text=找零').locator('..');
    this.confirmPaymentButton = page.getByRole('button', { name: /确认|完成|确定/ });
    this.printReceiptButton = page.getByRole('button', { name: /打印|发票/ });
    this.receiptPreview = page.locator('[data-testid="receipt-preview"]').or(page.locator('.receipt'));
    
    // 退费操作
    this.refundButton = page.getByRole('button', { name: /退费|退款/ });
    this.refundModal = page.locator('[role="dialog"]').filter({ hasText: /退费/ });
    this.refundReasonSelect = page.getByLabel(/原因/i).or(page.locator('select'));
    this.refundReasonInput = page.getByPlaceholder(/请输入原因/i).or(page.locator('textarea'));
    this.refundAmountDisplay = page.locator('text=¥').first();
    this.confirmRefundButton = page.getByRole('button', { name: /确认退费/ });
    
    // 统计 - 统计卡片
    this.todayStats = page.locator('.grid').first();
    this.totalAmountDisplay = page.locator('text=今日收费').locator('xpath=../../..').locator('.text-2xl');
    this.transactionCountDisplay = page.locator('text=交易笔数').locator('xpath=../../..').locator('.text-2xl');
  }

  getHeaderTitle(): Locator {
    return this.headerTitle;
  }

  /**
   * 导航到收费员工作站
   */
  async goto() {
    await this.page.goto('/cashier');
    await this.expectPageLoaded();
  }

  /**
   * 导航到收费窗口
   */
  async gotoPayment() {
    await this.page.goto('/cashier/payment');
    await expect(this.pendingBillList).toBeVisible();
  }

  /**
   * 导航到退费窗口
   */
  async gotoRefund() {
    await this.page.goto('/cashier/refund');
    await expect(this.pendingBillList).toBeVisible();
  }

  /**
   * 选择账单
   */
  async selectBill(billNo: string) {
    const billRow = this.pendingBillList.getByText(billNo).first();
    await expect(billRow).toBeVisible();
    await billRow.click();
  }

  /**
   * 查看账单详情
   */
  async viewBillDetail(billNo: string) {
    const row = this.pendingBillList.getByText(billNo).locator('..');
    await row.getByRole('button', { name: /查看|详情/ }).click();
    await expect(this.billDetail).toBeVisible();
  }

  /**
   * 开始收费流程
   */
  async startPayment(billNo: string) {
    const row = this.pendingBillList.getByText(billNo).locator('..');
    await row.getByRole('button', { name: /收费|收款/ }).click();
    await expect(this.paymentModal).toBeVisible();
  }

  /**
   * 选择支付方式
   */
  async selectPaymentMethod(method: '现金' | '微信' | '支付宝' | '银行卡') {
    await this.paymentMethodSelect.selectOption(method);
  }

  /**
   * 输入实收金额（现金支付时）
   */
  async inputCashReceived(amount: number) {
    await this.cashReceivedInput.fill(amount.toString());
    await expect(this.changeAmountDisplay).toContainText(/\d/, { timeout: 5000 });
  }

  /**
   * 确认收费
   */
  async confirmPayment() {
    await this.confirmPaymentButton.click();
    // 等待收费成功
    await expect(this.page.getByText(/收费成功|支付成功/)).toBeVisible({ timeout: 5000 });
  }

  /**
   * 打印发票
   */
  async printReceipt() {
    await this.printReceiptButton.click();
    await expect(this.receiptPreview).toBeVisible();
  }

  /**
   * 开始退费流程
   */
  async startRefund(billNo: string) {
    const row = this.pendingBillList.getByText(billNo).locator('..');
    await row.getByRole('button', { name: /退费|退款/ }).click();
    await expect(this.refundModal).toBeVisible();
  }

  /**
   * 选择退费原因
   */
  async selectRefundReason(reason: string) {
    await this.refundReasonSelect.selectOption(reason);
  }

  /**
   * 输入其他退费原因
   */
  async inputOtherRefundReason(reason: string) {
    await this.refundReasonInput.fill(reason);
  }

  /**
   * 确认退费
   */
  async confirmRefund() {
    await this.confirmRefundButton.click();
    // 等待退费成功
    await expect(this.page.getByText(/退费成功|退款成功/)).toBeVisible({ timeout: 5000 });
  }

  /**
   * 获取待收费账单数量
   */
  async getPendingBillCount(): Promise<number> {
    return this.billTable.count();
  }

  /**
   * 搜索账单
   */
  async searchBill(query: string) {
    await this.searchInput.fill(query);
    await this.searchInput.press('Enter');
    await this.waitForDataLoaded();
  }

  /**
   * 获取今日统计
   */
  async getTodayStats(): Promise<{ totalAmount: number; count: number }> {
    const totalText = await this.totalAmountDisplay.textContent() || '0';
    const countText = await this.transactionCountDisplay.textContent() || '0';
    return {
      totalAmount: parseFloat(totalText.replace(/[^\d.]/g, '')),
      count: parseInt(countText, 10),
    };
  }

  /**
   * 设置待收费账单 Mock
   */
  async setupPendingBillsMock(bills: Array<{
    id: number;
    billNo: string;
    patientName: string;
    amount: number;
    status: number | string;
    statusDesc: string;
    items: Array<{
      itemName: string;
      quantity: number;
      unitPrice: number;
      amount: number;
    }>;
  }>) {
    await this.page.route('**/api/cashier/bills/pending', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: bills,
        }),
      });
    });
  }

  /**
   * 设置账单详情 Mock
   */
  async setupBillDetailMock(billId: number, data: unknown) {
    await this.page.route(`**/api/cashier/bills/${billId}`, async (route) => {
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
   * 设置收费确认 Mock
   */
  async setupPaymentConfirmMock(billId: number, response: { receiptNo: string; status: string }) {
    await this.page.route(`**/api/cashier/bills/${billId}/pay`, async (route) => {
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
   * 设置退费确认 Mock
   */
  async setupRefundConfirmMock(billId: number, response: unknown) {
    await this.page.route(`**/api/cashier/bills/${billId}/refund`, async (route) => {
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
   * 设置今日统计 Mock
   */
  async setupTodayStatsMock(stats: { totalAmount: number; count: number }) {
    await this.page.route('**/api/cashier/stats/today', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: stats,
        }),
      });
    });
  }

  /**
   * 期望显示找零金额
   */
  async expectChangeAmountVisible() {
    await expect(this.changeAmountDisplay).toBeVisible();
  }

  /**
   * 期望账单状态更新
   */
  async expectBillStatus(billNo: string, status: string) {
    const row = this.pendingBillList.getByText(billNo).locator('..');
    await expect(row.getByText(status)).toBeVisible();
  }
}
