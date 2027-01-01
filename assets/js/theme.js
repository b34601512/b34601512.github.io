// 白纸 / 台灯夜读切换（和客户端的「台灯夜读」同一套意思）。首屏主题由 head 里的内联脚本先定好，
// 这里管三件事：灯绳按钮、记住选择、夜里那圈跟着小精灵走的灯光。
// 换主题时以小精灵为圆心：入夜，夜色从它那里铺开；天亮，夜色收回它身上。
// 不支持 View Transitions、系统要求减少动效、或过渡被浏览器中途 abort 时，退化成 140ms 淡入。
(() => {
  const FADE = { duration: 140, easing: "ease-out" };
  const TURN = { duration: 620, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "both" };
  const TUG_MS = 130; // 灯绳往下拽到底要多久，拽到底才换灯
  const STORAGE_KEY = "softtalk-theme";
  const THEME_COLOR = { dark: "#241a13", light: "#ffffff" };

  const root = document.documentElement;
  const button = document.getElementById("theme-toggle");
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const current = () => (root.dataset.theme === "dark" ? "dark" : "light");

  /* ---------- 小精灵在哪，灯光就在哪 ---------- */
  // 页面里的小精灵看得见就照它，都滚出去了就照导航里那只（导航吸顶，总在）；首页导航里没有小精灵，照台灯自己。
  function spriteCenter() {
    const home = document.querySelector('[data-sprite="home"]') ?? button;
    const top = document.querySelector(".nav").getBoundingClientRect().bottom;
    const near = [...document.querySelectorAll('[data-sprite]:not([data-sprite="home"])')].find((node) => {
      const box = node.getBoundingClientRect();
      const middle = box.top + box.height / 2;
      return box.height > 0 && middle > top && middle < innerHeight;
    });
    const box = (near ?? home).getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  }

  const pool = document.createElement("div");
  pool.className = "lamp-pool";
  pool.setAttribute("aria-hidden", "true");
  document.body.append(pool);

  let light = null;
  let frame = 0;
  let awakeUntil = 0;

  // 慢半拍靠过去；停稳了就不再排下一帧，平时零开销。
  function glide(now) {
    frame = 0;
    if (current() !== "dark") return;
    const goal = spriteCenter();
    const pull = reduced.matches || !light ? 1 : 0.16;
    light ??= goal;
    light = { x: light.x + (goal.x - light.x) * pull, y: light.y + (goal.y - light.y) * pull };
    const far = Math.hypot(goal.x - light.x, goal.y - light.y) > 0.5;
    pool.style.transform = `translate(${light.x}px, ${light.y}px) translate(-50%, -50%)`;
    if (far || now < awakeUntil) frame = requestAnimationFrame(glide);
  }

  // 小精灵要走动时（首页改话术那一幕）喊一声，灯光跟着醒这么久。
  function follow(ms = 0) {
    awakeUntil = Math.max(awakeUntil, performance.now() + ms);
    if (!frame) frame = requestAnimationFrame(glide);
  }

  addEventListener("scroll", () => follow(), { passive: true });
  addEventListener("resize", () => follow());
  window.softtalkLamp = { follow };

  /* ---------- 换主题 ---------- */
  function render() {
    const theme = current();
    const label = theme === "dark" ? "拉灯绳：换回白纸" : "拉灯绳：换成台灯夜读";
    button.setAttribute("aria-label", label);
    button.title = label;
    themeColorMeta.content = THEME_COLOR[theme];
    light = null;
    follow();
  }

  function apply(theme) {
    root.dataset.theme = theme;
    render();
  }

  function fadeIn(theme) {
    if (current() !== theme) apply(theme);
    root.animate({ opacity: [0.55, 1] }, FADE);
  }

  let latest = null; // 连着拉两下灯绳时，前一次的收尾不能改到后一次头上

  function reveal(theme) {
    const { x, y } = spriteCenter();
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const circles = [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`];
    const night = theme === "dark";
    root.dataset.turn = night ? "night" : "day";
    const transition = document.startViewTransition(() => apply(theme));
    latest = transition;
    transition.ready
      .then(() =>
        root.animate(
          { clipPath: night ? circles : circles.reverse() },
          { ...TURN, pseudoElement: night ? "::view-transition-new(root)" : "::view-transition-old(root)" },
        ),
      )
      .catch(() => latest === transition && fadeIn(theme));
    transition.finished
      .catch(() => {})
      .finally(() => latest === transition && delete root.dataset.turn);
  }

  function toggle() {
    const next = current() === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // 隐私模式等场景写不进去，只影响下次打开，不影响本次切换。
    }
    if (reduced.matches) {
      fadeIn(next);
      return;
    }
    button.classList.add("cord--tug");
    setTimeout(() => {
      button.classList.remove("cord--tug");
      if (typeof document.startViewTransition === "function") reveal(next);
      else fadeIn(next);
    }, TUG_MS);
  }

  button.addEventListener("click", toggle);

  // 访客没拉过灯绳时，页面开着也跟着系统切换（比如 Windows 定时切深色）。
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (event) => {
    let chosen = null;
    try {
      chosen = localStorage.getItem(STORAGE_KEY);
    } catch {
      // 读不到就当没选过。
    }
    if (!chosen) apply(event.matches ? "dark" : "light");
  });

  render();
})();
