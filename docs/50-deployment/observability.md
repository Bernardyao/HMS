# HMS 后端监控与日志（Observability）

## 1. Actuator 与健康检查
默认暴露端点（application-common.yml）：
- base-path：/actuator
- exposure.include：health,info,metrics,prometheus

建议用途：
- /actuator/health：容器/负载均衡健康检查
- /actuator/metrics：快速定位 JVM/应用指标
- /actuator/prometheus：Prometheus 拉取指标

## 2. 指标（Micrometer）
application-common.yml 中启用：
- JVM / process / system 指标
- 自定义标签：application、environment

分布统计（示例）：
- sequence.generation.duration
- charge.creation.duration
- charge.payment.duration

## 3. 结构化日志与 TraceId
链路追踪：
- TraceIdFilter 负责生成/透传 traceId
- 建议在网关/反代层透传同名 header，保证跨服务一致性

日志规范：
- 不输出敏感信息（身份证、手机号、token、refresh token）
- 业务异常用可观测字段（userId、role、关键业务号）替代原始请求体

## 4. 审计日志
审计能力：
- 通过注解与切面记录关键操作
- 默认保留 180 天（audit.log.retention.days）

建议审计的操作类型：
- 登录/刷新/登出、密码修改与重置
- 收费/退费、处方审核与发药、病历提交等关键业务操作

## 5. 告警（基础）
配置键（monitoring.alert.*）：
- 邮件接收方与开关
- 错误阈值（按累计错误触发）

建议告警维度：
- 5xx 比例/峰值
- 认证失败与账号锁定峰值
- DB 连接池耗尽、慢查询峰值
- 关键业务接口耗时超阈值（基于 percentile）
