#!/usr/bin/env python3
"""几何级保真校验：基线版 vs 当前版，逐元素比对。

用法:
    python3 tools/verify_fidelity.py [基线URL] [当前URL] [--allow-content]

比对内容：
  * 每个元素的 x / y / w / h（容差 0.6px）
  * 每个元素的关键计算样式（字号 / 字重 / 字族 / 颜色 / 背景 / 字距 / 行高 /
    透明度 / display / position / text-transform / transform）
  * 页面总高、元素总数
  * 每张图的 naturalWidth / naturalHeight / 是否加载完成
  * 关键文本节点（当前序号 / 标签）
  * 所有图片拉下来比 md5

差异分两类：
  * 视觉回归（结构 / 几何 / 样式）—— 任何情况下都必须为 0
  * 内容变更（文字 / 图片 / title / 新增或删除的元素）—— 上传项目时属预期

元素按「DOM 路径」对齐，不是按下标：
  路径形如 body>main.lookback>section.gallery>div>article:nth-of-type(3)>small。
  按下标对齐的话，往轨道里插一张新卡片，后面所有元素都会错位一位，
  比出来的全是假警报（拿基线的计数器去比当前版的新卡片）。
  按路径对齐，多出来的卡片会被如实报成「新增元素」，其余元素一一对应。

  同理，一个容器因为多了一张卡而变尺寸（轨道宽度、轮播循环长度），
  是内容带来的尺寸变化 —— 归到内容变更，但会明确报出来，不藏着。

为了让结果可复现，注入脚本把 performance.now() 固定、并把所有 CSS 动画
暂停在固定时刻 —— 否则跑马灯/呼吸动画会让每次快照的相位不同。

退出码非 0 表示有视觉回归。
"""
import re
import sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("-") else "http://127.0.0.1:4180"
CUR  = sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith("-") else "http://127.0.0.1:4181"
ALLOW_CONTENT = "--allow-content" in sys.argv

TOL = 0.6
VISUAL_KINDS = ("structure", "geometry", "style")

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
  const FIXED = 1000;
  try { performance.now = () => FIXED; } catch (e) {}
})()
"""

SNAPSHOT = """
() => {
  try {
    document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = 10000; } catch (e) {} });
  } catch (e) {}

  const r2 = v => Math.round(v * 100) / 100;
  const STYLE_PROPS = ['fontSize','fontWeight','fontFamily','color','backgroundColor',
                        'letterSpacing','lineHeight','opacity','display','position',
                        'textTransform','textDecorationLine','borderTopWidth',
                        'borderBottomWidth','paddingTop','marginTop','transform'];

  // DOM 路径：把两版的元素一一对上，插入元素不会造成整体错位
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
      parent: e.parentElement ? pathOf(e.parentElement) : '',
      tag: e.tagName.toLowerCase(),
      cls: (typeof e.className === 'string' ? e.className : '') || '',
      x: r2(r.left), y: r2(r.top), w: r2(r.width), h: r2(r.height),
      // 完整 textContent：文字被拆进子元素、或容器里多了内容，都能被认出来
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


def values_close(a, b, tol=0.05):
    """样式值比较。

    transform 这类值是逐帧算出来的浮点数，两次快照的帧数差一帧就会差 0.0001px。
    纯字符串比较会把它误报成回归，所以数值按容差比、非数值按字符串比。

    3D 卡片流（surf）的 transform 是 matrix3d：前 12 个数是缩放 / 旋转，
    后 3 个是平移。帧相位不同会让平移量差零点几像素 —— 平移按 0.6px 比，
    缩放旋转按 0.01 比，这样「真的动了版式」和「差了一帧」能分开。
    """
    if a == b:
        return True
    na = re.findall(r"-?\d+(?:\.\d+)?", a)
    nb = re.findall(r"-?\d+(?:\.\d+)?", b)
    if not na or not nb or len(na) != len(nb):
        return False
    if re.sub(r"[\d.\-]", "", a) != re.sub(r"[\d.\-]", "", b):
        return False
    if len(na) == 16:                      # matrix3d
        head_ok = all(abs(float(x) - float(y)) <= 0.01
                      for x, y in zip(na[:12], nb[:12]))
        tail_ok = all(abs(float(x) - float(y)) <= 0.6
                      for x, y in zip(na[12:15], nb[12:15]))
        return head_ok and tail_ok
    if len(na) == 6:                       # matrix(a,b,c,d,tx,ty)
        head_ok = all(abs(float(x) - float(y)) <= 0.01
                      for x, y in zip(na[:4], nb[:4]))
        tail_ok = all(abs(float(x) - float(y)) <= 0.6
                      for x, y in zip(na[4:6], nb[4:6]))
        return head_ok and tail_ok
    return all(abs(float(x) - float(y)) <= tol for x, y in zip(na, nb))


