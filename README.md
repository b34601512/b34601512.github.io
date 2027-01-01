# 话术精灵 SoftTalk 官网

静态官网，部署在 GitHub Pages。

- 线上地址：https://luyao2089.cc
- 源码仓库：https://github.com/b34601512/b34601512.github.io
- 页面：首页 `index.html`、为什么 `why.html`、有什么不同 `diff.html`、经验分享 `experience.html`（第一期 `freight.html`）、定价 `pricing.html`、我是谁 `who.html`（含联系方式），另有 `404.html` 和两张旧地址的跳转页：`contact.html` → `who.html`、`guide.html` → 首页工作台
- 配色有两套，和客户端一致：白天是白纸，夜里是台灯夜读的深暖棕。

## 本地预览

```powershell
cd 'D:\SoftTalk官网'
python -m http.server 8000
```

然后打开 http://localhost:8000/ 。

## 修改与生成

根目录的 HTML 是构建结果，不要直接手改。改 `src/site/` 后重新生成。

```powershell
node .\scripts\build-site.mjs
node .\scripts\check-site.mjs
```

- 文案与页面结构：`src/site/pages/*.mjs`
- 公共信息（域名、链接、联系方式、备案）：`src/site/site-data.mjs`
- 样式：`assets/css/site.css`；客户端界面（全站共用）：`assets/css/client-panel.css`、`assets/js/client-panel.js`；首页工作台：`assets/css/home-stage.css`
- 首页工作台：`assets/js/demo.js`（交互）、`assets/js/demo-tour.js`（自动演示）
- 没有 `package.json`，不需要 `npm install`

## 图片

站点上的小精灵和话术类型角标用客户端的手绘代码导出。需要重新生成时使用 `scripts/optimize-images.py`（依赖本地 PySide6）；分享图用 `scripts/build-og-image.mjs`（依赖本地 Chrome，用环境变量 `CHROME` 指定）。站点运行不依赖 Python。
