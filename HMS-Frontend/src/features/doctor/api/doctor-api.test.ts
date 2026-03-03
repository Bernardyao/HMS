import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getWaitingList,
  getPatientDetail,
  createMedicalRecord,
  createPrescription,
  getMedicines,
  updateRegistrationStatus,
} from './doctor-api';

const apiClientMock = (globalThis as any).__apiClientMock as {
  request: ReturnType<typeof vi.fn>;
};

describe('医生工作站 API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getWaitingList', () => {
    it('应该返回候诊列表', async () => {
      const mockList = [
        {
          id: 1,
          regNo: 'REG20250101001',
          patientId: 1,
          patientName: '张三',
          gender: 1,
          age: 30,
          status: 0,
          statusDesc: '待就诊',
          queueNo: 'A001',
        },
      ];

      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: mockList });

      const result = await getWaitingList(false);

      expect(apiClientMock.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'GET',
          url: '/api/doctor/waiting-list',
          params: { showAll: false },
        })
      );
      expect(result).toHaveLength(1);
      expect(result[0].patientName).toBe('张三');
    });

    it('应该支持科室视图', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: [] });

      await getWaitingList(true);

      expect(apiClientMock.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/api/doctor/waiting-list',
          params: { showAll: true },
        })
      );
    });

    it('应该在请求失败时抛出异常', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 401, message: '未授权' });
      await expect(getWaitingList(false)).rejects.toThrow('未授权');
    });
  });

  describe('getPatientDetail', () => {
    it('应该返回患者详情', async () => {
      const mockPatient = {
        patientId: 1,
        name: '张三',
        gender: 1,
        genderDesc: '男',
        age: 35,
        phone: '13800138000',
        idCard: '110101199001011001',
        allergyHistory: '青霉素过敏',
        medicalHistory: '无',
      };

      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: mockPatient });

      const result = await getPatientDetail(1);

      expect(apiClientMock.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'GET',
          url: expect.stringContaining('/api/doctor/patients/1'),
        })
      );
      expect(result.name).toBe('张三');
    });

    it('应该在请求失败时抛出异常', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 404, message: '患者不存在' });
      await expect(getPatientDetail(999)).rejects.toThrow('患者不存在');
    });
  });

  describe('updateRegistrationStatus', () => {
    it('应该成功更新状态', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: null });

      const result = await updateRegistrationStatus(1, 5);

      expect(apiClientMock.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'PUT',
          url: '/api/doctor/registrations/1/status',
          params: { status: 5 },
        })
      );
      expect(result).toBeNull();
    });

    it('应该在失败时抛出错误', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 400, message: '状态无效' });

      await expect(updateRegistrationStatus(1, 99)).rejects.toThrow('状态无效');
    });
  });

  describe('createMedicalRecord', () => {
    it('应该成功创建病历', async () => {
      const mockRecord = {
        recordId: 1,
        registrationId: 1,
        patientId: 1,
        patientName: '张三',
        chiefComplaint: '头痛',
        diagnosis: '感冒',
        treatment: '休息',
        doctorName: '王医生',
        visitDate: '2024-01-15',
        createdAt: '2024-01-15T10:00:00',
      };

      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: mockRecord });

      const result = await createMedicalRecord({
        registrationId: 1,
        patientId: 1,
        chiefComplaint: '头痛',
        presentIllness: '头痛3天',
        pastHistory: '无',
        physicalExam: '正常',
        diagnosis: '感冒',
        treatment: '休息',
      });

      expect(apiClientMock.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'POST',
          url: expect.stringContaining('/api/doctor/medical-records/save'),
          data: expect.objectContaining({
            registrationId: 1,
            patientId: 1,
          }),
        })
      );
      expect(result.recordId).toBe(1);
    });

    it('应该在响应缺少 data 字段时抛出异常', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 200 });

      await expect(createMedicalRecord({
        registrationId: 1,
        patientId: 1,
        chiefComplaint: '头痛',
        presentIllness: '头痛3天',
        pastHistory: '无',
        physicalExam: '正常',
        diagnosis: '感冒',
        treatment: '休息',
      })).rejects.toThrow('API 响应格式异常');
    });
  });

  describe('createPrescription', () => {
    it('应该成功创建处方', async () => {
      const mockPrescription = {
        id: 1,
        prescriptionNo: 'PRE20250101001',
        registrationId: 1,
        patientName: '张三',
        diagnosis: '感冒',
        items: [],
        totalAmount: 50,
        status: 0,
        createdAt: '2024-01-15T10:00:00',
      };

      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: mockPrescription });

      const result = await createPrescription({
        registrationId: 1,
        diagnosis: '感冒',
        items: [{ medicineId: 1, quantity: 2, dosage: '每日2次' }],
      });

      expect(apiClientMock.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'POST',
          url: expect.stringContaining('/api/doctor/prescriptions/create'),
        })
      );
      expect(result.prescriptionNo).toBe('PRE20250101001');
    });

    it('应该在请求失败时抛出异常', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 500, message: '服务器错误' });
      await expect(createPrescription({
        registrationId: 1,
        diagnosis: '感冒',
        items: [{ medicineId: 1, quantity: 2, dosage: '每日2次' }],
      })).rejects.toThrow('服务器错误');
    });
  });

  describe('getMedicines', () => {
    it('应该返回药品列表', async () => {
      const mockMedicines = [
        {
          id: 1,
          name: '阿莫西林',
          specification: '0.5g',
          unit: '盒',
          price: 25.5,
          stock: 100,
        },
      ];

      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: mockMedicines });

      const result = await getMedicines('阿莫');

      expect(apiClientMock.request).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'GET',
          url: '/api/common/medicines',
          params: { keyword: '阿莫' },
        })
      );
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('阿莫西林');
    });

    it('应该支持无关键字查询', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: [] });

      await getMedicines();

      expect(apiClientMock.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/api/common/medicines',
        })
      );
    });

    it('应该在响应缺少 data 字段时抛出异常', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 200 });
      await expect(getMedicines()).rejects.toThrow('API 响应格式异常');
    });
  });
});
