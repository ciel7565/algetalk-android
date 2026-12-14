# 알지톡 Android — algetalk-android

알지톡(Algetalk) 안드로이드 앱 소스. 소원을 녹음하고 나누는 앱.
iOS 코드는 [algetalk-ios](https://github.com/ciel7565/algetalk-ios) 리포에 있습니다.

## 버전

- 패키지: `com.museedle.algetalk`
- 버전: **0.13.8** (versionCode **18**) — 원스토어 반려 대응 무료판(로그인·결제 화면 숨김, 시작 시 약관 동의)
- minSdk **25** (Android 7.1) · targetSdk **36**
- 권한: 마이크(`RECORD_AUDIO`), 인터넷(`INTERNET`), 오디오 설정 변경.
- ⚠️ 스토어 스크린샷에는 옛 버전 표기(2.0.0)가 남아 있을 수 있습니다. 이 소스 기준 버전은 **0.13.8**입니다.

## 구성

| 경로 | 무엇 |
| --- | --- |
| `android-lite/` | Gradle 없는 최소 Android 껍데기 — AAB/APK 빌드의 실제 경로 |
| `web/` | 앱 본체 (정적 웹, 빌드 도구 없음) |
| `mobile/` | Capacitor 9 프로젝트 — `mobile/www`는 빌드 때 `web/`에서 복사해 만든다(리포에 없음), `mobile/android/`는 Capacitor Android 프로젝트 |
| `HANDOFF/` | 인계 문서 (아키텍처, 서버 API, 빌드·출시) |
| `build-algetalk-aab.sh` | AAB 빌드 스크립트 (android-lite 기준, aapt2 + bundletool) |
| `.github/workflows/android.yml` | CI — Capacitor 디버그 APK |
| `.github/workflows/aab.yml` | CI — android-lite AAB |

## 빌드

### 웹만 보기

```bash
cd web && python3 -m http.server 8080
# http://localhost:8080 (녹음은 localhost/https에서만 됨)
```

### APK (테스트용)

```bash
ANDROID_JAR=$ANDROID_HOME/platforms/android-36/android.jar android-lite/build.sh
# KEYSTORE 미지정 시 시험용 디버그 키를 새로 만든다.
```

### AAB (Play 스토어 제출용)

```bash
ANDROID_JAR=$ANDROID_HOME/platforms/android-36/android.jar \
BUNDLETOOL_JAR=/path/to/bundletool.jar \
KEYSTORE=/path/to/release.keystore KS_PASS=... KEY_ALIAS=upload \
  ./build-algetalk-aab.sh
# 결과: build/algetalk-0.13.8.aab
```

### Capacitor (정식 경로)

```bash
cd mobile && npm ci && npm run sync   # web/ → www/ 복사 + cap sync
```

필요 도구: JDK 21(Capacitor), Android SDK (platform `android-36`, build-tools `36.0.0`), bundletool, Node 24+.
참고: Capacitor 경로는 `androidx.core:core-ktx:1.19.1`이 compileSdk 37을 요구합니다. AAB 제출은 `android-lite` 경로를 씁니다.
Capacitor 프로젝트(`mobile/android`)의 minSdk는 Capacitor 9 요구사항에 따라 26으로 유지됩니다. 위 minSdk 25는 출시용 AAB(`android-lite` 경로) 기준입니다.

## 서명

서명 키스토어는 이 리포에 없습니다. 출시용 키는 본인이 준비해 `KEYSTORE` 환경 변수로 지정할 것.
알지톡 Play 제출용 AAB는 새로 만든 업로드 키(`CN=Algetalk Upload, O=Museedle, C=KR`)로 서명됐습니다. 이 키스토어와 비밀번호를 잃어버리면 앱 업데이트가 안 되니 안전하게 보관할 것.
키스토어와 비밀번호는 절대 커밋하지 말 것.

## 서버 동기화

기본 서버는 `https://aladintalk.com/algetalk` (`web/config.js`의 `DEFAULT_SERVER`).
서버 코드(PHP)는 이 리포에 없습니다.
프리미엄 결제는 앱 안에서 시뮬레이션만 됩니다 — Play Billing 연동 전에는 스토어 상품을 만들지 말 것.

## Play 스토어

- AAB로 제출합니다 (APK 불가). targetSdk 36.
- 신규 개인 계정은 출시 전 14일·12명 이상의 비공개 테스트가 필요합니다.
