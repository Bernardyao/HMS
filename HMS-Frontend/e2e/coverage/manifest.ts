export type CoverageItem = {
  id: string
  name: string
  weight: number
}

export type CoverageManifest = {
  pages: CoverageItem[]
  journeys: CoverageItem[]
}

export const manifest: CoverageManifest = {
  pages: [
    { id: 'P_LOGIN', name: '/login', weight: 1 },
    { id: 'P_NURSE_HOME', name: '/nurse', weight: 2 },
    { id: 'P_NURSE_REG_NEW', name: '/nurse/registration/new', weight: 3 },
    { id: 'P_DOCTOR_HOME', name: '/doctor', weight: 3 },
    { id: 'P_DOCTOR_RECORDS', name: '/doctor/records', weight: 2 },
    { id: 'P_PHARMACIST_HOME', name: '/pharmacist', weight: 2 },
    { id: 'P_CASHIER_HOME', name: '/cashier', weight: 2 },
    { id: 'P_CASHIER_SETTLEMENT', name: '/cashier/settlement', weight: 3 },
    { id: 'P_ADMIN_HOME', name: '/admin', weight: 2 },
    { id: 'P_ADMIN_USERS', name: '/admin/users', weight: 2 },
    { id: 'P_ADMIN_AUDIT', name: '/admin/audit-logs', weight: 1 },
    { id: 'P_ADMIN_REPORTS', name: '/admin/reports', weight: 1 },
  ],
  journeys: [
    { id: 'J_LOGIN', name: '登录成功', weight: 3 },
    { id: 'J_NURSE_CREATE_REG', name: '护士-现场挂号', weight: 5 },
    { id: 'J_NURSE_PATIENT_SEARCH', name: '护士-患者查询', weight: 3 },
    { id: 'J_DOCTOR_VISIT', name: '医生-接诊并保存病历', weight: 5 },
    { id: 'J_CASHIER_SETTLEMENT', name: '收费-结算收费', weight: 5 },
    { id: 'J_PHARMACIST_DISPENSE', name: '药师-待发药列表', weight: 3 },
    { id: 'J_ADMIN_USERS', name: '管理员-用户管理可用', weight: 4 },
  ],
}
