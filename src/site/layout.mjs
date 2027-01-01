// 公共页面骨架：head 基础项、导航、页脚。公共信息只从 site-data.mjs 读取。
import { siteData } from "./site-data.mjs";

// 首屏绘制前就定下主题，否则选了台灯夜读的访客每次打开都会先闪一下白。
// 访客拉过灯绳就按他的选择；没拉过就跟随系统设置；系统没明确要深色（或读不到）就是白纸。键名与 theme.js 共用。
const THEME_BOOT = `<script>
try { const t = localStorage.getItem("softtalk-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); if (t === "dark") document.documentElement.dataset.theme = "dark"; } catch {}
</script>`;

// 页面定义需要提供：outputFile、head、main；navLabel（导航里的名字）、styles、bodyEnd、navUnder（归在哪一页下面）、navLogo（false：导航里只留字、不放小精灵）可选。
export function renderPage(page, sitePages) {
  return `<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="dark light" />
<meta name="theme-color" content="#ffffff" />
<meta name="author" content="${siteData.authorName}" />
${THEME_BOOT}
${page.head.trim()}
<link rel="icon" href="assets/favicon.png" />
<link rel="stylesheet" href="assets/css/site.css" />${renderPageStyles(page)}
<script src="assets/js/theme.js" defer></script>
<script src="assets/js/copy.js" defer></script>
</head>
<body>
${renderNav(page, sitePages)}

<main class="main">
${page.main.trim()}
</main>

${renderFooter()}${renderBodyEnd(page)}
</body>
</html>
`;
}

function renderPageStyles(page) {
  return (page.styles ?? []).map((href) => `\n<link rel="stylesheet" href="${href}" />`).join("");
}

// 一条平的导航（issue #33、#35）：Logo · 首页 · 经验分享 · 定价 · 我是谁 · 下载。Logo 也回首页，但当前项只标在「首页」上。
// 全部是静态 HTML + CSS：常驻、不能收起、不靠 JS，每一项都能点。
// 带 navLabel 的页面按 sitePages 的顺序进导航；navUnder 的页面不单独占一项，打开时它的上级显示为当前项。
function renderNav(page, sitePages) {
  // 下级页面可以隔一层，一直找到占着导航项的那一页。
  let owner = page;
  while (owner.navUnder) owner = sitePages.find((item) => item.outputFile === owner.navUnder);

  const items = sitePages
    .filter((item) => item.navLabel && !item.navUnder)
    .map((item) => ({
      label: item.navLabel,
      href: item.outputFile,
      // 上级页面不是「本页」，aria-current 用 true（当前所在的栏目）而不是 page
      current: item !== owner ? "" : owner === page ? "page" : "true",
    }));
  items.push({ label: "下载", href: siteData.downloadUrl, external: true });

  return `<header class="nav">
  <div class="nav-inner">
    <nav class="nav-row" aria-label="主导航">
      <a class="nav-home" href="index.html" aria-label="${siteData.siteName} 首页">
        ${renderBrand(page)}
      </a>
      ${items.map(renderNavLink).join("\n      ")}
    </nav>
    ${LAMP_CORD}
  </div>
</header>`;
}

// 不放小精灵的页面，手机上也要有字可点：窄屏只留中文名。
function renderBrand(page) {
  if (page.navLogo !== false) {
    return `<img class="brand-logo" src="assets/logo-small.png" alt="" data-sprite="home" />
        <span class="brand">${siteData.siteName}</span>`;
  }
  const [name, ...rest] = siteData.siteName.split(" ");
  return `<span class="brand brand--text">${name}<span class="brand-more"> ${rest.join(" ")}</span></span>`;
}

// 台灯和灯绳：拉一下在白纸与台灯夜读之间切换；文案由 theme.js 按当前主题改写。
const LAMP_CORD = `<button class="cord" id="theme-toggle" type="button" aria-label="拉灯绳：换成台灯夜读" title="拉灯绳：换成台灯夜读">
      <svg class="cord-art" viewBox="0 0 30 78" aria-hidden="true"><path d="M15 0c.5 5-.6 9 0 13" /><path class="cord-shade" d="M11 13.4c2.7-.8 5.5-.7 8.1 0l6.6 13.7c-7.2 1.3-14.2 1.2-21.5.1Z" /><path class="cord-bulb" d="M11.6 28.4a3.6 3.6 0 0 0 7 0" /><g class="cord-pull"><path d="M21.5 28c.9 11-.7 23 .1 36" /><circle class="cord-bead" cx="21.6" cy="68" r="4" /></g></svg>
    </button>`;

function renderNavLink(link) {
  const attributes = [
    `class="nav-link${link.current ? " nav-link--current" : ""}"`,
    `href="${link.href}"`,
    link.current ? `aria-current="${link.current}"` : "",
    link.external ? 'target="_blank" rel="noopener"' : "",
  ].filter(Boolean);

  return `<a ${attributes.join(" ")}>${link.label}</a>`;
}

function renderFooterRecords() {
  // 备案条目可选：某个字段置 null 就不渲染那一条，不留下空链接或空 <p>。
  const links = [];
  if (siteData.icp) {
    links.push(`<a class="footer-link" href="${siteData.icp.url}" target="_blank" rel="noopener">${siteData.icp.text}</a>`);
  }
  if (siteData.police) {
    links.push(`<a class="footer-link" href="${siteData.police.url}" target="_blank" rel="noopener">
        <img class="footer-icon" src="${siteData.police.icon}" alt="" />${siteData.police.text}
      </a>`);
  }
  return links.length ? `<p class="footer-records">${links.join("\n      ")}</p>` : "";
}

function renderFooter() {
  // 备案段为空时连换行一起省掉，不在页脚留空行。
  const records = renderFooterRecords();
  const recordsLine = records ? `\n    ${records}` : "";
  return `<footer class="footer">
  <div class="footer-inner">
    <p>${siteData.copyright}</p>${recordsLine}
  </div>
</footer>
`;
}

function renderBodyEnd(page) {
  return page.bodyEnd ? `\n${page.bodyEnd.trim()}\n` : "\n";
}
