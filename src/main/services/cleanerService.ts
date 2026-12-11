import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { BrowserWindow, dialog, shell } from 'electron'
import type {
  CleanerCategory,
  CleanerCleanItemResult,
  CleanerCleanRequest,
  CleanerCleanResult,
  CleanerItem,
  CleanerSafety,
  CleanerScanOptions,
  CleanerScanProgress,
  CleanerScanResult
} from '../../shared/cleaner'

interface BuiltinRule {
  id: string
  name: string
  category: CleanerCategory
  safety: CleanerSafety
  description: string
  cleanTarget: 'contents' | 'remove'
  /** 返回待扫描的绝对路径列表 */
  resolvePaths: () => string[]
  /** 可选：仅匹配目录中的特定文件名（如 *.partial） */
  fileFilter?: (fileName: string) => boolean
}

const AI_MODEL_EXTENSIONS = new Set([
  '.safetensors',
  '.ckpt',
  '.gguf',
  '.onnx',
  '.pt',
  '.pth',
  '.bin',
  '.h5',
  '.mlmodel'
])

const TEMP_DOWNLOAD_EXTENSIONS = new Set(['.tmp', '.part', '.partial', '.crdownload'])

function uniqueResolvedPaths(rawPaths: Array<string | undefined | null>): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const raw of rawPaths) {
    if (!raw) continue
    const resolved = path.resolve(raw)
    const key = process.platform === 'win32' ? resolved.toLowerCase() : resolved
    if (seen.has(key)) continue
    seen.add(key)
    result.push(resolved)
  }
  return result
}

function getProtectedRoots(): Set<string> {
  const home = os.homedir()
  const localAppData = process.env.LOCALAPPDATA
  const appData = process.env.APPDATA
  const winDir = process.env.WINDIR || 'C:\\Windows'
  const roots = [
    '/',
    'C:\\',
    'D:\\',
    'E:\\',
    home,
    localAppData,
    appData,
    winDir,
    path.join(home, 'Desktop'),
    path.join(home, 'Documents'),
    path.join(home, 'Downloads')
  ]
  return new Set(
    uniqueResolvedPaths(roots).map((p) => (process.platform === 'win32' ? p.toLowerCase() : p))
  )
}

function isProtectedPath(targetPath: string): boolean {
  const resolved = path.resolve(targetPath)
  const key = process.platform === 'win32' ? resolved.toLowerCase() : resolved
  if (path.dirname(resolved) === resolved) return true
  return getProtectedRoots().has(key)
}

