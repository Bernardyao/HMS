import { test, expect } from './fixtures';
import { PharmacistWorkstationPage } from './pages/PharmacistWorkstationPage';
import { getTestUser } from './fixtures/test-users';
import { PrescriptionFactory, MedicineFactory } from './fixtures/data-factory';
import { LoginPage } from './pages/LoginPage';

/**
 * 药师工作站 E2E 测试
 * 
 * 覆盖 P0 核心功能：
 * - 查看待配药处方列表
 * - 处方详情查看
 * - 药品发放
 */
test.describe('药师工作站', () => {
  test.describe('P0 核心功能', () => {
    test('药师可以查看待配药处方列表', async ({ page }) => {
      const pharmacistPage = new PharmacistWorkstationPage(page);
      const pharmacist = getTestUser('pharmacist');
      const loginPage = new LoginPage(page);
      
      await test.step('设置 Mock 数据', async () => {
        const prescriptions = PrescriptionFactory.createMany(3).map((p, i) => ({
          ...p,
          prescriptionNo: `P202400${i + 1}`,
          patientName: `患者${i + 1}`,
          status: 5,
          statusDesc: '已缴费',
          items: MedicineFactory.createMany(2).map((m, idx) => ({
            id: idx + 1,
            medicineId: m.id,
            medicineName: m.name,
            specification: m.specification,
            unit: m.unit,
            unitPrice: m.price,
            quantity: 2,
            totalPrice: m.price * 2,
            dosage: '口服',
            stock: 100,
          })),
        }));
        
        await pharmacistPage.setupPendingPrescriptionMock(prescriptions);
      });

      await test.step('登录药师工作站', async () => {
        await loginPage.loginAs(pharmacist);
      });

      await test.step('验证待配药列表', async () => {
        await pharmacistPage.expectPageLoaded();
        const count = await pharmacistPage.getPendingPrescriptionCount();
        expect(count).toBe(3);
      });
    });

    test('药师可以完成药品发放', async ({ page }) => {
      const pharmacistPage = new PharmacistWorkstationPage(page);
      const pharmacist = getTestUser('pharmacist');
      const loginPage = new LoginPage(page);
      const prescription = PrescriptionFactory.create({
        prescriptionNo: 'P2024001',
        patientName: '张三',
        status: 5,
        statusDesc: '已缴费',
        items: [
          {
            id: 1,
            medicineId: 1,
            medicineName: '阿莫西林胶囊',
            specification: '0.25g*24粒',
            quantity: 2,
            unit: '盒',
            unitPrice: 15.5,
            totalPrice: 31.0,
            dosage: '口服',
            stock: 100,
          },
          {
            id: 2,
            medicineId: 2,
            medicineName: '布洛芬缓释胶囊',
            specification: '0.3g*20粒',
            quantity: 1,
            unit: '盒',
            unitPrice: 18.0,
            totalPrice: 18.0,
            dosage: '口服',
            stock: 100,
          },
        ],
      });
      
      await test.step('设置 Mock 数据', async () => {
        await pharmacistPage.setupPendingPrescriptionMock([prescription]);
        await pharmacistPage.setupPrescriptionDetailMock(prescription.id, prescription);
        await pharmacistPage.setupDispenseConfirmMock(prescription.id, {
          status: 'dispensed',
          dispenseTime: new Date().toISOString(),
        });
      });

      await test.step('登录并开始发药', async () => {
        await loginPage.loginAs(pharmacist);
        
        await pharmacistPage.startDispense(prescription.prescriptionNo);
      });

      await test.step('核对药品', async () => {
        await pharmacistPage.checkMedicine('阿莫西林胶囊');
        await pharmacistPage.checkMedicine('布洛芬缓释胶囊');
      });

      await test.step('确认发药', async () => {
        await pharmacistPage.confirmDispense();
        await expect(page.getByText(/发药成功|已完成/)).toBeVisible();
      });
    });

    test('药师可以搜索特定处方', async ({ page }) => {
      const pharmacistPage = new PharmacistWorkstationPage(page);
      const pharmacist = getTestUser('pharmacist');
      const loginPage = new LoginPage(page);
      const prescriptions = [
        PrescriptionFactory.create({ prescriptionNo: 'P2024001', patientName: '张三', status: 5, statusDesc: '已缴费' }),
        PrescriptionFactory.create({ prescriptionNo: 'P2024002', patientName: '李四', status: 5, statusDesc: '已缴费' }),
      ];
      
      await test.step('设置 Mock 数据', async () => {
        await pharmacistPage.setupPendingPrescriptionMock(prescriptions);
      });

      await test.step('登录并搜索', async () => {
        await loginPage.loginAs(pharmacist);
        
        await pharmacistPage.searchPrescription('P2024001');
      });

      await test.step('验证搜索结果', async () => {
        await expect(pharmacistPage.pendingPrescriptionList.getByText('P2024001')).toBeVisible();
      });
    });
  });
});
