# Registo da Barbearia

An offline Android ledger for a self-employed barber in Portugal. The planned app records a haircut or haircut and beard, price, tip, service time and an R/NR flag. Each new service starts at NR; tick the box to mark R. The flag is visible in history, editable, and included in external backups. Its dashboard opens on the current month and also shows weekly and yearly totals. The entire app-owned interface uses European Portuguese.

**Repository status:** planning handoff. The commands below are the implementation and release runbook. Scripts and screens become available in the milestone that creates them. Start with [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md). Read [ARCHITECTURE.md](ARCHITECTURE.md) for SQL and backup contracts, [TEST_PLAN.md](TEST_PLAN.md) for release gates and [AGENTS.md](AGENTS.md) for repository rules.

## Windows 11 setup

Use Windows PowerShell, VS Code and a short local path such as C:\dev\barber. Keep Node, Java, adb and the Android SDK on the same Windows side. Install Git, Node 22 LTS (22.13 or higher within 22.x), a current stable Android Studio and its supported bundled Gradle JDK. Set JAVA_HOME to the Studio jbr directory or a JDK supported by the generated Gradle wrapper/Android Gradle Plugin. Use that same JDK in Settings → Build Tools → Gradle. Verify node -v, npm -v, git --version, java -version and, after native generation, run .\gradlew.bat -version from the android directory.

1. In Android Studio SDK Manager, install Android SDK Platform 37, Platform-Tools, Build-Tools requested by the generated project, command-line tools, Android Emulator and a stable x86_64 system image (API 36 or 37). Let Gradle install its declared NDK/CMake if prompted; accept SDK licences. SDK 58 targets Android API 36 and supports Android 7+. Check the barber’s Android version and available storage.
2. Set user variable ANDROID_HOME to the actual SDK directory, normally %LOCALAPPDATA%\Android\Sdk. Add %ANDROID_HOME%\platform-tools, %ANDROID_HOME%\emulator and %JAVA_HOME%\bin to user Path. Reopen PowerShell/VS Code. Run adb version.
3. Enable CPU virtualization in firmware and Windows Hypervisor Platform if required. Device Manager → Create Virtual Device → small/medium Pixel phone → chosen image → boot to home screen. Set system language Português (Portugal), 24-hour time and timezone Europe/Lisbon. adb devices -l should show one emulator with status device. Use -e for the emulator or -s SERIAL when several devices are attached.

