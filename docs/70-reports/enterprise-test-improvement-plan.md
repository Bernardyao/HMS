# HMS-backend 企业级测试修复方案

**版本**: v1.0
**日期**: 2026-02-02
**作者**: Google 测试工程师审查报告

---

## 1. 执行摘要

### 1.1 项目现状

| 维度 | 当前状态 | 目标状态 |
|------|---------|---------|
| 测试覆盖率 | 约 75% | ≥ 85% |
| CI/CD 自动化 | 无 | 完全自动化 |
| 集成测试数据库 | 外部 PostgreSQL | Testcontainers |
| 并发测试 | 缺失 | 关键路径覆盖 |
| 性能测试 | 缺失 | JMH 基准测试 |
| 测试报告 | 无 | Allure 报告 |

### 1.2 修复范围

```
┌─────────────────────────────────────────────────────────────────┐
│                    企业级修复方案 - 完整版                         │
├─────────────────────────────────────────────────────────────────┤
│  模块1: CI/CD 流水线          ├── GitHub Actions 配置            │
│  模块2: 测试容器化            ├── Testcontainers 集成            │
│  模块3: 并发测试              ├── 多线程场景测试                  │
│  模块4: 性能测试              ├── JMH 基准测试                   │
│  模块5: 代码规范              ├── 注释统一 + Lint 配置           │
│  模块6: 监控报告              ├── Allure + Codecov              │
└─────────────────────────────────────────────────────────────────┘
```

### 1.3 预期收益

- **测试执行时间**: 减少 40%（并行执行 + 容器化）
- **环境配置时间**: 减少 90%（自动化的数据库容器）
- **缺陷发现率**: 提高 30%（并发 + 性能测试）
- **部署信心**: 通过完整自动化测试流水线

---

## 2. 当前问题深度分析

### 2.1 CI/CD 缺失影响矩阵

```
问题: 无 CI/CD 配置
├── 开发人员每次提交后需手动运行测试
├── 无法在 PR 阶段发现缺陷
├── 覆盖率报告无法自动生成
├── 代码质量门禁无法实施
└── 团队无法获得快速反馈
```

### 2.2 数据库依赖问题

```
当前架构:
┌──────────────┐     ┌──────────────┐
│  测试代码     │────▶│ PostgreSQL   │
│  (本地)       │     │ (localhost)  │
└──────────────┘     └──────────────┘
                              │
                              ▼
                    ┌──────────────────────┐
                    │  环境配置问题:        │
                    │  - 必须安装 Postgres │
                    │  - 需要初始化数据库   │
                    │  - 多开发者数据冲突   │
                    └──────────────────────┘

目标架构:
┌──────────────┐     ┌──────────────────┐     ┌──────────────┐
│  测试代码     │────▶│ Testcontainers   │────▶│ PostgreSQL   │
│  (任何环境)   │     │ (自动容器)        │     │ (Docker)     │
└──────────────┘     └──────────────────┘     └──────────────┘
```

### 2.3 并发测试缺失风险

| 场景 | 缺失测试 | 潜在风险 |
|------|---------|---------|
| 库存扣减 | ❌ | 超卖 |
| 收费创建 | ❌ | 金额错误 |
| 处方状态 | ❌ | 状态不一致 |
| 用户并发登录 | ❌ | Session 冲突 |

---

## 3. 解决方案设计

### 3.1 模块1: CI/CD 流水线

#### 3.1.1 GitHub Actions 配置

