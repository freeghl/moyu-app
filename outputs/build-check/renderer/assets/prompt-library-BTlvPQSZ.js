import { d as defineComponent, c as createElementBlock, b as createBaseVNode, e as withDirectives, v as vModelText, f as unref, F as Fragment, r as renderList, g as createCommentVNode, t as toDisplayString, m as ref, q as computed, s as openBlock, n as normalizeStyle } from "./index-DaUCWykx.js";
import { u as useToolState } from "./useToolState-wDh8GU0k.js";
const _hoisted_1 = { class: "flex h-full min-h-0" };
const _hoisted_2 = {
  class: "flex w-60 shrink-0 flex-col border-r",
  style: { "border-color": "var(--color-border-muted)", "background": "var(--color-bg-elevated)" }
};
const _hoisted_3 = {
  class: "space-y-2 border-b p-2",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_4 = { class: "min-h-0 flex-1 overflow-y-auto p-1.5" };
const _hoisted_5 = ["onClick"];
const _hoisted_6 = {
  key: 0,
  class: "px-2 py-6 text-center text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_7 = {
  key: 0,
  class: "flex min-w-0 flex-1 flex-col"
};
const _hoisted_8 = {
  class: "flex items-center gap-2 border-b px-4 py-2",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_9 = {
  key: 1,
  class: "flex flex-1 items-center justify-center text-xs",
  style: { "color": "var(--color-text-tertiary)" }
};
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "index",
  setup(__props) {
    const SEED = [
      {
        id: "seed-review",
        title: "代码审查",
        content: "请以资深工程师的身份审查下面的代码，重点关注：\n1. 潜在 bug 与边界条件\n2. 可读性与命名\n3. 性能与安全\n按严重程度排序，只给出必要的问题。"
      },
      {
        id: "seed-explain",
        title: "解释一段代码",
        content: "请逐段解释下面代码的作用，说明输入输出、关键分支和可能的坑，最后给出一句话总结。"
      },
      {
        id: "seed-commit",
        title: "生成提交信息",
        content: "根据下面的改动生成一条符合 Conventional Commits 的提交信息，包含 type、scope 和中文正文。"
      }
    ];
    const state = useToolState("prompt-library", {
      prompts: SEED,
      selectedId: SEED[0].id,
      query: ""
    });
    const copied = ref(false);
    const filtered = computed(() => {
      const q = state.value.query.trim().toLowerCase();
      if (!q) return state.value.prompts;
      return state.value.prompts.filter(
        (item) => item.title.toLowerCase().includes(q) || item.content.toLowerCase().includes(q)
      );
    });
    const selected = computed(
      () => state.value.prompts.find((item) => item.id === state.value.selectedId) ?? null
    );
    const draft = computed(() => selected.value ?? { id: "", title: "", content: "" });
    function create() {
      const prompt = { id: crypto.randomUUID(), title: "新的提示词", content: "" };
      state.value.prompts = [prompt, ...state.value.prompts];
      state.value.selectedId = prompt.id;
      state.value.query = "";
    }
    function remove(id) {
      const next = state.value.prompts.filter((item) => item.id !== id);
      state.value.prompts = next;
      if (state.value.selectedId === id) state.value.selectedId = next[0]?.id ?? "";
    }
    async function copy() {
      if (!selected.value?.content) return;
      await navigator.clipboard.writeText(selected.value.content);
      copied.value = true;
      setTimeout(() => copied.value = false, 1200);
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("section", _hoisted_1, [
        createBaseVNode("aside", _hoisted_2, [
          createBaseVNode("div", _hoisted_3, [
            withDirectives(createBaseVNode("input", {
              "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => unref(state).query = $event),
              class: "w-full rounded-md border px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500",
              style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
              placeholder: "搜索提示词…",
              "aria-label": "搜索提示词"
            }, null, 512), [
              [vModelText, unref(state).query]
            ]),
            createBaseVNode("button", {
              type: "button",
              class: "w-full cursor-pointer rounded-md px-2 py-1.5 text-xs font-medium text-white hover:opacity-90",
              style: { "background": "var(--color-accent)" },
              onClick: create
            }, " + 新建提示词 ")
          ]),
          createBaseVNode("ul", _hoisted_4, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(filtered.value, (item) => {
              return openBlock(), createElementBlock("li", {
                key: item.id
              }, [
                createBaseVNode("button", {
                  type: "button",
                  class: "w-full cursor-pointer truncate rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-white/[0.04]",
                  style: normalizeStyle({
                    background: item.id === unref(state).selectedId ? "var(--color-accent-muted)" : "transparent",
                    color: item.id === unref(state).selectedId ? "var(--color-text-primary)" : "var(--color-text-secondary)"
                  }),
                  onClick: ($event) => unref(state).selectedId = item.id
                }, toDisplayString(item.title || "未命名"), 13, _hoisted_5)
              ]);
            }), 128)),
            !filtered.value.length ? (openBlock(), createElementBlock("li", _hoisted_6, " 没有匹配的提示词 ")) : createCommentVNode("", true)
          ])
        ]),
        selected.value ? (openBlock(), createElementBlock("div", _hoisted_7, [
          createBaseVNode("header", _hoisted_8, [
            withDirectives(createBaseVNode("input", {
              "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => draft.value.title = $event),
              class: "min-w-0 flex-1 rounded-md bg-transparent px-1 py-1 text-sm font-semibold outline-none focus:bg-white/[0.04]",
              style: { "color": "var(--color-text-primary)" },
              "aria-label": "提示词标题"
            }, null, 512), [
              [vModelText, draft.value.title]
            ]),
            createBaseVNode("button", {
              type: "button",
              class: "shrink-0 cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium text-white hover:opacity-90",
              style: { "background": "var(--color-accent)" },
              onClick: copy
            }, toDisplayString(copied.value ? "已复制" : "复制内容"), 1),
            createBaseVNode("button", {
              type: "button",
              class: "shrink-0 cursor-pointer rounded-md border px-2.5 py-1 text-xs hover:bg-white/[0.04]",
              style: { "border-color": "var(--color-border-default)", "color": "var(--color-error)" },
              onClick: _cache[2] || (_cache[2] = ($event) => remove(draft.value.id))
            }, " 删除 ")
          ]),
          withDirectives(createBaseVNode("textarea", {
            "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => draft.value.content = $event),
            class: "min-h-0 flex-1 resize-none bg-transparent px-4 py-3 font-mono text-sm leading-6 outline-none",
            style: { "color": "var(--color-text-primary)" },
            placeholder: "在这里写下提示词正文…",
            "aria-label": "提示词内容",
            spellcheck: "false"
          }, null, 512), [
            [vModelText, draft.value.content]
          ])
        ])) : (openBlock(), createElementBlock("div", _hoisted_9, " 左侧新建一条提示词开始使用 "))
      ]);
    };
  }
});
export {
  _sfc_main as default
};
