#!/bin/bash

# HIS 系统自动联调测试脚本
set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}    HIS 系统自动联调测试${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# 项目路径
BACKEND_DIR="$HOME/Project/HMS-backend"
FRONTEND_DIR="$HOME/Project/HMS-Frontend"
PASSED=0
FAILED=0

# 测试记录
run_test() {
    local name=$1
    local cmd=$2
    
    echo -n "测试: $name ... "
    if eval "$cmd" >/dev/null 2>&1; then
        echo -e "${GREEN}✓ 通过${NC}"
        ((PASSED++))
        return 0
    else
        echo -e "${RED}✗ 失败${NC}"
        ((FAILED++))
        return 1
    fi
}

# ========== 环境检查 ==========
echo -e "${BLUE}[1/5] 环境检查${NC}"
echo ""

run_test "后端目录存在" "test -d $BACKEND_DIR"
run_test "前端目录存在" "test -d $FRONTEND_DIR"
run_test "Docker 运行中" "docker info"
run_test "前端依赖已安装" "test -d $FRONTEND_DIR/node_modules"

echo ""

# ========== 启动后端 ==========
echo -e "${BLUE}[2/5] 启动后端服务${NC}"
echo ""

if lsof -Pi :8080 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo -e "${YELLOW}后端服务已在运行 (端口 8080)${NC}"
else
    cd "$BACKEND_DIR"
    
    if docker-compose ps | grep -q "his-app"; then
        echo "启动已有容器..."
        docker-compose start >/dev/null 2>&1
    else
        echo "创建并启动新容器..."
        docker-compose up -d >/dev/null 2>&1
    fi
    
    echo -n "等待后端服务启动"
    for i in {1..60}; do
        if curl -s http://localhost:8080/actuator/health >/dev/null 2>&1; then
            echo ""
            echo -e "${GREEN}✓ 后端服务启动成功${NC}"
            break
        fi
        echo -n "."
        sleep 1
    done
fi

run_test "后端端口 8080 可访问" "lsof -Pi :8080 -sTCP:LISTEN -t"
echo ""

# ========== 启动前端 ==========
echo -e "${BLUE}[3/5] 启动前端服务${NC}"
echo ""

if lsof -Pi :3000 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo -e "${YELLOW}前端服务已在运行 (端口 3000)${NC}"
else
    cd "$FRONTEND_DIR"
    
    # 在后台启动前端
    npm run dev > /tmp/hms-frontend-test.log 2>&1 &
    FRONTEND_PID=$!
    
    echo -n "等待前端服务启动"
    for i in {1..30}; do
        if curl -s http://localhost:3000 >/dev/null 2>&1; then
            echo ""
            echo -e "${GREEN}✓ 前端服务启动成功 (PID: $FRONTEND_PID)${NC}"
            break
        fi
        echo -n "."
        sleep 1
    done
fi

run_test "前端端口 3000 可访问" "lsof -Pi :3000 -sTCP:LISTEN -t"
echo ""

# ========== API 测试 ==========
echo -e "${BLUE}[4/5] API 接口测试${NC}"
echo ""

BASE_URL="http://localhost:8080"
HMS_TEST_PASSWORD="${HMS_TEST_PASSWORD:-}"

if [ -z "$HMS_TEST_PASSWORD" ]; then
    echo -e "${RED}缺少环境变量 HMS_TEST_PASSWORD（用于联调登录）${NC}"
    exit 1
fi

# 测试登录
LOGIN_RESP=$(curl -s -X POST "${BASE_URL}/api/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"username\":\"nurse\",\"password\":\"$HMS_TEST_PASSWORD\"}")

TOKEN=$(echo "$LOGIN_RESP" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$TOKEN" ]; then
    echo -e "${GREEN}✓ 登录接口${NC}"
    ((PASSED++))
else
    echo -e "${RED}✗ 登录接口${NC}"
    ((FAILED++))
fi

# 测试科室列表
if [ -n "$TOKEN" ]; then
    DEPT_RESP=$(curl -s "${BASE_URL}/api/common/data/departments" \
        -H "Authorization: Bearer $TOKEN")
    
    if echo "$DEPT_RESP" | grep -q '"departmentId"'; then
        COUNT=$(echo "$DEPT_RESP" | grep -o '"departmentId"' | wc -l | tr -d ' ')
        echo -e "${GREEN}✓ 科室列表接口 ($COUNT 个科室)${NC}"
        ((PASSED++))
    else
        echo -e "${RED}✗ 科室列表接口${NC}"
        ((FAILED++))
    fi
fi

# 测试医生列表
if [ -n "$TOKEN" ]; then
    DOC_RESP=$(curl -s "${BASE_URL}/api/common/data/doctors?deptId=1" \
        -H "Authorization: Bearer $TOKEN")
    
    if echo "$DOC_RESP" | grep -q '"doctorId"'; then
        COUNT=$(echo "$DOC_RESP" | grep -o '"doctorId"' | wc -l | tr -d ' ')
        echo -e "${GREEN}✓ 医生列表接口 ($COUNT 位医生)${NC}"
        ((PASSED++))
    else
        echo -e "${RED}✗ 医生列表接口${NC}"
        ((FAILED++))
    fi
fi

# 测试患者搜索
if [ -n "$TOKEN" ]; then
    SEARCH_RESP=$(curl -s "${BASE_URL}/api/nurse/patients/search?keyword=张" \
        -H "Authorization: Bearer $TOKEN")
    
    if echo "$SEARCH_RESP" | grep -q '"patientId"\|\[\]'; then
        echo -e "${GREEN}✓ 患者搜索接口${NC}"
        ((PASSED++))
    else
        echo -e "${RED}✗ 患者搜索接口${NC}"
        ((FAILED++))
    fi
fi

# 测试今日挂号
if [ -n "$TOKEN" ]; then
    REG_RESP=$(curl -s -X POST "${BASE_URL}/api/nurse/registrations/today" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d '{}')
    
    if echo "$REG_RESP" | grep -q '"registrationId"\|\[\]'; then
        COUNT=$(echo "$REG_RESP" | grep -o '"registrationId"' | wc -l | tr -d ' ')
        echo -e "${GREEN}✓ 今日挂号接口 ($COUNT 条记录)${NC}"
        ((PASSED++))
    else
        echo -e "${RED}✗ 今日挂号接口${NC}"
        ((FAILED++))
    fi
fi

# 测试创建挂号
if [ -n "$TOKEN" ]; then
    TIMESTAMP=$(date +%s)
    CREATE_RESP=$(curl -s -X POST "${BASE_URL}/api/nurse/registrations" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{
            \"patientName\": \"自动测试${TIMESTAMP}\",
            \"idCard\": \"11010119900101${TIMESTAMP: -4}\",
            \"gender\": 1,
            \"age\": 34,
            \"phone\": \"139${TIMESTAMP: -8}\",
            \"deptId\": 1,
            \"doctorId\": 1,
            \"regFee\": 20,
            \"paymentMethod\": 3
        }")
    
    REG_NO=$(echo "$CREATE_RESP" | grep -o '"regNo":"[^"]*"' | cut -d'"' -f4)
    if [ -n "$REG_NO" ]; then
        echo -e "${GREEN}✓ 创建挂号接口 ($REG_NO)${NC}"
        ((PASSED++))
    else
        echo -e "${RED}✗ 创建挂号接口${NC}"
        ((FAILED++))
    fi
fi

echo ""

# ========== 前端单元测试 ==========
echo -e "${BLUE}[5/5] 前端单元测试${NC}"
echo ""

cd "$FRONTEND_DIR"
npm run test -- --run 2>&1 | grep -E "Test Files|Tests" || true

# 检查测试结果
if npm run test -- --run 2>&1 | grep -q "failed"; then
    FAILED_TESTS=$(npm run test -- --run 2>&1 | grep "failed" | head -1)
    echo -e "${RED}✗ 前端单元测试 ($FAILED_TESTS)${NC}"
    ((FAILED++))
else
    echo -e "${GREEN}✓ 前端单元测试全部通过${NC}"
    ((PASSED++))
fi

echo ""

# ========== 测试报告 ==========
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}    测试报告${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo "统计结果:"
echo -e "  ${GREEN}通过: $PASSED${NC}"
echo -e "  ${RED}失败: $FAILED${NC}"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ 所有测试通过！${NC}"
    echo ""
    echo "访问地址:"
    echo "  前端: http://localhost:3000"
    echo "  后端: http://localhost:8080"
    echo "  文档: http://localhost:8080/swagger-ui.html"
    echo ""
    echo "测试账号:"
    echo "  护士:   nurse / ***"
    echo "  医生:   doctor / ***"
    echo "  管理员: admin / ***"
    exit 0
else
    echo -e "${RED}✗ 存在失败的测试${NC}"
    exit 1
fi
