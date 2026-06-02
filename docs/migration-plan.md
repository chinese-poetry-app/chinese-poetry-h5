# 古诗词背诵 H5 PWA 迁移计划

> 从 iOS SwiftUI App 迁移为 H5 Web 项目，集成 PWA 支持添加到手机桌面

## 一、项目概述

将现有的 iOS 原生古诗词背诵 App 迁移为 H5 Web 应用，通过 PWA 技术支持添加到手机桌面，解决免费开发者账号证书 7 天过期的问题。

### 迁移范围

| iOS 功能 | H5 版本 | 说明 |
|---------|---------|------|
| 诗词库浏览/搜索 | ✅ 实现 | 通过后端 API 获取数据 |
| 学习计划（加入/移出） | ✅ 实现 | 核心功能 |
| 艾宾浩斯智能复习 | ✅ 实现 | 纯前端算法迁移 |
| 拼音标注 | ✅ 实现 | pinyin-pro 替代 |
| 随机测验 | ✅ 实现 | 纯前端逻辑 |
| 账号登录/注册 | ✅ 实现 | 对接现有后端 API |
| 学习数据同步 | ✅ 实现 | 对接现有后端 API |
| 数据备份/恢复 | ✅ 实现 | JSON 导入导出 |
| PWA 添加到桌面 | ✅ 实现 | 新增功能 |
| 语音背诵检测 | ❌ 不做 | H5 Web Speech API 体验差 |
| 每日推送提醒 | ❌ 不做 | iOS PWA 推送支持有限 |
| 离线可用 | ❌ 不做 | 纯在线模式 |

---

## 二、技术栈

| 层面 | 选型 | 理由 |
|------|------|------|
| 框架 | **Vue 3 + TypeScript** | 轻量、移动端 H5 生态成熟 |
| 构建 | **Vite 6** | 快速、PWA 插件开箱即用 |
| UI 库 | **Vant 4** | 有赞出品，专为移动端设计 |
| 状态管理 | **Pinia** | Vue 3 官方推荐 |
| HTTP | **Axios** | 拦截器支持 token 自动刷新 |
| PWA | **vite-plugin-pwa** | 零配置 Service Worker |
| 拼音 | **pinyin-pro** | 支持声调、多音字 |
| 路由 | **Vue Router 4** | 历史模式 + 路由守卫 |
| CSS | **SCSS** | 嵌套、变量支持 |

---

## 三、后端 API 对接

Base URL: `https://poetry.xiuyuan.xin`

### 3.1 认证相关

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/v1/auth/register` | POST | 注册 `{username, password}` |
| `/api/v1/auth/login` | POST | 登录，返回 `{token, refresh_token, user}` |
| `/api/v1/auth/refresh` | POST | 刷新 token `{refresh_token}` |
| `/api/v1/auth/logout` | POST | 登出 |
| `/api/v1/auth/password` | PUT | 修改密码 `{old_password, new_password}` |

### 3.2 诗词相关

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/v1/poems` | GET | 诗词列表，支持分页和筛选 |
| `/api/v1/poems/:id` | GET | 诗词详情 |

**查询参数**: `page`, `per_page`, `keyword`, `category`, `dynasty`, `grade`

### 3.3 学习进度

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/v1/progress` | GET | 获取所有学习记录 |
| `/api/v1/progress` | POST | 同步学习记录 `{records: [...]}` |
| `/api/v1/progress/due` | GET | 获取待复习记录 |
| `/api/v1/progress/:poem_id` | DELETE | 删除学习记录 |

### 3.4 认证机制

- JWT 双 token 机制：access token（2h）+ refresh token（30天）
- 请求头：`Authorization: Bearer <token>`
- token 过期自动刷新，刷新失败跳转登录页

---

## 四、核心算法迁移

### 4.1 艾宾浩斯复习算法

直接从 iOS 代码翻译，纯数学逻辑，无平台依赖：

```
复习间隔（天）：
  mastered:  [2, 4, 7, 15, 30]
  reviewing: [1, 2, 4, 7, 15]
  learning:  [1, 1, 2, 4, 7]
  new:       [1, 1, 2, 4, 7]

