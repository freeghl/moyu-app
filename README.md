# 🐟 摸鱼神器 (Moyu App)

> 集成多站点浏览器、开发工具、AI 工具和局域网游戏的桌面工具箱。摸鱼浏览器支持切换到 VS Code 风格的代码界面。

[![Electron](https://img.shields.io/badge/Electron-33.x-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Vue 3](https://img.shields.io/badge/Vue-3.5.x-4FC08D?logo=vuedotjs&logoColor=white)](https://vuejs.org/)
[![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.x-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](package.json)

---

## 安装与首次使用

1. 从 [GitHub Releases](https://github.com/freeghl/moyu-app/releases) 下载 Windows 安装包 `moyu-app-Setup-<版本号>.exe` 并安装。
2. 启动后按 `Ctrl + K` 打开命令面板，输入工具名或关键词。例如，搜索 `JSON` 可打开「JSON 格式化」。
3. 打开「摸鱼浏览器」，选择站点或添加自定义站点。按 `Alt + Q` 切换老板模式，悬停代码区左下角的 `⋯` 可预览站点。

「系统设置」支持关闭主窗口时收进托盘，以及启动时恢复上次会话。

安装版会在后台下载更新。保存手头的工作后，在「系统设置」的「客户端更新」中点击「收尾后安装并重启」。

## 内置工具

| 分类 | 工具 |
| --- | --- |
| 网络工具 | 摸鱼浏览器、站点 Cookie 同步 |
| 系统工具 | 工作统计、系统监控、垃圾清理、桌面悬浮视频 |
| AI 工具 | AI 模型配置、提示词库、灵感库 |
| 开发工具 | JSON 格式化、示例工具模板 |
| 图片工具 | 颜色转换 |
| 文件工具 | 文件名整理 |
| 加密工具 | 编码转换 |
| 游戏 | 霓虹对决（格斗）、脉冲竞技场（3D 射击），均支持单人训练和局域网双人对战 |

首次使用 AI 功能时，打开「AI 模型配置」添加模型并设为默认。各工具共享配置，支持 OpenAI 兼容接口、Anthropic Claude 和本地 Ollama。

## ⌨️ 默认快捷键

| Windows 快捷键 | 功能 | 生效范围 |
| --- | --- | --- |
| `Ctrl + K` | 搜索并打开工具 | 应用内 |
| `Ctrl + Shift + K` | 唤起主窗口并打开命令面板 | 全局 |
| `Alt + Q` | 切换老板模式 | 全局 |
| `Alt + H` | 隐藏或恢复主窗口 | 全局 |
| `Alt + I` | 打开置顶的灵感快记窗口 | 全局 |
| `Ctrl + Alt + V` | 在鼠标位置播放或隐藏悬浮视频 | 全局 |
| `Ctrl + ↑` / `Ctrl + ↓` | 切换上一条或下一条视频 | 悬浮视频播放时 |
| `Ctrl + Enter` | 钉住或取消钉住站点预览 | 老板模式 |
| `Esc` | 关闭站点预览 | 摸鱼浏览器 |

全局快捷键可在「系统设置」中修改或清空。macOS 上用 `Cmd + K` 打开命令面板。

## 本地开发
        
建议使用与 [Windows 构建流程](.github/workflows/release.yml) 一致的 Node.js 24 和 pnpm 11.21.0。在项目根目录执行以下命令。

```bash
pnpm install --frozen-lockfile --node-linker=hoisted
pnpm dev
```

| 命令 | 用途 |
| --- | --- |
| `pnpm type-check` | 检查 TypeScript 和 Vue 类型 |
| `pnpm build` | 编译到 `out/` |
| `pnpm preview` | 预览已编译的应用 |
| `npm run dist:win` | 编译并生成 Windows 安装包和更新文件，输出到 `dist/`，不上传 |
| `pnpm release --dry-run` | 预览发版并检查远端，不提交或推送 |

如需其他打包目标，先执行 `pnpm build`，再按需执行 `pnpm exec electron-builder --dir`（免安装目录）、`pnpm exec electron-builder --mac` 或 `pnpm exec electron-builder --linux`。

正式发版前请阅读[客户端在线更新指南](docs/UPDATE.md)。`pnpm release` 会修改版本号、创建提交和标签，并将 `develop` 上所有待推送的提交和本次标签推送到 `origin`。

## 📁 目录规范

项目遵循严格的进程隔离与高内聚目录规范：

```text
src/
├── main/              # Electron 主进程 (窗口管理、IPC通道、系统底层能力)
│   ├── ipc/           # IPC 接口统一注册
│   └── services/      # 核心系统服务 (窗口、配置等)
├── preload/           # Preload 预加载层 (上下文桥接 ContextBridge)
├── renderer/src/      # 前端渲染层 (Vue 3)
│   ├── assets/        # 静态资源与 Tailwind 全局样式
│   ├── components/    # 顶部栏、侧边栏、Tab栏、搜索面板等公共框架组件
│   ├── layouts/       # 基础应用布局
│   ├── registry/      # 工具动态自动注册与发现引擎
│   ├── stores/        # Pinia 状态管理 (导航、Tab、偏好等)
│   ├── utils/         # 公共函数（工具状态持久化等）
│   ├── views/         # 基础与主页视图
│   └── tools/         # 独立工具目录 (分类存放)
│       └── [category]/[tool-name]/
│           ├── manifest.ts # 工具元信息清单
│           └── index.vue   # 工具独立主页面
└── shared/            # 主进程与渲染进程共享类型定义
```

---

## 🛠️ 新增独立工具

参考[示例工具模板](src/renderer/src/tools/dev/demo-tool/)，在 `src/renderer/src/tools/<分类>/<工具名>/` 下创建页面入口 `index.vue` 和声明文件 `manifest.ts`。

[工具注册表](src/renderer/src/registry/index.ts) 自动扫描 `manifest.ts`。为新工具选用唯一的 `id`，并从[分类定义](src/shared/categories.ts)中选择 `category`。以下示例取自[JSON 格式化](src/renderer/src/tools/dev/json-formatter/manifest.ts)。

```typescript
import type { ToolManifest } from '@shared/types'

export const manifest: ToolManifest = {
  id: 'json-formatter',
  name: 'JSON 格式化',
  description: '格式化、压缩并校验 JSON，高亮定位语法错误',
  icon: '{}',
  category: 'dev',
  keywords: ['json', 'format', 'pretty', 'minify', '格式化', '压缩', '校验'],
  component: () => import('./index.vue')
}

export default manifest
```

### 保存工具状态

在 `index.vue` 的 `<script setup lang="ts">` 中调用 `useToolState`，传入与清单一致的工具 ID。脚本中通过 `.value` 读写状态，模板中可直接使用 `state.input`。

```typescript
import { useToolState } from '../../../utils/useToolState'

const state = useToolState('json-formatter', { input: '', indent: 2 })
```

### 调用 AI

渲染进程统一使用 `useAi()`。以下示例在用户触发 `generate()` 时检查配置，并逐段显示回复。

```typescript
import { ref } from 'vue'
import { useAi } from '../../../utils/useAi'

const output = ref('')
const { askStream, isConfigured, openConfig } = useAi()

async function generate() {
  if (!isConfigured.value) {
    openConfig()
    return
  }

  output.value = ''
  await askStream([{ role: 'user', content: '你好' }], (delta) => {
    output.value += delta
  })
}
```

文件读写、数据库和系统操作放在主进程，通过 IPC 调用。主进程调用 AI 时复用 [aiClientService](src/main/services/aiClientService.ts)，工具不得单独保存 API Key。

## 💾 本地数据

在「系统设置」的「数据与版本」中点击「打开数据目录」。下表路径相对于该目录。

| 路径 | 内容 |
| --- | --- |
| `preferences.json` | 设置、窗口位置、标签会话、收藏、最近使用和工具状态 |
| `sites.json` | 摸鱼浏览器站点列表 |
| `ai-config.json` | AI 模型配置和 API Key |
| `ideas.json` | 灵感库记录 |
| `time-coach/` | 工作统计数据 |
| `backgrounds/` | 自定义背景图片 |
| `wallpaper-config.json` | 壁纸配置 |

**请勿公开 `ai-config.json`。** [配置存储模块](src/main/services/aiConfigStore.ts) 优先使用 Electron `safeStorage` 加密 API Key。系统加密不可用时，仅使用可逆的 Base64 编码。

## 📄 开源许可

[package.json](package.json) 声明本项目采用 MIT 许可证。
