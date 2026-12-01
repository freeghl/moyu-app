<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import type { BrowserProfileInfo, CookieItem, TargetPartition } from '@shared/cookieSync'
import type { Site } from '@shared/sitePreview'
import { useMoyuStore, useTabStore } from '../../../stores'

interface SelectableCookie extends CookieItem {
  selected: boolean
}

const tabStore = useTabStore()
const moyu = useMoyuStore()

const sites = ref<Site[]>([])
const targetUrl = ref('')
const sourceMode = ref<'browser' | 'text'>('browser')

const profiles = ref<BrowserProfileInfo[]>([])
const selectedProfilePath = ref('')
const customProfilePath = ref('')
const detecting = ref(false)

const cookieText = ref('')
const reading = ref(false)
const injecting = ref(false)
const showValues = ref(false)

const cookies = ref<SelectableCookie[]>([])
const injectedCookies = ref<CookieItem[]>([])
const targetPartitions = ref<TargetPartition[]>(['moyu-sites', 'site-preview'])
const clearExisting = ref(false)

const warningMsg = ref('')
const errorMsg = ref('')
const statusMsg = ref('')

const activeProfile = computed(() =>
  profiles.value.find((p) => p.profilePath === selectedProfilePath.value)
)

const selectedCookies = computed(() => cookies.value.filter((c) => c.selected))

const allSelected = computed({
  get: () => cookies.value.length > 0 && cookies.value.every((c) => c.selected),
  set: (checked: boolean) => {
    cookies.value.forEach((c) => {
      c.selected = checked
    })
  }
})

function normalizeSiteUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  return /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`
}

function clearFeedback(): void {
  warningMsg.value = ''
  errorMsg.value = ''
  statusMsg.value = ''
}

async function loadSites(): Promise<void> {
  try {
    sites.value = (await window.api?.sitePreview.listSites()) ?? []
    if (!targetUrl.value && sites.value[0]) {
      targetUrl.value = sites.value[0].url
    }
  } catch {
    sites.value = []
  }
}

async function detectBrowsers(): Promise<void> {
  detecting.value = true
  clearFeedback()
  try {
    profiles.value = (await window.api?.cookieSync.detectBrowsers()) ?? []
    if (!selectedProfilePath.value && profiles.value[0]) {
      selectedProfilePath.value = profiles.value[0].profilePath
    }
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : '检测本地浏览器失败'
  } finally {
    detecting.value = false
  }
}

async function pickCustomDir(): Promise<void> {
  const dir = await window.api?.cookieSync.selectProfileDir()
  if (!dir) return
  customProfilePath.value = dir
  selectedProfilePath.value = '__custom__'
}

async function readFromBrowser(): Promise<void> {
  clearFeedback()
  const url = normalizeSiteUrl(targetUrl.value)
  if (!url) {
    errorMsg.value = '请先输入或选择目标网站'
    return
  }

  const isCustom = selectedProfilePath.value === '__custom__'
  const profilePath = isCustom ? customProfilePath.value.trim() : selectedProfilePath.value
  if (!profilePath) {
    errorMsg.value = '请先选择浏览器配置目录'
    return
  }

  reading.value = true
  try {
    const res = await window.api?.cookieSync.readBrowserCookies({
      browser: isCustom ? 'custom' : (activeProfile.value?.browser ?? 'custom'),
      profilePath,
      userDataDir: isCustom ? undefined : activeProfile.value?.userDataDir,
      urlOrDomain: url
    })
    if (!res) return
    if (res.warning) warningMsg.value = res.warning
    if (!res.ok) {
      errorMsg.value = res.error || '读取 Cookie 失败'
      cookies.value = []
      return
    }
    cookies.value = res.cookies.map((c) => ({ ...c, selected: true }))
    statusMsg.value = res.cookies.length
      ? `成功读取 ${res.cookies.length} 条 Cookie`
      : '未找到匹配的 Cookie（请确认已在该浏览器登录过该站点）'
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : '读取 Cookie 失败'
  } finally {
    reading.value = false
  }
}

async function parseTextCookies(): Promise<void> {
  clearFeedback()
  const url = normalizeSiteUrl(targetUrl.value)
  if (!url) {
    errorMsg.value = '请先输入或选择目标网站'
    return
  }

  reading.value = true
  try {
    const res = await window.api?.cookieSync.parseCookieText(cookieText.value, url)
    if (!res) return
    if (!res.ok) {
      errorMsg.value = res.error || '解析 Cookie 失败'
      cookies.value = []
      return
    }
    cookies.value = res.cookies.map((c) => ({ ...c, selected: true }))
    statusMsg.value = `成功解析 ${res.cookies.length} 条 Cookie`
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : '解析 Cookie 失败'
  } finally {
    reading.value = false
  }
}

async function injectSelected(openInBrowser = false): Promise<void> {
  clearFeedback()
  const url = normalizeSiteUrl(targetUrl.value)
  if (!url) {
    errorMsg.value = '请先输入或选择目标网站'
    return
  }
  if (!selectedCookies.value.length) {
    errorMsg.value = '请先读取或解析至少一条 Cookie'
    return
  }
  if (!targetPartitions.value.length) {
    errorMsg.value = '请至少选择一个目标浏览器会话'
    return
  }

  injecting.value = true
  try {
    const plainCookies: CookieItem[] = selectedCookies.value.map(({ selected: _s, ...rest }) => ({ ...rest }))
    const res = await window.api?.cookieSync.injectCookies({
      url,
      cookies: plainCookies,
      partitions: [...targetPartitions.value],
      clearExisting: clearExisting.value
    })
    if (!res) return

    await refreshInjected()
    if (res.failedCount > 0) {
      warningMsg.value = `已注入 ${res.injectedCount} 条，失败 ${res.failedCount} 条：${res.errors[0] ?? ''}`
    } else {
      statusMsg.value = `已成功注入 ${res.injectedCount} 条 Cookie 到目标浏览器会话`
    }

    if (openInBrowser) {
      await openTargetInMoyu(url)
    }
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : '注入 Cookie 失败'
  } finally {
    injecting.value = false
  }
}

async function openTargetInMoyu(url: string): Promise<void> {
  const parsed = new URL(url)
  const existing = sites.value.find((s) => {
    try {
      return new URL(s.url).hostname === parsed.hostname
    } catch {
      return false
    }
  })

  if (existing) {
    moyu.requestOpenSite(existing.id)
    tabStore.openTool('moyu-resources')
    return
  }

  const addRes = await window.api?.sitePreview.changeSite({
    type: 'save',
    name: parsed.hostname,
    url: parsed.origin
  })
  if (addRes && 'sites' in addRes) {
    sites.value = addRes.sites
    const targetId = addRes.selectedId || addRes.sites.find((s) => {
      try {
        return new URL(s.url).hostname === parsed.hostname
      } catch {
        return false
      }
    })?.id
    if (targetId) {
      moyu.requestOpenSite(targetId)
      tabStore.openTool('moyu-resources')
      return
    }
  }
  errorMsg.value = (addRes && 'error' in addRes ? addRes.error : undefined) || '自动添加到摸鱼浏览器站点列表失败，请手动在“管理网站”中添加'
}

async function refreshInjected(): Promise<void> {
  const url = normalizeSiteUrl(targetUrl.value)
  if (!url) {
    injectedCookies.value = []
    return
  }
  injectedCookies.value = (await window.api?.cookieSync.listInjectedCookies(url, 'moyu-sites')) ?? []
}

async function clearTargetCookies(): Promise<void> {
  clearFeedback()
  const url = normalizeSiteUrl(targetUrl.value)
  if (!url) return
  await window.api?.cookieSync.clearSiteCookies(url)
  await refreshInjected()
  statusMsg.value = '已清除该站点在摸鱼浏览器中的 Cookie'
}

function maskValue(val: string): string {
  if (showValues.value) return val
  if (val.length <= 8) return '••••••••'
  return `${val.slice(0, 4)}••••${val.slice(-4)}`
}

watch(
  () => moyu.cookieTargetUrl,
  (next) => {
    if (next) {
      targetUrl.value = next
      moyu.cookieTargetUrl = ''
      void refreshInjected()
    }
  },
  { immediate: true }
)

watch(targetUrl, () => {
  void refreshInjected()
})

onMounted(async () => {
  await Promise.all([loadSites(), detectBrowsers()])
  await refreshInjected()
})
</script>

<template>
  <section class="flex h-full min-h-0 flex-col overflow-auto bg-(--color-bg-base) p-5 text-xs text-(--color-text-primary)">
    <div class="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <header class="flex items-center justify-between border-b border-(--color-border-muted) pb-3">
        <div>
          <h1 class="text-base font-semibold">站点 Cookie 同步</h1>
          <p class="mt-0.5 text-(--color-text-tertiary)">
            从本地浏览器读取或导入指定网站的 Cookie，并注入到内置摸鱼浏览器中直接访问
          </p>
        </div>
        <button
          class="rounded border border-(--color-border-default) px-3 py-1.5 hover:bg-(--color-bg-overlay)"
          @click="tabStore.openTool('moyu-resources')"
        >
          打开摸鱼浏览器
        </button>
      </header>

      <!-- 1. 目标站点 -->
      <div class="rounded-lg border border-(--color-border-muted) bg-(--color-bg-elevated) p-4">
        <div class="mb-2 font-medium text-(--color-text-secondary)">1. 目标网站</div>
        <div class="flex flex-wrap items-center gap-2">
          <input
            v-model="targetUrl"
            type="text"
            placeholder="输入网站域名或 URL，如 https://www.zhihu.com"
            class="min-w-64 flex-1 rounded border border-(--color-border-default) bg-(--color-bg-base) px-3 py-1.5 text-xs outline-none focus:border-(--color-accent)"
          />
          <button
            class="rounded border border-(--color-border-default) px-2.5 py-1.5 text-(--color-text-secondary) hover:bg-(--color-bg-overlay)"
            @click="refreshInjected"
          >
            查看已注入 ({{ injectedCookies.length }})
          </button>
          <button
            v-if="injectedCookies.length"
            class="rounded border border-(--color-border-default) px-2.5 py-1.5 text-rose-400 hover:bg-(--color-bg-overlay)"
            @click="clearTargetCookies"
          >
            清除站点 Cookie
          </button>
        </div>
        <div v-if="sites.length" class="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span class="text-(--color-text-tertiary)">已有站点：</span>
          <button
            v-for="site in sites"
            :key="site.id"
            class="rounded px-2 py-0.5 transition-colors"
            :class="targetUrl === site.url ? 'bg-(--color-accent) text-white' : 'bg-(--color-bg-overlay) text-(--color-text-secondary) hover:text-(--color-text-primary)'"
            @click="targetUrl = site.url"
          >
            {{ site.name }}
          </button>
        </div>
      </div>

      <!-- 2. Cookie 来源 -->
      <div class="rounded-lg border border-(--color-border-muted) bg-(--color-bg-elevated) p-4">
        <div class="mb-3 flex items-center gap-2">
          <span class="font-medium text-(--color-text-secondary)">2. 获取 Cookie</span>
          <div class="ml-auto flex rounded border border-(--color-border-default) p-0.5">
            <button
              class="rounded px-3 py-1"
              :class="sourceMode === 'browser' ? 'bg-(--color-accent) text-white' : 'text-(--color-text-secondary) hover:text-(--color-text-primary)'"
              @click="sourceMode = 'browser'"
            >
              本地浏览器读取
            </button>
            <button
              class="rounded px-3 py-1"
              :class="sourceMode === 'text' ? 'bg-(--color-accent) text-white' : 'text-(--color-text-secondary) hover:text-(--color-text-primary)'"
              @click="sourceMode = 'text'"
            >
              文本 / JSON 导入
            </button>
          </div>
        </div>

        <template v-if="sourceMode === 'browser'">
          <div class="flex flex-wrap items-center gap-2">
            <select
              v-model="selectedProfilePath"
              class="min-w-64 flex-1 rounded border border-(--color-border-default) bg-(--color-bg-base) px-3 py-1.5 outline-none focus:border-(--color-accent)"
            >
              <option v-if="!profiles.length" value="" disabled>未检测到本地浏览器配置</option>
              <option v-for="p in profiles" :key="p.profilePath" :value="p.profilePath">
                {{ p.browserName }} — {{ p.profileName }} ({{ p.profilePath }})
              </option>
              <option value="__custom__">自定义浏览器配置目录…</option>
            </select>
            <button
              class="rounded border border-(--color-border-default) px-2.5 py-1.5 hover:bg-(--color-bg-overlay)"
              :disabled="detecting"
              @click="detectBrowsers"
            >
              {{ detecting ? '检测中…' : '刷新检测' }}
            </button>
            <button
              class="rounded border border-(--color-border-default) px-2.5 py-1.5 hover:bg-(--color-bg-overlay)"
              @click="pickCustomDir"
            >
              选择目录…
            </button>
            <button
              class="rounded bg-(--color-accent) px-3.5 py-1.5 font-medium text-white hover:opacity-90 disabled:opacity-50"
              :disabled="reading"
              @click="readFromBrowser"
            >
              {{ reading ? '读取中…' : '读取 Cookie' }}
            </button>
          </div>

          <div v-if="selectedProfilePath === '__custom__'" class="mt-2">
            <input
              v-model="customProfilePath"
              type="text"
              placeholder="输入浏览器 Profile 目录路径（含 Cookies 或 cookies.sqlite）"
              class="w-full rounded border border-(--color-border-default) bg-(--color-bg-base) px-3 py-1.5 outline-none focus:border-(--color-accent)"
            />
          </div>

          <p class="mt-2 text-[11px] text-(--color-text-tertiary)">
            提示：若目标浏览器正在运行并锁定了数据库，请先关闭该浏览器后读取；Chrome / Edge 127+ 的 v20 加密 Cookie 无法直接解密，请切换右侧「文本 / JSON 导入」通过浏览器扩展导出粘贴。
          </p>
        </template>

        <template v-else>
          <textarea
            v-model="cookieText"
            rows="5"
            placeholder="支持粘贴 Cookie-Editor / EditThisCookie 导出的 JSON 数组、Netscape cookies.txt，或请求头中的 k1=v1; k2=v2 字符串"
            class="w-full rounded border border-(--color-border-default) bg-(--color-bg-base) p-2.5 font-mono text-[11px] outline-none focus:border-(--color-accent)"
          />
          <div class="mt-2 flex justify-end">
            <button
              class="rounded bg-(--color-accent) px-3.5 py-1.5 font-medium text-white hover:opacity-90 disabled:opacity-50"
              :disabled="reading"
              @click="parseTextCookies"
            >
              解析 Cookie
            </button>
          </div>
        </template>
      </div>

      <!-- 提示信息 -->
      <div v-if="errorMsg" class="rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-rose-300">
        {{ errorMsg }}
      </div>
      <div v-if="warningMsg" class="rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-amber-200">
        {{ warningMsg }}
      </div>
      <div v-if="statusMsg" class="rounded border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-emerald-300">
        {{ statusMsg }}
      </div>

      <!-- 3. Cookie 列表与注入 -->
      <div class="rounded-lg border border-(--color-border-muted) bg-(--color-bg-elevated) p-4">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-3">
            <span class="font-medium text-(--color-text-secondary)">3. Cookie 列表 ({{ selectedCookies.length }} / {{ cookies.length }})</span>
            <label class="flex cursor-pointer items-center gap-1.5 text-(--color-text-tertiary)">
              <input v-model="showValues" type="checkbox" />
              <span>显示明文值</span>
            </label>
          </div>

          <div class="flex flex-wrap items-center gap-3">
            <label class="flex cursor-pointer items-center gap-1.5">
              <input v-model="targetPartitions" type="checkbox" value="moyu-sites" />
              <span>摸鱼浏览器</span>
            </label>
            <label class="flex cursor-pointer items-center gap-1.5">
              <input v-model="targetPartitions" type="checkbox" value="site-preview" />
              <span>老板模式预览</span>
            </label>
            <label class="flex cursor-pointer items-center gap-1.5 text-(--color-text-tertiary)">
              <input v-model="clearExisting" type="checkbox" />
              <span>注入前清除旧 Cookie</span>
            </label>
          </div>
        </div>

        <div v-if="cookies.length" class="max-h-64 overflow-auto rounded border border-(--color-border-muted) bg-(--color-bg-base)">
          <table class="w-full border-collapse text-left text-[11px]">
            <thead class="sticky top-0 bg-(--color-bg-elevated) text-(--color-text-tertiary)">
              <tr>
                <th class="w-8 px-2 py-1.5">
                  <input v-model="allSelected" type="checkbox" />
                </th>
                <th class="px-2 py-1.5">Name</th>
                <th class="px-2 py-1.5">Value</th>
                <th class="px-2 py-1.5">Domain</th>
                <th class="px-2 py-1.5">Path</th>
                <th class="px-2 py-1.5">属性</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(cookie, idx) in cookies"
                :key="`${cookie.domain}-${cookie.name}-${idx}`"
                class="border-t border-(--color-border-muted) hover:bg-(--color-bg-overlay)"
              >
                <td class="px-2 py-1.5">
                  <input v-model="cookie.selected" type="checkbox" />
                </td>
                <td class="max-w-40 truncate px-2 py-1.5 font-mono font-medium">{{ cookie.name }}</td>
                <td class="max-w-56 truncate px-2 py-1.5 font-mono text-(--color-text-secondary)">{{ maskValue(cookie.value) }}</td>
                <td class="px-2 py-1.5 text-(--color-text-tertiary)">{{ cookie.domain }}</td>
                <td class="px-2 py-1.5 text-(--color-text-tertiary)">{{ cookie.path }}</td>
                <td class="px-2 py-1.5 whitespace-nowrap text-(--color-text-tertiary)">
                  <span v-if="cookie.httpOnly" class="mr-1 rounded bg-(--color-bg-overlay) px-1">HttpOnly</span>
                  <span v-if="cookie.secure" class="rounded bg-(--color-bg-overlay) px-1">Secure</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="rounded border border-dashed border-(--color-border-muted) py-8 text-center text-(--color-text-tertiary)">
          暂未读取或解析 Cookie，请在上方选择浏览器读取或粘贴导入
        </div>

        <div class="mt-4 flex flex-wrap justify-end gap-2">
          <button
            class="rounded border border-(--color-border-default) px-3.5 py-1.5 hover:bg-(--color-bg-overlay) disabled:opacity-50"
            :disabled="injecting || !selectedCookies.length"
            @click="injectSelected(false)"
          >
            {{ injecting ? '注入中…' : '仅注入 Cookie' }}
          </button>
          <button
            class="rounded bg-(--color-accent) px-4 py-1.5 font-medium text-white hover:opacity-90 disabled:opacity-50"
            :disabled="injecting || !selectedCookies.length"
            @click="injectSelected(true)"
          >
            {{ injecting ? '处理中…' : '注入并在摸鱼浏览器中打开' }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
