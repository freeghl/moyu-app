import { d as defineComponent, u as useAiStore, a as useAi, w as watch, o as onMounted, c as createElementBlock, b as createBaseVNode, e as withDirectives, v as vModelText, F as Fragment, r as renderList, t as toDisplayString, f as unref, g as createCommentVNode, h as vModelSelect, n as normalizeStyle, i as createTextVNode, j as vModelDynamic, k as vModelCheckbox, l as withKeys, m as ref, p as reactive, q as computed, s as openBlock } from "./index-DaUCWykx.js";
const AI_PROVIDER_PRESETS = [
  {
    id: "openai",
    name: "OpenAI",
    provider: "openai-compatible",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    requiresApiKey: true,
    description: "官方 OpenAI 接口或兼容代理"
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    provider: "openai-compatible",
    baseUrl: "https://api.deepseek.com/v1",
    defaultModel: "deepseek-chat",
    requiresApiKey: true,
    description: "DeepSeek V3 / R1 对话与推理模型"
  },
  {
    id: "anthropic",
    name: "Anthropic Claude",
    provider: "anthropic",
    baseUrl: "https://api.anthropic.com/v1",
    defaultModel: "claude-3-5-sonnet-latest",
    requiresApiKey: true,
    description: "Anthropic Messages API"
  },
  {
    id: "ollama",
    name: "Ollama (本地)",
    provider: "ollama",
    baseUrl: "http://localhost:11434/v1",
    defaultModel: "qwen2.5:7b",
    requiresApiKey: false,
    description: "本地运行的开源大模型，无需 API Key"
  },
  {
    id: "custom",
    name: "自定义 OpenAI 兼容",
    provider: "openai-compatible",
    baseUrl: "",
    defaultModel: "",
    requiresApiKey: true,
    description: "OneAPI / NewAPI / 硅基流动 / 火山方舟等"
  }
];
const _hoisted_1 = { class: "flex h-full min-h-0" };
const _hoisted_2 = {
  class: "flex w-64 shrink-0 flex-col border-r",
  style: { "border-color": "var(--color-border-muted)", "background": "var(--color-bg-elevated)" }
};
const _hoisted_3 = {
  class: "space-y-2 border-b p-2.5",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_4 = { class: "min-h-0 flex-1 space-y-1 overflow-y-auto p-2" };
const _hoisted_5 = ["onClick"];
const _hoisted_6 = { class: "flex items-center justify-between gap-1.5" };
const _hoisted_7 = {
  class: "flex min-w-0 items-center gap-1.5 text-xs font-medium",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_8 = { class: "truncate" };
const _hoisted_9 = {
  key: 0,
  class: "shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium",
  style: { "background": "var(--color-accent-subtle)", "color": "var(--color-accent-hover)" }
};
const _hoisted_10 = {
  class: "mt-1 truncate font-mono text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_11 = {
  key: 0,
  class: "px-2 py-8 text-center text-xs",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_12 = {
  class: "min-w-0 flex-1 overflow-y-auto px-6 py-5",
  style: { "background": "var(--color-bg-base)" }
};
const _hoisted_13 = { class: "mx-auto max-w-3xl space-y-5" };
const _hoisted_14 = {
  class: "flex flex-wrap items-center justify-between gap-3 border-b pb-4",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_15 = {
  class: "text-base font-semibold",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_16 = { class: "flex items-center gap-2" };
const _hoisted_17 = {
  key: 1,
  class: "rounded-md border px-2.5 py-1.5 text-xs font-medium",
  style: { "border-color": "rgba(16, 185, 129, 0.35)", "background": "rgba(16, 185, 129, 0.1)", "color": "var(--color-success)" }
};
const _hoisted_18 = { class: "space-y-2" };
const _hoisted_19 = { class: "grid grid-cols-2 gap-2 sm:grid-cols-3" };
const _hoisted_20 = ["onClick"];
const _hoisted_21 = {
  class: "text-xs font-medium",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_22 = {
  class: "mt-0.5 line-clamp-1 text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_23 = {
  class: "space-y-4 rounded-xl border p-4",
  style: { "border-color": "var(--color-border-default)", "background": "var(--color-bg-elevated)" }
};
const _hoisted_24 = { class: "grid grid-cols-1 gap-4 sm:grid-cols-2" };
const _hoisted_25 = { class: "block space-y-1.5" };
const _hoisted_26 = { class: "block space-y-1.5" };
const _hoisted_27 = { class: "grid grid-cols-1 gap-4 sm:grid-cols-2" };
const _hoisted_28 = { class: "block space-y-1.5" };
const _hoisted_29 = { class: "space-y-1.5" };
const _hoisted_30 = { class: "flex items-center gap-2" };
const _hoisted_31 = ["value"];
const _hoisted_32 = ["value"];
const _hoisted_33 = ["disabled"];
const _hoisted_34 = { class: "space-y-1.5" };
const _hoisted_35 = { class: "flex items-center justify-between" };
const _hoisted_36 = {
  class: "text-xs font-medium",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_37 = {
  key: 0,
  class: "ml-1 font-normal",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_38 = {
  key: 0,
  class: "font-mono text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_39 = { class: "flex items-center gap-2" };
const _hoisted_40 = ["type", "placeholder"];
const _hoisted_41 = { class: "grid grid-cols-1 gap-4 sm:grid-cols-2" };
const _hoisted_42 = { class: "block space-y-1.5" };
const _hoisted_43 = { class: "flex items-center justify-between text-xs" };
const _hoisted_44 = {
  class: "font-mono",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_45 = { class: "flex items-end pb-1" };
const _hoisted_46 = {
  class: "flex cursor-pointer items-center gap-2 text-xs",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_47 = {
  class: "border-t pt-3",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_48 = {
  class: "text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_49 = {
  key: 0,
  class: "mt-3 space-y-3 rounded-lg border p-3",
  style: { "border-color": "var(--color-border-muted)", "background": "var(--color-bg-base)" }
};
const _hoisted_50 = { class: "grid grid-cols-1 gap-3 sm:grid-cols-2" };
const _hoisted_51 = { class: "block space-y-1" };
const _hoisted_52 = { class: "block space-y-1" };
const _hoisted_53 = { class: "space-y-2" };
const _hoisted_54 = ["onUpdate:modelValue"];
const _hoisted_55 = ["onUpdate:modelValue"];
const _hoisted_56 = ["onClick"];
const _hoisted_57 = {
  key: 0,
  class: "text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_58 = {
  class: "flex flex-wrap items-center justify-between gap-3 border-t pt-3",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_59 = { class: "min-h-[20px] text-xs" };
const _hoisted_60 = {
  key: 0,
  style: { "color": "var(--color-error)" }
};
const _hoisted_61 = {
  key: 1,
  style: { "color": "var(--color-success)" }
};
const _hoisted_62 = { class: "flex items-center gap-2" };
const _hoisted_63 = ["disabled"];
const _hoisted_64 = ["disabled"];
const _hoisted_65 = {
  key: 0,
  class: "space-y-3 rounded-xl border p-4",
  style: { "border-color": "var(--color-border-default)", "background": "var(--color-bg-elevated)" }
};
const _hoisted_66 = { class: "flex gap-2" };
const _hoisted_67 = { class: "flex items-center justify-between text-[11px]" };
const _hoisted_68 = {
  key: 0,
  class: "font-mono",
  style: { "color": "var(--color-text-tertiary)" }
};
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "index",
  setup(__props) {
    const aiStore = useAiStore();
    const { askStream, stop, loading: chatLoading } = useAi();
    const query = ref("");
    const selectedId = ref("new");
    const showApiKey = ref(false);
    const showAdvancedAuth = ref(false);
    const saving = ref(false);
    const testing = ref(false);
    const fetchingModels = ref(false);
    const fetchedModels = ref([]);
    const modelFetchMsg = ref("");
    const modelFetchOk = ref(true);
    const saveNotice = ref("");
    const saveError = ref("");
    const testResult = ref(null);
    const quickPrompt = ref("");
    const quickReply = ref("");
    const quickError = ref("");
    const quickStatus = ref("idle");
    const quickLatencyMs = ref(0);
    const form = reactive({
      name: "DeepSeek",
      provider: "openai-compatible",
      baseUrl: "https://api.deepseek.com/v1",
      model: "deepseek-chat",
      apiKey: "",
      clearApiKey: false,
      authHeaderName: "",
      authHeaderPrefix: "Bearer",
      customHeaderRows: [],
      temperature: 0.7,
      enabled: true
    });
    const selectedProfile = computed(() => {
      if (selectedId.value === "new") return null;
      return aiStore.profiles.find((item) => item.id === selectedId.value) ?? null;
    });
    const filteredProfiles = computed(() => {
      const q = query.value.trim().toLowerCase();
      if (!q) return aiStore.profiles;
      return aiStore.profiles.filter(
        (item) => item.name.toLowerCase().includes(q) || item.model.toLowerCase().includes(q) || item.provider.toLowerCase().includes(q)
      );
    });
    const isDefaultSelected = computed(
      () => Boolean(selectedProfile.value && selectedProfile.value.id === aiStore.defaultProfileId)
    );
    function loadPreset(preset) {
      form.name = preset.name;
      form.provider = preset.provider;
      form.baseUrl = preset.baseUrl;
      form.model = preset.defaultModel;
      form.authHeaderName = "";
      form.authHeaderPrefix = preset.provider === "anthropic" ? "" : "Bearer";
      form.customHeaderRows = [];
      showAdvancedAuth.value = preset.id === "custom";
      fetchedModels.value = [];
      modelFetchMsg.value = "";
      testResult.value = null;
      saveError.value = "";
    }
    function startCreate() {
      selectedId.value = "new";
      form.id = void 0;
      form.apiKey = "";
      form.clearApiKey = false;
      form.temperature = 0.7;
      form.enabled = true;
      loadPreset(AI_PROVIDER_PRESETS[1]);
    }
    function selectProfile(profile) {
      selectedId.value = profile.id;
      form.id = profile.id;
      form.name = profile.name;
      form.provider = profile.provider;
      form.baseUrl = profile.baseUrl;
      form.model = profile.model;
      form.apiKey = "";
      form.clearApiKey = false;
      form.authHeaderName = profile.authHeaderName ?? "";
      form.authHeaderPrefix = profile.authHeaderPrefix ?? (profile.provider === "anthropic" ? "" : "Bearer");
      form.customHeaderRows = Object.entries(profile.customHeaders ?? {}).map(([key, value]) => ({ key, value }));
      showAdvancedAuth.value = Boolean(profile.authHeaderName || form.customHeaderRows.length > 0);
      form.temperature = profile.temperature;
      form.enabled = profile.enabled;
      showApiKey.value = false;
      fetchedModels.value = [];
      modelFetchMsg.value = "";
      testResult.value = null;
      saveError.value = "";
      saveNotice.value = "";
    }
    function addCustomHeaderRow() {
      form.customHeaderRows.push({ key: "", value: "" });
    }
    function removeCustomHeaderRow(index) {
      form.customHeaderRows.splice(index, 1);
    }
    function buildPayload() {
      const customHeaders = {};
      for (const row of form.customHeaderRows) {
        const k = row.key.trim();
        const v = row.value.trim();
        if (k && v) customHeaders[k] = v;
      }
      return {
        id: form.id,
        name: form.name.trim(),
        provider: form.provider,
        baseUrl: form.baseUrl.trim(),
        model: form.model.trim(),
        apiKey: form.apiKey.trim() || void 0,
        clearApiKey: form.clearApiKey,
        authHeaderName: form.authHeaderName.trim() || void 0,
        authHeaderPrefix: form.authHeaderPrefix.trim(),
        customHeaders: Object.keys(customHeaders).length ? customHeaders : void 0,
        temperature: Number(form.temperature),
        enabled: form.enabled
      };
    }
    async function handleSave() {
      saveError.value = "";
      saveNotice.value = "";
      if (!form.name.trim()) {
        saveError.value = "请填写配置名称";
        return;
      }
      if (!form.baseUrl.trim()) {
        saveError.value = "请填写 Base URL";
        return;
      }
      if (!form.model.trim()) {
        saveError.value = "请填写模型名称";
        return;
      }
      saving.value = true;
      try {
        const previousIds = new Set(aiStore.profiles.map((p) => p.id));
        const next = await aiStore.saveProfile(buildPayload());
        if (form.id) {
          const updated = next.profiles.find((p) => p.id === form.id);
          if (updated) selectProfile(updated);
        } else {
          const created = next.profiles.find((p) => !previousIds.has(p.id)) ?? next.profiles[0];
          if (created) selectProfile(created);
        }
        saveNotice.value = "配置已加密保存";
        setTimeout(() => {
          if (saveNotice.value === "配置已加密保存") saveNotice.value = "";
        }, 2200);
      } catch (err) {
        saveError.value = err instanceof Error ? err.message : String(err);
      } finally {
        saving.value = false;
      }
    }
    async function handleTest() {
      testResult.value = null;
      testing.value = true;
      try {
        testResult.value = await aiStore.testConnection(buildPayload());
      } finally {
        testing.value = false;
      }
    }
    async function handleFetchModels() {
      modelFetchOk.value = false;
      modelFetchMsg.value = "正在请求模型列表…";
      fetchingModels.value = true;
      try {
        const payload = buildPayload();
        if (!payload.baseUrl) {
          modelFetchMsg.value = "请先填写 Base URL 再获取模型";
          return;
        }
        if (payload.provider !== "ollama" && !payload.apiKey && !selectedProfile.value?.hasApiKey) {
          modelFetchMsg.value = "请先填写 API Key 再获取模型";
          return;
        }
        const res = await aiStore.listModels(payload);
        if (res.ok && res.models.length > 0) {
          modelFetchOk.value = true;
          modelFetchMsg.value = res.message || `已获取 ${res.models.length} 个模型`;
          fetchedModels.value = res.models;
          if (!form.model.trim() || !res.models.includes(form.model.trim())) {
            form.model = res.models[0];
          }
        } else if (res.ok) {
          modelFetchOk.value = false;
          modelFetchMsg.value = res.message || "接口未返回任何模型，请手动填写模型名称";
        } else {
          modelFetchOk.value = false;
          modelFetchMsg.value = res.message || "获取模型列表失败，请检查 Base URL 或 API Key";
        }
      } catch (err) {
        modelFetchOk.value = false;
        modelFetchMsg.value = err instanceof Error ? err.message : `获取失败: ${String(err)}`;
      } finally {
        fetchingModels.value = false;
      }
    }
    async function handleSetDefault() {
      if (!selectedProfile.value) return;
      await aiStore.setDefault(selectedProfile.value.id);
    }
    async function handleDelete() {
      if (!selectedProfile.value) return;
      const next = await aiStore.deleteProfile(selectedProfile.value.id);
      if (next.profiles.length > 0) {
        selectProfile(next.profiles[0]);
      } else {
        startCreate();
      }
    }
    async function handleQuickChat() {
      if (!selectedProfile.value) return;
      const prompt = quickPrompt.value.trim();
      if (!prompt) {
        quickStatus.value = "error";
        quickError.value = "请先输入测试消息再发送";
        return;
      }
      quickReply.value = "";
      quickError.value = "";
      quickStatus.value = "loading";
      const started = Date.now();
      try {
        await askStream(
          [{ role: "user", content: prompt }],
          (delta) => {
            quickReply.value += delta;
          },
          { profileId: selectedProfile.value.id }
        );
        quickLatencyMs.value = Date.now() - started;
        if (!quickReply.value.trim()) {
          quickStatus.value = "error";
          quickError.value = "模型未返回任何可见文本内容，请检查模型配置或接口兼容性";
          return;
        }
        quickStatus.value = "success";
      } catch (err) {
        quickLatencyMs.value = Date.now() - started;
        quickStatus.value = "error";
        quickError.value = err instanceof Error ? err.message : String(err);
      }
    }
    watch(
      () => aiStore.ready,
      (isReady) => {
        if (!isReady) return;
        if (aiStore.profiles.length > 0 && selectedId.value === "new" && !form.id) {
          const preferred = aiStore.defaultProfile ?? aiStore.profiles[0];
          selectProfile(preferred);
        }
      },
      { immediate: true }
    );
    onMounted(async () => {
      await aiStore.init();
      if (aiStore.profiles.length > 0) {
        selectProfile(aiStore.defaultProfile ?? aiStore.profiles[0]);
      } else {
        startCreate();
      }
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("section", _hoisted_1, [
        createBaseVNode("aside", _hoisted_2, [
          createBaseVNode("div", _hoisted_3, [
            withDirectives(createBaseVNode("input", {
              "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => query.value = $event),
              class: "w-full rounded-md border px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500",
              style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
              placeholder: "搜索模型配置…",
              "aria-label": "搜索模型配置"
            }, null, 512), [
              [vModelText, query.value]
            ]),
            createBaseVNode("button", {
              type: "button",
              class: "w-full cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90",
              style: { "background": "var(--color-accent)" },
              onClick: startCreate
            }, " + 新建模型配置 ")
          ]),
          createBaseVNode("ul", _hoisted_4, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(filteredProfiles.value, (item) => {
              return openBlock(), createElementBlock("li", {
                key: item.id
              }, [
                createBaseVNode("button", {
                  type: "button",
                  class: "w-full cursor-pointer rounded-md border px-2.5 py-2 text-left transition-colors hover:bg-white/[0.04]",
                  style: normalizeStyle({
                    background: item.id === selectedId.value ? "var(--color-accent-muted)" : "transparent",
                    borderColor: item.id === selectedId.value ? "rgba(99, 102, 241, 0.35)" : "transparent"
                  }),
                  onClick: ($event) => selectProfile(item)
                }, [
                  createBaseVNode("div", _hoisted_6, [
                    createBaseVNode("span", _hoisted_7, [
                      createBaseVNode("span", {
                        class: "h-1.5 w-1.5 shrink-0 rounded-full",
                        style: normalizeStyle({ background: item.enabled ? "var(--color-success)" : "var(--color-text-disabled)" })
                      }, null, 4),
                      createBaseVNode("span", _hoisted_8, toDisplayString(item.name), 1)
                    ]),
                    item.id === unref(aiStore).defaultProfileId ? (openBlock(), createElementBlock("span", _hoisted_9, " 默认 ")) : createCommentVNode("", true)
                  ]),
                  createBaseVNode("div", _hoisted_10, toDisplayString(item.model || "未指定模型"), 1)
                ], 12, _hoisted_5)
              ]);
            }), 128)),
            !filteredProfiles.value.length ? (openBlock(), createElementBlock("li", _hoisted_11, toDisplayString(unref(aiStore).profiles.length ? "没有匹配的配置" : "暂无模型配置，点击上方新建"), 1)) : createCommentVNode("", true)
          ]),
          _cache[18] || (_cache[18] = createBaseVNode("div", {
            class: "border-t px-3 py-2.5 text-[11px]",
            style: { "border-color": "var(--color-border-muted)", "color": "var(--color-text-tertiary)" }
          }, " API Key 由系统安全存储加密保存，所有工具通过统一接口调用。 ", -1))
        ]),
        createBaseVNode("div", _hoisted_12, [
          createBaseVNode("div", _hoisted_13, [
            createBaseVNode("header", _hoisted_14, [
              createBaseVNode("div", null, [
                createBaseVNode("h1", _hoisted_15, toDisplayString(selectedProfile.value ? `编辑配置 · ${selectedProfile.value.name}` : "新建 AI 模型配置"), 1),
                _cache[19] || (_cache[19] = createBaseVNode("p", {
                  class: "mt-0.5 text-xs",
                  style: { "color": "var(--color-text-tertiary)" }
                }, " 配置完成后，所有内置工具与扩展插件均可直接复用此处已启用的模型。 ", -1))
              ]),
              createBaseVNode("div", _hoisted_16, [
                selectedProfile.value && !isDefaultSelected.value ? (openBlock(), createElementBlock("button", {
                  key: 0,
                  type: "button",
                  class: "cursor-pointer rounded-md border px-2.5 py-1.5 text-xs transition-colors hover:bg-white/[0.04]",
                  style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)" },
                  onClick: handleSetDefault
                }, " 设为默认 ")) : isDefaultSelected.value ? (openBlock(), createElementBlock("span", _hoisted_17, " ✓ 当前默认模型 ")) : createCommentVNode("", true),
                selectedProfile.value ? (openBlock(), createElementBlock("button", {
                  key: 2,
                  type: "button",
                  class: "cursor-pointer rounded-md border px-2.5 py-1.5 text-xs transition-colors hover:bg-white/[0.04]",
                  style: { "border-color": "var(--color-border-default)", "color": "var(--color-error)" },
                  onClick: handleDelete
                }, " 删除 ")) : createCommentVNode("", true)
              ])
            ]),
            createBaseVNode("div", _hoisted_18, [
              _cache[20] || (_cache[20] = createBaseVNode("div", {
                class: "text-xs font-medium",
                style: { "color": "var(--color-text-secondary)" }
              }, "快速填入预设", -1)),
              createBaseVNode("div", _hoisted_19, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(unref(AI_PROVIDER_PRESETS), (preset) => {
                  return openBlock(), createElementBlock("button", {
                    key: preset.id,
                    type: "button",
                    class: "cursor-pointer rounded-lg border p-2.5 text-left transition-colors hover:bg-white/[0.03]",
                    style: { "border-color": "var(--color-border-default)", "background": "var(--color-bg-elevated)" },
                    onClick: ($event) => loadPreset(preset)
                  }, [
                    createBaseVNode("div", _hoisted_21, toDisplayString(preset.name), 1),
                    createBaseVNode("div", _hoisted_22, toDisplayString(preset.description), 1)
                  ], 8, _hoisted_20);
                }), 128))
              ])
            ]),
            createBaseVNode("div", _hoisted_23, [
              createBaseVNode("div", _hoisted_24, [
                createBaseVNode("label", _hoisted_25, [
                  _cache[21] || (_cache[21] = createBaseVNode("span", {
                    class: "text-xs font-medium",
                    style: { "color": "var(--color-text-secondary)" }
                  }, "配置名称", -1)),
                  withDirectives(createBaseVNode("input", {
                    "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => form.name = $event),
                    type: "text",
                    class: "w-full rounded-md border px-3 py-2 text-xs outline-none focus:border-indigo-500",
                    style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                    placeholder: "例如：DeepSeek 对话"
                  }, null, 512), [
                    [vModelText, form.name]
                  ])
                ]),
                createBaseVNode("label", _hoisted_26, [
                  _cache[23] || (_cache[23] = createBaseVNode("span", {
                    class: "text-xs font-medium",
                    style: { "color": "var(--color-text-secondary)" }
                  }, "接口协议", -1)),
                  withDirectives(createBaseVNode("select", {
                    "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => form.provider = $event),
                    class: "w-full rounded-md border px-3 py-2 text-xs outline-none focus:border-indigo-500",
                    style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" }
                  }, [..._cache[22] || (_cache[22] = [
                    createBaseVNode("option", { value: "openai-compatible" }, "OpenAI 兼容格式", -1),
                    createBaseVNode("option", { value: "anthropic" }, "Anthropic (Claude)", -1),
                    createBaseVNode("option", { value: "ollama" }, "Ollama 本地模型", -1)
                  ])], 512), [
                    [vModelSelect, form.provider]
                  ])
                ])
              ]),
              createBaseVNode("div", _hoisted_27, [
                createBaseVNode("label", _hoisted_28, [
                  _cache[24] || (_cache[24] = createBaseVNode("span", {
                    class: "text-xs font-medium",
                    style: { "color": "var(--color-text-secondary)" }
                  }, "Base URL", -1)),
                  withDirectives(createBaseVNode("input", {
                    "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => form.baseUrl = $event),
                    type: "text",
                    class: "w-full rounded-md border px-3 py-2 font-mono text-xs outline-none focus:border-indigo-500",
                    style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                    placeholder: "https://api.openai.com/v1"
                  }, null, 512), [
                    [vModelText, form.baseUrl]
                  ])
                ]),
                createBaseVNode("div", _hoisted_29, [
                  _cache[25] || (_cache[25] = createBaseVNode("span", {
                    class: "block text-xs font-medium",
                    style: { "color": "var(--color-text-secondary)" }
                  }, "模型名称 (Model)", -1)),
                  createBaseVNode("div", _hoisted_30, [
                    fetchedModels.value.length > 0 ? withDirectives((openBlock(), createElementBlock("select", {
                      key: 0,
                      "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => form.model = $event),
                      class: "min-w-0 flex-1 rounded-md border px-3 py-2 font-mono text-xs outline-none focus:border-indigo-500",
                      style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" }
                    }, [
                      form.model && !fetchedModels.value.includes(form.model) ? (openBlock(), createElementBlock("option", {
                        key: 0,
                        value: form.model
                      }, toDisplayString(form.model), 9, _hoisted_31)) : createCommentVNode("", true),
                      (openBlock(true), createElementBlock(Fragment, null, renderList(fetchedModels.value, (m) => {
                        return openBlock(), createElementBlock("option", {
                          key: m,
                          value: m
                        }, toDisplayString(m), 9, _hoisted_32);
                      }), 128))
                    ], 512)), [
                      [vModelSelect, form.model]
                    ]) : withDirectives((openBlock(), createElementBlock("input", {
                      key: 1,
                      "onUpdate:modelValue": _cache[5] || (_cache[5] = ($event) => form.model = $event),
                      type: "text",
                      class: "min-w-0 flex-1 rounded-md border px-3 py-2 font-mono text-xs outline-none focus:border-indigo-500",
                      style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                      placeholder: "gpt-4o-mini / deepseek-chat"
                    }, null, 512)), [
                      [vModelText, form.model]
                    ]),
                    createBaseVNode("button", {
                      type: "button",
                      disabled: fetchingModels.value,
                      class: "shrink-0 cursor-pointer rounded-md border px-2.5 py-2 text-xs transition-colors hover:bg-white/[0.04] disabled:opacity-50",
                      style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)" },
                      onClick: handleFetchModels
                    }, toDisplayString(fetchingModels.value ? "获取中…" : "获取模型"), 9, _hoisted_33),
                    fetchedModels.value.length > 0 ? (openBlock(), createElementBlock("button", {
                      key: 2,
                      type: "button",
                      class: "shrink-0 cursor-pointer rounded-md border px-2 py-2 text-xs transition-colors hover:bg-white/[0.04]",
                      style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-tertiary)" },
                      title: "切换为手动输入",
                      onClick: _cache[6] || (_cache[6] = ($event) => fetchedModels.value = [])
                    }, " 手填 ")) : createCommentVNode("", true)
                  ]),
                  modelFetchMsg.value ? (openBlock(), createElementBlock("div", {
                    key: 0,
                    class: "rounded-md border px-2.5 py-1.5 text-[11px]",
                    style: normalizeStyle({
                      borderColor: fetchingModels.value ? "var(--color-border-default)" : modelFetchOk.value ? "rgba(16, 185, 129, 0.35)" : "rgba(239, 68, 68, 0.35)",
                      background: fetchingModels.value ? "var(--color-bg-base)" : modelFetchOk.value ? "rgba(16, 185, 129, 0.08)" : "rgba(239, 68, 68, 0.08)",
                      color: fetchingModels.value ? "var(--color-text-secondary)" : modelFetchOk.value ? "var(--color-success)" : "var(--color-error)"
                    })
                  }, toDisplayString(fetchingModels.value ? "⏳ " : modelFetchOk.value ? "✓ " : "✕ ") + toDisplayString(modelFetchMsg.value), 5)) : createCommentVNode("", true)
                ])
              ]),
              createBaseVNode("div", _hoisted_34, [
                createBaseVNode("div", _hoisted_35, [
                  createBaseVNode("span", _hoisted_36, [
                    _cache[26] || (_cache[26] = createTextVNode(" API Key ", -1)),
                    form.provider === "ollama" ? (openBlock(), createElementBlock("span", _hoisted_37, " (Ollama 本地通常无需填写) ")) : createCommentVNode("", true)
                  ]),
                  selectedProfile.value?.hasApiKey && !form.clearApiKey ? (openBlock(), createElementBlock("span", _hoisted_38, " 已保存: " + toDisplayString(selectedProfile.value.maskedApiKey), 1)) : createCommentVNode("", true)
                ]),
                createBaseVNode("div", _hoisted_39, [
                  withDirectives(createBaseVNode("input", {
                    "onUpdate:modelValue": _cache[7] || (_cache[7] = ($event) => form.apiKey = $event),
                    type: showApiKey.value ? "text" : "password",
                    class: "min-w-0 flex-1 rounded-md border px-3 py-2 font-mono text-xs outline-none focus:border-indigo-500",
                    style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                    placeholder: selectedProfile.value?.hasApiKey ? "留空表示保持原 API Key 不变" : "sk-...",
                    onInput: _cache[8] || (_cache[8] = ($event) => form.clearApiKey = false)
                  }, null, 40, _hoisted_40), [
                    [vModelDynamic, form.apiKey]
                  ]),
                  createBaseVNode("button", {
                    type: "button",
                    class: "cursor-pointer rounded-md border px-2.5 py-2 text-xs hover:bg-white/[0.04]",
                    style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)" },
                    onClick: _cache[9] || (_cache[9] = ($event) => showApiKey.value = !showApiKey.value)
                  }, toDisplayString(showApiKey.value ? "隐藏" : "显示"), 1),
                  selectedProfile.value?.hasApiKey ? (openBlock(), createElementBlock("button", {
                    key: 0,
                    type: "button",
                    class: "cursor-pointer rounded-md border px-2.5 py-2 text-xs hover:bg-white/[0.04]",
                    style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-tertiary)" },
                    onClick: _cache[10] || (_cache[10] = ($event) => {
                      form.apiKey = "";
                      form.clearApiKey = true;
                    })
                  }, " 清空 ")) : createCommentVNode("", true)
                ])
              ]),
              createBaseVNode("div", _hoisted_41, [
                createBaseVNode("label", _hoisted_42, [
                  createBaseVNode("div", _hoisted_43, [
                    _cache[27] || (_cache[27] = createBaseVNode("span", {
                      class: "font-medium",
                      style: { "color": "var(--color-text-secondary)" }
                    }, "Temperature", -1)),
                    createBaseVNode("span", _hoisted_44, toDisplayString(form.temperature), 1)
                  ]),
                  withDirectives(createBaseVNode("input", {
                    "onUpdate:modelValue": _cache[11] || (_cache[11] = ($event) => form.temperature = $event),
                    type: "range",
                    min: "0",
                    max: "2",
                    step: "0.1",
                    class: "w-full accent-indigo-500"
                  }, null, 512), [
                    [
                      vModelText,
                      form.temperature,
                      void 0,
                      { number: true }
                    ]
                  ])
                ]),
                createBaseVNode("div", _hoisted_45, [
                  createBaseVNode("label", _hoisted_46, [
                    withDirectives(createBaseVNode("input", {
                      "onUpdate:modelValue": _cache[12] || (_cache[12] = ($event) => form.enabled = $event),
                      type: "checkbox",
                      class: "h-3.5 w-3.5 accent-indigo-500"
                    }, null, 512), [
                      [vModelCheckbox, form.enabled]
                    ]),
                    _cache[28] || (_cache[28] = createBaseVNode("span", null, "启用此配置（供插件选用）", -1))
                  ])
                ])
              ]),
              createBaseVNode("div", _hoisted_47, [
                createBaseVNode("button", {
                  type: "button",
                  class: "flex w-full cursor-pointer items-center justify-between text-xs font-medium transition-colors hover:opacity-90",
                  style: { "color": "var(--color-text-secondary)" },
                  onClick: _cache[13] || (_cache[13] = ($event) => showAdvancedAuth.value = !showAdvancedAuth.value)
                }, [
                  _cache[29] || (_cache[29] = createBaseVNode("span", null, "自定义认证字段与请求头（可选）", -1)),
                  createBaseVNode("span", _hoisted_48, toDisplayString(showAdvancedAuth.value ? "收起 ▲" : "展开 ▼"), 1)
                ]),
                showAdvancedAuth.value ? (openBlock(), createElementBlock("div", _hoisted_49, [
                  createBaseVNode("div", _hoisted_50, [
                    createBaseVNode("label", _hoisted_51, [
                      _cache[30] || (_cache[30] = createBaseVNode("span", {
                        class: "text-[11px] font-medium",
                        style: { "color": "var(--color-text-secondary)" }
                      }, "认证请求头名称 (Auth Header)", -1)),
                      withDirectives(createBaseVNode("input", {
                        "onUpdate:modelValue": _cache[14] || (_cache[14] = ($event) => form.authHeaderName = $event),
                        type: "text",
                        class: "w-full rounded-md border px-2.5 py-1.5 font-mono text-xs outline-none focus:border-indigo-500",
                        style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                        placeholder: "留空默认 Authorization，如 api-key / X-API-Key"
                      }, null, 512), [
                        [vModelText, form.authHeaderName]
                      ])
                    ]),
                    createBaseVNode("label", _hoisted_52, [
                      _cache[31] || (_cache[31] = createBaseVNode("span", {
                        class: "text-[11px] font-medium",
                        style: { "color": "var(--color-text-secondary)" }
                      }, "认证前缀 (Prefix)", -1)),
                      withDirectives(createBaseVNode("input", {
                        "onUpdate:modelValue": _cache[15] || (_cache[15] = ($event) => form.authHeaderPrefix = $event),
                        type: "text",
                        class: "w-full rounded-md border px-2.5 py-1.5 font-mono text-xs outline-none focus:border-indigo-500",
                        style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                        placeholder: "默认 Bearer，若直接传 Key 请清空"
                      }, null, 512), [
                        [vModelText, form.authHeaderPrefix]
                      ])
                    ])
                  ]),
                  createBaseVNode("div", _hoisted_53, [
                    createBaseVNode("div", { class: "flex items-center justify-between" }, [
                      _cache[32] || (_cache[32] = createBaseVNode("span", {
                        class: "text-[11px] font-medium",
                        style: { "color": "var(--color-text-secondary)" }
                      }, "附加自定义请求头 (Custom Headers)", -1)),
                      createBaseVNode("button", {
                        type: "button",
                        class: "cursor-pointer rounded border px-2 py-0.5 text-[11px] hover:bg-white/[0.04]",
                        style: { "border-color": "var(--color-border-default)", "color": "var(--color-accent-hover)" },
                        onClick: addCustomHeaderRow
                      }, " + 添加请求头 ")
                    ]),
                    (openBlock(true), createElementBlock(Fragment, null, renderList(form.customHeaderRows, (row, idx) => {
                      return openBlock(), createElementBlock("div", {
                        key: idx,
                        class: "flex items-center gap-2"
                      }, [
                        withDirectives(createBaseVNode("input", {
                          "onUpdate:modelValue": ($event) => row.key = $event,
                          type: "text",
                          class: "w-40 rounded-md border px-2.5 py-1 font-mono text-xs outline-none focus:border-indigo-500",
                          style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                          placeholder: "Header 名，如 X-Org-Id"
                        }, null, 8, _hoisted_54), [
                          [vModelText, row.key]
                        ]),
                        withDirectives(createBaseVNode("input", {
                          "onUpdate:modelValue": ($event) => row.value = $event,
                          type: "text",
                          class: "min-w-0 flex-1 rounded-md border px-2.5 py-1 font-mono text-xs outline-none focus:border-indigo-500",
                          style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                          placeholder: "Header 值"
                        }, null, 8, _hoisted_55), [
                          [vModelText, row.value]
                        ]),
                        createBaseVNode("button", {
                          type: "button",
                          class: "cursor-pointer rounded border px-2 py-1 text-[11px] hover:bg-white/[0.04]",
                          style: { "border-color": "var(--color-border-default)", "color": "var(--color-error)" },
                          onClick: ($event) => removeCustomHeaderRow(idx)
                        }, " 移除 ", 8, _hoisted_56)
                      ]);
                    }), 128)),
                    !form.customHeaderRows.length ? (openBlock(), createElementBlock("p", _hoisted_57, " 适用于需要额外鉴权字段（如 api-key、X-Auth-Token 或网关租户头）的自定义接口。 ")) : createCommentVNode("", true)
                  ])
                ])) : createCommentVNode("", true)
              ]),
              createBaseVNode("div", _hoisted_58, [
                createBaseVNode("div", _hoisted_59, [
                  saveError.value ? (openBlock(), createElementBlock("span", _hoisted_60, toDisplayString(saveError.value), 1)) : saveNotice.value ? (openBlock(), createElementBlock("span", _hoisted_61, "✓ " + toDisplayString(saveNotice.value), 1)) : testResult.value ? (openBlock(), createElementBlock("span", {
                    key: 2,
                    style: normalizeStyle({ color: testResult.value.ok ? "var(--color-success)" : "var(--color-error)" })
                  }, toDisplayString(testResult.value.ok ? `✓ ${testResult.value.message} (${testResult.value.latencyMs}ms)${testResult.value.replyPreview ? ` · 回复: ${testResult.value.replyPreview}` : ""}` : `✕ ${testResult.value.message}`), 5)) : createCommentVNode("", true)
                ]),
                createBaseVNode("div", _hoisted_62, [
                  createBaseVNode("button", {
                    type: "button",
                    disabled: testing.value,
                    class: "cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-white/[0.04] disabled:opacity-50",
                    style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                    onClick: handleTest
                  }, toDisplayString(testing.value ? "测试中…" : "测试连接"), 9, _hoisted_63),
                  createBaseVNode("button", {
                    type: "button",
                    disabled: saving.value,
                    class: "cursor-pointer rounded-md px-4 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50",
                    style: { "background": "var(--color-accent)" },
                    onClick: handleSave
                  }, toDisplayString(saving.value ? "保存中…" : "保存配置"), 9, _hoisted_64)
                ])
              ])
            ]),
            selectedProfile.value ? (openBlock(), createElementBlock("div", _hoisted_65, [
              _cache[33] || (_cache[33] = createBaseVNode("div", { class: "flex items-center justify-between" }, [
                createBaseVNode("span", {
                  class: "text-xs font-medium",
                  style: { "color": "var(--color-text-primary)" }
                }, "快速对话验证"),
                createBaseVNode("span", {
                  class: "text-[11px]",
                  style: { "color": "var(--color-text-tertiary)" }
                }, "直接测试当前选中的配置流式输出")
              ], -1)),
              createBaseVNode("div", _hoisted_66, [
                withDirectives(createBaseVNode("input", {
                  "onUpdate:modelValue": _cache[16] || (_cache[16] = ($event) => quickPrompt.value = $event),
                  type: "text",
                  class: "min-w-0 flex-1 rounded-md border px-3 py-1.5 text-xs outline-none focus:border-indigo-500",
                  style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                  placeholder: "输入一句测试消息，按回车发送…",
                  onKeydown: withKeys(handleQuickChat, ["enter"])
                }, null, 544), [
                  [vModelText, quickPrompt.value]
                ]),
                !unref(chatLoading) ? (openBlock(), createElementBlock("button", {
                  key: 0,
                  type: "button",
                  class: "cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium text-white hover:opacity-90",
                  style: { "background": "var(--color-accent)" },
                  onClick: handleQuickChat
                }, " 发送 ")) : (openBlock(), createElementBlock("button", {
                  key: 1,
                  type: "button",
                  class: "cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium",
                  style: { "border-color": "var(--color-border-default)", "color": "var(--color-error)" },
                  onClick: _cache[17] || (_cache[17] = //@ts-ignore
                  (...args) => unref(stop) && unref(stop)(...args))
                }, " 停止 "))
              ]),
              quickStatus.value !== "idle" ? (openBlock(), createElementBlock("div", {
                key: 0,
                class: "space-y-2 rounded-md border p-3",
                style: normalizeStyle([{ "background": "var(--color-bg-base)" }, {
                  borderColor: quickStatus.value === "success" ? "rgba(16, 185, 129, 0.35)" : quickStatus.value === "error" ? "rgba(239, 68, 68, 0.35)" : "var(--color-border-muted)"
                }])
              }, [
                createBaseVNode("div", _hoisted_67, [
                  createBaseVNode("span", {
                    style: normalizeStyle({
                      color: quickStatus.value === "success" ? "var(--color-success)" : quickStatus.value === "error" ? "var(--color-error)" : "var(--color-text-secondary)"
                    })
                  }, toDisplayString(quickStatus.value === "loading" ? "⏳ 正在请求模型响应…" : quickStatus.value === "success" ? `✓ 对话成功 (${quickLatencyMs.value}ms · ${quickReply.value.length} 字符)` : "✕ 请求失败"), 5),
                  selectedProfile.value?.model ? (openBlock(), createElementBlock("span", _hoisted_68, toDisplayString(selectedProfile.value.model), 1)) : createCommentVNode("", true)
                ]),
                quickError.value || quickReply.value ? (openBlock(), createElementBlock("div", {
                  key: 0,
                  class: "font-mono text-xs leading-5 whitespace-pre-wrap",
                  style: normalizeStyle({ color: quickError.value ? "var(--color-error)" : "var(--color-text-primary)" })
                }, toDisplayString(quickError.value || quickReply.value), 5)) : createCommentVNode("", true)
              ], 4)) : createCommentVNode("", true)
            ])) : createCommentVNode("", true),
            _cache[34] || (_cache[34] = createBaseVNode("div", {
              class: "space-y-2 rounded-xl border p-4",
              style: { "border-color": "var(--color-border-muted)", "background": "var(--color-bg-surface)" }
            }, [
              createBaseVNode("div", {
                class: "text-xs font-medium",
                style: { "color": "var(--color-text-secondary)" }
              }, "插件 / 工具接入方式"),
              createBaseVNode("pre", {
                class: "overflow-x-auto rounded-md border p-3 font-mono text-[11px] leading-5",
                style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-muted)", "color": "var(--color-text-secondary)" }
              }, "import { useAi } from '../../../utils/useAi'\n\nconst { askStream, profiles, isConfigured } = useAi()\nawait askStream([{ role: 'user', content: '你好' }], (delta) => {\n  output.value += delta\n})")
            ], -1))
          ])
        ])
      ]);
    };
  }
});
export {
  _sfc_main as default
};
