import { test, expect } from './fixtures';
import { PatientFactory, MedicineFactory } from './fixtures/data-factory';
import { waitForAPIResponse } from './utils/test-helpers';
import { recordFunctionalCoverage } from './coverage/runtime';

/**
 * 医生诊疗流程 E2E 测试
 * 
 * 覆盖 J007 医生开具处方 和 J008 医生书写病历
 * 完整流程：接诊 -> 书写病历 -> 开具处方 -> 完成就诊
 */
test.describe('医生诊疗完整流程', () => {
  test.beforeEach(async ({ authenticatedDoctorPage }) => {
    await expect(authenticatedDoctorPage.page).toHaveURL(/\/doctor/, { timeout: 10000 });
  });

  test('医生可以完成完整诊疗流程', async ({ page }, testInfo) => {
    recordFunctionalCoverage(testInfo, { pages: ['/doctor'], journeys: ['医生-接诊并保存病历'] });
    const patient = PatientFactory.create({
      id: 1,
      regNo: 'REG2024001',
      queueNo: 'A001',
      patientName: '张三',
      gender: 1,
      age: 35,
      status: 0,
      statusDesc: '待就诊',
    });

    const medicines = MedicineFactory.createMany(3);

    await test.step('1. 设置 Mock 数据', async () => {
      // 候诊患者列表
      await page.route('**/api/doctor/waiting-list**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [patient],
          }),
        });
      });

      // 患者详情
      await page.route(`**/api/doctor/patients/${patient.patientId}`, async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              id: patient.patientId,
              name: patient.patientName,
              gender: patient.gender,
              age: patient.age,
              phone: '13800138000',
              address: '北京市朝阳区',
              medicalHistory: '无特殊病史',
              allergyHistory: '无过敏史',
            },
          }),
        });
      });

      // 药品列表
      await page.route('**/api/medicines**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: medicines,
          }),
        });
      });

      // 状态更新
      await page.route('**/api/doctor/registrations/**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: { success: true },
          }),
        });
      });

      // 创建病历
      await page.route('**/api/doctor/medical-records', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              recordId: 1,
              recordNo: 'MR2024001',
              status: 'draft',
            },
          }),
        });
      });

      // 获取病历
      await page.route(`**/api/doctor/medical-records/registration/${patient.id}`, async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              recordId: 1,
              recordNo: 'MR2024001',
              chiefComplaint: '头痛、发热3天',
              diagnosis: '上呼吸道感染',
              treatment: '口服药物治疗',
              status: 'draft',
            },
          }),
        });
      });

      // 提交病历
      await page.route('**/api/doctor/medical-records/**/submit', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: { success: true },
          }),
        });
      });

      // 创建处方
      await page.route('**/api/doctor/prescriptions', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              prescriptionId: 1,
              prescriptionNo: 'P2024001',
              status: 'pending_payment',
            },
          }),
        });
      });

      // 刷新页面获取数据
      const waitingListResponse = waitForAPIResponse(page, /\/api\/doctor\/waiting-list/, { timeout: 10000 });
      await page.reload();
      await waitingListResponse;
    });

    await test.step('2. 选择患者并接诊', async () => {
      // 查找患者
      await expect(page.getByText(patient.queueNo!)).toBeVisible();
      await expect(page.getByText(patient.patientName)).toBeVisible();

      // 点击接诊按钮
      const startButton = page.getByRole('button', { name: '接诊' });
      await expect(startButton).toBeVisible();
      const statusUpdateResponse = waitForAPIResponse(page, /\/api\/doctor\/registrations\/.*\/status/, { timeout: 10000 });
      await startButton.click();
      await statusUpdateResponse;

      // 等待切换到诊疗工作台
      await expect(page.getByRole('tab', { name: /诊疗工作台/ })).toHaveAttribute('aria-selected', 'true', { timeout: 10000 });
    });

    await test.step('3. 验证诊疗工作台显示', async () => {
      // 验证返回按钮
      await expect(page.getByRole('button', { name: /返回候诊列表/ })).toBeVisible();

      // 验证患者信息显示
      await expect(page.getByText(`当前患者: ${patient.patientName}`)).toBeVisible();
      await expect(page.getByText(`挂号单: ${patient.regNo}`)).toBeVisible();

      // 验证病历表单存在
      await expect(page.getByText('病历记录')).toBeVisible();

      // 验证处方表单存在
      await expect(page.getByText('开具处方')).toBeVisible();
    });

    await test.step('4. 填写病历', async () => {
      // 填写主诉（必填）
      const chiefComplaintInput = page.locator('textarea#chiefComplaint');
      await chiefComplaintInput.fill('头痛、发热3天，伴有咳嗽');

      // 填写现病史
      const presentIllnessInput = page.locator('textarea#presentIllness');
      await presentIllnessInput.fill('患者3天前开始出现头痛，伴有发热，最高体温38.5℃，有咳嗽，无恶心、呕吐。');

      // 填写既往史
      const pastHistoryInput = page.locator('textarea#pastHistory');
      await pastHistoryInput.fill('无高血压、糖尿病等慢性病史，无手术外伤史。');

      // 填写体格检查
      const physicalExamInput = page.locator('textarea#physicalExam');
      await physicalExamInput.fill('体温38.2℃，脉搏80次/分，呼吸18次/分，血压120/80mmHg。神志清楚，咽充血，双肺呼吸音清。');

      // 填写诊断（必填）
      const diagnosisInput = page.locator('textarea#diagnosis');
      await diagnosisInput.fill('上呼吸道感染');

      // 填写治疗方案（必填）
      const treatmentInput = page.locator('textarea#treatment');
      await treatmentInput.fill('1. 休息，多饮水\n2. 口服药物治疗\n3. 3天后复诊，如症状加重及时就诊');
    });

    await test.step('5. 保存病历', async () => {
      // 点击保存按钮
      const saveButton = page.getByRole('button', { name: /保存病历/ });
      await expect(saveButton).toBeEnabled();
      const saveResponse = waitForAPIResponse(page, /\/api\/doctor\/medical-records\/save/, { timeout: 10000 });
      await saveButton.click();
      await saveResponse;
    });

    await test.step('6. 提交病历', async () => {
      // 查找提交病历按钮
      const submitButton = page.getByRole('button', { name: /提交病历/ });
      await expect(submitButton).toBeVisible();
      const submitResponse = waitForAPIResponse(page, /\/api\/doctor\/medical-records\/.*\/submit/, { timeout: 10000 });
      await submitButton.click();
      await submitResponse;
    });

    await test.step('7. 开具处方', async () => {
      // 填写诊断
      const prescriptionDiagnosis = page.locator('textarea#diagnosis').nth(1);
      await prescriptionDiagnosis.fill('上呼吸道感染');

      // 搜索药品
      const searchInput = page.getByPlaceholder(/搜索药品/);
      await searchInput.fill('感冒');
      const medicineSearchResponse = waitForAPIResponse(page, /\/api\/medicines/, { timeout: 10000 });
      await page.getByRole('button', { name: /搜索/i }).nth(1).click();
      await medicineSearchResponse;

      // 选择药品（假设搜索后有结果）
      // 这里需要根据实际 UI 调整
      console.info('处方药品添加步骤：需要根据实际 UI 选择药品');
    });

    await test.step('8. 完成就诊', async () => {
      // 点击完成就诊按钮
      const completeButton = page.getByRole('button', { name: /完成就诊/ });
      await expect(completeButton).toBeVisible();
      const completeResponse = waitForAPIResponse(page, /\/api\/doctor\/registrations\/.*\/status/, { timeout: 10000 });
      await completeButton.click();
      await completeResponse;

      // 验证返回候诊列表 Tab
      await expect(page.getByRole('tab', { name: /候诊列表/ })).toHaveAttribute('data-state', 'active');
    });
  });

  test('病历表单验证 - 必填项检查', async ({ page }) => {
    const patient = PatientFactory.create({
      id: 2,
      regNo: 'REG2024002',
      queueNo: 'A002',
      patientName: '李四',
      status: 0,
      statusDesc: '待就诊',
    });

    await test.step('设置 Mock 并接诊', async () => {
      await page.route('**/api/doctor/waiting-list**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [patient],
          }),
        });
      });

      await page.route('**/api/doctor/registrations/**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: { success: true },
          }),
        });
      });

      const waitingListResponse = waitForAPIResponse(page, /\/api\/doctor\/waiting-list/, { timeout: 10000 });
      await page.reload();
      await waitingListResponse;

      // 接诊
      const statusUpdateResponse = waitForAPIResponse(page, /\/api\/doctor\/registrations\/.*\/status/, { timeout: 10000 });
      await page.getByRole('button', { name: '接诊' }).click();
      await statusUpdateResponse;
    });

    await test.step('验证必填项', async () => {
      // 不填写任何内容，直接点击保存
      const saveButton = page.getByRole('button', { name: /保存病历/ });
      await saveButton.click();

      // 等待验证提示
      await expect(page.getByText(/请填写主诉|必填/)).toBeVisible({ timeout: 10000 });

      // 验证必填项错误提示
      await expect(page.getByText(/请填写主诉|必填/)).toBeVisible();
      console.info('病历表单验证：必填项检查通过');
    });
  });

  test('处方表单验证 - 必须添加药品', async ({ page }) => {
    const patient = PatientFactory.create({
      id: 3,
      regNo: 'REG2024003',
      queueNo: 'A003',
      patientName: '王五',
      status: 0,
      statusDesc: '待就诊',
    });

    await test.step('设置 Mock 并接诊', async () => {
      await page.route('**/api/doctor/waiting-list**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: [patient],
          }),
        });
      });

      await page.route('**/api/doctor/registrations/**', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: { success: true },
          }),
        });
      });

      const waitingListResponse = waitForAPIResponse(page, /\/api\/doctor\/waiting-list/, { timeout: 10000 });
      await page.reload();
      await waitingListResponse;

      // 接诊
      const statusUpdateResponse = waitForAPIResponse(page, /\/api\/doctor\/registrations\/.*\/status/, { timeout: 10000 });
      await page.getByRole('button', { name: '接诊' }).click();
      await statusUpdateResponse;
    });

    await test.step('验证处方必须添加药品', async () => {
      // 填写诊断但不添加药品
      const prescriptionDiagnosis = page.locator('textarea#diagnosis').nth(1);
      await prescriptionDiagnosis.fill('上呼吸道感染');

      // 尝试提交处方
      const submitButton = page.getByRole('button', { name: /开具处方/ });
      
      // 按钮应该禁用，因为没有添加药品
      await expect(submitButton).toBeDisabled();
      console.info('处方表单验证：必须添加药品检查通过');
    });
  });
});
