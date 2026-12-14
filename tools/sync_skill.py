#!/usr/bin/env python3
"""把仓库里的 skill 同步到平台同步目录。

仓库里的是**唯一源**（skills/<name>/SKILL.md，跟着 git 走）；
平台同步目录（/workspace/.skills/）是**产物** —— 平台靠它自动发现并上传 skill。

用法:
    python3 tools/sync_skill.py            # 同步（内容不同才写）
    python3 tools/sync_skill.py --check    # 只检查是否过期，不写文件
"""
import os, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKILLS = os.path.join(ROOT, "skills")
DEST_ROOT = os.environ.get("MAVIS_SKILLS_DIR", "/workspace/.skills")

check_only = "--check" in sys.argv
stale = []

for name in sorted(os.listdir(SKILLS)):
    src = os.path.join(SKILLS, name, "SKILL.md")
    if not os.path.isfile(src):
        continue
    dst_dir = os.path.join(DEST_ROOT, name)
    dst = os.path.join(dst_dir, "SKILL.md")
    same = os.path.isfile(dst) and open(dst, encoding="utf-8").read() == open(src, encoding="utf-8").read()
    if same:
        print("  = %s 已是最新" % name)
        continue
    if check_only:
        stale.append(name)
        print("  ! %s 与平台目录不一致（仓库是源）" % name)
        continue
    os.makedirs(dst_dir, exist_ok=True)
    shutil.copy2(src, dst)
    print("  ✓ %s 已同步到 %s" % (name, dst))

if stale:
    sys.exit("skill 副本过期：跑 python3 tools/sync_skill.py")
if check_only:
    print("skill 副本都是最新的")
