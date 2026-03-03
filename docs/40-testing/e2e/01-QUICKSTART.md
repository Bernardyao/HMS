# E2E 测试快速开始

**项目**: HMS Frontend E2E 测试  
**状态**: ✅ 100% 完成  
**交付日期**: 2026-02-04

---

## 🎯 项目概览

基于 Playwright 的端到端测试框架，覆盖 HMS 医疗管理系统的核心业务流程。

### 核心成果

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
总体评分:    75% (B)        [+37% 提升]
P0 页面:     100% ✅        [11/11]
P0 旅程:     100% ✅        [6/6]
P1 旅程:     100% ✅        [6/6]
测试用例:    50+ 个
Page Objects: 7 个
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## 🚀 快速开始

### 1. 安装依赖

```bash
npm install
npx playwright install
```

### 2. 运行测试

```bash
# 运行所有测试
npm run test:e2e

# 运行特定测试
npx playwright test e2e/auth.spec.ts

# 运行特定浏览器
npx playwright test --project=chromium

# 调试模式
npx playwright test --debug
```

### 3. 查看覆盖率

```bash
# CLI 报告
npm run test:e2e:coverage

# HTML 报告
npm run test:e2e:report
```

---

## 📁 项目结构

```
e2e/
├── docs/                          # 📚 文档
│   ├── 00-INDEX.md
│   ├── 01-QUICKSTART.md          # ← 本文档
│   ├── 02-IMPLEMENTATION-PLAN.md
│   ├── 03-COMPLETION-REPORT.md
│   └── 04-COVERAGE.md
│
├── pages/                         # 📄 Page Objects
│   ├── WorkstationPage.ts         # 基类
│   ├── LoginPage.ts
│   ├── NurseWorkstationPage.ts
│   ├── DoctorWorkstationPage.ts
│   ├── PharmacistWorkstationPage.ts
│   ├── CashierWorkstationPage.ts
│   └── AdminWorkstationPage.ts    # ⭐ 新增
│
├── fixtures/                      # 🧪 测试数据
│   ├── data-factory.ts            # 数据工厂
│   ├── test-users.ts              # 测试用户
│   └── index.ts                   # Fixtures
│
├── scripts/                       # 🔧 脚本工具
│   ├── coverage-report.js         # CLI 报告
│   └── coverage-html-report.js    # HTML 报告
│
├── auth.spec.ts                   # 认证测试
├── nurse-*.spec.ts                # 护士相关 (4个)
├── doctor-*.spec.ts               # 医生相关 (3个)
├── pharmacist-*.spec.ts           # 药师相关 (3个)
├── cashier-*.spec.ts              # 收费员相关 (3个)
├── admin-*.spec.ts                # 管理员相关 (1个) ⭐ 新增
├── logout.spec.ts                 # 登出测试 ⭐ 新增
├── error-*.spec.ts                # 错误处理 (2个)
├── accessibility.spec.ts          # 可访问性
├── cross-role.spec.ts             # 跨角色
├── smoke.spec.ts                  # 冒烟测试
└── parallel-test-demo.spec.ts     # 并行测试示例
```

---

## 🧪 测试分类

### 按角色

| 角色 | 测试文件数 | 核心流程 |
|-----|-----------|---------|
| 护士 | 4 | 挂号、退号、患者查询、排队管理 |
| 医生 | 3 | 接诊、病历、处方 |
| 药师 | 3 | 发药、库存管理 |
| 收费员 | 3 | 收费、退费 |
| 管理员 | 1 | 用户管理 |

### 按类型

| 类型 | 测试文件 | 说明 |
|-----|---------|------|
| 工作流 | `*-workflow.spec.ts` | 完整业务流程 |
| 工作站 | `*-workstation*.spec.ts` | 页面功能测试 |
| 错误处理 | `error-*.spec.ts` | 异常场景 |
| 其他 | `auth.spec.ts` 等 | 通用功能 |

---

## 🔑 关键概念

### Page Object Model

```typescript
// 使用 Page Object 编写测试
const nursePage = new NurseWorkstationPage(page);
await nursePage.goto();
await nursePage.searchPatient('张三');
await nursePage.expectPatientsVisible();
```

### 数据工厂

```typescript
// 生成测试数据
const patient = PatientFactory.create();
const prescription = PrescriptionFactory.create();
const user = UserFactory.createNurse();
```

### Mock API

```typescript
// Mock 后端响应
await nursePage.setupPatientListMock([
  PatientFactory.create({ patientName: '张三' }),
]);
```

---

## 📊 覆盖率说明

```bash
# 查看覆盖率报告
npm run test:e2e:coverage
```

**覆盖率维度**:
- 页面覆盖率: 75% (15/20)
- 用户旅程覆盖率: 93% (14/15)
- P0 功能: 100%
- P1 功能: 100%

详情见 [04-COVERAGE.md](./04-COVERAGE.md)

---

## 🔧 开发指南

### 添加新测试

```typescript
// e2e/example.spec.ts
import { test, expect } from '@playwright/test';
import { LoginPage } from './pages/LoginPage';

test('描述测试场景', async ({ page }) => {
  const loginPage = new LoginPage(page);
  // 测试步骤...
});
```

### 最佳实践

1. **使用 Page Object**: 封装页面交互逻辑
2. **使用数据工厂**: 生成一致的测试数据
3. **使用 test.step()**: 组织测试步骤
4. **添加数据-testid**: 提高选择器稳定性
5. **Mock 外部依赖**: 确保测试独立性

---

## 🐛 故障排除

### 测试失败

```bash
# 查看详细错误
npx playwright test --reporter=line

# 打开 UI 模式调试
npx playwright test --ui

# 保留跟踪文件
npx playwright test --trace=on
```

### 常见问题

| 问题 | 解决方案 |
|-----|---------|
| 选择器失败 | 添加 data-testid 属性 |
| 超时错误 | 增加 timeout 或使用 waitFor |
| 不稳定测试 | 添加重试机制或固定等待 |

---

## 📚 下一步阅读

1. [实施计划](./02-IMPLEMENTATION-PLAN.md) - 了解开发过程
2. [完成报告](./03-COMPLETION-REPORT.md) - 查看最终成果
3. [覆盖率指南](./04-COVERAGE.md) - 运行覆盖率检查

---

**维护者**: Kimi Code CLI  
**更新日期**: 2026-02-04
