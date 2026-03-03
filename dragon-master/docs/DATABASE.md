# 驯龙大师 - 数据库设计文档 v1.1

## 1. 数据库概述

### 1.1 数据库选型

- **数据库**: PostgreSQL 15+
- **理由**: 
  - ACID 事务支持 (积分变更、交易)
  - JSONB 字段支持 (灵活的龙属性存储)
  - 行级锁 (并发对战记录)
  - 成熟的扩展生态

### 1.2 设计规范

- 所有表使用 `snake_case` 命名
- 主键统一使用 `BIGSERIAL` 或 `UUID`
- 时间字段统一使用 `TIMESTAMPTZ` (UTC 存储)
- 软删除使用 `deleted_at` 字段
- 金额/积分使用 `BIGINT` (避免浮点精度问题)

### 1.3 数据加密规范

#### 1.3.1 加密字段标记

在数据库设计中，以下字段需要加密存储：

| 标记 | 加密方式 | 说明 |
|------|----------|------|
| `[ENCRYPTED]` | AES-256-GCM | 敏感个人信息 |
| `[HASHED]` | bcrypt | 密码哈希 |
| `[TOKEN]` | AES-256-GCM | 第三方 Token |
| `[PLAIN]` | 无加密 | 公开数据 |

#### 1.3.2 加密策略

- **应用层加密**: 在写入数据库前由 Node.js 应用加密
- **密钥管理**: 加密密钥存储在环境变量 `ENCRYPTION_KEY` (32 bytes hex)
- **IV 存储**: 每个加密字段独立 IV，与加密数据一起存储
- **字段格式**: `encrypted_data|iv|auth_tag` (使用 `|` 分隔)

#### 1.3.3 加密字段列表

| 表名 | 字段名 | 加密类型 | 说明 |
|------|--------|----------|------|
| users | external_id | [TOKEN] | 第三方用户 ID (可选加密) |
| user_tokens | access_token | [TOKEN] | OAuth Access Token |
| user_tokens | refresh_token | [TOKEN] | OAuth Refresh Token |
| user_tokens | id_token | [TOKEN] | OAuth ID Token |
| payment_orders | payer_info | [ENCRYPTED] | 支付人信息 |
| audit_logs | ip_address | [ENCRYPTED] | IP 地址 (隐私保护) |

#### 1.3.4 加密工具函数

```typescript
// utils/crypto.ts
export function encrypt(text: string): { encrypted: string; iv: string; tag: string };
export function decrypt(encrypted: string, iv: string, tag: string): string;
```

---

## 2. 核心表结构

### 2.1 用户系统

#### 2.1.1 users - 用户表

```sql
CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    external_id     VARCHAR(64) UNIQUE NOT NULL,  -- [TOKEN] 第三方用户 ID (加密存储)
    provider        VARCHAR(32) NOT NULL,          -- 登录提供商
    username        VARCHAR(64),                   -- 用户名
    avatar_url      VARCHAR(255),                  -- 头像 URL
    level           INTEGER DEFAULT 1,             -- 用户等级
    exp             BIGINT DEFAULT 0,              -- 经验值
    
    -- 积分账户
    dragon_coin     BIGINT DEFAULT 0,              -- 驯龙币
    mate_points     BIGINT DEFAULT 0,              -- 马特积分
    
    -- 游戏进度
    max_stage       INTEGER DEFAULT 1,             -- 最高通关关卡
    current_season  INTEGER DEFAULT 1,             -- 当前赛季
    
    -- 排位信息
    rank_type       VARCHAR(16) DEFAULT 'bronze',  -- 段位类型
    rank_score      INTEGER DEFAULT 0,             -- 段位分数
    
    -- 时间戳
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    last_login_at   TIMESTAMPTZ,
    deleted_at      TIMESTAMPTZ
);

-- 索引
CREATE INDEX idx_users_external_id ON users(external_id);
CREATE INDEX idx_users_rank_score ON users(rank_score DESC);
CREATE INDEX idx_users_deleted_at ON users(deleted_at) WHERE deleted_at IS NULL;
```

**加密说明**:
- `external_id`: [TOKEN] 使用 AES-256-GCM 加密，防止第三方用户 ID 泄露
- 加密格式：`encrypted_data|iv|auth_tag` (Base64 编码，存储长度约 128 字符)

#### 2.1.2 user_tokens - 用户 Token 表 (JWT Refresh Token)

