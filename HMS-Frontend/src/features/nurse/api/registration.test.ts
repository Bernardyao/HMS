import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRegistration, getRegistrationById } from './registration';

const apiClientMock = (globalThis as any).__apiClientMock as {
  request: ReturnType<typeof vi.fn>;
};

describe('挂号 API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('createRegistration', () => {
    it('应该成功创建挂号', async () => {
      const mockRegistrationDTO = {
        patientName: '张三',
        idCard: '110101199001011001',
        gender: 1,
        age: 34,
        phone: '13912345678',
        deptId: 1,
        doctorId: 1,
        regFee: 20,
        paymentMethod: 3,
      };
      
      const mockResponse = {
        id: 1,
        regNo: 'REG20250101001',
        patientId: 1,
        patientName: '张三',
        deptId: 1,
        deptName: '内科',
        doctorId: 1,
        doctorName: '张医生',
        status: 0,
        statusDesc: '待就诊',
        visitDate: '2025-01-01',
        queueNo: 'A001',
        registrationFee: 20,
        createdAt: '2025-01-01T08:30:00',
      };
      
      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: mockResponse });
      
      const result = await createRegistration(mockRegistrationDTO);
      
      expect(apiClientMock.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'POST',
          url: expect.stringContaining('/api/nurse/registrations'),
          data: mockRegistrationDTO,
        })
      );
      expect(result).toEqual(mockResponse);
    });

    it('应该处理创建挂号失败', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 400, message: '科室不存在' });
      
      await expect(createRegistration({} as unknown as import('../types').RegistrationDTO)).rejects.toThrow('科室不存在');
    });
  });

  describe('getRegistrationById', () => {
    it('应该根据ID查询挂号记录', async () => {
      const mockRegistration = {
        id: 1,
        regNo: 'REG20250101001',
        patientId: 1,
        patientName: '张三',
        deptId: 1,
        deptName: '内科',
        doctorId: 1,
        doctorName: '张医生',
        status: 0,
        statusDesc: '待就诊',
        visitDate: '2025-01-01',
        queueNo: 'A001',
        registrationFee: 20,
        createdAt: '2025-01-01T08:30:00',
      };
      
      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: mockRegistration });
      
      const result = await getRegistrationById(1);
      
      expect(apiClientMock.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'GET',
          url: expect.stringContaining('/api/nurse/registrations/1'),
        })
      );
      expect(result).toEqual(mockRegistration);
    });
  });
});
