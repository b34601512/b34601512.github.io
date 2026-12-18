// 无框舞台（issue #28，先在 why.html 试点）：画面直接长在页面背景上——没有黑框、封面、进度条，也没有声音。
// 进入视野就自动播、首尾淡出淡入地循环；角上只留两颗低对比的小按钮（暂停 / 继续、从头播放）。
// prefers-reduced-motion 时不自动播，停在片子给的干净一帧，访客点「继续播放」照样能播。
// 网站切白天 / 黑夜（<html data-theme>）时当场重画，片子自己按主题取色。
//
// 不改 film-engine.js（freight / diff / guide 三页照旧）：这里把 window.mountFilm 包一层，只接 clock: "stage"，
// 其余原样交给引擎。片子仍把 9:16 出片要用的选项（width、height、render、score、createSynth…）一起交进来，
// 所以 tools/export-films.mjs 挂在 mountFilm 上的钩子照样截得到、照样出带声音的竖屏 MP4；舞台本身一个音频节点都不建。
//
//   mountFilm(root, { clock: "stage", base, stage: {
//     frame(width) → { w, h, key }   // 容器所在那一栏宽 width（CSS px）时用哪种版式、设计尺寸多大
//     draw(ctx, u, key)              // 按设计坐标画第 u 秒（0 ≤ u < base），底色透明
//     still                          // 减少动效时停的那一帧
//     fade: { in, out }              // 圈头淡入、圈尾淡出的秒数，循环接缝处不跳
//     label                          // 画布的 aria-label
//     classes: { canvas, controls, button }
//   }, …出片用的其余选项 })
//   → { play, pause, replay, seek(u), refresh, state() }
(() => {
  const engine = window.mountFilm;
  if (!engine) return;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ICON = {
    play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.2v9.6L12.6 8Z"/></svg>',
    pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 3h2.4v10H4.5zM9.1 3h2.4v10H9.1z"/></svg>',
    replay: '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="stage-icon-line" d="M3.2 8a4.8 4.8 0 1 0 1.5-3.5"/><path d="M2.4 2.2v4h4Z"/></svg>',
  };
  const MAX_STEP = 0.1; // 切回标签页时一帧最多走这么多秒，不跳一大段

  function button(cls, label) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.setAttribute("aria-label", label);
    b.title = label;
    return b;
  }

  function mountStage(root, o) {
    const s = o.stage;
    const c = s.classes;
    const BASE = o.base;
    const canvas = document.createElement("canvas");
    canvas.className = c.canvas;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", s.label);
    const bar = document.createElement("div");
    bar.className = c.controls;
    const toggle = button(c.button, "暂停动画");
    const replay = button(c.button, "从头播放");
    replay.innerHTML = ICON.replay;
    bar.append(toggle, replay);
    root.replaceChildren(canvas, bar);

    const ctx = canvas.getContext("2d");
    const reduce = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
    let u = reduce.matches ? s.still : 0;
    let userPaused = reduce.matches;
    let onScreen = false;
    let running = false;
    let raf = 0;
    let last = 0;
    let layout = null;

    // 版式按外面那一栏的宽度定（舞台自己的宽度又由版式定，量自己会绕圈）
    function size() {
      const host = root.parentElement || root;
      const f = s.frame(host.clientWidth || window.innerWidth);
      if (!layout || layout.key !== f.key || layout.w !== f.w || layout.h !== f.h) {
        layout = f;
        root.dataset.layout = f.key;
        canvas.style.aspectRatio = `${f.w} / ${f.h}`;
      }
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const tw = Math.round(clamp((rect.width || 320) * dpr, 320, 3200));
      const th = Math.round((tw * f.h) / f.w);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
    }

    function draw() {
      size();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.setTransform(canvas.width / layout.w, 0, 0, canvas.height / layout.h, 0, 0);
      s.draw(ctx, u, layout.key);
      ctx.restore();
      // 圈头淡入、圈尾淡出：整张画布一起乘一个透明度（片子里自己设的 globalAlpha 不受影响）
      const fade = s.fade ? Math.min(1, s.fade.in ? u / s.fade.in : 1, s.fade.out ? (BASE - u) / s.fade.out : 1) : 1;
      if (fade < 1) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = "destination-in";
        ctx.fillStyle = `rgba(0,0,0,${clamp(fade, 0, 1)})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = "source-over";
      }
    }

    function tick(now) {
      raf = 0;
      if (!running) return;
      u += Math.min(MAX_STEP, Math.max(0, now - last) / 1000);
      last = now;
      if (u >= BASE) u %= BASE; // 循环
      draw();
      raf = requestAnimationFrame(tick);
    }

    // 只在看得见、标签页在前台、访客没按暂停的时候走
    function sync() {
      const go = !userPaused && onScreen && !document.hidden;
      if (go === running) return;
      running = go;
      if (go) {
        last = performance.now();
        if (!raf) raf = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    function syncButton() {
      const label = userPaused ? "继续播放" : "暂停动画";
      toggle.innerHTML = userPaused ? ICON.play : ICON.pause;
      toggle.setAttribute("aria-label", label);
      toggle.title = label;
      root.dataset.playing = String(!userPaused);
    }

    function setPaused(p) {
      userPaused = p;
      syncButton();
      sync();
    }

    toggle.addEventListener("click", () => setPaused(!userPaused));
    replay.addEventListener("click", () => {
      u = 0;
      draw();
      setPaused(false);
    });
    reduce.addEventListener?.("change", () => {
      if (reduce.matches) setPaused(true);
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        ([entry]) => {
          onScreen = entry.isIntersecting;
          sync();
        },
        { threshold: 0.2 },
      ).observe(root);
    } else {
      onScreen = true;
    }
    document.addEventListener("visibilitychange", sync);
    // 网站主题一换就重画（暂停时也一样，下一帧不用等）
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    new ResizeObserver(() => running || draw()).observe(root.parentElement || root);
    if (document.fonts) document.fonts.ready.then(() => running || draw());
    syncButton();
    draw();
    sync();

    return {
      play: () => setPaused(false),
      pause: () => setPaused(true),
      replay: () => replay.click(),
      seek: (t) => {
        u = clamp(t, 0, BASE - 1e-3);
        draw();
      },
      refresh: () => running || draw(),
      state: () => ({ u, paused: userPaused, running, layout: layout && layout.key }),
    };
  }

  const mountFilm = function (root, o) {
    return o.clock === "stage" ? mountStage(root, o) : engine(root, o);
  };
  mountFilm.paint = engine.paint;
  mountFilm.stage = mountStage;
  window.mountFilm = mountFilm;
})();
