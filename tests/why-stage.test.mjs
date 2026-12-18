// why.html 的无框舞台（issue #28）：没有播放器外框、封面、进度条与声音；自动循环；跟着网站主题换色；
// 9:16 出片（tools/export-films.mjs）要的选项仍交给 mountFilm；diff / freight / guide 三页不受影响。
// 读的是已提交的构建产物与源文件；真实播放、换色、四角透明由浏览器验收（docs/ai-context/build-test-deploy.md）。
// 运行：node --test tests/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";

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
  const order = scripts(html).filter((s) => /film|platform-chat/.test(s));
  assert.deepEqual(order, ["assets/js/film-engine.js", "assets/js/film-stage.js", "assets/js/platform-chat.js", "assets/js/film-page-turn.js", "assets/js/why-film.js"]);
});

test("舞台播放器：不建声音、自动循环、减少动效、主题一换就重画、小按钮有 aria-label", () => {
  const js = strip(read("assets/js/film-stage.js"));
  assert.doesNotMatch(js, /AudioContext|createSynth|\.score\b|new Audio\b/);
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(js, /new MutationObserver\(draw\)\.observe\(document\.documentElement, \{ attributes: true, attributeFilter: \["data-theme"\] \}\)/);
  assert.match(js, /u %= BASE/);
  assert.match(js, /IntersectionObserver/);
  for (const label of ["暂停动画", "继续播放", "从头播放"]) assert.ok(js.includes(`"${label}"`), label);
  // 其余片子原样交给 film-engine，paint 也照传（出片工具走 mountFilm.paint）
  assert.match(js, /o\.clock === "stage" \? mountStage\(root, o\) : engine\(root, o\)/);
  assert.match(js, /mountFilm\.paint = engine\.paint/);
});

test("舞台样式：画布透明、没有边框，宽屏 3:2 不再锁在 460px 竖条里", () => {
  const css = read("assets/css/why-stage.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const canvasRule = css.match(/\.why-stage-canvas\s*\{([^}]*)\}/)[1];
  assert.match(canvasRule, /background:\s*transparent/);
  assert.doesNotMatch(css, /border:\s*1px|#000\b|460px/);
  assert.match(css, /\.why-stage\[data-layout="landscape"\][^{]*\{[^}]*3 \/ 2/);
});

test("why-film：白天 / 黑夜两套配色，舞台按 data-theme 取色；出片仍是 1080×1920 黑夜配色带声音", () => {
  const js = read("assets/js/why-film.js");
  const light = js.match(/light: \{([^}]*)\}/)[1];
  for (const c of ['fg: "#2a1a12"', 'surface: "#fffdf8"', 'accent: "#ff6b2c"', 'red: "#d93829"']) assert.ok(light.includes(c), c);
  const dark = js.match(/dark: \{([^}]*)\}/)[1];
  for (const c of ['fg: "#f5f5f5"', 'accent: "#ff6b2c"']) assert.ok(dark.includes(c), c);
  assert.match(js, /dataset\.theme === "dark" \? "dark" : "light"/);
  assert.match(js, /clock: "stage"/);
  // 出片选项
  assert.match(js, /const W = 1080;/);
  assert.match(js, /const H = 1920;/);
  assert.match(js, /width: W,\s*height: H,/);
  assert.match(js, /use\("dark", false, true\);\s*video\(ctx, u\);/);
  assert.match(js, /score: buildScore\(\),\s*createSynth: \(\) => new Synth\(\),/);
});

test("diff / freight / guide 不受影响：不加载舞台脚本与样式", () => {
  for (const file of ["diff.html", "freight.html", "guide.html"]) {
    const html = read(file);
    assert.doesNotMatch(html, /film-stage\.js|why-stage\.css/, file);
  }
  for (const file of ["diff.html", "freight.html"]) assert.match(read(file), /promo promo--tall/, file);
});
