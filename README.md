# 🎓 风物集——美景实时分享平台（Scenery Collection）

一个基于 **Bun + Elysia + PostgreSQL + Vue 3** 的全栈用户图片管理与内容分享平台。

用户可以注册登录、管理个人信息、上传照片分享所见风景、写日记，支持头像设置与 IP 定位。

---
<img width="1919" height="965" alt="image" src="https://github.com/user-attachments/assets/0ca39d53-2349-4aff-83ca-5cebfd29ef8d" />


## 🛠 技术栈

| 层级       | 技术                                                         |
| ---------- | ------------------------------------------------------------ |
| 运行时     | [Bun](https://bun.com) v1.3+                                 |
| 后端框架   | [Elysia](https://elysiajs.com) (类 Express，TypeScript 原生) |
| 数据库     | PostgreSQL                                                   |
| 数据库驱动 | `postgres` (高性能 PG 客户端)                                |
| 前端       | Vue 3 + Vuetify 3 + Vue Router 4 + Pinia                     |
| 认证       | 自实现 JWT (HMAC-SHA256)                                     |
| 密码加密   | AES-CBC 传输加密 + MD5 存储                                  |

---

## ✨ 功能一览

### 用户系统

- **注册 / 登录**：账号 + 密码，前端 AES 加密传输，JWT 令牌认证
- **个人信息管理**：查看和修改姓名、性别、生日、邮箱、电话
- **头像设置**：上传自定义头像

### 内容功能

- **📸 风景分享**：上传图片，添加标题和介绍，按时间线浏览
- **📝 日记系统**：增删改查个人日记，支持富文本内容
- **📍 IP 定位**：集成高德地图 API，显示当前访问城市

### 用户管理

- 用户信息 CRUD（增删改查）
- 账号唯一性校验、邮箱唯一性校验

---

## 📋 前置要求

| 软件       | 版本要求 | 说明                                         |
| ---------- | -------- | -------------------------------------------- |
| Bun        | ≥ 1.3    | 项目自带 `bun.exe`，双击 `StartBun.bat` 即用 |
| PostgreSQL | ≥ 14     | 本地或远程均可                               |

> 如果你还没有 PostgreSQL，可以从 [postgresql.org](https://www.postgresql.org/download/) 下载安装。

---

## 🚀 快速启动

### 1. 克隆项目

```bash
git clone git@github.com:lmryyds666-afk/Scenery-Collection.git
cd Scenery-Collection
```

### 2. 安装依赖

```bash
bun install
```

### 3. 配置数据库

在 PostgreSQL 中创建一个数据库：

```sql
CREATE DATABASE student_db;
```

编辑 `.env` 文件，填入你的数据库连接信息：

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=你的密码
DB_NAME=student_db
```

### 4. 初始化数据表

```bash
bun run init-db.ts
```

这会自动创建 `students` 表并插入 4 条示例数据。

### 5. 启动服务

```bash
bun run index.ts
```

启动成功后会看到：

```
✅ PostgreSQL 连接成功
🦊 Elysia 服务启动于 http://localhost:3000
```

打开浏览器访问 **http://localhost:3000** 即可使用。

---

## 📡 API 接口

### 认证

| 方法 | 路径         | 说明                     |
| ---- | ------------ | ------------------------ |
| POST | `/api/Login` | 用户登录，返回 JWT token |

请求体：

```json
{
  "studentId": "S2024001",
  "password": "123456"
}
```

### 用户管理

| 方法 | 路径                         | 说明             |
| ---- | ---------------------------- | ---------------- |
| GET  | `/api/getStudents`           | 获取所有用户     |
| GET  | `/api/student/:userId`       | 获取单个用户信息 |
| POST | `/api/addStudents`           | 新增用户         |
| PUT  | `/api/updateStudent/:userId` | 修改用户信息     |

### 图片分享

| 方法 | 路径                | 说明                   |
| ---- | ------------------- | ---------------------- |
| POST | `/api/uploadImage`  | 上传风景图片（需登录） |
| GET  | `/api/getImages`    | 获取所有图片列表       |
| GET  | `/api/getImage/:id` | 获取单张图片详情       |

### 头像

| 方法 | 路径                         | 说明               |
| ---- | ---------------------------- | ------------------ |
| POST | `/api/uploadAvatar`          | 上传头像（需登录） |
| GET  | `/api/getUserAvatar/:userId` | 获取用户当前头像   |

### 日记

| 方法   | 路径               | 说明                       |
| ------ | ------------------ | -------------------------- |
| GET    | `/api/diaries`     | 获取个人所有日记（需登录） |
| GET    | `/api/diaries/:id` | 获取单篇日记详情           |
| POST   | `/api/diaries`     | 新增日记                   |
| PUT    | `/api/diaries/:id` | 修改日记                   |
| DELETE | `/api/diaries/:id` | 删除日记                   |

### 工具

| 方法 | 路径               | 说明                       |
| ---- | ------------------ | -------------------------- |
| GET  | `/api/ip-location` | 高德 IP 定位，返回城市信息 |

---

## 📁 项目结构

```
student-server/
├── index.ts           # 主入口，所有 API 路由 + 服务启动
├── db.ts              # 数据库连接与配置
├── init-db.ts         # 数据库初始化脚本（建表 + 示例数据）
├── package.json       # 依赖配置
├── bun.lock           # Bun 依赖锁文件
├── tsconfig.json      # TypeScript 配置
├── .env               # 环境变量（数据库、端口等）
├── .gitignore
├── public/            # 前端静态文件
│   ├── index.html     # 主页（Vue 3 SPA）
│   ├── Login.js       # 登录页组件
│   ├── ListUser.js    # 用户列表组件
│   ├── AddUser.js     # 添加用户组件
│   ├── EditProfile.js # 编辑资料组件
│   ├── scenery.js     # 风景图片组件
│   ├── MyDiary.js     # 日记组件
│   ├── AvatarSetting.js  # 头像设置组件
│   ├── userIP.js      # IP 定位组件
│   ├── vue-3.5.26/    # Vue 3 CDN
│   ├── vuetify-3.11.5/# Vuetify 3 CDN
│   ├── UserImgFile/   # 用户上传图片存储（gitignore）
│   └── UserAvatarFile/# 头像存储（gitignore）
├── src/               # TypeScript 源码（预留）
└── tmp_docx/          # 临时文件（gitignore）
```

---

## 🔧 环境变量

在 `.env` 文件中配置：

| 变量                 | 说明                    | 默认值             |
| -------------------- | ----------------------- | ------------------ |
| `PORT`               | 服务端口                | `3000`             |
| `NODE_ENV`           | 运行环境                | `development`      |
| `DB_HOST`            | 数据库地址              | `localhost`        |
| `DB_PORT`            | 数据库端口              | `5432`             |
| `DB_USER`            | 数据库用户              | `postgres`         |
| `DB_PASSWORD`        | 数据库密码              | —                  |
| `DB_NAME`            | 数据库名                | `student_db`       |
| `DB_SSL`             | 是否启用 SSL            | `false`            |
| `DB_MAX_CONNECTIONS` | 最大连接数              | `10`               |
| `CRYPTO_KEY`         | AES 加密密钥 (16字节)   | `1234567890123456` |
| `CRYPTO_IV`          | AES 加密偏移量 (16字节) | `1234567890123456` |
| `JWT_SECRET`         | JWT 签名密钥            | 同 CRYPTO_KEY      |

---

## 📝 默认测试账号

| 账号     | 姓名 | 密码           |
| -------- | ---- | -------------- |
| S2024001 | 张伟 | （注册时设定） |
| S2024002 | 李娜 | （注册时设定） |
| S2024003 | 王强 | （注册时设定） |
| S2024004 | 赵敏 | （注册时设定） |

---

