// 无框舞台播放器 film-stage.js 与它的样式（issue #28 / #29 / #33；现在只有 freight.html 在用）：没有播放器外框、封面、进度条与声音；
// 一打开就自动循环，系统要求减少动效时停在定格画面；跟着网站主题换色；桌面 16:9、手机 9:16。
// 读的是源文件；真实播放、换色、四角透明由浏览器验收（docs/ai-context/build-test-deploy.md）。
// 运行：node --test tests/*.test.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import vm from "node:vm";

const repo = resolve(import.meta.dirname, "..");
const read = (file) => readFileSync(resolve(repo, file), "utf8");
const strip = (js) => js.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");

test("舞台播放器：不建声音、自动循环、主题一换就重画、小按钮有 aria-label", () => {
  const js = strip(read("assets/js/film-stage.js"));
  assert.doesNotMatch(js, /AudioContext|createSynth|\.score\b|new Audio\b/);
  assert.match(js, /let onScreen = true;/);
  assert.match(js, /new MutationObserver\(draw\)\.observe\(document\.documentElement, \{ attributes: true, attributeFilter: \["data-theme"\] \}\)/);
  assert.match(js, /u %= BASE/);
  assert.match(js, /IntersectionObserver/);
  for (const label of ["暂停动画", "继续播放", "从头播放", "播放动画"]) assert.ok(js.includes(`"${label}"`), label);
  // 老的视频播放器（引擎、翻页、样式）删干净了
  for (const gone of ["assets/js/film-engine.js", "assets/js/film-page-turn.js", "assets/css/promo-film.css"]) assert.ok(!existsSync(resolve(repo, gone)), `${gone} 应已删除`);
  assert.match(js, /window\.mountFilm = function mountFilm\(root, o\)/);
});

// 用一个最小的假 DOM 把 film-stage.js 真跑起来；IntersectionObserver 一次都不回调
function mountStage(reduce) {
  const frames = [];
  const el = (tag) => {
    const node = {
      tag,
      style: {},
      dataset: {},
      children: [],
      attrs: {},
      listeners: {},
      clientWidth: 1000,
      width: 0,
      height: 0,
      setAttribute(k, v) {
        this.attrs[k] = v;
      },
      append(...c) {
        this.children.push(...c);
      },
      replaceChildren(...c) {
        this.children = c;
      },
      addEventListener(type, fn) {
        this.listeners[type] = fn;
      },
      getBoundingClientRect: () => ({ width: 1000, height: 562 }),
      getContext: () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) }),
    };
    return node;
  };
  const root = el("div");
  root.parentElement = el("section");
  let now = 0;
  const win = {
    devicePixelRatio: 1,
    innerWidth: 1440,
    matchMedia: (query) => ({ matches: reduce && query.includes("prefers-reduced-motion"), addEventListener() {} }),
    IntersectionObserver: class {
      observe() {} // 故意从不回调
    },
  };
  const sandbox = {
    window: win,
    matchMedia: win.matchMedia,
    IntersectionObserver: win.IntersectionObserver,
    document: { hidden: false, documentElement: el("html"), createElement: el, addEventListener() {} },
    MutationObserver: class {
      observe() {}
    },
    ResizeObserver: class {
      observe() {}
    },
    requestAnimationFrame: (fn) => frames.push(fn),
    cancelAnimationFrame() {},
    performance: { now: () => now },
  };
  vm.runInNewContext(read("assets/js/film-stage.js"), sandbox);
  let drawn = 0;
  const film = win.mountFilm(root, {
    base: 32,
    stage: {
      frame: () => ({ key: "wide", w: 1600, h: 900 }),
      draw: () => drawn++,
      fade: { in: 0.45, out: 0.7 },
      still: 20,
      label: "test",
      classes: { canvas: "c", controls: "b", button: "btn" },
    },
  });
  const run = (count) => {
    for (let i = 0; i < count; i++) {
      now += 16;
      frames.shift()(now);
    }
  };
  return { film, root, frames, run, drawn: () => drawn };
}

test("舞台一打开就自动播：不用点播放，也不等 IntersectionObserver", () => {
  const { film, root, frames, run, drawn } = mountStage(false);
  const s0 = film.state();
  assert.equal(s0.paused, false);
  assert.equal(s0.running, true, "挂载完就在播");
  assert.equal(s0.u, 0, "从第 0 秒开始");
  assert.equal(root.dataset.playing, "true");
  assert.ok(frames.length > 0, "已经排了下一帧");
  run(30);
  assert.ok(film.state().u > 0.4, `走了 30 帧，时间应往前走（u=${film.state().u}）`);
  assert.ok(drawn() >= 30);
});

test("系统要求减少动效：停在讲完的那一帧、不排下一帧；点播放键才从头播（issue #33）", () => {
  const { film, root, frames, run, drawn } = mountStage(true);
  const toggle = root.children[1].children[0];
  assert.deepEqual([film.state().u, film.state().running, frames.length], [20, false, 0]);
  assert.ok(drawn() >= 1, "定格画面画出来了");
  assert.equal(root.dataset.still, "true");
  assert.equal(toggle.attrs["aria-label"], "播放动画");
  toggle.listeners.click();
  assert.equal(root.dataset.still, undefined);
  assert.equal(film.state().u, 0, "从头播");
  run(30);
  assert.ok(film.state().u > 0.4);
  assert.equal(toggle.attrs["aria-label"], "暂停动画");
});

test("舞台样式：画布透明、没有边框；桌面是原生 16:9 宽屏，手机 9:16", () => {
  const css = read("assets/css/film-stage.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const canvasRule = css.match(/\.why-stage-canvas\s*\{([^}]*)\}/)[1];
  assert.match(canvasRule, /background:\s*transparent/);
  assert.doesNotMatch(css, /border:\s*1px|#000\b|460px|3 \/ 2|landscape/);
  assert.match(css, /\.why-stage\[data-layout="wide"\][^{]*\{[^}]*16 \/ 9/);
  assert.match(css, /\.why-stage\[data-layout="portrait"\]/);
  assert.match(css, /@media \(max-width: 767px\)/);
});
