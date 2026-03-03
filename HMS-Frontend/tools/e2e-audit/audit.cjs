const fs = require('fs')
const path = require('path')

const repoRoot = path.resolve(__dirname, '../..')
const e2eRoot = path.join(repoRoot, 'e2e')
const outDir = path.join(repoRoot, 'docs', 'reports', 'e2e')

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true })
}

function listFiles(dir, predicate) {
  const out = []
  const stack = [dir]
  while (stack.length) {
    const cur = stack.pop()
    const entries = fs.readdirSync(cur, { withFileTypes: true })
    for (const e of entries) {
      const p = path.join(cur, e.name)
      if (e.isDirectory()) stack.push(p)
      else if (predicate(p)) out.push(p)
    }
  }
  return out
}

function readText(p) {
  return fs.readFileSync(p, 'utf8')
}

function sum(arr) {
  return arr.reduce((a, b) => a + b, 0)
}

function extractNumericTimeouts(text) {
  const timeouts = []
  const re = /waitForTimeout\s*\(\s*(\d+)\s*\)/g
  let m
  while ((m = re.exec(text))) {
    const ms = Number(m[1])
    if (Number.isFinite(ms)) timeouts.push(ms)
  }
  return timeouts
}

function countMatches(text, re) {
  const m = text.match(re)
  return m ? m.length : 0
}

function main() {
  ensureDir(outDir)

  const specFiles = listFiles(e2eRoot, (p) => p.endsWith('.spec.ts') || p.endsWith('.spec.tsx'))
  const pageFiles = listFiles(path.join(e2eRoot, 'pages'), (p) => p.endsWith('.ts') || p.endsWith('.tsx'))
  const utilFiles = listFiles(path.join(e2eRoot, 'utils'), (p) => p.endsWith('.ts') || p.endsWith('.tsx'))
  const fixtureFiles = listFiles(path.join(e2eRoot, 'fixtures'), (p) => p.endsWith('.ts') || p.endsWith('.tsx'))

  const groups = [
    { kind: 'spec', files: specFiles },
    { kind: 'pages', files: pageFiles },
    { kind: 'utils', files: utilFiles },
    { kind: 'fixtures', files: fixtureFiles },
  ]

  const fileMetrics = []
  for (const g of groups) {
    for (const absPath of g.files) {
      const text = readText(absPath)
      const rel = path.relative(repoRoot, absPath)
      const timeouts = extractNumericTimeouts(text)
      const routeCount =
        countMatches(text, /\bpage\.route\s*\(/g) +
        countMatches(text, /\.route\s*\(\s*['"`]/g)
      const reloadCount = countMatches(text, /\bpage\.reload\s*\(/g)
      fileMetrics.push({
        kind: g.kind,
        file: rel,
        waitForTimeoutCount: timeouts.length,
        waitForTimeoutTotalMs: sum(timeouts),
        waitForTimeoutMaxMs: timeouts.length ? Math.max(...timeouts) : 0,
        routeCount,
        reloadCount,
      })
    }
  }

  const totals = {
    files: fileMetrics.length,
    waitForTimeoutCount: sum(fileMetrics.map((m) => m.waitForTimeoutCount)),
    waitForTimeoutTotalMs: sum(fileMetrics.map((m) => m.waitForTimeoutTotalMs)),
    waitForTimeoutMaxMs: Math.max(0, ...fileMetrics.map((m) => m.waitForTimeoutMaxMs)),
    routeCount: sum(fileMetrics.map((m) => m.routeCount)),
    reloadCount: sum(fileMetrics.map((m) => m.reloadCount)),
  }

  const byKind = {}
  for (const m of fileMetrics) {
    const k = m.kind
    if (!byKind[k]) {
      byKind[k] = { files: 0, waitForTimeoutCount: 0, waitForTimeoutTotalMs: 0, routeCount: 0, reloadCount: 0 }
    }
    byKind[k].files += 1
    byKind[k].waitForTimeoutCount += m.waitForTimeoutCount
    byKind[k].waitForTimeoutTotalMs += m.waitForTimeoutTotalMs
    byKind[k].routeCount += m.routeCount
    byKind[k].reloadCount += m.reloadCount
  }

  const topTimeoutFiles = [...fileMetrics]
    .filter((m) => m.waitForTimeoutCount)
    .sort((a, b) => b.waitForTimeoutTotalMs - a.waitForTimeoutTotalMs)
    .slice(0, 20)

  const topRouteFiles = [...fileMetrics]
    .filter((m) => m.routeCount)
    .sort((a, b) => b.routeCount - a.routeCount)
    .slice(0, 20)

  const report = {
    generatedAt: new Date().toISOString(),
    totals,
    byKind,
    topTimeoutFiles,
    topRouteFiles,
  }

  fs.writeFileSync(path.join(outDir, 'audit.json'), JSON.stringify(report, null, 2))
}

main()
