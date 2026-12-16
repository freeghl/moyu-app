import { d as defineComponent, c as createElementBlock, b as createBaseVNode, t as toDisplayString, e as withDirectives, v as vModelText, m as ref, s as openBlock } from "./index-Zv3xOMHp.js";
const _hoisted_1 = { class: "h-full flex flex-col p-6 gap-6 overflow-auto" };
const _hoisted_2 = {
  class: "glass-panel rounded-xl border p-5 max-w-xl space-y-4",
  style: { "background": "var(--panel-bg)", "border-color": "var(--panel-border)" }
};
const _hoisted_3 = { class: "flex items-center gap-3" };
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "index",
  setup(__props) {
    const count = ref(0);
    const textInput = ref("");
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1, [
        _cache[6] || (_cache[6] = createBaseVNode("div", {
          class: "flex items-center justify-between pb-4 border-b",
          style: { "border-color": "var(--color-border-muted)" }
        }, [
          createBaseVNode("div", null, [
            createBaseVNode("h2", {
              class: "text-lg font-semibold",
              style: { "color": "var(--color-text-primary)" }
            }, "示例工具模板"),
            createBaseVNode("p", {
              class: "text-xs mt-1",
              style: { "color": "var(--color-text-tertiary)" }
            }, " 独立工具组件运行在独立作用域内，切换标签页时操作状态将被自动保留。 ")
          ]),
          createBaseVNode("span", {
            class: "text-xs px-2.5 py-1 rounded-full font-medium",
            style: { "background": "var(--color-accent-muted)", "color": "var(--color-accent-hover)" }
          }, " 开发工具 ")
        ], -1)),
        createBaseVNode("div", _hoisted_2, [
          _cache[4] || (_cache[4] = createBaseVNode("h3", {
            class: "text-sm font-medium",
            style: { "color": "var(--color-text-primary)" }
          }, "状态保持验证", -1)),
          _cache[5] || (_cache[5] = createBaseVNode("p", {
            class: "text-xs",
            style: { "color": "var(--color-text-tertiary)" }
          }, " 在下方输入内容或增加计数，切换到其他页面或标签后再切换回来，状态不会丢失。 ", -1)),
          createBaseVNode("div", _hoisted_3, [
            createBaseVNode("button", {
              class: "px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors",
              style: { "background": "var(--color-accent)", "color": "white" },
              onClick: _cache[0] || (_cache[0] = ($event) => count.value++)
            }, " 点击计数: " + toDisplayString(count.value), 1),
            createBaseVNode("button", {
              class: "px-3 py-1.5 rounded-lg text-xs transition-colors hover:bg-white/5 border",
              style: { "background": "var(--control-bg)", "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)" },
              onClick: _cache[1] || (_cache[1] = ($event) => count.value = 0)
            }, " 重置 ")
          ]),
          createBaseVNode("div", null, [
            _cache[3] || (_cache[3] = createBaseVNode("label", {
              class: "text-xs font-medium block mb-1.5",
              style: { "color": "var(--color-text-secondary)" }
            }, "文本输入持久化测试：", -1)),
            withDirectives(createBaseVNode("input", {
              "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => textInput.value = $event),
              class: "w-full px-3 py-2 rounded-lg text-xs outline-none border transition-colors focus:border-indigo-500",
              style: { "background": "var(--control-bg)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
              placeholder: "在此输入任意内容测试状态保持..."
            }, null, 512), [
              [vModelText, textInput.value]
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
