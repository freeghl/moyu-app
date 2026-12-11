<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type {
  CleanerCategory,
  CleanerCleanMode,
  CleanerCleanResult,
  CleanerItem,
  CleanerScanProgress,
  CleanerScanResult
} from '@shared/cleaner'
import { useAi } from '../../../utils/useAi'

interface CategoryMeta {
  id: CleanerCategory | 'all'
  label: string
}

const CATEGORY_TABS: CategoryMeta[] = [
  { id: 'all', label: '全部' },
  { id: 'ai-models', label: 'AI 模型与推理' },
  { id: 'ai-coding', label: 'AI 编程助手' },
  { id: 'ai-media', label: 'GPU / 绘图缓存' },
  { id: 'system-temp', label: '系统临时文件' },
  { id: 'browser-app', label: '浏览器与应用' },
  { id: 'dev-cache', label: '开发包缓存' },
  { id: 'custom-scan', label: '自定义深度扫描' }
]

const CATEGORY_LABELS: Record<CleanerCategory, string> = {
  'ai-models': 'AI 模型与推理',
  'ai-coding': 'AI 编程助手',
  'ai-media': 'GPU / 绘图缓存',
  'system-temp': '系统临时文件',
  'browser-app': '浏览器与应用',
  'dev-cache': '开发包缓存',
  'custom-scan': '自定义扫描'
}

const AI_CATEGORIES = new Set<CleanerCategory>(['ai-models', 'ai-coding', 'ai-media'])

const { ask, isConfigured: aiConfigured, openConfig: openAiConfig } = useAi()

const scanning = ref(false)
const cleaning = ref(false)
const activeCategory = ref<CleanerCategory | 'all'>('all')
const searchQuery = ref('')
const cleanMode = ref<CleanerCleanMode>('trash')
const customDirs = ref<string[]>([])
const largeFileThresholdMb = ref(50)

const progress = ref<CleanerScanProgress | null>(null)
const scanResult = ref<CleanerScanResult | null>(null)
const cleanResult = ref<CleanerCleanResult | null>(null)
const selectedIds = ref<Set<string>>(new Set())
const expandedPaths = ref<Set<string>>(new Set())
const confirmClean = ref(false)
const errorMessage = ref('')
const totalFreedSession = ref(0)

const aiAdviceMap = ref<Record<string, { loading: boolean; text: string; error?: string }>>({})

let unsubscribeProgress: (() => void) | null = null

const apiAvailable = computed(() => Boolean(window.api?.cleaner))

const items = computed(() => scanResult.value?.items ?? [])

const filteredItems = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return items.value.filter((item) => {
    if (activeCategory.value !== 'all' && item.category !== activeCategory.value) return false
    if (!q) return true
    return (
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.paths.some((p) => p.toLowerCase().includes(q))
    )
  })
})

const categoryCounts = computed(() => {
  const map: Record<string, { count: number; bytes: number }> = {
    all: { count: items.value.length, bytes: 0 }
  }
  for (const item of items.value) {
    map.all.bytes += item.sizeBytes
    if (!map[item.category]) map[item.category] = { count: 0, bytes: 0 }
    map[item.category].count += 1
    map[item.category].bytes += item.sizeBytes
  }
  return map
})

const aiJunkBytes = computed(() =>
  items.value
    .filter((item) => AI_CATEGORIES.has(item.category) || item.tag?.includes('AI'))
    .reduce((sum, item) => sum + item.sizeBytes, 0)
)

const selectedItems = computed(() => items.value.filter((item) => selectedIds.value.has(item.id)))

const selectedBytes = computed(() =>
  selectedItems.value.reduce((sum, item) => sum + item.sizeBytes, 0)
)

const hasCautionSelected = computed(() =>
  selectedItems.value.some((item) => item.safety === 'caution')
)

const progressPercent = computed(() => {
  if (!progress.value || progress.value.totalRules === 0) return 0
  return Math.min(100, Math.round((progress.value.scannedRules / progress.value.totalRules) * 100))
})

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let val = bytes
  let idx = 0
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024
    idx += 1
  }
  return `${val >= 100 || idx === 0 ? val.toFixed(0) : val.toFixed(2)} ${units[idx]}`
}

function formatDate(ms?: number): string {
  if (!ms) return ''
  return new Date(ms).toLocaleDateString('zh-CN')
}

