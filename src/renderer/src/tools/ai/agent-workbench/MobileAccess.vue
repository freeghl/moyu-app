<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import qr from 'qrcode-generator'
import type { EngineOption, Workspace } from '@shared/agent'
import type {
  MobileCommand,
  MobileDeviceInfo,
  MobileStatus,
  MobileTunnelProvider
} from '@shared/agentMobile'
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
const copiedPublicUrl = ref(false)
const copiedCode = ref(false)
const copiedLoginCode = ref(false)
const editingId = ref('')
const editingName = ref('')
const qrSource = ref<'auto' | 'public' | 'lan'>('auto')

// SakuraFrp state
const sakuraToken = ref('')
const sakuraTunnelId = ref('')
const sakuraDirty = ref(false)

// ngrok state
const ngrokToken = ref('')
const ngrokDomain = ref('')
const ngrokDirty = ref(false)

// Custom public IP / domain state
const customProtocol = ref<'http' | 'https'>('http')
const customHost = ref('')
const customPort = ref('')
const customUrlDirty = ref(false)

// Self-hosted FRP server state
const frpServerAddr = ref('')
const frpServerPort = ref('7000')
const frpToken = ref('')
const frpRemotePort = ref('9527')
const frpPublicUrl = ref('')
const frpDirty = ref(false)

const configSavedNotice = ref('')

const tunnelCheck = computed(() => status.value?.tunnel.check)
const tunnelChecking = computed(() => Boolean(tunnelCheck.value?.checking))

const tunnelCheckBadgeLabel = computed(() => {
  const c = tunnelCheck.value
  if (!c) return ''
  if (c.checking) return '检测中…'
  if (c.ok) return c.latencyMs !== undefined ? `公网可达 · ${c.latencyMs}ms` : '公网可达'
  return '公网不可达'
})

const tunnelCheckBadgeClass = computed(() => {
  const c = tunnelCheck.value
  if (!c) return ''
  if (c.checking) return 'pending'
  return c.ok ? 'online' : 'expired'
})

function formatCheckTime(ts: number) {
  if (!ts) return ''
  if (Date.now() - ts < 5000) return '刚刚'
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function checkTunnel() {
  void control({ action: 'tunnel-check' })
}

const isIpOrLocalhost = (hostname: string) =>
  hostname === 'localhost' || /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname)

function hydrateCustomFields(raw: string) {
  const value = raw.trim()
  if (!value) {
    customProtocol.value = 'http'
    customHost.value = ''
    customPort.value = ''
    return
  }
  try {
    const withProto = /^https?:\/\//i.test(value)
      ? value
      : (isIpOrLocalhost(value.split('/')[0].split(':')[0]) ? 'http://' : 'https://') + value
    const parsed = new URL(withProto)
    customProtocol.value = parsed.protocol === 'https:' ? 'https' : 'http'
    customHost.value = parsed.hostname
    customPort.value = parsed.port || ''
  } catch {
    customProtocol.value = 'http'
    customHost.value = value
    customPort.value = ''
  }
}

const composedCustomUrl = computed(() => {
  const h = customHost.value.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '')
  if (!h) return ''
  const hostFmt = h.includes(':') && !h.startsWith('[') ? `[${h}]` : h
  const p = customPort.value.trim().replace(/\D/g, '')
  if (p) {
    return `${customProtocol.value}://${hostFmt}:${p}`
  }
  if (customProtocol.value === 'http' && isIpOrLocalhost(h)) {
    return `${customProtocol.value}://${hostFmt}:9527`
  }
  return `${customProtocol.value}://${hostFmt}`
})

const composedFrpPayload = computed(() => ({
  serverAddr: frpServerAddr.value.trim(),
  serverPort: Number(frpServerPort.value) || 7000,
  token: frpToken.value.trim(),
  remotePort: Number(frpRemotePort.value) || 9527,
  publicUrl: frpPublicUrl.value.trim()
}))

const composedFrpPreviewUrl = computed(() => {
  if (frpPublicUrl.value.trim()) return frpPublicUrl.value.trim()
  const addr = frpServerAddr.value.trim()
  if (!addr) return ''
  const hostFmt = addr.includes(':') && !addr.startsWith('[') ? `[${addr}]` : addr
  const port = Number(frpRemotePort.value) || 9527
  return `http://${hostFmt}:${port}`
})

