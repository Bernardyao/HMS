import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

function toPosixPath(p) {
  return p.split(path.sep).join("/");
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function globToRegExp(glob) {
  const normalized = toPosixPath(glob);
  let pattern = "";
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];
    if (ch === "*" && next === "*") {
      const nextNext = normalized[i + 2];
      if (nextNext === "/") {
        pattern += "(?:.*/)?";
        i += 2;
        continue;
      }
      pattern += ".*";
      i += 1;
      continue;
    }
    if (ch === "*") {
      pattern += "[^/]*";
      continue;
    }
    if (ch === "?") {
      pattern += "[^/]";
      continue;
    }
    pattern += escapeRegExp(ch);
  }
  return new RegExp(`^${pattern}$`);
}

function compileGlobs(globs) {
  return globs.map((g) => ({ glob: g, re: globToRegExp(g) }));
}

function matchesAny(compiled, relPosixPath) {
  for (const item of compiled) {
    if (item.re.test(relPosixPath)) return item.glob;
  }
  return null;
}

function parseArgs(argv) {
  const args = {
    dryRun: true,
    apply: false,
    gc: false,
    keepDays: undefined,
    confirm: null,
    configPath: null,
  };

  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--dry-run") {
      args.dryRun = true;
      args.apply = false;
      continue;
    }
    if (a === "--apply") {
      args.apply = true;
      args.dryRun = false;
      continue;
    }
    if (a === "--gc") {
      args.gc = true;
      args.dryRun = false;
      args.apply = false;
      continue;
    }
    if (a === "--keep-days") {
      const v = argv[i + 1];
      if (!v) throw new Error("--keep-days requires a value");
      args.keepDays = Number(v);
      i += 1;
      continue;
    }
    if (a === "--confirm") {
      const v = argv[i + 1];
      if (!v) throw new Error("--confirm requires a value");
      args.confirm = v;
      i += 1;
      continue;
    }
    if (a === "--config") {
      const v = argv[i + 1];
      if (!v) throw new Error("--config requires a value");
      args.configPath = v;
      i += 1;
      continue;
    }
    throw new Error(`Unknown argument: ${a}`);
  }

  return args;
}

function formatDateForRunId(d) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

async function pathExists(p) {
  try {
    await fs.stat(p);
    return true;
  } catch {
    return false;
  }
}

async function statSafe(p) {
  try {
    return await fs.stat(p);
  } catch {
    return null;
  }
}

async function listRunDirs(trashAbs) {
  const entries = await fs.readdir(trashAbs, { withFileTypes: true }).catch(() => []);
  return entries.filter((e) => e.isDirectory()).map((e) => path.join(trashAbs, e.name));
}

function parseGitCleanOutput(stdout) {
  const lines = stdout.split("\n").map((l) => l.trim()).filter(Boolean);
  const paths = [];
  for (const line of lines) {
    const prefix = "Would remove ";
    if (!line.startsWith(prefix)) continue;
    const p = line.slice(prefix.length).trim();
    if (!p) continue;
    paths.push(p);
  }
  return paths;
}

function uniq(arr) {
  return Array.from(new Set(arr));
}

function normalizeRel(rel) {
  const posix = toPosixPath(rel);
  return posix.replace(/^\.\//, "");
}

function tsvEscape(s) {
  return String(s).replace(/\t/g, " ").replace(/\r?\n/g, " ");
}

function parseManifestTsv(text) {
  const lines = text.split("\n").map((l) => l.replace(/\r$/, ""));
  const first = (lines[0] ?? "").trim();
  const m = /^run_id\t(.+)$/.exec(first);
  if (!m) throw new Error("cleanup_manifest.tsv is missing run_id header");
  const runId = m[1];

  const items = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    if (line.startsWith("action\tsource\tdestination\tsize_bytes\treason")) continue;
    if (line.startsWith("run_id\t")) continue;
    const parts = line.split("\t");
    if (parts.length < 5) continue;
    const [action, source, destination, sizeBytesRaw, ...reasonParts] = parts;
    const sizeBytes = Number(sizeBytesRaw) || 0;
    const reason = reasonParts.join("\t");
    items.push({
      action,
      source,
      destination,
      sizeBytes,
      reason,
    });
  }

  return { runId, items };
}

