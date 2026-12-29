<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import qr from 'qrcode-generator'
import type { EngineOption, Workspace } from '@shared/agent'
import type { MobileCommand, MobileStatus } from '@shared/agentMobile'

const props = defineProps<{ spaces: Workspace[]; engines: EngineOption[] }>()
const status = ref<MobileStatus>()
const host = ref('')
const spaces = ref<string[]>([])
const error = ref('')
const busy = ref(false)
const copiedUrl = ref(false)
const copiedCode = ref(false)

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

function platformLabel(platform: string) {
  if (platform === 'android') return 'Android'
  if (platform === 'ios') return 'iOS'
  if (platform === 'web') return '浏览器'
  return ''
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
  if (busy.value) return
  busy.value = true
  try {
    if (!window.api) throw Error('请在桌面客户端开启手机访问')
    const s = await window.api.agents.mobile(command)
    status.value = s
    if (!s.hosts.some(h => h.id === host.value)) host.value = s.hosts[0]?.id ?? ''
    if (s.url) spaces.value = s.spaces
    if (command.action !== 'status') error.value = ''
  } catch (e) { error.value = String(e) }
  finally { busy.value = false }
}

function start() {
  void control({ action: 'start', host: host.value, spaces: [...spaces.value],
    engines: props.engines.filter(e => e.available).map(({ id, name }) => ({ id, name })) })
}

let timer: number
onMounted(() => {
  void control({ action: 'status' })
  timer = window.setInterval(() => control({ action: 'status' }), 1500)
})
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <article>
    <header><h1>手机访问</h1><span class="badge">{{ status?.url ? '服务已开启' : '服务已关闭' }}</span></header>
    <p role="alert" v-if="error">{{ error }}</p>
    <p>可通过 <strong>Moyu Agent 手机 App</strong>（扫码或输入地址 + 6 位配对码）或手机浏览器连接，查看授权空间内的全部对话、任务与输出，并进行审批和控制。已授权设备会保留配对状态，关闭服务或重启应用后可自动重连，直到手动撤销。</p>
    <form v-if="status && !status.url" @submit.prevent="start">
      <label>监听地址
        <select v-model="host" required>
          <option v-for="h in status.hosts" :key="h.id" :value="h.id">{{ h.name }}</option>
        </select>
      </label>
      <p v-if="!status.hosts.length">没有可用的内网 IPv4 地址，请连接 Wi-Fi 或 Tailscale。</p>
      <p>外出访问请在两端连接同一 Tailscale 网络，并选择 Tailscale 网卡。普通局域网使用明文 HTTP，仅限可信网络，请勿映射公网端口。</p>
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
        <button @click="control({ action: 'stop' })">关闭服务</button>
      </header>
      <p>主机名 · {{ status.hostName }} · 已共享 {{ spaces.length ? props.spaces.filter(s => spaces.includes(s.id)).map(s => s.name).join('、') : '全部工作空间（含后续新建）' }}</p>
      <div class="columns">
        <img v-if="image" :src="image" alt="一次性配对二维码" width="220">
        <section>
          <h2>{{ image ? '扫码或输入配对码连接' : '配对码已使用或过期' }}</h2>
          <div v-if="status.pairCode" class="row" style="margin: 0.75rem 0;">
            <strong style="font-size: 1.75rem; letter-spacing: 0.14em; font-variant-numeric: tabular-nums;">{{ formattedCode }}</strong>
            <button type="button" @click="copyText(status.pairCode, 'code')">{{ copiedCode ? '已复制' : '复制' }}</button>
          </div>
          <p>二维码与 6 位配对码两分钟内有效（一次使用或输错 5 次后失效）。扫码或输入配对码后将自动完成授权，可在下方随时撤销设备。</p>
          <button @click="control({ action: 'refresh' })">刷新配对码</button>
        </section>
      </div>
      <h2>配对设备 · {{ status.devices.length }}</h2>
      <p v-if="!status.devices.length">暂无已配对设备。</p>
      <header v-for="d in status.devices" :key="d.id">
        <div>
          <strong>{{ d.name }} <span v-if="platformLabel(d.platform)" class="badge">{{ platformLabel(d.platform) }}</span></strong>
          <small>{{ d.id }} · {{ d.ip }}</small>
        </div>
        <div class="row">
          <button class="primary" v-if="d.pending" @click="control({ action: 'approve', id: d.id })">允许访问</button>
          <span v-else>{{ d.online ? '在线' : '离线' }}</span>
          <button @click="control({ action: 'revoke', id: d.id })">{{ d.pending ? '拒绝' : '撤销授权' }}</button>
        </div>
      </header>
    </template>
  </article>
</template>
