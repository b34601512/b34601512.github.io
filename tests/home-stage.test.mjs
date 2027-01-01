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
const read = (file) => readFileSync(resolve(repo, file), "utf8");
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

test("主界面照现在的客户端：没有范围按钮和「全部」，有「+」、常用短语、整行搜索框", () => {
  assert.doesNotMatch(main, /范围|>全部</);
  assert.match(main, /app-digit--add/);
  for (const id of ["tabs", "digits", "chips", "list", "phrases", "search", "sprite"]) assert.match(main, new RegExp(`id="demo-${id}"`), id);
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

test("「怎么用」并进首页：帮助文档就在工作台上，没有 JavaScript 也读得到四步", () => {
  assert.match(main, /<a class="stage-btn" href="https:\/\/www\.kdocs\.cn\/l\/crEfTnE6toV0" target="_blank" rel="noopener">使用帮助文档<\/a>/);
  const plain = html.match(/<noscript>[\s\S]*?<\/noscript>/g).join("");
  for (const name of ["改一句同步", "双击与纸飞机", "搜索与数字发", "吸附搜索栏"]) assert.ok(plain.includes(name), name);
  assert.match(html, /"@type": "HowTo"/);
});

test("旧的招牌动画和旧演示样式已删除", () => {
  for (const file of ["assets/css/once.css", "assets/js/once.js", "assets/css/demo.css"]) assert.equal(existsSync(resolve(repo, file)), false, file);
});
