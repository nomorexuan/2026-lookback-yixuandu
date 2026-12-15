#!/usr/bin/env python3
"""应用一份「项目上传单」到 data/site.js。

上传单可以是：
  * 一个 markdown 文件，里面含一个 ```json 代码块（推荐，见 docs/项目上传模版.md）
  * 一个纯 json 文件

语义：**只写上传单里出现过的字段**。
没出现的字段一律保持原值；写成 "" 表示清空。

用法:
    python3 tools/apply_upload.py docs/uploads/07-brand.md
    python3 tools/apply_upload.py sheet.json --dry-run     # 只看会改什么
    python3 tools/apply_upload.py sheet.json --no-build    # 不自动构建同步
"""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from build_data import (load_data, guess_ratio, image_size, write_items,   # noqa: E402
                       FIELDS, DEFAULTS)

DATA = os.path.join(ROOT, "data", "site.js")
ASSETS = os.path.join(ROOT, "assets")
IMG_EXT = (".jpg", ".jpeg", ".png", ".webp")

# 上传单里允许出现的字段：data/site.js 的字段 + 两个本地图片路径（不写进数据）。
# FIELDS 里故意不加 srcFile / detailFile —— write_items() 按 FIELDS 写回数据，多加会把它写进 site.js。
SHEET_FIELDS = set(FIELDS) | {"srcFile", "detailFile"}

TEXT_FIELDS = ["slug", "src", "alt", "phase", "month", "year", "ratio",
               "title", "titleEn", "role", "client", "summary", "outcome", "link", "detailSrc"]
INT_FIELDS = ["width", "height"]
LIST_FIELDS = ["deliverables", "tags", "body"]


def read_sheet(path):
    """读一张上传单。Word(.docx) / markdown / json 都支持。"""
    if path.lower().endswith(".docx"):
        return read_docx_sheet(path)
    raw = open(path, encoding="utf-8").read()
    if path.endswith(".json"):
        return json.loads(raw)
    blocks = re.findall(r"```json\s*(.+?)```", raw, re.S)
    if not blocks:
        blocks = re.findall(r"```\s*(\{.*?\})\s*```", raw, re.S)
    if not blocks:
        sys.exit("上传单里找不到 json 代码块")
    return json.loads(blocks[0])


def read_docx_sheet(path):
    """读 Word 上传单：第一张表格，第 1 列字段名、第 2 列填的值。

    留空 = 这个字段不动；写 - = 清空这个字段。
    """
    try:
        from docx import Document
    except ImportError:
        sys.exit("读 Word 上传单需要 python-docx：pip install python-docx")

    doc = Document(path)
    if not doc.tables:
        sys.exit("这个 Word 文件里没有表格 —— 用「项目上传模版.docx」那份")

    sheet = {}
    for row in doc.tables[0].rows[1:]:
        cells = [c.text.strip() for c in row.cells]
        if len(cells) < 2:
            continue
        name = cells[0].strip()
        if not name or name in ("字段", "field", "Field"):
            continue
        if name not in SHEET_FIELDS:
            continue
        value = cells[1].strip()
        if not value:
            continue              # 留空 = 不改
        sheet[name] = value
    if not sheet:
        sys.exit("Word 上传单里没读到任何字段（是不是没填第二列？）")
    if "id" not in sheet:
        sys.exit("Word 上传单里必须填 id（要改/加哪个项目）")
    return sheet


def as_list(value, sep=","):
    if value is None:
        return []
    if isinstance(value, list):
        return value
    return [v.strip() for v in str(value).split(sep) if v.strip()]


def guess_slug(title, fallback):
    """从标题猜一个 URL 短标识。中文标题不转拼音 —— 直接用编号兜底更干净。"""
    s = str(title or "").strip().lower()
    s = re.sub(r"[^a-z0-9\u4e00-\u9fff]+", "-", s)
    s = re.sub(r"-+", "-", s).strip("-")
    latin = re.sub(r"[^a-z0-9-]+", "", s)
    if not latin:
        return fallback
    return s