下次复习日期 = 当前日期 + intervals[min(reviewCount, intervals.length - 1)]
是否到期 = nextReviewDate <= 当前日期
```

### 4.2 掌握度等级

```
new       → 未学（绿色）
learning  → 学习中（蓝色）
reviewing → 复习中（橙色）
mastered  → 已掌握（紫色）
```

### 4.3 拼音处理

使用 `pinyin-pro` 库替代 iOS 的 `CFStringTransform`：

- 基础转换：`pinyin('鹅鹅鹅') → ['é', 'é', 'é']`
- 去声调：正则替换声调符号
- 多音字修正：保留 iOS 版 30+ 条修正规则，作为覆盖表

---

## 五、页面规划

### 5.1 页面清单

```
/login                    # 登录/注册
/                         # 首页（仪表盘）
/learn                    # 学习新诗
/review                   # 复习（待复习 + 已学习）
/library                  # 诗词库
/library/:id              # 诗词详情
/quiz                     # 随机测验
/settings                 # 设置
/settings/learning        # 学习设置
/settings/account         # 账号与同步
/settings/data            # 数据管理
```

### 5.2 页面详情

#### 首页 `/`

- 统计卡片：待复习数 / 学习中数 / 总诗词数
- 四宫格入口：开始学习 / 去复习 / 诗词库 / 随机测验
- 底部 TabBar：首页 / 诗词库 / 我的

#### 学习页 `/learn`

- 从未学习的诗词中按顺序/随机抽取
- 逐首学习，支持翻页（左滑/右滑）
- 显示原文、拼音（可切换）、翻译
- 遮挡自测模式
- 学习完成后评定掌握度（熟练/一般/不熟练）
- 每日学习上限控制

#### 复习页 `/review`

- 双 Tab：待复习 / 已学习
- 待复习：展示到期诗词，同学习流程交互
- 已学习：按下次复习时间/学习时间/掌握度排序
- 支持移出学习计划

#### 诗词库 `/library`

- 顶部搜索框（标题/作者/内容）
- 分类筛选：部编版（1-6年级）/ 唐诗 / 宋词 / 学习中
- 列表项：序号、标题、朝代、作者、首句预览、已学标记
- 点击进入详情

#### 诗词详情 `/library/:id`

- 标题、朝代、作者
- 拼音标注（可切换显示）
- 译文折叠展开
- 加入/移出学习计划按钮

#### 随机测验 `/quiz`

- 从已学诗词中随机抽取（最多 10 首）
- 隐藏原文，显示占位符
- 点击显示原文后自评 熟练/不熟练
- 结果页：正确数、错误数、正确率

#### 设置页 `/settings`

- 学习设置：每日新学上限、学习模式（顺序/随机）、显示拼音、自动遮挡
- 账号与同步：登录状态、手动同步、修改密码、退出登录
- 数据管理：导出备份、导入恢复（替换/合并）、清空数据

---

## 六、项目结构

```
chinese-poetry-h5/
├── public/
│   ├── favicon.ico
│   ├── apple-touch-icon.png      # iOS 添加到桌面图标
│   └── pwa-*.png                 # PWA 图标（192/512）
├── src/
│   ├── main.ts                   # 入口
│   ├── App.vue                   # 根组件
│   ├── router/
│   │   └── index.ts              # 路由配置 + 导航守卫
│   ├── stores/
│   │   ├── auth.ts               # 认证状态（token 管理）
│   │   ├── poem.ts               # 诗词数据
│   │   ├── learning.ts           # 学习进度
│   │   └── settings.ts           # 用户设置
│   ├── api/
│   │   ├── request.ts            # Axios 实例（拦截器、token 刷新）
│   │   ├── auth.ts               # 认证接口
│   │   ├── poems.ts              # 诗词接口
│   │   └── progress.ts           # 学习进度接口
│   ├── utils/
│   │   ├── review-engine.ts      # 艾宾浩斯复习算法
│   │   ├── pinyin.ts             # 拼音工具（pinyin-pro + 多音字修正）
│   │   └── backup.ts             # 数据备份/恢复
│   ├── composables/
│   │   └── useLearning.ts        # 学习流程组合式函数
│   ├── views/
│   │   ├── LoginView.vue         # 登录/注册
│   │   ├── HomeView.vue          # 首页
│   │   ├── LearnView.vue         # 学习
│   │   ├── ReviewView.vue        # 复习
│   │   ├── LibraryView.vue       # 诗词库
│   │   ├── PoemDetailView.vue    # 诗词详情
│   │   ├── QuizView.vue          # 测验
│   │   └── settings/
│   │       ├── SettingsView.vue
│   │       ├── LearningSettings.vue
│   │       ├── AccountSync.vue
│   │       └── DataManagement.vue
│   ├── components/
│   │   ├── PinyinText.vue        # 拼音标注组件
│   │   ├── PoemCard.vue          # 诗词卡片
│   │   ├── MasteryPicker.vue     # 掌握度选择器
│   │   └── StatCard.vue          # 统计卡片
│   └── styles/
│       └── variables.scss        # 全局样式变量
├── index.html
├── vite.config.ts
├── tsconfig.json
├── package.json
└── docs/
    └── migration-plan.md         # 本文件
