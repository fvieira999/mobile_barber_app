# Fase 2 – Esqueleto do projeto

Prerequisitos: `bash scripts/check-env.sh` → exit 0 (fase 1 concluída). `git status --short` → limpo.
Todos os comandos desta fase: `cd /home/kiko/personal_projects/mobile_barber_app && source scripts/env.sh && <comando>`.

### [x] 2.1 – Projeto Expo TypeScript criado na raiz do repositório
- [x] **2.1.1** `create-expo-app` recusa diretorias não vazias, por isso criar ao lado e mover:
  ```bash
  cd /home/kiko/personal_projects && source mobile_barber_app/scripts/env.sh \
  && npx --yes create-expo-app@latest barbearia-tmp --template blank-typescript --no-install
  ```
  Verify: `ls /home/kiko/personal_projects/barbearia-tmp` → `App.tsx app.json package.json tsconfig.json assets ...`.
  Se a opção `--no-install` não existir: correr sem ela.
- [x] **2.1.2** Mover o conteúdo (sem `.git`, sem `node_modules`) e juntar o `.gitignore`:
  ```bash
  cd /home/kiko/personal_projects
  rm -rf barbearia-tmp/.git barbearia-tmp/node_modules
  if [ -f barbearia-tmp/.gitignore ]; then cat barbearia-tmp/.gitignore >> mobile_barber_app/.gitignore; rm barbearia-tmp/.gitignore; fi
  cp -rn barbearia-tmp/. mobile_barber_app/
  rm -rf barbearia-tmp
  ```
  Depois, remover linhas duplicadas do `.gitignore` à mão (manter o bloco da fase 1 no topo).
  Verify: `ls mobile_barber_app` → `App.tsx app.json package.json tsconfig.json assets scripts .plans` e `git -C mobile_barber_app status --short` mostra os ficheiros novos.
- [x] **2.1.3** Instalar dependências: `npm install`.
  Verify: `npx expo --version` → imprime versão. Registar a versão de `expo` em `package.json` (ex. `~5x.0.x`) para o README.
- [x] **2.1.4** Editar `app.json` → dentro de `"expo"`, definir (manter as restantes chaves):
  ```json
  "name": "Barbearia",
  "slug": "barbearia",
  "version": "1.0.0",
  "orientation": "portrait",
  "userInterfaceStyle": "light",
  "android": {
    "package": "pt.fvieira.barbearia",
    "versionCode": 1
  }
  ```
  Se `android` já tiver `adaptiveIcon`/`edgeToEdgeEnabled`, manter essas chaves e acrescentar `package` e `versionCode`.
- [x] **2.1.5** Instalar expo-sqlite: `npx expo install expo-sqlite`.
  Verify: `grep expo-sqlite package.json` → linha com versão.
- [x] **2.1.6** Ativar TypeScript estrito: em `tsconfig.json` garantir `"compilerOptions": { "strict": true }` (o template já estende `expo/tsconfig.base`; manter o `extends`). Acrescentar `"include": ["**/*.ts", "**/*.tsx"]` se não existir.

### [x] 2.2 – Jest, Testing Library, scripts e teste de fumo
- [x] **2.2.1** Instalar dependências de teste:
  ```bash
  npx expo install jest-expo jest @types/jest @testing-library/react-native -- --save-dev
  npm install -D sql.js @types/sql.js
  ```
  Nota (2026-11-28): o `-- --save-dev` não foi aplicado pelo `expo install`; mover com `npm install -D jest@~30.5.2 jest-expo@~58.0.16 @types/jest`.
  A Testing Library 14 usa `test-renderer` (não `react-test-renderer`): `npm install -D test-renderer@^1.3.1`.
