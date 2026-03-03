# HMS 后端 AI 编程规则

## 项目概述
- 医院信息管理系统 (HIS) 后端服务
- Spring Boot 3 + Java 17 + PostgreSQL + Flyway
- 统一 Result<T> 响应封装、审计日志与敏感数据脱敏

## 每次会话开始
按顺序阅读并对齐上下文：
1. progress.txt
2. IMPLEMENTATION_PLAN.md
3. SECURITY.md
4. BACKEND_API_INVENTORY.md
5. TECH_STACK.md
6. ARCHITECTURE.md
7. DB_MIGRATIONS.md
8. TESTING.md
9. OBSERVABILITY.md
10. DEPLOYMENT.md
11. DOCS.md
12. CLAUDE.md（本文件）

## 技术栈（锁定）
详见 TECH_STACK.md；在未更新 TECH_STACK.md 前，不引入新框架/ORM/安全组件/数据库中间件。

## 架构规则
### 分层职责（严格）
- controller：只做参数接收/校验/鉴权声明/组装返回，不写业务规则
- service：承载业务规则、状态机、事务边界
- repository：只做数据访问，避免把业务逻辑塞进查询
- entity：JPA 实体，仅做持久化映射
- dto：入参/业务传输对象
- vo：出参视图对象（避免直接返回实体）
- common：通用工具、统一响应、脱敏、异常处理

### 包结构约束
- 新增代码优先落在现有包结构中：com.his.controller / service / repository / entity / dto / vo / common / config
- 不在 controller 直接调用 repository
- 不把 entity 暴露给 controller 响应

## API 规范
- 所有 Controller 返回 Result<T>（或 Result<Void>）
- 错误信息：面向用户、可理解，避免输出内部实现细节
- DTO 必须配合 Jakarta Validation（必要时加 @Valid）
- 统一异常处理通过 GlobalExceptionHandler

## 认证与授权
- Spring Security + JWT，无 session（STATELESS）
- Token 提取顺序：Authorization Header 优先，其次 Cookie（默认 hms_at）
- 刷新与登出：支持从 Body 或 Cookie（默认 hms_rt）读取 refreshToken，refresh 采用“旋转”策略
- tokenVersion：JWT 带 tv claim；请求时与 DB 对照，用于立即失效
详见 SECURITY.md

## 数据脱敏与审计
- 对外返回的敏感字段必须通过脱敏规则处理（SensitiveData / SensitiveType）
- 关键业务操作要有审计日志（@AuditLog 或对应切面）
详见 ARCHITECTURE.md 与 OBSERVABILITY.md

## 工作流程
1. 先查 BACKEND_API_INVENTORY.md 确认端点归属与权限表达式
2. 再查 SECURITY.md 确认鉴权与会话约束
3. 改动 DB 结构必须先写 Flyway 迁移（DB_MIGRATIONS.md）
4. 新增/修改接口后，更新或重新生成 BACKEND_API_INVENTORY.md
5. 完成阶段性工作后更新 progress.txt
