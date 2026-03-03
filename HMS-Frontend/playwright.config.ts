import { defineConfig, devices } from '@playwright/test';

/**
 * HMS 前端 E2E 测试配置
 * 使用 Playwright 进行端到端测试
 */

export default defineConfig({
  testDir: './e2e',
  outputDir: 'test-results',
  globalTeardown: './e2e/coverage/global-teardown',
  testMatch: [
    '**/*.real.spec.ts',
    '**/smoke.spec.ts',
    '**/auth.spec.ts',
    '**/accessibility.spec.ts',
    '**/*-simple.spec.ts',
    '**/*-page.spec.ts',
    '**/*-journey.spec.ts',
    '**/admin-user-management.spec.ts',
    '**/admin-core-pages.spec.ts',
  ],
  
  /* 每个测试的超时时间 */
  timeout: 30 * 1000,
  
  expect: {
    /* 断言超时时间 */
    timeout: 5000,
  },
  
  /* 完全并行执行 */
  fullyParallel: true,
  
  /* CI 环境下禁止只运行测试 */
  forbidOnly: !!process.env.CI,
  
  /* CI 环境下重试次数 */
  retries: process.env.PW_RETRIES ? Number(process.env.PW_RETRIES) : (process.env.CI ? 2 : 0),
  
  /* 并行工作进程数 */
  workers: process.env.PW_WORKERS ? Number(process.env.PW_WORKERS) : 1,
  
  /* 测试报告器 */
  reporter: [
    ['junit', { outputFile: 'docs/reports/test-health/playwright-junit.xml' }],
    ['html', { open: 'never' }],
    ['list'],
  ],
  
  /* 共享配置 */
  use: {
    /* 基础 URL */
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    
    /* 追踪模式 */
    trace: 'on-first-retry',
    
    /* 截图策略 */
    screenshot: 'only-on-failure',
    
    /* 视频策略 */
    video: 'retain-on-failure',
    
    /* 视口大小 */
    viewport: { width: 1280, height: 720 },
  },

  /* 项目配置 */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],

  /* 本地开发服务器配置 */
  webServer: {
    command: process.env.CI ? 'npm run build && npm run start' : 'npm run dev',
    port: 3000,
    reuseExistingServer: false,
    timeout: process.env.CI ? 300 * 1000 : 120 * 1000,
  },
});
