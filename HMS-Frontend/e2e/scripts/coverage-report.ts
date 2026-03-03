/**
 * E2E 测试覆盖率报告生成器
 * 
 * 使用方法:
 * npx ts-node e2e/scripts/coverage-report.ts
 */

interface PageInfo {
  path: string;
  name: string;
  tested: boolean;
  priority: 'P0' | 'P1' | 'P2';
  category: string;
}

interface UserJourney {
  id: string;
  name: string;
  description: string;
  priority: 'P0' | 'P1' | 'P2';
  tested: boolean;
  testFile?: string;
  steps: string[];
}

const { pageManifest, calculatePageCoverage, getUncoveredPages }: {
  pageManifest: PageInfo[];
  calculatePageCoverage: (pages: PageInfo[]) => {
    total: number;
    tested: number;
    percentage: number;
    byPriority: Record<string, { total: number; tested: number }>;
    byCategory: Record<string, { total: number; tested: number }>;
  };
  getUncoveredPages: (pages: PageInfo[]) => PageInfo[];
} = require('../config/page-manifest');

const { userJourneys, calculateJourneyCoverage, getUncoveredJourneys }: {
  userJourneys: UserJourney[];
  calculateJourneyCoverage: (journeys: UserJourney[]) => {
    total: number;
    tested: number;
    percentage: number;
    byPriority: Record<string, { total: number; tested: number }>;
  };
  getUncoveredJourneys: (journeys: UserJourney[]) => UserJourney[];
} = require('../config/journey-manifest');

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

function colorize(text: string, color: keyof typeof colors): string {
  return `${colors[color]}${text}${colors.reset}`;
}

function printSeparator(char = '=') {
  console.log(char.repeat(70));
}

function getGradeColor(percentage: number): keyof typeof colors {
  if (percentage >= 80) return 'green';
  if (percentage >= 60) return 'yellow';
  return 'red';
}

function getGrade(percentage: number): string {
  if (percentage >= 90) return 'A (优秀)';
  if (percentage >= 80) return 'B (良好)';
  if (percentage >= 70) return 'C (合格)';
  if (percentage >= 60) return 'D (需改进)';
  return 'F (不及格)';
}

function generateReport() {
  const pageCoverage = calculatePageCoverage(pageManifest);
  const journeyCoverage = calculateJourneyCoverage(userJourneys);
  
  // 计算总体评分 (加权平均)
  const overallScore = Math.round(
    pageCoverage.percentage * 0.4 + 
    journeyCoverage.percentage * 0.6
  );
  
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
    const s = stats as { total: number; tested: number };
    const pct = s.total > 0 ? (s.tested / s.total * 100).toFixed(1) : '0.0';
    console.log(`     ${priority}: ${colorize(
      `${s.tested}/${s.total} (${pct}%)`,
      getGradeColor(parseFloat(pct))
    )}`);
  });
  
  console.log(`\n   按模块:`);
  Object.entries(pageCoverage.byCategory).forEach(([category, stats]) => {
    const s = stats as { total: number; tested: number };
    const pct = s.total > 0 ? (s.tested / s.total * 100).toFixed(1) : '0.0';
    const emoji = { auth: '🔐', nurse: '👩‍⚕️', doctor: '👨‍⚕️', pharmacist: '💊', cashier: '💰', admin: '⚙️' }[category] || '📦';
    console.log(`     ${emoji} ${category.padEnd(12)} ${colorize(
      `${s.tested}/${s.total} (${pct}%)`,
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
    const s = stats as { total: number; tested: number };
    const pct = s.total > 0 ? (s.tested / s.total * 100).toFixed(1) : '0.0';
    console.log(`     ${priority}: ${colorize(
      `${s.tested}/${s.total} (${pct}%)`,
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
      console.log(`   ✅ ${j.id} ${j.name} ${colors.dim}(${j.testFile})${colors.reset}`);
    });
  }
  
  printSeparator();
  console.log(colorize('使用 npx playwright test 运行测试', 'dim'));
  printSeparator();
}

// 运行报告
generateReport();

export {}; // 使文件成为模块
