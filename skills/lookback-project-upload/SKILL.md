---
name: lookback-project-upload
description: |
  Apply a new or updated design project to The Lookback 2026 annual-review site
  (repo nomorexuan/2026-lookback-yixuandu; work inside that repo's root —
  the local checkout is usually /workspace/work/lookback).
  Use this skill whenever the user wants to add, upload, replace, or edit a project
  entry on that site — "上传一个新项目", "把这个项目加进去", "第 7 个项目的标题改成 X",
  "用这张图替换第三张", "改一下项目文案", "这个项目角色写品牌联名", "加一条新项目".
  Covers turning the request into an upload sheet, swapping the image, rebuilding the
  static card lists, and proving the site's frozen visual design did not regress.
  Do NOT use for: redesigning the site's look (the visual is deliberately frozen —
  the user vetoed a redesign once already), the Cargo portfolio site
  (yixuan-du-portfolio), general image compression, or questions about design direction.
---

# Lookback 项目上传

把「改哪些字、换哪张图」变成一次可重复、可验证的流程。

**这个站的视觉是定死的。** 用户明确否决过一次重设计，之后只授权工程层改造。
所以：**只动 `data/site.js` 里的内容，不碰 CSS、不碰版式、不碰动效。**

所有命令都在**仓库根目录**执行（`git rev-parse --show-toplevel` 确认）。
仓库里已经写好了配套脚本和文档，**别手改数据源**：

- `docs/项目上传模版.docx` —— 上传单模版（**Word，给用户填的**）
- `tools/apply_upload.py` —— 应用上传单（换图 / 宽高 / 比例 / 同步 / 自检）
- `tools/verify_fidelity.py` —— 视觉回归校验

## Inputs to collect

先确认这四件事，缺哪件问哪件，不要猜：

1. **改哪个项目** —— 项目编号（`id`，形如 "07"）。没说就先读 `data/site.js` 列出编号问用户。
2. **具体改哪些字段** —— 标题、阶段月份、角色、客户、成果、正文……
   用户没说到的字段**一律不写进上传单**，不要替他编项目信息。
3. **新图片在哪** —— 本地文件绝对路径。用户说"用这张图"但没给路径就问。
4. **新增还是修改** —— `id` 在 `data/site.js` 里不存在就是新增。

## Procedure

1. **读现状。** `cat data/site.js`，找到目标项目的现有字段。
   原因：上传单是增量更新，读了才知道哪些字段该保留、哪些该覆盖。

2. **上传单。** 用户给的是一张 **Word 上传单**（`docs/项目上传模版.docx` 填的，
   第二列写了要改什么；留空 = 不改，写 `-` = 清空）。
   把用户那张表复制成 `docs/uploads/<id>-<slug>.docx` 存进仓库（这次改动的凭据），
   缺的字段用 python-docx 补上 —— **别另造格式，也别手改 `data/site.js`**。
   `apply_upload.py` 直接吃 docx（也吃 md / json，那两种是 AI 内部转格式用的）。

3. **预演。**
   ```
   python3 tools/apply_upload.py docs/uploads/<文件>.docx --dry-run
   ```
   把改动摘要给用户看，确认没写错项目、没写错字段，再往下走。
   原因：写错项目编号会静默改到别的条目上，先看一眼最省事。

4. **应用。**
   ```
   python3 tools/apply_upload.py docs/uploads/<文件>.docx
   ```
   这一步会自动：按 id 定位 → 应用字段 → 换图（拷进 `assets/`、量宽高、推比例）
   → 写回 `data/site.js` → 跑 `tools/build_data.py` 同步页面卡片列表
   → 跑 `tools/verify_build.py` 自检。
   原因：宽高和比例必须跟着图走 —— SURF 的卡片高度是按图片原始比例算的，
   不同步的话图片加载完卡片会跳一下。

   `build_data.py` 还会**自动把项目总数同步到页面上**（timeline 的 `01 / 18`、
   archive 的计数、4 处 meta description、`site.intro` 里的「18 个项目」）。
   **别手改这些数字**，脚本会改；改完在报告里提一句「总数 18 → 19」就行。

5. **验视觉。**
   ```
   python3 tools/verify_fidelity.py http://127.0.0.1:4180 http://127.0.0.1:4181 --allow-content
   ```
   **"视觉回归" 那一行必须全是 0，退出码也必须是 0。** 文字/图片字节变多属预期（那就是你改的）。
   原因：改文案会让元素盒子跟着变（文字长度变了），校验器已经把这类归到内容变更；
   剩下的几何/样式差异才是真的把版式改坏了。

   输出长这样就对了：
   ```
   视觉回归  结构 0 / 几何 0 / 样式 0  —— 必须全为 0
   内容变更  文字 38 / title 4 / 图片字节 0 / 新增元素 146 / 删除元素 0
   ```
   「新增元素」是新增项目后必然出现的（多一张卡 = 多 4 个 DOM 节点）。
   校验器按 **DOM 路径**对齐元素，不是按下标 —— 所以插一张卡不会让后面所有元素
   错位，也不会把基线的计数器拿去比新卡片（那会是一片假警报）。

   如果「视觉回归」不为 0：多半是改了 CSS，或动了 `timeline/index.html` 里
   SLIDES 区块以外的东西。先 `git diff` 看改了什么，改回去再重跑。

   基线服务没起的话先起：
   ```
   mkdir -p /tmp/baseline && cd <repo> && git archive b6eac8c | tar -x -C /tmp/baseline
   python3 -m http.server 4180 --directory /tmp/baseline &
   python3 -m http.server 4181 --directory . &
   ```
   端口被占用就换一个（基线 / 当前成对换，比如 4300 / 4301），别硬起。
   沙箱里的后台 server 会被回收，报连接拒绝就重新起。

