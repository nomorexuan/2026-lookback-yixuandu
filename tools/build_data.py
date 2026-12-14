#!/usr/bin/env python3
"""把 data/site.js 的内容同步到各页面里静态写死的内容块。

用法:
    python3 tools/build_data.py            # 生成 / 更新
    python3 tools/build_data.py --check    # 只检查是否过期（有漂移就报错，不改文件）

同步规则：
  * timeline/index.html 的 BEGIN:SLIDES ... END:SLIDES 区块 -> 18 张卡片
        <article class="slide slide--{ratio}"><span>{序号}</span>
        <img src="{src}" alt="{alt}" />
        <small>{phase} (<span class="phase-month" style="color:{阶段色}">{month}</span>)</small>
        </article>
        月份的阶段色从 data/site.js 的 phases 里查（month + year 对上才有颜色）。
  * surf/index.html 的 BEGIN:CARDS ... END:CARDS 区块 -> 18 张卡片
        <article class="surf-card"><img src="{src}" alt="{alt}" /></article>
  * ratio 没填时按图片实际像素比例自动判断（portrait / landscape / tall / square）

archive 页是运行时直接读 data/site.js 的，不经过这里。
"""
import os, re, subprocess, sys, json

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


HEX = re.compile(r"^#[0-9a-fA-F]{6}$")


def phase_map(data):
    """(month, year) -> 阶段色。颜色只认 #RRGGBB，其余一律当成没颜色。"""
    out = {}
    for phase in data.get("phases", []) or []:
        color = str(phase.get("color", "") or "")
        key = (phase.get("month"), phase.get("year"))
        if HEX.match(color) and key not in out:
            out[key] = color
    return out


def month_html(item, phases):
    """月份小字：能查到阶段色就套一层带颜色的 span。"""
    month = item.get("month", "")
    color = phases.get((item.get("month"), item.get("year")))
    if not color:
        return month
    return '<span class="phase-month" style="color:%s">%s</span>' % (color, month)


def slide_line(item, phases):
    return ('<article class="slide slide--%s"><span>%s</span>'
            '<img src="../%s" alt="%s"%s /><small>%s (%s)</small></article>'
            % (ratio_of(item), str(int(item.get("id", "0"))), item.get("src", ""),
               item.get("alt", ""), size_attrs(item),
               item.get("phase", ""), month_html(item, phases)))


def card_line(item, phases):
    return ('<article class="surf-card"><img src="../%s" alt="%s"%s /></article>'
            % (item.get("src", ""), item.get("alt", ""), size_attrs(item)))


BLOCKS = [
    ("timeline/index.html", "SLIDES", slide_line, 12),
    ("surf/index.html", "CARDS", card_line, 10),
]


def main():
    check_only = "--check" in sys.argv
    data = load_data()
    items = data.get("items", [])
    if not items:
        sys.exit("data/site.js 里没有 items")

    changed = []
    phases = phase_map(data)
    for rel, name, render, indent in BLOCKS:
        path = os.path.join(ROOT, rel)
        html = open(path, encoding="utf-8").read()
        b, e = BEGIN % name, END % name
        if b not in html or e not in html:
            sys.exit("%s 里找不到 %s 标记" % (rel, name))

        start = html.index(b) + len(b)
        end = html.index(e)
        wanted = "\n".join((" " * indent) + render(item, phases) for item in items)
        if html[start:end].strip("\n") == wanted.strip("\n"):
            print("%-22s %s 已是最新（%d 条）" % (rel, name, len(items)))
            continue

        if check_only:
            changed.append("%s 的 %s 区块与 data/site.js 不一致" % (rel, name))
            continue

        html = html[:start] + "\n" + wanted + "\n" + html[end:]
        open(path, "w", encoding="utf-8").write(html)
        print("已更新 %s 的 %s 区块（%d 条）" % (rel, name, len(items)))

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
