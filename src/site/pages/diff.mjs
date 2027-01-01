// diff.html：「有什么不同」的动画页已撤下（issue #35）——首页工作台能直接上手，不用再另放一段动画解释。旧地址还在外面流传，留一张马上跳去首页的页面。
// 和 guide.mjs 同一种跳转：meta refresh，canonical 指向首页，不进导航和 sitemap。
import { siteData } from "../site-data.mjs";

export const diffPage = {
  outputFile: "diff.html",
  navUnder: "index.html",
  head: `<meta http-equiv="refresh" content="0; url=index.html" />
<title>有什么不同 - 话术精灵 SoftTalk</title>
<link rel="canonical" href="${siteData.siteUrl}" />`,
  main: `<div class="wrap">
  <section class="hero">
    <p class="lead">这一页并进了 <a class="text-link" href="index.html">首页</a>，打开就能自己试。</p>
  </section>
</div>`,
};
