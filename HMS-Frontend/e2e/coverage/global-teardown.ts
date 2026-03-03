import fs from 'node:fs'
import path from 'node:path'
import { buildFunctionalCoverageSummary, writeFunctionalCoverageOutputs } from './report'

function listFiles(dir: string, predicate: (p: string) => boolean) {
  const out: string[] = []
  const stack = [dir]
  while (stack.length) {
    const cur = stack.pop()!
    if (!fs.existsSync(cur)) continue
    const entries = fs.readdirSync(cur, { withFileTypes: true })
    for (const e of entries) {
      const p = path.join(cur, e.name)
      if (e.isDirectory()) stack.push(p)
      else if (predicate(p)) out.push(p)
    }
  }
  return out
}

function readJson(p: string) {
  return JSON.parse(fs.readFileSync(p, 'utf8'))
}

async function globalTeardown() {
  const repoRoot = path.resolve(__dirname, '../..')
  const outputDir = process.env.PW_OUTPUT_DIR || path.join(repoRoot, 'test-results')
  const fragments = listFiles(outputDir, (p) => p.endsWith('functional-coverage.json')).map(readJson)
  const summary = buildFunctionalCoverageSummary(fragments)
  writeFunctionalCoverageOutputs(summary, path.join(repoRoot, 'docs', 'reports', 'test-health'))
}

export default globalTeardown
