const fs = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '../..');

const ignoredDirNames = new Set([
  'node_modules',
  '.next',
  'out',
  'build',
  'dist',
  'playwright-report',
  'test-results',
  '.git',
]);

const allowedExtensions = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mts',
  '.mjs',
  '.cjs',
  '.json',
  '.md',
  '.yml',
  '.yaml',
  '.css',
  '.html',
  '.http',
  '.txt',
]);

const rules = [
  {
    id: 'plaintext-password',
    regex: new RegExp(`\\b(?:admin|nurse|doctor)${'123'}\\b`, 'g'),
  },
  { id: 'href-hash', regex: /href\s*=\s*["']#["']/g },
  { id: 'localhost-8080', regex: /http:\/\/localhost:8080\b/g },
];

function shouldIgnoreDir(dirPath) {
  const base = path.basename(dirPath);
  if (ignoredDirNames.has(base)) return true;
  if (dirPath.includes(`${path.sep}docs${path.sep}reports${path.sep}`)) return true;
  return false;
}

function shouldScanFile(filePath) {
  return allowedExtensions.has(path.extname(filePath));
}

function walk(dirPath, outFiles) {
  if (shouldIgnoreDir(dirPath)) return;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, outFiles);
    } else if (entry.isFile() && shouldScanFile(fullPath)) {
      outFiles.push(fullPath);
    }
  }
}

function scanFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const hits = [];
  for (const rule of rules) {
    const matches = content.match(rule.regex);
    if (matches?.length) {
      hits.push({ id: rule.id, count: matches.length });
    }
  }
  return hits;
}

const files = [];
walk(projectRoot, files);

const violations = [];
for (const file of files) {
  const hits = scanFile(file);
  if (hits.length) {
    violations.push({ file, hits });
  }
}

if (violations.length) {
  process.stderr.write('Forbidden patterns found:\n');
  for (const v of violations) {
    process.stderr.write(`- ${path.relative(projectRoot, v.file)}\n`);
    for (const hit of v.hits) {
      process.stderr.write(`  - ${hit.id}: ${hit.count}\n`);
    }
  }
  process.exit(1);
}

process.stdout.write('Forbidden patterns: OK\n');
