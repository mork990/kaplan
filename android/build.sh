#!/usr/bin/env bash
# Build and sign the Android app with the packages Ubuntu ships:
#   apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java zip
# KAPLAN_STORE is the keystore, KAPLAN_PASS its password. Keep both: an update must carry the same signature.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${KAPLAN_STORE:?absolute path of the keystore}" "${KAPLAN_PASS:?keystore password}"
SDK="${PLATFORM:-/usr/lib/android-sdk/platforms/android-23/android.jar}"
OUT="$PWD/dist/Kaplan-V11.apk"; W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
python3 build.py; mkdir -p "$W"/{classes,assets}; cp dist/Kaplan-Mobile-V11.html "$W/assets/index.html"
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$SDK" -d "$W/classes" android/src/Main.java
dalvik-exchange --dex --min-sdk-version=26 --output="$W/classes.dex" "$W/classes"
aapt package -f -M android/AndroidManifest.xml -S android/res -A "$W/assets" -I "$SDK" -F "$W/app.apk"
(cd "$W"; aapt add app.apk classes.dex >/dev/null)
zipalign -f 4 "$W/app.apk" "$W/aligned.apk"
apksigner sign --ks "$KAPLAN_STORE" --ks-pass env:KAPLAN_PASS --out "$OUT" "$W/aligned.apk"
apksigner verify --verbose --print-certs "$OUT"; zipalign -c 4 "$OUT"; ls -la "$OUT"