function buildBuiltinRules(): BuiltinRule[] {
  const home = os.homedir()
  const tmpDir = os.tmpdir()
  const localAppData = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local')
  const appData = process.env.APPDATA || path.join(home, 'AppData', 'Roaming')
  const winDir = process.env.WINDIR || 'C:\\Windows'

  return [
    // ==================== AI 时代专项垃圾 ====================
    {
      id: 'hf-locks-temp',
      name: 'HuggingFace 下载锁与临时碎片',
      category: 'ai-models',
      safety: 'safe',
      description: 'HuggingFace 拉取模型时残留的 .locks 锁文件与未完成下载碎片，可放心清理。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([path.join(home, '.cache', 'huggingface', 'hub', '.locks')])
    },
    {
      id: 'ollama-partial',
      name: 'Ollama 未完成模型下载碎片',
      category: 'ai-models',
      safety: 'safe',
      description: 'Ollama 拉取模型中断后留下的 .partial 临时分片文件，清理不影响已安装模型。',
      cleanTarget: 'remove',
      resolvePaths: () => uniqueResolvedPaths([path.join(home, '.ollama', 'models', 'blobs')]),
      fileFilter: (name) => name.includes('partial') || name.endsWith('.tmp')
    },
    {
      id: 'lmstudio-cache',
      name: 'LM Studio 缓存与日志',
      category: 'ai-models',
      safety: 'safe',
      description: 'LM Studio 运行产生的本地缓存与历史日志文件，不影响已下载模型权重。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(home, '.cache', 'lm-studio'),
          path.join(home, '.lmstudio', 'logs')
        ])
    },
    {
      id: 'pip-uv-cache',
      name: 'Python pip / uv 依赖包缓存',
      category: 'ai-models',
      safety: 'safe',
      description: '部署 AI 项目时 pip/uv 缓存的 PyTorch、CUDA 等超大 .whl 安装包，清理后可按需重下。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(home, '.cache', 'pip'),
          path.join(localAppData, 'pip', 'Cache'),
          path.join(localAppData, 'uv', 'cache')
        ])
    },
    {
      id: 'hf-hub-cache',
      name: 'HuggingFace 本地模型仓库',
      category: 'ai-models',
      safety: 'caution',
      description: '存放 Transformers / Diffusers 等下载的模型权重，体积通常很大，删除后需重新下载。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(home, '.cache', 'huggingface', 'hub'),
          path.join(home, '.cache', 'huggingface', 'xet'),
          path.join(localAppData, 'huggingface')
        ])
    },
    {
      id: 'torch-ai-hub-cache',
      name: 'PyTorch / Whisper / ModelScope 缓存',
      category: 'ai-models',
      safety: 'caution',
      description: 'PyTorch、Whisper、CLIP、Ultralytics、ModelScope 等框架下载的预训练模型缓存。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(home, '.cache', 'torch'),
          path.join(home, '.cache', 'whisper'),
          path.join(home, '.cache', 'clip'),
          path.join(home, '.cache', 'ultralytics'),
          path.join(home, '.cache', 'modelscope'),
          path.join(localAppData, 'torch')
        ])
    },
    {
      id: 'ollama-models',
      name: 'Ollama 本地大模型权重库',
      category: 'ai-models',
      safety: 'caution',
      description: 'Ollama 已拉取的全部本地模型数据，仅在确认不再使用本地模型时清理。',
      cleanTarget: 'contents',
      resolvePaths: () => uniqueResolvedPaths([path.join(home, '.ollama', 'models')])
    },
    {
      id: 'conda-pkgs-cache',
      name: 'Conda 软件包解压缓存',
      category: 'ai-models',
      safety: 'caution',
      description: 'Anaconda / Miniconda 环境构建留下的 pkgs 压缩包与硬链接缓存。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(home, '.conda', 'pkgs'),
          path.join(localAppData, 'conda', 'conda', 'pkgs')
        ])
    },

    // ==================== AI 编程助手与 IDE 缓存 ====================
    {
      id: 'cursor-cache',
      name: 'Cursor 编辑器缓存与日志',
      category: 'ai-coding',
      safety: 'safe',
      description: 'Cursor 产生的网页缓存、Code Cache、GPU 缓存与运行日志，不影响配置与对话记录。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(appData, 'Cursor', 'Cache'),
          path.join(appData, 'Cursor', 'CachedData'),
          path.join(appData, 'Cursor', 'Code Cache'),
          path.join(appData, 'Cursor', 'GPUCache'),
          path.join(appData, 'Cursor', 'logs'),
          path.join(appData, 'Cursor', 'Crashpad')
        ])
    },
    {
      id: 'windsurf-cache',
      name: 'Windsurf 编辑器缓存与日志',
      category: 'ai-coding',
      safety: 'safe',
      description: 'Windsurf 产生的渲染缓存、GPU 缓存与日志文件。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(appData, 'Windsurf', 'Cache'),
          path.join(appData, 'Windsurf', 'CachedData'),
          path.join(appData, 'Windsurf', 'Code Cache'),
          path.join(appData, 'Windsurf', 'GPUCache'),
          path.join(appData, 'Windsurf', 'logs')
        ])
    },
    {
      id: 'trae-cache',
      name: 'Trae 编辑器缓存与日志',
      category: 'ai-coding',
      safety: 'safe',
      description: 'Trae 产生的缓存、CachedData 与运行日志。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(appData, 'Trae', 'Cache'),
          path.join(appData, 'Trae', 'CachedData'),
          path.join(appData, 'Trae', 'Code Cache'),
          path.join(appData, 'Trae', 'logs')
        ])
    },
    {
      id: 'vscode-cache',
      name: 'VS Code / Copilot 缓存与日志',
      category: 'ai-coding',
      safety: 'safe',
      description: 'VS Code 及其 AI 插件产生的缓存、日志与崩溃转储，不影响扩展与设置。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(appData, 'Code', 'Cache'),
          path.join(appData, 'Code', 'CachedData'),
          path.join(appData, 'Code', 'Code Cache'),
          path.join(appData, 'Code', 'GPUCache'),
          path.join(appData, 'Code', 'logs'),
          path.join(appData, 'Code', 'Crashpad')
        ])
    },
    {
      id: 'claude-cache',
      name: 'Claude 客户端与调试日志',
      category: 'ai-coding',
      safety: 'safe',
      description: 'Claude Desktop 缓存及 Claude Code 的 debug 调试日志。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(appData, 'Claude', 'Cache'),
          path.join(appData, 'Claude', 'Code Cache'),
          path.join(appData, 'Claude', 'GPUCache'),
          path.join(appData, 'Claude', 'logs'),
          path.join(home, '.claude', 'debug')
        ])
    },

    // ==================== AI 绘图与 GPU 编译缓存 ====================
    {
      id: 'nvidia-gpu-cache',
      name: 'NVIDIA / Direct3D 着色器与 CUDA 缓存',
      category: 'ai-media',
      safety: 'safe',
      description: '显卡驱动与 AI 推理编译产生的着色器/ComputeCache 缓存，清理后按需自动重建。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(localAppData, 'NVIDIA', 'DXCache'),
          path.join(localAppData, 'NVIDIA', 'GLCache'),
          path.join(appData, 'NVIDIA', 'ComputeCache'),
          path.join(localAppData, 'D3DSCache')
        ])
    },
    {
      id: 'triton-cache',
      name: 'Triton / Inductor 内核编译缓存',
      category: 'ai-media',
      safety: 'safe',
      description: 'PyTorch 2.x / Triton 编译算子时生成的本地内核缓存。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(home, '.triton', 'cache'),
          path.join(home, '.cache', 'triton')
        ])
    },

    // ==================== 系统临时文件 ====================
    {
      id: 'user-temp',
      name: '用户临时文件夹 (Temp)',
      category: 'system-temp',
      safety: 'safe',
      description: '各类安装程序、压缩软件与脚本留下的临时文件（占用中的文件会自动跳过）。',
      cleanTarget: 'contents',
      resolvePaths: () => uniqueResolvedPaths([tmpDir, path.join(localAppData, 'Temp')])
    },
    {
      id: 'windows-temp',
      name: 'Windows 系统临时文件',
      category: 'system-temp',
      safety: 'safe',
      description: 'Windows 系统运行过程中产生的临时目录内容。',
      cleanTarget: 'contents',
      resolvePaths: () => uniqueResolvedPaths([path.join(winDir, 'Temp')])
    },
    {
      id: 'crash-dumps',
      name: '系统崩溃转储与错误报告',
      category: 'system-temp',
      safety: 'safe',
      description: '程序崩溃生成的 .dmp 转储文件与 Windows WER 错误报告归档。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(localAppData, 'CrashDumps'),
          path.join(localAppData, 'Microsoft', 'Windows', 'WER', 'ReportArchive'),
          path.join(localAppData, 'Microsoft', 'Windows', 'WER', 'ReportQueue')
        ])
    },

    // ==================== 浏览器与应用缓存 ====================
    {
      id: 'edge-cache',
      name: 'Microsoft Edge 浏览器缓存',
      category: 'browser-app',
      safety: 'safe',
      description: 'Edge 网页图片、脚本与 GPU 缓存，不会删除书签、密码或登录状态。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(localAppData, 'Microsoft', 'Edge', 'User Data', 'Default', 'Cache'),
          path.join(localAppData, 'Microsoft', 'Edge', 'User Data', 'Default', 'Code Cache'),
          path.join(localAppData, 'Microsoft', 'Edge', 'User Data', 'Default', 'GPUCache')
        ])
    },
    {
      id: 'chrome-cache',
      name: 'Google Chrome 浏览器缓存',
      category: 'browser-app',
      safety: 'safe',
      description: 'Chrome 网页缓存与 Code Cache，不会删除书签、密码或 Cookie。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(localAppData, 'Google', 'Chrome', 'User Data', 'Default', 'Cache'),
          path.join(localAppData, 'Google', 'Chrome', 'User Data', 'Default', 'Code Cache'),
          path.join(localAppData, 'Google', 'Chrome', 'User Data', 'Default', 'GPUCache')
        ])
    },
    {
      id: 'desktop-apps-cache',
      name: '常见桌面应用缓存 (Discord / Notion / Figma 等)',
      category: 'browser-app',
      safety: 'safe',
      description: 'Electron 桌面客户端的网页静态缓存与日志。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(appData, 'discord', 'Cache'),
          path.join(appData, 'discord', 'Code Cache'),
          path.join(appData, 'discord', 'GPUCache'),
          path.join(appData, 'Notion', 'Cache'),
          path.join(appData, 'Notion', 'Code Cache'),
          path.join(appData, 'Figma', 'Cache'),
          path.join(appData, 'Figma', 'Code Cache')
        ])
    },

    // ==================== 开发工具包缓存 ====================
    {
      id: 'js-pkg-cache',
      name: 'npm / Yarn / Bun 包缓存',
      category: 'dev-cache',
      safety: 'safe',
      description: '前端包管理器下载的压缩包缓存，清理后不影响现有项目运行。',
      cleanTarget: 'contents',
      resolvePaths: () =>
        uniqueResolvedPaths([
          path.join(localAppData, 'npm-cache'),
          path.join(home, '.npm', '_cacache'),
          path.join(localAppData, 'Yarn', 'Cache'),
          path.join(home, '.bun', 'install', 'cache')
        ])
    },
    {
      id: 'nuget-cache',
      name: 'NuGet HTTP 缓存',
      category: 'dev-cache',
      safety: 'safe',
      description: '.NET NuGet 包请求缓存。',
      cleanTarget: 'contents',
      resolvePaths: () => uniqueResolvedPaths([path.join(localAppData, 'NuGet', 'v3-cache')])
    },
    {
      id: 'pnpm-store',
      name: 'pnpm 全局存储 (Store)',
      category: 'dev-cache',
      safety: 'caution',
      description: 'pnpm 全局内容寻址仓库，清理后新装依赖需重新下载，请谨慎操作。',
      cleanTarget: 'contents',
      resolvePaths: () => uniqueResolvedPaths([path.join(localAppData, 'pnpm', 'store')])
    },
    {
      id: 'playwright-cache',
      name: 'Playwright 浏览器内核缓存',
      category: 'dev-cache',
      safety: 'caution',
      description: '自动化测试/爬虫下载的 Chromium/Firefox/WebKit 二进制文件，体积较大。',
      cleanTarget: 'contents',
      resolvePaths: () => uniqueResolvedPaths([path.join(localAppData, 'ms-playwright')])
    },
    {
      id: 'gradle-cache',
      name: 'Gradle 构建缓存',
      category: 'dev-cache',
      safety: 'caution',
      description: 'Java/Android 构建工具下载的依赖与编译缓存，清理后首次构建需重新拉取。',
      cleanTarget: 'contents',
      resolvePaths: () => uniqueResolvedPaths([path.join(home, '.gradle', 'caches')])
    }
  ]
}

