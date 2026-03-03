# 修复后的积分系统设计

## 1. 修复后的ER图

```mermaid
erDiagram
    pt_user ||--|| pt_wallet : "has"
    pt_user ||--o{ pt_txn : "generates"
    pt_user ||--o{ pt_task_log : "completes"
    pt_user ||--o{ pt_redeem_order : "creates"
    pt_task ||--o{ pt_task_log : "instance_of"
    pt_wallet ||--o{ pt_txn : "records"
    pt_reward ||--o{ pt_redeem_order : "redeemed_as"
    pt_redeem_order ||--o{ pt_txn : "generates_hold_debit"
    pt_task_log ||--o| pt_txn : "credits"

    pt_user {
        bigint mainId PK
        varchar(50) patientId UK
        varchar(50) orgId
        varchar(64) name
        varchar(20) phone
        tinyint status
        timestamp createTime
        timestamp updateTime
    }

    pt_wallet {
        bigint mainId PK
        bigint userId FK
        bigint availablePoints "可用积分"
        bigint frozenPoints "冻结积分"
        bigint totalEarned "累计获得"
        bigint totalSpent "累计消耗"
        int version "乐观锁版本"
        timestamp updateTime
    }

    pt_txn {
        bigint mainId PK
        varchar(32) txnNo UK
        bigint userId FK
        bigint walletId FK
        varchar(128) idempotencyKey UK
        varchar(64) xid "全局事务ID"
        varchar(16) entryType "CREDIT|DEBIT|HOLD|RELEASE"
        bigint amount
        bigint beforeAvail
        bigint afterAvail
        varchar(16) bizType "TASK|REDEMPTION|REFUND|EXPIRE"
        bigint bizId "关联业务mainId"
        varchar(32) bizSubType "关联业务子类型"
        varchar(255) remark "备注"
        tinyint status "1:PENDING|2:COMPLETED|3:FAILED|9:REVERSED"
        varchar(45) clientIp
        timestamp bizTime "业务发生时间"
        timestamp createTime
        timestamp updateTime
    }

    pt_task {
        bigint mainId PK
        varchar(32) taskCode UK
        varchar(64) taskName
        bigint points
        int dailyLimit
        tinyint triggerType
        tinyint isEnabled
        timestamp validStart
        timestamp validEnd
        int version
    }

    pt_task_log {
        bigint mainId PK
        bigint userId FK
        bigint taskId FK
        varchar(128) idempotencyKey UK
        bigint earnedPoints
        tinyint verifyStatus "1:PENDING|2:VERIFIED|9:REJECTED"
        int durationSec
        varchar(64) formDataHash "表单数据指纹"
        varchar(256) formSignature "防篡改签名"
        timestamp completeTime
        timestamp createTime
    }

    pt_reward {
        bigint mainId PK
        varchar(32) rewardCode UK
        varchar(64) rewardName
        bigint pointsCost
        bigint stockTotal
        bigint stockRemaining
        varchar(50) providerOrgId
        varchar(50) providerDeptId
        tinyint needAppointment
        tinyint isEnabled
        int version
        timestamp createTime
        timestamp updateTime
    }

    pt_redeem_order {
        bigint mainId PK
        varchar(32) orderNo UK
        bigint userId FK
        bigint rewardId FK
        bigint pointsCost
        varchar(64) xid "全局事务ID"
        tinyint status "10:INIT|20:HOLDING|30:PAID|40:CONFIRMED|50:USED|60:REFUNDING|90:CANCELLED|91:REFUNDED"
        bigint holdTxnId FK "冻结交易ID(pt_txn.mainId)"
        bigint debitTxnId FK "扣减交易ID(pt_txn.mainId)"
        varchar(64) verifyToken UK
        text qrPayload
        timestamp applyTime
        timestamp expireTime
        timestamp verifyTime
        varchar(50) operatorId "核销操作人"
        timestamp createTime
        timestamp updateTime
    }

    pt_compensation_log {
        bigint mainId PK
        varchar(16) bizType
        bigint bizId
        varchar(16) action "HOLD|DEDUCT|RELEASE"
        tinyint status "1:PENDING|2:PROCESSING|3:SUCCESS|9:FAIL"
        int retryCount
        varchar(512) errorMsg
        timestamp nextRetryTime
        timestamp createTime
        timestamp updateTime
    }
```

