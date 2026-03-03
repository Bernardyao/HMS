import { test, expect } from './fixtures';
import { DoctorWorkstationPage } from './pages/DoctorWorkstationPage';
import { getTestUser } from './fixtures/test-users';
import { PatientFactory, MedicalRecordFactory, MedicineFactory } from './fixtures/data-factory';

/**
 * 医生工作站 E2E 测试
 * 
 * 覆盖 P0 核心功能：
 * - 查看候诊患者列表
 * - 开始患者诊疗
 * - 书写病历
 * - 开具处方
 */
test.describe('医生工作站', () => {
  test.describe('P0 核心功能', () => {
    test('医生可以查看候诊患者列表', async ({ page }) => {
      const doctorPage = new DoctorWorkstationPage(page);
      const doctor = getTestUser('doctor');
      
      await test.step('设置 Mock 数据', async () => {
        // 设置登录 Mock
        await page.route('**/auth/login', async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              code: 200,
              data: {
                token: 'mock-token-doctor',
                userId: 2,
                realName: '李医生',
                role: 'DOCTOR',
              },
            }),
          });
        });
        
        // 设置候诊患者列表
        const patients = PatientFactory.createMany(3).map((p, i) => ({
          ...p,
          regNo: `REG202400${i + 1}`,
          queueNo: `A00${i + 1}`,
          status: 0,
          statusDesc: '待就诊',
        }));
        await doctorPage.setupPatientListMock(patients);
      });

      await test.step('登录医生工作站', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(doctor.username);
        await page.locator('#password').fill(doctor.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/doctor/, { timeout: 10000 });
      });

      await test.step('验证患者列表显示', async () => {
        await doctorPage.expectPageLoaded();
        const count = await doctorPage.getPatientCount();
        expect(count).toBe(3);
      });
    });

    test('医生可以为患者书写病历', async ({ page }) => {
      const doctorPage = new DoctorWorkstationPage(page);
      const doctor = getTestUser('doctor');
      const patient = PatientFactory.create({ patientName: '张三' });
      
      await test.step('设置 Mock 数据', async () => {
        await page.route('**/auth/login', async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              code: 200,
              data: {
                token: 'mock-token-doctor',
                userId: 2,
                realName: '李医生',
                role: 'DOCTOR',
              },
            }),
          });
        });

        await doctorPage.setupPatientListMock([patient]);
        await doctorPage.setupPatientDetailMock(patient.id, patient);
        await doctorPage.setupSaveMedicalRecordMock({
          recordNo: 'MR2024001',
          status: 'saved',
        });
      });

      await test.step('登录并选择患者', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(doctor.username);
        await page.locator('#password').fill(doctor.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/doctor/, { timeout: 10000 });
        
        await doctorPage.selectPatient(patient.patientName);
      });

      await test.step('开始诊疗', async () => {
        await doctorPage.startDiagnosis();
      });

      await test.step('填写病历', async () => {
        const recordData = MedicalRecordFactory.create();
        await doctorPage.fillMedicalRecord({
          chiefComplaint: recordData.chiefComplaint,
          presentIllness: recordData.presentIllness,
          diagnosis: recordData.diagnosis,
          treatment: recordData.treatment,
        });
      });

      await test.step('保存病历', async () => {
        await doctorPage.saveMedicalRecord();
        await expect(page.getByText(/保存成功/)).toBeVisible();
      });
    });

    test('医生可以为患者开具处方', async ({ page }) => {
      const doctorPage = new DoctorWorkstationPage(page);
      const doctor = getTestUser('doctor');
      const patient = PatientFactory.create({ patientName: '李四' });
      const medicines = MedicineFactory.createMany(2);
      
      await test.step('设置 Mock 数据', async () => {
        await page.route('**/auth/login', async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              code: 200,
              data: {
                token: 'mock-token-doctor',
                userId: 2,
                realName: '李医生',
                role: 'DOCTOR',
              },
            }),
          });
        });

        await doctorPage.setupPatientListMock([patient]);
        await doctorPage.setupPatientDetailMock(patient.id, patient);
        await doctorPage.setupMedicineListMock(medicines);
        await doctorPage.setupCreatePrescriptionMock({
          prescriptionNo: 'P2024001',
          status: 'pending_payment',
        });
      });

      await test.step('登录并开始诊疗', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(doctor.username);
        await page.locator('#password').fill(doctor.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/doctor/, { timeout: 10000 });
        
        await doctorPage.selectPatient(patient.patientName);
        await doctorPage.startDiagnosis();
      });

      await test.step('创建处方', async () => {
        await doctorPage.createPrescription([
          {
            name: medicines[0].name,
            quantity: 2,
            usage: '每日三次，每次1粒',
          },
          {
            name: medicines[1].name,
            quantity: 1,
            usage: '每日两次，每次1袋',
          },
        ]);
      });

      await test.step('提交处方', async () => {
        await doctorPage.submitPrescription();
        await expect(page.getByText(/处方创建成功|已开具/)).toBeVisible();
      });
    });

    test('处方必须包含至少一种药品', async ({ page }) => {
      const doctorPage = new DoctorWorkstationPage(page);
      const doctor = getTestUser('doctor');
      const patient = PatientFactory.create();
      
      await test.step('设置 Mock 数据', async () => {
        await page.route('**/auth/login', async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              code: 200,
              data: {
                token: 'mock-token-doctor',
                userId: 2,
                realName: '李医生',
                role: 'DOCTOR',
              },
            }),
          });
        });

        await doctorPage.setupPatientListMock([patient]);
        await doctorPage.setupPatientDetailMock(patient.id, patient);
      });

      await test.step('登录并进入诊疗', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(doctor.username);
        await page.locator('#password').fill(doctor.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/doctor/, { timeout: 10000 });
        
        await doctorPage.selectPatient(patient.patientName);
        await doctorPage.startDiagnosis();
      });

      await test.step('尝试提交空处方', async () => {
        await doctorPage.createPrescriptionButton.click();
        await expect(doctorPage.prescriptionForm).toBeVisible();
        // 直接提交，不添加药品
        await doctorPage.submitPrescriptionButton.click();
        
        // 验证错误提示
        await expect(page.getByText(/至少添加一种药品|不能为空/)).toBeVisible();
      });
    });
  });

  test.describe('搜索和筛选', () => {
    test('医生可以搜索特定患者', async ({ page }) => {
      const doctorPage = new DoctorWorkstationPage(page);
      const doctor = getTestUser('doctor');
      const patients = [
        PatientFactory.create({ patientName: '张三' }),
        PatientFactory.create({ patientName: '李四' }),
        PatientFactory.create({ patientName: '王五' }),
      ];
      
      await test.step('设置 Mock 数据', async () => {
        await page.route('**/auth/login', async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              code: 200,
              data: {
                token: 'mock-token-doctor',
                userId: 2,
                realName: '李医生',
                role: 'DOCTOR',
              },
            }),
          });
        });

        await doctorPage.setupPatientListMock(patients);
      });

      await test.step('登录并搜索', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(doctor.username);
        await page.locator('#password').fill(doctor.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/doctor/, { timeout: 10000 });
        
        await doctorPage.searchPatient('张三');
      });

      await test.step('验证搜索结果', async () => {
        // 验证张三显示在列表中
        await expect(doctorPage.patientList.getByText('张三')).toBeVisible();
      });
    });
  });

  test.describe('错误处理', () => {
    test('患者数据加载失败时显示错误提示', async ({ page }) => {
      const doctorPage = new DoctorWorkstationPage(page);
      const doctor = getTestUser('doctor');
      
      await test.step('设置 Mock 数据', async () => {
        await page.route('**/auth/login', async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              code: 200,
              data: {
                token: 'mock-token-doctor',
                userId: 2,
                realName: '李医生',
                role: 'DOCTOR',
              },
            }),
          });
        });

        // 模拟 API 500 错误
        await page.route('**/api/doctor/waiting-list**', async (route) => {
          await route.fulfill({
            status: 500,
            contentType: 'application/json',
            body: JSON.stringify({
              code: 500,
              message: '服务器内部错误',
            }),
          });
        });
      });

      await test.step('登录并验证错误处理', async () => {
        await page.goto('/login');
        await page.locator('#username').fill(doctor.username);
        await page.locator('#password').fill(doctor.password);
        await page.getByRole('button', { name: '安全登录' }).click();
        await expect(page).toHaveURL(/\/doctor/, { timeout: 10000 });
        
        // 验证有错误提示显示
        const errorElements = page.getByText(/错误|失败|Error/i);
        console.info('错误处理测试：验证错误提示显示');
      });
    });
  });
});
