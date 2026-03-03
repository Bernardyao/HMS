/**
 * 页面清单 - 用于评估 E2E 测试覆盖率
 */

interface PageInfo {
  path: string;
  name: string;
  tested: boolean;
  priority: 'P0' | 'P1' | 'P2';
  category: string;
}

const pageManifest: PageInfo[] = [
  // 认证页面
  { path: '/login', name: '登录页', tested: true, priority: 'P0', category: 'auth' },
  
  // 护士工作站
  { path: '/nurse', name: '护士首页', tested: true, priority: 'P0', category: 'nurse' },
  { path: '/nurse/registration/new', name: '现场挂号', tested: true, priority: 'P0', category: 'nurse' },
  { path: '/nurse/patient/search', name: '患者查询', tested: true, priority: 'P0', category: 'nurse' },
  
  // 医生工作站
  { path: '/doctor', name: '医生首页', tested: true, priority: 'P0', category: 'doctor' },
  { path: '/doctor/records', name: '病历管理', tested: true, priority: 'P1', category: 'doctor' },
  
  // 药师工作站
  { path: '/pharmacist', name: '药师首页', tested: true, priority: 'P0', category: 'pharmacist' },
  
  // 收费员工作站
  { path: '/cashier', name: '收费首页', tested: true, priority: 'P0', category: 'cashier' },
  { path: '/cashier/settlement', name: '日结算', tested: true, priority: 'P1', category: 'cashier' },
  
  // 管理员
  { path: '/admin/users', name: '用户管理', tested: true, priority: 'P0', category: 'admin' },
  { path: '/admin/audit-logs', name: '审计日志', tested: true, priority: 'P1', category: 'admin' },
  { path: '/admin/reports', name: '报表', tested: true, priority: 'P1', category: 'admin' },
];

/**
 * 计算页面覆盖率
 */
function calculatePageCoverage(pages: PageInfo[]) {
  const total = pages.length;
  const tested = pages.filter(p => p.tested).length;
  const byPriority = {
    P0: { total: 0, tested: 0 },
    P1: { total: 0, tested: 0 },
    P2: { total: 0, tested: 0 },
  };
  
  pages.forEach(p => {
    byPriority[p.priority].total++;
    if (p.tested) byPriority[p.priority].tested++;
  });
  
  const byCategory: Record<string, { total: number; tested: number }> = {};
  pages.forEach(p => {
    if (!byCategory[p.category]) {
      byCategory[p.category] = { total: 0, tested: 0 };
    }
    byCategory[p.category].total++;
    if (p.tested) byCategory[p.category].tested++;
  });
  
  return {
    total,
    tested,
    percentage: parseFloat((tested / total * 100).toFixed(1)),
    byPriority,
    byCategory,
  };
}

/**
 * 获取未覆盖的页面
 */
function getUncoveredPages(pages: PageInfo[]): PageInfo[] {
  return pages.filter(p => !p.tested).sort((a, b) => {
    const priorityOrder = { P0: 0, P1: 1, P2: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });
}

/**
 * 获取已覆盖的页面
 */
function getCoveredPages(pages: PageInfo[]): PageInfo[] {
  return pages.filter(p => p.tested);
}

module.exports = {
  pageManifest,
  calculatePageCoverage,
  getUncoveredPages,
  getCoveredPages,
};
