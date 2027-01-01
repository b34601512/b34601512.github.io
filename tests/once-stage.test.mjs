// 首页首屏与招牌动画「改一次」的约定（issue #33）。
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile("index.html", "utf8");
const js = await readFile("assets/js/once.js", "utf8");
const hero = html.slice(html.indexOf('<section class="hero'), html.indexOf('id="demo"'));

test("首屏只有一句标题，没有介绍长段", () => {
  assert.match(hero, /<h1>话术改一次，<br \/>所有店铺都能用<\/h1>/);
  assert.doesNotMatch(hero, /class="lead"/);
});

test("静态画面自己说得通：纸片和五个窗口写的是同一个数字", () => {
  const note = hero.match(/id="once-num">(\d+)</)[1];
  const shops = [...hero.matchAll(/class="once-hours">(\d+)</g)].map((match) => match[1]);
  assert.deepEqual(shops, Array(5).fill(note));
});

test("动画不写没核实的倍数，也不说软件自己发消息", () => {
  assert.doesNotMatch(hero + js.replace(/\/\/.*/g, ""), /\d+\s*倍|自动发送|自动回复/);
});

test("减少动效时停在改完的画面，并给一颗播放键", () => {
  assert.match(js, /if \(reduced\.matches\) \{\s*jump\(\);\s*return;/);
  assert.match(hero, /id="once-play"[^>]*hidden/);
});
