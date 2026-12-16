const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./idea-vault-C8lyJdVA.js","./idea-vault-8IUzpVrl.css","./prompt-library-BTlvPQSZ.js","./useToolState-wDh8GU0k.js","./encoding-converter-BhTkrHbk.js","./json-formatter-Bm-lzs8G.js","./filename-cleaner-C9oKYC_D.js","./pixel-duel-D2n2Taqx.js","./pixel-duel-48dgp2Jw.css","./color-converter-DrjoMrCO.js","./moyu-resources-BT01-7UQ.js","./moyu-resources-Cw69nY52.css","./junk-cleaner-DjwIFrbZ.js","./junk-cleaner-CbWPrd2y.css","./system-monitor-C_EFLDTr.js","./system-monitor-CODemPse.css"])))=>i.map(i=>d[i]);
/**
* @vue/shared v3.5.46
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
// @__NO_SIDE_EFFECTS__
function makeMap(str) {
  const map = /* @__PURE__ */ Object.create(null);
  for (const key of str.split(",")) map[key] = 1;
  return (val) => val in map;
}
const EMPTY_OBJ = {};
const EMPTY_ARR = [];
const NOOP = () => {
};
const NO = () => false;
const isOn = (key) => key.charCodeAt(0) === 111 && key.charCodeAt(1) === 110 && // uppercase letter
(key.charCodeAt(2) > 122 || key.charCodeAt(2) < 97);
const isModelListener = (key) => key.startsWith("onUpdate:");
const extend = Object.assign;
const remove = (arr, el) => {
  const i = arr.indexOf(el);
  if (i > -1) {
    arr.splice(i, 1);
  }
};
const hasOwnProperty$1 = Object.prototype.hasOwnProperty;
const hasOwn = (val, key) => hasOwnProperty$1.call(val, key);
const isArray = Array.isArray;
const isMap = (val) => toTypeString(val) === "[object Map]";
const isSet = (val) => toTypeString(val) === "[object Set]";
const isDate = (val) => toTypeString(val) === "[object Date]";
const isFunction = (val) => typeof val === "function";
const isString = (val) => typeof val === "string";
const isSymbol = (val) => typeof val === "symbol";
const isObject = (val) => val !== null && typeof val === "object";
const isPromise = (val) => {
  return (isObject(val) || isFunction(val)) && isFunction(val.then) && isFunction(val.catch);
};
const objectToString = Object.prototype.toString;
const toTypeString = (value) => objectToString.call(value);
const toRawType = (value) => {
  return toTypeString(value).slice(8, -1);
};
const isPlainObject$1 = (val) => toTypeString(val) === "[object Object]";
const isIntegerKey = (key) => isString(key) && key !== "NaN" && key[0] !== "-" && "" + parseInt(key, 10) === key;
const isReservedProp = /* @__PURE__ */ makeMap(
  // the leading comma is intentional so empty string "" is also included
  ",key,ref,ref_for,ref_key,onVnodeBeforeMount,onVnodeMounted,onVnodeBeforeUpdate,onVnodeUpdated,onVnodeBeforeUnmount,onVnodeUnmounted"
);
const STRING_CACHE_MAX_SIZE = 1e4;
const cacheStringFunction = (fn) => {
  let cache = /* @__PURE__ */ Object.create(null);
  let size = 0;
  return ((str) => {
    const hit = cache[str];
    if (hit !== void 0) return hit;
    if (++size > STRING_CACHE_MAX_SIZE) {
      cache = /* @__PURE__ */ Object.create(null);
      size = 1;
    }
    return cache[str] = fn(str);
  });
};
const camelizeRE = /-\w/g;
const camelize = /* @__PURE__ */ cacheStringFunction((str) => {
  return str.replace(camelizeRE, (c) => c.slice(1).toUpperCase());
});
const hyphenateRE = /\B([A-Z])/g;
const hyphenate = /* @__PURE__ */ cacheStringFunction(
  (str) => str.replace(hyphenateRE, "-$1").toLowerCase()
);
const capitalize = /* @__PURE__ */ cacheStringFunction((str) => {
  return str.charAt(0).toUpperCase() + str.slice(1);
});
const toHandlerKey = /* @__PURE__ */ cacheStringFunction((str) => {
  const s = str ? `on${capitalize(str)}` : ``;
  return s;
});
const hasChanged = (value, oldValue) => !Object.is(value, oldValue);
const invokeArrayFns = (fns, ...arg) => {
  for (let i = 0; i < fns.length; i++) {
    fns[i](...arg);
  }
};
const def = (obj, key, value, writable = false) => {
  Object.defineProperty(obj, key, {
    configurable: true,
    enumerable: false,
    writable,
    value
  });
};
const looseToNumber = (val) => {
  const n = parseFloat(val);
  return isNaN(n) ? val : n;
};
const toNumber = (val) => {
  const n = isString(val) ? Number(val) : NaN;
  return isNaN(n) ? val : n;
};
let _globalThis;
const getGlobalThis = () => {
  return _globalThis || (_globalThis = typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
};
function normalizeStyle(value) {
  if (isArray(value)) {
    const res = {};
    for (let i = 0; i < value.length; i++) {
      const item = value[i];
      const normalized = isString(item) ? parseStringStyle(item) : normalizeStyle(item);
      if (normalized) {
        for (const key in normalized) {
          res[key] = normalized[key];
        }
      }
    }
    return res;
  } else if (isString(value) || isObject(value)) {
    return value;
  }
}
const listDelimiterRE = /;(?![^(]*\))/g;
const propertyDelimiterRE = /:([^]+)/;
const styleCommentRE = /"(?:[^"\\]|\\[^])*"|'(?:[^'\\]|\\[^])*'|\\[^]|\/\*[^]*?\*\//g;
function parseStringStyle(cssText) {
  const ret = {};
  cssText.replace(styleCommentRE, (match) => match.startsWith("/*") ? "" : match).split(listDelimiterRE).forEach((item) => {
    if (item) {
      const tmp = item.split(propertyDelimiterRE);
      tmp.length > 1 && (ret[tmp[0].trim()] = tmp[1].trim());
    }
  });
  return ret;
}
function normalizeClass(value) {
  let res = "";
  if (isString(value)) {
    res = value;
  } else if (isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const normalized = normalizeClass(value[i]);
      if (normalized) {
        res += normalized + " ";
      }
    }
  } else if (isObject(value)) {
    for (const name in value) {
      if (value[name]) {
        res += name + " ";
      }
    }
  }
  return res.trim();
}
const specialBooleanAttrs = `itemscope,allowfullscreen,disablepictureinpicture,disableremoteplayback,formnovalidate,ismap,nomodule,novalidate,playsinline,readonly`;
const isSpecialBooleanAttr = /* @__PURE__ */ makeMap(specialBooleanAttrs);
function includeBooleanAttr(value) {
  return !!value || value === "";
}
function looseCompareArrays(a, b, seen2) {
  if (a.length !== b.length) return false;
  let equal = true;
  for (let i = 0; equal && i < a.length; i++) {
    equal = looseEqual(a[i], b[i], seen2);
  }
  return equal;
}
function looseCompareCollections(a, b, seen2) {
  if (a.size !== b.size) return false;
  const candidates = Array.from(b);
  const matched = new Uint8Array(candidates.length);
  for (const item of a) {
    let index = -1;
    for (let i = 0; i < candidates.length; i++) {
      if (!matched[i] && looseEqual(item, candidates[i], seen2)) {
        index = i;
        break;
      }
    }
    if (index < 0) return false;
    matched[index] = 1;
  }
  return true;
}
function looseCompareObjects(a, b, seen2) {
  let aValidType = isMap(a);
  let bValidType = isMap(b);
  if (aValidType || bValidType) {
    return aValidType && bValidType ? looseCompareCollections(a, b, seen2) : false;
  }
  aValidType = isSet(a);
  bValidType = isSet(b);
  if (aValidType || bValidType) {
    return aValidType && bValidType ? looseCompareCollections(a, b, seen2) : false;
  }
  const aKeysCount = Object.keys(a).length;
  const bKeysCount = Object.keys(b).length;
  if (aKeysCount !== bKeysCount) {
    return false;
  }
  for (const key in a) {
    const aHasKey = hasOwn(a, key);
    const bHasKey = hasOwn(b, key);
    if (aHasKey && !bHasKey || !aHasKey && bHasKey || !looseEqual(a[key], b[key], seen2)) {
      return false;
    }
  }
  return toComparableString(a) === toComparableString(b);
}
function looseCompareNested(a, b, seen2, compare) {
  if (!seen2) {
    seen2 = [/* @__PURE__ */ new Map(), /* @__PURE__ */ new Map()];
  }
  const [seenA, seenB] = seen2;
  if (seenA.has(a) || seenB.has(b)) {
    return seenA.get(a) === b && seenB.get(b) === a;
  }
  seenA.set(a, b);
  seenB.set(b, a);
  const equal = compare(a, b, seen2);
  seenA.delete(a);
  seenB.delete(b);
  return equal;
}
function looseEqual(a, b, seen2) {
  if (a === b) return true;
  let aValidType = isDate(a);
  let bValidType = isDate(b);
  if (aValidType || bValidType) {
    return aValidType && bValidType ? a.getTime() === b.getTime() : false;
  }
  aValidType = isSymbol(a);
  bValidType = isSymbol(b);
  if (aValidType || bValidType) {
    return a === b;
  }
  aValidType = isArray(a);
  bValidType = isArray(b);
  if (aValidType || bValidType) {
    return aValidType && bValidType ? looseCompareNested(a, b, seen2, looseCompareArrays) : false;
  }
  aValidType = isObject(a);
  bValidType = isObject(b);
  if (aValidType || bValidType) {
    if (!aValidType || !bValidType) {
      return false;
    }
    return looseCompareNested(a, b, seen2, looseCompareObjects);
  }
  return String(a) === String(b);
}
function looseIndexOf(arr, val) {
  return arr.findIndex((item) => looseEqual(item, val));
}
function toComparableString(value) {
  return Object.getPrototypeOf(value) === null && value[Symbol.toPrimitive] == null && typeof value.toString !== "function" && typeof value.valueOf !== "function" ? toTypeString(value) : String(value);
}
const isRef$1 = (val) => {
  return !!(val && val["__v_isRef"] === true);
};
const toDisplayString = (val) => {
  return isString(val) ? val : val == null ? "" : isArray(val) || isObject(val) && (val.toString === objectToString || !isFunction(val.toString)) ? isRef$1(val) ? toDisplayString(val.value) : JSON.stringify(val, replacer, 2) : String(val);
};
const replacer = (_key, val) => {
  if (isRef$1(val)) {
    return replacer(_key, val.value);
  } else if (isMap(val)) {
    return {
      [`Map(${val.size})`]: [...val.entries()].reduce(
        (entries, [key, val2], i) => {
          entries[stringifySymbol(key, i) + " =>"] = val2;
          return entries;
        },
        {}
      )
    };
  } else if (isSet(val)) {
    return {
      [`Set(${val.size})`]: [...val.values()].map((v) => stringifySymbol(v))
    };
  } else if (isSymbol(val)) {
    return stringifySymbol(val);
  } else if (isObject(val) && !isArray(val) && !isPlainObject$1(val)) {
    return String(val);
  }
  return val;
};
const stringifySymbol = (v, i = "") => {
  var _a;
  return (
    // Symbol.description in es2019+ so we need to cast here to pass
    // the lib: es2016 check
    isSymbol(v) ? `Symbol(${(_a = v.description) != null ? _a : i})` : v
  );
};
/**
* @vue/reactivity v3.5.46
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
let activeEffectScope;
class EffectScope {
  // TODO isolatedDeclarations "__v_skip"
  constructor(detached = false) {
    this.detached = detached;
    this._active = true;
    this._on = 0;
    this.effects = [];
    this.cleanups = [];
    this._isPaused = false;
    this._warnOnRun = true;
    this.__v_skip = true;
    if (!detached && activeEffectScope) {
      if (activeEffectScope.active) {
        this.parent = activeEffectScope;
        this.index = (activeEffectScope.scopes || (activeEffectScope.scopes = [])).push(
          this
        ) - 1;
      } else {
        this._active = false;
        this._warnOnRun = false;
      }
    }
  }
  get active() {
    return this._active;
  }
  pause() {
    if (this._active) {
      this._isPaused = true;
      let i, l;
      if (this.scopes) {
        const scopes = this.scopes.slice();
        for (i = 0, l = scopes.length; i < l; i++) {
          scopes[i].pause();
        }
      }
      for (i = 0, l = this.effects.length; i < l; i++) {
        this.effects[i].pause();
      }
    }
  }
  /**
   * Resumes the effect scope, including all child scopes and effects.
   */
  resume() {
    if (this._active) {
      if (this._isPaused) {
        this._isPaused = false;
        let i, l;
        if (this.scopes) {
          const scopes = this.scopes.slice();
          for (i = 0, l = scopes.length; i < l; i++) {
            scopes[i].resume();
          }
        }
        const effects = this.effects.slice();
        for (i = 0, l = effects.length; i < l; i++) {
          effects[i].resume();
        }
      }
    }
  }
  run(fn) {
    if (this._active) {
      const currentEffectScope = activeEffectScope;
      try {
        activeEffectScope = this;
        return fn();
      } finally {
        activeEffectScope = currentEffectScope;
      }
    }
  }
  /**
   * This should only be called on non-detached scopes
   * @internal
   */
  on() {
    if (++this._on === 1) {
      this.prevScope = activeEffectScope;
      activeEffectScope = this;
    }
  }
  /**
   * This should only be called on non-detached scopes
   * @internal
   */
  off() {
    if (this._on > 0 && --this._on === 0) {
      if (activeEffectScope === this) {
        activeEffectScope = this.prevScope;
      } else {
        let current = activeEffectScope;
        while (current) {
          if (current.prevScope === this) {
            current.prevScope = this.prevScope;
            break;
          }
          current = current.prevScope;
        }
      }
      this.prevScope = void 0;
    }
  }
  stop(fromParent) {
    if (this._active) {
      this._active = false;
      let i, l;
      for (i = 0, l = this.effects.length; i < l; i++) {
        this.effects[i].stop();
      }
      this.effects.length = 0;
      for (i = 0, l = this.cleanups.length; i < l; i++) {
        this.cleanups[i]();
      }
      this.cleanups.length = 0;
      if (this.scopes) {
        const scopes = this.scopes.slice();
        for (i = 0, l = scopes.length; i < l; i++) {
          scopes[i].stop(true);
        }
        this.scopes.length = 0;
      }
      if (!this.detached && this.parent && !fromParent) {
        const last = this.parent.scopes.pop();
        if (last && last !== this) {
          this.parent.scopes[this.index] = last;
          last.index = this.index;
        }
      }
      this.parent = void 0;
    }
  }
}
function effectScope(detached) {
  return new EffectScope(detached);
}
function getCurrentScope() {
  return activeEffectScope;
}
function onScopeDispose(fn, failSilently = false) {
  if (activeEffectScope) {
    if (activeEffectScope.active) {
      activeEffectScope.cleanups.push(fn);
    } else {
      fn();
    }
  }
}
let activeSub;
const pausedQueueEffects = /* @__PURE__ */ new WeakSet();
class ReactiveEffect {
  constructor(fn) {
    this.fn = fn;
    this.deps = void 0;
    this.depsTail = void 0;
    this.flags = 1 | 4;
    this.next = void 0;
    this.cleanup = void 0;
    this.scheduler = void 0;
    if (activeEffectScope) {
      if (activeEffectScope.active) {
        activeEffectScope.effects.push(this);
      } else {
        this.flags &= -2;
      }
    }
  }
  pause() {
    this.flags |= 64;
  }
  resume() {
    if (this.flags & 64) {
      this.flags &= -65;
      if (pausedQueueEffects.has(this)) {
        pausedQueueEffects.delete(this);
        this.trigger();
      }
    }
  }
  /**
   * @internal
   */
  notify() {
    if (this.flags & 2 && !(this.flags & 32)) {
      return;
    }
    if (!(this.flags & 8)) {
      batch(this);
    }
  }
  run() {
    if (!(this.flags & 1)) {
      return this.fn();
    }
    this.flags |= 2;
    cleanupEffect(this);
    prepareDeps(this);
    const prevEffect = activeSub;
    const prevShouldTrack = shouldTrack;
    activeSub = this;
    shouldTrack = true;
    try {
      return this.fn();
    } finally {
      cleanupDeps(this);
      activeSub = prevEffect;
      shouldTrack = prevShouldTrack;
      this.flags &= -3;
    }
  }
  stop() {
    if (this.flags & 1) {
      for (let link = this.deps; link; link = link.nextDep) {
        removeSub(link);
      }
      this.deps = this.depsTail = void 0;
      cleanupEffect(this);
      this.onStop && this.onStop();
      this.flags &= -2;
    }
  }
  trigger() {
    if (this.flags & 64) {
      pausedQueueEffects.add(this);
    } else if (this.scheduler) {
      this.scheduler();
    } else {
      this.runIfDirty();
    }
  }
  /**
   * @internal
   */
  runIfDirty() {
    if (isDirty(this)) {
      this.run();
    }
  }
  get dirty() {
    return isDirty(this);
  }
}
let batchDepth = 0;
let batchedSub;
let batchedComputed;
function batch(sub, isComputed2 = false) {
  sub.flags |= 8;
  if (isComputed2) {
    sub.next = batchedComputed;
    batchedComputed = sub;
    return;
  }
  sub.next = batchedSub;
  batchedSub = sub;
}
function startBatch() {
  batchDepth++;
}
function endBatch() {
  if (--batchDepth > 0) {
    return;
  }
  if (batchedComputed) {
    let e = batchedComputed;
    batchedComputed = void 0;
    while (e) {
      const next = e.next;
      e.next = void 0;
      e.flags &= -9;
      e = next;
    }
  }
  let error;
  while (batchedSub) {
    let e = batchedSub;
    batchedSub = void 0;
    while (e) {
      const next = e.next;
      e.next = void 0;
      e.flags &= -9;
      if (e.flags & 1) {
        try {
          ;
          e.trigger();
        } catch (err) {
          if (!error) error = err;
        }
      }
      e = next;
    }
  }
  if (error) throw error;
}
function prepareDeps(sub) {
  for (let link = sub.deps; link; link = link.nextDep) {
    link.version = -1;
    link.prevActiveLink = link.dep.activeLink;
    link.dep.activeLink = link;
  }
}
function cleanupDeps(sub) {
  let head;
  let tail = sub.depsTail;
  let link = tail;
  while (link) {
    const prev = link.prevDep;
    if (link.version === -1) {
      if (link === tail) tail = prev;
      removeSub(link);
      removeDep(link);
    } else {
      head = link;
    }
    link.dep.activeLink = link.prevActiveLink;
    link.prevActiveLink = void 0;
    link = prev;
  }
  sub.deps = head;
  sub.depsTail = tail;
}
function isDirty(sub) {
  for (let link = sub.deps; link; link = link.nextDep) {
    if (link.dep.version !== link.version || link.dep.computed && (refreshComputed(link.dep.computed) || link.dep.version !== link.version)) {
      return true;
    }
  }
  if (sub._dirty) {
    return true;
  }
  return false;
}
function refreshComputed(computed2) {
  if (computed2.flags & 4 && !(computed2.flags & 16)) {
    return;
  }
  computed2.flags &= -17;
  if (computed2.globalVersion === globalVersion) {
    return;
  }
  computed2.globalVersion = globalVersion;
  if (!computed2.isSSR && computed2.flags & 128 && (!computed2.deps && !computed2._dirty || !isDirty(computed2))) {
    return;
  }
  computed2.flags |= 2;
  const dep = computed2.dep;
  const prevSub = activeSub;
  const prevShouldTrack = shouldTrack;
  activeSub = computed2;
  shouldTrack = true;
  try {
    prepareDeps(computed2);
    const value = computed2.fn(computed2._value);
    if (dep.version === 0 || hasChanged(value, computed2._value)) {
      computed2.flags |= 128;
      computed2._value = value;
      dep.version++;
    }
  } catch (err) {
    dep.version++;
    throw err;
  } finally {
    activeSub = prevSub;
    shouldTrack = prevShouldTrack;
    cleanupDeps(computed2);
    computed2.flags &= -3;
  }
}
function removeSub(link, soft = false) {
  const { dep, prevSub, nextSub } = link;
  if (prevSub) {
    prevSub.nextSub = nextSub;
    link.prevSub = void 0;
  }
  if (nextSub) {
    nextSub.prevSub = prevSub;
    link.nextSub = void 0;
  }
  if (dep.subs === link) {
    dep.subs = prevSub;
    if (!prevSub && dep.computed) {
      dep.computed.flags &= -5;
      for (let l = dep.computed.deps; l; l = l.nextDep) {
        removeSub(l, true);
      }
    }
  }
  if (!soft && !--dep.sc && dep.map) {
    dep.map.delete(dep.key);
  }
}
function removeDep(link) {
  const { prevDep, nextDep } = link;
  if (prevDep) {
    prevDep.nextDep = nextDep;
    link.prevDep = void 0;
  }
  if (nextDep) {
    nextDep.prevDep = prevDep;
    link.nextDep = void 0;
  }
}
let shouldTrack = true;
const trackStack = [];
function pauseTracking() {
  trackStack.push(shouldTrack);
  shouldTrack = false;
}
function resetTracking() {
  const last = trackStack.pop();
  shouldTrack = last === void 0 ? true : last;
}
function cleanupEffect(e) {
  const { cleanup } = e;
  e.cleanup = void 0;
  if (cleanup) {
    const prevSub = activeSub;
    activeSub = void 0;
    try {
      cleanup();
    } finally {
      activeSub = prevSub;
    }
  }
}
let globalVersion = 0;
class Link {
  constructor(sub, dep) {
    this.sub = sub;
    this.dep = dep;
    this.version = dep.version;
    this.nextDep = this.prevDep = this.nextSub = this.prevSub = this.prevActiveLink = void 0;
  }
}
class Dep {
  // TODO isolatedDeclarations "__v_skip"
  constructor(computed2) {
    this.computed = computed2;
    this.version = 0;
    this.activeLink = void 0;
    this.subs = void 0;
    this.map = void 0;
    this.key = void 0;
    this.sc = 0;
    this.__v_skip = true;
  }
  track(debugInfo) {
    if (!activeSub || !shouldTrack || activeSub === this.computed) {
      return;
    }
    let link = this.activeLink;
    if (link === void 0 || link.sub !== activeSub) {
      link = this.activeLink = new Link(activeSub, this);
      if (!activeSub.deps) {
        activeSub.deps = activeSub.depsTail = link;
      } else {
        link.prevDep = activeSub.depsTail;
        activeSub.depsTail.nextDep = link;
        activeSub.depsTail = link;
      }
      addSub(link);
    } else if (link.version === -1) {
      link.version = this.version;
      if (link.nextDep) {
        const next = link.nextDep;
        next.prevDep = link.prevDep;
        if (link.prevDep) {
          link.prevDep.nextDep = next;
        }
        link.prevDep = activeSub.depsTail;
        link.nextDep = void 0;
        activeSub.depsTail.nextDep = link;
        activeSub.depsTail = link;
        if (activeSub.deps === link) {
          activeSub.deps = next;
        }
      }
    }
    return link;
  }
  trigger(debugInfo) {
    this.version++;
    globalVersion++;
    this.notify(debugInfo);
  }
  notify(debugInfo) {
    startBatch();
    try {
      if (false) ;
      for (let link = this.subs; link; link = link.prevSub) {
        if (link.sub.notify()) {
          ;
          link.sub.dep.notify();
        }
      }
    } finally {
      endBatch();
    }
  }
}
function addSub(link) {
  link.dep.sc++;
  if (link.sub.flags & 4) {
    const computed2 = link.dep.computed;
    if (computed2 && !link.dep.subs) {
      computed2.flags |= 4 | 16;
      for (let l = computed2.deps; l; l = l.nextDep) {
        addSub(l);
      }
    }
    const currentTail = link.dep.subs;
    if (currentTail !== link) {
      link.prevSub = currentTail;
      if (currentTail) currentTail.nextSub = link;
    }
    link.dep.subs = link;
  }
}
const targetMap = /* @__PURE__ */ new WeakMap();
const ITERATE_KEY = /* @__PURE__ */ Symbol(
  ""
);
const MAP_KEY_ITERATE_KEY = /* @__PURE__ */ Symbol(
  ""
);
const ARRAY_ITERATE_KEY = /* @__PURE__ */ Symbol(
  ""
);
function track(target, type, key) {
  if (shouldTrack && activeSub) {
    let depsMap = targetMap.get(target);
    if (!depsMap) {
      targetMap.set(target, depsMap = /* @__PURE__ */ new Map());
    }
    let dep = depsMap.get(key);
    if (!dep) {
      depsMap.set(key, dep = new Dep());
      dep.map = depsMap;
      dep.key = key;
    }
    {
      dep.track();
    }
  }
}
function trigger(target, type, key, newValue, oldValue, oldTarget) {
  const depsMap = targetMap.get(target);
  if (!depsMap) {
    globalVersion++;
    return;
  }
  const run = (dep) => {
    if (dep) {
      {
        dep.trigger();
      }
    }
  };
  startBatch();
  if (type === "clear") {
    depsMap.forEach(run);
  } else {
    const targetIsArray = isArray(target);
    const isArrayIndex = targetIsArray && isIntegerKey(key);
    if (targetIsArray && key === "length") {
      const newLength = Number(newValue);
      depsMap.forEach((dep, key2) => {
        if (key2 === "length" || key2 === ARRAY_ITERATE_KEY || !isSymbol(key2) && key2 >= newLength) {
          run(dep);
        }
      });
    } else {
      if (key !== void 0 || depsMap.has(void 0)) {
        run(depsMap.get(key));
      }
      if (isArrayIndex) {
        run(depsMap.get(ARRAY_ITERATE_KEY));
      }
      switch (type) {
        case "add":
          if (!targetIsArray) {
            run(depsMap.get(ITERATE_KEY));
            if (isMap(target)) {
              run(depsMap.get(MAP_KEY_ITERATE_KEY));
            }
          } else if (isArrayIndex) {
            run(depsMap.get("length"));
          }
          break;
        case "delete":
          if (!targetIsArray) {
            run(depsMap.get(ITERATE_KEY));
            if (isMap(target)) {
              run(depsMap.get(MAP_KEY_ITERATE_KEY));
            }
          }
          break;
        case "set":
          if (isMap(target)) {
            run(depsMap.get(ITERATE_KEY));
          }
          break;
      }
    }
  }
  endBatch();
}
function getDepFromReactive(object, key) {
  const depMap = targetMap.get(object);
  return depMap && depMap.get(key);
}
function reactiveReadArray(array) {
  const raw = /* @__PURE__ */ toRaw(array);
  if (raw === array) return raw;
  track(raw, "iterate", ARRAY_ITERATE_KEY);
  if (/* @__PURE__ */ isShallow(array)) return raw;
  if (!/* @__PURE__ */ isReadonly(array)) return raw.map(toReactive);
  return /* @__PURE__ */ isReactive(array) ? raw.map((item) => toReadonly(toReactive(item))) : raw.map(toReadonly);
}
function shallowReadArray(arr) {
  track(arr = /* @__PURE__ */ toRaw(arr), "iterate", ARRAY_ITERATE_KEY);
  return arr;
}
function toWrapped(target, item) {
  if (/* @__PURE__ */ isReadonly(target)) {
    return /* @__PURE__ */ isReactive(target) ? toReadonly(toReactive(item)) : toReadonly(item);
  }
  return toReactive(item);
}
const arrayInstrumentations = {
  __proto__: null,
  [Symbol.iterator]() {
    return iterator(this, Symbol.iterator, (item) => toWrapped(this, item));
  },
  concat(...args) {
    return reactiveReadArray(this).concat(
      ...args.map((x) => isArray(x) ? reactiveReadArray(x) : x)
    );
  },
  entries() {
    return iterator(this, "entries", (value) => {
      value[1] = toWrapped(this, value[1]);
      return value;
    });
  },
  every(fn, thisArg) {
    return apply(this, "every", fn, thisArg, void 0, arguments);
  },
  filter(fn, thisArg) {
    return apply(
      this,
      "filter",
      fn,
      thisArg,
      (v) => v.map((item) => toWrapped(this, item)),
      arguments
    );
  },
  find(fn, thisArg) {
    return apply(
      this,
      "find",
      fn,
      thisArg,
      (item) => toWrapped(this, item),
      arguments
    );
  },
  findIndex(fn, thisArg) {
    return apply(this, "findIndex", fn, thisArg, void 0, arguments);
  },
  findLast(fn, thisArg) {
    return apply(
      this,
      "findLast",
      fn,
      thisArg,
      (item) => toWrapped(this, item),
      arguments
    );
  },
  findLastIndex(fn, thisArg) {
    return apply(this, "findLastIndex", fn, thisArg, void 0, arguments);
  },
  // flat, flatMap could benefit from ARRAY_ITERATE but are not straight-forward to implement
  forEach(fn, thisArg) {
    return apply(this, "forEach", fn, thisArg, void 0, arguments);
  },
  includes(...args) {
    return searchProxy(this, "includes", args);
  },
  indexOf(...args) {
    return searchProxy(this, "indexOf", args);
  },
  join(separator) {
    return reactiveReadArray(this).join(separator);
  },
  // keys() iterator only reads `length`, no optimization required
  lastIndexOf(...args) {
    return searchProxy(this, "lastIndexOf", args);
  },
  map(fn, thisArg) {
    return apply(this, "map", fn, thisArg, void 0, arguments);
  },
  pop() {
    return noTracking(this, "pop");
  },
  push(...args) {
    return noTracking(this, "push", args);
  },
  reduce(fn, ...args) {
    return reduce(this, "reduce", fn, args);
  },
  reduceRight(fn, ...args) {
    return reduce(this, "reduceRight", fn, args);
  },
  shift() {
    return noTracking(this, "shift");
  },
  // slice could use ARRAY_ITERATE but also seems to beg for range tracking
  some(fn, thisArg) {
    return apply(this, "some", fn, thisArg, void 0, arguments);
  },
  splice(...args) {
    return noTracking(this, "splice", args);
  },
  toReversed() {
    return reactiveReadArray(this).toReversed();
  },
  toSorted(comparer) {
    return reactiveReadArray(this).toSorted(comparer);
  },
  toSpliced(...args) {
    return reactiveReadArray(this).toSpliced(...args);
  },
  unshift(...args) {
    return noTracking(this, "unshift", args);
  },
  values() {
    return iterator(this, "values", (item) => toWrapped(this, item));
  }
};
function iterator(self2, method, wrapValue) {
  const arr = shallowReadArray(self2);
  const methodFn = arr[method];
  const iter = methodFn.call(arr);
  if (arr !== self2 && !/* @__PURE__ */ isShallow(self2)) {
    if (iter[Symbol.toStringTag] === "Array Iterator") {
      const wrapped = Object.create(Object.getPrototypeOf(iter));
      wrapped.next = () => wrapResult(iter.next(), wrapValue);
      if (methodFn !== arrayProto[method]) {
        Object.defineProperties(wrapped, {
          return: {
            get() {
              const fn = iter.return;
              return typeof fn === "function" ? fn.bind(iter) : fn;
            }
          },
          throw: {
            get() {
              const fn = iter.throw;
              return typeof fn === "function" ? fn.bind(iter) : fn;
            }
          }
        });
      }
      return wrapped;
    }
    iter._next = iter.next;
    iter.next = () => wrapResult(iter._next(), wrapValue);
  }
  return iter;
}
function wrapResult(result, wrapValue) {
  if (!result.done) {
    result.value = wrapValue(result.value);
  }
  return result;
}
const arrayProto = Array.prototype;
function apply(self2, method, fn, thisArg, wrappedRetFn, args) {
  const arr = shallowReadArray(self2);
  const needsWrap = arr !== self2 && !/* @__PURE__ */ isShallow(self2);
  const methodFn = arr[method];
  if (methodFn !== arrayProto[method]) {
    const result2 = methodFn.apply(self2, args);
    return needsWrap ? toReactive(result2) : result2;
  }
  let wrappedFn = fn;
  if (arr !== self2) {
    if (needsWrap) {
      wrappedFn = function(item, index) {
        return fn.call(this, toWrapped(self2, item), index, self2);
      };
    } else if (fn.length > 2) {
      wrappedFn = function(item, index) {
        return fn.call(this, item, index, self2);
      };
    }
  }
  const result = methodFn.call(arr, wrappedFn, thisArg);
  return needsWrap && wrappedRetFn ? wrappedRetFn(result) : result;
}
function reduce(self2, method, fn, args) {
  const arr = shallowReadArray(self2);
  const needsWrap = arr !== self2 && !/* @__PURE__ */ isShallow(self2);
  let wrappedFn = fn;
  let wrapInitialAccumulator = false;
  if (arr !== self2) {
    if (needsWrap) {
      wrapInitialAccumulator = args.length === 0;
      wrappedFn = function(acc, item, index) {
        if (wrapInitialAccumulator) {
          wrapInitialAccumulator = false;
          acc = toWrapped(self2, acc);
        }
        return fn.call(this, acc, toWrapped(self2, item), index, self2);
      };
    } else if (fn.length > 3) {
      wrappedFn = function(acc, item, index) {
        return fn.call(this, acc, item, index, self2);
      };
    }
  }
  const result = arr[method](wrappedFn, ...args);
  return wrapInitialAccumulator ? toWrapped(self2, result) : result;
}
function searchProxy(self2, method, args) {
  const arr = /* @__PURE__ */ toRaw(self2);
  track(arr, "iterate", ARRAY_ITERATE_KEY);
  const res = arr[method](...args);
  if ((res === -1 || res === false) && /* @__PURE__ */ isProxy(args[0])) {
    args[0] = /* @__PURE__ */ toRaw(args[0]);
    return arr[method](...args);
  }
  return res;
}
function noTracking(self2, method, args = []) {
  pauseTracking();
  startBatch();
  const res = (/* @__PURE__ */ toRaw(self2))[method].apply(self2, args);
  endBatch();
  resetTracking();
  return res;
}
const isNonTrackableKeys = /* @__PURE__ */ makeMap(`__proto__,__v_isRef,__isVue`);
const builtInSymbols = /* @__PURE__ */ new Set(
  /* @__PURE__ */ Object.getOwnPropertyNames(Symbol).filter((key) => key !== "arguments" && key !== "caller").map((key) => Symbol[key]).filter(isSymbol)
);
function hasOwnProperty(key) {
  if (!isSymbol(key)) key = String(key);
  const obj = /* @__PURE__ */ toRaw(this);
  track(obj, "has", key);
  return obj.hasOwnProperty(key);
}
class BaseReactiveHandler {
  constructor(_isReadonly = false, _isShallow = false) {
    this._isReadonly = _isReadonly;
    this._isShallow = _isShallow;
  }
  get(target, key, receiver) {
    if (key === "__v_skip") return target["__v_skip"];
    const isReadonly2 = this._isReadonly, isShallow2 = this._isShallow;
    if (key === "__v_isReactive") {
      return !isReadonly2;
    } else if (key === "__v_isReadonly") {
      return isReadonly2;
    } else if (key === "__v_isShallow") {
      return isShallow2;
    } else if (key === "__v_raw") {
      if (receiver === (isReadonly2 ? isShallow2 ? shallowReadonlyMap : readonlyMap : isShallow2 ? shallowReactiveMap : reactiveMap).get(target) || // receiver is not the reactive proxy, but has the same prototype
      // this means the receiver is a user proxy of the reactive proxy
      Object.getPrototypeOf(target) === Object.getPrototypeOf(receiver)) {
        return target;
      }
      return;
    }
    const targetIsArray = isArray(target);
    if (!isReadonly2) {
      let fn;
      if (targetIsArray && (fn = arrayInstrumentations[key])) {
        return fn;
      }
      if (key === "hasOwnProperty") {
        return hasOwnProperty;
      }
    }
    const res = Reflect.get(
      target,
      key,
      // if this is a proxy wrapping a ref, return methods using the raw ref
      // as receiver so that we don't have to call `toRaw` on the ref in all
      // its class methods
      /* @__PURE__ */ isRef(target) ? target : receiver
    );
    if (isSymbol(key) ? builtInSymbols.has(key) : isNonTrackableKeys(key)) {
      return res;
    }
    if (!isReadonly2) {
      track(target, "get", key);
    }
    if (isShallow2) {
      return res;
    }
    if (/* @__PURE__ */ isRef(res)) {
      const value = targetIsArray && isIntegerKey(key) ? res : res.value;
      return isReadonly2 && isObject(value) ? /* @__PURE__ */ readonly(value) : value;
    }
    if (isObject(res)) {
      return isReadonly2 ? /* @__PURE__ */ readonly(res) : /* @__PURE__ */ reactive(res);
    }
    return res;
  }
}
class MutableReactiveHandler extends BaseReactiveHandler {
  constructor(isShallow2 = false) {
    super(false, isShallow2);
  }
  set(target, key, value, receiver) {
    let oldValue = target[key];
    const isArrayWithIntegerKey = isArray(target) && isIntegerKey(key);
    if (!this._isShallow) {
      const isOldValueReadonly = /* @__PURE__ */ isReadonly(oldValue);
      if (!/* @__PURE__ */ isShallow(value) && !/* @__PURE__ */ isReadonly(value)) {
        oldValue = /* @__PURE__ */ toRaw(oldValue);
        value = /* @__PURE__ */ toRaw(value);
      }
      if (!isArrayWithIntegerKey && /* @__PURE__ */ isRef(oldValue) && !/* @__PURE__ */ isRef(value)) {
        if (isOldValueReadonly) {
          return true;
        } else {
          oldValue.value = value;
          return true;
        }
      }
    }
    const hadKey = isArrayWithIntegerKey ? Number(key) < target.length : hasOwn(target, key);
    const result = Reflect.set(
      target,
      key,
      value,
      /* @__PURE__ */ isRef(target) ? target : receiver
    );
    if (target === /* @__PURE__ */ toRaw(receiver) && result) {
      if (!hadKey) {
        trigger(target, "add", key, value);
      } else if (hasChanged(value, oldValue)) {
        trigger(target, "set", key, value);
      }
    }
    return result;
  }
  deleteProperty(target, key) {
    const hadKey = hasOwn(target, key);
    target[key];
    const result = Reflect.deleteProperty(target, key);
    if (result && hadKey) {
      trigger(target, "delete", key, void 0);
    }
    return result;
  }
  has(target, key) {
    const result = Reflect.has(target, key);
    if (!isSymbol(key) || !builtInSymbols.has(key)) {
      track(target, "has", key);
    }
    return result;
  }
  ownKeys(target) {
    track(
      target,
      "iterate",
      isArray(target) ? "length" : ITERATE_KEY
    );
    return Reflect.ownKeys(target);
  }
}
class ReadonlyReactiveHandler extends BaseReactiveHandler {
  constructor(isShallow2 = false) {
    super(true, isShallow2);
  }
  set(target, key) {
    return true;
  }
  deleteProperty(target, key) {
    return true;
  }
}
const mutableHandlers = /* @__PURE__ */ new MutableReactiveHandler();
const readonlyHandlers = /* @__PURE__ */ new ReadonlyReactiveHandler();
const shallowReactiveHandlers = /* @__PURE__ */ new MutableReactiveHandler(true);
const shallowReadonlyHandlers = /* @__PURE__ */ new ReadonlyReactiveHandler(true);
const toShallow = (value) => value;
const getProto = (v) => Reflect.getPrototypeOf(v);
function createIterableMethod(method, isReadonly2, isShallow2) {
  return function(...args) {
    const target = this["__v_raw"];
    const rawTarget = /* @__PURE__ */ toRaw(target);
    const targetIsMap = isMap(rawTarget);
    const isPair = method === "entries" || method === Symbol.iterator && targetIsMap;
    const isKeyOnly = method === "keys" && targetIsMap;
    const innerIterator = target[method](...args);
    const wrap = isShallow2 ? toShallow : isReadonly2 ? toReadonly : toReactive;
    !isReadonly2 && track(
      rawTarget,
      "iterate",
      isKeyOnly ? MAP_KEY_ITERATE_KEY : ITERATE_KEY
    );
    return extend(
      // inheriting all iterator properties
      Object.create(innerIterator),
      {
        // iterator protocol
        next() {
          const { value, done } = innerIterator.next();
          return done ? { value, done } : {
            value: isPair ? [wrap(value[0]), wrap(value[1])] : wrap(value),
            done
          };
        }
      }
    );
  };
}
function createReadonlyMethod(type) {
  return function(...args) {
    return type === "delete" ? false : type === "clear" ? void 0 : this;
  };
}
function createInstrumentations(readonly2, shallow) {
  const instrumentations = {
    get(key) {
      const target = this["__v_raw"];
      const rawTarget = /* @__PURE__ */ toRaw(target);
      const rawKey = /* @__PURE__ */ toRaw(key);
      if (!readonly2) {
        if (hasChanged(key, rawKey)) {
          track(rawTarget, "get", key);
        }
        track(rawTarget, "get", rawKey);
      }
      const { has } = getProto(rawTarget);
      const wrap = shallow ? toShallow : readonly2 ? toReadonly : toReactive;
      if (has.call(rawTarget, key)) {
        return wrap(target.get(key));
      } else if (has.call(rawTarget, rawKey)) {
        return wrap(target.get(rawKey));
      } else if (target !== rawTarget) {
        target.get(key);
      }
    },
    get size() {
      const target = this["__v_raw"];
      !readonly2 && track(/* @__PURE__ */ toRaw(target), "iterate", ITERATE_KEY);
      return target.size;
    },
    has(key) {
      const target = this["__v_raw"];
      const rawTarget = /* @__PURE__ */ toRaw(target);
      const rawKey = /* @__PURE__ */ toRaw(key);
      if (!readonly2) {
        if (hasChanged(key, rawKey)) {
          track(rawTarget, "has", key);
        }
        track(rawTarget, "has", rawKey);
      }
      return key === rawKey ? target.has(key) : target.has(key) || target.has(rawKey);
    },
    forEach(callback, thisArg) {
      const observed = this;
      const target = observed["__v_raw"];
      const rawTarget = /* @__PURE__ */ toRaw(target);
      const wrap = shallow ? toShallow : readonly2 ? toReadonly : toReactive;
      !readonly2 && track(rawTarget, "iterate", ITERATE_KEY);
      return target.forEach((value, key) => {
        return callback.call(thisArg, wrap(value), wrap(key), observed);
      });
    }
  };
  extend(
    instrumentations,
    readonly2 ? {
      add: createReadonlyMethod("add"),
      set: createReadonlyMethod("set"),
      delete: createReadonlyMethod("delete"),
      clear: createReadonlyMethod("clear")
    } : {
      add(value) {
        const target = /* @__PURE__ */ toRaw(this);
        const proto = getProto(target);
        const rawValue = /* @__PURE__ */ toRaw(value);
        const valueToAdd = !shallow && !/* @__PURE__ */ isShallow(value) && !/* @__PURE__ */ isReadonly(value) ? rawValue : value;
        const hadKey = proto.has.call(target, valueToAdd) || hasChanged(value, valueToAdd) && proto.has.call(target, value) || hasChanged(rawValue, valueToAdd) && proto.has.call(target, rawValue);
        if (!hadKey) {
          target.add(valueToAdd);
          trigger(target, "add", valueToAdd, valueToAdd);
        }
        return this;
      },
      set(key, value) {
        if (!shallow && !/* @__PURE__ */ isShallow(value) && !/* @__PURE__ */ isReadonly(value)) {
          value = /* @__PURE__ */ toRaw(value);
        }
        const target = /* @__PURE__ */ toRaw(this);
        const { has, get } = getProto(target);
        let hadKey = has.call(target, key);
        if (!hadKey) {
          key = /* @__PURE__ */ toRaw(key);
          hadKey = has.call(target, key);
        }
        const oldValue = get.call(target, key);
        target.set(key, value);
        if (!hadKey) {
          trigger(target, "add", key, value);
        } else if (hasChanged(value, oldValue)) {
          trigger(target, "set", key, value);
        }
        return this;
      },
      delete(key) {
        const target = /* @__PURE__ */ toRaw(this);
        const { has, get } = getProto(target);
        let hadKey = has.call(target, key);
        if (!hadKey) {
          key = /* @__PURE__ */ toRaw(key);
          hadKey = has.call(target, key);
        }
        get ? get.call(target, key) : void 0;
        const result = target.delete(key);
        if (hadKey) {
          trigger(target, "delete", key, void 0);
        }
        return result;
      },
      clear() {
        const target = /* @__PURE__ */ toRaw(this);
        const hadItems = target.size !== 0;
        const result = target.clear();
        if (hadItems) {
          trigger(
            target,
            "clear",
            void 0,
            void 0
          );
        }
        return result;
      }
    }
  );
  const iteratorMethods = [
    "keys",
    "values",
    "entries",
    Symbol.iterator
  ];
  iteratorMethods.forEach((method) => {
    instrumentations[method] = createIterableMethod(method, readonly2, shallow);
  });
  return instrumentations;
}
function createInstrumentationGetter(isReadonly2, shallow) {
  const instrumentations = createInstrumentations(isReadonly2, shallow);
  return (target, key, receiver) => {
    if (key === "__v_isReactive") {
      return !isReadonly2;
    } else if (key === "__v_isReadonly") {
      return isReadonly2;
    } else if (key === "__v_isShallow") {
      return shallow;
    } else if (key === "__v_raw") {
      return target;
    }
    return Reflect.get(
      hasOwn(instrumentations, key) && key in target ? instrumentations : target,
      key,
      receiver
    );
  };
}
const mutableCollectionHandlers = {
  get: /* @__PURE__ */ createInstrumentationGetter(false, false)
};
const shallowCollectionHandlers = {
  get: /* @__PURE__ */ createInstrumentationGetter(false, true)
};
const readonlyCollectionHandlers = {
  get: /* @__PURE__ */ createInstrumentationGetter(true, false)
};
const shallowReadonlyCollectionHandlers = {
  get: /* @__PURE__ */ createInstrumentationGetter(true, true)
};
const reactiveMap = /* @__PURE__ */ new WeakMap();
const shallowReactiveMap = /* @__PURE__ */ new WeakMap();
const readonlyMap = /* @__PURE__ */ new WeakMap();
const shallowReadonlyMap = /* @__PURE__ */ new WeakMap();
function targetTypeMap(rawType) {
  switch (rawType) {
    case "Object":
    case "Array":
      return 1;
    case "Map":
    case "Set":
    case "WeakMap":
    case "WeakSet":
      return 2;
    default:
      return 0;
  }
}
// @__NO_SIDE_EFFECTS__
function reactive(target) {
  if (/* @__PURE__ */ isReadonly(target)) {
    return target;
  }
  return createReactiveObject(
    target,
    false,
    mutableHandlers,
    mutableCollectionHandlers,
    reactiveMap
  );
}
// @__NO_SIDE_EFFECTS__
function shallowReactive(target) {
  return createReactiveObject(
    target,
    false,
    shallowReactiveHandlers,
    shallowCollectionHandlers,
    shallowReactiveMap
  );
}
// @__NO_SIDE_EFFECTS__
function readonly(target) {
  return createReactiveObject(
    target,
    true,
    readonlyHandlers,
    readonlyCollectionHandlers,
    readonlyMap
  );
}
// @__NO_SIDE_EFFECTS__
function shallowReadonly(target) {
  return createReactiveObject(
    target,
    true,
    shallowReadonlyHandlers,
    shallowReadonlyCollectionHandlers,
    shallowReadonlyMap
  );
}
function createReactiveObject(target, isReadonly2, baseHandlers, collectionHandlers, proxyMap) {
  if (!isObject(target)) {
    return target;
  }
  if (target["__v_raw"] && !(isReadonly2 && target["__v_isReactive"])) {
    return target;
  }
  if (target["__v_skip"] || !Object.isExtensible(target)) {
    return target;
  }
  const existingProxy = proxyMap.get(target);
  if (existingProxy) {
    return existingProxy;
  }
  const targetType = targetTypeMap(toRawType(target));
  if (targetType === 0) {
    return target;
  }
  const proxy = new Proxy(
    target,
    targetType === 2 ? collectionHandlers : baseHandlers
  );
  proxyMap.set(target, proxy);
  return proxy;
}
// @__NO_SIDE_EFFECTS__
function isReactive(value) {
  if (/* @__PURE__ */ isReadonly(value)) {
    return /* @__PURE__ */ isReactive(value["__v_raw"]);
  }
  return !!(value && value["__v_isReactive"]);
}
// @__NO_SIDE_EFFECTS__
function isReadonly(value) {
  return !!(value && value["__v_isReadonly"]);
}
// @__NO_SIDE_EFFECTS__
function isShallow(value) {
  return !!(value && value["__v_isShallow"]);
}
// @__NO_SIDE_EFFECTS__
function isProxy(value) {
  return value ? !!value["__v_raw"] : false;
}
// @__NO_SIDE_EFFECTS__
function toRaw(observed) {
  const raw = observed && observed["__v_raw"];
  return raw ? /* @__PURE__ */ toRaw(raw) : observed;
}
function markRaw(value) {
  if (!hasOwn(value, "__v_skip") && Object.isExtensible(value)) {
    def(value, "__v_skip", true);
  }
  return value;
}
const toReactive = (value) => isObject(value) ? /* @__PURE__ */ reactive(value) : value;
const toReadonly = (value) => isObject(value) ? /* @__PURE__ */ readonly(value) : value;
// @__NO_SIDE_EFFECTS__
function isRef(r) {
  return r ? r["__v_isRef"] === true : false;
}
// @__NO_SIDE_EFFECTS__
function ref(value) {
  return createRef(value, false);
}
// @__NO_SIDE_EFFECTS__
function shallowRef(value) {
  return createRef(value, true);
}
function createRef(rawValue, shallow) {
  if (/* @__PURE__ */ isRef(rawValue)) {
    return rawValue;
  }
  return new RefImpl(rawValue, shallow);
}
class RefImpl {
  constructor(value, isShallow2) {
    this.dep = new Dep();
    this["__v_isRef"] = true;
    this["__v_isShallow"] = false;
    this._rawValue = isShallow2 ? value : /* @__PURE__ */ toRaw(value);
    this._value = isShallow2 ? value : toReactive(value);
    this["__v_isShallow"] = isShallow2;
  }
  get value() {
    {
      this.dep.track();
    }
    return this._value;
  }
  set value(newValue) {
    const oldValue = this._rawValue;
    const useDirectValue = this["__v_isShallow"] || /* @__PURE__ */ isShallow(newValue) || /* @__PURE__ */ isReadonly(newValue);
    newValue = useDirectValue ? newValue : /* @__PURE__ */ toRaw(newValue);
    if (hasChanged(newValue, oldValue)) {
      this._rawValue = newValue;
      this._value = useDirectValue ? newValue : toReactive(newValue);
      {
        this.dep.trigger();
      }
    }
  }
}
function unref(ref2) {
  return /* @__PURE__ */ isRef(ref2) ? ref2.value : ref2;
}
const shallowUnwrapHandlers = {
  get: (target, key, receiver) => key === "__v_raw" ? target : unref(Reflect.get(target, key, receiver)),
  set: (target, key, value, receiver) => {
    const oldValue = target[key];
    if (/* @__PURE__ */ isRef(oldValue) && !/* @__PURE__ */ isRef(value)) {
      oldValue.value = value;
      return true;
    } else {
      return Reflect.set(target, key, value, receiver);
    }
  }
};
function proxyRefs(objectWithRefs) {
  return /* @__PURE__ */ isReactive(objectWithRefs) ? objectWithRefs : new Proxy(objectWithRefs, shallowUnwrapHandlers);
}
// @__NO_SIDE_EFFECTS__
function toRefs(object) {
  const ret = isArray(object) ? new Array(object.length) : {};
  for (const key in object) {
    ret[key] = propertyToRef(object, key);
  }
  return ret;
}
class ObjectRefImpl {
  constructor(_object, key, _defaultValue) {
    this._object = _object;
    this._defaultValue = _defaultValue;
    this["__v_isRef"] = true;
    this._value = void 0;
    this._key = isSymbol(key) ? key : String(key);
    this._raw = /* @__PURE__ */ toRaw(_object);
    let shallow = true;
    let obj = _object;
    if (!isArray(_object) || isSymbol(this._key) || !isIntegerKey(this._key)) {
      do {
        shallow = !/* @__PURE__ */ isProxy(obj) || /* @__PURE__ */ isShallow(obj);
      } while (shallow && (obj = obj["__v_raw"]));
    }
    this._shallow = shallow;
  }
  get value() {
    let val = this._object[this._key];
    if (this._shallow) {
      val = unref(val);
    }
    return this._value = val === void 0 ? this._defaultValue : val;
  }
  set value(newVal) {
    if (this._shallow && /* @__PURE__ */ isRef(this._raw[this._key])) {
      const nestedRef = this._object[this._key];
      if (/* @__PURE__ */ isRef(nestedRef)) {
        nestedRef.value = newVal;
        return;
      }
    }
    this._object[this._key] = newVal;
  }
  get dep() {
    return getDepFromReactive(this._raw, this._key);
  }
}
function propertyToRef(source, key, defaultValue) {
  return new ObjectRefImpl(source, key, defaultValue);
}
class ComputedRefImpl {
  constructor(fn, setter, isSSR) {
    this.fn = fn;
    this.setter = setter;
    this._value = void 0;
    this.dep = new Dep(this);
    this.__v_isRef = true;
    this.deps = void 0;
    this.depsTail = void 0;
    this.flags = 16;
    this.globalVersion = globalVersion - 1;
    this.next = void 0;
    this.effect = this;
    this["__v_isReadonly"] = !setter;
    this.isSSR = isSSR;
  }
  /**
   * @internal
   */
  notify() {
    this.flags |= 16;
    if (!(this.flags & 8) && // avoid infinite self recursion
    activeSub !== this) {
      batch(this, true);
      return true;
    }
  }
  get value() {
    const link = this.dep.track();
    refreshComputed(this);
    if (link) {
      link.version = this.dep.version;
    }
    return this._value;
  }
  set value(newValue) {
    if (this.setter) {
      this.setter(newValue);
    }
  }
}
// @__NO_SIDE_EFFECTS__
function computed$1(getterOrOptions, debugOptions, isSSR = false) {
  let getter;
  let setter;
  if (isFunction(getterOrOptions)) {
    getter = getterOrOptions;
  } else {
    getter = getterOrOptions.get;
    setter = getterOrOptions.set;
  }
  const cRef = new ComputedRefImpl(getter, setter, isSSR);
  return cRef;
}
const INITIAL_WATCHER_VALUE = {};
const cleanupMap = /* @__PURE__ */ new WeakMap();
let activeWatcher = void 0;
function onWatcherCleanup(cleanupFn, failSilently = false, owner = activeWatcher) {
  if (owner) {
    let cleanups = cleanupMap.get(owner);
    if (!cleanups) cleanupMap.set(owner, cleanups = []);
    cleanups.push(cleanupFn);
  }
}
function watch$1(source, cb, options = EMPTY_OBJ) {
  const { immediate, deep, once, scheduler, augmentJob, call } = options;
  const reactiveGetter = (source2) => {
    if (deep) return source2;
    if (/* @__PURE__ */ isShallow(source2) || deep === false || deep === 0)
      return traverse(source2, 1);
    return traverse(source2);
  };
  let effect2;
  let getter;
  let cleanup;
  let boundCleanup;
  let forceTrigger = false;
  let isMultiSource = false;
  if (/* @__PURE__ */ isRef(source)) {
    getter = () => source.value;
    forceTrigger = /* @__PURE__ */ isShallow(source);
  } else if (/* @__PURE__ */ isReactive(source)) {
    getter = () => reactiveGetter(source);
    forceTrigger = true;
  } else if (isArray(source)) {
    isMultiSource = true;
    forceTrigger = source.some((s) => /* @__PURE__ */ isReactive(s) || /* @__PURE__ */ isShallow(s));
    getter = () => source.map((s) => {
      if (/* @__PURE__ */ isRef(s)) {
        return s.value;
      } else if (/* @__PURE__ */ isReactive(s)) {
        return reactiveGetter(s);
      } else if (isFunction(s)) {
        return call ? call(s, 2) : s();
      } else ;
    });
  } else if (isFunction(source)) {
    if (cb) {
      getter = call ? () => call(source, 2) : source;
    } else {
      getter = () => {
        if (cleanup) {
          pauseTracking();
          try {
            cleanup();
          } finally {
            resetTracking();
          }
        }
        const currentEffect = activeWatcher;
        activeWatcher = effect2;
        try {
          return call ? call(source, 3, [boundCleanup]) : source(boundCleanup);
        } finally {
          activeWatcher = currentEffect;
        }
      };
    }
  } else {
    getter = NOOP;
  }
  if (cb && deep) {
    const baseGetter = getter;
    const depth = deep === true ? Infinity : deep;
    getter = () => traverse(baseGetter(), depth);
  }
  const scope = getCurrentScope();
  const watchHandle = () => {
    effect2.stop();
    if (scope && scope.active) {
      remove(scope.effects, effect2);
    }
  };
  if (once && cb) {
    const _cb = cb;
    cb = (...args) => {
      try {
        return _cb(...args);
      } finally {
        watchHandle();
      }
    };
  }
  let oldValue = isMultiSource ? new Array(source.length).fill(INITIAL_WATCHER_VALUE) : INITIAL_WATCHER_VALUE;
  const job = (immediateFirstRun) => {
    if (!(effect2.flags & 1) || !effect2.dirty && !immediateFirstRun) {
      return;
    }
    if (cb) {
      const newValue = effect2.run();
      if (immediateFirstRun || deep || forceTrigger || (isMultiSource ? newValue.some((v, i) => hasChanged(v, oldValue[i])) : hasChanged(newValue, oldValue))) {
        const currentWatcher = activeWatcher;
        pauseTracking();
        try {
          if (cleanup) {
            cleanup();
          }
          activeWatcher = effect2;
          const args = [
            newValue,
            // pass undefined as the old value when it's changed for the first time
            oldValue === INITIAL_WATCHER_VALUE ? void 0 : isMultiSource && oldValue[0] === INITIAL_WATCHER_VALUE ? [] : oldValue,
            boundCleanup
          ];
          oldValue = newValue;
          call ? call(cb, 3, args) : (
            // @ts-expect-error
            cb(...args)
          );
        } finally {
          activeWatcher = currentWatcher;
          resetTracking();
        }
      }
    } else {
      effect2.run();
    }
  };
  if (augmentJob) {
    augmentJob(job);
  }
  effect2 = new ReactiveEffect(getter);
  effect2.scheduler = scheduler ? () => scheduler(job, false) : job;
  boundCleanup = (fn) => onWatcherCleanup(fn, false, effect2);
  cleanup = effect2.onStop = () => {
    const cleanups = cleanupMap.get(effect2);
    if (cleanups) {
      if (call) {
        call(cleanups, 4);
      } else {
        for (const cleanup2 of cleanups) cleanup2();
      }
      cleanupMap.delete(effect2);
    }
  };
  if (cb) {
    if (immediate) {
      job(true);
    } else {
      oldValue = effect2.run();
    }
  } else if (scheduler) {
    scheduler(job.bind(null, true), true);
  } else {
    effect2.run();
  }
  watchHandle.pause = effect2.pause.bind(effect2);
  watchHandle.resume = effect2.resume.bind(effect2);
  watchHandle.stop = watchHandle;
  return watchHandle;
}
function traverse(value, depth = Infinity, seen2) {
  if (depth <= 0 || !isObject(value) || value["__v_skip"]) {
    return value;
  }
  seen2 = seen2 || /* @__PURE__ */ new Map();
  if ((seen2.get(value) || 0) >= depth) {
    return value;
  }
  seen2.set(value, depth);
  depth--;
  if (/* @__PURE__ */ isRef(value)) {
    traverse(value.value, depth, seen2);
  } else if (isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      traverse(value[i], depth, seen2);
    }
  } else if (isSet(value) || isMap(value)) {
    value.forEach((v) => {
      traverse(v, depth, seen2);
    });
  } else if (isPlainObject$1(value)) {
    for (const key in value) {
      traverse(value[key], depth, seen2);
    }
    for (const key of Object.getOwnPropertySymbols(value)) {
      if (Object.prototype.propertyIsEnumerable.call(value, key)) {
        traverse(value[key], depth, seen2);
      }
    }
  }
  return value;
}
/**
* @vue/runtime-core v3.5.46
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
const stack = [];
let isWarning = false;
function warn$1(msg, ...args) {
  if (isWarning) return;
  isWarning = true;
  pauseTracking();
  const instance = stack.length ? stack[stack.length - 1].component : null;
  const appWarnHandler = instance && instance.appContext.config.warnHandler;
  const trace = getComponentTrace();
  if (appWarnHandler) {
    callWithErrorHandling(
      appWarnHandler,
      instance,
      11,
      [
        // eslint-disable-next-line no-restricted-syntax
        msg + args.map((a) => {
          var _a, _b;
          return (_b = (_a = a.toString) == null ? void 0 : _a.call(a)) != null ? _b : JSON.stringify(a);
        }).join(""),
        instance && instance.proxy,
        trace.map(
          ({ vnode }) => `at <${formatComponentName(instance, vnode.type)}>`
        ).join("\n"),
        trace
      ]
    );
  } else {
    const warnArgs = [`[Vue warn]: ${msg}`, ...args];
    if (trace.length && // avoid spamming console during tests
    true) {
      warnArgs.push(`
`, ...formatTrace(trace));
    }
    console.warn(...warnArgs);
  }
  resetTracking();
  isWarning = false;
}
function getComponentTrace() {
  let currentVNode = stack[stack.length - 1];
  if (!currentVNode) {
    return [];
  }
  const normalizedStack = [];
  while (currentVNode) {
    const last = normalizedStack[0];
    if (last && last.vnode === currentVNode) {
      last.recurseCount++;
    } else {
      normalizedStack.push({
        vnode: currentVNode,
        recurseCount: 0
      });
    }
    const parentInstance = currentVNode.component && currentVNode.component.parent;
    currentVNode = parentInstance && parentInstance.vnode;
  }
  return normalizedStack;
}
function formatTrace(trace) {
  const logs = [];
  trace.forEach((entry, i) => {
    logs.push(...i === 0 ? [] : [`
`], ...formatTraceEntry(entry));
  });
  return logs;
}
function formatTraceEntry({ vnode, recurseCount }) {
  const postfix = recurseCount > 0 ? `... (${recurseCount} recursive calls)` : ``;
  const isRoot = vnode.component ? vnode.component.parent == null : false;
  const open = ` at <${formatComponentName(
    vnode.component,
    vnode.type,
    isRoot
  )}`;
  const close = `>` + postfix;
  return vnode.props ? [open, ...formatProps(vnode.props), close] : [open + close];
}
function formatProps(props) {
  const res = [];
  const keys = Object.keys(props);
  keys.slice(0, 3).forEach((key) => {
    res.push(...formatProp(key, props[key]));
  });
  if (keys.length > 3) {
    res.push(` ...`);
  }
  return res;
}
function formatProp(key, value, raw) {
  if (isString(value)) {
    value = JSON.stringify(value);
    return raw ? value : [`${key}=${value}`];
  } else if (typeof value === "number" || typeof value === "boolean" || value == null) {
    return raw ? value : [`${key}=${value}`];
  } else if (/* @__PURE__ */ isRef(value)) {
    value = formatProp(key, /* @__PURE__ */ toRaw(value.value), true);
    return raw ? value : [`${key}=Ref<`, value, `>`];
  } else if (isFunction(value)) {
    return [`${key}=fn${value.name ? `<${value.name}>` : ``}`];
  } else {
    value = /* @__PURE__ */ toRaw(value);
    return raw ? value : [`${key}=`, value];
  }
}
function callWithErrorHandling(fn, instance, type, args) {
  try {
    return args ? fn(...args) : fn();
  } catch (err) {
    handleError(err, instance, type);
  }
}
function callWithAsyncErrorHandling(fn, instance, type, args) {
  if (isFunction(fn)) {
    const res = callWithErrorHandling(fn, instance, type, args);
    if (res && isPromise(res)) {
      res.catch((err) => {
        handleError(err, instance, type, void 0, true);
      });
    }
    return res;
  }
  if (isArray(fn)) {
    const values = [];
    for (let i = 0; i < fn.length; i++) {
      values.push(callWithAsyncErrorHandling(fn[i], instance, type, args));
    }
    return values;
  }
}
function handleError(err, instance, type, throwInDev = true, isAsyncError = false) {
  const contextVNode = instance ? instance.vnode : null;
  const { errorHandler, throwUnhandledErrorInProduction } = instance && instance.appContext.config || EMPTY_OBJ;
  if (instance) {
    let cur = instance.parent;
    const exposedInstance = instance.proxy;
    const errorInfo = `https://vuejs.org/error-reference/#runtime-${type}`;
    while (cur) {
      const errorCapturedHooks = cur.ec;
      if (errorCapturedHooks && !cur.isUnmounted && // Async failures may outlive stopped scopes whose unmount effects
      // are deferred or discarded by Suspense.
      (!isAsyncError || cur.scope.active)) {
        for (let i = 0; i < errorCapturedHooks.length; i++) {
          if (errorCapturedHooks[i](err, exposedInstance, errorInfo) === false) {
            return;
          }
        }
      }
      cur = cur.parent;
    }
    if (errorHandler) {
      pauseTracking();
      callWithErrorHandling(errorHandler, null, 10, [
        err,
        exposedInstance,
        errorInfo
      ]);
      resetTracking();
      return;
    }
  }
  logError(err, type, contextVNode, throwInDev, throwUnhandledErrorInProduction);
}
function logError(err, type, contextVNode, throwInDev = true, throwInProd = false) {
  if (throwInProd) {
    throw err;
  } else {
    console.error(err);
  }
}
const queue = [];
let flushIndex = -1;
const pendingPostFlushCbs = [];
let activePostFlushCbs = null;
let postFlushIndex = 0;
const resolvedPromise = /* @__PURE__ */ Promise.resolve();
let currentFlushPromise = null;
function nextTick(fn) {
  const p2 = currentFlushPromise || resolvedPromise;
  return fn ? p2.then(this ? fn.bind(this) : fn) : p2;
}
function findInsertionIndex(id) {
  let start = flushIndex + 1;
  let end = queue.length;
  while (start < end) {
    const middle = start + end >>> 1;
    const middleJob = queue[middle];
    const middleJobId = getId(middleJob);
    if (middleJobId < id || middleJobId === id && middleJob.flags & 2) {
      start = middle + 1;
    } else {
      end = middle;
    }
  }
  return start;
}
function queueJob(job) {
  if (!(job.flags & 1)) {
    const jobId = getId(job);
    const lastJob = queue[queue.length - 1];
    if (!lastJob || // fast path when the job id is larger than the tail
    !(job.flags & 2) && jobId >= getId(lastJob)) {
      queue.push(job);
    } else {
      queue.splice(findInsertionIndex(jobId), 0, job);
    }
    job.flags |= 1;
    queueFlush();
  }
}
function queueFlush() {
  if (!currentFlushPromise) {
    currentFlushPromise = resolvedPromise.then(flushJobs);
  }
}
function queuePostFlushCb(cb) {
  if (!isArray(cb)) {
    if (activePostFlushCbs && cb.id === -1) {
      activePostFlushCbs.splice(postFlushIndex + 1, 0, cb);
    } else if (!(cb.flags & 1)) {
      pendingPostFlushCbs.push(cb);
      cb.flags |= 1;
    }
  } else {
    for (let i = 0; i < cb.length; i++) {
      pendingPostFlushCbs.push(cb[i]);
    }
  }
  queueFlush();
}
function flushPreFlushCbs(instance, minUid, seen2, i = flushIndex + 1) {
  for (; i < queue.length; i++) {
    const cb = queue[i];
    if (cb && cb.flags & 2) {
      if (instance && cb.id !== instance.uid || minUid !== void 0 && !(cb.id >= minUid)) {
        continue;
      }
      queue.splice(i, 1);
      i = instance ? i - 1 : flushIndex;
      if (cb.flags & 4) {
        cb.flags &= -2;
      }
      cb();
      if (!(cb.flags & 4)) {
        cb.flags &= -2;
      }
    }
  }
}
function flushPostFlushCbs(seen2, skip, minUid = 0) {
  if (pendingPostFlushCbs.length) {
    let cbs = pendingPostFlushCbs;
    let kept = 0;
    if (skip) {
      cbs = [];
      for (let i = 0; i < pendingPostFlushCbs.length; i++) {
        const cb = pendingPostFlushCbs[i];
        if (cb.i !== void 0 ? !cb.i || cb.i.uid < minUid : skip.has(cb)) {
          pendingPostFlushCbs[kept++] = cb;
        } else {
          cbs.push(cb);
        }
      }
    }
    const deduped = [...new Set(cbs)].sort((a, b) => getId(a) - getId(b));
    pendingPostFlushCbs.length = kept;
    if (activePostFlushCbs) {
      for (let i = 0; i < deduped.length; i++) {
        activePostFlushCbs.push(deduped[i]);
      }
      return;
    }
    activePostFlushCbs = deduped;
    for (postFlushIndex = 0; postFlushIndex < activePostFlushCbs.length; postFlushIndex++) {
      const cb = activePostFlushCbs[postFlushIndex];
      if (cb.flags & 4) {
        cb.flags &= -2;
      }
      if (!(cb.flags & 8)) cb();
      cb.flags &= -2;
    }
    activePostFlushCbs = null;
    postFlushIndex = 0;
  }
}
let isFlushing = false;
function flushOnAppMount(fn, minUid) {
  if (isFlushing) {
    fn();
    return;
  }
  const queued = minUid === void 0 ? void 0 : new Set(pendingPostFlushCbs);
  fn();
  isFlushing = true;
  try {
    flushPreFlushCbs(void 0, minUid);
    flushPostFlushCbs(void 0, queued, minUid);
  } finally {
    isFlushing = false;
  }
}
const getId = (job) => job.id == null ? job.flags & 2 ? -1 : Infinity : job.id;
function flushJobs(seen2) {
  try {
    for (flushIndex = 0; flushIndex < queue.length; flushIndex++) {
      const job = queue[flushIndex];
      if (job && !(job.flags & 8)) {
        if (false) ;
        if (job.flags & 4) {
          job.flags &= ~1;
        }
        callWithErrorHandling(
          job,
          job.i,
          job.i ? 15 : 14
        );
        if (!(job.flags & 4)) {
          job.flags &= ~1;
        }
      }
    }
  } finally {
    for (; flushIndex < queue.length; flushIndex++) {
      const job = queue[flushIndex];
      if (job) {
        job.flags &= -2;
      }
    }
    flushIndex = -1;
    queue.length = 0;
    flushPostFlushCbs();
    currentFlushPromise = null;
    if (queue.length || pendingPostFlushCbs.length) {
      flushJobs();
    }
  }
}
let currentRenderingInstance = null;
let currentScopeId = null;
function setCurrentRenderingInstance(instance) {
  const prev = currentRenderingInstance;
  currentRenderingInstance = instance;
  currentScopeId = instance && instance.type.__scopeId || null;
  return prev;
}
function withCtx(fn, ctx = currentRenderingInstance, isNonScopedSlot) {
  if (!ctx) return fn;
  if (fn._n) {
    return fn;
  }
  const renderFnWithContext = (...args) => {
    if (renderFnWithContext._d) {
      setBlockTracking(-1);
    }
    const prevInstance = setCurrentRenderingInstance(ctx);
    const prevStackSize = blockStack.length;
    let res;
    try {
      res = fn(...args);
    } finally {
      for (let i = blockStack.length; i > prevStackSize; i--) closeBlock();
      setCurrentRenderingInstance(prevInstance);
      if (renderFnWithContext._d) {
        setBlockTracking(1);
      }
    }
    return res;
  };
  renderFnWithContext._n = true;
  renderFnWithContext._c = true;
  renderFnWithContext._d = true;
  return renderFnWithContext;
}
function withDirectives(vnode, directives) {
  if (currentRenderingInstance === null) {
    return vnode;
  }
  const instance = getComponentPublicInstance(currentRenderingInstance);
  const bindings = vnode.dirs || (vnode.dirs = []);
  for (let i = 0; i < directives.length; i++) {
    let [dir, value, arg, modifiers = EMPTY_OBJ] = directives[i];
    if (dir) {
      if (isFunction(dir)) {
        dir = {
          mounted: dir,
          updated: dir
        };
      }
      if (dir.deep) {
        traverse(value);
      }
      bindings.push({
        dir,
        instance,
        value,
        oldValue: void 0,
        arg,
        modifiers
      });
    }
  }
  return vnode;
}
function invokeDirectiveHook(vnode, prevVNode, instance, name) {
  let hookVNode = vnode;
  if (name === "beforeMount") {
    vnode._mount = vnode;
  } else if (name === "beforeUpdate") {
    const mount = prevVNode && prevVNode._mount;
    if (mount) {
      mount._latest = vnode;
      vnode._mount = mount;
    }
  } else if (name === "mounted") {
    const latest = vnode._latest;
    vnode._mount = vnode._latest = void 0;
    if (latest) {
      hookVNode = latest;
      latest._mount = void 0;
    }
  }
  const bindings = hookVNode.dirs;
  const oldBindings = prevVNode && prevVNode.dirs;
  for (let i = 0; i < bindings.length; i++) {
    let binding = bindings[i];
    if (oldBindings) {
      binding.oldValue = oldBindings[i].value;
    } else if (name === "mounted" && binding.oldValue !== void 0) {
      binding = extend({}, binding, { oldValue: void 0 });
    }
    let hook = binding.dir[name];
    if (hook) {
      pauseTracking();
      callWithAsyncErrorHandling(hook, instance, 8, [
        vnode.el,
        binding,
        hookVNode,
        prevVNode
      ]);
      resetTracking();
    }
  }
}
function provide(key, value) {
  if (currentInstance) {
    let provides = currentInstance.provides;
    const parentProvides = currentInstance.parent && currentInstance.parent.provides;
    if (parentProvides === provides) {
      provides = currentInstance.provides = Object.create(parentProvides);
    }
    provides[key] = value;
  }
}
function inject(key, defaultValue, treatDefaultAsFactory = false) {
  const instance = getCurrentInstance();
  if (instance || currentApp) {
    let provides = currentApp ? currentApp._context.provides : instance ? instance.parent == null || instance.ce ? instance.vnode.appContext && instance.vnode.appContext.provides : instance.parent.provides : void 0;
    if (provides && key in provides) {
      return provides[key];
    } else if (arguments.length > 1) {
      return treatDefaultAsFactory && isFunction(defaultValue) ? defaultValue.call(instance && instance.proxy) : defaultValue;
    } else ;
  }
}
function hasInjectionContext() {
  return !!(getCurrentInstance() || currentApp);
}
const ssrContextKey = /* @__PURE__ */ Symbol.for("v-scx");
const useSSRContext = () => {
  {
    const ctx = inject(ssrContextKey);
    return ctx;
  }
};
function watch(source, cb, options) {
  return doWatch(source, cb, options);
}
function doWatch(source, cb, options = EMPTY_OBJ) {
  const { immediate, deep, flush, once } = options;
  const baseWatchOptions = extend({}, options);
  const runsImmediately = cb && immediate || !cb && flush !== "post";
  let ssrCleanup;
  if (isInSSRComponentSetup) {
    if (flush === "sync") {
      const ctx = useSSRContext();
      ssrCleanup = ctx.__watcherHandles || (ctx.__watcherHandles = []);
    } else if (!runsImmediately) {
      const watchStopHandle = () => {
      };
      watchStopHandle.stop = NOOP;
      watchStopHandle.resume = NOOP;
      watchStopHandle.pause = NOOP;
      return watchStopHandle;
    }
  }
  const instance = currentInstance;
  baseWatchOptions.call = (fn, type, args) => callWithAsyncErrorHandling(fn, instance, type, args);
  let isPre = false;
  if (flush === "post") {
    baseWatchOptions.scheduler = (job) => {
      job.i = instance;
      queuePostRenderEffect(job, instance && instance.suspense);
    };
  } else if (flush !== "sync") {
    isPre = true;
    baseWatchOptions.scheduler = (job, isFirstRun) => {
      if (isFirstRun) {
        job();
      } else {
        queueJob(job);
      }
    };
  }
  baseWatchOptions.augmentJob = (job) => {
    if (cb) {
      job.flags |= 4;
    }
    if (isPre) {
      job.flags |= 2;
      if (instance) {
        job.id = instance.uid;
        job.i = instance;
      }
    }
  };
  const watchHandle = watch$1(source, cb, baseWatchOptions);
  if (isInSSRComponentSetup) {
    if (ssrCleanup) {
      ssrCleanup.push(watchHandle);
    } else if (runsImmediately) {
      watchHandle();
    }
  }
  return watchHandle;
}
function instanceWatch(source, value, options) {
  const publicThis = this.proxy;
  const getter = isString(source) ? source.includes(".") ? createPathGetter(publicThis, source) : () => publicThis[source] : source.bind(publicThis, publicThis);
  let cb;
  if (isFunction(value)) {
    cb = value;
  } else {
    cb = value.handler;
    options = value;
  }
  const reset = setCurrentInstance(this);
  const res = doWatch(getter, cb.bind(publicThis), options);
  reset();
  return res;
}
function createPathGetter(ctx, path) {
  const segments = path.split(".");
  return () => {
    let cur = ctx;
    for (let i = 0; i < segments.length && cur; i++) {
      cur = cur[segments[i]];
    }
    return cur;
  };
}
const pendingMounts = /* @__PURE__ */ new WeakMap();
const TeleportEndKey = /* @__PURE__ */ Symbol("_vte");
const isTeleport = (type) => type.__isTeleport;
const isTeleportDisabled = (props) => props && (props.disabled || props.disabled === "");
const isTeleportDeferred = (props) => props && (props.defer || props.defer === "");
const isTargetSVG = (target) => typeof SVGElement !== "undefined" && target instanceof SVGElement;
const isTargetMathML = (target) => typeof MathMLElement === "function" && target instanceof MathMLElement;
const resolveTarget = (props, select) => {
  const targetSelector = props && props.to;
  if (isString(targetSelector)) {
    if (!select) {
      return null;
    } else {
      const target = select(targetSelector);
      return target;
    }
  } else {
    return targetSelector;
  }
};
const TeleportImpl = {
  name: "Teleport",
  __isTeleport: true,
  process(n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized, internals) {
    const {
      mc: mountChildren,
      pc: patchChildren,
      pbc: patchBlockChildren,
      o: { insert, querySelector, createText, createComment, parentNode }
    } = internals;
    const disabled = isTeleportDisabled(n2.props);
    let { dynamicChildren } = n2;
    const mount = (vnode, container2, anchor2) => {
      if (vnode.shapeFlag & 16) {
        mountChildren(
          vnode.children,
          container2,
          anchor2,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds,
          optimized
        );
      }
    };
    const mountToTarget = (vnode = n2) => {
      const disabled2 = isTeleportDisabled(vnode.props);
      const target = vnode.target = resolveTarget(vnode.props, querySelector);
      const targetAnchor = prepareAnchor(target, vnode, createText, insert);
      if (target) {
        if (namespace !== "svg" && isTargetSVG(target)) {
          namespace = "svg";
        } else if (namespace !== "mathml" && isTargetMathML(target)) {
          namespace = "mathml";
        }
        if (parentComponent && parentComponent.isCE) {
          (parentComponent.ce._teleportTargets || (parentComponent.ce._teleportTargets = /* @__PURE__ */ new Set())).add(target);
        }
        if (!disabled2) {
          mount(vnode, target, targetAnchor);
          updateCssVars(vnode, false);
        }
      }
    };
    const queuePendingMount = (vnode) => {
      const mountJob = () => {
        if (pendingMounts.get(vnode) !== mountJob) return;
        pendingMounts.delete(vnode);
        if (isTeleportDisabled(vnode.props)) {
          const mountContainer = parentNode(vnode.el) || container;
          mount(vnode, mountContainer, vnode.anchor);
          updateCssVars(vnode, true);
        }
        mountToTarget(vnode);
      };
      pendingMounts.set(vnode, mountJob);
      queuePostRenderEffect(mountJob, parentSuspense);
    };
    if (n1 == null) {
      const placeholder = n2.el = createText("");
      const mainAnchor = n2.anchor = createText("");
      insert(placeholder, container, anchor);
      insert(mainAnchor, container, anchor);
      if (isTeleportDeferred(n2.props) || parentSuspense && parentSuspense.pendingBranch) {
        queuePendingMount(n2);
        return;
      }
      if (disabled) {
        mount(n2, container, mainAnchor);
        updateCssVars(n2, true);
      }
      mountToTarget();
    } else {
      n2.el = n1.el;
      const mainAnchor = n2.anchor = n1.anchor;
      const pendingMount = pendingMounts.get(n1);
      if (pendingMount) {
        pendingMount.flags |= 8;
        pendingMounts.delete(n1);
        queuePendingMount(n2);
        return;
      }
      n2.targetStart = n1.targetStart;
      const target = n2.target = n1.target;
      const targetAnchor = n2.targetAnchor = n1.targetAnchor;
      const wasDisabled = isTeleportDisabled(n1.props);
      const currentContainer = wasDisabled ? container : target;
      const currentAnchor = wasDisabled ? mainAnchor : targetAnchor;
      if (namespace === "svg" || isTargetSVG(target)) {
        namespace = "svg";
      } else if (namespace === "mathml" || isTargetMathML(target)) {
        namespace = "mathml";
      }
      if (dynamicChildren) {
        patchBlockChildren(
          n1.dynamicChildren,
          dynamicChildren,
          currentContainer,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds
        );
        traverseStaticChildren(n1, n2, true);
      } else if (!optimized) {
        patchChildren(
          n1,
          n2,
          currentContainer,
          currentAnchor,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds,
          false
        );
      }
      if (disabled) {
        if (!wasDisabled) {
          moveTeleport(
            n2,
            container,
            mainAnchor,
            internals,
            1
          );
        } else {
          if (n2.props && n1.props && n2.props.to !== n1.props.to) {
            n2.props.to = n1.props.to;
          }
        }
      } else {
        if ((n2.props && n2.props.to) !== (n1.props && n1.props.to)) {
          const nextTarget = resolveTarget(n2.props, querySelector);
          if (nextTarget) {
            n2.target = nextTarget;
            moveTeleport(
              n2,
              nextTarget,
              null,
              internals,
              0
            );
          }
        } else if (wasDisabled) {
          moveTeleport(
            n2,
            target,
            targetAnchor,
            internals,
            1
          );
        }
      }
      updateCssVars(n2, disabled);
    }
  },
  remove(vnode, parentComponent, parentSuspense, { um: unmount, o: { remove: hostRemove } }, doRemove) {
    const {
      shapeFlag,
      children,
      anchor,
      targetStart,
      targetAnchor,
      target,
      props
    } = vnode;
    const disabled = isTeleportDisabled(props);
    const shouldRemove = doRemove || !disabled;
    const pendingMount = pendingMounts.get(vnode);
    if (pendingMount) {
      pendingMount.flags |= 8;
      pendingMounts.delete(vnode);
    }
    if (target) {
      hostRemove(targetStart);
      hostRemove(targetAnchor);
    }
    doRemove && hostRemove(anchor);
    if (!pendingMount && (disabled || target) && shapeFlag & 16) {
      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        unmount(
          child,
          parentComponent,
          parentSuspense,
          shouldRemove,
          !!child.dynamicChildren
        );
      }
    }
  },
  move: moveTeleport,
  hydrate: hydrateTeleport
};
function moveTeleport(vnode, container, parentAnchor, { o: { insert }, m: move }, moveType = 2) {
  if (moveType === 0) {
    if (vnode.targetStart) {
      insert(vnode.targetStart, container, parentAnchor);
    }
    insert(vnode.targetAnchor, container, parentAnchor);
    parentAnchor = vnode.targetAnchor;
  }
  const { el, anchor, shapeFlag, children, props } = vnode;
  const isReorder = moveType === 2;
  if (isReorder) {
    insert(el, container, parentAnchor);
  }
  if (!pendingMounts.has(vnode) && (!isReorder || isTeleportDisabled(props))) {
    if (shapeFlag & 16) {
      for (let i = 0; i < children.length; i++) {
        move(
          children[i],
          container,
          parentAnchor,
          2
        );
      }
    }
  }
  if (isReorder) {
    insert(anchor, container, parentAnchor);
  }
}
function hydrateTeleport(node, vnode, parentComponent, parentSuspense, slotScopeIds, optimized, {
  o: { nextSibling, parentNode, querySelector, insert, createText }
}, hydrateChildren) {
  function hydrateAnchor(target2, targetNode) {
    let targetAnchor = targetNode;
    while (targetAnchor) {
      if (targetAnchor && targetAnchor.nodeType === 8) {
        if (targetAnchor.data === "teleport start anchor") {
          vnode.targetStart = targetAnchor;
        } else if (targetAnchor.data === "teleport anchor") {
          vnode.targetAnchor = targetAnchor;
          target2._lpa = vnode.targetAnchor && nextSibling(vnode.targetAnchor);
          break;
        }
      }
      targetAnchor = nextSibling(targetAnchor);
    }
  }
  function hydrateDisabledTeleport(node2, vnode2) {
    vnode2.anchor = hydrateChildren(
      nextSibling(node2),
      vnode2,
      parentNode(node2),
      parentComponent,
      parentSuspense,
      slotScopeIds,
      optimized
    );
  }
  const target = vnode.target = resolveTarget(
    vnode.props,
    querySelector
  );
  const disabled = isTeleportDisabled(vnode.props);
  if (target) {
    const targetNode = target._lpa || target.firstChild;
    if (vnode.shapeFlag & 16) {
      if (disabled) {
        hydrateAnchor(target, targetNode);
        hydrateDisabledTeleport(node, vnode);
        if (!vnode.targetAnchor) {
          prepareAnchor(
            target,
            vnode,
            createText,
            insert,
            // if target is the same as the main view, insert anchors before current node
            // to avoid hydrating mismatch
            parentNode(node) === target ? node : null
          );
        }
      } else {
        vnode.anchor = nextSibling(node);
        hydrateAnchor(target, targetNode);
        if (!vnode.targetAnchor) {
          prepareAnchor(target, vnode, createText, insert);
        }
        hydrateChildren(
          targetNode && nextSibling(targetNode),
          vnode,
          target,
          parentComponent,
          parentSuspense,
          slotScopeIds,
          optimized
        );
      }
    }
    updateCssVars(vnode, disabled);
  } else if (disabled) {
    if (vnode.shapeFlag & 16) {
      hydrateDisabledTeleport(node, vnode);
      vnode.targetStart = node;
      vnode.targetAnchor = nextSibling(node);
    }
  }
  return vnode.anchor && nextSibling(vnode.anchor);
}
const Teleport = TeleportImpl;
function updateCssVars(vnode, isDisabled) {
  const ctx = vnode.ctx;
  if (ctx && ctx.ut) {
    if (isDisabled) {
      ctx.ut(vnode.el, vnode.anchor);
    } else {
      ctx.ut(vnode.targetStart, vnode.targetAnchor);
    }
  }
}
function prepareAnchor(target, vnode, createText, insert, anchor = null) {
  const targetStart = vnode.targetStart = createText("");
  const targetAnchor = vnode.targetAnchor = createText("");
  targetStart[TeleportEndKey] = targetAnchor;
  if (target) {
    insert(targetStart, target, anchor);
    insert(targetAnchor, target, anchor);
  }
  return targetAnchor;
}
const leaveCbKey = /* @__PURE__ */ Symbol("_leaveCb");
const enterCbKey = /* @__PURE__ */ Symbol("_enterCb");
function useTransitionState() {
  const state = {
    isMounted: false,
    isLeaving: false,
    isUnmounting: false,
    leavingVNodes: /* @__PURE__ */ new Map()
  };
  onMounted(() => {
    state.isMounted = true;
  });
  onBeforeUnmount(() => {
    state.isUnmounting = true;
  });
  return state;
}
const TransitionHookValidator = [Function, Array];
const BaseTransitionPropsValidators = {
  mode: String,
  appear: Boolean,
  persisted: Boolean,
  // enter
  onBeforeEnter: TransitionHookValidator,
  onEnter: TransitionHookValidator,
  onAfterEnter: TransitionHookValidator,
  onEnterCancelled: TransitionHookValidator,
  // leave
  onBeforeLeave: TransitionHookValidator,
  onLeave: TransitionHookValidator,
  onAfterLeave: TransitionHookValidator,
  onLeaveCancelled: TransitionHookValidator,
  // appear
  onBeforeAppear: TransitionHookValidator,
  onAppear: TransitionHookValidator,
  onAfterAppear: TransitionHookValidator,
  onAppearCancelled: TransitionHookValidator
};
const BaseTransitionImpl = {
  name: `BaseTransition`,
  props: BaseTransitionPropsValidators,
  setup(props, { slots }) {
    const instance = getCurrentInstance();
    const state = useTransitionState();
    return () => {
      const children = slots.default && getTransitionRawChildren(slots.default(), true);
      const child = children && children.length ? findNonCommentChild(children) : (
        // Keep explicit default-slot conditionals on the same transition path
        // as regular v-if branches, which render a comment placeholder.
        instance.subTree ? createCommentVNode() : void 0
      );
      if (!child) {
        return;
      }
      const rawProps = /* @__PURE__ */ toRaw(props);
      const { mode } = rawProps;
      if (state.isLeaving) {
        return emptyPlaceholder(child);
      }
      const innerChild = getInnerChild$1(child);
      if (!innerChild) {
        return emptyPlaceholder(child);
      }
      const enterHooks = resolveTransitionHooks(
        innerChild,
        rawProps,
        state,
        instance
      );
      if (innerChild.type !== Comment) {
        setTransitionHooks(innerChild, enterHooks);
      }
      let oldInnerChild = instance.subTree && getInnerChild$1(instance.subTree);
      if (oldInnerChild && oldInnerChild.type !== Comment && !isSameVNodeType(oldInnerChild, innerChild) && getTransitionRoot(instance.subTree)) {
        let leavingHooks = resolveTransitionHooks(
          oldInnerChild,
          rawProps,
          state,
          instance
        );
        setTransitionHooks(oldInnerChild, leavingHooks);
        if (mode === "out-in" && innerChild.type !== Comment) {
          state.isLeaving = true;
          leavingHooks.afterLeave = () => {
            state.isLeaving = false;
            if (!(instance.job.flags & 8)) {
              if (instance.effect.flags & 2) {
                const job = () => {
                  if (!(instance.job.flags & 8)) {
                    instance.update();
                  }
                };
                job.i = instance;
                queueJob(job);
              } else {
                instance.update();
              }
            }
            delete leavingHooks.afterLeave;
            oldInnerChild = void 0;
          };
          return emptyPlaceholder(child);
        } else if (mode === "in-out" && innerChild.type !== Comment) {
          leavingHooks.delayLeave = (el, earlyRemove, delayedLeave) => {
            const leavingVNodesCache = getLeavingNodesForType(
              state,
              oldInnerChild
            );
            leavingVNodesCache[String(oldInnerChild.key)] = oldInnerChild;
            el[leaveCbKey] = () => {
              earlyRemove();
              el[leaveCbKey] = void 0;
              delete enterHooks.delayedLeave;
              oldInnerChild = void 0;
            };
            enterHooks.delayedLeave = () => {
              delayedLeave();
              delete enterHooks.delayedLeave;
              oldInnerChild = void 0;
            };
          };
        } else {
          oldInnerChild = void 0;
        }
      } else if (oldInnerChild) {
        oldInnerChild = void 0;
      }
      return child;
    };
  }
};
function findNonCommentChild(children) {
  let child = children[0];
  if (children.length > 1) {
    for (const c of children) {
      if (c.type !== Comment) {
        child = c;
        break;
      }
    }
  }
  return child;
}
const BaseTransition = BaseTransitionImpl;
function getLeavingNodesForType(state, vnode) {
  const { leavingVNodes } = state;
  let leavingVNodesCache = leavingVNodes.get(vnode.type);
  if (!leavingVNodesCache) {
    leavingVNodesCache = /* @__PURE__ */ Object.create(null);
    leavingVNodes.set(vnode.type, leavingVNodesCache);
  }
  return leavingVNodesCache;
}
function resolveTransitionHooks(vnode, props, state, instance) {
  const {
    appear,
    mode,
    persisted = false,
    onBeforeEnter,
    onEnter,
    onAfterEnter,
    onEnterCancelled,
    onBeforeLeave,
    onLeave,
    onAfterLeave,
    onLeaveCancelled,
    onBeforeAppear,
    onAppear,
    onAfterAppear,
    onAppearCancelled
  } = props;
  const key = String(vnode.key);
  const leavingVNodesCache = getLeavingNodesForType(state, vnode);
  const callHook2 = (hook, args) => {
    hook && callWithAsyncErrorHandling(
      hook,
      instance,
      9,
      args
    );
  };
  const callAsyncHook = (hook, args) => {
    const done = args[1];
    callHook2(hook, args);
    if (isArray(hook)) {
      if (hook.every((hook2) => hook2.length <= 1)) done();
    } else if (hook.length <= 1) {
      done();
    }
  };
  const hooks = {
    mode,
    persisted,
    beforeEnter(el) {
      let hook = onBeforeEnter;
      if (!state.isMounted) {
        if (appear) {
          hook = onBeforeAppear || onBeforeEnter;
        } else {
          return;
        }
      }
      if (el[leaveCbKey]) {
        el[leaveCbKey](
          true
          /* cancelled */
        );
      }
      const leavingVNode = leavingVNodesCache[key];
      if (leavingVNode && isSameVNodeType(vnode, leavingVNode)) {
        let leavingCb = leavingVNode.el[leaveCbKey];
        if (!leavingCb) {
          const leavingRoot = getTransitionRoot(leavingVNode);
          leavingCb = leavingRoot && leavingRoot.el[leaveCbKey];
        }
        if (leavingCb) {
          leavingCb();
        }
      }
      callHook2(hook, [el]);
    },
    enter(el) {
      if (el[leaveCbKey]) {
        if (hooks.delayedLeave) hooks.delayedLeave();
        return;
      }
      let hook = onEnter;
      let afterHook = onAfterEnter;
      let cancelHook = onEnterCancelled;
      if (!state.isMounted) {
        if (appear) {
          hook = onAppear || onEnter;
          afterHook = onAfterAppear || onAfterEnter;
          cancelHook = onAppearCancelled || onEnterCancelled;
        } else {
          return;
        }
      }
      let called = false;
      el[enterCbKey] = (cancelled) => {
        if (called) return;
        called = true;
        if (cancelled) {
          callHook2(cancelHook, [el]);
        } else {
          callHook2(afterHook, [el]);
        }
        if (hooks.delayedLeave) {
          hooks.delayedLeave();
        }
        el[enterCbKey] = void 0;
      };
      const done = el[enterCbKey].bind(null, false);
      if (hook) {
        callAsyncHook(hook, [el, done]);
      } else {
        done();
      }
    },
    leave(el, remove2) {
      const key2 = String(vnode.key);
      if (el[enterCbKey]) {
        el[enterCbKey](
          true
          /* cancelled */
        );
      }
      if (state.isUnmounting) {
        return remove2();
      }
      callHook2(onBeforeLeave, [el]);
      let called = false;
      el[leaveCbKey] = (cancelled) => {
        if (called) return;
        called = true;
        remove2();
        if (cancelled) {
          callHook2(onLeaveCancelled, [el]);
        } else {
          callHook2(onAfterLeave, [el]);
        }
        el[leaveCbKey] = void 0;
        if (leavingVNodesCache[key2] === vnode) {
          delete leavingVNodesCache[key2];
        }
      };
      const done = el[leaveCbKey].bind(null, false);
      leavingVNodesCache[key2] = vnode;
      if (onLeave) {
        callAsyncHook(onLeave, [el, done]);
      } else {
        done();
      }
    },
    clone(vnode2) {
      const cloned = resolveTransitionHooks(vnode2, props, state, instance);
      cloned.afterLeave = () => {
        if (hooks.afterLeave) hooks.afterLeave();
      };
      cloned.delayLeave = (el, earlyRemove, delayedLeave) => {
        if (hooks.delayLeave) {
          hooks.delayLeave(el, earlyRemove, delayedLeave);
        } else {
          delayedLeave();
        }
      };
      cloned.delayedLeave = () => {
        if (hooks.delayedLeave) hooks.delayedLeave();
      };
      return cloned;
    }
  };
  return hooks;
}
function emptyPlaceholder(vnode) {
  if (isKeepAlive(vnode)) {
    vnode = cloneVNode(vnode);
    vnode.children = null;
    return vnode;
  }
}
function getInnerChild$1(vnode) {
  if (!isKeepAlive(vnode)) {
    if (isTeleport(vnode.type) && vnode.children) {
      return findNonCommentChild(vnode.children);
    }
    return vnode;
  }
  if (vnode.component) {
    return vnode.component.subTree;
  }
  const { shapeFlag, children } = vnode;
  if (children) {
    if (shapeFlag & 16) {
      return children[0];
    }
    if (shapeFlag & 32 && isFunction(children.default)) {
      return children.default();
    }
  }
}
function setTransitionHooks(vnode, hooks) {
  if (vnode.shapeFlag & 6 && vnode.component) {
    vnode.transition = hooks;
    const subTree = vnode.component.subTree;
    setTransitionHooks(
      isTeleport(subTree.type) ? getInnerChild$1(subTree) || subTree : subTree,
      hooks
    );
  } else if (vnode.shapeFlag & 128) {
    const suspense = vnode.suspense;
    if (suspense) {
      const branch = suspense.isHydrating ? suspense.pendingBranch : suspense.activeBranch;
      if (branch) {
        setTransitionHooks(branch, hooks.clone(branch));
      }
    } else {
      vnode.ssContent.transition = hooks.clone(vnode.ssContent);
      vnode.ssFallback.transition = hooks.clone(vnode.ssFallback);
    }
  } else {
    vnode.transition = hooks;
    if (vnode.type === Fragment && isArray(vnode.children)) {
      const child = filterSingleRoot(vnode.children, false);
      if (child) {
        setTransitionHooks(child, hooks);
      }
    }
  }
}
function getTransitionRawChildren(children, keepComment = false, parentKey) {
  let ret = [];
  let keyedFragmentCount = 0;
  for (let i = 0; i < children.length; i++) {
    let child = children[i];
    const key = parentKey == null ? child.key : String(parentKey) + String(child.key != null ? child.key : i);
    if (child.type === Fragment) {
      if (child.patchFlag & 128) keyedFragmentCount++;
      ret = ret.concat(
        getTransitionRawChildren(child.children, keepComment, key)
      );
    } else if (keepComment || child.type !== Comment) {
      ret.push(key != null ? cloneVNode(child, { key }) : child);
    }
  }
  if (keyedFragmentCount > 1) {
    for (let i = 0; i < ret.length; i++) {
      ret[i].patchFlag = -2;
    }
  }
  return ret;
}
function getTransitionRoot(vnode) {
  if (vnode.component) {
    return getTransitionRoot(vnode.component.subTree);
  }
  if (vnode.type === Fragment) {
    const child = isArray(vnode.children) && filterSingleRoot(vnode.children, false);
    return child ? getTransitionRoot(child) : void 0;
  }
  if (vnode.type !== Comment) {
    return vnode;
  }
}
// @__NO_SIDE_EFFECTS__
function defineComponent(options, extraOptions) {
  return isFunction(options) ? (
    // #8236: extend call and options.name access are considered side-effects
    // by Rollup, so we have to wrap it in a pure-annotated IIFE.
    /* @__PURE__ */ (() => extend({ name: options.name }, extraOptions, { setup: options }))()
  ) : options;
}
function markAsyncBoundary(instance) {
  instance.ids = [instance.ids[0] + instance.ids[2]++ + "-", 0, 0];
}
function isTemplateRefKey(refs, key) {
  let desc;
  return !!((desc = Object.getOwnPropertyDescriptor(refs, key)) && !desc.configurable);
}
const pendingSetRefMap = /* @__PURE__ */ new WeakMap();
function setRef(rawRef, oldRawRef, parentSuspense, vnode, isUnmount = false) {
  if (isArray(rawRef)) {
    rawRef.forEach(
      (r, i) => setRef(
        r,
        oldRawRef && (isArray(oldRawRef) ? oldRawRef[i] : oldRawRef),
        parentSuspense,
        vnode,
        isUnmount
      )
    );
    return;
  }
  if (isAsyncWrapper(vnode) && !isUnmount) {
    if (vnode.shapeFlag & 512 && vnode.type.__asyncResolved && vnode.component.subTree.component) {
      setRef(rawRef, oldRawRef, parentSuspense, vnode.component.subTree);
    }
    return;
  }
  const refValue = vnode.shapeFlag & 4 ? getComponentPublicInstance(vnode.component) : vnode.el;
  const value = isUnmount ? null : refValue;
  const { i: owner, r: ref3 } = rawRef;
  const oldRef = oldRawRef && oldRawRef.r;
  const refs = owner.refs === EMPTY_OBJ ? owner.refs = {} : owner.refs;
  const setupState = owner.setupState;
  const rawSetupState = /* @__PURE__ */ toRaw(setupState);
  const canSetSetupRef = setupState === EMPTY_OBJ ? NO : (key) => {
    if (isTemplateRefKey(refs, key)) {
      return false;
    }
    return hasOwn(rawSetupState, key);
  };
  const canSetRef = (ref22, key) => {
    if (key && isTemplateRefKey(refs, key)) {
      return false;
    }
    return true;
  };
  if (oldRef != null && oldRef !== ref3) {
    invalidatePendingSetRef(oldRawRef);
    if (isString(oldRef)) {
      refs[oldRef] = null;
      if (canSetSetupRef(oldRef)) {
        setupState[oldRef] = null;
      }
    } else if (/* @__PURE__ */ isRef(oldRef)) {
      const oldRawRefAtom = oldRawRef;
      if (canSetRef(oldRef, oldRawRefAtom.k)) {
        oldRef.value = null;
      }
      if (oldRawRefAtom.k) refs[oldRawRefAtom.k] = null;
    }
  }
  if (isFunction(ref3)) {
    callWithErrorHandling(ref3, owner, 12, [value, refs]);
  } else {
    const _isString = isString(ref3);
    const _isRef = /* @__PURE__ */ isRef(ref3);
    if (_isString || _isRef) {
      const doSet = () => {
        if (rawRef.f) {
          const existing = _isString ? canSetSetupRef(ref3) ? setupState[ref3] : refs[ref3] : canSetRef() || !rawRef.k ? ref3.value : refs[rawRef.k];
          if (isUnmount) {
            isArray(existing) && remove(existing, refValue);
          } else {
            if (!isArray(existing)) {
              if (_isString) {
                refs[ref3] = [refValue];
                if (canSetSetupRef(ref3)) {
                  setupState[ref3] = refs[ref3];
                }
              } else {
                const newVal = [refValue];
                if (canSetRef(ref3, rawRef.k)) {
                  ref3.value = newVal;
                }
                if (rawRef.k) refs[rawRef.k] = newVal;
              }
            } else if (!existing.includes(refValue)) {
              existing.push(refValue);
            }
          }
        } else if (_isString) {
          refs[ref3] = value;
          if (canSetSetupRef(ref3)) {
            setupState[ref3] = value;
          }
        } else if (_isRef) {
          if (canSetRef(ref3, rawRef.k)) {
            ref3.value = value;
          }
          if (rawRef.k) refs[rawRef.k] = value;
        } else ;
      };
      if (value) {
        const job = () => {
          doSet();
          pendingSetRefMap.delete(rawRef);
        };
        job.id = -1;
        pendingSetRefMap.set(rawRef, job);
        queuePostRenderEffect(job, parentSuspense);
      } else {
        invalidatePendingSetRef(rawRef);
        doSet();
      }
    }
  }
}
function invalidatePendingSetRef(rawRef) {
  const pendingSetRef = pendingSetRefMap.get(rawRef);
  if (pendingSetRef) {
    pendingSetRef.flags |= 8;
    pendingSetRefMap.delete(rawRef);
  }
}
const isComment = (node) => node.nodeType === 8;
getGlobalThis().requestIdleCallback || ((cb) => setTimeout(cb, 1));
getGlobalThis().cancelIdleCallback || ((id) => clearTimeout(id));
function forEachElement(node, cb) {
  if (isComment(node) && node.data === "[") {
    let depth = 1;
    let next = node.nextSibling;
    while (next) {
      if (next.nodeType === 1) {
        const result = cb(next);
        if (result === false) {
          break;
        }
      } else if (isComment(next)) {
        if (next.data === "]") {
          if (--depth === 0) break;
        } else if (next.data === "[") {
          depth++;
        }
      }
      next = next.nextSibling;
    }
  } else {
    cb(node);
  }
}
const isAsyncWrapper = (i) => !!i.type.__asyncLoader;
// @__NO_SIDE_EFFECTS__
function defineAsyncComponent(source) {
  if (isFunction(source)) {
    source = { loader: source };
  }
  const {
    loader,
    loadingComponent,
    errorComponent,
    delay = 200,
    hydrate: hydrateStrategy,
    timeout,
    // undefined = never times out
    suspensible = true,
    onError: userOnError
  } = source;
  let pendingRequest = null;
  let resolvedComp;
  let retries = 0;
  const retry = () => {
    retries++;
    pendingRequest = null;
    return load();
  };
  const load = () => {
    let thisRequest;
    return pendingRequest || (thisRequest = pendingRequest = loader().catch((err) => {
      err = err instanceof Error ? err : new Error(String(err));
      if (userOnError) {
        return new Promise((resolve2, reject) => {
          const userRetry = () => resolve2(retry());
          const userFail = () => reject(err);
          userOnError(err, userRetry, userFail, retries + 1);
        });
      } else {
        throw err;
      }
    }).then((comp) => {
      if (thisRequest !== pendingRequest && pendingRequest) {
        return pendingRequest;
      }
      if (comp && (comp.__esModule || comp[Symbol.toStringTag] === "Module")) {
        comp = comp.default;
      }
      resolvedComp = comp;
      return comp;
    }));
  };
  return /* @__PURE__ */ defineComponent({
    name: "AsyncComponentWrapper",
    __asyncLoader: load,
    __asyncHydrate(el, instance, hydrate) {
      const wasConnected = el.isConnected;
      let patched = false;
      (instance.bu || (instance.bu = [])).push(() => patched = true);
      const performHydrate = () => {
        if (patched) {
          return;
        }
        if (!el.parentNode || wasConnected && !el.isConnected) return;
        hydrate();
      };
      const doHydrate = hydrateStrategy ? () => {
        const teardown = hydrateStrategy(
          performHydrate,
          (cb) => forEachElement(el, cb)
        );
        if (teardown) {
          (instance.bum || (instance.bum = [])).push(teardown);
        }
      } : performHydrate;
      if (resolvedComp) {
        doHydrate();
      } else {
        load().then(() => !instance.isUnmounted && doHydrate());
      }
    },
    get __asyncResolved() {
      return resolvedComp;
    },
    setup() {
      const instance = currentInstance;
      markAsyncBoundary(instance);
      if (resolvedComp) {
        return () => createInnerComp(resolvedComp, instance);
      }
      const onError = (err) => {
        pendingRequest = null;
        handleError(
          err,
          instance,
          13,
          !errorComponent,
          true
        );
      };
      if (suspensible && instance.suspense || isInSSRComponentSetup) {
        return load().then((comp) => {
          return () => createInnerComp(comp, instance);
        }).catch((err) => {
          onError(err);
          return () => errorComponent ? createVNode(errorComponent, {
            error: err
          }) : null;
        });
      }
      const loaded = /* @__PURE__ */ ref(false);
      const error = /* @__PURE__ */ ref();
      const delayed = /* @__PURE__ */ ref(!!delay);
      let timeoutTimer;
      let delayTimer;
      onScopeDispose(() => {
        if (timeoutTimer != null) clearTimeout(timeoutTimer);
        if (delayTimer != null) clearTimeout(delayTimer);
      });
      if (delay) {
        delayTimer = setTimeout(() => {
          if (instance.isUnmounted) return;
          delayed.value = false;
        }, delay);
      }
      if (timeout != null) {
        timeoutTimer = setTimeout(() => {
          if (instance.isUnmounted) return;
          if (!loaded.value && !error.value) {
            const err = new Error(
              `Async component timed out after ${timeout}ms.`
            );
            onError(err);
            error.value = err;
          }
        }, timeout);
      }
      load().then(() => {
        if (instance.isUnmounted) return;
        loaded.value = true;
        if (instance.parent && isKeepAlive(instance.parent.vnode)) {
          instance.parent.update();
        }
      }).catch((err) => {
        if (instance.isUnmounted) {
          pendingRequest = null;
          return;
        }
        onError(err);
        error.value = err;
      });
      return () => {
        if (loaded.value && resolvedComp) {
          return createInnerComp(resolvedComp, instance);
        } else if (error.value && errorComponent) {
          return createVNode(errorComponent, {
            error: error.value
          });
        } else if (loadingComponent && !delayed.value) {
          return createInnerComp(
            loadingComponent,
            instance
          );
        }
      };
    }
  });
}
function createInnerComp(comp, parent) {
  const { ref: ref22, props, children, ce } = parent.vnode;
  const vnode = createVNode(comp, props, children);
  vnode.ref = ref22;
  vnode.ce = ce;
  delete parent.vnode.ce;
  return vnode;
}
const isKeepAlive = (vnode) => vnode.type.__isKeepAlive;
function onActivated(hook, target) {
  registerKeepAliveHook(hook, "a", target);
}
function onDeactivated(hook, target) {
  registerKeepAliveHook(hook, "da", target);
}
function registerKeepAliveHook(hook, type, target = currentInstance) {
  const wrappedHook = hook.__wdc || (hook.__wdc = () => {
    let current = target;
    while (current) {
      if (current.isDeactivated) {
        return;
      }
      current = current.parent;
    }
    return hook();
  });
  injectHook(type, wrappedHook, target);
  if (target) {
    let current = target.parent;
    while (current && current.parent) {
      if (isKeepAlive(current.parent.vnode)) {
        injectToKeepAliveRoot(wrappedHook, type, target, current);
      }
      current = current.parent;
    }
  }
}
function injectToKeepAliveRoot(hook, type, target, keepAliveRoot) {
  const injected = injectHook(
    type,
    hook,
    keepAliveRoot,
    true
    /* prepend */
  );
  const removal = injectHook(
    "um",
    () => remove(keepAliveRoot[type], injected),
    target
  );
  removal.flags = 16;
}
function injectHook(type, hook, target = currentInstance, prepend = false) {
  if (target) {
    const hooks = target[type] || (target[type] = []);
    const wrappedHook = hook.__weh || (hook.__weh = (...args) => {
      pauseTracking();
      const reset = setCurrentInstance(target);
      const res = callWithAsyncErrorHandling(hook, target, type, args);
      reset();
      resetTracking();
      return res;
    });
    if (prepend) {
      hooks.unshift(wrappedHook);
    } else {
      hooks.push(wrappedHook);
    }
    return wrappedHook;
  }
}
const createHook = (lifecycle) => (hook, target = currentInstance) => {
  if (!isInSSRComponentSetup || lifecycle === "sp") {
    injectHook(lifecycle, (...args) => hook(...args), target);
  }
};
const onBeforeMount = createHook("bm");
const onMounted = createHook("m");
const onBeforeUpdate = createHook(
  "bu"
);
const onUpdated = createHook("u");
const onBeforeUnmount = createHook(
  "bum"
);
const onUnmounted = createHook("um");
const onServerPrefetch = createHook(
  "sp"
);
const onRenderTriggered = createHook("rtg");
const onRenderTracked = createHook("rtc");
function onErrorCaptured(hook, target = currentInstance) {
  injectHook("ec", hook, target);
}
const COMPONENTS = "components";
const NULL_DYNAMIC_COMPONENT = /* @__PURE__ */ Symbol.for("v-ndc");
function resolveDynamicComponent(component) {
  if (isString(component)) {
    return resolveAsset(COMPONENTS, component, false) || component;
  } else {
    return component || NULL_DYNAMIC_COMPONENT;
  }
}
function resolveAsset(type, name, warnMissing = true, maybeSelfReference = false) {
  const instance = currentRenderingInstance || currentInstance;
  if (instance) {
    const Component = instance.type;
    {
      const selfName = getComponentName(
        Component,
        false
      );
      if (selfName && (selfName === name || selfName === camelize(name) || selfName === capitalize(camelize(name)))) {
        return Component;
      }
    }
    const res = (
      // local registration
      // check instance[type] first which is resolved for options API
      resolve(instance[type] || Component[type], name) || // global registration
      resolve(instance.appContext[type], name)
    );
    if (!res && maybeSelfReference) {
      return Component;
    }
    return res;
  }
}
function resolve(registry, name) {
  return registry && (registry[name] || registry[camelize(name)] || registry[capitalize(camelize(name))]);
}
function renderList(source, renderItem, cache, index) {
  let ret;
  const cached = cache;
  const sourceIsArray = isArray(source);
  if (sourceIsArray || isString(source)) {
    const sourceIsReactiveArray = sourceIsArray && /* @__PURE__ */ isReactive(source);
    let needsWrap = false;
    let isReadonlySource = false;
    if (sourceIsReactiveArray) {
      needsWrap = !/* @__PURE__ */ isShallow(source);
      isReadonlySource = /* @__PURE__ */ isReadonly(source);
      source = shallowReadArray(source);
    }
    ret = new Array(source.length);
    for (let i = 0, l = source.length; i < l; i++) {
      ret[i] = renderItem(
        needsWrap ? isReadonlySource ? toReadonly(toReactive(source[i])) : toReactive(source[i]) : source[i],
        i,
        void 0,
        cached
      );
    }
  } else if (typeof source === "number") {
    if (!Number.isInteger(source) || source < 0) {
      ret = [];
    } else {
      ret = new Array(source);
      for (let i = 0; i < source; i++) {
        ret[i] = renderItem(i + 1, i, void 0, cached);
      }
    }
  } else if (isObject(source)) {
    if (source[Symbol.iterator]) {
      ret = Array.from(
        source,
        (item, i) => renderItem(item, i, void 0, cached)
      );
    } else {
      const keys = Object.keys(source);
      ret = new Array(keys.length);
      for (let i = 0, l = keys.length; i < l; i++) {
        const key = keys[i];
        ret[i] = renderItem(source[key], key, i, cached);
      }
    }
  } else {
    ret = [];
  }
  return ret;
}
const getPublicInstance = (i) => {
  if (!i) return null;
  if (isStatefulComponent(i)) return getComponentPublicInstance(i);
  return getPublicInstance(i.parent);
};
const publicPropertiesMap = (
  // Move PURE marker to new line to workaround compiler discarding it
  // due to type annotation
  /* @__PURE__ */ extend(/* @__PURE__ */ Object.create(null), {
    $: (i) => i,
    $el: (i) => i.vnode.el,
    $data: (i) => i.data,
    $props: (i) => i.props,
    $attrs: (i) => i.attrs,
    $slots: (i) => i.slots,
    $refs: (i) => i.refs,
    $parent: (i) => getPublicInstance(i.parent),
    $root: (i) => getPublicInstance(i.root),
    $host: (i) => i.ce,
    $emit: (i) => i.emit,
    $options: (i) => resolveMergedOptions(i),
    $forceUpdate: (i) => i.f || (i.f = () => {
      queueJob(i.update);
    }),
    $nextTick: (i) => i.n || (i.n = nextTick.bind(i.proxy)),
    $watch: (i) => instanceWatch.bind(i)
  })
);
const hasSetupBinding = (state, key) => state !== EMPTY_OBJ && !state.__isScriptSetup && hasOwn(state, key);
const PublicInstanceProxyHandlers = {
  get({ _: instance }, key) {
    if (key === "__v_skip") {
      return true;
    }
    const { ctx, setupState, data, props, accessCache, type, appContext } = instance;
    if (key[0] !== "$") {
      const n = accessCache[key];
      if (n !== void 0) {
        switch (n) {
          case 1:
            return setupState[key];
          case 2:
            return data[key];
          case 4:
            return ctx[key];
          case 3:
            return props[key];
        }
      } else if (hasSetupBinding(setupState, key)) {
        accessCache[key] = 1;
        return setupState[key];
      } else if (data !== EMPTY_OBJ && hasOwn(data, key)) {
        accessCache[key] = 2;
        return data[key];
      } else if (hasOwn(props, key)) {
        accessCache[key] = 3;
        return props[key];
      } else if (ctx !== EMPTY_OBJ && hasOwn(ctx, key)) {
        accessCache[key] = 4;
        return ctx[key];
      } else if (shouldCacheAccess) {
        accessCache[key] = 0;
      }
    }
    const publicGetter = publicPropertiesMap[key];
    let cssModule, globalProperties;
    if (publicGetter) {
      if (key === "$attrs") {
        track(instance.attrs, "get", "");
      }
      return publicGetter(instance);
    } else if (
      // css module (injected by vue-loader)
      (cssModule = type.__cssModules) && (cssModule = cssModule[key])
    ) {
      return cssModule;
    } else if (ctx !== EMPTY_OBJ && hasOwn(ctx, key)) {
      accessCache[key] = 4;
      return ctx[key];
    } else if (
      // global properties
      globalProperties = appContext.config.globalProperties, hasOwn(globalProperties, key)
    ) {
      {
        return globalProperties[key];
      }
    } else ;
  },
  set({ _: instance }, key, value) {
    const { data, setupState, ctx } = instance;
    if (hasSetupBinding(setupState, key)) {
      setupState[key] = value;
      return true;
    } else if (data !== EMPTY_OBJ && hasOwn(data, key)) {
      data[key] = value;
      return true;
    } else if (hasOwn(instance.props, key)) {
      return false;
    }
    if (key[0] === "$" && key.slice(1) in instance) {
      return false;
    } else {
      {
        ctx[key] = value;
      }
    }
    return true;
  },
  has({
    _: { data, setupState, accessCache, ctx, appContext, props, type }
  }, key) {
    let cssModules;
    return !!(accessCache[key] || data !== EMPTY_OBJ && key[0] !== "$" && hasOwn(data, key) || hasSetupBinding(setupState, key) || hasOwn(props, key) || hasOwn(ctx, key) || hasOwn(publicPropertiesMap, key) || hasOwn(appContext.config.globalProperties, key) || (cssModules = type.__cssModules) && cssModules[key]);
  },
  defineProperty(target, key, descriptor) {
    if (descriptor.get != null) {
      target._.accessCache[key] = 0;
    } else if (hasOwn(descriptor, "value")) {
      this.set(target, key, descriptor.value, null);
    }
    return Reflect.defineProperty(target, key, descriptor);
  }
};
function normalizePropsOrEmits(props) {
  return isArray(props) ? props.reduce(
    (normalized, p2) => (normalized[p2] = null, normalized),
    {}
  ) : props;
}
let shouldCacheAccess = true;
function applyOptions(instance) {
  const options = resolveMergedOptions(instance);
  const publicThis = instance.proxy;
  const ctx = instance.ctx;
  shouldCacheAccess = false;
  if (options.beforeCreate) {
    callHook$1(options.beforeCreate, instance, "bc");
  }
  const {
    // state
    data: dataOptions,
    computed: computedOptions,
    methods,
    watch: watchOptions,
    provide: provideOptions,
    inject: injectOptions,
    // lifecycle
    created,
    beforeMount,
    mounted,
    beforeUpdate,
    updated,
    activated,
    deactivated,
    beforeDestroy,
    beforeUnmount,
    destroyed,
    unmounted,
    render,
    renderTracked,
    renderTriggered,
    errorCaptured,
    serverPrefetch,
    // public API
    expose,
    inheritAttrs,
    // assets
    components,
    directives,
    filters
  } = options;
  const checkDuplicateProperties = null;
  if (injectOptions) {
    resolveInjections(injectOptions, ctx, checkDuplicateProperties);
  }
  if (methods) {
    for (const key in methods) {
      const methodHandler = methods[key];
      if (isFunction(methodHandler)) {
        {
          ctx[key] = methodHandler.bind(publicThis);
        }
      }
    }
  }
  if (dataOptions) {
    const data = dataOptions.call(publicThis, publicThis);
    if (!isObject(data)) ;
    else {
      instance.data = /* @__PURE__ */ reactive(data);
    }
  }
  shouldCacheAccess = true;
  if (computedOptions) {
    for (const key in computedOptions) {
      const opt = computedOptions[key];
      const get = isFunction(opt) ? opt.bind(publicThis, publicThis) : isFunction(opt.get) ? opt.get.bind(publicThis, publicThis) : NOOP;
      const set = !isFunction(opt) && isFunction(opt.set) ? opt.set.bind(publicThis) : NOOP;
      const c = computed({
        get,
        set
      });
      Object.defineProperty(ctx, key, {
        enumerable: true,
        configurable: true,
        get: () => c.value,
        set: (v) => c.value = v
      });
    }
  }
  if (watchOptions) {
    for (const key in watchOptions) {
      createWatcher(watchOptions[key], ctx, publicThis, key);
    }
  }
  if (provideOptions) {
    const provides = isFunction(provideOptions) ? provideOptions.call(publicThis) : provideOptions;
    Reflect.ownKeys(provides).forEach((key) => {
      provide(key, provides[key]);
    });
  }
  if (created) {
    callHook$1(created, instance, "c");
  }
  function registerLifecycleHook(register, hook) {
    if (isArray(hook)) {
      hook.forEach((_hook) => register(_hook.bind(publicThis)));
    } else if (hook) {
      register(hook.bind(publicThis));
    }
  }
  registerLifecycleHook(onBeforeMount, beforeMount);
  registerLifecycleHook(onMounted, mounted);
  registerLifecycleHook(onBeforeUpdate, beforeUpdate);
  registerLifecycleHook(onUpdated, updated);
  registerLifecycleHook(onActivated, activated);
  registerLifecycleHook(onDeactivated, deactivated);
  registerLifecycleHook(onErrorCaptured, errorCaptured);
  registerLifecycleHook(onRenderTracked, renderTracked);
  registerLifecycleHook(onRenderTriggered, renderTriggered);
  registerLifecycleHook(onBeforeUnmount, beforeUnmount);
  registerLifecycleHook(onUnmounted, unmounted);
  registerLifecycleHook(onServerPrefetch, serverPrefetch);
  if (isArray(expose)) {
    if (expose.length) {
      const exposed = instance.exposed || (instance.exposed = {});
      expose.forEach((key) => {
        Object.defineProperty(exposed, key, {
          get: () => publicThis[key],
          set: (val) => publicThis[key] = val,
          enumerable: true
        });
      });
    } else if (!instance.exposed) {
      instance.exposed = {};
    }
  }
  if (render && instance.render === NOOP) {
    instance.render = render;
  }
  if (inheritAttrs != null) {
    instance.inheritAttrs = inheritAttrs;
  }
  if (components) instance.components = components;
  if (directives) instance.directives = directives;
  if (serverPrefetch) {
    markAsyncBoundary(instance);
  }
}
function resolveInjections(injectOptions, ctx, checkDuplicateProperties = NOOP) {
  if (isArray(injectOptions)) {
    injectOptions = normalizeInject(injectOptions);
  }
  for (const key in injectOptions) {
    const opt = injectOptions[key];
    let injected;
    if (isObject(opt)) {
      if ("default" in opt) {
        injected = inject(
          opt.from || key,
          opt.default,
          true
        );
      } else {
        injected = inject(opt.from || key);
      }
    } else {
      injected = inject(opt);
    }
    if (/* @__PURE__ */ isRef(injected)) {
      Object.defineProperty(ctx, key, {
        enumerable: true,
        configurable: true,
        get: () => injected.value,
        set: (v) => injected.value = v
      });
    } else {
      ctx[key] = injected;
    }
  }
}
function callHook$1(hook, instance, type) {
  callWithAsyncErrorHandling(
    isArray(hook) ? hook.map((h2) => h2.bind(instance.proxy)) : hook.bind(instance.proxy),
    instance,
    type
  );
}
function createWatcher(raw, ctx, publicThis, key) {
  let getter = key.includes(".") ? createPathGetter(publicThis, key) : () => publicThis[key];
  if (isString(raw)) {
    const handler = ctx[raw];
    if (isFunction(handler)) {
      {
        watch(getter, handler);
      }
    }
  } else if (isFunction(raw)) {
    {
      watch(getter, raw.bind(publicThis));
    }
  } else if (isObject(raw)) {
    if (isArray(raw)) {
      raw.forEach((r) => createWatcher(r, ctx, publicThis, key));
    } else {
      const handler = isFunction(raw.handler) ? raw.handler.bind(publicThis) : ctx[raw.handler];
      if (isFunction(handler)) {
        watch(getter, handler, raw);
      }
    }
  } else ;
}
function resolveMergedOptions(instance) {
  const base = instance.type;
  const { mixins, extends: extendsOptions } = base;
  const {
    mixins: globalMixins,
    optionsCache: cache,
    config: { optionMergeStrategies }
  } = instance.appContext;
  const cached = cache.get(base);
  let resolved;
  if (cached) {
    resolved = cached;
  } else if (!globalMixins.length && !mixins && !extendsOptions) {
    {
      resolved = base;
    }
  } else {
    resolved = {};
    if (globalMixins.length) {
      globalMixins.forEach(
        (m) => mergeOptions(resolved, m, optionMergeStrategies, true)
      );
    }
    mergeOptions(resolved, base, optionMergeStrategies);
  }
  if (isObject(base)) {
    cache.set(base, resolved);
  }
  return resolved;
}
function mergeOptions(to, from, strats, asMixin = false) {
  const { mixins, extends: extendsOptions } = from;
  if (extendsOptions) {
    mergeOptions(to, extendsOptions, strats, true);
  }
  if (mixins) {
    mixins.forEach(
      (m) => mergeOptions(to, m, strats, true)
    );
  }
  for (const key in from) {
    if (asMixin && key === "expose") ;
    else {
      const strat = internalOptionMergeStrats[key] || strats && strats[key];
      to[key] = strat ? strat(to[key], from[key]) : from[key];
    }
  }
  return to;
}
const internalOptionMergeStrats = {
  data: mergeDataFn,
  props: mergeEmitsOrPropsOptions,
  emits: mergeEmitsOrPropsOptions,
  // objects
  methods: mergeObjectOptions,
  computed: mergeObjectOptions,
  // lifecycle
  beforeCreate: mergeAsArray,
  created: mergeAsArray,
  beforeMount: mergeAsArray,
  mounted: mergeAsArray,
  beforeUpdate: mergeAsArray,
  updated: mergeAsArray,
  beforeDestroy: mergeAsArray,
  beforeUnmount: mergeAsArray,
  destroyed: mergeAsArray,
  unmounted: mergeAsArray,
  activated: mergeAsArray,
  deactivated: mergeAsArray,
  errorCaptured: mergeAsArray,
  serverPrefetch: mergeAsArray,
  // assets
  components: mergeObjectOptions,
  directives: mergeObjectOptions,
  // watch
  watch: mergeWatchOptions,
  // provide / inject
  provide: mergeDataFn,
  inject: mergeInject
};
function mergeDataFn(to, from) {
  if (!from) {
    return to;
  }
  if (!to) {
    return from;
  }
  return function mergedDataFn() {
    return extend(
      isFunction(to) ? to.call(this, this) : to,
      isFunction(from) ? from.call(this, this) : from
    );
  };
}
function mergeInject(to, from) {
  return mergeObjectOptions(normalizeInject(to), normalizeInject(from));
}
function normalizeInject(raw) {
  if (isArray(raw)) {
    const res = {};
    for (let i = 0; i < raw.length; i++) {
      res[raw[i]] = raw[i];
    }
    return res;
  }
  return raw;
}
function mergeAsArray(to, from) {
  return to ? [...new Set([].concat(to, from))] : from;
}
function mergeObjectOptions(to, from) {
  return to ? extend(/* @__PURE__ */ Object.create(null), to, from) : from;
}
function mergeEmitsOrPropsOptions(to, from) {
  if (to) {
    if (isArray(to) && isArray(from)) {
      return [.../* @__PURE__ */ new Set([...to, ...from])];
    }
    return extend(
      /* @__PURE__ */ Object.create(null),
      normalizePropsOrEmits(to),
      normalizePropsOrEmits(from != null ? from : {})
    );
  } else {
    return from;
  }
}
function mergeWatchOptions(to, from) {
  if (!to) return from;
  if (!from) return to;
  const merged = extend(/* @__PURE__ */ Object.create(null), to);
  for (const key in from) {
    merged[key] = mergeAsArray(to[key], from[key]);
  }
  return merged;
}
function createAppContext() {
  return {
    app: null,
    config: {
      isNativeTag: NO,
      performance: false,
      globalProperties: {},
      optionMergeStrategies: {},
      errorHandler: void 0,
      warnHandler: void 0,
      compilerOptions: {}
    },
    mixins: [],
    components: {},
    directives: {},
    provides: /* @__PURE__ */ Object.create(null),
    optionsCache: /* @__PURE__ */ new WeakMap(),
    propsCache: /* @__PURE__ */ new WeakMap(),
    emitsCache: /* @__PURE__ */ new WeakMap()
  };
}
let uid$1 = 0;
function createAppAPI(render, hydrate) {
  return function createApp2(rootComponent, rootProps = null) {
    if (!isFunction(rootComponent)) {
      rootComponent = extend({}, rootComponent);
    }
    if (rootProps != null && !isObject(rootProps)) {
      rootProps = null;
    }
    const context = createAppContext();
    const installedPlugins = /* @__PURE__ */ new WeakSet();
    const pluginCleanupFns = [];
    let isMounted = false;
    const app2 = context.app = {
      _uid: uid$1++,
      _component: rootComponent,
      _props: rootProps,
      _container: null,
      _context: context,
      _instance: null,
      version,
      get config() {
        return context.config;
      },
      set config(v) {
      },
      use(plugin, ...options) {
        if (installedPlugins.has(plugin)) ;
        else if (plugin && isFunction(plugin.install)) {
          installedPlugins.add(plugin);
          plugin.install(app2, ...options);
        } else if (isFunction(plugin)) {
          installedPlugins.add(plugin);
          plugin(app2, ...options);
        } else ;
        return app2;
      },
      mixin(mixin) {
        {
          if (!context.mixins.includes(mixin)) {
            context.mixins.push(mixin);
          }
        }
        return app2;
      },
      component(name, component) {
        if (!component) {
          return context.components[name];
        }
        context.components[name] = component;
        return app2;
      },
      directive(name, directive) {
        if (!directive) {
          return context.directives[name];
        }
        context.directives[name] = directive;
        return app2;
      },
      mount(rootContainer, isHydrate, namespace) {
        if (!isMounted) {
          const vnode = app2._ceVNode || createVNode(rootComponent, rootProps);
          vnode.appContext = context;
          if (namespace === true) {
            namespace = "svg";
          } else if (namespace === false) {
            namespace = void 0;
          }
          {
            render(vnode, rootContainer, namespace);
          }
          isMounted = true;
          app2._container = rootContainer;
          rootContainer.__vue_app__ = app2;
          return getComponentPublicInstance(vnode.component);
        }
      },
      onUnmount(cleanupFn) {
        pluginCleanupFns.push(cleanupFn);
      },
      unmount() {
        if (isMounted) {
          callWithAsyncErrorHandling(
            pluginCleanupFns,
            app2._instance,
            16
          );
          render(null, app2._container);
          delete app2._container.__vue_app__;
        }
      },
      provide(key, value) {
        context.provides[key] = value;
        return app2;
      },
      runWithContext(fn) {
        const lastApp = currentApp;
        currentApp = app2;
        try {
          return fn();
        } finally {
          currentApp = lastApp;
        }
      }
    };
    return app2;
  };
}
let currentApp = null;
const getModelModifiers = (props, modelName) => {
  return modelName === "modelValue" || modelName === "model-value" ? props.modelModifiers : props[`${modelName}Modifiers`] || props[`${camelize(modelName)}Modifiers`] || props[`${hyphenate(modelName)}Modifiers`];
};
function emit(instance, event, ...rawArgs) {
  if (instance.isUnmounted) return;
  const props = instance.vnode.props || EMPTY_OBJ;
  let args = rawArgs;
  const isModelListener2 = event.startsWith("update:");
  const modifiers = isModelListener2 && getModelModifiers(props, event.slice(7));
  if (modifiers) {
    if (modifiers.trim) {
      args = rawArgs.map((a) => isString(a) ? a.trim() : a);
    }
    if (modifiers.number) {
      args = args.map(looseToNumber);
    }
  }
  let handlerName;
  let handler = props[handlerName = toHandlerKey(event)] || // also try camelCase event handler (#2249)
  props[handlerName = toHandlerKey(camelize(event))];
  if (!handler && isModelListener2) {
    handler = props[handlerName = toHandlerKey(hyphenate(event))];
  }
  if (handler) {
    callWithAsyncErrorHandling(
      handler,
      instance,
      6,
      args
    );
  }
  const onceHandler = props[handlerName + `Once`];
  if (onceHandler) {
    if (!instance.emitted) {
      instance.emitted = {};
    } else if (instance.emitted[handlerName]) {
      return;
    }
    instance.emitted[handlerName] = true;
    callWithAsyncErrorHandling(
      onceHandler,
      instance,
      6,
      args
    );
  }
}
const mixinEmitsCache = /* @__PURE__ */ new WeakMap();
function normalizeEmitsOptions(comp, appContext, asMixin = false) {
  const cache = asMixin ? mixinEmitsCache : appContext.emitsCache;
  const cached = cache.get(comp);
  if (cached !== void 0) {
    return cached;
  }
  const raw = comp.emits;
  let normalized = {};
  let hasExtends = false;
  if (!isFunction(comp)) {
    const extendEmits = (raw2) => {
      const normalizedFromExtend = normalizeEmitsOptions(raw2, appContext, true);
      if (normalizedFromExtend) {
        hasExtends = true;
        extend(normalized, normalizedFromExtend);
      }
    };
    if (!asMixin && appContext.mixins.length) {
      appContext.mixins.forEach(extendEmits);
    }
    if (comp.extends) {
      extendEmits(comp.extends);
    }
    if (comp.mixins) {
      comp.mixins.forEach(extendEmits);
    }
  }
  if (!raw && !hasExtends) {
    if (isObject(comp)) {
      cache.set(comp, null);
    }
    return null;
  }
  if (isArray(raw)) {
    raw.forEach((key) => normalized[key] = null);
  } else {
    extend(normalized, raw);
  }
  if (isObject(comp)) {
    cache.set(comp, normalized);
  }
  return normalized;
}
function isEmitListener(options, key) {
  if (!options || !isOn(key)) {
    return false;
  }
  key = key.slice(2);
  key = key === "Once" ? key : key.replace(/Once$/, "");
  return hasOwn(options, key[0].toLowerCase() + key.slice(1)) || hasOwn(options, hyphenate(key)) || hasOwn(options, key);
}
function markAttrsAccessed() {
}
function renderComponentRoot(instance) {
  const {
    type: Component,
    vnode,
    proxy,
    withProxy,
    propsOptions: [propsOptions],
    slots,
    attrs,
    emit: emit2,
    render,
    renderCache,
    props,
    data,
    setupState,
    ctx,
    inheritAttrs
  } = instance;
  const prev = setCurrentRenderingInstance(instance);
  let result;
  let fallthroughAttrs;
  try {
    if (vnode.shapeFlag & 4) {
      const proxyToUse = withProxy || proxy;
      const thisProxy = false ? new Proxy(proxyToUse, {
        get(target, key, receiver) {
          warn$1(
            `Property '${String(
              key
            )}' was accessed via 'this'. Avoid using 'this' in templates.`
          );
          return Reflect.get(target, key, receiver);
        }
      }) : proxyToUse;
      result = normalizeVNode(
        render.call(
          thisProxy,
          proxyToUse,
          renderCache,
          false ? /* @__PURE__ */ shallowReadonly(props) : props,
          setupState,
          data,
          ctx
        )
      );
      fallthroughAttrs = attrs;
    } else {
      const render2 = Component;
      if (false) ;
      result = normalizeVNode(
        render2.length > 1 ? render2(
          false ? /* @__PURE__ */ shallowReadonly(props) : props,
          false ? {
            get attrs() {
              markAttrsAccessed();
              return /* @__PURE__ */ shallowReadonly(attrs);
            },
            slots,
            emit: emit2
          } : { attrs, slots, emit: emit2 }
        ) : render2(
          false ? /* @__PURE__ */ shallowReadonly(props) : props,
          null
        )
      );
      fallthroughAttrs = Component.props ? attrs : getFunctionalFallthrough(attrs);
    }
  } catch (err) {
    blockStack.length = 0;
    handleError(err, instance, 1);
    result = createVNode(Comment);
  }
  let root = result;
  if (fallthroughAttrs && inheritAttrs !== false) {
    const keys = Object.keys(fallthroughAttrs);
    const { shapeFlag } = root;
    if (keys.length) {
      if (shapeFlag & (1 | 6)) {
        if (propsOptions && keys.some(isModelListener)) {
          fallthroughAttrs = filterModelListeners(
            fallthroughAttrs,
            propsOptions
          );
        }
        root = cloneVNode(root, fallthroughAttrs, false, true);
      }
    }
  }
  if (vnode.dirs) {
    root = cloneVNode(root, null, false, true);
    root.dirs = root.dirs ? root.dirs.concat(vnode.dirs) : vnode.dirs;
  }
  if (vnode.transition) {
    const child = isTeleport(root.type) ? getInnerChild$1(root) || root : root;
    setTransitionHooks(child, vnode.transition);
  }
  {
    result = root;
  }
  setCurrentRenderingInstance(prev);
  return result;
}
function filterSingleRoot(children, recurse = true) {
  let singleRoot;
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (isVNode(child)) {
      if (child.type !== Comment || child.children === "v-if") {
        if (singleRoot) {
          return;
        } else {
          singleRoot = child;
        }
      }
    } else {
      return;
    }
  }
  return singleRoot;
}
const getFunctionalFallthrough = (attrs) => {
  let res;
  for (const key in attrs) {
    if (key === "class" || key === "style" || isOn(key)) {
      (res || (res = {}))[key] = attrs[key];
    }
  }
  return res;
};
const filterModelListeners = (attrs, props) => {
  const res = {};
  for (const key in attrs) {
    if (!isModelListener(key) || !(key.slice(9) in props)) {
      res[key] = attrs[key];
    }
  }
  return res;
};
function shouldUpdateComponent(prevVNode, nextVNode, optimized) {
  const { props: prevProps, children: prevChildren, component } = prevVNode;
  const { props: nextProps, children: nextChildren, patchFlag } = nextVNode;
  const emits = component.emitsOptions;
  if (nextVNode.dirs || nextVNode.transition) {
    return true;
  }
  if (optimized && patchFlag >= 0) {
    if (patchFlag & 1024) {
      return true;
    }
    if (patchFlag & 16) {
      if (!prevProps) {
        return !!nextProps;
      }
      return hasPropsChanged(prevProps, nextProps, emits);
    } else if (patchFlag & 8) {
      const dynamicProps = nextVNode.dynamicProps;
      for (let i = 0; i < dynamicProps.length; i++) {
        const key = dynamicProps[i];
        if (hasPropValueChanged(nextProps, prevProps, key) && !isEmitListener(emits, key)) {
          return true;
        }
      }
    }
  } else {
    if (prevChildren || nextChildren) {
      if (!nextChildren || !nextChildren.$stable) {
        return true;
      }
    }
    if (prevProps === nextProps) {
      return false;
    }
    if (!prevProps) {
      return !!nextProps;
    }
    if (!nextProps) {
      return true;
    }
    return hasPropsChanged(prevProps, nextProps, emits);
  }
  return false;
}
function hasPropsChanged(prevProps, nextProps, emitsOptions) {
  const nextKeys = Object.keys(nextProps);
  if (nextKeys.length !== Object.keys(prevProps).length) {
    return true;
  }
  for (let i = 0; i < nextKeys.length; i++) {
    const key = nextKeys[i];
    if (!hasOwn(prevProps, key) || hasPropValueChanged(nextProps, prevProps, key) && !isEmitListener(emitsOptions, key)) {
      return true;
    }
  }
  return false;
}
function hasPropValueChanged(nextProps, prevProps, key) {
  const nextProp = nextProps[key];
  const prevProp = prevProps[key];
  if (key === "style" && isObject(nextProp) && isObject(prevProp)) {
    return !looseEqual(nextProp, prevProp);
  }
  return nextProp !== prevProp;
}
function updateHOCHostEl({ vnode, parent, suspense }, el) {
  while (parent) {
    const root = parent.subTree;
    if (root.suspense && root.suspense.activeBranch === vnode) {
      root.suspense.vnode.el = root.el = el;
      vnode = root;
    }
    if (root === vnode) {
      (vnode = parent.vnode).el = el;
      parent = parent.parent;
    } else {
      break;
    }
  }
  if (suspense && suspense.activeBranch === vnode) {
    suspense.vnode.el = el;
  }
}
const internalObjectProto = {};
const createInternalObject = () => Object.create(internalObjectProto);
const isInternalObject = (obj) => Object.getPrototypeOf(obj) === internalObjectProto;
function initProps(instance, rawProps, isStateful, isSSR = false) {
  const props = {};
  const attrs = createInternalObject();
  instance.propsDefaults = /* @__PURE__ */ Object.create(null);
  setFullProps(instance, rawProps, props, attrs);
  for (const key in instance.propsOptions[0]) {
    if (!(key in props)) {
      props[key] = void 0;
    }
  }
  if (isStateful) {
    instance.props = isSSR ? props : /* @__PURE__ */ shallowReactive(props);
  } else {
    if (!instance.type.props) {
      instance.props = attrs;
    } else {
      instance.props = props;
    }
  }
  instance.attrs = attrs;
}
function updateProps(instance, rawProps, rawPrevProps, optimized) {
  const {
    props,
    attrs,
    vnode: { patchFlag }
  } = instance;
  const rawCurrentProps = /* @__PURE__ */ toRaw(props);
  const [options] = instance.propsOptions;
  let hasAttrsChanged = false;
  if (
    // always force full diff in dev
    // - #1942 if hmr is enabled with sfc component
    // - vite#872 non-sfc component used by sfc component
    (optimized || patchFlag > 0) && !(patchFlag & 16)
  ) {
    if (patchFlag & 8) {
      const propsToUpdate = instance.vnode.dynamicProps;
      for (let i = 0; i < propsToUpdate.length; i++) {
        let key = propsToUpdate[i];
        if (isEmitListener(instance.emitsOptions, key)) {
          continue;
        }
        const value = rawProps[key];
        if (options) {
          if (hasOwn(attrs, key)) {
            if (value !== attrs[key]) {
              attrs[key] = value;
              hasAttrsChanged = true;
            }
          } else {
            const camelizedKey = camelize(key);
            props[camelizedKey] = resolvePropValue(
              options,
              rawCurrentProps,
              camelizedKey,
              value,
              instance,
              false
            );
          }
        } else {
          if (value !== attrs[key]) {
            attrs[key] = value;
            hasAttrsChanged = true;
          }
        }
      }
    }
  } else {
    if (setFullProps(instance, rawProps, props, attrs)) {
      hasAttrsChanged = true;
    }
    let kebabKey;
    for (const key in rawCurrentProps) {
      if (!rawProps || // for camelCase
      !hasOwn(rawProps, key) && // it's possible the original props was passed in as kebab-case
      // and converted to camelCase (#955)
      ((kebabKey = hyphenate(key)) === key || !hasOwn(rawProps, kebabKey))) {
        if (options) {
          if (rawPrevProps && // for camelCase
          (rawPrevProps[key] !== void 0 || // for kebab-case
          rawPrevProps[kebabKey] !== void 0)) {
            props[key] = resolvePropValue(
              options,
              rawCurrentProps,
              key,
              void 0,
              instance,
              true
            );
          }
        } else {
          delete props[key];
        }
      }
    }
    if (attrs !== rawCurrentProps) {
      for (const key in attrs) {
        if (!rawProps || !hasOwn(rawProps, key) && true) {
          delete attrs[key];
          hasAttrsChanged = true;
        }
      }
    }
  }
  if (hasAttrsChanged) {
    trigger(instance.attrs, "set", "");
  }
}
function setFullProps(instance, rawProps, props, attrs) {
  const [options, needCastKeys] = instance.propsOptions;
  let hasAttrsChanged = false;
  let rawCastValues;
  if (rawProps) {
    for (let key in rawProps) {
      if (isReservedProp(key)) {
        continue;
      }
      const value = rawProps[key];
      let camelKey;
      if (options && hasOwn(options, camelKey = camelize(key))) {
        if (!needCastKeys || !needCastKeys.includes(camelKey)) {
          props[camelKey] = value;
        } else {
          (rawCastValues || (rawCastValues = {}))[camelKey] = value;
        }
      } else if (!isEmitListener(instance.emitsOptions, key)) {
        if (!(key in attrs) || value !== attrs[key]) {
          attrs[key] = value;
          hasAttrsChanged = true;
        }
      }
    }
  }
  if (needCastKeys) {
    const rawCurrentProps = /* @__PURE__ */ toRaw(props);
    const castValues = rawCastValues || EMPTY_OBJ;
    for (let i = 0; i < needCastKeys.length; i++) {
      const key = needCastKeys[i];
      props[key] = resolvePropValue(
        options,
        rawCurrentProps,
        key,
        castValues[key],
        instance,
        !hasOwn(castValues, key)
      );
    }
  }
  return hasAttrsChanged;
}
function resolvePropValue(options, props, key, value, instance, isAbsent) {
  const opt = options[key];
  if (opt != null) {
    const hasDefault = hasOwn(opt, "default");
    if (hasDefault && value === void 0) {
      const defaultValue = opt.default;
      if (opt.type !== Function && !opt.skipFactory && isFunction(defaultValue)) {
        const { propsDefaults } = instance;
        if (key in propsDefaults) {
          value = propsDefaults[key];
        } else {
          const reset = setCurrentInstance(instance);
          value = propsDefaults[key] = defaultValue.call(
            null,
            props
          );
          reset();
        }
      } else {
        value = defaultValue;
      }
      if (instance.ce) {
        instance.ce._setProp(key, value);
      }
    }
    if (opt[
      0
      /* shouldCast */
    ]) {
      if (isAbsent && !hasDefault) {
        value = false;
      } else if (opt[
        1
        /* shouldCastTrue */
      ] && (value === "" || value === hyphenate(key))) {
        value = true;
      }
    }
  }
  return value;
}
const mixinPropsCache = /* @__PURE__ */ new WeakMap();
function normalizePropsOptions(comp, appContext, asMixin = false) {
  const cache = asMixin ? mixinPropsCache : appContext.propsCache;
  const cached = cache.get(comp);
  if (cached) {
    return cached;
  }
  const raw = comp.props;
  const normalized = {};
  const needCastKeys = [];
  let hasExtends = false;
  if (!isFunction(comp)) {
    const extendProps = (raw2) => {
      hasExtends = true;
      const [props, keys] = normalizePropsOptions(raw2, appContext, true);
      extend(normalized, props);
      if (keys) needCastKeys.push(...keys);
    };
    if (!asMixin && appContext.mixins.length) {
      appContext.mixins.forEach(extendProps);
    }
    if (comp.extends) {
      extendProps(comp.extends);
    }
    if (comp.mixins) {
      comp.mixins.forEach(extendProps);
    }
  }
  if (!raw && !hasExtends) {
    if (isObject(comp)) {
      cache.set(comp, EMPTY_ARR);
    }
    return EMPTY_ARR;
  }
  if (isArray(raw)) {
    for (let i = 0; i < raw.length; i++) {
      const normalizedKey = camelize(raw[i]);
      if (validatePropName(normalizedKey)) {
        normalized[normalizedKey] = EMPTY_OBJ;
      }
    }
  } else if (raw) {
    for (const key in raw) {
      const normalizedKey = camelize(key);
      if (validatePropName(normalizedKey)) {
        const opt = raw[key];
        const prop = normalized[normalizedKey] = isArray(opt) || isFunction(opt) ? { type: opt } : extend({}, opt);
        const propType = prop.type;
        let shouldCast = false;
        let shouldCastTrue = true;
        if (isArray(propType)) {
          for (let index = 0; index < propType.length; ++index) {
            const type = propType[index];
            const typeName = isFunction(type) && type.name;
            if (typeName === "Boolean") {
              shouldCast = true;
              break;
            } else if (typeName === "String") {
              shouldCastTrue = false;
            }
          }
        } else {
          shouldCast = isFunction(propType) && propType.name === "Boolean";
        }
        prop[
          0
          /* shouldCast */
        ] = shouldCast;
        prop[
          1
          /* shouldCastTrue */
        ] = shouldCastTrue;
        if (shouldCast || hasOwn(prop, "default")) {
          needCastKeys.push(normalizedKey);
        }
      }
    }
  }
  const res = [normalized, needCastKeys];
  if (isObject(comp)) {
    cache.set(comp, res);
  }
  return res;
}
function validatePropName(key) {
  if (key[0] !== "$" && !isReservedProp(key)) {
    return true;
  }
  return false;
}
const isInternalKey = (key) => key === "_" || key === "_ctx" || key === "$stable";
const normalizeSlotValue = (value) => isArray(value) ? value.map(normalizeVNode) : [normalizeVNode(value)];
const normalizeSlot = (key, rawSlot, ctx) => {
  if (rawSlot._n) {
    return rawSlot;
  }
  const normalized = withCtx((...args) => {
    if (false) ;
    return normalizeSlotValue(rawSlot(...args));
  }, ctx);
  normalized._c = false;
  return normalized;
};
const normalizeObjectSlots = (rawSlots, slots, instance) => {
  const ctx = rawSlots._ctx;
  for (const key in rawSlots) {
    if (isInternalKey(key)) continue;
    const value = rawSlots[key];
    if (isFunction(value)) {
      slots[key] = normalizeSlot(key, value, ctx);
    } else if (value != null) {
      const normalized = normalizeSlotValue(value);
      slots[key] = () => normalized;
    }
  }
};
const normalizeVNodeSlots = (instance, children) => {
  const normalized = normalizeSlotValue(children);
  instance.slots.default = () => normalized;
};
const assignSlots = (slots, children, optimized) => {
  for (const key in children) {
    if (optimized || !isInternalKey(key)) {
      slots[key] = children[key];
    }
  }
};
const initSlots = (instance, children, optimized) => {
  const slots = instance.slots = createInternalObject();
  if (instance.vnode.shapeFlag & 32) {
    const type = children._;
    if (type) {
      assignSlots(slots, children, optimized);
      if (optimized) {
        def(slots, "_", type, true);
      }
    } else {
      normalizeObjectSlots(children, slots);
    }
  } else if (children) {
    normalizeVNodeSlots(instance, children);
  }
};
const updateSlots = (instance, children, optimized) => {
  const { vnode, slots } = instance;
  let needDeletionCheck = true;
  let deletionComparisonTarget = EMPTY_OBJ;
  if (vnode.shapeFlag & 32) {
    const type = children._;
    if (type) {
      if (optimized && type === 1) {
        needDeletionCheck = false;
      } else {
        assignSlots(slots, children, optimized);
      }
    } else {
      needDeletionCheck = !children.$stable;
      normalizeObjectSlots(children, slots);
    }
    deletionComparisonTarget = children;
  } else if (children) {
    normalizeVNodeSlots(instance, children);
    deletionComparisonTarget = { default: 1 };
  }
  if (needDeletionCheck) {
    for (const key in slots) {
      if (!isInternalKey(key) && deletionComparisonTarget[key] == null) {
        delete slots[key];
      }
    }
  }
};
const queuePostRenderEffect = queueEffectWithSuspense;
function createRenderer(options) {
  return baseCreateRenderer(options);
}
function baseCreateRenderer(options, createHydrationFns) {
  const target = getGlobalThis();
  target.__VUE__ = true;
  const {
    insert: hostInsert,
    remove: hostRemove,
    patchProp: hostPatchProp,
    createElement: hostCreateElement,
    createText: hostCreateText,
    createComment: hostCreateComment,
    setText: hostSetText,
    setElementText: hostSetElementText,
    parentNode: hostParentNode,
    nextSibling: hostNextSibling,
    setScopeId: hostSetScopeId = NOOP,
    insertStaticContent: hostInsertStaticContent
  } = options;
  const patch = (n1, n2, container, anchor = null, parentComponent = null, parentSuspense = null, namespace = void 0, slotScopeIds = null, optimized = !!n2.dynamicChildren) => {
    if (n1 === n2) {
      return;
    }
    if (n1 && !isSameVNodeType(n1, n2)) {
      anchor = getNextHostNode(n1);
      unmount(n1, parentComponent, parentSuspense, true);
      n1 = null;
    }
    if (n2.patchFlag === -2) {
      optimized = false;
      n2.dynamicChildren = null;
    }
    if (n2.dynamicChildren && n1 && n1.dynamicChildren && n1.dynamicChildren.hasOnce) {
      if (n2.dynamicChildren === EMPTY_ARR) {
        n2.dynamicChildren = [];
      }
      n2.dynamicChildren.hasOnce = true;
    }
    const { type, ref: ref3, shapeFlag } = n2;
    switch (type) {
      case Text:
        processText(n1, n2, container, anchor);
        break;
      case Comment:
        processCommentNode(n1, n2, container, anchor);
        break;
      case Static:
        if (n1 == null) {
          mountStaticNode(n2, container, anchor, namespace);
        }
        break;
      case Fragment:
        processFragment(
          n1,
          n2,
          container,
          anchor,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds,
          optimized
        );
        break;
      default:
        if (shapeFlag & 1) {
          processElement(
            n1,
            n2,
            container,
            anchor,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized
          );
        } else if (shapeFlag & 6) {
          processComponent(
            n1,
            n2,
            container,
            anchor,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized
          );
        } else if (shapeFlag & 64) {
          type.process(
            n1,
            n2,
            container,
            anchor,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized,
            internals
          );
        } else if (shapeFlag & 128) {
          type.process(
            n1,
            n2,
            container,
            anchor,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized,
            internals
          );
        } else ;
    }
    if (ref3 != null && parentComponent) {
      setRef(ref3, n1 && n1.ref, parentSuspense, n2 || n1, !n2);
    } else if (ref3 == null && n1 && n1.ref != null) {
      setRef(n1.ref, null, parentSuspense, n1, true);
    }
  };
  const processText = (n1, n2, container, anchor) => {
    if (n1 == null) {
      hostInsert(
        n2.el = hostCreateText(n2.children),
        container,
        anchor
      );
    } else {
      const el = n2.el = n1.el;
      if (n2.children !== n1.children) {
        hostSetText(el, n2.children);
      }
    }
  };
  const processCommentNode = (n1, n2, container, anchor) => {
    if (n1 == null) {
      hostInsert(
        n2.el = hostCreateComment(n2.children || ""),
        container,
        anchor
      );
    } else {
      n2.el = n1.el;
    }
  };
  const mountStaticNode = (n2, container, anchor, namespace) => {
    [n2.el, n2.anchor] = hostInsertStaticContent(
      n2.children,
      container,
      anchor,
      namespace,
      n2.el,
      n2.anchor
    );
  };
  const moveStaticNode = ({ el, anchor }, container, nextSibling) => {
    let next;
    while (el && el !== anchor) {
      next = hostNextSibling(el);
      hostInsert(el, container, nextSibling);
      el = next;
    }
    hostInsert(anchor, container, nextSibling);
  };
  const removeStaticNode = ({ el, anchor }) => {
    let next;
    while (el && el !== anchor) {
      next = hostNextSibling(el);
      hostRemove(el);
      el = next;
    }
    hostRemove(anchor);
  };
  const processElement = (n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
    if (n2.type === "svg") {
      namespace = "svg";
    } else if (n2.type === "math") {
      namespace = "mathml";
    }
    if (n1 == null) {
      mountElement(
        n2,
        container,
        anchor,
        parentComponent,
        parentSuspense,
        namespace,
        slotScopeIds,
        optimized
      );
    } else {
      const customElement = n1.el && n1.el._isVueCE ? n1.el : null;
      try {
        if (customElement) {
          customElement._beginPatch();
        }
        patchElement(
          n1,
          n2,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds,
          optimized
        );
      } finally {
        if (customElement) {
          customElement._endPatch();
        }
      }
    }
  };
  const mountElement = (vnode, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
    let el;
    let vnodeHook;
    const { props, shapeFlag, transition, dirs } = vnode;
    el = vnode.el = hostCreateElement(
      vnode.type,
      namespace,
      props && props.is,
      props
    );
    if (shapeFlag & 8) {
      hostSetElementText(el, vnode.children);
    } else if (shapeFlag & 16) {
      mountChildren(
        vnode.children,
        el,
        null,
        parentComponent,
        parentSuspense,
        resolveChildrenNamespace(vnode, namespace),
        slotScopeIds,
        optimized
      );
    }
    if (dirs) {
      invokeDirectiveHook(vnode, null, parentComponent, "created");
    }
    setScopeId(el, vnode, vnode.scopeId, slotScopeIds, parentComponent);
    if (props) {
      for (const key in props) {
        if (key !== "value" && !isReservedProp(key)) {
          hostPatchProp(el, key, null, props[key], namespace, parentComponent);
        }
      }
      if ("value" in props) {
        hostPatchProp(el, "value", null, props.value, namespace);
      }
      if (vnodeHook = props.onVnodeBeforeMount) {
        invokeVNodeHook(vnodeHook, parentComponent, vnode);
      }
    }
    if (dirs) {
      invokeDirectiveHook(vnode, null, parentComponent, "beforeMount");
    }
    const needCallTransitionHooks = needTransition(parentSuspense, transition);
    if (needCallTransitionHooks) {
      transition.beforeEnter(el);
    } else if (transition && !transition.persisted) {
      el[deferredEnterKey] = true;
    }
    hostInsert(el, container, anchor);
    if ((vnodeHook = props && props.onVnodeMounted) || needCallTransitionHooks || dirs) {
      queuePostRenderEffect(() => {
        try {
          vnodeHook && invokeVNodeHook(vnodeHook, parentComponent, vnode);
          needCallTransitionHooks && transition.enter(el);
          dirs && invokeDirectiveHook(vnode, null, parentComponent, "mounted");
        } finally {
        }
      }, parentSuspense);
    }
  };
  const setScopeId = (el, vnode, scopeId, slotScopeIds, parentComponent) => {
    if (scopeId) {
      hostSetScopeId(el, scopeId);
    }
    if (slotScopeIds) {
      for (let i = 0; i < slotScopeIds.length; i++) {
        hostSetScopeId(el, slotScopeIds[i]);
      }
    }
    if (parentComponent) {
      let subTree = parentComponent.subTree;
      if (vnode === subTree || isSuspense(subTree.type) && (subTree.ssContent === vnode || subTree.ssFallback === vnode)) {
        const parentVNode = parentComponent.vnode;
        setScopeId(
          el,
          parentVNode,
          parentVNode.scopeId,
          parentVNode.slotScopeIds,
          parentComponent.parent
        );
      }
    }
  };
  const mountChildren = (children, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized, start = 0) => {
    for (let i = start; i < children.length; i++) {
      const child = children[i] = optimized ? cloneIfMounted(children[i]) : normalizeVNode(children[i]);
      patch(
        null,
        child,
        container,
        anchor,
        parentComponent,
        parentSuspense,
        namespace,
        slotScopeIds,
        optimized
      );
    }
  };
  const patchElement = (n1, n2, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
    const el = n2.el = n1.el;
    let { patchFlag, dynamicChildren, dirs } = n2;
    patchFlag |= n1.patchFlag & 16;
    const oldProps = n1.props || EMPTY_OBJ;
    const newProps = n2.props || EMPTY_OBJ;
    let vnodeHook;
    parentComponent && toggleRecurse(parentComponent, false);
    if (vnodeHook = newProps.onVnodeBeforeUpdate) {
      invokeVNodeHook(vnodeHook, parentComponent, n2, n1);
    }
    if (dirs) {
      invokeDirectiveHook(n2, n1, parentComponent, "beforeUpdate");
    }
    parentComponent && toggleRecurse(parentComponent, true);
    if (
      // #6385 the old vnode may be a user-wrapped non-isomorphic block
      // Force full diff when block metadata is unstable.
      dynamicChildren && (!n1.dynamicChildren || n1.dynamicChildren.length !== dynamicChildren.length)
    ) {
      patchFlag = 0;
      optimized = false;
      dynamicChildren = null;
    }
    if (oldProps.innerHTML && newProps.innerHTML == null || oldProps.textContent && newProps.textContent == null) {
      hostSetElementText(el, "");
    }
    if (dynamicChildren) {
      patchBlockChildren(
        n1.dynamicChildren,
        dynamicChildren,
        el,
        parentComponent,
        parentSuspense,
        resolveChildrenNamespace(n2, namespace),
        slotScopeIds
      );
    } else if (!optimized) {
      patchChildren(
        n1,
        n2,
        el,
        null,
        parentComponent,
        parentSuspense,
        resolveChildrenNamespace(n2, namespace),
        slotScopeIds,
        false
      );
    }
    if (patchFlag > 0) {
      if (patchFlag & 16) {
        patchProps(el, oldProps, newProps, parentComponent, namespace);
      } else {
        if (patchFlag & 2) {
          if (oldProps.class !== newProps.class) {
            hostPatchProp(el, "class", null, newProps.class, namespace);
          }
        }
        if (patchFlag & 4) {
          hostPatchProp(el, "style", oldProps.style, newProps.style, namespace);
        }
        if (patchFlag & 8) {
          const propsToUpdate = n2.dynamicProps;
          for (let i = 0; i < propsToUpdate.length; i++) {
            const key = propsToUpdate[i];
            const prev = oldProps[key];
            const next = newProps[key];
            if (next !== prev || key === "value") {
              hostPatchProp(el, key, prev, next, namespace, parentComponent);
            }
          }
        }
      }
      if (patchFlag & 1) {
        if (n1.children !== n2.children) {
          hostSetElementText(el, n2.children);
        }
      }
    } else if (!optimized && dynamicChildren == null) {
      patchProps(el, oldProps, newProps, parentComponent, namespace);
    }
    if ((vnodeHook = newProps.onVnodeUpdated) || dirs) {
      queuePostRenderEffect(() => {
        vnodeHook && invokeVNodeHook(vnodeHook, parentComponent, n2, n1);
        dirs && invokeDirectiveHook(n2, n1, parentComponent, "updated");
      }, parentSuspense);
    }
  };
  const patchBlockChildren = (oldChildren, newChildren, fallbackContainer, parentComponent, parentSuspense, namespace, slotScopeIds) => {
    for (let i = 0; i < newChildren.length; i++) {
      const oldVNode = oldChildren[i];
      const newVNode = newChildren[i];
      const oldEl = oldVNode.el || resolveAsyncComponentPlaceholder(oldVNode);
      const container = (
        // oldVNode may be an errored async setup() component inside Suspense
        // which will not have a mounted element
        oldEl && // - In the case of a Fragment, we need to provide the actual parent
        // of the Fragment itself so it can move its children.
        (oldVNode.type === Fragment || // - In the case of different nodes, there is going to be a replacement
        // which also requires the correct parent container
        !isSameVNodeType(oldVNode, newVNode) || // - In the case of a component, it could contain anything.
        oldVNode.shapeFlag & (6 | 64 | 128)) ? hostParentNode(oldEl) : (
          // In other cases, the parent container is not actually used so we
          // just pass the block element here to avoid a DOM parentNode call.
          fallbackContainer
        )
      );
      patch(
        oldVNode,
        newVNode,
        container,
        null,
        parentComponent,
        parentSuspense,
        namespace,
        slotScopeIds,
        true
      );
    }
  };
  const patchProps = (el, oldProps, newProps, parentComponent, namespace) => {
    if (oldProps !== newProps) {
      if (oldProps !== EMPTY_OBJ) {
        for (const key in oldProps) {
          if (!isReservedProp(key) && !(key in newProps)) {
            hostPatchProp(
              el,
              key,
              oldProps[key],
              null,
              namespace,
              parentComponent
            );
          }
        }
      }
      for (const key in newProps) {
        if (isReservedProp(key)) continue;
        const next = newProps[key];
        const prev = oldProps[key];
        if (next !== prev && key !== "value") {
          hostPatchProp(el, key, prev, next, namespace, parentComponent);
        }
      }
      if ("value" in newProps) {
        hostPatchProp(el, "value", oldProps.value, newProps.value, namespace);
      }
    }
  };
  const processFragment = (n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
    const fragmentStartAnchor = n2.el = n1 ? n1.el : hostCreateText("");
    const fragmentEndAnchor = n2.anchor = n1 ? n1.anchor : hostCreateText("");
    let { patchFlag, dynamicChildren, slotScopeIds: fragmentSlotScopeIds } = n2;
    if (fragmentSlotScopeIds) {
      slotScopeIds = slotScopeIds ? slotScopeIds.concat(fragmentSlotScopeIds) : fragmentSlotScopeIds;
    }
    if (n1 == null) {
      hostInsert(fragmentStartAnchor, container, anchor);
      hostInsert(fragmentEndAnchor, container, anchor);
      mountChildren(
        // #10007
        // such fragment like `<></>` will be compiled into
        // a fragment which doesn't have a children.
        // In this case fallback to an empty array
        n2.children || [],
        container,
        fragmentEndAnchor,
        parentComponent,
        parentSuspense,
        namespace,
        slotScopeIds,
        optimized
      );
    } else {
      if (patchFlag > 0 && patchFlag & 64 && dynamicChildren && // #2715 the previous fragment could've been a BAILed one as a result
      // of renderSlot() with no valid children
      n1.dynamicChildren && n1.dynamicChildren.length === dynamicChildren.length) {
        patchBlockChildren(
          n1.dynamicChildren,
          dynamicChildren,
          container,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds
        );
        if (
          // #2080 if the stable fragment has a key, it's a <template v-for> that may
          //  get moved around. Make sure all root level vnodes inherit el.
          // #2134 or if it's a component root, it may also get moved around
          // as the component is being moved.
          n2.key != null || parentComponent && n2 === parentComponent.subTree
        ) {
          traverseStaticChildren(
            n1,
            n2,
            true
            /* shallow */
          );
        }
      } else {
        patchChildren(
          n1,
          n2,
          container,
          fragmentEndAnchor,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds,
          optimized
        );
      }
    }
  };
  const processComponent = (n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
    n2.slotScopeIds = slotScopeIds;
    if (n1 == null) {
      if (n2.shapeFlag & 512) {
        parentComponent.ctx.activate(
          n2,
          container,
          anchor,
          namespace,
          optimized
        );
      } else {
        mountComponent(
          n2,
          container,
          anchor,
          parentComponent,
          parentSuspense,
          namespace,
          optimized
        );
      }
    } else {
      updateComponent(n1, n2, optimized);
    }
  };
  const mountComponent = (initialVNode, container, anchor, parentComponent, parentSuspense, namespace, optimized) => {
    const instance = initialVNode.component = createComponentInstance(
      initialVNode,
      parentComponent,
      parentSuspense
    );
    if (isKeepAlive(initialVNode)) {
      instance.ctx.renderer = internals;
    }
    {
      setupComponent(instance, false, optimized);
    }
    if (instance.asyncDep) {
      parentSuspense && parentSuspense.registerDep(
        instance,
        setupRenderEffect,
        optimized,
        namespace
      );
      if (!initialVNode.el) {
        const placeholder = instance.subTree = createVNode(Comment);
        processCommentNode(null, placeholder, container, anchor);
        initialVNode.placeholder = placeholder.el;
      }
    } else {
      setupRenderEffect(
        instance,
        initialVNode,
        container,
        anchor,
        parentSuspense,
        namespace,
        optimized
      );
    }
  };
  const updateComponent = (n1, n2, optimized) => {
    const instance = n2.component = n1.component;
    if (shouldUpdateComponent(n1, n2, optimized)) {
      if (instance.asyncDep && !instance.asyncResolved) {
        n2.el = n1.el;
        n2.placeholder = n1.placeholder;
        updateComponentPreRender(instance, n2, optimized);
        return;
      } else {
        instance.next = n2;
        instance.update();
      }
    } else {
      n2.el = n1.el;
      n2.placeholder = n1.placeholder;
      instance.vnode = n2;
    }
  };
  const setupRenderEffect = (instance, initialVNode, container, anchor, parentSuspense, namespace, optimized) => {
    const componentUpdateFn = () => {
      if (!instance.isMounted) {
        let vnodeHook;
        const { el, props } = initialVNode;
        const { bm, m, parent, root, type } = instance;
        const isAsyncWrapperVNode = isAsyncWrapper(initialVNode);
        toggleRecurse(instance, false);
        if (bm) {
          invokeArrayFns(bm);
        }
        if (!isAsyncWrapperVNode && (vnodeHook = props && props.onVnodeBeforeMount)) {
          invokeVNodeHook(vnodeHook, parent, initialVNode);
        }
        toggleRecurse(instance, true);
        {
          if (root.ce && root.ce._hasShadowRoot()) {
            root.ce._injectChildStyle(
              type,
              instance.parent ? instance.parent.type : void 0
            );
          }
          const subTree = instance.subTree = renderComponentRoot(instance);
          patch(
            null,
            subTree,
            container,
            anchor,
            instance,
            parentSuspense,
            namespace
          );
          initialVNode.el = subTree.el;
        }
        if (m) {
          queuePostRenderEffect(m, parentSuspense);
        }
        if (!isAsyncWrapperVNode && (vnodeHook = props && props.onVnodeMounted)) {
          const scopedInitialVNode = initialVNode;
          queuePostRenderEffect(
            () => invokeVNodeHook(vnodeHook, parent, scopedInitialVNode),
            parentSuspense
          );
        }
        if (initialVNode.shapeFlag & 256 || parent && isAsyncWrapper(parent.vnode) && parent.vnode.shapeFlag & 256) {
          instance.a && queuePostRenderEffect(instance.a, parentSuspense);
        }
        instance.isMounted = true;
        initialVNode = container = anchor = null;
      } else {
        let { next, bu, u, parent, vnode } = instance;
        {
          const unresolvedAsyncRoot = locateUnresolvedAsyncRoot(instance);
          if (unresolvedAsyncRoot) {
            if (next) {
              next.el = vnode.el;
              updateComponentPreRender(instance, next, optimized);
            }
            unresolvedAsyncRoot.asyncDep.then(() => {
              const retry = () => {
                if (instance.job.flags & 8) return;
                if (parentSuspense && parentSuspense.pendingBranch) {
                  queuePostRenderEffect(retry, parentSuspense);
                } else {
                  update();
                }
              };
              retry.flags = 16 | 32;
              queuePostRenderEffect(retry, parentSuspense);
            });
            return;
          }
        }
        let originNext = next;
        let vnodeHook;
        toggleRecurse(instance, false);
        if (next) {
          next.el = vnode.el;
          updateComponentPreRender(instance, next, optimized);
        } else {
          next = vnode;
        }
        if (bu) {
          invokeArrayFns(bu);
        }
        if (vnodeHook = next.props && next.props.onVnodeBeforeUpdate) {
          invokeVNodeHook(vnodeHook, parent, next, vnode);
        }
        toggleRecurse(instance, true);
        const nextTree = renderComponentRoot(instance);
        const prevTree = instance.subTree;
        instance.subTree = nextTree;
        patch(
          prevTree,
          nextTree,
          // parent may have changed if it's in a teleport. a root that is a
          // pending async component only has its placeholder comment
          hostParentNode(
            prevTree.el || resolveAsyncComponentPlaceholder(prevTree)
          ),
          // anchor may have changed if it's in a fragment
          getNextHostNode(prevTree),
          instance,
          parentSuspense,
          namespace
        );
        next.el = nextTree.el;
        if (originNext === null) {
          updateHOCHostEl(instance, nextTree.el);
        }
        if (u) {
          queuePostRenderEffect(u, parentSuspense);
        }
        if (vnodeHook = next.props && next.props.onVnodeUpdated) {
          queuePostRenderEffect(
            () => invokeVNodeHook(vnodeHook, parent, next, vnode),
            parentSuspense
          );
        }
      }
    };
    instance.scope.on();
    const effect2 = instance.effect = new ReactiveEffect(componentUpdateFn);
    instance.scope.off();
    const update = instance.update = effect2.run.bind(effect2);
    const job = instance.job = effect2.runIfDirty.bind(effect2);
    job.i = instance;
    job.id = instance.uid;
    effect2.scheduler = () => queueJob(job);
    toggleRecurse(instance, true);
    update();
  };
  const updateComponentPreRender = (instance, nextVNode, optimized) => {
    nextVNode.component = instance;
    const prevProps = instance.vnode.props;
    instance.vnode = nextVNode;
    instance.next = null;
    updateProps(instance, nextVNode.props, prevProps, optimized);
    updateSlots(instance, nextVNode.children, optimized);
    pauseTracking();
    flushPreFlushCbs(instance);
    resetTracking();
  };
  const patchChildren = (n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized = false) => {
    const c1 = n1 && n1.children;
    const prevShapeFlag = n1 ? n1.shapeFlag : 0;
    const c2 = n2.children;
    const { patchFlag, shapeFlag } = n2;
    if (patchFlag > 0) {
      if (patchFlag & 128) {
        patchKeyedChildren(
          c1,
          c2,
          container,
          anchor,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds,
          optimized
        );
        return;
      } else if (patchFlag & 256) {
        patchUnkeyedChildren(
          c1,
          c2,
          container,
          anchor,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds,
          optimized
        );
        return;
      }
    }
    if (shapeFlag & 8) {
      if (prevShapeFlag & 16) {
        unmountChildren(c1, parentComponent, parentSuspense);
      }
      if (c2 !== c1) {
        hostSetElementText(container, c2);
      }
    } else {
      if (prevShapeFlag & 16) {
        if (shapeFlag & 16) {
          patchKeyedChildren(
            c1,
            c2,
            container,
            anchor,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized
          );
        } else {
          unmountChildren(c1, parentComponent, parentSuspense, true);
        }
      } else {
        if (prevShapeFlag & 8) {
          hostSetElementText(container, "");
        }
        if (shapeFlag & 16) {
          mountChildren(
            c2,
            container,
            anchor,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized
          );
        }
      }
    }
  };
  const patchUnkeyedChildren = (c1, c2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
    c1 = c1 || EMPTY_ARR;
    c2 = c2 || EMPTY_ARR;
    const oldLength = c1.length;
    const newLength = c2.length;
    const commonLength = Math.min(oldLength, newLength);
    let i;
    for (i = 0; i < commonLength; i++) {
      const nextChild = c2[i] = optimized ? cloneIfMounted(c2[i]) : normalizeVNode(c2[i]);
      patch(
        c1[i],
        nextChild,
        container,
        null,
        parentComponent,
        parentSuspense,
        namespace,
        slotScopeIds,
        optimized
      );
    }
    if (oldLength > newLength) {
      unmountChildren(
        c1,
        parentComponent,
        parentSuspense,
        true,
        false,
        commonLength
      );
    } else {
      mountChildren(
        c2,
        container,
        anchor,
        parentComponent,
        parentSuspense,
        namespace,
        slotScopeIds,
        optimized,
        commonLength
      );
    }
  };
  const patchKeyedChildren = (c1, c2, container, parentAnchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized) => {
    let i = 0;
    const l2 = c2.length;
    let e1 = c1.length - 1;
    let e2 = l2 - 1;
    while (i <= e1 && i <= e2) {
      const n1 = c1[i];
      const n2 = c2[i] = optimized ? cloneIfMounted(c2[i]) : normalizeVNode(c2[i]);
      if (isSameVNodeType(n1, n2)) {
        patch(
          n1,
          n2,
          container,
          null,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds,
          optimized
        );
      } else {
        break;
      }
      i++;
    }
    while (i <= e1 && i <= e2) {
      const n1 = c1[e1];
      const n2 = c2[e2] = optimized ? cloneIfMounted(c2[e2]) : normalizeVNode(c2[e2]);
      if (isSameVNodeType(n1, n2)) {
        patch(
          n1,
          n2,
          container,
          null,
          parentComponent,
          parentSuspense,
          namespace,
          slotScopeIds,
          optimized
        );
      } else {
        break;
      }
      e1--;
      e2--;
    }
    if (i > e1) {
      if (i <= e2) {
        const nextPos = e2 + 1;
        const anchor = nextPos < l2 ? c2[nextPos].el : parentAnchor;
        while (i <= e2) {
          patch(
            null,
            c2[i] = optimized ? cloneIfMounted(c2[i]) : normalizeVNode(c2[i]),
            container,
            anchor,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized
          );
          i++;
        }
      }
    } else if (i > e2) {
      while (i <= e1) {
        unmount(c1[i], parentComponent, parentSuspense, true);
        i++;
      }
    } else {
      const s1 = i;
      const s2 = i;
      const keyToNewIndexMap = /* @__PURE__ */ new Map();
      for (i = s2; i <= e2; i++) {
        const nextChild = c2[i] = optimized ? cloneIfMounted(c2[i]) : normalizeVNode(c2[i]);
        if (nextChild.key != null) {
          keyToNewIndexMap.set(nextChild.key, i);
        }
      }
      let j;
      let patched = 0;
      const toBePatched = e2 - s2 + 1;
      let moved = false;
      let maxNewIndexSoFar = 0;
      const newIndexToOldIndexMap = new Array(toBePatched);
      for (i = 0; i < toBePatched; i++) newIndexToOldIndexMap[i] = 0;
      for (i = s1; i <= e1; i++) {
        const prevChild = c1[i];
        if (patched >= toBePatched) {
          unmount(prevChild, parentComponent, parentSuspense, true);
          continue;
        }
        let newIndex;
        if (prevChild.key != null) {
          newIndex = keyToNewIndexMap.get(prevChild.key);
        } else {
          for (j = s2; j <= e2; j++) {
            if (newIndexToOldIndexMap[j - s2] === 0 && isSameVNodeType(prevChild, c2[j])) {
              newIndex = j;
              break;
            }
          }
        }
        if (newIndex === void 0) {
          unmount(prevChild, parentComponent, parentSuspense, true);
        } else {
          newIndexToOldIndexMap[newIndex - s2] = i + 1;
          if (newIndex >= maxNewIndexSoFar) {
            maxNewIndexSoFar = newIndex;
          } else {
            moved = true;
          }
          patch(
            prevChild,
            c2[newIndex],
            container,
            null,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized
          );
          patched++;
        }
      }
      const increasingNewIndexSequence = moved ? getSequence(newIndexToOldIndexMap) : EMPTY_ARR;
      j = increasingNewIndexSequence.length - 1;
      for (i = toBePatched - 1; i >= 0; i--) {
        const nextIndex = s2 + i;
        const nextChild = c2[nextIndex];
        const anchorVNode = c2[nextIndex + 1];
        const anchor = nextIndex + 1 < l2 ? (
          // #13559, #14173 fallback to el placeholder for unresolved async component
          anchorVNode.el || resolveAsyncComponentPlaceholder(anchorVNode)
        ) : parentAnchor;
        if (newIndexToOldIndexMap[i] === 0) {
          patch(
            null,
            nextChild,
            container,
            anchor,
            parentComponent,
            parentSuspense,
            namespace,
            slotScopeIds,
            optimized
          );
        } else if (moved) {
          if (j < 0 || i !== increasingNewIndexSequence[j]) {
            move(nextChild, container, anchor, 2);
          } else {
            j--;
          }
        }
      }
    }
  };
  const move = (vnode, container, anchor, moveType, parentSuspense = null) => {
    const { el, type, transition, children, shapeFlag } = vnode;
    if (shapeFlag & 6) {
      move(vnode.component.subTree, container, anchor, moveType);
      return;
    }
    if (shapeFlag & 128) {
      vnode.suspense.move(container, anchor, moveType);
      return;
    }
    if (shapeFlag & 64) {
      type.move(vnode, container, anchor, internals);
      return;
    }
    if (type === Fragment) {
      hostInsert(el, container, anchor);
      for (let i = 0; i < children.length; i++) {
        move(children[i], container, anchor, moveType);
      }
      hostInsert(vnode.anchor, container, anchor);
      return;
    }
    if (type === Static) {
      moveStaticNode(vnode, container, anchor);
      return;
    }
    const needTransition2 = moveType !== 2 && shapeFlag & 1 && transition;
    if (needTransition2) {
      if (moveType === 0) {
        if (transition.persisted && !el[leaveCbKey]) {
          hostInsert(el, container, anchor);
        } else {
          transition.beforeEnter(el);
          hostInsert(el, container, anchor);
          queuePostRenderEffect(() => transition.enter(el), parentSuspense);
        }
      } else {
        const { leave, delayLeave, afterLeave } = transition;
        const remove22 = () => {
          if (vnode.ctx.isUnmounted) {
            hostRemove(el);
          } else {
            hostInsert(el, container, anchor);
          }
        };
        const performLeave = () => {
          const wasLeaving = el._isLeaving || !!el[leaveCbKey];
          if (el._isLeaving) {
            el[leaveCbKey](
              true
              /* cancelled */
            );
          }
          if (transition.persisted && !wasLeaving) {
            remove22();
          } else {
            leave(el, () => {
              remove22();
              afterLeave && afterLeave();
            });
          }
        };
        if (delayLeave) {
          delayLeave(el, remove22, performLeave);
        } else {
          performLeave();
        }
      }
    } else {
      hostInsert(el, container, anchor);
    }
  };
  const unmount = (vnode, parentComponent, parentSuspense, doRemove = false, optimized = false) => {
    const {
      type,
      props,
      ref: ref3,
      children,
      dynamicChildren,
      shapeFlag,
      patchFlag,
      dirs,
      cacheIndex,
      memo
    } = vnode;
    if (patchFlag === -2 || dynamicChildren && dynamicChildren.hasOnce) {
      optimized = false;
    }
    if (ref3 != null) {
      pauseTracking();
      setRef(ref3, null, parentSuspense, vnode, true);
      resetTracking();
    }
    if (cacheIndex != null && (!vnode.ctx || vnode.ctx === parentComponent)) {
      parentComponent.renderCache[cacheIndex] = void 0;
    }
    if (shapeFlag & 256 && parentComponent.ctx.deactivate(vnode)) {
      return;
    }
    const shouldInvokeDirs = shapeFlag & 1 && dirs;
    const shouldInvokeVnodeHook = !isAsyncWrapper(vnode);
    let vnodeHook;
    if (shouldInvokeVnodeHook && (vnodeHook = props && props.onVnodeBeforeUnmount)) {
      invokeVNodeHook(vnodeHook, parentComponent, vnode);
    }
    if (shapeFlag & 6) {
      unmountComponent(vnode.component, parentSuspense, doRemove);
    } else {
      if (shapeFlag & 128) {
        vnode.suspense.unmount(parentSuspense, doRemove);
        return;
      }
      if (shouldInvokeDirs) {
        invokeDirectiveHook(vnode, null, parentComponent, "beforeUnmount");
      }
      if (shapeFlag & 64) {
        vnode.type.remove(
          vnode,
          parentComponent,
          parentSuspense,
          internals,
          doRemove
        );
      } else if (dynamicChildren && // #5154
      // when v-once is used inside a block, setBlockTracking(-1) marks the
      // parent block with hasOnce: true
      // so that it doesn't take the fast path during unmount - otherwise
      // components nested in v-once are never unmounted.
      !dynamicChildren.hasOnce && // #1153: fast path should not be taken for non-stable (v-for) fragments
      (type !== Fragment || patchFlag > 0 && patchFlag & 64)) {
        unmountChildren(
          dynamicChildren,
          parentComponent,
          parentSuspense,
          false,
          true
        );
      } else if (type === Fragment && patchFlag & (128 | 256) || !optimized && shapeFlag & 16) {
        unmountChildren(children, parentComponent, parentSuspense);
      }
      if (doRemove) {
        remove2(vnode);
      }
    }
    const shouldInvalidateMemo = memo != null && cacheIndex == null;
    if (shouldInvokeVnodeHook && (vnodeHook = props && props.onVnodeUnmounted) || shouldInvokeDirs || shouldInvalidateMemo) {
      queuePostRenderEffect(() => {
        vnodeHook && invokeVNodeHook(vnodeHook, parentComponent, vnode);
        shouldInvokeDirs && invokeDirectiveHook(vnode, null, parentComponent, "unmounted");
        if (shouldInvalidateMemo) {
          vnode.el = null;
        }
      }, parentSuspense);
    }
  };
  const remove2 = (vnode) => {
    const { type, el, anchor, transition } = vnode;
    const isFragment = type === Fragment;
    if (isFragment && !transition) {
      removeFragment(el, anchor);
      return;
    }
    if (type === Static) {
      removeStaticNode(vnode);
      if (transition && !transition.persisted && transition.afterLeave) {
        transition.afterLeave();
      }
      return;
    }
    const leavingNode = isFragment ? getTransitionRoot(vnode) : vnode;
    const performRemove = () => {
      if (isFragment) {
        if (hostParentNode(el)) {
          removeFragment(el, anchor);
        }
      } else {
        hostRemove(el);
      }
      if (transition && !transition.persisted && transition.afterLeave) {
        transition.afterLeave();
      }
    };
    if (leavingNode && leavingNode.shapeFlag & 1 && transition && !transition.persisted) {
      const { leave, delayLeave } = transition;
      const leavingEl = leavingNode.el;
      const performLeave = () => leave(leavingEl, performRemove);
      if (delayLeave) {
        delayLeave(leavingEl, performRemove, performLeave);
      } else {
        performLeave();
      }
    } else {
      performRemove();
    }
  };
  const removeFragment = (cur, end) => {
    let next;
    while (cur !== end) {
      next = hostNextSibling(cur);
      hostRemove(cur);
      cur = next;
    }
    hostRemove(end);
  };
  const unmountComponent = (instance, parentSuspense, doRemove) => {
    const { bum, scope, job, subTree, um, m, a } = instance;
    invalidateMount(m);
    invalidateMount(a);
    if (bum) {
      invokeArrayFns(bum);
    }
    scope.stop();
    if (job) {
      job.flags |= 8;
      unmount(subTree, instance, parentSuspense, doRemove);
    } else if (subTree) {
      subTree.transition = instance.vnode.transition;
      unmount(subTree, instance, parentSuspense, doRemove);
    }
    if (um) {
      queuePostRenderEffect(um, parentSuspense);
    }
    const markUnmounted = () => {
      instance.isUnmounted = true;
    };
    markUnmounted.flags = 16;
    queuePostRenderEffect(markUnmounted, parentSuspense);
  };
  const unmountChildren = (children, parentComponent, parentSuspense, doRemove = false, optimized = false, start = 0) => {
    for (let i = start; i < children.length; i++) {
      unmount(children[i], parentComponent, parentSuspense, doRemove, optimized);
    }
  };
  const getNextHostNode = (vnode) => {
    if (vnode.shapeFlag & 6) {
      return getNextHostNode(vnode.component.subTree);
    }
    if (vnode.shapeFlag & 128) {
      return vnode.suspense.next();
    }
    const el = hostNextSibling(vnode.anchor || vnode.el);
    const teleportEnd = el && el[TeleportEndKey];
    return teleportEnd ? hostNextSibling(teleportEnd) : el;
  };
  const render = (vnode, container, namespace) => {
    const minUid = vnode && container._vnode ? void 0 : vnode && vnode.component ? vnode.component.uid : getNextUid();
    flushOnAppMount(() => {
      if (vnode == null) {
        if (container._vnode) {
          unmount(container._vnode, null, null, true);
        }
      } else {
        patch(
          container._vnode || null,
          vnode,
          container,
          null,
          null,
          null,
          namespace
        );
      }
      container._vnode = vnode;
    }, minUid);
  };
  const internals = {
    p: patch,
    um: unmount,
    m: move,
    r: remove2,
    mt: mountComponent,
    mc: mountChildren,
    pc: patchChildren,
    pbc: patchBlockChildren,
    n: getNextHostNode,
    o: options
  };
  let hydrate;
  return {
    render,
    hydrate,
    createApp: createAppAPI(render)
  };
}
function resolveChildrenNamespace({ type, props }, currentNamespace) {
  return currentNamespace === "svg" && type === "foreignObject" || currentNamespace === "mathml" && type === "annotation-xml" && props && props.encoding && props.encoding.includes("html") ? void 0 : currentNamespace;
}
function toggleRecurse({ effect: effect2, job }, allowed) {
  if (allowed) {
    effect2.flags |= 32;
    job.flags |= 4;
  } else {
    effect2.flags &= -33;
    job.flags &= -5;
  }
}
function needTransition(parentSuspense, transition) {
  return (!parentSuspense || parentSuspense && !parentSuspense.pendingBranch) && transition && !transition.persisted;
}
function traverseStaticChildren(n1, n2, shallow = false) {
  const ch1 = n1.children;
  const ch2 = n2.children;
  if (isArray(ch1) && isArray(ch2)) {
    for (let i = 0; i < ch1.length; i++) {
      const c1 = ch1[i];
      let c2 = ch2[i];
      if (c2.shapeFlag & 1 && !c2.dynamicChildren) {
        if (c2.patchFlag <= 0 || c2.patchFlag === 32) {
          c2 = ch2[i] = cloneIfMounted(ch2[i]);
          c2.el = c1.el;
        }
        if (!shallow && c2.patchFlag !== -2)
          traverseStaticChildren(c1, c2);
      }
      if (c2.type === Text) {
        if (c2.patchFlag === -1) {
          c2 = ch2[i] = cloneIfMounted(c2);
        }
        c2.el = c1.el;
      }
      if (c2.type === Comment && !c2.el) {
        c2.el = c1.el;
      }
    }
  }
}
function getSequence(arr) {
  const p2 = arr.slice();
  const result = [0];
  let i, j, u, v, c;
  const len = arr.length;
  for (i = 0; i < len; i++) {
    const arrI = arr[i];
    if (arrI !== 0) {
      j = result[result.length - 1];
      if (arr[j] < arrI) {
        p2[i] = j;
        result.push(i);
        continue;
      }
      u = 0;
      v = result.length - 1;
      while (u < v) {
        c = u + v >> 1;
        if (arr[result[c]] < arrI) {
          u = c + 1;
        } else {
          v = c;
        }
      }
      if (arrI < arr[result[u]]) {
        if (u > 0) {
          p2[i] = result[u - 1];
        }
        result[u] = i;
      }
    }
  }
  u = result.length;
  v = result[u - 1];
  while (u-- > 0) {
    result[u] = v;
    v = p2[v];
  }
  return result;
}
function locateUnresolvedAsyncRoot(instance) {
  const subComponent = instance.subTree.component;
  if (subComponent) {
    if (subComponent.asyncDep && !subComponent.asyncResolved) {
      return subComponent;
    } else {
      return locateUnresolvedAsyncRoot(subComponent);
    }
  }
}
function invalidateMount(hooks) {
  if (hooks) {
    for (let i = 0; i < hooks.length; i++)
      hooks[i].flags |= 8;
  }
}
function resolveAsyncComponentPlaceholder(anchorVnode) {
  if (anchorVnode.placeholder) {
    return anchorVnode.placeholder;
  }
  const instance = anchorVnode.component;
  if (instance) {
    return resolveAsyncComponentPlaceholder(instance.subTree);
  }
  const suspense = anchorVnode.suspense;
  if (suspense && suspense.activeBranch) {
    return resolveAsyncComponentPlaceholder(suspense.activeBranch);
  }
  return null;
}
const isSuspense = (type) => type.__isSuspense;
let suspenseId = 0;
const deferredEnterKey = /* @__PURE__ */ Symbol("_deferredEnter");
const SuspenseImpl = {
  name: "Suspense",
  // In order to make Suspense tree-shakable, we need to avoid importing it
  // directly in the renderer. The renderer checks for the __isSuspense flag
  // on a vnode's type and calls the `process` method, passing in renderer
  // internals.
  __isSuspense: true,
  process(n1, n2, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized, rendererInternals) {
    if (n1 == null) {
      mountSuspense(
        n2,
        container,
        anchor,
        parentComponent,
        parentSuspense,
        namespace,
        slotScopeIds,
        optimized,
        rendererInternals
      );
    } else {
      const suspense = n1.suspense;
      if (parentSuspense && parentSuspense.deps > 0 && !parentSuspense.isHydrating) {
        const owner = suspense.parentComponent;
        const retained = !!owner && owner.suspense === parentSuspense && owner.suspenseId !== parentSuspense.pendingId;
        if (retained ? (
          // deps can outlive the pending branch: skip only while it exists
          parentSuspense.pendingBranch && !isSameVNodeType(
            n2.ssContent,
            suspense.pendingBranch || suspense.activeBranch
          )
        ) : !suspense.isInFallback) {
          n2.suspense = suspense;
          suspense.vnode = n2;
          n2.el = n1.el;
          return;
        }
      }
      patchSuspense(
        n1,
        n2,
        container,
        anchor,
        parentComponent,
        namespace,
        slotScopeIds,
        optimized,
        rendererInternals
      );
    }
  },
  hydrate: hydrateSuspense,
  normalize: normalizeSuspenseChildren
};
const Suspense = SuspenseImpl;
function triggerEvent(vnode, name) {
  const eventListener = vnode.props && vnode.props[name];
  if (isFunction(eventListener)) {
    eventListener();
  }
}
function enterDeferred(branch) {
  const enters = [];
  collectDeferredEnters(branch, enters, true);
  if (enters.length) {
    queuePostFlushCb(enters);
  }
}
function collectDeferredEnters(vnode, enters, isRoot) {
  const { el, transition, children, shapeFlag } = vnode;
  if (shapeFlag & 6) {
    collectDeferredEnters(vnode.component.subTree, enters, isRoot);
    return;
  }
  if (shapeFlag & (128 | 64)) {
    return;
  }
  if (shapeFlag & 1) {
    if (!isRoot && el && el[deferredEnterKey]) {
      el[deferredEnterKey] = void 0;
      if (transition && !transition.persisted) {
        transition.beforeEnter(el);
        enters.push(() => transition.enter(el));
      }
    }
    isRoot = false;
  }
  if (shapeFlag & 16) {
    for (let i = 0; i < children.length; i++) {
      collectDeferredEnters(children[i], enters, isRoot);
    }
  }
}
function mountSuspense(vnode, container, anchor, parentComponent, parentSuspense, namespace, slotScopeIds, optimized, rendererInternals) {
  const {
    p: patch,
    o: { createElement }
  } = rendererInternals;
  const hiddenContainer = createElement("div");
  const suspense = vnode.suspense = createSuspenseBoundary(
    vnode,
    parentSuspense,
    parentComponent,
    container,
    hiddenContainer,
    anchor,
    namespace,
    slotScopeIds,
    optimized,
    rendererInternals
  );
  patch(
    null,
    suspense.pendingBranch = vnode.ssContent,
    hiddenContainer,
    null,
    parentComponent,
    suspense,
    namespace,
    slotScopeIds
  );
  if (suspense.deps > 0) {
    triggerEvent(vnode, "onPending");
    triggerEvent(vnode, "onFallback");
    patch(
      null,
      vnode.ssFallback,
      container,
      anchor,
      parentComponent,
      null,
      // fallback tree will not have suspense context
      namespace,
      slotScopeIds
    );
    setActiveBranch(suspense, vnode.ssFallback);
  } else {
    suspense.resolve(false, true);
  }
}
function patchSuspense(n1, n2, container, anchor, parentComponent, namespace, slotScopeIds, optimized, { p: patch, um: unmount, o: { createElement } }) {
  const suspense = n2.suspense = n1.suspense;
  suspense.vnode = n2;
  n2.el = n1.el;
  const newBranch = n2.ssContent;
  const newFallback = n2.ssFallback;
  const { activeBranch, pendingBranch, isInFallback, isHydrating } = suspense;
  if (pendingBranch) {
    suspense.pendingBranch = newBranch;
    if (isSameVNodeType(pendingBranch, newBranch)) {
      suspense.deps++;
      patch(
        pendingBranch,
        newBranch,
        // a hydrating pending branch is adopted SSR DOM, already in place
        isHydrating ? container : suspense.hiddenContainer,
        null,
        parentComponent,
        suspense,
        namespace,
        slotScopeIds,
        optimized
      );
      suspense.deps--;
      if (suspense.deps <= 0) {
        suspense.resolve();
      } else if (isInFallback) {
        if (!isHydrating && !suspense.isFallbackMountPending) {
          patch(
            activeBranch,
            newFallback,
            container,
            anchor,
            parentComponent,
            null,
            // fallback tree will not have suspense context
            namespace,
            slotScopeIds,
            optimized
          );
          setActiveBranch(suspense, newFallback);
        }
      }
    } else {
      suspense.pendingId = suspenseId++;
      if (isHydrating) {
        suspense.isHydrating = false;
        suspense.activeBranch = pendingBranch;
      } else {
        unmount(pendingBranch, parentComponent, suspense);
      }
      suspense.deps = 0;
      discardEffects(suspense);
      suspense.hiddenContainer = createElement("div");
      if (isInFallback) {
        patch(
          null,
          newBranch,
          suspense.hiddenContainer,
          null,
          parentComponent,
          suspense,
          namespace,
          slotScopeIds,
          optimized
        );
        if (suspense.deps <= 0) {
          suspense.resolve();
        } else if (!suspense.isFallbackMountPending) {
          patch(
            activeBranch,
            newFallback,
            container,
            anchor,
            parentComponent,
            null,
            // fallback tree will not have suspense context
            namespace,
            slotScopeIds,
            optimized
          );
          setActiveBranch(suspense, newFallback);
        }
      } else if (activeBranch && isSameVNodeType(activeBranch, newBranch)) {
        patch(
          activeBranch,
          newBranch,
          container,
          anchor,
          parentComponent,
          suspense,
          namespace,
          slotScopeIds,
          optimized
        );
        suspense.resolve(true);
      } else {
        patch(
          null,
          newBranch,
          suspense.hiddenContainer,
          null,
          parentComponent,
          suspense,
          namespace,
          slotScopeIds,
          optimized
        );
        if (suspense.deps <= 0) {
          suspense.resolve();
        }
      }
    }
  } else {
    if (activeBranch && isSameVNodeType(activeBranch, newBranch)) {
      patch(
        activeBranch,
        newBranch,
        container,
        anchor,
        parentComponent,
        suspense,
        namespace,
        slotScopeIds,
        optimized
      );
      setActiveBranch(suspense, newBranch);
    } else {
      triggerEvent(n2, "onPending");
      suspense.pendingBranch = newBranch;
      suspense.pendingId = suspenseId++;
      patch(
        null,
        newBranch,
        suspense.hiddenContainer,
        null,
        parentComponent,
        suspense,
        namespace,
        slotScopeIds,
        optimized
      );
      if (suspense.deps <= 0) {
        suspense.resolve();
      } else {
        const { timeout } = suspense;
        if (timeout > 0) {
          suspense.timeoutTimer = setTimeout(() => {
            suspense.timeoutTimer = void 0;
            suspense.fallback(suspense.vnode.ssFallback);
          }, timeout);
        } else if (timeout === 0) {
          suspense.fallback(newFallback);
        }
      }
    }
  }
}
function createSuspenseBoundary(vnode, parentSuspense, parentComponent, container, hiddenContainer, anchor, namespace, slotScopeIds, optimized, rendererInternals, isHydrating = false) {
  const {
    p: patch,
    m: move,
    um: unmount,
    n: next,
    o: { parentNode, remove: remove2 }
  } = rendererInternals;
  let parentSuspenseId;
  const isSuspensible = isVNodeSuspensible(vnode);
  if (isSuspensible) {
    if (parentSuspense && parentSuspense.pendingBranch) {
      parentSuspenseId = parentSuspense.pendingId;
      parentSuspense.deps++;
    }
  }
  const timeout = vnode.props ? toNumber(vnode.props.timeout) : void 0;
  const initialAnchor = anchor;
  const suspense = {
    vnode,
    parent: parentSuspense,
    parentComponent,
    namespace,
    container,
    hiddenContainer,
    deps: 0,
    pendingId: suspenseId++,
    timeout: typeof timeout === "number" ? timeout : -1,
    timeoutTimer: void 0,
    activeBranch: null,
    isFallbackMountPending: false,
    pendingBranch: null,
    isInFallback: !isHydrating,
    isHydrating,
    isUnmounted: false,
    effects: [],
    resolve(resume = false, sync = false) {
      const {
        vnode: vnode2,
        activeBranch,
        pendingBranch,
        pendingId,
        effects,
        parentComponent: parentComponent2,
        container: container2,
        isInFallback
      } = suspense;
      let pendingAncestor = suspense.parent;
      while (pendingAncestor && !pendingAncestor.pendingBranch) {
        pendingAncestor = pendingAncestor.parent;
      }
      let delayEnter = false;
      if (suspense.isHydrating) {
        suspense.isHydrating = false;
      } else if (!resume) {
        delayEnter = activeBranch && pendingBranch.transition && pendingBranch.transition.mode === "out-in";
        let hasUpdatedAnchor = false;
        if (delayEnter) {
          activeBranch.transition.afterLeave = () => {
            if (pendingId === suspense.pendingId && !suspense.isUnmounted) {
              enterDeferred(pendingBranch);
              move(
                pendingBranch,
                container2,
                anchor === initialAnchor && !hasUpdatedAnchor ? next(activeBranch) : anchor,
                0
              );
              let hidden = false;
              if (pendingAncestor) {
                let top = container2;
                let parent;
                while (parent = parentNode(top)) top = parent;
                hidden = top === pendingAncestor.hiddenContainer;
              }
              if (!hidden) {
                queuePostFlushCb(effects);
              }
              if (isInFallback && vnode2.ssFallback) {
                vnode2.ssFallback.el = null;
              }
            }
          };
        }
        if (activeBranch && !suspense.isFallbackMountPending) {
          if (parentNode(
            activeBranch.el || resolveAsyncComponentPlaceholder(activeBranch)
          ) === container2) {
            anchor = next(activeBranch);
            hasUpdatedAnchor = true;
          }
          unmount(activeBranch, parentComponent2, suspense, true);
          if (!delayEnter && isInFallback && vnode2.ssFallback) {
            queuePostRenderEffect(() => vnode2.ssFallback.el = null, suspense);
          }
        }
        if (!delayEnter) {
          enterDeferred(pendingBranch);
          move(pendingBranch, container2, anchor, 0);
        }
      }
      clearTimeout(suspense.timeoutTimer);
      suspense.timeoutTimer = void 0;
      suspense.isFallbackMountPending = false;
      setActiveBranch(suspense, pendingBranch);
      suspense.pendingBranch = null;
      suspense.isInFallback = false;
      let kept = 0;
      for (let i = 0; i < effects.length; i++) {
        const effect2 = effects[i];
        if (effect2.flags & 32) {
          queuePostFlushCb(effect2);
        } else {
          effects[kept++] = effect2;
        }
      }
      effects.length = kept;
      if (pendingAncestor) {
        for (let i = 0; i < effects.length; i++) {
          pendingAncestor.effects.push(effects[i]);
        }
      } else if (!delayEnter) {
        queuePostFlushCb(effects);
      }
      suspense.effects = [];
      if (isSuspensible) {
        if (parentSuspense && parentSuspense.pendingBranch && parentSuspenseId === parentSuspense.pendingId) {
          parentSuspenseId = void 0;
          parentSuspense.deps--;
          if (parentSuspense.deps === 0 && !sync) {
            parentSuspense.resolve();
          }
        }
      }
      triggerEvent(vnode2, "onResolve");
    },
    fallback(fallbackVNode) {
      if (suspense.isUnmounted || !suspense.pendingBranch) {
        return;
      }
      const { vnode: vnode2, activeBranch, parentComponent: parentComponent2, container: container2, namespace: namespace2 } = suspense;
      triggerEvent(vnode2, "onFallback");
      const anchor2 = next(activeBranch);
      const mountFallback = () => {
        suspense.isFallbackMountPending = false;
        if (suspense.isUnmounted || !suspense.isInFallback) {
          return;
        }
        const latestFallback = suspense.vnode.ssFallback;
        patch(
          null,
          latestFallback,
          container2,
          anchor2,
          parentComponent2,
          null,
          // fallback tree will not have suspense context
          namespace2,
          slotScopeIds,
          optimized
        );
        setActiveBranch(suspense, latestFallback);
      };
      const delayEnter = fallbackVNode.transition && fallbackVNode.transition.mode === "out-in";
      if (delayEnter) {
        suspense.isFallbackMountPending = true;
        activeBranch.transition.afterLeave = mountFallback;
      }
      suspense.isInFallback = true;
      unmount(
        activeBranch,
        parentComponent2,
        null,
        // no suspense so unmount hooks fire now
        true
        // shouldRemove
      );
      if (!delayEnter) {
        mountFallback();
      }
    },
    move(container2, anchor2, type) {
      suspense.activeBranch && move(suspense.activeBranch, container2, anchor2, type);
      suspense.container = container2;
    },
    next() {
      return suspense.activeBranch && next(suspense.activeBranch);
    },
    // `namespace` intentionally shadows the boundary's own: the dep must be
    // mounted with the namespace of the position it was rendered at, which can
    // differ from the boundary's (e.g. a component nested inside an <svg>).
    registerDep(instance, setupRenderEffect, optimized2, namespace2) {
      const isInPendingSuspense = !!suspense.pendingBranch;
      if (isInPendingSuspense) {
        suspense.deps++;
      }
      const hydratedEl = instance.vnode.el;
      const render = (asyncSetupResult) => {
        instance.asyncResolved = true;
        const { vnode: vnode2 } = instance;
        handleSetupResult(instance, asyncSetupResult);
        if (hydratedEl) {
          vnode2.el = hydratedEl;
        }
        const placeholder = !hydratedEl && instance.subTree.el;
        setupRenderEffect(
          instance,
          vnode2,
          // component may have been moved before resolve.
          // if this is not a hydration, instance.subTree will be the comment
          // placeholder.
          parentNode(hydratedEl || instance.subTree.el),
          // anchor will not be used if this is hydration, so only need to
          // consider the comment placeholder case.
          hydratedEl ? null : next(instance.subTree),
          suspense,
          namespace2,
          optimized2
        );
        if (placeholder) {
          vnode2.placeholder = null;
          remove2(placeholder);
        }
        updateHOCHostEl(instance, vnode2.el);
      };
      instance.asyncDep.catch((err) => {
        if (instance.scope.active) {
          handleError(err, instance, 0, false, true);
        }
        return () => null;
      }).then((asyncSetupResult) => {
        if (instance.isUnmounted || suspense.isUnmounted) {
          return;
        }
        const isPendingDep = isInPendingSuspense && suspense.pendingId === instance.suspenseId;
        unsetCurrentInstance();
        if (!instance.scope.active) {
          if (isPendingDep && --suspense.deps === 0) {
            suspense.resolve();
          }
          return;
        }
        if (!isPendingDep && suspense.pendingBranch) {
          const job = () => {
            if (instance.isUnmounted || suspense.isUnmounted || !instance.scope.active) {
              return;
            }
            if (suspense.pendingBranch) {
              queueEffectWithSuspense(job, suspense);
            } else {
              render(asyncSetupResult);
            }
          };
          job.flags = 16 | 32;
          queueEffectWithSuspense(job, suspense);
          return;
        }
        render(asyncSetupResult);
        if (isPendingDep && --suspense.deps === 0) {
          suspense.resolve();
        }
      });
    },
    unmount(parentSuspense2, doRemove) {
      suspense.isUnmounted = true;
      clearTimeout(suspense.timeoutTimer);
      suspense.timeoutTimer = void 0;
      if (parentSuspenseId !== void 0) {
        const parent = suspense.parent;
        const pendingId = parentSuspenseId;
        parentSuspenseId = void 0;
        queuePostFlushCb(() => {
          if (parent.pendingId === pendingId && !parent.isUnmounted && --parent.deps === 0) {
            parent.resolve();
          }
        });
      }
      if (suspense.activeBranch) {
        unmount(
          suspense.activeBranch,
          parentComponent,
          parentSuspense2,
          doRemove
        );
      }
      if (suspense.pendingBranch) {
        unmount(suspense.pendingBranch, parentComponent, suspense, doRemove);
        discardEffects(suspense);
      }
    }
  };
  return suspense;
}
function hydrateSuspense(node, vnode, parentComponent, parentSuspense, namespace, slotScopeIds, optimized, rendererInternals, hydrateNode) {
  const suspense = vnode.suspense = createSuspenseBoundary(
    vnode,
    parentSuspense,
    parentComponent,
    node.parentNode,
    // eslint-disable-next-line no-restricted-globals
    document.createElement("div"),
    null,
    namespace,
    slotScopeIds,
    optimized,
    rendererInternals,
    true
  );
  const result = hydrateNode(
    node,
    suspense.pendingBranch = vnode.ssContent,
    parentComponent,
    suspense,
    slotScopeIds,
    optimized
  );
  if (suspense.deps === 0) {
    suspense.resolve(false, true);
  }
  return result;
}
function normalizeSuspenseChildren(vnode) {
  const { shapeFlag, children } = vnode;
  const isSlotChildren = shapeFlag & 32;
  vnode.ssContent = normalizeSuspenseSlot(
    isSlotChildren ? children.default : children
  );
  vnode.ssFallback = isSlotChildren ? normalizeSuspenseSlot(children.fallback) : createVNode(Comment);
}
function normalizeSuspenseSlot(s) {
  let block;
  if (isFunction(s)) {
    const trackBlock = isBlockTreeEnabled && s._c;
    if (trackBlock) {
      s._d = false;
      openBlock();
    }
    s = s();
    if (trackBlock) {
      s._d = true;
      block = currentBlock;
      closeBlock();
    }
  }
  if (isArray(s)) {
    const singleChild = filterSingleRoot(s);
    s = singleChild;
  }
  s = normalizeVNode(s);
  if (block && !s.dynamicChildren) {
    s.dynamicChildren = block.filter((c) => c !== s);
  }
  return s;
}
function discardEffects(suspense) {
  const { effects } = suspense;
  for (let i = 0; i < effects.length; i++) {
    const effect2 = effects[i];
    if (effect2.flags & 16) {
      queuePostFlushCb(effect2);
    }
  }
  effects.length = 0;
}
function queueEffectWithSuspense(fn, suspense) {
  if (suspense && suspense.pendingBranch) {
    if (isArray(fn)) {
      suspense.effects.push(...fn);
    } else {
      suspense.effects.push(fn);
    }
  } else {
    queuePostFlushCb(fn);
  }
}
function setActiveBranch(suspense, branch) {
  suspense.activeBranch = branch;
  const { vnode, parentComponent } = suspense;
  let el = branch.el;
  while (!el && branch.component) {
    branch = branch.component.subTree;
    el = branch.el;
  }
  vnode.el = el;
  if (parentComponent && parentComponent.subTree === vnode) {
    parentComponent.vnode.el = el;
    updateHOCHostEl(parentComponent, el);
  }
}
function isVNodeSuspensible(vnode) {
  const suspensible = vnode.props && vnode.props.suspensible;
  return suspensible != null && suspensible !== false;
}
const Fragment = /* @__PURE__ */ Symbol.for("v-fgt");
const Text = /* @__PURE__ */ Symbol.for("v-txt");
const Comment = /* @__PURE__ */ Symbol.for("v-cmt");
const Static = /* @__PURE__ */ Symbol.for("v-stc");
const blockStack = [];
let currentBlock = null;
function openBlock(disableTracking = false) {
  blockStack.push(currentBlock = disableTracking ? null : []);
}
function closeBlock() {
  blockStack.pop();
  currentBlock = blockStack[blockStack.length - 1] || null;
}
let isBlockTreeEnabled = 1;
function setBlockTracking(value, inVOnce = false) {
  isBlockTreeEnabled += value;
  if (value < 0 && currentBlock && inVOnce) {
    currentBlock.hasOnce = true;
  }
}
function setupBlock(vnode) {
  vnode.dynamicChildren = isBlockTreeEnabled > 0 ? currentBlock || EMPTY_ARR : null;
  closeBlock();
  if (isBlockTreeEnabled > 0 && currentBlock) {
    currentBlock.push(vnode);
  }
  return vnode;
}
function createElementBlock(type, props, children, patchFlag, dynamicProps, shapeFlag) {
  return setupBlock(
    createBaseVNode(
      type,
      props,
      children,
      patchFlag,
      dynamicProps,
      shapeFlag,
      true
    )
  );
}
function createBlock(type, props, children, patchFlag, dynamicProps) {
  return setupBlock(
    createVNode(
      type,
      props,
      children,
      patchFlag,
      dynamicProps,
      true
    )
  );
}
function isVNode(value) {
  return value ? value.__v_isVNode === true : false;
}
function isSameVNodeType(n1, n2) {
  return n1.type === n2.type && n1.key === n2.key;
}
const normalizeKey = ({ key }) => key != null ? key : null;
const normalizeRef = ({
  ref: ref3,
  ref_key,
  ref_for
}) => {
  if (typeof ref3 === "number") {
    ref3 = "" + ref3;
  }
  return ref3 != null ? isString(ref3) || /* @__PURE__ */ isRef(ref3) || isFunction(ref3) ? { i: currentRenderingInstance, r: ref3, k: ref_key, f: !!ref_for } : ref3 : null;
};
function createBaseVNode(type, props = null, children = null, patchFlag = 0, dynamicProps = null, shapeFlag = type === Fragment ? 0 : 1, isBlockNode = false, needFullChildrenNormalization = false) {
  const vnode = {
    __v_isVNode: true,
    __v_skip: true,
    type,
    props,
    key: props && normalizeKey(props),
    ref: props && normalizeRef(props),
    scopeId: currentScopeId,
    slotScopeIds: null,
    children,
    component: null,
    suspense: null,
    ssContent: null,
    ssFallback: null,
    dirs: null,
    transition: null,
    el: null,
    anchor: null,
    target: null,
    targetStart: null,
    targetAnchor: null,
    staticCount: 0,
    shapeFlag,
    patchFlag,
    dynamicProps,
    dynamicChildren: null,
    appContext: null,
    ctx: currentRenderingInstance
  };
  if (needFullChildrenNormalization) {
    normalizeChildren(vnode, children);
    if (shapeFlag & 128) {
      type.normalize(vnode);
    }
  } else if (children) {
    vnode.shapeFlag |= isString(children) ? 8 : 16;
  }
  if (isBlockTreeEnabled > 0 && // avoid a block node from tracking itself
  !isBlockNode && // has current parent block
  currentBlock && // presence of a patch flag indicates this node needs patching on updates.
  // component nodes also should always be patched, because even if the
  // component doesn't need to update, it needs to persist the instance on to
  // the next vnode so that it can be properly unmounted later.
  (vnode.patchFlag > 0 || shapeFlag & 6) && // the EVENTS flag is only for hydration and if it is the only flag, the
  // vnode should not be considered dynamic due to handler caching.
  vnode.patchFlag !== 32) {
    currentBlock.push(vnode);
  }
  return vnode;
}
const createVNode = _createVNode;
function _createVNode(type, props = null, children = null, patchFlag = 0, dynamicProps = null, isBlockNode = false) {
  if (!type || type === NULL_DYNAMIC_COMPONENT) {
    type = Comment;
  }
  if (isVNode(type)) {
    const cloned = cloneVNode(
      type,
      props,
      true
      /* mergeRef: true */
    );
    if (children) {
      normalizeChildren(cloned, children);
    }
    if (isBlockTreeEnabled > 0 && !isBlockNode && currentBlock) {
      if (cloned.shapeFlag & 6) {
        currentBlock[currentBlock.indexOf(type)] = cloned;
      } else {
        currentBlock.push(cloned);
      }
    }
    cloned.patchFlag = -2;
    return cloned;
  }
  if (isClassComponent(type)) {
    type = type.__vccOpts;
  }
  if (props) {
    props = guardReactiveProps(props);
    let { class: klass, style } = props;
    if (klass && !isString(klass)) {
      props.class = normalizeClass(klass);
    }
    if (isObject(style)) {
      if (/* @__PURE__ */ isProxy(style) && !isArray(style)) {
        style = extend({}, style);
      }
      props.style = normalizeStyle(style);
    }
  }
  const shapeFlag = isString(type) ? 1 : isSuspense(type) ? 128 : isTeleport(type) ? 64 : isObject(type) ? 4 : isFunction(type) ? 2 : 0;
  return createBaseVNode(
    type,
    props,
    children,
    patchFlag,
    dynamicProps,
    shapeFlag,
    isBlockNode,
    true
  );
}
function guardReactiveProps(props) {
  if (!props) return null;
  if (/* @__PURE__ */ isProxy(props)) return extend({}, props);
  return isInternalObject(props) ? extend({}, props[rawAttrsKey] || props) : props;
}
function cloneVNode(vnode, extraProps, mergeRef = false, cloneTransition = false) {
  const { props, ref: ref3, patchFlag, children, transition } = vnode;
  const mergedProps = extraProps ? mergeProps(props || {}, extraProps) : props;
  const cloned = {
    __v_isVNode: true,
    __v_skip: true,
    type: vnode.type,
    props: mergedProps,
    key: mergedProps && normalizeKey(mergedProps),
    ref: extraProps && extraProps.ref ? (
      // #2078 in the case of <component :is="vnode" ref="extra"/>
      // if the vnode itself already has a ref, cloneVNode will need to merge
      // the refs so the single vnode can be set on multiple refs
      mergeRef && ref3 ? isArray(ref3) ? ref3.concat(normalizeRef(extraProps)) : [ref3, normalizeRef(extraProps)] : normalizeRef(extraProps)
    ) : ref3,
    scopeId: vnode.scopeId,
    slotScopeIds: vnode.slotScopeIds,
    children,
    target: vnode.target,
    targetStart: vnode.targetStart,
    targetAnchor: vnode.targetAnchor,
    staticCount: vnode.staticCount,
    shapeFlag: vnode.shapeFlag,
    // if the vnode is cloned with extra props, we can no longer assume its
    // existing patch flag to be reliable and need to add the FULL_PROPS flag.
    // note: preserve flag for fragments since they use the flag for children
    // fast paths only.
    patchFlag: extraProps && vnode.type !== Fragment ? patchFlag === -1 ? 16 : patchFlag | 16 : patchFlag,
    dynamicProps: vnode.dynamicProps,
    dynamicChildren: vnode.dynamicChildren,
    appContext: vnode.appContext,
    dirs: vnode.dirs,
    transition,
    // These should technically only be non-null on mounted VNodes. However,
    // they *should* be copied for kept-alive vnodes. So we just always copy
    // them since them being non-null during a mount doesn't affect the logic as
    // they will simply be overwritten.
    component: vnode.component,
    suspense: vnode.suspense,
    ssContent: vnode.ssContent && cloneVNode(vnode.ssContent),
    ssFallback: vnode.ssFallback && cloneVNode(vnode.ssFallback),
    placeholder: vnode.placeholder,
    el: vnode.el,
    anchor: vnode.anchor,
    ctx: vnode.ctx,
    ce: vnode.ce,
    cacheIndex: vnode.cacheIndex
  };
  if (transition && cloneTransition) {
    setTransitionHooks(
      cloned,
      transition.clone(cloned)
    );
  }
  return cloned;
}
function createTextVNode(text = " ", flag = 0) {
  return createVNode(Text, null, text, flag);
}
function createStaticVNode(content, numberOfNodes) {
  const vnode = createVNode(Static, null, content);
  vnode.staticCount = numberOfNodes;
  return vnode;
}
function createCommentVNode(text = "", asBlock = false) {
  return asBlock ? (openBlock(), createBlock(Comment, null, text)) : createVNode(Comment, null, text);
}
function normalizeVNode(child) {
  if (child == null || typeof child === "boolean") {
    return createVNode(Comment);
  } else if (isArray(child)) {
    return createVNode(
      Fragment,
      null,
      // #3666, avoid reference pollution when reusing vnode
      child.slice()
    );
  } else if (isVNode(child)) {
    return cloneIfMounted(child);
  } else {
    return createVNode(Text, null, String(child));
  }
}
function cloneIfMounted(child) {
  return child.el === null && child.patchFlag !== -1 || child.memo ? child : cloneVNode(child);
}
function normalizeChildren(vnode, children) {
  let type = 0;
  const { shapeFlag } = vnode;
  if (children == null) {
    children = null;
  } else if (isArray(children)) {
    type = 16;
  } else if (typeof children === "object") {
    if (shapeFlag & (1 | 64)) {
      const slot = children.default;
      if (slot) {
        slot._c && (slot._d = false);
        normalizeChildren(vnode, slot());
        slot._c && (slot._d = true);
      }
      return;
    } else {
      type = 32;
      const slotFlag = children._;
      if (!slotFlag && !isInternalObject(children)) {
        children._ctx = currentRenderingInstance;
      } else if (slotFlag === 3 && currentRenderingInstance) {
        if (currentRenderingInstance.slots._ === 1) {
          children._ = 1;
        } else {
          children._ = 2;
          vnode.patchFlag |= 1024;
        }
      }
    }
  } else if (isFunction(children)) {
    if (shapeFlag & (1 | 64)) {
      normalizeChildren(vnode, { default: children });
      return;
    }
    children = { default: children, _ctx: currentRenderingInstance };
    type = 32;
  } else {
    children = String(children);
    if (shapeFlag & 64) {
      type = 16;
      children = [createTextVNode(children)];
    } else {
      type = 8;
    }
  }
  vnode.children = children;
  vnode.shapeFlag |= type;
}
function mergeProps(...args) {
  const ret = {};
  for (let i = 0; i < args.length; i++) {
    const toMerge = args[i];
    for (const key in toMerge) {
      if (key === "class") {
        if (ret.class !== toMerge.class) {
          ret.class = normalizeClass([ret.class, toMerge.class]);
        }
      } else if (key === "style") {
        ret.style = normalizeStyle([ret.style, toMerge.style]);
      } else if (isOn(key)) {
        const existing = ret[key];
        const incoming = toMerge[key];
        if (incoming && existing !== incoming && !(isArray(existing) && existing.includes(incoming))) {
          ret[key] = existing ? [].concat(existing, incoming) : incoming;
        } else if (incoming == null && existing == null && // mergeProps({ 'onUpdate:modelValue': undefined }) should not retain
        // the model listener.
        !isModelListener(key)) {
          ret[key] = incoming;
        }
      } else if (key !== "") {
        ret[key] = toMerge[key];
      }
    }
  }
  return ret;
}
function invokeVNodeHook(hook, instance, vnode, prevVNode = null) {
  callWithAsyncErrorHandling(hook, instance, 7, [
    vnode,
    prevVNode
  ]);
}
const emptyAppContext = /* @__PURE__ */ createAppContext();
let uid = 0;
function getNextUid() {
  return uid;
}
function createComponentInstance(vnode, parent, suspense) {
  const type = vnode.type;
  const appContext = (parent ? parent.appContext : vnode.appContext) || emptyAppContext;
  const instance = {
    uid: uid++,
    vnode,
    type,
    parent,
    appContext,
    root: null,
    // to be immediately set
    next: null,
    subTree: null,
    // will be set synchronously right after creation
    effect: null,
    update: null,
    // will be set synchronously right after creation
    job: null,
    scope: new EffectScope(
      true
      /* detached */
    ),
    render: null,
    proxy: null,
    exposed: null,
    exposeProxy: null,
    withProxy: null,
    provides: parent ? parent.provides : Object.create(appContext.provides),
    ids: parent ? parent.ids : ["", 0, 0],
    accessCache: null,
    renderCache: [],
    // local resolved assets
    components: null,
    directives: null,
    // resolved props and emits options
    propsOptions: normalizePropsOptions(type, appContext),
    emitsOptions: normalizeEmitsOptions(type, appContext),
    // emit
    emit: null,
    // to be set immediately
    emitted: null,
    // props default value
    propsDefaults: EMPTY_OBJ,
    // inheritAttrs
    inheritAttrs: type.inheritAttrs,
    // state
    ctx: EMPTY_OBJ,
    data: EMPTY_OBJ,
    props: EMPTY_OBJ,
    attrs: EMPTY_OBJ,
    slots: EMPTY_OBJ,
    refs: EMPTY_OBJ,
    setupState: EMPTY_OBJ,
    setupContext: null,
    // suspense related
    suspense,
    suspenseId: suspense ? suspense.pendingId : 0,
    asyncDep: null,
    asyncResolved: false,
    // lifecycle hooks
    // not using enums here because it results in computed properties
    isMounted: false,
    isUnmounted: false,
    isDeactivated: false,
    bc: null,
    c: null,
    bm: null,
    m: null,
    bu: null,
    u: null,
    um: null,
    bum: null,
    da: null,
    a: null,
    rtg: null,
    rtc: null,
    ec: null,
    sp: null
  };
  {
    instance.ctx = { _: instance };
  }
  instance.root = parent ? parent.root : instance;
  instance.emit = emit.bind(null, instance);
  if (vnode.ce) {
    vnode.ce(instance);
  }
  return instance;
}
let currentInstance = null;
const getCurrentInstance = () => currentInstance || currentRenderingInstance;
let internalSetCurrentInstance;
let setInSSRSetupState;
{
  const g = getGlobalThis();
  const registerGlobalSetter = (key, setter) => {
    let setters;
    if (!(setters = g[key])) setters = g[key] = [];
    setters.push(setter);
    return (v) => {
      if (setters.length > 1) setters.forEach((set) => set(v));
      else setters[0](v);
    };
  };
  internalSetCurrentInstance = registerGlobalSetter(
    `__VUE_INSTANCE_SETTERS__`,
    (v) => currentInstance = v
  );
  setInSSRSetupState = registerGlobalSetter(
    `__VUE_SSR_SETTERS__`,
    (v) => isInSSRComponentSetup = v
  );
}
const setCurrentInstance = (instance) => {
  const prev = currentInstance;
  internalSetCurrentInstance(instance);
  instance.scope.on();
  return () => {
    instance.scope.off();
    internalSetCurrentInstance(prev);
  };
};
const unsetCurrentInstance = () => {
  currentInstance && currentInstance.scope.off();
  internalSetCurrentInstance(null);
};
function isStatefulComponent(instance) {
  return instance.vnode.shapeFlag & 4;
}
let isInSSRComponentSetup = false;
function setupComponent(instance, isSSR = false, optimized = false) {
  isSSR && setInSSRSetupState(isSSR);
  const { props, children } = instance.vnode;
  const isStateful = isStatefulComponent(instance);
  initProps(instance, props, isStateful, isSSR);
  initSlots(instance, children, optimized || isSSR);
  const setupResult = isStateful ? setupStatefulComponent(instance, isSSR) : void 0;
  isSSR && setInSSRSetupState(false);
  return setupResult;
}
function setupStatefulComponent(instance, isSSR) {
  const Component = instance.type;
  instance.accessCache = /* @__PURE__ */ Object.create(null);
  instance.proxy = new Proxy(instance.ctx, PublicInstanceProxyHandlers);
  const { setup } = Component;
  if (setup) {
    pauseTracking();
    const setupContext = instance.setupContext = setup.length > 1 ? createSetupContext(instance) : null;
    const reset = setCurrentInstance(instance);
    const setupResult = callWithErrorHandling(
      setup,
      instance,
      0,
      [
        instance.props,
        setupContext
      ]
    );
    const isAsyncSetup = isPromise(setupResult);
    resetTracking();
    reset();
    if ((isAsyncSetup || instance.sp) && !isAsyncWrapper(instance)) {
      markAsyncBoundary(instance);
    }
    if (isAsyncSetup) {
      setupResult.then(unsetCurrentInstance, unsetCurrentInstance);
      if (isSSR) {
        return setupResult.then((resolvedResult) => {
          setInSSRSetupState(true);
          try {
            handleSetupResult(instance, resolvedResult, isSSR);
          } finally {
            setInSSRSetupState(false);
          }
        }).catch((e) => {
          handleError(e, instance, 0, void 0, true);
          instance.ssrRender = (_, push) => push("<!---->");
        });
      } else {
        instance.asyncDep = setupResult;
      }
    } else {
      handleSetupResult(instance, setupResult);
    }
  } else {
    finishComponentSetup(instance);
  }
}
function handleSetupResult(instance, setupResult, isSSR) {
  if (isFunction(setupResult)) {
    if (instance.type.__ssrInlineRender) {
      instance.ssrRender = setupResult;
    } else {
      instance.render = setupResult;
    }
  } else if (isObject(setupResult)) {
    instance.setupState = proxyRefs(setupResult);
  } else ;
  finishComponentSetup(instance);
}
function finishComponentSetup(instance, isSSR, skipOptions) {
  const Component = instance.type;
  if (!instance.render) {
    instance.render = Component.render || NOOP;
  }
  {
    const reset = setCurrentInstance(instance);
    pauseTracking();
    try {
      applyOptions(instance);
    } finally {
      resetTracking();
      reset();
    }
  }
}
const rawAttrsKey = /* @__PURE__ */ Symbol();
const attrsProxyHandlers = {
  get(target, key) {
    track(target, "get", "");
    return key === rawAttrsKey ? target : target[key];
  }
};
function createSetupContext(instance) {
  const expose = (exposed) => {
    instance.exposed = exposed || {};
  };
  {
    return {
      attrs: new Proxy(instance.attrs, attrsProxyHandlers),
      slots: instance.slots,
      emit: instance.emit,
      expose
    };
  }
}
function getComponentPublicInstance(instance) {
  if (instance.exposed) {
    return instance.exposeProxy || (instance.exposeProxy = new Proxy(proxyRefs(markRaw(instance.exposed)), {
      get(target, key) {
        if (key in target) {
          return target[key];
        } else if (key in publicPropertiesMap) {
          return publicPropertiesMap[key](instance);
        }
      },
      has(target, key) {
        return key in target || key in publicPropertiesMap;
      }
    }));
  } else {
    return instance.proxy;
  }
}
const classifyRE = /(?:^|[-_])\w/g;
const classify = (str) => str.replace(classifyRE, (c) => c.toUpperCase()).replace(/[-_]/g, "");
function getComponentName(Component, includeInferred = true) {
  return isFunction(Component) ? Component.displayName || Component.name : Component.name || includeInferred && Component.__name;
}
function formatComponentName(instance, Component, isRoot = false) {
  let name = getComponentName(Component);
  if (!name && Component.__file) {
    const match = Component.__file.match(/([^/\\]+)\.\w+$/);
    if (match) {
      name = match[1];
    }
  }
  if (!name && instance) {
    const inferFromRegistry = (registry) => {
      for (const key in registry) {
        if (registry[key] === Component) {
          return key;
        }
      }
    };
    name = inferFromRegistry(instance.components) || instance.parent && inferFromRegistry(
      instance.parent.type.components
    ) || inferFromRegistry(instance.appContext.components);
  }
  return name ? classify(name) : isRoot ? `App` : `Anonymous`;
}
function isClassComponent(value) {
  return isFunction(value) && "__vccOpts" in value;
}
const computed = (getterOrOptions, debugOptions) => {
  const c = /* @__PURE__ */ computed$1(getterOrOptions, debugOptions, isInSSRComponentSetup);
  return c;
};
function h(type, propsOrChildren, children) {
  try {
    setBlockTracking(-1);
    const l = arguments.length;
    if (l === 2) {
      if (isObject(propsOrChildren) && !isArray(propsOrChildren)) {
        if (isVNode(propsOrChildren)) {
          return createVNode(type, null, [propsOrChildren]);
        }
        return createVNode(type, propsOrChildren);
      } else {
        return createVNode(type, null, propsOrChildren);
      }
    } else {
      if (l > 3) {
        children = Array.prototype.slice.call(arguments, 2);
      } else if (l === 3 && isVNode(children)) {
        children = [children];
      }
      return createVNode(type, propsOrChildren, children);
    }
  } finally {
    setBlockTracking(1);
  }
}
const version = "3.5.46";
/**
* @vue/runtime-dom v3.5.46
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
let policy = void 0;
const tt = typeof window !== "undefined" && window.trustedTypes;
if (tt) {
  try {
    policy = /* @__PURE__ */ tt.createPolicy("vue", {
      createHTML: (val) => val
    });
  } catch (e) {
  }
}
const unsafeToTrustedHTML = policy ? (val) => policy.createHTML(val) : (val) => val;
const svgNS = "http://www.w3.org/2000/svg";
const mathmlNS = "http://www.w3.org/1998/Math/MathML";
const doc = typeof document !== "undefined" ? document : null;
const templateContainer = doc && /* @__PURE__ */ doc.createElement("template");
const nodeOps = {
  insert: (child, parent, anchor) => {
    parent.insertBefore(child, anchor || null);
  },
  remove: (child) => {
    const parent = child.parentNode;
    if (parent) {
      parent.removeChild(child);
    }
  },
  createElement: (tag, namespace, is, props) => {
    const el = namespace === "svg" ? doc.createElementNS(svgNS, tag) : namespace === "mathml" ? doc.createElementNS(mathmlNS, tag) : is ? doc.createElement(tag, { is }) : doc.createElement(tag);
    if (tag === "select" && props && props.multiple != null) {
      el.setAttribute("multiple", props.multiple);
    }
    return el;
  },
  createText: (text) => doc.createTextNode(text),
  createComment: (text) => doc.createComment(text),
  setText: (node, text) => {
    node.nodeValue = text;
  },
  setElementText: (el, text) => {
    el.textContent = text;
  },
  parentNode: (node) => node.parentNode,
  nextSibling: (node) => node.nextSibling,
  querySelector: (selector) => doc.querySelector(selector),
  setScopeId(el, id) {
    el.setAttribute(id, "");
  },
  // __UNSAFE__
  // Reason: innerHTML.
  // Static content here can only come from compiled templates.
  // As long as the user only uses trusted templates, this is safe.
  insertStaticContent(content, parent, anchor, namespace, start, end) {
    const before = anchor ? anchor.previousSibling : parent.lastChild;
    if (start && (start === end || start.nextSibling)) {
      while (true) {
        parent.insertBefore(start.cloneNode(true), anchor);
        if (start === end || !(start = start.nextSibling)) break;
      }
    } else {
      templateContainer.innerHTML = unsafeToTrustedHTML(
        namespace === "svg" ? `<svg>${content}</svg>` : namespace === "mathml" ? `<math>${content}</math>` : content
      );
      const template = templateContainer.content;
      if (namespace === "svg" || namespace === "mathml") {
        const wrapper = template.firstChild;
        while (wrapper.firstChild) {
          template.appendChild(wrapper.firstChild);
        }
        template.removeChild(wrapper);
      }
      parent.insertBefore(template, anchor);
    }
    return [
      // first
      before ? before.nextSibling : parent.firstChild,
      // last
      anchor ? anchor.previousSibling : parent.lastChild
    ];
  }
};
const TRANSITION = "transition";
const ANIMATION = "animation";
const vtcKey = /* @__PURE__ */ Symbol("_vtc");
const DOMTransitionPropsValidators = {
  name: String,
  type: String,
  css: {
    type: Boolean,
    default: true
  },
  duration: [String, Number, Object],
  enterFromClass: String,
  enterActiveClass: String,
  enterToClass: String,
  appearFromClass: String,
  appearActiveClass: String,
  appearToClass: String,
  leaveFromClass: String,
  leaveActiveClass: String,
  leaveToClass: String
};
const TransitionPropsValidators = /* @__PURE__ */ extend(
  {},
  BaseTransitionPropsValidators,
  DOMTransitionPropsValidators
);
const decorate$1 = (t) => {
  t.displayName = "Transition";
  t.props = TransitionPropsValidators;
  return t;
};
const Transition = /* @__PURE__ */ decorate$1(
  (props, { slots }) => h(BaseTransition, resolveTransitionProps(props), slots)
);
const callHook = (hook, args = []) => {
  if (isArray(hook)) {
    hook.forEach((h2) => h2(...args));
  } else if (hook) {
    hook(...args);
  }
};
const hasExplicitCallback = (hook) => {
  return hook ? isArray(hook) ? hook.some((h2) => h2.length > 1) : hook.length > 1 : false;
};
function resolveTransitionProps(rawProps) {
  const baseProps = {};
  for (const key in rawProps) {
    if (!(key in DOMTransitionPropsValidators)) {
      baseProps[key] = rawProps[key];
    }
  }
  if (rawProps.css === false) {
    return baseProps;
  }
  const {
    name = "v",
    type,
    duration,
    enterFromClass = `${name}-enter-from`,
    enterActiveClass = `${name}-enter-active`,
    enterToClass = `${name}-enter-to`,
    appearFromClass = enterFromClass,
    appearActiveClass = enterActiveClass,
    appearToClass = enterToClass,
    leaveFromClass = `${name}-leave-from`,
    leaveActiveClass = `${name}-leave-active`,
    leaveToClass = `${name}-leave-to`
  } = rawProps;
  const durations = normalizeDuration(duration);
  const enterDuration = durations && durations[0];
  const leaveDuration = durations && durations[1];
  const {
    onBeforeEnter,
    onEnter,
    onEnterCancelled,
    onLeave,
    onLeaveCancelled,
    onBeforeAppear = onBeforeEnter,
    onAppear = onEnter,
    onAppearCancelled = onEnterCancelled
  } = baseProps;
  const finishEnter = (el, isAppear, done, isCancelled) => {
    el._enterResolve = void 0;
    el._enterCancelled = isCancelled;
    removeTransitionClass(el, isAppear ? appearToClass : enterToClass);
    removeTransitionClass(el, isAppear ? appearActiveClass : enterActiveClass);
    done && done();
  };
  const finishLeave = (el, done) => {
    el._leaveResolve = void 0;
    el._isLeaving = false;
    removeTransitionClass(el, leaveFromClass);
    removeTransitionClass(el, leaveToClass);
    removeTransitionClass(el, leaveActiveClass);
    done && done();
  };
  const makeEnterHook = (isAppear) => {
    return (el, done) => {
      const hook = isAppear ? onAppear : onEnter;
      const resolve2 = () => {
        if (el._enterResolve === resolve2) {
          finishEnter(el, isAppear, done);
        }
      };
      el._enterResolve = resolve2;
      callHook(hook, [el, resolve2]);
      nextFrame(() => {
        removeTransitionClass(el, isAppear ? appearFromClass : enterFromClass);
        if (el._enterResolve !== resolve2) {
          return;
        }
        addTransitionClass(el, isAppear ? appearToClass : enterToClass);
        if (!hasExplicitCallback(hook)) {
          whenTransitionEnds(el, type, enterDuration, resolve2);
        }
      });
    };
  };
  return extend(baseProps, {
    onBeforeEnter(el) {
      callHook(onBeforeEnter, [el]);
      addTransitionClass(el, enterFromClass);
      addTransitionClass(el, enterActiveClass);
    },
    onBeforeAppear(el) {
      callHook(onBeforeAppear, [el]);
      addTransitionClass(el, appearFromClass);
      addTransitionClass(el, appearActiveClass);
    },
    onEnter: makeEnterHook(false),
    onAppear: makeEnterHook(true),
    onLeave(el, done) {
      el._isLeaving = true;
      const resolve2 = () => {
        if (el._leaveResolve === resolve2) {
          finishLeave(el, done);
        }
      };
      el._leaveResolve = resolve2;
      addTransitionClass(el, leaveFromClass);
      if (!el._enterCancelled) {
        forceReflow(el);
        addTransitionClass(el, leaveActiveClass);
      } else {
        addTransitionClass(el, leaveActiveClass);
        forceReflow(el);
      }
      nextFrame(() => {
        if (el._leaveResolve !== resolve2) {
          return;
        }
        removeTransitionClass(el, leaveFromClass);
        addTransitionClass(el, leaveToClass);
        if (!hasExplicitCallback(onLeave)) {
          whenTransitionEnds(el, type, leaveDuration, resolve2);
        }
      });
      callHook(onLeave, [el, resolve2]);
    },
    onEnterCancelled(el) {
      finishEnter(el, false, void 0, true);
      callHook(onEnterCancelled, [el]);
    },
    onAppearCancelled(el) {
      finishEnter(el, true, void 0, true);
      callHook(onAppearCancelled, [el]);
    },
    onLeaveCancelled(el) {
      finishLeave(el);
      callHook(onLeaveCancelled, [el]);
    }
  });
}
function normalizeDuration(duration) {
  if (duration == null) {
    return null;
  } else if (isObject(duration)) {
    return [NumberOf(duration.enter), NumberOf(duration.leave)];
  } else {
    const n = NumberOf(duration);
    return [n, n];
  }
}
function NumberOf(val) {
  const res = toNumber(val);
  return res;
}
function addTransitionClass(el, cls) {
  cls.split(/\s+/).forEach((c) => c && el.classList.add(c));
  (el[vtcKey] || (el[vtcKey] = /* @__PURE__ */ new Set())).add(cls);
}
function removeTransitionClass(el, cls) {
  cls.split(/\s+/).forEach((c) => c && el.classList.remove(c));
  const _vtc = el[vtcKey];
  if (_vtc) {
    _vtc.delete(cls);
    if (!_vtc.size) {
      el[vtcKey] = void 0;
    }
  }
}
function nextFrame(cb) {
  requestAnimationFrame(() => {
    requestAnimationFrame(cb);
  });
}
let endId = 0;
function whenTransitionEnds(el, expectedType, explicitTimeout, resolve2) {
  const id = el._endId = ++endId;
  const resolveIfNotStale = () => {
    if (id === el._endId) {
      resolve2();
    }
  };
  if (explicitTimeout != null) {
    return setTimeout(resolveIfNotStale, explicitTimeout);
  }
  const { type, timeout, propCount } = getTransitionInfo(el, expectedType);
  if (!type) {
    return resolve2();
  }
  const endEvent = type + "end";
  let ended = 0;
  const end = () => {
    el.removeEventListener(endEvent, onEnd);
    resolveIfNotStale();
  };
  const onEnd = (e) => {
    if (e.target === el && ++ended >= propCount) {
      end();
    }
  };
  setTimeout(() => {
    if (ended < propCount) {
      end();
    }
  }, timeout + 1);
  el.addEventListener(endEvent, onEnd);
}
function getTransitionInfo(el, expectedType) {
  const styles = window.getComputedStyle(el);
  const getStyleProperties = (key) => (styles[key] || "").split(", ");
  const transitionDelays = getStyleProperties(`${TRANSITION}Delay`);
  const transitionDurations = getStyleProperties(`${TRANSITION}Duration`);
  const transitionTimeout = getTimeout(transitionDelays, transitionDurations);
  const animationDelays = getStyleProperties(`${ANIMATION}Delay`);
  const animationDurations = getStyleProperties(`${ANIMATION}Duration`);
  const animationTimeout = getTimeout(animationDelays, animationDurations);
  let type = null;
  let timeout = 0;
  let propCount = 0;
  if (expectedType === TRANSITION) {
    if (transitionTimeout > 0) {
      type = TRANSITION;
      timeout = transitionTimeout;
      propCount = transitionDurations.length;
    }
  } else if (expectedType === ANIMATION) {
    if (animationTimeout > 0) {
      type = ANIMATION;
      timeout = animationTimeout;
      propCount = animationDurations.length;
    }
  } else {
    timeout = Math.max(transitionTimeout, animationTimeout);
    type = timeout > 0 ? transitionTimeout > animationTimeout ? TRANSITION : ANIMATION : null;
    propCount = type ? type === TRANSITION ? transitionDurations.length : animationDurations.length : 0;
  }
  const hasTransform = type === TRANSITION && /\b(?:transform|all)(?:,|$)/.test(
    getStyleProperties(`${TRANSITION}Property`).toString()
  );
  return {
    type,
    timeout,
    propCount,
    hasTransform
  };
}
function getTimeout(delays, durations) {
  while (delays.length < durations.length) {
    delays = delays.concat(delays);
  }
  return Math.max(...durations.map((d, i) => toMs(d) + toMs(delays[i])));
}
function toMs(s) {
  if (s === "auto") return 0;
  return Number(s.slice(0, -1).replace(",", ".")) * 1e3;
}
function forceReflow(el) {
  const targetDocument = el ? el.ownerDocument : document;
  return targetDocument.body.offsetHeight;
}
function patchClass(el, value, isSVG) {
  const transitionClasses = el[vtcKey];
  if (transitionClasses) {
    value = (value ? [value, ...transitionClasses] : [...transitionClasses]).join(" ");
  }
  if (value == null) {
    el.removeAttribute("class");
  } else if (isSVG) {
    el.setAttribute("class", value);
  } else {
    el.className = value;
  }
}
const vShowOriginalDisplay = /* @__PURE__ */ Symbol("_vod");
const vShowHidden = /* @__PURE__ */ Symbol("_vsh");
const vShow = {
  // used for prop mismatch check during hydration
  name: "show",
  beforeMount(el, { value }, { transition }) {
    el[vShowOriginalDisplay] = el.style.display === "none" ? "" : el.style.display;
    if (transition && value) {
      transition.beforeEnter(el);
    } else {
      setDisplay(el, value);
    }
  },
  mounted(el, { value }, { transition }) {
    if (transition && value) {
      transition.enter(el);
    }
  },
  updated(el, { value, oldValue }, { transition }) {
    if (!value === !oldValue) return;
    if (transition) {
      if (value) {
        transition.beforeEnter(el);
        setDisplay(el, true);
        transition.enter(el);
      } else {
        transition.leave(el, () => {
          setDisplay(el, false);
        });
      }
    } else {
      setDisplay(el, value);
    }
  },
  beforeUnmount(el, { value }) {
    setDisplay(el, value);
  }
};
function setDisplay(el, value) {
  el.style.display = value ? el[vShowOriginalDisplay] : "none";
  el[vShowHidden] = !value;
}
const CSS_VAR_TEXT = /* @__PURE__ */ Symbol("");
const displayRE = /(?:^|;)\s*display\s*:/;
function patchStyle(el, prev, next) {
  const style = el.style;
  const isCssString = isString(next);
  let hasControlledDisplay = false;
  if (next && !isCssString) {
    if (prev) {
      if (!isString(prev)) {
        for (const key in prev) {
          if (next[key] == null) {
            setStyle(style, key, "");
          }
        }
      } else {
        for (const prevStyle of prev.split(";")) {
          const key = prevStyle.slice(0, prevStyle.indexOf(":")).trim();
          if (next[key] == null) {
            setStyle(style, key, "");
          }
        }
      }
    }
    for (const key in next) {
      if (key === "display") {
        hasControlledDisplay = true;
      }
      const value = next[key];
      if (value != null) {
        if (!shouldPreserveTextareaResizeStyle(
          el,
          key,
          !isString(prev) && prev ? prev[key] : void 0,
          value
        )) {
          setStyle(style, key, value);
        }
      } else {
        setStyle(style, key, "");
      }
    }
  } else {
    if (isCssString) {
      if (prev !== next) {
        const cssVarText = style[CSS_VAR_TEXT];
        if (cssVarText) {
          next += ";" + cssVarText;
        }
        style.cssText = next;
        hasControlledDisplay = displayRE.test(next);
      }
    } else if (prev) {
      el.removeAttribute("style");
    }
  }
  if (vShowOriginalDisplay in el) {
    if (!isCssString || prev !== next) {
      el[vShowOriginalDisplay] = hasControlledDisplay ? style.display : "";
    }
    if (el[vShowHidden]) {
      style.display = "none";
    }
  }
}
const importantRE = /\s*!important$/;
function setStyle(style, name, val) {
  if (isArray(val)) {
    val.forEach((v) => setStyle(style, name, v));
  } else {
    if (val == null) val = "";
    if (name.startsWith("--")) {
      if (importantRE.test(val)) {
        style.setProperty(name, val.replace(importantRE, ""), "important");
      } else {
        style.setProperty(name, val);
      }
    } else {
      const prefixed = autoPrefix(style, name);
      if (importantRE.test(val)) {
        style.setProperty(
          hyphenate(prefixed),
          val.replace(importantRE, ""),
          "important"
        );
      } else {
        style[prefixed] = val;
      }
    }
  }
}
const prefixes = ["Webkit", "Moz", "ms"];
const prefixCache = {};
function autoPrefix(style, rawName) {
  const cached = prefixCache[rawName];
  if (cached) {
    return cached;
  }
  let name = camelize(rawName);
  if (name !== "filter" && name in style) {
    return prefixCache[rawName] = name;
  }
  name = capitalize(name);
  for (let i = 0; i < prefixes.length; i++) {
    const prefixed = prefixes[i] + name;
    if (prefixed in style) {
      return prefixCache[rawName] = prefixed;
    }
  }
  return rawName;
}
function shouldPreserveTextareaResizeStyle(el, key, prev, next) {
  return el.tagName === "TEXTAREA" && (key === "width" || key === "height") && isString(next) && prev === next;
}
const xlinkNS = "http://www.w3.org/1999/xlink";
function patchAttr(el, key, value, isSVG, instance, isBoolean = isSpecialBooleanAttr(key)) {
  if (isSVG && key.startsWith("xlink:")) {
    if (value == null) {
      el.removeAttributeNS(xlinkNS, key.slice(6, key.length));
    } else {
      el.setAttributeNS(xlinkNS, key, value);
    }
  } else {
    if (value == null || isBoolean && !includeBooleanAttr(value)) {
      el.removeAttribute(key);
    } else {
      el.setAttribute(
        key,
        isBoolean ? "" : isSymbol(value) ? String(value) : value
      );
    }
  }
}
function patchDOMProp(el, key, value, parentComponent, attrName) {
  if (key === "innerHTML" || key === "textContent") {
    if (value != null) {
      el[key] = key === "innerHTML" ? unsafeToTrustedHTML(value) : value;
    }
    return;
  }
  const tag = el.tagName;
  if (key === "value" && tag !== "PROGRESS" && // custom elements may use _value internally
  !tag.includes("-")) {
    const oldValue = tag === "OPTION" ? el.getAttribute("value") || "" : el.value;
    const newValue = value == null ? (
      // #11647: value should be set as empty string for null and undefined,
      // but <input type="checkbox"> should be set as 'on'.
      el.type === "checkbox" ? "on" : ""
    ) : String(value);
    if (oldValue !== newValue || !("_value" in el)) {
      el.value = newValue;
    }
    if (value == null) {
      el.removeAttribute(key);
    }
    el._value = value;
    return;
  }
  let needRemove = false;
  if (value === "" || value == null) {
    const type = typeof el[key];
    if (type === "boolean") {
      value = includeBooleanAttr(value);
    } else if (value == null && type === "string") {
      value = "";
      needRemove = true;
    } else if (type === "number") {
      value = 0;
      needRemove = true;
    }
  }
  try {
    el[key] = value;
  } catch (e) {
  }
  needRemove && el.removeAttribute(attrName || key);
}
function addEventListener(el, event, handler, options) {
  el.addEventListener(event, handler, options);
}
function removeEventListener(el, event, handler, options) {
  el.removeEventListener(event, handler, options);
}
const veiKey = /* @__PURE__ */ Symbol("_vei");
function patchEvent(el, rawName, prevValue, nextValue, instance = null) {
  const invokers = el[veiKey] || (el[veiKey] = {});
  const existingInvoker = invokers[rawName];
  if (nextValue && existingInvoker) {
    existingInvoker.value = nextValue;
  } else {
    const [name, options] = parseName(rawName);
    if (nextValue) {
      const invoker = invokers[rawName] = createInvoker(
        nextValue,
        instance
      );
      addEventListener(el, name, invoker, options);
    } else if (existingInvoker) {
      removeEventListener(el, name, existingInvoker, options);
      invokers[rawName] = void 0;
    }
  }
}
const optionsModifierRE = /(Once|Passive|Capture)$/;
const optionsModifierEventRE = /^on:?(?:Once|Passive|Capture)$/;
function parseName(name) {
  let options;
  let m;
  while ((m = name.match(optionsModifierRE)) && !optionsModifierEventRE.test(name)) {
    if (!options) options = {};
    name = name.slice(0, name.length - m[1].length);
    options[m[1].toLowerCase()] = true;
  }
  const event = name[2] === ":" ? name.slice(3) : hyphenate(name.slice(2));
  return [event, options];
}
let cachedNow = 0;
const p = /* @__PURE__ */ Promise.resolve();
const getNow = () => cachedNow || (p.then(() => cachedNow = 0), cachedNow = Date.now());
function createInvoker(initialValue, instance) {
  const invoker = (e) => {
    if (!e._vts) {
      e._vts = Date.now();
    } else if (e._vts <= invoker.attached) {
      return;
    }
    const value = invoker.value;
    if (isArray(value)) {
      const originalStop = e.stopImmediatePropagation;
      e.stopImmediatePropagation = () => {
        originalStop.call(e);
        e._stopped = true;
      };
      const handlers = value.slice();
      const args = [e];
      for (let i = 0; i < handlers.length; i++) {
        if (e._stopped) {
          break;
        }
        const handler = handlers[i];
        if (handler) {
          callWithAsyncErrorHandling(
            handler,
            instance,
            5,
            args
          );
        }
      }
    } else {
      callWithAsyncErrorHandling(
        value,
        instance,
        5,
        [e]
      );
    }
  };
  invoker.value = initialValue;
  invoker.attached = getNow();
  return invoker;
}
const isNativeOn = (key) => key.charCodeAt(0) === 111 && key.charCodeAt(1) === 110 && // lowercase letter
key.charCodeAt(2) > 96 && key.charCodeAt(2) < 123;
const patchProp = (el, key, prevValue, nextValue, namespace, parentComponent) => {
  const isSVG = namespace === "svg";
  if (key === "class") {
    patchClass(el, nextValue, isSVG);
  } else if (key === "style") {
    patchStyle(el, prevValue, nextValue);
  } else if (isOn(key)) {
    if (!isModelListener(key)) {
      patchEvent(el, key, prevValue, nextValue, parentComponent);
    }
  } else if (key[0] === "." ? (key = key.slice(1), true) : key[0] === "^" ? (key = key.slice(1), false) : shouldSetAsProp(el, key, nextValue, isSVG)) {
    patchDOMProp(el, key, nextValue);
    if (!el.tagName.includes("-") && (key === "value" || key === "checked" || key === "selected")) {
      patchAttr(el, key, nextValue, isSVG, parentComponent, key !== "value");
    }
  } else if (
    // #11081 force set props for possible async custom element
    el._isVueCE && // #12408 check if it's declared prop or it's async custom element
    (shouldSetAsPropForVueCE(el, key) || // @ts-expect-error _def is private
    el._def.__asyncLoader && (/[A-Z]/.test(key) || !isString(nextValue)))
  ) {
    patchDOMProp(el, camelize(key), nextValue, parentComponent, key);
  } else {
    if (key === "true-value") {
      el._trueValue = nextValue;
    } else if (key === "false-value") {
      el._falseValue = nextValue;
    }
    patchAttr(el, key, nextValue, isSVG);
  }
};
function shouldSetAsProp(el, key, value, isSVG) {
  if (isSVG) {
    if (key === "innerHTML" || key === "textContent") {
      return true;
    }
    if (key in el && isNativeOn(key) && isFunction(value)) {
      return true;
    }
    return false;
  }
  if (key === "spellcheck" || key === "draggable" || key === "translate" || key === "autocorrect") {
    return false;
  }
  if (key === "sandbox" && el.tagName === "IFRAME") {
    return false;
  }
  if (key === "form") {
    return false;
  }
  if (key === "list" && el.tagName === "INPUT") {
    return false;
  }
  if (key === "type" && el.tagName === "TEXTAREA") {
    return false;
  }
  if (key === "width" || key === "height") {
    const tag = el.tagName;
    if (tag === "IMG" || tag === "VIDEO" || tag === "CANVAS" || tag === "SOURCE") {
      return false;
    }
  }
  if (isNativeOn(key) && isString(value)) {
    return false;
  }
  return key in el;
}
function shouldSetAsPropForVueCE(el, key) {
  const props = (
    // @ts-expect-error _def is private
    el._def.props
  );
  if (!props) {
    return false;
  }
  const camelKey = camelize(key);
  return Array.isArray(props) ? props.some((prop) => camelize(prop) === camelKey) : Object.keys(props).some((prop) => camelize(prop) === camelKey);
}
const getModelAssigner = (vnode) => {
  const fn = vnode.props["onUpdate:modelValue"] || false;
  return isArray(fn) ? (value) => invokeArrayFns(fn, value) : fn;
};
function onCompositionStart(e) {
  e.target.composing = true;
}
function onCompositionEnd(e) {
  const target = e.target;
  if (target.composing) {
    target.composing = false;
    target.dispatchEvent(new Event("input"));
  }
}
const assignKey = /* @__PURE__ */ Symbol("_assign");
const initialValueKey = /* @__PURE__ */ Symbol("_initialValue");
function castValue(value, trim, number) {
  if (trim) value = value.trim();
  if (number) value = looseToNumber(value);
  return value;
}
const vModelText = {
  created(el, { modifiers: { lazy, trim, number } }, vnode) {
    if (el.parentNode) {
      if (el.type === "text") {
        el[initialValueKey] = el.defaultValue.replace(/[\r\n]/g, "");
      } else if (el.type === "textarea") {
        el[initialValueKey] = el.defaultValue.replace(/\r\n?/g, "\n");
      }
    }
    el[assignKey] = getModelAssigner(vnode);
    const castToNumber = number || vnode.props && vnode.props.type === "number";
    addEventListener(el, lazy ? "change" : "input", (e) => {
      if (e.target.composing) return;
      el[assignKey](castValue(el.value, trim, castToNumber));
    });
    if (trim || castToNumber) {
      addEventListener(el, "change", () => {
        el.value = castValue(el.value, trim, castToNumber);
      });
    }
    if (!lazy) {
      addEventListener(el, "compositionstart", onCompositionStart);
      addEventListener(el, "compositionend", onCompositionEnd);
      addEventListener(el, "change", onCompositionEnd);
    }
  },
  // set value on mounted so it's after min/max for type="range"
  mounted(el, { value, modifiers: { trim, number } }) {
    const newValue = value == null ? "" : value;
    const initialValue = el[initialValueKey];
    delete el[initialValueKey];
    if (initialValue !== void 0 && (el.type === "text" || el.type === "textarea") && el.value !== initialValue) {
      el[assignKey](castValue(el.value, trim, number));
    } else {
      el.value = newValue;
    }
  },
  beforeUpdate(el, { value, oldValue, modifiers: { lazy, trim, number } }, vnode) {
    el[assignKey] = getModelAssigner(vnode);
    if (el.composing) return;
    const elValue = (number || el.type === "number") && !/^0\d/.test(el.value) ? looseToNumber(el.value) : el.value;
    const newValue = value == null ? "" : value;
    if (elValue === newValue) {
      return;
    }
    const rootNode = el.getRootNode();
    if ((rootNode instanceof Document || rootNode instanceof ShadowRoot) && rootNode.activeElement === el && el.type !== "range") {
      if (lazy && value === oldValue) {
        return;
      }
      if (trim && el.value.trim() === newValue) {
        return;
      }
    }
    el.value = newValue;
  }
};
const vModelCheckbox = {
  // #4096 array checkboxes need to be deep traversed
  deep: true,
  created(el, _, vnode) {
    el[assignKey] = getModelAssigner(vnode);
    addEventListener(el, "change", () => {
      const modelValue = el._modelValue;
      const elementValue = getValue(el);
      const checked = el.checked;
      const assign2 = el[assignKey];
      if (isArray(modelValue)) {
        const index = looseIndexOf(modelValue, elementValue);
        const found = index !== -1;
        if (checked && !found) {
          assign2(modelValue.concat(elementValue));
        } else if (!checked && found) {
          const filtered = [...modelValue];
          filtered.splice(index, 1);
          assign2(filtered);
        }
      } else if (isSet(modelValue)) {
        const cloned = new Set(modelValue);
        if (checked) {
          cloned.add(elementValue);
        } else {
          cloned.delete(elementValue);
        }
        assign2(cloned);
      } else {
        assign2(getCheckboxValue(el, checked));
      }
    });
  },
  // set initial checked on mount to wait for true-value/false-value
  mounted: setChecked,
  beforeUpdate(el, binding, vnode) {
    el[assignKey] = getModelAssigner(vnode);
    setChecked(el, binding, vnode);
  }
};
function setChecked(el, { value, oldValue }, vnode) {
  el._modelValue = value;
  let checked;
  if (isArray(value)) {
    checked = looseIndexOf(value, vnode.props.value) > -1;
  } else if (isSet(value)) {
    checked = value.has(vnode.props.value);
  } else {
    if (value === oldValue) return;
    checked = looseEqual(value, getCheckboxValue(el, true));
  }
  if (el.checked !== checked) {
    el.checked = checked;
  }
}
const vModelRadio = {
  created(el, { value }, vnode) {
    el.checked = looseEqual(value, vnode.props.value);
    el[assignKey] = getModelAssigner(vnode);
    addEventListener(el, "change", () => {
      el[assignKey](getValue(el));
    });
  },
  beforeUpdate(el, { value, oldValue }, vnode) {
    el[assignKey] = getModelAssigner(vnode);
    if (value !== oldValue) {
      el.checked = looseEqual(value, vnode.props.value);
    }
  }
};
const vModelSelect = {
  // <select multiple> value need to be deep traversed
  deep: true,
  created(el, { value, modifiers: { number } }, vnode) {
    el._modelValue = value;
    addEventListener(el, "change", () => {
      const selectedVal = Array.prototype.filter.call(el.options, (o) => o.selected).map(
        (o) => number ? looseToNumber(getValue(o)) : getValue(o)
      );
      const multiple = el.multiple;
      const assignedValue = multiple ? isSet(el._modelValue) ? new Set(selectedVal) : selectedVal : selectedVal[0];
      const pending = el._pendingValue = [
        multiple,
        multiple ? isArray(assignedValue) ? selectedVal.slice() : selectedVal : assignedValue
      ];
      try {
        el[assignKey](assignedValue);
      } finally {
        nextTick(() => {
          if (el._pendingValue === pending) {
            el._pendingValue = void 0;
          }
        });
      }
    });
    el[assignKey] = getModelAssigner(vnode);
  },
  // set value in mounted & updated because <select> relies on its children
  // <option>s.
  mounted(el, { value, modifiers: { number } }) {
    setSelected(el, value, number);
  },
  beforeUpdate(el, { value }, vnode) {
    el._modelValue = value;
    el[assignKey] = getModelAssigner(vnode);
  },
  updated(el, { value, modifiers: { number } }) {
    const pending = el._pendingValue;
    el._pendingValue = void 0;
    if (!pending || pending[0] !== el.multiple || !isSameSelectValue(value, pending[1], pending[0])) {
      setSelected(el, value, number);
    }
  }
};
function isSameSelectValue(value, assignedValue, multiple) {
  if (!multiple) return looseEqual(value, assignedValue);
  if (isArray(value)) return looseEqual(value, assignedValue);
  if (isSet(value)) {
    if (value.size !== assignedValue.length) return false;
    for (const item of assignedValue) {
      if (!value.has(item)) return false;
    }
    return true;
  }
  return false;
}
function setSelected(el, value, number = false) {
  const isMultiple = el.multiple;
  const isArrayValue = isArray(value);
  if (isMultiple && !isArrayValue && !isSet(value)) {
    return;
  }
  for (let i = 0, l = el.options.length; i < l; i++) {
    const option = el.options[i];
    const optionValue = getValue(option);
    if (isMultiple) {
      if (isArrayValue) {
        const optionType = typeof optionValue;
        if (optionType === "string" || optionType === "number") {
          option.selected = value.some((v) => String(v) === String(optionValue));
        } else {
          option.selected = looseIndexOf(value, optionValue) > -1;
        }
      } else {
        option.selected = value.has(optionValue) || number && typeof optionValue === "string" && value.has(looseToNumber(optionValue));
      }
    } else if (looseEqual(getValue(option), value)) {
      if (el.selectedIndex !== i) el.selectedIndex = i;
      return;
    }
  }
  if (!isMultiple && el.selectedIndex !== -1) {
    el.selectedIndex = -1;
  }
}
function getValue(el) {
  return "_value" in el ? el._value : el.value;
}
function getCheckboxValue(el, checked) {
  const key = checked ? "_trueValue" : "_falseValue";
  return key in el ? el[key] : checked;
}
const vModelDynamic = {
  created(el, binding, vnode) {
    callModelHook(el, binding, vnode, null, "created");
  },
  mounted(el, binding, vnode) {
    callModelHook(el, binding, vnode, null, "mounted");
  },
  beforeUpdate(el, binding, vnode, prevVNode) {
    callModelHook(el, binding, vnode, prevVNode, "beforeUpdate");
  },
  updated(el, binding, vnode, prevVNode) {
    callModelHook(el, binding, vnode, prevVNode, "updated");
  }
};
function resolveDynamicModel(tagName, type) {
  switch (tagName) {
    case "SELECT":
      return vModelSelect;
    case "TEXTAREA":
      return vModelText;
    default:
      switch (type) {
        case "checkbox":
          return vModelCheckbox;
        case "radio":
          return vModelRadio;
        default:
          return vModelText;
      }
  }
}
function callModelHook(el, binding, vnode, prevVNode, hook) {
  const modelToUse = resolveDynamicModel(
    el.tagName,
    vnode.props && vnode.props.type
  );
  const fn = modelToUse[hook];
  fn && fn(el, binding, vnode, prevVNode);
}
const systemModifiers = ["ctrl", "shift", "alt", "meta"];
const modifierGuards = {
  stop: (e) => e.stopPropagation(),
  prevent: (e) => e.preventDefault(),
  self: (e) => e.target !== e.currentTarget,
  ctrl: (e) => !e.ctrlKey,
  shift: (e) => !e.shiftKey,
  alt: (e) => !e.altKey,
  meta: (e) => !e.metaKey,
  left: (e) => "button" in e && e.button !== 0,
  middle: (e) => "button" in e && e.button !== 1,
  right: (e) => "button" in e && e.button !== 2,
  exact: (e, modifiers) => systemModifiers.some((m) => e[`${m}Key`] && !modifiers.includes(m))
};
const withModifiers = (fn, modifiers) => {
  if (!fn) return fn;
  const cache = fn._withMods || (fn._withMods = {});
  const cacheKey = modifiers.join(".");
  return cache[cacheKey] || (cache[cacheKey] = ((event, ...args) => {
    for (let i = 0; i < modifiers.length; i++) {
      const guard = modifierGuards[modifiers[i]];
      if (guard && guard(event, modifiers)) return;
    }
    return fn(event, ...args);
  }));
};
const keyNames = {
  esc: "escape",
  space: " ",
  up: "arrow-up",
  left: "arrow-left",
  right: "arrow-right",
  down: "arrow-down",
  delete: "backspace"
};
const withKeys = (fn, modifiers) => {
  const cache = fn._withKeys || (fn._withKeys = {});
  const cacheKey = modifiers.join(".");
  return cache[cacheKey] || (cache[cacheKey] = ((event) => {
    if (!("key" in event)) {
      return;
    }
    const eventKey = hyphenate(event.key);
    if (modifiers.some(
      (k) => k === eventKey || keyNames[k] === eventKey
    )) {
      return fn(event);
    }
  }));
};
const rendererOptions = /* @__PURE__ */ extend({ patchProp }, nodeOps);
let renderer;
function ensureRenderer() {
  return renderer || (renderer = createRenderer(rendererOptions));
}
const createApp = ((...args) => {
  const app2 = ensureRenderer().createApp(...args);
  const { mount } = app2;
  app2.mount = (containerOrSelector) => {
    const container = normalizeContainer(containerOrSelector);
    if (!container) return;
    const component = app2._component;
    if (!isFunction(component) && !component.render && !component.template) {
      component.template = container.innerHTML;
    }
    if (container.nodeType === 1) {
      container.textContent = "";
    }
    const proxy = mount(container, false, resolveRootNamespace(container));
    if (container instanceof Element) {
      container.removeAttribute("v-cloak");
      container.setAttribute("data-v-app", "");
    }
    return proxy;
  };
  return app2;
});
function resolveRootNamespace(container) {
  if (container instanceof SVGElement) {
    return "svg";
  }
  if (typeof MathMLElement === "function" && container instanceof MathMLElement) {
    return "mathml";
  }
}
function normalizeContainer(container) {
  if (isString(container)) {
    const res = document.querySelector(container);
    return res;
  }
  return container;
}
/*!
 * pinia v2.3.1
 * (c) 2025 Eduardo San Martin Morote
 * @license MIT
 */
let activePinia;
const setActivePinia = (pinia) => activePinia = pinia;
const piniaSymbol = (
  /* istanbul ignore next */
  Symbol()
);
function isPlainObject(o) {
  return o && typeof o === "object" && Object.prototype.toString.call(o) === "[object Object]" && typeof o.toJSON !== "function";
}
var MutationType;
(function(MutationType2) {
  MutationType2["direct"] = "direct";
  MutationType2["patchObject"] = "patch object";
  MutationType2["patchFunction"] = "patch function";
})(MutationType || (MutationType = {}));
function createPinia() {
  const scope = effectScope(true);
  const state = scope.run(() => /* @__PURE__ */ ref({}));
  let _p = [];
  let toBeInstalled = [];
  const pinia = markRaw({
    install(app2) {
      setActivePinia(pinia);
      {
        pinia._a = app2;
        app2.provide(piniaSymbol, pinia);
        app2.config.globalProperties.$pinia = pinia;
        toBeInstalled.forEach((plugin) => _p.push(plugin));
        toBeInstalled = [];
      }
    },
    use(plugin) {
      if (!this._a && true) {
        toBeInstalled.push(plugin);
      } else {
        _p.push(plugin);
      }
      return this;
    },
    _p,
    // it's actually undefined here
    // @ts-expect-error
    _a: null,
    _e: scope,
    _s: /* @__PURE__ */ new Map(),
    state
  });
  return pinia;
}
const noop = () => {
};
function addSubscription(subscriptions, callback, detached, onCleanup = noop) {
  subscriptions.push(callback);
  const removeSubscription = () => {
    const idx = subscriptions.indexOf(callback);
    if (idx > -1) {
      subscriptions.splice(idx, 1);
      onCleanup();
    }
  };
  if (!detached && getCurrentScope()) {
    onScopeDispose(removeSubscription);
  }
  return removeSubscription;
}
function triggerSubscriptions(subscriptions, ...args) {
  subscriptions.slice().forEach((callback) => {
    callback(...args);
  });
}
const fallbackRunWithContext = (fn) => fn();
const ACTION_MARKER = Symbol();
const ACTION_NAME = Symbol();
function mergeReactiveObjects(target, patchToApply) {
  if (target instanceof Map && patchToApply instanceof Map) {
    patchToApply.forEach((value, key) => target.set(key, value));
  } else if (target instanceof Set && patchToApply instanceof Set) {
    patchToApply.forEach(target.add, target);
  }
  for (const key in patchToApply) {
    if (!patchToApply.hasOwnProperty(key))
      continue;
    const subPatch = patchToApply[key];
    const targetValue = target[key];
    if (isPlainObject(targetValue) && isPlainObject(subPatch) && target.hasOwnProperty(key) && !/* @__PURE__ */ isRef(subPatch) && !/* @__PURE__ */ isReactive(subPatch)) {
      target[key] = mergeReactiveObjects(targetValue, subPatch);
    } else {
      target[key] = subPatch;
    }
  }
  return target;
}
const skipHydrateSymbol = (
  /* istanbul ignore next */
  Symbol()
);
function shouldHydrate(obj) {
  return !isPlainObject(obj) || !obj.hasOwnProperty(skipHydrateSymbol);
}
const { assign } = Object;
function isComputed(o) {
  return !!(/* @__PURE__ */ isRef(o) && o.effect);
}
function createOptionsStore(id, options, pinia, hot) {
  const { state, actions, getters } = options;
  const initialState = pinia.state.value[id];
  let store;
  function setup() {
    if (!initialState && true) {
      {
        pinia.state.value[id] = state ? state() : {};
      }
    }
    const localState = /* @__PURE__ */ toRefs(pinia.state.value[id]);
    return assign(localState, actions, Object.keys(getters || {}).reduce((computedGetters, name) => {
      computedGetters[name] = markRaw(computed(() => {
        setActivePinia(pinia);
        const store2 = pinia._s.get(id);
        return getters[name].call(store2, store2);
      }));
      return computedGetters;
    }, {}));
  }
  store = createSetupStore(id, setup, options, pinia, hot, true);
  return store;
}
function createSetupStore($id, setup, options = {}, pinia, hot, isOptionsStore) {
  let scope;
  const optionsForPlugin = assign({ actions: {} }, options);
  const $subscribeOptions = { deep: true };
  let isListening;
  let isSyncListening;
  let subscriptions = [];
  let actionSubscriptions = [];
  let debuggerEvents;
  const initialState = pinia.state.value[$id];
  if (!isOptionsStore && !initialState && true) {
    {
      pinia.state.value[$id] = {};
    }
  }
  let activeListener;
  function $patch(partialStateOrMutator) {
    let subscriptionMutation;
    isListening = isSyncListening = false;
    if (typeof partialStateOrMutator === "function") {
      partialStateOrMutator(pinia.state.value[$id]);
      subscriptionMutation = {
        type: MutationType.patchFunction,
        storeId: $id,
        events: debuggerEvents
      };
    } else {
      mergeReactiveObjects(pinia.state.value[$id], partialStateOrMutator);
      subscriptionMutation = {
        type: MutationType.patchObject,
        payload: partialStateOrMutator,
        storeId: $id,
        events: debuggerEvents
      };
    }
    const myListenerId = activeListener = Symbol();
    nextTick().then(() => {
      if (activeListener === myListenerId) {
        isListening = true;
      }
    });
    isSyncListening = true;
    triggerSubscriptions(subscriptions, subscriptionMutation, pinia.state.value[$id]);
  }
  const $reset = isOptionsStore ? function $reset2() {
    const { state } = options;
    const newState = state ? state() : {};
    this.$patch(($state) => {
      assign($state, newState);
    });
  } : (
    /* istanbul ignore next */
    noop
  );
  function $dispose() {
    scope.stop();
    subscriptions = [];
    actionSubscriptions = [];
    pinia._s.delete($id);
  }
  const action = (fn, name = "") => {
    if (ACTION_MARKER in fn) {
      fn[ACTION_NAME] = name;
      return fn;
    }
    const wrappedAction = function() {
      setActivePinia(pinia);
      const args = Array.from(arguments);
      const afterCallbackList = [];
      const onErrorCallbackList = [];
      function after(callback) {
        afterCallbackList.push(callback);
      }
      function onError(callback) {
        onErrorCallbackList.push(callback);
      }
      triggerSubscriptions(actionSubscriptions, {
        args,
        name: wrappedAction[ACTION_NAME],
        store,
        after,
        onError
      });
      let ret;
      try {
        ret = fn.apply(this && this.$id === $id ? this : store, args);
      } catch (error) {
        triggerSubscriptions(onErrorCallbackList, error);
        throw error;
      }
      if (ret instanceof Promise) {
        return ret.then((value) => {
          triggerSubscriptions(afterCallbackList, value);
          return value;
        }).catch((error) => {
          triggerSubscriptions(onErrorCallbackList, error);
          return Promise.reject(error);
        });
      }
      triggerSubscriptions(afterCallbackList, ret);
      return ret;
    };
    wrappedAction[ACTION_MARKER] = true;
    wrappedAction[ACTION_NAME] = name;
    return wrappedAction;
  };
  const partialStore = {
    _p: pinia,
    // _s: scope,
    $id,
    $onAction: addSubscription.bind(null, actionSubscriptions),
    $patch,
    $reset,
    $subscribe(callback, options2 = {}) {
      const removeSubscription = addSubscription(subscriptions, callback, options2.detached, () => stopWatcher());
      const stopWatcher = scope.run(() => watch(() => pinia.state.value[$id], (state) => {
        if (options2.flush === "sync" ? isSyncListening : isListening) {
          callback({
            storeId: $id,
            type: MutationType.direct,
            events: debuggerEvents
          }, state);
        }
      }, assign({}, $subscribeOptions, options2)));
      return removeSubscription;
    },
    $dispose
  };
  const store = /* @__PURE__ */ reactive(partialStore);
  pinia._s.set($id, store);
  const runWithContext = pinia._a && pinia._a.runWithContext || fallbackRunWithContext;
  const setupStore = runWithContext(() => pinia._e.run(() => (scope = effectScope()).run(() => setup({ action }))));
  for (const key in setupStore) {
    const prop = setupStore[key];
    if (/* @__PURE__ */ isRef(prop) && !isComputed(prop) || /* @__PURE__ */ isReactive(prop)) {
      if (!isOptionsStore) {
        if (initialState && shouldHydrate(prop)) {
          if (/* @__PURE__ */ isRef(prop)) {
            prop.value = initialState[key];
          } else {
            mergeReactiveObjects(prop, initialState[key]);
          }
        }
        {
          pinia.state.value[$id][key] = prop;
        }
      }
    } else if (typeof prop === "function") {
      const actionValue = action(prop, key);
      {
        setupStore[key] = actionValue;
      }
      optionsForPlugin.actions[key] = prop;
    } else ;
  }
  {
    assign(store, setupStore);
    assign(/* @__PURE__ */ toRaw(store), setupStore);
  }
  Object.defineProperty(store, "$state", {
    get: () => pinia.state.value[$id],
    set: (state) => {
      $patch(($state) => {
        assign($state, state);
      });
    }
  });
  pinia._p.forEach((extender) => {
    {
      assign(store, scope.run(() => extender({
        store,
        app: pinia._a,
        pinia,
        options: optionsForPlugin
      })));
    }
  });
  if (initialState && isOptionsStore && options.hydrate) {
    options.hydrate(store.$state, initialState);
  }
  isListening = true;
  isSyncListening = true;
  return store;
}
/*! #__NO_SIDE_EFFECTS__ */
// @__NO_SIDE_EFFECTS__
function defineStore(idOrOptions, setup, setupOptions) {
  let id;
  let options;
  const isSetupStore = typeof setup === "function";
  if (typeof idOrOptions === "string") {
    id = idOrOptions;
    options = isSetupStore ? setupOptions : setup;
  } else {
    options = idOrOptions;
    id = idOrOptions.id;
  }
  function useStore(pinia, hot) {
    const hasContext = hasInjectionContext();
    pinia = // in test mode, ignore the argument provided as we can always retrieve a
    // pinia instance with getActivePinia()
    pinia || (hasContext ? inject(piniaSymbol, null) : null);
    if (pinia)
      setActivePinia(pinia);
    pinia = activePinia;
    if (!pinia._s.has(id)) {
      if (isSetupStore) {
        createSetupStore(id, setup, options, pinia);
      } else {
        createOptionsStore(id, options, pinia);
      }
    }
    const store = pinia._s.get(id);
    return store;
  }
  useStore.$id = id;
  return useStore;
}
const appIcon = "" + new URL("icon-6P3u3eXw.png", import.meta.url).href;
const IDEA_STATUS_LIST = [
  { id: "spark", label: "闪念", badgeBg: "rgba(161, 161, 170, 0.14)", badgeText: "#d4d4d8" },
  { id: "active", label: "跟进中", badgeBg: "rgba(99, 102, 241, 0.18)", badgeText: "#a5b4fc" },
  { id: "done", label: "已落地", badgeBg: "rgba(16, 185, 129, 0.18)", badgeText: "#6ee7b7" },
  { id: "archived", label: "已归档", badgeBg: "rgba(113, 113, 122, 0.16)", badgeText: "#a1a1aa" }
];
const IDEA_COLOR_LIST = [
  { id: "default", label: "综合", dot: "#a1a1aa", border: "rgba(255, 255, 255, 0.14)" },
  { id: "indigo", label: "技术", dot: "#818cf8", border: "#6366f1" },
  { id: "emerald", label: "产品", dot: "#34d399", border: "#10b981" },
  { id: "amber", label: "工作", dot: "#fbbf24", border: "#f59e0b" },
  { id: "rose", label: "生活", dot: "#fb7185", border: "#f43f5e" }
];
function getIdeaStatusMeta(status) {
  return IDEA_STATUS_LIST.find((item) => item.id === status) ?? IDEA_STATUS_LIST[0];
}
function getIdeaColorMeta(color) {
  return IDEA_COLOR_LIST.find((item) => item.id === color) ?? IDEA_COLOR_LIST[0];
}
function nextIdeaStatus(status) {
  if (status === "spark") return "active";
  if (status === "active") return "done";
  return "spark";
}
function extractIdeaTags(content) {
  const tags = [];
  const seen2 = /* @__PURE__ */ new Set();
  const pattern = /(?:^|\s)#([^\s#]{1,20})/g;
  for (const match of content.matchAll(pattern)) {
    const tag = match[1];
    if (!tag || seen2.has(tag)) continue;
    seen2.add(tag);
    tags.push(tag);
    if (tags.length >= 8) break;
  }
  return tags;
}
function formatIdeaRelativeTime(timestamp) {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1e3));
  if (diffSec < 60) return "刚刚";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} 分钟前`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} 小时前`;
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${month}-${day}`;
}
function buildIdeasMarkdown(items) {
  const now = /* @__PURE__ */ new Date();
  const headerDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const lines = ["# 灵感库导出", "", `> 导出时间：${headerDate} · 共 ${items.length} 条`, ""];
  for (const item of items) {
    const statusLabel = getIdeaStatusMeta(item.status).label;
    const colorLabel = getIdeaColorMeta(item.color).label;
    const time = new Date(item.createdAt);
    const timeText = `${time.getFullYear()}-${String(time.getMonth() + 1).padStart(2, "0")}-${String(time.getDate()).padStart(2, "0")} ${String(time.getHours()).padStart(2, "0")}:${String(time.getMinutes()).padStart(2, "0")}`;
    const pinPrefix = item.pinned ? "📌 " : "";
    const firstLine = item.content.split(/\r?\n/)[0].slice(0, 40);
    lines.push(`## ${pinPrefix}${firstLine}${item.content.length > 40 ? "…" : ""}`);
    lines.push("");
    lines.push(
      `- **状态**：${statusLabel} · **分类**：${colorLabel} · **记录时间**：${timeText}${item.tags.length ? ` · **标签**：${item.tags.map((t) => `#${t}`).join(" ")}` : ""}`
    );
    lines.push("");
    lines.push(item.content);
    if (item.aiNote?.trim()) {
      lines.push("");
      lines.push("### AI 整理");
      lines.push("");
      lines.push(item.aiNote.trim());
    }
    lines.push("");
    lines.push("---");
    lines.push("");
  }
  return lines.join("\n");
}
function buildIdeaAiMessages(mode, content) {
  if (mode === "expand") {
    return [
      {
        role: "system",
        content: "你是一位务实的产品与技术顾问。请将用户的简短灵感扩写为结构清晰的可执行方案，包含「核心想法」「落地思路（2-3点）」「潜在风险/注意点」，控制在 220 字以内，使用简洁中文 Markdown。"
      },
      { role: "user", content }
    ];
  }
  if (mode === "tasks") {
    return [
      {
        role: "system",
        content: "你是一位擅长拆解任务的执行教练。请把用户的灵感拆解为 3-5 条具体的 Markdown 待办清单（每行以 `- [ ] ` 开头），直奔行动、简明扼要，不要多余客套。"
      },
      { role: "user", content }
    ];
  }
  return [
    {
      role: "system",
      content: "请为下面这条灵感提炼 2 到 4 个简短中文或英文分类标签，格式必须为 `#标签1 #标签2`，只输出空格分隔的 `#标签`，不要输出任何解释或标点。"
    },
    { role: "user", content }
  ];
}
const MOUSE_BUTTON_LABELS = {
  MouseLeft: "鼠标左键",
  MouseRight: "鼠标右键",
  MouseMiddle: "鼠标中键",
  MouseX1: "鼠标侧键1",
  MouseX2: "鼠标侧键2"
};
function formatShortcut(accelerator) {
  if (!accelerator) return "未设置";
  return accelerator.split("+").map((part) => {
    const key = part.trim();
    switch (key.toLowerCase()) {
      case "commandorcontrol":
      case "ctrl":
      case "control":
        return "Ctrl";
      case "alt":
        return "Alt";
      case "shift":
        return "Shift";
      case "meta":
      case "command":
      case "cmd":
      case "win":
        return "Win";
      default:
        return MOUSE_BUTTON_LABELS[key] ?? key;
    }
  }).join(" + ");
}
const scriptRel = /* @__PURE__ */ (function detectScriptRel() {
  const relList = typeof document !== "undefined" && document.createElement("link").relList;
  return relList && relList.supports && relList.supports("modulepreload") ? "modulepreload" : "preload";
})();
const assetsURL = function(dep, importerUrl) {
  return new URL(dep, importerUrl).href;
};
const seen = {};
const __vitePreload = function preload(baseModule, deps, importerUrl) {
  let promise = Promise.resolve();
  if (deps && deps.length > 0) {
    let allSettled2 = function(promises) {
      return Promise.all(
        promises.map(
          (p2) => Promise.resolve(p2).then(
            (value) => ({ status: "fulfilled", value }),
            (reason) => ({ status: "rejected", reason })
          )
        )
      );
    };
    const links = document.getElementsByTagName("link");
    const cspNonceMeta = document.querySelector(
      "meta[property=csp-nonce]"
    );
    const cspNonce = cspNonceMeta?.nonce || cspNonceMeta?.getAttribute("nonce");
    promise = allSettled2(
      deps.map((dep) => {
        dep = assetsURL(dep, importerUrl);
        if (dep in seen) return;
        seen[dep] = true;
        const isCss = dep.endsWith(".css");
        const cssSelector = isCss ? '[rel="stylesheet"]' : "";
        const isBaseRelative = !!importerUrl;
        if (isBaseRelative) {
          for (let i = links.length - 1; i >= 0; i--) {
            const link2 = links[i];
            if (link2.href === dep && (!isCss || link2.rel === "stylesheet")) {
              return;
            }
          }
        } else if (document.querySelector(`link[href="${dep}"]${cssSelector}`)) {
          return;
        }
        const link = document.createElement("link");
        link.rel = isCss ? "stylesheet" : scriptRel;
        if (!isCss) {
          link.as = "script";
        }
        link.crossOrigin = "";
        link.href = dep;
        if (cspNonce) {
          link.setAttribute("nonce", cspNonce);
        }
        document.head.appendChild(link);
        if (isCss) {
          return new Promise((res, rej) => {
            link.addEventListener("load", res);
            link.addEventListener(
              "error",
              () => rej(new Error(`Unable to preload CSS for ${dep}`))
            );
          });
        }
      })
    );
  }
  function handlePreloadError(err) {
    const e = new Event("vite:preloadError", {
      cancelable: true
    });
    e.payload = err;
    window.dispatchEvent(e);
    if (!e.defaultPrevented) {
      throw err;
    }
  }
  return promise.then((res) => {
    for (const item of res || []) {
      if (item.status !== "rejected") continue;
      handlePreloadError(item.reason);
    }
    return baseModule().catch(handlePreloadError);
  });
};
const manifest$e = {
  id: "ai-config",
  name: "AI 模型配置",
  description: "统一管理 OpenAI、DeepSeek、Claude、Ollama 等模型，供所有插件与工具共享调用",
  icon: "🤖",
  category: "ai",
  keywords: ["ai", "llm", "openai", "deepseek", "claude", "ollama", "api", "key", "模型", "配置"],
  component: () => __vitePreload(() => import("./ai-config-6mNcESNH.js"), true ? [] : void 0, import.meta.url)
};
const __vite_glob_0_0 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: manifest$e,
  manifest: manifest$e
}, Symbol.toStringTag, { value: "Module" }));
const manifest$d = {
  id: "idea-vault",
  name: "灵感库",
  description: "沉淀闪念灵感，支持状态流转、色标分类、AI 扩写拆解与 Markdown 导出",
  icon: "💡",
  category: "ai",
  keywords: ["idea", "灵感", "便签", "闪念", "笔记", "ai", "markdown", "待办"],
  component: () => __vitePreload(() => import("./idea-vault-C8lyJdVA.js"), true ? __vite__mapDeps([0,1]) : void 0, import.meta.url)
};
const __vite_glob_0_1 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: manifest$d,
  manifest: manifest$d
}, Symbol.toStringTag, { value: "Module" }));
const manifest$c = {
  id: "prompt-library",
  name: "提示词库",
  description: "沉淀常用的 AI 提示词，一键复制到任意模型",
  icon: "✨",
  category: "ai",
  keywords: ["prompt", "ai", "模板", "提示词", "指令", "收藏"],
  component: () => __vitePreload(() => import("./prompt-library-BTlvPQSZ.js"), true ? __vite__mapDeps([2,3]) : void 0, import.meta.url)
};
const __vite_glob_0_2 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: manifest$c,
  manifest: manifest$c
}, Symbol.toStringTag, { value: "Module" }));
const manifest$b = {
  id: "encoding-converter",
  name: "编码转换",
  description: "Base64、URL、十六进制的双向编解码，纯本地处理",
  icon: "🔐",
  category: "crypto",
  keywords: ["base64", "url", "hex", "encode", "decode", "编码", "解码", "转义"],
  component: () => __vitePreload(() => import("./encoding-converter-BhTkrHbk.js"), true ? __vite__mapDeps([4,3]) : void 0, import.meta.url)
};
const __vite_glob_0_3 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: manifest$b,
  manifest: manifest$b
}, Symbol.toStringTag, { value: "Module" }));
const manifest$a = {
  id: "demo-tool",
  name: "示例工具模板",
  description: "这是一个基础工具骨架模板，演示如何编写独立工具组件",
  icon: "⚡",
  category: "dev",
  keywords: ["demo", "template", "示例", "模板"],
  component: () => __vitePreload(() => import("./demo-tool-B1vBZiw2.js"), true ? [] : void 0, import.meta.url)
};
const __vite_glob_0_4 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: manifest$a,
  manifest: manifest$a
}, Symbol.toStringTag, { value: "Module" }));
const manifest$9 = {
  id: "json-formatter",
  name: "JSON 格式化",
  description: "格式化、压缩并校验 JSON，高亮定位语法错误",
  icon: "{}",
  category: "dev",
  keywords: ["json", "format", "pretty", "minify", "格式化", "压缩", "校验"],
  component: () => __vitePreload(() => import("./json-formatter-Bm-lzs8G.js"), true ? __vite__mapDeps([5,3]) : void 0, import.meta.url)
};
const __vite_glob_0_5 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: manifest$9,
  manifest: manifest$9
}, Symbol.toStringTag, { value: "Module" }));
const manifest$8 = {
  id: "filename-cleaner",
  name: "文件名整理",
  description: "批量清洗文件名：去非法字符、空格转下划线、加序号",
  icon: "📄",
  category: "file",
  keywords: ["filename", "rename", "batch", "文件名", "重命名", "批量"],
  component: () => __vitePreload(() => import("./filename-cleaner-C9oKYC_D.js"), true ? __vite__mapDeps([6,3]) : void 0, import.meta.url)
};
const __vite_glob_0_6 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: manifest$8,
  manifest: manifest$8
}, Symbol.toStringTag, { value: "Module" }));
const manifest$7 = {
  id: "pixel-duel",
  name: "霓虹对决",
  description: "多名英雄可选，四座擂台。单人训练或局域网双人对战，三局两胜",
  category: "game",
  icon: "🎮",
  keywords: ["游戏", "双人", "联机", "格斗", "动漫", "PK", "4399"],
  component: () => __vitePreload(() => import("./pixel-duel-D2n2Taqx.js"), true ? __vite__mapDeps([7,8]) : void 0, import.meta.url)
};
const __vite_glob_0_7 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: manifest$7,
  manifest: manifest$7
}, Symbol.toStringTag, { value: "Module" }));
const manifest$6 = {
  id: "color-converter",
  name: "颜色转换",
  description: "HEX / RGB / HSL 互转，附带取色与明暗色阶",
  icon: "🎨",
  category: "image",
  keywords: ["color", "hex", "rgb", "hsl", "取色", "配色", "颜色"],
  component: () => __vitePreload(() => import("./color-converter-DrjoMrCO.js"), true ? __vite__mapDeps([9,3]) : void 0, import.meta.url)
};
const __vite_glob_0_8 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: manifest$6,
  manifest: manifest$6
}, Symbol.toStringTag, { value: "Module" }));
const manifest$5 = {
  id: "cookie-sync",
  name: "站点 Cookie 同步",
  description: "读取本地浏览器或文本导入指定网站 Cookie，并注入摸鱼浏览器访问",
  icon: "🍪",
  category: "network",
  keywords: ["cookie", "浏览器", "同步", "登录", "chrome", "edge", "firefox", "摸鱼"],
  component: () => __vitePreload(() => import("./cookie-sync-Bf40bs2d.js"), true ? [] : void 0, import.meta.url)
};
const __vite_glob_0_9 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: manifest$5,
  manifest: manifest$5
}, Symbol.toStringTag, { value: "Module" }));
const manifest$4 = {
  id: "moyu-resources",
  name: "摸鱼浏览器",
  description: "伪装成代码编辑器的多站点浏览器，支持老板键与悬停预览",
  icon: "🐟",
  category: "network",
  keywords: ["摸鱼", "浏览器", "站点", "伪装", "老板键", "预览"],
  component: () => __vitePreload(() => import("./moyu-resources-BT01-7UQ.js"), true ? __vite__mapDeps([10,3,11]) : void 0, import.meta.url)
};
const __vite_glob_0_10 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: manifest$4,
  manifest: manifest$4
}, Symbol.toStringTag, { value: "Module" }));
const manifest$3 = {
  id: "desktop-hover-video",
  name: "桌面悬浮视频",
  description: "按快捷键在当前鼠标位置随机播放 TikTok、抖音或哔哩哔哩推荐视频",
  icon: "VID",
  category: "system",
  keywords: ["桌面", "悬浮", "视频", "快捷键", "播放", "浮窗"],
  component: () => __vitePreload(() => import("./desktop-hover-video-DxMKTLPS.js"), true ? [] : void 0, import.meta.url)
};
const __vite_glob_0_11 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: manifest$3,
  manifest: manifest$3
}, Symbol.toStringTag, { value: "Module" }));
const manifest$2 = {
  id: "junk-cleaner",
  name: "垃圾清理",
  description: "清理系统临时文件、AI 模型与推理缓存、AI 编程助手日志及开发冗余文件",
  icon: "CLN",
  category: "system",
  keywords: ["垃圾", "清理", "缓存", "AI", "模型", "临时文件", "磁盘", "释放空间", "cleaner", "HuggingFace", "Ollama"],
  component: () => __vitePreload(() => import("./junk-cleaner-DjwIFrbZ.js"), true ? __vite__mapDeps([12,13]) : void 0, import.meta.url)
};
const __vite_glob_0_12 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: manifest$2,
  manifest: manifest$2
}, Symbol.toStringTag, { value: "Module" }));
const manifest$1 = {
  id: "system-monitor",
  name: "系统监控",
  description: "查看本机硬件配置、资源占用与进程性能",
  icon: "SYS",
  category: "system",
  keywords: ["系统", "监控", "CPU", "内存", "磁盘", "网络", "进程", "硬件"],
  component: () => __vitePreload(() => import("./system-monitor-C_EFLDTr.js"), true ? __vite__mapDeps([14,15]) : void 0, import.meta.url)
};
const __vite_glob_0_13 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: manifest$1,
  manifest: manifest$1
}, Symbol.toStringTag, { value: "Module" }));
const manifest = {
  id: "time-coach",
  name: "工作统计",
  description: "本地静默记录工作与休息时间分布、专注心流分析与 AI 每日复盘/日报生成",
  icon: "TIME",
  category: "system",
  keywords: ["工作", "工作统计", "时间", "账单", "专注", "心流", "AI", "教练", "复盘", "日报", "统计", "防过劳"],
  component: () => __vitePreload(() => import("./time-coach-BVoCjiHd.js"), true ? [] : void 0, import.meta.url)
};
const __vite_glob_0_14 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: manifest,
  manifest
}, Symbol.toStringTag, { value: "Module" }));
const CATEGORIES = [
  { id: "dev", name: "开发工具", icon: "code-bracket" },
  { id: "network", name: "网络工具", icon: "globe-alt" },
  { id: "image", name: "图片工具", icon: "photo" },
  { id: "file", name: "文件工具", icon: "folder" },
  { id: "crypto", name: "加密工具", icon: "lock-closed" },
  { id: "ai", name: "AI 工具", icon: "sparkles" },
  { id: "system", name: "系统工具", icon: "computer-desktop" },
  { id: "game", name: "游戏", icon: "gamepad" }
];
CATEGORIES.map((item) => item.id);
function categoryName(id) {
  return CATEGORIES.find((item) => item.id === id)?.name ?? id;
}
function score(tool, query) {
  const name = tool.name.toLowerCase();
  const id = tool.id.toLowerCase();
  const description = tool.description.toLowerCase();
  const category = categoryName(tool.category).toLowerCase();
  if (name === query) return 120;
  if (name.startsWith(query)) return 100;
  if (name.includes(query)) return 80;
  if (id.includes(query)) return 60;
  if (tool.keywords?.some((keyword) => keyword.toLowerCase().includes(query))) return 55;
  if (category.includes(query)) return 40;
  if (description.includes(query)) return 20;
  return 0;
}
class ToolRegistry {
  tools = /* @__PURE__ */ new Map();
  constructor() {
    this.discoverTools();
  }
  discoverTools() {
    const modules = /* @__PURE__ */ Object.assign({
      "../tools/ai/ai-config/manifest.ts": __vite_glob_0_0,
      "../tools/ai/idea-vault/manifest.ts": __vite_glob_0_1,
      "../tools/ai/prompt-library/manifest.ts": __vite_glob_0_2,
      "../tools/crypto/encoding-converter/manifest.ts": __vite_glob_0_3,
      "../tools/dev/demo-tool/manifest.ts": __vite_glob_0_4,
      "../tools/dev/json-formatter/manifest.ts": __vite_glob_0_5,
      "../tools/file/filename-cleaner/manifest.ts": __vite_glob_0_6,
      "../tools/game/pixel-duel/manifest.ts": __vite_glob_0_7,
      "../tools/image/color-converter/manifest.ts": __vite_glob_0_8,
      "../tools/network/cookie-sync/manifest.ts": __vite_glob_0_9,
      "../tools/network/moyu-resources/manifest.ts": __vite_glob_0_10,
      "../tools/system/desktop-hover-video/manifest.ts": __vite_glob_0_11,
      "../tools/system/junk-cleaner/manifest.ts": __vite_glob_0_12,
      "../tools/system/system-monitor/manifest.ts": __vite_glob_0_13,
      "../tools/system/time-coach/manifest.ts": __vite_glob_0_14
    });
    for (const path in modules) {
      const mod = modules[path];
      const manifest2 = mod.default || mod.manifest;
      if (manifest2 && manifest2.id) {
        this.register(manifest2);
      }
    }
  }
  register(manifest2) {
    this.tools.set(manifest2.id, manifest2);
  }
  get(id) {
    return this.tools.get(id);
  }
  getAll() {
    return Array.from(this.tools.values());
  }
  getByCategory(category) {
    return this.getAll().filter((t) => t.category === category);
  }
  /** 按相关性排序；recent 中的工具优先，其次是最近用过的 */
  search(query, recent = []) {
    const q = query.toLowerCase().trim();
    if (!q) return this.getAll();
    return this.getAll().map((tool) => {
      const base = score(tool, q);
      if (!base) return { tool, total: 0 };
      const recentIndex = recent.indexOf(tool.id);
      const boost = recentIndex === -1 ? 0 : Math.max(0, 10 - recentIndex);
      return { tool, total: base + boost };
    }).filter((item) => item.total > 0).sort((a, b) => b.total - a.total || a.tool.name.localeCompare(b.tool.name)).map((item) => item.tool);
  }
}
const toolRegistry = new ToolRegistry();
const HOVER_VIDEO_SOURCE_IDS = ["tiktok", "douyin", "bilibili"];
const HOVER_VIDEO_SOURCE_NAMES = {
  tiktok: "TikTok",
  douyin: "抖音",
  bilibili: "哔哩哔哩"
};
function createDefaultPreferences() {
  return {
    settings: {
      closeToTray: false,
      restoreSession: true,
      bossKey: "Alt+Q",
      hideKey: "Alt+H",
      summonKey: "CommandOrControl+Shift+K",
      videoSummonKey: "CommandOrControl+Alt+V",
      videoPreviousKey: "CommandOrControl+Up",
      videoNextKey: "CommandOrControl+Down",
      ideaKey: "Alt+I"
    },
    window: { width: 1400, height: 900, maximized: false },
    session: {
      tabs: [],
      activeToolId: null,
      workspace: "home",
      category: null,
      sidebarCollapsed: false,
      collapsedCategories: []
    },
    favorites: [],
    recentTools: [],
    tools: {},
    hoverVideo: {
      enabled: false,
      muted: true,
      sources: [...HOVER_VIDEO_SOURCE_IDS]
    }
  };
}
function mergePreferences(base, patch) {
  return {
    settings: { ...base.settings, ...patch.settings },
    window: { ...base.window, ...patch.window },
    session: { ...base.session, ...patch.session },
    favorites: patch.favorites ?? base.favorites,
    recentTools: patch.recentTools ?? base.recentTools,
    tools: { ...base.tools, ...patch.tools },
    hoverVideo: { ...base.hoverVideo, ...patch.hoverVideo }
  };
}
function mergePatches(base, next) {
  if (!base) return next;
  return {
    settings: { ...base.settings, ...next.settings },
    window: { ...base.window, ...next.window },
    session: { ...base.session, ...next.session },
    favorites: next.favorites ?? base.favorites,
    recentTools: next.recentTools ?? base.recentTools,
    tools: { ...base.tools, ...next.tools },
    hoverVideo: next.hoverVideo || base.hoverVideo ? { ...base.hoverVideo, ...next.hoverVideo } : void 0
  };
}
const FLUSH_DELAY = 250;
const LEGACY_TOOL_IDS = {
  "reference-peek": "moyu-resources"
};
function migrateToolIds(preferences) {
  let changed = false;
  const map = (id) => {
    const next = LEGACY_TOOL_IDS[id];
    if (!next) return id;
    changed = true;
    return next;
  };
  preferences.session.tabs = preferences.session.tabs.map(map);
  if (preferences.session.activeToolId) preferences.session.activeToolId = map(preferences.session.activeToolId);
  preferences.favorites = Array.from(new Set(preferences.favorites.map(map)));
  preferences.recentTools = Array.from(new Set(preferences.recentTools.map(map)));
  for (const [legacyId, nextId] of Object.entries(LEGACY_TOOL_IDS)) {
    const legacyState = preferences.tools[legacyId];
    if (!legacyState) continue;
    if (!preferences.tools[nextId]) preferences.tools[nextId] = legacyState;
    delete preferences.tools[legacyId];
    changed = true;
  }
  return changed;
}
const usePrefsStore = /* @__PURE__ */ defineStore("prefs", () => {
  const state = /* @__PURE__ */ ref(createDefaultPreferences());
  const ready = /* @__PURE__ */ ref(false);
  let pending;
  let timer;
  async function init() {
    try {
      const saved = await window.api?.prefs.get();
      if (saved) {
        const migrated = migrateToolIds(saved);
        state.value = saved;
        if (migrated) {
          pending = mergePatches(pending, {
            session: saved.session,
            favorites: saved.favorites,
            recentTools: saved.recentTools,
            tools: saved.tools
          });
          void flush();
        }
      }
    } catch {
    }
    ready.value = true;
  }
  function patch(next) {
    state.value = mergePreferences(state.value, next);
    pending = mergePatches(pending, next);
    clearTimeout(timer);
    timer = setTimeout(() => {
      void flush();
    }, FLUSH_DELAY);
  }
  async function flush() {
    const next = pending;
    pending = void 0;
    if (!next || !window.api?.prefs) return;
    try {
      const plain = JSON.parse(JSON.stringify(next));
      await window.api.prefs.patch(plain);
    } catch {
    }
  }
  function toolState(toolId) {
    return state.value.tools[toolId];
  }
  function saveToolState(toolId, value) {
    patch({ tools: { [toolId]: value } });
  }
  return { state, ready, init, patch, flush, toolState, saveToolState };
});
let tabCounter = 0;
const MAX_CLOSED = 10;
const useTabStore = /* @__PURE__ */ defineStore("tabs", () => {
  const prefs = usePrefsStore();
  const tabs = /* @__PURE__ */ ref([]);
  const activeTabId = /* @__PURE__ */ ref(null);
  const tabComponents = /* @__PURE__ */ shallowRef(/* @__PURE__ */ new Map());
  const closedStack = [];
  let restoring = false;
  const activeTab = computed(
    () => tabs.value.find((t) => t.id === activeTabId.value) ?? null
  );
  function persist() {
    if (restoring) return;
    prefs.patch({
      session: {
        tabs: tabs.value.map((tab) => tab.toolId),
        activeToolId: activeTab.value?.toolId ?? null
      }
    });
  }
  function openTool(toolId) {
    const existing = tabs.value.find((t) => t.toolId === toolId);
    if (existing) {
      activeTabId.value = existing.id;
      _updateActiveStates();
      persist();
      return;
    }
    const tool = toolRegistry.get(toolId);
    if (!tool) return;
    const tabId = `tab-${++tabCounter}`;
    const tab = {
      id: tabId,
      toolId: tool.id,
      name: tool.name,
      icon: tool.icon,
      isActive: true
    };
    tabComponents.value.set(tabId, /* @__PURE__ */ defineAsyncComponent(tool.component));
    tabs.value.push(tab);
    activeTabId.value = tabId;
    _updateActiveStates();
    persist();
  }
  function closeTab(tabId) {
    const index = tabs.value.findIndex((t) => t.id === tabId);
    if (index === -1) return;
    const [removed] = tabs.value.splice(index, 1);
    tabComponents.value.delete(tabId);
    closedStack.push(removed.toolId);
    if (closedStack.length > MAX_CLOSED) closedStack.shift();
    if (activeTabId.value === tabId) {
      if (tabs.value.length > 0) {
        const newIndex = Math.min(index, tabs.value.length - 1);
        activeTabId.value = tabs.value[newIndex].id;
      } else {
        activeTabId.value = null;
      }
    }
    _updateActiveStates();
    persist();
  }
  function closeOthers(tabId) {
    for (const tab of [...tabs.value]) {
      if (tab.id !== tabId) removeWithoutHistory(tab.id);
    }
    activeTabId.value = tabId;
    _updateActiveStates();
    persist();
  }
  function closeAll() {
    for (const tab of [...tabs.value]) removeWithoutHistory(tab.id);
    activeTabId.value = null;
    _updateActiveStates();
    persist();
  }
  function reopenClosed() {
    const toolId = closedStack.pop();
    if (toolId) openTool(toolId);
  }
  function switchTab(tabId) {
    activeTabId.value = tabId;
    _updateActiveStates();
    persist();
  }
  function reorderTab(tabId, targetIndex) {
    const from = tabs.value.findIndex((t) => t.id === tabId);
    if (from === -1 || from === targetIndex) return;
    const [tab] = tabs.value.splice(from, 1);
    tabs.value.splice(Math.min(Math.max(targetIndex, 0), tabs.value.length), 0, tab);
    persist();
  }
  function restore() {
    const session = prefs.state.session;
    if (!prefs.state.settings.restoreSession || !session.tabs.length) return;
    restoring = true;
    try {
      for (const toolId of session.tabs) openTool(toolId);
      const target = tabs.value.find((tab) => tab.toolId === session.activeToolId);
      if (target) {
        activeTabId.value = target.id;
        _updateActiveStates();
      }
    } finally {
      restoring = false;
    }
    persist();
  }
  function removeWithoutHistory(tabId) {
    const index = tabs.value.findIndex((t) => t.id === tabId);
    if (index === -1) return;
    tabs.value.splice(index, 1);
    tabComponents.value.delete(tabId);
  }
  function _updateActiveStates() {
    tabs.value.forEach((t) => {
      t.isActive = t.id === activeTabId.value;
    });
  }
  function getTabComponent(tabId) {
    return tabComponents.value.get(tabId);
  }
  return {
    tabs,
    activeTabId,
    activeTab,
    openTool,
    closeTab,
    closeOthers,
    closeAll,
    reopenClosed,
    switchTab,
    reorderTab,
    restore,
    getTabComponent
  };
});
const categories = CATEGORIES;
const MAX_RECENT = 20;
const useNavStore = /* @__PURE__ */ defineStore("nav", () => {
  const prefs = usePrefsStore();
  const activeWorkspace = computed(() => prefs.state.session.workspace);
  const activeCategory = computed(() => prefs.state.session.category);
  const sidebarCollapsed = computed(() => prefs.state.session.sidebarCollapsed);
  const favorites = computed(() => new Set(prefs.state.favorites));
  const recentTools = computed(() => prefs.state.recentTools);
  const collapsedCategories = computed(() => new Set(prefs.state.session.collapsedCategories));
  const isHome = computed(() => activeWorkspace.value === "home" && !activeCategory.value);
  const isSettings = computed(() => activeWorkspace.value === "settings");
  function setWorkspace(item) {
    prefs.patch({ session: { workspace: item, category: null } });
  }
  function setCategory(cat) {
    prefs.patch({ session: { workspace: "all", category: cat } });
  }
  function exitSettings() {
    if (isSettings.value) setWorkspace("home");
  }
  function toggleSidebar() {
    prefs.patch({ session: { sidebarCollapsed: !sidebarCollapsed.value } });
  }
  function toggleCategoryCollapse(cat) {
    const current = prefs.state.session.collapsedCategories;
    const next = current.includes(cat) ? current.filter((item) => item !== cat) : [...current, cat];
    prefs.patch({ session: { collapsedCategories: next } });
  }
  function toggleFavorite(toolId) {
    const current = prefs.state.favorites;
    const next = current.includes(toolId) ? current.filter((id) => id !== toolId) : [...current, toolId];
    prefs.patch({ favorites: next });
  }
  function addRecent(toolId) {
    const next = [toolId, ...prefs.state.recentTools.filter((id) => id !== toolId)].slice(0, MAX_RECENT);
    prefs.patch({ recentTools: next });
  }
  return {
    activeWorkspace,
    activeCategory,
    sidebarCollapsed,
    favorites,
    recentTools,
    collapsedCategories,
    isHome,
    isSettings,
    setWorkspace,
    setCategory,
    exitSettings,
    toggleSidebar,
    toggleCategoryCollapse,
    toggleFavorite,
    addRecent
  };
});
const useMoyuStore = /* @__PURE__ */ defineStore("moyu", () => {
  const bossMode = /* @__PURE__ */ ref(false);
  const pendingOpenSiteId = /* @__PURE__ */ ref(null);
  const cookieTargetUrl = /* @__PURE__ */ ref("");
  function toggleBossMode() {
    bossMode.value = !bossMode.value;
  }
  function requestOpenSite(siteId) {
    pendingOpenSiteId.value = siteId;
  }
  return {
    bossMode,
    pendingOpenSiteId,
    cookieTargetUrl,
    toggleBossMode,
    requestOpenSite
  };
});
const STORAGE_KEY = "moyu.background.v1";
const DEFAULT_BACKGROUND_OPACITY = 70;
const DEFAULT_BACKGROUND_BLUR = 12;
function clamp(value, fallback, min, max) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}
const useSettingsStore = /* @__PURE__ */ defineStore("settings", () => {
  const fileName = /* @__PURE__ */ ref("");
  const originalName = /* @__PURE__ */ ref("");
  const imageUrl = /* @__PURE__ */ ref("");
  const opacity = /* @__PURE__ */ ref(DEFAULT_BACKGROUND_OPACITY);
  const blur = /* @__PURE__ */ ref(DEFAULT_BACKGROUND_BLUR);
  const appliedFileName = /* @__PURE__ */ ref("");
  const appliedOriginalName = /* @__PURE__ */ ref("");
  const appliedImageUrl = /* @__PURE__ */ ref("");
  const appliedOpacity = /* @__PURE__ */ ref(DEFAULT_BACKGROUND_OPACITY);
  const appliedBlur = /* @__PURE__ */ ref(DEFAULT_BACKGROUND_BLUR);
  const isLoading = /* @__PURE__ */ ref(false);
  const error = /* @__PURE__ */ ref("");
  let initialized = false;
  const hasBackground = computed(() => Boolean(appliedImageUrl.value));
  const hasDraftBackground = computed(() => Boolean(imageUrl.value));
  const isDirty2 = computed(() => fileName.value !== appliedFileName.value || originalName.value !== appliedOriginalName.value || imageUrl.value !== appliedImageUrl.value || opacity.value !== appliedOpacity.value || blur.value !== appliedBlur.value);
  function persist() {
    const preferences = {
      fileName: appliedFileName.value,
      originalName: appliedOriginalName.value,
      opacity: appliedOpacity.value,
      blur: appliedBlur.value
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      return;
    }
  }
  function restoreDraft() {
    fileName.value = appliedFileName.value;
    originalName.value = appliedOriginalName.value;
    imageUrl.value = appliedImageUrl.value;
    opacity.value = appliedOpacity.value;
    blur.value = appliedBlur.value;
  }
  async function removeStagedFile(fileNameToRemove) {
    if (!fileNameToRemove || fileNameToRemove === appliedFileName.value || !window.api?.background) return;
    await window.api.background.remove(fileNameToRemove).catch(() => void 0);
  }
  async function init() {
    if (initialized) return;
    initialized = true;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        appliedFileName.value = typeof saved.fileName === "string" ? saved.fileName : "";
        appliedOriginalName.value = typeof saved.originalName === "string" ? saved.originalName : "";
        appliedOpacity.value = clamp(saved.opacity, DEFAULT_BACKGROUND_OPACITY, 0, 100);
        appliedBlur.value = clamp(saved.blur, DEFAULT_BACKGROUND_BLUR, 0, 40);
      }
    } catch {
      appliedFileName.value = "";
      appliedOriginalName.value = "";
    }
    if (!appliedFileName.value) {
      restoreDraft();
      return;
    }
    if (!window.api?.background) {
      appliedFileName.value = "";
      appliedOriginalName.value = "";
      restoreDraft();
      persist();
      return;
    }
    isLoading.value = true;
    try {
      const image = await window.api.background.load(appliedFileName.value);
      if (image) {
        appliedImageUrl.value = image.dataUrl;
        appliedOriginalName.value = image.originalName;
      } else {
        appliedFileName.value = "";
        appliedOriginalName.value = "";
        appliedImageUrl.value = "";
        error.value = "之前设置的背景图片已不存在，请重新选择。";
        persist();
      }
    } catch {
      appliedFileName.value = "";
      appliedOriginalName.value = "";
      appliedImageUrl.value = "";
      error.value = "背景图片读取失败，请重新选择。";
      persist();
    } finally {
      isLoading.value = false;
      restoreDraft();
    }
  }
  async function selectBackground() {
    if (!window.api?.background) {
      error.value = "当前环境不支持选择本地图片。";
      return;
    }
    error.value = "";
    isLoading.value = true;
    try {
      const image = await window.api.background.select();
      if (!image) return;
      const previousDraftFileName = fileName.value;
      fileName.value = image.fileName;
      originalName.value = image.originalName;
      imageUrl.value = image.dataUrl;
      if (previousDraftFileName && previousDraftFileName !== image.fileName) {
        await removeStagedFile(previousDraftFileName);
      }
    } catch (selectionError) {
      error.value = selectionError instanceof Error ? selectionError.message : "选择图片失败，请重试。";
    } finally {
      isLoading.value = false;
    }
  }
  function setOpacity(value) {
    opacity.value = clamp(value, DEFAULT_BACKGROUND_OPACITY, 0, 100);
  }
  function setBlur(value) {
    blur.value = clamp(value, DEFAULT_BACKGROUND_BLUR, 0, 40);
  }
  function resetParameters() {
    opacity.value = DEFAULT_BACKGROUND_OPACITY;
    blur.value = DEFAULT_BACKGROUND_BLUR;
  }
  async function removeBackground() {
    const removedFileName = fileName.value;
    fileName.value = "";
    originalName.value = "";
    imageUrl.value = "";
    error.value = "";
    await removeStagedFile(removedFileName);
  }
  async function applyBackground() {
    if (!isDirty2.value || isLoading.value) return;
    const previousFileName = appliedFileName.value;
    appliedFileName.value = fileName.value;
    appliedOriginalName.value = originalName.value;
    appliedImageUrl.value = imageUrl.value;
    appliedOpacity.value = opacity.value;
    appliedBlur.value = blur.value;
    error.value = "";
    persist();
    if (previousFileName && previousFileName !== appliedFileName.value && window.api?.background) {
      await window.api.background.remove(previousFileName).catch(() => void 0);
    }
  }
  async function cancelChanges() {
    if (!isDirty2.value || isLoading.value) return;
    const discardedFileName = fileName.value;
    restoreDraft();
    error.value = "";
    await removeStagedFile(discardedFileName);
  }
  return {
    fileName,
    originalName,
    imageUrl,
    opacity,
    blur,
    appliedFileName,
    appliedOriginalName,
    appliedImageUrl,
    appliedOpacity,
    appliedBlur,
    isLoading,
    error,
    hasBackground,
    hasDraftBackground,
    isDirty: isDirty2,
    init,
    selectBackground,
    setOpacity,
    setBlur,
    resetParameters,
    removeBackground,
    applyBackground,
    cancelChanges
  };
});
const SOURCE_STORAGE_KEY = "moyu.background.source.v1";
const EMPTY_STATE = {
  discovery: {
    steamPath: null,
    libraryPaths: [],
    workshopPath: null,
    wallpaperEngineExe: null,
    source: "none"
  },
  items: [],
  favorites: [],
  activeId: null,
  userProperties: {},
  playback: {
    muted: true,
    volume: 30,
    paused: false,
    fit: "cover",
    pauseOnMinimize: true,
    cropX: 50,
    cropY: 50,
    cropZoom: 100,
    opacity: 85,
    blur: 0
  },
  lastScannedAt: null
};
function loadSavedSourceMode() {
  try {
    const raw = localStorage.getItem(SOURCE_STORAGE_KEY);
    return raw === "workshop" ? "workshop" : "image";
  } catch {
    return "image";
  }
}
const useWallpaperStore = /* @__PURE__ */ defineStore("wallpaper", () => {
  const sourceMode = /* @__PURE__ */ ref(loadSavedSourceMode());
  const state = /* @__PURE__ */ ref(EMPTY_STATE);
  const isScanning = /* @__PURE__ */ ref(false);
  const error = /* @__PURE__ */ ref("");
  const sceneNotice = /* @__PURE__ */ ref("");
  const minimizedPaused = /* @__PURE__ */ ref(false);
  const webPreloadUrl = /* @__PURE__ */ ref("");
  let initialized = false;
  let unsubscribeState = null;
  let unsubscribeCommand = null;
  const activeItem = computed(() => {
    if (!state.value.activeId) return null;
    return state.value.items.find((item) => item.id === state.value.activeId) ?? null;
  });
  const effectivePaused = computed(
    () => state.value.playback.paused || minimizedPaused.value
  );
  const hasWorkshopBackground = computed(
    () => sourceMode.value === "workshop" && Boolean(activeItem.value)
  );
  const activeUserProperties = computed(() => {
    const item = activeItem.value;
    if (!item) return {};
    const saved = state.value.userProperties[item.id] ?? {};
    const merged = {};
    for (const [key, prop] of Object.entries(item.properties)) {
      merged[key] = { value: key in saved ? saved[key] : prop.value };
    }
    return merged;
  });
  function setSourceMode(mode) {
    sourceMode.value = mode;
    try {
      localStorage.setItem(SOURCE_STORAGE_KEY, mode);
    } catch {
    }
    if (mode !== "workshop") {
      void window.api?.wallpaper?.stopScene().catch(() => void 0);
      sceneNotice.value = "";
    }
  }
  async function init() {
    if (initialized) return;
    initialized = true;
    const api = window.api?.wallpaper;
    if (!api) {
      error.value = "壁纸底层接口未就绪，请重启应用或重新运行 npm run dev 以加载最新主进程代码。";
      return;
    }
    try {
      state.value = await api.getState();
      const preloadPath = await api.getWebPreloadPath();
      if (preloadPath) {
        const normalized = preloadPath.replace(/\\/g, "/");
        webPreloadUrl.value = normalized.startsWith("/") ? `file://${normalized}` : `file:///${normalized}`;
      }
    } catch {
    }
    unsubscribeState = api.onStateChanged((next) => {
      const prevPlayback = state.value.playback;
      state.value = {
        ...next,
        playback: {
          ...prevPlayback,
          ...next.playback
        }
      };
    });
    unsubscribeCommand = api.onPlaybackCommand((cmd) => {
      minimizedPaused.value = cmd.paused;
    });
  }
  async function scan() {
    const api = window.api?.wallpaper;
    if (!api) {
      error.value = "壁纸底层接口未就绪，请重启应用或重新运行 npm run dev 以加载最新主进程代码。";
      return;
    }
    if (isScanning.value) return;
    error.value = "";
    isScanning.value = true;
    try {
      state.value = await api.scan();
    } catch (err) {
      error.value = err instanceof Error ? err.message : "扫描创意工坊目录失败";
    } finally {
      isScanning.value = false;
    }
  }
  async function selectWorkshopDir() {
    const api = window.api?.wallpaper;
    if (!api) {
      error.value = "壁纸底层接口未就绪，请重启应用或重新运行 npm run dev 以加载最新主进程代码。";
      return;
    }
    if (isScanning.value) return;
    error.value = "";
    isScanning.value = true;
    try {
      const next = await api.selectWorkshopDir();
      if (next) state.value = next;
    } catch (err) {
      error.value = err instanceof Error ? err.message : "选择目录失败";
    } finally {
      isScanning.value = false;
    }
  }
  async function applyWallpaper(id) {
    const api = window.api?.wallpaper;
    if (!api) {
      error.value = "壁纸底层接口未就绪，请重启应用或重新运行 npm run dev 以加载最新主进程代码。";
      return;
    }
    error.value = "";
    sceneNotice.value = "";
    try {
      state.value = await api.setActive(id);
      setSourceMode("workshop");
      const item = state.value.items.find((entry) => entry.id === id);
      if (item?.type === "scene") {
        const res = await api.launchScene(id);
        if (res.error) sceneNotice.value = res.error;
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : "应用壁纸失败";
    }
  }
  async function clearWallpaper() {
    const api = window.api?.wallpaper;
    if (!api) {
      error.value = "壁纸底层接口未就绪，请重启应用或重新运行 npm run dev 以加载最新主进程代码。";
      return;
    }
    error.value = "";
    sceneNotice.value = "";
    try {
      state.value = await api.setActive(null);
    } catch (err) {
      error.value = err instanceof Error ? err.message : "取消壁纸失败";
    }
  }
  async function toggleFavorite(id) {
    const api = window.api?.wallpaper;
    if (!api) {
      error.value = "壁纸底层接口未就绪，请重启应用或重新运行 npm run dev 以加载最新主进程代码。";
      return;
    }
    try {
      state.value = await api.toggleFavorite(id);
    } catch {
    }
  }
  async function updatePlayback(patch) {
    state.value = {
      ...state.value,
      playback: { ...state.value.playback, ...patch }
    };
    const api = window.api?.wallpaper;
    if (!api) {
      error.value = "壁纸底层接口未就绪，请重启应用或重新运行 npm run dev 以加载最新主进程代码。";
      return;
    }
    try {
      const next = await api.updatePlayback(patch);
      state.value = {
        ...next,
        playback: {
          ...state.value.playback,
          ...next.playback,
          ...patch
        }
      };
    } catch {
    }
  }
  async function setUserProperty(wallpaperId, key, value) {
    const api = window.api?.wallpaper;
    if (!api) {
      error.value = "壁纸底层接口未就绪，请重启应用或重新运行 npm run dev 以加载最新主进程代码。";
      return;
    }
    try {
      state.value = await api.setUserProperty(wallpaperId, key, value);
    } catch {
    }
  }
  function dispose() {
    unsubscribeState?.();
    unsubscribeCommand?.();
    unsubscribeState = null;
    unsubscribeCommand = null;
  }
  return {
    sourceMode,
    state,
    isScanning,
    error,
    sceneNotice,
    webPreloadUrl,
    activeItem,
    effectivePaused,
    hasWorkshopBackground,
    activeUserProperties,
    setSourceMode,
    init,
    scan,
    selectWorkshopDir,
    applyWallpaper,
    clearWallpaper,
    toggleFavorite,
    updatePlayback,
    setUserProperty,
    dispose
  };
});
const useAiStore = /* @__PURE__ */ defineStore("ai", () => {
  const config = /* @__PURE__ */ ref({ defaultProfileId: null, profiles: [] });
  const ready = /* @__PURE__ */ ref(false);
  const loading = /* @__PURE__ */ ref(false);
  const profiles = computed(() => config.value.profiles);
  const enabledProfiles = computed(() => config.value.profiles.filter((item) => item.enabled));
  const defaultProfileId = computed(() => config.value.defaultProfileId);
  const defaultProfile = computed(() => {
    const id = config.value.defaultProfileId;
    if (id) {
      const matched = config.value.profiles.find((item) => item.id === id && item.enabled);
      if (matched) return matched;
    }
    return enabledProfiles.value[0] ?? null;
  });
  const isConfigured = computed(() => Boolean(defaultProfile.value));
  async function init() {
    if (ready.value || !window.api?.ai) {
      ready.value = true;
      return;
    }
    loading.value = true;
    try {
      config.value = await window.api.ai.getConfig();
    } catch {
    } finally {
      loading.value = false;
      ready.value = true;
    }
  }
  async function refresh() {
    if (!window.api?.ai) return;
    config.value = await window.api.ai.getConfig();
  }
  async function saveProfile(input) {
    if (!window.api?.ai) throw new Error("AI 接口未就绪");
    config.value = await window.api.ai.saveProfile(input);
    return config.value;
  }
  async function deleteProfile(id) {
    if (!window.api?.ai) throw new Error("AI 接口未就绪");
    config.value = await window.api.ai.deleteProfile(id);
    return config.value;
  }
  async function setDefault(id) {
    if (!window.api?.ai) throw new Error("AI 接口未就绪");
    config.value = await window.api.ai.setDefault(id);
    return config.value;
  }
  async function testConnection(input) {
    if (!window.api?.ai) {
      return { ok: false, latencyMs: 0, message: "AI 接口未就绪" };
    }
    return window.api.ai.testConnection(input);
  }
  async function listModels(input) {
    if (typeof window.api?.ai?.listModels !== "function") {
      return { ok: false, models: [], message: "AI 模型列表接口未就绪，请重启应用窗口后重试" };
    }
    return window.api.ai.listModels(input);
  }
  return {
    config,
    profiles,
    enabledProfiles,
    defaultProfileId,
    defaultProfile,
    isConfigured,
    ready,
    loading,
    init,
    refresh,
    saveProfile,
    deleteProfile,
    setDefault,
    testConnection,
    listModels
  };
});
function createIdleUpdateState(currentVersion = "") {
  return {
    phase: "idle",
    currentVersion,
    latestVersion: null,
    releaseNotes: null,
    releaseDate: null,
    progress: 0,
    bytesPerSecond: 0,
    transferred: 0,
    total: 0,
    message: null,
    checkedAt: null,
    auto: false
  };
}
const useUpdateStore = /* @__PURE__ */ defineStore("update", () => {
  const state = /* @__PURE__ */ ref(createIdleUpdateState());
  const ready = /* @__PURE__ */ ref(false);
  let unsubscribe = null;
  const busy = computed(
    () => ["checking", "downloading", "installing"].includes(state.value.phase)
  );
  const hasUpdate = computed(
    () => ["available", "downloading", "downloaded"].includes(state.value.phase)
  );
  const disabled = computed(() => state.value.phase === "disabled");
  const downloadPercent = computed(() => Math.min(100, Math.max(0, Math.round(state.value.progress))));
  async function init() {
    if (ready.value) return;
    const api = window.api?.update;
    if (!api) {
      ready.value = true;
      return;
    }
    unsubscribe = api.onState((next) => {
      state.value = next;
    });
    try {
      state.value = await api.getState();
    } catch {
    }
    ready.value = true;
  }
  async function check() {
    const api = window.api?.update;
    if (!api) return;
    try {
      state.value = await api.check();
    } catch {
    }
  }
  async function download() {
    const api = window.api?.update;
    if (!api) return;
    try {
      state.value = await api.download();
    } catch {
    }
  }
  async function install() {
    const api = window.api?.update;
    if (!api) return { ok: false, error: "更新服务未就绪" };
    const prefs = usePrefsStore();
    try {
      await prefs.flush();
    } catch {
    }
    try {
      const result = await api.install();
      if (!result.ok) state.value = await api.getState();
      return result;
    } catch {
      return { ok: true };
    }
  }
  function dispose() {
    unsubscribe?.();
    unsubscribe = null;
  }
  return { state, ready, busy, hasUpdate, disabled, downloadPercent, init, check, download, install, dispose };
});
const FALLBACK_STORAGE_KEY = "moyu:ideas";
function sortIdeas(list) {
  return [...list].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.createdAt - a.createdAt;
  });
}
function normalizeFallbackItem(item) {
  if (!item || typeof item !== "object") return null;
  const record = item;
  if (typeof record.id !== "string" || typeof record.content !== "string") return null;
  const content = record.content.trim();
  if (!content) return null;
  return {
    id: record.id,
    content,
    tags: Array.isArray(record.tags) ? record.tags : extractIdeaTags(content),
    pinned: Boolean(record.pinned),
    status: record.status ?? "spark",
    color: record.color ?? "default",
    ...typeof record.aiNote === "string" && record.aiNote.trim() ? { aiNote: record.aiNote.trim() } : {},
    createdAt: typeof record.createdAt === "number" ? record.createdAt : Date.now(),
    updatedAt: typeof record.updatedAt === "number" ? record.updatedAt : Date.now()
  };
}
function readFallbackIdeas() {
  try {
    const raw = localStorage.getItem(FALLBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const normalized = [];
    for (const entry of parsed) {
      const item = normalizeFallbackItem(entry);
      if (item) normalized.push(item);
    }
    return sortIdeas(normalized);
  } catch {
    return [];
  }
}
function writeFallbackIdeas(items) {
  try {
    localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(items));
  } catch {
  }
}
const useIdeaStore = /* @__PURE__ */ defineStore("idea", () => {
  const items = /* @__PURE__ */ ref([]);
  const loaded = /* @__PURE__ */ ref(false);
  const loading = /* @__PURE__ */ ref(false);
  const searchQuery = /* @__PURE__ */ ref("");
  const activeTag = /* @__PURE__ */ ref(null);
  const activeStatus = /* @__PURE__ */ ref("all");
  const activeColor = /* @__PURE__ */ ref("all");
  let subscribed = false;
  const count = computed(() => items.value.length);
  const statusCounts = computed(() => {
    const counts = {
      all: 0,
      spark: 0,
      active: 0,
      done: 0,
      archived: 0
    };
    for (const item of items.value) {
      counts[item.status] += 1;
      if (item.status !== "archived") {
        counts.all += 1;
      }
    }
    return counts;
  });
  const allTags = computed(() => {
    const freq = /* @__PURE__ */ new Map();
    for (const item of items.value) {
      for (const tag of item.tags) {
        freq.set(tag, (freq.get(tag) ?? 0) + 1);
      }
    }
    return [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag]) => tag);
  });
  const filteredItems = computed(() => {
    const query = searchQuery.value.trim().toLowerCase();
    const tag = activeTag.value;
    const status = activeStatus.value;
    const color = activeColor.value;
    return items.value.filter((item) => {
      if (status === "all") {
        if (item.status === "archived") return false;
      } else if (item.status !== status) {
        return false;
      }
      if (color !== "all" && item.color !== color) return false;
      if (tag && !item.tags.includes(tag)) return false;
      if (!query) return true;
      return item.content.toLowerCase().includes(query) || item.tags.some((t) => t.toLowerCase().includes(query)) || Boolean(item.aiNote?.toLowerCase().includes(query));
    });
  });
  async function init() {
    if (!subscribed && window.api?.idea) {
      subscribed = true;
      window.api.idea.onChanged((nextItems) => {
        items.value = sortIdeas(nextItems);
        loaded.value = true;
      });
    }
    if (loaded.value || loading.value) return;
    loading.value = true;
    try {
      if (window.api?.idea) {
        items.value = sortIdeas(await window.api.idea.list());
      } else {
        items.value = readFallbackIdeas();
      }
      loaded.value = true;
    } finally {
      loading.value = false;
    }
  }
  async function addIdea(rawContent, options) {
    const content = rawContent.trim();
    if (!content) return null;
    if (window.api?.idea) {
      const created2 = await window.api.idea.add({
        content,
        status: options?.status,
        color: options?.color
      });
      if (!items.value.some((item) => item.id === created2.id)) {
        items.value = sortIdeas([created2, ...items.value]);
      }
      loaded.value = true;
      return created2;
    }
    const now = Date.now();
    const created = {
      id: crypto.randomUUID?.() ?? `${now}-${Math.random().toString(36).slice(2)}`,
      content,
      tags: extractIdeaTags(content),
      pinned: false,
      status: options?.status ?? "spark",
      color: options?.color ?? "default",
      createdAt: now,
      updatedAt: now
    };
    items.value = sortIdeas([created, ...items.value]);
    writeFallbackIdeas(items.value);
    loaded.value = true;
    return created;
  }
  async function updateIdea(patch) {
    if (window.api?.idea) {
      const updated = await window.api.idea.update(patch);
      if (!updated) return null;
      items.value = sortIdeas(items.value.map((item) => item.id === patch.id ? updated : item));
      return updated;
    }
    let result = null;
    items.value = sortIdeas(
      items.value.map((item) => {
        if (item.id !== patch.id) return item;
        const nextContent = typeof patch.content === "string" && patch.content.trim() ? patch.content.trim() : item.content;
        const nextAiNote = typeof patch.aiNote === "string" ? patch.aiNote.trim() || void 0 : item.aiNote;
        result = {
          ...item,
          content: nextContent,
          tags: extractIdeaTags(nextContent),
          pinned: typeof patch.pinned === "boolean" ? patch.pinned : item.pinned,
          status: patch.status ?? item.status,
          color: patch.color ?? item.color,
          ...nextAiNote ? { aiNote: nextAiNote } : {},
          updatedAt: Date.now()
        };
        return result;
      })
    );
    writeFallbackIdeas(items.value);
    return result;
  }
  async function togglePin(id) {
    const target = items.value.find((item) => item.id === id);
    if (!target) return;
    await updateIdea({ id, pinned: !target.pinned });
  }
  async function removeIdea(id) {
    if (window.api?.idea) {
      const removed = await window.api.idea.delete(id);
      if (!removed) return;
    }
    items.value = items.value.filter((item) => item.id !== id);
    if (activeTag.value && !items.value.some((item) => item.tags.includes(activeTag.value))) {
      activeTag.value = null;
    }
    if (!window.api?.idea) {
      writeFallbackIdeas(items.value);
    }
  }
  async function captureFromClipboard(options) {
    let text = "";
    try {
      if (window.api?.idea) {
        text = await window.api.idea.readClipboardText();
      } else if (navigator.clipboard?.readText) {
        text = await navigator.clipboard.readText();
      }
    } catch {
      return { ok: false };
    }
    const trimmed = text.trim();
    if (!trimmed) return { ok: false, empty: true };
    const item = await addIdea(trimmed, options);
    return item ? { ok: true, item } : { ok: false };
  }
  function setActiveTag(tag) {
    activeTag.value = activeTag.value === tag ? null : tag;
  }
  function setActiveStatus(status) {
    activeStatus.value = status;
  }
  function setActiveColor(color) {
    activeColor.value = activeColor.value === color ? "all" : color;
  }
  return {
    items,
    loaded,
    loading,
    searchQuery,
    activeTag,
    activeStatus,
    activeColor,
    count,
    statusCounts,
    allTags,
    filteredItems,
    init,
    addIdea,
    updateIdea,
    togglePin,
    removeIdea,
    captureFromClipboard,
    setActiveTag,
    setActiveStatus,
    setActiveColor
  };
});
const _hoisted_1$e = {
  class: "relative flex items-center",
  style: { "-webkit-app-region": "no-drag" }
};
const _hoisted_2$c = {
  type: "button",
  popovertarget: "idea-vault-popover",
  class: "idea-vault-trigger flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors hover:bg-white/[0.08]",
  style: { "color": "var(--color-text-secondary)" },
  title: "灵感库 (Ctrl+Shift+I)"
};
const _hoisted_3$c = {
  class: "h-3.5 w-3.5 shrink-0",
  style: { "color": "var(--color-accent-hover)" },
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "1.8",
  viewBox: "0 0 24 24"
};
const _hoisted_4$b = {
  key: 0,
  class: "inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none",
  style: { "background": "var(--color-bg-overlay)", "color": "var(--color-text-secondary)" }
};
const _hoisted_5$a = {
  class: "flex shrink-0 items-center justify-between border-b px-3.5 py-2.5",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_6$9 = { class: "flex items-center gap-2" };
const _hoisted_7$9 = {
  class: "rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none",
  style: { "background": "var(--color-bg-overlay)", "color": "var(--color-text-secondary)" }
};
const _hoisted_8$7 = { class: "flex items-center gap-1" };
const _hoisted_9$6 = ["title"];
const _hoisted_10$6 = { class: "mt-2 flex items-center justify-between gap-2" };
const _hoisted_11$6 = {
  class: "text-[11px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_12$6 = ["disabled"];
const _hoisted_13$6 = {
  key: 0,
  class: "shrink-0 space-y-2 border-b px-3.5 py-2.5",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_14$6 = { class: "relative flex items-center" };
const _hoisted_15$5 = {
  class: "pointer-events-none absolute left-2.5 h-3.5 w-3.5",
  style: { "color": "var(--color-text-secondary)" },
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "2",
  viewBox: "0 0 24 24"
};
const _hoisted_16$5 = {
  key: 0,
  class: "flex items-center gap-1.5 overflow-x-auto pb-0.5"
};
const _hoisted_17$5 = ["onClick"];
const _hoisted_18$5 = { class: "flex-1 overflow-y-auto px-3 py-2.5 space-y-2" };
const _hoisted_19$5 = {
  key: 0,
  class: "rounded-xl border border-dashed px-4 py-8 text-center",
  style: { "border-color": "var(--color-border-default)" }
};
const _hoisted_20$5 = {
  class: "text-xs font-medium",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_21$5 = {
  class: "mt-1 text-[11px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_22$5 = ["title", "onClick"];
const _hoisted_23$4 = {
  key: 0,
  class: "mt-1.5 flex flex-wrap gap-1"
};
const _hoisted_24$4 = ["onClick"];
const _hoisted_25$4 = { class: "mt-2 flex items-center justify-between gap-2" };
const _hoisted_26$4 = { class: "flex items-center gap-1.5" };
const _hoisted_27$4 = {
  class: "text-[11px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_28$4 = { class: "flex items-center gap-1 opacity-75 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100" };
const _hoisted_29$4 = ["title", "onClick"];
const _hoisted_30$4 = {
  key: 0,
  style: { "color": "var(--color-success)" }
};
const _hoisted_31$4 = {
  key: 1,
  class: "h-3.5 w-3.5",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "1.8",
  viewBox: "0 0 24 24"
};
const _hoisted_32$4 = ["title", "aria-label", "onClick"];
const _hoisted_33$4 = ["onClick"];
const _sfc_main$e = /* @__PURE__ */ defineComponent({
  __name: "IdeaVaultPopover",
  setup(__props) {
    const ideaStore = useIdeaStore();
    const prefsStore = usePrefsStore();
    const tabStore = useTabStore();
    const navStore = useNavStore();
    const popoverRef = /* @__PURE__ */ ref(null);
    const formRef = /* @__PURE__ */ ref(null);
    const textareaRef = /* @__PURE__ */ ref(null);
    const draft = /* @__PURE__ */ ref("");
    const submitting = /* @__PURE__ */ ref(false);
    const copiedId = /* @__PURE__ */ ref(null);
    const expandedIds = /* @__PURE__ */ ref(/* @__PURE__ */ new Set());
    let copyTimer = null;
    const canSubmit = computed(() => draft.value.trim().length > 0 && !submitting.value);
    const globalShortcutLabel = computed(() => {
      const key = prefsStore.state.settings.ideaKey;
      return key ? formatShortcut(key) : "Alt + I";
    });
    function isExpanded(id) {
      return expandedIds.value.has(id);
    }
    function toggleExpand(id) {
      const next = new Set(expandedIds.value);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      expandedIds.value = next;
    }
    async function handleSubmit() {
      const content = draft.value.trim();
      if (!content || submitting.value) return;
      submitting.value = true;
      try {
        await ideaStore.addIdea(content);
        draft.value = "";
        await nextTick();
        textareaRef.value?.focus();
      } finally {
        submitting.value = false;
      }
    }
    function handleTextareaKeydown(event) {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        if (event.isComposing || event.keyCode === 229) return;
        formRef.value?.requestSubmit();
      }
    }
    async function copyIdea(id, content) {
      try {
        await navigator.clipboard.writeText(content);
        copiedId.value = id;
        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          if (copiedId.value === id) copiedId.value = null;
        }, 1500);
      } catch {
      }
    }
    function closePopover() {
      popoverRef.value?.hidePopover?.();
    }
    function openQuickWindow() {
      closePopover();
      void window.api?.idea.openQuickWindow();
    }
    function openFullVault() {
      closePopover();
      navStore.exitSettings();
      tabStore.openTool("idea-vault");
    }
    function handlePopoverToggle(event) {
      const toggleEvent = event;
      if (toggleEvent.newState === "open") {
        void ideaStore.init();
        void nextTick(() => {
          textareaRef.value?.focus();
        });
      }
    }
    function handleWindowKeydown(event) {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && !event.altKey) {
        if (event.key.toLowerCase() === "i") {
          event.preventDefault();
          popoverRef.value?.togglePopover?.();
        }
      }
    }
    onMounted(() => {
      void ideaStore.init();
      window.addEventListener("keydown", handleWindowKeydown);
    });
    onBeforeUnmount(() => {
      window.removeEventListener("keydown", handleWindowKeydown);
      if (copyTimer) clearTimeout(copyTimer);
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$e, [
        createBaseVNode("button", _hoisted_2$c, [
          (openBlock(), createElementBlock("svg", _hoisted_3$c, [..._cache[2] || (_cache[2] = [
            createBaseVNode("path", {
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
              d: "M12 18v-5.25m0 0a6.01 6.01 0 0 0 1.5-.189m-1.5.189a6.01 6.01 0 0 1-1.5-.189m3.75 7.478a12.06 12.06 0 0 1-4.5 0m3.75 2.383a14.406 14.406 0 0 1-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 1 0-7.517 0c.85.493 1.509 1.333 1.509 2.316V18"
            }, null, -1)
          ])])),
          _cache[3] || (_cache[3] = createBaseVNode("span", null, "灵感", -1)),
          unref(ideaStore).count > 0 ? (openBlock(), createElementBlock("span", _hoisted_4$b, toDisplayString(unref(ideaStore).count), 1)) : createCommentVNode("", true)
        ]),
        createBaseVNode("div", {
          id: "idea-vault-popover",
          ref_key: "popoverRef",
          ref: popoverRef,
          popover: "auto",
          class: "idea-vault-panel flex flex-col overflow-hidden text-left select-none",
          onToggle: handlePopoverToggle
        }, [
          createBaseVNode("div", _hoisted_5$a, [
            createBaseVNode("div", _hoisted_6$9, [
              _cache[4] || (_cache[4] = createBaseVNode("span", {
                class: "text-xs font-semibold",
                style: { "color": "var(--color-text-primary)" }
              }, "灵感库", -1)),
              createBaseVNode("span", _hoisted_7$9, toDisplayString(unref(ideaStore).count), 1)
            ]),
            createBaseVNode("div", _hoisted_8$7, [
              createBaseVNode("button", {
                type: "button",
                class: "flex h-6 items-center rounded-md px-1.5 text-[11px] transition-colors hover:bg-white/[0.08]",
                style: { "color": "var(--color-text-secondary)" },
                title: "在工作区打开完整灵感库",
                onClick: openFullVault
              }, [..._cache[5] || (_cache[5] = [
                createBaseVNode("span", null, "完整库", -1)
              ])]),
              createBaseVNode("button", {
                type: "button",
                class: "flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] transition-colors hover:bg-white/[0.08]",
                style: { "color": "var(--color-text-secondary)" },
                title: `打开独立浮窗 (${globalShortcutLabel.value})`,
                onClick: openQuickWindow
              }, [..._cache[6] || (_cache[6] = [
                createBaseVNode("svg", {
                  class: "h-3 w-3",
                  fill: "none",
                  stroke: "currentColor",
                  "stroke-width": "1.8",
                  viewBox: "0 0 24 24"
                }, [
                  createBaseVNode("path", {
                    "stroke-linecap": "round",
                    "stroke-linejoin": "round",
                    d: "M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
                  })
                ], -1),
                createBaseVNode("span", null, "独立浮窗", -1)
              ])], 8, _hoisted_9$6),
              createBaseVNode("button", {
                type: "button",
                class: "flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-white/[0.08]",
                style: { "color": "var(--color-text-secondary)" },
                title: "关闭 (Esc)",
                "aria-label": "关闭灵感库",
                onClick: closePopover
              }, [..._cache[7] || (_cache[7] = [
                createBaseVNode("svg", {
                  class: "h-3.5 w-3.5",
                  fill: "none",
                  stroke: "currentColor",
                  "stroke-width": "2",
                  viewBox: "0 0 24 24"
                }, [
                  createBaseVNode("path", {
                    "stroke-linecap": "round",
                    d: "m6 6 12 12M6 18 18 6"
                  })
                ], -1)
              ])])
            ])
          ]),
          createBaseVNode("form", {
            ref_key: "formRef",
            ref: formRef,
            class: "shrink-0 border-b px-3.5 py-3",
            style: { "border-color": "var(--color-border-muted)" },
            onSubmit: withModifiers(handleSubmit, ["prevent"])
          }, [
            _cache[8] || (_cache[8] = createBaseVNode("label", {
              for: "idea-capture-input",
              class: "sr-only"
            }, "记录新灵感", -1)),
            withDirectives(createBaseVNode("textarea", {
              id: "idea-capture-input",
              ref_key: "textareaRef",
              ref: textareaRef,
              "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => draft.value = $event),
              class: "idea-capture-textarea select-text rounded-lg border px-2.5 py-2 text-xs leading-relaxed outline-none transition-colors",
              style: { "background": "var(--control-bg)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
              placeholder: "记下闪现的想法… 支持 #标签，Enter 保存",
              onKeydown: handleTextareaKeydown
            }, null, 544), [
              [vModelText, draft.value]
            ]),
            createBaseVNode("div", _hoisted_10$6, [
              createBaseVNode("span", _hoisted_11$6, " Shift+Enter 换行 · 全局 " + toDisplayString(globalShortcutLabel.value), 1),
              createBaseVNode("button", {
                type: "submit",
                disabled: !canSubmit.value,
                class: "h-7 shrink-0 rounded-lg px-3 text-xs font-medium text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40",
                style: { "background": "var(--color-accent)" }
              }, toDisplayString(submitting.value ? "保存中…" : "记录"), 9, _hoisted_12$6)
            ])
          ], 544),
          unref(ideaStore).count > 0 ? (openBlock(), createElementBlock("div", _hoisted_13$6, [
            createBaseVNode("div", _hoisted_14$6, [
              _cache[10] || (_cache[10] = createBaseVNode("label", {
                for: "idea-search-input",
                class: "sr-only"
              }, "搜索灵感", -1)),
              (openBlock(), createElementBlock("svg", _hoisted_15$5, [..._cache[9] || (_cache[9] = [
                createBaseVNode("path", {
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  d: "m21 21-4.35-4.35m0 0A7.5 7.5 0 1 0 6.04 6.04a7.5 7.5 0 0 0 10.61 10.61Z"
                }, null, -1)
              ])])),
              withDirectives(createBaseVNode("input", {
                id: "idea-search-input",
                "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => unref(ideaStore).searchQuery = $event),
                type: "search",
                class: "h-7 w-full select-text rounded-lg border pl-8 pr-2.5 text-xs outline-none transition-colors",
                style: { "background": "var(--control-bg)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                placeholder: "搜索灵感或 #标签…"
              }, null, 512), [
                [vModelText, unref(ideaStore).searchQuery]
              ])
            ]),
            unref(ideaStore).allTags.length > 0 ? (openBlock(), createElementBlock("div", _hoisted_16$5, [
              (openBlock(true), createElementBlock(Fragment, null, renderList(unref(ideaStore).allTags, (tag) => {
                return openBlock(), createElementBlock("button", {
                  key: tag,
                  type: "button",
                  class: "h-6 shrink-0 rounded-md border px-2 text-[11px] font-medium transition-colors",
                  style: normalizeStyle({
                    background: unref(ideaStore).activeTag === tag ? "var(--color-accent-muted)" : "var(--control-bg)",
                    borderColor: unref(ideaStore).activeTag === tag ? "var(--color-accent)" : "var(--color-border-default)",
                    color: unref(ideaStore).activeTag === tag ? "var(--color-text-primary)" : "var(--color-text-secondary)"
                  }),
                  onClick: ($event) => unref(ideaStore).setActiveTag(tag)
                }, " #" + toDisplayString(tag), 13, _hoisted_17$5);
              }), 128))
            ])) : createCommentVNode("", true)
          ])) : createCommentVNode("", true),
          createBaseVNode("div", _hoisted_18$5, [
            unref(ideaStore).filteredItems.length === 0 ? (openBlock(), createElementBlock("div", _hoisted_19$5, [
              createBaseVNode("p", _hoisted_20$5, toDisplayString(unref(ideaStore).count === 0 ? "还没有记下任何灵感" : "没有匹配的灵感"), 1),
              createBaseVNode("p", _hoisted_21$5, toDisplayString(unref(ideaStore).count === 0 ? "在上方输入想法并按 Enter，即可随时沉淀。" : "试试更换关键词或取消标签筛选。"), 1)
            ])) : createCommentVNode("", true),
            (openBlock(true), createElementBlock(Fragment, null, renderList(unref(ideaStore).filteredItems, (item) => {
              return openBlock(), createElementBlock("article", {
                key: item.id,
                class: "group relative rounded-xl border p-2.5 transition-colors hover:border-indigo-500/40",
                style: normalizeStyle({
                  background: "var(--control-bg)",
                  borderColor: item.pinned ? "rgba(99, 102, 241, 0.4)" : "var(--color-border-muted)",
                  borderLeftWidth: "3px",
                  borderLeftColor: item.pinned ? "var(--color-accent)" : unref(getIdeaColorMeta)(item.color).border
                })
              }, [
                createBaseVNode("button", {
                  type: "button",
                  class: "w-full text-left rounded-sm",
                  title: isExpanded(item.id) ? "点击收起" : "点击展开全文",
                  onClick: ($event) => toggleExpand(item.id)
                }, [
                  createBaseVNode("p", {
                    class: normalizeClass(["select-text whitespace-pre-wrap break-words text-xs leading-relaxed", { "line-clamp-3": !isExpanded(item.id) }]),
                    style: { "color": "var(--color-text-primary)" }
                  }, toDisplayString(item.content), 3)
                ], 8, _hoisted_22$5),
                item.tags.length > 0 ? (openBlock(), createElementBlock("div", _hoisted_23$4, [
                  (openBlock(true), createElementBlock(Fragment, null, renderList(item.tags, (tag) => {
                    return openBlock(), createElementBlock("button", {
                      key: tag,
                      type: "button",
                      class: "rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors hover:bg-white/[0.08]",
                      style: { "background": "var(--color-accent-subtle)", "color": "var(--color-accent-hover)" },
                      onClick: ($event) => unref(ideaStore).setActiveTag(tag)
                    }, " #" + toDisplayString(tag), 9, _hoisted_24$4);
                  }), 128))
                ])) : createCommentVNode("", true),
                createBaseVNode("div", _hoisted_25$4, [
                  createBaseVNode("div", _hoisted_26$4, [
                    createBaseVNode("span", {
                      class: "rounded px-1.5 py-0.5 text-[10px] font-medium",
                      style: normalizeStyle({
                        background: unref(getIdeaStatusMeta)(item.status).badgeBg,
                        color: unref(getIdeaStatusMeta)(item.status).badgeText
                      })
                    }, toDisplayString(unref(getIdeaStatusMeta)(item.status).label), 5),
                    createBaseVNode("span", _hoisted_27$4, toDisplayString(unref(formatIdeaRelativeTime)(item.createdAt)), 1)
                  ]),
                  createBaseVNode("div", _hoisted_28$4, [
                    createBaseVNode("button", {
                      type: "button",
                      class: "flex h-6 items-center gap-1 rounded px-1.5 text-[11px] transition-colors hover:bg-white/[0.08]",
                      style: { "color": "var(--color-text-secondary)" },
                      title: copiedId.value === item.id ? "已复制" : "复制内容",
                      onClick: ($event) => copyIdea(item.id, item.content)
                    }, [
                      copiedId.value === item.id ? (openBlock(), createElementBlock("span", _hoisted_30$4, "已复制")) : (openBlock(), createElementBlock("svg", _hoisted_31$4, [..._cache[11] || (_cache[11] = [
                        createBaseVNode("path", {
                          "stroke-linecap": "round",
                          "stroke-linejoin": "round",
                          d: "M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75"
                        }, null, -1)
                      ])]))
                    ], 8, _hoisted_29$4),
                    createBaseVNode("button", {
                      type: "button",
                      class: "flex h-6 w-6 items-center justify-center rounded transition-colors hover:bg-white/[0.08]",
                      style: normalizeStyle({
                        color: item.pinned ? "var(--color-accent-hover)" : "var(--color-text-secondary)"
                      }),
                      title: item.pinned ? "取消置顶" : "置顶",
                      "aria-label": item.pinned ? "取消置顶" : "置顶",
                      onClick: ($event) => unref(ideaStore).togglePin(item.id)
                    }, [..._cache[12] || (_cache[12] = [
                      createBaseVNode("svg", {
                        class: "h-3.5 w-3.5",
                        fill: "none",
                        stroke: "currentColor",
                        "stroke-width": "1.8",
                        viewBox: "0 0 24 24"
                      }, [
                        createBaseVNode("path", {
                          "stroke-linecap": "round",
                          "stroke-linejoin": "round",
                          d: "M16.5 3.75V16.5L12 14.25 7.5 16.5V3.75m9 0H18A2.25 2.25 0 0 1 20.25 6v12A2.25 2.25 0 0 1 18 20.25H6A2.25 2.25 0 0 1 3.75 18V6A2.25 2.25 0 0 1 6 3.75h1.5m9 0h-9"
                        })
                      ], -1)
                    ])], 12, _hoisted_32$4),
                    createBaseVNode("button", {
                      type: "button",
                      class: "flex h-6 w-6 items-center justify-center rounded transition-colors hover:bg-rose-500/20 hover:text-rose-400",
                      style: { "color": "var(--color-text-secondary)" },
                      title: "删除",
                      "aria-label": "删除灵感",
                      onClick: ($event) => unref(ideaStore).removeIdea(item.id)
                    }, [..._cache[13] || (_cache[13] = [
                      createBaseVNode("svg", {
                        class: "h-3.5 w-3.5",
                        fill: "none",
                        stroke: "currentColor",
                        "stroke-width": "1.8",
                        viewBox: "0 0 24 24"
                      }, [
                        createBaseVNode("path", {
                          "stroke-linecap": "round",
                          "stroke-linejoin": "round",
                          d: "m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                        })
                      ], -1)
                    ])], 8, _hoisted_33$4)
                  ])
                ])
              ], 4);
            }), 128))
          ])
        ], 544)
      ]);
    };
  }
});
const _hoisted_1$d = {
  class: "flex h-10 shrink-0 items-center justify-between border-b border-(--color-border-muted) select-none",
  style: { "background": "var(--shell-bg)", "backdrop-filter": "blur(14px)", "-webkit-backdrop-filter": "blur(14px)", "-webkit-app-region": "drag" }
};
const _hoisted_2$b = {
  class: "flex min-w-0 flex-1 items-center gap-2 pl-3",
  style: { "-webkit-app-region": "drag" }
};
const _hoisted_3$b = ["src"];
const _hoisted_4$a = {
  class: "flex h-full shrink-0 items-center",
  style: { "-webkit-app-region": "no-drag" }
};
const _hoisted_5$9 = ["title"];
const _hoisted_6$8 = {
  key: 0,
  class: "h-3.5 w-3.5",
  fill: "none",
  stroke: "currentColor",
  viewBox: "0 0 24 24",
  "stroke-width": "1.8"
};
const _hoisted_7$8 = {
  key: 1,
  class: "h-3.5 w-3.5",
  fill: "none",
  stroke: "currentColor",
  viewBox: "0 0 24 24",
  "stroke-width": "1.8"
};
const _sfc_main$d = /* @__PURE__ */ defineComponent({
  __name: "TitleBar",
  props: {
    disguise: { type: Boolean }
  },
  setup(__props) {
    const isMaximized = /* @__PURE__ */ ref(false);
    onMounted(async () => {
      if (window.api?.window) {
        isMaximized.value = await window.api.window.isMaximized();
        window.api.window.onMaximizedChanged((value) => {
          isMaximized.value = value;
        });
      }
    });
    function minimize() {
      window.api?.window.minimize();
    }
    function maximize() {
      window.api?.window.maximize();
    }
    function close() {
      window.api?.window.close();
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("header", _hoisted_1$d, [
        createBaseVNode("div", _hoisted_2$b, [
          createBaseVNode("img", {
            src: unref(appIcon),
            alt: "",
            draggable: "false",
            class: "h-5 w-5 shrink-0",
            style: { "-webkit-app-region": "drag" }
          }, null, 8, _hoisted_3$b),
          _cache[0] || (_cache[0] = createBaseVNode("span", {
            class: "text-[11px] text-(--color-text-secondary)",
            style: { "-webkit-app-region": "drag" }
          }, "摸鱼", -1))
        ]),
        createBaseVNode("div", _hoisted_4$a, [
          !__props.disguise ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
            createVNode(_sfc_main$e),
            _cache[1] || (_cache[1] = createBaseVNode("span", {
              class: "mx-1 h-3.5 w-px bg-white/10",
              "aria-hidden": "true"
            }, null, -1))
          ], 64)) : createCommentVNode("", true),
          createBaseVNode("button", {
            class: "flex h-full w-11 items-center justify-center text-(--color-text-secondary) hover:bg-white/[0.06]",
            title: "最小化",
            onClick: minimize
          }, [..._cache[2] || (_cache[2] = [
            createBaseVNode("svg", {
              class: "h-3.5 w-3.5",
              fill: "none",
              stroke: "currentColor",
              viewBox: "0 0 24 24",
              "stroke-width": "2"
            }, [
              createBaseVNode("path", {
                "stroke-linecap": "round",
                d: "M5 12h14"
              })
            ], -1)
          ])]),
          createBaseVNode("button", {
            class: "flex h-full w-11 items-center justify-center text-(--color-text-secondary) hover:bg-white/[0.06]",
            title: isMaximized.value ? "向下还原" : "最大化",
            onClick: maximize
          }, [
            !isMaximized.value ? (openBlock(), createElementBlock("svg", _hoisted_6$8, [..._cache[3] || (_cache[3] = [
              createBaseVNode("rect", {
                x: "4",
                y: "4",
                width: "16",
                height: "16",
                rx: "1"
              }, null, -1)
            ])])) : (openBlock(), createElementBlock("svg", _hoisted_7$8, [..._cache[4] || (_cache[4] = [
              createBaseVNode("path", {
                "stroke-linecap": "round",
                "stroke-linejoin": "round",
                d: "M8 4h12v12M4 8h12v12H4z"
              }, null, -1)
            ])]))
          ], 8, _hoisted_5$9),
          createBaseVNode("button", {
            class: "flex h-full w-11 items-center justify-center text-(--color-text-secondary) hover:bg-rose-600 hover:text-white",
            title: "关闭",
            onClick: close
          }, [..._cache[5] || (_cache[5] = [
            createBaseVNode("svg", {
              class: "h-3.5 w-3.5",
              fill: "none",
              stroke: "currentColor",
              viewBox: "0 0 24 24",
              "stroke-width": "2"
            }, [
              createBaseVNode("path", {
                "stroke-linecap": "round",
                d: "m6 6 12 12M6 18 18 6"
              })
            ], -1)
          ])])
        ])
      ]);
    };
  }
});
const _hoisted_1$c = {
  class: "flex items-center justify-between px-3 h-10 shrink-0 border-b",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_2$a = {
  key: 0,
  class: "text-[10px] font-bold uppercase tracking-widest",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_3$a = ["title"];
const _hoisted_4$9 = {
  class: "w-4 h-4",
  fill: "none",
  stroke: "currentColor",
  viewBox: "0 0 24 24",
  "stroke-width": "1.8"
};
const _hoisted_5$8 = {
  key: 0,
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
  d: "M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
};
const _hoisted_6$7 = {
  key: 1,
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
  d: "M18.75 19.5l-7.5-7.5 7.5-7.5m-6 15L5.25 12l7.5-7.5"
};
const _hoisted_7$7 = { class: "flex-1 overflow-y-auto overflow-x-hidden p-2 space-y-4" };
const _hoisted_8$6 = { class: "space-y-0.5" };
const _hoisted_9$5 = ["onClick"];
const _hoisted_10$5 = {
  key: 0,
  class: "w-4 h-4 shrink-0 opacity-70 group-hover:opacity-100",
  fill: "none",
  stroke: "currentColor",
  viewBox: "0 0 24 24",
  "stroke-width": "1.8"
};
const _hoisted_11$5 = {
  key: 1,
  class: "w-4 h-4 shrink-0 opacity-70 group-hover:opacity-100",
  fill: "none",
  stroke: "currentColor",
  viewBox: "0 0 24 24",
  "stroke-width": "1.8"
};
const _hoisted_12$5 = {
  key: 2,
  class: "w-4 h-4 shrink-0 opacity-70 group-hover:opacity-100",
  fill: "none",
  stroke: "currentColor",
  viewBox: "0 0 24 24",
  "stroke-width": "1.8"
};
const _hoisted_13$5 = {
  key: 3,
  class: "w-4 h-4 shrink-0 opacity-70 group-hover:opacity-100",
  fill: "none",
  stroke: "currentColor",
  viewBox: "0 0 24 24",
  "stroke-width": "1.8"
};
const _hoisted_14$5 = { class: "flex-1 text-left truncate" };
const _hoisted_15$4 = {
  key: 4,
  class: "text-[10px] font-mono px-1.5 py-0.2 rounded-full font-medium",
  style: { "background": "var(--color-bg-muted)", "color": "var(--color-text-tertiary)" }
};
const _hoisted_16$4 = { class: "space-y-1" };
const _hoisted_17$4 = ["onClick"];
const _hoisted_18$4 = {
  class: "w-4 h-4 shrink-0 opacity-70 group-hover:opacity-100",
  fill: "none",
  stroke: "currentColor",
  viewBox: "0 0 24 24",
  "stroke-width": "1.8"
};
const _hoisted_19$4 = ["d"];
const _hoisted_20$4 = { class: "flex-1 text-left truncate" };
const _hoisted_21$4 = {
  class: "text-[10px] font-mono px-1.5 py-0.2 rounded-full font-medium mr-1",
  style: { "background": "var(--color-bg-muted)", "color": "var(--color-text-tertiary)" }
};
const _hoisted_22$4 = ["onClick"];
const _hoisted_23$3 = {
  key: 0,
  class: "ml-5 pl-2 border-l space-y-0.5",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_24$3 = ["onClick"];
const _hoisted_25$3 = { class: "text-xs opacity-70" };
const _hoisted_26$3 = { class: "truncate" };
const _hoisted_27$3 = { class: "flex-1 flex flex-col items-center pt-2 gap-1.5" };
const _hoisted_28$3 = ["title", "onClick"];
const _hoisted_29$3 = {
  key: 0,
  class: "w-4 h-4",
  fill: "none",
  stroke: "currentColor",
  viewBox: "0 0 24 24",
  "stroke-width": "1.8"
};
const _hoisted_30$3 = {
  key: 1,
  class: "w-4 h-4",
  fill: "none",
  stroke: "currentColor",
  viewBox: "0 0 24 24",
  "stroke-width": "1.8"
};
const _hoisted_31$3 = {
  key: 2,
  class: "w-4 h-4",
  fill: "none",
  stroke: "currentColor",
  viewBox: "0 0 24 24",
  "stroke-width": "1.8"
};
const _hoisted_32$3 = {
  key: 3,
  class: "w-4 h-4",
  fill: "none",
  stroke: "currentColor",
  viewBox: "0 0 24 24",
  "stroke-width": "1.8"
};
const _hoisted_33$3 = ["title", "onClick"];
const _hoisted_34$3 = {
  class: "w-4 h-4",
  fill: "none",
  stroke: "currentColor",
  viewBox: "0 0 24 24",
  "stroke-width": "1.8"
};
const _hoisted_35$3 = ["d"];
const _hoisted_36$3 = {
  class: "shrink-0 border-t p-2",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_37$3 = {
  key: 0,
  class: "truncate"
};
const _sfc_main$c = /* @__PURE__ */ defineComponent({
  __name: "Sidebar",
  setup(__props) {
    const navStore = useNavStore();
    const tabStore = useTabStore();
    const workspaceItems = [
      { id: "home", name: "首页", icon: "home" },
      { id: "all", name: "全部工具", icon: "squares" },
      { id: "favorites", name: "我的收藏", icon: "star" },
      { id: "recent", name: "最近使用", icon: "clock" }
    ];
    const categoryIcons = {
      gamepad: "M8 6h8q4 0 5 6l1 5q0 4-4 2l-3-3H9l-3 3q-4 2-4-2l1-5q1-6 5-6ZM6 11h4m-2-2v4m7-1h.2m2-2h.2",
      "code-bracket": "M17.25 6.75 22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3-4.5 16.5",
      "globe-alt": "M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0 1 12 16.5a17.92 17.92 0 0 1-8.716-2.247m0 0A9.015 9.015 0 0 1 3 12c0-1.605.42-3.113 1.157-4.418",
      "photo": "M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0022.5 18.75V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21z",
      "folder": "M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z",
      "lock-closed": "M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z",
      "sparkles": "M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 0 0-2.455 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z",
      "computer-desktop": "M9 17.25v1.5H6.75v1.5h10.5v-1.5H15v-1.5M4.5 3.75h15A2.25 2.25 0 0 1 21.75 6v9A2.25 2.25 0 0 1 19.5 17.25h-15A2.25 2.25 0 0 1 2.25 15V6A2.25 2.25 0 0 1 4.5 3.75Z"
    };
    function getCategoryToolCount(cat) {
      return toolRegistry.getByCategory(cat).length;
    }
    function getWorkspaceBadge(item) {
      if (item === "all") return toolRegistry.getAll().length;
      if (item === "favorites") return navStore.favorites.size;
      if (item === "recent") return navStore.recentTools.length;
      return null;
    }
    function isCategoryCollapsed(cat) {
      return navStore.collapsedCategories.has(cat);
    }
    function handleToolClick(toolId) {
      navStore.exitSettings();
      tabStore.openTool(toolId);
      navStore.addRecent(toolId);
    }
    function openSettings() {
      navStore.setWorkspace("settings");
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("aside", {
        class: "flex flex-col shrink-0 border-r select-none transition-all duration-200",
        style: normalizeStyle({
          width: unref(navStore).sidebarCollapsed ? "var(--sidebar-collapsed-width)" : "var(--sidebar-width)",
          background: "var(--shell-bg)",
          borderColor: "var(--color-border-muted)",
          backdropFilter: "blur(16px)"
        })
      }, [
        createBaseVNode("div", _hoisted_1$c, [
          !unref(navStore).sidebarCollapsed ? (openBlock(), createElementBlock("span", _hoisted_2$a, " 导航工作区 ")) : createCommentVNode("", true),
          createBaseVNode("button", {
            class: normalizeClass(["w-7 h-7 flex items-center justify-center rounded-md transition-colors hover:bg-white/[0.08]", { "mx-auto": unref(navStore).sidebarCollapsed }]),
            style: { "color": "var(--color-text-tertiary)" },
            title: unref(navStore).sidebarCollapsed ? "展开侧边栏" : "折叠侧边栏",
            onClick: _cache[0] || (_cache[0] = ($event) => unref(navStore).toggleSidebar())
          }, [
            (openBlock(), createElementBlock("svg", _hoisted_4$9, [
              unref(navStore).sidebarCollapsed ? (openBlock(), createElementBlock("path", _hoisted_5$8)) : (openBlock(), createElementBlock("path", _hoisted_6$7))
            ]))
          ], 10, _hoisted_3$a)
        ]),
        withDirectives(createBaseVNode("div", _hoisted_7$7, [
          createBaseVNode("div", null, [
            _cache[5] || (_cache[5] = createBaseVNode("div", { class: "text-[10px] font-semibold uppercase tracking-wider px-2 py-1 text-zinc-500" }, " 工作空间 ", -1)),
            createBaseVNode("div", _hoisted_8$6, [
              (openBlock(), createElementBlock(Fragment, null, renderList(workspaceItems, (item) => {
                return createBaseVNode("button", {
                  key: item.id,
                  class: "flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all group",
                  style: normalizeStyle({
                    background: unref(navStore).activeWorkspace === item.id && !unref(navStore).activeCategory ? "var(--color-accent-muted)" : "transparent",
                    color: unref(navStore).activeWorkspace === item.id && !unref(navStore).activeCategory ? "var(--color-text-primary)" : "var(--color-text-secondary)"
                  }),
                  onClick: ($event) => unref(navStore).setWorkspace(item.id)
                }, [
                  item.icon === "home" ? (openBlock(), createElementBlock("svg", _hoisted_10$5, [..._cache[1] || (_cache[1] = [
                    createBaseVNode("path", {
                      "stroke-linecap": "round",
                      "stroke-linejoin": "round",
                      d: "m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"
                    }, null, -1)
                  ])])) : item.icon === "squares" ? (openBlock(), createElementBlock("svg", _hoisted_11$5, [..._cache[2] || (_cache[2] = [
                    createBaseVNode("path", {
                      "stroke-linecap": "round",
                      "stroke-linejoin": "round",
                      d: "M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25a2.25 2.25 0 0 1-2.25-2.25v-2.25Z"
                    }, null, -1)
                  ])])) : item.icon === "star" ? (openBlock(), createElementBlock("svg", _hoisted_12$5, [..._cache[3] || (_cache[3] = [
                    createBaseVNode("path", {
                      "stroke-linecap": "round",
                      "stroke-linejoin": "round",
                      d: "M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z"
                    }, null, -1)
                  ])])) : item.icon === "clock" ? (openBlock(), createElementBlock("svg", _hoisted_13$5, [..._cache[4] || (_cache[4] = [
                    createBaseVNode("path", {
                      "stroke-linecap": "round",
                      "stroke-linejoin": "round",
                      d: "M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                    }, null, -1)
                  ])])) : createCommentVNode("", true),
                  createBaseVNode("span", _hoisted_14$5, toDisplayString(item.name), 1),
                  getWorkspaceBadge(item.id) !== null ? (openBlock(), createElementBlock("span", _hoisted_15$4, toDisplayString(getWorkspaceBadge(item.id)), 1)) : createCommentVNode("", true)
                ], 12, _hoisted_9$5);
              }), 64))
            ])
          ]),
          createBaseVNode("div", null, [
            _cache[7] || (_cache[7] = createBaseVNode("div", { class: "text-[10px] font-semibold uppercase tracking-wider px-2 py-1 text-zinc-500" }, " 工具分类 ", -1)),
            createBaseVNode("div", _hoisted_16$4, [
              (openBlock(true), createElementBlock(Fragment, null, renderList(unref(categories), (cat) => {
                return openBlock(), createElementBlock("div", {
                  key: cat.id,
                  class: "space-y-0.5"
                }, [
                  createBaseVNode("button", {
                    class: "flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all group",
                    style: normalizeStyle({
                      background: unref(navStore).activeCategory === cat.id ? "var(--color-accent-muted)" : "transparent",
                      color: unref(navStore).activeCategory === cat.id ? "var(--color-text-primary)" : "var(--color-text-secondary)"
                    }),
                    onClick: ($event) => unref(navStore).setCategory(cat.id)
                  }, [
                    (openBlock(), createElementBlock("svg", _hoisted_18$4, [
                      createBaseVNode("path", {
                        "stroke-linecap": "round",
                        "stroke-linejoin": "round",
                        d: categoryIcons[cat.icon] || ""
                      }, null, 8, _hoisted_19$4)
                    ])),
                    createBaseVNode("span", _hoisted_20$4, toDisplayString(cat.name), 1),
                    createBaseVNode("span", _hoisted_21$4, toDisplayString(getCategoryToolCount(cat.id)), 1),
                    createBaseVNode("div", {
                      class: normalizeClass(["w-4 h-4 flex items-center justify-center rounded hover:bg-white/10 transition-transform duration-150", { "-rotate-90": isCategoryCollapsed(cat.id) }]),
                      onClick: withModifiers(($event) => unref(navStore).toggleCategoryCollapse(cat.id), ["stop"])
                    }, [..._cache[6] || (_cache[6] = [
                      createBaseVNode("svg", {
                        class: "w-3 h-3 opacity-50",
                        fill: "none",
                        stroke: "currentColor",
                        viewBox: "0 0 24 24",
                        "stroke-width": "2"
                      }, [
                        createBaseVNode("path", {
                          "stroke-linecap": "round",
                          "stroke-linejoin": "round",
                          d: "m19.5 8.25-7.5 7.5-7.5-7.5"
                        })
                      ], -1)
                    ])], 10, _hoisted_22$4)
                  ], 12, _hoisted_17$4),
                  !isCategoryCollapsed(cat.id) && unref(toolRegistry).getByCategory(cat.id).length > 0 ? (openBlock(), createElementBlock("div", _hoisted_23$3, [
                    (openBlock(true), createElementBlock(Fragment, null, renderList(unref(toolRegistry).getByCategory(cat.id), (tool) => {
                      return openBlock(), createElementBlock("button", {
                        key: tool.id,
                        class: "flex items-center gap-2 w-full px-2 py-1 rounded-md text-[11px] transition-colors hover:bg-white/[0.04]",
                        style: { "color": "var(--color-text-secondary)" },
                        onClick: ($event) => handleToolClick(tool.id)
                      }, [
                        createBaseVNode("span", _hoisted_25$3, toDisplayString(tool.icon), 1),
                        createBaseVNode("span", _hoisted_26$3, toDisplayString(tool.name), 1)
                      ], 8, _hoisted_24$3);
                    }), 128))
                  ])) : createCommentVNode("", true)
                ]);
              }), 128))
            ])
          ])
        ], 512), [
          [vShow, !unref(navStore).sidebarCollapsed]
        ]),
        withDirectives(createBaseVNode("div", _hoisted_27$3, [
          (openBlock(), createElementBlock(Fragment, null, renderList(workspaceItems, (item) => {
            return createBaseVNode("button", {
              key: item.id,
              class: "w-9 h-9 flex items-center justify-center rounded-lg transition-all",
              style: normalizeStyle({
                background: unref(navStore).activeWorkspace === item.id && !unref(navStore).activeCategory ? "var(--color-accent-muted)" : "transparent",
                color: unref(navStore).activeWorkspace === item.id && !unref(navStore).activeCategory ? "var(--color-accent-hover)" : "var(--color-text-secondary)"
              }),
              title: item.name,
              onClick: ($event) => unref(navStore).setWorkspace(item.id)
            }, [
              item.icon === "home" ? (openBlock(), createElementBlock("svg", _hoisted_29$3, [..._cache[8] || (_cache[8] = [
                createBaseVNode("path", {
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  d: "m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"
                }, null, -1)
              ])])) : item.icon === "squares" ? (openBlock(), createElementBlock("svg", _hoisted_30$3, [..._cache[9] || (_cache[9] = [
                createBaseVNode("path", {
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  d: "M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25a2.25 2.25 0 0 1-2.25-2.25v-2.25Z"
                }, null, -1)
              ])])) : item.icon === "star" ? (openBlock(), createElementBlock("svg", _hoisted_31$3, [..._cache[10] || (_cache[10] = [
                createBaseVNode("path", {
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  d: "M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z"
                }, null, -1)
              ])])) : item.icon === "clock" ? (openBlock(), createElementBlock("svg", _hoisted_32$3, [..._cache[11] || (_cache[11] = [
                createBaseVNode("path", {
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  d: "M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                }, null, -1)
              ])])) : createCommentVNode("", true)
            ], 12, _hoisted_28$3);
          }), 64)),
          _cache[12] || (_cache[12] = createBaseVNode("div", {
            class: "w-6 h-px my-1",
            style: { "background": "var(--color-border-muted)" }
          }, null, -1)),
          (openBlock(true), createElementBlock(Fragment, null, renderList(unref(categories), (cat) => {
            return openBlock(), createElementBlock("button", {
              key: cat.id,
              class: "w-9 h-9 flex items-center justify-center rounded-lg transition-all",
              style: normalizeStyle({
                background: unref(navStore).activeCategory === cat.id ? "var(--color-accent-muted)" : "transparent",
                color: unref(navStore).activeCategory === cat.id ? "var(--color-accent-hover)" : "var(--color-text-secondary)"
              }),
              title: cat.name,
              onClick: ($event) => unref(navStore).setCategory(cat.id)
            }, [
              (openBlock(), createElementBlock("svg", _hoisted_34$3, [
                createBaseVNode("path", {
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  d: categoryIcons[cat.icon] || ""
                }, null, 8, _hoisted_35$3)
              ]))
            ], 12, _hoisted_33$3);
          }), 128))
        ], 512), [
          [vShow, unref(navStore).sidebarCollapsed]
        ]),
        createBaseVNode("div", _hoisted_36$3, [
          createBaseVNode("button", {
            class: normalizeClass(["flex items-center gap-2.5 w-full px-2.5 py-2 rounded-lg text-xs font-medium transition-colors hover:bg-white/[0.06]", { "justify-center": unref(navStore).sidebarCollapsed }]),
            style: normalizeStyle({
              background: unref(navStore).isSettings ? "var(--color-accent-muted)" : "transparent",
              color: unref(navStore).isSettings ? "var(--color-text-primary)" : "var(--color-text-secondary)"
            }),
            title: "应用偏好设置",
            onClick: openSettings
          }, [
            _cache[13] || (_cache[13] = createBaseVNode("svg", {
              class: "w-4 h-4 shrink-0 opacity-70",
              fill: "none",
              stroke: "currentColor",
              viewBox: "0 0 24 24",
              "stroke-width": "1.8"
            }, [
              createBaseVNode("path", {
                "stroke-linecap": "round",
                "stroke-linejoin": "round",
                d: "M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z"
              }),
              createBaseVNode("path", {
                "stroke-linecap": "round",
                "stroke-linejoin": "round",
                d: "M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
              })
            ], -1)),
            !unref(navStore).sidebarCollapsed ? (openBlock(), createElementBlock("span", _hoisted_37$3, "系统设置")) : createCommentVNode("", true)
          ], 6)
        ])
      ], 4);
    };
  }
});
const _hoisted_1$b = {
  class: "flex h-full shrink-0 border-r border-(--color-border-muted)",
  style: { "width": "258px", "background": "var(--shell-bg)", "backdrop-filter": "blur(16px)", "-webkit-backdrop-filter": "blur(16px)" }
};
const _hoisted_2$9 = { class: "flex w-11 shrink-0 flex-col items-center border-r border-(--color-border-muted) py-2 text-(--color-text-tertiary)" };
const _hoisted_3$9 = { class: "mt-auto flex flex-col items-center gap-4" };
const _sfc_main$b = /* @__PURE__ */ defineComponent({
  __name: "CodeSidebar",
  emits: ["settings"],
  setup(__props) {
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("aside", _hoisted_1$b, [
        createBaseVNode("div", _hoisted_2$9, [
          _cache[3] || (_cache[3] = createStaticVNode('<span class="mb-3 text-(--color-text-primary)" title="资源管理器"><svg class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 7.5 12 3l9 4.5-9 4.5-9-4.5Zm0 4.5 9 4.5 9-4.5M3 16.5l9 4.5 9-4.5"></path></svg></span><span title="搜索"><svg class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"></circle><path stroke-linecap="round" d="m15.5 15.5 5 5"></path></svg></span><span class="mt-3" title="源代码管理"><svg class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><circle cx="6" cy="5" r="2"></circle><circle cx="6" cy="19" r="2"></circle><circle cx="18" cy="8" r="2"></circle><path stroke-linecap="round" d="M6 7v10m0-2c0-4 12-2 12-7"></path></svg></span><span class="mt-3" title="运行和调试"><svg class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="m8 5 11 7-11 7V5Z"></path></svg></span><span class="mt-3" title="扩展"><svg class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path stroke-linejoin="round" d="M5 4h6v6H5V4Zm8 0h6v6h-6V4ZM5 12h6v6H5v-6Zm8 0h6v6h-6v-6Z"></path></svg></span>', 5)),
          createBaseVNode("div", _hoisted_3$9, [
            _cache[2] || (_cache[2] = createBaseVNode("span", { title: "账户" }, [
              createBaseVNode("svg", {
                class: "h-6 w-6",
                fill: "none",
                stroke: "currentColor",
                "stroke-width": "1.5",
                viewBox: "0 0 24 24"
              }, [
                createBaseVNode("circle", {
                  cx: "12",
                  cy: "8",
                  r: "3.5"
                }),
                createBaseVNode("path", {
                  "stroke-linecap": "round",
                  d: "M5 20c.5-4 3-6 7-6s6.5 2 7 6"
                })
              ])
            ], -1)),
            createBaseVNode("button", {
              class: "rounded p-1 hover:bg-white/[0.08] hover:text-(--color-text-primary)",
              title: "系统设置",
              onClick: _cache[0] || (_cache[0] = ($event) => _ctx.$emit("settings"))
            }, [..._cache[1] || (_cache[1] = [
              createBaseVNode("svg", {
                class: "h-6 w-6",
                fill: "none",
                stroke: "currentColor",
                "stroke-width": "1.5",
                viewBox: "0 0 24 24"
              }, [
                createBaseVNode("path", {
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  d: "m9.5 3-.6 2.2-2 .9-2-.7-2.4 4 1.6 1.5v2.2l-1.6 1.5 2.4 4 2-.7 2 .9.6 2.2h5l.6-2.2 2-.9 2 .7 2.4-4-1.6-1.5v-2.2l1.6-1.5-2.4-4-2 .7-2-.9-.6-2.2h-5Z"
                }),
                createBaseVNode("circle", {
                  cx: "12",
                  cy: "12",
                  r: "3"
                })
              ], -1)
            ])])
          ])
        ]),
        _cache[4] || (_cache[4] = createStaticVNode('<section class="flex min-w-0 flex-1 flex-col text-[12px] text-(--color-text-secondary)"><header class="flex h-10 shrink-0 items-center justify-between px-4"><span class="text-[10px] tracking-wide">EXPLORER</span><span class="space-x-2 text-[15px] leading-none">•••</span></header><div class="shrink-0 border-t border-(--color-border-muted)"><div class="flex h-6 items-center gap-1 px-2 font-semibold text-(--color-text-primary)"><svg class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"></path></svg> OPEN EDITORS </div><div class="flex h-6 items-center gap-2 bg-(--color-accent-muted) pl-8 pr-3 text-(--color-text-primary)"><span class="font-mono text-[10px] font-bold text-sky-400">TS</span><span class="truncate">format-duration.ts</span><span class="ml-auto text-(--color-text-tertiary)">×</span></div></div><div class="min-h-0 flex-1 overflow-y-auto py-1"><div class="flex h-6 items-center gap-1 px-2 font-semibold text-(--color-text-primary)"><svg class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"></path></svg> MOYU-APP </div><div class="flex h-6 items-center gap-2 pl-5"><svg class="h-3.5 w-3.5 text-sky-400" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"></path></svg><svg class="h-4 w-4 text-amber-400" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"></path></svg> src </div><div class="flex h-6 items-center gap-2 pl-9"><svg class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"></path></svg><svg class="h-4 w-4 text-amber-400" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"></path></svg> utils </div><div class="flex h-6 items-center gap-2 bg-(--color-accent-muted) pl-14 pr-3 text-(--color-text-primary)"><span class="font-mono text-[10px] font-bold text-sky-400">TS</span> format-duration.ts </div><div class="flex h-6 items-center gap-2 pl-14"><span class="font-mono text-[10px] font-bold text-sky-400">TS</span> date.ts </div><div class="flex h-6 items-center gap-2 pl-9"><svg class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"></path></svg><svg class="h-4 w-4 text-amber-400" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"></path></svg> tests </div><div class="flex h-6 items-center gap-2 pl-5"><span class="font-mono text-[10px] font-bold text-amber-300">{ }</span> package.json </div><div class="flex h-6 items-center gap-2 pl-5"><span class="font-mono text-[10px] font-bold text-sky-400">TS</span> tsconfig.json </div><div class="flex h-6 items-center gap-2 pl-5"><svg class="h-4 w-4 text-sky-400" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 4h9l5 5v11H5V4Zm9 0v5h5M8 13h8M8 17h6"></path></svg> README.md </div><div class="flex h-6 items-center gap-2 pl-5"><svg class="h-4 w-4 text-orange-400" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24"><circle cx="6" cy="6" r="2"></circle><circle cx="6" cy="18" r="2"></circle><circle cx="18" cy="8" r="2"></circle><path d="M6 8v8m0-2c0-4 12-2 12-7"></path></svg> .gitignore </div></div><div class="shrink-0 border-t border-(--color-border-muted) py-1"><div class="flex h-6 items-center gap-1 px-3 font-semibold text-(--color-text-primary)"><svg class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"></path></svg> OUTLINE </div><div class="flex h-6 items-center gap-1 px-3 font-semibold text-(--color-text-primary)"><svg class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"></path></svg> TIMELINE </div></div></section>', 1))
      ]);
    };
  }
});
const _hoisted_1$a = {
  class: "flex items-end shrink-0 overflow-x-auto border-b select-none",
  style: { "height": "var(--tabbar-height)", "background": "var(--shell-bg)", "border-color": "var(--color-border-muted)", "backdrop-filter": "blur(14px)", "-webkit-backdrop-filter": "blur(14px)" }
};
const _hoisted_2$8 = { class: "flex items-end flex-1 min-w-0 overflow-x-auto" };
const _hoisted_3$8 = ["onClick", "onAuxclick", "onContextmenu", "onDragstart", "onDrop"];
const _hoisted_4$8 = {
  key: 0,
  class: "absolute top-0 left-0 right-0 h-[2px]",
  style: { "background": "linear-gradient(90deg, #6366f1, #8b5cf6)" }
};
const _hoisted_5$7 = { class: "text-xs shrink-0 opacity-80 group-hover:opacity-100" };
const _hoisted_6$6 = { class: "text-xs font-medium truncate flex-1" };
const _hoisted_7$6 = ["onClick"];
const _hoisted_8$5 = ["onClick"];
const _sfc_main$a = /* @__PURE__ */ defineComponent({
  __name: "TabBar",
  setup(__props) {
    const tabStore = useTabStore();
    const navStore = useNavStore();
    const menu = /* @__PURE__ */ ref(null);
    const draggingId = /* @__PURE__ */ ref(null);
    const menuItems = computed(() => {
      if (!menu.value) return [];
      return [
        { label: "关闭", run: () => tabStore.closeTab(menu.value.tabId) },
        { label: "关闭其他", run: () => tabStore.closeOthers(menu.value.tabId) },
        { label: "关闭全部", run: () => tabStore.closeAll() }
      ];
    });
    function openSearch() {
      window.dispatchEvent(new CustomEvent("toggle-search"));
    }
    function switchTab(tabId) {
      navStore.exitSettings();
      tabStore.switchTab(tabId);
    }
    function openMenu(event, tabId) {
      event.preventDefault();
      navStore.exitSettings();
      tabStore.switchTab(tabId);
      const width = 132;
      const height = 140;
      menu.value = {
        tabId,
        x: Math.min(event.clientX, window.innerWidth - width - 8),
        y: Math.min(event.clientY, window.innerHeight - height - 8)
      };
    }
    function closeMenu() {
      menu.value = null;
    }
    function runMenu(action) {
      action();
      menu.value = null;
    }
    function onDragStart(event, tabId) {
      draggingId.value = tabId;
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", tabId);
      }
      closeMenu();
    }
    function onDrop(index) {
      if (!draggingId.value) return;
      tabStore.reorderTab(draggingId.value, index);
      draggingId.value = null;
    }
    onMounted(() => window.addEventListener("pointerdown", closeMenu));
    onBeforeUnmount(() => window.removeEventListener("pointerdown", closeMenu));
    return (_ctx, _cache) => {
      return withDirectives((openBlock(), createElementBlock("div", _hoisted_1$a, [
        createBaseVNode("div", _hoisted_2$8, [
          (openBlock(true), createElementBlock(Fragment, null, renderList(unref(tabStore).tabs, (tab, index) => {
            return openBlock(), createElementBlock("div", {
              key: tab.id,
              class: normalizeClass(["flex items-center gap-2 px-3 h-[36px] shrink-0 cursor-pointer transition-all group border-r relative", [tab.isActive ? "shadow-sm" : "hover:bg-white/[0.03]", draggingId.value === tab.id ? "opacity-40" : ""]]),
              style: normalizeStyle({
                maxWidth: "220px",
                background: tab.isActive ? "var(--tab-active-bg, var(--color-bg-base))" : "transparent",
                borderColor: "var(--color-border-muted)",
                color: tab.isActive ? "var(--color-text-primary)" : "var(--color-text-tertiary)"
              }),
              draggable: "true",
              onClick: ($event) => switchTab(tab.id),
              onAuxclick: withModifiers(($event) => unref(tabStore).closeTab(tab.id), ["stop"]),
              onContextmenu: ($event) => openMenu($event, tab.id),
              onDragstart: ($event) => onDragStart($event, tab.id),
              onDragover: _cache[0] || (_cache[0] = withModifiers(() => {
              }, ["prevent"])),
              onDrop: withModifiers(($event) => onDrop(index), ["prevent"]),
              onDragend: _cache[1] || (_cache[1] = ($event) => draggingId.value = null)
            }, [
              tab.isActive ? (openBlock(), createElementBlock("div", _hoisted_4$8)) : createCommentVNode("", true),
              createBaseVNode("span", _hoisted_5$7, toDisplayString(tab.icon), 1),
              createBaseVNode("span", _hoisted_6$6, toDisplayString(tab.name), 1),
              createBaseVNode("button", {
                class: normalizeClass(["w-4 h-4 flex items-center justify-center rounded-sm transition-all ml-1 shrink-0", [
                  tab.isActive ? "opacity-60 hover:opacity-100 hover:bg-white/10" : "opacity-0 group-hover:opacity-60 hover:!opacity-100 hover:bg-white/10"
                ]]),
                title: "关闭标签页 (Ctrl + W)",
                onClick: withModifiers(($event) => unref(tabStore).closeTab(tab.id), ["stop"])
              }, [..._cache[5] || (_cache[5] = [
                createBaseVNode("svg", {
                  class: "w-3 h-3",
                  fill: "none",
                  stroke: "currentColor",
                  viewBox: "0 0 24 24",
                  "stroke-width": "2.5"
                }, [
                  createBaseVNode("path", {
                    "stroke-linecap": "round",
                    "stroke-linejoin": "round",
                    d: "M6 18L18 6M6 6l12 12"
                  })
                ], -1)
              ])], 10, _hoisted_7$6)
            ], 46, _hoisted_3$8);
          }), 128))
        ]),
        createBaseVNode("div", { class: "flex items-center px-2 h-full shrink-0" }, [
          createBaseVNode("button", {
            class: "w-7 h-7 flex items-center justify-center rounded-md transition-colors hover:bg-white/[0.08]",
            style: { "color": "var(--color-text-tertiary)" },
            title: "打开新工具 (Ctrl + K)",
            onClick: openSearch
          }, [..._cache[6] || (_cache[6] = [
            createBaseVNode("svg", {
              class: "w-4 h-4",
              fill: "none",
              stroke: "currentColor",
              viewBox: "0 0 24 24",
              "stroke-width": "2"
            }, [
              createBaseVNode("path", {
                "stroke-linecap": "round",
                "stroke-linejoin": "round",
                d: "M12 4.5v15m7.5-7.5h-15"
              })
            ], -1)
          ])])
        ]),
        (openBlock(), createBlock(Teleport, { to: "body" }, [
          menu.value ? (openBlock(), createElementBlock("div", {
            key: 0,
            class: "fixed z-[60] w-[132px] rounded-lg border p-1 text-xs shadow-2xl backdrop-blur-md",
            style: { "background": "var(--panel-strong-bg)", "border-color": "var(--panel-border)" },
            onPointerdown: _cache[3] || (_cache[3] = withModifiers(() => {
            }, ["stop"])),
            onContextmenu: _cache[4] || (_cache[4] = withModifiers(() => {
            }, ["prevent"]))
          }, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(menuItems.value, (item) => {
              return openBlock(), createElementBlock("button", {
                key: item.label,
                type: "button",
                class: "w-full cursor-pointer rounded px-2 py-1.5 text-left transition-colors hover:bg-(--color-bg-overlay)",
                style: { "color": "var(--color-text-secondary)" },
                onClick: ($event) => runMenu(item.run)
              }, toDisplayString(item.label), 9, _hoisted_8$5);
            }), 128)),
            _cache[7] || (_cache[7] = createBaseVNode("div", {
              class: "my-1 h-px",
              style: { "background": "var(--color-border-muted)" }
            }, null, -1)),
            createBaseVNode("button", {
              type: "button",
              class: "w-full cursor-pointer rounded px-2 py-1.5 text-left transition-colors hover:bg-(--color-bg-overlay)",
              style: { "color": "var(--color-text-tertiary)" },
              onClick: _cache[2] || (_cache[2] = ($event) => runMenu(() => unref(tabStore).reopenClosed()))
            }, " 恢复关闭的标签 ")
          ], 32)) : createCommentVNode("", true)
        ]))
      ], 512)), [
        [vShow, unref(tabStore).tabs.length > 0]
      ]);
    };
  }
});
const _hoisted_1$9 = { class: "h-full overflow-y-auto px-8 py-8 select-none" };
const _hoisted_2$7 = {
  key: 0,
  class: "max-w-4xl mx-auto mb-10"
};
const _hoisted_3$7 = { class: "flex items-center gap-2 mt-6 flex-wrap" };
const _hoisted_4$7 = ["onClick"];
const _hoisted_5$6 = { class: "text-[10px] font-mono text-zinc-500" };
const _hoisted_6$5 = { class: "max-w-4xl mx-auto mb-4 flex items-center justify-between" };
const _hoisted_7$5 = { class: "flex items-center gap-2" };
const _hoisted_8$4 = { class: "text-xs font-semibold uppercase tracking-wider text-zinc-400" };
const _hoisted_9$4 = { class: "text-[11px] font-mono text-zinc-500" };
const _hoisted_10$4 = {
  key: 1,
  class: "glass-panel max-w-4xl mx-auto rounded-2xl border p-12 text-center",
  style: { "background": "var(--panel-bg)", "border-color": "var(--panel-border)" }
};
const _hoisted_11$4 = { class: "text-xs mt-1 text-zinc-500" };
const _hoisted_12$4 = {
  key: 2,
  class: "max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3"
};
const _hoisted_13$4 = ["onClick"];
const _hoisted_14$4 = { class: "flex items-center justify-between mb-3" };
const _hoisted_15$3 = {
  class: "w-9 h-9 rounded-lg flex items-center justify-center text-base font-semibold shrink-0 shadow-sm",
  style: { "background": "var(--control-bg)", "color": "var(--color-text-secondary)" }
};
const _hoisted_16$3 = { class: "flex items-center gap-2" };
const _hoisted_17$3 = {
  class: "text-[10px] font-mono px-2 py-0.5 rounded-md text-zinc-400",
  style: { "background": "var(--control-bg)" }
};
const _hoisted_18$3 = ["title", "onClick"];
const _hoisted_19$3 = {
  class: "text-xs font-semibold tracking-tight group-hover:text-indigo-400 transition-colors",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_20$3 = {
  class: "text-[11px] mt-1.5 leading-relaxed line-clamp-2",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_21$3 = {
  class: "mt-4 pt-2.5 border-t flex items-center justify-between text-[11px]",
  style: { "border-color": "var(--panel-border)" }
};
const _hoisted_22$3 = { class: "text-zinc-500 font-mono text-[10px]" };
const _sfc_main$9 = /* @__PURE__ */ defineComponent({
  __name: "HomeView",
  emits: ["open-tool"],
  setup(__props, { emit: __emit }) {
    const emit2 = __emit;
    const navStore = useNavStore();
    const currentCategoryTitle = computed(() => {
      if (navStore.activeCategory) {
        const cat = categories.find((c) => c.id === navStore.activeCategory);
        return cat ? cat.name : "分类工具";
      }
      if (navStore.activeWorkspace === "favorites") return "我的收藏";
      if (navStore.activeWorkspace === "recent") return "最近使用";
      if (navStore.activeWorkspace === "all") return "全部工具";
      return "推荐工具";
    });
    const displayTools = computed(() => {
      if (navStore.activeCategory) {
        return toolRegistry.getByCategory(navStore.activeCategory);
      }
      if (navStore.activeWorkspace === "favorites") {
        return toolRegistry.getAll().filter((t) => navStore.favorites.has(t.id));
      }
      if (navStore.activeWorkspace === "recent") {
        return navStore.recentTools.map((id) => toolRegistry.get(id)).filter((t) => !!t);
      }
      return toolRegistry.getAll();
    });
    function isFavorited(toolId) {
      return navStore.favorites.has(toolId);
    }
    function openSearch() {
      window.dispatchEvent(new CustomEvent("toggle-search"));
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$9, [
        unref(navStore).isHome ? (openBlock(), createElementBlock("div", _hoisted_2$7, [
          createBaseVNode("div", { class: "flex items-center justify-between" }, [
            _cache[2] || (_cache[2] = createBaseVNode("div", null, [
              createBaseVNode("h1", {
                class: "text-2xl font-bold tracking-tight",
                style: { "color": "var(--color-text-primary)" }
              }, " 摸鱼神器 "),
              createBaseVNode("p", {
                class: "text-xs mt-1.5 leading-relaxed",
                style: { "color": "var(--color-text-tertiary)" }
              }, [
                createTextVNode(" 伪装成 IDE 的多站点浏览器 · 快捷键 "),
                createBaseVNode("span", { class: "kbd-badge mx-1" }, "Ctrl"),
                createBaseVNode("span", { class: "kbd-badge mr-1" }, "K"),
                createTextVNode(" 快速定位或打开工具 ")
              ])
            ], -1)),
            createBaseVNode("button", {
              class: "glass-panel flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium transition-all shadow-sm border group hover:border-indigo-500/40",
              style: { "background": "var(--panel-bg)", "border-color": "var(--panel-border)", "color": "var(--color-text-secondary)" },
              onClick: openSearch
            }, [..._cache[1] || (_cache[1] = [
              createBaseVNode("svg", {
                class: "w-3.5 h-3.5 text-indigo-400 group-hover:scale-110 transition-transform",
                fill: "none",
                stroke: "currentColor",
                viewBox: "0 0 24 24",
                "stroke-width": "2"
              }, [
                createBaseVNode("path", {
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  d: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                })
              ], -1),
              createBaseVNode("span", null, "搜索工具...", -1)
            ])])
          ]),
          createBaseVNode("div", _hoisted_3$7, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(unref(categories), (cat) => {
              return openBlock(), createElementBlock("button", {
                key: cat.id,
                class: "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border hover:border-indigo-500/40",
                style: { "background": "var(--panel-bg)", "border-color": "var(--panel-border)", "color": "var(--color-text-secondary)" },
                onClick: ($event) => unref(navStore).setCategory(cat.id)
              }, [
                createBaseVNode("span", null, toDisplayString(cat.name), 1),
                createBaseVNode("span", _hoisted_5$6, "(" + toDisplayString(unref(toolRegistry).getByCategory(cat.id).length) + ")", 1)
              ], 8, _hoisted_4$7);
            }), 128))
          ])
        ])) : createCommentVNode("", true),
        createBaseVNode("div", _hoisted_6$5, [
          createBaseVNode("div", _hoisted_7$5, [
            createBaseVNode("h2", _hoisted_8$4, toDisplayString(currentCategoryTitle.value), 1),
            createBaseVNode("span", _hoisted_9$4, "(" + toDisplayString(displayTools.value.length) + ")", 1)
          ]),
          unref(navStore).activeCategory ? (openBlock(), createElementBlock("button", {
            key: 0,
            class: "text-xs text-indigo-400 hover:text-indigo-300 transition-colors",
            onClick: _cache[0] || (_cache[0] = ($event) => unref(navStore).setWorkspace("home"))
          }, " ← 返回首页 ")) : createCommentVNode("", true)
        ]),
        displayTools.value.length === 0 ? (openBlock(), createElementBlock("div", _hoisted_10$4, [
          _cache[3] || (_cache[3] = createBaseVNode("div", {
            class: "w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-xl mb-3",
            style: { "background": "var(--control-bg)" }
          }, " 📂 ", -1)),
          _cache[4] || (_cache[4] = createBaseVNode("h3", {
            class: "text-sm font-semibold",
            style: { "color": "var(--color-text-secondary)" }
          }, " 暂无可显示的工具 ", -1)),
          createBaseVNode("p", _hoisted_11$4, toDisplayString(unref(navStore).activeCategory ? "此分类下暂无已注册的工具。每个工具通过 manifest.ts 自动发现。" : "可以在任意工具卡片上点击星标添加至收藏。"), 1)
        ])) : (openBlock(), createElementBlock("div", _hoisted_12$4, [
          (openBlock(true), createElementBlock(Fragment, null, renderList(displayTools.value, (tool) => {
            return openBlock(), createElementBlock("div", {
              key: tool.id,
              class: "card-glow rounded-xl border p-4 text-left transition-all group flex flex-col justify-between cursor-pointer relative",
              style: { "background": "var(--panel-bg)", "border-color": "var(--panel-border)" },
              onClick: ($event) => emit2("open-tool", tool.id)
            }, [
              createBaseVNode("div", null, [
                createBaseVNode("div", _hoisted_14$4, [
                  createBaseVNode("div", _hoisted_15$3, toDisplayString(tool.icon), 1),
                  createBaseVNode("div", _hoisted_16$3, [
                    createBaseVNode("span", _hoisted_17$3, toDisplayString(tool.category), 1),
                    createBaseVNode("button", {
                      class: "w-6 h-6 flex items-center justify-center rounded transition-colors hover:bg-white/10",
                      title: isFavorited(tool.id) ? "取消收藏" : "添加收藏",
                      onClick: withModifiers(($event) => unref(navStore).toggleFavorite(tool.id), ["stop"])
                    }, [
                      (openBlock(), createElementBlock("svg", {
                        class: normalizeClass(["w-3.5 h-3.5 transition-colors", isFavorited(tool.id) ? "text-amber-400 fill-amber-400" : "text-zinc-500 group-hover:text-zinc-300"]),
                        viewBox: "0 0 24 24",
                        stroke: "currentColor",
                        "stroke-width": "1.8"
                      }, [..._cache[5] || (_cache[5] = [
                        createBaseVNode("path", {
                          "stroke-linecap": "round",
                          "stroke-linejoin": "round",
                          d: "M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z"
                        }, null, -1)
                      ])], 2))
                    ], 8, _hoisted_18$3)
                  ])
                ]),
                createBaseVNode("h3", _hoisted_19$3, toDisplayString(tool.name), 1),
                createBaseVNode("p", _hoisted_20$3, toDisplayString(tool.description), 1)
              ]),
              createBaseVNode("div", _hoisted_21$3, [
                createBaseVNode("span", _hoisted_22$3, "#" + toDisplayString(tool.id), 1),
                _cache[6] || (_cache[6] = createBaseVNode("span", { class: "opacity-0 group-hover:opacity-100 transition-opacity text-indigo-400 font-medium flex items-center gap-1" }, " 打开工具 → ", -1))
              ])
            ], 8, _hoisted_13$4);
          }), 128))
        ]))
      ]);
    };
  }
});
const _hoisted_1$8 = { class: "space-y-4 p-4" };
const _hoisted_2$6 = {
  class: "flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-2.5",
  style: { "background": "var(--color-bg-base)", "border-color": "var(--panel-border)" }
};
const _hoisted_3$6 = { class: "min-w-0 flex-1" };
const _hoisted_4$6 = { class: "flex items-center gap-2" };
const _hoisted_5$5 = {
  class: "text-[11px] font-medium",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_6$4 = {
  key: 0,
  class: "mt-0.5 truncate text-[10px] font-mono",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_7$4 = { class: "flex shrink-0 flex-wrap gap-2" };
const _hoisted_8$3 = ["disabled"];
const _hoisted_9$3 = ["disabled"];
const _hoisted_10$3 = {
  key: 0,
  class: "rounded-lg border px-3 py-2 text-[11px]",
  style: { "background": "rgba(239, 68, 68, 0.08)", "border-color": "rgba(239, 68, 68, 0.28)", "color": "#fca5a5" },
  role: "alert"
};
const _hoisted_11$3 = {
  key: 1,
  class: "rounded-lg border px-3 py-2 text-[11px]",
  style: { "background": "rgba(245, 158, 11, 0.08)", "border-color": "rgba(245, 158, 11, 0.28)", "color": "#fcd34d" },
  role: "status"
};
const _hoisted_12$3 = {
  key: 2,
  class: "space-y-3 rounded-lg border p-3",
  style: { "background": "var(--color-bg-base)", "border-color": "var(--panel-border)" }
};
const _hoisted_13$3 = { class: "flex flex-wrap items-center justify-between gap-2" };
const _hoisted_14$3 = { class: "min-w-0" };
const _hoisted_15$2 = {
  class: "text-[11px] font-semibold truncate",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_16$2 = {
  class: "text-[10px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_17$2 = { class: "flex flex-wrap items-center gap-2" };
const _hoisted_18$2 = { class: "grid gap-3 sm:grid-cols-2 lg:grid-cols-4" };
const _hoisted_19$2 = { class: "mb-1 flex items-center justify-between text-[10px]" };
const _hoisted_20$2 = {
  class: "font-mono",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_21$2 = ["value", "disabled"];
const _hoisted_22$2 = { class: "mb-1 flex items-center justify-between text-[10px]" };
const _hoisted_23$2 = {
  class: "font-mono",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_24$2 = ["value"];
const _hoisted_25$2 = { class: "mb-1 flex items-center justify-between text-[10px]" };
const _hoisted_26$2 = {
  class: "font-mono",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_27$2 = ["value"];
const _hoisted_28$2 = ["value"];
const _hoisted_29$2 = {
  key: 0,
  class: "rounded-md border px-2.5 py-1.5 text-[10px]",
  style: { "background": "rgba(245, 158, 11, 0.08)", "border-color": "rgba(245, 158, 11, 0.28)", "color": "#fcd34d" }
};
const _hoisted_30$2 = {
  class: "inline-flex cursor-pointer items-center gap-2 text-[11px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_31$2 = ["checked"];
const _hoisted_32$2 = {
  class: "border-t pt-3",
  style: { "border-color": "var(--panel-border)" }
};
const _hoisted_33$2 = { class: "mb-2 flex flex-wrap items-center justify-between gap-2" };
const _hoisted_34$2 = { class: "flex flex-wrap items-center gap-1" };
const _hoisted_35$2 = ["onClick"];
const _hoisted_36$2 = { class: "grid gap-3 sm:grid-cols-[260px_minmax(0,1fr)] items-center" };
const _hoisted_37$2 = ["src"];
const _hoisted_38$2 = ["src", "alt"];
const _hoisted_39$2 = { class: "space-y-2" };
const _hoisted_40$2 = { class: "mb-0.5 flex items-center justify-between text-[10px]" };
const _hoisted_41$2 = {
  class: "font-mono",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_42$2 = ["value"];
const _hoisted_43$2 = { class: "mb-0.5 flex items-center justify-between text-[10px]" };
const _hoisted_44$2 = {
  class: "font-mono",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_45$2 = ["value", "disabled"];
const _hoisted_46$2 = { class: "mb-0.5 flex items-center justify-between text-[10px]" };
const _hoisted_47$2 = {
  class: "font-mono",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_48$2 = ["value", "disabled"];
const _hoisted_49$2 = {
  key: 1,
  class: "border-t pt-3",
  style: { "border-color": "var(--panel-border)" }
};
const _hoisted_50$2 = { class: "grid gap-2.5 sm:grid-cols-2" };
const _hoisted_51$1 = {
  class: "truncate text-[10px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_52$1 = ["checked", "onChange"];
const _hoisted_53$1 = ["min", "max", "step", "value", "onInput"];
const _hoisted_54$1 = ["value", "onChange"];
const _hoisted_55$1 = ["value"];
const _hoisted_56$1 = ["value", "onChange"];
const _hoisted_57$1 = { class: "flex flex-wrap items-center gap-2" };
const _hoisted_58$1 = { class: "flex flex-wrap gap-1" };
const _hoisted_59$1 = ["onClick"];
const _hoisted_60$1 = {
  key: 3,
  class: "grid max-h-[440px] gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3"
};
const _hoisted_61$1 = { class: "relative aspect-[16/9] overflow-hidden bg-black/40" };
const _hoisted_62$1 = ["src", "alt"];
const _hoisted_63$1 = {
  key: 1,
  class: "flex h-full w-full items-center justify-center text-[10px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_64$1 = ["title", "onClick"];
const _hoisted_65$1 = { class: "flex flex-1 flex-col justify-between gap-2 p-2.5" };
const _hoisted_66 = {
  class: "truncate text-[11px] font-medium",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_67 = {
  key: 0,
  class: "mt-0.5 text-[10px]",
  style: { "color": "#fca5a5" }
};
const _hoisted_68 = {
  key: 1,
  class: "mt-0.5 truncate text-[10px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_69 = ["disabled", "onClick"];
const _hoisted_70 = {
  key: 4,
  class: "rounded-lg border border-dashed py-8 text-center text-[11px]",
  style: { "border-color": "var(--panel-border)", "color": "var(--color-text-tertiary)" }
};
const _sfc_main$8 = /* @__PURE__ */ defineComponent({
  __name: "WorkshopWallpaperSettings",
  setup(__props) {
    const wallpaperStore = useWallpaperStore();
    const searchQuery = /* @__PURE__ */ ref("");
    const filterType = /* @__PURE__ */ ref("all");
    const cropBoxRef = /* @__PURE__ */ ref(null);
    const dragMode = /* @__PURE__ */ ref("none");
    const dragStart = /* @__PURE__ */ ref({ clientX: 0, clientY: 0, left: 0, top: 0, size: 100 });
    const discovery = computed(() => wallpaperStore.state.discovery);
    const playback = computed(() => wallpaperStore.state.playback);
    const activeItem = computed(() => wallpaperStore.activeItem);
    const cropX = computed(() => playback.value.cropX ?? 50);
    const cropY = computed(() => playback.value.cropY ?? 50);
    const cropZoom = computed(() => playback.value.cropZoom ?? 100);
    const cropBoxRect = computed(() => {
      const size = 1e4 / Math.max(100, cropZoom.value);
      const maxOffset = Math.max(0, 100 - size);
      const left = cropX.value / 100 * maxOffset;
      const top = cropY.value / 100 * maxOffset;
      return { left, top, size };
    });
    function applyBoxGeometry(left, top, size) {
      const clampedSize = Math.max(40, Math.min(100, size));
      const maxOffset = Math.max(0, 100 - clampedSize);
      const clampedLeft = Math.max(0, Math.min(maxOffset, left));
      const clampedTop = Math.max(0, Math.min(maxOffset, top));
      const nextZoom = Math.max(100, Math.min(250, Math.round(1e4 / clampedSize)));
      const nextX = maxOffset > 0.01 ? Math.round(clampedLeft / maxOffset * 100) : 50;
      const nextY = maxOffset > 0.01 ? Math.round(clampedTop / maxOffset * 100) : 50;
      wallpaperStore.state.playback.cropZoom = nextZoom;
      wallpaperStore.state.playback.cropX = nextX;
      wallpaperStore.state.playback.cropY = nextY;
    }
    function startMoveCrop(event) {
      event.stopPropagation();
      dragMode.value = "move";
      dragStart.value = {
        clientX: event.clientX,
        clientY: event.clientY,
        left: cropBoxRect.value.left,
        top: cropBoxRect.value.top,
        size: cropBoxRect.value.size
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    function startResizeCrop(event) {
      event.stopPropagation();
      dragMode.value = "resize";
      dragStart.value = {
        clientX: event.clientX,
        clientY: event.clientY,
        left: cropBoxRect.value.left,
        top: cropBoxRect.value.top,
        size: cropBoxRect.value.size
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    function handleCropBoxPointerDown(event) {
      const container = cropBoxRef.value;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const clickX = (event.clientX - rect.left) / rect.width * 100;
      const clickY = (event.clientY - rect.top) / rect.height * 100;
      const size = cropZoom.value <= 102 ? Math.round(1e4 / 135) : cropBoxRect.value.size;
      applyBoxGeometry(clickX - size / 2, clickY - size / 2, size);
      commitCropPlayback();
    }
    function handleCropPointerMove(event) {
      if (dragMode.value === "none") return;
      const container = cropBoxRef.value;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dxPct = (event.clientX - dragStart.value.clientX) / rect.width * 100;
      const dyPct = (event.clientY - dragStart.value.clientY) / rect.height * 100;
      if (dragMode.value === "move") {
        applyBoxGeometry(dragStart.value.left + dxPct, dragStart.value.top + dyPct, dragStart.value.size);
      } else if (dragMode.value === "resize") {
        const delta = Math.abs(dxPct) >= Math.abs(dyPct) ? dxPct : dyPct;
        applyBoxGeometry(dragStart.value.left, dragStart.value.top, dragStart.value.size + delta);
      }
    }
    function commitCropPlayback() {
      void wallpaperStore.updatePlayback({
        cropX: cropX.value,
        cropY: cropY.value,
        cropZoom: cropZoom.value
      });
    }
    function handleCropPointerUp() {
      if (dragMode.value === "none") return;
      dragMode.value = "none";
      commitCropPlayback();
    }
    function handleCropWheel(event) {
      event.preventDefault();
      const delta = event.deltaY < 0 ? 15 : -15;
      const nextZoom = Math.max(100, Math.min(250, cropZoom.value + delta));
      void wallpaperStore.updatePlayback({ cropZoom: nextZoom });
    }
    function setCropZoomPreset(zoom) {
      void wallpaperStore.updatePlayback({ cropZoom: zoom });
    }
    function resetCrop() {
      void wallpaperStore.updatePlayback({ cropX: 50, cropY: 50, cropZoom: 100 });
    }
    const filteredItems = computed(() => {
      const query = searchQuery.value.trim().toLowerCase();
      const favSet = new Set(wallpaperStore.state.favorites);
      return wallpaperStore.state.items.filter((item) => {
        if (filterType.value === "favorites" && !favSet.has(item.id)) return false;
        if (filterType.value !== "all" && filterType.value !== "favorites" && item.type !== filterType.value) {
          return false;
        }
        if (!query) return true;
        return item.title.toLowerCase().includes(query) || item.id.includes(query) || item.tags.some((t) => t.toLowerCase().includes(query));
      });
    });
    const activePropertyList = computed(() => {
      const item = activeItem.value;
      if (!item) return [];
      return Object.values(item.properties);
    });
    function isFavorite(id) {
      return wallpaperStore.state.favorites.includes(id);
    }
    function typeLabel(type) {
      const map = {
        video: "Video",
        web: "Web",
        scene: "Scene",
        application: "App",
        unknown: "未知"
      };
      return map[type];
    }
    function typeBadgeStyle(item) {
      if (!item.supported) {
        return {
          background: "rgba(239, 68, 68, 0.16)",
          color: "#fca5a5",
          borderColor: "rgba(239, 68, 68, 0.35)"
        };
      }
      if (item.type === "video") {
        return {
          background: "rgba(99, 102, 241, 0.18)",
          color: "#a5b4fc",
          borderColor: "rgba(99, 102, 241, 0.35)"
        };
      }
      if (item.type === "web") {
        return {
          background: "rgba(16, 185, 129, 0.18)",
          color: "#6ee7b7",
          borderColor: "rgba(16, 185, 129, 0.35)"
        };
      }
      return {
        background: "rgba(245, 158, 11, 0.18)",
        color: "#fcd34d",
        borderColor: "rgba(245, 158, 11, 0.35)"
      };
    }
    function getPropertyValue(key, fallback) {
      const id = activeItem.value?.id;
      if (!id) return fallback;
      const saved = wallpaperStore.state.userProperties[id];
      return saved && key in saved ? saved[key] : fallback;
    }
    function handleOpacityInput(event) {
      const val = Number(event.target.value);
      void wallpaperStore.updatePlayback({ opacity: val });
    }
    function handleBlurInput(event) {
      const val = Number(event.target.value);
      void wallpaperStore.updatePlayback({ blur: val });
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$8, [
        createBaseVNode("div", _hoisted_2$6, [
          createBaseVNode("div", _hoisted_3$6, [
            createBaseVNode("div", _hoisted_4$6, [
              createBaseVNode("span", {
                class: "h-2 w-2 rounded-full",
                style: normalizeStyle({ background: discovery.value.workshopPath ? "var(--color-success)" : "var(--color-text-disabled)" })
              }, null, 4),
              createBaseVNode("p", _hoisted_5$5, toDisplayString(discovery.value.workshopPath ? `已定位创意工坊目录（共 ${unref(wallpaperStore).state.items.length} 个壁纸）` : "未自动检测到 Steam Wallpaper Engine 创意工坊目录（431960）"), 1)
            ]),
            discovery.value.workshopPath ? (openBlock(), createElementBlock("p", _hoisted_6$4, toDisplayString(discovery.value.workshopPath), 1)) : createCommentVNode("", true),
            _cache[12] || (_cache[12] = createBaseVNode("p", {
              class: "mt-0.5 text-[10px]",
              style: { "color": "var(--color-text-tertiary)" }
            }, " Video / Web 壁纸由应用内直接渲染；Scene 壁纸当前仅在应用内显示静态预览（不会改动你的桌面壁纸）；Steam 原始目录保持只读。 ", -1))
          ]),
          createBaseVNode("div", _hoisted_7$4, [
            createBaseVNode("button", {
              type: "button",
              class: "cursor-pointer rounded-md px-2.5 py-1.5 text-[11px] font-medium text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45",
              style: { "background": "var(--color-accent)" },
              disabled: unref(wallpaperStore).isScanning,
              onClick: _cache[0] || (_cache[0] = ($event) => unref(wallpaperStore).scan())
            }, toDisplayString(unref(wallpaperStore).isScanning ? "扫描中..." : "重新扫描"), 9, _hoisted_8$3),
            createBaseVNode("button", {
              type: "button",
              class: "cursor-pointer rounded-md border px-2.5 py-1.5 text-[11px] transition hover:bg-white/[0.04] disabled:opacity-45",
              style: { "background": "var(--control-bg)", "border-color": "var(--panel-border)", "color": "var(--color-text-secondary)" },
              disabled: unref(wallpaperStore).isScanning,
              onClick: _cache[1] || (_cache[1] = ($event) => unref(wallpaperStore).selectWorkshopDir())
            }, " 手动选择目录 ", 8, _hoisted_9$3)
          ])
        ]),
        unref(wallpaperStore).error ? (openBlock(), createElementBlock("p", _hoisted_10$3, toDisplayString(unref(wallpaperStore).error), 1)) : createCommentVNode("", true),
        unref(wallpaperStore).sceneNotice ? (openBlock(), createElementBlock("p", _hoisted_11$3, toDisplayString(unref(wallpaperStore).sceneNotice), 1)) : createCommentVNode("", true),
        activeItem.value ? (openBlock(), createElementBlock("div", _hoisted_12$3, [
          createBaseVNode("div", _hoisted_13$3, [
            createBaseVNode("div", _hoisted_14$3, [
              createBaseVNode("p", _hoisted_15$2, " 当前壁纸：" + toDisplayString(activeItem.value.title), 1),
              createBaseVNode("p", _hoisted_16$2, " ID: " + toDisplayString(activeItem.value.id) + " · 类型: " + toDisplayString(typeLabel(activeItem.value.type)), 1)
            ]),
            createBaseVNode("div", _hoisted_17$2, [
              createBaseVNode("button", {
                type: "button",
                class: "cursor-pointer rounded-md border px-2.5 py-1 text-[11px] transition hover:bg-white/[0.04]",
                style: { "background": "var(--control-bg)", "border-color": "var(--panel-border)", "color": "var(--color-text-primary)" },
                onClick: _cache[2] || (_cache[2] = ($event) => unref(wallpaperStore).updatePlayback({ paused: !playback.value.paused }))
              }, toDisplayString(playback.value.paused ? "恢复播放" : "暂停"), 1),
              createBaseVNode("button", {
                type: "button",
                class: "cursor-pointer rounded-md border px-2.5 py-1 text-[11px] transition hover:bg-white/[0.04]",
                style: { "background": "var(--control-bg)", "border-color": "var(--panel-border)", "color": "var(--color-text-primary)" },
                onClick: _cache[3] || (_cache[3] = ($event) => unref(wallpaperStore).updatePlayback({ muted: !playback.value.muted }))
              }, toDisplayString(playback.value.muted ? "已静音" : "声音开启"), 1),
              createBaseVNode("button", {
                type: "button",
                class: "cursor-pointer rounded-md border px-2.5 py-1 text-[11px] transition hover:bg-white/[0.04]",
                style: { "background": "transparent", "border-color": "var(--panel-border)", "color": "#fca5a5" },
                onClick: _cache[4] || (_cache[4] = ($event) => unref(wallpaperStore).clearWallpaper())
              }, " 停用壁纸 ")
            ])
          ]),
          createBaseVNode("div", _hoisted_18$2, [
            createBaseVNode("div", null, [
              createBaseVNode("div", _hoisted_19$2, [
                _cache[13] || (_cache[13] = createBaseVNode("span", { style: { "color": "var(--color-text-secondary)" } }, "音量", -1)),
                createBaseVNode("span", _hoisted_20$2, toDisplayString(playback.value.volume) + "%", 1)
              ]),
              createBaseVNode("input", {
                type: "range",
                min: "0",
                max: "100",
                step: "1",
                class: "h-1.5 w-full cursor-pointer accent-indigo-500",
                value: playback.value.volume,
                disabled: playback.value.muted,
                onInput: _cache[5] || (_cache[5] = ($event) => unref(wallpaperStore).updatePlayback({ volume: Number($event.target.value) }))
              }, null, 40, _hoisted_21$2)
            ]),
            createBaseVNode("div", null, [
              createBaseVNode("div", _hoisted_22$2, [
                _cache[14] || (_cache[14] = createBaseVNode("span", { style: { "color": "var(--color-text-secondary)" } }, "透明度", -1)),
                createBaseVNode("span", _hoisted_23$2, toDisplayString(playback.value.opacity ?? 85) + "%", 1)
              ]),
              createBaseVNode("input", {
                type: "range",
                min: "0",
                max: "100",
                step: "1",
                class: "h-1.5 w-full cursor-pointer accent-indigo-500",
                value: playback.value.opacity ?? 85,
                onInput: handleOpacityInput
              }, null, 40, _hoisted_24$2)
            ]),
            createBaseVNode("div", null, [
              createBaseVNode("div", _hoisted_25$2, [
                _cache[15] || (_cache[15] = createBaseVNode("span", { style: { "color": "var(--color-text-secondary)" } }, "背景虚化", -1)),
                createBaseVNode("span", _hoisted_26$2, toDisplayString(playback.value.blur ?? 0) + "px", 1)
              ]),
              createBaseVNode("input", {
                type: "range",
                min: "0",
                max: "40",
                step: "1",
                class: "h-1.5 w-full cursor-pointer accent-indigo-500",
                value: playback.value.blur ?? 0,
                onInput: handleBlurInput
              }, null, 40, _hoisted_27$2)
            ]),
            createBaseVNode("div", null, [
              _cache[17] || (_cache[17] = createBaseVNode("div", { class: "mb-1 flex items-center justify-between text-[10px]" }, [
                createBaseVNode("span", { style: { "color": "var(--color-text-secondary)" } }, "画面比例")
              ], -1)),
              createBaseVNode("select", {
                class: "w-full rounded-md border px-2 py-1 text-[11px] outline-none",
                style: { "background": "var(--control-bg)", "border-color": "var(--panel-border)", "color": "var(--color-text-primary)" },
                value: playback.value.fit,
                onChange: _cache[6] || (_cache[6] = ($event) => unref(wallpaperStore).updatePlayback({ fit: $event.target.value }))
              }, [..._cache[16] || (_cache[16] = [
                createBaseVNode("option", { value: "cover" }, "铺满裁剪 (Cover)", -1),
                createBaseVNode("option", { value: "contain" }, "完整显示 (Contain，不裁剪)", -1),
                createBaseVNode("option", { value: "fill" }, "拉伸铺满 (Fill)", -1)
              ])], 40, _hoisted_28$2)
            ])
          ]),
          activeItem.value.type === "scene" ? (openBlock(), createElementBlock("p", _hoisted_29$2, " 提示：Scene 场景壁纸在应用内仅显示创意工坊的缩略预览图（分辨率通常较低），如需应用内 4K 清晰原画动态效果，请选择 Video 或 Web 类型壁纸。 ")) : createCommentVNode("", true),
          createBaseVNode("label", _hoisted_30$2, [
            createBaseVNode("input", {
              type: "checkbox",
              class: "accent-indigo-500",
              checked: playback.value.pauseOnMinimize,
              onChange: _cache[7] || (_cache[7] = ($event) => unref(wallpaperStore).updatePlayback({ pauseOnMinimize: $event.target.checked }))
            }, null, 40, _hoisted_31$2),
            _cache[18] || (_cache[18] = createTextVNode(" 应用最小化或隐藏时自动暂停壁纸渲染以节省性能 ", -1))
          ]),
          createBaseVNode("div", _hoisted_32$2, [
            createBaseVNode("div", _hoisted_33$2, [
              _cache[19] || (_cache[19] = createBaseVNode("div", null, [
                createBaseVNode("p", {
                  class: "text-[11px] font-medium",
                  style: { "color": "var(--color-text-secondary)" }
                }, "自定义裁剪区域"),
                createBaseVNode("p", {
                  class: "text-[10px]",
                  style: { "color": "var(--color-text-tertiary)" }
                }, "直接拖拽高亮框移动取景位置，拖动右下角手柄或滚轮调整裁剪范围")
              ], -1)),
              createBaseVNode("div", _hoisted_34$2, [
                (openBlock(), createElementBlock(Fragment, null, renderList([100, 125, 150, 200], (preset) => {
                  return createBaseVNode("button", {
                    key: preset,
                    type: "button",
                    class: "cursor-pointer rounded border px-1.5 py-0.5 text-[10px] transition",
                    style: normalizeStyle(
                      Math.abs(cropZoom.value - preset) <= 2 ? { background: "var(--color-accent)", borderColor: "var(--color-accent)", color: "#fff" } : { background: "var(--control-bg)", borderColor: "var(--panel-border)", color: "var(--color-text-secondary)" }
                    ),
                    onClick: ($event) => setCropZoomPreset(preset)
                  }, toDisplayString(preset === 100 ? "全图" : `${preset}%`), 13, _hoisted_35$2);
                }), 64)),
                createBaseVNode("button", {
                  type: "button",
                  class: "cursor-pointer rounded border px-2 py-0.5 text-[10px] transition hover:bg-white/[0.04]",
                  style: { "background": "var(--control-bg)", "border-color": "var(--panel-border)", "color": "var(--color-text-secondary)" },
                  onClick: resetCrop
                }, " 重置 ")
              ])
            ]),
            createBaseVNode("div", _hoisted_36$2, [
              createBaseVNode("div", {
                ref_key: "cropBoxRef",
                ref: cropBoxRef,
                class: "relative aspect-[16/9] cursor-pointer overflow-hidden rounded-lg border select-none bg-black/60",
                style: { "border-color": "var(--panel-border)" },
                onPointerdown: handleCropBoxPointerDown,
                onPointermove: handleCropPointerMove,
                onPointerup: handleCropPointerUp,
                onPointercancel: handleCropPointerUp,
                onWheel: handleCropWheel
              }, [
                activeItem.value.type === "video" && activeItem.value.entryUrl ? (openBlock(), createElementBlock("video", {
                  key: 0,
                  src: activeItem.value.entryUrl,
                  class: "h-full w-full object-contain pointer-events-none",
                  autoplay: "",
                  loop: "",
                  muted: "",
                  playsinline: ""
                }, null, 8, _hoisted_37$2)) : activeItem.value.previewUrl ? (openBlock(), createElementBlock("img", {
                  key: 1,
                  src: activeItem.value.previewUrl,
                  alt: activeItem.value.title,
                  class: "h-full w-full object-contain pointer-events-none"
                }, null, 8, _hoisted_38$2)) : createCommentVNode("", true),
                createBaseVNode("div", {
                  class: "absolute cursor-move border-2 border-indigo-400",
                  style: normalizeStyle([{ "box-shadow": "0 0 0 9999px rgba(0, 0, 0, 0.56)" }, {
                    left: `${cropBoxRect.value.left}%`,
                    top: `${cropBoxRect.value.top}%`,
                    width: `${cropBoxRect.value.size}%`,
                    height: `${cropBoxRect.value.size}%`
                  }]),
                  onPointerdown: startMoveCrop
                }, [
                  _cache[20] || (_cache[20] = createStaticVNode('<div class="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35"><div class="border-r border-b border-white/60"></div><div class="border-r border-b border-white/60"></div><div class="border-b border-white/60"></div><div class="border-r border-b border-white/60"></div><div class="border-r border-b border-white/60"></div><div class="border-b border-white/60"></div><div class="border-r border-white/60"></div><div class="border-r border-white/60"></div><div></div></div>', 1)),
                  createBaseVNode("div", {
                    class: "absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-sm border border-white bg-indigo-500 shadow",
                    title: "拖拽调整裁剪范围",
                    onPointerdown: startResizeCrop
                  }, null, 32)
                ], 36)
              ], 544),
              createBaseVNode("div", _hoisted_39$2, [
                createBaseVNode("div", null, [
                  createBaseVNode("div", _hoisted_40$2, [
                    _cache[21] || (_cache[21] = createBaseVNode("span", { style: { "color": "var(--color-text-secondary)" } }, "区域放大 (框越小放大越多)", -1)),
                    createBaseVNode("span", _hoisted_41$2, toDisplayString(cropZoom.value) + "%", 1)
                  ]),
                  createBaseVNode("input", {
                    type: "range",
                    min: "100",
                    max: "250",
                    step: "5",
                    class: "h-1.5 w-full cursor-pointer accent-indigo-500",
                    value: cropZoom.value,
                    onInput: _cache[8] || (_cache[8] = ($event) => unref(wallpaperStore).updatePlayback({ cropZoom: Number($event.target.value) }))
                  }, null, 40, _hoisted_42$2)
                ]),
                createBaseVNode("div", null, [
                  createBaseVNode("div", _hoisted_43$2, [
                    _cache[22] || (_cache[22] = createBaseVNode("span", { style: { "color": "var(--color-text-secondary)" } }, "水平位置 (X)", -1)),
                    createBaseVNode("span", _hoisted_44$2, toDisplayString(cropX.value) + "%", 1)
                  ]),
                  createBaseVNode("input", {
                    type: "range",
                    min: "0",
                    max: "100",
                    step: "1",
                    class: "h-1.5 w-full cursor-pointer accent-indigo-500",
                    value: cropX.value,
                    disabled: cropZoom.value <= 100,
                    onInput: _cache[9] || (_cache[9] = ($event) => unref(wallpaperStore).updatePlayback({ cropX: Number($event.target.value) }))
                  }, null, 40, _hoisted_45$2)
                ]),
                createBaseVNode("div", null, [
                  createBaseVNode("div", _hoisted_46$2, [
                    _cache[23] || (_cache[23] = createBaseVNode("span", { style: { "color": "var(--color-text-secondary)" } }, "垂直位置 (Y)", -1)),
                    createBaseVNode("span", _hoisted_47$2, toDisplayString(cropY.value) + "%", 1)
                  ]),
                  createBaseVNode("input", {
                    type: "range",
                    min: "0",
                    max: "100",
                    step: "1",
                    class: "h-1.5 w-full cursor-pointer accent-indigo-500",
                    value: cropY.value,
                    disabled: cropZoom.value <= 100,
                    onInput: _cache[10] || (_cache[10] = ($event) => unref(wallpaperStore).updatePlayback({ cropY: Number($event.target.value) }))
                  }, null, 40, _hoisted_48$2)
                ])
              ])
            ])
          ]),
          activeItem.value.type === "web" && activePropertyList.value.length ? (openBlock(), createElementBlock("div", _hoisted_49$2, [
            _cache[24] || (_cache[24] = createBaseVNode("p", {
              class: "mb-2 text-[11px] font-medium",
              style: { "color": "var(--color-text-secondary)" }
            }, "壁纸自定义属性", -1)),
            createBaseVNode("div", _hoisted_50$2, [
              (openBlock(true), createElementBlock(Fragment, null, renderList(activePropertyList.value, (prop) => {
                return openBlock(), createElementBlock("div", {
                  key: prop.key,
                  class: "flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5",
                  style: { "background": "var(--control-bg)", "border-color": "var(--panel-border)" }
                }, [
                  createBaseVNode("span", _hoisted_51$1, toDisplayString(prop.text), 1),
                  prop.type === "bool" ? (openBlock(), createElementBlock("input", {
                    key: 0,
                    type: "checkbox",
                    class: "accent-indigo-500",
                    checked: Boolean(getPropertyValue(prop.key, prop.value)),
                    onChange: ($event) => unref(wallpaperStore).setUserProperty(activeItem.value.id, prop.key, $event.target.checked)
                  }, null, 40, _hoisted_52$1)) : prop.type === "slider" ? (openBlock(), createElementBlock("input", {
                    key: 1,
                    type: "range",
                    min: prop.min ?? 0,
                    max: prop.max ?? 100,
                    step: prop.step ?? 1,
                    class: "w-24 accent-indigo-500",
                    value: Number(getPropertyValue(prop.key, prop.value) ?? 0),
                    onInput: ($event) => unref(wallpaperStore).setUserProperty(activeItem.value.id, prop.key, Number($event.target.value))
                  }, null, 40, _hoisted_53$1)) : prop.type === "combo" && prop.options?.length ? (openBlock(), createElementBlock("select", {
                    key: 2,
                    class: "max-w-[120px] rounded border px-1.5 py-0.5 text-[10px]",
                    style: { "background": "var(--color-bg-base)", "border-color": "var(--panel-border)", "color": "var(--color-text-primary)" },
                    value: String(getPropertyValue(prop.key, prop.value) ?? ""),
                    onChange: ($event) => unref(wallpaperStore).setUserProperty(activeItem.value.id, prop.key, $event.target.value)
                  }, [
                    (openBlock(true), createElementBlock(Fragment, null, renderList(prop.options, (opt) => {
                      return openBlock(), createElementBlock("option", {
                        key: String(opt.value),
                        value: String(opt.value)
                      }, toDisplayString(opt.label), 9, _hoisted_55$1);
                    }), 128))
                  ], 40, _hoisted_54$1)) : (openBlock(), createElementBlock("input", {
                    key: 3,
                    type: "text",
                    class: "w-24 rounded border px-1.5 py-0.5 text-[10px]",
                    style: { "background": "var(--color-bg-base)", "border-color": "var(--panel-border)", "color": "var(--color-text-primary)" },
                    value: String(getPropertyValue(prop.key, prop.value) ?? ""),
                    onChange: ($event) => unref(wallpaperStore).setUserProperty(activeItem.value.id, prop.key, $event.target.value)
                  }, null, 40, _hoisted_56$1))
                ]);
              }), 128))
            ])
          ])) : createCommentVNode("", true)
        ])) : createCommentVNode("", true),
        createBaseVNode("div", _hoisted_57$1, [
          withDirectives(createBaseVNode("input", {
            "onUpdate:modelValue": _cache[11] || (_cache[11] = ($event) => searchQuery.value = $event),
            type: "search",
            placeholder: "搜索壁纸名称、ID 或标签...",
            class: "min-w-[180px] flex-1 rounded-md border px-2.5 py-1.5 text-[11px] outline-none",
            style: { "background": "var(--color-bg-base)", "border-color": "var(--panel-border)", "color": "var(--color-text-primary)" }
          }, null, 512), [
            [vModelText, searchQuery.value]
          ]),
          createBaseVNode("div", _hoisted_58$1, [
            (openBlock(), createElementBlock(Fragment, null, renderList([
              { id: "all", label: "全部" },
              { id: "favorites", label: "收藏" },
              { id: "video", label: "Video" },
              { id: "web", label: "Web" },
              { id: "scene", label: "Scene" }
            ], (tab) => {
              return createBaseVNode("button", {
                key: tab.id,
                type: "button",
                class: "cursor-pointer rounded-md border px-2.5 py-1 text-[10px] transition",
                style: normalizeStyle(
                  filterType.value === tab.id ? { background: "var(--color-accent)", borderColor: "var(--color-accent)", color: "#fff" } : { background: "var(--control-bg)", borderColor: "var(--panel-border)", color: "var(--color-text-secondary)" }
                ),
                onClick: ($event) => filterType.value = tab.id
              }, toDisplayString(tab.label), 13, _hoisted_59$1);
            }), 64))
          ])
        ]),
        filteredItems.value.length ? (openBlock(), createElementBlock("div", _hoisted_60$1, [
          (openBlock(true), createElementBlock(Fragment, null, renderList(filteredItems.value, (item) => {
            return openBlock(), createElementBlock("div", {
              key: item.id,
              class: "group flex flex-col overflow-hidden rounded-lg border transition",
              style: normalizeStyle({
                background: "var(--color-bg-base)",
                borderColor: activeItem.value?.id === item.id ? "var(--color-accent)" : "var(--panel-border)"
              })
            }, [
              createBaseVNode("div", _hoisted_61$1, [
                item.previewUrl ? (openBlock(), createElementBlock("img", {
                  key: 0,
                  src: item.previewUrl,
                  alt: item.title,
                  loading: "lazy",
                  class: "h-full w-full object-cover"
                }, null, 8, _hoisted_62$1)) : (openBlock(), createElementBlock("div", _hoisted_63$1, " 无预览图 ")),
                createBaseVNode("span", {
                  class: "absolute left-2 top-2 rounded border px-1.5 py-0.5 text-[9px] font-medium backdrop-blur-sm",
                  style: normalizeStyle(typeBadgeStyle(item))
                }, toDisplayString(typeLabel(item.type)), 5),
                createBaseVNode("button", {
                  type: "button",
                  class: "absolute right-2 top-2 cursor-pointer rounded-full px-1.5 py-0.5 text-[11px] backdrop-blur-sm transition",
                  style: normalizeStyle([{ "background": "rgba(9, 10, 13, 0.68)" }, { color: isFavorite(item.id) ? "#fbbf24" : "#9ca3af" }]),
                  title: isFavorite(item.id) ? "取消收藏" : "收藏壁纸",
                  onClick: ($event) => unref(wallpaperStore).toggleFavorite(item.id)
                }, toDisplayString(isFavorite(item.id) ? "★" : "☆"), 13, _hoisted_64$1)
              ]),
              createBaseVNode("div", _hoisted_65$1, [
                createBaseVNode("div", null, [
                  createBaseVNode("p", _hoisted_66, toDisplayString(item.title), 1),
                  !item.supported && item.unsupportedReason ? (openBlock(), createElementBlock("p", _hoisted_67, toDisplayString(item.unsupportedReason), 1)) : (openBlock(), createElementBlock("p", _hoisted_68, toDisplayString(item.description || `ID: ${item.id}`), 1))
                ]),
                createBaseVNode("button", {
                  type: "button",
                  class: "w-full cursor-pointer rounded-md px-2.5 py-1 text-[10px] font-medium transition disabled:cursor-not-allowed disabled:opacity-45",
                  style: normalizeStyle(
                    activeItem.value?.id === item.id ? { background: "var(--control-bg)", color: "var(--color-text-primary)" } : { background: "var(--color-accent)", color: "#fff" }
                  ),
                  disabled: !item.supported,
                  onClick: ($event) => activeItem.value?.id === item.id ? unref(wallpaperStore).clearWallpaper() : unref(wallpaperStore).applyWallpaper(item.id)
                }, toDisplayString(!item.supported ? "暂不支持" : activeItem.value?.id === item.id ? "取消应用" : "应用壁纸"), 13, _hoisted_69)
              ])
            ], 4);
          }), 128))
        ])) : (openBlock(), createElementBlock("div", _hoisted_70, toDisplayString(unref(wallpaperStore).state.items.length ? "没有符合筛选条件的壁纸。" : "暂未扫描到创意工坊壁纸，请确认已下载 Wallpaper Engine 创意工坊内容或手动选择 431960 目录。"), 1))
      ]);
    };
  }
});
const _hoisted_1$7 = { class: "h-full overflow-y-auto px-8 py-8 select-text" };
const _hoisted_2$5 = { class: "mx-auto max-w-3xl space-y-6" };
const _hoisted_3$5 = {
  class: "glass-panel rounded-xl border",
  style: { "background": "var(--panel-bg)", "border-color": "var(--panel-border)" },
  "aria-labelledby": "background-heading"
};
const _hoisted_4$5 = {
  class: "flex items-center gap-3 border-b px-4 py-3",
  style: { "border-color": "var(--panel-border)" }
};
const _hoisted_5$4 = {
  class: "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px]",
  style: { "background": "var(--control-bg)", "border-color": "var(--panel-border)", "color": "var(--color-text-secondary)" }
};
const _hoisted_6$3 = {
  class: "flex items-center gap-2 border-b px-4 py-2.5",
  style: { "border-color": "var(--panel-border)" }
};
const _hoisted_7$3 = {
  key: 1,
  class: "grid gap-4 p-4 lg:grid-cols-[220px_minmax(0,1fr)]"
};
const _hoisted_8$2 = {
  class: "relative aspect-[16/10] overflow-hidden rounded-xl border",
  style: { "background": "var(--color-bg-base)", "border-color": "var(--panel-border)" }
};
const _hoisted_9$2 = ["src"];
const _hoisted_10$2 = {
  class: "absolute inset-x-2 bottom-2 truncate rounded-md px-2 py-1 text-[10px] backdrop-blur-md",
  style: { "background": "rgba(9, 10, 13, 0.72)", "color": "var(--color-text-secondary)" }
};
const _hoisted_11$2 = {
  key: 1,
  class: "absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center"
};
const _hoisted_12$2 = {
  key: 2,
  class: "absolute inset-0 flex items-center justify-center",
  style: { "background": "rgba(9, 10, 13, 0.58)" },
  role: "status",
  "aria-label": "正在处理背景图片"
};
const _hoisted_13$2 = { class: "min-w-0 space-y-3" };
const _hoisted_14$2 = {
  key: 0,
  class: "rounded-lg border px-3 py-2 text-[11px]",
  style: { "background": "rgba(239, 68, 68, 0.08)", "border-color": "rgba(239, 68, 68, 0.28)", "color": "#fca5a5" },
  role: "alert"
};
const _hoisted_15$1 = {
  key: 1,
  class: "rounded-lg border px-3 py-2 text-[11px]",
  style: { "background": "var(--color-accent-muted)", "border-color": "var(--panel-border)", "color": "var(--color-text-secondary)" },
  role: "status"
};
const _hoisted_16$1 = { class: "flex flex-wrap gap-2" };
const _hoisted_17$1 = ["disabled"];
const _hoisted_18$1 = ["disabled"];
const _hoisted_19$1 = ["disabled"];
const _hoisted_20$1 = { class: "grid gap-4 sm:grid-cols-2" };
const _hoisted_21$1 = { class: "mb-2 flex items-center justify-between text-[11px]" };
const _hoisted_22$1 = {
  for: "settings-background-opacity",
  class: "rounded px-1.5 py-0.5 font-mono",
  style: { "background": "var(--control-bg)", "color": "var(--color-text-primary)" }
};
const _hoisted_23$1 = ["value", "disabled"];
const _hoisted_24$1 = { class: "mb-2 flex items-center justify-between text-[11px]" };
const _hoisted_25$1 = {
  for: "settings-background-blur",
  class: "rounded px-1.5 py-0.5 font-mono",
  style: { "background": "var(--control-bg)", "color": "var(--color-text-primary)" }
};
const _hoisted_26$1 = ["value", "disabled"];
const _hoisted_27$1 = { class: "flex flex-wrap gap-2" };
const _hoisted_28$1 = ["disabled"];
const _hoisted_29$1 = ["disabled"];
const _hoisted_30$1 = {
  class: "glass-panel rounded-xl border",
  style: { "background": "var(--panel-bg)", "border-color": "var(--panel-border)" }
};
const _hoisted_31$1 = {
  class: "divide-y",
  style: { "--tw-divide-opacity": "1" }
};
const _hoisted_32$1 = { class: "flex items-center justify-between gap-6 px-4 py-3" };
const _hoisted_33$1 = ["aria-checked"];
const _hoisted_34$1 = { class: "flex items-center justify-between gap-6 px-4 py-3" };
const _hoisted_35$1 = ["aria-checked"];
const _hoisted_36$1 = {
  class: "glass-panel rounded-xl border",
  style: { "background": "var(--panel-bg)", "border-color": "var(--panel-border)" }
};
const _hoisted_37$1 = { class: "space-y-3 px-4 py-4" };
const _hoisted_38$1 = { class: "min-w-0" };
const _hoisted_39$1 = {
  class: "text-xs font-medium",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_40$1 = {
  class: "mt-1 text-[11px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_41$1 = { class: "flex shrink-0 items-center gap-2" };
const _hoisted_42$1 = ["disabled", "onClick"];
const _hoisted_43$1 = ["disabled", "onClick"];
const _hoisted_44$1 = {
  key: 0,
  role: "alert",
  class: "text-[11px]",
  style: { "color": "var(--color-error)" }
};
const _hoisted_45$1 = {
  class: "glass-panel rounded-xl border",
  style: { "background": "var(--panel-bg)", "border-color": "var(--panel-border)" }
};
const _hoisted_46$1 = { class: "space-y-3 px-4 py-4 text-xs" };
const _hoisted_47$1 = { class: "flex items-center justify-between gap-4" };
const _hoisted_48$1 = {
  class: "text-right font-mono text-[11px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_49$1 = {
  key: 0,
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_50$1 = { class: "flex items-center justify-between gap-4" };
const _hoisted_51 = { key: 0 };
const _hoisted_52 = {
  class: "h-1.5 w-full overflow-hidden rounded-full",
  style: { "background": "var(--color-bg-muted)" }
};
const _hoisted_53 = {
  class: "mt-1 text-[10px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_54 = {
  key: 1,
  class: "rounded-lg border px-3 py-2",
  style: { "border-color": "var(--panel-border)", "background": "var(--control-bg)" }
};
const _hoisted_55 = {
  class: "mt-1 max-h-28 overflow-y-auto font-sans text-[11px] leading-relaxed whitespace-pre-wrap break-words",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_56 = { class: "flex flex-wrap items-center gap-2 pt-1" };
const _hoisted_57 = ["disabled"];
const _hoisted_58 = {
  key: 1,
  class: "text-[10px]",
  style: { "color": "var(--color-text-tertiary)" }
};
const _hoisted_59 = {
  class: "glass-panel rounded-xl border",
  style: { "background": "var(--panel-bg)", "border-color": "var(--panel-border)" }
};
const _hoisted_60 = { class: "space-y-3 px-4 py-4 text-xs" };
const _hoisted_61 = { class: "flex items-center justify-between gap-4" };
const _hoisted_62 = ["title"];
const _hoisted_63 = { class: "flex items-center justify-between gap-4" };
const _hoisted_64 = {
  class: "font-mono text-[11px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_65 = { class: "flex flex-wrap gap-2 pt-1" };
const _sfc_main$7 = /* @__PURE__ */ defineComponent({
  __name: "SettingsPanel",
  setup(__props) {
    const prefs = usePrefsStore();
    const backgroundSettings = useSettingsStore();
    const wallpaperStore = useWallpaperStore();
    const isWallpaperActive = computed(
      () => wallpaperStore.sourceMode === "workshop" ? wallpaperStore.hasWorkshopBackground : backgroundSettings.hasBackground
    );
    const version2 = /* @__PURE__ */ ref("");
    const dataDir = /* @__PURE__ */ ref("");
    const recordField = /* @__PURE__ */ ref(null);
    const shortcutError = /* @__PURE__ */ ref("");
    const shortcutSaving = /* @__PURE__ */ ref(false);
    const update = useUpdateStore();
    const installing = /* @__PURE__ */ ref(false);
    function formatBytes(value) {
      if (!value || value < 0) return "0 B";
      const units = ["B", "KB", "MB", "GB"];
      const index = Math.min(units.length - 1, Math.floor(Math.log(value) / Math.log(1024)));
      return `${(value / 1024 ** index).toFixed(index > 1 ? 1 : 0)} ${units[index]}`;
    }
    const publishedVersion = computed(() => {
      const latest = update.state.latestVersion;
      if (!latest || update.state.phase === "up-to-date") return "";
      return latest === update.state.currentVersion ? "" : latest;
    });
    const statusText = computed(() => {
      const state = update.state;
      switch (state.phase) {
        case "disabled":
          return state.message ?? "当前版本不支持在线更新";
        case "checking":
          return "正在检查更新…";
        case "available":
          return `发现新版本 v${state.latestVersion ?? ""}，正在后台下载`;
        case "downloading":
          return `正在下载 ${update.downloadPercent}%`;
        case "downloaded":
          return "下载及完整性校验完成，等待手动确认安装";
        case "installing":
          return "正在退出并安装…";
        case "up-to-date":
          return "已是最新版本";
        case "error":
          return state.message ?? "检查更新失败";
        default:
          return "尚未检查";
      }
    });
    const statusColor = computed(() => {
      const phase = update.state.phase;
      if (phase === "error") return "var(--color-error)";
      if (phase === "downloaded" || phase === "up-to-date") return "var(--color-success)";
      if (phase === "available" || phase === "downloading") return "var(--color-accent-hover)";
      return "var(--color-text-secondary)";
    });
    const progressDetail = computed(() => {
      const state = update.state;
      if (state.phase !== "downloading" || !state.total) return "";
      return `${formatBytes(state.transferred)} / ${formatBytes(state.total)} · ${formatBytes(state.bytesPerSecond)}/s`;
    });
    const checkedAtLabel = computed(() => {
      const value = update.state.checkedAt;
      if (!value) return "";
      const time = new Date(value);
      return `${String(time.getHours()).padStart(2, "0")}:${String(time.getMinutes()).padStart(2, "0")}`;
    });
    const canCheck = computed(
      () => !update.disabled && !update.busy && !["available", "downloaded", "installing"].includes(update.state.phase)
    );
    const canInstall = computed(() => update.state.phase === "downloaded" && !installing.value);
    function checkUpdate() {
      void update.check();
    }
    async function installUpdate() {
      if (installing.value) return;
      installing.value = true;
      const result = await update.install();
      if (!result.ok) installing.value = false;
    }
    const settings = computed(() => prefs.state.settings);
    const canAdjustBackground = computed(() => backgroundSettings.hasDraftBackground && !backgroundSettings.isLoading);
    const backgroundPreviewStyle = computed(() => ({
      opacity: backgroundSettings.opacity / 100,
      filter: `blur(${backgroundSettings.blur}px)`,
      transform: `scale(${1 + backgroundSettings.blur / 500})`
    }));
    function chooseBackground() {
      void backgroundSettings.selectBackground();
    }
    function updateBackgroundOpacity(event) {
      backgroundSettings.setOpacity(Number(event.target.value));
    }
    function updateBackgroundBlur(event) {
      backgroundSettings.setBlur(Number(event.target.value));
    }
    onMounted(async () => {
      version2.value = await window.api?.app.version() ?? "";
      dataDir.value = await window.api?.app.dataDir() ?? "";
      window.addEventListener("keydown", handleRecordKey, true);
      window.addEventListener("mousedown", handleRecordMouse, true);
    });
    onBeforeUnmount(() => {
      window.removeEventListener("keydown", handleRecordKey, true);
      window.removeEventListener("mousedown", handleRecordMouse, true);
    });
    function toggle(key) {
      prefs.patch({ settings: { [key]: !settings.value[key] } });
    }
    function toAccelerator(event) {
      const key = event.key;
      if (["Control", "Shift", "Alt", "Meta", "CapsLock", "Dead"].includes(key)) return null;
      const modifiers = [];
      if (event.ctrlKey || event.metaKey) modifiers.push("CommandOrControl");
      if (event.altKey) modifiers.push("Alt");
      if (event.shiftKey) modifiers.push("Shift");
      const isFunctionKey = /^F\d{1,2}$/.test(key);
      if (!modifiers.length && !isFunctionKey) return null;
      const keyAliases = {
        ArrowUp: "Up",
        ArrowDown: "Down",
        ArrowLeft: "Left",
        ArrowRight: "Right",
        " ": "Space"
      };
      return [...modifiers, keyAliases[key] ?? (key.length === 1 ? key.toUpperCase() : key)].join("+");
    }
    async function handleRecordKey(event) {
      if (!recordField.value) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Escape") {
        recordField.value = null;
        return;
      }
      const accelerator = toAccelerator(event);
      if (!accelerator) return;
      const field = recordField.value;
      recordField.value = null;
      await apply2({ [field]: accelerator });
    }
    function toMouseAccelerator(event) {
      const buttons = { 0: "MouseLeft", 1: "MouseMiddle", 2: "MouseRight", 3: "MouseX1", 4: "MouseX2" };
      const button = buttons[event.button];
      if (!button) return null;
      const modifiers = [];
      if (event.ctrlKey) modifiers.push("CommandOrControl");
      if (event.altKey) modifiers.push("Alt");
      if (event.shiftKey) modifiers.push("Shift");
      if (event.metaKey) modifiers.push("Meta");
      if (!modifiers.length) return null;
      return [...modifiers, button].join("+");
    }
    async function handleRecordMouse(event) {
      if (recordField.value !== "videoSummonKey") return;
      const accelerator = toMouseAccelerator(event);
      if (!accelerator) return;
      event.preventDefault();
      event.stopPropagation();
      recordField.value = null;
      await apply2({ videoSummonKey: accelerator });
    }
    async function apply2(patch) {
      const api = window.api?.shortcuts;
      if (!api) return;
      const next = { ...settings.value, ...patch };
      shortcutSaving.value = true;
      shortcutError.value = "";
      try {
        const result = await api.apply(
          next.bossKey,
          next.hideKey,
          next.summonKey,
          next.videoSummonKey,
          next.videoPreviousKey,
          next.videoNextKey,
          next.ideaKey
        );
        if (!result.ok) shortcutError.value = result.error ?? "快捷键注册失败";
        if (result.saved === false) return;
        prefs.patch({ settings: patch });
      } catch {
        shortcutError.value = "快捷键注册失败，请重试";
      } finally {
        shortcutSaving.value = false;
      }
    }
    async function clearShortcut(field) {
      await apply2({ [field]: "" });
    }
    function openDataDir() {
      void window.api?.app.openDataDir();
    }
    function hideToTray() {
      void window.api?.app.hideToTray();
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("section", _hoisted_1$7, [
        createBaseVNode("div", _hoisted_2$5, [
          _cache[34] || (_cache[34] = createBaseVNode("header", null, [
            createBaseVNode("h1", {
              class: "text-lg font-semibold",
              style: { "color": "var(--color-text-primary)" }
            }, "设置"),
            createBaseVNode("p", {
              class: "mt-1 text-xs",
              style: { "color": "var(--color-text-tertiary)" }
            }, " 通用设置与快捷键会自动保存；背景图片调整后需点击“确定并应用”。 ")
          ], -1)),
          createBaseVNode("section", _hoisted_3$5, [
            createBaseVNode("div", _hoisted_4$5, [
              _cache[12] || (_cache[12] = createStaticVNode('<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style="background:var(--control-bg);color:var(--color-text-secondary);"><svg class="h-4.5 w-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5a2.25 2.25 0 0 0 2.25-2.25V5.25a2.25 2.25 0 0 0-2.25-2.25H3.75a2.25 2.25 0 0 0-2.25 2.25v13.5a2.25 2.25 0 0 0 2.25 2.25Z"></path></svg></div><div class="min-w-0 flex-1"><h2 id="background-heading" class="text-xs font-semibold" style="color:var(--color-text-primary);">应用背景</h2><p class="mt-1 text-[11px]" style="color:var(--color-text-tertiary);">支持本地静态图片，或兼容 Steam Wallpaper Engine（小红车）创意工坊壁纸。</p></div>', 2)),
              createBaseVNode("span", _hoisted_5$4, [
                createBaseVNode("span", {
                  class: "h-1.5 w-1.5 rounded-full",
                  style: normalizeStyle({ background: isWallpaperActive.value ? "var(--color-success)" : "var(--color-text-disabled)" })
                }, null, 4),
                createTextVNode(" " + toDisplayString(unref(wallpaperStore).sourceMode === "workshop" ? unref(wallpaperStore).hasWorkshopBackground ? "小红车壁纸已启用" : "未选择小红车壁纸" : unref(backgroundSettings).hasBackground ? "背景已启用" : "默认背景"), 1)
              ])
            ]),
            createBaseVNode("div", _hoisted_6$3, [
              _cache[13] || (_cache[13] = createBaseVNode("span", {
                class: "text-[11px]",
                style: { "color": "var(--color-text-tertiary)" }
              }, "壁纸来源：", -1)),
              createBaseVNode("button", {
                type: "button",
                class: "cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium transition",
                style: normalizeStyle(
                  unref(wallpaperStore).sourceMode === "image" ? { background: "var(--color-accent)", borderColor: "var(--color-accent)", color: "#fff" } : { background: "var(--control-bg)", borderColor: "var(--panel-border)", color: "var(--color-text-secondary)" }
                ),
                onClick: _cache[0] || (_cache[0] = ($event) => unref(wallpaperStore).setSourceMode("image"))
              }, " 本地图片 ", 4),
              createBaseVNode("button", {
                type: "button",
                class: "cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium transition",
                style: normalizeStyle(
                  unref(wallpaperStore).sourceMode === "workshop" ? { background: "var(--color-accent)", borderColor: "var(--color-accent)", color: "#fff" } : { background: "var(--control-bg)", borderColor: "var(--panel-border)", color: "var(--color-text-secondary)" }
                ),
                onClick: _cache[1] || (_cache[1] = ($event) => unref(wallpaperStore).setSourceMode("workshop"))
              }, " 小红车壁纸 (Wallpaper Engine) ", 4)
            ]),
            unref(wallpaperStore).sourceMode === "workshop" ? (openBlock(), createBlock(_sfc_main$8, { key: 0 })) : (openBlock(), createElementBlock("div", _hoisted_7$3, [
              createBaseVNode("div", _hoisted_8$2, [
                unref(backgroundSettings).hasDraftBackground ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
                  createBaseVNode("div", {
                    class: "absolute inset-0",
                    style: normalizeStyle(backgroundPreviewStyle.value)
                  }, [
                    createBaseVNode("img", {
                      src: unref(backgroundSettings).imageUrl,
                      alt: "应用背景预览",
                      class: "h-full w-full object-cover"
                    }, null, 8, _hoisted_9$2)
                  ], 4),
                  createBaseVNode("span", _hoisted_10$2, toDisplayString(unref(backgroundSettings).originalName || unref(backgroundSettings).fileName), 1)
                ], 64)) : (openBlock(), createElementBlock("div", _hoisted_11$2, [..._cache[14] || (_cache[14] = [
                  createStaticVNode('<div class="flex h-10 w-10 items-center justify-center rounded-xl" style="background:var(--control-bg);color:var(--color-text-tertiary);"><svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5V18a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-1.5M7.5 7.5 12 3l4.5 4.5M12 3v12m6.75 3.75H5.25"></path></svg></div><p class="text-[11px] font-medium" style="color:var(--color-text-secondary);">尚未选择背景图片</p><p class="text-[10px] leading-relaxed" style="color:var(--color-text-tertiary);">支持 PNG、JPG、WEBP、GIF、BMP，最大 20 MB</p>', 3)
                ])])),
                unref(backgroundSettings).isLoading ? (openBlock(), createElementBlock("div", _hoisted_12$2, [..._cache[15] || (_cache[15] = [
                  createBaseVNode("span", {
                    class: "h-6 w-6 animate-spin rounded-full border-2",
                    style: { "border-color": "var(--color-bg-muted)", "border-top-color": "var(--color-accent)" }
                  }, null, -1)
                ])])) : createCommentVNode("", true)
              ]),
              createBaseVNode("div", _hoisted_13$2, [
                unref(backgroundSettings).error ? (openBlock(), createElementBlock("p", _hoisted_14$2, toDisplayString(unref(backgroundSettings).error), 1)) : createCommentVNode("", true),
                unref(backgroundSettings).isDirty ? (openBlock(), createElementBlock("p", _hoisted_15$1, " 当前为预览效果，点击“确定并应用”后才会应用到整个应用。 ")) : createCommentVNode("", true),
                createBaseVNode("div", _hoisted_16$1, [
                  createBaseVNode("button", {
                    type: "button",
                    class: "cursor-pointer rounded-md px-3 py-1.5 text-[11px] font-medium text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45",
                    style: { "background": "var(--color-accent)" },
                    disabled: unref(backgroundSettings).isLoading,
                    onClick: chooseBackground
                  }, toDisplayString(unref(backgroundSettings).hasDraftBackground ? "更换本地图片" : "选择本地图片"), 9, _hoisted_17$1),
                  createBaseVNode("button", {
                    type: "button",
                    class: "cursor-pointer rounded-md px-3 py-1.5 text-[11px] font-medium text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45",
                    style: { "background": "var(--color-accent)" },
                    disabled: !unref(backgroundSettings).isDirty || unref(backgroundSettings).isLoading,
                    onClick: _cache[2] || (_cache[2] = ($event) => unref(backgroundSettings).applyBackground())
                  }, " 确定并应用 ", 8, _hoisted_18$1),
                  unref(backgroundSettings).isDirty ? (openBlock(), createElementBlock("button", {
                    key: 0,
                    type: "button",
                    class: "cursor-pointer rounded-md border px-3 py-1.5 text-[11px] transition hover:bg-white/[0.04] disabled:opacity-45",
                    style: { "background": "var(--control-bg)", "border-color": "var(--panel-border)", "color": "var(--color-text-secondary)" },
                    disabled: unref(backgroundSettings).isLoading,
                    onClick: _cache[3] || (_cache[3] = ($event) => unref(backgroundSettings).cancelChanges())
                  }, " 取消更改 ", 8, _hoisted_19$1)) : createCommentVNode("", true)
                ]),
                createBaseVNode("div", _hoisted_20$1, [
                  createBaseVNode("div", null, [
                    createBaseVNode("div", _hoisted_21$1, [
                      _cache[16] || (_cache[16] = createBaseVNode("label", {
                        for: "settings-background-opacity",
                        style: { "color": "var(--color-text-secondary)" }
                      }, "透明度", -1)),
                      createBaseVNode("output", _hoisted_22$1, toDisplayString(unref(backgroundSettings).opacity) + "%", 1)
                    ]),
                    createBaseVNode("input", {
                      id: "settings-background-opacity",
                      type: "range",
                      min: "0",
                      max: "100",
                      step: "1",
                      class: "h-1.5 w-full cursor-pointer accent-indigo-500 disabled:cursor-not-allowed disabled:opacity-40",
                      value: unref(backgroundSettings).opacity,
                      disabled: !canAdjustBackground.value,
                      onInput: updateBackgroundOpacity
                    }, null, 40, _hoisted_23$1),
                    _cache[17] || (_cache[17] = createBaseVNode("div", {
                      class: "mt-1 flex justify-between text-[10px]",
                      style: { "color": "var(--color-text-tertiary)" }
                    }, [
                      createBaseVNode("span", null, "透明"),
                      createBaseVNode("span", null, "不透明")
                    ], -1))
                  ]),
                  createBaseVNode("div", null, [
                    createBaseVNode("div", _hoisted_24$1, [
                      _cache[18] || (_cache[18] = createBaseVNode("label", {
                        for: "settings-background-blur",
                        style: { "color": "var(--color-text-secondary)" }
                      }, "背景虚化", -1)),
                      createBaseVNode("output", _hoisted_25$1, toDisplayString(unref(backgroundSettings).blur) + "px", 1)
                    ]),
                    createBaseVNode("input", {
                      id: "settings-background-blur",
                      type: "range",
                      min: "0",
                      max: "40",
                      step: "1",
                      class: "h-1.5 w-full cursor-pointer accent-indigo-500 disabled:cursor-not-allowed disabled:opacity-40",
                      value: unref(backgroundSettings).blur,
                      disabled: !canAdjustBackground.value,
                      onInput: updateBackgroundBlur
                    }, null, 40, _hoisted_26$1),
                    _cache[19] || (_cache[19] = createBaseVNode("div", {
                      class: "mt-1 flex justify-between text-[10px]",
                      style: { "color": "var(--color-text-tertiary)" }
                    }, [
                      createBaseVNode("span", null, "清晰"),
                      createBaseVNode("span", null, "高度虚化")
                    ], -1))
                  ])
                ]),
                createBaseVNode("div", _hoisted_27$1, [
                  createBaseVNode("button", {
                    type: "button",
                    class: "cursor-pointer rounded-md border px-2.5 py-1.5 text-[11px] transition hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-45",
                    style: { "background": "var(--control-bg)", "border-color": "var(--panel-border)", "color": "var(--color-text-secondary)" },
                    disabled: !canAdjustBackground.value,
                    onClick: _cache[4] || (_cache[4] = ($event) => unref(backgroundSettings).resetParameters())
                  }, "恢复默认参数", 8, _hoisted_28$1),
                  createBaseVNode("button", {
                    type: "button",
                    class: "cursor-pointer rounded-md border px-2.5 py-1.5 text-[11px] transition hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-45",
                    style: { "background": "transparent", "border-color": "var(--panel-border)", "color": "#fca5a5" },
                    disabled: !unref(backgroundSettings).hasBackground && !unref(backgroundSettings).hasDraftBackground || unref(backgroundSettings).isLoading,
                    onClick: _cache[5] || (_cache[5] = ($event) => unref(backgroundSettings).removeBackground())
                  }, "移除背景", 8, _hoisted_29$1)
                ]),
                _cache[20] || (_cache[20] = createBaseVNode("p", {
                  class: "text-[10px] leading-relaxed",
                  style: { "color": "var(--color-text-tertiary)" }
                }, "图片仅保存在本机应用数据目录，不会上传；应用后重启仍会恢复。", -1))
              ])
            ]))
          ]),
          createBaseVNode("div", _hoisted_30$1, [
            _cache[23] || (_cache[23] = createBaseVNode("h2", {
              class: "border-b px-4 py-2.5 text-xs font-semibold",
              style: { "border-color": "var(--color-border-muted)", "color": "var(--color-text-secondary)" }
            }, " 通用 ", -1)),
            createBaseVNode("div", _hoisted_31$1, [
              createBaseVNode("div", _hoisted_32$1, [
                _cache[21] || (_cache[21] = createBaseVNode("div", { class: "min-w-0" }, [
                  createBaseVNode("p", {
                    class: "text-xs font-medium",
                    style: { "color": "var(--color-text-primary)" }
                  }, "关闭窗口时最小化到托盘"),
                  createBaseVNode("p", {
                    class: "mt-1 text-[11px]",
                    style: { "color": "var(--color-text-tertiary)" }
                  }, " 开启后点关闭只是收进托盘，可从托盘或快速隐藏随时唤回 ")
                ], -1)),
                createBaseVNode("button", {
                  type: "button",
                  role: "switch",
                  "aria-checked": settings.value.closeToTray,
                  class: "relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors",
                  style: normalizeStyle({ background: settings.value.closeToTray ? "var(--color-accent)" : "var(--color-bg-muted)" }),
                  onClick: _cache[6] || (_cache[6] = ($event) => toggle("closeToTray"))
                }, [
                  createBaseVNode("span", {
                    class: "absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all",
                    style: normalizeStyle({ left: settings.value.closeToTray ? "18px" : "2px" })
                  }, null, 4)
                ], 12, _hoisted_33$1)
              ]),
              createBaseVNode("div", _hoisted_34$1, [
                _cache[22] || (_cache[22] = createBaseVNode("div", { class: "min-w-0" }, [
                  createBaseVNode("p", {
                    class: "text-xs font-medium",
                    style: { "color": "var(--color-text-primary)" }
                  }, "启动时恢复上次会话"),
                  createBaseVNode("p", {
                    class: "mt-1 text-[11px]",
                    style: { "color": "var(--color-text-tertiary)" }
                  }, " 重新打开上次的标签页，并回到当时的分类 ")
                ], -1)),
                createBaseVNode("button", {
                  type: "button",
                  role: "switch",
                  "aria-checked": settings.value.restoreSession,
                  class: "relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors",
                  style: normalizeStyle({ background: settings.value.restoreSession ? "var(--color-accent)" : "var(--color-bg-muted)" }),
                  onClick: _cache[7] || (_cache[7] = ($event) => toggle("restoreSession"))
                }, [
                  createBaseVNode("span", {
                    class: "absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all",
                    style: normalizeStyle({ left: settings.value.restoreSession ? "18px" : "2px" })
                  }, null, 4)
                ], 12, _hoisted_35$1)
              ])
            ])
          ]),
          createBaseVNode("div", _hoisted_36$1, [
            _cache[25] || (_cache[25] = createBaseVNode("h2", {
              class: "border-b px-4 py-2.5 text-xs font-semibold",
              style: { "border-color": "var(--color-border-muted)", "color": "var(--color-text-secondary)" }
            }, " 全局快捷键 ", -1)),
            createBaseVNode("div", _hoisted_37$1, [
              (openBlock(), createElementBlock(Fragment, null, renderList([
                { field: "bossKey", title: "老板键", desc: "全局生效，切换假代码界面 / 摸鱼界面" },
                { field: "hideKey", title: "快速隐藏", desc: "全局生效，按下立即隐藏窗口，再按一次恢复" },
                { field: "summonKey", title: "全局唤起", desc: "在任何程序里唤起窗口并打开命令面板" },
                { field: "videoSummonKey", title: "视频播放 / 隐藏", desc: "在鼠标当前位置播放悬浮视频，支持键盘或键盘 + 鼠标组合" },
                { field: "videoPreviousKey", title: "视频上一条", desc: "悬浮视频播放时生效，切换到上一条视频" },
                { field: "videoNextKey", title: "视频下一条", desc: "悬浮视频播放时生效，切换到下一条视频" },
                { field: "ideaKey", title: "全局灵感快记", desc: "在任何程序里呼出独立置顶小窗，不拉起主窗口" }
              ], (item) => {
                return createBaseVNode("div", {
                  key: item.field,
                  class: "flex items-center justify-between gap-6"
                }, [
                  createBaseVNode("div", _hoisted_38$1, [
                    createBaseVNode("p", _hoisted_39$1, toDisplayString(item.title), 1),
                    createBaseVNode("p", _hoisted_40$1, toDisplayString(item.desc), 1)
                  ]),
                  createBaseVNode("div", _hoisted_41$1, [
                    createBaseVNode("button", {
                      type: "button",
                      class: "min-w-[168px] cursor-pointer rounded-md border px-3 py-1.5 font-mono text-[11px] transition-colors",
                      style: normalizeStyle({
                        background: recordField.value === item.field ? "var(--color-accent-muted)" : "var(--control-bg)",
                        borderColor: recordField.value === item.field ? "var(--color-accent)" : "var(--panel-border)",
                        color: recordField.value === item.field ? "var(--color-accent-hover)" : "var(--color-text-secondary)"
                      }),
                      disabled: shortcutSaving.value,
                      onClick: ($event) => recordField.value = recordField.value === item.field ? null : item.field
                    }, toDisplayString(recordField.value === item.field ? item.field === "videoSummonKey" ? "按下键盘修饰键 + 鼠标按键…" : "请按下组合键…" : unref(formatShortcut)(settings.value[item.field])), 13, _hoisted_42$1),
                    settings.value[item.field] ? (openBlock(), createElementBlock("button", {
                      key: 0,
                      type: "button",
                      class: "cursor-pointer text-[11px] hover:underline",
                      style: { "color": "var(--color-text-tertiary)" },
                      disabled: shortcutSaving.value,
                      onClick: ($event) => clearShortcut(item.field)
                    }, " 清除 ", 8, _hoisted_43$1)) : createCommentVNode("", true)
                  ])
                ]);
              }), 64)),
              shortcutError.value ? (openBlock(), createElementBlock("p", _hoisted_44$1, toDisplayString(shortcutError.value), 1)) : createCommentVNode("", true),
              _cache[24] || (_cache[24] = createBaseVNode("p", {
                class: "text-[11px]",
                style: { "color": "var(--color-text-tertiary)" }
              }, " 提示：键盘组合键至少包含 Ctrl / Alt / Shift 之一；“视频播放 / 隐藏”还可录制 Ctrl / Alt / Shift / Win + 鼠标左键 / 右键 / 中键 / 侧键，Esc 取消录制。 ", -1))
            ])
          ]),
          createBaseVNode("div", _hoisted_45$1, [
            _cache[30] || (_cache[30] = createBaseVNode("h2", {
              class: "border-b px-4 py-2.5 text-xs font-semibold",
              style: { "border-color": "var(--color-border-muted)", "color": "var(--color-text-secondary)" }
            }, " 客户端更新 ", -1)),
            createBaseVNode("div", _hoisted_46$1, [
              createBaseVNode("div", _hoisted_47$1, [
                _cache[26] || (_cache[26] = createBaseVNode("span", { style: { "color": "var(--color-text-tertiary)" } }, "当前版本", -1)),
                createBaseVNode("span", _hoisted_48$1, [
                  createTextVNode(" v" + toDisplayString(unref(update).state.currentVersion || version2.value || "—") + " ", 1),
                  publishedVersion.value ? (openBlock(), createElementBlock("span", _hoisted_49$1, " · 发布版本 v" + toDisplayString(publishedVersion.value), 1)) : createCommentVNode("", true)
                ])
              ]),
              createBaseVNode("div", _hoisted_50$1, [
                _cache[27] || (_cache[27] = createBaseVNode("span", { style: { "color": "var(--color-text-tertiary)" } }, "更新状态", -1)),
                createBaseVNode("span", {
                  class: "text-right text-[11px]",
                  style: normalizeStyle({ color: statusColor.value })
                }, toDisplayString(statusText.value), 5)
              ]),
              unref(update).state.phase === "downloading" ? (openBlock(), createElementBlock("div", _hoisted_51, [
                createBaseVNode("div", _hoisted_52, [
                  createBaseVNode("div", {
                    class: "h-full rounded-full transition-all",
                    style: normalizeStyle({ width: `${unref(update).downloadPercent}%`, background: "var(--color-accent)" })
                  }, null, 4)
                ]),
                createBaseVNode("p", _hoisted_53, toDisplayString(progressDetail.value), 1)
              ])) : createCommentVNode("", true),
              unref(update).state.releaseNotes && unref(update).hasUpdate ? (openBlock(), createElementBlock("div", _hoisted_54, [
                _cache[28] || (_cache[28] = createBaseVNode("p", {
                  class: "text-[11px] font-medium",
                  style: { "color": "var(--color-text-secondary)" }
                }, "更新说明", -1)),
                createBaseVNode("pre", _hoisted_55, toDisplayString(unref(update).state.releaseNotes), 1)
              ])) : createCommentVNode("", true),
              createBaseVNode("div", _hoisted_56, [
                createBaseVNode("button", {
                  type: "button",
                  class: "cursor-pointer rounded-md border px-3 py-1.5 text-[11px] transition-colors hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-45",
                  style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)" },
                  disabled: !canCheck.value,
                  onClick: _cache[8] || (_cache[8] = ($event) => checkUpdate())
                }, " 检查更新 ", 8, _hoisted_57),
                canInstall.value ? (openBlock(), createElementBlock("button", {
                  key: 0,
                  type: "button",
                  class: "cursor-pointer rounded-md px-3 py-1.5 text-[11px] font-medium text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45",
                  style: { "background": "var(--color-accent)" },
                  onClick: _cache[9] || (_cache[9] = ($event) => installUpdate())
                }, " 收尾后安装并重启 ")) : createCommentVNode("", true),
                checkedAtLabel.value ? (openBlock(), createElementBlock("span", _hoisted_58, " 上次检查 " + toDisplayString(checkedAtLabel.value), 1)) : createCommentVNode("", true)
              ]),
              _cache[29] || (_cache[29] = createBaseVNode("p", {
                class: "text-[10px] leading-relaxed",
                style: { "color": "var(--color-text-tertiary)" }
              }, " 新版本在后台下载并做完整性校验，不会打断当前操作；点“收尾后安装并重启”才会退出应用完成替换。 ", -1))
            ])
          ]),
          createBaseVNode("div", _hoisted_59, [
            _cache[33] || (_cache[33] = createBaseVNode("h2", {
              class: "border-b px-4 py-2.5 text-xs font-semibold",
              style: { "border-color": "var(--color-border-muted)", "color": "var(--color-text-secondary)" }
            }, " 数据与版本 ", -1)),
            createBaseVNode("div", _hoisted_60, [
              createBaseVNode("div", _hoisted_61, [
                _cache[31] || (_cache[31] = createBaseVNode("span", { style: { "color": "var(--color-text-tertiary)" } }, "数据目录", -1)),
                createBaseVNode("span", {
                  class: "truncate font-mono text-[11px]",
                  title: dataDir.value,
                  style: { "color": "var(--color-text-secondary)" }
                }, toDisplayString(dataDir.value || "读取中…"), 9, _hoisted_62)
              ]),
              createBaseVNode("div", _hoisted_63, [
                _cache[32] || (_cache[32] = createBaseVNode("span", { style: { "color": "var(--color-text-tertiary)" } }, "应用版本", -1)),
                createBaseVNode("span", _hoisted_64, "v" + toDisplayString(version2.value || "—"), 1)
              ]),
              createBaseVNode("div", _hoisted_65, [
                createBaseVNode("button", {
                  type: "button",
                  class: "cursor-pointer rounded-md border px-3 py-1.5 text-[11px] transition-colors hover:bg-white/[0.04]",
                  style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)" },
                  onClick: _cache[10] || (_cache[10] = ($event) => openDataDir())
                }, " 打开数据目录 "),
                createBaseVNode("button", {
                  type: "button",
                  class: "cursor-pointer rounded-md border px-3 py-1.5 text-[11px] transition-colors hover:bg-white/[0.04]",
                  style: { "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)" },
                  onClick: _cache[11] || (_cache[11] = ($event) => hideToTray())
                }, " 现在隐藏到托盘 ")
              ])
            ])
          ])
        ])
      ]);
    };
  }
});
const _hoisted_1$6 = {
  class: "flex-1 min-h-0 relative overflow-hidden",
  style: { "background": "var(--workarea-bg)" }
};
const _sfc_main$6 = /* @__PURE__ */ defineComponent({
  __name: "WorkArea",
  setup(__props) {
    const tabStore = useTabStore();
    const navStore = useNavStore();
    const showHome = computed(() => tabStore.tabs.length === 0);
    function handleToolClick(toolId) {
      navStore.exitSettings();
      tabStore.openTool(toolId);
      navStore.addRecent(toolId);
    }
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("main", _hoisted_1$6, [
        unref(navStore).isSettings ? (openBlock(), createBlock(_sfc_main$7, { key: 0 })) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
          showHome.value ? (openBlock(), createBlock(_sfc_main$9, {
            key: 0,
            onOpenTool: handleToolClick
          })) : createCommentVNode("", true),
          (openBlock(true), createElementBlock(Fragment, null, renderList(unref(tabStore).tabs, (tab) => {
            return withDirectives((openBlock(), createElementBlock("div", {
              key: tab.id,
              class: "absolute inset-0 overflow-auto"
            }, [
              (openBlock(), createBlock(Suspense, null, {
                fallback: withCtx(() => [..._cache[0] || (_cache[0] = [
                  createBaseVNode("div", { class: "flex items-center justify-center h-full" }, [
                    createBaseVNode("div", { class: "flex flex-col items-center gap-3" }, [
                      createBaseVNode("div", {
                        class: "w-6 h-6 border-2 rounded-full animate-spin",
                        style: { "border-color": "var(--color-bg-muted)", "border-top-color": "var(--color-accent)" }
                      }),
                      createBaseVNode("span", {
                        class: "text-xs",
                        style: { "color": "var(--color-text-tertiary)" }
                      }, "工具加载中...")
                    ])
                  ], -1)
                ])]),
                default: withCtx(() => [
                  (openBlock(), createBlock(resolveDynamicComponent(unref(tabStore).getTabComponent(tab.id))))
                ]),
                _: 2
              }, 1024))
            ])), [
              [vShow, tab.isActive]
            ]);
          }), 128))
        ], 64))
      ]);
    };
  }
});
const CATEGORY_META = {
  deep_work: {
    id: "deep_work",
    label: "深度工作",
    color: "#6366f1",
    badgeBg: "rgba(99, 102, 241, 0.16)"
  },
  research: {
    id: "research",
    label: "调研文档",
    color: "#06b6d4",
    badgeBg: "rgba(6, 182, 212, 0.16)"
  },
  communication: {
    id: "communication",
    label: "沟通协作",
    color: "#f59e0b",
    badgeBg: "rgba(245, 158, 11, 0.16)"
  },
  leisure: {
    id: "leisure",
    label: "摸鱼休息",
    color: "#10b981",
    badgeBg: "rgba(16, 185, 129, 0.16)"
  },
  other: {
    id: "other",
    label: "其他应用",
    color: "#71717a",
    badgeBg: "rgba(113, 113, 122, 0.16)"
  },
  private: {
    id: "private",
    label: "隐私跳过",
    color: "#ec4899",
    badgeBg: "rgba(236, 72, 153, 0.16)"
  }
};
const CATEGORY_LIST = [
  CATEGORY_META.deep_work,
  CATEGORY_META.research,
  CATEGORY_META.communication,
  CATEGORY_META.leisure,
  CATEGORY_META.other,
  CATEGORY_META.private
];
const TRACKER_STATE_LABEL = {
  stopped: "未开启",
  active: "采集中",
  idle: "已闲置",
  paused: "已暂停",
  locked: "已锁屏",
  suspended: "已休眠",
  error: "采集异常"
};
function formatDuration(sec) {
  const s = Math.max(0, Math.round(sec));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const h2 = Math.floor(m / 60);
  const remM = m % 60;
  if (h2 <= 0) return `${m}m`;
  return remM > 0 ? `${h2}h ${remM}m` : `${h2}h`;
}
function formatClock(ts) {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
function formatLocalDate(ts = Date.now()) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
const _hoisted_1$5 = { class: "flex items-center gap-2.5 min-w-0" };
const _hoisted_2$4 = {
  key: 0,
  class: "text-zinc-600 shrink-0"
};
const _hoisted_3$4 = {
  key: 1,
  class: "font-medium truncate min-w-0 max-w-[200px]",
  style: { "color": "var(--color-accent-hover)" }
};
const _hoisted_4$4 = { class: "flex items-center gap-2.5 font-mono shrink-0" };
const _hoisted_5$3 = ["title"];
const _hoisted_6$2 = {
  key: 1,
  class: "text-zinc-700"
};
const _hoisted_7$2 = {
  key: 3,
  class: "text-zinc-700"
};
const _sfc_main$5 = /* @__PURE__ */ defineComponent({
  __name: "StatusBar",
  props: {
    disguise: { type: Boolean }
  },
  setup(__props) {
    const tabStore = useTabStore();
    const navStore = useNavStore();
    const updateStore = useUpdateStore();
    const timeCoachStatus = /* @__PURE__ */ ref(null);
    let unsubscribeTimeCoach = null;
    const currentToolName = computed(() => {
      return tabStore.activeTab?.name ?? null;
    });
    const updateHint = computed(() => {
      const phase = updateStore.state.phase;
      if (phase === "downloaded") return "更新待安装";
      if (phase === "available" || phase === "downloading") return "发现新版本";
      return "";
    });
    function openTimeCoach() {
      tabStore.openTool("time-coach");
    }
    function openSettings() {
      navStore.setWorkspace("settings");
    }
    onMounted(() => {
      if (window.api?.timeCoach) {
        void window.api.timeCoach.getStatus().then((st) => {
          timeCoachStatus.value = st;
        });
        unsubscribeTimeCoach = window.api.timeCoach.onStatusChanged((st) => {
          timeCoachStatus.value = st;
        });
      }
    });
    onBeforeUnmount(() => {
      unsubscribeTimeCoach?.();
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("footer", {
        class: "flex items-center justify-between gap-4 px-3 shrink-0 border-t select-none text-[11px] whitespace-nowrap overflow-hidden",
        style: normalizeStyle({
          height: "var(--statusbar-height)",
          background: __props.disguise ? "#007acc" : "var(--shell-bg)",
          borderColor: __props.disguise ? "transparent" : "var(--color-border-muted)",
          color: __props.disguise ? "#ffffff" : "var(--color-text-tertiary)",
          backdropFilter: __props.disguise ? void 0 : "blur(14px)",
          WebkitBackdropFilter: __props.disguise ? void 0 : "blur(14px)"
        })
      }, [
        __props.disguise ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
          _cache[0] || (_cache[0] = createStaticVNode('<div class="flex items-center gap-3 shrink-0"><span class="flex items-center gap-1.5"><svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><circle cx="6" cy="6" r="2"></circle><circle cx="6" cy="18" r="2"></circle><circle cx="18" cy="8" r="2"></circle><path d="M6 8v8m0-2c0-4 12-2 12-7"></path></svg> main* </span><span class="flex items-center gap-1.5"><svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 12a8 8 0 0 1 13.5-5.8L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.5 5.8L4 15.5M4 20v-4.5h4.5"></path></svg></span><span>⊗ 0</span><span>△ 0</span></div><div class="flex items-center gap-3 shrink-0"><span>Ln 1, Col 1</span><span>Spaces: 2</span><span>UTF-8</span><span>LF</span><span>{ } TypeScript</span><span>✓ Prettier</span><span title="通知"><svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 9a6 6 0 0 1 12 0c0 7 3 7 3 8H3c0-1 3-1 3-8Zm4 11h4"></path></svg></span></div>', 2))
        ], 64)) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
          createBaseVNode("div", _hoisted_1$5, [
            _cache[1] || (_cache[1] = createStaticVNode('<div class="flex items-center gap-2 shrink-0"><span class="relative flex h-2 w-2"><span class="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style="background:var(--color-success);"></span><span class="relative inline-flex rounded-full h-2 w-2" style="background:var(--color-success);"></span></span><span class="font-medium" style="color:var(--color-text-secondary);">就绪</span></div>', 1)),
            currentToolName.value ? (openBlock(), createElementBlock("span", _hoisted_2$4, "/")) : createCommentVNode("", true),
            currentToolName.value ? (openBlock(), createElementBlock("span", _hoisted_3$4, toDisplayString(currentToolName.value), 1)) : createCommentVNode("", true)
          ]),
          _cache[4] || (_cache[4] = createBaseVNode("div", { class: "hidden lg:flex items-center gap-1.5 shrink-0 opacity-60 hover:opacity-100 transition-opacity" }, [
            createBaseVNode("span", null, "按下"),
            createBaseVNode("span", { class: "kbd-badge" }, "Ctrl"),
            createBaseVNode("span", { class: "kbd-badge" }, "K"),
            createBaseVNode("span", null, "呼出全局命令面板")
          ], -1)),
          createBaseVNode("div", _hoisted_4$4, [
            timeCoachStatus.value && timeCoachStatus.value.state !== "stopped" ? (openBlock(), createElementBlock("button", {
              key: 0,
              type: "button",
              class: "flex items-center gap-1.5 rounded px-1.5 py-0.5 transition hover:bg-white/10",
              title: timeCoachStatus.value.breakReminderDue ? "连续专注较久，建议休息一下" : "点击打开工作统计",
              onClick: openTimeCoach
            }, [
              createBaseVNode("span", {
                class: "h-1.5 w-1.5 rounded-full",
                style: normalizeStyle({
                  background: timeCoachStatus.value.state === "active" ? "var(--color-success)" : "var(--color-warning)"
                })
              }, null, 4),
              createBaseVNode("span", null, " 工作 " + toDisplayString(unref(formatDuration)(timeCoachStatus.value.todayWorkSec)) + " · 摸鱼 " + toDisplayString(unref(formatDuration)(timeCoachStatus.value.todayLeisureSec ?? 0)), 1)
            ], 8, _hoisted_5$3)) : createCommentVNode("", true),
            timeCoachStatus.value && timeCoachStatus.value.state !== "stopped" ? (openBlock(), createElementBlock("span", _hoisted_6$2, "|")) : createCommentVNode("", true),
            createBaseVNode("span", null, "已打开标签: " + toDisplayString(unref(tabStore).tabs.length), 1),
            _cache[3] || (_cache[3] = createBaseVNode("span", { class: "text-zinc-700" }, "|", -1)),
            updateHint.value ? (openBlock(), createElementBlock("button", {
              key: 2,
              type: "button",
              class: "flex items-center gap-1.5 cursor-pointer rounded px-1.5 py-0.5 transition hover:bg-white/10",
              title: "点击打开设置查看更新",
              onClick: openSettings
            }, [
              _cache[2] || (_cache[2] = createBaseVNode("span", {
                class: "h-1.5 w-1.5 rounded-full",
                style: { "background": "var(--color-accent)" }
              }, null, -1)),
              createBaseVNode("span", null, toDisplayString(updateHint.value), 1)
            ])) : createCommentVNode("", true),
            updateHint.value ? (openBlock(), createElementBlock("span", _hoisted_7$2, "|")) : createCommentVNode("", true),
            createBaseVNode("span", null, "v" + toDisplayString(unref(updateStore).state.currentVersion || "1.0.0"), 1)
          ])
        ], 64))
      ], 4);
    };
  }
});
const _hoisted_1$4 = {
  class: "glass-panel w-full max-w-[560px] rounded-2xl border overflow-hidden shadow-2xl transition-all",
  style: { "background": "var(--panel-strong-bg)", "border-color": "var(--panel-border)", "box-shadow": "0 25px 60px -15px rgba(0, 0, 0, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.08)" }
};
const _hoisted_2$3 = {
  class: "flex items-center gap-3 px-4 py-3.5 border-b",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_3$3 = { class: "max-h-[340px] overflow-y-auto p-2 space-y-1" };
const _hoisted_4$3 = {
  key: 0,
  class: "px-4 py-10 text-center text-xs text-zinc-500"
};
const _hoisted_5$2 = ["onClick", "onMouseenter"];
const _hoisted_6$1 = {
  class: "w-8 h-8 rounded-lg flex items-center justify-center text-sm font-semibold shrink-0",
  style: { "background": "var(--control-bg)", "color": "var(--color-text-secondary)" }
};
const _hoisted_7$1 = { class: "flex-1 min-w-0" };
const _hoisted_8$1 = {
  class: "text-xs font-medium truncate",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_9$1 = { class: "text-[11px] truncate text-zinc-400" };
const _hoisted_10$1 = {
  class: "text-[10px] font-mono px-2 py-0.5 rounded-md text-zinc-400 shrink-0",
  style: { "background": "var(--control-bg)" }
};
const _hoisted_11$1 = {
  key: 0,
  class: "text-[10px] shrink-0 text-amber-400/80"
};
const _hoisted_12$1 = {
  key: 1,
  class: "w-3.5 h-3.5 shrink-0 text-indigo-400",
  fill: "none",
  stroke: "currentColor",
  viewBox: "0 0 24 24",
  "stroke-width": "2"
};
const _hoisted_13$1 = {
  class: "flex items-center justify-between px-4 py-2 border-t text-[11px]",
  style: { "border-color": "var(--panel-border)", "color": "var(--color-text-tertiary)", "background": "var(--panel-strong-bg)" }
};
const _hoisted_14$1 = { class: "font-mono text-[10px]" };
const _sfc_main$4 = /* @__PURE__ */ defineComponent({
  __name: "SearchPalette",
  setup(__props) {
    const tabStore = useTabStore();
    const navStore = useNavStore();
    const isOpen = /* @__PURE__ */ ref(false);
    const query = /* @__PURE__ */ ref("");
    const selectedIndex = /* @__PURE__ */ ref(0);
    const inputRef = /* @__PURE__ */ ref(null);
    const results = computed(() => {
      const q = query.value.trim();
      const recent = navStore.recentTools;
      if (!q) {
        const recentTools = recent.map((id) => toolRegistry.get(id)).filter((tool) => Boolean(tool));
        const rest = toolRegistry.getAll().filter((tool) => !recent.includes(tool.id));
        return [...recentTools, ...rest];
      }
      return toolRegistry.search(q, recent);
    });
    function isRecent(tool) {
      return navStore.recentTools.includes(tool.id);
    }
    watch(query, () => {
      selectedIndex.value = 0;
    });
    function toggle() {
      isOpen.value = !isOpen.value;
      if (isOpen.value) {
        query.value = "";
        selectedIndex.value = 0;
        nextTick(() => inputRef.value?.focus());
      }
    }
    function selectTool(tool) {
      navStore.exitSettings();
      tabStore.openTool(tool.id);
      navStore.addRecent(tool.id);
      isOpen.value = false;
    }
    function handleKeydown(e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (results.value.length > 0) {
          selectedIndex.value = (selectedIndex.value + 1) % results.value.length;
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (results.value.length > 0) {
          selectedIndex.value = (selectedIndex.value - 1 + results.value.length) % results.value.length;
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (results.value[selectedIndex.value]) {
          selectTool(results.value[selectedIndex.value]);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        isOpen.value = false;
      }
    }
    function onGlobalToggle() {
      toggle();
    }
    function onGlobalKeydown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggle();
      }
    }
    onMounted(() => {
      window.addEventListener("toggle-search", onGlobalToggle);
      window.addEventListener("keydown", onGlobalKeydown);
    });
    onUnmounted(() => {
      window.removeEventListener("toggle-search", onGlobalToggle);
      window.removeEventListener("keydown", onGlobalKeydown);
    });
    return (_ctx, _cache) => {
      return openBlock(), createBlock(Teleport, { to: "body" }, [
        createVNode(Transition, { name: "fade" }, {
          default: withCtx(() => [
            isOpen.value ? (openBlock(), createElementBlock("div", {
              key: 0,
              "data-search-palette": "",
              role: "dialog",
              "aria-modal": "true",
              "aria-label": "命令面板",
              class: "fixed inset-0 z-50 flex items-start justify-center pt-[14vh] select-none",
              style: { "background": "rgba(0, 0, 0, 0.7)", "backdrop-filter": "blur(12px)", "-webkit-backdrop-filter": "blur(12px)" },
              onClick: _cache[1] || (_cache[1] = withModifiers(($event) => isOpen.value = false, ["self"]))
            }, [
              createBaseVNode("div", _hoisted_1$4, [
                createBaseVNode("div", _hoisted_2$3, [
                  _cache[2] || (_cache[2] = createBaseVNode("svg", {
                    class: "w-4 h-4 shrink-0 text-indigo-400",
                    fill: "none",
                    stroke: "currentColor",
                    viewBox: "0 0 24 24",
                    "stroke-width": "2"
                  }, [
                    createBaseVNode("path", {
                      "stroke-linecap": "round",
                      "stroke-linejoin": "round",
                      d: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    })
                  ], -1)),
                  withDirectives(createBaseVNode("input", {
                    ref_key: "inputRef",
                    ref: inputRef,
                    "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => query.value = $event),
                    class: "flex-1 bg-transparent outline-none text-sm placeholder:text-zinc-500",
                    style: { "color": "var(--color-text-primary)" },
                    placeholder: "搜索任何工具、分类或关键词...",
                    onKeydown: handleKeydown
                  }, null, 544), [
                    [vModelText, query.value]
                  ]),
                  _cache[3] || (_cache[3] = createBaseVNode("span", { class: "kbd-badge" }, "ESC", -1))
                ]),
                createBaseVNode("div", _hoisted_3$3, [
                  results.value.length === 0 ? (openBlock(), createElementBlock("div", _hoisted_4$3, ' 未找到与 "' + toDisplayString(query.value) + '" 匹配的工具 ', 1)) : createCommentVNode("", true),
                  (openBlock(true), createElementBlock(Fragment, null, renderList(results.value, (tool, index) => {
                    return openBlock(), createElementBlock("button", {
                      key: tool.id,
                      class: "flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-left transition-all",
                      style: normalizeStyle({
                        background: index === selectedIndex.value ? "var(--color-accent-muted)" : "transparent",
                        border: index === selectedIndex.value ? "1px solid rgba(99, 102, 241, 0.3)" : "1px solid transparent"
                      }),
                      onClick: ($event) => selectTool(tool),
                      onMouseenter: ($event) => selectedIndex.value = index
                    }, [
                      createBaseVNode("div", _hoisted_6$1, toDisplayString(tool.icon), 1),
                      createBaseVNode("div", _hoisted_7$1, [
                        createBaseVNode("div", _hoisted_8$1, toDisplayString(tool.name), 1),
                        createBaseVNode("div", _hoisted_9$1, toDisplayString(tool.description), 1)
                      ]),
                      createBaseVNode("span", _hoisted_10$1, toDisplayString(unref(categoryName)(tool.category)), 1),
                      !query.value.trim() && isRecent(tool) ? (openBlock(), createElementBlock("span", _hoisted_11$1, "最近")) : createCommentVNode("", true),
                      index === selectedIndex.value ? (openBlock(), createElementBlock("svg", _hoisted_12$1, [..._cache[4] || (_cache[4] = [
                        createBaseVNode("path", {
                          "stroke-linecap": "round",
                          "stroke-linejoin": "round",
                          d: "M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
                        }, null, -1)
                      ])])) : createCommentVNode("", true)
                    ], 44, _hoisted_5$2);
                  }), 128))
                ]),
                createBaseVNode("div", _hoisted_13$1, [
                  _cache[5] || (_cache[5] = createBaseVNode("div", { class: "flex items-center gap-3" }, [
                    createBaseVNode("span", { class: "flex items-center gap-1" }, [
                      createBaseVNode("span", { class: "kbd-badge" }, "↑↓"),
                      createTextVNode(" 导航")
                    ]),
                    createBaseVNode("span", { class: "flex items-center gap-1" }, [
                      createBaseVNode("span", { class: "kbd-badge" }, "↵"),
                      createTextVNode(" 打开")
                    ]),
                    createBaseVNode("span", { class: "flex items-center gap-1" }, [
                      createBaseVNode("span", { class: "kbd-badge" }, "ESC"),
                      createTextVNode(" 退出")
                    ])
                  ], -1)),
                  createBaseVNode("span", _hoisted_14$1, toDisplayString(results.value.length) + " 个结果", 1)
                ])
              ])
            ])) : createCommentVNode("", true)
          ]),
          _: 1
        })
      ]);
    };
  }
});
const _export_sfc = (sfc, props) => {
  const target = sfc.__vccOpts || sfc;
  for (const [key, val] of props) {
    target[key] = val;
  }
  return target;
};
const SearchPalette = /* @__PURE__ */ _export_sfc(_sfc_main$4, [["__scopeId", "data-v-fb3331fb"]]);
const _hoisted_1$3 = {
  key: 0,
  class: "absolute inset-0 overflow-hidden pointer-events-none",
  "aria-hidden": "true"
};
const _hoisted_2$2 = {
  key: 1,
  class: "absolute inset-0 overflow-hidden pointer-events-none",
  "aria-hidden": "true"
};
const _hoisted_3$2 = ["src", "muted"];
const _hoisted_4$2 = ["src", "preload"];
const _hoisted_5$1 = ["src", "alt"];
const _sfc_main$3 = /* @__PURE__ */ defineComponent({
  __name: "WallpaperBackdrop",
  setup(__props) {
    const settingsStore = useSettingsStore();
    const wallpaperStore = useWallpaperStore();
    const videoRef = /* @__PURE__ */ ref(null);
    const webviewRef = /* @__PURE__ */ ref(null);
    const webviewReady = /* @__PURE__ */ ref(false);
    const isWorkshop = computed(() => wallpaperStore.sourceMode === "workshop");
    const activeItem = computed(() => wallpaperStore.activeItem);
    const playback = computed(() => wallpaperStore.state.playback);
    const effectiveOpacity = computed(
      () => isWorkshop.value ? playback.value.opacity ?? 85 : settingsStore.appliedOpacity
    );
    const effectiveBlur = computed(
      () => isWorkshop.value ? playback.value.blur ?? 0 : settingsStore.appliedBlur
    );
    const needsBlurBleed = computed(
      () => effectiveBlur.value > 0 && (!isWorkshop.value || playback.value.fit === "cover")
    );
    const layerStyle = computed(() => ({
      opacity: effectiveOpacity.value / 100,
      filter: effectiveBlur.value > 0 ? `blur(${effectiveBlur.value}px)` : "none",
      transform: needsBlurBleed.value ? `scale(${1 + effectiveBlur.value / 500})` : "none"
    }));
    const imageStyle = computed(() => ({
      ...layerStyle.value,
      backgroundImage: `url("${settingsStore.appliedImageUrl}")`,
      backgroundPosition: "center",
      backgroundSize: "cover"
    }));
    const objectFitClass = computed(() => {
      if (playback.value.fit === "contain") return "object-contain";
      if (playback.value.fit === "fill") return "object-fill";
      return "object-cover";
    });
    const mediaCropStyle = computed(() => {
      const x = playback.value.cropX ?? 50;
      const y = playback.value.cropY ?? 50;
      const zoom = Math.max(100, playback.value.cropZoom ?? 100) / 100;
      return {
        objectPosition: `${x}% ${y}%`,
        transformOrigin: `${x}% ${y}%`,
        transform: zoom > 1 ? `scale(${zoom})` : "none"
      };
    });
    function syncVideoState() {
      const video = videoRef.value;
      if (!video) return;
      video.loop = true;
      video.muted = playback.value.muted;
      video.volume = Math.max(0, Math.min(1, playback.value.volume / 100));
      if (wallpaperStore.effectivePaused) {
        video.pause();
      } else {
        void video.play().catch(() => void 0);
      }
    }
    function handleVideoEnded() {
      const video = videoRef.value;
      if (!video || wallpaperStore.effectivePaused) return;
      video.currentTime = 0;
      void video.play().catch(() => void 0);
    }
    function syncWebviewState() {
      const view = webviewRef.value;
      if (!view || !webviewReady.value) return;
      try {
        view.send("wallpaper:apply-properties", wallpaperStore.activeUserProperties);
        view.send("wallpaper:set-paused", wallpaperStore.effectivePaused);
      } catch {
      }
    }
    function onWebviewDomReady() {
      webviewReady.value = true;
      syncWebviewState();
    }
    watch(
      () => activeItem.value?.id,
      () => {
        webviewReady.value = false;
      }
    );
    watch(
      [() => playback.value.muted, () => playback.value.volume, () => wallpaperStore.effectivePaused],
      () => {
        syncVideoState();
        syncWebviewState();
      },
      { immediate: true }
    );
    watch(
      () => wallpaperStore.activeUserProperties,
      () => syncWebviewState(),
      { deep: true }
    );
    return (_ctx, _cache) => {
      return !isWorkshop.value && unref(settingsStore).hasBackground ? (openBlock(), createElementBlock("div", _hoisted_1$3, [
        createBaseVNode("div", {
          class: normalizeClass(["absolute bg-cover bg-center", needsBlurBleed.value ? "-inset-8" : "inset-0"]),
          style: normalizeStyle(imageStyle.value)
        }, null, 6)
      ])) : isWorkshop.value && activeItem.value ? (openBlock(), createElementBlock("div", _hoisted_2$2, [
        createBaseVNode("div", {
          class: normalizeClass(["absolute", needsBlurBleed.value ? "-inset-8" : "inset-0"]),
          style: normalizeStyle(layerStyle.value)
        }, [
          activeItem.value.type === "video" && activeItem.value.entryUrl ? (openBlock(), createElementBlock("video", {
            ref_key: "videoRef",
            ref: videoRef,
            key: activeItem.value.id,
            src: activeItem.value.entryUrl,
            class: normalizeClass(["h-full w-full", objectFitClass.value]),
            style: normalizeStyle(mediaCropStyle.value),
            autoplay: "",
            loop: "",
            playsinline: "",
            muted: playback.value.muted,
            onLoadeddata: syncVideoState,
            onEnded: handleVideoEnded
          }, null, 46, _hoisted_3$2)) : activeItem.value.type === "web" && activeItem.value.entryUrl ? (openBlock(), createElementBlock("webview", {
            ref_key: "webviewRef",
            ref: webviewRef,
            key: activeItem.value.id,
            src: activeItem.value.entryUrl,
            preload: unref(wallpaperStore).webPreloadUrl || void 0,
            webpreferences: "contextIsolation=yes,nodeIntegration=no,sandbox=yes",
            class: "h-full w-full border-0",
            style: normalizeStyle(mediaCropStyle.value),
            onDomReady: onWebviewDomReady
          }, null, 44, _hoisted_4$2)) : activeItem.value.previewUrl ? (openBlock(), createElementBlock("img", {
            key: 2,
            src: activeItem.value.previewUrl,
            alt: activeItem.value.title,
            class: normalizeClass(["h-full w-full", objectFitClass.value]),
            style: normalizeStyle(mediaCropStyle.value)
          }, null, 14, _hoisted_5$1)) : createCommentVNode("", true)
        ], 6)
      ])) : createCommentVNode("", true);
    };
  }
});
const _hoisted_1$2 = {
  class: "relative h-screen w-screen overflow-hidden select-none",
  style: { "background": "var(--app-backdrop)" }
};
const _hoisted_2$1 = { class: "relative z-10 flex h-full flex-col" };
const _hoisted_3$1 = { class: "flex flex-1 min-h-0" };
const _hoisted_4$1 = { class: "flex flex-col flex-1 min-w-0" };
const _sfc_main$2 = /* @__PURE__ */ defineComponent({
  __name: "AppLayout",
  setup(__props) {
    const tabStore = useTabStore();
    const navStore = useNavStore();
    const moyuStore = useMoyuStore();
    const settingsStore = useSettingsStore();
    const wallpaperStore = useWallpaperStore();
    const disguised = computed(
      () => moyuStore.bossMode && tabStore.activeTab?.toolId === "moyu-resources" && !navStore.isSettings
    );
    const hasActiveBackground = computed(
      () => wallpaperStore.hasWorkshopBackground || wallpaperStore.sourceMode === "image" && settingsStore.hasBackground
    );
    watch(
      hasActiveBackground,
      (hasBg) => {
        if (hasBg) {
          document.documentElement.setAttribute("data-has-background", "true");
        } else {
          document.documentElement.removeAttribute("data-has-background");
        }
      },
      { immediate: true }
    );
    function isPaletteOpen() {
      return Boolean(document.querySelector("[data-search-palette]"));
    }
    function handleKeydown(event) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "w" && !event.shiftKey) {
        if (!tabStore.activeTabId) return;
        event.preventDefault();
        tabStore.closeTab(tabStore.activeTabId);
        return;
      }
      if (key === "t" && event.shiftKey) {
        event.preventDefault();
        tabStore.reopenClosed();
        return;
      }
      if (key === "tab" && !isPaletteOpen()) {
        const tabs = tabStore.tabs;
        if (tabs.length < 2) return;
        event.preventDefault();
        const index = tabs.findIndex((tab) => tab.id === tabStore.activeTabId);
        const step = event.shiftKey ? -1 : 1;
        const next = tabs[(index + step + tabs.length) % tabs.length];
        tabStore.switchTab(next.id);
      }
    }
    onMounted(() => {
      window.addEventListener("keydown", handleKeydown);
      void settingsStore.init();
      void wallpaperStore.init();
    });
    onBeforeUnmount(() => {
      window.removeEventListener("keydown", handleKeydown);
      wallpaperStore.dispose();
      document.documentElement.removeAttribute("data-has-background");
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("div", _hoisted_1$2, [
        createVNode(_sfc_main$3),
        createBaseVNode("div", _hoisted_2$1, [
          createVNode(_sfc_main$d, { disguise: disguised.value }, null, 8, ["disguise"]),
          createBaseVNode("div", _hoisted_3$1, [
            disguised.value ? (openBlock(), createBlock(_sfc_main$b, {
              key: 0,
              onSettings: _cache[0] || (_cache[0] = ($event) => unref(navStore).setWorkspace("settings"))
            })) : (openBlock(), createBlock(_sfc_main$c, { key: 1 })),
            createBaseVNode("div", _hoisted_4$1, [
              !disguised.value ? (openBlock(), createBlock(_sfc_main$a, { key: 0 })) : createCommentVNode("", true),
              createVNode(_sfc_main$6)
            ])
          ]),
          createVNode(_sfc_main$5, { disguise: disguised.value }, null, 8, ["disguise"]),
          createVNode(SearchPalette)
        ])
      ]);
    };
  }
});
function useAi() {
  const aiStore = useAiStore();
  const tabStore = useTabStore();
  const loading = /* @__PURE__ */ ref(false);
  const error = /* @__PURE__ */ ref("");
  let activeRequestId = null;
  let unsubscribeChunk = null;
  function cleanupStream() {
    unsubscribeChunk?.();
    unsubscribeChunk = null;
    activeRequestId = null;
  }
  function openConfig() {
    tabStore.openTool("ai-config");
  }
  async function ask(messages, options = {}) {
    if (!window.api?.ai) throw new Error("AI 接口未就绪");
    if (!aiStore.isConfigured && !options.profileId) {
      throw new Error("尚未配置可用的 AI 模型，请先前往「AI 模型配置」添加");
    }
    error.value = "";
    loading.value = true;
    const requestId = crypto.randomUUID();
    activeRequestId = requestId;
    try {
      return await window.api.ai.chat({
        requestId,
        profileId: options.profileId,
        messages,
        temperature: options.temperature
      });
    } catch (err) {
      error.value = err instanceof Error ? err.message : String(err);
      throw err;
    } finally {
      if (activeRequestId === requestId) activeRequestId = null;
      loading.value = false;
    }
  }
  async function askStream(messages, onDelta, options = {}) {
    if (!window.api?.ai) throw new Error("AI 接口未就绪");
    if (!aiStore.isConfigured && !options.profileId) {
      throw new Error("尚未配置可用的 AI 模型，请先前往「AI 模型配置」添加");
    }
    cleanupStream();
    error.value = "";
    loading.value = true;
    const requestId = crypto.randomUUID();
    activeRequestId = requestId;
    await new Promise((resolve2, reject) => {
      unsubscribeChunk = window.api.ai.onStreamChunk((chunk) => {
        if (chunk.requestId !== requestId) return;
        if (chunk.delta) onDelta(chunk.delta);
        if (chunk.done) {
          cleanupStream();
          loading.value = false;
          if (chunk.error) {
            error.value = chunk.error;
            reject(new Error(chunk.error));
          } else {
            resolve2();
          }
        }
      });
      window.api.ai.chatStream({
        requestId,
        profileId: options.profileId,
        messages,
        temperature: options.temperature
      }).catch((err) => {
        cleanupStream();
        loading.value = false;
        const message = err instanceof Error ? err.message : String(err);
        error.value = message;
        reject(new Error(message));
      });
    });
  }
  function stop() {
    if (activeRequestId && window.api?.ai) {
      void window.api.ai.abort(activeRequestId);
    }
    cleanupStream();
    loading.value = false;
  }
  onBeforeUnmount(() => {
    stop();
  });
  return {
    profiles: computed(() => aiStore.enabledProfiles),
    defaultProfile: computed(() => aiStore.defaultProfile),
    isConfigured: computed(() => aiStore.isConfigured),
    loading,
    error,
    ask,
    askStream,
    stop,
    openConfig
  };
}
const _hoisted_1$1 = {
  key: 0,
  class: "flex h-screen w-screen items-center bg-transparent select-none"
};
const _hoisted_2 = {
  class: "h-4.5 w-4.5 shrink-0 transition-transform duration-150 group-hover:scale-110",
  style: { "color": "var(--color-accent-hover)" },
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "1.8",
  viewBox: "0 0 24 24"
};
const _hoisted_3 = {
  key: 0,
  class: "rounded-full px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none",
  style: { "background": "var(--color-bg-overlay)", "color": "var(--color-text-primary)" }
};
const _hoisted_4 = {
  key: 1,
  class: "text-[10px] font-medium leading-none",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_5 = {
  key: 1,
  class: "h-screen w-screen bg-transparent p-2 select-none"
};
const _hoisted_6 = {
  class: "idea-quick-shell flex h-full w-full flex-col overflow-hidden rounded-2xl border",
  style: { "background": "rgba(17, 18, 23, 0.96)", "border-color": "rgba(255, 255, 255, 0.12)", "box-shadow": "0 12px 32px rgba(0, 0, 0, 0.55)", "color": "var(--color-text-primary)" }
};
const _hoisted_7 = {
  class: "flex h-10 shrink-0 cursor-move items-center justify-between border-b px-3 select-none",
  style: { "border-color": "var(--color-border-muted)", "-webkit-app-region": "drag" }
};
const _hoisted_8 = { class: "flex items-center gap-2" };
const _hoisted_9 = {
  class: "h-4 w-4 shrink-0",
  style: { "color": "var(--color-accent-hover)" },
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "1.8",
  viewBox: "0 0 24 24"
};
const _hoisted_10 = {
  class: "rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none",
  style: { "background": "var(--color-bg-overlay)", "color": "var(--color-text-secondary)" }
};
const _hoisted_11 = {
  class: "flex items-center gap-1",
  style: { "-webkit-app-region": "no-drag" }
};
const _hoisted_12 = ["aria-pressed", "title"];
const _hoisted_13 = {
  class: "h-3.5 w-3.5",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "2",
  viewBox: "0 0 24 24"
};
const _hoisted_14 = {
  key: 0,
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
  d: "m8.25 4.5 7.5 7.5-7.5 7.5"
};
const _hoisted_15 = {
  key: 1,
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
  d: "M15.75 19.5 8.25 12l7.5-7.5"
};
const _hoisted_16 = { class: "mt-2 flex items-center justify-between gap-2" };
const _hoisted_17 = { class: "flex items-center gap-1.5" };
const _hoisted_18 = ["title", "aria-label", "onClick"];
const _hoisted_19 = ["disabled"];
const _hoisted_20 = {
  key: 0,
  class: "shrink-0 space-y-2 border-b px-3 py-2",
  style: { "border-color": "var(--color-border-muted)" }
};
const _hoisted_21 = { class: "flex items-center gap-1 overflow-x-auto pb-0.5" };
const _hoisted_22 = ["onClick"];
const _hoisted_23 = { class: "relative flex items-center" };
const _hoisted_24 = {
  class: "pointer-events-none absolute left-2.5 h-3.5 w-3.5",
  style: { "color": "var(--color-text-secondary)" },
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "2",
  viewBox: "0 0 24 24"
};
const _hoisted_25 = { class: "flex-1 overflow-y-auto px-3 py-2.5 space-y-2" };
const _hoisted_26 = {
  key: 0,
  class: "rounded-xl border border-dashed px-4 py-8 text-center",
  style: { "border-color": "var(--color-border-default)" }
};
const _hoisted_27 = {
  class: "text-xs font-medium",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_28 = {
  class: "mt-1 text-[11px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_29 = { class: "mb-1.5 flex items-center justify-between gap-2" };
const _hoisted_30 = ["onClick"];
const _hoisted_31 = {
  class: "text-[11px]",
  style: { "color": "var(--color-text-secondary)" }
};
const _hoisted_32 = {
  key: 0,
  class: "space-y-2"
};
const _hoisted_33 = ["onKeydown"];
const _hoisted_34 = { class: "flex items-center justify-end gap-1.5" };
const _hoisted_35 = ["onClick"];
const _hoisted_36 = ["title", "onClick", "onDblclick"];
const _hoisted_37 = {
  key: 0,
  class: "mt-1.5 flex flex-wrap gap-1"
};
const _hoisted_38 = ["onClick"];
const _hoisted_39 = {
  key: 1,
  class: "mt-2 rounded-lg border p-2",
  style: { "border-color": "var(--color-border-default)", "background": "var(--color-bg-elevated)" }
};
const _hoisted_40 = ["onClick"];
const _hoisted_41 = {
  key: 0,
  class: "mt-1.5 select-text whitespace-pre-wrap break-words font-sans text-[11px] leading-relaxed",
  style: { "color": "var(--color-text-primary)" }
};
const _hoisted_42 = {
  key: 2,
  class: "mt-1.5 text-[11px]",
  style: { "color": "var(--color-warning)" }
};
const _hoisted_43 = { class: "mt-2 flex items-center justify-end gap-1 opacity-75 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100" };
const _hoisted_44 = ["disabled", "onClick"];
const _hoisted_45 = ["onClick"];
const _hoisted_46 = ["title", "onClick"];
const _hoisted_47 = {
  key: 0,
  style: { "color": "var(--color-success)" }
};
const _hoisted_48 = { key: 1 };
const _hoisted_49 = ["title", "onClick"];
const _hoisted_50 = ["onClick"];
const _sfc_main$1 = /* @__PURE__ */ defineComponent({
  __name: "IdeaQuickView",
  setup(__props) {
    const ideaStore = useIdeaStore();
    const aiStore = useAiStore();
    const ai = useAi();
    const formRef = /* @__PURE__ */ ref(null);
    const textareaRef = /* @__PURE__ */ ref(null);
    const dockState = /* @__PURE__ */ reactive({
      expanded: false,
      side: "right",
      pinned: false
    });
    const draft = /* @__PURE__ */ ref("");
    const draftColor = /* @__PURE__ */ ref("default");
    const submitting = /* @__PURE__ */ ref(false);
    const clipboardHint = /* @__PURE__ */ ref("");
    const copiedId = /* @__PURE__ */ ref(null);
    const expandedIds = /* @__PURE__ */ ref(/* @__PURE__ */ new Set());
    const editingId = /* @__PURE__ */ ref(null);
    const editingText = /* @__PURE__ */ ref("");
    const aiTargetId = /* @__PURE__ */ ref(null);
    const aiDraft = /* @__PURE__ */ ref("");
    const aiNotice = /* @__PURE__ */ ref("");
    const openAiNoteIds = /* @__PURE__ */ ref(/* @__PURE__ */ new Set());
    let copyTimer = null;
    let clipTimer = null;
    let unsubFocus = null;
    let unsubDockState = null;
    let pointerState = null;
    const canSubmit = computed(() => draft.value.trim().length > 0 && !submitting.value);
    function applyDockState(next) {
      dockState.expanded = next.expanded;
      dockState.side = next.side;
      dockState.pinned = next.pinned;
    }
    function isExpanded(id) {
      return expandedIds.value.has(id);
    }
    function toggleExpandCard(id) {
      const next = new Set(expandedIds.value);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      expandedIds.value = next;
    }
    function toggleAiNoteOpen(id) {
      const next = new Set(openAiNoteIds.value);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      openAiNoteIds.value = next;
    }
    async function handleSubmit() {
      const content = draft.value.trim();
      if (!content || submitting.value) return;
      submitting.value = true;
      try {
        await ideaStore.addIdea(content, { color: draftColor.value });
        draft.value = "";
        await nextTick();
        textareaRef.value?.focus();
      } finally {
        submitting.value = false;
      }
    }
    function handleTextareaKeydown(event) {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        if (event.isComposing || event.keyCode === 229) return;
        formRef.value?.requestSubmit();
      }
    }
    async function handleClipboardImport() {
      const res = await ideaStore.captureFromClipboard({ color: draftColor.value });
      if (res.ok) clipboardHint.value = "已入库";
      else if (res.empty) clipboardHint.value = "剪贴板为空";
      else clipboardHint.value = "读取失败";
      if (clipTimer) clearTimeout(clipTimer);
      clipTimer = setTimeout(() => {
        clipboardHint.value = "";
      }, 1800);
    }
    function startEdit(item) {
      editingId.value = item.id;
      editingText.value = item.content;
    }
    function cancelEdit() {
      editingId.value = null;
      editingText.value = "";
    }
    async function saveEdit(id) {
      const trimmed = editingText.value.trim();
      if (!trimmed) return;
      await ideaStore.updateIdea({ id, content: trimmed });
      cancelEdit();
    }
    async function cycleStatus(item) {
      await ideaStore.updateIdea({ id: item.id, status: nextIdeaStatus(item.status) });
    }
    async function runQuickAiExpand(item) {
      if (ai.loading.value) return;
      if (!ai.isConfigured.value) {
        aiTargetId.value = item.id;
        aiNotice.value = "尚未配置 AI 模型，请打开完整库前往配置中心设置";
        return;
      }
      aiNotice.value = "";
      aiTargetId.value = item.id;
      aiDraft.value = "";
      const openSet = new Set(openAiNoteIds.value);
      openSet.add(item.id);
      openAiNoteIds.value = openSet;
      try {
        await ai.askStream(buildIdeaAiMessages("expand", item.content), (delta) => {
          aiDraft.value += delta;
        });
        const output = aiDraft.value.trim();
        if (output) {
          await ideaStore.updateIdea({ id: item.id, aiNote: output });
        }
      } catch (err) {
        aiNotice.value = err instanceof Error ? err.message : "AI 生成失败";
      }
    }
    function displayAiNote(item) {
      if (ai.loading.value && aiTargetId.value === item.id) return aiDraft.value;
      return item.aiNote ?? "";
    }
    async function copyIdea(id, content) {
      try {
        await navigator.clipboard.writeText(content);
        copiedId.value = id;
        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          if (copiedId.value === id) copiedId.value = null;
        }, 1500);
      } catch {
      }
    }
    async function toggleWindowPin() {
      const next = !dockState.pinned;
      const result = await window.api?.idea.setQuickWindowPinned(next);
      dockState.pinned = typeof result === "boolean" ? result : next;
    }
    function collapseToCapsule() {
      void window.api?.idea.collapseQuickWindow();
    }
    function expandFromCapsule() {
      void window.api?.idea.openQuickWindow();
    }
    function openFullVault() {
      void window.api?.idea.openFullVault();
    }
    function onCapsulePointerDown(event) {
      if (event.button !== 0) return;
      const target = event.currentTarget;
      target?.setPointerCapture?.(event.pointerId);
      pointerState = {
        pointerId: event.pointerId,
        startScreenX: event.screenX,
        startScreenY: event.screenY,
        startWinX: window.screenX,
        startWinY: window.screenY,
        dragged: false
      };
    }
    function onCapsulePointerMove(event) {
      if (!pointerState || event.pointerId !== pointerState.pointerId) return;
      const dx = event.screenX - pointerState.startScreenX;
      const dy = event.screenY - pointerState.startScreenY;
      if (!pointerState.dragged && Math.hypot(dx, dy) >= 5) {
        pointerState.dragged = true;
      }
      if (pointerState.dragged) {
        void window.api?.idea.moveDock(pointerState.startWinX + dx, pointerState.startWinY + dy);
      }
    }
    async function onCapsulePointerUp(event) {
      if (!pointerState || event.pointerId !== pointerState.pointerId) return;
      const target = event.currentTarget;
      if (target?.hasPointerCapture?.(event.pointerId)) {
        target.releasePointerCapture(event.pointerId);
      }
      const wasDragged = pointerState.dragged;
      pointerState = null;
      if (wasDragged) {
        const snapped = await window.api?.idea.snapDock();
        if (snapped) applyDockState(snapped);
      } else {
        expandFromCapsule();
      }
    }
    function onCapsulePointerCancel() {
      if (pointerState?.dragged) {
        void window.api?.idea.snapDock();
      }
      pointerState = null;
    }
    function onCapsuleKeydown(event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        expandFromCapsule();
      }
    }
    function handleWindowKeydown(event) {
      if (!dockState.expanded) return;
      if (event.key === "Escape") {
        if (editingId.value) {
          event.preventDefault();
          cancelEdit();
          return;
        }
        if (ideaStore.searchQuery) {
          ideaStore.searchQuery = "";
          return;
        }
        event.preventDefault();
        collapseToCapsule();
      }
    }
    onMounted(async () => {
      document.documentElement.setAttribute("data-transparent-window", "true");
      void ideaStore.init();
      void aiStore.init();
      const initialDock = await window.api?.idea.getDockState();
      if (initialDock) {
        applyDockState(initialDock);
        if (initialDock.expanded) {
          void nextTick(() => textareaRef.value?.focus());
        }
      }
      unsubDockState = window.api?.idea.onDockState((state) => {
        applyDockState(state);
        if (state.expanded) {
          void nextTick(() => textareaRef.value?.focus());
        }
      }) ?? null;
      unsubFocus = window.api?.idea.onFocusInput(() => {
        void nextTick(() => textareaRef.value?.focus());
      }) ?? null;
      window.addEventListener("keydown", handleWindowKeydown);
    });
    onBeforeUnmount(() => {
      document.documentElement.removeAttribute("data-transparent-window");
      ai.stop();
      unsubDockState?.();
      unsubFocus?.();
      window.removeEventListener("keydown", handleWindowKeydown);
      if (copyTimer) clearTimeout(copyTimer);
      if (clipTimer) clearTimeout(clipTimer);
    });
    return (_ctx, _cache) => {
      return !dockState.expanded ? (openBlock(), createElementBlock("div", _hoisted_1$1, [
        createBaseVNode("button", {
          type: "button",
          class: normalizeClass([
            "idea-capsule group flex h-[72px] w-[46px] flex-col items-center justify-center gap-1 border transition-all duration-150 active:scale-95",
            dockState.side === "right" ? "ml-auto rounded-l-2xl border-r-0 pl-0.5" : "mr-auto rounded-r-2xl border-l-0 pr-0.5"
          ]),
          title: "点击展开灵感快记，拖动可贴边调整位置",
          "aria-label": "展开桌面灵感快记",
          onPointerdown: onCapsulePointerDown,
          onPointermove: onCapsulePointerMove,
          onPointerup: onCapsulePointerUp,
          onPointercancel: onCapsulePointerCancel,
          onKeydown: onCapsuleKeydown
        }, [
          (openBlock(), createElementBlock("svg", _hoisted_2, [..._cache[3] || (_cache[3] = [
            createBaseVNode("path", {
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
              d: "M12 18v-5.25m0 0a6.01 6.01 0 0 0 1.5-.189m-1.5.189a6.01 6.01 0 0 1-1.5-.189m3.75 7.478a12.06 12.06 0 0 1-4.5 0m3.75 2.383a14.406 14.406 0 0 1-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 1 0-7.517 0c.85.493 1.509 1.333 1.509 2.316V18"
            }, null, -1)
          ])])),
          unref(ideaStore).count > 0 ? (openBlock(), createElementBlock("span", _hoisted_3, toDisplayString(unref(ideaStore).count > 99 ? "99+" : unref(ideaStore).count), 1)) : (openBlock(), createElementBlock("span", _hoisted_4, " 灵感 "))
        ], 34)
      ])) : (openBlock(), createElementBlock("div", _hoisted_5, [
        createBaseVNode("main", _hoisted_6, [
          createBaseVNode("header", _hoisted_7, [
            createBaseVNode("div", _hoisted_8, [
              (openBlock(), createElementBlock("svg", _hoisted_9, [..._cache[4] || (_cache[4] = [
                createBaseVNode("path", {
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  d: "M12 18v-5.25m0 0a6.01 6.01 0 0 0 1.5-.189m-1.5.189a6.01 6.01 0 0 1-1.5-.189m3.75 7.478a12.06 12.06 0 0 1-4.5 0m3.75 2.383a14.406 14.406 0 0 1-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 1 0-7.517 0c.85.493 1.509 1.333 1.509 2.316V18"
                }, null, -1)
              ])])),
              _cache[5] || (_cache[5] = createBaseVNode("h1", {
                class: "text-xs font-semibold",
                style: { "color": "var(--color-text-primary)" }
              }, "灵感快记", -1)),
              createBaseVNode("span", _hoisted_10, toDisplayString(unref(ideaStore).count), 1)
            ]),
            createBaseVNode("div", _hoisted_11, [
              createBaseVNode("button", {
                type: "button",
                class: "flex h-6 items-center rounded-md px-2 text-[11px] font-medium transition-colors hover:bg-white/[0.08]",
                style: { "color": "var(--color-text-secondary)" },
                title: "在主应用中打开完整灵感库",
                onClick: openFullVault
              }, " 完整库 "),
              createBaseVNode("button", {
                type: "button",
                class: "flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium transition-colors hover:bg-white/[0.08]",
                style: normalizeStyle({
                  background: dockState.pinned ? "var(--color-accent-muted)" : "transparent",
                  color: dockState.pinned ? "var(--color-accent-hover)" : "var(--color-text-secondary)"
                }),
                "aria-pressed": dockState.pinned,
                title: dockState.pinned ? "已固定展开（失焦不自动收起）" : "固定展开（失焦不自动收起）",
                onClick: toggleWindowPin
              }, [
                createBaseVNode("span", null, toDisplayString(dockState.pinned ? "已固定" : "固定"), 1)
              ], 12, _hoisted_12),
              createBaseVNode("button", {
                type: "button",
                class: "flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-white/[0.08]",
                style: { "color": "var(--color-text-secondary)" },
                title: "收起为贴边胶囊 (Esc)",
                "aria-label": "收起为贴边胶囊",
                onClick: collapseToCapsule
              }, [
                (openBlock(), createElementBlock("svg", _hoisted_13, [
                  dockState.side === "right" ? (openBlock(), createElementBlock("path", _hoisted_14)) : (openBlock(), createElementBlock("path", _hoisted_15))
                ]))
              ])
            ])
          ]),
          createBaseVNode("form", {
            ref_key: "formRef",
            ref: formRef,
            class: "shrink-0 border-b px-3 py-2.5",
            style: { "border-color": "var(--color-border-muted)" },
            onSubmit: withModifiers(handleSubmit, ["prevent"])
          }, [
            _cache[6] || (_cache[6] = createBaseVNode("label", {
              for: "quick-idea-input",
              class: "sr-only"
            }, "记录新灵感", -1)),
            withDirectives(createBaseVNode("textarea", {
              id: "quick-idea-input",
              ref_key: "textareaRef",
              ref: textareaRef,
              "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => draft.value = $event),
              class: "quick-idea-textarea select-text rounded-lg border px-2.5 py-2 text-xs leading-relaxed outline-none transition-colors",
              style: { "background": "var(--control-bg)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
              placeholder: "记下闪现的想法… 支持 #标签，Enter 保存",
              onKeydown: handleTextareaKeydown
            }, null, 544), [
              [vModelText, draft.value]
            ]),
            createBaseVNode("div", _hoisted_16, [
              createBaseVNode("div", _hoisted_17, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(unref(IDEA_COLOR_LIST), (color) => {
                  return openBlock(), createElementBlock("button", {
                    key: color.id,
                    type: "button",
                    class: normalizeClass(["flex h-5 w-5 items-center justify-center rounded-full border transition-transform", draftColor.value === color.id ? "scale-110" : "opacity-70 hover:opacity-100"]),
                    style: normalizeStyle({
                      borderColor: draftColor.value === color.id ? "var(--color-text-primary)" : "transparent",
                      background: "var(--control-bg)"
                    }),
                    title: `分类：${color.label}`,
                    "aria-label": `分类：${color.label}`,
                    onClick: ($event) => draftColor.value = color.id
                  }, [
                    createBaseVNode("span", {
                      class: "h-2.5 w-2.5 rounded-full",
                      style: normalizeStyle({ background: color.dot })
                    }, null, 4)
                  ], 14, _hoisted_18);
                }), 128)),
                createBaseVNode("button", {
                  type: "button",
                  class: "ml-1 h-6 rounded-md border px-2 text-[11px] transition-colors hover:border-indigo-500/40",
                  style: { "background": "var(--control-bg)", "border-color": "var(--color-border-default)", "color": "var(--color-text-secondary)" },
                  title: "一键收入当前剪贴板文本",
                  onClick: handleClipboardImport
                }, toDisplayString(clipboardHint.value || "剪贴板"), 1)
              ]),
              createBaseVNode("button", {
                type: "submit",
                disabled: !canSubmit.value,
                class: "h-7 shrink-0 rounded-lg px-3 text-xs font-medium text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40",
                style: { "background": "var(--color-accent)" }
              }, toDisplayString(submitting.value ? "保存中…" : "记录"), 9, _hoisted_19)
            ])
          ], 544),
          unref(ideaStore).count > 0 ? (openBlock(), createElementBlock("div", _hoisted_20, [
            createBaseVNode("div", _hoisted_21, [
              (openBlock(true), createElementBlock(Fragment, null, renderList([{ id: "all", label: "全部" }, ...unref(IDEA_STATUS_LIST)], (tab) => {
                return openBlock(), createElementBlock("button", {
                  key: tab.id,
                  type: "button",
                  class: "h-6 shrink-0 rounded-md border px-2 text-[10px] font-medium transition-colors",
                  style: normalizeStyle({
                    background: unref(ideaStore).activeStatus === tab.id ? "var(--color-accent-muted)" : "var(--control-bg)",
                    borderColor: unref(ideaStore).activeStatus === tab.id ? "var(--color-accent)" : "var(--color-border-default)",
                    color: unref(ideaStore).activeStatus === tab.id ? "var(--color-text-primary)" : "var(--color-text-secondary)"
                  }),
                  onClick: ($event) => unref(ideaStore).setActiveStatus(tab.id)
                }, toDisplayString(tab.label), 13, _hoisted_22);
              }), 128))
            ]),
            createBaseVNode("div", _hoisted_23, [
              _cache[8] || (_cache[8] = createBaseVNode("label", {
                for: "quick-idea-search",
                class: "sr-only"
              }, "搜索灵感", -1)),
              (openBlock(), createElementBlock("svg", _hoisted_24, [..._cache[7] || (_cache[7] = [
                createBaseVNode("path", {
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  d: "m21 21-4.35-4.35m0 0A7.5 7.5 0 1 0 6.04 6.04a7.5 7.5 0 0 0 10.61 10.61Z"
                }, null, -1)
              ])])),
              withDirectives(createBaseVNode("input", {
                id: "quick-idea-search",
                "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => unref(ideaStore).searchQuery = $event),
                type: "search",
                class: "h-7 w-full select-text rounded-lg border pl-8 pr-2.5 text-xs outline-none transition-colors",
                style: { "background": "var(--control-bg)", "border-color": "var(--color-border-default)", "color": "var(--color-text-primary)" },
                placeholder: "搜索灵感或 #标签…"
              }, null, 512), [
                [vModelText, unref(ideaStore).searchQuery]
              ])
            ])
          ])) : createCommentVNode("", true),
          createBaseVNode("div", _hoisted_25, [
            unref(ideaStore).filteredItems.length === 0 ? (openBlock(), createElementBlock("div", _hoisted_26, [
              createBaseVNode("p", _hoisted_27, toDisplayString(unref(ideaStore).count === 0 ? "还没有记下任何灵感" : "没有匹配的灵感"), 1),
              createBaseVNode("p", _hoisted_28, toDisplayString(unref(ideaStore).count === 0 ? "在上方输入想法并按 Enter，随时记录、无需切回主窗口。" : "试试更换状态、关键词或标签筛选。"), 1)
            ])) : createCommentVNode("", true),
            (openBlock(true), createElementBlock(Fragment, null, renderList(unref(ideaStore).filteredItems, (item) => {
              return openBlock(), createElementBlock("article", {
                key: item.id,
                class: "group relative rounded-xl border p-2.5 transition-colors hover:border-indigo-500/40",
                style: normalizeStyle({
                  background: "var(--control-bg)",
                  borderColor: item.pinned ? "rgba(99, 102, 241, 0.4)" : "var(--color-border-muted)",
                  borderLeftWidth: "3px",
                  borderLeftColor: item.pinned ? "var(--color-accent)" : unref(getIdeaColorMeta)(item.color).border
                })
              }, [
                createBaseVNode("div", _hoisted_29, [
                  createBaseVNode("button", {
                    type: "button",
                    class: "rounded px-1.5 py-0.5 text-[10px] font-medium transition-opacity hover:opacity-85",
                    style: normalizeStyle({
                      background: unref(getIdeaStatusMeta)(item.status).badgeBg,
                      color: unref(getIdeaStatusMeta)(item.status).badgeText
                    }),
                    title: "点击切换状态",
                    onClick: ($event) => cycleStatus(item)
                  }, toDisplayString(unref(getIdeaStatusMeta)(item.status).label), 13, _hoisted_30),
                  createBaseVNode("span", _hoisted_31, toDisplayString(unref(formatIdeaRelativeTime)(item.createdAt)), 1)
                ]),
                editingId.value === item.id ? (openBlock(), createElementBlock("div", _hoisted_32, [
                  withDirectives(createBaseVNode("textarea", {
                    "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => editingText.value = $event),
                    class: "quick-edit-textarea select-text rounded-lg border px-2 py-1.5 text-xs leading-relaxed outline-none",
                    style: { "background": "var(--color-bg-elevated)", "border-color": "var(--color-accent)", "color": "var(--color-text-primary)" },
                    onKeydown: withKeys(withModifiers(($event) => saveEdit(item.id), ["ctrl", "prevent"]), ["enter"])
                  }, null, 40, _hoisted_33), [
                    [vModelText, editingText.value]
                  ]),
                  createBaseVNode("div", _hoisted_34, [
                    createBaseVNode("button", {
                      type: "button",
                      class: "h-6 rounded px-2 text-[11px] hover:bg-white/[0.08]",
                      style: { "color": "var(--color-text-secondary)" },
                      onClick: cancelEdit
                    }, " 取消 "),
                    createBaseVNode("button", {
                      type: "button",
                      class: "h-6 rounded px-2.5 text-[11px] font-medium text-white",
                      style: { "background": "var(--color-accent)" },
                      onClick: ($event) => saveEdit(item.id)
                    }, " 保存 ", 8, _hoisted_35)
                  ])
                ])) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
                  createBaseVNode("button", {
                    type: "button",
                    class: "w-full rounded-sm text-left",
                    title: isExpanded(item.id) ? "点击收起" : "点击展开全文（双击按钮编辑）",
                    onClick: ($event) => toggleExpandCard(item.id),
                    onDblclick: ($event) => startEdit(item)
                  }, [
                    createBaseVNode("p", {
                      class: normalizeClass(["select-text whitespace-pre-wrap break-words text-xs leading-relaxed", { "line-clamp-3": !isExpanded(item.id) }]),
                      style: { "color": "var(--color-text-primary)" }
                    }, toDisplayString(item.content), 3)
                  ], 40, _hoisted_36),
                  item.tags.length > 0 ? (openBlock(), createElementBlock("div", _hoisted_37, [
                    (openBlock(true), createElementBlock(Fragment, null, renderList(item.tags, (tag) => {
                      return openBlock(), createElementBlock("button", {
                        key: tag,
                        type: "button",
                        class: "rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors hover:bg-white/[0.08]",
                        style: { "background": "var(--color-accent-subtle)", "color": "var(--color-accent-hover)" },
                        onClick: ($event) => unref(ideaStore).setActiveTag(tag)
                      }, " #" + toDisplayString(tag), 9, _hoisted_38);
                    }), 128))
                  ])) : createCommentVNode("", true),
                  displayAiNote(item) ? (openBlock(), createElementBlock("div", _hoisted_39, [
                    createBaseVNode("button", {
                      type: "button",
                      class: "flex w-full items-center justify-between text-[10px] font-medium",
                      style: { "color": "var(--color-accent-hover)" },
                      onClick: ($event) => toggleAiNoteOpen(item.id)
                    }, [
                      createBaseVNode("span", null, toDisplayString(unref(ai).loading.value && aiTargetId.value === item.id ? "AI 扩写中…" : "AI 扩写方案"), 1),
                      createBaseVNode("span", null, toDisplayString(openAiNoteIds.value.has(item.id) || unref(ai).loading.value && aiTargetId.value === item.id ? "收起" : "展开"), 1)
                    ], 8, _hoisted_40),
                    openAiNoteIds.value.has(item.id) || unref(ai).loading.value && aiTargetId.value === item.id ? (openBlock(), createElementBlock("pre", _hoisted_41, toDisplayString(displayAiNote(item)), 1)) : createCommentVNode("", true)
                  ])) : createCommentVNode("", true),
                  aiNotice.value && aiTargetId.value === item.id ? (openBlock(), createElementBlock("p", _hoisted_42, toDisplayString(aiNotice.value), 1)) : createCommentVNode("", true)
                ], 64)),
                createBaseVNode("div", _hoisted_43, [
                  createBaseVNode("button", {
                    type: "button",
                    class: "flex h-6 items-center gap-1 rounded px-1.5 text-[11px] transition-colors hover:bg-white/[0.08]",
                    style: { "color": "var(--color-accent-hover)" },
                    disabled: unref(ai).loading.value,
                    title: "AI 一键扩写",
                    onClick: ($event) => runQuickAiExpand(item)
                  }, toDisplayString(unref(ai).loading.value && aiTargetId.value === item.id ? "生成中…" : "AI 扩写"), 9, _hoisted_44),
                  createBaseVNode("button", {
                    type: "button",
                    class: "flex h-6 items-center rounded px-1.5 text-[11px] transition-colors hover:bg-white/[0.08]",
                    style: { "color": "var(--color-text-secondary)" },
                    title: "就地编辑",
                    onClick: ($event) => startEdit(item)
                  }, " 编辑 ", 8, _hoisted_45),
                  createBaseVNode("button", {
                    type: "button",
                    class: "flex h-6 items-center gap-1 rounded px-1.5 text-[11px] transition-colors hover:bg-white/[0.08]",
                    style: { "color": "var(--color-text-secondary)" },
                    title: copiedId.value === item.id ? "已复制" : "复制内容",
                    onClick: ($event) => copyIdea(item.id, item.content)
                  }, [
                    copiedId.value === item.id ? (openBlock(), createElementBlock("span", _hoisted_47, "已复制")) : (openBlock(), createElementBlock("span", _hoisted_48, "复制"))
                  ], 8, _hoisted_46),
                  createBaseVNode("button", {
                    type: "button",
                    class: "flex h-6 items-center rounded px-1.5 text-[11px] transition-colors hover:bg-white/[0.08]",
                    style: normalizeStyle({
                      color: item.pinned ? "var(--color-accent-hover)" : "var(--color-text-secondary)"
                    }),
                    title: item.pinned ? "取消置顶" : "置顶",
                    onClick: ($event) => unref(ideaStore).togglePin(item.id)
                  }, toDisplayString(item.pinned ? "已顶" : "置顶"), 13, _hoisted_49),
                  createBaseVNode("button", {
                    type: "button",
                    class: "flex h-6 items-center rounded px-1.5 text-[11px] transition-colors hover:bg-rose-500/20 hover:text-rose-400",
                    style: { "color": "var(--color-text-secondary)" },
                    title: "删除",
                    onClick: ($event) => unref(ideaStore).removeIdea(item.id)
                  }, " 删除 ", 8, _hoisted_50)
                ])
              ], 4);
            }), 128))
          ])
        ])
      ]));
    };
  }
});
const IdeaQuickView = /* @__PURE__ */ _export_sfc(_sfc_main$1, [["__scopeId", "data-v-b50133b3"]]);
const _hoisted_1 = {
  key: 2,
  class: "h-screen w-screen",
  style: { "background": "var(--app-backdrop)" }
};
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "App",
  setup(__props) {
    const isIdeaQuick = window.location.hash === "#idea-quick";
    const prefsStore = usePrefsStore();
    const aiStore = useAiStore();
    const updateStore = useUpdateStore();
    const tabStore = useTabStore();
    const navStore = useNavStore();
    const moyuStore = useMoyuStore();
    const ready = /* @__PURE__ */ ref(false);
    function openMoyuBrowser() {
      navStore.exitSettings();
      tabStore.openTool("moyu-resources");
    }
    onMounted(async () => {
      if (isIdeaQuick) return;
      await Promise.all([prefsStore.init(), aiStore.init(), updateStore.init()]);
      tabStore.restore();
      ready.value = true;
      window.api?.onToggleBoss(() => {
        openMoyuBrowser();
        moyuStore.toggleBossMode();
      });
      window.api?.onToggleSearch(() => {
        window.dispatchEvent(new CustomEvent("toggle-search"));
      });
      window.api?.idea.onOpenFullVault(() => {
        navStore.exitSettings();
        tabStore.openTool("idea-vault");
      });
    });
    return (_ctx, _cache) => {
      return isIdeaQuick ? (openBlock(), createBlock(IdeaQuickView, { key: 0 })) : ready.value ? (openBlock(), createBlock(_sfc_main$2, { key: 1 })) : (openBlock(), createElementBlock("div", _hoisted_1));
    };
  }
});
const app = createApp(_sfc_main);
app.use(createPinia());
app.mount("#app");
export {
  formatClock as $,
  buildIdeasMarkdown as A,
  buildIdeaAiMessages as B,
  extractIdeaTags as C,
  IDEA_STATUS_LIST as D,
  getIdeaColorMeta as E,
  Fragment as F,
  getIdeaStatusMeta as G,
  formatIdeaRelativeTime as H,
  IDEA_COLOR_LIST as I,
  nextIdeaStatus as J,
  useTabStore as K,
  normalizeClass as L,
  shallowRef as M,
  useMoyuStore as N,
  createBlock as O,
  createStaticVNode as P,
  vShow as Q,
  nextTick as R,
  usePrefsStore as S,
  HOVER_VIDEO_SOURCE_IDS as T,
  HOVER_VIDEO_SOURCE_NAMES as U,
  formatShortcut as V,
  vModelRadio as W,
  useSettingsStore as X,
  formatDuration as Y,
  CATEGORY_LIST as Z,
  _export_sfc as _,
  useAi as a,
  CATEGORY_META as a0,
  formatLocalDate as a1,
  TRACKER_STATE_LABEL as a2,
  createVNode as a3,
  createBaseVNode as b,
  createElementBlock as c,
  defineComponent as d,
  withDirectives as e,
  unref as f,
  createCommentVNode as g,
  vModelSelect as h,
  createTextVNode as i,
  vModelDynamic as j,
  vModelCheckbox as k,
  withKeys as l,
  ref as m,
  normalizeStyle as n,
  onMounted as o,
  reactive as p,
  computed as q,
  renderList as r,
  openBlock as s,
  toDisplayString as t,
  useAiStore as u,
  vModelText as v,
  watch as w,
  useIdeaStore as x,
  onBeforeUnmount as y,
  withModifiers as z
};