### ER图修复说明

| 修复项 | 原设计 | 修复后 | 理由 |
|--------|--------|--------|------|
| **主键命名** | `id` | `mainId` | 遵循数据库设计规范（默认主键名为mainId） |
| **字段类型统一** | `availablePoints/frozenPoints: int`, `totalEarned/totalSpent: bigint` | 全部使用 `bigint` | 避免大用户积分溢出 |
| **外键类型一致** | `holdTxnId/debitTxnId: varchar` 且标注FK | 改为 `bigint` 指向 `pt_txn.mainId` | 保证可落库FK与高效JOIN |
| **全局事务字段** | 流程中出现 `xid` 但ER缺失 | 在 `pt_redeem_order/pt_txn` 增加 `xid` | 支持TCC与补偿追踪 |
| **交易补充字段** | 交易备注字段缺失 | 增加 `pt_txn.remark` | 支持审计与对账 |
| **核销操作人** | 字段语义不清 | `pt_redeem_order.operatorId` | 明确核销责任主体 |
| **字段长度明确** | 多数字段仅写 `varchar` | 统一补齐关键字段长度 | 便于PowerDesigner生成SQL并避免溢出/浪费 |
| **订单状态细化** | 缺少中间状态 | 添加 `HOLDING`(20)、`REFUNDING`(60)、`REFUNDED`(91) | 支持TCC和退款流程 |
| **事务状态完善** | 缺少 FAILED | 添加 `3:FAILED` | 区分处理中、成功、失败、回滚 |
| **补偿任务表** | 缺失 | 新增 `pt_compensation_log` | 分布式事务补偿 |
| **业务时间** | 只有 createTime | 添加 `bizTime` | 区分业务时间和系统时间 |

### 字段约束与索引建议（便于PowerDesigner落库）

| 表 | 建议约束 | 建议索引 |
|---|---|---|
| pt_user | `patientId` NOT NULL；`status` 默认启用；`createTime/updateTime` 默认NOW() | `UK(patientId)`（已在ER标注） |
| pt_wallet | `userId` NOT NULL；`availablePoints/frozenPoints/totalEarned/totalSpent` 默认0；`version` 默认0 | `UK(userId)`（保证一人一钱包） |
| pt_txn | `txnNo` NOT NULL；`idempotencyKey` NOT NULL；`amount>=0`；`status` 默认COMPLETED/PENDING按流程 | `UK(txnNo)`、`UK(idempotencyKey)`、`IDX(userId,bizTime)`、`IDX(bizType,bizId)`、`IDX(walletId,createTime)` |
| pt_task | `taskCode` NOT NULL；`isEnabled` 默认1；`version` 默认0 | `UK(taskCode)`、`IDX(isEnabled,validStart,validEnd)` |
| pt_task_log | `userId/taskId` NOT NULL；`earnedPoints>=0`；`verifyStatus` 默认PENDING | `UK(idempotencyKey)`、`IDX(userId,taskId,completeTime)`、`IDX(completeTime)` |
| pt_reward | `rewardCode` NOT NULL；`pointsCost>=0`；`stockRemaining>=0`；`isEnabled` 默认1 | `UK(rewardCode)`、`IDX(isEnabled)` |
| pt_redeem_order | `orderNo` NOT NULL；`status` 默认INIT；`expireTime` 用于过期扫描 | `UK(orderNo)`、`UK(verifyToken)`、`IDX(userId,status,createTime)`、`IDX(status,expireTime)` |
| pt_compensation_log | `bizType/bizId/action` NOT NULL；`retryCount` 默认0 | `IDX(status,nextRetryTime)`、`IDX(bizType,bizId)` |

