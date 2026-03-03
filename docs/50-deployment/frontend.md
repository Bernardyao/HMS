# HMS 前端部署指南

## 📋 概述

本文档描述 HMS 医疗管理系统前端的部署流程，支持 Docker 容器化部署和静态托管两种方式。

## 🛠️ 环境要求

### 开发环境
- Node.js 20+
- npm 10+ 或 pnpm/yarn
- Git

### 生产环境
- Docker 20.10+（推荐）
- 或支持 Node.js 20+ 的服务器
- Nginx/Apache（静态托管时）

## 📦 本地开发与构建

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制环境变量示例文件：

```bash
cp .env.example .env.local
```

编辑 `.env.local`：

```env
# API 配置
NEXT_PUBLIC_API_URL=http://localhost:8080

# 应用配置
NEXT_PUBLIC_APP_NAME=HIS医疗系统
NODE_ENV=development
```

### 3. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

### 4. 生产构建

```bash
npm run build
```

构建输出位于 `.next/standalone/`（standalone 模式）

## 🐳 Docker 部署

### 快速启动

```bash
# 构建镜像
docker build -t hms-frontend .

# 运行容器
docker run -d \
  --name hms-frontend \
  -p 3000:3000 \
  -e NEXT_PUBLIC_API_URL=http://backend:8080 \
  hms-frontend
```

### 使用 Docker Compose

```yaml
version: '3.8'

services:
  frontend:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: hms-frontend
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://backend:8080
      - NODE_ENV=production
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "node", "-e", "require('http').get('http://localhost:3000', (r) => process.exit(r.statusCode === 200 ? 0 : 1))"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
```

## 🌐 静态托管部署

### Nginx 配置示例

```nginx
server {
    listen 80;
    server_name his.example.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name his.example.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    # 安全头
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    location / {
        root /var/www/hms-frontend/out;
        try_files $uri $uri.html $uri/ =404;
    }

    # API 代理
    location /api/ {
        proxy_pass http://backend:8080/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## 🔒 安全配置

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security: max-age=63072000`

## 📊 监控与健康检查

```bash
curl http://localhost:3000
# 期望返回: 200 OK
```
