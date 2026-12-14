#!/usr/bin/env python3
"""几何级保真校验：基线版 vs 当前版，逐元素比对。

用法:
    python3 tools/verify_fidelity.py [基线URL] [当前URL]

比对内容：
  * 每个元素的 x / y / w / h（容差 0.6px）
  * 每个元素的关键计算样式（字号 / 字重 / 字族 / 颜色 / 背景 / 字距 / 行高 /
    透明度 / display / position / text-transform / transform）
  * 页面总高、元素总数
  * 每张图的 naturalWidth / naturalHeight / 是否加载完成
  * 关键文本节点（当前序号 / 标签）

元素按「DOM 路径」对齐，不是按下标：
  路径形如 body>main.lookback>section.gallery>div>article:nth-of-type(3)>small。
  这样在中间插入一个新元素（比如给月份小字加一层带颜色的 span），
  不会让后面所有元素错位，差异会被如实报成「新增元素」而不是一片假警报。

为了让结果可复现，注入脚本把 performance.now() 固定、并把所有 CSS 动画
暂停在固定时刻 —— 否则跑马灯/呼吸动画会让每次快照的相位不同。

退出码非 0 表示存在差异。
"""
import sys, json
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4180"
CUR  = sys.argv[2] if len(sys.argv) > 2 else "http://127.0.0.1:4181"

TOL = 0.6

PAGES = [
    ("home",      "/index.html",                         1440, 900),
    ("home-m",    "/index.html",                          390, 844),
    ("surf",      "/surf/index.html",                    1440, 900),
    ("surf-m",    "/surf/index.html",                     390, 844),
    ("timeline",  "/timeline/index.html",                1440, 900),
    ("timeline-m","/timeline/index.html",                 390, 844),
    ("archive-1", "/archive/index.html?item=1",          1440, 900),
    ("archive-9", "/archive/index.html?item=9",          1440, 900),
    ("archive-18","/archive/index.html?item=18",         1440, 900),
]

INIT = """
(() => {
  // 固定时钟，保证两次快照的动画相位一致
  const FIXED = 1000;
  try { performance.now = () => FIXED; } catch (e) {}
})()
"""

SNAPSHOT = """
() => {
  // 暂停所有动画并固定到同一时刻
  try {
    document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = 10000; } catch (e) {} });
  } catch (e) {}

  const r2 = v => Math.round(v * 100) / 100;
  const STYLE_PROPS = ['fontSize','fontWeight','fontFamily','color','backgroundColor',
                        'letterSpacing','lineHeight','opacity','display','position',
                        'textTransform','textDecorationLine','borderTopWidth',
                        'borderBottomWidth','paddingTop','marginTop','transform'];

  // DOM 路径：用来把两版的元素一一对上，插入元素不会造成整体错位
  const pathOf = (el) => {
    const parts = [];
    let node = el;
    while (node && node.nodeType === 1) {
      let part = node.tagName.toLowerCase();
      if (node.id) {
        part += '#' + node.id;
      } else if (node.parentElement) {
        const sibs = [...node.parentElement.children].filter(c => c.tagName === node.tagName);
        if (sibs.length > 1) part += ':nth-of-type(' + (sibs.indexOf(node) + 1) + ')';
      }
      parts.unshift(part);
      node = node.parentElement;
    }
    return parts.join('>');
  };

  const els = [...document.querySelectorAll('body *')];
  const rows = els.map(e => {
    const r = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    const st = {};
    STYLE_PROPS.forEach(p => { st[p] = cs[p]; });
    return {
      key: pathOf(e),
      tag: e.tagName.toLowerCase(),
      cls: (typeof e.className === 'string' ? e.className : '') || '',
      x: r2(r.left), y: r2(r.top), w: r2(r.width), h: r2(r.height),
      // 用完整 textContent，这样「文字被拆进子元素」的改动也能被认出来
      text: (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120),
      src: e.tagName === 'IMG' ? (e.getAttribute('src') || '') : '',
      style: st
    };
  });

  const imgs = [...document.images].map(i => ({
    src: i.getAttribute('src') || '',
    nw: i.naturalWidth, nh: i.naturalHeight,
    complete: i.complete
  }));

  const pick = sel => {
    const n = document.querySelector(sel);
    return n ? (n.textContent || '').trim() : null;
  };

  return {
    count: rows.length,
    height: document.documentElement.scrollHeight,
    els: rows,
    imgs: imgs,
    texts: {
      currentIndex: pick('#current-index'),
      surfLabel: pick('#surf-label'),
      archiveCount: pick('#archive-count'),
      archiveTag: pick('#archive-tag'),
      archiveNumber: pick('#archive-number'),
      railMeta: pick('#rail-meta'),
      captionTitle: pick('#caption-title')
    },
    title: document.title
  };
}
"""


