/* 首页工作台：复刻客户端的操作路径（话术域 → 套号 → 一级分类 → 二级分类 → 话术 → 改 / 发），右边是话术精灵，左边是五个平台的聊天窗口。
   数据只存在于当前页面内存，不发起任何请求。自动演示在 demo-tour.js，它点的也是这里的真按钮。 */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const { SCOPES, DEFAULT_CATEGORY, OPENINGS, SHOPFRONTS } = globalThis.SOFTTALK_DEMO;
  const { esc, rowHtml, treeHtml, resultsHtml, keycap, digitsHtml, chipsHtml, segmentsOf, filesOf, isRich } = globalThis.ClientPanel;
  const { SKINS, LAMPLIGHT, dims, draw } = globalThis.PlatformChat;

  // 客户端逐段发送的间隔（phrase_sequence.SEND_INTERVAL_MS）。
  const SEND_INTERVAL_MS = 500;
  const SEND_DELAY_MS = 520;
  const PREVIEW_DELAY_MS = 350;
  const LONG_PRESS_MS = 480;

  const CUSTOMER_REPLIES = [
    "运费险有吗？不满意可以退换吗？",
    "好的，那就放心了。现在有优惠活动吗？",
    "我比较急，今天下单能当天发货吗？",
    "明白了，已经拍下！麻烦帮我备注一下是送人的礼物～",
    "收到货啦！质量很不错，跟描述完全一致，很满意！",
    "好评已给！感谢你们的耐心服务，下次还来～",
  ];

  // 只能用手指点的设备：没有双击、右键和键盘，点一下话术就贴进去、长按出菜单，而且不弹出键盘挡住画面。
  const FINGER = matchMedia("(hover: none) and (pointer: coarse)").matches;
  const INVITE = FINGER ? "换你试试：长按话术能改，点纸飞机就发" : "换你试试：右键话术能改，点纸飞机就发";

  /* ---------- 状态 ---------- */
  const state = {
    scope: "team",
    set: 0,
    category: DEFAULT_CATEGORY,
    query: "",
    // 数字选择态：在哪个搜索框里按过 Tab（客户端 search_result_digit_selection）。
    digitSurface: null,
    // 焦点进过吸附栏（客户端「最近搜索」只在面板激活时显示）。
    barActive: false,
    history: [],
    epoch: 0,
    platform: "tm",
    // 双击贴进输入框、还没发出去的图片与附件：{ images: [名称], files: [{ name, size }] } 或 null。
    staged: null,
    editing: null,
    // 自动演示时：不抢焦点、客户不接话
    quiet: false,
  };

  let rows = [];
  let barRows = [];
  // 当前搜索命中的完整信息（含来源坐标），用完命中要按客户端定位回那条话术。
  let panelHits = [];
  let barHits = [];
  // 被改过的话术的原文，重置时还原
  const originals = new Map();

  const sets = () => SCOPES[state.scope].sets;
  const categories = () => sets()[state.set].categories;
  const currentCategory = () => categories()[state.category];

  const el = {
    chat: $("demo-chat"),
    frame: $("demo-frame"),
    log: $("demo-log"),
    input: $("demo-input"),
    inputHint: $("demo-input-hint"),
    media: $("demo-input-media"),
    send: $("demo-send-btn"),
    chatTabs: $("demo-chat-tabs"),
    speaker: $("demo-say"),
    caption: $("demo-caption"),
    reset: $("demo-reset"),
    dock: $("demo-dock"),
    app: $("demo-app"),
    tabs: $("demo-tabs"),
    digits: $("demo-digits"),
    chips: $("demo-chips"),
    tree: $("demo-list"),
    phrases: $("demo-phrases"),
    search: $("demo-search"),
    sprite: $("demo-sprite"),
    note: $("demo-note"),
    menu: $("demo-menu"),
    editor: $("demo-editor"),
    editorName: $("demo-editor-name"),
    editorText: $("demo-editor-text"),
    editorCancel: $("demo-editor-cancel"),
    bar: $("demo-attached"),
    barResults: $("demo-attached-results"),
    barTitle: $("demo-attached-title"),
    barHint: $("demo-attached-hint"),
    barClose: $("demo-attached-close"),
    barList: $("demo-attached-list"),
    barInput: $("demo-attached-input"),
    barClear: $("demo-attached-clear"),
    barToggle: $("demo-attached-toggle"),
    barQuick: $("demo-attached-quick"),
    barHistory: $("demo-attached-history"),
    barHistoryChips: $("demo-attached-history-chips"),
    barHistoryClear: $("demo-attached-history-clear"),
  };
  const ctx = el.frame.getContext("2d");

  const focus = (node) => {
    if (!state.quiet) node.focus({ preventScroll: true });
  };
  // 小精灵对访客说一句：换了新话才点一下头、气泡轻轻弹一下（减少动效时只换字，见 home-stage.css）
  const say = (text) => {
    if (el.caption.textContent === text) return;
    el.caption.textContent = text;
    el.speaker.classList.remove("stage-say--new");
    void el.speaker.offsetWidth;
    el.speaker.classList.add("stage-say--new");
  };

  /* ---------- 聊天窗口的外壳：画布 ---------- */
  // 画好以后按返回的矩形把消息区、输入框、发送键这些真元素摆到位。
  let pressed = 0;
  let boxW = 0;
  let boxH = 0;
  const drawChat = () => {
    if (!boxW || !boxH) return;
    const key = state.platform;
    const shop = SHOPFRONTS[key];
    const [[customer, time], ...others] = shop.people;
    const phone = boxW < 520;
    const k = phone ? 1 : 1.2;
    const w = boxW / k;
    const h = boxH / k;
    const o = {
      list: w > 560,
      side: w > 800 && shop.side.length ? "order" : null, // 微信没有订单栏
      sideW: 200,
      inputH: phone ? 96 : 128,
      headH: phone ? 34 : 40,
      agent: !phone,
      notice: !phone,
      pddAlert: !phone,
      tidy: phone,
      customer,
      tint: shop.tint,
      people: [[customer, time, threads[key].last], ...others],
      goods: shop.side,
      served: shop.served,
      reply: shop.reply,
      shops: [{}, {}, {}],
      active: 0,
      typing: el.input.value.trim() !== "" || Boolean(state.staged),
      placeholder: false,
      press: pressed,
    };
    const d = dims(key, o);
    const ratio = Math.min(devicePixelRatio || 1, 3);
    el.frame.width = Math.round(boxW * ratio);
    el.frame.height = Math.round(boxH * ratio);
    ctx.setTransform(ratio * k, 0, 0, ratio * k, 0, 0);
    const at = draw(ctx, key, { x: d.left + 0.5, y: d.top + 0.5, w: w - d.left - d.sideW - 1, h: h - d.top - 1 }, o);
    const inset = (r) => [r.y, w - r.x - r.w, h - r.y - r.h, r.x].map((v) => `${Math.round(v * k)}px`).join(" ");
    const put = (name, r) => el.chat.style.setProperty(name, inset(r));
    put("--log", at.msgs);
    put("--text", { x: at.text.x - 4, y: at.text.y - 2, w: at.input.w - 20, h: at.send.y - at.text.y - 2 });
    put("--send", at.send);
    put("--media", { x: at.msgs.x, y: at.input.y - 34, w: at.msgs.w, h: 34 });
  };
  const dressChat = () => {
    const skin = SKINS[state.platform];
    el.chat.dataset.platform = state.platform;
    [["--in", skin.in], ["--in-line", skin.inLine], ["--own", skin.own], ["--plat", skin.accent]].forEach(([name, value]) => el.chat.style.setProperty(name, value));
    el.chatTabs.style.setProperty("--plat", skin.accent);
    drawChat();
  };

  /* ---------- 渲染：话术精灵 ---------- */
  const renderTabs = () => {
    el.app.dataset.scope = state.scope;
    el.tabs.querySelectorAll(".app-tab").forEach((tab) => {
      const active = tab.dataset.scope === state.scope;
      tab.classList.toggle("app-tab--active", active);
      tab.setAttribute("aria-pressed", String(active));
    });
  };
  const renderDigits = () => {
    el.digits.innerHTML = digitsHtml(sets().map((set) => set.name), state.query ? -1 : state.set);
  };
  const renderChips = () => {
    el.chips.innerHTML = chipsHtml(categories().map((category) => category.label), state.query ? -1 : state.category);
  };

  // 命中来源照客户端 search_result_source：话术域·套号｜一级分类 > 二级分类（在悬停预览里显示）。
  const hitPath = (scopeKey, setNo, lv1, lv2) =>
    `${{ team: "团队", personal: "个人", local: "离线" }[scopeKey]}·${setNo === 0 ? "默认" : `第${setNo}套`}｜${lv1} > ${lv2}`;

  // 搜索沿着「话术域 → 套号 → 一级分类 → 二级分类」走完全部话术。
  const searchHits = (keyword) => {
    const hits = [];
    Object.entries(SCOPES).forEach(([scopeKey, scope]) =>
      scope.sets.forEach((set, setNo) =>
        set.categories.forEach((category, categoryIndex) =>
          category.sections.forEach((section, sectionIndex) =>
            section.items.forEach((item) => {
              if (!`${item.title} ${item.text}`.toLowerCase().includes(keyword)) return;
              hits.push({
                item,
                path: hitPath(scopeKey, setNo, category.label, section.title),
                // 用完命中要定位回这里（客户端 locate_faqs_in_main_by_ids）。
                at: { scope: scopeKey, set: setNo, category: categoryIndex, section: sectionIndex },
              });
            }),
          ),
        ),
      ),
    );
    return hits;
  };

  const RESULT_DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
  const hitRows = (hits, surface, query) =>
    hits.length
      ? hits
          .map((hit, index) =>
            rowHtml(hit.item, index, { query, count: hit.item.count, digit: digitMode(surface) ? RESULT_DIGITS[index] : "" }),
          )
          .join("")
      : `<p class="app-empty">没有匹配结果</p>`;

  const renderTree = () => {
    // 重建前记住焦点在第几行：切套、切分类、数字发送都是键盘操作，重建后要把焦点还回列表。
    const focusIndex = [...el.tree.querySelectorAll(".app-row")].indexOf(document.activeElement);
    hideNote();
    if (state.query) {
      panelHits = searchHits(state.query);
      rows = panelHits.map((hit) => hit.item);
      el.tree.innerHTML = (rows.length ? resultsHtml(rows.length, resultHint("panel", rows.length)) : "") + hitRows(panelHits, "panel", state.query);
    } else {
      const tree = treeHtml(currentCategory());
      rows = tree.items;
      el.tree.innerHTML = tree.html;
    }
    if (focusIndex >= 0) {
      const nodes = el.tree.querySelectorAll(".app-row");
      nodes[Math.min(focusIndex, nodes.length - 1)]?.focus({ preventScroll: true });
    }
    placeSprite();
  };

  // 小精灵站在选中的那一行上；没有选中（或那一行滚出去了）就回右下角的家。
  const placeSprite = () => {
    const row = el.tree.querySelector(".app-row--selected");
    let lift = 0;
    if (row) {
      const list = el.tree.getBoundingClientRect();
      const box = row.getBoundingClientRect();
      const home = el.app.getBoundingClientRect().bottom - 5;
      if (box.top >= list.top + 20 && box.bottom <= list.bottom + 2) lift = Math.round(box.top + 5 - home);
    }
    el.sprite.style.transform = lift ? `translateY(${lift}px)` : "";
    window.softtalkLamp?.follow(600);
  };

  /* ---------- 搜索与数字选择态（主界面与吸附栏共用） ---------- */
  // 对应客户端 search_result_digit_selection：在有结果的搜索框里按 Tab 冻结前十条，显示 1–9、0，再按数字直接发送。
  // 提示语照客户端（#3661）：一次只教下一步；手机没有这些键，换成手指的说法。
  const HINT = {
    idle: FINGER ? "搜索话术" : "Alt+Q 定位搜索栏",
    empty: "输入关键词搜索",
    tab: FINGER ? "点纸飞机直接发送" : `按 ${keycap("Tab")} 固定结果 → 按数字发送`,
    digits: "按数字直接发送 · Esc 退出",
  };
  const digitMode = (surface) => state.digitSurface === surface;
  const resultHint = (surface, count) => (count ? (digitMode(surface) ? HINT.digits : HINT.tab) : "");
  const surfaceHasHits = (surface) =>
    surface === "panel" ? Boolean(state.query) && panelHits.length > 0 : el.barInput.value.trim() !== "" && barHits.length > 0;
  const refreshSurface = (surface) => (surface === "panel" ? renderTree() : renderBar());

  const exitDigitMode = () => {
    if (!state.digitSurface) return false;
    const surface = state.digitSurface;
    state.digitSurface = null;
    refreshSurface(surface);
    return true;
  };

  const surfaceOf = (surface) => (surface === "panel" ? [el.tree, rows, usePanelHit] : [el.barList, barRows, useBarHit]);

  const sendHit = (surface, index) => {
    const [container, items, use] = surfaceOf(surface);
    const item = items[index];
    if (!item) return;
    const node = container.querySelectorAll(".app-row")[index];
    selectIn(container, node);
    sendItem(item, node);
    use(item);
  };
  // 回车＝发送选中的那条命中；没有选中就发第一条（客户端 _handle_enter_key）。
  const sendEnterHit = (surface) => {
    const selected = surfaceOf(surface)[0].querySelector(".app-row--selected");
    sendHit(surface, selected ? Number(selected.dataset.key) : 0);
  };
  const sendDigitHit = (surface, digit) => sendHit(surface, digit === "0" ? 9 : Number(digit) - 1);

  // 顶部数字键与小键盘都要认（客户端 QKeySequence 两者都匹配）。
  const readDigit = (event) => /^(?:Digit|Numpad)([0-9])$/.exec(event.code)?.[1] ?? (/^[0-9]$/.test(event.key) ? event.key : "");
  const composing = (event) => event.isComposing || event.keyCode === 229;

  // 搜索框键盘：回车发送、Tab 进数字态、数字直接发送、Esc 先退数字态再清搜索（与客户端一致）。
  const bindSearch = (input, surface) => {
    input.addEventListener("keydown", (event) => {
      if (composing(event)) return;
      if (event.key === "Enter") {
        if (!input.value.trim()) return;
        event.preventDefault();
        sendEnterHit(surface);
        return;
      }
      // 空框或没有命中时 Tab 照常走焦点，键盘用户不会被困在这里。
      if (event.key === "Tab" && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
        if (!surfaceHasHits(surface) || digitMode(surface)) return;
        event.preventDefault();
        state.digitSurface = surface;
        refreshSurface(surface);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        if (exitDigitMode()) return;
        clearSearch(surface);
        // Esc 退出搜索后主界面把焦点交给话术列表，吸附栏把焦点还给聊天输入框。
        if (surface === "panel") focus(el.tree.querySelector(".app-row") ?? el.tree);
        else focus(el.input);
        return;
      }
      if (!digitMode(surface)) return;
      const plain = !event.ctrlKey && !event.metaKey && !event.altKey;
      const digit = plain ? readDigit(event) : "";
      if (digit) {
        event.preventDefault();
        sendDigitHit(surface, digit);
        return;
      }
      // 只有会改变文字的按键才退出数字态（_deactivate_digit_selection_for_edit_key）。
      if (event.key === "Backspace" || event.key === "Delete" || (plain && event.key.length === 1)) exitDigitMode();
    });
    input.addEventListener("focus", () => (input.placeholder = HINT.empty));
    input.addEventListener("blur", () => (input.placeholder = HINT.idle));
  };

  const render = () => {
    renderTabs();
    renderDigits();
    renderChips();
    renderTree();
    renderBar();
  };

  /* ---------- 底部吸附栏 ---------- */
  const BAR_HISTORY_MAX = 8;
  const HISTORY_DISPLAY_CHARS = 12;

  const renderBarHistory = () => {
    // 有历史 + 输入框为空 + 焦点在吸附栏里才显示（客户端 build_search_history_visibility_plan）。
    el.barHistory.hidden = state.history.length === 0 || el.barInput.value.trim() !== "" || !state.barActive;
    el.barHistoryChips.innerHTML = state.history
      .map((keyword) => {
        const label = keyword.length > HISTORY_DISPLAY_CHARS ? `${keyword.slice(0, HISTORY_DISPLAY_CHARS)}…` : keyword;
        return `<button class="app-chip" type="button" data-history="${esc(keyword)}" title="${esc(keyword)}">${esc(label)}</button>`;
      })
      .join("");
  };
  // 用过一次才记进「最近搜索」。
  const recordHistory = (keyword) => {
    const text = keyword.trim().slice(0, 40);
    if (!text) return;
    state.history = [text, ...state.history.filter((item) => item !== text)].slice(0, BAR_HISTORY_MAX);
    renderBarHistory();
  };

  const renderBar = () => {
    const query = el.barInput.value.trim().toLowerCase();
    barHits = query ? searchHits(query) : [];
    barRows = barHits.map((hit) => hit.item);
    el.barClear.hidden = el.barResults.hidden = query === "";
    el.barTitle.textContent = `搜索结果 · ${barHits.length}`;
    el.barHint.innerHTML = resultHint("bar", barHits.length);
    el.barList.innerHTML = query ? hitRows(barHits, "bar", query) : "";
    renderBarHistory();
  };

  const clearSearch = (surface) => {
    if (digitMode(surface)) state.digitSurface = null;
    if (surface === "bar") {
      el.barInput.value = "";
      renderBar();
      return;
    }
    state.query = "";
    el.search.value = "";
    renderDigits();
    renderChips();
    renderTree();
  };

  // 收起后只剩聊天窗口右下角一个小按钮。
  const setBarCollapsed = (collapsed) => {
    el.bar.classList.toggle("attached--collapsed", collapsed);
    el.barToggle.textContent = collapsed ? "‹" : "›";
    el.barToggle.title = collapsed ? "展开吸附栏" : "收起吸附栏";
    el.barToggle.setAttribute("aria-label", el.barToggle.title);
    if (collapsed) clearSearch("bar");
  };

  const useBarHit = (item) => {
    recordHistory(el.barInput.value);
    const hit = barHits[barRows.indexOf(item)];
    clearSearch("bar");
    locateHit(hit);
  };
  // 主界面搜索里用了命中：记一条历史 → 退出搜索 → 定位到刚用过的那条。不在搜索态时不动搜索。
  const usePanelHit = (item) => {
    if (!state.query) return;
    recordHistory(el.search.value);
    locateHit(panelHits[rows.indexOf(item)]);
  };
  // 客户端用完命中就切到它所在的话术域、套号、一级分类，只展开那个二级分类，再选中那一行。
  const locateHit = (hit) => {
    if (!hit) return;
    const { scope, set, category, section } = hit.at;
    Object.assign(state, { scope, set, category, query: "", digitSurface: null });
    currentCategory().sections.forEach((item, index) => (item.open = index === section));
    el.search.value = "";
    render();
    const node = rowOf(hit.item);
    selectIn(el.tree, node);
    focus(node);
  };
  const rowOf = (item) => el.tree.querySelectorAll(".app-row")[rows.indexOf(item)];

  /* ---------- 聊天 ---------- */
  // 每个平台一份聊天记录，切走再切回来还在；回复回到话术发出去的那个窗口。
  const threads = {};
  const openThreads = () => {
    el.log.textContent = "";
    Object.entries(OPENINGS).forEach(([key, opening]) => {
      const node = document.createElement("div");
      node.className = "chat-thread";
      node.hidden = key !== state.platform;
      threads[key] = { node, replied: 0, waiting: 0, busy: false, last: "" };
      el.log.append(node);
      addMessage(key, `<p class="bubble">${esc(opening)}</p>`, false);
    });
  };
  const scrollLog = () => {
    el.log.scrollTop = el.log.scrollHeight;
  };
  const addMessage = (key, html, out, still) => {
    const row = document.createElement("div");
    row.className = out ? "msg msg--out" : "msg";
    if (!still) row.classList.add("msg--new");
    row.innerHTML = out ? `${html}<span class="msg-read">已读</span>` : html;
    threads[key].node.append(row);
    // 会话列表里的预览跟着最后一条走（正在输入的三个点不算）
    const last = row.querySelector(".bubble, .msg-pic, .msg-file");
    if (last) threads[key].last = last.matches(".bubble") ? last.textContent : last.matches(".msg-pic") ? "[图片]" : "[文件]";
    if (key === state.platform) {
      scrollLog();
      drawChat();
    }
    return row;
  };

  const PICTURE = `<svg viewBox="0 0 48 36" aria-hidden="true"><rect x="1" y="1" width="46" height="34" rx="3" /><circle cx="15" cy="12" r="4" /><path d="M4 32 17 19l8 8 7-6 12 11" /></svg>`;
  const blockHtml = (block) => {
    if (block.text !== undefined) return `<p class="bubble">${esc(block.text)}</p>`;
    if (block.image !== undefined) return `<figure class="msg-pic">${PICTURE}${esc(block.image)}</figure>`;
    return `<div class="msg-file"><span>${esc(block.file.name)}<small>${esc(block.file.size)}</small></span><b>PDF</b></div>`;
  };

  // 按步发出：每一步是同一条消息里的内容，步与步之间隔 SEND_INTERVAL_MS；全部发完客户才接话。
  const postSteps = (steps, firstDelay) => {
    const { epoch, platform } = state;
    steps.forEach((step, index) =>
      setTimeout(() => {
        if (epoch !== state.epoch) return;
        step.forEach((block) => addMessage(platform, blockHtml(block), true));
        el.reset.hidden = false;
        if (index === steps.length - 1) scheduleReply(platform);
      }, firstDelay + index * SEND_INTERVAL_MS),
    );
  };

  const renderStaged = () => {
    const { staged } = state;
    el.media.hidden = !staged;
    el.media.innerHTML = staged
      ? [...staged.images.map((name) => `[图片] ${name}`), ...staged.files.map((file) => `[文件] ${file.name}`)]
          .map((label) => `<span class="chat-media-item">${esc(label)}</span>`)
          .join("") + `<button class="chat-media-clear" type="button" aria-label="移除输入框里的图片和文件">×</button>`
      : "";
    drawChat();
  };
  const setInput = (text) => {
    el.input.value = text;
    drawChat();
  };
  const pressSend = () => {
    pressed = 1;
    drawChat();
    setTimeout(() => {
      pressed = 0;
      drawChat();
    }, 140);
  };

  // 粘贴 + 回车：文字先落进输入框，再发出去。
  const sendText = (text) => {
    if (!text) return;
    const { epoch, platform } = state;
    setInput(text);
    focusInput();
    setTimeout(() => {
      if (epoch !== state.epoch) return;
      // 只清掉「还是这条话术」的输入框：手快的人可能已经在打下一条了。
      if (platform === state.platform && el.input.value.trim() === text.trim()) {
        setInput("");
        pressSend();
      }
      addMessage(platform, blockHtml({ text }), true);
      el.reset.hidden = false;
      scheduleReply(platform);
    }, SEND_DELAY_MS);
  };
  const focusInput = () => {
    if (!FINGER) focus(el.input);
  };

  // 点纸飞机：纯文字照旧；带图片或附件的按客户端 build_execution_plan 逐段发出，附件放在最后。
  const sendItem = (item) => {
    if (!isRich(item)) {
      sendText(item.text);
      return;
    }
    const steps = segmentsOf(item).map((segment) => [
      ...(segment.text ? [{ text: segment.text }] : []),
      ...(segment.images ?? []).map((image) => ({ image })),
    ]);
    if (filesOf(item).length) steps.push(filesOf(item).map((file) => ({ file })));
    postSteps(steps, SEND_DELAY_MS);
  };

  // 聊天窗口自己的发送（回车或发送键）：文字连同贴进来的图片、附件一起发出。
  const sendInput = () => {
    const text = el.input.value.trim();
    const { staged } = state;
    if (!text && !staged) return;
    state.staged = null;
    el.input.value = "";
    renderStaged();
    pressSend();
    postSteps([[...(text ? [{ text }] : []), ...(staged?.images ?? []).map((image) => ({ image })), ...(staged?.files ?? []).map((file) => ({ file }))]], 0);
  };

  // 双击＝只粘贴，整条内容落到输入框，不发送。
  const pasteItem = (item) => {
    state.staged = isRich(item)
      ? { images: segmentsOf(item).flatMap((segment) => segment.images ?? []), files: filesOf(item) }
      : null;
    el.input.value = segmentsOf(item).map((segment) => segment.text).filter(Boolean).join("\n");
    renderStaged();
    focusInput();
  };

  // 客户回复排队：每条发出去的话术都有一条回复，一条接一条，不抢答也不漏。
  const scheduleReply = (key) => {
    if (state.quiet) return;
    threads[key].waiting += 1;
    drainReplies(key);
  };
  const drainReplies = (key) => {
    const thread = threads[key];
    if (thread.busy || thread.waiting <= 0) return;
    thread.busy = true;
    const { epoch } = state;
    setTimeout(() => {
      if (epoch !== state.epoch) return;
      const dots = addMessage(key, `<span class="typing"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></span>`, false);
      setTimeout(() => {
        if (epoch !== state.epoch) return;
        dots.remove();
        addMessage(key, blockHtml({ text: CUSTOMER_REPLIES[thread.replied % CUSTOMER_REPLIES.length] }), false);
        thread.replied += 1;
        thread.waiting -= 1;
        thread.busy = false;
        drainReplies(key);
      }, 900);
    }, 350);
  };

  const setPlatform = (key) => {
    state.platform = key;
    el.chatTabs.querySelectorAll(".stage-tab").forEach((tab) => {
      const on = tab.dataset.platform === key;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    Object.entries(threads).forEach(([name, thread]) => (thread.node.hidden = name !== key));
    dressChat();
    scrollLog();
  };

  /* ---------- 悬停预览 ---------- */
  let noteTimer = 0;
  const hideNote = () => {
    clearTimeout(noteTimer);
    el.note.hidden = true;
  };
  const showNote = (node) => {
    const item = rows[Number(node.dataset.key)];
    if (!item) return;
    const path = state.query
      ? panelHits[Number(node.dataset.key)].path
      : hitPath(state.scope, state.set, currentCategory().label, currentCategory().sections.find((section) => section.open).title);
    el.note.innerHTML = `<strong>${esc(item.title)}</strong><small>${esc(path)}${item.count ? ` · 用过 ${item.count} 次` : ""}</small>${segmentsOf(item)
      .map((segment) => esc(segment.text) + "［图片］".repeat(segment.images?.length ?? 0))
      .concat(filesOf(item).map((file) => `附件：${esc(file.name)}`))
      .join("<br />")}`;
    el.note.hidden = false;
    const dock = el.dock.getBoundingClientRect();
    const top = node.getBoundingClientRect().top - dock.top;
    Object.assign(el.note.style, { right: "calc(100% + 10px)", top: `${Math.max(0, Math.min(top - 8, dock.height - el.note.offsetHeight))}px` });
  };
  el.tree.addEventListener("pointerover", (event) => {
    if (event.pointerType !== "mouse" || state.quiet) return;
    const node = event.target.closest(".app-row");
    hideNote();
    if (node && el.menu.hidden && el.editor.hidden) noteTimer = setTimeout(showNote, PREVIEW_DELAY_MS, node);
  });
  el.tree.addEventListener("pointerleave", hideNote);
  el.tree.addEventListener("scroll", () => {
    hideNote();
    placeSprite();
  }, { passive: true });

  /* ---------- 右键菜单与编辑话术 ---------- */
  let menuItem = null;
  const closeMenu = () => {
    el.menu.hidden = true;
  };
  const openMenu = (node, x, y) => {
    hideNote();
    selectIn(el.tree, node);
    menuItem = rows[Number(node.dataset.key)];
    el.menu.hidden = false;
    const dock = el.dock.getBoundingClientRect();
    const left = Math.max(4, Math.min(x - dock.left, dock.width - el.menu.offsetWidth - 4));
    const top = Math.max(0, Math.min(y - dock.top, dock.height - el.menu.offsetHeight));
    Object.assign(el.menu.style, { left: `${left}px`, top: `${top}px` });
    focus(el.menu.querySelector(".menu-item"));
  };
  const closeEditor = () => {
    el.editor.hidden = true;
    state.editing = null;
  };
  const openEditor = (item) => {
    state.editing = item;
    el.editorName.value = item.title;
    el.editorText.value = item.text;
    el.editor.hidden = false;
    focus(el.editorText);
  };
  const saveEdit = (item, title, text) => {
    if (!originals.has(item)) originals.set(item, { title: item.title, text: item.text });
    Object.assign(item, { title, text });
    renderTree();
    renderBar();
    el.reset.hidden = false;
    const node = rowOf(item);
    if (!node) return;
    selectIn(el.tree, node);
    node.classList.add("app-row--saved");
    focus(node);
  };

  el.tree.addEventListener("contextmenu", (event) => {
    const node = event.target.closest(".app-row");
    if (!node) return;
    event.preventDefault();
    const box = node.getBoundingClientRect();
    // 键盘的菜单键没有坐标，从那一行下面弹出来
    openMenu(node, event.clientX || box.left + 60, event.clientY || box.bottom);
  });
  el.menu.addEventListener("click", (event) => {
    const act = event.target.closest(".menu-item")?.dataset.act;
    if (!act) return;
    closeMenu();
    if (act === "edit") openEditor(menuItem);
    else {
      (act === "send" ? sendItem : pasteItem)(menuItem);
      usePanelHit(menuItem);
    }
  });
  el.menu.addEventListener("keydown", (event) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const items = [...el.menu.querySelectorAll(".menu-item")];
    items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus();
  });
  el.editorCancel.addEventListener("click", closeEditor);
  el.editor.addEventListener("submit", (event) => {
    event.preventDefault();
    const item = state.editing;
    const text = el.editorText.value.trim();
    if (!text) {
      el.editorText.focus();
      return;
    }
    closeEditor();
    saveEdit(item, el.editorName.value.trim() || item.title, text);
  });
  document.addEventListener("pointerdown", (event) => {
    if (!el.menu.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || (el.menu.hidden && el.editor.hidden)) return;
    const back = rowOf(state.editing ?? menuItem);
    closeMenu();
    closeEditor();
    if (back) focus(back);
  });

  /* ---------- 话术行：单击选中、双击只粘贴、点纸飞机直接发送 ---------- */
  const selectIn = (container, node) => {
    container.querySelectorAll(".app-row--selected").forEach((row) => row.classList.remove("app-row--selected"));
    node?.classList.add("app-row--selected");
    if (container === el.tree) placeSprite();
  };

  let pressedLong = false;
  const bindRows = (surface) => {
    const [container] = surfaceOf(surface);
    const act = (node, run) => {
      const [, items, use] = surfaceOf(surface);
      const item = items[Number(node.dataset.key)];
      selectIn(container, node);
      if (!run) return;
      run(item);
      use(item);
    };
    container.addEventListener("click", (event) => {
      const node = event.target.closest(".app-row");
      if (!node || pressedLong) return;
      // 手指点一行＝贴进输入框（用 click 不用 pointerdown，滑动列表时才不会误贴）。
      act(node, event.target.closest(".app-row-send") ? sendItem : FINGER ? pasteItem : null);
    });
    container.addEventListener("dblclick", (event) => {
      const node = event.target.closest(".app-row");
      if (FINGER || !node || event.target.closest(".app-row-send")) return;
      act(node, pasteItem);
    });
    container.addEventListener("keydown", (event) => {
      if ((event.key !== "Enter" && event.key !== " ") || event.target.closest(".app-row-send")) return;
      const node = event.target.closest(".app-row");
      if (!node) return;
      event.preventDefault();
      act(node, pasteItem);
    });
  };
  bindRows("panel");
  bindRows("bar");

  // iOS 没有右键也不发 contextmenu：手指按住一行不动，自己数时间。
  let holdTimer = 0;
  el.tree.addEventListener("touchstart", (event) => {
    pressedLong = false;
    const node = event.target.closest(".app-row");
    const { clientX, clientY } = event.touches[0];
    clearTimeout(holdTimer);
    if (!node) return;
    holdTimer = setTimeout(() => {
      pressedLong = true;
      openMenu(node, clientX, clientY);
    }, LONG_PRESS_MS);
  }, { passive: true });
  ["touchmove", "touchend", "touchcancel"].forEach((type) => el.tree.addEventListener(type, () => clearTimeout(holdTimer), { passive: true }));

  /* ---------- 切话术域、套号、分类 ---------- */
  // 同一时刻只展开一个二级分类（expanded_level2_key 是单个键），切走再回来都是第一节展开。
  const resetSections = (category) => category.sections.forEach((section, index) => (section.open = index === 0));
  const goTo = (next) => {
    Object.assign(state, next, { query: "", digitSurface: null });
    el.search.value = "";
    resetSections(currentCategory());
    render();
  };
  const focusSet = (digit) => {
    if (sets()[digit]) goTo({ set: digit, category: 0 });
  };

  el.tabs.addEventListener("click", (event) => {
    const scope = event.target.closest(".app-tab")?.dataset.scope;
    if (scope && scope !== state.scope) goTo({ scope, set: 0, category: 0 });
  });
  el.digits.addEventListener("click", (event) => {
    const digit = event.target.closest("[data-digit]");
    if (digit) focusSet(Number(digit.dataset.digit));
  });
  el.chips.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-category]");
    if (chip) goTo({ category: Number(chip.dataset.category) });
  });
  el.tree.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const head = event.target.closest(".app-lv2-head");
    if (!head) return;
    event.preventDefault();
    head.click();
    el.tree.querySelector(`[data-section="${head.dataset.section}"]`)?.focus({ preventScroll: true });
  });
  el.tree.addEventListener("click", (event) => {
    const head = event.target.closest(".app-lv2-head");
    if (head) {
      const { sections } = currentCategory();
      const index = Number(head.dataset.section);
      const wasOpen = Boolean(sections[index].open);
      sections.forEach((section, at) => (section.open = !wasOpen && at === index));
      renderTree();
    } else if (!event.target.closest(".app-row")) selectIn(el.tree, null);
  });
  el.phrases.addEventListener("click", (event) => sendText(event.target.closest("[data-phrase]")?.dataset.phrase));
  el.barQuick.addEventListener("click", (event) => sendText(event.target.closest("[data-phrase]")?.dataset.phrase));

  /* ---------- 吸附栏 ---------- */
  el.barInput.addEventListener("input", () => {
    if (digitMode("bar")) state.digitSurface = null;
    renderBar();
  });
  el.barClear.addEventListener("click", () => clearSearch("bar"));
  el.barClose.addEventListener("click", () => clearSearch("bar"));
  el.barToggle.addEventListener("click", () => setBarCollapsed(!el.bar.classList.contains("attached--collapsed")));
  el.bar.addEventListener("focusin", () => {
    state.barActive = true;
    renderBarHistory();
  });
  el.bar.addEventListener("focusout", (event) => {
    if (el.bar.contains(event.relatedTarget)) return;
    state.barActive = false;
    renderBarHistory();
  });
  el.barHistoryChips.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-history]");
    if (!chip) return;
    el.barInput.value = chip.dataset.history;
    renderBar();
    el.barInput.focus();
  });
  el.barHistoryClear.addEventListener("click", () => {
    state.history = [];
    renderBarHistory();
  });

  /* ---------- 聊天窗口与搜索框 ---------- */
  el.send.addEventListener("click", sendInput);
  el.media.addEventListener("click", (event) => {
    if (!event.target.closest(".chat-media-clear")) return;
    state.staged = null;
    renderStaged();
    focusInput();
  });
  el.input.addEventListener("input", drawChat);
  // 回车发送，Shift+Enter 换行；输入法选词时的回车不算发送。
  el.input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey || composing(event)) return;
    event.preventDefault();
    sendInput();
  });
  el.search.addEventListener("input", () => {
    state.query = el.search.value.trim().toLowerCase();
    state.digitSurface = null;
    renderDigits();
    renderChips();
    renderTree();
  });
  bindSearch(el.search, "panel");
  bindSearch(el.barInput, "bar");

  el.chatTabs.addEventListener("click", (event) => {
    const tab = event.target.closest(".stage-tab");
    if (tab) setPlatform(tab.dataset.platform);
  });
  el.chatTabs.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const keys = [...el.chatTabs.querySelectorAll(".stage-tab")].map((tab) => tab.dataset.platform);
    setPlatform(keys[(keys.indexOf(state.platform) + step + keys.length) % keys.length]);
    el.chatTabs.querySelector('[aria-selected="true"]').focus();
  });

  /* ---------- 「… 等所有聊天窗口」：鼠标指着、键盘停着、点一下都能看；点别处或按 Esc 收起 ---------- */
  const more = $("demo-more");
  const moreBtn = $("demo-more-btn");
  const moreCard = $("demo-more-card");
  let morePinned = false; // 点开的：鼠标移走也不收
  const showMore = (open, pinned = false) => {
    morePinned = open && pinned;
    moreCard.hidden = !open;
    moreBtn.setAttribute("aria-expanded", String(open));
  };
  more.addEventListener("pointerenter", (event) => event.pointerType === "mouse" && moreCard.hidden && showMore(true));
  more.addEventListener("pointerleave", (event) => event.pointerType === "mouse" && !morePinned && showMore(false));
  moreBtn.addEventListener("focus", () => moreBtn.matches(":focus-visible") && showMore(true, true));
  moreBtn.addEventListener("blur", () => showMore(false));
  // 指着已经开了，第一下点是留住，再点才收
  moreBtn.addEventListener("click", () => showMore(!morePinned, true));
  document.addEventListener("pointerdown", (event) => !more.contains(event.target) && showMore(false));
  document.addEventListener("keydown", (event) => event.key === "Escape" && showMore(false));

  /* ---------- 全局快捷键 ---------- */
  // 话术面板完全不在视野里才滚过去（窄屏上整个工作台比屏幕高，不能拿它判断）。
  const revealPanel = () => {
    const box = el.app.getBoundingClientRect();
    if (box.top < innerHeight && box.bottom > 0) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.app.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  };
  document.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey) return;
    // Alt+Q 用 event.code：中文输入法或别的键盘布局下也是同一个键。
    if (event.altKey && !event.shiftKey && event.code === "KeyQ") {
      event.preventDefault();
      revealPanel();
      el.search.focus({ preventScroll: true });
      return;
    }
    // 数字键是窗口级快捷键：没在打字就生效。数字选择态时发送第 N 条，否则切换套话术。
    const digit = event.altKey || event.shiftKey ? "" : readDigit(event);
    if (!digit || event.target.closest?.("input, textarea, [contenteditable]")) return;
    event.preventDefault();
    const surface = event.target.closest?.(".attached") ? "bar" : "panel";
    if (digitMode(surface)) {
      sendDigitHit(surface, digit);
      return;
    }
    focusSet(Number(digit));
    revealPanel();
  });

  const reset = () => {
    originals.forEach((original, item) => Object.assign(item, original));
    originals.clear();
    closeMenu();
    closeEditor();
    Object.assign(state, { epoch: state.epoch + 1, history: [], barActive: false, staged: null, platform: "tm" });
    Object.values(SCOPES).forEach((scope) => scope.sets.forEach((set) => set.categories.forEach(resetSections)));
    openThreads();
    el.input.value = "";
    el.barInput.value = "";
    setBarCollapsed(false);
    renderStaged();
    goTo({ scope: "team", set: 0, category: DEFAULT_CATEGORY });
    setPlatform("tm");
    say(INVITE);
    el.reset.hidden = true;
  };
  el.reset.addEventListener("click", reset);

  /* ---------- 启动 ---------- */
  if (FINGER) {
    el.input.placeholder = "点一下话术就贴进来";
    el.inputHint.innerHTML = "<mark>点一下话术</mark>就贴进来";
    el.search.placeholder = HINT.idle;
  }
  el.chat.style.setProperty("--lamplight", LAMPLIGHT);
  reset();
  new ResizeObserver(([entry]) => {
    boxW = entry.contentRect.width;
    boxH = entry.contentRect.height;
    drawChat();
    placeSprite();
  }).observe(el.chat);

  // 自动演示要用的几个把手；其余都是直接点页面上的真按钮。
  window.softtalkDemo = {
    INVITE,
    FINGER,
    say,
    reset,
    setPlatform,
    saveEdit,
    item: (index) => rows[index],
    rowOf,
    // 不演动作，直接把一句话放进某个平台的聊天记录
    post: (key, text) => addMessage(key, blockHtml({ text }), true, true),
    quiet: (on) => (state.quiet = on),
    closeLayers: () => {
      closeMenu();
      closeEditor();
    },
  };
})();
