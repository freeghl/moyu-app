import { d as defineComponent, o as onMounted, c as createElementBlock, l as withKeys, z as withModifiers, b as createBaseVNode, F as Fragment, t as toDisplayString, i as createTextVNode, e as withDirectives, v as vModelText, g as createCommentVNode, r as renderList, m as ref, s as openBlock, K as useTabStore, N as useMoyuStore, w as watch, y as onBeforeUnmount, O as createBlock, f as unref, P as createStaticVNode, Q as vShow, n as normalizeStyle, q as computed, R as nextTick, L as normalizeClass, _ as _export_sfc } from "./index-BcNYS4r6.js";
import { u as useToolState } from "./useToolState-D3rYupCJ.js";
const _hoisted_1$1 = { class: "mx-auto max-w-3xl space-y-5" };
const _hoisted_2$1 = { class: "flex items-center justify-between gap-4" };
const _hoisted_3$1 = {
  key: 0,
  role: "status",
  class: "text-(--color-text-secondary)"
};
const _hoisted_4$1 = {
  key: 1,
  class: "flex items-center gap-3"
};
const _hoisted_5$1 = { class: "font-medium" };
const _hoisted_6$1 = { class: "grid gap-3 sm:grid-cols-[1fr_2fr]" };
const _hoisted_7$1 = { class: "grid gap-1.5 text-xs text-(--color-text-secondary)" };
const _hoisted_8$1 = ["disabled"];
const _hoisted_9$1 = { class: "grid gap-1.5 text-xs text-(--color-text-secondary)" };
const _hoisted_10$1 = ["disabled"];
const _hoisted_11$1 = { class: "flex items-center gap-3" };
const _hoisted_12$1 = ["disabled"];
const _hoisted_13$1 = ["disabled"];
const _hoisted_14$1 = {
  key: 0,
  role: "alert",
  class: "text-sm text-(--color-error)"
};
const _hoisted_15$1 = {
  key: 1,
  class: "text-(--color-text-secondary)"
};
const _hoisted_16$1 = {
  key: 2,
  class: "divide-y divide-(--color-border-default) rounded-lg border border-(--color-border-default)"
};
const _hoisted_17$1 = { class: "min-w-0" };
const _hoisted_18$1 = { class: "break-all font-medium" };
const _hoisted_19$1 = { class: "break-all text-xs text-(--color-text-secondary)" };
const _hoisted_20$1 = { class: "flex shrink-0 items-center gap-3 text-xs" };
const _hoisted_21$1 = ["disabled", "onClick"];
const _hoisted_22$1 = ["disabled"];
const _hoisted_23$1 = ["disabled", "onClick"];
const _hoisted_24 = ["disabled", "onClick"];
const _sfc_main$1 = /* @__PURE__ */ defineComponent({
  __name: "WebsiteManager",
  props: {
    sites: {},
    loading: { type: Boolean },
    saveChange: { type: Function }
  },
  emits: ["close", "reload"],
  setup(__props, { emit: __emit }) {
    const props = __props;
    const emit = __emit;
    const title = ref(null);
    const nameInput = ref(null);
    const editingId = ref();
    const deletingId = ref();
    const name = ref("");
    const url = ref("");
    const saving = ref(false);
    const error = ref("");
    onMounted(() => title.value?.focus());
    function clearForm() {
      editingId.value = void 0;
      name.value = "";
      url.value = "";
      error.value = "";
    }
    function edit(site) {
      deletingId.value = void 0;
      editingId.value = site.id;
      name.value = site.name;
      url.value = site.url;
      error.value = "";
      nameInput.value?.focus();
    }
    function confirmRemoval(site) {
      deletingId.value = site.id;
      error.value = "";
    }
    async function changeSite(change) {
      if (saving.value) return;
      saving.value = true;
      error.value = "";
      try {
        const result = await props.saveChange(change);
        if ("error" in result) {
          error.value = result.error;
          return;
        }
        if (change.type === "save" || change.id === editingId.value) clearForm();
        deletingId.value = void 0;
      } catch {
        error.value = "保存失败，请重试。";
      } finally {
        saving.value = false;
      }
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("section", {
        class: "min-h-0 flex-1 overflow-auto p-6 text-sm text-(--color-text-primary)",
        "aria-labelledby": "website-manager-title",
        onKeydown: _cache[6] || (_cache[6] = withKeys(withModifiers(($event) => emit("close"), ["stop"]), ["esc"]))
      }, [
        createBaseVNode("div", _hoisted_1$1, [
          createBaseVNode("header", _hoisted_2$1, [
            createBaseVNode("h2", {
              id: "website-manager-title",
              ref_key: "title",
              ref: title,
              tabindex: "-1",
              class: "text-lg font-semibold outline-none"
            }, "管理网站", 512),
            createBaseVNode("button", {
              type: "button",
              class: "rounded-md border border-(--color-border-default) px-3 py-1.5 hover:bg-(--color-bg-surface)",
              onClick: _cache[0] || (_cache[0] = ($event) => emit("close"))
            }, "返回编辑区")
          ]),
          __props.loading ? (openBlock(), createElementBlock("div", _hoisted_3$1, "正在读取网站列表…")) : __props.sites === null ? (openBlock(), createElementBlock("div", _hoisted_4$1, [
            _cache[7] || (_cache[7] = createBaseVNode("p", {
              role: "alert",
              class: "text-(--color-error)"
            }, "无法读取网站列表。", -1)),
            createBaseVNode("button", {
              type: "button",
              class: "text-(--color-accent-hover) hover:underline",
              onClick: _cache[1] || (_cache[1] = ($event) => emit("reload"))
            }, "重试")
          ])) : (openBlock(), createElementBlock(Fragment, { key: 2 }, [
            createBaseVNode("form", {
              class: "space-y-3 rounded-lg border border-(--color-border-default) bg-(--color-bg-elevated) p-4",
              onSubmit: _cache[4] || (_cache[4] = withModifiers(($event) => changeSite({ type: "save", id: editingId.value, name: name.value, url: url.value }), ["prevent"]))
            }, [
              createBaseVNode("h3", _hoisted_5$1, toDisplayString(editingId.value ? "编辑网站" : "新增网站"), 1),
              createBaseVNode("div", _hoisted_6$1, [
                createBaseVNode("label", _hoisted_7$1, [
                  _cache[8] || (_cache[8] = createTextVNode(" 网站名称 ", -1)),
                  withDirectives(createBaseVNode("input", {
                    ref_key: "nameInput",
                    ref: nameInput,
                    "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => name.value = $event),
                    required: "",
                    disabled: saving.value,
                    class: "rounded-md border border-(--color-border-default) bg-(--color-bg-base) px-3 py-2 text-sm text-(--color-text-primary)"
                  }, null, 8, _hoisted_8$1), [
                    [vModelText, name.value]
                  ])
                ]),
                createBaseVNode("label", _hoisted_9$1, [
                  _cache[9] || (_cache[9] = createTextVNode(" HTTPS 网址 ", -1)),
                  withDirectives(createBaseVNode("input", {
                    "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => url.value = $event),
                    required: "",
                    type: "url",
                    placeholder: "https://example.com/",
                    disabled: saving.value,
                    class: "rounded-md border border-(--color-border-default) bg-(--color-bg-base) px-3 py-2 text-sm text-(--color-text-primary)"
                  }, null, 8, _hoisted_10$1), [
                    [vModelText, url.value]
                  ])
                ])
              ]),
              createBaseVNode("div", _hoisted_11$1, [
                createBaseVNode("button", {
                  type: "submit",
                  disabled: saving.value,
                  class: "rounded-md bg-(--color-accent) px-3 py-1.5 text-white hover:bg-(--color-accent-hover) disabled:opacity-50"
                }, "保存网站", 8, _hoisted_12$1),
                editingId.value ? (openBlock(), createElementBlock("button", {
                  key: 0,
                  type: "button",
                  disabled: saving.value,
                  class: "text-(--color-text-secondary) hover:underline",
                  onClick: clearForm
                }, "取消编辑", 8, _hoisted_13$1)) : createCommentVNode("", true)
              ])
            ], 32),
            error.value ? (openBlock(), createElementBlock("p", _hoisted_14$1, toDisplayString(error.value), 1)) : createCommentVNode("", true),
            __props.sites.length === 0 ? (openBlock(), createElementBlock("p", _hoisted_15$1, "暂无网站，可在上方添加。")) : (openBlock(), createElementBlock("ul", _hoisted_16$1, [
              (openBlock(true), createElementBlock(Fragment, null, renderList(__props.sites, (site) => {
                return openBlock(), createElementBlock("li", {
                  key: site.id,
                  class: "flex items-center justify-between gap-4 px-4 py-3"
                }, [
                  createBaseVNode("div", _hoisted_17$1, [
                    createBaseVNode("p", _hoisted_18$1, toDisplayString(site.name), 1),
                    createBaseVNode("p", _hoisted_19$1, toDisplayString(site.url), 1)
                  ]),
                  createBaseVNode("div", _hoisted_20$1, [
                    deletingId.value === site.id ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
                      createBaseVNode("button", {
                        type: "button",
                        disabled: saving.value,
                        class: "text-(--color-error) hover:underline",
                        onClick: ($event) => changeSite({ type: "remove", id: site.id })
                      }, "确认删除", 8, _hoisted_21$1),
                      createBaseVNode("button", {
                        type: "button",
                        disabled: saving.value,
                        class: "text-(--color-text-secondary) hover:underline",
                        onClick: _cache[5] || (_cache[5] = ($event) => deletingId.value = void 0)
                      }, "取消", 8, _hoisted_22$1)
                    ], 64)) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
                      createBaseVNode("button", {
                        type: "button",
                        disabled: saving.value,
                        class: "text-(--color-accent-hover) hover:underline",
                        onClick: ($event) => edit(site)
                      }, "编辑", 8, _hoisted_23$1),
                      createBaseVNode("button", {
                        type: "button",
                        disabled: saving.value,
                        class: "text-(--color-text-secondary) hover:underline",
                        onClick: ($event) => confirmRemoval(site)
                      }, "删除", 8, _hoisted_24)
                    ], 64))
                  ])
                ]);
              }), 128))
            ]))
          ], 64))
        ])
      ], 32);
    };
  }
});
const _hoisted_1 = { class: "flex h-9 shrink-0 items-center gap-2 border-b border-(--color-border-muted) px-3 text-xs text-(--color-text-secondary)" };
const _hoisted_2 = { class: "flex min-w-0 flex-1 items-end gap-1 overflow-x-auto" };
const _hoisted_3 = ["onClick"];
const _hoisted_4 = { class: "truncate" };
const _hoisted_5 = ["onClick"];
const _hoisted_6 = { class: "relative shrink-0" };
const _hoisted_7 = {
  key: 0,
  class: "absolute right-0 top-full z-30 mt-1 max-h-72 w-60 overflow-auto rounded-md border border-(--panel-border) bg-(--panel-strong-bg) p-1 shadow-xl backdrop-blur-md"
};
const _hoisted_8 = ["onClick"];
const _hoisted_9 = { class: "relative min-h-0 flex-1" };
const _hoisted_10 = ["id", "src"];
const _hoisted_11 = {
  key: 0,
  class: "flex h-full items-center justify-center text-sm text-(--color-text-tertiary)"
};
const _hoisted_12 = { class: "flex min-h-0 flex-1 flex-col font-mono text-sm leading-6" };
const _hoisted_13 = { class: "relative w-12 shrink-0 bg-(--color-bg-elevated) text-(--color-text-tertiary)" };
const _hoisted_14 = {
  class: "absolute inset-x-0 top-0 bottom-8 overflow-hidden",
  "aria-hidden": "true"
};
const _hoisted_15 = { class: "absolute inset-x-0 bottom-0" };
const _hoisted_16 = {
  key: 0,
  class: "absolute bottom-full left-1 z-20 max-h-72 w-60 overflow-auto rounded-md border border-(--panel-border) bg-(--panel-strong-bg) p-1 font-sans text-xs shadow-xl backdrop-blur-md"
};
const _hoisted_17 = ["onClick"];
const _hoisted_18 = { class: "relative min-w-0 flex-1" };
const _hoisted_19 = { class: "flex items-center gap-1.5 text-(--color-text-secondary)" };
const _hoisted_20 = {
  key: 0,
  class: "rounded bg-(--color-accent-muted) px-1.5 py-0.5 text-(--color-accent-hover)"
};
const _hoisted_21 = { class: "ml-auto flex items-center gap-0.5" };
const _hoisted_22 = ["title"];
const _hoisted_23 = {
  role: "alert",
  class: "text-(--color-error)"
};
const CHROME_HEIGHT = 34;
const DEFAULT_CODE = `export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, '0'))
    .join(':')
}

formatDuration(90)
`;
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "index",
  setup(__props) {
    const tabStore = useTabStore();
    const moyu = useMoyuStore();
    const state = useToolState("moyu-resources", {
      openSiteIds: [],
      activeSiteId: "",
      previewSiteId: "",
      code: DEFAULT_CODE
    });
    const active = computed(() => tabStore.activeTab?.toolId === "moyu-resources");
    const sites = ref(null);
    const loadingSites = ref(false);
    const managerOpen = ref(false);
    const sitePickerOpen = ref(false);
    const root = ref(null);
    const previewArea = ref(null);
    const editor = ref(null);
    const trigger = ref(null);
    const scrollTop = ref(0);
    const previewError = ref("");
    const preview = ref({ phase: "hidden", pinned: false, fullscreen: false });
    const openSites = computed(() => {
      const available = sites.value ?? [];
      return state.value.openSiteIds.map((id) => available.find((site) => site.id === id)).filter((site) => Boolean(site));
    });
    const activeSite = computed(() => sites.value?.find((site) => site.id === state.value.activeSiteId));
    const previewSite = computed(() => sites.value?.find((site) => site.id === state.value.previewSiteId) ?? activeSite.value);
    const lineCount = computed(() => state.value.code.split("\n").length);
    const code = computed({
      get: () => state.value.code,
      set: (value) => {
        state.value.code = value;
      }
    });
    let hoverTimer;
    let unsubscribeState;
    function rect(element) {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x, y, width, height };
    }
    function cancelHover() {
      clearTimeout(hoverTimer);
      hoverTimer = void 0;
    }
    function updateSiteState(updated) {
      sites.value = updated;
      const availableIds = new Set(updated.map((site) => site.id));
      const openIds = state.value.openSiteIds.filter((id) => availableIds.has(id));
      if (!openIds.length && updated[0]) openIds.push(updated[0].id);
      state.value.openSiteIds = openIds;
      if (!openIds.includes(state.value.activeSiteId)) {
        state.value.activeSiteId = openIds[0] ?? "";
      }
      if (!availableIds.has(state.value.previewSiteId)) {
        state.value.previewSiteId = state.value.activeSiteId || updated[0]?.id || "";
      }
    }
    function openSite(id) {
      if (!sites.value?.some((site) => site.id === id)) return;
      if (!state.value.openSiteIds.includes(id)) state.value.openSiteIds.push(id);
      state.value.activeSiteId = id;
      state.value.previewSiteId = id;
      sitePickerOpen.value = false;
      moyu.bossMode = false;
      hidePreview();
    }
    function switchSite(id) {
      state.value.activeSiteId = id;
      state.value.previewSiteId = id;
      hidePreview();
      updateAudio();
    }
    function closeSite(id) {
      const index2 = state.value.openSiteIds.indexOf(id);
      if (index2 === -1) return;
      state.value.openSiteIds.splice(index2, 1);
      if (state.value.activeSiteId === id) {
        state.value.activeSiteId = state.value.openSiteIds[Math.min(index2, state.value.openSiteIds.length - 1)] ?? "";
      }
      if (state.value.previewSiteId === id) {
        state.value.previewSiteId = state.value.activeSiteId || sites.value?.[0]?.id || "";
      }
      hidePreview();
      updateAudio();
    }
    function choosePreviewSite(id) {
      state.value.previewSiteId = id;
      sitePickerOpen.value = false;
      trigger.value?.focus();
    }
    function updateAudio() {
      void nextTick(() => {
        root.value?.querySelectorAll("webview").forEach((element) => {
          const view = element;
          try {
            view.setAudioMuted?.(moyu.bossMode || element.id !== `moyu-site-${state.value.activeSiteId}`);
          } catch {
          }
        });
      });
    }
    async function showPreview(mode) {
      const api = window.api?.sitePreview;
      const element = previewArea.value;
      const siteId = state.value.previewSiteId;
      if (!api || !element || !siteId || !moyu.bossMode) return;
      const request = {
        siteId,
        editor: rect(element),
        chromeTop: CHROME_HEIGHT,
        mode
      };
      if (mode === "peek") {
        if (!trigger.value) return;
        request.trigger = rect(trigger.value);
      }
      previewError.value = "";
      try {
        await api.show(request);
      } catch {
        previewError.value = "站点加载失败，请检查网络后重试";
      }
    }
    function queuePreview(event) {
      if (event.pointerType === "touch" || event.pointerType === "pen") return;
      if (!active.value || !moyu.bossMode || managerOpen.value || !state.value.previewSiteId) return;
      if (preview.value.phase !== "hidden") return;
      cancelHover();
      hoverTimer = setTimeout(() => {
        hoverTimer = void 0;
        void showPreview("peek");
      }, 300);
    }
    function hidePreview() {
      cancelHover();
      previewError.value = "";
      void window.api?.sitePreview.hide();
    }
    function togglePinned() {
      cancelHover();
      if (preview.value.phase === "hidden") {
        void showPreview("pinned");
        return;
      }
      if (preview.value.pinned) void window.api?.sitePreview.command("close");
      else void window.api?.sitePreview.pin(true);
    }
    function runCommand(command) {
      void window.api?.sitePreview.command(command);
    }
    function togglePinState() {
      if (preview.value.pinned) runCommand("close");
      else void window.api?.sitePreview.pin(true);
    }
    async function saveChange(change) {
      const api = window.api?.sitePreview;
      if (!api) return { error: "网站管理不可用" };
      const result = await api.changeSite(change);
      if ("sites" in result) updateSiteState(result.sites);
      return result;
    }
    async function loadSites() {
      const api = window.api?.sitePreview;
      if (!api || loadingSites.value) return;
      loadingSites.value = true;
      try {
        updateSiteState(await api.listSites());
      } catch {
        sites.value = null;
      } finally {
        loadingSites.value = false;
      }
    }
    function openManager() {
      hidePreview();
      sitePickerOpen.value = false;
      managerOpen.value = true;
    }
    function closeManager() {
      managerOpen.value = false;
    }
    function handleEditorKeydown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        togglePinned();
        return;
      }
      if (event.key === "Escape") {
        hidePreview();
        return;
      }
      if (event.key === "Tab") {
        event.preventDefault();
        const element = editor.value;
        if (!element) return;
        const start = element.selectionStart;
        const end = element.selectionEnd;
        code.value = `${state.value.code.slice(0, start)}  ${state.value.code.slice(end)}`;
        void nextTick(() => {
          element.selectionStart = start + 2;
          element.selectionEnd = start + 2;
        });
      }
    }
    function openCookieSync() {
      moyu.cookieTargetUrl = activeSite.value?.url ?? "";
      tabStore.openTool("cookie-sync");
    }
    async function consumePendingSite() {
      const targetId = moyu.pendingOpenSiteId;
      if (!targetId) return;
      moyu.pendingOpenSiteId = null;
      await loadSites();
      if (!sites.value?.some((site) => site.id === targetId)) return;
      openSite(targetId);
      void nextTick(() => {
        const view = root.value?.querySelector(`#moyu-site-${CSS.escape(targetId)}`);
        try {
          view?.reload?.();
        } catch {
        }
      });
    }
    watch(active, (isActive) => {
      if (!isActive) {
        managerOpen.value = false;
        sitePickerOpen.value = false;
        hidePreview();
      } else {
        void consumePendingSite();
      }
    }, { flush: "sync" });
    watch(() => moyu.pendingOpenSiteId, (id) => {
      if (id && active.value) void consumePendingSite();
    });
    watch(() => moyu.bossMode, (bossMode) => {
      if (!bossMode) hidePreview();
      updateAudio();
    });
    watch(() => state.value.activeSiteId, updateAudio);
    onMounted(async () => {
      unsubscribeState = window.api?.sitePreview.onState((next) => {
        preview.value = next;
        if (next.phase === "ready" || next.phase === "hidden") previewError.value = "";
      });
      await loadSites();
      await consumePendingSite();
      updateAudio();
    });
    onBeforeUnmount(() => {
      unsubscribeState?.();
      hidePreview();
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("section", {
        ref_key: "root",
        ref: root,
        class: "flex h-full min-h-0 flex-col bg-(--color-bg-base)",
        onKeydown: withKeys(hidePreview, ["esc"])
      }, [
        managerOpen.value ? (openBlock(), createBlock(_sfc_main$1, {
          key: 0,
          sites: sites.value,
          loading: loadingSites.value,
          "save-change": saveChange,
          onReload: loadSites,
          onClose: closeManager
        }, null, 8, ["sites", "loading"])) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
          createBaseVNode("header", _hoisted_1, [
            !unref(moyu).bossMode ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
              createBaseVNode("div", _hoisted_2, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(openSites.value, (site) => {
                  return openBlock(), createElementBlock("div", {
                    key: site.id,
                    class: normalizeClass(["flex h-8 max-w-52 shrink-0 cursor-pointer items-center gap-2 border-r border-(--color-border-muted) px-3", site.id === unref(state).activeSiteId ? "bg-(--color-bg-base) text-(--color-text-primary)" : "hover:bg-(--color-bg-overlay)"]),
                    onClick: ($event) => switchSite(site.id)
                  }, [
                    createBaseVNode("span", _hoisted_4, toDisplayString(site.name), 1),
                    createBaseVNode("button", {
                      class: "shrink-0 opacity-50 hover:opacity-100",
                      title: "关闭站点",
                      onClick: withModifiers(($event) => closeSite(site.id), ["stop"])
                    }, "×", 8, _hoisted_5)
                  ], 10, _hoisted_3);
                }), 128))
              ]),
              createBaseVNode("div", _hoisted_6, [
                createBaseVNode("button", {
                  class: "rounded px-2 py-1 hover:bg-(--color-bg-overlay)",
                  title: "打开站点",
                  onClick: _cache[0] || (_cache[0] = ($event) => sitePickerOpen.value = !sitePickerOpen.value)
                }, "＋ 站点"),
                sitePickerOpen.value ? (openBlock(), createElementBlock("ul", _hoisted_7, [
                  (openBlock(true), createElementBlock(Fragment, null, renderList(sites.value, (site) => {
                    return openBlock(), createElementBlock("li", {
                      key: site.id
                    }, [
                      createBaseVNode("button", {
                        class: "w-full cursor-pointer rounded px-3 py-2 text-left text-xs hover:bg-(--color-bg-overlay)",
                        onClick: ($event) => openSite(site.id)
                      }, toDisplayString(site.name), 9, _hoisted_8)
                    ]);
                  }), 128)),
                  createBaseVNode("li", { class: "border-t border-(--color-border-muted)" }, [
                    createBaseVNode("button", {
                      class: "w-full cursor-pointer rounded px-3 py-2 text-left text-xs hover:bg-(--color-bg-overlay)",
                      onClick: openManager
                    }, "管理网站…")
                  ])
                ])) : createCommentVNode("", true)
              ]),
              createBaseVNode("button", {
                class: "shrink-0 rounded px-2 py-1 hover:bg-(--color-bg-overlay)",
                title: "导入/同步当前站点 Cookie",
                onClick: openCookieSync
              }, "🍪 Cookie"),
              createBaseVNode("button", {
                class: "shrink-0 rounded px-2 py-1 hover:bg-(--color-bg-overlay)",
                onClick: openManager
              }, "管理网站"),
              createBaseVNode("button", {
                class: "shrink-0 rounded px-2 py-1 text-(--color-accent-hover) hover:bg-(--color-bg-overlay)",
                onClick: _cache[1] || (_cache[1] = ($event) => unref(moyu).bossMode = true)
              }, "老板模式")
            ], 64)) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
              _cache[11] || (_cache[11] = createStaticVNode('<span class="min-w-0 flex-1 truncate font-mono" data-v-0b352390>format-duration.ts</span><span class="hidden text-[11px] whitespace-nowrap text-(--color-text-tertiary) xl:inline" data-v-0b352390>悬停左下角 ⋯ 快速预览</span><div class="hidden items-center gap-1 xl:flex" data-v-0b352390><span class="kbd-badge" data-v-0b352390>Ctrl</span><span class="kbd-badge" data-v-0b352390>Enter</span><span class="ml-1 text-[11px] whitespace-nowrap text-(--color-text-tertiary)" data-v-0b352390>钉住预览</span></div>', 3))
            ], 64))
          ]),
          withDirectives(createBaseVNode("div", _hoisted_9, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(openSites.value, (site) => {
              return withDirectives((openBlock(), createElementBlock("webview", {
                id: `moyu-site-${site.id}`,
                key: site.id,
                src: site.url,
                class: "absolute inset-0 h-full w-full",
                partition: "moyu-sites",
                webpreferences: "nodeIntegration=false, contextIsolation=true, sandbox=true",
                onDomReady: updateAudio
              }, null, 40, _hoisted_10)), [
                [vShow, site.id === unref(state).activeSiteId]
              ]);
            }), 128)),
            !openSites.value.length ? (openBlock(), createElementBlock("div", _hoisted_11, " 从右上角“站点”选择网站开始摸鱼 ")) : createCommentVNode("", true)
          ], 512), [
            [vShow, !unref(moyu).bossMode]
          ]),
          withDirectives(createBaseVNode("div", _hoisted_12, [
            _cache[13] || (_cache[13] = createBaseVNode("div", { class: "flex items-center gap-2 border-b border-(--color-border-muted) px-4 py-1.5 text-[11px] text-(--color-text-tertiary)" }, [
              createBaseVNode("span", null, "src > utils > format-duration.ts"),
              createBaseVNode("span", { class: "ml-auto" }, "TypeScript")
            ], -1)),
            createBaseVNode("div", {
              ref_key: "previewArea",
              ref: previewArea,
              class: "flex min-h-0 flex-1"
            }, [
              createBaseVNode("div", _hoisted_13, [
                createBaseVNode("div", _hoisted_14, [
                  createBaseVNode("div", {
                    class: "pt-3 pr-3 text-right",
                    style: normalizeStyle({ transform: `translateY(-${scrollTop.value}px)` })
                  }, [
                    (openBlock(true), createElementBlock(Fragment, null, renderList(lineCount.value, (line) => {
                      return openBlock(), createElementBlock("div", { key: line }, toDisplayString(line), 1);
                    }), 128))
                  ], 4)
                ]),
                createBaseVNode("div", _hoisted_15, [
                  createBaseVNode("button", {
                    ref_key: "trigger",
                    ref: trigger,
                    type: "button",
                    class: "block h-8 w-full cursor-pointer border-t border-dashed border-(--color-border-default) text-(--color-text-tertiary) hover:bg-(--color-bg-overlay)",
                    "aria-label": "选择预览站点",
                    onPointerenter: queuePreview,
                    onPointerleave: cancelHover,
                    onClick: _cache[2] || (_cache[2] = ($event) => sitePickerOpen.value = !sitePickerOpen.value)
                  }, "⋯", 544),
                  sitePickerOpen.value ? (openBlock(), createElementBlock("ul", _hoisted_16, [
                    (openBlock(true), createElementBlock(Fragment, null, renderList(sites.value, (site) => {
                      return openBlock(), createElementBlock("li", {
                        key: site.id
                      }, [
                        createBaseVNode("button", {
                          class: normalizeClass(["w-full cursor-pointer rounded px-3 py-2 text-left hover:bg-(--color-bg-overlay)", site.id === unref(state).previewSiteId ? "text-(--color-accent-hover)" : "text-(--color-text-secondary)"]),
                          onClick: ($event) => choosePreviewSite(site.id)
                        }, toDisplayString(site.name), 11, _hoisted_17)
                      ]);
                    }), 128)),
                    createBaseVNode("li", { class: "border-t border-(--color-border-muted)" }, [
                      createBaseVNode("button", {
                        class: "w-full cursor-pointer rounded px-3 py-2 text-left text-(--color-text-secondary) hover:bg-(--color-bg-overlay)",
                        onClick: openManager
                      }, "管理网站")
                    ])
                  ])) : createCommentVNode("", true)
                ])
              ]),
              createBaseVNode("div", _hoisted_18, [
                preview.value.phase !== "hidden" ? (openBlock(), createElementBlock("div", {
                  key: 0,
                  class: "absolute inset-x-0 top-0 z-10 flex items-center gap-1.5 border-b border-(--color-border-default) bg-(--color-bg-surface) px-3 text-[11px]",
                  style: normalizeStyle({ height: `${CHROME_HEIGHT}px` })
                }, [
                  createBaseVNode("span", _hoisted_19, [
                    createBaseVNode("span", {
                      class: "inline-block h-1.5 w-1.5 rounded-full",
                      style: normalizeStyle({ background: preview.value.phase === "ready" ? "var(--color-success)" : preview.value.phase === "error" ? "var(--color-error)" : "var(--color-warning)" })
                    }, null, 4),
                    createTextVNode(" " + toDisplayString(preview.value.phase === "loading" ? "加载中…" : preview.value.phase === "error" ? "加载失败" : previewSite.value?.name ?? "预览"), 1)
                  ]),
                  preview.value.pinned ? (openBlock(), createElementBlock("span", _hoisted_20, "已钉住")) : createCommentVNode("", true),
                  createBaseVNode("div", _hoisted_21, [
                    createBaseVNode("button", {
                      class: "cursor-pointer rounded px-1.5 py-1 hover:bg-(--color-bg-overlay)",
                      title: "后退 (Alt + ←)",
                      onClick: _cache[3] || (_cache[3] = ($event) => runCommand("back"))
                    }, "←"),
                    createBaseVNode("button", {
                      class: "cursor-pointer rounded px-1.5 py-1 hover:bg-(--color-bg-overlay)",
                      title: "前进 (Alt + →)",
                      onClick: _cache[4] || (_cache[4] = ($event) => runCommand("forward"))
                    }, "→"),
                    createBaseVNode("button", {
                      class: "cursor-pointer rounded px-1.5 py-1 hover:bg-(--color-bg-overlay)",
                      title: "刷新 (Ctrl + R)",
                      onClick: _cache[5] || (_cache[5] = ($event) => runCommand("reload"))
                    }, "⟳"),
                    createBaseVNode("button", {
                      class: "cursor-pointer rounded px-1.5 py-1 hover:bg-(--color-bg-overlay)",
                      title: preview.value.pinned ? "取消钉住" : "钉住预览",
                      onClick: togglePinState
                    }, "📌", 8, _hoisted_22),
                    createBaseVNode("button", {
                      class: "cursor-pointer rounded px-1.5 py-1 hover:bg-(--color-bg-overlay)",
                      title: "全屏（Esc 退出）",
                      onClick: _cache[6] || (_cache[6] = ($event) => runCommand("fullscreen"))
                    }, "⛶"),
                    createBaseVNode("button", {
                      class: "cursor-pointer rounded px-1.5 py-1 text-(--color-error) hover:bg-(--color-bg-overlay)",
                      title: "关闭预览 (Esc)",
                      onClick: _cache[7] || (_cache[7] = ($event) => runCommand("close"))
                    }, "✕")
                  ])
                ], 4)) : createCommentVNode("", true),
                preview.value.phase === "loading" ? (openBlock(), createElementBlock("div", {
                  key: 1,
                  class: "absolute inset-x-0 bottom-0 z-10 flex flex-col gap-2 overflow-hidden bg-(--panel-strong-bg) px-4 py-4 backdrop-blur-md",
                  style: normalizeStyle({ top: `${CHROME_HEIGHT}px` }),
                  "aria-hidden": "true"
                }, [..._cache[12] || (_cache[12] = [
                  createBaseVNode("div", { class: "skeleton h-3 w-1/3 rounded" }, null, -1),
                  createBaseVNode("div", { class: "skeleton h-3 w-2/3 rounded" }, null, -1),
                  createBaseVNode("div", { class: "skeleton h-3 w-1/2 rounded" }, null, -1),
                  createBaseVNode("div", { class: "skeleton mt-2 h-24 w-full rounded" }, null, -1)
                ])], 4)) : createCommentVNode("", true),
                previewError.value || preview.value.phase === "error" ? (openBlock(), createElementBlock("div", {
                  key: 2,
                  class: "absolute inset-x-0 bottom-0 z-10 bg-(--panel-strong-bg) px-4 py-4 text-xs backdrop-blur-md",
                  style: normalizeStyle({ top: `${CHROME_HEIGHT}px` })
                }, [
                  createBaseVNode("p", _hoisted_23, toDisplayString(previewError.value || "站点加载失败，请检查网络后重试"), 1),
                  createBaseVNode("button", {
                    class: "mt-2 text-(--color-accent-hover) hover:underline",
                    onClick: _cache[8] || (_cache[8] = ($event) => showPreview("pinned"))
                  }, "重试")
                ], 4)) : createCommentVNode("", true),
                withDirectives(createBaseVNode("textarea", {
                  ref_key: "editor",
                  ref: editor,
                  "onUpdate:modelValue": _cache[9] || (_cache[9] = ($event) => code.value = $event),
                  class: "h-full w-full resize-none bg-transparent px-4 py-3 text-(--color-text-primary) outline-none",
                  "aria-label": "TypeScript 代码编辑区",
                  wrap: "off",
                  spellcheck: "false",
                  onScroll: _cache[10] || (_cache[10] = ($event) => scrollTop.value = editor.value?.scrollTop ?? 0),
                  onKeydown: handleEditorKeydown
                }, null, 544), [
                  [vModelText, code.value]
                ])
              ])
            ], 512),
            _cache[14] || (_cache[14] = createStaticVNode('<div class="h-44 shrink-0 border-t border-(--color-border-muted) bg-(--color-bg-base)" data-v-0b352390><div class="flex h-8 items-center gap-4 border-b border-(--color-border-muted) px-4 text-[11px] text-(--color-text-tertiary)" data-v-0b352390><span data-v-0b352390>TERMINAL</span><span class="border-b border-(--color-text-tertiary) py-1" data-v-0b352390>bash</span><span data-v-0b352390>python</span></div><div class="space-y-1 px-4 py-2 text-[12px] leading-5 text-(--color-text-secondary)" data-v-0b352390><div data-v-0b352390><span class="text-(--color-success)" data-v-0b352390>user@workstation</span>:~/project$ python -m pytest tests/ -v</div><div data-v-0b352390>collected 24 items</div><div class="text-(--color-success)" data-v-0b352390>tests/test_processor.py::test_batch PASSED [ 8%]</div><div class="text-(--color-success)" data-v-0b352390>tests/test_processor.py::test_report PASSED [100%]</div><div class="terminal-cursor" data-v-0b352390>▋</div></div></div>', 1))
          ], 512), [
            [vShow, unref(moyu).bossMode]
          ])
        ], 64))
      ], 544);
    };
  }
});
const index = /* @__PURE__ */ _export_sfc(_sfc_main, [["__scopeId", "data-v-0b352390"]]);
export {
  index as default
};