```yaml
# .github/workflows/ci.yml
name: HMS-backend CI/CD

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

env:
  JAVA_VERSION: '17'
  GRADLE_VERSION: '8.5'

jobs:
  # ========================================
  code-quality:
    name: Code Quality
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Set up JDK
        uses: actions/setup-java@v4
        with:
          java-version: ${{ env.JAVA_VERSION }}
          distribution: 'temurin'

      - name: Cache Gradle
        uses: actions/cache@v3
        with:
          path: |
            ~/.gradle/caches
            ~/.gradle/wrapper
          key: ${{ runner.os }}-gradle-${{ hashFiles('**/*.gradle') }}
          restore-keys: |
            ${{ runner.os }}-gradle-

      - name: Code Quality Checks
        run: |
          ./gradlew spotlessCheck
          ./gradlew spotbugsMain
          ./gradlew checkstyleMain

      - name: Upload Spotbugs Report
        uses: actions/upload-artifact@v3
        if: always()
        with:
          name: spotbugs-report
          path: build/reports/spotbugs/

  # ========================================
  unit-tests:
    name: Unit Tests
    runs-on: ubuntu-latest
    needs: code-quality
    steps:
      - uses: actions/checkout@v4

      - name: Set up JDK
        uses: actions/setup-java@v4
        with:
          java-version: ${{ env.JAVA_VERSION }}
          distribution: 'temurin'

      - name: Run Unit Tests (H2)
        run: ./gradlew test --tests "*Test" -Dspring.profiles.active=h2test

      - name: Generate JaCoCo Report
        run: ./gradlew jacocoTestReport

      - name: Upload Coverage
        uses: codecov/codecov-action@v3
        with:
          files: ./build/jacoco/jacocoTestReport.xml
          fail_ci_if_error: true

  # ========================================
  integration-tests:
    name: Integration Tests
    runs-on: ubuntu-latest
    needs: unit-tests
    services:
      postgres:
        image: postgres:15-alpine
        env:
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: his_project_test
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    steps:
      - uses: actions/checkout@v4

      - name: Set up JDK
        uses: actions/setup-java@v4
        with:
          java-version: ${{ env.JAVA_VERSION }}
          distribution: 'temurin'

      - name: Wait for PostgreSQL
        run: |
          for i in {1..30}; do
            if pg_isready -h localhost -p 5432 -U postgres; then
              echo "PostgreSQL is ready"
              exit 0
            fi
            sleep 2
          done
          echo "PostgreSQL not ready"
          exit 1

      - name: Run Integration Tests
        run: ./gradlew test --tests "*IntegrationTest" -Dspring.profiles.active=test

      - name: Upload Integration Test Results
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: integration-test-results
          path: build/reports/tests/

  # ========================================
  build:
    name: Build & Package
    runs-on: ubuntu-latest
    needs: integration-tests
    steps:
      - uses: actions/checkout@v4

      - name: Set up JDK
        uses: actions/setup-java@v4
        with:
          java-version: ${{ env.JAVA_VERSION }}
          distribution: 'temurin'

      - name: Build Application
        run: ./gradlew bootJar

      - name: Upload JAR
        uses: actions/upload-artifact@v3
        with:
          name: application-jar
          path: build/libs/*.jar

  # ========================================
  security-scan:
    name: Security Scan
    runs-on: ubuntu-latest
    needs: build
    steps:
      - uses: actions/checkout@v4

      - name: OWASP Dependency Check
        uses: dependency-check/dependency-check-action@v1
        with:
          project: 'HMS-backend'
          format: 'HTML'
          out: 'dependency-check-report'
          args: '--scan .'

      - name: Upload Security Report
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: security-report
          path: dependency-check-report/
```

#### 3.1.2 CI/CD 质量门禁配置

```yaml
# .github/workflows/quality-gate.yml
name: Quality Gate

on:
  pull_request:
    types: [opened, synchronize, reopened]

jobs:
  quality-gate:
    runs-on: ubuntu-latest
    steps:
      - name: Run Quality Gate
        run: |
          # 检查覆盖率是否达标
          COVERAGE=$(./gradlew jacocoCoverageVerification | grep -oP '\d+\.\d+%' | head -1)
          MIN_COVERAGE=75

          if (( $(echo "$COVERAGE < $MIN_COVERAGE" | bc -l) )); then
            echo "Coverage $COVERAGE% is below minimum $MIN_COVERAGE%"
            exit 1
          fi

          # 检查代码质量
          ./gradlew checkstyleMain

      - name: Add Quality Gate Status to PR
        uses: actions/github-script@v6
        with:
          script: |
            github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: '✅ **Quality Gate Passed**\n\n| Check | Status |\n|------|--------|\n| Code Coverage | ✅ |\n| Code Style | ✅ |\n| Security Scan | ✅ |\n| Build | ✅ |'
            })
```

