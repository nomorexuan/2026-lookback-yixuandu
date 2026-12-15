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

## 改内容的标准流程（推荐：上传单）

上面是手改数据源。**实际跟用户沟通时走上传单** —— 用户会给你一张 **Word 上传单**
（`docs/项目上传模版.docx` 填的，落在 `docs/uploads/<id>-<slug>.docx`），
或者直接跟你说要改哪些字和图片。把它翻译成上传单再：

```bash
# 预演：先把摘要给用户看，确认没写错项目编号、没写错字段
python3 tools/apply_upload.py docs/uploads/19-nike.docx --dry-run
# 应用：按 id 定位 → 写字段 → 换图（拷进 assets/、量宽高、推比例）
#        → 写回 data/site.js → 跑 build_data.py → 跑 verify_build.py
python3 tools/apply_upload.py docs/uploads/19-nike.docx
```

上传单是**增量更新**：第二列留空的字段保持原值，写 `-` 表示清空。
脚本吃 `docx` / `md` / `json` 三种格式 —— **给人填的是 Word**，
`md` / `json` 是 AI 内部转格式用的。

这套流程封装成了 AI skill `lookback-project-upload`，源文件在仓库里：
`skills/lookback-project-upload/SKILL.md`。平台同步目录（`/workspace/.skills/`）
是产物 —— 改完源文件跑 `python3 tools/sync_skill.py` 同步过去。
用户说「上传一个新项目」「把第 7 个项目标题改成 X」「用这张图替换第三张」时应当加载它，
别自己另发明一套。

硬约束不变：**不要替用户编他没说的字段**（角色 / 客户 / 成果等），留空比编一个好。

## 保真校验是怎么做的

`tools/verify_fidelity.py` 同时起两个 http server（基线版 / 当前版），
Playwright 里逐元素比对。**元素按 DOM 路径对齐**（body>main>section>div#track>article:nth-of-type(3)），
不是按下标 —— 往轨道里插一张新卡片不会让后面所有元素错位，新增的元素会如实报成
「新增元素」而不是一片假警报。

比对项：

- 每个元素的 `x / y / w / h`（容差 0.6px）
- 每个元素的关键计算样式（字号 / 字重 / 字族 / 颜色 / 背景 / 字距 / 行高 /
  透明度 / display / position / text-transform / transform）
- 页面总高、元素总数、每张图的 naturalWidth / naturalHeight / 加载状态
- 关键文本（当前序号、阶段标签、document.title）
- **滚一格之后再比一次**，确认交互后状态也一致
- **所有图片拉下来比 md5**，确认素材字节级一致

结果分两类：

- **视觉回归**（结构 / 几何 / 样式）—— 版式被改坏了，上传项目时**必须全为 0**
- **内容变更**（文字 / title / 图片字节 / 新增或删除的元素）—— 上传项目时属预期

`--allow-content` 让「只把视觉回归当失败」。默认严格模式：任何差异都算失败。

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
7. **`GITHUB_TOKEN` 曾经只授权了 `yixuan-du-portfolio`**，往这个仓库 push 会
   403「Resource not accessible by personal access token」。用户已在 GitHub →
   Settings → Developer settings → Fine-grained tokens 里放开本仓库。
   判断 token 有没有写权限别看 `GET /repos/...` 返回的 `permissions.push`
   （那是用户权限，不是 token 权限），要用 `POST /repos/{owner}/{repo}/git/blobs`。

8. **加 / 减项目后，「18」这个数字是脚本同步的** —— timeline 的 `01 / 18`、
   archive 的计数、4 处 meta description、`site.intro`，都由 `build_data.py` 改。
   **别手改**，手改就和数据对不上了。
9. **新项目如果没有图，`data/site.js` 里就不要有 width / height**。
   `write_items()` 以前会直接 KeyError 崩掉（DEFAULTS 里缺这两个字段）。
   现在改成「没值就不写这两行」，由 `verify_build.py` 去报「缺字段」。
10. **surf 的 3D 卡片 transform 是逐帧算的** —— 两次快照差零点几像素是帧相位不同，
    不是回归。校验器对 matrix3d 按「平移 0.6px / 缩放旋转 0.01」的容差比。
    别把这个容差调成 0，也别用肉眼判断。

11. **Word 上传单的 `srcFile` 曾经读不到**（2026-12-15 修）。`read_docx_sheet()` 只认
    `FIELDS`，而 `srcFile` 不在里面，所以用 Word 换图 / 加图一直是**静默失效**
    （json / md 路径没这问题）。现在读的是 `SHEET_FIELDS = FIELDS ∪ {srcFile, detailFile}`。
    **`FIELDS` 本身不能加这两个** —— `write_items()` 按 `FIELDS` 写回数据，
    加进去会把本地路径写进 `data/site.js`。
12. **`detailSrc` 是可选字段**（内部页长图）。只在有值的项目上写出；
    archive 页由 `script.js` 在封面说明下面插入 `figure.archive__detail`，
    完整显示不裁切。数据里没有 `detailSrc` 的项目，archive 页一个字节都不变。
13. **3:4 卡片（`ratio: "3x4"`）必须和别的卡一样高**。`.slide img` 是固定高度 +
    `object-fit:cover`，3:4 的图放进去上下会被切掉约 16%；要原生比例就用 `3x4`。
    但**不能「定宽 + 高度自适应」** —— 卡片一高，`.gallery__viewport` 的 y / h 就变，
    保真校验会报几何回归（实测 4 处，桌面 + 手机各 2）。
    所以 `.slide--3x4 img` 是「固定高度 + `aspect-ratio` 定宽」。

## 素材版权

`assets/slide-*.jpg|webp` 现在是**占位图**（来自参考站的公开图集），
要换成作者本人的作品。换图时保留文件名的话，改 `data/site.js` 里的
`src` 和 `width` / `height` 即可。
