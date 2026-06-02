# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

古诗词背诵 H5 — Vue 3 + TypeScript + Vite 实现的 PWA 移动端 Web 应用，由 iOS SwiftUI App 迁移而来。纯在线模式（不做离线缓存），对接独立的 Rust 后端（[chinese-poetry-backend](../../rust/chinese-poetry-backend)），默认地址 `https://poetry.xiuyuan.xin`。

## 常用命令

```bash
npm run dev       # 启动开发服务器（http://localhost:5173）
npm run build     # 类型检查 + 生产构建（输出 dist/）
npm run preview   # 预览生产构建
```

无测试、无 lint 命令。类型检查通过 `vue-tsc -b` 在 build 时执行。

## 架构要点

### 路由与认证

`src/router/index.ts` 使用 `createWebHistory()`，通过 `beforeEach` 守卫检查 `localStorage.getItem('token')`。**判断 requiresAuth 时必须用 `to.matched.some(r => r.meta.requiresAuth)`**，因为 settings 子路由（learning/account/data）是平级路由而非嵌套 children，但语义上仍属于"需要登录"的范围。

`/login` 是唯一的 `meta.guest` 路由，登录状态下访问会被重定向到首页。

### 状态管理（Pinia）

- **`stores/auth.ts`** — token、refresh_token、user 都持久化到 localStorage。**修改时三处必须同步**（ref + localStorage + 清除时也要清 `user`），否则刷新页面会出现"显示未登录"的 bug。
- **`stores/settings.ts`** — 用户偏好（每日上限、学习模式、拼音开关等），整体序列化为单个 localStorage key `user_settings`。
- **`stores/learning.ts`** — 学习记录从服务端拉取，前端缓存。`addPoem` / `updateMastery` 在前端计算 next_review_date 后通过 `POST /progress` 同步给后端。

### HTTP 层与 token 自动刷新

`src/api/request.ts` 的核心是 401 自动刷新流程：
1. 任意请求收到 401 → 用 `refresh_token` 调 `/auth/refresh`
2. **并发控制**：刷新期间其他 401 请求进入 `pendingRequests` 队列等待，刷新成功后批量重放
3. 刷新失败 → `clearAuth()` 清除三个 localStorage key 并 `window.location.href = '/login'`

**改 token 相关逻辑时务必同时维护 `token` / `refresh_token` / `user` 三个 key**，否则会破坏持久化或刷新逻辑。

### 艾宾浩斯复习算法

`src/utils/review-engine.ts` — 纯函数，无副作用，**前端计算**下次复习日期：

```
mastered/reviewing/learning/new 各对应一个间隔数组（天）
下次日期 = from + intervals[min(reviewCount, len-1)] 天
```

后端只是存储层（`next_review_date` 由前端算好传过去），算式两端必须保持一致。修改间隔时同步检查 iOS 端。

### 拼音处理

`src/utils/pinyin.ts` 使用 `pinyin-pro` 但通过 `CORRECTIONS` 字典覆盖 30+ 多音字（来自 iOS 版 `PinyinHelper`）。**新增多音字修正时优先加到 `CORRECTIONS`，不要绕过它**。诗词标题/作者中常见多音字的正确读音直接影响背诵检测准确率。

### API 字段约定

后端返回的 `Poem.content` 是 **JSON 字符串**（如 `"[\"鹅，鹅，鹅，...\"]"`），不是数组。渲染时用 `JSON.parse()` 解析为段落数组。后端 MySQL 中该列类型为 JSON，前端按字符串消费。

### 移动端 UI

使用 Vant 4，通过 `unplugin-vue-components` + `@vant/auto-import-resolver` 按需引入（无需手动 import 组件）。**不要在 `main.ts` 中全量引入 Vant**。

底部 TabBar 由 `App.vue` 全局渲染，仅 `/login` 隐藏。激活态按路径前缀判断（`/library*` / `/settings*` / 其他→首页）。

### PWA

`vite-plugin-pwa` 配置为 `registerType: 'prompt'`，**故意不做 runtimeCaching**（纯在线模式）。SW 仅用于安装到桌面能力。manifest 图标在 `public/` 下。

## 已知约束

- 不实现语音背诵检测（iOS 独占，Web Speech API 中文体验差）
- 不实现每日推送提醒（iOS PWA 推送限制多）
- 不实现离线可用（无 Service Worker 缓存策略）
- 古诗词背诵检测算法（Wagner-Fischer 编辑距离）未在 H5 端使用，因前两条约束已无意义
- 使用中文输出

## 后端联调

后端仓库位于 `/Users/xinbaojian/workspace/rust/chinese-poetry-backend`，部署在 `root@8.140.17.32:/root/compose/poetry`（Docker Compose）。修改后端代码后，在后端项目目录下执行 make docker-push ;然后执行 `ssh root@8.140.17.32 "cd /root/compose/poetry && make"`