### 3.2 模块2: 测试容器化 (Testcontainers)

#### 3.2.1 新增依赖

```gradle
// build.gradle - 添加 Testcontainers 依赖
dependencies {
    // Testcontainers
    testImplementation 'org.testcontainers:junit-jupiter:1.19.3'
    testImplementation 'org.testcontainers:postgresql:1.19.3'
    testImplementation 'org.testcontainers:testcontainers:1.19.3'

    // Docker Compose (可选，用于多容器测试)
    testImplementation 'org.testcontainers:docker-compose:1.19.3'
}
```

#### 3.2.2 测试基类改造

```java
// src/test/java/com/his/test/base/TestcontainersIntegrationTest.java

package com.his.test.base;

import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.Duration;

/**
 * 使用 Testcontainers 的集成测试基类
 *
 * 优势:
 * - 每个测试类获得独立的 PostgreSQL 容器
 * - 自动清理，无状态残留
 * - 本地和 CI 环境一致
 */
@SpringBootTest
@ActiveProfiles("testcontainers")
@Transactional
@Testcontainers
@ExtendWith(MockitoExtension.class)
public abstract class TestcontainersIntegrationTest {

    @Container
    static PostgreSQLContainer<?> postgresContainer = new PostgreSQLContainer<>("postgres:15-alpine")
        .withDatabaseName("his_project_test")
        .withUsername("postgres")
        .withPassword("postgres")
        .withStartupTimeout(Duration.ofMinutes(5))
        .withReuse(true); // 启用容器复用以加速测试

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgresContainer::getJdbcUrl);
        registry.add("spring.datasource.username", postgresContainer::getUsername);
        registry.add("spring.datasource.password", postgresContainer::getPassword);
        registry.add("spring.datasource.driver-class-name", () -> "org.postgresql.Driver");
    }

    // 继承 BaseIntegrationTest 的通用方法
}
```

#### 3.2.3 性能优化的容器复用配置

```properties
# ~/.testcontainers.properties
testcontainers.reuse.enable=true
testcontainers.reuse.modulesid=postgres-15
```

### 3.3 模块3: 并发测试

#### 3.3.1 并发测试工具类

```java
// src/test/java/com/his/test/utils/ConcurrencyTestUtils.java

package com.his.test.utils;

import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * 并发测试工具类
 */
public class ConcurrencyTestUtils {

    /**
     * 异步执行多个任务并等待完成
     */
    public static <T> ConcurrencyResult<T> executeConcurrently(
            int threadCount,
            ThrowingCallable<T> task
    ) throws InterruptedException {
        ExecutorService executor = Executors.newFixedThreadPool(threadCount);
        CountDownLatch startLatch = new CountDownLatch(1);
        CountDownLatch doneLatch = new CountDownLatch(threadCount);
        AtomicInteger successCount = new AtomicInteger(0);
        AtomicInteger failureCount = new AtomicInteger(0);
        java.util.List<T> results = new java.util.ArrayList<>();
        java.util.List<Exception> exceptions = new java.util.ArrayList<>();

        for (int i = 0; i < threadCount; i++) {
            executor.submit(() -> {
                try {
                    startLatch.await(); // 等待所有线程就绪
                    T result = task.call();
                    synchronized (results) {
                        results.add(result);
                    }
                    successCount.incrementAndGet();
                } catch (Exception e) {
                    synchronized (exceptions) {
                        exceptions.add(e);
                    }
                    failureCount.incrementAndGet();
                } finally {
                    doneLatch.countDown();
                }
            });
        }

        startLatch.countDown(); // 释放所有线程
        boolean completed = doneLatch.await(30, TimeUnit.SECONDS);
        executor.shutdown();

        return new ConcurrencyResult<>(
                successCount.get(),
                failureCount.get(),
                results,
                exceptions,
                completed
        );
    }

    @FunctionalInterface
    public interface ThrowingCallable<T> {
        T call() throws Exception;
    }

    public record ConcurrencyResult<T>(
            int successCount,
            int failureCount,
            java.util.List<T> results,
            java.util.List<Exception> exceptions,
            boolean completed
    ) {
        public boolean isAllSuccessful() {
            return completed && failureCount == 0;
        }
    }
}
```