---

## 2. 修复后的序列图1：积分发放（带完整幂等和重试）

```mermaid
sequenceDiagram
    participant P as PatientApp
    participant AF as AntiFraudSvc
    participant RE as RuleEngine
    participant RC as RedisCluster
    participant LS as LedgerSvc
    participant DB as PostgreSQL
    participant MQ as MessageQueue

    P->>P: FillHealthForm(duration, answers)
    P->>AF: POST /submit-form<br/>{formId, patientId, answers, timestamp, signature}
    
    note right of AF: 反欺诈检查：<br/>1. duration > minTime<br/>2. 答案逻辑一致性<br/>3. 设备指纹校验
    
    alt 检测到异常
        AF-->>P: 400 BadRequest<br/>{code: "BOT_DETECTED", message: "..."}
    end
    
    AF->>RE: VerifyOK(eventData)
    
    note right of RE: 幂等键构造：<br/>key = task:{taskCode}:user:{patientId}:date:{YYYYMMDD}:form:{formId}
    
    RE->>RC: SET idempotency:task:health_form:user:456:date:20240220:form:123<br/>{"status":"PROCESSING","expireAt":1708425600}<br/>NX EX 3600
    
    RC-->>RE: OK / NIL
    
    alt 已存在处理中
        RC->>RC: GET idempotency:...
        RC-->>RE: {"status":"PROCESSING"}
        RE-->>P: 202 Accepted<br/>{message: "Processing, please query later"}
    else 已完成
        RC->>RC: GET idempotency:...
        RC-->>RE: {"status":"DONE","txnId":"txn_999","balance":150}
        RE-->>P: 200 OK(cached)<br/>{balance: 150, txnId: "txn_999", cached: true}
    end
    
    RE->>LS: ProcessEarn(points=10, idempotencyKey, bizData)
    
    note right of LS: 核心发放流程（带重试）
    
    loop 最多3次重试
        LS->>DB: BEGIN TX
        
        LS->>DB: SELECT mainId, availablePoints, version FROM pt_wallet WHERE userId=456 FOR UPDATE
        DB-->>LS: walletMainId=789, available=140, version=5
        
        LS->>DB: INSERT pt_task_log<br/>(userId=456, taskId=100, earnedPoints=10,<br/>idempotencyKey=..., verifyStatus=VERIFIED)
        DB-->>LS: taskLogId=10001
        
        LS->>DB: INSERT pt_txn<br/>(txnNo=TXN202402200001, userId=456, walletId=789,<br/>idempotencyKey=..., entryType=CREDIT, amount=10,<br/>beforeAvail=140, afterAvail=150,<br/>bizType=TASK, bizId=10001, bizTime=NOW(),<br/>status=COMPLETED)
        
        LS->>DB: UPDATE pt_wallet<br/>SET availablePoints=150, totalEarned=totalEarned+10,<br/>version=6, updateTime=NOW()<br/>WHERE mainId=789 AND version=5
        
        DB-->>LS: AffectedRows
        
        alt 版本冲突(乐观锁失败)
            DB-->>LS: AffectedRows=0
            LS->>DB: ROLLBACK
            LS->>LS: 指数退避等待(100ms * 2^attempt)
        else 成功
            LS->>DB: COMMIT
            LS->>RC: SET idempotency:...<br/>{"status":"DONE","txnId":"txn_999","balance":150}<br/>EX 86400
            LS->>MQ: Publish PointsCreditedEvent<br/>{userId:456, amount:10, balance:150, taskLogId:10001}
            LS-->>RE: 200 OK<br/>{txnId: txn_999, balance: 150, taskLogId: 10001}
            RE-->>P: 200 OK<br/>{balance: 150, txnId: "txn_999", earned: 10}
        end
    end
    
    alt 3次重试后仍失败
        LS->>RC: SET idempotency:...<br/>{"status":"FAILED","error":"CONCURRENT_UPDATE","retryable":true}<br/>EX 300
        LS->>MQ: Publish TaskLogFailedEvent<br/>{taskLogId:10001, error:"Max retry exceeded"}
        LS-->>RE: 503 ServiceUnavailable<br/>{code: "PLEASE_RETRY", retryAfter: 5}
        RE-->>P: 503<br/>{message: "System busy, please retry"}
    end
```

