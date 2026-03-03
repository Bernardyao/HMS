#!/usr/bin/env node

/**
 * 生成 HTML 格式的覆盖率报告
 * 
 * 使用方法:
 *   node e2e/scripts/generate-html-report.js
 * 
 * 输出: e2e/reports/coverage-report.html
 */

const fs = require('fs');
const path = require('path');

// 页面清单数据
const pageManifest = [
  { path: '/login', name: '登录页', tested: true, priority: 'P0', category: 'auth' },
  { path: '/logout', name: '登出页', tested: false, priority: 'P1', category: 'auth' },
  { path: '/nurse', name: '护士首页', tested: true, priority: 'P0', category: 'nurse' },
  { path: '/nurse/registration/new', name: '现场挂号', tested: true, priority: 'P0', category: 'nurse' },
  { path: '/nurse/patient/search', name: '患者查询', tested: true, priority: 'P0', category: 'nurse' },
  { path: '/nurse/patient/:id', name: '患者详情', tested: false, priority: 'P1', category: 'nurse' },
  { path: '/nurse/queue/manage', name: '排队管理', tested: false, priority: 'P1', category: 'nurse' },
  { path: '/doctor', name: '医生首页', tested: true, priority: 'P0', category: 'doctor' },
  { path: '/doctor/patient/:id', name: '患者诊疗', tested: false, priority: 'P0', category: 'doctor' },
  { path: '/doctor/prescription/new', name: '开具处方', tested: false, priority: 'P0', category: 'doctor' },
  { path: '/doctor/medical-record/:id', name: '病历查看', tested: false, priority: 'P1', category: 'doctor' },
  { path: '/pharmacist', name: '药师首页', tested: true, priority: 'P0', category: 'pharmacist' },
  { path: '/pharmacist/dispense', name: '发药窗口', tested: false, priority: 'P0', category: 'pharmacist' },
  { path: '/pharmacist/inventory', name: '库存管理', tested: false, priority: 'P1', category: 'pharmacist' },
  { path: '/cashier', name: '收费首页', tested: true, priority: 'P0', category: 'cashier' },
  { path: '/cashier/payment', name: '收费窗口', tested: false, priority: 'P0', category: 'cashier' },
  { path: '/cashier/refund', name: '退费处理', tested: false, priority: 'P1', category: 'cashier' },
  { path: '/admin', name: '管理首页', tested: false, priority: 'P1', category: 'admin' },
  { path: '/admin/users', name: '用户管理', tested: false, priority: 'P1', category: 'admin' },
  { path: '/admin/departments', name: '科室管理', tested: false, priority: 'P2', category: 'admin' },
];

// 用户旅程清单数据
const userJourneys = [
  { id: 'J001', name: '护士登录查看挂号', description: '护士登录后查看今日挂号列表', priority: 'P0', tested: true, testFile: 'auth.spec.ts' },
  { id: 'J002', name: '医生登录查看候诊', description: '医生登录后查看候诊患者列表', priority: 'P0', tested: true, testFile: 'auth.spec.ts' },
  { id: 'J003', name: '药师登录查看待配药', description: '药师登录后查看待配药处方', priority: 'P0', tested: true, testFile: 'auth.spec.ts' },
  { id: 'J004', name: '收费员登录查看待收费', description: '收费员登录后查看待收费账单', priority: 'P0', tested: true, testFile: 'auth.spec.ts' },
  { id: 'J005', name: '护士现场挂号', description: '护士为未预约患者办理现场挂号', priority: 'P0', tested: true, testFile: 'nurse-workstation.spec.ts' },
  { id: 'J006', name: '护士搜索患者', description: '护士搜索已挂号患者信息', priority: 'P0', tested: true, testFile: 'nurse-workflow.spec.ts' },
  { id: 'J007', name: '医生开具处方', description: '医生为患者开具药品处方', priority: 'P1', tested: false },
  { id: 'J008', name: '医生书写病历', description: '医生为患者书写就诊病历', priority: 'P1', tested: false },
  { id: 'J009', name: '药师药品发放', description: '药师根据处方发放药品', priority: 'P1', tested: false },
  { id: 'J010', name: '收费员收费确认', description: '收费员为患者办理费用结算', priority: 'P1', tested: false },
  { id: 'J011', name: '患者退号', description: '护士为患者办理退号', priority: 'P1', tested: false },
  { id: 'J012', name: '收费员退费处理', description: '收费员为患者办理退费', priority: 'P1', tested: false },
  { id: 'J013', name: '管理员用户管理', description: '管理员增删改查系统用户', priority: 'P2', tested: false },
  { id: 'J014', name: '药师库存查询', description: '药师查询药品库存情况', priority: 'P2', tested: false },
  { id: 'J015', name: '护士排队叫号', description: '护士管理诊室排队叫号', priority: 'P2', tested: false },
];