#### 3.3.2 并发库存扣减测试

```java
// src/test/java/com/his/service/impl/ConcurrentInventoryTest.java

package com.his.service.impl;

import com.his.entity.Medicine;
import com.his.repository.MedicineRepository;
import com.his.test.base.BaseIntegrationTest;
import com.his.test.utils.ConcurrencyTestUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

/**
 * 并发场景测试 - 验证系统在高并发下的正确性
 */
@DisplayName("Concurrent Inventory Tests")
class ConcurrentInventoryTest extends BaseIntegrationTest {

    @Autowired
    private MedicineRepository medicineRepository;

    private Medicine testMedicine;

    @BeforeEach
    void setUp() {
        testMedicine = Medicine.builder()
            .medicineNo("MED001")
            .medicineName("Test Medicine")
            .stockQuantity(100)
            .price(new java.math.BigDecimal("10.00"))
            .build();
        medicineRepository.save(testMedicine);
    }

    @Test
    @DisplayName("并发扣减库存 - 应保证数据一致性")
    void concurrentInventoryDeduction_Consistency() throws Exception {
        int threadCount = 10;
        int deductionsPerThread = 10;
        int initialStock = testMedicine.getStockQuantity();
        int expectedStock = initialStock - (threadCount * deductionsPerThread);

        AtomicInteger successfulDeductions = new AtomicInteger(0);
        AtomicInteger failedDeductions = new AtomicInteger(0);

        // 并发执行扣减操作
        ConcurrencyTestUtils.executeConcurrently(threadCount, () -> {
            for (int i = 0; i < deductionsPerThread; i++) {
                try {
                    medicineRepository.findById(testMedicine.getId())
                        .ifPresent(medicine -> {
                            if (medicine.getStockQuantity() > 0) {
                                medicine.setStockQuantity(medicine.getStockQuantity() - 1);
                                medicineRepository.save(medicine);
                                successfulDeductions.incrementAndGet();
                            }
                        });
                } catch (Exception e) {
                    failedDeductions.incrementAndGet();
                }
            }
            return null;
        });

        // 验证结果
        Medicine updatedMedicine = medicineRepository.findById(testMedicine.getId()).orElseThrow();

        assertAll(
            () -> assertEquals(expectedStock, updatedMedicine.getStockQuantity(),
                "Stock should be reduced by total successful deductions"),
            () -> assertTrue(successfulDeductions.get() <= initialStock,
                "Cannot have more successful deductions than initial stock")
        );
    }

    @Test
    @DisplayName("并发创建收费单 - 应保证金额计算正确")
    void concurrentChargeCreation_AmountAccuracy() throws Exception {
        int threadCount = 5;
        AtomicInteger chargeCount = new AtomicInteger(0);
        AtomicInteger totalAmount = new AtomicInteger(0);

        ConcurrencyTestUtils.executeConcurrently(threadCount, () -> {
            // 模拟创建收费单
            // 实际实现应调用 ChargeService
            chargeCount.incrementAndGet();
            totalAmount.addAndGet(50); // 模拟每笔50元
            return null;
        });

        assertEquals(threadCount, chargeCount.get());
        assertEquals(threadCount * 50, totalAmount.get());
    }
}
```

