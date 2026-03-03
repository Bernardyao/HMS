# E2E 功能覆盖率口径（页面 + 旅程）

**项目**: HMS-Frontend  
**最后更新**: 2026-02-13

本文件只定义“覆盖率口径、产物位置、门禁方式”。覆盖率的具体数字以运行产物为准（避免手填漂移）。

---

## 现行口径

- **页面覆盖（Pages）**：一组可审计的路由清单（manifest），测试在运行时声明自己覆盖了哪些页面
- **旅程覆盖（Journeys）**：一组关键业务旅程清单（manifest），测试在运行时声明自己覆盖了哪些旅程
- **汇总方式**：全局 teardown 统一汇总输出（文本 + JSON），用于 CI 门禁

产物（运行后生成/更新）：
- `docs/reports/test-health/e2e-functional-coverage.txt`
- `docs/reports/test-health/e2e-functional-coverage.json`

---

## 本地运行

```bash
# 运行 E2E（产出 playwright 报告与 coverage 产物）
npm run test:e2e

# 输出覆盖率汇总（可读报告）
npm run test:e2e:coverage

# 覆盖率门禁（默认阈值 90，可用 E2E_COVERAGE_THRESHOLD 覆盖）
npm run test:e2e:functional-coverage:check

# 生成 E2E HTML 报告（本地查看）
npm run test:e2e:report
```

---

## 读数方式

- 覆盖率摘要：查看 `e2e-functional-coverage.txt` 的 `pagesCovered=...` 与 `journeysCovered=...`
- 覆盖明细：查看 `e2e-functional-coverage.json`（含每个页面/旅程是否被覆盖，以及由哪些 spec 贡献）

---

## 维护规则

当新增页面/新增关键旅程时：

1. 先更新覆盖率 manifest（由 `e2e` 的覆盖率脚本维护）
2. 在对应 spec 中声明覆盖项（避免“加了测试但覆盖率不增长”）
3. 在 CI 中跑 `test:e2e:functional-coverage:check`，确保门禁口径一致

如果你看到“文档写的总页面数/总旅程数”和产物不一致，以产物为准，并更新本文件的口径说明，而不是手改数字。
