// 首页招牌动画「改一次」：小精灵划掉纸片上的数字、写上新的，纸飞机把新的这句送到五个聊天窗口。
// 第一次看见时自己演一遍，之后点纸片就再改一次。系统要求减少动效时直接停在改完的画面，给一颗播放键。
// 和客户端同一个意思：话术在话术库里改一次，之后每个窗口发出去的都是新的（发送还是人点的，不是软件自己发）。
(() => {
  const HOURS = ["48", "24", "12"];
  const PLANE = `<svg class="once-plane" viewBox="0 0 14 14" aria-hidden="true"><path d="M13 7 1 1 6 7 1 13Z M6 7H13" /></svg>`;

  const $ = (id) => document.getElementById(id);
  const stage = $("once");
  const note = $("once-note");
  const num = $("once-num");
  const strike = $("once-strike");
  const hand = $("once-hand");
  const caption = $("once-caption");
  const replay = $("once-play");
  const replies = [...stage.querySelectorAll(".once-hours")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  let turn = 0; // 现在写着第几个数字
  let started = false;
  let live = [];

  const text = {
    writing: "只改这一句……",
    done: `改了 1 次，${replies.length} 个窗口发的都是新的`,
  };

  function move(node, frames, options) {
    const animation = node.animate(frames, { fill: "both", easing: "ease-in-out", ...options });
    live.push(animation);
    return animation.finished;
  }

  // 收场：不管演到哪，停掉所有动作，画面落在「全部改完」
  function settle() {
    live.forEach((animation) => animation.cancel());
    live = [];
    stage.querySelectorAll(".once-plane").forEach((plane) => plane.remove());
    [num, ...replies].forEach((node) => (node.textContent = HOURS[turn]));
  }

  const at = (x, y, spin = 0) => `translate(${x}px, ${y}px) rotate(${spin}deg)`;

  // 一架纸飞机：从纸片上的数字出发，划一道弧线落到那个窗口的回复上，落下时回复换成新的。
  async function fly(reply, from, origin, delay) {
    const bubble = reply.parentElement;
    const box = bubble.getBoundingClientRect();
    const to = { x: box.left + box.width / 2 - origin.left, y: box.top + box.height / 2 - origin.top };
    const bend = { x: (from.x + to.x) / 2 + (to.x - from.x) * 0.35, y: from.y - 26 };
    const mix = (a, b, c, t) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c;
    const slope = (a, b, c, t) => 2 * (1 - t) * (b - a) + 2 * t * (c - b);
    const frames = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      const spin = (Math.atan2(slope(from.y, bend.y, to.y, t), slope(from.x, bend.x, to.x, t)) * 180) / Math.PI;
      return {
        transform: `${at(mix(from.x, bend.x, to.x, t), mix(from.y, bend.y, to.y, t), spin)} scale(${0.5 + 0.5 * Math.min(1, t * 4)})`,
        opacity: i ? 1 : 0,
      };
    });
    stage.insertAdjacentHTML("beforeend", PLANE);
    const plane = stage.lastElementChild;
    await move(plane, frames, { duration: 720, delay, easing: "cubic-bezier(0.4, 0, 0.6, 1)" });
    plane.remove();
    reply.textContent = HOURS[turn];
    await move(
      bubble,
      [{ transform: "translateY(7px) scale(0.9)" }, { transform: "translateY(-3px) scale(1.06)", offset: 0.55 }, { transform: "none" }],
      { duration: 360 },
    );
  }

  async function perform() {
    started = true;
    replay.hidden = true;
    settle();
    turn = (turn + 1) % HOURS.length;
    caption.textContent = text.writing;
    window.softtalkLamp?.follow(3200);

    const origin = stage.getBoundingClientRect();
    const home = hand.getBoundingClientRect();
    const slot = num.getBoundingClientRect();
    const left = slot.left - home.left;
    const right = slot.right - home.left;
    const middle = slot.top + slot.height * 0.52 - home.bottom;
    const low = slot.top + slot.height * 0.78 - home.bottom;

    try {
      // 走过去，一笔划掉
      await move(hand, [{ transform: "none" }, { transform: at(left / 2, middle - 24, -6), offset: 0.5 }, { transform: at(left, middle) }], { duration: 520 });
      move(hand, [{ transform: at(left, middle) }, { transform: at(right, middle - 2, 5) }], { duration: 240 });
      await move(strike, { strokeDashoffset: [1.1, 0] }, { duration: 240 });
      await move(num, { opacity: [1, 0.25] }, { duration: 180, delay: 120 });

      // 写上新的：字跟着笔尖露出来
      num.textContent = HOURS[turn];
      move(strike, { opacity: [1, 0] }, { duration: 120 });
      move(num, { opacity: [1, 1], clipPath: ["inset(0 100% 0 0)", "inset(0 0 0 0)"] }, { duration: 560, easing: "linear" });
      await move(
        hand,
        Array.from({ length: 9 }, (_, i) => ({
          transform: at(left + ((right - left) * i) / 8, i % 2 ? middle - 8 : low, i % 2 ? 4 : -2),
        })),
        { duration: 560, easing: "linear" },
      );

      // 小精灵跳回去，纸飞机出发
      move(hand, [{ transform: at(right, low) }, { transform: at(right / 2, low / 2 - 34, 8), offset: 0.5 }, { transform: "none" }], { duration: 520 });
      const from = { x: (slot.left + slot.right) / 2 - origin.left, y: slot.bottom - origin.top };
      await Promise.all(replies.map((reply, i) => fly(reply, from, origin, i * 110)));
      settle();
      caption.textContent = text.done;
      replay.hidden = !reduced.matches;
    } catch (error) {
      // 演到一半又点了一下：这一遍被 cancel()，新的一遍已经接手
      if (error.name !== "AbortError") throw error;
    }
  }

  // 不演动作，直接换成改完的画面
  function jump() {
    started = true;
    turn = (turn + 1) % HOURS.length;
    settle();
    caption.textContent = text.done;
    replay.hidden = false;
  }

  note.addEventListener("click", () => (reduced.matches ? jump() : perform()));
  replay.addEventListener("click", perform);

  if (reduced.matches) {
    jump();
    return;
  }
  new IntersectionObserver(
    (entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      setTimeout(() => started || perform(), 900);
    },
    { threshold: 0.6 },
  ).observe(note);
})();
