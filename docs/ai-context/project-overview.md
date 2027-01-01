# 官网目标、技术形态与模块结构

> 从原根 CLAUDE.md 按主题拆出；只在本主题发生变化时读取和修改。

## 项目目标

商业项目「话术精灵 SoftTalk」的官方网站，用来介绍 Windows 客户端、公开价格、提供联系方式，并把访客引向下载页与知识库教程。

正式页面（导航六项：为什么 · 有什么不同 · 经验分享 · 定价 · 我是谁 · 下载）：

- `index.html`：首页。一句标题 + 整幅真实大小的工作台（五个平台的聊天窗口 + 话术精灵）。上方四颗场景按钮（改一句同步 / 双击与纸飞机 / 搜索与数字发 / 吸附搜索栏）点哪个演哪个，打开时自己先演「改一句同步」，访客一动手就交给他；旁边是「使用帮助文档」。不写功能罗列、不放截图、不放常见问题。
- `why.html`：问题与解法页（SEO 长尾主阵地）。issue #6 起正文砍掉、换成一段动画（`assets/js/why-film.js`，Canvas 现画）；issue #28 起页面上是无框、无声、自动循环、跟随白天 / 黑夜换色的舞台（`film-stage.js` + `why-stage.css`），桌面是原生 16:9、手机是 9:16，不再出 MP4、也没有声音；issue #29 起按网页静看定节奏（约 46 秒一圈，15 秒以内讲到解法，每句字幕停够读完）：多平台多店铺、改一句话术每家店都要改 → 话术精灵只改一次、所有店铺都能用 →「节约时间，快速高效率」→ 片尾作者微信。第 0 帧就是 20 家店和平台自带的快捷短语（issue #20）；远景/特写靠镜头关键帧切换，手机上字要读得清。爬虫看的是 `noscript` 里那段原文。不要再把三条问题、对比表这类正文加回来。底部一颗按钮去首页演示。
- `diff.html`：有什么不同。整页的动画舞台（`assets/js/diff-film.js`），上面一行是小标题和章节按钮：默认 30 套分开存、能和本机 AI 一起用。
- `pricing.html`：定价页。四张手绘的票（1 / 2 / 3 / 100 年），点一张复制一句写好年限和价格的开通话，下面原样写出来、再演一遍它贴进微信输入框；作者微信只有票下面那一行。云端三件事各一张会动的小画；没有介绍长段，细节原话在小画的 `aria-label` 里。
- `guide.html`：旧的「怎么用」地址，马上跳到首页工作台 `index.html#demo`，不进导航和 sitemap。
- `who.html`：我是谁。作者本人的照片（手绘纸框）、本人写的四句话（原文，一个字不改、不加宣传语）、每句一张小墨线画、微信与邮箱（点击整行复制）。
- `contact.html`：旧联系页地址，马上跳到 `who.html`，不进 sitemap。
- `404.html`：未知地址。

内容原则（重构时定下的基调，后续新增内容也要遵守）：

- 极简、少即是多。白天是白纸，夜里是台灯夜读的深暖棕，没有纯黑。宁可删掉一块，也不要再堆一块。
- 一个信息只说一次：首页讲产品与演示，定价页讲价格，联系页讲联系方式，页脚只留版权与备案。
- 不用 emoji 当图标，不用卡片阴影、渐变、光斑、多层圆角。分隔靠手绘细线。
- 数字、链接入口必须可点、可复制；不要在页面上放不可交互的装饰。

## 技术形态

- 静态站点：HTML5 + CSS3 + 原生 JavaScript（ES2022），无框架、无构建工具链。
- 构建脚本：Node.js ES Module（`.mjs`），只用 Node 自带模块，无第三方依赖。
- 没有 `package.json`、锁文件和 `node_modules`，克隆后不需要 `npm install`。
- 没有后端、数据库、接口请求、登录或服务端存储。
- 发布：GitHub Pages，域名 `https://luyao2089.cc`（`CNAME` 绑定），仓库根目录即发布目录。
- 已验证环境：Node.js `v24.19.0`；本地预览用 Python `3.10.11` 的静态文件服务器。

根目录三张 HTML 与 `sitemap.xml` 都是构建产物，**不要手改**；改 `src/site/` 后运行构建脚本。

`404.html` 也是构建产物（`src/site/pages/not-found.mjs`，登记在 `pages.mjs` 的 `extraPages`：生成、自检，但不进导航和 sitemap）。GitHub Pages 会在任意错误地址下原样返回它，所以它的 head 必须保留 `<base href="/">`，否则在 `/a/b/` 这类路径下相对资源全部失效。

## 模块结构

