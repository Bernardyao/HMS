const fs = require('node:fs');
const path = require('node:path');

function readText(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function writeText(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function listFilesRecursive(dirPath, predicate) {
  const result = [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      result.push(...listFilesRecursive(fullPath, predicate));
      continue;
    }
    if (predicate(fullPath)) result.push(fullPath);
  }
  return result;
}

function firstMatch(text, regex) {
  const m = text.match(regex);
  return m ? m[1] : undefined;
}

function normalizePathSegment(p) {
  if (!p) return '';
  if (p === '/') return '';
  return p.startsWith('/') ? p : `/${p}`;
}

function joinPaths(basePath, subPath) {
  const base = normalizePathSegment(basePath);
  const sub = normalizePathSegment(subPath);
  const joined = `${base}${sub}`;
  return joined.replace(/\/{2,}/g, '/');
}

function extractRequestMappingPath(javaSource) {
  const direct = firstMatch(
    javaSource,
    /@RequestMapping\s*\(\s*"([^"]+)"\s*\)/m
  );
  if (direct) return direct;

  const value = firstMatch(
    javaSource,
    /@RequestMapping\s*\(\s*value\s*=\s*"([^"]+)"[\s\S]*?\)/m
  );
  if (value) return value;

  return undefined;
}

function extractTagName(javaSource) {
  return firstMatch(javaSource, /@Tag\s*\(\s*name\s*=\s*"([^"]+)"/m);
}

function extractPreAuthorize(javaSource) {
  return firstMatch(javaSource, /@PreAuthorize\s*\(\s*"([^"]+)"\s*\)/m);
}

