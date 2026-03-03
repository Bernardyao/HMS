#!/usr/bin/env node

/**
 * E2E 测试覆盖率报告生成器
 * 
 * 使用方法:
 *   node e2e/scripts/coverage-report.js
 * 
 * 或者添加到 package.json:
 *   "scripts": {
 *     "test:e2e:coverage": "node e2e/scripts/coverage-report.js"
 *   }
 */

// ANSI 颜色代码
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

function colorize(text, color) {
  return `${colors[color]}${text}${colors.reset}`;
}

function printSeparator(char = '=') {
  console.log(char.repeat(70));
}

function getGradeColor(percentage) {
  if (percentage >= 80) return 'green';
  if (percentage >= 60) return 'yellow';
  return 'red';
}

function getGrade(percentage) {
  if (percentage >= 90) return 'A (优秀)';
  if (percentage >= 80) return 'B (良好)';
  if (percentage >= 70) return 'C (合格)';
  if (percentage >= 60) return 'D (需改进)';
  return 'F (不及格)';
}

// 页面清单数据
const pageManifest = [
  // 认证页面
  { path: '/login', name: '登录页', tested: true, priority: 'P0', category: 'auth' },
  { path: '/logout', name: '登出页', tested: false, priority: 'P1', category: 'auth' },
  
  // 护士工作站
  { path: '/nurse', name: '护士首页', tested: true, priority: 'P0', category: 'nurse' },
  { path: '/nurse/registration/new', name: '现场挂号', tested: true, priority: 'P0', category: 'nurse' },
  { path: '/nurse/patient/search', name: '患者查询', tested: true, priority: 'P0', category: 'nurse' },
  { path: '/nurse/patient/:id', name: '患者详情', tested: false, priority: 'P1', category: 'nurse' },
  { path: '/nurse/queue/manage', name: '排队管理', tested: false, priority: 'P1', category: 'nurse' },
  
  // 医生工作站
  { path: '/doctor', name: '医生首页', tested: true, priority: 'P0', category: 'doctor' },
  { path: '/doctor/patient/:id', name: '患者诊疗', tested: true, priority: 'P0', category: 'doctor' },
  { path: '/doctor/prescription/new', name: '开具处方', tested: true, priority: 'P0', category: 'doctor' },
  { path: '/doctor/medical-record/:id', name: '病历查看', tested: false, priority: 'P1', category: 'doctor' },
  
  // 药师工作站
  { path: '/pharmacist', name: '药师首页', tested: true, priority: 'P0', category: 'pharmacist' },
  { path: '/pharmacist/dispense', name: '发药窗口', tested: true, priority: 'P0', category: 'pharmacist' },
  { path: '/pharmacist/inventory', name: '库存管理', tested: false, priority: 'P1', category: 'pharmacist' },
  
  // 收费员工作站
  { path: '/cashier', name: '收费首页', tested: true, priority: 'P0', category: 'cashier' },
  { path: '/cashier/payment', name: '收费窗口', tested: true, priority: 'P0', category: 'cashier' },
  { path: '/cashier/refund', name: '退费处理', tested: true, priority: 'P1', category: 'cashier' },
  
  // 管理员
  { path: '/admin', name: '管理首页', tested: false, priority: 'P1', category: 'admin' },
  { path: '/admin/users', name: '用户管理', tested: false, priority: 'P1', category: 'admin' },
  { path: '/admin/departments', name: '科室管理', tested: false, priority: 'P2', category: 'admin' },
];

// 用户旅程清单数据
const userJourneys = [
  // P0 关键旅程
  { id: 'J001', name: '护士登录查看挂号', description: '护士登录后查看今日挂号列表', priority: 'P0', tested: true, testFile: 'auth.spec.ts, nurse-workstation.spec.ts' },
  { id: 'J002', name: '医生登录查看候诊', description: '医生登录后查看候诊患者列表', priority: 'P0', tested: true, testFile: 'auth.spec.ts' },
  { id: 'J003', name: '药师登录查看待配药', description: '药师登录后查看待配药处方', priority: 'P0', tested: true, testFile: 'auth.spec.ts' },
  { id: 'J004', name: '收费员登录查看待收费', description: '收费员登录后查看待收费账单', priority: 'P0', tested: true, testFile: 'auth.spec.ts' },
  { id: 'J005', name: '护士现场挂号', description: '护士为未预约患者办理现场挂号', priority: 'P0', tested: true, testFile: 'nurse-workstation.spec.ts' },
  { id: 'J006', name: '护士搜索患者', description: '护士搜索已挂号患者信息', priority: 'P0', tested: true, testFile: 'nurse-workflow.spec.ts' },
  
  // P1 重要旅程
  { id: 'J007', name: '医生开具处方', description: '医生为患者开具药品处方', priority: 'P1', tested: true, testFile: 'doctor-diagnosis-workflow.spec.ts' },
  { id: 'J008', name: '医生书写病历', description: '医生为患者书写就诊病历', priority: 'P1', tested: true, testFile: 'doctor-diagnosis-workflow.spec.ts' },
  { id: 'J009', name: '药师药品发放', description: '药师根据处方发放药品', priority: 'P1', tested: true, testFile: 'pharmacist-dispense-workflow.spec.ts' },
  { id: 'J010', name: '收费员收费确认', description: '收费员为患者办理费用结算', priority: 'P1', tested: true, testFile: 'cashier-payment-workflow.spec.ts' },
  { id: 'J011', name: '患者退号', description: '护士为患者办理退号', priority: 'P1', tested: true, testFile: 'nurse-refund-workflow.spec.ts' },
  { id: 'J012', name: '收费员退费处理', description: '收费员为患者办理退费', priority: 'P1', tested: true, testFile: 'cashier-payment-workflow.spec.ts' },
  
  // P2 次要旅程
  { id: 'J013', name: '管理员用户管理', description: '管理员增删改查系统用户', priority: 'P2', tested: false },
  { id: 'J014', name: '药师库存查询', description: '药师查询药品库存情况', priority: 'P2', tested: false },
  { id: 'J015', name: '护士排队叫号', description: '护士管理诊室排队叫号', priority: 'P2', tested: false },
];

