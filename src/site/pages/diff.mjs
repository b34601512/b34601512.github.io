// diff.html：用一段动画讲清「话术精灵跟普通话术软件有什么不同」（GitHub issue #7）。
// 两点不同：0–9 十套 × 团队/个人/离线三类 = 默认 30 套话术分开存，还能再加（每类上限 99 套，客户端 PHRASE_SET_LIMIT_PER_SCOPE）；能连本机 AI 助手一起整理、调用话术。
// 画面 Canvas 现画（assets/js/diff-film.js），铺满导航下面整屏的无框舞台（film-stage.js + why-stage.css + film-page.mjs，issue #33）：自动循环、无声、跟主题换色，桌面 16:9、手机 9:16，顶上的章节按钮是真的 HTML。
// 爬虫不执行 JS，所以动画讲的事在 noscript 里留一段原文，搜索引擎照样有正文可索引。
import { filmPage } from "../film-page.mjs";
import { primaryCta } from "../cta.mjs";
import { breadcrumb, ogImageUrl, seoHead } from "../seo.mjs";
import { pageUrl, siteData } from "../site-data.mjs";

const url = pageUrl("diff.html");
const title = "话术软件有什么不同_默认30套话术与AI协作 - 话术精灵";
const share =
  "话术上千条，找一句翻半天？话术精灵把团队、个人、离线话术默认各分 0–9 十套，默认 30 套、还能再加，按数字切套，一下就找到；还能连本机 AI 助手优化、新增、整理话术。";

// 和 assets/js/diff-film.js 的 CHAPTERS 一一对应
const CHAPTERS = ["找一句翻半天", "按数字切套", "和 AI 一起用", "共用一套话术"];

export const diffPage = {
  outputFile: "diff.html",
  navLabel: "有什么不同",
  styles: ["assets/css/why-stage.css"],
  head: seoHead({
    title,
    description: share,
    url,
    jsonLd: [
      {
        "@type": "WebPage",
        name: title,
        url,
        inLanguage: "zh-CN",
        description: share,
        isPartOf: { "@type": "WebSite", name: siteData.siteName, url: siteData.siteUrl },
        primaryImageOfPage: { "@type": "ImageObject", url: ogImageUrl },
      },
      breadcrumb("有什么不同", url),
    ],
  }),
  main: filmPage({
    heading: `同样是话术软件，<span class="hl">话术精灵</span>有什么不同`,
    chapters: CHAPTERS,
    stage: `<div class="why-stage" data-diff-film></div>
  <noscript><p class="note">话术上千条，找一句翻半天？普通话术软件把所有话术挤在一套里，一级分类越堆越多，售前、售后、图片、文件全混着。话术精灵不一样：第一，团队话术、个人话术、离线话术默认各有 0–9 十套，默认 30 套，还能再加，分开存，售前一套、售后一套、图片一套、文件一套，每套只有自己的分类，按数字切套，一下就找到。第二，普通话术软件只能人用，话术精灵还能在设置里「连接 AI」，让本机 AI 助手（如 Claude Code、Codex）帮你优化、新增、整理话术，或从话术精灵里调话术来回答；删除和导入仍要你在客户端批准。人和 AI 共用一套话术。节约时间，快速高效率。想用、想问，加我 ${siteData.authorWechat}。（动画是浏览器现场画出来的，需要执行 JavaScript。）</p></noscript>`,
    actions: `${primaryCta()}
    <a class="btn btn--ghost" href="index.html#demo">自己上手试一试</a>`,
  }),
  bodyEnd: `<script src="assets/js/film-engine.js" defer></script>
<script src="assets/js/film-stage.js" defer></script>
<script src="assets/js/platform-chat.js" defer></script>
<script src="assets/js/client-panel.js" defer></script>
<script src="assets/js/diff-film.js" defer></script>`,
};