- [x] **2.2.2** Configurar lint: `npx expo lint` (na 1.ª vez cria `eslint.config.js` e instala `eslint-config-expo`; responder sim). Verify: `npx expo lint` → sem erros.
- [x] **2.2.3** Em `package.json`, definir `scripts` e `jest`:
  ```json
  "scripts": {
    "start": "expo start",
    "android": "expo run:android",
    "test": "TZ=Europe/Lisbon jest",
    "typecheck": "tsc --noEmit",
    "lint": "expo lint",
    "verify": "npm run typecheck && npm run lint && npm test -- --runInBand"
  },
  "jest": {
    "preset": "jest-expo",
    "roots": ["<rootDir>/tests"],
    "testMatch": ["**/*.test.ts", "**/*.test.tsx"]
  }
  ```
  Nota (2026-11-28): com TypeScript 6 é preciso `"types": ["jest"]` em `compilerOptions` do `tsconfig.json`.
  (Manter outros scripts que o template tenha, ex. `web`/`ios`, ou removê-los — não são usados.)
- [x] **2.2.4** Criar `tests/unit/smoke.test.ts`:
  ```ts
  describe('smoke', () => {
    it('runs in Lisbon timezone', () => {
      expect(new Date(2026, 6, 1).getTimezoneOffset()).toBe(-60); // WEST (verão)
    });
  });
  ```
  Verify: `npm run verify` → typecheck sem erros, lint sem erros, `Tests: 1 passed`.
  Se o teste de fuso falhar (offset 0): o `TZ` não está a ser aplicado → confirmar que o script `test` começa por `TZ=Europe/Lisbon`; se mesmo assim falhar, parar e reportar.

### [x] 2.3 – Primeiro build Android local; commit
Objetivo: detetar cedo problemas de toolchain (JDK, SDK, Gradle).
- [x] **2.3.1** Gerar a pasta nativa: `npx expo prebuild --platform android --clean`.
  Verify: `ls android/app/build.gradle` → existe; `grep -r "pt.fvieira.barbearia" android/app/build.gradle` → encontra `applicationId`/`namespace`.
- [x] **2.3.2** Compilar (pode demorar 10–30 min na 1.ª vez; usar timeout de 30 min ou correr em background):
  ```bash
  cd android && ./gradlew assembleRelease --no-daemon
  ```
  Verify: `ls -lh android/app/build/outputs/apk/release/app-release.apk` → ficheiro com dezenas de MB.
  Se falhar com "Unsupported class file major version" → o `JAVA_HOME` não é o 17; verificar `source scripts/env.sh && java -version`.
  Se falhar por falta de licença/pacote SDK → `yes | sdkmanager --licenses` e repetir.
  Se falhar por memória (`OutOfMemoryError`/daemon morreu) → acrescentar `org.gradle.jvmargs=-Xmx4g` ao `android/gradle.properties` e repetir.
  Outro erro → parar e reportar com as últimas 40 linhas do output.
- [x] **2.3.3** Criar `README.md` mínimo (será completado na fase 5):
  ```markdown
  # Barbearia
  App Android (Expo + SQLite) para registar serviços e ver faturação.

  ## Requisitos
  Ver `scripts/check-env.sh`. Antes de qualquer comando: `source scripts/env.sh`.

  ## Comandos
  - `npm test` · `npm run typecheck` · `npm run lint` · `npm run verify`

  ## Versões resolvidas
  - expo: <versão de package.json> · react-native: <versão> · expo-sqlite: <versão>
  ```
  Preencher as versões a partir de `package.json`.
- [x] **2.3.4** Commit:
  ```bash
  npm run verify && git add -A && git status --short
  ```
  Verify: a lista NÃO contém `android/`, `node_modules/` nem `*.apk`. Se contiver: `git reset`, corrigir o `.gitignore` e repetir.
  ```bash
  git commit -m "chore: scaffold Expo app with TypeScript and Jest" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
  ```
  Verify: `git log --oneline -1` → `chore: scaffold Expo app with TypeScript and Jest`.

Fase 2 concluída quando: `npm run verify` verde, `app-release.apk` gerado, commit feito.
