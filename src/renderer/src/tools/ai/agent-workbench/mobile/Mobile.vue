<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { AgentModel, ModelChoice } from '../../../../../../shared/agent'
import { supportsModelChoice } from '../../../../../../shared/agentModels'
import type { MobileAttachment, MobileDecide, MobileDecideAction, MobileDetail, MobileJob, MobileQuotaWindow, MobileSend, MobileSetModel, MobileState, MobileStep, MobileSubscriptionQuota } from '../../../../../../shared/agentMobile'
import { labels } from '../labels'

const MOBILE_PREFS_KEY = 'mobile-chat-prefs-v1'
interface MobilePrefs {
  space?: string
  project?: number
  team?: string
  role?: number
  engine?: string
  task?: boolean
  modelChoices?: Record<string, ModelChoice | null>
}
function loadMobilePrefs(): MobilePrefs {
  try {
    const raw = localStorage.getItem(MOBILE_PREFS_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? (parsed as MobilePrefs) : {}
  } catch {
    return {}
  }
}
function saveMobilePrefs(prefs: MobilePrefs) {
  try {
    localStorage.setItem(MOBILE_PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // ignore storage errors
  }
}

const savedPrefs = loadMobilePrefs()
const hasSavedProject = typeof savedPrefs.project === 'number'
let prefsHydrated = false

const state = ref<MobileState>()
const detail = ref<MobileDetail>()
const online = ref(false)
const notice = ref('正在连接电脑…')
const error = ref('')
const space = ref(typeof savedPrefs.space === 'string' ? savedPrefs.space : '')
const project = ref(hasSavedProject ? savedPrefs.project! : -1)
const selected = ref('')
const team = ref(typeof savedPrefs.team === 'string' ? savedPrefs.team : '')
const role = ref(typeof savedPrefs.role === 'number' && savedPrefs.role >= 0 ? savedPrefs.role : 0)
const roleManuallyPicked = ref(false)
const engine = ref(typeof savedPrefs.engine === 'string' ? savedPrefs.engine : '')
const task = ref(Boolean(savedPrefs.task))
const setupChoices = ref<Record<string, ModelChoice | null>>(
  savedPrefs.modelChoices && typeof savedPrefs.modelChoices === 'object' ? { ...savedPrefs.modelChoices } : {}
)
const drafts = ref<Record<string, string>>({})
const draftKey = computed(() => selected.value || space.value + (task.value ? ':task' : ':chat'))
const message = computed({
  get: () => drafts.value[draftKey.value] ?? '',
  set: value => { drafts.value[draftKey.value] = value }
})

interface PendingUpload {
  localId: string
  name: string
  size: number
  mime: string
  file: File
  previewUrl?: string
  status: 'uploading' | 'ready' | 'error'
  error?: string
  attachment?: MobileAttachment
}
const MAX_ATTACHMENTS = 5
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024
const IMAGE_EXT_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  heic: 'image/heic',
  heif: 'image/heif',
  avif: 'image/avif'
}
function inferFileMime(file: File): string {
  if (file.type && file.type !== 'application/octet-stream') return file.type
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return IMAGE_EXT_MIME[ext] || file.type || 'application/octet-stream'
}
const fileInput = ref<HTMLInputElement>()
const pendingUploadsMap = ref<Record<string, PendingUpload[]>>({})
const currentUploads = computed(() => pendingUploadsMap.value[draftKey.value] ?? [])
const hasUploading = computed(() => currentUploads.value.some(item => item.status === 'uploading'))
const readyAttachments = computed(() =>
  currentUploads.value
    .filter((item): item is PendingUpload & { attachment: MobileAttachment } => item.status === 'ready' && Boolean(item.attachment))
    .map(item => item.attachment)
)
let pendingSendDraftKey = ''
let uploadSeq = 0

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function revokePreview(item: PendingUpload) {
  if (item.previewUrl) {
    try { URL.revokeObjectURL(item.previewUrl) } catch { /* ignore */ }
  }
}

function clearDraftUploads(key: string) {
  const list = pendingUploadsMap.value[key]
  if (!list?.length) return
  list.forEach(revokePreview)
  delete pendingUploadsMap.value[key]
}

function removeUpload(localId: string) {
  const key = draftKey.value
  const list = pendingUploadsMap.value[key]
  if (!list) return
  const target = list.find(item => item.localId === localId)
  if (target) revokePreview(target)
  const next = list.filter(item => item.localId !== localId)
  if (next.length) pendingUploadsMap.value[key] = next
  else delete pendingUploadsMap.value[key]
}

function retryUpload(localId: string) {
  if (!online.value || sending.value) return
  const key = draftKey.value
  const target = pendingUploadsMap.value[key]?.find(item => item.localId === localId)
  if (!target || target.status === 'uploading') return
  target.status = 'uploading'
  target.error = undefined
  error.value = ''
  void uploadSingleFile(key, target, target.file)
}

function pickFiles() {
  if (!online.value || sending.value) return
  fileInput.value?.click()
}

async function uploadSingleFile(key: string, entry: PendingUpload, file: File) {
  try {
    if (!token) throw Error('设备未授权，请重新配对')
    const fileName = entry.name || 'image.png'
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-File-Name': encodeURIComponent(fileName),
        'Content-Type': entry.mime || 'application/octet-stream'
      },
      body: file
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || !data?.ok || !data?.file) {
      throw Error(typeof data?.error === 'string' ? data.error : `上传失败（${res.status}）`)
    }
    const list = pendingUploadsMap.value[key]
    const target = list?.find(item => item.localId === entry.localId)
    if (!target) return
    target.status = 'ready'
    target.attachment = data.file as MobileAttachment
    target.error = undefined
  } catch (e) {
    const list = pendingUploadsMap.value[key]
    const target = list?.find(item => item.localId === entry.localId)
    if (!target) return
    target.status = 'error'
    target.error = e instanceof Error ? e.message : '上传失败'
    error.value = `${entry.name}：${target.error}`
  }
}

function enqueueFiles(files: File[]) {
  if (!files.length) return
  const key = draftKey.value
  const list = pendingUploadsMap.value[key] ?? []
  const remain = MAX_ATTACHMENTS - list.length
  if (remain <= 0) {
    error.value = `单条消息最多上传 ${MAX_ATTACHMENTS} 个文件`
    return
  }
  error.value = ''
  const accepted = files.slice(0, remain)
  if (files.length > remain) {
    error.value = `最多附带 ${MAX_ATTACHMENTS} 个文件，已忽略超出部分`
  }
  const nextList = [...list]
  for (const file of accepted) {
    const mime = inferFileMime(file)
    const fallbackExt = mime.startsWith('image/') ? mime.split('/')[1]?.replace('jpeg', 'jpg') || 'png' : 'bin'
    const name = file.name || `upload-${Date.now()}.${fallbackExt}`
    if (file.size === 0) {
      error.value = `${name} 为空文件，已跳过`
      continue
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      error.value = `${name} 超过 20 MB 限制，已跳过`
      continue
    }
    const entry: PendingUpload = {
      localId: `up-${Date.now()}-${++uploadSeq}`,
      name,
      size: file.size,
      mime,
      file,
      previewUrl: mime.startsWith('image/') ? URL.createObjectURL(file) : undefined,
      status: 'uploading'
    }
    nextList.push(entry)
    void uploadSingleFile(key, entry, file)
  }
  pendingUploadsMap.value[key] = nextList
}

function onFilesSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  input.value = ''
  enqueueFiles(files)
}

function onComposePaste(event: ClipboardEvent) {
  if (!online.value || sending.value) return
  const items = Array.from(event.clipboardData?.items ?? [])
  const files = items
    .filter(item => item.kind === 'file')
    .map(item => item.getAsFile())
    .filter((f): f is File => Boolean(f))
  if (!files.length) return
  event.preventDefault()
  enqueueFiles(files)
}
interface MobileNotifyItem {
  id?: string
  title: string
  body: string
  taskId: string
  spaceId?: string
  status?: string
  isChat?: boolean
  at?: number
  replay?: boolean
}

const sending = ref(false)
const deciding = ref(false)
const progressOpen = ref(false)
const toastNotify = ref<MobileNotifyItem>()
const unreadNotifies = ref<MobileNotifyItem[]>([])
const notifySoundEnabled = ref(localStorage.getItem('mobile-notify-sound') !== '0')
const extraUnreadCount = computed(() => Math.max(0, unreadNotifies.value.length - (toastNotify.value ? 1 : 0)))
let toastNotifyTimer: number | undefined
const seenNotifyIds = new Set<string>()
let audioCtx: AudioContext | undefined
let lastSoundAt = 0
const BASE_TITLE = 'Agent 工作台'
const drawer = ref<HTMLDialogElement>()
const quotaDialog = ref<HTMLDialogElement>()
const modelDialog = ref<HTMLDialogElement>()
const thread = ref<HTMLElement>()
const modelDialogEngine = ref('')
const modelDialogModel = ref('')
const modelDialogEffort = ref('')
const modelSaving = ref(false)
const requestedCatalogs = new Set<string>()
const pinned = ref(true)
const nowTs = ref(Date.now())
let nowTimer: number | undefined
const subscriptions = computed<MobileSubscriptionQuota[]>(() => state.value?.subscriptions ?? [])
const quotaRefreshing = computed(() => subscriptions.value.some(s => s.loading))
const lowestQuota = computed<number | null>(() => {
  let min: number | null = null
  for (const item of subscriptions.value) {
    for (const w of item.windows) {
      if (w.resetsAt && w.resetsAt <= nowTs.value) continue
      if (min === null || w.remaining < min) min = w.remaining
    }
  }
  return min
})
const quotaAlerts = computed(() =>
  subscriptions.value.flatMap(item =>
    item.windows
      .filter(w => w.remaining < 20 && (!w.resetsAt || w.resetsAt > nowTs.value))
      .map(w => ({ ...w, id: item.id, name: item.name }))
  )
)
const dismissedQuotaSig = ref('')
const currentQuotaSig = computed(() =>
  quotaAlerts.value.map(w => `${w.id}:${w.label}:${w.remaining > 0 ? 1 : 0}`).join('|')
)
const visibleQuotaAlerts = computed(() =>
  quotaAlerts.value.length && dismissedQuotaSig.value !== currentQuotaSig.value ? quotaAlerts.value : []
)
const percentFmt = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
const resetTimeFmt = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
function formatPercent(value: number) {
  return percentFmt.format(value)
}
function formatResetTime(ts?: number) {
  return ts ? resetTimeFmt.format(ts) : ''
}
function dismissQuotaAlert() {
  dismissedQuotaSig.value = currentQuotaSig.value
}
function refreshQuota() {
  dismissedQuotaSig.value = ''
  if (!online.value || socket?.readyState !== WebSocket.OPEN) return
  socket.send(JSON.stringify({ type: 'quota:refresh' }))
}
function onQuotaDialogClick(event: MouseEvent) {
  if (event.target === quotaDialog.value) quotaDialog.value?.close()
}
const historyList = computed(() => state.value?.jobs.filter(j => j.space === space.value) ?? [])
const job = computed(() => historyList.value.find(j => j.id === selected.value))
const currentSpace = computed(() => state.value?.spaces.find(s => s.id === space.value))
const projects = computed(() => currentSpace.value?.projects ?? [])
const roster = computed(() => state.value?.teams.find(t => t.id === team.value))
const catalogs = computed<Record<string, AgentModel[]>>(() => state.value?.catalogs ?? {})
const catalogLoading = computed<Record<string, boolean>>(() => state.value?.catalogLoading ?? {})