async function collectTextTokens({ rootAbs, ignoreDirNames, maxFileSizeBytes, searchFileGlobs, sourceRoots }) {
  const compiled = compileGlobs(searchFileGlobs.map((g) => g.replace(/^\.\/+/, "")));
  const tokenSet = new Set();

  async function walkDir(absDir, relDir) {
    const dirName = path.basename(absDir);
    if (ignoreDirNames.has(dirName)) return;
    const entries = await fs.readdir(absDir, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      const abs = path.join(absDir, entry.name);
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
      const relNorm = normalizeRel(rel);

      if (entry.isDirectory()) {
        await walkDir(abs, relNorm);
        continue;
      }
      if (!entry.isFile()) continue;

      const matched = matchesAny(compiled, relNorm);
      if (!matched) continue;
      const st = await statSafe(abs);
      if (!st || st.size > maxFileSizeBytes) continue;

      const buf = await fs.readFile(abs).catch(() => null);
      if (!buf) continue;
      const text = buf.toString("utf8");
      const re = /[A-Za-z0-9][A-Za-z0-9._-]{1,160}/g;
      let m;
      while ((m = re.exec(text))) {
        tokenSet.add(m[0]);
        if (tokenSet.size > 250000) return;
      }
    }
  }

  for (const sr of sourceRoots) {
    const abs = path.join(rootAbs, sr);
    if (!(await pathExists(abs))) continue;
    await walkDir(abs, normalizeRel(sr));
    if (tokenSet.size > 250000) break;
  }

  return tokenSet;
}

async function runMadgeOrphans({ rootAbs, cfg }) {
  if (!cfg?.enabled) return [];
  const cwdAbs = path.join(rootAbs, cfg.cwd);
  const madgeBinAbs = path.join(cwdAbs, cfg.madgeBin);
  if (!(await pathExists(madgeBinAbs))) return [];

  const args = [
    "--orphans",
    "--json",
    "--extensions",
    (cfg.extensions ?? []).join(","),
    "--ts-config",
    "tsconfig.json",
    cfg.entryPath,
  ];

  const stdout = execFileSync(madgeBinAbs, args, { cwd: cwdAbs, encoding: "utf8" });
  const parsed = JSON.parse(stdout);
  if (Array.isArray(parsed)) return parsed;
  if (parsed && Array.isArray(parsed.orphans)) return parsed.orphans;
  if (parsed && Array.isArray(parsed.result)) return parsed.result;
  return [];
}

function isSubpath(relPath, parentRel) {
  const a = normalizeRel(relPath);
  const b = normalizeRel(parentRel).replace(/\/+$/, "");
  return a === b || a.startsWith(`${b}/`);
}

