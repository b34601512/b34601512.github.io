// 导航（issue #33、#35）：一条平的导航，Logo · 首页 · 经验分享 · 定价 · 我是谁 · 下载，每一项都能点、不靠 JS、不能收起；
// 手机主按钮换成「复制网址，到电脑打开」。
// 读的是已提交的构建产物（根目录 HTML），check-site.mjs 另外保证产物与源文件一致。
// 运行：node --test tests/*.test.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { extraPages, sitePages } from "../src/site/pages.mjs";
import { siteData } from "../src/site/site-data.mjs";

const repo = resolve(import.meta.dirname, "..");
const read = (file) => readFileSync(resolve(repo, file), "utf8");
const files = [...sitePages, ...extraPages].map((page) => page.outputFile);

// 期望值写死：导航或页面归属变了，这里要跟着确认
const WHO = "who.html";
const ITEMS = [
  ["", "index.html"],
  ["首页", "index.html"],
  ["经验分享", "experience.html"],
  ["定价", "pricing.html"],
  ["我是谁", WHO],
  ["下载", siteData.downloadUrl],
];
// 不占导航项的页面 → 打开时高亮哪一项
const UNDER = { "freight.html": "experience.html", "contact.html": WHO, "guide.html": "index.html", "why.html": "index.html", "diff.html": "index.html" };

const navOf = (html) => html.match(/<nav class="nav-row" aria-label="主导航">([\s\S]*?)<\/nav>/)?.[1];
const linksOf = (nav) =>
  [...nav.matchAll(/<a ([^>]*)>([\s\S]*?)<\/a>/g)].map(([, attrs, body]) => ({
    attrs,
    href: attrs.match(/href="([^"]+)"/)[1],
    current: attrs.match(/aria-current="([^"]+)"/)?.[1] ?? "",
    text: body.replace(/<[^>]+>/g, "").trim(),
  }));

