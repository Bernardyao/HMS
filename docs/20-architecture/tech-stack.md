# HMS 技术栈

## 前端技术栈

| 分类 | 技术 | 版本策略 | 当前版本 |
|------|------|----------|----------|
| 框架 | Next.js | 16.x 锁定 | 16.1.6 |
| UI | React / React DOM | 19.x 锁定 | 19.2.3 |
| 语言 | TypeScript | 5.x 锁定 | ^5 |
| 样式 | Tailwind CSS | 4.x 锁定 | ^4 |
| 组件 | shadcn/ui + Radix UI | 现有体系内增补 | @radix-ui/* |
| 服务端状态 | TanStack Query | 5.x 锁定 | ^5 |
| 客户端状态 | Zustand | 5.x 锁定 | ^5 |
| 表单 | React Hook Form + Zod | 保持现有 | RHF ^7 / Zod ^4 |
| HTTP | Axios | 1.x 锁定 | ^1 |
| 通知 | Sonner | 保持现有 | ^2 |
| 图标 | lucide-react | 保持现有 | ^0.x |
| 日期 | dayjs / date-fns | 维持现状 | ^1 / ^4 |

### 测试与质量
- 单元测试：Vitest（含覆盖率）
- E2E：Playwright（含关键路径与可访问性检查）

### 架构约束
- 采用 Feature-Sliced Design（FSD）：app → widgets → features → shared
- API 请求必须经由 shared/api（统一错误处理、withCredentials、401 自动刷新）

---

## 后端技术栈

| 分类 | 技术 | 版本策略 | 当前版本 |
|------|------|----------|----------|
| 语言 | Java | 17 锁定 | 17 |
| 框架 | Spring Boot | 3.2.x 锁定 | 3.2.1 |
| 安全 | Spring Security | 随 Boot 走 | 6.x |
| 持久化 | Spring Data JPA | 随 Boot 走 | - |
| 数据库 | PostgreSQL | 14+ | runtimeOnly |
| 迁移 | Flyway | 固定版本 | 9.22.3 |
| 文档 | Knife4j OpenAPI 3 | 固定版本 | 4.4.0 |
| 认证 | jjwt | 固定版本 | 0.12.3 |
| 监控 | Micrometer + Actuator | 随 Boot 走 | - |
| 构建 | Gradle | 跟随 wrapper | - |

### 质量工具链
- JaCoCo：覆盖率报告与阈值校验
- Checkstyle / PMD / SpotBugs：静态检查
- OWASP DependencyCheck：依赖漏洞扫描
- Spotless：格式化与 import 顺序
- Pitest：变异测试
- ArchUnit：架构约束测试

---

## 依赖准入规则

新增依赖前必须满足：
1. 不能用现有依赖/工具完成
2. 体积与维护成本可接受（优先轻量、成熟、类型友好）
3. 与现有技术栈兼容

禁止或强烈避免：
- 引入第二套状态管理/请求库/表单体系
- 为单一页面引入重型 UI 框架

---

## 升级策略

- 优先小版本升级（patch/minor），避免跨主版本的"顺手升级"
- 跨主版本升级需要：变更说明、回归清单、关键路径测试通过
