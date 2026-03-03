# HMS 后端架构说明

## 1. 工程结构（package 职责）
代码根包：com.his

| 包 | 职责 |
|----|------|
| config | Spring 配置（Security、Knife4j、序列化、启动检查等） |
| controller | REST API 入口（参数/鉴权声明/返回组装） |
| service | 业务逻辑与事务边界（含状态机） |
| repository | 数据访问（JPA Repository） |
| entity | 数据库实体映射 |
| dto | 入参与业务传输对象 |
| vo | 对外返回视图对象 |
| common | Result、异常处理、JWT 工具、脱敏工具、上下文工具 |
| log | TraceId、API 日志、审计切面与工具 |
| monitoring | 指标、健康检查、告警聚合 |
| scheduled | 定时任务（例如审计日志清理） |
| security | 客户端 IP、登录风控等安全辅助 |

## 2. 请求链路
典型请求路径：
1. TraceIdFilter 生成/透传 traceId
2. JwtAuthenticationFilter 提取 token（Header/Cookie），建立 SecurityContext
3. Controller 做参数校验与权限声明（@PreAuthorize）
4. Service 执行业务规则与事务，访问 Repository
5. VO 转换（converter/VoConverter 或各模块适配）
6. GlobalExceptionHandler 统一异常转 Result

## 3. 关键横切能力
### 3.1 统一响应与错误处理
- 所有接口返回 Result<T>
- 异常统一由 GlobalExceptionHandler 收敛

### 3.2 认证与会话
- JWT + Cookie/Authorization 双通道
- refresh token 旋转 + tokenVersion 立即失效
详见 SECURITY.md

### 3.3 审计日志
- 通过注解与切面记录关键操作（业务/安全/系统事件）
- 默认保留 180 天，可配置

### 3.4 敏感数据脱敏
- 对外返回中对敏感字段执行脱敏（手机号/身份证/地址等）
- 通过序列化与上下文控制脱敏范围

## 4. 业务状态机（概念）
- 挂号状态机：RegStatusEnum 与 RegistrationStateMachine*
- 处方状态机：PrescriptionStatusEnum 与 PrescriptionStateMachine*
- 收费状态：ChargeStatusEnum 与退费/支付链路一致性

## 5. 配置分层
- application-common.yml：所有环境共享的默认值（含 Cookie、JWT TTL、监控、审计）
- application-dev.yml / application-prod.yml：环境差异配置
- 测试环境：application-test.yml / application-integration-test.yml / application-h2test.yml