def child_map(els):
    """每个容器下面挂着哪些子元素。"""
    m = {}
    for e in els:
        m.setdefault(e.get("parent", ""), set()).add(e["key"])
    return m


def ancestors(key):
    """元素的祖先路径集合（不含自己）。"""
    parts = key.split(">")
    out = set()
    for i in range(1, len(parts)):
        out.add(">".join(parts[:i]))
    return out


def compare(a, b):
    diffs = []

    def add(kind, msg):
        diffs.append((kind, msg))

    ma = {e["key"]: e for e in a["els"]}
    mb = {e["key"]: e for e in b["els"]}
    order_a = [e["key"] for e in a["els"]]
    order_b = [e["key"] for e in b["els"]]

    added = [k for k in order_b if k not in ma]
    removed = [k for k in order_a if k not in mb]

    # 容器里多了/少了子元素 —— 这个容器和它下面的东西会跟着重新排布，
    # 尺寸变化是内容带来的，不是版式坏了。
    ca, cb = child_map(a["els"]), child_map(b["els"])
    changed_containers = {p for p in set(ca) | set(cb) if ca.get(p, set()) != cb.get(p, set())}

    def derived(key):
        """这个元素的尺寸/位置变化是不是由内容增减带来的。"""
        return bool(ancestors(key) & changed_containers) or key in changed_containers

    if added:
        add("added", "当前版新增 %d 个元素：%s%s"
            % (len(added), ", ".join(added[:8]), " ..." if len(added) > 8 else ""))
    if removed:
        add("removed", "当前版少了 %d 个元素：%s%s"
            % (len(removed), ", ".join(removed[:8]), " ..." if len(removed) > 8 else ""))

    if a["count"] != b["count"]:
        add("added" if added and not removed else "removed",
            "元素总数不同：基线 %d / 当前 %d" % (a["count"], b["count"]))

    if abs(a["height"] - b["height"]) > TOL:
        kind = "added" if (added or removed) else "geometry"
        add(kind, "页面总高不同：基线 %s / 当前 %s" % (a["height"], b["height"]))

    for key in order_a:
        if key not in mb:
            continue
        ea, eb = ma[key], mb[key]
        # 元素自身文字变了的话，它的盒子尺寸跟着变是必然的 —— 归到内容变更，
        # 不算布局回归。这样「改文案」和「改版式」才能被区分开。
        text_changed = ea["text"] != eb["text"]
        box_kind = "text" if text_changed else ("added" if derived(key) else "geometry")
        for dim in ("x", "y", "w", "h"):
            if abs(ea[dim] - eb[dim]) > TOL:
                add(box_kind, "元素 <%s class=%r> 的 %s：基线 %s / 当前 %s"
                    % (ea["tag"], ea["cls"], dim, ea[dim], eb[dim]))
        if text_changed:
            add("text", "元素 <%s> 文本不同：基线 %r / 当前 %r" % (ea["tag"], ea["text"], eb["text"]))
        if ea["src"] != eb["src"]:
            add("text", "元素 <%s> 图片路径不同：基线 %r / 当前 %r" % (ea["tag"], ea["src"], eb["src"]))
        if ea["cls"] != eb["cls"]:
            add("style", "元素 <%s> 的 class 不同：基线 %r / 当前 %r" % (ea["tag"], ea["cls"], eb["cls"]))
        for k, v in ea["style"].items():
            if not values_close(v, eb["style"].get(k, "")):
                if k in ("fontSize", "fontWeight", "fontFamily", "letterSpacing",
                         "lineHeight", "textTransform", "color", "backgroundColor"):
                    kind = box_kind
                else:
                    kind = "added" if derived(key) else "style"
                add(kind, "元素 <%s class=%r> 的样式 %s：基线 %r / 当前 %r"
                    % (ea["tag"], ea["cls"], k, v, eb["style"].get(k)))
        if len(diffs) > 80:
            add("structure", "... 差异过多，已截断")
            break

    if a["imgs"] != b["imgs"]:
        for i, (ia, ib) in enumerate(zip(a["imgs"], b["imgs"])):
            if ia != ib:
                add("text", "第 %d 张图不同：基线 %s / 当前 %s" % (i, ia, ib))
        if len(a["imgs"]) != len(b["imgs"]):
            add("added" if len(a["imgs"]) < len(b["imgs"]) else "removed",
                "图片数量不同：基线 %d / 当前 %d" % (len(a["imgs"]), len(b["imgs"])))

    for k in a["texts"]:
        if a["texts"][k] != b["texts"][k]:
            add("text", "文本 %s 不同：基线 %r / 当前 %r" % (k, a["texts"][k], b["texts"][k]))

    if a["title"] != b["title"]:
        add("title", "document.title 不同：基线 %r / 当前 %r" % (a["title"], b["title"]))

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
            diffs.append(("asset", "图片字节不同：%s 基线 %s / 当前 %s" % (url, ha[:12], hb[:12])))
    return diffs


