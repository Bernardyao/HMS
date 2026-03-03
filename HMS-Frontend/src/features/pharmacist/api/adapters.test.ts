import { describe, it, expect } from 'vitest';
import {
  adaptPendingPrescriptionList,
  adaptPendingPrescriptionVO,
  adaptPrescriptionItemVO,
  adaptMedicineInventoryList,
  adaptMedicineInventoryVO,
  adaptMedicineStatsVO,
} from './adapters';


describe('药师工作站 Adapter', () => {
  describe('adaptPendingPrescriptionList', () => {
    it('应该正确适配待发药处方列表', () => {
      const mockData = [
        {
          id: 1,
          prescriptionNo: 'RX2024001',
          patientId: 101,
          patientName: '张三',
          gender: 1,
          age: 30,
          diagnosis: '感冒',
          doctorId: 201,
          doctorName: '李医生',
          deptName: '内科',
          items: [],
          totalAmount: 150.5,
          status: 3,
          statusDesc: '已缴费',
          createdAt: '2024-01-15T10:00:00Z',
        },
      ];

      const result = adaptPendingPrescriptionList(mockData);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(1);
      expect(result[0].patientName).toBe('张三');
      expect(result[0].status).toBe(3);
    });

    it('应该处理空数组', () => {
      const result = adaptPendingPrescriptionList([]);
      expect(result).toEqual([]);
    });

    it('应该处理非数组数据', () => {
      const result = adaptPendingPrescriptionList(null);
      expect(result).toEqual([]);
    });

    it('应该处理 undefined', () => {
      const result = adaptPendingPrescriptionList(undefined);
      expect(result).toEqual([]);
    });
  });

  describe('adaptPendingPrescriptionVO', () => {
    it('应该正确适配单个处方', () => {
      const mockData = {
        id: 1,
        prescriptionNo: 'RX2024001',
        patientId: 101,
        patientName: '张三',
        gender: 1,
        age: 30,
        diagnosis: '上呼吸道感染',
        doctorId: 201,
        doctorName: '李医生',
        deptName: '内科',
        items: [
          {
            id: 1,
            medicineId: 1001,
            medicineName: '阿莫西林',
            specification: '0.5g*24粒',
            unit: '盒',
            unitPrice: 25.5,
            quantity: 2,
            totalPrice: 51.0,
            dosage: '每日3次，每次1粒',
            stock: 100,
          },
        ],
        totalAmount: 51.0,
        status: 3,
        statusDesc: '已缴费',
        createdAt: '2024-01-15T10:00:00Z',
        paidAt: '2024-01-15T10:30:00Z',
      };

      const result = adaptPendingPrescriptionVO(mockData);

      expect(result.id).toBe(1);
      expect(result.patientName).toBe('张三');
      expect(result.items).toHaveLength(1);
      expect(result.items[0].medicineName).toBe('阿莫西林');
    });

    it('应该处理缺失字段的情况', () => {
      const mockData = {
        id: 1,
        prescriptionNo: 'RX2024001',
      };

      const result = adaptPendingPrescriptionVO(mockData);

      expect(result.id).toBe(1);
      expect(result.patientName).toBe('未知患者');
      expect(result.items).toEqual([]);
      expect(result.totalAmount).toBe(0);
    });

    it('应该处理 null 数据', () => {
      const result = adaptPendingPrescriptionVO(null);

      expect(result.id).toBe(0);
      expect(result.patientName).toBe('未知患者');
    });
  });

  describe('adaptPrescriptionItemVO', () => {
    it('应该正确适配药品项', () => {
      const mockData = {
        id: 1,
        medicineId: 1001,
        medicineName: '阿莫西林',
        specification: '0.5g*24粒',
        unit: '盒',
        unitPrice: 25.5,
        quantity: 2,
        totalPrice: 51.0,
        dosage: '每日3次，每次1粒',
        stock: 100,
      };

      const result = adaptPrescriptionItemVO(mockData);

      expect(result.id).toBe(1);
      expect(result.medicineName).toBe('阿莫西林');
      expect(result.totalPrice).toBe(51.0);
    });

    it('应该计算缺失的 totalPrice', () => {
      const mockData = {
        id: 1,
        medicineId: 1001,
        unitPrice: 25.5,
        quantity: 2,
        // totalPrice 缺失
      };

      const result = adaptPrescriptionItemVO(mockData);

      expect(result.totalPrice).toBe(51.0);
    });

    it('应该处理 null 数据', () => {
      const result = adaptPrescriptionItemVO(null);

      expect(result.id).toBe(0);
      expect(result.medicineName).toBe('未知药品');
    });
  });

  describe('adaptMedicineInventoryList', () => {
    it('应该正确适配库存列表', () => {
      const mockData = [
        {
          id: 1,
          name: '阿莫西林',
          specification: '0.5g*24粒',
          unit: '盒',
          manufacturer: 'XX制药',
          price: 25.5,
          stock: 100,
          stockThreshold: 20,
        },
      ];

      const result = adaptMedicineInventoryList(mockData);

      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('阿莫西林');
      expect(result[0].isLowStock).toBe(false);
    });

    it('应该处理空数组', () => {
      const result = adaptMedicineInventoryList([]);
      expect(result).toEqual([]);
    });

    it('应该处理非数组数据', () => {
      const result = adaptMedicineInventoryList('invalid');
      expect(result).toEqual([]);
    });
  });

  describe('adaptMedicineInventoryVO', () => {
    it('应该正确识别库存充足', () => {
      const mockData = {
        id: 1,
        name: '阿莫西林',
        stock: 100,
        stockThreshold: 20,
      };

      const result = adaptMedicineInventoryVO(mockData);

      expect(result.stock).toBe(100);
      expect(result.isLowStock).toBe(false);
    });

    it('应该正确识别库存不足', () => {
      const mockData = {
        id: 1,
        name: '阿莫西林',
        stock: 10,
        stockThreshold: 20,
      };

      const result = adaptMedicineInventoryVO(mockData);

      expect(result.stock).toBe(10);
      expect(result.isLowStock).toBe(true);
    });

    it('应该处理边界值（库存等于阈值）', () => {
      const mockData = {
        id: 1,
        name: '阿莫西林',
        stock: 20,
        stockThreshold: 20,
      };

      const result = adaptMedicineInventoryVO(mockData);

      expect(result.isLowStock).toBe(true);
    });

    it('应该兼容 medicineName 字段', () => {
      const mockData = {
        id: 1,
        medicineName: '阿莫西林',
      };

      const result = adaptMedicineInventoryVO(mockData);

      expect(result.name).toBe('阿莫西林');
    });
  });

  describe('adaptMedicineStatsVO', () => {
    it('应该正确适配统计信息', () => {
      const mockData = {
        totalMedicines: 500,
        lowStockCount: 15,
        expiredCount: 3,
        nearExpiryCount: 12,
      };

      const result = adaptMedicineStatsVO(mockData);

      expect(result.totalMedicines).toBe(500);
      expect(result.lowStockCount).toBe(15);
      expect(result.expiredCount).toBe(3);
      expect(result.nearExpiryCount).toBe(12);
    });

    it('应该处理缺失字段', () => {
      const mockData = {};

      const result = adaptMedicineStatsVO(mockData);

      expect(result.totalMedicines).toBe(0);
      expect(result.lowStockCount).toBe(0);
    });

    it('应该处理 null 数据', () => {
      const result = adaptMedicineStatsVO(null);

      expect(result.totalMedicines).toBe(0);
      expect(result.lowStockCount).toBe(0);
    });
  });
});
