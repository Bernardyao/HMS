# E2E 测试

**项目**: HMS Frontend E2E 测试

## 📚 文档

E2E 测试文档已集中到 `docs/40-testing/e2e/` 目录：

| 文档 | 内容 |
|------|------|
| [00-INDEX](../../docs/40-testing/e2e/00-INDEX.md) | 文档索引和导航 |
| [01-QUICKSTART](../../docs/40-testing/e2e/01-QUICKSTART.md) | 快速开始指南 |
| [03-COMPLETION-REPORT](../../docs/40-testing/e2e/03-COMPLETION-REPORT.md) | 完成报告 |
| [04-COVERAGE](../../docs/40-testing/e2e/04-COVERAGE.md) | 覆盖率说明 |
| [05-ENTERPRISE-STANDARD](../../docs/40-testing/e2e/05-ENTERPRISE-STANDARD.md) | 企业标准 |

## 🚀 快速命令

```bash
# 运行所有测试
npm run test:e2e

# 查看覆盖率
npm run test:e2e:coverage

# 运行特定测试
npx playwright test e2e/auth.spec.ts
```

## 📂 项目结构

```
e2e/
├── pages/             # Page Objects
├── fixtures/          # 测试数据
├── scripts/           # 脚本工具
└── *.spec.ts         # 测试文件
```

---

**更新日期**: 2026-03-03
