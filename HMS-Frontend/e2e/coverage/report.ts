import fs from 'node:fs'
import path from 'node:path'
import { manifest } from './manifest'

export type FunctionalCoverageSummary = {
  generatedAt: string
  coveredPages: string[]
  coveredJourneys: string[]
  pages: {
    coveredWeight: number
    totalWeight: number
    percent: number
    missing: string[]
  }
  journeys: {
    coveredWeight: number
    totalWeight: number
    percent: number
    missing: string[]
  }
  overallPercent: number
}

type Fragment = { pages?: string[]; journeys?: string[] }

function uniq(items: string[]) {
  return [...new Set(items)].sort()
}

function pct(n: number, d: number) {
  if (!d) return 1
  return n / d
}

export function buildFunctionalCoverageSummary(fragments: Fragment[]): FunctionalCoverageSummary {
  const coveredPages = uniq(fragments.flatMap((f) => f.pages || []))
  const coveredJourneys = uniq(fragments.flatMap((f) => f.journeys || []))

  const pageWeights = new Map(manifest.pages.map((p) => [p.name, p.weight]))
  const journeyWeights = new Map(manifest.journeys.map((j) => [j.name, j.weight]))

  const totalPageWeight = manifest.pages.reduce((a, b) => a + b.weight, 0)
  const totalJourneyWeight = manifest.journeys.reduce((a, b) => a + b.weight, 0)

  const coveredPageWeight = coveredPages.reduce((acc, name) => acc + (pageWeights.get(name) || 0), 0)
  const coveredJourneyWeight = coveredJourneys.reduce((acc, name) => acc + (journeyWeights.get(name) || 0), 0)

  const missingPages = manifest.pages.map((p) => p.name).filter((n) => !coveredPages.includes(n))
  const missingJourneys = manifest.journeys.map((j) => j.name).filter((n) => !coveredJourneys.includes(n))

  const pagesPercent = pct(coveredPageWeight, totalPageWeight)
  const journeysPercent = pct(coveredJourneyWeight, totalJourneyWeight)
  const overallPercent = (pagesPercent + journeysPercent) / 2

  return {
    generatedAt: new Date().toISOString(),
    coveredPages,
    coveredJourneys,
    pages: {
      coveredWeight: coveredPageWeight,
      totalWeight: totalPageWeight,
      percent: pagesPercent,
      missing: missingPages,
    },
    journeys: {
      coveredWeight: coveredJourneyWeight,
      totalWeight: totalJourneyWeight,
      percent: journeysPercent,
      missing: missingJourneys,
    },
    overallPercent,
  }
}

export function writeFunctionalCoverageOutputs(summary: FunctionalCoverageSummary, outDir: string) {
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, 'e2e-functional-coverage.json'), JSON.stringify(summary, null, 2))

  const lines: string[] = []
  lines.push(`overall=${(summary.overallPercent * 100).toFixed(1)}%`)
  lines.push(`pages=${(summary.pages.percent * 100).toFixed(1)}% journeys=${(summary.journeys.percent * 100).toFixed(1)}%`)
  lines.push(`pagesCovered=${summary.coveredPages.length}/${manifest.pages.length} journeysCovered=${summary.coveredJourneys.length}/${manifest.journeys.length}`)
  if (summary.pages.missing.length) lines.push(`missingPages=${summary.pages.missing.join(',')}`)
  if (summary.journeys.missing.length) lines.push(`missingJourneys=${summary.journeys.missing.join(',')}`)
  lines.push('')
  fs.writeFileSync(path.join(outDir, 'e2e-functional-coverage.txt'), lines.join('\n'))
}
