const fs = require('fs')
const path = require('path')

const repoRoot = path.resolve(__dirname, '../..')
const outDir = path.join(repoRoot, 'docs', 'reports', 'e2e')
const testHealthDir = path.join(repoRoot, 'docs', 'reports', 'test-health')

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'))
}

function fmtMs(ms) {
  if (!ms) return '0s'
  return `${(ms / 1000).toFixed(2)}s`
}

function fmtMin(ms) {
  if (!ms) return '0.00min'
  return `${(ms / 60000).toFixed(2)}min`
}

function main() {
  fs.mkdirSync(outDir, { recursive: true })

  const auditPath = path.join(outDir, 'audit.json')
  const audit = fs.existsSync(auditPath) ? readJson(auditPath) : null

  const pwPath = path.join(testHealthDir, 'playwright.json')
  const pw = fs.existsSync(pwPath) ? readJson(pwPath) : null

  const vitestPath = path.join(testHealthDir, 'vitest.json')
  const vitest = fs.existsSync(vitestPath) ? readJson(vitestPath) : null

  const lines = []
  lines.push('# HMS-Frontend E2E 基线报告（自动生成）')
  lines.push('')
  lines.push(`生成时间：${new Date().toLocaleString('zh-CN')}`)
  lines.push('')
  lines.push('## 现状摘要')

  if (pw?.stats) {
    const stats = pw.stats
    const total = (stats.expected || 0) + (stats.unexpected || 0) + (stats.flaky || 0) + (stats.skipped || 0)
    lines.push(`- Playwright：total=${total} expected=${stats.expected || 0} unexpected=${stats.unexpected || 0} flaky=${stats.flaky || 0} skipped=${stats.skipped || 0} duration=${fmtMin(stats.duration)}`)
  } else {
    lines.push('- Playwright：缺少 docs/reports/test-health/playwright.json（请先运行 npm run test:health）')
  }

  if (typeof vitest?.numTotalTests === 'number') {
    lines.push(`- Vitest：total=${vitest.numTotalTests} passed=${vitest.numPassedTests || 0} failed=${vitest.numFailedTests || 0}`)
  } else {
    lines.push('- Vitest：缺少 docs/reports/test-health/vitest.json（请先运行 npm run test:health）')
  }

  if (audit?.totals) {
    lines.push(`- 硬等待：count=${audit.totals.waitForTimeoutCount} total=${fmtMin(audit.totals.waitForTimeoutTotalMs)} max=${fmtMs(audit.totals.waitForTimeoutMaxMs)}`)
    lines.push(`- route/mock：count=${audit.totals.routeCount}（含 spec/pages/utils/fixtures）`)
    lines.push(`- reload：count=${audit.totals.reloadCount}`)
  } else {
    lines.push('- 静态审计：缺少 docs/reports/e2e/audit.json（请先运行 node tools/e2e-audit/audit.cjs）')
  }

  lines.push('')
  lines.push('## 硬等待 Top（按总等待时间）')
  if (audit?.topTimeoutFiles?.length) {
    for (const t of audit.topTimeoutFiles.slice(0, 10)) {
      lines.push(`- ${fmtMin(t.waitForTimeoutTotalMs)} (${t.waitForTimeoutCount}x, max=${fmtMs(t.waitForTimeoutMaxMs)}) ${t.file}`)
    }
  } else {
    lines.push('- 无数据')
  }

  lines.push('')
  lines.push('## route/mock Top（按出现次数）')
  if (audit?.topRouteFiles?.length) {
    for (const t of audit.topRouteFiles.slice(0, 10)) {
      lines.push(`- ${t.routeCount}x ${t.file}`)
    }
  } else {
    lines.push('- 无数据')
  }

  lines.push('')
  lines.push('## 原始数据')
  lines.push('- docs/reports/test-health/playwright.json')
  lines.push('- docs/reports/test-health/vitest.json')
  lines.push('- docs/reports/e2e/audit.json')
  lines.push('')

  fs.writeFileSync(path.join(outDir, 'BASELINE.md'), lines.join('\n'))
}

main()
