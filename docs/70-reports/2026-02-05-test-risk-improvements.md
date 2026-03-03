# Test Risk Improvements Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Reduce test/CI false confidence by enforcing postgres tagging and adding a blocking frontend smoke E2E gate, while keeping health reports.

**Architecture:** Add a JUnit policy test that scans test classes for misconfigured profiles/tags; update GitHub Actions to run Playwright smoke as a required step; clean generated build artifacts that may be mistaken for source.

**Tech Stack:** Java 17, JUnit 5, Spring Boot test utilities, GitHub Actions, Playwright.

---

### Task 1: Enforce postgres tagging policy

**Files:**
- Create: `/Users/ping/Project/HMS-backend/src/test/java/com/his/arch/PostgresTagPolicyTest.java`

**Step 1: Write the failing test**
- Scan `classpath*:com/his/**/*.class` (test output) and load classes safely.
- For each class annotated `@ActiveProfiles("integration-test")`, assert it has `@Tag("postgres")` (direct or inherited).

**Step 2: Run tests to verify it fails**
- Run: `./gradlew test --tests com.his.arch.PostgresTagPolicyTest`
- Expected: FAIL if any class uses `integration-test` without postgres tag.

**Step 3: Fix any offenders or adjust scan filters**
- Exclude abstract classes, inner classes, and non-test support classes if needed.

**Step 4: Run full backend tests**
- Run: `./gradlew test`
- Expected: PASS

---

### Task 2: Add blocking frontend smoke E2E gate in CI

**Files:**
- Modify: `/Users/ping/Project/.github/workflows/ci.yml`

**Step 1: Add smoke step**
- Run: `npx playwright test e2e/smoke.spec.ts --project=chromium`
- Ensure this step fails CI on failure.

**Step 2: Keep existing health report step**
- Continue running `npm run test:health` to generate artifacts, regardless of smoke status.

---

### Task 3: Remove misleading generated backend artifacts

**Files:**
- Delete: `/Users/ping/Project/HMS-backend/bin/`

**Step 1: Delete folder**
- Remove build output directory to avoid confusion with source migrations/resources.

**Step 2: Verify backend build**
- Run: `./gradlew test`
- Expected: PASS

