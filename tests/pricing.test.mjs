// 定价页（issue #33）：四张票的价格与年限不能错，微信在本页就能点一下复制；先讲付费和免费差在哪，再讲价格（issue #46）。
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

test("点一张票复制一句写好年限和价格的话，微信号只在票下面出现一行", () => {
  const phrases = [...main.matchAll(/<button class="ticket[^>]*data-copy="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(phrases, [
    "你好，我想开通话术精灵 1 年卡（48元/工号）",
    "你好，我想开通话术精灵 2 年卡（78元/工号）",
    "你好，我想开通话术精灵 3 年卡（98元/工号）",
    "你好，我想开通话术精灵永久卡（168元/工号）",
  ]);
  assert.equal(main.match(/data-copy="luyao2089"/g).length, 1);
  assert.match(main, /<button class="copy-row" type="button" data-copy="luyao2089">\s*<span class="copy-label">加微信开通</);
  assert.ok(main.indexOf('data-copy="luyao2089"') > main.lastIndexOf('<button class="ticket'));
  assert.doesNotMatch(main, /复制微信开通/);
  assert.match(html, /assets\/js\/copy\.js/);
});

test("票下面写着那句话，也先摆好贴进微信的样子；点了票再换成那一张的", () => {
  const picked = "你好，我想开通话术精灵永久卡（168元/工号）";
  assert.ok(main.includes(`id="paste-phrase">${picked}<`));
  assert.ok(main.includes(`id="paste-text">${picked}<`));
  assert.match(main, /id="paste-state" aria-live="polite"/);
  // 减少动效时先换字、后返回，不加动画类
  assert.ok(js.indexOf('getElementById("paste-text").textContent = text') < js.indexOf("if (!ok || reduced) return;"));
  assert.ok(js.indexOf("if (!ok || reduced) return;") < js.indexOf('paste.classList.add("paste--play")'));
});

test("付费会员 vs 免费版：四行一字不差，勾叉是手绘的、读屏念得出来（issue #45）", () => {
  const tables = [...main.matchAll(/<table[\s\S]*?<\/table>/g)].map(([table]) => table);
  assert.equal(tables.length, 1);
  const read = (cell) =>
    cell
      .replace(/<svg[^>]*role="img" aria-label="([^"]+)"[\s\S]*?<\/svg>/g, "[$1]")
      .replace(/<svg[\s\S]*?<\/svg>/g, "")
      .replace(/<br \/>/g, "\n")
      .replace(/<[^>]+>/g, "");
  const rows = [...tables[0].matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(([, row]) =>
    [...row.matchAll(/<t([hd])[^>]*>([\s\S]*?)<\/t\1>/g)].map(([, , cell]) => read(cell)),
  );
  assert.deepEqual(rows, [
    ["项目", "付费会员", "免费版"],
    ["话术共享\n（主管新增话术，客服立即共享使用）", "[支持]", "[不支持]"],
    ["云同步\n（在公司修改的话术，回到家里照样使用）", "[支持]", "[不支持]"],
    ["离线使用\n（话术保存在本机）", "[支持]", "[支持]"],
    ["适合人群", "团队 / 多电脑个人", "个人使用"],
  ]);
});

test("「付费会员」头上有一顶手绘王冠：只此一顶，读屏跳过，颜色跟着主题走（issue #45）", () => {
  const crowns = [...main.matchAll(/<svg class="versus-crown"[^>]*>[\s\S]*?<\/svg>/g)].map(([crown]) => crown);
  assert.equal(crowns.length, 1);
  assert.match(crowns[0], /^<svg[^>]* aria-hidden="true">/);
  assert.match(crowns[0], /<path class="versus-crown-fill" d="M/);
  assert.doesNotMatch(crowns[0], /role=|aria-label|<title|#[0-9a-f]{3,6}/i);
  assert.ok(main.includes(`<th scope="col"><span class="versus-member">${crowns[0]}付费会员</span></th>`));
  assert.match(css, /\.versus-crown \{[^}]*position: absolute;[^}]*stroke: var\(--fg\);/);
  assert.match(css, /\.versus-crown-fill \{[^}]*fill: var\(--fill\);/);
});

test("先对照、后价格，不再单列「云端包含」（issue #46）", () => {
  const titles = [...main.matchAll(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/g)].map(([, , title]) => title);
  assert.deepEqual(titles, ["本地永久免费<br />云端按工号付费", "付费会员 vs 免费版", "云端协作价格"]);
  assert.ok(main.indexOf("<table") < main.indexOf('class="tickets"'));
  assert.doesNotMatch(html, /云端包含/);
  assert.match(main, /注册团队账号赠送 1 个月会员，之后可用礼品卡充值。/);
});

test("前三行各嵌一张小画，「适合人群」没有画；小画就是播放键，画里不写字（issue #46）", () => {
  const rows = [...main.match(/<tbody>([\s\S]*?)<\/tbody>/)[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)];
  assert.deepEqual(
    rows.map(([, row]) => row.match(/<button class="act" type="button" aria-label="([^"]+)" disabled>/)?.[1]),
    [
      "播放动画：话术共享",
      "播放动画：云同步",
      "播放动画：离线使用",
      undefined,
    ],
  );
  const arts = [...main.matchAll(/<svg class="act-art"[^>]*aria-hidden="true">[\s\S]*?<\/svg>/g)].map(([art]) => art);
  assert.equal(arts.length, 3);
  assert.equal(new Set(arts).size, 3);
  for (const art of arts) {
    assert.match(art, /act-mark act-edit/);
    assert.doesNotMatch(art, /<text|#[0-9a-f]{3,6}/i);
  }
  assert.doesNotMatch(rows[3][1], /act-|<button/);
});

test("页尾不再放下载按钮和回首页的链接：导航里都有（issue #39）", () => {
  assert.doesNotMatch(main, /class="btn|class="actions"|下载体验|href="index\.html|kdocs\.cn/);
});

test("动作只在 .act--play 和 .paste--play 下面，都只演有限遍；一次只演一行", () => {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, selector, body] of rules.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/animation(-delay)?:/.test(body)) assert.match(selector, /\.(?:act|paste)--play/, selector);
  }
  assert.doesNotMatch(rules, /infinite/);
  // 不再滚到就自动演；减少动效时鼠标和焦点都不触发
  assert.doesNotMatch(js, /IntersectionObserver/);
  assert.match(js, /event\.pointerType === "mouse" && !reduced\.matches/);
  assert.match(js, /matches\(":focus-visible"\) && !reduced\.matches/);
  assert.match(js, /for \(const other of rows\) other\.classList\.remove\("act--play"\)/);
});
