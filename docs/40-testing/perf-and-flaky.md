# HMS 前端测试性能与稳定性（Perf & Flaky）

## 快速定位慢用例（>2s）

- Vitest：使用 JSON 报告统计单文件/用例耗时（建议配合 `tools/test-health/collect.cjs`）
- Playwright：使用 JSON 报告中的 `stats` 与单用例 `results.duration`，输出 slow tests TopN

## 并行与资源竞争

- Vitest：默认并行；要求用例不依赖共享全局状态（时间/随机数/mock/单例缓存）
- Playwright：并行执行时页面/上下文必须隔离；避免共享账号导致数据竞争

## Flaky 判定与治理

- Flaky 定义：同一 commit、同一环境下，失败重跑后通过
- 原则：单元测试不允许重试（失败即修复）；E2E 允许有限重试，但必须输出 flaky 清单并逐步清零

## 火焰图采集建议

- Vitest：对最慢的 test file 使用 Node CPU profiler（`node --cpu-prof`）包裹运行，生成 `*.cpuprofile`
- Playwright：对慢 spec 单独运行并开启 trace（`--trace on`），配合浏览器性能面板定位瓶颈