const effectiveQrBaseUrl = computed(() => {
  const s = status.value
  if (!s) return ''
  if (qrSource.value === 'lan') return s.url
  if (qrSource.value === 'public') return s.publicUrl || s.url
  return s.publicUrl || s.url
})

const image = computed(() => {
  const s = status.value
  const baseUrl = effectiveQrBaseUrl.value
  if (!s?.pair || !baseUrl) return ''
  const code = qr(0, 'M')
  code.addData(baseUrl + '/#' + s.pair)
  code.make()
  return code.createDataURL(5)
})

const tunnelPhaseLabel = computed(() => {
  const phase = status.value?.tunnel.phase ?? 'idle'
  if (phase === 'installing') return '下载中'
  if (phase === 'starting') return '启动中'
  if (phase === 'running') return '已穿透'
  if (phase === 'error') return '异常'
  return '未开启'
})

const tunnelPhaseClass = computed(() => {
  const phase = status.value?.tunnel.phase ?? 'idle'
  if (phase === 'running') return 'online'
  if (phase === 'installing' || phase === 'starting') return 'pending'
  if (phase === 'error') return 'expired'
  return ''
})

const tunnelBusy = computed(() => {
  const phase = status.value?.tunnel.phase
  return busy.value || phase === 'installing' || phase === 'starting'
})

const activeTunnelProvider = computed<MobileTunnelProvider>(() =>
  status.value?.tunnel.provider === 'none' ? 'sakurafrp' : (status.value?.tunnel.provider ?? 'sakurafrp')
)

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

async function copyText(text: string, target: 'url' | 'publicUrl' | 'code' | 'loginCode') {
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    if (target === 'url') {
      copiedUrl.value = true
      window.setTimeout(() => { copiedUrl.value = false }, 1500)
    } else if (target === 'publicUrl') {
      copiedPublicUrl.value = true
      window.setTimeout(() => { copiedPublicUrl.value = false }, 1500)
    } else if (target === 'loginCode') {
      copiedLoginCode.value = true
      window.setTimeout(() => { copiedLoginCode.value = false }, 1500)
    } else {
      copiedCode.value = true
      window.setTimeout(() => { copiedCode.value = false }, 1500)
    }
  } catch {
    error.value = '复制失败，请手动选中复制'
  }
}

