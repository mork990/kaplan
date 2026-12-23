#!/bin/bash
set -eu
cd Mobile
SDK=${SDK:-../sdk}
BT=${BT:-$SDK/android-15}
PLATFORM=${PLATFORM:-$SDK/android.jar}
mkdir -p out/classes assets
cp ../Kaplan-Mobile-V9.html assets/index.html
java -jar "$SDK/ecj.jar" -source 1.8 -target 1.8 -nowarn -bootclasspath "$PLATFORM" -d out/classes src/Main.java
"$BT/aapt2" compile --dir res -o out/res.zip
"$BT/aapt2" link --manifest AndroidManifest.xml -I "$PLATFORM" -A assets -o out/app.apk out/res.zip
java -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --lib "$PLATFORM" --min-api 28 --output out out/classes/il/streets/kaplan/*.class
(cd out; zip -q -u app.apk classes.dex)
"$BT/zipalign" -f -p 4 out/app.apk out/aligned.apk
: "${KAPLAN_STORE:?provide a keystore path}" "${KAPLAN_PASS:?provide signing password}"
"$BT/apksigner" sign --ks "$KAPLAN_STORE" --ks-pass env:KAPLAN_PASS --out ../Kaplan-V9.apk out/aligned.apk
"$BT/apksigner" verify --verbose ../Kaplan-V9.apk
"$BT/zipalign" -c 4 ../Kaplan-V9.apk
"$BT/aapt2" dump badging ../Kaplan-V9.apk |head -12
