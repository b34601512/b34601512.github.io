// pricing.html 的页面专属内容。公共结构由 layout 生成，公共信息由 site-data 提供。
import { breadcrumb, seoHead } from "../seo.mjs";
import { pageUrl, siteData } from "../site-data.mjs";

const url = pageUrl("pricing.html");
const title = "客服话术软件多少钱_话术软件价格 - 话术精灵";
const share =
  "本地使用永久免费；云端按「工号」付费：1 年 48 元、2 年 78 元、3 年 98 元、100 年 168 元，含云同步、工号协作与云附件，注册团队账号赠送 1 个月会员。";

const plans = [
  { term: "1 年", card: " 1 年卡", years: 1, price: "48" },
  { term: "2 年", card: " 2 年卡", years: 2, price: "78" },
  { term: "3 年", card: " 3 年卡", years: 3, price: "98" },
  { term: "100 年", card: "永久卡", years: 100, price: "168", pick: true },
];

// 点哪张票就复制哪一句，到微信里粘贴就能发（作者定的原话，issue #33）。
const phrase = (plan) => `你好，我想开通话术精灵${plan.card}（${plan.price}元/工号）`;
const picked = plans.find((plan) => plan.pick);

// 小字只放算得出来的事实：折合每月多少钱，由价格和年限现算，改价时不会对不上。
function monthlyNote(plan) {
  const text = String(Number((Number(plan.price) / (plan.years * 12)).toFixed(2)));
  return `折合每月约 ${text} 元${plan.years >= 100 ? "<br />一次开通不再续费" : ""}`;
}

// 一张手绘的票：两侧有缺口、中间一道撕线，底下压着另一张的边。整张都能点，点了就复制那一句开通的话。
const TICKET =
  "M14 5C70 3 160 7 226 4Q235 5 235 14C237 80 233 140 235 205C223 206 223 226 235 227C236 245 234 265 235 285Q235 295 226 295C160 297 80 293 14 296Q5 295 5 286C3 265 6 245 5 227C17 226 17 206 5 205C6 140 3 80 5 14Q5 5 14 5Z";
const ticket = (plan) => `<li>
        <button class="ticket${plan.pick ? " ticket--pick" : ""}" type="button" data-copy="${phrase(plan)}" data-copy-done="已复制，到微信里粘贴发给我">
          <svg class="ticket-art" viewBox="0 0 240 300" aria-hidden="true"><path class="ticket-under" d="${TICKET}" transform="translate(4 5)" /><path class="ticket-paper" d="${TICKET}" /><path class="ticket-tear" d="M24 216C80 214 160 218 217 216" /></svg>
          <span class="ticket-term">${plan.term}</span>${plan.pick ? '\n          <span class="ticket-flag">推荐</span>' : ""}
          <span class="ticket-price"><b>${plan.price}</b> 元 / 工号</span>
          <span class="ticket-note">${monthlyNote(plan)}</span>
          <span class="ticket-stub"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 5.3C8 5 11 5.1 13.4 5.2L13.3 13.5C10.7 13.7 8 13.6 5.4 13.5Z" /><path d="M10.6 5V2.5C8 2.3 5.2 2.4 2.6 2.5L2.7 10.7H5.3" /></svg>点一下，复制话术</span>
        </button>
      </li>`;

// 云端三件事各一张会动的小画（动作在 pricing.css 的 .act--play 下面，由 pricing.js 加上；静态就是演完的样子）。
// 画里看不见的细节写在 aria-label 里，读屏和搜索引擎读得到原话。
const pc = (x, body) =>
  `<g transform="translate(${x} 56)"><path class="act-paper" d="M2 3C26 1 52 4 74 2L75 46C50 48 26 45 3 47Z" /><path d="M31 47 29 57M46 47 48 57M20 58C32 57 46 59 57 58" />${body}</g>`;
