import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getPendingBills,
  getBillDetail,
  payBill,
  refundBill,
  getCashierStats,
  getChargeList,
  createCharge,
  createRegistrationCharge,
  checkRegistrationPaymentStatus,
  getDailySettlement,
} from './cashier-api';
import type { PaymentRequestDTO, RefundRequestDTO } from './schemas';

const apiClientMock = (globalThis as any).__apiClientMock as {
  request: ReturnType<typeof vi.fn>;
};

describe('收费员工作站 API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getPendingBills 应请求 /charges 并带 status=0', async () => {
    apiClientMock.request.mockResolvedValueOnce({
      code: 200,
      data: [
        { id: 1, billNo: 'BILL2024001', patientName: '张三', status: 0, payableAmount: 200 },
      ],
    });

    const result = await getPendingBills();
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'GET',
        url: '/api/cashier/charges',
        params: { status: 0 },
      })
    );
    expect(result[0].billNo).toBe('BILL2024001');
  });

  it('getBillDetail 应请求 /charges/{id}', async () => {
    apiClientMock.request.mockResolvedValueOnce({
      code: 200,
      data: { id: 1, billNo: 'BILL2024001', patientName: '张三', status: 0 },
    });

    const result = await getBillDetail(1);
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'GET',
        url: '/api/cashier/charges/1',
      })
    );
    expect(result.id).toBe(1);
  });

  it('payBill 应 POST /charges/{id}/pay 并返回适配结果', async () => {
    const mockRequest: PaymentRequestDTO = { billId: 1, payMethod: 4, amount: 200 };
    apiClientMock.request.mockResolvedValueOnce({
      code: 200,
      data: {
        success: true,
        billId: 1,
        receiptNo: 'REC2024001',
        paidAmount: 200,
        payMethod: 4,
        payMethodDesc: '微信支付',
        paidAt: '2024-01-15T10:30:00Z',
        cashierName: '王收费员',
      },
    });

    const result = await payBill(1, mockRequest);
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        url: '/api/cashier/charges/1/pay',
        data: mockRequest,
      })
    );
    expect(result.receiptNo).toBe('REC2024001');
  });

  it('refundBill 应 POST /charges/{id}/refund', async () => {
    const mockRequest: RefundRequestDTO = { refundReason: '患者要求退费' };
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { success: true } });
    await expect(refundBill(1, mockRequest)).resolves.toEqual({ success: true });
  });

  it('getCashierStats 应 GET /statistics/daily 并支持 date 参数', async () => {
    apiClientMock.request.mockResolvedValueOnce({
      code: 200,
      data: { pendingCount: 1, todayIncome: 1, todayRefund: 0, transactionCount: 1 },
    });
    await getCashierStats('2026-02-11');
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/cashier/charges/statistics/daily',
        params: { date: '2026-02-11' },
      })
    );
  });

  it('getCashierStats 不传 date 时 params 应为 undefined', async () => {
    apiClientMock.request.mockResolvedValueOnce({
      code: 200,
      data: { pendingCount: 1, todayIncome: 1, todayRefund: 0, transactionCount: 1 },
    });
    await getCashierStats();
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/cashier/charges/statistics/daily',
        params: undefined,
      })
    );
  });

  it('getChargeList 应走契约分页结构并返回默认值分支', async () => {
    apiClientMock.request.mockResolvedValueOnce({
      code: 200,
      data: {
        content: [],
        totalElements: 0,
        totalPages: 0,
        number: 0,
        size: 20,
      },
    });
    const result = await getChargeList();
    expect(result.totalElements).toBe(0);

    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { chargeNo: 'CHG' } });
    const result2 = await getChargeList(0, 20);
    expect(result2.content).toEqual([]);
    expect(result2.size).toBe(20);
  });

  it('getChargeList 传入筛选条件时应透传到 params', async () => {
    apiClientMock.request.mockResolvedValueOnce({
      code: 200,
      data: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 },
    });
    await getChargeList(1, 10, { status: 0, chargeNo: 'CHG', patientId: 10, startDate: '2026-02-01', endDate: '2026-02-11' });
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/cashier/charges',
        params: expect.objectContaining({
          status: 0,
          chargeNo: 'CHG',
          patientId: 10,
          startDate: '2026-02-01',
          endDate: '2026-02-11',
          page: 1,
          size: 10,
        }),
      })
    );
  });

  it('createCharge/createRegistrationCharge/checkRegistrationPaymentStatus/getDailySettlement 应走统一 request', async () => {
    apiClientMock.request
      .mockResolvedValueOnce({ code: 200, data: { id: 1 } })
      .mockResolvedValueOnce({ code: 200, data: { id: 2 } })
      .mockResolvedValueOnce({ code: 200, data: true })
      .mockResolvedValueOnce({ code: 200, data: { date: '2026-02-11' } });

    await expect(createCharge({ registrationId: 1, chargeType: 'REGISTRATION' })).resolves.toEqual({ id: 1 });
    await expect(createRegistrationCharge(1)).resolves.toEqual({ id: 2 });
    await expect(checkRegistrationPaymentStatus(1)).resolves.toBe(true);
    await expect(getDailySettlement()).resolves.toEqual(
      expect.objectContaining({ date: '2026-02-11' })
    );
  });

  it('getDailySettlement 传入 date 时应透传 params', async () => {
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { date: '2026-02-11' } });
    await getDailySettlement('2026-02-11');
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/cashier/charges/statistics/daily',
        params: { date: '2026-02-11' },
      })
    );
  });
});