async function startScan(): Promise<void> {
  if (!window.api?.cleaner || scanning.value || cleaning.value) return
  scanning.value = true
  confirmClean.value = false
  errorMessage.value = ''
  cleanResult.value = null
  progress.value = {
    phase: 'builtin',
    currentLabel: '正在初始化扫描规则...',
    scannedRules: 0,
    totalRules: 1,
    foundBytes: 0,
    foundItems: 0
  }

  try {
    const result = await window.api.cleaner.scan({
      customDirs: customDirs.value,
      largeFileThresholdMb: largeFileThresholdMb.value
    })
    scanResult.value = result
    const nextSelected = new Set<string>()
    for (const item of result.items) {
      if (item.defaultSelected) nextSelected.add(item.id)
    }
    selectedIds.value = nextSelected
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : String(err)
  } finally {
    scanning.value = false
  }
}

async function stopScan(): Promise<void> {
  await window.api?.cleaner?.abortScan()
}

async function addCustomDir(): Promise<void> {
  const dir = await window.api?.cleaner?.selectDir()
  if (!dir) return
  if (!customDirs.value.includes(dir)) {
    customDirs.value.push(dir)
  }
}

function removeCustomDir(dir: string): void {
  customDirs.value = customDirs.value.filter((d) => d !== dir)
}

