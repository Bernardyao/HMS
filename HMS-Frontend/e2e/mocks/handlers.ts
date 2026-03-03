import type { Page, Route } from '@playwright/test'
import type { TestUser } from '../fixtures/test-users'
import { fulfillApiJson } from './fulfill'

export async function mockAuth(page: Page, role: TestUser['role']) {
  const userData = {
    nurse: { userId: 1, realName: '张护士', role: 'NURSE' },
    doctor: { userId: 2, realName: '李医生', role: 'DOCTOR' },
    pharmacist: { userId: 3, realName: '王药师', role: 'PHARMACIST' },
    cashier: { userId: 4, realName: '赵收费员', role: 'CASHIER' },
    admin: { userId: 5, realName: '管理员', role: 'ADMIN' },
  } as const

  const data = userData[role]

  const corsHeadersFor = (route: Route) => {
    const origin = route.request().headers()['origin'] || 'http://localhost:3000'
    return {
      'access-control-allow-origin': origin,
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': 'content-type,authorization',
      'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      vary: 'Origin',
    }
  }

  const loginHandler = async (route: Route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeadersFor(route) })
      return
    }
    await fulfillApiJson(route, 200, {
      code: 200,
      data: {
        token: `mock-jwt-token-${role}`,
        username: `${role}-user`,
        ...data,
      },
      message: '登录成功',
    }, {
      ...corsHeadersFor(route),
      'set-cookie': `hms_at=mock-jwt-token-${role}; Path=/; HttpOnly; SameSite=Lax`,
    })
  }

  await page.route('**/api/auth/login', loginHandler)
  await page.route('**/auth/login', loginHandler)

  const validateHandler = async (route: Route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeadersFor(route) })
      return
    }
    await fulfillApiJson(route, 200, {
      code: 200,
      data: {
        valid: true,
        userId: data.userId,
        role: data.role,
      },
      message: 'success',
    }, corsHeadersFor(route))
  }

  await page.route('**/api/auth/validate', validateHandler)
  await page.route('**/auth/validate', validateHandler)

  await page.route('**/api/admin/dashboard', async (route) => {
    if (route.request().method() !== 'GET') {
      await route.fallback()
      return
    }
    await fulfillApiJson(route, 200, {
      code: 200,
      data: {
        todayRegistrations: 0,
        todayVisits: 0,
        todayCharges: 0,
        todayPrescriptions: 0,
        onlineUsers: 0,
        totalUsers: 0,
      },
      message: 'success',
    })
  })

  return data
}

export async function mockCommonData(page: Page) {
  const departments = [
    { id: 1, code: 'IM', name: '内科' },
    { id: 2, code: 'SU', name: '外科' },
    { id: 3, code: 'OPD', name: '门诊部' },
    { id: 4, code: 'PHA', name: '药房' },
  ]

  await page.route('**/api/common/data/departments', async (route) => {
    await fulfillApiJson(route, 200, { code: 200, data: departments, message: 'success' })
  })

  await page.route('**/api/common/data/doctors**', async (route) => {
    const url = new URL(route.request().url())
    const deptId = parseInt(url.searchParams.get('deptId') || '1', 10)
    const doctors = [
      {
        id: 11,
        doctorNo: 'D001',
        name: '李医生',
        gender: 1,
        genderText: '男',
        title: '主治医师',
        specialty: '内科',
        status: 1,
        statusText: '启用',
        departmentId: deptId,
        departmentName: departments.find((d) => d.id === deptId)?.name || '内科',
        registrationFee: 50,
      },
    ]

    await fulfillApiJson(route, 200, { code: 200, data: doctors, message: 'success' })
  })
}

export async function mockNurseTodayRegistrations(page: Page, data: unknown[]) {
  await page.route('**/api/nurse/registrations/today**', async (route) => {
    await fulfillApiJson(route, 200, { code: 200, data })
  })
}

export async function mockDoctorWaitingList(page: Page, data: unknown[]) {
  await page.route('**/api/doctor/waiting-list**', async (route) => {
    await fulfillApiJson(route, 200, { code: 200, data })
  })
}

