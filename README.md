# THE LOOKBACK 2026 — 年度回顾

杜宜暄 2026 年度视觉设计作品回顾站。纯静态，无构建步骤，改完刷新就生效。

线上：<https://nomorexuan.github.io/2026-lookback-yixuandu/>

---

## 一、怎么填内容（90% 的改动都在这里）

**只需要改一个文件：** `data/site.js`

用 VS Code 打开它，里面每一行都有中文注释，照着改就行。改完刷新浏览器。

### 1. 站点信息（`site` 段）

```js
site: {
  title: "THE LOOKBACK",        // 英文标题
  titleZh: "年度回顾",           // 中文标题
  year: "2026",
  range: "2025 — 2026",
  author: "杜宜暄",
  role: "视觉设计师 · 平面 / 品牌联名",
  intro: "18 个项目，一整年。",   // 首页大字
  note: "……",                    // 首页小字
  footer: "© 2026 …"
}
```

### 2. 阶段与颜色（`phases` 段）

每个阶段一个颜色，会同时用在：首页筛选按钮、时间轴色段、SURF 卡片色条、项目详情页的成果标签。

```js
phases: [
  { id: "dec25", label: "DECEMBER", labelZh: "十二月", date: "2025-12", color: "#D7442E" },
  { id: "jan26", label: "JANUARY",  labelZh: "一月",   date: "2026-01", color: "#2B4C7E" }
]
```

`id` 是关联字段 —— 项目里的 `phase` 要和这里的 `id` 对上，否则会报「phase 不存在」。

### 3. 项目（`items` 段）

18 条，一条一个项目。字段说明：

| 字段 | 说明 |
| --- | --- |
| `id` | 编号，显示在索引、标签、导航里，如 `"01"` |
| `slug` | 决定详情页链接 `/project/?p=slug`，建议小写英文 + 连字符 |
| `src` | 图片路径，相对站点根目录，如 `"assets/images/01.jpg"` |
| `width` / `height` | 图片原始像素，用来防页面跳动，量一下填上 |
| `alt` | 图片描述，给读屏软件用，也会在鼠标悬停时显示 |
| `title` / `titleEn` | 项目中文名 / 英文名 |
| `subtitle` | 一句话说明 |
| `phase` | 属于哪个阶段（对应 phases 的 id） |
| `date` | `YYYY-MM`，时间轴按它排序 |
| `role` | 你的角色，如「视觉设计 · 品牌联名」 |
| `client` | 客户 / 品牌 |
| `deliverables` | 交付物数组：`["KV", "包装", "社媒物料"]` |
| `tags` | 标签数组：`["品牌", "联名"]` |
| `summary` | 项目概述，两三句 |
| `body` | 正文段落数组，一段一个字符串，写 2~4 段 |
| `outcome` | 量化成果，写在详情页的黑底大字块里 |
| `link` | 外部链接，可留空 |
| `color` | 想单独给这个项目换颜色才填，否则继承阶段的颜色 |

### 4. 换图

把图片放进 `assets/images/`，然后改对应项目的 `src`。文件名随意，只要和 `src` 一致。

> 换完记得跑一次自检：`python3 tools/verify_build.py`，会检查图片存不存在、宽高标注对不对。

### 5. 联系方式（`links` 段）

```js
links: [
  { label: "EMAIL", value: "dyx200146@gmail.com", href: "mailto:dyx200146@gmail.com" },
  { label: "WECHAT", value: "yixuandu", href: "" }
]
```

---

## 二、本地预览

```bash
cd 2026-lookback-yixuandu
python3 -m http.server 4178
# 打开 http://127.0.0.1:4178/
```

用 `<script src>` 而不是 `fetch()` 加载数据，所以**直接双击 index.html 也能看**，只是个别路径会不对。

---

## 三、三个视图

