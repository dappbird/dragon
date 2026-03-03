# 驯龙大师 - 技术架构文档 v1.1

## 1. 架构概述

### 1.1 技术栈选型

| 层级 | 技术 | 说明 |
|------|------|------|
| 前端 | TypeScript + Phaser 3 + Vite | 游戏渲染 + 构建工具 |
| 前端动画 | GSAP + PixiJS AnimatedSprite | 动画效果 |
| 前端通信 | Socket.IO Client | WebSocket 实时通信 |
| 后端 | Node.js + Express | REST API + WebSocket 服务 |
| 数据库 | PostgreSQL 15+ | 关系型数据存储 |
| 缓存 | **Redis 7+** | 排行榜、会话、高频数据、防刷限流 |
| 监控 | **Prometheus + Grafana** | 性能监控、告警系统 |
| 部署 | **Linux + 宝塔面板** + Docker | 容器化部署 |

### 1.2 系统架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                         客户端 (Browser/Mobile)                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │   Phaser    │  │    UI/UX    │  │  Socket.IO  │              │
│  │   游戏渲染   │  │   界面交互   │  │   通信层    │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ WebSocket / HTTP
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      服务端 (Node.js + Express)                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  API Gateway│  │  Game Logic │  │  WebSocket  │              │
│  │  路由/鉴权   │  │  游戏逻辑   │  │   实时通信   │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │   Redis     │  │   Queue     │  │   Logger    │              │
│  │   缓存层    │  │   队列/任务  │  │   文件日志   │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
│  ┌─────────────┐  ┌─────────────┐                              │
│  │   Metrics   │  │   Security  │                              │
│  │  Prometheus │  │  防刷/加密  │                              │
│  └─────────────┘  └─────────────┘                              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      数据层 (PostgreSQL)                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  用户数据   │  │  游戏数据   │  │  交易/日志   │              │
│  │  (加密存储) │  │  (加密存储) │  │   审计日志   │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   监控层 (Prometheus + Grafana)                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  指标采集   │  │  可视化面板  │  │   告警系统   │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
```

### 1.3 服务模块划分

```
dragon-master/
├── server/                 # 后端服务
│   ├── src/
│   │   ├── api/           # REST API 路由
│   │   ├── websocket/     # WebSocket 处理器
│   │   ├── services/      # 业务逻辑层
│   │   ├── models/        # 数据模型
│   │   ├── middleware/    # 中间件 (鉴权/限流/日志)
│   │   ├── utils/         # 工具函数
│   │   └── config/        # 配置文件
│   ├── logs/              # 日志文件目录
│   │   ├── app.log        # 应用日志
│   │   ├── error.log      # 错误日志
│   │   ├── access.log     # 访问日志
│   │   └── audit.log      # 审计日志
│   └── tests/             # 单元测试
│
├── client/                # 前端游戏
│   ├── src/
│   │   ├── scenes/        # Phaser 场景
│   │   ├── entities/      # 游戏实体 (龙/驯龙师)
│   │   ├── ui/            # UI 组件
│   │   ├── services/      # API/Socket 服务
│   │   ├── stores/        # 状态管理
│   │   ├── assets/        # 资源文件
│   │   └── utils/         # 工具函数
│   └── public/            # 静态资源
│
├── monitoring/            # 监控配置
│   ├── prometheus.yml     # Prometheus 配置
│   └── grafana/           # Grafana 仪表板
│       └── dashboards/    # 仪表板 JSON
│
└── docs/                  # 文档
```

---

## 2. 前端架构

### 2.1 项目结构

```
client/
├── src/
│   ├── main.ts            # 入口文件
│   ├── game.ts            # Phaser 游戏配置
│   ├── scenes/
│   │   ├── BootScene.ts   # 资源加载场景
│   │   ├── LoginScene.ts  # 登录场景
│   │   ├── HomeScene.ts   # 主界面场景
│   │   ├── BattleScene.ts # 战斗场景
│   │   ├── GachaScene.ts  # 抽卡场景
│   │   └── IdleScene.ts   # 挂机场景
│   ├── entities/
│   │   ├── Dragon.ts      # 龙实体
│   │   ├── Trainer.ts     # 驯龙师实体
│   │   └── Team.ts        # 阵容管理
│   ├── ui/
│   │   ├── components/    # UI 组件
│   │   └── layouts/       # 布局组件
│   ├── services/
│   │   ├── api.ts         # REST API 封装
│   │   ├── socket.ts      # WebSocket 封装
│   │   └── auth.ts        # 认证服务 (JWT 管理)
│   ├── stores/
│   │   ├── user.ts        # 用户状态
│   │   ├── dragons.ts     # 龙的状态
│   │   └── battle.ts      # 战斗状态
│   └── utils/
│       ├── formatter.ts   # 数据格式化
│       └── validator.ts   # 数据校验
├── public/
│   ├── assets/            # 游戏资源
│   └── manifest.json      # 资源清单
├── vite.config.ts         # Vite 配置
└── package.json
```

### 2.2 核心模块设计

#### 2.2.1 场景管理 (Phaser Scenes)

```
场景流转
BootScene → LoginScene → HomeScene
                         ↓
        ┌────────────────┼────────────────┐
        ↓                ↓                ↓
   GachaScene      BattleScene       IdleScene