def main():
    counts = {"structure": 0, "geometry": 0, "style": 0, "text": 0, "title": 0, "asset": 0,
              "added": 0, "removed": 0}
    all_assets = set()
    load_errors = []

    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--force-color-profile=srgb"])
        for name, path, w, h in PAGES:
            ctx_a = browser.new_context(viewport={"width": w, "height": h})
            ctx_b = browser.new_context(viewport={"width": w, "height": h})
            pg_a = ctx_a.new_page()
            pg_b = ctx_b.new_page()
            for pg in (pg_a, pg_b):
                pg.add_init_script(INIT)
            try:
                pg_a.goto(BASE + path, wait_until="networkidle", timeout=30000)
                pg_b.goto(CUR + path, wait_until="networkidle", timeout=30000)
            except Exception as e:
                load_errors.append("%s 加载失败：%s" % (name, str(e).splitlines()[0]))
                counts["structure"] += 1
                ctx_a.close(); ctx_b.close()
                continue

            pg_a.wait_for_timeout(1400)
            pg_b.wait_for_timeout(1400)
            diffs = compare(pg_a.evaluate(SNAPSHOT), pg_b.evaluate(SNAPSHOT))

            # 交互后再比一次：滚一格，看序号和位置是否完全一致
            for pg in (pg_a, pg_b):
                try:
                    pg.eval_on_selector("#gallery-viewport, #surf-stage",
                                        "el => el.dispatchEvent(new WheelEvent('wheel', {deltaY: 320, bubbles: true, cancelable: true}))")
                except Exception:
                    pass
            pg_a.wait_for_timeout(1600)
            pg_b.wait_for_timeout(1600)
            diffs += compare(pg_a.evaluate(SNAPSHOT), pg_b.evaluate(SNAPSHOT))

            for pg in (pg_a, pg_b):
                for u in pg.evaluate("() => [...document.images].map(i => i.src)"):
                    all_assets.add(u)

            visual = [d for d in diffs if d[0] in VISUAL_KINDS]
            content = [d for d in diffs if d[0] not in VISUAL_KINDS]
            for kind, _ in diffs:
                counts[kind] = counts.get(kind, 0) + 1

            flag = "OK  " if not diffs else ("~~  " if ALLOW_CONTENT else "!!  ")
            print(flag + "%-12s %s" % (name, path))
            shown = 0
            for kind, msg in diffs:
                if kind not in VISUAL_KINDS:
                    continue
                if shown < 10:
                    print("      [%s] %s" % (kind, msg))
                    shown += 1
            if shown >= 10:
                print("       ... 共 %d 处视觉差异" % len(visual))
            # 内容变更也报出来（压成一行），别让人以为「没差异」
            if content:
                kinds = {}
                for kind, _ in content:
                    kinds[kind] = kinds.get(kind, 0) + 1
                detail = "、".join("%s %d" % (k, v) for k, v in sorted(kinds.items()))
                print("       内容变更 %d 处（%s）" % (len(content), detail))
                for kind, msg in content[:3]:
                    print("         [%s] %s" % (kind, msg))
            ctx_a.close()
            ctx_b.close()

        browser.close()

    asset_diffs = compare_assets(all_assets)
    counts["asset"] = len(asset_diffs)
    for d in asset_diffs:
        print("      [asset]", d[1])

    visual_total = counts["structure"] + counts["geometry"] + counts["style"]
    content_total = (counts["text"] + counts["title"] + counts["asset"]
                     + counts["added"] + counts["removed"])

    print()
    for e in load_errors:
        print("  !!", e)
    print("视觉回归  结构 %d / 几何 %d / 样式 %d  —— 必须全为 0"
          % (counts["structure"], counts["geometry"], counts["style"]))
    print("内容变更  文字 %d / title %d / 图片字节 %d / 新增元素 %d / 删除元素 %d"
          % (counts["text"], counts["title"], counts["asset"], counts["added"], counts["removed"]))

    if ALLOW_CONTENT:
        print("模式 --allow-content：只把视觉回归当失败")
        code = 1 if visual_total else 0
    else:
        print("模式 严格：任何差异都算失败。纯内容变更请加 --allow-content")
        code = 1 if (visual_total + content_total) else 0
    print("退出码：", code)
    sys.exit(code)


if __name__ == "__main__":
    main()
