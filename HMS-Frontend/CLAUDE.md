# HMS 医疗系统 AI 编程规则（前端）

## 项目概述
- 医院信息管理系统 (HIS) 前端
- 多角色：医生、护士、药师、收费员、管理员
- 梅奥诊所风格设计：专业、可信、清晰、高效

## 每次会话开始
按顺序阅读并对齐上下文：
1. progress.txt
2. IMPLEMENTATION_PLAN.md
3. PRD.md
4. APP_FLOW.md
5. BACKEND_API_INVENTORY.md
6. FRONTEND_GUIDELINES.md
7. TECH_STACK.md
8. DOCS.md
9. CLAUDE.md（本文件）

## 技术栈（锁定）
详见 TECH_STACK.md；在未更新 TECH_STACK.md 前，不引入新框架/状态库/样式方案。

## 架构规则
### 分层依赖（严格）
app/ → widgets/ → features/ → shared/

补充约定：
- src/components/ui 视为“共享 UI 基础”（等价 shared/ui），允许被上层直接复用
- 当前仓库未启用 entities/ 层；如后续需要引入实体层，需同时补齐目录与依赖规则

### 文件命名
- 组件：PascalCase（例：PatientCard.tsx）
- 工具函数：camelCase（例：formatDate.ts）
- 类型：PascalCase（必要时追加语义后缀，如 *Types）

### 组件规范
- 函数组件 + Hooks
- Props 使用 TypeScript interface
- 客户端组件文件顶部标记 'use client'
- 样式使用 Tailwind + cn() 工具
- 优先复用 components/ui（shadcn/ui 组件）

### API 调用规范
- 统一使用 src/shared/api/client.ts 发请求
- TanStack Query hooks 放在 features/{feature}/hooks 或 features/{feature}/api（以现有模块风格为准，新增时保持同模块一致）
- Query Key 以 feature 作为首段，保持稳定、可预测

### 认证与会话
- 使用 HttpOnly Cookie（浏览器自动携带），前端请求默认 withCredentials
- 401 时会尝试调用 /api/auth/refresh 刷新并重试原请求，失败则清理会话并跳转登录
- 不在 localStorage/sessionStorage 中存 access token；允许缓存基础用户信息用于 UI（角色、姓名等）
- storage 中的 token 键为遗留项，不应作为实现依据使用

## 工作流程
1. 先对照 APP_FLOW.md 确认用户路径与页面目标
2. 再对照 BACKEND_API_INVENTORY.md 确认接口、字段、错误码
3. 按 FSD 分层落地：先类型/适配器 → 再数据获取 → 最后 UI 组件
4. 完成后更新 progress.txt；如出现可复用的错误模式，补充 lessons.md（可选）

## 参考文档
- PRD.md：产品需求
- APP_FLOW.md：用户流程与页面清单
- FRONTEND_GUIDELINES.md：设计系统与交互规范
- TECH_STACK.md：技术栈锁定与依赖准入
- IMPLEMENTATION_PLAN.md：实施计划
- BACKEND_API_INVENTORY.md：后端 API 清单
- progress.txt：当前进度与下一步行动
