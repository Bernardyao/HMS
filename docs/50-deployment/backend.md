# HMS 后端部署与运维

## 1. 环境要求

- Java：OpenJDK 17
- 数据库：PostgreSQL 14+
- 端口：默认 8080
- 资源建议：2GB+ 内存（生产建议 4GB+）

## 2. 配置与密钥

- 本地示例：`.env.example`
- 生产环境：通过环境变量/环境文件注入，**禁止把密钥写进仓库**

关键变量：
```bash
SPRING_PROFILES_ACTIVE=prod
DB_HOST=localhost
DB_PASSWORD=your_secure_password
JWT_SECRET=$(openssl rand -base64 32)  # 生成强密钥
```

## 3. 构建制品

```bash
./gradlew clean build -x test
```

产物默认在：`build/libs/*.jar`

## 4. Docker 部署（推荐）

```bash
# 配置环境变量
cp .env.example .env

# 启动
docker compose up -d

# 验证
curl http://localhost:8080/actuator/health
```

## 5. Systemd 部署（Linux）

```ini
[Unit]
Description=HIS Application
After=network.target postgresql.service

[Service]
Type=simple
User=his
Group=his
WorkingDirectory=/opt/his
Environment="SPRING_PROFILES_ACTIVE=prod"
EnvironmentFile=/opt/his/.env
ExecStart=/usr/bin/java -Xmx2g -Xms2g -XX:+UseG1GC -jar /opt/his/his.jar
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

## 6. Nginx 反向代理

注意事项：
- Cookie 模式下需要正确的 CORS 与 allow-credentials
- 生产环境建议启用 HTTPS

## 7. 数据库迁移

Flyway 默认在应用启动时自动迁移。详见 [DB_MIGRATIONS.md](../20-architecture/backend/db-migrations.md)

## 8. 备份与恢复

建议策略：
- 全量备份 + 定期校验恢复
- 审计日志单独归档

```bash
# 备份
pg_dump -U his_user -h localhost his_db > backup.sql

# 恢复
psql -U his_user -h localhost his_db < backup.sql
```

## 9. 应用升级流程

1. 备份数据库
2. 构建新制品并部署
3. 重启服务
4. 验证健康检查
5. 观察指标与日志
