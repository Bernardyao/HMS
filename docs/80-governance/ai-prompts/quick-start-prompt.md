# HMS 项目 - 快速启动 Prompt

## 🚀 启动新会话（复制这个）

```markdown
我是HMS医疗管理系统的前端开发者。

请首先读取项目文档获取上下文：
1. ./CLAUDE.md - 编码规范
2. ./progress.txt - 当前进度
3. ./IMPLEMENTATION_PLAN.md - 实施计划

然后告诉我：
1. 根据progress.txt，当前进行中的任务是什么？
2. 建议本次会话完成哪个具体功能？
3. 实施该功能需要哪些步骤？

请基于以上信息给出建议，我将确认后开始开发。
```

---

## 🎯 直接开发具体功能

### 医生工作站候诊列表（立即可用）

```markdown
## 任务：实现医生工作站 - 候诊列表

### 前置要求
请读取：
1. ./CLAUDE.md - 编码规范
2. ./progress.txt - 了解当前进度
3. ./APP_FLOW.md - 第3节医生工作站流程
4. ./BACKEND_API_INVENTORY.md - 第9节医生工作站API

### 需求
实现医生工作站的候诊列表页面，显示等待就诊的患者。

### API信息
- GET /api/doctor/waiting-list
- 权限: DOCTOR, ADMIN

### 参考
护士工作站的 src/features/nurse/components/TodayRegistrationList.tsx

### 要求
1. 创建 src/features/doctor/types.ts - 定义患者和挂号记录类型
2. 创建 src/features/doctor/api/useWaitingList.ts - TanStack Query hook
3. 创建 src/features/doctor/components/WaitingList.tsx - 列表组件
4. 创建 src/app/(workstation)/doctor/waiting/page.tsx - 页面
5. 样式使用医疗蓝 #2E86C1，使用 Shadcn/UI Table
6. 实现加载状态和错误处理
7. 完成后更新 progress.txt

请开始实现。
```

---

## 🔧 调试模式

```markdown
## 任务：调试问题

请读取 ./CLAUDE.md 了解规范。

### 问题
[描述问题现象]

### 错误信息
```
[粘贴错误]
```

### 相关代码
[粘贴代码]

请分析原因并修复。
```

---

## 📝 代码审查模式

```markdown
## 任务：审查以下代码

请按 CLAUDE.md 的规范审查：

文件: [文件路径]
```typescript
[粘贴代码]
```

请指出问题并给出改进建议。
```

---

## 🎨 UI实现模式（有设计图时）

```markdown
## 任务：根据截图实现UI

请读取 ./CLAUDE.md 和 ./FRONTEND_GUIDELINES.md。

我上传了一张设计图截图，请：
1. 分析截图中的UI结构
2. 使用 Shadcn/UI 组件实现
3. 严格遵循设计系统颜色（医疗蓝 #2E86C1）
4. 确保响应式布局
5. 创建组件在 src/components/ 或 src/features/ 下

请实现这个UI组件。
```

---

## 📊 进度更新模式

```markdown
## 任务：更新项目进度

我刚刚完成了 [功能名称] 的开发。

请：
1. 读取 ./progress.txt
2. 将 [功能名称] 移到"已完成"部分
3. 更新"进行中"和"下一步行动"
4. 如有遇到的问题，记录到 lessons.md

请帮我更新文档。
```

---

## 💡 使用建议

### 第一次使用时
1. 使用"启动新会话"prompt让Claude了解项目
2. 确认建议的任务
3. 使用具体功能prompt开始开发

### 日常开发流程
1. 使用"启动新会话"或直接进入具体功能prompt
2. 开发完成后使用"进度更新模式"
3. 遇到bug使用"调试模式"
4. 关键代码使用"代码审查模式"

### 提高输出质量
- 始终让Claude先读取CLAUDE.md
- 引用文档中的具体规范
- 提供参考实现（如有）
- 明确验收标准
