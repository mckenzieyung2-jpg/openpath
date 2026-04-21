# OpenPath ER 关系图 v1

基于 `openpath_schema_v1.sql` 的第一版实体关系设计。

---

## 1. 关系总览

```mermaid
erDiagram
    USERS ||--o{ AUTH_SESSIONS : has
    USERS ||--o{ DEVICES : owns
    USERS ||--o{ SUBSCRIPTIONS : has
    USERS ||--o{ PAYMENTS : makes
    USERS ||--o{ SCAN_ROOTS : configures
    USERS ||--o{ PROJECTS : owns
    USERS ||--o{ PROJECT_FAVORITES : marks
    USERS ||--o{ PROJECT_RECENTS : opens
    USERS ||--|| USER_SETTINGS : has

    SUBSCRIPTIONS ||--o{ PAYMENTS : related_to
    SCAN_ROOTS ||--o{ PROJECTS : discovers
    PROJECTS ||--o{ PROJECT_FAVORITES : favorited_in
    PROJECTS ||--o{ PROJECT_RECENTS : opened_in

    USERS {
        uuid id PK
        varchar email UK
        text password_hash
        varchar display_name
        varchar status
        timestamptz created_at
    }

    AUTH_SESSIONS {
        uuid id PK
        uuid user_id FK
        text refresh_token_hash
        timestamptz expires_at
        timestamptz revoked_at
    }

    DEVICES {
        uuid id PK
        uuid user_id FK
        varchar device_name
        varchar device_os
        varchar device_fingerprint
        timestamptz last_active_at
    }

    SUBSCRIPTIONS {
        uuid id PK
        uuid user_id FK
        varchar plan_type
        varchar status
        timestamptz started_at
        timestamptz ended_at
    }

    PAYMENTS {
        uuid id PK
        uuid user_id FK
        uuid subscription_id FK
        numeric amount
        varchar payment_provider
        varchar payment_status
        timestamptz paid_at
    }

    SCAN_ROOTS {
        uuid id PK
        uuid user_id FK
        text path
        varchar label
        varchar source_type
        boolean is_active
    }

    PROJECTS {
        uuid id PK
        uuid user_id FK
        uuid scan_root_id FK
        varchar name
        text path
        varchar project_type
        varchar env_label
        jsonb metadata
    }

    PROJECT_FAVORITES {
        uuid id PK
        uuid user_id FK
        uuid project_id FK
        timestamptz created_at
    }

    PROJECT_RECENTS {
        uuid id PK
        uuid user_id FK
        uuid project_id FK
        varchar opened_via
        timestamptz opened_at
    }

    USER_SETTINGS {
        uuid user_id PK,FK
        varchar theme
        boolean onboarding_completed
        varchar default_open_action
    }
```

---

## 2. 关系怎么理解

## 2.1 用户是整个系统的中心

`users` 是核心主表，其他大多数表都围绕它展开。

也就是说，当前这版设计默认：
- 每个项目数据归属于某个用户
- 每个扫描目录归属于某个用户
- 每个收藏、最近打开记录也都归属于某个用户

这是很适合 MVP 的，因为它能快速支持：
- 注册 / 登录
- 个人中心
- 多设备
- 订阅
- 项目收藏

---

## 2.2 用户与会话：`users -> auth_sessions`

关系：**一对多**

含义：
- 一个用户可以有多个登录会话
- 比如同一个账号在 Mac mini、MacBook 上都登录
- 或者同一设备多次登录

为什么单独建表：
- 登录状态是动态变化的
- 会话会过期、撤销、重新签发
- 不适合直接塞进 `users`

---

## 2.3 用户与设备：`users -> devices`

关系：**一对多**

含义：
- 一个用户可以绑定多台设备
- 后面个人中心里可以显示“我的设备”

为什么要有它：
- OpenPath 最终会是桌面产品
- 桌面产品通常需要设备维度
- 后续可做设备限制、设备管理、设备安全

---

## 2.4 用户与订阅：`users -> subscriptions`

关系：**一对多**

含义：
- 一个用户理论上可以有多条订阅历史
- 例如先免费，再终生订阅
- 或者未来出现升级、退款、失效记录

注意：
- 这张表记录的是“权益状态”
- 不是付款流水

---

## 2.5 订阅与支付：`subscriptions -> payments`

关系：**一对多（宽松语义）**

含义：
- 一个订阅通常对应一笔或多笔支付记录
- 支付是交易，订阅是权益

为什么拆开：
- 订阅关心的是“你有没有资格使用高级功能”
- 支付关心的是“你有没有成功付钱”

这是数据库设计里非常重要的一种拆分：

- `subscriptions` = entitlement（权益）
- `payments` = transaction（交易）

---

## 2.6 用户与扫描目录：`users -> scan_roots`

