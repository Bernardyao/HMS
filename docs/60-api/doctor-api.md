Status: archived
Owner: TBD
Last updated: 2026-02-12
Scope: frontend

本文件为历史接口说明，认证与会话口径可能过期；以仓库根目录的 BACKEND_API_INVENTORY.md 与实际实现为准。

# 医生工作站后端接口文档

## 接口基地址
```
http://localhost:8080/api
```

## 认证方式
所有接口需要在请求头中携带 JWT Token：
```
Authorization: Bearer {token}
```

## 医生工作站接口列表

### 1. 候诊列表

#### 查询今日候诊列表
```http
GET /doctor/waiting-list?showAll=false
```

**请求参数：**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| showAll | boolean | 否 | false=个人视图(默认), true=科室视图 |

**响应示例：**
```json
{
  "code": 200,
  "message": "查询成功（个人视图），共3位候诊患者",
  "data": [
    {
      "id": 1,
      "regNo": "REG20231201001",
      "patientId": 1,
      "patientName": "张三",
      "gender": 1,
      "age": 35,
      "queueNo": "A001",
      "status": 0,
      "statusDesc": "待就诊",
      "deptName": "内科",
      "doctorName": "王医生"
    }
  ]
}
```

---

### 2. 就诊状态管理

#### 更新就诊状态
```http
PUT /doctor/registrations/{id}/status?status={status}
```

**路径参数：**
| 参数名 | 类型 | 说明 |
|--------|------|------|
| id | Long | 挂号记录ID |

**查询参数：**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| status | Short | 是 | 状态码：0=待就诊, 1=已就诊, 5=就诊中 |

**响应示例：**
```json
{
  "code": 200,
  "message": "状态更新成功: 已就诊",
  "data": null
}
```

---

### 3. 患者信息

#### 查询患者详情
```http
GET /doctor/patients/{id}
```

**路径参数：**
| 参数名 | 类型 | 说明 |
|--------|------|------|
| id | Long | 患者ID |

**响应示例：**
```json
{
  "code": 200,
  "message": "查询患者信息成功",
  "data": {
    "patientId": 1,
    "name": "张三",
    "gender": 1,
    "genderDesc": "男",
    "age": 35,
    "phone": "138****5678",
    "idCard": "320***********1234",
    "allergyHistory": "青霉素过敏",
    "medicalHistory": "高血压3年"
  }
}
```

---

### 4. 病历管理

#### 保存或更新病历
```http
POST /doctor/medical-records/save
```

**请求体：**
```json
{
  "registrationId": 1,
  "patientId": 1,
  "chiefComplaint": "头痛、发热3天",
  "presentIllness": "患者3天前开始出现头痛...",
  "pastHistory": "无高血压、糖尿病等慢性病史",
  "physicalExam": "体温38.2℃，血压120/80mmHg...",
  "diagnosis": "上呼吸道感染",
  "treatment": "1. 阿莫西林胶囊..."
}
```

**字段说明：**
| 字段名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| registrationId | Long | 是 | 挂号单ID |
| patientId | Long | 是 | 患者ID |
| chiefComplaint | String | 是 | 主诉 |
| presentIllness | String | 否 | 现病史 |
| pastHistory | String | 否 | 既往史 |
| physicalExam | String | 否 | 体格检查 |
| diagnosis | String | 是 | 诊断 |
| treatment | String | 是 | 治疗方案 |

---

#### 根据挂号单查询病历
```http
GET /doctor/medical-records/by-registration/{registrationId}
```

**响应示例：**
```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "recordId": 1,
    "registrationId": 1,
    "patientId": 1,
    "patientName": "张三",
    "chiefComplaint": "头痛、发热3天",
    "diagnosis": "上呼吸道感染",
    "treatment": "...",
    "doctorName": "王医生",
    "visitDate": "2024-01-15",
    "createdAt": "2024-01-15T10:30:00"
  }
}
```

---

#### 提交病历
```http
POST /doctor/medical-records/{id}/submit
```

**说明：** 将草稿状态的病历提交为正式病历，提交后不可修改。

---

### 5. 处方管理

#### 创建处方
```http
POST /doctor/prescriptions/create
```

**请求体：**
```json
{
  "registrationId": 1,
  "diagnosis": "上呼吸道感染",
  "items": [
    {
      "medicineId": 1,
      "quantity": 3,
      "dosage": "每日3次，每次1粒，饭后服用"
    }
  ]
}
```

**字段说明：**
| 字段名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| registrationId | Long | 是 | 挂号单ID |
| diagnosis | String | 是 | 诊断 |
| items | Array | 是 | 药品列表 |
| items[].medicineId | Long | 是 | 药品ID |
| items[].quantity | Integer | 是 | 数量 |
| items[].dosage | String | 否 | 用法用量 |

---

### 6. 药品查询（公共接口）

#### 查询药品列表
```http
GET /common/medicines?keyword={keyword}
```

**请求参数：**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| keyword | String | 否 | 关键字（名称/编码） |
| category | String | 否 | 药品分类 |
| isPrescription | Short | 否 | 是否处方药：0=否, 1=是 |
| inStock | Boolean | 否 | 是否只显示有货 |

**响应示例：**
```json
{
  "code": 200,
  "message": "查询成功，共 10 条记录",
  "data": {
    "content": [
      {
        "id": 1,
        "name": "阿莫西林胶囊",
        "specification": "0.25g*24粒",
        "unit": "盒",
        "price": 25.50,
        "stock": 100,
        "manufacturer": "某某制药"
      }
    ],
    "totalElements": 10
  }
}
```

---

## 状态码说明

### 挂号状态 (RegStatusEnum)
| 状态码 | 说明 |
|--------|------|
| 0 | 待就诊 |
| 1 | 已就诊 |
| 2 | 已取消 |
| 3 | 已退号 |
| 5 | 就诊中 |

### 处方状态
| 状态码 | 说明 |
|--------|------|
| 0 | 草稿 |
| 1 | 已提交 |
| 2 | 已审核 |
| 3 | 已缴费 |

---

## 角色权限

| 接口 | 所需角色 |
|------|---------|
| 医生工作站接口 | DOCTOR, ADMIN |
| 公共接口 | 任意已认证用户 |

---

## 测试账号

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 护士 | nurse001 | *** |
| 医生 | doctor001 | *** |
| 药师 | pharmacist001 | *** |
| 收费员 | cashier001 | *** |
| 管理员 | admin | *** |

密码通过环境变量/CI Secret 注入，本仓库不提供明文口令。
