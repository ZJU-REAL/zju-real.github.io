#!/bin/sh
# www.zjureal.com is served from the lab server a3 (120.46.13.24). Every push to main deploys it
# automatically (.github/workflows/deploy-a3.yml). Run this only to redeploy without a new push.
set -e
gh workflow run deploy-a3.yml -R ZJU-REAL/zju-real.github.io
echo "started the deploy-a3 workflow; watch it with: gh run watch -R ZJU-REAL/zju-real.github.io"