```sql
CREATE TABLE user_tokens (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGSERIAL NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Token 信息
    refresh_token   VARCHAR(512) NOT NULL,        -- [TOKEN] Refresh Token (加密存储)
    token_type      VARCHAR(16) DEFAULT 'refresh', -- Token 类型
    
    -- 设备信息
    device_id       VARCHAR(64),                   -- 设备 ID
    device_info     JSONB,                         -- 设备信息 (UA, IP 等)
    
    -- 状态
    is_active       BOOLEAN DEFAULT TRUE,          -- 是否激活
    is_revoked      BOOLEAN DEFAULT FALSE,         -- 是否吊销
    
    -- 时间戳
    expires_at      TIMESTAMPTZ NOT NULL,          -- 过期时间
    last_used_at    TIMESTAMPTZ,                   -- 最后使用时间
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    revoked_at      TIMESTAMPTZ                    -- 吊销时间
);

-- 索引
CREATE INDEX idx_user_tokens_user_id ON user_tokens(user_id);
CREATE INDEX idx_user_tokens_expires_at ON user_tokens(expires_at);
CREATE INDEX idx_user_tokens_active ON user_tokens(is_active) WHERE is_active = TRUE;
```

**加密说明**:
- `refresh_token`: [TOKEN] 使用 AES-256-GCM 加密，防止 Token 泄露
- 加密格式：`encrypted_data|iv|auth_tag` (Base64 编码)
- **Redis 同步**: Refresh Token 同时存储在 Redis 中 (`refresh:{userId}`)，支持快速吊销

#### 2.1.3 user_settings - 用户设置表

```sql
CREATE TABLE user_settings (
    user_id         BIGSERIAL PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    
    -- 游戏设置
    language        VARCHAR(8) DEFAULT 'zh-CN',
    sound_enabled   BOOLEAN DEFAULT TRUE,
    music_enabled   BOOLEAN DEFAULT TRUE,
    
    -- 通知设置
    push_enabled    BOOLEAN DEFAULT TRUE,
    
    -- 时间戳
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);
```

#### 2.1.4 user_login_logs - 用户登录日志表

```sql
CREATE TABLE user_login_logs (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGSERIAL NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    login_at        TIMESTAMPTZ DEFAULT NOW(),
    ip_address      INET,                          -- [ENCRYPTED] IP 地址 (隐私保护)
    user_agent      TEXT,
    device_type     VARCHAR(32)  -- mobile/desktop/tablet
);

CREATE INDEX idx_login_logs_user_id ON user_login_logs(user_id, login_at DESC);
```

**加密说明**:
- `ip_address`: [ENCRYPTED] 可选加密，用于隐私保护 (审计日志中保留明文)

---

### 2.2 龙系统

#### 2.2.1 dragon_configs - 龙配置表 (静态数据)

```sql
CREATE TABLE dragon_configs (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(64) NOT NULL,          -- 龙名称
    quality         VARCHAR(16) NOT NULL,          -- 品质：common/rare/epic/legend/mythic
    element         VARCHAR(32),                   -- 元素类型
    base_hp         INTEGER NOT NULL,              -- 基础血量
    base_attack     INTEGER NOT NULL,              -- 基础攻击
    base_defense    INTEGER NOT NULL,              -- 基础防御
    base_speed      INTEGER NOT NULL,              -- 基础速度
    skill_id        INTEGER,                       -- 技能 ID
    description     TEXT,                          -- 描述
    image_url       VARCHAR(255),                  -- 图片 URL
    
    -- 抽卡权重 (用于概率计算)
    draw_weight     INTEGER DEFAULT 100,           -- 抽卡权重
    
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 品质枚举约束
ALTER TABLE dragon_configs ADD CONSTRAINT chk_quality 
    CHECK (quality IN ('common', 'rare', 'epic', 'legend', 'mythic'));

CREATE INDEX idx_dragon_configs_quality ON dragon_configs(quality);
```

#### 2.2.2 user_dragons - 用户龙表