```

#### 2.2.2 状态管理

采用轻量级 Store 模式：

```typescript
// stores/user.ts
class UserStore {
  private state: UserState;
  private listeners: Set<() => void>;

  subscribe(fn: () => void) { ... }
  getState() { ... }
  setState(partial: Partial<UserState>) { ... }
}
```

#### 2.2.3 网络通信

```typescript
// services/socket.ts
class GameSocket {
  private socket: Socket;
  
  // 连接管理
  connect(token: string): Promise<void>;
  disconnect(): void;
  
  // 事件订阅
  on(event: string, handler: (data: any) => void): void;
  off(event: string): void;
  
  // 发送消息
  emit(event: string, data: any): void;
}
```

### 2.3 响应式设计

- 使用 Phaser.ScaleManager 适配不同屏幕
- 移动端：竖屏优先 (720x1280 基准)
- 桌面端：横屏 (1920x1080 基准)
- UI 使用百分比 + 锚点布局

---

## 3. 后端架构

### 3.1 项目结构

```
server/
├── src/
│   ├── index.ts           # 服务入口
│   ├── app.ts             # Express 应用配置
│   ├── api/
│   │   ├── v1/
│   │   │   ├── auth.ts    # 认证接口 (JWT)
│   │   │   ├── user.ts    # 用户接口
│   │   │   ├── dragon.ts  # 龙相关接口
│   │   │   ├── gacha.ts   # 抽卡接口
│   │   │   ├── battle.ts  # 战斗接口
│   │   │   ├── idle.ts    # 挂机接口
│   │   │   └── market.ts  # 集市接口
│   │   └── middleware/    # API 中间件
│   ├── websocket/
│   │   ├── handler.ts     # Socket.IO 处理器
│   │   └── events/        # 事件处理器
│   ├── services/
│   │   ├── UserService.ts
│   │   ├── DragonService.ts
│   │   ├── GachaService.ts
│   │   ├── BattleService.ts
│   │   ├── IdleService.ts
│   │   ├── MarketService.ts
│   │   └── SeasonService.ts
│   ├── models/
│   │   ├── User.ts
│   │   ├── Dragon.ts
│   │   ├── Battle.ts
│   │   └── ...
│   ├── middleware/
│   │   ├── auth.ts        # JWT 验证
│   │   ├── rateLimit.ts   # Redis 限流
│   │   ├── logger.ts      # 文件日志
│   │   └── errorHandler.ts
│   ├── utils/
│   │   ├── crypto.ts      # 加密工具
│   │   ├── validator.ts   # 数据校验
│   │   └── logger.ts      # 日志工具
│   └── config/
│       ├── database.ts    # 数据库配置
│       ├── redis.ts       # Redis 配置
│       ├── jwt.ts         # JWT 配置
│       └── game.ts        # 游戏数值配置
├── logs/                  # 日志目录
├── tests/
├── Dockerfile
└── package.json
```

### 3.2 核心服务设计

#### 3.2.1 认证服务 (AuthService) - JWT + Refresh Token

```typescript
// 认证流程
1. 客户端请求 /api/v1/auth/login?provider=xxx&token=xxx
2. 服务端验证第三方 token
3. 获取用户信息 (通过第三方 API)
4. 创建/更新本地用户记录
5. 生成 JWT Access Token + Refresh Token
6. 返回客户端 (Access Token 存内存，Refresh Token 存 HttpOnly Cookie)