async function main() {
  const args = parseArgs(process.argv);
  const scriptAbs = fileURLToPath(import.meta.url);
  const scriptDirAbs = path.dirname(scriptAbs);
  const rootAbs = path.resolve(scriptDirAbs, "../..");

  const configAbs = args.configPath
    ? path.resolve(process.cwd(), args.configPath)
    : path.join(rootAbs, "tools/cleanup/cleanup.config.json");

  const configRaw = await fs.readFile(configAbs, "utf8");
  const config = JSON.parse(configRaw);

  const ignoreDirNames = new Set(config.ignoreDirs ?? []);

  const protectedCompiled = compileGlobs(config.protectedGlobs ?? []);
  const deleteCompiled = compileGlobs(config.deleteGlobs ?? []);
  const quarantineCompiled = compileGlobs(config.quarantineGlobs ?? []);

  const runsBaseAbs = path.join(rootAbs, "tools/cleanup/runs");

  const legacyManifestAbs = path.join(rootAbs, "cleanup_manifest.tsv");

  function getRunOutputPaths(runId) {
    const runOutDirAbs = path.join(runsBaseAbs, runId);
    return {
      runOutDirAbs,
      manifestAbs: path.join(runOutDirAbs, "cleanup_manifest.tsv"),
      candidatesAbs: path.join(runOutDirAbs, "cleanup_candidates.md"),
      reportAbs: path.join(runOutDirAbs, "cleanup_report.md"),
    };
  }

  const trashAbs = path.join(rootAbs, config.trashDir ?? ".cleanup_trash");
  const keepDays = args.keepDays ?? config.keepDays ?? 7;

  if (args.gc) {
    if (!(await pathExists(trashAbs))) process.exit(0);
    const now = Date.now();
    const thresholdMs = keepDays * 24 * 60 * 60 * 1000;
    const runDirs = await listRunDirs(trashAbs);
    let deletedRuns = 0;
    let deletedBytes = 0;
    for (const runDirAbs of runDirs) {
      const st = await statSafe(runDirAbs);
      if (!st) continue;
      if (now - st.mtimeMs < thresholdMs) continue;

      const sizeBytes = await (async function dirSize(abs) {
        let sum = 0;
        const entries = await fs.readdir(abs, { withFileTypes: true }).catch(() => []);
        for (const e of entries) {
          const p = path.join(abs, e.name);
          if (e.isDirectory()) sum += await dirSize(p);
          else if (e.isFile()) {
            const s = await statSafe(p);
            if (s) sum += s.size;
          }
        }
        return sum;
      })(runDirAbs);

      await fs.rm(runDirAbs, { recursive: true, force: true });
      deletedRuns += 1;
      deletedBytes += sizeBytes;
    }
    process.stdout.write(`GC deleted_runs=${deletedRuns} deleted_bytes=${deletedBytes}\n`);
    process.exit(0);
  }

  if (args.apply) {
    if (!args.confirm) throw new Error("--apply requires --confirm <run_id>");
    const preferredManifestAbs = getRunOutputPaths(args.confirm).manifestAbs;
    const manifestAbsUsed = (await pathExists(preferredManifestAbs)) ? preferredManifestAbs : legacyManifestAbs;
    const manifestText = await fs.readFile(manifestAbsUsed, "utf8");
    const { runId, items } = parseManifestTsv(manifestText);
    if (runId !== args.confirm) throw new Error(`run_id mismatch: manifest=${runId} confirm=${args.confirm}`);

    for (const item of items) {
      const protectedHit = matchesAny(protectedCompiled, item.source);
      if (protectedHit) throw new Error(`Refusing to apply on protected path: ${item.source} (${protectedHit})`);
    }

    const { runOutDirAbs, reportAbs } = getRunOutputPaths(runId);
    await fs.mkdir(runOutDirAbs, { recursive: true });

    const runDirAbs = path.join(trashAbs, runId);
    await fs.mkdir(runDirAbs, { recursive: true });
    await fs.copyFile(manifestAbsUsed, path.join(runDirAbs, "cleanup_manifest.tsv"));

    let deletedBytes = 0;
    let quarantinedBytes = 0;
    let deletedCount = 0;
    let quarantinedCount = 0;

    async function dirSize(abs) {
      let sum = 0;
      const entries = await fs.readdir(abs, { withFileTypes: true }).catch(() => []);
      for (const e of entries) {
        const p = path.join(abs, e.name);
        if (e.isDirectory()) sum += await dirSize(p);
        else if (e.isFile()) {
          const s = await statSafe(p);
          if (s) sum += s.size;
        }
      }
      return sum;
    }

    for (const item of items) {
      const srcAbs = path.join(rootAbs, item.source);

      if (item.action === "DELETE") {
        const st = await statSafe(srcAbs);
        deletedBytes += st?.size ?? item.sizeBytes ?? 0;
        deletedCount += 1;
        await fs.rm(srcAbs, { force: true });
        continue;
      }

      if (item.action === "DELETE_DIR") {
        const st = await statSafe(srcAbs);
        if (st?.isDirectory()) {
          const bytes = await dirSize(srcAbs);
          deletedBytes += bytes;
          deletedCount += 1;
          await fs.rm(srcAbs, { recursive: true, force: true });
        }
        continue;
      }

      if (item.action === "QUARANTINE") {
        const destRel = normalizeRel(item.destination);
        const expectedPrefix = normalizeRel(path.join(config.trashDir ?? ".cleanup_trash", runId)) + "/";
        if (!destRel.startsWith(expectedPrefix)) {
          throw new Error(`Invalid quarantine destination (path escape?): ${item.destination}`);
        }
        const destAbs = path.join(rootAbs, destRel);
        await fs.mkdir(path.dirname(destAbs), { recursive: true });
        const st = await statSafe(srcAbs);
        quarantinedBytes += st?.size ?? item.sizeBytes ?? 0;
        quarantinedCount += 1;
        await fs.rename(srcAbs, destAbs).catch(async () => {
          await fs.copyFile(srcAbs, destAbs);
          await fs.rm(srcAbs, { force: true });
        });
      }
    }

    async function removeEmptyDirs(absDir) {
      const dirName = path.basename(absDir);
      if (ignoreDirNames.has(dirName)) return false;
      const entries = await fs.readdir(absDir, { withFileTypes: true }).catch(() => []);
      let hasFiles = false;
      for (const entry of entries) {
        const abs = path.join(absDir, entry.name);
        if (entry.isDirectory()) {
          const removed = await removeEmptyDirs(abs);
          if (!removed) hasFiles = true;
        } else {
          hasFiles = true;
        }
      }
      if (hasFiles) return false;
      await fs.rmdir(absDir).catch(() => {});
      return true;
    }

    await removeEmptyDirs(rootAbs);

    const remainingFiles = await (async function countFiles(absDir) {
      const dirName = path.basename(absDir);
      if (ignoreDirNames.has(dirName)) return 0;
      let count = 0;
      const entries = await fs.readdir(absDir, { withFileTypes: true }).catch(() => []);
      for (const entry of entries) {
        const abs = path.join(absDir, entry.name);
        if (entry.isDirectory()) count += await countFiles(abs);
        else if (entry.isFile()) count += 1;
      }
      return count;
    })(rootAbs);

    const deletes = items.filter((p) => p.action === "DELETE" || p.action === "DELETE_DIR");
    const quarantines = items.filter((p) => p.action === "QUARANTINE");

    const report = [];
    report.push(`# Cleanup Report`);
    report.push(``);
    report.push(`- run_id: ${runId}`);
    report.push(`- deleted_entries: ${deletedCount}`);
    report.push(`- quarantined_files: ${quarantinedCount}`);
    report.push(`- freed_bytes_now: ${deletedBytes}`);
    report.push(`- quarantined_bytes_reclaimable_after_gc: ${quarantinedBytes}`);
    report.push(`- remaining_files: ${remainingFiles}`);
    report.push(``);
    report.push(`## Deleted`);
    report.push(``);
    for (const d of deletes.sort((a, b) => a.source.localeCompare(b.source))) {
      report.push(`- ${d.source} (${d.action}) — ${d.reason}`);
    }
    report.push(``);
    report.push(`## Quarantined`);
    report.push(``);
    for (const q of quarantines.sort((a, b) => a.source.localeCompare(b.source))) {
      report.push(`- ${q.source} — ${q.reason}`);
    }

    await fs.writeFile(reportAbs, report.join("\n") + "\n", "utf8");
    process.stdout.write(`APPLY done run_id=${runId}\n`);
    process.stdout.write(`- ${toPosixPath(reportAbs)}\n`);
    process.exit(0);
  }

  const runId = formatDateForRunId(new Date());
  const { runOutDirAbs, manifestAbs, candidatesAbs } = getRunOutputPaths(runId);
  await fs.mkdir(runOutDirAbs, { recursive: true });

  const tokens = await collectTextTokens({
    rootAbs,
    ignoreDirNames,
    maxFileSizeBytes: config.referenceScan?.maxFileSizeBytes ?? 5000000,
    searchFileGlobs: config.referenceScan?.searchFileGlobs ?? [],
    sourceRoots: config.referenceScan?.sourceRoots ?? [],
  });

  const madgeOrphans = await runMadgeOrphans({ rootAbs, cfg: config.frontendOrphans });
  const madgeOrphanRel = new Set();
  if (config.frontendOrphans?.cwd) {
    for (const p of madgeOrphans) {
      madgeOrphanRel.add(normalizeRel(path.join(config.frontendOrphans.cwd, p)));
    }
  }

  let gitIgnored = [];
  try {
    const out = execFileSync("git", ["clean", "-ndX"], { cwd: rootAbs, encoding: "utf8" });
    const raw = parseGitCleanOutput(out);
    const expanded = [];
    for (const p of raw) {
      const n = normalizeRel(p);
      if (!n) continue;
      expanded.push(n);
      if (n.endsWith("/")) expanded.push(n.replace(/\/+$/, ""));
    }
    gitIgnored = uniq(expanded);
  } catch {
    gitIgnored = [];
  }

  const gitIgnoredSet = new Set(gitIgnored);

  const planned = [];
  const reasons = {
    delete: new Map(),
    quarantine: new Map(),
    skip: new Map(),
  };

  function classify(relNorm, isDir) {
    const protectedHit = matchesAny(protectedCompiled, relNorm) ?? (isDir ? matchesAny(protectedCompiled, `${relNorm}/`) : null);
    if (protectedHit) {
      reasons.skip.set(relNorm, `PROTECTED(${protectedHit})`);
      return null;
    }

    const quarantineHit = matchesAny(quarantineCompiled, relNorm) ?? (isDir ? matchesAny(quarantineCompiled, `${relNorm}/`) : null);
    if (quarantineHit) {
      reasons.quarantine.set(relNorm, `QUARANTINE_RULE(${quarantineHit})`);
      return { action: "QUARANTINE", reason: `QUARANTINE_RULE(${quarantineHit})` };
    }

    const deleteHit = matchesAny(deleteCompiled, relNorm) ?? (isDir ? matchesAny(deleteCompiled, `${relNorm}/`) : null);
    if (deleteHit) {
      reasons.delete.set(relNorm, `DELETE_RULE(${deleteHit})`);
      return { action: isDir ? "DELETE_DIR" : "DELETE", reason: `DELETE_RULE(${deleteHit})` };
    }

    if (gitIgnoredSet.has(relNorm)) {
      reasons.delete.set(relNorm, "GIT_IGNORED");
      return { action: isDir ? "DELETE_DIR" : "DELETE", reason: "GIT_IGNORED" };
    }

    if (madgeOrphanRel.has(relNorm)) {
      reasons.quarantine.set(relNorm, "FRONTEND_ORPHAN(madge)");
      return { action: "QUARANTINE", reason: "FRONTEND_ORPHAN(madge)" };
    }

    const base = path.posix.basename(relNorm);
    if (base && !tokens.has(base) && base.includes(".") && !isDir) {
      if (isSubpath(relNorm, ".trae") || isSubpath(relNorm, "HMS-backend/.sisyphus") || isSubpath(relNorm, "HMS-backend/.jules")) {
        reasons.quarantine.set(relNorm, "UNREFERENCED_BASENAME");
        return { action: "QUARANTINE", reason: "UNREFERENCED_BASENAME" };
      }
    }

    return null;
  }

  const deleteDirBases = [];
  for (const dGlob of config.deleteGlobs ?? []) {
    if (!dGlob.endsWith("/**")) continue;
    const base = dGlob.replace(/\/\*\*$/, "");
    if (!base) continue;
    deleteDirBases.push(base);
  }
  for (const qGlob of config.quarantineGlobs ?? []) {
    if (!qGlob.endsWith("/**")) continue;
    const base = qGlob.replace(/\/\*\*$/, "");
    if (!base) continue;
  }

  const deleteDirCandidates = uniq(deleteDirBases).map(normalizeRel);
  for (const rel of deleteDirCandidates) {
    const abs = path.join(rootAbs, rel);
    const st = await statSafe(abs);
    if (!st || !st.isDirectory()) continue;
    const cls = classify(rel, true);
    if (!cls) continue;
    planned.push({ action: cls.action, source: rel, dest: "", sizeBytes: 0, reason: cls.reason });
  }

  const gitIgnoredDirs = gitIgnored.filter((p) => p.endsWith("/")).map((p) => p.replace(/\/+$/, ""));
  for (const rel of uniq(gitIgnoredDirs)) {
    const abs = path.join(rootAbs, rel);
    const st = await statSafe(abs);
    if (!st || !st.isDirectory()) continue;
    const cls = classify(rel, true);
    if (!cls) continue;
    planned.push({ action: cls.action, source: rel, dest: "", sizeBytes: 0, reason: cls.reason });
  }

  async function walk(absDir, relDir) {
    const dirName = path.basename(absDir);
    if (ignoreDirNames.has(dirName)) return;
    const entries = await fs.readdir(absDir, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      const abs = path.join(absDir, entry.name);
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
      const relNorm = normalizeRel(rel);

      if (entry.isDirectory()) {
        const cls = classify(relNorm, true);
        if (cls?.action === "DELETE_DIR") continue;
        await walk(abs, relNorm);
        continue;
      }
      if (!entry.isFile()) continue;

      const cls = classify(relNorm, false);
      if (!cls) continue;

      const st = await statSafe(abs);
      const sizeBytes = st?.size ?? 0;
      planned.push({ action: cls.action, source: relNorm, dest: "", sizeBytes, reason: cls.reason });
    }
  }

  await walk(rootAbs, "");

  const dedupKey = new Set();
  const finalPlanned = [];
  for (const p of planned) {
    const key = `${p.action}\t${p.source}`;
    if (dedupKey.has(key)) continue;
    dedupKey.add(key);
    finalPlanned.push(p);
  }

  const deletes = finalPlanned.filter((p) => p.action === "DELETE" || p.action === "DELETE_DIR");
  const quarantines = finalPlanned.filter((p) => p.action === "QUARANTINE");

  const manifestLines = [];
  manifestLines.push(`run_id\t${runId}`);
  manifestLines.push(`action\tsource\tdestination\tsize_bytes\treason`);

  for (const item of finalPlanned) {
    let dest = "";
    if (item.action === "QUARANTINE") {
      dest = normalizeRel(path.join(config.trashDir ?? ".cleanup_trash", runId, "quarantine", item.source));
    }
    manifestLines.push(
      `${tsvEscape(item.action)}\t${tsvEscape(item.source)}\t${tsvEscape(dest)}\t${tsvEscape(item.sizeBytes)}\t${tsvEscape(item.reason)}`,
    );
  }

  const md = [];
  md.push(`# Cleanup Candidates`);
  md.push(``);
  md.push(`- run_id: ${runId}`);
  md.push(`- root: ${toPosixPath(rootAbs)}`);
  md.push(`- keepDays: ${keepDays}`);
  md.push(``);
  md.push(`## Delete（安全可删）`);
  md.push(``);
  for (const d of deletes.sort((a, b) => a.source.localeCompare(b.source))) {
    md.push(`- ${d.source} (${d.action}) — ${d.reason}`);
  }
  md.push(``);
  md.push(`## Quarantine（先隔离）`);
  md.push(``);
  for (const q of quarantines.sort((a, b) => a.source.localeCompare(b.source))) {
    md.push(`- ${q.source} — ${q.reason}`);
  }

  await fs.writeFile(manifestAbs, manifestLines.join("\n") + "\n", "utf8");
  await fs.writeFile(candidatesAbs, md.join("\n") + "\n", "utf8");

  process.stdout.write(`DRY_RUN done run_id=${runId}\n`);
  process.stdout.write(`- ${toPosixPath(candidatesAbs)}\n`);
  process.stdout.write(`- ${toPosixPath(manifestAbs)}\n`);
  process.exit(0);
}

main().catch((e) => {
  process.stderr.write(String(e?.stack ?? e) + "\n");
  process.exit(1);
});