```sql
CREATE TABLE user_dragons (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGSERIAL NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    config_id       BIGSERIAL NOT NULL REFERENCES dragon_configs(id),
    
    -- 龙的状态
    level           INTEGER DEFAULT 1,             -- 等级
    exp             BIGINT DEFAULT 0,              -- 经验值
    star            INTEGER DEFAULT 1,             -- 星级 (1-5)
    
    -- 属性 (可被装备/培养修改)
    hp              BIGINT,                        -- 当前血量 (NULL 表示使用配置值)
    attack          BIGINT,
    defense         BIGINT,
    speed           BIGINT,
    
    -- 装备 (JSONB 存储装备 ID 列表)
    equipment       JSONB DEFAULT '[]'::jsonb,    -- [equipment_id, ...]
    
    -- 状态标记
    is_locked       BOOLEAN DEFAULT FALSE,         -- 是否锁定 (防止吞噬)
    is_deployed     BOOLEAN DEFAULT FALSE,         -- 是否上阵
    deployed_slot   INTEGER,                       -- 上阵位置 (1-6)
    
    -- 获取信息
    obtained_at     TIMESTAMPTZ DEFAULT NOW(),     -- 获得时间
    obtained_from   VARCHAR(32),                   -- 来源：gacha/market/breeding
    
    -- 时间戳
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);

-- 索引
CREATE INDEX idx_user_dragons_user_id ON user_dragons(user_id, deleted_at);
CREATE INDEX idx_user_dragons_deployed ON user_dragons(user_id, is_deployed) WHERE is_deployed = TRUE;
CREATE INDEX idx_user_dragons_locked ON user_dragons(user_id, is_locked) WHERE is_locked = TRUE;
CREATE INDEX idx_user_dragons_config_id ON user_dragons(config_id);
```

#### 2.2.3 dragon_stars - 龙星级配置表

```sql
CREATE TABLE dragon_stars (
    config_id       BIGSERIAL REFERENCES dragon_configs(id),
    star_level      INTEGER,                     -- 星级 (1-5)
    hp_multiplier   DECIMAL(5,2) DEFAULT 1.0,    -- 血量倍率
    attack_multiplier DECIMAL(5,2) DEFAULT 1.0,  -- 攻击倍率
    defense_multiplier DECIMAL(5,2) DEFAULT 1.0, -- 防御倍率
    speed_multiplier DECIMAL(5,2) DEFAULT 1.0,   -- 速度倍率
    
    upgrade_cost    BIGINT,                      -- 升星消耗 (龙币)
    upgrade_material JSONB,                      -- 升星材料 {"dragon_coin": 1000, "item_id": 10}
    
    PRIMARY KEY (config_id, star_level)
);
```

---

### 2.3 抽卡系统

#### 2.3.1 gacha_records - 抽卡记录表

```sql
CREATE TABLE gacha_records (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGSERIAL NOT NULL REFERENCES users(id),
    
    -- 抽卡方式
    draw_type       VARCHAR(16) NOT NULL,        -- ticket/coin/points
    
    -- 消耗
    cost_amount     BIGINT NOT NULL,             -- 消耗数量
    cost_type       VARCHAR(16) NOT NULL,        -- ticket/dragon_coin/mate_points
    
    -- 结果
    result_config_id BIGSERIAL REFERENCES dragon_configs(id),
    result_quality   VARCHAR(16) NOT NULL,       -- 抽到的品质
    
    -- 保底信息
    pity_count      INTEGER,                     -- 抽卡时保底计数
    is_legend_pity  BOOLEAN DEFAULT FALSE,       -- 是否触发传说保底
    
    -- 时间戳
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_gacha_records_user_id ON gacha_records(user_id, created_at DESC);
CREATE INDEX idx_gacha_records_created_at ON gacha_records(created_at DESC);
```

#### 2.3.2 user_pity_counts - 用户保底计数表

```sql
CREATE TABLE user_pity_counts (
    user_id         BIGSERIAL PRIMARY KEY REFERENCES users(id),
    
    -- 马特积分抽卡保底
    points_draw_count INTEGER DEFAULT 0,         -- 累计抽卡次数
    last_legend_at  TIMESTAMPTZ,                 -- 上次出传说时间
    
    -- 时间戳
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);
```

#### 2.3.3 user_tickets - 用户抽奖券表

```sql
CREATE TABLE user_tickets (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGSERIAL NOT NULL REFERENCES users(id),
    
    ticket_type     VARCHAR(16) NOT NULL,        -- normal/season/daily
    quantity        INTEGER DEFAULT 0,           -- 数量
    
    -- 有效期 (用于每日/赛季券)
    expires_at      TIMESTAMPTZ,
    
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 唯一约束：每个用户每种券类型一条记录
CREATE UNIQUE INDEX idx_user_tickets_unique ON user_tickets(user_id, ticket_type);
```

