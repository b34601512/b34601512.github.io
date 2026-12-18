// why.html 的短片「改一句话术，要改 20 次？」（GitHub issue #6）：整片用 Canvas 2D 现画、声音用 Web Audio 现合成，没有视频文件、没有音频文件。
// 讲的是老板原话里的事：京东、天猫、拼多多、抖音开了很多店，平台自带的快捷短语按店铺存，改一句话术每家店都要改一遍；
// 话术精灵专门管话术，只改一次，所有店铺都能用。核心价值「节约时间，快速高效率」，片尾是作者账号。
// 竖屏 1080×1920（给手机上刷短视频的人看）：远景看「多」、特写看「字」，镜头按关键帧推拉，字在手机上也读得清。
// 片子从剧本第 8 秒放起（issue #20）：第 0 帧就是店铺和平台自带的快捷短语，封面也停在这一帧。
// 画面与声音都是剧本时间 u（0–40 秒）的函数，播放时片子时间 = u − START（共 32 秒）：拖到哪一秒都能还原同一帧，声音按同一条时间线排程。
//
// issue #28：why.html 上不再是播放器，而是无框、无声、自动循环的舞台（assets/js/film-stage.js），画面按网站白天 / 黑夜换色（PALETTES）、
// issue #29：桌面是原生 16:9（1600×900）另编排的宽屏版（renderWide），手机仍是 9:16 竖版（drawStage）。9:16 黑底带声音的版本仍交给 mountFilm，供 tools/export-films.mjs 出片。
// 挂到页面：放一个容器 <div class="why-stage" data-why-film></div>，引 assets/css/why-stage.css 与
// film-engine.js、film-stage.js、platform-chat.js、film-page-turn.js、why-film.js（都 defer，按这个顺序）。
(() => {
  // 剧本按旧的 40 秒时间线写（T / EDITS / 字幕 / 音效都用剧本秒 u）；片子从剧本第 START 秒开始放（issue #20：砍掉片头 0–8 秒），
  // 只在播放入口统一偏移：画面 render(u + START)，翻页 / 音效减 START。不要改 T 的值来平移。
  const SCRIPT = 40;
  const START = 8;
  const BASE = SCRIPT - START; // 32 秒
  const W = 1080;
  const H = 1920;
  const SANS = '"MiSans", "HarmonyOS Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif';
  const MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace';
  // 两套配色（issue #28）：出片（9:16 MP4）与黑夜主题用 dark；why.html 白天主题用 light——深墨字、象牙纸面、细墨线、
  // 品牌橙与压深的红，不洗白。hot 是橙色「字」的颜色（白天比 accent 压深一点，大字也要 ≥ 3:1）；accent 只管填色与描边。
  // 平台工作台、话术精灵主界面、键帽、Alt+Tab 面板是照真实界面画的，两套下都不变。
  const PALETTES = {
    dark: { fg: "#f5f5f5", muted: "#b8b8b8", dim: "#8c8c8c", accent: "#ff6b2c", hot: "#ff6b2c", red: "#ff3b30", surface: "#141210", line: "#3f3f3f", plate: "rgba(0,0,0,0.78)", stamp: "rgba(0,0,0,0.72)", veil: "rgba(0,0,0,0.45)", frame: "#3f3f3f", onAccent: "#000", glow: 1 },
    light: { fg: "#2a1a12", muted: "#5c483b", dim: "#7a685b", accent: "#ff6b2c", hot: "#e2511a", red: "#d93829", surface: "#fffdf8", line: "rgba(42,26,18,0.3)", plate: "rgba(255,253,248,0.96)", stamp: "rgba(255,253,248,0.94)", veil: "rgba(250,248,245,0.6)", frame: "rgba(42,26,18,0.55)", onAccent: "#2a1a12", glow: 0.55 },
  };
  let ACCENT, HOT, FG, MUTED, DIM, RED, SURFACE, LINE, PLATE, STAMP, VEIL, FRAME, ON_ACCENT, GLOW;
  // 舞台模式（why.html 的无框舞台）：底色透明，不画暗角、整屏闪白和黑字幕带；WORLD_CAPTIONS=false 时字幕由宽屏版式自己画在左栏
  let STAGE = false;
  let WORLD_CAPTIONS = true;
  // 每次画之前定好这一帧用哪套颜色、什么模式（出片与舞台共用同一套画笔，同一页里可能交替调用）
  function use(theme, stage, worldCaptions) {
    const p = PALETTES[theme] || PALETTES.dark;
    ({ accent: ACCENT, hot: HOT, fg: FG, muted: MUTED, dim: DIM, red: RED, surface: SURFACE, line: LINE, plate: PLATE, stamp: STAMP, veil: VEIL, frame: FRAME, onAccent: ON_ACCENT, glow: GLOW } = p);
    STAGE = stage;
    WORLD_CAPTIONS = worldCaptions;
  }
  use("dark", false, true);
  // 话术精灵主界面：客户端白色主题（同 demo.css 的 --p-*，取样自客户端实机截图）
  const P = { frame: "#fbf6ec", paper: "#fffdf8", tab: "#f4eadb", peach: "#ffe4d1", ink: "#2a1a12", chip: "#f4ebde", digit: "#8c7b6b", answer: "#4a3a2e", base: "#75685f", badge: "#fff3e7", title: "#e53935" };

  // ---------- 文案 ----------
  // 店铺：四个平台（京东、天猫、拼多多、抖音）各开 5 家，一共 20 家。画面上不写平台名，工作台的样子一看就知道是哪家（issue #11）
  const COLS = 4; // 平台数
  const ROWS = 5; // 每个平台的店数
  const SHOPS = COLS * ROWS; // 20 家店
  // 要改的那句话术：只有中间的发货时长变了
  const PRE = "亲，下单后";
  const OLD = "48";
  const NEW = "24";
  const POST = "小时内发货哦～";
  const POST_A = "小时内"; // 窄处折成两行：「亲，下单后24小时内」/「发货哦～」
  const POST_B = "发货哦～";
  const OTHER_ROWS = [
    { title: "欢迎", text: "亲，在的，有什么可以帮您～" },
    { title: "售后", text: "收到货有问题随时找我哦～" },
  ];
  const WECHAT = "luyao2089";

  // ---------- 数学 ----------
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeBack = (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2);
  const sm = (a, b, u, e = easeIO) => e(clamp((u - a) / (b - a), 0, 1));
  const win = (u, a, b, f = 0.25) => sm(a, a + f, u) * (1 - sm(b - f, b, u));
  const rnd = (i) => {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  // ---------- 时间线（剧本秒） ----------
  const T = {
    morph: 2.7, // 片头的 20 个小方块变成 20 家店
    shops: 3.0, // 鼓点进来
    focus: 6.5, // 推近第一家店
    grind: 10.2, // 一家一家改
    done: 15.4, // 20 家改完
    reset: 16.3, // 下次再优化：全部打回原形
    stamp: 17.4, // 「没必要」
    turn: 18.5, // 所以我做了一个软件
    brand: 20.0,
    solve: 21.5, // 话术精灵：一屏一家店，磁吸在它右边
    dock: 21.85, // 「啪」地吸上
    use: 24.0, // 双击贴入、回车发出，Alt+Tab 换下一家店
    compare: 30.9, // 20 次 vs 1 次
    value: 32.8, // 节约时间，快速高效率
    end: 34.4, // 片尾：作者账号
  };
  const BEAT = 0.5; // 120 BPM
  const CUT = 0.12; // 换到不相干的画面（店铺墙 → 所以我做了一个软件 → 一屏一家店 → 20 次 vs 1 次）用快切，不慢慢淡（issue #16）；这一下现在被翻页盖住（issue #18，见 TURNS）
  // 翻页（issue #18，assets/js/film-page-turn.js）：就在上面这几处快切上翻，from / to 是快切的头和尾
  const TURNS = [T.turn, T.solve, T.compare].map((t) => ({ from: t - START, to: t + CUT - START })); // 片子时间（已减 START）
  // 每家店改那句话术的时刻：前四家镜头一家家跟着，后十六家越改越快（间隔按平方根收紧）
  // 第三家（issue #20）改 0.9 秒、镜头停到保存之后，48→24 看得清；后面顺延，最后一家仍在 T.done 前保存（15.25 < 15.4）
  const EDITS = Array.from({ length: SHOPS }, (_, i) => {
    if (i === 0) return { s: 8.9, d: 1.0 };
    if (i === 1) return { s: 10.85, d: 0.45 };
    if (i === 2) return { s: 11.85, d: 0.9 };
    if (i === 3) return { s: 13.1, d: 0.3 };
    return { s: 13.5 + 1.5 * Math.sqrt((i - 3) / 16), d: 0.25 };
  });
  const savedAt = (i) => EDITS[i].s + EDITS[i].d;
  // 话术精灵里同一句只改一次；之后一家店一家店双击发出
  const SOLVE_EDIT = { s: 22.55, d: 1.0 };

  // ---------- 画笔 ----------
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(ctx, str, x, y, { size = 40, weight = 500, color = FG, align = "center", font = SANS, alpha = 1, base = "middle", maxW } = {}) {
    if (alpha <= 0) return;
    ctx.globalAlpha *= alpha;
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.textAlign = align;
    ctx.textBaseline = base;
    ctx.fillStyle = color;
    ctx.fillText(str, x, y, maxW);
    ctx.globalAlpha /= alpha;
  }

  // 一行里分段上色：segs = [{ t, color, bg }]；align 为 left / center；返回整行宽度
  function segs(ctx, list, x, y, { size = 40, weight = 500, align = "left", font = SANS } = {}) {
    ctx.font = `${weight} ${size}px ${font}`;
    const widths = list.map((s) => ctx.measureText(s.t).width);
    const total = widths.reduce((a, b) => a + b, 0);
    let cx = align === "center" ? x - total / 2 : x;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    list.forEach((s, i) => {
      if (s.bg) {
        ctx.fillStyle = s.bg;
        ctx.fillRect(cx - 1, y - size * 0.62, widths[i] + 2, size * 1.24);
      }
      ctx.fillStyle = s.color;
      ctx.fillText(s.t, cx, y);
      cx += widths[i];
    });
    return total;
  }

  // 字幕标记：方括号里的字用品牌橙，例如「改一句话术，[每家店]都要改」
  const marked = (str, base, hot = HOT) =>
    str
      .split(/(\[[^\]]*\])/)
      .filter(Boolean)
      .map((p) => (p.startsWith("[") ? { t: p.slice(1, -1), color: hot } : { t: p, color: base }));

  function glow(ctx, x, y, r, color, alpha) {
    if (alpha <= 0 || r <= 0) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha *= alpha * GLOW;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }

  function check(ctx, x, y, r, color = ACCENT) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - r * 0.45, y + r * 0.02);
    ctx.lineTo(x - r * 0.1, y + r * 0.36);
    ctx.lineTo(x + r * 0.5, y - r * 0.34);
    ctx.lineWidth = r * 0.26;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#fff";
    ctx.stroke();
  }

  // 客户端话术行行首的小方章：奶油底里一只纸飞机
  function plane(ctx, x, y, s) {
    rr(ctx, x, y, s, s, s * 0.18);
    ctx.fillStyle = P.badge;
    ctx.fill();
    ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.strokeStyle = P.base;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + s * 0.2, y + s * 0.52);
    ctx.lineTo(x + s * 0.8, y + s * 0.24);
    ctx.lineTo(x + s * 0.6, y + s * 0.8);
    ctx.lineTo(x + s * 0.47, y + s * 0.58);
    ctx.closePath();
    ctx.fillStyle = "#c2410c";
    ctx.fill();
  }

  // 镜头：keys = [{ u, x, y, z, dip }]，相邻两帧之间位置按 easeIO 走、缩放按对数插值；
  // dip 是转场中途拉远的比例（从一家店甩到下一家时先退半步再推上去）
  // CAM_SPEED：镜头速度倍率（issue #16）。每一段推拉只用原来 1/CAM_SPEED 的时长，到位时刻不变（先停着、再更快地推过去），
  // 所以字幕、改字、双击仍对得上镜头；1 = 老板看过、说「就目前这样的就挺好的」的那一版
  const CAM_SPEED = 1;
  function camAt(keys, u) {
    if (u <= keys[0].u) return keys[0];
    for (let i = 1; i < keys.length; i++) {
      const b = keys[i];
      if (u > b.u) continue;
      const a = keys[i - 1];
      const span = (b.u - a.u) / CAM_SPEED;
      const t = clamp((u - (b.u - span)) / (span || 1), 0, 1);
      const e = easeIO(t);
      const z = Math.exp(lerp(Math.log(a.z), Math.log(b.z), e)) * (1 - (b.dip || 0) * Math.sin(Math.PI * t));
      return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), z };
    }
    return keys[keys.length - 1];
  }

  function applyCam(ctx, cam) {
    ctx.translate(W / 2, H / 2);
    ctx.scale(cam.z, cam.z);
    ctx.translate(-cam.x, -cam.y);
  }

  // 鼓点脉冲：每拍开头冲到 1、迅速衰减
  const onBeat = (u) => (u >= T.shops && u < T.done) || (u >= T.solve && u < T.end);
  const pulse = (u) => (onBeat(u) ? Math.exp(-((u - (u >= T.solve ? T.solve : T.shops)) % BEAT) * 9) : 0);

  // ---------- 背景、冲击、暗角 ----------
  function background(ctx, u) {
    // 舞台上没有底色，也不画背后的大片橙光（会在页面上透出画面那一块的轮廓）
    if (STAGE) return;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    // 两道很淡的橙光在背后慢慢转，跟着鼓点亮一下
    const p = pulse(u);
    glow(ctx, W * (0.5 + 0.35 * Math.sin(u * 0.4)), H * 0.18, 900, "rgba(255,107,44,0.5)", 0.18 + p * 0.06);
    glow(ctx, W * (0.5 - 0.35 * Math.sin(u * 0.33)), H * 0.86, 800, "rgba(255,107,44,0.45)", 0.12 + p * 0.05);
  }

  function impact(ctx, u, at, { color = "255,107,44", strength = 1, x = W / 2, y = H / 2, flash: lit = true } = {}) {
    const k = u - at;
    if (k < 0 || k > 1.1) return;
    const flash = lit && !STAGE ? (1 - sm(0, 0.25, k)) * strength : 0;
    if (flash > 0) {
      ctx.fillStyle = `rgba(255,240,228,${flash * 0.7})`;
      ctx.fillRect(0, 0, W, H);
    }
    for (let ring = 0; ring < 3; ring++) {
      const kk = k - ring * 0.08;
      if (kk <= 0) continue;
      const r = easeOut(clamp(kk / 1.0, 0, 1)) * 1700;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.lineWidth = (36 - ring * 10) * (1 - kk / 1.1) * strength;
      ctx.strokeStyle = `rgba(${color},${(1 - kk / 1.1) * 0.7})`;
      ctx.stroke();
    }
  }

  function vignette(ctx) {
    if (STAGE) return;
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.85);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.5)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // ---------- 字幕：屏幕上方两行，大字（手机上也读得清），后面压一道黑带不被镜头里的画面吃掉 ----------
  const CAPTIONS = [
    { from: 3.15, to: T.focus + 0.1, l1: "开了[好几个平台]", l2: "每个平台都开了好几家店" },
    { from: T.focus + 0.2, to: 8.55, l1: "每家店都有", l2: "[平台自带的快捷短语]" },
    { from: 8.65, to: T.grind, l1: "可话术要[经常优化]", l2: "比如发货时间改了" },
    { from: T.grind + 0.1, to: T.done - 0.05, l1: "改一句话术", l2: "[每家店]都得重新编辑一遍" },
    { from: T.done, to: T.reset - 0.05, l1: "20 家店，终于改完了……", l2: "" },
    { from: T.reset, to: T.stamp - 0.05, l1: "下次再优化？", l2: "[再来 20 遍]", hot: RED },
    { from: T.stamp, to: T.turn - 0.05, l1: "工作量太大", l2: "而且[完全没必要]", hot: RED },
    { from: T.solve + 0.1, to: T.use - 0.05, l1: "用话术精灵", l2: "话术[只改一次]" },
    { from: T.use, to: 25.35, l1: "[双击]话术", l2: "贴进输入框，回车发出" },
    { from: 25.4, to: 27.8, l1: "[Alt+Tab] 换一家店", l2: "话术精灵跟着磁吸过去" },
    { from: 27.9, to: T.compare - 0.05, l1: "[每家店]都能用", l2: "同一句，不用再改" },
  ];

  const captionBand = (u) => win(u, 3.0, T.turn, 0.3) + win(u, T.solve, T.compare, 0.3);
  function captions(ctx, u) {
    if (!WORLD_CAPTIONS) return;
    const band = captionBand(u);
    if (band > 0) {
      // 片子里压一道黑带；舞台上没有黑底，就把字幕后面的画面擦淡（两种主题下都干净）
      const g = ctx.createLinearGradient(0, 0, 0, 640);
      g.addColorStop(0, `rgba(0,0,0,${0.92 * band})`);
      g.addColorStop(0.7, `rgba(0,0,0,${0.75 * band})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      if (STAGE) ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, 640);
      ctx.restore();
    }
    CAPTIONS.forEach((c) => {
      const a = win(u, c.from, c.to, 0.18);
      if (a <= 0) return;
      const pop = easeBack(clamp((u - c.from) / 0.28, 0, 1));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(W / 2, 330);
      ctx.scale(lerp(0.85, 1, pop), lerp(0.85, 1, pop));
      ctx.translate(-W / 2, -330);
      segs(ctx, marked(c.l1, FG, c.hot), W / 2, c.l2 ? 290 : 330, { size: 84, weight: 800, align: "center" });
      if (c.l2) segs(ctx, marked(c.l2, MUTED, c.hot), W / 2, 400, { size: 62, weight: 700, align: "center" });
      ctx.restore();
    });
  }

  // ---------- 20 家店＝四个平台的客服工作台，每个工作台开着 5 家店（issue #11：照真实界面画，不画抽象卡片） ----------
  // 平台窗口按「原生像素」画（assets/js/platform-chat.js），再放大 WK 倍；平台名与标志不画，客服一眼认得出是哪家的工作台。
  const PLATS = ["jd", "tm", "pdd", "dy"]; // 京东咚咚、千牛（天猫）、拼多多商家版、抖店飞鸽
  const platOf = (i) => i % COLS; // 第 i 家店在哪个平台
  const tabOf = (i) => Math.floor(i / COLS); // 是那个工作台上的第几家店
  const PCX = () => globalThis.PlatformChat;
  // 远景：四个工作台从上到下排开
  const WN = 706; // 窗口原生宽
  const WK = 1000 / WN;
  const WIN_X = 40;
  const WIN_H = 280;
  const winY = (p) => 560 + p * (WIN_H + 12);
  // 不画会话列表（issue #16：工作台只留店铺页签、导航、聊天区）；窗口宽不变，聊天栏顺势变宽，右边平台自带的快捷短语面板照旧
  const winOpts = (p) => ({ list: false, side: "quick", compact: true, sideW: 220, headH: 30, inputH: 50, pddAlert: false, tabW: 92 });
  function winChat(p) {
    const d = PCX().dims(PLATS[p], winOpts(p));
    return { x: d.left, y: d.top, w: WN - d.left - d.sideW, h: WIN_H / WK - d.top };
  }
  // 各块位置（画布坐标）：画一遍到离屏画布上量出来，只量一次
  let geoCache = null;
  function geo() {
    if (geoCache) return geoCache;
    const ctx = document.createElement("canvas").getContext("2d");
    const toCanvas = (r, ox, oy, k) => r && { x: ox + r.x * k, y: oy + r.y * k, w: r.w * k, h: r.h * k };
    const shops = Array.from({ length: ROWS }, () => ({}));
    const wide = PLATS.map((plat, p) => {
      const g = PCX().draw(ctx, plat, winChat(p), { ...winOpts(p), shops, customer: "" });
      return { side: toCanvas(g.side, WIN_X, winY(p), WK), msgs: toCanvas(g.msgs, WIN_X, winY(p), WK), tabs: g.shops.map((r) => toCanvas(r, WIN_X, winY(p), WK)) };
    });
    geoCache = { wide };
    return geoCache;
  }
  const tabRect = (i) => geo().wide[platOf(i)].tabs[tabOf(i)] || geo().wide[platOf(i)].tabs[0];
  const center = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

  // 片头的 20 个小方块（问题下面那一格格「要改的地方」）
  const SQ = 78;
  const SQG = 16;
  const sqRect = (i) => ({ x: (W - (COLS * SQ + (COLS - 1) * SQG)) / 2 + (i % COLS) * (SQ + SQG), y: 1060 + Math.floor(i / COLS) * (68 + SQG), w: SQ, h: 68 });
  const sqLit = (i) => 0.3 + i * 0.105; // 一格格亮起来

  // 特写某一家：镜头对准那个工作台右边的快捷短语面板（看得见面板，也看得见一点聊天栏）
  const FOCUS_Z = 2.4;
  // 要改的那一行（第二条短语）落在屏幕偏下一点，上方留给字幕
  const focus = (i, u, z = FOCUS_Z) => {
    const r = geo().wide[platOf(i)].side;
    return { u, x: Math.min(r.x + r.w / 2 - 40, W - W / (2 * z)), y: r.y + (editSlot(r.h / WK) * QROW + QROW / 2) * WK - 60 / z, z };
  };
  const WIDE = (u, z = 1) => ({ u, x: W / 2, y: H / 2, z });
  let camShops = null;
  const CAM_SHOPS = () =>
    (camShops ||= [
      WIDE(T.shops),
      WIDE(T.focus, 1.06),
      focus(0, 7.4),
      focus(0, T.grind),
      { ...focus(1, 10.8), dip: 0.35 },
      focus(1, 11.4),
      { ...focus(2, 11.8), dip: 0.3 },
      focus(2, 12.85),
      { ...focus(3, 13.1), dip: 0.25 },
      focus(3, 13.45),
      WIDE(15.2, 1),
      WIDE(T.stamp, 1),
      WIDE(T.stamp + 0.12, 1.06),
      WIDE(T.turn, 1),
      WIDE(T.turn + 0.6, 0.7),
    ]);

  // 某家店那句话术此刻的样子
  function shopState(i, u) {
    if (u >= T.reset) return { phase: "old", reset: win(u, T.reset, T.reset + 0.9, 0.15) };
    const e = EDITS[i];
    if (u < e.s) return { phase: "old" };
    const k = (u - e.s) / e.d;
    if (k < 0.35) return { phase: "sel" };
    if (k < 1) return { phase: "type", typed: k < 0.68 ? 1 : 2 };
    return { phase: "saved", flash: 1 - sm(0, 0.5, u - savedAt(i)) };
  }
  const savedCount = (u) => (u >= T.reset ? 0 : EDITS.filter((_, i) => u >= savedAt(i)).length);
  // 工作台上现在点开的是哪家店：最近一次开始改的那家
  function activeTab(p, u) {
    let best = 0;
    let at = -1;
    for (let i = p; i < SHOPS; i += COLS) if (u < T.reset && u >= EDITS[i].s - 0.15 && EDITS[i].s > at) [best, at] = [tabOf(i), EDITS[i].s];
    return best;
  }

  // 平台自带的快捷短语面板里的三条短语：改的是中间那条「发货时间」
  const QROW = 38; // 快捷短语一行的高（原生像素）
  // 「发货时间」排第几行：面板只放得下一行时（第三家店那个平台）排第一行，不然要改的那句根本露不出来（issue #20）
  const editSlot = (h) => (h >= 2 * QROW ? 1 : 0);
  function quickRows(ctx, r, i, u) {
    const st = shopState(i, u);
    const saved = st.phase === "saved";
    const x = r.x + 6;
    const rows = editSlot(r.h) ? [OTHER_ROWS[0], null, OTHER_ROWS[1]] : [null, OTHER_ROWS[0], OTHER_ROWS[1]];
    rows.forEach((row, k) => {
      const ry = r.y + 4 + k * QROW;
      if (ry + QROW - 4 > r.y + r.h) return; // 面板放不下就少露一条
      if (!row) {
        const hot = st.phase !== "old";
        if (hot || st.reset) {
          rr(ctx, r.x, ry - 3, r.w, 38, 3);
          ctx.fillStyle = st.reset ? `rgba(255,59,48,${0.18 * st.reset})` : saved ? "rgba(255,107,44,0.16)" : "rgba(255,107,44,0.08)";
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = st.reset ? `rgba(255,59,48,${st.reset})` : "rgba(255,107,44,0.9)";
          ctx.stroke();
        }
        text(ctx, "发货时间", x, ry + 7, { size: 9, weight: 600, color: hot ? "#c2410c" : "#8a8f98", align: "left" });
        if (saved) check(ctx, r.x + r.w - 10, ry + 8, 6);
        let mid = { t: OLD, color: "#1f2329" };
        if (st.phase === "sel") mid = { t: OLD, color: "#fff", bg: "#3d6cf0" };
        if (st.phase === "type") mid = { t: NEW.slice(0, st.typed), color: "#c2410c" };
        if (saved) mid = { t: NEW, color: "#c2410c" };
        segs(ctx, [{ t: PRE, color: "#1f2329" }, mid, { t: POST, color: "#1f2329" }], x, ry + 22, { size: 11, weight: 600 });
        if (st.phase === "type" && Math.floor(u * 6) % 2 === 0) {
          ctx.font = `600 11px ${SANS}`;
          ctx.fillStyle = "#c2410c";
          ctx.fillRect(x + ctx.measureText(PRE + NEW.slice(0, st.typed)).width + 0.5, ry + 15, 1.2, 14);
        }
      } else {
        text(ctx, row.title, x, ry + 7, { size: 9, weight: 600, color: "#8a8f98", align: "left" });
        text(ctx, row.text, x, ry + 22, { size: 11, color: "#4b5563", align: "left" });
      }
      ctx.fillStyle = "#eceef1";
      ctx.fillRect(r.x, ry + QROW - 4, r.w, 1);
    });
  }

  // 顾客在聊天栏里问的那一句（各家对方气泡的颜色）
  function askBubble(ctx, plat, r, label = "什么时候发货？") {
    const sk = PCX().SKINS[plat];
    PCX().face(ctx, r.x + 8, r.y + 8, 18, { shape: sk.avatar, bg: "#c9b8a8" });
    ctx.font = `400 10.5px ${SANS}`;
    const w = ctx.measureText(label).width + 16;
    rr(ctx, r.x + 32, r.y + 8, w, 22, 4);
    ctx.fillStyle = sk.in;
    ctx.fill();
    if (sk.inLine !== sk.msgBg) {
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = sk.inLine;
      ctx.stroke();
    }
    text(ctx, label, r.x + 40, r.y + 19.5, { size: 10.5, color: "#1f2329", align: "left" });
  }

  // 一个平台工作台（远景里看「多」，特写里看「字」）
  function workbench(ctx, p, u, content) {
    const plat = PLATS[p];
    const shops = Array.from({ length: ROWS }, (_, t) => ({ done: shopState(t * COLS + p, u).phase === "saved" }));
    const act = activeTab(p, u);
    ctx.save();
    ctx.translate(WIN_X, winY(p));
    ctx.scale(WK, WK);
    const g = PCX().draw(ctx, plat, winChat(p), { ...winOpts(p), shops, active: act, customer: "小陈", frame: FRAME });
    ctx.save();
    ctx.globalAlpha *= content;
    rr(ctx, g.msgs.x, g.msgs.y, g.msgs.w, g.msgs.h, 0);
    ctx.clip();
    askBubble(ctx, plat, g.msgs);
    ctx.restore();
    ctx.globalAlpha *= content;
    quickRows(ctx, g.side, act * COLS + p, u);
    // 打回原形：整个窗口描一圈红
    const reset = u >= T.reset ? win(u, T.reset, T.reset + 0.9, 0.15) : 0;
    if (reset > 0) {
      rr(ctx, g.win.x, g.win.y, g.win.w, g.win.h, 4);
      ctx.lineWidth = 3;
      ctx.strokeStyle = `rgba(255,59,48,${reset})`;
      ctx.stroke();
    }
    ctx.restore();
    // 刚改好的那一下亮一下
    for (let t = 0; t < ROWS; t++) {
      const st = shopState(t * COLS + p, u);
      if (st.phase === "saved" && st.flash > 0) {
        const r = geo().wide[p].side;
        glow(ctx, r.x + r.w / 2, r.y + 50, 200, "rgba(255,107,44,0.9)", st.flash * 0.5);
      }
    }
  }

  // ① 0–3s：问题本身 + 20 个小方块；② 3–18.5s：四个平台的工作台、20 家店，推近、一家家改、全部打回原形
  function sceneShops(ctx, u) {
    if (u > T.turn + CUT) return;
    const out = 1 - sm(T.turn, T.turn + CUT, u);
    const content = sm(T.shops + 0.2, T.shops + 0.8, u);
    const cam = u < T.shops ? WIDE(0) : camAt(CAM_SHOPS(), u);
    // 「没必要」盖章那一下屏幕抖
    const shake = (1 - sm(T.stamp, T.stamp + 0.35, u)) * (u >= T.stamp ? 22 : 0);
    ctx.save();
    ctx.globalAlpha = out;
    ctx.translate(Math.sin(u * 83) * shake, Math.cos(u * 61) * shake);
    applyCam(ctx, cam);
    // 工作台一个接一个弹上来
    if (u >= T.morph + 0.2) {
      for (let p = 0; p < COLS; p++) {
        const pop = easeBack(clamp((u - T.morph - 0.25 - p * 0.12) / 0.4, 0, 1));
        if (pop <= 0) continue;
        const k = (0.85 + 0.15 * pop) * (1 + pulse(u) * 0.008);
        ctx.save();
        ctx.globalAlpha = out * clamp(pop, 0, 1);
        ctx.translate(W / 2, winY(p) + WIN_H / 2);
        ctx.scale(k, k);
        ctx.translate(-W / 2, -(winY(p) + WIN_H / 2));
        workbench(ctx, p, u, content);
        ctx.restore();
      }
    }
    // 片头的小方块一格格亮成橙色（每一格＝一家店要改一次），然后飞进各自工作台上那家店的页签
    if (u < T.shops + 0.9) {
      for (let i = 0; i < SHOPS; i++) {
        const a = sqRect(i);
        const b = tabRect(i);
        const m = sm(T.morph + rnd(i) * 0.25, T.shops + 0.35 + rnd(i) * 0.25, u);
        const r = { x: lerp(a.x, b.x, m), y: lerp(a.y, b.y, m), w: lerp(a.w, b.w, m), h: lerp(a.h, b.h, m) };
        const lit = u >= sqLit(i);
        const pop = lit ? easeBack(clamp((u - sqLit(i)) / 0.2, 0, 1)) : 1;
        const cx = r.x + r.w / 2;
        const cy = r.y + r.h / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(lerp(0.7, 1, pop), lerp(0.7, 1, pop));
        ctx.translate(-cx, -cy);
        rr(ctx, r.x, r.y, r.w, r.h, lerp(10, 4, m));
        ctx.globalAlpha = out * (lit ? 1 - sm(0.75, 1, m) : 0.9 * (1 - m));
        ctx.fillStyle = lit ? ACCENT : SURFACE;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = lit ? ACCENT : LINE;
        ctx.stroke();
        if (lit && m < 0.4) text(ctx, "改", cx, cy + 2, { size: 34, weight: 800, color: "#fff", alpha: 1 - m * 2.5 });
        ctx.restore();
      }
    }
    ctx.restore();

    // 「没必要」章：红框斜盖在四个工作台上
    const st = sm(T.stamp, T.stamp + 0.18, u, easeOut);
    if (st > 0 && out > 0) {
      ctx.save();
      ctx.globalAlpha = out * (1 - sm(T.turn - 0.2, T.turn + 0.2, u));
      ctx.translate(W / 2, 1130);
      ctx.rotate(-0.16);
      const s = lerp(2.4, 1, st);
      ctx.scale(s, s);
      rr(ctx, -330, -110, 660, 220, 26);
      ctx.fillStyle = STAMP;
      ctx.fill();
      ctx.lineWidth = 14;
      ctx.strokeStyle = RED;
      ctx.stroke();
      text(ctx, "没必要", 0, 8, { size: 150, weight: 900, color: RED });
      ctx.restore();
    }
  }

  // 片头的问题：第 0 帧就在，刷到的人第一眼就知道这条讲什么
  function sceneHook(ctx, u) {
    if (u > T.shops + 0.4) return;
    const out = sm(T.morph - 0.1, T.shops + 0.2, u);
    ctx.save();
    ctx.globalAlpha = 1 - out;
    ctx.translate(0, -260 * easeIO(out));
    // 小标签：说给谁听
    ctx.font = `700 46px ${SANS}`;
    const tag = "开了很多家店的客服";
    const tw = ctx.measureText(tag).width + 64;
    rr(ctx, W / 2 - tw / 2, 250, tw, 84, 42);
    ctx.fillStyle = "rgba(255,107,44,0.16)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ACCENT;
    ctx.stroke();
    text(ctx, tag, W / 2, 294, { size: 46, weight: 700, color: HOT });
    text(ctx, "改一句话术", W / 2, 500, { size: 136, weight: 900 });
    // 「20」跟着小方块一格格亮，每亮一格跳一下
    const lit = clamp(Math.floor((u - sqLit(0)) / 0.105) + 1, 0, SHOPS);
    const bump = lit > 0 && lit < SHOPS ? Math.exp(-((u - sqLit(0)) % 0.105) * 30) : 0;
    const done = u >= sqLit(SHOPS - 1) ? easeBack(clamp((u - sqLit(SHOPS - 1)) / 0.3, 0, 1)) : 0;
    ctx.save();
    ctx.translate(W / 2, 760);
    const s = 1 + bump * 0.05 + done * 0.06 - (u >= sqLit(SHOPS - 1) ? 0.06 : 0);
    ctx.scale(s, s);
    segs(ctx, [{ t: "要改 ", color: FG }, { t: "20", color: HOT }, { t: " 次？", color: FG }], 0, 0, { size: 150, weight: 900, align: "center" });
    ctx.restore();
    if (done > 0) glow(ctx, W / 2, 760, 520, "rgba(255,107,44,0.7)", 0.25 * done * (1 - out));
    ctx.restore();
  }

  // 片头下面那一行计数：已改 N / 20 家
  function counter(ctx, u) {
    const a = win(u, savedAt(0) - 0.1, T.turn, 0.25);
    if (a <= 0) return;
    const n = savedCount(u);
    const reset = u >= T.reset;
    const bump = n > 0 && !reset ? Math.exp(-(u - savedAt(n - 1)) * 10) : 0;
    ctx.save();
    ctx.globalAlpha = a;
    const y = 1800;
    rr(ctx, 120, y - 64, W - 240, 128, 64);
    ctx.fillStyle = PLATE;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = reset ? RED : LINE;
    ctx.stroke();
    ctx.translate(W / 2, y);
    ctx.scale(1 + bump * 0.08, 1 + bump * 0.08);
    segs(ctx, [{ t: reset ? "又从 " : "已改 ", color: MUTED }, { t: String(n), color: reset ? RED : HOT }, { t: " / 20 家", color: MUTED }], 0, 4, { size: 64, weight: 800, align: "center" });
    ctx.restore();
  }

  // ③ 18.5–21.5s：所以我做了一个软件 → 话术精灵
  function sceneTurn(ctx, u, opts) {
    const a = win(u, T.turn, T.solve + CUT, CUT);
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    const l1 = win(u, T.turn + 0.15, T.brand + 0.1, 0.22);
    if (l1 > 0) {
      const pop = easeBack(clamp((u - T.turn - 0.15) / 0.3, 0, 1));
      ctx.save();
      ctx.globalAlpha = a * l1;
      ctx.translate(W / 2, 900);
      ctx.scale(lerp(0.6, 1, pop), lerp(0.6, 1, pop));
      text(ctx, "所以，", 0, -110, { size: 84, weight: 700, color: MUTED });
      text(ctx, "我做了一个软件", 0, 30, { size: 112, weight: 900 });
      ctx.restore();
    }
    const l2 = sm(T.brand, T.brand + 0.4, u, easeOut);
    if (l2 > 0) {
      const s = lerp(1.4, 1, l2);
      ctx.save();
      ctx.globalAlpha = a * l2;
      ctx.translate(W / 2, 900);
      ctx.scale(s, s);
      drawLogo(ctx, opts, 0, -260, 220);
      text(ctx, "话术精灵", 0, 0, { size: 150, weight: 900 });
      segs(ctx, marked("[专门管理话术]的软件", MUTED), 0, 150, { size: 64, weight: 700, align: "center" });
      ctx.restore();
      glow(ctx, W / 2, 860, 600, "rgba(255,107,44,0.7)", 0.3 * l2 * (1 - sm(T.brand + 0.4, T.solve, u)));
    }
    ctx.restore();
  }

  function drawLogo(ctx, opts, x, y, h) {
    const img = opts.logo;
    if (!img || !img.complete || !img.naturalWidth) return;
    const w = (h * img.naturalWidth) / img.naturalHeight;
    ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
  }

  // ---------- ④ 21.5–30.9s：一屏只放一家店的工作台，话术精灵磁吸在它右边；改一次 → 双击贴入、回车发出 → Alt+Tab 换下一家店接着用（issue #13） ----------
  // 真实场景（客户端 magnet_pin_mixin_pkg）：开了磁吸，话术精灵主界面贴在外部聊天窗口的右边、高度跟它一样；
  // 小精灵站在选中的话术行上，发送时踩一脚（sprite_stage_pkg/stage.py）。双击话术＝只贴进输入框，回车才发出（同「怎么用」短片）。
  const BENCH = { x: 24, y: 640, w: 620, h: 1060 }; // 前台那家店的工作台（画布坐标）
  const BK = 2; // 工作台按原生像素画，放大 2 倍
  const DOCK = { x: BENCH.x + BENCH.w, y: BENCH.y, w: 412, h: BENCH.h }; // 磁吸在右边的话术精灵
  const ROW1_Y = DOCK.y + 306; // 要改、要双击的那一行
  const ROW1_H = 132;
  const benchOpts = { list: false, notice: false, headH: 44, inputH: 120, tabW: 60, pddAlert: false };
  function benchChat(p) {
    const d = PCX().dims(PLATS[p], benchOpts);
    return { x: d.left, y: d.top, w: BENCH.w / BK - d.left, h: BENCH.h / BK - d.top };
  }
  // 每家店：双击 → 话术飞进输入框 → 按回车 → 发出；发完 Alt+Tab 换到下一家（四个工作台轮一遍）
  const USE_AT = [24.4, 26.15, 27.9, 29.65];
  const useBeat = (k) => {
    const d = USE_AT[k];
    return { d, fly: d + 0.15, land: d + 0.4, enter: d + 0.5, send: d + 0.6 };
  };
  const altAt = (k) => useBeat(k).send + 0.4; // 第 k 次 Alt+Tab 按下 Alt（k = 0–2）
  const ALT = { tab: 0.08, swap: 0.45, done: 0.7, up: 0.55 }; // 相对 altAt：按 Tab、松手后窗口换到前台、松开 Alt
  // 此刻在前台的是哪家：{ cur, next, m }，m 是换到 next 的进度
  function frontAt(u) {
    let cur = 0;
    for (let k = 0; k < USE_AT.length - 1; k++) {
      const a = altAt(k);
      if (u >= a + ALT.done) cur = k + 1;
      else if (u >= a + ALT.swap) return { cur: k, next: k + 1, m: easeIO((u - a - ALT.swap) / (ALT.done - ALT.swap)) };
    }
    return { cur, next: cur, m: 0 };
  }
  let benchGeoCache = null;
  const benchGeo = (p) => {
    if (!benchGeoCache) {
      const ctx = document.createElement("canvas").getContext("2d");
      benchGeoCache = PLATS.map((plat, i) => PCX().draw(ctx, plat, benchChat(i), { ...benchOpts, shops: [{}] }));
    }
    return benchGeoCache[p];
  };
  const toBench = (x, y) => ({ x: BENCH.x + x * BK, y: BENCH.y + y * BK });

  let camSolve = null;
  const CAM_SOLVE = () =>
    (camSolve ||= [
      WIDE(T.solve, 0.92),
      WIDE(22.2, 1),
      { u: 22.5, x: W - W / (2 * 1.55), y: ROW1_Y + 60, z: 1.55 },
      { u: 23.75, x: W - W / (2 * 1.55), y: ROW1_Y + 60, z: 1.55 },
      WIDE(24.15, 1),
      WIDE(T.compare, 1),
    ]);

  function solveState(u) {
    const e = SOLVE_EDIT;
    if (u < e.s) return { phase: "old" };
    const k = (u - e.s) / e.d;
    if (k < 0.35) return { phase: "sel" };
    if (k < 1) return { phase: "type", typed: k < 0.68 ? 1 : 2 };
    return { phase: "saved", flash: 1 - sm(0, 0.6, u - e.s - e.d) };
  }

  // 磁吸图标：一块 U 形磁铁（开着磁吸就是品牌橙）
  function magnet(ctx, x, y, s, color) {
    ctx.beginPath();
    ctx.arc(x, y, s, Math.PI, 0, true);
    ctx.lineWidth = s * 0.55;
    ctx.strokeStyle = color;
    ctx.lineCap = "butt";
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.fillRect(x - s - s * 0.28, y - s * 0.05, s * 0.56, s * 0.35);
    ctx.fillRect(x + s - s * 0.28, y - s * 0.05, s * 0.56, s * 0.35);
  }

  // 话术精灵主界面（客户端白色主题的竖条版：标题栏 → 三个话术域页签 → 0–9 套号 → 一级分类 → 二级分类 → 话术行 → 搜索行 → 底栏）
  function dockPanel(ctx, u, x, snap) {
    const { y, w, h } = DOCK;
    rr(ctx, x, y, w, h, 8);
    ctx.fillStyle = P.frame;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = P.base;
    ctx.stroke();
    // 标题栏：磁吸开着（置顶按钮在磁吸时隐藏）
    text(ctx, "话术精灵", x + 22, y + 34, { size: 26, weight: 800, color: P.ink, align: "left" });
    const mx = x + w - 112;
    if (snap > 0) glow(ctx, mx, y + 36, 70, "rgba(255,107,44,0.9)", snap * 0.7);
    magnet(ctx, mx, y + 38, 11, ACCENT);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = P.digit;
    ctx.beginPath();
    ctx.moveTo(x + w - 74, y + 36);
    ctx.lineTo(x + w - 56, y + 36);
    ctx.moveTo(x + w - 36, y + 27);
    ctx.lineTo(x + w - 18, y + 45);
    ctx.moveTo(x + w - 18, y + 27);
    ctx.lineTo(x + w - 36, y + 45);
    ctx.stroke();
    // 页签
    const ty = y + 70;
    ctx.fillStyle = P.base;
    ctx.fillRect(x + 12, ty + 50, w - 24, 1.5);
    ["团队话术", "个人话术", "离线话术"].forEach((t, k) => {
      const tx = x + 14 + k * 128;
      if (k === 0) {
        ctx.fillStyle = P.paper;
        ctx.fillRect(tx, ty, 122, 51);
        ctx.lineWidth = 2;
        ctx.strokeStyle = P.ink;
        ctx.beginPath();
        ctx.moveTo(tx, ty + 51);
        ctx.lineTo(tx, ty);
        ctx.lineTo(tx + 122, ty);
        ctx.lineTo(tx + 122, ty + 51);
        ctx.stroke();
      }
      text(ctx, t, tx + 61, ty + 27, { size: 24, weight: k === 0 ? 800 : 500, color: k === 0 ? P.ink : P.digit });
    });
    // 套号 0–9
    const dy = y + 138;
    text(ctx, "默认", x + 16, dy + 20, { size: 21, weight: 700, color: P.ink, align: "left" });
    for (let d = 0; d < 10; d++) {
      const dx = x + 70 + d * 33;
      if (d === 0) {
        rr(ctx, dx, dy, 30, 40, 5);
        ctx.fillStyle = P.peach;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = P.ink;
        ctx.stroke();
      }
      text(ctx, String(d), dx + 15, dy + 21, { size: 22, weight: d === 0 ? 800 : 500, color: d === 0 ? P.ink : P.digit, font: MONO });
    }
    // 一级分类
    const cy = y + 196;
    ["售前", "物流", "售后"].forEach((t, k) => {
      const cx = x + 16 + k * 110;
      rr(ctx, cx, cy, 98, 44, 7);
      ctx.fillStyle = k === 1 ? P.peach : P.chip;
      ctx.fill();
      if (k === 1) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = P.ink;
        ctx.stroke();
      }
      text(ctx, t, cx + 49, cy + 23, { size: 24, weight: k === 1 ? 800 : 500, color: P.ink });
    });
    // 二级分类（展开的是桃色条）
    ctx.fillStyle = P.peach;
    ctx.fillRect(x + 12, y + 254, w - 24, 42);
    text(ctx, "▾ 发货", x + 24, y + 276, { size: 24, weight: 700, color: P.ink, align: "left" });
    // 第 1 行：改的、双击的都是它
    const st = solveState(u);
    const ry = ROW1_Y;
    if (st.phase !== "old") {
      rr(ctx, x + 10, ry, w - 20, ROW1_H, 8);
      ctx.fillStyle = st.phase === "saved" ? (st.flash > 0 ? `rgba(255,107,44,${0.12 + 0.25 * st.flash})` : P.peach) : P.paper;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = st.phase === "saved" && st.flash > 0 ? ACCENT : P.ink;
      ctx.stroke();
    }
    plane(ctx, x + 20, ry + 14, 32);
    segs(ctx, [{ t: "1. ", color: P.digit }, { t: "发货时间", color: P.title }], x + 62, ry + 31, { size: 24, weight: 700 });
    let mid = { t: OLD, color: P.answer };
    if (st.phase === "sel") mid = { t: OLD, color: "#fff", bg: "#c2410c" };
    if (st.phase === "type") mid = { t: NEW.slice(0, st.typed), color: "#c2410c" };
    if (st.phase === "saved") mid = { t: NEW, color: "#c2410c" };
    segs(ctx, [{ t: PRE, color: P.answer }, mid, { t: POST_A, color: P.answer }], x + 22, ry + 76, { size: 30, weight: 700 });
    text(ctx, POST_B, x + 22, ry + 112, { size: 30, weight: 700, color: P.answer, align: "left" });
    if (st.phase === "type" && Math.floor(u * 6) % 2 === 0) {
      ctx.font = `700 30px ${SANS}`;
      ctx.fillStyle = "#c2410c";
      ctx.fillRect(x + 22 + ctx.measureText(PRE + NEW.slice(0, st.typed)).width + 1, ry + 58, 3, 36);
    }
    // 另外两行
    [["2. ", "物流查询", "亲，帮您查一下物流哦～"], ["3. ", "催发货", "已经帮您催仓库了～"]].forEach(([n, t, a], k) => {
      const yy = ry + ROW1_H + 14 + k * 104;
      plane(ctx, x + 20, yy + 8, 28);
      segs(ctx, [{ t: n, color: P.digit }, { t, color: P.title }], x + 58, yy + 22, { size: 22, weight: 700 });
      text(ctx, a, x + 22, yy + 62, { size: 24, weight: 500, color: P.answer, align: "left" });
      ctx.fillStyle = "rgba(117,104,95,0.25)";
      ctx.fillRect(x + 14, yy + 92, w - 28, 1);
    });
    ctx.fillStyle = P.chip;
    ctx.fillRect(x + 12, y + 668, w - 24, 42);
    text(ctx, "▸ 退换", x + 24, y + 690, { size: 24, weight: 600, color: P.ink, align: "left" });
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 760, 18, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = P.digit;
    ctx.stroke();
    text(ctx, "+", x + w / 2, y + 760, { size: 28, weight: 500, color: P.digit });
    // 搜索行 + 底栏
    const sy = y + h - 150;
    rr(ctx, x + 12, sy, w - 24, 56, 8);
    ctx.fillStyle = P.paper;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = P.base;
    ctx.stroke();
    text(ctx, "Alt+Q 定位搜索栏", x + 30, sy + 29, { size: 21, color: "#9a8b7d", align: "left" });
    text(ctx, "全部", x + w - 52, sy + 29, { size: 21, weight: 700, color: P.ink });
    text(ctx, "luyao2089.cc", x + 20, y + h - 46, { size: 19, color: P.digit, align: "left", font: MONO });
    // 「只改 1 次」
    if (st.phase === "saved") {
      const p = easeBack(clamp((u - SOLVE_EDIT.s - SOLVE_EDIT.d) / 0.3, 0, 1)) * (1 - sm(T.use - 0.3, T.use, u));
      if (p > 0) {
        ctx.save();
        ctx.translate(x + w / 2, ry + ROW1_H + 40);
        ctx.scale(p, p);
        rr(ctx, -110, -34, 220, 68, 34);
        ctx.fillStyle = ACCENT;
        ctx.fill();
        text(ctx, "只改 1 次", 0, 2, { size: 34, weight: 800, color: "#fff" });
        ctx.restore();
      }
    }
  }

  // 小精灵：先在底栏老家，开始改话术时跳上第 1 行、站在行的右上角；每次发送踩一脚
  function sprite(ctx, u, opts, x) {
    const img = opts.logo;
    if (!img || !img.complete || !img.naturalWidth) return;
    const home = { x: x + DOCK.w - 52, y: DOCK.y + DOCK.h - 14 };
    const row = { x: x + DOCK.w - 58, y: ROW1_Y + 6 };
    const j = sm(SOLVE_EDIT.s - 0.35, SOLVE_EDIT.s, u);
    let fx = lerp(home.x, row.x, j);
    let fy = lerp(home.y, row.y, j) - Math.sin(Math.PI * j) * 160;
    let sx = 1;
    let sy = 1;
    USE_AT.forEach((_, k) => {
      const b = useBeat(k);
      const hop = clamp((u - (b.send - 0.3)) / 0.3, 0, 1);
      if (hop > 0 && hop < 1) fy -= Math.sin(Math.PI * hop) * 46;
      const sq = u >= b.send ? Math.exp(-(u - b.send) * 14) : 0;
      sx *= 1 + 0.22 * sq;
      sy *= 1 - 0.22 * sq;
    });
    // 改好那一下开心蹦一下
    const sv = u - SOLVE_EDIT.s - SOLVE_EDIT.d;
    if (sv >= 0 && sv < 0.35) fy -= Math.sin((Math.PI * sv) / 0.35) * 60;
    const h = 78;
    const w = (h * img.naturalWidth) / img.naturalHeight;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.scale(sx, sy);
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
  }

  // 一个工作台（原生像素画好再放大）：顾客问「什么时候发货？」→ 输入框里贴进话术 → 回车发出
  function bench(ctx, p, u) {
    const plat = PLATS[p];
    const sk = PCX().SKINS[plat];
    const b = useBeat(p);
    const sent = u >= b.send;
    const typing = u >= b.land && !sent;
    const press = u >= b.enter && u < b.send + 0.12 ? 1 - sm(b.send, b.send + 0.12, u) : 0;
    ctx.save();
    ctx.translate(BENCH.x, BENCH.y);
    ctx.scale(BK, BK);
    const shops = Array.from({ length: ROWS }, (_, t) => ({ done: t === 0 && sent }));
    const g = PCX().draw(ctx, plat, benchChat(p), { ...benchOpts, shops, active: 0, customer: "小陈", typing, press, sendGlow: press, frame: FRAME });
    ctx.save();
    rr(ctx, g.msgs.x, g.msgs.y, g.msgs.w, g.msgs.h, 0);
    ctx.clip();
    const m = g.msgs;
    PCX().face(ctx, m.x + 10, m.y + 14, 26, { shape: sk.avatar, bg: "#c9b8a8" });
    ctx.font = `400 15px ${SANS}`;
    const ask = "什么时候发货？";
    const aw = ctx.measureText(ask).width + 22;
    rr(ctx, m.x + 44, m.y + 14, aw, 34, 6);
    ctx.fillStyle = sk.in;
    ctx.fill();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = sk.inLine === sk.msgBg ? "#e3e5e8" : sk.inLine;
    ctx.stroke();
    text(ctx, ask, m.x + 55, m.y + 31.5, { size: 15, color: "#1f2329", align: "left" });
    if (sent) {
      const pop = easeBack(clamp((u - b.send) / 0.25, 0, 1));
      ctx.font = `400 15px ${SANS}`;
      const bw = ctx.measureText(PRE + NEW + POST_A).width + 22;
      const bx = m.x + m.w - 44 - bw;
      const by = m.y + 66;
      ctx.save();
      ctx.translate(bx + bw, by + 26);
      ctx.scale(pop, pop);
      ctx.translate(-(bx + bw), -(by + 26));
      PCX().face(ctx, m.x + m.w - 36, by, 26, { shape: sk.avatar, bg: sk.accent });
      rr(ctx, bx, by, bw, 54, 6);
      ctx.fillStyle = sk.own;
      ctx.fill();
      segs(ctx, [{ t: PRE, color: "#1f2329" }, { t: NEW, color: "#c2410c" }, { t: POST_A, color: "#1f2329" }], bx + 11, by + 16, { size: 15, weight: 400 });
      text(ctx, POST_B, bx + 11, by + 38, { size: 15, color: "#1f2329", align: "left" });
      if (sk.read) PCX().readMark(ctx, bx - 5, by + 46, 10);
      ctx.restore();
    }
    ctx.restore();
    // 输入框：贴进来的话术（回车前可以改，这里直接发）
    if (typing) {
      segs(ctx, [{ t: PRE, color: "#1f2329" }, { t: NEW, color: "#c2410c" }, { t: POST, color: "#1f2329" }], g.text.x, g.text.y + 14, { size: 14, weight: 400 });
      if (Math.floor(u * 4) % 2 === 0) {
        ctx.font = `400 14px ${SANS}`;
        ctx.fillStyle = "#1f2329";
        ctx.fillRect(g.text.x + ctx.measureText(PRE + NEW + POST).width + 1, g.text.y + 5, 1, 18);
      }
    }
    ctx.restore();
    const flash = sent ? 1 - sm(0, 0.5, u - b.send) : 0;
    if (flash > 0) glow(ctx, BENCH.x + BENCH.w / 2, toBench(0, m.y + 92).y, 300, "rgba(255,107,44,0.9)", flash * 0.4);
  }

  // 鼠标箭头
  function cursor(ctx, x, y, press) {
    ctx.save();
    ctx.translate(x, y);
    const s = 1.7 * (1 - press * 0.12);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 22);
    ctx.lineTo(5.5, 17);
    ctx.lineTo(9.5, 26);
    ctx.lineTo(13, 24.5);
    ctx.lineTo(9, 15.8);
    ctx.lineTo(16, 15.8);
    ctx.closePath();
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#111";
    ctx.stroke();
    ctx.restore();
  }

  function keycap(ctx, x, y, label, { size = 1, press = 0, alpha = 1 } = {}) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.font = `700 64px ${SANS}`;
    const w = Math.max(150, ctx.measureText(label).width + 80);
    const h = 130;
    const depth = 16 * (1 - press);
    rr(ctx, -w / 2, -h / 2 + 16, w, h, 24);
    ctx.fillStyle = "#3a1a0b";
    ctx.fill();
    rr(ctx, -w / 2, -h / 2 + (16 - depth), w, h, 24);
    ctx.fillStyle = press > 0.5 ? ACCENT : "#f2ece6";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(0,0,0,.35)";
    ctx.stroke();
    text(ctx, label, 0, 16 - depth, { size: 60, weight: 700, color: press > 0.5 ? "#fff" : "#1a1714" });
    ctx.restore();
  }

  // Windows 的 Alt+Tab 切换器：屏幕中间一块深色面板，一排打开着的窗口缩略图，白框跟着 Tab 走；已经发过的店角上打勾
  function altTab(ctx, u, k) {
    const a = altAt(k);
    const al = win(u, a, a + ALT.up + 0.12, 0.1);
    if (al <= 0) return;
    const sel = u >= a + ALT.tab ? k + 1 : k;
    const n = PLATS.length;
    const slot = 230;
    const ox = (W - n * slot) / 2;
    const top = 860;
    ctx.save();
    ctx.globalAlpha = al;
    const pop = lerp(0.94, 1, easeOut(clamp((u - a) / 0.12, 0, 1)));
    ctx.translate(W / 2, 1060);
    ctx.scale(pop, pop);
    ctx.translate(-W / 2, -1060);
    ctx.fillStyle = VEIL;
    ctx.fillRect(0, 0, W, H);
    rr(ctx, ox - 30, top - 30, n * slot + 60, 400, 18);
    ctx.fillStyle = "rgba(38,38,38,0.96)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.stroke();
    const ts = 0.5; // 缩略图：原生像素 × 0.5
    PLATS.forEach((plat, i) => {
      const sx = ox + i * slot;
      if (i === sel) {
        rr(ctx, sx + 4, top - 10, slot - 8, 352, 12);
        ctx.fillStyle = "rgba(255,255,255,0.1)";
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#fff";
        ctx.stroke();
      }
      // 窗口标题：图标位 + 打码的店名（不写平台名、不画标志）
      rr(ctx, sx + 20, top + 6, 22, 22, 5);
      ctx.fillStyle = PCX().SKINS[plat].accent;
      ctx.fill();
      rr(ctx, sx + 52, top + 11, 110, 12, 6);
      ctx.fillStyle = "rgba(200,200,200,0.45)";
      ctx.fill();
      const tw = (BENCH.w / BK) * ts;
      const tx = sx + (slot - tw) / 2;
      ctx.save();
      ctx.translate(tx, top + 42);
      ctx.scale(ts, ts);
      rr(ctx, 0, 0, BENCH.w / BK, BENCH.h / BK, 4);
      ctx.clip();
      PCX().draw(ctx, plat, benchChat(i), { ...benchOpts, shops: [{ done: u >= useBeat(i).send }], customer: "小陈" });
      ctx.restore();
      if (u >= useBeat(i).send) check(ctx, tx + tw - 8, top + 50, 22);
    });
    ctx.restore();
    // 键帽：Alt 一直按着，Tab 按一下
    const kp = win(u, a + ALT.tab - 0.02, a + ALT.tab + 0.18, 0.04);
    keycap(ctx, W / 2 - 130, 1360, "Alt", { size: 0.75, press: u < a + ALT.up ? 1 : 0, alpha: al });
    text(ctx, "+", W / 2, 1372, { size: 60, weight: 800, color: FG, alpha: al });
    keycap(ctx, W / 2 + 140, 1360, "Tab", { size: 0.75, press: kp, alpha: al });
  }

  function sceneSolve(ctx, u, opts) {
    const a = win(u, T.solve, T.compare + CUT, CUT);
    if (a <= 0) return;
    const cam = camAt(CAM_SOLVE(), u);
    ctx.save();
    ctx.globalAlpha = a;
    applyCam(ctx, cam);
    // 工作台弹出来；Alt+Tab 松手时上一家退到后面、下一家换到前台
    const pin = easeBack(clamp((u - T.solve) / 0.45, 0, 1));
    const f = frontAt(u);
    const layer = (p, alpha, s) => {
      if (alpha <= 0) return;
      ctx.save();
      ctx.globalAlpha = a * alpha;
      const cx = BENCH.x + BENCH.w / 2;
      const cy = BENCH.y + BENCH.h / 2;
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      ctx.translate(-cx, -cy);
      bench(ctx, p, u);
      ctx.restore();
    };
    if (f.m > 0) {
      layer(f.cur, 1 - f.m, 1 - 0.06 * f.m);
      layer(f.next, f.m, 0.94 + 0.06 * f.m);
    } else layer(f.cur, clamp(pin, 0, 1), lerp(0.7, 1, pin));
    // 话术精灵从右边滑进来，「啪」地磁吸到工作台右边；每换一家店，它跟着重新吸一下
    let dx = (1 - sm(T.solve + 0.15, T.dock, u, easeOut)) * 460;
    let snap = u >= T.dock ? 1 - sm(0, 0.5, u - T.dock) : 0;
    for (let k = 0; k < USE_AT.length - 1; k++) {
      const s = altAt(k) + ALT.swap;
      if (u >= s && u < s + 0.4) {
        const t = (u - s) / 0.4;
        dx += Math.sin(Math.PI * Math.min(1, t * 1.6)) * 26 * (1 - t);
        snap = Math.max(snap, 1 - t);
      }
    }
    const x = DOCK.x + dx;
    ctx.save();
    ctx.globalAlpha = a * sm(T.solve + 0.15, T.solve + 0.35, u);
    dockPanel(ctx, u, x, snap);
    sprite(ctx, u, opts, x);
    ctx.restore();
    // 双击：鼠标落到第 1 行上点两下 → 话术飞进输入框 → 回车
    const rowC = { x: x + 210, y: ROW1_Y + 72 };
    const ca = win(u, T.use - 0.1, T.compare, 0.15);
    if (ca > 0) {
      const enter = sm(T.use - 0.1, USE_AT[0] - 0.1, u);
      const cx = lerp(rowC.x + 200, rowC.x, enter);
      const cy = lerp(rowC.y + 520, rowC.y, enter);
      let press = 0;
      USE_AT.forEach((_, k) => {
        const b = useBeat(k);
        [b.d, b.d + 0.13].forEach((c, i) => {
          const r = u - c;
          if (r >= 0 && r < 0.4) {
            ctx.beginPath();
            ctx.arc(cx, cy, 20 + r * 160, 0, Math.PI * 2);
            ctx.lineWidth = 5 * (1 - r / 0.4);
            ctx.strokeStyle = `rgba(255,107,44,${(1 - r / 0.4) * 0.9})`;
            ctx.stroke();
          }
          if (r >= 0 && r < 0.08) press = 1;
        });
      });
      ctx.save();
      ctx.globalAlpha = a * ca;
      cursor(ctx, cx, cy, press);
      ctx.restore();
    }
    USE_AT.forEach((_, k) => {
      const b = useBeat(k);
      const t = (u - b.fly) / (b.land - b.fly);
      if (t >= 0 && t < 1) {
        const g = benchGeo(k);
        const to = toBench(g.text.x + 60, g.text.y + 14);
        const e = easeIO(t);
        const px = lerp(x + 30, to.x, e);
        const py = lerp(ROW1_Y + 76, to.y, e) - Math.sin(Math.PI * e) * 220;
        const s = lerp(1, 0.75, e);
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(s, s);
        ctx.font = `700 28px ${SANS}`;
        const w = ctx.measureText(PRE + NEW + POST).width + 32;
        rr(ctx, -20, -30, w, 60, 10);
        ctx.fillStyle = P.paper;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = ACCENT;
        ctx.stroke();
        segs(ctx, [{ t: PRE, color: P.answer }, { t: NEW, color: "#c2410c" }, { t: POST, color: P.answer }], -4, 1, { size: 28, weight: 700 });
        ctx.restore();
        glow(ctx, px, py, 120, "rgba(255,160,110,1)", 0.5 * (1 - t));
      }
      // 回车键帽：浮在工作台输入框上方
      const ka = win(u, b.land - 0.1, b.send + 0.2, 0.08);
      if (ka > 0) {
        const g = benchGeo(k);
        const at = toBench(g.send.x + g.send.w / 2, g.input.y);
        const kp = u >= b.enter && u < b.send + 0.1 ? 1 : 0;
        keycap(ctx, Math.min(at.x - 40, BENCH.x + BENCH.w - 130), at.y - 90, "Enter", { size: 0.62, press: kp, alpha: ka });
      }
    });
    ctx.restore();
    for (let k = 0; k < USE_AT.length - 1; k++) altTab(ctx, u, k);
  }

  // ---------- ⑤ 30.9–34.4s：以前 20 次 vs 现在 1 次 → 节约时间，快速高效率 ----------
  function sceneCompare(ctx, u) {
    const a = win(u, T.compare, T.value + 0.3, CUT);
    if (a > 0) {
      ctx.save();
      ctx.globalAlpha = a;
      const before = sm(T.compare + 0.1, T.compare + 0.4, u, easeOut);
      text(ctx, "以前", W / 2, 500, { size: 64, weight: 700, color: MUTED, alpha: before });
      for (let i = 0; i < SHOPS; i++) {
        const at = T.compare + 0.2 + i * 0.04;
        const p = easeBack(clamp((u - at) / 0.2, 0, 1));
        if (p <= 0) continue;
        const x = W / 2 - 4.5 * 84 + (i % 10) * 84;
        const y = 610 + Math.floor(i / 10) * 84;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(p, p);
        rr(ctx, -34, -34, 68, 68, 10);
        ctx.fillStyle = "rgba(255,59,48,0.2)";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = RED;
        ctx.stroke();
        text(ctx, "改", 0, 2, { size: 32, weight: 800, color: RED });
        ctx.restore();
      }
      ctx.globalAlpha = a * sm(T.compare + 0.6, T.compare + 0.9, u, easeOut);
      segs(ctx, [{ t: "改 ", color: FG }, { t: "20", color: RED }, { t: " 次", color: FG }], W / 2, 860, { size: 110, weight: 900, align: "center" });
      ctx.globalAlpha = a;
      const now = sm(T.compare + 1.2, T.compare + 1.5, u, easeOut);
      if (now > 0) {
        ctx.save();
        ctx.globalAlpha = a * now;
        text(ctx, "现在", W / 2, 1060, { size: 64, weight: 700, color: MUTED });
        const p = easeBack(clamp((u - T.compare - 1.3) / 0.3, 0, 1));
        ctx.translate(W / 2, 1170);
        ctx.scale(p, p);
        rr(ctx, -40, -40, 80, 80, 12);
        ctx.fillStyle = ACCENT;
        ctx.fill();
        text(ctx, "改", 0, 2, { size: 38, weight: 800, color: "#fff" });
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = a * now;
        segs(ctx, [{ t: "改 ", color: FG }, { t: "1", color: HOT }, { t: " 次", color: FG }], W / 2, 1330, { size: 110, weight: 900, align: "center" });
        ctx.restore();
      }
      ctx.restore();
    }
  }

  // 「节约时间，快速高效率」：在 T.value 砸下来，片尾缩到 logo 下面
  function slogan(ctx, u) {
    if (u < T.value) return;
    const land = sm(T.value, T.value + 0.22, u, easeOut);
    const settle = sm(T.end, T.end + 0.8, u);
    const y = lerp(880, 840, settle);
    const s = lerp(lerp(1.8, 1, land), 0.52, settle);
    ctx.save();
    ctx.globalAlpha = land;
    ctx.translate(W / 2, y);
    ctx.scale(s, s);
    text(ctx, "节约时间", 0, -80, { size: 170, weight: 900, color: HOT });
    text(ctx, "快速高效率", 0, 110, { size: 150, weight: 900 });
    ctx.restore();
    if (u < T.end + 0.4) glow(ctx, W / 2, 880, 700, "rgba(255,107,44,0.8)", 0.35 * land * (1 - settle));
  }

  // ---------- ⑥ 34.4–40s：片尾——话术精灵 + 作者账号（底部留给播放器的「再看一遍」字条） ----------
  function sceneEnd(ctx, u, opts) {
    const a = sm(T.end, T.end + 0.6, u);
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    const bob = Math.sin(u * 2.2) * 6;
    drawLogo(ctx, opts, W / 2, 330 + bob, 200);
    text(ctx, "话术精灵", W / 2, 540, { size: 112, weight: 900 });
    text(ctx, "SoftTalk", W / 2, 640, { size: 44, weight: 600, color: MUTED, font: MONO });
    ctx.restore();
    const w2 = sm(T.end + 0.8, T.end + 1.3, u, easeOut);
    if (w2 > 0) {
      ctx.save();
      ctx.globalAlpha = w2;
      const p = easeBack(clamp((u - T.end - 1.0) / 0.4, 0, 1));
      ctx.translate(W / 2, 1270);
      ctx.scale(p, p);
      rr(ctx, -360, -90, 720, 180, 90);
      ctx.fillStyle = ACCENT;
      ctx.fill();
      // 账号一个字一个字敲出来
      const n = clamp(Math.floor((u - T.end - 1.3) / 0.08), 0, WECHAT.length);
      segs(ctx, [{ t: WECHAT.slice(0, n), color: ON_ACCENT }, { t: WECHAT.slice(n), color: "rgba(0,0,0,0)" }], 0, 4, { size: 88, weight: 800, align: "center", font: SANS });
      ctx.restore();
      glow(ctx, W / 2, 1270, 520, "rgba(255,107,44,0.7)", 0.2 * w2);
    }
  }

  function render(ctx, u, opts) {
    ctx.save();
    background(ctx, u);
    sceneShops(ctx, u);
    sceneHook(ctx, u);
    counter(ctx, u);
    sceneTurn(ctx, u, opts);
    sceneSolve(ctx, u, opts);
    captions(ctx, u);
    sceneCompare(ctx, u);
    slogan(ctx, u);
    sceneEnd(ctx, u, opts);
    ctx.restore();
    impact(ctx, u, 0, { strength: 0.5, y: 760, flash: false }); // 第 0 帧不闪白：那一帧就是问题本身
    impact(ctx, u, T.shops, { strength: 0.6 });
    impact(ctx, u, T.stamp, { color: "255,59,48", strength: 0.8, y: 1130 });
    impact(ctx, u, T.brand, { strength: 0.7, y: 900 });
    impact(ctx, u, T.value, { strength: 1, y: 880 });
    vignette(ctx);
    // 最后一帧不淡出：停在账号上
  }

  // ---------- 声音：Web Audio 现合成 ----------
  // 120 BPM 的电子节拍：店铺段 Am–F–C–G（越改越急：加十六分镲和琶音），改完断拍、盖章；
  // 话术精灵出场后换成 C–G–Am–F 的亮色进行，加上和画面对齐的音效（亮格、敲键、保存、发送、冲击、嗖一声）。
  const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const MINOR = [
    { bass: 33, pad: [57, 60, 64] }, // Am
    { bass: 29, pad: [53, 57, 60] }, // F
    { bass: 36, pad: [55, 60, 64] }, // C
    { bass: 31, pad: [55, 59, 62] }, // G
  ];
  const MAJOR = [
    { bass: 36, pad: [60, 64, 67] }, // C
    { bass: 31, pad: [59, 62, 67] }, // G
    { bass: 33, pad: [57, 60, 64] }, // Am
    { bass: 29, pad: [57, 60, 65] }, // F
  ];

  function buildScore() {
    const ev = [];
    const add = (u, type, arg = {}, dur = 0) => ev.push({ u, type, arg, dur });
    const groove = (from, to, chords, { busy } = {}) => {
      for (let b = 0; from + b * BEAT < to - 0.01; b++) {
        const u = from + b * BEAT;
        add(u, "kick", { v: 1 });
        add(u + 0.25, "hat", { v: 0.5, open: b % 2 === 1 });
        if (b % 2 === 1) add(u, "clap", {});
        if (busy && u >= busy[0] && u < busy[1]) {
          add(u + 0.125, "hat", { v: 0.22 });
          add(u + 0.375, "hat", { v: 0.22 });
        }
      }
      for (let k = 0; from + k * 0.25 < to - 0.01; k++) {
        const u = from + k * 0.25;
        const c = chords[Math.floor((u - from) / 2) % 4];
        add(u, "bass", { n: c.bass + (k % 4 === 2 ? 12 : 0) + (k % 8 === 7 ? 7 : 0) }, 0.22);
      }
      for (let bar = 0; from + bar * 2 < to - 0.01; bar++) add(from + bar * 2, "pad", { notes: chords[bar % 4].pad, v: 0.5 }, Math.min(2, to - from - bar * 2));
    };
    const arp = (from, to, base, chords) => {
      const seq = [0, 1, 2, 1, 2, 0, 2, 1];
      for (let k = 0; from + k * 0.125 < to; k++) {
        const u = from + k * 0.125;
        const c = chords[Math.floor((u - base) / 2) % 4].pad;
        add(u, "pluck", { n: c[seq[k % 8]] + 12 + (k % 16 >= 8 ? 12 : 0), v: 0.5 });
      }
    };
    // ① 片头：一下冲击把人留住，20 个格子一格一声往上爬
    add(0, "impact", { v: 0.8 });
    add(0, "drone", {}, T.shops);
    for (let i = 0; i < SHOPS; i++) add(sqLit(i), "blip", { n: 64 + i, v: 0.7 });
    // 片头也不留空拍：半速底鼓 + 八分镲，越到 3 秒越密
    [0, 1, 2, 2.5, 2.75].forEach((u) => add(u, "kick", { v: 0.8 }));
    for (let u = 0.25; u < T.shops; u += 0.25) add(u, "hat", { v: 0.3 + u * 0.08, open: u > 2.5 });
    add(1.8, "riser", { len: 1.2 }, 1.2);
    add(T.morph, "whoosh", { len: 0.6, hi: 1 }, 0.6);
    // ② 20 家店
    add(T.shops, "impact", { v: 1 });
    groove(T.shops, T.done, MINOR, { busy: [T.grind, T.done] });
    arp(T.grind, T.done, T.shops, MINOR);
    for (let i = 0; i < SHOPS; i++) add(T.shops + 0.05 + i * 0.03, "pop", { n: 72 + (i % 8) * 2 });
    add(T.focus, "whoosh", { len: 0.9 }, 0.9);
    [T.grind, 11.4, 12.85].forEach((u) => add(u, "whoosh", { len: 0.4, hi: 1 }, 0.4));
    add(13.45, "whoosh", { len: 1.75 }, 1.75);
    EDITS.forEach((e, i) => {
      if (i < 4) {
        add(e.s, "blip", { n: 76, v: 0.6 });
        add(e.s + e.d * 0.4, "key", {});
        add(e.s + e.d * 0.7, "key", {});
        add(e.s + e.d, "snap", {});
      } else add(e.s + e.d, "blip", { n: 72 + (i - 4) * 1.5, v: 0.55 });
    });
    // 改完了 → 下次再优化，全部打回原形 → 盖章
    add(T.done, "chime", { n: 76, v: 0.6 });
    add(T.done, "pad", { notes: [57, 60, 64], v: 0.6 }, T.turn - T.done);
    add(T.reset, "zip", { up: 0 }, 0.5);
    add(T.reset, "thud", { v: 0.7 });
    for (let i = 0; i < 6; i++) add(T.reset + 0.1 + i * 0.12, "tick", { v: 0.6 });
    add(T.stamp, "impact", { v: 0.9 });
    add(T.stamp, "snap", {});
    add(T.stamp, "clap", {});
    // ③ 所以我做了一个软件
    add(T.turn, "pad", { notes: [48, 55, 60, 64], v: 0.7, long: 1 }, T.solve - T.turn);
    add(T.turn + 0.15, "chime", { n: 72, v: 0.6 });
    add(T.brand, "impact", { v: 0.6 });
    [0, 0.09, 0.18, 0.27].forEach((d, i) => add(T.brand + 0.05 + d, "chime", { n: [72, 76, 79, 84][i], v: 0.55 }));
    add(T.brand + 0.3, "shimmer", {}, 0.8);
    add(20.3, "riser", { len: 1.2 }, 1.2);
    // ④ 话术精灵：改一次，所有店铺都能用
    add(T.solve, "impact", { v: 0.8 });
    groove(T.solve, T.end, MAJOR, { busy: [T.use, T.compare] });
    arp(T.use, T.compare, T.solve, MAJOR);
    add(T.solve + 0.15, "whoosh", { len: 0.5 }, 0.5);
    add(T.dock, "snap", {});
    add(22.2, "whoosh", { len: 0.4 }, 0.4);
    add(SOLVE_EDIT.s - 0.3, "pop", { n: 79 });
    add(SOLVE_EDIT.s, "blip", { n: 79, v: 0.6 });
    add(SOLVE_EDIT.s + SOLVE_EDIT.d * 0.4, "key", {});
    add(SOLVE_EDIT.s + SOLVE_EDIT.d * 0.7, "key", {});
    add(SOLVE_EDIT.s + SOLVE_EDIT.d, "chime", { n: 84 });
    // 每家店：双击两下 → 飞进输入框 → 回车 → 发出；Alt+Tab：Tab 一下、换到前台、话术精灵重新吸上
    const PENTA = [76, 79, 81, 84];
    USE_AT.forEach((_, k) => {
      const b = useBeat(k);
      add(b.d, "tick", { v: 0.7 });
      add(b.d + 0.13, "tick", { v: 0.7 });
      add(b.fly, "zip", { up: 1 }, 0.3);
      add(b.enter, "key", {});
      add(b.send, "send", { n: PENTA[k], v: 0.5 });
      if (k < USE_AT.length - 1) {
        add(altAt(k) + ALT.tab, "key", {});
        add(altAt(k) + ALT.swap, "whoosh", { len: 0.3, hi: 1 }, 0.3);
        add(altAt(k) + ALT.swap + 0.1, "snap", {});
      }
    });
    // ⑤ 20 次 vs 1 次 → 节约时间，快速高效率
    for (let i = 0; i < SHOPS; i++) add(T.compare + 0.2 + i * 0.04, "tick", { v: 0.5 });
    add(T.compare + 1.3, "thud", { v: 0.8 });
    add(T.compare + 1.3, "chime", { n: 88 });
    add(T.value - 0.5, "riser", { len: 0.5 }, 0.5);
    add(T.value, "impact", { v: 1.2 });
    // ⑥ 片尾
    add(T.end, "pad", { notes: [48, 60, 64, 67, 72], v: 0.9, long: 1 }, SCRIPT - T.end);
    [0, 1, 2, 3].forEach((k) => add(T.end + k, "kick", { v: 0.5 }));
    for (let i = 0; i < WECHAT.length; i++) add(T.end + 1.3 + i * 0.08, "type", { v: 0.6 });
    add(T.end + 2.2, "chime", { n: 91, v: 0.5 });
    add(T.end + 2.3, "shimmer", {}, 0.8);
    // 换到片子时间（减 START）：START 之前结束的丢掉；跨过 START 的持续音（店铺段的和弦垫）从 0 开始、只留剩下的长度
    return ev
      .filter((e) => e.u >= START || e.u + e.dur > START + 0.05)
      .map((e) => {
        if (e.u >= START) return { ...e, u: e.u - START };
        const cut = START - e.u;
        return { ...e, u: 0, dur: e.dur - cut, arg: e.arg.len ? { ...e.arg, len: e.arg.len - cut } : e.arg };
      })
      .sort((a, b) => a.u - b.u);
  }

  class Synth {
    constructor() {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.comp = this.ctx.createDynamicsCompressor();
      this.comp.threshold.value = -14;
      this.comp.ratio.value = 4;
      this.master.connect(this.comp);
      this.comp.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 2;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      let seed = 1;
      for (let i = 0; i < len; i++) {
        seed = (seed * 16807) % 2147483647;
        d[i] = (seed / 2147483647) * 2 - 1;
      }
      // 简单混响：两路延迟反馈
      this.verb = this.ctx.createGain();
      this.verb.gain.value = 0.25;
      const d1 = this.ctx.createDelay(1);
      d1.delayTime.value = 0.19;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.35;
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 3000;
      this.verb.connect(d1);
      d1.connect(lp);
      lp.connect(fb);
      fb.connect(d1);
      lp.connect(this.master);
    }
    bus() {
      const g = this.ctx.createGain();
      g.connect(this.master);
      const v = this.ctx.createGain();
      v.connect(this.verb);
      g.connect(v);
      return g;
    }
    env(g, t, a, peak, d) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    }
    osc(type, f, t, end, out) {
      const o = this.ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      o.connect(out);
      o.start(t);
      o.stop(end);
      return o;
    }
    noiseSrc(t, end, out) {
      const s = this.ctx.createBufferSource();
      s.buffer = this.noise;
      s.loop = true;
      s.connect(out);
      s.start(t, Math.random() * 1.5);
      s.stop(end);
      return s;
    }
    filter(type, f, q, out) {
      const b = this.ctx.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      b.connect(out);
      return b;
    }
    gain(out) {
      const g = this.ctx.createGain();
      g.connect(out);
      return g;
    }
    // t：开始时刻；k：时间缩放（data-duration / 32）；skip：从中间开始时已经过去的秒数
    play(e, t, k, out, skip = 0) {
      const a = e.arg;
      const v = a.v ?? 1;
      switch (e.type) {
        case "kick": {
          const g = this.gain(out);
          this.env(g, t, 0.003, 0.9 * v, 0.35);
          const o = this.osc("sine", 150, t, t + 0.45, g);
          o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
          break;
        }
        case "hat": {
          const g = this.gain(out);
          this.env(g, t, 0.002, 0.18 * v, a.open ? 0.18 : 0.05);
          this.noiseSrc(t, t + 0.25, this.filter("highpass", 8000, 0.7, g));
          break;
        }
        case "clap": {
          const g = this.gain(out);
          g.gain.setValueAtTime(0.0001, t);
          [0, 0.012, 0.024].forEach((d) => {
            g.gain.setValueAtTime(0.5, t + d);
            g.gain.exponentialRampToValueAtTime(0.05, t + d + 0.01);
          });
          g.gain.setValueAtTime(0.45, t + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
          this.noiseSrc(t, t + 0.25, this.filter("bandpass", 1500, 1.2, g));
          break;
        }
        case "bass": {
          const g = this.gain(out);
          this.env(g, t, 0.005, 0.32, 0.2 * k);
          const f = this.filter("lowpass", 900, 6, g);
          f.frequency.setValueAtTime(1400, t);
          f.frequency.exponentialRampToValueAtTime(220, t + 0.18);
          this.osc("sawtooth", NOTE(a.n), t, t + 0.3 * k, f);
          this.osc("square", NOTE(a.n) / 2, t, t + 0.3 * k, this.filter("lowpass", 200, 1, g));
          break;
        }
        case "pad": {
          const len = e.dur * k - skip;
          if (len <= 0.05) break;
          const g = this.gain(out);
          const peak = 0.05 * v;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(peak, t + Math.min(0.4, len / 3));
          g.gain.setValueAtTime(peak, t + len * 0.7);
          g.gain.exponentialRampToValueAtTime(0.0001, t + len);
          const f = this.filter("lowpass", a.long ? 2200 : 1300, 1, g);
          a.notes.forEach((n) => {
            [-7, 7].forEach((det) => {
              const o = this.osc("sawtooth", NOTE(n), t, t + len + 0.05, f);
              o.detune.value = det;
            });
          });
          break;
        }
        case "pluck": {
          const g = this.gain(out);
          this.env(g, t, 0.003, 0.09 * v, 0.16);
          const f = this.filter("lowpass", 3200, 4, g);
          f.frequency.exponentialRampToValueAtTime(600, t + 0.15);
          this.osc("square", NOTE(a.n), t, t + 0.2, f);
          break;
        }
        case "drone": {
          const len = e.dur * k - skip;
          if (len <= 0.05) break;
          const g = this.gain(out);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.22, t + len * 0.9);
          g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.05);
          const f = this.filter("lowpass", 260, 3, g);
          f.frequency.linearRampToValueAtTime(900, t + len);
          [55, 55.6, 82.4].forEach((hz) => this.osc("sawtooth", hz, t, t + len + 0.1, f));
          break;
        }
        case "tick": {
          const g = this.gain(out);
          this.env(g, t, 0.001, 0.15 * v, 0.03);
          this.osc("square", 2400, t, t + 0.05, this.filter("highpass", 1500, 1, g));
          break;
        }
        case "ping": {
          const g = this.gain(out);
          this.env(g, t, 0.004, 0.12, 0.18);
          this.osc("sine", NOTE(a.n), t, t + 0.08, g);
          this.osc("sine", NOTE(a.n - 5), t + 0.07, t + 0.25, g);
          break;
        }
        case "riser": {
          const len = a.len * k - skip;
          if (len <= 0.05) break;
          const g = this.gain(out);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.35, t + len);
          g.gain.setValueAtTime(0.0001, t + len + 0.01);
          const f = this.filter("bandpass", 400, 4, g);
          f.frequency.exponentialRampToValueAtTime(7000, t + len);
          this.noiseSrc(t, t + len + 0.02, f);
          const o = this.osc("sawtooth", 110, t, t + len + 0.02, this.filter("lowpass", 3000, 1, g));
          o.frequency.exponentialRampToValueAtTime(880, t + len);
          break;
        }
        case "impact": {
          const g = this.gain(out);
          this.env(g, t, 0.004, 1.0 * v, 1.6);
          const o = this.osc("sine", 110, t, t + 1.8, g);
          o.frequency.exponentialRampToValueAtTime(28, t + 1.4);
          const n = this.gain(out);
          this.env(n, t, 0.002, 0.7 * v, 0.9);
          const f = this.filter("lowpass", 6000, 0.7, n);
          f.frequency.exponentialRampToValueAtTime(300, t + 0.8);
          this.noiseSrc(t, t + 1.0, f);
          break;
        }
        case "thud": {
          const g = this.gain(out);
          this.env(g, t, 0.003, 0.6 * v, 0.25);
          const o = this.osc("sine", 90, t, t + 0.3, g);
          o.frequency.exponentialRampToValueAtTime(40, t + 0.2);
          break;
        }
        case "key":
        case "type": {
          const g = this.gain(out);
          this.env(g, t, 0.001, (e.type === "key" ? 0.5 : 0.3) * v, 0.05);
          this.noiseSrc(t, t + 0.08, this.filter("bandpass", e.type === "key" ? 2500 : 4000, 2, g));
          const o = this.osc("square", e.type === "key" ? 180 : 320, t, t + 0.04, this.filter("lowpass", 800, 1, g));
          o.frequency.exponentialRampToValueAtTime(80, t + 0.04);
          break;
        }
        case "whoosh": {
          const len = a.len * k - skip;
          if (len <= 0.05) break;
          const g = this.gain(out);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.32, t + len * 0.6);
          g.gain.exponentialRampToValueAtTime(0.0001, t + len);
          const f = this.filter("bandpass", a.hi ? 1200 : 500, 1.5, g);
          f.frequency.exponentialRampToValueAtTime(a.hi ? 6000 : 2500, t + len * 0.6);
          f.frequency.exponentialRampToValueAtTime(800, t + len);
          this.noiseSrc(t, t + len + 0.02, f);
          break;
        }
        case "blip": {
          const g = this.gain(out);
          this.env(g, t, 0.003, 0.16 * v, 0.12);
          this.osc("triangle", NOTE(a.n), t, t + 0.16, g);
          break;
        }
        case "send": {
          const g = this.gain(out);
          this.env(g, t, 0.004, 0.22 * v, 0.35);
          const o = this.osc("sine", NOTE(a.n ?? 84), t, t + 0.4, g);
          o.frequency.exponentialRampToValueAtTime(NOTE((a.n ?? 84) + 7), t + 0.06);
          this.osc("sine", NOTE((a.n ?? 84) + 12), t + 0.05, t + 0.4, g);
          break;
        }
        case "pop": {
          const g = this.gain(out);
          this.env(g, t, 0.002, 0.3, 0.1);
          const o = this.osc("sine", NOTE(a.n ?? 79), t, t + 0.12, g);
          o.frequency.exponentialRampToValueAtTime(NOTE((a.n ?? 79) + 12), t + 0.05);
          break;
        }
        case "snap": {
          const g = this.gain(out);
          this.env(g, t, 0.001, 0.5, 0.12);
          this.osc("square", 1800, t, t + 0.03, this.filter("highpass", 1000, 1, g));
          const o = this.osc("sine", 140, t, t + 0.15, g);
          o.frequency.exponentialRampToValueAtTime(60, t + 0.12);
          break;
        }
        case "zip": {
          const len = (a.up ? 0.4 : 0.5) * k - skip;
          if (len <= 0.05) break;
          const g = this.gain(out);
          this.env(g, t, 0.01, 0.14, len);
          const o = this.osc("sawtooth", a.up ? 300 : 1600, t, t + len + 0.02, this.filter("lowpass", 3000, 2, g));
          o.frequency.exponentialRampToValueAtTime(a.up ? 1600 : 400, t + len);
          break;
        }
        case "chime": {
          const g = this.gain(out);
          this.env(g, t, 0.003, 0.2 * v, 1.2);
          [1, 2.01, 3.03].forEach((m, i) => {
            const gi = this.gain(g);
            gi.gain.value = [1, 0.4, 0.2][i];
            this.osc("sine", NOTE(a.n) * m, t, t + 1.3, gi);
          });
          break;
        }
        case "shimmer": {
          const g = this.gain(out);
          this.env(g, t, 0.2, 0.08, 0.8);
          this.noiseSrc(t, t + 1.1, this.filter("highpass", 9000, 1, g));
          break;
        }
        default:
          break;
      }
    }
  }

  // ---------- 无框舞台（issue #28 / #29）：why.html 上没有播放器外框、没有声音，画面直接长在页面背景上 ----------
  // 两种版式（按视口宽度挑）：
  //   portrait 手机（视口 < 768px）：整片 9:16 照画，字幕在画面上方，字幕后面的画面擦淡
  //   wide     桌面（视口 ≥ 768px，issue #29）：原生 16:9（1600×900）另编排的一版。同一个故事、同一套文案与配色、
  //            同样的平台工作台（platform-chat.js）和话术精灵主界面，但每一幕都按宽屏重新构图——
  //            ① 20 家店 5 列 × 4 行铺满整幅（一行一个平台），推近一家看 48 → 24，再拉远看后面的店一家家亮起来、又一家家改；
  //            ② 话术精灵主界面站在左边，20 家店排在它右边，48 → 24 只改这一次；
  //            ③ 橙色的连线从那一行出发，一家家连到 20 家店，每家聊天栏里发出的都是同一句「24 小时」；
  //            ④ 左右对比「以前 / 现在」→ 口号 → 片尾账号。字幕是画面底部一条通栏，不再是「左栏字幕 + 右边一块竖屏」。
  // 画面先画到一张离屏图层上、四边羽化（镜头推近时窗口被裁的地方也是软边），再贴到舞台上，页面上看不到任何矩形边。
  const WIDE_MQ = "(min-width: 768px)";
  const WD = { w: 1600, h: 900 };
  const FEATHER = 56; // 竖版羽化宽度（片子坐标）
  const FEATHER_W = 40; // 宽屏羽化宽度
  const EYE = { x: WD.w / 2, y: 380 }; // 宽屏镜头对准的点落在屏幕哪儿（底下留给字幕）
  // 宽屏自己的口号 / 片尾时刻：舞台没有声音，对比多留 0.8 秒看清「现在」那一半，片尾照样在 40 秒前收住
  const WT = { value: 33.6, end: 35.2 };

  // 店铺小窗：一家店一个工作台窗口（原生像素画好再缩放），顶上 5 个店铺页签亮着这一家，右边是平台自带的快捷短语
  const CN = { w: 420, h: 228 };
  const cardOpts = { list: false, side: "quick", compact: true, sideW: 176, headH: 28, inputH: 42, notice: false, agent: false, pddAlert: false, tabW: 62 };
  function cardChat(p) {
    const d = PCX().dims(PLATS[p], cardOpts);
    return { x: d.left, y: d.top, w: CN.w - d.left - cardOpts.sideW, h: CN.h - d.top };
  }
  let cardGeoCache = null;
  const cardGeo = (p) => {
    if (!cardGeoCache) {
      const ctx = document.createElement("canvas").getContext("2d");
      const shops = Array.from({ length: ROWS }, () => ({}));
      cardGeoCache = PLATS.map((plat, i) => PCX().draw(ctx, plat, cardChat(i), { ...cardOpts, shops }));
    }
    return cardGeoCache[p];
  };
  // 第 i 家店：一行一个平台（platOf），一列一家店（tabOf）。A＝第一幕铺满整幅；B＝第二、三幕排在话术精灵右边
  const GRID_A = { x: 56, y: 44, k: 280 / CN.w, gx: 22, gy: 20 };
  const GRID_B = { x: 484, y: 165, k: 196 / CN.w, gx: 14, gy: 14 };
  const cardAt = (g, i) => {
    const w = CN.w * g.k;
    const h = CN.h * g.k;
    return { x: g.x + tabOf(i) * (w + g.gx), y: g.y + platOf(i) * (h + g.gy), w, h, k: g.k };
  };

  // 我们发出去的那句（聊天栏右边，平台自己的「己方」气泡色，24 用品牌橙压深）
  function ownBubble(ctx, plat, r, pop) {
    if (pop <= 0) return;
    const sk = PCX().SKINS[plat];
    ctx.font = `400 10px ${SANS}`;
    const w = ctx.measureText(PRE + NEW + POST).width + 14;
    const x = r.x + r.w - 30 - w;
    const y = r.y + 40;
    ctx.save();
    ctx.translate(x + w, y + 11);
    ctx.scale(pop, pop);
    ctx.translate(-(x + w), -(y + 11));
    PCX().face(ctx, r.x + r.w - 26, y, 18, { shape: sk.avatar, bg: sk.accent });
    rr(ctx, x, y, w, 22, 4);
    ctx.fillStyle = sk.own;
    ctx.fill();
    segs(ctx, [{ t: PRE, color: "#1f2329" }, { t: NEW, color: "#c2410c" }, { t: POST, color: "#1f2329" }], x + 7, y + 11.5, { size: 10, weight: 400 });
    ctx.restore();
  }

  // 一家店的小窗。mode = "edit"：第一幕，在右边平台自带的快捷短语里改那一句；mode = "use"：第三幕，聊天栏里发出话术精灵那一句
  function shopCard(ctx, i, u, c, mode) {
    const p = platOf(i);
    const plat = PLATS[p];
    const done = (j) => (mode === "edit" ? shopState(j, u).phase === "saved" : u >= arriveAt(j));
    const shops = Array.from({ length: ROWS }, (_, t) => ({ done: done(t * COLS + p) }));
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.k, c.k);
    const g = PCX().draw(ctx, plat, cardChat(p), { ...cardOpts, shops, active: tabOf(i), customer: "小陈", frame: FRAME });
    ctx.save();
    rr(ctx, g.msgs.x, g.msgs.y, g.msgs.w, g.msgs.h, 0);
    ctx.clip();
    askBubble(ctx, plat, g.msgs);
    if (mode === "use") ownBubble(ctx, plat, g.msgs, easeBack(clamp((u - arriveAt(i)) / 0.25, 0, 1)));
    ctx.restore();
    if (mode === "edit") quickRows(ctx, g.side, i, u);
    ctx.restore();
  }

  // 卡片角上的完成章 + 刚完成那一下的光
  function cardDone(ctx, c, at, u, lw) {
    if (u < at) return;
    const pop = easeBack(clamp((u - at) / 0.25, 0, 1));
    const flash = 1 - sm(0, 0.5, u - at);
    if (flash > 0) glow(ctx, c.x + c.w / 2, c.y + c.h / 2, c.w * 0.7, "rgba(255,107,44,0.9)", flash * 0.45);
    rr(ctx, c.x, c.y, c.w, c.h, 4);
    ctx.lineWidth = lw;
    ctx.strokeStyle = `rgba(255,107,44,${0.35 + 0.55 * flash})`;
    ctx.stroke();
    ctx.save();
    ctx.translate(c.x + c.w - 4, c.y + 4);
    ctx.scale(pop, pop);
    check(ctx, 0, 0, c.w * 0.05);
    ctx.restore();
  }

  // 镜头：对准点落在 EYE；z = 1 时就是原样
  function applyCamW(ctx, cam) {
    ctx.translate(EYE.x, EYE.y);
    ctx.scale(cam.z, cam.z);
    ctx.translate(-cam.x, -cam.y);
  }
  const WV = (u, z = 1) => ({ u, x: EYE.x, y: EYE.y, z });
  // 推近某一家：对准它快捷短语里「发货时间」那一行，左边带一点聊天栏
  const W_FOCUS = 3.4;
  function focusW(i, u, z = W_FOCUS) {
    const c = cardAt(GRID_A, i);
    const s = cardGeo(platOf(i)).side;
    return { u, x: c.x + (s.x + s.w / 2 - 34) * c.k, y: c.y + (s.y + 4 + editSlot(s.h) * QROW + 16) * c.k, z };
  }
  let camShopsW = null;
  const CAM_SHOPS_W = () =>
    (camShopsW ||= [
      WV(START),
      WV(START + 0.15),
      focusW(0, 8.75),
      focusW(0, T.grind),
      { ...focusW(1, 10.8), dip: 0.35 },
      focusW(1, 11.4),
      { ...focusW(2, 11.8), dip: 0.3 },
      focusW(2, 12.85),
      { ...focusW(3, 13.1), dip: 0.25 },
      focusW(3, 13.45),
      WV(14.2),
      WV(T.stamp),
      WV(T.stamp + 0.12, 1.04),
      WV(T.turn),
      WV(T.turn + 0.6, 0.85),
    ]);

  // ① 20 家店铺满整幅：推近第一家改 48 → 24，镜头一家家跟，拉远后剩下的店一家家亮起来；改完又全部打回原形、盖章「没必要」
  function wideShops(ctx, u) {
    if (u > T.turn + CUT) return;
    const out = 1 - sm(T.turn, T.turn + CUT, u);
    const cam = camAt(CAM_SHOPS_W(), u);
    const shake = (1 - sm(T.stamp, T.stamp + 0.35, u)) * (u >= T.stamp ? 18 : 0);
    const lw = 3 / cam.z;
    const reset = u >= T.reset ? win(u, T.reset, T.reset + 0.9, 0.15) : 0;
    ctx.save();
    ctx.globalAlpha = out;
    ctx.translate(Math.sin(u * 83) * shake, Math.cos(u * 61) * shake);
    applyCamW(ctx, cam);
    for (let i = 0; i < SHOPS; i++) {
      const c = cardAt(GRID_A, i);
      const k = 1 + pulse(u) * 0.006;
      ctx.save();
      ctx.translate(c.x + c.w / 2, c.y + c.h / 2);
      ctx.scale(k, k);
      ctx.translate(-(c.x + c.w / 2), -(c.y + c.h / 2));
      shopCard(ctx, i, u, c, "edit");
      const st = shopState(i, u);
      if (st.phase === "sel" || st.phase === "type") {
        rr(ctx, c.x, c.y, c.w, c.h, 4);
        ctx.lineWidth = lw * 1.4;
        ctx.strokeStyle = ACCENT;
        ctx.stroke();
      }
      if (u < T.reset) cardDone(ctx, c, savedAt(i), u, lw);
      if (reset > 0) {
        rr(ctx, c.x, c.y, c.w, c.h, 4);
        ctx.lineWidth = lw * 1.2;
        ctx.strokeStyle = `rgba(255,59,48,${reset})`;
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
    // 「没必要」章：斜盖在整面店铺墙正中
    const st = sm(T.stamp, T.stamp + 0.18, u, easeOut);
    if (st > 0 && out > 0) {
      ctx.save();
      ctx.globalAlpha = out * (1 - sm(T.turn - 0.2, T.turn + 0.2, u));
      ctx.translate(EYE.x, EYE.y);
      ctx.rotate(-0.12);
      const s = lerp(2.4, 1, st);
      ctx.scale(s, s);
      rr(ctx, -330, -110, 660, 220, 26);
      ctx.fillStyle = STAMP;
      ctx.fill();
      ctx.lineWidth = 14;
      ctx.strokeStyle = RED;
      ctx.stroke();
      text(ctx, "没必要", 0, 8, { size: 150, weight: 900, color: RED });
      ctx.restore();
    }
  }

  // ②③ 话术精灵主界面站在左边（按竖版 DOCK 的坐标画好再缩放），20 家店排在右边
  const DOCK_W = { x: 96, y: 60, k: 0.64 };
  const dockPt = (x, y) => ({ x: DOCK_W.x + x * DOCK_W.k, y: DOCK_W.y + (y - DOCK.y) * DOCK_W.k });
  const ROW_W = dockPt(DOCK.w / 2, ROW1_Y + ROW1_H / 2); // 要改的那一行（宽屏坐标）
  const SRC_W = dockPt(DOCK.w - 10, ROW1_Y + ROW1_H / 2); // 连线从这一行的右端出发
  // 话术改好以后，一家家连过去：第 i 家（从左到右一列列、每列从上到下）收到的时刻
  const SYNC = { s: 24.35, gap: 0.1, fly: 0.55 };
  const arriveAt = (i) => SYNC.s + SYNC.fly + i * SYNC.gap;
  let camSolveW = null;
  const CAM_SOLVE_W = () =>
    (camSolveW ||= [
      WV(T.solve, 0.96),
      WV(22.2),
      { u: 22.5, x: ROW_W.x + 70, y: ROW_W.y, z: 1.9 },
      { u: 23.75, x: ROW_W.x + 70, y: ROW_W.y, z: 1.9 },
      WV(24.15),
      WV(27.5),
      WV(T.compare, 1.02),
    ]);

  // 连线：二次贝塞尔，从那一行右端拱到店铺聊天栏
  function syncPath(i) {
    const c = cardAt(GRID_B, i);
    const m = cardGeo(platOf(i)).msgs;
    const to = { x: c.x + (m.x + m.w * 0.55) * c.k, y: c.y + (m.y + m.h * 0.45) * c.k };
    const mid = { x: (SRC_W.x + to.x) / 2, y: (SRC_W.y + to.y) / 2 - 0.22 * Math.abs(to.x - SRC_W.x) };
    return (t) => ({ x: (1 - t) * (1 - t) * SRC_W.x + 2 * (1 - t) * t * mid.x + t * t * to.x, y: (1 - t) * (1 - t) * SRC_W.y + 2 * (1 - t) * t * mid.y + t * t * to.y });
  }
  function strokePath(ctx, f, a, b) {
    ctx.beginPath();
    for (let n = 0; n <= 28; n++) {
      const p = f(lerp(a, b, n / 28));
      if (n) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
    }
    ctx.stroke();
  }

  function wideSolve(ctx, u, opts) {
    const a = win(u, T.solve, T.compare + CUT, CUT);
    if (a <= 0) return;
    const cam = camAt(CAM_SOLVE_W(), u);
    ctx.save();
    ctx.globalAlpha = a;
    applyCamW(ctx, cam);
    // 20 家店从右边一列列弹上来
    for (let i = 0; i < SHOPS; i++) {
      const pop = easeBack(clamp((u - T.solve - 0.2 - i * 0.03) / 0.4, 0, 1));
      if (pop <= 0) continue;
      const c = cardAt(GRID_B, i);
      ctx.save();
      ctx.globalAlpha = a * clamp(pop, 0, 1);
      ctx.translate(c.x + c.w / 2, c.y + c.h / 2);
      const k = lerp(0.6, 1, pop) * (1 + pulse(u) * 0.006);
      ctx.scale(k, k);
      ctx.translate(-(c.x + c.w / 2), -(c.y + c.h / 2));
      shopCard(ctx, i, u, c, "use");
      cardDone(ctx, c, arriveAt(i), u, 2.5);
      ctx.restore();
    }
    // 连线：改好以后一家家拱过去，到了留一道淡线；之后每隔一会儿有一粒光顺着全部连线再走一遍
    if (u >= SYNC.s) {
      const ring = u - SYNC.s;
      for (let r = 0; r < 3; r++) {
        const kk = ring - r * 0.12;
        if (kk <= 0 || kk > 0.9) continue;
        ctx.beginPath();
        ctx.arc(SRC_W.x, SRC_W.y, 16 + easeOut(kk / 0.9) * 220, 0, Math.PI * 2);
        ctx.lineWidth = 6 * (1 - kk / 0.9);
        ctx.strokeStyle = `rgba(255,107,44,${0.8 * (1 - kk / 0.9)})`;
        ctx.stroke();
      }
      ctx.lineCap = "round";
      for (let i = 0; i < SHOPS; i++) {
        const f = syncPath(i);
        const t = clamp((u - (arriveAt(i) - SYNC.fly)) / SYNC.fly, 0, 1);
        if (t <= 0) continue;
        const e = easeIO(t);
        const settle = sm(arriveAt(i), arriveAt(i) + 0.6, u);
        ctx.lineWidth = lerp(3, 1.6, settle);
        ctx.strokeStyle = `rgba(255,107,44,${lerp(0.9, 0.28, settle)})`;
        strokePath(ctx, f, 0, e);
        if (t < 1) {
          const h = f(e);
          glow(ctx, h.x, h.y, 36, "rgba(255,150,90,1)", 0.9);
          ctx.beginPath();
          ctx.arc(h.x, h.y, 5, 0, Math.PI * 2);
          ctx.fillStyle = ACCENT;
          ctx.fill();
        }
        // 第二遍：一粒光顺着连线走（每 1.4 秒一轮），说明这一句一直在给每家店用
        const loop = u - (arriveAt(SHOPS - 1) + 0.6);
        if (loop > 0) {
          const q = ((loop - i * 0.03) % 1.4) / 0.8;
          if (q > 0 && q < 1) {
            const h = f(easeIO(q));
            ctx.beginPath();
            ctx.arc(h.x, h.y, 3.5, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255,107,44,${0.85 * Math.sin(Math.PI * q)})`;
            ctx.fill();
          }
        }
      }
    }
    // 话术精灵主界面从左边滑进来
    const dx = -(1 - sm(T.solve + 0.15, T.dock, u, easeOut)) * 300;
    const snap = u >= T.dock ? 1 - sm(0, 0.5, u - T.dock) : 0;
    ctx.save();
    ctx.globalAlpha = a * sm(T.solve + 0.15, T.solve + 0.35, u);
    ctx.translate(DOCK_W.x + dx, DOCK_W.y);
    ctx.scale(DOCK_W.k, DOCK_W.k);
    ctx.translate(0, -DOCK.y);
    dockPanel(ctx, u, 0, snap);
    sprite(ctx, u, opts, 0);
    ctx.restore();
    ctx.restore();
  }

  // ④ 左右对比：以前改 20 次 ｜ 现在只改 1 次，全店都能用
  function wideCompare(ctx, u) {
    const a = win(u, T.compare, WT.value + 0.3, CUT);
    if (a <= 0) return;
    const L = WD.w / 4;
    const R = (WD.w * 3) / 4;
    ctx.save();
    ctx.globalAlpha = a;
    // 中缝
    const seam = sm(T.compare, T.compare + 0.5, u, easeOut);
    ctx.fillStyle = LINE;
    ctx.fillRect(WD.w / 2 - 1, EYE.y - 300 * seam, 2, 600 * seam);
    const before = sm(T.compare + 0.1, T.compare + 0.4, u, easeOut);
    text(ctx, "以前", L, 120, { size: 52, weight: 700, color: MUTED, alpha: before });
    for (let i = 0; i < SHOPS; i++) {
      const p = easeBack(clamp((u - T.compare - 0.2 - i * 0.04) / 0.2, 0, 1));
      if (p <= 0) continue;
      ctx.save();
      ctx.translate(L - 2 * 84 + (i % 5) * 84, 230 + Math.floor(i / 5) * 84);
      ctx.scale(p, p);
      rr(ctx, -32, -32, 64, 64, 10);
      ctx.fillStyle = "rgba(255,59,48,0.2)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = RED;
      ctx.stroke();
      text(ctx, "改", 0, 2, { size: 30, weight: 800, color: RED });
      ctx.restore();
    }
    ctx.globalAlpha = a * sm(T.compare + 0.7, T.compare + 1.0, u, easeOut);
    segs(ctx, [{ t: "改 1 句，改 ", color: FG }, { t: "20", color: RED }, { t: " 次", color: FG }], L, 640, { size: 64, weight: 900, align: "center" });
    const now = sm(T.compare + 1.2, T.compare + 1.5, u, easeOut);
    if (now > 0) {
      ctx.globalAlpha = a * now;
      text(ctx, "现在", R, 120, { size: 52, weight: 700, color: MUTED });
      // 正中一格「改」，20 家店围成一圈，一家家连上
      const cy = 356;
      for (let i = 0; i < SHOPS; i++) {
        const t = sm(T.compare + 1.5 + i * 0.025, T.compare + 1.8 + i * 0.025, u, easeOut);
        if (t <= 0) continue;
        const ang = -Math.PI / 2 + (i / SHOPS) * Math.PI * 2;
        const px = R + Math.cos(ang) * 190;
        const py = cy + Math.sin(ang) * 190;
        ctx.lineWidth = 2;
        ctx.strokeStyle = `rgba(255,107,44,${0.45 * t})`;
        ctx.beginPath();
        ctx.moveTo(R + Math.cos(ang) * 70, cy + Math.sin(ang) * 70);
        ctx.lineTo(lerp(R + Math.cos(ang) * 70, px, t), lerp(cy + Math.sin(ang) * 70, py, t));
        ctx.stroke();
        check(ctx, px, py, 15 * t);
      }
      const p = easeBack(clamp((u - T.compare - 1.3) / 0.3, 0, 1));
      ctx.save();
      ctx.translate(R, cy);
      ctx.scale(p, p);
      rr(ctx, -56, -56, 112, 112, 16);
      ctx.fillStyle = ACCENT;
      ctx.fill();
      text(ctx, "改", 0, 3, { size: 54, weight: 800, color: "#fff" });
      ctx.restore();
      segs(ctx, [{ t: "只改 ", color: FG }, { t: "1", color: HOT }, { t: " 次，全店都能用", color: FG }], R, 640, { size: 64, weight: 900, align: "center" });
    }
    ctx.restore();
  }

  // 「节约时间，快速高效率」：一整行砸在正中，片尾缩到「话术精灵」下面
  function wideSlogan(ctx, u) {
    if (u < WT.value) return;
    const land = sm(WT.value, WT.value + 0.22, u, easeOut);
    const settle = sm(WT.end, WT.end + 0.8, u);
    const s = lerp(lerp(1.6, 1, land), 0.5, settle);
    ctx.save();
    ctx.globalAlpha = land;
    ctx.translate(WD.w / 2, lerp(EYE.y, 500, settle));
    ctx.scale(s, s);
    segs(ctx, [{ t: "节约时间，", color: HOT }, { t: "快速高效率", color: FG }], 0, 0, { size: 128, weight: 900, align: "center" });
    ctx.restore();
    if (u < WT.end + 0.4) glow(ctx, WD.w / 2, EYE.y, 640, "rgba(255,107,44,0.8)", 0.35 * land * (1 - settle));
  }

  function wideEnd(ctx, u, opts) {
    const a = sm(WT.end, WT.end + 0.6, u);
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    drawLogo(ctx, opts, WD.w / 2, 170 + Math.sin(u * 2.2) * 5, 150);
    text(ctx, "话术精灵", WD.w / 2, 336, { size: 96, weight: 900 });
    text(ctx, "SoftTalk", WD.w / 2, 418, { size: 38, weight: 600, color: MUTED, font: MONO });
    ctx.restore();
    const w2 = sm(WT.end + 0.8, WT.end + 1.3, u, easeOut);
    if (w2 > 0) {
      ctx.save();
      ctx.globalAlpha = w2;
      const p = easeBack(clamp((u - WT.end - 1.0) / 0.4, 0, 1));
      ctx.translate(WD.w / 2, 680);
      ctx.scale(p, p);
      rr(ctx, -300, -72, 600, 144, 72);
      ctx.fillStyle = ACCENT;
      ctx.fill();
      const n = clamp(Math.floor((u - WT.end - 1.3) / 0.08), 0, WECHAT.length);
      segs(ctx, [{ t: WECHAT.slice(0, n), color: ON_ACCENT }, { t: WECHAT.slice(n), color: "rgba(0,0,0,0)" }], 0, 4, { size: 72, weight: 800, align: "center" });
      ctx.restore();
      glow(ctx, WD.w / 2, 680, 460, "rgba(255,107,44,0.7)", 0.2 * w2);
    }
  }

  function renderWide(ctx, u, opts) {
    wideShops(ctx, u);
    // 「所以，我做了一个软件」→ 话术精灵：竖版那一幕本来就是居中的一块，挪到宽屏正中
    ctx.save();
    ctx.translate((WD.w - W) / 2, -356);
    sceneTurn(ctx, u, opts);
    ctx.restore();
    wideSolve(ctx, u, opts);
    wideCompare(ctx, u);
    wideSlogan(ctx, u);
    wideEnd(ctx, u, opts);
    impact(ctx, u, T.stamp, { color: "255,59,48", strength: 0.8, x: EYE.x, y: EYE.y });
    impact(ctx, u, T.brand, { strength: 0.7, x: WD.w / 2, y: 544 });
    impact(ctx, u, WT.value, { strength: 1, x: WD.w / 2, y: EYE.y });
  }

  // 宽屏字幕：画面底部一条通栏，左边一道竖的品牌橙；右边留给计数
  const WIDE_CAPTIONS = [
    { from: START - 1, to: 8.8, l1: "开了[好几个平台]，每个平台好几家店", l2: "每家店都有[平台自带的快捷短语]" },
    { from: 8.9, to: T.grind, l1: "可话术要[经常优化]", l2: "比如发货时间改了" },
    { from: T.grind + 0.1, to: T.done - 0.05, l1: "改一句话术", l2: "[每家店]都得重新编辑一遍" },
    { from: T.done, to: T.reset - 0.05, l1: "20 家店，终于改完了……", l2: "" },
    { from: T.reset, to: T.stamp - 0.05, l1: "下次再优化？", l2: "[再来 20 遍]", red: true },
    { from: T.stamp, to: T.turn - 0.05, l1: "工作量太大", l2: "而且[完全没必要]", red: true },
    { from: T.solve + 0.1, to: SYNC.s - 0.1, l1: "用话术精灵", l2: "话术[只改一次]" },
    { from: SYNC.s, to: 27.4, l1: "改好的这一句，[每家店]都能用", l2: "双击贴进输入框，回车发出" },
    { from: 27.5, to: T.compare - 0.05, l1: "[20 家店]，用的是同一句", l2: "不用再一家家去改" },
  ];
  const wideBand = (u) => win(u, START - 1, T.turn, 0.3) + win(u, T.solve, T.compare, 0.3);
  const CAP = { x: 104, bar: 76, l1: 792, l2: 850, maxW: 1000 };
  function wideCaptions(ctx, u) {
    WIDE_CAPTIONS.forEach((c) => {
      const a = win(u, c.from, c.to, 0.18);
      if (a <= 0) return;
      const hot = c.red ? RED : HOT;
      const rise = easeOut(clamp((u - c.from) / 0.3, 0, 1));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(0, (1 - rise) * 14);
      rr(ctx, CAP.bar, c.l2 ? CAP.l1 - 30 : CAP.l1 - 28, 8, c.l2 ? CAP.l2 - CAP.l1 + 50 : 56, 4);
      ctx.fillStyle = c.red ? RED : ACCENT;
      ctx.fill();
      const line = (str, base, y, size, weight) => {
        ctx.font = `${weight} ${size}px ${SANS}`;
        const w = ctx.measureText(str.replace(/[[\]]/g, "")).width;
        segs(ctx, marked(str, base, hot), CAP.x, y, { size: w > CAP.maxW ? (size * CAP.maxW) / w : size, weight, align: "left" });
      };
      line(c.l1, FG, c.l2 ? CAP.l1 : CAP.l1 + 4, 54, 800);
      if (c.l2) line(c.l2, MUTED, CAP.l2, 36, 700);
      ctx.restore();
    });
  }
  // 字幕后面的画面擦淡（镜头推近时窗口会伸到字幕底下）；在离屏图层里做，字幕本身画在上面
  function eraseStrip(g, u) {
    const band = clamp(wideBand(u), 0, 1);
    if (band <= 0) return;
    const grad = g.createLinearGradient(0, 720, 0, 790);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, `rgba(0,0,0,${0.94 * band})`);
    g.save();
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = grad;
    g.fillRect(0, 720, WD.w, WD.h - 720);
    g.restore();
  }
  // 右下角的计数：第一幕「已改 N / 20 家」，第三幕「已用上 N / 20 家」
  function wideCounter(ctx, u) {
    const edit = win(u, savedAt(0) - 0.1, T.turn, 0.25);
    const use = win(u, SYNC.s + 0.2, T.compare, 0.25);
    const a = Math.max(edit, use);
    if (a <= 0) return;
    let parts;
    let bump = 0;
    let line = LINE;
    if (edit > 0) {
      const n = savedCount(u);
      const reset = u >= T.reset;
      bump = n > 0 && !reset ? Math.exp(-(u - savedAt(n - 1)) * 10) : 0;
      if (reset) line = RED;
      parts = [{ t: reset ? "又从 " : "已改 ", color: MUTED }, { t: String(n), color: reset ? RED : HOT }, { t: " / 20 家", color: MUTED }];
    } else {
      const n = EDITS.filter((_, i) => u >= arriveAt(i)).length;
      bump = n > 0 ? Math.exp(-(u - arriveAt(n - 1)) * 10) : 0;
      parts = [{ t: "已用上 ", color: MUTED }, { t: String(n), color: HOT }, { t: " / 20 家", color: MUTED }];
    }
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `800 44px ${SANS}`;
    const w = ctx.measureText(parts.map((p) => p.t).join("")).width + 72;
    const cx = WD.w - 132 - w / 2; // 右下角留给舞台的暂停 / 从头播放两颗小按钮
    const cy = 808;
    rr(ctx, cx - w / 2, cy - 44, w, 88, 44);
    ctx.fillStyle = PLATE;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = line;
    ctx.stroke();
    ctx.translate(cx, cy);
    ctx.scale(1 + bump * 0.08, 1 + bump * 0.08);
    segs(ctx, parts, 0, 3, { size: 44, weight: 800, align: "center" });
    ctx.restore();
  }

  const themeNow = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

  let layer = null;
  function feathered(pw, ph, edge, paint) {
    layer ||= document.createElement("canvas");
    if (layer.width !== pw || layer.height !== ph) {
      layer.width = pw;
      layer.height = ph;
    }
    const g = layer.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, pw, ph);
    g.save();
    paint(g);
    g.restore();
    // 四边羽化：横竖各乘一道渐变
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "destination-in";
    [
      [pw, g.createLinearGradient(0, 0, pw, 0)],
      [ph, g.createLinearGradient(0, 0, 0, ph)],
    ].forEach(([len, grad]) => {
      const e = clamp(edge / len, 0, 0.45);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(e, "#000");
      grad.addColorStop(1 - e, "#000");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, pw, ph);
    });
    g.globalCompositeOperation = "source-over";
    return layer;
  }

  // 版式按视口宽度挑（同 CSS 的 768px 断点）；没有 matchMedia 时退回看那一栏的宽度
  const wideQuery = window.matchMedia ? window.matchMedia(WIDE_MQ) : null;
  function stageFrame(width) {
    const wide = wideQuery ? wideQuery.matches : width >= 768;
    return wide ? { key: "wide", ...WD } : { key: "portrait", w: W, h: H };
  }

  // u 是片子时间（0–BASE）；ctx 已经按设计坐标缩放好
  function drawStage(ctx, u, key, opts) {
    const su = u + START;
    const k = ctx.getTransform().a; // 设计坐标 → 画布像素
    if (key === "portrait") {
      use(themeNow(), true, true);
      const img = feathered(Math.round(W * k), Math.round(H * k), FEATHER * k, (g) => {
        g.setTransform(k, 0, 0, k, 0, 0);
        render(g, su, opts);
      });
      ctx.drawImage(img, 0, 0, W, H);
      return;
    }
    use(themeNow(), true, false);
    const img = feathered(Math.round(WD.w * k), Math.round(WD.h * k), FEATHER_W * k, (g) => {
      g.setTransform(k, 0, 0, k, 0, 0);
      renderWide(g, su, opts);
      g.setTransform(k, 0, 0, k, 0, 0);
      eraseStrip(g, su);
    });
    ctx.drawImage(img, 0, 0, WD.w, WD.h);
    wideCaptions(ctx, su);
    wideCounter(ctx, su);
  }

  // ---------- 挂载：why.html 走无框舞台（assets/js/film-stage.js）；出片工具从同一次 mountFilm 调用里截 9:16 选项 ----------
  function mount(root) {
    const opts = { logo: new Image() };
    opts.logo.src = root.dataset.logo || "assets/logo.png";
    const video = globalThis.FilmPageTurn.compose({ width: W, height: H, render: (ctx, u) => render(ctx, u + START, opts), turns: TURNS }).render;
    const summary = `开了很多家店的客服，京东、天猫、拼多多、抖音每个平台都有好几家店，每家店都有平台自带的快捷短语；话术要经常优化，改一句就得每家店都重新编辑一遍，20 家店改 20 次，下次再优化又是 20 遍，工作量太大，而且完全没必要。所以我做了一个专门管理话术的软件——话术精灵：话术只改一次，所有店铺都能用，一屏一家店：话术精灵磁吸在聊天窗口右边，双击话术贴进输入框、回车发出，按 Alt+Tab 换到下一家店，同一句接着用。以前改 20 次，现在改 1 次。节约时间，快速高效率。作者账号 ${WECHAT}。`;
    const film = window.mountFilm(root, {
      clock: "stage",
      stage: {
        frame: stageFrame,
        draw: (ctx, u, key) => drawStage(ctx, u, key, opts),
        fade: { in: 0.45, out: 0.7 },
        label: `循环动画「改一句话术，要改 20 次？」（无声）：${summary}`,
        classes: { canvas: "why-stage-canvas", controls: "why-stage-controls", button: "why-stage-btn" },
      },
      // 下面是 9:16 竖屏出片（tools/export-films.mjs）用的：黑底片子配色、翻页、声音。舞台不用它们，也不建任何音频节点。
      base: BASE,
      duration: BASE,
      width: W,
      height: H,
      still: 0,
      label: `短片「改一句话术，要改 20 次？」（${BASE} 秒，有声）：${summary}`,
      render: (ctx, u) => {
        use("dark", false, true);
        video(ctx, u);
      },
      score: buildScore(),
      createSynth: () => new Synth(),
    });
    // 小精灵图加载好了再画一次
    opts.logo.addEventListener("load", () => film.refresh());
    root.whyFilm = film;
  }

  document.querySelectorAll("[data-why-film]").forEach(mount);
})();
