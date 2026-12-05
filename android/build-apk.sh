#!/usr/bin/env bash
# Builds Kolalu.apk from ../app without Gradle.
# Needs: JDK 17, Android SDK build-tools 34.0.0 and platforms/android-34.
set -euo pipefail
cd "$(dirname "$0")"

SDK="${ANDROID_HOME:-$LOCALAPPDATA/Android/Sdk}"
SDK="${SDK//\\//}"
BT="$SDK/build-tools/34.0.0"
JAR="$SDK/platforms/android-34/android.jar"
OUT=build
KEYSTORE="${KEYSTORE:-kolalu-release.jks}"
KEYPASS="${KEYPASS:-venuflute}"

rm -rf "$OUT" && mkdir -p "$OUT/res/mipmap-xxxhdpi" "$OUT/res/mipmap-xxhdpi" "$OUT/assets/www" "$OUT/classes" "$OUT/dex" "$OUT/compiled"

# 1. web app -> assets
cp -r ../app/. "$OUT/assets/www/"
cp ../app/icon-192.png "$OUT/res/mipmap-xxxhdpi/ic_launcher.png"
cp ../app/icon-192.png "$OUT/res/mipmap-xxhdpi/ic_launcher.png"

# 2. resources + manifest
"$BT/aapt2" compile --dir "$OUT/res" -o "$OUT/compiled/res.zip"
"$BT/aapt2" link -o "$OUT/unsigned.apk" -I "$JAR" --manifest AndroidManifest.xml -A "$OUT/assets" "$OUT/compiled/res.zip" --min-sdk-version 24 --target-sdk-version 34

# 3. java -> dex
javac -nowarn -Xlint:none -source 8 -target 8 -bootclasspath "$JAR" -d "$OUT/classes" $(find src -name "*.java")
"$BT/d8.bat" --release --min-api 24 --lib "$JAR" --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')

# 4. add classes.dex
python - "$OUT/unsigned.apk" "$OUT/dex/classes.dex" <<'EOF'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1], 'a', zipfile.ZIP_DEFLATED) as z:
    z.write(sys.argv[2], 'classes.dex')
EOF

# 5. align + sign (the key is created once; keep it to install updates over the old app)
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -alias kolalu -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$KEYPASS" -keypass "$KEYPASS" -dname "CN=Kolalu, O=Kolalu, C=IN"
fi
"$BT/zipalign" -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
"$BT/apksigner.bat" sign --ks "$KEYSTORE" --ks-pass "pass:$KEYPASS" --key-pass "pass:$KEYPASS" --out ../Kolalu.apk "$OUT/aligned.apk"
"$BT/apksigner.bat" verify ../Kolalu.apk && echo "Built ../Kolalu.apk"
