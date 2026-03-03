#!/bin/bash

# HIS 后端本地启动脚本（无需 Docker）
# 使用本地 PostgreSQL 数据库

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

BACKEND_DIR="$HOME/Project/HMS-backend"
DB_NAME="his_project"
DB_USER="postgres"
DB_PASSWORD="${DB_PASSWORD:-}"
JWT_SECRET="${JWT_SECRET:-}"

if [ -z "$DB_PASSWORD" ]; then
    echo -e "${RED}缺少环境变量 DB_PASSWORD${NC}"
    exit 1
fi

if [ -z "$JWT_SECRET" ]; then
    echo -e "${RED}缺少环境变量 JWT_SECRET${NC}"
    exit 1
fi

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}    HIS 后端本地启动脚本${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# 检查 PostgreSQL
echo "检查 PostgreSQL..."
if ! pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
    echo -e "${RED}错误: PostgreSQL 未运行${NC}"
    echo "请启动 PostgreSQL:"
    echo "  brew services start postgresql@14"
    exit 1
fi
echo -e "${GREEN}✓ PostgreSQL 运行中${NC}"
echo ""

# 检查数据库
echo "检查数据库..."
if ! psql -h localhost -p 5432 -U postgres -l 2>/dev/null | grep -q "$DB_NAME"; then
    echo -e "${YELLOW}数据库 $DB_NAME 不存在，正在创建...${NC}"
    
    # 创建数据库
    createdb -h localhost -p 5432 -U postgres "$DB_NAME" 2>/dev/null || {
        echo -e "${RED}创建数据库失败${NC}"
        echo "请检查 PostgreSQL 权限设置"
        exit 1
    }
    
    echo -e "${GREEN}✓ 数据库创建成功${NC}"
else
    echo -e "${GREEN}✓ 数据库已存在${NC}"
fi
echo ""

# 进入后端目录
cd "$BACKEND_DIR"

# 设置环境变量
export DB_USERNAME="$DB_USER"
export DB_PASSWORD="$DB_PASSWORD"
export SPRING_PROFILES_ACTIVE="dev"
export JWT_SECRET="$JWT_SECRET"

echo "启动配置:"
echo "  数据库: postgresql://localhost:5432/$DB_NAME"
echo "  用户名: $DB_USER"
echo "  环境: dev"
echo ""

# 检查是否有构建好的 JAR
if [ -f "build/libs/HMS-backend-0.0.1-SNAPSHOT.jar" ]; then
    echo -e "${GREEN}使用已构建的 JAR 文件启动...${NC}"
    echo ""
    java -jar build/libs/HMS-backend-0.0.1-SNAPSHOT.jar \
        --spring.profiles.active=dev
elif [ -f "build/libs/HMS-backend-0.0.1-SNAPSHOT-plain.jar" ]; then
    echo -e "${YELLOW}使用 plain JAR 启动（可能缺少依赖）...${NC}"
    echo "建议先运行: ./gradlew bootJar"
    echo ""
    java -jar build/libs/HMS-backend-0.0.1-SNAPSHOT-plain.jar \
        --spring.profiles.active=dev
else
    echo -e "${YELLOW}未找到 JAR 文件，使用 Gradle 启动...${NC}"
    echo ""
    ./gradlew bootRun --args='--spring.profiles.active=dev'
fi