const CLOUD = `<path class="act-paper act-cloud" d="M100 43C87 43 86 28 98 27 98 14 116 10 121 20 131 13 143 20 140 29 152 31 150 43 139 43Z" />`;
const picture = (cls) =>
  `<g class="${cls}"><path class="act-paper" d="M0 1C8 0 18 1 26 0L27 22C18 23 8 22 1 23Z" /><path class="act-fill" d="M3 20 10 10 15 15 19 11 24 20Z" /></g>`;
const file = (cls) =>
  `<g class="${cls}"><path class="act-paper" d="M1 0 14 1 21 8 20 27C14 28 7 27 0 27Z" /><path d="M14 1V8H21" /><path class="act-mark" d="M5 15H15" /><path d="M5 21H13" /></g>`;
const person = (x, y, cls = "") =>
  `<g transform="translate(${x} ${y})"><g${cls ? ` class="${cls}"` : ""}><path class="act-paper" d="M0 31C0 13 26 13 26 31Z" /><circle class="act-paper" cx="13" cy="9" r="8" /></g></g>`;

const cloud = [
  {
    name: "云同步",
    text: "团队话术与个人话术在多台电脑之间同步，一处修改，其他电脑自动更新。",
    art: `<path class="act-way" d="M46 52C48 36 64 30 84 32M156 32C176 30 192 36 194 52" />${CLOUD}${pc(8, `<path class="act-line" d="M12 14H52M12 36H42" /><path class="act-mark act-edit" d="M12 25H60" />`)}${pc(156, `<path class="act-line" d="M12 14H52M12 36H42" /><path class="act-mark act-arrive" d="M12 25H60" />`)}<circle class="act-dot" cx="194" cy="52" r="4.5" />`,
  },
  {
    name: "工号协作",
    text: "一个账号就是一个团队：可创建多个工号，分超级管理员和只读工号，团队话术与个人话术两栏权限分开设置。",
    art: `<path class="act-way" d="M150 50C160 40 168 34 178 32M150 72C160 82 168 86 178 88" />${person(14, 42)}<path class="act-fill" d="M18 43 16 32 23 37 27 30 31 37 38 32 36 43Z" /><text class="act-text" x="27" y="90">超级管理员</text><path class="act-paper" d="M76 20C100 18 126 21 148 19L149 104C124 106 100 103 77 105Z" /><path class="act-line" d="M89 38H134M89 54H126M89 88H118" /><path class="act-mark act-edit" d="M89 71H134" /><path class="act-fill act-pen" d="M134 71 137 62 153 46 160 53 144 69Z" />${person(184, 10, "act-seat")}<text class="act-text" x="197" y="55">只读工号</text>${person(184, 68, "act-seat act-seat--late")}<text class="act-text" x="197" y="113">只读工号</text>`,
  },
  {
    name: "云附件",
    text: "一条话术最多带 9 张图片、9 个附件（PDF、表格等）；附件存云端，多台电脑都能下载（含共享空间与下载流量）。",
    art: `<path class="act-way" d="M62 48C66 36 76 32 86 32M156 32C176 30 192 36 194 52" />${CLOUD}<path class="act-paper" d="M10 46C28 44 46 47 62 45L63 112C46 114 28 111 11 113Z" /><path class="act-line" d="M20 58H46M20 68H52" /><path d="M52 52V40C52 33 43 33 43 40V55C43 59 48 59 48 55V43" /><g transform="translate(17 78)">${picture("act-item")}</g><g transform="translate(47 77) scale(.62)">${file("act-item")}</g><text class="act-text" x="27" y="125">图片 ×9</text><text class="act-text" x="72" y="125">附件 ×9</text>${pc(156, `<g transform="translate(10 13)">${picture("act-drop")}</g><g transform="translate(45 11)">${file("act-drop act-drop--late")}</g>`)}`,
  },
];

