// 主按钮：电脑上是「下载 Windows 版」，手机上换成「复制网址，到电脑打开」（安装包是 Windows 的，手机下了也装不了）。
// 两颗都写进静态 HTML，由 site.css 按屏幕与触屏挑一颗显示；复制由 assets/js/copy.js 接管，没有 JS 时它就是一条普通链接，长按也能复制。
import { siteData } from "./site-data.mjs";

const siteHost = new URL(siteData.siteUrl).host;

export function primaryCta(label = "下载 Windows 版") {
  return `<a class="btn btn--primary cta-pc" href="${siteData.downloadUrl}" target="_blank" rel="noopener">${label}</a>
      <a class="btn btn--primary cta-phone" href="${siteData.siteUrl}" data-copy="${siteData.siteUrl}" data-copy-done="网址已复制，到电脑浏览器里粘贴打开" data-copy-fail="没复制上，网址是 ${siteHost}">复制网址，到电脑打开</a>`;
}
