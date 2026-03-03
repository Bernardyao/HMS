# HMS Production Pre-Release Audit Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 在上线前对 HMS-backend 与配套前端完成可追踪、可复现、可闭环的全量质量审查与测试验证，尽可能提前暴露风险。

**Architecture:** 采用“检查清单 + 自动化执行 + 证据归档”三层流程：先定义门禁，再运行本地可执行检查（静态分析/测试/构建/依赖扫描），最后将不可本地验证项标记为阻塞并给出上线前补齐动作。后端以 Gradle 质量任务为核心，前端以 ESLint/TS/Vitest/Playwright/构建为核心。

**Tech Stack:** Java 17, Spring Boot 3.2, Gradle, Checkstyle, PMD, SpotBugs, OWASP Dependency Check, Node.js, Next.js, TypeScript, ESLint, Vitest, Playwright, npm audit

---

### Task 1: 审查基线与范围确认

**Files:**
- Create: `docs/plans/2026-03-03-pre-release-audit.md`
- Create: `FULL_RELEASE_AUDIT_REPORT.md`
- Modify: `FULL_TEST_REPORT.md`（仅当需要补充引用）

**Step 1: 识别仓库状态与可执行入口**
Run: 
- `git -C HMS-backend status --short`
- `cat HMS-backend/build.gradle`
- `cat HMS-Frontend/package.json`
Expected: 能识别后端与前端质量命令入口。

**Step 2: 定义审查清单模板**
Run:
- 生成统一检查项（代码审查/依赖配置/测试覆盖/部署验证/监控回滚/文档交付）
Expected: 每项都能落到 PASS/FAIL/BLOCKED。

**Step 3: 记录不可本地验证项规则**
Run:
- 标记需 CI、预发布环境或权限访问的项目
Expected: 报告中不会把“未执行”误写为“通过”。

### Task 2: 后端质量门禁执行

**Files:**
- Modify: `FULL_RELEASE_AUDIT_REPORT.md`

**Step 1: 执行后端静态分析与单元测试门禁**
Run:
- `cd HMS-backend && ./gradlew clean check --no-daemon`
Expected: checkstyle/pmd/spotbugs/jacoco/test 全部通过；若失败记录具体任务与错误。

**Step 2: 执行后端依赖漏洞扫描**
Run:
- `cd HMS-backend && ./gradlew dependencyCheckAnalyze --no-daemon`
Expected: 无 HIGH/CRITICAL（CVSS>=7）漏洞；若有则列出坐标与修复建议。

**Step 3: 尝试运行后端集成测试入口**
Run:
- `cd HMS-backend && RUN_INTEGRATION_TESTS=true ./gradlew integrationTest --no-daemon`
Expected: 若环境完整则执行并通过；否则标记 BLOCKED 并记录缺失依赖（DB/容器/凭据）。

### Task 3: 前端质量门禁执行

**Files:**
- Modify: `FULL_RELEASE_AUDIT_REPORT.md`

**Step 1: 执行前端静态检查**
Run:
- `cd HMS-Frontend && npm run lint`
- `cd HMS-Frontend && npm run type-check`
Expected: ESLint 和 TS 零错误。

**Step 2: 执行前端单元测试与覆盖率**
Run:
- `cd HMS-Frontend && npm run test -- --coverage`
Expected: 测试通过并生成覆盖率；对照 90% 目标给出结论。

**Step 3: 执行前端 E2E 冒烟与全量入口**
Run:
- `cd HMS-Frontend && npm run test:e2e:smoke`
- `cd HMS-Frontend && npm run test:e2e`
Expected: 关键用户路径通过；若依赖后端/环境导致失败，归类 BLOCKED/FAIL。

### Task 4: 构建、部署流程与运维准备验证

**Files:**
- Modify: `FULL_RELEASE_AUDIT_REPORT.md`

**Step 1: 模拟构建与打包**
Run:
- `cd HMS-backend && ./gradlew build -x test --no-daemon`
- `cd HMS-Frontend && npm run build`
Expected: 后端 Jar 与前端生产包可生成。

**Step 2: 配置与凭据安全检查**
Run:
- 检查 `.env.example` / `application-prod.yml` / 前端环境变量约定
Expected: 无测试凭据、无硬编码密钥、关键变量完整。

**Step 3: 监控/回滚/迁移脚本检查**
Run:
- 检查 Actuator/日志配置、Flyway migration、回滚文档是否存在
Expected: 有明确回滚流程与数据库回退策略；不足项进入阻塞清单。

### Task 5: 产出上线闭环报告

**Files:**
- Create: `FULL_RELEASE_AUDIT_REPORT.md`

**Step 1: 汇总所有命令证据与结果**
Run:
- 写入每项执行命令、结果、结论、风险等级
Expected: 可直接用于上线评审会。

**Step 2: 给出发布决策建议**
Run:
- 定义 `GO / CONDITIONAL GO / NO-GO`
Expected: 基于阻塞项数量与严重度给出客观结论。

**Step 3: 列出上线前必须完成动作**
Run:
- 给出责任人与优先级建议
Expected: 每个 BLOCKED/FAIL 都有下一步闭环动作。