### 序列图1修复说明

| 修复项 | 原设计问题 | 修复方案 |
|--------|-----------|---------|
| **幂等键格式** | `formId\|patientId\|date` 有歧义 | 结构化键 `task:{taskCode}:user:{id}:date:{date}:form:{formId}` |
| **幂等值设计** | 简单 SETNX 1 | JSON对象记录 `status`, `txnId`, `balance`, `expireAt` |
| **并发控制** | 仅展示乐观锁失败 | 添加 **3次重试 + 指数退避** |
| **缓存更新** | 仅 DEL 缓存 | 改为 SET 幂等结果，提供缓存命中能力 |
| **事务边界** | 未明确 FOR UPDATE | 添加 `SELECT ... FOR UPDATE` 明确悲观锁 |
| **失败处理** | 直接返回失败 | 区分 `PROCESSING` 状态，支持异步查询 |
| **消息通知** | 流程最后通知 | 事务提交后异步发布事件，解耦通知 |

---

## 3. 修复后的序列图2：积分兑换与核销（TCC完整实现）

```mermaid
sequenceDiagram
    participant P as PatientApp
    participant RS as RedemptionSvc
    participant Inv as InventorySvc
    Redis as RedisCluster
    DB as PostgreSQL
    Comp as CompensationSvc
    MQ as MessageQueue
    Doc as DoctorApp

    note over P,MQ: ════════════════════════════════════════<br/>阶段1: Try - 预留资源(TCC)<br/>════════════════════════════════════════
    
    P->>RS: POST /redeem<br/>{rewardCode: "vip_doctor", patientId: 456}
    
    note right of RS: Step 1: 生成全局事务ID
    RS->>RS: GenerateXID()<br/>xid = "XID2024022000001"
    
    note right of RS: Step 2: 幂等检查
    RS->>Redis: SET idempotency:redeem:user:456:reward:vip_doctor:date:20240220<br/>{"xid":xid,"status":"TRYING"}<br/>NX EX 300
    Redis-->>RS: OK / NIL
    
    alt 已存在
        Redis->>Redis: GET idempotency:...
        Redis-->>RS: {"xid":"XID...","status":"DONE","orderNo":"ORD_001"}
        RS-->>P: 200 OK(cached)<br/>{orderId: "ORD_001", qrCode: "..."}
    end
    
    note right of RS: Step 3: 本地余额检查(预校验，不扣减)
    RS->>DB: SELECT availablePoints FROM pt_wallet WHERE userId=456
    DB-->>RS: availablePoints=150

    RS->>DB: SELECT mainId, pointsCost FROM pt_reward WHERE rewardCode=\"vip_doctor\" AND isEnabled=1
    DB-->>RS: rewardMainId=1001, pointsCost=50
    
    alt 余额不足
        RS->>Redis: DEL idempotency:...
        RS-->>P: 400 BadRequest<br/>{code: "INSUFFICIENT_POINTS", required: 50, available: 150}
    end
    
    RS->>Inv: TryDeductStock(xid, rewardId=1001, qty=1, userId=456)
    
    note right of Inv: Lua原子脚本：预留库存
    Inv->>Redis: EVAL try_deduct_script<br/>KEYS [reward:1001:stock, reward:1001:reserved, reward:1001:users]<br/>ARGV [xid, pat_456, 1, 300]
    
    alt 库存不足
        Redis-->>Inv: -2
        Inv-->>RS: OutOfStockException
        RS->>Redis: DEL idempotency:...
        RS-->>P: 400 "Sold Out"
    else 已兑换(日限)
        Redis-->>Inv: -1
        Inv-->>RS: DuplicateRedemptionException
        RS->>Redis: DEL idempotency:...
        RS-->>P: 409 "Already redeemed today"
    else 成功
        Redis-->>Inv: 1(remaining=19, reservedKey="xid:...")
        Inv-->>RS: StockReserved(reservedKey, expireAt)
    end
    
    note right of RS: Step 4: 本地事务 - 冻结积分(HOLD)
    RS->>DB: BEGIN TX
    
    RS->>DB: INSERT pt_redeem_order<br/>(orderNo=ORD_202402200001, userId=456, rewardId=1001,<br/>status=HOLDING, pointsCost=50, xid=xid,<br/>applyTime=NOW(), expireTime=NOW()+300s)
    DB-->>RS: orderMainId = 10001
    
    RS->>DB: INSERT pt_txn<br/>(txnNo=TXN202402200002, entryType=HOLD, amount=50,<br/>bizType=REDEMPTION, bizId=10001, status=COMPLETED,<br/>xid=xid, remark=\"冻结积分:兑换VIP就诊\")
    DB-->>RS: holdTxnMainId = 20001
    
    RS->>DB: UPDATE pt_wallet<br/>SET availablePoints=availablePoints-50,<br/>frozenPoints=frozenPoints+50,<br/>version=version+1<br/>WHERE userId=456 AND availablePoints>=50
    
    alt 余额不足(并发扣减)
        DB-->>RS: AffectedRows=0
        RS->>DB: ROLLBACK
        RS->>Inv: CancelStock(xid, rewardId=1001)
        Inv->>Redis: EVAL cancel_script KEYS[...] ARGV[xid]
        RS->>Redis: DEL idempotency:...
        RS-->>P: 409 Conflict<br/>{code: "INSUFFICIENT_POINTS"}
    else 成功
        RS->>DB: UPDATE pt_redeem_order<br/>SET holdTxnId=20001, status=PAID<br/>WHERE mainId=10001
        RS->>DB: COMMIT
    end
    
    note right of RS: Step 5: 生成凭证(事务成功后)
    RS->>RS: GenerateJWS(<br/>{orderId:10001, orderNo:"ORD_...", exp:NOW()+300s},<br/>secret)
    RS->>RS: qrPayload = base64(jws)
    
    RS->>DB: UPDATE pt_redeem_order<br/>SET verifyToken=hash(jws), qrPayload=qrPayload<br/>WHERE mainId=10001
    
    RS->>Redis: SET idempotency:...<br/>{"xid":xid,"status":"DONE","orderNo":"ORD_..."}<br/>EX 86400
    
    RS->>MQ: Publish RedemptionPaidEvent<br/>{orderId:10001, userId:456, rewardId:1001, xid:xid}
    
    RS-->>P: 200 OK<br/>{orderNo: \"ORD_202402200001\",<br/>qrCode: \"base64(jws)\",<br/>expireTime: \"2024-02-20T12:05:00Z\"}
    
    note over P,Doc: ════════════════════════════════════════<br/>定时任务：过期订单自动取消<br/>════════════════════════════════════════
    
    Comp->>DB: SELECT * FROM pt_redeem_order<br/>WHERE status IN (HOLDING, PAID)<br/>AND expireTime < NOW()<br/>LIMIT 100
    DB-->>Comp: orders=[{mainId:10001, status:PAID, xid:...}, ...]
    
    loop 每个过期订单
        Comp->>Comp: ProcessCancel(order)
        Comp->>Inv: CancelStock(order.xid, order.rewardId)
        Inv->>Redis: EVAL cancel_script KEYS[...] ARGV[order.xid]
        Inv-->>Comp: OK
        
        Comp->>DB: BEGIN TX
        Comp->>DB: INSERT pt_txn<br/>(entryType=RELEASE, amount=50,<br/>bizId=order.mainId, xid=order.xid)
        Comp->>DB: UPDATE pt_wallet<br/>SET availablePoints+=50, frozenPoints-=50<br/>WHERE userId=order.userId
        Comp->>DB: UPDATE pt_redeem_order<br/>SET status=CANCELLED<br/>WHERE mainId=order.mainId
        Comp->>DB: COMMIT
        
        Comp->>MQ: Publish RedemptionCancelledEvent<br/>{orderId:order.id, reason:"EXPIRED"}
    end
    
    note over P,Doc: ════════════════════════════════════════<br/>阶段2: Confirm - 核销消费<br/>════════════════════════════════════════
    
    P->>Doc: 展示二维码
    Doc->>Doc: 扫描二维码获取JWS
    Doc->>RS: POST /verify<br/>{scanData: jws, doctorId: "DOC_789"}
    
    RS->>RS: ParseAndVerifyJWT(scanData)
    
    alt Token无效或过期
        RS-->>Doc: 401 Unauthorized<br/>{code: "INVALID_TOKEN"}
    end
    
    note right of RS: Step 1: 核销幂等检查
    RS->>Redis: SET verification:order:10001:doctor:DOC_789<br/>{"status":"PROCESSING","startTime":NOW()}<br/>NX EX 60
    
    alt 已在处理中
        Redis-->>RS: 0
        RS-->>Doc: 409 Conflict<br/>{code: "VERIFICATION_IN_PROGRESS"}
    end
    
    note right of RS: Step 2: 数据库事务确认
    RS->>DB: BEGIN TX
    
    RS->>DB: SELECT status, verifyToken<br/>FROM pt_redeem_order<br/>WHERE mainId=10001 FOR UPDATE
    DB-->>RS: status=PAID, verifyToken=expected_hash
    
    alt 状态不匹配
        DB-->>RS: status=USED
        RS->>DB: ROLLBACK
        RS->>Redis: DEL verification:order:10001:...
        RS-->>Doc: 410 Gone<br/>{code: "ALREADY_USED", verifyTime: "..."}
    else Token不匹配
        DB-->>RS: verifyToken!=expected
        RS->>DB: ROLLBACK
        RS->>Redis: DEL verification:order:10001:...
        RS-->>Doc: 401 Unauthorized<br/>{code: "TOKEN_MISMATCH"}
    end
    
    RS->>DB: UPDATE pt_redeem_order<br/>SET status=USED, verifyTime=NOW(),<br/>operatorId=\"DOC_789\"<br/>WHERE mainId=10001 AND status=PAID
    DB-->>RS: AffectedRows=1
    
    RS->>DB: INSERT pt_txn<br/>(txnNo=TXN202402200003, entryType=DEBIT,<br/>amount=50, bizType=REDEMPTION,<br/>bizId=10001, xid=xid,<br/>remark="核销:VIP就诊,医生:DOC_789")
    DB-->>RS: debitTxnId=20002
    
    RS->>DB: UPDATE pt_wallet<br/>SET frozenPoints=frozenPoints-50,<br/>totalSpent=totalSpent+50,<br/>version=version+1<br/>WHERE userId=456
    
    RS->>DB: UPDATE pt_redeem_order<br/>SET debitTxnId=20002<br/>WHERE mainId=10001
    
    RS->>DB: COMMIT
    
    note right of RS: Step 3: 清理与通知
    RS->>Redis: DEL verification:order:10001:doctor:DOC_789
    RS->>Redis: SET order:10001:used<br/>{"doctorId":"DOC_789","verifyTime":NOW()}<br/>EX 86400
    RS->>Redis: DEL idempotency:redeem:user:456:...<br/>(可选：保留或清理)
    
    RS->>MQ: Publish RedemptionUsedEvent<br/>{orderId:10001, doctorId:"DOC_789",<br/>patientId:456, rewardName:"VIP就诊"}
    
    RS->>P: WebSocket Push<br/>"您的优先预约已被医生核销"
    
    RS-->>Doc: 200 OK<br/>{patientName:"张**",<br/>service:"VIP就诊",<br/>deductedPoints:50,<br/>verifyTime:"2024-02-20T12:03:45Z"}
    
    note over P,Doc: ════════════════════════════════════════<br/>补偿机制：异常恢复<br/>════════════════════════════════════════
    
    alt 库存预留成功但本地事务失败
        Comp->>Comp: 定时扫描 pt_compensation_log<br/>WHERE status=PENDING AND nextRetryTime<NOW()
        Comp->>Inv: CancelStock(xid, rewardId)
        Inv->>Redis: EVAL cancel_script ...
        Comp->>Comp: Update compensation_log status=SUCCESS
    end
```

