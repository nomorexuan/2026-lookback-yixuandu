#!/usr/bin/env python3
"""生成 1200x630 分享卡 -> assets/og/*.jpg

用法:
    python3 tools/make_og_cards.py            # 生成首页 / SURF / TIMELINE 三张
    python3 tools/make_og_cards.py --project   # 再给每个项目生成一张
依赖: playwright + chromium
"""
import os, sys, urllib.parse
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TPL = os.path.join(ROOT, "tools", "og-card.html")
OUT = os.path.join(ROOT, "assets", "og")

PHASES = ["#D7442E", "#2B4C7E", "#C08A1E", "#2F6B57"]


def q(**kw):
    return urllib.parse.urlencode(kw)


CARDS = [
    ("home", dict(
        kicker="2026 · ANNUAL REVIEW", year="2026", zh="年度回顾", en="THE LOOKBACK",
        stats="18 PROJECTS|4 PHASES|12 MONTHS", colors=",".join(PHASES),
        photo=os.path.join(ROOT, "assets", "images", "01.jpg"))),
    ("surf", dict(
        kicker="SURF · IMMERSIVE GALLERY", year="2026", zh="沉浸翻阅", en="SURF",
        stats="DRAG TO EXPLORE|18 PROJECTS", colors=",".join(PHASES),
        photo=os.path.join(ROOT, "assets", "images", "07.jpg"))),
    ("timeline", dict(
        kicker="TIMELINE · 2025 — 2026", year="2026", zh="按时间看", en="TIMELINE",
        stats="4 PHASES|12 MONTHS", colors=",".join(PHASES),
        photo=os.path.join(ROOT, "assets", "images", "12.jpg"))),
]


def main():
    os.makedirs(OUT, exist_ok=True)
    cards = list(CARDS)

    if "--project" in sys.argv:
        import re
        src = open(os.path.join(ROOT, "data", "site.js"), encoding="utf-8").read()
        for m in re.finditer(r'id:\s*"(\d+)"[^}]*?slug:\s*"([^"]+)"[^}]*?title:\s*"([^"]*)"[^}]*?src:\s*"([^"]+)"',
                             src, re.S):
            pid, slug, title, imgsrc = m.groups()
            img = os.path.join(ROOT, imgsrc)
            if not os.path.exists(img):
                continue
            cards.append(("project-" + slug, dict(
                kicker="PROJECT " + pid + " · 2026", year=pid, zh=title,
                en=slug.upper().replace("-", " "), stats="THE LOOKBACK 2026",
                colors=",".join(PHASES), photo=img)))

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
        for name, params in cards:
            page.goto("file://" + TPL + "?" + q(**params))
            page.wait_for_function("() => document.body.getAttribute('data-ready') === '1'", timeout=10000)
            page.wait_for_timeout(250)
            target = os.path.join(OUT, name + ".jpg")
            page.screenshot(path=target, type="jpeg", quality=88)
            print("  ", os.path.relpath(target, ROOT), os.path.getsize(target) // 1024, "KB")
        browser.close()


if __name__ == "__main__":
    main()
