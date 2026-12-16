import { d as defineComponent, a as useAi, o as onMounted, y as onBeforeUnmount, c as createElementBlock, b as createBaseVNode, g as createCommentVNode, t as toDisplayString, F as Fragment, r as renderList, e as withDirectives, v as vModelText, n as normalizeStyle, i as createTextVNode, W as vModelRadio, L as normalizeClass, m as ref, q as computed, s as openBlock, z as withModifiers, f as unref, _ as _export_sfc } from "./index-DaUCWykx.js";
const _hoisted_1 = { class: "cleaner-page" };
const _hoisted_2 = { class: "cleaner-header" };
const _hoisted_3 = { class: "cleaner-actions" };
const _hoisted_4 = ["disabled"];
const _hoisted_5 = ["disabled"];
const _hoisted_6 = {
  key: 0,
  class: "alert-box alert-error"
};
const _hoisted_7 = {
  key: 1,
  class: "alert-box alert-error"
};
const _hoisted_8 = {
  key: 2,
  class: "custom-dirs-bar"
};
const _hoisted_9 = { class: "dir-chips" };
const _hoisted_10 = ["title"];
const _hoisted_11 = ["onClick"];
const _hoisted_12 = { class: "threshold-input" };
const _hoisted_13 = { class: "kpi-grid" };
const _hoisted_14 = { class: "kpi-card" };
const _hoisted_15 = { class: "kpi-value" };
const _hoisted_16 = { class: "kpi-sub" };
const _hoisted_17 = { class: "kpi-card kpi-ai" };
const _hoisted_18 = { class: "kpi-value" };
const _hoisted_19 = { class: "kpi-card" };
const _hoisted_20 = { class: "kpi-value accent" };
const _hoisted_21 = { class: "kpi-sub" };
const _hoisted_22 = { class: "kpi-card" };
const _hoisted_23 = { class: "kpi-value success" };
const _hoisted_24 = { class: "kpi-sub" };
const _hoisted_25 = {
  key: 3,
  class: "progress-panel"
};
const _hoisted_26 = { class: "progress-top" };
const _hoisted_27 = { class: "progress-label" };
const _hoisted_28 = { class: "progress-stats" };
const _hoisted_29 = { class: "progress-track" };
const _hoisted_30 = {
  key: 4,
  class: "alert-box alert-success"
};
const _hoisted_31 = { key: 0 };
const _hoisted_32 = {
  key: 5,
  class: "toolbar"
};
const _hoisted_33 = { class: "category-tabs" };
const _hoisted_34 = ["onClick"];
const _hoisted_35 = {
  key: 0,
  class: "tab-badge"
};
const _hoisted_36 = { class: "toolbar-right" };
const _hoisted_37 = { class: "item-list" };
const _hoisted_38 = {
  key: 0,
  class: "empty-state"
};
const _hoisted_39 = {
  key: 1,
  class: "empty-state"
};
const _hoisted_40 = { class: "item-main" };
const _hoisted_41 = { class: "item-check" };
const _hoisted_42 = ["checked", "disabled", "onChange"];
const _hoisted_43 = ["onClick"];
const _hoisted_44 = { class: "item-title-row" };
const _hoisted_45 = { class: "item-name" };
const _hoisted_46 = { class: "badge badge-cat" };
const _hoisted_47 = {
  key: 0,
  class: "badge badge-tag"
};
const _hoisted_48 = { class: "item-desc" };
const _hoisted_49 = { class: "item-meta" };
const _hoisted_50 = { key: 0 };
const _hoisted_51 = { class: "item-right" };
const _hoisted_52 = { class: "item-size" };
const _hoisted_53 = { class: "item-btns" };
const _hoisted_54 = ["onClick"];
const _hoisted_55 = ["title", "onClick"];
const _hoisted_56 = {
  key: 0,
  class: "item-paths"
};
const _hoisted_57 = { class: "path-text" };
const _hoisted_58 = ["onClick"];
const _hoisted_59 = {
  key: 1,
  class: "ai-advice"
};
const _hoisted_60 = {
  key: 0,
  class: "text-red-400"
};
const _hoisted_61 = { key: 1 };
const _hoisted_62 = {
  key: 6,
  class: "cleaner-footer"
};
const _hoisted_63 = { class: "mode-switch" };
const _hoisted_64 = { class: "radio-opt" };
const _hoisted_65 = ["disabled"];
const _hoisted_66 = { class: "radio-opt" };
const _hoisted_67 = ["disabled"];
const _hoisted_68 = { class: "footer-right" };
const _hoisted_69 = {
  key: 0,
  class: "confirm-hint"
};
const _hoisted_70 = ["disabled"];
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "index",
  setup(__props) {
    const CATEGORY_TABS = [
      { id: "all", label: "全部" },
      { id: "ai-models", label: "AI 模型与推理" },
      { id: "ai-coding", label: "AI 编程助手" },
      { id: "ai-media", label: "GPU / 绘图缓存" },
      { id: "system-temp", label: "系统临时文件" },
      { id: "browser-app", label: "浏览器与应用" },
      { id: "dev-cache", label: "开发包缓存" },
      { id: "custom-scan", label: "自定义深度扫描" }
    ];
    const CATEGORY_LABELS = {
      "ai-models": "AI 模型与推理",
      "ai-coding": "AI 编程助手",
      "ai-media": "GPU / 绘图缓存",
      "system-temp": "系统临时文件",
      "browser-app": "浏览器与应用",
      "dev-cache": "开发包缓存",
      "custom-scan": "自定义扫描"
    };
    const AI_CATEGORIES = /* @__PURE__ */ new Set(["ai-models", "ai-coding", "ai-media"]);
    const { ask, isConfigured: aiConfigured, openConfig: openAiConfig } = useAi();
    const scanning = ref(false);
    const cleaning = ref(false);
    const activeCategory = ref("all");
    const searchQuery = ref("");
    const cleanMode = ref("trash");
    const customDirs = ref([]);
    const largeFileThresholdMb = ref(50);
    const progress = ref(null);
    const scanResult = ref(null);
    const cleanResult = ref(null);
    const selectedIds = ref(/* @__PURE__ */ new Set());
    const expandedPaths = ref(/* @__PURE__ */ new Set());
    const confirmClean = ref(false);
    const errorMessage = ref("");
    const totalFreedSession = ref(0);
    const aiAdviceMap = ref({});
    let unsubscribeProgress = null;
    const apiAvailable = computed(() => Boolean(window.api?.cleaner));
    const items = computed(() => scanResult.value?.items ?? []);
    const filteredItems = computed(() => {
      const q = searchQuery.value.trim().toLowerCase();
      return items.value.filter((item) => {
        if (activeCategory.value !== "all" && item.category !== activeCategory.value) return false;
        if (!q) return true;
        return item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q) || item.paths.some((p) => p.toLowerCase().includes(q));
      });
    });
    const categoryCounts = computed(() => {
      const map = {
        all: { count: items.value.length, bytes: 0 }
      };
      for (const item of items.value) {
        map.all.bytes += item.sizeBytes;
        if (!map[item.category]) map[item.category] = { count: 0, bytes: 0 };
        map[item.category].count += 1;
        map[item.category].bytes += item.sizeBytes;
      }
      return map;
    });
    const aiJunkBytes = computed(
      () => items.value.filter((item) => AI_CATEGORIES.has(item.category) || item.tag?.includes("AI")).reduce((sum, item) => sum + item.sizeBytes, 0)
    );
    const selectedItems = computed(() => items.value.filter((item) => selectedIds.value.has(item.id)));
    const selectedBytes = computed(
      () => selectedItems.value.reduce((sum, item) => sum + item.sizeBytes, 0)
    );
    const hasCautionSelected = computed(
      () => selectedItems.value.some((item) => item.safety === "caution")
    );
    const progressPercent = computed(() => {
      if (!progress.value || progress.value.totalRules === 0) return 0;
      return Math.min(100, Math.round(progress.value.scannedRules / progress.value.totalRules * 100));
    });
    function formatBytes(bytes) {
      if (bytes <= 0) return "0 B";
      const units = ["B", "KB", "MB", "GB", "TB"];
      let val = bytes;
      let idx = 0;
      while (val >= 1024 && idx < units.length - 1) {
        val /= 1024;
        idx += 1;
      }
      return `${val >= 100 || idx === 0 ? val.toFixed(0) : val.toFixed(2)} ${units[idx]}`;
    }
    function formatDate(ms) {
      if (!ms) return "";
      return new Date(ms).toLocaleDateString("zh-CN");
    }
    async function startScan() {
      if (!window.api?.cleaner || scanning.value || cleaning.value) return;
      scanning.value = true;
      confirmClean.value = false;
      errorMessage.value = "";
      cleanResult.value = null;
      progress.value = {
        phase: "builtin",
        currentLabel: "正在初始化扫描规则...",
        scannedRules: 0,
        totalRules: 1,
        foundBytes: 0,
        foundItems: 0
      };
      try {
        const result = await window.api.cleaner.scan({
          customDirs: customDirs.value,
          largeFileThresholdMb: largeFileThresholdMb.value
        });
        scanResult.value = result;
        const nextSelected = /* @__PURE__ */ new Set();
        for (const item of result.items) {
          if (item.defaultSelected) nextSelected.add(item.id);
        }
        selectedIds.value = nextSelected;
      } catch (err) {
        errorMessage.value = err instanceof Error ? err.message : String(err);
      } finally {
        scanning.value = false;
      }
    }
    async function stopScan() {
      await window.api?.cleaner?.abortScan();
    }
    async function addCustomDir() {
      const dir = await window.api?.cleaner?.selectDir();
      if (!dir) return;
      if (!customDirs.value.includes(dir)) {
        customDirs.value.push(dir);
      }
    }
    function removeCustomDir(dir) {
      customDirs.value = customDirs.value.filter((d) => d !== dir);
    }
    function toggleItem(id) {
      const next = new Set(selectedIds.value);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      selectedIds.value = next;
      confirmClean.value = false;
    }
    function selectSafeOnly() {
      const next = /* @__PURE__ */ new Set();
      for (const item of items.value) {
        if (item.safety === "safe") next.add(item.id);
      }
      selectedIds.value = next;
      confirmClean.value = false;
    }
    function selectAllVisible() {
      const next = new Set(selectedIds.value);
      for (const item of filteredItems.value) {
        next.add(item.id);
      }
      selectedIds.value = next;
      confirmClean.value = false;
    }
    function clearSelection() {
      selectedIds.value = /* @__PURE__ */ new Set();
      confirmClean.value = false;
    }
    function togglePaths(id) {
      const next = new Set(expandedPaths.value);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      expandedPaths.value = next;
    }
    async function openFolder(targetPath) {
      await window.api?.cleaner?.openPath(targetPath);
    }
    async function handleCleanClick() {
      if (selectedItems.value.length === 0 || cleaning.value || scanning.value) return;
      if ((cleanMode.value === "permanent" || hasCautionSelected.value) && !confirmClean.value) {
        confirmClean.value = true;
        return;
      }
      confirmClean.value = false;
      cleaning.value = true;
      errorMessage.value = "";
      try {
        const payload = {
          mode: cleanMode.value,
          items: selectedItems.value.map((item) => ({
            id: item.id,
            name: item.name,
            paths: item.paths,
            cleanTarget: item.cleanTarget
          }))
        };
        const res = await window.api.cleaner.clean(payload);
        cleanResult.value = res;
        totalFreedSession.value += res.freedBytes;
        await startScan();
        cleanResult.value = res;
      } catch (err) {
        errorMessage.value = err instanceof Error ? err.message : String(err);
      } finally {
        cleaning.value = false;
      }
    }
    async function askAiAboutItem(item) {
      if (!aiConfigured.value) {
        openAiConfig();
        return;
      }
      aiAdviceMap.value[item.id] = { loading: true, text: "" };
      try {
        const res = await ask(
          [
            {
              role: "system",
              content: "你是系统磁盘清理专家。请用简明中文（不超过120字）解释用户提供的缓存或AI文件目录的作用、清理后的影响，并给出「建议清理」或「建议保留」的明确结论。"
            },
            {
              role: "user",
              content: `名称：${item.name}
分类：${CATEGORY_LABELS[item.category]}
体积：${formatBytes(item.sizeBytes)}（${item.fileCount}个文件）
路径：${item.paths.slice(0, 3).join(", ")}
说明：${item.description}`
            }
          ],
          { temperature: 0.3 }
        );
        aiAdviceMap.value[item.id] = { loading: false, text: res.content.trim() };
      } catch (err) {
        aiAdviceMap.value[item.id] = {
          loading: false,
          text: "",
          error: err instanceof Error ? err.message : String(err)
        };
      }
    }
    onMounted(() => {
      if (window.api?.cleaner) {
        unsubscribeProgress = window.api.cleaner.onProgress((p) => {
          progress.value = p;
        });
      }
    });
    onBeforeUnmount(() => {
      unsubscribeProgress?.();
      if (scanning.value) {
        window.api?.cleaner?.abortScan();
      }
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1, [
        createBaseVNode("header", _hoisted_2, [
          _cache[4] || (_cache[4] = createBaseVNode("div", null, [
            createBaseVNode("h1", { class: "cleaner-title" }, "系统与 AI 垃圾清理"),
            createBaseVNode("p", { class: "cleaner-subtitle" }, " 一键识别系统临时文件、HuggingFace / Ollama / PyTorch 模型缓存、AI IDE 日志及开发依赖冗余 ")
          ], -1)),
          createBaseVNode("div", _hoisted_3, [
            createBaseVNode("button", {
              class: "btn-secondary",
              disabled: scanning.value || cleaning.value,
              onClick: addCustomDir
            }, " + 添加深度扫描目录 ", 8, _hoisted_4),
            !scanning.value ? (openBlock(), createElementBlock("button", {
              key: 0,
              class: "btn-primary",
              disabled: !apiAvailable.value || cleaning.value,
              onClick: startScan
            }, " 开始全面扫描 ", 8, _hoisted_5)) : (openBlock(), createElementBlock("button", {
              key: 1,
              class: "btn-danger",
              onClick: stopScan
            }, " 停止扫描 "))
          ])
        ]),
        !apiAvailable.value ? (openBlock(), createElementBlock("div", _hoisted_6, " 当前环境未检测到系统清理 IPC 接口，请确认在桌面应用内运行。 ")) : createCommentVNode("", true),
        errorMessage.value ? (openBlock(), createElementBlock("div", _hoisted_7, toDisplayString(errorMessage.value), 1)) : createCommentVNode("", true),
        customDirs.value.length > 0 ? (openBlock(), createElementBlock("section", _hoisted_8, [
          _cache[7] || (_cache[7] = createBaseVNode("span", { class: "bar-label" }, "深度扫描目录：", -1)),
          createBaseVNode("div", _hoisted_9, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(customDirs.value, (dir) => {
              return openBlock(), createElementBlock("span", {
                key: dir,
                class: "dir-chip"
              }, [
                createBaseVNode("span", {
                  class: "truncate max-w-[260px]",
                  title: dir
                }, toDisplayString(dir), 9, _hoisted_10),
                createBaseVNode("button", {
                  class: "chip-remove",
                  title: "移除",
                  onClick: ($event) => removeCustomDir(dir)
                }, "×", 8, _hoisted_11)
              ]);
            }), 128))
          ]),
          createBaseVNode("label", _hoisted_12, [
            _cache[5] || (_cache[5] = createBaseVNode("span", null, "大文件阈值", -1)),
            withDirectives(createBaseVNode("input", {
              "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => largeFileThresholdMb.value = $event),
              type: "number",
              min: "10",
              max: "10240",
              step: "10"
            }, null, 512), [
              [
                vModelText,
                largeFileThresholdMb.value,
                void 0,
                { number: true }
              ]
            ]),
            _cache[6] || (_cache[6] = createBaseVNode("span", null, "MB", -1))
          ])
        ])) : createCommentVNode("", true),
        createBaseVNode("section", _hoisted_13, [
          createBaseVNode("div", _hoisted_14, [
            _cache[8] || (_cache[8] = createBaseVNode("div", { class: "kpi-label" }, "已发现可清理空间", -1)),
            createBaseVNode("div", _hoisted_15, toDisplayString(formatBytes(scanResult.value?.totalBytes ?? 0)), 1),
            createBaseVNode("div", _hoisted_16, toDisplayString(scanResult.value ? `${scanResult.value.totalFiles.toLocaleString()} 个文件` : "等待扫描"), 1)
          ]),
          createBaseVNode("div", _hoisted_17, [
            _cache[9] || (_cache[9] = createBaseVNode("div", { class: "kpi-label" }, "AI 时代专项垃圾", -1)),
            createBaseVNode("div", _hoisted_18, toDisplayString(formatBytes(aiJunkBytes.value)), 1),
            _cache[10] || (_cache[10] = createBaseVNode("div", { class: "kpi-sub" }, "模型缓存 / AI IDE / GPU 编译缓存", -1))
          ]),
          createBaseVNode("div", _hoisted_19, [
            _cache[11] || (_cache[11] = createBaseVNode("div", { class: "kpi-label" }, "当前已勾选待清理", -1)),
            createBaseVNode("div", _hoisted_20, toDisplayString(formatBytes(selectedBytes.value)), 1),
            createBaseVNode("div", _hoisted_21, "已选 " + toDisplayString(selectedItems.value.length) + " 项", 1)
          ]),
          createBaseVNode("div", _hoisted_22, [
            _cache[12] || (_cache[12] = createBaseVNode("div", { class: "kpi-label" }, "本次会话已释放", -1)),
            createBaseVNode("div", _hoisted_23, toDisplayString(formatBytes(totalFreedSession.value)), 1),
            createBaseVNode("div", _hoisted_24, toDisplayString(cleanResult.value ? `最近释放 ${formatBytes(cleanResult.value.freedBytes)}` : "尚未执行清理"), 1)
          ])
        ]),
        scanning.value && progress.value ? (openBlock(), createElementBlock("section", _hoisted_25, [
          createBaseVNode("div", _hoisted_26, [
            createBaseVNode("span", _hoisted_27, toDisplayString(progress.value.currentLabel), 1),
            createBaseVNode("span", _hoisted_28, " 已发现 " + toDisplayString(formatBytes(progress.value.foundBytes)) + "（" + toDisplayString(progress.value.foundItems) + " 项） · " + toDisplayString(progressPercent.value) + "% ", 1)
          ]),
          createBaseVNode("div", _hoisted_29, [
            createBaseVNode("div", {
              class: "progress-fill",
              style: normalizeStyle({ width: `${progressPercent.value}%` })
            }, null, 4)
          ])
        ])) : createCommentVNode("", true),
        cleanResult.value && !scanning.value ? (openBlock(), createElementBlock("section", _hoisted_30, [
          createBaseVNode("div", null, [
            createBaseVNode("strong", null, "清理完成（" + toDisplayString(cleanResult.value.mode === "trash" ? "已移入回收站" : "已彻底删除") + "）：", 1),
            _cache[13] || (_cache[13] = createTextVNode(" 共释放 ", -1)),
            createBaseVNode("strong", null, toDisplayString(formatBytes(cleanResult.value.freedBytes)), 1),
            createTextVNode("，处理 " + toDisplayString(cleanResult.value.deletedCount.toLocaleString()) + " 个文件 ", 1),
            cleanResult.value.skippedCount > 0 ? (openBlock(), createElementBlock("span", _hoisted_31, " （跳过 " + toDisplayString(cleanResult.value.skippedCount) + " 个正在占用或受保护文件） ", 1)) : createCommentVNode("", true)
          ])
        ])) : createCommentVNode("", true),
        items.value.length > 0 ? (openBlock(), createElementBlock("section", _hoisted_32, [
          createBaseVNode("div", _hoisted_33, [
            (openBlock(), createElementBlock(Fragment, null, renderList(CATEGORY_TABS, (tab) => {
              return createBaseVNode("button", {
                key: tab.id,
                class: normalizeClass(["tab-btn", { active: activeCategory.value === tab.id }]),
                onClick: ($event) => activeCategory.value = tab.id
              }, [
                createBaseVNode("span", null, toDisplayString(tab.label), 1),
                categoryCounts.value[tab.id]?.count ? (openBlock(), createElementBlock("span", _hoisted_35, toDisplayString(categoryCounts.value[tab.id].count), 1)) : createCommentVNode("", true)
              ], 10, _hoisted_34);
            }), 64))
          ]),
          createBaseVNode("div", _hoisted_36, [
            withDirectives(createBaseVNode("input", {
              "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => searchQuery.value = $event),
              type: "text",
              class: "search-input",
              placeholder: "搜索项目或路径..."
            }, null, 512), [
              [vModelText, searchQuery.value]
            ]),
            createBaseVNode("button", {
              class: "btn-ghost",
              onClick: selectSafeOnly
            }, "仅选安全项"),
            createBaseVNode("button", {
              class: "btn-ghost",
              onClick: selectAllVisible
            }, "全选当前"),
            createBaseVNode("button", {
              class: "btn-ghost",
              onClick: clearSelection
            }, "清空选择")
          ])
        ])) : createCommentVNode("", true),
        createBaseVNode("section", _hoisted_37, [
          !scanning.value && !scanResult.value ? (openBlock(), createElementBlock("div", _hoisted_38, [..._cache[14] || (_cache[14] = [
            createBaseVNode("div", { class: "empty-title" }, "准备就绪，点击「开始全面扫描」", -1),
            createBaseVNode("p", { class: "empty-desc" }, " 默认安全模式：仅自动勾选「安全可清理」的缓存与临时文件；AI 模型权重、虚拟环境、node_modules 等谨慎项需您手动确认。 推荐点击上方「+ 添加深度扫描目录」检查您的 AI 项目工作区。 ", -1)
          ])])) : !scanning.value && filteredItems.value.length === 0 ? (openBlock(), createElementBlock("div", _hoisted_39, [..._cache[15] || (_cache[15] = [
            createBaseVNode("div", { class: "empty-title" }, "当前分类下没有发现可清理文件", -1),
            createBaseVNode("p", { class: "empty-desc" }, "您的系统非常干净，或尝试切换分类 / 添加自定义深度扫描目录。", -1)
          ])])) : createCommentVNode("", true),
          (openBlock(true), createElementBlock(Fragment, null, renderList(filteredItems.value, (item) => {
            return openBlock(), createElementBlock("div", {
              key: item.id,
              class: normalizeClass(["item-card", { selected: selectedIds.value.has(item.id) }])
            }, [
              createBaseVNode("div", _hoisted_40, [
                createBaseVNode("label", _hoisted_41, [
                  createBaseVNode("input", {
                    type: "checkbox",
                    checked: selectedIds.value.has(item.id),
                    disabled: cleaning.value,
                    onChange: ($event) => toggleItem(item.id)
                  }, null, 40, _hoisted_42)
                ]),
                createBaseVNode("div", {
                  class: "item-info",
                  onClick: ($event) => toggleItem(item.id)
                }, [
                  createBaseVNode("div", _hoisted_44, [
                    createBaseVNode("span", _hoisted_45, toDisplayString(item.name), 1),
                    createBaseVNode("span", {
                      class: normalizeClass(["badge", item.safety === "safe" ? "badge-safe" : "badge-caution"])
                    }, toDisplayString(item.safety === "safe" ? "安全" : "谨慎"), 3),
                    createBaseVNode("span", _hoisted_46, toDisplayString(CATEGORY_LABELS[item.category]), 1),
                    item.tag ? (openBlock(), createElementBlock("span", _hoisted_47, toDisplayString(item.tag), 1)) : createCommentVNode("", true)
                  ]),
                  createBaseVNode("p", _hoisted_48, toDisplayString(item.description), 1),
                  createBaseVNode("div", _hoisted_49, [
                    createBaseVNode("span", null, toDisplayString(item.fileCount.toLocaleString()) + " 个文件", 1),
                    item.lastModifiedAt ? (openBlock(), createElementBlock("span", _hoisted_50, "· 最近更新 " + toDisplayString(formatDate(item.lastModifiedAt)), 1)) : createCommentVNode("", true),
                    createBaseVNode("span", null, "· " + toDisplayString(item.paths.length) + " 个路径", 1)
                  ])
                ], 8, _hoisted_43),
                createBaseVNode("div", _hoisted_51, [
                  createBaseVNode("div", _hoisted_52, toDisplayString(formatBytes(item.sizeBytes)), 1),
                  createBaseVNode("div", _hoisted_53, [
                    createBaseVNode("button", {
                      class: "btn-mini",
                      onClick: withModifiers(($event) => togglePaths(item.id), ["stop"])
                    }, toDisplayString(expandedPaths.value.has(item.id) ? "收起路径" : "查看路径"), 9, _hoisted_54),
                    createBaseVNode("button", {
                      class: "btn-mini",
                      title: unref(aiConfigured) ? "使用全局 AI 分析此目录" : "前往配置 AI 模型",
                      onClick: withModifiers(($event) => askAiAboutItem(item), ["stop"])
                    }, toDisplayString(aiAdviceMap.value[item.id]?.loading ? "分析中..." : unref(aiConfigured) ? "AI 评估" : "配置 AI"), 9, _hoisted_55)
                  ])
                ])
              ]),
              expandedPaths.value.has(item.id) ? (openBlock(), createElementBlock("div", _hoisted_56, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(item.paths, (p) => {
                  return openBlock(), createElementBlock("div", {
                    key: p,
                    class: "path-row"
                  }, [
                    createBaseVNode("code", _hoisted_57, toDisplayString(p), 1),
                    createBaseVNode("button", {
                      class: "btn-mini",
                      onClick: ($event) => openFolder(p)
                    }, "打开位置", 8, _hoisted_58)
                  ]);
                }), 128))
              ])) : createCommentVNode("", true),
              aiAdviceMap.value[item.id] && !aiAdviceMap.value[item.id].loading ? (openBlock(), createElementBlock("div", _hoisted_59, [
                _cache[16] || (_cache[16] = createBaseVNode("span", { class: "ai-badge" }, "AI 建议", -1)),
                aiAdviceMap.value[item.id].error ? (openBlock(), createElementBlock("span", _hoisted_60, toDisplayString(aiAdviceMap.value[item.id].error), 1)) : (openBlock(), createElementBlock("span", _hoisted_61, toDisplayString(aiAdviceMap.value[item.id].text), 1))
              ])) : createCommentVNode("", true)
            ], 2);
          }), 128))
        ]),
        items.value.length > 0 ? (openBlock(), createElementBlock("footer", _hoisted_62, [
          createBaseVNode("div", _hoisted_63, [
            _cache[19] || (_cache[19] = createBaseVNode("span", { class: "mode-label" }, "清理方式：", -1)),
            createBaseVNode("label", _hoisted_64, [
              withDirectives(createBaseVNode("input", {
                "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => cleanMode.value = $event),
                type: "radio",
                value: "trash",
                disabled: cleaning.value
              }, null, 8, _hoisted_65), [
                [vModelRadio, cleanMode.value]
              ]),
              _cache[17] || (_cache[17] = createBaseVNode("span", null, "移入回收站（推荐，可撤回）", -1))
            ]),
            createBaseVNode("label", _hoisted_66, [
              withDirectives(createBaseVNode("input", {
                "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => cleanMode.value = $event),
                type: "radio",
                value: "permanent",
                disabled: cleaning.value
              }, null, 8, _hoisted_67), [
                [vModelRadio, cleanMode.value]
              ]),
              _cache[18] || (_cache[18] = createBaseVNode("span", null, "彻底删除（永久释放）", -1))
            ])
          ]),
          createBaseVNode("div", _hoisted_68, [
            confirmClean.value ? (openBlock(), createElementBlock("span", _hoisted_69, toDisplayString(cleanMode.value === "permanent" ? "警告：彻底删除无法恢复！再次点击确认执行" : "已包含「谨慎」项目，再次点击确认移入回收站"), 1)) : createCommentVNode("", true),
            createBaseVNode("button", {
              class: normalizeClass(["btn-clean", { danger: cleanMode.value === "permanent" || confirmClean.value }]),
              disabled: selectedItems.value.length === 0 || cleaning.value || scanning.value,
              onClick: handleCleanClick
            }, [
              cleaning.value ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
                createTextVNode("正在清理...")
              ], 64)) : confirmClean.value ? (openBlock(), createElementBlock(Fragment, { key: 1 }, [
                createTextVNode(" 确认清理 (" + toDisplayString(formatBytes(selectedBytes.value)) + ") ", 1)
              ], 64)) : (openBlock(), createElementBlock(Fragment, { key: 2 }, [
                createTextVNode(toDisplayString(cleanMode.value === "trash" ? "移入回收站" : "彻底删除") + " (" + toDisplayString(formatBytes(selectedBytes.value)) + ") ", 1)
              ], 64))
            ], 10, _hoisted_70)
          ])
        ])) : createCommentVNode("", true)
      ]);
    };
  }
});
const index = /* @__PURE__ */ _export_sfc(_sfc_main, [["__scopeId", "data-v-28e0c9d6"]]);
export {
  index as default
};
