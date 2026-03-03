/**
 * 测试数据工厂
 * 生成各种类型的测试数据
 */

export type UserRole = 'nurse' | 'doctor' | 'pharmacist' | 'cashier' | 'admin';

export interface UserData {
  id: number;
  username: string;
  password: string;
  realName: string;
  role: UserRole;
  roleCode: string;
  department?: string;
  phone?: string;
  email?: string;
  status: number;
  name: string; // 兼容 TestUser
}

export interface PatientData {
  id: number;
  patientId?: number; // 兼容不同 API 的字段名
  regNo: string;
  patientName: string;
  gender: number; // 1: 男, 2: 女
  genderDesc?: string;
  age: number;
  phone?: string;
  idCard?: string;
  deptId?: number;
  deptName: string;
  doctorId?: number;
  doctorName: string;
  status: number;
  statusDesc: string;
  visitDate?: string;
  visitType?: number;
  visitTypeDesc?: string;
  queueNo?: string;
  registrationFee?: number;
  regFee?: number; // 别名
  doctorTitle?: string;
}

export interface MedicineData {
  id: number;
  name: string;
  specification: string;
  unit: string;
  price: number;
  stock: number;
  category?: string;
}

export interface PrescriptionData {
  id: number;
  prescriptionNo: string;
  patientId: number;
  patientName: string;
  gender?: number;
  age?: number;
  doctorId: number;
  doctorName: string;
  status: number; // 0: 待缴费, 1: 待取药, 2: 已完成
  statusDesc: string;
  diagnosis?: string;
  medicines: MedicineItem[];
  items?: MedicineItem[]; // 别名
  totalAmount: number;
  createTime: string;
}

export interface MedicineItem {
  id?: number; // 兼容不同 API
  medicineId: number;
  medicineName: string;
  name?: string; // 别名
  specification: string;
  quantity: number;
  unit?: string;
  price?: number;
  unitPrice?: number; // 别名
  amount?: number;
  totalPrice?: number;
  stock?: number; // 兼容不同 API
  usage?: string;
  frequency?: string;
  dosage?: string;
}

export interface BillData {
  id: number;
  billNo: string;
  patientId: number;
  patientName: string;
  gender?: number;
  age?: number;
  amount: number;
  paidAmount: number;
  payableAmount?: number;
  discountAmount?: number;
  status: number; // 0: 待支付, 1: 已支付, 2: 已退款
  statusDesc: string;
  createTime: string;
  payTime?: string;
  items: BillItem[];
}