function engineLabel(engineId?: string) {
  if (!engineId) return ''
  return state.value?.engines.find(e => e.id === engineId)?.name ?? engineId
}
function modelDisplayName(engineId?: string, modelId?: string) {
  if (!modelId) return ''
  if (engineId) {
    const list = catalogs.value[engineId]
    const found = list?.find(m => m.id === modelId)
    if (found?.name) return found.name
    if (engineId === 'agy') {
      const stripped = modelId.replace(/-(low|medium|high|xhigh|max|ultra)$/i, '')
      if (stripped !== modelId) {
        const base = list?.find(m => m.id === stripped)
        if (base?.name) return base.name
      }
    }
  }
  return modelId
}
function formatChoiceLabel(engineId?: string, choice?: ModelChoice | null) {
  if (choice?.model) {
    const name = modelDisplayName(engineId, choice.model)
    return choice.effort ? `${name} · ${choice.effort}` : name
  }
  if (engineId && supportsModelChoice(engineId)) return 'CLI 默认模型'
  return ''
}
function requestCatalog(engineId?: string, force = false) {
  if (!online.value || socket?.readyState !== WebSocket.OPEN) return
  if (engineId && !supportsModelChoice(engineId)) return
  if (!force && engineId) {
    if ((catalogs.value[engineId]?.length ?? 0) > 0 || catalogLoading.value[engineId] || requestedCatalogs.has(engineId)) return
    requestedCatalogs.add(engineId)
  }
  socket.send(JSON.stringify({ type: 'model:catalog', ...(engineId ? { engine: engineId } : {}), force }))
}

const setupEffectiveEngine = computed(() => engine.value || roster.value?.roleEngines?.[role.value] || '')
const setupSupportsModel = computed(() => supportsModelChoice(setupEffectiveEngine.value))
const setupModels = computed(() => catalogs.value[setupEffectiveEngine.value] ?? [])
const setupCatalogLoading = computed(() => Boolean(catalogLoading.value[setupEffectiveEngine.value]))
const setupRoleDefaultChoice = computed(() =>
  !engine.value || engine.value === roster.value?.roleEngines?.[role.value]
    ? roster.value?.roleChoices?.[role.value]
    : undefined
)
const hasSetupChoiceOverride = computed(() =>
  Boolean(setupEffectiveEngine.value) && Object.prototype.hasOwnProperty.call(setupChoices.value, setupEffectiveEngine.value)
)
const setupActiveChoice = computed<ModelChoice | undefined>(() => {
  if (!setupSupportsModel.value) return undefined
  if (hasSetupChoiceOverride.value) return setupChoices.value[setupEffectiveEngine.value] ?? undefined
  return setupRoleDefaultChoice.value
})
const setupSelectedModel = computed(() =>
  setupModels.value.find(m => m.id === setupActiveChoice.value?.model)
)
const setupEffectiveSummary = computed(() => {
  const eng = setupEffectiveEngine.value
  if (!eng) return ''
  const engName = engineLabel(eng)
  const choiceText = formatChoiceLabel(eng, setupActiveChoice.value)
  return choiceText ? `${engName} · ${choiceText}` : engName
})

function onSetupModelChange(event: Event) {
  const eng = setupEffectiveEngine.value
  if (!eng) return
  const model = (event.target as HTMLSelectElement).value
  if (!model) {
    setupChoices.value = { ...setupChoices.value, [eng]: null }
    return
  }
  const item = setupModels.value.find(m => m.id === model)
  const effort = eng === 'agy' ? item?.efforts[0] : undefined
  setupChoices.value = { ...setupChoices.value, [eng]: effort ? { model, effort } : { model } }
}
function onSetupEffortChange(event: Event) {
  const eng = setupEffectiveEngine.value
  const current = setupActiveChoice.value
  if (!eng || !current?.model) return
  const effort = (event.target as HTMLSelectElement).value || undefined
  setupChoices.value = {
    ...setupChoices.value,
    [eng]: effort ? { model: current.model, effort } : { model: current.model }
  }
}

const activeDetailRole = computed(() => job.value?.chatRole != null ? job.value.chatRole : role.value)
const detailRoleName = computed(() => detail.value?.roles[activeDetailRole.value] ?? '')
const detailRoleEngine = computed(() => detail.value?.roleEngines?.[activeDetailRole.value] ?? '')
const detailRoleChoice = computed(() => detail.value?.roleChoices?.[activeDetailRole.value])
const detailRoleEngineName = computed(() => engineLabel(detailRoleEngine.value))
const detailRoleModelText = computed(() => formatChoiceLabel(detailRoleEngine.value, detailRoleChoice.value))
const detailNeedsCli = computed(() =>
  Boolean(detail.value && detail.value.directProject != null && !detail.value.roleReadOnly?.[activeDetailRole.value])
)