### 序列图2修复说明

#### 🔴 核心修复：TCC分布式事务

| 阶段 | 原设计 | TCC修复方案 |
|------|--------|------------|
| **Try** | 直接扣减库存和积分 | 只预留库存 + 冻结积分(HOLD)，不真正扣减 |
| **Confirm** | 无明确确认阶段 | 核销时真正扣减积分(DEBIT)，释放冻结 |
| **Cancel** | 无补偿机制 | 过期自动取消，释放库存和冻结积分 |

#### 🔧 具体修复项

| 修复项 | 原设计问题 | 修复方案 |
|--------|-----------|---------|
| **全局事务ID** | 无 | 引入 `xid` 贯穿整个分布式事务 |
| **库存预留** | 直接DECR | Lua脚本实现预留（SET reserved:xid=qty） |
| **积分冻结** | 直接扣减可用 | 先HOLD（可用→冻结），核销时再DEBIT |
| **订单状态** | 缺少中间态 | 添加 `HOLDING`(20) 表示已冻结待支付 |
| **JWT生成时机** | 事务提交前生成 | **事务提交后**生成并更新到订单 |
| **余额检查** | 读Redis缓存 | **读DB**并在事务内用 `availablePoints>=cost` 条件保证 |
| **核销幂等** | DEL+UPDATE两步 | **SET NX** 获取处理锁，事务内状态机校验 |
| **定时补偿** | 缺失 | 新增 `pt_compensation_log` + `CompensationSvc` |
| **过期处理** | 未展示 | 定时任务自动Cancel过期订单 |

