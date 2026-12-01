# 客户端在线更新

基于 `electron-updater` + `electron-builder` 的 `generic` 更新源，支持后台下载、完整性校验、退出时静默安装。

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

## 配置更新源

1. 修改 `package.json` 的 `build.publish[0].url` 为真实地址，例如 `https://cdn.example.com/devbox/win`。
2. 重新打包，`app-update.yml` 会被写入 `resources/` 目录随包分发。
3. 也可以用环境变量覆盖，便于把同一个包指向测试源：

```bash
DEVBOX_UPDATE_URL=https://cdn.example.com/devbox/win-staging
```

## 发版流程

```bash
# 1. 改版本号（不要手改，用 npm 语义化版本命令）
npm version patch --no-git-tag-version

# 2. 打包
npm run dist:win

# 3. 产物在 dist/ 下，把下面三个文件一起上传到更新源根目录
#    moyu-app Setup <version>.exe
#    moyu-app Setup <version>.exe.blockmap   ← 差分更新索引
#    latest.yml                              ← 清单，客户端靠它判断版本
```

`generic` 源只做静态文件托管，`electron-builder --publish always` 不会真的上传，需要自己传。

## 注意事项

- **版本号必须递增**：`latest.yml` 里的 version 小于等于当前版本时不会触发更新。
- **代码签名**：Windows 未签名的安装包会被 SmartScreen 拦截，且签名版本降级到未签名版本会被 `electron-updater` 拒绝。
- **差分更新**：`.blockmap` 必须和安装包一起上传，否则退化成整包下载。
- **原生模块**：`koffi` 这类原生依赖跨 ABI 变更时不要依赖差分包，直接发整包并提示用户。
- **开发模式**：`app.isPackaged === false` 时需要 `dev-app-update.yml`（仓库已提供模板）且设置 `DEVBOX_UPDATE_URL` 才会检查；否则状态停留在 `disabled`。
- 更新状态只在本次运行内有效，不落盘；重启后重新检查。
- 打包排除项写在 `build.files`，务必保留，否则旧构建产物会被打进 `app.asar`（曾导致安装包体积膨胀到 1.6 GB）。
