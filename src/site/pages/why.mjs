// why.html：用一段动画讲清「为什么需要话术管理软件」（GitHub issue #6：正文砍掉，换成动画）。
// issue #28：不再是带黑框、封面、进度条和声音的竖屏播放器，而是无框、无声、自动循环的舞台，直接长在页面背景上，
// 跟着网站白天 / 黑夜实时换色。画面 Canvas 现画（assets/js/why-film.js），舞台播放在 assets/js/film-stage.js，样式在 why-stage.css；
// freight / diff 仍用 film-engine.js + promo-film.css 的竖屏播放器。9:16 带声音的 MP4 照旧由 tools/export-films.mjs 出。
// 爬虫不执行 JS，所以动画讲的事在 noscript 里留一段原文，搜索引擎照样有正文可索引。
import { breadcrumb, ogImageUrl, seoHead } from "../seo.mjs";
import { pageUrl, siteData } from "../site-data.mjs";

const url = pageUrl("why.html");
const title = "为什么需要话术管理软件_多店铺话术统一更新 - 话术精灵";
const share =
  "开了很多家店的客服：平台自带的快捷短语按店铺存，改一句话术，20 家店就要改 20 次。一段动画讲清话术精灵的解法：话术只改一次，所有店铺都能用，节约时间，快速高效率。";

export const whyPage = {
  outputFile: "why.html",
  navLabel: "解决什么问题",
  navGroup: "了解",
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
      breadcrumb("解决什么问题", url),
    ],
  }),
  main: `<div class="wrap">
  <section class="hero">
    <p class="eyebrow">解决什么问题</p>
    <h1>为什么客服团队需要一个<span class="hl">话术管理软件</span></h1>
  </section>

  <section class="section">
    <div class="why-stage" data-why-film></div>
    <noscript><p class="note">我们开了很多店：京东、天猫、拼多多、抖音，每个平台都有好几家店。平台自带快捷短语，可话术要经常优化——改一句，就得每家店都重新编辑一遍，工作量太大，而且完全没必要。所以我做了话术精灵，专门管理话术：话术只改一次，所有店铺都能用。节约时间，快速高效率。想用、想问，加我 ${siteData.authorWechat}。（动画是浏览器现场画出来的，需要执行 JavaScript。）</p></noscript>
    <div class="actions">
      <a class="btn btn--primary" href="${siteData.downloadUrl}" target="_blank" rel="noopener">下载 Windows 版</a>
      <a class="btn btn--ghost" href="index.html#demo">先看演示</a>
      <a class="btn btn--ghost" href="pricing.html">价格</a>
    </div>
  </section>
</div>`,
  bodyEnd: `<script src="assets/js/film-engine.js" defer></script>
<script src="assets/js/film-stage.js" defer></script>
<script src="assets/js/platform-chat.js" defer></script>
<script src="assets/js/film-page-turn.js" defer></script>
<script src="assets/js/why-film.js" defer></script>`,
};
