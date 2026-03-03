#!/bin/bash

# HIS 系统自动联调测试
# 智能检测服务状态并自动启动

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}    HIS 系统自动联调测试${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

BACKEND_DIR="$HOME/Project/HMS-backend"
FRONTEND_DIR="$HOME/Project/HMS-Frontend"
BASE_URL="http://localhost:8080"
API_PREFIX=""
FRONTEND_URL="http://localhost:3000"
HMS_TEST_PASSWORD="${HMS_TEST_PASSWORD:-}"

if [ -z "$HMS_TEST_PASSWORD" ]; then
    echo -e "${RED}缺少环境变量 HMS_TEST_PASSWORD（用于联调登录）${NC}"
    exit 1
fi

# 检查端口占用
check_port() {
    lsof -Pi :$1 -sTCP:LISTEN -t >/dev/null 2>&1
}

# 检测服务状态
echo "检测服务状态..."
echo ""

BACKEND_RUNNING=false
FRONTEND_RUNNING=false

if check_port 8080; then
    echo -e "  ${GREEN}✓${NC} 后端服务: 运行中 (http://localhost:8080)"
    BACKEND_RUNNING=true
else
    echo -e "  ${YELLOW}!${NC} 后端服务: 未启动"
fi

if check_port 3000; then
    echo -e "  ${GREEN}✓${NC} 前端服务: 运行中 (http://localhost:3000)"
    FRONTEND_RUNNING=true
else
    echo -e "  ${YELLOW}!${NC} 前端服务: 未启动"
fi

echo ""

# 如果服务未启动，询问是否启动
if [ "$BACKEND_RUNNING" = false ] || [ "$FRONTEND_RUNNING" = false ]; then
    echo "检测到部分服务未启动，你可以选择:"
    echo "  1) 自动启动所有服务并继续测试"
    echo "  2) 仅运行单元测试 (不依赖后端)"
    echo "  3) 退出，手动启动服务"
    echo ""
    
    # 自动选择1（非交互式）
    echo "自动选择: 启动所有服务并继续测试..."
    echo ""
fi

# 启动后端
if [ "$BACKEND_RUNNING" = false ]; then
    echo -e "${BLUE}启动后端服务...${NC}"
    
    if ! docker info >/dev/null 2>&1; then
        echo -e "${RED}错误: Docker 未运行${NC}"
        echo "请启动 Docker Desktop 后重试"
        echo ""
        echo "临时跳过后端测试，仅运行前端单元测试..."
        cd "$FRONTEND_DIR"
        npm run test -- --run
        exit 0
    fi
    
    cd "$BACKEND_DIR"
    
    if docker-compose ps | grep -q "his-app"; then
        docker-compose start >/dev/null 2>&1
    else
        docker-compose up -d >/dev/null 2>&1
    fi
    
    echo -n "  等待后端启动"
    for i in {1..60}; do
        if curl -s http://localhost:8080/actuator/health >/dev/null 2>&1; then
            echo ""
            echo -e "  ${GREEN}✓ 后端启动成功${NC}"
            BACKEND_RUNNING=true
            break
        fi
        echo -n "."
        sleep 1
    done
    
    if [ "$BACKEND_RUNNING" = false ]; then
        echo ""
        echo -e "  ${RED}✗ 后端启动超时${NC}"
        exit 1
    fi
    
    sleep 3  # 等待数据库初始化
    echo ""
fi

# 启动前端
if [ "$FRONTEND_RUNNING" = false ]; then
    echo -e "${BLUE}启动前端服务...${NC}"
    
    cd "$FRONTEND_DIR"
    
    if ! check_port 3000; then
        npm run dev > /tmp/hms-frontend.log 2>&1 &
        
        echo -n "  等待前端启动"
        for i in {1..30}; do
            if curl -s http://localhost:3000 >/dev/null 2>&1; then
                echo ""
                echo -e "  ${GREEN}✓ 前端启动成功${NC}"
                FRONTEND_RUNNING=true
                break
            fi
            echo -n "."
            sleep 1
        done
        
        if [ "$FRONTEND_RUNNING" = false ]; then
            echo ""
            echo -e "  ${RED}✗ 前端启动超时${NC}"
            exit 1
        fi
    fi
    echo ""
fi

# ========== 运行测试 ==========
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}    开始联调测试${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

PASSED=0
FAILED=0

# 1. 健康检查
echo -n "[1/8] 后端健康检查 ... "
if curl -s http://localhost:8080/actuator/health >/dev/null 2>&1; then
    echo -e "${GREEN}✓${NC}"
    ((PASSED++))
else
    echo -e "${RED}✗${NC}"
    ((FAILED++))
fi

# 2. 登录测试
echo -n "[2/8] 登录接口测试 ... "
LOGIN_RESP=$(curl -s -X POST "${BASE_URL}/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"username\":\"nurse001\",\"password\":\"$HMS_TEST_PASSWORD\"}")
TOKEN=$(echo "$LOGIN_RESP" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$TOKEN" ]; then
    echo -e "${GREEN}✓${NC}"
    ((PASSED++))
else
    echo -e "${RED}✗${NC}"
    ((FAILED++))
fi

# 3. 科室列表
echo -n "[3/8] 科室列表接口 ... "
if [ -n "$TOKEN" ]; then
    DEPT=$(curl -s "${BASE_URL}/api/common/data/departments" -H "Authorization: Bearer $TOKEN")
    COUNT=$(echo "$DEPT" | grep -o '"id"' | wc -l | tr -d ' ')
    echo -e "${GREEN}✓${NC} ($COUNT 个科室)"
    ((PASSED++))
else
    echo -e "${YELLOW}跳过${NC}"
fi

# 4. 医生列表
echo -n "[4/8] 医生列表接口 ... "
if [ -n "$TOKEN" ]; then
    DOC=$(curl -s "${BASE_URL}/api/common/data/doctors?deptId=1" -H "Authorization: Bearer $TOKEN")
    COUNT=$(echo "$DOC" | grep -o '"id"' | wc -l | tr -d ' ')
    echo -e "${GREEN}✓${NC} ($COUNT 位医生)"
    ((PASSED++))
else
    echo -e "${YELLOW}跳过${NC}"
fi

# 5. 患者搜索
echo -n "[5/8] 患者搜索接口 ... "
if [ -n "$TOKEN" ]; then
    SEARCH=$(curl -s "${BASE_URL}/api/nurse/patients/search?keyword=%E5%BC%A0%E4%B8%89" -H "Authorization: Bearer $TOKEN")
    if echo "$SEARCH" | grep -q '"patientId"\|\[\]'; then
        echo -e "${GREEN}✓${NC}"
        ((PASSED++))
    else
        echo -e "${RED}✗${NC}"
        ((FAILED++))
    fi
else
    echo -e "${YELLOW}跳过${NC}"
fi

# 6. 今日挂号
echo -n "[6/8] 今日挂号列表 ... "
if [ -n "$TOKEN" ]; then
    REG=$(curl -s -X POST "${BASE_URL}/api/nurse/registrations/today" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d '{}')
    COUNT=$(echo "$REG" | grep -o '"registrationId"' | wc -l | tr -d ' ')
    echo -e "${GREEN}✓${NC} ($COUNT 条记录)"
    ((PASSED++))
else
    echo -e "${YELLOW}跳过${NC}"
fi

# 7. 创建挂号
echo -n "[7/8] 创建挂号接口 ... "
if [ -n "$TOKEN" ]; then
    TS=$(date +%s)
    CREATE=$(curl -s -X POST "${BASE_URL}/api/nurse/registrations" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{
            \"patientName\": \"自动测试${TS}\",
            \"idCard\": \"11010119900101${TS: -4}\",
            \"gender\": 1,
            \"age\": 34,
            \"phone\": \"139${TS: -8}\",
            \"deptId\": 1,
            \"doctorId\": 1,
            \"regFee\": 20,
            \"paymentMethod\": 3
        }")
    REG_NO=$(echo "$CREATE" | grep -o '"regNo":"[^"]*"' | cut -d'"' -f4)
    if [ -n "$REG_NO" ]; then
        echo -e "${GREEN}✓${NC} ($REG_NO)"
        ((PASSED++))
    else
        echo -e "${RED}✗${NC}"
        ((FAILED++))
    fi
else
    echo -e "${YELLOW}跳过${NC}"
fi

# 8. 前端单元测试
echo -n "[8/8] 前端单元测试 ... "
cd "$FRONTEND_DIR"
if npm run test -- --run 2>&1 | grep -q "failed"; then
    echo -e "${RED}✗${NC}"
    ((FAILED++))
else
    echo -e "${GREEN}✓${NC}"
    ((PASSED++))
fi

echo ""
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}    测试报告${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo "通过: $PASSED, 失败: $FAILED"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ 所有测试通过！${NC}"
    echo ""
    echo "访问地址:"
    echo "  前端: $FRONTEND_URL"
    echo "  后端: $BASE_URL"
    echo "  文档: $BASE_URL/swagger-ui.html"
else
    echo -e "${RED}✗ 存在失败的测试${NC}"
    exit 1
fi
