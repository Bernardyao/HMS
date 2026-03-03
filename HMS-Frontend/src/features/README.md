# HMS 前端功能模块架构

## 架构概览

采用 **Feature-Sliced Design (FSD)** + **Zod API Contracts** 架构，确保类型安全、运行时验证和前后端字段兼容性。

```
src/features/
├── nurse/          # 护士工作站 (16 tests)
├── doctor/         # 医生工作站 (19 tests)
├── pharmacist/     # 药师工作站 (30 tests)
└── cashier/        # 收费员工作站 (27 tests)
```

## 模块内部结构

每个功能模块遵循统一结构：

```
feature-name/
├── api/
│   ├── index.ts              # 统一导出
│   ├── schemas.ts            # Zod Schema + 类型定义
│   ├── adapters.ts           # 字段适配器（前后端字段映射）
│   ├── api.ts                # API 函数
│   └── *.test.ts             # 单元测试
├── components/
│   ├── index.ts              # 统一导出
│   └── *.tsx                 # React 组件
├── hooks/
│   ├── index.ts              # 统一导出
│   ├── query-keys.ts         # Query Key 工厂
│   └── use-queries.ts        # React Query Hooks
└── types.ts                  # (可选) 模块专属类型
```

## Zod API Contracts 实践

### 1. Schema 定义 + 类型推断

```typescript
// schemas.ts
import { z } from 'zod';

export const PendingChargeVOSchema = z.object({
  id: z.number(),
  billNo: z.string(),
  patientName: z.string(),
  totalAmount: z.number(),
  status: z.number(),
});

export type PendingChargeVO = z.infer<typeof PendingChargeVOSchema>;
```

### 2. 字段适配器模式

```typescript
// adapters.ts
export function adaptPendingChargeVO(data: unknown): PendingChargeVO {
  const defaultValue: PendingChargeVO = {
    id: 0,
    billNo: '',
    patientName: '未知患者',
    totalAmount: 0,
    status: 0,
  };

  if (!data || typeof data !== 'object') {
    logger.warn('数据格式错误:', data);
    return defaultValue;
  }

  const item = data as Record<string, unknown>;

  return {
    id: Number(item.id) || defaultValue.id,
    billNo: String(item.billNo || ''),
    patientName: String(item.patientName || defaultValue.patientName),
    totalAmount: Number(item.totalAmount) || 0,
    status: Number(item.status) || 0,
  };
}
```

### 3. 使用 fetchWithAdapt

```typescript
// api.ts
export const getPendingBills = async () => {
  return fetchWithAdapt(
    '/api/cashier/bills/pending',
    adaptPendingChargeList,
    {}
  );
};
```

## Query Key 工厂

```typescript
// query-keys.ts
export const cashierKeys = {
  all: ['cashier'] as const,
  bills: () => [...cashierKeys.all, 'bills'] as const,
  pendingBills: () => [...cashierKeys.bills(), 'pending'] as const,
  billDetail: (id: number) => [...cashierKeys.bills(), 'detail', id] as const,
  stats: () => [...cashierKeys.all, 'stats'] as const,
};
```

## React Query Hooks

```typescript
// use-queries.ts
export function usePendingBills() {
  return useQuery({
    queryKey: cashierKeys.pendingBills(),
    queryFn: getPendingBills,
    staleTime: 30 * 1000,
  });
}

export function usePayBill() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: PaymentRequestDTO }) =>
      payBill(id, data),
    onSuccess: () => {
      toast.success('支付成功');
      // 缓存失效策略
      queryClient.invalidateQueries({ queryKey: cashierKeys.bills() });
      queryClient.invalidateQueries({ queryKey: cashierKeys.stats() });
    },
    onError: handleMutationError,
  });
}
```

## 错误处理

统一的错误处理流程：

```typescript
function handleMutationError(error: unknown) {
  const { message, shouldReauth } = parseError(error);
  toast.error(message);
  if (shouldReauth) {
    window.location.href = '/login';
  }
}
```

## 测试策略

每个模块包含完整的单元测试：

```
api/
├── adapters.test.ts    # 适配器测试
└── api.test.ts         # API 测试
```

测试模式：
- **正常情况**: 验证正确解析数据
- **边界情况**: 验证缺失字段处理
- **异常情况**: 验证 null/undefined 处理
- **错误响应**: 验证 API 错误处理

## 统计

| 模块 | 文件数 | 测试数 | 覆盖率 |
|------|--------|--------|--------|
| nurse | 8 | 16 | ✅ |
| doctor | 9 | 19 | ✅ |
| pharmacist | 10 | 30 | ✅ |
| cashier | 9 | 27 | ✅ |
| **总计** | **36** | **92** | **✅** |

## 最佳实践清单

- ✅ Zod Schema 运行时验证
- ✅ 字段适配器处理前后端字段差异
- ✅ Query Key 工厂集中管理
- ✅ 统一错误处理和认证跳转
- ✅ Mutation 缓存失效策略
- ✅ 生产级日志（createLogger）
- ✅ 完整的单元测试覆盖
- ✅ TypeScript 严格类型检查
- ✅ FSD 分层架构
