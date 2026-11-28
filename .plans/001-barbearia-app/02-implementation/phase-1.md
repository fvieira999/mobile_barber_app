# Fase 1 – Preparação do ambiente

Prerequisitos (verificados em 2026-11-28): `curl`, `unzip`, `git` existem; sdkman em `~/.sdkman` com JDK 24 como default; sem Node; sem Android SDK.
Verificar: `command -v curl unzip git && ls ~/.sdkman/bin/sdkman-init.sh` → 4 caminhos.

### [x] 1.1 – Commit inicial do plano e `.gitignore`
- [x] **1.1.1** Criar `/home/kiko/personal_projects/mobile_barber_app/.gitignore`:
  ```gitignore
  # dependencies
  node_modules/
  # Expo / native (gerado por expo prebuild)
  .expo/
  android/
  ios/
  dist/
  web-build/
  # builds e chaves
  *.apk
  *.aab
  *.jks
  *.keystore
  !debug.keystore
  keystore.properties
  # misc
  .DS_Store
  *.log
  coverage/
  .env*
  ```
  Verify: `git status --short` → mostra `.gitignore` e `.plans/`.
- [x] **1.1.2** Commit:
  ```bash
  cd /home/kiko/personal_projects/mobile_barber_app && git add .gitignore .plans && git commit -m "docs: add phased plan 001" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```
  Verify: `git log --oneline -1` → `docs: add phased plan 001`.

### [x] 1.2 – Node 22 LTS instalado via nvm
- [x] **1.2.1** Instalar nvm (instala em `~/.nvm` e acrescenta 3 linhas ao `~/.bashrc`):
  ```bash
  curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
  ```
  (unverified: versão v0.40.3 — se o URL der 404, ver a versão mais recente em https://github.com/nvm-sh/nvm/releases e usar essa.)
  Verify: `source ~/.nvm/nvm.sh && nvm --version` → `0.40.x`.
- [x] **1.2.2** Instalar Node 22:
  ```bash
  source ~/.nvm/nvm.sh && nvm install 22 && nvm alias default 22
  ```
  Verify: `source ~/.nvm/nvm.sh && node -v && npm -v` → `v22.x.x` e `10.x` ou superior.
  Se falhar: parar e reportar o erro.
- [x] **1.2.3** Criar `.nvmrc` na raiz do repositório com o conteúdo `22` (uma linha).

### [x] 1.3 – JDK 17 (Temurin) instalado via sdkman, sem mudar o default
- [x] **1.3.1** Descobrir o identificador:
  ```bash
  source ~/.sdkman/bin/sdkman-init.sh && PAGER=cat sdk list java | grep -oE '17\.[0-9.]+(\+[0-9]+)?-tem' | sort -V | tail -1
  ```
  Expect: algo como `17.0.21.1+2-tem` (o sdkman passou a incluir `+build` no id; instalado em 2026-11-28). Guardar como `<JDK17>`.
- [x] **1.3.2** Instalar SEM tornar default (responder `n` à pergunta):
  ```bash
  source ~/.sdkman/bin/sdkman-init.sh && echo n | sdk install java <JDK17>
  ```
  Verify: `ls -d ~/.sdkman/candidates/java/17.*-tem && ~/.sdkman/candidates/java/17.*-tem/bin/java -version 2>&1 | head -1` → `openjdk version "17.0.x"`; e `readlink ~/.sdkman/candidates/java/current` continua a apontar para `24.0.2-oracle`.
  Se o default tiver mudado para 17: `sdk default java 24.0.2-oracle` e reportar.

### [x] 1.4 – Android SDK command-line tools + platform-tools
- [x] **1.4.1** Descarregar e extrair para `~/Android/Sdk/cmdline-tools/latest`:
  ```bash
  mkdir -p ~/Android/Sdk/cmdline-tools ~/Android/.download && cd ~/Android/.download \
  && curl -fLo cmdline-tools.zip https://dl.google.com/android/repository/commandlinetools-linux-13114758_latest.zip \
  && unzip -q cmdline-tools.zip && rm -rf ~/Android/Sdk/cmdline-tools/latest \
  && mv cmdline-tools ~/Android/Sdk/cmdline-tools/latest && cd ~ && rm -rf ~/Android/.download
  ```
  (unverified: número de build 13114758 — se der 404, obter o link "Command line tools only → Linux" em https://developer.android.com/studio e usar esse.)
  Verify: `ls ~/Android/Sdk/cmdline-tools/latest/bin/sdkmanager` → existe.
- [x] **1.4.2** Aceitar licenças e instalar pacotes base (usar JDK 17):
  ```bash
  export JAVA_HOME=$(ls -d ~/.sdkman/candidates/java/17.*-tem | head -1) ANDROID_HOME=~/Android/Sdk \
  && yes | ~/Android/Sdk/cmdline-tools/latest/bin/sdkmanager --licenses > /dev/null \
  && ~/Android/Sdk/cmdline-tools/latest/bin/sdkmanager "platform-tools" "build-tools;35.0.0" "platforms;android-35"
  ```
  Verify: `ls ~/Android/Sdk/platform-tools/adb ~/Android/Sdk/build-tools/35.0.0/apksigner` → ambos existem.
  Nota: o Gradle descarrega no 1.º build as versões exatas de platform/build-tools/NDK que o Expo pedir (as licenças já estão aceites). `build-tools;35.0.0` serve para o `apksigner` da fase 7.

### [x] 1.5 – `scripts/env.sh` e `scripts/check-env.sh`; commit
- [x] **1.5.1** Criar `scripts/env.sh`:
  ```bash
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
  ```
- [x] **1.5.2** Criar `scripts/check-env.sh` (executável, `chmod +x`):
  ```bash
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
  ```
  Verify: `bash scripts/check-env.sh` → 6 linhas `OK` (e `WARN` para adb.exe se o Android Studio ainda não estiver instalado); exit code 0.
  Se algum `FAIL`: voltar ao passo correspondente (1.2–1.4).
- [x] **1.5.3** Commit:
  ```bash
  git add .nvmrc scripts .plans && git commit -m "chore: add dev environment scripts" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  ```

### [ ] 1.6 – [human] Android Studio no Windows + emulador
Pedir ao utilizador (pode fazer em paralelo com as fases 2–5):
1. Descarregar e instalar o Android Studio (gratuito) de https://developer.android.com/studio no **Windows**, com as opções por omissão (inclui Android SDK e Android Virtual Device).
2. Abrir Android Studio → *More Actions* → *Virtual Device Manager* → *Create Virtual Device* → **Pixel 7** → imagem de sistema **API 35 (x86_64, Google APIs)** → Finish.
3. Confirmar que o SDK ficou em `C:\Users\fmvca\AppData\Local\Android\Sdk` (Settings → Languages & Frameworks → Android SDK). Se for outro caminho, dizer ao agente para atualizar `WIN_ADB` em `scripts/env.sh`.
Verify (agente, quando o utilizador confirmar): `bash scripts/check-env.sh` → `OK   adb.exe (Windows)`.

Fase 1 concluída quando: `bash scripts/check-env.sh` sai com 0; 2 commits feitos (1.1.2, 1.5.3). 1.6 pode ficar pendente até à fase 6.
