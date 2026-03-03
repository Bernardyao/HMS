import { describe, it, expect } from 'vitest';
import {
  adaptPendingChargeList,
  adaptPendingChargeVO,
  adaptChargeItemVO,
  adaptPaymentResultVO,
  adaptCashierStatsVO,
  adaptDailySettlementVO,
  adaptChargeDetailVO,
} from './adapters';

describe('收费员工作站 Adapter', () => {
  describe('adaptPendingChargeList', () => {
    it('应该正确适配待收费账单列表', () => {
      const mockData = [
        {
          id: 1,
          billNo: 'BILL2024001',
          patientName: '张三',
          status: 0,
          totalAmount: 200,
          payableAmount: 200,
        },
      ];

      const result = adaptPendingChargeList(mockData);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(1);
      expect(result[0].patientName).toBe('张三');
      expect(result[0].status).toBe(0);
    });

    it('应该处理空数组', () => {
      const result = adaptPendingChargeList([]);
      expect(result).toEqual([]);
    });

    it('应该处理非数组数据', () => {
      const result = adaptPendingChargeList(null);
      expect(result).toEqual([]);
    });

    it('应该支持后端分页结构 content 字段', () => {
      const result = adaptPendingChargeList({
        content: [
          {
            id: 1,
            billNo: 'BILL2024001',
            patientName: '张三',
            status: 0,
            totalAmount: 200,
            payableAmount: 200,
          },
        ],
      });

      expect(result).toHaveLength(1);
      expect(result[0].billNo).toBe('BILL2024001');
    });
  });

  describe('adaptPendingChargeVO', () => {
    it('应该正确适配单个账单', () => {
      const mockData = {
        id: 1,
        billNo: 'BILL2024001',
        patientId: 101,
        patientName: '张三',
        gender: 1,
        age: 30,
        deptName: '内科',
        doctorName: '李医生',
        items: [
          {
            id: 1,
            itemType: 'REGISTRATION',
            itemTypeDesc: '挂号费',
            itemName: '普通门诊',
            quantity: 1,
            unitPrice: 50,
            totalPrice: 50,
          },
        ],
        totalAmount: 200,
        discountAmount: 20,
        payableAmount: 180,
        status: 0,
        statusDesc: '待收费',
        createdAt: '2024-01-15T10:00:00Z',
      };

      const result = adaptPendingChargeVO(mockData);

      expect(result.id).toBe(1);
      expect(result.patientName).toBe('张三');
      expect(result.payableAmount).toBe(180);
      expect(result.items).toHaveLength(1);
      expect(result.items[0].itemName).toBe('普通门诊');
    });

    it('应该计算缺失的 payableAmount', () => {
      const mockData = {
        id: 1,
        totalAmount: 200,
        discountAmount: 20,
        // payableAmount 缺失
      };

      const result = adaptPendingChargeVO(mockData);

      expect(result.totalAmount).toBe(200);
      expect(result.discountAmount).toBe(20);
      expect(result.payableAmount).toBe(180);
    });

    it('应该处理 null 数据', () => {
      const result = adaptPendingChargeVO(null);

      expect(result.id).toBe(0);
      expect(result.patientName).toBe('未知患者');
      expect(result.items).toEqual([]);
    });
  });

  describe('adaptChargeItemVO', () => {
    it('应该正确适配收费项目', () => {
      const mockData = {
        id: 1,
        itemType: 'PRESCRIPTION',
        itemTypeDesc: '药品费',
        itemName: '阿莫西林',
        quantity: 2,
        unitPrice: 25.5,
        totalPrice: 51,
      };

      const result = adaptChargeItemVO(mockData);

      expect(result.id).toBe(1);
      expect(result.itemType).toBe('PRESCRIPTION');
      expect(result.itemName).toBe('阿莫西林');
      expect(result.totalPrice).toBe(51);
    });

    it('应该计算缺失的 totalPrice', () => {
      const mockData = {
        id: 1,
        quantity: 3,
        unitPrice: 100,
        // totalPrice 缺失
      };

      const result = adaptChargeItemVO(mockData);

      expect(result.quantity).toBe(3);
      expect(result.unitPrice).toBe(100);
      expect(result.totalPrice).toBe(300);
    });

    it('应该处理 null 数据', () => {
      const result = adaptChargeItemVO(null);

      expect(result.id).toBe(0);
      expect(result.itemName).toBe('未知项目');
      expect(result.totalPrice).toBe(0);
    });
  });

  describe('adaptPaymentResultVO', () => {
    it('应该正确适配支付结果', () => {
      const mockData = {
        success: true,
        billId: 1,
        receiptNo: 'REC2024001',
        paidAmount: 180,
        payMethod: 4,
        payMethodDesc: '微信支付',
        paidAt: '2024-01-15T10:30:00Z',
        cashierName: '王收费员',
      };

      const result = adaptPaymentResultVO(mockData);

      expect(result.success).toBe(true);
      expect(result.billId).toBe(1);
      expect(result.receiptNo).toBe('REC2024001');
      expect(result.payMethodDesc).toBe('微信支付');
      expect(result.cashierName).toBe('王收费员');
    });

    it('应该处理 null 数据', () => {
      const result = adaptPaymentResultVO(null);

      expect(result.success).toBe(false);
      expect(result.billId).toBe(0);
      expect(result.receiptNo).toBe('');
    });
  });

  describe('adaptCashierStatsVO', () => {
    it('应该正确适配统计信息', () => {
      const mockData = {
        pendingCount: 15,
        todayIncome: 5000.5,
        todayRefund: 200,
        transactionCount: 45,
      };

      const result = adaptCashierStatsVO(mockData);

      expect(result.pendingCount).toBe(15);
      expect(result.todayIncome).toBe(5000.5);
      expect(result.todayRefund).toBe(200);
      expect(result.transactionCount).toBe(45);
    });

    it('应该处理缺失字段', () => {
      const mockData = {};

      const result = adaptCashierStatsVO(mockData);

      expect(result.pendingCount).toBe(0);
      expect(result.todayIncome).toBe(0);
    });

    it('应该处理 null 数据', () => {
      const result = adaptCashierStatsVO(null);

      expect(result.pendingCount).toBe(0);
      expect(result.todayIncome).toBe(0);
    });
  });

  describe('adaptDailySettlementVO', () => {
    it('应该正确适配日结算报表', () => {
      const result = adaptDailySettlementVO({
        date: '2026-02-11',
        cashierName: '收费员A',
        totalCharges: 10,
        totalAmount: 1000,
        paymentBreakdown: {
          cash: { count: 2, amount: 100 },
          wechat: { count: 8, amount: 900 },
        },
        refunds: { count: 1, amount: 50 },
        netCollection: 950,
      });

      expect(result.date).toBe('2026-02-11');
      expect(result.cashierName).toBe('收费员A');
      expect(result.totalCharges).toBe(10);
      expect(result.paymentBreakdown.wechat.amount).toBe(900);
      expect(result.refunds?.amount).toBe(50);
      expect(result.netCollection).toBe(950);
    });

    it('应该在缺少 refunds/netCollection 时自动计算默认值', () => {
      const result = adaptDailySettlementVO({
        date: '2026-02-11',
        totalAmount: 1000,
        paymentBreakdown: {
          cash: { count: 2, amount: 100 },
        },
      });

      expect(result.refunds).toEqual({ count: 0, amount: 0 });
      expect(result.netCollection).toBe(1000);
    });

    it('应该处理无效输入并返回默认结构', () => {
      const result = adaptDailySettlementVO(null);
      expect(result.totalCharges).toBe(0);
      expect(result.paymentBreakdown).toEqual({});
    });
  });

  describe('adaptChargeDetailVO', () => {
    it('应该正确适配收费单详情', () => {
      const result = adaptChargeDetailVO({
        id: 1,
        chargeNo: 'CHG001',
        registrationId: 1,
        patientId: 101,
        patientName: '张三',
        gender: 1,
        age: 30,
        deptName: '内科',
        doctorName: '李医生',
        items: [
          {
            id: 1,
            itemType: 'REGISTRATION',
            itemTypeDesc: '挂号费',
            itemName: '普通门诊',
            quantity: 1,
            unitPrice: 50,
            totalPrice: 50,
          },
        ],
        totalAmount: 50,
        discountAmount: 0,
        payableAmount: 50,
        status: 1,
        statusDesc: '已支付',
        payMethod: 4,
        payMethodDesc: '微信支付',
        receiptNo: 'RCPT-1',
        createdAt: '2026-02-11T10:00:00',
        payTime: '2026-02-11T10:01:00',
        cashierName: '收费员A',
        remark: 'ok',
      });

      expect(result.chargeNo).toBe('CHG001');
      expect(result.items).toHaveLength(1);
      expect(result.receiptNo).toBe('RCPT-1');
      expect(result.payMethodDesc).toBe('微信支付');
    });

    it('应该处理无效输入并返回默认值', () => {
      const result = adaptChargeDetailVO(undefined);
      expect(result.id).toBe(0);
      expect(result.patientName).toBe('未知患者');
    });
  });
});
