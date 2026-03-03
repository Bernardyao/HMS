# 企业级 E2E 标准（Playwright）

## 分层策略

- PR 阻断：Mocked Smoke（快、稳定、能定位）
- 定时回归：Mocked Regression（覆盖广、发现回归）
- 定时回归：Real E2E（对接后端与数据库，保障端到端联通）
- Quarantine：已知 flaky 隔离执行（不阻断主链路，但必须可追踪）

## 标签规范

- `@smoke`：PR 必跑核心用例（登录 + 各工作站核心可用 + 关键页面）
- `@regression`：常规回归用例集合（默认）
- `@journey`：跨页面业务旅程（黄金路径）
- `@real`：需要真实后端环境的用例（默认从 PR/Mocked 套件排除）
- `@quarantine`：已知不稳定用例（默认从主链路排除）

## 本地命令

```bash
# 仅做静态加载校验（CI 用于防止 import/配置破损）
npm run test:e2e:list

# PR/冒烟（默认排除 @quarantine 与 @real）
npm run test:e2e:smoke -- --project=chromium

# 回归（默认排除 @quarantine 与 @real）
npm run test:e2e:regression -- --project=chromium

# 黄金旅程（默认排除 @quarantine 与 @real）
npm run test:e2e:journey -- --project=chromium

# 单独执行隔离用例
npm run test:e2e:quarantine -- --project=chromium

# Real E2E（需要设置 E2E_MODE 与后端地址/账号）
E2E_MODE=real NEXT_PUBLIC_API_URL=http://localhost:8080 E2E_PASSWORD=admin123 \
  npm run test:e2e:real -- --project=chromium

# 功能覆盖率门禁（依赖上一次 E2E 运行生成的报告）
npm run test:e2e:functional-coverage:check
```

## Mock 契约校验

- Mock route fulfill 统一走 `fulfillApiJson`，默认要求响应满足 `{ code: number, data?: unknown, message?: string }`
- 可通过 `E2E_MOCK_CONTRACT=off` 关闭（仅用于排障，不建议在 CI 关闭）

## Real E2E（Nightly）说明

- Real E2E 运行时会禁用 fixtures 中的默认 mocks（通过 `E2E_MODE=real`）
- Nightly 工作流会：初始化数据库 → 注入最小测试账号 → 启动后端 → 运行 `@real` 用例

## Quarantine 机制

- 新增/发现 flaky：先加 `@quarantine`，保证主链路稳定
- Quarantine 用例必须：
  - 记录原因与 owner
  - 有明确的解除条件（修复后移除 tag）

## 验收标准

- PR：通过 `test:e2e:list` + `test:e2e:smoke` + 覆盖率门禁
- Nightly Real：后端可启动、健康检查通过、`@real` 用例可跑通
- 可观测：失败用例具备截图/trace/console 附件与汇总报告
