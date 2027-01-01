# 客户端在线更新

基于 `electron-updater` + `electron-builder` 的 GitHub Releases 更新源，支持后台下载、完整性校验和用户确认后安装。

## 目录职责

| 文件 | 职责 |
| --- | --- |
| `src/shared/update.ts` | 更新状态与 IPC 类型，主进程 / 渲染层共用 |
| `src/main/services/updateService.ts` | 包装 `autoUpdater`：事件转状态、延迟安装、错误文案归一化 |
| `src/main/ipc/updateIpc.ts` | `update:get-state / check / download / install`，写入类操作走 `isTrustedSender` |
| `src/renderer/src/stores/updateStore.ts` | 渲染层状态镜像，安装前先 `prefs.flush()` 收尾 |
| `src/renderer/src/components/SettingsPanel.vue` | “客户端更新”卡片 |

## 状态机

```
idle → checking → available → downloading → downloaded → installing
                  ↘ up-to-date
        任意阶段 ─→ error
disabled：开发模式或未配置更新源，不参与更新
```

- 发现新版本后**自动下载**（`autoDownload = true`），但 `autoInstallOnAppQuit = false`
- 下载完成只进入 `downloaded`，必须由用户点“收尾后安装并重启”才退出并安装
- 安装前 `lifecycle.markQuitting()`，让 `closeToTray` 的关闭拦截放行
- 启动后 8s 自动检查一次，之后每 4 小时复查

## 发布 Windows 更新

正式客户端从 [freeghl/moyu-app 的 Releases](https://github.com/freeghl/moyu-app/releases) 获取更新。打包时由 `package.json` 中的 `build.publish` 生成 `resources/app-update.yml`。使用旧占位地址的客户端需要手动安装一次新版。请确保没有设置覆盖更新源的 `DEVBOX_UPDATE_URL`。

1. 在 `develop` 上提交要发布的改动，确保工作区干净，并同步远端。
2. 可选执行 `pnpm release --dry-run` 预览版本号、中文更新说明并检查远端，不提交或推送。
3. 执行 `pnpm release` 发布补丁版本（1.0.0 → 1.0.1）。新增功能用 `pnpm release minor`，大版本用 `pnpm release major`。脚本只提交 package.json 的版本变更，创建带注释的标签，将 develop 所有待推送提交和本次标签原子推送到 origin。
4. 在 [Windows release](https://github.com/freeghl/moyu-app/actions/workflows/release.yml) 查看结果。仅推送与版本号相符的正式版本标签才会发布。构建任务校验安装包和清单，发布任务用内置 GitHub Token 上传 `.exe`、`.exe.blockmap` 和 `latest.yml`。不要重复使用已发布的标签。

在 Actions 选择 Run workflow 或修改 develop 上的工作流文件会试打包，产物保留 7 天，不创建 Release。首次正式发布前没有可供客户端检查的版本。可先安装 1.0.0，再发布 1.0.1 验证自动下载和重启安装。

### 更新说明

正式发版时，Actions 从当前提交历史中选取低于本次版本的最高正式标签，汇总该标签之后的非合并提交标题。没有旧标签时读取全部历史。请在提交标题中写清用户能感知的变化，例如 `[feat] 支持自定义安装目录`、`[fix] 修复窗口位置丢失`。脚本按类型和关键词分组、去重，跳过版本号和 docs、test、style、ci 类型的提交。说明沿用标题原文，不自动翻译。

GitHub 发布页使用 Markdown，客户端从 `latest.yml` 的 `releaseNotes` 读取纯文本，在发现更新到安装前显示。执行 `node scripts/release-notes.mjs v1.0.2` 可预览指定本地标签的发布说明。预览和构建均需完整的 Git 历史及标签。

## 本地验证

使用 Node.js 24、pnpm 11.21.0，运行 `pnpm install --frozen-lockfile --node-linker=hoisted` 和 `npm run dist:win`。本地构建只生成 dist 产物，不上传。测试静态更新源时，可将环境变量 `DEVBOX_UPDATE_URL` 设为包含 latest.yml 的 HTTPS 目录。

## 注意事项

- **版本号必须递增**：`latest.yml` 里的 version 小于等于当前版本时不会触发更新。
- **代码签名**：Windows 未签名的安装包会被 SmartScreen 拦截，且签名版本降级到未签名版本会被 `electron-updater` 拒绝。
- **差分更新与下载速度**：客户端已显式设置 `autoUpdater.disableDifferentialDownload = true`，强制走单流整包下载，避免在 GitHub Releases（禁用 multipart range）上退化为上百次串行小分片 Range 请求导致下载极慢或返工重下；发版仍保留上传 `.blockmap` 以兼容旧版本客户端。设置页更新卡片同时提供“浏览器下载”兜底按钮，可直接用系统浏览器打开最新版安装包直链或 Releases 页面。
- **原生模块**：`koffi` 这类原生依赖跨 ABI 变更时不要依赖差分包，直接发整包并提示用户。
- **开发模式**：`app.isPackaged === false` 时需要 `dev-app-update.yml`（仓库已提供模板）且设置 `DEVBOX_UPDATE_URL` 才会检查；否则状态停留在 `disabled`。
- 更新状态只在本次运行内有效，不落盘；重启后重新检查。
- 打包排除项写在 `build.files`，务必保留，否则旧构建产物会被打进 `app.asar`（曾导致安装包体积膨胀到 1.6 GB）。
