# 仓库清理工具（安全模式）

该工具用于从仓库根目录递归扫描无关文件，并按规则生成待清理清单；在人工确认后执行删除/隔离；最后生成清理报告与可逆回滚脚本。

## 设计原则

- 默认只删除可再生的构建产物、临时文件、IDE 文件、以及 Git 忽略但遗留的文件
- 对“疑似有用但无引用”的文件只隔离到 `.cleanup_trash/`，保留 `keepDays` 天后可 GC
- 删除前必须先 dry-run 生成清单并人工确认（通过 run_id 绑定确认）
- 白名单（关键配置/源码）优先级最高，禁止误删

## 使用方式（在仓库根目录）

### 1) 生成待清理清单（不会修改文件）

```bash
node tools/cleanup/cleanup.mjs --dry-run
```

生成：
- `cleanup_candidates.md`
- `cleanup_manifest.tsv`

### 2) 执行清理（需要 run_id 二次确认）

```bash
node tools/cleanup/cleanup.mjs --apply --confirm <run_id>
```

生成：
- `cleanup_report.md`
- `.cleanup_trash/<run_id>/...`（隔离文件）

### 3) 一键回滚（恢复隔离文件）

```bash
./restore_cleanup.sh <run_id>
```

### 4) 清理隔离区（7 天自动销毁）

```bash
node tools/cleanup/cleanup.mjs --gc --keep-days 7
```

## 配置

- 规则文件：`tools/cleanup/cleanup.config.json`
- 你可以在其中调整：白名单、可删除目录、保留天数、引用扫描范围等