export async function mockNursePatientSearch(page: Page, resolver: (keyword: string) => unknown[]) {
  await page.route('**/api/nurse/patients/search**', async (route) => {
    const url = new URL(route.request().url())
    const keyword = url.searchParams.get('keyword') || ''
    await fulfillApiJson(route, 200, { code: 200, data: resolver(keyword) })
  })
}

export async function mockNurseCreateRegistration(page: Page, result: { regNo: string }) {
  await page.route('**/api/nurse/registrations', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback()
      return
    }
    await fulfillApiJson(route, 200, { code: 200, data: { regNo: result.regNo } })
  })
}

export async function mockCashierDailySettlement(
  page: Page,
  resolver: (date?: string) => unknown
) {
  await page.route('**/api/cashier/charges/statistics/daily**', async (route) => {
    const url = new URL(route.request().url())
    const date = url.searchParams.get('date') || undefined
    await fulfillApiJson(route, 200, { code: 200, data: resolver(date) })
  })
}

export async function mockCashierPendingCharges(page: Page, data: unknown[]) {
  await page.route('**/api/cashier/charges?status=0', async (route) => {
    if (route.request().method() !== 'GET') {
      await route.fallback()
      return
    }
    await fulfillApiJson(route, 200, { code: 200, data })
  })
}

export async function mockPharmacistDefaults(page: Page) {
  await page.route('**/api/pharmacist/prescriptions/pending**', async (route) => {
    await fulfillApiJson(route, 200, { code: 200, data: [] })
  })

  await page.route('**/api/pharmacist/prescriptions/pending-review**', async (route) => {
    await fulfillApiJson(route, 200, { code: 200, data: [] })
  })

  await page.route('**/api/pharmacist/medicines/inventory-stats', async (route) => {
    await fulfillApiJson(route, 200, {
      code: 200,
      data: { totalMedicines: 0, lowStockCount: 0, expiredCount: 0, nearExpiryCount: 0 },
    })
  })

  await page.route('**/api/pharmacist/prescriptions/statistics/today', async (route) => {
    await fulfillApiJson(route, 200, { code: 200, data: { dispensedCount: 0 } })
  })

  await page.route('**/api/common/medicines**', async (route) => {
    await fulfillApiJson(route, 200, { code: 200, data: [] })
  })
}

export async function mockAdminDefaults(page: Page) {
  await page.route('**/api/admin/users?**', async (route) => {
    const method = route.request().method()
    if (method === 'GET') {
      await fulfillApiJson(route, 200, {
        code: 200,
        data: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 },
      })
      return
    }
    await route.fallback()
  })

  await page.route('**/api/admin/users/all', async (route) => {
    if (route.request().method() !== 'GET') {
      await route.fallback()
      return
    }
    await fulfillApiJson(route, 200, { code: 200, data: [] })
  })

  await page.route('**/api/audit-logs/search**', async (route) => {
    await fulfillApiJson(route, 200, {
      code: 200,
      data: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 },
    })
  })

  const ok = (data: unknown) => ({ code: 200, data })

  await page.route('**/api/reports/registration**', async (route) => {
    await fulfillApiJson(route, 200, ok({ dimension: 'DAILY', items: [] }) as any)
  })
  await page.route('**/api/reports/charge**', async (route) => {
    await fulfillApiJson(route, 200, ok({ dimension: 'DAILY', items: [] }) as any)
  })
  await page.route('**/api/reports/visit/by-department**', async (route) => {
    await fulfillApiJson(route, 200, ok([]) as any)
  })
  await page.route('**/api/reports/visit/by-doctor**', async (route) => {
    await fulfillApiJson(route, 200, ok([]) as any)
  })
  await page.route('**/api/reports/medicine/usage**', async (route) => {
    await fulfillApiJson(route, 200, ok({ items: [] }) as any)
  })
  await page.route('**/api/reports/operation/overview**', async (route) => {
    await fulfillApiJson(route, 200, ok({
      totalRegistrations: 0,
      totalVisits: 0,
      totalCharges: 0,
      totalPrescriptions: 0,
      newPatients: 0,
      registrationGrowth: 0,
      chargeGrowth: 0,
      visitGrowth: 0,
      departmentDistribution: [],
      timeDistribution: [],
    }) as any)
  })
}
