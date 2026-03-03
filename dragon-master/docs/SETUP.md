# 驯龙大师 - 项目初始化指南 v1.0

## 1. 开发环境要求

### 1.1 系统要求

- **操作系统**: Windows 10+/macOS 12+/Linux (Ubuntu 20.04+)
- **Node.js**: v20.x LTS (推荐 v20.11.0+)
- **包管理器**: pnpm v8.x (推荐) 或 npm v10.x
- **数据库**: PostgreSQL 15+
- **Docker**: v24.x (可选，用于容器化部署)

### 1.2 开发工具

- **代码编辑器**: VS Code (推荐) 或 WebStorm
- **数据库工具**: pgAdmin / DBeaver / TablePlus
- **API 测试**: Postman / Insomnia
- **版本控制**: Git 2.40+

---

## 2. 项目结构

```
dragon-master/
├── client/                 # 前端游戏项目
│   ├── src/
│   │   ├── main.ts
│   │   ├── scenes/
│   │   ├── entities/
│   │   ├── ui/
│   │   ├── services/
│   │   ├── stores/
│   │   └── utils/
│   ├── public/
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json
│
├── server/                 # 后端服务项目
│   ├── src/
│   │   ├── index.ts
│   │   ├── api/
│   │   ├── websocket/
│   │   ├── services/
│   │   ├── models/
│   │   ├── middleware/
│   │   └── config/
│   ├── tests/
│   ├── Dockerfile
│   ├── tsconfig.json
│   └── package.json
│
├── docs/                   # 文档
│   ├── PRD-v1.0.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── API.md
│   └── SETUP.md
│
├── scripts/                # 脚本工具
│   ├── init-db.sql
│   ├── seed-data.sql
│   └── deploy.sh
│
├── .env.example            # 环境变量模板
├── .gitignore
└── README.md
```

---

## 3. 本地开发环境搭建

### 3.1 克隆项目

```bash
git clone https://github.com/your-org/dragon-master.git
cd dragon-master
```

### 3.2 安装依赖

```bash
# 前端依赖
cd client
pnpm install

# 后端依赖
cd ../server
pnpm install
```

### 3.3 配置环境变量

#### 3.3.1 后端环境变量

复制 `.env.example` 到 `.env`:

```bash
cd server
cp .env.example .env
```

编辑 `.env`:

```env
# 服务器配置
PORT=3000
NODE_ENV=development

# 数据库配置
DB_HOST=localhost
DB_PORT=5432
DB_NAME=dragon_master
DB_USER=postgres
DB_PASSWORD=your_password

# Redis 配置 (可选)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# JWT 配置
JWT_SECRET=your_jwt_secret_key_change_in_production
JWT_EXPIRES_IN=86400

# 第三方登录配置
WECHAT_APP_ID=
WECHAT_APP_SECRET=
QQ_APP_ID=
QQ_APP_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
APPLE_CLIENT_ID=
APPLE_TEAM_ID=

# 日志配置
LOG_LEVEL=debug
LOG_FILE=logs/app.log

# 游戏配置
GACHA_LEGEND_PITY=1000
GACHA_MYTHIC_PITY=10000
IDLE_MAX_OFFLINE_HOURS=12
PVP_DAILY_LIMIT=20
```

#### 3.3.2 前端环境变量

```bash
cd client
cp .env.example .env
```

编辑 `.env`:

```env
# API 地址
VITE_API_BASE_URL=http://localhost:3000/api/v1
VITE_WS_URL=ws://localhost:3000

# 游戏配置
VITE_GAME_VERSION=1.0.0
VITE_RESOURCE_CDN=
```

### 3.4 数据库初始化

#### 3.4.1 创建数据库

```bash
# 使用 psql 命令行
psql -U postgres

# 创建数据库
CREATE DATABASE dragon_master;
\c dragon_master;

# 运行初始化脚本
\i scripts/init-db.sql
```

