// 定价页「云端包含」的三张小画：看见时各演一遍，之后点播放键再演。动作全在 pricing.css 的 .act--play 下面。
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
