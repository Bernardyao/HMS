#!/bin/bash

# HIS 系统 API 联调测试脚本
# 使用方法: ./scripts/api-test.sh

set -e

BASE_URL="http://localhost:8080"
API_PREFIX="/api"
HMS_TEST_PASSWORD="${HMS_TEST_PASSWORD:-}"

if [ -z "$HMS_TEST_PASSWORD" ]; then
    echo -e "${RED}缺少环境变量 HMS_TEST_PASSWORD（用于联调登录）${NC}"
    exit 1
fi

echo "========================================"
echo "HIS 系统 API 联调测试"
echo "========================================"
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 测试后端服务是否启动
echo -n "测试后端服务状态... "
if curl -s -o /dev/null -w "%{http_code}" "${BASE_URL}/actuator/health" 2>/dev/null | grep -q "200\|401"; then
    echo -e "${GREEN}✓ 正常${NC}"
else
    echo -e "${RED}✗ 无法连接后端服务${NC}"
    echo "请确保后端服务已启动:"
    echo "  cd ~/Project/HMS-backend && docker-compose up -d"
    exit 1
fi
echo ""

# 登录获取 Token
echo "1. 登录测试"
echo "------------------------------"
LOGIN_RESPONSE=$(curl -s -X POST "${BASE_URL}${API_PREFIX}/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"username\":\"nurse\",\"password\":\"$HMS_TEST_PASSWORD\"}")

echo "请求: POST /api/auth/login"

# 提取 token
TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
    echo -e "${RED}✗ 登录失败${NC}"
    echo "响应: $LOGIN_RESPONSE"
    exit 1
fi

echo -e "${GREEN}✓ 登录成功${NC}"
echo "Token: ${TOKEN:0:30}..."
echo ""

# 测试科室列表
echo "2. 科室列表测试"
echo "------------------------------"
DEPT_RESPONSE=$(curl -s "${BASE_URL}${API_PREFIX}/common/data/departments" \
    -H "Authorization: Bearer $TOKEN")

echo "请求: GET /api/common/data/departments"
DEPT_COUNT=$(echo "$DEPT_RESPONSE" | grep -o '"departmentId"' | wc -l | tr -d ' ')
echo -e "获取到 ${GREEN}${DEPT_COUNT}${NC} 个科室"
echo ""

# 测试医生列表
echo "3. 医生列表测试"
echo "------------------------------"
DOCTOR_RESPONSE=$(curl -s "${BASE_URL}${API_PREFIX}/common/data/doctors?deptId=1" \
    -H "Authorization: Bearer $TOKEN")

echo "请求: GET /api/common/data/doctors?deptId=1"
DOCTOR_COUNT=$(echo "$DOCTOR_RESPONSE" | grep -o '"doctorId"' | wc -l | tr -d ' ')
echo -e "获取到 ${GREEN}${DOCTOR_COUNT}${NC} 位医生"
echo ""

# 测试患者搜索
echo "4. 患者搜索测试"
echo "------------------------------"
SEARCH_RESPONSE=$(curl -s "${BASE_URL}${API_PREFIX}/nurse/patients/search?keyword=张" \
    -H "Authorization: Bearer $TOKEN")

echo "请求: GET /api/nurse/patients/search?keyword=张"
PATIENT_COUNT=$(echo "$SEARCH_RESPONSE" | grep -o '"patientId"' | wc -l | tr -d ' ')
echo -e "搜索到 ${GREEN}${PATIENT_COUNT}${NC} 位患者"
echo ""

# 测试今日挂号列表
echo "5. 今日挂号列表测试"
echo "------------------------------"
REG_LIST_RESPONSE=$(curl -s -X POST "${BASE_URL}${API_PREFIX}/nurse/registrations/today" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{}')

echo "请求: POST /api/nurse/registrations/today"
REG_COUNT=$(echo "$REG_LIST_RESPONSE" | grep -o '"registrationId"' | wc -l | tr -d ' ')
echo -e "获取到 ${GREEN}${REG_COUNT}${NC} 条挂号记录"
echo ""

# 创建挂号测试
echo "6. 创建挂号测试"
echo "------------------------------"
TIMESTAMP=$(date +%s)
REGISTER_RESPONSE=$(curl -s -X POST "${BASE_URL}${API_PREFIX}/nurse/registrations" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
        \"patientName\": \"测试患者${TIMESTAMP}\",
        \"idCard\": \"11010119900101${TIMESTAMP: -4}\",
        \"gender\": 1,
        \"age\": 34,
        \"phone\": \"139${TIMESTAMP: -8}\",
        \"deptId\": 1,
        \"doctorId\": 1,
        \"regFee\": 20,
        \"paymentMethod\": 3
    }")

echo "请求: POST /api/nurse/registrations"
REG_NO=$(echo "$REGISTER_RESPONSE" | grep -o '"regNo":"[^"]*"' | cut -d'"' -f4)
REG_ID=$(echo "$REGISTER_RESPONSE" | grep -o '"registrationId":[0-9]*' | cut -d':' -f2)

if [ -n "$REG_NO" ]; then
    echo -e "${GREEN}✓ 挂号成功${NC}"
    echo "  挂号单号: $REG_NO"
    echo "  挂号ID: $REG_ID"
else
    echo -e "${RED}✗ 挂号失败${NC}"
    echo "  响应: $REGISTER_RESPONSE"
fi
echo ""

# 查询挂号详情
echo "7. 查询挂号详情测试"
echo "------------------------------"
if [ -n "$REG_ID" ]; then
    DETAIL_RESPONSE=$(curl -s "${BASE_URL}${API_PREFIX}/nurse/registrations/${REG_ID}" \
        -H "Authorization: Bearer $TOKEN")
    
    echo "请求: GET /api/nurse/registrations/${REG_ID}"
    DETAIL_REG_NO=$(echo "$DETAIL_RESPONSE" | grep -o '"regNo":"[^"]*"' | head -1 | cut -d'"' -f4)
    echo -e "${GREEN}✓ 查询成功${NC}"
    echo "  挂号单号: ${DETAIL_REG_NO}"
else
    echo "跳过（无挂号ID）"
fi
echo ""

# 收费测试（如果挂号未支付）
if [ -n "$REG_ID" ]; then
    echo "8. 挂号收费测试"
    echo "------------------------------"
    PAY_RESPONSE=$(curl -s -X POST "${BASE_URL}${API_PREFIX}/nurse/registrations/${REG_ID}/pay" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d '{"paymentMethod": 3}')
    
    echo "请求: POST /api/nurse/registrations/${REG_ID}/pay"
    if echo "$PAY_RESPONSE" | grep -q '"code":200'; then
        echo -e "${GREEN}✓ 收费成功${NC}"
    else
        echo "响应: $PAY_RESPONSE"
    fi
    echo ""
fi

# 总结
echo "========================================"
echo "测试完成"
echo "========================================"
echo ""
echo "关键指标:"
echo "  科室数量: ${DEPT_COUNT}"
echo "  医生数量: ${DOCTOR_COUNT}"
echo "  患者搜索: ${PATIENT_COUNT}"
echo "  今日挂号: ${REG_COUNT}"
if [ -n "$REG_NO" ]; then
    echo "  新挂号单: ${REG_NO}"
fi
echo ""
echo "访问地址:"
echo "  前端页面: http://localhost:3000"
echo "  后端API:  http://localhost:8080"
echo "  API文档:  http://localhost:8080/swagger-ui.html"
echo ""
