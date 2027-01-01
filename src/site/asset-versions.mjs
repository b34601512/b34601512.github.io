// CSS/JS 引用统一加内容指纹（?v=哈希）：文件内容一变，URL 就变，浏览器不会再拿旧缓存。
// 图片不参与指纹：og:image、截图这些 URL 要保持稳定，避免搜索引擎与分享缓存重复抓取。
// 指纹按 LF 归一后再算：仓库里存的是 LF，检出到本地可能变 CRLF，换个系统重新构建不该把四个
// 指纹全换一遍（那会让每次换机器构建都产生一次假改动）。
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

const VERSIONED_ASSETS = [
  "assets/css/site.css",
  "assets/css/client-panel.css",
  "assets/css/home-stage.css",
  "assets/css/who.css",
  "assets/css/pricing.css",
  "assets/css/guide.css",
  "assets/css/guide-film.css",
  "assets/js/guide-film.js",
  "assets/css/promo-film.css",
  "assets/css/why-stage.css",
  "assets/js/film-engine.js",
  "assets/js/film-stage.js",
  "assets/js/platform-chat.js",
  "assets/js/film-page-turn.js",
  "assets/js/freight-film.js",
  "assets/js/why-film.js",
  "assets/js/diff-film.js",
  "assets/js/pricing.js",
  "assets/js/demo-data.js",
  "assets/js/demo.js",
  "assets/js/demo-tour.js",
  "assets/js/client-panel.js",
  "assets/js/theme.js",
  "assets/js/copy.js",
];

const versioned = new Map();
for (const path of VERSIONED_ASSETS) {
  const content = (await readFile(path, "utf8")).replace(/\r\n/g, "\n");
  const digest = createHash("sha256").update(content).digest("hex").slice(0, 8);
  versioned.set(path, `${path}?v=${digest}`);
}

export function withAssetVersions(html) {
  let out = html;
  for (const [path, url] of versioned) out = out.split(path).join(url);
  return out;
}
