// 定价页（issue #33）：四张票的价格与年限不能错，云端三件事是三张小画不是三段话，微信在本页就能点一下复制。
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile("pricing.html", "utf8");
const main = html.match(/<main[\s\S]*<\/main>/)[0];
const css = await readFile("assets/css/pricing.css", "utf8");
const js = await readFile("assets/js/pricing.js", "utf8");

test("四张票：年限、价格、折合每月都对得上，只推荐 100 年", () => {
  const tickets = [...main.matchAll(/<button class="ticket([^"]*)"[\s\S]*?<\/button>/g)];
  const read = ([body, pick]) => [
    body.match(/class="ticket-term">([^<]+)</)[1],
    body.match(/class="ticket-price"><b>(\d+)<\/b> 元 \/ 工号</)[1],
    body.match(/折合每月约 ([\d.]+) 元/)[1],
    pick.includes("ticket--pick"),
  ];
  assert.deepEqual(tickets.map(read), [
    ["1 年", "48", "4", false],
    ["2 年", "78", "3.25", false],
    ["3 年", "98", "2.72", false],
    ["100 年", "168", "0.14", true],
  ]);
  assert.match(html, /"lowPrice": "48",\s*"highPrice": "168",\s*"offerCount": "4"/);
});

test("每张票和下面那一行都能点一下复制微信", () => {
  assert.equal(main.match(/<button class="ticket[^>]*data-copy="luyao2089"/g).length, 4);
  assert.match(main, /<button class="copy-row" type="button" data-copy="luyao2089">/);
  assert.match(html, /assets\/js\/copy\.js/);
});

test("云端三件事是三张小画，没有介绍长段，原话留给读屏", () => {
  const acts = [...main.matchAll(/<figure data-act>[\s\S]*?<\/figure>/g)].map(([act]) => act);
  assert.deepEqual(acts.map((act) => act.match(/<h3>(.*?)<\/h3>/)[1]), ["云同步", "工号协作", "云附件"]);
  for (const act of acts) {
    assert.match(act, /role="img" aria-label="[^"]{20,}"/);
    assert.match(act, /<button class="ctl-btn" type="button" aria-label="播放动画：[^"]+" hidden>/);
    assert.doesNotMatch(act, /<p[ >]/);
  }
  assert.doesNotMatch(main, /class="lead"/);
});

test("动作只在 .act--play 下面，减少动效时不自动演、播放键还在", () => {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, selector, body] of rules.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/animation(-delay)?:/.test(body)) assert.match(selector, /\.act--play/, selector);
  }
  const quiet = js.indexOf('if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;');
  assert.ok(quiet > js.indexOf("again.hidden = false"), "播放键要先露出来");
  assert.ok(quiet < js.indexOf("new IntersectionObserver"), "自动演要排在减少动效的判断后面");
});
