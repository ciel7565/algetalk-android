#!/usr/bin/env bash
# 알지톡 데모 APK — Gradle 없이 빌드 (javac → dex → aapt → zipalign → apksigner)
# 필요: JDK 11+, Android SDK의 android.jar(API 25 이상), aapt, zipalign, apksigner, d8 또는 dx(dalvik-exchange)
#   Ubuntu 예: sudo apt install aapt zipalign apksigner dalvik-exchange android-sdk-platform-23
# 정식 빌드는 mobile/(Capacitor) 프로젝트를 Android Studio로 여는 쪽을 권장한다.
set -euo pipefail
cd "$(dirname "$0")"
ANDROID_JAR="${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-25/android.jar}"
WEB="${WEB:-../web}"
KS="${KS:-debug.keystore}"; KS_PASS="${KS_PASS:-android}"; KS_ALIAS="${KS_ALIAS:-androiddebugkey}"
OUT=build
APK="${APK:-$OUT/algetalk-demo.apk}"


rm -rf "$OUT"; mkdir -p "$OUT/classes" "$OUT/assets/www"
# 앱에 필요한 파일만 담는다 (설계서·옛 시안·웹 전용 파일 제외)
cp -r "$WEB"/. "$OUT/assets/www/"
rm -f "$OUT/assets/www"/admin.html "$OUT/assets/www"/prototype.html "$OUT/assets/www"/spec.html "$OUT/assets/www"/sw.js


javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$ANDROID_JAR" -d "$OUT/classes" src/com/museedle/algetalk/*.java


if command -v d8 >/dev/null; then
  d8 --min-api 25 --lib "$ANDROID_JAR" --output "$OUT" $(find "$OUT/classes" -name '*.class')
elif command -v dalvik-exchange >/dev/null; then
  dalvik-exchange --dex --min-sdk-version=25 --output="$OUT/classes.dex" "$OUT/classes"
else
  dx --dex --min-sdk-version=25 --output="$OUT/classes.dex" "$OUT/classes"
fi


aapt package -f -M AndroidManifest.xml -S res -A "$OUT/assets" -I "$ANDROID_JAR" -F "$OUT/unsigned.apk"
( cd "$OUT" && aapt add -f unsigned.apk classes.dex >/dev/null )
zipalign -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"


if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -storepass "$KS_PASS" -keypass "$KS_PASS" -alias "$KS_ALIAS" \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US" >/dev/null 2>&1