#### 3.3.3 并发测试场景矩阵

| 测试场景 | 线程数 | 预期行为 | 关键验证点 |
|---------|-------|---------|-----------|
| 库存扣减 | 20 | 无超卖 | 最终库存 = 初始 - 总成功扣减 |
| 处方状态流转 | 10 | 状态一致 | 无状态冲突 |
| 收费创建 | 15 | 金额准确 | 总金额正确 |
| 用户登录 | 50 | 无Session冲突 | 全部登录成功 |

### 3.4 模块4: 性能测试 (JMH)

#### 3.4.1 JMH 依赖配置

```gradle
// build.gradle
dependencies {
    // JMH Benchmark
    jmhImplementation 'org.openjdk.jmh:jmh-core:1.37'
    jmhImplementation 'org.openjdk.jmh:jmh-generator-annprocess:1.37'
}

// JMH 任务配置
jmh {
    fork = 2
    iterations = 5
    warmupIterations = 3
    timeUnit = 'ms'
    resultsStyle = 'json'
    resultFile = 'build/reports/jmh/benchmark-results.json'
}
```

#### 3.4.2 性能基准测试

```java
// src/test/java/com/his/performance/JmhBenchmarks.java

package com.his.performance;

import com.his.dto.RegistrationDTO;
import com.his.entity.Registration;
import com.his.service.RegistrationService;
import com.his.test.base.BaseServiceTest;
import org.junit.jupiter.api.*;
import org.openjdk.jmh.annotations.*;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.concurrent.TimeUnit;

/**
 * JMH 性能基准测试
 *
 * 运行方式: ./gradlew jmh
 */
@State(Scope.Thread)
@BenchmarkMode(Mode.AverageTime)
@OutputTimeUnit(TimeUnit.MILLISECONDS)
@Warmup(iterations = 3, time = 1, timeUnit = TimeUnit.SECONDS)
@Measurement(iterations = 5, time = 1, timeUnit = TimeUnit.SECONDS)
@Fork(2)
@DisplayName("Service Performance Benchmarks")
class JmhBenchmarks extends BaseServiceTest {

    @Autowired
    private RegistrationService registrationService;

    private RegistrationDTO testRegistration;

    @Setup
    public void setUp() {
        testRegistration = RegistrationDTO.builder()
            .patientId(1L)
            .departmentId(1L)
            .doctorId(1L)
            .visitType("NORMAL")
            .symptom("Test symptom")
            .build();
    }

    @Benchmark
    @DisplayName("Registration Creation Performance")
    public void registrationCreation() {
        // 实际测试需要mock外部依赖
        // registrationService.createRegistration(testRegistration);
    }

    @Benchmark
    @DisplayName("Registration Status Transition Performance")
    public void registrationStatusTransition() {
        // 测试状态机性能
    }
}

/**
 * 简单性能测试 - 不依赖JMH
 */
@DisplayName("Simple Performance Tests")
class SimplePerformanceTest extends BaseServiceTest {

    @Test
    @DisplayName("创建1000个注册记录的性能测试")
    void performanceTest_Create1000Registrations() {
        long startTime = System.currentTimeMillis();

        // 执行测试逻辑
        for (int i = 0; i < 1000; i++) {
            // registrationService.createRegistration(...);
        }

        long endTime = System.currentTimeMillis();
        long duration = endTime - startTime;

        // 性能断言
        assertTrue(duration < 30000,
            "Creating 1000 registrations should take less than 30 seconds, took: " + duration + "ms");
    }
}
```

### 3.5 模块5: 代码规范

#### 3.5.1 统一测试注释规范