#### 📝 关键SQL片段

```sql
-- 1. 库存预留Lua脚本 (Redis)
local stockKey = KEYS[1]           -- reward:{id}:stock
local reservedKey = KEYS[2]        -- reward:{id}:reserved
local userSetKey = KEYS[3]         -- reward:{id}:users
local xid = ARGV[1]                -- 全局事务ID
local userId = ARGV[2]             -- 用户ID
local qty = tonumber(ARGV[3])      -- 数量
local ttl = tonumber(ARGV[4])      -- 过期时间

-- 检查日限
if redis.call('SISMEMBER', userSetKey, userId) == 1 then
    return -1  -- 已兑换
end

-- 检查库存
local stock = tonumber(redis.call('GET', stockKey) or 0)
if stock < qty then
    return -2  -- 库存不足
end

-- 预留库存
redis.call('DECRBY', stockKey, qty)
redis.call('HSET', reservedKey, xid, qty)
redis.call('EXPIRE', reservedKey, ttl)
redis.call('SADD', userSetKey, userId)
redis.call('EXPIRE', userSetKey, 86400)

return 1  -- 成功

-- 2. 库存取消Lua脚本
local reservedKey = KEYS[1]
local stockKey = KEYS[2]
local userSetKey = KEYS[3]
local xid = ARGV[1]
local userId = ARGV[2]

local qty = redis.call('HGET', reservedKey, xid)
if qty then
    redis.call('INCRBY', stockKey, tonumber(qty))
    redis.call('HDEL', reservedKey, xid)
    redis.call('SREM', userSetKey, userId)
    return 1
end
return 0  -- 未找到预留
```

