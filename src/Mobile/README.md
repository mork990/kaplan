# Kaplan V9 • local Android shell

After building the viewer in the source bundle, run apk.sh from that bundle's root on Linux. This is an Android WebView activity with a local, in-process resource handler, with no network permission. It requires an Android System WebView with WebGL 2, DecompressionStream, Web Audio and modern dialog support.

## Build dependencies

Use a JRE capable of running the Android build tools (tested with OpenJDK 21), zip, Eclipse ECJ 3.38 and Android SDK platform 35 and Build Tools 35. Set SDK to a directory containing ecj.jar, set PLATFORM to the path to android.jar, and BT to the directory with aapt2, lib/d8.jar, zipalign and apksigner. KAPLAN_STORE should contain the absolute path to a signing keystore, and KAPLAN_PASS its password. The signing key is intentionally excluded. To install an APK signed with a different key, use a new application ID or uninstall the previous test build, which clears its user settings.

## Validation

OpenStreetMap and Tel Aviv GIS credits can be read from the info button and credits.txt. The scene is not a navigation tool. The APK was checked for integrity, alignment, signature and byte-identical viewer contents. The demo was tested in a Chromium touch viewport. Physical Android testing is outstanding.
