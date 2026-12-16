import { d as defineComponent, c as createElementBlock, b as createBaseVNode, F as Fragment, r as renderList, e as withDirectives, v as vModelText, f as unref, t as toDisplayString, g as createCommentVNode, m as ref, q as computed, s as openBlock, n as normalizeStyle } from "./index-Zv3xOMHp.js";
import { u as useToolState } from "./useToolState-ax1uOJmD.js";
const _hoisted_1 = { class: "flex h-full min-h-0 flex-col" };
const _hoisted_2 = {
  class: "flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2.5 text-[11px]",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_3 = ["checked", "onChange"];
const _hoisted_4 = { style: { "color": "var(--color-text-secondary)" } };
const _hoisted_5 = { class: "flex items-center gap-1.5" };
const _hoisted_6 = { class: "ml-auto flex items-center gap-2" };
const _hoisted_7 = {
  class: "font-mono",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_8 = { class: "grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2" };
const _hoisted_9 = {
  class: "flex min-h-0 flex-col border-b lg:border-b-0 lg:border-r",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_10 = {
  class: "flex min-h-0 flex-col",
  style: { "background": "var(--color-bg-elevated)" }
};
const _hoisted_11 = {
  class: "min-h-0 flex-1 overflow-y-auto p-4 font-mono text-sm leading-6",
  "aria-live": "polite"
};
const _hoisted_12 = {
  key: 0,
  class: "text-xs",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_13 = {
  class: "w-6 shrink-0 text-right text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "index",
  setup(__props) {
    const state = useToolState("filename-cleaner", {
      input: "My File Name (1).txt\n报告 2026/01 终稿.pdf\n  logo  Final .png",
      spaceToUnderscore: true,
      stripIllegal: true,
      collapseUnderscore: true,
      lowercase: false,
      numbering: false,
      find: "",
      replace: ""
    });
    const copied = ref(false);
    const rules = computed(() => [
      { key: "stripIllegal", label: '去掉非法字符（\\ / : * ? " < > |）' },
      { key: "spaceToUnderscore", label: "空格转下划线" },
      { key: "collapseUnderscore", label: "合并重复下划线并去掉首尾" },
      { key: "lowercase", label: "转为小写" },
      { key: "numbering", label: "添加序号前缀（01_、02_…）" }
    ]);
    const sourceLines = computed(() => state.value.input.split("\n").map((line) => line.trim()).filter(Boolean));
    const results = computed(() => {
      const find = state.value.find;
      return sourceLines.value.map((line, index) => {
        let name = line;
        if (state.value.stripIllegal) name = name.replace(/[\\/:*?"<>|]/g, "-");
        if (find) name = name.split(find).join(state.value.replace);
        if (state.value.spaceToUnderscore) name = name.replace(/\s+/g, "_");
        if (state.value.collapseUnderscore) name = name.replace(/_+/g, "_").replace(/^_|_$/g, "");
        if (state.value.lowercase) name = name.toLowerCase();
        if (state.value.numbering) name = `${String(index + 1).padStart(2, "0")}_${name}`;
        return { before: line, after: name };
      });
    });
    const changedCount = computed(() => results.value.filter((item) => item.before !== item.after).length);
    function toggle(key) {
      state.value[key] = !state.value[key];
    }
    async function copyAll() {
      if (!results.value.length) return;
      await navigator.clipboard.writeText(results.value.map((item) => item.after).join("\n"));
      copied.value = true;
      setTimeout(() => copied.value = false, 1200);
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("section", _hoisted_1, [
        createBaseVNode("header", _hoisted_2, [
          (openBlock(true), createElementBlock(Fragment, null, renderList(rules.value, (rule) => {
            return openBlock(), createElementBlock("label", {
              key: rule.key,
              class: "flex cursor-pointer items-center gap-1.5"
            }, [
              createBaseVNode("input", {
                type: "checkbox",
                checked: unref(state)[rule.key],
                class: "accent-indigo-500",
                onChange: ($event) => toggle(rule.key)
              }, null, 40, _hoisted_3),
              createBaseVNode("span", _hoisted_4, toDisplayString(rule.label), 1)
            ]);
          }), 128)),
          createBaseVNode("div", _hoisted_5, [
            withDirectives(createBaseVNode("input", {
              "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => unref(state).find = $event),
              class: "w-24 rounded border px-2 py-1 outline-none focus:border-indigo-500",
              style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
              placeholder: "查找",
              "aria-label": "查找文本"
            }, null, 512), [
              [vModelText, unref(state).find]
            ]),
            withDirectives(createBaseVNode("input", {
              "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => unref(state).replace = $event),
              class: "w-24 rounded border px-2 py-1 outline-none focus:border-indigo-500",
              style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
              placeholder: "替换为",
              "aria-label": "替换文本"
            }, null, 512), [
              [vModelText, unref(state).replace]
            ])
          ]),
          createBaseVNode("div", _hoisted_6, [
            createBaseVNode("span", _hoisted_7, toDisplayString(results.value.length) + " 行 · 改动 " + toDisplayString(changedCount.value), 1),
            createBaseVNode("button", {
              type: "button",
              class: "cursor-pointer rounded-md px-2.5 py-1 text-white hover:opacity-90",
              style: { "background": "var(--color-accent)" },
              onClick: copyAll
            }, toDisplayString(copied.value ? "已复制" : "复制结果"), 1)
          ])
        ]),
        createBaseVNode("div", _hoisted_8, [
          createBaseVNode("div", _hoisted_9, [
            _cache[3] || (_cache[3] = createBaseVNode("span", {
              class: "px-4 pt-3 text-[11px] uppercase tracking-wider",
              style: { "color": "var(--color-text-tertiary)" }
            }, "原始文件名（每行一个）", -1)),
            withDirectives(createBaseVNode("textarea", {
              "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => unref(state).input = $event),
              class: "min-h-[220px] flex-1 resize-none bg-transparent p-4 font-mono text-sm leading-6 outline-none",
              style: { "color": "var(--color-text-primary)" },
              spellcheck: "false",
              "aria-label": "原始文件名"
            }, null, 512), [
              [vModelText, unref(state).input]
            ])
          ]),
          createBaseVNode("div", _hoisted_10, [
            _cache[4] || (_cache[4] = createBaseVNode("span", {
              class: "px-4 pt-3 text-[11px] uppercase tracking-wider",
              style: { "color": "var(--color-text-tertiary)" }
            }, "整理后", -1)),
            createBaseVNode("div", _hoisted_11, [
              !results.value.length ? (openBlock(), createElementBlock("p", _hoisted_12, "左侧输入文件名后实时预览")) : createCommentVNode("", true),
              (openBlock(true), createElementBlock(Fragment, null, renderList(results.value, (item, index) => {
                return openBlock(), createElementBlock("div", {
                  key: index,
                  class: "flex items-baseline gap-2"
                }, [
                  createBaseVNode("span", _hoisted_13, toDisplayString(index + 1), 1),
                  createBaseVNode("span", {
                    class: "truncate",
                    style: normalizeStyle({ color: item.before === item.after ? "var(--color-text-secondary)" : "var(--color-success)" })
                  }, toDisplayString(item.after), 5)
                ]);
              }), 128))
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