---

### 2.4 挂机系统

#### 2.4.1 user_idle_progress - 用户挂机进度表

```sql
CREATE TABLE user_idle_progress (
    user_id         BIGSERIAL PRIMARY KEY REFERENCES users(id),
    
    -- 挂机信息
    last_claim_at   TIMESTAMPTZ,                 -- 上次领取时间
    offline_hours   DECIMAL(5,2) DEFAULT 0,      -- 离线时长 (小时)
    
    -- 资源累计
    accumulated_food BIGINT DEFAULT 0,           -- 累计食物
    accumulated_coin BIGINT DEFAULT 0,           -- 累计龙币
    
    -- 宝箱信息
    chest_slots     JSONB DEFAULT '[{"id":1,"type":"bronze","unlock_at":null},
                                     {"id":2,"type":"bronze","unlock_at":null},
                                     {"id":3,"type":"bronze","unlock_at":null},
                                     {"id":4,"type":"bronze","unlock_at":null}]'::jsonb,
    unlock_queue    INTEGER DEFAULT 1,           -- 开锁队列数量
    
    -- 时间戳
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);
```

#### 2.4.2 user_chests - 用户宝箱表

```sql
CREATE TABLE user_chests (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGSERIAL NOT NULL REFERENCES users(id),
    
    chest_type      VARCHAR(16) NOT NULL,        -- bronze/silver/gold
    slot_id         INTEGER NOT NULL,            -- 槽位 ID (1-4)
    
    -- 内容 (生成时确定)
    content         JSONB NOT NULL,              -- {"equipment_id": 123, "quantity": 1}
    
    -- 状态
    is_unlocked     BOOLEAN DEFAULT FALSE,       -- 是否已解锁
    unlocked_at     TIMESTAMPTZ,
    
    -- 时间戳
    created_at      TIMESTAMPTZ DEFAULT NOW(),   -- 生成时间
    unlock_at       TIMESTAMPTZ                  -- 可解锁时间
);

CREATE INDEX idx_user_chests_user_id ON user_chests(user_id, is_unlocked);
```

---

### 2.5 PVP/排位系统

#### 2.5.1 battles - 对战记录表

```sql
CREATE TABLE battles (
    id              BIGSERIAL PRIMARY KEY,
    
    -- 对战信息
    battle_type     VARCHAR(16) NOT NULL,        -- pvp/pve/practice
    season          INTEGER NOT NULL,            -- 赛季
    
    -- 玩家信息
    player_id       BIGSERIAL NOT NULL REFERENCES users(id),
    player_team     JSONB NOT NULL,              -- 玩家阵容快照
    player_power    INTEGER NOT NULL,            -- 玩家战力
    
    -- 对手信息
    opponent_id     BIGSERIAL REFERENCES users(id),  -- NULL 表示机器人
    opponent_team   JSONB NOT NULL,              -- 对手阵容快照
    opponent_power  INTEGER NOT NULL,            -- 对手战力
    is_bot          BOOLEAN DEFAULT FALSE,       -- 是否机器人
    
    -- 结果
    winner_id       BIGSERIAL NOT NULL,          -- 获胜者 ID
    battle_report   JSONB,                       -- 战斗报告 (回合详情)
    
    -- 奖励
    reward_amount   BIGINT DEFAULT 0,            -- 获得驯龙币
    rank_change     INTEGER DEFAULT 0,           -- 段位变化
    
    -- 时间戳
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_battles_player_id ON battles(player_id, created_at DESC);
CREATE INDEX idx_battles_season ON battles(season, created_at DESC);
```

#### 2.5.2 user_rank_history - 用户排位历史表

```sql
CREATE TABLE user_rank_history (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGSERIAL NOT NULL REFERENCES users(id),
    
    season          INTEGER NOT NULL,
    rank_type       VARCHAR(16) NOT NULL,
    rank_score      INTEGER NOT NULL,
    
    -- 变化原因
    change_reason   VARCHAR(32),                 -- battle/season_reset/manual
    battle_id       BIGSERIAL REFERENCES battles(id),
    
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_rank_history_user_season ON user_rank_history(user_id, season);
```

#### 2.5.3 user_daily_pvp - 用户每日 PVP 统计表

