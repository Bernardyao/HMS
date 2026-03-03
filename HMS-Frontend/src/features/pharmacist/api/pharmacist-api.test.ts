import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getPendingPrescriptions,
  getPrescriptionDetail,
  auditPrescription,
  dispenseMedicine,
  getMedicineInventory,
  getMedicineStats,
  updateMedicineStock,
} from './pharmacist-api';

const apiClientMock = (globalThis as any).__apiClientMock as {
  request: ReturnType<typeof vi.fn>;
};

describe('药师工作站 API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getPendingPrescriptions 应请求 pending 列表并支持 status 参数', async () => {
    apiClientMock.request
      .mockResolvedValueOnce({ code: 200, data: [] })
      .mockResolvedValueOnce({ code: 200, data: [] });

    await getPendingPrescriptions();
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'GET',
        url: '/api/pharmacist/prescriptions/pending',
      })
    );

    await getPendingPrescriptions(3);
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/pharmacist/prescriptions/pending',
        params: { status: 3 },
      })
    );
  });

  it('getPrescriptionDetail 应请求处方详情', async () => {
    apiClientMock.request.mockResolvedValueOnce({
      code: 200,
      data: { id: 1, prescriptionNo: 'RX2024001', patientName: '张三' },
    });

    const result = await getPrescriptionDetail(1);
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'GET',
        url: '/api/common/prescriptions/1',
      })
    );
    expect(result.id).toBe(1);
  });

  it('auditPrescription 应调用 review 并传递 remark', async () => {
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { success: true } });
    await auditPrescription(1, true, '审核通过');
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        url: '/api/pharmacist/prescriptions/1/review',
        params: { reviewDoctorId: undefined, remark: '审核通过' },
      })
    );
  });

  it('auditPrescription 驳回应抛错', async () => {
    await expect(auditPrescription(1, false, '药品缺货')).rejects.toThrow('后端暂不支持处方驳回');
  });

  it('dispenseMedicine 应 POST /dispense', async () => {
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { success: true } });
    await dispenseMedicine(1);
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        url: '/api/pharmacist/prescriptions/1/dispense',
      })
    );
  });

  it('getMedicineInventory 应支持 keyword 与 lowStockOnly', async () => {
    apiClientMock.request
      .mockResolvedValueOnce({ code: 200, data: [] })
      .mockResolvedValueOnce({ code: 200, data: [] })
      .mockResolvedValueOnce({ code: 200, data: [] });

    await getMedicineInventory();
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/common/medicines',
        params: expect.objectContaining({ page: 0, size: 200 }),
      })
    );

    await getMedicineInventory('aspirin');
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        params: expect.objectContaining({ keyword: 'aspirin' }),
      })
    );

    await getMedicineInventory(undefined, true);
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        params: expect.objectContaining({ stockStatus: 'LOW' }),
      })
    );
  });

  it('getMedicineStats 应请求 inventory-stats 并适配返回', async () => {
    apiClientMock.request.mockResolvedValueOnce({
      code: 200,
      data: { totalMedicines: 500, lowStockCount: 15, expiredCount: 3, nearExpiryCount: 12 },
    });
    const result = await getMedicineStats();
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/pharmacist/medicines/inventory-stats',
      })
    );
    expect(result.totalMedicines).toBe(500);
  });

  it('updateMedicineStock 应校验 reason 并 PUT /stock', async () => {
    await expect(updateMedicineStock(1, 100)).rejects.toThrow('更新库存必须填写原因');

    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { success: true } });
    await updateMedicineStock(1, 100, '入库');
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'PUT',
        url: '/api/pharmacist/medicines/1/stock',
        params: { quantity: 100, reason: '入库' },
      })
    );
  });
});