关系：**一对多**

含义：
- 一个用户可以配置多个扫描根目录
- 比如 `Documents`、`Desktop`、某个手动授权的项目文件夹

这张表是 OpenPath 的业务特色之一。

为什么重要：
- OpenPath 不只是看文件，而是围绕“哪些目录被授权扫描”展开
- 所以扫描根目录本身就是一个业务实体

---

## 2.7 扫描目录与项目：`scan_roots -> projects`

关系：**一对多**

含义：
- 一个扫描目录下可以发现多个项目
- 比如一个根目录里既有 `openclaw`，也有 `openpath`

为什么不能合并：
- 扫描目录是“来源”
- 项目是“结果”
- 一个来源能产出多个结果

所以这两个表必须拆开。

---

## 2.8 用户与项目：`users -> projects`

关系：**一对多**

含义：
- 当前 schema 默认项目归用户所有
- 同一路径在不同用户下可以各自维护自己的数据

这样做的好处：
- 简化 MVP
- 不需要现在就处理多用户共享项目
- 方便做收藏、最近使用、设置隔离

---

## 2.9 用户与收藏：`users -> project_favorites`

关系：**一对多**

## 2.10 项目与收藏：`projects -> project_favorites`

关系：**一对多**

这两张合起来，本质上是在表达：

- 用户收藏了哪些项目

这是一个典型的“关系表”。

为什么不直接在 `projects` 里写 `is_favorite`：
- 因为“收藏”本质上是用户对项目做的标记
- 它不是项目本身的天然属性

以后如果要加：
- 收藏时间
- 收藏排序
- 收藏来源

关系表会更容易扩展。

---

## 2.11 用户与最近打开：`users -> project_recents`

关系：**一对多**

## 2.12 项目与最近打开：`projects -> project_recents`

关系：**一对多**

这两张合起来，本质上是在表达：

- 用户最近通过什么方式打开了哪些项目

为什么单独建表：
- “最近打开”不是项目固定属性
- 它是行为日志
- 一个项目可能被打开很多次

所以：
- `projects` 存项目本身
- `project_recents` 存历史行为

---

## 2.13 用户与设置：`users -> user_settings`

关系：**一对一**

含义：
- 每个用户只有一份当前偏好设置
- 例如主题、默认打开方式、是否完成 onboarding

为什么是一对一：
- 设置描述的是“当前状态”
- 不需要多条历史记录

如果以后需要“设置变更历史”，再增加单独日志表就行。

---

## 3. 表分层理解

从建模角度，你可以把这些表分成 4 层。

## 3.1 账户层
- `users`
- `auth_sessions`
- `devices`
- `user_settings`

作用：
- 解决“你是谁、你怎么登录、你在哪台设备上、你的偏好是什么”

## 3.2 商业层
- `subscriptions`
- `payments`

作用：
- 解决“你有没有购买、你有什么权益”

## 3.3 核心业务层
- `scan_roots`
- `projects`

作用：
- 解决“OpenPath 扫什么、识别出什么”

## 3.4 用户行为层
- `project_favorites`
- `project_recents`

作用：
- 解决“用户怎么使用这些项目”

---

## 4. 你做页面时怎么对应这些表

## 登录页 / 注册页
主要对应：
- `users`
- `auth_sessions`

## 个人中心
主要对应：
- `users`
- `subscriptions`
- `devices`
- `user_settings`
- `scan_roots`

## 首页工作台
主要对应：
- `projects`
- `project_favorites`
- `project_recents`
- `scan_roots`

## 订阅页
主要对应：
- `subscriptions`
- `payments`

---

## 5. 你后面画页面时的一个重要原则

页面不是直接“对应一个表”，而是“组合多个表的数据”。

比如：

### 个人中心页
不是只读 `users`，而是会组合：
- `users`
- `subscriptions`
- `devices`
- `scan_roots`
- `user_settings`

所以你要慢慢建立一个意识：

- 数据库表是底层存储模型
- 页面是上层产品视图
- 页面通常是多个表拼起来的结果

---

## 6. 当前 schema 的一句话总结

这版 ER 设计的核心思想是：

**以 `users` 为中心，把 OpenPath 拆成账户层、订阅层、扫描层、项目层和行为层。**

这样做的好处是：
- 清晰
- 可扩展
- 适合 MVP
- 方便后面接注册、登录、个人中心和订阅

---

## 7. 下一步建议

看完这份 ER 关系后，下一步最自然的是：

1. 先设计页面信息架构
   - 登录页
   - 注册页
   - 个人中心页
   - 订阅页

2. 然后再设计 API 请求流
   - 登录请求
   - 获取当前用户信息
   - 获取个人中心数据
   - 获取订阅状态

3. 最后再决定 Tauri 里本地端和云端怎么协作

---

**文档结束**
