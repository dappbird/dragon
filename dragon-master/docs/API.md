# 驯龙大师 - API 接口文档 v1.0

## 1. API 概述

### 1.1 基础信息

- **基础 URL**: `https://api.dragon-master.com/api/v1`
- **认证方式**: Bearer Token (JWT)
- **数据格式**: JSON
- **字符编码**: UTF-8

### 1.2 认证说明

```http
Authorization: Bearer <jwt_token>
```

Token 获取流程：
1. 用户通过第三方登录
2. 调用 `/auth/login` 接口
3. 获取 JWT Token
4. 后续请求携带 Token

### 1.3 响应格式

#### 成功响应

```json
{
  "success": true,
  "data": { ... },
  "message": "操作成功"
}
```

#### 错误响应

```json
{
  "success": false,
  "error": {
    "code": "INVALID_PARAM",
    "message": "参数错误",
    "details": { ... }
  }
}
```

#### 分页响应

```json
{
  "success": true,
  "data": {
    "items": [...],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 100,
      "totalPages": 5
    }
  }
}
```

### 1.4 错误码

| 错误码 | 说明 | HTTP 状态码 |
|--------|------|-------------|
| SUCCESS | 成功 | 200 |
| UNAUTHORIZED | 未授权 | 401 |
| FORBIDDEN | 禁止访问 | 403 |
| NOT_FOUND | 资源不存在 | 404 |
| INVALID_PARAM | 参数错误 | 400 |
| INSUFFICIENT_BALANCE | 余额不足 | 400 |
| RATE_LIMIT_EXCEEDED | 请求超限 | 429 |
| INTERNAL_ERROR | 服务器错误 | 500 |

---

## 2. 认证接口

### 2.1 第三方登录

```http
POST /auth/login
```

**请求参数:**

```json
{
  "provider": "wechat|qq|google|apple",
  "token": "第三方授权 token",
  "device_type": "mobile|desktop|tablet"
}
```

**响应:**

```json
{
  "success": true,
  "data": {
    "token": "jwt_token",
    "expires_in": 86400,
    "user": {
      "id": 12345,
      "username": "玩家昵称",
      "avatar_url": "https://...",
      "level": 1,
      "dragon_coin": 0,
      "mate_points": 0
    },
    "is_new_user": true
  }
}
```

### 2.2 Token 刷新

```http
POST /auth/refresh
```

**请求参数:**

```json
{
  "refresh_token": "refresh_token"
}
```

**响应:**

```json
{
  "success": true,
  "data": {
    "token": "new_jwt_token",
    "expires_in": 86400
  }
}
```

### 2.3 登出

```http
POST /auth/logout
```

**响应:**

```json
{
  "success": true,
  "data": null
}
```

---

## 3. 用户接口

### 3.1 获取用户信息

```http
GET /user/profile
```

**响应:**

```json
{
  "success": true,
  "data": {
    "id": 12345,
    "username": "玩家昵称",
    "avatar_url": "https://...",
    "level": 10,
    "exp": 5000,
    "dragon_coin": 1000,
    "mate_points": 50000,
    "max_stage": 50,
    "rank_type": "gold",
    "rank_score": 1500,
    "current_season": 1,
    "created_at": "2026-01-01T00:00:00Z",
    "last_login_at": "2026-03-03T10:00:00Z"
  }
}
```

### 3.2 更新用户信息

```http
PUT /user/profile
```

**请求参数:**

```json
{
  "username": "新昵称",
  "avatar_url": "https://..."
}
```

### 3.3 获取用户设置

```http
GET /user/settings
```

**响应:**

```json
{
  "success": true,
  "data": {
    "language": "zh-CN",
    "sound_enabled": true,
    "music_enabled": true,
    "push_enabled": true
  }
}
```

### 3.4 更新用户设置

```http
PUT /user/settings
```

**请求参数:**

```json
{
  "language": "zh-CN",
  "sound_enabled": false,
  "music_enabled": false,
  "push_enabled": true
}
```

