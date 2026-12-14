# AGENTS.md — 给后续接手这个仓库的 AI / 开发者

## 这是什么

THE LOOKBACK 2026，杜宜暄 2025—2026 年度视觉作品回顾站。
纯静态，无框架、无 npm 依赖。GitHub Pages 从 `main` 根目录发布。

线上：<https://nomorexuan.github.io/2026-lookback-yixuandu/>

## 硬约束

1. **视觉是定死的。** 任何改动都不许动到版式、字体、配色、间距、动效曲线。
   改完必须跑 `tools/verify_fidelity.py`，必须 **0 差异**（`document.title` 除外，
   那个不算页面视觉）。
2. **内容只放 `data/site.js`**，改完跑 `python3 tools/build_data.py` 同步。
   不要把文案硬编码进 HTML / JS。
3. **不要引入构建工具 / 框架 / npm 依赖 / 外部字体 CDN。**
4. 动效要尊重 `prefers-reduced-motion`。

## 改内容的标准流程

```bash
# 1. 编辑 data/site.js
# 2. 同步
python3 tools/build_data.py
# 3. 自检（数据 / 图片 / 链接 / 生成结果是否同步）
python3 tools/verify_build.py
# 4. 视觉保真校验
python3 tools/verify_fidelity.py http://127.0.0.1:4180 http://127.0.0.1:4181
# 5. 逐页截图 + 控制台报错
python3 tools/shoot.py
```

## 保真校验是怎么做的

`tools/verify_fidelity.py` 同时起两个 http server（基线版 / 当前版），
Playwright 里逐元素比对：

- 每个元素的 `x / y / w / h`（容差 0.6px）
- 每个元素的关键计算样式（字号 / 字重 / 字族 / 颜色 / 背景 / 字距 / 行高 /
  透明度 / display / position / text-transform / transform）
- 页面总高、元素总数、每张图的 naturalWidth / naturalHeight / 加载状态
- 关键文本（当前序号、阶段标签、document.title）
- **滚一格之后再比一次**，确认交互后状态也一致
- **所有图片拉下来比 md5**，确认素材字节级一致

准备基线：

```bash
mkdir -p /tmp/baseline && git archive b6eac8c | tar -x -C /tmp/baseline
python3 -m http.server 4180 --directory /tmp/baseline &
python3 -m http.server 4181 --directory . &
```

## 踩过的坑

1. **`assets/slide-02.webp` 是 16 帧的动画 WebP**（1.1MB 就是因为这个）。
   - **绝对不要把它转成静态 jpg** —— 那会杀掉动画，直接改变视觉。
   - 截图对照时它两边的画面会不一样，那是动画相位不同，不是回归。
     证明办法：同一版本相隔 0.7s 截两张，md5 就不同。
   - 保真校验靠「图片 md5 字节比对」来排除这个干扰项。
2. **每帧读 `getBoundingClientRect` / `scrollWidth` 会强制同步重排**。
   timeline 和 surf 现在把几何量缓存起来（`measure()`），每帧零布局读取。
   实测 Layout 次数 182 → 13，脚本耗时 -75%。**别把它改回每帧读 DOM。**
3. **横向 flex 轨道（`overflow:hidden`）里的图不能加 `loading="lazy"`** ——
   视口外会被浏览器跳过加载，而轨道不能横向滚动 → 那一格永远白板。
4. **重编码 JPEG 会丢 EXIF 方向标记**，浏览器显示的宽高比会变。
5. **CSS 追加规则要留意媒体查询顺序** —— 后追加的基础规则会覆盖先前的 `@media` 覆盖。
6. **GitHub Pages 项目站在子路径下**，不能用 `/assets/...` 这种根绝对路径。
7. **`GITHUB_TOKEN` 对这个仓库没有写权限**（只授权了 `yixuan-du-portfolio`），
   往这个仓库 push 会 403。要推得先在 GitHub → Settings → Developer settings →
   Fine-grained tokens 里把这个仓库加进 Repository access。

## 素材版权

`assets/slide-*.jpg|webp` 现在是**占位图**（来自参考站的公开图集），
要换成作者本人的作品。换图时保留文件名的话，改 `data/site.js` 里的
`src` 和 `width` / `height` 即可。