// 计算页面覆盖率
function calculatePageCoverage(pages) {
  const total = pages.length;
  const tested = pages.filter(p => p.tested).length;
  
  const byPriority = { P0: { total: 0, tested: 0 }, P1: { total: 0, tested: 0 }, P2: { total: 0, tested: 0 } };
  pages.forEach(p => {
    byPriority[p.priority].total++;
    if (p.tested) byPriority[p.priority].tested++;
  });
  
  const byCategory = {};
  pages.forEach(p => {
    if (!byCategory[p.category]) byCategory[p.category] = { total: 0, tested: 0 };
    byCategory[p.category].total++;
    if (p.tested) byCategory[p.category].tested++;
  });
  
  return { total, tested, percentage: parseFloat((tested / total * 100).toFixed(1)), byPriority, byCategory };
}

// 计算旅程覆盖率
function calculateJourneyCoverage(journeys) {
  const total = journeys.length;
  const tested = journeys.filter(j => j.tested).length;
  
  const byPriority = { P0: { total: 0, tested: 0 }, P1: { total: 0, tested: 0 }, P2: { total: 0, tested: 0 } };
  journeys.forEach(j => {
    byPriority[j.priority].total++;
    if (j.tested) byPriority[j.priority].tested++;
  });
  
  return { total, tested, percentage: parseFloat((tested / total * 100).toFixed(1)), byPriority };
}

