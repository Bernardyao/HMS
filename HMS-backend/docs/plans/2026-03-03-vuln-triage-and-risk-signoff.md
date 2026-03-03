# Dependency Vulnerability Triage Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 完成 dependency-check 高危漏洞三分类，并落地抑制规则与风险签署材料。

**Architecture:** 读取 dependency-check JSON 报告做去重与归并，按可升级/需抑制/暂缓接受三类出具清单。对可证伪条目写入 suppression（含理由、到期、责任人），并输出 MR 可用结论。

**Tech Stack:** Gradle, OWASP Dependency-Check, jq, Markdown

---

### Task 1: 提取与归并漏洞
**Files:**
- Read: `build/reports/dependency-check-report.json`
- Create: `docs/security/2026-03-03-vulnerability-triage.md`

### Task 2: 三分类判定
**Files:**
- Modify: `docs/security/2026-03-03-vulnerability-triage.md`

### Task 3: 抑制规则落地
**Files:**
- Modify: `config/dependency-check/suppressions.xml`

### Task 4: 验证与结论
**Files:**
- Modify: `docs/security/2026-03-03-vulnerability-triage.md`
