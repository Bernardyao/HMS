# HMS 后端测试与质量门禁

## 1. 测试分层
- 单元测试：Service/Utils/Converter 等（H2 或 Mock）
- 集成测试：Controller/Workstation 工作流（按测试配置与标签区分）
- 架构测试：ArchUnit（约束分层与依赖）

测试代码目录：src/test/java/com/his

## 2. 常用任务（Gradle）
在仓库根目录执行：
- ./gradlew test：默认单元/集成测试（排除 postgres tag）
- ./gradlew jacocoTestReport：生成覆盖率报告
- ./gradlew jacocoTestCoverageVerification：覆盖率门禁校验（CI 常用）

说明：
- test 任务默认排除 tag=postgres（见 build.gradle 配置）

## 3. 覆盖率门禁（JaCoCo）
build.gradle 定义的阈值：
- 行覆盖率（BUNDLE / LINE）：minimum 0.75
- 分支覆盖率（BUNDLE / BRANCH）：minimum 0.60

同时存在包级排除策略（config/dto/vo/entity/enums/exception/monitoring/scheduled 等），避免基础设施代码拉低业务覆盖率。

## 4. 质量工具链（CI 门禁）
- Checkstyle：编码规范
- PMD：代码坏味道扫描
- SpotBugs：潜在缺陷扫描
- DependencyCheck：依赖漏洞扫描
- Spotless：格式化与 import 顺序
- Pitest：变异测试（用于深度质量验证）

## 5. 测试环境配置
配置文件位于 src/test/resources：
- application-test.yml：默认测试
- application-integration-test.yml：集成测试
- application-h2test.yml + schema-h2test.sql：H2 兼容模式与初始化

脚本与辅助：
- scripts/setup-test-db.sh：测试数据库准备
- docker-compose.test.yml：测试环境编排
