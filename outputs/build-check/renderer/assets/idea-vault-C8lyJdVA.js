import { d as defineComponent, x as useIdeaStore, u as useAiStore, a as useAi, w as watch, o as onMounted, y as onBeforeUnmount, c as createElementBlock, b as createBaseVNode, t as toDisplayString, f as unref, z as withModifiers, e as withDirectives, v as vModelText, F as Fragment, r as renderList, g as createCommentVNode, m as ref, q as computed, A as buildIdeasMarkdown, B as buildIdeaAiMessages, C as extractIdeaTags, s as openBlock, n as normalizeStyle, I as IDEA_COLOR_LIST, D as IDEA_STATUS_LIST, E as getIdeaColorMeta, G as getIdeaStatusMeta, i as createTextVNode, H as formatIdeaRelativeTime, J as nextIdeaStatus, _ as _export_sfc } from "./index-DaUCWykx.js";
const _hoisted_1 = { class: "idea-vault-page flex h-full w-full flex-col overflow-hidden select-none" };
const _hoisted_2 = {
  class: "flex shrink-0 flex-wrap items-center justify-between gap-3 border-b px-6 py-4",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_3 = { class: "flex items-center gap-2.5" };
const _hoisted_4 = {
  class: "rounded-full px-2 py-0.5 font-mono text-[11px]",
  style: { "background": "var(--color-bg-overlay)", "color": "var(--color-text-secondary)" }
};
const _hoisted_5 = { class: "flex items-center gap-2" };
const _hoisted_6 = {
  class: "shrink-0 space-y-3 border-b px-6 py-4",
  style: { "border-color": "var(--color-border-muted)", "background": "var(--panel-bg)" }
};
const _hoisted_7 = { class: "flex flex-wrap items-center justify-between gap-3" };
const _hoisted_8 = { class: "flex flex-wrap items-center gap-4" };
const _hoisted_9 = { class: "flex items-center gap-1.5" };
const _hoisted_10 = ["onClick"];
const _hoisted_11 = { class: "flex items-center gap-1.5" };
const _hoisted_12 = ["onClick"];
const _hoisted_13 = ["disabled"];
const _hoisted_14 = { class: "flex flex-wrap items-center justify-between gap-3 pt-1" };
const _hoisted_15 = { class: "flex flex-wrap items-center gap-1.5" };
const _hoisted_16 = ["onClick"];
const _hoisted_17 = { class: "font-mono text-[10px]" };
const _hoisted_18 = { class: "flex flex-wrap items-center gap-2" };
const _hoisted_19 = { class: "flex items-center gap-1" };
const _hoisted_20 = ["title", "aria-label", "onClick"];
const _hoisted_21 = { class: "relative flex items-center" };
const _hoisted_22 = {
  class: "pointer-events-none absolute left-2.5 h-3.5 w-3.5",
  style: { "color": "var(--color-text-secondary)" },
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "2",
  viewBox: "0 0 24 24"
};
const _hoisted_23 = {
  key: 0,
  class: "flex items-center gap-1.5 overflow-x-auto pb-0.5"
};
const _hoisted_24 = ["onClick"];
const _hoisted_25 = { class: "flex min-h-0 flex-1 overflow-hidden" };
const _hoisted_26 = { class: "flex-1 overflow-y-auto p-6" };
const _hoisted_27 = {
  key: 0,
  class: "rounded-2xl border border-dashed p-12 text-center",
  style: { "border-color": "var(--color-border-default)", "background": "var(--panel-bg)" }
};
const _hoisted_28 = {
  class: "text-sm font-medium",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_29 = {
  class: "mt-1.5 text-xs",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_30 = {
  key: 1,
  class: "grid grid-cols-1 gap-3 xl:grid-cols-2"
};
const _hoisted_31 = ["onClick"];
const _hoisted_32 = { class: "mb-2 flex items-center justify-between gap-2" };
const _hoisted_33 = { class: "flex items-center gap-1.5" };
const _hoisted_34 = ["onClick"];
const _hoisted_35 = {
  class: "inline-flex items-center gap-1 text-[10px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_36 = {
  key: 0,
  class: "rounded px-1.5 py-0.5 font-mono text-[10px]",
  style: { "background": "var(--color-accent-subtle)", "color": "var(--color-accent-hover)" }
};
const _hoisted_37 = {
  class: "text-[11px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_38 = {
  class: "line-clamp-3 select-text whitespace-pre-wrap break-words text-xs leading-relaxed",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_39 = {
  key: 0,
  class: "mt-2 flex flex-wrap gap-1"
};
const _hoisted_40 = ["onClick"];
const _hoisted_41 = {
  class: "mt-3 flex items-center justify-end gap-1 border-t pt-2 opacity-75 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_42 = ["onClick"];
const _hoisted_43 = ["onClick"];
const _hoisted_44 = ["onClick"];
const _hoisted_45 = {
  class: "flex w-[390px] shrink-0 flex-col border-l overflow-y-auto p-5",
  style: { "border-color": "var(--color-border-muted)", "background": "var(--panel-bg)" }
};
const _hoisted_46 = {
  key: 0,
  class: "my-auto text-center px-4"
};
const _hoisted_47 = {
  class: "flex items-center justify-between gap-2 pb-3 border-b",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_48 = {
  class: "text-[11px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_49 = { class: "mt-3 space-y-3" };
const _hoisted_50 = { class: "mt-2 flex items-center justify-between gap-2" };
const _hoisted_51 = ["disabled"];
const _hoisted_52 = {
  class: "space-y-2 rounded-xl border p-3",
  style: { "border-color": "var(--color-border-muted)", "background": "var(--control-bg)" }
};
const _hoisted_53 = { class: "flex flex-wrap gap-1.5" };
const _hoisted_54 = ["onClick"];
const _hoisted_55 = { class: "flex flex-wrap gap-1.5" };
const _hoisted_56 = ["onClick"];
const _hoisted_57 = {
  class: "space-y-2.5 rounded-xl border p-3",
  style: { "border-color": "var(--color-border-muted)", "background": "var(--control-bg)" }
};
const _hoisted_58 = { class: "flex items-center justify-between gap-2" };
const _hoisted_59 = {
  key: 0,
  class: "truncate text-[10px] font-mono",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_60 = {
  key: 0,
  class: "space-y-2 py-1"
};
const _hoisted_61 = { class: "flex flex-wrap gap-1.5" };
const _hoisted_62 = ["disabled"];
const _hoisted_63 = ["disabled"];
const _hoisted_64 = ["disabled"];
const _hoisted_65 = {
  key: 0,
  role: "alert",
  class: "text-[11px]",
  style: { "color": "var(--color-error)" }
};
const _hoisted_66 = {
  key: 1,
  class: "space-y-2 rounded-lg border p-2.5",
  style: { "border-color": "var(--color-border-default)", "background": "var(--color-bg-elevated)" }
};
const _hoisted_67 = {
  class: "select-text whitespace-pre-wrap break-words font-sans text-xs leading-relaxed",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_68 = {
  key: 0,
  class: "flex items-center justify-end gap-2 border-t pt-2",
  style: { "border-color": "var(--color-border-muted)" }
};
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "index",
  setup(__props) {
    const ideaStore = useIdeaStore();
    const aiStore = useAiStore();
    const ai = useAi();
    const composerFormRef = ref(null);
    const draftContent = ref("");
    const draftColor = ref("default");
    const draftStatus = ref("spark");
    const submitting = ref(false);
    const selectedId = ref(null);
    const editContent = ref("");
    const savingEdit = ref(false);
    const clipboardFeedback = ref("");
    const exportFeedback = ref("");
    const copiedId = ref(null);
    const aiDraft = ref("");
    const aiModeActive = ref(null);
    const aiTargetId = ref(null);
    const aiError = ref("");
    let feedbackTimer = null;
    let copyTimer = null;
    const selectedItem = computed(() => {
      if (!selectedId.value) return null;
      return ideaStore.items.find((item) => item.id === selectedId.value) ?? null;
    });
    const isEditDirty = computed(() => {
      if (!selectedItem.value) return false;
      return editContent.value.trim() !== selectedItem.value.content;
    });
    const canSubmitDraft = computed(() => draftContent.value.trim().length > 0 && !submitting.value);
    const displayAiText = computed(() => {
      if (ai.loading.value && aiTargetId.value === selectedItem.value?.id) {
        return aiDraft.value;
      }
      return selectedItem.value?.aiNote ?? "";
    });
    watch(
      () => selectedItem.value,
      (item) => {
        if (item) {
          editContent.value = item.content;
          if (aiTargetId.value !== item.id) {
            aiError.value = "";
          }
        } else {
          editContent.value = "";
        }
      },
      { immediate: true }
    );
    watch(
      () => ideaStore.filteredItems,
      (list) => {
        if (!selectedId.value && list.length > 0) {
          selectedId.value = list[0].id;
        } else if (selectedId.value && !ideaStore.items.some((item) => item.id === selectedId.value)) {
          selectedId.value = list[0]?.id ?? null;
        }
      },
      { immediate: true }
    );
    function showFeedback(target, message) {
      if (target === "clipboard") clipboardFeedback.value = message;
      else exportFeedback.value = message;
      if (feedbackTimer) clearTimeout(feedbackTimer);
      feedbackTimer = setTimeout(() => {
        clipboardFeedback.value = "";
        exportFeedback.value = "";
      }, 2400);
    }
    async function handleCreate() {
      const content = draftContent.value.trim();
      if (!content || submitting.value) return;
      submitting.value = true;
      try {
        const created = await ideaStore.addIdea(content, {
          color: draftColor.value,
          status: draftStatus.value
        });
        draftContent.value = "";
        if (created) {
          if (ideaStore.activeStatus !== "all" && ideaStore.activeStatus !== created.status) {
            ideaStore.setActiveStatus("all");
          }
          selectedId.value = created.id;
        }
      } finally {
        submitting.value = false;
      }
    }
    function handleComposerKeydown(event) {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        if (event.isComposing || event.keyCode === 229) return;
        composerFormRef.value?.requestSubmit();
      }
    }
    async function handleClipboardImport() {
      const res = await ideaStore.captureFromClipboard({ color: draftColor.value });
      if (res.ok && res.item) {
        selectedId.value = res.item.id;
        showFeedback("clipboard", "已从剪贴板入库");
      } else if (res.empty) {
        showFeedback("clipboard", "剪贴板为空");
      } else {
        showFeedback("clipboard", "读取剪贴板失败");
      }
    }
    async function handleExportMarkdown() {
      const list = ideaStore.filteredItems.length > 0 ? ideaStore.filteredItems : ideaStore.items;
      if (list.length === 0) {
        showFeedback("export", "暂无可导出的灵感");
        return;
      }
      const md = buildIdeasMarkdown(list);
      if (window.api?.idea) {
        const res = await window.api.idea.exportMarkdown(md);
        if (res.ok) showFeedback("export", "已导出 Markdown");
      } else {
        await navigator.clipboard.writeText(md);
        showFeedback("export", "已复制 Markdown");
      }
    }
    function openQuickCapsule() {
      void window.api?.idea.openQuickWindow();
    }
    async function saveEdit() {
      if (!selectedItem.value || !isEditDirty.value || savingEdit.value) return;
      const trimmed = editContent.value.trim();
      if (!trimmed) return;
      savingEdit.value = true;
      try {
        await ideaStore.updateIdea({ id: selectedItem.value.id, content: trimmed });
      } finally {
        savingEdit.value = false;
      }
    }
    function handleEditKeydown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void saveEdit();
      }
    }
    async function setItemStatus(id, status) {
      await ideaStore.updateIdea({ id, status });
    }
    async function cycleCardStatus(item) {
      await ideaStore.updateIdea({ id: item.id, status: nextIdeaStatus(item.status) });
    }
    async function setItemColor(id, color) {
      await ideaStore.updateIdea({ id, color });
    }
    async function copyText(id, text) {
      try {
        await navigator.clipboard.writeText(text);
        copiedId.value = id;
        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          if (copiedId.value === id) copiedId.value = null;
        }, 1500);
      } catch {
      }
    }
    async function runAiAction(mode) {
      const item = selectedItem.value;
      if (!item || ai.loading.value) return;
      if (!ai.isConfigured.value) {
        aiError.value = "尚未配置 AI 模型，请先前往配置中心添加";
        return;
      }
      aiError.value = "";
      aiModeActive.value = mode;
      aiTargetId.value = item.id;
      aiDraft.value = "";
      try {
        const messages = buildIdeaAiMessages(mode, item.content);
        await ai.askStream(messages, (delta) => {
          aiDraft.value += delta;
        });
        const output = aiDraft.value.trim();
        if (!output) return;
        if (mode === "tags") {
          const extracted = extractIdeaTags(` ${output}`);
          const missing = extracted.filter((tag) => !item.tags.includes(tag));
          if (missing.length > 0) {
            const nextContent = `${item.content}
${missing.map((t) => `#${t}`).join(" ")}`;
            await ideaStore.updateIdea({ id: item.id, content: nextContent });
          }
        } else {
          await ideaStore.updateIdea({ id: item.id, aiNote: output });
        }
      } catch (err) {
        aiError.value = err instanceof Error ? err.message : "AI 生成失败";
      } finally {
        aiModeActive.value = null;
      }
    }
    async function appendAiNoteToContent() {
      const item = selectedItem.value;
      if (!item || !item.aiNote) return;
      const merged = `${item.content}

---
${item.aiNote}`;
      await ideaStore.updateIdea({ id: item.id, content: merged });
    }
    async function clearAiNote() {
      const item = selectedItem.value;
      if (!item) return;
      aiDraft.value = "";
      await ideaStore.updateIdea({ id: item.id, aiNote: "" });
    }
    onMounted(() => {
      void ideaStore.init();
      void aiStore.init();
    });
    onBeforeUnmount(() => {
      ai.stop();
      if (feedbackTimer) clearTimeout(feedbackTimer);
      if (copyTimer) clearTimeout(copyTimer);
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1, [
        createBaseVNode("header", _hoisted_2, [
          createBaseVNode("div", null, [
            createBaseVNode("div", _hoisted_3, [
              _cache[9] || (_cache[9] = createBaseVNode("h1", {
                class: "text-base font-semibold",
                style: { "color": "var(--color-text-primary)" }
              }, "灵感库", -1)),
              createBaseVNode("span", _hoisted_4, toDisplayString(unref(ideaStore).count) + " 条 ", 1)
            ]),
            _cache[10] || (_cache[10] = createBaseVNode("p", {
              class: "mt-1 text-xs",
              style: { "color": "var(--color-text-secondary)" }
            }, " 随手沉淀闪念、分类流转、AI 扩写拆解，并与桌面边缘快记胶囊实时同步 ", -1))
          ]),
          createBaseVNode("div", _hoisted_5, [
            createBaseVNode("button", {
              type: "button",
              class: "flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors hover:border-indigo-500/40",
              style: { "background": "var(--control-bg)", "border-color": "var(--panel-border)", "color": "var(--color-text-primary)" },
              onClick: handleClipboardImport
            }, [
              _cache[11] || (_cache[11] = createBaseVNode("svg", {
                class: "h-3.5 w-3.5",
                fill: "none",
                stroke: "currentColor",
                "stroke-width": "1.8",
                viewBox: "0 0 24 24"
              }, [
                createBaseVNode("path", {
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  d: "M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25Z"
                })
              ], -1)),
              createBaseVNode("span", null, toDisplayString(clipboardFeedback.value || "剪贴板入库"), 1)
            ]),
            createBaseVNode("button", {
              type: "button",
              class: "flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors hover:border-indigo-500/40",
              style: { "background": "var(--control-bg)", "border-color": "var(--panel-border)", "color": "var(--color-text-primary)" },
              onClick: handleExportMarkdown
            }, [
              _cache[12] || (_cache[12] = createBaseVNode("svg", {
                class: "h-3.5 w-3.5",
                fill: "none",
                stroke: "currentColor",
                "stroke-width": "1.8",
                viewBox: "0 0 24 24"
              }, [
                createBaseVNode("path", {
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  d: "M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"
                })
              ], -1)),
              createBaseVNode("span", null, toDisplayString(exportFeedback.value || "导出 Markdown"), 1)
            ]),
            createBaseVNode("button", {
              type: "button",
              class: "flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors hover:border-indigo-500/40",
              style: { "background": "var(--control-bg)", "border-color": "var(--panel-border)", "color": "var(--color-text-secondary)" },
              onClick: openQuickCapsule
            }, [..._cache[13] || (_cache[13] = [
              createBaseVNode("span", null, "桌面胶囊", -1)
            ])])
          ])
        ]),
        createBaseVNode("section", _hoisted_6, [
          createBaseVNode("form", {
            ref_key: "composerFormRef",
            ref: composerFormRef,
            class: "space-y-2.5",
            onSubmit: withModifiers(handleCreate, ["prevent"])
          }, [
            _cache[16] || (_cache[16] = createBaseVNode("label", {
              for: "vault-composer-input",
              class: "sr-only"
            }, "记录新灵感", -1)),
            withDirectives(createBaseVNode("textarea", {
              id: "vault-composer-input",
              "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => draftContent.value = $event),
              class: "vault-textarea select-text rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed outline-none transition-colors",
              style: { "background": "var(--control-bg)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
              placeholder: "记录一条新想法… 支持 #标签（例如：#产品 #效率），Enter 保存，Shift+Enter 换行",
              onKeydown: handleComposerKeydown
            }, null, 544), [
              [vModelText, draftContent.value]
            ]),
            createBaseVNode("div", _hoisted_7, [
              createBaseVNode("div", _hoisted_8, [
                createBaseVNode("div", _hoisted_9, [
                  _cache[14] || (_cache[14] = createBaseVNode("span", {
                    class: "text-[11px]",
                    style: { "color": "var(--color-text-secondary)" }
                  }, "分类色标：", -1)),
                  (openBlock(true), createElementBlock(Fragment, null, renderList(unref(IDEA_COLOR_LIST), (color) => {
                    return openBlock(), createElementBlock("button", {
                      key: color.id,
                      type: "button",
                      class: "flex h-6 items-center gap-1 rounded-md border px-2 text-[11px] transition-colors",
                      style: normalizeStyle({
                        background: draftColor.value === color.id ? "var(--color-accent-muted)" : "transparent",
                        borderColor: draftColor.value === color.id ? "var(--color-accent)" : "var(--color-border-default)",
                        color: draftColor.value === color.id ? "var(--color-text-primary)" : "var(--color-text-secondary)"
                      }),
                      onClick: ($event) => draftColor.value = color.id
                    }, [
                      createBaseVNode("span", {
                        class: "h-2 w-2 rounded-full",
                        style: normalizeStyle({ background: color.dot })
                      }, null, 4),
                      createBaseVNode("span", null, toDisplayString(color.label), 1)
                    ], 12, _hoisted_10);
                  }), 128))
                ]),
                createBaseVNode("div", _hoisted_11, [
                  _cache[15] || (_cache[15] = createBaseVNode("span", {
                    class: "text-[11px]",
                    style: { "color": "var(--color-text-secondary)" }
                  }, "初始状态：", -1)),
                  (openBlock(true), createElementBlock(Fragment, null, renderList(unref(IDEA_STATUS_LIST).filter((s) => s.id !== "archived"), (status) => {
                    return openBlock(), createElementBlock("button", {
                      key: status.id,
                      type: "button",
                      class: "h-6 rounded-md border px-2 text-[11px] transition-colors",
                      style: normalizeStyle({
                        background: draftStatus.value === status.id ? status.badgeBg : "transparent",
                        borderColor: draftStatus.value === status.id ? "var(--color-accent)" : "var(--color-border-default)",
                        color: draftStatus.value === status.id ? status.badgeText : "var(--color-text-secondary)"
                      }),
                      onClick: ($event) => draftStatus.value = status.id
                    }, toDisplayString(status.label), 13, _hoisted_12);
                  }), 128))
                ])
              ]),
              createBaseVNode("button", {
                type: "submit",
                disabled: !canSubmitDraft.value,
                class: "h-8 shrink-0 rounded-lg px-4 text-xs font-medium text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40",
                style: { "background": "var(--color-accent)" }
              }, toDisplayString(submitting.value ? "保存中…" : "记录灵感"), 9, _hoisted_13)
            ])
          ], 544),
          createBaseVNode("div", _hoisted_14, [
            createBaseVNode("div", _hoisted_15, [
              (openBlock(true), createElementBlock(Fragment, null, renderList([
                { id: "all", label: "全部" },
                ...unref(IDEA_STATUS_LIST)
              ], (tab) => {
                return openBlock(), createElementBlock("button", {
                  key: tab.id,
                  type: "button",
                  class: "flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors",
                  style: normalizeStyle({
                    background: unref(ideaStore).activeStatus === tab.id ? "var(--color-accent-muted)" : "var(--control-bg)",
                    borderColor: unref(ideaStore).activeStatus === tab.id ? "var(--color-accent)" : "var(--color-border-default)",
                    color: unref(ideaStore).activeStatus === tab.id ? "var(--color-text-primary)" : "var(--color-text-secondary)"
                  }),
                  onClick: ($event) => unref(ideaStore).setActiveStatus(tab.id)
                }, [
                  createBaseVNode("span", null, toDisplayString(tab.label), 1),
                  createBaseVNode("span", _hoisted_17, toDisplayString(unref(ideaStore).statusCounts[tab.id]), 1)
                ], 12, _hoisted_16);
              }), 128))
            ]),
            createBaseVNode("div", _hoisted_18, [
              createBaseVNode("div", _hoisted_19, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(unref(IDEA_COLOR_LIST), (color) => {
                  return openBlock(), createElementBlock("button", {
                    key: color.id,
                    type: "button",
                    class: "flex h-7 w-7 items-center justify-center rounded-lg border transition-colors",
                    style: normalizeStyle({
                      background: unref(ideaStore).activeColor === color.id ? "var(--color-accent-muted)" : "var(--control-bg)",
                      borderColor: unref(ideaStore).activeColor === color.id ? "var(--color-accent)" : "var(--color-border-default)"
                    }),
                    title: `筛选分类：${color.label}`,
                    "aria-label": `筛选分类：${color.label}`,
                    onClick: ($event) => unref(ideaStore).setActiveColor(color.id)
                  }, [
                    createBaseVNode("span", {
                      class: "h-2.5 w-2.5 rounded-full",
                      style: normalizeStyle({ background: color.dot })
                    }, null, 4)
                  ], 12, _hoisted_20);
                }), 128))
              ]),
              createBaseVNode("div", _hoisted_21, [
                _cache[18] || (_cache[18] = createBaseVNode("label", {
                  for: "vault-search-input",
                  class: "sr-only"
                }, "搜索灵感", -1)),
                (openBlock(), createElementBlock("svg", _hoisted_22, [..._cache[17] || (_cache[17] = [
                  createBaseVNode("path", {
                    "stroke-linecap": "round",
                    "stroke-linejoin": "round",
                    d: "m21 21-4.35-4.35m0 0A7.5 7.5 0 1 0 6.04 6.04a7.5 7.5 0 0 0 10.61 10.61Z"
                  }, null, -1)
                ])])),
                withDirectives(createBaseVNode("input", {
                  id: "vault-search-input",
                  "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => unref(ideaStore).searchQuery = $event),
                  type: "search",
                  class: "h-7 w-52 select-text rounded-lg border pl-8 pr-2.5 text-xs outline-none transition-colors",
                  style: { "background": "var(--control-bg)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                  placeholder: "搜索正文、AI 笔记或 #标签…"
                }, null, 512), [
                  [vModelText, unref(ideaStore).searchQuery]
                ])
              ])
            ])
          ]),
          unref(ideaStore).allTags.length > 0 ? (openBlock(), createElementBlock("div", _hoisted_23, [
            _cache[19] || (_cache[19] = createBaseVNode("span", {
              class: "shrink-0 text-[11px]",
              style: { "color": "var(--color-text-secondary)" }
            }, "标签：", -1)),
            (openBlock(true), createElementBlock(Fragment, null, renderList(unref(ideaStore).allTags, (tag) => {
              return openBlock(), createElementBlock("button", {
                key: tag,
                type: "button",
                class: "h-6 shrink-0 rounded-md border px-2 text-[11px] font-medium transition-colors",
                style: normalizeStyle({
                  background: unref(ideaStore).activeTag === tag ? "var(--color-accent-muted)" : "var(--control-bg)",
                  borderColor: unref(ideaStore).activeTag === tag ? "var(--color-accent)" : "var(--color-border-default)",
                  color: unref(ideaStore).activeTag === tag ? "var(--color-text-primary)" : "var(--color-text-secondary)"
                }),
                onClick: ($event) => unref(ideaStore).setActiveTag(tag)
              }, " #" + toDisplayString(tag), 13, _hoisted_24);
            }), 128))
          ])) : createCommentVNode("", true)
        ]),
        createBaseVNode("div", _hoisted_25, [
          createBaseVNode("div", _hoisted_26, [
            unref(ideaStore).filteredItems.length === 0 ? (openBlock(), createElementBlock("div", _hoisted_27, [
              createBaseVNode("p", _hoisted_28, toDisplayString(unref(ideaStore).count === 0 ? "灵感库还是空的" : "当前筛选下没有灵感"), 1),
              createBaseVNode("p", _hoisted_29, toDisplayString(unref(ideaStore).count === 0 ? "在上方输入想法，或使用桌面贴边胶囊 / 剪贴板入库随时捕捉。" : "试试切换状态、分类色标或清空搜索条件。"), 1)
            ])) : (openBlock(), createElementBlock("div", _hoisted_30, [
              (openBlock(true), createElementBlock(Fragment, null, renderList(unref(ideaStore).filteredItems, (item) => {
                return openBlock(), createElementBlock("article", {
                  key: item.id,
                  class: "group relative flex cursor-pointer flex-col justify-between rounded-xl border p-3.5 transition-all",
                  style: normalizeStyle({
                    background: selectedId.value === item.id ? "var(--color-bg-overlay)" : "var(--panel-bg)",
                    borderColor: selectedId.value === item.id ? "var(--color-accent)" : "var(--panel-border)",
                    borderLeftWidth: "3px",
                    borderLeftColor: item.pinned ? "var(--color-accent-hover)" : unref(getIdeaColorMeta)(item.color).border
                  }),
                  onClick: ($event) => selectedId.value = item.id
                }, [
                  createBaseVNode("div", null, [
                    createBaseVNode("div", _hoisted_32, [
                      createBaseVNode("div", _hoisted_33, [
                        createBaseVNode("button", {
                          type: "button",
                          class: "rounded-md px-2 py-0.5 text-[10px] font-medium transition-opacity hover:opacity-85",
                          style: normalizeStyle({
                            background: unref(getIdeaStatusMeta)(item.status).badgeBg,
                            color: unref(getIdeaStatusMeta)(item.status).badgeText
                          }),
                          title: "点击切换状态",
                          onClick: withModifiers(($event) => cycleCardStatus(item), ["stop"])
                        }, toDisplayString(unref(getIdeaStatusMeta)(item.status).label), 13, _hoisted_34),
                        createBaseVNode("span", _hoisted_35, [
                          createBaseVNode("span", {
                            class: "h-1.5 w-1.5 rounded-full",
                            style: normalizeStyle({ background: unref(getIdeaColorMeta)(item.color).dot })
                          }, null, 4),
                          createTextVNode(" " + toDisplayString(unref(getIdeaColorMeta)(item.color).label), 1)
                        ]),
                        item.aiNote ? (openBlock(), createElementBlock("span", _hoisted_36, " AI ")) : createCommentVNode("", true)
                      ]),
                      createBaseVNode("span", _hoisted_37, toDisplayString(unref(formatIdeaRelativeTime)(item.createdAt)), 1)
                    ]),
                    createBaseVNode("p", _hoisted_38, toDisplayString(item.content), 1),
                    item.tags.length > 0 ? (openBlock(), createElementBlock("div", _hoisted_39, [
                      (openBlock(true), createElementBlock(Fragment, null, renderList(item.tags, (tag) => {
                        return openBlock(), createElementBlock("button", {
                          key: tag,
                          type: "button",
                          class: "rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors hover:bg-white/[0.08]",
                          style: { "background": "var(--color-accent-subtle)", "color": "var(--color-accent-hover)" },
                          onClick: withModifiers(($event) => unref(ideaStore).setActiveTag(tag), ["stop"])
                        }, " #" + toDisplayString(tag), 9, _hoisted_40);
                      }), 128))
                    ])) : createCommentVNode("", true)
                  ]),
                  createBaseVNode("div", _hoisted_41, [
                    createBaseVNode("button", {
                      type: "button",
                      class: "flex h-6 items-center rounded px-2 text-[11px] transition-colors hover:bg-white/[0.08]",
                      style: { "color": "var(--color-text-secondary)" },
                      onClick: withModifiers(($event) => copyText(item.id, item.content), ["stop"])
                    }, toDisplayString(copiedId.value === item.id ? "已复制" : "复制"), 9, _hoisted_42),
                    createBaseVNode("button", {
                      type: "button",
                      class: "flex h-6 items-center rounded px-2 text-[11px] transition-colors hover:bg-white/[0.08]",
                      style: normalizeStyle({
                        color: item.pinned ? "var(--color-accent-hover)" : "var(--color-text-secondary)"
                      }),
                      onClick: withModifiers(($event) => unref(ideaStore).togglePin(item.id), ["stop"])
                    }, toDisplayString(item.pinned ? "取消置顶" : "置顶"), 13, _hoisted_43),
                    createBaseVNode("button", {
                      type: "button",
                      class: "flex h-6 items-center rounded px-2 text-[11px] transition-colors hover:bg-rose-500/20 hover:text-rose-400",
                      style: { "color": "var(--color-text-secondary)" },
                      onClick: withModifiers(($event) => unref(ideaStore).removeIdea(item.id), ["stop"])
                    }, " 删除 ", 8, _hoisted_44)
                  ])
                ], 12, _hoisted_31);
              }), 128))
            ]))
          ]),
          createBaseVNode("aside", _hoisted_45, [
            !selectedItem.value ? (openBlock(), createElementBlock("div", _hoisted_46, [..._cache[20] || (_cache[20] = [
              createBaseVNode("p", {
                class: "text-xs font-medium",
                style: { "color": "var(--color-text-primary)" }
              }, " 选择一条灵感以编辑或调用 AI ", -1),
              createBaseVNode("p", {
                class: "mt-1.5 text-[11px]",
                style: { "color": "var(--color-text-secondary)" }
              }, " 点击左侧任意卡片即可就地修改正文、调整状态与分类，或使用 AI 一键扩写与拆解待办。 ", -1)
            ])])) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
              createBaseVNode("div", _hoisted_47, [
                _cache[21] || (_cache[21] = createBaseVNode("span", {
                  class: "text-xs font-semibold",
                  style: { "color": "var(--color-text-primary)" }
                }, "详情与编辑", -1)),
                createBaseVNode("span", _hoisted_48, " 更新于 " + toDisplayString(unref(formatIdeaRelativeTime)(selectedItem.value.updatedAt)), 1)
              ]),
              createBaseVNode("div", _hoisted_49, [
                createBaseVNode("div", null, [
                  _cache[23] || (_cache[23] = createBaseVNode("label", {
                    for: "vault-detail-editor",
                    class: "sr-only"
                  }, "编辑灵感内容", -1)),
                  withDirectives(createBaseVNode("textarea", {
                    id: "vault-detail-editor",
                    "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => editContent.value = $event),
                    class: "vault-detail-textarea select-text rounded-xl border px-3 py-2.5 text-xs leading-relaxed outline-none transition-colors",
                    style: { "background": "var(--control-bg)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                    onKeydown: handleEditKeydown
                  }, null, 544), [
                    [vModelText, editContent.value]
                  ]),
                  createBaseVNode("div", _hoisted_50, [
                    _cache[22] || (_cache[22] = createBaseVNode("span", {
                      class: "text-[11px]",
                      style: { "color": "var(--color-text-secondary)" }
                    }, " Ctrl+S 保存修改 ", -1)),
                    createBaseVNode("button", {
                      type: "button",
                      disabled: !isEditDirty.value || savingEdit.value,
                      class: "h-7 rounded-lg px-3 text-xs font-medium text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40",
                      style: { "background": "var(--color-accent)" },
                      onClick: saveEdit
                    }, toDisplayString(savingEdit.value ? "保存中…" : "保存修改"), 9, _hoisted_51)
                  ])
                ]),
                createBaseVNode("div", _hoisted_52, [
                  createBaseVNode("div", null, [
                    _cache[24] || (_cache[24] = createBaseVNode("span", {
                      class: "block text-[11px] mb-1.5",
                      style: { "color": "var(--color-text-secondary)" }
                    }, "状态流转", -1)),
                    createBaseVNode("div", _hoisted_53, [
                      (openBlock(true), createElementBlock(Fragment, null, renderList(unref(IDEA_STATUS_LIST), (status) => {
                        return openBlock(), createElementBlock("button", {
                          key: status.id,
                          type: "button",
                          class: "h-6 rounded-md border px-2 text-[11px] font-medium transition-colors",
                          style: normalizeStyle({
                            background: selectedItem.value.status === status.id ? status.badgeBg : "transparent",
                            borderColor: selectedItem.value.status === status.id ? "var(--color-accent)" : "var(--color-border-default)",
                            color: selectedItem.value.status === status.id ? status.badgeText : "var(--color-text-secondary)"
                          }),
                          onClick: ($event) => setItemStatus(selectedItem.value.id, status.id)
                        }, toDisplayString(status.label), 13, _hoisted_54);
                      }), 128))
                    ])
                  ]),
                  createBaseVNode("div", null, [
                    _cache[25] || (_cache[25] = createBaseVNode("span", {
                      class: "block text-[11px] mb-1.5",
                      style: { "color": "var(--color-text-secondary)" }
                    }, "分类色标", -1)),
                    createBaseVNode("div", _hoisted_55, [
                      (openBlock(true), createElementBlock(Fragment, null, renderList(unref(IDEA_COLOR_LIST), (color) => {
                        return openBlock(), createElementBlock("button", {
                          key: color.id,
                          type: "button",
                          class: "flex h-6 items-center gap-1 rounded-md border px-2 text-[11px] transition-colors",
                          style: normalizeStyle({
                            background: selectedItem.value.color === color.id ? "var(--color-accent-muted)" : "transparent",
                            borderColor: selectedItem.value.color === color.id ? "var(--color-accent)" : "var(--color-border-default)",
                            color: selectedItem.value.color === color.id ? "var(--color-text-primary)" : "var(--color-text-secondary)"
                          }),
                          onClick: ($event) => setItemColor(selectedItem.value.id, color.id)
                        }, [
                          createBaseVNode("span", {
                            class: "h-2 w-2 rounded-full",
                            style: normalizeStyle({ background: color.dot })
                          }, null, 4),
                          createBaseVNode("span", null, toDisplayString(color.label), 1)
                        ], 12, _hoisted_56);
                      }), 128))
                    ])
                  ])
                ]),
                createBaseVNode("div", _hoisted_57, [
                  createBaseVNode("div", _hoisted_58, [
                    _cache[26] || (_cache[26] = createBaseVNode("span", {
                      class: "text-xs font-semibold",
                      style: { "color": "var(--color-text-primary)" }
                    }, " AI 灵感实验室 ", -1)),
                    unref(ai).defaultProfile.value ? (openBlock(), createElementBlock("span", _hoisted_59, toDisplayString(unref(ai).defaultProfile.value.name), 1)) : createCommentVNode("", true)
                  ]),
                  !unref(ai).isConfigured.value ? (openBlock(), createElementBlock("div", _hoisted_60, [
                    _cache[27] || (_cache[27] = createBaseVNode("p", {
                      class: "text-[11px] leading-relaxed",
                      style: { "color": "var(--color-text-secondary)" }
                    }, " 尚未配置可用的 AI 模型。连接全局 AI 配置中心后即可一键扩写方案、拆解待办与自动提炼标签。 ", -1)),
                    createBaseVNode("button", {
                      type: "button",
                      class: "h-7 rounded-lg px-3 text-xs font-medium text-white",
                      style: { "background": "var(--color-accent)" },
                      onClick: _cache[3] || (_cache[3] = ($event) => unref(ai).openConfig())
                    }, " 前往 AI 配置中心 ")
                  ])) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
                    createBaseVNode("div", _hoisted_61, [
                      createBaseVNode("button", {
                        type: "button",
                        disabled: unref(ai).loading.value,
                        class: "h-7 rounded-lg border px-2.5 text-[11px] font-medium transition-colors hover:border-indigo-500/50 disabled:opacity-50",
                        style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                        onClick: _cache[4] || (_cache[4] = ($event) => runAiAction("expand"))
                      }, toDisplayString(unref(ai).loading.value && aiModeActive.value === "expand" ? "扩写中…" : "AI 扩写方案"), 9, _hoisted_62),
                      createBaseVNode("button", {
                        type: "button",
                        disabled: unref(ai).loading.value,
                        class: "h-7 rounded-lg border px-2.5 text-[11px] font-medium transition-colors hover:border-indigo-500/50 disabled:opacity-50",
                        style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                        onClick: _cache[5] || (_cache[5] = ($event) => runAiAction("tasks"))
                      }, toDisplayString(unref(ai).loading.value && aiModeActive.value === "tasks" ? "拆解中…" : "拆解待办"), 9, _hoisted_63),
                      createBaseVNode("button", {
                        type: "button",
                        disabled: unref(ai).loading.value,
                        class: "h-7 rounded-lg border px-2.5 text-[11px] font-medium transition-colors hover:border-indigo-500/50 disabled:opacity-50",
                        style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                        onClick: _cache[6] || (_cache[6] = ($event) => runAiAction("tags"))
                      }, toDisplayString(unref(ai).loading.value && aiModeActive.value === "tags" ? "提炼中…" : "提炼标签"), 9, _hoisted_64),
                      unref(ai).loading.value ? (openBlock(), createElementBlock("button", {
                        key: 0,
                        type: "button",
                        class: "h-7 rounded-lg border px-2.5 text-[11px] font-medium",
                        style: { "border-color": "var(--color-error)", "color": "var(--color-error)" },
                        onClick: _cache[7] || (_cache[7] = ($event) => unref(ai).stop())
                      }, " 停止 ")) : createCommentVNode("", true)
                    ]),
                    aiError.value ? (openBlock(), createElementBlock("p", _hoisted_65, toDisplayString(aiError.value), 1)) : createCommentVNode("", true),
                    displayAiText.value ? (openBlock(), createElementBlock("div", _hoisted_66, [
                      createBaseVNode("pre", _hoisted_67, toDisplayString(displayAiText.value), 1),
                      !unref(ai).loading.value ? (openBlock(), createElementBlock("div", _hoisted_68, [
                        createBaseVNode("button", {
                          type: "button",
                          class: "h-6 rounded px-2 text-[11px] transition-colors hover:bg-white/[0.08]",
                          style: { "color": "var(--color-text-secondary)" },
                          onClick: _cache[8] || (_cache[8] = ($event) => copyText(`ai-${selectedItem.value.id}`, displayAiText.value))
                        }, toDisplayString(copiedId.value === `ai-${selectedItem.value.id}` ? "已复制" : "复制结果"), 1),
                        createBaseVNode("button", {
                          type: "button",
                          class: "h-6 rounded px-2 text-[11px] transition-colors hover:bg-white/[0.08]",
                          style: { "color": "var(--color-accent-hover)" },
                          onClick: appendAiNoteToContent
                        }, " 追加到正文 "),
                        createBaseVNode("button", {
                          type: "button",
                          class: "h-6 rounded px-2 text-[11px] transition-colors hover:bg-rose-500/20 hover:text-rose-400",
                          style: { "color": "var(--color-text-secondary)" },
                          onClick: clearAiNote
                        }, " 清空 ")
                      ])) : createCommentVNode("", true)
                    ])) : createCommentVNode("", true)
                  ], 64))
                ])
              ])
            ], 64))
          ])
        ])
      ]);
    };
  }
});
const index = /* @__PURE__ */ _export_sfc(_sfc_main, [["__scopeId", "data-v-98c0011f"]]);
export {
  index as default
};
