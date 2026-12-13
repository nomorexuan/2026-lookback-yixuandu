# AGENTS.md — 给后续接手这个仓库的 AI / 开发者

## 这是什么

THE LOOKBACK 2026，杜宜暄 2026 年度视觉设计作品回顾站。
纯静态站点，**没有构建步骤**：`data/site.js` 用 `<script src>` 直接加载，
改完刷新就生效。GitHub Pages 从 `main` 根目录发布。

线上：<https://nomorexuan.github.io/2026-lookback-yixuandu/>

## 硬约束

1. **内容只放 `data/site.js`**，不要把文案硬编码进 HTML 或 JS。
   页面上所有项目名、标签、月份、统计数字都从数据来。
2. **不要引入构建工具 / 框架 / npm 依赖**。这个站点的价值就在于「改了就能看」。
3. **不要引入外部字体 CDN**。字体自托管在 `assets/fonts/`（OFL 授权，可商用）。
4. **动效要尊重 `prefers-reduced-motion`**，`base.css` 末尾已统一处理。
5. 改版式前先读 `styles/base.css` 的 `:root`，优先改变量而不是写新值。

## 目录约定

- `styles/base.css` — 设计系统（色板 / 字体 / 栅格 / 页眉页脚 / 动效 token）
- `styles/<page>.css` — 每个页面只放自己特有的样式
- `scripts/base.js` — 公共运行时：`LB.asset()` 拼路径、`LB.bind()` 填 `data-bind`、`LB.observeReveal()` 滚动入场
- `scripts/<page>.js` — 页面逻辑
- `<html data-base="…">` — 子页面是 `"../"`，根页面是 `""`。所有站点根相对路径都靠它拼。

## 改完必须跑

```bash
python3 tools/verify_build.py        # 数据完整性 / 图片存在性 / 宽高标注 / 站内链接
python3 tools/shoot.py               # 逐页截图 + 控制台报错，输出到 preview/
```

两个都过了再提交。

## 踩过的坑

1. **3D 透视不能靠解析式算中心**。SURF 里卡片有 `rotateY` + `perspective`，
   投影后的实际宽度比盒子窄，纯数学算出来的「最中间的卡片」会偏 30~40px。
   现在用 `getBoundingClientRect()` 量真实渲染盒判断，再用一个反馈项
   （`correction`）把整体偏移补回来。**别把这段改回解析式。**
2. **`loading="lazy"` 不能随便加**。横向轨道里的图视口外会被浏览器跳过加载，
   而轨道又不能横向滚动 → 那一格永远白板。
   SURF / TIMELINE 的卡片是 `position:absolute`（不是 flex 轨道），
   且用 `aspect-ratio` 固定了盒子尺寸，才可以 lazy。
3. **重编码 JPEG 会丢 EXIF 方向标记**。带 `orientation != 1` 的图重编码后，
   浏览器显示尺寸会变。`tools/optimize_assets.py` 已经自动跳过这类文件。
4. **GitHub Pages 项目站在子路径下**，所以不能用 `/assets/...` 这种根绝对路径，
   只能用相对路径或 `__SITE__` 占位符。404 页用 `<base href="__SITE__/">` 兜住任意深度的请求路径。
5. **`__SITE__` 会被替换成「协议 + 域名 + 仓库路径」的整体**，所以
   `__SITE__/assets/og/home.jpg` 展开后是完整绝对地址。改域名要
   `set_site_url.py --reset` 再 `set_site_url.py <新域名>`。

## 素材版权

`assets/images/` 里现在是**占位图**（来自参考站的公开图集），要换成作者本人的作品。
用户填内容时自己替换。
