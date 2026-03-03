# Dragon Master - Backend Server

驯龙大师游戏后端服务

## 技术栈

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL
- **Cache**: Redis
- **Authentication**: JWT + Refresh Token
- **WebSocket**: Socket.io
- **Logging**: Winston

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.example` 到 `.env` 并修改配置：

```bash
cp .env.example .env
```

编辑 `.env` 文件，设置数据库和 Redis 连接信息。

### 3. 数据库迁移

运行数据库迁移创建表结构：

```bash
npm run migrate
```

### 4. 启动服务

开发模式（支持热重载）：

```bash
npm run dev
```

生产模式：

```bash
npm run build
npm start
```

### 5. 验证服务

访问健康检查端点：

```bash
curl http://localhost:3000/health
```

## API 文档

### 认证接口

- `POST /api/v1/auth/register` - 用户注册
- `POST /api/v1/auth/login` - 用户登录
- `POST /api/v1/auth/refresh` - 刷新令牌
- `POST /api/v1/auth/logout` - 用户登出
- `PUT /api/v1/auth/password` - 修改密码
- `GET /api/v1/auth/me` - 获取当前用户信息

### 龙接口

- `POST /api/v1/dragons` - 创建龙
- `GET /api/v1/dragons` - 获取我的龙列表
- `GET /api/v1/dragons/:id` - 获取龙详情
- `PUT /api/v1/dragons/:id` - 更新龙信息
- `DELETE /api/v1/dragons/:id` - 删除龙
- `POST /api/v1/dragons/:id/activate` - 设置活跃龙
- `GET /api/v1/dragons/active` - 获取活跃龙

## WebSocket 连接

### 连接认证

连接 WebSocket 时需要在 query 或 auth 中提供 JWT token：

```javascript
const socket = io('http://localhost:3000', {
  auth: {
    token: 'your_jwt_token'
  }
});
```

### 支持的事件

- `dragon:update` - 更新龙信息
- `dragon:feed` - 喂食龙
- `dragon:train` - 训练龙
- `battle:request` - 请求对战
- `battle:accept` - 接受对战
- `battle:action` - 对战行动
- `chat:message` - 聊天消息

## 项目结构

```
server/
├── src/
│   ├── api/
│   │   └── v1/
│   │       ├── controllers/
│   │       ├── routes/
│   │       └── index.ts
│   ├── config/
│   │   ├── index.ts
│   │   ├── database.ts
│   │   ├── redis.ts
│   │   └── logger.ts
│   ├── middleware/
│   │   ├── auth.ts
│   │   ├── errorHandler.ts
│   │   ├── rateLimiter.ts
│   │   └── validator.ts
│   ├── models/
│   │   ├── User.ts
│   │   ├── Dragon.ts
│   │   ├── Inventory.ts
│   │   └── Currency.ts
│   ├── services/
│   │   ├── AuthService.ts
│   │   └── CacheService.ts
│   ├── websocket/
│   │   └── WebSocketServer.ts
│   ├── database/
│   │   └── migrations/
│   └── app.ts
├── logs/
├── tests/
├── .env
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

## 开发规范

### 代码风格

- 使用 TypeScript 严格模式
- 遵循 ESLint 规则
- 使用 async/await 处理异步操作
- 使用 try-catch 处理错误

### 提交规范

- `feat:` 新功能
- `fix:` 修复 bug
- `docs:` 文档更新
- `style:` 代码格式调整
- `refactor:` 代码重构
- `test:` 测试相关
- `chore:` 构建/工具链相关

## 测试

运行测试：

```bash
npm test
```

运行测试覆盖率：

```bash
npm run test:coverage
```

## 许可证

MIT
