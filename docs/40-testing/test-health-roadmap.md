# 测试健康度报告与季度 OKR（HMS 全栈）

## 快速入口

- 前端健康度快照：[frontend-test-health.md](../HMS-Frontend/docs/reports/test-health/frontend-test-health.md)
- 后端健康度快照：[backend-test-health.md](../HMS-backend/docs/reports/test-health/backend-test-health.md)
- CI 报告归档：GitHub Actions 的 artifacts（`frontend-reports` / `backend-reports`）

## 当前健康度摘要（快照）

- 前端
  - Vitest：95/95 通过，0.87s
  - Playwright：166 总数，失败 104，耗时 778s（需优先治理）
- 后端
  - JUnit：626/626 通过
  - JaCoCo：line≈72% branch≈61%（已达当前门禁，但仍有提升空间）

## 主要风险与瓶颈

- E2E 大面积失败会掩盖回归：需要先把“稳定可用的基线”建立起来（Chromium 100% 通过）
- 慢用例集中在 Controller 端到端链路：需要按 TopN 做拆分、mock 外部依赖与数据准备优化
- Postgres 相关测试需要明确“何时跑、在哪里跑”：默认 `test` 只跑 H2，`integrationTest` 在 CI/具备 Postgres 环境时跑

## 2026Q1 OKR（建议）

### O1：建立可持续的前端 E2E 基线

- KR1：Chromium 项目 E2E 通过率 100%，失败用例数从 104 → 0
- KR2：E2E 总耗时从 ~13min 降到 ≤ 8min（并行 + 去冗余 + 只跑关键路径）
- KR3：慢用例 Top20 中单用例耗时上限从 ~31s 降到 ≤ 15s

### O2：提升后端质量门禁的“有效性”

- KR1：关键业务包（service/util/common）line 覆盖率提升到 ≥ 80%，branch ≥ 65%
- KR2：postgres 标签测试在 CI 中稳定运行（失败率 < 1%）
- KR3：每周一次变异测试（PIT/Stryker）对关键包跑增量，mutation score ≥ 95%

### O3：报告可追踪与可对比

- KR1：每次 PR 自动归档测试报告（JUnit/Vitest/Playwright/覆盖率/依赖图）
- KR2：每周生成一份“健康度周报”快照文件，保留最近 12 周用于趋势对比
