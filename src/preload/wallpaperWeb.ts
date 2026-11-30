import { ipcRenderer, webFrame } from 'electron'

const SHIM_SCRIPT = `
(() => {
  if (window.__moyuWallpaperShimLoaded) return;
  window.__moyuWallpaperShimLoaded = true;

  let pendingProperties = null;
  let pendingPaused = null;
  let currentListener = window.wallpaperPropertyListener || null;

  const audioListeners = [];
  const mediaStatusListeners = [];
  const mediaPropertiesListeners = [];
  const mediaThumbnailListeners = [];
  const mediaPlaybackListeners = [];

  function flushToListener(listener) {
    if (!listener || typeof listener !== 'object') return;
    if (pendingProperties && typeof listener.applyUserProperties === 'function') {
      try {
        listener.applyUserProperties(pendingProperties);
      } catch {}
    }
    if (pendingPaused !== null && typeof listener.setPaused === 'function') {
      try {
        listener.setPaused(pendingPaused);
      } catch {}
    }
  }

  Object.defineProperty(window, 'wallpaperPropertyListener', {
    configurable: true,
    enumerable: true,
    get() {
      return currentListener;
    },
    set(val) {
      currentListener = val;
      flushToListener(val);
    }
  });

  window.wallpaperRegisterAudioListener = function (cb) {
    if (typeof cb === 'function') {
      audioListeners.push(cb);
      try {
        cb(new Array(128).fill(0));
      } catch {}
    }
  };

  window.wallpaperRegisterMediaStatusListener = function (cb) {
    if (typeof cb === 'function') mediaStatusListeners.push(cb);
  };

  window.wallpaperRegisterMediaPropertiesListener = function (cb) {
    if (typeof cb === 'function') mediaPropertiesListeners.push(cb);
  };

  window.wallpaperRegisterMediaThumbnailListener = function (cb) {
    if (typeof cb === 'function') mediaThumbnailListeners.push(cb);
  };

  window.wallpaperRegisterMediaPlaybackListener = function (cb) {
    if (typeof cb === 'function') mediaPlaybackListeners.push(cb);
  };

  window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data || typeof data !== 'object' || !data.__moyuWeEvent) return;

    if (data.__moyuWeEvent === 'properties') {
      pendingProperties = data.payload;
      if (currentListener && typeof currentListener.applyUserProperties === 'function') {
        try {
          currentListener.applyUserProperties(pendingProperties);
        } catch {}
      }
    } else if (data.__moyuWeEvent === 'paused') {
      pendingPaused = Boolean(data.payload);
      if (currentListener && typeof currentListener.setPaused === 'function') {
        try {
          currentListener.setPaused(pendingPaused);
        } catch {}
      }
    }
  });
})();
`

void webFrame.executeJavaScript(SHIM_SCRIPT).catch(() => undefined)

ipcRenderer.on('wallpaper:apply-properties', (_event, properties: Record<string, { value: unknown }>) => {
  window.postMessage({ __moyuWeEvent: 'properties', payload: properties }, '*')
})

ipcRenderer.on('wallpaper:set-paused', (_event, paused: boolean) => {
  window.postMessage({ __moyuWeEvent: 'paused', payload: paused }, '*')
})
