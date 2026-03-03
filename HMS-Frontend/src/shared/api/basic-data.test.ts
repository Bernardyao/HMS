import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getDepartments,
  getDoctorsByDepartment,
  type DepartmentBasicVO,
  type DoctorBasicVO,
} from './basic-data';

const apiClientMock = (globalThis as any).__apiClientMock as {
  request: ReturnType<typeof vi.fn>;
};

describe('基础数据 API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getDepartments', () => {
    it('应该返回科室列表', async () => {
      const mockDepartments: DepartmentBasicVO[] = [
        { id: 1, code: 'DEPT_001', name: '内科' },
        { id: 2, code: 'DEPT_002', name: '外科' },
      ];

      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: mockDepartments });

      const result = await getDepartments();

      expect(apiClientMock.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/api/common/data/departments',
        })
      );
      expect(result).toEqual(mockDepartments);
    });

    it('应该在响应为 undefined 时返回空数组', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: undefined });
      await expect(getDepartments()).resolves.toEqual([]);
    });

    it('应该在后端返回错误码时抛出异常', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 500, message: '服务器错误' });
      await expect(getDepartments()).rejects.toThrow('服务器错误');
    });

    it('应该在网络异常时抛出异常', async () => {
      apiClientMock.request.mockRejectedValueOnce(new Error('网络错误'));
      await expect(getDepartments()).rejects.toThrow('网络错误');
    });
  });

  describe('getDoctorsByDepartment', () => {
    it('应该根据科室ID返回医生列表', async () => {
      const mockDoctors: DoctorBasicVO[] = [
        {
          id: 1,
          doctorNo: 'DOC001',
          name: '张医生',
          gender: 1,
          genderText: '男',
          title: '主任医师',
          specialty: '心血管内科',
          status: 1,
          statusText: '启用',
          departmentId: 1,
          departmentName: '内科',
          registrationFee: 50,
        },
      ];

      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: mockDoctors });

      const result = await getDoctorsByDepartment(1);

      expect(apiClientMock.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: '/api/common/data/doctors',
          params: { deptId: 1 },
        })
      );
      expect(result).toEqual(mockDoctors);
    });

    it('应该在响应为 undefined 时返回空数组', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 200, data: undefined });
      await expect(getDoctorsByDepartment(1)).resolves.toEqual([]);
    });

    it('应该在后端返回错误码时抛出异常', async () => {
      apiClientMock.request.mockResolvedValueOnce({ code: 403, message: '禁止访问' });
      await expect(getDoctorsByDepartment(1)).rejects.toThrow('禁止访问');
    });
  });
});