// 计算覆盖率
function calculatePageCoverage(pages) {
  const total = pages.length;
  const tested = pages.filter(p => p.tested).length;
  const byCategory = {};
  pages.forEach(p => {
    if (!byCategory[p.category]) byCategory[p.category] = { total: 0, tested: 0 };
    byCategory[p.category].total++;
    if (p.tested) byCategory[p.category].tested++;
  });
  return { total, tested, percentage: (tested / total * 100).toFixed(1), byCategory };
}

function calculateJourneyCoverage(journeys) {
  const total = journeys.length;
  const tested = journeys.filter(j => j.tested).length;
  return { total, tested, percentage: (tested / total * 100).toFixed(1) };
}

function getColorClass(percentage) {
  const p = parseFloat(percentage);
  if (p >= 80) return 'success';
  if (p >= 60) return 'warning';
  return 'danger';
}

function generateHTML() {
  const pageCoverage = calculatePageCoverage(pageManifest);
  const journeyCoverage = calculateJourneyCoverage(userJourneys);
  const overallScore = Math.round(pageCoverage.percentage * 0.4 + journeyCoverage.percentage * 0.6);

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HMS E2E 测试覆盖率报告</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #f5f5f5;
      color: #333;
      line-height: 1.6;
    }
    .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 40px;
      border-radius: 12px;
      margin-bottom: 30px;
      text-align: center;
    }
    .header h1 { font-size: 2.5em; margin-bottom: 10px; }
    .score-card {
      display: inline-block;
      background: rgba(255,255,255,0.2);
      padding: 20px 40px;
      border-radius: 8px;
      margin-top: 20px;
    }
    .score { font-size: 4em; font-weight: bold; }
    .score-label { font-size: 1.2em; opacity: 0.9; }
    .card {
      background: white;
      border-radius: 12px;
      padding: 30px;
      margin-bottom: 20px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    .card h2 { margin-bottom: 20px; color: #667eea; }
    .progress-bar {
      height: 30px;
      background: #e0e0e0;
      border-radius: 15px;
      overflow: hidden;
      margin: 10px 0;
    }
    .progress-fill {
      height: 100%;
      border-radius: 15px;
      transition: width 0.3s ease;
    }
    .progress-fill.success { background: linear-gradient(90deg, #56ab2f, #a8e6cf); }
    .progress-fill.warning { background: linear-gradient(90deg, #f2994a, #f2c94c); }
    .progress-fill.danger { background: linear-gradient(90deg, #eb3349, #f45c43); }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 20px;
      margin-top: 20px;
    }
    .stat-item {
      background: #f8f9fa;
      padding: 20px;
      border-radius: 8px;
      border-left: 4px solid #667eea;
    }
    .stat-value {
      font-size: 2em;
      font-weight: bold;
      color: #667eea;
    }
    .stat-label { color: #666; margin-top: 5px; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 20px;
    }
    th, td {
      padding: 12px;
      text-align: left;
      border-bottom: 1px solid #eee;
    }
    th { background: #f8f9fa; font-weight: 600; color: #667eea; }
    tr:hover { background: #f8f9fa; }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 0.85em;
      font-weight: 500;
    }
    .badge.success { background: #d4edda; color: #155724; }
    .badge.warning { background: #fff3cd; color: #856404; }
    .badge.danger { background: #f8d7da; color: #721c24; }
    .badge.p0 { background: #fee; color: #c33; }
    .badge.p1 { background: #ffeaa7; color: #d63031; }
    .badge.p2 { background: #dfe6e9; color: #636e72; }
    .category-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 15px;
      margin-top: 20px;
    }
    .category-card {
      background: #f8f9fa;
      padding: 20px;
      border-radius: 8px;
      text-align: center;
    }
    .category-icon { font-size: 2em; margin-bottom: 10px; }
    .recommendations {
      background: #e8f5e9;
      border-left: 4px solid #4caf50;
      padding: 20px;
      border-radius: 0 8px 8px 0;
      margin-top: 20px;
    }
    .recommendations h3 { color: #2e7d32; margin-bottom: 10px; }
    .recommendations ul { margin-left: 20px; }
    .recommendations li { margin: 8px 0; }
    .timestamp {
      text-align: center;
      color: #999;
      margin-top: 30px;
      font-size: 0.9em;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🏥 HMS E2E 测试覆盖率报告</h1>
      <p>医疗管理系统端到端测试质量评估</p>
      <div class="score-card">
        <div class="score ${getColorClass(overallScore)}">${overallScore}%</div>
        <div class="score-label">总体覆盖率评分</div>
      </div>
    </div>

    <div class="card">
      <h2>📄 页面覆盖率</h2>
      <div class="progress-bar">
        <div class="progress-fill ${getColorClass(pageCoverage.percentage)}" style="width: ${pageCoverage.percentage}%"></div>
      </div>
      <p><strong>${pageCoverage.tested}/${pageCoverage.total}</strong> 页面已测试 (${pageCoverage.percentage}%)</p>
      
      <div class="category-grid">
        ${Object.entries(pageCoverage.byCategory).map(([cat, stats]) => {
          const pct = (stats.tested / stats.total * 100).toFixed(1);
          const icons = { auth: '🔐', nurse: '👩‍⚕️', doctor: '👨‍⚕️', pharmacist: '💊', cashier: '💰', admin: '⚙️' };
          return `
            <div class="category-card">
              <div class="category-icon">${icons[cat] || '📦'}</div>
              <div class="stat-value ${getColorClass(pct)}">${pct}%</div>
              <div class="stat-label">${cat} (${stats.tested}/${stats.total})</div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="card">
      <h2>🚀 用户旅程覆盖率</h2>
      <div class="progress-bar">
        <div class="progress-fill ${getColorClass(journeyCoverage.percentage)}" style="width: ${journeyCoverage.percentage}%"></div>
      </div>
      <p><strong>${journeyCoverage.tested}/${journeyCoverage.total}</strong> 旅程已测试 (${journeyCoverage.percentage}%)</p>
      
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>旅程名称</th>
            <th>优先级</th>
            <th>状态</th>
            <th>测试文件</th>
          </tr>
        </thead>
        <tbody>
          ${userJourneys.map(j => `
            <tr>
              <td>${j.id}</td>
              <td>${j.name}</td>
              <td><span class="badge ${j.priority.toLowerCase()}">${j.priority}</span></td>
              <td><span class="badge ${j.tested ? 'success' : 'danger'}">${j.tested ? '✅ 已覆盖' : '❌ 未覆盖'}</span></td>
              <td>${j.testFile || '-'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <div class="card">
      <h2>📋 页面清单</h2>
      <table>
        <thead>
          <tr>
            <th>路径</th>
            <th>页面名称</th>
            <th>模块</th>
            <th>优先级</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          ${pageManifest.map(p => `
            <tr>
              <td><code>${p.path}</code></td>
              <td>${p.name}</td>
              <td>${p.category}</td>
              <td><span class="badge ${p.priority.toLowerCase()}">${p.priority}</span></td>
              <td><span class="badge ${p.tested ? 'success' : 'danger'}">${p.tested ? '✅ 已测试' : '❌ 未测试'}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <div class="card">
      <h2>💡 改进建议</h2>
      <div class="recommendations">
        <h3>高优先级 (本周)</h3>
        <ul>
          <li>实现 /doctor/prescription/new 页面测试</li>
          <li>实现 /pharmacist/dispense 页面测试</li>
          <li>实现 /cashier/payment 页面测试</li>
        </ul>
      </div>
      <div class="recommendations" style="background: #fff3e0; border-color: #ff9800; margin-top: 15px;">
        <h3 style="color: #e65100;">中优先级 (下周)</h3>
        <ul>
          <li>实现医生开处方流程测试 (J007)</li>
          <li>实现药师发药流程测试 (J009)</li>
          <li>实现收费确认流程测试 (J010)</li>
        </ul>
      </div>
    </div>

    <div class="timestamp">
      报告生成时间: ${new Date().toLocaleString('zh-CN')}
    </div>
  </div>
</body>
</html>`;

  return html;
}

// 生成报告
const html = generateHTML();
const outputDir = path.join(__dirname, '..', 'reports');
const outputFile = path.join(outputDir, 'coverage-report.html');

// 创建输出目录
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// 写入文件
fs.writeFileSync(outputFile, html);
console.log(`✅ HTML 报告已生成: ${outputFile}`);
console.log(`🌐 请在浏览器中打开查看`);
