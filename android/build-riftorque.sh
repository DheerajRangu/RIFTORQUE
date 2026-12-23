#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
sdk="${ANDROID_HOME:-/opt/homebrew/share/android-commandlinetools}"
tools="$sdk/build-tools/${BUILD_TOOLS:-36.0.0}"
platform="$sdk/platforms/android-36/android.jar"
out=$(mktemp -d "$PWD/android/build.XXXXXXXX")
trap 'rm -r -- "$out"' EXIT
mkdir -p "$out/assets" "$out/classes"
cp NEON-VELOCITY.html "$out/assets/index.html"
"$tools/aapt2" compile --dir android/res -o "$out/res.zip"
"$tools/aapt2" link -I "$platform" --manifest android/AndroidManifest.xml -A "$out/assets" -o "$out/base.apk" "$out/res.zip"
javac -source 8 -target 8 -bootclasspath "$platform" -d "$out/classes" android/Game.java
"$tools/d8" --lib "$platform" --min-api 26 --output "$out" "$out/classes/games/neonvelocity/stormline/"*.class
(cd "$out" && zip -q base.apk classes.dex)
"$tools/zipalign" -f -p 4 "$out/base.apk" "$out/aligned.apk"
# Local test signing only. Never distribute this keystore.
key=android/stormline-debug.jks
if [ ! -e "$key" ]; then
  keytool -genkeypair -keystore "$key" -storepass android -keypass android -alias stormline -dname "CN=Stormline Test" -keyalg RSA -keysize 2048 -validity 10000
fi
"$tools/apksigner" sign --ks "$key" --ks-pass pass:android --out marketing/cinematic-release/interceptor/build/Riftorque-No-Ads.apk "$out/aligned.apk"
"$tools/apksigner" verify --verbose marketing/cinematic-release/interceptor/build/Riftorque-No-Ads.apk
