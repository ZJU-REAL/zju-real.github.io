#!/bin/sh
# Mirror the site to a3 (120.46.13.24), which serves https://www.zjureal.com.
# The server cannot reach GitHub, so the files are pushed from here after each push to main:
#     sh tools/deploy_a3.sh
# Only the published files are copied (no .git, tools or local scratch folders).
set -e
cd "$(dirname "$0")/.."
rsync -az --delete \
  --exclude '.git' --exclude '.github' --exclude '_fl' --exclude 'tools' --exclude '.claude' --exclude 'CNAME' --exclude '.DS_Store' \
  ./ root@120.46.13.24:/opt/zjureal-site/
echo "deployed $(git rev-parse --short HEAD) to a3:/opt/zjureal-site"
