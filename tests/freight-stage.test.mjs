// freight.html 是整页的原生动画（issue #33）：无框舞台、五颗章节按钮、两套配色、没有声音和黑底播放器；experience.html 的静帧跟主题换。
// 运行：node --test tests/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import vm from "node:vm";

const repo = resolve(import.meta.dirname, "..");
const read = (file) => readFileSync(resolve(repo, file), "utf8");
const code = read("assets/js/freight-film.js").replace(/\/\/.*$/gm, "");
const sandbox = {};
sandbox.globalThis = sandbox;
for (const f of ["platform-chat.js", "client-panel.js", "freight-film.js"]) vm.runInNewContext(read(`assets/js/${f}`), sandbox);

test("freight.html 用无框舞台，没有视频播放器", () => {
  const html = read("freight.html");
  assert.match(html, /<div class="why-stage" data-freight-film><\/div>/);
  assert.match(html, /assets\/css\/film-stage\.css/);
  assert.doesNotMatch(html, /class="promo\b|promo-film|film-engine|film-page-turn|og:type" content="video|有声|短片/);
  const order = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]).filter((s) => /film|platform-chat|client-panel/.test(s));
  assert.deepEqual(order, ["film-stage", "platform-chat", "client-panel", "freight-film"].map((n) => `assets/js/${n}.js`));
  assert.match(html, /<a class="crumb" href="experience\.html">/);
});

test("章节按钮和片子一一对应：从 0 开始、按时间排好，跳过去时换场已经换完", () => {
  const film = sandbox.__freightFilm("wide");
  const buttons = [...read("freight.html").matchAll(/data-chapter="(\d)"/g)].map((m) => Number(m[1]));
  assert.deepEqual(buttons, [0, 1, 2, 3, 4]);
  assert.equal(film.chapters.length, buttons.length);
  assert.equal(film.chapters[0], 0);
  film.chapters.forEach((at, i) => {
    if (i) assert.ok(at > film.chapters[i - 1]);
    assert.ok(at < film.TL.base);
    assert.equal(film.pages(at + 1e-6).length, 1, `第 ${i + 1} 章落在换场中间`);
  });
});

test("两套配色名字成对，话术精灵用共用的那一份；没有声音、黑底、暗角和整屏闪白", () => {
  const { light, dark } = sandbox.__freightPalettes;
  assert.deepEqual(Object.keys(light).sort(), Object.keys(dark).sort());
  assert.equal(light.fg, "#2a1a12");
  assert.equal(dark.fg, "#f1e3cb");
  assert.match(code, /PANEL\(\)\.paint\(/);
  assert.match(code, /PAINT_COLORS\[theme\]/);
  assert.match(code, /lamplight\(/);
  assert.match(code, /still: /);
  assert.doesNotMatch(code, /AudioContext|Synth|\bscore\b|FilmPageTurn|vignette|nightTint|background\(ctx/);
});

test("experience.html：16:9 大图白天、夜里各一张，跟主题换", () => {
  const html = read("experience.html");
  for (const theme of ["light", "dark"]) assert.match(html, new RegExp(`episode-still--${theme}" src="assets/img/experience-01[^"]*\\.webp" width="1920" height="1080"`));
  const css = read("assets/css/site.css");
  assert.match(css, /\[data-theme="light"\] \.episode-still--dark,\s*\[data-theme="dark"\] \.episode-still--light \{\s*display: none;/);
});
