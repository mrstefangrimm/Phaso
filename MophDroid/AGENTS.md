# Architecture & Conventions

- Android Java + XML Views app (no Kotlin or Jetpack Compose) controlling Phaso X-ray imaging phantoms over USB serial; licensed under LGPL.
- Two Gradle subprojects in `settings.gradle`: `:mophdroid` (application, namespace `com.github.mophdroid`) and `:usbserial` (vendored local library, namespace `com.felhr.usbserial`).
- `MainActivity` hosts a 3-tab `ViewPager` + `TabLayout` (`Status`, `Manual`, `Preset`) via `TabsPagerAdapter` and implements `ISerialObservable`.
- Phantom-specific fragments and layouts live under `mophdroid/src/main/java/com/github/mophdroid/{gris5a,no2,no3}/` (`StatusInfoFragment`, `ManualMotionFragment`, `PresetFragment`) and `res/layout/{gris5a,no2,no3}_*.xml`.
- Active phantom type is stored in default `SharedPreferences` under key `phantomType` (`GRIS5A` Marker Motion, `No2` Liver Deformation, `No3` Lung Motion) and configured in `ServiceActivity` (`res/xml/service_preferences.xml`).
- `UsbService` opens the USB serial port (9600 baud, 8N1, no flow control) via `:usbserial` and forwards UTF-8 data to `MainActivity.MessageDispatcher`, which syncs on `"Synced"` and parses `|...|`-delimited frames (`G`–`N` mode/memory/model/version, `0`–`F` servo positions) before notifying registered `ISerialObserver` fragments.

# Build, Toolchain & SDK Rules

- Target build stack: **Gradle 9.6.0**, **AGP 9.5.3** (new AGP 9 DSL), **JDK 25** (Android Studio bundled JBR) for the Gradle daemon, and **`JavaVersion.VERSION_11`** for `sourceCompatibility`/`targetCompatibility`.
- Use `google()` and `mavenCentral()` repositories only; do not use `jcenter()` or `android.enableJetifier`.
- Declare module namespaces via `android { namespace '...' }` in `build.gradle` and omit the legacy `package` attribute from `AndroidManifest.xml`.
- In `usbserial/build.gradle`, keep `group`, `version`, `base.archivesName`, `dependencies`, and `tasks.register(...)` at top level outside `android { ... }`, and do not declare `targetSdk` inside library `defaultConfig`.
- SDK versions in `gradle.properties`: `ANDROID_BUILD_MIN_SDK_VERSION=23` (required by `material:1.14.0`), `ANDROID_BUILD_TARGET_SDK_VERSION=33`, `ANDROID_BUILD_SDK_VERSION=36` (`compileSdk 36` required by latest AndroidX libraries).
- **Target runtime & distribution:** Sideloaded via developer tools / debug APK (not Google Play) and **must run on Android 11 (API 30)**. Keep `minSdk <= 30`, and do not raise `targetSdk` to `35+` unless intentionally adapting all XML layouts for Android 15 enforced edge-to-edge behavior.
- Use `androidx.lifecycle:lifecycle-viewmodel` and `androidx.viewpager:viewpager` instead of the deprecated `androidx.lifecycle:lifecycle-extensions` and `androidx.legacy:legacy-support-v4`.

# Android Compatibility & Code Rules

- Non-final `R` fields (AGP 9 default): use `if`/`else if` rather than `switch`/`case R.id.*` in Java (e.g., `MainActivity.onOptionsItemSelected`).
- Keep explicit `android:exported` on all manifest components (`MainActivity`: `"true"`, `ServiceActivity` and `UsbService`: `"false"`).
- In `UsbService.requestUserPermission()`, set `.setPackage(getPackageName())` on the USB permission `Intent` and guard `PendingIntent.FLAG_MUTABLE` with `Build.VERSION.SDK_INT >= Build.VERSION_CODES.S` (`0` on Android 11 and below).
- Register dynamic `BroadcastReceiver`s with `ContextCompat.registerReceiver(..., ContextCompat.RECEIVER_NOT_EXPORTED)`, scope internal USB status broadcasts with `.setPackage(getPackageName())`, and guard `intent.getAction()` against `null`.
- Pass `Looper.getMainLooper()` to `Handler` subclasses, use `StandardCharsets.UTF_8` instead of `"UTF-8"`, and use RTL-aware layout attributes (`start`/`end` rather than `left`/`right`).

# Verification Steps

- Run Gradle Sync in Android Studio (verify Gradle JVM is JDK 17–25 for Gradle 9.6.0).
- `.\gradlew.bat :mophdroid:assembleDebug` (debug APK output: `mophdroid/build/outputs/apk/debug/`).
- `.\gradlew.bat testDebugUnitTest`
- Verify layout rendering and USB host permission/serial communication on a physical Android 11 device (emulators can verify UI layouts only, not USB serial hardware).
