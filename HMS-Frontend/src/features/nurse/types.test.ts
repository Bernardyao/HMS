import { describe, it, expect } from 'vitest';
import { 
  NurseRegistrationVO, 
  PatientSearchVO, 
  RegistrationDTO, 
  RegistrationVO 
} from './types';

describe('护士工作站类型定义', () => {
  describe('NurseRegistrationVO', () => {
    it('应该符合今日挂号列表的数据结构', () => {
      const registration: NurseRegistrationVO = {
        id: 1,
        regNo: 'REG20250101001',
        patientId: 1,
        patientName: '张三',
        genderDesc: '男',
        age: 30,
        deptId: 1,
        deptName: '内科',
        doctorId: 1,
        doctorName: '张医生',
        visitDate: '2025-01-01',
        visitType: 1,
        visitTypeDesc: '初诊',
        status: 0,
        statusDesc: '待就诊',
        queueNo: 'A001',
        registrationFee: 20,
      };

      expect(registration.id).toBeTypeOf('number');
      expect(registration.patientName).toBeTypeOf('string');
      expect(registration.genderDesc).toBeTypeOf('string');
    });
  });

  describe('PatientSearchVO', () => {
    it('应该符合患者搜索的数据结构', () => {
      const patient: PatientSearchVO = {
        patientId: 1,
        patientNo: 'P001',
        name: '张三',
        gender: 1,
        age: 30,
        phone: '13800138000',
        idCard: '110101199001011001',
      };

      expect(patient.patientNo).toMatch(/^P\d+/);
      expect(patient.phone).toHaveLength(11);
      expect(patient.idCard).toHaveLength(18);
    });
  });

  describe('RegistrationDTO', () => {
    it('应该符合挂号请求的数据结构', () => {
      const dto: RegistrationDTO = {
        patientName: '张三',
        idCard: '110101199001011001',
        gender: 1,
        age: 34,
        phone: '13912345678',
        deptId: 1,
        doctorId: 1,
        regFee: 20,
        paymentMethod: 3,
      };

      expect(dto.gender).toBeGreaterThanOrEqual(0);
      expect(dto.gender).toBeLessThanOrEqual(2);
      expect(dto.age).toBeGreaterThan(0);
      expect(dto.age).toBeLessThan(150);
      expect(dto.paymentMethod).toBeGreaterThanOrEqual(1);
      expect(dto.paymentMethod).toBeLessThanOrEqual(5);
    });

    it('应该支持不带支付方式的DTO（延后支付）', () => {
      const dto: RegistrationDTO = {
        patientName: '李四',
        idCard: '110101199001011002',
        gender: 0,
        age: 28,
        phone: '13912345679',
        deptId: 2,
        doctorId: 2,
        regFee: 30,
      };

      expect(dto.paymentMethod).toBeUndefined();
    });
  });

  describe('RegistrationVO', () => {
    it('应该符合挂号返回的数据结构', () => {
      const vo: RegistrationVO = {
        id: 1,
        regNo: 'REG20250101001',
        patientId: 1,
        patientName: '张三',
        deptName: '内科',
        doctorName: '张医生',
        visitDate: '2025-01-01',
        queueNo: 'A001',
        registrationFee: 20,
        status: 0,
        statusDesc: '待就诊',
        createdAt: '2025-01-01T08:30:00',
      };

      expect(vo.regNo).toMatch(/^REG/);
      expect(vo.queueNo).toBeTypeOf('string');
      expect(vo.createdAt).toBeTypeOf('string');
    });
  });
});
