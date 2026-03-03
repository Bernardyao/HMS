# HMS 实施计划

## 完成定义（DoD）

### 前端
- 关键流程可从工作站入口完成
- 具备加载态/空状态/错误态
- API 调用统一走 shared/api，并有基础测试或覆盖到关键 E2E
- 目录分层符合项目现状：app/widgets/features/shared + components/ui（shadcn）

### 后端
- 新增/变更接口：权限表达式明确、参数校验完整、返回 Result<T>、异常可控
- 关键业务流：状态流转完整（含边界条件），并有对应测试覆盖
- 可观测性：关键路径有 TraceId、审计记录与必要指标
- 数据库变更：必须有 Flyway 迁移脚本与回滚策略说明

---

## 前端实施计划

### Phase 1：基础架构 ✅ 已完成
- [x] 项目脚手架（Next.js + TypeScript）
- [x] Tailwind + shadcn/ui 基础组件
- [x] shared/api 统一请求封装（withCredentials + 401 自动刷新）
- [x] 工作站路由分组与基础布局

### Phase 2：护士工作站 ✅ 已完成
- [x] 今日挂号列表
- [x] 现场挂号
- [x] 患者搜索
- [x] 收费与取消挂号

### Phase 3：医生工作站 ✅ 已完成
- [x] /doctor 路由与布局
- [x] 候诊列表与接诊功能
- [x] 患者详情展示
- [x] 病历管理（编辑、保存、提交）
- [x] 处方开立（药品搜索、处方表单、保存）

### Phase 4：药师工作站 ✅ 已完成
- [x] /pharmacist 路由与布局
- [x] 处方审核（通过/驳回）
- [x] 发药处理
- [x] 退药处理
- [x] 库存预警（基础）

### Phase 5：收费员工作站 ✅ 已完成
- [x] /cashier 路由与布局
- [x] 收费处理
- [x] 退费处理
- [x] 日结基础导出

### Phase 6：管理员 ✅ 已完成
- [x] /admin 路由与布局
- [x] 用户管理
- [x] 报表中心
- [x] 审计日志

---

## 后端实施计划

### Phase 1：基础架构 ✅ 已完成
- [x] Spring Boot 3 + Java 17 工程化
- [x] PostgreSQL + Flyway 迁移体系
- [x] Result<T> 响应与全局异常处理

### Phase 2：安全与合规 ✅ 已完成
- [x] Spring Security + JWT（无 Session）
- [x] Header + HttpOnly Cookie 双通道
- [x] refresh token 旋转与撤销
- [x] tokenVersion（tv）立即失效策略
- [x] 登录失败锁定与基础安全配置

### Phase 3：业务能力 ✅ 已完成
- [x] 护士工作站：挂号、支付、取消、患者检索
- [x] 医生工作站：候诊、病历、处方与就诊状态
- [x] 药师工作站：处方审核、发药、退药、库存预警（基础）
- [x] 收费员工作站：收费、退费、日结（基础导出）
- [x] 管理员：用户管理、报表、审计日志

### Phase 4：质量体系 ✅ 已完成
- [x] 单元/集成测试体系与测试数据工厂
- [x] 架构约束测试（ArchUnit）
- [x] 覆盖率门禁（JaCoCo 阈值与排除策略）
- [x] 代码质量门禁（Checkstyle/PMD/SpotBugs/DependencyCheck/Spotless/Pitest）

### Phase 5：文档体系 🚧
- [ ] 根目录文档权威化（索引、规则、计划、进度）
- [ ] API 清单自动生成与持续维护
- [ ] 安全/运维/测试专题文档补齐

### Phase 6：一致性与演进 📋
- [ ] 明确 validate 端点语义与请求鉴权链路差异
- [ ] 生产环境安全基线固化（CORS、Cookie SameSite/Secure、Knife4j 访问控制）
- [ ] 历史/记录类能力补齐（交易记录、发药记录分页查询与导出）