// Token 管理
- Access Token: 有效期 15 分钟，用于 API 请求
- Refresh Token: 有效期 7 天，用于刷新 Access Token
- Refresh Token 存储：Redis (支持主动吊销)
```

```typescript
// middleware/auth.ts
export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  
  try {
    const payload = verifyJWT(token);
    
    // 检查 token 是否在 Redis 黑名单中 (用于登出)
    const isBlacklisted = await redis.get(`token:blacklist:${token}`);
    if (isBlacklisted) return res.status(401).json({ error: 'Token revoked' });
    
    req.user = payload;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};
```

#### 3.2.2 抽卡服务 (GachaService)

```typescript
class GachaService {
  // 抽奖券抽卡
  async drawWithTicket(userId: string): Promise<DrawResult>;
  
  // 驯龙币抽卡
  async drawWithCoin(userId: string, count: number): Promise<DrawResult[]>;
  
  // 马特积分抽卡 (含保底逻辑)
  async drawWithPoints(userId: string): Promise<DrawResult>;
  
  // 传说龙保底检查
  private checkLegendPity(userId: string): boolean;
  
  // 更新保底计数
  private updatePityCount(userId: string, drewLegend: boolean): void;
}
```

#### 3.2.3 战斗服务 (BattleService)

```typescript
class BattleService {
  // PVP 匹配
  async matchPlayer(userId: string): Promise<MatchResult>;
  
  // 战斗计算 (服务端权威)
  async calculateBattle(playerTeam: Team, enemyTeam: Team): Promise<BattleResult>;
  
  // 战力计算
  calculatePower(team: Team): number;
  
  // 机器人阵容生成
  generateBotTeam(baseTeam: Team): Team;
}
```

#### 3.2.4 挂机服务 (IdleService)

```typescript
class IdleService {
  // 获取离线收益
  async claimIdleRewards(userId: string): Promise<IdleRewards>;
  
  // 计算收益 (基于最高通关关卡)
  private calculateRewards(level: number, offlineHours: number): IdleRewards;
  
  // 宝箱管理
  async openChest(userId: string, chestId: string): Promise<ChestRewards>;
  
  // 立即开锁
  async instantOpen(userId: string, chestId: string): Promise<void>;
}
```

### 3.3 中间件设计

#### 3.3.1 JWT 认证中间件

```typescript
// middleware/auth.ts
import jwt from 'jsonwebtoken';
import { redis } from '../config/redis';

export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ success: false, error: 'Unauthorized' });
  
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!);
    
    // 检查 token 黑名单
    const isBlacklisted = await redis.get(`token:blacklist:${token}`);
    if (isBlacklisted) {
      return res.status(401).json({ success: false, error: 'Token revoked' });
    }
    
    req.user = payload;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Invalid token' });
  }
};

// Refresh Token 端点
export const refreshToken = async (req: Request, res: Response) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) return res.status(401).json({ success: false, error: 'No refresh token' });
  
  try {
    const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET!);
    
    // 验证 refresh token 是否在 Redis 中
    const stored = await redis.get(`refresh:${payload.userId}`);
    if (!stored || stored !== refreshToken) {
      return res.status(401).json({ success: false, error: 'Invalid refresh token' });
    }
    
    // 生成新的 access token
    const newAccessToken = jwt.sign(
      { userId: payload.userId, role: payload.role },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' }
    );
    
    res.json({ success: true, data: { token: newAccessToken } });
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Invalid refresh token' });
  }
};
```

#### 3.3.2 Redis 限流中间件

```typescript
// middleware/rateLimit.ts
import { redis } from '../config/redis';

export const rateLimitMiddleware = (maxRequests: number, windowMs: number) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.id || req.ip;
    const key = `ratelimit:${userId}:${req.path}`;
    
    const current = await redis.incr(key);
    if (current === 1) {
      await redis.pexpire(key, windowMs);
    }
    
    if (current > maxRequests) {
      return res.status(429).json({ 
        success: false, 
        error: 'Too many requests',
        retryAfter: Math.ceil(windowMs / 1000)
      });
    }
    
    next();
  };
};
```

#### 3.3.3 文件日志中间件

```typescript
// middleware/logger.ts
import pino from 'pino';
import pinoRotate from 'pino-rotate';