```sql
CREATE TABLE user_daily_pvp (
    user_id         BIGSERIAL NOT NULL REFERENCES users(id),
    date            DATE NOT NULL,
    
    win_count       INTEGER DEFAULT 0,
    lose_count      INTEGER DEFAULT 0,
    total_count     INTEGER DEFAULT 0,
    
    -- 奖励领取状态
    reward_claimed  BOOLEAN DEFAULT FALSE,       -- 是否已领取每日奖励
    reward_limit_reached BOOLEAN DEFAULT FALSE,  -- 是否达到奖励上限
    
    PRIMARY KEY (user_id, date)
);
```

---

### 2.6 公会系统

#### 2.6.1 guilds - 公会表

```sql
CREATE TABLE guilds (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(64) UNIQUE NOT NULL,
    description     TEXT,
    
    -- 创建信息
    founder_id      BIGSERIAL NOT NULL REFERENCES users(id),
    create_cost     BIGINT NOT NULL,             -- 创建消耗 (马特积分)
    
    -- 公会信息
    level           INTEGER DEFAULT 1,
    exp             BIGINT DEFAULT 0,
    member_count    INTEGER DEFAULT 1,
    max_members     INTEGER DEFAULT 50,
    
    -- 算力相关
    total_power     BIGINT DEFAULT 0,            -- 总会力
    daily_coin_release BIGINT DEFAULT 0,         -- 每日驯龙币释放
    
    -- 时间戳
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);

CREATE INDEX idx_guilds_name ON guilds(name);
```

#### 2.6.2 guild_members - 公会成员表

```sql
CREATE TABLE guild_members (
    id              BIGSERIAL PRIMARY KEY,
    guild_id        BIGSERIAL NOT NULL REFERENCES guilds(id),
    user_id         BIGSERIAL NOT NULL REFERENCES users(id),
    
    -- 成员角色
    role            VARCHAR(16) NOT NULL,        -- founder/officer/member
    
    -- 贡献信息
    contribution    BIGINT DEFAULT 0,            -- 总贡献
    daily_contribution INTEGER DEFAULT 0,        -- 日贡献
    
    -- 时间戳
    joined_at       TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_guild_members_unique ON guild_members(guild_id, user_id);
CREATE INDEX idx_guild_members_user_id ON guild_members(user_id);
```

#### 2.6.3 guild_power_logs - 公会算力日志表

```sql
CREATE TABLE guild_power_logs (
    id              BIGSERIAL PRIMARY KEY,
    guild_id        BIGSERIAL NOT NULL REFERENCES guilds(id),
    user_id         BIGSERIAL NOT NULL REFERENCES users(id),
    
    -- 算力计算
    staked_points   BIGINT,                      -- 质押马特积分
    power_coefficient DECIMAL(10,4),             -- 战力系数
    activity_coefficient DECIMAL(10,4),          -- 活跃系数
    final_power     BIGINT,                      -- 最终算力
    
    -- 机器人权重
    is_bot_battle   BOOLEAN DEFAULT FALSE,
    bot_weight      DECIMAL(3,2) DEFAULT 0.3,    -- 机器人权重
    
    calculated_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_guild_power_logs_guild_date ON guild_power_logs(guild_id, calculated_at DESC);
```

---

### 2.7 集市系统

#### 2.7.1 market_listings - 集市挂单表

```sql
CREATE TABLE market_listings (
    id              BIGSERIAL PRIMARY KEY,
    seller_id       BIGSERIAL NOT NULL REFERENCES users(id),
    
    -- 商品信息
    dragon_id       BIGSERIAL NOT NULL REFERENCES user_dragons(id),
    dragon_config_id BIGSERIAL NOT NULL REFERENCES dragon_configs(id),
    dragon_quality  VARCHAR(16) NOT NULL,
    
    -- 价格
    price           BIGINT NOT NULL,             -- 价格 (马特积分)
    
    -- 费用
    listing_fee     BIGINT DEFAULT 0,            -- 上架费 (1%)
    
    -- 状态
    status          VARCHAR(16) DEFAULT 'active', -- active/sold/cancelled/expired
    
    -- 时间戳
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    sold_at         TIMESTAMPTZ,
    buyer_id        BIGSERIAL REFERENCES users(id),
    expires_at      TIMESTAMPTZ
);

CREATE INDEX idx_market_listings_status ON market_listings(status, created_at DESC);
CREATE INDEX idx_market_listings_quality ON market_listings(dragon_quality, status);
CREATE INDEX idx_market_listings_price ON market_listings(price);
```

