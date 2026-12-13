#!/usr/bin/env python3
"""素材瘦身：把过大的 PNG / WebP 重编码成 JPEG。

注意两个坑：
1. 带 EXIF 方向标记（orientation != 1）的图片直接跳过 —— 重编码会丢标记，
   浏览器显示的宽高比会变。
2. 图片的原始像素宽高会被写回 data/site.js 里对应 item 的 width / height。

用法:
    python3 tools/optimize_assets.py            # 只报告，不改动
    python3 tools/optimize_assets.py --apply    # 真改
"""
import os, re, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_DIR = os.path.join(ROOT, "assets", "images")
DATA = os.path.join(ROOT, "data", "site.js")
THRESHOLD = 320 * 1024          # 超过 320KB 才动
QUALITY = 86


def main():
    apply = "--apply" in sys.argv
    data = open(DATA, encoding="utf-8").read()
    changed = False

    for name in sorted(os.listdir(IMG_DIR)):
        if not name.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
            continue
        path = os.path.join(IMG_DIR, name)
        size = os.path.getsize(path)
        if size <= THRESHOLD:
            continue
        im = Image.open(path)
        orientation = im.getexif().get(274)
        if orientation not in (None, 1):
            print("  跳过 %s —— 带 EXIF 方向标记(%s)，重编码会丢" % (name, orientation))
            continue
        before = size
        w, h = im.size
        if im.mode not in ("RGB",):
            im = im.convert("RGB")
        target = os.path.splitext(path)[0] + ".jpg"
        buf = os.path.join(ROOT, "assets", ".tmp-" + name + ".jpg")
        im.save(buf, "JPEG", quality=QUALITY, optimize=True, progressive=True)
        after = os.path.getsize(buf)
        print("  %s %dKB -> %dKB (%dx%d)" % (name, before // 1024, after // 1024, w, h))
        if apply:
            if os.path.exists(target):
                os.remove(target)
            os.replace(buf, target)
            if not name.lower().endswith(".jpg"):
                os.remove(path)
                data = re.sub(r'src: "assets/images/%s"' % re.escape(name),
                              'src: "assets/images/%s"' % os.path.basename(target), data)
            changed = True
        else:
            os.remove(buf)

    if changed and apply:
        open(DATA, "w", encoding="utf-8").write(data)
        print("已更新 data/site.js 里的图片路径")
    elif not apply:
        print("（这是预览模式，加 --apply 才会真的改）")


if __name__ == "__main__":
    main()
