#!/usr/bin/env python3
"""交付前自检：数据完整性 + 生成结果是否同步 + 站内链接 + 图片尺寸。

用法:
    python3 tools/verify_build.py
退出码非 0 表示有问题。
"""
import os, re, json, subprocess, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "site.js")
problems, warnings = [], []


def load_data():
    proc = subprocess.run(
        ["node", "-e",
         "const fs=require('fs');global.window={};"
         "eval(fs.readFileSync(process.argv[1],'utf8'));"
         "console.log(JSON.stringify(global.window.LOOKBACK));", DATA],
        capture_output=True, text=True)
    if proc.returncode != 0:
        sys.exit("data/site.js 解析失败：\n" + proc.stderr[:2000])
    return json.loads(proc.stdout)


data = load_data()
items = data.get("items", [])
print("项目 %d 条" % len(items))

# ---- 逐项检查 ----
ids = set()
for it in items:
    tag = it.get("id", "?")
    for field in ("id", "src", "alt", "phase", "month", "year"):
        if it.get(field) in (None, ""):
            problems.append("项目 %s 缺少字段 %s" % (tag, field))
    if it.get("id") in ids:
        problems.append("项目 id 重复：%s" % tag)
    ids.add(it.get("id"))

    src = it.get("src", "")
    if not src:
        continue
    path = os.path.join(ROOT, src)
    if not os.path.exists(path):
        problems.append("项目 %s 的图片不存在：%s" % (tag, src))
        continue
    try:
        with Image.open(path) as im:
            w, h = im.size
        if it.get("width") and int(it["width"]) != w:
            problems.append("项目 %s 标注宽 %s，实际 %s（%s）" % (tag, it["width"], w, src))
        if it.get("height") and int(it["height"]) != h:
            problems.append("项目 %s 标注高 %s，实际 %s（%s）" % (tag, it["height"], h, src))
    except Exception as e:
        problems.append("图片读不出来 %s：%s" % (src, e))

# ---- 生成结果是否同步（防漂移）----
check = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "build_data.py"), "--check"],
                       capture_output=True, text=True, cwd=ROOT)
if check.returncode != 0:
    problems.append("生成结果已过期：" + (check.stdout or check.stderr).strip())

# ---- 站内链接 ----
html_files = []
for dirpath, dirnames, filenames in os.walk(ROOT):
    dirnames[:] = [d for d in dirnames if d not in (".git", "assets", "preview", "tools")]
    for f in filenames:
        if f.endswith(".html"):
            html_files.append(os.path.join(dirpath, f))

for path in html_files:
    rel = os.path.relpath(path, ROOT)
    text = open(path, encoding="utf-8").read()
    for attr in re.findall(r'(?:href|src)="([^"]+)"', text):
        if attr.startswith(("http", "mailto:", "#", "data:")):
            continue
        target = attr.split("#")[0].split("?")[0]
        if not target:
            continue
        resolved = os.path.normpath(os.path.join(os.path.dirname(path), target))
        if not os.path.exists(resolved):
            problems.append("%s 引用了不存在的文件：%s" % (rel, attr))

# ---- 结论 ----
for w in warnings:
    print("  ⚠ ", w)
for p in problems:
    print("  ✗ ", p)
print()
if not problems:
    print("  ✓ 全部检查通过")
print("%d 个问题，%d 个提醒" % (len(problems), len(warnings)))
sys.exit(1 if problems else 0)
