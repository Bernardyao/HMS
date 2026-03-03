# HMS 测试架构深度审查与重构规划（前端 + 后端） Implementation Plan

> 我正在使用 writing-plans 技能来创建实施计划。

**Goal:** 产出可量化的《HMS测试架构健康度报告》与可落地的重构路线图，并把“统计、静态分析、变异测试、并行与火焰图”固化进 CI 质量门禁。

**Architecture:** 先“定义测试分类与指标口径”→“自动化采集（本地/CI）”→“把问题变成可执行的重构任务”→“逐步提高覆盖率与变异测试有效性，同时把 flaky 降为 0”。

**Tech Stack:**
- 前端：Next.js + Vitest + React Testing Library + Playwright
- 后端：Spring Boot + JUnit5 + Spring Boot Test + MockMvc + JaCoCo + ArchUnit +（计划引入）PIT

---

## 当前现状快照（基于仓库静态梳理）

- **前端测试金字塔（现状偏“上宽下窄”）**
  - 单元/组件（Vitest）：`src` 下 `*.test.ts` **11 个文件**（见 [HMS-Frontend/src](file:///Users/ping/Project/HMS-Frontend/src) 的匹配结果），主要是 API/adapter 层测试；配置见 [vitest.config.ts](file:///Users/ping/Project/HMS-Frontend/vitest.config.ts)。
  - E2E（Playwright）：`e2e` 下 `*.spec.ts` **23 个文件**（见 [HMS-Frontend/e2e](file:///Users/ping/Project/HMS-Frontend/e2e)）。
  - 关键发现：E2E fixtures 使用 `page.route` 大量**拦截并模拟后端 API**（见 [fixtures/index.ts](file:///Users/ping/Project/HMS-Frontend/e2e/fixtures/index.ts#L21-L107)），因此更接近“UI 合同/流程测试（mocked E2E）”，而不是“全链路端到端（real backend）”。
  - 覆盖率：Vitest 已安装 `@vitest/coverage-v8`（见 [package.json](file:///Users/ping/Project/HMS-Frontend/package.json#L53-L74)），但 `vitest.config.ts` 未配置覆盖率输出；E2E 有“功能覆盖率（页面/旅程）”脚本与报告（见 [04-COVERAGE.md](file:///Users/ping/Project/HMS-Frontend/e2e/docs/04-COVERAGE.md)）。
  - 文档一致性问题：`docs/test-summary.md` 声称 E2E 18 specs、单测 95 tests（见 [test-summary.md](file:///Users/ping/Project/HMS-Frontend/docs/test-summary.md)），与当前 `e2e` 目录 23 specs 不一致，需要“以自动化统计为准”。

- **后端测试金字塔（基础较完整，但环境一致性/可重复性存在风险）**
  - `src/test/java` 目前扫描到 **约 80 个 Java 测试/测试支撑文件**（见 [HMS-backend/src/test/java](file:///Users/ping/Project/HMS-backend/src/test/java) 的匹配清单）。
  - 覆盖率：JaCoCo 已在 Gradle 里配置报告与阈值门禁（bundle line>=0.75、branch>=0.60；见 [build.gradle](file:///Users/ping/Project/HMS-backend/build.gradle#L120-L250)）。
  - 架构/依赖：ArchUnit 已包含核心包循环依赖检查（见 [GeneralArchitectureTest](file:///Users/ping/Project/HMS-backend/src/test/java/com/his/arch/GeneralArchitectureTest.java#L202-L213)）。
  - 测试环境：`application-test.yml` / `application-integration-test.yml` 连接本机 PostgreSQL 且 Flyway 禁用（见 [application-test.yml](file:///Users/ping/Project/HMS-backend/src/test/resources/application-test.yml#L38-L41)、[application-integration-test.yml](file:///Users/ping/Project/HMS-backend/src/test/resources/application-integration-test.yml#L35-L38)）。这会造成：
    - CI 无法“自给自足”复现（依赖开发者本机 DB）
    - 与生产迁移脚本存在漂移风险（Flyway 关闭）
  - CI：未发现可跟踪的 CI 配置文件；且后端 `.gitignore` 直接忽略 `.github/*`（见 [HMS-backend/.gitignore](file:///Users/ping/Project/HMS-backend/.gitignore#L62-L63)），这会阻断 GitHub Actions 落地。

---

## 评分口径（健康度报告 100 分制）

- **测试金字塔与覆盖（25分）**：单元/集成/E2E 比例、关键业务覆盖、代码覆盖（前后端分别定义口径）。
- **测试质量（25分）**：AAA/FIRST 符合度、断言粒度、负面路径占比（目标≥30%）、重复率与复杂度。
- **稳定性与性能（20分）**：flaky 率、重试次数、并行安全、慢用例（>2s）占比。
- **基础设施与可重复性（20分）**：环境即代码、与生产一致性、容器缓存、依赖可复现。
- **安全与合规（10分）**：敏感数据隔离、密钥管理、GDPR/等保3.0 关键控制点。

60 分以下判定“必须重构”。

---

## Task 1：建立“测试分类与指标口径”（统一字典）

**Files:**
- Create: `docs/test-architecture/metrics-spec.md`（定义指标与采集方式）
- Modify: 前后端各自 `README`/测试文档（把口径写清楚，替换手工统计）

**Step 1: 定义测试分类规则**
- 前端：
  - `vitest`：Unit（纯函数/组件）与 Integration（跨模块 + 真网络/真存储）用 `describe` 标签或文件路径约定区分。
  - `playwright`：拆成 `mocked-e2e` 与 `real-e2e` 两种 profile（后者必须连真实后端容器）。
- 后端：
  - `@Tag("unit") / @Tag("slice") / @Tag("integration")` 标准化；Gradle 分任务运行并产出独立报表。

**Step 2: 指标口径**
- 用例数：以测试框架生成的 JSON/JUnit XML 为准，不以文档手填为准。
- 覆盖率：
  - 前端：Vitest Istanbul(V8) 覆盖（lines/branches/functions/statements）
  - 后端：JaCoCo XML + 阈值门禁
- 耗时：
  - 前端：Vitest JSON reporter + Playwright `--reporter json`（提取 slow tests）
  - 后端：JUnit XML duration + Gradle test report

---

## Task 2：自动化统计与“测试依赖图谱”产出

**Files:**
- Create: `tools/test-health/`（前后端共用的统计脚本/解析器）
- Create: `docs/reports/test-health/`（报告输出目录）

**Step 1: 前端依赖图谱**
- 引入 `madge` 或 `dependency-cruiser`（择一）生成 `src` 与 `e2e` 的依赖图；输出 cycle 清单。

**Step 2: 后端依赖图谱**
- 复用 ArchUnit 已有 cycle 规则，并补充“测试代码对生产代码的反向依赖/跨层依赖”检查。

**Step 3: 冗余与遗漏识别**
- 冗余：同一路由/同一 service 方法被多个同层测试重复验证 → 合并为“参数化测试/契约测试”。
- 漏洞：按业务清单（挂号/就诊/处方/收费/退费/发药/权限/审计）生成 coverage matrix。

---

## Task 3：代码级静态分析落地（SonarQube/CodeClimate + 规则门禁）

**Files:**
- Create: `sonar-project.properties`（或后端使用 Gradle sonar 插件）
- Create/Modify: `config/quality/` 规则文件（前后端分别）

**Step 1: SonarQube 扫描范围**
- 覆盖 `src/test`、`e2e`、`src/test/java`：重复率、复杂度、坏味道、潜在缺陷。

**Step 2: AAA/FIRST 自动化检查**
- 前端：ESLint + 自定义规则（例如：每个 `it` 必须包含至少一个断言；避免 shared mutable state；禁止 sleep；限制单测单用例上限耗时）。
- 后端：Checkstyle/PMD 规则扩展到 test；补充：
  - 禁止在 test 内 `System.err/out`（当前 [DatabaseCleaner](file:///Users/ping/Project/HMS-backend/src/test/java/com/his/testutils/DatabaseCleaner.java#L92-L105) 会打印 Warning，建议改为可控 logger 或 fail-fast 策略）
  - 统一 Given/When/Then 分段与命名

**Step 3: 负面路径占比≥30% 的验证方式**
- 以“失败断言占比”近似：
  - 前端：`rejects/toThrow`、HTTP 4xx/5xx mock、错误 UI 分支断言
  - 后端：`status().is4xx/5xx`、`assertThrows`、业务异常码
- 在报告中给出模块分布与缺口列表。

---

## Task 4：动态运行时评估（mutation / 并行 / flaky / flamegraph）

**Files:**
- Modify: 前后端测试脚本与 CI（见 Task 6）
- Create: `docs/test-architecture/perf-and-flaky.md`

**Step 1: Mutation Testing**
- 前端：引入 Stryker（TypeScript + Vitest runner），设门禁：突变存活率 < 5%。
- 后端：引入 PIT（pitest-gradle-plugin），设门禁：mutation coverage ≥ 95% 或 survivals ≤ 5%。
- 采用“增量策略”：先对 `service` 核心模块启用，逐步扩展。

**Step 2: 并行/并发测试与资源竞争**
- 前端：
  - Vitest 默认并行，新增“共享资源隔离”规则（时间/随机数/全局 mock）。
  - Playwright 保留并行，但把 `CI workers=1` 改为“按环境资源可配”，并引入“quarantine 流水线”处理历史 flaky。
- 后端：
  - 引入 JUnit5 并行配置（`junit.jupiter.execution.parallel.*`）并对共享 DB 的 integration tests 做串行隔离。

**Step 3: Flaky 采集与零 flaky 目标**
- CI 中对失败用例做“自动重跑 + 记录重跑差异”，输出 flaky 列表与趋势。
- 规则：单测不允许重试；E2E 可重试但必须登记并设清零期限。

**Step 4: 火焰图与慢用例治理（>2s）**
- 前端：Vitest JSON + Playwright slow test 报告先定位；必要时用 Node profiler 生成 flamegraph。
- 后端：对 `./gradlew test` 使用 JFR/async-profiler 对最慢 test class 采样；先解决“慢启动/慢 DB”。

---

## Task 5：测试基础设施审查与重构（IaC / Docker / Secrets / 合规）

**Files:**
- Modify: 后端 `docker-compose.yml`、测试 profile、测试 DB 初始化脚本
- Create: `infra/test/`（可选：独立的 test compose 或 Testcontainers 配置）
- Modify: `.gitignore`（允许 CI 文件被版本控制）

**Step 1: 测试环境与生产一致性**
- 后端当前 test/integration profile 依赖本机 Postgres 且禁用 Flyway：改为“容器化 Postgres + 自动迁移”，确保与生产 schema 一致。
- 推荐方案：
  - 方案A：Testcontainers（最稳，按测试类拉起 DB）
  - 方案B：docker-compose test stack（更适合 CI 缓存）

**Step 2: 容器镜像体积/启动速度/缓存命中率**
- 后端 Dockerfile 已做分层与 Gradle cache mount（见 [Dockerfile](file:///Users/ping/Project/HMS-backend/Dockerfile#L12-L39)），但目前 build 阶段跳过测试：需要补一条“test image / test stage”专用于 CI。

**Step 3: 密钥与敏感数据隔离（GDPR/等保3.0）**
- 现状：
  - 后端 `.env` 存在 JWT secret（虽已被 `.gitignore` 忽略，见 [HMS-backend/.gitignore](file:///Users/ping/Project/HMS-backend/.gitignore#L45-L49)），但仍需建立“永不落盘/永不进仓库”的规范。
  - test yml 中存在明文用户名密码（见 [application-test.yml](file:///Users/ping/Project/HMS-backend/src/test/resources/application-test.yml#L11-L15)）。
- 落地措施：
  - 统一使用环境变量/CI secret 注入；提供 `.env.example` 仅含占位符。
  - CI 加 secret scanning（如 gitleaks）与依赖漏洞扫描门禁。

---

## Task 6：CI 流水线落地（把“评估”变成自动门禁）

**Files:**
- Create: `.github/workflows/ci.yml`（前后端分别或 monorepo 统一）
- Modify: 后端 `.gitignore` 取消忽略 `.github/*`（或白名单 `!.github/workflows/**`）

**Pipeline stages（建议）**
- Lint/Typecheck
- Unit tests + coverage（前后端）
- Integration tests（后端：Testcontainers/compose；前端：contract/integration）
- E2E mocked（快） + E2E real（慢，夜间或合并到主分支前）
- Static analysis（SonarQube）
- Mutation tests（可先 nightly，达标后再改为 PR 门禁）
- Flaky & slow test report 归档为 artifacts

---

## Task 7：输出交付物（健康度报告 + 重构路线图 + OKR）

**Files:**
- Create: `docs/reports/HMS测试架构健康度报告.md`
- Create: `docs/reports/HMS测试架构重构路线图.md`

**报告内容（自动生成 + 人工解读）**
- 现状统计（数量/覆盖/耗时/slow tests topN）
- 依赖图谱与 cycle 清单
- 测试数据策略评估（mock/fixture/test double）与一致性评分
- AAA/FIRST、断言粒度、负面路径占比（>=30%）
- 变异测试结果（survival<5%）
- flaky 率与治理清单
- 安全/合规风险与整改建议

**路线图（优先级/资源/里程碑/验收）**
- P0（1-2周）：CI 可运行 + 指标自动采集 + 修复 .gitignore 阻断点
- P1（2-4周）：测试分类与拆分、数据工厂统一、slow/flaky 治理
- P2（4-8周）：mutation testing 门禁、real-e2e 全链路、报告自动化

**季度 OKR（建议与验收指标）**
- 单元覆盖率 ≥85%（前端 code coverage + 后端 JaCoCo）
- 集成测试平均耗时 <5 分钟（CI 中独立 stage 统计）
- 端到端失败率 <2%（按 commit window 统计）
- flaky test = 0（允许 E2E 重试但必须 0 flaky）

---

## 执行验证清单（计划实施时逐项产出）

- 前端：
  - `vitest --coverage` 产出 `coverage/` 与 JSON 指标
  - Playwright 产出 JSON/HTML 报告 + slow test 清单
  - 依赖图/循环依赖报告
- 后端：
  - `jacocoTestReport` XML + `jacocoTestCoverageVerification` 门禁
  - PIT 报告（mutation survival <5%）
  - integration tests 通过容器环境可复现
- CI：每次 PR 自动生成报告并作为 artifact 归档

---

## 两个需要立即修复的阻断点（执行阶段第 0 天）

1. 后端 `.gitignore` 忽略 `.github/*`，需要解除，否则无法把 CI workflow 纳入版本控制（见 [HMS-backend/.gitignore](file:///Users/ping/Project/HMS-backend/.gitignore#L62-L63)）。
2. 后端测试 profile 依赖本机 PostgreSQL 且禁用 Flyway，导致 CI 不可重复；需改为 Testcontainers/compose + 自动迁移（见 [application-integration-test.yml](file:///Users/ping/Project/HMS-backend/src/test/resources/application-integration-test.yml#L35-L38)）。