function syncTunnelFormFromStatus(s: MobileStatus, force = false) {
  if (force || !customUrlDirty.value) {
    hydrateCustomFields(s.tunnel.customUrl)
  }
  if (force || !sakuraDirty.value) {
    sakuraToken.value = s.tunnel.sakuraToken
    sakuraTunnelId.value = s.tunnel.sakuraTunnelId
  }
  if (force || !ngrokDirty.value) {
    ngrokToken.value = s.tunnel.ngrokToken
    ngrokDomain.value = s.tunnel.ngrokDomain
  }
  if (force || !frpDirty.value) {
    frpServerAddr.value = s.tunnel.frp.serverAddr
    frpServerPort.value = String(s.tunnel.frp.serverPort || 7000)
    frpToken.value = s.tunnel.frp.token
    frpRemotePort.value = String(s.tunnel.frp.remotePort || 9527)
    frpPublicUrl.value = s.tunnel.frp.publicUrl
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
      syncTunnelFormFromStatus(s, true)
      if (!pairPanelTouched.value) {
        showPairPanel.value = s.devices.length === 0
      }
    } else {
      if (!s.hosts.some(h => h.id === host.value)) host.value = s.hosts[0]?.id ?? ''
      if (s.url) spaces.value = s.spaces
      syncTunnelFormFromStatus(s, false)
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

function flashSavedNotice(text: string) {
  configSavedNotice.value = text
  window.setTimeout(() => {
    if (configSavedNotice.value === text) configSavedNotice.value = ''
  }, 2400)
}

function buildConfigCommand(provider = activeTunnelProvider.value, autoStart?: boolean): MobileCommand {
  return {
    action: 'tunnel-set-config',
    provider,
    customUrl: composedCustomUrl.value,
    sakuraToken: sakuraToken.value,
    sakuraTunnelId: sakuraTunnelId.value,
    ngrokToken: ngrokToken.value,
    ngrokDomain: ngrokDomain.value,
    frp: composedFrpPayload.value,
    ...(autoStart !== undefined ? { autoStart } : {})
  }
}

function start() {
  void control({
    action: 'start',
    host: host.value,
    spaces: [...spaces.value],
    engines: props.engines.filter(e => e.available).map(({ id, name, cli }) => ({ id, name, cli }))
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

function selectTunnelProvider(provider: MobileTunnelProvider) {
  void control(buildConfigCommand(provider))
}

function toggleTunnelAutoStart(event: Event) {
  const checked = (event.target as HTMLInputElement).checked
  void control(buildConfigCommand(activeTunnelProvider.value, checked))
}

async function saveTunnelConfig() {
  await control(buildConfigCommand())
  customUrlDirty.value = false
  sakuraDirty.value = false
  ngrokDirty.value = false
  frpDirty.value = false
  flashSavedNotice('已保存穿透配置')
}

function installTunnelBinary(provider: 'sakurafrp' | 'ngrok' | 'frpc' | 'cloudflare' | 'devtunnel') {
  void control({ action: 'tunnel-install', provider })
}

function openSakuraPanel() {
  void control({ action: 'tunnel-open-sakura' })
}

function openNgrokDashboard() {
  void control({ action: 'tunnel-open-ngrok' })
}

function onNgrokDomainInput() {
  ngrokDirty.value = true
  const raw = ngrokDomain.value.trim()
  if (/^https?:\/\//i.test(raw) || raw.includes('/')) {
    ngrokDomain.value = raw.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim()
  }
}

function onSakuraTokenInput() {
  sakuraDirty.value = true
  const raw = sakuraToken.value.trim().replace(/^-f\s+/i, '').trim()
  const colonIdx = raw.indexOf(':')
  if (colonIdx > 0) {
    const partToken = raw.slice(0, colonIdx).trim()
    const partId = raw.slice(colonIdx + 1).trim()
    if (partToken && /^\d+(,\d+)*$/.test(partId)) {
      sakuraToken.value = partToken
      sakuraTunnelId.value = partId
    }
  }
}

function onCustomHostInput() {
  customUrlDirty.value = true
  const raw = customHost.value.trim()
  if (/^https?:\/\//i.test(raw)) {
    hydrateCustomFields(raw)
  }
}

function startDevTunnelLogin() {
  void control({ action: 'tunnel-login-start' })
}

function cancelDevTunnelLogin() {
  void control({ action: 'tunnel-login-cancel' })
}

async function copyAndOpenLogin() {
  const code = status.value?.tunnel.login?.code
  if (code) await copyText(code, 'loginCode')
  void control({ action: 'tunnel-open-login' })
}

async function startTunnel() {
  const provider = activeTunnelProvider.value
  if (!status.value?.url) {
    await saveTunnelConfig()
    flashSavedNotice('配置已保存，开启上方「手机访问」服务后可立即启用')
    return
  }
  if (provider === 'custom') customUrlDirty.value = false
  if (provider === 'sakurafrp') sakuraDirty.value = false
  if (provider === 'ngrok') ngrokDirty.value = false
  if (provider === 'frp') frpDirty.value = false
  await control({
    action: 'tunnel-start',
    provider,
    customUrl: provider === 'custom' ? composedCustomUrl.value : undefined,
    sakuraToken: provider === 'sakurafrp' ? sakuraToken.value : undefined,
    sakuraTunnelId: provider === 'sakurafrp' ? sakuraTunnelId.value : undefined,
    ngrokToken: provider === 'ngrok' ? ngrokToken.value : undefined,
    ngrokDomain: provider === 'ngrok' ? ngrokDomain.value : undefined,
    frp: provider === 'frp' ? composedFrpPayload.value : undefined
  })
  qrSource.value = 'auto'
}

function stopTunnel() {
  void control({ action: 'tunnel-stop' })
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
        <p>跨网访问可在下方<strong>「内网穿透与公网访问配置」</strong>中选择 SakuraFrp、服务器公网 IP / 域名、自建 FRP、GitHub Dev Tunnels 或 Cloudflare 穿透；也可两端连接同一 Tailscale 网络并选择 Tailscale 网卡。</p>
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
      <div v-if="status.publicUrl" class="tunnel-public-bar">
        <span class="device-status-pill online">公网地址</span>
        <strong>{{ status.publicUrl }}</strong>
        <span v-if="tunnelCheck" class="device-status-pill" :class="tunnelCheckBadgeClass">
          {{ tunnelCheckBadgeLabel }}
        </span>
        <button type="button" @click="copyText(status.publicUrl, 'publicUrl')">{{ copiedPublicUrl ? '已复制' : '复制公网地址' }}</button>
        <button type="button" :disabled="busy || tunnelChecking" @click="checkTunnel">
          {{ tunnelChecking ? '检测中…' : '检测连通性' }}
        </button>
      </div>
      <p>主机名 · {{ status.hostName }} · 已共享 {{ spaces.length ? props.spaces.filter(s => spaces.includes(s.id)).map(s => s.name).join('、') : '全部工作空间（含后续新建）' }}</p>
      <label class="row mobile-auto-row">
        <input type="checkbox" :checked="status.autoStart" :disabled="busy" @change="toggleAutoStart">
        <span>启动应用时自动开启手机访问（已配对设备可直接连接）</span>
      </label>

      <div v-if="showPairPanel || !status.devices.length" class="columns">
        <div style="display: grid; gap: .5rem; justify-items: center;">
          <img v-if="image" :src="image" alt="一次性配对二维码" width="220">
          <div v-if="status.publicUrl" class="tunnel-tabs">
            <button
              type="button"
              :class="{ active: qrSource !== 'lan' }"
              @click="qrSource = 'public'"
            >
              公网二维码
            </button>
            <button
              type="button"
              :class="{ active: qrSource === 'lan' }"
              @click="qrSource = 'lan'"
            >
              局域网二维码
            </button>
          </div>
        </div>
        <section>
          <h2>{{ image ? '扫码或输入配对码连接' : '配对码已使用或过期' }}</h2>
          <p v-if="effectiveQrBaseUrl" style="font-size: .82rem; color: var(--color-text-secondary); margin: .25rem 0 0;">
            当前二维码地址：<code>{{ effectiveQrBaseUrl }}</code>
          </p>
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

    <!-- 常驻内网穿透与公网访问配置（服务关闭/开启时均可编辑保存） -->
    <section v-if="status" class="mobile-tunnel-card">
      <div class="row" style="justify-content: space-between; align-items: center;">
        <div class="row">
          <strong>内网穿透与公网访问配置</strong>
          <span class="device-status-pill" :class="tunnelPhaseClass">{{ tunnelPhaseLabel }}</span>
        </div>
        <div class="row">
          <button type="button" :disabled="busy || tunnelChecking" @click="checkTunnel">
            {{ tunnelChecking ? '检测中…' : '检测穿透状态' }}
          </button>
          <label class="row mobile-auto-row">
            <input type="checkbox" :checked="status.tunnel.autoStart" :disabled="busy" @change="toggleTunnelAutoStart">
            <span>随服务自动开启</span>
          </label>
        </div>
      </div>

      <div class="tunnel-tabs">
        <button
          type="button"
          :class="{ active: activeTunnelProvider === 'sakurafrp' }"
          :disabled="tunnelBusy || status.tunnel.phase === 'running'"
          @click="selectTunnelProvider('sakurafrp')"
        >
          SakuraFrp（国内推荐）
        </button>
        <button
          type="button"
          :class="{ active: activeTunnelProvider === 'ngrok' }"
          :disabled="tunnelBusy || status.tunnel.phase === 'running'"
          @click="selectTunnelProvider('ngrok')"
        >
          ngrok（免费固定 HTTPS）
        </button>
        <button
          type="button"
          :class="{ active: activeTunnelProvider === 'custom' }"
          :disabled="tunnelBusy || status.tunnel.phase === 'running'"
          @click="selectTunnelProvider('custom')"
        >
          服务器公网 IP / 域名
        </button>
        <button
          type="button"
          :class="{ active: activeTunnelProvider === 'frp' }"
          :disabled="tunnelBusy || status.tunnel.phase === 'running'"
          @click="selectTunnelProvider('frp')"
        >
          自建 FRP 服务器
        </button>
        <button
          type="button"
          :class="{ active: activeTunnelProvider === 'devtunnel' }"
          :disabled="tunnelBusy || status.tunnel.phase === 'running'"
          @click="selectTunnelProvider('devtunnel')"
        >
          GitHub Dev Tunnels
        </button>
        <button
          type="button"
          :class="{ active: activeTunnelProvider === 'cloudflare' }"
          :disabled="tunnelBusy || status.tunnel.phase === 'running'"
          @click="selectTunnelProvider('cloudflare')"
        >
          Cloudflare 穿透
        </button>
      </div>

      <!-- 1. SakuraFrp -->
      <template v-if="activeTunnelProvider === 'sakurafrp'">
        <template v-if="!status.tunnel.binaries.sakurafrp">
          <p>使用 SakuraFrp（樱花 FRP）国内节点，延迟低、地址固定，适合国内 4G/5G/Wi-Fi 直连。</p>
          <div class="row">
            <button type="button" class="primary" :disabled="tunnelBusy" @click="installTunnelBinary('sakurafrp')">
              {{ status.tunnel.phase === 'installing' ? '正在下载 SakuraFrp…' : '一键下载 SakuraFrp (frpc)' }}
            </button>
            <button type="button" @click="openSakuraPanel">打开 SakuraFrp 面板</button>
          </div>
        </template>
        <template v-else>
          <p>在 SakuraFrp 面板新建 <strong>TCP</strong> 隧道（本地 IP <code>127.0.0.1</code>，本地端口 <code>9527</code>），填入访问密钥与隧道 ID（可直接粘贴 <code>密钥:隧道ID</code> 自动拆分）。</p>
          <div class="tunnel-grid">
            <label class="tunnel-field tunnel-field--wide">
              <span>访问密钥（Token）</span>
              <input
                v-model="sakuraToken"
                type="password"
                autocomplete="off"
                placeholder="Token 或 密钥:隧道ID"
                :disabled="status.tunnel.phase === 'running'"
                @input="onSakuraTokenInput"
              >
            </label>
            <label class="tunnel-field">
              <span>隧道 ID</span>
              <input
                v-model="sakuraTunnelId"
                type="text"
                inputmode="numeric"
                placeholder="如 123456"
                :disabled="status.tunnel.phase === 'running'"
                @input="sakuraDirty = true"
              >
            </label>
          </div>
          <div class="row">
            <button v-if="status.url && status.tunnel.phase !== 'running'" type="button" class="primary" :disabled="tunnelBusy" @click="startTunnel">
              {{ status.tunnel.phase === 'starting' ? '正在开启穿透…' : '开启公网穿透' }}
            </button>
            <button v-else-if="status.tunnel.phase === 'running'" type="button" :disabled="busy" @click="stopTunnel">关闭穿透</button>
            <button v-if="status.tunnel.phase !== 'running'" type="button" :class="{ primary: !status.url }" :disabled="tunnelBusy" @click="saveTunnelConfig">
              保存配置
            </button>
            <button type="button" @click="openSakuraPanel">打开 SakuraFrp 面板</button>
          </div>
        </template>
      </template>

      <!-- 2. ngrok -->
      <template v-else-if="activeTunnelProvider === 'ngrok'">
        <template v-if="!status.tunnel.binaries.ngrok">
          <p>使用官方 ngrok v3（不拦截 HTTP/WebSocket，免费账号可领取 1 个固定 HTTPS 域名）。</p>
          <div class="row">
            <button type="button" class="primary" :disabled="tunnelBusy" @click="installTunnelBinary('ngrok')">
              {{ status.tunnel.phase === 'installing' ? '正在下载 ngrok…' : '一键下载 ngrok' }}
            </button>
            <button type="button" @click="openNgrokDashboard">打开 ngrok 控制台</button>
          </div>
        </template>
        <template v-else>
          <p>填入 ngrok 控制台的 <strong>Authtoken</strong>（若本机已全局配置可留空）；可选填你的免费固定域名（如 <code>xxx.ngrok-free.app</code>），留空则每次生成临时域名。</p>
          <div class="tunnel-grid">
            <label class="tunnel-field tunnel-field--wide">
              <span>Authtoken（可选，已全局配置可留空）</span>
              <input
                v-model="ngrokToken"
                type="password"
                autocomplete="off"
                placeholder="从 dashboard.ngrok.com 复制 Authtoken"
                :disabled="status.tunnel.phase === 'running'"
                @input="ngrokDirty = true"
              >
            </label>
            <label class="tunnel-field">
              <span>固定域名（可选）</span>
              <input
                v-model="ngrokDomain"
                type="text"
                placeholder="如 xxx.ngrok-free.app"
                :disabled="status.tunnel.phase === 'running'"
                @input="onNgrokDomainInput"
              >
            </label>
          </div>
          <div class="row">
            <button v-if="status.url && status.tunnel.phase !== 'running'" type="button" class="primary" :disabled="tunnelBusy" @click="startTunnel">
              {{ status.tunnel.phase === 'starting' ? '正在连接 ngrok…' : '开启 ngrok 穿透' }}
            </button>
            <button v-else-if="status.tunnel.phase === 'running'" type="button" :disabled="busy" @click="stopTunnel">关闭穿透</button>
            <button v-if="status.tunnel.phase !== 'running'" type="button" :class="{ primary: !status.url }" :disabled="tunnelBusy" @click="saveTunnelConfig">
              保存配置
            </button>
            <button type="button" @click="openNgrokDashboard">打开 ngrok 控制台</button>
          </div>
        </template>
      </template>

      <!-- 3. 服务器公网 IP / 域名 -->
      <template v-else-if="activeTunnelProvider === 'custom'">
        <p>适用于自有公网服务器 IP、路由器端口映射，或已配置好的 Nginx / frp / cpolar / 花生壳地址（指向 <code>127.0.0.1:9527</code>）。</p>
        <div class="tunnel-grid">
          <label class="tunnel-field tunnel-field--narrow">
            <span>协议</span>
            <select v-model="customProtocol" :disabled="status.tunnel.phase === 'running'" @change="customUrlDirty = true">
              <option value="http">http://</option>
              <option value="https">https://</option>
            </select>
          </label>
          <label class="tunnel-field tunnel-field--wide">
            <span>服务器公网 IP 或域名</span>
            <input
              v-model="customHost"
              type="text"
              placeholder="如 120.24.10.5 或 moyu.example.com"
              :disabled="status.tunnel.phase === 'running'"
              @input="onCustomHostInput"
            >
          </label>
          <label class="tunnel-field tunnel-field--narrow">
            <span>公网端口</span>
            <input
              v-model="customPort"
              type="text"
              inputmode="numeric"
              placeholder="默认 9527 / 443"
              :disabled="status.tunnel.phase === 'running'"
              @input="customUrlDirty = true"
            >
          </label>
        </div>
        <div v-if="composedCustomUrl" class="tunnel-preview">
          <span>预览访问地址：</span>
          <code>{{ composedCustomUrl }}</code>
        </div>
        <div class="row">
          <button v-if="status.url && status.tunnel.phase !== 'running'" type="button" class="primary" :disabled="tunnelBusy || !composedCustomUrl" @click="startTunnel">
            应用公网地址
          </button>
          <button v-else-if="status.tunnel.phase === 'running'" type="button" :disabled="busy" @click="stopTunnel">停用</button>
          <button v-if="status.tunnel.phase !== 'running'" type="button" :class="{ primary: !status.url }" :disabled="tunnelBusy" @click="saveTunnelConfig">
            保存配置
          </button>
        </div>
      </template>

      <!-- 3. 自建 FRP 服务器 -->
      <template v-else-if="activeTunnelProvider === 'frp'">
        <p>连接你自己的公网服务器 <code>frps</code>，将本机 <code>127.0.0.1:9527</code> 映射到服务器指定端口。</p>
        <div v-if="!status.tunnel.binaries.frpc" class="row">
          <button type="button" class="primary" :disabled="tunnelBusy" @click="installTunnelBinary('frpc')">
            {{ status.tunnel.phase === 'installing' ? '正在下载 frpc…' : '一键下载标准 frpc' }}
          </button>
        </div>
        <template v-else>
          <div class="tunnel-grid">
            <label class="tunnel-field tunnel-field--wide">
              <span>服务器公网 IP / 域名</span>
              <input
                v-model="frpServerAddr"
                type="text"
                placeholder="如 120.24.10.5"
                :disabled="status.tunnel.phase === 'running'"
                @input="frpDirty = true"
              >
            </label>
            <label class="tunnel-field tunnel-field--narrow">
              <span>frps 端口</span>
              <input
                v-model="frpServerPort"
                type="text"
                inputmode="numeric"
                placeholder="7000"
                :disabled="status.tunnel.phase === 'running'"
                @input="frpDirty = true"
              >
            </label>
            <label class="tunnel-field tunnel-field--narrow">
              <span>远程映射端口</span>
              <input
                v-model="frpRemotePort"
                type="text"
                inputmode="numeric"
                placeholder="9527"
                :disabled="status.tunnel.phase === 'running'"
                @input="frpDirty = true"
              >
            </label>
          </div>
          <div class="tunnel-grid">
            <label class="tunnel-field">
              <span>认证 Token（可选）</span>
              <input
                v-model="frpToken"
                type="password"
                autocomplete="off"
                placeholder="与 frps auth.token 一致"
                :disabled="status.tunnel.phase === 'running'"
                @input="frpDirty = true"
              >
            </label>
            <label class="tunnel-field tunnel-field--wide">
              <span>自定义访问域名（可选，如已配 HTTPS 反代）</span>
              <input
                v-model="frpPublicUrl"
                type="text"
                placeholder="留空默认 http://服务器IP:远程端口"
                :disabled="status.tunnel.phase === 'running'"
                @input="frpDirty = true"
              >
            </label>
          </div>
          <div v-if="composedFrpPreviewUrl" class="tunnel-preview">
            <span>映射公网地址：</span>
            <code>{{ composedFrpPreviewUrl }}</code>
          </div>
          <div class="row">
            <button v-if="status.url && status.tunnel.phase !== 'running'" type="button" class="primary" :disabled="tunnelBusy" @click="startTunnel">
              {{ status.tunnel.phase === 'starting' ? '正在连接 FRP…' : '开启 FRP 穿透' }}
            </button>
            <button v-else-if="status.tunnel.phase === 'running'" type="button" :disabled="busy" @click="stopTunnel">关闭穿透</button>
            <button v-if="status.tunnel.phase !== 'running'" type="button" :class="{ primary: !status.url }" :disabled="tunnelBusy" @click="saveTunnelConfig">
              保存配置
            </button>
          </div>
        </template>
      </template>

      <!-- 4. GitHub Dev Tunnels -->
      <template v-else-if="activeTunnelProvider === 'devtunnel'">
        <p v-if="!status.tunnel.binaries.devtunnel">
          使用微软/GitHub 官方 Dev Tunnels，无需服务器，登录 GitHub 即可获得固定 HTTPS 公网域名。
        </p>
        <div v-if="!status.tunnel.binaries.devtunnel" class="row">
          <button type="button" class="primary" :disabled="tunnelBusy" @click="installTunnelBinary('devtunnel')">
            {{ status.tunnel.phase === 'installing' ? '正在下载 devtunnel…' : '一键下载 devtunnel' }}
          </button>
        </div>
        <template v-else-if="status.tunnel.login">
          <div class="tunnel-login-box">
            <small>请在浏览器打开 GitHub 设备授权页并输入下方验证码：</small>
            <div class="row" style="margin: .4rem 0;">
              <strong style="font-size: 1.45rem; letter-spacing: 0.12em; font-variant-numeric: tabular-nums;">{{ status.tunnel.login.code }}</strong>
              <button type="button" class="primary" @click="copyAndOpenLogin">
                {{ copiedLoginCode ? '已复制并打开' : '复制验证码并打开 GitHub' }}
              </button>
              <button type="button" @click="cancelDevTunnelLogin">取消</button>
            </div>
            <small>{{ status.tunnel.login.url }}</small>
          </div>
        </template>
        <template v-else-if="!status.tunnel.devtunnelAccount">
          <p>已检测到 devtunnel 工具，请先登录 GitHub 账号以创建固定域名隧道。</p>
          <div class="row">
            <button type="button" class="primary" :disabled="tunnelBusy" @click="startDevTunnelLogin">
              使用 GitHub 登录
            </button>
          </div>
        </template>
        <template v-else>
          <p>GitHub 已登录：<strong>{{ status.tunnel.devtunnelAccount }}</strong></p>
          <div class="row">
            <button v-if="status.url && status.tunnel.phase !== 'running'" type="button" class="primary" :disabled="tunnelBusy" @click="startTunnel">
              {{ status.tunnel.phase === 'starting' ? '正在开启穿透…' : '开启公网穿透' }}
            </button>
            <button v-else-if="status.tunnel.phase === 'running'" type="button" :disabled="busy" @click="stopTunnel">关闭穿透</button>
            <button v-if="!status.url" type="button" class="primary" :disabled="tunnelBusy" @click="saveTunnelConfig">
              保存为默认方式
            </button>
          </div>
        </template>
      </template>

      <!-- 5. Cloudflare -->
      <template v-else>
        <p>免注册生成临时 <code>https://*.trycloudflare.com</code> 公网域名（每次重启穿透会更换域名）。</p>
        <div class="row">
          <button
            v-if="!status.tunnel.binaries.cloudflare"
            type="button"
            class="primary"
            :disabled="tunnelBusy"
            @click="installTunnelBinary('cloudflare')"
          >
            {{ status.tunnel.phase === 'installing' ? '正在下载 cloudflared…' : '一键下载 cloudflared' }}
          </button>
          <template v-else>
            <button v-if="status.url && status.tunnel.phase !== 'running'" type="button" class="primary" :disabled="tunnelBusy" @click="startTunnel">
              {{ status.tunnel.phase === 'starting' ? '正在开启穿透…' : '开启公网穿透' }}
            </button>
            <button v-else-if="status.tunnel.phase === 'running'" type="button" :disabled="busy" @click="stopTunnel">关闭穿透</button>
            <button v-if="!status.url" type="button" class="primary" :disabled="tunnelBusy" @click="saveTunnelConfig">
              保存为默认方式
            </button>
          </template>
        </div>
      </template>

      <div v-if="tunnelCheck" class="tunnel-check-box" :class="{ ok: tunnelCheck.ok, fail: !tunnelCheck.checking && !tunnelCheck.ok }">
        <div class="tunnel-check-head">
          <strong>
            {{ tunnelCheck.checking ? '⏳' : (tunnelCheck.ok ? '✓' : '✕') }} {{ tunnelCheck.summary }}
          </strong>
          <small v-if="!tunnelCheck.checking">{{ formatCheckTime(tunnelCheck.checkedAt) }}</small>
        </div>
        <div v-if="tunnelCheck.targetUrl" class="tunnel-preview">
          <span>检测地址：</span>
          <code>{{ tunnelCheck.targetUrl }}</code>
        </div>
        <ul v-if="tunnelCheck.items.length" class="tunnel-check-list">
          <li v-for="item in tunnelCheck.items" :key="item.key" class="tunnel-check-item" :class="{ ok: item.ok, fail: !item.ok }">
            <span class="tunnel-check-icon">{{ item.ok ? '✓' : '✕' }}</span>
            <span class="tunnel-check-label">{{ item.label }}</span>
            <span class="tunnel-check-detail">{{ item.detail }}</span>
          </li>
        </ul>
        <small v-if="tunnelCheck.hint" class="tunnel-check-hint">{{ tunnelCheck.hint }}</small>
      </div>

      <small v-if="configSavedNotice" style="color: var(--color-success, #10b981);">{{ configSavedNotice }}</small>
      <small v-else-if="status.tunnel.note" style="color: var(--color-text-secondary);">{{ status.tunnel.note }}</small>
      <div v-if="status.tunnel.error" role="alert" class="tip-banner tip-banner--error">
        <span>{{ status.tunnel.error }}</span>
      </div>
    </section>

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