| 页面 | 地址 | 说明 |
| --- | --- | --- |
| **INDEX** | `/` | 首页。巨幅年份 + 项目索引表，鼠标悬停浮出缩略图，可按阶段筛选 |
| **SURF** | `/surf/` | 3D 透视卡片流，拖拽 / 滚轮翻阅，点卡片进详情 |
| **TIMELINE** | `/timeline/` | 横向时间长卷，轴上带阶段色段和月份刻度 |
| **PROJECT** | `/project/?p=slug` | 项目详情：角色 / 客户 / 交付物 / 正文 / 成果 / 上下篇 |

三个视图共享同一份 `data/site.js`，改一次全站同步。

---

## 四、目录结构

```
index.html              首页（INDEX 视图）
surf/                   SURF 视图
timeline/               TIMELINE 视图
project/                项目详情
data/site.js            ★ 内容数据 —— 你要填的东西在这里
styles/
  base.css              设计系统：色板 / 字体 / 栅格 / 页眉页脚 / 动效
  home.css              首页专属
  surf.css              SURF 专属
  timeline.css          TIMELINE 专属
  project.css           详情页专属
scripts/
  base.js               公共：读数据、路径拼接、滚动入场
  home.js  surf.js  timeline.js  project.js
assets/
  fonts/                Archivo（可变字重+字宽）+ JetBrains Mono
  images/               18 张项目图 01.jpg … 18.jpg
  og/                   1200×630 分享卡
  favicon.svg
tools/                  维护脚本（见下）
```

---

## 五、维护脚本

| 脚本 | 作用 |
| --- | --- |
| `python3 tools/verify_build.py` | **交付前必跑**：查数据完整性、图片存在性、宽高标注、站内链接 |
| `python3 tools/make_og_cards.py` | 重新生成 `assets/og/` 分享卡（改了内容后跑） |
| `python3 tools/make_og_cards.py --project` | 额外给每个项目生成一张分享卡 |
| `python3 tools/optimize_assets.py` | 素材瘦身预览（超过 320KB 的才动） |
| `python3 tools/optimize_assets.py --apply` | 真改（自动跳过带 EXIF 方向标记的图） |
| `python3 tools/set_site_url.py <域名>` | 换域名时替换 `__SITE__` 占位符 |
| `python3 tools/set_site_url.py --reset` | 换域名前先还原成占位符 |
| `python3 tools/shoot.py` | 逐页截图 + 控制台报错检查，输出到 `preview/` |

---

## 六、部署

GitHub Pages 从 `main` 分支根目录发布，仓库已带 `.nojekyll`。

1. 仓库设置 → Pages → Source 选 `main` 分支 / `/ (root)`
2. 改完内容后 `git push`，自动重建
3. 国内直连 github.io 可能要代理，这不是站点问题

> 换域名时：`python3 tools/set_site_url.py --reset && python3 tools/set_site_url.py https://新域名`，再提交。

---

## 七、设计系统速查

改版式看 `styles/base.css`，变量都在 `:root` 里。

| | 值 |
| --- | --- |
| 纸色 `--paper` | `#EDE9E2` 暖白 |
| 墨色 `--ink` | `#17140F` 暖黑 |
| 主强调色 `--accent` | `#D7442E` 朱红 |
| 显示字体 | Archivo 可变字体（字重 100–900、字宽 62–125），中文走 PingFang SC |
| 元信息字体 | JetBrains Mono（大写 + 字距 .1em） |
| 缓动 | `--ease-out: cubic-bezier(.19,1,.22,1)` |

---

## 八、已知约定

- 站点用的是 **Archivo**（SIL OFL）+ **JetBrains Mono**（SIL OFL），都可商用、自托管，不用 Google Fonts CDN。
- 中文正文依赖系统的 PingFang SC / 微软雅黑，Windows 和 Mac 上会有一点差异。
- 动效全部尊重 `prefers-reduced-motion`，开了「减少动态效果」就自动关掉动画。
- 阶段色是唯一一处「颜色即信息」的设计：同一个项目在四个视图里颜色一致。
