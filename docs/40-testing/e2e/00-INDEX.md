# E2E 测试文档索引

**项目**: HMS Frontend E2E 测试  
**最后更新**: 2026-02-11  
**状态**: 持续维护

---

## 📚 文档阅读指南

按数字顺序阅读，快速了解项目：

| 序号 | 文档 | 内容 | 阅读场景 |
|-----|------|------|---------|
| **01** | [QUICKSTART](./01-QUICKSTART.md) | 项目介绍、快速开始 | 第一次接触项目 |
| **02** | [IMPLEMENTATION-PLAN](./02-IMPLEMENTATION-PLAN.md) | 实施计划、任务清单 | 了解开发过程 |
| **03** | [COMPLETION-REPORT](./03-COMPLETION-REPORT.md) | 完成报告、交付成果 | 查看最终成果 |
| **04** | [COVERAGE](./04-COVERAGE.md) | 覆盖率说明、使用指南 | 运行覆盖率检查 |
| **05** | [ENTERPRISE-STANDARD](./05-ENTERPRISE-STANDARD.md) | 企业级分层、标签与CI规范 | 团队协作与治理 |

---

## 🚀 快速命令

```bash
# 运行所有测试（含回归与非功能项）
npm run test:e2e

# PR/冒烟（默认排除 @quarantine 与 @real）
npm run test:e2e:smoke -- --project=chromium

# Real E2E（需要真实后端）
E2E_MODE=real NEXT_PUBLIC_API_URL=http://localhost:8080 E2E_PASSWORD=admin123 \
  npm run test:e2e:real -- --project=chromium

# 功能覆盖率门禁
npm run test:e2e:functional-coverage:check
```

---

## 📂 项目结构

```
e2e/
├── docs/                    # 📚 文档目录
├── pages/                   # 📄 Page Objects
├── fixtures/                # 🧪 测试数据工厂
├── scripts/                 # 🔧 脚本工具
└── *.spec.ts               # 📝 测试文件
```

---

## 🔗 相关链接

- [Page Objects 目录](../pages/)
- [测试数据工厂](../fixtures/)
- [脚本工具](../scripts/)
- [测试文件列表](../)

---

**维护者**: Kimi Code CLI  
**更新频率**: 随项目进展更新
