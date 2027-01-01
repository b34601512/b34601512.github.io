// experience.html：「客服经验分享」系列的列表页，内容全部来自 src/site/experience.mjs 的 episodes（新的一期排在最前）。
import { breadcrumb, seoHead } from "../seo.mjs";
import { episodeNo, episodes, experienceListing, formatDuration } from "../experience.mjs";
import { pageUrl, siteData } from "../site-data.mjs";

const url = pageUrl(experienceListing.outputFile);
const title = "客服经验分享_客服话术实战案例 - 话术精灵";
const share =
  "分享客服工作中遇到的真实问题，以及我是如何解决这些问题的：每一期一个案例、一段动画，讲清楚问题出在哪、话术怎么写、怎么用话术精灵把回复变快。";

const newestFirst = [...episodes].sort((a, b) => b.no - a.no);

function renderEpisode(episode) {
  return `<li>
        <a class="episode" href="${episode.href}">
          <span>${["light", "dark"].map((theme) => `<img class="episode-still episode-still--${theme}" src="${episode.cover[theme]}" width="1920" height="1080" alt="${episode.title}动画里的一帧：一条话术发出去，顾客回「好的谢谢」" loading="lazy" />`).join("")}</span>
          <span class="episode-text">
            <span class="episode-meta"><span class="eyebrow">${episodeNo(episode.no)}</span><span>${formatDuration(episode.duration)}</span></span>
            <span class="episode-title">${episode.title}</span>
            <span class="episode-summary">${episode.summary}</span>
          </span>
        </a>
      </li>`;
}

export const experiencePage = {
  outputFile: experienceListing.outputFile,
  navLabel: "经验分享",
  head: seoHead({
    title,
    description: share,
    url,
    jsonLd: [
      {
        "@type": "CollectionPage",
        name: title,
        url,
        inLanguage: "zh-CN",
        description: share,
        isPartOf: { "@type": "WebSite", name: siteData.siteName, url: siteData.siteUrl },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: newestFirst.map((episode, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: `${episodeNo(episode.no)}：${episode.title}`,
            url: pageUrl(episode.href),
          })),
        },
      },
      breadcrumb(experienceListing.name, url),
    ],
  }),
  main: `<section class="episodes-page">
  <header class="episodes-head">
    <h1>客服经验<span class="hl">分享</span></h1>
    <p class="lead">分享客服工作中遇到的问题，我是如何解决这些问题的。</p>
  </header>
  <ol class="episodes">
    ${newestFirst.map(renderEpisode).join("\n    ")}
  </ol>
</section>`,
};