```text
D:\SoftTalk官网
├─ src\site\
│  ├─ site-data.mjs          全站唯一数据源：域名、产品名、下载/教程链接、联系方式、版权、备案
│  ├─ pages.mjs              页面清单：sitePages（导航+sitemap）/ blogPages / extraPages / allPages / sitemapPages
│  ├─ blog\
│  │  ├─ markdown.mjs        博客用的 Markdown 子集解析（零依赖）
│  │  └─ posts.mjs           读 content/blog/ + slugs.json，解析文章头、摘要、排序
│  ├─ seo.mjs                每页 head 的 SEO/分享元数据与 JSON-LD（对象经 JSON.stringify 输出，不手拼 JSON）
│  ├─ layout.mjs             公共骨架：head 基础项、首屏主题脚本、一条平导航（Logo · 为什么 · 有什么不同 · 经验分享 · 定价 · 我是谁 · 下载，右端灯绳换主题）、页脚
│  ├─ film-page.mjs          整页动画页的骨架：小标题 + 章节按钮 + 舞台 + 按钮
│  ├─ cta.mjs                主按钮：电脑下载 / 手机「复制网址，到电脑打开」
│  └─ pages\
│     ├─ index.mjs           首页 head（SEO/JSON-LD）+ 主体 + 演示脚本引用
│     ├─ why.mjs             为什么页（H1 + 无框动画舞台 + 去演示的按钮 + 去 diff.html 的链接；noscript 里留原文）
│     ├─ diff.mjs            有什么不同（整页动画，骨架来自 film-page.mjs）
│     ├─ guide.mjs           旧的「怎么用」：跳到首页工作台
│     ├─ pricing.mjs         定价页 head + 四张票 + 云端三张小画
│     ├─ blog.mjs            博客列表页 + 文章页模板（root: "/"，站内链接走根路径）
│     ├─ who.mjs             我是谁（照片 + 四句原文 + 小画 + 联系方式）
│     └─ contact.mjs         旧联系页：跳到 who.html
├─ scripts\
│  ├─ build-site.mjs         生成根目录四张 HTML 与 sitemap.xml
│  ├─ check-site.mjs         站点自检（见“自动检查”）
│  ├─ optimize-images.py     用客户端手绘绘制代码导出 logo/favicon/类型角标（仅本地需要 PySide6）
│  └─ build-og-image.mjs     用本机 Chrome 画分享缩略图 assets/og.png（1200×630）
├─ assets\
│  ├─ css\site.css           全站唯一样式入口（变量/基础/导航/组件/区块/页脚/响应式）
│  ├─ css\client-panel.css  话术精灵主界面与吸附栏的样式、白纸 / 台灯夜读两套配色（全站只有这一份）
│  ├─ js\client-panel.js    话术精灵主界面的标记（浏览器与构建脚本共用）
│  ├─ css\pricing.css        定价页的票与云端小画（动作只在 .act--play / .paste--play 下面）
│  ├─ js\pricing.js          点票后演一遍贴进微信；小画看见时演一遍、点播放键再演；减少动效时停在演完的画面
│  ├─ css\home-stage.css    首页工作台的排版、聊天消息、右键菜单、编辑窗
│  ├─ js\platform-chat.js   五个平台聊天窗口的外壳（画布；首页与各动画页共用）
│  ├─ js\film-stage.js      动画页唯一的播放器：无框舞台、自动循环、章节按钮（why / diff / freight）
│  ├─ js\why-film.js、diff-film.js、freight-film.js   三部动画的画面
│  ├─ css\why-stage.css     三个动画页的舞台、章节按钮与整页排版
│  ├─ img\experience-01*.webp   经验分享列表的静帧（白天、夜里各一张）
│  ├─ js\demo-data.js       演示话术数据与各平台的开场消息（浏览器与构建脚本共用一份）
│  ├─ js\demo.js            首页工作台交互（渲染、改话术、模拟发送）
│  ├─ js\demo-tour.js       首页工作台的四个场景（画的鼠标点真按钮；访客一动手就停）
│  ├─ js\theme.js            白天/黑夜切换按钮（记住选择、圆形铺开动画）
│  ├─ js\copy.js             带 data-copy 的都能点一下复制（微信、邮箱、手机上的复制网址），每页加载
│  ├─ logo.png               112×126 手绘小精灵（首屏 54px，8.5 KB）
│  ├─ logo-small.png         52×58 手绘小精灵（导航 24px、演示区底栏 26px，2.6 KB）
│  ├─ favicon.png            64×64 手绘小精灵（2.8 KB）
│  ├─ type-text.png          28×28 话术类型角标（纯文本）
│  ├─ type-image.png         28×28 话术类型角标（带图片）
│  ├─ type-pdf.png           28×28 话术类型角标（带文件）
│  ├─ og.png                 1200×630 微信/QQ 分享缩略图（83 KB，白纸手绘）
│  └─ beian.png              公安备案图标（16px 显示）
├─ content\blog\            博客原稿 .md + slugs.json（文件名→slug）+ README.md（给钟灵的说明）
├─ blog\                    构建产物：blog/index.html 与 blog/<slug>/index.html
├─ index.html / why.html / pricing.html / who.html / contact.html   构建产物
├─ sitemap.xml               构建产物，由页面清单生成
├─ robots.txt                抓取规则，指向 sitemap
├─ CNAME                     GitHub Pages 自定义域名
├─ README.md                 对外说明（预览、修改、图片）
└─ CLAUDE.md                 本文件
```

页面模块写 HTML 时直接 `import { siteData }` 拼字符串，**不使用占位符替换**（旧版的 `{{downloadUrl}}` 机制已移除，不要再引入）。
