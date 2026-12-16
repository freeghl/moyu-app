"use strict";
const electron = require("electron");
const path$1 = require("path");
const koffi = require("koffi");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const node_fs = require("node:fs");
const crypto$1 = require("crypto");
const promises = require("fs/promises");
const node_child_process = require("node:child_process");
const node_util = require("node:util");
const si = require("systeminformation");
const node_readline = require("node:readline");
const child_process = require("child_process");
const util = require("util");
const node_module = require("node:module");
const os = require("node:os");
const initSqlJs = require("sql.js");
const electronUpdater = require("electron-updater");
const node_net = require("node:net");
const fs$1 = require("fs");
const stream = require("stream");
function _interopNamespaceDefault(e) {
  const n = Object.create(null, { [Symbol.toStringTag]: { value: "Module" } });
  if (e) {
    for (const k in e) {
      if (k !== "default") {
        const d = Object.getOwnPropertyDescriptor(e, k);
        Object.defineProperty(n, k, d.get ? d : {
          enumerable: true,
          get: () => e[k]
        });
      }
    }
  }
  n.default = e;
  return Object.freeze(n);
}
const koffi__namespace = /* @__PURE__ */ _interopNamespaceDefault(koffi);
const si__namespace = /* @__PURE__ */ _interopNamespaceDefault(si);
const is = {
  dev: !electron.app.isPackaged
};
const platform = {
  isWindows: process.platform === "win32",
  isMacOS: process.platform === "darwin",
  isLinux: process.platform === "linux"
};
const electronApp = {
  setAppUserModelId(id) {
    if (platform.isWindows)
      electron.app.setAppUserModelId(is.dev ? process.execPath : id);
  },
  setAutoLaunch(auto) {
    if (platform.isLinux)
      return false;
    const isOpenAtLogin = () => {
      return electron.app.getLoginItemSettings().openAtLogin;
    };
    if (isOpenAtLogin() !== auto) {
      electron.app.setLoginItemSettings({
        openAtLogin: auto,
        path: process.execPath
      });
      return isOpenAtLogin() === auto;
    } else {
      return true;
    }
  },
  skipProxy() {
    return electron.session.defaultSession.setProxy({ mode: "direct" });
  }
};
const optimizer = {
  watchWindowShortcuts(window, shortcutOptions) {
    if (!window)
      return;
    const { webContents } = window;
    const { escToCloseWindow = false, zoom = false } = shortcutOptions || {};
    webContents.on("before-input-event", (event, input) => {
      if (input.type === "keyDown") {
        if (!is.dev) {
          if (input.code === "KeyR" && (input.control || input.meta))
            event.preventDefault();
        } else {
          if (input.code === "F12") {
            if (webContents.isDevToolsOpened()) {
              webContents.closeDevTools();
            } else {
              webContents.openDevTools({ mode: "undocked" });
              console.log("Open dev tool...");
            }
          }
        }
        if (escToCloseWindow) {
          if (input.code === "Escape" && input.key !== "Process") {
            window.close();
            event.preventDefault();
          }
        }
        if (!zoom) {
          if (input.code === "Minus" && (input.control || input.meta))
            event.preventDefault();
          if (input.code === "Equal" && input.shift && (input.control || input.meta))
            event.preventDefault();
        }
      }
    });
  },
  registerFramelessWindowIpc() {
    electron.ipcMain.on("win:invoke", (event, action) => {
      const win = electron.BrowserWindow.fromWebContents(event.sender);
      if (win) {
        if (action === "show") {
          win.show();
        } else if (action === "showInactive") {
          win.showInactive();
        } else if (action === "min") {
          win.minimize();
        } else if (action === "max") {
          const isMaximized = win.isMaximized();
          if (isMaximized) {
            win.unmaximize();
          } else {
            win.maximize();
          }
        } else if (action === "close") {
          win.close();
        }
      }
    });
  }
};
class WindowService {
  static instance;
  mainWindow = null;
  constructor() {
  }
  static getInstance() {
    if (!WindowService.instance) {
      WindowService.instance = new WindowService();
    }
    return WindowService.instance;
  }
  setMainWindow(window) {
    this.mainWindow = window;
  }
  getMainWindow() {
    return this.mainWindow;
  }
  minimize() {
    this.mainWindow?.minimize();
  }
  maximize() {
    if (this.mainWindow?.isMaximized()) {
      this.mainWindow.unmaximize();
    } else {
      this.mainWindow?.maximize();
    }
  }
  close() {
    this.mainWindow?.close();
  }
  isMaximized() {
    return this.mainWindow?.isMaximized() ?? false;
  }
}
const windowService = WindowService.getInstance();
function isTrustedSender(event) {
  return event.senderFrame === event.sender.mainFrame;
}
function registerWindowIpc() {
  electron.ipcMain.handle("window:minimize", (event) => {
    if (!isTrustedSender(event)) return;
    windowService.minimize();
  });
  electron.ipcMain.handle("window:maximize", (event) => {
    if (!isTrustedSender(event)) return;
    windowService.maximize();
  });
  electron.ipcMain.handle("window:close", (event) => {
    if (!isTrustedSender(event)) return;
    windowService.close();
  });
  electron.ipcMain.handle("window:isMaximized", () => windowService.isMaximized());
}
function attachContextMenu(window) {
  window.webContents.on("context-menu", (_event, params) => {
    const items = [];
    if (params.isEditable) {
      items.push(
        { label: "撤销", role: "undo", enabled: params.editFlags.canUndo },
        { label: "重做", role: "redo", enabled: params.editFlags.canRedo },
        { type: "separator" },
        { label: "剪切", role: "cut", enabled: params.editFlags.canCut },
        { label: "复制", role: "copy", enabled: params.editFlags.canCopy },
        { label: "粘贴", role: "paste", enabled: params.editFlags.canPaste },
        { type: "separator" },
        { label: "全选", role: "selectAll", enabled: params.editFlags.canSelectAll }
      );
    } else if (params.selectionText.trim()) {
      items.push({ label: "复制", role: "copy" });
    }
    if (!items.length) return;
    electron.Menu.buildFromTemplate(items).popup({ window });
  });
}
function setupWindowEvents(window) {
  window.on("maximize", () => {
    window.webContents.send("window:maximized-changed", true);
  });
  window.on("unmaximize", () => {
    window.webContents.send("window:maximized-changed", false);
  });
  attachContextMenu(window);
}
function contains(bounds, point) {
  return point.x >= bounds.x && point.x < bounds.x + bounds.width && point.y >= bounds.y && point.y < bounds.y + bounds.height;
}
function toViewBounds(rect, zoom, window) {
  if (![rect?.x, rect?.y, rect?.width, rect?.height].every(Number.isFinite)) return;
  const x = Math.round(rect.x * zoom);
  const y = Math.round(rect.y * zoom);
  const width = Math.round((rect.x + rect.width) * zoom) - x;
  const height = Math.round((rect.y + rect.height) * zoom) - y;
  if (x < 0 || y < 0 || width <= 0 || height <= 0 || x + width > window.width || y + height > window.height) return;
  return { x, y, width, height };
}
function isHttps(url) {
  return URL.canParse(url) && new URL(url).protocol === "https:";
}
const TITLEBAR_HEIGHT = 42;
class SitePreviewService {
  constructor(window) {
    this.window = window;
    const hide = () => this.hide();
    window.on("blur", hide);
    window.on("hide", hide);
    window.on("minimize", hide);
    window.on("resize", hide);
    window.webContents.on("before-input-event", (event, input) => this.handleKey(event, input));
    window.webContents.on("did-start-navigation", (_event, _url, isInPlace, isMainFrame) => {
      if (isMainFrame && !isInPlace) this.hide();
    });
    window.on("closed", () => {
      this.reset();
      const contents = this.view?.webContents;
      if (contents && !contents.isDestroyed()) contents.close();
    });
  }
  view;
  cursorCheck;
  siteUrl;
  siteLoad;
  phase = "hidden";
  pinned = false;
  fullscreen = false;
  chromeTop = 0;
  editorBounds;
  triggerBounds;
  siteId;
  async show(request, url) {
    if (this.window.isDestroyed() || !this.window.isVisible() || !this.window.isFocused()) return;
    const windowBounds = this.window.getContentBounds();
    const zoom = this.window.webContents.getZoomFactor();
    const editor = toViewBounds(request.editor, zoom, windowBounds);
    if (!editor) return;
    const pinned = request.mode === "pinned";
    const trigger = request.trigger ? toViewBounds(request.trigger, zoom, windowBounds) : void 0;
    if (!pinned && (!trigger || !contains(trigger, this.getCursorPosition()))) return;
    const view = this.view ?? this.createView();
    this.siteId = request.siteId;
    this.editorBounds = editor;
    this.triggerBounds = trigger;
    this.chromeTop = Number.isFinite(request.chromeTop) ? Math.max(0, Math.min(Math.round(request.chromeTop), Math.max(0, editor.height - 60))) : 0;
    this.pinned = pinned;
    this.fullscreen = false;
    this.layout();
    if (this.siteUrl === url && this.phase !== "loading") {
      this.phase = "ready";
      view.setVisible(true);
      this.startCursorCheck();
      this.emitState();
      return;
    }
    this.stopCursorCheck();
    this.phase = "loading";
    this.emitState();
    if (this.siteUrl !== url) {
      this.siteUrl = url;
      const loading = view.webContents.loadURL(url);
      this.siteLoad = loading;
      try {
        await loading;
      } catch {
        if (this.siteLoad !== loading) return;
        this.phase = "error";
        this.siteUrl = void 0;
        this.emitState();
        throw new Error("预览站点加载失败");
      } finally {
        if (this.siteLoad === loading) this.siteLoad = void 0;
      }
    }
    if (this.window.isDestroyed() || this.phase !== "loading") return;
    this.phase = "ready";
    view.setVisible(true);
    this.startCursorCheck();
    this.emitState();
  }
  hide() {
    if (this.phase === "hidden" && !this.cursorCheck) return;
    this.reset();
    this.emitState();
  }
  pin(pinned) {
    if (this.phase === "hidden") return;
    this.pinned = pinned;
    this.startCursorCheck();
    this.emitState();
  }
  command(command) {
    const contents = this.view?.webContents;
    if (!contents || contents.isDestroyed() || this.phase === "hidden") return;
    switch (command) {
      case "back":
        if (contents.navigationHistory.canGoBack()) contents.navigationHistory.goBack();
        break;
      case "forward":
        if (contents.navigationHistory.canGoForward()) contents.navigationHistory.goForward();
        break;
      case "reload":
        contents.reload();
        break;
      case "fullscreen":
        this.fullscreen = !this.fullscreen;
        this.layout();
        break;
      case "close":
        this.hide();
        return;
    }
    this.emitState();
  }
  emitState() {
    if (this.window.isDestroyed()) return;
    const state = {
      phase: this.phase,
      siteId: this.siteId,
      pinned: this.pinned,
      fullscreen: this.fullscreen
    };
    this.window.webContents.send("site-preview:state", state);
  }
  reset() {
    this.stopCursorCheck();
    this.phase = "hidden";
    this.pinned = false;
    this.fullscreen = false;
    this.editorBounds = void 0;
    this.triggerBounds = void 0;
    this.siteId = void 0;
    if (!this.view || this.window.isDestroyed()) return;
    const restoreFocus = this.window.isFocused() && this.view.webContents.isFocused();
    this.view.setVisible(false);
    if (restoreFocus) this.window.webContents.focus();
  }
  layout() {
    if (!this.view || !this.editorBounds) return;
    if (this.fullscreen) {
      const bounds = this.window.getContentBounds();
      this.view.setBounds({ x: 0, y: TITLEBAR_HEIGHT, width: bounds.width, height: Math.max(1, bounds.height - TITLEBAR_HEIGHT) });
      return;
    }
    const editor = this.editorBounds;
    this.view.setBounds({
      x: editor.x,
      y: editor.y + this.chromeTop,
      width: editor.width,
      height: Math.max(1, editor.height - this.chromeTop)
    });
  }
  startCursorCheck() {
    this.stopCursorCheck();
    const editor = this.editorBounds;
    if (this.pinned || !editor) return;
    const trigger = this.triggerBounds;
    this.cursorCheck = setInterval(() => {
      const cursor = this.getCursorPosition();
      if (contains(editor, cursor)) return;
      if (trigger && contains(trigger, cursor)) return;
      this.hide();
    }, 32);
  }
  stopCursorCheck() {
    if (!this.cursorCheck) return;
    clearInterval(this.cursorCheck);
    this.cursorCheck = void 0;
  }
  getCursorPosition() {
    const cursor = electron.screen.getCursorScreenPoint();
    const window = this.window.getContentBounds();
    return { x: cursor.x - window.x, y: cursor.y - window.y };
  }
  handleKey(event, input) {
    const contents = this.view?.webContents;
    if (this.phase === "hidden" || !contents || input.type !== "keyDown") return;
    if (input.key === "Escape") {
      event.preventDefault();
      if (this.fullscreen) this.command("fullscreen");
      else this.hide();
    } else if (input.alt && input.key === "ArrowLeft") {
      event.preventDefault();
      this.command("back");
    } else if (input.alt && input.key === "ArrowRight") {
      event.preventDefault();
      this.command("forward");
    } else if ((input.control || input.meta) && input.key.toLowerCase() === "r") {
      event.preventDefault();
      this.command("reload");
    }
  }
  createView() {
    const view = new electron.WebContentsView({
      webPreferences: {
        partition: "site-preview",
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        disableDialogs: true
      }
    });
    const contents = view.webContents;
    const session = contents.session;
    contents.setAudioMuted(true);
    session.setPermissionCheckHandler(() => false);
    session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
    const preventDownload = (event) => event.preventDefault();
    session.on("will-download", preventDownload);
    contents.once("destroyed", () => session.off("will-download", preventDownload));
    contents.on("will-frame-navigate", (event) => {
      if (event.isMainFrame && !isHttps(event.url)) event.preventDefault();
    });
    contents.on("will-redirect", (event) => {
      if (event.isMainFrame && !isHttps(event.url)) event.preventDefault();
    });
    contents.setWindowOpenHandler(({ url, postBody }) => {
      if (this.phase !== "hidden" && !postBody && isHttps(url)) void contents.loadURL(url).catch(() => void 0);
      return { action: "deny" };
    });
    contents.on("before-input-event", (event, input) => this.handleKey(event, input));
    contents.on("render-process-gone", () => {
      this.siteUrl = void 0;
      this.stopCursorCheck();
      this.phase = "error";
      view.setVisible(false);
      this.emitState();
    });
    view.setVisible(false);
    this.window.contentView.addChildView(view);
    this.view = view;
    return view;
  }
}
const defaultSites = [
  { id: "quick-draw", name: "Quick, Draw!", url: "https://quickdraw.withgoogle.com/" },
  { id: "gcores", name: "机核 GCORES", url: "https://www.gcores.com/" },
  { id: "radio-garden", name: "Radio Garden", url: "https://radio.garden/" },
  { id: "arts-and-culture", name: "Google Arts & Culture", url: "https://artsandculture.google.com/" },
  { id: "nasa", name: "NASA 每日一图", url: "https://www.nasa.gov/image-of-the-day/" }
];
function normalizeUrl$1(value) {
  if (typeof value !== "string") return;
  const address = value.trim();
  if (!/^https:\/\//i.test(address) || !URL.canParse(address)) return;
  const url = new URL(address);
  if (!url.username && !url.password) return url.href;
}
function isSavedSite(value) {
  if (!value || typeof value !== "object") return false;
  const site = value;
  return typeof site.id === "string" && typeof site.name === "string" && Boolean(normalizeUrl$1(site.url));
}
class SiteStore {
  sites;
  writes = Promise.resolve();
  get filePath() {
    return path.join(electron.app.getPath("userData"), "sites.json");
  }
  /** 旧版本使用的文件名，用于平滑迁移 */
  get legacyPath() {
    return path.join(electron.app.getPath("userData"), "moyu-sites.json");
  }
  list() {
    return this.writes.then(() => this.read());
  }
  change(change) {
    const result = this.writes.then(() => this.apply(change));
    this.writes = result.then(() => void 0, () => void 0);
    return result;
  }
  read() {
    this.sites ??= this.load().catch((error) => {
      this.sites = void 0;
      throw error;
    });
    return this.sites;
  }
  async load() {
    const saved = await this.readFrom(this.filePath);
    if (saved) return saved;
    const legacy = await this.readFrom(this.legacyPath);
    if (!legacy) return [...defaultSites];
    await this.persist(legacy).catch(() => void 0);
    return legacy;
  }
  async readFrom(path2) {
    try {
      const saved = JSON.parse(await fs.readFile(path2, "utf8"));
      return Array.isArray(saved) && saved.every(isSavedSite) ? saved : void 0;
    } catch {
      return void 0;
    }
  }
  async apply(change) {
    const sites = await this.read();
    if (change?.type === "remove") {
      if (!sites.some((site2) => site2.id === change.id)) return { error: "该网站已不存在" };
      const updated2 = sites.filter((site2) => site2.id !== change.id);
      await this.persist(updated2);
      return { sites: updated2 };
    }
    if (change?.type !== "save" || typeof change.name !== "string") return { error: "网站信息无效" };
    const name = change.name.trim();
    const url = normalizeUrl$1(change.url);
    if (!name) return { error: "请输入网站名称" };
    if (!url) return { error: "请输入以 https:// 开头且不含账号密码的网址" };
    if (change.id !== void 0 && !sites.some((site2) => site2.id === change.id)) return { error: "该网站已不存在" };
    if (sites.some((site2) => site2.url === url && site2.id !== change.id)) return { error: "该网址已添加" };
    const site = { id: change.id ?? crypto.randomUUID(), name, url };
    const updated = change.id === void 0 ? [...sites, site] : sites.map((item) => item.id === change.id ? site : item);
    await this.persist(updated);
    return { sites: updated, selectedId: change.id === void 0 ? site.id : void 0 };
  }
  async persist(sites) {
    const destination = this.filePath;
    const temporary = `${destination}.${crypto.randomUUID()}.tmp`;
    try {
      await fs.writeFile(temporary, JSON.stringify(sites, null, 2), { flag: "wx" });
      await fs.rename(temporary, destination);
      this.sites = Promise.resolve(sites);
    } finally {
      await fs.rm(temporary, { force: true }).catch(() => void 0);
    }
  }
}
const siteStore = new SiteStore();
const previews = /* @__PURE__ */ new Map();
function setupSitePreview(window) {
  const id = window.webContents.id;
  previews.set(id, new SitePreviewService(window));
  window.once("closed", () => previews.delete(id));
}
function hideSitePreview(window) {
  if (window.isDestroyed()) return;
  previews.get(window.webContents.id)?.hide();
}
function getPreview(event) {
  if (!isTrustedSender(event)) return;
  return previews.get(event.sender.id);
}
function registerSitePreviewIpc() {
  electron.ipcMain.handle("site-preview:show", async (event, request) => {
    const preview = getPreview(event);
    if (!preview || !request || typeof request.siteId !== "string") return;
    const sites = await siteStore.list();
    const site = sites.find((item) => item.id === request.siteId);
    if (site) await preview.show(request, site.url);
  });
  electron.ipcMain.handle("site-preview:hide", (event) => getPreview(event)?.hide());
  electron.ipcMain.handle("site-preview:pin", (event, pinned) => getPreview(event)?.pin(pinned === true));
  electron.ipcMain.handle("site-preview:command", (event, command) => {
    const allowed = ["back", "forward", "reload", "fullscreen", "close"];
    if (!allowed.includes(command)) return;
    getPreview(event)?.command(command);
  });
  electron.ipcMain.handle("site-preview:list-sites", (event) => {
    if (getPreview(event)) return siteStore.list();
  });
  electron.ipcMain.handle("site-preview:change-site", (event, change) => {
    if (getPreview(event)) return siteStore.change(change);
  });
}
const CATEGORIES = [
  { id: "dev", name: "开发工具", icon: "code-bracket" },
  { id: "network", name: "网络工具", icon: "globe-alt" },
  { id: "image", name: "图片工具", icon: "photo" },
  { id: "file", name: "文件工具", icon: "folder" },
  { id: "crypto", name: "加密工具", icon: "lock-closed" },
  { id: "ai", name: "AI 工具", icon: "sparkles" },
  { id: "system", name: "系统工具", icon: "computer-desktop" },
  { id: "game", name: "游戏", icon: "gamepad" }
];
const CATEGORY_IDS = CATEGORIES.map((item) => item.id);
const HOVER_VIDEO_WIDTH = 270;
const HOVER_VIDEO_HEIGHT = 480;
const HOVER_VIDEO_SOURCE_IDS = ["tiktok", "douyin", "bilibili"];
function isHoverVideoSourceId(value) {
  return typeof value === "string" && HOVER_VIDEO_SOURCE_IDS.includes(value);
}
const WORKSPACES = ["home", "all", "favorites", "recent", "settings"];
const MAX_FILES = 500;
const MAX_STRING = 2048;
function createDefaultPreferences() {
  return {
    settings: {
      closeToTray: false,
      restoreSession: true,
      bossKey: "Alt+Q",
      hideKey: "Alt+H",
      summonKey: "CommandOrControl+Shift+K",
      videoSummonKey: "CommandOrControl+Alt+V",
      videoPreviousKey: "CommandOrControl+Up",
      videoNextKey: "CommandOrControl+Down",
      ideaKey: "Alt+I"
    },
    window: { width: 1400, height: 900, maximized: false },
    session: {
      tabs: [],
      activeToolId: null,
      workspace: "home",
      category: null,
      sidebarCollapsed: false,
      collapsedCategories: []
    },
    favorites: [],
    recentTools: [],
    tools: {},
    hoverVideo: {
      enabled: false,
      muted: true,
      sources: [...HOVER_VIDEO_SOURCE_IDS]
    }
  };
}
function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function readBoolean(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}
function readNumber(value, fallback, min, max) {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
}
function readText(value, fallback, maxLength = 64) {
  return typeof value === "string" && value.length <= MAX_STRING ? value.slice(0, maxLength) : fallback;
}
function readStringArray(value, limit) {
  if (!Array.isArray(value)) return [];
  const result = [];
  for (const item of value) {
    if (item === void 0) continue;
    if (typeof item !== "string" || !item || item.length > 128) continue;
    if (!result.includes(item)) result.push(item);
    if (result.length >= limit) break;
  }
  return result;
}
function readCategories(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => CATEGORY_IDS.includes(item));
}
function readWindow(value, fallback) {
  if (!isRecord(value)) return { ...fallback };
  return {
    x: typeof value.x === "number" && Number.isFinite(value.x) ? readNumber(value.x, 0, -2e4, 2e4) : void 0,
    y: typeof value.y === "number" && Number.isFinite(value.y) ? readNumber(value.y, 0, -2e4, 2e4) : void 0,
    width: readNumber(value.width, fallback.width, 960, 8e3),
    height: readNumber(value.height, fallback.height, 640, 8e3),
    maximized: readBoolean(value.maximized, false)
  };
}
function readSession(value, fallback) {
  if (!isRecord(value)) return { ...fallback };
  const workspace = WORKSPACES.includes(value.workspace) ? value.workspace : fallback.workspace;
  const category = CATEGORY_IDS.includes(value.category) ? value.category : null;
  return {
    tabs: readStringArray(value.tabs, 24),
    activeToolId: typeof value.activeToolId === "string" ? value.activeToolId : null,
    workspace,
    category,
    sidebarCollapsed: readBoolean(value.sidebarCollapsed, fallback.sidebarCollapsed),
    collapsedCategories: readCategories(value.collapsedCategories)
  };
}
function readTools(value) {
  if (!isRecord(value)) return {};
  const tools = {};
  for (const [key, state] of Object.entries(value)) {
    if (!isRecord(state) || key.length > 128) continue;
    tools[key] = state;
  }
  return tools;
}
function readHoverVideo(value, fallback) {
  if (!isRecord(value)) return { ...fallback };
  const sources = [];
  if (Array.isArray(value.sources)) {
    for (const item of value.sources) {
      if (typeof item !== "string" || !HOVER_VIDEO_SOURCE_IDS.includes(item)) continue;
      if (sources.includes(item)) continue;
      sources.push(item);
    }
  }
  return {
    enabled: readBoolean(value.enabled, fallback.enabled),
    muted: readBoolean(value.muted, fallback.muted),
    sources: sources.length ? sources : [...fallback.sources]
  };
}
function normalizePreferences(raw) {
  const defaults = createDefaultPreferences();
  if (!isRecord(raw)) return defaults;
  const settings = isRecord(raw.settings) ? raw.settings : {};
  const legacyBossKeyWasHide = !("hideKey" in settings) && settings.bossKey === "CommandOrControl+Shift+H";
  return {
    settings: {
      closeToTray: readBoolean(settings.closeToTray, defaults.settings.closeToTray),
      restoreSession: readBoolean(settings.restoreSession, defaults.settings.restoreSession),
      bossKey: legacyBossKeyWasHide ? defaults.settings.bossKey : readText(settings.bossKey, defaults.settings.bossKey),
      hideKey: readText(settings.hideKey, defaults.settings.hideKey),
      summonKey: readText(settings.summonKey, defaults.settings.summonKey),
      videoSummonKey: readText(settings.videoSummonKey, defaults.settings.videoSummonKey),
      videoPreviousKey: readText(settings.videoPreviousKey, defaults.settings.videoPreviousKey),
      videoNextKey: readText(settings.videoNextKey, defaults.settings.videoNextKey),
      ideaKey: readText(settings.ideaKey, defaults.settings.ideaKey)
    },
    window: readWindow(raw.window, defaults.window),
    session: readSession(raw.session, defaults.session),
    favorites: readStringArray(raw.favorites, MAX_FILES),
    recentTools: readStringArray(raw.recentTools, 30),
    tools: readTools(raw.tools),
    hoverVideo: readHoverVideo(raw.hoverVideo, defaults.hoverVideo)
  };
}
function mergePreferences(base, patch) {
  return {
    settings: { ...base.settings, ...patch.settings },
    window: { ...base.window, ...patch.window },
    session: { ...base.session, ...patch.session },
    favorites: patch.favorites ?? base.favorites,
    recentTools: patch.recentTools ?? base.recentTools,
    tools: { ...base.tools, ...patch.tools },
    hoverVideo: { ...base.hoverVideo, ...patch.hoverVideo }
  };
}
class PreferenceStore {
  state;
  cached;
  writes = Promise.resolve();
  listeners = /* @__PURE__ */ new Set();
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  notify(preferences2) {
    for (const listener of this.listeners) {
      try {
        listener(preferences2);
      } catch {
      }
    }
  }
  get filePath() {
    return path.join(electron.app.getPath("userData"), "preferences.json");
  }
  get() {
    return this.writes.then(() => this.read());
  }
  patch(patch) {
    const run = this.writes.then(async () => {
      const base = await this.read();
      const next = normalizePreferences(mergePreferences(base, patch));
      await this.persist(next);
      this.state = Promise.resolve(next);
      this.cached = next;
      this.notify(next);
      return next;
    });
    this.writes = run.then(() => void 0, () => void 0);
    return run;
  }
  /** 退出前同步落盘（窗口尺寸等），避免异步写被进程退出裁掉 */
  patchSync(patch) {
    if (!this.cached) return;
    try {
      const next = normalizePreferences(mergePreferences(this.cached, patch));
      const destination = this.filePath;
      const temporary = `${destination}.${crypto.randomUUID()}.tmp`;
      node_fs.writeFileSync(temporary, JSON.stringify(next, null, 2));
      node_fs.renameSync(temporary, destination);
      this.state = Promise.resolve(next);
      this.cached = next;
      this.notify(next);
    } catch {
    }
  }
  read() {
    this.state ??= this.load().catch((error) => {
      this.state = void 0;
      throw error;
    });
    return this.state.then((value) => {
      this.cached = value;
      return value;
    });
  }
  async load() {
    try {
      const raw = JSON.parse(await fs.readFile(this.filePath, "utf8"));
      return normalizePreferences(raw);
    } catch (error) {
      if (error.code === "ENOENT") return createDefaultPreferences();
      await fs.copyFile(this.filePath, `${this.filePath}.broken-${Date.now()}.json`).catch(() => void 0);
      return createDefaultPreferences();
    }
  }
  async persist(preferences2) {
    const destination = this.filePath;
    const temporary = `${destination}.${crypto.randomUUID()}.tmp`;
    try {
      await fs.writeFile(temporary, JSON.stringify(preferences2, null, 2), { flag: "wx" });
      await fs.rename(temporary, destination);
    } finally {
      await fs.rm(temporary, { force: true }).catch(() => void 0);
    }
  }
}
const preferenceStore = new PreferenceStore();
const MOUSE_BUTTON_IDS = ["MouseLeft", "MouseRight", "MouseMiddle", "MouseX1", "MouseX2"];
function isMouseShortcut(accelerator) {
  const last = accelerator.split("+").pop()?.trim();
  return MOUSE_BUTTON_IDS.includes(last);
}
function parseMouseShortcut(accelerator) {
  const parts = accelerator.split("+").map((part) => part.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  const button = parts[parts.length - 1];
  if (!MOUSE_BUTTON_IDS.includes(button)) return null;
  const shortcut = { button, control: false, alt: false, shift: false, meta: false };
  for (const part of parts.slice(0, -1)) {
    switch (part.toLowerCase()) {
      case "commandorcontrol":
      case "ctrl":
      case "control":
        shortcut.control = true;
        break;
      case "alt":
        shortcut.alt = true;
        break;
      case "shift":
        shortcut.shift = true;
        break;
      case "meta":
      case "command":
      case "cmd":
      case "win":
        shortcut.meta = true;
        break;
      default:
        return null;
    }
  }
  if (!shortcut.control && !shortcut.alt && !shortcut.shift && !shortcut.meta) return null;
  return shortcut;
}
const WH_MOUSE_LL = 14;
const WM_LBUTTONDOWN = 513;
const WM_LBUTTONUP = 514;
const WM_RBUTTONDOWN = 516;
const WM_RBUTTONUP = 517;
const WM_MBUTTONDOWN = 519;
const WM_MBUTTONUP = 520;
const WM_XBUTTONDOWN = 523;
const WM_XBUTTONUP = 524;
const VK_SHIFT = 16;
const VK_CONTROL = 17;
const VK_MENU = 18;
const VK_LWIN = 91;
const VK_RWIN = 92;
class MouseShortcutService {
  native = null;
  mouseProc = null;
  hook = null;
  registeredCallback = null;
  listeners = [];
  suppressed = /* @__PURE__ */ new Set();
  register(accelerator, callback) {
    if (process.platform !== "win32") return "鼠标组合键仅支持 Windows";
    const shortcut = parseMouseShortcut(accelerator);
    if (!shortcut) return "鼠标组合键至少需要 Ctrl / Alt / Shift / Win 之一";
    try {
      this.ensureHook();
    } catch {
      return "鼠标组合键监听初始化失败";
    }
    this.listeners.push({ accelerator, shortcut, callback });
    return void 0;
  }
  unregister(accelerator) {
    this.listeners = this.listeners.filter((listener) => listener.accelerator !== accelerator);
    if (!this.listeners.length) this.releaseHook();
  }
  unregisterAll() {
    this.listeners = [];
    this.releaseHook();
  }
  dispose() {
    this.unregisterAll();
  }
  ensureHook() {
    if (this.hook) return;
    const native = this.ensureNative();
    const proc = (nCode, wParam, lParam) => {
      let swallow = false;
      try {
        if (nCode >= 0) swallow = this.handleMessage(Number(wParam), lParam);
      } catch {
        swallow = false;
      }
      if (swallow) return 1;
      return native.callNext(null, nCode, wParam, lParam);
    };
    this.registeredCallback = koffi__namespace.register(proc, koffi__namespace.pointer(this.mouseProc));
    this.hook = native.setHook(WH_MOUSE_LL, this.registeredCallback, native.moduleHandle(null), 0);
    if (!this.hook) {
      koffi__namespace.unregister(this.registeredCallback);
      this.registeredCallback = null;
      throw new Error("SetWindowsHookExW failed");
    }
  }
  ensureNative() {
    if (this.native) return this.native;
    const user32 = koffi__namespace.load("user32.dll");
    const kernel32 = koffi__namespace.load("kernel32.dll");
    this.mouseProc = koffi__namespace.proto("__stdcall", "MouseProc", "intptr", ["int", "uintptr", "intptr"]);
    this.native = {
      setHook: user32.func("__stdcall", "SetWindowsHookExW", "void *", ["int", koffi__namespace.pointer(this.mouseProc), "void *", "uint32"]),
      unhook: user32.func("__stdcall", "UnhookWindowsHookEx", "bool", ["void *"]),
      callNext: user32.func("__stdcall", "CallNextHookEx", "intptr", ["void *", "int", "uintptr", "intptr"]),
      asyncKeyState: user32.func("__stdcall", "GetAsyncKeyState", "int16", ["int"]),
      moduleHandle: kernel32.func("__stdcall", "GetModuleHandleW", "void *", ["void *"])
    };
    return this.native;
  }
  releaseHook() {
    if (this.hook && this.native) this.native.unhook(this.hook);
    if (this.registeredCallback !== null) koffi__namespace.unregister(this.registeredCallback);
    this.hook = null;
    this.registeredCallback = null;
    this.suppressed.clear();
  }
  handleMessage(message, lParam) {
    const event = this.decodeButton(message, lParam);
    if (!event) return false;
    const { button, isDown } = event;
    if (!isDown) {
      if (!this.suppressed.has(button)) return false;
      this.suppressed.delete(button);
      return true;
    }
    let matched = false;
    for (const listener of this.listeners) {
      if (listener.shortcut.button === button && this.modifiersMatch(listener.shortcut)) {
        matched = true;
        listener.callback();
      }
    }
    if (!matched) return false;
    this.suppressed.add(button);
    return true;
  }
  decodeButton(message, lParam) {
    switch (message) {
      case WM_LBUTTONDOWN:
        return { button: "MouseLeft", isDown: true };
      case WM_LBUTTONUP:
        return { button: "MouseLeft", isDown: false };
      case WM_RBUTTONDOWN:
        return { button: "MouseRight", isDown: true };
      case WM_RBUTTONUP:
        return { button: "MouseRight", isDown: false };
      case WM_MBUTTONDOWN:
        return { button: "MouseMiddle", isDown: true };
      case WM_MBUTTONUP:
        return { button: "MouseMiddle", isDown: false };
      case WM_XBUTTONDOWN:
      case WM_XBUTTONUP: {
        const mouseData = koffi__namespace.decode(BigInt(lParam), 8, "uint32");
        const xButton = mouseData >> 16;
        const button = xButton === 1 ? "MouseX1" : xButton === 2 ? "MouseX2" : null;
        return button ? { button, isDown: message === WM_XBUTTONDOWN } : null;
      }
      default:
        return null;
    }
  }
  modifiersMatch(shortcut) {
    const native = this.native;
    if (!native) return false;
    const down = (vk) => (native.asyncKeyState(vk) & 32768) !== 0;
    if (shortcut.control !== down(VK_CONTROL)) return false;
    if (shortcut.alt !== down(VK_MENU)) return false;
    if (shortcut.shift !== down(VK_SHIFT)) return false;
    if (shortcut.meta !== (down(VK_LWIN) || down(VK_RWIN))) return false;
    return true;
  }
}
const mouseShortcutService = new MouseShortcutService();
class ShortcutService {
  keys = {
    bossKey: "",
    hideKey: "",
    summonKey: "",
    videoSummonKey: "",
    videoPreviousKey: "",
    videoNextKey: "",
    ideaKey: ""
  };
  handlers;
  hoverVideoActive = false;
  videoShortcutsRegistered = false;
  setHandlers(handlers) {
    this.handlers = handlers;
  }
  setHoverVideoActive(active) {
    if (this.hoverVideoActive === active) return { ok: true };
    this.hoverVideoActive = active;
    if (!active) {
      this.unregisterVideoShortcuts();
      return { ok: true };
    }
    const error = this.registerVideoShortcuts();
    return error ? { ok: false, error } : { ok: true };
  }
  apply(keys2) {
    const wanted = {
      bossKey: keys2.bossKey.trim(),
      hideKey: keys2.hideKey.trim(),
      summonKey: keys2.summonKey.trim(),
      videoSummonKey: keys2.videoSummonKey.trim(),
      videoPreviousKey: keys2.videoPreviousKey.trim(),
      videoNextKey: keys2.videoNextKey.trim(),
      ideaKey: keys2.ideaKey.trim()
    };
    const values = Object.values(wanted).filter(Boolean);
    if (new Set(values).size !== values.length) {
      return { ok: false, error: "快捷键不能使用同一个组合", saved: false };
    }
    this.unregisterAll();
    this.keys = wanted;
    const definitions = [
      { key: "bossKey", label: "老板键", run: () => this.handlers?.toggleBoss() },
      { key: "hideKey", label: "快速隐藏", run: () => this.handlers?.toggleHide() },
      { key: "summonKey", label: "全局唤出", run: () => this.handlers?.summon() },
      { key: "videoSummonKey", label: "视频播放", run: () => this.handlers?.toggleVideo() },
      { key: "ideaKey", label: "全局灵感快记", run: () => this.handlers?.toggleIdea() }
    ];
    const failures = definitions.map((definition) => this.tryRegister(wanted[definition.key], definition.run, definition.label)).filter((result) => Boolean(result));
    if (this.hoverVideoActive) {
      const videoFailure = this.registerVideoShortcuts();
      if (videoFailure) failures.push(videoFailure);
    }
    if (failures.length) return { ok: false, error: failures.join("；"), saved: true };
    return { ok: true, saved: true };
  }
  dispose() {
    this.hoverVideoActive = false;
    this.unregisterAll();
    this.keys = {
      bossKey: "",
      hideKey: "",
      summonKey: "",
      videoSummonKey: "",
      videoPreviousKey: "",
      videoNextKey: "",
      ideaKey: ""
    };
  }
  registerVideoShortcuts() {
    if (!this.hoverVideoActive || this.videoShortcutsRegistered) return;
    const failure = this.tryRegister(
      this.keys.videoPreviousKey,
      () => this.handlers?.previousVideo(),
      "视频上一条"
    ) || this.tryRegister(
      this.keys.videoNextKey,
      () => this.handlers?.nextVideo(),
      "视频下一条"
    );
    if (failure) {
      this.unregisterVideoShortcuts();
      return failure;
    }
    this.videoShortcutsRegistered = true;
  }
  unregisterVideoShortcuts() {
    this.unregisterAccelerator(this.keys.videoPreviousKey);
    this.unregisterAccelerator(this.keys.videoNextKey);
    this.videoShortcutsRegistered = false;
  }
  tryRegister(accelerator, callback, label) {
    if (!accelerator) return;
    if (isMouseShortcut(accelerator)) {
      const error = mouseShortcutService.register(accelerator, callback);
      return error ? `${label}「${accelerator}」${error}` : void 0;
    }
    try {
      const ok = electron.globalShortcut.register(accelerator, callback);
      return ok ? void 0 : `${label}「${accelerator}」已被其他程序占用`;
    } catch {
      return `${label}「${accelerator}」不是合法的快捷键组合`;
    }
  }
  unregisterAccelerator(accelerator) {
    if (!accelerator) return;
    if (isMouseShortcut(accelerator)) mouseShortcutService.unregister(accelerator);
    else electron.globalShortcut.unregister(accelerator);
  }
  unregisterAll() {
    this.unregisterVideoShortcuts();
    mouseShortcutService.unregisterAll();
    electron.globalShortcut.unregisterAll();
  }
}
const shortcutService = new ShortcutService();
class Lifecycle {
  quitting = false;
  isQuitting() {
    return this.quitting;
  }
  markQuitting() {
    this.quitting = true;
  }
  quit() {
    this.quitting = true;
    electron.app.quit();
  }
}
const lifecycle = new Lifecycle();
function registerPreferencesIpc() {
  electron.ipcMain.handle("prefs:get", () => preferenceStore.get());
  electron.ipcMain.handle("prefs:patch", (_event, patch) => {
    if (!patch || typeof patch !== "object" || Array.isArray(patch)) return preferenceStore.get();
    return preferenceStore.patch(patch);
  });
  electron.ipcMain.handle("app:version", () => electron.app.getVersion());
  electron.ipcMain.handle("app:data-dir", () => electron.app.getPath("userData"));
  electron.ipcMain.handle("app:open-data-dir", async (event) => {
    if (!isTrustedSender(event)) return;
    await electron.shell.openPath(electron.app.getPath("userData"));
  });
  electron.ipcMain.handle("app:hide-to-tray", (event) => {
    if (!isTrustedSender(event)) return;
    windowService.getMainWindow()?.hide();
  });
  electron.ipcMain.handle("app:quit", (event) => {
    if (!isTrustedSender(event)) return;
    lifecycle.quit();
  });
  electron.ipcMain.handle("shortcuts:apply", async (event, bossKey, hideKey, summonKey, videoSummonKey, videoPreviousKey, videoNextKey, ideaKey) => {
    if (!isTrustedSender(event)) return { ok: false, error: "来源不可信" };
    const keys2 = {
      bossKey: typeof bossKey === "string" ? bossKey : "",
      hideKey: typeof hideKey === "string" ? hideKey : "",
      summonKey: typeof summonKey === "string" ? summonKey : "",
      videoSummonKey: typeof videoSummonKey === "string" ? videoSummonKey : "",
      videoPreviousKey: typeof videoPreviousKey === "string" ? videoPreviousKey : "",
      videoNextKey: typeof videoNextKey === "string" ? videoNextKey : "",
      ideaKey: typeof ideaKey === "string" ? ideaKey : ""
    };
    const result = shortcutService.apply(keys2);
    if (result.saved ?? result.ok) await preferenceStore.patch({ settings: keys2 });
    return result;
  });
}
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 4e7;
const MIME_TYPES = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  bmp: "image/bmp"
};
function getBackgroundDirectory() {
  return path$1.join(electron.app.getPath("userData"), "backgrounds");
}
function getExtension(filePath) {
  return path$1.extname(filePath).slice(1).toLowerCase();
}
function resolveBackgroundPath(fileName) {
  if (typeof fileName !== "string" || !fileName || path$1.basename(fileName) !== fileName) {
    return null;
  }
  if (!MIME_TYPES[getExtension(fileName)]) return null;
  return path$1.join(getBackgroundDirectory(), fileName);
}
async function readValidatedImage(filePath) {
  const fileStats = await promises.stat(filePath);
  if (!fileStats.isFile()) throw new Error("请选择有效的图片文件。");
  if (fileStats.size > MAX_IMAGE_BYTES) throw new Error("图片大小不能超过 20 MB。");
  const image = electron.nativeImage.createFromPath(filePath);
  if (image.isEmpty()) throw new Error("无法读取这张图片，请选择有效的图片文件。");
  const { width, height } = image.getSize();
  if (width * height > MAX_IMAGE_PIXELS) throw new Error("图片分辨率过高，请选择更小的图片。");
  return promises.readFile(filePath);
}
function toDataUrl(buffer, extension) {
  return `data:${MIME_TYPES[extension]};base64,${buffer.toString("base64")}`;
}
const backgroundService = {
  async select() {
    const parent = windowService.getMainWindow();
    const options = {
      title: "选择应用背景图片",
      properties: ["openFile"],
      filters: [{ name: "图片文件", extensions: Object.keys(MIME_TYPES) }]
    };
    const result = parent && !parent.isDestroyed() ? await electron.dialog.showOpenDialog(parent, options) : await electron.dialog.showOpenDialog(options);
    const filePath = result.filePaths[0];
    if (result.canceled || !filePath) return null;
    const extension = getExtension(filePath);
    if (!MIME_TYPES[extension]) throw new Error("仅支持 PNG、JPG、WEBP、GIF 和 BMP 图片。");
    const buffer = await readValidatedImage(filePath);
    const fileStats = await promises.stat(filePath);
    const hash = crypto$1.createHash("sha256").update(filePath).update("\0").update(fileStats.mtimeMs.toString()).digest("hex").slice(0, 20);
    const fileName = `${hash}.${extension}`;
    const targetPath = path$1.join(getBackgroundDirectory(), fileName);
    await promises.mkdir(getBackgroundDirectory(), { recursive: true });
    await promises.copyFile(filePath, targetPath);
    return {
      fileName,
      originalName: path$1.basename(filePath),
      dataUrl: toDataUrl(buffer, extension)
    };
  },
  async load(fileName) {
    const filePath = resolveBackgroundPath(fileName);
    if (!filePath) return null;
    try {
      const extension = getExtension(filePath);
      const buffer = await readValidatedImage(filePath);
      return {
        fileName,
        originalName: fileName,
        dataUrl: toDataUrl(buffer, extension)
      };
    } catch {
      return null;
    }
  },
  async remove(fileName) {
    const filePath = resolveBackgroundPath(fileName);
    if (!filePath) return;
    try {
      await promises.unlink(filePath);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
};
function registerBackgroundIpc() {
  electron.ipcMain.handle("background:select", () => backgroundService.select());
  electron.ipcMain.handle("background:load", (_, fileName) => backgroundService.load(fileName));
  electron.ipcMain.handle("background:remove", (_, fileName) => backgroundService.remove(fileName));
}
const execFileAsync$1 = node_util.promisify(node_child_process.execFile);
let previousWindowsNetwork = null;
async function optional(promise, fallback) {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}
function mapDisks(disks) {
  return disks.filter((disk) => disk.size > 0).map((disk) => ({
    fs: disk.fs,
    type: disk.type,
    mount: disk.mount,
    size: disk.size,
    used: disk.used,
    available: disk.available,
    use: disk.use
  }));
}
function platformLabel(platform2) {
  const labels = {
    win32: "Windows",
    darwin: "macOS",
    linux: "Linux",
    freebsd: "FreeBSD",
    openbsd: "OpenBSD",
    android: "Android"
  };
  return labels[platform2] ?? platform2;
}
async function getWindowsNetworkMetrics() {
  const { stdout } = await execFileAsync$1("netstat", ["-e"], {
    encoding: "buffer",
    windowsHide: true
  });
  const output = new TextDecoder("gb18030").decode(stdout);
  const match = output.match(/^(?:字节|Bytes)\s+(\d+)\s+(\d+)/m);
  if (!match) return [];
  const rxBytes = Number(match[1]);
  const txBytes = Number(match[2]);
  const now = Date.now();
  let rxSec = null;
  let txSec = null;
  if (previousWindowsNetwork) {
    const seconds = (now - previousWindowsNetwork.at) / 1e3;
    if (seconds > 0) {
      rxSec = Math.max(0, (rxBytes - previousWindowsNetwork.rx) / seconds);
      txSec = Math.max(0, (txBytes - previousWindowsNetwork.tx) / seconds);
    }
  }
  previousWindowsNetwork = { rx: rxBytes, tx: txBytes, at: now };
  return [
    {
      iface: "all",
      ifaceName: "所有接口",
      operstate: "up",
      rxBytes,
      txBytes,
      rxSec,
      txSec
    }
  ];
}
const systemService = {
  async getSnapshot() {
    const capturedAt = (/* @__PURE__ */ new Date()).toISOString();
    const [os2, cpu, memory, disks, system, memoryModules, networkInterfaces, graphics, baseboard, bios, battery, storageDevices] = await Promise.all([
      si__namespace.osInfo(),
      si__namespace.cpu(),
      si__namespace.mem(),
      optional(si__namespace.fsSize(), []),
      optional(si__namespace.system(), {
        manufacturer: "",
        model: "",
        version: "",
        serial: "",
        uuid: "",
        sku: "",
        virtual: false
      }),
      optional(si__namespace.memLayout(), []),
      optional(si__namespace.networkInterfaces(), []),
      optional(si__namespace.graphics(), { controllers: [], displays: [] }),
      optional(si__namespace.baseboard(), null),
      optional(si__namespace.bios(), null),
      optional(si__namespace.battery(), null),
      optional(si__namespace.blockDevices(), [])
    ]);
    return {
      capturedAt,
      host: {
        hostname: os2.hostname,
        platform: os2.platform,
        platformLabel: platformLabel(os2.platform),
        arch: os2.arch,
        kernel: os2.kernel,
        osVersion: [os2.distro, os2.release].filter(Boolean).join(" "),
        osBuild: os2.build,
        uptime: si__namespace.time().uptime
      },
      system: {
        manufacturer: system.manufacturer,
        model: system.model,
        version: system.version,
        virtual: system.virtual
      },
      cpu: {
        manufacturer: cpu.manufacturer,
        brand: cpu.brand,
        family: cpu.family,
        model: cpu.model,
        speed: cpu.speed * 1e3,
        speedMax: cpu.speedMax * 1e3,
        cores: cpu.cores,
        physicalCores: cpu.physicalCores,
        processors: cpu.processors,
        socket: cpu.socket,
        cache: {
          l1d: cpu.cache.l1d,
          l1i: cpu.cache.l1i,
          l2: cpu.cache.l2,
          l3: cpu.cache.l3
        }
      },
      memoryTotal: memory.total,
      memoryModules: memoryModules.map((module) => ({
        bank: module.bank,
        size: module.size,
        type: module.type,
        clockSpeed: module.clockSpeed,
        formFactor: module.formFactor,
        manufacturer: module.manufacturer ?? ""
      })),
      disks: mapDisks(disks),
      storageDevices: storageDevices.filter((device) => Number(device.size) > 0).map((device) => ({
        name: device.name,
        model: device.model,
        type: device.type,
        fsType: device.fsType,
        mount: device.mount,
        size: Number(device.size),
        removable: device.removable,
        protocol: device.protocol
      })),
      networkInterfaces: networkInterfaces.map((network) => ({
        iface: network.iface,
        ifaceName: network.ifaceName,
        ip4: network.ip4,
        ip6: network.ip6,
        mac: network.mac,
        type: network.type,
        speed: network.speed,
        virtual: network.virtual
      })),
      graphics: graphics.controllers.map((controller) => ({
        model: controller.model || controller.name || "未知显卡",
        vendor: controller.vendor,
        vram: controller.vram ? controller.vram * 1024 * 1024 : 0,
        driverVersion: controller.driverVersion ?? ""
      })),
      displays: graphics.displays.map((display) => ({
        model: display.model || display.deviceName || "显示器",
        vendor: display.vendor,
        main: display.main,
        resolutionX: display.currentResX ?? display.resolutionX ?? 0,
        resolutionY: display.currentResY ?? display.resolutionY ?? 0,
        refreshRate: display.currentRefreshRate ?? 0
      })),
      motherboard: baseboard && (baseboard.manufacturer || baseboard.model) ? {
        manufacturer: baseboard.manufacturer,
        model: baseboard.model,
        version: baseboard.version,
        memMax: baseboard.memMax,
        memSlots: baseboard.memSlots
      } : null,
      bios: bios && (bios.vendor || bios.version) ? {
        vendor: bios.vendor,
        version: bios.version,
        releaseDate: bios.releaseDate,
        revision: bios.revision
      } : null,
      battery: battery && battery.hasBattery ? {
        hasBattery: battery.hasBattery,
        percent: battery.percent,
        isCharging: battery.isCharging,
        timeRemaining: battery.timeRemaining,
        cycleCount: battery.cycleCount
      } : null
    };
  },
  async getMetrics() {
    const [load, memory, disks, speed, temperature] = await Promise.all([
      si__namespace.currentLoad(),
      si__namespace.mem(),
      optional(si__namespace.fsSize(), []),
      optional(si__namespace.cpuCurrentSpeed(), { min: 0, max: 0, avg: 0, cores: [] }),
      optional(si__namespace.cpuTemperature(), null)
    ]);
    const network = process.platform === "win32" ? await optional(getWindowsNetworkMetrics(), []) : (await optional(si__namespace.networkStats(), [])).map((network2) => ({
      iface: network2.iface,
      ifaceName: network2.iface,
      operstate: network2.operstate,
      rxBytes: network2.rx_bytes,
      txBytes: network2.tx_bytes,
      rxSec: network2.rx_sec >= 0 ? network2.rx_sec : null,
      txSec: network2.tx_sec >= 0 ? network2.tx_sec : null
    }));
    return {
      capturedAt: (/* @__PURE__ */ new Date()).toISOString(),
      cpu: {
        currentLoad: load.currentLoad,
        currentLoadUser: load.currentLoadUser,
        currentLoadSystem: load.currentLoadSystem,
        currentLoadIdle: load.currentLoadIdle,
        loadAverage: load.avgLoad,
        cores: load.cpus.map((core, index) => ({ index, load: core.load })),
        speed: speed.avg * 1e3,
        temperature: temperature && temperature.main > 0 ? {
          main: temperature.main,
          max: temperature.max,
          sockets: temperature.socket ?? []
        } : null
      },
      memory: {
        total: memory.total,
        used: memory.used,
        free: memory.free,
        active: memory.active,
        available: memory.available,
        swaptotal: memory.swaptotal,
        swapused: memory.swapused,
        swapfree: memory.swapfree
      },
      disks: mapDisks(disks),
      network
    };
  },
  async getProcesses() {
    const result = await si__namespace.processes();
    const processes = result.list.map((process2) => ({
      pid: process2.pid,
      name: process2.name,
      pcpu: process2.cpu,
      pmem: process2.mem,
      memRss: process2.memRss * 1024,
      state: process2.state
    })).sort((a, b) => b.memRss - a.memRss || b.pcpu - a.pcpu).slice(0, 200);
    return {
      capturedAt: (/* @__PURE__ */ new Date()).toISOString(),
      total: result.all,
      running: result.running,
      blocked: result.blocked,
      sleeping: result.sleeping,
      processes
    };
  },
  async killProcess(pid) {
    if (!Number.isInteger(pid) || pid <= 0) {
      return { pid, success: false, message: "无效的进程 PID" };
    }
    if (pid === process.pid) {
      return { pid, success: false, message: "不能结束当前应用主进程" };
    }
    try {
      process.kill(pid, "SIGTERM");
      return { pid, success: true };
    } catch (error) {
      const code = error?.code;
      if (code === "ESRCH") {
        return { pid, success: false, message: "进程不存在或已退出" };
      }
      if (code === "EPERM") {
        return { pid, success: false, message: "权限不足，无法结束该进程" };
      }
      return {
        pid,
        success: false,
        message: error instanceof Error ? error.message : "结束进程失败"
      };
    }
  }
};
function registerSystemIpc() {
  electron.ipcMain.handle("system:getSnapshot", () => systemService.getSnapshot());
  electron.ipcMain.handle("system:getMetrics", () => systemService.getMetrics());
  electron.ipcMain.handle("system:getProcesses", () => systemService.getProcesses());
  electron.ipcMain.handle("system:killProcess", (_event, pid) => systemService.killProcess(pid));
}
const VALID_PROVIDERS = ["openai-compatible", "anthropic", "ollama"];
function clampNumber(value, fallback, min, max) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}
function normalizeUrl(raw) {
  return raw.trim().replace(/\/+$/, "");
}
function normalizeHeaderName(raw) {
  if (typeof raw !== "string") return void 0;
  const trimmed = raw.trim().slice(0, 128);
  return trimmed || void 0;
}
function normalizeHeaderPrefix(raw) {
  if (typeof raw !== "string") return void 0;
  return raw.trim().slice(0, 64);
}
function normalizeCustomHeaders(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return void 0;
  const result = {};
  for (const [key, value] of Object.entries(raw)) {
    const k = key.trim().slice(0, 128);
    const v = typeof value === "string" ? value.trim().slice(0, 1024) : "";
    if (k && v) result[k] = v;
  }
  return Object.keys(result).length ? result : void 0;
}
function maskSecret(secret) {
  const trimmed = secret.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 8) return `${trimmed.slice(0, 2)}****`;
  return `${trimmed.slice(0, 4)}****${trimmed.slice(-4)}`;
}
function encryptSecret(plain) {
  const trimmed = plain.trim();
  if (!trimmed) return void 0;
  if (electron.safeStorage.isEncryptionAvailable()) {
    const buffer = electron.safeStorage.encryptString(trimmed);
    return { encrypted: true, value: buffer.toString("base64") };
  }
  return { encrypted: false, value: Buffer.from(trimmed, "utf8").toString("base64") };
}
function decryptSecret(secret) {
  if (!secret?.value) return "";
  try {
    const buffer = Buffer.from(secret.value, "base64");
    if (secret.encrypted && electron.safeStorage.isEncryptionAvailable()) {
      return electron.safeStorage.decryptString(buffer);
    }
    return secret.encrypted ? "" : buffer.toString("utf8");
  } catch {
    return "";
  }
}
function toPublicProfile(item) {
  const plainKey = decryptSecret(item.secret);
  return {
    id: item.id,
    name: item.name,
    provider: item.provider,
    baseUrl: item.baseUrl,
    model: item.model,
    hasApiKey: Boolean(plainKey),
    maskedApiKey: maskSecret(plainKey),
    authHeaderName: item.authHeaderName,
    authHeaderPrefix: item.authHeaderPrefix,
    customHeaders: item.customHeaders,
    temperature: item.temperature,
    enabled: item.enabled,
    updatedAt: item.updatedAt
  };
}
function createEmptyConfig() {
  return { defaultProfileId: null, profiles: [] };
}
function normalizeStoredConfig(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return createEmptyConfig();
  const record = raw;
  const profiles = [];
  if (Array.isArray(record.profiles)) {
    for (const entry of record.profiles) {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
      const item = entry;
      const id = typeof item.id === "string" && item.id.trim() ? item.id.trim() : crypto.randomUUID();
      const provider = VALID_PROVIDERS.includes(item.provider) ? item.provider : "openai-compatible";
      let secret;
      if (item.secret && typeof item.secret === "object" && !Array.isArray(item.secret)) {
        const s = item.secret;
        if (typeof s.value === "string" && s.value) {
          secret = { encrypted: Boolean(s.encrypted), value: s.value };
        }
      }
      profiles.push({
        id,
        name: typeof item.name === "string" && item.name.trim() ? item.name.trim().slice(0, 80) : "未命名配置",
        provider,
        baseUrl: typeof item.baseUrl === "string" ? normalizeUrl(item.baseUrl).slice(0, 512) : "",
        model: typeof item.model === "string" ? item.model.trim().slice(0, 128) : "",
        secret,
        authHeaderName: normalizeHeaderName(item.authHeaderName),
        authHeaderPrefix: normalizeHeaderPrefix(item.authHeaderPrefix),
        customHeaders: normalizeCustomHeaders(item.customHeaders),
        temperature: clampNumber(item.temperature, 0.7, 0, 2),
        enabled: typeof item.enabled === "boolean" ? item.enabled : true,
        updatedAt: typeof item.updatedAt === "number" && Number.isFinite(item.updatedAt) ? item.updatedAt : Date.now()
      });
    }
  }
  const defaultId = typeof record.defaultProfileId === "string" ? record.defaultProfileId : null;
  const validDefault = defaultId && profiles.some((p) => p.id === defaultId) ? defaultId : profiles[0]?.id ?? null;
  return { defaultProfileId: validDefault, profiles };
}
class AiConfigStore {
  state;
  writes = Promise.resolve();
  get filePath() {
    return path.join(electron.app.getPath("userData"), "ai-config.json");
  }
  async getPublicConfig() {
    const config = await this.writes.then(() => this.read());
    return this.toPublicState(config);
  }
  async saveProfile(input) {
    const run = this.writes.then(async () => {
      const current = await this.read();
      const existing = input.id ? current.profiles.find((p) => p.id === input.id) : void 0;
      let nextSecret = existing?.secret;
      if (input.clearApiKey) {
        nextSecret = void 0;
      } else if (typeof input.apiKey === "string" && input.apiKey.trim()) {
        nextSecret = encryptSecret(input.apiKey);
      }
      const nextProfile = {
        id: existing?.id ?? crypto.randomUUID(),
        name: input.name.trim().slice(0, 80) || "未命名配置",
        provider: VALID_PROVIDERS.includes(input.provider) ? input.provider : "openai-compatible",
        baseUrl: normalizeUrl(input.baseUrl).slice(0, 512),
        model: input.model.trim().slice(0, 128),
        secret: nextSecret,
        authHeaderName: normalizeHeaderName(input.authHeaderName),
        authHeaderPrefix: normalizeHeaderPrefix(input.authHeaderPrefix),
        customHeaders: normalizeCustomHeaders(input.customHeaders),
        temperature: clampNumber(input.temperature, 0.7, 0, 2),
        enabled: input.enabled ?? existing?.enabled ?? true,
        updatedAt: Date.now()
      };
      const profiles = existing ? current.profiles.map((p) => p.id === existing.id ? nextProfile : p) : [nextProfile, ...current.profiles];
      const defaultProfileId = current.defaultProfileId ?? (nextProfile.enabled ? nextProfile.id : null);
      const next = { defaultProfileId, profiles };
      await this.persist(next);
      this.state = Promise.resolve(next);
      return this.toPublicState(next);
    });
    this.writes = run.then(() => void 0, () => void 0);
    return run;
  }
  async deleteProfile(id) {
    const run = this.writes.then(async () => {
      const current = await this.read();
      const profiles = current.profiles.filter((p) => p.id !== id);
      const defaultProfileId = current.defaultProfileId === id ? profiles.find((p) => p.enabled)?.id ?? profiles[0]?.id ?? null : current.defaultProfileId;
      const next = { defaultProfileId, profiles };
      await this.persist(next);
      this.state = Promise.resolve(next);
      return this.toPublicState(next);
    });
    this.writes = run.then(() => void 0, () => void 0);
    return run;
  }
  async setDefault(id) {
    const run = this.writes.then(async () => {
      const current = await this.read();
      const validId = id && current.profiles.some((p) => p.id === id) ? id : null;
      const next = { ...current, defaultProfileId: validId };
      await this.persist(next);
      this.state = Promise.resolve(next);
      return this.toPublicState(next);
    });
    this.writes = run.then(() => void 0, () => void 0);
    return run;
  }
  /** 仅在 Main 进程内部调用，解析真实密钥用于发起请求或测试连接 */
  async resolveForInput(input) {
    const config = await this.writes.then(() => this.read());
    const existing = input.id ? config.profiles.find((p) => p.id === input.id) : void 0;
    let apiKey = "";
    if (!input.clearApiKey) {
      apiKey = typeof input.apiKey === "string" && input.apiKey.trim() ? input.apiKey.trim() : decryptSecret(existing?.secret);
    }
    return {
      id: existing?.id ?? "draft",
      name: input.name.trim() || "测试配置",
      provider: VALID_PROVIDERS.includes(input.provider) ? input.provider : "openai-compatible",
      baseUrl: normalizeUrl(input.baseUrl),
      model: input.model.trim(),
      apiKey,
      authHeaderName: normalizeHeaderName(input.authHeaderName),
      authHeaderPrefix: normalizeHeaderPrefix(input.authHeaderPrefix),
      customHeaders: normalizeCustomHeaders(input.customHeaders),
      temperature: clampNumber(input.temperature, 0.7, 0, 2),
      enabled: input.enabled ?? true
    };
  }
  async resolveProfile(profileId) {
    const config = await this.writes.then(() => this.read());
    const targetId = profileId || config.defaultProfileId;
    const found = targetId ? config.profiles.find((p) => p.id === targetId) : config.profiles.find((p) => p.enabled);
    if (!found) {
      throw new Error("未找到可用的 AI 配置，请先在 AI 配置中心添加并启用模型");
    }
    if (!found.enabled) {
      throw new Error(`AI 配置「${found.name}」已被停用`);
    }
    return {
      id: found.id,
      name: found.name,
      provider: found.provider,
      baseUrl: found.baseUrl,
      model: found.model,
      apiKey: decryptSecret(found.secret),
      authHeaderName: found.authHeaderName,
      authHeaderPrefix: found.authHeaderPrefix,
      customHeaders: found.customHeaders,
      temperature: found.temperature,
      enabled: found.enabled
    };
  }
  toPublicState(config) {
    return {
      defaultProfileId: config.defaultProfileId,
      profiles: config.profiles.map(toPublicProfile)
    };
  }
  read() {
    this.state ??= this.load().catch((error) => {
      this.state = void 0;
      throw error;
    });
    return this.state;
  }
  async load() {
    try {
      const raw = JSON.parse(await fs.readFile(this.filePath, "utf8"));
      return normalizeStoredConfig(raw);
    } catch (error) {
      if (error.code === "ENOENT") return createEmptyConfig();
      await fs.copyFile(this.filePath, `${this.filePath}.broken-${Date.now()}.json`).catch(() => void 0);
      return createEmptyConfig();
    }
  }
  async persist(config) {
    const destination = this.filePath;
    const temporary = `${destination}.${crypto.randomUUID()}.tmp`;
    try {
      await fs.writeFile(temporary, JSON.stringify(config, null, 2), { flag: "wx" });
      await fs.rename(temporary, destination);
    } finally {
      await fs.rm(temporary, { force: true }).catch(() => void 0);
    }
  }
}
const aiConfigStore = new AiConfigStore();
const activeControllers = /* @__PURE__ */ new Map();
function assertProfileReady(profile) {
  if (!profile.baseUrl) {
    throw new Error(`AI 配置「${profile.name}」缺少 Base URL`);
  }
  if (!profile.model) {
    throw new Error(`AI 配置「${profile.name}」缺少模型名称`);
  }
  if (profile.provider !== "ollama" && !profile.apiKey) {
    throw new Error(`AI 配置「${profile.name}」缺少 API Key`);
  }
}
function buildEndpoint(baseUrl, path2) {
  const normalized = baseUrl.trim().replace(/\/+$/, "").replace(/\/(chat\/completions|completions|messages|models)$/i, "");
  return normalized.endsWith(path2) ? normalized : `${normalized}${path2}`;
}
function buildHeaders(profile, includeJsonContentType = true) {
  const headers = {
    Accept: "application/json",
    ...profile.customHeaders ?? {}
  };
  if (includeJsonContentType) {
    headers["Content-Type"] = "application/json";
  }
  if (profile.provider === "anthropic" && !headers["anthropic-version"]) {
    headers["anthropic-version"] = "2023-06-01";
  }
  if (profile.apiKey) {
    if (profile.authHeaderName) {
      const prefix = profile.authHeaderPrefix ?? "";
      headers[profile.authHeaderName] = prefix ? `${prefix} ${profile.apiKey}` : profile.apiKey;
    } else if (profile.provider === "anthropic") {
      headers["x-api-key"] = profile.apiKey;
    } else {
      const prefix = profile.authHeaderPrefix === void 0 ? "Bearer" : profile.authHeaderPrefix;
      headers.Authorization = prefix ? `${prefix} ${profile.apiKey}` : profile.apiKey;
    }
  }
  return headers;
}
function extractOpenAiContent(data) {
  if (!data || typeof data !== "object") return "";
  const choices = data.choices;
  const first = Array.isArray(choices) ? choices[0] : void 0;
  if (!first || typeof first !== "object") return "";
  const msg = first.message;
  return typeof msg?.content === "string" ? msg.content : "";
}
function extractAnthropicContent(data) {
  if (!data || typeof data !== "object") return "";
  const content = data.content;
  if (!Array.isArray(content)) return "";
  return content.filter((block) => Boolean(block) && typeof block === "object").filter((block) => block.type === "text" && typeof block.text === "string").map((block) => block.text).join("");
}
function splitAnthropicMessages(messages) {
  const systemParts = [];
  const chatMessages = [];
  for (const msg of messages) {
    if (msg.role === "system") {
      systemParts.push(msg.content);
    } else {
      chatMessages.push({ role: msg.role, content: msg.content });
    }
  }
  return {
    system: systemParts.length ? systemParts.join("\n\n") : void 0,
    messages: chatMessages.length ? chatMessages : [{ role: "user", content: "Hi" }]
  };
}
async function readErrorMessage(response) {
  const text = await response.text().catch(() => "");
  if (!text) return `HTTP ${response.status} ${response.statusText}`;
  try {
    const json = JSON.parse(text);
    const msg = json.error?.message || json.message;
    if (msg) return `HTTP ${response.status}: ${msg}`;
  } catch {
  }
  return `HTTP ${response.status}: ${text.slice(0, 240)}`;
}
async function requestCompletion(profile, messages, temperature, signal) {
  assertProfileReady(profile);
  if (profile.provider === "anthropic") {
    const payload = splitAnthropicMessages(messages);
    const response2 = await fetch(buildEndpoint(profile.baseUrl, "/messages"), {
      method: "POST",
      signal,
      headers: buildHeaders(profile, true),
      body: JSON.stringify({
        model: profile.model,
        max_tokens: 8192,
        temperature,
        ...payload.system ? { system: payload.system } : {},
        messages: payload.messages
      })
    });
    if (!response2.ok) throw new Error(await readErrorMessage(response2));
    return extractAnthropicContent(await response2.json());
  }
  const response = await fetch(buildEndpoint(profile.baseUrl, "/chat/completions"), {
    method: "POST",
    signal,
    headers: buildHeaders(profile, true),
    body: JSON.stringify({
      model: profile.model,
      messages,
      temperature,
      stream: false
    })
  });
  if (!response.ok) throw new Error(await readErrorMessage(response));
  return extractOpenAiContent(await response.json());
}
async function parseSseLines(body, onEvent) {
  const reader = body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (payload) onEvent(payload);
    }
  }
  const tail = buffer.trim();
  if (tail.startsWith("data:")) {
    const payload = tail.slice(5).trim();
    if (payload) onEvent(payload);
  }
}
function extractModelIdsFromPayload(payload) {
  const rawIds = [];
  const collectFromArray = (arr) => {
    for (const item of arr) {
      if (typeof item === "string" && item.trim()) {
        rawIds.push(item.trim());
        continue;
      }
      if (item && typeof item === "object" && !Array.isArray(item)) {
        const obj = item;
        const id = typeof obj.id === "string" ? obj.id : typeof obj.name === "string" ? obj.name : typeof obj.model === "string" ? obj.model : "";
        if (id.trim()) rawIds.push(id.trim());
      }
    }
  };
  if (Array.isArray(payload)) {
    collectFromArray(payload);
  } else if (payload && typeof payload === "object") {
    const record = payload;
    if (Array.isArray(record.data)) {
      collectFromArray(record.data);
    } else if (record.data && typeof record.data === "object" && !Array.isArray(record.data)) {
      const nested = record.data;
      if (Array.isArray(nested.data)) collectFromArray(nested.data);
      if (Array.isArray(nested.list)) collectFromArray(nested.list);
      if (Array.isArray(nested.models)) collectFromArray(nested.models);
      if (Array.isArray(nested.items)) collectFromArray(nested.items);
    }
    if (Array.isArray(record.models)) collectFromArray(record.models);
    if (Array.isArray(record.list)) collectFromArray(record.list);
    if (Array.isArray(record.items)) collectFromArray(record.items);
  }
  return Array.from(new Set(rawIds)).sort((a, b) => a.localeCompare(b));
}
function buildModelListEndpoints(profile) {
  const clean = profile.baseUrl.trim().replace(/\/+$/, "").replace(/\/(chat\/completions|completions|messages|models)$/i, "");
  const endpoints = [`${clean}/models`];
  if (!/\/v\d+(beta)?$/i.test(clean)) {
    endpoints.push(`${clean}/v1/models`);
  }
  if (profile.provider === "ollama") {
    const ollamaRoot = clean.replace(/\/v1$/i, "");
    endpoints.push(`${ollamaRoot}/api/tags`);
  }
  return Array.from(new Set(endpoints));
}
const aiClientService = {
  async listModels(input) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12e3);
    try {
      const profile = await aiConfigStore.resolveForInput(input);
      if (!profile.baseUrl) {
        return { ok: false, models: [], message: "请先填写 Base URL" };
      }
      if (profile.provider !== "ollama" && !profile.apiKey) {
        return { ok: false, models: [], message: "请先填写 API Key" };
      }
      const endpoints = buildModelListEndpoints(profile);
      const headers = buildHeaders(profile, false);
      let lastError = "";
      for (const url of endpoints) {
        const response = await fetch(url, {
          method: "GET",
          signal: controller.signal,
          headers
        });
        if (!response.ok) {
          lastError = `${await readErrorMessage(response)} (${url})`;
          continue;
        }
        const text = await response.text().catch(() => "");
        if (!text.trim()) {
          lastError = `接口返回空响应 (${url})`;
          continue;
        }
        let json;
        try {
          json = JSON.parse(text);
        } catch {
          lastError = `接口返回的不是有效 JSON (${url})`;
          continue;
        }
        const models = extractModelIdsFromPayload(json);
        if (models.length > 0) {
          return {
            ok: true,
            models,
            message: `已获取 ${models.length} 个模型`
          };
        }
        lastError = `接口返回中未解析到模型列表 (${url})`;
      }
      return {
        ok: false,
        models: [],
        message: lastError || "未获取到可用模型，请检查 Base URL 或手动填写模型名称"
      };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      return {
        ok: false,
        models: [],
        message: msg.includes("aborted") ? "获取超时（12s），请检查网络或 Base URL" : msg
      };
    } finally {
      clearTimeout(timer);
    }
  },
  async testConnection(input) {
    const started = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15e3);
    try {
      const profile = await aiConfigStore.resolveForInput(input);
      const reply = await requestCompletion(
        profile,
        [{ role: "user", content: '请回复 "OK" 两个字母用于连通性测试。' }],
        0,
        controller.signal
      );
      const trimmedReply = reply.trim();
      if (!trimmedReply) {
        return {
          ok: false,
          latencyMs: Date.now() - started,
          message: "接口已连通但模型未返回任何可见文本内容，请检查模型名称或接口格式"
        };
      }
      return {
        ok: true,
        latencyMs: Date.now() - started,
        message: "连接成功，模型响应正常",
        replyPreview: trimmedReply.slice(0, 60)
      };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      return {
        ok: false,
        latencyMs: Date.now() - started,
        message: msg.includes("aborted") ? "请求超时（15s），请检查网络或 Base URL" : msg
      };
    } finally {
      clearTimeout(timer);
    }
  },
  async chat(request) {
    const profile = await aiConfigStore.resolveProfile(request.profileId);
    const controller = new AbortController();
    activeControllers.set(request.requestId, controller);
    try {
      const content = await requestCompletion(
        profile,
        request.messages,
        request.temperature ?? profile.temperature,
        controller.signal
      );
      return { content, model: profile.model, profileId: profile.id };
    } finally {
      activeControllers.delete(request.requestId);
    }
  },
  async chatStream(request, emit) {
    const controller = new AbortController();
    activeControllers.set(request.requestId, controller);
    try {
      const profile = await aiConfigStore.resolveProfile(request.profileId);
      assertProfileReady(profile);
      const temperature = request.temperature ?? profile.temperature;
      if (profile.provider === "anthropic") {
        const payload = splitAnthropicMessages(request.messages);
        const response2 = await fetch(buildEndpoint(profile.baseUrl, "/messages"), {
          method: "POST",
          signal: controller.signal,
          headers: buildHeaders(profile, true),
          body: JSON.stringify({
            model: profile.model,
            max_tokens: 8192,
            temperature,
            stream: true,
            ...payload.system ? { system: payload.system } : {},
            messages: payload.messages
          })
        });
        if (!response2.ok) throw new Error(await readErrorMessage(response2));
        if (!response2.body) throw new Error("响应体为空");
        const contentType2 = response2.headers.get("content-type") ?? "";
        if (contentType2.includes("application/json") && !contentType2.includes("text/event-stream")) {
          const text = extractAnthropicContent(await response2.json());
          if (text.trim()) emit({ requestId: request.requestId, delta: text, done: false });
          emit({
            requestId: request.requestId,
            done: true,
            ...text.trim() ? {} : { error: "接口未返回任何可见内容，请检查模型名称或 Base URL" }
          });
          return;
        }
        let hasVisibleContent2 = false;
        await parseSseLines(response2.body, (data) => {
          try {
            const parsed = JSON.parse(data);
            if (parsed.type === "content_block_delta" && parsed.delta?.text) {
              if (parsed.delta.text.trim()) hasVisibleContent2 = true;
              emit({ requestId: request.requestId, delta: parsed.delta.text, done: false });
            }
          } catch {
          }
        });
        emit({
          requestId: request.requestId,
          done: true,
          ...hasVisibleContent2 ? {} : { error: "接口未返回任何可见内容，请检查模型名称或 Base URL" }
        });
        return;
      }
      const response = await fetch(buildEndpoint(profile.baseUrl, "/chat/completions"), {
        method: "POST",
        signal: controller.signal,
        headers: buildHeaders(profile, true),
        body: JSON.stringify({
          model: profile.model,
          messages: request.messages,
          temperature,
          stream: true
        })
      });
      if (!response.ok) throw new Error(await readErrorMessage(response));
      if (!response.body) throw new Error("响应体为空");
      const contentType = response.headers.get("content-type") ?? "";
      if (contentType.includes("application/json") && !contentType.includes("text/event-stream")) {
        const text = extractOpenAiContent(await response.json());
        if (text.trim()) emit({ requestId: request.requestId, delta: text, done: false });
        emit({
          requestId: request.requestId,
          done: true,
          ...text.trim() ? {} : { error: "接口未返回任何可见内容，请检查模型名称或 Base URL" }
        });
        return;
      }
      let hasVisibleContent = false;
      await parseSseLines(response.body, (data) => {
        if (data === "[DONE]") return;
        try {
          const parsed = JSON.parse(data);
          const choice = parsed.choices?.[0];
          const delta = choice?.delta?.content ?? choice?.delta?.reasoning_content ?? choice?.message?.content;
          if (typeof delta === "string" && delta) {
            if (delta.trim()) hasVisibleContent = true;
            emit({ requestId: request.requestId, delta, done: false });
          }
        } catch {
        }
      });
      emit({
        requestId: request.requestId,
        done: true,
        ...hasVisibleContent ? {} : { error: "接口未返回任何可见流式内容，请检查 Base URL 或模型是否支持对话" }
      });
    } catch (error) {
      const aborted = controller.signal.aborted;
      emit({
        requestId: request.requestId,
        done: true,
        error: aborted ? "已取消生成" : error instanceof Error ? error.message : String(error)
      });
    } finally {
      activeControllers.delete(request.requestId);
    }
  },
  abort(requestId) {
    const controller = activeControllers.get(requestId);
    if (controller) {
      controller.abort();
      activeControllers.delete(requestId);
    }
  }
};
function registerAiIpc() {
  electron.ipcMain.handle("ai:get-config", (event) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return aiConfigStore.getPublicConfig();
  });
  electron.ipcMain.handle("ai:save-profile", (event, input) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return aiConfigStore.saveProfile(input);
  });
  electron.ipcMain.handle("ai:delete-profile", (event, id) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return aiConfigStore.deleteProfile(id);
  });
  electron.ipcMain.handle("ai:set-default", (event, id) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return aiConfigStore.setDefault(id);
  });
  electron.ipcMain.handle("ai:test-connection", (event, input) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return aiClientService.testConnection(input);
  });
  electron.ipcMain.handle("ai:list-models", (event, input) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return aiClientService.listModels(input);
  });
  electron.ipcMain.handle("ai:chat", (event, request) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return aiClientService.chat(request);
  });
  electron.ipcMain.handle("ai:chat-stream", (event, request) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return aiClientService.chatStream(request, (chunk) => {
      if (!event.sender.isDestroyed()) {
        event.sender.send("ai:stream-chunk", chunk);
      }
    });
  });
  electron.ipcMain.handle("ai:abort", (event, requestId) => {
    if (!isTrustedSender(event)) return;
    aiClientService.abort(requestId);
  });
}
const PS_INIT_SCRIPT = `
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class MoyuWin32Fg {
  [DllImport("user32.dll")]
  public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")]
  public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
}
"@
function Get-MoyuFg {
  try {
    $hwnd = [MoyuWin32Fg]::GetForegroundWindow()
    if ($hwnd -eq [IntPtr]::Zero) {
      Write-Output '{"empty":true}'
      return
    }
    $pidOut = [uint32]0
    [void][MoyuWin32Fg]::GetWindowThreadProcessId($hwnd, [ref]$pidOut)
    $sb = New-Object System.Text.StringBuilder 512
    [void][MoyuWin32Fg]::GetWindowText($hwnd, $sb, 512)
    $procName = ''
    if ($pidOut -gt 0) {
      $proc = Get-Process -Id $pidOut -ErrorAction SilentlyContinue
      if ($null -ne $proc) { $procName = $proc.ProcessName }
    }
    $payload = @{
      pid = [int]$pidOut
      appName = $procName
      windowTitle = $sb.ToString()
    } | ConvertTo-Json -Compress
    Write-Output $payload
  } catch {
    Write-Output '{"empty":true}'
  }
}
`;
class WindowsForegroundProvider {
  child = null;
  rl = null;
  pending = null;
  disposed = false;
  ensureWorker() {
    if (this.disposed || process.platform !== "win32") return false;
    if (this.child && !this.child.killed && this.child.exitCode === null) return true;
    try {
      const child = node_child_process.spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", "-"], {
        windowsHide: true,
        stdio: ["pipe", "pipe", "ignore"]
      });
      const rl = node_readline.createInterface({ input: child.stdout, crlfDelay: Infinity });
      rl.on("line", (line) => {
        const req = this.pending;
        if (!req) return;
        this.pending = null;
        clearTimeout(req.timer);
        req.resolve(this.parseLine(line));
      });
      const cleanup = () => {
        if (this.pending) {
          clearTimeout(this.pending.timer);
          this.pending.resolve(null);
          this.pending = null;
        }
        this.rl?.close();
        this.rl = null;
        this.child = null;
      };
      child.on("exit", cleanup);
      child.on("error", cleanup);
      child.stdin.write(`${PS_INIT_SCRIPT}
`);
      this.child = child;
      this.rl = rl;
      return true;
    } catch {
      return false;
    }
  }
  parseLine(line) {
    const trimmed = line.trim();
    if (!trimmed) return null;
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed.empty || !parsed.appName) return null;
      const appName = parsed.appName.trim();
      if (!appName) return null;
      return {
        appKey: appName.toLowerCase(),
        appName,
        windowTitle: (parsed.windowTitle ?? "").trim(),
        pid: typeof parsed.pid === "number" ? parsed.pid : 0
      };
    } catch {
      return null;
    }
  }
  getForegroundWindow() {
    if (process.platform !== "win32" || this.disposed) {
      return Promise.resolve(null);
    }
    if (this.pending) {
      return Promise.resolve(null);
    }
    if (!this.ensureWorker() || !this.child) {
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        if (this.pending) {
          this.pending = null;
          resolve(null);
        }
      }, 2500);
      this.pending = { resolve, timer };
      try {
        this.child.stdin.write("Get-MoyuFg\n");
      } catch {
        clearTimeout(timer);
        this.pending = null;
        resolve(null);
      }
    });
  }
  dispose() {
    this.disposed = true;
    if (this.pending) {
      clearTimeout(this.pending.timer);
      this.pending.resolve(null);
      this.pending = null;
    }
    try {
      this.child?.stdin.write("exit\n");
      this.child?.kill();
    } catch {
    }
    this.rl?.close();
    this.rl = null;
    this.child = null;
  }
}
function createActivityProvider() {
  if (process.platform === "win32") {
    return new WindowsForegroundProvider();
  }
  return {
    getForegroundWindow: async () => null,
    dispose: () => void 0
  };
}
const DEFAULT_TIME_COACH_SETTINGS = {
  enabled: false,
  pollIntervalSec: 4,
  idleThresholdSec: 180,
  passiveIdleThresholdSec: 600,
  saveWindowTitle: false,
  retentionDays: 90,
  breakReminderEnabled: true,
  breakReminderMinutes: 90
};
function formatLocalDate(ts = Date.now()) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function getRecentDates(days, endDate = formatLocalDate()) {
  const [y, m, d] = endDate.split("-").map(Number);
  const base = new Date(y, (m || 1) - 1, d || 1);
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const cur = new Date(base);
    cur.setDate(base.getDate() - i);
    result.push(formatLocalDate(cur.getTime()));
  }
  return result;
}
function clampInt(value, fallback, min, max) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}
function normalizeSettings(raw) {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_TIME_COACH_SETTINGS };
  const obj = raw;
  return {
    enabled: typeof obj.enabled === "boolean" ? obj.enabled : DEFAULT_TIME_COACH_SETTINGS.enabled,
    pollIntervalSec: clampInt(obj.pollIntervalSec, DEFAULT_TIME_COACH_SETTINGS.pollIntervalSec, 2, 30),
    idleThresholdSec: clampInt(obj.idleThresholdSec, DEFAULT_TIME_COACH_SETTINGS.idleThresholdSec, 30, 1800),
    passiveIdleThresholdSec: clampInt(
      obj.passiveIdleThresholdSec,
      DEFAULT_TIME_COACH_SETTINGS.passiveIdleThresholdSec,
      60,
      3600
    ),
    saveWindowTitle: typeof obj.saveWindowTitle === "boolean" ? obj.saveWindowTitle : DEFAULT_TIME_COACH_SETTINGS.saveWindowTitle,
    retentionDays: clampInt(obj.retentionDays, DEFAULT_TIME_COACH_SETTINGS.retentionDays, 7, 365),
    breakReminderEnabled: typeof obj.breakReminderEnabled === "boolean" ? obj.breakReminderEnabled : DEFAULT_TIME_COACH_SETTINGS.breakReminderEnabled,
    breakReminderMinutes: clampInt(
      obj.breakReminderMinutes,
      DEFAULT_TIME_COACH_SETTINGS.breakReminderMinutes,
      15,
      240
    )
  };
}
class TimeCoachStore {
  writeQueue = Promise.resolve();
  baseDir() {
    return path.join(electron.app.getPath("userData"), "time-coach");
  }
  activitiesDir() {
    return path.join(this.baseDir(), "activities");
  }
  notesDir() {
    return path.join(this.baseDir(), "notes");
  }
  settingsPath() {
    return path.join(this.baseDir(), "settings.json");
  }
  rulesPath() {
    return path.join(this.baseDir(), "rules.json");
  }
  checkpointPath() {
    return path.join(this.baseDir(), "checkpoint.json");
  }
  activityPath(date) {
    return path.join(this.activitiesDir(), `${date}.json`);
  }
  notePath(date) {
    return path.join(this.notesDir(), `${date}.json`);
  }
  enqueue(task) {
    const run = this.writeQueue.then(task, task);
    this.writeQueue = run.catch(() => void 0);
    return run;
  }
  async atomicWriteJson(filePath, data) {
    await fs.mkdir(path.join(filePath, ".."), { recursive: true });
    const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(tmp, filePath);
  }
  async readJson(filePath, fallback) {
    try {
      const raw = await fs.readFile(filePath, "utf8");
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }
  async getSettings() {
    const raw = await this.readJson(this.settingsPath(), null);
    return normalizeSettings(raw);
  }
  async patchSettings(patch) {
    return this.enqueue(async () => {
      const current = await this.getSettings();
      const next = normalizeSettings({ ...current, ...patch });
      await this.atomicWriteJson(this.settingsPath(), next);
      return next;
    });
  }
  async getUserRules() {
    const raw = await this.readJson(this.rulesPath(), null);
    return Array.isArray(raw) ? raw : null;
  }
  async saveUserRules(rules) {
    await this.enqueue(async () => {
      await this.atomicWriteJson(this.rulesPath(), rules);
    });
  }
  async getSegments(date) {
    const raw = await this.readJson(
      this.activityPath(date),
      []
    );
    if (Array.isArray(raw)) return raw;
    return Array.isArray(raw?.segments) ? raw.segments : [];
  }
  async saveSegments(date, segments) {
    await this.enqueue(async () => {
      await this.atomicWriteJson(this.activityPath(date), {
        version: 1,
        date,
        updatedAt: Date.now(),
        segments
      });
    });
  }
  saveSegmentsSync(date, segments) {
    try {
      const dir = this.activitiesDir();
      if (!node_fs.existsSync(dir)) node_fs.mkdirSync(dir, { recursive: true });
      node_fs.writeFileSync(
        this.activityPath(date),
        JSON.stringify({ version: 1, date, updatedAt: Date.now(), segments }, null, 2),
        "utf8"
      );
    } catch {
    }
  }
  async saveCheckpoint(cp) {
    await this.enqueue(async () => {
      await this.atomicWriteJson(this.checkpointPath(), cp);
    });
  }
  async getDailyNote(date) {
    const fallback = { date, updatedAt: 0 };
    const raw = await this.readJson(this.notePath(date), fallback);
    return {
      date,
      energyScore: typeof raw.energyScore === "number" ? raw.energyScore : void 0,
      goal: typeof raw.goal === "string" ? raw.goal : void 0,
      note: typeof raw.note === "string" ? raw.note : void 0,
      aiReview: typeof raw.aiReview === "string" ? raw.aiReview : void 0,
      aiReport: typeof raw.aiReport === "string" ? raw.aiReport : void 0,
      updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : 0
    };
  }
  async saveDailyNote(patch) {
    return this.enqueue(async () => {
      const current = await this.getDailyNote(patch.date);
      const next = {
        ...current,
        ...patch,
        date: patch.date,
        updatedAt: Date.now()
      };
      await this.atomicWriteJson(this.notePath(patch.date), next);
      return next;
    });
  }
  async clearHistory(date) {
    await this.enqueue(async () => {
      if (date) {
        await fs.rm(this.activityPath(date), { force: true });
        await fs.rm(this.notePath(date), { force: true });
        return;
      }
      await fs.rm(this.activitiesDir(), { recursive: true, force: true });
      await fs.rm(this.notesDir(), { recursive: true, force: true });
      await fs.rm(this.checkpointPath(), { force: true });
    });
  }
  async cleanupExpired(retentionDays) {
    const cutoffDate = getRecentDates(retentionDays)[0];
    if (!cutoffDate) return;
    await this.enqueue(async () => {
      for (const dir of [this.activitiesDir(), this.notesDir()]) {
        if (!node_fs.existsSync(dir)) continue;
        const files = await fs.readdir(dir).catch(() => []);
        for (const file of files) {
          if (!file.endsWith(".json")) continue;
          const fileDate = file.slice(0, -5);
          if (/^\d{4}-\d{2}-\d{2}$/.test(fileDate) && fileDate < cutoffDate) {
            await fs.rm(path.join(dir, file), { force: true });
          }
        }
      }
    });
  }
}
const timeCoachStore = new TimeCoachStore();
const BUILTIN_RULES = [
  // 隐私黑名单（最高优先级）
  {
    id: "builtin-privacy-pwd",
    name: "密码管理器",
    enabled: true,
    priority: 1e3,
    source: "builtin",
    appPattern: "keepass|1password|bitwarden|enpass",
    isPrivacy: true,
    category: "private"
  },
  {
    id: "builtin-privacy-incognito",
    name: "浏览器无痕/网银标题",
    enabled: true,
    priority: 990,
    source: "builtin",
    titleKeyword: "inprivate|incognito|无痕|网上银行|网银|支付宝收银台",
    isPrivacy: true,
    category: "private"
  },
  // 深度工作（IDE / 终端 / 设计工具）
  {
    id: "builtin-dw-vscode",
    name: "VS Code / Cursor / Trae",
    enabled: true,
    priority: 800,
    source: "builtin",
    appPattern: "code|cursor|trae|windsurf|zed",
    category: "deep_work"
  },
  {
    id: "builtin-dw-jetbrains",
    name: "JetBrains IDE",
    enabled: true,
    priority: 790,
    source: "builtin",
    appPattern: "idea64|webstorm64|pycharm64|goland64|clion64|rider64|datagrip64",
    category: "deep_work"
  },
  {
    id: "builtin-dw-terminal",
    name: "终端与命令行",
    enabled: true,
    priority: 780,
    source: "builtin",
    appPattern: "windowsterminal|wt|pwsh|powershell|cmd|alacritty|wezterm-gui|mintty|tabby",
    category: "deep_work"
  },
  {
    id: "builtin-dw-dev-tools",
    name: "开发调试工具",
    enabled: true,
    priority: 770,
    source: "builtin",
    appPattern: "devenv|postman|apifox|navicat|dbeaver|obsidian|notion|figma",
    category: "deep_work"
  },
  // 浏览器标题细分规则（优先级高于纯应用规则）
  {
    id: "builtin-title-leisure",
    name: "视频/娱乐网页",
    enabled: true,
    priority: 650,
    source: "builtin",
    appPattern: "chrome|msedge|firefox|brave|arc",
    titleKeyword: "bilibili|哔哩哔哩|youtube|douyin|抖音|weibo|微博|zhihu|知乎|iqiyi|youku|netflix|twitch|虎牙|斗鱼",
    category: "leisure"
  },
  {
    id: "builtin-title-research",
    name: "技术文档与调研网页",
    enabled: true,
    priority: 640,
    source: "builtin",
    appPattern: "chrome|msedge|firefox|brave|arc",
    titleKeyword: "github|gitlab|stackoverflow|mdn|docs|localhost|127\\.0\\.0\\.1|juejin|掘金|npmjs|vuejs|typescriptlang|chatgpt|claude|deepseek|gemini",
    category: "research",
    idleThresholdSec: 600
  },
  // 沟通协作
  {
    id: "builtin-comm-im",
    name: "即时通讯与会议",
    enabled: true,
    priority: 550,
    source: "builtin",
    appPattern: "wechat|weixin|wxwork|feishu|lark|dingtalk|slack|teams|ms-teams|qq|discord|telegram|zoom|wemeet|outlook|thunderbird",
    category: "communication"
  },
  // 摸鱼休闲
  {
    id: "builtin-leisure-apps",
    name: "音乐/游戏/播放器",
    enabled: true,
    priority: 500,
    source: "builtin",
    appPattern: "steam|epicgameslauncher|cloudmusic|qqmusic|spotify|potplayer|vlc",
    category: "leisure"
  },
  // 浏览器兜底归为调研
  {
    id: "builtin-browser-default",
    name: "浏览器（默认调研）",
    enabled: true,
    priority: 300,
    source: "builtin",
    appPattern: "chrome|msedge|firefox|brave|arc",
    category: "research",
    idleThresholdSec: 600
  }
];
function matchesPattern(value, pattern) {
  if (!pattern?.trim()) return true;
  try {
    const regex = new RegExp(pattern.trim(), "i");
    return regex.test(value);
  } catch {
    return value.toLowerCase().includes(pattern.trim().toLowerCase());
  }
}
const APP_DISPLAY_NAMES = {
  code: "VS Code",
  cursor: "Cursor",
  trae: "Trae",
  windsurf: "Windsurf",
  zed: "Zed",
  idea64: "IntelliJ IDEA",
  webstorm64: "WebStorm",
  pycharm64: "PyCharm",
  goland64: "GoLand",
  clion64: "CLion",
  rider64: "Rider",
  datagrip64: "DataGrip",
  devenv: "Visual Studio",
  windowsterminal: "Windows Terminal",
  wt: "Windows Terminal",
  pwsh: "PowerShell",
  powershell: "PowerShell",
  cmd: "命令提示符",
  msedge: "Edge",
  chrome: "Chrome",
  firefox: "Firefox",
  brave: "Brave",
  arc: "Arc",
  wechat: "微信",
  weixin: "微信",
  wxwork: "企业微信",
  feishu: "飞书",
  lark: "Lark",
  dingtalk: "钉钉",
  slack: "Slack",
  teams: "Teams",
  "ms-teams": "Teams",
  qq: "QQ",
  discord: "Discord",
  telegram: "Telegram",
  wemeet: "腾讯会议",
  zoom: "Zoom",
  outlook: "Outlook",
  obsidian: "Obsidian",
  notion: "Notion",
  figma: "Figma",
  postman: "Postman",
  apifox: "Apifox",
  navicat: "Navicat",
  dbeaver: "DBeaver",
  cloudmusic: "网易云音乐",
  qqmusic: "QQ 音乐",
  spotify: "Spotify",
  steam: "Steam",
  explorer: "文件资源管理器",
  electron: "Moyu App"
};
const BROWSER_KEYS = /* @__PURE__ */ new Set(["chrome", "msedge", "firefox", "brave", "arc"]);
const KNOWN_WEB_APPS = [
  { key: "github", label: "GitHub", pattern: /github/i },
  { key: "gitlab", label: "GitLab", pattern: /gitlab/i },
  { key: "localhost", label: "本地调试", pattern: /localhost|127\.0\.0\.1/i },
  { key: "stackoverflow", label: "Stack Overflow", pattern: /stack\s*overflow/i },
  { key: "mdn", label: "MDN 文档", pattern: /mdn web docs|mozilla developer/i },
  { key: "juejin", label: "掘金", pattern: /掘金|juejin/i },
  { key: "chatgpt", label: "ChatGPT", pattern: /chatgpt/i },
  { key: "claude", label: "Claude", pattern: /claude/i },
  { key: "deepseek", label: "DeepSeek", pattern: /deepseek/i },
  { key: "gemini", label: "Gemini", pattern: /gemini/i },
  { key: "feishu-doc", label: "飞书文档", pattern: /飞书|feishu/i },
  { key: "yuque", label: "语雀", pattern: /语雀|yuque/i },
  { key: "notion-web", label: "Notion", pattern: /notion/i },
  { key: "bilibili", label: "Bilibili", pattern: /bilibili|哔哩哔哩/i },
  { key: "youtube", label: "YouTube", pattern: /youtube/i },
  { key: "zhihu", label: "知乎", pattern: /知乎|zhihu/i },
  { key: "weibo", label: "微博", pattern: /微博|weibo/i },
  { key: "douyin", label: "抖音", pattern: /抖音|douyin/i }
];
const UWP_APPS = [
  { key: "settings", label: "系统设置", pattern: /设置|settings/i },
  { key: "calculator", label: "计算器", pattern: /计算器|calculator/i },
  { key: "store", label: "Microsoft Store", pattern: /microsoft store/i },
  { key: "photos", label: "照片", pattern: /照片|photos/i }
];
function resolveAppIdentity(rawAppName, windowTitle, isPrivacy) {
  const rawKey = rawAppName.trim().toLowerCase();
  const displayName = APP_DISPLAY_NAMES[rawKey] ?? rawAppName.trim();
  if (BROWSER_KEYS.has(rawKey) && windowTitle) {
    const matched = KNOWN_WEB_APPS.find((item) => item.pattern.test(windowTitle));
    if (matched) {
      return {
        appKey: `${rawKey}::${matched.key}`,
        appName: `${displayName} · ${matched.label}`
      };
    }
  }
  if (rawKey === "applicationframehost" && windowTitle) {
    const matched = UWP_APPS.find((item) => item.pattern.test(windowTitle));
    if (matched) {
      return {
        appKey: `uwp::${matched.key}`,
        appName: `Windows · ${matched.label}`
      };
    }
  }
  return { appKey: rawKey, appName: displayName };
}
function formatDurationHm(sec) {
  const m = Math.round(sec / 60);
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h <= 0) return `${rem}m`;
  return rem > 0 ? `${h}h${rem}m` : `${h}h`;
}
function formatClock(ts) {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
class ActivityRuleService {
  userRulesCache = null;
  async getAllRules() {
    if (!this.userRulesCache) {
      const stored = await timeCoachStore.getUserRules();
      this.userRulesCache = stored ?? [];
    }
    return [...this.userRulesCache, ...BUILTIN_RULES];
  }
  async getUserRules() {
    if (!this.userRulesCache) {
      this.userRulesCache = await timeCoachStore.getUserRules() ?? [];
    }
    return this.userRulesCache;
  }
  async saveUserRule(input) {
    const current = [...await this.getUserRules()];
    const rule = {
      id: input.id || `user-${crypto.randomUUID()}`,
      name: input.name.trim() || "自定义规则",
      enabled: input.enabled ?? true,
      priority: input.priority ?? 900,
      source: "user",
      appPattern: input.appPattern?.trim() || void 0,
      titleKeyword: input.titleKeyword?.trim() || void 0,
      isPrivacy: Boolean(input.isPrivacy || input.category === "private"),
      category: input.isPrivacy ? "private" : input.category,
      idleThresholdSec: input.idleThresholdSec
    };
    const idx = current.findIndex((r) => r.id === rule.id);
    if (idx >= 0) {
      current[idx] = rule;
    } else {
      current.unshift(rule);
    }
    this.userRulesCache = current;
    await timeCoachStore.saveUserRules(current);
    return this.getAllRules();
  }
  async deleteUserRule(id) {
    const current = (await this.getUserRules()).filter((r) => r.id !== id);
    this.userRulesCache = current;
    await timeCoachStore.saveUserRules(current);
    return this.getAllRules();
  }
  async match(appName, windowTitle) {
    const rules = (await this.getAllRules()).filter((r) => r.enabled);
    const previewIdentity = resolveAppIdentity(appName, windowTitle);
    const appCandidates = previewIdentity.appName ? [appName, previewIdentity.appName] : [appName];
    const privacyRules = rules.filter((r) => r.isPrivacy || r.category === "private").sort((a, b) => b.priority - a.priority);
    for (const rule of privacyRules) {
      if (this.isRuleMatched(rule, appCandidates, windowTitle)) {
        return {
          category: "private",
          isPrivacy: true,
          matchedRule: rule,
          resolvedAppKey: "private"
        };
      }
    }
    const tiers = [
      rules.filter((r) => r.source === "user" && !r.isPrivacy && r.category !== "private"),
      rules.filter((r) => r.source === "builtin" && !r.isPrivacy && Boolean(r.titleKeyword)),
      rules.filter((r) => r.source === "builtin" && !r.isPrivacy && !r.titleKeyword)
    ];
    for (const tier of tiers) {
      tier.sort((a, b) => b.priority - a.priority);
      for (const rule of tier) {
        if (this.isRuleMatched(rule, appCandidates, windowTitle)) {
          return {
            category: rule.category,
            isPrivacy: false,
            matchedRule: rule,
            idleThresholdSec: rule.idleThresholdSec,
            resolvedAppKey: previewIdentity.appKey,
            resolvedAppName: previewIdentity.appName
          };
        }
      }
    }
    return {
      category: "other",
      isPrivacy: false,
      resolvedAppKey: previewIdentity.appKey,
      resolvedAppName: previewIdentity.appName
    };
  }
  isRuleMatched(rule, appCandidates, windowTitle) {
    if (!rule.appPattern && !rule.titleKeyword) return false;
    const appOk = rule.appPattern ? appCandidates.some((candidate) => matchesPattern(candidate, rule.appPattern)) : true;
    const titleOk = rule.titleKeyword ? matchesPattern(windowTitle, rule.titleKeyword) : true;
    return appOk && titleOk;
  }
  /**
   * 生成脱敏后的 AI 统计摘要：仅包含聚合时长、时段节奏、切换次数与用户自填备注，
   * 绝不包含窗口标题或隐私应用名称。
   */
  buildAiDigest(summary, trends, note) {
    const lines = [];
    lines.push(`# 工作统计脱敏摘要 (${summary.date})`);
    lines.push("");
    lines.push("## 1. 当日核心指标");
    lines.push(`- 有效工作总时长: ${formatDurationHm(summary.totalWorkSec)}`);
    lines.push(`- 净专注时长 (Focus Sessions): ${formatDurationHm(summary.focusSec)}`);
    lines.push(`- 最长连续专注: ${formatDurationHm(summary.longestFocusSec)}`);
    lines.push(`- 摸鱼/休闲时长: ${formatDurationHm(summary.leisureSec)}`);
    lines.push(`- 离开/闲置时长: ${formatDurationHm(summary.idleSec)}`);
    lines.push(`- 应用/分类切换次数: ${summary.switchCount} 次`);
    lines.push("");
    lines.push("## 2. 分类时长分布");
    lines.push(`- 深度工作 (deep_work): ${formatDurationHm(summary.categoryTotals.deep_work)}`);
    lines.push(`- 调研文档 (research): ${formatDurationHm(summary.categoryTotals.research)}`);
    lines.push(`- 沟通协作 (communication): ${formatDurationHm(summary.categoryTotals.communication)}`);
    lines.push(`- 摸鱼休息 (leisure): ${formatDurationHm(summary.categoryTotals.leisure)}`);
    lines.push(`- 其他未分类 (other): ${formatDurationHm(summary.categoryTotals.other)}`);
    if (summary.focusSessions.length > 0) {
      lines.push("");
      lines.push("## 3. 连续专注时段");
      for (const s of summary.focusSessions) {
        lines.push(
          `- ${formatClock(s.startAt)} - ${formatClock(s.endAt)} (净专注 ${formatDurationHm(s.activeDurationSec)}, 短中断 ${s.interruptionCount} 次)`
        );
      }
    }
    if (summary.topApps.length > 0) {
      lines.push("");
      lines.push("## 4. 主要使用应用 (仅进程名与分类)");
      for (const app of summary.topApps.slice(0, 8)) {
        lines.push(`- ${app.appName} [${app.category}]: ${formatDurationHm(app.durationSec)}`);
      }
    }
    if (trends.length > 1) {
      lines.push("");
      lines.push(`## 5. 近 ${trends.length} 天趋势对比`);
      for (const t of trends) {
        lines.push(
          `- ${t.date}: 工作 ${formatDurationHm(t.totalWorkSec)}, 专注 ${formatDurationHm(t.focusSec)}, 休闲 ${formatDurationHm(t.leisureSec)}, 切换 ${t.switchCount} 次`
        );
      }
    }
    if (note.energyScore || note.goal || note.note) {
      lines.push("");
      lines.push("## 6. 用户自评与工作备注");
      if (note.energyScore) lines.push(`- 今日精力自评: ${note.energyScore} / 5`);
      if (note.goal?.trim()) lines.push(`- 今日目标/完成事项: ${note.goal.trim()}`);
      if (note.note?.trim()) lines.push(`- 补充备注: ${note.note.trim()}`);
    }
    return lines.join("\n");
  }
}
const activityRuleService = new ActivityRuleService();
const MAX_SHORT_INTERRUPTION_MS = 6e4;
const MIN_FOCUS_SESSION_SEC = 600;
function emptyCategoryTotals() {
  return {
    deep_work: 0,
    research: 0,
    communication: 0,
    leisure: 0,
    other: 0,
    private: 0
  };
}
function isFocusEligible(seg) {
  return seg.state === "active" && (seg.category === "deep_work" || seg.category === "research") && seg.durationSec > 0;
}
function isBlockingGap(seg) {
  return seg.category === "private" || seg.state === "locked" || seg.state === "suspended" || seg.state === "paused" || seg.state === "stopped";
}
function computeFocusSessions(segments) {
  const ordered = [...segments].sort((a, b) => a.startAt - b.startAt);
  const sessions = [];
  let current = null;
  const flushCurrent = () => {
    if (!current) return;
    if (current.activeDurationSec >= MIN_FOCUS_SESSION_SEC) {
      sessions.push({
        id: `focus-${current.startAt}`,
        startAt: current.startAt,
        endAt: current.endAt,
        activeDurationSec: current.activeDurationSec,
        interruptionCount: current.interruptionCount,
        segmentIds: current.segmentIds
      });
    }
    current = null;
  };
  for (const seg of ordered) {
    if (isFocusEligible(seg)) {
      if (!current) {
        current = {
          startAt: seg.startAt,
          endAt: seg.endAt,
          activeDurationSec: seg.durationSec,
          interruptionCount: 0,
          segmentIds: [seg.id],
          gapMs: 0
        };
      } else {
        const wallGapMs = Math.max(0, seg.startAt - current.endAt);
        if (current.gapMs + wallGapMs <= MAX_SHORT_INTERRUPTION_MS) {
          if (current.gapMs > 0 || wallGapMs > 0) {
            current.interruptionCount += 1;
          }
          current.endAt = seg.endAt;
          current.activeDurationSec += seg.durationSec;
          current.segmentIds.push(seg.id);
          current.gapMs = 0;
        } else {
          flushCurrent();
          current = {
            startAt: seg.startAt,
            endAt: seg.endAt,
            activeDurationSec: seg.durationSec,
            interruptionCount: 0,
            segmentIds: [seg.id],
            gapMs: 0
          };
        }
      }
    } else if (current) {
      if (isBlockingGap(seg)) {
        flushCurrent();
      } else {
        const segMs = Math.max(0, seg.endAt - seg.startAt);
        current.gapMs += segMs;
        if (current.gapMs > MAX_SHORT_INTERRUPTION_MS) {
          flushCurrent();
        }
      }
    }
  }
  flushCurrent();
  return sessions;
}
function computeDailySummary(date, segments) {
  const ordered = [...segments].sort((a, b) => a.startAt - b.startAt);
  const categoryTotals = emptyCategoryTotals();
  const appMap = /* @__PURE__ */ new Map();
  let totalActiveSec = 0;
  let leisureSec = 0;
  let idleSec = 0;
  let switchCount = 0;
  let prevAppKey;
  let prevCategory;
  for (const seg of ordered) {
    const dur = Math.max(0, seg.durationSec || Math.round((seg.endAt - seg.startAt) / 1e3));
    if (seg.state === "idle") {
      idleSec += dur;
      continue;
    }
    if (seg.state !== "active") {
      continue;
    }
    const cat = seg.category ?? "other";
    categoryTotals[cat] += dur;
    if (cat === "private") {
      continue;
    }
    totalActiveSec += dur;
    if (cat === "leisure") {
      leisureSec += dur;
    }
    if (prevAppKey !== void 0 && (prevAppKey !== seg.appKey || prevCategory !== cat)) {
      switchCount += 1;
    }
    prevAppKey = seg.appKey;
    prevCategory = cat;
    if (seg.appName) {
      const key = `${seg.appName}::${cat}`;
      const existing = appMap.get(key);
      if (existing) {
        existing.durationSec += dur;
      } else {
        appMap.set(key, {
          appName: seg.appName,
          category: cat,
          durationSec: dur
        });
      }
    }
  }
  const totalWorkSec = categoryTotals.deep_work + categoryTotals.research + categoryTotals.communication;
  const focusSessions = computeFocusSessions(ordered);
  const focusSec = focusSessions.reduce((sum, s) => sum + s.activeDurationSec, 0);
  const longestFocusSec = focusSessions.reduce(
    (max, s) => Math.max(max, s.activeDurationSec),
    0
  );
  const topApps = Array.from(appMap.values()).sort((a, b) => b.durationSec - a.durationSec).slice(0, 12);
  return {
    date,
    totalActiveSec,
    totalWorkSec,
    focusSec,
    longestFocusSec,
    leisureSec,
    idleSec,
    switchCount,
    categoryTotals,
    topApps,
    focusSessions,
    segments: ordered
  };
}
function summaryToTrendPoint(summary) {
  return {
    date: summary.date,
    totalWorkSec: summary.totalWorkSec,
    focusSec: summary.focusSec,
    longestFocusSec: summary.longestFocusSec,
    leisureSec: summary.leisureSec,
    switchCount: summary.switchCount,
    categoryTotals: summary.categoryTotals
  };
}
const FLUSH_INTERVAL_MS = 6e4;
class ActivityTrackerService {
  provider = createActivityProvider();
  settings = { ...DEFAULT_TIME_COACH_SETTINGS };
  state = "stopped";
  todayDate = formatLocalDate();
  todaySegments = [];
  currentSegment = null;
  currentIdleThresholdSec = 180;
  lastError;
  pollTimer = null;
  flushTimer = null;
  isPolling = false;
  dirty = false;
  breakDismissedAt = 0;
  listeners = /* @__PURE__ */ new Set();
  initialized = false;
  async init() {
    if (this.initialized) return;
    this.initialized = true;
    this.settings = await timeCoachStore.getSettings();
    this.todayDate = formatLocalDate();
    this.todaySegments = await timeCoachStore.getSegments(this.todayDate);
    await timeCoachStore.cleanupExpired(this.settings.retentionDays);
    electron.powerMonitor.on("lock-screen", () => {
      if (this.state === "active" || this.state === "idle") {
        this.closeCurrentSegment(Date.now());
        this.state = "locked";
        this.notifyListeners();
      }
    });
    electron.powerMonitor.on("unlock-screen", () => {
      if (this.state === "locked" && this.settings.enabled) {
        this.state = "active";
        this.scheduleNextPoll(500);
        this.notifyListeners();
      }
    });
    electron.powerMonitor.on("suspend", () => {
      if (this.state === "active" || this.state === "idle") {
        this.closeCurrentSegment(Date.now());
        this.state = "suspended";
        void this.flushIfDirty();
        this.notifyListeners();
      }
    });
    electron.powerMonitor.on("resume", () => {
      if (this.state === "suspended" && this.settings.enabled) {
        this.state = "active";
        this.scheduleNextPoll(1e3);
        this.notifyListeners();
      }
    });
    if (this.settings.enabled) {
      await this.start();
    }
  }
  subscribe(listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  notifyListeners() {
    const status = this.getStatus();
    for (const listener of this.listeners) {
      try {
        listener(status);
      } catch {
      }
    }
  }
  getStatus() {
    const summary = computeDailySummary(this.todayDate, this.getMergedSegmentsForToday());
    const currentStreakSec = this.computeCurrentFocusStreakSec();
    const breakThresholdSec = this.settings.breakReminderMinutes * 60;
    const recentlyDismissed = Date.now() - this.breakDismissedAt < 15 * 6e4;
    const breakReminderDue = this.settings.breakReminderEnabled && this.state === "active" && !recentlyDismissed && currentStreakSec >= breakThresholdSec;
    return {
      state: this.state,
      enabled: this.settings.enabled,
      currentAppName: this.currentSegment?.category === "private" ? "隐私应用" : this.currentSegment?.appName,
      currentCategory: this.currentSegment?.category,
      currentSegmentStartAt: this.currentSegment?.startAt,
      todayWorkSec: summary.totalWorkSec,
      todayFocusSec: summary.focusSec,
      todayLeisureSec: summary.leisureSec,
      currentFocusStreakSec: currentStreakSec,
      breakReminderDue,
      lastError: this.lastError
    };
  }
  computeCurrentFocusStreakSec() {
    if (!this.currentSegment || this.currentSegment.state !== "active") return 0;
    if (this.currentSegment.category !== "deep_work" && this.currentSegment.category !== "research") {
      return 0;
    }
    const segments = this.getMergedSegmentsForToday().sort((a, b) => a.startAt - b.startAt);
    let streak = 0;
    let nextStart = Number.MAX_SAFE_INTEGER;
    for (let i = segments.length - 1; i >= 0; i--) {
      const seg = segments[i];
      if (seg.state === "active" && (seg.category === "deep_work" || seg.category === "research") && (nextStart === Number.MAX_SAFE_INTEGER || nextStart - seg.endAt <= 6e4)) {
        streak += seg.durationSec;
        nextStart = seg.startAt;
      } else if (nextStart - seg.endAt > 3e5) {
        break;
      } else {
        break;
      }
    }
    return streak;
  }
  getMergedSegmentsForToday() {
    if (!this.currentSegment) return this.todaySegments;
    const now = Date.now();
    const liveEnd = Math.max(this.currentSegment.startAt, now);
    const liveSeg = {
      ...this.currentSegment,
      endAt: liveEnd,
      durationSec: Math.round((liveEnd - this.currentSegment.startAt) / 1e3)
    };
    return [...this.todaySegments, liveSeg];
  }
  async start() {
    this.settings = await timeCoachStore.patchSettings({ enabled: true });
    this.state = "active";
    this.lastError = void 0;
    this.ensureFlushTimer();
    this.scheduleNextPoll(100);
    this.notifyListeners();
    return this.getStatus();
  }
  async pause() {
    this.clearPollTimer();
    this.closeCurrentSegment(Date.now());
    this.state = "paused";
    await this.flushIfDirty();
    this.notifyListeners();
    return this.getStatus();
  }
  async resume() {
    if (!this.settings.enabled) {
      return this.start();
    }
    this.state = "active";
    this.lastError = void 0;
    this.ensureFlushTimer();
    this.scheduleNextPoll(100);
    this.notifyListeners();
    return this.getStatus();
  }
  async stop() {
    this.clearPollTimer();
    this.clearFlushTimer();
    this.closeCurrentSegment(Date.now());
    this.settings = await timeCoachStore.patchSettings({ enabled: false });
    this.state = "stopped";
    await this.flushIfDirty();
    this.notifyListeners();
    return this.getStatus();
  }
  dismissBreakReminder() {
    this.breakDismissedAt = Date.now();
    const status = this.getStatus();
    this.notifyListeners();
    return status;
  }
  ensureFlushTimer() {
    if (this.flushTimer) return;
    this.flushTimer = setInterval(() => {
      void this.flushIfDirty();
    }, FLUSH_INTERVAL_MS);
  }
  clearFlushTimer() {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
  }
  clearPollTimer() {
    if (this.pollTimer) {
      clearTimeout(this.pollTimer);
      this.pollTimer = null;
    }
  }
  scheduleNextPoll(delayMs = this.settings.pollIntervalSec * 1e3) {
    this.clearPollTimer();
    if (this.state !== "active" && this.state !== "idle") return;
    this.pollTimer = setTimeout(() => {
      void this.pollOnce();
    }, delayMs);
  }
  async ensureDateRollover(now) {
    const newDate = formatLocalDate(now);
    if (newDate === this.todayDate) return;
    const midnight = new Date(now);
    midnight.setHours(0, 0, 0, 0);
    const splitAt = midnight.getTime();
    if (this.currentSegment && this.currentSegment.startAt < splitAt) {
      const prev = { ...this.currentSegment };
      this.closeCurrentSegment(splitAt);
      await timeCoachStore.saveSegments(this.todayDate, this.todaySegments);
      this.todayDate = newDate;
      this.todaySegments = await timeCoachStore.getSegments(this.todayDate);
      this.currentSegment = {
        ...prev,
        id: crypto.randomUUID(),
        date: newDate,
        startAt: splitAt,
        endAt: now,
        durationSec: Math.round((now - splitAt) / 1e3)
      };
      this.dirty = true;
    } else {
      await this.flushIfDirty();
      this.todayDate = newDate;
      this.todaySegments = await timeCoachStore.getSegments(this.todayDate);
    }
  }
  closeCurrentSegment(endAt) {
    if (!this.currentSegment) return;
    const clampedEnd = Math.max(this.currentSegment.startAt, endAt);
    const durationSec = Math.round((clampedEnd - this.currentSegment.startAt) / 1e3);
    if (durationSec >= 1) {
      this.todaySegments.push({
        ...this.currentSegment,
        endAt: clampedEnd,
        durationSec
      });
      this.dirty = true;
    }
    this.currentSegment = null;
  }
  async pollOnce() {
    if (this.isPolling || this.state !== "active" && this.state !== "idle") return;
    this.isPolling = true;
    try {
      const now = Date.now();
      await this.ensureDateRollover(now);
      const idleSec = electron.powerMonitor.getSystemIdleTime();
      const threshold = this.currentIdleThresholdSec || this.settings.idleThresholdSec;
      if (idleSec >= threshold) {
        if (this.state !== "idle") {
          const idleStart = Math.max(
            this.currentSegment?.startAt ?? now,
            now - idleSec * 1e3
          );
          this.closeCurrentSegment(idleStart);
          this.state = "idle";
          this.currentSegment = {
            id: crypto.randomUUID(),
            date: this.todayDate,
            state: "idle",
            startAt: idleStart,
            endAt: now,
            durationSec: Math.round((now - idleStart) / 1e3)
          };
          this.dirty = true;
          this.notifyListeners();
        } else if (this.currentSegment) {
          this.currentSegment.endAt = now;
          this.currentSegment.durationSec = Math.round((now - this.currentSegment.startAt) / 1e3);
          this.dirty = true;
        }
        return;
      }
      if (this.state === "idle") {
        this.closeCurrentSegment(now);
        this.state = "active";
      }
      const fg = await this.provider.getForegroundWindow();
      if (!fg) {
        if (this.currentSegment) {
          this.currentSegment.endAt = now;
          this.currentSegment.durationSec = Math.round((now - this.currentSegment.startAt) / 1e3);
          this.dirty = true;
        }
        return;
      }
      const match = await activityRuleService.match(fg.appName, fg.windowTitle);
      this.currentIdleThresholdSec = match.idleThresholdSec ?? (match.category === "research" ? this.settings.passiveIdleThresholdSec : this.settings.idleThresholdSec);
      const appKey = match.resolvedAppKey;
      const appName = match.resolvedAppName;
      const windowTitle = match.isPrivacy || !this.settings.saveWindowTitle ? void 0 : fg.windowTitle.slice(0, 120);
      const canMerge = this.currentSegment && this.currentSegment.state === "active" && this.currentSegment.category === match.category && this.currentSegment.appKey === appKey;
      if (canMerge && this.currentSegment) {
        this.currentSegment.endAt = now;
        this.currentSegment.durationSec = Math.round((now - this.currentSegment.startAt) / 1e3);
        if (windowTitle) this.currentSegment.windowTitle = windowTitle;
        this.dirty = true;
      } else {
        this.closeCurrentSegment(now);
        this.currentSegment = {
          id: crypto.randomUUID(),
          date: this.todayDate,
          state: "active",
          category: match.category,
          appKey,
          appName,
          ...windowTitle ? { windowTitle } : {},
          startAt: now,
          endAt: now,
          durationSec: 0
        };
        this.dirty = true;
        this.notifyListeners();
      }
      this.lastError = void 0;
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : String(err);
    } finally {
      this.isPolling = false;
      this.scheduleNextPoll();
    }
  }
  async flushIfDirty() {
    if (!this.dirty) return;
    const snapshot = this.getMergedSegmentsForToday();
    await timeCoachStore.saveSegments(this.todayDate, snapshot);
    await timeCoachStore.saveCheckpoint({
      date: this.todayDate,
      lastAliveAt: Date.now(),
      state: this.state
    });
    this.dirty = false;
  }
  async getDailySummary(date) {
    const target = date || this.todayDate;
    if (target === this.todayDate) {
      return computeDailySummary(target, this.getMergedSegmentsForToday());
    }
    const segments = await timeCoachStore.getSegments(target);
    return computeDailySummary(target, segments);
  }
  async getTrends(days = 7) {
    const clampedDays = Math.min(30, Math.max(1, Math.round(days)));
    const dates = getRecentDates(clampedDays, this.todayDate);
    const points = [];
    for (const d of dates) {
      const summary = await this.getDailySummary(d);
      points.push(summaryToTrendPoint(summary));
    }
    return points;
  }
  async getSettings() {
    return this.settings;
  }
  async updateSettings(patch) {
    const prevEnabled = this.settings.enabled;
    this.settings = await timeCoachStore.patchSettings(patch);
    if (!prevEnabled && this.settings.enabled) {
      await this.start();
    } else if (prevEnabled && !this.settings.enabled) {
      await this.stop();
    }
    this.notifyListeners();
    return this.settings;
  }
  async reclassify(req) {
    const targetDate = req.date || this.todayDate;
    const updateList = (list) => list.map((seg) => {
      if (req.segmentId && seg.id === req.segmentId) {
        return {
          ...seg,
          category: req.category,
          ...req.category === "private" ? { appName: void 0, windowTitle: void 0, appKey: "private" } : {}
        };
      }
      if (req.appName && seg.appName === req.appName) {
        return {
          ...seg,
          category: req.category,
          ...req.category === "private" ? { appName: void 0, windowTitle: void 0, appKey: "private" } : {}
        };
      }
      return seg;
    });
    if (targetDate === this.todayDate) {
      this.todaySegments = updateList(this.todaySegments);
      if (this.currentSegment) {
        this.currentSegment = updateList([this.currentSegment])[0];
      }
      this.dirty = true;
      await this.flushIfDirty();
    } else {
      const segs = await timeCoachStore.getSegments(targetDate);
      await timeCoachStore.saveSegments(targetDate, updateList(segs));
    }
    if (req.createRule && req.appName) {
      await activityRuleService.saveUserRule({
        name: `自定义: ${req.appName}`,
        appPattern: `^${req.appName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        category: req.category,
        isPrivacy: req.category === "private",
        priority: 920
      });
    }
    this.notifyListeners();
    return this.getDailySummary(targetDate);
  }
  async buildAiDigest(date, days = 7) {
    const target = date || this.todayDate;
    const summary = await this.getDailySummary(target);
    const trends = await this.getTrends(days);
    const note = await timeCoachStore.getDailyNote(target);
    return activityRuleService.buildAiDigest(summary, trends, note);
  }
  async clearHistory(date) {
    if (!date || date === this.todayDate) {
      this.todaySegments = [];
      this.currentSegment = null;
      this.dirty = false;
    }
    await timeCoachStore.clearHistory(date);
    this.notifyListeners();
  }
  disposeSync() {
    this.clearPollTimer();
    this.clearFlushTimer();
    this.closeCurrentSegment(Date.now());
    if (this.dirty) {
      timeCoachStore.saveSegmentsSync(this.todayDate, this.todaySegments);
      this.dirty = false;
    }
    this.provider.dispose();
  }
}
const activityTrackerService = new ActivityTrackerService();
function registerTimeCoachIpc() {
  electron.ipcMain.handle("time-coach:get-status", (event) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return activityTrackerService.getStatus();
  });
  electron.ipcMain.handle("time-coach:start", (event) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return activityTrackerService.start();
  });
  electron.ipcMain.handle("time-coach:pause", (event) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return activityTrackerService.pause();
  });
  electron.ipcMain.handle("time-coach:resume", (event) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return activityTrackerService.resume();
  });
  electron.ipcMain.handle("time-coach:stop", (event) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return activityTrackerService.stop();
  });
  electron.ipcMain.handle("time-coach:dismiss-break", (event) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return activityTrackerService.dismissBreakReminder();
  });
  electron.ipcMain.handle("time-coach:get-daily-summary", (event, date) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return activityTrackerService.getDailySummary(date);
  });
  electron.ipcMain.handle("time-coach:get-trends", (event, days) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return activityTrackerService.getTrends(days);
  });
  electron.ipcMain.handle("time-coach:get-settings", (event) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return activityTrackerService.getSettings();
  });
  electron.ipcMain.handle("time-coach:update-settings", (event, patch) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return activityTrackerService.updateSettings(patch);
  });
  electron.ipcMain.handle("time-coach:list-rules", (event) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return activityRuleService.getAllRules();
  });
  electron.ipcMain.handle("time-coach:save-rule", (event, input) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return activityRuleService.saveUserRule(input);
  });
  electron.ipcMain.handle("time-coach:delete-rule", (event, id) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return activityRuleService.deleteUserRule(id);
  });
  electron.ipcMain.handle("time-coach:reclassify", (event, req) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return activityTrackerService.reclassify(req);
  });
  electron.ipcMain.handle("time-coach:get-daily-note", (event, date) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return timeCoachStore.getDailyNote(date || formatLocalDate());
  });
  electron.ipcMain.handle(
    "time-coach:save-daily-note",
    (event, note) => {
      if (!isTrustedSender(event)) throw new Error("来源不可信");
      return timeCoachStore.saveDailyNote(note);
    }
  );
  electron.ipcMain.handle("time-coach:build-ai-digest", (event, date, days) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return activityTrackerService.buildAiDigest(date, days);
  });
  electron.ipcMain.handle("time-coach:clear-history", (event, date) => {
    if (!isTrustedSender(event)) throw new Error("来源不可信");
    return activityTrackerService.clearHistory(date);
  });
}
function setupTimeCoachEvents(window) {
  const unsubscribe = activityTrackerService.subscribe((status) => {
    if (!window.isDestroyed()) {
      window.webContents.send("time-coach:status-changed", status);
    }
  });
  window.on("closed", unsubscribe);
  return unsubscribe;
}
const TIKTOK_PLAYER_SCRIPT = String.raw`(() => {
  if (window.__moyuHoverVideo) return;

  const style = document.createElement('style');
  style.textContent = 'html,body{width:100%!important;height:100%!important;margin:0!important;padding:0!important;overflow:hidden!important;background:#000!important;}body.moyu-hover-video-mode [data-e2e="feed-navigation-prev"],body.moyu-hover-video-mode [data-e2e="feed-navigation-next"]{display:none!important;}body.moyu-hover-video-mode *{visibility:hidden!important;}body.moyu-hover-video-mode .moyu-hover-player,body.moyu-hover-video-mode .moyu-hover-player *{visibility:visible!important;}.moyu-hover-player{width:100vw!important;height:100vh!important;margin:0!important;transform:none!important;z-index:2147483647!important;background:#000!important;overflow:hidden!important;}.moyu-hover-player video{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;object-fit:cover!important;opacity:1!important;pointer-events:none!important;z-index:0!important;}';
  document.documentElement.append(style);

  let active = false;
  let muted = true;
  let current = null;
  let moving = false;
  let lastSwitchAt = 0;

  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function startPlayback(video) {
    const deadline = Date.now() + 6000;
    let playingSince = 0;
    while (Date.now() < deadline) {
      try {
        const playback = video.play();
        playback?.catch(() => {});
      } catch {}
      await delay(100);
      if (video.paused) {
        playingSince = 0;
      } else {
        if (!playingSince) playingSince = Date.now();
        if (Date.now() - playingSince >= 1200) return;
      }
    }
  }

  function findFeedVideo(exclude) {
    return [...document.querySelectorAll('[data-e2e="feed-video"] video')].find((video) => {
      if (video === exclude) return false;
      const card = video.closest('[data-e2e="feed-video"]');
      if (!card) return false;
      const rect = card.getBoundingClientRect();
      return rect.top < innerHeight / 2 && rect.bottom > innerHeight / 2;
    });
  }

  function renderCurrent() {
    if (!current) return;
    const card = current.closest('[data-e2e="feed-video"]');
    for (const element of document.querySelectorAll('.moyu-hover-player')) {
      if (element !== card) element.classList.remove('moyu-hover-player');
    }
    card?.classList.add('moyu-hover-player');
    if (card && !card.__moyuHoverSized) {
      for (const animation of card.getAnimations()) {
        if (animation.effect?.getComputedTiming().iterations !== Infinity) animation.cancel();
      }
      card.style.setProperty('position', 'relative', 'important');
      card.style.setProperty('width', '100vw', 'important');
      card.style.setProperty('min-width', '100vw', 'important');
      card.style.setProperty('max-width', '100vw', 'important');
      card.style.setProperty('height', '100vh', 'important');
      card.style.setProperty('min-height', '100vh', 'important');
      card.style.setProperty('max-height', '100vh', 'important');
      card.style.setProperty('margin', '0', 'important');
      card.style.setProperty('transform', 'none', 'important');
      card.style.setProperty('translate', 'none', 'important');
      card.style.setProperty('inset', '0', 'important');
      for (let ancestor = card.parentElement; ancestor && ancestor !== document.body; ancestor = ancestor.parentElement) {
        ancestor.style.setProperty('width', '100vw', 'important');
        ancestor.style.setProperty('min-width', '100vw', 'important');
        ancestor.style.setProperty('max-width', '100vw', 'important');
        ancestor.style.setProperty('left', '0', 'important');
        ancestor.style.setProperty('inset', '0', 'important');
        ancestor.style.setProperty('inset-inline', '0', 'important');
        ancestor.style.setProperty('right', 'auto', 'important');
        ancestor.style.setProperty('transform', 'none', 'important');
        ancestor.style.setProperty('translate', 'none', 'important');
        ancestor.style.setProperty('padding', '0', 'important');
        ancestor.style.setProperty('margin', '0', 'important');
        ancestor.style.setProperty('margin-inline', '0', 'important');
      }
      card.__moyuHoverSized = true;
    }
    document.body.classList.add('moyu-hover-video-mode');
  }

  async function showVideo(video) {
    const previous = current;
    current = video;
    renderCurrent();
    video.muted = muted;
    previous?.pause();
    if (active) await startPlayback(video);
    return { playing: active ? !video.paused : true };
  }

  async function move(direction) {
    if (moving || (direction !== -1 && direction !== 1)) return { playing: false };
    moving = true;
    try {
      const selector = direction < 0
        ? '[data-e2e="feed-navigation-prev"]'
        : '[data-e2e="feed-navigation-next"]';
      const button = document.querySelector(selector);
      if (!button) return { playing: false };
      button.click();
      const deadline = Date.now() + 10000;
      while (Date.now() < deadline) {
        const next = findFeedVideo(current);
        if (next?.currentSrc) return await showVideo(next);
        await delay(100);
      }
      return { playing: false };
    } finally {
      moving = false;
    }
  }

  async function initialize() {
    const deadline = Date.now() + 10000;
    while (Date.now() < deadline) {
      const video = findFeedVideo();
      if (video?.currentSrc) return await showVideo(video);
      await delay(100);
    }
    return { playing: false };
  }

  function pause() {
    active = false;
    current?.pause();
  }

  async function play(options) {
    active = true;
    muted = Boolean(options.muted);
    if (current) current.muted = muted;
    if (!current) return initialize();
    await startPlayback(current);
    return { playing: !current.paused };
  }

  function wheel(direction) {
    if (!active || moving || Date.now() - lastSwitchAt < 650) return { playing: false };
    lastSwitchAt = Date.now();
    return move(direction);
  }

  window.__moyuHoverVideo = {
    play,
    pause,
    wheel,
    setMuted(value) {
      muted = Boolean(value);
      if (current) current.muted = muted;
    }
  };

  const observer = new MutationObserver(() => {
    if (active && !current) void initialize();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  setInterval(() => {
    if (!active || !current) return;
    renderCurrent();
    if (current.paused && !current.ended) {
      const playback = current.play();
      playback?.catch(() => {});
    }
  }, 500);
})()`;
function createDouyinPlayerScript() {
  return String.raw`(() => {
  if (window.__moyuHoverVideo) return;

  const FEED_URL = 'https://www.douyin.com/jingxuan';
  const LAST_VIDEO_KEY = 'moyu-hover-last-douyin-video';
  const VIDEO_HISTORY_KEY = 'moyu-hover-douyin-video-history';
  const style = document.createElement('style');
  style.textContent = 'html,body{width:100%!important;height:100%!important;margin:0!important;padding:0!important;overflow:hidden!important;background:#000!important;}body.moyu-hover-video-mode *:not(.moyu-hover-player):not(.moyu-hover-player *){visibility:hidden!important;}body.moyu-hover-video-mode .moyu-hover-player,body.moyu-hover-video-mode .moyu-hover-player *{visibility:visible!important;}.moyu-hover-player{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;transform:none!important;z-index:2147483647!important;background:#000!important;overflow:hidden!important;display:block!important;}.moyu-hover-player video{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;transform:none!important;object-fit:cover!important;object-position:center!important;opacity:1!important;}';
  document.documentElement.append(style);

  let active = false;
  let muted = true;
  let current = null;
  let playerContainer = null;
  let initializing = false;
  let moving = false;
  let lastSwitchAt = 0;
  let preparedNextId = '';
  let prepareNextPromise;

  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const isVideoPage = () => /^\/video\/\d+/.test(location.pathname);

  async function startPlayback(video) {
    try {
      const playback = video.play();
      playback?.catch(() => {});
    } catch {}
    const deadline = Date.now() + 4000;
    while (video.paused && Date.now() < deadline) await delay(50);
  }

  function findVideo() {
    const videos = [...document.querySelectorAll('video')]
      .filter((video) => video.currentSrc);
    const visible = videos.filter((video) => {
      const rect = video.getBoundingClientRect();
      return rect.width > 0 && rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth;
    });
    const candidates = visible.length ? visible : videos;
    return candidates.find((video) => video.currentSrc.startsWith('blob:') && video.readyState >= 2)
      || candidates.find((video) => video.readyState >= 2 && !video.currentSrc.includes('uuu_265'))
      || candidates.find((video) => video.readyState >= 2)
      || null;
  }

  async function waitForVideo() {
    const deadline = Date.now() + 12000;
    while (Date.now() < deadline) {
      const video = findVideo();
      if (video) return video;
      await delay(100);
    }
    return null;
  }

  async function attach(video) {
    const previous = current;
    const container = document.createElement('div');
    if (video.parentElement) video.replaceWith(container);
    container.append(video);
    document.body.append(container);
    previous?.pause();
    playerContainer?.classList.remove('moyu-hover-player');
    playerContainer = container;
    current = video;
    container.classList.add('moyu-hover-player');
    document.body.classList.add('moyu-hover-video-mode');
    video.muted = muted;
    video.playsInline = true;
    const landscape = video.videoWidth > video.videoHeight;
    video.style.setProperty('object-fit', 'cover', 'important');
    video.style.setProperty('object-position', 'center', 'important');
    video.style.setProperty('transform', landscape ? 'scale(0.92)' : 'none', 'important');
    if (active) await startPlayback(video);
    return { playing: active ? !video.paused : true };
  }

  function parseFeedVideoIds(html) {
    const document = new DOMParser().parseFromString(html, 'text/html');
    const ids = [...document.querySelectorAll('[data-aweme-id]')]
      .map((element) => element.getAttribute('data-aweme-id'))
      .filter((id) => id && /^\d+$/.test(id));
    if (ids.length) return [...new Set(ids)];
    return [...new Set([...html.matchAll(/\/video\/(\d+)/g)].map((match) => match[1]))];
  }

  function feedVideoIds() {
    const cardIds = [...document.querySelectorAll('[data-aweme-id]')]
      .map((element) => element.getAttribute('data-aweme-id'))
      .filter((id) => id && /^\d+$/.test(id));
    if (cardIds.length) return [...new Set(cardIds)];
    const html = document.documentElement?.innerHTML || '';
    return [...new Set([...html.matchAll(/\/video\/(\d+)/g)].map((match) => match[1]))];
  }

  function chooseNextVideoId(ids, currentId = '') {
    let last = '';
    try { last = sessionStorage.getItem(LAST_VIDEO_KEY) || ''; } catch {}
    const candidates = ids.filter((id) => id !== last && id !== currentId);
    const pool = candidates.length ? candidates : ids.filter((id) => id !== currentId);
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : '';
  }

  function prepareNext() {
    if (prepareNextPromise) return prepareNextPromise;
    if (!active || !isVideoPage()) return Promise.resolve();
    prepareNextPromise = (async () => {
      const currentId = location.pathname.match(/^\/video\/(\d+)/)?.[1] || '';
      const ids = feedVideoIds();
      if (ids.length) {
        preparedNextId = chooseNextVideoId(ids, currentId);
        return;
      }
      try {
        const response = await fetch(FEED_URL, { credentials: 'include' });
        if (!response.ok) return;
        preparedNextId = chooseNextVideoId(parseFeedVideoIds(await response.text()), currentId);
      } catch {
      }
    })().finally(() => { prepareNextPromise = null; });
    return prepareNextPromise;
  }

  function videoUrl(id) {
    return 'https://www.douyin.com/video/' + id;
  }

  async function target(direction) {
    if (!isVideoPage()) return null;
    const currentId = location.pathname.match(/^\/video\/(\d+)/)?.[1];
    if (direction < 0) {
      const history = videoHistory();
      const index = history.lastIndexOf(currentId);
      return index > 0
        ? { url: videoUrl(history[index - 1]), previousUrl: index > 1 ? videoUrl(history[index - 2]) : '' }
        : null;
    }
    if (direction > 0) {
      await prepareNext();
      return preparedNextId ? { url: videoUrl(preparedNextId), previousUrl: videoUrl(currentId) } : null;
    }
    return null;
  }

  function videoHistory() {
    try {
      const value = JSON.parse(sessionStorage.getItem(VIDEO_HISTORY_KEY) || '[]');
      return Array.isArray(value) ? value.filter((id) => typeof id === 'string' && /^\d+$/.test(id)) : [];
    } catch {
      return [];
    }
  }

  function rememberVideo(id) {
    const history = videoHistory();
    if (history[history.length - 1] !== id) history.push(id);
    try { sessionStorage.setItem(VIDEO_HISTORY_KEY, JSON.stringify(history.slice(-20))); } catch {}
  }

  async function move(direction) {
    if (moving || (direction !== -1 && direction !== 1)) return { playing: false };
    moving = true;
    try {
      if (!isVideoPage()) return direction > 0 ? await initialize() : { playing: false };
      const currentId = location.pathname.match(/^\/video\/(\d+)/)?.[1];
      if (currentId) rememberVideo(currentId);
      if (direction < 0) {
        const history = videoHistory();
        const index = history.lastIndexOf(currentId);
        if (index <= 0) return { playing: false };
        const previous = history[index - 1];
        try { sessionStorage.setItem(VIDEO_HISTORY_KEY, JSON.stringify(history.slice(0, index))); } catch {}
        setTimeout(() => location.assign('https://www.douyin.com/video/' + previous), 0);
      } else {
        const nextId = preparedNextId || chooseNextVideoId(feedVideoIds(), currentId);
        preparedNextId = '';
        if (nextId) {
          try { sessionStorage.setItem(LAST_VIDEO_KEY, nextId); } catch {}
          setTimeout(() => location.assign('https://www.douyin.com/video/' + nextId), 0);
        } else {
          setTimeout(() => location.assign(FEED_URL), 0);
        }
      }
      return { pendingNavigation: true, playing: false };
    } finally {
      moving = false;
    }
  }

  async function initialize() {
    if (initializing) return { playing: false };
    initializing = true;
    try {
      if (isVideoPage()) {
        const currentId = location.pathname.match(/^\/video\/(\d+)/)?.[1];
        if (currentId) rememberVideo(currentId);
        const video = await waitForVideo();
        return video ? await attach(video) : { playing: false };
      }

      const ids = feedVideoIds();
      if (!ids.length) return { playing: false };
      let last = '';
      try { last = sessionStorage.getItem(LAST_VIDEO_KEY) || ''; } catch {}
      const candidates = ids.filter((id) => id !== last);
      const pool = candidates.length ? candidates : ids;
      const next = pool[Math.floor(Math.random() * pool.length)];
      try { sessionStorage.setItem(LAST_VIDEO_KEY, next); } catch {}
      rememberVideo(next);
      setTimeout(() => location.assign('https://www.douyin.com/video/' + next), 0);
      return { pendingNavigation: true, playing: false };
    } finally {
      initializing = false;
    }
  }

  function pause() {
    active = false;
    current?.pause();
  }

  async function play(options) {
    active = true;
    muted = Boolean(options.muted);
    if (current) current.muted = muted;
    if (!current) return initialize();
    await startPlayback(current);
    return { playing: !current.paused };
  }

  function wheel(direction) {
    if (!active || moving || Date.now() - lastSwitchAt < 650) return { playing: false };
    lastSwitchAt = Date.now();
    return move(direction);
  }

  function remember(value) {
    const id = String(value).match(/\/video\/(\d+)/)?.[1];
    if (id) rememberVideo(id);
  }

  async function prepare() {
    const wasActive = active;
    active = true;
    muted = true;
    try {
      const result = current ? { playing: true } : await initialize();
      if (result.pendingNavigation || !current) return { ready: false };
      current.muted = true;
      await startPlayback(current);
      current.pause();
      return { ready: true, url: location.href };
    } finally {
      active = wasActive;
    }
  }

  window.__moyuHoverVideo = {
    play,
    pause,
    wheel,
    target,
    remember,
    prepare,
    setMuted(value) {
      muted = Boolean(value);
      if (current) current.muted = muted;
    }
  };

  const observer = new MutationObserver(() => {
    if (active && !current && isVideoPage()) void initialize();
  });
  observer.observe(document.body, { childList: true, subtree: true });
})()`;
}
function createRandomPlayerScript(feedUrl, linkSelector) {
  return String.raw`(() => {
    if (window.__moyuHoverVideo) return;

    const FEED_URL = ${JSON.stringify(feedUrl)};
    const LINK_SELECTOR = ${JSON.stringify(linkSelector)};
    const VIDEO_HISTORY_KEY = 'moyu-hover-video-history';
    const CONTROL_SELECTORS = [
      '[class*="bpx-player-control"]',
      '[class*="bpx-player-ctrl"]',
      '[class*="bilibili-player-video-control"]',
      '[class*="bpx-player-progress"]',
      '[class*="bilibili-player-video-progress"]',
      '.bpx-player-top-wrap',
      '.bpx-player-shadow-progress-area',
      '.bpx-player-sending-area',
      '.squirtle-progress-wrap',
      '.squirtle-controller-wrap'
    ].join(',');
    const style = document.createElement('style');
    style.textContent = 'html,body{width:100%!important;height:100%!important;margin:0!important;padding:0!important;overflow:hidden!important;scrollbar-width:none!important;}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none!important;width:0!important;height:0!important;}body.moyu-hover-video-mode *{visibility:hidden!important;}body.moyu-hover-video-mode .moyu-hover-player,body.moyu-hover-video-mode .moyu-hover-player *{visibility:visible!important;}body.moyu-hover-video-mode ' + CONTROL_SELECTORS + '{display:none!important;opacity:0!important;visibility:hidden!important;pointer-events:none!important;}.moyu-hover-player{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;margin:0!important;transform:none!important;z-index:2147483647!important;background:#000!important;overflow:hidden!important;}.moyu-hover-player video{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;object-fit:contain!important;opacity:1!important;}';
    document.documentElement.append(style);

    let active = false;
    let muted = true;
    let current = null;
    let playerContainer = null;
    let initializing = false;
    let moving = false;
    let lastSwitchAt = 0;
    let preparedNextUrl = '';
    let prepareNextPromise;

    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const isVideoPage = () => /\/video\//.test(location.pathname);

    async function startPlayback(video) {
      try {
        const playback = video.play();
        playback?.catch(() => {});
      } catch {}
      const deadline = Date.now() + 4000;
      while (video.paused && Date.now() < deadline) await delay(50);
    }

    function findVideo() {
      return [...document.querySelectorAll('video')].find((video) => video.currentSrc && video.readyState >= 2)
        || [...document.querySelectorAll('video')].find((video) => video.currentSrc)
        || null;
    }

    async function waitForVideo() {
      const deadline = Date.now() + 12000;
      while (Date.now() < deadline) {
        const video = findVideo();
        if (video) return video;
        await delay(100);
      }
      return null;
    }

    function hidePlayerControls() {
      for (const element of document.querySelectorAll(CONTROL_SELECTORS)) {
        element.style.setProperty('display', 'none', 'important');
        element.style.setProperty('opacity', '0', 'important');
        element.style.setProperty('visibility', 'hidden', 'important');
        element.style.setProperty('pointer-events', 'none', 'important');
      }
    }

    async function attach(video) {
      const previous = current;
      const container = video.closest('.xgplayer-inner, .xgplayer, .bpx-player-video-wrap, #bilibili-player') || video;
      previous?.pause();
      playerContainer?.classList.remove('moyu-hover-player');
      playerContainer = container;
      current = video;
      document.body.append(container);
      container.classList.add('moyu-hover-player');
      document.body.classList.add('moyu-hover-video-mode');
      video.controls = false;
      video.removeAttribute('controls');
      video.muted = muted;
      hidePlayerControls();
      if (active) await startPlayback(video);
      return { playing: active ? !video.paused : true };
    }

    function canonicalVideoUrl(value) {
      try {
        const url = new URL(value, location.href);
        url.search = '';
        url.hash = '';
        return url.origin + url.pathname.replace(/\/+$/, '');
      } catch {
        return '';
      }
    }

    function feedLinksFrom(root) {
      const links = [];
      for (const element of root.querySelectorAll(LINK_SELECTOR)) {
        const href = element.getAttribute('href');
        if (!href) continue;
        try {
          const url = new URL(href, location.href);
          if (url.origin === location.origin && /\/video\//.test(url.pathname)) links.push(url);
        } catch {}
      }
      return [...new Map(links.map((url) => [canonicalVideoUrl(url.href), url])).values()];
    }

    function feedLinks() {
      return feedLinksFrom(document);
    }

    function chooseNextUrl(links, currentUrl = '') {
      let last = '';
      try { last = canonicalVideoUrl(sessionStorage.getItem('moyu-hover-last-video') || ''); } catch {}
      const candidates = links.filter((url) => {
        const key = canonicalVideoUrl(url.href);
        return key !== last && key !== currentUrl;
      });
      const pool = candidates.length ? candidates : links.filter((url) => canonicalVideoUrl(url.href) !== currentUrl);
      return pool.length ? canonicalVideoUrl(pool[Math.floor(Math.random() * pool.length)].href) : '';
    }

    function prepareNext() {
      if (prepareNextPromise) return prepareNextPromise;
      if (!active || !isVideoPage()) return Promise.resolve();
      prepareNextPromise = (async () => {
        const currentUrl = canonicalVideoUrl(location.href);
        const links = feedLinks();
        if (links.length) {
          preparedNextUrl = chooseNextUrl(links, currentUrl);
          return;
        }
        try {
          const response = await fetch(FEED_URL, { credentials: 'include' });
          if (!response.ok) return;
          const html = await response.text();
          const parsed = new DOMParser().parseFromString(html, 'text/html');
          preparedNextUrl = chooseNextUrl(feedLinksFrom(parsed), currentUrl);
        } catch {
        }
      })().finally(() => { prepareNextPromise = null; });
      return prepareNextPromise;
    }

    async function target(direction) {
      if (!isVideoPage()) return null;
      const currentUrl = canonicalVideoUrl(location.href);
      if (direction < 0) {
        const history = videoHistory();
        const index = history.lastIndexOf(currentUrl);
        return index > 0
          ? { url: history[index - 1], previousUrl: index > 1 ? history[index - 2] : '' }
          : null;
      }
      if (direction > 0) {
        await prepareNext();
        return preparedNextUrl ? { url: preparedNextUrl, previousUrl: currentUrl } : null;
      }
      return null;
    }

    function videoHistory() {
      try {
        const value = JSON.parse(sessionStorage.getItem(VIDEO_HISTORY_KEY) || '[]');
        return Array.isArray(value)
          ? value.filter((url) => typeof url === 'string').map((url) => canonicalVideoUrl(url)).filter(Boolean)
          : [];
      } catch {
        return [];
      }
    }

    function rememberVideo(url) {
      const history = videoHistory();
      if (history[history.length - 1] !== url) history.push(url);
      try { sessionStorage.setItem(VIDEO_HISTORY_KEY, JSON.stringify(history.slice(-20))); } catch {}
    }

    async function move(direction) {
      if (moving || (direction !== -1 && direction !== 1)) return { playing: false };
      moving = true;
      try {
        if (!isVideoPage()) return direction > 0 ? await initialize() : { playing: false };
        const currentUrl = canonicalVideoUrl(location.href);
        rememberVideo(currentUrl);
        if (direction < 0) {
          const history = videoHistory();
          const index = history.lastIndexOf(currentUrl);
          if (index <= 0) return { playing: false };
          const previous = history[index - 1];
          try { sessionStorage.setItem(VIDEO_HISTORY_KEY, JSON.stringify(history.slice(0, index))); } catch {}
          setTimeout(() => location.assign(previous), 0);
        } else {
          const nextUrl = preparedNextUrl || chooseNextUrl(feedLinks(), currentUrl);
          preparedNextUrl = '';
          if (nextUrl) {
            try { sessionStorage.setItem('moyu-hover-last-video', nextUrl); } catch {}
            setTimeout(() => location.assign(nextUrl), 0);
          } else {
            setTimeout(() => location.assign(FEED_URL), 0);
          }
        }
        return { pendingNavigation: true, playing: false };
      } finally {
        moving = false;
      }
    }

    async function initialize() {
      if (initializing) return { playing: false };
      initializing = true;
      try {
        if (isVideoPage()) {
          rememberVideo(canonicalVideoUrl(location.href));
          const video = await waitForVideo();
          return video ? await attach(video) : { playing: false };
        }

        const links = feedLinks();
        if (!links.length) return { playing: false };
        let last = '';
        try { last = canonicalVideoUrl(sessionStorage.getItem('moyu-hover-last-video') || ''); } catch {}
        const candidates = links.filter((url) => canonicalVideoUrl(url.href) !== last);
        const pool = candidates.length ? candidates : links;
        const next = pool[Math.floor(Math.random() * pool.length)];
        const nextKey = canonicalVideoUrl(next.href);
        try { sessionStorage.setItem('moyu-hover-last-video', nextKey); } catch {}
        rememberVideo(nextKey);
        setTimeout(() => location.assign(next.href), 0);
        return { pendingNavigation: true, playing: false };
      } finally {
        initializing = false;
      }
    }

    function pause() {
      active = false;
      current?.pause();
    }

    async function play(options) {
      active = true;
      muted = Boolean(options.muted);
      if (current) current.muted = muted;
      if (!current) return initialize();
      await startPlayback(current);
      return { playing: !current.paused };
    }

    function wheel(direction) {
      if (!active || moving || Date.now() - lastSwitchAt < 650) return { playing: false };
      lastSwitchAt = Date.now();
      return move(direction);
    }

    function remember(value) {
      const url = canonicalVideoUrl(value);
      if (url) rememberVideo(url);
    }

    async function prepare() {
      const wasActive = active;
      active = true;
      muted = true;
      try {
        const result = current ? { playing: true } : await initialize();
        if (result.pendingNavigation || !current) return { ready: false };
        current.muted = true;
        await startPlayback(current);
        current.pause();
        return { ready: true, url: location.href };
      } finally {
        active = wasActive;
      }
    }

    window.__moyuHoverVideo = {
      play,
      pause,
      wheel,
      target,
      remember,
      prepare,
      setMuted(value) {
        muted = Boolean(value);
        if (current) current.muted = muted;
      }
    };

    const observer = new MutationObserver(() => {
      hidePlayerControls();
      if (active && !current && isVideoPage()) void initialize();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  })()`;
}
function allowsHost(value, hostname) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && (parsed.hostname === hostname || parsed.hostname.endsWith(`.${hostname}`));
  } catch {
    return false;
  }
}
const HOVER_VIDEO_SOURCES = {
  tiktok: {
    id: "tiktok",
    name: "TikTok",
    feedUrl: "https://www.tiktok.com/foryou",
    loginUrl: "https://www.tiktok.com/login",
    partition: "persist:tiktok-hover",
    loginCookieNames: ["sessionid", "sessionid_ss", "sid_tt"],
    playerScript: TIKTOK_PLAYER_SCRIPT,
    allowsUrl: (value) => allowsHost(value, "tiktok.com")
  },
  douyin: {
    id: "douyin",
    name: "抖音",
    feedUrl: "https://www.douyin.com/",
    loginUrl: "https://www.douyin.com/",
    partition: "persist:douyin-hover",
    loginCookieNames: ["sessionid", "sessionid_ss", "sid_tt"],
    playerScript: createDouyinPlayerScript(),
    allowsUrl: (value) => allowsHost(value, "douyin.com")
  },
  bilibili: {
    id: "bilibili",
    name: "哔哩哔哩",
    feedUrl: "https://www.bilibili.com/",
    loginUrl: "https://passport.bilibili.com/login",
    partition: "persist:bilibili-hover",
    loginCookieNames: ["SESSDATA", "bili_jct", "DedeUserID"],
    playerScript: createRandomPlayerScript("https://www.bilibili.com/", 'a[href*="/video/"]'),
    allowsUrl: (value) => allowsHost(value, "bilibili.com")
  }
};
const PRELOAD_DELAY = 2500;
const OVERLAY_STATE_CHANNEL = "hover-video:state";
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
class HoverVideoService {
  preferences = createDefaultPreferences().hoverVideo;
  mainWindow = null;
  overlays = /* @__PURE__ */ new Map();
  watchedOverlays = /* @__PURE__ */ new WeakSet();
  prewarming = /* @__PURE__ */ new Set();
  loginWindows = /* @__PURE__ */ new Map();
  sessions = /* @__PURE__ */ new Map();
  activeOverlay = null;
  activeSource;
  preloadedPrevious;
  preloadedNext;
  preloadToken = 0;
  switching = false;
  lastSource;
  activeCursor;
  activationId = 0;
  status = "hidden";
  loginStates = {
    tiktok: false,
    douyin: false,
    bilibili: false
  };
  notice;
  handleDisplayChange = () => this.hide();
  handleLockScreen = () => this.hide();
  attach(mainWindow) {
    if (this.mainWindow === mainWindow) return;
    this.detach();
    this.mainWindow = mainWindow;
    mainWindow.once("closed", () => {
      if (this.mainWindow === mainWindow) this.detach();
    });
    electron.screen.on("display-metrics-changed", this.handleDisplayChange);
    electron.powerMonitor.on("lock-screen", this.handleLockScreen);
    void this.refreshLoginState();
    this.applyPreferences(this.preferences);
  }
  detach() {
    this.hide();
    this.mainWindow = null;
    electron.screen.off("display-metrics-changed", this.handleDisplayChange);
    electron.powerMonitor.off("lock-screen", this.handleLockScreen);
    for (const loginWindow of this.loginWindows.values()) {
      if (!loginWindow.isDestroyed()) loginWindow.destroy();
    }
    this.loginWindows.clear();
    this.clearPreloaded();
    for (const overlay of this.overlays.values()) {
      if (!overlay.isDestroyed()) overlay.destroy();
    }
    this.overlays.clear();
    this.activeOverlay = null;
    this.activeSource = void 0;
  }
  applyPreferences(next) {
    const previous = this.preferences;
    this.preferences = next;
    if (!next.enabled || !next.sources.length) {
      this.hide();
      return;
    }
    if (this.activeSource && !next.sources.includes(this.activeSource)) this.hide();
    if (previous.muted !== next.muted) {
      for (const overlay of this.overlays.values()) {
        if (!overlay.isDestroyed()) {
          void overlay.webContents.executeJavaScript(
            `window.__moyuHoverVideo?.setMuted(${JSON.stringify(next.muted)})`
          ).catch(() => void 0);
        }
      }
    }
    this.prewarmSources(next.sources);
  }
  prewarmSources(sources) {
    if (!this.mainWindow || this.mainWindow.isDestroyed()) return;
    for (const sourceId of sources) void this.prewarmSource(sourceId);
  }
  async prewarmSource(sourceId) {
    if (this.prewarming.has(sourceId)) return;
    const existing = this.overlays.get(sourceId);
    if (existing && !existing.isDestroyed()) return;
    this.prewarming.add(sourceId);
    try {
      const overlay = await this.ensureOverlay(sourceId);
      await this.installPlayer(overlay, sourceId);
    } catch {
      return;
    } finally {
      this.prewarming.delete(sourceId);
    }
  }
  getState() {
    return {
      status: this.status,
      activeSource: this.activeSource,
      loginStates: { ...this.loginStates },
      notice: this.notice
    };
  }
  async openLogin(sourceId) {
    if (!isHoverVideoSourceId(sourceId)) throw new Error("不支持的视频来源。");
    const existing = this.loginWindows.get(sourceId);
    if (existing && !existing.isDestroyed()) {
      existing.show();
      existing.focus();
      return;
    }
    const definition = HOVER_VIDEO_SOURCES[sourceId];
    const loginWindow = new electron.BrowserWindow({
      width: 520,
      height: 760,
      show: false,
      title: `登录 ${definition.name}`,
      autoHideMenuBar: true,
      webPreferences: {
        partition: definition.partition,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        backgroundThrottling: false
      }
    });
    this.loginWindows.set(sourceId, loginWindow);
    this.notice = `请在弹出窗口完成 ${definition.name} 登录，然后点击“已完成登录”。`;
    this.emitState();
    const guardLoginNavigation = (contents) => {
      const allowsUrl = (url) => /^https:\/\//i.test(url);
      contents.setWindowOpenHandler(({ url }) => allowsUrl(url) ? { action: "allow" } : { action: "deny" });
      contents.on("will-frame-navigate", (event) => {
        if (!allowsUrl(event.url)) event.preventDefault();
      });
      contents.on("will-redirect", (event) => {
        if (!allowsUrl(event.url)) event.preventDefault();
      });
      contents.on("did-create-window", (window) => guardLoginNavigation(window.webContents));
    };
    guardLoginNavigation(loginWindow.webContents);
    loginWindow.once("closed", () => {
      if (this.loginWindows.get(sourceId) === loginWindow) this.loginWindows.delete(sourceId);
      void this.refreshLoginState(sourceId);
    });
    try {
      await loginWindow.loadURL(definition.loginUrl);
      loginWindow.show();
      loginWindow.focus();
    } catch (error) {
      this.notice = error instanceof Error ? error.message : `${definition.name} 登录窗口加载失败。`;
      this.emitState();
    }
  }
  async finishLogin(sourceId) {
    if (!isHoverVideoSourceId(sourceId)) throw new Error("不支持的视频来源。");
    const loginWindow = this.loginWindows.get(sourceId);
    if (loginWindow && !loginWindow.isDestroyed()) loginWindow.close();
    await this.refreshLoginState(sourceId);
    const overlay = this.overlays.get(sourceId);
    if (overlay && !overlay.isDestroyed()) {
      this.hide();
      try {
        await overlay.webContents.reload();
      } catch {
      }
    }
    const definition = HOVER_VIDEO_SOURCES[sourceId];
    this.notice = this.loginStates[sourceId] ? `${definition.name} 登录已保存，将优先读取你的个性化推荐。` : `尚未检测到 ${definition.name} 登录状态，可继续播放公开推荐或重新登录。`;
    this.emitState();
  }
  toggleAtCursor() {
    if (!this.preferences.enabled || !this.preferences.sources.length) return;
    if (this.status === "playing" || this.status === "loading") {
      this.hide();
      return;
    }
    void this.activate(electron.screen.getCursorScreenPoint());
  }
  async switchVideo(direction) {
    if (this.switching) return;
    const overlay = this.activeOverlay;
    const sourceId = this.activeSource;
    if (!overlay || overlay.isDestroyed() || !sourceId || this.status !== "playing") return;
    const preloaded = direction < 0 ? this.preloadedPrevious : this.preloadedNext;
    if (preloaded?.sourceId === sourceId && !preloaded.overlay.isDestroyed()) {
      this.switching = true;
      try {
        await this.activatePreloaded(preloaded, direction);
      } finally {
        this.switching = false;
      }
      return;
    }
    try {
      await overlay.webContents.executeJavaScript(
        `window.__moyuHoverVideo?.wheel(${direction})`
      );
    } catch (error) {
      this.notice = error instanceof Error ? error.message : "切换视频失败，请重试。";
      this.emitState();
    }
  }
  async activatePreloaded(preloaded, direction) {
    const previousOverlay = this.activeOverlay;
    if (!previousOverlay || previousOverlay === preloaded.overlay) return;
    const sourceId = preloaded.sourceId;
    const activationId = this.activationId;
    const previousUrl = previousOverlay.webContents.getURL();
    const obsolete = direction < 0 ? this.preloadedNext : this.preloadedPrevious;
    this.preloadToken++;
    if (direction < 0) {
      this.preloadedPrevious = void 0;
      this.preloadedNext = void 0;
    } else {
      this.preloadedNext = void 0;
      this.preloadedPrevious = void 0;
    }
    if (obsolete && !obsolete.overlay.isDestroyed()) obsolete.overlay.destroy();
    void previousOverlay.webContents.executeJavaScript("window.__moyuHoverVideo?.pause()").catch(() => void 0);
    previousOverlay.setIgnoreMouseEvents(true, { forward: true });
    previousOverlay.hide();
    this.activeOverlay = preloaded.overlay;
    this.activeSource = sourceId;
    this.overlays.set(sourceId, preloaded.overlay);
    this.watchActiveOverlay(preloaded.overlay, sourceId);
    if (direction < 0) {
      this.preloadedNext = { overlay: previousOverlay, sourceId, direction: 1, url: previousUrl };
    } else {
      this.preloadedPrevious = { overlay: previousOverlay, sourceId, direction: -1, url: previousUrl };
    }
    if (this.activeCursor) this.positionOverlay(preloaded.overlay, this.activeCursor);
    preloaded.overlay.setIgnoreMouseEvents(true, { forward: true });
    preloaded.overlay.showInactive();
    shortcutService.setHoverVideoActive(false);
    try {
      const result = await preloaded.overlay.webContents.executeJavaScript(
        `window.__moyuHoverVideo?.play(${JSON.stringify({ muted: this.preferences.muted })})`
      );
      if (activationId !== this.activationId || this.activeOverlay !== preloaded.overlay) {
        await preloaded.overlay.webContents.executeJavaScript("window.__moyuHoverVideo?.pause()").catch(() => void 0);
        return;
      }
      if (!result?.playing) throw new Error("预加载视频播放失败。");
      this.status = "playing";
      const shortcutResult = shortcutService.setHoverVideoActive(true);
      this.notice = shortcutResult.ok ? void 0 : `视频切换快捷键注册失败：${shortcutResult.error}`;
      this.emitState();
      void this.preloadAdjacent(sourceId);
    } catch (error) {
      if (activationId !== this.activationId || this.activeOverlay !== preloaded.overlay) return;
      this.status = "error";
      this.notice = error instanceof Error ? error.message : "预加载视频播放失败。";
      this.emitState();
    }
  }
  async preloadAdjacent(sourceId) {
    const overlay = this.activeOverlay;
    if (!overlay || overlay.isDestroyed() || sourceId === "tiktok" || this.status !== "playing") return;
    if (this.preloadedNext && !this.preloadedNext.overlay.isDestroyed()) return;
    const token = ++this.preloadToken;
    await new Promise((resolve) => setTimeout(resolve, PRELOAD_DELAY));
    if (token !== this.preloadToken || this.activeOverlay !== overlay || this.status !== "playing") return;
    if (this.preloadedPrevious && !this.preloadedPrevious.overlay.isDestroyed()) {
      this.preloadedPrevious.overlay.destroy();
    }
    this.preloadedPrevious = void 0;
    try {
      const target = await overlay.webContents.executeJavaScript(
        "window.__moyuHoverVideo?.target(1)"
      );
      if (!target?.url || token !== this.preloadToken || this.activeOverlay !== overlay) return;
      await this.preloadVideo(sourceId, 1, target, token);
    } catch {
      return;
    }
  }
  async preloadVideo(sourceId, direction, target, token) {
    const overlay = this.createOverlay(sourceId);
    const isCurrent = () => token === this.preloadToken && this.activeSource === sourceId && this.status === "playing";
    try {
      await overlay.loadURL(target.url);
      if (!isCurrent() || overlay.isDestroyed()) {
        if (!overlay.isDestroyed()) overlay.destroy();
        return;
      }
      await this.installPlayer(overlay, sourceId);
      if (!isCurrent() || overlay.isDestroyed()) {
        if (!overlay.isDestroyed()) overlay.destroy();
        return;
      }
      if (target.previousUrl) {
        await overlay.webContents.executeJavaScript(
          `window.__moyuHoverVideo?.remember(${JSON.stringify(target.previousUrl)})`
        );
      }
      const result = await overlay.webContents.executeJavaScript(
        "window.__moyuHoverVideo?.prepare()"
      );
      if (!isCurrent() || !result?.ready || overlay.isDestroyed()) {
        if (!overlay.isDestroyed()) overlay.destroy();
        return;
      }
      overlay.setIgnoreMouseEvents(true, { forward: true });
      const preloaded = { overlay, sourceId, direction, url: target.url };
      if (direction < 0) this.preloadedPrevious = preloaded;
      else this.preloadedNext = preloaded;
    } catch {
      if (!overlay.isDestroyed()) overlay.destroy();
    }
  }
  clearPreloaded() {
    this.preloadToken++;
    const preloaded = [this.preloadedPrevious, this.preloadedNext];
    this.preloadedPrevious = void 0;
    this.preloadedNext = void 0;
    for (const item of preloaded) {
      if (item && !item.overlay.isDestroyed()) item.overlay.destroy();
    }
  }
  hide() {
    this.activationId++;
    this.activeCursor = void 0;
    this.status = "hidden";
    shortcutService.setHoverVideoActive(false);
    this.clearPreloaded();
    for (const overlay of this.overlays.values()) {
      if (overlay.isDestroyed()) continue;
      void overlay.webContents.executeJavaScript("window.__moyuHoverVideo?.pause()").catch(() => void 0);
      overlay.setIgnoreMouseEvents(true, { forward: true });
      overlay.hide();
    }
    this.activeOverlay = null;
    this.activeSource = void 0;
    this.emitState();
  }
  dispose() {
    this.detach();
  }
  getSession(sourceId) {
    let sourceSession = this.sessions.get(sourceId);
    if (!sourceSession) {
      sourceSession = electron.session.fromPartition(HOVER_VIDEO_SOURCES[sourceId].partition);
      this.sessions.set(sourceId, sourceSession);
    }
    return sourceSession;
  }
  async refreshLoginState(sourceId) {
    const ids = sourceId ? [sourceId] : [...HOVER_VIDEO_SOURCE_IDS];
    await Promise.all(ids.map(async (id) => {
      try {
        const definition = HOVER_VIDEO_SOURCES[id];
        const cookies = await this.getSession(id).cookies.get({ url: definition.feedUrl });
        this.loginStates[id] = cookies.some((cookie) => definition.loginCookieNames.includes(cookie.name));
      } catch {
        this.loginStates[id] = false;
      }
    }));
    this.emitState();
  }
  chooseSource() {
    const sources = this.preferences.sources;
    if (!sources.length) throw new Error("请至少启用一个视频来源。");
    const alternatives = sources.filter((source) => source !== this.lastSource);
    const pool = alternatives.length ? alternatives : sources;
    return pool[crypto.randomInt(pool.length)];
  }
  async activate(cursor) {
    const activationId = ++this.activationId;
    this.activeCursor = { ...cursor };
    this.status = "loading";
    this.notice = void 0;
    try {
      const sourceId = this.chooseSource();
      this.lastSource = sourceId;
      this.activeSource = sourceId;
      this.emitState();
      const overlay = await this.ensureOverlay(sourceId);
      if (activationId !== this.activationId) return;
      this.activateOverlay(overlay);
      this.positionOverlay(overlay, cursor);
      overlay.hide();
      await this.installPlayer(overlay, sourceId);
      if (activationId !== this.activationId) return;
      const result = await overlay.webContents.executeJavaScript(
        `window.__moyuHoverVideo?.play(${JSON.stringify({ muted: this.preferences.muted })})`
      );
      if (activationId !== this.activationId) return;
      this.handlePlaybackResult(overlay, sourceId, result);
    } catch (error) {
      if (activationId !== this.activationId) return;
      shortcutService.setHoverVideoActive(false);
      this.status = "error";
      this.notice = error instanceof Error ? error.message : "推荐视频加载失败。";
      this.emitState();
    }
  }
  activateOverlay(overlay) {
    for (const candidate of this.overlays.values()) {
      if (candidate === overlay || candidate.isDestroyed()) continue;
      void candidate.webContents.executeJavaScript("window.__moyuHoverVideo?.pause()").catch(() => void 0);
      candidate.setIgnoreMouseEvents(true, { forward: true });
      candidate.hide();
    }
    this.activeOverlay = overlay;
  }
  handlePlaybackResult(overlay, sourceId, result) {
    if (this.activeOverlay !== overlay) return;
    const name = HOVER_VIDEO_SOURCES[sourceId].name;
    if (result?.pendingNavigation) {
      shortcutService.setHoverVideoActive(false);
      this.status = "loading";
      this.notice = `正在打开${name}推荐视频…`;
      this.emitState();
      return;
    }
    if (!result?.playing) {
      shortcutService.setHoverVideoActive(false);
      overlay.hide();
      throw new Error(`${name} 推荐视频尚未加载，请稍后重试。`);
    }
    this.status = "playing";
    const shortcutResult = shortcutService.setHoverVideoActive(true);
    this.notice = shortcutResult.ok ? void 0 : `视频切换快捷键注册失败：${shortcutResult.error}`;
    overlay.setIgnoreMouseEvents(true, { forward: true });
    overlay.showInactive();
    this.emitState();
    void this.preloadAdjacent(sourceId);
  }
  async resumeAfterNavigation(overlay, sourceId) {
    if (this.activeOverlay !== overlay || overlay.isDestroyed()) return;
    const activationId = this.activationId;
    try {
      await this.installPlayer(overlay, sourceId);
      if (activationId !== this.activationId || this.activeOverlay !== overlay) return;
      const result = await overlay.webContents.executeJavaScript(
        `window.__moyuHoverVideo?.play(${JSON.stringify({ advance: false, muted: this.preferences.muted })})`
      );
      if (activationId !== this.activationId || this.activeOverlay !== overlay) return;
      this.handlePlaybackResult(overlay, sourceId, result);
    } catch (error) {
      if (activationId !== this.activationId || this.activeOverlay !== overlay) return;
      shortcutService.setHoverVideoActive(false);
      this.status = "error";
      this.notice = error instanceof Error ? error.message : "推荐视频加载失败。";
      this.emitState();
    }
  }
  async installPlayer(overlay, sourceId) {
    const definition = HOVER_VIDEO_SOURCES[sourceId];
    const deadline = Date.now() + 15e3;
    while (Date.now() < deadline) {
      if (overlay.isDestroyed()) throw new Error(`${definition.name} 播放窗口已关闭。`);
      try {
        const ready = await overlay.webContents.executeJavaScript(
          'Boolean(document.body && document.readyState !== "loading")'
        );
        if (ready) {
          await overlay.webContents.executeJavaScript(definition.playerScript);
          const installed = await overlay.webContents.executeJavaScript(
            "Boolean(window.__moyuHoverVideo)"
          );
          if (installed) return;
        }
      } catch {
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`${definition.name} 推荐页加载超时，请稍后重试。`);
  }
  createOverlay(sourceId) {
    const definition = HOVER_VIDEO_SOURCES[sourceId];
    const overlay = new electron.BrowserWindow({
      width: HOVER_VIDEO_WIDTH,
      height: HOVER_VIDEO_HEIGHT,
      useContentSize: true,
      show: false,
      frame: false,
      backgroundColor: "#000000",
      hasShadow: true,
      alwaysOnTop: true,
      skipTaskbar: true,
      focusable: false,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      closable: false,
      title: `${definition.name} 推荐`,
      webPreferences: {
        partition: definition.partition,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        backgroundThrottling: false,
        autoplayPolicy: "no-user-gesture-required"
      }
    });
    overlay.setIgnoreMouseEvents(true, { forward: true });
    overlay.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    overlay.webContents.on("will-frame-navigate", (event) => {
      if (!definition.allowsUrl(event.url)) event.preventDefault();
    });
    overlay.webContents.on("will-navigate", (event, url) => {
      if (!definition.allowsUrl(url)) event.preventDefault();
    });
    overlay.webContents.on("will-redirect", (event, url) => {
      if (!definition.allowsUrl(url)) event.preventDefault();
    });
    return overlay;
  }
  watchActiveOverlay(overlay, sourceId) {
    if (this.watchedOverlays.has(overlay)) return;
    this.watchedOverlays.add(overlay);
    const definition = HOVER_VIDEO_SOURCES[sourceId];
    overlay.webContents.on("did-start-navigation", (_event, _url, isInPlace, isMainFrame) => {
      if (!isMainFrame || isInPlace || this.activeOverlay !== overlay) return;
      shortcutService.setHoverVideoActive(false);
      overlay.setIgnoreMouseEvents(true, { forward: true });
      this.status = "loading";
      this.notice = `正在打开${definition.name}推荐视频…`;
      this.emitState();
    });
    overlay.webContents.on("did-navigate", () => {
      if (this.activeOverlay === overlay) void this.resumeAfterNavigation(overlay, sourceId);
    });
    overlay.webContents.on("did-fail-load", (_event, errorCode, errorDescription, isMainFrame) => {
      if (!isMainFrame || errorCode === -3 || this.activeOverlay !== overlay) return;
      shortcutService.setHoverVideoActive(false);
      this.status = "error";
      this.notice = `${definition.name} 加载失败：${errorDescription}`;
      this.emitState();
    });
    overlay.once("closed", () => {
      if (this.overlays.get(sourceId) === overlay) this.overlays.delete(sourceId);
      if (this.activeOverlay === overlay) {
        shortcutService.setHoverVideoActive(false);
        this.activeOverlay = null;
        this.activeCursor = void 0;
        this.activeSource = void 0;
        this.status = "error";
        this.notice = `${definition.name} 播放窗口已关闭。`;
        this.emitState();
      }
    });
  }
  async ensureOverlay(sourceId) {
    const existing = this.overlays.get(sourceId);
    if (existing && !existing.isDestroyed()) return existing;
    const definition = HOVER_VIDEO_SOURCES[sourceId];
    const overlay = this.createOverlay(sourceId);
    this.overlays.set(sourceId, overlay);
    this.watchActiveOverlay(overlay, sourceId);
    try {
      await overlay.loadURL(definition.feedUrl);
      return overlay;
    } catch (error) {
      if (this.overlays.get(sourceId) === overlay) this.overlays.delete(sourceId);
      overlay.destroy();
      throw error;
    }
  }
  positionOverlay(overlay, cursor) {
    if (overlay.isDestroyed()) return;
    const area = electron.screen.getDisplayNearestPoint(cursor).workArea;
    const height = Math.min(HOVER_VIDEO_HEIGHT, area.height);
    const width = Math.min(HOVER_VIDEO_WIDTH, Math.round(height * 9 / 16));
    const x = clamp(Math.round(cursor.x - width / 2), area.x, Math.max(area.x, area.x + area.width - width));
    const y = clamp(Math.round(cursor.y - height / 2), area.y, Math.max(area.y, area.y + area.height - height));
    overlay.setBounds({ x, y, width, height });
  }
  emitState() {
    if (!this.mainWindow || this.mainWindow.isDestroyed()) return;
    this.mainWindow.webContents.send(OVERLAY_STATE_CHANNEL, this.getState());
  }
}
const hoverVideoService = new HoverVideoService();
function isMainWindowSender(event) {
  const mainWindow = windowService.getMainWindow();
  return isTrustedSender(event) && Boolean(mainWindow && event.sender.id === mainWindow.webContents.id);
}
function readSource(value) {
  if (!isHoverVideoSourceId(value)) throw new Error("不支持的视频来源。");
  return value;
}
function registerHoverVideoIpc() {
  electron.ipcMain.handle("hover-video:open-login", (event, source) => {
    if (!isMainWindowSender(event)) throw new Error("无权打开视频平台登录。");
    return hoverVideoService.openLogin(readSource(source));
  });
  electron.ipcMain.handle("hover-video:finish-login", (event, source) => {
    if (!isMainWindowSender(event)) throw new Error("无权确认视频平台登录。");
    return hoverVideoService.finishLogin(readSource(source));
  });
}
const execFileAsync = util.promisify(child_process.execFile);
const WALLPAPER_ENGINE_APP_ID = "431960";
const REGISTRY_CANDIDATES = [
  { key: "HKCU\\Software\\Valve\\Steam", valueName: "SteamPath" },
  { key: "HKCU\\Software\\Valve\\Steam", valueName: "SteamExe" },
  { key: "HKLM\\SOFTWARE\\WOW6432Node\\Valve\\Steam", valueName: "InstallPath" },
  { key: "HKLM\\SOFTWARE\\Valve\\Steam", valueName: "InstallPath" }
];
async function exists(targetPath) {
  try {
    await promises.access(targetPath);
    return true;
  } catch {
    return false;
  }
}
async function queryRegistryValue(key, valueName) {
  if (process.platform !== "win32") return null;
  try {
    const { stdout } = await execFileAsync("reg", ["query", key, "/v", valueName], {
      windowsHide: true,
      timeout: 3e3
    });
    const lines = stdout.split(/\r?\n/);
    for (const line of lines) {
      const match = line.match(/^\s*\S+\s+REG_\w+\s+(.+?)\s*$/);
      if (match?.[1]) {
        return match[1].trim();
      }
    }
  } catch {
    return null;
  }
  return null;
}
async function findSteamPath() {
  for (const candidate of REGISTRY_CANDIDATES) {
    const raw = await queryRegistryValue(candidate.key, candidate.valueName);
    if (!raw) continue;
    let dir = path$1.normalize(raw.replace(/\//g, "\\"));
    if (dir.toLowerCase().endsWith(".exe")) {
      dir = path$1.normalize(path$1.join(dir, ".."));
    }
    if (await exists(dir)) return dir;
  }
  const fallbackDirs = [
    "C:\\Program Files (x86)\\Steam",
    "C:\\Program Files\\Steam",
    "D:\\Steam",
    "E:\\Steam"
  ];
  for (const dir of fallbackDirs) {
    if (await exists(path$1.join(dir, "steamapps"))) return dir;
  }
  return null;
}
async function parseSteamLibraryPaths(steamPath) {
  const libs = /* @__PURE__ */ new Set([path$1.normalize(steamPath)]);
  const vdfPath = path$1.join(steamPath, "steamapps", "libraryfolders.vdf");
  try {
    const content = await promises.readFile(vdfPath, "utf-8");
    const pathMatches = content.matchAll(/"path"\s+"([^"]+)"/gi);
    for (const match of pathMatches) {
      const parsed = path$1.normalize(match[1].replace(/\\\\/g, "\\"));
      if (parsed && await exists(parsed)) {
        libs.add(parsed);
      }
    }
    const legacyMatches = content.matchAll(/"\d+"\s+"([A-Za-z]:[^"]+)"/g);
    for (const match of legacyMatches) {
      const parsed = path$1.normalize(match[1].replace(/\\\\/g, "\\"));
      if (parsed && await exists(parsed)) {
        libs.add(parsed);
      }
    }
  } catch {
  }
  return Array.from(libs);
}
async function resolveManualWorkshopPath(selectedPath) {
  const candidates = [
    selectedPath,
    path$1.join(selectedPath, WALLPAPER_ENGINE_APP_ID),
    path$1.join(selectedPath, "content", WALLPAPER_ENGINE_APP_ID),
    path$1.join(selectedPath, "workshop", "content", WALLPAPER_ENGINE_APP_ID),
    path$1.join(selectedPath, "steamapps", "workshop", "content", WALLPAPER_ENGINE_APP_ID)
  ];
  for (const candidate of candidates) {
    if (await exists(candidate)) return path$1.normalize(candidate);
  }
  return path$1.normalize(selectedPath);
}
async function discoverWallpaperEnvironment(manualWorkshopPath) {
  if (manualWorkshopPath && await exists(manualWorkshopPath)) {
    const resolvedWorkshop = await resolveManualWorkshopPath(manualWorkshopPath);
    const steamPath2 = await findSteamPath();
    const libraryPaths2 = steamPath2 ? await parseSteamLibraryPaths(steamPath2) : [];
    const wallpaperEngineExe2 = await findWallpaperEngineExe(libraryPaths2);
    return {
      steamPath: steamPath2,
      libraryPaths: libraryPaths2,
      workshopPath: resolvedWorkshop,
      wallpaperEngineExe: wallpaperEngineExe2,
      source: "manual"
    };
  }
  const steamPath = await findSteamPath();
  if (!steamPath) {
    return {
      steamPath: null,
      libraryPaths: [],
      workshopPath: null,
      wallpaperEngineExe: null,
      source: "none"
    };
  }
  const libraryPaths = await parseSteamLibraryPaths(steamPath);
  let workshopPath = null;
  for (const lib of libraryPaths) {
    const candidate = path$1.join(lib, "steamapps", "workshop", "content", WALLPAPER_ENGINE_APP_ID);
    if (await exists(candidate)) {
      workshopPath = candidate;
      break;
    }
  }
  const wallpaperEngineExe = await findWallpaperEngineExe(libraryPaths);
  return {
    steamPath,
    libraryPaths,
    workshopPath,
    wallpaperEngineExe,
    source: workshopPath ? "auto" : "none"
  };
}
async function findWallpaperEngineExe(libraryPaths) {
  for (const lib of libraryPaths) {
    const base = path$1.join(lib, "steamapps", "common", "wallpaper_engine");
    for (const exeName of ["wallpaper64.exe", "wallpaper32.exe"]) {
      const candidate = path$1.join(base, exeName);
      if (await exists(candidate)) return candidate;
    }
  }
  return null;
}
const VIDEO_EXTENSIONS = /* @__PURE__ */ new Set([".mp4", ".webm", ".mkv", ".mov", ".avi", ".m4v"]);
const WEB_EXTENSIONS = /* @__PURE__ */ new Set([".html", ".htm"]);
const SCENE_EXTENSIONS = /* @__PURE__ */ new Set([".json", ".pkg"]);
const APP_EXTENSIONS = /* @__PURE__ */ new Set([".exe", ".bat", ".cmd", ".msi"]);
const WALLPAPER_PROTOCOL = "moyu-wallpaper";
function resolveInsideDir(baseDir, relativePath) {
  if (!relativePath || typeof relativePath !== "string") return null;
  const normalized = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
  const resolvedBase = path$1.resolve(baseDir);
  const resolvedTarget = path$1.resolve(resolvedBase, normalized);
  const rel = path$1.relative(resolvedBase, resolvedTarget);
  if (!rel || rel.startsWith("..") || path$1.isAbsolute(rel)) return null;
  return resolvedTarget;
}
function toWallpaperResourceUrl(workshopId, relativeFile) {
  const cleanRel = relativeFile.replace(/\\/g, "/").replace(/^\/+/, "").split("/").map((segment) => encodeURIComponent(segment)).join("/");
  return `${WALLPAPER_PROTOCOL}://workshop/${encodeURIComponent(workshopId)}/${cleanRel}`;
}
function classifyWallpaperType(rawType, entryFile) {
  const typeText = typeof rawType === "string" ? rawType.trim().toLowerCase() : "";
  const ext = path$1.extname(entryFile).toLowerCase();
  if (typeText === "video" || VIDEO_EXTENSIONS.has(ext)) return "video";
  if (typeText === "web" || WEB_EXTENSIONS.has(ext)) return "web";
  if (typeText === "scene" || SCENE_EXTENSIONS.has(ext)) return "scene";
  if (typeText === "application" || APP_EXTENSIONS.has(ext)) return "application";
  return "unknown";
}
function parseProperties(raw) {
  const result = {};
  const props = raw.general?.properties;
  if (!props || typeof props !== "object") return result;
  for (const [key, def] of Object.entries(props)) {
    if (!def || typeof def !== "object") continue;
    const type = typeof def.type === "string" ? def.type : "text";
    const text = typeof def.text === "string" && def.text ? def.text : key;
    const options = Array.isArray(def.options) ? def.options.filter((o) => Boolean(o) && typeof o === "object").map((o) => ({
      label: typeof o.label === "string" ? o.label : String(o.value ?? ""),
      value: o.value
    })) : void 0;
    result[key] = {
      key,
      type,
      text,
      value: def.value,
      min: typeof def.min === "number" ? def.min : void 0,
      max: typeof def.max === "number" ? def.max : void 0,
      step: typeof def.step === "number" ? def.step : void 0,
      options
    };
  }
  return result;
}
async function fileExists(target) {
  try {
    await promises.access(target);
    return true;
  } catch {
    return false;
  }
}
async function parseWallpaperDir(dirPath, workshopId) {
  const projectPath = path$1.join(dirPath, "project.json");
  if (!await fileExists(projectPath)) return null;
  let raw;
  try {
    const text = await promises.readFile(projectPath, "utf-8");
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const entryFile = typeof raw.file === "string" ? raw.file : "";
  const entryPath = entryFile ? resolveInsideDir(dirPath, entryFile) : null;
  const type = classifyWallpaperType(raw.type, entryFile);
  let supported = false;
  let unsupportedReason;
  if (type === "video" || type === "web") {
    if (entryPath && await fileExists(entryPath)) {
      supported = true;
    } else {
      unsupportedReason = "壁纸入口文件不存在或路径无效";
    }
  } else if (type === "scene") {
    supported = true;
  } else if (type === "application") {
    unsupportedReason = "出于安全限制，不支持直接运行 Application 类型壁纸";
  } else {
    unsupportedReason = "无法识别的壁纸类型";
  }
  const previewFile = typeof raw.preview === "string" ? raw.preview : "";
  const previewPath = previewFile ? resolveInsideDir(dirPath, previewFile) : null;
  const hasPreview = previewPath ? await fileExists(previewPath) : false;
  let updatedAt;
  try {
    const info = await promises.stat(projectPath);
    updatedAt = info.mtimeMs;
  } catch {
    updatedAt = void 0;
  }
  return {
    id: workshopId,
    title: typeof raw.title === "string" && raw.title.trim() ? raw.title.trim() : `壁纸 ${workshopId}`,
    description: typeof raw.description === "string" ? raw.description.trim() : "",
    type,
    supported,
    unsupportedReason,
    dirPath,
    entryFile,
    entryPath: entryPath ?? "",
    entryUrl: entryFile && supported ? toWallpaperResourceUrl(workshopId, entryFile) : "",
    previewPath: hasPreview && previewPath ? previewPath : void 0,
    previewUrl: hasPreview && previewFile ? toWallpaperResourceUrl(workshopId, previewFile) : void 0,
    contentRating: typeof raw.contentrating === "string" ? raw.contentrating : void 0,
    tags: Array.isArray(raw.tags) ? raw.tags.filter((t) => typeof t === "string") : [],
    properties: parseProperties(raw),
    updatedAt
  };
}
async function scanWorkshopDirectory(workshopPath) {
  const entries = await promises.readdir(workshopPath, { withFileTypes: true });
  const items = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const dirPath = path$1.join(workshopPath, entry.name);
    const parsed = await parseWallpaperDir(dirPath, entry.name);
    if (parsed) items.push(parsed);
  }
  items.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  return items;
}
function createDefaultState() {
  return {
    discovery: {
      steamPath: null,
      libraryPaths: [],
      workshopPath: null,
      wallpaperEngineExe: null,
      source: "none"
    },
    items: [],
    favorites: [],
    activeId: null,
    userProperties: {},
    playback: {
      muted: true,
      volume: 30,
      paused: false,
      fit: "cover",
      pauseOnMinimize: true,
      cropX: 50,
      cropY: 50,
      cropZoom: 100,
      opacity: 85,
      blur: 0
    },
    lastScannedAt: null
  };
}
class WallpaperStore {
  state = createDefaultState();
  loaded = false;
  getConfigPath() {
    return path$1.join(electron.app.getPath("userData"), "wallpaper-config.json");
  }
  async load() {
    if (this.loaded) return this.state;
    this.loaded = true;
    try {
      const raw = await promises.readFile(this.getConfigPath(), "utf-8");
      const parsed = JSON.parse(raw);
      const defaults = createDefaultState();
      this.state = {
        discovery: parsed.discovery ?? defaults.discovery,
        items: Array.isArray(parsed.items) ? parsed.items : [],
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
        activeId: typeof parsed.activeId === "string" ? parsed.activeId : null,
        userProperties: parsed.userProperties && typeof parsed.userProperties === "object" ? parsed.userProperties : {},
        playback: {
          ...defaults.playback,
          ...parsed.playback ?? {}
        },
        lastScannedAt: typeof parsed.lastScannedAt === "number" ? parsed.lastScannedAt : null
      };
    } catch {
      this.state = createDefaultState();
    }
    return this.state;
  }
  getState() {
    return this.state;
  }
  findItem(id) {
    if (!id) return void 0;
    return this.state.items.find((item) => item.id === id);
  }
  resolveItemDir(id) {
    const item = this.findItem(id);
    return item?.dirPath ?? null;
  }
  async update(mutator) {
    await this.load();
    mutator(this.state);
    await this.persist();
    return this.state;
  }
  async persist() {
    const configPath = this.getConfigPath();
    await promises.mkdir(path$1.dirname(configPath), { recursive: true });
    await promises.writeFile(configPath, JSON.stringify(this.state, null, 2), "utf-8");
  }
}
const wallpaperStore = new WallpaperStore();
class WallpaperManager {
  mainWindow = null;
  async init() {
    const state = await wallpaperStore.load();
    if (state.lastScannedAt === null) {
      return this.scan();
    }
    return state;
  }
  attachWindow(window) {
    this.mainWindow = window;
    const sendPaused = (paused) => {
      const state = wallpaperStore.getState();
      if (!state.playback.pauseOnMinimize || state.playback.paused) return;
      if (!window.isDestroyed()) {
        window.webContents.send("wallpaper:playback-command", { paused });
      }
    };
    window.on("minimize", () => sendPaused(true));
    window.on("hide", () => sendPaused(true));
    window.on("restore", () => sendPaused(false));
    window.on("show", () => sendPaused(false));
  }
  getState() {
    return wallpaperStore.getState();
  }
  async scan(customWorkshopPath) {
    const current = await wallpaperStore.load();
    const targetManualPath = customWorkshopPath ?? (current.discovery.source === "manual" ? current.discovery.workshopPath : null);
    const discovery = await discoverWallpaperEnvironment(targetManualPath);
    const items = discovery.workshopPath ? await scanWorkshopDirectory(discovery.workshopPath) : [];
    const next = await wallpaperStore.update((draft) => {
      draft.discovery = discovery;
      draft.items = items;
      draft.lastScannedAt = Date.now();
      if (draft.activeId && !items.some((item) => item.id === draft.activeId)) {
        draft.activeId = null;
      }
    });
    this.broadcastState(next);
    return next;
  }
  async selectWorkshopDir() {
    const parent = this.mainWindow && !this.mainWindow.isDestroyed() ? this.mainWindow : void 0;
    const options = {
      title: "选择 Wallpaper Engine 创意工坊目录（431960）",
      properties: ["openDirectory"]
    };
    const result = parent ? await electron.dialog.showOpenDialog(parent, options) : await electron.dialog.showOpenDialog(options);
    const selected = result.filePaths[0];
    if (result.canceled || !selected) return null;
    return this.scan(selected);
  }
  async setActive(id) {
    await wallpaperStore.load();
    if (id !== null) {
      const target = wallpaperStore.findItem(id);
      if (!target) {
        throw new Error("未找到对应的创意工坊壁纸。");
      }
      if (!target.supported) {
        throw new Error(target.unsupportedReason ?? "当前不支持该壁纸类型。");
      }
    }
    const next = await wallpaperStore.update((draft) => {
      draft.activeId = id;
      draft.playback.paused = false;
    });
    this.broadcastState(next);
    return next;
  }
  async toggleFavorite(id) {
    const next = await wallpaperStore.update((draft) => {
      const idx = draft.favorites.indexOf(id);
      if (idx >= 0) {
        draft.favorites.splice(idx, 1);
      } else {
        draft.favorites.push(id);
      }
    });
    this.broadcastState(next);
    return next;
  }
  async updatePlayback(patch) {
    const next = await wallpaperStore.update((draft) => {
      if (typeof patch.muted === "boolean") draft.playback.muted = patch.muted;
      if (typeof patch.paused === "boolean") draft.playback.paused = patch.paused;
      if (typeof patch.pauseOnMinimize === "boolean") {
        draft.playback.pauseOnMinimize = patch.pauseOnMinimize;
      }
      if (typeof patch.volume === "number" && Number.isFinite(patch.volume)) {
        draft.playback.volume = Math.max(0, Math.min(100, Math.round(patch.volume)));
      }
      if (patch.fit === "cover" || patch.fit === "contain" || patch.fit === "fill") {
        draft.playback.fit = patch.fit;
      }
      if (typeof patch.cropX === "number" && Number.isFinite(patch.cropX)) {
        draft.playback.cropX = Math.max(0, Math.min(100, Math.round(patch.cropX)));
      }
      if (typeof patch.cropY === "number" && Number.isFinite(patch.cropY)) {
        draft.playback.cropY = Math.max(0, Math.min(100, Math.round(patch.cropY)));
      }
      if (typeof patch.cropZoom === "number" && Number.isFinite(patch.cropZoom)) {
        draft.playback.cropZoom = Math.max(100, Math.min(250, Math.round(patch.cropZoom)));
      }
      if (typeof patch.opacity === "number" && Number.isFinite(patch.opacity)) {
        draft.playback.opacity = Math.max(0, Math.min(100, Math.round(patch.opacity)));
      }
      if (typeof patch.blur === "number" && Number.isFinite(patch.blur)) {
        draft.playback.blur = Math.max(0, Math.min(40, Math.round(patch.blur)));
      }
    });
    this.broadcastState(next);
    return next;
  }
  async setUserProperty(wallpaperId, key, value) {
    const next = await wallpaperStore.update((draft) => {
      if (!draft.userProperties[wallpaperId]) {
        draft.userProperties[wallpaperId] = {};
      }
      draft.userProperties[wallpaperId][key] = value;
    });
    this.broadcastState(next);
    return next;
  }
  async launchScene(id) {
    await wallpaperStore.load();
    const item = wallpaperStore.findItem(id);
    if (!item || item.type !== "scene") {
      return { ok: false, mode: "preview", error: "不是有效的 Scene 场景壁纸" };
    }
    return {
      ok: true,
      mode: "preview",
      error: "Scene 壁纸当前仅在应用内显示静态预览（不会改动或关闭你的桌面壁纸）"
    };
  }
  async stopScene() {
  }
  dispose() {
    void this.stopScene();
  }
  broadcastState(state) {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send("wallpaper:state-changed", state);
    }
  }
}
const wallpaperManager = new WallpaperManager();
function registerWallpaperIpc() {
  electron.ipcMain.handle("wallpaper:get-state", () => wallpaperManager.getState());
  electron.ipcMain.handle(
    "wallpaper:scan",
    (_, customWorkshopPath) => wallpaperManager.scan(customWorkshopPath)
  );
  electron.ipcMain.handle("wallpaper:select-workshop-dir", () => wallpaperManager.selectWorkshopDir());
  electron.ipcMain.handle("wallpaper:set-active", (_, id) => wallpaperManager.setActive(id));
  electron.ipcMain.handle(
    "wallpaper:toggle-favorite",
    (_, id) => wallpaperManager.toggleFavorite(id)
  );
  electron.ipcMain.handle(
    "wallpaper:update-playback",
    (_, patch) => wallpaperManager.updatePlayback(patch)
  );
  electron.ipcMain.handle(
    "wallpaper:set-user-property",
    (_, wallpaperId, key, value) => wallpaperManager.setUserProperty(wallpaperId, key, value)
  );
  electron.ipcMain.handle("wallpaper:launch-scene", (_, id) => wallpaperManager.launchScene(id));
  electron.ipcMain.handle("wallpaper:stop-scene", () => wallpaperManager.stopScene());
  electron.ipcMain.handle(
    "wallpaper:get-web-preload-path",
    () => path$1.join(__dirname, "../preload/wallpaperWeb.js")
  );
}
const DEFAULT_PARTITIONS = ["moyu-sites", "site-preview"];
let sqlJsPromise = null;
const require$1 = node_module.createRequire(require("url").pathToFileURL(__filename).href);
function getSqlJs() {
  if (!sqlJsPromise) {
    sqlJsPromise = initSqlJs({
      locateFile: (file) => path.join(path.dirname(require$1.resolve("sql.js")), file)
    });
  }
  return sqlJsPromise;
}
let dpapiBindings = null;
function getDpapi() {
  if (dpapiBindings) return dpapiBindings;
  if (process.platform !== "win32") {
    throw new Error("DPAPI 解密仅支持 Windows 系统");
  }
  const crypt32 = koffi__namespace.load("crypt32.dll");
  const kernel32 = koffi__namespace.load("kernel32.dll");
  koffi__namespace.struct("COOKIE_DATA_BLOB", {
    cbData: "uint32",
    pbData: "void *"
  });
  const CryptUnprotectData = crypt32.func(
    "bool __stdcall CryptUnprotectData(COOKIE_DATA_BLOB *pDataIn, void *ppszDataDescr, void *pOptionalEntropy, void *pvReserved, void *pPromptStruct, uint32 dwFlags, COOKIE_DATA_BLOB *pDataOut)"
  );
  const LocalFree = kernel32.func("void * __stdcall LocalFree(void *hMem)");
  dpapiBindings = {
    unprotect(encrypted) {
      const inBlob = { cbData: encrypted.length, pbData: encrypted };
      const outBlob = { cbData: 0, pbData: null };
      const ok = CryptUnprotectData(inBlob, null, null, null, null, 0, outBlob);
      if (!ok || !outBlob.pbData) {
        throw new Error("Windows DPAPI 解密失败");
      }
      try {
        const bytes = koffi__namespace.decode(outBlob.pbData, "uint8", outBlob.cbData);
        return Buffer.from(bytes);
      } finally {
        LocalFree(outBlob.pbData);
      }
    }
  };
  return dpapiBindings;
}
async function pathExists(target) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}
function normalizeHost(urlOrDomain) {
  const trimmed = urlOrDomain.trim();
  if (!trimmed) return "";
  try {
    const withProtocol = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`;
    return new URL(withProtocol).hostname.toLowerCase();
  } catch {
    return trimmed.replace(/^\.+/, "").split("/")[0].split(":")[0].toLowerCase();
  }
}
function domainMatches(cookieDomain, targetHost) {
  const cleanCookie = cookieDomain.trim().replace(/^\.+/, "").toLowerCase();
  const cleanTarget = targetHost.trim().replace(/^\.+/, "").toLowerCase();
  if (!cleanCookie || !cleanTarget) return false;
  return cleanCookie === cleanTarget || cleanTarget.endsWith(`.${cleanCookie}`) || cleanCookie.endsWith(`.${cleanTarget}`);
}
function mapSameSite(value) {
  if (typeof value === "number") {
    if (value === 0) return "no_restriction";
    if (value === 1) return "lax";
    if (value === 2) return "strict";
    return "unspecified";
  }
  if (typeof value === "string") {
    const lower = value.toLowerCase();
    if (lower === "no_restriction" || lower === "none") return "no_restriction";
    if (lower === "lax") return "lax";
    if (lower === "strict") return "strict";
  }
  return "unspecified";
}
function chromeTimeToUnixSeconds(chromeTime) {
  if (!Number.isFinite(chromeTime) || chromeTime <= 0) return void 0;
  const unixSeconds = Math.floor(chromeTime / 1e6 - 11644473600);
  return unixSeconds > 0 ? unixSeconds : void 0;
}
async function openSqliteCopy(dbPath) {
  const tempPath = path.join(os.tmpdir(), `moyu-cookie-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.sqlite`);
  try {
    await fs.copyFile(dbPath, tempPath);
  } catch (err) {
    const code = err?.code;
    if (code === "EBUSY" || code === "EPERM" || code === "EACCES") {
      throw new Error("浏览器 Cookie 数据库当前被占用，请先关闭对应浏览器后重试，或使用下方的文本/JSON 导入。");
    }
    throw err;
  }
  const cleanup = async () => {
    await fs.rm(tempPath, { force: true }).catch(() => void 0);
  };
  try {
    const SQL = await getSqlJs();
    const fileBuf = await fs.readFile(tempPath);
    const db = new SQL.Database(fileBuf);
    return { db, cleanup };
  } catch (err) {
    await cleanup();
    throw err;
  }
}
async function resolveChromiumCookieDb(profilePath) {
  const candidates = [
    path.join(profilePath, "Network", "Cookies"),
    path.join(profilePath, "Cookies")
  ];
  for (const candidate of candidates) {
    if (await pathExists(candidate)) return candidate;
  }
  return null;
}
async function findLocalState(profilePath, userDataDir) {
  const candidates = [
    userDataDir ? path.join(userDataDir, "Local State") : "",
    path.join(profilePath, "Local State"),
    path.join(path.dirname(profilePath), "Local State")
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (await pathExists(candidate)) return candidate;
  }
  return null;
}
async function getChromiumMasterKey(localStatePath) {
  const raw = await fs.readFile(localStatePath, "utf-8");
  const parsed = JSON.parse(raw);
  const b64 = parsed.os_crypt?.encrypted_key;
  if (!b64) return null;
  const keyBuf = Buffer.from(b64, "base64");
  if (keyBuf.subarray(0, 5).toString("utf-8") !== "DPAPI") {
    return null;
  }
  return getDpapi().unprotect(keyBuf.subarray(5));
}
function decryptChromiumCookieValue(rawValue, encryptedValue, masterKey, dbVersion) {
  if (rawValue) {
    return { value: rawValue, skippedV20: false };
  }
  if (!encryptedValue || encryptedValue.length === 0) {
    return { value: "", skippedV20: false };
  }
  const buf = Buffer.from(encryptedValue);
  const prefix = buf.subarray(0, 3).toString("utf-8");
  if (prefix === "v20") {
    return { value: "", skippedV20: true };
  }
  if ((prefix === "v10" || prefix === "v11") && masterKey) {
    const nonce = buf.subarray(3, 15);
    const ciphertext = buf.subarray(15, buf.length - 16);
    const tag = buf.subarray(buf.length - 16);
    const decipher = crypto.createDecipheriv("aes-256-gcm", masterKey, nonce);
    decipher.setAuthTag(tag);
    let decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    if (dbVersion >= 24 && decrypted.length > 32) {
      decrypted = decrypted.subarray(32);
    }
    return { value: decrypted.toString("utf-8"), skippedV20: false };
  }
  try {
    const plain = getDpapi().unprotect(buf);
    return { value: plain.toString("utf-8"), skippedV20: false };
  } catch {
    return { value: "", skippedV20: false };
  }
}
async function readChromiumCookies(profilePath, userDataDir, targetHost) {
  const dbPath = await resolveChromiumCookieDb(profilePath);
  if (!dbPath) {
    return {
      ok: false,
      cookies: [],
      skippedEncryptedCount: 0,
      profilePath,
      error: `未在目录中找到 Cookies 数据库：${profilePath}`
    };
  }
  const localStatePath = await findLocalState(profilePath, userDataDir);
  let masterKey = null;
  if (localStatePath) {
    try {
      masterKey = await getChromiumMasterKey(localStatePath);
    } catch {
      masterKey = null;
    }
  }
  const { db, cleanup } = await openSqliteCopy(dbPath);
  try {
    let dbVersion = 0;
    try {
      const metaRes = db.exec(`SELECT value FROM meta WHERE key = 'version'`);
      const verStr = metaRes[0]?.values?.[0]?.[0];
      if (verStr !== void 0 && verStr !== null) {
        dbVersion = Number(verStr) || 0;
      }
    } catch {
      dbVersion = 0;
    }
    const res = db.exec(
      `SELECT host_key, name, value, encrypted_value, path, expires_utc, is_secure, is_httponly, samesite FROM cookies`
    );
    const rows = res[0]?.values ?? [];
    const cookies = [];
    let skippedEncryptedCount = 0;
    for (const row of rows) {
      const hostKey = String(row[0] ?? "");
      if (!domainMatches(hostKey, targetHost)) continue;
      const name = String(row[1] ?? "");
      const rawValue = String(row[2] ?? "");
      const encryptedValue = row[3] instanceof Uint8Array ? row[3] : null;
      const cookiePath = String(row[4] ?? "/") || "/";
      const expiresUtc = Number(row[5] ?? 0);
      const isSecure = Boolean(row[6]);
      const isHttpOnly = Boolean(row[7]);
      const sameSite = mapSameSite(row[8]);
      const { value, skippedV20 } = decryptChromiumCookieValue(rawValue, encryptedValue, masterKey, dbVersion);
      if (skippedV20) {
        skippedEncryptedCount++;
        continue;
      }
      if (!name) continue;
      cookies.push({
        name,
        value,
        domain: hostKey,
        path: cookiePath,
        expires: chromeTimeToUnixSeconds(expiresUtc),
        httpOnly: isHttpOnly,
        secure: isSecure,
        sameSite
      });
    }
    let warning;
    if (skippedEncryptedCount > 0) {
      warning = `检测到 ${skippedEncryptedCount} 条 Cookie 使用了新版浏览器的 App-Bound Encryption (v20) 加密，Windows 上第三方应用无法直接解密。建议在浏览器中通过扩展导出 JSON/Netscape 格式后在此导入。`;
    }
    return {
      ok: true,
      cookies,
      skippedEncryptedCount,
      profilePath,
      warning
    };
  } finally {
    db.close();
    await cleanup();
  }
}
async function readFirefoxCookies(profilePath, targetHost) {
  const dbPath = path.join(profilePath, "cookies.sqlite");
  if (!await pathExists(dbPath)) {
    return {
      ok: false,
      cookies: [],
      skippedEncryptedCount: 0,
      profilePath,
      error: `未在目录中找到 Firefox cookies.sqlite：${profilePath}`
    };
  }
  const { db, cleanup } = await openSqliteCopy(dbPath);
  try {
    const res = db.exec(
      `SELECT host, name, value, path, expiry, isSecure, isHttpOnly, sameSite FROM moz_cookies`
    );
    const rows = res[0]?.values ?? [];
    const cookies = [];
    for (const row of rows) {
      const host = String(row[0] ?? "");
      if (!domainMatches(host, targetHost)) continue;
      const name = String(row[1] ?? "");
      const value = String(row[2] ?? "");
      const cookiePath = String(row[3] ?? "/") || "/";
      const expiry = Number(row[4] ?? 0);
      const isSecure = Boolean(row[5]);
      const isHttpOnly = Boolean(row[6]);
      const sameSite = mapSameSite(row[7]);
      if (!name) continue;
      cookies.push({
        name,
        value,
        domain: host,
        path: cookiePath,
        expires: expiry > 0 ? expiry : void 0,
        httpOnly: isHttpOnly,
        secure: isSecure,
        sameSite
      });
    }
    return {
      ok: true,
      cookies,
      skippedEncryptedCount: 0,
      profilePath
    };
  } finally {
    db.close();
    await cleanup();
  }
}
async function detectChromiumProfiles(browser, browserName, userDataDir) {
  if (!await pathExists(userDataDir)) return [];
  const results = [];
  let entries = [];
  try {
    entries = await fs.readdir(userDataDir);
  } catch {
    return [];
  }
  for (const entry of entries) {
    if (entry !== "Default" && !entry.startsWith("Profile ")) continue;
    const profilePath = path.join(userDataDir, entry);
    const dbPath = await resolveChromiumCookieDb(profilePath);
    if (!dbPath) continue;
    results.push({
      browser,
      browserName,
      profileName: entry,
      profilePath,
      userDataDir
    });
  }
  return results;
}
async function detectFirefoxProfiles() {
  const appData = process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming");
  const profilesDir = path.join(appData, "Mozilla", "Firefox", "Profiles");
  if (!await pathExists(profilesDir)) return [];
  const results = [];
  let entries = [];
  try {
    entries = await fs.readdir(profilesDir);
  } catch {
    return [];
  }
  for (const entry of entries) {
    const profilePath = path.join(profilesDir, entry);
    if (await pathExists(path.join(profilePath, "cookies.sqlite"))) {
      results.push({
        browser: "firefox",
        browserName: "Firefox",
        profileName: entry,
        profilePath,
        userDataDir: profilesDir
      });
    }
  }
  return results;
}
function buildCookieUrl(cookie, fallbackUrl) {
  const parsedFallback = (() => {
    try {
      return new URL(fallbackUrl);
    } catch {
      return new URL("https://example.com");
    }
  })();
  const cleanDomain = (cookie.domain || parsedFallback.hostname).replace(/^\.+/, "");
  const protocol = cookie.secure || cookie.name.startsWith("__Host-") || cookie.name.startsWith("__Secure-") ? "https:" : parsedFallback.protocol;
  const cookiePath = cookie.path?.startsWith("/") ? cookie.path : "/";
  return `${protocol}//${cleanDomain}${cookiePath}`;
}
function fromElectronCookie(c) {
  return {
    name: c.name,
    value: c.value,
    domain: c.domain ?? "",
    path: c.path ?? "/",
    expires: c.expirationDate,
    httpOnly: Boolean(c.httpOnly),
    secure: Boolean(c.secure),
    sameSite: c.sameSite
  };
}
class CookieSyncService {
  async detectBrowsers() {
    if (process.platform !== "win32") return [];
    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
    const [chrome, edge, brave, firefox] = await Promise.all([
      detectChromiumProfiles("chrome", "Google Chrome", path.join(localAppData, "Google", "Chrome", "User Data")),
      detectChromiumProfiles("edge", "Microsoft Edge", path.join(localAppData, "Microsoft", "Edge", "User Data")),
      detectChromiumProfiles("brave", "Brave", path.join(localAppData, "BraveSoftware", "Brave-Browser", "User Data")),
      detectFirefoxProfiles()
    ]);
    return [...edge, ...chrome, ...brave, ...firefox];
  }
  async selectProfileDir(window) {
    const options = {
      title: "选择浏览器配置目录 (Profile / User Data)",
      properties: ["openDirectory"]
    };
    const result = window ? await electron.dialog.showOpenDialog(window, options) : await electron.dialog.showOpenDialog(options);
    if (result.canceled || !result.filePaths[0]) return null;
    return result.filePaths[0];
  }
  async readBrowserCookies(request) {
    const targetHost = normalizeHost(request.urlOrDomain);
    if (!targetHost) {
      return { ok: false, cookies: [], skippedEncryptedCount: 0, error: "请输入有效的网站域名或 URL" };
    }
    const profilePath = request.profilePath?.trim();
    if (!profilePath) {
      return { ok: false, cookies: [], skippedEncryptedCount: 0, error: "请先选择或指定浏览器配置目录" };
    }
    if (request.browser === "firefox" || await pathExists(path.join(profilePath, "cookies.sqlite"))) {
      return readFirefoxCookies(profilePath, targetHost);
    }
    let resolvedProfile = profilePath;
    if (!await resolveChromiumCookieDb(resolvedProfile) && await pathExists(path.join(profilePath, "Default"))) {
      resolvedProfile = path.join(profilePath, "Default");
    }
    return readChromiumCookies(resolvedProfile, request.userDataDir, targetHost);
  }
  parseCookieText(text, urlOrDomain) {
    const trimmed = text.trim();
    const targetHost = normalizeHost(urlOrDomain);
    if (!trimmed) {
      return { ok: false, cookies: [], skippedEncryptedCount: 0, error: "请粘贴 Cookie 内容" };
    }
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed);
        const arr = Array.isArray(parsed) ? parsed : [parsed];
        const cookies = [];
        for (const item of arr) {
          if (!item || typeof item !== "object") continue;
          const record = item;
          const name = String(record.name ?? "").trim();
          const value = String(record.value ?? "");
          const domain = String(record.domain ?? targetHost).trim();
          if (!name) continue;
          if (targetHost && domain && !domainMatches(domain, targetHost)) continue;
          const expRaw = Number(record.expirationDate ?? record.expires ?? 0);
          cookies.push({
            name,
            value,
            domain: domain || targetHost,
            path: String(record.path ?? "/") || "/",
            expires: Number.isFinite(expRaw) && expRaw > 0 ? Math.floor(expRaw) : void 0,
            httpOnly: Boolean(record.httpOnly),
            secure: Boolean(record.secure),
            sameSite: mapSameSite(record.sameSite)
          });
        }
        return { ok: true, cookies, skippedEncryptedCount: 0 };
      } catch {
        return { ok: false, cookies: [], skippedEncryptedCount: 0, error: "JSON 格式解析失败，请检查内容是否完整" };
      }
    }
    const lines = trimmed.split(/\r?\n/).filter((line) => line.trim() && !line.trim().startsWith("#"));
    if (lines.some((line) => line.split("	").length >= 7)) {
      const cookies = [];
      for (const line of lines) {
        const cols = line.split("	");
        if (cols.length < 7) continue;
        const [domain, , cookiePath, secureStr, expStr, name, ...rest] = cols;
        const value = rest.join("	");
        if (!name) continue;
        if (targetHost && domain && !domainMatches(domain, targetHost)) continue;
        const exp = Number(expStr);
        cookies.push({
          name: name.trim(),
          value,
          domain: domain.trim(),
          path: cookiePath.trim() || "/",
          expires: Number.isFinite(exp) && exp > 0 ? Math.floor(exp) : void 0,
          httpOnly: false,
          secure: secureStr.trim().toUpperCase() === "TRUE",
          sameSite: "unspecified"
        });
      }
      return { ok: true, cookies, skippedEncryptedCount: 0 };
    }
    if (!targetHost) {
      return { ok: false, cookies: [], skippedEncryptedCount: 0, error: "使用请求头格式导入时，请先填写目标网站域名或 URL" };
    }
    const headerCookies = [];
    for (const pair of trimmed.replace(/^cookie:\s*/i, "").split(";")) {
      const eqIdx = pair.indexOf("=");
      if (eqIdx <= 0) continue;
      const name = pair.slice(0, eqIdx).trim();
      const value = pair.slice(eqIdx + 1).trim();
      if (!name) continue;
      headerCookies.push({
        name,
        value,
        domain: targetHost,
        path: "/",
        httpOnly: false,
        secure: true,
        sameSite: "unspecified"
      });
    }
    if (!headerCookies.length) {
      return { ok: false, cookies: [], skippedEncryptedCount: 0, error: "未能识别 Cookie 格式，请提供 JSON、cookies.txt 或 k=v; 格式" };
    }
    return { ok: true, cookies: headerCookies, skippedEncryptedCount: 0 };
  }
  async injectCookies(request) {
    const partitions = request.partitions?.length ? request.partitions : DEFAULT_PARTITIONS;
    const errors = [];
    let injectedCount = 0;
    let failedCount = 0;
    if (request.clearExisting) {
      await this.clearSiteCookies(request.url, partitions);
    }
    for (const partition of partitions) {
      const ses = electron.session.fromPartition(partition);
      for (const cookie of request.cookies) {
        try {
          const url = buildCookieUrl(cookie, request.url);
          const isHostPrefix = cookie.name.startsWith("__Host-");
          const isSecurePrefix = cookie.name.startsWith("__Secure-");
          const secure = isHostPrefix || isSecurePrefix || cookie.sameSite === "no_restriction" ? true : Boolean(cookie.secure);
          const details = {
            url,
            name: cookie.name,
            value: cookie.value,
            path: isHostPrefix ? "/" : cookie.path || "/",
            secure,
            httpOnly: Boolean(cookie.httpOnly),
            sameSite: cookie.sameSite ?? "unspecified"
          };
          if (!isHostPrefix && cookie.domain) {
            details.domain = cookie.domain;
          }
          if (cookie.expires && cookie.expires > Math.floor(Date.now() / 1e3)) {
            details.expirationDate = cookie.expires;
          }
          await ses.cookies.set(details);
          injectedCount++;
        } catch (err) {
          failedCount++;
          errors.push(`[${partition}] ${cookie.name}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
      await ses.cookies.flushStore().catch(() => void 0);
    }
    return {
      ok: failedCount === 0,
      injectedCount,
      failedCount,
      errors: errors.slice(0, 10)
    };
  }
  async listInjectedCookies(url, partition = "moyu-sites") {
    const host = normalizeHost(url);
    if (!host) return [];
    const ses = electron.session.fromPartition(partition);
    const all = await ses.cookies.get({});
    return all.filter((c) => domainMatches(c.domain ?? "", host)).map(fromElectronCookie);
  }
  async clearSiteCookies(url, partitions = DEFAULT_PARTITIONS) {
    const host = normalizeHost(url);
    if (!host) return;
    for (const partition of partitions) {
      const ses = electron.session.fromPartition(partition);
      const all = await ses.cookies.get({});
      for (const c of all) {
        if (!domainMatches(c.domain ?? "", host)) continue;
        const cookieUrl = buildCookieUrl(fromElectronCookie(c), url);
        await ses.cookies.remove(cookieUrl, c.name).catch(() => void 0);
      }
      await ses.cookies.flushStore().catch(() => void 0);
    }
  }
}
const cookieSyncService = new CookieSyncService();
function registerCookieSyncIpc() {
  electron.ipcMain.handle("cookie-sync:detect-browsers", async (event) => {
    if (!isTrustedSender(event)) return [];
    return cookieSyncService.detectBrowsers();
  });
  electron.ipcMain.handle("cookie-sync:select-profile-dir", async (event) => {
    if (!isTrustedSender(event)) return null;
    const win = electron.BrowserWindow.fromWebContents(event.sender) ?? void 0;
    return cookieSyncService.selectProfileDir(win);
  });
  electron.ipcMain.handle("cookie-sync:read-browser-cookies", async (event, request) => {
    if (!isTrustedSender(event)) {
      return { ok: false, cookies: [], skippedEncryptedCount: 0, error: "未授权的调用来源" };
    }
    return cookieSyncService.readBrowserCookies(request);
  });
  electron.ipcMain.handle("cookie-sync:parse-cookie-text", async (event, text, urlOrDomain) => {
    if (!isTrustedSender(event)) {
      return { ok: false, cookies: [], skippedEncryptedCount: 0, error: "未授权的调用来源" };
    }
    return cookieSyncService.parseCookieText(text, urlOrDomain);
  });
  electron.ipcMain.handle("cookie-sync:inject-cookies", async (event, request) => {
    if (!isTrustedSender(event)) {
      return { ok: false, injectedCount: 0, failedCount: 0, errors: ["未授权的调用来源"] };
    }
    return cookieSyncService.injectCookies(request);
  });
  electron.ipcMain.handle("cookie-sync:list-injected-cookies", async (event, url, partition) => {
    if (!isTrustedSender(event)) return [];
    return cookieSyncService.listInjectedCookies(url, partition);
  });
  electron.ipcMain.handle("cookie-sync:clear-site-cookies", async (event, url) => {
    if (!isTrustedSender(event)) return;
    await cookieSyncService.clearSiteCookies(url);
  });
}
function createIdleUpdateState(currentVersion = "") {
  return {
    phase: "idle",
    currentVersion,
    latestVersion: null,
    releaseNotes: null,
    releaseDate: null,
    progress: 0,
    bytesPerSecond: 0,
    transferred: 0,
    total: 0,
    message: null,
    checkedAt: null,
    auto: false
  };
}
const AUTO_CHECK_DELAY = 8e3;
const AUTO_CHECK_INTERVAL = 4 * 60 * 60 * 1e3;
const PROGRESS_EMIT_INTERVAL = 250;
const NOTES_LIMIT = 1200;
function normalizeNotes(value) {
  if (!value) return null;
  const text = typeof value === "string" ? value : value.map((item) => `${item.version}${item.note ? ` ${item.note}` : ""}`).join("\n");
  const plain = text.replace(/<[^>]+>/g, " ").replace(/\r/g, "").replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  return plain ? plain.slice(0, NOTES_LIMIT) : null;
}
function describeError(error) {
  const raw = error instanceof Error ? error.message : String(error);
  if (/net::|ENOTFOUND|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EAI_AGAIN/i.test(raw)) {
    return "网络不可用，或更新服务器无法访问";
  }
  if (/app-update\.yml/i.test(raw)) return "未配置更新源（缺少 app-update.yml）";
  if (/sha512|checksum|checksum mismatch/i.test(raw)) return "安装包完整性校验失败，已丢弃本次下载";
  if (/code signature|签名/i.test(raw)) return "安装包签名校验未通过";
  if (/404|Cannot find/i.test(raw)) return "更新服务器上没有找到版本清单";
  if (/ENOSPC/i.test(raw)) return "磁盘空间不足，无法完成下载";
  return raw.split("\n")[0].slice(0, 200) || "更新失败";
}
class UpdateService {
  state = createIdleUpdateState();
  listeners = /* @__PURE__ */ new Set();
  started = false;
  checkTimer;
  bootTimer;
  lastProgressAt = 0;
  subscribe(listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  getState() {
    return this.state;
  }
  /** 应用就绪后调用一次；未配置更新源时停留在 disabled，不影响主流程 */
  init() {
    if (this.started) return;
    this.started = true;
    this.state = { ...this.state, currentVersion: electron.app.getVersion() };
    const feedUrl = process.env.DEVBOX_UPDATE_URL?.trim().replace(/\/+$/, "") || null;
    if (!feedUrl && !this.hasBakedConfig()) {
      this.patch({
        phase: "disabled",
        message: electron.app.isPackaged ? "未配置更新源，无法检查更新" : "开发模式下不检查更新，打包后生效"
      });
      return;
    }
    electronUpdater.autoUpdater.autoDownload = true;
    electronUpdater.autoUpdater.autoInstallOnAppQuit = false;
    electronUpdater.autoUpdater.allowPrerelease = false;
    electronUpdater.autoUpdater.disableWebInstaller = true;
    electronUpdater.autoUpdater.logger = {
      info: (message) => console.log("[update]", message),
      warn: (message) => console.warn("[update]", message),
      error: (message) => console.error("[update]", message),
      debug: (message) => console.debug("[update]", message)
    };
    if (feedUrl) electronUpdater.autoUpdater.setFeedURL({ provider: "generic", url: feedUrl });
    if (!electron.app.isPackaged) electronUpdater.autoUpdater.forceDevUpdateConfig = true;
    this.bindEvents();
    this.bootTimer = setTimeout(() => void this.check({ auto: true }), AUTO_CHECK_DELAY);
    this.bootTimer.unref();
    this.checkTimer = setInterval(() => void this.check({ auto: true }), AUTO_CHECK_INTERVAL);
    this.checkTimer.unref();
  }
  async check(options = {}) {
    if (this.state.phase === "disabled") return this.state;
    if (["checking", "downloading", "downloaded", "installing"].includes(this.state.phase)) {
      return this.state;
    }
    try {
      this.patch({
        phase: "checking",
        message: null,
        progress: 0,
        transferred: 0,
        total: 0,
        auto: Boolean(options.auto)
      });
      const result = await electronUpdater.autoUpdater.checkForUpdates();
      if (!result) this.patch({ phase: "idle", message: "没有获取到更新信息" });
    } catch (error) {
      this.patch({ phase: "error", message: describeError(error) });
    }
    return this.state;
  }
  /** 仅在关闭了 autoDownload 时才需要手动调用，目前保留给「重新下载」入口 */
  async download() {
    if (this.state.phase !== "available" && this.state.phase !== "error") return this.state;
    try {
      this.patch({ phase: "downloading", progress: 0, message: null });
      await electronUpdater.autoUpdater.downloadUpdate();
    } catch (error) {
      this.patch({ phase: "error", message: describeError(error) });
    }
    return this.state;
  }
  /** 用户确认后退出并安装；返回 ok 后进程会自行结束 */
  install() {
    if (this.state.phase !== "downloaded") {
      return { ok: false, error: "更新尚未下载完成，请稍后再试" };
    }
    lifecycle.markQuitting();
    this.patch({ phase: "installing", message: "正在退出并安装更新" });
    try {
      electronUpdater.autoUpdater.quitAndInstall(true, true);
      return { ok: true };
    } catch (error) {
      const message = describeError(error);
      this.patch({ phase: "downloaded", message: `安装启动失败：${message}` });
      return { ok: false, error: message };
    }
  }
  dispose() {
    if (this.bootTimer) clearTimeout(this.bootTimer);
    if (this.checkTimer) clearInterval(this.checkTimer);
    this.bootTimer = void 0;
    this.checkTimer = void 0;
    this.listeners.clear();
  }
  bindEvents() {
    electronUpdater.autoUpdater.on("checking-for-update", () => {
      this.patch({ phase: "checking", message: null });
    });
    electronUpdater.autoUpdater.on("update-available", (info) => {
      this.patch({
        phase: "available",
        latestVersion: info.version ?? null,
        releaseNotes: normalizeNotes(info.releaseNotes),
        releaseDate: info.releaseDate ?? null,
        checkedAt: Date.now(),
        message: null
      });
    });
    electronUpdater.autoUpdater.on("update-not-available", () => {
      this.patch({
        phase: "up-to-date",
        latestVersion: this.state.currentVersion,
        checkedAt: Date.now(),
        progress: 0,
        transferred: 0,
        total: 0,
        message: null
      });
    });
    electronUpdater.autoUpdater.on("download-progress", (progress) => {
      this.onProgress(progress);
    });
    electronUpdater.autoUpdater.on("update-downloaded", (info) => {
      this.patch({
        phase: "downloaded",
        progress: 100,
        latestVersion: info.version ?? this.state.latestVersion,
        releaseNotes: normalizeNotes(info.releaseNotes) ?? this.state.releaseNotes,
        message: null
      });
    });
    electronUpdater.autoUpdater.on("error", (error) => {
      this.patch({ phase: "error", message: describeError(error) });
    });
  }
  onProgress(progress) {
    const now = Date.now();
    const finished = progress.percent >= 100;
    if (!finished && now - this.lastProgressAt < PROGRESS_EMIT_INTERVAL) return;
    this.lastProgressAt = now;
    this.patch({
      phase: "downloading",
      progress: Math.min(100, Math.max(0, Math.round(progress.percent))),
      bytesPerSecond: progress.bytesPerSecond,
      transferred: progress.transferred,
      total: progress.total
    });
  }
  hasBakedConfig() {
    const candidates = [
      path.join(process.resourcesPath ?? "", "app-update.yml"),
      path.join(electron.app.getAppPath(), "app-update.yml")
    ];
    return candidates.some((path2) => Boolean(path2) && node_fs.existsSync(path2));
  }
  patch(partial) {
    this.state = { ...this.state, ...partial };
    for (const listener of this.listeners) {
      try {
        listener(this.state);
      } catch {
      }
    }
    const window = windowService.getMainWindow();
    if (window && !window.isDestroyed()) window.webContents.send("update:state", this.state);
  }
}
const updateService = new UpdateService();
function registerUpdateIpc() {
  electron.ipcMain.handle("update:get-state", () => updateService.getState());
  electron.ipcMain.handle("update:check", async (event) => {
    if (!isTrustedSender(event)) return updateService.getState();
    return updateService.check();
  });
  electron.ipcMain.handle("update:download", async (event) => {
    if (!isTrustedSender(event)) return updateService.getState();
    return updateService.download();
  });
  electron.ipcMain.handle("update:install", (event) => {
    if (!isTrustedSender(event)) return { ok: false, error: "来源不可信" };
    return updateService.install();
  });
}
const AI_MODEL_EXTENSIONS = /* @__PURE__ */ new Set([
  ".safetensors",
  ".ckpt",
  ".gguf",
  ".onnx",
  ".pt",
  ".pth",
  ".bin",
  ".h5",
  ".mlmodel"
]);
const TEMP_DOWNLOAD_EXTENSIONS = /* @__PURE__ */ new Set([".tmp", ".part", ".partial", ".crdownload"]);
function uniqueResolvedPaths(rawPaths) {
  const seen = /* @__PURE__ */ new Set();
  const result = [];
  for (const raw of rawPaths) {
    if (!raw) continue;
    const resolved = path.resolve(raw);
    const key = process.platform === "win32" ? resolved.toLowerCase() : resolved;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(resolved);
  }
  return result;
}
function getProtectedRoots() {
  const home = os.homedir();
  const localAppData = process.env.LOCALAPPDATA;
  const appData = process.env.APPDATA;
  const winDir = process.env.WINDIR || "C:\\Windows";
  const roots = [
    "/",
    "C:\\",
    "D:\\",
    "E:\\",
    home,
    localAppData,
    appData,
    winDir,
    path.join(home, "Desktop"),
    path.join(home, "Documents"),
    path.join(home, "Downloads")
  ];
  return new Set(
    uniqueResolvedPaths(roots).map((p) => process.platform === "win32" ? p.toLowerCase() : p)
  );
}
function isProtectedPath(targetPath) {
  const resolved = path.resolve(targetPath);
  const key = process.platform === "win32" ? resolved.toLowerCase() : resolved;
  if (path.dirname(resolved) === resolved) return true;
  return getProtectedRoots().has(key);
}
function buildBuiltinRules() {
  const home = os.homedir();
  const tmpDir = os.tmpdir();
  const localAppData = process.env.LOCALAPPDATA || path.join(home, "AppData", "Local");
  const appData = process.env.APPDATA || path.join(home, "AppData", "Roaming");
  const winDir = process.env.WINDIR || "C:\\Windows";
  return [
    // ==================== AI 时代专项垃圾 ====================
    {
      id: "hf-locks-temp",
      name: "HuggingFace 下载锁与临时碎片",
      category: "ai-models",
      safety: "safe",
      description: "HuggingFace 拉取模型时残留的 .locks 锁文件与未完成下载碎片，可放心清理。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([path.join(home, ".cache", "huggingface", "hub", ".locks")])
    },
    {
      id: "ollama-partial",
      name: "Ollama 未完成模型下载碎片",
      category: "ai-models",
      safety: "safe",
      description: "Ollama 拉取模型中断后留下的 .partial 临时分片文件，清理不影响已安装模型。",
      cleanTarget: "remove",
      resolvePaths: () => uniqueResolvedPaths([path.join(home, ".ollama", "models", "blobs")]),
      fileFilter: (name) => name.includes("partial") || name.endsWith(".tmp")
    },
    {
      id: "lmstudio-cache",
      name: "LM Studio 缓存与日志",
      category: "ai-models",
      safety: "safe",
      description: "LM Studio 运行产生的本地缓存与历史日志文件，不影响已下载模型权重。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(home, ".cache", "lm-studio"),
        path.join(home, ".lmstudio", "logs")
      ])
    },
    {
      id: "pip-uv-cache",
      name: "Python pip / uv 依赖包缓存",
      category: "ai-models",
      safety: "safe",
      description: "部署 AI 项目时 pip/uv 缓存的 PyTorch、CUDA 等超大 .whl 安装包，清理后可按需重下。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(home, ".cache", "pip"),
        path.join(localAppData, "pip", "Cache"),
        path.join(localAppData, "uv", "cache")
      ])
    },
    {
      id: "hf-hub-cache",
      name: "HuggingFace 本地模型仓库",
      category: "ai-models",
      safety: "caution",
      description: "存放 Transformers / Diffusers 等下载的模型权重，体积通常很大，删除后需重新下载。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(home, ".cache", "huggingface", "hub"),
        path.join(home, ".cache", "huggingface", "xet"),
        path.join(localAppData, "huggingface")
      ])
    },
    {
      id: "torch-ai-hub-cache",
      name: "PyTorch / Whisper / ModelScope 缓存",
      category: "ai-models",
      safety: "caution",
      description: "PyTorch、Whisper、CLIP、Ultralytics、ModelScope 等框架下载的预训练模型缓存。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(home, ".cache", "torch"),
        path.join(home, ".cache", "whisper"),
        path.join(home, ".cache", "clip"),
        path.join(home, ".cache", "ultralytics"),
        path.join(home, ".cache", "modelscope"),
        path.join(localAppData, "torch")
      ])
    },
    {
      id: "ollama-models",
      name: "Ollama 本地大模型权重库",
      category: "ai-models",
      safety: "caution",
      description: "Ollama 已拉取的全部本地模型数据，仅在确认不再使用本地模型时清理。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([path.join(home, ".ollama", "models")])
    },
    {
      id: "conda-pkgs-cache",
      name: "Conda 软件包解压缓存",
      category: "ai-models",
      safety: "caution",
      description: "Anaconda / Miniconda 环境构建留下的 pkgs 压缩包与硬链接缓存。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(home, ".conda", "pkgs"),
        path.join(localAppData, "conda", "conda", "pkgs")
      ])
    },
    // ==================== AI 编程助手与 IDE 缓存 ====================
    {
      id: "cursor-cache",
      name: "Cursor 编辑器缓存与日志",
      category: "ai-coding",
      safety: "safe",
      description: "Cursor 产生的网页缓存、Code Cache、GPU 缓存与运行日志，不影响配置与对话记录。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(appData, "Cursor", "Cache"),
        path.join(appData, "Cursor", "CachedData"),
        path.join(appData, "Cursor", "Code Cache"),
        path.join(appData, "Cursor", "GPUCache"),
        path.join(appData, "Cursor", "logs"),
        path.join(appData, "Cursor", "Crashpad")
      ])
    },
    {
      id: "windsurf-cache",
      name: "Windsurf 编辑器缓存与日志",
      category: "ai-coding",
      safety: "safe",
      description: "Windsurf 产生的渲染缓存、GPU 缓存与日志文件。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(appData, "Windsurf", "Cache"),
        path.join(appData, "Windsurf", "CachedData"),
        path.join(appData, "Windsurf", "Code Cache"),
        path.join(appData, "Windsurf", "GPUCache"),
        path.join(appData, "Windsurf", "logs")
      ])
    },
    {
      id: "trae-cache",
      name: "Trae 编辑器缓存与日志",
      category: "ai-coding",
      safety: "safe",
      description: "Trae 产生的缓存、CachedData 与运行日志。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(appData, "Trae", "Cache"),
        path.join(appData, "Trae", "CachedData"),
        path.join(appData, "Trae", "Code Cache"),
        path.join(appData, "Trae", "logs")
      ])
    },
    {
      id: "vscode-cache",
      name: "VS Code / Copilot 缓存与日志",
      category: "ai-coding",
      safety: "safe",
      description: "VS Code 及其 AI 插件产生的缓存、日志与崩溃转储，不影响扩展与设置。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(appData, "Code", "Cache"),
        path.join(appData, "Code", "CachedData"),
        path.join(appData, "Code", "Code Cache"),
        path.join(appData, "Code", "GPUCache"),
        path.join(appData, "Code", "logs"),
        path.join(appData, "Code", "Crashpad")
      ])
    },
    {
      id: "claude-cache",
      name: "Claude 客户端与调试日志",
      category: "ai-coding",
      safety: "safe",
      description: "Claude Desktop 缓存及 Claude Code 的 debug 调试日志。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(appData, "Claude", "Cache"),
        path.join(appData, "Claude", "Code Cache"),
        path.join(appData, "Claude", "GPUCache"),
        path.join(appData, "Claude", "logs"),
        path.join(home, ".claude", "debug")
      ])
    },
    // ==================== AI 绘图与 GPU 编译缓存 ====================
    {
      id: "nvidia-gpu-cache",
      name: "NVIDIA / Direct3D 着色器与 CUDA 缓存",
      category: "ai-media",
      safety: "safe",
      description: "显卡驱动与 AI 推理编译产生的着色器/ComputeCache 缓存，清理后按需自动重建。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(localAppData, "NVIDIA", "DXCache"),
        path.join(localAppData, "NVIDIA", "GLCache"),
        path.join(appData, "NVIDIA", "ComputeCache"),
        path.join(localAppData, "D3DSCache")
      ])
    },
    {
      id: "triton-cache",
      name: "Triton / Inductor 内核编译缓存",
      category: "ai-media",
      safety: "safe",
      description: "PyTorch 2.x / Triton 编译算子时生成的本地内核缓存。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(home, ".triton", "cache"),
        path.join(home, ".cache", "triton")
      ])
    },
    // ==================== 系统临时文件 ====================
    {
      id: "user-temp",
      name: "用户临时文件夹 (Temp)",
      category: "system-temp",
      safety: "safe",
      description: "各类安装程序、压缩软件与脚本留下的临时文件（占用中的文件会自动跳过）。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([tmpDir, path.join(localAppData, "Temp")])
    },
    {
      id: "windows-temp",
      name: "Windows 系统临时文件",
      category: "system-temp",
      safety: "safe",
      description: "Windows 系统运行过程中产生的临时目录内容。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([path.join(winDir, "Temp")])
    },
    {
      id: "crash-dumps",
      name: "系统崩溃转储与错误报告",
      category: "system-temp",
      safety: "safe",
      description: "程序崩溃生成的 .dmp 转储文件与 Windows WER 错误报告归档。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(localAppData, "CrashDumps"),
        path.join(localAppData, "Microsoft", "Windows", "WER", "ReportArchive"),
        path.join(localAppData, "Microsoft", "Windows", "WER", "ReportQueue")
      ])
    },
    // ==================== 浏览器与应用缓存 ====================
    {
      id: "edge-cache",
      name: "Microsoft Edge 浏览器缓存",
      category: "browser-app",
      safety: "safe",
      description: "Edge 网页图片、脚本与 GPU 缓存，不会删除书签、密码或登录状态。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(localAppData, "Microsoft", "Edge", "User Data", "Default", "Cache"),
        path.join(localAppData, "Microsoft", "Edge", "User Data", "Default", "Code Cache"),
        path.join(localAppData, "Microsoft", "Edge", "User Data", "Default", "GPUCache")
      ])
    },
    {
      id: "chrome-cache",
      name: "Google Chrome 浏览器缓存",
      category: "browser-app",
      safety: "safe",
      description: "Chrome 网页缓存与 Code Cache，不会删除书签、密码或 Cookie。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(localAppData, "Google", "Chrome", "User Data", "Default", "Cache"),
        path.join(localAppData, "Google", "Chrome", "User Data", "Default", "Code Cache"),
        path.join(localAppData, "Google", "Chrome", "User Data", "Default", "GPUCache")
      ])
    },
    {
      id: "desktop-apps-cache",
      name: "常见桌面应用缓存 (Discord / Notion / Figma 等)",
      category: "browser-app",
      safety: "safe",
      description: "Electron 桌面客户端的网页静态缓存与日志。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(appData, "discord", "Cache"),
        path.join(appData, "discord", "Code Cache"),
        path.join(appData, "discord", "GPUCache"),
        path.join(appData, "Notion", "Cache"),
        path.join(appData, "Notion", "Code Cache"),
        path.join(appData, "Figma", "Cache"),
        path.join(appData, "Figma", "Code Cache")
      ])
    },
    // ==================== 开发工具包缓存 ====================
    {
      id: "js-pkg-cache",
      name: "npm / Yarn / Bun 包缓存",
      category: "dev-cache",
      safety: "safe",
      description: "前端包管理器下载的压缩包缓存，清理后不影响现有项目运行。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([
        path.join(localAppData, "npm-cache"),
        path.join(home, ".npm", "_cacache"),
        path.join(localAppData, "Yarn", "Cache"),
        path.join(home, ".bun", "install", "cache")
      ])
    },
    {
      id: "nuget-cache",
      name: "NuGet HTTP 缓存",
      category: "dev-cache",
      safety: "safe",
      description: ".NET NuGet 包请求缓存。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([path.join(localAppData, "NuGet", "v3-cache")])
    },
    {
      id: "pnpm-store",
      name: "pnpm 全局存储 (Store)",
      category: "dev-cache",
      safety: "caution",
      description: "pnpm 全局内容寻址仓库，清理后新装依赖需重新下载，请谨慎操作。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([path.join(localAppData, "pnpm", "store")])
    },
    {
      id: "playwright-cache",
      name: "Playwright 浏览器内核缓存",
      category: "dev-cache",
      safety: "caution",
      description: "自动化测试/爬虫下载的 Chromium/Firefox/WebKit 二进制文件，体积较大。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([path.join(localAppData, "ms-playwright")])
    },
    {
      id: "gradle-cache",
      name: "Gradle 构建缓存",
      category: "dev-cache",
      safety: "caution",
      description: "Java/Android 构建工具下载的依赖与编译缓存，清理后首次构建需重新拉取。",
      cleanTarget: "contents",
      resolvePaths: () => uniqueResolvedPaths([path.join(home, ".gradle", "caches")])
    }
  ];
}
class CleanerService {
  aborted = false;
  emitProgress(progress) {
    for (const win of electron.BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) {
        win.webContents.send("cleaner:progress", progress);
      }
    }
  }
  abortScan() {
    this.aborted = true;
  }
  async statDir(dirPath, fileFilter) {
    let sizeBytes = 0;
    let fileCount = 0;
    let lastModifiedAt = 0;
    const stack = [dirPath];
    while (stack.length > 0) {
      if (this.aborted) break;
      const current = stack.pop();
      let entries;
      try {
        entries = await fs.readdir(current, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        if (this.aborted) break;
        if (entry.isSymbolicLink()) continue;
        const fullPath = path.join(current, entry.name);
        if (entry.isDirectory()) {
          if (!fileFilter) {
            stack.push(fullPath);
          }
        } else if (entry.isFile()) {
          if (fileFilter && !fileFilter(entry.name)) continue;
          try {
            const st = await fs.stat(fullPath);
            sizeBytes += st.size;
            fileCount += 1;
            if (st.mtimeMs > lastModifiedAt) lastModifiedAt = st.mtimeMs;
          } catch {
          }
        }
      }
    }
    return { sizeBytes, fileCount, lastModifiedAt };
  }
  async collectFilteredFiles(dirPath, fileFilter) {
    const matched = [];
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isFile() && fileFilter(entry.name)) {
          matched.push(path.join(dirPath, entry.name));
        }
      }
    } catch {
    }
    return matched;
  }
  async scanCustomDir(rootDir, largeFileThresholdBytes, onFound) {
    const pythonCacheNames = /* @__PURE__ */ new Set(["__pycache__", ".pytest_cache", ".mypy_cache", ".ruff_cache"]);
    const venvNames = /* @__PURE__ */ new Set([".venv", "venv"]);
    const stack = [{ dir: rootDir, depth: 0 }];
    while (stack.length > 0) {
      if (this.aborted) break;
      const { dir, depth } = stack.pop();
      if (depth > 8) continue;
      let entries;
      try {
        entries = await fs.readdir(dir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        if (this.aborted) break;
        if (entry.isSymbolicLink()) continue;
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name === ".git") continue;
          if (pythonCacheNames.has(entry.name)) {
            const stat = await this.statDir(fullPath);
            if (stat.sizeBytes > 0) {
              onFound({
                id: `custom:${fullPath}`,
                name: `${entry.name} (${path.basename(dir)})`,
                category: "custom-scan",
                safety: "safe",
                description: `Python 运行/测试缓存目录：${fullPath}`,
                paths: [fullPath],
                sizeBytes: stat.sizeBytes,
                fileCount: stat.fileCount,
                defaultSelected: true,
                cleanTarget: "remove",
                lastModifiedAt: stat.lastModifiedAt,
                tag: "Python 缓存"
              });
            }
            continue;
          }
          if (venvNames.has(entry.name)) {
            const stat = await this.statDir(fullPath);
            if (stat.sizeBytes > 0) {
              onFound({
                id: `custom:${fullPath}`,
                name: `${entry.name} (${path.basename(dir)})`,
                category: "custom-scan",
                safety: "caution",
                description: `Python 虚拟环境目录，若项目已废弃可清理释放空间：${fullPath}`,
                paths: [fullPath],
                sizeBytes: stat.sizeBytes,
                fileCount: stat.fileCount,
                defaultSelected: false,
                cleanTarget: "remove",
                lastModifiedAt: stat.lastModifiedAt,
                tag: "Python 虚拟环境"
              });
            }
            continue;
          }
          if (entry.name === "node_modules") {
            const stat = await this.statDir(fullPath);
            if (stat.sizeBytes > 0) {
              onFound({
                id: `custom:${fullPath}`,
                name: `node_modules (${path.basename(dir)})`,
                category: "custom-scan",
                safety: "caution",
                description: `前端依赖目录，长期不用的项目可清理后按需 npm/pnpm install：${fullPath}`,
                paths: [fullPath],
                sizeBytes: stat.sizeBytes,
                fileCount: stat.fileCount,
                defaultSelected: false,
                cleanTarget: "remove",
                lastModifiedAt: stat.lastModifiedAt,
                tag: "前端依赖"
              });
            }
            continue;
          }
          stack.push({ dir: fullPath, depth: depth + 1 });
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          const isModelExt = AI_MODEL_EXTENSIONS.has(ext);
          const isTempExt = TEMP_DOWNLOAD_EXTENSIONS.has(ext);
          if (!isModelExt && !isTempExt) continue;
          try {
            const st = await fs.stat(fullPath);
            if (isTempExt && st.size >= 1024 * 1024) {
              onFound({
                id: `custom:${fullPath}`,
                name: entry.name,
                category: "custom-scan",
                safety: "safe",
                description: `未完成的下载或临时文件：${fullPath}`,
                paths: [fullPath],
                sizeBytes: st.size,
                fileCount: 1,
                defaultSelected: true,
                cleanTarget: "remove",
                lastModifiedAt: st.mtimeMs,
                tag: "临时/下载碎片"
              });
            } else if (isModelExt && st.size >= largeFileThresholdBytes) {
              onFound({
                id: `custom:${fullPath}`,
                name: entry.name,
                category: "custom-scan",
                safety: "caution",
                description: `大体积 AI 模型/权重文件 (${ext})：${fullPath}`,
                paths: [fullPath],
                sizeBytes: st.size,
                fileCount: 1,
                defaultSelected: false,
                cleanTarget: "remove",
                lastModifiedAt: st.mtimeMs,
                tag: "AI 模型文件"
              });
            }
          } catch {
          }
        }
      }
    }
  }
  async scan(options = {}) {
    const startedAt = Date.now();
    this.aborted = false;
    const allRules = buildBuiltinRules();
    const categoryFilter = options.categories?.length ? new Set(options.categories) : null;
    const rules = categoryFilter ? allRules.filter((r) => categoryFilter.has(r.category)) : allRules;
    const customDirs = uniqueResolvedPaths(options.customDirs ?? []);
    const totalSteps = rules.length + customDirs.length;
    const items = [];
    let foundBytes = 0;
    for (let i = 0; i < rules.length; i++) {
      if (this.aborted) break;
      const rule = rules[i];
      this.emitProgress({
        phase: "builtin",
        currentLabel: rule.name,
        scannedRules: i,
        totalRules: totalSteps,
        foundBytes,
        foundItems: items.length
      });
      const candidates = rule.resolvePaths();
      const validPaths = [];
      let ruleSize = 0;
      let ruleFiles = 0;
      let lastModifiedAt = 0;
      for (const candidate of candidates) {
        if (this.aborted) break;
        if (isProtectedPath(candidate)) continue;
        try {
          const st = await fs.stat(candidate);
          if (!st.isDirectory()) continue;
        } catch {
          continue;
        }
        if (rule.fileFilter) {
          const matchedFiles = await this.collectFilteredFiles(candidate, rule.fileFilter);
          if (matchedFiles.length === 0) continue;
          const stat = await this.statDir(candidate, rule.fileFilter);
          if (stat.sizeBytes <= 0 && stat.fileCount <= 0) continue;
          validPaths.push(...matchedFiles);
          ruleSize += stat.sizeBytes;
          ruleFiles += stat.fileCount;
          if (stat.lastModifiedAt > lastModifiedAt) lastModifiedAt = stat.lastModifiedAt;
        } else {
          const stat = await this.statDir(candidate);
          if (stat.sizeBytes <= 0 && stat.fileCount <= 0) continue;
          validPaths.push(candidate);
          ruleSize += stat.sizeBytes;
          ruleFiles += stat.fileCount;
          if (stat.lastModifiedAt > lastModifiedAt) lastModifiedAt = stat.lastModifiedAt;
        }
      }
      if (validPaths.length > 0 && (ruleSize > 0 || ruleFiles > 0)) {
        foundBytes += ruleSize;
        items.push({
          id: rule.id,
          name: rule.name,
          category: rule.category,
          safety: rule.safety,
          description: rule.description,
          paths: validPaths,
          sizeBytes: ruleSize,
          fileCount: ruleFiles,
          defaultSelected: rule.safety === "safe",
          cleanTarget: rule.cleanTarget,
          lastModifiedAt: lastModifiedAt || void 0
        });
      }
    }
    const thresholdBytes = Math.max(10, options.largeFileThresholdMb ?? 50) * 1024 * 1024;
    for (let i = 0; i < customDirs.length; i++) {
      if (this.aborted) break;
      const customDir = customDirs[i];
      this.emitProgress({
        phase: "custom",
        currentLabel: `深度扫描：${customDir}`,
        scannedRules: rules.length + i,
        totalRules: totalSteps,
        foundBytes,
        foundItems: items.length
      });
      await this.scanCustomDir(customDir, thresholdBytes, (item) => {
        foundBytes += item.sizeBytes;
        items.push(item);
      });
    }
    this.emitProgress({
      phase: "done",
      currentLabel: this.aborted ? "扫描已取消" : "扫描完成",
      scannedRules: totalSteps,
      totalRules: totalSteps,
      foundBytes,
      foundItems: items.length
    });
    items.sort((a, b) => b.sizeBytes - a.sizeBytes);
    return {
      items,
      totalBytes: items.reduce((sum, item) => sum + item.sizeBytes, 0),
      totalFiles: items.reduce((sum, item) => sum + item.fileCount, 0),
      durationMs: Date.now() - startedAt,
      aborted: this.aborted,
      scannedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
  }
  async removeSingleTarget(targetPath, mode) {
    if (isProtectedPath(targetPath)) {
      return {
        freedBytes: 0,
        deletedCount: 0,
        skippedCount: 1,
        error: `受保护路径已跳过：${targetPath}`
      };
    }
    let st;
    try {
      st = await fs.lstat(targetPath);
    } catch {
      return { freedBytes: 0, deletedCount: 0, skippedCount: 0 };
    }
    if (st.isSymbolicLink()) {
      return { freedBytes: 0, deletedCount: 0, skippedCount: 1 };
    }
    if (st.isFile()) {
      try {
        if (mode === "trash") {
          await electron.shell.trashItem(targetPath);
        } else {
          await fs.rm(targetPath, { force: true });
        }
        return { freedBytes: st.size, deletedCount: 1, skippedCount: 0 };
      } catch (err) {
        return {
          freedBytes: 0,
          deletedCount: 0,
          skippedCount: 1,
          error: `${path.basename(targetPath)}: ${err instanceof Error ? err.message : String(err)}`
        };
      }
    }
    if (st.isDirectory()) {
      const before = await this.statDir(targetPath);
      try {
        if (mode === "trash") {
          await electron.shell.trashItem(targetPath);
        } else {
          await fs.rm(targetPath, { recursive: true, force: true });
        }
        return { freedBytes: before.sizeBytes, deletedCount: Math.max(1, before.fileCount), skippedCount: 0 };
      } catch {
        let freedBytes = 0;
        let deletedCount = 0;
        let skippedCount = 0;
        let firstError;
        try {
          const entries = await fs.readdir(targetPath, { withFileTypes: true });
          for (const entry of entries) {
            const childRes = await this.removeSingleTarget(path.join(targetPath, entry.name), mode);
            freedBytes += childRes.freedBytes;
            deletedCount += childRes.deletedCount;
            skippedCount += childRes.skippedCount;
            if (!firstError && childRes.error) firstError = childRes.error;
          }
        } catch (err) {
          return {
            freedBytes: 0,
            deletedCount: 0,
            skippedCount: Math.max(1, before.fileCount),
            error: err instanceof Error ? err.message : String(err)
          };
        }
        return { freedBytes, deletedCount, skippedCount, error: firstError };
      }
    }
    return { freedBytes: 0, deletedCount: 0, skippedCount: 0 };
  }
  async clean(request) {
    const startedAt = Date.now();
    const results = [];
    let totalFreedBytes = 0;
    let totalDeletedCount = 0;
    let totalSkippedCount = 0;
    for (const item of request.items) {
      let itemFreed = 0;
      let itemDeleted = 0;
      let itemSkipped = 0;
      const errors = [];
      for (const targetPath of item.paths) {
        if (isProtectedPath(targetPath)) {
          itemSkipped += 1;
          errors.push(`受保护路径已跳过：${targetPath}`);
          continue;
        }
        if (item.cleanTarget === "contents") {
          let entries;
          try {
            entries = await fs.readdir(targetPath, { withFileTypes: true });
          } catch {
            continue;
          }
          for (const entry of entries) {
            const childPath = path.join(targetPath, entry.name);
            const res = await this.removeSingleTarget(childPath, request.mode);
            itemFreed += res.freedBytes;
            itemDeleted += res.deletedCount;
            itemSkipped += res.skippedCount;
            if (res.error && errors.length < 5) errors.push(res.error);
          }
        } else {
          const res = await this.removeSingleTarget(targetPath, request.mode);
          itemFreed += res.freedBytes;
          itemDeleted += res.deletedCount;
          itemSkipped += res.skippedCount;
          if (res.error && errors.length < 5) errors.push(res.error);
        }
      }
      totalFreedBytes += itemFreed;
      totalDeletedCount += itemDeleted;
      totalSkippedCount += itemSkipped;
      results.push({
        id: item.id,
        name: item.name,
        freedBytes: itemFreed,
        deletedCount: itemDeleted,
        skippedCount: itemSkipped,
        errors
      });
    }
    return {
      freedBytes: totalFreedBytes,
      deletedCount: totalDeletedCount,
      skippedCount: totalSkippedCount,
      mode: request.mode,
      durationMs: Date.now() - startedAt,
      results
    };
  }
  async selectDir() {
    const focused = electron.BrowserWindow.getFocusedWindow() ?? electron.BrowserWindow.getAllWindows()[0];
    const result = await electron.dialog.showOpenDialog(focused, {
      title: "选择要深度扫描 AI 与开发冗余文件的目录",
      properties: ["openDirectory"]
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  }
  async openPath(targetPath) {
    const resolved = path.resolve(targetPath);
    try {
      const st = await fs.stat(resolved);
      if (st.isDirectory()) {
        await electron.shell.openPath(resolved);
      } else {
        electron.shell.showItemInFolder(resolved);
      }
    } catch {
      electron.shell.showItemInFolder(resolved);
    }
  }
}
const cleanerService = new CleanerService();
function registerCleanerIpc() {
  electron.ipcMain.handle(
    "cleaner:scan",
    (_event, options) => cleanerService.scan(options)
  );
  electron.ipcMain.handle("cleaner:abort-scan", () => {
    cleanerService.abortScan();
  });
  electron.ipcMain.handle(
    "cleaner:clean",
    (_event, request) => cleanerService.clean(request)
  );
  electron.ipcMain.handle("cleaner:select-dir", () => cleanerService.selectDir());
  electron.ipcMain.handle(
    "cleaner:open-path",
    (_event, targetPath) => cleanerService.openPath(targetPath)
  );
}
function extractIdeaTags(content) {
  const tags = [];
  const seen = /* @__PURE__ */ new Set();
  const pattern = /(?:^|\s)#([^\s#]{1,20})/g;
  for (const match of content.matchAll(pattern)) {
    const tag = match[1];
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
    if (tags.length >= 8) break;
  }
  return tags;
}
const VALID_STATUSES = ["spark", "active", "done", "archived"];
const VALID_COLORS = ["default", "indigo", "emerald", "amber", "rose"];
function normalizeIdeaStatus(value, fallback = "spark") {
  return typeof value === "string" && VALID_STATUSES.includes(value) ? value : fallback;
}
function normalizeIdeaColor(value, fallback = "default") {
  return typeof value === "string" && VALID_COLORS.includes(value) ? value : fallback;
}
function sortIdeas(items) {
  return [...items].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.createdAt - a.createdAt;
  });
}
function normalizeIdeaItem(raw) {
  if (!raw || typeof raw !== "object") return null;
  const record = raw;
  if (typeof record.id !== "string" || !record.id.trim()) return null;
  if (typeof record.content !== "string") return null;
  const content = record.content.trim();
  if (!content) return null;
  const createdAt = typeof record.createdAt === "number" && Number.isFinite(record.createdAt) ? record.createdAt : Date.now();
  const updatedAt = typeof record.updatedAt === "number" && Number.isFinite(record.updatedAt) ? record.updatedAt : createdAt;
  const tags = Array.isArray(record.tags) ? record.tags.filter((tag) => typeof tag === "string" && tag.trim().length > 0).slice(0, 8) : extractIdeaTags(content);
  const aiNote = typeof record.aiNote === "string" && record.aiNote.trim().length > 0 ? record.aiNote.trim() : void 0;
  return {
    id: record.id,
    content,
    tags,
    pinned: Boolean(record.pinned),
    status: normalizeIdeaStatus(record.status),
    color: normalizeIdeaColor(record.color),
    ...aiNote ? { aiNote } : {},
    createdAt,
    updatedAt
  };
}
function normalizeIdeas(raw) {
  if (!Array.isArray(raw)) return [];
  const normalized = [];
  for (const entry of raw) {
    const item = normalizeIdeaItem(entry);
    if (item) normalized.push(item);
  }
  return sortIdeas(normalized);
}
class IdeaStore {
  state;
  writes = Promise.resolve();
  listeners = /* @__PURE__ */ new Set();
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  notify(items) {
    for (const listener of this.listeners) {
      try {
        listener(items);
      } catch {
      }
    }
  }
  get filePath() {
    return path.join(electron.app.getPath("userData"), "ideas.json");
  }
  list() {
    return this.writes.then(() => this.read());
  }
  add(input) {
    const content = input.content.trim();
    if (!content) {
      return Promise.reject(new Error("灵感内容不能为空"));
    }
    const run = this.writes.then(async () => {
      const current = await this.read();
      const now = Date.now();
      const item = {
        id: crypto.randomUUID(),
        content,
        tags: extractIdeaTags(content),
        pinned: false,
        status: normalizeIdeaStatus(input.status),
        color: normalizeIdeaColor(input.color),
        createdAt: now,
        updatedAt: now
      };
      const next = sortIdeas([item, ...current]);
      await this.persist(next);
      this.state = Promise.resolve(next);
      this.notify(next);
      return item;
    });
    this.writes = run.then(
      () => void 0,
      () => void 0
    );
    return run;
  }
  update(input) {
    const run = this.writes.then(async () => {
      const current = await this.read();
      const index = current.findIndex((item) => item.id === input.id);
      if (index === -1) return null;
      const existing = current[index];
      let nextContent = existing.content;
      let nextTags = existing.tags;
      if (typeof input.content === "string") {
        const trimmed = input.content.trim();
        if (!trimmed) {
          throw new Error("灵感内容不能为空");
        }
        nextContent = trimmed;
        nextTags = extractIdeaTags(trimmed);
      }
      let nextAiNote = existing.aiNote;
      if (typeof input.aiNote === "string") {
        const trimmedNote = input.aiNote.trim();
        nextAiNote = trimmedNote || void 0;
      }
      const updated = {
        id: existing.id,
        content: nextContent,
        tags: nextTags,
        pinned: typeof input.pinned === "boolean" ? input.pinned : existing.pinned,
        status: input.status !== void 0 ? normalizeIdeaStatus(input.status, existing.status) : existing.status,
        color: input.color !== void 0 ? normalizeIdeaColor(input.color, existing.color) : existing.color,
        ...nextAiNote ? { aiNote: nextAiNote } : {},
        createdAt: existing.createdAt,
        updatedAt: Date.now()
      };
      const nextList = sortIdeas(current.map((item, idx) => idx === index ? updated : item));
      await this.persist(nextList);
      this.state = Promise.resolve(nextList);
      this.notify(nextList);
      return updated;
    });
    this.writes = run.then(
      () => void 0,
      () => void 0
    );
    return run;
  }
  delete(id) {
    const run = this.writes.then(async () => {
      const current = await this.read();
      const next = current.filter((item) => item.id !== id);
      if (next.length === current.length) return false;
      await this.persist(next);
      this.state = Promise.resolve(next);
      this.notify(next);
      return true;
    });
    this.writes = run.then(
      () => void 0,
      () => void 0
    );
    return run;
  }
  read() {
    this.state ??= this.load().catch((error) => {
      this.state = void 0;
      throw error;
    });
    return this.state;
  }
  async load() {
    try {
      const raw = JSON.parse(await fs.readFile(this.filePath, "utf8"));
      return normalizeIdeas(raw);
    } catch (error) {
      if (error.code === "ENOENT") return [];
      await fs.copyFile(this.filePath, `${this.filePath}.broken-${Date.now()}.json`).catch(
        () => void 0
      );
      return [];
    }
  }
  async persist(items) {
    const destination = this.filePath;
    const temporary = `${destination}.${crypto.randomUUID()}.tmp`;
    try {
      await fs.writeFile(temporary, JSON.stringify(items, null, 2), { flag: "wx" });
      await fs.rename(temporary, destination);
    } finally {
      await fs.rm(temporary, { force: true }).catch(() => void 0);
    }
  }
}
const ideaStore = new IdeaStore();
function resourcePath(name) {
  return electron.app.isPackaged ? path.join(process.resourcesPath, name) : path.join(__dirname, "../../resources", name);
}
const PILL_WIDTH = 52;
const PILL_HEIGHT = 76;
const PANEL_WIDTH = 376;
const PANEL_HEIGHT = 480;
const PANEL_EDGE_GAP = 8;
class IdeaWindowService {
  win = null;
  ready = false;
  expanded = false;
  pinned = false;
  side = "right";
  dockY = null;
  displayId = null;
  expandedPos = null;
  suppressBlurUntil = 0;
  programmaticMove = false;
  getState() {
    return {
      expanded: this.expanded,
      side: this.side,
      pinned: this.pinned
    };
  }
  init() {
    const win = this.ensureWindow();
    const mountCapsule = () => {
      if (win.isDestroyed()) return;
      this.expanded = false;
      const bounds = this.computePillBounds();
      this.applyBounds(win, bounds);
      win.setAlwaysOnTop(true, "floating");
      win.showInactive();
      this.emitState();
    };
    if (this.ready) {
      mountCapsule();
    } else {
      win.once("ready-to-show", mountCapsule);
    }
  }
  showDock() {
    if (this.expanded) {
      this.expand();
      return;
    }
    const win = this.ensureWindow();
    const reveal = () => {
      if (win.isDestroyed()) return;
      this.applyBounds(win, this.computePillBounds());
      win.setAlwaysOnTop(true, "floating");
      if (!win.isVisible()) win.showInactive();
      this.emitState();
    };
    if (this.ready) reveal();
    else win.once("ready-to-show", reveal);
  }
  hideDock() {
    if (!this.win || this.win.isDestroyed()) return;
    this.expanded = false;
    if (this.win.isVisible()) {
      this.win.hide();
    }
    this.emitState();
  }
  isDockVisible() {
    return Boolean(this.win && !this.win.isDestroyed() && this.win.isVisible());
  }
  toggleDockVisible() {
    if (this.isDockVisible()) {
      this.hideDock();
    } else {
      this.showDock();
    }
  }
  expand() {
    const win = this.ensureWindow();
    this.expanded = true;
    this.suppressBlurUntil = Date.now() + 250;
    const reveal = () => {
      if (win.isDestroyed()) return;
      this.expanded = true;
      this.suppressBlurUntil = Date.now() + 250;
      const bounds = this.computePanelBounds();
      this.applyBounds(win, bounds);
      win.setAlwaysOnTop(true, "floating");
      if (!win.isVisible()) win.show();
      win.focus();
      this.emitState();
      win.webContents.send("idea:focus-input");
    };
    if (this.ready) {
      reveal();
    } else {
      win.once("ready-to-show", reveal);
    }
  }
  collapse() {
    if (!this.win || this.win.isDestroyed()) return;
    this.expanded = false;
    const bounds = this.computePillBounds();
    this.applyBounds(this.win, bounds);
    this.win.setAlwaysOnTop(true, "floating");
    this.emitState();
  }
  toggleExpand() {
    if (!this.isDockVisible() || !this.expanded) {
      this.expand();
    } else {
      this.collapse();
    }
  }
  moveDock(x, y) {
    if (!this.win || this.win.isDestroyed() || this.expanded) return;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    this.win.setPosition(Math.round(x), Math.round(y), false);
  }
  snapDock() {
    if (!this.win || this.win.isDestroyed()) return this.getState();
    const current = this.win.getBounds();
    const display = electron.screen.getDisplayMatching(current);
    const area = display.workArea;
    this.displayId = display.id;
    const centerX = current.x + current.width / 2;
    this.side = centerX < area.x + area.width / 2 ? "left" : "right";
    this.dockY = Math.max(
      area.y + 12,
      Math.min(area.y + area.height - PILL_HEIGHT - 12, current.y)
    );
    this.expandedPos = null;
    if (!this.expanded) {
      this.applyBounds(this.win, this.computePillBounds());
    }
    this.emitState();
    return this.getState();
  }
  setPinned(pinned) {
    this.pinned = Boolean(pinned);
    this.emitState();
    return this.pinned;
  }
  dispose() {
    if (this.win && !this.win.isDestroyed()) {
      this.win.destroy();
    }
    this.win = null;
    this.ready = false;
    this.expanded = false;
  }
  ensureWindow() {
    if (this.win && !this.win.isDestroyed()) {
      return this.win;
    }
    this.ready = false;
    const win = new electron.BrowserWindow({
      width: PILL_WIDTH,
      height: PILL_HEIGHT,
      frame: false,
      transparent: true,
      backgroundColor: "#00000000",
      thickFrame: false,
      resizable: true,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      show: false,
      hasShadow: false,
      icon: resourcePath("icon.png"),
      webPreferences: {
        preload: path.join(__dirname, "../preload/index.js"),
        sandbox: false,
        contextIsolation: true,
        nodeIntegration: false
      }
    });
    win.once("ready-to-show", () => {
      this.ready = true;
    });
    win.webContents.on("did-finish-load", () => {
      if (win.isDestroyed()) return;
      win.webContents.send("idea:dock-state", this.getState());
      if (this.expanded) {
        win.webContents.send("idea:focus-input");
      }
    });
    win.on("moved", () => {
      if (!this.expanded || this.programmaticMove || win.isDestroyed()) return;
      const current = win.getBounds();
      const display = electron.screen.getDisplayMatching(current);
      const area = display.workArea;
      this.displayId = display.id;
      const centerX = current.x + current.width / 2;
      const nextSide = centerX < area.x + area.width / 2 ? "left" : "right";
      const sideChanged = nextSide !== this.side;
      this.side = nextSide;
      this.dockY = Math.max(
        area.y + 8,
        Math.min(area.y + area.height - PILL_HEIGHT - 8, current.y)
      );
      this.expandedPos = { x: current.x, y: current.y };
      if (sideChanged) this.emitState();
    });
    win.on("blur", () => {
      if (this.expanded && !this.pinned && Date.now() > this.suppressBlurUntil) {
        this.collapse();
      }
    });
    win.on("close", (event) => {
      if (!lifecycle.isQuitting()) {
        event.preventDefault();
        this.collapse();
      }
    });
    win.on("closed", () => {
      this.win = null;
      this.ready = false;
      this.expanded = false;
    });
    if (is.dev && process.env["ELECTRON_RENDERER_URL"]) {
      void win.loadURL(`${process.env["ELECTRON_RENDERER_URL"]}#idea-quick`);
    } else {
      void win.loadFile(path.join(__dirname, "../renderer/index.html"), { hash: "idea-quick" });
    }
    this.win = win;
    return win;
  }
  emitState() {
    if (this.win && !this.win.isDestroyed()) {
      this.win.webContents.send("idea:dock-state", this.getState());
    }
  }
  resolveDisplay() {
    const displays = electron.screen.getAllDisplays();
    if (this.displayId !== null) {
      const matched = displays.find((d) => d.id === this.displayId);
      if (matched) return matched;
    }
    return electron.screen.getPrimaryDisplay();
  }
  resolveDockY(area, targetHeight) {
    const baseY = this.dockY !== null ? this.dockY : area.y + Math.round(area.height * 0.28);
    const minY = area.y + 8;
    const maxY = Math.max(minY, area.y + area.height - targetHeight - 8);
    return Math.max(minY, Math.min(maxY, baseY));
  }
  computePillBounds() {
    const area = this.resolveDisplay().workArea;
    this.displayId ??= this.resolveDisplay().id;
    const y = this.resolveDockY(area, PILL_HEIGHT);
    this.dockY ??= y;
    const x = this.side === "left" ? area.x : area.x + area.width - PILL_WIDTH;
    return { x, y, width: PILL_WIDTH, height: PILL_HEIGHT };
  }
  applyBounds(win, bounds) {
    this.programmaticMove = true;
    try {
      win.setBounds(bounds, false);
    } finally {
      this.programmaticMove = false;
    }
  }
  computePanelBounds() {
    if (this.expandedPos) {
      const targetRect = {
        x: this.expandedPos.x,
        y: this.expandedPos.y,
        width: PANEL_WIDTH,
        height: PANEL_HEIGHT
      };
      const display = electron.screen.getDisplayMatching(targetRect);
      const area2 = display.workArea;
      const overlapX = Math.min(targetRect.x + PANEL_WIDTH, area2.x + area2.width) - Math.max(targetRect.x, area2.x);
      const overlapY = Math.min(targetRect.y + PANEL_HEIGHT, area2.y + area2.height) - Math.max(targetRect.y, area2.y);
      if (overlapX >= 80 && overlapY >= 80) {
        const clampedX = Math.max(
          area2.x + 8,
          Math.min(area2.x + area2.width - PANEL_WIDTH - 8, targetRect.x)
        );
        const clampedY = Math.max(
          area2.y + 8,
          Math.min(area2.y + area2.height - PANEL_HEIGHT - 8, targetRect.y)
        );
        return { x: clampedX, y: clampedY, width: PANEL_WIDTH, height: PANEL_HEIGHT };
      }
    }
    const area = this.resolveDisplay().workArea;
    const y = this.resolveDockY(area, PANEL_HEIGHT);
    const x = this.side === "left" ? area.x + PANEL_EDGE_GAP : area.x + area.width - PANEL_WIDTH - PANEL_EDGE_GAP;
    return { x, y, width: PANEL_WIDTH, height: PANEL_HEIGHT };
  }
}
const ideaWindowService = new IdeaWindowService();
let subscribed = false;
function registerIdeaIpc() {
  if (!subscribed) {
    subscribed = true;
    ideaStore.subscribe((items) => {
      for (const win of electron.BrowserWindow.getAllWindows()) {
        if (!win.isDestroyed()) {
          win.webContents.send("idea:changed", items);
        }
      }
    });
  }
  electron.ipcMain.handle("idea:list", (event) => {
    if (!isTrustedSender(event)) return [];
    return ideaStore.list();
  });
  electron.ipcMain.handle("idea:add", (event, input) => {
    if (!isTrustedSender(event)) {
      throw new Error("来源不可信");
    }
    const raw = input && typeof input === "object" ? input : {};
    const content = typeof raw.content === "string" ? raw.content.trim() : "";
    if (!content) {
      throw new Error("灵感内容不能为空");
    }
    return ideaStore.add({
      content,
      ...raw.status !== void 0 ? { status: normalizeIdeaStatus(raw.status) } : {},
      ...raw.color !== void 0 ? { color: normalizeIdeaColor(raw.color) } : {}
    });
  });
  electron.ipcMain.handle("idea:update", (event, input) => {
    if (!isTrustedSender(event)) return null;
    if (!input || typeof input !== "object") return null;
    const raw = input;
    if (typeof raw.id !== "string" || !raw.id) return null;
    const patch = { id: raw.id };
    if (typeof raw.content === "string") patch.content = raw.content;
    if (typeof raw.pinned === "boolean") patch.pinned = raw.pinned;
    if (raw.status !== void 0) patch.status = normalizeIdeaStatus(raw.status);
    if (raw.color !== void 0) patch.color = normalizeIdeaColor(raw.color);
    if (typeof raw.aiNote === "string") patch.aiNote = raw.aiNote;
    return ideaStore.update(patch);
  });
  electron.ipcMain.handle("idea:delete", (event, id) => {
    if (!isTrustedSender(event)) return false;
    if (typeof id !== "string" || !id) return false;
    return ideaStore.delete(id);
  });
  electron.ipcMain.handle("idea:open-quick", (event) => {
    if (!isTrustedSender(event)) return;
    ideaWindowService.expand();
  });
  electron.ipcMain.handle("idea:collapse-quick", (event) => {
    if (!isTrustedSender(event)) return;
    ideaWindowService.collapse();
  });
  electron.ipcMain.handle("idea:set-quick-pinned", (event, pinned) => {
    if (!isTrustedSender(event)) return false;
    return ideaWindowService.setPinned(Boolean(pinned));
  });
  electron.ipcMain.handle("idea:get-dock-state", (event) => {
    if (!isTrustedSender(event)) return ideaWindowService.getState();
    return ideaWindowService.getState();
  });
  electron.ipcMain.handle("idea:move-dock", (event, x, y) => {
    if (!isTrustedSender(event)) return;
    if (typeof x !== "number" || typeof y !== "number") return;
    ideaWindowService.moveDock(x, y);
  });
  electron.ipcMain.handle("idea:snap-dock", (event) => {
    if (!isTrustedSender(event)) return ideaWindowService.getState();
    return ideaWindowService.snapDock();
  });
  electron.ipcMain.handle("idea:read-clipboard", (event) => {
    if (!isTrustedSender(event)) return "";
    return electron.clipboard.readText();
  });
  electron.ipcMain.handle("idea:export-markdown", async (event, markdown, defaultFileName) => {
    if (!isTrustedSender(event)) return { ok: false };
    if (typeof markdown !== "string") return { ok: false };
    const today = /* @__PURE__ */ new Date();
    const fallbackName = `ideas-${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}.md`;
    const fileName = typeof defaultFileName === "string" && defaultFileName.trim() ? defaultFileName.trim() : fallbackName;
    const owner = electron.BrowserWindow.fromWebContents(event.sender) ?? windowService.getMainWindow() ?? void 0;
    const result = await electron.dialog.showSaveDialog(owner, {
      title: "导出灵感库为 Markdown",
      defaultPath: fileName,
      filters: [{ name: "Markdown 文件", extensions: ["md"] }]
    });
    if (result.canceled || !result.filePath) {
      return { ok: false, canceled: true };
    }
    await fs.writeFile(result.filePath, markdown, "utf8");
    return { ok: true, filePath: result.filePath };
  });
  electron.ipcMain.handle("idea:open-full-vault", (event) => {
    if (!isTrustedSender(event)) return;
    const mainWin = windowService.getMainWindow();
    if (!mainWin || mainWin.isDestroyed()) return;
    ideaWindowService.collapse();
    if (!mainWin.isVisible()) mainWin.show();
    mainWin.focus();
    mainWin.webContents.send("idea:open-full-vault");
  });
}
const keys = { KeyA: 1, KeyD: 2, KeyS: 4, KeyK: 8, KeyJ: 16, KeyU: 32, KeyL: 64, KeyI: 128, KeyO: 256 };
const heroes = {
  chiyan: {
    name: "赤焰",
    skill: "焚日升龙",
    level: 1,
    reach: 74,
    windup: 21,
    damage: 25,
    lift: 7,
    strikes: 1,
    ultimate: "烬天龙啸",
    trait: "灼烧 · 升龙浮空"
  },
  binglan: {
    name: "冰岚",
    skill: "霜棘裂地",
    level: 2,
    reach: 111,
    windup: 25,
    damage: 20,
    lift: 4,
    strikes: 1,
    ultimate: "极夜冰狱",
    trait: "冻结 · 冰墙拦截"
  },
  leichi: {
    name: "雷驰",
    skill: "瞬光雷拳",
    level: 0,
    reach: 108,
    windup: 12,
    damage: 18,
    lift: 2,
    strikes: 3,
    ultimate: "九霄雷骤",
    trait: "瞬移 · 三重雷拳"
  },
  yeyan: {
    name: "夜魇",
    skill: "蚀月轮",
    level: 1,
    reach: 96,
    windup: 24,
    damage: 22,
    lift: 5,
    strikes: 2,
    ultimate: "千影月蚀",
    trait: "影分身 · 绕背突袭"
  },
  qingheng: {
    name: "青衡",
    skill: "回风扫",
    level: 2,
    reach: 86,
    windup: 20,
    damage: 23,
    lift: 3,
    strikes: 2,
    ultimate: "苍岚破空",
    trait: "二段跳 · 回旋连踢"
  },
  feiying: {
    name: "绯樱",
    skill: "千瓣绽",
    level: 0,
    reach: 120,
    windup: 17,
    damage: 19,
    lift: 4,
    strikes: 3,
    ultimate: "万樱归蝶",
    trait: "追踪花瓣 · 连续命中"
  },
  claude: {
    name: "Claude娘",
    skill: "星轨裁决",
    level: 1,
    reach: 112,
    windup: 22,
    damage: 21,
    lift: 6,
    strikes: 3,
    ultimate: "日蚀天坠",
    trait: "锁定星阵 · 三段对空"
  },
  deepseek: {
    name: "DeepSeek娘",
    skill: "鲸崽出击",
    level: 1,
    reach: 104,
    windup: 20,
    damage: 21,
    lift: 4,
    strikes: 3,
    ultimate: "大肥鱼炮",
    trait: "Q版鲸崽 · 发射与协战"
  }
};
const roster = Object.keys(heroes).map((id) => ({ id, ...heroes[id] }));
const validHero = (id) => Number.isInteger(id) && id >= 0 && id < roster.length;
const stages = ["落日天台", "霓虹雨巷", "樱庭春晓", "雪岭神社"];
function fighter(hero, x, dir) {
  return {
    hero,
    x,
    dir,
    y: 0,
    vy: 0,
    vx: 0,
    hp: 100,
    energy: 40,
    attack: 0,
    move: 0,
    level: 0,
    stun: 0,
    guard: 0,
    guardAge: 0,
    block: 0,
    dash: 0,
    cooldown: 0,
    moving: false,
    spark: 0,
    impact: 0,
    impactLevel: 0,
    previous: 0,
    buffer: 0,
    ttl: 0,
    chain: 0,
    confirmed: false,
    double: false,
    hits: 0,
    total: 0,
    combo: 0,
    down: 0,
    burn: 0,
    ice: 0,
    counter: 0,
    wall: 0,
    wallX: 0,
    wallSide: 1,
    origin: 0,
    blink: 0,
    aim: 0,
    aimY: 0,
    super: false,
    assist: 0,
    assistCd: 0,
    assistHit: 0,
    pup: 0,
    pupX: 0,
    pupDir: 1,
    pupHit: false
  };
}
function newFight(first = 0, second = 1, stage = 0) {
  return {
    players: [fighter(first, 115, 1), fighter(second, 365, -1)],
    stage,
    time: 3600,
    countdown: 180,
    freeze: 0,
    result: "",
    wins: [0, 0],
    round: 1,
    ending: 0,
    slow: 0,
    tick: 0,
    cut: 0,
    caster: 0,
    choosing: false,
    ready: [false, false],
    ping: -1
  };
}
const contact = 14;
const moves = [
  { level: 0, reach: 49, windup: 5, damage: 5, lift: 0 },
  { level: 2, reach: 59, windup: 13, damage: 10, lift: 2 },
  { level: 1, reach: 51, windup: 7, damage: 11, lift: 0 },
  { level: 0, reach: 54, windup: 5, damage: 6, lift: 0 },
  { level: 0, reach: 58, windup: 7, damage: 8, lift: 5 }
];
function technique(p) {
  if (p.move !== 3) return moves[p.chain ? p.chain + 2 : p.move];
  const base = roster[p.hero];
  return p.super ? { ...base, reach: base.reach + 46, damage: 36, windup: 16 } : base;
}
function collect(p, input) {
  const tap = input & ~p.previous & (keys.KeyJ | keys.KeyU | keys.KeyO | keys.KeyK | keys.KeyL);
  p.previous = input;
  if (tap) {
    p.buffer = tap | input & keys.KeyS;
    p.ttl = 9;
  }
}
function move(p, other, input) {
  for (const key of ["stun", "attack", "cooldown", "dash", "spark", "block", "counter", "ice", "burn", "wall", "blink", "combo"]) {
    if (p[key]) p[key]--;
  }
  if (p.burn && p.burn % 30 === 0) p.hp = Math.max(1, p.hp - 1);
  if (p.down && !p.y && !p.vy) p.down--;
  if (!p.combo) p.hits = p.total = 0;
  p.energy = Math.min(100, p.energy + 0.12);
  const walk = Number(!!(input & keys.KeyD)) - Number(!!(input & keys.KeyA));
  const low = !!(input & keys.KeyS);
  const free = !p.stun && !p.dash && !p.block && !p.down && !p.ice;
  const cancel = p.confirmed && p.attack > 0 && p.attack <= contact - 2 && p.move !== 3;
  const oldGuard = p.guard;
  if (!p.block) p.guard = 0;
  p.moving = false;
  const cmd = p.buffer;
  const jump = !!(cmd & keys.KeyK) && (!p.y || roster[p.hero].id === "qingheng" && !p.double);
  const ultimate = !!(cmd & keys.KeyO) && p.energy >= 100;
  const skill = !p.y && (ultimate || !!(cmd & keys.KeyU) && p.energy >= 40);
  const follow = cancel && p.move === 0 && p.chain < 2 && !!(cmd & keys.KeyJ);
  if (free && (!p.attack || cancel && (skill || follow || jump))) {
    if (jump && !skill) {
      p.double = !!p.y;
      p.vy = p.double ? 5.3 : 7;
      p.attack = 0;
      p.vx = walk * 2;
      p.buffer = 0;
    }
    const air = p.y > 0 || p.vy > 0;
    if (skill || cmd & keys.KeyJ) {
      p.move = skill ? 3 : air ? 2 : cmd & keys.KeyS ? 1 : 0;
      p.chain = follow && !p.move ? p.chain + 1 : 0;
      p.super = ultimate && skill;
      p.confirmed = false;
      const tech = technique(p);
      p.level = tech.level;
      p.attack = contact + tech.windup;
      p.buffer = 0;
      p.vx = air ? walk * 2 : p.chain ? p.dir * 2.4 : 0;
      if (skill) {
        p.energy -= ultimate ? 100 : 40;
        p.aim = Math.min(tech.reach, Math.abs(other.x - p.x));
        p.aimY = other.y;
      }
    } else if (!air && (low || input & keys.KeyI)) {
      p.guard = low ? 2 : 1;
    } else if (cmd & keys.KeyL && !p.cooldown) {
      p.dash = 8;
      p.cooldown = 36;
      p.vx = (walk || p.dir) * 8;
      p.buffer = 0;
    } else {
      p.moving = !!walk;
      p.x += walk * 2.5;
    }
  }
  if (p.ttl && --p.ttl === 0) p.buffer = 0;
  p.guardAge = p.guard ? oldGuard === p.guard ? p.guardAge + 1 : 1 : 0;
  p.x += p.vx;
  if (!p.dash) p.vx *= 0.76;
  p.y = Math.max(0, Math.min(100, p.y + p.vy));
  p.vy = p.y ? p.vy - 0.36 : 0;
  if (!p.y) p.double = false;
}
function launchPup(p, target) {
  if (!p.pup) return;
  if (p.pupHit) {
    p.pup--;
    return;
  }
  p.pup--;
  p.pupX += p.pupDir * 9;
  if (p.pupX <= 6 || p.pupX >= 474) {
    p.pup = 0;
    return;
  }
  if (!target.hp || target.dash >= 5 || target.y >= 45 || Math.abs(p.pupX - target.x) > 24) return;
  const guarded = target.guard === 1;
  const guarding = !!target.guard;
  const before = target.hp;
  const amount = guarded ? 12 : 30;
  target.hp = Math.max(0, before - amount);
  target.energy = Math.min(100, target.energy + (guarded ? 4 : amount));
  p.hits++;
  p.total += Math.min(before, amount);
  p.combo = 36;
  p.confirmed = true;
  target.spark = 17;
  target.impact = guarded ? 3 : guarding ? 2 : 1;
  target.impactLevel = 1;
  target.counter = 0;
  target.ice = 0;
  if (guarded) {
    target.block = 10;
    target.vx = p.pupDir * 2;
  } else {
    target.hits = target.total = target.combo = 0;
    target.guard = target.block = target.dash = target.attack = target.buffer = 0;
    target.stun = 21;
    target.vx = p.pupDir * 9;
    target.vy = 5;
    target.down = 17;
  }
  p.pupHit = true;
  p.pup = 16;
  p.pupX = target.x;
}
function assistPup(p, target) {
  if (p.assistHit > 0) p.assistHit--;
  if (!p.assist || p.pup) return;
  p.assist--;
  if (p.assistCd > 0) p.assistCd--;
  if (p.assistCd || !target.hp || target.dash >= 5) return;
  p.assistCd = 64;
  p.assistHit = 12;
  const guarded = target.guard === 1;
  const guarding = !!target.guard;
  const amount = guarded ? 1 : 4;
  target.hp = Math.max(0, target.hp - amount);
  target.energy = Math.min(100, target.energy + (guarded ? 2 : amount));
  p.energy = Math.min(100, p.energy + 2);
  target.spark = 17;
  target.impact = guarded ? 3 : guarding ? 2 : 1;
  target.impactLevel = 0;
  if (!guarded) target.vx += p.dir * 0.8;
}
const starRadius = (p) => p.super ? 30 : 19;
function ability(p, target) {
  if (p.move !== 3 || !p.attack) return;
  const distance = Math.abs(target.x - p.x);
  const reach = technique(p).reach;
  if (roster[p.hero].id === "claude" && p.attack >= contact + 6) {
    p.aim = p.x + Math.max(-reach, Math.min(reach, target.x - p.x));
  }
  if (roster[p.hero].id === "feiying") {
    p.aim += Math.max(-5, Math.min(5, Math.min(reach, distance) - p.aim));
    p.aimY += Math.max(-4, Math.min(4, target.y - p.aimY));
  }
  if (p.attack !== contact + 3) return;
  if (roster[p.hero].id === "binglan") {
    p.wall = 49;
    p.wallSide = p.dir;
    p.wallX = p.x + p.dir * Math.min(52, Math.max(13, distance - 14));
  }
  if ((roster[p.hero].id === "leichi" || roster[p.hero].id === "yeyan") && distance <= reach) {
    p.origin = p.x;
    p.blink = 12;
    p.x = target.x + p.dir * (roster[p.hero].id === "yeyan" ? 35 : -31);
  }
}
function strikes(p) {
  return p.move === 3 ? p.super ? 4 : roster[p.hero].strikes : 1;
}
function strike(p, target) {
  if (p.move === 3 && p.super && roster[p.hero].id === "deepseek") return false;
  const age = contact - p.attack;
  if (target.dash >= 5) return false;
  if (age < 0 || age % 3 || age >= strikes(p) * 3 || target.down && !target.y) return false;
  const distance = Math.abs(target.x - p.x);
  if (p.move === 3 && roster[p.hero].id === "claude") return Math.abs(target.x - p.aim) <= starRadius(p);
  if (distance > technique(p).reach) return false;
  if (p.move === 3 && roster[p.hero].id === "feiying") return Math.abs(p.aim - distance) <= 21 && Math.abs(target.y - p.aimY) <= 30;
  if (p.level === 2) return target.y < 9;
  if (p.move === 2) return p.y >= target.y - 20 && p.y <= target.y + 50;
  return Math.abs(p.y - target.y) < (p.move === 3 && roster[p.hero].id === "chiyan" ? 68 : 39);
}
function hit(p, target, attack) {
  const special = p.move === 3;
  const guarded = target.guard && (!p.level || target.guard === p.level);
  const perfect = guarded && target.guardAge <= 5 && !target.block;
  target.spark = 17;
  target.impactLevel = p.level;
  target.impact = perfect ? 4 : guarded ? 3 : target.guard ? 2 : 1;
  if (guarded) {
    target.block = perfect ? 3 : 10;
    target.vx = p.dir * (perfect ? 0 : 2);
    target.energy = Math.min(100, target.energy + (perfect ? 18 : 4));
    if (perfect) {
      target.counter = 19;
      p.stun = 20;
      p.attack = 0;
    }
    return perfect ? 6 : 3;
  }
  const { damage, lift } = technique(p);
  const count = strikes(p);
  const last = contact - attack === (count - 1) * 3;
  const amount = Math.floor(damage / count) + (last ? damage % count : 0) + (p.counter ? 4 : 0) + (roster[p.hero].id === "deepseek" && p.move === 0 && p.chain === 2 && last ? 3 : 0);
  p.counter = 0;
  p.confirmed = true;
  p.hits++;
  p.total += Math.min(amount, target.hp);
  p.combo = 36;
  target.hits = target.total = target.combo = 0;
  target.hp = Math.max(0, target.hp - amount);
  target.energy = Math.min(100, target.energy + amount);
  if (!special) p.energy = Math.min(100, p.energy + 12);
  target.guard = target.block = target.dash = target.attack = target.buffer = 0;
  target.vx = p.dir * (last ? special ? 9 : p.move === 0 ? 1 : 4 : 0.25);
  target.stun = special ? 21 : 15;
  target.counter = 0;
  target.ice = 0;
  if (last) {
    if (special && roster[p.hero].id === "chiyan") target.burn = 121;
    if (special && roster[p.hero].id === "binglan") target.ice = 34;
    else if (lift) target.vy = lift;
    if (p.chain === 2 || p.move === 1 || special && roster[p.hero].id !== "binglan") target.down = 17;
  }
  return last ? special ? 7 : 3 : 2;
}
function finish(f) {
  const [a, b] = f.players;
  const winner = a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1;
  if (winner >= 0) f.wins[winner]++;
  f.cut = 0;
  f.ending = 125;
  f.freeze = 0;
}
function step(f, inputs, training = false) {
  if (f.result || f.choosing) return;
  const [a, b] = f.players;
  if (f.ending) {
    if (f.ending <= 80 || f.ending % 3 === 0) {
      for (const p of f.players) {
        p.x = Math.min(462, Math.max(18, p.x + p.vx));
        p.vx *= 0.78;
        p.y = Math.max(0, p.y + p.vy);
        p.vy = p.y ? p.vy - 0.36 : 0;
        p.attack = Math.max(0, p.attack - 1);
        p.spark = Math.max(0, p.spark - 1);
        p.blink = Math.max(0, p.blink - 1);
        p.dash = p.guard = p.stun = 0;
      }
    }
    if (--f.ending) return;
    if (f.wins.includes(2)) f.result = (f.wins[0] === 2 ? "1P" : "2P") + " 获胜";
    else Object.assign(f, newFight(a.hero, b.hero, f.stage), { round: f.round + 1, wins: f.wins, ping: f.ping });
    return;
  }
  if (f.countdown) {
    f.countdown--;
    return;
  }
  collect(a, inputs[0]);
  collect(b, inputs[1]);
  if (f.cut) {
    f.cut--;
    return;
  }
  if (f.freeze) {
    f.freeze--;
    return;
  }
  if (f.slow && --f.slow % 2) return;
  f.tick++;
  move(a, b, inputs[0]);
  move(b, a, inputs[1]);
  for (const [i, p] of f.players.entries()) {
    const target = f.players[1 - i];
    launchPup(p, target);
    assistPup(p, target);
    if (p.super && p.attack === contact + technique(p).windup) {
      f.cut = 41;
      f.caster = i;
      if (roster[p.hero].id === "deepseek") {
        p.pup = 76;
        p.pupX = p.x + p.dir * 22;
        p.pupDir = p.dir;
        p.pupHit = false;
        p.assist = 540;
        p.assistCd = 48;
        p.assistHit = 0;
      }
    }
    ability(p, target);
    if (p.wall) {
      const gap = (target.x - p.wallX) * p.wallSide;
      if (target.y >= 36 || target.blink) p.wallSide = Math.sign(target.x - p.wallX) || p.wallSide;
      else if (gap < 10) target.x = p.wallX + p.wallSide * 10;
    }
  }
  const [left, right] = a.x <= b.x ? [a, b] : [b, a];
  left.x = Math.max(18, Math.min(462, left.x));
  right.x = Math.max(18, Math.min(462, right.x));
  if (right.x - left.x < 26 && Math.abs(a.y - b.y) < 38) {
    left.x = Math.max(18, Math.min(436, (left.x + right.x - 26) / 2));
    right.x = left.x + 26;
  }
  left.dir = 1;
  right.dir = -1;
  const first = strike(a, b);
  const second = strike(b, a);
  const secondAttack = b.attack;
  if (first) f.freeze = hit(a, b, a.attack);
  if (second) f.freeze = Math.max(f.freeze, hit(b, a, secondAttack));
  if (a.counter === 19 || b.counter === 19) f.slow = 24;
  if (training) {
    for (const p of f.players) {
      p.energy = 100;
      if (!p.hp || !p.stun && !p.spark && !p.down && !p.burn) p.hp = 100;
    }
  } else if (!--f.time || !a.hp || !b.hp) finish(f);
}
const heroIndex = (id) => roster.findIndex((hero) => hero.id === id);
const heroList = roster.map((hero) => hero.id).sort().join(",");
const port = 43990;
const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const ranges = [
  [167772160, 2 ** 24],
  [2886729728, 2 ** 20],
  [3232235520, 2 ** 16]
];
function addressIndex(address) {
  const ip = address.split(".").reduce((n, part) => n * 256 + Number(part), 0);
  let offset = 0;
  for (const [base, size] of ranges) {
    if (ip >= base && ip < base + size) return offset + ip - base;
    offset += size;
  }
  return -1;
}
function addresses() {
  return Object.entries(os.networkInterfaces()).flatMap(
    ([name, list]) => (list ?? []).filter((i) => !i.internal && i.family === "IPv4" && addressIndex(i.address) >= 0).map((i) => ({ name, address: i.address }))
  );
}
function makeCode(address) {
  let value = addressIndex(address) * 32768 + crypto.randomInt(32768);
  let code = "";
  for (let i = 0; i < 8; i++) {
    code = alphabet[value % 32] + code;
    value = Math.floor(value / 32);
  }
  return code;
}
function decode(code) {
  if (typeof code !== "string" || code.length !== 8 || [...code].some((c) => !alphabet.includes(c))) return;
  let index = Math.floor([...code].reduce((v, c) => v * 32 + alphabet.indexOf(c), 0) / 32768);
  for (const [base, size] of ranges) {
    if (index < size) return [24, 16, 8, 0].map((bits) => base + index >>> bits & 255).join(".");
    index -= size;
  }
}
function validFrame(f) {
  return Number.isInteger(f.stage) && !!stages[f.stage] && typeof f.choosing === "boolean" && Array.isArray(f.ready) && f.ready.length === 2 && f.ready.every((v) => typeof v === "boolean") && Array.isArray(f.wins) && f.wins.length === 2 && f.wins.every((v) => [0, 1, 2].includes(v)) && [f.round, f.ending, f.tick, f.cut, f.slow, f.ping].every(Number.isInteger) && [0, 1].includes(f.caster) && Number.isInteger(f.time) && Number.isInteger(f.countdown) && Number.isInteger(f.freeze) && f.freeze >= 0 && f.freeze <= 7 && ["", "平局", "1P 获胜", "2P 获胜"].includes(f.result) && Array.isArray(f.players) && f.players.length === 2 && f.players.every((p) => validHero(p.hero) && [0, 1, 2].includes(p.chain) && [0, 1, 2, 3].includes(p.move) && [0, 1, 2].includes(p.level) && [1, -1].includes(p.dir) && Number.isInteger(p.attack) && p.attack >= 0 && p.attack <= contact + technique(p).windup && Number.isInteger(p.spark) && p.spark >= 0 && p.spark <= 17 && [0, 1, 2, 3, 4].includes(p.impact) && Object.entries(playerShape).every(([key, value]) => {
    const field = p[key];
    return typeof value === "boolean" ? typeof field === "boolean" : Number.isFinite(field);
  }) && p.hp >= 0 && p.hp <= 100 && p.energy >= 0 && p.energy <= 100);
}
const playerShape = newFight().players[0];
class DuelRoom {
  constructor(emit) {
    this.emit = emit;
  }
  server;
  peer;
  sockets = /* @__PURE__ */ new Set();
  timer;
  fight = newFight();
  inputs = [0, 0];
  taps = [0, 0];
  closed = false;
  close(reason = "") {
    if (this.closed) return;
    this.closed = true;
    clearInterval(this.timer);
    this.server?.close();
    for (const socket of this.sockets) socket.destroy();
    if (reason) this.emit({ type: "closed", reason });
  }
  listen(socket, receive) {
    this.sockets.add(socket);
    socket.setNoDelay(true);
    const timeout = setTimeout(() => socket.destroy(), 5e3);
    socket.on("error", () => socket.destroy());
    socket.on("close", () => {
      clearTimeout(timeout);
      this.sockets.delete(socket);
      if (socket === this.peer) this.close(this.timer ? "对方已断开" : "连接失败，请检查房间码、局域网和防火墙");
    });
    let buffer = "";
    socket.setEncoding("utf8");
    socket.on("data", (chunk) => {
      buffer += chunk;
      let end;
      while ((end = buffer.indexOf("\n")) >= 0) {
        if (end > 4096) return socket.destroy();
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 1);
        try {
          receive(line);
          timeout.refresh();
        } catch {
          return socket.destroy();
        }
        if (socket.destroyed) return;
      }
      if (buffer.length > 4096) socket.destroy();
    });
  }
  host(address, hero) {
    if (!validHero(hero)) return this.close("请选择角色");
    if (!addresses().some((i) => i.address === address)) return this.close("请选择可用的局域网地址");
    const code = makeCode(address);
    let pingStart = 0;
    const server = this.server = node_net.createServer((socket) => {
      if (this.closed || this.peer || addressIndex(socket.remoteAddress ?? "") < 0) return socket.destroy();
      this.listen(socket, (line) => {
        if (socket !== this.peer) {
          const [version, room, id, list] = line.split(" ");
          if (this.peer || version !== "MOYU4" || room !== code) return void socket.destroy();
          if (list !== heroList) return void socket.end("roster-mismatch\n");
          const guest = heroIndex(id);
          if (!validHero(guest)) return void socket.destroy();
          this.fight = newFight(hero, guest);
          this.fight.choosing = true;
          this.peer = socket;
          server.close();
          this.start(() => {
            pingStart = performance.now();
            socket.write("ping\n");
          });
        } else if (line === "pong") {
          this.fight.ping = Math.round(performance.now() - pingStart);
        } else if (line.startsWith("pick ")) {
          const [, id, ready] = line.split(" ");
          const index = heroIndex(id);
          if (!validHero(index) || ready !== "0" && ready !== "1") return void socket.destroy();
          this.pick(1, index, this.fight.stage, ready === "1");
        } else if (/^\d{1,3}$/.test(line) && Number(line) <= 511) {
          this.setInput(1, Number(line));
        } else socket.destroy();
      });
    });
    server.maxConnections = 8;
    server.on("error", () => this.close("建房失败，请检查网卡及 TCP 43990 端口占用"));
    server.listen(port, address, () => {
      if (this.closed) server.close();
      else this.emit({ type: "room", code });
    });
  }
  join(code, hero) {
    if (!validHero(hero)) return this.close("请选择角色");
    const address = decode(code);
    if (!address) return this.close("房间码无效");
    const socket = this.peer = new node_net.Socket();
    this.listen(socket, (line) => {
      if (line === "ping") {
        socket.write("pong\n");
        return;
      }
      if (line === "roster-mismatch") return this.close("双方英雄名单不同，请同步游戏版本");
      const fight = JSON.parse(line, (key, value) => key === "hero" ? heroIndex(value) : value);
      if (!validFrame(fight)) return void socket.destroy();
      this.emit({ type: "frame", fight });
      this.timer ??= setInterval(() => socket.write(this.inputs[0] + "\n"), 1e3);
    });
    socket.connect(port, address, () => socket.write("MOYU4 " + code + " " + roster[hero].id + " " + heroList + "\n"));
  }
  setInput(side, mask) {
    this.taps[side] |= mask & ~this.inputs[side];
    this.inputs[side] = mask;
  }
  input(mask) {
    if (!Number.isInteger(mask) || mask < 0 || mask > 511 || !this.timer || this.closed) return;
    this.setInput(0, mask);
    if (!this.server) this.peer?.write(mask + "\n");
  }
  choose(hero, stage, ready) {
    if (!validHero(hero) || typeof ready !== "boolean" || !Number.isInteger(stage) || !stages[stage]) return;
    if (this.server) this.pick(0, hero, stage, ready);
    else this.peer?.write("pick " + roster[hero].id + " " + Number(ready) + "\n");
  }
  pick(side, hero, stage, ready) {
    if (this.fight.result) {
      const [a, b] = this.fight.players;
      this.fight = newFight(a.hero, b.hero, this.fight.stage);
      this.fight.choosing = true;
    }
    const f = this.fight;
    if (!f.choosing) return;
    f.players[side].hero = hero;
    if (side === 0) f.stage = stage;
    f.ready[side] = ready;
    if (f.ready.every(Boolean)) {
      f.choosing = false;
      this.inputs.fill(0);
      this.taps.fill(0);
    }
  }
  start(ping) {
    let nextPing = 0;
    let last = performance.now();
    let elapsed = 0;
    let sent = 0;
    let finished = false;
    this.timer = setInterval(() => {
      const now = performance.now();
      if (now >= nextPing) {
        ping();
        nextPing = now + 1e3;
      }
      elapsed += Math.min(100, now - last);
      last = now;
      while (elapsed >= 1e3 / 60) {
        step(this.fight, this.inputs.map((mask, i) => mask | this.taps[i]));
        this.taps.fill(0);
        elapsed -= 1e3 / 60;
      }
      if (finished && this.fight.result && now - sent < 1e3) return;
      finished = !!this.fight.result;
      sent = now;
      this.emit({ type: "frame", fight: this.fight });
      if (this.peer && !this.peer.writableNeedDrain) this.peer.write(JSON.stringify(this.fight, (key, value) => key === "hero" ? roster[value].id : value) + "\n");
    }, 16);
  }
}
function registerDuelIpc() {
  const rooms = /* @__PURE__ */ new Map();
  function open(event) {
    const sender = event.sender;
    const id = sender.id;
    rooms.get(id)?.close();
    if (!rooms.has(id)) {
      const clean = () => {
        rooms.get(id)?.close();
        rooms.delete(id);
        sender.removeListener("destroyed", clean);
        sender.removeListener("did-start-loading", clean);
        sender.removeListener("render-process-gone", clean);
      };
      sender.once("destroyed", clean);
      sender.once("did-start-loading", clean);
      sender.once("render-process-gone", clean);
    }
    const room = new DuelRoom((message) => {
      if (!sender.isDestroyed() && rooms.get(id) === room) sender.send("duel:event", message);
    });
    rooms.set(id, room);
    return room;
  }
  electron.ipcMain.handle("duel:addresses", (event) => isTrustedSender(event) ? addresses() : []);
  electron.ipcMain.on("duel:host", (event, address, hero) => {
    if (isTrustedSender(event)) open(event).host(address, hero);
  });
  electron.ipcMain.on("duel:join", (event, code, hero) => {
    if (isTrustedSender(event)) open(event).join(code, hero);
  });
  electron.ipcMain.on("duel:input", (event, mask) => {
    if (isTrustedSender(event)) rooms.get(event.sender.id)?.input(mask);
  });
  electron.ipcMain.on("duel:choose", (event, hero, stage, ready) => {
    if (isTrustedSender(event)) rooms.get(event.sender.id)?.choose(hero, stage, ready);
  });
  electron.ipcMain.on("duel:leave", (event) => {
    if (isTrustedSender(event)) rooms.get(event.sender.id)?.close();
  });
}
function registerAllIpc() {
  registerDuelIpc();
  registerWindowIpc();
  registerSitePreviewIpc();
  registerPreferencesIpc();
  registerBackgroundIpc();
  registerSystemIpc();
  registerHoverVideoIpc();
  registerWallpaperIpc();
  registerCookieSyncIpc();
  registerUpdateIpc();
  registerCleanerIpc();
  registerAiIpc();
  registerTimeCoachIpc();
  registerIdeaIpc();
}
let tray = null;
function acceleratorLabel(accelerator) {
  if (!accelerator) return "未启用";
  return accelerator.replace(/CommandOrControl/gi, process.platform === "darwin" ? "Cmd" : "Ctrl").replace(/\+/g, " + ");
}
function buildMenu(state, handlers) {
  return electron.Menu.buildFromTemplate([
    {
      label: state.windowVisible ? "隐藏主窗口" : "显示主窗口",
      click: () => state.windowVisible ? handlers.hide() : handlers.show()
    },
    {
      label: "展开灵感快记",
      click: handlers.openIdea
    },
    {
      label: state.ideaDockVisible ? "隐藏桌面灵感胶囊" : "显示桌面灵感胶囊",
      click: handlers.toggleIdeaDock
    },
    { type: "separator" },
    { label: `老板键：${acceleratorLabel(state.bossKey)}`, enabled: false },
    { label: `快速隐藏：${acceleratorLabel(state.hideKey)}`, enabled: false },
    { label: `全局唤起：${acceleratorLabel(state.summonKey)}`, enabled: false },
    { label: `灵感快记：${acceleratorLabel(state.ideaKey)}`, enabled: false },
    { type: "separator" },
    { label: "退出", click: handlers.quit }
  ]);
}
function createTray(handlers, state) {
  const image = electron.nativeImage.createFromPath(resourcePath("tray.png"));
  tray = new electron.Tray(image.isEmpty() ? electron.nativeImage.createEmpty() : image);
  tray.setToolTip("Visual Studio Code");
  tray.setContextMenu(buildMenu(state, handlers));
  tray.on("click", () => handlers.show());
  return tray;
}
function updateTray(state, handlers) {
  if (!tray || tray.isDestroyed()) return;
  tray.setContextMenu(buildMenu(state, handlers));
}
function destroyTray() {
  if (tray && !tray.isDestroyed()) tray.destroy();
  tray = null;
}
const MIME_MAP = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".bmp": "image/bmp",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mkv": "video/x-matroska",
  ".mov": "video/quicktime",
  ".avi": "video/x-msvideo",
  ".m4v": "video/mp4",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".wasm": "application/wasm"
};
function registerWallpaperProtocolScheme() {
  electron.protocol.registerSchemesAsPrivileged([
    {
      scheme: WALLPAPER_PROTOCOL,
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        stream: true,
        corsEnabled: true
      }
    }
  ]);
}
function registerWallpaperProtocolHandler(resolveWorkshopItemDir) {
  electron.protocol.handle(WALLPAPER_PROTOCOL, async (request) => {
    try {
      const url = new URL(request.url);
      if (url.hostname !== "workshop") {
        return new Response("Forbidden", { status: 403 });
      }
      const rawPath = url.pathname.replace(/^\/+/, "");
      const slashIdx = rawPath.indexOf("/");
      if (slashIdx <= 0) {
        return new Response("Bad Request", { status: 400 });
      }
      const workshopId = decodeURIComponent(rawPath.slice(0, slashIdx));
      const relPath = decodeURIComponent(rawPath.slice(slashIdx + 1));
      const itemDir = resolveWorkshopItemDir(workshopId);
      if (!itemDir) {
        return new Response("Not Found", { status: 404 });
      }
      const safeFilePath = resolveInsideDir(itemDir, relPath);
      if (!safeFilePath) {
        return new Response("Forbidden", { status: 403 });
      }
      const fileStat = await promises.stat(safeFilePath);
      if (!fileStat.isFile()) {
        return new Response("Not Found", { status: 404 });
      }
      const contentType = MIME_MAP[path$1.extname(safeFilePath).toLowerCase()] ?? "application/octet-stream";
      const totalSize = fileStat.size;
      const rangeHeader = request.headers.get("range");
      if (rangeHeader) {
        const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
        if (match) {
          let start;
          let end;
          if (!match[1] && match[2]) {
            const suffixLength = Number(match[2]);
            start = Math.max(0, totalSize - suffixLength);
            end = totalSize - 1;
          } else {
            start = match[1] ? Number(match[1]) : 0;
            end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : totalSize - 1;
          }
          if (start >= 0 && start <= end && end < totalSize) {
            const chunkSize = end - start + 1;
            const nodeStream2 = fs$1.createReadStream(safeFilePath, { start, end });
            const webStream2 = stream.Readable.toWeb(nodeStream2);
            return new Response(webStream2, {
              status: 206,
              headers: {
                "Content-Type": contentType,
                "Content-Length": String(chunkSize),
                "Content-Range": `bytes ${start}-${end}/${totalSize}`,
                "Accept-Ranges": "bytes"
              }
            });
          }
          return new Response("Range Not Satisfiable", {
            status: 416,
            headers: { "Content-Range": `bytes */${totalSize}` }
          });
        }
      }
      const nodeStream = fs$1.createReadStream(safeFilePath);
      const webStream = stream.Readable.toWeb(nodeStream);
      return new Response(webStream, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Length": String(totalSize),
          "Accept-Ranges": "bytes"
        }
      });
    } catch {
      return new Response("Not Found", { status: 404 });
    }
  });
}
function enableWindowsUtf8Console() {
  if (process.platform !== "win32") return;
  try {
    const kernel32 = koffi__namespace.load("kernel32.dll");
    const setConsoleOutputCP = kernel32.func("__stdcall", "SetConsoleOutputCP", "bool", ["uint32"]);
    const setConsoleCP = kernel32.func("__stdcall", "SetConsoleCP", "bool", ["uint32"]);
    setConsoleOutputCP(65001);
    setConsoleCP(65001);
  } catch {
  }
}
enableWindowsUtf8Console();
registerWallpaperProtocolScheme();
let preferences;
let resizing;
function allowsAppNavigation(value) {
  try {
    return ["http:", "https:", "file:", "about:", "data:", "blob:", "moyu-wallpaper:"].includes(
      new URL(value).protocol
    );
  } catch {
    return false;
  }
}
function guardExternalProtocols() {
  electron.app.on("web-contents-created", (_event, contents) => {
    const preventExternalNavigation = (event, url) => {
      if (allowsAppNavigation(url)) return;
      event.preventDefault();
      console.warn("[moyu] 已拦截不支持的外部链接：", url);
    };
    contents.on("will-navigate", preventExternalNavigation);
    contents.on("will-frame-navigate", (event) => {
      if (allowsAppNavigation(event.url)) return;
      event.preventDefault();
      console.warn("[moyu] 已拦截不支持的外部链接：", event.url);
    });
  });
}
function overlapsVisibleScreen(state) {
  if (state.x === void 0 || state.y === void 0) return false;
  return electron.screen.getAllDisplays().some((display) => {
    const area = display.workArea;
    const overlapX = Math.min(state.x + state.width, area.x + area.width) - Math.max(state.x, area.x);
    const overlapY = Math.min(state.y + state.height, area.y + area.height) - Math.max(state.y, area.y);
    return overlapX >= 200 && overlapY >= 120;
  });
}
function windowOptions(state) {
  return {
    ...overlapsVisibleScreen(state) ? { x: state.x, y: state.y } : {},
    width: state.width,
    height: state.height,
    minWidth: 960,
    minHeight: 640,
    show: false,
    frame: false,
    titleBarStyle: "hidden",
    title: "Visual Studio Code",
    backgroundColor: "#090a0d",
    icon: resourcePath("icon.png"),
    webPreferences: {
      preload: path$1.join(__dirname, "../preload/index.js"),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true
    }
  };
}
function saveWindowState(window, sync = false) {
  if (window.isDestroyed()) return;
  const bounds = window.getNormalBounds();
  const state = {
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    maximized: window.isMaximized()
  };
  if (sync) {
    preferenceStore.patchSync({ window: state });
    return;
  }
  clearTimeout(resizing);
  resizing = setTimeout(() => {
    void preferenceStore.patch({ window: state }).catch(() => void 0);
  }, 400);
}
function showWindow() {
  const window = windowService.getMainWindow();
  if (!window || window.isDestroyed()) return;
  hoverVideoService.hide();
  if (!window.isVisible()) window.show();
  window.focus();
  syncTray();
}
function hideWindow() {
  const window = windowService.getMainWindow();
  if (!window || window.isDestroyed()) return;
  hideSitePreview(window);
  hoverVideoService.hide();
  window.hide();
  syncTray();
}
function toggleBoss() {
  const window = windowService.getMainWindow();
  if (!window || window.isDestroyed()) return;
  hideSitePreview(window);
  hoverVideoService.hide();
  if (!window.isVisible()) window.show();
  window.focus();
  window.webContents.send("moyu:toggle-boss");
  syncTray();
}
function toggleHide() {
  const window = windowService.getMainWindow();
  if (!window || window.isDestroyed()) return;
  if (window.isVisible() && window.isFocused()) {
    hideWindow();
  } else {
    showWindow();
  }
}
function summon() {
  const window = windowService.getMainWindow();
  if (!window || window.isDestroyed()) return;
  hideSitePreview(window);
  hoverVideoService.hide();
  if (!window.isVisible()) window.show();
  window.focus();
  window.webContents.send("global:toggle-search");
  syncTray();
}
const trayHandlers = {
  show: () => showWindow(),
  hide: () => hideWindow(),
  openIdea: () => {
    ideaWindowService.expand();
    syncTray();
  },
  toggleIdeaDock: () => {
    ideaWindowService.toggleDockVisible();
    syncTray();
  },
  quit: () => lifecycle.quit()
};
function syncTray() {
  const window = windowService.getMainWindow();
  updateTray(
    {
      windowVisible: Boolean(window && !window.isDestroyed() && window.isVisible()),
      bossKey: preferences.settings.bossKey,
      hideKey: preferences.settings.hideKey,
      summonKey: preferences.settings.summonKey,
      ideaKey: preferences.settings.ideaKey,
      ideaDockVisible: ideaWindowService.isDockVisible()
    },
    trayHandlers
  );
}
function createWindow(state) {
  const mainWindow = new electron.BrowserWindow(windowOptions(state));
  windowService.setMainWindow(mainWindow);
  hoverVideoService.attach(mainWindow);
  wallpaperManager.attachWindow(mainWindow);
  setupWindowEvents(mainWindow);
  setupSitePreview(mainWindow);
  setupTimeCoachEvents(mainWindow);
  mainWindow.once("ready-to-show", () => {
    if (state.maximized) mainWindow.maximize();
    mainWindow.show();
    syncTray();
  });
  mainWindow.on("show", () => syncTray());
  mainWindow.on("hide", () => syncTray());
  mainWindow.on("resize", () => saveWindowState(mainWindow));
  mainWindow.on("move", () => saveWindowState(mainWindow));
  mainWindow.on("maximize", () => saveWindowState(mainWindow));
  mainWindow.on("unmaximize", () => saveWindowState(mainWindow));
  mainWindow.on("close", (event) => {
    saveWindowState(mainWindow, true);
    if (preferences.settings.closeToTray && !lifecycle.isQuitting()) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
  mainWindow.webContents.setWindowOpenHandler((details) => {
    if (/^https?:\/\//i.test(details.url)) void electron.shell.openExternal(details.url);
    return { action: "deny" };
  });
  if (is.dev && process.env["ELECTRON_RENDERER_URL"]) {
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    mainWindow.loadFile(path$1.join(__dirname, "../renderer/index.html"));
  }
}
const locked = electron.app.requestSingleInstanceLock();
if (!locked) {
  electron.app.quit();
} else {
  electron.app.on("second-instance", () => showWindow());
  electron.app.whenReady().then(async () => {
    electronApp.setAppUserModelId("com.moyu.app");
    guardExternalProtocols();
    electron.app.on("browser-window-created", (_, window) => {
      optimizer.watchWindowShortcuts(window);
    });
    preferences = await preferenceStore.get();
    registerAllIpc();
    registerWallpaperProtocolHandler((id) => wallpaperStore.resolveItemDir(id));
    await wallpaperManager.init();
    await activityTrackerService.init();
    shortcutService.setHandlers({
      toggleBoss,
      toggleHide,
      summon,
      toggleVideo: () => hoverVideoService.toggleAtCursor(),
      previousVideo: () => {
        void hoverVideoService.switchVideo(-1);
      },
      nextVideo: () => {
        void hoverVideoService.switchVideo(1);
      },
      toggleIdea: () => ideaWindowService.toggleExpand()
    });
    const shortcutResult = shortcutService.apply(preferences.settings);
    if (!shortcutResult.ok) console.warn("[moyu] 全局快捷键注册失败：", shortcutResult.error);
    preferenceStore.subscribe((next) => {
      preferences = next;
      hoverVideoService.applyPreferences(next.hoverVideo);
      syncTray();
    });
    createTray(trayHandlers, {
      windowVisible: false,
      bossKey: preferences.settings.bossKey,
      hideKey: preferences.settings.hideKey,
      summonKey: preferences.settings.summonKey,
      ideaKey: preferences.settings.ideaKey,
      ideaDockVisible: true
    });
    hoverVideoService.applyPreferences(preferences.hoverVideo);
    createWindow(preferences.window);
    ideaWindowService.init();
    updateService.init();
    electron.app.on("activate", () => {
      if (electron.BrowserWindow.getAllWindows().length === 0) createWindow(preferences.window);
      else showWindow();
    });
  });
}
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    electron.app.quit();
  }
});
electron.app.on("before-quit", () => {
  lifecycle.markQuitting();
  updateService.dispose();
  activityTrackerService.disposeSync();
  hoverVideoService.dispose();
  ideaWindowService.dispose();
  wallpaperManager.dispose();
  shortcutService.dispose();
  destroyTray();
});
electron.app.on("will-quit", () => {
  shortcutService.dispose();
  destroyTray();
});
