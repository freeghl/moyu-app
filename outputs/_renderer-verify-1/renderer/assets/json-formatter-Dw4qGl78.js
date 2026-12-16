import { d as defineComponent, c as createElementBlock, b as createBaseVNode, F as Fragment, r as renderList, t as toDisplayString, g as createCommentVNode, e as withDirectives, v as vModelText, f as unref, m as ref, q as computed, s as openBlock, n as normalizeStyle } from "./index-BcNYS4r6.js";
import { u as useToolState } from "./useToolState-D3rYupCJ.js";
const _hoisted_1 = { class: "flex h-full min-h-0 flex-col" };
const _hoisted_2 = {
  class: "flex flex-wrap items-center gap-2 border-b px-4 py-2 text-xs",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_3 = {
  class: "ml-2 flex items-center gap-1",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_4 = ["onClick"];
const _hoisted_5 = { class: "ml-auto flex items-center gap-2" };
const _hoisted_6 = {
  key: 0,
  class: "font-mono text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_7 = {
  key: 0,
  role: "alert",
  class: "border-b px-4 py-2 font-mono text-[11px]",
  style: { "border-color": "var(--color-border-muted)", "color": "var(--color-error)" }
};
const _hoisted_8 = { class: "grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2" };
const _hoisted_9 = ["value"];
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "index",
  setup(__props) {
    const state = useToolState("json-formatter", {
      input: '{"name":"moyu","tags":["browser","electron"],"version":1}',
      indent: 2
    });
    const output = ref("");
    const error = ref("");
    const copied = ref(false);
    const stats = computed(() => {
      if (!output.value) return "";
      return `${output.value.length} 字符 · ${output.value.split("\n").length} 行`;
    });
    function format() {
      try {
        const parsed = JSON.parse(state.value.input);
        output.value = JSON.stringify(parsed, null, state.value.indent);
        error.value = "";
      } catch (problem) {
        output.value = "";
        error.value = problem.message;
      }
    }
    function minify() {
      try {
        const parsed = JSON.parse(state.value.input);
        output.value = JSON.stringify(parsed);
        error.value = "";
      } catch (problem) {
        output.value = "";
        error.value = problem.message;
      }
    }
    function escapeString() {
      const text = output.value || state.value.input;
      output.value = JSON.stringify(text);
      error.value = "";
    }
    async function copy() {
      if (!output.value) return;
      await navigator.clipboard.writeText(output.value);
      copied.value = true;
      setTimeout(() => copied.value = false, 1200);
    }
    function clear() {
      state.value.input = "";
      output.value = "";
      error.value = "";
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("section", _hoisted_1, [
        createBaseVNode("header", _hoisted_2, [
          createBaseVNode("button", {
            type: "button",
            class: "rounded-md px-2.5 py-1 font-medium text-white hover:opacity-90",
            style: { "background": "var(--color-accent)" },
            onClick: format
          }, " 格式化 "),
          createBaseVNode("button", {
            type: "button",
            class: "rounded-md border px-2.5 py-1 hover:bg-white/[0.04]",
            style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)" },
            onClick: minify
          }, " 压缩 "),
          createBaseVNode("button", {
            type: "button",
            class: "rounded-md border px-2.5 py-1 hover:bg-white/[0.04]",
            style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)" },
            onClick: escapeString
          }, " 转义为字符串 "),
          createBaseVNode("div", _hoisted_3, [
            _cache[1] || (_cache[1] = createBaseVNode("span", null, "缩进", -1)),
            (openBlock(), createElementBlock(Fragment, null, renderList([2, 4], (width) => {
              return createBaseVNode("button", {
                key: width,
                type: "button",
                class: "rounded px-1.5 py-0.5 font-mono",
                style: normalizeStyle({
                  background: unref(state).indent === width ? "var(--color-accent-muted)" : "transparent",
                  color: unref(state).indent === width ? "var(--color-accent-hover)" : "var(--color-text-tertiary)"
                }),
                onClick: ($event) => unref(state).indent = width
              }, toDisplayString(width), 13, _hoisted_4);
            }), 64))
          ]),
          createBaseVNode("div", _hoisted_5, [
            stats.value ? (openBlock(), createElementBlock("span", _hoisted_6, toDisplayString(stats.value), 1)) : createCommentVNode("", true),
            createBaseVNode("button", {
              type: "button",
              class: "rounded-md border px-2.5 py-1 hover:bg-white/[0.04]",
              style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)" },
              onClick: copy
            }, toDisplayString(copied.value ? "已复制" : "复制结果"), 1),
            createBaseVNode("button", {
              type: "button",
              class: "rounded-md border px-2.5 py-1 hover:bg-white/[0.04]",
              style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-tertiary)" },
              onClick: clear
            }, " 清空 ")
          ])
        ]),
        error.value ? (openBlock(), createElementBlock("p", _hoisted_7, toDisplayString(error.value), 1)) : createCommentVNode("", true),
        createBaseVNode("div", _hoisted_8, [
          withDirectives(createBaseVNode("textarea", {
            "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => unref(state).input = $event),
            class: "h-full min-h-[240px] w-full resize-none border-b p-4 font-mono text-sm outline-none lg:border-b-0 lg:border-r",
            style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-muted)", "color": "var(--color-text-primary)" },
            spellcheck: "false",
            placeholder: "粘贴 JSON…",
            "aria-label": "JSON 输入"
          }, null, 512), [
            [vModelText, unref(state).input]
          ]),
          createBaseVNode("textarea", {
            value: output.value,
            readonly: "",
            class: "h-full min-h-[240px] w-full resize-none p-4 font-mono text-sm outline-none",
            style: { "background": "var(--color-bg-elevated)", "color": "var(--color-text-secondary)" },
            spellcheck: "false",
            placeholder: "结果会出现在这里",
            "aria-label": "JSON 输出",
            "aria-live": "polite"
          }, null, 8, _hoisted_9)
        ])
      ]);
    };
  }
});
export {
  _sfc_main as default
};