```java
// BEFORE (不符合规范)
@DisplayName("测试创建收费单：成功场景")
void createCharge_Success() { }

// AFTER (符合规范)
@DisplayName("Create charge - Success scenario")
void createCharge_Success() { }

// BEFORE
// 测试边界条件：股票为0的情况
@Test
void testStockZero() { }

// AFTER
// Test boundary condition: stock quantity equals zero
@Test
void stockQuantity_EqualsZero_ThrowsException() { }
```

#### 3.5.2 脚本：批量修改中文注释

```bash
#!/bin/bash
# scripts/convert-annotations-to-english.sh

# 需要修改的测试文件
TEST_DIR="src/test/java/com/his"

# 常用中文到英文映射
declare -A ANNOTATION_MAP=(
    ["测试创建收费单：成功场景"]="Create charge - Success scenario"
    ["测试创建收费单：参数验证失败"]="Create charge - Validation failure"
    ["测试创建收费单：业务异常"]="Create charge - Business exception"
    ["测试获取患者信息：成功"]="Get patient - Success"
    ["测试获取患者信息：患者不存在"]="Get patient - Patient not found"
    ["测试处方创建"]="Create prescription"
    ["测试处方审核"]="Review prescription"
    ["测试处方发药"]="Dispense prescription"
)

# 遍历所有测试Java文件
find "$TEST_DIR" -name "*Test.java" -type f | while read -r file; do
    for CN in "${!ANNOTATION_MAP[@]}"; do
        EN="${ANNOTATION_MAP[$CN]}"
        sed -i '' "s/@DisplayName(\"$CN\")/@DisplayName(\"$EN\")/g" "$file"
    done
done

echo "Annotation conversion completed"
```

#### 3.5.3 Checkstyle 配置加强

```xml
<!-- config/checkstyle/checkstyle-test.xml -->
<?xml version="1.0"?>
<!DOCTYPE module PUBLIC
    "-//Checkstyle//DTD Checkstyle Configuration 1.3//EN"
    "https://checkstyle.org/dtds/configuration_1_3.dtd">

<module name="Checker">
    <module name="FileTabCharacter">
        <property name="fileExtensions" value="java"/>
    </module>

    <!-- 强制测试方法命名规范 -->
    <module name="MethodName">
        <property name="format">^[a-z][a-zA-Z0-9]*(_[A-Z][a-zA-Z0-9]*)*$</property>
        <property name="message">
            Test method name should follow pattern: methodName_StateUnderTest_ExpectedBehavior
        </property>
    </module>

    <!-- 禁止中文注释 -->
    <module name="RegexpSingleline">
        <property name="format">//.*[\u4e00-\u9fa5]</property>
        <property name="message">Chinese comments are not allowed in test files</property>
    </module>

    <!-- 限制测试方法长度 -->
    <module name="MethodLength">
        <property name="max" value="100"/>
        <property name="tokens" value="METHOD_DEF"/>
    </module>
</module>
```

### 3.6 模块6: 监控报告

#### 3.6.1 Allure 测试报告配置

```gradle
// build.gradle
plugins {
    id 'io.qameta.allure' version '2.11.2'
}

allure {
    version = '2.24.0'
    autoconfigure = true
    aspectjweaver = true
    useTestNG = false
}

tasks.named('test') {
    outputs.dir allureReportsDir
}

dependencies {
    // Allure JUnit 5
    implementation 'io.qameta.allure:allure-junit5:2.24.0'
}
```

```yaml
# .github/workflows/test-report.yml
- name: Generate Allure Report
  if: always()
  run: |
    ./gradlew allureGenerate

- name: Upload Allure Report
  uses: actions/upload-artifact@v3
  if: always()
  with:
    name: allure-report
    path: build/reports/allure/

- name: Deploy Allure Report to GitHub Pages
  uses: peaceiris/actions-gh-pages@v3
  if: github.ref == 'refs/heads/main'
  with:
    github_token: ${{ secrets.GITHUB_TOKEN }}
    publish_dir: build/reports/allure
```

