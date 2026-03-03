#!/bin/bash

# HIS 系统一键启动脚本
# 同时启动后端和前端服务

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}    HIS 医疗系统一键启动脚本${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# 检查端口占用
check_port() {
    local port=$1
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1; then
        return 0
    else
        return 1
    fi
}

# 获取项目路径
BACKEND_DIR="$HOME/Project/HMS-backend"
FRONTEND_DIR="$HOME/Project/HMS-Frontend"

# 检查目录是否存在
if [ ! -d "$BACKEND_DIR" ]; then
    echo -e "${RED}错误: 后端目录不存在: $BACKEND_DIR${NC}"
    exit 1
fi

if [ ! -d "$FRONTEND_DIR" ]; then
    echo -e "${RED}错误: 前端目录不存在: $FRONTEND_DIR${NC}"
    exit 1
fi

echo -e "${YELLOW}项目路径:${NC}"
echo "  后端: $BACKEND_DIR"
echo "  前端: $FRONTEND_DIR"
echo ""

# ========== 启动后端 ==========
echo -e "${BLUE}[1/3] 启动后端服务...${NC}"

if check_port 8080; then
    echo -e "${YELLOW}  端口 8080 已被占用，后端可能已在运行${NC}"
else
    cd "$BACKEND_DIR"
    
    # 检查 Docker 是否运行
    if ! docker info >/dev/null 2>&1; then
        echo -e "${RED}  错误: Docker 未启动，请先启动 Docker${NC}"
        exit 1
    fi
    
    # 检查容器是否已存在
    if docker-compose ps | grep -q "his-app"; then
        echo -e "${YELLOW}  后端容器已存在，尝试启动...${NC}"
        docker-compose start
    else
        echo -e "${GREEN}  创建并启动后端容器...${NC}"
        docker-compose up -d
    fi
    
    # 等待后端启动
    echo -n "  等待后端服务启动"
    for i in {1..30}; do
        if curl -s http://localhost:8080/actuator/health >/dev/null 2>&1; then
            echo ""
            echo -e "${GREEN}  ✓ 后端服务启动成功${NC}"
            break
        fi
        echo -n "."
        sleep 1
    done
    
    if ! check_port 8080; then
        echo ""
        echo -e "${RED}  ✗ 后端服务启动超时，请检查日志: docker-compose logs -f${NC}"
        exit 1
    fi
fi
echo ""

# ========== 启动前端 ==========
echo -e "${BLUE}[2/3] 启动前端服务...${NC}"

if check_port 3000; then
    echo -e "${YELLOW}  端口 3000 已被占用，前端可能已在运行${NC}"
else
    cd "$FRONTEND_DIR"
    
    # 检查 node_modules
    if [ ! -d "node_modules" ]; then
        echo -e "${YELLOW}  安装前端依赖...${NC}"
        npm install
    fi
    
    echo -e "${GREEN}  启动前端开发服务器...${NC}"
    
    # 在后台启动前端
    npm run dev > /tmp/hms-frontend.log 2>&1 &
    FRONTEND_PID=$!
    
    # 等待前端启动
    echo -n "  等待前端服务启动"
    for i in {1..30}; do
        if curl -s http://localhost:3000 >/dev/null 2>&1; then
            echo ""
            echo -e "${GREEN}  ✓ 前端服务启动成功 (PID: $FRONTEND_PID)${NC}"
            break
        fi
        echo -n "."
        sleep 1
    done
    
    if ! check_port 3000; then
        echo ""
        echo -e "${RED}  ✗ 前端服务启动失败，查看日志: tail -f /tmp/hms-frontend.log${NC}"
        exit 1
    fi
fi
echo ""

# ========== 状态检查 ==========
echo -e "${BLUE}[3/3] 服务状态检查${NC}"

echo ""
echo "  服务状态:"
if check_port 8080; then
    echo -e "  ${GREEN}✓${NC} 后端服务: http://localhost:8080"
else
    echo -e "  ${RED}✗${NC} 后端服务: 未启动"
fi

if check_port 3000; then
    echo -e "  ${GREEN}✓${NC} 前端服务: http://localhost:3000"
else
    echo -e "  ${RED}✗${NC} 前端服务: 未启动"
fi

if check_port 5433; then
    echo -e "  ${GREEN}✓${NC} 数据库服务: localhost:5433"
else
    echo -e "  ${YELLOW}!${NC} 数据库服务: 端口未暴露或内部运行"
fi

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}    所有服务已启动！${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "访问地址:"
echo "  前端页面: http://localhost:3000"
echo "  后端API:  http://localhost:8080"
echo "  API文档:  http://localhost:8080/swagger-ui.html"
echo ""
echo "测试账号:"
echo "  护士:     nurse / ***"
echo "  医生:     doctor / ***"
echo "  管理员:   admin / ***"
echo ""
echo "常用命令:"
echo "  查看后端日志: cd ~/Project/HMS-backend && docker-compose logs -f"
echo "  查看前端日志: tail -f /tmp/hms-frontend.log"
echo "  运行API测试:  ./scripts/api-test.sh"
echo "  停止所有:     docker-compose down && kill %1"
echo ""