test("每张页面都是同一条平导航：Logo 加五项全是链接，没有第二级、没有开合按钮", () => {
  for (const file of files) {
    const html = read(file);
    const links = linksOf(navOf(html));
    assert.match(links[0].attrs, /aria-label="话术精灵 SoftTalk 首页"/, file);
    assert.deepEqual(links.map((link, index) => [index ? link.text : "", link.href]), ITEMS, file);
    assert.match(links.at(-1).attrs, /target="_blank" rel="noopener"/, file);
    assert.equal(html.match(/<nav /g).length, 1, `${file} 只该有一个导航`);
    assert.doesNotMatch(html, /class="(?:rail|subnav)|<details|<summary|nav-menu/, file);
    // 键盘顺序：导航 → 灯绳 → 正文
    assert.ok(html.indexOf('class="nav-row"') < html.indexOf('id="theme-toggle"'), file);
    assert.ok(html.indexOf('id="theme-toggle"') < html.indexOf('<main class="main">'), file);
  }
});

test("当前项：本页标 page，下级页面把上级标 true，404 谁也不标；首页标在「首页」上，不标 Logo", () => {
  for (const file of files) {
    const [logo, ...links] = linksOf(navOf(read(file)));
    assert.equal(logo.current, "", file);
    const marked = links.filter((link) => link.current).map((link) => [link.href, link.current]);
    const want = file === "404.html" ? [] : UNDER[file] ? [[UNDER[file], "true"]] : [[file, "page"]];
    assert.deepEqual(marked, want, file);
  }
});

test("经验分享的每一期能从列表点过去，也能点回来", () => {
  const main = (file) => read(file).match(/<main[\s\S]*<\/main>/)[0];
  assert.ok(main("experience.html").includes('href="freight.html"'));
  assert.ok(main("freight.html").includes('class="crumb" href="experience.html"'));
});

test("guide.html 只剩跳转：马上去首页工作台，不进导航和 sitemap，旧文件都删了", () => {
  const old = read("guide.html");
  assert.match(old, /<meta http-equiv="refresh" content="0; url=index\.html#demo" \/>/);
  assert.match(old, /<link rel="canonical" href="https:\/\/luyao2089\.cc\/" \/>/);
  assert.match(old, /<a class="text-link" href="index\.html#demo">/);
  assert.match(read("index.html"), /id="demo"/);
  assert.doesNotMatch(read("sitemap.xml"), /guide\.html/);
  for (const file of files.filter((file) => file !== "guide.html")) assert.doesNotMatch(read(file), /href="guide\.html/, file);
  for (const file of ["assets/js/guide-film.js", "assets/css/guide-film.css", "assets/css/guide.css"]) assert.equal(existsSync(resolve(repo, file)), false, file);
});

test("why.html、diff.html 只剩跳转：马上去首页，不进导航和 sitemap，别的页面不再链过去，动画文件都删了", () => {
  for (const file of ["why.html", "diff.html"]) {
    const old = read(file);
    assert.match(old, /<meta http-equiv="refresh" content="0; url=index\.html" \/>/, file);
    assert.match(old, /<link rel="canonical" href="https:\/\/luyao2089\.cc\/" \/>/, file);
    assert.match(old, /<a class="text-link" href="index\.html">/, file);
    assert.doesNotMatch(old, /<canvas|film/, file);
    assert.ok(!read("sitemap.xml").includes(file), file);
    for (const page of files) assert.ok(!read(page).includes(`href="${file}`), `${page} 还链着 ${file}`);
  }
  for (const file of ["assets/js/why-film.js", "assets/js/diff-film.js", "assets/css/why-stage.css"]) assert.equal(existsSync(resolve(repo, file)), false, file);
});

test("下载按钮旁边都配了手机用的「复制网址，到电脑打开」", () => {
  const seen = [];
  for (const file of files) {
    const html = read(file);
    const count = (pattern) => html.match(pattern)?.length ?? 0;
    assert.equal(count(/class="btn btn--primary cta-pc"/g), count(/class="btn btn--primary cta-phone"/g), file);
    // 主按钮里的下载一律走 cta.mjs，不许再单独写一颗手机上也显示的下载按钮
    assert.equal(count(/class="btn btn--primary"/g), 0, file);
    if (count(/class="btn btn--primary cta-pc"/g)) seen.push(file);
  }
  // 首页、定价页不放主按钮（issue #39）：导航里已经有「下载」
  assert.deepEqual(seen.sort(), ["404.html", "freight.html"]);
  const html = read("freight.html");
  assert.match(html, /cta-phone" href="https:\/\/luyao2089\.cc\/" data-copy="https:\/\/luyao2089\.cc\/"/);
  assert.match(html, /assets\/js\/copy\.js/);
});

test("两套主题是白纸和台灯夜读，没有纯黑", () => {
  const css = read("assets/css/site.css");
  const block = (theme) => css.match(new RegExp(`\\[data-theme="${theme}"\\] \\{([^}]*)\\}`))[1];
  assert.match(block("light"), /--bg: #fff;/);
  assert.match(block("dark"), /--bg: #241a13;/);
  assert.doesNotMatch(block("dark"), /#000\b/);
  // 两套变量要成对，缺一个就会在另一个主题里露馅
  const names = (text) => [...text.matchAll(/^\s*(--[\w-]+):/gm)].map((match) => match[1]);
  assert.deepEqual(names(block("light")), names(block("dark")));
});

test("对外说法与客户端一致：不写死 30 套上限、不写 10 段、不说免注册、不写没实测的倍数", () => {
  for (const file of files) {
    const html = read(file);
    assert.doesNotMatch(html, /共 30 套|10 段文字|免注册|0\.5 ?秒|100 ?倍/, file);
  }
  assert.match(read("pricing.html"), /本地永久免费/);
});

test("旧导航的脚本与样式已删除", () => {
  for (const file of ["assets/js/nav.js", "assets/js/contact.js"]) assert.equal(existsSync(resolve(repo, file)), false, file);
  assert.doesNotMatch(read("assets/css/site.css"), /\.rail|\.subnav|nav-menu|--rail/);
});
