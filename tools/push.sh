#!/usr/bin/env bash
# 把本地提交推到 GitHub main。沙箱到 GitHub 的 TLS 经常抽风，
# 所以固定 HTTP/1.1 + 放大 postBuffer + 多次重试。
#
# 需要 GITHUB_TOKEN 环境变量，且该 token 对本仓库有 Contents: Read and write。
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -z "${GITHUB_TOKEN:-}" ]; then
  echo "缺少 GITHUB_TOKEN 环境变量"; exit 1
fi

for i in 1 2 3 4 5 6 7 8; do
  if git -c http.version=HTTP/1.1 \
         -c http.postBuffer=524288000 \
         -c http.lowSpeedLimit=1000 \
         -c http.lowSpeedTime=120 \
         -c credential.helper='!f() { echo username=x-access-token; echo password=$GITHUB_TOKEN; }; f' \
         push origin main; then
    echo "push 成功（第 $i 次）"
    exit 0
  fi
  echo "--- 第 $i 次失败，重试 ---"
  sleep 3
done

echo "push 失败：多半是 token 没授权到这个仓库（Fine-grained token 需要在 Repository access 里勾上它）"
exit 1
