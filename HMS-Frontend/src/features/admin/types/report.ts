/**
 * 报表统计相关类型定义
 */

// 时间维度
export type ReportTimeDimension = 'DAILY' | 'WEEKLY' | 'MONTHLY';

// 时间序列数据
export interface TimeSeriesData {
  date: string;
  value: number;
}

// 挂号统计报表
export interface RegistrationReportVO {
  data: TimeSeriesData[];
  total: number;
  average: number;
}

// 支付方式统计
export interface PaymentMethodStats {
  method: string;
  percentage: number;
  amount: number;
}

// 收费统计报表
export interface ChargeReportVO {
  data: TimeSeriesData[];
  totalAmount: number;
  averageAmount: number;
  paymentMethodDistribution: PaymentMethodStats[];
}

// 科室就诊统计
export interface DepartmentVisitStatsVO {
  departmentId: number;
  departmentName: string;
  visitCount: number;
  percentage: number;
}

// 医生就诊统计
export interface DoctorVisitStatsVO {
  doctorId: number;
  doctorName: string;
  title: string;
  departmentName: string;
  visitCount: number;
}

// 药品使用统计项
export interface MedicineUsageStats {
  medicineId: number;
  medicineName: string;
  category: string;
  quantity: number;
  amount: number;
}

// 药品使用统计报表
export interface MedicineUsageReportVO {
  topMedicines: MedicineUsageStats[];
  totalQuantity: number;
  totalAmount: number;
}

// 对账明细项
export interface ReconciliationItem {
  registrationNo: string;
  patientName: string;
  chargeAmount: number;
  dispenseAmount: number;
  reconciled: boolean;
}

// 财务对账报表
export interface FinanceReconciliationVO {
  date: string;
  totalCharges: number;
  totalChargeAmount: number;
  totalDispensed: number;
  totalDispenseAmount: number;
  difference: number;
  reconciliationRate: number;
  details: ReconciliationItem[];
}

// 科室统计数据
export interface DepartmentStats {
  departmentName: string;
  count: number;
  percentage: number;
}

// 时段分布统计
export interface TimeDistribution {
  timeSlot: string;
  count: number;
}

// 运营总览报表
export interface OperationOverviewVO {
  totalRegistrations: number;
  totalVisits: number;
  totalCharges: number;
  totalPrescriptions: number;
  newPatients: number;
  registrationGrowth: number;
  chargeGrowth: number;
  visitGrowth: number;
  departmentDistribution: DepartmentStats[];
  timeDistribution: TimeDistribution[];
}

// 报表查询参数
export interface ReportQueryParams {
  startDate: string;
  endDate: string;
  dimension?: ReportTimeDimension;
}

// 财务对账查询参数
export interface FinanceReconciliationParams {
  date: string;
}

// 药品使用查询参数
export interface MedicineUsageParams {
  startDate: string;
  endDate: string;
  topN?: number;
}
