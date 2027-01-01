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

// 「云端包含」的三张小画：看见时各演一遍，之后点播放键再演。动作全在 pricing.css 的 .act--play 下面。
// 系统要求减少动效时不自动演：停在演完的画面上，点播放键才演。
(() => {
  const play = (act) => {
    act.classList.remove("act--play");
    void act.offsetWidth; // 重排一次，动作才会从头来
    act.classList.add("act--play");
  };

  const acts = [...document.querySelectorAll("[data-act]")];
  for (const act of acts) {
    const again = act.querySelector("button");
    again.hidden = false;
    again.addEventListener("click", () => play(act));
  }

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const seen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        seen.unobserve(entry.target);
        play(entry.target);
      }
    },
    { threshold: 0.7 },
  );
  acts.forEach((act) => seen.observe(act));
})();
