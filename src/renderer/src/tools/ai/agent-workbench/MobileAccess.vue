<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import qr from 'qrcode-generator'
import type { EngineOption, Workspace } from '@shared/agent'
import type { MobileCommand, MobileDeviceInfo, MobileStatus } from '@shared/agentMobile'
import { dismissTip, dismissedTipCount, isTipDismissed, restoreTips } from './dismissedTips'

const props = defineProps<{ spaces: Workspace[]; engines: EngineOption[] }>()
const status = ref<MobileStatus>()
const host = ref('')
const spaces = ref<string[]>([])
const error = ref('')
const busy = ref(false)
const polling = ref(false)
const initialized = ref(false)
const showPairPanel = ref(true)
const pairPanelTouched = ref(false)
const copiedUrl = ref(false)
const copiedCode = ref(false)
const editingId = ref('')
const editingName = ref('')

const image = computed(() => {
  const s = status.value
  if (!s?.pair) return ''
  const code = qr(0, 'M')
  code.addData(s.url + '/#' + s.pair)
  code.make()
  return code.createDataURL(5)
})

const formattedCode = computed(() => {
  const code = status.value?.pairCode ?? ''
  return code.length === 6 ? code.slice(0, 3) + ' ' + code.slice(3) : code
})

const hiddenTipCount = computed(() => dismissedTipCount('mobile.'))

function platformLabel(platform: string) {
  if (platform === 'android') return 'Android'
  if (platform === 'ios') return 'iOS'
  if (platform === 'web') return '浏览器'
  return ''
}

