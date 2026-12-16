import { d as defineComponent, s as openBlock, c as createElementBlock, b as createBaseVNode, t as toDisplayString, f as unref, Y as formatDuration, i as createTextVNode, n as normalizeStyle, q as computed, g as createCommentVNode, F as Fragment, r as renderList, Z as CATEGORY_LIST, $ as formatClock, L as normalizeClass, e as withDirectives, k as vModelCheckbox, m as ref, a0 as CATEGORY_META, w as watch, o as onMounted, a as useAi, h as vModelSelect, v as vModelText, a1 as formatLocalDate, y as onBeforeUnmount, a2 as TRACKER_STATE_LABEL, Q as vShow, a3 as createVNode } from "./index-Zv3xOMHp.js";
const _hoisted_1$5 = { class: "grid grid-cols-2 gap-3 lg:grid-cols-4" };
const _hoisted_2$5 = {
  class: "rounded-xl border p-3.5",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_3$5 = {
  class: "flex items-center justify-between text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_4$5 = { class: "font-mono" };
const _hoisted_5$5 = {
  class: "mt-1.5 text-xl font-semibold tracking-tight",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_6$5 = {
  class: "rounded-xl border p-3.5",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_7$5 = { class: "mt-1.5 flex items-baseline gap-2" };
const _hoisted_8$5 = { class: "text-xl font-semibold tracking-tight text-indigo-400" };
const _hoisted_9$5 = {
  class: "text-xs",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_10$5 = {
  class: "mt-1 text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_11$5 = {
  class: "rounded-xl border p-3.5",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_12$5 = { class: "mt-1.5 text-xl font-semibold tracking-tight text-amber-400" };
const _hoisted_13$5 = {
  class: "rounded-xl border p-3.5",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_14$5 = {
  class: "flex items-center justify-between text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_15$5 = { class: "mt-1.5 flex items-baseline gap-2" };
const _hoisted_16$5 = { class: "text-xl font-semibold tracking-tight text-emerald-400" };
const _hoisted_17$5 = {
  class: "text-xs",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_18$5 = {
  class: "mt-1 text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _sfc_main$5 = /* @__PURE__ */ defineComponent({
  __name: "SummaryCards",
  props: {
    summary: {}
  },
  setup(__props) {
    const props = __props;
    const workPct = computed(() => {
      const total = props.summary?.totalActiveSec ?? 0;
      if (total <= 0) return 0;
      return Math.round((props.summary?.totalWorkSec ?? 0) / total * 100);
    });
    const moyuPct = computed(() => {
      const total = props.summary?.totalActiveSec ?? 0;
      if (total <= 0) return 0;
      return Math.round((props.summary?.leisureSec ?? 0) / total * 100);
    });
    const moyuTag = computed(() => {
      const total = props.summary?.totalActiveSec ?? 0;
      if (total <= 0) return { text: "等待统计", color: "#a1a1aa", bg: "rgba(113, 113, 122, 0.16)" };
      const pct = moyuPct.value;
      if (pct <= 10) return { text: "全神贯注", color: "#818cf8", bg: "rgba(99, 102, 241, 0.16)" };
      if (pct <= 25) return { text: "劳逸结合", color: "#34d399", bg: "rgba(16, 185, 129, 0.16)" };
      if (pct <= 45) return { text: "适度摸鱼", color: "#fbbf24", bg: "rgba(245, 158, 11, 0.16)" };
      return { text: "摸鱼大师", color: "#f472b6", bg: "rgba(236, 72, 153, 0.16)" };
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$5, [
        createBaseVNode("div", _hoisted_2$5, [
          createBaseVNode("div", _hoisted_3$5, [
            _cache[0] || (_cache[0] = createBaseVNode("span", null, "有效工作时长", -1)),
            createBaseVNode("span", _hoisted_4$5, "占比 " + toDisplayString(workPct.value) + "%", 1)
          ]),
          createBaseVNode("div", _hoisted_5$5, toDisplayString(unref(formatDuration)(__props.summary?.totalWorkSec ?? 0)), 1),
          _cache[1] || (_cache[1] = createBaseVNode("div", {
            class: "mt-1 text-[11px]",
            style: { "color": "var(--color-text-tertiary)" }
          }, " 编码 + 调研 + 沟通 ", -1))
        ]),
        createBaseVNode("div", _hoisted_6$5, [
          _cache[2] || (_cache[2] = createBaseVNode("div", {
            class: "text-[11px]",
            style: { "color": "var(--color-text-tertiary)" }
          }, "净专注 / 最长连续", -1)),
          createBaseVNode("div", _hoisted_7$5, [
            createBaseVNode("span", _hoisted_8$5, toDisplayString(unref(formatDuration)(__props.summary?.focusSec ?? 0)), 1),
            createBaseVNode("span", _hoisted_9$5, " / " + toDisplayString(unref(formatDuration)(__props.summary?.longestFocusSec ?? 0)), 1)
          ]),
          createBaseVNode("div", _hoisted_10$5, " 专注会话 " + toDisplayString(__props.summary?.focusSessions.length ?? 0) + " 段 ", 1)
        ]),
        createBaseVNode("div", _hoisted_11$5, [
          _cache[4] || (_cache[4] = createBaseVNode("div", {
            class: "text-[11px]",
            style: { "color": "var(--color-text-tertiary)" }
          }, "应用切换次数", -1)),
          createBaseVNode("div", _hoisted_12$5, [
            createTextVNode(toDisplayString(__props.summary?.switchCount ?? 0) + " ", 1),
            _cache[3] || (_cache[3] = createBaseVNode("span", {
              class: "text-xs font-normal",
              style: { "color": "var(--color-text-tertiary)" }
            }, "次", -1))
          ]),
          _cache[5] || (_cache[5] = createBaseVNode("div", {
            class: "mt-1 text-[11px]",
            style: { "color": "var(--color-text-tertiary)" }
          }, " 越低代表上下文越连贯 ", -1))
        ]),
        createBaseVNode("div", _hoisted_13$5, [
          createBaseVNode("div", _hoisted_14$5, [
            _cache[6] || (_cache[6] = createBaseVNode("span", null, "摸鱼休闲 / 离开闲置", -1)),
            createBaseVNode("span", {
              class: "rounded-full px-1.5 py-0.5 text-[10px] font-medium",
              style: normalizeStyle({ background: moyuTag.value.bg, color: moyuTag.value.color })
            }, toDisplayString(moyuTag.value.text), 5)
          ]),
          createBaseVNode("div", _hoisted_15$5, [
            createBaseVNode("span", _hoisted_16$5, toDisplayString(unref(formatDuration)(__props.summary?.leisureSec ?? 0)), 1),
            createBaseVNode("span", _hoisted_17$5, " / " + toDisplayString(unref(formatDuration)(__props.summary?.idleSec ?? 0)), 1)
          ]),
          createBaseVNode("div", _hoisted_18$5, " 摸鱼率 " + toDisplayString(moyuPct.value) + "% · 劳逸结合 ", 1)
        ])
      ]);
    };
  }
});
const _hoisted_1$4 = {
  class: "rounded-xl border p-4 space-y-3",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_2$4 = { class: "flex flex-wrap items-center justify-between gap-2" };
const _hoisted_3$4 = {
  class: "text-xs font-semibold",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_4$4 = {
  key: 0,
  class: "ml-1.5 font-normal text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_5$4 = {
  class: "flex flex-wrap items-center gap-3 text-[11px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_6$4 = {
  key: 0,
  class: "flex h-12 items-center justify-center rounded-lg border border-dashed text-xs",
  style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-tertiary)" }
};
const _hoisted_7$4 = {
  class: "relative h-9 w-full overflow-hidden rounded-lg border",
  style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_8$4 = ["title", "onMouseenter", "onClick"];
const _hoisted_9$4 = {
  class: "flex items-center justify-between text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_10$4 = {
  key: 0,
  class: "font-medium",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_11$4 = {
  key: 2,
  class: "rounded-lg border p-3 space-y-2.5",
  style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)" }
};
const _hoisted_12$4 = { class: "flex items-center justify-between text-xs" };
const _hoisted_13$4 = { style: { "color": "var(--color-text-primary)" } };
const _hoisted_14$4 = {
  key: 0,
  class: "flex flex-wrap items-center gap-4 text-[11px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_15$4 = { class: "flex items-center gap-1.5 cursor-pointer" };
const _hoisted_16$4 = { class: "flex items-center gap-1.5 cursor-pointer" };
const _hoisted_17$4 = { class: "flex flex-wrap gap-2" };
const _hoisted_18$4 = ["onClick"];
const _sfc_main$4 = /* @__PURE__ */ defineComponent({
  __name: "TimelineBar",
  props: {
    segments: {},
    date: {}
  },
  emits: ["reclassify"],
  setup(__props, { emit: __emit }) {
    const props = __props;
    const emit = __emit;
    const hovered = ref(null);
    const selected = ref(null);
    const applyToApp = ref(false);
    const createRule = ref(false);
    const visibleSegments = computed(
      () => props.segments.filter((s) => s.durationSec >= 3 && (s.state === "active" || s.state === "idle"))
    );
    const rangeBounds = computed(() => {
      if (!visibleSegments.value.length) {
        return { start: 0, end: 1 };
      }
      const start = visibleSegments.value[0].startAt;
      const end = Math.max(
        start + 6e4,
        visibleSegments.value[visibleSegments.value.length - 1].endAt
      );
      return { start, end };
    });
    function segmentStyle(seg) {
      const total = Math.max(1, rangeBounds.value.end - rangeBounds.value.start);
      const left = (seg.startAt - rangeBounds.value.start) / total * 100;
      const width = Math.max(0.4, (seg.endAt - seg.startAt) / total * 100);
      const color = seg.state === "idle" ? "#3f3f46" : CATEGORY_META[seg.category ?? "other"].color;
      return {
        left: `${left}%`,
        width: `${width}%`,
        background: color
      };
    }
    function segmentLabel(seg) {
      if (seg.state === "idle") return "离开 / 闲置";
      const cat = CATEGORY_META[seg.category ?? "other"].label;
      const app = seg.category === "private" ? "隐私应用" : seg.appName || "未知应用";
      return `${app} · ${cat}`;
    }
    function selectSegment(seg) {
      if (seg.state !== "active") return;
      selected.value = seg;
      applyToApp.value = false;
      createRule.value = false;
    }
    function applyCategory(category) {
      if (!selected.value) return;
      emit("reclassify", {
        segmentId: selected.value.id,
        appName: selected.value.appName,
        category,
        applyToApp: applyToApp.value,
        createRule: createRule.value
      });
      selected.value = null;
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$4, [
        createBaseVNode("div", _hoisted_2$4, [
          createBaseVNode("div", null, [
            createBaseVNode("h3", _hoisted_3$4, [
              _cache[4] || (_cache[4] = createTextVNode(" 全天活动时间轴 ", -1)),
              visibleSegments.value.length ? (openBlock(), createElementBlock("span", _hoisted_4$4, " (" + toDisplayString(visibleSegments.value.length) + " 段) ", 1)) : createCommentVNode("", true)
            ]),
            _cache[5] || (_cache[5] = createBaseVNode("p", {
              class: "text-[11px]",
              style: { "color": "var(--color-text-tertiary)" }
            }, " 点击任意色块可手动修正分类或设为隐私黑名单 ", -1))
          ]),
          createBaseVNode("div", _hoisted_5$4, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(unref(CATEGORY_LIST), (cat) => {
              return openBlock(), createElementBlock("span", {
                key: cat.id,
                class: "flex items-center gap-1"
              }, [
                createBaseVNode("span", {
                  class: "inline-block h-2 w-2 rounded-full",
                  style: normalizeStyle({ background: cat.color })
                }, null, 4),
                createTextVNode(" " + toDisplayString(cat.label), 1)
              ]);
            }), 128)),
            _cache[6] || (_cache[6] = createBaseVNode("span", { class: "flex items-center gap-1" }, [
              createBaseVNode("span", { class: "inline-block h-2 w-2 rounded-full bg-zinc-700" }),
              createTextVNode(" 闲置 ")
            ], -1))
          ])
        ]),
        visibleSegments.value.length === 0 ? (openBlock(), createElementBlock("div", _hoisted_6$4, toDisplayString(__props.date) + " 暂无活动记录 ", 1)) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
          createBaseVNode("div", _hoisted_7$4, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(visibleSegments.value, (seg) => {
              return openBlock(), createElementBlock("button", {
                key: seg.id,
                type: "button",
                class: normalizeClass(["absolute top-0 bottom-0 transition-opacity hover:opacity-80 focus:outline-none", selected.value?.id === seg.id ? "ring-2 ring-white/90 z-10" : ""]),
                style: normalizeStyle(segmentStyle(seg)),
                title: `${unref(formatClock)(seg.startAt)}-${unref(formatClock)(seg.endAt)} ${segmentLabel(seg)} (${unref(formatDuration)(seg.durationSec)})`,
                onMouseenter: ($event) => hovered.value = seg,
                onMouseleave: _cache[0] || (_cache[0] = ($event) => hovered.value = null),
                onClick: ($event) => selectSegment(seg)
              }, null, 46, _hoisted_8$4);
            }), 128))
          ]),
          createBaseVNode("div", _hoisted_9$4, [
            createBaseVNode("span", null, toDisplayString(unref(formatClock)(rangeBounds.value.start)), 1),
            hovered.value ? (openBlock(), createElementBlock("span", _hoisted_10$4, toDisplayString(unref(formatClock)(hovered.value.startAt)) + " - " + toDisplayString(unref(formatClock)(hovered.value.endAt)) + " · " + toDisplayString(segmentLabel(hovered.value)) + " · " + toDisplayString(unref(formatDuration)(hovered.value.durationSec)), 1)) : createCommentVNode("", true),
            createBaseVNode("span", null, toDisplayString(unref(formatClock)(rangeBounds.value.end)), 1)
          ])
        ], 64)),
        selected.value ? (openBlock(), createElementBlock("div", _hoisted_11$4, [
          createBaseVNode("div", _hoisted_12$4, [
            createBaseVNode("span", _hoisted_13$4, [
              _cache[7] || (_cache[7] = createTextVNode(" 修正片段：", -1)),
              createBaseVNode("strong", null, toDisplayString(selected.value.appName || "隐私应用"), 1),
              createTextVNode(" (" + toDisplayString(unref(formatClock)(selected.value.startAt)) + " - " + toDisplayString(unref(formatClock)(selected.value.endAt)) + ") ", 1)
            ]),
            createBaseVNode("button", {
              type: "button",
              class: "text-[11px] hover:underline",
              style: { "color": "var(--color-text-tertiary)" },
              onClick: _cache[1] || (_cache[1] = ($event) => selected.value = null)
            }, " 取消 ")
          ]),
          selected.value.appName ? (openBlock(), createElementBlock("div", _hoisted_14$4, [
            createBaseVNode("label", _hoisted_15$4, [
              withDirectives(createBaseVNode("input", {
                "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => applyToApp.value = $event),
                type: "checkbox",
                class: "accent-indigo-500"
              }, null, 512), [
                [vModelCheckbox, applyToApp.value]
              ]),
              createTextVNode(" 同时修正今日所有「" + toDisplayString(selected.value.appName) + "」记录 ", 1)
            ]),
            createBaseVNode("label", _hoisted_16$4, [
              withDirectives(createBaseVNode("input", {
                "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => createRule.value = $event),
                type: "checkbox",
                class: "accent-indigo-500"
              }, null, 512), [
                [vModelCheckbox, createRule.value]
              ]),
              _cache[8] || (_cache[8] = createTextVNode(" 保存为永久自动分类规则 ", -1))
            ])
          ])) : createCommentVNode("", true),
          createBaseVNode("div", _hoisted_17$4, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(unref(CATEGORY_LIST), (cat) => {
              return openBlock(), createElementBlock("button", {
                key: cat.id,
                type: "button",
                class: "rounded-md px-2.5 py-1 text-xs font-medium transition hover:opacity-85",
                style: normalizeStyle({ background: cat.badgeBg, color: cat.color }),
                onClick: ($event) => applyCategory(cat.id)
              }, toDisplayString(cat.label), 13, _hoisted_18$4);
            }), 128))
          ])
        ])) : createCommentVNode("", true)
      ]);
    };
  }
});
const _hoisted_1$3 = { class: "space-y-4" };
const _hoisted_2$3 = { class: "flex flex-wrap items-center justify-between gap-3" };
const _hoisted_3$3 = {
  class: "text-xs",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_4$3 = {
  class: "flex items-center gap-1.5 rounded-lg border p-1",
  style: { "border-color": "var(--color-border-muted)", "background": "var(--color-bg-elevated)" }
};
const _hoisted_5$3 = {
  class: "rounded-xl border p-4",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_6$3 = {
  key: 0,
  class: "py-12 text-center text-xs",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_7$3 = {
  key: 1,
  class: "space-y-3"
};
const _hoisted_8$3 = {
  class: "flex flex-wrap items-center justify-between gap-2 text-[11px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_9$3 = { class: "flex flex-wrap items-center gap-3" };
const _hoisted_10$3 = { class: "flex items-center gap-1" };
const _hoisted_11$3 = { class: "flex items-center gap-1" };
const _hoisted_12$3 = { class: "flex items-center gap-1" };
const _hoisted_13$3 = { class: "flex items-center gap-1" };
const _hoisted_14$3 = { class: "flex h-44 items-end gap-1.5 pt-2" };
const _hoisted_15$3 = ["title", "onClick"];
const _hoisted_16$3 = { class: "flex w-full max-w-[28px] flex-1 flex-col justify-end overflow-hidden rounded-t-md bg-zinc-800/40 transition-opacity group-hover:opacity-85" };
const _hoisted_17$3 = {
  class: "text-[10px] tabular-nums h-3.5",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_18$3 = {
  class: "overflow-hidden rounded-xl border",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_19$3 = { class: "w-full text-left text-xs" };
const _hoisted_20$3 = {
  class: "divide-y",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_21$3 = ["onClick"];
const _hoisted_22$3 = {
  class: "px-3.5 py-2 font-mono",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_23$3 = {
  class: "px-3.5 py-2",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_24$3 = { class: "px-3.5 py-2 text-indigo-400" };
const _hoisted_25$3 = {
  class: "px-3.5 py-2",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_26$3 = { class: "px-3.5 py-2 text-emerald-400" };
const _hoisted_27$3 = {
  class: "px-3.5 py-2 font-mono",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_28$3 = {
  class: "px-3.5 py-2",
  style: { "color": "var(--color-text-secondary)" }
};
const _sfc_main$3 = /* @__PURE__ */ defineComponent({
  __name: "TrendPanel",
  props: {
    active: { type: Boolean }
  },
  emits: ["selectDate"],
  setup(__props, { emit: __emit }) {
    const props = __props;
    const emit = __emit;
    const days = ref(7);
    const loading = ref(false);
    const points = ref([]);
    const maxWorkSec = computed(
      () => Math.max(3600, ...points.value.map((p) => p.totalWorkSec + p.leisureSec))
    );
    const totals = computed(() => {
      const work = points.value.reduce((s, p) => s + p.totalWorkSec, 0);
      const focus = points.value.reduce((s, p) => s + p.focusSec, 0);
      const leisure = points.value.reduce((s, p) => s + p.leisureSec, 0);
      const activeDays = points.value.filter((p) => p.totalWorkSec > 0 || p.leisureSec > 0).length;
      const avgWork = activeDays > 0 ? Math.round(work / activeDays) : 0;
      const avgLeisure = activeDays > 0 ? Math.round(leisure / activeDays) : 0;
      const moyuPct = work + leisure > 0 ? Math.round(leisure / (work + leisure) * 100) : 0;
      return { work, focus, leisure, activeDays, avgWork, avgLeisure, moyuPct };
    });
    function moyuRate(p) {
      const total = p.totalWorkSec + p.leisureSec;
      return total > 0 ? Math.round(p.leisureSec / total * 100) : 0;
    }
    async function loadTrends() {
      if (!window.api?.timeCoach) return;
      loading.value = true;
      try {
        points.value = await window.api.timeCoach.getTrends(days.value);
      } finally {
        loading.value = false;
      }
    }
    function barHeight(sec) {
      const pct = Math.min(100, sec / maxWorkSec.value * 100);
      return `${pct.toFixed(1)}%`;
    }
    watch(days, () => {
      void loadTrends();
    });
    watch(
      () => props.active,
      (isActive) => {
        if (isActive) void loadTrends();
      }
    );
    onMounted(() => {
      void loadTrends();
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$3, [
        createBaseVNode("div", _hoisted_2$3, [
          createBaseVNode("div", null, [
            _cache[2] || (_cache[2] = createBaseVNode("h3", {
              class: "text-sm font-semibold",
              style: { "color": "var(--color-text-primary)" }
            }, "历史工作与摸鱼趋势", -1)),
            createBaseVNode("p", _hoisted_3$3, " 近 " + toDisplayString(days.value) + " 天累计工作 " + toDisplayString(unref(formatDuration)(totals.value.work)) + "（日均 " + toDisplayString(unref(formatDuration)(totals.value.avgWork)) + "），摸鱼 " + toDisplayString(unref(formatDuration)(totals.value.leisure)) + "（占比 " + toDisplayString(totals.value.moyuPct) + "%），活跃 " + toDisplayString(totals.value.activeDays) + " 天 ", 1)
          ]),
          createBaseVNode("div", _hoisted_4$3, [
            createBaseVNode("button", {
              type: "button",
              class: "rounded-md px-2.5 py-1 text-xs transition",
              style: normalizeStyle(days.value === 7 ? "background: var(--color-accent); color: #fff" : "color: var(--color-text-secondary)"),
              onClick: _cache[0] || (_cache[0] = ($event) => days.value = 7)
            }, " 近 7 天 ", 4),
            createBaseVNode("button", {
              type: "button",
              class: "rounded-md px-2.5 py-1 text-xs transition",
              style: normalizeStyle(days.value === 30 ? "background: var(--color-accent); color: #fff" : "color: var(--color-text-secondary)"),
              onClick: _cache[1] || (_cache[1] = ($event) => days.value = 30)
            }, " 近 30 天 ", 4)
          ])
        ]),
        createBaseVNode("div", _hoisted_5$3, [
          loading.value ? (openBlock(), createElementBlock("div", _hoisted_6$3, " 正在加载趋势数据... ")) : (openBlock(), createElementBlock("div", _hoisted_7$3, [
            createBaseVNode("div", _hoisted_8$3, [
              createBaseVNode("div", _hoisted_9$3, [
                createBaseVNode("span", _hoisted_10$3, [
                  createBaseVNode("span", {
                    class: "inline-block h-2 w-2 rounded-full",
                    style: normalizeStyle({ background: unref(CATEGORY_META).deep_work.color })
                  }, null, 4),
                  _cache[3] || (_cache[3] = createTextVNode(" 深度工作 ", -1))
                ]),
                createBaseVNode("span", _hoisted_11$3, [
                  createBaseVNode("span", {
                    class: "inline-block h-2 w-2 rounded-full",
                    style: normalizeStyle({ background: unref(CATEGORY_META).research.color })
                  }, null, 4),
                  _cache[4] || (_cache[4] = createTextVNode(" 调研文档 ", -1))
                ]),
                createBaseVNode("span", _hoisted_12$3, [
                  createBaseVNode("span", {
                    class: "inline-block h-2 w-2 rounded-full",
                    style: normalizeStyle({ background: unref(CATEGORY_META).communication.color })
                  }, null, 4),
                  _cache[5] || (_cache[5] = createTextVNode(" 沟通协作 ", -1))
                ]),
                createBaseVNode("span", _hoisted_13$3, [
                  createBaseVNode("span", {
                    class: "inline-block h-2 w-2 rounded-full",
                    style: normalizeStyle({ background: unref(CATEGORY_META).leisure.color })
                  }, null, 4),
                  _cache[6] || (_cache[6] = createTextVNode(" 摸鱼休息 ", -1))
                ])
              ]),
              _cache[7] || (_cache[7] = createBaseVNode("span", { style: { "color": "var(--color-text-tertiary)" } }, "点击柱状图或表格行可查看当日详情", -1))
            ]),
            createBaseVNode("div", _hoisted_14$3, [
              (openBlock(true), createElementBlock(Fragment, null, renderList(points.value, (p, idx) => {
                return openBlock(), createElementBlock("div", {
                  key: p.date,
                  class: "group flex flex-1 flex-col items-center gap-1.5 h-full justify-end cursor-pointer",
                  title: `${p.date}
深度工作: ${unref(formatDuration)(p.categoryTotals.deep_work)}
调研文档: ${unref(formatDuration)(p.categoryTotals.research)}
沟通协作: ${unref(formatDuration)(p.categoryTotals.communication)}
摸鱼休息: ${unref(formatDuration)(p.leisureSec)} (${moyuRate(p)}%)`,
                  onClick: ($event) => emit("selectDate", p.date)
                }, [
                  createBaseVNode("div", _hoisted_16$3, [
                    createBaseVNode("div", {
                      class: "w-full transition-all",
                      style: normalizeStyle({ height: barHeight(p.leisureSec), background: unref(CATEGORY_META).leisure.color })
                    }, null, 4),
                    createBaseVNode("div", {
                      class: "w-full transition-all",
                      style: normalizeStyle({ height: barHeight(p.categoryTotals.communication), background: unref(CATEGORY_META).communication.color })
                    }, null, 4),
                    createBaseVNode("div", {
                      class: "w-full transition-all",
                      style: normalizeStyle({ height: barHeight(p.categoryTotals.research), background: unref(CATEGORY_META).research.color })
                    }, null, 4),
                    createBaseVNode("div", {
                      class: "w-full transition-all",
                      style: normalizeStyle({ height: barHeight(p.categoryTotals.deep_work), background: unref(CATEGORY_META).deep_work.color })
                    }, null, 4)
                  ]),
                  createBaseVNode("span", _hoisted_17$3, toDisplayString(days.value === 7 || idx === 0 || idx === points.value.length - 1 || idx % 5 === 0 ? p.date.slice(5) : ""), 1)
                ], 8, _hoisted_15$3);
              }), 128))
            ])
          ]))
        ]),
        createBaseVNode("div", _hoisted_18$3, [
          createBaseVNode("table", _hoisted_19$3, [
            _cache[8] || (_cache[8] = createBaseVNode("thead", {
              class: "border-b text-[11px]",
              style: { "border-color": "var(--color-border-muted)", "color": "var(--color-text-tertiary)" }
            }, [
              createBaseVNode("tr", null, [
                createBaseVNode("th", { class: "px-3.5 py-2.5 font-medium" }, "日期"),
                createBaseVNode("th", { class: "px-3.5 py-2.5 font-medium" }, "有效工作"),
                createBaseVNode("th", { class: "px-3.5 py-2.5 font-medium" }, "净专注"),
                createBaseVNode("th", { class: "px-3.5 py-2.5 font-medium" }, "最长连续"),
                createBaseVNode("th", { class: "px-3.5 py-2.5 font-medium" }, "摸鱼休闲"),
                createBaseVNode("th", { class: "px-3.5 py-2.5 font-medium" }, "摸鱼率"),
                createBaseVNode("th", { class: "px-3.5 py-2.5 font-medium" }, "切换次数")
              ])
            ], -1)),
            createBaseVNode("tbody", _hoisted_20$3, [
              (openBlock(true), createElementBlock(Fragment, null, renderList([...points.value].reverse(), (p) => {
                return openBlock(), createElementBlock("tr", {
                  key: p.date,
                  class: "cursor-pointer transition hover:bg-white/5",
                  onClick: ($event) => emit("selectDate", p.date)
                }, [
                  createBaseVNode("td", _hoisted_22$3, toDisplayString(p.date), 1),
                  createBaseVNode("td", _hoisted_23$3, toDisplayString(unref(formatDuration)(p.totalWorkSec)), 1),
                  createBaseVNode("td", _hoisted_24$3, toDisplayString(unref(formatDuration)(p.focusSec)), 1),
                  createBaseVNode("td", _hoisted_25$3, toDisplayString(unref(formatDuration)(p.longestFocusSec)), 1),
                  createBaseVNode("td", _hoisted_26$3, toDisplayString(unref(formatDuration)(p.leisureSec)), 1),
                  createBaseVNode("td", _hoisted_27$3, toDisplayString(moyuRate(p)) + "%", 1),
                  createBaseVNode("td", _hoisted_28$3, toDisplayString(p.switchCount), 1)
                ], 8, _hoisted_21$3);
              }), 128))
            ])
          ])
        ])
      ]);
    };
  }
});
const _hoisted_1$2 = { class: "space-y-4" };
const _hoisted_2$2 = {
  class: "flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_3$2 = { class: "flex items-center gap-2.5 text-xs" };
const _hoisted_4$2 = { style: { "color": "var(--color-text-primary)" } };
const _hoisted_5$2 = { value: "" };
const _hoisted_6$2 = ["value"];
const _hoisted_7$2 = { class: "flex items-center gap-2" };
const _hoisted_8$2 = {
  key: 0,
  class: "rounded-xl border p-3.5 space-y-2",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_9$2 = {
  class: "max-h-52 overflow-auto rounded-lg border p-3 text-[11px] leading-relaxed whitespace-pre-wrap font-mono",
  style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-muted)", "color": "var(--color-text-secondary)" }
};
const _hoisted_10$2 = {
  class: "rounded-xl border p-4 space-y-3",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_11$2 = { class: "flex flex-wrap items-center justify-between gap-2" };
const _hoisted_12$2 = {
  key: 0,
  class: "text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_13$2 = { class: "flex flex-wrap items-center gap-2 text-xs" };
const _hoisted_14$2 = ["onClick"];
const _hoisted_15$2 = { class: "grid gap-3 md:grid-cols-2" };
const _hoisted_16$2 = { class: "space-y-1" };
const _hoisted_17$2 = { class: "space-y-1" };
const _hoisted_18$2 = { class: "flex flex-wrap items-center gap-2 pt-1" };
const _hoisted_19$2 = ["disabled"];
const _hoisted_20$2 = ["disabled"];
const _hoisted_21$2 = ["disabled"];
const _hoisted_22$2 = {
  class: "rounded-xl border p-4 space-y-2.5",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_23$2 = { class: "flex items-center justify-between" };
const _hoisted_24$2 = {
  class: "text-xs font-semibold",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_25$2 = {
  key: 0,
  class: "rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
};
const _hoisted_26$2 = {
  key: 1,
  class: "py-10 text-center text-xs",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_27$2 = {
  key: 2,
  class: "whitespace-pre-wrap text-xs leading-relaxed font-sans",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_28$2 = {
  key: 0,
  class: "animate-pulse"
};
const _sfc_main$2 = /* @__PURE__ */ defineComponent({
  __name: "AiCoachPanel",
  props: {
    date: {}
  },
  setup(__props) {
    const props = __props;
    const { profiles, defaultProfile, isConfigured, loading: aiLoading, error: aiError, askStream, stop, openConfig } = useAi();
    const selectedProfileId = ref("");
    const note = ref({ date: props.date, updatedAt: 0 });
    const digestPreview = ref("");
    const showDigest = ref(false);
    const activeMode = ref("review");
    const outputText = ref("");
    const copied = ref(false);
    const savingNote = ref(false);
    const effectiveProfileId = computed(
      () => selectedProfileId.value || defaultProfile.value?.id || ""
    );
    async function loadNoteAndDigest() {
      if (!window.api?.timeCoach) return;
      note.value = await window.api.timeCoach.getDailyNote(props.date);
      if (activeMode.value === "report" && note.value.aiReport) {
        outputText.value = note.value.aiReport;
      } else if (note.value.aiReview) {
        outputText.value = note.value.aiReview;
      } else {
        outputText.value = "";
      }
      if (showDigest.value) {
        digestPreview.value = await window.api.timeCoach.buildAiDigest(
          props.date,
          activeMode.value === "weekly" ? 7 : 1
        );
      }
    }
    async function saveNoteFields() {
      if (!window.api?.timeCoach) return;
      savingNote.value = true;
      try {
        note.value = await window.api.timeCoach.saveDailyNote({
          date: props.date,
          energyScore: note.value.energyScore,
          goal: note.value.goal,
          note: note.value.note
        });
      } finally {
        savingNote.value = false;
      }
    }
    async function toggleDigestPreview() {
      showDigest.value = !showDigest.value;
      if (showDigest.value && window.api?.timeCoach) {
        digestPreview.value = await window.api.timeCoach.buildAiDigest(
          props.date,
          activeMode.value === "weekly" ? 7 : 1
        );
      }
    }
    function buildPrompts(mode, digest) {
      if (mode === "report") {
        return [
          {
            role: "system",
            content: "你是一位严谨高效的技术工作助手。请根据用户提供的脱敏工作统计和用户主动填写的目标/备注，生成一份结构清晰、可直接发送的工作日报草稿（Markdown 格式）。严禁根据软件时长编造未提及的具体业务产出；如果用户未填写具体产出，请在对应位置留出简短占位提示。"
          },
          {
            role: "user",
            content: `请基于以下数据生成 ${props.date} 的工作日报草稿：

${digest}`
          }
        ];
      }
      if (mode === "weekly") {
        return [
          {
            role: "system",
            content: "你是一位理性、温和、懂开发者工作节奏的 AI 精力教练。请根据近 7 天的脱敏时间统计，给出：1) 本周专注与节奏画像；2) 高切换或过劳风险信号；3) 下周可执行的 2-3 条节奏优化建议；4) 简短周报总结。语言简洁，重点突出。"
          },
          {
            role: "user",
            content: `请分析以下近 7 天工作统计摘要：

${digest}`
          }
        ];
      }
      return [
        {
          role: "system",
          content: "你是一位理性、温和、懂开发者工作节奏的 AI 精力教练。请基于今日脱敏后的工作统计摘要与用户精力自评，给出：1) 今日工作与专注节奏点评；2) 注意力切换/碎片化分析；3) 明日可落地的节奏与防过劳建议。控制篇幅在 300-500 字，避免空话。"
        },
        {
          role: "user",
          content: `请帮我复盘 ${props.date} 的时间与精力表现：

${digest}`
        }
      ];
    }
    async function generate(mode) {
      if (!window.api?.timeCoach) return;
      activeMode.value = mode;
      await saveNoteFields();
      const digest = await window.api.timeCoach.buildAiDigest(props.date, mode === "weekly" ? 7 : 1);
      digestPreview.value = digest;
      outputText.value = "";
      try {
        await askStream(
          buildPrompts(mode, digest),
          (delta) => {
            outputText.value += delta;
          },
          { profileId: effectiveProfileId.value || void 0 }
        );
        if (outputText.value.trim()) {
          note.value = await window.api.timeCoach.saveDailyNote({
            date: props.date,
            ...mode === "report" ? { aiReport: outputText.value } : { aiReview: outputText.value }
          });
        }
      } catch {
      }
    }
    async function copyOutput() {
      if (!outputText.value) return;
      await navigator.clipboard.writeText(outputText.value);
      copied.value = true;
      setTimeout(() => {
        copied.value = false;
      }, 1500);
    }
    watch(
      () => props.date,
      () => {
        void loadNoteAndDigest();
      }
    );
    onMounted(() => {
      void loadNoteAndDigest();
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$2, [
        createBaseVNode("div", _hoisted_2$2, [
          createBaseVNode("div", _hoisted_3$2, [
            createBaseVNode("span", {
              class: "inline-block h-2 w-2 rounded-full",
              style: normalizeStyle({ background: unref(isConfigured) ? "var(--color-success)" : "var(--color-warning)" })
            }, null, 4),
            createBaseVNode("span", _hoisted_4$2, toDisplayString(unref(isConfigured) ? "已对接全局 AI 配置中心" : "尚未配置 AI 模型"), 1),
            unref(profiles).length > 0 ? withDirectives((openBlock(), createElementBlock("select", {
              key: 0,
              "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => selectedProfileId.value = $event),
              class: "rounded-md border px-2 py-1 text-xs outline-none",
              style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" }
            }, [
              createBaseVNode("option", _hoisted_5$2, "默认 (" + toDisplayString(unref(defaultProfile)?.name) + " · " + toDisplayString(unref(defaultProfile)?.model) + ")", 1),
              (openBlock(true), createElementBlock(Fragment, null, renderList(unref(profiles), (p) => {
                return openBlock(), createElementBlock("option", {
                  key: p.id,
                  value: p.id
                }, toDisplayString(p.name) + " (" + toDisplayString(p.model) + ") ", 9, _hoisted_6$2);
              }), 128))
            ], 512)), [
              [vModelSelect, selectedProfileId.value]
            ]) : createCommentVNode("", true)
          ]),
          createBaseVNode("div", _hoisted_7$2, [
            createBaseVNode("button", {
              type: "button",
              class: "rounded-md border px-2.5 py-1 text-xs transition hover:opacity-85",
              style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)" },
              onClick: toggleDigestPreview
            }, toDisplayString(showDigest.value ? "隐藏脱敏摘要" : "预览发送摘要"), 1),
            createBaseVNode("button", {
              type: "button",
              class: "rounded-md px-2.5 py-1 text-xs font-medium text-white transition hover:opacity-90",
              style: { "background": "var(--color-accent)" },
              onClick: _cache[1] || (_cache[1] = //@ts-ignore
              (...args) => unref(openConfig) && unref(openConfig)(...args))
            }, toDisplayString(unref(isConfigured) ? "管理 AI 模型" : "前往 AI 模型配置"), 1)
          ])
        ]),
        showDigest.value ? (openBlock(), createElementBlock("div", _hoisted_8$2, [
          _cache[8] || (_cache[8] = createBaseVNode("div", {
            class: "flex items-center justify-between text-[11px]",
            style: { "color": "var(--color-text-tertiary)" }
          }, [
            createBaseVNode("span", null, "以下为将发送给 AI 的脱敏聚合数据（不含任何窗口标题或隐私应用）：")
          ], -1)),
          createBaseVNode("pre", _hoisted_9$2, toDisplayString(digestPreview.value || "暂无统计数据"), 1)
        ])) : createCommentVNode("", true),
        createBaseVNode("div", _hoisted_10$2, [
          createBaseVNode("div", _hoisted_11$2, [
            _cache[9] || (_cache[9] = createBaseVNode("h3", {
              class: "text-xs font-semibold",
              style: { "color": "var(--color-text-primary)" }
            }, " 今日精力自评与工作记录（仅本地保存，辅助 AI 生成更准确的复盘与日报） ", -1)),
            savingNote.value ? (openBlock(), createElementBlock("span", _hoisted_12$2, "保存中...")) : createCommentVNode("", true)
          ]),
          createBaseVNode("div", _hoisted_13$2, [
            _cache[10] || (_cache[10] = createBaseVNode("span", { style: { "color": "var(--color-text-secondary)" } }, "今日精力评分：", -1)),
            (openBlock(), createElementBlock(Fragment, null, renderList([1, 2, 3, 4, 5], (score) => {
              return createBaseVNode("button", {
                key: score,
                type: "button",
                class: "h-7 w-7 rounded-md border text-xs font-medium transition",
                style: normalizeStyle(
                  note.value.energyScore === score ? "background: var(--color-accent); border-color: var(--color-accent); color: #fff" : "background: var(--color-bg-base); border-color: var(--color-border-default); color: var(--color-text-secondary)"
                ),
                onClick: ($event) => {
                  note.value.energyScore = score;
                  saveNoteFields();
                }
              }, toDisplayString(score), 13, _hoisted_14$2);
            }), 64)),
            _cache[11] || (_cache[11] = createBaseVNode("span", {
              class: "text-[11px] ml-1",
              style: { "color": "var(--color-text-tertiary)" }
            }, "1 疲惫 · 5 充沛", -1))
          ]),
          createBaseVNode("div", _hoisted_15$2, [
            createBaseVNode("div", _hoisted_16$2, [
              _cache[12] || (_cache[12] = createBaseVNode("label", {
                class: "text-[11px]",
                style: { "color": "var(--color-text-tertiary)" }
              }, "今日目标 / 完成事项", -1)),
              withDirectives(createBaseVNode("textarea", {
                "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => note.value.goal = $event),
                rows: "3",
                placeholder: "例如：完成工作统计核心采集模块；修复登录态刷新问题...",
                class: "w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-indigo-500",
                style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                onBlur: saveNoteFields
              }, null, 544), [
                [vModelText, note.value.goal]
              ])
            ]),
            createBaseVNode("div", _hoisted_17$2, [
              _cache[13] || (_cache[13] = createBaseVNode("label", {
                class: "text-[11px]",
                style: { "color": "var(--color-text-tertiary)" }
              }, "主观感受 / 明日计划备注", -1)),
              withDirectives(createBaseVNode("textarea", {
                "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => note.value.note = $event),
                rows: "3",
                placeholder: "例如：下午会议较多被打断，明天上午留 2 小时整块编码...",
                class: "w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-indigo-500",
                style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                onBlur: saveNoteFields
              }, null, 544), [
                [vModelText, note.value.note]
              ])
            ])
          ]),
          createBaseVNode("div", _hoisted_18$2, [
            createBaseVNode("button", {
              type: "button",
              disabled: unref(aiLoading) || !unref(isConfigured),
              class: "rounded-lg px-3.5 py-1.5 text-xs font-medium text-white transition disabled:opacity-50",
              style: { "background": "var(--color-accent)" },
              onClick: _cache[4] || (_cache[4] = ($event) => generate("review"))
            }, " 生成今日精力复盘 ", 8, _hoisted_19$2),
            createBaseVNode("button", {
              type: "button",
              disabled: unref(aiLoading) || !unref(isConfigured),
              class: "rounded-lg border px-3.5 py-1.5 text-xs font-medium transition disabled:opacity-50",
              style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)", "background": "var(--color-bg-base)" },
              onClick: _cache[5] || (_cache[5] = ($event) => generate("report"))
            }, " 一键生成工作日报 ", 8, _hoisted_20$2),
            createBaseVNode("button", {
              type: "button",
              disabled: unref(aiLoading) || !unref(isConfigured),
              class: "rounded-lg border px-3.5 py-1.5 text-xs font-medium transition disabled:opacity-50",
              style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)", "background": "var(--color-bg-base)" },
              onClick: _cache[6] || (_cache[6] = ($event) => generate("weekly"))
            }, " 生成近 7 天周报建议 ", 8, _hoisted_21$2),
            unref(aiLoading) ? (openBlock(), createElementBlock("button", {
              key: 0,
              type: "button",
              class: "rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs text-rose-400",
              onClick: _cache[7] || (_cache[7] = //@ts-ignore
              (...args) => unref(stop) && unref(stop)(...args))
            }, " 停止生成 ")) : createCommentVNode("", true)
          ])
        ]),
        createBaseVNode("div", _hoisted_22$2, [
          createBaseVNode("div", _hoisted_23$2, [
            createBaseVNode("span", _hoisted_24$2, toDisplayString(activeMode.value === "report" ? "工作日报草稿" : activeMode.value === "weekly" ? "近 7 天周报与建议" : "AI 精力复盘"), 1),
            outputText.value ? (openBlock(), createElementBlock("button", {
              key: 0,
              type: "button",
              class: "rounded-md border px-2.5 py-1 text-[11px] transition hover:opacity-85",
              style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)" },
              onClick: copyOutput
            }, toDisplayString(copied.value ? "已复制" : "复制 Markdown"), 1)) : createCommentVNode("", true)
          ]),
          unref(aiError) ? (openBlock(), createElementBlock("div", _hoisted_25$2, toDisplayString(unref(aiError)), 1)) : createCommentVNode("", true),
          !outputText.value && !unref(aiLoading) ? (openBlock(), createElementBlock("div", _hoisted_26$2, toDisplayString(unref(isConfigured) ? "点击上方按钮，AI 将基于脱敏统计为你生成复盘或日报" : "请先在「AI 模型配置」中添加可用模型"), 1)) : (openBlock(), createElementBlock("pre", _hoisted_27$2, [
            createTextVNode(toDisplayString(outputText.value), 1),
            unref(aiLoading) ? (openBlock(), createElementBlock("span", _hoisted_28$2, "▋")) : createCommentVNode("", true)
          ]))
        ])
      ]);
    };
  }
});
const _hoisted_1$1 = { class: "space-y-4" };
const _hoisted_2$1 = {
  key: 0,
  class: "rounded-xl border p-4 space-y-3",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_3$1 = { class: "grid gap-3 md:grid-cols-2 text-xs" };
const _hoisted_4$1 = {
  class: "flex items-center justify-between rounded-lg border px-3 py-2.5 cursor-pointer",
  style: { "border-color": "var(--color-border-muted)", "background": "var(--color-bg-base)" }
};
const _hoisted_5$1 = ["checked"];
const _hoisted_6$1 = {
  class: "flex items-center justify-between rounded-lg border px-3 py-2.5 cursor-pointer",
  style: { "border-color": "var(--color-border-muted)", "background": "var(--color-bg-base)" }
};
const _hoisted_7$1 = ["checked"];
const _hoisted_8$1 = {
  class: "flex items-center justify-between rounded-lg border px-3 py-2.5",
  style: { "border-color": "var(--color-border-muted)", "background": "var(--color-bg-base)" }
};
const _hoisted_9$1 = ["value"];
const _hoisted_10$1 = {
  class: "flex items-center justify-between rounded-lg border px-3 py-2.5",
  style: { "border-color": "var(--color-border-muted)", "background": "var(--color-bg-base)" }
};
const _hoisted_11$1 = ["value"];
const _hoisted_12$1 = { class: "flex items-center justify-between pt-1" };
const _hoisted_13$1 = {
  class: "text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_14$1 = { class: "flex items-center gap-2" };
const _hoisted_15$1 = {
  class: "rounded-xl border p-4 space-y-3",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_16$1 = { class: "grid gap-2.5 md:grid-cols-4 text-xs" };
const _hoisted_17$1 = ["disabled"];
const _hoisted_18$1 = ["value"];
const _hoisted_19$1 = { class: "flex flex-wrap items-center justify-between gap-2" };
const _hoisted_20$1 = {
  class: "flex items-center gap-2 text-xs cursor-pointer",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_21$1 = {
  key: 0,
  class: "text-xs text-amber-400"
};
const _hoisted_22$1 = {
  class: "overflow-hidden rounded-xl border",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_23$1 = {
  class: "border-b px-4 py-2.5 text-xs font-semibold",
  style: { "border-color": "var(--color-border-muted)", "color": "var(--color-text-primary)" }
};
const _hoisted_24$1 = {
  class: "divide-y",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_25$1 = { class: "min-w-0 space-y-0.5" };
const _hoisted_26$1 = { class: "flex items-center gap-2" };
const _hoisted_27$1 = {
  class: "font-medium",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_28$1 = {
  class: "rounded px-1.5 py-0.5 text-[10px]",
  style: { "background": "var(--color-bg-base)", "color": "var(--color-text-tertiary)" }
};
const _hoisted_29$1 = {
  class: "truncate text-[11px] font-mono",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_30$1 = { key: 0 };
const _hoisted_31$1 = { key: 1 };
const _hoisted_32$1 = { key: 2 };
const _hoisted_33$1 = ["onClick"];
const _sfc_main$1 = /* @__PURE__ */ defineComponent({
  __name: "RuleManagerPanel",
  emits: ["updated"],
  setup(__props, { emit: __emit }) {
    const emit = __emit;
    const settings = ref(null);
    const rules = ref([]);
    const newName = ref("");
    const newAppPattern = ref("");
    const newTitleKeyword = ref("");
    const newCategory = ref("deep_work");
    const newIsPrivacy = ref(false);
    const confirmClear = ref(false);
    const feedback = ref("");
    async function loadData() {
      if (!window.api?.timeCoach) return;
      const [s, r] = await Promise.all([
        window.api.timeCoach.getSettings(),
        window.api.timeCoach.listRules()
      ]);
      settings.value = s;
      rules.value = r;
    }
    async function updateSetting(patch) {
      if (!window.api?.timeCoach) return;
      settings.value = await window.api.timeCoach.updateSettings(patch);
      emit("updated");
    }
    async function addRule() {
      if (!window.api?.timeCoach) return;
      if (!newAppPattern.value.trim() && !newTitleKeyword.value.trim()) {
        feedback.value = "请至少填写进程名或标题关键词之一";
        return;
      }
      feedback.value = "";
      rules.value = await window.api.timeCoach.saveRule({
        name: newName.value.trim() || newAppPattern.value.trim() || newTitleKeyword.value.trim(),
        appPattern: newAppPattern.value.trim() || void 0,
        titleKeyword: newTitleKeyword.value.trim() || void 0,
        category: newIsPrivacy.value ? "private" : newCategory.value,
        isPrivacy: newIsPrivacy.value,
        priority: newIsPrivacy.value ? 1050 : 900
      });
      newName.value = "";
      newAppPattern.value = "";
      newTitleKeyword.value = "";
      newIsPrivacy.value = false;
      emit("updated");
    }
    async function deleteRule(id) {
      if (!window.api?.timeCoach) return;
      rules.value = await window.api.timeCoach.deleteRule(id);
      emit("updated");
    }
    async function clearAllHistory() {
      if (!window.api?.timeCoach) return;
      await window.api.timeCoach.clearHistory();
      confirmClear.value = false;
      feedback.value = "已清空所有本地工作统计记录";
      emit("updated");
    }
    onMounted(() => {
      void loadData();
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$1, [
        settings.value ? (openBlock(), createElementBlock("div", _hoisted_2$1, [
          _cache[15] || (_cache[15] = createBaseVNode("h3", {
            class: "text-xs font-semibold",
            style: { "color": "var(--color-text-primary)" }
          }, "采集与隐私设置", -1)),
          createBaseVNode("div", _hoisted_3$1, [
            createBaseVNode("label", _hoisted_4$1, [
              _cache[11] || (_cache[11] = createBaseVNode("div", null, [
                createBaseVNode("div", { style: { "color": "var(--color-text-primary)" } }, "保存窗口标题（默认关闭）"),
                createBaseVNode("div", {
                  class: "text-[11px]",
                  style: { "color": "var(--color-text-tertiary)" }
                }, "关闭时标题仅在内存中用于分类匹配，不落盘")
              ], -1)),
              createBaseVNode("input", {
                type: "checkbox",
                class: "accent-indigo-500",
                checked: settings.value.saveWindowTitle,
                onChange: _cache[0] || (_cache[0] = ($event) => updateSetting({ saveWindowTitle: $event.target.checked }))
              }, null, 40, _hoisted_5$1)
            ]),
            createBaseVNode("label", _hoisted_6$1, [
              _cache[12] || (_cache[12] = createBaseVNode("div", null, [
                createBaseVNode("div", { style: { "color": "var(--color-text-primary)" } }, "温和防过劳提醒"),
                createBaseVNode("div", {
                  class: "text-[11px]",
                  style: { "color": "var(--color-text-tertiary)" }
                }, "连续专注达到阈值时提醒起身活动")
              ], -1)),
              createBaseVNode("input", {
                type: "checkbox",
                class: "accent-indigo-500",
                checked: settings.value.breakReminderEnabled,
                onChange: _cache[1] || (_cache[1] = ($event) => updateSetting({ breakReminderEnabled: $event.target.checked }))
              }, null, 40, _hoisted_7$1)
            ]),
            createBaseVNode("div", _hoisted_8$1, [
              _cache[13] || (_cache[13] = createBaseVNode("div", null, [
                createBaseVNode("div", { style: { "color": "var(--color-text-primary)" } }, "普通闲置判定阈值（秒）"),
                createBaseVNode("div", {
                  class: "text-[11px]",
                  style: { "color": "var(--color-text-tertiary)" }
                }, "默认 180 秒无键鼠操作自动记为离开")
              ], -1)),
              createBaseVNode("input", {
                type: "number",
                min: "30",
                max: "1800",
                class: "w-20 rounded border px-2 py-1 text-right outline-none",
                style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                value: settings.value.idleThresholdSec,
                onChange: _cache[2] || (_cache[2] = ($event) => updateSetting({ idleThresholdSec: Number($event.target.value) }))
              }, null, 40, _hoisted_9$1)
            ]),
            createBaseVNode("div", _hoisted_10$1, [
              _cache[14] || (_cache[14] = createBaseVNode("div", null, [
                createBaseVNode("div", { style: { "color": "var(--color-text-primary)" } }, "防过劳提醒阈值（分钟）"),
                createBaseVNode("div", {
                  class: "text-[11px]",
                  style: { "color": "var(--color-text-tertiary)" }
                }, "连续专注超过该时长后在界面提示")
              ], -1)),
              createBaseVNode("input", {
                type: "number",
                min: "15",
                max: "240",
                class: "w-20 rounded border px-2 py-1 text-right outline-none",
                style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                value: settings.value.breakReminderMinutes,
                onChange: _cache[3] || (_cache[3] = ($event) => updateSetting({ breakReminderMinutes: Number($event.target.value) }))
              }, null, 40, _hoisted_11$1)
            ])
          ]),
          createBaseVNode("div", _hoisted_12$1, [
            createBaseVNode("span", _hoisted_13$1, " 所有活动记录均保存在本地 userData/time-coach 目录，默认保留 " + toDisplayString(settings.value.retentionDays) + " 天。 ", 1),
            createBaseVNode("div", _hoisted_14$1, [
              !confirmClear.value ? (openBlock(), createElementBlock("button", {
                key: 0,
                type: "button",
                class: "rounded-md border border-rose-500/30 px-2.5 py-1 text-xs text-rose-400 hover:bg-rose-500/10",
                onClick: _cache[4] || (_cache[4] = ($event) => confirmClear.value = true)
              }, " 清空历史数据 ")) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
                createBaseVNode("button", {
                  type: "button",
                  class: "rounded-md bg-rose-600 px-2.5 py-1 text-xs text-white",
                  onClick: clearAllHistory
                }, " 确认永久删除 "),
                createBaseVNode("button", {
                  type: "button",
                  class: "rounded-md border px-2.5 py-1 text-xs",
                  style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)" },
                  onClick: _cache[5] || (_cache[5] = ($event) => confirmClear.value = false)
                }, " 取消 ")
              ], 64))
            ])
          ])
        ])) : createCommentVNode("", true),
        createBaseVNode("div", _hoisted_15$1, [
          _cache[17] || (_cache[17] = createBaseVNode("h3", {
            class: "text-xs font-semibold",
            style: { "color": "var(--color-text-primary)" }
          }, "新增自定义分类规则 / 隐私黑名单", -1)),
          createBaseVNode("div", _hoisted_16$1, [
            withDirectives(createBaseVNode("input", {
              "onUpdate:modelValue": _cache[6] || (_cache[6] = ($event) => newName.value = $event),
              placeholder: "规则名称（如 公司内部系统）",
              class: "rounded-lg border px-2.5 py-1.5 outline-none focus:border-indigo-500",
              style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" }
            }, null, 512), [
              [vModelText, newName.value]
            ]),
            withDirectives(createBaseVNode("input", {
              "onUpdate:modelValue": _cache[7] || (_cache[7] = ($event) => newAppPattern.value = $event),
              placeholder: "进程名匹配（支持正则，如 Code）",
              class: "rounded-lg border px-2.5 py-1.5 outline-none focus:border-indigo-500",
              style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" }
            }, null, 512), [
              [vModelText, newAppPattern.value]
            ]),
            withDirectives(createBaseVNode("input", {
              "onUpdate:modelValue": _cache[8] || (_cache[8] = ($event) => newTitleKeyword.value = $event),
              placeholder: "窗口标题关键词（可选）",
              class: "rounded-lg border px-2.5 py-1.5 outline-none focus:border-indigo-500",
              style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" }
            }, null, 512), [
              [vModelText, newTitleKeyword.value]
            ]),
            withDirectives(createBaseVNode("select", {
              "onUpdate:modelValue": _cache[9] || (_cache[9] = ($event) => newCategory.value = $event),
              disabled: newIsPrivacy.value,
              class: "rounded-lg border px-2.5 py-1.5 outline-none disabled:opacity-50",
              style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" }
            }, [
              (openBlock(true), createElementBlock(Fragment, null, renderList(unref(CATEGORY_LIST), (c) => {
                return openBlock(), createElementBlock("option", {
                  key: c.id,
                  value: c.id
                }, toDisplayString(c.label), 9, _hoisted_18$1);
              }), 128))
            ], 8, _hoisted_17$1), [
              [vModelSelect, newCategory.value]
            ])
          ]),
          createBaseVNode("div", _hoisted_19$1, [
            createBaseVNode("label", _hoisted_20$1, [
              withDirectives(createBaseVNode("input", {
                "onUpdate:modelValue": _cache[10] || (_cache[10] = ($event) => newIsPrivacy.value = $event),
                type: "checkbox",
                class: "accent-pink-500"
              }, null, 512), [
                [vModelCheckbox, newIsPrivacy.value]
              ]),
              _cache[16] || (_cache[16] = createTextVNode(" 设为隐私黑名单（命中后不记录应用名与标题，直接跳过） ", -1))
            ]),
            createBaseVNode("button", {
              type: "button",
              class: "rounded-lg px-3.5 py-1.5 text-xs font-medium text-white",
              style: { "background": "var(--color-accent)" },
              onClick: addRule
            }, " 添加规则 ")
          ]),
          feedback.value ? (openBlock(), createElementBlock("div", _hoisted_21$1, toDisplayString(feedback.value), 1)) : createCommentVNode("", true)
        ]),
        createBaseVNode("div", _hoisted_22$1, [
          createBaseVNode("div", _hoisted_23$1, " 生效中的分类规则（" + toDisplayString(rules.value.length) + " 条） ", 1),
          createBaseVNode("div", _hoisted_24$1, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(rules.value, (r) => {
              return openBlock(), createElementBlock("div", {
                key: r.id,
                class: "flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
              }, [
                createBaseVNode("div", _hoisted_25$1, [
                  createBaseVNode("div", _hoisted_26$1, [
                    createBaseVNode("span", _hoisted_27$1, toDisplayString(r.name), 1),
                    createBaseVNode("span", {
                      class: "rounded px-1.5 py-0.5 text-[10px]",
                      style: normalizeStyle({ background: unref(CATEGORY_META)[r.category].badgeBg, color: unref(CATEGORY_META)[r.category].color })
                    }, toDisplayString(unref(CATEGORY_META)[r.category].label), 5),
                    createBaseVNode("span", _hoisted_28$1, toDisplayString(r.source === "user" ? "自定义" : "内置"), 1)
                  ]),
                  createBaseVNode("div", _hoisted_29$1, [
                    r.appPattern ? (openBlock(), createElementBlock("span", _hoisted_30$1, "进程: " + toDisplayString(r.appPattern), 1)) : createCommentVNode("", true),
                    r.appPattern && r.titleKeyword ? (openBlock(), createElementBlock("span", _hoisted_31$1, " · ")) : createCommentVNode("", true),
                    r.titleKeyword ? (openBlock(), createElementBlock("span", _hoisted_32$1, "标题: " + toDisplayString(r.titleKeyword), 1)) : createCommentVNode("", true)
                  ])
                ]),
                r.source === "user" ? (openBlock(), createElementBlock("button", {
                  key: 0,
                  type: "button",
                  class: "shrink-0 text-xs text-rose-400 hover:underline",
                  onClick: ($event) => deleteRule(r.id)
                }, " 删除 ", 8, _hoisted_33$1)) : createCommentVNode("", true)
              ]);
            }), 128))
          ])
        ])
      ]);
    };
  }
});
const _hoisted_1 = { class: "flex h-full min-h-0 flex-col overflow-auto p-4 md:p-5 space-y-4" };
const _hoisted_2 = {
  class: "flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_3 = { class: "space-y-1" };
const _hoisted_4 = { class: "flex flex-wrap items-center gap-2.5" };
const _hoisted_5 = {
  key: 1,
  class: "text-xs",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_6 = { key: 0 };
const _hoisted_7 = { class: "flex flex-wrap items-center gap-2" };
const _hoisted_8 = ["disabled"];
const _hoisted_9 = {
  key: 0,
  class: "rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300"
};
const _hoisted_10 = {
  key: 1,
  class: "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200"
};
const _hoisted_11 = {
  class: "flex items-center gap-1.5 border-b pb-2",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_12 = ["onClick"];
const _hoisted_13 = { class: "space-y-4" };
const _hoisted_14 = {
  class: "flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_15 = { class: "flex flex-wrap items-center gap-2" };
const _hoisted_16 = { class: "flex items-center gap-1" };
const _hoisted_17 = ["onClick"];
const _hoisted_18 = {
  class: "flex items-center rounded-lg border overflow-hidden",
  style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)" }
};
const _hoisted_19 = ["max"];
const _hoisted_20 = ["disabled"];
const _hoisted_21 = ["value"];
const _hoisted_22 = ["value"];
const _hoisted_23 = { class: "flex items-center gap-2 text-xs" };
const _hoisted_24 = {
  key: 0,
  class: "rounded-full px-2.5 py-0.5 text-[11px]",
  style: { "background": "rgba(245, 158, 11, 0.16)", "color": "#fbbf24" }
};
const _hoisted_25 = {
  key: 1,
  class: "rounded-full px-2.5 py-0.5 text-[11px]",
  style: { "background": "rgba(16, 185, 129, 0.16)", "color": "#34d399" }
};
const _hoisted_26 = { class: "grid gap-4 lg:grid-cols-2" };
const _hoisted_27 = {
  class: "rounded-xl border p-4 space-y-3",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_28 = { class: "space-y-2.5" };
const _hoisted_29 = { class: "flex items-center justify-between text-xs" };
const _hoisted_30 = { style: { "color": "var(--color-text-secondary)" } };
const _hoisted_31 = {
  class: "font-mono",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_32 = {
  class: "h-1.5 w-full overflow-hidden rounded-full",
  style: { "background": "var(--color-bg-base)" }
};
const _hoisted_33 = {
  class: "rounded-xl border p-4 space-y-3",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_34 = {
  key: 0,
  class: "py-8 text-center text-xs",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_35 = {
  key: 1,
  class: "space-y-2"
};
const _hoisted_36 = { class: "flex items-center justify-between gap-2" };
const _hoisted_37 = { class: "flex items-center gap-2 min-w-0" };
const _hoisted_38 = {
  class: "truncate font-medium",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_39 = ["onClick"];
const _hoisted_40 = {
  class: "font-mono shrink-0",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_41 = {
  class: "text-[10px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_42 = {
  class: "h-1 w-full overflow-hidden rounded-full",
  style: { "background": "var(--color-bg-elevated)" }
};
const _hoisted_43 = {
  key: 0,
  class: "pt-1.5 border-t space-y-2",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_44 = {
  class: "flex items-center justify-between text-[11px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_45 = { class: "flex items-center gap-1.5 cursor-pointer" };
const _hoisted_46 = { class: "flex flex-wrap gap-1.5" };
const _hoisted_47 = ["onClick"];
const _hoisted_48 = {
  class: "rounded-xl border p-4 space-y-3",
  style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-border-muted)" }
};
const _hoisted_49 = {
  key: 0,
  class: "py-4 text-center text-xs",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_50 = {
  key: 1,
  class: "flex flex-wrap gap-2.5"
};
const _hoisted_51 = { class: "font-mono font-medium text-indigo-400" };
const _hoisted_52 = {
  class: "mt-0.5 text-[11px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "index",
  setup(__props) {
    const activeTab = ref("today");
    const selectedDate = ref(formatLocalDate());
    const status = ref(null);
    const summary = ref(null);
    const loading = ref(false);
    const actionError = ref("");
    const editingAppKey = ref(null);
    const editingAppSaveRule = ref(true);
    const recentActiveDates = ref([]);
    let unsubscribeStatus = null;
    let refreshTimer = null;
    const apiAvailable = computed(() => Boolean(window.api?.timeCoach));
    const isToday = computed(() => selectedDate.value === formatLocalDate());
    function dateDaysAgo(daysAgo) {
      const now = /* @__PURE__ */ new Date();
      const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo);
      return formatLocalDate(target.getTime());
    }
    const datePresets = computed(() => [
      { label: "今天", date: dateDaysAgo(0) },
      { label: "昨天", date: dateDaysAgo(1) },
      { label: "前天", date: dateDaysAgo(2) }
    ]);
    function shiftDate(deltaDays) {
      const [y, m, d] = selectedDate.value.split("-").map(Number);
      const next = new Date(y, m - 1, d + deltaDays);
      const formatted = formatLocalDate(next.getTime());
      const today = formatLocalDate();
      selectedDate.value = formatted > today ? today : formatted;
    }
    function goToday() {
      selectedDate.value = formatLocalDate();
    }
    const categoryBreakdown = computed(() => {
      if (!summary.value) return [];
      const total = Math.max(1, summary.value.totalActiveSec);
      return CATEGORY_LIST.filter((c) => c.id !== "private").map((cat) => {
        const sec = summary.value.categoryTotals[cat.id] ?? 0;
        return {
          ...cat,
          sec,
          pct: Math.round(sec / total * 100)
        };
      });
    });
    async function loadAll() {
      if (!window.api?.timeCoach) return;
      loading.value = true;
      try {
        const [st, sum, trends] = await Promise.all([
          window.api.timeCoach.getStatus(),
          window.api.timeCoach.getDailySummary(selectedDate.value),
          window.api.timeCoach.getTrends(30)
        ]);
        status.value = st;
        summary.value = sum;
        recentActiveDates.value = trends.filter((p) => p.totalWorkSec > 0 || p.leisureSec > 0).reverse();
      } finally {
        loading.value = false;
      }
    }
    async function handleStart() {
      if (!window.api?.timeCoach) {
        actionError.value = "工作统计后台接口未就绪，请重启应用窗口或重新启动 dev 服务后重试";
        return;
      }
      actionError.value = "";
      try {
        status.value = await window.api.timeCoach.start();
        await loadAll();
      } catch (err) {
        actionError.value = err instanceof Error ? err.message : String(err);
      }
    }
    async function handlePause() {
      if (!window.api?.timeCoach) return;
      actionError.value = "";
      try {
        status.value = await window.api.timeCoach.pause();
      } catch (err) {
        actionError.value = err instanceof Error ? err.message : String(err);
      }
    }
    async function handleResume() {
      if (!window.api?.timeCoach) return;
      actionError.value = "";
      try {
        status.value = await window.api.timeCoach.resume();
      } catch (err) {
        actionError.value = err instanceof Error ? err.message : String(err);
      }
    }
    async function handleStop() {
      if (!window.api?.timeCoach) return;
      actionError.value = "";
      try {
        status.value = await window.api.timeCoach.stop();
      } catch (err) {
        actionError.value = err instanceof Error ? err.message : String(err);
      }
    }
    async function dismissBreak() {
      if (!window.api?.timeCoach) return;
      status.value = await window.api.timeCoach.dismissBreakReminder();
    }
    async function handleReclassify(payload) {
      if (!window.api?.timeCoach) return;
      summary.value = await window.api.timeCoach.reclassify({
        date: selectedDate.value,
        segmentId: payload.applyToApp ? void 0 : payload.segmentId,
        appName: payload.applyToApp || payload.createRule ? payload.appName : void 0,
        category: payload.category,
        createRule: payload.createRule
      });
    }
    async function handleReclassifyApp(appName, category) {
      if (!window.api?.timeCoach) return;
      summary.value = await window.api.timeCoach.reclassify({
        date: selectedDate.value,
        appName,
        category,
        createRule: editingAppSaveRule.value
      });
      editingAppKey.value = null;
    }
    function handleSelectDate(date) {
      selectedDate.value = date;
      activeTab.value = "today";
    }
    watch(selectedDate, () => {
      void loadAll();
    });
    onMounted(() => {
      void loadAll();
      if (window.api?.timeCoach) {
        unsubscribeStatus = window.api.timeCoach.onStatusChanged((next) => {
          status.value = next;
          if (isToday.value && activeTab.value === "today") {
            void window.api.timeCoach.getDailySummary(selectedDate.value).then((s) => {
              summary.value = s;
            });
          }
        });
      }
      refreshTimer = setInterval(() => {
        if (isToday.value && status.value?.state === "active") {
          void loadAll();
        }
      }, 15e3);
    });
    onBeforeUnmount(() => {
      unsubscribeStatus?.();
      if (refreshTimer) clearInterval(refreshTimer);
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("section", _hoisted_1, [
        createBaseVNode("header", _hoisted_2, [
          createBaseVNode("div", _hoisted_3, [
            createBaseVNode("div", _hoisted_4, [
              _cache[6] || (_cache[6] = createBaseVNode("h2", {
                class: "text-base font-semibold",
                style: { "color": "var(--color-text-primary)" }
              }, " 工作统计 ", -1)),
              status.value ? (openBlock(), createElementBlock("span", {
                key: 0,
                class: "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                style: normalizeStyle({
                  background: status.value.state === "active" ? "rgba(16, 185, 129, 0.16)" : status.value.state === "paused" || status.value.state === "idle" ? "rgba(245, 158, 11, 0.16)" : "rgba(113, 113, 122, 0.16)",
                  color: status.value.state === "active" ? "#34d399" : status.value.state === "paused" || status.value.state === "idle" ? "#fbbf24" : "#a1a1aa"
                })
              }, [
                createBaseVNode("span", {
                  class: "h-1.5 w-1.5 rounded-full",
                  style: normalizeStyle({
                    background: status.value.state === "active" ? "#34d399" : status.value.state === "paused" || status.value.state === "idle" ? "#fbbf24" : "#a1a1aa"
                  })
                }, null, 4),
                createTextVNode(" " + toDisplayString(unref(TRACKER_STATE_LABEL)[status.value.state]), 1)
              ], 4)) : createCommentVNode("", true),
              status.value?.currentAppName && status.value.state === "active" ? (openBlock(), createElementBlock("span", _hoisted_5, [
                createTextVNode(" 当前：" + toDisplayString(status.value.currentAppName) + " ", 1),
                status.value.currentCategory ? (openBlock(), createElementBlock("span", _hoisted_6, "(" + toDisplayString(unref(CATEGORY_META)[status.value.currentCategory].label) + ")", 1)) : createCommentVNode("", true)
              ])) : createCommentVNode("", true)
            ]),
            _cache[7] || (_cache[7] = createBaseVNode("p", {
              class: "text-xs",
              style: { "color": "var(--color-text-tertiary)" }
            }, " 数据 100% 本地闭环存储；默认不保存窗口标题，AI 仅接收脱敏统计摘要 ", -1))
          ]),
          createBaseVNode("div", _hoisted_7, [
            createBaseVNode("button", {
              type: "button",
              disabled: loading.value,
              class: "rounded-lg border px-2.5 py-1.5 text-xs transition hover:bg-white/5 disabled:opacity-50",
              style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)", "background": "var(--color-bg-base)" },
              title: "立即刷新",
              onClick: loadAll
            }, toDisplayString(loading.value ? "刷新中..." : "刷新"), 9, _hoisted_8),
            !status.value || status.value.state === "stopped" ? (openBlock(), createElementBlock("button", {
              key: 0,
              type: "button",
              class: "rounded-lg px-3.5 py-1.5 text-xs font-medium text-white transition hover:opacity-90",
              style: { "background": "var(--color-accent)" },
              onClick: handleStart
            }, " 开启活动采集 ")) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
              status.value.state === "paused" ? (openBlock(), createElementBlock("button", {
                key: 0,
                type: "button",
                class: "rounded-lg px-3 py-1.5 text-xs font-medium text-white",
                style: { "background": "var(--color-accent)" },
                onClick: handleResume
              }, " 恢复采集 ")) : (openBlock(), createElementBlock("button", {
                key: 1,
                type: "button",
                class: "rounded-lg border px-3 py-1.5 text-xs font-medium",
                style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)", "background": "var(--color-bg-base)" },
                onClick: handlePause
              }, " 暂停 ")),
              createBaseVNode("button", {
                type: "button",
                class: "rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10",
                onClick: handleStop
              }, " 停止 ")
            ], 64))
          ])
        ]),
        !apiAvailable.value || actionError.value ? (openBlock(), createElementBlock("div", _hoisted_9, toDisplayString(actionError.value || "工作统计后台接口（window.api.timeCoach）未就绪，请完全重启应用或重新运行 npm run dev。"), 1)) : createCommentVNode("", true),
        status.value?.breakReminderDue ? (openBlock(), createElementBlock("div", _hoisted_10, [
          createBaseVNode("span", null, " 已连续专注 " + toDisplayString(unref(formatDuration)(status.value.currentFocusStreakSec)) + "，建议起身喝口水、远眺放松 5 分钟。 ", 1),
          createBaseVNode("button", {
            type: "button",
            class: "rounded-md border border-amber-400/40 px-2.5 py-1 text-[11px] hover:bg-amber-500/20",
            onClick: dismissBreak
          }, " 知道了，稍后提醒 ")
        ])) : createCommentVNode("", true),
        createBaseVNode("nav", _hoisted_11, [
          (openBlock(), createElementBlock(Fragment, null, renderList([
            { id: "today", label: "每日概览" },
            { id: "trends", label: "历史趋势" },
            { id: "ai", label: "AI 精力教练 & 日报" },
            { id: "rules", label: "规则与隐私设置" }
          ], (tab) => {
            return createBaseVNode("button", {
              key: tab.id,
              type: "button",
              class: "rounded-lg px-3 py-1.5 text-xs font-medium transition",
              style: normalizeStyle(
                activeTab.value === tab.id ? "background: var(--color-accent); color: #fff" : "color: var(--color-text-secondary)"
              ),
              onClick: ($event) => activeTab.value = tab.id
            }, toDisplayString(tab.label), 13, _hoisted_12);
          }), 64))
        ]),
        withDirectives(createBaseVNode("div", _hoisted_13, [
          createBaseVNode("div", _hoisted_14, [
            createBaseVNode("div", _hoisted_15, [
              _cache[9] || (_cache[9] = createBaseVNode("span", {
                class: "text-xs font-medium",
                style: { "color": "var(--color-text-secondary)" }
              }, "日期筛选", -1)),
              createBaseVNode("div", _hoisted_16, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(datePresets.value, (preset) => {
                  return openBlock(), createElementBlock("button", {
                    key: preset.date,
                    type: "button",
                    class: "rounded-md px-2.5 py-1 text-xs transition",
                    style: normalizeStyle(
                      selectedDate.value === preset.date ? "background: var(--color-accent); color: #fff" : "background: var(--color-bg-base); color: var(--color-text-secondary)"
                    ),
                    onClick: ($event) => selectedDate.value = preset.date
                  }, toDisplayString(preset.label), 13, _hoisted_17);
                }), 128))
              ]),
              createBaseVNode("div", _hoisted_18, [
                createBaseVNode("button", {
                  type: "button",
                  class: "px-2 py-1 text-xs transition hover:bg-white/5",
                  style: { "color": "var(--color-text-secondary)" },
                  title: "前一天",
                  onClick: _cache[0] || (_cache[0] = ($event) => shiftDate(-1))
                }, " ‹ "),
                withDirectives(createBaseVNode("input", {
                  "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => selectedDate.value = $event),
                  type: "date",
                  max: unref(formatLocalDate)(),
                  class: "bg-transparent px-1.5 py-1 text-xs outline-none",
                  style: { "color": "var(--color-text-primary)" }
                }, null, 8, _hoisted_19), [
                  [vModelText, selectedDate.value]
                ]),
                createBaseVNode("button", {
                  type: "button",
                  disabled: isToday.value,
                  class: "px-2 py-1 text-xs transition hover:bg-white/5 disabled:opacity-35",
                  style: { "color": "var(--color-text-secondary)" },
                  title: "后一天",
                  onClick: _cache[2] || (_cache[2] = ($event) => shiftDate(1))
                }, " › ", 8, _hoisted_20)
              ]),
              recentActiveDates.value.length > 0 ? (openBlock(), createElementBlock("select", {
                key: 0,
                value: recentActiveDates.value.some((p) => p.date === selectedDate.value) ? selectedDate.value : "",
                class: "rounded-lg border px-2.5 py-1 text-xs outline-none",
                style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                onChange: _cache[3] || (_cache[3] = ($event) => selectedDate.value = $event.target.value)
              }, [
                _cache[8] || (_cache[8] = createBaseVNode("option", {
                  value: "",
                  disabled: ""
                }, "选择历史有记录日期...", -1)),
                (openBlock(true), createElementBlock(Fragment, null, renderList(recentActiveDates.value, (p) => {
                  return openBlock(), createElementBlock("option", {
                    key: p.date,
                    value: p.date
                  }, toDisplayString(p.date) + " (工作 " + toDisplayString(unref(formatDuration)(p.totalWorkSec)) + " · 摸鱼 " + toDisplayString(unref(formatDuration)(p.leisureSec)) + ") ", 9, _hoisted_22);
                }), 128))
              ], 40, _hoisted_21)) : createCommentVNode("", true)
            ]),
            createBaseVNode("div", _hoisted_23, [
              !isToday.value ? (openBlock(), createElementBlock("span", _hoisted_24, " 历史概要 · " + toDisplayString(selectedDate.value), 1)) : (openBlock(), createElementBlock("span", _hoisted_25, " 今日实时 ")),
              !isToday.value ? (openBlock(), createElementBlock("button", {
                key: 2,
                type: "button",
                class: "rounded-md border px-2 py-0.5 text-[11px] transition hover:bg-white/5",
                style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)" },
                onClick: goToday
              }, " 回到今天 ")) : createCommentVNode("", true)
            ])
          ]),
          createVNode(_sfc_main$5, { summary: summary.value }, null, 8, ["summary"]),
          createVNode(_sfc_main$4, {
            segments: summary.value?.segments ?? [],
            date: selectedDate.value,
            onReclassify: handleReclassify
          }, null, 8, ["segments", "date"]),
          createBaseVNode("div", _hoisted_26, [
            createBaseVNode("div", _hoisted_27, [
              _cache[10] || (_cache[10] = createBaseVNode("h3", {
                class: "text-xs font-semibold",
                style: { "color": "var(--color-text-primary)" }
              }, "分类时长占比", -1)),
              createBaseVNode("div", _hoisted_28, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(categoryBreakdown.value, (item) => {
                  return openBlock(), createElementBlock("div", {
                    key: item.id,
                    class: "space-y-1"
                  }, [
                    createBaseVNode("div", _hoisted_29, [
                      createBaseVNode("span", _hoisted_30, toDisplayString(item.label), 1),
                      createBaseVNode("span", _hoisted_31, toDisplayString(unref(formatDuration)(item.sec)) + " (" + toDisplayString(item.pct) + "%) ", 1)
                    ]),
                    createBaseVNode("div", _hoisted_32, [
                      createBaseVNode("div", {
                        class: "h-full rounded-full transition-all",
                        style: normalizeStyle({ width: `${item.pct}%`, background: item.color })
                      }, null, 4)
                    ])
                  ]);
                }), 128))
              ])
            ]),
            createBaseVNode("div", _hoisted_33, [
              _cache[12] || (_cache[12] = createBaseVNode("div", { class: "flex items-center justify-between" }, [
                createBaseVNode("h3", {
                  class: "text-xs font-semibold",
                  style: { "color": "var(--color-text-primary)" }
                }, "Top 应用时长"),
                createBaseVNode("span", {
                  class: "text-[11px]",
                  style: { "color": "var(--color-text-tertiary)" }
                }, "点击分类可快速修正")
              ], -1)),
              !summary.value?.topApps.length ? (openBlock(), createElementBlock("div", _hoisted_34, " 暂无应用统计 ")) : (openBlock(), createElementBlock("div", _hoisted_35, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(summary.value.topApps.slice(0, 8), (app) => {
                  return openBlock(), createElementBlock("div", {
                    key: `${app.appName}-${app.category}`,
                    class: "rounded-lg border px-3 py-2 text-xs space-y-1.5",
                    style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-muted)" }
                  }, [
                    createBaseVNode("div", _hoisted_36, [
                      createBaseVNode("div", _hoisted_37, [
                        createBaseVNode("span", {
                          class: "inline-block h-2 w-2 shrink-0 rounded-full",
                          style: normalizeStyle({ background: unref(CATEGORY_META)[app.category].color })
                        }, null, 4),
                        createBaseVNode("span", _hoisted_38, toDisplayString(app.appName), 1),
                        createBaseVNode("button", {
                          type: "button",
                          class: "shrink-0 rounded px-1.5 py-0.5 text-[10px] transition hover:opacity-80",
                          style: normalizeStyle({
                            background: unref(CATEGORY_META)[app.category].badgeBg,
                            color: unref(CATEGORY_META)[app.category].color
                          }),
                          title: "点击修改该应用的分类",
                          onClick: ($event) => editingAppKey.value = editingAppKey.value === `${app.appName}-${app.category}` ? null : `${app.appName}-${app.category}`
                        }, toDisplayString(unref(CATEGORY_META)[app.category].label), 13, _hoisted_39)
                      ]),
                      createBaseVNode("span", _hoisted_40, [
                        createTextVNode(toDisplayString(unref(formatDuration)(app.durationSec)) + " ", 1),
                        createBaseVNode("span", _hoisted_41, " (" + toDisplayString(Math.round(app.durationSec / Math.max(1, summary.value.totalActiveSec) * 100)) + "%) ", 1)
                      ])
                    ]),
                    createBaseVNode("div", _hoisted_42, [
                      createBaseVNode("div", {
                        class: "h-full rounded-full transition-all",
                        style: normalizeStyle({
                          width: `${Math.min(100, Math.round(app.durationSec / Math.max(1, summary.value.topApps[0].durationSec) * 100))}%`,
                          background: unref(CATEGORY_META)[app.category].color
                        })
                      }, null, 4)
                    ]),
                    editingAppKey.value === `${app.appName}-${app.category}` ? (openBlock(), createElementBlock("div", _hoisted_43, [
                      createBaseVNode("div", _hoisted_44, [
                        createBaseVNode("label", _hoisted_45, [
                          withDirectives(createBaseVNode("input", {
                            "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => editingAppSaveRule.value = $event),
                            type: "checkbox",
                            class: "accent-indigo-500"
                          }, null, 512), [
                            [vModelCheckbox, editingAppSaveRule.value]
                          ]),
                          _cache[11] || (_cache[11] = createTextVNode(" 保存为永久分类规则 ", -1))
                        ]),
                        createBaseVNode("button", {
                          type: "button",
                          class: "hover:underline",
                          style: { "color": "var(--color-text-tertiary)" },
                          onClick: _cache[5] || (_cache[5] = ($event) => editingAppKey.value = null)
                        }, " 取消 ")
                      ]),
                      createBaseVNode("div", _hoisted_46, [
                        (openBlock(true), createElementBlock(Fragment, null, renderList(unref(CATEGORY_LIST), (cat) => {
                          return openBlock(), createElementBlock("button", {
                            key: cat.id,
                            type: "button",
                            class: "rounded px-2 py-0.5 text-[11px] font-medium transition hover:opacity-85",
                            style: normalizeStyle({ background: cat.badgeBg, color: cat.color }),
                            onClick: ($event) => handleReclassifyApp(app.appName, cat.id)
                          }, toDisplayString(cat.label), 13, _hoisted_47);
                        }), 128))
                      ])
                    ])) : createCommentVNode("", true)
                  ]);
                }), 128))
              ]))
            ])
          ]),
          createBaseVNode("div", _hoisted_48, [
            _cache[13] || (_cache[13] = createBaseVNode("h3", {
              class: "text-xs font-semibold",
              style: { "color": "var(--color-text-primary)" }
            }, " 连续专注会话（≥ 10 分钟，允许 ≤ 60 秒短中断） ", -1)),
            !summary.value?.focusSessions.length ? (openBlock(), createElementBlock("div", _hoisted_49, " 今日暂未形成 ≥ 10 分钟的连续专注会话 ")) : (openBlock(), createElementBlock("div", _hoisted_50, [
              (openBlock(true), createElementBlock(Fragment, null, renderList(summary.value.focusSessions, (fs) => {
                return openBlock(), createElementBlock("div", {
                  key: fs.id,
                  class: "rounded-lg border px-3 py-2 text-xs",
                  style: { "background": "var(--color-bg-base)", "border-color": "var(--color-border-muted)" }
                }, [
                  createBaseVNode("div", _hoisted_51, toDisplayString(unref(formatClock)(fs.startAt)) + " - " + toDisplayString(unref(formatClock)(fs.endAt)), 1),
                  createBaseVNode("div", _hoisted_52, " 净专注 " + toDisplayString(unref(formatDuration)(fs.activeDurationSec)) + " · 短中断 " + toDisplayString(fs.interruptionCount) + " 次 ", 1)
                ]);
              }), 128))
            ]))
          ])
        ], 512), [
          [vShow, activeTab.value === "today"]
        ]),
        withDirectives(createVNode(_sfc_main$3, {
          active: activeTab.value === "trends",
          onSelectDate: handleSelectDate
        }, null, 8, ["active"]), [
          [vShow, activeTab.value === "trends"]
        ]),
        withDirectives(createVNode(_sfc_main$2, { date: selectedDate.value }, null, 8, ["date"]), [
          [vShow, activeTab.value === "ai"]
        ]),
        withDirectives(createVNode(_sfc_main$1, { onUpdated: loadAll }, null, 512), [
          [vShow, activeTab.value === "rules"]
        ])
      ]);
    };
  }
});
export {
  _sfc_main as default
};
