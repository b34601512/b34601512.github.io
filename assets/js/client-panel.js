/* 话术精灵主界面的共用零件（issue #33）：首页和各段动画，所有画到客户端的地方都从这里拿标记，样式在 assets/css/client-panel.css。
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

  /* 整个主界面。at(name) 给每一块返回自己的定位属性（首页用 id），其余是各块的内容。 */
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

  /* ---------- 画布版（各段动画）----------
     和上面同一个界面、同两套配色，字按画面比例放大；尺寸是片子坐标：宽 412、行高 56，其余见 PAINT。 */
  const PAINT = { w: 412, digitY: 138, rowY: 306, rowH: 56, digitX: (digit) => 14 + digit * 35 };
  const PAINT_COLORS = {
    light: { frame: "#f7f6f4", paper: "#fff", tab: "#f0eeeb", peach: "#ffe4d1", ink: "#2a1a12", muted: "#68605a", answer: "#4a3a2e", sep: "#dcd8d2", title: "#e53935", hot: "#b43a0a", cloud: "#fd6f2d", chip: "#fff", lv1: ["#ebddc8", "#f7d2b6", "#f8e7b0"], lv1Rest: 0.55, ribbon: "#f9b78c", ribbonTop: "#b8501f", ribbonBottom: "#e39a6c", mark: "#c2410c", fill: "#ff8a4e", onFill: "#2a1a12" },
    dark: { frame: "#241a13", paper: "#2c2018", tab: "#30241a", peach: "#583a19", ink: "#f1e3cb", muted: "#d0bda1", answer: "#e3d4ba", sep: "#4d3c2b", title: "#f58b7c", hot: "#fad4b8", cloud: "#f08a4b", chip: "#372a1e", lv1: ["#55452f", "#5f4029", "#5a4a20"], lv1Rest: 0.8, ribbon: "#583a19", ribbonTop: "#ffd59a", ribbonBottom: "#583a19", mark: "#8a3a10", fill: "#f08a4b", onFill: "#241a13" },
  };
  const FONT = '"MiSans", "HarmonyOS Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif';

  const label = (ctx, str, x, y, size, color, { weight = 500, align = "left" } = {}) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(str, x, y);
  };
  // 手绘的方框：四条边各带一点弧
  const inkBox = (ctx, x, y, w, h, { fill, stroke, line = 2, r = 8 } = {}) => {
    const bow = Math.min(2, h * 0.03);
    ctx.beginPath();
    ctx.moveTo(x + r, y + bow * 0.4);
    ctx.quadraticCurveTo(x + w * 0.4, y - bow, x + w - r, y + bow * 0.5);
    ctx.quadraticCurveTo(x + w, y, x + w - bow * 0.3, y + r);
    ctx.quadraticCurveTo(x + w + bow, y + h * 0.6, x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.quadraticCurveTo(x + w * 0.55, y + h + bow, x + r, y + h - bow * 0.4);
    ctx.quadraticCurveTo(x, y + h, x + bow * 0.3, y + h - r);
    ctx.quadraticCurveTo(x - bow, y + h * 0.45, x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y + bow * 0.4);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.lineWidth = line;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  };
  const stroke = (ctx, points, color, width) => {
    ctx.beginPath();
    points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineWidth = width;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  // 几段不同颜色的字接着排，放不下就在末尾写省略号；返回画到哪儿
  const runs = (ctx, parts, x, y, size, maxW) => {
    const end = x + maxW;
    for (const part of parts) {
      ctx.font = `${part.weight ?? 500} ${size}px ${FONT}`;
      let str = part.t;
      if (x + ctx.measureText(str).width > end) {
        while (str && x + ctx.measureText(`${str}…`).width > end) str = str.slice(0, -1);
        label(ctx, `${str}…`, x, y, size, part.color, part);
        return end;
      }
      const w = ctx.measureText(str).width;
      if (part.bg) {
        ctx.fillStyle = part.bg;
        ctx.fillRect(x - 1, y - size * 0.62, w + 2, size * 1.24);
      }
      label(ctx, str, x, y, size, part.color, part);
      x += w;
    }
    return x;
  };

  const paintRow = (ctx, C, row, index, x, y, w) => {
    const h = PAINT.rowH;
    if (row.selected || row.flash > 0) {
      ctx.beginPath();
      ctx.moveTo(x + 18, y + 4);
      ctx.quadraticCurveTo(x + w * 0.5, y + 1, x + w - 20, y + 4);
      ctx.lineTo(x + w - 6, y + h - 3);
      ctx.quadraticCurveTo(x + w * 0.5, y + h, x + 5, y + h - 4);
      ctx.closePath();
      ctx.save();
      if (!row.selected) ctx.globalAlpha *= 0.75 * row.flash;
      ctx.fillStyle = C.ribbon;
      ctx.fill();
      ctx.restore();
      if (row.selected) {
        stroke(ctx, [[x + 24, y + 3.4], [x + w * 0.5, y + 2], [x + w - 26, y + 3.6]], C.ribbonTop, 2.4);
        stroke(ctx, [[x + 10, y + h - 4], [x + w * 0.5, y + h - 2], [x + w - 12, y + h - 3.4]], C.ribbonBottom, 2);
      }
    } else stroke(ctx, [[x + 16, y + h - 1], [x + w * 0.5, y + h - 2], [x + w - 16, y + h - 1]], C.sep, 1.5);
    // 纸飞机：鼠标停在这一行才出现
    if (row.hover) {
      inkBox(ctx, x + 12, y + 12, 32, 32, { fill: C.ink, r: 7 });
      stroke(ctx, [[x + 18, y + 28], [x + 38, y + 19], [x + 28, y + 28], [x + 38, y + 37], [x + 18, y + 28]], C.paper, 2);
      stroke(ctx, [[x + 28, y + 28], [x + 38, y + 19]], C.paper, 2);
    }
    // 按过 Tab：每行前面一个临时数字
    if (row.digit) {
      inkBox(ctx, x + 47, y + 14, 27, 29, { fill: C.paper, stroke: C.ink, r: 7 });
      label(ctx, row.digit, x + 60.5, y + 29, 19, C.ink, { weight: 700, align: "center" });
      x += 30;
      w -= 30;
    }
    // 角标：一张对话小纸条
    inkBox(ctx, x + 50, y + 18, 19, 15, { fill: C.paper, stroke: C.muted, line: 1.8, r: 4 });
    stroke(ctx, [[x + 54, y + 33], [x + 53, y + 38], [x + 59, y + 33]], C.muted, 1.8);
    let right = x + w - 16;
    if (row.tag) {
      ctx.font = `700 18px ${FONT}`;
      const tw = ctx.measureText(row.tag).width + 18;
      right -= tw + 8;
      inkBox(ctx, right + 8, y + 13, tw, 30, { fill: C.mark, r: 9 });
      label(ctx, row.tag, right + 8 + tw / 2, y + 29, 18, "#fff", { weight: 700, align: "center" });
    }
    const weight = row.selected ? 700 : 500;
    const body = (row.body ?? [{ t: row.text }]).map((part) => ({ weight, color: row.selected ? C.ink : C.answer, ...part }));
    runs(ctx, [{ t: `${row.num === false ? "" : `${index + 1}. `}${row.title} `, color: row.selected ? C.ink : C.title, weight }, ...body], x + 76, y + h / 2 + 1, 22, right - x - 76);
  };

  // 搜索框里：放大镜 + 提示或打出来的字；主界面和吸附栏共用
  const searchField = (ctx, C, { text = "", caret, focus } = {}, x, y) => {
    ctx.beginPath();
    ctx.arc(x, y - 2, 7, 0, Math.PI * 2);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = C.muted;
    ctx.stroke();
    stroke(ctx, [[x + 5, y + 3], [x + 11, y + 9]], C.muted, 2.2);
    label(ctx, text || (focus ? "输入关键词搜索" : "Alt+Q 定位搜索栏"), x + 24, y + 1, 21, text ? C.ink : C.muted);
    if (!caret) return;
    ctx.fillStyle = C.ink;
    ctx.fillRect(x + 23 + (text ? ctx.measureText(text).width + 2 : 0), y - 12, 2, 24);
  };
  // 「搜索结果 · N」和下一步该按什么
  const resultsHead = (ctx, C, count, hint, x, y, w) => {
    const end = runs(ctx, [{ t: `搜索结果 · ${count}  `, color: C.hot, weight: 700 }], x, y, 22, w);
    runs(ctx, [{ t: hint, color: C.muted }], end, y, 18, x + w - end);
  };

  /* 吸附搜索栏，贴在聊天窗口底边，结果向上展开。x、y、w 是贴着的那条底边；s：{ search, rows, hint } */
  const BAR_H = 54;
  const paintBar = (ctx, theme, { x, y, w }, { search, rows, hint }) => {
    const C = PAINT_COLORS[theme];
    ctx.save();
    if (rows) {
      const h = 46 + rows.length * PAINT.rowH;
      inkBox(ctx, x, y - h, w, h, { fill: C.paper, stroke: C.ink, line: 2.2, r: 10 });
      resultsHead(ctx, C, rows.length, hint, x + 20, y - h + 25, w - 40);
      rows.forEach((row, index) => paintRow(ctx, C, { num: false, ...row }, index, x, y - h + 42 + index * PAINT.rowH, w));
    }
    ctx.fillStyle = C.paper;
    ctx.fillRect(x, y, w, BAR_H);
    stroke(ctx, [[x + 1, y], [x + 1, y + BAR_H - 8], [x + 8, y + BAR_H], [x + w - 9, y + BAR_H - 1], [x + w - 1, y + BAR_H - 9], [x + w - 1, y]], C.ink, 2.2);
    searchField(ctx, C, search, x + 26, y + BAR_H / 2);
    if (search?.focus) stroke(ctx, [[x + 14, y + BAR_H - 9], [x + w - 64, y + BAR_H - 10]], C.cloud, 2.6);
    inkBox(ctx, x + w - 48, y + 11, 32, 32, { stroke: C.sep, r: 8 });
    stroke(ctx, [[x + w - 35, y + 20], [x + w - 29, y + 27], [x + w - 35, y + 34]], C.muted, 2.2);
    ctx.restore();
  };

  /* 整个主界面。box 是左上角与高；s：{ set, chips, chip, section, closed: [收起的二级分类], rows: [{ title, text | body, tag, selected, hover, flash, enter, digit }], snap,
     scope: 第几个话术域, search: { text, caret, focus }, results: 搜索结果表头右边那句提示（有它就画成搜索结果）} */
  const paint = (ctx, theme, { x, y, h }, s) => {
    const C = PAINT_COLORS[theme];
    const { w } = PAINT;
    const scope = s.scope ?? 0;
    ctx.save();
    inkBox(ctx, x, y, w, h, { fill: C.frame, stroke: C.ink, line: 2.6, r: 12 });
    // 标题栏：磁吸（刚吸上时亮一下）、置顶、最小化
    const mx = x + w - 118;
    if (s.snap > 0) {
      ctx.save();
      ctx.globalAlpha *= s.snap * 0.7;
      inkBox(ctx, mx - 20, y + 10, 40, 40, { fill: C.cloud, r: 12 });
      ctx.restore();
    }
    ctx.beginPath();
    ctx.moveTo(mx - 9, y + 20);
    ctx.lineTo(mx - 9, y + 30);
    ctx.arc(mx, y + 30, 9, Math.PI, 0, true);
    ctx.lineTo(mx + 9, y + 20);
    ctx.lineWidth = 5;
    ctx.lineCap = "butt";
    ctx.strokeStyle = C.ink;
    ctx.stroke();
    stroke(ctx, [[x + w - 78, y + 20], [x + w - 64, y + 20]], C.ink, 2.4);
    stroke(ctx, [[x + w - 75, y + 20], [x + w - 76, y + 30], [x + w - 81, y + 34], [x + w - 61, y + 34], [x + w - 66, y + 30], [x + w - 67, y + 20]], C.ink, 2.4);
    stroke(ctx, [[x + w - 71, y + 34], [x + w - 71, y + 43]], C.ink, 2.4);
    stroke(ctx, [[x + w - 36, y + 31], [x + w - 20, y + 30.4]], C.ink, 2.6);
    // 三个话术域：选中的开口朝下
    const ty = y + 66;
    const tab = (w - 36) / 3;
    SCOPES.forEach(([, name], index) => {
      const tx = x + 12 + index * (tab + 6);
      const on = index === scope;
      if (!on) inkBox(ctx, tx, ty + 4, tab, 42, { fill: C.tab, r: 10 });
      label(ctx, name, tx + tab / 2, ty + 27, 22, on ? C.ink : C.muted, { weight: on ? 700 : 500, align: "center" });
    });
    const base = ty + 50;
    const left = x + 12 + scope * (tab + 6);
    ctx.beginPath();
    ctx.moveTo(x + 4, base);
    ctx.lineTo(left, base);
    ctx.lineTo(left, ty + 10);
    ctx.quadraticCurveTo(left, ty, left + 11, ty);
    ctx.lineTo(left + tab - 10, ty + 1);
    ctx.quadraticCurveTo(left + tab, ty, left + tab, ty + 11);
    ctx.lineTo(left + tab, base);
    ctx.lineTo(x + w - 4, base);
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = scope === 2 ? C.muted : C.cloud; // 离线话术不上云，线是墨色
    ctx.stroke();
    // 套号 0–9 和「+」
    for (let digit = 0; digit <= 10; digit++) {
      const dx = x + PAINT.digitX(digit);
      const on = digit === s.set;
      if (on) inkBox(ctx, dx, y + PAINT.digitY, 31, 40, { fill: C.peach, stroke: C.ink, r: 8 });
      label(ctx, digit === 10 ? "+" : String(digit), dx + 15.5, y + PAINT.digitY + 21, 21, on ? C.ink : C.muted, { weight: on ? 700 : 500, align: "center" });
    }
    // 一级分类
    let cx = x + 16;
    s.chips.forEach((name, index) => {
      const on = index === s.chip;
      ctx.font = `500 22px ${FONT}`;
      const cw = ctx.measureText(name).width + 30;
      ctx.save();
      if (!on) ctx.globalAlpha *= C.lv1Rest;
      inkBox(ctx, cx, y + 194, cw, 44, { fill: C.lv1[scope], stroke: on ? C.ink : C.muted, line: on ? 2.2 : 1.3 });
      ctx.restore();
      label(ctx, name, cx + cw / 2, y + 217, 22, C.ink, { weight: on ? 700 : 500, align: "center" });
      cx += cw + 9;
    });
    // 二级分类与话术行
    const head = (name, hy, open) => {
      inkBox(ctx, x + 10, hy, w - 20, 42, { fill: open ? C.peach : C.tab, stroke: C.ink, line: 1.8 });
      const ax = x + 26;
      const ay = hy + 21;
      stroke(ctx, open ? [[ax - 6, ay - 3], [ax, ay + 4], [ax + 6, ay - 3]] : [[ax - 3, ay - 6], [ax + 4, ay], [ax - 3, ay + 6]], C.ink, 2.2);
      label(ctx, name, x + 42, hy + 22, 22, C.ink, { weight: 700 });
    };
    if (s.results) resultsHead(ctx, C, s.rows.length, s.results, x + 20, y + 276, w - 40);
    else head(s.section, y + 254, true);
    let ry = y + PAINT.rowY;
    s.rows.forEach((row, index) => {
      const enter = row.enter ?? 1;
      if (enter <= 0) return;
      ctx.save();
      ctx.globalAlpha *= enter;
      paintRow(ctx, C, s.results ? { num: false, ...row } : row, index, x + (1 - enter) * 80, ry, w);
      ctx.restore();
      ry += PAINT.rowH * enter;
    });
    (s.closed ?? []).forEach((name, index) => head(name, ry + 8 + index * 50, false));
    // 常用短语、搜索、底栏
    let qx = x + 14;
    ["你好～", "好的", "感谢您", "+"].forEach((name) => {
      ctx.font = `500 20px ${FONT}`;
      const qw = ctx.measureText(name).width + 24;
      inkBox(ctx, qx, y + h - 166, qw, 38, { fill: name === "+" ? C.peach : C.chip, stroke: C.ink, line: 1.5 });
      label(ctx, name, qx + qw / 2, y + h - 146, 20, C.ink, { align: "center" });
      qx += qw + 8;
    });
    inkBox(ctx, x + 12, y + h - 116, w - 24, 48, { fill: C.paper, stroke: s.search?.focus ? C.cloud : C.ink, line: s.search?.focus ? 3 : 1.8 });
    searchField(ctx, C, s.search, x + 34, y + h - 92);
    label(ctx, "话术精灵 SoftTalk", x + 18, y + h - 34, 20, C.ink);
    ctx.restore();
  };

  /* 「编辑话术」窗口（画布版）：lines 是答案的每一行（runs 的写法），caret 是光标前面那几段字，press 是保存键按下 0–1。 */
  const paintEditor = (ctx, theme, { x, y, w }, { title, lines, caret, press = 0 }) => {
    const C = PAINT_COLORS[theme];
    const h = 150 + lines.length * 42;
    ctx.save();
    inkBox(ctx, x, y, w, h, { fill: C.paper, stroke: C.ink, line: 2.6, r: 12 });
    label(ctx, "编辑话术", x + 18, y + 30, 23, C.ink, { weight: 700 });
    label(ctx, title, x + w - 18, y + 30, 20, C.muted, { align: "right" });
    inkBox(ctx, x + 16, y + 54, w - 32, lines.length * 42 + 20, { fill: C.frame, stroke: C.cloud, line: 2.4 });
    lines.forEach((parts, index) => runs(ctx, parts.map((part) => ({ weight: 700, color: C.ink, ...part })), x + 30, y + 86 + index * 42, 29, w - 50));
    if (caret) {
      ctx.font = `700 29px ${FONT}`;
      ctx.fillStyle = C.hot;
      ctx.fillRect(x + 31 + ctx.measureText(caret).width, y + 69, 3, 34);
    }
    const s = 1 - press * 0.08;
    ctx.translate(x + w - 64, y + h - 36);
    ctx.scale(s, s);
    inkBox(ctx, -46, -21, 92, 42, { fill: C.fill, stroke: C.ink });
    label(ctx, "保存", 0, 1, 22, C.onFill, { weight: 700, align: "center" });
    ctx.restore();
  };

  const api = { SCOPES, PLANE, esc, segmentsOf, filesOf, isRich, rowHtml, treeHtml, resultsHtml, keycap, tabsHtml, digitsHtml, chipsHtml, phrasesHtml, panelHtml, PAINT, PAINT_COLORS, inkBox, paint, paintBar, paintEditor };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.ClientPanel = api;
})();
