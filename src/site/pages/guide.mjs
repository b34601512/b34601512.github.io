// guide.html：「怎么用」已并进首页工作台（issue #33）——四个场景按钮点一下就演、动手就接管。旧地址还在外面流传，留一张马上跳过去的页面。
// 和 contact.mjs 同一种跳转：meta refresh，canonical 指向新地址，不进导航和 sitemap。
import { siteData } from "../site-data.mjs";

export const guidePage = {
  outputFile: "guide.html",
  navUnder: "index.html",
  head: `<meta http-equiv="refresh" content="0; url=index.html#demo" />
<title>怎么用 - 话术精灵 SoftTalk</title>
<link rel="canonical" href="${siteData.siteUrl}" />`,
  main: `<div class="wrap">
  <section class="hero">
    <p class="lead">操作演示搬到了 <a class="text-link" href="index.html#demo">首页</a>，点一下就能自己试。</p>
  </section>
</div>`,
};
