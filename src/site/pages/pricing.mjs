// pricing.html 的页面专属内容。公共结构由 layout 生成，公共信息由 site-data 提供。
import { primaryCta } from "../cta.mjs";
import { breadcrumb, seoHead } from "../seo.mjs";
import { pageUrl, siteData } from "../site-data.mjs";

const url = pageUrl("pricing.html");
const title = "客服话术软件多少钱_话术软件价格 - 话术精灵";
const share =
  "本地使用永久免费；云端按「工号」付费：1 年 48 元、2 年 78 元、3 年 98 元、100 年 168 元，含云同步、工号协作与云附件，注册团队账号赠送 1 个月会员。";

const plans = [
  { term: "1 年", years: 1, price: "48" },
  { term: "2 年", years: 2, price: "78" },
  { term: "3 年", years: 3, price: "98" },
  { term: "100 年", years: 100, price: "168", pick: true },
];

// 小字只放算得出来的事实：折合每月多少钱，由价格和年限现算，改价时不会对不上。
function monthlyNote(plan) {
  const text = String(Number((Number(plan.price) / (plan.years * 12)).toFixed(2)));
  return `折合每月约 ${text} 元${plan.years >= 100 ? "<br />一次开通不再续费" : ""}`;
}

// 一张手绘的票：两侧有缺口、中间一道撕线，底下压着另一张的边。整张都能点，点了就复制微信。
const TICKET =
  "M14 5C70 3 160 7 226 4Q235 5 235 14C237 80 233 140 235 205C223 206 223 226 235 227C236 245 234 265 235 285Q235 295 226 295C160 297 80 293 14 296Q5 295 5 286C3 265 6 245 5 227C17 226 17 206 5 205C6 140 3 80 5 14Q5 5 14 5Z";
const ticket = (plan) => `<li>
        <button class="ticket${plan.pick ? " ticket--pick" : ""}" type="button" data-copy="${siteData.authorWechat}" data-copy-done="已复制微信 ${siteData.authorWechat}，加我开通 ${plan.term}">
          <svg class="ticket-art" viewBox="0 0 240 300" aria-hidden="true"><path class="ticket-under" d="${TICKET}" transform="translate(4 5)" /><path class="ticket-paper" d="${TICKET}" /><path class="ticket-tear" d="M24 216C80 214 160 218 217 216" /></svg>
          <span class="ticket-term">${plan.term}</span>${plan.pick ? '\n          <span class="ticket-flag">推荐</span>' : ""}
          <span class="ticket-price"><b>${plan.price}</b> 元 / 工号</span>
          <span class="ticket-note">${monthlyNote(plan)}</span>
          <span class="ticket-stub">复制微信开通</span>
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
    <div class="copy-rows ink">
      <button class="copy-row" type="button" data-copy="${siteData.authorWechat}">
        <span class="copy-label">加微信开通</span>
        <span class="copy-value">${siteData.authorWechat}</span>
        <span class="copy-hint">点击复制</span>
      </button>
    </div>
    <p class="note">注册团队账号赠送 1 个月会员，之后可用礼品卡充值。</p>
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
    <div class="actions">
      ${primaryCta("下载体验")}
    </div>
    <p class="section-more"><a class="text-link" href="why.html">为什么需要话术管理软件 →</a></p>
  </section>
</div>`,
  bodyEnd: `<script src="assets/js/pricing.js" defer></script>`,
};
