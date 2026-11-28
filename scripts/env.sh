# Usage: source scripts/env.sh   (não executar diretamente)
export NVM_DIR="$HOME/.nvm"
# shellcheck disable=SC1091
. "$NVM_DIR/nvm.sh"
nvm use 22 > /dev/null
JAVA_HOME="$(ls -d "$HOME"/.sdkman/candidates/java/17.*-tem 2>/dev/null | sort -V | tail -1)"
export JAVA_HOME
export ANDROID_HOME="$HOME/Android/Sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"
# Windows adb (emulador do Android Studio no Windows)
export WIN_ADB="/mnt/c/Users/fmvca/AppData/Local/Android/Sdk/platform-tools/adb.exe"