function toggleItem(id: string): void {
  const next = new Set(selectedIds.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  selectedIds.value = next
  confirmClean.value = false
}

function selectSafeOnly(): void {
  const next = new Set<string>()
  for (const item of items.value) {
    if (item.safety === 'safe') next.add(item.id)
  }
  selectedIds.value = next
  confirmClean.value = false
}

function selectAllVisible(): void {
  const next = new Set(selectedIds.value)
  for (const item of filteredItems.value) {
    next.add(item.id)
  }
  selectedIds.value = next
  confirmClean.value = false
}

function clearSelection(): void {
  selectedIds.value = new Set()
  confirmClean.value = false
}

function togglePaths(id: string): void {
  const next = new Set(expandedPaths.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  expandedPaths.value = next
}

async function openFolder(targetPath: string): Promise<void> {
  await window.api?.cleaner?.openPath(targetPath)
}

async function handleCleanClick(): Promise<void> {
  if (selectedItems.value.length === 0 || cleaning.value || scanning.value) return
  if ((cleanMode.value === 'permanent' || hasCautionSelected.value) && !confirmClean.value) {
    confirmClean.value = true
    return
  }

  confirmClean.value = false
  cleaning.value = true
  errorMessage.value = ''

  try {
    const payload = {
      mode: cleanMode.value,
      items: selectedItems.value.map((item) => ({
        id: item.id,
        name: item.name,
        paths: item.paths,
        cleanTarget: item.cleanTarget
      }))
    }
    const res = await window.api!.cleaner.clean(payload)
    cleanResult.value = res
    totalFreedSession.value += res.freedBytes

    // 重新扫描以刷新剩余体积
    await startScan()
    cleanResult.value = res
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : String(err)
  } finally {
    cleaning.value = false
  }
}

async function askAiAboutItem(item: CleanerItem): Promise<void> {
  if (!aiConfigured.value) {
    openAiConfig()
    return
  }

  aiAdviceMap.value[item.id] = { loading: true, text: '' }
  try {
    const res = await ask(
      [
        {
          role: 'system',
          content:
            '你是系统磁盘清理专家。请用简明中文（不超过120字）解释用户提供的缓存或AI文件目录的作用、清理后的影响，并给出「建议清理」或「建议保留」的明确结论。'
        },
        {
          role: 'user',
          content: `名称：${item.name}\n分类：${CATEGORY_LABELS[item.category]}\n体积：${formatBytes(item.sizeBytes)}（${item.fileCount}个文件）\n路径：${item.paths.slice(0, 3).join(', ')}\n说明：${item.description}`
        }
      ],
      { temperature: 0.3 }
    )
    aiAdviceMap.value[item.id] = { loading: false, text: res.content.trim() }
  } catch (err) {
    aiAdviceMap.value[item.id] = {
      loading: false,
      text: '',
      error: err instanceof Error ? err.message : String(err)
    }
  }
}

onMounted(() => {
  if (window.api?.cleaner) {
    unsubscribeProgress = window.api.cleaner.onProgress((p) => {
      progress.value = p
    })
  }
})

onBeforeUnmount(() => {
  unsubscribeProgress?.()
  if (scanning.value) {
    window.api?.cleaner?.abortScan()
  }
})
</script>

<template>
  <div class="cleaner-page">
    <header class="cleaner-header">
      <div>
        <h1 class="cleaner-title">系统与 AI 垃圾清理</h1>
        <p class="cleaner-subtitle">
          一键识别系统临时文件、HuggingFace / Ollama / PyTorch 模型缓存、AI IDE 日志及开发依赖冗余
        </p>
      </div>
      <div class="cleaner-actions">
        <button class="btn-secondary" :disabled="scanning || cleaning" @click="addCustomDir">
          + 添加深度扫描目录
        </button>
        <button v-if="!scanning" class="btn-primary" :disabled="!apiAvailable || cleaning" @click="startScan">
          开始全面扫描
        </button>
        <button v-else class="btn-danger" @click="stopScan">
          停止扫描
        </button>
      </div>
    </header>

    <div v-if="!apiAvailable" class="alert-box alert-error">
      当前环境未检测到系统清理 IPC 接口，请确认在桌面应用内运行。
    </div>

    <div v-if="errorMessage" class="alert-box alert-error">
      {{ errorMessage }}
    </div>

    <!-- 自定义扫描目录列表 -->
    <section v-if="customDirs.length > 0" class="custom-dirs-bar">
      <span class="bar-label">深度扫描目录：</span>
      <div class="dir-chips">
        <span v-for="dir in customDirs" :key="dir" class="dir-chip">
          <span class="truncate max-w-[260px]" :title="dir">{{ dir }}</span>
          <button class="chip-remove" title="移除" @click="removeCustomDir(dir)">×</button>
        </span>
      </div>
      <label class="threshold-input">
        <span>大文件阈值</span>
        <input v-model.number="largeFileThresholdMb" type="number" min="10" max="10240" step="10" />
        <span>MB</span>
      </label>
    </section>

    <!-- 汇总 KPI -->
    <section class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">已发现可清理空间</div>
        <div class="kpi-value">{{ formatBytes(scanResult?.totalBytes ?? 0) }}</div>
        <div class="kpi-sub">{{ scanResult ? `${scanResult.totalFiles.toLocaleString()} 个文件` : '等待扫描' }}</div>
      </div>
      <div class="kpi-card kpi-ai">
        <div class="kpi-label">AI 时代专项垃圾</div>
        <div class="kpi-value">{{ formatBytes(aiJunkBytes) }}</div>
        <div class="kpi-sub">模型缓存 / AI IDE / GPU 编译缓存</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">当前已勾选待清理</div>
        <div class="kpi-value accent">{{ formatBytes(selectedBytes) }}</div>
        <div class="kpi-sub">已选 {{ selectedItems.length }} 项</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">本次会话已释放</div>
        <div class="kpi-value success">{{ formatBytes(totalFreedSession) }}</div>
        <div class="kpi-sub">
          {{ cleanResult ? `最近释放 ${formatBytes(cleanResult.freedBytes)}` : '尚未执行清理' }}
        </div>
      </div>
    </section>

    <!-- 扫描进度 -->
    <section v-if="scanning && progress" class="progress-panel">
      <div class="progress-top">
        <span class="progress-label">{{ progress.currentLabel }}</span>
        <span class="progress-stats">
          已发现 {{ formatBytes(progress.foundBytes) }}（{{ progress.foundItems }} 项） · {{ progressPercent }}%
        </span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" :style="{ width: `${progressPercent}%` }" />
      </div>
    </section>

    <!-- 清理结果反馈 -->
    <section v-if="cleanResult && !scanning" class="alert-box alert-success">
      <div>
        <strong>清理完成（{{ cleanResult.mode === 'trash' ? '已移入回收站' : '已彻底删除' }}）：</strong>
        共释放 <strong>{{ formatBytes(cleanResult.freedBytes) }}</strong>，处理
        {{ cleanResult.deletedCount.toLocaleString() }} 个文件
        <span v-if="cleanResult.skippedCount > 0">
          （跳过 {{ cleanResult.skippedCount }} 个正在占用或受保护文件）
        </span>
      </div>
    </section>

    <!-- 分类筛选与快捷操作 -->
    <section v-if="items.length > 0" class="toolbar">
      <div class="category-tabs">
        <button
          v-for="tab in CATEGORY_TABS"
          :key="tab.id"
          class="tab-btn"
          :class="{ active: activeCategory === tab.id }"
          @click="activeCategory = tab.id"
        >
          <span>{{ tab.label }}</span>
          <span v-if="categoryCounts[tab.id]?.count" class="tab-badge">
            {{ categoryCounts[tab.id].count }}
          </span>
        </button>
      </div>

      <div class="toolbar-right">
        <input
          v-model="searchQuery"
          type="text"
          class="search-input"
          placeholder="搜索项目或路径..."
        />
        <button class="btn-ghost" @click="selectSafeOnly">仅选安全项</button>
        <button class="btn-ghost" @click="selectAllVisible">全选当前</button>
        <button class="btn-ghost" @click="clearSelection">清空选择</button>
      </div>
    </section>

    <!-- 扫描结果列表 -->
    <section class="item-list">
      <div v-if="!scanning && !scanResult" class="empty-state">
        <div class="empty-title">准备就绪，点击「开始全面扫描」</div>
        <p class="empty-desc">
          默认安全模式：仅自动勾选「安全可清理」的缓存与临时文件；AI 模型权重、虚拟环境、node_modules 等谨慎项需您手动确认。
          推荐点击上方「+ 添加深度扫描目录」检查您的 AI 项目工作区。
        </p>
      </div>

      <div v-else-if="!scanning && filteredItems.length === 0" class="empty-state">
        <div class="empty-title">当前分类下没有发现可清理文件</div>
        <p class="empty-desc">您的系统非常干净，或尝试切换分类 / 添加自定义深度扫描目录。</p>
      </div>

      <div
        v-for="item in filteredItems"
        :key="item.id"
        class="item-card"
        :class="{ selected: selectedIds.has(item.id) }"
      >
        <div class="item-main">
          <label class="item-check">
            <input
              type="checkbox"
              :checked="selectedIds.has(item.id)"
              :disabled="cleaning"
              @change="toggleItem(item.id)"
            />
          </label>

          <div class="item-info" @click="toggleItem(item.id)">
            <div class="item-title-row">
              <span class="item-name">{{ item.name }}</span>
              <span class="badge" :class="item.safety === 'safe' ? 'badge-safe' : 'badge-caution'">
                {{ item.safety === 'safe' ? '安全' : '谨慎' }}
              </span>
              <span class="badge badge-cat">{{ CATEGORY_LABELS[item.category] }}</span>
              <span v-if="item.tag" class="badge badge-tag">{{ item.tag }}</span>
            </div>
            <p class="item-desc">{{ item.description }}</p>
            <div class="item-meta">
              <span>{{ item.fileCount.toLocaleString() }} 个文件</span>
              <span v-if="item.lastModifiedAt">· 最近更新 {{ formatDate(item.lastModifiedAt) }}</span>
              <span>· {{ item.paths.length }} 个路径</span>
            </div>
          </div>

          <div class="item-right">
            <div class="item-size">{{ formatBytes(item.sizeBytes) }}</div>
            <div class="item-btns">
              <button class="btn-mini" @click.stop="togglePaths(item.id)">
                {{ expandedPaths.has(item.id) ? '收起路径' : '查看路径' }}
              </button>
              <button
                class="btn-mini"
                :title="aiConfigured ? '使用全局 AI 分析此目录' : '前往配置 AI 模型'"
                @click.stop="askAiAboutItem(item)"
              >
                {{ aiAdviceMap[item.id]?.loading ? '分析中...' : aiConfigured ? 'AI 评估' : '配置 AI' }}
              </button>
            </div>
          </div>
        </div>

        <!-- 展开路径 -->
        <div v-if="expandedPaths.has(item.id)" class="item-paths">
          <div v-for="p in item.paths" :key="p" class="path-row">
            <code class="path-text">{{ p }}</code>
            <button class="btn-mini" @click="openFolder(p)">打开位置</button>
          </div>
        </div>

        <!-- AI 评估结果 -->
        <div v-if="aiAdviceMap[item.id] && !aiAdviceMap[item.id].loading" class="ai-advice">
          <span class="ai-badge">AI 建议</span>
          <span v-if="aiAdviceMap[item.id].error" class="text-red-400">
            {{ aiAdviceMap[item.id].error }}
          </span>
          <span v-else>{{ aiAdviceMap[item.id].text }}</span>
        </div>
      </div>
    </section>

    <!-- 底部固定清理操作栏 -->
    <footer v-if="items.length > 0" class="cleaner-footer">
      <div class="mode-switch">
        <span class="mode-label">清理方式：</span>
        <label class="radio-opt">
          <input v-model="cleanMode" type="radio" value="trash" :disabled="cleaning" />
          <span>移入回收站（推荐，可撤回）</span>
        </label>
        <label class="radio-opt">
          <input v-model="cleanMode" type="radio" value="permanent" :disabled="cleaning" />
          <span>彻底删除（永久释放）</span>
        </label>
      </div>

      <div class="footer-right">
        <span v-if="confirmClean" class="confirm-hint">
          {{
            cleanMode === 'permanent'
              ? '警告：彻底删除无法恢复！再次点击确认执行'
              : '已包含「谨慎」项目，再次点击确认移入回收站'
          }}
        </span>
        <button
          class="btn-clean"
          :class="{ danger: cleanMode === 'permanent' || confirmClean }"
          :disabled="selectedItems.length === 0 || cleaning || scanning"
          @click="handleCleanClick"
        >
          <template v-if="cleaning">正在清理...</template>
          <template v-else-if="confirmClean">
            确认清理 ({{ formatBytes(selectedBytes) }})
          </template>
          <template v-else>
            {{ cleanMode === 'trash' ? '移入回收站' : '彻底删除' }} ({{ formatBytes(selectedBytes) }})
          </template>
        </button>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.cleaner-page {
  display: flex;
  flex-direction: column;
  gap: 14px;
  height: 100%;
  padding: 20px 24px 80px;
  overflow-y: auto;
  color: var(--color-text-primary);
}

.cleaner-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.cleaner-title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
}

.cleaner-subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--color-text-secondary);
}

