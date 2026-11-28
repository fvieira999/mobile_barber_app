# Fase 5 – Versão inicial verificada

Prerequisitos: fases 2–4 concluídas.
Todos os comandos: `cd /home/kiko/personal_projects/mobile_barber_app && source scripts/env.sh && <comando>`.

### [ ] 5.1 – `npm run verify` verde e `scripts/build-apk.sh`; commit + tag `v0.1.0`
- [ ] **5.1.1** Correr `npm run verify` e `npx expo install --check`.
  Verify: 0 erros de typecheck/lint, todos os testes passam; `expo install --check` diz que as dependências estão atualizadas. Se `--check` listar versões incompatíveis: `npx expo install --fix` e repetir `npm run verify`.
- [ ] **5.1.2** Correr `npx expo-doctor`. Corrigir só avisos que sejam erros reais de compatibilidade; avisos informativos registar no Session log.
- [ ] **5.1.3** Criar `scripts/build-apk.sh` (executável):
  ```bash
  #!/usr/bin/env bash
  set -euo pipefail
  cd "$(dirname "$0")/.."
  # shellcheck disable=SC1091
  source scripts/env.sh
  npm run verify
  npx expo prebuild --platform android --clean
  grep -q "org.gradle.jvmargs" android/gradle.properties || echo "org.gradle.jvmargs=-Xmx4g" >> android/gradle.properties
  (cd android && ./gradlew assembleRelease --no-daemon)
  mkdir -p dist
  cp android/app/build/outputs/apk/release/app-release.apk dist/barbearia-release.apk
  ls -lh dist/barbearia-release.apk
  ```
  Verify: `bash scripts/build-apk.sh` → termina com a linha do `ls` de `dist/barbearia-release.apk`.
  Se o Gradle falhar: seguir os "Se falhar" do passo 2.3.2.
- [ ] **5.1.4** Completar `README.md` com secções: **Requisitos** (Node 22, JDK 17, Android SDK — `bash scripts/check-env.sh`), **Desenvolvimento** (`npm test`, `npm run verify`), **Compilar** (`bash scripts/build-apk.sh`), **Emulador** (fase 6, `bash scripts/install-emulator.sh`), **Instalar no telemóvel** (link para `docs/INSTALACAO.md`), **Estrutura** (tabela de pastas de `01-technical.md`, resumida), **Versões resolvidas** (expo, react-native, expo-sqlite, jest-expo de `package.json`).
- [ ] **5.1.5** Commit `chore: add verify and build scripts` e tag:
  ```bash
  git tag -a v0.1.0 -m "Versão inicial: testes unitários verdes"
  ```
  Verify: `git tag` → `v0.1.0`; `git status --short` → limpo (sem `dist/` nem `android/`).

### [ ] 5.2 – [gate] Revisão do utilizador
Mostrar ao utilizador:
- Output resumido de `npm run verify` (nº de suites e testes passados).
- Lista de ficheiros em `src/` e o que cada ecrã faz (copiar a secção UI de `01-technical.md`).
- Tamanho e caminho do APK: `/home/kiko/personal_projects/mobile_barber_app/dist/barbearia-release.apk`.
Perguntar: "Aprovas avançar para os testes no emulador (fase 6)?". PARAR até haver aprovação. Registar a resposta no Log do overview.

Fase 5 concluída quando: `npm run verify` verde, APK em `dist/`, tag `v0.1.0`, aprovação registada.
