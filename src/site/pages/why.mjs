// why.html：用一段动画讲清「为什么需要话术管理软件」（GitHub issue #6：正文砍掉，换成动画）。
// issue #28：不再是带黑框、封面、进度条和声音的竖屏播放器，而是无框、无声、自动循环的舞台，直接长在页面背景上，
// 跟着网站白天 / 黑夜实时换色。画面 Canvas 现画（assets/js/why-film.js），舞台播放在 assets/js/film-stage.js，样式在 why-stage.css；
// issue #29：桌面（视口 ≥ 768px）是原生 16:9 宽屏构图，手机是 9:16 竖版；舞台下面只有一颗「下一步」按钮（去首页演示，issue #33）和一条去 diff.html 的链接。
// 不再受 32 秒配音短片的节奏限制：why-film.js 的 PACE 按幕放慢，每句字幕都停够读完；issue #33：第 15 秒以内讲到解法，一圈约 46 秒。
// diff.html、freight.html 用同一个舞台。
// 爬虫不执行 JS，所以动画讲的事在 noscript 里留一段原文，搜索引擎照样有正文可索引。
import { breadcrumb, ogImageUrl, seoHead } from "../seo.mjs";
import { pageUrl, siteData } from "../site-data.mjs";

const url = pageUrl("why.html");
const title = "为什么需要话术管理软件_多店铺话术统一更新 - 话术精灵";
const share =
  "开了很多家店的客服：平台自带的快捷短语按店铺存，改一句话术，20 家店就要改 20 次。一段动画讲清话术精灵的解法：话术只改一次，所有店铺都能用，节约时间，快速高效率。";

export const whyPage = {
  outputFile: "why.html",
  navLabel: "为什么",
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
      breadcrumb("为什么", url),
    ],
  }),
  main: `<div class="wrap">
  <section class="hero hero--slim">
    <p class="eyebrow">为什么</p>
    <h1>为什么客服团队需要一个<span class="hl">话术管理软件</span></h1>
  </section>

  <section class="section section--slim">
    <div class="why-stage" data-why-film></div>
    <noscript><p class="note">我们开了很多店：京东、天猫、拼多多、抖音，每个平台都有好几家店。平台自带快捷短语，可话术要经常优化——改一句，就得每家店都重新编辑一遍，工作量太大，而且完全没必要。所以我做了话术精灵，专门管理话术：话术只改一次，所有店铺都能用。节约时间，快速高效率。想用、想问，加我 ${siteData.authorWechat}。（动画是浏览器现场画出来的，需要执行 JavaScript。）</p></noscript>
    <div class="actions">
      <a class="btn btn--primary" href="index.html#demo">自己上手试一试</a>
    </div>
    <p class="section-more"><a class="text-link" href="diff.html">和别的话术软件有什么不同 →</a></p>
  </section>
</div>`,
  bodyEnd: `<script src="assets/js/film-engine.js" defer></script>
<script src="assets/js/film-stage.js" defer></script>
<script src="assets/js/platform-chat.js" defer></script>
<script src="assets/js/client-panel.js" defer></script>
<script src="assets/js/why-film.js" defer></script>`,
};
