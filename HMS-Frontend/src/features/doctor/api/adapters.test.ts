import { describe, it, expect } from 'vitest';
import {
  adaptWaitingRegistrationVO,
  adaptWaitingRegistrationList,
  adaptPatientDetailVO,
  adaptMedicalRecordVO,
  adaptMedicineVO,
} from './adapters';

describe('医生工作站 Adapter', () => {
  describe('adaptWaitingRegistrationVO', () => {
    it('应该正确适配候诊数据', () => {
      const backendData = {
        id: 1,
        regNo: 'REG001',
        patientId: 100,
        patientName: '张三',
        gender: 1,
        age: 30,
        deptId: 1,
        deptName: '内科',
        doctorId: 10,
        doctorName: '王医生',
        status: 0,
        statusDesc: '待就诊',
        visitDate: '2024-01-15',
        queueNo: 'A001',
        registrationFee: 20,
      };

      const result = adaptWaitingRegistrationVO(backendData);

      expect(result.id).toBe(1);
      expect(result.patientName).toBe('张三');
      expect(result.gender).toBe(1);
      expect(result.statusDesc).toBe('待就诊');
    });

    it('应该处理字段别名', () => {
      const backendData = {
        registrationId: 1,  // 别名 id
        patientName: '李四',
        departmentName: '外科',  // 别名 deptName
        statusName: '已就诊',  // 别名 statusDesc
      };

      const result = adaptWaitingRegistrationVO(backendData);

      expect(result.id).toBe(1);
      expect(result.deptName).toBe('外科');
      expect(result.statusDesc).toBe('已就诊');
    });

    it('应该提供默认值', () => {
      const backendData = {};

      const result = adaptWaitingRegistrationVO(backendData);

      expect(result.id).toBe(0);
      expect(result.patientName).toBe('');
      expect(result.status).toBe(0);
    });
  });

  describe('adaptWaitingRegistrationList', () => {
    it('应该正确适配数组', () => {
      const list = [
        { id: 1, patientName: '张三' },
        { id: 2, patientName: '李四' },
      ];

      const result = adaptWaitingRegistrationList(list);

      expect(result).toHaveLength(2);
      expect(result[0].patientName).toBe('张三');
      expect(result[1].patientName).toBe('李四');
    });

    it('应该处理非数组数据', () => {
      const result = adaptWaitingRegistrationList(null);

      expect(result).toEqual([]);
    });
  });

  describe('adaptPatientDetailVO', () => {
    it('应该正确适配患者详情', () => {
      const backendData = {
        patientId: 1,
        name: '张三',
        gender: 1,
        genderDesc: '男',
        age: 35,
        phone: '13800138000',
        idCard: '110101199001011001',
        allergyHistory: '青霉素过敏',
        medicalHistory: '高血压',
      };

      const result = adaptPatientDetailVO(backendData);

      expect(result.patientId).toBe(1);
      expect(result.name).toBe('张三');
      expect(result.genderDesc).toBe('男');
      expect(result.allergyHistory).toBe('青霉素过敏');
    });

    it('应该处理字段别名', () => {
      const backendData = {
        genderText: '女',  // 别名 genderDesc
        allergy: '无',  // 别名 allergyHistory
      };

      const result = adaptPatientDetailVO(backendData);

      expect(result.genderDesc).toBe('女');
      expect(result.allergyHistory).toBe('无');
    });
  });

  describe('adaptMedicalRecordVO', () => {
    it('应该正确适配病历', () => {
      const backendData = {
        recordId: 1,
        registrationId: 100,
        patientId: 50,
        patientName: '张三',
        chiefComplaint: '头痛',
        presentIllness: '头痛3天',
        pastHistory: '无',
        physicalExam: '正常',
        diagnosis: '感冒',
        treatment: '休息',
        doctorId: 10,
        doctorName: '王医生',
        visitDate: '2024-01-15',
        createdAt: '2024-01-15T10:00:00',
      };

      const result = adaptMedicalRecordVO(backendData);

      expect(result.recordId).toBe(1);
      expect(result.chiefComplaint).toBe('头痛');
      expect(result.diagnosis).toBe('感冒');
    });

    it('应该处理字段别名', () => {
      const backendData = {
        id: 1,  // 别名 recordId
        presentIllnessHistory: '发热',  // 别名 presentIllness
        pastMedicalHistory: '无',  // 别名 pastHistory
        physicalExamination: '正常',  // 别名 physicalExam
        treatmentPlan: '用药',  // 别名 treatment
      };

      const result = adaptMedicalRecordVO(backendData);

      expect(result.recordId).toBe(1);
      expect(result.presentIllness).toBe('发热');
      expect(result.pastHistory).toBe('无');
      expect(result.physicalExam).toBe('正常');
      expect(result.treatment).toBe('用药');
    });
  });

  describe('adaptMedicineVO', () => {
    it('应该正确适配药品', () => {
      const backendData = {
        id: 1,
        name: '阿莫西林',
        specification: '0.5g',
        unit: '盒',
        price: 25.5,
        stock: 100,
        usage: '口服',
      };

      const result = adaptMedicineVO(backendData);

      expect(result.id).toBe(1);
      expect(result.name).toBe('阿莫西林');
      expect(result.price).toBe(25.5);
      expect(result.stock).toBe(100);
    });
  });
});
