# The Lookback — 2026 年度回顾

2025 — 2026 年度视觉作品回顾站。纯静态，无框架、无依赖。

线上：<https://nomorexuan.github.io/2026-lookback-yixuandu/>

---

## 一、怎么填内容

**只改一个文件：** `data/site.js`

改完跑一次同步：

```bash
python3 tools/build_data.py
```

然后刷新浏览器就生效。

### 更省事的做法：填一张 Word 上传单交给 AI

不想手改代码的话，用**上传单**流程 —— 打开 `docs/项目上传模版.docx`（Word），
在第二列填上你要改的字段，把文件发给 AI 就行：

```bash
# 1. 预演，看清楚要改什么
python3 tools/apply_upload.py docs/uploads/19-nike.docx --dry-run
# 2. 确认没问题再应用（自动同步页面 + 自动自检）
python3 tools/apply_upload.py docs/uploads/19-nike.docx
```

上传单是**增量更新**：第二列留空的字段一律保持原值，所以「只改个标题」这种需求
只填一格就行，不用抄 20 个。想清空某个字段，那一格写 `-`。

- `srcFile` 填图片的本地绝对路径 → AI 会把图拷进 `assets/`、量好宽高、补上比例
- 新项目只要 `id` 没用过就会自动建条目，`slug` 留空按编号生成
- 改完必须跑保真校验，**视觉回归必须是 0**

填好的例子：`docs/uploads/示例-07-喜茶联名.docx`。
脚本同时吃 Word（`docx`）、markdown、json 三种格式 —— Word 是给你填的，
后两种是 AI 内部转格式用的。

这套流程封装成了一个 AI skill：`skills/lookback-project-upload/SKILL.md`（仓库里是唯一源，
`python3 tools/sync_skill.py` 会同步到平台的 skill 目录）。
直接说「上传一个新项目」「把第 7 个项目标题改成 X」就会自动走它。

### 站点信息（`site` 段）

```js
site: {
  title: "The Lookback",
  titleZh: "年度回顾",
  year: "2026",
  range: "2025 — 2026",
  brand: "BetterOff",
  author: "Yixuan Du",
  intro: "18 个项目，一整年。",
  footer: "© 2026 Yixuan Du — Rights reserved."
}
```

### 18 个项目（`items` 段）

```js
{
  id: "01",                          // 编号
  src: "assets/slide-01.jpg",        // 图片路径（相对站点根）
  alt: "Gallery artwork 1",          // 图片描述，给读屏软件用
  width: 794, height: 1000,          // 图片原始像素，用来防跳版
  phase: "Inspire",                  // 阶段名（标题式大小写，页面里自动转大写）
  month: "March",                    // 月份
  year: "2026",                      // 年份
  ratio: "portrait",                 // 卡片形状：portrait / landscape / tall / square
  title: "", role: "", client: "", summary: "", tags: []
}
```

**这几个字段会显示在页面上：**

| 字段 | 出现在 |
| --- | --- |
| `src` | 三处图片（timeline 卡片 / surf 卡片 / archive 大图） |
| `alt` | 图片的替代文字 |
| `phase` + `month` | timeline 卡片下方的小字、surf 左下角的标签、archive 的阶段标签 |
| `year` | archive 标签里的年份 |
| `ratio` | timeline 卡片和 surf 卡片的比例（不填会按图片像素自动判断） |

**这几个字段目前还没显示，但先填着：**

`title` / `role` / `client` / `summary` / `tags` —— 留给以后做项目详情页用，
数据已经在这儿了，到时候接上就行。

### 换图

把图片放进 `assets/`，然后改对应项目的 `src`。文件名随意，只要和 `src` 一致。

> ⚠️ `assets/slide-02.webp` 现在是 1.1MB（整站最大的一张）。
> 换成你自己的图时顺手导成 jpg，能省不少流量。

### 加 / 减项目

`items` 数组里加一条或删一条，然后跑 `python3 tools/build_data.py`。
三个页面会同步跟着变（卡片总数、archive 的 `01 / 18` 计数、`?item=N` 编号）。

**项目总数是脚本同步的**：页面上的 `01 / 18`、meta description 里的「18 个项目」、
`site.intro` 里的「18 个项目」，`build_data.py` 会跟着数据一起改。
不用手改这些数字 —— 手改会和数据对不上。

---

## 二、本地预览

```bash
cd 2026-lookback-yixuandu
python3 -m http.server 4178
# 打开 http://127.0.0.1:4178/
```

---

## 三、目录结构

```
index.html              入口（跳到 surf）
surf/                   SURF —— 3D 透视卡片流
timeline/               TIMELINE —— 横向画廊
archive/                ARCHIVE —— 单个项目大图
articles/               占位：将来放文章页（目前只有一个跳转壳）
data/site.js            ★ 内容数据 —— 你要填的东西在这里
docs/
  项目上传模版.docx      ★ 上传单模版（Word，填好发给 AI）
  uploads/               每次改动的上传单留档
tools/                  维护脚本（见下）
assets/
  slide-01.jpg … 18     项目图
  favicon.svg           站点图标
  og.jpg                1200×630 分享卡
robots.txt / sitemap.xml
```

四个页面共用 `data/site.js`：

