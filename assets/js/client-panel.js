/* 话术精灵主界面的共用零件（issue #33）：首页、「怎么用」等所有画到客户端的地方都从这里拿标记，样式在 assets/css/client-panel.css。
   结构照客户端 origin/main（4.287 那一版）：标题栏 → 三个话术域页签 → 套号一行 → 一级分类 → 二级分类与话术行 → 常用短语 → 搜索 → 底栏。
   浏览器挂到 window.ClientPanel；构建脚本在 Node 里 require 同一份，静态 HTML 与运行时渲染逐字一致。 */
(() => {
  /* 话术类型角标由客户端手绘代码导出（scripts/optimize-images.py） */
  const TYPE_ICONS = { text: "assets/type-text.png", image: "assets/type-image.png", pdf: "assets/type-pdf.png" };
  const SCOPES = [["team", "团队话术"], ["personal", "个人话术"], ["local", "离线话术"]];
  const PLANE = `<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 7 L13 1 L7 7 L13 13 Z" /><path d="M7 7 L13 1" /></svg>`;

  const esc = (value) =>
    String(value).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

  /* 一条话术的内容（对应客户端 answer-v3 有序正文）：text + images 是第 1 段，more 是后续各段，files 是普通附件。
     客户端纸飞机发送时逐段发出、普通附件放在最后一起投递（phrase_sequence.build_execution_plan）。 */
  const segmentsOf = (item) => [{ text: item.text, images: item.images ?? [] }, ...(item.more ?? [])];
  const filesOf = (item) => item.files ?? [];
  const isRich = (item) => Boolean(item.images?.length || item.more?.length || item.files?.length);

  // 类型角标由内容推出来：有附件显示文件角标，有图片显示图片角标。
  const typeTag = (item) =>
    filesOf(item).length ? "pdf" : segmentsOf(item).some((segment) => segment.images?.length) ? "image" : "text";

  // 列表里的预览文字照客户端 derive_preview：图片写成 [图片]，文件写成 [文件]文件名。
  const previewText = (item) =>
    segmentsOf(item)
      .map((segment) => segment.text + "[图片]".repeat(segment.images?.length ?? 0))
      .join("") + filesOf(item).map((file) => `[文件]${file.name}`).join("");

  // 搜索词底下的一道铅笔线
  const pencil = (text, query) => {
    const at = query ? text.toLowerCase().indexOf(query) : -1;
    if (at < 0) return esc(text);
    return `${esc(text.slice(0, at))}<span class="app-hit">${esc(text.slice(at, at + query.length))}</span>${esc(text.slice(at + query.length))}`;
  };

  /* 话术行，一行排开：纸飞机（悬停才出现，触屏一直在）→ [临时数字] → 类型角标 → 红色标题、空一格、答案。
     num 是分类树里的行号；query / digit / count 只有搜索结果才传。 */
  const rowHtml = (item, key, { num = "", query = "", digit = "", count } = {}) => `
    <div class="app-row" role="button" tabindex="0" data-key="${key}">
      <button class="app-row-send" type="button" data-send="${key}" aria-label="直接发送：${esc(item.title)}" title="直接发送（粘贴 + 回车）">${PLANE}</button>${digit ? `
      <span class="app-row-digit">${digit}</span>` : ""}
      <img class="app-row-icon" src="${TYPE_ICONS[typeTag(item)]}" alt="" />
      <span class="app-row-line"><span class="app-row-title">${num ? `${num}. ` : ""}${pencil(item.title, query)}</span> <span class="app-row-text">${pencil(previewText(item), query)}</span></span>${count ? `
      <span class="app-row-count">${count}</span>` : ""}
    </div>`;

  /* 一级分类 → 二级分类 → 话术行。返回 { html, items }：items 是当前展开的话术，按这个顺序取第 N 条。 */
  const treeHtml = (category) => {
    if (!category) return { html: `<p class="app-empty">暂无话术</p>`, items: [] };
    const items = [];
    const html = category.sections
      .map((section, index) => {
        const rows = (section.open ? section.items : [])
          .map((item, at) => rowHtml(item, items.push(item) - 1, { num: at + 1 }))
          .join("");
        return `<div class="app-lv2">
      <div class="app-lv2-head" role="button" tabindex="0" data-section="${index}" aria-expanded="${Boolean(section.open)}"><span class="app-lv2-arrow" aria-hidden="true"></span><span>${esc(section.title)}</span></div>${rows}</div>`;
      })
      .join("");
    return { html, items };
  };

  const resultsHtml = (count, hint) =>
    `<div class="app-results-head"><span class="app-results-title">搜索结果 · ${count}</span><span class="app-results-hint">${hint}</span></div>`;

  // 按键提示里的键帽
  const keycap = (label) => `<span class="app-cap">${label}</span>`;

  const addChip = `<span class="app-chip app-chip--add" aria-hidden="true">+</span>`;
  const tabsHtml = (active = "team") =>
    SCOPES.map(
      ([scope, label]) =>
        `<button class="app-tab${scope === active ? " app-tab--active" : ""}" type="button" data-scope="${scope}" aria-pressed="${scope === active}">${label}</button>`,
    ).join("");
  const digitsHtml = (names, active) =>
    names
      .map((name, digit) => {
        const label = esc(`第 ${digit} 套 · ${name}`);
        return `<button class="app-digit${digit === active ? " app-digit--active" : ""}" type="button" data-digit="${digit}" aria-pressed="${digit === active}" title="${label}" aria-label="${label}">${digit}</button>`;
      })
      .join("") + `<span class="app-digit app-digit--add" aria-hidden="true">+</span>`;
  const chipsHtml = (labels, active) =>
    labels
      .map((label, index) => `<button class="app-chip${index === active ? " app-chip--active" : ""}" type="button" data-category="${index}" aria-pressed="${index === active}">${esc(label)}</button>`)
      .join("") + addChip;
  const phrasesHtml = (phrases) =>
    phrases.map((phrase) => `<button class="app-chip" type="button" data-phrase="${esc(phrase)}">${esc(phrase)}</button>`).join("") + addChip;

  /* 整个主界面。at(name) 给每一块返回自己的定位属性（首页用 id，「怎么用」用 data-ref），其余是各块的内容。 */
  const panelHtml = ({ at, scope = "team", digits = "", chips = "", tree = "", phrases = "", search }) => `<div class="app ink" ${at("app")} data-scope="${scope}">
  <div class="app-bar" aria-hidden="true">
    <svg class="app-win" viewBox="0 0 16 16"><path d="M4.4 3v5.2a3.6 3.6 0 0 0 7.2 0V3M4.4 5.4h2.2M9.4 5.4h2.2M6.6 3v5.1a1.4 1.4 0 0 0 2.8 0V3" /></svg>
    <svg class="app-win" viewBox="0 0 16 16"><path d="M6 2.6h4M6.6 2.6 6.2 7l-1.8 2h7.2L9.8 7l-.4-4.4M8 9v4.4" /></svg>
    <svg class="app-win" viewBox="0 0 16 16"><path d="M3.6 8.4c3-.5 6-.5 8.8-.2" /></svg>
  </div>
  <div class="app-tabs" ${at("tabs")}>${tabsHtml(scope)}</div>
  <div class="app-digits" ${at("digits")}>${digits}</div>
  <div class="app-lv1"><div class="app-chips" ${at("chips")}>${chips}</div></div>
  <div class="app-tree" ${at("list")} tabindex="-1">${tree}</div>
  <div class="app-common" ${at("phrases")}>${phrases}</div>
  <div class="app-search">
    <svg class="app-glass" viewBox="0 0 12 12" aria-hidden="true"><circle cx="5" cy="5" r="3.6" /><path d="M7.7 7.7 10.8 10.8" /></svg>${search}
  </div>
  <div class="app-foot"><span class="app-brand">话术精灵 SoftTalk</span></div>
  <img class="app-sprite" ${at("sprite")} src="assets/logo.png" alt="" data-sprite />
</div>`;

  const api = { SCOPES, PLANE, esc, segmentsOf, filesOf, isRich, rowHtml, treeHtml, resultsHtml, keycap, tabsHtml, digitsHtml, chipsHtml, phrasesHtml, panelHtml };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.ClientPanel = api;
})();
