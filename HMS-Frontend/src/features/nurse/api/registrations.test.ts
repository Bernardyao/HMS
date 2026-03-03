import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { 
  getTodayRegistrations, 
  searchPatients, 
  payRegistrationFee, 
  cancelRegistration 
} from './registrations';

const apiClientMock = (globalThis as any).__apiClientMock as {
  request: ReturnType<typeof vi.fn>;
};

describe('护士工作站 API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getTodayRegistrations', () => {
    it('应该返回今日挂号列表', async () => {
      const mockRegistrations = [
        {
          id: 1,
          regNo: 'REG20250101001',
          patientId: 1,
          patientName: '张三',
          genderDesc: '男',
          age: 30,
          deptId: 1,
          deptName: '内科',
          doctorId: 1,
          doctorName: '王医生',
          status: 0,
          statusDesc: '待就诊',
          visitType: 1,
          visitTypeDesc: '初诊',
          visitDate: '2025-01-01',
          registrationFee: 20,
          queueNo: 'A001',
        },
      ];
      
      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: mockRegistrations });
      
      const result = await getTodayRegistrations({ keyword: '张三' });
      
      expect(apiClientMock.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'POST',
          url: expect.stringContaining('/api/nurse/registrations/today'),
          data: { keyword: '张三' },
        })
      );
      expect(result).toHaveLength(1);
      expect(result[0].patientName).toBe('张三');
    });

    it('应该支持无参数调用', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: [] });
      
      const result = await getTodayRegistrations();
      
      expect(result).toEqual([]);
    });

    it('应该在请求失败时抛出异常', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 500, message: '请求失败' });

      await expect(getTodayRegistrations()).rejects.toThrow('请求失败');
    });

    it('应该在响应缺少 data 字段时抛出异常', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 200 });

      await expect(getTodayRegistrations()).rejects.toThrow('API 响应格式异常');
    });
  });

  describe('searchPatients', () => {
    it('应该根据关键字搜索患者', async () => {
      const mockPatients = [
        {
          patientId: 1,
          patientNo: 'P001',
          name: '张三',
          gender: 1,
          age: 30,
          phone: '13800138000',
          idCard: '110101199001011001',
        },
      ];
      
      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: mockPatients });
      
      const result = await searchPatients('张三');
      
      expect(result).toEqual(mockPatients);
    });

    it('应该在请求失败时抛出异常', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 401, message: '未授权' });

      await expect(searchPatients('张三')).rejects.toThrow('未授权');
    });

    it('应该在响应缺少 data 字段时抛出异常', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 200 });

      await expect(searchPatients('张三')).rejects.toThrow('API 响应格式异常');
    });

    it('应该在响应 data 为 null 时抛出异常', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: null });

      await expect(searchPatients('张三')).rejects.toThrow('API 响应格式异常');
    });
  });

  describe('payRegistrationFee', () => {
    it('应该成功收取挂号费', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { chargeId: 1, amount: 20 } });
      
      const result = await payRegistrationFee(1, 3);
      
      expect(apiClientMock.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'POST',
          url: '/api/nurse/registrations/1/pay',
          data: { paymentMethod: 3 },
        })
      );
      expect(result).toEqual({ chargeId: 1, amount: 20 });
    });

    it('应该在失败时抛出错误', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 400, message: '收费失败' });
      
      await expect(payRegistrationFee(1, 3)).rejects.toThrow('收费失败');
    });
  });

  describe('cancelRegistration', () => {
    it('应该成功取消挂号（带原因）', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: {} });
      
      await cancelRegistration(1, '患者临时有事');
      
      expect(apiClientMock.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'PUT',
          url: '/api/nurse/registrations/1/cancel',
          params: { reason: '患者临时有事' },
        })
      );
    });

    it('应该成功取消挂号（无原因）', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: {} });
      
      await cancelRegistration(1);
      
      expect(apiClientMock.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'PUT',
          url: '/api/nurse/registrations/1/cancel',
        })
      );
    });

    it('应该在失败时抛出错误', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 400, message: '退号失败' });
      
      await expect(cancelRegistration(1)).rejects.toThrow('退号失败');
    });
  });
});
