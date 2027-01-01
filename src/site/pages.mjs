// 全站页面清单：顺序就是导航顺序与 sitemap 优先级顺序。构建与自检都只从这里取。
import { contactPage } from "./pages/contact.mjs";
import { diffPage } from "./pages/diff.mjs";
import { episodePages } from "./experience.mjs";
import { experiencePage } from "./pages/experience.mjs";
import { guidePage } from "./pages/guide.mjs";
import { indexPage } from "./pages/index.mjs";
import { notFoundPage } from "./pages/not-found.mjs";
import { pricingPage } from "./pages/pricing.mjs";
import { whyPage } from "./pages/why.mjs";
import { whoPage } from "./pages/who.mjs";

// 带 navUnder 的页面进 sitemap、不单独占导航项：「有什么不同」归在「为什么」下面，「客服经验分享」和每一期（episodePages，来自 experience.mjs）归在「我是谁」下面。
export const sitePages = [indexPage, whyPage, diffPage, guidePage, pricingPage, whoPage, experiencePage, ...episodePages];

// 要生成但不进导航、不进 sitemap 的页面：404，和跳去「我是谁」的旧联系页。
export const extraPages = [notFoundPage, contactPage];