[Expo setup](https://docs.expo.dev/get-started/set-up-your-environment/), [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/), [Windows path troubleshooting](https://docs.expo.dev/troubleshooting/windows-long-paths/).

## Create the project once (M1)

Keep these five documents in the repository root. Scaffold in a clean sibling directory to protect them. From the parent of the repo:

```powershell
npx create-expo-app@latest barber-scaffold --template default@sdk-58
```

If the SDK-specific template tag is unavailable, choose the stable SDK 58 default template in the official interactive generator and inspect its package.json before copying. Copy scaffold configuration/source/required local assets to the repository root, including needed dotfiles; exclude .git, .expo, node_modules, sample README and AGENTS. Retain the five planning files. Remove template example routes and unused demo scripts/assets/config references. Set the entry to expo-router/entry, main screen to src/app/index.tsx. Do not mix app/ and src/app/ route roots. Use npm only. From the repo root:

```powershell
npm install
npx expo install expo-dev-client
npx expo install jest-expo@~58.0.0 jest@^30 @types/jest@^30 @testing-library/react-native@^14 "--" --dev
npx expo install --check
npx expo-doctor
npm ls --depth=0
npx expo run:android
```

Use the template's stable SDK-compatible TypeScript, ESLint and eslint-config-expo. If missing, install via npx expo install typescript @types/react eslint eslint-config-expo "--" --dev. Verify the resolved SDK family, React/RN versions and test peers before committing the lockfile. Record exact package versions and Windows toolchain in this README during implementation. SDK 58 uses Jest 30 and RNTL 14-era async testing APIs. The later runtime module additions are listed by milestone in the plan.

## Everyday workflow

In a checked-out implemented repo:

```powershell
npm ci
npm run typecheck
npm run lint
npm test -- --runInBand
npx expo run:android
```

The last command installs/starts the debug app and Metro. On later JS-only edits run npx expo start --dev-client and press a. Rebuild the debug app after changing native modules, config plugins or Expo SDK. If generated native config is stale, regenerate **only the generated** android directory in a clean working tree via npx expo prebuild --platform android --clean, then rebuild. Keep keys outside that directory. Use j in Metro for React Native DevTools and adb -e logcat for native errors. If Metro cannot connect, check adb devices, adb -e reverse tcp:8081 tcp:8081 and the dev-client URL. Clear Metro transform cache with npx expo start --dev-client --clear if needed. Avoid clearing app storage to diagnose an error. Initial downloads require internet. Release operation uses bundled JS and private SQLite with no service account or server.

At M2 and later run npm run test:native with one development emulator after native rebuild. See TEST_PLAN for the Lisbon/UTC test matrix, native runner, performance tests and manual release checks. Expo Go is optional for exploration; use the local debug build and signed release for signoff.

## Build a signed APK entirely locally (M8)

1. Keep Android identity pt.fvieira.barberledger and database filename barber.db from the first real installation onward. Set expo.version to a human-readable release (initial 1.0.0) and android.versionCode to an increasing integer (initial 1). Confirm android.allowBackup=false and updates.enabled=false in app.json. Commit the lockfile and config. Never develop with the real production installation or its data.
2. From the clean repo run npm ci and the full checks. Run npx expo prebuild --platform android (regenerate a stale generated tree as above). Open the generated android folder as a project in Android Studio and complete Gradle sync. Check Gradle's applicationId, versionCode and SDK levels against app.json. The production variant must bundle JS/assets, give no developer menu, and start without Metro.
3. Android Studio → Build → Generate Signed App Bundle or APK → **APK** → module app. First release only: Create new key store **outside** the repo, for example on an encrypted developer volume; choose a strong unique password, alias barber-release, long certificate validity (at least 25 years), and record the alias/passwords in a password manager. Make two protected backups of the keystore on separate media; verify a backup opens in keytool. On every subsequent release select that original key. Never send it to the barber with the APK or commit signing credentials. Losing it prevents ordinary in-place upgrades.
4. Choose release, select an explicit output directory such as C:\dev\barber-builds\v1, enable signing schemes offered for the supported Android versions, then Finish. Use the generated universal .apk under that destination (Android Studio's Locate link gives the exact file). The wizard invokes local Gradle with release signing. A plain assembleRelease from some Expo templates can use a debug key; do not distribute its output based on its name alone. No AAB, Play publishing or EAS needed.
5. In PowerShell set $apk to the exact output path, $bt to the installed Build-Tools directory containing apksigner.bat and $ks to your keystore. Run the following and compare certificate SHA-256 digests, package and version. Keep the public fingerprint with each release; never put passwords in shell commands or logs.

```powershell
& "$bt\apksigner.bat" verify --verbose --print-certs $apk
& "$bt\aapt.exe" dump badging $apk
keytool -list -v -keystore $ks -alias barber-release
Get-FileHash $apk -Algorithm SHA256
```

If fingerprints differ, stop and rebuild with the intended key. Test the actual APK on an emulator without the debug build of the same identity, e.g. a second clean AVD. Store the release APK and hash. [Local builds](https://docs.expo.dev/guides/local-app-production/), [Android signing](https://developer.android.com/studio/publish/app-signing).

## Physical install, upgrade and recovery

Enable Developer options (tap Build number seven times, menu varies), then USB debugging. Connect a data-capable USB cable, approve the RSA prompt on the unlocked phone and check adb devices -l. On Windows install the manufacturer’s USB driver if the phone is missing. Identify its serial. First installation: adb -s SERIAL install "C:\path\app-release.apk". Update: **export an external backup first**, then adb -s SERIAL install -r "C:\path\new-release.apk". Turn off USB debugging afterwards. Alternatively transfer the APK via USB and open it with Files, grant that source install permission when prompted, confirm Install/Update and revoke permission afterwards. Android/device administrator sideload restrictions can vary. Use the developer-assisted USB method for the supported handoff; obey device policy. [ADB](https://developer.android.com/tools/adb), [developer verification FAQ](https://developer.android.com/developer-verification/guides/faq).

An in-place update with the same package and signing certificate retains private app data. Increment versionCode and test migrations before delivery. A signature mismatch or downgrade error calls for checking package, certificate and version; do **not** uninstall, clear storage or force downgrade. If the key is irretrievably lost, first export and verify recovery on another device; a separately installed new identity with explicit import is a recovery project, not a normal update.

At handoff, demonstrate “Registar serviço”, then Histórico → edit/delete and “Cópias de segurança”. Use “Guardar numa pasta” or “Partilhar cópia”; copy the resulting .jsonl onto a computer or USB drive. Confirm the external file can be restored on a disposable install. Keep a recent external copy and repeat after working days and before updates. The app has no automatic cloud backup. Uninstall, clearing storage, device failure or loss can erase the only local ledger. On a replacement phone install the signed APK, import the external file, inspect counts, confirm replacement and check totals/history.
