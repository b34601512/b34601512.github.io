// 客服经验分享第一期「补运费登记案例」（freight.html）：无框舞台（film-stage.js），整页 Canvas 现画，没有视频文件，也没有声音。
// 剧本是 GitHub issue #4 的原文，屏幕上的对白、话术、旁白一字不改照抄（见下面的 L 与 V1–V6）；issue #16 砍掉的段落，字也一并删掉了。
// 画面是剧本时间 u 的函数：拖到哪一秒都能还原同一帧；时间线在加载时由 build() 按剧本顺序排出来，两种版式共用。
//
// 版式（issue #33）：桌面 16:9（LAYOUTS.wide）照真电脑摆——完整的商家工作台（会话列表、聊天、订单栏）在左，话术精灵磁吸在它右边，
// 镜头不推近，字幕、章节、好评数都在底下那一条；手机 9:16（LAYOUTS.portrait）镜头跟着操作推近、拉远，字幕叠在上下两头（后面的画面擦淡，不压黑）。
// 画布透明、四边羽化，颜色跟着 <html data-theme> 走；平台窗口是它自己的颜色，夜里被台灯照暖；话术精灵用 client-panel.js 的画布版。
// 整片没有「整屏只有字」的画面（issue #16）：能演的不说；灯泡只是叠在画面上的提示，不停下来等。
(() => {
  const SANS = '"MiSans", "HarmonyOS Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif';
  const MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace';
  const ACCENT = "#ff6b2c";
  // 画面自己的字和牌子：白纸 / 台灯夜读两套，名字成对
  const PALETTES = {
    light: { fg: "#2a1a12", muted: "#5c483b", hot: "#e2511a", surface: "#fffdf8", line: "rgba(42,26,18,0.3)", glow: 0.55 },
    dark: { fg: "#f1e3cb", muted: "#d0bda1", hot: "#ff8a4e", surface: "#30241a", line: "#7d654d", glow: 0.8 },
  };
  let THEME, FG, MUTED, HOT, SURFACE, LINE, GLOW, P;
  const PANEL = () => globalThis.ClientPanel;
  function useTheme(theme) {
    THEME = theme;
    ({ fg: FG, muted: MUTED, hot: HOT, surface: SURFACE, line: LINE, glow: GLOW } = PALETTES[theme]);
    P = PANEL().PAINT_COLORS[theme]; // 话术精灵自己的那一套
  }
  const HEART = "💗";
  const PINK = "#ff4d8d";
  // 聊天窗：默认是微信样子（issue #8）——自己发的气泡是微信绿 + 深字、发送键是微信绿；
  // 原来的品牌橙会和「灵机一动」的橙色底撞成一片，橙色只留给话术精灵自己的动作（灯泡、双击、贴入闪光）
  const C = { bg: "#ededed", head: "#f7f7f7", line: "#e3e3e3", in: "#ffffff", inFg: "#1a1a1a", sub: "#8a8a8a", note: "#a54626" };
  // 平台聊天窗（issue #11）：照真实的商家工作台画——京东咚咚、千牛（天猫）、拼多多商家版、抖店飞鸽（assets/js/platform-chat.js），
  // 顶栏店铺页签、左侧导航、聊天头、工具栏、发送键、底边贴着的话术精灵吸附栏；平台名与标志一律不画，客服一眼认得出就够了。
  // 竖屏放不下完整工作台，只留店铺页签、导航、聊天区；宽屏画全（会话列表、订单栏），见 LAYOUTS 的 shell。
  // 窗口按「原生像素 ×2」画（PLAT_K），聊天栏（消息区 + 输入区）是 lay.chat 那块矩形，导航栏与顶栏围着它往外画。
  const PLATFORMS = ["jd", "tm", "pdd", "dy"];
  const PLAT_K = 2;
  const PLAT_SHOPS = [{}, {}, {}]; // 顶栏上开着的几家店
  const skin = (plat) => globalThis.PlatformChat.SKINS[plat];
  // 聊天头 41（原生）＝ 82；拼多多聊天头下面还有一条红色的售后义务提醒
  const msgTop = (plat) => 82 + (plat === "pdd" ? 60 : 0);
  // 输入框里第一行字的位置：拼多多输入框上面多一条服务用语提醒
  const inputTextY = (plat) => 58 + (plat === "pdd" ? 44 : 0);
  // 一窗接一窗的第一位顾客：先说一句、发运费截图 → 单击纸飞机 → 回一句真满意的话（不是「好的」和表情那种模板回复）
  const FIRST = { plat: "dy", who: "顾客 · 晴天", ask: "运费补了，截图给你", back: "第一次遇到讲这么明白的客服，好评！" };

  // ---------- 剧本原文（issue #4，一字不改） ----------
  const L = {
    // 开场钩子（issue #5）：第一帧就在画面上，客服一眼认出是不是自己的事；题目（title）从头到尾挂在顶上（issue #16）
    hook: ["补运费，你还在", "一句一句", "问顾客？"],
    title: "补运费登记案例",
    intro: "分享客服工作中遇到的问题，我是如何解决这些问题的",
    h1: "一开始，没有话术的时候",
    c1: "那你们收到货后给我退运费",
    a1: "提供下收款方式",
    a2: "收款人姓名是？",
    wait1: "这时候客户可能也没时间回复",
    a3: "麻烦提供下运费支付的截图",
    wait2: "又过了很长时间后",
    one: "亲，麻烦提供下收款方式和姓名+运费支付后截图，我这边登记给财务安排打款哦~",
    h3: "后面用了话术精灵",
    bulb3: "客服突然有灵感了",
    h4: "然后没有话术精灵的时候",
    ok: "好的",
    bulb: "灵机一动",
    attitude: "（其实客户想要知道我们的态度。）",
    h5: "然后从此发送这个话术后",
    thanks: "好的谢谢",
    montage: "通过话术精灵一次性双击话术，然后就把客户的问题解决了。",
    value: "话术管理，就用话术精灵",
    valueSub: "支持跨平台、跨店铺使用。",
    wechat: "luyao2089",
  };
  // 登记之后的六轮：顾客问 → 客服手打 → 灵机一动，新增 / 编辑同一条话术
  // （原文里 Markdown 的行尾两个空格 + 换行就是换行；行中的两个空格照原文保留）
  const V1 = "好的亲，我已经帮您登记好了。";
  const V2 = "好的亲，我已经帮您登记了，请放心不会遗漏的～";
  const V3 = "好的亲，我已经帮您登记了，请放心不会遗漏的～  一般7个工作日左右处理好。";
  const V4 = "好的亲，我已经帮您登记了，请放心不会遗漏的～  后续会有专门的同事统一处理，一般7个工作日左右会返。";
  const V5 = "好的亲，我已经帮您登记了，请放心不会遗漏的～\n后续会有专门的同事统一处理，一般7个工作日左右会返到您余额里哈～";
  const V6 = "好的亲，我已经帮您登记了，请放心不会遗漏的～\n后续会有专门的同事统一处理，一般7个工作日左右会返到您余额里哈～\n辛苦您耐心等候一下，我们会积极跟进的哦！💗";
  const ROUNDS = [
    { ask: "登记好了吗？", reply: "是的", v: V1 },
    { ask: "不会忘记吧？", reply: "不会的亲", v: V2 },
    { ask: "什么时候退？", reply: "7个工作日左右", v: V3 },
    { ask: "我们要这么久？", reply: "亲因为财务是统一打款的", v: V4 },
    { ask: "返到哪里？", reply: "返到您余额里", v: V5 },
    { ask: "能不能快一点？", note: L.attitude, reply: "辛苦您耐心等候一下，我们会积极跟进的哦！", v: V6 },
  ];
  // 最后一版里，每一句对上的是哪一次追问（老王那次发出去的气泡上一次全亮，只做高亮、标序号，不加字）
  const ANSWER_AT = 0.35; // 气泡出来后多久开始亮
  const ANSWER_GAP = 0.07; // 六句之间错开一点点，看得出是六处，但等于一下全亮
  const ANSWERS = ["我已经帮您登记了", "请放心不会遗漏的～", "一般7个工作日左右", "后续会有专门的同事统一处理", "返到您余额里", "辛苦您耐心等候一下，我们会积极跟进的哦！"];
  // 「有的客户是直接发个OK表情，有的是发个好的，有的是发一个爱心，有的是发个拜拜表情，有是的发个飞吻，有是的发个花」
  // issue #8：再多一些看得出是真满意的文字回复，和表情穿插着来
  const REPLIES = [{ text: L.thanks }, { sticker: "ok" }, { text: "一次说清楚，太省心了" }, { sticker: "heart" }, { text: "服务真贴心，好评！" }, { sticker: "bye" }, { text: "这么快就登记好了" }, { sticker: "kiss" }, { text: "讲得很明白，放心了" }, { sticker: "flower" }, { text: "下次还来你家买" }, { text: "好的" }];
  const NAMES = ["小陈", "阿杰", "Lily", "老王", "小美", "大鹏", "安安", "Coco", "阿强", "糖糖", "小鱼", "老李", "木木", "Kiki", "阿峰", "晴天", "小周", "豆豆", "阿May", "大海"];

  // ---------- 数学 ----------
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeBack = (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2);
  const sm = (a, b, u, e = easeIO) => e(clamp((u - a) / (b - a), 0, 1));
  const win = (u, a, b, f = 0.3) => sm(a, a + f, u) * (1 - sm(b - f, b, u));
  // 节奏旋钮（issue #16）：打字快慢、镜头快慢各一个数，老板看片嫌快嫌慢只改这里
  const TYPE_SPEED = 1.8; // 打字速度倍率：每个字的间隔都除以它
  const CAM_SPEED = 1.6; // 镜头速度倍率：剧本里每一拍推拉的时长都除以它（再快也不超过 PAN_MAX / ZOOM_MAX 的限速）
  const rnd = (i) => {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const chars = (s) => Array.from(s);
  const ANSWER_RANGES = ANSWERS.map((s) => [chars(V6.slice(0, V6.indexOf(s))).length, chars(s).length]); // 六句话在 V6 里 里第几个字起、几个字
  // 按时间排好序的数组里找最后一个 at ≤ u 的下标
  function lastAt(list, u) {
    let lo = 0;
    let hi = list.length - 1;
    let ans = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (list[mid].at <= u) {
        ans = mid;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    return ans;
  }
  const clockLabel = (m) => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, "0")}`;

  // ---------- 剧本 → 时间线 ----------
  // 逐字 diff（最长公共子序列）：话术「编辑一下」时按真实的删改顺序动画，而不是整段替换
  function diff(a, b) {
    const n = a.length;
    const m = b.length;
    const dp = Array.from({ length: n + 1 }, () => new Int16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const ops = [];
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) {
        ops.push(["=", a[i++]]);
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) ops.push(["-", a[i++]]);
      else ops.push(["+", b[j++]]);
    }
    while (i < n) ops.push(["-", a[i++]]);
    while (j < m) ops.push(["+", b[j++]]);
    return ops;
  }

  function build() {
    const msgs = [];
    const sessions = [];
    const inputs = {};
    const appKeys = [];
    const cur = [];
    const clicks = [];
    const caps = [];
    const heads = [];
    const bulbs = [];
    const scenes = [];
    const waits = [];
    const keys = [];
    const steps = [];
    const flies = []; // 点话术行贴入（02 单击、05 老王那次双击）：那条话术从话术精灵飞进聊天输入框（看得出是另一个软件把字送过去的）
    const shots = []; // 镜头：每一拍对准什么（target）、几秒推过去（dur）；makeFilm 里换算成取景框
    const turns = []; // 换场：{ from, to }（画法见 pages）
    const m = {}; // 各段的起止时刻
    let t = 0;
    let sess = null;
    let bulbCount = 0;
    const shot = (target, dur = 0.9, at = t) => shots.push({ at, dur: dur / CAM_SPEED, target });

    let app = { rows: [], sel: -1, dialog: null, menu: null, flash: null };
    const appSet = (patch) => {
      app = { ...app, ...patch };
      appKeys.push({ at: t, st: app });
    };
    appSet({});
    const dlg = (patch) => appSet({ dialog: { ...app.dialog, ...patch } });
    const inputSet = (text, o = {}) => inputs[sess].push({ at: t, text, focus: o.focus ?? true, flash: o.flash ?? null });

    const session = (id, who, plat) => {
      sess = id;
      sessions.push({ at: t, id, who, plat });
      inputs[id] = [{ at: t, text: "", focus: false, flash: null }];
    };
    const scene = (mode) => scenes.push({ at: t, mode });
    const head = (text, n) => heads.push({ at: t, text, n });
    const cap = (text, from, to, tone) => caps.push({ from, to, text, tone });
    const readT = (s) => 0.8 + chars(s).length * 0.085;
    const say = (side, text, o = {}) => {
      msgs.push({ s: sess, at: t, side, kind: o.kind || "text", text, note: o.note, bars: o.bars, sticker: o.sticker, answers: o.answers });
      t += o.hold ?? readT(text || "");
    };
    const stamp = (label) => msgs.push({ s: sess, at: t, side: "time", text: label });
    // 客服在聊天输入框里手打
    const typeChat = (text) => {
      let acc = "";
      chars(text).forEach((c, i) => {
        acc += c;
        inputSet(acc);
        t += (0.1 + rnd(i * 3 + t) * 0.06) / TYPE_SPEED;
      });
      t += 0.3;
    };
    const send = (text, hold, o = {}) => {
      keys.push({ at: t, label: "Enter" });
      inputSet("", { focus: false });
      t += 0.12;
      say("out", text, { ...o, hold });
    };
    // 鼠标：ref 是界面上的一个位置（每帧现量，所以窗口在动时也停在目标上）
    const move = (ref, dur = 0.55) => {
      t += dur;
      cur.push({ at: t, dur, ref });
      t += 0.08;
    };
    const hideCursor = () => cur.push({ at: t, dur: 0, ref: null });
    const click = (kind = "l") => {
      const key = cur[cur.length - 1];
      clicks.push({ at: t, key, kind });
      if (kind === "dbl" && typeof key.ref === "string" && key.ref.startsWith("row:")) flies.push({ at: t + 0.12, key });
      t += kind === "dbl" ? 0.35 : 0.22;
    };
    // 「灵机一动」第几次（第二次起标 ×N）。只是叠在画面上的提示（issue #16）：亮 1.5 秒自己消失，不占进度，操作照常往下走
    const bulb = (label) => {
      bulbs.push({ at: t, label, n: label === L.bulb ? ++bulbCount : 1 });
    };
    // 换场（issue #18）：换到不相干的画面（换了一位顾客、一家平台）。旧画面定格在 from，新画面从 to 开始（中间那一下快切被换场盖住）
    const pageTurn = () => {
      turns.push({ from: t, to: t + CUT });
      t += CUT;
    };
    const waitLong = (label, c0, c1, d) => {
      waits.push({ from: t, to: t + d, label, c0, c1 });
      t += d + 0.25;
    };
    // 话术编辑框里打字（一个字一个键）
    const typeField = (field, text) => {
      let acc = app.dialog[field];
      chars(text).forEach((c, i) => {
        acc += c;
        dlg({ [field]: acc, caret: field, ci: chars(acc).length });
        t += (0.065 + rnd(i * 5 + t) * 0.04) / TYPE_SPEED;
      });
      t += 0.25;
    };
    // 「又在刚才的话术编辑了一下」：点到要改的地方，退格删掉旧字，再打新字
    const editBody = (to) => {
      const now = chars(app.dialog.body);
      const ops = diff(now, chars(to));
      let pos = 0;
      let k = 0;
      while (k < ops.length) {
        if (ops[k][0] === "=") {
          pos++;
          k++;
          continue;
        }
        let del = 0;
        const ins = [];
        while (k < ops.length && ops[k][0] !== "=") {
          if (ops[k][0] === "-") del++;
          else ins.push(ops[k][1]);
          k++;
        }
        const end = pos + del;
        move({ dlgIdx: end }, 0.4);
        click();
        dlg({ caret: "body", ci: end });
        t += 0.12;
        for (let d = 0; d < del; d++) {
          now.splice(end - d - 1, 1);
          dlg({ body: now.join(""), ci: end - d - 1 });
          t += 0.06 / TYPE_SPEED;
        }
        let p = pos;
        ins.forEach((c, i) => {
          now.splice(p, 0, c);
          p++;
          dlg({ body: now.join(""), ci: p });
          t += (0.065 + rnd(i * 7 + t) * 0.04) / TYPE_SPEED;
        });
        pos = p;
        t += 0.2;
      }
    };
    const saveDialog = (rows, i, next, hold) => {
      move("dlg:save", 0.45);
      click();
      appSet({ dialog: null, rows, sel: i, flash: { i, at: t } });
      shot(next, 0.9);
      t += hold;
    };

    // ① 一开始，没有话术的时候：问一句、等一阵，一共三轮。
    // 没有片头（issue #16）：第 0 秒镜头已经对准聊天窗，顾客的第一句马上进来；钩子问话同时挂着（m.hook），第一次干等开始时收起来（drawHook）
    scene("solo");
    head(L.h1, "01");
    session("A", "顾客 · 小陈", "tm");
    shot("chat", 0);
    stamp("10:02");
    say("in", L.c1);
    typeChat(L.a1);
    send(L.a1, 1.0);
    say("in", null, { kind: "redact", bars: [[64, 96, 96, 80]], note: "收款方式", hold: 1.4 });
    typeChat(L.a2);
    send(L.a2, 0.7);
    m.hook = [0, t];
    waitLong(L.wait1, 10 * 60 + 4, 11 * 60 + 37, 3.4);
    stamp("11:37");
    say("in", null, { kind: "redact", bars: [[72]], note: "姓名", hold: 1.3 });
    typeChat(L.a3);
    send(L.a3, 0.7);
    waitLong(L.wait2, 11 * 60 + 38, 15 * 60 + 16, 3.4);
    stamp("15:16");
    say("in", null, { kind: "shot", note: "运费截图", hold: 1.4 });

    // ② 后面用了话术精灵：灵感来了 → 新增话术 → 编辑 → 单击 → 发送（issue #16：原来中间那块时间线、话术卡片整屏板子砍掉，
    // 一条话术问齐、顾客一次给齐，靠这一段演出来）。换了一位顾客、一家平台：换场过去
    pageTurn();
    head(L.h3, "02");
    session("B", "顾客 · 阿杰", "jd");
    m.s2 = [t, 0];
    shot("chat", 0);
    t += 0.3;
    say("in", L.c1, { hold: 1.4 });
    bulb(L.bulb3);
    // 话术精灵来了：先退到全景看清「聊天窗在左、话术精灵啪地吸在右边」，再推近它的「＋」（灯泡只是提示，不等它）
    scene("duo");
    shot("wide", 0.8);
    t += 0.6;
    shot("app:plus", 0.9);
    steps.push({ at: t, n: 0 });
    move("plus", 0.7);
    click();
    appSet({ dialog: { mode: "新增话术", title: "", body: "", caret: "title", ci: 0 } });
    shot("dlg:title", 0.8);
    t += 0.3;
    steps.push({ at: t, n: 1 });
    move("dlg:title", 0.4);
    click();
    typeField("title", "补运费登记");
    shot("dlg:body", 0.7);
    move("dlg:body", 0.4);
    click();
    dlg({ caret: "body", ci: 0 });
    typeField("body", L.one);
    saveDialog([{ title: "补运费登记", text: L.one }], 0, "row:0", 0.5);
    steps.push({ at: t, n: 2 });
    move("row:0", 0.6);
    shot("chat", 0.9); // 点下去那一下就开始摇向聊天窗（缓入，头 0.3 秒几乎不动），话术贴进输入框时镜头已经到了
    // 单击一下（issue #16b：全片只留老王那一次两下点）。照旧画一圈点击涟漪、话术卡飞进输入框；
    // 手停在那一行多留 0.13 秒，和原来占的时长一样，看着是有意点的、不是误触
    flies.push({ at: t + 0.12, key: cur[cur.length - 1] });
    click();
    t += 0.13;
    appSet({ sel: 0 });
    inputSet(L.one, { flash: t });
    t += 1.2;
    steps.push({ at: t, n: 3 });
    send(L.one, 1.6);
    say("in", null, { kind: "redact", bars: [[64, 96, 96, 80], [72]], note: "收款方式和姓名", hold: 0.6 });
    say("in", null, { kind: "shot", note: "运费支付后截图", hold: 1.2 });
    steps.push({ at: t, n: 4 });
    m.s2[1] = t;

    // ③ 然后没有话术精灵的时候：顾客一句句追问，客服每回答一次就灵机一动，把答案补进同一条话术。
    // 灯泡只是叠在画面上的提示（issue #16）：亮起来的同时镜头已经往话术精灵走，不停下来等它
    hideCursor();
    pageTurn();
    scene("cut");
    head(L.h4, "03");
    session("C", "顾客 · Lily", "pdd");
    shot("chat", 0);
    t += 0.3;
    say("in", null, { kind: "shot", note: "运费截图", hold: 1.3 });
    typeChat(L.ok);
    send(L.ok, 0.9);
    ROUNDS.forEach((r, i) => {
      say("in", r.ask, { hold: 1.3 });
      if (r.note) {
        cap(r.note, t - 0.9, t + 3.4, "note");
        t += 0.9;
      }
      if (i > 0) {
        move("chat:input", 0.45);
        click();
      }
      typeChat(r.reply);
      send(r.reply, 0.6);
      bulb(L.bulb);
      if (i === 0) {
        scene("duo");
        shot("wide", 0.8);
        t += 0.6;
        shot("app:plus", 0.9);
        move("plus", 0.7);
        click();
        appSet({ dialog: { mode: "新增话术", title: "", body: "", caret: "title", ci: 0 } });
        shot("dlg:title", 0.8);
        t += 0.3;
        move("dlg:title", 0.4);
        click();
        typeField("title", "已登记");
        shot("dlg:body", 0.7);
        move("dlg:body", 0.4);
        click();
        dlg({ caret: "body", ci: 0 });
        typeField("body", r.v);
      } else {
        shot("app:menu", 0.8);
        move("row:1", 0.55);
        click("r");
        appSet({ menu: { row: 1 }, sel: 1 });
        t += 0.1;
        move("menu:edit", 0.3);
        click();
        appSet({ menu: null, dialog: { mode: "编辑话术", title: "已登记", body: ROUNDS[i - 1].v, caret: "body", ci: chars(ROUNDS[i - 1].v).length } });
        shot("dlg:body", 0.7);
        t += 0.15;
        editBody(r.v);
      }
      // 存好以后马上回聊天窗：镜头还在往回走，顾客的下一句已经进来
      saveDialog([app.rows[0], { title: "已登记", text: r.v }], 1, i < ROUNDS.length - 1 ? "chat" : "row:1", 0.5);
    });
    hideCursor();

    // ④ 然后从此发送这个话术后：双击 → 回车 → 顾客一次性「好的谢谢」。
    // 原来的六问对照整屏板子砍掉（issue #16）：发出去的那个气泡上，六句话一次全亮（对上前面六次追问），顾客一次就满意
    t += 0.4; // 第六版存好、那一行闪一下
    pageTurn();
    head(L.h5, "04");
    session("D", "顾客 · 老王", "dy");
    shot("chat", 0);
    t += 0.3;
    say("in", null, { kind: "shot", note: "运费截图", hold: 0.7 });
    shot("row:1", 0.8);
    move("row:1", 0.7);
    shot("chat", 0.9);
    click("dbl");
    // 全片唯一一次双击（issue #16）：「通过话术精灵一次性双击话术……」挂在这一次上，到顾客道谢完
    const capMontage = t;
    appSet({ sel: 1 });
    inputSet(V6, { flash: t });
    t += 1.2;
    send(V6, 2.0, { answers: true });
    say("in", L.thanks, { hold: 1.2 });
    say("in", "一次就说清楚了，你们服务真贴心！", { hold: 1.5 });
    cap(L.montage, capMontage, t);
    // 一窗接一窗也是双击之后直接接上；平台换着来（每个新窗口换一家的工作台），不再把双击演一遍
    shot("wide", 0.8, t - 0.9); // 好评读完前退回全景，接一窗接一窗

    // ⑦ 一窗接一窗（issue #17）：画面上永远只有一个聊天窗、话术精灵吸在它右边，全景不推近。
    // 顾客来了 → 单击话术行左边的纸飞机（粘贴 + 回车，自动发出）→ 顾客道谢 → 这个窗口往下滑、慢慢消失 → 新窗口从上面落下来……
    // 一轮比一轮快，快到最后话术精灵成了一挺机枪（m.gun）：窗口像传送带一样往下飞，纸飞机一发一发打进聊天框；
    // 好评数一路往上跳，钟从下午走到半夜。急停之后最后一位顾客照常一发、道谢，窗口一滑走就进片尾。
    // 一个字都不说（老板：「是意会，不是言传」）。
    const rush = { wins: [], fires: [], coins: [], clock: [], belt: null, base: 86 };
    m.rush = [t, 0];
    const coin = (at, add, id, gun = false) => rush.coins.push({ at, add, id, gun });
    const putIn = (id, at, rep) => msgs.push({ s: id, at, side: "in", kind: rep.text ? "text" : "sticker", text: rep.text || null, sticker: rep.sticker });
    const putOut = (id, at) => msgs.push({ s: id, at, side: "out", kind: "text", text: V6 });
    const putStamp = (id, at, min) => msgs.push({ s: id, at, side: "time", text: clockLabel(min) });
    const newWin = (id, who, plat, at, land) => {
      session(id, who, plat);
      sessions[sessions.length - 1].at = at;
      inputs[id][0].at = at;
      const w = { id, who, plat, enter: at, rest: land, leave: Infinity, gone: Infinity, send: Infinity };
      rush.wins.push(w);
      return w;
    };
    // 单击纸飞机：话术飞进输入框（贴入）→ 回车自动发出（客户端的「纸飞机 = 粘贴 + 回车」，不是双击）
    const fire = (w, fly, gap) => {
      clicks.push({ at: t, key: cur[cur.length - 1], kind: "l" });
      rush.fires.push({ at: t, hit: t + fly, id: w.id, gun: false });
      t += fly;
      inputs[w.id].push({ at: t, text: V6, focus: true, flash: t });
      t += gap;
      inputs[w.id].push({ at: t, text: "", focus: false, flash: null });
      w.send = t;
      putOut(w.id, t);
    };
    // 一窗：越往后越快（每轮的时长乘 0.7）
    const CLOCK = [14 * 60 + 10, 15 * 60 + 5, 16 * 60, 16 * 60 + 50, 17 * 60 + 35, 18 * 60 + 15, 18 * 60 + 50];
    CLOCK.forEach((min, k) => {
      const f = Math.pow(0.7, k);
      const w = k
        ? newWin(`R${k}`, `顾客 · ${NAMES[(k * 7) % NAMES.length]}`, PLATFORMS[(k + 3) % PLATFORMS.length], t, t + Math.max(0.22, 0.8 * f))
        : newWin("R0", FIRST.who, FIRST.plat, t, t + 0.8);
      putStamp(w.id, t, min);
      if (k) msgs.push({ s: w.id, at: t, side: "in", kind: "shot" });
      t = w.rest;
      rush.clock.push({ at: t, min });
      if (!k) {
        say("in", FIRST.ask, { hold: 0.45 });
        say("in", null, { kind: "shot", hold: 0.3 });
        move("plane:1", 0.5);
      } else t += Math.max(0.06, 0.3 * f);
      fire(w, Math.max(0.07, 0.4 * f), Math.max(0.04, 0.18 * f));
      t += Math.max(0.1, 0.5 * f);
      putIn(w.id, t, k ? REPLIES[(k * 5) % REPLIES.length] : { text: FIRST.back });
      coin(t, 1, w.id);
      t += Math.max(0.12, 0.7 * f);
      w.leave = t;
      w.gone = t + Math.max(0.3, 1.3 * f);
      t += (w.gone - w.leave) * (k < 2 ? 0.8 : 0.5);
    });

    // 机枪：N 个窗口挂在一条传送带上往下飞（belt.x(u) 是传送带走了多远），每个窗口经过原位的那一刻正好挨一发
    const N = 26;
    const GUN = 5.2;
    const SP = BENCH_H + 90; // 传送带上相邻两个窗口的间距
    const g0 = t;
    const g1 = t + GUN;
    // 速度：先慢后快一路加速，最后 10% 急刹到零；积分成表，按表查位置与「第 j 个窗口到位」的时刻
    const vel = (p) => (p < 0.9 ? 0.12 + Math.pow(p / 0.9, 1.7) : Math.pow((1 - p) / 0.1, 2) * 1.12);
    const STEPS = 2000;
    const F = new Float64Array(STEPS + 1);
    for (let i = 1; i <= STEPS; i++) F[i] = F[i - 1] + (vel((i - 1) / STEPS) + vel(i / STEPS)) / 2;
    for (let i = 1; i <= STEPS; i++) F[i] /= F[STEPS];
    const pAt = (f) => {
      let i = 1;
      while (i < STEPS && F[i] < f) i++;
      return (i - 1 + (f - F[i - 1]) / (F[i] - F[i - 1] || 1)) / STEPS;
    };
    rush.belt = { from: g0, to: g1, n: N, sp: SP, F, steps: STEPS, base: rush.wins.length };
    m.gun = [g0, g1];
    const gunWins = [];
    for (let j = 0; j < N; j++) {
      const hit = g0 + GUN * pAt((j + 1) / N);
      const id = `G${j}`;
      const who = `顾客 · ${NAMES[(j * 3 + 1) % NAMES.length]}`;
      session(id, who, PLATFORMS[j % PLATFORMS.length]);
      sessions.pop(); // 传送带上的窗口不进 sessions（sessions 是「当前这一个聊天窗」的时间线）；消息与输入框照常按 id 记
      const w = { id, who, plat: PLATFORMS[j % PLATFORMS.length], belt: j, enter: g0, rest: hit, leave: Infinity, gone: Infinity, send: Infinity };
      rush.wins.push(w);
      gunWins.push(w);
      const min = Math.round(lerp(19 * 60 + 10, 23 * 60 + 58, j / (N - 1)));
      putStamp(id, g0 - 1, min);
      msgs.push({ s: id, at: g0 - 1, side: "in", kind: "shot" });
      if (j === N - 1) break; // 最后一位：急停以后照常一发（见下面）
      const fly = 0.05;
      clicks.push({ at: hit - fly, key: cur[cur.length - 1], kind: "l" });
      rush.fires.push({ at: hit - fly, hit, id, gun: true });
      inputs[id].push({ at: hit, text: V6, focus: true, flash: hit });
      inputs[id].push({ at: hit + 0.03, text: "", focus: false, flash: null });
      w.send = hit + 0.03;
      putOut(id, hit + 0.03);
      putIn(id, hit + 0.1, REPLIES[(j * 7 + 2) % REPLIES.length]);
      coin(hit + 0.1, Math.max(1, Math.round(Math.pow(1.27, j))), id, true);
      rush.clock.push({ at: hit, min });
    }
    // 急停：最后一个窗口落定，一口气松下来；还是那一下纸飞机、那一句「好的谢谢」
    const last = gunWins[gunWins.length - 1];
    t = g1 + 0.6;
    rush.clock.push({ at: t, min: 23 * 60 + 58 });
    fire(last, 0.4, 0.18);
    t += 0.55;
    putIn(last.id, t, { text: L.thanks });
    coin(t, 1, last.id);
    rush.clock.push({ at: t, min: 23 * 60 + 59 });
    // issue #24：「好的谢谢」读完 0.45 秒，窗口开始滑走，0.15 秒后直接进片尾（「第二天早上」那段砍掉）
    t += 0.45;
    last.leave = t;
    last.gone = t + 1.3;
    t += 0.15;
    m.rush[1] = t;
    msgs.sort((a, b) => a.at - b.at);

    // ⑧ 片尾：话术精灵 + 标语 + 作者账号（issue #16：「以上这些都是真实案例，真实经验。」那张字卡砍掉）
    scene("end");
    m.end = [t, t + END];
    t += END;

    const base = Math.ceil(t);
    return { base, msgs, sessions, inputs, appKeys, cur, clicks, caps, heads, bulbs, scenes, waits, keys, steps, flies, shots, turns, m, rush };
  }

  // ---------- 文字排版（中文逐字折行；💗 画成一颗心） ----------
  // Node 里（测试）没有画布：按「中文一个字宽、ASCII 半个字宽」量字，只给镜头表排版用
  const NODE_CTX = {
    font: "",
    measureText(c) {
      const size = parseFloat(this.font.split(" ")[1]);
      return { width: c.charCodeAt(0) < 128 ? size * 0.55 : size };
    },
  };
  const KINSOKU = new Set(chars("，。！？、；：～~）」』…,.!?)"));
  const wcache = new Map();
  const lcache = new Map();
  function setFont(ctx, size, weight = 500, font = SANS) {
    ctx.font = `${weight} ${size}px ${font}`;
  }
  function cw(ctx, c, size) {
    if (c === HEART) return size * 1.15;
    const key = ctx.font + c;
    let w = wcache.get(key);
    if (w === undefined) {
      w = ctx.measureText(c).width;
      wcache.set(key, w);
    }
    return w;
  }
  // → { lines: [{ items: [{ c, x, w, i }], w, start, end }], n, w }
  function layout(ctx, str, maxW, size, weight = 500) {
    const key = `${size}|${weight}|${maxW}|${str}`;
    let out = lcache.get(key);
    if (out) return out;
    setFont(ctx, size, weight);
    const cs = chars(str);
    const lines = [];
    let line = { items: [], w: 0, start: 0 };
    cs.forEach((c, i) => {
      if (c === "\n") {
        line.end = i;
        lines.push(line);
        line = { items: [], w: 0, start: i + 1 };
        return;
      }
      const w = cw(ctx, c, size);
      if (line.w + w > maxW && line.items.length && !KINSOKU.has(c)) {
        line.end = i;
        lines.push(line);
        line = { items: [], w: 0, start: i };
      }
      line.items.push({ c, x: line.w, w, i });
      line.w += w;
    });
    line.end = cs.length;
    lines.push(line);
    out = { lines, n: cs.length, w: Math.max(...lines.map((l) => l.w)) };
    if (lcache.size > 5000) lcache.clear();
    lcache.set(key, out);
    return out;
  }
  function heart(ctx, cx, cy, s, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s / 32, s / 32);
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(-26, -4, -16, -24, 0, -12);
    ctx.bezierCurveTo(16, -24, 26, -4, 0, 12);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-8, -10, 4, 2.6, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.fill();
    ctx.restore();
  }
  // 画排好的字；o.hl(i) 返回某个字的底色（高亮用），o.maxLines 超出就在最后一行末尾放省略号
  function drawLayout(ctx, lay, x, y, lh, { size, weight = 500, color, alpha = 1, hl, maxLines = Infinity, skip = 0 } = {}) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    setFont(ctx, size, weight);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const lines = lay.lines.slice(skip, skip + maxLines);
    lines.forEach((line, li) => {
      const yy = y + li * lh + lh / 2;
      if (hl) {
        for (const it of line.items) {
          const bg = hl(it.i);
          if (bg) {
            ctx.fillStyle = bg;
            ctx.fillRect(x + it.x - 1, yy - lh * 0.42, it.w + 2, lh * 0.84);
          }
        }
      }
      let items = line.items;
      const clipped = li === lines.length - 1 && skip + maxLines < lay.lines.length;
      if (clipped) items = items.slice(0, Math.max(0, items.length - 1));
      let run = "";
      let runX = 0;
      const flush = () => {
        if (run) {
          ctx.fillStyle = color;
          ctx.fillText(run, x + runX, yy);
        }
        run = "";
      };
      for (const it of items) {
        if (it.c === HEART) {
          flush();
          heart(ctx, x + it.x + it.w / 2, yy, size * 0.95, PINK);
          continue;
        }
        if (!run) runX = it.x;
        run += it.c;
      }
      flush();
      if (clipped) {
        ctx.fillStyle = color;
        ctx.fillText("…", x + (items.length ? items[items.length - 1].x + items[items.length - 1].w : 0), yy);
      }
    });
    ctx.restore();
  }
  // 光标在第几个字前：返回 { x, y }（相对排版左上角）
  function caretAt(lay, idx, lh) {
    for (let li = 0; li < lay.lines.length; li++) {
      const line = lay.lines[li];
      const next = lay.lines[li + 1];
      if (idx < line.start) continue;
      if (idx > line.end) continue;
      if (idx === line.end && next && next.start === idx) {
        // 自动折行处：光标算在下一行开头
        return { x: 0, y: (li + 1) * lh, li: li + 1 };
      }
      const it = line.items.find((x) => x.i === idx);
      return { x: it ? it.x : line.w, y: li * lh, li };
    }
    const last = lay.lines[lay.lines.length - 1];
    return { x: last.w, y: (lay.lines.length - 1) * lh, li: lay.lines.length - 1 };
  }

  // ---------- 画笔 ----------
  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function text(ctx, str, x, y, { size = 40, weight = 500, color = FG, align = "center", font = SANS, alpha = 1, base = "middle", maxW } = {}) {
    if (alpha <= 0 || !str) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.textAlign = align;
    ctx.textBaseline = base;
    ctx.fillStyle = color;
    ctx.fillText(str, x, y, maxW);
    ctx.restore();
  }
  function glow(ctx, x, y, r, rgb, alpha) {
    if (alpha <= 0 || r <= 0) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${alpha})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // 离屏画布：一页画面一张，半透明的窗口再借一张
  const sheets = {};
  function sheet(name, w, h) {
    const c = (sheets[name] ||= document.createElement("canvas"));
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    const g = c.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    return g;
  }
  function ghost(ctx) {
    const g = sheet("ghost", ctx.canvas.width, ctx.canvas.height);
    g.setTransform(ctx.getTransform());
    return g;
  }
  // 四边羽化：横竖各乘一道渐变，页面上看不到任何矩形边
  function feather(ctx, edge) {
    ctx.save();
    ctx.globalCompositeOperation = "destination-in";
    [[W, ctx.createLinearGradient(0, 0, W, 0)], [H, ctx.createLinearGradient(0, 0, 0, H)]].forEach(([len, grad]) => {
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(edge / len, "#000");
      grad.addColorStop(1 - edge / len, "#000");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    });
    ctx.restore();
  }
  function scaleAt(ctx, x, y, s) {
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.translate(-x, -y);
  }
  // 话术行的小方章：纸飞机指向左边（客户端 _draw_send_icon）
  function plane(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s / 20, s / 20);
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(9, -7);
    ctx.lineTo(5, 0);
    ctx.lineTo(9, 7);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }
  function keycap(ctx, x, y, label, press, alpha) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    setFont(ctx, 30, 700);
    const w = Math.max(84, ctx.measureText(label).width + 44);
    const h = 64;
    const d = 8 * (1 - press);
    rr(ctx, x - w / 2, y - h / 2 + 8, w, h, 12);
    ctx.fillStyle = "#3a1a0b";
    ctx.fill();
    rr(ctx, x - w / 2, y - h / 2 + 8 - d, w, h, 12);
    ctx.fillStyle = press > 0.5 ? ACCENT : "#f2ece6";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(0,0,0,.35)";
    ctx.stroke();
    text(ctx, label, x, y + 8 - d, { size: 30, weight: 700, color: press > 0.5 ? "#fff" : "#1a1714" });
    ctx.restore();
  }

  // 顾客发来的「表情」：全部代码现画，不靠系统表情字体
  function face(ctx) {
    const g = ctx.createRadialGradient(-14, -18, 6, 0, 0, 52);
    g.addColorStop(0, "#ffe27a");
    g.addColorStop(1, "#f7b500");
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#d18f00";
    ctx.stroke();
  }
  function palm(ctx, fingers) {
    ctx.fillStyle = "#ffd25e";
    ctx.strokeStyle = "#c98a00";
    ctx.lineWidth = 2.5;
    rr(ctx, -20, -6, 40, 40, 14);
    ctx.fill();
    ctx.stroke();
    fingers.forEach(([fx, fy, fh, a]) => {
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(a);
      rr(ctx, -6, -fh, 12, fh + 6, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  }
  function sticker(ctx, kind, x, y, size, u) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 100, size / 100);
    if (kind === "heart") {
      const beat = 1 + Math.max(0, Math.sin(u * 7)) * 0.08;
      ctx.scale(beat, beat);
      heart(ctx, 0, 6, 104, "#ff3b5c");
    } else if (kind === "flower") {
      ctx.rotate(u * 0.6);
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i / 6) * Math.PI * 2);
        ctx.beginPath();
        ctx.ellipse(0, -26, 17, 25, 0, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 ? "#ff7aa8" : "#ff5c93";
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fillStyle = "#ffcf3d";
      ctx.fill();
      ctx.fillStyle = "#e09b00";
      for (let i = 0; i < 6; i++) ctx.fillRect(Math.cos(i) * 7 - 1.5, Math.sin(i * 2) * 7 - 1.5, 3, 3);
    } else if (kind === "ok") {
      // 👌：拇指和食指捏成圈，另外三根手指竖起来
      ctx.rotate(-0.15);
      ctx.fillStyle = "#ffd25e";
      ctx.strokeStyle = "#c98a00";
      ctx.lineWidth = 3;
      [[4, -10, 44, -0.18], [18, -6, 40, 0.05], [30, 2, 32, 0.28]].forEach(([fx, fy, fh, a]) => {
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(a);
        rr(ctx, -7, -fh, 14, fh + 8, 7);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      rr(ctx, -16, -12, 52, 54, 20);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-22, -4, 19, 0, Math.PI * 2);
      ctx.lineWidth = 12;
      ctx.strokeStyle = "#c98a00";
      ctx.stroke();
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#ffd25e";
      ctx.stroke();
    } else {
      face(ctx);
      ctx.strokeStyle = "#5b3a00";
      ctx.fillStyle = "#5b3a00";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      if (kind === "kiss") {
        // 飞吻：一只眼眨着、嘟嘴，飞出一颗心
        ctx.beginPath();
        ctx.arc(-16, -8, 7, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(10, -10);
        ctx.lineTo(24, -12);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-4, 14);
        ctx.quadraticCurveTo(8, 18, -2, 22);
        ctx.quadraticCurveTo(8, 26, -4, 30);
        ctx.stroke();
        const f = (u * 0.8) % 1;
        heart(ctx, 30 + f * 30, 10 - f * 50, 30, `rgba(255,59,92,${1 - f * 0.6})`);
      } else {
        // 拜拜：笑脸 + 一只挥动的手
        ctx.beginPath();
        ctx.arc(-15, -8, 7, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(15, -8, 7, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 8, 18, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
        ctx.save();
        ctx.translate(46, 26);
        ctx.rotate(Math.sin(u * 9) * 0.35 - 0.2);
        ctx.scale(0.75, 0.75);
        palm(ctx, [[-14, -4, 26, -0.25], [-4, -6, 32, -0.08], [6, -6, 32, 0.08], [16, -4, 26, 0.25]]);
        ctx.restore();
        ctx.strokeStyle = "rgba(91,58,0,.6)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(46, 20, 44, -1.0, -0.4);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ---------- 场景布局：照真电脑摆——商家工作台在左，话术精灵磁吸在它右边，两个窗口顶边对齐、一样高 ----------
  // 工作台一直不动，话术精灵用到时从右边滑进来「啪」地吸上，不用时滑出画面。
  // 两种版式的工作台一样高，所以时间线（传送带的间距）共用一份。bench 工作台整块窗口，shell 外壳画哪些栏，bubble 气泡最宽多少。
  const LAYOUTS = {
    portrait: { w: 1080, h: 1920, bench: { x: 24, y: 430, w: 620, h: 1060 }, shell: { list: false }, bubble: 370 },
    wide: { w: 2352, h: 1323, bench: { x: 40, y: 24, w: 1840, h: 1060 }, shell: { side: "order", sideW: 200 }, bubble: 620 },
  };
  const BENCH_H = LAYOUTS.wide.bench.h;
  const BAR_H = 24 * PLAT_K; // 工作台底边贴着的话术精灵吸附栏
  let KEY, W, H, BENCH, DOCK, DOCK_OUT, BENCH_OPTS, BUB_MAX, MODES;
  function useLayout(key) {
    if (KEY === key) return;
    KEY = key;
    ({ w: W, h: H, bench: BENCH, shell: BENCH_OPTS, bubble: BUB_MAX } = LAYOUTS[key]);
    DOCK = { x: BENCH.x + BENCH.w, y: BENCH.y, w: 412, h: BENCH.h };
    DOCK_OUT = W - DOCK.x + 40; // 不用时话术精灵在画面右边外面
    // 每种模式：工作台与话术精灵的透明度、缩放，话术精灵离磁吸位还差多少（dx），换过来用多少秒（cut：快切）
    MODES = {
      solo: { chat: { a: 1, s: 1 }, app: { dx: DOCK_OUT, a: 0, s: 1 } },
      duo: { chat: { a: 1, s: 1 }, app: { dx: 0, a: 1, s: 1 } },
      end: { chat: { a: 0, s: 0.96 }, app: { dx: 0, a: 0, s: 0.96 }, cut: true },
      // 换顾客换过来的新画面里话术精灵已经不在（换场盖住了，不用再演一遍滑走）
      cut: { chat: { a: 1, s: 1 }, app: { dx: DOCK_OUT, a: 0, s: 1 }, jump: true },
    };
  }
  const MODE_DUR = 0.45; // 话术精灵滑进 / 滑出的时长
  const HEART_FLY = 0.35; // 顾客道谢 → 一颗心飞到好评数（到了数字才跳）
  const CUT = 0.12; // 快切：换顾客、片尾进出；这一下被换场盖住（TURN），换场的 from / to 按它算
  const TURN = 0.45; // 换场几秒：旧画面往左淡出，新画面从右边淡入
  const END = 4.5; // 片尾几秒：最后一行字出来以后留 1.6 秒看微信号
  const HOOK_H = 230; // 竖屏：开场钩子占画面顶上多高
  const CAP_BOTTOM = 1920 - 90; // 竖屏：字幕底边
  const STRIP = 1100; // 宽屏：工作台下面那一条从哪儿开始（章节、字幕、步骤、钟与好评数都在这里）
  // 聊天栏（消息区 + 输入区）在工作台里的位置：各平台的顶栏、导航栏宽高不一样，按 PlatformChat.dims 量
  function chatRect(plat) {
    const d = globalThis.PlatformChat.dims(plat, BENCH_OPTS);
    return { x: BENCH.x + d.left * PLAT_K, y: BENCH.y + d.top * PLAT_K, w: BENCH.w - (d.left + d.sideW) * PLAT_K, h: BENCH.h - d.top * PLAT_K - BAR_H };
  }

  function makeFilm(key = "portrait") {
    useLayout(key);
    const TL = build();
    const { m } = TL;
    const msgsBy = {};
    TL.msgs.forEach((x) => (msgsBy[x.s] ||= []).push(x));

    function layoutAt(u) {
      const i = Math.max(0, lastAt(TL.scenes, u));
      const now = TL.scenes[i];
      const prev = TL.scenes[Math.max(0, i - 1)];
      const B = MODES[now.mode];
      const k = i === 0 || B.jump ? 1 : sm(now.at, now.at + (B.cut ? CUT : MODE_DUR), u);
      // 吸上时「啪」地过头一点再弹回（easeBack），滑走时干脆利落
      const kx = i === 0 || B.jump ? 1 : B.app.dx < MODES[prev.mode].app.dx ? sm(now.at, now.at + MODE_DUR, u, easeBack) : k;
      const A = MODES[prev.mode];
      const s0 = sessionAt(u);
      const chat = { ...chatRect(s0 ? s0.plat : "tm"), a: lerp(A.chat.a, B.chat.a, k), s: lerp(A.chat.s, B.chat.s, k) };
      const app = { ...DOCK, x: DOCK.x + lerp(A.app.dx, B.app.dx, kx) + recoil(u), a: clamp(lerp(A.app.a, B.app.a, k), 0, 1), s: lerp(A.app.s, B.app.s, k) };
      return { bench: BENCH, chat, app };
    }

    // 机枪的后坐力：每一发把话术精灵往右顶一下，很快弹回（鼠标跟着它走，所以一直按在纸飞机上）
    const gunFires = TL.rush.fires.filter((f) => f.gun);
    function recoil(u) {
      if (u < m.gun[0] - 0.1 || u > m.gun[1] + 0.3) return 0;
      let x = 0;
      for (const f of gunFires) if (u >= f.at && u < f.at + 0.25) x += 11 * Math.exp(-(u - f.at) / 0.045);
      return Math.min(24, x);
    }

    const appAt = (u) => TL.appKeys[Math.max(0, lastAt(TL.appKeys, u))].st;
    const sessionAt = (u) => TL.sessions[lastAt(TL.sessions, u)] || null;
    function inputAt(id, u) {
      const list = TL.inputs[id];
      return list[Math.max(0, lastAt(list, u))];
    }

    // ---------- 话术精灵主界面里的位置 ----------
    // 按 ClientPanel.PAINT 的尺寸量：话术行紧跟在二级分类下面，再是收起的两个分类，最后是「＋」（新增话术）
    const CLOSED = ["退换货", "催退款"];
    function listLayout(r, st) {
      const { rowY, rowH } = PANEL().PAINT;
      const rows = st.rows.map((row, i) => ({ y: r.y + rowY + i * rowH, row, i }));
      return { rows, plus: { x: r.x + r.w / 2, y: r.y + rowY + rows.length * rowH + 8 + CLOSED.length * 50 + 30 } };
    }
    // 话术行左边那只纸飞机（单击 = 粘贴 + 回车，直接发出）
    function planeAt(lay, u, i = 1) {
      const row = listLayout(lay.app, appAt(u)).rows[i];
      return { x: lay.app.x + 28, y: row ? row.y + 28 : lay.app.y + 400 };
    }
    // 窄长条里的对话框：和主界面一样宽（左右各留 16），正文框够高，最长的第 6 版话术也不用滚动
    const dialogRect = (r) => {
      const d = { x: r.x + 16, y: r.y + 120, w: r.w - 32, h: 880 };
      d.title = { x: d.x + 20, y: d.y + 112, w: d.w - 40, h: 58 };
      d.body = { x: d.x + 20, y: d.y + 222, w: d.w - 40, h: 540 };
      d.save = { x: d.x + d.w - 20 - 150, y: d.y + d.h - 84, w: 150, h: 58 };
      d.cancel = { x: d.save.x - 20 - 130, y: d.save.y, w: 130, h: 58 };
      return d;
    };
    // 右键菜单：三项和客户端一样，编辑在最下面
    const MENU = { items: ["发送到输入框（双击）", "直接发送（粘贴+回车）", "编辑话术"], dx: 12, dy: 12, w: 244, h: 44 };
    const BODY_SIZE = 27;
    const BODY_LH = 40;
    function resolveRef(ctx, key, lay, u) {
      const ref = key.ref;
      const r = lay.app;
      if (ref === "chat:input") return { x: lay.chat.x + lay.chat.w * 0.45, y: lay.chat.y + lay.chat.h - 120 };
      if (ref === "plus") return listLayout(r, appAt(u)).plus;
      if (ref === "plane:1") return planeAt(lay, u);
      if (typeof ref === "string" && ref.startsWith("row:")) {
        const row = listLayout(r, appAt(u)).rows[Number(ref.slice(4))];
        return row ? { x: r.x + 150, y: row.y + 28 } : { x: r.x + r.w / 2, y: r.y + 400 };
      }
      const d = dialogRect(r);
      if (ref === "dlg:title") return { x: d.title.x + d.title.w * 0.6, y: d.title.y + d.title.h / 2 };
      if (ref === "dlg:body") return { x: d.body.x + d.body.w * 0.6, y: d.body.y + 60 };
      if (ref === "dlg:save") return { x: d.save.x + d.save.w / 2, y: d.save.y + d.save.h / 2 };
      if (ref === "menu:edit") {
        const p = resolveRef(ctx, { ref: `row:${appAt(u).menu?.row ?? 1}` }, lay, u);
        return { x: p.x + 110, y: p.y + MENU.dy + 6 + MENU.h * 2.5 };
      }
      if (ref && typeof ref.dlgIdx === "number") {
        // 话术正文里第 n 个字的位置：按鼠标落点那一刻的正文量
        const st = appAt(key.at - 0.001);
        const body = st.dialog ? st.dialog.body : "";
        const tl = layout(ctx, body, d.body.w - 36, BODY_SIZE);
        const c = caretAt(tl, ref.dlgIdx, BODY_LH);
        return { x: d.body.x + 18 + c.x + 4, y: d.body.y + 14 + c.y + BODY_LH / 2 + 6 };
      }
      return { x: W / 2, y: H / 2 };
    }
    // 鼠标位置：从上一个落点平滑移到这一个；ref 为 null 表示藏起来
    function cursorAt(ctx, lay, u) {
      let k = -1; // 正在走（或已经走完）的那一段
      for (let j = 0; j < TL.cur.length; j++) {
        if (TL.cur[j].at - TL.cur[j].dur <= u) k = j;
        else break;
      }
      if (k < 0) return null;
      const key = TL.cur[k];
      if (!key.ref) return null;
      const to = resolveRef(ctx, key, lay, u);
      const prev = TL.cur[k - 1];
      if (u >= key.at || !prev || !prev.ref) {
        const a = prev && prev.ref ? 1 : sm(key.at - key.dur, key.at, u);
        return { ...to, a };
      }
      const from = resolveRef(ctx, prev, lay, u);
      const e = sm(key.at - key.dur, key.at, u);
      return { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e) - Math.sin(e * Math.PI) * 30, a: 1 };
    }

    // ---------- 镜头（issue #5：手机上看，整屏的字太小，要推近、拉远；issue #9 起画布是竖屏，取景框也是 9:16） ----------
    // 剧本里每一拍写「对准什么」（TL.shots 的 target），这里换算成取景框，得到一张 { at, dur, from, focus } 的镜头表：
    // 从上一拍停下（或正在走）的位置，用 dur 秒缓入缓出推到 focus，然后停住。取景框比例恒为 9:16（= 画布）、永远在画布里面，
    // 所以不会露出画布外的空白；focus 一定包住它对准的东西（fit 只会放大取景框，不会切掉目标）。
    // 聊天窗那一拍（"chat"）跟着对话走：只有新消息、输入框、等待钟、回车键帽要出框时才挪，挪的距离最小。
    const Z_CHAT = W / (BENCH.w + 30); // 工作台推近到左右刚好放下：≈ 1.66 倍，气泡 28px ≈ 46px（画面宽 1080）
    const HEAD_FOR = 3.5; // 章节标题显示几秒
    const BAND_TOP = 220; // 画面上：章节标题 / 步骤条占的那一条（画布像素）
    const HEAD_DROP = HOOK_H - 20; // 竖屏：钩子挂着时，章节标题往下让开这么多
    const BAND_BOT = 400; // 字幕占的那一块（竖屏字幕会折成两三行）
    const hookOn = (a, b) => m.hook[0] < b && m.hook[1] > a;
    // 画面顶上被占掉多高（画布像素）：钩子、章节标题，或第二段的步骤条
    const topBand = (a, b) => {
      const head = TL.heads.some((h) => h.at < b && h.at + HEAD_FOR > a) || (TL.steps.length > 0 && TL.steps[0].at - 0.4 < b && m.s2[1] + 0.4 > a);
      if (hookOn(a, b)) return head ? BAND_TOP + HEAD_DROP : HOOK_H + 20;
      return head ? BAND_TOP : 40;
    };
    const capOn = (a, b) => TL.caps.some((c) => c.from < b && c.to > a);
    // 包住 T、至少推近到 z 倍的最小取景框（比例同画布），以 T 为中心，推到画布边上就贴边
    function fit(T, z) {
      const w = Math.min(W, Math.max(W / z, T.w, (T.h * W) / H));
      const h = (w * H) / W;
      return { x: clamp(T.x + T.w / 2 - w / 2, 0, W - w), y: clamp(T.y + T.h / 2 - h / 2, 0, H - h), w, h };
    }
    const WIDE = { x: 0, y: 0, w: W, h: H };
    // 镜头走得多快：中心每秒最多走 PAN_MAX 画面像素、倍数每秒最多变 ZOOM_MAX（对数），按缓动的峰值速度算；
    // 剧本写的 dur 不够就拉长（宁可慢一点到位，也不甩镜头）
    const PAN_MAX = 2800;
    const ZOOM_MAX = 0.9;
    const camEase = (k) => (1 - Math.cos(Math.PI * k)) / 2; // 峰值速度 = 平均的 π/2 倍
    function calmDur(a, b, dur) {
      const za = W / a.w;
      const zb = W / b.w;
      const dist = Math.hypot(b.x + b.w / 2 - a.x - a.w / 2, b.y + b.h / 2 - a.y - a.h / 2) * Math.max(za, zb);
      const need = (Math.PI / 2) * Math.max(dist / PAN_MAX, Math.abs(Math.log(zb / za)) / ZOOM_MAX);
      return Math.max(dur, need);
    }
    // 镜头对准的东西（设计坐标）；at 是镜头到位的时刻，按那时的布局量
    function shotTarget(target, at) {
      const lay = layoutAt(at);
      const r = lay.app;
      const st = appAt(at);
      const ll = listLayout(r, st);
      const d = dialogRect(r);
      switch (target) {
        case "wide":
          return { T: WIDE, z: 1 };
        case "app:plus":
          return { T: { x: r.x + 16, y: r.y + 176, w: r.w - 32, h: ll.plus.y + 30 - (r.y + 176) }, z: 2.2 };
        case "app:menu": {
          const row = ll.rows[1];
          return { T: { x: r.x + 16, y: row.y, w: r.w - 32, h: 210 }, z: 2.3 };
        }
        case "dlg:title":
          return { T: { x: d.x, y: d.y, w: d.w, h: 300 }, z: 2.2 };
        case "dlg:body":
          return { T: { x: d.x, y: d.body.y - 34, w: d.w, h: d.save.y + d.save.h + 16 - (d.body.y - 34) }, z: 2.2 };
        default: {
          const row = target.startsWith("row:") && ll.rows[Number(target.slice(4))];
          if (row) return { T: { x: r.x + 16, y: row.y, w: r.w - 32, h: 56 }, z: 2.3 };
          throw new Error(`未知镜头 ${target}`);
        }
      }
    }
    // 聊天窗第 u 秒（按已经落定的位置算）要看清的几段竖向范围：最新一条消息、输入框里的字、等待钟、回车键帽
    function chatNeed(ctx, lay, sid, u) {
      const r = lay.chat;
      const inp = inputAt(sid, u);
      const plat = TL.sessions.find((x) => x.id === sid).plat;
      const iy = r.y + r.h - inputHeight(ctx, r, inp, plat);
      const top = r.y + msgTop(plat);
      const list = (msgsBy[sid] || []).filter((x) => x.at <= u);
      const hs = list.map((x) => msgHeight(ctx, x) + 18);
      const total = 16 + hs.reduce((a, b) => a + b, 0);
      const offset = Math.max(0, total - (iy - top) + 10);
      const spans = [];
      if (list.length) {
        const y = top - offset + total - hs[hs.length - 1];
        spans.push([y - 6, y + hs[hs.length - 1] - 12]);
      }
      if (inp.text) {
        const n = Math.min(5, layout(ctx, inp.text, r.w - 56, 26).lines.length);
        spans.push([iy + inputTextY(plat) - 8, iy + inputTextY(plat) + 8 + n * 36]);
      }
      if (TL.waits.some((w) => u >= w.from - 0.1 && u <= w.to)) {
        const cy = top + (iy - top) / 2 - 10;
        spans.push([cy - 165, cy + 215]);
      }
      if (TL.keys.some((k) => u >= k.at - 0.5 && u <= k.at + 0.15)) spans.push([r.y + r.h - 160, r.y + r.h - 84]); // 按下之前；按下以后看的是发出去的气泡
      if (!spans.length) spans.push([top, top + 120]);
      return [Math.min(...spans.map((x) => x[0])), Math.max(...spans.map((x) => x[1]))];
    }
    function chatBeats(ctx, s, until, out) {
      const arrive = s.at + s.dur;
      const sid = sessionAt(arrive).id;
      const r = layoutAt(arrive).chat;
      const w = W / Z_CHAT;
      const h = (w * H) / W;
      const x = clamp(BENCH.x + BENCH.w / 2 - w / 2, 0, W - w); // 左右以整个工作台为准（导航栏也在画面里）
      let y = null;
      let aim = null; // 这一拍要看清的那一段（交给镜头表核对用）
      let cut = 0; // 放不下、只好让出去的高度（设计像素）
      const frame = (e) => {
        let [a, b] = chatNeed(ctx, layoutAt(e + 0.35), sid, e + 0.35);
        const top = topBand(e + 0.5, e + 1.2) / Z_CHAT; // 半秒内就收起的标题不让位
        const bot = capOn(e, e + 1.2) ? BAND_BOT / Z_CHAT : 0;
        const room = h - top - bot;
        cut = Math.max(0, b - a - room);
        if (cut) a = b - room; // 放不下就保住下面（输入框、回车）
        aim = { x: r.x, y: a, w: r.w, h: b - a };
        if (y === null) y = r.y - (top || 20); // 一开场先带上聊天窗标题栏（谁在说话），放不下再往下挪
        if (a < y + top) y = a - top;
        if (b > y + h - bot) y = b - h + bot;
        y = clamp(y, 0, H - h);
      };
      frame(arrive);
      out.push({ at: s.at, dur: s.dur, focus: { x, y, w, h }, target: "chat", aim, cut });
      const events = new Set();
      (msgsBy[sid] || []).forEach((m) => events.add(m.at));
      TL.inputs[sid].forEach((k, i, list) => k.text && !(list[i - 1] && list[i - 1].text) && events.add(k.at));
      TL.waits.forEach((wt) => events.add(wt.from));
      TL.keys.forEach((k) => events.add(k.at - 0.4));
      [...events]
        .filter((e) => e > arrive && e < until - 0.3)
        .sort((a, b) => a - b)
        .forEach((e) => {
          const before = y;
          frame(e);
          if (Math.abs(y - before) <= 1) {
            const last = out[out.length - 1];
            if (cut > last.cut) last.cut = cut;
            return;
          }
          // 离上一次挪不到 0.8 秒：并进上一次（一口气挪到位），不连着挪两下
          const last = out[out.length - 1];
          if (e - 0.15 - last.at < 0.8) {
            last.focus = { x, y, w, h };
            last.aim = aim;
            last.cut = Math.max(last.cut, cut);
            last.dur = Math.max(last.dur, e + 0.45 - last.at);
          } else out.push({ at: e - 0.15, dur: 0.6, focus: { x, y, w, h }, target: "chat", aim, cut });
        });
    }
    // 两个取景框之间：倍数按对数插（推近拉远的速度均匀），中心按直线插，再贴回画布里面
    function mixRect(a, b, k) {
      if (k <= 0) return a;
      if (k >= 1) return b;
      const z = Math.exp(lerp(Math.log(W / a.w), Math.log(W / b.w), k));
      const w = W / z;
      const h = (w * H) / W;
      const cx = lerp(a.x + a.w / 2, b.x + b.w / 2, k);
      const cy = lerp(a.y + a.h / 2, b.y + b.h / 2, k);
      return { x: clamp(cx - w / 2, 0, W - w), y: clamp(cy - h / 2, 0, H - h), w, h };
    }
    const beatAt = (b, u) => mixRect(b.from, b.focus, b.dur > 0 ? camEase(clamp((u - b.at) / b.dur, 0, 1)) : 1);
    let track = null;
    function cameraTrack() {
      if (track) return track;
      const ctx = typeof document === "undefined" ? NODE_CTX : document.createElement("canvas").getContext("2d");
      const out = [];
      TL.shots.forEach((s, i) => {
        const until = i + 1 < TL.shots.length ? TL.shots[i + 1].at : TL.base;
        if (s.target === "chat") return chatBeats(ctx, s, until, out);
        const { T, z } = shotTarget(s.target, s.at + s.dur);
        out.push({ at: s.at, dur: s.dur, focus: fit(T, z), target: s.target, aim: T });
      });
      out.sort((a, b) => a.at - b.at);
      out.forEach((b, i) => {
        b.from = i ? beatAt(out[i - 1], b.at) : b.focus;
        if (b.dur > 0) b.dur = calmDur(b.from, b.focus, b.dur);
      });
      track = out;
      return track;
    }
    // 竖屏跟着镜头表走；宽屏不推近，只有左右：话术精灵不在时工作台摆在正中，它滑进来时一起让到左边
    function camera(u) {
      if (key === "wide") {
        const { app } = layoutAt(u);
        const out = clamp((app.x - recoil(u) - DOCK.x) / DOCK_OUT, 0, 1);
        return { ...WIDE, x: -out * (W / 2 - BENCH.x - BENCH.w / 2) };
      }
      const list = cameraTrack();
      return beatAt(list[Math.max(0, lastAt(list, u))], u);
    }

    // ---------- 聊天窗 ----------
    const BUB = 28;
    const BUB_LH = 40;
    function msgHeight(ctx, x) {
      const noteH = x.note ? 34 : 0;
      if (x.side === "time") return 44;
      if (x.kind === "text") {
        const lay = layout(ctx, x.text, BUB_MAX, BUB);
        return Math.max(56, lay.lines.length * BUB_LH + 24) + noteH;
      }
      if (x.kind === "redact") return x.bars.length * 40 + 24 + noteH;
      if (x.kind === "shot") return 248 + noteH;
      return 130;
    }
    // 头像：照工作台的样子是剪影（顾客）和店铺头像（自己），不写字
    function avatar(ctx, x, y, label, own, sk) {
      globalThis.PlatformChat.face(ctx, x, y, 52, { shape: sk.avatar, bg: own ? sk.accent : "#c9b8a8" });
    }
    function drawMsg(ctx, r, x, y, e, nick, u, sk) {
      const own = x.side === "out";
      if (x.side === "time") {
        text(ctx, x.text, r.x + r.w / 2, y + 22, { size: 20, color: C.sub, font: MONO, alpha: e });
        return;
      }
      const left = r.x + 22;
      const right = r.x + r.w - 22;
      ctx.save();
      ctx.globalAlpha *= clamp(e * 1.6, 0, 1);
      const pop = 0.85 + 0.15 * easeBack(clamp(e, 0, 1));
      scaleAt(ctx, own ? right : left, y + 20, pop);
      avatar(ctx, own ? right - 52 : left, y, own ? "我" : chars(nick)[0], own, sk);
      const bx0 = own ? right - 52 - 14 : left + 52 + 14;
      let bw = 0;
      let bh = 0;
      if (x.kind === "text") {
        const lay = layout(ctx, x.text, BUB_MAX, BUB);
        bw = lay.w + 36;
        bh = Math.max(56, lay.lines.length * BUB_LH + 24);
        const bx = own ? bx0 - bw : bx0;
        rr(ctx, bx, y, bw, bh, 10);
        ctx.fillStyle = own ? sk.own : sk.in;
        ctx.fill();
        if (!own && sk.inLine !== sk.msgBg) {
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = sk.inLine;
          ctx.stroke();
        }
        if (own && sk.read) text(ctx, "已读", bx - 12, y + bh - 14, { size: 19, color: "#a0a6ae", align: "right" });
        const ty = y + 12 + (bh - 24 - lay.lines.length * BUB_LH) / 2;
        const lit = x.answers ? (k) => sm(x.at + ANSWER_AT + k * ANSWER_GAP, x.at + ANSWER_AT + k * ANSWER_GAP + 0.2, u) : null;
        const hl = lit
          ? (i) => {
              const k = ANSWER_RANGES.findIndex(([s, len]) => i >= s && i < s + len);
              return k >= 0 && lit(k) > 0 ? `rgba(255,190,0,${0.5 * lit(k)})` : null;
            }
          : undefined;
        drawLayout(ctx, lay, bx + 18, ty, BUB_LH, { size: BUB, color: C.inFg, hl });
        // 六句话各标一个序号（对上前面顾客的六次追问），标在那句话开头的左上角
        if (lit) {
          ANSWER_RANGES.forEach(([s], k) => {
            const on = lit(k);
            if (on <= 0) return;
            const c = caretAt(lay, s, BUB_LH);
            const cx = bx + 18 + c.x - 2;
            const cy = ty + c.y;
            ctx.beginPath();
            ctx.arc(cx, cy, 11 * easeBack(clamp(on, 0, 1)), 0, Math.PI * 2);
            ctx.fillStyle = ACCENT;
            ctx.fill();
            text(ctx, String(k + 1), cx, cy + 1, { size: 16, weight: 800, color: "#fff", font: MONO, alpha: clamp(on, 0, 1) });
          });
        }
      } else if (x.kind === "redact") {
        // 顾客给的收款方式 / 姓名：打码显示，不编造具体内容
        bw = Math.max(...x.bars.map((row) => row.reduce((s, w) => s + w + 12, 0))) + 24;
        bh = x.bars.length * 40 + 24;
        const bx = own ? bx0 - bw : bx0;
        rr(ctx, bx, y, bw, bh, 10);
        ctx.fillStyle = sk.in;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = C.line;
        ctx.stroke();
        x.bars.forEach((row, ri) => {
          let xx = bx + 18;
          row.forEach((w) => {
            rr(ctx, xx, y + 18 + ri * 40, w, 24, 5);
            ctx.fillStyle = "#3b3633";
            ctx.fill();
            xx += w + 12;
          });
        });
      } else if (x.kind === "shot") {
        // 运费支付截图：一张代码画的小票（金额、单号全部打码）
        bw = 170;
        bh = 248;
        const bx = bx0;
        rr(ctx, bx, y, bw, bh, 10);
        ctx.fillStyle = "#fafafa";
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "#d4d4d4";
        ctx.stroke();
        ctx.fillStyle = "#e8eef8";
        ctx.fillRect(bx + 1, y + 1, bw - 2, 34);
        ctx.beginPath();
        ctx.arc(bx + bw / 2, y + 86, 26, 0, Math.PI * 2);
        ctx.fillStyle = "#4c8dff";
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(bx + bw / 2 - 12, y + 86);
        ctx.lineTo(bx + bw / 2 - 3, y + 96);
        ctx.lineTo(bx + bw / 2 + 13, y + 76);
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.stroke();
        text(ctx, "¥", bx + bw / 2 - 34, y + 142, { size: 26, weight: 700, color: "#222" });
        rr(ctx, bx + bw / 2 - 18, y + 130, 60, 24, 5);
        ctx.fillStyle = "#3b3633";
        ctx.fill();
        [178, 200, 222].forEach((yy, i) => {
          ctx.fillStyle = "#d9d9d9";
          ctx.fillRect(bx + 18, y + yy, bw - 36 - i * 18, 8);
        });
      } else if (x.kind === "sticker") {
        sticker(ctx, x.sticker, bx0 + 60, y + 62, 110, u);
      }
      ctx.restore();
      if (x.note) {
        const bx = own ? bx0 - bw : bx0;
        text(ctx, `↑ ${x.note}`, bx + 4, y + bh + 18, { size: 21, weight: 600, color: C.note, align: "left", alpha: clamp((e - 0.5) * 2, 0, 1) });
      }
    }
    function inputHeight(ctx, r, inp, plat) {
      const lay = layout(ctx, inp.text || " ", r.w - 56, 26);
      return inputTextY(plat) + 2 + clamp(lay.lines.length, 2, 5) * 36 + 84;
    }
    function drawChat(ctx, lay, u) {
      const r = lay.chat;
      if (r.a <= 0.01) return;
      const s = sessionAt(u);
      if (!s) return;
      const prevS = TL.sessions[TL.sessions.indexOf(s) - 1];
      const hop = prevS && prevS.plat !== s.plat ? 0.96 + 0.04 * sm(s.at, s.at + 0.3, u, easeOut) : 1; // 换平台：窗口轻轻弹一下
      const kIdx = lastAt(TL.keys, u);
      const press = kIdx >= 0 ? win(u, TL.keys[kIdx].at - 0.02, TL.keys[kIdx].at + 0.25, 0.06) : 0;
      drawSession(ctx, r, s, u, r.a, r.s * hop, press);
    }
    // 一个聊天窗（工作台外壳 + 消息 + 输入框）：r 是聊天栏的位置，s 是哪位顾客（id / who / plat / at）
    // 半透明的窗口先整个画在另一张画布上再贴过来：不然外壳、灯光、气泡一层层透出来
    function drawSession(ctx, r, s, u, alpha, scale, press) {
      if (alpha <= 0.01) return;
      if (alpha < 0.995) {
        const g = ghost(ctx);
        drawSession(g, r, s, u, 1, scale, press);
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha *= alpha;
        ctx.drawImage(g.canvas, 0, 0);
        ctx.restore();
        return;
      }
      const nick = s.who.split(" · ")[1];
      const sk = skin(s.plat);
      ctx.save();
      scaleAt(ctx, r.x + r.w / 2, r.y + r.h / 2, scale);
      const swap = sm(s.at, s.at + 0.35, u);
      const inp = inputAt(s.id, u);
      const ih = inputHeight(ctx, r, inp, s.plat);
      const iy = r.y + r.h - ih;
      // 平台工作台：聊天栏就是 r，导航栏、会话列表、顶栏围着它往外画；第一段还没用话术精灵，底边没有吸附栏
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.scale(PLAT_K, PLAT_K);
      const shell = globalThis.PlatformChat.draw(ctx, s.plat, { x: 0, y: 0, w: r.w / PLAT_K, h: r.h / PLAT_K }, {
        ...BENCH_OPTS, customer: nick, headH: 41, inputH: ih / PLAT_K, typing: !!inp.text, press,
        shops: PLAT_SHOPS, active: 0, bar: s.id !== "A", frame: LINE,
      });
      ctx.restore();
      // 消息区
      const top = r.y + msgTop(s.plat);
      const viewH = iy - top;
      const list = (msgsBy[s.id] || []).filter((x) => x.at <= u);
      let total = 16;
      const hs = list.map((x) => {
        const h = msgHeight(ctx, x) + 18;
        total += h * easeOut(clamp((u - x.at) / 0.3, 0, 1));
        return h;
      });
      const offset = Math.max(0, total - viewH + 10);
      ctx.save();
      ctx.beginPath();
      ctx.rect(r.x, top, r.w, viewH);
      ctx.clip();
      let y = top + 16 - offset;
      list.forEach((x, i) => {
        const e = clamp((u - x.at) / 0.3, 0, 1);
        if (y + hs[i] > top - 40 && y < iy + 40) drawMsg(ctx, r, x, y, e * swap, nick, u, sk);
        y += hs[i] * easeOut(e);
      });
      drawWait(ctx, r, top, viewH, u);
      ctx.restore();
      // 输入区：话术贴进来那一下闪一下
      if (inp.flash !== null) {
        const f = 1 - clamp((u - inp.flash) / 0.8, 0, 1);
        if (f > 0) {
          ctx.fillStyle = `rgba(255,107,44,${0.16 * f})`;
          ctx.fillRect(r.x, iy, r.w, ih);
        }
      }
      const ty = iy + inputTextY(s.plat);
      const tl = layout(ctx, inp.text || "", r.w - 56, 26);
      const show = Math.min(5, tl.lines.length);
      drawLayout(ctx, tl, r.x + 28, ty, 36, { size: 26, color: "#1a1a1a", skip: tl.lines.length - show, maxLines: show });
      if (inp.focus && Math.floor(u * 2.2) % 2 === 0) {
        const c = caretAt(tl, tl.n, 36);
        ctx.fillStyle = "#1a1a1a";
        ctx.fillRect(r.x + 28 + c.x + 2, ty + (c.li - (tl.lines.length - show)) * 36 + 5, 2.5, 27);
      }
      // 夜里：平台窗口整个被台灯照暖
      if (THEME === "dark") {
        const { x, y: wy, w, h } = shell.win;
        ctx.translate(r.x, r.y);
        ctx.scale(PLAT_K, PLAT_K);
        rr(ctx, x, wy, w, h + (s.id !== "A" ? BAR_H / PLAT_K : 0), 4);
        ctx.clip();
        globalThis.PlatformChat.lamplight(ctx, { x, y: wy, w, h: h + BAR_H / PLAT_K });
      }
      ctx.restore();
    }
    // 漫长的等待：消息区压暗，钟飞快地转，时间一路往上跳
    function drawWait(ctx, r, top, viewH, u) {
      const w = TL.waits.find((x) => u >= x.from && u <= x.to + 0.3);
      if (!w) return;
      const a = win(u, w.from, w.to + 0.3, 0.3);
      const p = sm(w.from + 0.3, w.to - 0.3, u);
      const mins = lerp(w.c0, w.c1, p);
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.fillStyle = "rgba(20,16,14,0.72)";
      ctx.fillRect(r.x, top, r.w, viewH);
      const cx = r.x + r.w / 2;
      const cy = top + viewH / 2 - 10;
      ctx.beginPath();
      ctx.arc(cx, cy, 92, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = ACCENT;
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        ctx.fillStyle = "#3b3633";
        ctx.fillRect(cx + Math.cos(ang) * 76 - 3, cy + Math.sin(ang) * 76 - 3, 6, 6);
      }
      const hand = (ang, len, wdt) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang - Math.PI / 2) * len, cy + Math.sin(ang - Math.PI / 2) * len);
        ctx.lineWidth = wdt;
        ctx.lineCap = "round";
        ctx.strokeStyle = "#1a1714";
        ctx.stroke();
      };
      hand(((mins / 60) % 12) * (Math.PI / 6), 44, 8);
      hand((mins % 60) * (Math.PI / 30), 66, 5);
      text(ctx, w.label, cx, cy - 140, { size: 32, weight: 700, color: "#f5f5f5" });
      text(ctx, clockLabel(mins), cx, cy + 140, { size: 52, weight: 700, color: "#ff9a5c", font: MONO });
      // 三个「……」轮流跳
      for (let i = 0; i < 3; i++) {
        const b = Math.max(0, Math.sin(u * 6 - i * 0.8));
        ctx.beginPath();
        ctx.arc(cx - 24 + i * 24, cy + 200 - b * 8, 6, 0, Math.PI * 2);
        ctx.fillStyle = "#b8b8b8";
        ctx.fill();
      }
      ctx.restore();
    }

    // ---------- 话术精灵主界面：client-panel.js 的画布版，这里只加「＋」、右键菜单和编辑窗 ----------
    function drawApp(ctx, lay, u, cursor) {
      const r = lay.app;
      if (r.a <= 0.01) return;
      const st = appAt(u);
      const over = (x, y, w, h) => !!cursor && cursor.x > x && cursor.x < x + w && cursor.y > y && cursor.y < y + h;
      const ll = listLayout(r, st);
      const docked = TL.scenes[Math.max(0, lastAt(TL.scenes, u))];
      const busy = st.menu || st.dialog;
      ctx.save();
      ctx.globalAlpha *= r.a;
      scaleAt(ctx, r.x + r.w / 2, r.y + r.h / 2, r.s);
      PANEL().paint(ctx, THEME, r, {
        set: 0,
        chips: ["售前", "售后", "物流"],
        chip: 1,
        section: "补运费",
        closed: CLOSED,
        rows: ll.rows.map(({ y, row, i }) => ({
          title: row.title,
          text: row.text.replace(/\n/g, " "),
          selected: st.sel === i,
          hover: !busy && over(r.x, y, r.w, PANEL().PAINT.rowH),
          flash: st.flash && st.flash.i === i ? 1 - clamp((u - st.flash.at) / 1.2, 0, 1) : 0,
        })),
        snap: docked.mode === "duo" ? 1 - clamp((u - docked.at - MODE_DUR) / 0.6, 0, 1) : 0,
      });
      // ＋：新增话术
      ctx.beginPath();
      ctx.arc(ll.plus.x, ll.plus.y, 17, 0, Math.PI * 2);
      ctx.fillStyle = P.paper;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = P.ink;
      ctx.stroke();
      ctx.fillStyle = P.ink;
      ctx.fillRect(ll.plus.x - 8, ll.plus.y - 1.2, 16, 2.4);
      ctx.fillRect(ll.plus.x - 1.2, ll.plus.y - 8, 2.4, 16);
      // 小精灵的家在右下角
      if (logo.complete && logo.naturalWidth) ctx.drawImage(logo, r.x + r.w - 48, r.y + r.h - 56, 32, 36);
      if (st.menu) {
        const p = resolveRef(ctx, { ref: `row:${st.menu.row}` }, lay, u);
        const x = p.x + MENU.dx;
        const y = p.y + MENU.dy;
        PANEL().inkBox(ctx, x, y, MENU.w, MENU.items.length * MENU.h + 12, { fill: P.paper, stroke: P.ink });
        MENU.items.forEach((label, i) => {
          const iy = y + 6 + i * MENU.h;
          if (over(x, iy, MENU.w, MENU.h)) {
            ctx.fillStyle = P.peach;
            ctx.fillRect(x + 4, iy, MENU.w - 8, MENU.h);
          }
          text(ctx, label, x + 16, iy + MENU.h / 2 + 1, { size: 20, color: P.ink, align: "left" });
        });
      }
      if (st.dialog) drawDialog(ctx, r, st.dialog, u, over);
      ctx.restore();
    }
    // 新增 / 编辑话术的窗口：问句一行、答案多行、保存
    function drawDialog(ctx, r, dg, u, over) {
      const d = dialogRect(r);
      const box = PANEL().inkBox;
      ctx.save();
      ctx.globalAlpha *= 0.72;
      ctx.fillStyle = P.frame;
      ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8);
      ctx.restore();
      box(ctx, d.x, d.y, d.w, d.h, { fill: P.paper, stroke: P.ink, line: 2.6, r: 12 });
      text(ctx, dg.mode, d.x + 20, d.y + 44, { size: 28, weight: 800, color: P.ink, align: "left" });
      text(ctx, "×", d.x + d.w - 30, d.y + 42, { size: 34, color: P.muted });
      text(ctx, "问句", d.x + 20, d.y + 94, { size: 21, color: P.muted, align: "left" });
      text(ctx, "答案", d.x + 20, d.y + 204, { size: 21, color: P.muted, align: "left" });
      const blink = Math.floor(u * 2.4) % 2 === 0;
      [["title", d.title], ["body", d.body]].forEach(([field, b]) => {
        const on = dg.caret === field;
        box(ctx, b.x, b.y, b.w, b.h, { fill: P.frame, stroke: on ? P.cloud : P.sep, line: on ? 2.6 : 1.5 });
      });
      const tl = layout(ctx, dg.title, d.title.w - 36, 26, 700);
      drawLayout(ctx, tl, d.title.x + 18, d.title.y + 9, 40, { size: 26, weight: 700, color: P.title });
      if (dg.caret === "title" && blink) {
        const c = caretAt(tl, dg.ci, 40);
        ctx.fillStyle = P.ink;
        ctx.fillRect(d.title.x + 18 + c.x + 1, d.title.y + 15, 2.5, 28);
      }
      const bl = layout(ctx, dg.body, d.body.w - 36, BODY_SIZE);
      drawLayout(ctx, bl, d.body.x + 18, d.body.y + 14, BODY_LH, { size: BODY_SIZE, color: P.ink });
      if (dg.caret === "body" && blink) {
        const c = caretAt(bl, dg.ci, BODY_LH);
        ctx.fillStyle = P.ink;
        ctx.fillRect(d.body.x + 18 + c.x + 1, d.body.y + 14 + c.y + 6, 2.5, 28);
      }
      box(ctx, d.cancel.x, d.cancel.y, d.cancel.w, d.cancel.h, { fill: P.paper, stroke: P.sep });
      text(ctx, "取消", d.cancel.x + d.cancel.w / 2, d.cancel.y + 30, { size: 23, color: P.ink });
      box(ctx, d.save.x, d.save.y, d.save.w, d.save.h, { fill: P.fill, stroke: P.ink, line: over(d.save.x, d.save.y, d.save.w, d.save.h) ? 3.4 : 2 });
      text(ctx, "保存", d.save.x + d.save.w / 2, d.save.y + 30, { size: 24, weight: 800, color: P.onFill });
    }

    // 鼠标箭头 + 点击涟漪
    function drawCursor(ctx, lay, u, cur) {
      for (const c of TL.clicks) {
        const k = u - c.at;
        if (k < 0 || k > 0.6) continue;
        const p = resolveRef(ctx, c.key, lay, c.at);
        const rings = c.kind === "dbl" ? [0, 0.12] : [0];
        rings.forEach((d) => {
          const kk = k - d;
          if (kk < 0 || kk > 0.45) return;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 10 + kk * 90, 0, Math.PI * 2);
          ctx.lineWidth = 4;
          ctx.strokeStyle = `rgba(255,107,44,${1 - kk / 0.45})`;
          ctx.stroke();
        });
        if (c.kind !== "l") {
          text(ctx, c.kind === "dbl" ? "双击" : "右键", p.x + 34, p.y - 30, { size: 26, weight: 800, color: ACCENT, align: "left", alpha: win(u, c.at, c.at + 0.6, 0.1) });
        }
      }
      if (!cur || cur.a <= 0) return;
      const down = TL.clicks.some((c) => u >= c.at && u < c.at + 0.1) ? 0.9 : 1;
      ctx.save();
      ctx.globalAlpha *= cur.a;
      ctx.translate(cur.x, cur.y);
      ctx.scale(1.5 * down, 1.5 * down);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 24);
      ctx.lineTo(6, 18);
      ctx.lineTo(10.5, 27);
      ctx.lineTo(14, 25.5);
      ctx.lineTo(9.6, 16.8);
      ctx.lineTo(17.4, 16.8);
      ctx.closePath();
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "#111";
      ctx.stroke();
      ctx.restore();
    }

    // 话术行贴入：一张话术小卡从话术精灵那一行飞进聊天输入框（字不用看清，看得出是话术精灵把话术送过去的）
    function drawFlies(ctx, lay, u) {
      for (const f of TL.flies) {
        const k = (u - f.at) / 0.5;
        if (k < 0 || k > 1) continue;
        const from = resolveRef(ctx, f.key, lay, f.at);
        const to = { x: lay.chat.x + 230, y: lay.chat.y + lay.chat.h - 150 };
        const e = easeIO(k);
        const x = lerp(from.x, to.x, e);
        const y = lerp(from.y, to.y, e) - Math.sin(e * Math.PI) * 90;
        const st = appAt(f.at);
        const row = st.rows[Number(f.key.ref.slice(4))];
        ctx.save();
        ctx.globalAlpha *= clamp(k * 6, 0, 1) * (1 - sm(0.8, 1, k));
        scaleAt(ctx, x, y, lerp(1, 0.75, e));
        rr(ctx, x - 150, y - 34, 300, 68, 10);
        ctx.fillStyle = P.paper;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = ACCENT;
        ctx.stroke();
        plane(ctx, x - 122, y, 22, P.hot);
        text(ctx, row ? row.title : "", x - 98, y + 1, { size: 26, weight: 800, color: P.title, align: "left" });
        ctx.restore();
      }
    }
    // 回车键帽：贴着聊天窗输入区
    function drawKeys(ctx, lay, u) {
      const i = lastAt(TL.keys, u);
      if (i < 0) return;
      const k = TL.keys[i];
      const a = win(u, k.at - 0.25, k.at + 0.55, 0.12);
      if (a <= 0) return;
      const press = win(u, k.at - 0.02, k.at + 0.2, 0.05);
      keycap(ctx, lay.chat.x + lay.chat.w - 81, lay.chat.y + lay.chat.h - 130, k.label, press, a * lay.chat.a);
    }

    // 灵机一动：灯泡亮起来。画在镜头外面那一层（不跟着推近变大），位置是聊天窗右上角投到画面上、再收进画面里
    function drawBulb(ctx, lay, u, cam) {
      const b = TL.bulbs.find((x) => u >= x.at - 0.05 && u < x.at + 1.5);
      if (!b) return;
      const k = u - b.at;
      const a = win(u, b.at, b.at + 1.5, 0.15);
      const pop = easeBack(clamp(k / 0.35, 0, 1));
      const z = W / cam.w;
      const x = clamp((lay.chat.x + lay.chat.w + 4 - cam.x) * z, 170, W - 170);
      const y = clamp((lay.chat.y + 46 - cam.y) * z, 170, H - 330);
      glow(ctx, x, y, 260 * pop, "255,200,80", 0.55 * a);
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.translate(x, y);
      ctx.scale(pop, pop);
      ctx.rotate(Math.sin(k * 14) * 0.08 * (1 - clamp(k, 0, 1)));
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + k * 0.6;
        const r0 = 70 + Math.sin(k * 10 + i) * 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0 - 6);
        ctx.lineTo(Math.cos(ang) * (r0 + 28), Math.sin(ang) * (r0 + 28) - 6);
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.strokeStyle = "#ffcf3d";
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, -12, 46, Math.PI * 0.8, Math.PI * 2.2);
      ctx.quadraticCurveTo(26, 22, 18, 40);
      ctx.lineTo(-18, 40);
      ctx.quadraticCurveTo(-26, 22, -38, 14);
      ctx.closePath();
      ctx.fillStyle = "#ffe066";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#c98a00";
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-10, 38);
      ctx.lineTo(-6, 4);
      ctx.lineTo(0, 14);
      ctx.lineTo(6, 4);
      ctx.lineTo(10, 38);
      ctx.strokeStyle = "#e08a00";
      ctx.lineWidth = 3;
      ctx.stroke();
      rr(ctx, -20, 42, 40, 22, 5);
      ctx.fillStyle = "#8d8279";
      ctx.fill();
      ctx.restore();
      const label = b.n > 1 ? `${b.label} ×${b.n}` : b.label;
      ctx.save();
      ctx.globalAlpha *= a;
      setFont(ctx, 44, 800);
      const tw = ctx.measureText(label).width + 48;
      const lx = clamp(x, tw / 2 + 24, W - tw / 2 - 24);
      const ly = y + 136 + (1 - pop) * 20;
      rr(ctx, lx - tw / 2, ly - 36, tw, 72, 36);
      ctx.fillStyle = ACCENT;
      ctx.fill();
      text(ctx, label, lx, ly + 1, { size: 44, weight: 800, color: "#fff" });
      ctx.restore();
    }

    // ---------- 镜头外那一层的字：竖屏在画面上下两头（后面的画面先擦淡，见 bands），宽屏都在工作台下面那一条里 ----------
    const WIDE_KEY = key === "wide";
    const STRIP_MID = 1212; // 宽屏那一条的正中
    const HEAD_W = 660; // 宽屏：左边留给章节标题这么宽，其余的摆在它右边
    const stripX = (HEAD_W + W - 60) / 2;
    const headSpan = (h, i) => {
      const next = TL.heads[i + 1];
      let until = Math.min(next ? next.at : m.rush[0], h.at + HEAD_FOR);
      // 第二段的步骤条占同一条：它一出来章节标题就让开；宽屏的长字幕也一样
      const others = [TL.steps[0].at - 0.4, ...(WIDE_KEY ? TL.caps.map((c) => c.from) : [])];
      for (const at of others) if (h.at < at && until > at) until = at - 0.1;
      return [h.at, until + 0.1];
    };
    const headA = (u) => TL.heads.reduce((a, h, i) => Math.max(a, win(u, ...headSpan(h, i), 0.35)), 0);
    const stepsA = (u) => win(u, TL.steps[0].at - 0.4, m.s2[1] + 0.4, 0.3);
    const hookA = (u) => 1 - sm(m.hook[1], m.hook[1] + 0.45, u);
    const capA = (u) => TL.caps.reduce((a, c) => Math.max(a, win(u, c.from, c.to, 0.3)), 0);

    // 擦掉字后面的画面：竖屏擦上下两头，宽屏把工作台下面那一条整个擦干净（窗口滑到那里就没了）
    function bands(ctx, u) {
      const wipe = (y0, y1, a) => {
        if (a <= 0) return;
        const g = ctx.createLinearGradient(0, y0, 0, y1); // y0 一头全擦，到 y1 一点不擦
        g.addColorStop(0, `rgba(0,0,0,${a})`);
        g.addColorStop(0.72, `rgba(0,0,0,${a * 0.94})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
      };
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      if (WIDE_KEY) {
        wipe(STRIP + 24, STRIP - 8, 1);
        ctx.fillStyle = "#000";
        ctx.fillRect(0, STRIP + 24, W, H);
      } else {
        wipe(0, HOOK_H + 290, hookA(u));
        wipe(0, 250, Math.max(headA(u), stepsA(u)));
        wipe(H, H - 420, capA(u));
      }
      ctx.restore();
    }

    // 第二段的步骤条：新增话术 → 编辑话术 → 单击话术 → 发送话术
    function drawSteps(ctx, lay, u) {
      const a = stepsA(u) * lay.app.a;
      if (a <= 0) return;
      const cur = TL.steps[Math.max(0, lastAt(TL.steps, u))].n;
      const labels = ["新增话术", "编辑话术", "单击话术", "发送话术"];
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.translate(W / 2, WIDE_KEY ? STRIP_MID : 110);
      if (WIDE_KEY) ctx.scale(1.35, 1.35);
      labels.forEach((label, i) => {
        const x = (i - 1.5) * 206;
        const on = i === cur;
        const done = i < cur;
        rr(ctx, x - 95, -26, 190, 52, 26);
        ctx.fillStyle = on ? ACCENT : SURFACE;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = on || done ? ACCENT : LINE;
        ctx.stroke();
        text(ctx, `${done ? "✓" : i + 1} ${label}`, x, 1, { size: 28, weight: 700, color: on ? "#fff" : done ? HOT : MUTED });
      });
      ctx.restore();
    }

    // 章节标题：每章开头亮 HEAD_FOR 秒
    function drawHead(ctx, u) {
      const i = lastAt(TL.heads, u);
      if (i < 0) return;
      const h = TL.heads[i];
      const a = win(u, ...headSpan(h, i), 0.35);
      if (a <= 0) return;
      const slide = (1 - sm(h.at, h.at + 0.5, u, easeOut)) * -40;
      ctx.save();
      ctx.globalAlpha *= a;
      // 竖屏：钩子还挂着就排在它下面，跟着它收起来
      ctx.translate(slide, WIDE_KEY ? STRIP_MID : 110 + HEAD_DROP * hookA(u));
      rr(ctx, 60, -23, 72, 46, 8);
      ctx.fillStyle = ACCENT;
      ctx.fill();
      text(ctx, h.n, 96, 1, { size: 30, weight: 800, color: "#2a1a12", font: MONO });
      text(ctx, h.text, 150, 1, { size: 44, weight: 800, align: "left" });
      ctx.restore();
    }
    function drawCaps(ctx, u) {
      for (const c of TL.caps) {
        const a = win(u, c.from, c.to, 0.3);
        if (a <= 0) continue;
        const lift = (1 - sm(c.from, c.from + 0.35, u, easeOut)) * 16;
        const note = c.tone === "note";
        const size = WIDE_KEY ? 54 : 48;
        const lh = 66;
        const lay = layout(ctx, c.text, WIDE_KEY ? W - 240 : 920, size, 700);
        const top = (WIDE_KEY ? STRIP_MID - (lay.lines.length * lh) / 2 : CAP_BOTTOM - lay.lines.length * lh) + lift;
        ctx.save();
        ctx.globalAlpha *= a;
        lay.lines.forEach((line, li) => {
          text(ctx, line.items.map((it) => it.c).join(""), W / 2, top + li * lh + lh / 2, { size, weight: 700, color: note ? HOT : FG });
        });
        ctx.restore();
      }
    }

    // 开场的钩子问话（issue #16）：从第 0 秒起就和聊天窗同时在画面里，第一次干等开始时收起来
    function drawHook(ctx, u) {
      const a = hookA(u);
      if (a <= 0) return;
      const size = 64;
      setFont(ctx, size, 900);
      const ws = L.hook.map((part) => ctx.measureText(part).width);
      let x = (WIDE_KEY ? stripX : W / 2) - ws.reduce((p, q) => p + q, 0) / 2;
      const y = WIDE_KEY ? STRIP_MID - 24 : 84;
      L.hook.forEach((part, i) => {
        text(ctx, part, x, y, { size, weight: 900, color: i === 1 ? HOT : FG, align: "left", alpha: a });
        x += ws[i];
      });
      text(ctx, L.intro, WIDE_KEY ? stripX : W / 2, y + 68, { size: 30, color: MUTED, alpha: a });
    }

    // ---------- 一窗接一窗与机枪（issue #17） ----------
    const R = TL.rush;
    const DROP = BENCH.y + BENCH.h + 60; // 新窗口从画面上方整个落进来
    const SLIDE = 380; // 服务完的窗口往下滑这么多，同时慢慢淡没
    function beltX(u) {
      const b = R.belt;
      const p = clamp((u - b.from) / (b.to - b.from), 0, 1) * b.steps;
      const i = Math.min(b.steps - 1, Math.floor(p));
      const f = lerp(b.F[i], b.F[i + 1], p - i);
      return -b.sp + b.n * b.sp * f;
    }
    const beltV = (u) => (beltX(u + 0.004) - beltX(u - 0.004)) / 0.008;
    // 某个窗口第 u 秒在哪：dy 是相对原位（工作台位置）往下挪了多少，a 是透明度；不在画面里返回 null
    function winPose(w, u) {
      let dy;
      let a = 1;
      if (w.belt !== undefined) {
        if (u < R.belt.from - 0.05) return null;
        dy = beltX(u) - w.belt * R.belt.sp;
        a = 1 - sm(SLIDE * 1.3, SLIDE * 2.9, dy); // 过了原位往下走就淡掉（和一窗接一窗的滑走一样）；急停后上一个窗口已经看不见
      } else {
        if (u < w.enter) return null;
        dy = -DROP * (1 - easeOut(clamp((u - w.enter) / (w.rest - w.enter), 0, 1)));
      }
      if (u > w.leave) {
        const p = clamp((u - w.leave) / (w.gone - w.leave), 0, 1);
        if (p >= 1) return null;
        dy += SLIDE * easeIO(p);
        a *= 1 - sm(0.2, 1, p);
      }
      if (a <= 0.01) return null;
      if (BENCH.y + dy > H || BENCH.y + BENCH.h + dy < 0) return null;
      return { dy, a };
    }
    const winRect = (w, dy) => {
      const r = chatRect(w.plat);
      return { ...r, y: r.y + dy };
    };
    const winById = Object.fromEntries(R.wins.map((w) => [w.id, w]));
    const targetOf = (w, u) => {
      const pose = winPose(w, u) || { dy: 0 };
      const r = winRect(w, pose.dy);
      return { x: r.x + r.w * 0.42, y: r.y + r.h - 150 };
    };
    const inRush = (u) => u >= m.rush[0] && u < m.end[0] + CUT;
    function drawRush(ctx, lay, u) {
      const v = Math.abs(beltV(u));
      for (const w of R.wins) {
        const pose = winPose(w, u);
        if (!pose) continue;
        const s = { id: w.id, who: w.who, plat: w.plat, at: w.belt !== undefined ? R.belt.from - 1 : w.enter };
        const press = win(u, w.send - 0.02, w.send + 0.2, 0.05);
        // 传送带飞起来以后拖一道残影
        if (w.belt !== undefined && v > 2500) drawSession(ctx, winRect(w, pose.dy - v * 0.014), s, u, 0.2 * lay.chat.a, 1, 0);
        drawSession(ctx, winRect(w, pose.dy), s, u, pose.a * lay.chat.a, 1, press);
      }
      // 速度线
      if (v > 1500) {
        const k = clamp((v - 1500) / 8000, 0, 1);
        ctx.save();
        ctx.globalAlpha *= 0.35 * k * lay.chat.a;
        ctx.fillStyle = FG;
        for (let i = 0; i < 22; i++) {
          const len = 80 + v * 0.03 * (0.5 + rnd(i + 900));
          const y = ((rnd(i + 700) * (H + len) + beltX(u) * (0.6 + rnd(i) * 0.5)) % (H + len)) - len;
          ctx.fillRect(BENCH.x + rnd(i + 800) * BENCH.w, y, 2 + rnd(i + 600) * 3, len);
        }
        ctx.restore();
      }
    }
    // 纸飞机一发：慢的时候是一只纸飞机划一道弧飞进输入框；机枪时是枪口火光 + 一道曳光 + 弹出来的纸壳
    function drawShots(ctx, lay, u) {
      const muzzle = planeAt(lay, u);
      for (const f of R.fires) {
        if (u < f.at || u > f.hit + 0.9) continue;
        const w = winById[f.id];
        const to = targetOf(w, Math.min(u, f.hit));
        const k = clamp((u - f.at) / (f.hit - f.at), 0, 1);
        const pos = (kk) => {
          const e = f.gun ? kk : easeIO(kk);
          return { x: lerp(muzzle.x, to.x, e), y: lerp(muzzle.y, to.y, e) - (f.gun ? 0 : Math.sin(e * Math.PI) * 150) };
        };
        if (u < f.hit) {
          if (f.gun) {
            const a = pos(Math.max(0, k - 0.7));
            const b = pos(k);
            const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
            g.addColorStop(0, "rgba(255,154,92,0)");
            g.addColorStop(1, "#fff3c4");
            ctx.save();
            ctx.lineCap = "round";
            ctx.lineWidth = 12;
            ctx.strokeStyle = g;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
            ctx.restore();
            glow(ctx, b.x, b.y, 60, "255,200,120", 0.8);
          } else {
            for (let i = 6; i >= 1; i--) {
              const q = pos(Math.max(0, k - i * 0.05));
              ctx.beginPath();
              ctx.arc(q.x, q.y, 7 - i * 0.8, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(255,154,92,${0.5 - i * 0.07})`;
              ctx.fill();
            }
          }
          const b = pos(k);
          const c = pos(Math.min(1, k + 0.02));
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(Math.atan2(c.y - b.y, c.x - b.x) - Math.PI);
          plane(ctx, 0, 0, f.gun ? 44 : 64, ACCENT);
          plane(ctx, 1.5, 0, f.gun ? 34 : 50, "#fff");
          ctx.restore();
        } else {
          // 打进输入框：一圈冲击波 + 火星
          const kk = (u - f.hit) / (f.gun ? 0.25 : 0.4);
          if (kk < 1) {
            ctx.save();
            ctx.globalAlpha *= 1 - kk;
            ctx.beginPath();
            ctx.arc(to.x, to.y, 14 + kk * (f.gun ? 130 : 90), 0, Math.PI * 2);
            ctx.lineWidth = f.gun ? 8 : 5;
            ctx.strokeStyle = f.gun ? "#ffd27a" : ACCENT;
            ctx.stroke();
            if (f.gun) {
              for (let i = 0; i < 9; i++) {
                const ang = (i / 9) * Math.PI * 2 + rnd(f.at * 10 + i);
                const r0 = 20 + kk * 90;
                ctx.beginPath();
                ctx.moveTo(to.x + Math.cos(ang) * r0, to.y + Math.sin(ang) * r0);
                ctx.lineTo(to.x + Math.cos(ang) * (r0 + 36), to.y + Math.sin(ang) * (r0 + 36));
                ctx.lineWidth = 5;
                ctx.strokeStyle = "#fff3c4";
                ctx.stroke();
              }
            }
            ctx.restore();
          }
        }
        if (!f.gun) continue;
        // 枪口火光
        const fl = 1 - (u - f.at) / 0.08;
        if (fl > 0) {
          glow(ctx, muzzle.x, muzzle.y, 220 * fl, "255,150,60", 0.9);
          ctx.save();
          ctx.translate(muzzle.x, muzzle.y);
          ctx.rotate(rnd(f.at * 31) * Math.PI);
          ctx.beginPath();
          for (let i = 0; i < 16; i++) {
            const r0 = (i % 2 ? 22 : 70 + rnd(f.at + i) * 40) * (0.6 + 0.4 * fl);
            const ang = (i / 16) * Math.PI * 2;
            ctx.lineTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
          }
          ctx.closePath();
          ctx.fillStyle = `rgba(255,243,196,${fl})`;
          ctx.fill();
          ctx.restore();
        }
        // 弹出来的纸壳：一小张折过的纸，往右上抛出去再掉下来
        const tau = u - f.at;
        if (tau < 0.9) {
          const r1 = rnd(f.at * 13);
          const x = muzzle.x + (220 + r1 * 260) * tau;
          const y = muzzle.y - (900 + rnd(f.at * 17) * 350) * tau + 0.5 * 3600 * tau * tau;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(tau * (10 + r1 * 10) * (r1 > 0.5 ? 1 : -1));
          ctx.globalAlpha *= 1 - sm(0.6, 0.9, tau);
          ctx.fillStyle = "#fffdf8";
          ctx.fillRect(-13, -8, 26, 16);
          ctx.fillStyle = ACCENT;
          ctx.fillRect(-1, -8, 2, 16);
          ctx.restore();
        }
      }
    }
    // 纸飞机打热了：机枪时越打越红，急停以后慢慢凉下来、冒几缕烟
    function drawHeat(ctx, lay, u) {
      const [g0, g1] = m.gun;
      if (u < g0 || u > g1 + 4) return;
      const heat = u <= g1 ? sm(g0, g1, u, (k) => k * k) : 1 - sm(g1 + 0.2, g1 + 3.4, u);
      const p = planeAt(lay, u);
      if (heat > 0.01) {
        glow(ctx, p.x, p.y, 40 + 110 * heat, "255,70,20", 0.85 * heat);
        plane(ctx, p.x, p.y, 18, `rgba(255,${Math.round(220 - 150 * heat)},${Math.round(120 - 100 * heat)},${heat})`);
      }
      for (let i = 0; i < 8; i++) {
        const tau = u - (g1 + 0.1 + i * 0.32);
        if (tau < 0 || tau > 1.8) continue;
        ctx.beginPath();
        ctx.arc(p.x + Math.sin(tau * 3 + i) * 16 + tau * 12, p.y - 14 - tau * 130, 8 + tau * 22, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200,195,190,${0.32 * (1 - tau / 1.8)})`;
        ctx.fill();
      }
    }
    // 屏幕震：机枪越打越抖，急停那一下最狠
    function shake(u) {
      const [g0, g1] = m.gun;
      let amp = 0;
      if (u >= g0 && u < g1) amp = 2 + 7 * sm(g0, g1, u);
      if (u >= g1 - 0.02) amp = Math.max(amp, 22 * Math.exp(-(u - g1 + 0.02) / 0.12));
      if (amp < 0.3) return null;
      const fr = Math.floor(u * 60);
      return { x: (rnd(fr * 1.7) - 0.5) * 2 * amp, y: (rnd(fr * 2.3 + 5) - 0.5) * 2 * amp };
    }
    // 钟（竖屏左上角，宽屏底下那一条的左边）：下午 → 半夜（停在 23:59）
    function clockAt(u) {
      const list = R.clock;
      const i = lastAt(list, u);
      if (i < 0) return list[0].min;
      const a = list[i];
      const b = list[i + 1];
      if (!b) return a.min;
      return lerp(a.min, b.min, clamp((u - a.at) / (b.at - a.at), 0, 1));
    }
    // 好评数（竖屏右上角，宽屏底下那一条的右边）：每一颗心飞到了才跳；数字一位一位滚（里程表那样）
    const coinArrive = (c) => c.at + HEART_FLY;
    const coinValue = (u) => R.coins.reduce((v, c) => v + c.add * easeOut(clamp((u - coinArrive(c)) / 0.22, 0, 1)), R.base);
    function drawHud(ctx, u, cam) {
      const a = sm(m.rush[0], m.rush[0] + 0.5, u) * (1 - sm(m.end[0], m.end[0] + CUT, u));
      if (a <= 0) return;
      const z = W / cam.w;
      const scr = (x, y) => ({ x: (x - cam.x) * z, y: (y - cam.y) * z });
      ctx.save();
      ctx.globalAlpha *= a;
      const by = WIDE_KEY ? STRIP_MID - 60 : 92;
      const side = WIDE_KEY ? 200 : 44;
      // 飞向好评数的心
      const goal = { x: W - side - 156, y: by + 60 };
      for (const c of R.coins) {
        const k = (u - c.at) / HEART_FLY;
        if (k < 0 || k > 1) continue;
        const w = winById[c.id];
        const pose = winPose(w, c.at) || { dy: 0 };
        const r = winRect(w, pose.dy);
        for (let h = 0; h < (c.gun ? 3 : 1); h++) {
          const from = scr(r.x + 120 + h * 70, r.y + r.h - 330 - h * 40);
          const e = easeIO(k);
          const x = lerp(from.x, goal.x, e) + Math.sin(e * Math.PI) * (60 + h * 50);
          const y = lerp(from.y, goal.y, e);
          heart(ctx, x, y, (c.gun ? 34 : 46) * (1 - 0.4 * e), "#ff3b5c");
        }
      }
      // 好评数
      const v = coinValue(u);
      const pk = R.coins.reduce((p, c) => (u >= coinArrive(c) ? Math.max(p, 1 - clamp((u - coinArrive(c)) / 0.3, 0, 1)) : p), 0);
      const nd = Math.max(3, String(Math.floor(v + 0.999)).length);
      ctx.font = `800 76px ${MONO}`;
      const dw = ctx.measureText("0").width;
      const boxW = 70 + 86 + nd * dw + 34;
      const bx = W - side - boxW;
      const bh = 120;
      ctx.save();
      scaleAt(ctx, bx + boxW / 2, by + bh / 2, 1 + 0.1 * pk);
      glow(ctx, bx + boxW - 80, by + bh / 2, 120, "255,59,92", 0.45 * pk);
      rr(ctx, bx, by, boxW, bh, 22);
      ctx.fillStyle = SURFACE;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = ACCENT;
      ctx.stroke();
      heart(ctx, bx + 46, by + bh / 2 + 4, 52, "#ff3b5c");
      text(ctx, "好评", bx + 84, by + bh / 2, { size: 34, weight: 800, color: MUTED, align: "left" });
      ctx.save();
      rr(ctx, bx + 160, by + 12, nd * dw + 20, bh - 24, 10);
      ctx.clip();
      for (let i = 0; i < nd; i++) {
        const place = Math.pow(10, i);
        const whole = Math.floor(v / place);
        const frac = i === 0 ? v - Math.floor(v) : clamp((v % place) - (place - 1), 0, 1);
        const x = bx + 170 + (nd - 1 - i) * dw + dw / 2;
        const y = by + bh / 2 + 4;
        if (whole > 0 || i === 0) text(ctx, String(whole % 10), x, y - frac * 90, { size: 76, weight: 800, color: FG, font: MONO });
        if (frac > 0) text(ctx, String((whole + 1) % 10), x, y + 90 - frac * 90, { size: 76, weight: 800, color: FG, font: MONO });
      }
      ctx.restore();
      ctx.restore();
      // 刚加上去的分：在好评数下面往下飘（只留最新的一个，机枪时一个顶掉一个）
      const recent = R.coins.filter((c) => u >= coinArrive(c) && u < coinArrive(c) + 0.7).pop();
      if (recent) {
        const k = (u - coinArrive(recent)) / 0.7;
        const pop = easeBack(clamp(k / 0.15, 0, 1));
        text(ctx, `+${recent.add}`, ...(WIDE_KEY ? [bx - 24, by + bh / 2 - k * 40] : [W - 70, by + bh + 50 + k * 60]), { size: (recent.add > 9 ? 60 : 46) * pop, weight: 900, color: HOT, align: "right", font: MONO, alpha: 1 - k * k });
      }
      // 左上角的钟
      const min = clockAt(u);
      const cx = side;
      ctx.font = `800 64px ${MONO}`;
      const cw = 120 + ctx.measureText("00:00").width + 24;
      rr(ctx, cx, by, cw, bh, 22);
      ctx.fillStyle = SURFACE;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = LINE;
      ctx.stroke();
      const ox = cx + 62;
      const oy = by + bh / 2;
      ctx.beginPath();
      ctx.arc(ox, oy, 36, 0, Math.PI * 2);
      ctx.fillStyle = "#f2ece6";
      ctx.fill();
      const hand = (ang, len, wdt) => {
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + Math.cos(ang - Math.PI / 2) * len, oy + Math.sin(ang - Math.PI / 2) * len);
        ctx.lineWidth = wdt;
        ctx.lineCap = "round";
        ctx.strokeStyle = "#1a1714";
        ctx.stroke();
      };
      hand(((min / 60) % 12) * (Math.PI / 6), 18, 5);
      hand((min % 60) * (Math.PI / 30), 27, 3);
      text(ctx, clockLabel(min).padStart(5, "0"), cx + 112, oy + 3, { size: 64, weight: 800, color: FG, align: "left", font: MONO });
      ctx.restore();
    }

    // 片尾：换场进来就是小精灵，没有字卡。y 是各行在画面里的高度
    const E = WIDE_KEY ? { logo: 300, name: 600, value: 770, sub: 860, wechat: 985, free: 1110 } : { logo: 640, name: 930, value: 1085, sub: 1170, wechat: 1300, free: 1420 };
    function sceneEnd(ctx, u) {
      const [t0] = m.end;
      if (u < t0) return;
      const b = sm(t0, t0 + 0.6, u, easeBack);
      glow(ctx, W / 2, E.logo, 420, "255,107,44", 0.4 * clamp(b, 0, 1) * GLOW);
      if (logo.complete && logo.naturalWidth) {
        const bob = Math.sin(u * 2.4) * 8;
        ctx.save();
        ctx.globalAlpha *= clamp(b, 0, 1);
        ctx.drawImage(logo, W / 2 - 120 * b, E.logo - 135 * b + bob, 240 * b, 270 * b);
        ctx.restore();
      }
      chars("话术精灵").forEach((c, i) => {
        const d = sm(t0 + 0.4 + i * 0.08, t0 + 0.8 + i * 0.08, u, easeBack);
        text(ctx, c, W / 2 + (i - 1.5) * 170, E.name - (1 - d) * 60, { size: 160, weight: 900, color: FG, alpha: clamp(d, 0, 1) });
      });
      // issue #25：主标语 72px 十一个字约 792 宽；maxW 兜底，换字体也不会顶到边
      text(ctx, L.value, W / 2, E.value, { size: 72, weight: 800, color: HOT, alpha: sm(t0 + 1.2, t0 + 1.6, u), maxW: W - 160 });
      text(ctx, L.valueSub, W / 2, E.sub, { size: 42, weight: 500, color: FG, alpha: 0.85 * sm(t0 + 1.45, t0 + 1.85, u), maxW: W - 200 });
      const w = sm(t0 + 1.8, t0 + 2.3, u, easeBack);
      if (w > 0) {
        ctx.save();
        ctx.globalAlpha *= clamp(w, 0, 1);
        scaleAt(ctx, W / 2, E.wechat, 0.9 + 0.1 * w);
        rr(ctx, W / 2 - 360, E.wechat - 46, 720, 92, 46);
        ctx.fillStyle = ACCENT;
        ctx.fill();
        text(ctx, L.wechat, W / 2, E.wechat + 1, { size: 48, weight: 800, color: "#2a1a12" });
        ctx.restore();
      }
      text(ctx, "Windows 本地永久免费", W / 2, E.free, { size: 36, color: MUTED, alpha: sm(t0 + 2.4, t0 + 2.9, u) });
    }

    function render(ctx, u) {
      ctx.save();
      const lay = layoutAt(u);
      const cur = cursorAt(ctx, lay, u);
      if (inRush(u)) {
        const sh = shake(u);
        if (sh) ctx.translate(sh.x, sh.y);
        drawRush(ctx, lay, u);
      } else drawChat(ctx, lay, u);
      drawApp(ctx, lay, u, cur);
      if (inRush(u)) {
        drawHeat(ctx, lay, u);
        drawShots(ctx, lay, u);
      }
      drawFlies(ctx, lay, u);
      drawKeys(ctx, lay, u);
      if (u < m.end[0] + CUT) drawCursor(ctx, lay, u, cur);
      ctx.restore();
    }
    // 镜头外那一层：灯泡、步骤条、钩子、章节标题、字幕、片尾——按画面坐标画，推近时不跟着变大、也不被推出画面
    function overlay(ctx, u, cam) {
      const lay = layoutAt(u);
      ctx.save();
      drawBulb(ctx, lay, u, cam);
      drawSteps(ctx, lay, u);
      drawHook(ctx, u);
      drawHead(ctx, u);
      drawCaps(ctx, u);
      drawHud(ctx, u, cam);
      sceneEnd(ctx, u);
      ctx.restore();
    }

    // 换场：换到不相干的画面——换了一位顾客（一家平台）的三处（build 里的 pageTurn）、急停后换片尾。镜头在同一段操作里的推拉不算。
    const turns = () => [...TL.turns, { from: m.end[0], to: m.end[0] + CUT }];
    // 这一秒画哪几页（先旧后新）：旧页定格在切之前的最后一帧，往左淡出；新页从右边淡入，时间从 to 起步、换完时追上真实时间
    const TURNS = turns();
    function pages(u) {
      const t = TURNS.find((x) => u >= x.from && u < x.from + TURN);
      if (!t) return [{ at: u, dx: 0, a: 1 }];
      const k = (u - t.from) / TURN;
      const p = easeOut(k);
      return [
        { at: t.from - 1e-3, dx: -0.05 * W * p, a: 1 - clamp(k * 1.35, 0, 1) },
        { at: t.to + (u - t.from) * ((t.from + TURN - t.to) / TURN), dx: 0.05 * W * (1 - p), a: clamp(k * 1.35 - 0.1, 0, 1) },
      ].filter((page) => page.a > 0);
    }

    // 一页：画面按镜头画、字后面擦淡、盖上镜头外那一层，最后四边羽化
    const FEATHER = WIDE_KEY ? 30 : 44;
    function drawPage(g, k, u) {
      const cam = camera(u);
      const z = (k * W) / cam.w;
      g.setTransform(z, 0, 0, z, -cam.x * z, -cam.y * z);
      render(g, u);
      g.setTransform(k, 0, 0, k, 0, 0);
      bands(g, u);
      overlay(g, u, cam);
      feather(g, FEATHER);
    }
    // ctx 已经按设计坐标缩放好（film-stage.js）
    function draw(ctx, u) {
      useLayout(key);
      const k = ctx.getTransform().a;
      const list = pages(u);
      // 平时只有一页：直接画在舞台的画布上（film-stage.js 已经擦干净），换场才借离屏画布
      if (list.length === 1 && list[0].a === 1 && !list[0].dx) {
        drawPage(ctx, k, u);
        return;
      }
      for (const page of list) {
        const g = sheet("page", Math.round(W * k), Math.round(H * k));
        drawPage(g, k, page.at);
        ctx.save();
        ctx.globalAlpha *= page.a;
        ctx.drawImage(g.canvas, page.dx, 0, W, H);
        ctx.restore();
      }
    }

    // 页面上的章节按钮（src/site/pages/freight.mjs 的 CHAPTERS）各跳到哪儿：换场换完的那一刻
    const chapters = [0, ...["B", "C", "D"].map((id) => TL.sessions.find((x) => x.id === id).at - CUT + TURN), m.rush[0]];
    const cameraFor = (u) => (useLayout(key), camera(u));
    const trackFor = () => (useLayout(key), cameraTrack());

    return { TL, draw, pages, camera: cameraFor, cameraTrack: trackFor, turns, chapters, L };
  }

  // 小精灵图（标题栏与片尾）：加载好之前这两处先不画
  const logo = typeof Image === "function" ? new Image() : { complete: false };

  // ---------- 挂载：无框舞台（assets/js/film-stage.js） ----------
  function mount(root) {
    const films = { wide: makeFilm("wide"), portrait: makeFilm("portrait") };
    const { TL, chapters } = films.wide;
    const wide = matchMedia("(min-width: 768px)"); // 同 film-stage.css 的断点
    logo.src = root.dataset.logo || "assets/logo.png";
    const film = window.mountFilm(root, {
      base: TL.base,
      stage: {
        frame: () => {
          const key = wide.matches ? "wide" : "portrait";
          return { key, w: LAYOUTS[key].w, h: LAYOUTS[key].h };
        },
        draw: (ctx, u, key) => {
          useTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
          films[key].draw(ctx, u);
        },
        fade: { in: 0.45, out: 0.7 },
        chapters,
        still: TL.m.rush[0] - 1, // 系统要求减少动效时停在这一帧：一条话术发出去，六句话都亮着，顾客一次就满意
        label: `循环动画《补运费登记案例》（无声）：开场一句「${L.hook.join("")}」；没有话术时客服问一句、顾客等很久才回一句；用话术精灵新增一条话术一次问齐，点一下、发送，顾客一次给齐；顾客一句句追问，客服每次灵机一动把答案补进同一条话术；从此双击一下话术就发出去，气泡里六句话对上六次追问一起亮起，顾客一次性回「好的谢谢」；然后一个聊天窗接一个聊天窗、平台换着来：点一下话术左边的纸飞机直接发出，顾客道谢，窗口滑走，下一个落下来，越来越快，好评数一路往上跳，钟从下午走到半夜；急停之后最后一位顾客回「好的谢谢」。片尾：话术精灵，${L.value}；${L.valueSub}`,
        classes: { canvas: "why-stage-canvas", controls: "why-stage-controls", button: "why-stage-btn" },
      },
    });
    logo.addEventListener("load", () => film.refresh());
    root.freightFilm = film;
  }

  // 测试钩子：Node 里没有 document，只把时间线、镜头和配色交出去
  if (typeof document === "undefined") {
    globalThis.__freightFilm = makeFilm;
    globalThis.__freightPalettes = PALETTES;
    return;
  }
  document.querySelectorAll("[data-freight-film]").forEach(mount);
})();
