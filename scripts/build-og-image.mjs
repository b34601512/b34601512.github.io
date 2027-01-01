// 生成微信 / QQ 分享用的站点缩略图 assets/og.png（1200×630）：白纸、手绘墨线、首页那句 H1 和小精灵。
//   CHROME=/path/to/chrome node scripts/build-og-image.mjs
// 只用 Node 自带模块：用 Chrome 的远程调试协议把下面这张 HTML 画出来截图。改了 H1 或小精灵后重跑一次。
// 中文字体用本机的（Windows 微软雅黑、苹果苹方、Linux 思源黑体）；H1 取自 H1_LINES，tests/og-image.test.mjs 会核对它和首页一致。
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const H1_LINES = ["话术改一次，", "所有店铺都能用"];
const root = resolve(import.meta.dirname, "..");
const INK = "#2a1a12";
const ORANGE = "#ff8a4e";

// 手绘感：每个方框画两笔，第二笔略微错开，和网站的墨线外框一样
function sketch(x, y, w, h, fill = "#fff") {
  const d = (o) =>
    `M${x + 5 + o} ${y + 2 - o} Q${x + w / 2} ${y - 2 + o * 2} ${x + w - 5} ${y + 1 + o} Q${x + w + 1} ${y + 2} ${x + w - o} ${y + 8} Q${x + w + 2 - o} ${y + h / 2} ${x + w - 1 + o} ${y + h - 7} Q${x + w} ${y + h} ${x + w - 8} ${y + h - o} Q${x + w / 2} ${y + h + 2 - o * 2} ${x + 7} ${y + h - 1 + o} Q${x - 1} ${y + h} ${x + o} ${y + h - 8} Q${x - 2 + o} ${y + h / 2} ${x + 1 - o} ${y + 8} Q${x} ${y + 1} ${x + 5 + o} ${y + 2 - o}Z`;
  return `<path d="${d(0)}" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="${d(2)}" fill="none" stroke="${INK}" stroke-width="1.4" opacity=".45"/>`;
}

// 一张写着 24 的纸片，三条线送到三家店：同一句话，每家店都是新的
function art() {
  const shops = [96, 262, 428];
  const shop = (y) => `<g>${sketch(930, y, 190, 112)}
    <path d="M931 ${y + 30} Q1025 ${y + 27} 1119 ${y + 30}" stroke="${INK}" stroke-width="2.4" fill="none"/>
    <circle cx="948" cy="${y + 16}" r="4" fill="${INK}"/><circle cx="964" cy="${y + 16}" r="4" fill="${INK}"/>
    <rect x="952" y="${y + 48}" width="146" height="42" rx="10" fill="${ORANGE}" stroke="${INK}" stroke-width="2.4"/>
    <text x="1025" y="${y + 77}" text-anchor="middle" font-size="22" font-weight="700">24 小时内发</text></g>`;
  const line = (y) => `<path d="M846 318 C886 318 884 ${y + 56} 922 ${y + 56}" stroke="#d9531e" stroke-width="3.4" stroke-dasharray="9 8" stroke-linecap="round" fill="none"/>`;
  return `<svg viewBox="0 0 1200 630" width="1200" height="630" fill="${INK}">
    ${shops.map(line).join("")}
    <g transform="rotate(-2 742 318)">${sketch(640, 262, 204, 112, "#fff3e7")}
      <text x="664" y="304" font-size="24" font-weight="700">发货时间</text>
      <text x="664" y="350" font-size="32" font-weight="800"><tspan opacity=".5" font-size="26">48</tspan><tspan dx="12" fill="#b43a0a">24</tspan><tspan font-size="24" dx="6">小时内</tspan></text>
      <path d="M660 342 Q678 336 698 340" stroke="#d93829" stroke-width="4" stroke-linecap="round" fill="none"/>
    </g>
    ${shops.map(shop).join("")}
  </svg>`;
}

const html = (logo) => `<!doctype html><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;background:#fff;color:${INK};font-family:"HarmonyOS Sans SC","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif}
svg{position:absolute;inset:0}
.copy{position:absolute;left:76px;top:0;height:630px;display:flex;flex-direction:column;justify-content:center}
.brand{display:flex;align-items:center;gap:20px;font-size:34px;font-weight:800}
.brand img{height:100px}
h1{margin:30px 0 34px;font-size:72px;line-height:1.25;font-weight:900;white-space:nowrap}
.hl{background:linear-gradient(transparent 68%,#ffc9a8 68%,#ffc9a8 94%,transparent 94%)}
p{font-size:28px;font-weight:600;color:#68605a}
</style><div class="copy"><div class="brand"><img src="${logo}" alt="">话术精灵 SoftTalk</div>
<h1>${H1_LINES[0]}<br><span class="hl">${H1_LINES[1]}</span></h1><p>luyao2089.cc</p></div>${art()}`;

async function main() {
  const { CHROME } = process.env;
  if (!CHROME) throw new Error("请用环境变量 CHROME 指定 Chrome / Chromium 的可执行文件路径");
  const logo = `data:image/png;base64,${(await readFile(join(root, "assets/logo.png"))).toString("base64")}`;
  const port = 9300 + Math.floor(Math.random() * 500);
  const chrome = spawn(CHROME, ["--headless=new", "--no-sandbox", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "og-"))}`, "about:blank"], { stdio: "ignore" });
  try {
    let targets;
    for (let i = 0; i < 80 && !targets; i++) {
      targets = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).catch(() => new Promise((done) => setTimeout(done, 250)));
    }
    if (!targets) throw new Error("连不上 Chrome 的远程调试端口");
    const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
    await new Promise((done) => (ws.onopen = done));
    let id = 0;
    const pending = new Map();
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      pending.get(msg.id)?.(msg.result);
      pending.delete(msg.id);
    };
    const send = (method, params = {}) => new Promise((done) => { pending.set(++id, done); ws.send(JSON.stringify({ id, method, params })); });
    await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
    const { frameTree } = await send("Page.getFrameTree");
    await send("Page.setDocumentContent", { frameId: frameTree.frame.id, html: html(logo) });
    await send("Runtime.evaluate", { expression: "Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())])", awaitPromise: true });
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    const png = Buffer.from(data, "base64");
    await writeFile(join(root, "assets/og.png"), png);
    console.log(`og.png: 1200×630, ${(png.length / 1024).toFixed(1)} KB`);
    ws.close();
  } finally {
    chrome.kill();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) await main();