---

## 4. 龙接口

### 4.1 获取龙的列表

```http
GET /dragons
```

**查询参数:**

| 参数 | 类型 | 说明 |
|------|------|------|
| page | number | 页码 (默认 1) |
| pageSize | number | 每页数量 (默认 20) |
| quality | string | 品质过滤 (common/rare/epic/legend/mythic) |
| isDeployed | boolean | 是否上阵 |
| isLocked | boolean | 是否锁定 |

**响应:**

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 1,
        "config_id": 10,
        "name": "火焰龙",
        "quality": "rare",
        "level": 5,
        "exp": 1000,
        "star": 2,
        "hp": 1500,
        "attack": 200,
        "defense": 100,
        "speed": 50,
        "equipment": [],
        "is_locked": false,
        "is_deployed": true,
        "deployed_slot": 1,
        "obtained_at": "2026-02-01T00:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 50,
      "totalPages": 3
    }
  }
}
```

### 4.2 获取龙的详情

```http
GET /dragons/:id
```

**响应:**

```json
{
  "success": true,
  "data": {
    "id": 1,
    "config_id": 10,
    "config": {
      "name": "火焰龙",
      "quality": "rare",
      "element": "fire",
      "base_hp": 1000,
      "base_attack": 150,
      "base_defense": 80,
      "base_speed": 40,
      "skill_id": 5,
      "description": "一条喷火的龙",
      "image_url": "https://..."
    },
    "level": 5,
    "exp": 1000,
    "exp_to_next_level": 2000,
    "star": 2,
    "hp": 1500,
    "attack": 200,
    "defense": 100,
    "speed": 50,
    "calculated_power": 1850,
    "equipment": [],
    "is_locked": false,
    "is_deployed": true,
    "deployed_slot": 1
  }
}
```

### 4.3 升级龙

```http
POST /dragons/:id/level-up
```

**请求参数:**

```json
{
  "amount": 10
}
```

**响应:**

```json
{
  "success": true,
  "data": {
    "dragon_id": 1,
    "old_level": 5,
    "new_level": 15,
    "cost_food": 1000,
    "new_stats": {
      "hp": 2000,
      "attack": 250,
      "defense": 120,
      "speed": 60
    }
  }
}
```

### 4.4 升星龙

```http
POST /dragons/:id/star-up
```

**响应:**

```json
{
  "success": true,
  "data": {
    "dragon_id": 1,
    "old_star": 2,
    "new_star": 3,
    "cost_dragon_coin": 5000,
    "cost_materials": {
      "item_10": 10
    }
  }
}
```

### 4.5 锁定/解锁龙

```http
POST /dragons/:id/lock
POST /dragons/:id/unlock
```

**响应:**

```json
{
  "success": true,
  "data": {
    "dragon_id": 1,
    "is_locked": true
  }
}
```

### 4.6 上阵/下阵龙

```http
POST /dragons/:id/deploy
```

**请求参数:**

```json
{
  "slot": 1
}
```

```http
POST /dragons/:id/undeploy
```

### 4.7 吞噬龙

```http
POST /dragons/:id/devour
```

**响应:**

```json
{
  "success": true,
  "data": {
    "dragon_id": 1,
    "reward_dragon_coin": 500,
    "refunded_food": 800
  }
}
```

### 4.8 获取龙配置列表 (静态数据)

```http
GET /dragon-configs
```

**查询参数:**

| 参数 | 类型 | 说明 |
|------|------|------|
| quality | string | 品质过滤 |

**响应:**

```json
{
  "success": true,
  "data": [
    {
      "id": 10,
      "name": "火焰龙",
      "quality": "rare",
      "element": "fire",
      "base_hp": 1000,
      "base_attack": 150,
      "base_defense": 80,
      "base_speed": 40,
      "image_url": "https://..."
    }
  ]
}
```

---

## 5. 抽卡接口

### 5.1 获取抽卡信息

```http
GET /gacha/info
```

**响应:**

```json
{
  "success": true,
  "data": {
    "tickets": {
      "normal": 5,
      "season": 10,
      "daily": 1
    },
    "dragon_coin": 1000,
    "mate_points": 50000,
    "pity_count": 150,
    "legend_pity_remaining": 850,
    "probabilities": {
      "common": "50%",
      "rare": "30%",
      "epic": "15%",
      "legend": "4.9%",
      "mythic": "0.1%"
    }
  }
}
```

### 5.2 抽奖券抽卡

```http
POST /gacha/draw-ticket
```

**请求参数:**

```json
{
  "ticket_type": "normal|season|daily",
  "count": 1
}
```

**响应:**

```json
{
  "success": true,
  "data": {
    "draws": [
      {
        "dragon_id": 123,
        "config_id": 10,
        "name": "火焰龙",
        "quality": "rare",
        "is_new": false
      }
    ],
    "remaining_tickets": 4
  }
}
```

### 5.3 驯龙币抽卡

```http
POST /gacha/draw-coin
```

**请求参数:**

```json
{
  "count": 1
}
```

**响应:**

```json
{
  "success": true,
  "data": {
    "draws": [
      {
        "dragon_id": 124,
        "config_id": 15,
        "name": "冰霜龙",
        "quality": "epic",
        "is_new": true
      }
    ],
    "cost": 100,
    "remaining_coin": 900
  }
}
```

### 5.4 马特积分抽卡

```http
POST /gacha/draw-points
```

**请求参数:**

```json
{
  "count": 1
}
```

**响应:**

```json
{
  "success": true,
  "data": {
    "draws": [
      {
        "dragon_id": 125,
        "config_id": 20,
        "name": "神圣龙",
        "quality": "legend",
        "is_new": true,
        "is_pity": true
      }
    ],
    "cost": 5000,
    "remaining_points": 45000,
    "pity_count": 151,
    "legend_pity_remaining": 849
  }
}
```

---

## 6. 挂机接口

### 6.1 获取挂机收益

```http
GET /idle/rewards
```

**响应:**

```json
{
  "success": true,
  "data": {
    "offline_hours": 8.5,
    "max_offline_hours": 12,
    "rewards": {
      "food": 5000,
      "dragon_coin": 500
    },
    "chests": [
      {
        "id": 1,
        "type": "bronze",
        "unlock_at": "2026-03-03T12:00:00Z",
        "is_unlocked": false
      },
      {
        "id": 2,
        "type": "silver",
        "unlock_at": "2026-03-03T14:00:00Z",
        "is_unlocked": false
      }
    ],
    "unlock_queue": 1,
    "available_slots": 2
  }
}
```

### 6.2 领取挂机收益

```http
POST /idle/claim
```

**响应:**

```json
{
  "success": true,
  "data": {
    "rewards": {
      "food": 5000,
      "dragon_coin": 500
    },
    "new_balance": {
      "food": 15000,
      "dragon_coin": 1500
    }
  }
}
```

### 6.3 开启宝箱

```http
POST /idle/chests/:id/open
```

**响应:**

```json
{
  "success": true,
  "data": {
    "chest_id": 1,
    "rewards": {
      "equipment": [
        {
          "id": 100,
          "name": "火焰之剑",
          "rarity": "rare",
          "stats": {
            "attack": 50
          }
        }
      ]
    }
  }
}
```

### 6.4 立即开锁

```http
POST /idle/chests/:id/instant-open
```

**请求参数:**

```json
{
  "use_points": true
}
```

**响应:**

```json
{
  "success": true,
  "data": {
    "chest_id": 1,
    "cost_points": 100,
    "remaining_points": 49900
  }
}
```

---

## 7. PVP/排位接口

### 7.1 获取排位信息

```http
GET /pvp/ranking
```

**响应:**

```json
{
  "success": true,
  "data": {
    "user_rank": {
      "rank_type": "gold",
      "rank_score": 1500,
      "ranking": 156,
      "next_rank_type": "platinum",
      "score_to_next": 500
    },
    "daily_pvp": {
      "win_count": 5,
      "lose_count": 3,
      "total_count": 8,
      "reward_claimed": false,
      "reward_limit_reached": false,
      "daily_limit": 20
    },
    "season_info": {
      "season_id": 1,
      "ends_at": "2026-03-31T23:59:59Z",
      "days_remaining": 28
    }
  }
}
```

### 7.2 PVP 匹配

```http
POST /pvp/match
```

**请求参数:**

```json
{
  "mode": "ranked|normal",
  "cost_points": 100
}
```

**响应:**

```json
{
  "success": true,
  "data": {
    "match_id": "match_12345",
    "opponent": {
      "user_id": 67890,
      "username": "对手昵称",
      "rank_type": "gold",
      "rank_score": 1520,
      "power": 5000,
      "is_bot": false,
      "team": [
        {
          "config_id": 10,
          "name": "火焰龙",
          "level": 10,
          "star": 3
        }
      ]
    },
    "my_team": [
      {
        "dragon_id": 1,
        "config_id": 10,
        "name": "火焰龙",
        "level": 10,
        "star": 3,
        "power": 1850
      }
    ],
    "my_power": 4800
  }
}
```

### 7.3 提交战斗结果

```http
POST /pvp/battle-result
```

**请求参数:**

```json
{
  "match_id": "match_12345",
  "battle_report": {
    "rounds": [...],
    "winner": "player|opponent",
    "duration": 120
  }
}
```

**响应:**

```json
{
  "success": true,
  "data": {
    "result": "win|lose",
    "rank_change": 20,
    "new_rank_score": 1520,
    "reward": {
      "dragon_coin": 100,
      "mate_points": 50
    },
    "daily_progress": {
      "win_count": 6,
      "total_count": 9,
      "reward_claimed": false
    }
  }
}
```

### 7.4 获取排行榜

```http
GET /pvp/leaderboard
```

**查询参数:**

| 参数 | 类型 | 说明 |
|------|------|------|
| type | string | 类型：current_season/all_time |
| page | number | 页码 |
| pageSize | number | 每页数量 |

**响应:**

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "ranking": 1,
        "user_id": 111,
        "username": "第一名",
        "rank_type": "king",
        "rank_score": 3000,
        "power": 10000
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 50,
      "total": 1000
    }
  }
}
```