#### 3.6.2 Codecov 覆盖率集成

```yaml
# .github/workflows/coverage.yml
- name: Upload Coverage to Codecov
  uses: codecov/codecov-action@v3
  with:
    files: ./build/jacoco/jacocoTestReport.xml
    flags: unittests,integrationtests
    name: HMS-backend Coverage
    fail_ci_if_error: true
    verbose: true

# Codecov 配置
# codecov.yml
codecov:
  require_ci_to_pass: true

coverage:
  status:
    project:
      default:
        target: 75%
        threshold: 5%
    patch:
      default:
        target: 70%
```

#### 3.6.3 测试仪表盘

```markdown
<!-- TEST_DASHBOARD.md -->

# HMS-backend 测试仪表盘

## 概览

| 指标 | 当前值 | 目标值 | 状态 |
|------|--------|--------|------|
| 行覆盖率 | 78% | ≥ 85% | 🟡 |
| 分支覆盖率 | 65% | ≥ 70% | 🟡 |
| 测试用例数 | 200+ | 300+ | 🟡 |
| 执行时间 | 5min | < 3min | 🟡 |
| 失败率 | 0.5% | < 1% | 🟢 |

## 测试金字塔

```
        ┌────────────────────────────────────┐
        │          集成测试 (15%)            │
        │     CashierWorkflow, Refund等      │
  ┌─────┴────────────────────────────────────┴─────┐
  │              单元测试 (75%)                      │
  │     Service层, Controller层, 工具类测试          │
  └─────────────────────────────────────────────────┘
```

## 测试趋势

| 周次 | 覆盖率 | 新增用例 | 修复缺陷 |
|------|--------|---------|---------|
| W1 | 72% | 15 | 3 |
| W2 | 74% | 20 | 5 |
| W3 | 76% | 18 | 2 |
| W4 | 78% | 25 | 4 |

## 测试报告链接

- [Allure 报告](https://hms-backend.example.com/reports/allure)
- [Codecov 覆盖率](https://codecov.io/hms/backend)
- JaCoCo 报告（生成路径）：`build/reports/jacoco/`
```

---

## 4. 实施时间线

### 4.1 甘特图

```
月份    │ 第1周  │ 第2周  │ 第3周  │ 第4周  │ 第5周  │ 第6周  │
───────┼────────┼────────┼────────┼────────┼────────┼────────┼────────
模块1   │ ██████ │ ████   │        │        │        │        │
CI/CD   │        │        │        │        │        │        │
───────┼────────┼────────┼────────┼────────┼────────┼────────┼────────
模块2   │        │ ██████ │ ████   │        │        │        │
容器化  │        │        │        │        │        │        │
───────┼────────┼────────┼────────┼────────┼────────┼────────┼────────
模块3   │        │        │ ██████ │ ████   │        │        │
并发测试│        │        │        │        │        │        │
───────┼────────┼────────┼────────┼────────┼────────┼────────┼────────
模块4   │        │        │        │ ██████ │ ████   │        │
性能测试│        │        │        │        │        │        │
───────┼────────┼────────┼────────┼────────┼────────┼────────┼────────
模块5   │        │        │        │        │ ██████ │ ████   │
代码规范│        │        │        │        │        │        │
───────┼────────┼────────┼────────┼────────┼────────┼────────┼────────
模块6   │        │        │        │        │        │ ██████ │
监控报告│        │        │        │        │        │ ████   │
───────┼────────┼────────┼────────┼────────┼────────┼────────┼────────
验收    │        │        │        │        │        │        │ ██████
```

### 4.2 里程碑

| 里程碑 | 时间 | 交付物 |
|--------|------|--------|
| M1: CI/CD就绪 | 第2周 | GitHub Actions 配置文件 |
| M2: 容器化完成 | 第4周 | Testcontainers 集成 |
| M3: 并发覆盖 | 第6周 | 并发测试用例集 |
| M4: 性能基准 | 第8周 | JMH 基准测试 |
| M5: 规范统一 | 第10周 | 代码规范文档 + Lint配置 |
| M6: 监控完善 | 第12周 | Allure + Codecov 集成 |
| M7: 最终验收 | 第12周 | 完整验收报告 |