function formatLastSeen(ts: number) {
  if (!ts) return '未知时间'
  const diff = Date.now() - ts
  if (diff < 60_000) return '刚刚'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`
  return new Date(ts).toLocaleString([], { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function deviceStatusLabel(d: MobileDeviceInfo) {
  if (d.pending) return '待确认'
  if (status.value?.url) return d.online ? '在线' : '离线'
  return '已记住'
}

function deviceStatusClass(d: MobileDeviceInfo) {
  if (d.pending) return 'pending'
  if (status.value?.url) return d.online ? 'online' : 'offline'
  return 'saved'
}

async function copyText(text: string, target: 'url' | 'code') {
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    if (target === 'url') {
      copiedUrl.value = true
      window.setTimeout(() => { copiedUrl.value = false }, 1500)
    } else {
      copiedCode.value = true
      window.setTimeout(() => { copiedCode.value = false }, 1500)
    }
  } catch {
    error.value = '复制失败，请手动选中复制'
  }
}

async function control(command: MobileCommand) {
  const isPoll = command.action === 'status'
  if (isPoll) {
    if (busy.value || polling.value) return
    polling.value = true
  } else {
    if (busy.value) return
    busy.value = true
  }
  try {
    if (!window.api) throw Error('请在桌面客户端开启手机访问')
    const s = await window.api.agents.mobile(command)
    status.value = s
    if (!initialized.value) {
      initialized.value = true
      host.value = s.lastHost && s.hosts.some(h => h.id === s.lastHost)
        ? s.lastHost
        : (s.hosts[0]?.id ?? '')
      spaces.value = s.url
        ? s.spaces
        : s.lastSpaces.filter(id => props.spaces.some(sp => sp.id === id))
      if (!pairPanelTouched.value) {
        showPairPanel.value = s.devices.length === 0
      }
    } else {
      if (!s.hosts.some(h => h.id === host.value)) host.value = s.hosts[0]?.id ?? ''
      if (s.url) spaces.value = s.spaces
    }
    if (!isPoll) error.value = ''
  } catch (e) {
    if (!isPoll || !status.value) {
      error.value = String(e)
    }
  } finally {
    if (isPoll) polling.value = false
    else busy.value = false
  }
}

function start() {
  void control({
    action: 'start',
    host: host.value,
    spaces: [...spaces.value],
    engines: props.engines.filter(e => e.available).map(({ id, name }) => ({ id, name }))
  })
}

function togglePairPanel() {
  pairPanelTouched.value = true
  showPairPanel.value = !showPairPanel.value
  if (showPairPanel.value && status.value?.url && !status.value.pair) {
    void control({ action: 'refresh' })
  }
}

function toggleAutoStart(event: Event) {
  const checked = (event.target as HTMLInputElement).checked
  void control({ action: 'set-auto-start', enabled: checked })
}

function startRename(device: MobileDeviceInfo) {
  editingId.value = device.id
  editingName.value = device.name
}

async function saveRename(id: string) {
  const name = editingName.value.trim()
  if (!name) {
    editingId.value = ''
    return
  }
  await control({ action: 'rename', id, name })
  editingId.value = ''
}

let timer: number
onMounted(() => {
  void control({ action: 'status' })
  timer = window.setInterval(() => control({ action: 'status' }), 1500)
})
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <article class="mobile-access">
    <header>
      <h1>手机访问</h1>
      <div class="row">
        <button
          v-if="hiddenTipCount > 0"
          type="button"
          class="btn-ghost"
          @click="restoreTips('mobile.')"
        >
          恢复提示（{{ hiddenTipCount }}）
        </button>
        <span class="badge">{{ status?.url ? '服务已开启' : '服务已关闭' }}</span>
      </div>
    </header>

    <div v-if="error" role="alert" class="tip-banner tip-banner--error">
      <span>{{ error }}</span>
      <button type="button" class="tip-close" aria-label="关闭错误提示" @click="error = ''">✕</button>
    </div>

    <div v-if="!isTipDismissed('mobile.intro')" class="tip-banner">
      <p>可通过 <strong>Moyu Agent 手机 App</strong>（扫码或输入地址 + 6 位配对码）或手机浏览器连接。已配对设备会自动记录，后续无需重新配对即可直接连接，直到手动撤销。</p>
      <button type="button" class="tip-close" aria-label="关闭说明" @click="dismissTip('mobile.intro')">✕</button>
    </div>

    <form v-if="status && !status.url" @submit.prevent="start">
      <label>监听地址
        <select v-model="host" required>
          <option v-for="h in status.hosts" :key="h.id" :value="h.id">{{ h.name }}</option>
        </select>
      </label>
      <p v-if="!status.hosts.length">没有可用的内网 IPv4 地址，请连接 Wi-Fi 或 Tailscale。</p>
      <div v-if="!isTipDismissed('mobile.network-hint')" class="tip-banner">
        <p>外出访问请在两端连接同一 Tailscale 网络，并选择 Tailscale 网卡。普通局域网使用明文 HTTP，仅限可信网络，请勿映射公网端口。</p>
        <button type="button" class="tip-close" aria-label="关闭提示" @click="dismissTip('mobile.network-hint')">✕</button>
      </div>
      <label class="row mobile-auto-row">
        <input type="checkbox" :checked="status.autoStart" :disabled="busy" @change="toggleAutoStart">
        <span>启动应用时自动开启手机访问（已配对设备可直接连接）</span>
      </label>
      <fieldset>
        <legend>允许访问的工作空间（可选）</legend>
        <p>不勾选时共享全部工作空间，包括之后新建的空间。勾选后仅共享所选空间。</p>
        <label class="row" v-for="s in props.spaces" :key="s.id">
          <input type="checkbox" v-model="spaces" :value="s.id">{{ s.name }}
        </label>
      </fieldset>
      <button class="primary" :disabled="busy || !host">开启手机访问</button>
    </form>

    <template v-else-if="status">
      <header>
        <div class="row">
          <strong>{{ status.url }}</strong>
          <button type="button" @click="copyText(status.url, 'url')">{{ copiedUrl ? '已复制' : '复制地址' }}</button>
        </div>
        <div class="row">
          <button
            v-if="status.devices.length"
            type="button"
            class="mobile-pair-toggle"
            @click="togglePairPanel"
          >
            {{ showPairPanel ? '收起配对码' : '＋ 配对新设备' }}
          </button>
          <button type="button" :disabled="busy" @click="control({ action: 'stop' })">关闭服务</button>
        </div>
      </header>
      <p>主机名 · {{ status.hostName }} · 已共享 {{ spaces.length ? props.spaces.filter(s => spaces.includes(s.id)).map(s => s.name).join('、') : '全部工作空间（含后续新建）' }}</p>
      <label class="row mobile-auto-row">
        <input type="checkbox" :checked="status.autoStart" :disabled="busy" @change="toggleAutoStart">
        <span>启动应用时自动开启手机访问（已配对设备可直接连接）</span>
      </label>
      <div v-if="showPairPanel || !status.devices.length" class="columns">
        <img v-if="image" :src="image" alt="一次性配对二维码" width="220">
        <section>
          <h2>{{ image ? '扫码或输入配对码连接' : '配对码已使用或过期' }}</h2>
          <div v-if="status.pairCode" class="row" style="margin: 0.75rem 0;">
            <strong style="font-size: 1.75rem; letter-spacing: 0.14em; font-variant-numeric: tabular-nums;">{{ formattedCode }}</strong>
            <button type="button" @click="copyText(status.pairCode, 'code')">{{ copiedCode ? '已复制' : '复制' }}</button>
          </div>
          <div v-if="!isTipDismissed('mobile.pair-hint')" class="tip-banner">
            <p>二维码与 6 位配对码两分钟内有效（一次使用或输错 5 次后失效）。扫码或输入配对码后将自动完成授权，可在下方随时撤销设备。</p>
            <button type="button" class="tip-close" aria-label="关闭提示" @click="dismissTip('mobile.pair-hint')">✕</button>
          </div>
          <button type="button" :disabled="busy" @click="control({ action: 'refresh' })">刷新配对码</button>
        </section>
      </div>
    </template>

    <section v-if="status" class="mobile-devices">
      <h2>已配对设备 · {{ status.devices.length }}</h2>
      <p v-if="!status.devices.length">暂无已配对设备。</p>
      <div v-for="d in status.devices" :key="d.id" class="mobile-device-card">
        <template v-if="editingId === d.id">
          <div class="row" style="flex: 1;">
            <input
              v-model="editingName"
              type="text"
              maxlength="40"
              style="max-width: 16rem;"
              @keyup.enter="saveRename(d.id)"
            >
            <button type="button" class="primary" :disabled="busy" @click="saveRename(d.id)">保存</button>
            <button type="button" @click="editingId = ''">取消</button>
          </div>
        </template>
        <template v-else>
          <div class="mobile-device-meta">
            <div class="row">
              <strong>{{ d.name }}</strong>
              <span v-if="platformLabel(d.platform)" class="badge">{{ platformLabel(d.platform) }}</span>
              <span class="device-status-pill" :class="deviceStatusClass(d)">{{ deviceStatusLabel(d) }}</span>
            </div>
            <small>{{ d.ip || '未记录 IP' }} · {{ d.id }} · 最近活跃 {{ formatLastSeen(d.lastSeen) }}</small>
          </div>
          <div class="row">
            <button type="button" class="primary" v-if="d.pending" :disabled="busy" @click="control({ action: 'approve', id: d.id })">允许访问</button>
            <button type="button" @click="startRename(d)">重命名</button>
            <button type="button" :disabled="busy" @click="control({ action: 'revoke', id: d.id })">{{ d.pending ? '拒绝' : '撤销授权' }}</button>
          </div>
        </template>
      </div>
    </section>
  </article>
</template>
