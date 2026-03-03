# cleanup_manifest.tsv 格式

文件位置：
- 生成于仓库根目录：`cleanup_manifest.tsv`
- 执行清理后会复制到：`.cleanup_trash/<run_id>/cleanup_manifest.tsv`

## Header

第 1 行：`run_id\t<run_id>`

第 2 行：固定表头：

`action\tsource\tdestination\tsize_bytes\treason`

## Rows

每行一条操作记录（使用 TAB 分隔）：

- `action`：`DELETE` | `DELETE_DIR` | `QUARANTINE`
- `source`：相对仓库根目录的 POSIX 路径
- `destination`：仅 `QUARANTINE` 时有值，指向 `.cleanup_trash/<run_id>/quarantine/<source>`
- `size_bytes`：扫描时统计的字节数（目录删除会在执行时再计算真实大小）
- `reason`：命中规则原因（例如 `DELETE_RULE(...)`、`GIT_IGNORED`、`FRONTEND_ORPHAN(madge)`）

