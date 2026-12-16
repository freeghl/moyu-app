import { d as defineComponent, K as useTabStore, w as watch, o as onMounted, y as onBeforeUnmount, c as createElementBlock, b as createBaseVNode, t as toDisplayString, L as normalizeClass, F as Fragment, r as renderList, f as unref, g as createCommentVNode, n as normalizeStyle, i as createTextVNode, e as withDirectives, h as vModelSelect, z as withModifiers, v as vModelText, m as ref, M as shallowRef, q as computed, s as openBlock, _ as _export_sfc } from "./index-DaUCWykx.js";
const __vite_glob_0_0$1 = "" + new URL("portrait-binglan-BYOxTKaH.png", import.meta.url).href;
const __vite_glob_0_1$1 = "" + new URL("portrait-chiyan-CvBAhLly.png", import.meta.url).href;
const __vite_glob_0_2$1 = "" + new URL("portrait-claude-BaimQTx3.png", import.meta.url).href;
const __vite_glob_0_3$1 = "" + new URL("portrait-deepseek-C1nZY3Vl.png", import.meta.url).href;
const __vite_glob_0_4$1 = "" + new URL("portrait-feiying-CUT48UED.png", import.meta.url).href;
const __vite_glob_0_5$1 = "" + new URL("portrait-leichi--jbnqjBX.png", import.meta.url).href;
const __vite_glob_0_6$1 = "" + new URL("portrait-qingheng-C0ufxIFQ.png", import.meta.url).href;
const __vite_glob_0_7$1 = "" + new URL("portrait-yeyan-Ct_YrsO8.png", import.meta.url).href;
const keys = { KeyA: 1, KeyD: 2, KeyS: 4, KeyK: 8, KeyJ: 16, KeyU: 32, KeyL: 64, KeyI: 128, KeyO: 256 };
const heroes = {
  chiyan: {
    name: "赤焰",
    skill: "焚日升龙",
    level: 1,
    reach: 74,
    windup: 21,
    damage: 25,
    lift: 7,
    strikes: 1,
    ultimate: "烬天龙啸",
    trait: "灼烧 · 升龙浮空"
  },
  binglan: {
    name: "冰岚",
    skill: "霜棘裂地",
    level: 2,
    reach: 111,
    windup: 25,
    damage: 20,
    lift: 4,
    strikes: 1,
    ultimate: "极夜冰狱",
    trait: "冻结 · 冰墙拦截"
  },
  leichi: {
    name: "雷驰",
    skill: "瞬光雷拳",
    level: 0,
    reach: 108,
    windup: 12,
    damage: 18,
    lift: 2,
    strikes: 3,
    ultimate: "九霄雷骤",
    trait: "瞬移 · 三重雷拳"
  },
  yeyan: {
    name: "夜魇",
    skill: "蚀月轮",
    level: 1,
    reach: 96,
    windup: 24,
    damage: 22,
    lift: 5,
    strikes: 2,
    ultimate: "千影月蚀",
    trait: "影分身 · 绕背突袭"
  },
  qingheng: {
    name: "青衡",
    skill: "回风扫",
    level: 2,
    reach: 86,
    windup: 20,
    damage: 23,
    lift: 3,
    strikes: 2,
    ultimate: "苍岚破空",
    trait: "二段跳 · 回旋连踢"
  },
  feiying: {
    name: "绯樱",
    skill: "千瓣绽",
    level: 0,
    reach: 120,
    windup: 17,
    damage: 19,
    lift: 4,
    strikes: 3,
    ultimate: "万樱归蝶",
    trait: "追踪花瓣 · 连续命中"
  },
  claude: {
    name: "Claude娘",
    skill: "星轨裁决",
    level: 1,
    reach: 112,
    windup: 22,
    damage: 21,
    lift: 6,
    strikes: 3,
    ultimate: "日蚀天坠",
    trait: "锁定星阵 · 三段对空"
  },
  deepseek: {
    name: "DeepSeek娘",
    skill: "鲸崽出击",
    level: 1,
    reach: 104,
    windup: 20,
    damage: 21,
    lift: 4,
    strikes: 3,
    ultimate: "大肥鱼炮",
    trait: "Q版鲸崽 · 发射与协战"
  }
};
const roster = Object.keys(heroes).map((id) => ({ id, ...heroes[id] }));
const levels = ["普通", "中段", "下段"];
const stages = ["落日天台", "霓虹雨巷", "樱庭春晓", "雪岭神社"];
function fighter(hero, x, dir) {
  return {
    hero,
    x,
    dir,
    y: 0,
    vy: 0,
    vx: 0,
    hp: 100,
    energy: 40,
    attack: 0,
    move: 0,
    level: 0,
    stun: 0,
    guard: 0,
    guardAge: 0,
    block: 0,
    dash: 0,
    cooldown: 0,
    moving: false,
    spark: 0,
    impact: 0,
    impactLevel: 0,
    previous: 0,
    buffer: 0,
    ttl: 0,
    chain: 0,
    confirmed: false,
    double: false,
    hits: 0,
    total: 0,
    combo: 0,
    down: 0,
    burn: 0,
    ice: 0,
    counter: 0,
    wall: 0,
    wallX: 0,
    wallSide: 1,
    origin: 0,
    blink: 0,
    aim: 0,
    aimY: 0,
    super: false,
    assist: 0,
    assistCd: 0,
    assistHit: 0,
    pup: 0,
    pupX: 0,
    pupDir: 1,
    pupHit: false
  };
}
function newFight(first = 0, second = 1, stage = 0) {
  return {
    players: [fighter(first, 115, 1), fighter(second, 365, -1)],
    stage,
    time: 3600,
    countdown: 180,
    freeze: 0,
    result: "",
    wins: [0, 0],
    round: 1,
    ending: 0,
    slow: 0,
    tick: 0,
    cut: 0,
    caster: 0,
    choosing: false,
    ready: [false, false],
    ping: -1
  };
}
const contact = 14;
const moves = [
  { level: 0, reach: 49, windup: 5, damage: 5, lift: 0 },
  { level: 2, reach: 59, windup: 13, damage: 10, lift: 2 },
  { level: 1, reach: 51, windup: 7, damage: 11, lift: 0 },
  { level: 0, reach: 54, windup: 5, damage: 6, lift: 0 },
  { level: 0, reach: 58, windup: 7, damage: 8, lift: 5 }
];
function technique(p) {
  if (p.move !== 3) return moves[p.chain ? p.chain + 2 : p.move];
  const base = roster[p.hero];
  return p.super ? { ...base, reach: base.reach + 46, damage: 36, windup: 16 } : base;
}
function collect(p, input) {
  const tap = input & ~p.previous & (keys.KeyJ | keys.KeyU | keys.KeyO | keys.KeyK | keys.KeyL);
  p.previous = input;
  if (tap) {
    p.buffer = tap | input & keys.KeyS;
    p.ttl = 9;
  }
}
function move(p, other, input) {
  for (const key of ["stun", "attack", "cooldown", "dash", "spark", "block", "counter", "ice", "burn", "wall", "blink", "combo"]) {
    if (p[key]) p[key]--;
  }
  if (p.burn && p.burn % 30 === 0) p.hp = Math.max(1, p.hp - 1);
  if (p.down && !p.y && !p.vy) p.down--;
  if (!p.combo) p.hits = p.total = 0;
  p.energy = Math.min(100, p.energy + 0.12);
  const walk = Number(!!(input & keys.KeyD)) - Number(!!(input & keys.KeyA));
  const low = !!(input & keys.KeyS);
  const free = !p.stun && !p.dash && !p.block && !p.down && !p.ice;
  const cancel = p.confirmed && p.attack > 0 && p.attack <= contact - 2 && p.move !== 3;
  const oldGuard = p.guard;
  if (!p.block) p.guard = 0;
  p.moving = false;
  const cmd = p.buffer;
  const jump = !!(cmd & keys.KeyK) && (!p.y || roster[p.hero].id === "qingheng" && !p.double);
  const ultimate = !!(cmd & keys.KeyO) && p.energy >= 100;
  const skill = !p.y && (ultimate || !!(cmd & keys.KeyU) && p.energy >= 40);
  const follow = cancel && p.move === 0 && p.chain < 2 && !!(cmd & keys.KeyJ);
  if (free && (!p.attack || cancel && (skill || follow || jump))) {
    if (jump && !skill) {
      p.double = !!p.y;
      p.vy = p.double ? 5.3 : 7;
      p.attack = 0;
      p.vx = walk * 2;
      p.buffer = 0;
    }
    const air = p.y > 0 || p.vy > 0;
    if (skill || cmd & keys.KeyJ) {
      p.move = skill ? 3 : air ? 2 : cmd & keys.KeyS ? 1 : 0;
      p.chain = follow && !p.move ? p.chain + 1 : 0;
      p.super = ultimate && skill;
      p.confirmed = false;
      const tech = technique(p);
      p.level = tech.level;
      p.attack = contact + tech.windup;
      p.buffer = 0;
      p.vx = air ? walk * 2 : p.chain ? p.dir * 2.4 : 0;
      if (skill) {
        p.energy -= ultimate ? 100 : 40;
        p.aim = Math.min(tech.reach, Math.abs(other.x - p.x));
        p.aimY = other.y;
      }
    } else if (!air && (low || input & keys.KeyI)) {
      p.guard = low ? 2 : 1;
    } else if (cmd & keys.KeyL && !p.cooldown) {
      p.dash = 8;
      p.cooldown = 36;
      p.vx = (walk || p.dir) * 8;
      p.buffer = 0;
    } else {
      p.moving = !!walk;
      p.x += walk * 2.5;
    }
  }
  if (p.ttl && --p.ttl === 0) p.buffer = 0;
  p.guardAge = p.guard ? oldGuard === p.guard ? p.guardAge + 1 : 1 : 0;
  p.x += p.vx;
  if (!p.dash) p.vx *= 0.76;
  p.y = Math.max(0, Math.min(100, p.y + p.vy));
  p.vy = p.y ? p.vy - 0.36 : 0;
  if (!p.y) p.double = false;
}
function launchPup(p, target) {
  if (!p.pup) return;
  if (p.pupHit) {
    p.pup--;
    return;
  }
  p.pup--;
  p.pupX += p.pupDir * 9;
  if (p.pupX <= 6 || p.pupX >= 474) {
    p.pup = 0;
    return;
  }
  if (!target.hp || target.dash >= 5 || target.y >= 45 || Math.abs(p.pupX - target.x) > 24) return;
  const guarded = target.guard === 1;
  const guarding = !!target.guard;
  const before = target.hp;
  const amount = guarded ? 12 : 30;
  target.hp = Math.max(0, before - amount);
  target.energy = Math.min(100, target.energy + (guarded ? 4 : amount));
  p.hits++;
  p.total += Math.min(before, amount);
  p.combo = 36;
  p.confirmed = true;
  target.spark = 17;
  target.impact = guarded ? 3 : guarding ? 2 : 1;
  target.impactLevel = 1;
  target.counter = 0;
  target.ice = 0;
  if (guarded) {
    target.block = 10;
    target.vx = p.pupDir * 2;
  } else {
    target.hits = target.total = target.combo = 0;
    target.guard = target.block = target.dash = target.attack = target.buffer = 0;
    target.stun = 21;
    target.vx = p.pupDir * 9;
    target.vy = 5;
    target.down = 17;
  }
  p.pupHit = true;
  p.pup = 16;
  p.pupX = target.x;
}
function assistPup(p, target) {
  if (p.assistHit > 0) p.assistHit--;
  if (!p.assist || p.pup) return;
  p.assist--;
  if (p.assistCd > 0) p.assistCd--;
  if (p.assistCd || !target.hp || target.dash >= 5) return;
  p.assistCd = 64;
  p.assistHit = 12;
  const guarded = target.guard === 1;
  const guarding = !!target.guard;
  const amount = guarded ? 1 : 4;
  target.hp = Math.max(0, target.hp - amount);
  target.energy = Math.min(100, target.energy + (guarded ? 2 : amount));
  p.energy = Math.min(100, p.energy + 2);
  target.spark = 17;
  target.impact = guarded ? 3 : guarding ? 2 : 1;
  target.impactLevel = 0;
  if (!guarded) target.vx += p.dir * 0.8;
}
const starRadius = (p) => p.super ? 30 : 19;
function ability(p, target) {
  if (p.move !== 3 || !p.attack) return;
  const distance = Math.abs(target.x - p.x);
  const reach = technique(p).reach;
  if (roster[p.hero].id === "claude" && p.attack >= contact + 6) {
    p.aim = p.x + Math.max(-reach, Math.min(reach, target.x - p.x));
  }
  if (roster[p.hero].id === "feiying") {
    p.aim += Math.max(-5, Math.min(5, Math.min(reach, distance) - p.aim));
    p.aimY += Math.max(-4, Math.min(4, target.y - p.aimY));
  }
  if (p.attack !== contact + 3) return;
  if (roster[p.hero].id === "binglan") {
    p.wall = 49;
    p.wallSide = p.dir;
    p.wallX = p.x + p.dir * Math.min(52, Math.max(13, distance - 14));
  }
  if ((roster[p.hero].id === "leichi" || roster[p.hero].id === "yeyan") && distance <= reach) {
    p.origin = p.x;
    p.blink = 12;
    p.x = target.x + p.dir * (roster[p.hero].id === "yeyan" ? 35 : -31);
  }
}
function strikes(p) {
  return p.move === 3 ? p.super ? 4 : roster[p.hero].strikes : 1;
}
function strike(p, target) {
  if (p.move === 3 && p.super && roster[p.hero].id === "deepseek") return false;
  const age = contact - p.attack;
  if (target.dash >= 5) return false;
  if (age < 0 || age % 3 || age >= strikes(p) * 3 || target.down && !target.y) return false;
  const distance = Math.abs(target.x - p.x);
  if (p.move === 3 && roster[p.hero].id === "claude") return Math.abs(target.x - p.aim) <= starRadius(p);
  if (distance > technique(p).reach) return false;
  if (p.move === 3 && roster[p.hero].id === "feiying") return Math.abs(p.aim - distance) <= 21 && Math.abs(target.y - p.aimY) <= 30;
  if (p.level === 2) return target.y < 9;
  if (p.move === 2) return p.y >= target.y - 20 && p.y <= target.y + 50;
  return Math.abs(p.y - target.y) < (p.move === 3 && roster[p.hero].id === "chiyan" ? 68 : 39);
}
function hit(p, target, attack) {
  const special = p.move === 3;
  const guarded = target.guard && (!p.level || target.guard === p.level);
  const perfect = guarded && target.guardAge <= 5 && !target.block;
  target.spark = 17;
  target.impactLevel = p.level;
  target.impact = perfect ? 4 : guarded ? 3 : target.guard ? 2 : 1;
  if (guarded) {
    target.block = perfect ? 3 : 10;
    target.vx = p.dir * (perfect ? 0 : 2);
    target.energy = Math.min(100, target.energy + (perfect ? 18 : 4));
    if (perfect) {
      target.counter = 19;
      p.stun = 20;
      p.attack = 0;
    }
    return perfect ? 6 : 3;
  }
  const { damage, lift } = technique(p);
  const count = strikes(p);
  const last = contact - attack === (count - 1) * 3;
  const amount = Math.floor(damage / count) + (last ? damage % count : 0) + (p.counter ? 4 : 0) + (roster[p.hero].id === "deepseek" && p.move === 0 && p.chain === 2 && last ? 3 : 0);
  p.counter = 0;
  p.confirmed = true;
  p.hits++;
  p.total += Math.min(amount, target.hp);
  p.combo = 36;
  target.hits = target.total = target.combo = 0;
  target.hp = Math.max(0, target.hp - amount);
  target.energy = Math.min(100, target.energy + amount);
  if (!special) p.energy = Math.min(100, p.energy + 12);
  target.guard = target.block = target.dash = target.attack = target.buffer = 0;
  target.vx = p.dir * (last ? special ? 9 : p.move === 0 ? 1 : 4 : 0.25);
  target.stun = special ? 21 : 15;
  target.counter = 0;
  target.ice = 0;
  if (last) {
    if (special && roster[p.hero].id === "chiyan") target.burn = 121;
    if (special && roster[p.hero].id === "binglan") target.ice = 34;
    else if (lift) target.vy = lift;
    if (p.chain === 2 || p.move === 1 || special && roster[p.hero].id !== "binglan") target.down = 17;
  }
  return last ? special ? 7 : 3 : 2;
}
function finish(f) {
  const [a, b] = f.players;
  const winner = a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1;
  if (winner >= 0) f.wins[winner]++;
  f.cut = 0;
  f.ending = 125;
  f.freeze = 0;
}
function step(f, inputs, training = false) {
  if (f.result || f.choosing) return;
  const [a, b] = f.players;
  if (f.ending) {
    if (f.ending <= 80 || f.ending % 3 === 0) {
      for (const p of f.players) {
        p.x = Math.min(462, Math.max(18, p.x + p.vx));
        p.vx *= 0.78;
        p.y = Math.max(0, p.y + p.vy);
        p.vy = p.y ? p.vy - 0.36 : 0;
        p.attack = Math.max(0, p.attack - 1);
        p.spark = Math.max(0, p.spark - 1);
        p.blink = Math.max(0, p.blink - 1);
        p.dash = p.guard = p.stun = 0;
      }
    }
    if (--f.ending) return;
    if (f.wins.includes(2)) f.result = (f.wins[0] === 2 ? "1P" : "2P") + " 获胜";
    else Object.assign(f, newFight(a.hero, b.hero, f.stage), { round: f.round + 1, wins: f.wins, ping: f.ping });
    return;
  }
  if (f.countdown) {
    f.countdown--;
    return;
  }
  collect(a, inputs[0]);
  collect(b, inputs[1]);
  if (f.cut) {
    f.cut--;
    return;
  }
  if (f.freeze) {
    f.freeze--;
    return;
  }
  if (f.slow && --f.slow % 2) return;
  f.tick++;
  move(a, b, inputs[0]);
  move(b, a, inputs[1]);
  for (const [i, p] of f.players.entries()) {
    const target = f.players[1 - i];
    launchPup(p, target);
    assistPup(p, target);
    if (p.super && p.attack === contact + technique(p).windup) {
      f.cut = 41;
      f.caster = i;
      if (roster[p.hero].id === "deepseek") {
        p.pup = 76;
        p.pupX = p.x + p.dir * 22;
        p.pupDir = p.dir;
        p.pupHit = false;
        p.assist = 540;
        p.assistCd = 48;
        p.assistHit = 0;
      }
    }
    ability(p, target);
    if (p.wall) {
      const gap = (target.x - p.wallX) * p.wallSide;
      if (target.y >= 36 || target.blink) p.wallSide = Math.sign(target.x - p.wallX) || p.wallSide;
      else if (gap < 10) target.x = p.wallX + p.wallSide * 10;
    }
  }
  const [left, right] = a.x <= b.x ? [a, b] : [b, a];
  left.x = Math.max(18, Math.min(462, left.x));
  right.x = Math.max(18, Math.min(462, right.x));
  if (right.x - left.x < 26 && Math.abs(a.y - b.y) < 38) {
    left.x = Math.max(18, Math.min(436, (left.x + right.x - 26) / 2));
    right.x = left.x + 26;
  }
  left.dir = 1;
  right.dir = -1;
  const first = strike(a, b);
  const second = strike(b, a);
  const secondAttack = b.attack;
  if (first) f.freeze = hit(a, b, a.attack);
  if (second) f.freeze = Math.max(f.freeze, hit(b, a, secondAttack));
  if (a.counter === 19 || b.counter === 19) f.slow = 24;
  if (training) {
    for (const p of f.players) {
      p.energy = 100;
      if (!p.hp || !p.stun && !p.spark && !p.down && !p.burn) p.hp = 100;
    }
  } else if (!--f.time || !a.hp || !b.hp) finish(f);
}
const __vite_glob_0_0 = "" + new URL("hero-binglan-lIhQQRcO.png", import.meta.url).href;
const __vite_glob_0_1 = "" + new URL("hero-chiyan-YtszUrVl.png", import.meta.url).href;
const __vite_glob_0_2 = "" + new URL("hero-claude-D7inc0Jt.png", import.meta.url).href;
const __vite_glob_0_3 = "" + new URL("hero-deepseek-Hu04-E0P.png", import.meta.url).href;
const __vite_glob_0_4 = "" + new URL("hero-feiying-BDq1Thtq.png", import.meta.url).href;
const __vite_glob_0_5 = "" + new URL("hero-leichi-DBzVs5nZ.png", import.meta.url).href;
const __vite_glob_0_6 = "" + new URL("hero-qingheng-dZGTrbTT.png", import.meta.url).href;
const __vite_glob_0_7 = "" + new URL("hero-yeyan-DgCswPs5.png", import.meta.url).href;
const __vite_glob_0_8 = "" + new URL("motion-binglan-D0dtlYnU.png", import.meta.url).href;
const __vite_glob_0_9 = "" + new URL("motion-chiyan-pCRAzPiT.png", import.meta.url).href;
const __vite_glob_0_10 = "" + new URL("motion-claude-Cq7qDDmM.png", import.meta.url).href;
const __vite_glob_0_11 = "" + new URL("motion-deepseek-Dv_sVvs7.png", import.meta.url).href;
const __vite_glob_0_12 = "" + new URL("motion-feiying-CuUFNld6.png", import.meta.url).href;
const __vite_glob_0_13 = "" + new URL("motion-leichi-CGj7WAHE.png", import.meta.url).href;
const __vite_glob_0_14 = "" + new URL("motion-qingheng-KFmRfrY3.png", import.meta.url).href;
const __vite_glob_0_15 = "" + new URL("motion-yeyan-GiKIGzft.png", import.meta.url).href;
const frames = {
  chiyan: [
    // 赤焰
    [16, 9, 293, 347, 71, 0.52],
    [379, 32, 320, 321, 65, 0.54],
    [750, 37, 297, 318, 65, 0.54],
    [1141, 7, 239, 255, 52, 0.56],
    [15, 385, 316, 321, 64, 0.5],
    [366, 375, 345, 333, 68, 0.44],
    [734, 437, 367, 262, 48, 0.33],
    [1093, 368, 349, 248, 49, 0.4],
    [28, 728, 285, 355, 71, 0.51],
    [402, 836, 227, 245, 46, 0.56],
    [738, 720, 328, 362, 79, 0.49],
    [1101, 755, 315, 326, 67, 0.58]
  ],
  binglan: [
    // 冰岚
    [53, 7, 255, 345, 73, 0.52],
    [391, 10, 307, 331, 66, 0.54],
    [777, 19, 270, 332, 66, 0.53],
    [1132, 0, 241, 260, 52, 0.57],
    [25, 395, 309, 314, 64, 0.51],
    [376, 373, 339, 336, 70, 0.46],
    [722, 455, 401, 262, 48, 0.36],
    [1086, 365, 356, 230, 45, 0.38],
    [57, 722, 266, 351, 73, 0.5],
    [393, 807, 223, 264, 50, 0.58],
    [704, 764, 370, 308, 58, 0.51],
    [1109, 736, 318, 337, 69, 0.58]
  ],
  leichi: [
    // 雷驰
    [44, 7, 271, 350, 74, 0.5],
    [383, 22, 295, 334, 70, 0.49],
    [742, 23, 322, 334, 70, 0.51],
    [1161, 6, 210, 262, 55, 0.5],
    [29, 410, 276, 306, 66, 0.52],
    [365, 366, 343, 350, 74, 0.43],
    [714, 454, 380, 256, 51, 0.29],
    [1087, 365, 361, 258, 53, 0.37],
    [39, 727, 268, 352, 74, 0.5],
    [398, 825, 215, 254, 49, 0.5],
    [652, 765, 429, 310, 65, 0.45],
    [1122, 738, 289, 339, 71, 0.57]
  ],
  yeyan: [
    // 夜魇
    [13, 7, 319, 351, 72, 0.55],
    [380, 27, 312, 329, 67, 0.56],
    [749, 20, 319, 337, 67, 0.57],
    [1118, 8, 286, 291, 60, 0.57],
    [6, 403, 316, 299, 64, 0.56],
    [358, 382, 361, 317, 68, 0.49],
    [712, 482, 388, 217, 45, 0.35],
    [1091, 371, 351, 262, 55, 0.39],
    [11, 728, 317, 351, 72, 0.56],
    [367, 840, 295, 239, 46, 0.55],
    [713, 736, 358, 342, 71, 0.53],
    [1097, 742, 324, 337, 70, 0.62]
  ],
  qingheng: [
    // 青衡
    [45, 6, 279, 353, 74, 0.5],
    [369, 23, 312, 334, 68, 0.52],
    [763, 22, 298, 335, 68, 0.54],
    [1152, 6, 230, 270, 55, 0.56],
    [7, 404, 323, 309, 64, 0.55],
    [364, 374, 353, 338, 70, 0.48],
    [725, 446, 399, 264, 50, 0.37],
    [1089, 359, 357, 242, 49, 0.4],
    [43, 723, 287, 359, 74, 0.5],
    [374, 818, 285, 263, 50, 0.55],
    [714, 790, 397, 292, 54, 0.35],
    [1109, 725, 305, 356, 71, 0.53]
  ],
  feiying: [
    // 绯樱
    [44, 3, 273, 359, 71, 0.5],
    [389, 14, 281, 348, 65, 0.5],
    [743, 20, 307, 342, 65, 0.5],
    [1159, 0, 193, 288, 53, 0.5],
    [20, 402, 275, 319, 63, 0.5],
    [353, 384, 349, 337, 68, 0.43],
    [730, 456, 382, 265, 48, 0.32],
    [1095, 363, 351, 254, 49, 0.35],
    [38, 727, 289, 358, 71, 0.5],
    [407, 828, 200, 257, 49, 0.5],
    [710, 740, 362, 344, 70, 0.48],
    [1123, 732, 285, 352, 68, 0.55]
  ],
  claude: [
    // Claude娘
    [51, 7, 250, 350, 72, 0.56],
    [421, 21, 258, 325, 68, 0.55],
    [779, 21, 250, 333, 68, 0.56],
    [1131, 0, 252, 277, 56, 0.57],
    [45, 376, 279, 326, 67, 0.52],
    [405, 376, 294, 327, 67, 0.46],
    [723, 440, 354, 263, 51, 0.36],
    [1096, 360, 333, 343, 69, 0.36],
    [59, 724, 237, 356, 72, 0.55],
    [388, 799, 233, 281, 52, 0.56],
    [735, 733, 301, 347, 70, 0.45],
    [1112, 740, 287, 340, 69, 0.56]
  ],
  deepseek: [
    // DeepSeek娘
    [0, 0, 362, 362, 78, 0.5],
    [362, 0, 362, 362, 78, 0.5],
    [724, 0, 362, 362, 78, 0.5],
    [1086, 0, 362, 362, 78, 0.5],
    [0, 362, 362, 362, 78, 0.5],
    [362, 362, 362, 362, 78, 0.5],
    [724, 362, 362, 362, 78, 0.5],
    [1086, 362, 362, 362, 78, 0.5],
    [0, 724, 362, 362, 78, 0.5],
    [362, 724, 362, 362, 78, 0.5],
    [724, 724, 362, 362, 78, 0.5],
    [1086, 724, 362, 362, 78, 0.5]
  ]
};
const motions = {
  chiyan: [
    // 赤焰
    [27, 20, 163, 206, 68, 0.54],
    [270, 25, 153, 201, 66, 0.54],
    [491, 22, 174, 203, 67, 0.54],
    [724, 19, 180, 207, 68, 0.54],
    [951, 26, 192, 198, 65, 0.54],
    [1201, 27, 156, 200, 66, 0.54],
    [12, 258, 190, 203, 72, 0.52],
    [244, 263, 190, 198, 71, 0.52],
    [472, 262, 191, 197, 70, 0.5],
    [688, 266, 228, 193, 69, 0.44],
    [935, 256, 192, 203, 72, 0.48],
    [1177, 265, 181, 194, 69, 0.52],
    [33, 557, 163, 150, 54, 0.52],
    [255, 522, 162, 185, 66, 0.52],
    [482, 509, 164, 198, 71, 0.52],
    [716, 493, 160, 215, 77, 0.51],
    [946, 475, 161, 229, 82, 0.51],
    [1182, 518, 175, 190, 68, 0.52],
    [37, 735, 130, 204, 63, 0.52],
    [248, 736, 144, 189, 58, 0.52],
    [469, 736, 164, 197, 60, 0.43],
    [683, 736, 222, 198, 61, 0.38],
    [937, 736, 197, 193, 59, 0.46],
    [1181, 743, 167, 184, 56, 0.52],
    [15, 958, 177, 177, 63, 0.55],
    [235, 981, 206, 147, 52, 0.5],
    [450, 1049, 239, 85, 30, 0.5],
    [710, 1007, 206, 124, 44, 0.5],
    [957, 969, 152, 164, 59, 0.52],
    [1195, 944, 164, 194, 69, 0.52]
  ],
  binglan: [
    // 冰岚
    [39, 17, 148, 207, 69, 0.54],
    [265, 19, 174, 199, 66, 0.54],
    [507, 16, 169, 206, 69, 0.54],
    [735, 16, 169, 201, 67, 0.54],
    [974, 16, 156, 209, 70, 0.54],
    [1208, 15, 144, 210, 70, 0.54],
    [31, 255, 166, 205, 74, 0.52],
    [253, 257, 186, 205, 74, 0.52],
    [477, 257, 184, 205, 74, 0.5],
    [696, 259, 209, 203, 74, 0.44],
    [942, 257, 179, 205, 74, 0.48],
    [1182, 256, 158, 206, 75, 0.52],
    [31, 532, 132, 163, 59, 0.52],
    [258, 519, 127, 176, 64, 0.52],
    [492, 508, 128, 185, 67, 0.52],
    [726, 490, 122, 203, 74, 0.51],
    [955, 478, 128, 202, 73, 0.51],
    [1178, 510, 136, 184, 67, 0.52],
    [36, 724, 132, 194, 61, 0.52],
    [258, 723, 137, 194, 61, 0.52],
    [476, 724, 199, 192, 60, 0.43],
    [699, 723, 202, 191, 60, 0.38],
    [936, 723, 154, 182, 57, 0.46],
    [1171, 726, 146, 194, 61, 0.52],
    [16, 938, 171, 193, 70, 0.55],
    [235, 967, 204, 164, 60, 0.5],
    [463, 999, 210, 131, 48, 0.5],
    [695, 1037, 212, 94, 34, 0.5],
    [962, 997, 168, 135, 49, 0.52],
    [1189, 941, 152, 191, 69, 0.52]
  ],
  leichi: [
    // 雷驰
    [15, 16, 176, 213, 70, 0.54],
    [254, 19, 194, 209, 69, 0.54],
    [484, 24, 244, 197, 65, 0.54],
    [767, 21, 131, 208, 68, 0.54],
    [970, 25, 171, 205, 67, 0.54],
    [1229, 23, 120, 208, 68, 0.54],
    [16, 251, 180, 211, 75, 0.52],
    [240, 251, 179, 211, 75, 0.52],
    [466, 251, 192, 211, 75, 0.5],
    [684, 260, 234, 201, 72, 0.44],
    [927, 260, 212, 201, 72, 0.48],
    [1178, 252, 179, 210, 75, 0.52],
    [39, 552, 138, 158, 56, 0.52],
    [256, 540, 144, 169, 60, 0.52],
    [472, 509, 160, 200, 71, 0.52],
    [703, 481, 152, 229, 82, 0.51],
    [963, 476, 134, 229, 82, 0.51],
    [1178, 513, 178, 197, 70, 0.52],
    [34, 738, 135, 201, 62, 0.52],
    [252, 735, 128, 191, 59, 0.52],
    [447, 734, 204, 191, 59, 0.43],
    [672, 735, 230, 176, 54, 0.38],
    [931, 735, 165, 198, 61, 0.46],
    [1170, 735, 135, 190, 58, 0.52],
    [23, 945, 183, 186, 66, 0.55],
    [224, 975, 213, 157, 56, 0.5],
    [455, 1039, 215, 95, 34, 0.5],
    [704, 1007, 191, 125, 45, 0.5],
    [952, 992, 149, 141, 50, 0.52],
    [1188, 938, 166, 193, 69, 0.52]
  ],
  yeyan: [
    // 夜魇
    [25, 26, 182, 187, 64, 0.54],
    [266, 27, 161, 189, 64, 0.54],
    [487, 19, 183, 185, 63, 0.54],
    [723, 24, 175, 192, 65, 0.54],
    [959, 30, 164, 186, 63, 0.54],
    [1192, 31, 155, 184, 63, 0.54],
    [22, 244, 179, 199, 73, 0.52],
    [251, 244, 181, 198, 73, 0.52],
    [476, 246, 188, 197, 73, 0.5],
    [702, 250, 204, 193, 71, 0.44],
    [940, 251, 194, 190, 70, 0.48],
    [1168, 252, 187, 189, 70, 0.52],
    [20, 524, 159, 146, 54, 0.52],
    [264, 514, 143, 159, 59, 0.52],
    [483, 495, 155, 179, 66, 0.52],
    [713, 468, 148, 208, 77, 0.51],
    [950, 458, 151, 216, 80, 0.51],
    [1181, 504, 165, 171, 63, 0.52],
    [29, 708, 152, 197, 63, 0.52],
    [267, 703, 145, 195, 62, 0.52],
    [492, 704, 166, 192, 61, 0.43],
    [707, 702, 201, 202, 64, 0.38],
    [930, 703, 166, 198, 63, 0.46],
    [1180, 707, 138, 195, 62, 0.52],
    [23, 936, 172, 185, 68, 0.55],
    [216, 964, 226, 155, 57, 0.5],
    [455, 1014, 230, 103, 38, 0.5],
    [695, 996, 214, 126, 47, 0.5],
    [952, 982, 171, 141, 52, 0.52],
    [1176, 926, 176, 199, 73, 0.52]
  ],
  qingheng: [
    // 青衡
    [33, 24, 168, 209, 73, 0.54],
    [276, 22, 168, 211, 73, 0.54],
    [492, 22, 175, 205, 71, 0.54],
    [733, 29, 149, 204, 71, 0.54],
    [959, 30, 152, 203, 71, 0.54],
    [1193, 30, 149, 203, 71, 0.54],
    [42, 257, 174, 200, 76, 0.52],
    [263, 258, 167, 199, 75, 0.52],
    [481, 258, 179, 199, 75, 0.5],
    [699, 258, 214, 199, 75, 0.44],
    [930, 262, 217, 195, 74, 0.48],
    [1167, 264, 187, 193, 73, 0.52],
    [49, 548, 145, 145, 55, 0.52],
    [278, 529, 144, 164, 62, 0.52],
    [508, 511, 138, 182, 69, 0.52],
    [728, 470, 146, 222, 84, 0.51],
    [953, 469, 139, 220, 83, 0.51],
    [1169, 519, 178, 174, 66, 0.52],
    [48, 735, 141, 182, 59, 0.52],
    [267, 714, 162, 201, 65, 0.52],
    [499, 709, 156, 185, 60, 0.43],
    [711, 708, 168, 208, 68, 0.38],
    [936, 709, 206, 204, 66, 0.46],
    [1190, 721, 150, 195, 63, 0.52],
    [17, 946, 182, 180, 68, 0.55],
    [228, 989, 209, 134, 51, 0.5],
    [443, 1054, 260, 76, 29, 0.5],
    [712, 988, 209, 140, 53, 0.5],
    [965, 979, 143, 147, 55, 0.52],
    [1179, 933, 179, 197, 74, 0.52]
  ],
  feiying: [
    // 绯樱
    [17, 11, 177, 208, 67, 0.54],
    [263, 12, 166, 208, 67, 0.54],
    [500, 14, 174, 207, 66, 0.54],
    [753, 18, 135, 203, 65, 0.54],
    [974, 12, 147, 209, 67, 0.54],
    [1184, 17, 175, 202, 65, 0.54],
    [24, 241, 169, 208, 72, 0.52],
    [251, 244, 178, 205, 71, 0.52],
    [475, 243, 191, 203, 71, 0.5],
    [698, 245, 225, 203, 71, 0.44],
    [947, 244, 173, 203, 71, 0.48],
    [1184, 241, 163, 207, 72, 0.52],
    [34, 516, 131, 171, 60, 0.52],
    [268, 502, 135, 185, 64, 0.52],
    [496, 488, 142, 202, 70, 0.52],
    [725, 473, 141, 217, 76, 0.51],
    [978, 461, 130, 222, 77, 0.51],
    [1193, 498, 147, 191, 66, 0.52],
    [42, 711, 129, 203, 61, 0.52],
    [274, 710, 117, 197, 59, 0.52],
    [499, 706, 122, 189, 57, 0.43],
    [713, 703, 209, 165, 49, 0.38],
    [975, 702, 134, 211, 63, 0.46],
    [1183, 704, 165, 203, 61, 0.52],
    [22, 929, 176, 205, 71, 0.55],
    [224, 956, 230, 178, 62, 0.5],
    [457, 1018, 239, 114, 40, 0.5],
    [725, 986, 161, 144, 50, 0.5],
    [949, 958, 170, 176, 61, 0.52],
    [1190, 919, 167, 217, 76, 0.52]
  ],
  claude: [
    // Claude娘
    [33, 5, 182, 212, 69, 0.57],
    [257, 5, 170, 211, 68, 0.57],
    [472, 5, 174, 211, 68, 0.57],
    [692, 5, 159, 211, 69, 0.56],
    [914, 5, 173, 211, 68, 0.57],
    [1153, 5, 192, 211, 68, 0.56],
    [39, 221, 153, 215, 71, 0.52],
    [252, 221, 169, 215, 71, 0.52],
    [473, 221, 167, 215, 71, 0.53],
    [697, 221, 173, 215, 71, 0.52],
    [932, 221, 202, 215, 71, 0.41],
    [1170, 221, 162, 215, 71, 0.54],
    [29, 494, 167, 176, 55, 0.55],
    [251, 486, 162, 183, 59, 0.55],
    [473, 474, 162, 195, 64, 0.55],
    [693, 463, 161, 206, 68, 0.55],
    [920, 449, 171, 220, 72, 0.54],
    [1152, 438, 176, 231, 76, 0.55],
    [25, 681, 164, 208, 69, 0.55],
    [239, 678, 172, 211, 69, 0.54],
    [463, 677, 176, 211, 69, 0.54],
    [678, 676, 221, 212, 69, 0.44],
    [914, 673, 219, 214, 70, 0.41],
    [1152, 677, 184, 211, 69, 0.54],
    [9, 901, 184, 225, 71, 0.56],
    [200, 966, 225, 155, 49, 0.51],
    [427, 1043, 259, 78, 25, 0.5],
    [689, 971, 218, 149, 48, 0.5],
    [939, 950, 173, 171, 56, 0.54],
    [1151, 891, 189, 236, 76, 0.55]
  ],
  deepseek: [
    // DeepSeek娘
    [0, 0, 229, 229, 76, 0.5],
    [229, 0, 229, 229, 76, 0.5],
    [458, 0, 229, 229, 76, 0.5],
    [687, 0, 229, 229, 76, 0.5],
    [916, 0, 229, 229, 76, 0.5],
    [1145, 0, 229, 229, 76, 0.5],
    [0, 229, 229, 229, 76, 0.5],
    [229, 229, 229, 229, 76, 0.5],
    [458, 229, 229, 229, 76, 0.5],
    [687, 229, 229, 229, 76, 0.5],
    [916, 229, 229, 229, 76, 0.5],
    [1145, 229, 229, 229, 76, 0.5],
    [0, 458, 229, 229, 76, 0.5],
    [229, 458, 229, 229, 76, 0.5],
    [458, 458, 229, 229, 76, 0.5],
    [687, 458, 229, 229, 76, 0.5],
    [916, 458, 229, 229, 76, 0.5],
    [1145, 458, 229, 229, 76, 0.5],
    [0, 687, 229, 229, 76, 0.5],
    [229, 687, 229, 229, 76, 0.5],
    [458, 687, 229, 229, 76, 0.5],
    [687, 687, 229, 229, 76, 0.5],
    [916, 687, 229, 229, 76, 0.5],
    [1145, 687, 229, 229, 76, 0.5],
    [0, 916, 229, 229, 76, 0.5],
    [229, 916, 229, 229, 76, 0.5],
    [458, 916, 229, 229, 76, 0.5],
    [687, 916, 229, 229, 76, 0.5],
    [916, 916, 229, 229, 76, 0.5],
    [1145, 916, 229, 229, 76, 0.5]
  ]
};
const palette = {
  chiyan: ["#eb3036", "#811939", "#ffaf30"],
  binglan: ["#3381ed", "#203177", "#6ffaff"],
  leichi: ["#ffa817", "#a14a16", "#fff37e"],
  yeyan: ["#8534d1", "#421771", "#ff67ff"],
  qingheng: ["#18ad84", "#095654", "#98ffbd"],
  feiying: ["#ef3887", "#881450", "#ffabd7"],
  claude: ["#f97839", "#883521", "#ffdb91"],
  deepseek: ["#2f7bff", "#143a9c", "#8fe6ff"]
};
const colors = roster.map((hero) => palette[hero.id]);
function pose(p, t, ending) {
  const id = roster[p.hero].id;
  const prone = motions[id][27][4] < motions[id][26][4] ? 39 : 38;
  if (!p.hp) return ending > 114 ? 36 : ending > 98 || p.y ? 37 : prone;
  if (p.down) {
    if (p.y || p.vy) return p.vy > 0 ? 36 : 37;
    return p.down > 10 ? prone : p.down > 5 ? prone === 39 ? 38 : 39 : 40;
  }
  if (p.stun) return p.spark >= 13 ? 11 : 36;
  if (p.guard) return p.guard === 2 ? 9 : 8;
  if (p.attack) {
    const age = contact - p.attack;
    const windup = technique(p).windup;
    const part = age < 0 ? Math.floor((age + windup) * 3 / windup) : age < 5 ? 3 : age < 9 ? 4 : 5;
    if (p.move === 0) {
      if (p.chain === 2) return 24 + part;
      return (p.chain ? [19, 18, 20, 22, 21, 23] : [4, 19, 20, 5, 21, 23])[part];
    }
    if (p.move === 1) return [4, 9, 24, 6, 6, 25][part];
    if (p.move === 2) return age === 0 ? 7 : [30, 31, 32, 33, 34, 35][part];
    if (id === "claude") return age >= 0 ? 10 : [9, 24, 27][part];
    if (id === "qingheng") return [24, 30, 31, 10, 33, 34][part];
    if (id === "chiyan") return [24, 25, 26, 10, 28, 29][part];
    if (id === "leichi" && age >= 0 && age < 9) return [10, 21, 22][Math.floor(age / 3)];
    return [4, 18, 19, 10, 10, 23][part];
  }
  if (ending) return 41;
  if (p.dash) return p.dash > 4 ? 1 : 2;
  if (p.y) return id === "deepseek" ? p.vy > -1 ? 31 : 33 : p.vy < -4 ? 29 : 3;
  if (p.moving) return 12 + Math.floor(t / 67) % 6;
  return 0;
}
async function loadFighters() {
  const sources = /* @__PURE__ */ Object.assign({ "./hero-binglan.png": __vite_glob_0_0, "./hero-chiyan.png": __vite_glob_0_1, "./hero-claude.png": __vite_glob_0_2, "./hero-deepseek.png": __vite_glob_0_3, "./hero-feiying.png": __vite_glob_0_4, "./hero-leichi.png": __vite_glob_0_5, "./hero-qingheng.png": __vite_glob_0_6, "./hero-yeyan.png": __vite_glob_0_7, "./motion-binglan.png": __vite_glob_0_8, "./motion-chiyan.png": __vite_glob_0_9, "./motion-claude.png": __vite_glob_0_10, "./motion-deepseek.png": __vite_glob_0_11, "./motion-feiying.png": __vite_glob_0_12, "./motion-leichi.png": __vite_glob_0_13, "./motion-qingheng.png": __vite_glob_0_14, "./motion-yeyan.png": __vite_glob_0_15 });
  const images = await Promise.all(Object.entries(sources).map(async ([path, url]) => {
    const image = new Image();
    image.src = url;
    await image.decode();
    return [path, image];
  }));
  const atlas = Object.fromEntries(images);
  return (ctx, p, t, ending = 0) => {
    const frame = pose(p, t, ending);
    const extra = frame >= 12;
    const id = roster[p.hero].id;
    const image = atlas["./" + (extra ? "motion" : "hero") + "-" + id + ".png"];
    const [x, y, w, h, height, pivot] = extra ? motions[id][frame - 12] : frames[id][frame];
    const width = w * height / h;
    const advance = p.attack ? Math.max(0, Math.min(1, (contact + 3 - p.attack) / 3, (p.attack - 4) / 5)) : 0;
    const offset = [6, 5, 5, 7][p.move] * advance;
    ctx.save();
    if (p.spark > 14 && p.impact < 3) ctx.filter = "brightness(1.8)";
    ctx.drawImage(image, x, y, w, h, offset - width * pivot, -height, width, height);
    ctx.restore();
  };
}
const tau = Math.PI * 2;
const white = "#fffbe7";
function effects(c, p) {
  const id = roster[p.hero].id;
  const [main, , bright] = colors[p.hero];
  const move2 = technique(p);
  const age = contact - p.attack;
  const phase = Math.max(0, Math.min(1, (age + 5) / 6));
  const h = p.level === 2 ? -8 : -34;
  const reach = move2.reach * phase;
  function line(x, y, x2, y2, width, color) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.stroke();
  }
  function arc(x, y, radius, start, end, width, color) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.arc(x, y, radius, start, end);
    c.stroke();
  }
  function shard(x, y, angle, length, width, color) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.beginPath();
    c.moveTo(0, -width);
    c.lineTo(length, 0);
    c.lineTo(0, width);
    c.lineTo(-length / 4, 0);
    c.fillStyle = color;
    c.fill();
    c.restore();
  }
  function glow(x, y, r, color) {
    const gradient = c.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color + "00");
    c.fillStyle = gradient;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.save();
  c.globalCompositeOperation = "lighter";
  if (p.wall) {
    const x = (p.wallX - p.x) * p.dir;
    c.save();
    c.globalAlpha = Math.min(1, p.wall / 12);
    for (let i = -2; i <= 2; i++) {
      shard(x + i * 3, 0, -1.57 + i * 0.09, 50 - Math.abs(i) * 9, 6, "#3689df");
      shard(x + i * 3, 0, -1.57 + i * 0.09, 45 - Math.abs(i) * 8, 1, "#bfffff");
    }
    c.restore();
  }
  if (p.ice) {
    glow(0, -28, 36, "#349ae1");
    for (let i = 0; i < 6; i++) shard(i * 7 - 17, -6, -1.65, 23 + i * 17 % 33, 3, "#7dfaff");
  }
  if (p.burn) {
    for (let i = 0; i < 13; i++) {
      const y = (i * 17 + p.burn) % 53 - 60;
      glow(Math.sin(i * 32 + y * 0.1) * 13, y, 4, i % 2 ? "#ff3617" : "#ff8911");
    }
  }
  if (p.counter) {
    const r = 24 + (19 - p.counter) * 3;
    c.save();
    c.globalAlpha = p.counter / 19;
    arc(4, -36, r, 0, tau, 2, "#ffd768");
    arc(4, -36, r + 5, 0, tau, 0.5, white);
    for (let i = 0; i < 28; i++) {
      const a = i * tau / 28;
      shard(4 + Math.cos(a) * r, -36 + Math.sin(a) * r, a, 10 + i % 4 * 4, 1, "#ffbd35");
    }
    c.restore();
  }
  if (p.dash) {
    for (let i = 0; i < 9; i++) {
      const x = (p.vx * p.dir < 0 ? 1 : -1) * (22 + (i * 13 + p.dash * 6) % 40);
      shard(x, -4 - i * 5, 0, 23, 1, bright);
    }
  }
  if (p.guard) {
    const y = p.guard === 2 ? -13 : -39;
    arc(1, y, 23, -1, 1, 4, "#236dc6");
    arc(1, y, 24, -1, 1, 1, "#abffff");
    if (p.guardAge <= 5) glow(22, y, 21, "#53bfff");
  }
  if (p.attack && p.move !== 3 && age >= -3 && age < 6) {
    c.globalAlpha = Math.min(1, (6 - age) / 6);
    if (p.move === 0) shard(29, -37, 0, 22, 4, bright);
    else {
      const y = p.move === 1 ? -29 : -24;
      const angle = p.move === 1 ? 0 : 0.6;
      arc(8, y, 44, angle - 0.5, angle + 0.65, 6, main);
      arc(8, y, 46, angle - 0.5, angle + 0.58, 2, white);
    }
    if (id === "deepseek") {
      for (let i = 0; i < 9; i++) {
        const bx = 14 + (i * 17 + age * 3 + 40) % 36;
        const by = -26 - i * 11 % 34 + Math.sin(i * 2.3 + age) * 3;
        c.beginPath();
        c.arc(bx, by, 1.2 + i % 3 * 0.7, 0, tau);
        c.fillStyle = i % 2 ? "#8fe6ff" : white;
        c.fill();
      }
    }
  }
  if (p.attack && p.move === 3 && id === "claude") {
    const x = (p.aim - p.x) * p.dir;
    const radius = starRadius(p);
    const charge = Math.min(1, 1 + age / move2.windup);
    const finalHit = p.super ? 9 : 6;
    c.save();
    c.translate(x, p.y);
    c.globalAlpha = Math.min(1, p.attack / 5);
    for (const ground of [true, false]) {
      c.save();
      c.translate(0, ground ? -2 : -129);
      c.scale(1, ground ? 0.26 : 0.46);
      c.rotate(age * (ground ? 0.09 : -0.09));
      const r = ground ? radius : radius * (1.9 - charge * 0.65);
      arc(0, 0, r, 0, tau, 1.6, age < -6 ? main : bright);
      arc(0, 0, r * 0.78, 0, tau, 1, main);
      for (let i = 0; i < 12; i++) {
        c.rotate(tau / 12);
        line(r, 0, -r * 0.5, r * 0.866, 0.55, bright);
        shard(r, 0, 0, i % 3 ? 4 : 9, 1.5, white);
      }
      c.restore();
    }
    if (age < 0) {
      for (let i = 0; i < 18; i++) {
        const a = i * 2.4 + age * 0.16;
        const y = -((i * 37 + charge * 130) % 130);
        shard(Math.cos(a) * radius, y, -1.57, 3 + charge * 7, 1, bright);
      }
      glow(0, -129, 12 + charge * 31, main);
      if (age >= -6) line(0, -129, 0, 0, 1, bright);
    } else {
      const burst = age >= finalHit;
      const pulse = burst ? 1 : 1 - age % 3 / 3;
      const top = p.super ? -220 : -138;
      const width = radius * (burst ? 1.6 : 0.45 + pulse * 0.42);
      glow(0, -12, radius * (burst ? 3 : 1.6), main);
      line(0, top, 0, 0, width, "#b33b18");
      line(0, top, 0, 0, width * 0.36, bright);
      for (const side of [-1, 1]) {
        const dx = side * radius;
        line(dx, top, dx, 0, 1, bright);
        const offset = burst ? 96 : 36;
        line(side * offset, top, 0, -24, 4 * pulse, main);
        line(side * offset, top, 0, -24, pulse, white);
      }
      for (let i = 0; i < 26; i++) {
        const a = -Math.PI * (i + 0.5) / 26;
        const d = i * 13 % 23 + (burst ? 10 + (age - finalHit) * 7 : age % 3 * 5);
        shard(d * Math.cos(a), d * Math.sin(a), a, burst ? 23 : 9, 1.6, i % 2 ? bright : main);
      }
    }
    c.restore();
  } else if (p.attack && p.move === 3) {
    if (p.super) {
      const radius = age < 0 ? 42 + age : 40 + age * 4;
      c.save();
      c.globalAlpha = Math.min(1, p.attack / 9);
      for (let i = 0; i < 44; i++) {
        const a = i * tau / 44 + age * 0.04;
        const x = (age < 0 ? 0 : reach * 0.57) + Math.cos(a) * radius;
        const y = -37 + Math.sin(a) * radius;
        shard(x, y, a, 12 + i * 29 % 49, i % 3 ? 0.6 : 2, i % 4 ? main : bright);
      }
      arc(0, -37, radius, age * 0.2, age * 0.2 + 5, 1.2, bright);
      if (age >= 0) {
        glow(reach * 0.8, -28, 60, main);
        line(0, h, reach, h, 9, main);
        line(0, h, reach, h, 2, white);
      }
      c.restore();
    }
    const charge = 1 + age / move2.windup;
    if (age < 0) {
      const r = 11 + 22 * (1 - charge);
      glow(14, h, 25, main);
      arc(14, h, r, age * 0.35, age * 0.35 + 4.8, 2, bright);
      for (let i = 0; i < 10; i++) {
        const angle = i * tau / 10 + charge;
        shard(14 + r * Math.cos(angle), h + r * Math.sin(angle), angle, 7, 1, white);
      }
    }
    if (age > -5) {
      c.globalAlpha = Math.min(1, p.attack / 10);
      glow(reach * 0.6, h, 46, main);
      if (id === "chiyan") {
        for (let i = 0; i < 19; i++) {
          const a = 1.1 - phase * 2.5 * i / 18;
          const x = 24 + Math.cos(a) * 40, y = -50 + Math.sin(a) * 40;
          shard(x, y, a - 1.1, 14 + (i * 17 + age * 3 + 60) % 23, 8, "#da3610");
          shard(x, y, a - 1.5, 17, 4, "#ffaa23");
        }
        arc(24, -50, 38, 1.1 - phase * 2.5, 1.1, 4, white);
      } else if (id === "binglan") {
        for (let i = 0; i < 7; i++) {
          const x = i * 14 + 16;
          const size = Math.max(0, Math.min(1, (reach + 22 - x) / 23)) * (18 + i * 19 % 27);
          if (!size) continue;
          shard(x, -5, -1.3, size, 9, "#2468eb");
          shard(x - 2, -6, -1.3, size, 4, bright);
          shard(x + 3, -6, -1.3, size * 0.8, 1, white);
        }
        line(0, -2, reach, -2, 4, bright);
      } else if (id === "leichi") {
        for (let j = 0; j < 3; j++) {
          let y = -37;
          for (let i = 1; i <= 12; i++) {
            const end = -37 + Math.sin(i * 43 + age * 7 + j) * (j * 7 + 5);
            const x = (reach - 16) / 12;
            line(16 + (i - 1) * x, y, 16 + i * x, end, 5, "#ec7420");
            line(16 + (i - 1) * x, y, 16 + i * x, end, 1, white);
            y = end;
          }
        }
      } else if (id === "yeyan") {
        const a = phase * 3 - 3.6 + age * 0.07;
        for (let i = 0; i < 3; i++) {
          const start = a + i * tau / 3;
          arc(52, -40, 37, start, start + 1.65, 12, "#8225cb");
          arc(52, -40, 42, start, start + 1.5, 3, bright);
          arc(52, -40, 43, start + 0.6, start + 1.4, 1, white);
        }
      } else if (id === "qingheng") {
        c.save();
        c.scale(1, 0.26);
        for (let i = 0; i < 4; i++) {
          const angle = i * 2 + age * 0.45;
          arc(30, -33 - i * 13, reach * 0.68, angle, angle + 4.6, 8, main);
          arc(30, -35 - i * 13, reach * 0.68, angle, angle + 3.4, 3, white);
        }
        c.restore();
      } else if (id === "feiying") {
        for (let i = 0; i < 32; i++) {
          const a = i * 2.4 + age * 0.12;
          const x = p.aim * phase * (i + 1) / 33;
          const y = -32 - p.aimY * (i + 1) / 33 + Math.sin(a) * (i + 4) * 0.85;
          shard(x, y, a, 9, 4, main);
          shard(x, y, a, 6, 1.5, white);
        }
        glow(p.aim * phase, -35 - p.aimY, 21, bright);
      } else if (id === "deepseek") {
        for (let i = 0; i < 4; i++) {
          const a = phase * 2.2 + i * 1.57 + age * 0.06;
          arc(12, -34, 26 + i * 7 + phase * 12, a, a + 1.7, 5 - i, i % 2 ? "#2f7bff" : bright);
        }
        for (let i = 0; i < 14; i++) {
          const a = i * tau / 14 + age * 0.09;
          const rr = 16 + phase * 24 + i % 4 * 5;
          const x = 16 + Math.cos(a) * rr;
          const y = -32 + Math.sin(a) * rr * 0.66;
          shard(x, y, a, i % 3 ? 8 : 12, 2, i % 3 ? bright : white);
        }
        glow(18 + p.aim * phase * 0.55, -34 - p.aimY * phase, 26, "#3b82f6");
      }
      for (let i = 0; i < 22; i++) {
        const x = i * 37 % 101 / 100 * reach;
        const y = h - (i * 17 + (age + 5) * 3) % 41 + 9;
        shard(x, y, -1.1, 2 + i % 5, 1, i % 3 ? bright : white);
      }
    }
  }
  c.restore();
  if (p.spark) {
    const color = p.impact === 4 ? "#fff696" : p.impact === 3 ? "#72edff" : "#ff8d38";
    const y = p.impactLevel === 2 ? -9 : -38;
    const radius = 5 + (17 - p.spark) * 2;
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = Math.min(1, p.spark / 12);
    glow(10, y, 28, color);
    arc(10, y, radius, 0, tau, p.impact >= 3 ? 3 : 1, color);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4;
      shard(10 + Math.cos(a) * radius, y + Math.sin(a) * radius, a, 4 + i * 7 % 17, 2, i % 2 ? white : color);
    }
    c.restore();
  }
}
const roof = "" + new URL("roof-COYl72O_.png", import.meta.url).href;
const arenas = "" + new URL("arenas-CndHY6dM.png", import.meta.url).href;
const chibiFront = "" + new URL("chibi-front-D-qSQgUo.png", import.meta.url).href;
const chibiSide = "" + new URL("chibi-side-CR0b9BPj.png", import.meta.url).href;
async function createStage(canvas) {
  const ctx = canvas.getContext("2d");
  const scenes = [roof, arenas].map((src) => {
    const image = new Image();
    image.src = src;
    return image;
  });
  const chibi = [chibiFront, chibiSide].map((src) => {
    const image = new Image();
    image.src = src;
    return image;
  });
  const [paintFighter] = await Promise.all([loadFighters(), ...scenes.map((image) => image.decode()), ...chibi.map((image) => image.decode())]);
  let zoom = 1;
  let center = 240;
  let last = 0;
  ctx.setTransform(canvas.width / 480, 0, 0, canvas.height / 240, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const shade = ctx.createLinearGradient(0, 0, 0, 65);
  shade.addColorStop(0, "#100e2acc");
  shade.addColorStop(1, "#100e2a00");
  function label(x, y, text, color) {
    ctx.textAlign = "center";
    ctx.font = 'italic bold 9px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = "#110e28df";
    ctx.beginPath();
    ctx.roundRect(x - 25, y - 10, 50, 14, 4);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }
  return (fight, t) => {
    const [a, b] = fight.players;
    const dt = Math.min(60, t - last);
    last = t;
    const ko = fight.ending && (!a.hp || !b.hp);
    const target = ko ? 1.38 : 1 + 0.21 * Math.max(0, 1 - Math.abs(a.x - b.x) / 260);
    zoom += (target - zoom) * (1 - Math.exp(-dt / 115));
    center += ((a.x + b.x) / 2 - center) * (1 - Math.exp(-dt / 80));
    const scroll = Math.max(0, Math.min(480 * (zoom - 1), center * zoom - 240));
    const shake = ko ? Math.max(0, fight.ending - 103) * 0.18 : fight.freeze && fight.players.some((p) => p.spark && p.impact < 3) ? fight.freeze * 0.42 : 0;
    ctx.save();
    ctx.translate(shake * Math.sin(t), shake * Math.cos(t));
    ctx.translate(-scroll, (1 - zoom) * 171);
    ctx.scale(zoom, zoom);
    if (fight.stage === 0) ctx.drawImage(scenes[0], -6, -3, 492, 246);
    else ctx.drawImage(scenes[1], 0, (fight.stage - 1) * 512 + 2, 1024, 506, -6, -3, 492, 246);
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 480, 65);
    for (let i = 0; i < [23, 100, 46, 85][fight.stage]; i++) {
      const wet = fight.stage === 1;
      const cold = fight.stage === 3;
      const x = (i * 79 + t / (wet ? 14 : 52)) % 490;
      const y = (i * 33 + t / (wet ? 2.9 : 85)) % 240 + Math.sin(i + t / 550) * 6;
      if (wet) {
        ctx.fillStyle = "#a8eaff72";
        ctx.beginPath();
        ctx.ellipse(x, y, 6, 0.28, 1.36, 0, Math.PI * 2);
        ctx.fill();
        if (i % 6 === 0) ctx.fillRect(x, 198 + i % 34, 5, 0.5);
        continue;
      }
      ctx.beginPath();
      ctx.ellipse(x, y, cold ? 1 : 1.9, 0.7, i + t / 720, 0, Math.PI * 2);
      ctx.fillStyle = cold ? "#ffffffdc" : i % 2 ? "#ffbacec0" : "#ffefd7a0";
      ctx.fill();
    }
    const eclipse = fight.players.find((p) => roster[p.hero].id === "claude" && p.move === 3 && p.super && p.attack);
    if (eclipse) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, eclipse.attack / 6);
      ctx.fillStyle = "#100921db";
      ctx.fillRect(0, 0, 480, 240);
      const x = eclipse.aim;
      const y = 78;
      const halo = ctx.createRadialGradient(x, y, 31, x, y, 155);
      halo.addColorStop(0, "#fff2b4");
      halo.addColorStop(0.05, "#ff802f");
      halo.addColorStop(0.34, "#ab30478c");
      halo.addColorStop(1, "#420d6500");
      ctx.fillStyle = halo;
      ctx.fillRect(x - 155, y - 155, 310, 310);
      ctx.fillStyle = "#100922";
      ctx.beginPath();
      ctx.arc(x, y, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffdb91";
      for (let i = 0; i < 96; i++) {
        const angle = i * 2.4;
        const r = 40 + (i * 71 + t * 0.08) % 350;
        ctx.fillRect(x + r * Math.cos(angle), y + r * Math.sin(angle), i % 3 + 1, 1);
      }
      ctx.restore();
    } else if (fight.players.some((p) => p.move === 3 && p.attack > 6)) {
      ctx.fillStyle = "#110b325e";
      ctx.fillRect(0, 0, 480, 240);
    }
    for (const p of fight.players) {
      ctx.save();
      ctx.translate(p.x, 207);
      ctx.scale(p.dir, 1);
      ctx.beginPath();
      ctx.ellipse(0, 0, 23 - Math.min(11, p.y / 8), 3.4, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#110e29a8";
      ctx.fill();
      ctx.translate(0, -p.y);
      if (p.blink) {
        ctx.save();
        ctx.globalAlpha = p.blink / 16;
        ctx.translate((p.origin - p.x) * p.dir, 0);
        ctx.filter = roster[p.hero].id === "yeyan" ? "brightness(.5) hue-rotate(30deg)" : "brightness(2)";
        paintFighter(ctx, p, t);
        ctx.restore();
      }
      if (p.dash) {
        for (const n of [3, 2, 1]) {
          ctx.save();
          ctx.globalAlpha = 0.41 - n * 0.1;
          ctx.translate(-n * p.vx * p.dir * 1.6, 0);
          paintFighter(ctx, p, t);
          ctx.restore();
        }
      }
      paintFighter(ctx, p, t, fight.ending || (fight.result ? 1 : 0));
      ctx.restore();
    }
    fight.players.forEach((p, i) => {
      if (fight.ending) return;
      if (p.pup) {
        const burst = p.pupHit ? 1 - p.pup / 16 : 0;
        const image2 = chibi[1];
        const height2 = 34 + burst * 12;
        const width2 = height2 * image2.width / image2.height;
        const y2 = 207 - 36 + Math.sin(t / 90 + i) * 3;
        ctx.save();
        ctx.translate(p.pupX, y2);
        if (burst) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = Math.max(0, 1 - burst);
          ctx.strokeStyle = "#8fe6ff";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, 12 + burst * 30, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          ctx.globalAlpha = Math.max(0, 1 - burst);
        } else {
          for (let n = 3; n > 0; n--) {
            ctx.save();
            ctx.globalAlpha = 0.2 - n * 0.04;
            ctx.translate(-n * p.pupDir * 8, 0);
            ctx.scale(-p.pupDir, 1);
            ctx.drawImage(image2, -width2 / 2, -height2 / 2, width2, height2);
            ctx.restore();
          }
        }
        ctx.save();
        ctx.scale(-p.pupDir, 1);
        ctx.drawImage(image2, -width2 / 2, -height2 / 2, width2, height2);
        ctx.restore();
        ctx.restore();
        return;
      }
      if (!p.assist || !p.hp) return;
      const foe = fight.players[1 - i];
      const hoverX = p.x - p.dir * 24 + Math.sin(t / 260 + i) * 3;
      const hoverY = 207 - p.y - 56 + Math.sin(t / 210 + i) * 3;
      let x = hoverX;
      let y = hoverY;
      let image = chibi[0];
      if (p.assistHit > 0) {
        const k = 1 - p.assistHit / 12;
        const w = Math.sin(Math.min(1, k) * Math.PI);
        const tx = foe.x - p.dir * 26;
        const ty = 207 - foe.y - 36;
        x += (tx - x) * w;
        y += (ty - y) * w - Math.sin(k * Math.PI) * 8;
        image = chibi[1];
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.assist / 24);
      ctx.translate(x, y);
      if (image === chibi[1]) ctx.scale(-p.dir, 1);
      const height = p.assistHit > 0 ? 32 : 29;
      const width = height * image.width / image.height;
      ctx.drawImage(image, -width / 2, -height, width, height);
      ctx.restore();
    });
    fight.players.forEach((p, i) => {
      const x = p.x, y = 207 - p.y;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(p.dir, 1);
      effects(ctx, p);
      ctx.restore();
      if (p.hp) {
        const lx = Math.max(32, Math.min(448, x - 18 * p.dir));
        const ly = Math.max(58, y - 86);
        if (p.counter) label(lx, ly, "精准 · 反击", "#ffed7f");
        else if (p.ice) label(lx, ly, "冻结", "#98efff");
        else if (p.spark && p.impact >= 2) {
          label(lx, ly, ["", "", "防御失误", "格挡", "精准格挡"][p.impact], ["", "", "#ff946b", "#71ffff", "#fff980"][p.impact]);
        } else if (p.attack > contact && p.level) {
          label(lx, ly, levels[p.level] + (p.level === 1 ? " ↑" : " ↓"), p.level === 1 ? "#ffbb70" : "#6febff");
        }
        if (p.move === 3 && p.attack) label(((i ? 427 : 53) + scroll) / zoom, 171 + 59 / zoom, p.super ? roster[p.hero].ultimate : roster[p.hero].skill, colors[p.hero][2]);
        if (fight.players[0].hero === fight.players[1].hero) label(Math.min(454, Math.max(26, x)), 219, i + 1 + "P", i ? "#71ffff" : "#ff9969");
      }
    });
    ctx.restore();
  };
}
const _hoisted_1 = { class: "machine" };
const _hoisted_2 = {
  key: 0,
  class: "roster"
};
const _hoisted_3 = ["aria-pressed", "disabled", "onClick"];
const _hoisted_4 = { class: "stage" };
const _hoisted_5 = ["aria-label"];
const _hoisted_6 = {
  key: 0,
  class: "loading"
};
const _hoisted_7 = {
  key: 2,
  class: "hud"
};
const _hoisted_8 = {
  key: 0,
  class: "pup"
};
const _hoisted_9 = { key: 1 };
const _hoisted_10 = { class: "bar" };
const _hoisted_11 = { class: "timer" };
const _hoisted_12 = {
  key: 4,
  class: "versus"
};
const _hoisted_13 = {
  key: 5,
  class: "banner"
};
const _hoisted_14 = {
  key: 6,
  class: "banner ko"
};
const _hoisted_15 = {
  key: 7,
  class: "banner"
};
const _hoisted_16 = {
  key: 0,
  class: "maps row"
};
const _hoisted_17 = ["aria-pressed", "disabled", "onClick"];
const _hoisted_18 = ["disabled"];
const _hoisted_19 = { class: "room" };
const _hoisted_20 = { class: "row" };
const _hoisted_21 = ["value"];
const _hoisted_22 = ["disabled"];
const _hoisted_23 = ["disabled"];
const _hoisted_24 = ["value"];
const _hoisted_25 = ["value"];
const _hoisted_26 = {
  key: 0,
  class: "row"
};
const _hoisted_27 = {
  key: 1,
  class: "row"
};
const _hoisted_28 = { class: "code" };
const _hoisted_29 = { key: 2 };
const _hoisted_30 = { key: 3 };
const _hoisted_31 = { class: "row" };
const _sfc_main = /* @__PURE__ */ defineComponent({
  __name: "index",
  setup(__props) {
    const api = window.api.duel;
    const tabs = useTabStore();
    const active = computed(() => tabs.activeTab?.toolId === "pixel-duel");
    const canvas = ref();
    const artwork = ref("载入角色与场景…");
    const fight = shallowRef(newFight());
    const phase = ref("lobby");
    const host = ref(false);
    const code = ref("");
    const invite = ref("");
    const notice = ref("");
    const networks = ref([]);
    const address = ref("");
    const controls = [["A D", "移动"], ["J", "出拳"], ["K", "跳跃"], ["L", "闪避"], ["U", "技能 · 40 气"], ["O", "必杀 · 满气"], ["I", "站防"], ["S", "蹲防"]];
    const selected = ref(0);
    const hero = computed(() => roster[selected.value]);
    const defense = ["站防或蹲防", "I 站防", "S 蹲防"];
    const stage = ref(0);
    const area = ref();
    const fullscreen = ref(false);
    const training = computed(() => phase.value === "training");
    const side = computed(() => host.value ? 0 : 1);
    const ready = computed(() => fight.value.ready[side.value]);
    const dummy = ref(0);
    const partner = ref(1);
    let practice = newFight();
    let last = 0;
    let accumulator = 0;
    let tapped = 0;
    function resetPractice() {
      phase.value = "training";
      host.value = true;
      practice = newFight(selected.value, partner.value, stage.value);
      practice.countdown = 0;
      practice.players[0].x = 218;
      practice.players[1].x = 262;
      practice.players.forEach((p) => p.energy = 100);
      fight.value = practice;
      last = 0;
      accumulator = 0;
      release();
    }
    function train(t) {
      accumulator += last ? Math.min(100, t - last) : 0;
      last = t;
      while (accumulator >= 1e3 / 60) {
        const pulse = practice.tick % 95 === 0;
        const input = [
          0,
          keys.KeyI,
          keys.KeyS,
          pulse ? keys.KeyS | keys.KeyJ : 0,
          pulse ? keys.KeyU : 0,
          pulse ? keys.KeyK : practice.tick % 95 === 29 ? keys.KeyJ : 0
        ][dummy.value];
        step(practice, [held | tapped, input], true);
        tapped = 0;
        accumulator -= 1e3 / 60;
      }
      fight.value = { ...practice };
    }
    function select(id) {
      selected.value = id;
      if (phase.value === "select") api.choose(id, stage.value, false);
    }
    function screenChange() {
      fullscreen.value = document.fullscreenElement === area.value;
    }
    async function toggleScreen() {
      if (fullscreen.value) await document.exitFullscreen();
      else await area.value?.requestFullscreen();
    }
    const picking = computed(() => phase.value !== "playing" && !training.value);
    const portraits = /* @__PURE__ */ Object.assign({ "./portrait-binglan.png": __vite_glob_0_0$1, "./portrait-chiyan.png": __vite_glob_0_1$1, "./portrait-claude.png": __vite_glob_0_2$1, "./portrait-deepseek.png": __vite_glob_0_3$1, "./portrait-feiying.png": __vite_glob_0_4$1, "./portrait-leichi.png": __vite_glob_0_5$1, "./portrait-qingheng.png": __vite_glob_0_6$1, "./portrait-yeyan.png": __vite_glob_0_7$1 });
    function portrait(index2) {
      const id = roster[index2].id;
      const backgroundImage = "url(" + portraits["./portrait-" + id + ".png"] + ")";
      return id === "claude" ? { backgroundImage, backgroundSize: "512% auto", backgroundPosition: "11.65% top" } : { backgroundImage };
    }
    let demo = newFight();
    let demoStart = -1;
    let demoFrame = 0;
    let demoGuard = false;
    function preview(t) {
      const id = selected.value;
      if (demo.stage !== stage.value || demoStart < 0 || demo.players[0].hero !== id || t - demoStart >= 2400) {
        demoGuard = demoStart >= 0 && demo.players[0].hero === id && !demoGuard;
        demo = newFight(id, (id + 1) % roster.length);
        demo.stage = stage.value;
        demo.countdown = 0;
        demo.players[0].x = 195;
        demo.players[1].x = 195 + hero.value.reach - 10;
        demoStart = t;
        demoFrame = 0;
      }
      const frame = Math.floor((t - demoStart) * 0.046);
      while (demoFrame < frame) {
        const guard = hero.value.level === 2 ? keys.KeyS : keys.KeyI;
        step(demo, [demoFrame === 15 ? keys.KeyU : 0, demoGuard && demoFrame >= 18 ? guard : 0]);
        demoFrame++;
      }
      return demo;
    }
    let held = 0;
    let animation = 0;
    async function refresh() {
      networks.value = await api.addresses();
      if (!networks.value.some((item) => item.address === address.value)) {
        address.value = networks.value[0]?.address ?? "";
      }
    }
    function connect(create) {
      host.value = create;
      phase.value = "connecting";
      notice.value = "";
      if (create) api.host(address.value, selected.value);
      else api.join(code.value.trim().toUpperCase(), selected.value);
    }
    function release() {
      last = 0;
      if (held && !training.value) api.input(0);
      tapped = 0;
      held = 0;
    }
    function leave(message = "") {
      release();
      api.leave();
      phase.value = "lobby";
      notice.value = message;
      fight.value = newFight();
      invite.value = "";
      void refresh();
    }
    const unsubscribe = api.onEvent((event) => {
      if (phase.value === "lobby" || training.value) return;
      if (event.type === "closed") leave(event.reason);
      else if (event.type === "room") {
        phase.value = "waiting";
        invite.value = event.code;
      } else {
        if (event.fight.choosing && phase.value !== "select" && host.value) {
          api.choose(selected.value, stage.value, false);
        }
        phase.value = event.fight.choosing ? "select" : "playing";
        if (!host.value) stage.value = event.fight.stage;
        fight.value = event.fight;
        if (event.fight.result) release();
      }
    });
    function key(event) {
      if (!active.value || picking.value || fight.value.result) return;
      const bit = keys[event.code];
      if (!bit) return;
      if (event.type === "keydown") {
        if (event.ctrlKey || event.altKey || event.metaKey || event.repeat || document.querySelector("[data-search-palette]") || event.target?.closest?.("input,textarea,[contenteditable=true]")) return;
        if (training.value) tapped |= bit;
        held |= bit;
      } else held &= ~bit;
      event.preventDefault();
      if (!training.value) api.input(held);
    }
    watch(active, (visible) => {
      if (!visible) release();
    });
    onMounted(async () => {
      void refresh();
      document.addEventListener("fullscreenchange", screenChange);
      window.addEventListener("keydown", key);
      window.addEventListener("keyup", key);
      window.addEventListener("blur", release);
      let draw;
      try {
        draw = await createStage(canvas.value);
      } catch {
        artwork.value = "美术资源载入失败，请重新打开游戏";
        return;
      }
      if (!canvas.value) return;
      artwork.value = "";
      const paint = draw;
      function render(t) {
        if (active.value && training.value) train(t);
        if (active.value) paint(picking.value ? preview(t) : fight.value, t);
        animation = requestAnimationFrame(render);
      }
      animation = requestAnimationFrame(render);
    });
    onBeforeUnmount(() => {
      document.removeEventListener("fullscreenchange", screenChange);
      unsubscribe();
      api.leave();
      cancelAnimationFrame(animation);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      window.removeEventListener("blur", release);
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("section", {
        ref_key: "area",
        ref: area,
        class: "duel"
      }, [
        createBaseVNode("div", _hoisted_1, [
          createBaseVNode("header", null, [
            _cache[10] || (_cache[10] = createBaseVNode("h1", null, "霓虹对决", -1)),
            _cache[11] || (_cache[11] = createBaseVNode("span", null, "NEON DUEL", -1)),
            createBaseVNode("small", null, toDisplayString(training.value ? "自由训练" : "局域网　 /　 1 VS 1") + "　" + toDisplayString(!training.value && fight.value.ping >= 0 ? fight.value.ping + " ms" : ""), 1),
            createBaseVNode("button", { onClick: toggleScreen }, toDisplayString(fullscreen.value ? "退出全屏" : "全屏"), 1)
          ]),
          createBaseVNode("div", {
            class: normalizeClass({ selection: picking.value })
          }, [
            picking.value ? (openBlock(), createElementBlock("div", _hoisted_2, [
              (openBlock(true), createElementBlock(Fragment, null, renderList(unref(roster), (item, id) => {
                return openBlock(), createElementBlock("button", {
                  key: item.id,
                  class: normalizeClass(["card", { compact: item.name.length > 3 }]),
                  style: normalizeStyle({ "--tint": unref(colors)[id][2] }),
                  "aria-pressed": selected.value === id,
                  disabled: phase.value !== "lobby" && (phase.value !== "select" || ready.value),
                  onClick: ($event) => select(id)
                }, [
                  createBaseVNode("span", {
                    class: "portrait",
                    style: normalizeStyle(portrait(id))
                  }, null, 4),
                  createBaseVNode("strong", null, toDisplayString(item.name), 1)
                ], 14, _hoisted_3);
              }), 128))
            ])) : createCommentVNode("", true),
            createBaseVNode("div", _hoisted_4, [
              createBaseVNode("canvas", {
                ref_key: "canvas",
                ref: canvas,
                width: "1440",
                height: "720",
                "aria-label": unref(stages)[picking.value ? stage.value : fight.value.stage] + "格斗场"
              }, null, 8, _hoisted_5),
              artwork.value ? (openBlock(), createElementBlock("div", _hoisted_6, toDisplayString(artwork.value), 1)) : picking.value ? (openBlock(), createElementBlock("div", {
                key: 1,
                class: "profile",
                style: normalizeStyle({ "--tint": unref(colors)[selected.value][2] })
              }, [
                createBaseVNode("strong", null, toDisplayString(hero.value.name), 1),
                createTextVNode("　" + toDisplayString(hero.value.skill) + " ", 1),
                createBaseVNode("div", null, toDisplayString(unref(levels)[hero.value.level]) + "　/　" + toDisplayString(defense[hero.value.level]) + "　/　伤害 " + toDisplayString(hero.value.damage), 1),
                createBaseVNode("div", null, toDisplayString(hero.value.trait) + "　/　必杀 · " + toDisplayString(hero.value.ultimate), 1)
              ], 4)) : (openBlock(), createElementBlock("div", _hoisted_7, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(fight.value.players, (p, i) => {
                  return openBlock(), createElementBlock("div", {
                    key: i,
                    class: normalizeClass(["fighter", { blue: i }])
                  }, [
                    createBaseVNode("span", {
                      class: "portrait avatar",
                      style: normalizeStyle(portrait(p.hero))
                    }, null, 4),
                    createBaseVNode("strong", null, toDisplayString(i + 1) + "P　" + toDisplayString(unref(roster)[p.hero].name) + "　" + toDisplayString("◆".repeat(fight.value.wins[i])) + toDisplayString("◇".repeat(2 - fight.value.wins[i])), 1),
                    p.assist ? (openBlock(), createElementBlock("small", _hoisted_8, "鲸崽协战 " + toDisplayString(Math.ceil(p.assist / 60)) + "s", 1)) : createCommentVNode("", true),
                    i === side.value ? (openBlock(), createElementBlock("em", _hoisted_9, "你")) : createCommentVNode("", true),
                    createBaseVNode("div", _hoisted_10, [
                      createBaseVNode("i", {
                        style: normalizeStyle({ width: p.hp + "%" })
                      }, null, 4)
                    ]),
                    createBaseVNode("div", {
                      class: normalizeClass(["bar energy", { ready: p.energy >= 40, full: p.energy >= 100 }])
                    }, [
                      createBaseVNode("i", {
                        style: normalizeStyle({ width: p.energy + "%" })
                      }, null, 4)
                    ], 2),
                    p.hits > 1 ? (openBlock(), createElementBlock("div", {
                      key: p.hits,
                      class: "combo"
                    }, [
                      createTextVNode(toDisplayString(p.hits) + " HIT ", 1),
                      createBaseVNode("small", null, toDisplayString(p.total) + " 伤害 · " + toDisplayString(p.hits >= 5 ? "绝妙" : p.hits >= 3 ? "漂亮" : "连击"), 1)
                    ])) : createCommentVNode("", true)
                  ], 2);
                }), 128)),
                createBaseVNode("b", _hoisted_11, toDisplayString(training.value ? "∞" : Math.ceil(fight.value.time / 60)), 1)
              ])),
              !picking.value && fight.value.cut ? (openBlock(), createElementBlock("div", {
                key: 3,
                class: "cut",
                style: normalizeStyle({ "--tint": unref(colors)[fight.value.players[fight.value.caster].hero][2] })
              }, [
                createBaseVNode("span", {
                  class: "portrait",
                  style: normalizeStyle(portrait(fight.value.players[fight.value.caster].hero))
                }, null, 4),
                createBaseVNode("strong", null, toDisplayString(unref(roster)[fight.value.players[fight.value.caster].hero].ultimate), 1)
              ], 4)) : createCommentVNode("", true),
              phase.value === "playing" && fight.value.countdown > 96 ? (openBlock(), createElementBlock("div", _hoisted_12, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(fight.value.players, (p) => {
                  return openBlock(), createElementBlock("span", {
                    key: p.dir,
                    class: "portrait",
                    style: normalizeStyle(portrait(p.hero))
                  }, null, 4);
                }), 128)),
                _cache[12] || (_cache[12] = createBaseVNode("b", null, "VS", -1)),
                createBaseVNode("strong", null, "ROUND " + toDisplayString(fight.value.round) + "　 /　 " + toDisplayString(unref(stages)[fight.value.stage]), 1)
              ])) : fight.value.countdown && !picking.value ? (openBlock(), createElementBlock("div", _hoisted_13, toDisplayString(fight.value.countdown > 24 ? "第 " + fight.value.round + " 回合" : "FIGHT"), 1)) : createCommentVNode("", true),
              fight.value.ending && fight.value.ending < 100 ? (openBlock(), createElementBlock("div", _hoisted_14, toDisplayString(fight.value.players[0].hp === fight.value.players[1].hp ? "DRAW" : fight.value.time ? "K.O." : "TIME UP"), 1)) : createCommentVNode("", true),
              fight.value.result ? (openBlock(), createElementBlock("div", _hoisted_15, toDisplayString(fight.value.result) + "　" + toDisplayString(fight.value.wins.join(" : ")), 1)) : createCommentVNode("", true)
            ])
          ], 2),
          phase.value === "lobby" || phase.value === "select" ? (openBlock(), createElementBlock("div", _hoisted_16, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(unref(stages), (name, i) => {
              return openBlock(), createElementBlock("button", {
                key: name,
                "aria-pressed": stage.value === i,
                disabled: phase.value === "select" && (!host.value || ready.value),
                onClick: ($event) => {
                  stage.value = i;
                  select(selected.value);
                }
              }, toDisplayString(name), 9, _hoisted_17);
            }), 128)),
            phase.value === "lobby" ? (openBlock(), createElementBlock("button", {
              key: 0,
              class: "practice",
              disabled: !!artwork.value,
              onClick: resetPractice
            }, "单人训练", 8, _hoisted_18)) : createCommentVNode("", true)
          ])) : createCommentVNode("", true),
          createBaseVNode("div", _hoisted_19, [
            phase.value === "lobby" ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
              createBaseVNode("div", _hoisted_20, [
                networks.value.length ? withDirectives((openBlock(), createElementBlock("select", {
                  key: 0,
                  "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => address.value = $event),
                  "aria-label": "建房网卡"
                }, [
                  (openBlock(true), createElementBlock(Fragment, null, renderList(networks.value, (item) => {
                    return openBlock(), createElementBlock("option", {
                      key: item.address,
                      value: item.address
                    }, toDisplayString(item.name) + " · " + toDisplayString(item.address), 9, _hoisted_21);
                  }), 128))
                ], 512)), [
                  [vModelSelect, address.value]
                ]) : (openBlock(), createElementBlock("button", {
                  key: 1,
                  onClick: refresh
                }, "刷新网卡")),
                createBaseVNode("button", {
                  class: "primary",
                  disabled: !address.value || !!artwork.value,
                  onClick: _cache[1] || (_cache[1] = ($event) => connect(true))
                }, "创建房间", 8, _hoisted_22)
              ]),
              createBaseVNode("form", {
                class: "row",
                onSubmit: _cache[3] || (_cache[3] = withModifiers(($event) => connect(false), ["prevent"]))
              }, [
                withDirectives(createBaseVNode("input", {
                  "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => code.value = $event),
                  placeholder: "8 位房间码",
                  maxlength: "8",
                  "aria-label": "房间码",
                  spellcheck: "false"
                }, null, 512), [
                  [
                    vModelText,
                    code.value,
                    void 0,
                    { trim: true }
                  ]
                ]),
                createBaseVNode("button", {
                  class: "cyan",
                  disabled: code.value.length !== 8 || !!artwork.value
                }, "加入房间", 8, _hoisted_23)
              ], 32)
            ], 64)) : training.value ? (openBlock(), createElementBlock(Fragment, { key: 1 }, [
              withDirectives(createBaseVNode("select", {
                "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => partner.value = $event),
                "aria-label": "训练对手",
                onChange: resetPractice
              }, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(unref(roster), (item, i) => {
                  return openBlock(), createElementBlock("option", {
                    key: i,
                    value: i
                  }, toDisplayString(item.name), 9, _hoisted_24);
                }), 128))
              ], 544), [
                [vModelSelect, partner.value]
              ]),
              withDirectives(createBaseVNode("select", {
                "onUpdate:modelValue": _cache[5] || (_cache[5] = ($event) => dummy.value = $event),
                "aria-label": "固定指令",
                onChange: resetPractice
              }, [
                (openBlock(), createElementBlock(Fragment, null, renderList(["站立", "站防", "蹲防", "重复下扫", "重复技能", "重复跳踢"], (name, i) => {
                  return createBaseVNode("option", {
                    key: i,
                    value: i
                  }, toDisplayString(name), 9, _hoisted_25);
                }), 64))
              ], 544), [
                [vModelSelect, dummy.value]
              ]),
              _cache[13] || (_cache[13] = createBaseVNode("span", null, "无限气 · 自动回血", -1)),
              createBaseVNode("button", {
                class: "cyan",
                onClick: resetPractice
              }, "重置站位"),
              createBaseVNode("button", {
                onClick: _cache[6] || (_cache[6] = ($event) => leave())
              }, "退出训练")
            ], 64)) : (openBlock(), createElementBlock(Fragment, { key: 2 }, [
              phase.value === "select" ? (openBlock(), createElementBlock("div", _hoisted_26, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(fight.value.players, (p, i) => {
                  return openBlock(), createElementBlock("span", { key: i }, toDisplayString(i === side.value ? "你" : "对方") + " · " + toDisplayString(unref(roster)[p.hero].name) + "　" + toDisplayString(fight.value.ready[i] ? "✓ 已准备" : "选人中"), 1);
                }), 128)),
                createBaseVNode("button", {
                  class: "primary",
                  onClick: _cache[7] || (_cache[7] = ($event) => unref(api).choose(selected.value, stage.value, !ready.value))
                }, toDisplayString(ready.value ? "取消准备" : "准备"), 1)
              ])) : phase.value === "waiting" ? (openBlock(), createElementBlock("div", _hoisted_27, [
                _cache[14] || (_cache[14] = createBaseVNode("span", null, "房间码", -1)),
                createBaseVNode("strong", _hoisted_28, toDisplayString(invite.value), 1),
                _cache[15] || (_cache[15] = createBaseVNode("span", null, "等待好友加入…", -1))
              ])) : phase.value === "connecting" ? (openBlock(), createElementBlock("span", _hoisted_29, toDisplayString(host.value ? "正在建房…" : "正在连接房主…"), 1)) : (openBlock(), createElementBlock("span", _hoisted_30, toDisplayString(host.value ? "1P" : "2P") + "　" + toDisplayString(hero.value.name) + "　 /　 " + toDisplayString(fight.value.result ? "对局结束" : hero.value.skill + " · " + unref(levels)[hero.value.level]), 1)),
              createBaseVNode("div", _hoisted_31, [
                phase.value === "playing" && fight.value.result ? (openBlock(), createElementBlock("button", {
                  key: 0,
                  class: "primary",
                  onClick: _cache[8] || (_cache[8] = ($event) => unref(api).choose(selected.value, stage.value, false))
                }, "重新选人")) : createCommentVNode("", true),
                createBaseVNode("button", {
                  onClick: _cache[9] || (_cache[9] = ($event) => leave())
                }, "退出房间")
              ])
            ], 64))
          ]),
          phase.value === "lobby" ? (openBlock(), createElementBlock("p", {
            key: 1,
            class: normalizeClass({ error: notice.value || !address.value })
          }, toDisplayString(notice.value || (address.value ? "房主选场景和网卡建房，好友输码加入。双方准备后开战，先赢两回合获胜。" : "未找到局域网 IPv4 地址，联网后请刷新。")), 3)) : createCommentVNode("", true),
          createBaseVNode("footer", null, [
            (openBlock(), createElementBlock(Fragment, null, renderList(controls, ([letter, label]) => {
              return createBaseVNode("span", { key: letter }, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(letter.split(" "), (k) => {
                  return openBlock(), createElementBlock("kbd", { key: k }, toDisplayString(k), 1);
                }), 128)),
                createTextVNode(toDisplayString(label), 1)
              ]);
            }), 64))
          ]),
          _cache[16] || (_cache[16] = createBaseVNode("p", { class: "guide" }, [
            createTextVNode("连按 J 三连击，命中接 U 或 K 追击　·　跳起按 J 出中段，按 I 站防　·　S + J 扫下段，按 S 蹲防　·　普通攻击两种都能挡。"),
            createBaseVNode("br"),
            createTextVNode("L 前 4 帧闪避　·　命中前 5 帧起防触发精准格挡，回 18 气，趁金光反击 +4 伤害。空中无法格挡。")
          ], -1))
        ])
      ], 512);
    };
  }
});
const index = /* @__PURE__ */ _export_sfc(_sfc_main, [["__scopeId", "data-v-1d93f240"]]);
export {
  index as default
};
