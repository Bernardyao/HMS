#!/bin/bash
# E2E 测试验证脚本

echo "╔════════════════════════════════════════════════════════╗"
echo "║         HMS E2E 测试验证                               ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""

# 检查 TypeScript 语法
echo "1. 检查 TypeScript 语法..."
npx tsc --noEmit e2e/*.ts e2e/**/*.ts 2>&1
if [ $? -eq 0 ]; then
    echo "   ✅ TypeScript 语法正确"
else
    echo "   ❌ TypeScript 有错误"
    exit 1
fi
echo ""

# 列出所有测试
echo "2. E2E 测试列表:"
npx playwright test --list 2>&1 | grep -E "^\s+\[|^Total"
echo ""

# 检查配置文件
echo "3. 检查 Playwright 配置..."
if [ -f "playwright.config.ts" ]; then
    echo "   ✅ playwright.config.ts 存在"
else
    echo "   ❌ playwright.config.ts 不存在"
    exit 1
fi
echo ""

echo "╔════════════════════════════════════════════════════════╗"
echo "║         ✅ E2E 测试验证完成                            ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""
echo "运行测试:"
echo "  npm run test:e2e              # 运行所有 E2E 测试"
echo "  npx playwright test --list    # 列出所有测试"
echo ""
