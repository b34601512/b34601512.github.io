// why.html 的无框舞台（issue #28 / #29）：没有播放器外框、封面、进度条与声音；一打开就自动循环（系统要求减少动效时停在定格画面）；跟着网站主题换色；
// 桌面是原生 16:9 宽屏构图、手机是 9:16；舞台下面只有一颗「下一步」按钮（issue #33）；
// 不再有 MP4 出片与声音；15 秒以内讲到解法，每句字幕都停够读完；freight / guide 不受影响，diff 见 diff-stage.test.mjs。
// 读的是已提交的构建产物与源文件；真实播放、换色、四角透明由浏览器验收（docs/ai-context/build-test-deploy.md）。
// 运行：node --test tests/
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import vm from "node:vm";

const repo = resolve(import.meta.dirname, "..");
const read = (file) => readFileSync(resolve(repo, file), "utf8");
const strip = (js) => js.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
const scripts = (html) => [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]);

test("why.html 用无框舞台，不再挂竖屏播放器", () => {
  const html = read("why.html");
  assert.match(html, /<div class="why-stage" data-why-film><\/div>/);
  assert.doesNotMatch(html, /promo--tall|promo-film\.css|class="promo\b/);
  assert.match(html, /assets\/css\/why-stage\.css/);
  assert.doesNotMatch(html, /og:type" content="video/);
  assert.doesNotMatch(html, /32 秒短片|有声/);
  // issue #33：页面底部一颗明确的下一步（去首页演示自己试），下载 / 价格在导航里，不再摆一排
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  assert.doesNotMatch(main, /先看演示|下载 Windows 版|pricing\.html/);
  assert.deepEqual([...main.matchAll(/class="btn[^"]*" href="([^"]+)"/g)].map((m) => m[1]), ["index.html#demo"]);
  assert.ok(main.indexOf('class="btn') > main.indexOf("data-why-film"), "按钮在舞台下面");
  assert.match(read("index.html"), /id="demo"/);
  const order = scripts(html).filter((s) => /film|platform-chat/.test(s));
  assert.deepEqual(order, ["assets/js/film-engine.js", "assets/js/film-stage.js", "assets/js/platform-chat.js", "assets/js/why-film.js"]);
});

test("舞台播放器：不建声音、自动循环、主题一换就重画、小按钮有 aria-label", () => {
  const js = strip(read("assets/js/film-stage.js"));
  assert.doesNotMatch(js, /AudioContext|createSynth|\.score\b|new Audio\b/);
  assert.match(js, /let onScreen = true;/);
  assert.match(js, /new MutationObserver\(draw\)\.observe\(document\.documentElement, \{ attributes: true, attributeFilter: \["data-theme"\] \}\)/);
  assert.match(js, /u %= BASE/);
  assert.match(js, /IntersectionObserver/);
  for (const label of ["暂停动画", "继续播放", "从头播放", "播放动画"]) assert.ok(js.includes(`"${label}"`), label);
  // 其余片子原样交给 film-engine，paint 也照传（出片工具走 mountFilm.paint）
  assert.match(js, /o\.clock === "stage" \? mountStage\(root, o\) : engine\(root, o\)/);
  assert.match(js, /mountFilm\.paint = engine\.paint/);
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
    mountFilm: () => {
      throw new Error("stage 时钟不该交给 film-engine");
    },
  };
  win.mountFilm.paint = () => {};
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
    clock: "stage",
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
  const css = read("assets/css/why-stage.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const canvasRule = css.match(/\.why-stage-canvas\s*\{([^}]*)\}/)[1];
  assert.match(canvasRule, /background:\s*transparent/);
  assert.doesNotMatch(css, /border:\s*1px|#000\b|460px|3 \/ 2|landscape/);
  assert.match(css, /\.why-stage\[data-layout="wide"\][^{]*\{[^}]*16 \/ 9/);
  assert.match(css, /\.why-stage\[data-layout="portrait"\]/);
  assert.match(css, /@media \(max-width: 767px\)/);
  assert.doesNotMatch(css, /\.actions/);
});

test("why-film 宽屏：原生 1600×900 另编排，不再把 9:16 画面贴在右边、字幕放左栏", () => {
  const js = strip(read("assets/js/why-film.js"));
  assert.match(js, /const WD = \{ w: 1600, h: 900 \};/);
  assert.match(js, /const WIDE_MQ = "\(min-width: 768px\)";/);
  assert.match(js, /\{ key: "wide", \.\.\.WD \} : \{ key: "portrait", w: W, h: H \}/);
  assert.match(js, /renderWide\(g, su, opts\)/);
  // 旧的 3:2「右边一块竖屏 + 左栏字幕」整套拿掉
  assert.doesNotMatch(js, /\bLAND\b|\bCROP\b|PANE_W|paneX|sideCaptions|"landscape"/);
  // 四幕都有宽屏版：20 家店铺满整幅 → 话术精灵 + 右边 20 家店 → 连线 → 左右对比 / 口号 / 片尾
  for (const fn of ["wideShops", "wideSolve", "wideCompare", "wideSlogan", "wideEnd", "wideCaptions"]) assert.match(js, new RegExp(`function ${fn}\\(`), fn);
  for (const copy of ["改 1 句，改 ", " 次，全店都能用", "节约时间，", "快速高效率"]) assert.ok(js.includes(copy), copy);
});

test("why-film：白天 / 黑夜两套配色，舞台按 data-theme 取色；没有声音、出片和翻页", () => {
  const js = read("assets/js/why-film.js");
  const light = js.match(/light: \{([^}]*)\}/)[1];
  for (const c of ['fg: "#2a1a12"', 'surface: "#fffdf8"', 'accent: "#ff6b2c"', 'red: "#d93829"']) assert.ok(light.includes(c), c);
  const dark = js.match(/dark: \{([^}]*)\}/)[1];
  for (const c of ['fg: "#f1e3cb"', 'surface: "#30241a"', 'accent: "#ff6b2c"']) assert.ok(dark.includes(c), c);
  assert.doesNotMatch(dark, /#000|rgba\(0,0,0/, "夜里没有纯黑");
  assert.match(js, /dataset\.theme === "dark" \? "dark" : "light"/);
  assert.match(js, /clock: "stage"/);
  // issue #29：MP4 出片工具删了，why-film 不再带 Web Audio 合成、配乐、翻页和出片选项
  const code = strip(js);
  assert.doesNotMatch(code, /AudioContext|Synth|buildScore|score:|createSynth|FilmPageTurn|TURNS|duration:|\bSTAGE\b|pulse\(/);
  assert.ok(!existsSync(resolve(repo, "tools/export-films.mjs")), "tools/export-films.mjs 应已删除");
  assert.ok(!existsSync(resolve(repo, "tools/film-export")), "tools/film-export/ 应已删除");
});

// 节奏（issue #29）：舞台秒 → 剧本秒由 PACE 决定；每句字幕完整（不透明）停留的舞台秒数按字数定，最少 2.2、最多要求 3.8 秒
test("why-film 节奏：不再挤进 32 秒，每句字幕都停够读完，时间单调往前走", () => {
  const sandbox = {};
  sandbox.globalThis = sandbox;
  vm.runInNewContext(read("assets/js/why-film.js"), sandbox);
  const f = sandbox.__whyFilm;
  assert.ok(f.BASE >= 38 && f.BASE <= 55, `一圈 ${f.BASE} 秒`);
  assert.ok(Math.abs(f.scriptAt(0) - f.START) < 1e-9 && Math.abs(f.scriptAt(f.BASE) - f.SCRIPT) < 1e-9, "首尾对齐剧本");
  let prev = f.scriptAt(0);
  for (let s = 0.02; s <= f.BASE; s += 0.02) {
    const u = f.scriptAt(s);
    assert.ok(u >= prev - 1e-9, `${s.toFixed(2)} 秒时间倒退`);
    assert.ok(u - prev <= 0.02 * 1.6, `${s.toFixed(2)} 秒比原速快太多`);
    prev = u;
  }
  const LOOP_FADE_IN = 0.45; // 舞台圈头淡入
  for (const [layout, list] of Object.entries(f.captions)) {
    assert.ok(list.length >= 6, layout);
    for (const c of list) {
      const chars = (c.l1 + c.l2).replace(/[[\] ]/g, "").length;
      const need = Math.min(3.8, Math.max(2.2, 1.2 + 0.1 * chars));
      const full = c.s1 - f.CAP_FADE - Math.max(c.s0 + f.CAP_FADE, LOOP_FADE_IN);
      assert.ok(full >= need, `${layout}「${c.l1}」只完整停 ${full.toFixed(2)} 秒，要 ${need.toFixed(2)} 秒`);
    }
    for (let i = 1; i < list.length; i++) assert.ok(list[i].s0 >= list[i - 1].s1 - 1e-6, `${layout}「${list[i].l1}」和上一句叠在一起`);
  }
  // issue #33：问题只讲到第 15 秒以内，话术精灵那时已经出场；之后没有第二次「问题」
  assert.ok(f.stageAt(f.T.brand) <= 14, `第 ${f.stageAt(f.T.brand).toFixed(1)} 秒才报出话术精灵`);
  assert.ok(f.stageAt(f.T.solve) <= 15, `第 ${f.stageAt(f.T.solve).toFixed(1)} 秒才开始解`);
  // 关键几幕放慢：48 → 24、话术精灵只改一次、左右对比、口号、片尾账号都至少几秒
  const span = (a, b) => f.stageAt(b) - f.stageAt(a);
  assert.ok(span(10.45, 11.7) >= 2, "第一家 48 → 24");
  assert.ok(span(11.7, 15.4) >= 2.5, "后面 19 家一家家改");
  assert.ok(span(22.55, 23.75) >= 2.5, "话术精灵里只改一次");
  assert.ok(span(24.35, 27.4) >= 4, "橙色连线连到 20 家店");
  assert.ok(span(f.T.compare, f.T.value) >= 5.5, "左右对比");
  assert.ok(span(f.T.value, f.T.end) >= 3.2, "节约时间，快速高效率");
  assert.ok(span(f.T.end + 2.1, f.SCRIPT) >= 3, "片尾账号");
});

test("freight / guide 不受影响：不加载舞台脚本与样式", () => {
  for (const file of ["freight.html", "guide.html"]) {
    const html = read(file);
    assert.doesNotMatch(html, /film-stage\.js|why-stage\.css/, file);
  }
  assert.match(read("freight.html"), /promo promo--tall/);
});
