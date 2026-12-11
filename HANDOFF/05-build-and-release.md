# 05. 빌드 · 서명 · 배포

## A. 웹 (개발 중 확인용)

```bash
cd web && python3 -m http.server 8080      # http://localhost:8080
```
마이크는 `localhost`나 `https`에서만 열립니다. 휴대폰 브라우저로 PC의 개발 서버를 볼 때는 https가 필요합니다(예: 터널링 도구).

## B. 데모 APK — `android-lite/` (Gradle 없음)

- 구성: `MainActivity.java` 하나(WebView 셸) + 아이콘 + `build.sh`
- 웹 파일을 APK `assets/www/`에 넣고 `https://app.algetalk.local/`라는 가상 https 주소로 띄웁니다. https 주소라야 WebView가 마이크(getUserMedia)를 허용합니다.
- 마이크: 웹이 요청하면 안드로이드 런타임 권한(RECORD_AUDIO)을 물은 뒤 허용합니다.
- 뒤로가기: 웹의 `ATApp.handleBack()`에 먼저 묻습니다.
- 빌드: `./build.sh` → `build/algetalk-demo.apk`. 필요한 도구는 JDK, Android SDK `android.jar`(API 23+), aapt, d8 또는 dx, zipalign, apksigner입니다.
- 서명: `debug.keystore`(비밀번호 `android`)로 서명된 디버그 빌드입니다. 같은 키로 다시 빌드하면 기존 설치 위에 업데이트됩니다.
- 사양: minSdk 23(Android 6.0), targetSdk 34, 세로 고정, 권한은 RECORD_AUDIO·MODIFY_AUDIO_SETTINGS 두 개뿐.

이 셸은 '설치해서 바로 만져 보는 용도'입니다. 스토어 배포는 C(Capacitor)로 합니다.

## C. 정식 앱 — `mobile/` (Capacitor 9)

준비물: Node 24 이상, JDK 21, Android Studio(최신), macOS + Xcode 16 이상(iOS)

```bash
cd mobile
npm ci
npm run sync          # ../web → www 복사 후 android/ios에 반영 (웹을 고칠 때마다)
npm run android       # Android Studio 열기 → Run
npm run ios           # Xcode 열기 → 팀 선택 → Run
```

이미 적용해 둔 것:
- 앱 ID `com.museedle.algetalk`, 앱 이름 `알지톡`
- Android: RECORD_AUDIO·MODIFY_AUDIO_SETTINGS 권한, 세로 고정, 아이콘(보라 바탕 + 빅토리악수 로고), 스플래시
- iOS: `NSMicrophoneUsageDescription`("소원 문장을 내 목소리로 녹음하려면 마이크가 필요해요."), 아이폰 세로 고정, 1024 아이콘, 스플래시
- `@capacitor/app` 플러그인: 하드웨어 뒤로가기 → `web/native-bridge.js`

Capacitor 9 사양: Android minSdk 26·compileSdk/targetSdk 37, iOS 16 이상, Swift Package Manager.

### Android 출시 (AAB)
1. 업로드 키 만들기: `keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000`
2. Android Studio › Build › Generate Signed App Bundle → `.aab`
3. Play Console에 업로드(Play 앱 서명 사용). 키 파일·비밀번호는 저장소에 넣지 않음

### iOS — IPA 만드는 세 가지 길

| 방법 | 필요한 것 | 결과 |
|---|---|---|
| 1. 맥 + Xcode | Apple Developer Program 가입(유료 연회원), 맥 | Product › Archive → Distribute App → TestFlight / Ad Hoc IPA. 가장 확실한 방법 |
| 2. GitHub Actions `ios.yml` | GitHub 저장소(맥 러너) | 서명 없는 IPA. 그대로는 아이폰에 설치되지 않고 개발자 계정으로 재서명해야 함. 빌드가 깨지지 않는지 확인하는 용도 |
| 3. 클라우드 빌드 서비스 | Codemagic, Bitrise, EAS 등 + 인증서·프로비저닝 프로파일 | 서명된 IPA·TestFlight 업로드 자동화 |

IPA를 이 패키지에 넣지 못한 이유: IPA는 macOS의 Xcode 툴체인으로만 빌드할 수 있고, 설치 가능한 IPA는 Apple이 발급한 인증서로 서명돼야 합니다. 패키지를 만든 환경(리눅스)과 대표님 PC(Windows) 모두 macOS가 아니라 직접 만들 수 없었습니다.

## D. 스토어 심사에서 걸릴 수 있는 것

규정과 수수료는 바뀌므로 출시 전에 원문을 다시 확인하세요.

- 디지털 상품 결제: 전자책·프리미엄 구독·소원 슬롯은 디지털 상품입니다. 앱 안에서 팔면 iOS는 앱 내 결제(App Store 심사 지침 3.1.1), Android는 Google Play 결제가 원칙입니다. 한국에는 대체 결제 제도가 있습니다(Apple 한국 외부 결제 권한, Google Play 대체 결제). 다만 수수료와 요건이 붙습니다. 설계서의 기본안은 "결제는 웹(토스), 앱은 열람"(G-13)입니다. 이 경우 앱 안에 웹 결제로 유도하는 버튼·문구를 넣을 때 규정을 확인해야 합니다.
- 웹을 포장한 앱(Apple 4.2): 녹음·백그라운드 재생·로컬 알림처럼 앱에서만 되는 기능이 실제로 동작해야 안전합니다.
- 계정 삭제: 로그인이 있으면 앱 안 삭제 경로가 필요합니다.
- 개인정보: 녹음(음성)은 개인정보입니다. 개인정보 처리방침과 스토어의 데이터 안전/개인정보 라벨에 "오디오 녹음 · 기기 저장(서버 업로드 시 명시)"을 적어야 합니다.
- 18세 미만: 결제·광고 정책(설계서 G장 16항목)을 확정해야 합니다.
- 효과 표현: 주파수·전달 횟수의 효과는 보장하지 않는다는 고지를 유지합니다.

## E. 백그라운드 재생 (제품 핵심, 네이티브 작업)

'하루 10,800번'은 화면이 꺼져 있는 동안에도 8초마다 재생돼야 성립합니다. WebView의 타이머·오디오는 앱이 백그라운드로 가면 OS가 멈출 수 있습니다.

- Android: 포그라운드 서비스(`foregroundServiceType="mediaPlayback"`) + MediaSession + 알림. 재생 루프를 서비스 쪽(ExoPlayer/AudioTrack)으로 옮기고, 횟수를 웹에 이벤트로 전달
- iOS: `UIBackgroundModes`에 `audio`, AVAudioSession `.playback`, AVAudioPlayer 루프. 무음에 가까운 오디오를 계속 재생하는 앱은 심사에서 문제가 될 수 있으니 재생 목적을 명확히 설명해야 함
- 구현: Capacitor 커스텀 플러그인 하나(`start(wishId, fileUrl, volume)`, `stop()`, `onTick` 이벤트)로 묶으면 웹 코드는 `playCurrent()`만 바꾸면 됩니다.
