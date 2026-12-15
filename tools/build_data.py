#!/usr/bin/env python3
"""把 data/site.js 的内容同步到各页面里静态写死的内容块。

用法:
    python3 tools/build_data.py            # 生成 / 更新
    python3 tools/build_data.py --check    # 只检查是否过期（有漂移就报错，不改文件）

同步规则：
  * timeline/index.html 的 BEGIN:SLIDES ... END:SLIDES 区块 -> 18 张卡片
        <article class="slide slide--{ratio}"><span>{序号}</span>
        <img src="{src}" alt="{alt}" /><small>{phase} ({month})</small></article>
  * surf/index.html 的 BEGIN:CARDS ... END:CARDS 区块 -> 18 张卡片
        <article class="surf-card"><img src="{src}" alt="{alt}" /></article>
  * ratio 没填时按图片实际像素比例自动判断（portrait / landscape / tall / square）

archive 页是运行时直接读 data/site.js 的，不经过这里。
"""
import os, subprocess, sys, json, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "site.js")
BEGIN = "<!-- BEGIN:%s -->"
END = "<!-- END:%s -->"


def load_data():
    """用 node 把 data/site.js 解析成 JSON。"""
    proc = subprocess.run(
        ["node", "-e",
         "const fs=require('fs');global.window={};"
         "eval(fs.readFileSync(process.argv[1],'utf8'));"
         "console.log(JSON.stringify(global.window.LOOKBACK));", DATA],
        capture_output=True, text=True)
    if proc.returncode != 0:
        sys.exit("data/site.js 解析失败：\n" + proc.stderr)
    return json.loads(proc.stdout)


def image_size(path):
    try:
        from PIL import Image
        with Image.open(path) as im:
            return im.size
    except Exception:
        return None


def guess_ratio(w, h):
    if not w or not h:
        return "portrait"
    r = w / float(h)
    if r > 1.10:
        return "landscape"
    if r > 0.85:
        return "square"
    if r >= 0.70:
        return "portrait"
    return "tall"


# ---- data/site.js 的 items 段统一格式：一个字段一行 ----
# 统一格式是给 apply_upload.py 安全改写用的 —— 字段顺序和缩进固定，
# 脚本才能按字段逐行替换而不破坏文件其它部分。
FIELDS = ["id", "slug", "src", "alt", "width", "height", "phase", "month", "year", "ratio",
          "title", "titleEn", "role", "client", "deliverables", "summary", "body", "outcome",
          "tags", "link", "detailSrc"]

# 新项目的缺省值。width / height 不在这里 —— 没有图就干脆不写这两行，
# 由 verify_build.py 去报「缺字段」，而不是在这里编一个假尺寸。
DEFAULTS = {"slug": "", "src": "", "alt": "", "phase": "", "month": "", "year": "",
            "ratio": "", "title": "", "titleEn": "", "role": "", "client": "",
            "deliverables": [], "summary": "", "body": [], "outcome": "",
            "tags": [], "link": ""}


def js_value(value):
    if isinstance(value, list):
        return "[]" if not value else "[" + ", ".join(js_value(v) for v in value) + "]"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return str(value)
    text = str(value).replace("\\", "\\\\").replace('"', '\\"')
    return '"%s"' % text


def write_items(items):
    """把 items 数组按统一格式写回 data/site.js，保留文件头注释和 site 段。"""
    text = open(DATA, encoding="utf-8").read()
    header = text[:text.index("window.LOOKBACK = {")]
    site_match = re.search(r"  site: \{.*?\n  \},\n", text, re.S)
    site_block = site_match.group(0) if site_match else ""

    blocks = []
    for raw in items:
        merged = dict(DEFAULTS)
        merged.update({k: v for k, v in raw.items() if k in FIELDS})
        lines = ["    {"]
        for field in FIELDS:
            value = merged.get(field, None)
            if value is None:
                continue          # width / height：没图就不写
            lines.append("      %s: %s," % (field, js_value(value)))
        lines.append("    },")
        blocks.append("\n".join(lines))

    out = (header + "window.LOOKBACK = {\n" + site_block + "\n"
           + "  items: [\n" + "\n".join(blocks) + "\n  ]\n};\n")
    open(DATA, "w", encoding="utf-8").write(out)


def ratio_of(item):
    if item.get("ratio"):
        return item["ratio"]
    size = image_size(os.path.join(ROOT, item.get("src", "")))
    return guess_ratio(size[0], size[1]) if size else "portrait"


def size_attrs(item):
    """带上原始像素尺寸，图片加载前就能占好位置，不会跳版。"""
    w, h = item.get("width"), item.get("height")
    if not w or not h:
        return ""
    return ' width="%d" height="%d"' % (int(w), int(h))


