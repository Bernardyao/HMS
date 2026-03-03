import type { TestInfo } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

export type FunctionalCoverageMeta = {
  pages?: string[]
  journeys?: string[]
}

type FunctionalCoverageFragment = {
  pages: string[]
  journeys: string[]
}

function uniq(items: string[]) {
  return [...new Set(items)].sort()
}

export function recordFunctionalCoverage(testInfo: TestInfo, meta: FunctionalCoverageMeta) {
  const fragment: FunctionalCoverageFragment = {
    pages: uniq(meta.pages || []),
    journeys: uniq(meta.journeys || []),
  }

  const outPath = testInfo.outputPath('functional-coverage.json')
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, JSON.stringify(fragment, null, 2))
}
