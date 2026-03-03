# Claude 任务 Prompt 模板

## 使用方法

1. 复制下面的模板
2. 根据当前任务填写 `{{变量}}` 部分
3. 粘贴到 Claude Code / Cursor / OpenClaw 中

---

## 模板一：新功能开发

```markdown
## 任务：实现 {{功能名称}}

### 前置要求
请首先读取以下文档获取完整上下文：
1. ./CLAUDE.md - 了解编码规范
2. ./progress.txt - 了解当前进度
3. ./IMPLEMENTATION_PLAN.md - 查看当前阶段任务
4. ./APP_FLOW.md - 了解用户流程（参考第 {{章节}} 节）
5. ./BACKEND_API_INVENTORY.md - 了解后端API（参考第 {{API章节}} 节）
6. ./PRD.md - 了解产品需求

### 当前任务
实现 {{功能名称}}，这是 IMPLEMENTATION_PLAN.md 中的步骤 {{步骤号}}。

### 需求描述
{{详细描述要实现的功能}}

### 参考信息
- API端点: `{{METHOD}} {{API路径}}`
- 涉及角色: {{角色}}
- 页面路由: {{路由}}
- 参考现有实现: {{参考文件}}（如有）

### 输出要求
1. 创建必要的类型定义（放在 `src/features/{{feature}}/types.ts`）
2. 创建 API hooks（放在 `src/features/{{feature}}/api/`）
3. 创建组件（放在 `src/features/{{feature}}/components/`）
4. 创建页面（放在 `src/app/{{路由}}/page.tsx`）
5. 更新 `progress.txt` 标记完成

### 验收标准
- [ ] 类型定义完整
- [ ] API hooks 使用 TanStack Query
- [ ] 组件使用 Shadcn/UI
- [ ] 样式符合设计系统（医疗蓝 #2E86C1）
- [ ] 加载和错误状态处理完善
- [ ] 通过类型检查 `npm run type-check`
- [ ] 通过代码检查 `npm run lint`

请开始实现，并在完成后总结所做的工作。
```

---

## 模板二：调试修复

```markdown
## 任务：修复 {{问题描述}}

### 前置要求
请读取以下文档：
1. ./CLAUDE.md - 编码规范
2. ./progress.txt - 当前进度

### 问题描述
{{详细描述问题现象}}

### 错误信息
```
{{粘贴完整错误堆栈}}
```

### 相关代码
文件: `{{文件路径}}`
```typescript
{{粘贴相关代码}}
```

### 期望行为
{{描述期望的正确行为}}

### 实际行为
{{描述实际错误行为}}

### 请执行
1. 分析问题根本原因
2. 提供修复方案
3. 实施修复
4. 验证修复有效
5. 如有必要，更新 CLAUDE.md 的 lessons 部分防止重复错误

请开始分析和修复。
```

---

## 模板三：代码审查

```markdown
## 任务：审查代码

### 前置要求
请读取 ./CLAUDE.md 了解项目规范。

### 待审查代码
文件: `{{文件路径}}`
```typescript
{{粘贴完整代码}}
```

### 审查重点
- [ ] 是否符合 FSD 架构分层
- [ ] 类型定义是否完整
- [ ] 是否使用了正确的 API 客户端
- [ ] 错误处理是否完善
- [ ] 是否符合设计系统
- [ ] 是否有性能隐患
- [ ] 是否可维护

### 输出要求
1. 指出代码中的问题（按严重程度分类）
2. 提供具体的改进建议
3. 提供改进后的代码示例（如有必要）
```

---

## 模板四：重构优化

```markdown
## 任务：重构 {{模块名称}}

### 前置要求
请读取：
1. ./CLAUDE.md - 编码规范
2. ./progress.txt - 当前进度

### 重构目标
{{描述重构的目的}}

### 当前代码
文件: `{{文件路径}}`
```typescript
{{粘贴当前代码}}
```

### 重构要求
1. {{具体要求1}}
2. {{具体要求2}}
3. {{具体要求3}}

### 约束条件
- 保持原有功能不变
- 所有现有测试必须通过
- 更新相关类型定义

请制定重构计划并执行。
```

