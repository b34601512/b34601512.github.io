// 补运费动画的镜头（issue #5）。手机 9:16：取景框永远在画布里、比例不变，推拉连续不跳，每一拍都包住它对准的东西；第一帧已经推近聊天窗（issue #16）。
// 桌面 16:9（issue #33）：镜头不推近，只在话术精灵滑进、滑出时左右平移。
// 换到不相干的画面（换了一位顾客、片尾）时旧画面淡出、新画面淡入（film.pages），其余时候一帧只有一页。
// 运行：node --test tests/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import vm from "node:vm";

const W = 1080;
const H = 1920;
const sandbox = {};
sandbox.globalThis = sandbox;
// 工作台外壳的尺寸由 platform-chat.js 量（页面上也是它先加载）
for (const f of ["platform-chat.js", "client-panel.js", "freight-film.js"]) vm.runInNewContext(readFileSync(resolve(import.meta.dirname, `../assets/js/${f}`), "utf8"), sandbox);
const film = sandbox.__freightFilm("portrait");
const track = film.cameraTrack();
const turns = film.turns();

test("每一拍剧本镜头都进了镜头表，按时间排好", () => {
  const targets = new Set(track.map((b) => b.target));
  for (const s of film.TL.shots) assert.ok(targets.has(s.target), s.target);
  for (let i = 1; i < track.length; i++) assert.ok(track[i].at >= track[i - 1].at);
});

test("开场不放片头：第一帧就推近聊天窗，顾客第一句 0.3 秒内进来并在取景框里，钩子从第 0 秒挂起", () => {
  const first = film.TL.msgs.find((x) => x.side === "in");
  assert.ok(first.at <= 0.3, `顾客第一句在第 ${first.at} 秒才来`);
  const beat = track[0];
  assert.equal(beat.at, 0);
  assert.equal(beat.target, "chat");
  const c = film.camera(0);
  assert.deepEqual({ ...c }, { ...beat.focus }, "第一帧镜头已经到位，不是从全景推过去");
  assert.ok(c.w < W / 1.5, `第一帧推近不够（${(W / c.w).toFixed(2)} 倍）`);
  const a = beat.aim;
  assert.ok(a.y >= c.y && a.y + a.h <= c.y + c.h, "顾客第一句不在取景框里");
  assert.equal(film.TL.m.hook[0], 0);
});

const inCanvas = (c, u) => {
  assert.ok(c.x >= -1e-6 && c.y >= -1e-6 && c.x + c.w <= W + 1e-6 && c.y + c.h <= H + 1e-6, `第 ${u.toFixed(2)} 秒出了画布`);
  assert.ok(Math.abs((c.h * W) / H - c.w) < 1e-6, `第 ${u.toFixed(2)} 秒比例不对`);
};
const smooth = (prev, c, u) => {
  assert.ok(Math.abs(c.w / prev.w - 1) < 0.02, `第 ${u.toFixed(2)} 秒推拉太快`);
  const z = W / c.w;
  const pan = Math.hypot(c.x + c.w / 2 - prev.x - prev.w / 2, c.y + c.h / 2 - prev.y - prev.h / 2) * z;
  assert.ok(pan < 50, `第 ${u.toFixed(2)} 秒摇得太快（${pan.toFixed(1)}px）`);
};

// 换场盖住的那一下（from–to）从来不画出来：换顾客时镜头在这里直接对准新聊天窗，不算跳
const hidden = (a, b) => turns.some((t) => a < t.to + 1e-9 && b > t.from - 1e-9);

test("片子自己的镜头逐帧（60 帧/秒）都在画布里、比例 9:16，推拉每帧不超过 2%，中心每帧不超过 50 画面像素（换场盖住的快切除外）", () => {
  let prev = film.camera(0);
  for (let u = 1 / 60; u <= film.TL.base; u += 1 / 60) {
    const c = film.camera(u);
    inCanvas(c, u);
    if (!hidden(u - 1 / 60, u)) smooth(prev, c, u);
    prev = c;
  }
});

test("换场只在不相干的画面交界上：换了一位顾客（一家平台）的三处、片尾", () => {
  const edges = [...["B", "C", "D"].map((id) => film.TL.sessions.find((x) => x.id === id).at), film.TL.m.end[0] + 0.12];
  assert.equal(turns.length, edges.length);
  turns.forEach((t, i) => {
    assert.ok(Math.abs(t.to - edges[i]) < 1e-6, `第 ${i + 1} 次换场（${t.from.toFixed(2)} 秒）不在画面交界上`);
    assert.ok(t.to > t.from && t.to - t.from <= 0.25);
  });
});

test("换场：旧页定格淡出、新页淡入，始终看得见东西，0.5 秒内换完、时间接得上；其余时候一帧只有一页", () => {
  for (const t of turns) {
    let last = null;
    let u = t.from;
    for (; film.pages(u).length > 1 || u < t.from + 0.1; u += 1 / 120) {
      const list = film.pages(u);
      assert.ok(Math.max(...list.map((p) => p.a)) > 0.45, `第 ${u.toFixed(2)} 秒两页都太淡`);
      const neu = list.find((p) => p.at >= t.to - 1e-9);
      for (const p of list) assert.ok(p === neu || (p.at < t.from && p.dx <= 0), "旧页没定格在换场之前");
      if (neu && last) assert.ok(neu.at >= last.at && neu.dx <= last.dx && neu.a >= last.a, "新页往回走了");
      last = neu || last;
      assert.ok(u < t.from + 0.5, "换场太长");
    }
    const after = film.pages(t.from + 0.5);
    assert.deepEqual({ ...after[0] }, { at: t.from + 0.5, dx: 0, a: 1 });
  }
  const live = film.pages(50);
  assert.equal(live.length, 1);
  assert.equal(live[0].at, 50);
});

test("桌面 16:9：取景框大小不变、只左右平移不跳；话术精灵在时贴着左边，两个窗口都看得见；两种版式时间线一样", () => {
  const wide = sandbox.__freightFilm("wide");
  const c0 = wide.camera(0);
  assert.ok(Math.abs(c0.w / c0.h - 16 / 9) < 1e-3);
  assert.ok(c0.x < -100, "没有话术精灵时工作台应摆在正中");
  let prev = c0;
  for (let u = 0; u <= wide.TL.base; u += 1 / 60) {
    const c = wide.camera(u);
    assert.ok(c.w === c0.w && c.h === c0.h && c.y === 0 && c.x <= 40, `第 ${u.toFixed(2)} 秒`);
    if (!hidden(u - 1 / 60, u)) assert.ok(Math.abs(c.x - prev.x) < 60, `第 ${u.toFixed(2)} 秒平移太快（${Math.abs(c.x - prev.x).toFixed(0)}）`);
    prev = c;
  }
  assert.ok(Math.abs(wide.camera(97).x) < 1e-6);
  assert.deepEqual(JSON.stringify(wide.TL.msgs), JSON.stringify(film.TL.msgs));
});

test("每一拍停住时都包住它对准的东西", () => {
  for (const b of track) {
    if (!b.aim) continue;
    const f = b.focus;
    const a = b.aim;
    assert.ok(a.x >= f.x - 0.5 && a.y >= f.y - 0.5 && a.x + a.w <= f.x + f.w + 0.5 && a.y + a.h <= f.y + f.h + 0.5, `${b.target}@${b.at.toFixed(2)} 切掉了目标`);
  }
});