---

## 4. 补偿服务设计

```mermaid
flowchart TD
    A[CompensationSvc<br/>定时任务] --> B{扫描待补偿记录}
    B -->|pt_compensation_log<br/>status=PENDING| C[获取分布式锁]
    C --> D{获取成功?}
    D -->|否| E[跳过,下次重试]
    D -->|是| F[检查重试次数]
    F -->|>10次| G[标记为FAIL<br/>人工介入]
    F -->|≤10次| H[执行补偿动作]
    
    H --> I{动作类型}
    I -->|CANCEL_STOCK| J[调用Inv.CancelStock]
    I -->|RELEASE_POINTS| K[解冻积分]
    I -->|REVERSE_TXN| L[冲正交易]
    
    J --> M{执行结果}
    K --> M
    L --> M
    
    M -->|成功| N[更新status=SUCCESS]
    M -->|失败| O[更新retryCount+=1<br/>nextRetryTime=指数退避]
    
    N --> P[释放锁]
    O --> P
    G --> Q[告警通知]
    P --> R[结束]
    Q --> R
```

---

## 5. 监控告警清单

```yaml
# 数据一致性监控
alerts:
  - name: 库存不一致
    query: |
      SELECT rewardId 
      FROM pt_reward r
      JOIN (
        SELECT rewardId, 
               SUM(CASE WHEN status IN (PAID, USED) THEN 1 ELSE 0 END) as used_count
        FROM pt_redeem_order
        GROUP BY rewardId
      ) o ON r.id = o.rewardId
      WHERE r.stockRemaining != (r.stockTotal - o.used_count)
    severity: critical
    
  - name: 积分流水不平衡
    query: |
      SELECT userId, 
             (SUM(CASE WHEN entryType='CREDIT' THEN amount ELSE 0 END) -
              SUM(CASE WHEN entryType='DEBIT' THEN amount ELSE 0 END)) as flow_balance,
             w.availablePoints + w.frozenPoints as wallet_balance
      FROM pt_txn t
      JOIN pt_wallet w ON t.userId = w.userId
      WHERE t.status = 'COMPLETED'
      GROUP BY userId
      HAVING flow_balance != wallet_balance - initial_points
    severity: critical
    
  - name: 冻结积分异常
    query: |
      SELECT userId, frozenPoints
      FROM pt_wallet
      WHERE frozenPoints > 0
        AND userId NOT IN (
          SELECT userId FROM pt_redeem_order
          WHERE status IN (HOLDING, PAID)
        )
    severity: high
    
  - name: 长时间未完成订单
    query: |
      SELECT COUNT(*) 
      FROM pt_redeem_order
      WHERE status IN (INIT, HOLDING)
        AND createTime < NOW() - INTERVAL 10 MINUTE
    severity: warning
    
  - name: 补偿任务堆积
    query: |
      SELECT COUNT(*)
      FROM pt_compensation_log
      WHERE status = 'PENDING'
        AND retryCount > 3
    severity: warning
```

---

## 6. 幂等键规范

```yaml
# 幂等键命名规范
# 格式: {service}:{action}:{entity}:{id}[:{sub-entity}:{sub-id}][:date:{YYYYMMDD}]

keys:
  task_complete: "task:{taskCode}:user:{userId}:date:{date}:form:{formId}"
  points_earn: "earn:user:{userId}:task:{taskId}:date:{date}:{uniqueId}"
  redeem_try: "redeem:user:{userId}:reward:{rewardId}:date:{date}"
  verification: "verify:order:{orderId}:operator:{operatorId}"
  
# 过期策略
ttl:
  processing: 300      # 处理中状态保留5分钟
  done: 86400         # 完成状态保留1天
  failed_retryable: 300 # 可重试失败保留5分钟
  failed_fatal: 604800  # 不可恢复失败保留7天(排查用)
```
