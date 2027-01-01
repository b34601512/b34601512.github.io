// who.html「我是谁」：四句话是作者本人写的原文（issue #33），一个字都不改、不补、不加宣传语；联系方式也在这一页。
// 右边是作者本人的照片，裱在一张手绘的纸框里。每句旁边一张小墨线画，静态就是画完的样子；动作在 who.css 的 .who--play 下面，由页面里那几行脚本加上。
import { breadcrumb, seoHead } from "../seo.mjs";
import { pageUrl, siteData } from "../site-data.mjs";

const url = pageUrl("who.html");
const title = "我是谁 - 话术精灵 SoftTalk";

const LINES = [
  "我叫黎路遥，37岁",
  "一个干了十几年电商客服的电脑迷。（2013 至今）",
  "在做一款话术管理的软件。（每次更新话术十几个店都要改）",
  "想认识其他客服同行朋友。",
];
const share = LINES.join(" ");

const art = (body) => `<svg class="who-art" viewBox="0 0 120 84" aria-hidden="true">${body}</svg>`;

// 插着「37」蜡烛的蛋糕
const CAKE = art(
  `<path class="who-flame" d="M49 16c-4-4-1-7 1-11 3 4 4 8-1 11Z" /><path class="who-flame" d="M71 15c-4-4-1-7 1-11 3 4 4 8-1 11Z" /><text class="who-num" x="60" y="42">37</text><path class="who-paper" d="M24 47C40 45 78 46 96 47L95 74C72 76 44 75 25 74Z" /><path class="who-fill" d="M24 47C44 45 78 46 96 47L96 55Q90 63 84 56 78 65 71 57 65 62 59 56 52 66 46 57 40 62 35 56 29 62 24 55Z" /><path d="M14 76C44 74 80 77 106 75" />`,
);

// 电脑，和从 2013 一直翻到现在的日历
const COMPUTER = art(
  `<path class="who-paper" d="M8 17C28 15 52 16 72 17L73 59C50 61 28 60 9 59Z" /><path d="M33 60 30 71M47 60 50 71M23 72C34 71 46 72 57 71" /><path class="who-type" d="M17 28H41" /><path class="who-type who-type--out" d="M37 38H64" /><path class="who-type" d="M17 48H34" /><path class="who-paper" d="M79 33C90 32 104 33 114 33L113 70C102 71 90 70 80 70Z" /><path class="who-fill" d="M79 33C90 32 104 33 114 33L114 43H79Z" /><path d="M88 29V37M105 29V37" />${["2013", "2016", "2019", "2022"]
    .map((year) => `<text class="who-year" x="96.5" y="61">${year}</text>`)
    .join("")}<text class="who-year who-year--now" x="96.5" y="61">至今</text>`,
);

// 各个店铺的话术纸条，叠进同一张纸
const NOTES = art(
  `${[1, 2, 3, 4, 5, 6].map((n) => `<path class="who-paper who-slip who-slip--${n}" d="M43 17C54 16 68 17 78 17L77 66C66 67 54 66 44 66Z" />`).join("")}<g class="who-sheet"><path class="who-paper" d="M42 15C54 14 68 15 79 15L78 68C66 69 54 68 43 68Z" /><path d="M50 27H70M50 47H71M50 57H63" /><path class="who-mark" d="M50 37H71" /></g>`,
);

const FRIEND = `<span class="who-art who-friend" aria-hidden="true"><img class="who-sprite" src="assets/logo.png" alt="" data-sprite /><svg class="who-wave" viewBox="0 0 24 24"><path d="M4 9Q8 12 7 18M11 4Q17 9 15 17" /></svg></span>`;

const ARTS = [CAKE, COMPUTER, NOTES, FRIEND];

const contactRow = (label, value) => `<button class="copy-row" type="button" data-copy="${value}">
        <span class="copy-label">${label}</span>
        <span class="copy-value">${value}</span>
        <span class="copy-hint">点击复制</span>
      </button>`;

export const whoPage = {
  outputFile: "who.html",
  navLabel: "我是谁",
  styles: ["assets/css/who.css"],
  head: seoHead({
    title,
    description: share,
    url,
    jsonLd: [
      {
        "@type": "AboutPage",
        name: title,
        url,
        inLanguage: "zh-CN",
        isPartOf: { "@type": "WebSite", name: siteData.siteName, url: siteData.siteUrl },
        mainEntity: { "@type": "Person", name: siteData.authorName, image: `${siteData.siteUrl}assets/img/who-founder.jpg`, email: siteData.authorEmail },
      },
      breadcrumb("我是谁", url),
    ],
  }),
  main: `<div class="wrap">
  <section class="who" id="who">
    <h1>我是谁</h1>
    <figure class="who-photo ink"><img src="assets/img/who-founder.jpg" width="840" height="720" alt="${siteData.authorName}坐在电脑桌旁" /></figure>
${LINES.map((line, i) => `    <div class="who-row">${ARTS[i]}<p>${line}</p></div>`).join("\n")}
    <div class="copy-rows ink">
      ${contactRow("微信", siteData.authorWechat)}
      ${contactRow("邮箱", siteData.authorEmail)}
    </div>
    <p class="section-more"><button class="who-play text-link" id="who-play" type="button">播放动画</button></p>
  </section>
  <script>
(() => {
  const who = document.getElementById("who");
  const play = () => {
    who.classList.remove("who--play");
    void who.offsetWidth;
    who.classList.add("who--play");
  };
  document.getElementById("who-play").addEventListener("click", play);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) play();
})();
</script>
</div>`,
};
