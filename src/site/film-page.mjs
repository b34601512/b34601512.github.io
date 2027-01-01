// 整页的动画页（diff.html、freight.html）：小标题和章节按钮一行，下面的舞台占满导航以下的整屏，最后才是按钮。
// 章节按钮是真的 HTML，第几颗跳到第几秒由各自片子的 CHAPTERS 定（film-stage.js 负责点击与高亮），样式在 why-stage.css。
export function filmPage({ above = "", heading, chapters, stage, after = "", actions }) {
  return `<section class="film-page">
  <div class="film-page-head">
    ${above ? `<div class="film-page-title">${above}<h1>${heading}</h1></div>` : `<h1>${heading}</h1>`}
    <ol class="chapters" aria-label="章节">
      ${chapters.map((name, index) => `<li><button class="chapter" type="button" data-chapter="${index}" aria-current="${index === 0}">${name}</button></li>`).join("\n      ")}
    </ol>
  </div>
  ${stage}${after}
  <div class="actions">
    ${actions}
  </div>
</section>`;
}