---

## 模板五：文档生成

```markdown
## 任务：生成/更新文档

### 目标
为 {{功能/模块}} 生成 {{文档类型}}

### 输入信息
- 代码位置: `{{代码路径}}`
- API端点: {{API信息}}
- 业务逻辑: {{描述}}

### 输出要求
生成 {{文档类型}}，包含：
1. {{内容要求1}}
2. {{内容要求2}}
3. {{内容要求3}}

请生成文档并保存到 `{{文档路径}}`。
```

---

## 实际使用示例

### 示例：实现医生工作站候诊列表

```markdown
## 任务：实现医生工作站 - 候诊列表

### 前置要求
请首先读取以下文档获取完整上下文：
1. ./CLAUDE.md - 了解编码规范
2. ./progress.txt - 了解当前进度
3. ./IMPLEMENTATION_PLAN.md - 查看 Phase 3.2
4. ./APP_FLOW.md - 了解第3节医生工作站流程
5. ./BACKEND_API_INVENTORY.md - 了解第9节医生工作站API
6. ./PRD.md - 了解医生工作站用户故事

### 当前任务
实现医生工作站的候诊列表功能，这是 IMPLEMENTATION_PLAN.md 中的步骤 3.2。

### 需求描述
医生登录后进入工作站，需要看到一个候诊列表，显示所有等待就诊的患者。列表应包含患者基本信息、挂号时间、状态等。医生可以点击"接诊"按钮开始诊疗。

### 参考信息
- API端点: `GET /api/doctor/waiting-list`
- 涉及角色: DOCTOR
- 页面路由: /doctor/waiting
- 参考现有实现: src/features/nurse/components/TodayRegistrationList.tsx

### 输出要求
1. 创建类型定义（src/features/doctor/types.ts）
2. 创建 API hooks（src/features/doctor/api/useWaitingList.ts）
3. 创建候诊列表组件（src/features/doctor/components/WaitingList.tsx）
4. 创建页面（src/app/(workstation)/doctor/waiting/page.tsx）
5. 更新 progress.txt 标记完成

### 验收标准
- [ ] 类型定义完整（患者、挂号记录等）
- [ ] API hooks 使用 TanStack Query，包含加载和错误状态
- [ ] 列表组件使用 Shadcn/UI 的 Table 或 Card
- [ ] 样式符合设计系统（医疗蓝 #2E86C1 主色调）
- [ ] 实现"接诊"按钮，点击后跳转到患者详情
- [ ] 通过类型检查 `npm run type-check`
- [ ] 通过代码检查 `npm run lint`

请开始实现，并在完成后总结所做的工作。
```

---

## 使用技巧

### 1. 变量替换
将 `{{变量名}}` 替换为实际值：
- `{{功能名称}}` → "医生工作站候诊列表"
- `{{步骤号}}` → "3.2"
- `{{API路径}}` → "/api/doctor/waiting-list"

### 2. 按需裁剪
根据任务复杂度，可以：
- 简化前置要求（如果只改一个小bug）
- 增加特定的约束条件
- 添加截图参考（如果是UI相关）

### 3. 迭代优化
如果Claude的输出不符合预期：
1. 引用CLAUDE.md中的具体规范
2. 指出具体问题
3. 要求重新修改

例如：
> "根据CLAUDE.md的技术规范，API调用必须通过src/shared/api/client.ts，而不是直接使用axios。请修改。"

---

## 快捷命令（推荐）

在终端中创建alias：

```bash
# ~/.zshrc 或 ~/.bashrc
alias hms='cd /Users/ping/Project/HMS-Frontend'
alias claude-hms='hms && claude'
alias cursor-hms='hms && cursor .'
```

然后使用：
```bash
claude-hms
# 然后粘贴prompt模板
```
