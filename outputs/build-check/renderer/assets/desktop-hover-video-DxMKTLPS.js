import { d as defineComponent, S as usePrefsStore, o as onMounted, y as onBeforeUnmount, c as createElementBlock, b as createBaseVNode, t as toDisplayString, L as normalizeClass, g as createCommentVNode, F as Fragment, r as renderList, f as unref, q as computed, m as ref, s as openBlock, T as HOVER_VIDEO_SOURCE_IDS, U as HOVER_VIDEO_SOURCE_NAMES, V as formatShortcut } from "./index-DaUCWykx.js";
const _hoisted_1 = { class: "h-full overflow-y-auto p-6 text-[var(--color-text-primary)]" };
const _hoisted_2 = { class: "mx-auto max-w-5xl space-y-5" };
const _hoisted_3 = { class: "glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--panel-border)] bg-[var(--panel-bg)] p-5" };
const _hoisted_4 = { class: "flex items-center gap-4" };
const _hoisted_5 = { class: "text-right" };
const _hoisted_6 = { class: "text-sm font-medium" };
const _hoisted_7 = { class: "mt-1 text-[11px] text-[var(--color-text-tertiary)]" };
const _hoisted_8 = ["aria-checked", "disabled"];
const _hoisted_9 = { class: "rounded-2xl border border-[var(--panel-border)] bg-[var(--color-accent-subtle)] px-5 py-4 text-xs leading-6 text-[var(--color-text-secondary)]" };
const _hoisted_10 = {
  key: 0,
  class: "rounded-xl border border-[var(--panel-border)] bg-[var(--color-bg-elevated)] px-4 py-3 text-xs leading-5 text-[var(--color-text-secondary)]"
};
const _hoisted_11 = { class: "grid gap-5 lg:grid-cols-2" };
const _hoisted_12 = { class: "glass-panel rounded-2xl border border-[var(--panel-border)] bg-[var(--panel-bg)] p-5" };
const _hoisted_13 = { class: "mt-1 text-[11px] text-[var(--color-text-tertiary)]" };
const _hoisted_14 = { class: "mt-4 space-y-3" };
const _hoisted_15 = { class: "flex items-center justify-between gap-3" };
const _hoisted_16 = { class: "flex cursor-pointer items-center gap-3" };
const _hoisted_17 = ["checked", "onChange"];
const _hoisted_18 = { class: "text-xs font-medium" };
const _hoisted_19 = { class: "mt-3 flex flex-wrap gap-2" };
const _hoisted_20 = ["disabled", "onClick"];
const _hoisted_21 = ["disabled", "onClick"];
const _hoisted_22 = { class: "mt-4 flex cursor-pointer items-center justify-between rounded-xl border border-[var(--panel-border)] bg-[var(--color-bg-elevated)] px-3 py-3" };
const _hoisted_23 = ["checked"];
const _hoisted_24 = { class: "glass-panel rounded-2xl border border-[var(--panel-border)] bg-[var(--panel-bg)] p-5" };
const _hoisted_25 = { class: "mt-4 rounded-xl border border-[var(--color-accent)] bg-[var(--color-accent-subtle)] p-4" };
const _hoisted_26 = { class: "flex items-center justify-between gap-4" };
const _hoisted_27 = { class: "rounded-lg border border-[var(--panel-border)] bg-[var(--color-bg-elevated)] px-3 py-2 font-mono text-xs text-[var(--color-accent-hover)]" };
const _hoisted_28 = { class: "mt-4 space-y-3 text-xs leading-5 text-[var(--color-text-secondary)]" };
const _hoisted_29 = { class: "flex gap-3" };
const _hoisted_30 = { class: "flex gap-3" };
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "index",
  setup(__props) {
    const sourceOptions = HOVER_VIDEO_SOURCE_IDS.map((id) => ({ id, name: HOVER_VIDEO_SOURCE_NAMES[id] }));
    const prefsStore = usePrefsStore();
    const preferences = computed(() => prefsStore.state.hoverVideo);
    const serviceState = ref(null);
    const busy = ref(false);
    const errorMessage = ref("");
    let unsubscribe;
    const apiAvailable = computed(() => Boolean(window.api?.hoverVideo));
    const canStart = computed(() => preferences.value.sources.length > 0);
    const summonKeyText = computed(() => formatShortcut(prefsStore.state.settings.videoSummonKey));
    const previousKeyText = computed(() => formatShortcut(prefsStore.state.settings.videoPreviousKey));
    const nextKeyText = computed(() => formatShortcut(prefsStore.state.settings.videoNextKey));
    const statusText = computed(() => {
      if (!preferences.value.enabled) return "未开启";
      if (!canStart.value) return "等待配置视频来源";
      const activeSource = serviceState.value?.activeSource;
      return {
        hidden: "快捷键待命",
        loading: activeSource ? `正在加载${HOVER_VIDEO_SOURCE_NAMES[activeSource]}` : "正在加载推荐流",
        playing: activeSource ? `正在播放 ${HOVER_VIDEO_SOURCE_NAMES[activeSource]}` : "正在播放推荐视频",
        error: "加载失败"
      }[serviceState.value?.status ?? "hidden"];
    });
    function patch(patchValue) {
      prefsStore.patch(patchValue);
    }
    function toggleEnabled() {
      patch({ hoverVideo: { ...preferences.value, enabled: !preferences.value.enabled } });
    }
    function toggleMuted() {
      patch({ hoverVideo: { ...preferences.value, muted: !preferences.value.muted } });
    }
    function toggleSource(source) {
      const enabled = preferences.value.sources.includes(source);
      if (enabled && preferences.value.sources.length === 1) {
        errorMessage.value = "请至少保留一个视频来源。";
        return;
      }
      errorMessage.value = "";
      patch({
        hoverVideo: {
          ...preferences.value,
          sources: enabled ? preferences.value.sources.filter((item) => item !== source) : [...preferences.value.sources, source]
        }
      });
    }
    async function openLogin(source) {
      const api = window.api?.hoverVideo;
      if (!api || busy.value) return;
      busy.value = true;
      errorMessage.value = "";
      try {
        await api.openLogin(source);
      } catch (loginError) {
        errorMessage.value = loginError instanceof Error ? loginError.message : `打开 ${HOVER_VIDEO_SOURCE_NAMES[source]} 登录失败。`;
      } finally {
        busy.value = false;
      }
    }
    async function finishLogin(source) {
      const api = window.api?.hoverVideo;
      if (!api || busy.value) return;
      busy.value = true;
      errorMessage.value = "";
      try {
        await api.finishLogin(source);
      } catch (loginError) {
        errorMessage.value = loginError instanceof Error ? loginError.message : "确认登录失败，请重试。";
      } finally {
        busy.value = false;
      }
    }
    onMounted(() => {
      unsubscribe = window.api?.hoverVideo?.onState((state) => {
        serviceState.value = state;
      });
    });
    onBeforeUnmount(() => unsubscribe?.());
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1, [
        createBaseVNode("div", _hoisted_2, [
          createBaseVNode("section", _hoisted_3, [
            _cache[0] || (_cache[0] = createBaseVNode("div", { class: "flex items-center gap-3" }, [
              createBaseVNode("div", { class: "flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-accent-muted)] text-xs font-semibold tracking-wider text-[var(--color-accent-hover)]" }, " VID "),
              createBaseVNode("div", null, [
                createBaseVNode("h1", { class: "text-lg font-semibold" }, "桌面悬浮视频"),
                createBaseVNode("p", { class: "mt-1 text-xs text-[var(--color-text-secondary)]" }, "TikTok · 抖音 · 哔哩哔哩随机推荐 · 270 × 480 小浮层")
              ])
            ], -1)),
            createBaseVNode("div", _hoisted_4, [
              createBaseVNode("div", _hoisted_5, [
                createBaseVNode("div", _hoisted_6, toDisplayString(statusText.value), 1),
                createBaseVNode("div", _hoisted_7, toDisplayString(summonKeyText.value) + " 在鼠标位置唤起", 1)
              ]),
              createBaseVNode("button", {
                type: "button",
                role: "switch",
                "aria-checked": preferences.value.enabled,
                disabled: !apiAvailable.value,
                class: normalizeClass(["relative h-7 w-12 rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-40", preferences.value.enabled ? "border-[var(--color-accent)] bg-[var(--color-accent)]" : "border-[var(--panel-border)] bg-[var(--color-bg-muted)]"]),
                onClick: toggleEnabled
              }, [
                createBaseVNode("span", {
                  class: normalizeClass(["absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-white shadow transition-all", preferences.value.enabled ? "left-6" : "left-1"])
                }, null, 2)
              ], 10, _hoisted_8)
            ])
          ]),
          createBaseVNode("section", _hoisted_9, " 视频直接从已启用平台的公开推荐流随机获取，无需导入文件。把鼠标移到任意位置，按下 " + toDisplayString(summonKeyText.value) + " 即可在鼠标附近播放，再次按下隐藏；播放时可用 " + toDisplayString(previousKeyText.value) + " / " + toDisplayString(nextKeyText.value) + " 切换上一条 / 下一条。触发键可在“设置 → 全局快捷键”中录制为键盘组合或键盘 + 鼠标组合。 ", 1),
          errorMessage.value || serviceState.value?.notice ? (openBlock(), createElementBlock("div", _hoisted_10, toDisplayString(errorMessage.value || serviceState.value?.notice), 1)) : createCommentVNode("", true),
          createBaseVNode("div", _hoisted_11, [
            createBaseVNode("section", _hoisted_12, [
              createBaseVNode("div", null, [
                _cache[1] || (_cache[1] = createBaseVNode("h2", { class: "text-sm font-semibold" }, "1. 视频来源", -1)),
                createBaseVNode("p", _hoisted_13, "已启用 " + toDisplayString(preferences.value.sources.length) + " 个平台，每次触发随机选择", 1)
              ]),
              createBaseVNode("div", _hoisted_14, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(unref(sourceOptions), (source) => {
                  return openBlock(), createElementBlock("div", {
                    key: source.id,
                    class: "rounded-xl border border-[var(--panel-border)] bg-[var(--color-bg-elevated)] p-4"
                  }, [
                    createBaseVNode("div", _hoisted_15, [
                      createBaseVNode("label", _hoisted_16, [
                        createBaseVNode("input", {
                          type: "checkbox",
                          checked: preferences.value.sources.includes(source.id),
                          class: "h-4 w-4 accent-[var(--color-accent)]",
                          onChange: ($event) => toggleSource(source.id)
                        }, null, 40, _hoisted_17),
                        createBaseVNode("span", _hoisted_18, toDisplayString(source.name), 1)
                      ]),
                      createBaseVNode("span", {
                        class: normalizeClass(["shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-medium", serviceState.value?.loginStates[source.id] ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400" : "border-[var(--panel-border)] bg-[var(--color-bg-muted)] text-[var(--color-text-tertiary)]"])
                      }, toDisplayString(serviceState.value?.loginStates[source.id] ? "已登录" : "公开推荐"), 3)
                    ]),
                    createBaseVNode("div", _hoisted_19, [
                      createBaseVNode("button", {
                        type: "button",
                        disabled: busy.value || !apiAvailable.value,
                        class: "rounded-lg bg-[var(--color-accent)] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-40",
                        onClick: ($event) => openLogin(source.id)
                      }, " 登录 " + toDisplayString(source.name), 9, _hoisted_20),
                      createBaseVNode("button", {
                        type: "button",
                        disabled: busy.value || !apiAvailable.value,
                        class: "rounded-lg border border-[var(--panel-border)] bg-[var(--color-bg-muted)] px-3 py-2 text-xs font-medium transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-40",
                        onClick: ($event) => finishLogin(source.id)
                      }, " 已完成登录 ", 8, _hoisted_21)
                    ])
                  ]);
                }), 128))
              ]),
              _cache[3] || (_cache[3] = createBaseVNode("p", { class: "mt-4 text-[11px] leading-5 text-[var(--color-text-tertiary)]" }, " 登录后优先读取个性化推荐，未登录也可播放公开内容。各平台登录态独立保存在本机，不会写入偏好文件。 ", -1)),
              createBaseVNode("label", _hoisted_22, [
                _cache[2] || (_cache[2] = createBaseVNode("span", null, [
                  createBaseVNode("span", { class: "block text-xs font-medium" }, "播放声音"),
                  createBaseVNode("span", { class: "mt-1 block text-[10px] text-[var(--color-text-tertiary)]" }, "默认静音，避免后台突然外放")
                ], -1)),
                createBaseVNode("input", {
                  type: "checkbox",
                  checked: !preferences.value.muted,
                  class: "h-4 w-4 accent-[var(--color-accent)]",
                  onChange: toggleMuted
                }, null, 40, _hoisted_23)
              ])
            ]),
            createBaseVNode("section", _hoisted_24, [
              _cache[8] || (_cache[8] = createBaseVNode("div", null, [
                createBaseVNode("h2", { class: "text-sm font-semibold" }, "2. 使用方式"),
                createBaseVNode("p", { class: "mt-1 text-[11px] text-[var(--color-text-tertiary)]" }, "不再需要记录桌面热区")
              ], -1)),
              createBaseVNode("div", _hoisted_25, [
                createBaseVNode("div", _hoisted_26, [
                  _cache[4] || (_cache[4] = createBaseVNode("div", null, [
                    createBaseVNode("div", { class: "text-xs font-medium" }, "播放 / 隐藏视频"),
                    createBaseVNode("div", { class: "mt-1 text-[10px] text-[var(--color-text-tertiary)]" }, "全局生效，位置取按键时光标所在处")
                  ], -1)),
                  createBaseVNode("kbd", _hoisted_27, toDisplayString(summonKeyText.value), 1)
                ])
              ]),
              createBaseVNode("ol", _hoisted_28, [
                _cache[7] || (_cache[7] = createBaseVNode("li", { class: "flex gap-3" }, [
                  createBaseVNode("span", { class: "flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-muted)] text-[10px] text-[var(--color-accent-hover)]" }, "1"),
                  createBaseVNode("span", null, "把鼠标移到想播放的位置，可以是桌面、浏览器或其他窗口上方。")
                ], -1)),
                createBaseVNode("li", _hoisted_29, [
                  _cache[5] || (_cache[5] = createBaseVNode("span", { class: "flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-muted)] text-[10px] text-[var(--color-accent-hover)]" }, "2", -1)),
                  createBaseVNode("span", null, "按下 " + toDisplayString(summonKeyText.value) + "，视频窗口会在鼠标附近出现并自动播放。", 1)
                ]),
                createBaseVNode("li", _hoisted_30, [
                  _cache[6] || (_cache[6] = createBaseVNode("span", { class: "flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-muted)] text-[10px] text-[var(--color-accent-hover)]" }, "3", -1)),
                  createBaseVNode("span", null, "再次按下隐藏；播放时用 " + toDisplayString(previousKeyText.value) + " / " + toDisplayString(nextKeyText.value) + " 切换视频。", 1)
                ])
              ]),
              _cache[9] || (_cache[9] = createBaseVNode("div", { class: "mt-4 rounded-xl border border-[var(--panel-border)] bg-[var(--color-bg-elevated)] px-3 py-3 text-[11px] leading-5 text-[var(--color-text-tertiary)]" }, " 浮窗不会拦截鼠标，也不会随鼠标移动；换位置时先隐藏，再移动鼠标并重新按下快捷键。快捷键可在“设置 → 全局快捷键”中修改。 ", -1))
            ])
          ])
        ])
      ]);
    };
  }
});
export {
  _sfc_main as default
};
