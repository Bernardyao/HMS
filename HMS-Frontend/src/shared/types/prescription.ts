export enum PrescriptionStatus {
  DRAFT = 0,
  ISSUED = 1,
  REVIEWED = 2,
  DISPENSED = 3,
  REFUNDED = 4,
  PAID = 5,
}

export const PRESCRIPTION_STATUS_LABEL: Record<PrescriptionStatus, string> = {
  [PrescriptionStatus.DRAFT]: '草稿',
  [PrescriptionStatus.ISSUED]: '已开方',
  [PrescriptionStatus.REVIEWED]: '已审核',
  [PrescriptionStatus.DISPENSED]: '已发药',
  [PrescriptionStatus.REFUNDED]: '已退药',
  [PrescriptionStatus.PAID]: '已缴费',
};
