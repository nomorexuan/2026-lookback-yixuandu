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
对每个页面逐元素比对

- 每个元素的 `x / y / w / h`（容差 0.6px）
- 每个元素的关键计算样式（字号 / 字重 / 字族 / 颜色 / 背景 / 字距 / 行高 /
  透明度 / display / position / text-transform / transform）
- 页面总高、元素总数
- 每张图的原始尺寸和加载状态
- 关键文本（当前序号、阶段标签、document.title）

而且会**滚一格之后再比一次**，确认交互后的状态也一致。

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

**以上全部经 `tools/verify_fidelity.py` 验证，9 个页面 / 桌面 + 移动端，0 差异。**