// 付费会员 vs 免费版（issue #45）：四行都是作者定的原话，一个字都不要改，也不要加行、加脚注。
const YES = `<svg class="versus-yes" viewBox="0 0 36 32" role="img" aria-label="支持"><path d="M5 17.5C8 19.5 11 23 13.2 27.2C17.5 17.5 23.5 9.5 32 4.2" /><path class="versus-again" d="M7.6 17.2C10 19 12 21.4 13.6 24.2C18 15.6 23 9.8 29 5.2" /></svg>`;
const NO = `<svg class="versus-no" viewBox="0 0 36 32" role="img" aria-label="不支持"><path d="M10.5 8.2C15 12.6 20.4 18.4 26 24.4M25.6 7.6C20.6 12.4 15.4 18.6 10 24.8" /></svg>`;
// 「付费会员」头上歪戴的一顶小王冠：橙色填得比墨线偏一点，像先涂色后勾线；纯装饰，读屏不念。
const CROWN = `<svg class="versus-crown" viewBox="0 0 48 40" aria-hidden="true"><path class="versus-crown-fill" d="M9 34.5 5.6 14.6 16.2 22.4 24.6 7.6 32.4 22 43.6 13.6 40.4 34.8C30 36.6 19 36.4 9 34.5Z" /><path d="M8.2 33.4C7.4 26.8 6 20.4 4.4 13.8C8 17 11.6 19.6 15.4 21.6C18.6 17 21.2 12.2 23.6 7C26.2 12 28.8 16.8 32 21.2C36 19.2 39.6 16.4 43.2 13C41.8 19.8 40.6 26.4 40 33.2C29.6 35.4 18.6 35.6 8.2 33.4Z" /><path d="M8.4 28.2C18.8 30.2 29.8 30 40.4 27.8" /><path class="versus-crown-gem" d="M4.2 13.6C.8 13.4 1 8.6 4.2 8.6C7.6 8.8 7.4 13.6 4.2 13.6ZM23.4 6.8C19.8 6.6 20 1.6 23.6 1.6C27.2 1.8 27 6.8 23.4 6.8ZM43.6 12.8C40.2 12.6 40.4 7.8 43.8 7.8C47.2 8 47 12.8 43.6 12.8Z" /><path class="versus-again" d="M7 35.4C18 37.6 30 37.4 41.4 34.8M31 25.8 33.4 22.8M34 25.6 37.4 21.4M36.8 25.4 39.4 22.2" /></svg>`;
const versus = [
  { name: "话术共享", note: "（主管新增话术，客服立即共享使用）", paid: YES, free: NO },
  { name: "云同步", note: "（在公司修改的话术，回到家里照样使用）", paid: YES, free: NO },
  { name: "离线使用", note: "（话术保存在本机）", paid: YES, free: YES },
  { name: "适合人群", paid: "团队 / 多电脑个人", free: "个人使用" },
];

// 行与行之间一笔画过去的墨线，每条的起伏都不一样；挂在每行的第一格里，横贯整张表。
const WAVES = [
  "M2 5C70 2 130 8 214 5S372 2 468 6 640 8 742 4 900 3 998 6",
  "M4 6C96 8 168 3 262 4S430 8 540 5 716 2 812 5 930 7 995 4",
  "M1 4C84 3 150 7 246 6S410 2 502 4 668 8 770 6 918 3 999 5",
  "M5 5C76 8 176 6 250 3S424 4 522 7 690 5 786 3 926 6 996 5",
];
const wave = (index) =>
  `<svg class="versus-rule" viewBox="0 0 1000 10" preserveAspectRatio="none" aria-hidden="true"><path d="${WAVES[index]}" /></svg>`;
const versusRow = (row, index) => `<tr>
            <th scope="row">${row.name}${row.note ? `<br /><span class="versus-note">${row.note}</span>` : ""}${index < versus.length - 1 ? wave(index + 1) : ""}</th>
            <td>${row.paid}</td>
            <td>${row.free}</td>
          </tr>`;

