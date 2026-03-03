# HMS 前端测试指标与分类口径（Metrics Spec）

## 测试类型定义

### Unit（单元/组件）
- 范围：纯函数、hooks、组件渲染、adapter（不出进程、不连真实后端）
- 允许：mock（vi.mock）、fake timer、fixture 数据
- 禁止：真实网络调用、真实数据库、依赖运行时环境（除 jsdom）

### Integration（集成）
- 范围：跨模块交互、真实 fetch/axios（可连本地后端或容器后端）、与存储/路由的协作
- 目标：验证“模块之间的契约与组合行为”

### E2E（端到端）
- Mocked E2E：Playwright 运行真实 UI，但通过 `page.route` 模拟后端 API
- Real E2E：Playwright 运行真实 UI，连接真实后端（容器/测试环境）并对真实 DB 做隔离

## 指标口径

### 用例数（Test Cases）
- Vitest：以 `vitest --reporter json` 或 junit/xml 报告为准，不以文档手填为准
- Playwright：以 `playwright test --reporter json` 报告为准

### 覆盖率（Coverage）
- Code Coverage：Vitest V8 Istanbul 覆盖率（lines/branches/functions/statements）
- Functional Coverage（E2E）：页面覆盖率、旅程覆盖率（以 `e2e/scripts/coverage-report.*` 输出为准）

### 执行耗时（Duration）
- 总耗时：从测试报告采集（json/junit）
- 慢用例：单用例耗时 > 2s，输出 TopN 与归因建议

### 稳定性（Stability）
- Flaky 定义：同一 commit 下，同一测试在相同环境出现“偶发失败后重跑通过”
- 统计：失败重跑次数、重跑通过率、flaky 用例清单与趋势

## 数据与隔离策略

### 单测（Vitest）
- 优先：测试边界处 mock（API client、时间、随机数）
- 统一：fixture 构造（builder/factory），避免在用例中重复堆砌对象字面量

### E2E（Playwright）
- Mocked E2E：通过 fixtures 统一拦截与数据工厂，禁止在 spec 内散落 route 逻辑
- Real E2E：通过测试账号/测试数据隔离与数据库清理保证可重复
