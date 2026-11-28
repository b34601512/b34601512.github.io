// 公共页面骨架：head 基础项、导航、页脚。公共信息只从 site-data.mjs 读取。
import { siteData } from "./site-data.mjs";

// 首屏绘制前就定下主题，否则白天模式的访客每次打开都会先闪一下黑。
// 访客点过切换就按他的选择；没点过就跟随系统设置；系统没明确要深色（或读不到）就是白天。键名与 theme.js 共用。
const THEME_BOOT = `<script>
try { const t = localStorage.getItem("softtalk-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); if (t === "dark") document.documentElement.dataset.theme = "dark"; } catch {}
</script>`;

// 页面定义需要提供：outputFile、navLabel、head、main、可选 styles、bodyEnd 与 navUnder。
export function renderPage(page, sitePages) {
  return `<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="dark light" />
<meta name="theme-color" content="#faf8f5" />
<meta name="author" content="${siteData.authorName}" />
${THEME_BOOT}
${page.head.trim()}
<link rel="icon" href="assets/favicon.png" />
<link rel="stylesheet" href="assets/css/site.css" />${renderPageStyles(page)}
<script src="assets/js/theme.js" defer></script>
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

// 两级导航（issue #26）：左侧图标栏选栏目，顶栏左边是本栏目的各页；每一项都能点，没有只能看的组名。
// 全部是静态 HTML + CSS：常驻、不能收起、不靠 JS。宽屏图标栏钉在左边；窄屏（< 900px）变成页面最上面一行横排图标栏。
// 栏目由页面的 navGroup 决定，组内页面按 sitePages 顺序；navUnder 的页面（经验分享各期）跟随上级页面所在栏目。
const ICON = (body) => `<svg class="rail-icon" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;

const RAIL_SECTIONS = [
  { group: "了解", icon: ICON('<circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.6v.1" />') },
  { group: "上手", icon: ICON('<path d="M5 4.5h9.5L19 9v10.5H5z" /><path d="M14.5 4.5V9H19M8.5 13h7M8.5 16.5h5" />') },
  { group: "定价", icon: ICON('<path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1l8 8a1.4 1.4 0 0 1 0 2l-7.1 7.1a1.4 1.4 0 0 1-2 0z" /><circle cx="8.2" cy="8.2" r="1.4" />') },
];

const DOWNLOAD_ICON = ICON('<path d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5M4.5 15.5v3a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-3" />');

function sectionOf(page, sitePages) {
  const owner = page.navUnder ? sitePages.find((item) => item.outputFile === page.navUnder) : page;
  return owner?.navGroup ?? "";
}

function renderNav(page, sitePages) {
  const current = sectionOf(page, sitePages);
  const listed = sitePages.filter((item) => !item.navUnder);

  const railItems = RAIL_SECTIONS.map(({ group, icon }) => {
    const first = listed.find((item) => item.navGroup === group);
    const active = group === current;
    return renderRailItem({ label: group, href: first.outputFile, icon, current: active ? "true" : "" });
  });
  railItems.push(renderRailItem({ label: "下载", href: siteData.downloadUrl, icon: DOWNLOAD_ICON, external: true }));

  // 404 不属于任何栏目：顶栏只给一条回首页的链接。
  const tabs = current
    ? listed
        .filter((item) => item.navGroup === current)
        .map((item) => ({
          label: item.navLabel,
          href: item.outputFile,
          // 上级页面不是「本页」，aria-current 用 true（当前所在的栏目）而不是 page
          current: item.outputFile === page.outputFile ? "page" : item.outputFile === page.navUnder ? "true" : "",
        }))
    : [{ label: "首页", href: "index.html" }];

  return `<nav class="rail" aria-label="主导航">
  <a class="rail-brand" href="index.html" aria-label="${siteData.siteName} 首页">
    <img class="brand-logo" src="assets/logo-small.png" alt="" />
  </a>
  ${railItems.join("\n  ")}
</nav>
<header class="nav">
  <div class="nav-inner">
    <nav class="subnav" aria-label="本栏目页面">
      ${tabs.map(renderSubnavLink).join("\n      ")}
    </nav>
    <div class="nav-end">
      <a class="brand" href="index.html">${siteData.siteName}</a>
      ${THEME_TOGGLE}
    </div>
  </div>
</header>`;
}

function renderRailItem(item) {
  const attributes = [
    `class="rail-item${item.current ? " rail-item--current" : ""}"`,
    `href="${item.href}"`,
    item.current ? `aria-current="${item.current}"` : "",
    item.external ? 'target="_blank" rel="noopener"' : "",
  ].filter(Boolean);

  return `<a ${attributes.join(" ")}>
    ${item.icon}
    <span>${item.label}</span>
  </a>`;
}

// 黑夜模式显示太阳（点了去白天），白天模式显示月亮；文案由 theme.js 按当前主题改写。
const THEME_TOGGLE = `<button class="theme-toggle" id="theme-toggle" type="button" aria-label="切换到白天模式" title="切换到白天模式">
      <svg class="theme-icon theme-icon--sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.55 1.55M17.15 17.15l1.55 1.55M5.3 18.7l1.55-1.55M17.15 6.85l1.55-1.55" /></svg>
      <svg class="theme-icon theme-icon--moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 14.6A8.5 8.5 0 0 1 9.4 3.8a8.5 8.5 0 1 0 10.8 10.8Z" /></svg>
    </button>`;

function renderSubnavLink(link) {
  const attributes = [
    `class="subnav-link${link.current ? " subnav-link--current" : ""}"`,
    `href="${link.href}"`,
    link.current ? `aria-current="${link.current}"` : "",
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
