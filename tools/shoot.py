#!/usr/bin/env python3
"""逐页截图 + 控制台错误检查。
用法: python3 tools/shoot.py [base_url] [outdir] [page1,page2,...]"""
import sys, os, json
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4178"
OUT  = sys.argv[2] if len(sys.argv) > 2 else "preview"
ONLY = [x for x in (sys.argv[3].split(",") if len(sys.argv) > 3 else []) if x]

PAGES = [
    ("index",      "/index.html",                            1440, 900),
    ("index-m",    "/index.html",                             390, 844),
    ("surf",       "/surf/index.html",                       1440, 900),
    ("surf-m",     "/surf/index.html",                        390, 844),
    ("timeline",   "/timeline/index.html",                   1440, 900),
    ("timeline-m", "/timeline/index.html",                    390, 844),
    ("project",    "/project/index.html?p=project-01",       1440, 900),
    ("project-m",  "/project/index.html?p=project-01",        390, 844),
    ("404",        "/404.html",                              1440, 900),
]
if ONLY:
    PAGES = [p for p in PAGES if p[0] in ONLY]

SCROLL_PAGES = {"index", "project", "timeline"}

os.makedirs(OUT, exist_ok=True)
report = []
with sync_playwright() as p:
    browser = p.chromium.launch(args=["--force-color-profile=srgb"])
    for name, path, w, h in PAGES:
        ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
        page = ctx.new_page()
        errors, failed, bad = [], [], []
        page.on("console", lambda m: errors.append("console:" + m.type + ":" + m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append("pageerror:" + str(e)))
        page.on("requestfailed", lambda r: failed.append(r.url + " :: " + str(r.failure)))
        page.on("response", lambda r: bad.append((r.status, r.url)) if r.status >= 400 else None)
        try:
            page.goto(BASE + path, wait_until="networkidle", timeout=30000)
        except Exception as e:
            errors.append("goto:" + str(e))
        page.wait_for_timeout(900)
        if name in SCROLL_PAGES:
            page.evaluate("""async () => {
                const h = document.body.scrollHeight;
                for (let y = 0; y < h; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); }
                window.scrollTo(0, 0);
            }""")
            page.wait_for_timeout(700)
        page.screenshot(path=os.path.join(OUT, name + ".png"), full_page=(name in ("index", "project")))
        report.append({"page": name, "path": path, "errors": errors, "http4xx": bad, "failed": failed})
        ctx.close()
    browser.close()

for r in report:
    flag = "OK " if not (r["errors"] or r["http4xx"] or r["failed"]) else "!! "
    print(flag, r["page"], r["path"])
    for e in r["errors"][:6]:
        print("     ", e)
    for b in r["http4xx"][:6]:
        print("      HTTP", b)
    for f in r["failed"][:6]:
        print("      FAIL", f)
issues = sum(len(r["errors"]) + len(r["http4xx"]) + len(r["failed"]) for r in report)
print("TOTAL ISSUES:", issues)
