// index.html 的页面专属内容。公共结构由 layout 生成，公共信息由 site-data 提供。
import panel from "../../../assets/js/client-panel.js";
import demoData from "../../../assets/js/demo-data.js";
import { seoHead } from "../seo.mjs";
import { siteData } from "../site-data.mjs";

const title = siteData.siteTitle;
const share =
  "话术精灵是一款 Windows 客服话术软件：团队话术、个人话术、离线话术统一管理，一套话术可拆成 0–9 十个独立模块精准定位；双击把话术贴进聊天输入框、回车发送；话术优先存在本机、永久免费，需要多台电脑共享时再开云同步。";

// 没有 JavaScript 时（爬虫、禁用 JS 的浏览器）把演示数据换成可读文字：列出三个话术域、
// 每套话术和它的一级分类。内容和演示里是同一份数据，不是另写一套。
function noscriptOverview() {
  return Object.values(demoData.SCOPES)
    .map(
      (scope) =>
        `      <p><strong>${scope.label}</strong>（默认 0–9 十套，还能再加）：${scope.sets
          .map((set) => `${set.name}（${set.categories.map((category) => category.label).join("、")}）`)
          .join("；")}</p>`,
    )
    .join("\n");
}

// 五个平台窗口：键名与 platform-chat.js 的皮肤一致，第一个是打开页面时的那家。
const PLATFORMS = [["tm", "千牛"], ["wx", "微信"], ["jd", "京东"], ["pdd", "拼多多"], ["dy", "抖音"]];

// 场景按钮：点哪个，就在工作台上把那套操作真的演一遍（demo-tour.js 的 SCENES，键名一致）；访客一动手就停。
// how 是同一套操作的文字版，给结构化数据和没有 JavaScript 的浏览器。
const SCENES = [
  { key: "edit", name: "改一句同步", how: "右键话术，选「编辑话术」，改完保存；再到每个聊天窗口点纸飞机，发出去的都是新的。" },
  { key: "send", name: "双击与纸飞机", how: "双击话术，贴进聊天输入框，改两个字再发；点话术左边的纸飞机，直接发送（粘贴 + 回车）。" },
  { key: "search", name: "搜索与数字发", how: "按 Alt+Q 定位搜索栏，输入关键词；按 Tab 固定结果，再按数字直接发送那一条。" },
  { key: "bar", name: "吸附搜索栏", how: "搜索栏贴在聊天窗口下面，不用切回主界面：输入关键词，按回车发送第一条。" },
];

