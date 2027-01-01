// contact.html：联系方式已并进「我是谁」（issue #33）。旧地址还在外面流传，留一张马上跳过去的页面。
// GitHub Pages 做不了服务器跳转，所以用 meta refresh；canonical 指向新地址，不进 sitemap。
import { pageUrl } from "../site-data.mjs";

export const contactPage = {
  outputFile: "contact.html",
  navUnder: "who.html",
  head: `<meta http-equiv="refresh" content="0; url=who.html" />
<title>我是谁 - 话术精灵 SoftTalk</title>
<link rel="canonical" href="${pageUrl("who.html")}" />`,
  main: `<div class="wrap">
  <section class="hero">
    <p class="lead">联系方式搬到了 <a class="text-link" href="who.html">我是谁</a>。</p>
  </section>
</div>`,
};
