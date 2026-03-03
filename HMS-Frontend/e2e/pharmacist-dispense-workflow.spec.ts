import { test, expect } from './fixtures';
import { getTestUser } from './fixtures/test-users';
import { PrescriptionFactory, MedicineFactory } from './fixtures/data-factory';
import { waitForAPIResponse } from './utils/test-helpers';

/**
 * 药师发药流程 E2E 测试
 * 
 * 覆盖 J009 药师药品发放
 * 完整流程：查看待发药处方 -> 核对药品 -> 确认发药
 */
test.describe('药师发药完整流程', () => {
  test.beforeEach(async ({ page }) => {
    // 设置登录 Mock
    await page.route('**/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: {
            token: 'mock-token-pharmacist',
            userId: 3,
            realName: '王药师',
            role: 'PHARMACIST',
          },
        }),
      });
    });

    // 登录
    const pharmacist = getTestUser('pharmacist');
    await page.goto('/login');
    await page.locator('#username').fill(pharmacist.username);
    await page.locator('#password').fill(pharmacist.password);
    await page.getByRole('button', { name: '安全登录' }).click();
    await expect(page).toHaveURL(/\/pharmacist/, { timeout: 10000 });
  });

  test('药师可以完成完整发药流程', async ({ page }) => {
    const medicines = MedicineFactory.createMany(2);
    const prescription = PrescriptionFactory.create({
      id: 1,
      prescriptionNo: 'P2024001',
      patientName: '张三',
      gender: 1,
      age: 35,
      doctorName: '李医生',
      diagnosis: '上呼吸道感染',
      status: 3,
      statusDesc: '待发药',
      totalAmount: 86.50,
      items: [
        {
          id: 1,
          medicineId: medicines[0].id,
          medicineName: medicines[0].name,
          specification: medicines[0].specification,
          dosage: '每日3次，每次1片',
          quantity: 2,
          stock: 50,
          unitPrice: 15.50,
        },
        {
          id: 2,
          medicineId: medicines[1].id,
          medicineName: medicines[1].name,
          specification: medicines[1].specification,
          dosage: '每日2次，每次1袋',
          quantity: 1,
          stock: 30,
          unitPrice: 25.00,
        },
      ],
    });

    await test.step('1. 设置 Mock 数据', async () => {
      // 待发药处方列表
      await page.route('**/api/pharmacist/prescriptions**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [prescription],
          }),
        });
      });

      // 发药确认
      await page.route('**/api/pharmacist/prescriptions/**/dispense', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              success: true,
              dispenseTime: new Date().toISOString(),
            },
          }),
        });
      });

      // 刷新页面获取数据
      const prescriptionsResponse = waitForAPIResponse(page, /\/api\/pharmacist\/prescriptions/, { timeout: 10000 });
      await page.reload();
      await prescriptionsResponse;
    });

    await test.step('2. 验证待发药列表显示', async () => {
      // 验证在待发药 Tab
      await expect(page.getByRole('tab', { name: /待发药/ })).toHaveAttribute('data-state', 'active');

      // 验证处方信息显示
      await expect(page.getByText(prescription.prescriptionNo)).toBeVisible();
      await expect(page.getByText(prescription.patientName)).toBeVisible();
      await expect(page.getByText(prescription.doctorName)).toBeVisible();
    });

    await test.step('3. 点击发药按钮', async () => {
      // 查找并点击发药按钮
      const dispenseButton = page.getByRole('button', { name: /发药/ }).first();
      await expect(dispenseButton).toBeVisible();
      await dispenseButton.click();

      // 等待发药对话框打开
      await expect(page.getByText('发药确认')).toBeVisible({ timeout: 10000 });
    });

    await test.step('4. 验证发药对话框内容', async () => {
      // 验证对话框标题
      await expect(page.getByText('发药确认')).toBeVisible();

      // 验证处方信息
      await expect(page.getByText(`处方号: ${prescription.prescriptionNo}`)).toBeVisible();
      await expect(page.getByText(`患者: ${prescription.patientName}`)).toBeVisible();
      await expect(page.getByText(`诊断: ${prescription.diagnosis}`)).toBeVisible();
      await expect(page.getByText(`开方医生: ${prescription.doctorName}`)).toBeVisible();

      // 验证药品列表
      for (const item of prescription.items ?? prescription.medicines) {
        await expect(page.getByText(item.medicineName)).toBeVisible();
        await expect(page.getByText(item.specification)).toBeVisible();
        if (item.dosage) {
          await expect(page.getByText(item.dosage)).toBeVisible();
        }
      }

      // 验证总金额
      await expect(page.getByText(`¥${prescription.totalAmount.toFixed(2)}`)).toBeVisible();
    });

    await test.step('5. 核对药品数量', async () => {
      // 验证实发数量输入框存在
      const quantityInputs = page.locator('input[type="number"]');
      await expect(quantityInputs.first()).toBeVisible();

      // 可以修改实发数量（如果需要）
      // 默认已经填充了应发数量
    });

    await test.step('6. 填写批次号（可选）', async () => {
      // 填写批次号
      const batchInputs = page.locator('input[type="text"][placeholder*="批次"]');
      if (await batchInputs.count() > 0) {
        await batchInputs.first().fill('B2024001');
      }
    });

    await test.step('7. 确认发药', async () => {
      // 点击确认发药按钮
      const confirmButton = page.getByRole('button', { name: /确认发药/ });
      await expect(confirmButton).toBeVisible();
      const dispenseResponse = waitForAPIResponse(page, /\/api\/pharmacist\/prescriptions\/.*\/dispense/, { timeout: 10000 });
      await confirmButton.click();
      await dispenseResponse;

      // 验证对话框关闭
      await expect(page.getByText('发药确认')).not.toBeVisible({ timeout: 10000 });
    });
  });

  test('药师可以查看处方详情', async ({ page }) => {
    const prescription = PrescriptionFactory.create({
      id: 2,
      prescriptionNo: 'P2024002',
      patientName: '李四',
      status: 3,
      statusDesc: '待发药',
    });

    await test.step('设置 Mock 数据', async () => {
      await page.route('**/api/pharmacist/prescriptions**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [prescription],
          }),
        });
      });

      const prescriptionsResponse = waitForAPIResponse(page, /\/api\/pharmacist\/prescriptions/, { timeout: 10000 });
      await page.reload();
      await prescriptionsResponse;
    });

    await test.step('点击查看详情', async () => {
      // 查找详情按钮并点击
      const detailButton = page.getByRole('button', { name: /详情/ }).first();
      await expect(detailButton).toBeVisible();
      await detailButton.click();

      // 验证详情显示
      await expect(page.getByText(prescription.prescriptionNo)).toBeVisible();
      await expect(page.getByText(prescription.patientName)).toBeVisible();
    });
  });

  test('库存不足时显示警告', async ({ page }) => {
    const prescription = PrescriptionFactory.create({
      id: 3,
      prescriptionNo: 'P2024003',
      patientName: '王五',
      status: 3,
      items: [
        {
          id: 1,
          medicineId: 1,
          medicineName: '阿莫西林胶囊',
          specification: '0.25g*24粒',
          dosage: '每日3次，每次1片',
          quantity: 10,
          stock: 5, // 库存不足
          unitPrice: 15.50,
        },
      ],
    });

    await test.step('设置 Mock 数据', async () => {
      await page.route('**/api/pharmacist/prescriptions**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [prescription],
          }),
        });
      });

      const prescriptionsResponse = waitForAPIResponse(page, /\/api\/pharmacist\/prescriptions/, { timeout: 10000 });
      await page.reload();
      await prescriptionsResponse;
    });

    await test.step('打开发药对话框', async () => {
      await page.getByRole('button', { name: /发药/ }).first().click();
      await expect(page.getByText('发药确认')).toBeVisible({ timeout: 10000 });
    });

    await test.step('验证库存警告', async () => {
      // 验证库存不足警告显示
      await expect(page.getByText(/库存不足/)).toBeVisible();

      // 验证药品行高亮显示
      await expect(page.getByText('不足')).toBeVisible();
    });
  });

  test('药师可以取消发药', async ({ page }) => {
    const prescription = PrescriptionFactory.create({
      id: 4,
      prescriptionNo: 'P2024004',
      patientName: '赵六',
      status: 3,
    });

    await test.step('设置 Mock 数据', async () => {
      await page.route('**/api/pharmacist/prescriptions**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [prescription],
          }),
        });
      });

      const prescriptionsResponse = waitForAPIResponse(page, /\/api\/pharmacist\/prescriptions/, { timeout: 10000 });
      await page.reload();
      await prescriptionsResponse;
    });

    await test.step('打开发药对话框后取消', async () => {
      // 点击发药
      await page.getByRole('button', { name: /发药/ }).first().click();

      // 验证对话框打开
      await expect(page.getByText('发药确认')).toBeVisible({ timeout: 10000 });

      // 点击取消
      await page.getByRole('button', { name: /取消/ }).click();

      // 验证对话框关闭
      await expect(page.getByText('发药确认')).not.toBeVisible({ timeout: 10000 });
    });
  });
});