// 文件日志配置
export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    target: 'pino-rotate',
    options: {
      destination: 'logs/app.log',
      frequency: 'daily',
      maxSize: '100MB',
      maxFiles: 7,
      compress: true
    }
  }
});

// 审计日志 (关键操作)
export const auditLogger = pino({
  level: 'info',
  transport: {
    target: 'pino-rotate',
    options: {
      destination: 'logs/audit.log',
      frequency: 'daily',
      maxSize: '100MB',
      maxFiles: 30,
      compress: true
    }
  }
});
```

### 3.4 Redis 缓存策略

#### 3.4.1 缓存使用场景

| 用途 | Key 格式 | 过期时间 | 说明 |
|------|---------|---------|------|
| 会话 Token | `session:{userId}` | 15 分钟 | JWT 黑名单管理 |
| Refresh Token | `refresh:{userId}` | 7 天 | 支持主动吊销 |
| 限流计数 | `ratelimit:{userId}:{path}` | 动态 | 防刷限流 |
| 排行榜 | `leaderboard:{seasonId}` | 持续 | .sorted 集合 |
| 在线用户 | `online:{userId}` | 5 分钟 | 心跳续期 |
| 游戏状态缓存 | `game:{userId}:{type}` | 5 分钟 | 高频读取数据 |
| 分布式锁 | `lock:{resource}:{id}` | 30 秒 | 防止并发冲突 |

#### 3.4.2 Redis 配置

```typescript
// config/redis.ts
import Redis from 'ioredis';

export const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  db: 0,
  retryStrategy: (times) => {
    return Math.min(times * 50, 2000);
  },
  maxRetriesPerRequest: 3
});

// 连接监控
redis.on('connect', () => {
  logger.info('Redis connected');
});

redis.on('error', (error) => {
  logger.error('Redis error:', error);
});
```

---

## 4. 数据库架构

详见 `DATABASE.md`

---

## 5. 安全设计

### 5.1 服务端权威原则

以下逻辑**必须**在服务端执行：

- ✅ 战力计算
- ✅ 抽卡概率判定
- ✅ 奖励发放
- ✅ PVP 战斗结果
- ✅ 积分/货币变更
- ✅ 交易撮合

### 5.2 防刷策略

#### 5.2.1 限流配置

| 接口 | 限流策略 | Redis Key | 说明 |
|------|----------|-----------|------|
| /api/v1/gacha/draw | 10 次/分钟 | `ratelimit:{uid}:gacha` | 防止脚本抽卡 |
| /api/v1/battle/match | 5 次/分钟 | `ratelimit:{uid}:battle` | 防止刷匹配 |
| /api/v1/idle/claim | 1 次/分钟 | `ratelimit:{uid}:idle` | 防止重复领取 |
| /api/v1/market/list | 10 次/分钟 | `ratelimit:{uid}:market` | 防止恶意挂单 |
| /api/v1/auth/login | 5 次/小时 | `ratelimit:{ip}:login` | 防止暴力破解 |

#### 5.2.2 异常行为检测

```typescript
// 检测规则
- 短时间内频繁失败 (登录、抽卡)
- 异常收益 (超出正常范围)
- 并发请求 (同一用户多 IP)
- 非常用设备/地点登录
- 数据篡改尝试 (签名验证失败)
```

#### 5.2.3 分布式锁

```typescript
// 防止并发操作
async function withLock<T>(resource: string, userId: string, fn: () => Promise<T>): Promise<T> {
  const lockKey = `lock:${resource}:${userId}`;
  const lockValue = `${Date.now()}:${userId}`;
  
  const acquired = await redis.set(lockKey, lockValue, 'PX', 30000, 'NX');
  if (!acquired) {
    throw new Error('Resource locked');
  }
  
  try {
    return await fn();
  } finally {
    // 只有持有锁的客户端才能删除
    const current = await redis.get(lockKey);
    if (current === lockValue) {
      await redis.del(lockKey);
    }
  }
}

// 使用示例
await withLock('gacha', userId, async () => {
  return await gachaService.drawWithTicket(userId);
});
```

### 5.3 数据加密

#### 5.3.1 加密策略

| 数据类型 | 加密方式 | 说明 |
|----------|----------|------|
| 用户密码 | bcrypt | 哈希存储 (如使用密码登录) |
| 敏感个人信息 | AES-256-GCM | 姓名、手机号、邮箱 |
| 第三方 Token | AES-256-GCM | 微信/QQ/Google Token |
| 支付信息 | AES-256-GCM | 订单号、金额 |
| 游戏资产 | 应用层加密 | 龙、积分、货币 |

#### 5.3.2 加密工具

```typescript
// utils/crypto.ts
import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex'); // 32 bytes

