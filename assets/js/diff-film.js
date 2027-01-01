// diff.html 的动画「话术软件，有什么不同？」（GitHub issue #7；issue #33 起和 why.html 一样是无框舞台）：整片用 Canvas 2D 现画，没有视频文件、没有声音。
// 讲两点不同：
//   ① 普通话术软件所有话术挤在一套里，话术上千条以后一级分类翻不完；话术精灵是团队 / 个人 / 离线三类 × 0–9 十套 = 默认 30 套（还能再加），
//      分开存、各有各的分类，按数字切套，一下就找到。
//   ② 普通话术软件只能人用；话术精灵能连本机 AI 助手（客户端设置里的「连接 AI」，AI 通过本机的 softtalk-cli 读写话术）：
//      AI 能优化、新增、整理话术，还能从话术精灵里调话术来回答；删除和导入仍须人在客户端批准。人和 AI 共用一套话术。
// 画面里只数「点了几下」（动画里真的点了 15 下、按了 1 下），不写没量过的秒数和倍数。
// 播放走 assets/js/film-stage.js（clock: "stage"）：自动循环、跟网站主题换色、减少动效时停在讲完的那一帧。
// 桌面是原生 16:9（1600×900），手机是 9:16（1080×1920）：同一批场景，位置和镜头由 useLayout() 按版式换。
// 剧本仍按剧本秒 u 写（T / 镜头），PACE 把它换成舞台秒 s；画面都是 u 的函数，拖到哪一秒都能还原同一帧。
// 画笔、镜头、节奏换算与 why-film.js 同一套（每部片子自带一份，互不牵连）。
//
// 挂载：<div class="why-stage" data-diff-film></div>，引 assets/css/why-stage.css 与 film-engine.js、film-stage.js、platform-chat.js、diff-film.js（都 defer）。
(() => {
  const SCRIPT = 34.2; // 剧本从第 0 秒放到这里
  const START = 0;
  const W = 1080;
  const H = 1920;
  const SANS = '"MiSans", "HarmonyOS Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif';
  const MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace';
  // 两套配色（同 why-film.js）：白纸与台灯夜读，没有纯黑。hot 是橙色的「字」；card / field 是 AI 聊天卡里的气泡和输入框
  const PALETTES = {
    dark: { fg: "#f1e3cb", muted: "#d0bda1", dim: "#a8937a", accent: "#ff6b2c", hot: "#ff8a4e", red: "#ff6a5c", surface: "#30241a", line: "#7d654d", plate: "rgba(48,36,26,0.96)", frame: "#7d654d", onAccent: "#241a13", glow: 0.8, card: "#3f3022", field: "#241a13" },
    light: { fg: "#2a1a12", muted: "#5c483b", dim: "#7a685b", accent: "#ff6b2c", hot: "#e2511a", red: "#d93829", surface: "#fffdf8", line: "rgba(42,26,18,0.3)", plate: "rgba(255,253,248,0.96)", frame: "rgba(42,26,18,0.55)", onAccent: "#2a1a12", glow: 0.55, card: "#f4ebde", field: "#ffffff" },
  };
  let ACCENT, HOT, FG, MUTED, DIM, RED, SURFACE, LINE, PLATE, FRAME, ON_ACCENT, GLOW, CARD_BG, FIELD;
  function use(theme) {
    const p = PALETTES[theme] || PALETTES.dark;
    ({ accent: ACCENT, hot: HOT, fg: FG, muted: MUTED, dim: DIM, red: RED, surface: SURFACE, line: LINE, plate: PLATE, frame: FRAME, onAccent: ON_ACCENT, glow: GLOW, card: CARD_BG, field: FIELD } = p);
  }
  use("dark");
  // 话术精灵主界面：客户端白色主题（同 demo.css 的 --p-*，取样自客户端实机截图）
  const P = { frame: "#fbf6ec", paper: "#fffdf8", tab: "#f4eadb", peach: "#ffe4d1", ink: "#2a1a12", chip: "#f4ebde", digit: "#8c7b6b", answer: "#4a3a2e", base: "#75685f", badge: "#fff3e7", title: "#e53935" };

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


  // ---------- 文案 ----------
  const WECHAT = "luyao2089";
  // 普通话术软件：所有话术挤在一套里，一级分类一排排往下堆
  const OLD_CHIPS = [
    "欢迎", "售前", "价格", "优惠", "活动", "尺码", "材质", "颜色",
    "库存", "预售", "发货", "物流", "快递", "催单", "改地址", "签收",
    "售后", "退货", "换货", "退款", "运费", "质量", "破损", "少件",
    "发票", "好评", "差评", "返现", "图片", "实拍", "尺码表", "细节图",
    "视频", "文件", "说明书", "合同", "保修", "安装", "会员", "积分",
    "赠品", "包装", "批发", "定制", "老客", "节日", "大促", "夜班",
  ];
  const TARGET_CHIP = OLD_CHIPS.indexOf("运费");
  // 找「运费」时高亮一格格乱跳（固定顺序，拖到哪一秒都是同一格）
  const HUNT = [3, 12, 27, 9, 40, 18, 33, 6, 45, 22, 15, 37, 29, 42, TARGET_CHIP];
  const FOUND_ROW = { title: "退货运费", text: "亲，质量问题退货，运费我们来承担哦～" };

  // 话术精灵：三类话术 × 0–9 十套
  const SCOPES = ["团队话术", "个人话术", "离线话术"];
  // 每套只有自己的几个一级分类（主界面里售前、售后两套用到）
  const SET_CHIPS = [
    ["欢迎", "价格", "尺码", "优惠"],
    ["退货", "换货", "运费", "质量"],
    ["实拍", "尺码表", "细节图"],
    ["说明书", "发票", "合同"],
  ];
  // 话术精灵里「售后」那一套的话术
  const AFTER_ROWS = [
    { title: "退货运费", text: "亲，质量问题退货，运费我们来承担哦～" },
    { title: "换货流程", text: "申请换货后寄回，收到就给您发新的～" },
    { title: "破损处理", text: "拍张照片给我，马上给您补发～" },
    { title: "退款时效", text: "仓库签收后 24 小时内退款到账～" },
  ];
  // AI 新增的两条
  const AI_ROWS = [
    { title: "退货地址", text: "退货请寄到仓库，备注订单号就行～" },
    { title: "七天无理由", text: "签收 7 天内不影响二次销售都能退～" },
  ];
  const ASK = "把售后话术优化一下，退货再补 2 条";
  const AI_DONE = ["优化了 3 条话术", "新增 2 条「退货」话术", "归到「售后 › 退货」分类"];
  const SUM = "[默认 30 套]分开存 · [AI] 一起整理";
  const BUYER_Q = "退货运费谁出？";

  // ---------- 时间线（剧本秒） ----------
  const T = {
    old: 3.2, // 普通话术软件：分类堆进一套里
    search: 5.5, // 开始找一句
    found: 8.4, // 点到第 15 下终于找到
    turn: 9.6, // 话术精灵不一样 ①
    press: 11.4, // 主界面按数字 1 切到售后（原 11.4–17 秒的 30 格总览整段删掉，issue #19）
    key: 12.1, // 按下那一刻
    turn2: 15.0, // 不一样 ②：不只人能用
    ai: 17.0, // 连上 AI
    tidy: 19.0, // AI 动手：优化、新增、整理
    answer: 22.8, // 顾客问 → AI 从话术精灵调话术
    share: 25.6, // 人和 AI 共用一套话术
    value: 28.0, // 节约时间，快速高效率
    end: 30.0, // 片尾：作者账号
  };
  const CUT = 0.12; // 换到不相干的画面用快切，不慢慢淡（issue #16）
  const huntAt = (k) => T.search + 0.2 + k * ((T.found - T.search - 0.4) / (HUNT.length - 1));
  const doneAt = (k) => T.tidy + 0.5 + k * 0.7;

  // ---------- 节奏：剧本秒 → 舞台秒（同 why-film.js） ----------
  const PACE = [
    [T.old, 3.4], // 话术上千条，找一句翻半天？
    [T.search, 3.7], // 普通话术软件：全挤在一套里
    [T.found, 3.0], // 一个个分类点过去
    [T.turn, 1.3], // 点了 15 下
    [T.press, 3.0], // 话术精灵：默认 30 套，还能再加
    [13.35, 3.5], // 按数字 1
    [T.turn2, 3.6], // 分类少，一眼就找到
    [T.ai, 3.4], // 只能人用 → 还能和 AI 一起用
    [T.tidy, 3.9], // 跟 AI 说一句
    [T.answer, 5.0], // 优化、新增、整理
    [T.share, 4.2], // AI 调话术来答
    [T.value, 3.6], // 人和 AI 共用一套
    [T.end, 3.2], // 节约时间，快速高效率
    [32.1, 1.9], // 片尾：账号一个字一个字敲出来
    [SCRIPT, 3.0], // 停在账号上
  ];
  const PACE_S = [0];
  const PACE_U = [START];
  PACE.forEach(([u, d]) => {
    PACE_U.push(u);
    PACE_S.push(PACE_S[PACE_S.length - 1] + d);
  });
  const BASE = PACE_S[PACE_S.length - 1]; // 舞台一圈多少秒（约 50 秒）
  // Fritsch–Carlson 单调三次：每个节点的斜率取两边斜率的调和平均，两边方向不同（或一边为 0）就取 0
  const PACE_M = PACE_U.map((_, i) => {
    const dl = i > 0 ? (PACE_U[i] - PACE_U[i - 1]) / (PACE_S[i] - PACE_S[i - 1]) : null;
    const dr = i < PACE_U.length - 1 ? (PACE_U[i + 1] - PACE_U[i]) / (PACE_S[i + 1] - PACE_S[i]) : null;
    if (dl === null) return dr;
    if (dr === null) return dl;
    return dl * dr <= 0 ? 0 : (2 * dl * dr) / (dl + dr);
  });
  // 舞台秒 s（0–BASE）→ 剧本秒 u（START–SCRIPT）
  function scriptAt(s) {
    s = clamp(s, 0, BASE);
    let i = 0;
    while (i < PACE_S.length - 2 && s > PACE_S[i + 1]) i++;
    const h = PACE_S[i + 1] - PACE_S[i];
    const t = (s - PACE_S[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * PACE_U[i] + (t3 - 2 * t2 + t) * h * PACE_M[i] + (-2 * t3 + 3 * t2) * PACE_U[i + 1] + (t3 - t2) * h * PACE_M[i + 1];
  }
  // 剧本秒 → 舞台秒（反过来二分）：字幕的出现 / 消失时刻换成舞台秒，淡入淡出按真实时间算
  function stageAt(u) {
    let a = 0;
    let b = BASE;
    for (let n = 0; n < 40; n++) {
      const m = (a + b) / 2;
      if (scriptAt(m) < u) a = m;
      else b = m;
    }
    return (a + b) / 2;
  }
  const CAP_FADE = 0.35; // 字幕淡入 / 淡出（舞台秒）
  const onStage = (list) => list.map((c) => ({ ...c, s0: c.from <= START ? -1 : stageAt(c.from), s1: stageAt(c.to) }));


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
    g.addColorStop(1, color.replace(/[\d.]+\)$/, "0)")); // 同色淡到透明，白底上不发灰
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
  // 所以字幕、按键、打勾仍对得上镜头；1 = 关键帧里写的速度（本片的推拉本来就排得快）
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
    ctx.translate(EYE.x, EYE.y);
    ctx.scale(cam.z, cam.z);
    ctx.translate(-cam.x, -cam.y);
  }

  // ---------- 冲击：几圈橙色的环往外扩（舞台底色透明：不画底色、暗角和整屏闪白） ----------
  function impact(ctx, u, at, { color = "255,107,44", strength = 1, x = W / 2, y = H / 2 } = {}) {
    const k = u - at;
    if (k < 0 || k > 1.1) return;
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

  // ---------- 字幕 ----------
  // from / to 是剧本秒，画的时候换成舞台秒；每句都要完整停够（tests/diff-stage.test.mjs 量）
  const STORY = [
    { from: T.old + 0.1, to: T.search - 0.05, l1: "普通话术软件", l2: "所有话术挤在[一套]里" },
    { from: T.search, to: T.turn - 0.05, l1: "找一句话术", l2: "得[一个个分类]点过去", red: true },
    { from: T.press + 0.05, to: 13.3, l1: "按数字 [1]", l2: "直接切到售后那一套" },
    { from: 13.4, to: T.turn2 - 0.05, l1: "分类少", l2: "[一眼]就找到" },
    { from: T.ai + 0.1, to: T.tidy - 0.05, l1: "跟 AI 说一句", l2: "它就在[话术精灵]里干活" },
    { from: T.tidy, to: T.answer - 0.05, l1: "AI 帮你[优化]、[新增]、[整理]", l2: "话术库越用越顺手" },
    { from: T.answer + 0.05, to: T.share - 0.05, l1: "顾客问什么", l2: "AI 从话术精灵里[调话术]来答" },
    { from: T.share + 0.05, to: T.value - 0.05, l1: "[人和 AI]", l2: "共用一套话术" },
  ];
  const CAPTIONS = onStage(STORY); // 竖版：片头的问题写在画面里（sceneHook），不占字幕
  const WIDE_CAPTIONS = onStage([{ from: -1, to: T.old, l1: "话术上千条，找一句[翻半天]？", l2: "" }, ...STORY]);
  const bandAt = (u, from) => clamp(win(u, from, T.turn, 0.3) + win(u, T.press, T.turn2, 0.3) + win(u, T.ai, T.value, 0.3), 0, 1);

  // 竖版：屏幕上方两行大字，后面的画面擦淡
  function captions(ctx, u, s) {
    const band = bandAt(u, T.old - 0.1);
    if (band > 0) {
      // 舞台上没有黑底：把字幕后面的画面擦淡（两种主题下都干净）
      const g = ctx.createLinearGradient(0, 0, 0, 600);
      g.addColorStop(0, `rgba(0,0,0,${band})`);
      g.addColorStop(0.72, `rgba(0,0,0,${0.97 * band})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, 600);
      ctx.restore();
    }
    CAPTIONS.forEach((c) => {
      const a = win(s, c.s0, c.s1, CAP_FADE);
      if (a <= 0) return;
      const pop = easeBack(clamp((s - c.s0) / 0.4, 0, 1));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(W / 2, 330);
      ctx.scale(lerp(0.85, 1, pop), lerp(0.85, 1, pop));
      ctx.translate(-W / 2, -330);
      segs(ctx, marked(c.l1, FG, c.red ? RED : HOT), W / 2, c.l2 ? 290 : 330, { size: 84, weight: 800, align: "center" });
      if (c.l2) segs(ctx, marked(c.l2, MUTED, c.red ? RED : HOT), W / 2, 400, { size: 62, weight: 700, align: "center" });
      ctx.restore();
    });
  }

  // 宽屏：画面底部一条通栏，左边一道竖的品牌橙；右边留给点击计数
  const CAP = { x: 104, bar: 76, l1: 792, l2: 850, maxW: 1000 };
  function wideCaptions(ctx, s) {
    WIDE_CAPTIONS.forEach((c) => {
      const a = win(s, c.s0, c.s1, CAP_FADE);
      if (a <= 0) return;
      const hot = c.red ? RED : HOT;
      const rise = easeOut(clamp((s - c.s0) / 0.45, 0, 1));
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
    const band = bandAt(u, -1);
    if (band <= 0) return;
    const grad = g.createLinearGradient(0, 690, 0, 750);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, `rgba(0,0,0,${0.98 * band})`);
    g.save();
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = grad;
    g.fillRect(0, 690, WD.w, WD.h - 690);
    g.restore();
  }

  // 数点了几下：找的时候一下下往上数；换成话术精灵以后「点 15 下 → 按 1 下」
  function counter(ctx, u) {
    const hunt = win(u, T.search, T.turn, 0.25);
    const cmp = win(u, 13.4, T.turn2, 0.25);
    const a = Math.max(hunt, cmp);
    if (a <= 0) return;
    const { size, right, cx: mid, cy } = COUNTER;
    const n = huntIndex(u) + 1;
    const old = `点 ${HUNT.length} 下`;
    const parts = hunt > 0
      ? [{ t: "点了 ", color: MUTED }, { t: String(n), color: u >= T.found ? RED : HOT }, { t: " 下", color: MUTED }]
      : [{ t: old, color: RED }, { t: "  →  ", color: MUTED }, { t: "按 1 下", color: HOT }];
    const bump = hunt > 0 && n > 0 ? Math.exp(-(u - huntAt(n - 1)) * 10) : 0;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `800 ${size}px ${SANS}`;
    const tw = ctx.measureText(parts.map((p) => p.t).join("")).width;
    const w = tw + size * 1.7;
    const x = mid ?? right - w / 2;
    rr(ctx, x - w / 2, cy - size, w, size * 2, size);
    ctx.fillStyle = PLATE;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = hunt > 0 && u >= T.found ? RED : LINE;
    ctx.stroke();
    ctx.translate(x, cy);
    ctx.scale(1 + bump * 0.08, 1 + bump * 0.08);
    segs(ctx, parts, 0, 3, { size, weight: 800, align: "center" });
    if (cmp > 0) {
      const ow = ctx.measureText(old).width;
      ctx.fillStyle = RED;
      ctx.fillRect(-tw / 2 - 4, 0, (ow + 8) * sm(13.7, 14.0, u), size * 0.08);
    }
    ctx.restore();
  }

  // 「不同 ①」「不同 ②」小章：字幕上方一枚橙色标签
  function badge(ctx, label, y, a, x = W / 2) {
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.font = `800 44px ${SANS}`;
    const w = ctx.measureText(label).width + 60;
    rr(ctx, x - w / 2, y - 40, w, 80, 40);
    ctx.fillStyle = ACCENT;
    ctx.fill();
    text(ctx, label, x, y + 2, { size: 44, weight: 800, color: ON_ACCENT });
    ctx.restore();
  }

  function drawLogo(ctx, opts, x, y, h) {
    const img = opts.logo;
    if (!img || !img.complete || !img.naturalWidth) return;
    const w = (h * img.naturalWidth) / img.naturalHeight;
    ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
  }

  // 键帽：主界面右边亮一下「按了哪个键」
  function keycap(ctx, label, x, y, s, down) {
    ctx.save();
    ctx.translate(x, y + down * 6);
    rr(ctx, -s / 2, -s / 2, s, s, s * 0.18);
    ctx.fillStyle = down > 0.5 ? ACCENT : SURFACE;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = ACCENT;
    ctx.stroke();
    text(ctx, label, 0, 3, { size: s * 0.56, weight: 800, color: down > 0.5 ? ON_ACCENT : FG, font: MONO });
    ctx.restore();
  }

  // ---------- 一级分类小块的排版：按字数估宽，从左到右排、满了换行 ----------
  function flow(list, x0, y0, width, size, gap, rowH) {
    const out = [];
    let x = x0;
    let y = y0;
    list.forEach((name) => {
      const w = name.length * size + size * 1.1;
      if (x + w > x0 + width) {
        x = x0;
        y += rowH;
      }
      out.push({ x, y, w, h: rowH - gap });
      x += w + gap;
    });
    return out;
  }
  // 普通话术软件的窗口：从第 0 帧就在画面下半截，片头的分类一块块掉进它的分类区（issue #16：开场就是看得懂的真实界面）。
  // 只借这类软件的结构——顶上一排排一级分类、下面按分类列出话术、常用语、搜索框、底栏——文字和配色都是自己的，不照抄任何一家，也不做 1:1。
  const OLD_UI = { title: "#ffffff", bar: "#f1f3f6", line: "#dde2e8", body: "#fafbfc", tag: "#eef1f5", tagLine: "#d5dbe3", tagInk: "#3b4351", pick: "#5b6cf0", hover: "#8f9bff", ink: "#1f2430", faint: "#e3e7ed", mute: "#9aa3af" };
  const OLD_ROW = 62; // 话术列表一行的高
  // 窗口排版：size 分类字号、rowH 分类行高、foot 列表下面留多高；phrases 画不画那两排常用语
  function oldLayout(rect, size, rowH, foot, phrases) {
    const all = flow([...OLD_CHIPS, "+"], rect.x + 24, rect.y + 128, rect.w - 48, size, 10, rowH);
    const plus = all.at(-1);
    const listY = plus.y + rowH + 8; // 话术列表的分组抬头
    return { rect, size, phrases, chips: all.slice(0, OLD_CHIPS.length), plus, listY, rows: Math.floor((rect.y + rect.h - foot - (listY + 50)) / OLD_ROW), foundY: listY + 50 + OLD_ROW / 2 };
  }
  const OLD_P = oldLayout({ x: 60, y: 850, w: 960, h: 1010 }, 26, 56, 212, true);
  const OLD_W = oldLayout({ x: 210, y: 14, w: 1180, h: 710 }, 28, 58, 112, false);
  const hookChipAt = (i) => 0.25 + i * 0.045; // 片头一块块掉下来

  function chip(ctx, name, r, size, { fill = SURFACE, stroke = LINE, color = FG, weight = 600, lw = 1.5 } = {}) {
    rr(ctx, r.x, r.y, r.w, r.h, Math.min(10, r.h / 4));
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.stroke();
    text(ctx, name, r.x + r.w / 2, r.y + r.h / 2 + 1, { size, weight, color });
  }

  // ① 0–3.2s：片头的问题（上半屏）+ 下半屏普通话术软件的分类一块块往下堆
  function sceneHook(ctx, u) {
    if (u > T.old + 0.5) return;
    const out = sm(T.old - 0.4, T.old + 0.3, u);
    ctx.save();
    ctx.globalAlpha = 1 - out;
    ctx.translate(0, -240 * easeIO(out));
    // 小标签：说给谁听
    ctx.font = `700 46px ${SANS}`;
    const tag = "做客服、用过话术软件的你";
    const tw = ctx.measureText(tag).width + 64;
    rr(ctx, W / 2 - tw / 2, 200, tw, 84, 42);
    ctx.fillStyle = "rgba(255,107,44,0.16)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ACCENT;
    ctx.stroke();
    text(ctx, tag, W / 2, 244, { size: 46, weight: 700, color: HOT });
    text(ctx, "话术上千条", W / 2, 420, { size: 140, weight: 900 });
    const lit = clamp(Math.floor((u - hookChipAt(0)) / 0.045) + 1, 0, OLD_CHIPS.length);
    const bump = lit > 0 && lit < OLD_CHIPS.length ? Math.exp(-((u - hookChipAt(0)) % 0.045) * 40) : 0;
    ctx.save();
    ctx.translate(W / 2, 600);
    ctx.scale(1 + bump * 0.03, 1 + bump * 0.03);
    segs(ctx, [{ t: "找一句", color: FG }, { t: "翻半天", color: HOT }, { t: "？", color: FG }], 0, 0, { size: 140, weight: 900, align: "center" });
    ctx.restore();
    // 一级分类计数：问题下面、窗口上面
    text(ctx, `一级分类 ${lit} 个……`, W / 2, 770, { size: 56, weight: 700, color: MUTED, alpha: lit > 0 ? 1 : 0 });
    ctx.restore();
  }

  // ---------- ② 3.2–9.6s：普通话术软件，鼠标在一级分类里点来点去，翻半天 ----------
  // 镜头：片头是全窗口；开始找时推到「分类区 + 列表」，宽度刚好装下一整排分类（看得见有多少），找到时再推近那一行
  const CAM_OLD_P = [
    { u: T.old, x: W / 2, y: H / 2, z: 1 },
    { u: T.search - 0.3, x: W / 2, y: H / 2 + 40, z: 1.02 },
    { u: T.search + 0.1, x: W / 2, y: OLD_P.rect.y + 420, z: 1.12 },
    { u: T.found - 0.1, x: W / 2, y: OLD_P.rect.y + 410, z: 1.12 },
    { u: T.found + 0.3, x: W / 2, y: OLD_P.foundY + 40, z: 1.12 },
    { u: T.turn, x: W / 2, y: OLD_P.foundY + 40, z: 1.12 },
  ];
  const huntIndex = (u) => {
    let k = -1;
    for (let i = 0; i < HUNT.length; i++) if (u >= huntAt(i)) k = i;
    return k;
  };
  // 鼠标：先进场在分类之间来回看（只悬停、不点），再一格格点（右下角跟着数），最后点中「运费」
  const WANDER = [
    { u: 3.75, i: 5 },
    { u: 4.15, i: 20 },
    { u: 4.5, i: 34 },
    { u: 4.85, i: 9 },
    { u: 5.2, i: 29 },
  ];
  const MOUSE = [...WANDER, ...HUNT.map((i, k) => ({ u: huntAt(k), i, click: true }))];
  const chipCenter = (i) => ({ x: OLD.chips[i].x + OLD.chips[i].w * 0.62, y: OLD.chips[i].y + OLD.chips[i].h * 0.62 });
  function mouseAt(u) {
    const enter = { u: 3.4, x: OLD.rect.x + OLD.rect.w - 60, y: OLD.rect.y + OLD.rect.h + 140 };
    if (u < enter.u) return null;
    let a = enter;
    for (const m of MOUSE) {
      const b = { u: m.u, ...chipCenter(m.i) };
      if (u < b.u) {
        const go = Math.min(0.3, (b.u - a.u) * 0.8); // 每一段在到点前 go 秒才动身
        const e = easeIO(clamp((u - (b.u - go)) / go, 0, 1));
        return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), hover: -1 };
      }
      a = { ...b, i: m.i };
    }
    return { x: a.x, y: a.y, hover: a.i };
  }

  function oldPanel(ctx, u) {
    const { x, y, w, h } = OLD.rect;
    ctx.save();
    ctx.shadowColor = "rgba(42,26,18,0.28)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 8;
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = OLD_UI.body;
    ctx.fill();
    ctx.restore();
    ctx.save();
    rr(ctx, x, y, w, h, 10);
    ctx.clip();
    // 标题栏：图标 + 「普通话术软件」，右边一级分类计数和窗口按钮
    ctx.fillStyle = OLD_UI.title;
    ctx.fillRect(x, y, w, 64);
    rr(ctx, x + 22, y + 16, 32, 32, 8);
    ctx.fillStyle = "#64748b";
    ctx.fill();
    rr(ctx, x + 29, y + 24, 18, 13, 3);
    ctx.fillStyle = "#fff";
    ctx.fill();
    text(ctx, "普通话术软件", x + 68, y + 33, { size: 30, weight: 800, align: "left", color: OLD_UI.ink });
    text(ctx, `一级分类 ${OLD_CHIPS.length} 个`, x + w - 120, y + 33, { size: 28, weight: 700, align: "right", color: RED });
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = OLD_UI.mute;
    ctx.beginPath();
    ctx.moveTo(x + w - 92, y + 33);
    ctx.lineTo(x + w - 72, y + 33);
    ctx.moveTo(x + w - 46, y + 23);
    ctx.lineTo(x + w - 26, y + 43);
    ctx.moveTo(x + w - 26, y + 23);
    ctx.lineTo(x + w - 46, y + 43);
    ctx.stroke();
    // 页签行：所有话术都在「全部话术」这一套里
    ctx.fillStyle = OLD_UI.bar;
    ctx.fillRect(x, y + 64, w, 50);
    ctx.fillStyle = OLD_UI.line;
    ctx.fillRect(x, y + 64, w, 1.5);
    ctx.fillRect(x, y + 113, w, 1.5);
    ctx.fillStyle = OLD_UI.title;
    ctx.fillRect(x + 16, y + 70, 150, 44);
    ctx.fillStyle = OLD_UI.pick;
    ctx.fillRect(x + 16, y + 110, 150, 4);
    text(ctx, "全部话术", x + 91, y + 92, { size: 26, weight: 800, color: OLD_UI.ink });
    text(ctx, "▾", x + 190, y + 92, { size: 22, color: OLD_UI.mute });
    [0, 1, 2].forEach((k) => {
      ctx.fillStyle = OLD_UI.mute;
      ctx.fillRect(x + w - 50, y + 81 + k * 8, 26, 3);
    });
    // 一级分类：一块块掉进来；鼠标悬停描边、点中填色、找到变橙
    const k = huntIndex(u);
    const cur = k >= 0 ? HUNT[k] : u >= T.old ? 0 : -1; // 没点之前，默认选着第一个分类
    const found = u >= T.found;
    const mouse = mouseAt(u);
    OLD_CHIPS.forEach((name, i) => {
      const at = hookChipAt(i);
      if (u < at) return;
      const drop = easeBack(clamp((u - at) / 0.22, 0, 1));
      const r0 = OLD.chips[i];
      const r = { ...r0, y: r0.y - 60 * (1 - drop) };
      const on = i === cur;
      const hover = mouse && mouse.hover === i && !on;
      ctx.save();
      ctx.globalAlpha *= clamp(drop, 0, 1);
      chip(ctx, name, r, OLD.size, {
        fill: on ? (found ? ACCENT : OLD_UI.pick) : OLD_UI.tag,
        stroke: on ? (found ? ACCENT : OLD_UI.pick) : hover ? OLD_UI.hover : OLD_UI.tagLine,
        color: on ? "#fff" : OLD_UI.tagInk,
        weight: on ? 800 : 500,
        lw: hover ? 3 : 1.5,
      });
      ctx.restore();
    });
    if (u >= hookChipAt(OLD_CHIPS.length - 1)) chip(ctx, "+", OLD.plus, 30, { fill: OLD_UI.body, stroke: OLD_UI.tagLine, color: OLD_UI.mute, weight: 400 });
    // 话术列表：点哪个分类，就列出那个分类下的话术（没找对时只是一行行别的话术，找到时第一行亮出那一句）
    const ly = OLD.listY;
    ctx.fillStyle = OLD_UI.line;
    ctx.fillRect(x, ly - 4, w, 1.5);
    ctx.fillStyle = OLD_UI.bar;
    ctx.fillRect(x, ly, w, 44);
    text(ctx, `▾ ${OLD_CHIPS[Math.max(0, cur)]}`, x + 24, ly + 23, { size: 26, weight: 800, color: OLD_UI.ink, align: "left" });
    for (let r = 0; r < OLD.rows; r++) {
      const ry = ly + 50 + r * OLD_ROW;
      text(ctx, `${r + 1}.`, x + 30, ry + OLD_ROW / 2, { size: 24, weight: 600, color: OLD_UI.mute, align: "left" });
      if (r === 0 && found) {
        const f = 1 - sm(0, 0.8, u - T.found);
        rr(ctx, x + 14, ry + 4, w - 28, OLD_ROW - 8, 8);
        ctx.fillStyle = `rgba(255,107,44,${0.14 + 0.3 * f})`;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = ACCENT;
        ctx.stroke();
        segs(ctx, [{ t: FOUND_ROW.title + "  ", color: "#c2410c" }, { t: FOUND_ROW.text, color: OLD_UI.ink }], x + 66, ry + OLD_ROW / 2, { size: 30, weight: 700 });
      } else {
        const s = rnd(Math.max(0, cur) * 13 + r * 3 + 1);
        rr(ctx, x + 66, ry + 18, 110 + s * 60, 26, 6);
        ctx.fillStyle = "rgba(91,108,240,0.22)";
        ctx.fill();
        rr(ctx, x + 196 + s * 60, ry + 20, 300 + rnd(Math.max(0, cur) * 7 + r) * 360, 22, 6);
        ctx.fillStyle = OLD_UI.faint;
        ctx.fill();
      }
      ctx.fillStyle = "rgba(0,0,0,0.05)";
      ctx.fillRect(x + 14, ry + OLD_ROW - 1, w - 28, 1);
    }
    // 常用语：两排短句（只画样子，不写字）
    const py = y + h - 204;
    ctx.fillStyle = OLD_UI.line;
    if (OLD.phrases) ctx.fillRect(x, py - 10, w, 1.5);
    for (let row = 0; row < (OLD.phrases ? 2 : 0); row++) {
      let px = x + 20;
      for (let n = 0; px < x + w - 120; n++) {
        const pw = 70 + rnd(row * 31 + n * 7) * 70;
        rr(ctx, px, py + row * 46, pw, 36, 6);
        ctx.fillStyle = OLD_UI.title;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = OLD_UI.tagLine;
        ctx.stroke();
        rr(ctx, px + 14, py + row * 46 + 13, pw - 28, 10, 5);
        ctx.fillStyle = OLD_UI.faint;
        ctx.fill();
        px += pw + 12;
      }
    }
    // 搜索框 + 底栏
    const sy = y + h - 106;
    rr(ctx, x + 20, sy, w - 40, 52, 26);
    ctx.fillStyle = OLD_UI.title;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = OLD_UI.tagLine;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 52, sy + 24, 10, 0, Math.PI * 2);
    ctx.moveTo(x + 59, sy + 31);
    ctx.lineTo(x + 67, sy + 39);
    ctx.lineWidth = 3;
    ctx.strokeStyle = OLD_UI.mute;
    ctx.stroke();
    text(ctx, "输入关键词搜索", x + 82, sy + 27, { size: 24, color: OLD_UI.mute, align: "left" });
    ctx.fillStyle = OLD_UI.bar;
    ctx.fillRect(x, y + h - 46, w, 46);
    for (let n = 0; n < 6; n++) {
      rr(ctx, x + 26 + n * 64, y + h - 34, 24, 24, 6);
      ctx.lineWidth = 2;
      ctx.strokeStyle = OLD_UI.mute;
      ctx.stroke();
    }
    ctx.restore();
    // 鼠标点下去的那一圈
    if (mouse) {
      let press = 0;
      MOUSE.forEach((m) => {
        const r = u - m.u;
        if (!m.click || r < 0 || r >= 0.3) return;
        const c = chipCenter(m.i);
        ctx.beginPath();
        ctx.arc(c.x, c.y, 10 + r * 120, 0, Math.PI * 2);
        ctx.lineWidth = 4 * (1 - r / 0.3);
        ctx.strokeStyle = m.i === TARGET_CHIP ? ACCENT : OLD_UI.pick;
        ctx.stroke();
        if (r < 0.06) press = 1;
      });
      cursor(ctx, mouse.x, mouse.y, press, 2.2);
    }
  }

  // 鼠标箭头
  function cursor(ctx, x, y, press, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s * (1 - press * 0.12), s * (1 - press * 0.12));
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

  function sceneOld(ctx, u) {
    if (u >= T.turn + 0.5) return;
    const cam = camAt(CAMS.old, u);
    const shake = u >= T.found && u < T.found + 0.3 ? (1 - sm(T.found, T.found + 0.3, u)) * 14 : 0;
    ctx.save();
    ctx.translate(Math.sin(u * 83) * shake, Math.cos(u * 61) * shake);
    applyCam(ctx, cam);
    const away = u > T.turn ? sm(T.turn, T.turn + 0.5, u) : 0;
    ctx.globalAlpha = 1 - away;
    oldPanel(ctx, u);
    ctx.restore();
  }

  // ---------- ③ 9.6–11.4s：话术精灵不一样，直接接按数字切套的演示 ----------
  function sceneTurn(ctx, u, opts) {
    const a = sm(T.turn, T.turn + 0.3, u) * (1 - sm(T.press, T.press + CUT, u)); // 切到工作台 + 话术精灵用快切
    if (a <= 0) return;
    const pop = easeBack(clamp((u - T.turn) / 0.35, 0, 1));
    ctx.save();
    ctx.globalAlpha = a;
    applyFit(ctx, TURN_FIT);
    ctx.translate(W / 2, 860);
    ctx.scale(lerp(0.6, 1, pop), lerp(0.6, 1, pop));
    drawLogo(ctx, opts, 0, -330, 200);
    text(ctx, "话术精灵", 0, -110, { size: 150, weight: 900 });
    text(ctx, "不一样在哪？", 0, 40, { size: 84, weight: 800, color: MUTED });
    ctx.restore();
    const b = sm(T.turn + 0.6, T.turn + 0.9, u, easeOut);
    if (b > 0) {
      ctx.save();
      ctx.globalAlpha = a * b;
      applyFit(ctx, TURN_FIT);
      badge(ctx, "不同 ①", 1130, 1);
      segs(ctx, marked("[默认 30 套]，还能再加", FG), W / 2, 1290, { size: 96, weight: 900, align: "center" });
      ctx.restore();
    }
    glow(ctx, EYE.x, TURN_FIT.y + 860 * TURN_FIT.k, 600 * TURN_FIT.k, "rgba(255,107,44,0.7)", 0.3 * a * (1 - sm(T.turn + 0.3, T.press, u)));
  }

  // ---------- 话术精灵主界面：客户端白色主题的窄长条（同 why-film.js 的磁吸竖条：标题栏 → 三个话术域页签 → 0–9 套号 → 一级分类 → 二级分类 → 话术行 → 搜索行 → 底栏） ----------
  // 一屏是「商家工作台在左（店铺页签、导航、聊天区，不画会话列表）+ 话术精灵磁吸在右」，按真实比例画（issue #16）
  const BK = 2; // 工作台按原生像素画，放大 2 倍
  const DOCK_W = 412;
  const digitX = (d) => DOCK.x + 70 + d * 33;
  const PCX = () => globalThis.PlatformChat;
  const BENCH_PLAT = "jd";
  const benchOpts = { list: false, notice: false, headH: 44, inputH: 120, tabW: 60, pddAlert: false };
  function benchChat() {
    const d = PCX().dims(BENCH_PLAT, benchOpts);
    return { x: d.left, y: d.top, w: BENCH.w / BK - d.left, h: BENCH.h / BK - d.top };
  }
  function bench(ctx) {
    ctx.save();
    ctx.translate(BENCH.x, BENCH.y);
    ctx.scale(BK, BK);
    PCX().draw(ctx, BENCH_PLAT, benchChat(), { ...benchOpts, shops: [{}, {}, {}, {}, {}], active: 0, customer: "", frame: FRAME });
    ctx.restore();
  }
  // 镜头靠左 / 靠右：画面左（右）边缘对齐画布左（右）边缘
  const LEFT = (z) => W / (2 * z);
  const RIGHT = (z) => W - W / (2 * z);

  // 按字宽折行（中文逐字断）
  function wrap(ctx, str, maxW) {
    const lines = [];
    let line = "";
    for (const ch of str) {
      if (line && ctx.measureText(line + ch).width > maxW) {
        lines.push(line);
        line = ch;
      } else line += ch;
    }
    if (line) lines.push(line);
    return lines;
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

  // s：{ set, setName, chips, chip, sec, rows: [{ title, text, tag, flash, enter, hot }], snap }
  function stripPanel(ctx, x, s) {
    const { y, w, h } = DOCK;
    rr(ctx, x, y, w, h, 8);
    ctx.fillStyle = P.frame;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = P.base;
    ctx.stroke();
    // 标题栏：磁吸开着
    text(ctx, "话术精灵", x + 22, y + 34, { size: 26, weight: 800, color: P.ink, align: "left" });
    const mx = x + w - 112;
    if (s.snap > 0) glow(ctx, mx, y + 36, 70, "rgba(255,107,44,0.9)", s.snap * 0.7);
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
    SCOPES.forEach((t, k) => {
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
    // 套名 + 套号 0–9
    const dy = DOCK.y + 138; // 套号那一行
    text(ctx, s.setName, x + 16, dy + 20, { size: 21, weight: 700, color: P.ink, align: "left" });
    for (let d = 0; d < 10; d++) {
      const dx = x + 70 + d * 33;
      if (d === s.set) {
        rr(ctx, dx, dy, 30, 40, 5);
        ctx.fillStyle = P.peach;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = P.ink;
        ctx.stroke();
      }
      text(ctx, String(d), dx + 15, dy + 21, { size: 22, weight: d === s.set ? 800 : 500, color: d === s.set ? P.ink : P.digit, font: MONO });
    }
    // 一级分类
    const cy = y + 196;
    let cx = x + 16;
    s.chips.forEach((t, k) => {
      const cw = t.length * 24 + 34;
      rr(ctx, cx, cy, cw, 44, 7);
      ctx.fillStyle = k === s.chip ? P.peach : P.chip;
      ctx.fill();
      if (k === s.chip) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = P.ink;
        ctx.stroke();
      }
      text(ctx, t, cx + cw / 2, cy + 23, { size: 24, weight: k === s.chip ? 800 : 500, color: P.ink });
      cx += cw + 10;
    });
    // 二级分类（展开的是桃色条）
    ctx.fillStyle = P.peach;
    ctx.fillRect(x + 12, y + 254, w - 24, 42);
    text(ctx, `▾ ${s.sec}`, x + 24, y + 276, { size: 24, weight: 700, color: P.ink, align: "left" });
    // 话术行：标题一行，正文按宽折行
    let ry = y + 306;
    s.rows.forEach((row, i) => {
      ctx.font = `500 20px ${SANS}`;
      const lines = wrap(ctx, row.text, w - 36);
      const rh = 46 + lines.length * 28 + 12;
      const enter = row.enter ?? 1;
      if (enter > 0) {
        ctx.save();
        ctx.globalAlpha *= enter;
        ctx.translate((1 - enter) * 80, 0);
        if (row.flash > 0 || row.hot) {
          rr(ctx, x + 8, ry + 2, w - 16, rh - 6, 8);
          ctx.fillStyle = `rgba(255,107,44,${0.1 + 0.3 * (row.flash || 0)})`;
          ctx.fill();
          if (row.hot) {
            ctx.lineWidth = 2;
            ctx.strokeStyle = ACCENT;
            ctx.stroke();
          }
        }
        plane(ctx, x + 18, ry + 10, 28);
        segs(ctx, [{ t: `${i + 1}. `, color: P.digit }, { t: row.title, color: P.title }], x + 56, ry + 25, { size: 22, weight: 700 });
        if (row.tag) {
          ctx.font = `800 18px ${SANS}`;
          const tw = ctx.measureText(row.tag).width + 20;
          rr(ctx, x + w - 20 - tw, ry + 9, tw, 32, 16);
          ctx.fillStyle = "#c2410c";
          ctx.fill();
          text(ctx, row.tag, x + w - 20 - tw / 2, ry + 26, { size: 18, weight: 800, color: "#fff" });
        }
        lines.forEach((l, k) => text(ctx, l, x + 20, ry + 60 + k * 28, { size: 20, weight: 500, color: P.answer, align: "left" }));
        ctx.fillStyle = "rgba(117,104,95,0.25)";
        ctx.fillRect(x + 14, ry + rh - 3, w - 28, 1);
        ctx.restore();
      }
      ry += rh * enter;
    });
    if (ry + 60 < y + h - 160) {
      ctx.beginPath();
      ctx.arc(x + w / 2, ry + 36, 18, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.digit;
      ctx.stroke();
      text(ctx, "+", x + w / 2, ry + 36, { size: 28, weight: 500, color: P.digit });
    }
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
  }

  // ---------- ⑤ 11.4–15s：工作台在左、话术精灵磁吸在右；按 1，切到售后那一套 ----------
  // 先全景看清位置，再高速推到套号和键帽上，按下后拉到话术行
  const CAM_PRESS_P = [
    { u: T.press, x: W / 2, y: H / 2, z: 0.96 },
    { u: T.press + 0.35, x: W / 2, y: H / 2, z: 1 },
    { u: T.key - 0.05, x: RIGHT(1.8), y: 910, z: 1.8 },
    { u: T.key + 1.0, x: RIGHT(1.8), y: 910, z: 1.8 },
    { u: 13.5, x: RIGHT(1.3), y: 1150, z: 1.3 },
    { u: T.turn2, x: RIGHT(1.3), y: 1150, z: 1.3 },
  ];

  function scenePress(ctx, u) {
    const a = win(u, T.press, T.turn2 + CUT, CUT);
    if (a <= 0) return;
    const cam = camAt(CAMS.press, u);
    const pressed = u >= T.key;
    const state = pressed
      ? { set: 1, setName: "售后", chips: SET_CHIPS[1], chip: 2, sec: "退货运费", rows: AFTER_ROWS.slice(0, 3).map((r, i) => ({ ...r, hot: i === 0 && u >= T.key + 0.5, flash: i === 0 ? 1 - sm(T.key + 0.5, T.key + 1.3, u) : 0 })) }
      : { set: 0, setName: "售前", chips: SET_CHIPS[0], chip: 0, sec: "欢迎语", rows: [{ title: "欢迎", text: "亲，在的，有什么可以帮您～" }, { title: "价格", text: "现在下单立减 20 元哦～" }, { title: "尺码", text: "身高体重发我，帮您推荐～" }] };
    ctx.save();
    ctx.globalAlpha = a;
    applyCam(ctx, cam);
    applyFit(ctx, FIT);
    // 工作台弹出来，话术精灵从右边滑进来「啪」地吸上
    const pin = easeBack(clamp((u - T.press) / 0.4, 0, 1));
    ctx.save();
    const bx = BENCH.x + BENCH.w / 2;
    const by = BENCH.y + BENCH.h / 2;
    ctx.translate(bx, by);
    ctx.scale(lerp(0.94, 1, pin), lerp(0.94, 1, pin));
    ctx.translate(-bx, -by);
    bench(ctx);
    ctx.restore();
    const dock = T.press + 0.3;
    const dx = (1 - sm(T.press + 0.05, dock, u, easeOut)) * 460;
    state.snap = u >= dock ? 1 - sm(0, 0.5, u - dock) : 0;
    ctx.save();
    ctx.globalAlpha *= sm(T.press + 0.05, T.press + 0.2, u);
    stripPanel(ctx, DOCK.x + dx, state);
    ctx.restore();
    // 键帽「1」在工作台右上的空白里，紧挨套号那一行
    const down = u >= T.key && u < T.key + 0.25 ? 1 : 0;
    const show = sm(T.press + 0.4, T.press + 0.6, u) * (1 - sm(13.4, 13.7, u));
    if (show > 0) {
      ctx.save();
      ctx.globalAlpha *= show;
      keycap(ctx, "1", DOCK.x - 66, (DOCK.y + 138) + 20, 96, down);
      ctx.restore();
    }
    // 点下去那一瞬间套号上的涟漪
    if (u >= T.key && u < T.key + 0.6) {
      const k = (u - T.key) / 0.6;
      ctx.beginPath();
      ctx.arc(digitX(1) + 15, (DOCK.y + 138) + 20, 22 + k * 70, 0, Math.PI * 2);
      ctx.lineWidth = 6 * (1 - k);
      ctx.strokeStyle = ACCENT;
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- ⑥ 15–17s：不同 ②——以前只能人用 ----------
  // 一个小人：圆头 + 半圆身子
  function person(ctx, x, y, s, color) {
    ctx.beginPath();
    ctx.arc(x, y - s * 0.35, s * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y + s * 0.32, s * 0.38, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
  }

  // AI 助手的头像：圆角方块里两只眼睛 + 天线
  function robot(ctx, x, y, s, color) {
    rr(ctx, x - s * 0.4, y - s * 0.3, s * 0.8, s * 0.62, s * 0.16);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = ON_ACCENT;
    [-1, 1].forEach((d) => {
      ctx.beginPath();
      ctx.arc(x + d * s * 0.16, y, s * 0.075, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = color;
    ctx.fillRect(x - s * 0.025, y - s * 0.5, s * 0.05, s * 0.2);
    ctx.beginPath();
    ctx.arc(x, y - s * 0.52, s * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }

  function sceneTurn2(ctx, u) {
    const a = win(u, T.turn2, T.ai + CUT, CUT);
    if (a <= 0) return;
    const g = TURN2;
    ctx.save();
    ctx.globalAlpha = a;
    badge(ctx, "不同 ②", g.badge, sm(T.turn2, T.turn2 + 0.3, u, easeOut), g.cx);
    const l1 = sm(T.turn2 + 0.15, T.turn2 + 0.45, u, easeOut);
    ctx.globalAlpha = a * l1;
    text(ctx, "普通话术软件", g.cx, g.l1, { size: 76 * g.k, weight: 700, color: MUTED });
    segs(ctx, marked("只能[人]用", FG, RED), g.cx, g.l2, { size: 110 * g.k, weight: 900, align: "center" });
    // 左：一个人孤零零地用；右：AI 进来
    const slide = sm(T.turn2 + 0.9, T.ai - 0.2, u, easeOut);
    const px = lerp(g.cx, g.cx - g.gap, slide);
    person(ctx, px, g.who, 260 * g.k, FG);
    text(ctx, "你", px, g.name, { size: 60 * g.k, weight: 800 });
    if (slide > 0) {
      const rx = g.cx + lerp(g.gap * 3, g.gap, slide);
      ctx.globalAlpha = a * slide;
      robot(ctx, rx, g.who, 300 * g.k, ACCENT);
      text(ctx, "AI 助手", rx, g.name, { size: 60 * g.k, weight: 800, color: HOT });
      segs(ctx, marked("话术精灵：还能和 [AI] 一起用", FG), g.cx, g.sub, { size: 66 * g.sk, weight: 800, align: "center" });
    }
    ctx.restore();
  }

  // ---------- ⑦ 17–25.6s：AI 连上话术精灵——优化、新增、整理，调话术回答 ----------
  // 左右并排（issue #16）：AI 助手的聊天卡在左，话术精灵在右（同一个磁吸位），中间一根横向的连接线；
  // 干活时数据点从左往右流（写进话术精灵），调话术时从右往左流（从话术精灵拿出来）
  const typedAt = (str, from, per = 0.06) => (u) => str.slice(0, clamp(Math.floor((u - from) / per), 0, str.length));
  const askTyped = typedAt(ASK, T.ai + 0.6);
  const Z_AI = 1.45;
  const ON_CARD = (u) => ({ u, x: LEFT(Z_AI), y: 1000, z: Z_AI });
  const ON_DOCK = (u) => ({ u, x: RIGHT(Z_AI), y: 1180, z: Z_AI });
  const AI_WIDE = (u, z = 1) => ({ u, x: W / 2, y: H / 2, z });
  const CAM_AI_P = [
    AI_WIDE(T.ai, 0.96),
    AI_WIDE(T.ai + 0.4),
    ON_CARD(T.ai + 0.75), // 你打字、AI 读话术
    ON_CARD(T.tidy + 0.25),
    AI_WIDE(T.tidy + 0.5), // 第一个勾 + 右边三条闪「AI 优化」，数据点往右流
    AI_WIDE(T.tidy + 0.95),
    ON_DOCK(T.tidy + 1.2), // 两条新增滑进来
    ON_DOCK(T.tidy + 1.7),
    ON_CARD(T.tidy + 1.95), // 第三个勾：归到分类
    ON_CARD(T.tidy + 3.0),
    AI_WIDE(T.tidy + 3.3),
    AI_WIDE(T.answer - 0.1),
    ON_CARD(T.answer + 0.2), // 顾客问
    ON_CARD(T.answer + 0.6),
    AI_WIDE(T.answer + 0.85), // 从话术精灵调话术：数据点往左流，右边第一行亮
    AI_WIDE(T.answer + 1.05),
    ON_CARD(T.answer + 1.3), // AI 的回答
    ON_CARD(T.share - 0.3),
    AI_WIDE(T.share),
  ];

  function bubble(ctx, str, x, y, maxW, { mine, size = 34, fill, color }) {
    ctx.font = `600 ${size}px ${SANS}`;
    const lines = wrap(ctx, str, maxW - 40);
    const lh = Math.round(size * 1.3);
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 40;
    const h = lines.length * lh + 26;
    const bx = mine ? x - w : x;
    rr(ctx, bx, y, w, h, 16);
    ctx.fillStyle = fill ?? (mine ? ACCENT : CARD_BG);
    ctx.fill();
    lines.forEach((l, k) => text(ctx, l, bx + 20, y + 13 + lh * k + lh / 2 + 1, { size, weight: 600, color: color ?? (mine ? ON_ACCENT : FG), align: "left" }));
    return h;
  }

  function chatCard(ctx, u) {
    const { x, y, w, h } = CARD;
    rr(ctx, x, y, w, h, 16);
    ctx.fillStyle = SURFACE;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = LINE;
    ctx.stroke();
    robot(ctx, x + 48, y + 50, 58, ACCENT);
    text(ctx, "本机 AI 助手", x + 92, y + 38, { size: 30, weight: 800, align: "left" });
    text(ctx, "如 Claude Code、Codex · 已连接话术精灵", x + 92, y + 74, { size: 19, weight: 500, color: MUTED, align: "left", maxW: w - 132 });
    ctx.beginPath();
    ctx.arc(x + w - 28, y + 38, 8, 0, Math.PI * 2);
    ctx.fillStyle = ACCENT;
    ctx.fill();
    ctx.fillStyle = LINE;
    ctx.fillRect(x + 1, y + 104, w - 2, 1.5);
    // 底下的输入框（只画样子）
    rr(ctx, x + 16, y + h - 92, w - 32, 72, 14);
    ctx.fillStyle = FIELD;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = LINE;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + w - 56, y + h - 56, 20, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,107,44,0.35)";
    ctx.fill();
    let cy = y + 128;
    const answering = u >= T.answer;
    if (!answering) {
      // 你：一句话交代任务
      const ask = askTyped(u);
      if (ask) cy += bubble(ctx, ask, x + w - 20, cy, w - 70, { mine: true }) + 22;
      if (u >= T.tidy) {
        text(ctx, "AI", x + 24, cy + 30, { size: 24, weight: 800, color: HOT, align: "left" });
        AI_DONE.forEach((line, k) => {
          const at = doneAt(k);
          if (u < at) return;
          const p = easeBack(clamp((u - at) / 0.25, 0, 1));
          const ly = cy + k * 78;
          ctx.save();
          ctx.globalAlpha *= clamp(p, 0, 1);
          rr(ctx, x + 64, ly, w - 84, 64, 12);
          ctx.fillStyle = CARD_BG;
          ctx.fill();
          check(ctx, x + 96, ly + 32, 18);
          text(ctx, line, x + 126, ly + 33, { size: 28, weight: 700, align: "left", maxW: w - 160 });
          ctx.restore();
        });
      } else if (u >= T.tidy - 0.6) {
        const dots = ".".repeat(1 + (Math.floor(u * 6) % 3));
        text(ctx, `AI 正在读话术${dots}`, x + 24, cy + 30, { size: 26, weight: 600, color: MUTED, align: "left" });
      }
    } else {
      // 顾客问 → AI 从话术精灵调出那一句
      cy += bubble(ctx, `顾客：${BUYER_Q}`, x + 20, cy, w - 70, { mine: false, size: 34 }) + 22;
      const pull = T.answer + 0.9;
      if (u >= T.answer + 0.4 && u < pull + 0.4) {
        const dots = ".".repeat(1 + (Math.floor(u * 6) % 3));
        text(ctx, `AI 在话术精灵里找${dots}`, x + w - 20, cy + 30, { size: 26, weight: 600, color: MUTED, align: "right" });
      }
      if (u >= pull + 0.4) {
        const p = easeBack(clamp((u - pull - 0.4) / 0.3, 0, 1));
        ctx.save();
        ctx.globalAlpha *= clamp(p, 0, 1);
        text(ctx, "调用：团队·售后｜售后 › 退货运费", x + w - 20, cy + 16, { size: 20, weight: 600, color: DIM, align: "right" });
        bubble(ctx, AFTER_ROWS[0].text, x + w - 20, cy + 40, w - 70, { mine: true, size: 32 });
        ctx.restore();
      }
    }
  }

  function aiRows(u) {
    // 三条老话术被 AI 依次润色（闪一下 + 角标），两条新增的从右边滑进来
    const opt = doneAt(0);
    const add = doneAt(1);
    const rows = AFTER_ROWS.slice(0, 3).map((r, i) => {
      const at = opt + i * 0.12;
      return { ...r, tag: u >= at ? "AI 优化" : "", flash: u >= at ? 1 - sm(at, at + 0.7, u) : 0 };
    });
    AI_ROWS.forEach((r, i) => {
      const at = add + i * 0.2;
      rows.push({ ...r, tag: "新增", enter: sm(at, at + 0.35, u, easeOut), flash: u >= at ? 1 - sm(at + 0.2, at + 1, u) : 0 });
    });
    if (u >= T.answer + 0.9) rows[0].hot = true;
    return rows;
  }

  function sceneAI(ctx, u) {
    const a = win(u, T.ai, T.share + CUT, CUT);
    if (a <= 0) return;
    const cam = camAt(CAMS.ai, u);
    ctx.save();
    ctx.globalAlpha = a;
    applyCam(ctx, cam);
    applyFit(ctx, FIT);
    // AI 卡从左边进，话术精灵从右边进、吸上
    const inA = easeBack(clamp((u - T.ai) / 0.4, 0, 1));
    ctx.save();
    ctx.translate((1 - inA) * -260, 0);
    ctx.globalAlpha *= clamp(inA, 0, 1);
    ctx.translate(CARD.x, CARD.y);
    ctx.scale(CARD.k, CARD.k);
    ctx.translate(-CARD.x, -CARD.y);
    chatCard(ctx, u);
    ctx.restore();
    const dock = T.ai + 0.35;
    const dx = (1 - sm(T.ai + 0.1, dock, u, easeOut)) * 460;
    ctx.save();
    ctx.globalAlpha *= sm(T.ai + 0.1, T.ai + 0.25, u);
    stripPanel(ctx, DOCK.x + dx, { set: 1, setName: "售后", chips: SET_CHIPS[1], chip: 0, sec: "退货", rows: aiRows(u), snap: u >= dock ? 1 - sm(0, 0.5, u - dock) : 0 });
    ctx.restore();
    // 连接线：AI 助手 ⇄ 话术精灵，横着，有数据在上面跑
    const from = { x: CARD.x + CARD.w * CARD.k, y: DOCK.y + 430 };
    const to = { x: DOCK.x, y: DOCK.y + 430 };
    const line = sm(T.ai + 0.4, T.ai + 0.8, u);
    ctx.save();
    ctx.setLineDash([12, 10]);
    ctx.lineDashOffset = -u * 60;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.lineWidth = 6;
    ctx.strokeStyle = ACCENT;
    ctx.globalAlpha *= line;
    ctx.stroke();
    ctx.restore();
    const busyWrite = u >= T.tidy && u < doneAt(2) + 0.6;
    const busyRead = u >= T.answer + 0.6 && u < T.answer + 1.5;
    if (busyWrite || busyRead) {
      for (let d = 0; d < 3; d++) {
        const t = (u * 2.4 + d / 3) % 1;
        const xx = busyWrite ? lerp(from.x, to.x, t) : lerp(to.x, from.x, t);
        ctx.beginPath();
        ctx.arc(xx, from.y, 9, 0, Math.PI * 2);
        ctx.fillStyle = ACCENT;
        ctx.fill();
      }
    }
    ctx.save();
    ctx.globalAlpha *= line;
    ctx.font = `800 22px ${SANS}`;
    const lw = ctx.measureText("连接 AI").width + 28;
    const lx = (from.x + to.x) / 2;
    rr(ctx, lx - lw / 2, from.y - 62, lw, 40, 20);
    ctx.fillStyle = PLATE;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ACCENT;
    ctx.stroke();
    text(ctx, "连接 AI", lx, from.y - 41, { size: 22, weight: 800, color: HOT });
    ctx.restore();
    ctx.restore();
  }

  // ---------- ⑧ 25.6–28s：人和 AI 共用一套话术 ----------
  function sceneShare(ctx, u, opts) {
    const a = sm(T.share, T.share + CUT, u) * (1 - sm(T.value - 0.1, T.value + 0.2, u)); // 关系图快切进来
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    const { hub, left, right, note } = SHARE;
    const p = sm(T.share, T.share + 0.5, u, easeOut);
    [left, right].forEach((n) => {
      // 线从人 / AI 身边出发，走到话术精灵那张卡的边上（卡后画，盖住线头）
      const from = { x: n.x + n.dx, y: n.y + n.dy };
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(lerp(from.x, hub.x, p), lerp(from.y, hub.y, p));
      ctx.lineWidth = 6;
      ctx.strokeStyle = ACCENT;
      ctx.stroke();
    });
    person(ctx, left.x, left.y, 230, FG);
    text(ctx, "你", left.x, left.y + 210, { size: 56, weight: 800 });
    robot(ctx, right.x, right.y, 260, ACCENT);
    text(ctx, "AI 助手", right.x, right.y + 210, { size: 56, weight: 800, color: HOT });
    const hp = easeBack(clamp((u - T.share - 0.3) / 0.35, 0, 1));
    ctx.save();
    ctx.translate(hub.x, hub.y);
    ctx.scale(hp, hp);
    rr(ctx, -300, -130, 600, 260, 28);
    ctx.fillStyle = P.frame;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = ACCENT;
    ctx.stroke();
    drawLogo(ctx, opts, -170, 0, 150);
    text(ctx, "话术精灵", 50, -28, { size: 72, weight: 900, color: P.ink });
    text(ctx, "同一套话术", 50, 54, { size: 44, weight: 700, color: "#c2410c" });
    ctx.restore();
    glow(ctx, hub.x, hub.y, 500, "rgba(255,107,44,0.7)", 0.25 * hp);
    text(ctx, "删除、导入，仍要你在客户端点头批准", hub.x, note, { size: 40, weight: 600, color: MUTED, alpha: sm(T.share + 0.8, T.share + 1.1, u) });
    ctx.restore();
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
    // 落定前一句小字把两点不同收一下
    const sub = win(u, T.value + 0.4, T.end, 0.25);
    if (sub > 0) {
      ctx.save();
      ctx.globalAlpha = sub;
      segs(ctx, marked(SUM, MUTED), W / 2, 1180, { size: 56, weight: 700, align: "center" });
      ctx.restore();
    }
  }

  // ---------- ⑨ 30–34.2s：片尾——话术精灵 + 作者账号 ----------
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
      ctx.translate(W / 2, 1130);
      ctx.scale(p, p);
      rr(ctx, -360, -90, 720, 180, 90);
      ctx.fillStyle = ACCENT;
      ctx.fill();
      // 账号一个字一个字敲出来
      const n = clamp(Math.floor((u - T.end - 1.3) / 0.08), 0, WECHAT.length);
      segs(ctx, [{ t: WECHAT.slice(0, n), color: ON_ACCENT }, { t: WECHAT.slice(n), color: "rgba(0,0,0,0)" }], 0, 4, { size: 88, weight: 800, align: "center", font: SANS });
      ctx.restore();
      glow(ctx, W / 2, 1130, 520, "rgba(255,107,44,0.7)", 0.2 * w2);
    }
  }

  // ---------- 版式：同一批场景，竖版与宽屏各有一套位置和镜头 ----------
  const WIDE_MQ = "(min-width: 768px)";
  const WD = { w: 1600, h: 900 };
  const FEATHER = 56; // 竖版羽化宽度（片子坐标）
  const FEATHER_W = 40; // 宽屏羽化宽度
  const applyFit = (ctx, f) => {
    ctx.translate(f.x, f.y);
    ctx.scale(f.k, f.k);
  };
  // 宽屏里「工作台 / AI 卡 + 话术精灵」按竖版同一把尺画好，再整体缩到 fit.k；工作台和 AI 卡横向放宽
  const WF = { x: 182, y: 16, k: 0.65 };
  const wp = (x, y) => ({ x: WF.x + x * WF.k, y: WF.y + y * WF.k });
  const WV = (u, z = 1) => ({ u, x: WD.w / 2, y: 380, z });
  const W_DOCK = (u, y = 400, z = 1.8) => ({ u, ...wp(1490 + DOCK_W / 2 - 120, y), z });
  const W_CARD = (u) => ({ u, ...wp(560, 470), z: 1.18 });
  const LAYOUTS = {
    portrait: {
      eye: { x: W / 2, y: H / 2 },
      old: OLD_P,
      fit: { x: 0, y: 0, k: 1 },
      bench: { x: 24, y: 640, w: 620, h: 1060 },
      dock: { x: 644, y: 640, w: DOCK_W, h: 1060 },
      card: { x: 24, y: 640, w: 500, h: 1060, k: 1 },
      turnFit: { x: 0, y: 0, k: 1 },
      turn2: { cx: W / 2, badge: 300, l1: 470, l2: 590, who: 1080, name: 1330, sub: 1560, gap: 240, k: 1, sk: 1 },
      share: { hub: { x: W / 2, y: 1380 }, left: { x: 250, y: 860, dx: 0, dy: 260 }, right: { x: 830, y: 860, dx: 0, dy: 260 }, note: 1700 },
      counter: { size: 64, cx: W / 2, cy: 1790 },
      cams: { old: CAM_OLD_P, press: CAM_PRESS_P, ai: CAM_AI_P },
    },
    wide: {
      eye: { x: WD.w / 2, y: 380 },
      old: OLD_W,
      fit: WF,
      bench: { x: 0, y: 0, w: 1490, h: 1060 },
      dock: { x: 1490, y: 0, w: DOCK_W, h: 1060 },
      card: { x: 0, y: 0, w: 820, h: 707, k: 1.5 },
      turnFit: { x: WD.w / 2 - (W / 2) * 0.62, y: -100, k: 0.62 },
      turn2: { cx: WD.w / 2, badge: 100, l1: 196, l2: 292, who: 530, name: 700, sub: 810, gap: 230, k: 0.72, sk: 0.84 },
      share: { hub: { x: WD.w / 2, y: 340 }, left: { x: 270, y: 300, dx: 130, dy: 40 }, right: { x: 1330, y: 300, dx: -150, dy: 40 }, note: 590 },
      counter: { size: 44, right: WD.w - 132, cy: 808 }, // 右下角留给舞台的两颗小按钮
      cams: {
        old: [
          WV(T.search - 0.3),
          { u: T.search + 0.1, x: WD.w / 2, y: 350, z: 1.08 },
          { u: T.found - 0.1, x: WD.w / 2, y: 350, z: 1.08 },
          { u: T.found + 0.3, x: WD.w / 2, y: 400, z: 1.2 },
        ],
        press: [WV(T.press, 0.96), WV(T.press + 0.35), W_DOCK(T.key - 0.05, 260, 2.1), W_DOCK(T.key + 1.0, 260, 2.1), W_DOCK(13.5, 480, 1.35)],
        ai: [
          WV(T.ai, 0.96),
          WV(T.ai + 0.4),
          W_CARD(T.ai + 0.75),
          W_CARD(T.tidy + 0.25),
          WV(T.tidy + 0.5),
          WV(T.tidy + 0.95),
          W_DOCK(T.tidy + 1.25, 640, 1.65), // 两条新增滑进来
          W_DOCK(T.tidy + 1.8, 640, 1.65),
          WV(T.tidy + 2.2),
          WV(T.answer - 0.1),
          W_CARD(T.answer + 0.2),
          W_CARD(T.answer + 0.6),
          WV(T.answer + 0.85),
        ],
      },
    },
  };
  let EYE, OLD, FIT, BENCH, DOCK, CARD, TURN_FIT, TURN2, SHARE, COUNTER, CAMS;
  function useLayout(key) {
    ({ eye: EYE, old: OLD, fit: FIT, bench: BENCH, dock: DOCK, card: CARD, turnFit: TURN_FIT, turn2: TURN2, share: SHARE, counter: COUNTER, cams: CAMS } = LAYOUTS[key]);
  }
  useLayout("portrait");

  function render(ctx, u, s, opts) {
    sceneOld(ctx, u);
    sceneHook(ctx, u);
    sceneTurn(ctx, u, opts);
    scenePress(ctx, u);
    sceneTurn2(ctx, u);
    sceneAI(ctx, u);
    sceneShare(ctx, u, opts);
    captions(ctx, u, s);
    counter(ctx, u);
    slogan(ctx, u);
    sceneEnd(ctx, u, opts);
    impact(ctx, u, T.turn, { strength: 0.7, y: 860 });
    impact(ctx, u, T.value, { strength: 1, y: 880 });
  }

  // 「节约时间，快速高效率」：一整行砸在正中，片尾缩到「话术精灵」下面
  function wideSlogan(ctx, u) {
    if (u < T.value) return;
    const land = sm(T.value, T.value + 0.22, u, easeOut);
    const settle = sm(T.end, T.end + 0.8, u);
    const s = lerp(lerp(1.6, 1, land), 0.5, settle);
    ctx.save();
    ctx.globalAlpha = land;
    ctx.translate(WD.w / 2, lerp(EYE.y, 500, settle));
    ctx.scale(s, s);
    segs(ctx, [{ t: "节约时间，", color: HOT }, { t: "快速高效率", color: FG }], 0, 0, { size: 128, weight: 900, align: "center" });
    ctx.restore();
    const sub = win(u, T.value + 0.4, T.end, 0.25);
    if (sub > 0) {
      ctx.save();
      ctx.globalAlpha = sub;
      segs(ctx, marked(SUM, MUTED), WD.w / 2, EYE.y + 140, { size: 48, weight: 700, align: "center" });
      ctx.restore();
    }
    if (u < T.end + 0.4) glow(ctx, WD.w / 2, EYE.y, 640, "rgba(255,107,44,0.8)", 0.35 * land * (1 - settle));
  }

  function wideEnd(ctx, u, opts) {
    const a = sm(T.end, T.end + 0.6, u);
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    drawLogo(ctx, opts, WD.w / 2, 170 + Math.sin(u * 2.2) * 5, 150);
    text(ctx, "话术精灵", WD.w / 2, 336, { size: 96, weight: 900 });
    text(ctx, "SoftTalk", WD.w / 2, 418, { size: 38, weight: 600, color: MUTED, font: MONO });
    ctx.restore();
    const w2 = sm(T.end + 0.8, T.end + 1.3, u, easeOut);
    if (w2 > 0) {
      ctx.save();
      ctx.globalAlpha = w2;
      const p = easeBack(clamp((u - T.end - 1.0) / 0.4, 0, 1));
      ctx.translate(WD.w / 2, 680);
      ctx.scale(p, p);
      rr(ctx, -300, -72, 600, 144, 72);
      ctx.fillStyle = ACCENT;
      ctx.fill();
      const n = clamp(Math.floor((u - T.end - 1.3) / 0.08), 0, WECHAT.length);
      segs(ctx, [{ t: WECHAT.slice(0, n), color: ON_ACCENT }, { t: WECHAT.slice(n), color: "rgba(0,0,0,0)" }], 0, 4, { size: 72, weight: 800, align: "center" });
      ctx.restore();
      glow(ctx, WD.w / 2, 680, 460, "rgba(255,107,44,0.7)", 0.2 * w2);
    }
  }

  function renderWide(ctx, u, opts) {
    sceneOld(ctx, u);
    sceneTurn(ctx, u, opts);
    scenePress(ctx, u);
    sceneTurn2(ctx, u);
    sceneAI(ctx, u);
    sceneShare(ctx, u, opts);
    wideSlogan(ctx, u);
    wideEnd(ctx, u, opts);
    impact(ctx, u, T.turn, { strength: 0.7, x: EYE.x, y: EYE.y });
    impact(ctx, u, T.value, { strength: 1, x: EYE.x, y: EYE.y });
  }

  // ---------- 无框舞台：同 why-film.js，离屏画一层、四边羽化、按网站主题取色 ----------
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
  const wideQuery = globalThis.matchMedia ? globalThis.matchMedia(WIDE_MQ) : null;
  function stageFrame(width) {
    const wide = wideQuery ? wideQuery.matches : width >= 768;
    return wide ? { key: "wide", ...WD } : { key: "portrait", w: W, h: H };
  }

  // s 是舞台时间（0–BASE），按 PACE 换成剧本秒再画；ctx 已经按设计坐标缩放好
  function drawStage(ctx, s, key, opts) {
    const su = scriptAt(s);
    const k = ctx.getTransform().a; // 设计坐标 → 画布像素
    use(themeNow());
    useLayout(key);
    if (key === "portrait") {
      const img = feathered(Math.round(W * k), Math.round(H * k), FEATHER * k, (g) => {
        g.setTransform(k, 0, 0, k, 0, 0);
        render(g, su, s, opts);
      });
      ctx.drawImage(img, 0, 0, W, H);
      return;
    }
    const img = feathered(Math.round(WD.w * k), Math.round(WD.h * k), FEATHER_W * k, (g) => {
      g.setTransform(k, 0, 0, k, 0, 0);
      renderWide(g, su, opts);
      g.setTransform(k, 0, 0, k, 0, 0);
      eraseStrip(g, su);
    });
    ctx.drawImage(img, 0, 0, WD.w, WD.h);
    wideCaptions(ctx, s);
    counter(ctx, su);
  }

  // ---------- 挂载：diff.html 走无框舞台（assets/js/film-stage.js） ----------
  function mount(root) {
    const opts = { logo: new Image() };
    opts.logo.src = root.dataset.logo || "assets/logo.png";
    const film = window.mountFilm(root, {
      clock: "stage",
      base: BASE,
      stage: {
        frame: stageFrame,
        draw: (ctx, s, key) => drawStage(ctx, s, key, opts),
        fade: { in: 0.45, out: 0.7 },
        still: stageAt(T.end - 0.4), // 系统要求减少动效时停在这一帧：口号和两点不同的小结
        label: `循环动画「话术软件，有什么不同？」（无声）：话术上千条，找一句翻半天？普通话术软件把所有话术挤在一套里，找一句话术得一个个分类点过去，点了 ${HUNT.length} 下才找到。话术精灵不一样：第一，默认 30 套话术分开存，还能再加，按数字 1 直接切到售后那一套，分类少，一眼就找到。第二，普通话术软件只能人用，话术精灵还能和本机 AI 助手一起用：跟 AI 说一句，它就在话术精灵里优化、新增、整理话术；顾客问什么，AI 从话术精灵里调话术来答；删除和导入仍要你在客户端批准。人和 AI 共用一套话术。节约时间，快速高效率。作者微信 ${WECHAT}。`,
        classes: { canvas: "why-stage-canvas", controls: "why-stage-controls", button: "why-stage-btn" },
      },
    });
    // 小精灵图加载好了再画一次
    opts.logo.addEventListener("load", () => film.refresh());
    root.diffFilm = film;
  }

  // Node 测试（tests/diff-stage.test.mjs）不挂页面，只取节奏与字幕时刻来量
  if (typeof document === "undefined") {
    globalThis.__diffFilm = { BASE, START, SCRIPT, T, clicks: HUNT.length, scriptAt, stageAt, CAP_FADE, captions: { portrait: CAPTIONS, wide: WIDE_CAPTIONS } };
    return;
  }
  document.querySelectorAll("[data-diff-film]").forEach(mount);
})();