def grab(page, path):
    page.goto(BASE + path if page.contexts[0] is None else path, wait_until="networkidle")
    page.wait_for_timeout(1200)
    return page.evaluate(SNAPSHOT)


def compare(name, a, b):
    diffs = []

    # 按 DOM 路径对齐：只有路径对得上的元素才逐项比
    ma = {e["key"]: e for e in a["els"]}
    mb = {e["key"]: e for e in b["els"]}
    order_a = [e["key"] for e in a["els"]]
    order_b = [e["key"] for e in b["els"]]

    added = [k for k in order_b if k not in ma]
    removed = [k for k in order_a if k not in mb]
    if added:
        diffs.append("当前版新增 %d 个元素：%s%s"
                     % (len(added), ", ".join(added[:8]), " ..." if len(added) > 8 else ""))
    if removed:
        diffs.append("当前版少了 %d 个元素：%s%s"
                     % (len(removed), ", ".join(removed[:8]), " ..." if len(removed) > 8 else ""))

    if a["count"] != b["count"]:
        diffs.append("元素总数不同：基线 %d / 当前 %d" % (a["count"], b["count"]))

    if abs(a["height"] - b["height"]) > TOL:
        diffs.append("页面总高不同：基线 %s / 当前 %s" % (a["height"], b["height"]))

    for key in order_a:
        if key not in mb:
            continue
        ea, eb = ma[key], mb[key]
        for dim in ("x", "y", "w", "h"):
            if abs(ea[dim] - eb[dim]) > TOL:
                diffs.append("元素 <%s class=%r> 的 %s：基线 %s / 当前 %s"
                             % (ea["tag"], ea["cls"], dim, ea[dim], eb[dim]))
        if ea["text"] != eb["text"]:
            diffs.append("元素 <%s> 文本不同：基线 %r / 当前 %r" % (ea["tag"], ea["text"], eb["text"]))
        if ea["src"] != eb["src"]:
            diffs.append("元素 <%s> 图片路径不同：基线 %r / 当前 %r" % (ea["tag"], ea["src"], eb["src"]))
        if ea["cls"] != eb["cls"]:
            diffs.append("元素 <%s> 的 class 不同：基线 %r / 当前 %r" % (ea["tag"], ea["cls"], eb["cls"]))
        for k, v in ea["style"].items():
            if v != eb["style"].get(k):
                diffs.append("元素 <%s class=%r> 的样式 %s：基线 %r / 当前 %r"
                             % (ea["tag"], ea["cls"], k, v, eb["style"].get(k)))
        if len(diffs) > 40:
            diffs.append("... 差异过多，已截断")
            break

    if a["imgs"] != b["imgs"]:
        for i, (ia, ib) in enumerate(zip(a["imgs"], b["imgs"])):
            if ia != ib:
                diffs.append("第 %d 张图不同：基线 %s / 当前 %s" % (i, ia, ib))
        if len(a["imgs"]) != len(b["imgs"]):
            diffs.append("图片数量不同：基线 %d / 当前 %d" % (len(a["imgs"]), len(b["imgs"])))

    for k in a["texts"]:
        if a["texts"][k] != b["texts"][k]:
            diffs.append("文本 %s 不同：基线 %r / 当前 %r" % (k, a["texts"][k], b["texts"][k]))

    if a["title"] != b["title"]:
        diffs.append("document.title 不同：基线 %r / 当前 %r" % (a["title"], b["title"]))

    return diffs


