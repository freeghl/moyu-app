"use strict";
const electron = require("electron");
function subscribe(channel, callback) {
  const listener = (_event, payload) => callback(payload);
  electron.ipcRenderer.on(channel, listener);
  return () => {
    electron.ipcRenderer.removeListener(channel, listener);
  };
}
const api = {
  duel: {
    addresses: () => electron.ipcRenderer.invoke("duel:addresses"),
    host: (address, hero) => electron.ipcRenderer.send("duel:host", address, hero),
    join: (code, hero) => electron.ipcRenderer.send("duel:join", code, hero),
    input: (mask) => electron.ipcRenderer.send("duel:input", mask),
    choose: (hero, stage, ready) => electron.ipcRenderer.send("duel:choose", hero, stage, ready),
    leave: () => electron.ipcRenderer.send("duel:leave"),
    onEvent: (callback) => subscribe("duel:event", callback)
  },
  window: {
    minimize: () => electron.ipcRenderer.invoke("window:minimize"),
    maximize: () => electron.ipcRenderer.invoke("window:maximize"),
    close: () => electron.ipcRenderer.invoke("window:close"),
    isMaximized: () => electron.ipcRenderer.invoke("window:isMaximized"),
    onMaximizedChanged: (callback) => subscribe("window:maximized-changed", callback)
  },
  sitePreview: {
    show: (request) => electron.ipcRenderer.invoke("site-preview:show", request),
    hide: () => electron.ipcRenderer.invoke("site-preview:hide"),
    pin: (pinned) => electron.ipcRenderer.invoke("site-preview:pin", pinned),
    command: (command) => electron.ipcRenderer.invoke("site-preview:command", command),
    listSites: () => electron.ipcRenderer.invoke("site-preview:list-sites"),
    changeSite: (change) => electron.ipcRenderer.invoke("site-preview:change-site", change),
    onState: (callback) => subscribe("site-preview:state", callback)
  },
  prefs: {
    get: () => electron.ipcRenderer.invoke("prefs:get"),
    patch: (patch) => electron.ipcRenderer.invoke("prefs:patch", patch)
  },
  app: {
    version: () => electron.ipcRenderer.invoke("app:version"),
    dataDir: () => electron.ipcRenderer.invoke("app:data-dir"),
    openDataDir: () => electron.ipcRenderer.invoke("app:open-data-dir"),
    hideToTray: () => electron.ipcRenderer.invoke("app:hide-to-tray"),
    quit: () => electron.ipcRenderer.invoke("app:quit")
  },
  shortcuts: {
    apply: (bossKey, hideKey, summonKey, videoSummonKey, videoPreviousKey, videoNextKey, ideaKey) => electron.ipcRenderer.invoke(
      "shortcuts:apply",
      bossKey,
      hideKey,
      summonKey,
      videoSummonKey,
      videoPreviousKey,
      videoNextKey,
      ideaKey
    )
  },
  background: {
    select: () => electron.ipcRenderer.invoke("background:select"),
    load: (fileName) => electron.ipcRenderer.invoke("background:load", fileName),
    remove: (fileName) => electron.ipcRenderer.invoke("background:remove", fileName)
  },
  system: {
    getSnapshot: () => electron.ipcRenderer.invoke("system:getSnapshot"),
    getMetrics: () => electron.ipcRenderer.invoke("system:getMetrics"),
    getProcesses: () => electron.ipcRenderer.invoke("system:getProcesses"),
    killProcess: (pid) => electron.ipcRenderer.invoke("system:killProcess", pid)
  },
  ai: {
    getConfig: () => electron.ipcRenderer.invoke("ai:get-config"),
    saveProfile: (input) => electron.ipcRenderer.invoke("ai:save-profile", input),
    deleteProfile: (id) => electron.ipcRenderer.invoke("ai:delete-profile", id),
    setDefault: (id) => electron.ipcRenderer.invoke("ai:set-default", id),
    testConnection: (input) => electron.ipcRenderer.invoke("ai:test-connection", input),
    listModels: (input) => electron.ipcRenderer.invoke("ai:list-models", input),
    chat: (request) => electron.ipcRenderer.invoke("ai:chat", request),
    chatStream: (request) => electron.ipcRenderer.invoke("ai:chat-stream", request),
    abort: (requestId) => electron.ipcRenderer.invoke("ai:abort", requestId),
    onStreamChunk: (callback) => subscribe("ai:stream-chunk", callback)
  },
  timeCoach: {
    getStatus: () => electron.ipcRenderer.invoke("time-coach:get-status"),
    start: () => electron.ipcRenderer.invoke("time-coach:start"),
    pause: () => electron.ipcRenderer.invoke("time-coach:pause"),
    resume: () => electron.ipcRenderer.invoke("time-coach:resume"),
    stop: () => electron.ipcRenderer.invoke("time-coach:stop"),
    dismissBreakReminder: () => electron.ipcRenderer.invoke("time-coach:dismiss-break"),
    getDailySummary: (date) => electron.ipcRenderer.invoke("time-coach:get-daily-summary", date),
    getTrends: (days) => electron.ipcRenderer.invoke("time-coach:get-trends", days),
    getSettings: () => electron.ipcRenderer.invoke("time-coach:get-settings"),
    updateSettings: (patch) => electron.ipcRenderer.invoke("time-coach:update-settings", patch),
    listRules: () => electron.ipcRenderer.invoke("time-coach:list-rules"),
    saveRule: (input) => electron.ipcRenderer.invoke("time-coach:save-rule", input),
    deleteRule: (id) => electron.ipcRenderer.invoke("time-coach:delete-rule", id),
    reclassify: (req) => electron.ipcRenderer.invoke("time-coach:reclassify", req),
    getDailyNote: (date) => electron.ipcRenderer.invoke("time-coach:get-daily-note", date),
    saveDailyNote: (note) => electron.ipcRenderer.invoke("time-coach:save-daily-note", note),
    buildAiDigest: (date, days) => electron.ipcRenderer.invoke("time-coach:build-ai-digest", date, days),
    clearHistory: (date) => electron.ipcRenderer.invoke("time-coach:clear-history", date),
    onStatusChanged: (callback) => subscribe("time-coach:status-changed", callback)
  },
  hoverVideo: {
    openLogin: (source) => electron.ipcRenderer.invoke("hover-video:open-login", source),
    finishLogin: (source) => electron.ipcRenderer.invoke("hover-video:finish-login", source),
    onState: (callback) => subscribe("hover-video:state", callback)
  },
  wallpaper: {
    getState: () => electron.ipcRenderer.invoke("wallpaper:get-state"),
    scan: (customWorkshopPath) => electron.ipcRenderer.invoke("wallpaper:scan", customWorkshopPath),
    selectWorkshopDir: () => electron.ipcRenderer.invoke("wallpaper:select-workshop-dir"),
    setActive: (id) => electron.ipcRenderer.invoke("wallpaper:set-active", id),
    toggleFavorite: (id) => electron.ipcRenderer.invoke("wallpaper:toggle-favorite", id),
    updatePlayback: (patch) => electron.ipcRenderer.invoke("wallpaper:update-playback", patch),
    setUserProperty: (wallpaperId, key, value) => electron.ipcRenderer.invoke("wallpaper:set-user-property", wallpaperId, key, value),
    launchScene: (id) => electron.ipcRenderer.invoke("wallpaper:launch-scene", id),
    stopScene: () => electron.ipcRenderer.invoke("wallpaper:stop-scene"),
    getWebPreloadPath: () => electron.ipcRenderer.invoke("wallpaper:get-web-preload-path"),
    onStateChanged: (callback) => subscribe("wallpaper:state-changed", callback),
    onPlaybackCommand: (callback) => subscribe("wallpaper:playback-command", callback)
  },
  cookieSync: {
    detectBrowsers: () => electron.ipcRenderer.invoke("cookie-sync:detect-browsers"),
    selectProfileDir: () => electron.ipcRenderer.invoke("cookie-sync:select-profile-dir"),
    readBrowserCookies: (request) => electron.ipcRenderer.invoke("cookie-sync:read-browser-cookies", request),
    parseCookieText: (text, urlOrDomain) => electron.ipcRenderer.invoke("cookie-sync:parse-cookie-text", text, urlOrDomain),
    injectCookies: (request) => electron.ipcRenderer.invoke("cookie-sync:inject-cookies", request),
    listInjectedCookies: (url, partition) => electron.ipcRenderer.invoke("cookie-sync:list-injected-cookies", url, partition),
    clearSiteCookies: (url) => electron.ipcRenderer.invoke("cookie-sync:clear-site-cookies", url)
  },
  update: {
    getState: () => electron.ipcRenderer.invoke("update:get-state"),
    check: () => electron.ipcRenderer.invoke("update:check"),
    download: () => electron.ipcRenderer.invoke("update:download"),
    install: () => electron.ipcRenderer.invoke("update:install"),
    onState: (callback) => subscribe("update:state", callback)
  },
  cleaner: {
    scan: (options) => electron.ipcRenderer.invoke("cleaner:scan", options),
    abortScan: () => electron.ipcRenderer.invoke("cleaner:abort-scan"),
    clean: (request) => electron.ipcRenderer.invoke("cleaner:clean", request),
    selectDir: () => electron.ipcRenderer.invoke("cleaner:select-dir"),
    openPath: (targetPath) => electron.ipcRenderer.invoke("cleaner:open-path", targetPath),
    onProgress: (callback) => subscribe("cleaner:progress", callback)
  },
  idea: {
    list: () => electron.ipcRenderer.invoke("idea:list"),
    add: (input) => electron.ipcRenderer.invoke("idea:add", input),
    update: (input) => electron.ipcRenderer.invoke("idea:update", input),
    delete: (id) => electron.ipcRenderer.invoke("idea:delete", id),
    openQuickWindow: () => electron.ipcRenderer.invoke("idea:open-quick"),
    collapseQuickWindow: () => electron.ipcRenderer.invoke("idea:collapse-quick"),
    setQuickWindowPinned: (pinned) => electron.ipcRenderer.invoke("idea:set-quick-pinned", pinned),
    getDockState: () => electron.ipcRenderer.invoke("idea:get-dock-state"),
    moveDock: (x, y) => electron.ipcRenderer.invoke("idea:move-dock", x, y),
    snapDock: () => electron.ipcRenderer.invoke("idea:snap-dock"),
    readClipboardText: () => electron.ipcRenderer.invoke("idea:read-clipboard"),
    exportMarkdown: (markdown, defaultFileName) => electron.ipcRenderer.invoke("idea:export-markdown", markdown, defaultFileName),
    openFullVault: () => electron.ipcRenderer.invoke("idea:open-full-vault"),
    onOpenFullVault: (callback) => subscribe("idea:open-full-vault", callback),
    onChanged: (callback) => subscribe("idea:changed", callback),
    onFocusInput: (callback) => subscribe("idea:focus-input", callback),
    onDockState: (callback) => subscribe("idea:dock-state", callback)
  },
  onToggleBoss: (callback) => subscribe("moyu:toggle-boss", callback),
  onToggleSearch: (callback) => subscribe("global:toggle-search", callback)
};
if (process.contextIsolated) {
  try {
    electron.contextBridge.exposeInMainWorld("electron", {});
    electron.contextBridge.exposeInMainWorld("api", api);
  } catch (error) {
    console.error(error);
  }
} else {
  window.electron = {};
  window.api = api;
}