def stage_image(sheet, item, dry_run):
    """把上传单里的本地图片拷进 assets/，并同步宽高与比例。

    宽高必须跟着图走：timeline 的卡片高度由 CSS 固定，但 surf 的卡片是
    height:auto —— 宽高对不上，图片加载完卡片会跳一下。
    """
    source = sheet.get("srcFile")
    if not source:
        return {}, []

    source = os.path.abspath(os.path.expanduser(source))
    if not os.path.exists(source):
        sys.exit("找不到图片文件：%s" % source)

    ext = os.path.splitext(source)[1].lower()
    if ext not in IMG_EXT:
        sys.exit("不支持的图片格式：%s（支持 %s）" % (ext, " ".join(IMG_EXT)))

    target_name = sheet.get("src") or ""
    target_name = os.path.basename(target_name)
    if not target_name:
        target_name = "slide-%s%s" % (item.get("id", "00"), ext)
    target = os.path.join(ASSETS, target_name)

    notes = []
    if os.path.exists(target) and os.path.abspath(target) != source:
        notes.append("覆盖已有素材 %s" % target_name)

    old_src = item.get("src") or ""
    if old_src and old_src != "assets/" + target_name:
        old_path = os.path.join(ROOT, old_src)
        if os.path.exists(old_path):
            notes.append("旧素材 %s 留在 assets/ 里没引用了，确认新图没问题后可以删" % old_src)

    size = image_size(source)
    if not size:
        sys.exit("读不出图片尺寸：%s" % source)
    w, h = size

    exif_note = ""
    try:
        from PIL import Image
        with Image.open(source) as im:
            orientation = im.getexif().get(274)
            if orientation not in (None, 1):
                exif_note = ("⚠ 这张图带 EXIF 方向标记(%s)，浏览器会按标记旋转显示；"
                             "别对它做无标记的重编码，否则显示尺寸会变" % orientation)
                notes.append(exif_note)
    except Exception:
        pass

    kb = os.path.getsize(source) // 1024
    if kb > 400:
        notes.append("⚠ 这张图 %dKB，偏大；jpg q85 或 webp 通常能压到 1/3 以下" % kb)
    if ext == ".png" and kb > 250:
        notes.append("⚠ PNG %dKB，建议转成 jpg（会掉一点画质，介意就别转）" % kb)

    if not dry_run:
        os.makedirs(ASSETS, exist_ok=True)
        if os.path.abspath(source) != os.path.abspath(target):
            import shutil
            shutil.copy2(source, target)

    fields = {
        "src": "assets/" + target_name,
        "width": w,
        "height": h,
        "ratio": guess_ratio(w, h),
    }
    return fields, notes


def stage_detail_image(sheet, item, dry_run):
    """内部页长图：拷进 assets/，返回 detailSrc 字段。

    只在上传单写了 detailFile 时才动；写 detailSrc 可以指定文件名，
    不写就按编号生成 detail-<id>.<ext>。
    """
    source = sheet.get("detailFile")
    if not source:
        return {}, []

    source = os.path.abspath(os.path.expanduser(source))
    if not os.path.exists(source):
        sys.exit("找不到内部页长图：%s" % source)

    ext = os.path.splitext(source)[1].lower()
    if ext not in IMG_EXT:
        sys.exit("不支持的图片格式：%s（支持 %s）" % (ext, " ".join(IMG_EXT)))

    target_name = os.path.basename(sheet.get("detailSrc") or "")
    if not target_name:
        target_name = "detail-%s%s" % (item.get("id", "00"), ext)
    target = os.path.join(ASSETS, target_name)

    notes = []
    if os.path.exists(target) and os.path.abspath(target) != source:
        notes.append("覆盖已有素材 %s" % target_name)
    kb = os.path.getsize(source) // 1024
    if kb > 400:
        notes.append("⚠ 内部页长图 %dKB，偏大；长图本来就会大一些，自己判断要不要压" % kb)

    if not dry_run:
        os.makedirs(ASSETS, exist_ok=True)
        if os.path.abspath(source) != os.path.abspath(target):
            import shutil
            shutil.copy2(source, target)
    return {"detailSrc": "assets/" + target_name}, notes