interface StatSummary {
  sizeBytes: number
  fileCount: number
  lastModifiedAt: number
}

class CleanerService {
  private aborted = false

  private emitProgress(progress: CleanerScanProgress): void {
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) {
        win.webContents.send('cleaner:progress', progress)
      }
    }
  }

  abortScan(): void {
    this.aborted = true
  }

  private async statDir(
    dirPath: string,
    fileFilter?: (fileName: string) => boolean
  ): Promise<StatSummary> {
    let sizeBytes = 0
    let fileCount = 0
    let lastModifiedAt = 0

    const stack: string[] = [dirPath]
    while (stack.length > 0) {
      if (this.aborted) break
      const current = stack.pop()!

      let entries
      try {
        entries = await fs.readdir(current, { withFileTypes: true })
      } catch {
        continue
      }

      for (const entry of entries) {
        if (this.aborted) break
        // 跳过符号链接，防止循环或越界扫描
        if (entry.isSymbolicLink()) continue

        const fullPath = path.join(current, entry.name)
        if (entry.isDirectory()) {
          // 若指定了 fileFilter，仅扫描当前目录直接子文件，避免深层遍历大目录
          if (!fileFilter) {
            stack.push(fullPath)
          }
        } else if (entry.isFile()) {
          if (fileFilter && !fileFilter(entry.name)) continue
          try {
            const st = await fs.stat(fullPath)
            sizeBytes += st.size
            fileCount += 1
            if (st.mtimeMs > lastModifiedAt) lastModifiedAt = st.mtimeMs
          } catch {
            // 忽略无权限或瞬时消失的文件
          }
        }
      }
    }

    return { sizeBytes, fileCount, lastModifiedAt }
  }

  private async collectFilteredFiles(
    dirPath: string,
    fileFilter: (fileName: string) => boolean
  ): Promise<string[]> {
    const matched: string[] = []
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true })
      for (const entry of entries) {
        if (entry.isFile() && fileFilter(entry.name)) {
          matched.push(path.join(dirPath, entry.name))
        }
      }
    } catch {
      // ignore
    }
    return matched
  }

  private async scanCustomDir(
    rootDir: string,
    largeFileThresholdBytes: number,
    onFound: (item: CleanerItem) => void
  ): Promise<void> {
    const pythonCacheNames = new Set(['__pycache__', '.pytest_cache', '.mypy_cache', '.ruff_cache'])
    const venvNames = new Set(['.venv', 'venv'])
    const stack: Array<{ dir: string; depth: number }> = [{ dir: rootDir, depth: 0 }]

    while (stack.length > 0) {
      if (this.aborted) break
      const { dir, depth } = stack.pop()!
      if (depth > 8) continue

      let entries
      try {
        entries = await fs.readdir(dir, { withFileTypes: true })
      } catch {
        continue
      }

      for (const entry of entries) {
        if (this.aborted) break
        if (entry.isSymbolicLink()) continue

        const fullPath = path.join(dir, entry.name)

        if (entry.isDirectory()) {
          if (entry.name === '.git') continue

          if (pythonCacheNames.has(entry.name)) {
            const stat = await this.statDir(fullPath)
            if (stat.sizeBytes > 0) {
              onFound({
                id: `custom:${fullPath}`,
                name: `${entry.name} (${path.basename(dir)})`,
                category: 'custom-scan',
                safety: 'safe',
                description: `Python 运行/测试缓存目录：${fullPath}`,
                paths: [fullPath],
                sizeBytes: stat.sizeBytes,
                fileCount: stat.fileCount,
                defaultSelected: true,
                cleanTarget: 'remove',
                lastModifiedAt: stat.lastModifiedAt,
                tag: 'Python 缓存'
              })
            }
            continue
          }

          if (venvNames.has(entry.name)) {
            const stat = await this.statDir(fullPath)
            if (stat.sizeBytes > 0) {
              onFound({
                id: `custom:${fullPath}`,
                name: `${entry.name} (${path.basename(dir)})`,
                category: 'custom-scan',
                safety: 'caution',
                description: `Python 虚拟环境目录，若项目已废弃可清理释放空间：${fullPath}`,
                paths: [fullPath],
                sizeBytes: stat.sizeBytes,
                fileCount: stat.fileCount,
                defaultSelected: false,
                cleanTarget: 'remove',
                lastModifiedAt: stat.lastModifiedAt,
                tag: 'Python 虚拟环境'
              })
            }
            continue
          }

          if (entry.name === 'node_modules') {
            const stat = await this.statDir(fullPath)
            if (stat.sizeBytes > 0) {
              onFound({
                id: `custom:${fullPath}`,
                name: `node_modules (${path.basename(dir)})`,
                category: 'custom-scan',
                safety: 'caution',
                description: `前端依赖目录，长期不用的项目可清理后按需 npm/pnpm install：${fullPath}`,
                paths: [fullPath],
                sizeBytes: stat.sizeBytes,
                fileCount: stat.fileCount,
                defaultSelected: false,
                cleanTarget: 'remove',
                lastModifiedAt: stat.lastModifiedAt,
                tag: '前端依赖'
              })
            }
            continue
          }

          stack.push({ dir: fullPath, depth: depth + 1 })
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase()
          const isModelExt = AI_MODEL_EXTENSIONS.has(ext)
          const isTempExt = TEMP_DOWNLOAD_EXTENSIONS.has(ext)
          if (!isModelExt && !isTempExt) continue

          try {
            const st = await fs.stat(fullPath)
            if (isTempExt && st.size >= 1024 * 1024) {
              onFound({
                id: `custom:${fullPath}`,
                name: entry.name,
                category: 'custom-scan',
                safety: 'safe',
                description: `未完成的下载或临时文件：${fullPath}`,
                paths: [fullPath],
                sizeBytes: st.size,
                fileCount: 1,
                defaultSelected: true,
                cleanTarget: 'remove',
                lastModifiedAt: st.mtimeMs,
                tag: '临时/下载碎片'
              })
            } else if (isModelExt && st.size >= largeFileThresholdBytes) {
              onFound({
                id: `custom:${fullPath}`,
                name: entry.name,
                category: 'custom-scan',
                safety: 'caution',
                description: `大体积 AI 模型/权重文件 (${ext})：${fullPath}`,
                paths: [fullPath],
                sizeBytes: st.size,
                fileCount: 1,
                defaultSelected: false,
                cleanTarget: 'remove',
                lastModifiedAt: st.mtimeMs,
                tag: 'AI 模型文件'
              })
            }
          } catch {
            // ignore
          }
        }
      }
    }
  }

  async scan(options: CleanerScanOptions = {}): Promise<CleanerScanResult> {
    const startedAt = Date.now()
    this.aborted = false

    const allRules = buildBuiltinRules()
    const categoryFilter = options.categories?.length ? new Set(options.categories) : null
    const rules = categoryFilter
      ? allRules.filter((r) => categoryFilter.has(r.category))
      : allRules

    const customDirs = uniqueResolvedPaths(options.customDirs ?? [])
    const totalSteps = rules.length + customDirs.length
    const items: CleanerItem[] = []
    let foundBytes = 0

    for (let i = 0; i < rules.length; i++) {
      if (this.aborted) break
      const rule = rules[i]
      this.emitProgress({
        phase: 'builtin',
        currentLabel: rule.name,
        scannedRules: i,
        totalRules: totalSteps,
        foundBytes,
        foundItems: items.length
      })

      const candidates = rule.resolvePaths()
      const validPaths: string[] = []
      let ruleSize = 0
      let ruleFiles = 0
      let lastModifiedAt = 0

      for (const candidate of candidates) {
        if (this.aborted) break
        if (isProtectedPath(candidate)) continue

        try {
          const st = await fs.stat(candidate)
          if (!st.isDirectory()) continue
        } catch {
          continue
        }

        if (rule.fileFilter) {
          const matchedFiles = await this.collectFilteredFiles(candidate, rule.fileFilter)
          if (matchedFiles.length === 0) continue
          const stat = await this.statDir(candidate, rule.fileFilter)
          if (stat.sizeBytes <= 0 && stat.fileCount <= 0) continue
          validPaths.push(...matchedFiles)
          ruleSize += stat.sizeBytes
          ruleFiles += stat.fileCount
          if (stat.lastModifiedAt > lastModifiedAt) lastModifiedAt = stat.lastModifiedAt
        } else {
          const stat = await this.statDir(candidate)
          if (stat.sizeBytes <= 0 && stat.fileCount <= 0) continue
          validPaths.push(candidate)
          ruleSize += stat.sizeBytes
          ruleFiles += stat.fileCount
          if (stat.lastModifiedAt > lastModifiedAt) lastModifiedAt = stat.lastModifiedAt
        }
      }

      if (validPaths.length > 0 && (ruleSize > 0 || ruleFiles > 0)) {
        foundBytes += ruleSize
        items.push({
          id: rule.id,
          name: rule.name,
          category: rule.category,
          safety: rule.safety,
          description: rule.description,
          paths: validPaths,
          sizeBytes: ruleSize,
          fileCount: ruleFiles,
          defaultSelected: rule.safety === 'safe',
          cleanTarget: rule.cleanTarget,
          lastModifiedAt: lastModifiedAt || undefined
        })
      }
    }

    const thresholdBytes = Math.max(10, options.largeFileThresholdMb ?? 50) * 1024 * 1024
    for (let i = 0; i < customDirs.length; i++) {
      if (this.aborted) break
      const customDir = customDirs[i]
      this.emitProgress({
        phase: 'custom',
        currentLabel: `深度扫描：${customDir}`,
        scannedRules: rules.length + i,
        totalRules: totalSteps,
        foundBytes,
        foundItems: items.length
      })

      await this.scanCustomDir(customDir, thresholdBytes, (item) => {
        foundBytes += item.sizeBytes
        items.push(item)
      })
    }

    this.emitProgress({
      phase: 'done',
      currentLabel: this.aborted ? '扫描已取消' : '扫描完成',
      scannedRules: totalSteps,
      totalRules: totalSteps,
      foundBytes,
      foundItems: items.length
    })

    // 按占用空间从大到小排序
    items.sort((a, b) => b.sizeBytes - a.sizeBytes)

    return {
      items,
      totalBytes: items.reduce((sum, item) => sum + item.sizeBytes, 0),
      totalFiles: items.reduce((sum, item) => sum + item.fileCount, 0),
      durationMs: Date.now() - startedAt,
      aborted: this.aborted,
      scannedAt: new Date().toISOString()
    }
  }

  private async removeSingleTarget(
    targetPath: string,
    mode: 'trash' | 'permanent'
  ): Promise<{ freedBytes: number; deletedCount: number; skippedCount: number; error?: string }> {
    if (isProtectedPath(targetPath)) {
      return {
        freedBytes: 0,
        deletedCount: 0,
        skippedCount: 1,
        error: `受保护路径已跳过：${targetPath}`
      }
    }

    let st
    try {
      st = await fs.lstat(targetPath)
    } catch {
      return { freedBytes: 0, deletedCount: 0, skippedCount: 0 }
    }

    if (st.isSymbolicLink()) {
      return { freedBytes: 0, deletedCount: 0, skippedCount: 1 }
    }

    if (st.isFile()) {
      try {
        if (mode === 'trash') {
          await shell.trashItem(targetPath)
        } else {
          await fs.rm(targetPath, { force: true })
        }
        return { freedBytes: st.size, deletedCount: 1, skippedCount: 0 }
      } catch (err) {
        return {
          freedBytes: 0,
          deletedCount: 0,
          skippedCount: 1,
          error: `${path.basename(targetPath)}: ${err instanceof Error ? err.message : String(err)}`
        }
      }
    }

    if (st.isDirectory()) {
      const before = await this.statDir(targetPath)
      try {
        if (mode === 'trash') {
          await shell.trashItem(targetPath)
        } else {
          await fs.rm(targetPath, { recursive: true, force: true })
        }
        return { freedBytes: before.sizeBytes, deletedCount: Math.max(1, before.fileCount), skippedCount: 0 }
      } catch {
        // 目录整体删除遇到占用文件时，降级逐项清理，尽量释放可清理部分
        let freedBytes = 0
        let deletedCount = 0
        let skippedCount = 0
        let firstError: string | undefined

        try {
          const entries = await fs.readdir(targetPath, { withFileTypes: true })
          for (const entry of entries) {
            const childRes = await this.removeSingleTarget(path.join(targetPath, entry.name), mode)
            freedBytes += childRes.freedBytes
            deletedCount += childRes.deletedCount
            skippedCount += childRes.skippedCount
            if (!firstError && childRes.error) firstError = childRes.error
          }
        } catch (err) {
          return {
            freedBytes: 0,
            deletedCount: 0,
            skippedCount: Math.max(1, before.fileCount),
            error: err instanceof Error ? err.message : String(err)
          }
        }
        return { freedBytes, deletedCount, skippedCount, error: firstError }
      }
    }

    return { freedBytes: 0, deletedCount: 0, skippedCount: 0 }
  }

  async clean(request: CleanerCleanRequest): Promise<CleanerCleanResult> {
    const startedAt = Date.now()
    const results: CleanerCleanItemResult[] = []
    let totalFreedBytes = 0
    let totalDeletedCount = 0
    let totalSkippedCount = 0

    for (const item of request.items) {
      let itemFreed = 0
      let itemDeleted = 0
      let itemSkipped = 0
      const errors: string[] = []

      for (const targetPath of item.paths) {
        if (isProtectedPath(targetPath)) {
          itemSkipped += 1
          errors.push(`受保护路径已跳过：${targetPath}`)
          continue
        }

        if (item.cleanTarget === 'contents') {
          let entries
          try {
            entries = await fs.readdir(targetPath, { withFileTypes: true })
          } catch {
            continue
          }
          for (const entry of entries) {
            const childPath = path.join(targetPath, entry.name)
            const res = await this.removeSingleTarget(childPath, request.mode)
            itemFreed += res.freedBytes
            itemDeleted += res.deletedCount
            itemSkipped += res.skippedCount
            if (res.error && errors.length < 5) errors.push(res.error)
          }
        } else {
          const res = await this.removeSingleTarget(targetPath, request.mode)
          itemFreed += res.freedBytes
          itemDeleted += res.deletedCount
          itemSkipped += res.skippedCount
          if (res.error && errors.length < 5) errors.push(res.error)
        }
      }

      totalFreedBytes += itemFreed
      totalDeletedCount += itemDeleted
      totalSkippedCount += itemSkipped
      results.push({
        id: item.id,
        name: item.name,
        freedBytes: itemFreed,
        deletedCount: itemDeleted,
        skippedCount: itemSkipped,
        errors
      })
    }

    return {
      freedBytes: totalFreedBytes,
      deletedCount: totalDeletedCount,
      skippedCount: totalSkippedCount,
      mode: request.mode,
      durationMs: Date.now() - startedAt,
      results
    }
  }

  async selectDir(): Promise<string | null> {
    const focused = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
    const result = await dialog.showOpenDialog(focused, {
      title: '选择要深度扫描 AI 与开发冗余文件的目录',
      properties: ['openDirectory']
    })
    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
  }

  async openPath(targetPath: string): Promise<void> {
    const resolved = path.resolve(targetPath)
    try {
      const st = await fs.stat(resolved)
      if (st.isDirectory()) {
        await shell.openPath(resolved)
      } else {
        shell.showItemInFolder(resolved)
      }
    } catch {
      shell.showItemInFolder(resolved)
    }
  }
}

export const cleanerService = new CleanerService()