```

---

## 七、数据模型

### 7.1 TypeScript 类型定义

```typescript
// 诗词
interface Poem {
  id: number
  title: string
  poet_name: string
  dynasty: string
  category: string
  grade: number
  content: string          // JSON 数组字符串
  translation: string | null
}

// 学习记录
interface LearningRecord {
  id: number
  poem_id: number
  poem_title: string
  poet_name: string
  mastery_level: MasteryLevel
  review_count: number
  next_review_date: string | null
  created_at: string
  updated_at: string
}

// 掌握度
type MasteryLevel = 'new' | 'learning' | 'reviewing' | 'mastered'

// 用户
interface User {
  id: number
  username: string
  role: 'user' | 'admin'
}

// 用户设置（前端本地存储）
interface UserSettings {
  dailyNewLimit: number       // 每日新学上限，默认 5
  learnMode: 'sequential' | 'random'
  showPinyin: boolean
  autoHideContent: boolean
}
```

### 7.2 数据存储策略

| 数据 | 存储位置 | 说明 |
|------|---------|------|
| Token | `localStorage` | access_token + refresh_token |
| 用户设置 | `localStorage` | JSON 序列化 |
| 学习记录 | **服务端为主** | API 获取，前端缓存 |
| 诗词数据 | **服务端** | API 实时分页获取 |
| 每日学习计数 | `localStorage` | 当日新学数量 + 日期 |

---

## 八、PWA 配置

```yaml
# vite-plugin-pwa 配置要点
manifest:
  name: 古诗词背诵
  short_name: 古诗词
  description: 古诗词背诵学习工具
  theme_color: '#1989fa'
  background_color: '#f7f8fa'
  icons:
    - src: pwa-192x192.png
      sizes: 192x192
    - src: pwa-512x512.png
      sizes: 512x512
  apple_touch_icon: apple-touch-icon.png

# 不需要 offline 支持，但仍注册 SW 以实现安装能力
# registerType: prompt（提示用户更新）
```

---

## 九、实施阶段

### Phase 1：项目搭建

- [ ] Vite + Vue 3 + TypeScript 项目初始化
- [ ] 安装依赖：vant、pinia、vue-router、axios、pinyin-pro、sass
- [ ] Vant 组件按需引入配置
- [ ] PWA 插件配置
- [ ] 路由骨架搭建
- [ ] 全局样式变量

### Phase 2：基础设施

- [ ] Axios 封装（baseURL、拦截器、token 自动刷新、错误处理）
- [ ] Pinia store：auth / settings
- [ ] 路由守卫（未登录跳转 /login）
- [ ] 登录/注册页面

### Phase 3：核心功能

- [ ] 诗词库页面（搜索、分类筛选、分页列表）
- [ ] 诗词详情页（拼音标注组件、翻译展开）
- [ ] 加入/移出学习计划
- [ ] 艾宾浩斯复习算法迁移
- [ ] 学习页面（学习流程、掌握度评定）
- [ ] 复习页面（待复习、已学习列表）

### Phase 4：辅助功能

- [ ] 首页仪表盘（统计数据、入口导航）
- [ ] 随机测验
- [ ] 学习设置页
- [ ] 账号与同步页
- [ ] 数据管理（导出/导入/清空）

### Phase 5：PWA 与收尾

- [ ] PWA 图标和 manifest 配置
- [ ] 添加到桌面引导提示
- [ ] 移动端适配调优
- [ ] 整体 UI 打磨