function normalizeQuotaToken(text?: string) {
  return (text ?? '')
    .toLowerCase()
    .replace(/\((low|medium|high|xhigh|max|ultra)\)/gi, '')
    .replace(/[-_\s]+(low|medium|high|xhigh|max|ultra)$/i, '')
    .replace(/[-_./()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function resolveLastTurnModel(engineId: string, roleIdx = activeDetailRole.value) {
  const turns = detail.value?.turns
  if (!turns?.length || !engineId) return ''
  for (let i = turns.length - 1; i >= 0; i--) {
    const t = turns[i]
    if (t.role === roleIdx && t.engine === engineId && t.model) return t.model
  }
  return ''
}

const activeQuotaRole = computed(() => {
  if (job.value?.chatRole != null) return job.value.chatRole
  if (roleManuallyPicked.value) return role.value
  const firstRunning = runningStepItems.value[0]
  if (firstRunning) {
    const stepRole = detail.value?.steps[firstRunning.index]?.role
    if (typeof stepRole === 'number') return stepRole
  }
  const lastTurn = detail.value?.turns[detail.value.turns.length - 1]
  if (lastTurn && typeof lastTurn.role === 'number') return lastTurn.role
  return role.value
})

const activeQuotaContext = computed(() => {
  if (selected.value) {
    if (!detail.value) {
      return { engineId: '', modelId: '', modelName: '' }
    }
    const roleIdx = activeQuotaRole.value
    const engineId = detail.value.roleEngines?.[roleIdx] ?? ''
    const modelId = detail.value.roleChoices?.[roleIdx]?.model
      || resolveLastTurnModel(engineId, roleIdx)
      || catalogs.value[engineId]?.find(m => m.default)?.id
      || ''
    return {
      engineId,
      modelId,
      modelName: modelDisplayName(engineId, modelId)
    }
  }
  if (!task.value) {
    const engineId = setupEffectiveEngine.value
    const modelId = setupActiveChoice.value?.model
      || setupModels.value.find(m => m.default)?.id
      || ''
    return {
      engineId,
      modelId,
      modelName: modelDisplayName(engineId, modelId)
    }
  }
  const engineId = roster.value?.roleEngines?.[0] || ''
  const modelId = roster.value?.roleChoices?.[0]?.model
    || catalogs.value[engineId]?.find(m => m.default)?.id
    || ''
  return {
    engineId,
    modelId,
    modelName: modelDisplayName(engineId, modelId)
  }
})

function windowMatchesModel(subId: string, win: MobileQuotaWindow, modelId: string, modelName: string): boolean {
  if (subId === 'codex') return true
  if (subId !== 'agy') return true
  const normId = normalizeQuotaToken(modelId)
  const normName = normalizeQuotaToken(modelName)
  if (!normId && !normName) return true

  if (win.models?.length) {
    for (const candidate of win.models) {
      const normCandidate = normalizeQuotaToken(candidate)
      if (!normCandidate) continue
      if (
        (normName && (normCandidate === normName || normName.includes(normCandidate) || normCandidate.includes(normName)))
        || (normId && (normCandidate === normId || normId.includes(normCandidate) || normCandidate.includes(normId)))
      ) {
        return true
      }
    }
  }

  const groupText = normalizeQuotaToken(win.group || win.label)
  const target = `${normId} ${normName}`.trim()
  if (/\b(claude|gpt|openai|o1|o3|o4|sonnet|opus|haiku)\b/.test(target)) {
    return groupText.includes('claude') || groupText.includes('gpt')
  }
  if (/\b(gemini|orchestrator|neon|carbon|helium|hydrogen)\b/.test(target)) {
    return groupText.includes('gemini')
  }
  return false
}

function shortEnginePillLabel(engineId: string) {
  if (engineId === 'claude') return 'Claude'
  if (engineId === 'workbuddy') return 'CodeBuddy'
  if (engineId === 'opencode') return 'OpenCode'
  if (engineId === 'gemini') return 'Gemini'
  const cleaned = engineLabel(engineId).replace(/\s*·\s*CLI$/i, '').trim() || engineId
  return cleaned.length > 10 ? cleaned.slice(0, 10) : cleaned
}

function shortQuotaPillLabel(sub: MobileSubscriptionQuota, matchedWin: MobileQuotaWindow | undefined, modelId: string, modelName: string) {
  if (sub.id === 'codex') return 'Codex'
  const group = matchedWin?.group?.trim() || ''
  const target = `${modelId} ${modelName}`.toLowerCase()
  if (group) {
    if (/gemini/i.test(group)) return 'Gemini'
    if (/claude/i.test(group) && /gpt/i.test(group)) {
      if (target.includes('claude') || target.includes('sonnet') || target.includes('opus') || target.includes('haiku')) return 'Claude'
      if (target.includes('gpt') || target.includes('openai')) return 'GPT'
      return 'Claude/GPT'
    }
    return group.length > 10 ? group.slice(0, 10) : group
  }
  if (target.includes('claude') || target.includes('sonnet') || target.includes('opus') || target.includes('haiku')) return 'Claude'
  if (target.includes('gemini') || target.includes('orchestrator')) return 'Gemini'
  return 'AGY'
}

function isCurrentQuotaSub(sub: MobileSubscriptionQuota) {
  return Boolean(activeQuotaContext.value.engineId && sub.id === activeQuotaContext.value.engineId)
}

function isCurrentQuotaWindow(sub: MobileSubscriptionQuota, win: MobileQuotaWindow) {
  if (!isCurrentQuotaSub(sub)) return false
  const { modelId, modelName } = activeQuotaContext.value
  return windowMatchesModel(sub.id, win, modelId, modelName)
}

const orderedSubscriptions = computed(() => {
  const engineId = activeQuotaContext.value.engineId
  if (!engineId) return subscriptions.value
  return [...subscriptions.value].sort((a, b) => {
    const aCurrent = a.id === engineId ? 0 : 1
    const bCurrent = b.id === engineId ? 0 : 1
    return aCurrent - bCurrent
  })
})

const headerQuota = computed(() => {
  const { engineId, modelId, modelName } = activeQuotaContext.value
  const matchedSub = engineId ? subscriptions.value.find(s => s.id === engineId) : undefined
  if (matchedSub) {
    const activeWindows = matchedSub.windows.filter(w => !w.resetsAt || w.resetsAt > nowTs.value)
    const modelWindows = activeWindows.filter(w => windowMatchesModel(matchedSub.id, w, modelId, modelName))
    const pool = modelWindows.length ? modelWindows : activeWindows
    let minWin: MobileQuotaWindow | undefined
    for (const w of pool) {
      if (!minWin || w.remaining < minWin.remaining) minWin = w
    }
    const label = shortQuotaPillLabel(matchedSub, minWin, modelId, modelName)
    const remaining = minWin ? minWin.remaining : null
    const subject = modelName || matchedSub.name
    const title = remaining !== null
      ? `当前模型（${subject}）剩余额度 ${formatPercent(remaining)}%（${minWin!.label}），点击查看全部额度`
      : matchedSub.loading
        ? `正在查询 ${subject} 的剩余额度…`
        : `${subject} 暂无可用额度数据，点击查看全部额度`
    return {
      label,
      remaining,
      loading: Boolean(matchedSub.loading),
      low: remaining !== null && remaining < 20,
      matchedCurrent: true,
      unsupported: false,
      title
    }
  }

  if (engineId) {
    const engineText = engineLabel(engineId)
    return {
      label: shortEnginePillLabel(engineId),
      remaining: null,
      loading: false,
      low: false,
      matchedCurrent: false,
      unsupported: true,
      title: `当前使用的 ${engineText} 暂无订阅额度统计，点击查看全部订阅额度`
    }
  }

  const remaining = lowestQuota.value
  const title = remaining !== null
    ? `订阅剩余额度最低 ${formatPercent(remaining)}%，点击查看详情`
    : '查看订阅剩余额度'
  return {
    label: '额度',
    remaining,
    loading: quotaRefreshing.value,
    low: remaining !== null && remaining < 20,
    matchedCurrent: false,
    unsupported: false,
    title
  }
})

const quotaDialogContextText = computed(() => {
  const { engineId, modelName } = activeQuotaContext.value
  if (!engineId) return ''
  const engineText = engineLabel(engineId)
  const matched = subscriptions.value.some(s => s.id === engineId)
  if (matched) {
    return modelName ? `当前使用：${engineText} · ${modelName}` : `当前使用：${engineText}`
  }
  return `当前使用：${engineText}（该 Agent 暂无订阅额度统计）`
})
const modelDialogSupportsModel = computed(() => supportsModelChoice(modelDialogEngine.value))
const modelDialogModels = computed(() => catalogs.value[modelDialogEngine.value] ?? [])
const modelDialogCatalogLoading = computed(() => Boolean(catalogLoading.value[modelDialogEngine.value]))
const modelDialogSelectedModel = computed(() =>
  modelDialogModels.value.find(m => m.id === modelDialogModel.value)
)

function openModelDialog() {
  if (!detail.value || !job.value || running.value || !online.value) return
  modelDialogEngine.value = detailRoleEngine.value || state.value?.engines[0]?.id || ''
  modelDialogModel.value = detailRoleChoice.value?.model ?? ''
  modelDialogEffort.value = detailRoleChoice.value?.effort ?? ''
  error.value = ''
  if (supportsModelChoice(modelDialogEngine.value)) {
    requestCatalog(modelDialogEngine.value, false)
  }
  modelDialog.value?.showModal()
}
function onModelDialogClick(event: MouseEvent) {
  if (event.target === modelDialog.value && !modelSaving.value) modelDialog.value?.close()
}
function onModelDialogEngineChange() {
  if (modelDialogEngine.value === detailRoleEngine.value) {
    modelDialogModel.value = detailRoleChoice.value?.model ?? ''
    modelDialogEffort.value = detailRoleChoice.value?.effort ?? ''
  } else {
    modelDialogModel.value = ''
    modelDialogEffort.value = ''
  }
  if (supportsModelChoice(modelDialogEngine.value)) {
    requestCatalog(modelDialogEngine.value, false)
  }
}
function onModelDialogModelChange() {
  const item = modelDialogModels.value.find(m => m.id === modelDialogModel.value)
  if (!modelDialogModel.value) {
    modelDialogEffort.value = ''
  } else if (modelDialogEngine.value === 'agy') {
    modelDialogEffort.value = item?.efforts[0] ?? ''
  } else if (modelDialogEffort.value && !item?.efforts.includes(modelDialogEffort.value)) {
    modelDialogEffort.value = ''
  }
}
function saveSessionModel() {
  if (!online.value || modelSaving.value || !detail.value || !job.value || socket?.readyState !== WebSocket.OPEN) return
  const targetEngine = modelDialogEngine.value
  if (!targetEngine) return
  const choice: ModelChoice | null = supportsModelChoice(targetEngine)
    ? (modelDialogModel.value
        ? {
            model: modelDialogModel.value,
            ...(modelDialogEffort.value ? { effort: modelDialogEffort.value } : {})
          }
        : null)
    : null
  const payload: MobileSetModel = {
    type: 'model:set',
    job: job.value.id,
    role: activeDetailRole.value,
    engine: targetEngine,
    choice
  }
  modelSaving.value = true
  error.value = ''
  socket.send(JSON.stringify(payload))
}
const running = computed(() => Boolean(job.value && ['planning', 'executing', 'reviewing', 'chatting'].includes(job.value.phase)))
const queued = computed(() => job.value?.phase === 'queued')
const paused = computed(() => job.value?.phase === 'paused')
const waitingDecision = computed(() => Boolean(job.value && ['approval', 'checkpoint', 'acceptance', 'question'].includes(job.value.phase)))
const finished = computed(() => Boolean(job.value && ['done', 'cancelled'].includes(job.value.phase)))
const failedJob = computed(() => job.value?.phase === 'failed')
const roles = computed(() => detail.value?.roles ?? roster.value?.roles ?? [])
const title = computed(() => currentSpace.value?.name)
const stageLabels: Record<string, string> = {
  planning: '规划阶段',
  executing: '执行阶段',
  reviewing: '复核阶段'
}
const stepStatusLabels: Record<string, string> = {
  pending: '等待中',
  running: '运行中',
  done: '已完成',
  failed: '失败'
}

const activeSet = computed(() => new Set(detail.value?.activeSteps ?? []))
function stepStatus(step: MobileStep, index: number): 'pending' | 'running' | 'done' | 'failed' {
  if (step.status) return step.status
  if (step.result != null) return 'done'
  if (activeSet.value.has(index)) return 'running'
  return 'pending'
}

const stepStats = computed(() => {
  const list = detail.value?.steps ?? []
  let done = 0
  let run = 0
  let fail = 0
  list.forEach((s, i) => {
    const st = stepStatus(s, i)
    if (st === 'done') done++
    else if (st === 'running') run++
    else if (st === 'failed') fail++
  })
  const total = list.length
  const pending = Math.max(0, total - done - run - fail)
  const pctDone = total ? Math.round((done / total) * 100) : 0
  const pctRun = total ? Math.round((run / total) * 100) : 0
  const pctFail = total ? Math.round((fail / total) * 100) : 0
  return { total, done, running: run, failed: fail, pending, pctDone, pctRun, pctFail }
})

const runningStepItems = computed(() => {
  const list = detail.value?.steps ?? []
  const outputs = detail.value?.stepOutputs ?? {}
  const items: { index: number; roleName: string; task: string; output: string }[] = []
  list.forEach((s, i) => {
    if (stepStatus(s, i) === 'running' || activeSet.value.has(i)) {
      items.push({
        index: i,
        roleName: detail.value?.roles[s.role] ?? `角色 ${s.role + 1}`,
        task: s.task,
        output: outputs[i] ?? ''
      })
    }
  })
  return items
})

const hasSplitOutputs = computed(() => runningStepItems.value.some(item => item.output.length > 0))

const streamingTurnIndex = computed(() => {
  if (!running.value || hasSplitOutputs.value) return -1
  const turns = detail.value?.turns
  if (!turns?.length) return -1
  const lastIndex = turns.length - 1
  const last = turns[lastIndex]
  return last.answer == null && !last.error ? lastIndex : -1
})

const hasComposeContent = computed(() => Boolean(message.value.trim() || readyAttachments.value.length))
const canSubmitMessage = computed(() =>
  online.value &&
  Boolean(space.value) &&
  !sending.value &&
  !hasUploading.value &&
  hasComposeContent.value &&
  (selected.value ? Boolean(detail.value) : Boolean(roles.value.length))
)

const hasProgressDock = computed(() =>
  Boolean(
    selected.value &&
    detail.value &&
    job.value &&
    job.value.chatRole == null &&
    (stepStats.value.total > 0 || running.value || paused.value || waitingDecision.value || failedJob.value)
  )
)

const progressSummary = computed(() => {
  if (!detail.value || !job.value) return ''
  const runItems = runningStepItems.value
  if (runItems.length === 1) {
    return `进行中 #${runItems[0].index + 1} · ${runItems[0].roleName}：${runItems[0].task}`
  }
  if (runItems.length > 1) {
    const nums = runItems.map(item => `#${item.index + 1}`).join('、')
    return `并行执行 ${runItems.length} 步（${nums}）`
  }
  if (stepStats.value.failed > 0) {
    return `${stepStats.value.failed} 步失败 · 已完成 ${stepStats.value.done}/${stepStats.value.total}`
  }
  if (stepStats.value.total > 0 && stepStats.value.done === stepStats.value.total) {
    return `已完成全部 ${stepStats.value.total} 步`
  }
  if (detail.value.stage) {
    return stageLabels[detail.value.stage] || detail.value.stage
  }
  return labels[job.value.phase] ?? job.value.phase
})

const headerStatus = computed(() => {
  if (!online.value) return '正在重连…'
  if (!job.value) return '已连接'
  const base = labels[job.value.phase] ?? job.value.phase
  const total = detail.value ? stepStats.value.total : (job.value.stepsTotal ?? 0)
  const done = detail.value ? stepStats.value.done : (job.value.stepsDone ?? 0)
  const run = detail.value ? stepStats.value.running : (job.value.stepsRunning ?? 0)
  if (total > 0) {
    return `${base} · ${done}/${total}${run > 1 ? ` · 并行 ${run}` : ''}`
  }
  return base
})

function historyMeta(j: MobileJob) {
  const parts = [j.chatRole == null ? '任务' : '对话', labels[j.phase] ?? j.phase]
  if (j.stepsTotal) {
    parts.push(`${j.stepsDone ?? 0}/${j.stepsTotal}`)
    if ((j.stepsRunning ?? 0) > 1) parts.push(`并行 ${j.stepsRunning}`)
    if ((j.stepsFailed ?? 0) > 0) parts.push(`失败 ${j.stepsFailed}`)
  }
  parts.push(new Date(j.created).toLocaleDateString())
  return parts.join(' · ')
}

function formatTime(ts?: number) {
  if (!ts) return ''
  const d = new Date(ts)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function escapeHtml(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function renderInline(line: string) {
  return line
    .replace(/`([^`\n]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
}

function renderMarkdown(raw?: string) {
  if (!raw) return ''
  const blocks: string[] = []
  const escaped = escapeHtml(raw).replace(/```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    const label = lang ? `<span class="code-lang">${lang}</span>` : ''
    const html = `<div class="code-wrap">${label}<pre><code>${code.replace(/\n$/, '')}</code></pre></div>`
    const idx = blocks.push(html) - 1
    return `\u0000BLOCK_${idx}\u0000`
  })
  const lines = escaped.split('\n')
  const out: string[] = []
  for (const line of lines) {
    const blockMatch = line.match(/^\u0000BLOCK_(\d+)\u0000$/)
    if (blockMatch) {
      out.push(blocks[Number(blockMatch[1])])
      continue
    }
    const inlineBlock = line.replace(/\u0000BLOCK_(\d+)\u0000/g, (_, idx) => blocks[Number(idx)])
    if (inlineBlock !== line) {
      out.push(inlineBlock)
      continue
    }
    const heading = line.match(/^(#{1,4})\s+(.+)$/)
    if (heading) {
      out.push(`<div class="md-h md-h${heading[1].length}">${renderInline(heading[2])}</div>`)
      continue
    }
    const listItem = line.match(/^\s*([-*]|\d+\.)\s+(.+)$/)
    if (listItem) {
      out.push(`<div class="md-li"><span class="md-bullet">${listItem[1]}</span><span>${renderInline(listItem[2])}</span></div>`)
      continue
    }
    if (!line.trim()) {
      out.push('<div class="md-gap"></div>')
      continue
    }
    out.push(`<div class="md-p">${renderInline(line)}</div>`)
  }
  return out.join('')
}

function decide(action: MobileDecideAction) {
  if (!online.value || deciding.value || !detail.value || !job.value || socket?.readyState !== WebSocket.OPEN) return
  if (action === 'cancel' && !window.confirm('确认取消当前任务吗？')) return
  const payload: MobileDecide = {
    type: 'decide',
    job: job.value.id,
    version: detail.value.version,
    action
  }
  deciding.value = true
  error.value = ''
  socket.send(JSON.stringify(payload))
}

function abortReply() {
  if (!running.value) return
  decide('pause')
}

const HEARTBEAT_INTERVAL = 20_000
const PONG_TIMEOUT = 5_000
const BG_PONG_TIMEOUT = 10_000

let socket: WebSocket | undefined
let retry: number | undefined
let heartbeatTimer: number | undefined
let pongTimer: number | undefined
let pongDeadline = 0
let disposed = false
let pair = location.hash.slice(1)
if (pair) history.replaceState(null, '', location.pathname)
let token = localStorage.getItem('device')

function stopHeartbeat() {
  window.clearInterval(heartbeatTimer)
  heartbeatTimer = undefined
  window.clearTimeout(pongTimer)
  pongTimer = undefined
  pongDeadline = 0
}

function schedulePongTimeout(ws: WebSocket, timeoutMs: number) {
  window.clearTimeout(pongTimer)
  pongDeadline = Date.now() + timeoutMs
  pongTimer = window.setTimeout(() => {
    pongTimer = undefined
    pongDeadline = 0
    if (ws === socket && ws.readyState === WebSocket.OPEN) {
      ws.close()
    }
  }, timeoutMs)
}

function sendPing(ws: WebSocket, requirePong = false) {
  if (ws !== socket || ws.readyState !== WebSocket.OPEN) return
  const timeoutMs = requirePong || !document.hidden ? PONG_TIMEOUT : BG_PONG_TIMEOUT
  if (pongTimer !== undefined) {
    const now = Date.now()
    if (pongDeadline > 0 && now >= pongDeadline) {
      pongTimer = undefined
      pongDeadline = 0
      ws.close()
      return
    }
    if (now + timeoutMs < pongDeadline) {
      schedulePongTimeout(ws, timeoutMs)
    }
    return
  }
  try {
    ws.send(JSON.stringify({ type: 'ping', ts: Date.now() }))
  } catch {
    ws.close()
    return
  }
  schedulePongTimeout(ws, timeoutMs)
}

function startHeartbeat(ws: WebSocket) {
  stopHeartbeat()
  heartbeatTimer = window.setInterval(() => {
    sendPing(ws)
  }, HEARTBEAT_INTERVAL)
}

function bottom(force = false) {
  if (force) pinned.value = true
  if (pinned.value) void nextTick(() => {
    if (thread.value) thread.value.scrollTop = thread.value.scrollHeight
  })
}
function onScroll() {
  if (!thread.value) return
  pinned.value = thread.value.scrollHeight - thread.value.clientHeight - thread.value.scrollTop < 96
}
function onViewportResize() {
  const viewport = window.visualViewport
  const style = document.documentElement.style
  if (viewport?.scale === 1) {
    style.setProperty('--mobile-visible-height', viewport.height + 'px')
  } else {
    style.removeProperty('--mobile-visible-height')
  }
  if (pinned.value) bottom()
}
function ensureConnected() {
  if (disposed || (!token && !pair)) return
  if (!socket || socket.readyState === WebSocket.CLOSED || socket.readyState === WebSocket.CLOSING) {
    window.clearTimeout(retry)
    retry = undefined
    connect()
    return
  }
  if (socket.readyState === WebSocket.OPEN) {
    sendPing(socket, true)
  }
}
function updateDocumentTitle() {
  const count = unreadNotifies.value.length
  document.title = document.hidden && count > 0 ? `(${count}) ${BASE_TITLE}` : BASE_TITLE
}
function unlockAudio() {
  try {
    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) return
    if (!audioCtx) audioCtx = new AudioCtor()
    if (audioCtx.state === 'suspended') void audioCtx.resume()
  } catch {
    // ignore audio init errors
  }
}
function playNotifyCue(status?: string) {
  if (!notifySoundEnabled.value) return
  const now = Date.now()
  if (now - lastSoundAt < 1000) return
  lastSoundAt = now
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(status === 'failed' ? [180, 80, 180] : [100, 50, 100])
    }
  } catch {
    // ignore vibrate errors
  }
  try {
    unlockAudio()
    if (!audioCtx || audioCtx.state !== 'running') return
    const t0 = audioCtx.currentTime
    const freqs = status === 'failed' ? [440, 330] : [587.33, 880]
    freqs.forEach((freq, idx) => {
      if (!audioCtx) return
      const osc = audioCtx.createOscillator()
      const gain = audioCtx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, t0 + idx * 0.11)
      gain.gain.setValueAtTime(0.0001, t0 + idx * 0.11)
      gain.gain.exponentialRampToValueAtTime(0.12, t0 + idx * 0.11 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + idx * 0.11 + 0.14)
      osc.connect(gain)
      gain.connect(audioCtx.destination)
      osc.start(t0 + idx * 0.11)
      osc.stop(t0 + idx * 0.11 + 0.15)
    })
  } catch {
    // ignore web audio errors
  }
}
function toggleNotifySound() {
  notifySoundEnabled.value = !notifySoundEnabled.value
  try {
    localStorage.setItem('mobile-notify-sound', notifySoundEnabled.value ? '1' : '0')
  } catch {
    // ignore storage errors
  }
  if (notifySoundEnabled.value) {
    unlockAudio()
    lastSoundAt = 0
    playNotifyCue('done')
    if (typeof window !== 'undefined' && 'Notification' in window && window.isSecureContext && Notification.permission === 'default') {
      try {
        void Notification.requestPermission()
      } catch {
        // ignore permission errors
      }
    }
  }
}
function onVisibilityChange() {
  if (!document.hidden) {
    updateDocumentTitle()
    ensureConnected()
  }
}

function select(id = '') {
  if (sending.value) return
  drawer.value?.close()
  selected.value = id
  roleManuallyPicked.value = false
  const target = historyList.value.find(j => j.id === id)
  if (id) {
    role.value = target?.chatRole ?? 0
  } else {
    const savedRole = loadMobilePrefs().role
    const nextRole = typeof savedRole === 'number' && savedRole >= 0 ? savedRole : role.value
    role.value = nextRole < (roster.value?.roles.length ?? 0) ? nextRole : 0
  }
  detail.value = undefined
  error.value = ''
  progressOpen.value = false
  pinned.value = true
  if (online.value && socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'watch', job: id }))
  bottom(true)
}
function syncDefaultProject() {
  const list = state.value?.spaces.find(s => s.id === space.value)?.projects ?? []
  project.value = list.length ? 0 : -1
}
function onSpaceChange() {
  syncDefaultProject()
  select()
}
function connect() {
  if (disposed) return
  if (!pair && !token) {
    notice.value = '请打开电脑端「手机访问」，扫描新的二维码。'
    return
  }
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
    return
  }
  window.clearTimeout(retry)
  retry = undefined
  stopHeartbeat()
  const wsProto = location.protocol === 'https:' ? 'wss://' : 'ws://'
  const ws = socket = new WebSocket(wsProto + location.host + '/ws')
  ws.onopen = () => {
    if (socket !== ws) return
    startHeartbeat(ws)
    ws.send(JSON.stringify({
      type: pair ? 'pair' : 'auth',
      key: pair || token,
      name: '手机浏览器',
      platform: 'web',
      supportsNotifyAck: true
    }))
  }
  ws.onmessage = event => {
    if (socket !== ws) return
    window.clearTimeout(pongTimer)
    pongTimer = undefined
    pongDeadline = 0
    const msg = JSON.parse(event.data)
    if (msg.type === 'pong') return
    if (msg.type === 'pending') {
      pair = ''
      token = null
      localStorage.removeItem('device')
      notice.value = '设备码 ' + msg.id + '，请在电脑上核对并允许访问。'
    } else if (msg.type === 'state') {
      const reconnect = !online.value
      online.value = true
      if (msg.token) {
        pair = ''
        token = msg.token
        localStorage.setItem('device', msg.token)
      }
      nowTs.value = Date.now()
      state.value = msg.state
      const spaceExists = msg.state.spaces.some((s: { id: string }) => s.id === space.value)
      if (!spaceExists) {
        space.value = msg.state.spaces[0]?.id ?? ''
        syncDefaultProject()
      } else {
        const spaceProjectsLen = msg.state.spaces.find((s: { id: string }) => s.id === space.value)?.projects?.length ?? 0
        if ((!prefsHydrated && !hasSavedProject) || project.value < -1 || project.value >= spaceProjectsLen) {
          syncDefaultProject()
        }
      }
      if (!roster.value) {
        team.value = msg.state.teams[0]?.id ?? ''
      }
      if (!selected.value) {
        const roleCount = roster.value?.roles.length ?? 0
        if (role.value < 0 || role.value >= roleCount) role.value = 0
      }
      if (engine.value) {
        const matchedEngine = msg.state.engines.find((e: { id: string; cli?: boolean }) => e.id === engine.value)
        if (!matchedEngine || (project.value >= 0 && matchedEngine.cli === false)) {
          engine.value = ''
        }
      }
      prefsHydrated = true
      saveMobilePrefs({
        space: space.value,
        project: project.value,
        team: team.value,
        role: selected.value ? (savedPrefs.role ?? 0) : role.value,
        engine: engine.value,
        task: task.value,
        modelChoices: setupChoices.value
      })
      detail.value = msg.detail?.id === selected.value ? msg.detail : undefined
      if (selected.value && !job.value) select()
      else if (reconnect && selected.value) ws.send(JSON.stringify({ type: 'watch', job: selected.value }))
      if (!selected.value && !task.value && setupSupportsModel.value) {
        requestCatalog(setupEffectiveEngine.value, false)
      }
      bottom()
    } else if (msg.type === 'output' && detail.value?.id === msg.id && detail.value) {
      detail.value.output = msg.output
      if (typeof msg.stepIndex === 'number' && typeof msg.stepOutput === 'string') {
        detail.value.stepOutputs = {
          ...(detail.value.stepOutputs ?? {}),
          [msg.stepIndex]: msg.stepOutput
        }
      }
      bottom()
    } else if (msg.type === 'sent') {
      sending.value = false
      if (pendingSendDraftKey) {
        drafts.value[pendingSendDraftKey] = ''
        clearDraftUploads(pendingSendDraftKey)
        pendingSendDraftKey = ''
      } else {
        message.value = ''
        clearDraftUploads(draftKey.value)
      }
      if (msg.id !== selected.value) select(msg.id)
      bottom(true)
    } else if (msg.type === 'decided') {
      deciding.value = false
    } else if (msg.type === 'model:updated') {
      modelSaving.value = false
      modelDialog.value?.close()
    } else if (msg.type === 'notify') {
      const id = typeof msg.id === 'string' && msg.id ? msg.id : undefined
      if (id) {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'notify:ack', ids: [id] }))
        }
        if (seenNotifyIds.has(id)) return
        seenNotifyIds.add(id)
        if (seenNotifyIds.size > 200) {
          const oldest = seenNotifyIds.values().next().value
          if (oldest) seenNotifyIds.delete(oldest)
        }
      }
      handleNotify({
        id,
        title: String(msg.title ?? 'Agent 通知'),
        body: String(msg.body ?? ''),
        taskId: String(msg.taskId ?? ''),
        spaceId: typeof msg.spaceId === 'string' ? msg.spaceId : undefined,
        status: typeof msg.status === 'string' ? msg.status : undefined,
        isChat: Boolean(msg.isChat),
        at: typeof msg.at === 'number' ? msg.at : Date.now(),
        replay: Boolean(msg.replay)
      })
    } else if (msg.type === 'error') {
      sending.value = false
      deciding.value = false
      modelSaving.value = false
      error.value = msg.text
    }
  }
  ws.onclose = event => {
    if (disposed || socket !== ws) return
    stopHeartbeat()
    const wasOnline = online.value
    online.value = false
    deciding.value = false
    modelSaving.value = false
    requestedCatalogs.clear()
    if (sending.value) error.value = '连接中断，请查看记录后再决定是否重发。'
    sending.value = false
    if (event.code === 4003 || (event.code === 4001 && !wasOnline) || (!token && !pair)) {
      localStorage.removeItem('device')
      token = null
      state.value = detail.value = undefined
      drawer.value?.close()
      quotaDialog.value?.close()
      modelDialog.value?.close()
      notice.value = '授权已失效，请重新扫码配对。'
      return
    }
    notice.value = '连接中断，正在重连…'
    window.clearTimeout(retry)
    retry = window.setTimeout(connect, document.hidden ? 5000 : 1500)
  }
}

function handleNotify(item: MobileNotifyItem) {
  if (document.hidden && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      const n = new Notification(item.title, { body: item.body })
      n.onclick = () => {
        window.focus()
        openNotifiedJob(item)
        n.close()
      }
    } catch {
      // ignore web notification errors
    }
  }
  const rest = unreadNotifies.value.filter(n => !(n.taskId && n.taskId === item.taskId && n.status === item.status))
  unreadNotifies.value = [...rest.slice(-19), item]
  toastNotify.value = item
  updateDocumentTitle()
  playNotifyCue(item.status)
  window.clearTimeout(toastNotifyTimer)
  const stayMs = item.status === 'failed' || item.status === 'approval' || item.status === 'acceptance' || item.status === 'checkpoint' || item.status === 'question'
    ? 12_000
    : 8_000
  toastNotifyTimer = window.setTimeout(() => {
    toastNotify.value = undefined
  }, stayMs)
}

function dismissToastNotify() {
  if (toastNotify.value) {
    const target = toastNotify.value
    unreadNotifies.value = unreadNotifies.value.filter(n => n !== target && !(target.id && n.id === target.id))
  }
  toastNotify.value = undefined
  window.clearTimeout(toastNotifyTimer)
  updateDocumentTitle()
}

function openNotifiedJob(item: MobileNotifyItem) {
  toastNotify.value = undefined
  window.clearTimeout(toastNotifyTimer)
  unreadNotifies.value = unreadNotifies.value.filter(n => n.taskId !== item.taskId)
  updateDocumentTitle()
  if (item.spaceId && state.value?.spaces.some(s => s.id === item.spaceId) && space.value !== item.spaceId) {
    space.value = item.spaceId
    syncDefaultProject()
  }
  if (item.taskId) {
    if (selected.value === item.taskId) {
      bottom(true)
    } else {
      select(item.taskId)
    }
  }
}

watch(team, () => { if (!selected.value) role.value = 0 })
watch(project, value => {
  if (value >= 0 && engine.value) {
    const matched = state.value?.engines.find(e => e.id === engine.value)
    if (matched && matched.cli === false) engine.value = ''
  }
})
watch([setupEffectiveEngine, online, selected, task], ([eng, isOnline, sel, isTask]) => {
  if (isOnline && !sel && !isTask && eng && supportsModelChoice(eng)) {
    requestCatalog(eng, false)
  }
})
watch([() => activeQuotaContext.value.engineId, online, selected], ([eng, isOnline, sel]) => {
  if (isOnline && sel && eng && supportsModelChoice(eng)) {
    requestCatalog(eng, false)
  }
})
watch([space, project, team, role, engine, task, setupChoices], () => {
  if (!prefsHydrated) return
  saveMobilePrefs({
    space: space.value,
    project: project.value,
    team: team.value,
    role: selected.value ? loadMobilePrefs().role : role.value,
    engine: engine.value,
    task: task.value,
    modelChoices: setupChoices.value
  })
}, { deep: true })
function submit() {
  if (!canSubmitMessage.value || socket?.readyState !== WebSocket.OPEN) return
  const attachments = readyAttachments.value
  const choice = !selected.value && !task.value && setupSupportsModel.value && hasSetupChoiceOverride.value
    ? setupChoices.value[setupEffectiveEngine.value]
    : undefined
  const request: MobileSend = {
    type: 'send',
    job: selected.value,
    space: space.value,
    team: team.value,
    role: role.value,
    engine: engine.value,
    ...(choice !== undefined ? { choice } : {}),
    task: task.value,
    text: message.value.trim(),
    directProject: project.value >= 0 ? project.value : undefined,
    mode: task.value && project.value >= 0 ? 'auto' : 'review',
    ...(attachments.length ? { attachments } : {})
  }
  pendingSendDraftKey = draftKey.value
  pinned.value = true
  sending.value = true
  error.value = ''
  socket.send(JSON.stringify(request))
}

onMounted(() => {
  disposed = false
  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('pointerdown', unlockAudio, { passive: true })
  window.addEventListener('keydown', unlockAudio, { passive: true })
  window.addEventListener('pageshow', ensureConnected)
  window.addEventListener('focus', ensureConnected)
  window.addEventListener('online', ensureConnected)
  onViewportResize()
  window.visualViewport?.addEventListener('resize', onViewportResize)
  nowTimer = window.setInterval(() => {
    nowTs.value = Date.now()
  }, 30_000)
  connect()
})
onBeforeUnmount(() => {
  disposed = true
  document.removeEventListener('visibilitychange', onVisibilityChange)
  window.removeEventListener('pointerdown', unlockAudio)
  window.removeEventListener('keydown', unlockAudio)
  window.removeEventListener('pageshow', ensureConnected)
  window.removeEventListener('focus', ensureConnected)
  window.removeEventListener('online', ensureConnected)
  window.visualViewport?.removeEventListener('resize', onViewportResize)
  document.documentElement.style.removeProperty('--mobile-visible-height')
  window.clearInterval(nowTimer)
  window.clearTimeout(retry)
  window.clearTimeout(toastNotifyTimer)
  Object.keys(pendingUploadsMap.value).forEach(clearDraftUploads)
  stopHeartbeat()
  socket?.close()
  if (audioCtx) {
    void audioCtx.close().catch(() => {})
    audioCtx = undefined
  }
})
</script>

<template>
  <section v-if="!state" class="splash">
    <div class="splash-card">
      <b class="mark">M</b>
      <h1>Agent 工作台</h1>
      <p class="splash-status" role="status">{{ notice }}</p>
    </div>
  </section>
  <template v-else>
    <header class="app-header">
      <button type="button" class="icon-btn" aria-label="历史会话" @click="drawer?.showModal()">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
          <path d="M4 7h16M4 12h16M4 17h11" />
        </svg>
      </button>
      <div class="header-title">
        <strong>{{ title || '未选择空间' }}</strong>
        <small class="header-status" :class="{ 'status-live': online && running, 'status-warn': !online || failedJob }">
          <span class="status-dot" :class="{ 'is-live': online && running, 'is-online': online && !running && !failedJob, 'is-warn': !online || failedJob }"></span>
          <span class="header-status-text">{{ headerStatus }}</span>
        </small>
      </div>
      <div class="header-actions">
        <button
          type="button"
          class="icon-btn notify-toggle-btn"
          :class="{ 'is-muted': !notifySoundEnabled }"
          :aria-label="notifySoundEnabled ? '已开启完成提醒提示音，点击静音' : '已静音，点击开启完成提醒提示音'"
          :title="notifySoundEnabled ? '完成提醒音：开启' : '完成提醒音：静音'"
          @click="toggleNotifySound"
        >
          <svg v-if="notifySoundEnabled" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          <svg v-else viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            <path d="M18.63 13A17.89 17.89 0 0 1 18 8" />
            <path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14" />
            <path d="M18 8a6 6 0 0 0-9.33-5" />
            <line x1="2" y1="2" x2="22" y2="22" />
          </svg>
        </button>
        <button
          v-if="subscriptions.length"
          type="button"
          class="quota-pill"
          :class="{ 'is-current': headerQuota.matchedCurrent, 'is-low': headerQuota.low, 'is-loading': headerQuota.loading, 'is-unsupported': headerQuota.unsupported }"
          :title="headerQuota.title"
          :aria-label="headerQuota.title"
          @click="quotaDialog?.showModal()"
        >
          <span>{{ headerQuota.label }}</span>
          <strong v-if="headerQuota.remaining !== null">{{ formatPercent(headerQuota.remaining) }}%</strong>
          <strong v-else-if="headerQuota.loading">…</strong>
          <strong v-else-if="headerQuota.unsupported">无统计</strong>
          <strong v-else>--</strong>
        </button>
        <button type="button" class="icon-btn icon-btn-accent" aria-label="新建会话" :disabled="sending" @click="select()">
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>
    </header>
    <div v-if="visibleQuotaAlerts.length" class="quota-alert-banner" role="alert">
      <div class="quota-alert-text" @click="quotaDialog?.showModal()">
        <strong>{{ visibleQuotaAlerts[0].name }} · {{ visibleQuotaAlerts[0].label }}</strong>
        <small>
          {{ visibleQuotaAlerts[0].remaining > 0 ? `剩余 ${formatPercent(visibleQuotaAlerts[0].remaining)}%` : '额度耗尽，建议切换 Agent' }}
          <template v-if="visibleQuotaAlerts.length > 1">（另有 {{ visibleQuotaAlerts.length - 1 }} 项偏低）</template>
        </small>
      </div>
      <button type="button" class="quota-alert-btn" @click="quotaDialog?.showModal()">查看</button>
      <button type="button" class="notify-banner-close" aria-label="关闭额度提醒" @click="dismissQuotaAlert">×</button>
    </div>
    <div
      v-if="toastNotify"
      class="notify-banner"
      :class="{ 'is-warn': toastNotify.status === 'failed', 'is-done': toastNotify.status === 'done' || toastNotify.status === 'chat' }"
      role="status"
      @click="openNotifiedJob(toastNotify)"
    >
      <div class="notify-banner-text">
        <strong>
          {{ toastNotify.title }}
          <span v-if="extraUnreadCount > 0" class="notify-banner-extra">· 另有 {{ extraUnreadCount }} 条</span>
        </strong>
        <small>{{ toastNotify.body }}</small>
      </div>
      <button type="button" class="notify-banner-close" aria-label="关闭通知" @click.stop="dismissToastNotify">×</button>
    </div>
    <dialog ref="drawer" class="drawer-dialog" aria-label="工作空间和历史会话" @click="event => { if (event.target === drawer) drawer?.close() }">
      <div class="drawer-sheet">
        <header class="drawer-header">
          <strong>工作空间</strong>
          <button type="button" class="icon-btn" aria-label="关闭" @click="drawer?.close()">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </header>
        <div class="drawer-controls">
          <select aria-label="工作空间" v-model="space" :disabled="sending" @change="onSpaceChange">
            <option v-for="s in state.spaces" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
          <button type="button" class="new" :disabled="sending" @click="select()">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>新建会话</span>
          </button>
        </div>
        <div class="drawer-list-head">
          <small>历史会话</small>
          <span class="drawer-count">{{ historyList.length }}</span>
        </div>
        <div class="drawer-list">
          <p v-if="!historyList.length" class="drawer-empty">当前工作空间暂无历史记录</p>
          <button v-for="j in historyList" :key="j.id" type="button" class="history" :aria-pressed="j.id === selected"
            :disabled="sending" @click="select(j.id)">
            <strong>{{ j.goal }}</strong>
            <small>{{ historyMeta(j) }}</small>
          </button>
        </div>
      </div>
    </dialog>
    <dialog ref="quotaDialog" class="quota-dialog" aria-label="订阅剩余额度" @click="onQuotaDialogClick">
      <div class="quota-dialog-sheet">
        <header>
          <strong>订阅剩余额度</strong>
          <div class="quota-dialog-actions">
            <button type="button" class="quota-refresh-btn" :disabled="!online || quotaRefreshing" @click="refreshQuota">
              {{ quotaRefreshing ? '刷新中…' : '刷新' }}
            </button>
            <button type="button" aria-label="关闭" @click="quotaDialog?.close()">×</button>
          </div>
        </header>
        <div class="quota-dialog-body">
          <p v-if="quotaDialogContextText" class="quota-context-note">{{ quotaDialogContextText }}</p>
          <p v-if="!orderedSubscriptions.length" class="quota-empty">暂无订阅额度信息</p>
          <section v-for="item in orderedSubscriptions" :key="item.id" class="quota-card" :class="{ 'is-current': isCurrentQuotaSub(item) }">
            <div class="quota-card-head">
              <div class="quota-card-title">
                <strong>{{ item.name }}</strong>
                <span v-if="isCurrentQuotaSub(item)" class="quota-current-badge">当前使用</span>
                <span v-if="item.plan" class="quota-plan-badge">{{ item.plan }}</span>
              </div>
              <small v-if="item.loading">查询中…</small>
              <small v-else-if="item.updatedAt">{{ formatTime(item.updatedAt) }} 更新</small>
            </div>
            <p v-if="!item.loading && !item.windows.length" class="quota-empty">
              {{ item.error || '当前账号未返回订阅额度' }}
            </p>
            <div
              v-for="(quota, i) in item.windows"
              :key="i"
              class="quota-item"
              :class="{ 'is-current': isCurrentQuotaWindow(item, quota) }"
            >
              <div class="quota-row">
                <span class="quota-label-wrap">
                  <span>{{ quota.label }}</span>
                  <span v-if="isCurrentQuotaWindow(item, quota)" class="quota-window-badge">当前模型</span>
                </span>
                <strong :class="{ 'is-low': quota.remaining < 20 }">剩余 {{ formatPercent(quota.remaining) }}%</strong>
              </div>
              <div class="quota-bar" role="progressbar" :aria-label="quota.label + '剩余额度'" :aria-valuenow="quota.remaining" :aria-valuemin="0" :aria-valuemax="100">
                <span class="quota-bar-fill" :class="{ 'is-low': quota.remaining < 20 }" :style="{ width: Math.max(0, Math.min(100, quota.remaining)) + '%' }"></span>
              </div>
              <small v-if="quota.resetsAt">{{ formatResetTime(quota.resetsAt) }} 预计恢复</small>
            </div>
          </section>
        </div>
      </div>
    </dialog>
    <dialog ref="modelDialog" class="quota-dialog model-dialog" aria-label="切换模型" @click="onModelDialogClick">
      <div class="quota-dialog-sheet">
        <header>
          <strong>切换模型{{ detailRoleName ? ` · ${detailRoleName}` : '' }}</strong>
          <div class="quota-dialog-actions">
            <button
              v-if="modelDialogSupportsModel"
              type="button"
              class="quota-refresh-btn"
              :disabled="!online || modelDialogCatalogLoading"
              @click="requestCatalog(modelDialogEngine, true)"
            >
              {{ modelDialogCatalogLoading ? '读取中…' : '刷新列表' }}
            </button>
            <button type="button" aria-label="关闭" :disabled="modelSaving" @click="modelDialog?.close()">×</button>
          </div>
        </header>
        <div class="quota-dialog-body model-dialog-body">
          <label>Agent 引擎
            <select v-model="modelDialogEngine" :disabled="modelSaving" @change="onModelDialogEngineChange">
              <option
                v-for="e in state.engines"
                :key="e.id"
                :value="e.id"
                :disabled="detailNeedsCli && e.cli === false"
              >
                {{ e.name }}{{ detailNeedsCli && e.cli === false ? '（直连需 CLI）' : '' }}
              </option>
            </select>
          </label>
          <template v-if="modelDialogSupportsModel">
            <label>模型
              <select v-model="modelDialogModel" :disabled="modelSaving" @change="onModelDialogModelChange">
                <option value="">使用 CLI 默认模型</option>
                <option v-if="modelDialogModel && !modelDialogSelectedModel" :value="modelDialogModel">{{ modelDialogModel }}（当前）</option>
                <option v-for="m in modelDialogModels" :key="m.id" :value="m.id">{{ m.name }}</option>
              </select>
            </label>
            <label v-if="modelDialogModel && modelDialogSelectedModel?.efforts.length">推理强度
              <select v-model="modelDialogEffort" :disabled="modelSaving">
                <option v-if="modelDialogEngine !== 'agy'" value="">使用 CLI 默认强度</option>
                <option v-for="level in modelDialogSelectedModel.efforts" :key="level" :value="level">{{ level }}</option>
              </select>
            </label>
            <small v-if="modelDialogCatalogLoading" role="status">正在读取可用模型列表…</small>
            <small v-else-if="!modelDialogModels.length" role="status">暂未读取到模型列表，可点击上方「刷新列表」重试。</small>
          </template>
          <small v-else>当前引擎由所选配置直接决定模型，无需单独指定子模型。</small>
          <div class="model-dialog-footer">
            <button type="button" class="action-btn" :disabled="modelSaving" @click="modelDialog?.close()">取消</button>
            <button
              type="button"
              class="action-btn primary"
              :disabled="!online || modelSaving || !modelDialogEngine"
              @click="saveSessionModel"
            >
              {{ modelSaving ? '应用中…' : '应用模型' }}
            </button>
          </div>
        </div>
      </div>
    </dialog>
    <section v-if="hasProgressDock && detail && job" class="progress-dock" :class="{ 'is-open': progressOpen }" aria-label="任务进度">
      <div class="progress-dock-bar">
        <button
          type="button"
          class="progress-dock-main"
          :aria-expanded="progressOpen"
          @click="progressOpen = !progressOpen"
        >
          <div class="progress-dock-top">
            <span class="phase-badge" :data-phase="job.phase">{{ labels[job.phase] }}</span>
            <span v-if="stepStats.total > 0" class="progress-count">{{ stepStats.done }}/{{ stepStats.total }}</span>
            <span v-if="stepStats.running > 1" class="parallel-badge">并行 {{ stepStats.running }}</span>
            <span v-if="stepStats.failed > 0" class="fail-badge">失败 {{ stepStats.failed }}</span>
          </div>
          <span class="progress-dock-summary">{{ progressSummary }}</span>
        </button>
        <div class="progress-dock-actions">
          <button
            v-if="!progressOpen && (paused || failedJob)"
            type="button"
            class="dock-quick-btn primary"
            :disabled="!online || deciding"
            @click.stop="decide('continue')"
          >继续</button>
          <button
            v-else-if="!progressOpen && job.phase === 'acceptance'"
            type="button"
            class="dock-quick-btn primary"
            :disabled="!online || deciding"
            @click.stop="decide('accept')"
          >验收</button>
          <button
            v-else-if="!progressOpen && (job.phase === 'approval' || job.phase === 'checkpoint')"
            type="button"
            class="dock-quick-btn primary"
            :disabled="!online || deciding"
            @click.stop="decide('continue')"
          >同意</button>
          <button
            type="button"
            class="toggle-btn"
            :aria-expanded="progressOpen"
            @click="progressOpen = !progressOpen"
          >
            {{ progressOpen ? '收起 ▴' : '详情 ▾' }}
          </button>
        </div>
      </div>

      <div
        v-if="stepStats.total > 0"
        class="progress-bar progress-dock-bar-track"
        role="progressbar"
        :aria-label="'任务进度 ' + stepStats.done + '/' + stepStats.total"
        :aria-valuenow="stepStats.done"
        :aria-valuemin="0"
        :aria-valuemax="stepStats.total"
      >
        <span class="seg-done" :style="{ width: stepStats.pctDone + '%' }"></span>
        <span class="seg-run" :style="{ width: stepStats.pctRun + '%' }"></span>
        <span class="seg-fail" :style="{ width: stepStats.pctFail + '%' }"></span>
      </div>

      <div v-if="progressOpen" class="progress-dock-panel">
        <div class="progress-panel-meta">
          <span v-if="detail.stage" class="stage-label">{{ stageLabels[detail.stage] || detail.stage }}</span>
          <div v-if="stepStats.total > 0" class="progress-stats">
            <span>总计 {{ stepStats.total }}</span>
            <span class="stat-done">完成 {{ stepStats.done }}</span>
            <span v-if="stepStats.running > 0" class="stat-run">运行 {{ stepStats.running }}</span>
            <span v-if="stepStats.failed > 0" class="stat-fail">失败 {{ stepStats.failed }}</span>
            <span v-if="stepStats.pending > 0" class="stat-pending">等待 {{ stepStats.pending }}</span>
          </div>
        </div>

        <div v-if="running || paused || waitingDecision || failedJob" class="quick-actions">
          <button v-if="running" type="button" class="action-btn" :disabled="!online || deciding" @click="decide('pause')">暂停</button>
          <button v-if="paused || failedJob" type="button" class="action-btn primary" :disabled="!online || deciding" @click="decide('continue')">继续</button>
          <button v-if="job.phase === 'acceptance'" type="button" class="action-btn primary" :disabled="!online || deciding" @click="decide('accept')">验收完成</button>
          <button v-if="job.phase === 'approval' || job.phase === 'checkpoint'" type="button" class="action-btn primary" :disabled="!online || deciding" @click="decide('continue')">同意继续</button>
          <button v-if="!finished" type="button" class="action-btn danger" :disabled="!online || deciding" @click="decide('cancel')">取消</button>
        </div>

        <ul v-if="stepStats.total > 0" class="step-list">
          <li v-for="(s, i) in detail.steps" :key="i" class="step-item" :data-status="stepStatus(s, i)">
            <div class="step-top">
              <span class="step-idx">#{{ i + 1 }}</span>
              <span class="step-role">{{ detail.roles[s.role] ?? `角色 ${s.role + 1}` }}</span>
              <span class="step-badge" :data-status="stepStatus(s, i)">{{ stepStatusLabels[stepStatus(s, i)] }}</span>
            </div>
            <div class="step-task">{{ s.task }}</div>
            <div v-if="s.dependsOn?.length" class="step-dep">依赖步骤：{{ s.dependsOn.map(d => '#' + d).join('、') }}</div>
            <div v-if="s.error" class="step-error" role="alert">{{ s.error }}</div>
          </li>
        </ul>
      </div>
    </section>
    <main ref="thread" @scroll="onScroll" @click="progressOpen = false">
      <section v-if="!selected" class="setup">
        <div class="setup-hero">
          <b class="mark">M</b>
          <h1>今天想做什么？</h1>
          <p class="setup-subtitle">随时随地与桌面端 Agent 团队协作</p>
        </div>
        <nav class="mode-switch">
          <button type="button" :aria-pressed="!task" @click="task = false" :disabled="sending">快速对话</button>
          <button type="button" :aria-pressed="task" @click="task = true" :disabled="sending">新建任务</button>
        </nav>
        <p v-if="!state.teams.length" class="setup-empty">请先在电脑上创建团队。</p>
        <div class="setup-card">
          <label class="field-group">
            <span class="field-label">工作空间</span>
            <select v-model="space" :disabled="sending" @change="onSpaceChange">
              <option v-for="s in state.spaces" :key="s.id" :value="s.id">{{ s.name }}</option>
            </select>
          </label>
          <label v-if="projects.length" class="field-group">
            <span class="field-label">项目目录</span>
            <select v-model.number="project" :disabled="sending">
              <option v-for="(p, i) in projects" :key="p" :value="i">直连 · {{ p }}</option>
              <option :value="-1">仅纯对话（只读）</option>
            </select>
          </label>
          <label class="field-group">
            <span class="field-label">团队</span>
            <select v-model="team" :disabled="sending">
              <option v-for="t in state.teams" :key="t.id" :value="t.id">{{ t.name }}</option>
            </select>
          </label>
          <template v-if="!task">
            <label class="field-group">
              <span class="field-label">角色</span>
              <select v-model="role" :disabled="sending">
                <option v-for="(r,i) in roles" :key="i" :value="i">{{ r }}</option>
              </select>
            </label>
            <label class="field-group">
              <span class="field-label">Agent 引擎</span>
              <select v-model="engine" :disabled="sending">
                <option value="">跟随角色配置{{ roster?.roleEngines?.[role] ? `（${engineLabel(roster.roleEngines[role])}）` : '' }}</option>
                <option v-for="e in state.engines" :key="e.id" :value="e.id" :disabled="project >= 0 && e.cli === false">{{ e.name }}{{ project >= 0 && e.cli === false ? '（仅纯对话）' : '' }}</option>
              </select>
            </label>
            <template v-if="setupSupportsModel">
              <div class="setup-model-row">
                <label class="field-group setup-model-field">
                  <span class="field-label">模型</span>
                  <select :value="setupActiveChoice?.model ?? ''" :disabled="sending" @change="onSetupModelChange">
                    <option value="">使用 CLI 默认模型</option>
                    <option v-if="setupActiveChoice?.model && !setupSelectedModel" :value="setupActiveChoice.model">{{ setupActiveChoice.model }}（已保存）</option>
                    <option v-for="m in setupModels" :key="m.id" :value="m.id">{{ m.name }}</option>
                  </select>
                </label>
                <button
                  type="button"
                  class="model-refresh-btn"
                  :disabled="!online || sending || setupCatalogLoading"
                  :title="setupCatalogLoading ? '正在读取模型…' : '刷新模型列表'"
                  @click="requestCatalog(setupEffectiveEngine, true)"
                >{{ setupCatalogLoading ? '…' : '刷新' }}</button>
              </div>
              <label v-if="setupActiveChoice?.model && setupSelectedModel?.efforts.length" class="field-group">
                <span class="field-label">推理强度</span>
                <select :value="setupActiveChoice.effort ?? ''" :disabled="sending" @change="onSetupEffortChange">
                  <option v-if="setupEffectiveEngine !== 'agy'" value="">使用 CLI 默认强度</option>
                  <option v-for="level in setupSelectedModel.efforts" :key="level" :value="level">{{ level }}</option>
                </select>
              </label>
              <small v-if="setupCatalogLoading" class="field-hint" role="status">正在读取 {{ engineLabel(setupEffectiveEngine) }} 可用模型…</small>
              <small v-else-if="!setupModels.length" class="field-hint" role="status">未读取到模型列表，点击右侧「刷新」获取，或直接使用 CLI 默认模型。</small>
            </template>
            <div v-if="setupEffectiveSummary" class="setup-model-pill">
              <span class="setup-pill-dot"></span>
              <span>当前生效：{{ setupEffectiveSummary }}</span>
            </div>
          </template>
          <small v-else class="setup-task-hint">{{ project >= 0 ? '将在所选项目目录全自动执行（可修改代码与部署）。' : '按团队配置发起只读任务，审批请回电脑操作。' }}</small>
        </div>
      </section>

      <div v-else-if="!detail" class="loading-state" role="status">正在加载会话…</div>

      <template v-else-if="detail && job">
        <div v-if="detail.projectPath || detailRoleEngine" class="session-context-bar">
          <div class="session-context-main">
            <div v-if="detailRoleEngine" class="session-model-line">
              <span class="session-model-label">{{ detailRoleName || '当前模型' }}</span>
              <strong class="session-model-value">
                {{ detailRoleEngineName }}<template v-if="detailRoleModelText"> · {{ detailRoleModelText }}</template>
              </strong>
            </div>
            <div v-if="detail.projectPath" class="project-chip" :title="detail.projectPath">
              <span class="project-chip-tag">直连</span>
              <span class="project-chip-path">{{ detail.projectPath }}</span>
            </div>
          </div>
          <button
            v-if="detailRoleEngine"
            type="button"
            class="session-model-btn"
            :disabled="!online || running || sending"
            :title="running ? '回复进行中，暂不可切换模型' : '更换当前角色的引擎或模型'"
            @click="openModelDialog"
          >换模型</button>
        </div>

        <div class="bubble me goal-bubble" v-if="job.chatRole == null">
          <div class="bubble-label">任务目标</div>
          <div class="md" v-html="renderMarkdown(detail.goal)"></div>
        </div>

        <details v-if="detail.plan" class="fold-card">
          <summary>任务计划</summary>
          <div class="md" v-html="renderMarkdown(detail.plan)"></div>
        </details>

        <details v-if="detail.messages?.length" class="fold-card">
          <summary>团队交接记录（{{ detail.messages.length }}）</summary>
          <ul class="handoff-list">
            <li v-for="(m, i) in detail.messages" :key="i" class="handoff-item">{{ m }}</li>
          </ul>
        </details>

        <div class="timeline">
          <div v-for="(t, i) in detail.turns" :key="i" class="turn-group">
            <div v-if="t.question" class="bubble me">
              <div class="bubble-label">给「{{ detail.roles[t.role] ?? `角色 ${t.role + 1}` }}」</div>
              <div class="md" v-html="renderMarkdown(t.question)"></div>
            </div>

            <article class="turn-card" :class="{ 'is-streaming': i === streamingTurnIndex }">
              <div class="turn-head">
                <span class="role-badge">{{ detail.roles[t.role] ?? `角色 ${t.role + 1}` }}</span>
                <span class="turn-meta">{{ t.name }}</span>
                <span v-if="t.model" class="model-chip">{{ modelDisplayName(t.engine, t.model) }}</span>
                <span v-if="t.stepIndex != null" class="step-chip">步骤 #{{ t.stepIndex + 1 }}</span>
                <template v-if="i === streamingTurnIndex">
                  <span class="streaming-badge"><span class="pulse-dot"></span>正在回复…</span>
                  <button
                    type="button"
                    class="stop-inline-btn"
                    :disabled="!online || deciding"
                    @click="abortReply"
                  >{{ deciding ? '中断中…' : '停止' }}</button>
                </template>
                <span v-else-if="t.at" class="turn-time">{{ formatTime(t.at) }}</span>
              </div>

              <details v-if="!t.question && t.request" class="turn-req">
                <summary>查看派发指令</summary>
                <div class="req-text">{{ t.request }}</div>
              </details>

              <template v-if="i === streamingTurnIndex">
                <div v-if="detail.output" class="turn-body md streaming-body">
                  <div v-html="renderMarkdown(detail.output)"></div>
                  <span class="stream-cursor" aria-hidden="true"></span>
                </div>
                <div v-else class="streaming-placeholder">正在思考并生成回复…</div>
              </template>
              <div v-else-if="t.answer" class="turn-body md" v-html="renderMarkdown(t.answer)"></div>
              <div v-if="t.error" class="turn-error" role="alert">{{ t.error }}</div>
            </article>
          </div>
        </div>

        <section v-if="running && (hasSplitOutputs || streamingTurnIndex < 0)" class="live-section" aria-live="off">
          <template v-if="hasSplitOutputs">
            <div v-for="item in runningStepItems" :key="item.index" class="live-card">
              <div class="live-head">
                <span class="pulse-dot"></span>
                <span>步骤 #{{ item.index + 1 }} · {{ item.roleName }}</span>
                <span class="live-tag">运行中</span>
                <button
                  type="button"
                  class="stop-inline-btn"
                  :disabled="!online || deciding"
                  @click="abortReply"
                >{{ deciding ? '中断中…' : '停止' }}</button>
              </div>
              <div class="live-output">{{ item.output || '正在处理…' }}</div>
            </div>
          </template>
          <div v-else class="live-card">
            <div class="live-head">
              <span class="pulse-dot"></span>
              <span>实时输出</span>
              <span v-if="stepStats.running > 1" class="live-tag">并行 {{ stepStats.running }}</span>
              <button
                type="button"
                class="stop-inline-btn"
                :disabled="!online || deciding"
                @click="abortReply"
              >{{ deciding ? '中断中…' : '停止回复' }}</button>
            </div>
            <div class="live-output">{{ detail.output || '正在处理…' }}</div>
          </div>
        </section>

        <section v-if="detail.review" class="review-card">
          <div class="review-head">复核结论</div>
          <div class="md" v-html="renderMarkdown(detail.review)"></div>
        </section>

        <div v-if="detail.error" class="error-card" role="alert">{{ detail.error }}</div>

        <div v-for="(m, i) in detail.pendingChats" :key="i" class="bubble me pending-bubble">
          <div class="bubble-label">排队 {{ i + 1 }} · 给「{{ detail.roles[m.role] ?? `角色 ${m.role + 1}` }}」</div>
          <div class="md" v-html="renderMarkdown(m.text)"></div>
        </div>
      </template>
    </main>
    <footer>
      <button v-if="selected && detail && !pinned" type="button" class="jump-bottom" @click="bottom(true)">
        回到底部 ↓
      </button>
      <small v-if="error" role="alert">{{ error }}</small>
      <small v-if="queued">任务等待启动</small>
      <template v-else>
        <small v-if="finished">会话已结束，发送消息可继续提问</small>
        <form @submit.prevent="submit">
          <label v-if="job && job.chatRole == null">单独提问，不推进任务
            <select v-model="role" aria-label="提问角色" :disabled="sending" @change="roleManuallyPicked = true">
              <option v-for="(r,i) in roles" :key="i" :value="i">{{ r }}</option>
            </select>
          </label>
          <div v-if="currentUploads.length" class="attachment-bar" aria-label="待发送文件">
            <div
              v-for="item in currentUploads"
              :key="item.localId"
              class="attachment-chip"
              :class="{ 'is-uploading': item.status === 'uploading', 'is-error': item.status === 'error' }"
            >
              <img v-if="item.previewUrl" :src="item.previewUrl" :alt="item.name" class="attachment-thumb" />
              <span v-else class="attachment-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
              </span>
              <div class="attachment-meta">
                <strong class="attachment-name">{{ item.name }}</strong>
                <small v-if="item.status === 'uploading'">上传中…</small>
                <small v-else-if="item.status === 'error'">{{ item.error || '上传失败' }}</small>
                <small v-else>{{ formatFileSize(item.size) }}</small>
              </div>
              <button
                v-if="item.status === 'error'"
                type="button"
                class="attachment-retry"
                aria-label="重试上传"
                title="重试上传"
                :disabled="!online || sending"
                @click="retryUpload(item.localId)"
              >↻</button>
              <button
                type="button"
                class="attachment-remove"
                aria-label="移除文件"
                :disabled="sending"
                @click="removeUpload(item.localId)"
              >×</button>
            </div>
          </div>
          <input
            ref="fileInput"
            type="file"
            class="file-input-hidden"
            multiple
            @change="onFilesSelected"
          />
          <div class="compose">
            <button
              type="button"
              class="attach-btn"
              aria-label="上传图片或文件"
              title="上传图片或文件（最多 5 个，单文件不超过 20 MB）"
              :disabled="!online || sending || currentUploads.length >= MAX_ATTACHMENTS"
              @click="pickFiles"
            >
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
            </button>
            <textarea v-model="message" rows="2" maxlength="8000" :readonly="sending" aria-label="消息"
              :placeholder="running ? '输入消息排队发送，或点击右侧停止…' : task && !job ? '描述任务目标，支持上传图片或文件…' : '输入消息，支持上传或粘贴图片…'"
              @paste="onComposePaste"></textarea>
            <button
              v-if="running && !hasComposeContent"
              type="button"
              class="stop-compose-btn"
              :disabled="!online || deciding"
              @click="abortReply"
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
                <rect x="5" y="5" width="14" height="14" rx="2.5" />
              </svg>
              <span>{{ deciding ? '中断中' : '停止' }}</span>
            </button>
            <template v-else>
              <button
                v-if="running"
                type="button"
                class="stop-compose-icon-btn"
                aria-label="中断当前回复"
                title="中断当前回复"
                :disabled="!online || deciding"
                @click="abortReply"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
                  <rect x="5" y="5" width="14" height="14" rx="2.5" />
                </svg>
              </button>
              <button type="submit" class="send-btn" :disabled="!canSubmitMessage" :aria-label="hasUploading ? '上传中' : running ? '排队发送' : '发送消息'">
                <span v-if="hasUploading" class="send-btn-text">上传中</span>
                <span v-else-if="running" class="send-btn-text">排队</span>
                <svg v-else viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 19V5M5 12l7-7 7 7" />
                </svg>
              </button>
            </template>
          </div>
        </form>
      </template>
    </footer>
  </template>
</template>
<style src="./mobile.css"></style>
