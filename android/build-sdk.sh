#!/usr/bin/env bash
# Native Java rebuild. Use a developer-controlled keystore and Android SDK.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set ANDROID_HOME to an absolute Android SDK path}"
: "${KAPLAN_STORE:?Set KAPLAN_STORE to an absolute keystore path}"
: "${KAPLAN_PASS:?Set KAPLAN_PASS in the environment}"
BT="${BT:-$ANDROID_HOME/build-tools/35.0.0}"
PLATFORM="${PLATFORM:-$ANDROID_HOME/platforms/android-35/android.jar}"
OUT="$PWD/dist/Kaplan-V10-Dev.apk"
python3 build.py
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK"/{classes,assets,dex}
cp dist/Kaplan-Mobile-V10.html "$WORK/assets/index.html"
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$PLATFORM" -d "$WORK/classes" src/Mobile/src/Main.java
"$BT/aapt2" compile --dir src/Mobile/res -o "$WORK/res.zip"
"$BT/aapt2" link --manifest android/AndroidManifest.xml -I "$PLATFORM" -A "$WORK/assets" -o "$WORK/app.apk" "$WORK/res.zip"
"$BT/d8" --lib "$PLATFORM" --min-api 28 --output "$WORK/dex" "$WORK"/classes/il/streets/kaplan/*.class
(cd "$WORK/dex"; zip -q ../app.apk classes.dex)
"$BT/zipalign" -f 4 "$WORK/app.apk" "$WORK/aligned.apk"
"$BT/apksigner" sign --ks "$KAPLAN_STORE" --ks-pass env:KAPLAN_PASS --out "$OUT" "$WORK/aligned.apk"
"$BT/apksigner" verify --verbose "$OUT"
"$BT/zipalign" -c 4 "$OUT"
