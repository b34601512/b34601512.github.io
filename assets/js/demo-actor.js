/* 首页唯一的小精灵：连同它的气泡浮在整个工作台上面，不属于哪一栏，鼠标点得穿。
   say(话, 去处) 换一句话并飘到正在讲的地方附近；落点是算出来的：离去处最近、又不压住按钮、输入框、话术行和聊天消息。
   工作台上弹出东西、来了新消息、页面滚动或变宽，压住了就自己让开。减少动效时不飘，只在待命的位置上换字。 */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const stage = $("demo");
  const actor = $("demo-say");
  const caption = $("demo-caption");
  const chat = $("demo-chat");
  const dock = $("demo-dock");
  const bar = stage.querySelector(".stage-bar--live");
  const nav = document.querySelector(".nav");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const GLIDE_MS = 700; // 同 home-stage.css 里 .stage-say 的过渡
  const STEP = 6; // 找落点的格子
  const GAP = 5; // 离控件至少这么远，上下浮动（say-float）也碰不到
  const WORTH = 150; // 讲解时换个地方要好出这么多才动身，免得来回挪
  const WORTH_IDLE = 40; // 待命时挑剔一点，回到正位
  const BLOCKED = 400; // 压住一个控件的代价
  const CONTROLS = "button, [role='button'], a, input, textarea, .app-row, .menu, .editor, .stage-more-card, .stage-key, .app-note";
  const TEXTS = ".bubble, .msg-pic, .msg-file";

  let place = "perch";
  let at = null; // 左上角，工作台坐标

  // 各个去处：气泡中心想待的那一点（视口坐标）
  const PLACES = {
    // 待命：骑在聊天窗口的上沿，中间偏右；手机上靠上一点，用页签下面那块空地
    perch: (c) => ({ x: c.left + c.width * 0.6, y: c.top + (c.width < 520 ? -24 : 10) }),
    // 改话术：话术列表的左上方（编辑窗会开在它下面）
    edit: (c, d, w) => ({ x: d.left - w / 2, y: d.top + 48 }),
    // 换平台、发送：聊天窗口与话术精灵之间那道缝的上头
    seam: (c, d) => ({ x: d.left, y: d.top }),
    // 搜索：主界面搜索框的左上方，结果列表的外边
    search: (c, d, w) => ({ x: d.left - w / 2, y: $("demo-search").getBoundingClientRect().top - 130 }),
    // 吸附栏：在它上方，给向上展开的结果留出地方
    bar: (c) => ({ x: c.left + c.width / 2, y: c.bottom - 250 }),
  };

  // 看得见的那一块：滚动区里被裁掉的、手机上滚到吸顶页签后面的，都不算
  function seen(node) {
    const box = node.getBoundingClientRect();
    const view = node.parentElement.closest(".chat-log, .app-tree, .attached-list")?.getBoundingClientRect();
    const cover = bar.contains(node) ? null : bar.getBoundingClientRect();
    const hidden = cover && box.top < cover.bottom && box.bottom > cover.top ? cover.bottom : -Infinity;
    return {
      left: box.left,
      right: box.right,
      top: Math.max(box.top, view?.top ?? -Infinity, hidden),
      bottom: Math.min(box.bottom, view?.bottom ?? Infinity),
    };
  }
  const boxes = (selector) => [...stage.querySelectorAll(selector)].map(seen).filter((box) => box.right > box.left && box.bottom > box.top);

  function settle(force = false) {
    const home = stage.getBoundingClientRect();
    const w = actor.offsetWidth;
    const h = actor.offsetHeight;
    // 只在工作台露在屏幕里的那一段上找
    let top = Math.max(home.top, nav.getBoundingClientRect().bottom + GAP);
    let bottom = Math.min(home.bottom, innerHeight - GAP) - h;
    const right = home.right - w;
    if (at && bottom < top) return;
    const goal = PLACES[reduced.matches ? "perch" : place](chat.getBoundingClientRect(), dock.getBoundingClientRect(), w);
    const controls = boxes(CONTROLS);
    const texts = boxes(TEXTS);
    const overlap = (box, x, y) =>
      Math.max(0, Math.min(box.right, x + w) - Math.max(box.left, x)) * Math.max(0, Math.min(box.bottom, y + h) - Math.max(box.top, y));
    const grown = controls.map((box) => ({ left: box.left - GAP, right: box.right + GAP, top: box.top - GAP, bottom: box.bottom + GAP }));
    const cost = (x, y) => {
      let sum = Math.hypot(x + w / 2 - goal.x, y + h / 2 - goal.y);
      for (const box of grown) {
        const area = overlap(box, x, y);
        if (area) sum += BLOCKED + area;
      }
      for (const box of texts) sum += overlap(box, x, y) * 0.1;
      return sum;
    };

    const search = () => {
      const x0 = Math.max(home.left, Math.min(goal.x - w / 2, right));
      const y0 = Math.max(top, Math.min(goal.y - h / 2, bottom));
      let found = { x: x0, y: y0, cost: cost(x0, y0) };
      for (let y = top; y <= bottom; y += STEP) {
        for (let x = home.left; x <= right; x += STEP) {
          const now = cost(x, y);
          if (now < found.cost) found = { x, y, cost: now };
        }
      }
      return found;
    };
    let best = search();
    // 待命时屏幕里实在没有空地（小手机滚到底）：回聊天窗口上沿去，不留下来压着话术
    if (place === "perch" && controls.some((box) => overlap(box, best.x, best.y))) {
      top = home.top;
      bottom = home.bottom - h;
      best = search();
    }
    if (at && !force) {
      const x = at.x + home.left;
      const y = at.y + home.top;
      if (x <= right && y >= top && y <= bottom && cost(x, y) - best.cost < (place === "perch" ? WORTH_IDLE : WORTH)) return;
    }
    at = { x: Math.round(best.x - home.left), y: Math.round(best.y - home.top) };
    actor.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`;
    window.softtalkLamp?.follow(GLIDE_MS + 200);
  }

  let frame = 0;
  const dodge = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      settle();
    });
  };

  // 换了新话才点一下头、气泡轻轻弹一下（减少动效时只换字，见 home-stage.css）
  function say(text, to = "perch") {
    const moved = place !== to;
    place = to;
    const idle = to === "perch";
    actor.classList.toggle("stage-say--idle", idle);
    if (caption.textContent !== text) {
      caption.textContent = text;
      actor.classList.remove("stage-say--new");
      void actor.offsetWidth;
      actor.classList.add("stage-say--new");
    }
    settle(moved);
  }

  // 弹出菜单、编辑窗、搜索结果，或来了新消息；画的鼠标点出的圈不算，不为它重新找落点
  const taps = $("demo-taps");
  new MutationObserver((records) => records.some((record) => record.target !== taps) && dodge()).observe(stage, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden"] });
  new ResizeObserver(dodge).observe(stage);
  let rest = 0;
  addEventListener(
    "scroll",
    () => {
      clearTimeout(rest);
      rest = setTimeout(dodge, 140);
    },
    { passive: true },
  );

  actor.classList.add("stage-say--placed");
  settle(true);
  // 先落好位，再打开过渡：不从角上飞进来
  requestAnimationFrame(() => requestAnimationFrame(() => actor.classList.add("stage-say--glide")));
  window.softtalkActor = { say };
})();
