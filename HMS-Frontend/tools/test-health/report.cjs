const fs = require('fs')
const path = require('path')

const repoRoot = path.resolve(__dirname, '../..')
const outDir = path.join(repoRoot, 'docs', 'reports', 'test-health')

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

function safeNumber(n) {
  return typeof n === 'number' && Number.isFinite(n) ? n : 0
}

function summarizeVitest(vitestJson) {
  const summary = {
    total: 0,
    passed: 0,
    failed: 0,
    skipped: 0,
    durationMs: 0,
  }

  if (vitestJson && typeof vitestJson === 'object') {
    if (typeof vitestJson.numTotalTests === 'number') {
      summary.total = vitestJson.numTotalTests
      summary.passed = safeNumber(vitestJson.numPassedTests)
      summary.failed = safeNumber(vitestJson.numFailedTests)
      summary.skipped = safeNumber(vitestJson.numPendingTests) + safeNumber(vitestJson.numSkippedTests)
      const testResults = Array.isArray(vitestJson.testResults) ? vitestJson.testResults : []
      const starts = testResults.map((r) => safeNumber(r.startTime)).filter(Boolean)
      const ends = testResults.map((r) => safeNumber(r.endTime)).filter(Boolean)
      if (starts.length && ends.length) {
        summary.durationMs = Math.max(...ends) - Math.min(...starts)
      }
      return summary
    }

    const testResults = Array.isArray(vitestJson.testResults) ? vitestJson.testResults : []
    for (const file of testResults) {
      const assertions = Array.isArray(file.assertionResults) ? file.assertionResults : []
      for (const a of assertions) {
        summary.total += 1
        const status = a.status
        if (status === 'passed') summary.passed += 1
        else if (status === 'failed') summary.failed += 1
        else summary.skipped += 1
      }
      summary.durationMs += safeNumber(file.perfStats?.end) - safeNumber(file.perfStats?.start)
    }
  }

  return summary
}

function walkPlaywrightSuites(suites, onTest) {
  for (const suite of suites || []) {
    walkPlaywrightSuites(suite.suites, onTest)
    for (const spec of suite.specs || []) {
      for (const test of spec.tests || []) onTest(test, spec, suite)
    }
  }
}

function summarizePlaywright(pwJson) {
  const summary = {
    total: 0,
    passed: 0,
    failed: 0,
    skipped: 0,
    flaky: 0,
    durationMs: 0,
    slowTests: [],
  }

  const stats = pwJson?.stats || {}
  summary.durationMs = safeNumber(stats.duration)
  summary.passed = safeNumber(stats.expected)
  summary.failed = safeNumber(stats.unexpected)
  summary.flaky = safeNumber(stats.flaky)
  summary.skipped = safeNumber(stats.skipped)
  summary.total = summary.passed + summary.failed + summary.flaky + summary.skipped

  walkPlaywrightSuites(pwJson?.suites, (test, spec, suite) => {
    const maxDuration = Math.max(
      0,
      ...((test.results || []).map((r) => safeNumber(r.duration)))
    )
    if (maxDuration > 2000) {
      const titles = []
      if (suite?.title) titles.push(suite.title)
      if (spec?.title) titles.push(spec.title)
      summary.slowTests.push({
        title: titles.filter(Boolean).join(' > '),
        durationMs: maxDuration,
        location: spec?.file ? `${spec.file}:${spec.line}` : undefined,
      })
    }
  })

  summary.slowTests.sort((a, b) => b.durationMs - a.durationMs)
  summary.slowTests = summary.slowTests.slice(0, 20)

  return summary
}

function fmtMs(ms) {
  if (!ms) return '0s'
  return `${(ms / 1000).toFixed(2)}s`
}

function renderMarkdown(vitest, pw, cyclesCount) {
  const lines = []
  lines.push('# HMS 前端测试健康度快照（自动生成）')
  lines.push('')
  lines.push('## 统计')
  lines.push(`- Vitest：total=${vitest.total} passed=${vitest.passed} failed=${vitest.failed} skipped=${vitest.skipped} duration=${fmtMs(vitest.durationMs)}`)
  lines.push(`- Playwright：total=${pw.total} passed=${pw.passed} failed=${pw.failed} flaky=${pw.flaky} skipped=${pw.skipped} duration=${fmtMs(pw.durationMs)}`)
  lines.push(`- 依赖循环：${cyclesCount}`)
  lines.push('')
  lines.push('## 慢用例（>2s，Top20）')
  if (!pw.slowTests.length) {
    lines.push('- 无')
  } else {
    for (const t of pw.slowTests) {
      lines.push(`- ${t.durationMs}ms ${t.location ? `(${t.location}) ` : ''}${t.title}`)
    }
  }
  lines.push('')
  lines.push('## 原始数据')
  lines.push('- docs/reports/test-health/vitest.json')
  lines.push('- docs/reports/test-health/playwright.json')
  lines.push('- docs/reports/test-health/e2e-functional-coverage.txt')
  lines.push('- docs/reports/test-health/frontend-deps.json')
  lines.push('- docs/reports/test-health/frontend-cycles.json')
  lines.push('')
  return lines.join('\n')
}

function main() {
  const vitestPath = path.join(outDir, 'vitest.json')
  const playwrightPath = path.join(outDir, 'playwright.json')
  const cyclesPath = path.join(outDir, 'frontend-cycles.json')

  const vitestJson = fs.existsSync(vitestPath) ? readJson(vitestPath) : null
  const pwJson = fs.existsSync(playwrightPath) ? readJson(playwrightPath) : null
  const cycles = fs.existsSync(cyclesPath) ? readJson(cyclesPath) : []

  const vitestSummary = summarizeVitest(vitestJson)
  const pwSummary = summarizePlaywright(pwJson)
  const md = renderMarkdown(vitestSummary, pwSummary, Array.isArray(cycles) ? cycles.length : 0)

  fs.writeFileSync(path.join(outDir, 'frontend-test-health.md'), md)
}

main()
