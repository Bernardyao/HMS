import { test, expect } from './fixtures';
import { recordFunctionalCoverage } from './coverage/runtime';

test.describe('医生旅程：接诊并保存病历', { tag: ['@journey', '@regression', '@quarantine'] }, () => {
  test('接诊后保存病历成功', async ({ authenticatedDoctorPage }, testInfo) => {
    recordFunctionalCoverage(testInfo, {
      pages: ['/doctor'],
      journeys: ['医生-接诊并保存病历'],
    });

    const { page } = authenticatedDoctorPage;

    await page.route('**/api/doctor/patients/101', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: {
            patientId: 101,
            name: '张三',
            gender: 1,
            genderDesc: '男',
            age: 30,
            phone: '13800138000',
            idCard: '110101199001011001',
            allergyHistory: '无',
            medicalHistory: '无',
          },
        }),
      });
    });

    await page.route('**/api/doctor/medical-records/by-registration/1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ code: 200, data: {} }),
      });
    });

    await page.route('**/api/common/medicines**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: [
            {
              id: 1,
              code: 'MED001',
              name: '阿莫西林',
              specification: '0.25g*24粒',
              manufacturer: '制药厂A',
              unitPrice: 5.5,
              stock: 100,
            },
          ],
        }),
      });
    });

    await page.route('**/api/doctor/registrations/1/status**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ code: 200, data: null }),
      });
    });

    await page.route('**/api/doctor/medical-records/save', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: {
            recordId: 9001,
            registrationId: 1,
            patientId: 101,
            patientName: '张三',
            chiefComplaint: '头痛',
            presentIllness: '头痛3天',
            pastHistory: '无',
            physicalExam: '正常',
            diagnosis: '上呼吸道感染',
            treatment: '对症处理',
            doctorId: 11,
            doctorName: '李医生',
            visitDate: '2026-02-11',
            createdAt: '2026-02-11T10:00:00',
          },
        }),
      });
    });

    await expect(page.getByRole('heading', { name: '医生工作站' })).toBeVisible();
    await page.getByRole('button', { name: '接诊' }).first().click();

    await expect(page.getByText('当前患者:')).toBeVisible();
    await expect(page.getByText('张三')).toBeVisible();

    await page.getByLabel('主诉').fill('头痛');
    await page.getByLabel('诊断').fill('上呼吸道感染');
    await page.getByLabel('治疗方案').fill('对症处理');
    await page.getByRole('button', { name: '保存病历' }).click();

    await expect(page.getByText('病历保存成功')).toBeVisible();
  });
});