export interface BillItem {
  itemName: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

/**
 * 患者数据工厂
 */
export const PatientFactory = {
  /**
   * 创建单个患者
   */
  create(overrides: Partial<PatientData> = {}): PatientData {
    const id = overrides.id ?? Math.floor(Math.random() * 10000);
    const timestamp = Date.now().toString().slice(-6);

    return {
      id,
      regNo: `REG${timestamp}${id.toString().padStart(4, '0')}`,
      patientName: `患者${timestamp}`,
      gender: Math.random() > 0.5 ? 1 : 2,
      age: Math.floor(Math.random() * 60) + 18,
      phone: `138${timestamp}${id.toString().padStart(4, '0')}`,
      deptName: '内科',
      doctorName: '李医生',
      status: 0,
      statusDesc: '待就诊',
      queueNo: `A${id.toString().padStart(3, '0')}`,
      registrationFee: 50,
      ...overrides,
    };
  },

  /**
   * 创建多个患者
   */
  createMany(count: number, overrides: Partial<PatientData> = {}): PatientData[] {
    return Array.from({ length: count }, (_, i) =>
      this.create({ ...overrides, id: i + 1 })
    );
  },

  /**
   * 创建不同状态的患者
   */
  createWithStatus(status: 'waiting' | 'in_progress' | 'completed'): PatientData {
    const statusMap = {
      waiting: { status: 0, statusDesc: '待就诊' },
      in_progress: { status: 1, statusDesc: '就诊中' },
      completed: { status: 2, statusDesc: '已完成' },
    };

    return this.create(statusMap[status]);
  },
};

/**
 * 药品数据工厂
 */
export const MedicineFactory = {
  /**
   * 创建单个药品
   */
  create(overrides: Partial<MedicineData> = {}): MedicineData {
    const id = overrides.id ?? Math.floor(Math.random() * 1000);
    const medicines = [
      { name: '阿莫西林胶囊', spec: '0.25g*24粒', unit: '盒', price: 15.5 },
      { name: '布洛芬缓释胶囊', spec: '0.3g*20粒', unit: '盒', price: 18.0 },
      { name: '感冒灵颗粒', spec: '10g*9袋', unit: '盒', price: 12.5 },
      { name: '维生素C片', spec: '100mg*100片', unit: '瓶', price: 8.0 },
      { name: '奥美拉唑肠溶胶囊', spec: '20mg*14粒', unit: '盒', price: 25.0 },
    ];

    const medicine = medicines[id % medicines.length];

    return {
      id,
      name: medicine.name,
      specification: medicine.spec,
      unit: medicine.unit,
      price: medicine.price,
      stock: Math.floor(Math.random() * 100) + 50,
      category: '西药',
      ...overrides,
    };
  },

  /**
   * 创建多个药品
   */
  createMany(count: number): MedicineData[] {
    return Array.from({ length: count }, (_, i) =>
      this.create({ id: i + 1 })
    );
  },
};

/**
 * 处方数据工厂
 */
export const PrescriptionFactory = {
  /**
   * 创建单个处方
   */
  create(overrides: Partial<PrescriptionData> = {}): PrescriptionData {
    const id = overrides.id ?? Math.floor(Math.random() * 10000);
    const timestamp = Date.now().toString().slice(-6);
    const medicines = overrides.medicines ?? MedicineFactory.createMany(2).map((m, i) => ({
      medicineId: m.id,
      medicineName: m.name,
      specification: m.specification,
      quantity: i + 1,
      unit: m.unit,
      price: m.price,
      amount: m.price * (i + 1),
    }));

    const totalAmount = medicines.reduce((sum, m) => sum + (m.amount ?? 0), 0);

    return {
      id,
      prescriptionNo: `P${timestamp}${id.toString().padStart(4, '0')}`,
      patientId: 1,
      patientName: '张三',
      doctorId: 1,
      doctorName: '李医生',
      status: 1,
      statusDesc: '待取药',
      medicines,
      totalAmount,
      createTime: new Date().toISOString(),
      ...overrides,
    };
  },

  /**
   * 创建多个处方
   */
  createMany(count: number): PrescriptionData[] {
    return Array.from({ length: count }, (_, i) =>
      this.create({ id: i + 1 })
    );
  },

  /**
   * 创建不同状态的处方
   */
  createWithStatus(status: 'pending_payment' | 'pending_dispense' | 'completed'): PrescriptionData {
    const statusMap = {
      pending_payment: { status: 0, statusDesc: '待缴费' },
      pending_dispense: { status: 1, statusDesc: '待取药' },
      completed: { status: 2, statusDesc: '已完成' },
    };

    return this.create(statusMap[status]);
  },
};

/**
 * 病历数据工厂
 */
export const MedicalRecordFactory = {
  /**
   * 创建单个病历
   */
  create(overrides: Partial<{
    id: number;
    recordNo: string;
    patientId: number;
    patientName: string;
    chiefComplaint: string;
    presentIllness: string;
    pastHistory: string;
    diagnosis: string;
    treatment: string;
    doctorId: number;
    doctorName: string;
    createTime: string;
  }> = {}) {
    const id = overrides.id ?? Math.floor(Math.random() * 10000);
    const timestamp = Date.now().toString().slice(-6);

    return {
      id,
      recordNo: `MR${timestamp}${id.toString().padStart(4, '0')}`,
      patientId: 1,
      patientName: '张三',
      chiefComplaint: '头痛、发热3天',
      presentIllness: '患者3天前开始出现头痛，伴有发热，最高体温38.5℃，无恶心、呕吐...',
      pastHistory: '无特殊病史',
      diagnosis: '上呼吸道感染',
      treatment: '1. 休息，多饮水\n2. 口服药物治疗\n3. 3天后复诊',
      doctorId: 1,
      doctorName: '李医生',
      createTime: new Date().toISOString(),
      ...overrides,
    };
  },

  /**
   * 创建多个病历
   */
  createMany(count: number) {
    return Array.from({ length: count }, (_, i) =>
      this.create({ id: i + 1 })
    );
  },
};

/**
 * 收费数据工厂
 */
export const PaymentFactory = {
  /**
   * 创建支付记录
   */
  create(overrides: Partial<{
    id: number;
    paymentNo: string;
    billNo: string;
    patientId: number;
    patientName: string;
    amount: number;
    method: string;
    status: string;
    receiptNo: string;
    createTime: string;
  }> = {}) {
    const id = overrides.id ?? Math.floor(Math.random() * 10000);
    const timestamp = Date.now().toString().slice(-6);

    return {
      id,
      paymentNo: `PAY${timestamp}${id.toString().padStart(4, '0')}`,
      billNo: `B${timestamp}${id.toString().padStart(4, '0')}`,
      patientId: 1,
      patientName: '张三',
      amount: 150.00,
      method: '现金',
      status: 'success',
      receiptNo: `R${timestamp}${id.toString().padStart(4, '0')}`,
      createTime: new Date().toISOString(),
      ...overrides,
    };
  },

  /**
   * 创建多个支付记录
   */
  createMany(count: number) {
    return Array.from({ length: count }, (_, i) =>
      this.create({ id: i + 1 })
    );
  },
};

/**
 * 库存数据工厂
 */
export const InventoryFactory = {
  /**
   * 创建库存记录
   */
  create(overrides: Partial<{
    id: number;
    medicineId: number;
    name: string;
    specification: string;
    stock: number;
    minStock: number;
    maxStock: number;
    unit: string;
    status: string;
  }> = {}) {
    const id = overrides.id ?? Math.floor(Math.random() * 1000);
    const medicines = [
      { name: '阿莫西林胶囊', spec: '0.25g*24粒', unit: '盒' },
      { name: '布洛芬缓释胶囊', spec: '0.3g*20粒', unit: '盒' },
      { name: '感冒灵颗粒', spec: '10g*9袋', unit: '盒' },
    ];

    const medicine = medicines[id % medicines.length];
    const stock = Math.floor(Math.random() * 100);

    return {
      id,
      medicineId: id,
      name: medicine.name,
      specification: medicine.spec,
      stock,
      minStock: 10,
      maxStock: 200,
      unit: medicine.unit,
      status: stock < 10 ? 'low_stock' : 'normal',
      ...overrides,
    };
  },

  /**
   * 创建多个库存记录
   */
  createMany(count: number) {
    return Array.from({ length: count }, (_, i) =>
      this.create({ id: i + 1 })
    );
  },

  /**
   * 创建低库存记录
   */
  createLowStock() {
    return this.create({ stock: 5, minStock: 10, status: 'low_stock' });
  },
};

/**
 * 账单数据工厂
 */
export const BillFactory = {
  /**
   * 创建单个账单
   */
  create(overrides: Partial<BillData> = {}): BillData {
    const id = overrides.id ?? Math.floor(Math.random() * 10000);
    const timestamp = Date.now().toString().slice(-6);
    const items: BillItem[] = overrides.items ?? [
      { itemName: '挂号费', quantity: 1, unitPrice: 50, amount: 50 },
      { itemName: '诊疗费', quantity: 1, unitPrice: 30, amount: 30 },
    ];

    const amount = items.reduce((sum, item) => sum + item.amount, 0);

    return {
      id,
      billNo: `B${timestamp}${id.toString().padStart(4, '0')}`,
      patientId: 1,
      patientName: '张三',
      amount,
      paidAmount: amount,
      status: 1,
      statusDesc: '已支付',
      createTime: new Date().toISOString(),
      items,
      ...overrides,
    };
  },

  /**
   * 创建多个账单
   */
  createMany(count: number): BillData[] {
    return Array.from({ length: count }, (_, i) =>
      this.create({ id: i + 1 })
    );
  },
};

/**
 * 用户数据工厂
 */
export const UserFactory = {
  /**
   * 创建单个用户
   */
  create(overrides: Partial<UserData> = {}): UserData {
    const id = overrides.id ?? Math.floor(Math.random() * 10000);
    const timestamp = Date.now().toString().slice(-6);

    return {
      id,
      username: `user${timestamp}`,
      password: '__E2E_PASSWORD__',
      realName: `用户${timestamp}`,
      name: `用户${timestamp}`,
      role: 'nurse',
      roleCode: 'NURSE',
      department: '内科',
      phone: `138${timestamp}`,
      email: `user${timestamp}@example.com`,
      status: 1,
      ...overrides,
    };
  },

  /**
   * 创建多个用户
   */
  createMany(count: number, overrides: Partial<UserData> = {}): UserData[] {
    return Array.from({ length: count }, (_, i) =>
      this.create({ ...overrides, id: i + 1 })
    );
  },

  /**
   * 创建特定角色的用户
   */
  createWithRole(roleCode: 'NURSE' | 'DOCTOR' | 'PHARMACIST' | 'CASHIER' | 'ADMIN'): UserData {
    const roleMap: Record<string, { role: UserRole; department: string }> = {
      NURSE: { role: 'nurse', department: '门诊部' },
      DOCTOR: { role: 'doctor', department: '内科' },
      PHARMACIST: { role: 'pharmacist', department: '药房' },
      CASHIER: { role: 'cashier', department: '收费处' },
      ADMIN: { role: 'admin', department: '信息科' },
    };

    const roleInfo = roleMap[roleCode];
    return this.create({
      role: roleInfo.role,
      roleCode: roleCode,
      department: roleInfo.department,
    });
  },

  /**
   * 创建护士用户
   */
  createNurse(overrides: Partial<UserData> = {}): UserData {
    return this.createWithRole('NURSE');
  },

  /**
   * 创建医生用户
   */
  createDoctor(overrides: Partial<UserData> = {}): UserData {
    return this.createWithRole('DOCTOR');
  },

  /**
   * 创建药师用户
   */
  createPharmacist(overrides: Partial<UserData> = {}): UserData {
    return this.createWithRole('PHARMACIST');
  },

  /**
   * 创建收费员用户
   */
  createCashier(overrides: Partial<UserData> = {}): UserData {
    return this.createWithRole('CASHIER');
  },

  /**
   * 创建管理员用户
   */
  createAdmin(overrides: Partial<UserData> = {}): UserData {
    return this.createWithRole('ADMIN');
  },
};
