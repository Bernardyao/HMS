const fs = require('fs')
const path = require('path')

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'))
}

function main() {
  const repoRoot = path.resolve(__dirname, '..', '..')
  const reportPath = path.join(repoRoot, 'docs', 'reports', 'test-health', 'e2e-functional-coverage.json')
  const threshold = Number(process.env.E2E_COVERAGE_THRESHOLD || '0.9')

  if (!fs.existsSync(reportPath)) {
    console.error(`缺少覆盖率报告：${reportPath}`)
    process.exit(1)
  }

  const report = readJson(reportPath)
  const overall = Number(report.overallPercent)
  if (!Number.isFinite(overall)) {
    console.error('覆盖率报告格式错误：overallPercent 非数字')
    process.exit(1)
  }

  if (overall < threshold) {
    console.error(`E2E 覆盖率未达标：${(overall * 100).toFixed(1)}% < ${(threshold * 100).toFixed(1)}%`)
    if (report.pages?.missing?.length) console.error(`缺失页面：${report.pages.missing.join(',')}`)
    if (report.journeys?.missing?.length) console.error(`缺失旅程：${report.journeys.missing.join(',')}`)
    process.exit(1)
  }

  process.exit(0)
}

main()
