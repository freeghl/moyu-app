import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { ElectronAPI } from '@electron-toolkit/preload'
import type { AppAPI } from '@shared/api'

function subscribe<T>(channel: string, callback: (payload: T) => void): () => void {
  const listener = (_event: IpcRendererEvent, payload: T): void => callback(payload)
  ipcRenderer.on(channel, listener)
  return () => {
    ipcRenderer.removeListener(channel, listener)
  }
}

const api: AppAPI = {
  agents: {
    mobile: command => ipcRenderer.invoke('agents:mobile', command),
    cliStatus: id => ipcRenderer.invoke('agents:cli-status', id),
    catalog: id => ipcRenderer.invoke('agents:catalog', id),
    subscription: provider => ipcRenderer.invoke('agents:subscription', provider),
    gitAction: input => ipcRenderer.invoke('agents:git-action', input),
    git: id => ipcRenderer.invoke('agents:git', id),
    configure: (action, engine) => ipcRenderer.invoke('agents:configure', action, engine),
    onOutput: (fn) => subscribe('agents:output', fn),
    load: () => ipcRenderer.invoke('agents:load'),
    pick: (kind, root) => ipcRenderer.invoke('agents:pick', kind, root),
    team: (action, team) => ipcRenderer.invoke('agents:team', action, team),
    save: (space) => ipcRenderer.invoke('agents:save', space),
    saveDefaults: (defaults) => ipcRenderer.invoke('agents:save-defaults', defaults),
    start: (mission) => ipcRenderer.invoke('agents:start', mission),
    decide: (input) => ipcRenderer.invoke('agents:decide', input),
    onChange: (fn) => subscribe('agents:change', fn),
    onTaskNotify: (fn) => subscribe('agents:task-notify', fn)
  },
  agentTown: {
    load: () => ipcRenderer.invoke('agent-town:load'),
    syncAndExchange: (input) => ipcRenderer.invoke('agent-town:sync-exchange', input),
    triggerTick: (input) => ipcRenderer.invoke('agent-town:trigger-tick', input),
    updateEconomy: (patch) => ipcRenderer.invoke('agent-town:update-economy', patch),
    updateSimulation: (patch) => ipcRenderer.invoke('agent-town:update-simulation', patch),
    build: (input) => ipcRenderer.invoke('agent-town:build', input),
    upgrade: (input) => ipcRenderer.invoke('agent-town:upgrade', input),
    sendChat: (input) => ipcRenderer.invoke('agent-town:send-chat', input),
    replyChat: (input) => ipcRenderer.invoke('agent-town:reply-chat', input),
    queryLogs: (filter) => ipcRenderer.invoke('agent-town:query-logs', filter),
    reset: (options) => ipcRenderer.invoke('agent-town:reset', options),
    onEvent: (fn) => subscribe('agent-town:event', fn)
  },
  arena: {
    discover: () => ipcRenderer.send('arena:discover'),
    addresses: () => ipcRenderer.invoke('duel:addresses'),
    host: address => ipcRenderer.send('arena:host', address),
    join: code => ipcRenderer.send('arena:join', code),
    input: control => ipcRenderer.send('arena:input', control),
    leave: () => ipcRenderer.send('arena:leave'),
    onEvent: callback => subscribe('arena:event', callback)
  },
  duel: {
    discover: address => ipcRenderer.send('duel:discover', address),
    addresses: () => ipcRenderer.invoke('duel:addresses'),
    host: (address, hero) => ipcRenderer.send('duel:host', address, hero),
    join: (code, hero) => ipcRenderer.send('duel:join', code, hero),
    input: (mask) => ipcRenderer.send('duel:input', mask),
    choose: (hero, stage, ready) => ipcRenderer.send('duel:choose', hero, stage, ready),
    leave: () => ipcRenderer.send('duel:leave'),
    onEvent: (callback) => subscribe('duel:event', callback)
  },
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    onMaximizedChanged: (callback) => subscribe('window:maximized-changed', callback)
  },
  prefs: {
    get: () => ipcRenderer.invoke('prefs:get'),
    patch: (patch) => ipcRenderer.invoke('prefs:patch', patch)
  },
  app: {
    version: () => ipcRenderer.invoke('app:version'),
    dataDir: () => ipcRenderer.invoke('app:data-dir'),
    openDataDir: () => ipcRenderer.invoke('app:open-data-dir'),
    hideToTray: () => ipcRenderer.invoke('app:hide-to-tray'),
    quit: () => ipcRenderer.invoke('app:quit')
  },
  shortcuts: {
    apply: (hideKey, summonKey, videoSummonKey, videoPreviousKey, videoNextKey, ideaKey) => ipcRenderer.invoke(
      'shortcuts:apply',
      hideKey,
      summonKey,
      videoSummonKey,
      videoPreviousKey,
      videoNextKey,
      ideaKey
    )
  },
  background: {
    select: () => ipcRenderer.invoke('background:select'),
    load: (fileName) => ipcRenderer.invoke('background:load', fileName),
    remove: (fileName) => ipcRenderer.invoke('background:remove', fileName)
  },
  system: {
    getSnapshot: () => ipcRenderer.invoke('system:getSnapshot'),
    getMetrics: () => ipcRenderer.invoke('system:getMetrics'),
    getProcesses: () => ipcRenderer.invoke('system:getProcesses'),
    killProcess: (pid) => ipcRenderer.invoke('system:killProcess', pid)
  },
  ai: {
    getConfig: () => ipcRenderer.invoke('ai:get-config'),
    saveProfile: (input) => ipcRenderer.invoke('ai:save-profile', input),
    deleteProfile: (id) => ipcRenderer.invoke('ai:delete-profile', id),
    setDefault: (id) => ipcRenderer.invoke('ai:set-default', id),
    testConnection: (input) => ipcRenderer.invoke('ai:test-connection', input),
    listModels: (input) => ipcRenderer.invoke('ai:list-models', input),
    chat: (request) => ipcRenderer.invoke('ai:chat', request),
    chatStream: (request) => ipcRenderer.invoke('ai:chat-stream', request),
    abort: (requestId) => ipcRenderer.invoke('ai:abort', requestId),
    onStreamChunk: (callback) => subscribe('ai:stream-chunk', callback)
  },
  timeCoach: {
    getStatus: () => ipcRenderer.invoke('time-coach:get-status'),
    start: () => ipcRenderer.invoke('time-coach:start'),
    pause: () => ipcRenderer.invoke('time-coach:pause'),
    resume: () => ipcRenderer.invoke('time-coach:resume'),
    stop: () => ipcRenderer.invoke('time-coach:stop'),
    dismissBreakReminder: () => ipcRenderer.invoke('time-coach:dismiss-break'),
    getDailySummary: (date) => ipcRenderer.invoke('time-coach:get-daily-summary', date),
    getTrends: (days) => ipcRenderer.invoke('time-coach:get-trends', days),
    getSettings: () => ipcRenderer.invoke('time-coach:get-settings'),
    updateSettings: (patch) => ipcRenderer.invoke('time-coach:update-settings', patch),
    listRules: () => ipcRenderer.invoke('time-coach:list-rules'),
    saveRule: (input) => ipcRenderer.invoke('time-coach:save-rule', input),
    deleteRule: (id) => ipcRenderer.invoke('time-coach:delete-rule', id),
    reclassify: (req) => ipcRenderer.invoke('time-coach:reclassify', req),
    getDailyNote: (date) => ipcRenderer.invoke('time-coach:get-daily-note', date),
    saveDailyNote: (note) => ipcRenderer.invoke('time-coach:save-daily-note', note),
    buildAiDigest: (date, days) => ipcRenderer.invoke('time-coach:build-ai-digest', date, days),
    clearHistory: (date) => ipcRenderer.invoke('time-coach:clear-history', date),
    onStatusChanged: (callback) => subscribe('time-coach:status-changed', callback)
  },
  hoverVideo: {
    openLogin: (source) => ipcRenderer.invoke('hover-video:open-login', source),
    finishLogin: (source) => ipcRenderer.invoke('hover-video:finish-login', source),
    onState: (callback) => subscribe('hover-video:state', callback)
  },
  wallpaper: {
    getState: () => ipcRenderer.invoke('wallpaper:get-state'),
    scan: (customWorkshopPath) => ipcRenderer.invoke('wallpaper:scan', customWorkshopPath),
    selectWorkshopDir: () => ipcRenderer.invoke('wallpaper:select-workshop-dir'),
    setActive: (id) => ipcRenderer.invoke('wallpaper:set-active', id),
    toggleFavorite: (id) => ipcRenderer.invoke('wallpaper:toggle-favorite', id),
    updatePlayback: (patch) => ipcRenderer.invoke('wallpaper:update-playback', patch),
    setUserProperty: (wallpaperId, key, value) =>
      ipcRenderer.invoke('wallpaper:set-user-property', wallpaperId, key, value),
    launchScene: (id) => ipcRenderer.invoke('wallpaper:launch-scene', id),
    stopScene: () => ipcRenderer.invoke('wallpaper:stop-scene'),
    getWebPreloadPath: () => ipcRenderer.invoke('wallpaper:get-web-preload-path'),
    onStateChanged: (callback) => subscribe('wallpaper:state-changed', callback),
    onPlaybackCommand: (callback) => subscribe('wallpaper:playback-command', callback)
  },
  cookieSync: {
    listSites: () => ipcRenderer.invoke('cookie-sync:list-sites'),
    detectBrowsers: () => ipcRenderer.invoke('cookie-sync:detect-browsers'),
    selectProfileDir: () => ipcRenderer.invoke('cookie-sync:select-profile-dir'),
    readBrowserCookies: (request) => ipcRenderer.invoke('cookie-sync:read-browser-cookies', request),
    parseCookieText: (text, urlOrDomain) => ipcRenderer.invoke('cookie-sync:parse-cookie-text', text, urlOrDomain),
    injectCookies: (request) => ipcRenderer.invoke('cookie-sync:inject-cookies', request),
    listInjectedCookies: (url) => ipcRenderer.invoke('cookie-sync:list-injected-cookies', url),
    clearSiteCookies: (url) => ipcRenderer.invoke('cookie-sync:clear-site-cookies', url)
  },
  update: {
    getState: () => ipcRenderer.invoke('update:get-state'),
    check: () => ipcRenderer.invoke('update:check'),
    download: () => ipcRenderer.invoke('update:download'),
    install: () => ipcRenderer.invoke('update:install'),
    openDownload: () => ipcRenderer.invoke('update:open-download'),
    getReleases: (force) => ipcRenderer.invoke('update:get-releases', force),
    openReleaseUrl: (url) => ipcRenderer.invoke('update:open-release-url', url),
    onState: (callback) => subscribe('update:state', callback)
  },
  cleaner: {
    scan: (options) => ipcRenderer.invoke('cleaner:scan', options),
    abortScan: () => ipcRenderer.invoke('cleaner:abort-scan'),
    clean: (request) => ipcRenderer.invoke('cleaner:clean', request),
    selectDir: () => ipcRenderer.invoke('cleaner:select-dir'),
    openPath: (targetPath) => ipcRenderer.invoke('cleaner:open-path', targetPath),
    onProgress: (callback) => subscribe('cleaner:progress', callback)
  },
  idea: {
    list: () => ipcRenderer.invoke('idea:list'),
    add: (input) => ipcRenderer.invoke('idea:add', input),
    update: (input) => ipcRenderer.invoke('idea:update', input),
    delete: (id) => ipcRenderer.invoke('idea:delete', id),
    openQuickWindow: () => ipcRenderer.invoke('idea:open-quick'),
    collapseQuickWindow: () => ipcRenderer.invoke('idea:collapse-quick'),
    setQuickWindowPinned: (pinned) => ipcRenderer.invoke('idea:set-quick-pinned', pinned),
    getDockState: () => ipcRenderer.invoke('idea:get-dock-state'),
    moveDock: (x, y) => ipcRenderer.invoke('idea:move-dock', x, y),
    snapDock: () => ipcRenderer.invoke('idea:snap-dock'),
    readClipboardText: () => ipcRenderer.invoke('idea:read-clipboard'),
    exportMarkdown: (markdown, defaultFileName) =>
      ipcRenderer.invoke('idea:export-markdown', markdown, defaultFileName),
    openFullVault: () => ipcRenderer.invoke('idea:open-full-vault'),
    onOpenFullVault: (callback) => subscribe('idea:open-full-vault', callback),
    onChanged: (callback) => subscribe('idea:changed', callback),
    onFocusInput: (callback) => subscribe('idea:focus-input', callback),
    onDockState: (callback) => subscribe('idea:dock-state', callback)
  },
  meeting: {
    getModelsState: () => ipcRenderer.invoke('meeting:models-state'),
    setModelMirror: (mirror) => ipcRenderer.invoke('meeting:models-mirror', mirror),
    downloadModels: (modelIds) => ipcRenderer.invoke('meeting:models-download', modelIds),
    cancelModelDownload: () => ipcRenderer.invoke('meeting:models-cancel'),
    importModelFile: (modelId) => ipcRenderer.invoke('meeting:models-import', modelId),
    openModelsDir: () => ipcRenderer.invoke('meeting:models-open-dir'),
    onModelProgress: (callback) => subscribe('meeting:model-progress', callback),
    startRecording: (input) => ipcRenderer.invoke('meeting:record-start', input),
    pushRecordingChunk: (meetingId, pcm16) =>
      ipcRenderer.invoke('meeting:record-chunk', meetingId, pcm16),
    stopRecording: (meetingId, options) =>
      ipcRenderer.invoke('meeting:record-stop', meetingId, options),
    cancelRecording: (meetingId) => ipcRenderer.invoke('meeting:record-cancel', meetingId),
    onLiveCaption: (callback) => subscribe('meeting:live-caption', callback),
    beginImportAudio: (input) => ipcRenderer.invoke('meeting:import-begin', input),
    appendImportChunk: (meetingId, pcm16) =>
      ipcRenderer.invoke('meeting:import-chunk', meetingId, pcm16),
    finishImportAudio: (meetingId, options) =>
      ipcRenderer.invoke('meeting:import-finish', meetingId, options),
    reprocessMeeting: (meetingId, options) =>
      ipcRenderer.invoke('meeting:reprocess', meetingId, options),
    onJobProgress: (callback) => subscribe('meeting:job-progress', callback),
    list: () => ipcRenderer.invoke('meeting:list'),
    get: (id) => ipcRenderer.invoke('meeting:get', id),
    update: (patch) => ipcRenderer.invoke('meeting:update', patch),
    renameSpeaker: (meetingId, speakerId, name) =>
      ipcRenderer.invoke('meeting:rename-speaker', meetingId, speakerId, name),
    updateSegment: (meetingId, segmentId, patch) =>
      ipcRenderer.invoke('meeting:update-segment', meetingId, segmentId, patch),
    delete: (id) => ipcRenderer.invoke('meeting:delete', id),
    exportMarkdown: (markdown, defaultFileName) =>
      ipcRenderer.invoke('meeting:export-markdown', markdown, defaultFileName),
    onMeetingsChanged: (callback) => subscribe('meeting:changed', callback)
  },
  onToggleSearch: (callback) => subscribe('global:toggle-search', callback)
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', {} as ElectronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore
  window.electron = {} as ElectronAPI
  // @ts-ignore
  window.api = api
}