def slide_line(item):
    return ('<article class="slide slide--%s"><span>%s</span>'
            '<img src="../%s" alt="%s"%s /><small>%s (%s)</small></article>'
            % (ratio_of(item), str(int(item.get("id", "0"))), item.get("src", ""),
               item.get("alt", ""), size_attrs(item),
               item.get("phase", ""), item.get("month", "")))


def card_line(item):
    return ('<article class="surf-card"><img src="../%s" alt="%s"%s /></article>'
            % (item.get("src", ""), item.get("alt", ""), size_attrs(item)))


BLOCKS = [
    ("timeline/index.html", "SLIDES", slide_line, 12),
    ("surf/index.html", "CARDS", card_line, 10),
]

# ---- 项目总数计数器 ----
# 加 / 减项目之后，页面上的「01 / 18」、meta 里的「18 个项目」、site.intro 里的
# 「18 个项目」都会过期 —— 这些数字是机械的，交给脚本同步（文案本身一个字不动）。
COUNT_TARGETS = [
    ("timeline/index.html", [
        (r'(<span id="current-index">\d+</span><i></i><span>)\d+(</span>)', r'\g<1>{n}\g<2>'),
        (r'(<meta (?:name|property)="(?:description|og:description)" content="[^"]*?)\b\d+( 个项目)', r'\g<1>{n}\g<2>'),
    ]),
    ("archive/index.html", [
        (r'(<span id="archive-count">\d+ / )\d+(</span>)', r'\g<1>{n2}\g<2>'),
    ]),
    ("surf/index.html", [
        (r'(<meta (?:name|property)="(?:description|og:description)" content="[^"]*?)\b\d+( 个项目)', r'\g<1>{n}\g<2>'),
    ]),
    ("index.html", [
        (r'(<meta (?:name|property)="(?:description|og:description)" content="[^"]*?)\b\d+( 个项目)', r'\g<1>{n}\g<2>'),
    ]),
    ("data/site.js", [
        (r'(    intro: ")\d+( 个项目)', r'\g<1>{n}\g<2>'),
    ]),
]


def sync_counts(items, check_only=False):
    """把项目总数同步到计数器 / meta 描述 / site.intro。

    check_only=True 时只报漂移，不改文件。
    """
    n = len(items)
    n2 = "%02d" % n
    drift = []
    for rel, rules in COUNT_TARGETS:
        path = os.path.join(ROOT, rel)
        html = open(path, encoding="utf-8").read()
        new = html
        for pattern, template in rules:
            new = re.sub(pattern, template.format(n=n, n2=n2), new)
        if new == html:
            continue
        if check_only:
            drift.append("%s 里的项目总数与 data/site.js（%d 条）不一致" % (rel, n))
            continue
        open(path, "w", encoding="utf-8").write(new)
        print("已更新 %s 的项目总数（%d）" % (rel, n))
    return drift


def main():
    check_only = "--check" in sys.argv
    data = load_data()
    items = data.get("items", [])
    if not items:
        sys.exit("data/site.js 里没有 items")

    changed = []
    for rel, name, render, indent in BLOCKS:
        path = os.path.join(ROOT, rel)
        html = open(path, encoding="utf-8").read()
        b, e = BEGIN % name, END % name
        if b not in html or e not in html:
            sys.exit("%s 里找不到 %s 标记" % (rel, name))

        start = html.index(b) + len(b)
        end = html.index(e)
        wanted = "\n".join((" " * indent) + render(item) for item in items)
        if html[start:end].strip("\n") == wanted.strip("\n"):
            print("%-22s %s 已是最新（%d 条）" % (rel, name, len(items)))
            continue

        if check_only:
            changed.append("%s 的 %s 区块与 data/site.js 不一致" % (rel, name))
            continue

        html = html[:start] + "\n" + wanted + "\n" + html[end:]
        open(path, "w", encoding="utf-8").write(html)
        print("已更新 %s 的 %s 区块（%d 条）" % (rel, name, len(items)))

    if check_only:
        changed += sync_counts(items, check_only=True)
    else:
        sync_counts(items, check_only=False)

    if changed:
        sys.exit("\n".join(changed) + "\n—— 跑 python3 tools/build_data.py 同步")

    # 顺带提醒：图片存不存在、ratio 对不对
    for item in items:
        p = os.path.join(ROOT, item.get("src", ""))
        if item.get("src") and not os.path.exists(p):
            print("  ! 图片不存在：%s" % item.get("src"))
        elif item.get("ratio"):
            size = image_size(p)
            if size:
                derived = guess_ratio(size[0], size[1])
                if derived != item["ratio"]:
                    print("  ! %s 的 ratio 写的是 %s，按图片尺寸应该是 %s"
                          % (item.get("id"), item["ratio"], derived))


if __name__ == "__main__":
    main()