// 整幅工作台：左边平台聊天窗口（外壳是画布，消息、输入框、发送键是真的 HTML），右边停靠话术精灵。
function stage() {
  const set = demoData.SCOPES.team.sets[0];
  const names = demoData.SCOPES.team.sets.map((item) => item.name);
  const labels = set.categories.map((category) => category.label);
  const at = (name) => `id="demo-${name}"`;
  return `<div class="stage client" id="demo">
    <div class="stage-bar">
      <div class="scenes" role="group" aria-label="点一下，看这一步怎么做">
        ${SCENES.map(({ key, name }) => `<button class="scene" type="button" data-scene="${key}" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.2v9.6L12.6 8Z" /></svg>${name}</button>`).join("\n        ")}
      </div>
    </div>
    <div class="stage-bar stage-bar--live">
      <div class="stage-tabs" id="demo-chat-tabs" role="tablist" aria-label="切换聊天窗口">
        ${PLATFORMS.map(([key, name], index) => `<button class="stage-tab" type="button" role="tab" data-platform="${key}" aria-selected="${index === 0}"${index ? ' tabindex="-1"' : ""}>${name}</button>`).join("\n        ")}
      </div>
      <div class="stage-more" id="demo-more">
        <button class="stage-more-btn" id="demo-more-btn" type="button" aria-expanded="false" aria-controls="demo-more-card">… 等所有聊天窗口</button>
        <p class="stage-more-card" id="demo-more-card" hidden>只要电脑上能打字发送的聊天窗口都能用：企业微信、QQ、小红书、快手、钉钉、飞书、得物、各类网页客服后台等。</p>
      </div>
      <kbd class="stage-key" id="demo-key" hidden></kbd>
    </div>

    <div class="stage-desk">
      <div class="chat" id="demo-chat" data-platform="${PLATFORMS[0][0]}">
        <canvas class="chat-frame" id="demo-frame" aria-hidden="true"></canvas>
        <div class="chat-log" id="demo-log" role="log" aria-label="聊天记录"><div class="chat-thread"><div class="msg"><p class="bubble">${demoData.OPENINGS[PLATFORMS[0][0]]}</p></div></div></div>
        <div class="chat-media" id="demo-input-media" hidden></div>
        <textarea class="chat-input" id="demo-input" aria-label="聊天输入框" placeholder="双击右边的话术贴进来，也可以直接打字" spellcheck="false"></textarea>
        <button class="chat-send" id="demo-send-btn" type="button">发送</button>
        <div class="chat-lamp"></div>
      </div>

      <div class="attached" id="demo-attached">
        <div class="attached-results" id="demo-attached-results" hidden>
          <div class="attached-head">
            <span class="attached-title" id="demo-attached-title"></span>
            <span class="attached-hint" id="demo-attached-hint"></span>
            <button class="attached-close" id="demo-attached-close" type="button" title="关闭搜索结果（Esc）" aria-label="关闭搜索结果">×</button>
          </div>
          <div class="attached-list" id="demo-attached-list"></div>
        </div>
        <div class="attached-row">
          <span class="attached-field">
            <svg class="app-glass" viewBox="0 0 12 12" aria-hidden="true"><circle cx="5" cy="5" r="3.6" /><path d="M7.7 7.7 10.8 10.8" /></svg>
            <input class="attached-input" id="demo-attached-input" type="text" role="searchbox" aria-label="吸附栏搜索话术" placeholder="Alt+Q 定位搜索栏" autocomplete="off" />
            <button class="attached-clear" id="demo-attached-clear" type="button" aria-label="清空搜索" hidden>×</button>
          </span>
          <button class="attached-toggle" id="demo-attached-toggle" type="button" title="收起吸附栏" aria-label="收起吸附栏">›</button>
        </div>
        <div class="attached-phrases"><span class="attached-label">常用短语</span><div class="attached-chips" id="demo-attached-quick">${panel.phrasesHtml(demoData.COMMON_PHRASES)}</div></div>
        <div class="attached-history" id="demo-attached-history" hidden><span class="attached-label">最近搜索</span><div class="attached-chips" id="demo-attached-history-chips"></div><button class="attached-history-clear" id="demo-attached-history-clear" type="button">清空</button></div>
      </div>
    </div>

    <div class="stage-dock" id="demo-dock">
      ${panel.panelHtml({
        at,
        digits: panel.digitsHtml(names, 0),
        chips: panel.chipsHtml(labels, demoData.DEFAULT_CATEGORY),
        tree: panel.treeHtml(set.categories[demoData.DEFAULT_CATEGORY]).html,
        phrases: panel.phrasesHtml(demoData.COMMON_PHRASES),
        search: `<input class="app-search-input" id="demo-search" type="text" role="searchbox" aria-label="搜索话术" placeholder="Alt+Q 定位搜索栏" autocomplete="off" />`,
      })}
      <div class="app-note ink" id="demo-note" hidden></div>
      <div class="menu ink" id="demo-menu" role="menu" aria-label="话术菜单" hidden>
        <button class="menu-item" type="button" role="menuitem" data-act="insert">发送到输入框（双击）</button>
        <button class="menu-item" type="button" role="menuitem" data-act="send">直接发送（粘贴+回车）</button>
        <button class="menu-item" type="button" role="menuitem" data-act="edit">编辑话术</button>
      </div>
      <form class="editor ink" id="demo-editor" role="dialog" aria-labelledby="demo-editor-title" hidden>
        <strong class="editor-title" id="demo-editor-title">编辑话术</strong>
        <label>问句<input class="editor-field" id="demo-editor-name" type="text" autocomplete="off" maxlength="200" /></label>
        <label>答案<textarea class="editor-field" id="demo-editor-text" rows="3" spellcheck="false"></textarea></label>
        <div class="editor-actions"><button class="editor-btn ink" id="demo-editor-cancel" type="button">取消</button><button class="editor-btn editor-btn--save ink" id="demo-editor-save" type="submit">保存</button></div>
      </form>
    </div>
    <div class="stage-taps" id="demo-taps" aria-hidden="true"></div>
    <svg class="stage-hand" id="demo-hand" viewBox="0 0 18 22" aria-hidden="true" hidden><path class="stage-hand-edge" d="M0 0C.3 6.4.7 12.9 1.7 18.9 2.1 21 3.6 21.1 4.9 19.7L8.5 15.9 13.9 15.3C15.9 15 16.3 13.6 14.8 12.2 10.2 7.8 5.2 3.7 0 0Z" /><path d="M0 0C.3 6.4.7 12.9 1.7 18.9 2.1 21 3.6 21.1 4.9 19.7L8.5 15.9 13.9 15.3C15.9 15 16.3 13.6 14.8 12.2 10.2 7.8 5.2 3.7 0 0Z" /><path class="stage-hand-hatch" d="M3.6 16.6 7.4 12.2M6.4 15.2 9.4 11.8M9.6 14 11.4 12" /></svg>
    <div class="stage-say stage-say--idle" id="demo-say">
      <img class="stage-guide" src="assets/logo.png" width="112" height="126" alt="" data-sprite />
      <p class="stage-caption" id="demo-caption" aria-live="polite">换你试试：右键话术能改，点纸飞机就发</p>
    </div>
  </div>`;
}

export const indexPage = {
  outputFile: "index.html",
  navLabel: "首页",
  navLogo: false, // 首页只有一只小精灵：工作台上浮着的那只
  styles: ["assets/css/client-panel.css", "assets/css/home-stage.css"],
  head: seoHead({
    title,
    description: share,
    url: siteData.siteUrl,
    robots: "index,follow,max-image-preview:large",
    jsonLd: [
      { "@type": "WebSite", name: siteData.siteName, url: siteData.siteUrl, inLanguage: "zh-CN" },
      {
        "@type": "SoftwareApplication",
        name: siteData.siteName,
        alternateName: "话术精灵",
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "客服话术软件",
        operatingSystem: "Windows",
        inLanguage: "zh-CN",
        description: share,
        featureList: [
          "团队话术、个人话术、离线话术三套话术库",
          "一套话术拆成 0–9 十个独立模块，一键精准定位",
          "双击把话术贴进聊天输入框，点左侧纸飞机直接发送",
          "Alt+Q 一键定位搜索栏；搜索栏里按 Tab 键，再按数字直接发送话术；吸附搜索栏能贴到各种聊天窗口（微信、京东、拼多多、千牛、抖音…）",
          "一条话术可以带文字、图片和附件，按顺序发出（最多 9 张图片、9 个附件）",
          "导入 Excel（.xlsx）话术；保存时与删除前自动备份话术表格与完整恢复包（.stpkg）",
        ],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "CNY",
          description: "本地使用永久免费；云端按工号付费，1 年 48 元、2 年 78 元、3 年 98 元、100 年 168 元",
        },
        url: siteData.siteUrl,
        downloadUrl: siteData.downloadUrl,
        publisher: { "@type": "Person", name: siteData.authorName },
      },
      {
        "@type": "HowTo",
        name: "话术精灵怎么用",
        inLanguage: "zh-CN",
        tool: { "@type": "HowToTool", name: siteData.siteName },
        step: SCENES.map(({ name, how }, index) => ({ "@type": "HowToStep", position: index + 1, name, text: how, url: `${siteData.siteUrl}#demo` })),
      },
    ],
  }),
  main: `<section class="home">
  <div class="home-top">
    <h1>话术改一次，<br />所有店铺都能用</h1>
  </div>

  ${stage()}

  <noscript>
    <p>演示需要浏览器执行 JavaScript。下面是四种用法，和演示里内置的话术。</p>
    <ol>
${SCENES.map(({ name, how }) => `      <li><strong>${name}</strong>：${how}</li>`).join("\n")}
    </ol>
${noscriptOverview()}
  </noscript>
</section>`,
  // 脚本都用 defer：首屏的话术和聊天是构建时写好的静态 HTML，不等脚本。
  bodyEnd: ["platform-chat", "client-panel", "demo-data", "demo-actor", "demo", "demo-tour"]
    .map((name) => `<script src="assets/js/${name}.js" defer></script>`)
    .join("\n"),
};