#### 2.7.2 market_transactions - 集市交易表

```sql
CREATE TABLE market_transactions (
    id              BIGSERIAL PRIMARY KEY,
    listing_id      BIGSERIAL NOT NULL REFERENCES market_listings(id),
    
    -- 交易双方
    seller_id       BIGSERIAL NOT NULL REFERENCES users(id),
    buyer_id        BIGSERIAL NOT NULL REFERENCES users(id),
    
    -- 金额
    amount          BIGINT NOT NULL,             -- 成交金额
    platform_fee    BIGINT DEFAULT 0,            -- 平台手续费 (5%)
    
    -- 分账
    revenue_pool    BIGINT DEFAULT 0,            -- 进入营收池
    prize_pool      BIGINT DEFAULT 0,            -- 进入奖池
    
    -- 时间戳
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_market_transactions_seller ON market_transactions(seller_id, created_at DESC);
CREATE INDEX idx_market_transactions_buyer ON market_transactions(buyer_id, created_at DESC);
```

---

### 2.8 赛季系统

#### 2.8.1 seasons - 赛季表

```sql
CREATE TABLE seasons (
    id              INTEGER PRIMARY KEY,         -- 赛季号
    name            VARCHAR(64) NOT NULL,
    
    -- 时间
    start_at        TIMESTAMPTZ NOT NULL,
    end_at          TIMESTAMPTZ NOT NULL,
    
    -- 状态
    status          VARCHAR(16) DEFAULT 'upcoming', -- upcoming/active/completed
    
    -- 配置
    duration_days   INTEGER DEFAULT 30,
    reward_config   JSONB,                       -- 奖励配置
    
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_seasons_status ON seasons(status);
```

#### 2.8.2 season_rewards - 赛季奖励表

```sql
CREATE TABLE season_rewards (
    id              BIGSERIAL PRIMARY KEY,
    season_id       INTEGER NOT NULL REFERENCES seasons(id),
    user_id         BIGSERIAL NOT NULL REFERENCES users(id),
    
    -- 排名信息
    final_rank      INTEGER,                     -- 最终排名
    final_rank_type VARCHAR(16),                 -- 最终段位
    
    -- 奖励
    dragon_coin_reward BIGINT DEFAULT 0,
    mate_points_reward BIGINT DEFAULT 0,
    
    -- 发放状态
    is_claimed      BOOLEAN DEFAULT FALSE,
    claimed_at      TIMESTAMPTZ,
    
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_season_rewards_unique ON season_rewards(season_id, user_id);
```

---

### 2.9 积分流水表

#### 2.9.1 point_transactions - 积分流水表

```sql
CREATE TABLE point_transactions (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGSERIAL NOT NULL REFERENCES users(id),
    
    -- 积分类型
    point_type      VARCHAR(16) NOT NULL,        -- dragon_coin/mate_points
    
    -- 变更
    amount          BIGINT NOT NULL,             -- 变更量 (正数增加，负数减少)
    balance_after   BIGINT NOT NULL,             -- 变更后余额
    
    -- 原因
    reason          VARCHAR(32) NOT NULL,        -- gacha/battle/market/idle/season/etc
    reference_id    BIGSERIAL,                   -- 关联记录 ID (如 battle_id)
    
    -- 描述
    description     TEXT,
    
    -- 时间戳
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_point_transactions_user_id ON point_transactions(user_id, created_at DESC);
CREATE INDEX idx_point_transactions_reason ON point_transactions(reason, created_at DESC);
```

---

## 3. 视图与存储过程

### 3.1 战力计算视图

```sql
CREATE VIEW user_team_power AS
SELECT 
    ud.user_id,
    SUM(
        dc.base_attack * COALESCE(ds.attack_multiplier, 1.0) +
        dc.base_defense * COALESCE(ds.defense_multiplier, 1.0) +
        dc.base_hp * COALESCE(ds.hp_multiplier, 1.0) +
        dc.base_speed * COALESCE(ds.speed_multiplier, 1.0)
    ) AS total_power
FROM user_dragons ud
JOIN dragon_configs dc ON ud.config_id = dc.id
LEFT JOIN dragon_stars ds ON ud.config_id = ds.config_id AND ud.star = ds.star_level
WHERE ud.is_deployed = TRUE AND ud.deleted_at IS NULL
GROUP BY ud.user_id;
```