function extractEndpoints(javaSource) {
  const endpoints = [];

  const lines = javaSource.split(/\r?\n/);
  const window = [];
  const windowMax = 60;

  const isMethodSignatureStart = (line) => {
    if (!/\b(public|protected)\b/.test(line)) return false;
    if (/\b(class|interface|enum)\b/.test(line)) return false;
    if (!/\(/.test(line)) return false;
    if (/\)\s*;/.test(line)) return false;
    return true;
  };

  const extractMethodName = (signatureLine) => {
    const cleaned = String(signatureLine)
      .replace(/@\w+(?:\([^)]*\))?\s*/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const m = cleaned.match(/([a-zA-Z0-9_]+)\s*\(/g);
    if (!m || m.length === 0) return undefined;
    const last = m[m.length - 1];
    return last.replace(/\s*\($/, '');
  };

  const extractMappingBlock = (linesBeforeMethod) => {
    for (let i = linesBeforeMethod.length - 1; i >= 0; i--) {
      const line = linesBeforeMethod[i];
      if (/@(GetMapping|PostMapping|PutMapping|DeleteMapping|PatchMapping)\b/.test(line)) {
        return linesBeforeMethod.slice(i).join('\n');
      }
      if (/@RequestMapping\b/.test(line)) {
        return linesBeforeMethod.slice(i).join('\n');
      }
    }
    return undefined;
  };

  const parseHttpMethodAndPath = (mappingBlock) => {
    const shorthand = mappingBlock.match(/@(GetMapping|PostMapping|PutMapping|DeleteMapping|PatchMapping)\b/);
    if (shorthand) {
      const httpMethod = shorthand[1].replace('Mapping', '').toUpperCase();
      const subPath =
        firstMatch(mappingBlock, /@(?:GetMapping|PostMapping|PutMapping|DeleteMapping|PatchMapping)\s*\(\s*"([^"]*)"/m) ??
        firstMatch(mappingBlock, /value\s*=\s*"([^"]*)"/m) ??
        '';
      return { httpMethod, subPath };
    }

    if (/@RequestMapping\b/.test(mappingBlock)) {
      const subPath =
        firstMatch(mappingBlock, /@RequestMapping\s*\(\s*"([^"]*)"/m) ??
        firstMatch(mappingBlock, /value\s*=\s*"([^"]*)"/m) ??
        '';
      const httpMethod =
        firstMatch(mappingBlock, /method\s*=\s*RequestMethod\.([A-Z]+)/m) ??
        'REQUEST';
      return { httpMethod, subPath };
    }

    return undefined;
  };

  let pendingSignature = null;

  for (const line of lines) {
    window.push(line);
    if (window.length > windowMax) window.shift();

    if (pendingSignature) {
      pendingSignature.signatureLines.push(line);
      if (/\{/.test(line)) {
        const signatureText = pendingSignature.signatureLines.join(' ').replace(/\s+/g, ' ').trim();
        const methodName = extractMethodName(signatureText);
        if (methodName) {
          const mappingBlock = extractMappingBlock(pendingSignature.linesBeforeMethod);
          if (mappingBlock) {
            const parsed = parseHttpMethodAndPath(mappingBlock);
            if (parsed) {
              endpoints.push({
                httpMethod: parsed.httpMethod,
                subPath: parsed.subPath,
                methodName,
              });
            }
          }
        }
        pendingSignature = null;
      }
      continue;
    }

    if (!isMethodSignatureStart(line)) continue;

    const linesBeforeMethod = window.slice(0, window.length - 1);

    if (/\{/.test(line)) {
      const signatureText = line.replace(/\s+/g, ' ').trim();
      const methodName = extractMethodName(signatureText);
      if (!methodName) continue;

      const mappingBlock = extractMappingBlock(linesBeforeMethod);
      if (!mappingBlock) continue;

      const parsed = parseHttpMethodAndPath(mappingBlock);
      if (!parsed) continue;

      endpoints.push({
        httpMethod: parsed.httpMethod,
        subPath: parsed.subPath,
        methodName,
      });
      continue;
    }

    pendingSignature = {
      signatureLines: [line],
      linesBeforeMethod,
    };
  }

  const uniqueKey = (e) => `${e.httpMethod} ${e.subPath} ${e.methodName}`;
  const seen = new Set();
  return endpoints.filter((e) => {
    const k = uniqueKey(e);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function classifyController(basePath, className, tagName) {
  if (basePath.includes('/api/auth')) return '认证模块';
  if (basePath.includes('/api/nurse')) return '护士工作站';
  if (basePath.includes('/api/doctor')) return '医生工作站';
  if (basePath.includes('/api/pharmacist')) return '药师工作站';
  if (basePath.includes('/api/cashier')) return '收费管理';
  if (basePath.includes('/api/common')) return '公共接口';
  if (basePath.includes('/api/audit-logs')) return '审计日志(Admin)';
  if (basePath.includes('/api/admin')) return '管理员';
  if (basePath.includes('/api/reports')) return '报表';
  if (tagName) return tagName;
  return className;
}

function buildMarkdown({ generatedAt, backendRoot, controllers }) {
  const totalControllers = controllers.length;
  const totalEndpoints = controllers.reduce((sum, c) => sum + c.endpoints.length, 0);

  const byCategory = new Map();
  for (const c of controllers) {
    const cat = c.category;
    if (!byCategory.has(cat)) byCategory.set(cat, []);
    byCategory.get(cat).push(c);
  }

  const categoryStats = Array.from(byCategory.entries())
    .map(([category, list]) => ({
      category,
      controllers: list.length,
      endpoints: list.reduce((sum, x) => sum + x.endpoints.length, 0),
    }))
    .sort((a, b) => b.endpoints - a.endpoints);

  const lines = [];
  lines.push('# HMS 后端 API 完整清单');
  lines.push('');
  lines.push(`> 自动生成于 ${generatedAt}`);
  lines.push(`> 来源代码库：\`${backendRoot}\``);
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 📊 概览统计');
  lines.push('');
  lines.push('| 分类 | Controller数量 | API端点数量 |');
  lines.push('|------|----------------|-------------|');
  for (const s of categoryStats) {
    lines.push(`| ${s.category} | ${s.controllers} | ${s.endpoints} |`);
  }
  lines.push(`| **总计** | **${totalControllers}** | **${totalEndpoints}** |`);
  lines.push('');
  lines.push('---');
  lines.push('');

  const sortedControllers = [...controllers].sort((a, b) => {
    if (a.category !== b.category) return a.category.localeCompare(b.category, 'zh');
    return a.basePath.localeCompare(b.basePath);
  });

  let currentCategory = null;
  let categoryIndex = 0;
  const categoryOrder = Array.from(new Set(sortedControllers.map((c) => c.category)));

  for (const controller of sortedControllers) {
    if (controller.category !== currentCategory) {
      currentCategory = controller.category;
      categoryIndex = categoryOrder.indexOf(currentCategory) + 1;
      lines.push(`## ${categoryIndex}. ${currentCategory}`);
      lines.push('');
    }

    lines.push(`### ${controller.className}`);
    lines.push('');
    lines.push(`**基础路径**: \`${controller.basePath}\``);
    if (controller.preAuthorize) {
      lines.push(`**权限控制**: \`${controller.preAuthorize}\``);
    }
    if (controller.tagName) {
      lines.push(`**Swagger Tag**: ${controller.tagName}`);
    }
    lines.push('');

    lines.push('| 序号 | 方法 | 路径 | 方法名 |');
    lines.push('|------|------|------|--------|');
    controller.endpoints
      .sort((a, b) => {
        const p = joinPaths(controller.basePath, a.subPath).localeCompare(joinPaths(controller.basePath, b.subPath));
        if (p !== 0) return p;
        return a.httpMethod.localeCompare(b.httpMethod);
      })
      .forEach((e, idx) => {
        const fullPath = joinPaths(controller.basePath, e.subPath);
        lines.push(`| ${idx + 1} | ${e.httpMethod} | \`${fullPath}\` | \`${e.methodName}\` |`);
      });
    lines.push('');
  }

  lines.push('---');
  lines.push('');
  lines.push('*报告生成完成*');
  lines.push('');

  return lines.join('\n');
}

function main() {
  const args = process.argv.slice(2);
  const checkOnly = args.includes('--check');

  const frontendRoot = path.resolve(__dirname, '../..');
  const backendRoot = process.env.HMS_BACKEND_ROOT
    ? path.resolve(process.env.HMS_BACKEND_ROOT)
    : path.resolve(frontendRoot, '../HMS-backend');

  const controllerRoot = path.resolve(backendRoot, 'src/main/java/com/his/controller');
  const outputPath = path.resolve(frontendRoot, 'BACKEND_API_INVENTORY.md');

  if (!fs.existsSync(controllerRoot)) {
    throw new Error(`controller 目录不存在: ${controllerRoot}`);
  }

  const controllerFiles = listFilesRecursive(controllerRoot, (p) => p.endsWith('Controller.java'));
  const controllers = controllerFiles.map((filePath) => {
    const javaSource = readText(filePath);
    const className = path.basename(filePath).replace('.java', '');
    const basePath = extractRequestMappingPath(javaSource) || '';
    const tagName = extractTagName(javaSource);
    const preAuthorize = extractPreAuthorize(javaSource);
    const endpoints = extractEndpoints(javaSource).map((e) => ({
      ...e,
      subPath: e.subPath ?? '',
    }));
    const category = classifyController(basePath, className, tagName);

    return {
      filePath,
      className,
      basePath,
      tagName,
      preAuthorize,
      endpoints,
      category,
    };
  });

  const generatedAt = new Date().toISOString().slice(0, 10);
  const markdown = buildMarkdown({ generatedAt, backendRoot, controllers });

  if (checkOnly) {
    const existing = fs.existsSync(outputPath) ? readText(outputPath) : '';
    if (existing !== markdown) {
      process.stderr.write(`BACKEND_API_INVENTORY.md 不一致，请运行: npm run docs:backend-api-inventory\n`);
      process.exit(1);
    }
    return;
  }

  writeText(outputPath, markdown);
}

main();
