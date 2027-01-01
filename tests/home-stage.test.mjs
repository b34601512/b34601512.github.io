// 首页整幅工作台与全站共用的客户端界面、平台外壳（issue #33 第二轮）。
// 读的是已提交的构建产物与源文件；真实点击、自动演示、换色由浏览器验收（docs/ai-context/build-test-deploy.md）。
// 运行：node --test tests/*.test.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import test from "node:test";
import vm from "node:vm";

const repo = resolve(import.meta.dirname, "..");
// Windows 上检出的文件是 CRLF：统一成 LF 再比对
const read = (file) => readFileSync(resolve(repo, file), "utf8").replace(/\r?\n/g, "\n");
const require = createRequire(import.meta.url);
const panel = require("../assets/js/client-panel.js");
const data = require("../assets/js/demo-data.js");

const html = read("index.html");
const main = html.match(/<main[\s\S]*<\/main>/)[0].replace(/<noscript>[\s\S]*?<\/noscript>/g, "");
const panelCss = read("assets/css/client-panel.css");

test("首页只有一屏：一个 H1、一个工作台，没有介绍长段和第二个演示区", () => {
  assert.equal(html.match(/<h1/g).length, 1);
  assert.match(main, /<h1>话术改一次，<br \/>所有店铺都能用<\/h1>/);
  assert.equal(main.match(/<section/g).length, 1);
  assert.equal(main.match(/class="app ink"/g).length, 1);
  assert.doesNotMatch(main, /class="lead"|<h2/);
});

test("不写没核实的倍数和秒数，也不说软件自己发消息", () => {
  const copy = main + read("assets/js/demo-tour.js").replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
  assert.doesNotMatch(copy, /\d+\s*倍|自动发送|自动回复|秒发/);
});

test("静态 HTML 里的话术和运行时渲染逐字一致", () => {
  const category = data.SCOPES.team.sets[0].categories[data.DEFAULT_CATEGORY];
  const tree = panel.treeHtml(category);
  assert.ok(html.includes(tree.html));
  // 自动演示把第一条里的 48 改成 24
  assert.match(tree.items[0].text, /48/);
});

test("五个平台：页签、开场消息、外壳配色一一对应", () => {
  const sandbox = {};
  sandbox.globalThis = sandbox;
  vm.runInNewContext(read("assets/js/platform-chat.js"), sandbox);
  const { SKINS } = sandbox.PlatformChat;
  const tabs = [...main.matchAll(/data-platform="(\w+)" aria-selected/g)].map((match) => match[1]);
  assert.deepEqual(tabs, ["tm", "wx", "jd", "pdd", "dy"]);
  assert.deepEqual(Object.keys(data.OPENINGS).sort(), [...tabs].sort());
  const sends = Object.fromEntries(tabs.map((key) => [key, SKINS[key].send.toLowerCase()]));
  assert.deepEqual(sends, { tm: "#3d7fff", wx: "#07c160", jd: "#e1251b", pdd: "#e02e24", dy: "#2f6df9" });
});

test("「… 等所有聊天窗口」在五个页签后面，是一句小字，不是第六个页签", () => {
  const tablist = main.match(/<div class="stage-tabs"[\s\S]*?<\/div>/)[0];
  assert.equal(tablist.match(/role="tab"/g).length, 5);
  assert.doesNotMatch(tablist, /stage-more/);
  const more = main.slice(main.indexOf(tablist) + tablist.length).match(/^\s*<div class="stage-more"[\s\S]*?<\/div>/)[0];
  assert.match(more, /<button class="stage-more-btn"[^>]*aria-expanded="false" aria-controls="demo-more-card">… 等所有聊天窗口<\/button>/);
  assert.match(more, /id="demo-more-card" hidden>只要电脑上能打字发送的聊天窗口都能用：企业微信、QQ、小红书、快手、钉钉、飞书、得物、各类网页客服后台等。</);
  assert.doesNotMatch(more, /role="tab"|data-platform|\d/);
});

