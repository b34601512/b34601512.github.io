// freight.html：循环动画「补运费登记案例」（知识分享第一期，剧本见 GitHub issue #4）。
// 和 diff.html 同一种整页（film-page.mjs + film-stage.js + why-stage.css，issue #33）：无框、无声、自动循环、跟主题换色，桌面 16:9、手机 9:16；
// 画面 Canvas 现画（assets/js/freight-film.js），话术精灵用 client-panel.js 的画布版，平台窗口用 platform-chat.js。
// 「客服经验分享」系列的第一期：登记在 src/site/experience.mjs 的 episodes 里，由那里进页面清单、导航与 sitemap。
import { primaryCta } from "../cta.mjs";
import { backToListing, experienceListing } from "../experience-series.mjs";
import { filmPage } from "../film-page.mjs";
import { breadcrumb, seoHead } from "../seo.mjs";
import { pageUrl } from "../site-data.mjs";

const url = pageUrl("freight.html");
const title = "补运费登记案例_客服话术实战分享 - 话术精灵";
const share =
  "客服知识分享第一期：顾客要退运费，客服问一句、顾客等一阵才回，整个流程花费非常长；一条话术一次问齐收款方式、姓名和截图，再把顾客的追问一条条补进话术，从此顾客一次性回「好的谢谢」。";

// 和 assets/js/freight-film.js 的 chapters 一一对应
const CHAPTERS = ["没有话术时", "一次问齐", "追问补进话术", "双击发出去", "一窗接一窗"];

export const freightPage = {
  outputFile: "freight.html",
  styles: ["assets/css/why-stage.css"],
  head: seoHead({
    title,
    description: share,
    url,
    jsonLd: [
      { "@type": "WebPage", name: title, url, inLanguage: "zh-CN" },
      breadcrumb("补运费登记案例", url, [{ name: experienceListing.name, url: pageUrl(experienceListing.outputFile) }]),
    ],
  }),
  main: filmPage({
    above: backToListing,
    heading: `补运费登记<span class="hl">案例</span>`,
    chapters: CHAPTERS,
    stage: `<div class="why-stage" data-freight-film></div>
  <noscript><p class="note">${share}（动画是浏览器现场画出来的，需要执行 JavaScript。）</p></noscript>`,
    actions: `${primaryCta()}
    <a class="btn btn--ghost" href="who.html">加微信聊聊</a>`,
  }),
  bodyEnd: `<script src="assets/js/film-stage.js" defer></script>
<script src="assets/js/platform-chat.js" defer></script>
<script src="assets/js/client-panel.js" defer></script>
<script src="assets/js/freight-film.js" defer></script>`,
};
