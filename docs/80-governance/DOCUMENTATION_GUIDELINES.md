# 文档目录结构与命名规范（前端/后端统一）

## 1. 范围与原则
- 适用范围：HMS-Frontend、HMS-backend 及其子目录文档
- 原则：以代码为准；文档冲突优先修正文档或标注“过期/开发中”
- 目标：入口清晰、命名可检索、路径可预测、变更不破链

## 2. 目录结构标准

### 2.1 根目录（权威入口）
根目录只放“必须持续维护、用于快速对齐上下文”的权威入口文档：
- DOCS.md（文档索引）
- CLAUDE.md（AI 编程规则与阅读顺序）
- progress.txt（进度与下一步行动）
- IMPLEMENTATION_PLAN.md（实施计划与 DoD）
- TECH_STACK.md（技术栈锁定与依赖准入）
- SECURITY.md / ARCHITECTURE.md / TESTING.md / OBSERVABILITY.md / DEPLOYMENT.md（后端专题）
- PRD.md / APP_FLOW.md / FRONTEND_GUIDELINES.md（前端专题）
- BACKEND_API_INVENTORY.md（自动生成清单）

### 2.2 docs/（沉淀资料）
docs/ 用于长文档、阶段性报告、审查、历史方案、参考手册。
标准子目录：
- docs/README.md：仓库文档导航（只做索引）
- docs/plans/：方案/设计/实施细化（推荐日期前缀）
- docs/reports/：审查/测试/验收/复盘报告（推荐日期前缀）
- docs/reference/：参考手册（API/测试/运维补充）
- docs/archive/：明确过期/历史归档


## 3. 命名规范

### 3.1 根目录文件命名
- 根目录权威入口采用固定文件名（不强制 kebab-case），便于记忆与自动化引用。
- 除约定文件外，不新增其他根目录长文档；应放入 docs/ 并通过索引链接。

### 3.2 docs/ 子树命名
- 文件名：小写 + 连字符 kebab-case，例如 `integration-test-plan.md`。
- 需要排序的文档建议加日期前缀：`YYYY-MM-DD-topic.md`。
- 目录名：小写，优先单词或连字符，例如 `docs/reports/test-health/`。
- 特例：HMS-Frontend/e2e/docs 允许数字前缀（00-INDEX.md 等），作为测试子系统文档保留。

## 4. 文档元信息模板（推荐）
docs/ 下的文档建议在开头加入统一元信息区（不强制）：
```
Status: active | draft | archived
Owner: @team-or-person
Last updated: YYYY-MM-DD
Scope: frontend | backend | both
```

## 5. 迁移与兼容（必须）
- 任何文件移动/改名，都必须在旧路径保留 stub 文件，防止历史链接失效。
stub 内容要求：
1) 明确说明“已迁移”
2) 提供新路径链接
3) 不再重复原文档正文

示例：
```
# 已迁移
本文档已迁移至：../docs/reports/2025-01-29-code-review-report.md
```
