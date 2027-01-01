// 怎么用（issue #33）：短片留着，没有介绍长段，每步只有一句短话，并且和短片的章节一一对应。
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile("guide.html", "utf8");
const main = html.match(/<main[\s\S]*<\/main>/)[0];
const lines = [...main.matchAll(/<span class="step-line">(.*?)<\/span>/g)].map((match) => match[1].replace(/<[^>]+>/g, ""));

test("短片还在，标题下面没有介绍长段", () => {
  assert.match(main, /id="guide-film"/);
  assert.match(main, /<h1>45 秒看懂/);
  assert.doesNotMatch(main, /class="lead"/);
});

test("五步各一句，手机上一行放得下，仍是短片的章节按钮", () => {
  assert.equal(lines.length, 5);
  for (const line of lines) assert.ok(line.length <= 20, line);
  assert.deepEqual([...main.matchAll(/data-chapter="(\d)"/g)].map((match) => match[1]), ["1", "2", "3", "4", "5"]);
});

test("说法与客户端一致：双击是贴进输入框，纸飞机才是发送", () => {
  assert.match(lines[1], /双击.*贴进输入框/);
  assert.doesNotMatch(lines[1], /发送/);
  assert.match(lines[2], /纸飞机.*发送/);
});

test("结构化数据里的步骤就是页面上那五句", () => {
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const howTo = data["@graph"].find((item) => item["@type"] === "HowTo");
  assert.deepEqual(howTo.step.map((step) => step.text), lines);
});