.cleaner-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.btn-primary,
.btn-secondary,
.btn-danger,
.btn-clean {
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all 0.15s ease;
}

.btn-primary {
  background: var(--color-accent);
  color: #fff;
}
.btn-primary:hover:not(:disabled) {
  background: var(--color-accent-hover);
}

.btn-secondary {
  background: var(--control-bg);
  color: var(--color-text-primary);
  border-color: var(--color-border-default);
}
.btn-secondary:hover:not(:disabled) {
  background: var(--color-bg-muted);
}

.btn-danger {
  background: var(--color-error);
  color: #fff;
}

.btn-ghost {
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 12px;
  background: transparent;
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border-default);
  cursor: pointer;
}
.btn-ghost:hover {
  color: var(--color-text-primary);
  background: var(--color-bg-muted);
}

.btn-mini {
  padding: 3px 8px;
  border-radius: 5px;
  font-size: 11px;
  background: var(--color-bg-overlay);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border-default);
  cursor: pointer;
}
.btn-mini:hover {
  color: var(--color-text-primary);
  border-color: var(--color-accent);
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.custom-dirs-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 10px 14px;
  border-radius: 10px;
  background: var(--color-bg-surface);
  border: 1px solid var(--color-border-default);
  font-size: 12px;
}

.bar-label {
  color: var(--color-text-secondary);
  font-weight: 500;
}