#### 3.4.2 使用 Docker 启动数据库 (推荐)

```bash
# 创建 docker-compose.yml
docker-compose up -d postgres
```

**docker-compose.yml**:

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: dragon-master-db
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: your_password
      POSTGRES_DB: dragon_master
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./scripts/init-db.sql:/docker-entrypoint-initdb.d/init.sql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
```

#### 3.4.3 初始化数据库表结构

```bash
# 运行初始化脚本
psql -h localhost -U postgres -d dragon_master -f scripts/init-db.sql

# 或导入种子数据
psql -h localhost -U postgres -d dragon_master -f scripts/seed-data.sql
```

### 3.5 启动开发服务器

#### 3.5.1 启动后端

```bash
cd server

# 开发模式 (支持热重载)
pnpm dev

# 或构建后运行
pnpm build
pnpm start
```

后端将在 `http://localhost:3000` 启动

#### 3.5.2 启动前端

```bash
cd client

# 开发模式
pnpm dev
```

前端将在 `http://localhost:5173` 启动

---

## 4. 开发工作流

### 4.1 代码规范

#### 4.1.1 TypeScript 配置

项目已配置严格的 TypeScript 规则：

```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true
  }
}
```

#### 4.1.2 代码格式化

使用 ESLint + Prettier:

```bash
# 检查代码
pnpm lint

# 自动修复
pnpm lint:fix

# 格式化代码
pnpm format
```

#### 4.1.3 提交规范

使用 Conventional Commits:

```bash
# feat: 新功能
git commit -m "feat: 添加抽卡保底系统"

# fix: 修复 bug
git commit -m "fix: 修复 PVP 匹配战力计算错误"

# docs: 文档更新
git commit -m "docs: 更新 API 文档"

# refactor: 重构代码
git commit -m "refactor: 重构用户服务层"

# test: 测试相关
git commit -m "test: 添加抽卡服务单元测试"

# chore: 构建/工具链
git commit -m "chore: 更新依赖版本"
```

### 4.2 分支管理

```
main              # 主分支 (生产环境)
├── develop       # 开发分支
│   ├── feature/gacha-system    # 功能分支
│   ├── feature/pvp-battle      # 功能分支
│   └── fix/login-bug           # 修复分支
```

**工作流**:

1. 从 `develop` 创建功能分支
2. 开发完成后提交 PR 到 `develop`
3. Code Review 通过后合并
4. 定期从 `develop` 发布到 `main`

### 4.3 测试

```bash
# 运行所有测试
pnpm test

# 运行单元测试
pnpm test:unit

# 运行集成测试
pnpm test:integration

# 生成覆盖率报告
pnpm test:coverage
```

### 4.4 构建

```bash
# 前端构建
cd client
pnpm build

# 后端构建
cd server
pnpm build
```

---

## 5. 数据库开发

### 5.1 数据库迁移

使用 Knex.js 或 Prisma 进行迁移管理:

```bash
# 创建迁移
pnpm knex migrate:make create_users_table

# 运行迁移
pnpm knex migrate:latest

# 回滚迁移
pnpm knex migrate:rollback
```

### 5.2 种子数据

```bash
# 创建种子数据
pnpm knex seed:make 01_dragon_configs

# 运行种子
pnpm knex seed:run
```

### 5.3 数据库备份

```bash
# 导出数据库
pg_dump -h localhost -U postgres dragon_master > backup.sql

# 导入数据库
psql -h localhost -U postgres dragon_master < backup.sql
```

---

## 6. API 开发

### 6.1 添加新接口

1. 在 `server/src/api/v1/` 创建路由文件
2. 在 `server/src/services/` 创建服务层
3. 在 `server/src/models/` 创建数据模型
4. 更新 `API.md` 文档
5. 编写单元测试

### 6.2 API 测试

使用 Postman 集合或编写集成测试:

