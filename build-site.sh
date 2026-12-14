#!/bin/bash
# Збірка сайту для Netlify: головна сторінка (index.html) + гра як PWA в /play/
set -e
F=$(ls index.html*.gz | LC_ALL=C sort | tail -1)
rm -rf _site
mkdir -p _site/play
cp index.html _site/index.html
gunzip -c "$F" > _site/play/index.html
B="${COMMIT_REF:-$(date +%s)}"
sed -i "s/__BUILD__/${B:0:7}/" _site/play/index.html
cp sw.js manifest.webmanifest _site/play/
printf '%s' "$B" > _site/play/version.txt
for n in 180 192 512; do cp icon.dat "_site/play/icon-$n.png"; done
echo "site ready: $(du -sh _site | cut -f1)"
