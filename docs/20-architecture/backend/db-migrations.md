# HMS 后端数据库迁移（Flyway）

## 1. 约束与原则
- 所有结构变更必须通过 Flyway 迁移脚本完成，禁止手工改生产库
- 迁移脚本不可修改已发布版本（只能新增版本）
- 迁移与代码需保持可回滚思路：字段新增优先可空/有默认值，避免一次性破坏性变更

## 2. 配置位置
- 迁移目录：classpath:db/migration
- 默认配置：src/main/resources/application-common.yml

关键配置项（common）：
- spring.flyway.enabled=true
- spring.flyway.locations=classpath:db/migration
- spring.flyway.validate-on-migrate=true
- spring.flyway.out-of-order=false

## 3. 现有迁移概览
迁移脚本位于 src/main/resources/db/migration：
- V1__Create_Base_Tables.sql：基础表结构
- V2__Add_Charge_Detail_Table.sql：收费明细表
- V3__Add_Unique_Constraints_For_Phased_Charging.sql：分阶段收费唯一约束
- V4__Add_Sequence_For_Unique_No_Generation.sql：唯一号生成序列
- V5__Create_Audit_Log_Table.sql：审计日志表
- V6__Add_Medicine_Query_Performance_Indexes.sql：药品查询性能索引
- V8__Add_Patient_Search_Indexes.sql：患者搜索索引
- V9__Create_Registration_Status_History.sql：挂号状态历史
- V10__Add_Must_Change_Password_To_SysUser.sql：强制改密标记
- V11__Create_Password_Reset_Token.sql：密码重置 token
- V12__Add_Refresh_Token_And_Token_Version.sql：refresh token 与 tokenVersion

## 4. 新增迁移的建议流程
1. 明确变更目的与影响面（回填策略、兼容窗口）
2. 编写迁移脚本并通过本地/测试环境启动验证
3. 对关键表增加索引需评估写入开销与查询收益
4. 与接口/业务变更同步补充测试覆盖

## 5. 生产环境注意事项
- 大表变更需评估锁表与执行时间
- 索引创建尽量使用数据库支持的低影响方式（按 PostgreSQL 最佳实践）
- 数据归档（审计日志）与保留期需与合规要求一致