def compare_assets(urls):
    """图片字节级比对。

    有些素材是动画 WebP，两次截图会落在不同帧上，光看截图会误判。
    这里直接拉两边的文件比 md5 —— 文件一样，动画相位不同也不会被误报成回归。
    """
    import hashlib, urllib.request

    diffs = []
    for url in sorted(urls):
        if not url.startswith("http"):
            continue
        def fetch(target):
            try:
                with urllib.request.urlopen(target, timeout=20) as r:
                    return hashlib.md5(r.read()).hexdigest()
            except Exception as e:
                return "ERR:%s" % e
        ha = fetch(BASE + url)
        hb = fetch(CUR + url)
        if ha != hb:
            diffs.append("图片字节不同：%s 基线 %s / 当前 %s" % (url, ha[:12], hb[:12]))
    return diffs


def main():
    report = []
    total = 0
    all_assets = set()
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--force-color-profile=srgb"])
        for name, path, w, h in PAGES:
            ctx_a = browser.new_context(viewport={"width": w, "height": h})
            ctx_b = browser.new_context(viewport={"width": w, "height": h})
            pg_a = ctx_a.new_page(); pg_b = ctx_b.new_page()
            for pg in (pg_a, pg_b):
                pg.add_init_script(INIT)
            try:
                pg_a.goto(BASE + path, wait_until="networkidle", timeout=30000)
                pg_b.goto(CUR + path, wait_until="networkidle", timeout=30000)
            except Exception as e:
                print("!! %s 加载失败：%s" % (name, e))
                total += 1
                ctx_a.close(); ctx_b.close()
                continue
            pg_a.wait_for_timeout(1400); pg_b.wait_for_timeout(1400)
            snap_a = pg_a.evaluate(SNAPSHOT)
            snap_b = pg_b.evaluate(SNAPSHOT)
            diffs = compare(name, snap_a, snap_b)

            # 交互后再比一次：拖一下 / 滚一格，看序号和位置是否完全一致
            wheel_sel = "#gallery-viewport, #surf-stage"
            for pg in (pg_a, pg_b):
                try:
                    pg.eval_on_selector(wheel_sel, "el => el.dispatchEvent(new WheelEvent('wheel', {deltaY: 320, bubbles: true, cancelable: true}))")
                except Exception:
                    pass
            pg_a.wait_for_timeout(1600); pg_b.wait_for_timeout(1600)
            snap_a2 = pg_a.evaluate(SNAPSHOT)
            snap_b2 = pg_b.evaluate(SNAPSHOT)
            diffs2 = compare(name + " (滚轮后)", snap_a2, snap_b2)
            diffs += diffs2

            # 图片字节比对
            for pg in (pg_a, pg_b):
                for u in pg.evaluate("() => [...document.images].map(i => i.src)"):
                    all_assets.add(u)
            total += len(diffs)
            print(("OK  " if not diffs else "!!  ") + "%-12s %s" % (name, path))
            for d in diffs[:12]:
                print("      ", d)
            if len(diffs) > 12:
                print("       ... 共 %d 处差异" % len(diffs))
            ctx_a.close(); ctx_b.close()
        browser.close()
    asset_diffs = compare_assets(all_assets)
    print()
    if asset_diffs:
        print("图片字节比对：")
        for d in asset_diffs:
            print("      ", d)
    else:
        print("图片字节比对：%d 个文件全部一致（含动画 WebP）" % len(all_assets))
    total += len(asset_diffs)
    print()
    print("总差异数：", total)
    sys.exit(1 if total else 0)


if __name__ == "__main__":
    main()