export const pricingPage = {
  outputFile: "pricing.html",
  navLabel: "定价",
  styles: ["assets/css/pricing.css"],
  head: seoHead({
    title,
    description: share,
    url,
    jsonLd: [
      breadcrumb("定价", url),
      {
        "@type": "SoftwareApplication",
        name: siteData.siteName,
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "客服话术软件",
        operatingSystem: "Windows",
        inLanguage: "zh-CN",
        url: siteData.siteUrl,
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "CNY",
          lowPrice: plans[0].price,
          highPrice: plans.at(-1).price,
          offerCount: String(plans.length),
        },
      },
    ],
  }),
  main: `<div class="wrap">
  <section class="hero hero--slim">
    <p class="eyebrow">定价</p>
    <h1>本地永久免费<br />云端按工号付费</h1>
  </section>

  <section class="section section--slim">
    <h2>云端协作价格</h2>
    <ul class="tickets">
      ${plans.map(ticket).join("\n      ")}
    </ul>
    <div class="paste" id="paste">
      <div>
        <p class="paste-state" id="paste-state" aria-live="polite">点一张票，就复制这句话：</p>
        <p class="paste-phrase" id="paste-phrase">${phrase(picked)}</p>
        <div class="copy-rows ink">
          <button class="copy-row" type="button" data-copy="${siteData.authorWechat}">
            <span class="copy-label">加微信开通</span>
            <span class="copy-value">${siteData.authorWechat}</span>
            <span class="copy-hint">点击复制</span>
          </button>
        </div>
      </div>
      <div class="wechat" aria-hidden="true">
        <div class="wechat-head">${siteData.authorWechat}</div>
        <div class="wechat-log"></div>
        <div class="wechat-box">
          <div class="wechat-tools"><svg viewBox="0 0 84 16"><circle cx="8" cy="8" r="5.5" /><path d="M5.5 9.5C7 11.2 9 11.2 10.5 9.5M29 4H34L35.5 5.5H41V12.5H29ZM55 3 63 12M63 3 55 12M72 4H82V10.5H77L74.5 13V10.5H72Z" /></svg></div>
          <p class="wechat-text"><span id="paste-text">${phrase(picked)}</span><i class="wechat-caret"></i></p>
          <kbd class="wechat-key">Ctrl + V</kbd>
          <span class="wechat-send">发送</span>
        </div>
      </div>
    </div>
    <p class="note">注册团队账号赠送 1 个月会员，之后可用礼品卡充值。</p>
  </section>

  <section class="section">
    <h2 id="versus-title">付费会员 vs 免费版</h2>
    <div class="versus">
      <svg class="versus-paid" viewBox="0 0 200 400" preserveAspectRatio="none" aria-hidden="true"><path class="versus-tint" d="M12 7C66 3 134 9 190 5Q198 6 197 16C194 120 199 270 196 386Q196 396 186 396C130 393 70 399 13 395Q4 395 5 384C8 270 3 130 6 17Q5 8 12 7Z" /><path d="M11 3C70 5 130 1 187 4Q196 4 196 14C199 130 194 280 197 384Q197 395 187 394C128 398 66 393 12 397Q3 396 3 386C1 262 6 132 3 15Q3 4 11 3Z" /><path class="versus-again" d="M16 6C76 1 126 7 182 2M199 22C195 150 200 250 194 378M180 397C120 394 72 399 20 394" /></svg>
      <table class="versus-table" aria-labelledby="versus-title">
        <thead>
          <tr>
            <th scope="col">项目${wave(0)}</th>
            <th scope="col"><span class="versus-member">${CROWN}付费会员</span></th>
            <th scope="col">免费版</th>
          </tr>
        </thead>
        <tbody>
          ${versus.map(versusRow).join("\n          ")}
        </tbody>
      </table>
    </div>
  </section>

  <section class="section">
    <h2>云端包含</h2>
    <div class="acts">
      ${cloud
        .map(
          (item) => `<figure data-act>
        <svg class="act-art" viewBox="0 0 240 130" role="img" aria-label="${item.text}">${item.art}</svg>
        <figcaption class="act-name"><h3>${item.name}</h3><button class="ctl-btn" type="button" aria-label="播放动画：${item.name}" hidden><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.2v9.6L12.6 8Z" /></svg></button></figcaption>
      </figure>`,
        )
        .join("\n      ")}
    </div>
  </section>
</div>`,
  bodyEnd: `<script src="assets/js/pricing.js" defer></script>`,
};
