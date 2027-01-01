/* 首页工作台的自动演示，约 8 秒：右键改一句话术（48 → 24），点纸飞机发到千牛，再到京东、拼多多各点一下，发的都是新的。
   鼠标是画的，点的是 demo.js 的真按钮；访客点一下工作台或按个键，立刻停手，页面原样交给他。
   系统要求减少动效时不动，直接摆出改完、发完的样子，留一颗「播放演示」。 */
(() => {
  const $ = (id) => document.getElementById(id);
  const demo = window.softtalkDemo;
  const stage = $("demo");
  const hand = $("demo-hand");
  const menu = $("demo-menu");
  const editor = $("demo-editor");
  const editorText = $("demo-editor-text");
  const play = $("demo-play");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const OLD = "48";
  const NEW = "24";
  const SHOPS = ["tm", "jd", "pdd"];
  const DONE = "改了 1 次，每个窗口发的都是新的";

  let run = 0; // 正在演第几遍；换了号，上一遍的后续动作就全部作废
  let playing = false;
  let at = { x: 0, y: 0 };

  const wait = (ms, id) =>
    new Promise((resolve, reject) => setTimeout(() => (id === run ? resolve() : reject(new Error("handed over"))), ms));

  async function moveTo(node, ms, id, dx = 0.5) {
    const box = node.getBoundingClientRect();
    const to = { x: box.left + box.width * dx, y: box.top + box.height * 0.55 };
    const spot = (p) => `translate(${p.x}px, ${p.y}px)`;
    hand.animate([{ transform: spot(at) }, { transform: spot(to) }], { duration: ms, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" });
    at = to;
    await wait(ms, id);
  }
  async function click(node, id, action = () => node.click()) {
    hand.animate([{ scale: 1 }, { scale: 0.78 }, { scale: 1 }], { duration: 180 });
    await wait(90, id);
    action();
    await wait(90, id);
  }

  async function perform() {
    const id = ++run;
    demo.reset();
    demo.quiet(true);
    playing = true;
    play.hidden = true;
    const item = demo.firstItem();
    const row = () => demo.rowOf(item);
    const plane = () => row().querySelector(".app-row-send");
    const tab = (key) => stage.querySelector(`.stage-tab[data-platform="${key}"]`);
    const box = row().getBoundingClientRect();
    at = { x: box.left - 120, y: box.top + 150 };
    hand.style.transform = `translate(${at.x}px, ${at.y}px)`;
    hand.removeAttribute("hidden");

    try {
      // 右键 → 编辑话术
      demo.say("发货时间变了，右键改这一句");
      await moveTo(row(), 620, id, 0.45);
      row().classList.add("app-row--hover");
      await click(row(), id, () => row().dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: at.x, clientY: at.y })));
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
      for (const [index, key] of SHOPS.entries()) {
        if (index) {
          await moveTo(tab(key), 430, id);
          await click(tab(key), id);
        }
        demo.say(index ? `换到${tab(key).textContent}，还是点同一句` : "点纸飞机，新的这句就发出去");
        await moveTo(plane(), index ? 430 : 360, id);
        row().classList.add("app-row--hover");
        await click(plane(), id);
        await wait(600, id);
      }
      demo.say(DONE);
      finish();
      await wait(2200, id);
      demo.say(demo.INVITE);
    } catch (error) {
      // 访客接手了：handOver 已经收好场
      if (error.message !== "handed over") throw error;
    }
  }

  function finish() {
    playing = false;
    demo.quiet(false);
    hand.setAttribute("hidden", "");
    editorText.classList.remove("editor-field--live");
    stage.querySelectorAll(".app-row--hover").forEach((row) => row.classList.remove("app-row--hover"));
    play.textContent = "再演一遍";
    play.hidden = false;
  }

  // 点在工作台里、或按了键：停手。没保存的编辑窗收起来——除非他点的就是那扇窗。
  function handOver(event) {
    if (!playing || !event.isTrusted) return;
    run += 1;
    finish();
    if (!editor.contains(event.target) && !menu.contains(event.target)) demo.closeLayers();
    demo.say(demo.INVITE);
  }
  // 手指滑动页面不算接手，点下去才算
  stage.addEventListener("pointerdown", (event) => event.pointerType === "mouse" && handOver(event), true);
  stage.addEventListener("click", handOver, true);
  document.addEventListener("keydown", handOver, true);
  // 页面滚动或改了大小，画的鼠标就对不准了：直接落到演完的画面
  function settle() {
    run += 1;
    demo.reset();
    const item = demo.firstItem();
    demo.saveEdit(item, item.title, item.text.replace(OLD, NEW));
    SHOPS.forEach((key) => demo.post(key, item.text));
    finish();
    demo.say(DONE);
  }
  addEventListener("resize", () => playing && settle());

  play.addEventListener("click", perform);

  if (reduced.matches) {
    demo.quiet(true);
    settle();
    play.textContent = "播放演示";
    return;
  }
  new IntersectionObserver(
    (entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      const first = run;
      setTimeout(() => first === run && !document.hidden && perform(), 700);
    },
    { threshold: 0.4 },
  ).observe($("demo-list"));
})();
