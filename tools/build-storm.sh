#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
out=marketing/cinematic-release/storm-v1/build
node_modules/.bin/tsc --noEmit
node_modules/.bin/vite build --base ./ --outDir "$out/dist"
sed -e "s|dist/|$out/dist/|g;s|'NEON-VELOCITY.html'|'$out/NEON-VELOCITY.html'|g" bundle.mjs | node --input-type=module
sed -e 's@cd "$(dirname "$0")/.."@:@' -e "s@cp NEON-VELOCITY.html@cp $out/NEON-VELOCITY.html@;s@Neon-City.apk@$out/Neon-City-Storm-No-Ads.apk@g" android/build.sh | bash