6. **给用户看。** `python3 tools/shoot.py` 截图，把受影响的页面给用户过目。
   换图的话尤其要给看 —— 图是用户的东西，裁切比例是不是他要的只有他能判断。

7. **提交。**
   ```
   git add -A && git commit -m "content: <一句话说明这次改了什么>"
   git -c http.version=HTTP/1.1 \
       -c credential.helper='!f() { echo username=x-access-token; echo password=$GITHUB_TOKEN; }; f' \
       push origin main
   ```
   GitHub Pages 会自动重建。

## 判断要点

- **内部页长图**：上传单里 `detailFile` 填长图的本地绝对路径 → 脚本拷进
  `assets/detail-<id>.jpg` 并写 `detailSrc`；archive 页会在封面说明下面自动接一张
  （`.archive__detail`，完整显示不裁切）。没写 `detailFile` 就完全不出现。
  长图很占体积，压不压由用户定 —— **别静默重编码**。
- **卡片不裁图**：`.slide img` 是固定高度 + `object-fit:cover`，比例不是 8:9 的图会被裁。
  要原生比例就把 `ratio` 写成 `3x4`（新增的卡片形状，高度与其它卡一致、宽度按 3:4 收窄）。
  **不要去改 `.slide img` 的高度** —— 卡片一高，轨道容器 `gallery__viewport` 的 y / h 就变，
  保真校验会报几何回归。
- **alt 怎么写**：描述图里有什么、这个项目的视觉是什么，不要写"图片1"。
  现有条目用的是 "Gallery artwork N" 这种占位，替换成真描述后才算数。
- **不要替用户编内容**：用户没说角色、客户、成果，这些字段就别写进上传单，
  留空比编一个好。
- **图片不重编码**：`apply_upload.py` 只拷文件，不压缩。超过 400KB 会提醒你，
  压不压由用户定 —— 静默重编码会改变他的作品。
- **`assets/slide-02.webp` 是 16 帧动画 WebP**，转成静态 jpg 会把动画弄没，
  等于改了视觉。别动它。
- **新增项目**：`id` 用下一个没用的编号，`slug` 留空会自动按编号生成。
  整条流程（建条目 → 同步卡片 → 同步总数 → 自检）都靠 `apply_upload.py`，别手改
  `data/site.js`，也别手改页面上的「18」。

## Output contract

交付给用户的东西：

- 一条 `docs/uploads/<id>-<slug>.docx` 上传单（留在仓库里，是这次改动的凭据）
- 改动摘要：哪些字段从什么变成什么
- 视觉校验结论：视觉回归 0 处
- 一张受影响页面的截图
- 提交已推送，线上地址 <https://nomorexuan.github.io/2026-lookback-yixuandu/>

## Failure handling

- `apply_upload.py` 报错就停下报错，**不要手改 `data/site.js` 绕过它** ——
  那个脚本负责宽高/比例同步，手改会漏。
- 视觉回归不为 0：说明版式被动到了（多半是改了 CSS 或动了 `timeline/index.html`
  里 SLIDES 区块以外的东西）。先 `git diff` 看改了什么，改回去再重跑。
- push 报 403：token 没授权到这个仓库。告诉用户去 GitHub → Settings →
  Developer settings → Fine-grained tokens，把 `2026-lookback-yixuandu`
  加进 Repository access。**不要把 token 写进仓库或日志。**
- 用户要求的改动跟现有数据冲突（比如同 id 重复）：问用户，不要自己挑一个。

## Examples

**输入**：用户说「把第 7 个项目改成喜茶联名，图换成我发你的那张，角色是品牌联名视觉」

**做法**：
1. 读 `data/site.js` 确认 07 现在是 "Inspire / February"，图片是 `assets/slide-07.jpg`
2. 把用户那张 Word 表存成 `docs/uploads/07-heytea.docx`（只填 id、srcFile、alt、phase、
   month、title、role、client、tags 这几格，其余留空）
3. `--dry-run` 给用户看摘要 → 用户确认 → 应用 → 保真校验（视觉回归 0）→ 截图 → 提交推送

**输入**：用户说「项目 12 的成果那栏改成"上线首月售罄"」

**做法**：上传单只填一格 —— `outcome` 写「上线首月售罄」，其余全留空。
（内部转成 json 就是 `{ "id": "12", "outcome": "上线首月售罄" }`）
其余字段不动，页面上的文字只有这一处变化。