---

## 8. 集市接口

### 8.1 获取集市列表

```http
GET /market/listings
```

**查询参数:**

| 参数 | 类型 | 说明 |
|------|------|------|
| quality | string | 品质过滤 |
| minPrice | number | 最低价格 |
| maxPrice | number | 最高价格 |
| page | number | 页码 |
| pageSize | number | 每页数量 |

**响应:**

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 100,
        "seller_id": 123,
        "seller_name": "卖家昵称",
        "dragon": {
          "config_id": 20,
          "name": "神圣龙",
          "quality": "legend",
          "level": 10,
          "star": 3
        },
        "price": 100000,
        "listing_fee": 1000,
        "created_at": "2026-03-01T00:00:00Z",
        "expires_at": "2026-03-08T00:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 100
    }
  }
}
```

### 8.2 上架龙

```http
POST /market/listings
```

**请求参数:**

```json
{
  "dragon_id": 123,
  "price": 100000
}
```

**响应:**

```json
{
  "success": true,
  "data": {
    "listing_id": 100,
    "dragon_id": 123,
    "price": 100000,
    "listing_fee": 1000,
    "expires_at": "2026-03-08T00:00:00Z"
  }
}
```

### 8.3 取消挂单

```http
DELETE /market/listings/:id
```

### 8.4 购买龙

```http
POST /market/listings/:id/purchase
```

**响应:**

```json
{
  "success": true,
  "data": {
    "transaction_id": 500,
    "dragon_id": 123,
    "amount": 100000,
    "platform_fee": 5000,
    "total_cost": 105000
  }
}
```

### 8.5 获取我的挂单

```http
GET /market/my-listings
```

**查询参数:**

| 参数 | 类型 | 说明 |
|------|------|------|
| status | string | 状态：active/sold/cancelled |

### 8.6 获取我的交易记录

```http
GET /market/transactions
```

**查询参数:**

| 参数 | 类型 | 说明 |
|------|------|------|
| type | string | 类型：buy/sell |
| page | number | 页码 |
| pageSize | number | 每页数量 |

---

## 9. 公会接口

### 9.1 创建公会

```http
POST /guilds
```

**请求参数:**

```json
{
  "name": "屠龙公会",
  "description": "最强的公会"
}
```

**响应:**

```json
{
  "success": true,
  "data": {
    "guild_id": 1,
    "name": "屠龙公会",
    "cost_points": 500,
    "remaining_points": 49500
  }
}
```

### 9.2 获取公会信息

```http
GET /guilds/:id
```

### 9.3 加入公会

```http
POST /guilds/:id/join
```

### 9.4 退出公会

```http
POST /guilds/:id/leave
```

### 9.5 获取公会成员列表

```http
GET /guilds/:id/members
```

### 9.6 获取我的公会

```http
GET /guilds/my
```

---

## 10. 赛季接口

### 10.1 获取赛季信息

```http
GET /seasons/current
```

**响应:**

```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "第一季：龙之觉醒",
    "start_at": "2026-03-01T00:00:00Z",
    "end_at": "2026-03-31T23:59:59Z",
    "status": "active",
    "days_remaining": 28,
    "reward_config": {
      "rank_rewards": {
        "1": {"dragon_coin": 10000, "mate_points": 100000},
        "2-10": {"dragon_coin": 5000, "mate_points": 50000}
      }
    }
  }
}
```

### 10.2 获取赛季奖励

```http
GET /seasons/:id/rewards
```

---

## 11. WebSocket 事件

### 11.1 连接

```javascript
const socket = io('wss://api.dragon-master.com', {
  auth: { token: jwt_token }
});
```

### 11.2 事件订阅

#### 用户信息更新

```javascript
socket.on('user:update', (data) => {
  // 用户信息变更
});
```

#### 抽卡结果

```javascript
socket.on('gacha:result', (data) => {
  // 抽卡结果推送
});
```

#### 战斗匹配

```javascript
socket.on('battle:matched', (data) => {
  // 匹配到对手
});
```

#### 战斗结果

```javascript
socket.on('battle:result', (data) => {
  // 战斗结果推送
});
```

#### 挂机收益就绪

```javascript
socket.on('idle:ready', (data) => {
  // 挂机收益可领取
});
```

#### 集市通知

```javascript
socket.on('market:listing_sold', (data) => {
  // 挂单售出通知
});

socket.on('market:purchase', (data) => {
  // 购买成功通知
});
```

### 11.3 客户端发送事件

#### 心跳

```javascript
socket.emit('heartbeat', { timestamp: Date.now() });
```

#### 加入房间

```javascript
socket.emit('room:join', { room: 'battle_12345' });
```

#### 离开房间

```javascript
socket.emit('room:leave', { room: 'battle_12345' });
```

---

## 12. 限流策略

| 接口 | 限流 | 说明 |
|------|------|------|
| /auth/login | 10 次/分钟 | 防止暴力登录 |
| /gacha/draw-* | 10 次/分钟 | 防止脚本抽卡 |
| /pvp/match | 5 次/分钟 | 防止刷匹配 |
| /idle/claim | 1 次/分钟 | 防止重复领取 |
| /market/listings | 10 次/分钟 | 防止恶意挂单 |
| 其他接口 | 100 次/分钟 | 默认限流 |

---

## 13. 版本历史

| 版本 | 日期 | 变更 |
|------|------|------|
| v1.0 | 2026-03-03 | 初始版本 |

---

*文档版本：v1.0*  
*最后更新：2026-03-03*  
*作者：技术负责人*
