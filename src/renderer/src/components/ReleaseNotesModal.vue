<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ReleaseNoteEntry } from '@shared/update'
import { useUpdateStore } from '../stores/updateStore'
import MarkdownContent from './MarkdownContent.vue'

const update = useUpdateStore()
const selectedVersion = ref<string | null>(null)
const installing = ref(false)

const currentVersion = computed(() => update.state.currentVersion || '')
const latestVersion = computed(() => update.state.latestVersion || '')

const selectedEntry = computed<ReleaseNoteEntry | null>(() => {
  if (!update.releases.length) return null
  if (selectedVersion.value) {
    const matched = update.releases.find((item) => item.version === selectedVersion.value)
    if (matched) return matched
  }
  return update.releases[0] ?? null
})

const sourceLabel = computed(() => {
  if (update.releasesSource === 'remote') return '在线同步'
  if (update.releasesSource === 'cache') return '本地缓存'
  return '内置记录'
})

const canInstall = computed(() => update.state.phase === 'downloaded' && !installing.value)

function pickDefaultVersion(): void {
  if (!update.releases.length) {
    selectedVersion.value = null
    return
  }
  const focus = update.changelogFocusVersion?.replace(/^v/i, '')
  if (focus && update.releases.some((item) => item.version === focus)) {
    selectedVersion.value = focus
    return
  }
  if (currentVersion.value && update.releases.some((item) => item.version === currentVersion.value)) {
    if (!update.hasUpdate) {
      selectedVersion.value = currentVersion.value
      return
    }
  }
  selectedVersion.value = update.releases[0].version
}

watch(
  () => [update.changelogVisible, update.changelogFocusVersion, update.releases.length] as const,
  ([visible]) => {
    if (!visible) return
    if (!selectedVersion.value || update.changelogFocusVersion) {
      pickDefaultVersion()
    }
  },
  { immediate: true }
)

function formatDate(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function isCurrent(version: string): boolean {
  return Boolean(currentVersion.value) && version === currentVersion.value
}

function isNewerThanCurrent(version: string): boolean {
  if (!currentVersion.value || version === currentVersion.value) return false
  const pa = version.split('.').map((n) => Number.parseInt(n, 10) || 0)
  const pb = currentVersion.value.split('.').map((n) => Number.parseInt(n, 10) || 0)
  const len = Math.max(pa.length, pb.length)
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (diff !== 0) return diff > 0
  }
  return false
}

function refresh(): void {
  void update.loadReleases(true)
}

function openExternal(url: string | null): void {
  if (!url) return
  void update.openReleaseUrl(url)
}

async function installUpdate(): Promise<void> {
  if (installing.value) return
  installing.value = true
  const result = await update.install()
  if (!result.ok) installing.value = false
}