```typescript
// tests/api/auth.test.ts
describe('POST /api/v1/auth/login', () => {
  it('should login with valid credentials', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ provider: 'wechat', token: 'test_token' });
    
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toBeDefined();
  });
});
```

---

## 7. 前端开发

### 7.1 添加新场景

1. 在 `client/src/scenes/` 创建场景文件
2. 在 `client/src/game.ts` 注册场景
3. 添加场景跳转逻辑

```typescript
// scenes/GachaScene.ts
export class GachaScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GachaScene' });
  }

  create() {
    // 创建抽卡 UI
  }
}
```

### 7.2 添加新实体

1. 在 `client/src/entities/` 创建实体类
2. 实现渲染和动画逻辑
3. 集成到场景中

### 7.3 状态管理

使用轻量级 Store:

```typescript
// stores/dragons.ts
class DragonStore {
  private dragons: Dragon[] = [];
  
  setDragons(dragons: Dragon[]) {
    this.dragons = dragons;
    this.notify();
  }
  
  getDeployedDragons(): Dragon[] {
    return this.dragons.filter(d => d.is_deployed);
  }
}
```

---

## 8. 部署

### 8.1 Docker 部署

#### 8.1.1 构建镜像

```bash
# 后端镜像
cd server
docker build -t dragon-master-server:latest .

# 前端镜像
cd client
docker build -t dragon-master-client:latest .
```

#### 8.1.2 Docker Compose 部署

```yaml
# docker-compose.prod.yml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: dragon_master
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - dragon-network

  redis:
    image: redis:7-alpine
    networks:
      - dragon-network

  server:
    image: dragon-master-server:latest
    environment:
      NODE_ENV: production
      DB_HOST: postgres
      REDIS_HOST: redis
    depends_on:
      - postgres
      - redis
    networks:
      - dragon-network
    ports:
      - "3000:3000"

  nginx:
    image: nginx:alpine
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ../client/dist:/usr/share/nginx/html
    depends_on:
      - server
    ports:
      - "80:80"
      - "443:443"
    networks:
      - dragon-network

volumes:
  postgres_data:

networks:
  dragon-network:
    driver: bridge
```

### 8.2 云服务器部署

详见"云服务器配置评估"章节

---

## 9. 监控与日志

### 9.1 日志配置

```typescript
// config/logger.ts
import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard'
    }
  }
});
```

### 9.2 健康检查

```http
GET /health
```

**响应:**

```json
{
  "status": "healthy",
  "uptime": 86400,
  "database": "connected",
  "redis": "connected"
}
```

---

## 10. 常见问题

### 10.1 数据库连接失败

```bash
# 检查 PostgreSQL 是否运行
pg_isready -h localhost -p 5432

# 检查防火墙
# Windows: 确保 5432 端口开放
# macOS/Linux: sudo ufw allow 5432
```

### 10.2 端口被占用

```bash
# 查看端口占用
# Windows: netstat -ano | findstr :3000
# macOS/Linux: lsof -i :3000

# 杀死进程
# Windows: taskkill /PID <PID> /F
# macOS/Linux: kill -9 <PID>
```

### 10.3 依赖安装失败

```bash
# 清理缓存
pnpm store prune

# 重新安装
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

### 10.4 TypeScript 编译错误

```bash
# 清理构建缓存
rm -rf dist