export function encrypt(text: string): { encrypted: string; iv: string; tag: string } {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const tag = cipher.getAuthTag();
  
  return {
    encrypted,
    iv: iv.toString('hex'),
    tag: tag.toString('hex')
  };
}

export function decrypt(encrypted: string, iv: string, tag: string): string {
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    KEY,
    Buffer.from(iv, 'hex')
  );
  decipher.setAuthTag(Buffer.from(tag, 'hex'));
  
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}
```

#### 5.3.3 数据库加密字段

在 `DATABASE.md` 中定义加密字段标记

### 5.4 日志与审计

#### 5.4.1 日志分类

| 日志类型 | 文件 | 保留期 | 说明 |
|----------|------|--------|------|
| 应用日志 | `logs/app.log` | 7 天 | 常规运行日志 |
| 错误日志 | `logs/error.log` | 30 天 | 错误堆栈 |
| 访问日志 | `logs/access.log` | 7 天 | HTTP 请求 |
| 审计日志 | `logs/audit.log` | 90 天 | 关键操作 |

#### 5.4.2 审计事件

```typescript
// 需要记录审计日志的操作
- 用户登录/登出
- 抽卡结果
- 货币变更 (获取/消耗)
- 交易操作
- 管理操作
- 数据导出
```

```typescript
// 审计日志示例
auditLogger.info({
  event: 'GACHA_DRAW',
  userId: 'user_123',
  drawType: 'ticket',
  result: 'legend_dragon',
  timestamp: new Date().toISOString(),
  ip: req.ip,
  userAgent: req.get('user-agent')
});
```

---

## 6. 监控架构 (Prometheus + Grafana)

### 6.1 监控指标

#### 6.1.1 应用指标

| 指标名称 | 类型 | 说明 |
|----------|------|------|
| `http_requests_total` | Counter | HTTP 请求总数 |
| `http_request_duration_seconds` | Histogram | 请求耗时分布 |
| `active_connections` | Gauge | 当前 WebSocket 连接数 |
| `gacha_draws_total` | Counter | 抽卡次数 (按稀有度) |
| `battle_matches_total` | Counter | PVP 匹配次数 |
| `user_logins_total` | Counter | 登录次数 |
| `errors_total` | Counter | 错误总数 (按类型) |

#### 6.1.2 系统指标

| 指标名称 | 类型 | 说明 |
|----------|------|------|
| `process_cpu_usage_percent` | Gauge | CPU 使用率 |
| `process_memory_usage_bytes` | Gauge | 内存使用 |
| `nodejs_heap_size_bytes` | Gauge | Node.js 堆内存 |
| `nodejs_event_loop_lag_seconds` | Gauge | 事件循环延迟 |

#### 6.1.3 数据库指标

| 指标名称 | 类型 | 说明 |
|----------|------|------|
| `db_connections_active` | Gauge | 活跃连接数 |
| `db_queries_total` | Counter | 查询总数 |
| `db_query_duration_seconds` | Histogram | 查询耗时 |

#### 6.1.4 Redis 指标

| 指标名称 | 类型 | 说明 |
|----------|------|------|
| `redis_connected_clients` | Gauge | 连接客户端数 |
| `redis_memory_usage_bytes` | Gauge | 内存使用 |
| `redis_operations_total` | Counter | 操作总数 |
| `redis_hit_rate` | Gauge | 缓存命中率 |

### 6.2 Prometheus 配置

```yaml
# monitoring/prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

scrape_configs:
  - job_name: 'dragon-master'
    static_configs:
      - targets: ['localhost:3000']
    metrics_path: '/metrics'
    
  - job_name: 'nodejs'
    static_configs:
      - targets: ['localhost:3000']
    metrics_path: '/metrics'
    
  - job_name: 'redis'
    static_configs:
      - targets: ['localhost:9121']  # Redis Exporter
      
  - job_name: 'postgres'
    static_configs:
      - targets: ['localhost:9187']  # Postgres Exporter
