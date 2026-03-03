# HMS 后端安全与会话

## 1. 认证模型概览
- Spring Security + JWT
- 无 Session（STATELESS）
- Token 双通道：
  - Authorization Header（Bearer 或直接 token）
  - HttpOnly Cookie（默认 hms_at）

## 2. 端点与语义

| 端点 | 方法 | 认证要求 | 说明 |
|------|------|----------|------|
| /api/auth/login | POST | permitAll | 登录成功后返回 LoginVO，并写入 Cookie（hms_at/hms_rt） |
| /api/auth/refresh | POST | permitAll | 从 Body.refreshToken 或 Cookie(hms_rt) 取 token，旋转刷新并重写 Cookie |
| /api/auth/logout | POST | permitAll | 吊销 refresh token（如可解析），并清理 Cookie |
| /api/auth/validate | GET | permitAll | 校验 JWT 是否可解析且未过期（不做 DB 对照） |

注意：请求鉴权链路中会进行额外 DB 对照（用户状态 + tokenVersion），而 validate 仅做 JWT exp 校验；不要把 validate 当作“强一致鉴权结果”。如需强一致校验，应复用与过滤器一致的逻辑。

## 3. Cookie 规范（默认配置）
配置位于 application-common.yml：
- app.security.cookies.access-token-name：默认 hms_at
- app.security.cookies.refresh-token-name：默认 hms_rt
- app.security.cookies.same-site：默认 Strict
- app.security.cookies.secure：默认 false（生产环境应开启）

写入规则（服务端 Set-Cookie）：
- hms_at：
  - httpOnly=true
  - path=/
  - maxAge=jwt.expiration（默认 30 分钟）
- hms_rt：
  - httpOnly=true
  - path=/api/auth
  - maxAge=jwt.refresh-expiration（默认 7 天）

## 4. Refresh Token（旋转与撤销）
- 服务端不存明文 refresh token，仅存 token_hash（SHA-256 64hex）
- refresh 成功会旋转：
  - 吊销旧 token（revokedAt）
  - 写入 replacedByTokenHash
  - 创建新 token 记录
- 登出与密码相关操作会吊销 refresh token（按场景可能是单个或用户全部）

## 5. tokenVersion（立即失效）
- JWT 中包含 tv claim，对应 SysUser.tokenVersion
- 请求鉴权时对照 DB 的 tokenVersion，不一致视为失效
- 典型触发：修改密码、确认重置密码等

## 6. 授权（RBAC）
- 角色枚举：ADMIN / DOCTOR / NURSE / PHARMACIST / CASHIER
- Controller 层通过 @PreAuthorize 声明权限表达式
- 业务层仍需保持“服务端信任边界”：不要信任请求参数传入的 userId/role，必须从认证上下文取当前用户身份

## 7. 登录风控与限流（基础）
- 登录失败计数与锁定配置键：
  - app.security.login.max-failures
  - app.security.login.lock-duration
  - app.security.login.failure-window
- 客户端 IP 解析与清洗使用 ClientIpUtils（用于风控与审计）

## 8. CORS 与浏览器客户端
- 浏览器跨域 + Cookie 模式必须：
  - 后端允许具体 Origin（避免通配符）
  - Access-Control-Allow-Credentials=true
  - 前端请求 withCredentials=true
- 生产环境建议：
  - Cookie secure=true
  - SameSite 按部署形态选 Strict/Lax/None（跨站需要 None 且 secure=true）

## 9. 安全运营建议
- Knife4j/Swagger 在生产环境建议加访问控制（basic auth 或网关保护）
- JWT secret 只通过环境变量注入，禁止提交到仓库
- 审计日志默认保留 180 天；如需长期保留应配合归档与检索系统
