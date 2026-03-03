const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const repoRoot = path.resolve(__dirname, '../..')
const outDir = path.join(repoRoot, 'docs', 'reports', 'test-health')

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true })
}

function writeFile(filePath, content) {
  ensureDir(path.dirname(filePath))
  fs.writeFileSync(filePath, content)
}

function run(cmd, opts = {}) {
  try {
    return execSync(cmd, {
      cwd: repoRoot,
      stdio: opts.captureStdout ? ['inherit', 'pipe', 'inherit'] : 'inherit',
      encoding: opts.captureStdout ? 'utf8' : undefined,
      env: { ...process.env, ...opts.env },
    })
  } catch (err) {
    if (opts.captureStdout && err && typeof err.stdout === 'string') {
      return err.stdout
    }
    if (opts.captureStdout && err && Buffer.isBuffer(err.stdout)) {
      return err.stdout.toString('utf8')
    }
    throw err
  }
}

ensureDir(outDir)

const vitestJsonPath = path.join(outDir, 'vitest.json')
run(`npx vitest run --reporter=json --outputFile ${JSON.stringify(vitestJsonPath)}`)

const playwrightJsonPath = path.join(outDir, 'playwright.json')
const pwProject = process.env.PW_PROJECT || process.env.PLAYWRIGHT_PROJECT
const pwGrep = process.env.PW_GREP || process.env.PLAYWRIGHT_GREP
const pwGrepInvert = process.env.PW_GREP_INVERT || process.env.PLAYWRIGHT_GREP_INVERT

const grepArgs = []
if (pwGrep) grepArgs.push(`--grep ${JSON.stringify(pwGrep)}`)
if (pwGrepInvert) grepArgs.push(`--grep-invert ${JSON.stringify(pwGrepInvert)}`)

const playwrightCmdBase = pwProject
  ? `npx playwright test --reporter=json --project=${pwProject}`
  : 'npx playwright test --reporter=json'
const playwrightCmd = `${playwrightCmdBase} ${grepArgs.join(' ')}`.trim()
const playwrightJson = run(playwrightCmd, { captureStdout: true })
writeFile(playwrightJsonPath, playwrightJson)

const e2eCoverageTxtPath = path.join(outDir, 'e2e-functional-coverage.txt')
const e2eCoverageJsonPath = path.join(outDir, 'e2e-functional-coverage.json')
if (!fs.existsSync(e2eCoverageTxtPath) || !fs.existsSync(e2eCoverageJsonPath)) {
  const legacyTxt = run('node e2e/scripts/coverage-report.js', { captureStdout: true })
  writeFile(path.join(outDir, 'legacy-e2e-functional-coverage.txt'), legacyTxt)
}

run('node tools/test-health/deps.cjs')
run('node tools/test-health/report.cjs')