```

### 6.3 Grafana 仪表板

#### 6.3.1 核心仪表板

1. **系统概览** - CPU、内存、磁盘、网络
2. **应用性能** - 请求量、响应时间、错误率
3. **游戏指标** - 抽卡、PVP、在线用户
4. **业务指标** - DAU、留存、付费转化

#### 6.3.2 告警规则

```yaml
# monitoring/alerts.yml
groups:
  - name: dragon-master
    rules:
      - alert: HighErrorRate
        expr: rate(errors_total[5m]) > 0.1
        for: 5m
        annotations:
          summary: "高错误率告警"
          
      - alert: HighResponseTime
        expr: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 2
        for: 5m
        annotations:
          summary: "响应时间过长"
          
      - alert: RedisDown
        expr: redis_up == 0
        for: 1m
        annotations:
          summary: "Redis 服务不可用"
          
      - alert: DatabaseDown
        expr: pg_up == 0
        for: 1m
        annotations:
          summary: "数据库服务不可用"
```

### 6.4 指标埋点

```typescript
// utils/metrics.ts
import client from 'prom-client';

// 创建指标
const httpRequests = new client.Counter({
  name: 'http_requests_total',
  help: 'Total HTTP requests',
  labelNames: ['method', 'path', 'status']
});

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration',
  labelNames: ['method', 'path'],
  buckets: [0.1, 0.5, 1, 2, 5, 10]
});

const activeConnections = new client.Gauge({
  name: 'active_connections',
  help: 'Active WebSocket connections'
});

// 暴露指标端点
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});
```

---

## 7. 部署架构

### 7.1 开发环境

```
本地开发:
- 前端：Vite Dev Server (localhost:5173)
- 后端：Node.js + ts-node (localhost:3000)
- 数据库：Docker PostgreSQL (localhost:5432)
- 缓存：Docker Redis (localhost:6379)
```

### 7.2 生产环境 (宝塔面板部署)

```
┌─────────────────┐
│     Nginx       │  (宝塔管理)
│   (443/80)      │  - SSL 证书
│   (宝塔面板)    │  - 反向代理
│                 │  - 静态资源
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Node.js App    │  (PM2 管理)
│   (Express)     │  - 进程守护
│                 │  - 日志轮转
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   PostgreSQL    │  (宝塔数据库管理)
│   (主从复制)    │  - 自动备份
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│     Redis       │  (宝塔缓存管理)
│   (持久化)      │  - RDB+AOF
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Prometheus     │  (Docker)
│  + Grafana      │  - 监控面板
└─────────────────┘
```

### 7.3 宝塔面板配置

详见 `SETUP.md` - 宝塔面板部署指南

### 7.4 云服务器配置建议

详见 `SETUP.md` - 云服务器配置评估

---

## 8. 技术决策汇总

| 决策项 | 已确认方案 | 说明 |
|--------|-----------|------|
| 缓存方案 | **Redis 7+** | 支持分布式、持久化、高可用 |
| 会话存储 | **JWT + Refresh Token** | 无状态 + 可吊销 |
| 日志方案 | **文件日志 (Pino)** | 高性能、轮转、分类存储 |
| 监控方案 | **Prometheus + Grafana** | 指标采集 + 可视化 + 告警 |
| 部署方式 | **Linux + 宝塔面板** | 可视化管理、降低运维成本 |
| 安全策略 | **防刷 + 数据加密** | Redis 限流 + AES-256 加密 |

---

## 9. 技术风险与应对

| 风险 | 影响 | 应对措施 |
|------|------|----------|
| 第三方 API 不稳定 | 用户无法登录 | 本地缓存用户信息 + 降级方案 |
| 高并发 PVP 匹配 | 匹配延迟 | 机器人填充 + 匹配池优化 + Redis 缓存 |
| 数据库性能瓶颈 | 查询延迟 | 索引优化 + 读写分离 + Redis 缓存 |
| 作弊/外挂 | 游戏公平性 | 服务端权威 + 异常检测 + 限流 |
| Redis 故障 | 限流失效/会话丢失 | Redis 持久化 + 主从复制 + 降级方案 |
| 密钥泄露 | 数据安全风险 | 环境变量管理 + 密钥轮换 + 加密存储 |

---

*文档版本：v1.1*  
*最后更新：2026-03-03*  
*作者：技术负责人*  
*更新内容：引入 Redis 缓存、JWT 认证、文件日志、Prometheus 监控、宝塔部署、安全加固*
