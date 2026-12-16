import { d as defineComponent, c as createElementBlock, b as createBaseVNode, n as normalizeStyle, e as withDirectives, v as vModelText, f as unref, g as createCommentVNode, F as Fragment, r as renderList, q as computed, s as openBlock, t as toDisplayString, m as ref } from "./index-BcNYS4r6.js";
import { u as useToolState } from "./useToolState-D3rYupCJ.js";
const _hoisted_1 = { class: "h-full overflow-y-auto px-6 py-6" };
const _hoisted_2 = { class: "mx-auto max-w-3xl space-y-5" };
const _hoisted_3 = {
  class: "rounded-xl border p-5",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_4 = { class: "flex items-center gap-4" };
const _hoisted_5 = { class: "min-w-0 flex-1 space-y-2" };
const _hoisted_6 = { class: "flex items-center gap-2" };
const _hoisted_7 = ["value"];
const _hoisted_8 = {
  key: 0,
  class: "text-[11px]",
  style: { "color": "var(--color-error)" }
};
const _hoisted_9 = {
  class: "rounded-xl border",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_10 = ["onClick"];
const _hoisted_11 = {
  class: "w-16 text-[11px] uppercase tracking-wider",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_12 = {
  class: "flex-1 font-mono text-sm",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_13 = {
  class: "text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_14 = {
  class: "rounded-xl border p-4",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_15 = { class: "flex overflow-hidden rounded-lg" };
const _hoisted_16 = ["title", "aria-label", "onClick"];
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "index",
  setup(__props) {
    const state = useToolState("color-converter", { hex: "#6366F1" });
    const copiedKey = ref("");
    function normalizeHex(value) {
      const raw = value.trim().replace(/^#/, "");
      if (/^[0-9a-f]{3}$/i.test(raw)) {
        return `#${raw.split("").map((char) => char + char).join("").toUpperCase()}`;
      }
      if (/^[0-9a-f]{6}$/i.test(raw)) return `#${raw.toUpperCase()}`;
      return null;
    }
    const hex = computed(() => normalizeHex(state.value.hex));
    const rgb = computed(() => {
      if (!hex.value) return null;
      return {
        r: Number.parseInt(hex.value.slice(1, 3), 16),
        g: Number.parseInt(hex.value.slice(3, 5), 16),
        b: Number.parseInt(hex.value.slice(5, 7), 16)
      };
    });
    const hsl = computed(() => {
      if (!rgb.value) return null;
      const r = rgb.value.r / 255;
      const g = rgb.value.g / 255;
      const b = rgb.value.b / 255;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const lightness = (max + min) / 2;
      const delta = max - min;
      if (!delta) return { h: 0, s: 0, l: Math.round(lightness * 100) };
      const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
      let hue = 0;
      if (max === r) hue = ((g - b) / delta + (g < b ? 6 : 0)) / 6;
      else if (max === g) hue = ((b - r) / delta + 2) / 6;
      else hue = ((r - g) / delta + 4) / 6;
      return {
        h: Math.round(hue * 360),
        s: Math.round(saturation * 100),
        l: Math.round(lightness * 100)
      };
    });
    const rows = computed(() => {
      if (!rgb.value || !hsl.value || !hex.value) return [];
      return [
        { key: "hex", label: "HEX", value: hex.value },
        { key: "rgb", label: "RGB", value: `rgb(${rgb.value.r}, ${rgb.value.g}, ${rgb.value.b})` },
        { key: "rgba", label: "RGBA", value: `rgba(${rgb.value.r}, ${rgb.value.g}, ${rgb.value.b}, 1)` },
        { key: "hsl", label: "HSL", value: `hsl(${hsl.value.h}, ${hsl.value.s}%, ${hsl.value.l}%)` }
      ];
    });
    const shades = computed(() => {
      if (!rgb.value) return [];
      return [-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6].map((ratio) => {
        const mix = (channel) => Math.round(ratio >= 0 ? channel + (255 - channel) * ratio : channel * (1 + ratio));
        const r = mix(rgb.value.r);
        const g = mix(rgb.value.g);
        const b = mix(rgb.value.b);
        const value = `#${[r, g, b].map((item) => item.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
        return { value, background: `rgb(${r}, ${g}, ${b})` };
      });
    });
    async function copy(key, value) {
      await navigator.clipboard.writeText(value);
      copiedKey.value = key;
      setTimeout(() => copiedKey.value = "", 1200);
    }
    function pick(event) {
      state.value.hex = event.target.value.toUpperCase();
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("section", _hoisted_1, [
        createBaseVNode("div", _hoisted_2, [
          createBaseVNode("div", _hoisted_3, [
            createBaseVNode("div", _hoisted_4, [
              createBaseVNode("div", {
                class: "h-20 w-20 shrink-0 rounded-xl border shadow-inner",
                style: normalizeStyle({ background: hex.value ?? "transparent", borderColor: "var(--color-border-default)" })
              }, null, 4),
              createBaseVNode("div", _hoisted_5, [
                _cache[1] || (_cache[1] = createBaseVNode("label", {
                  class: "block text-[11px] uppercase tracking-wider",
                  style: { "color": "var(--color-text-tertiary)" }
                }, "输入颜色", -1)),
                createBaseVNode("div", _hoisted_6, [
                  withDirectives(createBaseVNode("input", {
                    "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => unref(state).hex = $event),
                    class: "w-40 rounded-md border px-3 py-1.5 font-mono text-sm outline-none focus:border-indigo-500",
                    style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                    spellcheck: "false",
                    "aria-label": "颜色值"
                  }, null, 512), [
                    [vModelText, unref(state).hex]
                  ]),
                  createBaseVNode("input", {
                    type: "color",
                    value: hex.value ?? "#000000",
                    class: "h-9 w-12 cursor-pointer rounded-md border bg-transparent",
                    style: { "border-color": "var(--color-border-default)" },
                    "aria-label": "取色器",
                    onInput: pick
                  }, null, 40, _hoisted_7),
                  !hex.value ? (openBlock(), createElementBlock("span", _hoisted_8, "请输入 3 位或 6 位 HEX")) : createCommentVNode("", true)
                ])
              ])
            ])
          ]),
          createBaseVNode("div", _hoisted_9, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(rows.value, (row) => {
              return openBlock(), createElementBlock("button", {
                key: row.key,
                type: "button",
                class: "flex w-full cursor-pointer items-center justify-between gap-4 border-b px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-white/[0.03]",
                style: { "border-color": "var(--color-border-muted)" },
                onClick: ($event) => copy(row.key, row.value)
              }, [
                createBaseVNode("span", _hoisted_11, toDisplayString(row.label), 1),
                createBaseVNode("span", _hoisted_12, toDisplayString(row.value), 1),
                createBaseVNode("span", _hoisted_13, toDisplayString(copiedKey.value === row.key ? "已复制" : "点击复制"), 1)
              ], 8, _hoisted_10);
            }), 128))
          ]),
          createBaseVNode("div", _hoisted_14, [
            _cache[2] || (_cache[2] = createBaseVNode("p", {
              class: "mb-3 text-[11px] uppercase tracking-wider",
              style: { "color": "var(--color-text-tertiary)" }
            }, "明暗色阶", -1)),
            createBaseVNode("div", _hoisted_15, [
              (openBlock(true), createElementBlock(Fragment, null, renderList(shades.value, (shade) => {
                return openBlock(), createElementBlock("button", {
                  key: shade.value,
                  type: "button",
                  class: "h-14 flex-1 transition-transform hover:scale-y-110",
                  style: normalizeStyle({ background: shade.background }),
                  title: shade.value,
                  "aria-label": shade.value,
                  onClick: ($event) => unref(state).hex = shade.value
                }, null, 12, _hoisted_16);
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