# 重新构建
pnpm build
```

---

## 11. 云服务器配置评估

### 11.1 配置建议

根据预期用户规模选择配置:

#### 入门级 (100-500 DAU)

| 组件 | 配置 | 月成本估算 |
|------|------|------------|
| 应用服务器 | 2 核 4GB | ¥100-200 |
| 数据库 | 2 核 4GB (云数据库) | ¥200-300 |
| 带宽 | 3-5 Mbps | ¥50-100 |
| **总计** | | **¥350-600/月** |

#### 进阶级 (500-2000 DAU)

| 组件 | 配置 | 月成本估算 |
|------|------|------------|
| 应用服务器 | 4 核 8GB × 2 (负载均衡) | ¥400-600 |
| 数据库 | 4 核 8GB (云数据库高可用版) | ¥500-800 |
| Redis | 2GB (云缓存) | ¥100-200 |
| 带宽 | 5-10 Mbps | ¥100-200 |
| CDN | 50GB 流量 | ¥50-100 |
| **总计** | | **¥1150-1900/月** |

#### 专业级 (2000-10000 DAU)

| 组件 | 配置 | 月成本估算 |
|------|------|------------|
| 应用服务器 | 8 核 16GB × 3 (自动扩缩容) | ¥1200-1800 |
| 数据库 | 8 核 16GB (云数据库集群版) | ¥1500-2500 |
| Redis | 8GB (云缓存集群) | ¥300-500 |
| 带宽 | 10-20 Mbps | ¥200-400 |
| CDN | 200GB 流量 | ¥200-400 |
| 监控 | 云监控服务 | ¥100-200 |
| **总计** | | **¥3500-5800/月** |

### 11.2 云服务商推荐

| 服务商 | 优势 | 适合场景 |
|--------|------|----------|
| 阿里云 | 生态完整，文档丰富 | 国内用户为主 |
| 腾讯云 | 游戏行业优化，性价比高 | 游戏项目 |
| 华为云 | 政企客户多，安全稳定 | 企业级应用 |
| AWS | 全球覆盖，服务最全 | 海外用户为主 |

### 11.3 推荐配置 (初期)

**启动阶段建议**:

- 应用服务器：腾讯云 4 核 8GB (¥200/月)
- 数据库：腾讯云 MySQL 高可用版 2 核 4GB (¥300/月)
- 带宽：5 Mbps (¥100/月)
- **总计：约 ¥600/月**

**扩展策略**:

1. 监控 CPU/内存使用率，超过 70% 考虑升级
2. 数据库连接数超过 80% 考虑升级
3. 带宽使用率持续超过 80% 考虑升级

### 11.4 部署架构

```
                    ┌─────────────┐
                    │   用户请求   │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │  负载均衡器  │
                    │  (SLB/ELB)  │
                    └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              │            │            │
       ┌──────▼──────┐ ┌───▼────┐ ┌────▼──────┐
       │ 应用服务器 1│ │服务器 2 │ │ 应用服务器 3│
       │  (Docker)   │ │(Docker)│ │  (Docker)  │
       └──────┬──────┘ └───┬────┘ └────┬──────┘
              │            │            │
              └────────────┼────────────┘
                           │
              ┌────────────▼────────────┐
              │      云数据库 RDS        │
              │    (主从复制 + 备份)     │
              └─────────────────────────┘
                           │
              ┌────────────▼────────────┐
              │      云缓存 Redis        │
              │     (会话/排行榜)        │
              └─────────────────────────┘
```

---

## 12. 下一步

### 12.1 开发优先级

1. **第一阶段 (MVP)**:
   - [ ] 用户登录系统
   - [ ] 基础抽卡功能
   - [ ] 龙的展示和培养
   - [ ] 基础挂机系统

2. **第二阶段**:
   - [ ] PVP 对战系统
   - [ ] 排位系统
   - [ ] 集市系统

3. **第三阶段**:
   - [ ] 公会系统
   - [ ] 赛季系统
   - [ ] 社交功能

### 12.2 技术债务

- [ ] 添加完整的单元测试覆盖
- [ ] 实现 CI/CD 流水线
- [ ] 添加性能监控 (APM)
- [ ] 实现自动化备份

---

## 13. 联系与支持

- **项目仓库**: https://github.com/your-org/dragon-master
- **问题反馈**: 提交 Issue
- **技术讨论**: Discord #tech 频道

---

*文档版本：v1.0*  
*最后更新：2026-03-03*  
*作者：技术负责人*
