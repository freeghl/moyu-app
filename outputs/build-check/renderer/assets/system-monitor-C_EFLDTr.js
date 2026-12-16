import { d as defineComponent, K as useTabStore, X as useSettingsStore, w as watch, o as onMounted, y as onBeforeUnmount, c as createElementBlock, b as createBaseVNode, i as createTextVNode, L as normalizeClass, g as createCommentVNode, t as toDisplayString, F as Fragment, r as renderList, n as normalizeStyle, e as withDirectives, v as vModelText, f as unref, m as ref, q as computed, s as openBlock, _ as _export_sfc } from "./index-DaUCWykx.js";
const _hoisted_1 = { class: "monitor-wrap" };
const _hoisted_2 = {
  class: "monitor-header",
  "data-enter": ""
};
const _hoisted_3 = { class: "monitor-actions" };
const _hoisted_4 = ["aria-checked", "disabled"];
const _hoisted_5 = {
  key: 0,
  class: "switch-interval"
};
const _hoisted_6 = ["disabled"];
const _hoisted_7 = {
  class: "host-strip",
  "aria-label": "主机信息"
};
const _hoisted_8 = { class: "truncate" };
const _hoisted_9 = { class: "mono" };
const _hoisted_10 = {
  key: 0,
  class: "state-card state-card--error",
  role: "alert"
};
const _hoisted_11 = {
  key: 1,
  class: "loading-grid",
  role: "status",
  "aria-label": "正在读取系统数据"
};
const _hoisted_12 = {
  key: 0,
  class: "error-row",
  role: "alert"
};
const _hoisted_13 = {
  class: "monitor-section",
  "aria-labelledby": "resource-heading"
};
const _hoisted_14 = { class: "section-heading" };
const _hoisted_15 = { class: "resource-grid" };
const _hoisted_16 = { class: "metric-card metric-card--cpu" };
const _hoisted_17 = { class: "card-heading" };
const _hoisted_18 = { class: "data-badge" };
const _hoisted_19 = { class: "cpu-body" };
const _hoisted_20 = ["aria-label"];
const _hoisted_21 = { class: "cpu-details" };
const _hoisted_22 = { class: "cpu-numbers" };
const _hoisted_23 = {
  class: "core-grid",
  "aria-label": "各核心负载"
};
const _hoisted_24 = ["title"];
const _hoisted_25 = { class: "trend-row" };
const _hoisted_26 = { class: "trend-copy" };
const _hoisted_27 = {
  class: "trend-chart",
  viewBox: "0 0 320 58",
  preserveAspectRatio: "none",
  "aria-hidden": "true"
};
const _hoisted_28 = ["points"];
const _hoisted_29 = { class: "card-foot" };
const _hoisted_30 = { key: 0 };
const _hoisted_31 = { key: 1 };
const _hoisted_32 = { class: "metric-card" };
const _hoisted_33 = { class: "card-heading" };
const _hoisted_34 = { class: "data-badge" };
const _hoisted_35 = ["aria-valuenow"];
const _hoisted_36 = { class: "metric-list" };
const _hoisted_37 = {
  key: 0,
  class: "swap-row"
};
const _hoisted_38 = { class: "progress-track progress-track--slim" };
const _hoisted_39 = { class: "metric-card" };
const _hoisted_40 = { class: "card-heading" };
const _hoisted_41 = { class: "data-badge" };
const _hoisted_42 = { class: "disk-list" };
const _hoisted_43 = { class: "disk-item__head" };
const _hoisted_44 = ["title"];
const _hoisted_45 = { class: "progress-track progress-track--slim" };
const _hoisted_46 = { class: "disk-item__meta" };
const _hoisted_47 = {
  key: 0,
  class: "empty-copy"
};
const _hoisted_48 = { class: "metric-card metric-card--network" };
const _hoisted_49 = { class: "card-heading" };
const _hoisted_50 = { class: "data-badge" };
const _hoisted_51 = { class: "network-summary" };
const _hoisted_52 = { class: "network-total" };
const _hoisted_53 = { class: "network-chart" };
const _hoisted_54 = {
  viewBox: "0 0 640 74",
  preserveAspectRatio: "none",
  "aria-hidden": "true"
};
const _hoisted_55 = ["points"];
const _hoisted_56 = ["points"];
const _hoisted_57 = { class: "network-interfaces" };
const _hoisted_58 = {
  class: "monitor-section",
  "aria-labelledby": "process-heading"
};
const _hoisted_59 = { class: "section-heading" };
const _hoisted_60 = { class: "section-meta" };
const _hoisted_61 = { class: "process-panel" };
const _hoisted_62 = { class: "process-toolbar" };
const _hoisted_63 = { class: "search-field" };
const _hoisted_64 = { class: "process-table-wrap" };
const _hoisted_65 = { class: "process-table" };
const _hoisted_66 = { scope: "col" };
const _hoisted_67 = ["aria-sort"];
const _hoisted_68 = ["aria-sort"];
const _hoisted_69 = ["aria-sort"];
const _hoisted_70 = { class: "process-name" };
const _hoisted_71 = { class: "process-icon" };
const _hoisted_72 = ["title"];
const _hoisted_73 = { class: "mono" };
const _hoisted_74 = { class: "table-meter" };
const _hoisted_75 = { class: "table-meter" };
const _hoisted_76 = { class: "mono" };
const _hoisted_77 = { class: "td-action" };
const _hoisted_78 = {
  key: 0,
  class: "kill-actions"
};
const _hoisted_79 = ["disabled", "onClick"];
const _hoisted_80 = ["disabled"];
const _hoisted_81 = ["disabled", "onClick"];
const _hoisted_82 = { key: 0 };
const _hoisted_83 = {
  colspan: "7",
  class: "table-empty"
};
const _hoisted_84 = {
  class: "monitor-section",
  "aria-labelledby": "hardware-heading"
};
const _hoisted_85 = { class: "section-heading" };
const _hoisted_86 = { class: "section-meta" };
const _hoisted_87 = { class: "hardware-grid" };
const _hoisted_88 = { class: "hardware-card hardware-card--wide" };
const _hoisted_89 = { class: "hardware-title" };
const _hoisted_90 = { class: "hardware-list" };
const _hoisted_91 = { class: "hardware-card" };
const _hoisted_92 = { class: "hardware-title" };
const _hoisted_93 = { class: "hardware-list" };
const _hoisted_94 = { class: "hardware-card" };
const _hoisted_95 = { class: "hardware-title" };
const _hoisted_96 = { class: "hardware-list" };
const _hoisted_97 = { key: 0 };
const _hoisted_98 = { class: "hardware-card" };
const _hoisted_99 = { class: "hardware-title" };
const _hoisted_100 = { class: "hardware-list" };
const _hoisted_101 = { key: 0 };
const _hoisted_102 = { class: "hardware-card" };
const _hoisted_103 = { class: "hardware-title" };
const _hoisted_104 = { class: "hardware-list hardware-list--network" };
const _hoisted_105 = { key: 0 };
const _hoisted_106 = { class: "hardware-card" };
const _hoisted_107 = { class: "hardware-title" };
const _hoisted_108 = { class: "hardware-list" };
const _hoisted_109 = { key: 0 };
const _hoisted_110 = { key: 0 };
const _hoisted_111 = { class: "monitor-footer" };
const _hoisted_112 = { class: "mono" };
const AUTO_REFRESH_INTERVAL = 3e3;
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "index",
  setup(__props) {
    const tabStore = useTabStore();
    const settingsStore = useSettingsStore();
    const snapshot = ref(null);
    const metrics = ref(null);
    const processSnapshot = ref(null);
    const snapshotError = ref("");
    const metricsError = ref("");
    const processError = ref("");
    const loadingSnapshot = ref(true);
    const loadingMetrics = ref(false);
    const loadingProcesses = ref(false);
    const refreshingAll = ref(false);
    const autoRefresh = ref(false);
    const processQuery = ref("");
    const processSortKey = ref("pcpu");
    const processSortDirection = ref("desc");
    const cpuHistory = ref([]);
    const networkHistory = ref([]);
    const confirmingPid = ref(null);
    const killingPid = ref(null);
    const killFeedback = ref(null);
    let disposed = false;
    let autoRefreshTimer = null;
    let confirmTimer = null;
    let feedbackTimer = null;
    const apiAvailable = computed(() => Boolean(window.api?.system));
    const isActive = computed(() => tabStore.activeTab?.toolId === "system-monitor");
    const cpuLoad = computed(() => metrics.value?.cpu.currentLoad ?? 0);
    const memoryPercent = computed(() => {
      if (!metrics.value || metrics.value.memory.total === 0) return 0;
      return metrics.value.memory.used / metrics.value.memory.total * 100;
    });
    const diskPercent = computed(() => {
      if (!metrics.value?.disks.length) return 0;
      const totalSize = metrics.value.disks.reduce((sum, disk) => sum + disk.size, 0);
      const totalUsed = metrics.value.disks.reduce((sum, disk) => sum + disk.used, 0);
      return totalSize > 0 ? totalUsed / totalSize * 100 : 0;
    });
    const visibleNetwork = computed(() => {
      const network = metrics.value?.network ?? [];
      const active = network.filter((item) => item.operstate === "up");
      return active.length ? active : network;
    });
    const hasActiveNetwork = computed(() => visibleNetwork.value.some((item) => item.operstate === "up"));
    const networkTotals = computed(
      () => visibleNetwork.value.reduce(
        (totals, item) => ({
          rx: totals.rx + (item.rxSec ?? 0),
          tx: totals.tx + (item.txSec ?? 0)
        }),
        { rx: 0, tx: 0 }
      )
    );
    const networkChartMax = computed(
      () => Math.max(1, ...networkHistory.value.flatMap((point) => [point.rx, point.tx]))
    );
    const cpuChartPoints = computed(
      () => chartPoints(cpuHistory.value.length ? cpuHistory.value : [0, 0], 100, 320, 58)
    );
    const networkRxPoints = computed(
      () => chartPoints(networkHistory.value.map((point) => point.rx), networkChartMax.value, 640, 74)
    );
    const networkTxPoints = computed(
      () => chartPoints(networkHistory.value.map((point) => point.tx), networkChartMax.value, 640, 74)
    );
    const lastUpdated = computed(() => metrics.value ? formatTime(metrics.value.capturedAt) : "等待数据");
    const uptimeText = computed(() => {
      if (!snapshot.value) return "--";
      const elapsed = Math.max(0, (Date.now() - new Date(snapshot.value.capturedAt).getTime()) / 1e3);
      return formatUptime(snapshot.value.host.uptime + elapsed);
    });
    const cpuTone = computed(() => loadTone(cpuLoad.value));
    const memoryTone = computed(() => loadTone(memoryPercent.value));
    const diskTone = computed(() => loadTone(diskPercent.value));
    const filteredProcesses = computed(() => {
      const query = processQuery.value.trim().toLowerCase();
      const list = processSnapshot.value?.processes ?? [];
      const filtered = query ? list.filter((process) => process.name.toLowerCase().includes(query) || String(process.pid).includes(query)) : list;
      return [...filtered].sort((a, b) => {
        const direction = processSortDirection.value === "asc" ? 1 : -1;
        if (processSortKey.value === "name") return a.name.localeCompare(b.name, "zh-CN") * direction;
        return (a[processSortKey.value] - b[processSortKey.value]) * direction;
      });
    });
    const visibleProcesses = computed(() => filteredProcesses.value);
    function formatBytes(bytes, decimals = 1) {
      if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
      const units = ["B", "KB", "MB", "GB", "TB", "PB"];
      const index2 = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
      const value = bytes / 1024 ** index2;
      return `${value.toFixed(index2 === 0 ? 0 : decimals)} ${units[index2]}`;
    }
    function formatRate(bytesPerSecond) {
      if (bytesPerSecond === null) return "--";
      return `${formatBytes(bytesPerSecond)}/s`;
    }
    function formatUptime(seconds) {
      const days = Math.floor(seconds / 86400);
      const hours = Math.floor(seconds % 86400 / 3600);
      const minutes = Math.floor(seconds % 3600 / 60);
      if (days > 0) return `${days} 天 ${hours} 小时`;
      if (hours > 0) return `${hours} 小时 ${minutes} 分`;
      return `${Math.max(1, minutes)} 分钟`;
    }
    function formatTime(value) {
      return new Intl.DateTimeFormat("zh-CN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      }).format(new Date(value));
    }
    function formatFrequency(value) {
      if (!value) return "--";
      return value >= 1e3 ? `${(value / 1e3).toFixed(2)} GHz` : `${Math.round(value)} MHz`;
    }
    function formatCache(value) {
      if (!value) return "--";
      return value >= 1024 ? `${(value / 1024).toFixed(1)} MB` : `${Math.round(value)} KB`;
    }
    function formatBatteryTime(minutes) {
      if (minutes < 0) return "计算中";
      const hours = Math.floor(minutes / 60);
      const rest = Math.round(minutes % 60);
      return hours > 0 ? `${hours} 小时 ${rest} 分` : `${rest} 分钟`;
    }
    function formatMac(value) {
      return value && !/^(?:00:){5}00$/i.test(value) ? value : "无 MAC";
    }
    function storageType(value) {
      const labels = {
        disk: "磁盘",
        hdd: "机械硬盘",
        ssd: "固态硬盘",
        nvme: "NVMe 固态硬盘"
      };
      return labels[value.toLowerCase()] ?? (value || "存储设备");
    }
    function formatPercent(value) {
      return `${Math.max(0, Math.min(100, value)).toFixed(1)}%`;
    }
    function chartPoints(values, max, width, height) {
      const source = values.length > 1 ? values : [values[0] ?? 0, values[0] ?? 0];
      return source.map((value, index2) => {
        const x = index2 / (source.length - 1) * width;
        const y = height - Math.max(0, Math.min(max, value)) / max * (height - 6) - 3;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(" ");
    }
    function loadTone(value) {
      if (value >= 90) return "var(--p-danger)";
      if (value >= 70) return "var(--p-warning)";
      return "var(--p-accent)";
    }
    function processState(state) {
      const normalized = state.trim().toLowerCase();
      const states = {
        r: "运行",
        s: "睡眠",
        d: "等待",
        z: "僵尸",
        t: "停止",
        i: "空闲",
        w: "等待",
        l: "锁定",
        running: "运行",
        sleeping: "睡眠",
        stopped: "停止",
        unknown: "未知"
      };
      return states[normalized] ?? (state.trim() || "未知");
    }
    function toggleSort(key) {
      if (processSortKey.value === key) {
        processSortDirection.value = processSortDirection.value === "asc" ? "desc" : "asc";
        return;
      }
      processSortKey.value = key;
      processSortDirection.value = key === "name" ? "asc" : "desc";
    }
    async function loadSnapshot() {
      if (!window.api?.system || loadingSnapshot.value && snapshot.value) return;
      loadingSnapshot.value = true;
      snapshotError.value = "";
      try {
        snapshot.value = await window.api.system.getSnapshot();
      } catch (error) {
        snapshotError.value = error instanceof Error ? error.message : "无法读取硬件配置";
      } finally {
        loadingSnapshot.value = false;
      }
    }
    async function refreshMetrics() {
      if (!window.api?.system || loadingMetrics.value) return;
      loadingMetrics.value = true;
      metricsError.value = "";
      try {
        const next = await window.api.system.getMetrics();
        if (disposed || !isActive.value || document.hidden) return;
        metrics.value = next;
        cpuHistory.value = [...cpuHistory.value.slice(-39), next.cpu.currentLoad];
        const totals = next.network.filter((item) => item.operstate === "up").reduce(
          (sum, item) => ({
            rx: sum.rx + (item.rxSec ?? 0),
            tx: sum.tx + (item.txSec ?? 0)
          }),
          { rx: 0, tx: 0 }
        );
        networkHistory.value = [...networkHistory.value.slice(-39), totals];
      } catch (error) {
        metricsError.value = error instanceof Error ? error.message : "无法读取实时资源数据";
      } finally {
        loadingMetrics.value = false;
      }
    }
    async function refreshProcesses() {
      if (!window.api?.system || loadingProcesses.value) return;
      loadingProcesses.value = true;
      processError.value = "";
      try {
        const next = await window.api.system.getProcesses();
        if (!disposed && isActive.value && !document.hidden) processSnapshot.value = next;
      } catch (error) {
        processError.value = error instanceof Error ? error.message : "无法读取进程列表";
      } finally {
        loadingProcesses.value = false;
      }
    }
    async function refreshAll() {
      if (!apiAvailable.value) {
        snapshotError.value = "系统数据仅在桌面应用中可用";
        loadingSnapshot.value = false;
        return;
      }
      if (refreshingAll.value) return;
      refreshingAll.value = true;
      try {
        await Promise.all([
          snapshot.value ? Promise.resolve() : loadSnapshot(),
          refreshMetrics(),
          refreshProcesses()
        ]);
      } finally {
        refreshingAll.value = false;
        if (autoRefresh.value) scheduleAutoRefresh();
      }
    }
    function clearAutoRefreshTimer() {
      if (autoRefreshTimer) {
        clearTimeout(autoRefreshTimer);
        autoRefreshTimer = null;
      }
    }
    function scheduleAutoRefresh() {
      clearAutoRefreshTimer();
      if (disposed || !autoRefresh.value || !apiAvailable.value || !isActive.value || document.hidden) return;
      autoRefreshTimer = setTimeout(() => {
        autoRefreshTimer = null;
        void runAutoRefreshTick();
      }, AUTO_REFRESH_INTERVAL);
    }
    async function runAutoRefreshTick() {
      if (disposed || !autoRefresh.value || !apiAvailable.value || !isActive.value || document.hidden) return;
      if (!refreshingAll.value) {
        await Promise.all([
          snapshot.value ? Promise.resolve() : loadSnapshot(),
          refreshMetrics(),
          refreshProcesses()
        ]);
      }
      scheduleAutoRefresh();
    }
    function toggleAutoRefresh() {
      if (!apiAvailable.value) return;
      autoRefresh.value = !autoRefresh.value;
    }
    function handleVisibilityChange() {
      if (document.hidden) {
        clearAutoRefreshTimer();
        return;
      }
      if (autoRefresh.value && isActive.value) {
        void runAutoRefreshTick();
      }
    }
    function showKillFeedback(type, text) {
      if (feedbackTimer) clearTimeout(feedbackTimer);
      killFeedback.value = { type, text };
      feedbackTimer = setTimeout(() => {
        killFeedback.value = null;
        feedbackTimer = null;
      }, 4e3);
    }
    function requestKill(pid) {
      if (killingPid.value !== null) return;
      if (confirmTimer) clearTimeout(confirmTimer);
      confirmingPid.value = pid;
      confirmTimer = setTimeout(() => {
        if (confirmingPid.value === pid) confirmingPid.value = null;
        confirmTimer = null;
      }, 4e3);
    }
    function cancelKill() {
      if (confirmTimer) {
        clearTimeout(confirmTimer);
        confirmTimer = null;
      }
      confirmingPid.value = null;
    }
    async function confirmKill(process) {
      if (!window.api?.system || killingPid.value !== null) return;
      if (confirmTimer) {
        clearTimeout(confirmTimer);
        confirmTimer = null;
      }
      killingPid.value = process.pid;
      try {
        const result = await window.api.system.killProcess(process.pid);
        if (result.success) {
          if (processSnapshot.value) {
            processSnapshot.value = {
              ...processSnapshot.value,
              total: Math.max(0, processSnapshot.value.total - 1),
              processes: processSnapshot.value.processes.filter((item) => item.pid !== process.pid)
            };
          }
          showKillFeedback("success", `已结束进程 ${process.name} (PID ${process.pid})`);
          void refreshProcesses();
        } else {
          showKillFeedback("error", result.message || `无法结束进程 ${process.name} (PID ${process.pid})`);
        }
      } catch (error) {
        showKillFeedback("error", error instanceof Error ? error.message : "结束进程失败");
      } finally {
        killingPid.value = null;
        confirmingPid.value = null;
      }
    }
    watch(autoRefresh, (enabled) => {
      if (enabled) {
        void runAutoRefreshTick();
      } else {
        clearAutoRefreshTimer();
      }
    });
    watch(isActive, (active) => {
      if (active && autoRefresh.value && !document.hidden) {
        void runAutoRefreshTick();
      } else if (!active) {
        clearAutoRefreshTimer();
      }
    });
    onMounted(() => {
      document.addEventListener("visibilitychange", handleVisibilityChange);
      void refreshAll();
    });
    onBeforeUnmount(() => {
      disposed = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearAutoRefreshTimer();
      if (confirmTimer) clearTimeout(confirmTimer);
      if (feedbackTimer) clearTimeout(feedbackTimer);
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", {
        class: normalizeClass(["system-monitor", { "is-translucent": unref(settingsStore).hasBackground }]),
        "data-type": "software"
      }, [
        createBaseVNode("div", _hoisted_1, [
          createBaseVNode("header", _hoisted_2, [
            _cache[9] || (_cache[9] = createBaseVNode("div", { class: "monitor-title" }, [
              createBaseVNode("div", { class: "eyebrow" }, [
                createBaseVNode("span", { class: "live-dot" }),
                createTextVNode("本机系统监控")
              ]),
              createBaseVNode("h1", null, "系统资源，一目了然。"),
              createBaseVNode("p", null, "按需查看硬件配置、资源占用与进程性能。")
            ], -1)),
            createBaseVNode("div", _hoisted_3, [
              createBaseVNode("button", {
                class: normalizeClass(["auto-refresh-toggle", { "is-active": autoRefresh.value }]),
                type: "button",
                role: "switch",
                "aria-checked": autoRefresh.value,
                disabled: !apiAvailable.value,
                onClick: toggleAutoRefresh
              }, [
                _cache[6] || (_cache[6] = createBaseVNode("span", {
                  class: "switch-track",
                  "aria-hidden": "true"
                }, [
                  createBaseVNode("span", { class: "switch-thumb" })
                ], -1)),
                _cache[7] || (_cache[7] = createBaseVNode("span", null, "自动刷新", -1)),
                autoRefresh.value ? (openBlock(), createElementBlock("span", _hoisted_5, "3s")) : createCommentVNode("", true)
              ], 10, _hoisted_4),
              createBaseVNode("button", {
                class: "primary-action",
                type: "button",
                disabled: !apiAvailable.value || refreshingAll.value || loadingMetrics.value || loadingProcesses.value,
                onClick: refreshAll
              }, [
                (openBlock(), createElementBlock("svg", {
                  class: normalizeClass(["refresh-icon", { spinning: refreshingAll.value || loadingMetrics.value }]),
                  viewBox: "0 0 24 24",
                  fill: "none",
                  "aria-hidden": "true"
                }, [..._cache[8] || (_cache[8] = [
                  createBaseVNode("path", {
                    d: "M20 6v5h-5M4 18v-5h5",
                    stroke: "currentColor",
                    "stroke-width": "1.8",
                    "stroke-linecap": "round",
                    "stroke-linejoin": "round"
                  }, null, -1),
                  createBaseVNode("path", {
                    d: "M6.1 8.2A7 7 0 0 1 18.8 10M5.2 14a7 7 0 0 0 12.7 1.8",
                    stroke: "currentColor",
                    "stroke-width": "1.8",
                    "stroke-linecap": "round"
                  }, null, -1)
                ])], 2)),
                createTextVNode(" " + toDisplayString(refreshingAll.value ? "正在刷新…" : "刷新系统数据"), 1)
              ], 8, _hoisted_6)
            ])
          ]),
          createBaseVNode("section", _hoisted_7, [
            createBaseVNode("div", null, [
              _cache[10] || (_cache[10] = createBaseVNode("span", { class: "host-label" }, "主机", -1)),
              createBaseVNode("strong", null, toDisplayString(snapshot.value?.host.hostname || "读取中"), 1)
            ]),
            createBaseVNode("div", null, [
              _cache[11] || (_cache[11] = createBaseVNode("span", { class: "host-label" }, "系统", -1)),
              createBaseVNode("strong", null, toDisplayString(snapshot.value?.host.osVersion || snapshot.value?.host.platformLabel || "读取中"), 1)
            ]),
            createBaseVNode("div", null, [
              _cache[12] || (_cache[12] = createBaseVNode("span", { class: "host-label" }, "处理器", -1)),
              createBaseVNode("strong", _hoisted_8, toDisplayString(snapshot.value?.cpu.brand || "读取中"), 1)
            ]),
            createBaseVNode("div", null, [
              _cache[13] || (_cache[13] = createBaseVNode("span", { class: "host-label" }, "运行时间", -1)),
              createBaseVNode("strong", null, toDisplayString(uptimeText.value), 1)
            ]),
            createBaseVNode("div", null, [
              _cache[14] || (_cache[14] = createBaseVNode("span", { class: "host-label" }, "最后更新", -1)),
              createBaseVNode("strong", _hoisted_9, toDisplayString(lastUpdated.value), 1)
            ])
          ]),
          !apiAvailable.value || snapshotError.value && !snapshot.value && !metrics.value ? (openBlock(), createElementBlock("div", _hoisted_10, [
            createBaseVNode("div", null, [
              _cache[15] || (_cache[15] = createBaseVNode("h2", null, "系统数据不可用", -1)),
              createBaseVNode("p", null, toDisplayString(snapshotError.value), 1)
            ]),
            createBaseVNode("button", {
              class: "secondary-action",
              type: "button",
              onClick: refreshAll
            }, "重新读取系统数据")
          ])) : loadingSnapshot.value && !snapshot.value && !metrics.value ? (openBlock(), createElementBlock("div", _hoisted_11, [
            (openBlock(), createElementBlock(Fragment, null, renderList(4, (item) => {
              return createBaseVNode("div", {
                key: item,
                class: "loading-card"
              }, [..._cache[16] || (_cache[16] = [
                createBaseVNode("span", null, null, -1),
                createBaseVNode("span", null, null, -1),
                createBaseVNode("span", null, null, -1)
              ])]);
            }), 64))
          ])) : (openBlock(), createElementBlock(Fragment, { key: 2 }, [
            snapshotError.value || metricsError.value || processError.value ? (openBlock(), createElementBlock("div", _hoisted_12, [
              createBaseVNode("span", null, toDisplayString(snapshotError.value || metricsError.value || processError.value), 1),
              createBaseVNode("button", {
                type: "button",
                onClick: refreshAll
              }, "重试")
            ])) : createCommentVNode("", true),
            createBaseVNode("section", _hoisted_13, [
              createBaseVNode("div", _hoisted_14, [
                _cache[18] || (_cache[18] = createBaseVNode("div", null, [
                  createBaseVNode("span", { class: "section-index" }, "01"),
                  createBaseVNode("h2", { id: "resource-heading" }, "资源占用")
                ], -1)),
                createBaseVNode("span", {
                  class: normalizeClass(["section-status", { "is-live": autoRefresh.value }])
                }, [
                  _cache[17] || (_cache[17] = createBaseVNode("span", { class: "live-dot" }, null, -1)),
                  createTextVNode(" " + toDisplayString(autoRefresh.value ? "自动刷新中 · 3s" : "手动刷新模式"), 1)
                ], 2)
              ]),
              createBaseVNode("div", _hoisted_15, [
                createBaseVNode("article", _hoisted_16, [
                  createBaseVNode("div", _hoisted_17, [
                    _cache[19] || (_cache[19] = createBaseVNode("div", null, [
                      createBaseVNode("span", { class: "card-kicker" }, "CPU"),
                      createBaseVNode("h3", null, "处理器负载")
                    ], -1)),
                    createBaseVNode("span", _hoisted_18, toDisplayString(metrics.value?.cpu.speed ? formatFrequency(metrics.value.cpu.speed) : "--"), 1)
                  ]),
                  createBaseVNode("div", _hoisted_19, [
                    createBaseVNode("div", {
                      class: "load-ring",
                      style: normalizeStyle({ "--load": `${cpuLoad.value}%`, "--tone": cpuTone.value }),
                      role: "img",
                      "aria-label": `CPU 负载 ${formatPercent(cpuLoad.value)}`
                    }, [
                      createBaseVNode("div", null, [
                        createBaseVNode("strong", null, [
                          createTextVNode(toDisplayString(cpuLoad.value.toFixed(0)), 1),
                          _cache[20] || (_cache[20] = createBaseVNode("small", null, "%", -1))
                        ]),
                        _cache[21] || (_cache[21] = createBaseVNode("span", null, "总负载", -1))
                      ])
                    ], 12, _hoisted_20),
                    createBaseVNode("div", _hoisted_21, [
                      createBaseVNode("div", _hoisted_22, [
                        createBaseVNode("div", null, [
                          _cache[22] || (_cache[22] = createBaseVNode("span", null, "用户", -1)),
                          createBaseVNode("strong", null, toDisplayString((metrics.value?.cpu.currentLoadUser ?? 0).toFixed(1)) + "%", 1)
                        ]),
                        createBaseVNode("div", null, [
                          _cache[23] || (_cache[23] = createBaseVNode("span", null, "系统", -1)),
                          createBaseVNode("strong", null, toDisplayString((metrics.value?.cpu.currentLoadSystem ?? 0).toFixed(1)) + "%", 1)
                        ]),
                        createBaseVNode("div", null, [
                          _cache[24] || (_cache[24] = createBaseVNode("span", null, "空闲", -1)),
                          createBaseVNode("strong", null, toDisplayString((metrics.value?.cpu.currentLoadIdle ?? 0).toFixed(1)) + "%", 1)
                        ])
                      ]),
                      createBaseVNode("div", _hoisted_23, [
                        (openBlock(true), createElementBlock(Fragment, null, renderList(metrics.value?.cpu.cores ?? [], (core) => {
                          return openBlock(), createElementBlock("div", {
                            key: core.index,
                            class: "core-cell",
                            style: normalizeStyle({ "--core-load": `${Math.max(8, core.load)}%`, "--core-tone": loadTone(core.load) }),
                            title: `核心 ${core.index + 1}：${formatPercent(core.load)}`
                          }, [
                            createBaseVNode("span", null, toDisplayString(String(core.index + 1).padStart(2, "0")), 1)
                          ], 12, _hoisted_24);
                        }), 128))
                      ])
                    ])
                  ]),
                  createBaseVNode("div", _hoisted_25, [
                    createBaseVNode("div", _hoisted_26, [
                      createBaseVNode("span", null, "最近 " + toDisplayString(cpuHistory.value.length) + " 次采样", 1),
                      createBaseVNode("strong", {
                        style: normalizeStyle({ color: cpuTone.value })
                      }, toDisplayString(formatPercent(cpuLoad.value)), 5)
                    ]),
                    (openBlock(), createElementBlock("svg", _hoisted_27, [
                      _cache[25] || (_cache[25] = createBaseVNode("path", {
                        d: "M0 29H320",
                        class: "chart-grid-line"
                      }, null, -1)),
                      createBaseVNode("polyline", {
                        points: cpuChartPoints.value,
                        style: normalizeStyle({ stroke: cpuTone.value })
                      }, null, 12, _hoisted_28)
                    ]))
                  ]),
                  createBaseVNode("div", _hoisted_29, [
                    createBaseVNode("span", null, toDisplayString(snapshot.value?.cpu.physicalCores ?? "--") + " 核 / " + toDisplayString(snapshot.value?.cpu.cores ?? "--") + " 线程", 1),
                    metrics.value?.cpu.temperature ? (openBlock(), createElementBlock("span", _hoisted_30, "温度 " + toDisplayString(metrics.value.cpu.temperature.main.toFixed(0)) + "°C", 1)) : (openBlock(), createElementBlock("span", _hoisted_31, "温度不可用"))
                  ])
                ]),
                createBaseVNode("article", _hoisted_32, [
                  createBaseVNode("div", _hoisted_33, [
                    _cache[26] || (_cache[26] = createBaseVNode("div", null, [
                      createBaseVNode("span", { class: "card-kicker" }, "MEMORY"),
                      createBaseVNode("h3", null, "内存占用")
                    ], -1)),
                    createBaseVNode("span", _hoisted_34, toDisplayString(snapshot.value ? formatBytes(snapshot.value.memoryTotal, 0) : "--"), 1)
                  ]),
                  createBaseVNode("div", {
                    class: "big-reading",
                    style: normalizeStyle({ color: memoryTone.value })
                  }, [
                    createBaseVNode("strong", null, [
                      createTextVNode(toDisplayString(metrics.value ? memoryPercent.value.toFixed(0) : "--"), 1),
                      _cache[27] || (_cache[27] = createBaseVNode("small", null, "%", -1))
                    ]),
                    createBaseVNode("span", null, toDisplayString(metrics.value ? `${formatBytes(metrics.value.memory.used)} 已用` : "等待数据"), 1)
                  ], 4),
                  createBaseVNode("div", {
                    class: "progress-track",
                    role: "progressbar",
                    "aria-label": "内存占用",
                    "aria-valuenow": Math.round(memoryPercent.value),
                    "aria-valuemin": "0",
                    "aria-valuemax": "100"
                  }, [
                    createBaseVNode("span", {
                      style: normalizeStyle({ width: `${memoryPercent.value}%`, background: memoryTone.value })
                    }, null, 4)
                  ], 8, _hoisted_35),
                  createBaseVNode("dl", _hoisted_36, [
                    createBaseVNode("div", null, [
                      _cache[28] || (_cache[28] = createBaseVNode("dt", null, "可用", -1)),
                      createBaseVNode("dd", null, toDisplayString(metrics.value ? formatBytes(metrics.value.memory.available) : "--"), 1)
                    ]),
                    createBaseVNode("div", null, [
                      _cache[29] || (_cache[29] = createBaseVNode("dt", null, "活跃", -1)),
                      createBaseVNode("dd", null, toDisplayString(metrics.value ? formatBytes(metrics.value.memory.active) : "--"), 1)
                    ]),
                    createBaseVNode("div", null, [
                      _cache[30] || (_cache[30] = createBaseVNode("dt", null, "交换空间", -1)),
                      createBaseVNode("dd", null, toDisplayString(metrics.value?.memory.swaptotal ? formatBytes(metrics.value.memory.swapused) : "未启用"), 1)
                    ])
                  ]),
                  metrics.value?.memory.swaptotal ? (openBlock(), createElementBlock("div", _hoisted_37, [
                    _cache[31] || (_cache[31] = createBaseVNode("span", null, "Swap", -1)),
                    createBaseVNode("div", _hoisted_38, [
                      createBaseVNode("span", {
                        style: normalizeStyle({ width: `${metrics.value.memory.swapused / metrics.value.memory.swaptotal * 100}%` })
                      }, null, 4)
                    ]),
                    createBaseVNode("strong", null, toDisplayString(formatPercent(metrics.value.memory.swapused / metrics.value.memory.swaptotal * 100)), 1)
                  ])) : createCommentVNode("", true)
                ]),
                createBaseVNode("article", _hoisted_39, [
                  createBaseVNode("div", _hoisted_40, [
                    _cache[32] || (_cache[32] = createBaseVNode("div", null, [
                      createBaseVNode("span", { class: "card-kicker" }, "STORAGE"),
                      createBaseVNode("h3", null, "磁盘空间")
                    ], -1)),
                    createBaseVNode("span", _hoisted_41, toDisplayString(metrics.value?.disks.length ?? 0) + " 个卷", 1)
                  ]),
                  createBaseVNode("div", {
                    class: "big-reading",
                    style: normalizeStyle({ color: diskTone.value })
                  }, [
                    createBaseVNode("strong", null, [
                      createTextVNode(toDisplayString(metrics.value ? diskPercent.value.toFixed(0) : "--"), 1),
                      _cache[33] || (_cache[33] = createBaseVNode("small", null, "%", -1))
                    ]),
                    _cache[34] || (_cache[34] = createBaseVNode("span", null, "整体已用", -1))
                  ], 4),
                  createBaseVNode("div", _hoisted_42, [
                    (openBlock(true), createElementBlock(Fragment, null, renderList(metrics.value?.disks ?? [], (disk) => {
                      return openBlock(), createElementBlock("div", {
                        key: disk.mount,
                        class: "disk-item"
                      }, [
                        createBaseVNode("div", _hoisted_43, [
                          createBaseVNode("span", {
                            title: disk.mount
                          }, toDisplayString(disk.mount), 9, _hoisted_44),
                          createBaseVNode("strong", null, toDisplayString(disk.use.toFixed(0)) + "%", 1)
                        ]),
                        createBaseVNode("div", _hoisted_45, [
                          createBaseVNode("span", {
                            style: normalizeStyle({ width: `${disk.use}%`, background: loadTone(disk.use) })
                          }, null, 4)
                        ]),
                        createBaseVNode("div", _hoisted_46, [
                          createBaseVNode("span", null, toDisplayString(formatBytes(disk.used)) + " / " + toDisplayString(formatBytes(disk.size, 0)), 1),
                          createBaseVNode("span", null, toDisplayString(disk.type || disk.fs), 1)
                        ])
                      ]);
                    }), 128)),
                    metrics.value && !metrics.value.disks.length ? (openBlock(), createElementBlock("p", _hoisted_47, "未检测到磁盘卷。")) : createCommentVNode("", true)
                  ])
                ]),
                createBaseVNode("article", _hoisted_48, [
                  createBaseVNode("div", _hoisted_49, [
                    _cache[35] || (_cache[35] = createBaseVNode("div", null, [
                      createBaseVNode("span", { class: "card-kicker" }, "NETWORK"),
                      createBaseVNode("h3", null, "网络吞吐")
                    ], -1)),
                    createBaseVNode("span", _hoisted_50, toDisplayString(visibleNetwork.value.length) + " " + toDisplayString(hasActiveNetwork.value ? "个活跃接口" : "个接口"), 1)
                  ]),
                  createBaseVNode("div", _hoisted_51, [
                    createBaseVNode("div", null, [
                      _cache[36] || (_cache[36] = createBaseVNode("span", { class: "network-dot network-dot--rx" }, null, -1)),
                      _cache[37] || (_cache[37] = createBaseVNode("small", null, "下载", -1)),
                      createBaseVNode("strong", null, toDisplayString(formatRate(networkTotals.value.rx)), 1)
                    ]),
                    createBaseVNode("div", null, [
                      _cache[38] || (_cache[38] = createBaseVNode("span", { class: "network-dot network-dot--tx" }, null, -1)),
                      _cache[39] || (_cache[39] = createBaseVNode("small", null, "上传", -1)),
                      createBaseVNode("strong", null, toDisplayString(formatRate(networkTotals.value.tx)), 1)
                    ]),
                    createBaseVNode("div", _hoisted_52, [
                      _cache[40] || (_cache[40] = createBaseVNode("small", null, "累计接收", -1)),
                      createBaseVNode("strong", null, toDisplayString(formatBytes(visibleNetwork.value.reduce((sum, item) => sum + item.rxBytes, 0), 0)), 1)
                    ])
                  ]),
                  createBaseVNode("div", _hoisted_53, [
                    (openBlock(), createElementBlock("svg", _hoisted_54, [
                      _cache[41] || (_cache[41] = createBaseVNode("path", {
                        d: "M0 18.5H640M0 37H640M0 55.5H640",
                        class: "chart-grid-line"
                      }, null, -1)),
                      createBaseVNode("polyline", {
                        points: networkRxPoints.value,
                        class: "network-line network-line--rx"
                      }, null, 8, _hoisted_55),
                      createBaseVNode("polyline", {
                        points: networkTxPoints.value,
                        class: "network-line network-line--tx"
                      }, null, 8, _hoisted_56)
                    ]))
                  ]),
                  createBaseVNode("div", _hoisted_57, [
                    (openBlock(true), createElementBlock(Fragment, null, renderList(visibleNetwork.value, (network) => {
                      return openBlock(), createElementBlock("div", {
                        key: network.iface,
                        class: "network-interface"
                      }, [
                        createBaseVNode("div", null, [
                          createBaseVNode("strong", null, toDisplayString(network.ifaceName), 1),
                          createBaseVNode("span", null, toDisplayString(network.operstate === "up" ? "已连接" : network.operstate), 1)
                        ]),
                        createBaseVNode("dl", null, [
                          createBaseVNode("div", null, [
                            _cache[42] || (_cache[42] = createBaseVNode("dt", null, "接收", -1)),
                            createBaseVNode("dd", null, toDisplayString(formatRate(network.rxSec)), 1)
                          ]),
                          createBaseVNode("div", null, [
                            _cache[43] || (_cache[43] = createBaseVNode("dt", null, "发送", -1)),
                            createBaseVNode("dd", null, toDisplayString(formatRate(network.txSec)), 1)
                          ])
                        ])
                      ]);
                    }), 128))
                  ])
                ])
              ])
            ]),
            createBaseVNode("section", _hoisted_58, [
              createBaseVNode("div", _hoisted_59, [
                _cache[44] || (_cache[44] = createBaseVNode("div", null, [
                  createBaseVNode("span", { class: "section-index" }, "02"),
                  createBaseVNode("h2", { id: "process-heading" }, "进程性能")
                ], -1)),
                createBaseVNode("span", _hoisted_60, toDisplayString(processQuery.value.trim() ? `匹配 ${visibleProcesses.value.length} / ${processSnapshot.value?.total ?? 0} 个进程` : `共 ${processSnapshot.value?.total ?? 0} 个进程`), 1)
              ]),
              createBaseVNode("div", _hoisted_61, [
                createBaseVNode("div", _hoisted_62, [
                  createBaseVNode("label", _hoisted_63, [
                    _cache[45] || (_cache[45] = createBaseVNode("span", { class: "sr-only" }, "搜索进程", -1)),
                    _cache[46] || (_cache[46] = createBaseVNode("svg", {
                      viewBox: "0 0 24 24",
                      fill: "none",
                      "aria-hidden": "true"
                    }, [
                      createBaseVNode("circle", {
                        cx: "10.5",
                        cy: "10.5",
                        r: "6.5",
                        stroke: "currentColor",
                        "stroke-width": "1.8"
                      }),
                      createBaseVNode("path", {
                        d: "m16 16 4.5 4.5",
                        stroke: "currentColor",
                        "stroke-width": "1.8",
                        "stroke-linecap": "round"
                      })
                    ], -1)),
                    withDirectives(createBaseVNode("input", {
                      "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => processQuery.value = $event),
                      type: "search",
                      placeholder: "搜索进程名称或 PID",
                      autocomplete: "off"
                    }, null, 512), [
                      [vModelText, processQuery.value]
                    ])
                  ]),
                  _cache[47] || (_cache[47] = createBaseVNode("div", { class: "process-legend" }, [
                    createBaseVNode("span", null, [
                      createBaseVNode("i", { class: "legend-dot legend-dot--cpu" }),
                      createTextVNode("CPU")
                    ]),
                    createBaseVNode("span", null, [
                      createBaseVNode("i", { class: "legend-dot legend-dot--memory" }),
                      createTextVNode("内存")
                    ])
                  ], -1))
                ]),
                killFeedback.value ? (openBlock(), createElementBlock("div", {
                  key: 0,
                  class: normalizeClass(["process-feedback", `process-feedback--${killFeedback.value.type}`]),
                  role: "status"
                }, [
                  createBaseVNode("span", null, toDisplayString(killFeedback.value.text), 1),
                  createBaseVNode("button", {
                    type: "button",
                    onClick: _cache[1] || (_cache[1] = ($event) => killFeedback.value = null)
                  }, "关闭")
                ], 2)) : createCommentVNode("", true),
                createBaseVNode("div", _hoisted_64, [
                  createBaseVNode("table", _hoisted_65, [
                    _cache[55] || (_cache[55] = createBaseVNode("caption", { class: "sr-only" }, "本机进程资源占用，点击列标题可排序", -1)),
                    createBaseVNode("thead", null, [
                      createBaseVNode("tr", null, [
                        createBaseVNode("th", _hoisted_66, [
                          createBaseVNode("button", {
                            type: "button",
                            onClick: _cache[2] || (_cache[2] = ($event) => toggleSort("name"))
                          }, [
                            _cache[48] || (_cache[48] = createTextVNode("进程名称", -1)),
                            createBaseVNode("span", {
                              class: normalizeClass({ sorted: processSortKey.value === "name" })
                            }, toDisplayString(processSortKey.value === "name" ? processSortDirection.value === "asc" ? "↑" : "↓" : "↕"), 3)
                          ])
                        ]),
                        _cache[52] || (_cache[52] = createBaseVNode("th", { scope: "col" }, "PID", -1)),
                        createBaseVNode("th", {
                          scope: "col",
                          "aria-sort": processSortKey.value === "pcpu" ? processSortDirection.value === "asc" ? "ascending" : "descending" : "none"
                        }, [
                          createBaseVNode("button", {
                            type: "button",
                            onClick: _cache[3] || (_cache[3] = ($event) => toggleSort("pcpu"))
                          }, [
                            _cache[49] || (_cache[49] = createTextVNode("CPU", -1)),
                            createBaseVNode("span", {
                              class: normalizeClass({ sorted: processSortKey.value === "pcpu" })
                            }, toDisplayString(processSortKey.value === "pcpu" ? processSortDirection.value === "asc" ? "↑" : "↓" : "↕"), 3)
                          ])
                        ], 8, _hoisted_67),
                        createBaseVNode("th", {
                          scope: "col",
                          "aria-sort": processSortKey.value === "pmem" ? processSortDirection.value === "asc" ? "ascending" : "descending" : "none"
                        }, [
                          createBaseVNode("button", {
                            type: "button",
                            onClick: _cache[4] || (_cache[4] = ($event) => toggleSort("pmem"))
                          }, [
                            _cache[50] || (_cache[50] = createTextVNode("内存", -1)),
                            createBaseVNode("span", {
                              class: normalizeClass({ sorted: processSortKey.value === "pmem" })
                            }, toDisplayString(processSortKey.value === "pmem" ? processSortDirection.value === "asc" ? "↑" : "↓" : "↕"), 3)
                          ])
                        ], 8, _hoisted_68),
                        createBaseVNode("th", {
                          scope: "col",
                          "aria-sort": processSortKey.value === "memRss" ? processSortDirection.value === "asc" ? "ascending" : "descending" : "none"
                        }, [
                          createBaseVNode("button", {
                            type: "button",
                            onClick: _cache[5] || (_cache[5] = ($event) => toggleSort("memRss"))
                          }, [
                            _cache[51] || (_cache[51] = createTextVNode("物理内存", -1)),
                            createBaseVNode("span", {
                              class: normalizeClass({ sorted: processSortKey.value === "memRss" })
                            }, toDisplayString(processSortKey.value === "memRss" ? processSortDirection.value === "asc" ? "↑" : "↓" : "↕"), 3)
                          ])
                        ], 8, _hoisted_69),
                        _cache[53] || (_cache[53] = createBaseVNode("th", { scope: "col" }, "状态", -1)),
                        _cache[54] || (_cache[54] = createBaseVNode("th", {
                          scope: "col",
                          class: "th-action"
                        }, "操作", -1))
                      ])
                    ]),
                    createBaseVNode("tbody", null, [
                      (openBlock(true), createElementBlock(Fragment, null, renderList(visibleProcesses.value, (process) => {
                        return openBlock(), createElementBlock("tr", {
                          key: process.pid
                        }, [
                          createBaseVNode("td", null, [
                            createBaseVNode("div", _hoisted_70, [
                              createBaseVNode("span", _hoisted_71, toDisplayString(process.name.slice(0, 1).toUpperCase()), 1),
                              createBaseVNode("strong", {
                                title: process.name
                              }, toDisplayString(process.name), 9, _hoisted_72)
                            ])
                          ]),
                          createBaseVNode("td", _hoisted_73, toDisplayString(process.pid), 1),
                          createBaseVNode("td", null, [
                            createBaseVNode("div", _hoisted_74, [
                              createBaseVNode("span", {
                                style: normalizeStyle({ width: `${Math.min(100, process.pcpu)}%`, background: "var(--p-accent)" })
                              }, null, 4),
                              createBaseVNode("strong", null, toDisplayString(process.pcpu.toFixed(1)) + "%", 1)
                            ])
                          ]),
                          createBaseVNode("td", null, [
                            createBaseVNode("div", _hoisted_75, [
                              createBaseVNode("span", {
                                style: normalizeStyle({ width: `${Math.min(100, process.pmem * 4)}%`, background: "var(--p-mint)" })
                              }, null, 4),
                              createBaseVNode("strong", null, toDisplayString(process.pmem.toFixed(1)) + "%", 1)
                            ])
                          ]),
                          createBaseVNode("td", _hoisted_76, toDisplayString(formatBytes(process.memRss)), 1),
                          createBaseVNode("td", null, [
                            createBaseVNode("span", {
                              class: normalizeClass(["state-pill", { "state-pill--running": process.state === "R" }])
                            }, toDisplayString(processState(process.state)), 3)
                          ]),
                          createBaseVNode("td", _hoisted_77, [
                            confirmingPid.value === process.pid ? (openBlock(), createElementBlock("div", _hoisted_78, [
                              createBaseVNode("button", {
                                class: "kill-btn kill-btn--confirm",
                                type: "button",
                                disabled: killingPid.value === process.pid,
                                onClick: ($event) => confirmKill(process)
                              }, toDisplayString(killingPid.value === process.pid ? "结束中…" : "确认"), 9, _hoisted_79),
                              createBaseVNode("button", {
                                class: "kill-btn kill-btn--cancel",
                                type: "button",
                                disabled: killingPid.value === process.pid,
                                onClick: cancelKill
                              }, "取消", 8, _hoisted_80)
                            ])) : (openBlock(), createElementBlock("button", {
                              key: 1,
                              class: "kill-btn",
                              type: "button",
                              disabled: killingPid.value !== null,
                              onClick: ($event) => requestKill(process.pid)
                            }, "结束", 8, _hoisted_81))
                          ])
                        ]);
                      }), 128)),
                      !visibleProcesses.value.length ? (openBlock(), createElementBlock("tr", _hoisted_82, [
                        createBaseVNode("td", _hoisted_83, toDisplayString(loadingProcesses.value ? "正在读取进程…" : processQuery.value ? "没有匹配的进程。" : "暂无进程数据。"), 1)
                      ])) : createCommentVNode("", true)
                    ])
                  ])
                ])
              ])
            ]),
            createBaseVNode("section", _hoisted_84, [
              createBaseVNode("div", _hoisted_85, [
                _cache[56] || (_cache[56] = createBaseVNode("div", null, [
                  createBaseVNode("span", { class: "section-index" }, "03"),
                  createBaseVNode("h2", { id: "hardware-heading" }, "硬件配置")
                ], -1)),
                createBaseVNode("span", _hoisted_86, toDisplayString(snapshot.value?.host.arch ?? "--") + " · " + toDisplayString(snapshot.value?.host.kernel ?? "--"), 1)
              ]),
              createBaseVNode("div", _hoisted_87, [
                createBaseVNode("article", _hoisted_88, [
                  createBaseVNode("div", _hoisted_89, [
                    _cache[57] || (_cache[57] = createBaseVNode("span", null, "处理器", -1)),
                    createBaseVNode("strong", null, toDisplayString(snapshot.value?.cpu.brand || "未知处理器"), 1)
                  ]),
                  createBaseVNode("dl", _hoisted_90, [
                    createBaseVNode("div", null, [
                      _cache[58] || (_cache[58] = createBaseVNode("dt", null, "制造商", -1)),
                      createBaseVNode("dd", null, toDisplayString(snapshot.value?.cpu.manufacturer || "--"), 1)
                    ]),
                    createBaseVNode("div", null, [
                      _cache[59] || (_cache[59] = createBaseVNode("dt", null, "架构", -1)),
                      createBaseVNode("dd", null, toDisplayString(snapshot.value?.cpu.family || "--"), 1)
                    ]),
                    createBaseVNode("div", null, [
                      _cache[60] || (_cache[60] = createBaseVNode("dt", null, "核心 / 线程", -1)),
                      createBaseVNode("dd", null, toDisplayString(snapshot.value?.cpu.physicalCores ?? "--") + " / " + toDisplayString(snapshot.value?.cpu.cores ?? "--"), 1)
                    ]),
                    createBaseVNode("div", null, [
                      _cache[61] || (_cache[61] = createBaseVNode("dt", null, "基础频率", -1)),
                      createBaseVNode("dd", null, toDisplayString(snapshot.value ? formatFrequency(snapshot.value.cpu.speed) : "--"), 1)
                    ]),
                    createBaseVNode("div", null, [
                      _cache[62] || (_cache[62] = createBaseVNode("dt", null, "最高频率", -1)),
                      createBaseVNode("dd", null, toDisplayString(snapshot.value ? formatFrequency(snapshot.value.cpu.speedMax) : "--"), 1)
                    ]),
                    createBaseVNode("div", null, [
                      _cache[63] || (_cache[63] = createBaseVNode("dt", null, "插槽", -1)),
                      createBaseVNode("dd", null, toDisplayString(snapshot.value?.cpu.socket || "--"), 1)
                    ]),
                    createBaseVNode("div", null, [
                      _cache[64] || (_cache[64] = createBaseVNode("dt", null, "二级缓存", -1)),
                      createBaseVNode("dd", null, toDisplayString(snapshot.value ? formatCache(snapshot.value.cpu.cache.l2) : "--"), 1)
                    ]),
                    createBaseVNode("div", null, [
                      _cache[65] || (_cache[65] = createBaseVNode("dt", null, "三级缓存", -1)),
                      createBaseVNode("dd", null, toDisplayString(snapshot.value ? formatCache(snapshot.value.cpu.cache.l3) : "--"), 1)
                    ])
                  ])
                ]),
                createBaseVNode("article", _hoisted_91, [
                  createBaseVNode("div", _hoisted_92, [
                    _cache[66] || (_cache[66] = createBaseVNode("span", null, "内存", -1)),
                    createBaseVNode("strong", null, toDisplayString(snapshot.value ? formatBytes(snapshot.value.memoryTotal, 0) : "--"), 1)
                  ]),
                  createBaseVNode("dl", _hoisted_93, [
                    createBaseVNode("div", null, [
                      _cache[67] || (_cache[67] = createBaseVNode("dt", null, "插槽", -1)),
                      createBaseVNode("dd", null, toDisplayString(snapshot.value?.motherboard?.memSlots ?? "--"), 1)
                    ]),
                    createBaseVNode("div", null, [
                      _cache[68] || (_cache[68] = createBaseVNode("dt", null, "最大容量", -1)),
                      createBaseVNode("dd", null, toDisplayString(snapshot.value?.motherboard?.memMax ? formatBytes(snapshot.value.motherboard.memMax, 0) : "--"), 1)
                    ]),
                    (openBlock(true), createElementBlock(Fragment, null, renderList(snapshot.value?.memoryModules ?? [], (module) => {
                      return openBlock(), createElementBlock("div", {
                        key: `${module.bank}-${module.size}`
                      }, [
                        createBaseVNode("dt", null, toDisplayString(module.bank || "内存条"), 1),
                        createBaseVNode("dd", null, toDisplayString(formatBytes(module.size, 0)) + " · " + toDisplayString(module.type || "--") + toDisplayString(module.clockSpeed ? ` · ${module.clockSpeed} MT/s` : ""), 1)
                      ]);
                    }), 128))
                  ])
                ]),
                createBaseVNode("article", _hoisted_94, [
                  createBaseVNode("div", _hoisted_95, [
                    _cache[69] || (_cache[69] = createBaseVNode("span", null, "图形系统", -1)),
                    createBaseVNode("strong", null, toDisplayString(snapshot.value?.graphics[0]?.model || "未知显卡"), 1)
                  ]),
                  createBaseVNode("dl", _hoisted_96, [
                    (openBlock(true), createElementBlock(Fragment, null, renderList(snapshot.value?.graphics ?? [], (gpu) => {
                      return openBlock(), createElementBlock("div", {
                        key: `${gpu.vendor}-${gpu.model}`
                      }, [
                        _cache[70] || (_cache[70] = createBaseVNode("dt", null, "显卡", -1)),
                        createBaseVNode("dd", null, [
                          createTextVNode(toDisplayString(gpu.model), 1),
                          createBaseVNode("small", null, toDisplayString(gpu.vendor) + " · " + toDisplayString(gpu.vram ? formatBytes(gpu.vram, 0) : "显存不可用"), 1)
                        ])
                      ]);
                    }), 128)),
                    (openBlock(true), createElementBlock(Fragment, null, renderList(snapshot.value?.displays ?? [], (display) => {
                      return openBlock(), createElementBlock("div", {
                        key: `${display.vendor}-${display.model}`
                      }, [
                        _cache[71] || (_cache[71] = createBaseVNode("dt", null, "显示器", -1)),
                        createBaseVNode("dd", null, [
                          createTextVNode(toDisplayString(display.model), 1),
                          createBaseVNode("small", null, toDisplayString(display.resolutionX) + " × " + toDisplayString(display.resolutionY) + toDisplayString(display.refreshRate ? ` · ${display.refreshRate} Hz` : ""), 1)
                        ])
                      ]);
                    }), 128)),
                    !snapshot.value?.graphics.length ? (openBlock(), createElementBlock("div", _hoisted_97, [..._cache[72] || (_cache[72] = [
                      createBaseVNode("dt", null, "状态", -1),
                      createBaseVNode("dd", null, "未检测到独立显卡信息", -1)
                    ])])) : createCommentVNode("", true)
                  ])
                ]),
                createBaseVNode("article", _hoisted_98, [
                  createBaseVNode("div", _hoisted_99, [
                    _cache[73] || (_cache[73] = createBaseVNode("span", null, "存储设备", -1)),
                    createBaseVNode("strong", null, toDisplayString(snapshot.value?.storageDevices.length ?? 0) + " 个设备", 1)
                  ]),
                  createBaseVNode("dl", _hoisted_100, [
                    (openBlock(true), createElementBlock(Fragment, null, renderList(snapshot.value?.storageDevices ?? [], (device) => {
                      return openBlock(), createElementBlock("div", {
                        key: device.name
                      }, [
                        createBaseVNode("dt", null, toDisplayString(device.name), 1),
                        createBaseVNode("dd", null, [
                          createTextVNode(toDisplayString(device.model || storageType(device.type)), 1),
                          createBaseVNode("small", null, toDisplayString(formatBytes(device.size, 0)) + " · " + toDisplayString(device.protocol || device.fsType || "--"), 1)
                        ])
                      ]);
                    }), 128)),
                    !snapshot.value?.storageDevices.length ? (openBlock(), createElementBlock("div", _hoisted_101, [..._cache[74] || (_cache[74] = [
                      createBaseVNode("dt", null, "状态", -1),
                      createBaseVNode("dd", null, "未检测到物理存储设备", -1)
                    ])])) : createCommentVNode("", true)
                  ])
                ]),
                createBaseVNode("article", _hoisted_102, [
                  createBaseVNode("div", _hoisted_103, [
                    _cache[75] || (_cache[75] = createBaseVNode("span", null, "网络接口", -1)),
                    createBaseVNode("strong", null, toDisplayString(snapshot.value?.networkInterfaces.length ?? 0) + " 个接口", 1)
                  ]),
                  createBaseVNode("dl", _hoisted_104, [
                    (openBlock(true), createElementBlock(Fragment, null, renderList(snapshot.value?.networkInterfaces ?? [], (network) => {
                      return openBlock(), createElementBlock("div", {
                        key: `${network.iface}-${network.ifaceName}`
                      }, [
                        createBaseVNode("dt", null, toDisplayString(network.ifaceName), 1),
                        createBaseVNode("dd", null, [
                          createTextVNode(toDisplayString(network.ip4 || network.ip6 || "未分配地址"), 1),
                          createBaseVNode("small", null, toDisplayString(formatMac(network.mac)) + " · " + toDisplayString(network.speed ? `${network.speed} Mbps` : network.type), 1)
                        ])
                      ]);
                    }), 128)),
                    !snapshot.value?.networkInterfaces.length ? (openBlock(), createElementBlock("div", _hoisted_105, [..._cache[76] || (_cache[76] = [
                      createBaseVNode("dt", null, "状态", -1),
                      createBaseVNode("dd", null, "未检测到网络接口", -1)
                    ])])) : createCommentVNode("", true)
                  ])
                ]),
                createBaseVNode("article", _hoisted_106, [
                  createBaseVNode("div", _hoisted_107, [
                    _cache[77] || (_cache[77] = createBaseVNode("span", null, "主板与系统", -1)),
                    createBaseVNode("strong", null, toDisplayString(snapshot.value?.system.model || snapshot.value?.motherboard?.model || "本机设备"), 1)
                  ]),
                  createBaseVNode("dl", _hoisted_108, [
                    createBaseVNode("div", null, [
                      _cache[78] || (_cache[78] = createBaseVNode("dt", null, "设备厂商", -1)),
                      createBaseVNode("dd", null, toDisplayString(snapshot.value?.system.manufacturer || "--"), 1)
                    ]),
                    createBaseVNode("div", null, [
                      _cache[79] || (_cache[79] = createBaseVNode("dt", null, "主板", -1)),
                      createBaseVNode("dd", null, toDisplayString(snapshot.value?.motherboard ? `${snapshot.value.motherboard.manufacturer} ${snapshot.value.motherboard.model}` : "--"), 1)
                    ]),
                    createBaseVNode("div", null, [
                      _cache[80] || (_cache[80] = createBaseVNode("dt", null, "BIOS", -1)),
                      createBaseVNode("dd", null, toDisplayString(snapshot.value?.bios ? `${snapshot.value.bios.vendor} ${snapshot.value.bios.version}` : "--"), 1)
                    ]),
                    createBaseVNode("div", null, [
                      _cache[81] || (_cache[81] = createBaseVNode("dt", null, "系统版本", -1)),
                      createBaseVNode("dd", null, toDisplayString(snapshot.value?.host.osVersion || "--"), 1)
                    ]),
                    createBaseVNode("div", null, [
                      _cache[82] || (_cache[82] = createBaseVNode("dt", null, "系统构建", -1)),
                      createBaseVNode("dd", null, toDisplayString(snapshot.value?.host.osBuild || "--"), 1)
                    ]),
                    snapshot.value?.battery ? (openBlock(), createElementBlock("div", _hoisted_109, [
                      _cache[83] || (_cache[83] = createBaseVNode("dt", null, "电池", -1)),
                      createBaseVNode("dd", null, [
                        createTextVNode(toDisplayString(snapshot.value.battery.percent.toFixed(0)) + "% · " + toDisplayString(snapshot.value.battery.isCharging ? "充电中" : formatBatteryTime(snapshot.value.battery.timeRemaining)), 1),
                        snapshot.value.battery.cycleCount ? (openBlock(), createElementBlock("small", _hoisted_110, "循环次数 " + toDisplayString(snapshot.value.battery.cycleCount), 1)) : createCommentVNode("", true)
                      ])
                    ])) : createCommentVNode("", true)
                  ])
                ])
              ])
            ])
          ], 64)),
          createBaseVNode("footer", _hoisted_111, [
            _cache[84] || (_cache[84] = createBaseVNode("span", null, "数据仅在本机读取，不会上传。", -1)),
            createBaseVNode("span", _hoisted_112, "systeminformation · " + toDisplayString(snapshot.value?.host.platform ?? "desktop"), 1)
          ])
        ])
      ], 2);
    };
  }
});
const index = /* @__PURE__ */ _export_sfc(_sfc_main, [["__scopeId", "data-v-e0450e88"]]);
export {
  index as default
};
