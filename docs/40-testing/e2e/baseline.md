# HMS-Frontend E2E 基线报告

生成时间：2026-02-11

## 现状摘要（来自现有测试健康度快照 + 静态审计）

- Playwright（chromium）：total=166 expected=62 unexpected=104 flaky=0 skipped=0 duration=12.97min  
  数据来源：[playwright.json](file:///Users/ping/Project/HMS-Frontend/docs/reports/test-health/playwright.json#L11379-L11386)
- 硬等待：`waitForTimeout(...)` 共 74 处（分布于 14 个文件）  
  数据来源：对 `HMS-Frontend/e2e/**` 的静态检索（`waitForTimeout(`）。
- 最严重硬等待：30s（排队列表自动刷新用例）  
  位置：[nurse-queue-management.spec.ts](file:///Users/ping/Project/HMS-Frontend/e2e/nurse-queue-management.spec.ts#L163-L174)

## 主要问题归因

- 全量回归不可用：大量用例直接失败或超时（unexpected=104），无法接入 CI 门禁。
- 执行效率低：硬等待（1s/3s/30s）叠加导致用例耗时被动拉长。
- Mock/fixtures 未统一：不少 spec 在 `beforeEach` 自行 `page.route()`，与既有统一 fixtures 机制并行，导致维护成本和漂移风险上升。
- 覆盖率口径不可审计：覆盖率脚本依赖手填 `tested: true/false`，与文档/实际测试状态存在不一致，无法用于 90% 目标与 CI gate。

## 基线结论

当前 E2E 套件处于“部分可跑、不可回归门禁”的状态：虽然具备 Playwright 基础设施与报告产出，但需要先把「用例通过率」恢复到可用水平，再进行并行化、智能等待与覆盖率门禁。
