import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getChargeReport,
  getFinanceReconciliation,
  getMedicineUsageReport,
  getOperationOverview,
  getRegistrationReport,
  getVisitStatsByDepartment,
  getVisitStatsByDoctor,
} from './report-api';

const apiClientMock = (globalThis as any).__apiClientMock as {
  request: ReturnType<typeof vi.fn>;
};

describe('report-api', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('应拼接 query 参数并在 code!=200 时抛错', async () => {
    apiClientMock.request.mockResolvedValueOnce({ code: 500, message: 'bad' });
    await expect(
      getRegistrationReport({ startDate: '2026-02-01', endDate: '2026-02-02', dimension: 'DAILY' } as any)
    ).rejects.toThrow('bad');
  });

  it('各报表接口应使用正确的路径与参数', async () => {
    apiClientMock.request
      .mockResolvedValueOnce({ code: 200, data: { series: [] } })
      .mockResolvedValueOnce({ code: 200, data: { series: [] } })
      .mockResolvedValueOnce({ code: 200, data: [] })
      .mockResolvedValueOnce({ code: 200, data: [] })
      .mockResolvedValueOnce({ code: 200, data: { items: [] } })
      .mockResolvedValueOnce({ code: 200, data: { total: 0 } })
      .mockResolvedValueOnce({ code: 200, data: { totalRegistrations: 0 } });

    await getRegistrationReport({ startDate: '2026-02-01', endDate: '2026-02-02', dimension: 'DAILY' } as any);
    await getChargeReport({ startDate: '2026-02-01', endDate: '2026-02-02', dimension: 'DAILY' } as any);
    await getVisitStatsByDepartment({ startDate: '2026-02-01', endDate: '2026-02-02', dimension: 'DAILY' } as any);
    await getVisitStatsByDoctor({ startDate: '2026-02-01', endDate: '2026-02-02', dimension: 'DAILY', departmentId: 1 } as any);
    await getMedicineUsageReport({ startDate: '2026-02-01', endDate: '2026-02-02', topN: 10 } as any);
    await getFinanceReconciliation({ date: '2026-02-11' } as any);
    await getOperationOverview({ startDate: '2026-02-01', endDate: '2026-02-02', dimension: 'DAILY' } as any);

    const calledUrls = apiClientMock.request.mock.calls.map((c) => String((c[0] as any).url));
    expect(calledUrls.some((u) => u.startsWith('/api/reports/registration?'))).toBe(true);
    expect(calledUrls.some((u) => u.startsWith('/api/reports/charge?'))).toBe(true);
    expect(calledUrls.some((u) => u.startsWith('/api/reports/visit/by-department?'))).toBe(true);
    expect(calledUrls.some((u) => u.startsWith('/api/reports/visit/by-doctor?'))).toBe(true);
    expect(calledUrls.some((u) => u.startsWith('/api/reports/medicine/usage?'))).toBe(true);
    expect(calledUrls.some((u) => u.startsWith('/api/reports/finance/reconciliation?'))).toBe(true);
    expect(calledUrls.some((u) => u.startsWith('/api/reports/operation/overview?'))).toBe(true);

    expect(calledUrls.some((u) => u.includes('startDate=2026-02-01'))).toBe(true);
    expect(calledUrls.some((u) => u.includes('endDate=2026-02-02'))).toBe(true);
    expect(calledUrls.some((u) => u.includes('departmentId=1'))).toBe(true);
    expect(calledUrls.some((u) => u.includes('topN=10'))).toBe(true);
    expect(calledUrls.some((u) => u.includes('date=2026-02-11'))).toBe(true);
  });

  it('可选参数缺省时应使用默认值或不拼接', async () => {
    apiClientMock.request
      .mockResolvedValueOnce({ code: 200, data: { series: [] } })
      .mockResolvedValueOnce({ code: 200, data: [] })
      .mockResolvedValueOnce({ code: 200, data: { items: [] } });

    await getRegistrationReport({ startDate: '2026-02-01', endDate: '2026-02-02' } as any);
    await getVisitStatsByDoctor({ startDate: '2026-02-01', endDate: '2026-02-02' } as any);
    await getMedicineUsageReport({ startDate: '2026-02-01', endDate: '2026-02-02' } as any);

    const calledUrls = apiClientMock.request.mock.calls.map((c) => String((c[0] as any).url));
    expect(calledUrls.some((u) => u.includes('dimension=DAILY'))).toBe(true);
    expect(calledUrls.some((u) => u.includes('topN=10'))).toBe(true);
    expect(calledUrls.some((u) => u.includes('departmentId='))).toBe(false);
  });

  it('列表型接口在 data 缺失时应返回空数组', async () => {
    apiClientMock.request
      .mockResolvedValueOnce({ code: 200 })
      .mockResolvedValueOnce({ code: 200, data: undefined });

    await expect(
      getVisitStatsByDepartment({ startDate: '2026-02-01', endDate: '2026-02-02' } as any)
    ).resolves.toEqual([]);

    await expect(
      getVisitStatsByDoctor({ startDate: '2026-02-01', endDate: '2026-02-02', departmentId: 0 } as any)
    ).resolves.toEqual([]);
  });

  it('各报表接口在 message 缺失时应抛出默认错误', async () => {
    apiClientMock.request
      .mockResolvedValueOnce({ code: 500 })
      .mockResolvedValueOnce({ code: 500 })
      .mockResolvedValueOnce({ code: 500 })
      .mockResolvedValueOnce({ code: 500 })
      .mockResolvedValueOnce({ code: 500 })
      .mockResolvedValueOnce({ code: 500 })
      .mockResolvedValueOnce({ code: 500 });

    await expect(getRegistrationReport({ startDate: '2026-02-01', endDate: '2026-02-02' } as any)).rejects.toThrow(
      '请求失败'
    );
    await expect(getChargeReport({ startDate: '2026-02-01', endDate: '2026-02-02' } as any)).rejects.toThrow(
      '请求失败'
    );
    await expect(getVisitStatsByDepartment({ startDate: '2026-02-01', endDate: '2026-02-02' } as any)).rejects.toThrow(
      '请求失败'
    );
    await expect(getVisitStatsByDoctor({ startDate: '2026-02-01', endDate: '2026-02-02' } as any)).rejects.toThrow(
      '请求失败'
    );
    await expect(getMedicineUsageReport({ startDate: '2026-02-01', endDate: '2026-02-02' } as any)).rejects.toThrow(
      '请求失败'
    );
    await expect(getFinanceReconciliation({ date: '2026-02-11' } as any)).rejects.toThrow('请求失败');
    await expect(getOperationOverview({ startDate: '2026-02-01', endDate: '2026-02-02' } as any)).rejects.toThrow(
      '请求失败'
    );
  });
});
