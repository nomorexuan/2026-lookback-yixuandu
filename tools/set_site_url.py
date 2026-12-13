#!/usr/bin/env python3
"""把 HTML / robots.txt / sitemap.xml 里的 __SITE__ 占位符换成正式域名。

__SITE__ 会被替换成「协议 + 域名 + 仓库路径」的整体，例如：
    https://nomorexuan.github.io/2026-lookback-yixuandu
所以 HTML 里写 __SITE__/assets/og/home.jpg 展开就是一个完整绝对地址。

用法:
    python3 tools/set_site_url.py https://nomorexuan.github.io/2026-lookback-yixuandu
    python3 tools/set_site_url.py --reset     # 换域名前先还原成占位符
    python3 tools/set_site_url.py --show       # 只看当前状态
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TARGETS = ["index.html", "404.html", "surf/index.html", "timeline/index.html",
           "project/index.html", "robots.txt", "sitemap.xml"]

# 已知的正式地址（--reset 用它还原）
KNOWN = "https://nomorexuan.github.io/2026-lookback-yixuandu"


def read(rel):
    path = os.path.join(ROOT, rel)
    if not os.path.exists(path):
        return None
    return open(path, encoding="utf-8").read()


def write(rel, text):
    open(os.path.join(ROOT, rel), "w", encoding="utf-8").write(text)


def show():
    found = False
    for rel in TARGETS:
        text = read(rel)
        if text is None:
            continue
        n = text.count("__SITE__")
        if n:
            found = True
            print("%-22s %d 处 __SITE__（未设置）" % (rel, n))
    if not found:
        print("当前状态：已设置为", KNOWN)


def reset():
    for rel in TARGETS:
        text = read(rel)
        if text is None:
            continue
        new = text.replace(KNOWN, "__SITE__")
        if new != text:
            write(rel, new)
            print("已还原", rel)


def set_site(site):
    site = site.rstrip("/")
    if not site.startswith("http"):
        site = "https://" + site
    changed = 0
    for rel in TARGETS:
        text = read(rel)
        if text is None:
            continue
        if "__SITE__" not in text:
            continue
        write(rel, text.replace("__SITE__", site))
        changed += 1
        print("已更新", rel)
    if not changed:
        print("没有找到 __SITE__ 占位符（可能已经设置过了）")


if __name__ == "__main__":
    arg = sys.argv[1] if len(sys.argv) > 1 else ""
    if arg in ("-h", "--help"):
        print(__doc__)
    elif arg == "--show":
        show()
    elif arg == "--reset":
        reset()
    elif arg:
        set_site(arg)
    else:
        print(__doc__)
