// 导航常驻（issue #12 → #26）：左侧图标栏（栏目）+ 顶栏页签（本栏目各页），每一项都能点，
// 没有只能看的组名；不靠 JS、不能收起。
// 读的是已提交的构建产物（根目录 HTML），check-site.mjs 另外保证产物与源文件一致。
// 运行：node --test tests/
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { extraPages, sitePages } from "../src/site/pages.mjs";
import { siteData } from "../src/site/site-data.mjs";

const allPages = [...sitePages, ...extraPages];

const repo = resolve(import.meta.dirname, "..");
const read = (file) => readFileSync(resolve(repo, file), "utf8");
const railOf = (html) => html.match(/<nav class="rail" aria-label="主导航">([\s\S]*?)<\/nav>/)?.[1];
const subnavOf = (html) => html.match(/<nav class="subnav" aria-label="本栏目页面">([\s\S]*?)<\/nav>/)?.[1];
// 链接标签里的文字（去掉图标 SVG 与空白）
const linksOf = (nav) =>
  [...nav.matchAll(/<a ([^>]*)>([\s\S]*?)<\/a>/g)].map(([, attrs, body]) => ({
    attrs,
    href: attrs.match(/href="([^"]+)"/)?.[1],
    current: attrs.match(/aria-current="([^"]+)"/)?.[1] ?? "",
    text: body.replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, "").trim(),
  }));

// 栏目 → 该栏目的页签（期望值写死，页面清单变了这里要跟着确认）
const SECTIONS = {
  了解: ["index.html", "why.html", "diff.html"],
  上手: ["guide.html", "experience.html"],
  定价: ["pricing.html", "contact.html"],
};
const sectionOf = (file) => Object.keys(SECTIONS).find((name) => SECTIONS[name].includes(file));

test("每张页面都有图标栏与顶栏页签，没有组名、不在可收起的容器里", () => {
  for (const page of allPages) {
    const html = read(page.outputFile);
    assert.ok(railOf(html), `${page.outputFile} 缺 .rail`);
    assert.ok(subnavOf(html), `${page.outputFile} 缺 .subnav`);
    assert.doesNotMatch(html, /nav-group|nav-links|class="nav-link/, page.outputFile);
    assert.doesNotMatch(html, /nav-menu-toggle|<summary|<details|id="nav-menu"/, page.outputFile);
    assert.doesNotMatch(html, /softtalk-nav|softtalkNav|assets\/js\/nav\.js/, page.outputFile);
    // 键盘顺序：图标栏 → 顶栏（页签 → 品牌 → 主题）→ 正文
    const rail = html.indexOf('<nav class="rail"');
    const header = html.indexOf('<header class="nav">');
    assert.ok(rail < header && header < html.indexOf('<main class="main">'), page.outputFile);
  }
});

test("图标栏：品牌 + 了解 / 上手 / 定价 / 下载，全部是链接，当前栏目标 aria-current", () => {
  for (const page of allPages) {
    const html = read(page.outputFile);
    const rail = railOf(html);
    assert.match(rail, /^\s*<a class="rail-brand" href="index.html" aria-label="[^"]+">/, page.outputFile);
    const items = linksOf(rail).slice(1);
    assert.deepEqual(
      items.map((item) => [item.text, item.href]),
      [
        ["了解", "index.html"],
        ["上手", "guide.html"],
        ["定价", "pricing.html"],
        ["下载", siteData.downloadUrl],
      ],
      page.outputFile,
    );
    assert.match(items[3].attrs, /target="_blank" rel="noopener"/, page.outputFile);
    items.forEach((item) => assert.match(item.attrs, /class="rail-item/, page.outputFile));

    const expected = sectionOf(page.navUnder ?? page.outputFile);
    assert.deepEqual(
      items.filter((item) => item.current).map((item) => [item.text, item.current]),
      expected ? [[expected, "true"]] : [],
      page.outputFile,
    );
  }
});

test("顶栏页签：只列当前栏目的页面，当前页 aria-current，没有栏目标题", () => {
  for (const page of allPages) {
    const html = read(page.outputFile);
    const subnav = subnavOf(html);
    // 页签区里只有链接
    assert.equal(subnav.replace(/<a [^>]*>[^<]*<\/a>/g, "").trim(), "", page.outputFile);
    const tabs = linksOf(subnav);
    const section = sectionOf(page.navUnder ?? page.outputFile);

    if (!section) {
      assert.deepEqual(tabs.map((tab) => [tab.text, tab.href]), [["首页", "index.html"]], page.outputFile);
      continue;
    }
    assert.deepEqual(tabs.map((tab) => tab.href), SECTIONS[section], page.outputFile);
    const target = page.navUnder ?? page.outputFile;
    const want = page.navUnder ? "true" : "page";
    assert.deepEqual(
      tabs.filter((tab) => tab.current).map((tab) => [tab.href, tab.current]),
      [[target, want]],
      page.outputFile,
    );
    assert.match(html, /<a class="brand" href="index.html">话术精灵 SoftTalk<\/a>/, page.outputFile);
    assert.match(html, /id="theme-toggle"/, page.outputFile);
  }
});

test("freight.html 归在「上手」下，「客服经验分享」标 aria-current=true", () => {
  const html = read("freight.html");
  assert.match(subnavOf(html), /href="experience.html" aria-current="true"/);
  assert.match(railOf(html), /href="guide.html" aria-current="true"/);
});

test("旧的开合脚本、右侧目录样式已删除", () => {
  assert.equal(existsSync(resolve(repo, "assets/js/nav.js")), false);
  assert.equal(existsSync(resolve(repo, "src/site/nav-state.mjs")), false);
  const css = read("assets/css/site.css");
  assert.doesNotMatch(css, /nav-menu|nav-links|nav-group|--side|padding-right: var\(/);
});
