// diff.html 的无框舞台（issue #33）：和 why.html 同一个舞台——无框、无声、自动循环、跟主题换色，桌面 16:9 / 手机 9:16；
// 不再是黑底点击播放的竖屏短片；不写没量过的秒数。真实画面由浏览器验收（docs/ai-context/build-test-deploy.md）。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import vm from "node:vm";

const read = (file) => readFileSync(resolve(import.meta.dirname, "..", file), "utf8");
const code = read("assets/js/diff-film.js").replace(/\/\/.*$/gm, "");
const sandbox = {};
sandbox.globalThis = sandbox;
vm.runInNewContext(read("assets/js/diff-film.js"), sandbox);
const film = sandbox.__diffFilm;

test("diff.html 用无框舞台，不再挂黑底竖屏播放器", () => {
  const html = read("diff.html");
  assert.match(html, /<div class="why-stage" data-diff-film><\/div>/);
  assert.match(html, /assets\/css\/why-stage\.css/);
  assert.doesNotMatch(html, /class="promo\b|promo-film\.css|film-page-turn|og:type" content="video|有声|短片/);
  const order = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]).filter((s) => /film|platform-chat/.test(s));
  assert.deepEqual(order, ["assets/js/film-engine.js", "assets/js/film-stage.js", "assets/js/platform-chat.js", "assets/js/diff-film.js"]);
});

test("diff-film：两套配色、两种版式、减少动效有定格；没有声音、翻页和纯黑底", () => {
  const light = code.match(/light: \{([^}]*)\}/)[1];
  const dark = code.match(/dark: \{([^}]*)\}/)[1];
  assert.ok(light.includes('fg: "#2a1a12"') && dark.includes('fg: "#f1e3cb"'));
  const names = (s) => [...s.matchAll(/(\w+):/g)].map((m) => m[1]).sort();
  assert.deepEqual(names(light), names(dark), "两套颜色的名字成对");
  assert.doesNotMatch(dark, /#000|rgba\(0,0,0/);
  assert.match(code, /clock: "stage"/);
  assert.match(code, /still: stageAt\(/);
  assert.match(code, /const WD = \{ w: 1600, h: 900 \};/);
  assert.match(code, /use\(themeNow\(\)\);\s*useLayout\(key\);/);
  assert.doesNotMatch(code, /AudioContext|Synth|buildScore|score:|FilmPageTurn|vignette|fillStyle = "#000"/);
});

test("diff 不写没量过的秒数：只数画面里真的点了几下", () => {
  const main = read("diff.html");
  assert.doesNotMatch(main, /[\d一二两十]\s*秒/);
  assert.doesNotMatch(code, /\d\s*秒/);
  assert.equal(film.clicks, 15);
  assert.match(code, /点 \$\{HUNT\.length\} 下/);
  assert.match(main, /默认 30 套，还能再加/);
});

test("diff-film 节奏：时间单调往前走，每句字幕都停够读完", () => {
  assert.ok(film.BASE >= 40 && film.BASE <= 55, `一圈 ${film.BASE} 秒`);
  let prev = film.scriptAt(0);
  for (let s = 0.02; s <= film.BASE; s += 0.02) {
    const u = film.scriptAt(s);
    assert.ok(u >= prev - 1e-9 && u - prev <= 0.02 * 1.5, `${s.toFixed(2)} 秒`);
    prev = u;
  }
  assert.ok(film.stageAt(film.T.turn) <= 15, "15 秒以内讲到话术精灵");
  for (const [layout, list] of Object.entries(film.captions)) {
    assert.ok(list.length >= 8, layout);
    list.forEach((c, i) => {
      const chars = (c.l1 + c.l2).replace(/[[\] ]/g, "").length;
      const need = Math.min(3.8, Math.max(2.2, 1.2 + 0.1 * chars));
      const full = c.s1 - film.CAP_FADE - Math.max(c.s0 + film.CAP_FADE, 0.45);
      assert.ok(full >= need, `${layout}「${c.l1}」只完整停 ${full.toFixed(2)} 秒，要 ${need.toFixed(2)} 秒`);
      if (i) assert.ok(c.s0 >= list[i - 1].s1 - 1e-6, `${layout}「${c.l1}」和上一句叠在一起`);
    });
  }
});
