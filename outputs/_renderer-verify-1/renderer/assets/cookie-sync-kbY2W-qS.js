import { d as defineComponent, K as useTabStore, N as useMoyuStore, w as watch, o as onMounted, c as createElementBlock, b as createBaseVNode, f as unref, e as withDirectives, v as vModelText, t as toDisplayString, g as createCommentVNode, F as Fragment, r as renderList, L as normalizeClass, h as vModelSelect, k as vModelCheckbox, m as ref, q as computed, s as openBlock } from "./index-BcNYS4r6.js";
const _hoisted_1 = { class: "flex h-full min-h-0 flex-col overflow-auto bg-(--color-bg-base) p-5 text-xs text-(--color-text-primary)" };
const _hoisted_2 = { class: "mx-auto flex w-full max-w-4xl flex-col gap-4" };
const _hoisted_3 = { class: "flex items-center justify-between border-b border-(--color-border-muted) pb-3" };
const _hoisted_4 = { class: "rounded-lg border border-(--color-border-muted) bg-(--color-bg-elevated) p-4" };
const _hoisted_5 = { class: "flex flex-wrap items-center gap-2" };
const _hoisted_6 = {
  key: 0,
  class: "mt-2.5 flex flex-wrap items-center gap-1.5"
};
const _hoisted_7 = ["onClick"];
const _hoisted_8 = { class: "rounded-lg border border-(--color-border-muted) bg-(--color-bg-elevated) p-4" };
const _hoisted_9 = { class: "mb-3 flex items-center gap-2" };
const _hoisted_10 = { class: "ml-auto flex rounded border border-(--color-border-default) p-0.5" };
const _hoisted_11 = { class: "flex flex-wrap items-center gap-2" };
const _hoisted_12 = {
  key: 0,
  value: "",
  disabled: ""
};
const _hoisted_13 = ["value"];
const _hoisted_14 = ["disabled"];
const _hoisted_15 = ["disabled"];
const _hoisted_16 = {
  key: 0,
  class: "mt-2"
};
const _hoisted_17 = { class: "mt-2 flex justify-end" };
const _hoisted_18 = ["disabled"];
const _hoisted_19 = {
  key: 0,
  class: "rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-rose-300"
};
const _hoisted_20 = {
  key: 1,
  class: "rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-amber-200"
};
const _hoisted_21 = {
  key: 2,
  class: "rounded border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-emerald-300"
};
const _hoisted_22 = { class: "rounded-lg border border-(--color-border-muted) bg-(--color-bg-elevated) p-4" };
const _hoisted_23 = { class: "mb-3 flex flex-wrap items-center justify-between gap-2" };
const _hoisted_24 = { class: "flex items-center gap-3" };
const _hoisted_25 = { class: "font-medium text-(--color-text-secondary)" };
const _hoisted_26 = { class: "flex cursor-pointer items-center gap-1.5 text-(--color-text-tertiary)" };
const _hoisted_27 = { class: "flex flex-wrap items-center gap-3" };
const _hoisted_28 = { class: "flex cursor-pointer items-center gap-1.5" };
const _hoisted_29 = { class: "flex cursor-pointer items-center gap-1.5" };
const _hoisted_30 = { class: "flex cursor-pointer items-center gap-1.5 text-(--color-text-tertiary)" };
const _hoisted_31 = {
  key: 0,
  class: "max-h-64 overflow-auto rounded border border-(--color-border-muted) bg-(--color-bg-base)"
};
const _hoisted_32 = { class: "w-full border-collapse text-left text-[11px]" };
const _hoisted_33 = { class: "sticky top-0 bg-(--color-bg-elevated) text-(--color-text-tertiary)" };
const _hoisted_34 = { class: "w-8 px-2 py-1.5" };
const _hoisted_35 = { class: "px-2 py-1.5" };
const _hoisted_36 = ["onUpdate:modelValue"];
const _hoisted_37 = { class: "max-w-40 truncate px-2 py-1.5 font-mono font-medium" };
const _hoisted_38 = { class: "max-w-56 truncate px-2 py-1.5 font-mono text-(--color-text-secondary)" };
const _hoisted_39 = { class: "px-2 py-1.5 text-(--color-text-tertiary)" };
const _hoisted_40 = { class: "px-2 py-1.5 text-(--color-text-tertiary)" };
const _hoisted_41 = { class: "px-2 py-1.5 whitespace-nowrap text-(--color-text-tertiary)" };
const _hoisted_42 = {
  key: 0,
  class: "mr-1 rounded bg-(--color-bg-overlay) px-1"
};
const _hoisted_43 = {
  key: 1,
  class: "rounded bg-(--color-bg-overlay) px-1"
};
const _hoisted_44 = {
  key: 1,
  class: "rounded border border-dashed border-(--color-border-muted) py-8 text-center text-(--color-text-tertiary)"
};
const _hoisted_45 = { class: "mt-4 flex flex-wrap justify-end gap-2" };
const _hoisted_46 = ["disabled"];
const _hoisted_47 = ["disabled"];
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "index",
  setup(__props) {
    const tabStore = useTabStore();
    const moyu = useMoyuStore();
    const sites = ref([]);
    const targetUrl = ref("");
    const sourceMode = ref("browser");
    const profiles = ref([]);
    const selectedProfilePath = ref("");
    const customProfilePath = ref("");
    const detecting = ref(false);
    const cookieText = ref("");
    const reading = ref(false);
    const injecting = ref(false);
    const showValues = ref(false);
    const cookies = ref([]);
    const injectedCookies = ref([]);
    const targetPartitions = ref(["moyu-sites", "site-preview"]);
    const clearExisting = ref(false);
    const warningMsg = ref("");
    const errorMsg = ref("");
    const statusMsg = ref("");
    const activeProfile = computed(
      () => profiles.value.find((p) => p.profilePath === selectedProfilePath.value)
    );
    const selectedCookies = computed(() => cookies.value.filter((c) => c.selected));
    const allSelected = computed({
      get: () => cookies.value.length > 0 && cookies.value.every((c) => c.selected),
      set: (checked) => {
        cookies.value.forEach((c) => {
          c.selected = checked;
        });
      }
    });
    function normalizeSiteUrl(raw) {
      const trimmed = raw.trim();
      if (!trimmed) return "";
      return /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`;
    }
    function clearFeedback() {
      warningMsg.value = "";
      errorMsg.value = "";
      statusMsg.value = "";
    }
    async function loadSites() {
      try {
        sites.value = await window.api?.sitePreview.listSites() ?? [];
        if (!targetUrl.value && sites.value[0]) {
          targetUrl.value = sites.value[0].url;
        }
      } catch {
        sites.value = [];
      }
    }
    async function detectBrowsers() {
      detecting.value = true;
      clearFeedback();
      try {
        profiles.value = await window.api?.cookieSync.detectBrowsers() ?? [];
        if (!selectedProfilePath.value && profiles.value[0]) {
          selectedProfilePath.value = profiles.value[0].profilePath;
        }
      } catch (err) {
        errorMsg.value = err instanceof Error ? err.message : "检测本地浏览器失败";
      } finally {
        detecting.value = false;
      }
    }
    async function pickCustomDir() {
      const dir = await window.api?.cookieSync.selectProfileDir();
      if (!dir) return;
      customProfilePath.value = dir;
      selectedProfilePath.value = "__custom__";
    }
    async function readFromBrowser() {
      clearFeedback();
      const url = normalizeSiteUrl(targetUrl.value);
      if (!url) {
        errorMsg.value = "请先输入或选择目标网站";
        return;
      }
      const isCustom = selectedProfilePath.value === "__custom__";
      const profilePath = isCustom ? customProfilePath.value.trim() : selectedProfilePath.value;
      if (!profilePath) {
        errorMsg.value = "请先选择浏览器配置目录";
        return;
      }
      reading.value = true;
      try {
        const res = await window.api?.cookieSync.readBrowserCookies({
          browser: isCustom ? "custom" : activeProfile.value?.browser ?? "custom",
          profilePath,
          userDataDir: isCustom ? void 0 : activeProfile.value?.userDataDir,
          urlOrDomain: url
        });
        if (!res) return;
        if (res.warning) warningMsg.value = res.warning;
        if (!res.ok) {
          errorMsg.value = res.error || "读取 Cookie 失败";
          cookies.value = [];
          return;
        }
        cookies.value = res.cookies.map((c) => ({ ...c, selected: true }));
        statusMsg.value = res.cookies.length ? `成功读取 ${res.cookies.length} 条 Cookie` : "未找到匹配的 Cookie（请确认已在该浏览器登录过该站点）";
      } catch (err) {
        errorMsg.value = err instanceof Error ? err.message : "读取 Cookie 失败";
      } finally {
        reading.value = false;
      }
    }
    async function parseTextCookies() {
      clearFeedback();
      const url = normalizeSiteUrl(targetUrl.value);
      if (!url) {
        errorMsg.value = "请先输入或选择目标网站";
        return;
      }
      reading.value = true;
      try {
        const res = await window.api?.cookieSync.parseCookieText(cookieText.value, url);
        if (!res) return;
        if (!res.ok) {
          errorMsg.value = res.error || "解析 Cookie 失败";
          cookies.value = [];
          return;
        }
        cookies.value = res.cookies.map((c) => ({ ...c, selected: true }));
        statusMsg.value = `成功解析 ${res.cookies.length} 条 Cookie`;
      } catch (err) {
        errorMsg.value = err instanceof Error ? err.message : "解析 Cookie 失败";
      } finally {
        reading.value = false;
      }
    }
    async function injectSelected(openInBrowser = false) {
      clearFeedback();
      const url = normalizeSiteUrl(targetUrl.value);
      if (!url) {
        errorMsg.value = "请先输入或选择目标网站";
        return;
      }
      if (!selectedCookies.value.length) {
        errorMsg.value = "请先读取或解析至少一条 Cookie";
        return;
      }
      if (!targetPartitions.value.length) {
        errorMsg.value = "请至少选择一个目标浏览器会话";
        return;
      }
      injecting.value = true;
      try {
        const plainCookies = selectedCookies.value.map(({ selected: _s, ...rest }) => ({ ...rest }));
        const res = await window.api?.cookieSync.injectCookies({
          url,
          cookies: plainCookies,
          partitions: [...targetPartitions.value],
          clearExisting: clearExisting.value
        });
        if (!res) return;
        await refreshInjected();
        if (res.failedCount > 0) {
          warningMsg.value = `已注入 ${res.injectedCount} 条，失败 ${res.failedCount} 条：${res.errors[0] ?? ""}`;
        } else {
          statusMsg.value = `已成功注入 ${res.injectedCount} 条 Cookie 到目标浏览器会话`;
        }
        if (openInBrowser) {
          await openTargetInMoyu(url);
        }
      } catch (err) {
        errorMsg.value = err instanceof Error ? err.message : "注入 Cookie 失败";
      } finally {
        injecting.value = false;
      }
    }
    async function openTargetInMoyu(url) {
      const parsed = new URL(url);
      const existing = sites.value.find((s) => {
        try {
          return new URL(s.url).hostname === parsed.hostname;
        } catch {
          return false;
        }
      });
      if (existing) {
        moyu.requestOpenSite(existing.id);
        tabStore.openTool("moyu-resources");
        return;
      }
      const addRes = await window.api?.sitePreview.changeSite({
        type: "save",
        name: parsed.hostname,
        url: parsed.origin
      });
      if (addRes && "sites" in addRes) {
        sites.value = addRes.sites;
        const targetId = addRes.selectedId || addRes.sites.find((s) => {
          try {
            return new URL(s.url).hostname === parsed.hostname;
          } catch {
            return false;
          }
        })?.id;
        if (targetId) {
          moyu.requestOpenSite(targetId);
          tabStore.openTool("moyu-resources");
          return;
        }
      }
      errorMsg.value = (addRes && "error" in addRes ? addRes.error : void 0) || "自动添加到摸鱼浏览器站点列表失败，请手动在“管理网站”中添加";
    }
    async function refreshInjected() {
      const url = normalizeSiteUrl(targetUrl.value);
      if (!url) {
        injectedCookies.value = [];
        return;
      }
      injectedCookies.value = await window.api?.cookieSync.listInjectedCookies(url, "moyu-sites") ?? [];
    }
    async function clearTargetCookies() {
      clearFeedback();
      const url = normalizeSiteUrl(targetUrl.value);
      if (!url) return;
      await window.api?.cookieSync.clearSiteCookies(url);
      await refreshInjected();
      statusMsg.value = "已清除该站点在摸鱼浏览器中的 Cookie";
    }
    function maskValue(val) {
      if (showValues.value) return val;
      if (val.length <= 8) return "••••••••";
      return `${val.slice(0, 4)}••••${val.slice(-4)}`;
    }
    watch(
      () => moyu.cookieTargetUrl,
      (next) => {
        if (next) {
          targetUrl.value = next;
          moyu.cookieTargetUrl = "";
          void refreshInjected();
        }
      },
      { immediate: true }
    );
    watch(targetUrl, () => {
      void refreshInjected();
    });
    onMounted(async () => {
      await Promise.all([loadSites(), detectBrowsers()]);
      await refreshInjected();
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("section", _hoisted_1, [
        createBaseVNode("div", _hoisted_2, [
          createBaseVNode("header", _hoisted_3, [
            _cache[14] || (_cache[14] = createBaseVNode("div", null, [
              createBaseVNode("h1", { class: "text-base font-semibold" }, "站点 Cookie 同步"),
              createBaseVNode("p", { class: "mt-0.5 text-(--color-text-tertiary)" }, " 从本地浏览器读取或导入指定网站的 Cookie，并注入到内置摸鱼浏览器中直接访问 ")
            ], -1)),
            createBaseVNode("button", {
              class: "rounded border border-(--color-border-default) px-3 py-1.5 hover:bg-(--color-bg-overlay)",
              onClick: _cache[0] || (_cache[0] = ($event) => unref(tabStore).openTool("moyu-resources"))
            }, " 打开摸鱼浏览器 ")
          ]),
          createBaseVNode("div", _hoisted_4, [
            _cache[16] || (_cache[16] = createBaseVNode("div", { class: "mb-2 font-medium text-(--color-text-secondary)" }, "1. 目标网站", -1)),
            createBaseVNode("div", _hoisted_5, [
              withDirectives(createBaseVNode("input", {
                "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => targetUrl.value = $event),
                type: "text",
                placeholder: "输入网站域名或 URL，如 https://www.zhihu.com",
                class: "min-w-64 flex-1 rounded border border-(--color-border-default) bg-(--color-bg-base) px-3 py-1.5 text-xs outline-none focus:border-(--color-accent)"
              }, null, 512), [
                [vModelText, targetUrl.value]
              ]),
              createBaseVNode("button", {
                class: "rounded border border-(--color-border-default) px-2.5 py-1.5 text-(--color-text-secondary) hover:bg-(--color-bg-overlay)",
                onClick: refreshInjected
              }, " 查看已注入 (" + toDisplayString(injectedCookies.value.length) + ") ", 1),
              injectedCookies.value.length ? (openBlock(), createElementBlock("button", {
                key: 0,
                class: "rounded border border-(--color-border-default) px-2.5 py-1.5 text-rose-400 hover:bg-(--color-bg-overlay)",
                onClick: clearTargetCookies
              }, " 清除站点 Cookie ")) : createCommentVNode("", true)
            ]),
            sites.value.length ? (openBlock(), createElementBlock("div", _hoisted_6, [
              _cache[15] || (_cache[15] = createBaseVNode("span", { class: "text-(--color-text-tertiary)" }, "已有站点：", -1)),
              (openBlock(true), createElementBlock(Fragment, null, renderList(sites.value, (site) => {
                return openBlock(), createElementBlock("button", {
                  key: site.id,
                  class: normalizeClass(["rounded px-2 py-0.5 transition-colors", targetUrl.value === site.url ? "bg-(--color-accent) text-white" : "bg-(--color-bg-overlay) text-(--color-text-secondary) hover:text-(--color-text-primary)"]),
                  onClick: ($event) => targetUrl.value = site.url
                }, toDisplayString(site.name), 11, _hoisted_7);
              }), 128))
            ])) : createCommentVNode("", true)
          ]),
          createBaseVNode("div", _hoisted_8, [
            createBaseVNode("div", _hoisted_9, [
              _cache[17] || (_cache[17] = createBaseVNode("span", { class: "font-medium text-(--color-text-secondary)" }, "2. 获取 Cookie", -1)),
              createBaseVNode("div", _hoisted_10, [
                createBaseVNode("button", {
                  class: normalizeClass(["rounded px-3 py-1", sourceMode.value === "browser" ? "bg-(--color-accent) text-white" : "text-(--color-text-secondary) hover:text-(--color-text-primary)"]),
                  onClick: _cache[2] || (_cache[2] = ($event) => sourceMode.value = "browser")
                }, " 本地浏览器读取 ", 2),
                createBaseVNode("button", {
                  class: normalizeClass(["rounded px-3 py-1", sourceMode.value === "text" ? "bg-(--color-accent) text-white" : "text-(--color-text-secondary) hover:text-(--color-text-primary)"]),
                  onClick: _cache[3] || (_cache[3] = ($event) => sourceMode.value = "text")
                }, " 文本 / JSON 导入 ", 2)
              ])
            ]),
            sourceMode.value === "browser" ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
              createBaseVNode("div", _hoisted_11, [
                withDirectives(createBaseVNode("select", {
                  "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => selectedProfilePath.value = $event),
                  class: "min-w-64 flex-1 rounded border border-(--color-border-default) bg-(--color-bg-base) px-3 py-1.5 outline-none focus:border-(--color-accent)"
                }, [
                  !profiles.value.length ? (openBlock(), createElementBlock("option", _hoisted_12, "未检测到本地浏览器配置")) : createCommentVNode("", true),
                  (openBlock(true), createElementBlock(Fragment, null, renderList(profiles.value, (p) => {
                    return openBlock(), createElementBlock("option", {
                      key: p.profilePath,
                      value: p.profilePath
                    }, toDisplayString(p.browserName) + " — " + toDisplayString(p.profileName) + " (" + toDisplayString(p.profilePath) + ") ", 9, _hoisted_13);
                  }), 128)),
                  _cache[18] || (_cache[18] = createBaseVNode("option", { value: "__custom__" }, "自定义浏览器配置目录…", -1))
                ], 512), [
                  [vModelSelect, selectedProfilePath.value]
                ]),
                createBaseVNode("button", {
                  class: "rounded border border-(--color-border-default) px-2.5 py-1.5 hover:bg-(--color-bg-overlay)",
                  disabled: detecting.value,
                  onClick: detectBrowsers
                }, toDisplayString(detecting.value ? "检测中…" : "刷新检测"), 9, _hoisted_14),
                createBaseVNode("button", {
                  class: "rounded border border-(--color-border-default) px-2.5 py-1.5 hover:bg-(--color-bg-overlay)",
                  onClick: pickCustomDir
                }, " 选择目录… "),
                createBaseVNode("button", {
                  class: "rounded bg-(--color-accent) px-3.5 py-1.5 font-medium text-white hover:opacity-90 disabled:opacity-50",
                  disabled: reading.value,
                  onClick: readFromBrowser
                }, toDisplayString(reading.value ? "读取中…" : "读取 Cookie"), 9, _hoisted_15)
              ]),
              selectedProfilePath.value === "__custom__" ? (openBlock(), createElementBlock("div", _hoisted_16, [
                withDirectives(createBaseVNode("input", {
                  "onUpdate:modelValue": _cache[5] || (_cache[5] = ($event) => customProfilePath.value = $event),
                  type: "text",
                  placeholder: "输入浏览器 Profile 目录路径（含 Cookies 或 cookies.sqlite）",
                  class: "w-full rounded border border-(--color-border-default) bg-(--color-bg-base) px-3 py-1.5 outline-none focus:border-(--color-accent)"
                }, null, 512), [
                  [vModelText, customProfilePath.value]
                ])
              ])) : createCommentVNode("", true),
              _cache[19] || (_cache[19] = createBaseVNode("p", { class: "mt-2 text-[11px] text-(--color-text-tertiary)" }, " 提示：若目标浏览器正在运行并锁定了数据库，请先关闭该浏览器后读取；Chrome / Edge 127+ 的 v20 加密 Cookie 无法直接解密，请切换右侧「文本 / JSON 导入」通过浏览器扩展导出粘贴。 ", -1))
            ], 64)) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
              withDirectives(createBaseVNode("textarea", {
                "onUpdate:modelValue": _cache[6] || (_cache[6] = ($event) => cookieText.value = $event),
                rows: "5",
                placeholder: "支持粘贴 Cookie-Editor / EditThisCookie 导出的 JSON 数组、Netscape cookies.txt，或请求头中的 k1=v1; k2=v2 字符串",
                class: "w-full rounded border border-(--color-border-default) bg-(--color-bg-base) p-2.5 font-mono text-[11px] outline-none focus:border-(--color-accent)"
              }, null, 512), [
                [vModelText, cookieText.value]
              ]),
              createBaseVNode("div", _hoisted_17, [
                createBaseVNode("button", {
                  class: "rounded bg-(--color-accent) px-3.5 py-1.5 font-medium text-white hover:opacity-90 disabled:opacity-50",
                  disabled: reading.value,
                  onClick: parseTextCookies
                }, " 解析 Cookie ", 8, _hoisted_18)
              ])
            ], 64))
          ]),
          errorMsg.value ? (openBlock(), createElementBlock("div", _hoisted_19, toDisplayString(errorMsg.value), 1)) : createCommentVNode("", true),
          warningMsg.value ? (openBlock(), createElementBlock("div", _hoisted_20, toDisplayString(warningMsg.value), 1)) : createCommentVNode("", true),
          statusMsg.value ? (openBlock(), createElementBlock("div", _hoisted_21, toDisplayString(statusMsg.value), 1)) : createCommentVNode("", true),
          createBaseVNode("div", _hoisted_22, [
            createBaseVNode("div", _hoisted_23, [
              createBaseVNode("div", _hoisted_24, [
                createBaseVNode("span", _hoisted_25, "3. Cookie 列表 (" + toDisplayString(selectedCookies.value.length) + " / " + toDisplayString(cookies.value.length) + ")", 1),
                createBaseVNode("label", _hoisted_26, [
                  withDirectives(createBaseVNode("input", {
                    "onUpdate:modelValue": _cache[7] || (_cache[7] = ($event) => showValues.value = $event),
                    type: "checkbox"
                  }, null, 512), [
                    [vModelCheckbox, showValues.value]
                  ]),
                  _cache[20] || (_cache[20] = createBaseVNode("span", null, "显示明文值", -1))
                ])
              ]),
              createBaseVNode("div", _hoisted_27, [
                createBaseVNode("label", _hoisted_28, [
                  withDirectives(createBaseVNode("input", {
                    "onUpdate:modelValue": _cache[8] || (_cache[8] = ($event) => targetPartitions.value = $event),
                    type: "checkbox",
                    value: "moyu-sites"
                  }, null, 512), [
                    [vModelCheckbox, targetPartitions.value]
                  ]),
                  _cache[21] || (_cache[21] = createBaseVNode("span", null, "摸鱼浏览器", -1))
                ]),
                createBaseVNode("label", _hoisted_29, [
                  withDirectives(createBaseVNode("input", {
                    "onUpdate:modelValue": _cache[9] || (_cache[9] = ($event) => targetPartitions.value = $event),
                    type: "checkbox",
                    value: "site-preview"
                  }, null, 512), [
                    [vModelCheckbox, targetPartitions.value]
                  ]),
                  _cache[22] || (_cache[22] = createBaseVNode("span", null, "老板模式预览", -1))
                ]),
                createBaseVNode("label", _hoisted_30, [
                  withDirectives(createBaseVNode("input", {
                    "onUpdate:modelValue": _cache[10] || (_cache[10] = ($event) => clearExisting.value = $event),
                    type: "checkbox"
                  }, null, 512), [
                    [vModelCheckbox, clearExisting.value]
                  ]),
                  _cache[23] || (_cache[23] = createBaseVNode("span", null, "注入前清除旧 Cookie", -1))
                ])
              ])
            ]),
            cookies.value.length ? (openBlock(), createElementBlock("div", _hoisted_31, [
              createBaseVNode("table", _hoisted_32, [
                createBaseVNode("thead", _hoisted_33, [
                  createBaseVNode("tr", null, [
                    createBaseVNode("th", _hoisted_34, [
                      withDirectives(createBaseVNode("input", {
                        "onUpdate:modelValue": _cache[11] || (_cache[11] = ($event) => allSelected.value = $event),
                        type: "checkbox"
                      }, null, 512), [
                        [vModelCheckbox, allSelected.value]
                      ])
                    ]),
                    _cache[24] || (_cache[24] = createBaseVNode("th", { class: "px-2 py-1.5" }, "Name", -1)),
                    _cache[25] || (_cache[25] = createBaseVNode("th", { class: "px-2 py-1.5" }, "Value", -1)),
                    _cache[26] || (_cache[26] = createBaseVNode("th", { class: "px-2 py-1.5" }, "Domain", -1)),
                    _cache[27] || (_cache[27] = createBaseVNode("th", { class: "px-2 py-1.5" }, "Path", -1)),
                    _cache[28] || (_cache[28] = createBaseVNode("th", { class: "px-2 py-1.5" }, "属性", -1))
                  ])
                ]),
                createBaseVNode("tbody", null, [
                  (openBlock(true), createElementBlock(Fragment, null, renderList(cookies.value, (cookie, idx) => {
                    return openBlock(), createElementBlock("tr", {
                      key: `${cookie.domain}-${cookie.name}-${idx}`,
                      class: "border-t border-(--color-border-muted) hover:bg-(--color-bg-overlay)"
                    }, [
                      createBaseVNode("td", _hoisted_35, [
                        withDirectives(createBaseVNode("input", {
                          "onUpdate:modelValue": ($event) => cookie.selected = $event,
                          type: "checkbox"
                        }, null, 8, _hoisted_36), [
                          [vModelCheckbox, cookie.selected]
                        ])
                      ]),
                      createBaseVNode("td", _hoisted_37, toDisplayString(cookie.name), 1),
                      createBaseVNode("td", _hoisted_38, toDisplayString(maskValue(cookie.value)), 1),
                      createBaseVNode("td", _hoisted_39, toDisplayString(cookie.domain), 1),
                      createBaseVNode("td", _hoisted_40, toDisplayString(cookie.path), 1),
                      createBaseVNode("td", _hoisted_41, [
                        cookie.httpOnly ? (openBlock(), createElementBlock("span", _hoisted_42, "HttpOnly")) : createCommentVNode("", true),
                        cookie.secure ? (openBlock(), createElementBlock("span", _hoisted_43, "Secure")) : createCommentVNode("", true)
                      ])
                    ]);
                  }), 128))
                ])
              ])
            ])) : (openBlock(), createElementBlock("div", _hoisted_44, " 暂未读取或解析 Cookie，请在上方选择浏览器读取或粘贴导入 ")),
            createBaseVNode("div", _hoisted_45, [
              createBaseVNode("button", {
                class: "rounded border border-(--color-border-default) px-3.5 py-1.5 hover:bg-(--color-bg-overlay) disabled:opacity-50",
                disabled: injecting.value || !selectedCookies.value.length,
                onClick: _cache[12] || (_cache[12] = ($event) => injectSelected(false))
              }, toDisplayString(injecting.value ? "注入中…" : "仅注入 Cookie"), 9, _hoisted_46),
              createBaseVNode("button", {
                class: "rounded bg-(--color-accent) px-4 py-1.5 font-medium text-white hover:opacity-90 disabled:opacity-50",
                disabled: injecting.value || !selectedCookies.value.length,
                onClick: _cache[13] || (_cache[13] = ($event) => injectSelected(true))
              }, toDisplayString(injecting.value ? "处理中…" : "注入并在摸鱼浏览器中打开"), 9, _hoisted_47)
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
