// 分享缩略图 assets/og.png：1200×630、白纸底，上面那句话和首页 H1 一字不差（issue #33）。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { inflateSync } from "node:zlib";
import { H1_LINES } from "../scripts/build-og-image.mjs";

const repo = resolve(import.meta.dirname, "..");

test("分享图的标题就是首页 H1", () => {
  const h1 = readFileSync(resolve(repo, "index.html"), "utf8").match(/<h1>(.*?)<\/h1>/s)[1].replace(/<[^>]+>/g, "");
  assert.equal(H1_LINES.join(""), h1);
});

test("og.png 是 1200×630，底色是白纸不是黑卡", () => {
  const png = readFileSync(resolve(repo, "assets/og.png"));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
  const idat = [];
  for (let at = 8; at < png.length; ) {
    const len = png.readUInt32BE(at);
    if (png.toString("latin1", at + 4, at + 8) === "IDAT") idat.push(png.subarray(at + 8, at + 8 + len));
    at += len + 12;
  }
  // 第一行第一个像素：任何滤镜下它都等于原值
  assert.deepEqual([...inflateSync(Buffer.concat(idat)).subarray(1, 4)], [255, 255, 255]);
});