// 获取未覆盖项
function getUncoveredPages(pages) {
  return pages.filter(p => !p.tested).sort((a, b) => {
    const priorityOrder = { P0: 0, P1: 1, P2: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });
}

function getUncoveredJourneys(journeys) {
  return journeys.filter(j => !j.tested).sort((a, b) => {
    const priorityOrder = { P0: 0, P1: 1, P2: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });
}

// 生成报告
function generateReport() {
  const pageCoverage = calculatePageCoverage(pageManifest);
  const journeyCoverage = calculateJourneyCoverage(userJourneys);
  
  // 计算总体评分
  const overallScore = Math.round(pageCoverage.percentage * 0.4 + journeyCoverage.percentage * 0.6);
  
  printSeparator();
  console.log(colorize('                 HMS E2E 测试覆盖率报告', 'bright'));
  printSeparator();
  
  // 总体评分
  console.log(`\n📊 ${colorize('总体评分:', 'bright')} ${colorize(
    `${getGrade(overallScore)} (${overallScore}%)`,
    getGradeColor(overallScore)
  )}`);
  
  // 页面覆盖率
  console.log(`\n${colorize('📄 页面覆盖率', 'cyan')}`);
  printSeparator('-');
  console.log(`   总体: ${colorize(
    `${pageCoverage.tested}/${pageCoverage.total} (${pageCoverage.percentage}%)`,
    getGradeColor(pageCoverage.percentage)
  )}`);
  
  console.log(`\n   按优先级:`);
  Object.entries(pageCoverage.byPriority).forEach(([priority, stats]) => {
    const pct = stats.total > 0 ? (stats.tested / stats.total * 100).toFixed(1) : '0.0';
    console.log(`     ${priority}: ${colorize(
      `${stats.tested}/${stats.total} (${pct}%)`,
      getGradeColor(parseFloat(pct))
    )}`);
  });
  
  console.log(`\n   按模块:`);
  Object.entries(pageCoverage.byCategory).forEach(([category, stats]) => {
    const pct = stats.total > 0 ? (stats.tested / stats.total * 100).toFixed(1) : '0.0';
    const emoji = { auth: '🔐', nurse: '👩‍⚕️', doctor: '👨‍⚕️', pharmacist: '💊', cashier: '💰', admin: '⚙️' }[category] || '📦';
    console.log(`     ${emoji} ${category.padEnd(12)} ${colorize(
      `${stats.tested}/${stats.total} (${pct}%)`,
      getGradeColor(parseFloat(pct))
    )}`);
  });
  
  // 用户旅程覆盖率
  console.log(`\n${colorize('🚀 用户旅程覆盖率', 'cyan')}`);
  printSeparator('-');
  console.log(`   总体: ${colorize(
    `${journeyCoverage.tested}/${journeyCoverage.total} (${journeyCoverage.percentage}%)`,
    getGradeColor(journeyCoverage.percentage)
  )}`);
  
  console.log(`\n   按优先级:`);
  Object.entries(journeyCoverage.byPriority).forEach(([priority, stats]) => {
    const pct = stats.total > 0 ? (stats.tested / stats.total * 100).toFixed(1) : '0.0';
    console.log(`     ${priority}: ${colorize(
      `${stats.tested}/${stats.total} (${pct}%)`,
      getGradeColor(parseFloat(pct))
    )}`);
  });
  
  // 未覆盖的高优先级页面
  const uncoveredPages = getUncoveredPages(pageManifest);
  const uncoveredP0Pages = uncoveredPages.filter(p => p.priority === 'P0');
  
  if (uncoveredP0Pages.length > 0) {
    console.log(`\n${colorize('⚠️  未覆盖的 P0 页面 (高优先级)', 'red')}`);
    printSeparator('-');
    uncoveredP0Pages.forEach(p => {
      console.log(`   ❌ ${p.path.padEnd(30)} ${p.name}`);
    });
  }
  
  // 未覆盖的高优先级旅程
  const uncoveredJourneys = getUncoveredJourneys(userJourneys);
  const uncoveredP0Journeys = uncoveredJourneys.filter(j => j.priority === 'P0');
  
  if (uncoveredP0Journeys.length > 0) {
    console.log(`\n${colorize('⚠️  未覆盖的 P0 用户旅程 (高优先级)', 'red')}`);
    printSeparator('-');
    uncoveredP0Journeys.forEach(j => {
      console.log(`   ❌ ${j.id} ${j.name}`);
      console.log(`      ${colors.dim}${j.description}${colors.reset}`);
    });
  }
  
  // 未覆盖的 P1 页面和旅程
  const uncoveredP1Pages = uncoveredPages.filter(p => p.priority === 'P1');
  const uncoveredP1Journeys = uncoveredJourneys.filter(j => j.priority === 'P1');
  
  if (uncoveredP1Pages.length > 0 || uncoveredP1Journeys.length > 0) {
    console.log(`\n${colorize('⏳ 未覆盖的 P1 项目 (中优先级)', 'yellow')}`);
    printSeparator('-');
    
    if (uncoveredP1Pages.length > 0) {
      console.log(`   页面:`);
      uncoveredP1Pages.slice(0, 5).forEach(p => {
        console.log(`     ❌ ${p.path} - ${p.name}`);
      });
      if (uncoveredP1Pages.length > 5) {
        console.log(`     ... 还有 ${uncoveredP1Pages.length - 5} 个页面`);
      }
    }
    
    if (uncoveredP1Journeys.length > 0) {
      console.log(`   用户旅程:`);
      uncoveredP1Journeys.slice(0, 5).forEach(j => {
        console.log(`     ❌ ${j.id} ${j.name}`);
      });
      if (uncoveredP1Journeys.length > 5) {
        console.log(`     ... 还有 ${uncoveredP1Journeys.length - 5} 个旅程`);
      }
    }
  }
  
  // 建议
  console.log(`\n${colorize('💡 改进建议', 'green')}`);
  printSeparator('-');
  
  if (uncoveredP0Pages.length > 0) {
    console.log(`   1. 优先实现 ${uncoveredP0Pages.length} 个 P0 页面的测试`);
  }
  if (uncoveredP0Journeys.length > 0) {
    console.log(`   2. 优先实现 ${uncoveredP0Journeys.length} 个 P0 用户旅程的测试`);
  }
  if (pageCoverage.percentage < 70) {
    console.log(`   3. 页面覆盖率较低，建议增加核心页面测试`);
  }
  if (journeyCoverage.percentage < 50) {
    console.log(`   4. 用户旅程覆盖率偏低，建议优先覆盖主业务流程`);
  }
  if (overallScore >= 80) {
    console.log(`   ✅ 覆盖率良好！建议增加错误场景和边界条件测试`);
  }
  
  // 已覆盖亮点
  const coveredJourneys = userJourneys.filter(j => j.tested);
  if (coveredJourneys.length > 0) {
    console.log(`\n${colorize('✅ 已覆盖的核心功能', 'green')}`);
    printSeparator('-');
    coveredJourneys.forEach(j => {
      console.log(`   ✅ ${j.id} ${j.name} ${colors.dim}(${j.testFile || 'N/A'})${colors.reset}`);
    });
  }
  
  printSeparator();
  console.log(colorize('运行 npx playwright test 执行测试', 'dim'));
  printSeparator();
}

// 执行报告生成
generateReport();
