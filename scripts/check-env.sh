#!/usr/bin/env bash
set -u
cd "$(dirname "$0")/.." || exit 1
# shellcheck disable=SC1091
source scripts/env.sh
fail=0
check() { if eval "$2" > /dev/null 2>&1; then echo "OK   $1"; else echo "FAIL $1"; fail=1; fi; }
check "node 22"          'node -v | grep -q "^v22\."'
check "npm"              'npm -v'
check "java 17"          'java -version 2>&1 | grep -q "\"17\."'
check "sdkmanager"       'sdkmanager --version'
check "adb (WSL)"        'adb version'
check "apksigner"        'test -x "$ANDROID_HOME/build-tools/35.0.0/apksigner"'
if [ -x "$WIN_ADB" ]; then echo "OK   adb.exe (Windows)"; else echo "WARN adb.exe (Windows) não encontrado — necessário só na fase 6"; fi
exit $fail