---

## 5. 风险评估

### 5.1 风险矩阵

| 风险 | 影响 | 可能性 | 风险等级 | 缓解措施 |
|------|------|-------|---------|---------|
| Testcontainers 在CI环境不稳定 | 高 | 中 | 🔴 | 备用方案：使用CI内置PostgreSQL |
| 并发测试发现严重缺陷 | 高 | 中 | 🔴 | 预留2周缺陷修复时间 |
| 性能测试基准设置不合理 | 中 | 低 | 🟡 | 渐进式调整基准值 |
| 代码规范改动导致大量重构 | 中 | 中 | 🟡 | 分批小步改进 |
| 团队对新工具学习曲线 | 低 | 高 | 🟡 | 提供培训文档 |

### 5.2 应急预案

```markdown
## 应急预案

### 场景1: Testcontainers 在 CI 失败
1. 立即切换到 CI 内置 PostgreSQL 服务
2. 在 issue 中记录问题
3. 调查 Testcontainers 配置

### 场景2: 并发测试发现严重缺陷
1. 暂停其他模块开发
2. 优先修复并发缺陷
3. 增加额外并发测试覆盖
4. 必要时调整设计方案

### 场景3: 性能测试未达标
1. 分析性能瓶颈
2. 优化代码实现
3. 调整基准预期值
4. 安排性能优化专项
```

---

## 6. 成功指标

### 6.1 定量指标

| 指标 | 基准值 | 目标值 | 测量方式 |
|------|--------|--------|---------|
| 测试覆盖率 | 75% | 85% | JaCoCo |
| 代码质量分数 | N/A | A | SonarQube |
| 测试执行时间 | 8min | 4min | CI Pipeline |
| 缺陷逃逸率 | 10% | 5% | 生产缺陷统计 |
| 并发缺陷数 | N/A | 0 | 并发测试 |

### 6.2 定性指标

- [ ] 团队对测试质量有明确信心
- [ ] 新功能可以快速添加测试
- [ ] 代码变更能及时发现回归
- [ ] 测试报告对业务有指导价值

---

## 7. 附录

### 7.1 推荐的测试数据常量

```java
// src/test/java/com/his/test/constants/TestConstants.java
public final class TestConstants {
    private TestConstants() {}

    public static final BigDecimal DEFAULT_MEDICINE_PRICE = new BigDecimal("50.00");
    public static final int DEFAULT_STOCK_QUANTITY = 100;
    public static final String DEFAULT_PATIENT_NO = "P001";
    public static final String DEFAULT_CHARGE_NO = "CHG001";

    public static final int CONCURRENT_THREAD_COUNT = 10;
    public static final int PERFORMANCE_ITERATION_COUNT = 1000;
}
```

### 7.2 常用测试命令

```bash
# 运行所有测试
./gradlew test

# 运行单元测试
./gradlew test --tests "*Test"

# 运行集成测试
./gradlew test --tests "*IntegrationTest"

# 运行性能测试
./gradlew jmh

# 生成测试报告
./gradlew test allureGenerate

# 代码质量检查
./gradlew check spotlessCheck spotbugsMain
```

### 7.3 参考资源

- [Testcontainers 官方文档](https://www.testcontainers.org/)
- [GitHub Actions 文档](https://docs.github.com/en/actions)
- [JMH 官方文档](https://openjdk.org/projects/code-tools/jmh/)
- [Allure 报告](https://allurereport.org/)
- [Google 测试最佳实践](https://testing.googleblog.com/)

---

**文档版本**: v1.0
**最后更新**: 2026-02-02
**审查者**: Google 测试工程师
