/* 首页工作台的自动演示。四个场景，页面上各一颗按钮（data-scene）：
   edit 改一句同步（打开页面自己先演这一遍）、send 双击与纸飞机、search 搜索与数字发、bar 吸附搜索栏。
   鼠标是画的，点的是 demo.js 的真按钮、按的是真输入框；访客点一下工作台或按个键，立刻停手，页面原样交给他。
   系统要求减少动效时不自己演：直接摆出改完、发完的样子，点了场景按钮才演。 */
(() => {
  const $ = (id) => document.getElementById(id);
  const demo = window.softtalkDemo;
  const stage = $("demo");
  const hand = $("demo-hand");
  const menu = $("demo-menu");
  const editor = $("demo-editor");
  const editorText = $("demo-editor-text");
  const input = $("demo-input");
  const key = $("demo-key");
  const taps = $("demo-taps");
  const buttons = [...stage.querySelectorAll("[data-scene]")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const OLD = "48";
  const NEW = "24";
  const SHOPS = ["tm", "jd", "pdd"];
  const EDITED = "改了 1 次，每个窗口发的都是新的";

  // 点下去的记号：几个圈、写什么字。圈是手画的一笔，收笔压过起笔一点
  const TAPS = { left: { rings: 1 }, right: { rings: 1, tag: "右键" }, double: { rings: 2, tag: "双击" } };
  const TAP_MS = 900; // 同 home-stage.css 里最长的那段（tap-tag）
  const RING = "M27 3.4C41.6 2.2 54.2 13.2 54.8 28.2 55.3 43 43.8 54.6 29.4 55 14.6 55.4 3.4 44 3.2 29.6 3 15.6 13 4.4 26.4 3.2 31.4 2.8 35.6 3.6 39.4 5.4";

  let run = 0; // 正在演第几遍；换了号，上一遍的后续动作就全部作废
  let playing = "";
  let at = { x: 0, y: 0 }; // 鼠标在工作台里的位置：页面滚动时跟着一起走
  let width = innerWidth;

  const wait = (ms, id) =>
    new Promise((resolve, reject) => setTimeout(() => (id === run ? resolve() : reject(new Error("handed over"))), ms));
  const spot = (node, dx, dy) => {
    const box = node.getBoundingClientRect();
    const home = stage.getBoundingClientRect();
    return { x: box.left - home.left + box.width * dx, y: box.top - home.top + box.height * dy };
  };
  const place = (p) => `translate3d(${p.x}px, ${p.y}px, 0)`;

  // 画的鼠标同时只有一段动画：演完就把终点写进 style、撤掉动画，不留 fill 叠层；中途被撤掉就是访客接手了
  let motion = null;
  function still() {
    motion?.cancel();
    motion = null;
  }
  async function glide(from, to, options, id) {
    still();
    const mine = hand.animate([{ transform: from }, { transform: to }], { ...options, fill: "forwards" });
    motion = mine;
    try {
      await mine.finished;
    } catch (error) {
      if (error.name !== "AbortError") throw error;
    }
    if (id !== run) throw new Error("handed over");
    hand.style.transform = to;
    still();
  }

  async function moveTo(node, ms, id, dx = 0.5) {
    const to = spot(node, dx, 0.55);
    await glide(place(at), place(to), { duration: ms, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }, id);
    at = to;
  }
  // 在箭头尖上留个记号，到时自己拿走。不听 animationend：减少动效时没有动画，记号静静摆着，也得拿走
  function mark(kind) {
    const { rings, tag } = TAPS[kind];
    const tap = document.createElement("div");
    tap.className = "tap";
    tap.dataset.tap = kind;
    tap.style.transform = place(at);
    const ring = (name) => `<svg class="${name}" viewBox="0 0 58 58"><path class="tap-ring-edge" d="${RING}" /><path d="${RING}" /></svg>`;
    tap.innerHTML = ring("tap-ring") + (rings > 1 ? ring("tap-ring tap-ring--second") : "") + (tag ? `<span class="tap-tag">${tag}</span>` : "");
    taps.append(tap);
    setTimeout(() => tap.remove(), TAP_MS);
  }

  // 缩放写在 transform 里、排在位移后面：单独的 scale 属性会连位移一起缩，整只鼠标往左上角窜
  async function click(node, id, action = () => node.click(), kind = "left") {
    const up = place(at);
    const down = `${up} scale(0.9)`;
    await glide(up, down, { duration: 90, easing: "ease-out" }, id);
    if (kind) mark(kind);
    action();
    await glide(down, up, { duration: 90, easing: "ease-in" }, id);
  }
  // 按一个键：先把键帽亮出来，再真的按下去
  async function press(node, id, label, event) {
    key.textContent = label;
    key.hidden = false;
    await wait(650, id);
    node.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...event }));
    await wait(450, id);
    key.hidden = true;
  }
  async function type(node, id, text) {
    for (const letter of text) {
      node.value += letter;
      node.dispatchEvent(new Event("input", { bubbles: true }));
      await wait(190, id);
    }
  }

  const rowOf = (item) => demo.rowOf(item);
  const planeOf = (row) => row.querySelector(".app-row-send");
  const tab = (platform) => stage.querySelector(`.stage-tab[data-platform="${platform}"]`);
  async function sendByPlane(item, ms, id) {
    await moveTo(planeOf(rowOf(item)), ms, id);
    rowOf(item).classList.add("app-row--hover");
    await click(planeOf(rowOf(item)), id);
    await wait(600, id);
  }

  const SCENES = {
    async edit(id) {
      const item = demo.item(0);
      // 右键 → 编辑话术
      demo.say("发货时间变了，右键改这一句", "edit");
      await moveTo(rowOf(item), 620, id, 0.45);
      rowOf(item).classList.add("app-row--hover");
      await click(rowOf(item), id, () => {
        const home = stage.getBoundingClientRect();
        rowOf(item).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: at.x + home.left, clientY: at.y + home.top }));
      }, "right");
      const edit = menu.querySelector('[data-act="edit"]');
      await moveTo(edit, 320, id, 0.3);
      edit.classList.add("menu-item--hover");
      await click(edit, id);
      edit.classList.remove("menu-item--hover");

      // 48 → 24
      editorText.classList.add("editor-field--live");
      const [before, after] = item.text.split(OLD);
      await wait(380, id);
      for (const typed of ["4", "", NEW[0], NEW]) {
        editorText.value = before + typed + after;
        await wait(130, id);
      }
      const save = $("demo-editor-save");
      await moveTo(save, 420, id);
      await click(save, id);

      // 三个窗口各点一下纸飞机
      for (const [index, platform] of SHOPS.entries()) {
        if (index) {
          await moveTo(tab(platform), 430, id);
          await click(tab(platform), id);
        }
        demo.say(index ? `换到${tab(platform).textContent}，还是点同一句` : "点纸飞机，新的这句就发出去", "seam");
        await sendByPlane(item, index ? 430 : 360, id);
      }
      return EDITED;
    },

    async send(id) {
      const first = demo.item(0);
      demo.say(demo.FINGER ? "点一下话术，贴进输入框，还没发" : "双击话术，贴进输入框，还没发", "seam");
      await moveTo(rowOf(first), 620, id, 0.45);
      rowOf(first).classList.add("app-row--hover");
      if (demo.FINGER) await click(rowOf(first), id);
      else {
        // 两下合成一个记号：第一下就出来，第二圈跟着第二下
        await click(rowOf(first), id, undefined, "double");
        await click(rowOf(first), id, () => rowOf(first).dispatchEvent(new MouseEvent("dblclick", { bubbles: true })), "");
      }
      await wait(900, id);
      demo.say("想改就补两个字，再点发送", "seam");
      await moveTo(input, 520, id, 0.4);
      await type(input, id, "放心拍！");
      await moveTo($("demo-send-btn"), 420, id);
      await click($("demo-send-btn"), id);
      await wait(900, id);
      demo.say("点左边的纸飞机：贴进去 + 回车，一步发出", "seam");
      await sendByPlane(demo.item(1), 620, id);
      await wait(700, id);
      return "双击是贴进去，纸飞机是直接发";
    },

    async search(id) {
      const search = $("demo-search");
      demo.say("定位搜索栏，输两个字", "search");
      await moveTo(tab("pdd"), 480, id);
      await click(tab("pdd"), id);
      await press(stage, id, "Alt + Q", { key: "q", code: "KeyQ" });
      await moveTo(search, 420, id, 0.5);
      await type(search, id, "发货");
      await wait(700, id);
      demo.say("固定结果，前十条都有数字", "search");
      await press(search, id, "Tab", { key: "Tab" });
      await wait(700, id);
      demo.say("按 4，第 4 条就发出去", "search");
      await press(search, id, "4", { key: "4", code: "Digit4" });
      await wait(900, id);
      return "搜一下，按个数字，就发出去了";
    },

    async bar(id) {
      const bar = $("demo-attached-input");
      stage.classList.add("stage--bar"); // 手机上平时不显示吸附栏
      demo.say("搜索栏贴在聊天窗口下面，不用切回主界面", "bar");
      await moveTo(tab("wx"), 480, id);
      await click(tab("wx"), id);
      await moveTo(bar, 620, id, 0.3);
      await click(bar, id);
      await type(bar, id, "急单");
      await wait(1000, id);
      demo.say("第一条就是要的，直接发", "bar");
      await press(bar, id, "回车", { key: "Enter" });
      await wait(900, id);
      return "贴着聊天窗口，也能搜、能发";
    },
  };

  async function perform(name) {
    const id = ++run;
    demo.reset();
    demo.quiet(true);
    stage.classList.remove("stage--bar");
    playing = name;
    buttons.forEach((node) => node.setAttribute("aria-pressed", String(node.dataset.scene === name)));
    at = spot(rowOf(demo.item(0)), 0.3, 4);
    still();
    taps.replaceChildren();
    hand.style.transform = place(at);
    hand.removeAttribute("hidden");
    try {
      const done = await SCENES[name](id);
      finish();
      demo.say(done);
      await wait(2200, id);
      demo.say(demo.INVITE);
    } catch (error) {
      // 访客接手了：handOver 已经收好场
      if (error.message !== "handed over") throw error;
    }
  }

  function finish() {
    playing = "";
    still();
    taps.replaceChildren();
    demo.quiet(false);
    hand.setAttribute("hidden", "");
    key.hidden = true;
    editorText.classList.remove("editor-field--live");
    stage.querySelectorAll(".app-row--hover").forEach((row) => row.classList.remove("app-row--hover"));
    buttons.forEach((node) => node.setAttribute("aria-pressed", "false"));
  }

  // 点在工作台里、或按了键：停手。没保存的编辑窗收起来——除非他点的就是那扇窗。
  // 点「… 等所有聊天窗口」只是看一眼说明，没碰工作台，接着演。
  function handOver(event) {
    if (!playing || !event.isTrusted || $("demo-more").contains(event.target)) return;
    run += 1;
    finish();
    if (!editor.contains(event.target) && !menu.contains(event.target)) demo.closeLayers();
    demo.say(demo.INVITE);
  }
  // 手指滑动页面不算接手，点下去才算
  stage.addEventListener("pointerdown", (event) => event.pointerType === "mouse" && handOver(event), true);
  stage.addEventListener("click", handOver, true);
  document.addEventListener("keydown", handOver, true);

  // 摆出「改一句同步」演完的画面，不演动作
  function settle() {
    run += 1;
    demo.reset();
    const item = demo.item(0);
    demo.saveEdit(item, item.title, item.text.replace(OLD, NEW));
    SHOPS.forEach((platform) => demo.post(platform, item.text));
    finish();
    demo.say(EDITED);
  }
  // 页面变宽变窄，画的鼠标就对不准了：直接落到演完的画面（手机滑动时地址栏收起只改高度，不算）
  addEventListener("resize", () => {
    if (innerWidth === width) return;
    width = innerWidth;
    if (playing) settle();
  });

  buttons.forEach((node) =>
    node.addEventListener("click", () => {
      // 窄屏上工作台比屏幕高：先让话术列表和聊天窗口的下半截一起露出来
      const dock = $("demo-dock").getBoundingClientRect();
      if (dock.bottom > innerHeight) scrollBy({ top: dock.bottom - innerHeight + 8, behavior: "instant" });
      perform(node.dataset.scene);
    }),
  );

  if (reduced.matches) {
    settle();
    return;
  }
  new IntersectionObserver(
    (entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      // 访客已经点过场景就不再自己演：手机上点按钮会把列表滚进视野，正好触发这里
      setTimeout(() => run === 0 && !document.hidden && perform("edit"), 700);
    },
    { threshold: 0.4 },
  ).observe($("demo-list"));
})();
