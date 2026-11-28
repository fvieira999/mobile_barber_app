# Fase 7 – Instalação no dispositivo

Prerequisitos: gate 6.4 aprovado; `npm run verify` verde; `bash scripts/build-apk.sh` gera `dist/barbearia-release.apk`.

Porquê um keystore próprio: o APK do Gradle vem assinado com a chave *debug* desta máquina. Se a chave mudar, o Android recusa atualizar a app e obriga a desinstalar — o que **apaga todos os registos**. Por isso, o telemóvel do barbeiro recebe SEMPRE o APK assinado com o keystore de release, desde a 1.ª instalação.

### [ ] 7.1 – [human] Gerar o keystore de release
O agente NÃO escolhe nem escreve a palavra-passe. Pedir ao utilizador para correr no terminal do WSL (o comando pede a palavra-passe e nome/organização — pode responder só ao nome):
```bash
mkdir -p ~/keys && chmod 700 ~/keys && source /home/kiko/personal_projects/mobile_barber_app/scripts/env.sh \
&& keytool -genkeypair -v -storetype PKCS12 -keystore ~/keys/barbearia-release.jks -alias barbearia -keyalg RSA -keysize 2048 -validity 10000
```
Depois, o utilizador deve guardar uma cópia de `~/keys/barbearia-release.jks` e a palavra-passe fora do PC (ex. gestor de palavras-passe + pen/cloud pessoal).
Verify (agente): `ls -l ~/keys/barbearia-release.jks` → existe. `keytool -list -keystore ~/keys/barbearia-release.jks` pede palavra-passe → não correr; basta o `ls`.

### [ ] 7.2 – `scripts/sign-apk.sh` e `docs/INSTALACAO.md`; commit + tag `v1.0.0`
- [ ] **7.2.1** Criar `scripts/sign-apk.sh` (executável):
  ```bash
  #!/usr/bin/env bash
  # Uso: bash scripts/sign-apk.sh   (pede a palavra-passe do keystore)
  set -euo pipefail
  cd "$(dirname "$0")/.."
  # shellcheck disable=SC1091
  source scripts/env.sh
  KS="${BARBEARIA_KEYSTORE:-$HOME/keys/barbearia-release.jks}"
  APKSIGNER="$ANDROID_HOME/build-tools/35.0.0/apksigner"
  VERSION=$(node -p "require('./app.json').expo.version")
  IN=dist/barbearia-release.apk
  OUT="dist/barbearia-v${VERSION}-signed.apk"
  test -f "$KS" || { echo "Keystore não encontrado: $KS"; exit 1; }
  test -f "$IN" || { echo "Corra primeiro: bash scripts/build-apk.sh"; exit 1; }
  "$APKSIGNER" sign --ks "$KS" --ks-key-alias barbearia --out "$OUT" "$IN"
  "$APKSIGNER" verify --print-certs "$OUT" | head -3
  echo "APK assinado: $OUT"
  ```
  Verify (agente, sem palavra-passe): `bash -n scripts/sign-apk.sh` → sem erros de sintaxe. A execução real é feita pelo utilizador em 7.4.
- [ ] **7.2.2** Criar `docs/INSTALACAO.md` (português, para o utilizador) com:
  1. **Compilar e assinar:** `bash scripts/build-apk.sh` e depois `bash scripts/sign-apk.sh` → `dist/barbearia-v1.0.0-signed.apk`.
  2. **Opção A – USB (recomendada):** no telemóvel, Definições → Acerca do telemóvel → tocar 7× em "Número de compilação" → Opções de programador → ativar "Depuração USB"; ligar ao PC Windows; aceitar o pedido no telemóvel; no WSL: `source scripts/env.sh && "$WIN_ADB" devices` (deve aparecer o telemóvel como `device`); instalar: `cp dist/barbearia-v1.0.0-signed.apk /mnt/c/Users/fmvca/AppData/Local/Temp/ && "$WIN_ADB" -d install -r "$(wslpath -w /mnt/c/Users/fmvca/AppData/Local/Temp/barbearia-v1.0.0-signed.apk)"`. No fim, desativar a Depuração USB.
  3. **Opção B – Ficheiro:** copiar o APK para o telemóvel (cabo USB em modo ficheiros, Google Drive ou email) → abrir no gestor de ficheiros → permitir "Instalar apps desconhecidas" para essa app → se o Play Protect avisar, "Mais detalhes → Instalar mesmo assim".
  4. **Primeiro uso:** abrir "Barbearia", fazer um registo de teste, ver no Resumo, apagar no Histórico.
  5. **Atualizar a app:** aumentar `expo.version` e `expo.android.versionCode` (+1) em `app.json`, compilar, assinar com o MESMO keystore e instalar por cima (Opção A com `-r` ou Opção B). Os dados mantêm-se.
  6. **Avisos:** NUNCA desinstalar a app nem "Limpar dados" (apaga todos os registos); não perder o keystore nem a palavra-passe; o emulador usa APK com chave debug — não instalar esse APK no telemóvel.
- [ ] **7.2.3** `npm run verify` verde → commit `docs: add device installation guide` e `git tag -a v1.0.0 -m "Primeira versão para o telemóvel"`.

### [ ] 7.3 – [gate] Confirmação antes de instalar no telemóvel real
Mostrar ao utilizador `docs/INSTALACAO.md` e confirmar: keystore guardado em segurança (7.1) e qual opção (A ou B) vai usar. PARAR até confirmação.

### [ ] 7.4 – [human] Instalação no telemóvel
O utilizador corre `bash scripts/sign-apk.sh` (introduz a palavra-passe) e segue `docs/INSTALACAO.md`. O agente pode correr os comandos `"$WIN_ADB"` da Opção A se o utilizador pedir, mas NUNCA `uninstall` ou `pm clear` no telemóvel.
Verify (utilizador): a app abre; um registo de teste aparece em Resumo → Hoje; o registo de teste foi apagado no Histórico.
Registar no Log do overview a data de instalação e a versão; marcar o plano como `done` no overview e no `INDEX.md`; commit `docs: mark plan 001 as done`.

Fase 7 concluída quando: app instalada e verificada no telemóvel, tag `v1.0.0`, plano marcado `done`.