### 3.2 排行榜视图

```sql
CREATE VIEW season_ranking AS
SELECT 
    u.id AS user_id,
    u.username,
    u.rank_type,
    u.rank_score,
    ROW_NUMBER() OVER (ORDER BY u.rank_score DESC) AS ranking
FROM users u
WHERE u.deleted_at IS NULL AND u.current_season = (SELECT MAX(id) FROM seasons WHERE status = 'active');
```

---

## 4. 事务处理示例

### 4.1 抽卡事务

```sql
BEGIN;

-- 1. 检查并扣除积分
UPDATE users 
SET mate_points = mate_points - 5000,
    updated_at = NOW()
WHERE id = $1 AND mate_points >= 5000;

-- 2. 更新保底计数
UPDATE user_pity_counts
SET points_draw_count = points_draw_count + 1,
    updated_at = NOW()
WHERE user_id = $1
RETURNING points_draw_count;

-- 3. 插入抽卡记录
INSERT INTO gacha_records (user_id, draw_type, cost_amount, cost_type, result_config_id, result_quality, pity_count)
VALUES ($1, 'points', 5000, 'mate_points', $2, $3, $4);

-- 4. 添加用户龙
INSERT INTO user_dragons (user_id, config_id, obtained_from)
VALUES ($1, $2, 'gacha');

-- 5. 记录积分流水
INSERT INTO point_transactions (user_id, point_type, amount, balance_after, reason, description)
VALUES ($1, 'mate_points', -5000, $5, 'gacha', '马特积分抽卡');

COMMIT;
```

### 4.2 集市交易事务

```sql
BEGIN;

-- 1. 扣除买家积分
UPDATE users SET mate_points = mate_points - $1 WHERE id = $2;

-- 2. 增加卖家积分 (扣除手续费后)
UPDATE users SET mate_points = mate_points + ($1 - $3) WHERE id = $4;

-- 3. 更新挂单状态
UPDATE market_listings 
SET status = 'sold', sold_at = NOW(), buyer_id = $2
WHERE id = $5;

-- 4. 转移龙的所有权
UPDATE user_dragons SET user_id = $2 WHERE id = $6;

-- 5. 记录交易
INSERT INTO market_transactions (listing_id, seller_id, buyer_id, amount, platform_fee, revenue_pool, prize_pool)
VALUES ($5, $4, $2, $1, $3, $7, $8);

-- 6. 记录积分流水 (买家)
INSERT INTO point_transactions (user_id, point_type, amount, balance_after, reason, description)
VALUES ($2, 'mate_points', -$1, $9, 'market', '购买龙');

-- 7. 记录积分流水 (卖家)
INSERT INTO point_transactions (user_id, point_type, amount, balance_after, reason, description)
VALUES ($4, 'mate_points', $1 - $3, $10, 'market', '出售龙');

COMMIT;
```

---

## 5. 索引优化建议

| 表 | 查询场景 | 索引建议 |
|------|----------|----------|
| users | 按排名查询 | rank_score DESC |
| user_dragons | 查询用户龙 | user_id, deleted_at |
| user_dragons | 查询上阵龙 | user_id, is_deployed (部分索引) |
| battles | 查询对战历史 | player_id, created_at DESC |
| market_listings | 查询在售龙 | status, quality, created_at |
| point_transactions | 查询积分流水 | user_id, created_at DESC |

---

## 6. 数据备份策略

### 6.1 备份频率

- **全量备份**: 每日凌晨 03:00
- **增量备份**: 每小时
- **WAL 归档**: 实时

### 6.2 保留策略

- 每日备份：保留 7 天
- 每周备份：保留 4 周
- 每月备份：保留 12 个月

---

## 7. 待确认事项

| 事项 | 说明 | 需 CEO 确认 |
|------|------|------------|
| 用户 ID 类型 | BIGSERIAL vs UUID | ❌ |
| 软删除策略 | 是否所有表都需要 deleted_at | ❌ |
| 分表策略 | 战斗记录是否按赛季分表 | ❌ |
| 缓存策略 | 哪些数据需要 Redis 缓存 | ❌ |

---

*文档版本：v1.0*  
*最后更新：2026-03-03*  
*作者：技术负责人*
