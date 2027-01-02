// 定价页。点一张票：copy.js 复制那句开通的话，这里把它原样写出来，再演一遍它贴进微信输入框（动作在 pricing.css 的 .paste--play 下面）。
(() => {
  const paste = document.getElementById("paste");
  document.querySelector(".tickets").addEventListener("copied", (event) => {
    const { text, ok } = event.detail;
    event.preventDefault(); // 结果写在下面这一块里，不再弹提示条挡着它
    document.getElementById("paste-phrase").textContent = text;
    document.getElementById("paste-text").textContent = text;
    document.getElementById("paste-state").textContent = ok ? "已复制这句话，到微信里粘贴发给我：" : "没复制上，长按选中这句话：";
    paste.classList.remove("paste--play");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    paste.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
    // 减少动效：不演，输入框里直接就是贴好的样子
    if (!ok || reduced) return;
    void paste.offsetWidth; // 重排一次，连着点几张票每次都从头演
    paste.classList.add("paste--play");
  });
})();

// 对照表前三行的小画：平时停在演完的画面上；鼠标移到哪一行、点哪一行、键盘走到哪张画，就把那一张从头演完一遍。
// 同一时间只演一张。系统要求减少动效时不跟着鼠标和焦点演，只有点了画（它就是播放键）才演。
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const buttons = [...document.querySelectorAll(".act")];
  const rows = buttons.map((button) => button.closest("tr"));

  const play = async (row) => {
    if (row.classList.contains("act--play")) return; // 正在演，让它演完
    for (const other of rows) other.classList.remove("act--play");
    row.classList.add("act--play");
    const moves = row.getAnimations({ subtree: true }).filter((move) => move instanceof CSSAnimation);
    await Promise.allSettled(moves.map((move) => move.finished));
    // 中途被别的行打断又重新演起来时，旧的这一轮不能把新的一轮停掉
    if (moves.every((move) => move.playState === "finished")) row.classList.remove("act--play");
  };

  for (const [index, row] of rows.entries()) {
    const button = buttons[index];
    button.disabled = false;
    row.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse" && !reduced.matches) play(row);
    });
    button.addEventListener("focus", () => {
      if (button.matches(":focus-visible") && !reduced.matches) play(row);
    });
    row.addEventListener("click", (event) => {
      if (!reduced.matches || button.contains(event.target)) play(row);
    });
  }
})();
