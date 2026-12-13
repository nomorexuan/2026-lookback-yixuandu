#!/usr/bin/env python3
"""交付前自检：数据完整性 + 链接可达 + 图片尺寸一致。

用法:
    python3 tools/verify_build.py
退出码非 0 表示有问题。
"""
import os, re, json, subprocess, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "site.js")
problems, warnings = [], []

if not os.path.exists(DATA):
    print("找不到 data/site.js")
    sys.exit(1)

# ---- 用 node 把 data/site.js 解析成 JSON ----
node = subprocess.run(
    ["node", "-e", "const fs=require('fs');"
     "global.window={};"
     "eval(fs.readFileSync(process.argv[1],'utf8'));"
     "console.log(JSON.stringify(global.window.LOOKBACK));", DATA],
    capture_output=True, text=True)
if node.returncode != 0:
    print("data/site.js 解析失败：\n" + node.stderr[:2000])
    sys.exit(1)
data = json.loads(node.stdout)

items = data.get("items", [])
phases = data.get("phases", [])
site = data.get("site", {})

print("站点：%s / %s" % (site.get("title", "?"), site.get("year", "?")))
print("项目：%d 个   阶段：%d 个" % (len(items), len(phases)))

phase_ids = {p.get("id") for p in phases}

# ---- 逐项检查 ----
slugs, ids = set(), set()
for it in items:
    tag = it.get("id", "?")
    for field in ("id", "slug", "src", "title"):
        if not it.get(field):
            problems.append("项目 %s 缺少字段 %s" % (tag, field))
    if it.get("slug") in slugs:
        problems.append("项目 %s 的 slug 重复：%s" % (tag, it.get("slug")))
    slugs.add(it.get("slug"))
    if it.get("id") in ids:
        problems.append("项目 id 重复：%s" % tag)
    ids.add(it.get("id"))
    if it.get("phase") and it["phase"] not in phase_ids:
        problems.append("项目 %s 的 phase=%s 在 phases 里不存在" % (tag, it["phase"]))

    src = it.get("src", "")
    if src and not src.startswith(("http", "/")):
        path = os.path.join(ROOT, src)
        if not os.path.exists(path):
            problems.append("项目 %s 的图片不存在：%s" % (tag, src))
        else:
            try:
                im = Image.open(path)
                w, h = im.size
                if it.get("width") and it["width"] != w:
                    problems.append("项目 %s 标注宽 %s，实际 %s（%s）"
                                    % (tag, it["width"], w, src))
                if it.get("height") and it["height"] != h:
                    problems.append("项目 %s 标注高 %s，实际 %s（%s）"
                                    % (tag, it["height"], h, src))
            except Exception as e:
                problems.append("图片读不出来 %s：%s" % (src, e))

# ---- 扫所有 HTML 的本地引用 ----
html_files = []
for dirpath, dirnames, filenames in os.walk(ROOT):
    dirnames[:] = [d for d in dirnames if d not in (".git", "assets", "preview", "tools", "node_modules")]
    for f in filenames:
        if f.endswith(".html"):
            html_files.append(os.path.join(dirpath, f))

for path in html_files:
    rel = os.path.relpath(path, ROOT)
    text = open(path, encoding="utf-8").read()
    if "__SITE__" in text:
        warnings.append("%s 里还有未替换的 __SITE__（跑 tools/set_site_url.py）" % rel)
    if "<base " in text:
        continue          # 404 页用 <base> 指向站点根，路径不做本地校验
    for attr in re.findall(r'(?:href|src)="([^"]+)"', text):
        if attr.startswith(("http", "mailto:", "#", "data:", "__SITE__")):
            continue
        target = attr.split("#")[0].split("?")[0]
        if not target:
            continue
        resolved = os.path.normpath(os.path.join(os.path.dirname(path), target))
        if not os.path.exists(resolved):
            problems.append("%s 里引用了不存在的文件：%s" % (rel, attr))

# ---- 结论 ----
print()
for w in warnings:
    print("  ⚠ ", w)
for p in problems:
    print("  ✗ ", p)
if not problems:
    print("  ✓ 全部检查通过")
print()
print("%d 个问题，%d 个提醒" % (len(problems), len(warnings)))
sys.exit(1 if problems else 0)
