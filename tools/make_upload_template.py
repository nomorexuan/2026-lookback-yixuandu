#!/usr/bin/env python3
"""生成 Word 版项目上传单：一份空白模版 + 一份填好的样例。

上传单是「人填的表单」也是「脚本读的输入」—— 表格第二列填什么，脚本就改什么；
留空 = 这个字段不动。

用法:
    python3 tools/make_upload_template.py
"""
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, "docs")
UPLOADS = os.path.join(DOCS, "uploads")

try:
    from docx import Document
    from docx.shared import Pt, Cm, RGBColor
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.enum.table import WD_TABLE_ALIGNMENT
except ImportError:
    sys.exit("需要 python-docx：pip install python-docx")

INK = RGBColor(0x1A, 0x1A, 0x1A)
MUTE = RGBColor(0x70, 0x70, 0x70)
ACCENT = RGBColor(0x8A, 0x8A, 0x8A)

# 字段 | 模版里给的提示 | 这一栏是干什么的
FIELDS = [
    ("id", "07", "必填。项目编号。新增项目填一个没用过的编号，比如 19"),
    ("srcFile", "", "换图时填图片的本地绝对路径，比如 /Users/you/pic.jpg；不换图就留空"),
    ("src", "assets/slide-07.jpg", "图片在站点里的文件名。留空则按编号自动生成 slide-<id>.jpg"),
    ("detailFile", "", "内部页长图的本地绝对路径，比如 /Users/you/long.jpg；没有就留空"),
    ("detailSrc", "", "内部页长图在站点里的文件名。留空则按编号自动生成 detail-<id>.jpg"),
    ("alt", "", "图片描述（读屏软件会念）。写画面里有什么，别写「图片1」"),
    ("phase", "Inspire", "阶段：Inspire / Showcase"),
    ("month", "February", "月份：January … December"),
    ("year", "2026", "年份"),
    ("ratio", "", "卡片形状：portrait / landscape / tall / square / 3x4（3:4 原生比例，卡片不裁图）。留空按图片自动判断"),
    ("title", "", "项目标题"),
    ("titleEn", "", "英文标题"),
    ("role", "", "你在项目里的角色。你没提就留空，别替自己编"),
    ("client", "", "客户 / 品牌。没提就留空"),
    ("deliverables", "", "交付物，多个用逗号：KV, 包装, 周边"),
    ("tags", "", "标签，多个用逗号：品牌, 联名"),
    ("summary", "", "一句话简介"),
    ("body", "", "正文。多段之间按回车换行"),
    ("outcome", "", "成果 / 结果。没提就留空"),
    ("link", "", "相关链接（项目页 / 发布链接）"),
    ("slug", "", "URL 标识。留空按标题自动生成"),
]

RULES = [
    "第二列留空 = 这个字段不动（不会覆盖原来的内容）。",
    "想清空某个字段，第二列写 -（减号）。",
    "只写你要改的。改一个字不用把 20 个字段都抄一遍。",
    "图片写本地绝对路径，AI 会拷进 assets/ 并自动量宽高、算比例。",
    "这个站的视觉是定死的 —— 上传单里只管文字和图片，别在 Word 里描述样式改动。",
]


def style_doc(doc):
    normal = doc.styles["Normal"]
    normal.font.name = "Helvetica Neue"
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = INK
    normal.paragraph_format.space_after = Pt(4)
    normal.paragraph_format.line_spacing = 1.25


def para(doc, text, size=10.5, color=INK, bold=False, space_before=0, space_after=4):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)
    r = p.add_run(text)
    r.font.size = Pt(size)
    r.font.color.rgb = color
    r.bold = bold
    return p


def build(path, values, title, subtitle):
    doc = Document()
    style_doc(doc)

    section = doc.sections[0]
    section.top_margin = Cm(2.0)
    section.bottom_margin = Cm(2.0)
    section.left_margin = Cm(2.2)
    section.right_margin = Cm(2.2)

    para(doc, title, size=20, bold=True, space_after=2)
    para(doc, subtitle, size=10, color=MUTE, space_after=14)

    table = doc.add_table(rows=1, cols=3)
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    widths = (Cm(3.2), Cm(6.4), Cm(7.2))

    heads = ("字段", "填这个（留空 = 不改）", "说明")
    for i, text in enumerate(heads):
        cell = table.rows[0].cells[i]
        cell.width = widths[i]
        cell.text = ""
        r = cell.paragraphs[0].add_run(text)
        r.bold = True
        r.font.size = Pt(9.5)

    for name, hint, note in FIELDS:
        cells = table.add_row().cells
        for i, width in enumerate(widths):
            cells[i].width = width
        cells[0].text = ""
        r = cells[0].paragraphs[0].add_run(name)
        r.font.size = Pt(9.5)
        r.bold = True

        cells[1].text = ""
        value = values.get(name, "")
        if value:
            first = True
            for chunk in str(value).split("\n"):
                p = cells[1].paragraphs[0] if first else cells[1].add_paragraph()
                first = False
                p.paragraph_format.space_after = Pt(0)
                rr = p.add_run(chunk)
                rr.font.size = Pt(9.5)
        else:
            p = cells[1].paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            rr = p.add_run(hint)
            rr.font.size = Pt(9.5)
            rr.font.color.rgb = RGBColor(0xA8, 0xA8, 0xA8)

        cells[2].text = ""
        p = cells[2].paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        rr = p.add_run(note)
        rr.font.size = Pt(9)
        rr.font.color.rgb = MUTE

    para(doc, "怎么填", size=12, bold=True, space_before=16, space_after=6)
    for rule in RULES:
        p = doc.add_paragraph(style="List Bullet")
        p.paragraph_format.space_after = Pt(2)
        r = p.add_run(rule)
        r.font.size = Pt(9.5)
        r.font.color.rgb = MUTE

    para(doc, "填完把这个文件发给 AI 就行 —— 它会生成上传单、应用改动、跑保真校验、"
              "给你看截图，然后提交。", size=9.5, color=ACCENT, space_before=10)

    os.makedirs(os.path.dirname(path), exist_ok=True)
    doc.save(path)
    print("已生成 %s" % os.path.relpath(path, ROOT))


SAMPLE = {
    "id": "07",
    "alt": "喜茶联名系列主视觉，瓶身与包装展开图",
    "phase": "Inspire",
    "month": "January",
    "year": "2026",
    "title": "喜茶联名视觉系统",
    "titleEn": "HEYTEA Collaboration",
    "role": "视觉设计 · 品牌联名",
    "client": "喜茶",
    "deliverables": "KV, 包装, 周边",
    "tags": "品牌, 联名",
    "summary": "为茶饮品牌做的一套联名视觉，从瓶身到周边物料。",
    "body": "第一段：项目背景和我在里面的角色。\n第二段：具体做了什么，难点在哪。",
    "outcome": "上线首月售罄，社媒曝光 +120%。",
}


def main():
    build(os.path.join(DOCS, "项目上传模版.docx"), {},
          "项目上传单 · The Lookback 2026",
          "这张表就是给 AI 的输入：第二列填什么，它就改什么；留空 = 不动。")
    build(os.path.join(UPLOADS, "示例-07-喜茶联名.docx"), SAMPLE,
          "项目上传单 · 喜茶 × 联名视觉",
          "填好的样例，实际用的时候复制「项目上传模版」改。")


if __name__ == "__main__":
    main()
