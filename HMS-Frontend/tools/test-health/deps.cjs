const fs = require('fs')
const path = require('path')
const madge = require('madge')

const repoRoot = path.resolve(__dirname, '../..')
const outDir = path.join(repoRoot, 'docs', 'reports', 'test-health')

async function main() {
  fs.mkdirSync(outDir, { recursive: true })

  const result = await madge(path.join(repoRoot, 'src'), {
    baseDir: repoRoot,
    fileExtensions: ['ts', 'tsx'],
    tsConfig: path.join(repoRoot, 'tsconfig.json'),
    includeNpm: false,
    excludeRegExp: [/\/node_modules\//],
  })

  const graph = result.obj()
  const circular = result.circular()

  fs.writeFileSync(path.join(outDir, 'frontend-deps.json'), JSON.stringify(graph, null, 2))
  fs.writeFileSync(path.join(outDir, 'frontend-cycles.json'), JSON.stringify(circular, null, 2))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})

