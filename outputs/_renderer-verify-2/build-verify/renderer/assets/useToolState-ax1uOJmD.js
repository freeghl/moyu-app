import { S as usePrefsStore, m as ref, w as watch } from "./index-Zv3xOMHp.js";
function useToolState(toolId, defaults) {
  const prefs = usePrefsStore();
  const cached = prefs.toolState(toolId) ?? {};
  const state = ref({ ...defaults, ...cached });
  watch(
    state,
    (value) => {
      prefs.saveToolState(toolId, { ...value });
    },
    { deep: true }
  );
  return state;
}
export {
  useToolState as u
};
