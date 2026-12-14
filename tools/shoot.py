#!/usr/bin/env python3
"""逐页截图 + 控制台报错检查。

用法:
    python3 tools/shoot.py [base_url] [outdir] [page1,page2,...]
"""
import sys, os
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4178"
OUT  = sys.argv[2] if len(sys.argv) > 2 else "preview"
ONLY = [x for x in (sys.argv[3].split(",") if len(sys.argv) > 3 else []) if x]

PAGES = [
    ("home",      "/index.html",                          1440, 900),
    ("home-m",    "/index.html",                           390, 844),
    ("surf",      "/surf/index.html",                     1440, 900),
    ("surf-m",    "/surf/index.html",                      390, 844),
    ("timeline",  "/timeline/index.html",                 1440, 900),
    ("timeline-m","/timeline/index.html",                  390, 844),
    ("archive",   "/archive/index.html?item=1",           1440, 900),
    ("archive-m", "/archive/index.html?item=18",           390, 844),
]
if ONLY:
    PAGES = [p for p in PAGES if p[0] in ONLY]

os.makedirs(OUT, exist_ok=True)
issues = 0
with sync_playwright() as p:
    browser = p.chromium.launch(args=["--force-color-profile=srgb"])
    for name, path, w, h in PAGES:
        ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
        pg = ctx.new_page()
        errors, failed, bad = [], [], []
        pg.on("console", lambda m: errors.append("console:" + m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errors.append("pageerror:" + str(e)))
        pg.on("requestfailed", lambda r: failed.append(r.url + " :: " + str(r.failure)))
        pg.on("response", lambda r: bad.append((r.status, r.url)) if r.status >= 400 else None)
        try:
            pg.goto(BASE + path, wait_until="networkidle", timeout=30000)
        except Exception as e:
            errors.append("goto:" + str(e))
        pg.wait_for_timeout(1200)
        pg.screenshot(path=os.path.join(OUT, name + ".png"))
        n = len(errors) + len(failed) + len(bad)
        issues += n
        print(("OK  " if not n else "!!  ") + "%-12s %s" % (name, path))
        for e in errors[:5]:
            print("      ", e)
        for f in failed[:5]:
            print("       FAIL", f)
        for b in bad[:5]:
            print("       HTTP", b)
        ctx.close()
    browser.close()
print()
print("总问题数：", issues)
sys.exit(1 if issues else 0)
