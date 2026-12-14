#!/usr/bin/env python3
"""生成 1200x630 社交分享卡 -> assets/og.jpg

用法:
    python3 tools/make_og_card.py
依赖: playwright + chromium
"""
import os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "og.jpg")

HTML = """<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html, body { margin:0; width:1200px; height:630px; overflow:hidden; }
  body {
    background:#f9f9f9; color:#111;
    font-family:"Helvetica Neue",Helvetica,Arial,"PingFang SC","Microsoft YaHei",sans-serif;
    padding:64px 72px 0; display:flex; flex-direction:column;
  }
  .top { display:flex; justify-content:space-between; align-items:baseline;
         font-size:19px; font-weight:700; letter-spacing:-.02em; text-transform:uppercase; }
  .mark { font-size:30px; font-weight:700; letter-spacing:-.05em; }
  .mark sup { font-size:.45em; vertical-align:super; }
  .rule { height:1px; background:rgba(0,0,0,.16); margin-top:24px; }
  .body { flex:1; display:flex; flex-direction:column; justify-content:center; }
  h1 { margin:0; font-size:26px; font-weight:700; letter-spacing:-.01em; }
  .year { margin:6px 0 0; font-size:210px; font-weight:700; letter-spacing:-.05em; line-height:.82; }
  .zh { margin:22px 0 0; font-size:46px; font-weight:700; letter-spacing:-.01em; }
  .en { margin:14px 0 0; font-size:15px; letter-spacing:.22em; color:rgba(0,0,0,.5); }
  .foot { display:flex; justify-content:space-between; align-items:flex-end;
          padding-bottom:52px; font-size:14px; letter-spacing:.16em; color:rgba(0,0,0,.5); }
  .bar { position:absolute; left:0; bottom:0; width:100%; height:12px; background:#111; }
</style></head>
<body>
  <div class="top"><span>The Lookback</span><span class="mark">BetterOff<sup>&reg;</sup></span></div>
  <div class="rule"></div>
  <div class="body">
    <h1>年度回顾</h1>
    <p class="year">2026</p>
    <p class="zh">18 个项目，一整年。</p>
    <p class="en">THE LOOKBACK &mdash; ANNUAL REVIEW</p>
  </div>
  <div class="foot"><span>YIXUAN DU &mdash; VISUAL DESIGNER</span><span>2025 &ndash; 2026</span></div>
  <div class="bar"></div>
</body></html>
"""


def main():
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    tmp = os.path.join(ROOT, "assets", ".og-card.html")
    open(tmp, "w", encoding="utf-8").write(HTML)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
        page.goto("file://" + tmp)
        page.wait_for_timeout(500)
        page.screenshot(path=OUT, type="jpeg", quality=90)
        browser.close()
    os.remove(tmp)
    print("assets/og.jpg", os.path.getsize(OUT) // 1024, "KB")


if __name__ == "__main__":
    main()
