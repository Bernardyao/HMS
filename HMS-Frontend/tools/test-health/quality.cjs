const fs = require('fs')
const path = require('path')

const repoRoot = path.resolve(__dirname, '../..')
const outDir = path.join(repoRoot, 'docs', 'reports', 'test-health')

const vitestGlobRoot = path.join(repoRoot, 'src')
const playwrightGlobRoot = path.join(repoRoot, 'e2e')

function listFiles(dir, predicate) {
  const out = []
  const stack = [dir]
  while (stack.length) {
    const cur = stack.pop()
    const entries = fs.readdirSync(cur, { withFileTypes: true })
    for (const e of entries) {
      const p = path.join(cur, e.name)
      if (e.isDirectory()) {
        stack.push(p)
      } else if (predicate(p)) {
        out.push(p)
      }
    }
  }
  return out
}

function splitTests(source, markerRegex) {
  const parts = source.split(markerRegex)
  return parts.slice(1)
}

function computeQualityForFiles(files, kind) {
  const result = {
    kind,
    files: files.length,
    tests: 0,
    testsWithExpect: 0,
    negativeTests: 0,
    hasOnly: [],
    hasSkip: [],
    missingExpectFiles: [],
  }

  const negativeHints = [
    'rejects',
    'toThrow',
    'toThrowError',
    'timedOut',
    '401',
    '403',
    '404',
    '500',
    '错误',
    '异常',
    '失败',
    '无权限',
    'not found',
    'forbidden',
    'unauthorized',
  ]

  const expectHint = 'expect('

  for (const filePath of files) {
    const text = fs.readFileSync(filePath, 'utf8')
    const rel = path.relative(repoRoot, filePath)

    if (/\b(test|it|describe)\.only\(/.test(text) || /\bonly:\s*true\b/.test(text)) result.hasOnly.push(rel)
    if (/\b(test|it|describe)\.skip\(/.test(text)) result.hasSkip.push(rel)
    if (!text.includes(expectHint)) result.missingExpectFiles.push(rel)

    const chunks =
      kind === 'vitest'
        ? splitTests(text, /\bit\s*\(/)
        : splitTests(text, /\btest\s*\(/)

    for (const chunk of chunks) {
      result.tests += 1
      const window = chunk.slice(0, 4000)
      if (window.includes(expectHint)) result.testsWithExpect += 1
      if (negativeHints.some((h) => window.includes(h))) result.negativeTests += 1
    }
  }

  return result
}

function main() {
  fs.mkdirSync(outDir, { recursive: true })

  const vitestFiles = listFiles(vitestGlobRoot, (p) => p.endsWith('.test.ts') || p.endsWith('.test.tsx'))
  const playwrightFiles = listFiles(playwrightGlobRoot, (p) => p.endsWith('.spec.ts') || p.endsWith('.spec.tsx'))

  const vitestQuality = computeQualityForFiles(vitestFiles, 'vitest')
  const playwrightQuality = computeQualityForFiles(playwrightFiles, 'playwright')

  const report = { vitest: vitestQuality, playwright: playwrightQuality }
  fs.writeFileSync(path.join(outDir, 'frontend-quality.json'), JSON.stringify(report, null, 2))

  const vitestNegativeRatio = vitestQuality.tests ? vitestQuality.negativeTests / vitestQuality.tests : 0
  const md = []
  md.push('# HMS 前端测试质量检查（自动生成）')
  md.push('')
  md.push('## Vitest')
  md.push(`- files=${vitestQuality.files} tests=${vitestQuality.tests} withExpect=${vitestQuality.testsWithExpect}`)
  md.push(`- negativeTests=${vitestQuality.negativeTests} negativeRatio=${(vitestNegativeRatio * 100).toFixed(2)}%`)
  md.push(`- onlyFiles=${vitestQuality.hasOnly.length} skipFiles=${vitestQuality.hasSkip.length} missingExpectFiles=${vitestQuality.missingExpectFiles.length}`)
  md.push('')
  md.push('## Playwright')
  md.push(`- files=${playwrightQuality.files} tests=${playwrightQuality.tests} withExpect=${playwrightQuality.testsWithExpect}`)
  md.push(`- negativeTests=${playwrightQuality.negativeTests}`)
  md.push(`- onlyFiles=${playwrightQuality.hasOnly.length} skipFiles=${playwrightQuality.hasSkip.length} missingExpectFiles=${playwrightQuality.missingExpectFiles.length}`)
  md.push('')
  md.push('## 失败条件')
  md.push('- 不允许出现 *.only 或 *.skip')
  md.push('- Vitest 负面路径占比必须 ≥ 30%')
  md.push('')

  fs.writeFileSync(path.join(outDir, 'frontend-quality.md'), md.join('\n'))

  const failures = []
  if (vitestQuality.hasOnly.length || playwrightQuality.hasOnly.length) {
    failures.push(`存在 only: ${(vitestQuality.hasOnly.concat(playwrightQuality.hasOnly)).slice(0, 5).join(', ')}`)
  }
  if (vitestQuality.hasSkip.length || playwrightQuality.hasSkip.length) {
    failures.push(`存在 skip: ${(vitestQuality.hasSkip.concat(playwrightQuality.hasSkip)).slice(0, 5).join(', ')}`)
  }
  if (vitestNegativeRatio < 0.3) failures.push(`Vitest 负面路径占比不足：${(vitestNegativeRatio * 100).toFixed(2)}% < 30%`)

  if (failures.length) {
    for (const f of failures) console.error(f)
    process.exit(1)
  }
}

main()