- **surf / archive** 是运行时直接读这个文件的，不用构建
- **timeline** 的 18 张卡片是构建时写进 HTML 的（`timeline/index.html` 里
  `BEGIN:SLIDES` 和 `END:SLIDES` 之间那一段），这样做是为了首屏不用等 JS、
  搜索引擎也能直接读到内容

---

## 四、维护脚本

| 脚本 | 作用 |
| --- | --- |
| `python3 tools/apply_upload.py <上传单>` | 应用一张上传单（Word / md / json 都行）：改字段 / 换图 / 同步 / 自检（`--dry-run` 预演） |
| `python3 tools/make_upload_template.py` | 重新生成 Word 上传单模版和填好的样例 |
| `python3 tools/build_data.py` | 把 `data/site.js` 同步到 timeline / surf 的卡片列表 |
| `python3 tools/build_data.py --check` | 只检查有没有过期，不改文件 |
| `python3 tools/verify_build.py` | **交付前必跑**：数据完整性、图片存在性、宽高标注、生成结果是否同步、站内链接 |
| `python3 tools/verify_fidelity.py` | **保真校验**：逐元素比对 x/y/w/h + 计算样式 + 图片状态，和基线版对照 |
| `python3 tools/shoot.py` | 逐页截图 + 控制台报错检查，输出到 `preview/` |
| `python3 tools/make_og_card.py` | 重新生成分享卡 |

---

## 五、视觉不变是怎么保证的

这个站的视觉是定死的，任何改动都不许动到它。所以有一条硬规则：

> **改完之后必须跑保真校验，必须 0 差异。**

`tools/verify_fidelity.py` 的做法：同时起一个「基线版」和一个「当前版」，
对每个页面逐元素比对（元素按 **DOM 路径**对齐，不是按下标 ——
所以往轨道里插一张新卡片不会让后面所有元素错位）

- 每个元素的 `x / y / w / h`（容差 0.6px）
- 每个元素的关键计算样式（字号 / 字重 / 字族 / 颜色 / 背景 / 字距 / 行高 /
  透明度 / display / position / text-transform / transform）
- 页面总高、元素总数
- 每张图的原始尺寸和加载状态
- 关键文本（当前序号、阶段标签、document.title）

而且会**滚一格之后再比一次**，确认交互后的状态也一致。

结果分两类：

| 类别 | 含义 | 上传项目时 |
| --- | --- | --- |
| **视觉回归**（结构 / 几何 / 样式） | 版式真的被改坏了 | **必须全为 0** |
| **内容变更**（文字 / title / 图片字节 / 新增或删除的元素） | 你改的那些内容 | 属预期，正常报 |

加 `--allow-content` 就只把「视觉回归」当失败（上传项目时用这个）。

```bash
# 1. 拿一份原始版本做基线
mkdir -p /tmp/baseline && git archive b6eac8c | tar -x -C /tmp/baseline
python3 -m http.server 4180 --directory /tmp/baseline &
python3 -m http.server 4181 --directory . &

# 2. 比对
python3 tools/verify_fidelity.py http://127.0.0.1:4180 http://127.0.0.1:4181
```

---

## 六、部署

GitHub Pages 从 `main` 分支根目录发布。

1. 仓库设置 → Pages → Source 选 `main` 分支 / `/ (root)`
2. `git push` 后自动重建
3. 国内直连 github.io 可能要代理，这不是站点问题

---

## 七、这一轮改了什么（不碰视觉的前提下）

**内容层**

- 新增 `data/site.js` 作为唯一内容源
- surf / archive / timeline 三处原来各写一份的月份标签，现在都从数据派生
- archive 里 `item === 2 ? "webp" : "jpg"` 那种硬编码扩展名 hack 没了
- timeline / surf 的卡片列表由 `tools/build_data.py` 生成，不会再和数据对不上

**性能**

- timeline 和 surf 原来每帧都要读 `getBoundingClientRect` / `scrollWidth`，
  会强制浏览器同步重排。现在几何量缓存起来，**每帧零布局读取**
  （实测：Layout 次数 182 → 13，脚本耗时 -75%）
- 图片补上 `width` / `height`，加载前就占好位置，不会跳版
- 序号和标签没变化时不再每帧写 DOM

**清理**

- 删掉没人加载的 `script.js` / `styles.css`（根目录那份，以及 articles 目录里的）
- `articles/defective-units-vol-1/` 保留（可能是给以后文章页用的跳转壳）

**SEO / 无障碍**

- 每页补上 description / og / twitter / canonical
- 新增 `favicon.svg`、`og.jpg`、`robots.txt`、`sitemap.xml`
- surf 的当前项目标签加了 `aria-live`，读屏软件会播报

**上传流程**

- 新增 `docs/项目上传模版.md`：一张上传单 = 一个文件，既是人填的表单也是脚本读的输入
- 新增 `tools/apply_upload.py`：应用上传单（增量更新 / 换图 / 量宽高 / 推比例 /
  同步 / 自检一条龙），支持 `--dry-run` 预演
- `build_data.py` 现在会自动把**项目总数**同步到页面计数器、meta description 和
  `site.intro`（加一个项目，`01 / 18` 自动变 `01 / 19`）
- `verify_fidelity.py` 改成按 **DOM 路径**对齐元素：插入新卡片不会让后面所有元素
  错位，新增/删除的元素单独归到「内容变更」，不再是一片假警报

**以上全部经 `tools/verify_fidelity.py` 验证，9 个页面 / 桌面 + 移动端，视觉回归 0。**
