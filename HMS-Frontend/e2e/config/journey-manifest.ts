/**
 * 用户旅程清单 - 用于评估 E2E 测试覆盖率
 */

interface UserJourney {
  id: string;
  name: string;
  description: string;
  priority: 'P0' | 'P1' | 'P2';
  tested: boolean;
  testFile?: string;
  steps: string[];
}

const userJourneys: UserJourney[] = [
  {
    id: 'J001',
    name: '护士现场挂号',
    description: '护士为未预约患者办理现场挂号',
    priority: 'P0',
    tested: true,
    testFile: 'nurse-registration-journey.spec.ts',
    steps: ['登录护士工作站', '点击现场挂号', '填写患者信息', '选择科室医生', '确认挂号'],
  },
  {
    id: 'J002',
    name: '护士退号',
    description: '护士为患者办理退号',
    priority: 'P0',
    tested: true,
    testFile: 'nurse-cancel-registration-journey.spec.ts',
    steps: ['登录护士工作站', '查找挂号记录', '点击退号', '填写原因', '确认退号'],
  },
  {
    id: 'J003',
    name: '医生接诊并保存病历',
    description: '医生接诊患者后保存病历',
    priority: 'P0',
    tested: true,
    testFile: 'doctor-medical-record-journey.spec.ts',
    steps: ['登录医生工作站', '接诊患者', '填写病历', '保存病历'],
  },
  {
    id: 'J004',
    name: '药师发药',
    description: '药师对已缴费处方执行发药',
    priority: 'P0',
    tested: true,
    testFile: 'pharmacist-dispense-journey.spec.ts',
    steps: ['登录药师工作站', '查看待发药列表', '打开发药确认', '确认发药'],
  },
  {
    id: 'J005',
    name: '收费员收费确认',
    description: '收费员对待收费账单确认收费并完成支付',
    priority: 'P0',
    tested: true,
    testFile: 'cashier-payment-journey.spec.ts',
    steps: ['登录收费员工作站', '查看待收费', '选择账单', '选择支付方式', '确认收费'],
  },
  {
    id: 'J006',
    name: '管理员用户管理',
    description: '管理员增删改查系统用户',
    priority: 'P1',
    tested: true,
    testFile: 'admin-user-management.spec.ts',
    steps: ['登录管理后台', '进入用户管理', '添加用户', '编辑用户', '重置密码', '删除用户'],
  },
];

/**
 * 计算旅程覆盖率
 */
function calculateJourneyCoverage(journeys: UserJourney[]) {
  const total = journeys.length;
  const tested = journeys.filter(j => j.tested).length;
  
  const byPriority = {
    P0: { total: 0, tested: 0 },
    P1: { total: 0, tested: 0 },
    P2: { total: 0, tested: 0 },
  };
  
  journeys.forEach(j => {
    byPriority[j.priority].total++;
    if (j.tested) byPriority[j.priority].tested++;
  });
  
  return {
    total,
    tested,
    percentage: parseFloat((tested / total * 100).toFixed(1)),
    byPriority,
  };
}

/**
 * 获取未覆盖的旅程
 */
function getUncoveredJourneys(journeys: UserJourney[]): UserJourney[] {
  return journeys.filter(j => !j.tested).sort((a, b) => {
    const priorityOrder = { P0: 0, P1: 1, P2: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });
}

/**
 * 获取已覆盖的旅程
 */
function getCoveredJourneys(journeys: UserJourney[]): UserJourney[] {
  return journeys.filter(j => j.tested);
}

module.exports = {
  userJourneys,
  calculateJourneyCoverage,
  getUncoveredJourneys,
  getCoveredJourneys,
};
