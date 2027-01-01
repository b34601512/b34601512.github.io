// 「我是谁」（issue #33）：四句原文一个字不能动，联系方式紧跟其后，旧的联系页跳过来。
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile("who.html", "utf8");
const main = html.match(/<main[\s\S]*<\/main>/)[0];

test("标题和四句话是作者原文，页面上没有别的段落", () => {
  assert.equal(main.match(/<h1>(.*?)<\/h1>/)[1], "我是谁");
  const lines = [...main.matchAll(/<p>(.*?)<\/p>/g)].map((match) => match[1]);
  assert.deepEqual(lines, [
    "我叫黎路遥，37岁",
    "一个干了十几年电商客服的电脑迷。（2013 至今）",
    "在做一款话术管理的软件。（每次更新话术十几个店都要改）",
    "想认识其他客服同行朋友。",
  ]);
});

test("最后一句下面就是能点一下复制的微信", () => {
  assert.match(main, /想认识其他客服同行朋友。<\/p><\/div>\s*<div class="copy-rows ink">\s*<button class="copy-row" type="button" data-copy="luyao2089">/);
});

test("联系方式只有微信一行，邮箱连同结构化数据都撤了（issue #39）", () => {
  assert.equal(main.match(/class="copy-row"/g).length, 1);
  assert.doesNotMatch(html, /邮箱|"email"|@qq\.com/);
  assert.match(html, /"@type": "Person"/);
});

test("动作只在 .who--play 下面，减少动效时不自动播、给播放键", async () => {
  const css = await readFile("assets/css/who.css", "utf8");
  for (const [, selector, body] of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/animation:/.test(body)) assert.match(selector, /\.who--play/, selector);
  }
  assert.match(main, /if \(!matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches\) play\(\)/);
  assert.match(main, /id="who-play"/);
});

test("contact.html 跳到 who.html，不进 sitemap", async () => {
  const old = await readFile("contact.html", "utf8");
  assert.match(old, /http-equiv="refresh" content="0; url=who\.html"/);
  assert.match(old, /rel="canonical" href="https:\/\/luyao2089\.cc\/who\.html"/);
  const sitemap = await readFile("sitemap.xml", "utf8");
  assert.doesNotMatch(sitemap, /contact\.html/);
  assert.match(sitemap, /who\.html/);
});

test("本人照片：在仓库里、有替代文字和尺寸，不整页拉大", async () => {
  const [, src, alt] = main.match(/<img[^>]*src="(assets\/img\/who-founder\.jpg)[^"]*"[^>]*alt="([^"]+)"/);
  assert.match(alt, /黎路遥/);
  const photo = await readFile(src);
  assert.deepEqual([...photo.subarray(0, 2)], [0xff, 0xd8], "是 JPEG");
  assert.ok(photo.length < 300_000, `${photo.length} 字节`);
  assert.match(main, /<img[^>]*width="\d+"[^>]*height="\d+"/);
});

test("四句话各配一张同款手绘小画，第四张不再用吉祥物图", async () => {
  const rows = [...main.matchAll(/<div class="who-row">([\s\S]*?)<p>/g)].map((match) => match[1]);
  assert.equal(rows.length, 4);
  for (const row of rows) {
    assert.match(row, /^<svg class="who-art" viewBox="0 0 120 84" aria-hidden="true">/);
    assert.doesNotMatch(row, /<img/);
  }
  assert.equal(rows[3].match(/class="who-peer[ "]/g).length, 2);
  const css = await readFile("assets/css/who.css", "utf8");
  assert.doesNotMatch(css, /who-(sprite|friend|wave|hop)/);
  const block = css.match(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/)[0];
  for (const name of ["who-chat", "who-peer", "who-hand"]) assert.ok(block.includes(`.who--play .${name} {`), name);
});