.dir-chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  flex: 1;
}

.dir-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px;
  border-radius: 6px;
  background: var(--color-bg-overlay);
  border: 1px solid var(--color-border-default);
}

.chip-remove {
  background: none;
  border: none;
  color: var(--color-text-tertiary);
  cursor: pointer;
  padding: 0 2px;
  font-size: 14px;
}
.chip-remove:hover {
  color: var(--color-error);
}

.threshold-input {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--color-text-secondary);
}

.threshold-input input {
  width: 64px;
  padding: 3px 6px;
  border-radius: 5px;
  border: 1px solid var(--color-border-default);
  background: var(--color-bg-base);
  color: var(--color-text-primary);
  font-size: 12px;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 900px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.kpi-card {
  padding: 14px 16px;
  border-radius: 10px;
  background: var(--color-bg-surface);
  border: 1px solid var(--color-border-default);
}

.kpi-ai {
  border-color: rgba(99, 102, 241, 0.35);
  background: linear-gradient(135deg, rgba(99, 102, 241, 0.08), var(--color-bg-surface));
}

.kpi-label {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.kpi-value {
  margin-top: 6px;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.kpi-value.accent {
  color: var(--color-accent-hover);
}
.kpi-value.success {
  color: var(--color-success);
}

.kpi-sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.progress-panel {
  padding: 12px 16px;
  border-radius: 10px;
  background: var(--color-bg-surface);
  border: 1px solid var(--color-border-default);
}

.progress-top {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  margin-bottom: 8px;
}

.progress-label {
  color: var(--color-text-primary);
  font-weight: 500;
}

.progress-stats {
  color: var(--color-text-secondary);
}

.progress-track {
  height: 6px;
  border-radius: 999px;
  background: var(--color-bg-muted);
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: var(--color-accent);
  transition: width 0.2s ease;
}

.alert-box {
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 13px;
}

.alert-error {
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #fca5a5;
}

.alert-success {
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.35);
  color: #6ee7b7;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.category-tabs {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 8px;
  font-size: 12px;
  background: var(--color-bg-surface);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border-default);
  cursor: pointer;
}

.tab-btn.active {
  background: var(--color-accent-muted);
  color: var(--color-text-primary);
  border-color: var(--color-accent);
}

.tab-badge {
  padding: 0 5px;
  border-radius: 999px;
  font-size: 11px;
  background: var(--color-bg-overlay);
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.search-input {
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 12px;
  width: 180px;
  background: var(--color-bg-surface);
  color: var(--color-text-primary);
  border: 1px solid var(--color-border-default);
  outline: none;
}
.search-input:focus {
  border-color: var(--color-accent);
}

.item-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.empty-state {
  padding: 48px 24px;
  text-align: center;
  border-radius: 12px;
  background: var(--color-bg-surface);
  border: 1px dashed var(--color-border-default);
}

.empty-title {
  font-size: 15px;
  font-weight: 600;
}

.empty-desc {
  margin: 8px auto 0;
  max-width: 560px;
  font-size: 13px;
  color: var(--color-text-secondary);
  line-height: 1.6;
}

.item-card {
  border-radius: 10px;
  background: var(--color-bg-surface);
  border: 1px solid var(--color-border-default);
  padding: 12px 14px;
  transition: border-color 0.15s ease;
}

.item-card.selected {
  border-color: rgba(99, 102, 241, 0.5);
}

.item-main {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.item-check {
  padding-top: 3px;
  cursor: pointer;
}

.item-check input {
  width: 16px;
  height: 16px;
  accent-color: var(--color-accent);
  cursor: pointer;
}

.item-info {
  flex: 1;
  min-width: 0;
  cursor: pointer;
}

.item-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.item-name {
  font-size: 14px;
  font-weight: 600;
}

.badge {
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
}

.badge-safe {
  background: rgba(16, 185, 129, 0.14);
  color: #34d399;
}

.badge-caution {
  background: rgba(245, 158, 11, 0.16);
  color: #fbbf24;
}

.badge-cat {
  background: var(--color-bg-overlay);
  color: var(--color-text-secondary);
}

.badge-tag {
  background: var(--color-accent-muted);
  color: var(--color-accent-hover);
}

.item-desc {
  margin: 5px 0 6px;
  font-size: 12px;
  color: var(--color-text-secondary);
  line-height: 1.5;
}

.item-meta {
  display: flex;
  gap: 8px;
  font-size: 11px;
  color: var(--color-text-tertiary);
}

.item-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  flex-shrink: 0;
}

.item-size {
  font-size: 15px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.item-btns {
  display: flex;
  gap: 6px;
}

.item-paths {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--color-border-muted);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.path-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 5px 8px;
  border-radius: 6px;
  background: var(--color-bg-base);
}

.path-text {
  font-size: 11px;
  color: var(--color-text-secondary);
  word-break: break-all;
}

.ai-advice {
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 6px;
  background: var(--color-accent-subtle);
  border: 1px solid rgba(99, 102, 241, 0.25);
  font-size: 12px;
  line-height: 1.5;
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.ai-badge {
  flex-shrink: 0;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
  background: var(--color-accent);
  color: #fff;
}

.cleaner-footer {
  position: sticky;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding: 12px 16px;
  border-radius: 10px;
  background: var(--panel-strong-bg);
  border: 1px solid var(--panel-border);
  backdrop-filter: blur(12px);
}

.mode-switch {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  font-size: 13px;
}

.mode-label {
  color: var(--color-text-secondary);
}

.radio-opt {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

.footer-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.confirm-hint {
  font-size: 12px;
  color: var(--color-warning);
  font-weight: 500;
}

.btn-clean {
  background: var(--color-accent);
  color: #fff;
}
.btn-clean:hover:not(:disabled) {
  background: var(--color-accent-hover);
}
.btn-clean.danger {
  background: var(--color-error);
}
</style>