def apply(sheet, dry_run=False):
    data = load_data()
    items = data.get("items", [])
    changes = []
    notes = []

    target_id = str(sheet.get("id") or "").strip()
    if not target_id:
        sys.exit("上传单必须写 id（要改/加哪个项目）")
    if target_id.isdigit():
        target_id = target_id.zfill(2)      # 写 "7" 也认成 "07"，别误建新条目

    index = None
    for i, it in enumerate(items):
        if str(it.get("id")) == str(target_id) or (sheet.get("slug") and it.get("slug") == sheet["slug"]):
            index = i
            break

    is_new = index is None
    if is_new:
        if any(str(it.get("id")) == str(target_id) for it in items):
            sys.exit("id %s 已存在" % target_id)
        item = {"id": str(target_id)}
        changes.append("新建项目 %s" % target_id)
    else:
        item = dict(items[index])

    # 图片：先处理，因为 src/width/height/ratio 会联动
    img_fields, img_notes = stage_image(sheet, item, dry_run)
    notes += img_notes

    det_fields, det_notes = stage_detail_image(sheet, item, dry_run)
    notes += det_notes
    img_fields.update(det_fields)

    for key in TEXT_FIELDS + INT_FIELDS:
        if key not in sheet:
            continue
        value = sheet[key]
        if value == "-":
            if key in INT_FIELDS:
                continue                  # 数字没法清空，跳过
            value = ""                   # 写 - = 清空这个字段
        elif key in INT_FIELDS:
            value = int(value)
        if item.get(key) != value:
            changes.append("%s: %r -> %r" % (key, item.get(key), value))
            item[key] = value

    for key in LIST_FIELDS:
        if key not in sheet:
            continue
        raw = sheet[key]
        if raw == "-":
            value = []                  # 写 - = 清空这个列表
        elif key == "body":
            value = as_list(raw, "\n")  # 正文按换行分段
        else:
            value = as_list(raw, ",")
        if item.get(key) != value:
            changes.append("%s: %r -> %r" % (key, item.get(key), value))
            item[key] = value

    for key, value in img_fields.items():
        if key in ("width", "height", "ratio", "detailSrc") and key in sheet:
            continue          # 上传单里显式写了就以上传单为准
        if item.get(key) != value:
            changes.append("%s: %r -> %r  (随图自动)" % (key, item.get(key), value))
            item[key] = value

    if not item.get("slug"):
        generated = guess_slug(item.get("title"), "project-%s" % item["id"])
        if generated != item.get("slug"):
            changes.append("slug: %r -> %r  (按 title 自动生成)" % (item.get("slug"), generated))
        item["slug"] = generated

    if not dry_run:
        if is_new:
            items.append(item)
        else:
            items[index] = item          # 改的是副本，必须写回原列表
        write_items(items)
    return changes, notes, is_new


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    path = sys.argv[1]
    dry_run = "--dry-run" in sys.argv
    no_build = "--no-build" in sys.argv

    sheet = read_sheet(path)
    changes, notes, is_new = apply(sheet, dry_run)

    print("=== %s ===" % ("预演（不会写文件）" if dry_run else "已应用"))
    for c in changes:
        print("  ·", c)
    if not changes:
        print("  （没有任何字段变化）")
    for n in notes:
        print("  !", n)

    if dry_run:
        return

    print()
    print("=== 同步与自检 ===")
    for cmd in (["tools/build_data.py"], ["tools/verify_build.py"]):
        if cmd[0].endswith("build_data.py") and no_build:
            continue
        proc = subprocess.run([sys.executable, os.path.join(ROOT, cmd[0])] + cmd[1:],
                              cwd=ROOT, capture_output=True, text=True)
        out = (proc.stdout + proc.stderr).strip()
        print("  $ %s" % " ".join(cmd))
        for line in out.splitlines():
            print("    " + line)
        if proc.returncode != 0:
            sys.exit("这一步失败了，先修好再继续")


if __name__ == "__main__":
    main()
