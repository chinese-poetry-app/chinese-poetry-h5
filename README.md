# 古诗词背诵 H5

古诗词背诵学习的 H5 Web 应用，集成 PWA，可添加到手机桌面像原生 App 一样使用。

由 iOS SwiftUI 版本（[chinese-poetry-ios](https://github.com/chinese-poetry-app/chinese-poetry-ios)）迁移而来，对接同一个 Rust 后端（[chinese-poetry-backend](https://github.com/chinese-poetry-app/chinese-poetry-backend)）。

## 功能

- 📚 **诗词库**：浏览 8 万+ 古诗词（部编版 1-6 年级 / 唐诗 / 宋词），支持搜索和多维度筛选
- 📖 **学习计划**：加入诗词到学习计划，每日新学上限可控
- 🔄 **艾宾浩斯智能复习**：基于遗忘曲线自动安排复习时间
- 🎯 **随机测验**：从已学诗词中随机抽题，自评掌握度
- 🔤 **拼音标注**：逐字拼音显示，多音字智能修正
- ☁️ **账号同步**：JWT 双 token 认证，学习进度云端同步
- 💾 **数据备份**：学习记录 JSON 导入导出
- 📱 **PWA**：添加到手机桌面，全屏体验

## 技术栈

| 层面 | 技术 |
|------|------|
| 框架 | Vue 3 + TypeScript |
| 构建 | Vite 6 |
| UI 库 | Vant 4（移动端组件库） |
| 状态管理 | Pinia |
| 路由 | Vue Router 4 |
| HTTP | Axios（含 token 自动刷新） |
| 拼音 | pinyin-pro |
| PWA | vite-plugin-pwa |

## 项目结构

```
src/
├── main.ts                   # 入口
├── App.vue                   # 根组件 + 底部 TabBar
├── types.ts                  # 全局类型定义
├── router/                   # 路由配置 + 守卫
├── stores/                   # Pinia store
│   ├── auth.ts               # 认证状态
│   ├── settings.ts           # 用户设置
│   └── learning.ts           # 学习进度
├── api/                      # API 封装
│   ├── request.ts            # Axios 实例 + token 自动刷新
│   ├── auth.ts               # 认证接口
│   ├── poems.ts              # 诗词接口
│   └── progress.ts           # 学习进度接口
├── utils/                    # 工具函数
│   ├── review-engine.ts      # 艾宾浩斯复习算法
│   └── pinyin.ts             # 拼音转换 + 多音字修正
├── components/               # 通用组件
│   ├── PinyinText.vue        # 拼音标注
│   └── MasteryPicker.vue     # 掌握度选择器
└── views/                    # 页面
    ├── LoginView.vue         # 登录/注册
    ├── HomeView.vue          # 首页仪表盘
    ├── LearnView.vue         # 学习新诗
    ├── ReviewView.vue        # 复习
    ├── LibraryView.vue       # 诗词库
    ├── PoemDetailView.vue    # 诗词详情
    ├── QuizView.vue          # 随机测验
    └── settings/             # 我的（设置子页）
        ├── SettingsView.vue
        ├── LearningSettings.vue
        ├── AccountSync.vue
        └── DataManagement.vue
```

## 核心算法

### 艾宾浩斯复习间隔

```
mastered:  [2, 4, 7, 15, 30] 天
reviewing: [1, 2, 4, 7, 15] 天
learning:  [1, 1, 2, 4, 7]  天
new:       [1, 1, 2, 4, 7]  天
```

下次复习日期 = 当前日期 + `intervals[min(reviewCount, intervals.length - 1)]`

复习间隔由前端计算后同步给后端，与 iOS 端逻辑完全一致。

## 快速开始

### 环境要求

- Node.js 20+
- npm / pnpm / yarn

### 安装运行

```bash
# 安装依赖
npm install

# 开发模式（默认 http://localhost:5173）
npm run dev

# 生产构建（输出到 dist/）
npm run build

# 预览生产构建
npm run preview
```

### 手机端调试

开发模式下，确保手机和电脑同 WiFi，访问 `http://<电脑局域网IP>:5173`。

## PWA 安装

部署到 HTTPS 后，用手机浏览器访问：

- **iOS Safari**：分享 → 添加到主屏幕
- **Android Chrome**：菜单 → 添加到主屏幕

安装后可像原生 App 一样从桌面启动，全屏体验，无浏览器地址栏。

## 后端

使用 Rust + Axum + MySQL 后端，默认地址：`https://poetry.xiuyuan.xin`

主要 API：

| 接口 | 说明 |
|------|------|
| `POST /api/v1/auth/{login,register,refresh,logout}` | 认证 |
| `GET /api/v1/poems` | 诗词列表（分页/筛选/搜索） |
| `GET /api/v1/poems/:id` | 诗词详情 |
| `GET /api/v1/progress` | 学习记录列表 |
| `GET /api/v1/progress/due` | 待复习记录 |
| `POST /api/v1/progress` | 同步学习记录 |
| `DELETE /api/v1/progress/:poem_id` | 删除记录 |

后端仓库：[chinese-poetry-backend](../chinese-poetry-backend)

## 与 iOS 版本的差异

| 功能 | iOS | H5 |
|------|-----|-----|
| 语音背诵检测 | ✅ SFSpeechRecognizer | ❌ 不实现 |
| 每日推送提醒 | ✅ UNUserNotificationCenter | ❌ 不实现 |
| 离线可用 | ✅ SwiftData 本地 | ❌ 纯在线 |
| 添加到桌面 | ✅ App Store | ✅ PWA |

迁移计划详见 [docs/migration-plan.md](./docs/migration-plan.md)。

## License

私有项目，仅供个人学习使用。