test("五个平台是五家不同的店：顾客、会话列表、足迹和订单、价格都不重样", () => {
  const keys = Object.keys(data.OPENINGS);
  assert.deepEqual(Object.keys(data.SHOPFRONTS).sort(), [...keys].sort());
  const shops = keys.map((key) => data.SHOPFRONTS[key]);
  const unique = (list, what) => assert.equal(new Set(list).size, list.length, `${what}重复了：${list}`);
  unique(shops.map((shop) => shop.people[0][0]), "正在聊的顾客");
  unique(shops.flatMap((shop) => shop.people.map(([name]) => name)), "会话列表的昵称");
  unique(shops.map((shop) => shop.people.map(([, time]) => time).join()), "会话时间");
  for (const shop of shops) assert.ok(shop.people.length >= 8);
  const goods = (key) => data.SHOPFRONTS[key].side.filter((item) => item.price);
  const all = keys.flatMap(goods);
  unique(all.map((item) => item.title), "商品");
  unique(all.map((item) => item.price), "价格");
  for (const item of all) assert.match(item.price, /^¥\d+\.\d{2}$/);
  assert.ok(all.every((item) => item.price !== "¥15.00"));
  // 微信真的没有订单栏，其余四家各三张卡、状态各不相同
  assert.deepEqual(data.SHOPFRONTS.wx.side, []);
  for (const key of ["tm", "jd", "pdd", "dy"]) {
    assert.equal(goods(key).length, 3, key);
    unique(goods(key).map((item) => item.status), `${key} 的状态`);
  }
});

// 假画布：只记下写了哪些字
function wordsOf(key, options) {
  const sandbox = {};
  sandbox.globalThis = sandbox;
  vm.runInNewContext(read("assets/js/platform-chat.js"), sandbox);
  const words = [];
  const ctx = new Proxy(
    { fillText: (text) => words.push(text), measureText: (text) => ({ width: text.length * 8 }), createLinearGradient: () => ({ addColorStop() {} }) },
    { get: (target, name) => target[name] ?? (() => {}) },
  );
  sandbox.PlatformChat.draw(ctx, key, { x: 200, y: 110, w: 480, h: 480 }, { side: "order", sideW: 200, ...options });
  return words;
}

test("外壳照店铺数据画；不给数据（freight.html）时还是原来的打码样子", () => {
  for (const key of ["tm", "jd", "pdd", "dy"]) {
    const shop = data.SHOPFRONTS[key];
    const words = wordsOf(key, { customer: shop.people[0][0], people: shop.people, goods: shop.side, served: shop.served });
    assert.ok(words.includes(shop.people[1][1]), key);
    for (const item of shop.side.filter((entry) => entry.price)) assert.ok(words.includes(item.price) && words.includes(item.status), `${key} ${item.price}`);
    assert.ok(!words.includes("¥15.00"), key);
    const plain = wordsOf(key, { customer: "顾客" });
    assert.ok(plain.includes("¥15.00") && plain.includes("10-22"), key);
  }
});

test("主界面照现在的客户端：没有范围按钮和「全部」，有「+」、常用短语、整行搜索框", () => {
  assert.doesNotMatch(main, /范围|>全部</);
  assert.match(main, /app-digit--add/);
  for (const id of ["tabs", "digits", "chips", "list", "phrases", "search"]) assert.match(main, new RegExp(`id="demo-${id}"`), id);
  const labels = [...main.matchAll(/role="menuitem"[^>]*>([^<]+)</g)].map((match) => match[1]);
  assert.deepEqual(labels, ["发送到输入框（双击）", "直接发送（粘贴+回车）", "编辑话术"]);
});

test("纸飞机：有鼠标时悬停才出现，触屏一直显示", () => {
  const base = panelCss.match(/\n\.app-row-send \{([^}]*)\}/)[1];
  assert.doesNotMatch(base, /opacity|display: none|visibility/);
  assert.match(panelCss, /@media \(hover: hover\) and \(pointer: fine\) \{\s*\.app-row-send \{\s*opacity: 0;/);
});

test("客户端两套配色变量成对", () => {
  const names = (selector) => {
    const block = panelCss.slice(panelCss.indexOf(`\n${selector} {`)).match(/\{([^}]*)\}/)[1];
    return [...block.matchAll(/^\s*(--p-[\w-]+):/gm)].map((match) => match[1]).sort();
  };
  const light = names(".client");
  assert.ok(light.length > 10);
  assert.deepEqual(names('[data-theme="dark"] .client'), light);
});