function handleMarkdownClick(event: MouseEvent): void {
  const target = event.target as HTMLElement | null
  const anchor = target?.closest('a')
  if (!anchor) return
  const href = anchor.getAttribute('href')
  if (!href) return
  event.preventDefault()
  void update.openReleaseUrl(href)
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && update.changelogVisible) {
    event.preventDefault()
    update.closeChangelog()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="update.changelogVisible"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 select-text"
        style="background: rgba(6, 8, 12, 0.68); backdrop-filter: blur(6px)"
        role="dialog"
        aria-modal="true"
        aria-labelledby="release-notes-title"
        @click.self="update.closeChangelog()"
      >
        <div
          class="flex h-[min(78vh,640px)] w-[min(92vw,840px)] flex-col overflow-hidden rounded-2xl border shadow-2xl"
          style="background: var(--color-bg-elevated, #14171f); border-color: var(--panel-border)"
        >
          <!-- 顶部标题栏 -->
          <header
            class="flex shrink-0 items-center justify-between gap-3 border-b px-5 py-3.5"
            style="border-color: var(--panel-border); background: var(--panel-bg)"
          >
            <div class="flex min-w-0 items-center gap-2.5">
              <div
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                style="background: var(--color-accent-muted); color: var(--color-accent-hover)"
              >
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.8">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z" />
                </svg>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <h2 id="release-notes-title" class="text-sm font-semibold" style="color: var(--color-text-primary)">
                    更新日志
                  </h2>
                  <span
                    v-if="currentVersion"
                    class="rounded-full border px-2 py-0.5 font-mono text-[10px]"
                    style="background: var(--control-bg); border-color: var(--panel-border); color: var(--color-text-secondary)"
                  >
                    当前 v{{ currentVersion }}
                  </span>
                  <span
                    class="rounded-full px-2 py-0.5 text-[10px]"
                    style="background: var(--color-bg-muted); color: var(--color-text-tertiary)"
                  >
                    {{ sourceLabel }}
                  </span>
                </div>
                <p class="mt-0.5 text-[11px]" style="color: var(--color-text-tertiary)">
                  查看摸鱼 App 历次版本的新增功能、体验优化与问题修复
                </p>
              </div>
            </div>

            <div class="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                class="flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-50"
                style="border-color: var(--panel-border); background: var(--control-bg); color: var(--color-text-secondary)"
                :disabled="update.releasesLoading"
                title="重新拉取最新更新日志"
                @click="refresh"
              >
                <svg
                  class="h-3.5 w-3.5"
                  :class="{ 'animate-spin': update.releasesLoading }"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  stroke-width="1.8"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
                </svg>
                <span>{{ update.releasesLoading ? '同步中' : '刷新' }}</span>
              </button>
              <button
                type="button"
                class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition hover:bg-white/[0.08]"
                style="color: var(--color-text-tertiary)"
                title="关闭 (Esc)"
                @click="update.closeChangelog()"
              >
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                  <path stroke-linecap="round" d="m6 6 12 12M6 18 18 6" />
                </svg>
              </button>
            </div>
          </header>

          <!-- 有可用更新时的快捷提示条 -->
          <div
            v-if="update.hasUpdate"
            class="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-5 py-2 text-[11px]"
            style="border-color: var(--panel-border); background: var(--color-accent-muted)"
          >
            <div class="flex items-center gap-2" style="color: var(--color-text-primary)">
              <span class="h-2 w-2 rounded-full" style="background: var(--color-accent)"></span>
              <span v-if="update.state.phase === 'downloaded'">
                新版本 v{{ latestVersion }} 已下载完成，随时可以安装重启
              </span>
              <span v-else-if="update.state.phase === 'downloading'">
                正在后台下载新版本 v{{ latestVersion }}（{{ update.downloadPercent }}%）
              </span>
              <span v-else>
                发现新版本 v{{ latestVersion }}，正在后台准备下载
              </span>
            </div>
            <div class="flex items-center gap-2">
              <button
                v-if="canInstall"
                type="button"
                class="cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium text-white transition hover:brightness-110"
                style="background: var(--color-accent)"
                @click="installUpdate"
              >
                收尾后安装并重启
              </button>
              <button
                type="button"
                class="cursor-pointer rounded-md border px-2.5 py-1 text-[11px] transition hover:bg-white/[0.06]"
                style="border-color: var(--panel-border); color: var(--color-text-secondary)"
                @click="update.openDownload()"
              >
                浏览器下载
              </button>
            </div>
          </div>

          <!-- 离线/拉取失败提示条（不阻断本地记录展示） -->
          <div
            v-if="update.releasesError && update.releases.length > 0"
            class="flex shrink-0 items-center justify-between gap-2 border-b px-5 py-1.5 text-[11px]"
            style="border-color: var(--panel-border); background: rgba(245, 158, 11, 0.08); color: #fcd34d"
          >
            <span class="truncate">在线同步未成功（{{ update.releasesError }}），当前展示{{ sourceLabel }}。</span>
          </div>

          <!-- 主体内容区 -->
          <div class="flex min-h-0 flex-1 flex-col sm:flex-row">
            <!-- 左侧版本列表 -->
            <aside
              class="shrink-0 overflow-y-auto border-b sm:w-52 sm:border-r sm:border-b-0"
              style="border-color: var(--panel-border); background: var(--panel-bg)"
            >
              <div v-if="update.releasesLoading && !update.releases.length" class="space-y-2 p-3">
                <div
                  v-for="n in 5"
                  :key="n"
                  class="h-12 animate-pulse rounded-lg"
                  style="background: var(--control-bg)"
                ></div>
              </div>

              <div v-else-if="!update.releases.length" class="p-4 text-center text-xs" style="color: var(--color-text-tertiary)">
                暂无更新记录
              </div>

              <div v-else class="flex gap-1.5 overflow-x-auto p-2 sm:flex-col sm:gap-1 sm:overflow-x-visible">
                <button
                  v-for="entry in update.releases"
                  :key="entry.version"
                  type="button"
                  class="flex shrink-0 cursor-pointer flex-col gap-1 rounded-lg border px-3 py-2 text-left transition sm:w-full"
                  :style="
                    selectedEntry?.version === entry.version
                      ? {
                          background: 'var(--color-accent-muted)',
                          borderColor: 'var(--color-accent)',
                          color: 'var(--color-text-primary)'
                        }
                      : {
                          background: 'transparent',
                          borderColor: 'transparent',
                          color: 'var(--color-text-secondary)'
                        }
                  "
                  @click="selectedVersion = entry.version"
                >
                  <div class="flex items-center justify-between gap-1.5">
                    <span class="font-mono text-xs font-semibold">{{ entry.tag }}</span>
                    <span
                      v-if="isCurrent(entry.version)"
                      class="rounded px-1.5 py-0.5 text-[9px] font-medium"
                      style="background: rgba(34, 197, 94, 0.16); color: #4ade80"
                    >
                      当前
                    </span>
                    <span
                      v-else-if="isNewerThanCurrent(entry.version)"
                      class="rounded px-1.5 py-0.5 text-[9px] font-medium"
                      style="background: var(--color-accent); color: #fff"
                    >
                      新版本
                    </span>
                    <span
                      v-else-if="entry.prerelease"
                      class="rounded px-1.5 py-0.5 text-[9px] font-medium"
                      style="background: rgba(245, 158, 11, 0.18); color: #fbbf24"
                    >
                      预览
                    </span>
                  </div>
                  <span v-if="entry.publishedAt" class="font-mono text-[10px]" style="color: var(--color-text-tertiary)">
                    {{ formatDate(entry.publishedAt) }}
                  </span>
                </button>
              </div>
            </aside>

            <!-- 右侧版本详情 -->
            <main class="min-w-0 flex-1 overflow-y-auto px-6 py-5" @click="handleMarkdownClick">
              <div v-if="update.releasesLoading && !selectedEntry" class="space-y-3">
                <div class="h-6 w-36 animate-pulse rounded" style="background: var(--control-bg)"></div>
                <div class="h-4 w-full animate-pulse rounded" style="background: var(--control-bg)"></div>
                <div class="h-4 w-4/5 animate-pulse rounded" style="background: var(--control-bg)"></div>
                <div class="h-4 w-3/5 animate-pulse rounded" style="background: var(--control-bg)"></div>
              </div>

              <div v-else-if="!selectedEntry" class="flex h-full flex-col items-center justify-center gap-2 text-center">
                <p class="text-xs font-medium" style="color: var(--color-text-secondary)">暂时没有可展示的更新日志</p>
                <p v-if="update.releasesError" class="text-[11px]" style="color: var(--color-text-tertiary)">
                  {{ update.releasesError }}
                </p>
                <button
                  type="button"
                  class="mt-1 cursor-pointer rounded-md border px-3 py-1.5 text-[11px] transition hover:bg-white/[0.06]"
                  style="border-color: var(--panel-border); color: var(--color-text-secondary)"
                  @click="refresh"
                >
                  重试
                </button>
              </div>

              <article v-else class="space-y-4">
                <div
                  class="flex flex-wrap items-center justify-between gap-3 border-b pb-3.5"
                  style="border-color: var(--panel-border)"
                >
                  <div>
                    <div class="flex items-center gap-2">
                      <h3 class="font-mono text-base font-semibold" style="color: var(--color-text-primary)">
                        {{ selectedEntry.title }}
                      </h3>
                      <span
                        v-if="isCurrent(selectedEntry.version)"
                        class="rounded-full px-2 py-0.5 text-[10px] font-medium"
                        style="background: rgba(34, 197, 94, 0.16); color: #4ade80"
                      >
                        当前运行版本
                      </span>
                      <span
                        v-else-if="isNewerThanCurrent(selectedEntry.version)"
                        class="rounded-full px-2 py-0.5 text-[10px] font-medium text-white"
                        style="background: var(--color-accent)"
                      >
                        可升级
                      </span>
                    </div>
                    <p v-if="selectedEntry.publishedAt" class="mt-1 text-[11px]" style="color: var(--color-text-tertiary)">
                      发布日期：{{ formatDate(selectedEntry.publishedAt) }}
                    </p>
                  </div>

                  <button
                    v-if="selectedEntry.url"
                    type="button"
                    class="flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] transition hover:bg-white/[0.06]"
                    style="border-color: var(--panel-border); background: var(--control-bg); color: var(--color-text-secondary)"
                    @click="openExternal(selectedEntry.url)"
                  >
                    <span>在 GitHub 查看</span>
                    <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.8">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                    </svg>
                  </button>
                </div>

                <MarkdownContent :content="selectedEntry.body" compact />
              </article>
            </main>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.16s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
