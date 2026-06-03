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

底部 TabBar 由 `App.vue` 全局渲染，仅 `/login` 隐藏。激活态按路径前缀判断（`/library*` / `/settings*` / 其他→首页）。TabBar 使用 `active-color="#2C2417"` / `inactive-color="#A69E93"` 配合水墨风格。

#### 水墨宣纸风格

整体采用暖色调水墨风格，核心色值：
- 深墨文字 `#2C2417`、正文 `#6D6558`、辅助 `#A69E93`
- 棕色强调 `#5D4037`、`#8D6E63`
- 宣纸底色 `#FFFDF7`、页面背景 `#F5F0E8`
- 印章红 `#B7410E`

按钮和交互元素应使用圆角药丸形（`border-radius: 20px`）、宣纸底色 + 淡边框风格，避免使用 Vant 默认蓝色。自定义按钮样式见 `.ink-btn`。

#### 诗词显示（PoemDisplay 组件）

`src/components/PoemDisplay.vue` 是所有诗词显示的统一组件，用于诗词详情、学习、复习三个页面。**修改诗词显示样式只改这一个文件**，不要在各页面重复实现。

关键设计：
- **一句一行**：`parseParagraphs()` 按标点（，。？！；、）拆分段落为单句，每句一行居中显示
- **拼音**：通过 `PinyinText` 组件实现。关闭拼音时用纯文本渲染（`plain-line`），开启拼音时逐字注音布局。拼音用绝对定位（`position: absolute; bottom: 100%`）脱离布局流，不撑宽 `char-unit`，保证同字数行宽一致。char-unit 固定宽度 = 字符字号，gap 12px 防止长拼音重叠
- **标题/作者**：拼音模式下也支持注音显示
- **拼音开关**：左上角悬浮圆形图标按钮，与右上角朝代印章对称
- **译文**：组件内置折叠展开，自定义水墨风格（渐变下划线标题 + 左侧棕色边线内容区），不用 Vant Cell/Divider
- **内容遮挡**：`showContent` prop 控制正文显示/隐藏（用圆点占位），用于学习自测
- **印章装饰**：`showSeal` prop 控制右上角朝代印章（48px 方框、18px 字号）

#### 页面布局（page-container + page-scroll）

全局 `.page-container`（`src/styles/global.scss`）使用 `height: calc(100dvh - 50px)` + `display: flex; flex-direction: column; overflow: hidden`，固定为视口高度减去 TabBar 占位。所有页面必须遵循三层结构：

- **顶部**：`van-nav-bar`（`flex-shrink: 0`，不随内容滚动）
- **中间**：`<div class="page-scroll">` 包裹所有内容（`flex: 1; overflow-y: auto; scrollbar-width: none`，可滚动但隐藏滚动条）
- **底部**：TabBar 由 `App.vue` 通过 `van-tabbar` 渲染，placeholder 占 50px

**不要给 `.page-container` 设 `min-height: 100vh` 或 `padding-bottom`**——这会导致 body 超出视口产生页面级滚动条。如果某个页面需要特殊的滚动行为（如 ReviewView 的 animated tabs），在该页面的 scoped style 中用 `:deep()` 覆盖。

#### van-list 无限滚动

使用 `van-list` 时**不要**在数据加载函数开头加 `if (loading.value) return` 守卫。`van-list` 会在触发 `load` 事件前自动设置 `loading=true`，如果加载函数内部也检查 loading，会导致分页请求被拦截、永远无法加载第二页。`van-list` 本身已保证不会并发触发 `load`。

### PWA

`vite-plugin-pwa` 配置为 `registerType: 'prompt'`，**故意不做 runtimeCaching**（纯在线模式）。SW 仅用于安装到桌面能力。manifest 图标在 `public/` 下。

## 已知约束

- 不实现语音背诵检测（iOS 独占，Web Speech API 中文体验差）
- 不实现每日推送提醒（iOS PWA 推送限制多）
- 不实现离线可用（无 Service Worker 缓存策略）
- 古诗词背诵检测算法（Wagner-Fischer 编辑距离）未在 H5 端使用，因前两条约束已无意义
- 不实现手动同步功能，所有数据实时请求后端
- 使用中文输出

## 后端联调

后端仓库位于 `/Users/xinbaojian/workspace/rust/chinese-poetry-backend`，部署在 `root@100.91.153.120:/root/compose/poetry`（Docker Compose）。修改后端代码后，在后端项目目录下执行 make docker-push ;然后执行 `ssh root@100.91.153.120 "cd /root/compose/poetry && make"`
