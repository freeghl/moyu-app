import { d as defineComponent, c as createElementBlock, b as createBaseVNode, F as Fragment, r as renderList, f as unref, n as normalizeStyle, t as toDisplayString, g as createCommentVNode, e as withDirectives, v as vModelText, m as ref, q as computed, s as openBlock } from "./index-BcNYS4r6.js";
import { u as useToolState } from "./useToolState-D3rYupCJ.js";
const _hoisted_1 = { class: "flex h-full min-h-0 flex-col" };
const _hoisted_2 = {
  class: "flex flex-wrap items-center gap-2 border-b px-4 py-2 text-xs",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_3 = {
  class: "flex items-center gap-1 rounded-lg p-0.5",
  style: { "background": "var(--color-bg-muted)" }
};
const _hoisted_4 = ["onClick"];
const _hoisted_5 = {
  class: "flex items-center gap-1 rounded-lg p-0.5",
  style: { "background": "var(--color-bg-muted)" }
};
const _hoisted_6 = { class: "ml-auto flex items-center gap-2" };
const _hoisted_7 = {
  key: 0,
  role: "alert",
  class: "border-b px-4 py-2 text-[11px]",
  style: { "border-color": "var(--color-border-muted)", "color": "var(--color-error)" }
};
const _hoisted_8 = { class: "grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2" };
const _hoisted_9 = {
  class: "flex min-h-0 flex-col border-b lg:border-b-0 lg:border-r",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_10 = {
  class: "px-4 pt-3 text-[11px] uppercase tracking-wider",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_11 = {
  class: "flex min-h-0 flex-col",
  style: { "background": "var(--color-bg-elevated)" }
};
const _hoisted_12 = {
  class: "px-4 pt-3 text-[11px] uppercase tracking-wider",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_13 = ["value"];
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "index",
  setup(__props) {
    const METHODS = [
      { id: "base64", label: "Base64" },
      { id: "url", label: "URL 编码" },
      { id: "hex", label: "十六进制" }
    ];
    const state = useToolState("encoding-converter", {
      input: "摸鱼编码测试",
      method: "base64",
      decode: false
    });
    const copied = ref(false);
    function bytesToBase64(bytes) {
      let binary = "";
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return btoa(binary);
    }
    function base64ToBytes(value) {
      const binary = atob(value);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
      return bytes;
    }
    function bytesToHex(bytes) {
      return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    }
    function hexToBytes(value) {
      if (!/^[0-9a-f]*$/i.test(value) || value.length % 2 !== 0) throw new Error("invalid hex");
      const bytes = new Uint8Array(value.length / 2);
      for (let index = 0; index < bytes.length; index++) {
        bytes[index] = Number.parseInt(value.slice(index * 2, index * 2 + 2), 16);
      }
      return bytes;
    }
    const result = computed(() => {
      const input = state.value.input;
      if (!input) return { value: "", error: "" };
      try {
        if (state.value.method === "base64") {
          return {
            value: state.value.decode ? new TextDecoder().decode(base64ToBytes(input.trim())) : bytesToBase64(new TextEncoder().encode(input)),
            error: ""
          };
        }
        if (state.value.method === "url") {
          return {
            value: state.value.decode ? decodeURIComponent(input) : encodeURIComponent(input),
            error: ""
          };
        }
        return {
          value: state.value.decode ? new TextDecoder().decode(hexToBytes(input.replace(/\s+/g, ""))) : bytesToHex(new TextEncoder().encode(input)),
          error: ""
        };
      } catch {
        const label = METHODS.find((method) => method.id === state.value.method)?.label ?? "";
        return { value: "", error: `无法${state.value.decode ? "解码" : "编码"}：输入不是合法的 ${label} 内容` };
      }
    });
    async function copy() {
      if (!result.value.value) return;
      await navigator.clipboard.writeText(result.value.value);
      copied.value = true;
      setTimeout(() => copied.value = false, 1200);
    }
    function swap() {
      if (!result.value.value) return;
      state.value.input = result.value.value;
      state.value.decode = !state.value.decode;
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("section", _hoisted_1, [
        createBaseVNode("header", _hoisted_2, [
          createBaseVNode("div", _hoisted_3, [
            (openBlock(), createElementBlock(Fragment, null, renderList(METHODS, (method) => {
              return createBaseVNode("button", {
                key: method.id,
                type: "button",
                class: "rounded-md px-2.5 py-1 transition-colors",
                style: normalizeStyle({
                  background: unref(state).method === method.id ? "var(--color-bg-surface)" : "transparent",
                  color: unref(state).method === method.id ? "var(--color-text-primary)" : "var(--color-text-tertiary)"
                }),
                onClick: ($event) => unref(state).method = method.id
              }, toDisplayString(method.label), 13, _hoisted_4);
            }), 64))
          ]),
          createBaseVNode("div", _hoisted_5, [
            createBaseVNode("button", {
              type: "button",
              class: "rounded-md px-2.5 py-1",
              style: normalizeStyle({
                background: !unref(state).decode ? "var(--color-bg-surface)" : "transparent",
                color: !unref(state).decode ? "var(--color-text-primary)" : "var(--color-text-tertiary)"
              }),
              onClick: _cache[0] || (_cache[0] = ($event) => unref(state).decode = false)
            }, "编码", 4),
            createBaseVNode("button", {
              type: "button",
              class: "rounded-md px-2.5 py-1",
              style: normalizeStyle({
                background: unref(state).decode ? "var(--color-bg-surface)" : "transparent",
                color: unref(state).decode ? "var(--color-text-primary)" : "var(--color-text-tertiary)"
              }),
              onClick: _cache[1] || (_cache[1] = ($event) => unref(state).decode = true)
            }, "解码", 4)
          ]),
          createBaseVNode("div", _hoisted_6, [
            createBaseVNode("button", {
              type: "button",
              class: "rounded-md border px-2.5 py-1 hover:bg-white/[0.04]",
              style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)" },
              onClick: swap
            }, " 交换 "),
            createBaseVNode("button", {
              type: "button",
              class: "rounded-md px-2.5 py-1 font-medium text-white hover:opacity-90",
              style: { "background": "var(--color-accent)" },
              onClick: copy
            }, toDisplayString(copied.value ? "已复制" : "复制结果"), 1)
          ])
        ]),
        result.value.error ? (openBlock(), createElementBlock("p", _hoisted_7, toDisplayString(result.value.error), 1)) : createCommentVNode("", true),
        createBaseVNode("div", _hoisted_8, [
          createBaseVNode("div", _hoisted_9, [
            createBaseVNode("span", _hoisted_10, toDisplayString(unref(state).decode ? "待解码内容" : "原文"), 1),
            withDirectives(createBaseVNode("textarea", {
              "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => unref(state).input = $event),
              class: "min-h-[200px] flex-1 resize-none bg-transparent p-4 font-mono text-sm outline-none",
              style: { "color": "var(--color-text-primary)" },
              spellcheck: "false",
              "aria-label": "输入"
            }, null, 512), [
              [vModelText, unref(state).input]
            ])
          ]),
          createBaseVNode("div", _hoisted_11, [
            createBaseVNode("span", _hoisted_12, toDisplayString(unref(state).decode ? "解码结果" : "编码结果"), 1),
            createBaseVNode("textarea", {
              value: result.value.value,
              readonly: "",
              class: "min-h-[200px] flex-1 resize-none bg-transparent p-4 font-mono text-sm outline-none",
              style: { "color": "var(--color-text-secondary)" },
              spellcheck: "false",
              "aria-label": "输出",
              "aria-live": "polite"
            }, null, 8, _hoisted_13)
          ])
        ])
      ]);
    };
  }
});
export {
  _sfc_main as default
};