const stageCss = read("assets/css/home-stage.css");
const ruleOf = (selector) => stageCss.slice(stageCss.indexOf(`\n${selector} {`)).match(/\{([^}]*)\}/)[1];

test("整个首页只有一只小精灵，就是浮着的那只；别的页面导航里照旧（issue #40）", () => {
  const body = html.slice(html.indexOf("<body"));
  assert.equal(body.match(/<img[^>]*assets\/logo/g).length, 1);
  assert.match(body, /<img class="stage-guide"[^>]*data-sprite \/>/);
  assert.doesNotMatch(body, /brand-logo|app-sprite/);
  assert.match(body, /<a class="nav-home" href="index\.html"[^>]*>\s*<span class="brand brand--text">话术精灵<span class="brand-more"> SoftTalk<\/span><\/span>/);
  for (const file of ["assets/js/client-panel.js", "assets/js/demo.js", "assets/js/demo-tour.js"]) assert.doesNotMatch(read(file), /assets\/logo|app-sprite/, file);
  assert.match(read("pricing.html"), /<img class="brand-logo"/);
});

test("小精灵和气泡浮在工作台最上层，不在工具栏里，鼠标点得穿（issue #40）", () => {
  // 直接挂在 .stage 下面、排在最后
  assert.match(main, /\n    <div class="stage-say stage-say--idle" id="demo-say">\s*<img [^>]*\/>\s*<p class="stage-caption" id="demo-caption" aria-live="polite">换你试试：右键话术能改，点纸飞机就发<\/p>\s*<\/div>\s*<\/div>/);
  for (const [bar] of main.matchAll(/<div class="stage-bar[\s\S]*?\n    <\/div>/g)) assert.doesNotMatch(bar, /stage-say|stage-caption/);
  const say = ruleOf(".stage-say");
  assert.match(say, /position: absolute;/);
  assert.match(say, /pointer-events: none;/);
  const layer = Number(say.match(/z-index: (\d+);/)[1]);
  for (const selector of [".stage-more-card", ".menu,\n.editor"]) assert.ok(layer > Number(ruleOf(selector).match(/z-index: (\d+);/)[1]), selector);
  assert.doesNotMatch(main, /class="btn|下载 Windows 版/);
  for (const selector of [".scene", ".scene svg", ".scene:hover", '.scene[aria-pressed="true"]']) assert.doesNotMatch(ruleOf(selector), /--accent|--fill/, selector);
});

test("气泡的字始终清楚：投影是气泡自己的 box-shadow，待命时只有小精灵在浮（issue #42）", () => {
  for (const selector of [".stage-say", ".stage-caption"]) assert.doesNotMatch(ruleOf(selector), /filter:|animation:|will-change:/, selector);
  assert.match(ruleOf(".stage-caption"), /box-shadow: [^;]*var\(--say-shadow\)/);
  assert.match(ruleOf(".stage-caption::before"), /box-shadow: [^;]*var\(--say-shadow\)/);
  assert.match(ruleOf(".stage-guide"), /filter: [^;]*drop-shadow\([^;]*var\(--say-shadow\)\);/);
  // 浮动只挂在小精灵身上；说过新话（--new 一直留着）以后也还在浮
  const floating = [...stageCss.matchAll(/\n([^\n{}]+) \{[^{}]*animation:[^;]*say-float/g)].map((match) => match[1]);
  assert.deepEqual(floating, [".stage-say--idle .stage-guide", ".stage-say--idle.stage-say--new .stage-guide"]);
});

test("小精灵飘到正在讲的地方；换了新话才点头；减少动效时不飘、只换字（issue #40）", () => {
  const actor = read("assets/js/demo-actor.js");
  const places = [...actor.matchAll(/^    (\w+): \([^)]*\) => \(\{/gm)].map((match) => match[1]);
  assert.deepEqual(places, ["perch", "edit", "seam", "search", "bar"]);
  const used = [...read("assets/js/demo-tour.js").matchAll(/demo\.say\(.*, "(\w+)"\);/g)].map((match) => match[1]);
  assert.deepEqual([...new Set(used)].sort(), ["bar", "edit", "seam", "search"]);
  assert.match(actor, /PLACES\[reduced\.matches \? "perch" : place\]/);
  assert.match(actor, /if \(caption\.textContent !== text\) \{[\s\S]*?classList\.add\("stage-say--new"\)/);
  const quiet = stageCss.slice(stageCss.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(quiet, /\.stage-say--idle \.stage-guide,\s*\.stage-say--new \.stage-guide,\s*\.stage-say--idle\.stage-say--new \.stage-guide,\s*\.stage-say--new \.stage-caption \{\s*animation: none;/);
  assert.match(quiet, /\.stage-say--glide \{\s*transition: none;/);
});

test("空输入框只有原生 placeholder，没有盖在上面的高亮提示（issue #40）", () => {
  assert.match(main, /<textarea class="chat-input"[^>]*placeholder="双击右边的话术贴进来，也可以直接打字"[^>]*><\/textarea>/);
  assert.doesNotMatch(main, /chat-hint|<mark/);
  assert.doesNotMatch(stageCss, /chat-hint/);
  assert.match(ruleOf(".chat-input::placeholder"), /opacity: 1;/);
  assert.match(read("assets/js/demo.js"), /el\.input\.placeholder = "点一下话术就贴进来"/);
});

test("自动演示：访客一动手就停，减少动效时不演", () => {
  const js = read("assets/js/demo-tour.js");
  assert.match(js, /addEventListener\("click", handOver, true\)/);
  assert.match(js, /addEventListener\("keydown", handOver, true\)/);
  assert.match(js, /isTrusted/);
  assert.match(js, /if \(reduced\.matches\) \{\s*settle\(\);\s*return;\s*\}\s*new IntersectionObserver/);
});

test("画的鼠标不抽动：按下时箭头尖不动，同时只有一段动画、演完就撤", () => {
  const css = read("assets/css/home-stage.css").match(/\n\.stage-hand \{([^}]*)\}/)[1];
  assert.match(css, /transform-origin: 0 0;/);
  const js = read("assets/js/demo-tour.js");
  // 单独的 scale 属性排在 transform 外面，会把位移一起缩掉
  assert.doesNotMatch(js, /\{ scale:/);
  assert.match(js, /\$\{up\} scale\(0\.9\)/);
  assert.equal(js.match(/hand\.animate\(/g).length, 1);
  assert.match(js, /await mine\.finished;[\s\S]*?if \(id !== run\) throw[\s\S]*?hand\.style\.transform = to;\s*still\(\);/);
});

test("画的鼠标是手绘的橙色箭头，不像系统鼠标：白纸边、投影，箭头尖正好在 (0, 0)（issue #43）", () => {
  const hand = ruleOf(".stage-hand");
  assert.match(hand, /fill: var\(--fill\);/);
  assert.match(hand, /filter: drop-shadow\(/);
  assert.match(hand, /pointer-events: none;/);
  assert.match(ruleOf(".stage-hand-edge"), /stroke: var\(--tap-paper\);/);
  const svg = main.match(/<svg class="stage-hand"[^>]*viewBox="0 0 [\s\S]*?<\/svg>/)[0];
  assert.match(svg, /<path class="stage-hand-edge" d="M0 0C[^"]*Z" \/><path d="M0 0C[^"]*Z" \/>/);
});

test("点一下一个圈，右键加「右键」，双击两个圈加「双击」；点得穿，到时拿走，接手就清（issue #43）", () => {
  const js = read("assets/js/demo-tour.js");
  assert.match(js, /left: \{ rings: 1 \}, right: \{ rings: 1, tag: "右键" \}, double: \{ rings: 2, tag: "双击" \}/);
  assert.match(js, /kind = "left"\) \{/);
  assert.match(js, /new MouseEvent\("contextmenu"[\s\S]*?\}, "right"\);/);
  assert.match(js, /click\(rowOf\(first\), id, undefined, "double"\);\s*await click\([^\n]*"dblclick"[^\n]*, ""\);/);
  assert.match(js, /setTimeout\(\(\) => tap\.remove\(\), TAP_MS\);/);
  // handOver 和 settle 都走 finish
  assert.match(js.match(/\n  function finish\(\) \{[\s\S]*?\n  \}/)[0], /taps\.replaceChildren\(\);/);
  assert.match(js.match(/\n  function handOver\(event\) \{[\s\S]*?\n  \}/)[0], /finish\(\);/);

  assert.match(main, /<div class="stage-taps" id="demo-taps" aria-hidden="true"><\/div>/);
  const layer = ruleOf(".stage-taps");
  assert.match(layer, /pointer-events: none;/);
  assert.ok(Number(layer.match(/z-index: (\d+);/)[1]) > Number(ruleOf(".stage-say").match(/z-index: (\d+);/)[1]));
  assert.match(ruleOf(".tap-ring"), /stroke: var\(--fill\);[\s\S]*animation: tap-burst/);
  // 第二圈的延迟等于 click 一下一上的时间
  assert.equal(js.match(/duration: 90,/g).length, 2);
  assert.match(ruleOf(".tap-ring--second"), /animation-delay: 0\.18s;/);
  const quiet = stageCss.slice(stageCss.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(quiet, /\.tap-ring,\s*\.tap-tag,[^{}]*\{\s*animation: none;/);
  // 圈不会惊动小精灵重新找落点
  assert.match(read("assets/js/demo-actor.js"), /record\.target !== taps/);
});

test("四个场景按钮：名字、顺序和 demo-tour.js 里的演法一一对应，演的是真控件", () => {
  const scenes = [...main.matchAll(/<button class="scene" type="button" data-scene="(\w+)" aria-pressed="false"><svg[\s\S]*?<\/svg>([^<]+)<\/button>/g)];
  assert.deepEqual(scenes.map(([, key, name]) => [key, name]), [
    ["edit", "改一句同步"],
    ["send", "双击与纸飞机"],
    ["search", "搜索与数字发"],
    ["bar", "吸附搜索栏"],
  ]);
  const js = read("assets/js/demo-tour.js");
  const played = [...js.matchAll(/^    async (\w+)\(id\) \{/gm)].map((match) => match[1]);
  assert.deepEqual(played, scenes.map(([, key]) => key));
  // 打开页面自己演的是第一个；点按钮演按钮上写的那个
  assert.match(js, /perform\("edit"\)/);
  assert.match(js, /perform\(node\.dataset\.scene\)/);
  // 已经点过场景，就不能再被开场那一遍打断
  assert.match(js, /run === 0 && !document\.hidden && perform\("edit"\)/);
  // 双击只是贴进输入框，直接发的是纸飞机
  assert.match(js, /双击话术，贴进输入框，还没发/);
});

test("首页右上角是空的：没有系统说明、重置按钮、帮助文档链接（issue #44）", () => {
  assert.match(main, /<div class="home-top">\s*<h1>[^\n]*<\/h1>\s*<\/div>/);
  assert.doesNotMatch(main, /class="note"|适用 Windows|本地永久免费/);
  assert.doesNotMatch(main, /demo-reset|重置/);
  assert.doesNotMatch(main, /使用帮助文档|crEfTnE6toV0|stage-btn/);
  assert.doesNotMatch(read("assets/js/demo.js"), /demo-reset|el\.reset\b/);
  assert.doesNotMatch(stageCss, /\.stage-btn|\.home-top \.note/);
});

test("「怎么用」并进首页：没有 JavaScript 也读得到四步", () => {
  const plain = html.match(/<noscript>[\s\S]*?<\/noscript>/g).join("");
  for (const name of ["改一句同步", "双击与纸飞机", "搜索与数字发", "吸附搜索栏"]) assert.ok(plain.includes(name), name);
  assert.match(html, /"@type": "HowTo"/);
});

test("旧的招牌动画和旧演示样式已删除", () => {
  for (const file of ["assets/css/once.css", "assets/js/once.js", "assets/css/demo.css"]) assert.equal(existsSync(resolve(repo, file)), false, file);
});
