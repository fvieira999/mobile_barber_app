# 001 – App Android de registo de vendas para barbeiro
> Status: in progress  ·  Updated: 2026-11-29
> Files: 01-technical.md (design) · 02-implementation.md (guia passo a passo)
> Como usar: pede uma tarefa pelo id ("faz 3.2") ou uma fase ("faz a fase 4"); o executor marca as caixas aqui e no guia.

## Objetivo
Uma app Android, 100% gratuita e offline, onde o barbeiro regista cada serviço em 2 toques (tipo + valor pago) e consulta uma dashboard simples: totais, nº de clientes, média, gráficos de barras e observações automáticas, filtráveis por período (hoje, semana, mês, ano, tudo) e por serviço (cabelo, barba, cabelo + barba). Os dados ficam numa base SQLite no próprio telemóvel.

## Âmbito
**Dentro:** preparação do ambiente no WSL; app Expo/React Native em TypeScript; SQLite local; ecrãs Registar, Dashboard e Histórico (com apagar registo errado); testes unitários (domínio, base de dados, UI); APK; testes E2E manuais no emulador do Android Studio (Windows); plano e scripts de instalação no telemóvel; commits por fase.
**Fora:** servidor/cloud, contas, login, sincronização, backups/exportação, editar registos (apaga-se e regista-se de novo), gorjetas, escolher data passada (o registo usa a hora atual), Play Store, iOS, E2E automatizado (Maestro/Detox).

## Estado atual
| Área | Estado | Notas |
|---|---|---|
| Repositório | vazio | Branch `main`, 2 commits; docs antigos (plano Expo SDK 58 mais complexo) apagados em "restart" — não reutilizar |
| SO | WSL2 Ubuntu 24.04 | `/dev/kvm` existe, 15 GB RAM, ~940 GB livres |
| Node / npm | em falta | Instalar via nvm (Node 22 LTS) |
| Java | só JDK 24 (sdkman) | Gradle/React Native precisa de JDK 17 → instalar 17 via sdkman, sem mudar o default |
| Android SDK (WSL) | em falta | Instalar command-line tools em `~/Android/Sdk` |
| Android Studio (Windows) | em falta | O utilizador instala no Windows para o emulador |

## Pressupostos
- Um único barbeiro, um telemóvel, moeda EUR, fuso horário do telemóvel.
- Semana começa à segunda-feira.
- Valor máximo por registo: 1000 € (proteção contra erros de digitação).
- Interface em português de Portugal; código e nomes técnicos em inglês.
- Commits feitos localmente em `main`; sem push (o utilizador faz push quando quiser).

## Decisões
- (2026-11-28) **Expo (React Native) + TypeScript**, build local com Gradle – gratuito, sem conta EAS; JS/TS é o que o utilizador sugeriu (alternativas: Flutter, Kotlin nativo).
- (2026-11-28) **expo-sqlite** como base de dados – SQLite local, oficial no Expo (alternativas: AsyncStorage, WatermelonDB).
- (2026-11-28) **Três serviços: Cabelo, Barba, Cabelo + Barba** – confirmado pelo utilizador.
- (2026-11-28) **Gráficos de barras feitos com `View`** – zero dependências, fácil de testar (alternativas: victory-native, react-native-chart-kit).
- (2026-11-28) **Sem biblioteca de navegação**: 3 separadores numa barra inferior própria – menos dependências.
- (2026-11-28) **Cálculos das estatísticas em funções TS puras**; a BD só devolve as vendas do intervalo – tudo testável com Jest.
- (2026-11-28) **SQL testado com sql.js** (SQLite em WebAssembly) através de uma interface `SqlDb` comum – testa SQL real sem emulador.
- (2026-11-28) **Emulador no Android Studio do Windows**; APK compilado no WSL e instalado com `adb.exe` – confirmado pelo utilizador.
- (2026-11-28) **E2E com APK release** (JS embutido) – evita ligar o Metro do WSL ao emulador do Windows.
- (2026-11-28) **Assinatura com keystore próprio via `apksigner`** depois do build – não exige editar a pasta `android/` gerada.
- (2026-11-28) **`.plans/` commitado** – confirmado pelo utilizador.

## Questões em aberto
- Nenhuma bloqueante. (Futuro: backup/exportação dos dados — desinstalar a app apaga os dados.)
- (2026-11-28, não bloqueante) O `prebuild` avisa que `userInterfaceStyle: light` só tem efeito no Android com `expo-system-ui` (não listado no plano; não instalado). Opções: (a) deixar assim, os ecrãs usam cores explícitas — validar na fase 6 com o telemóvel em modo escuro (recomendado); (b) instalar `expo-system-ui`.
- (2026-11-28, não bloqueante) O APK do template pede `INTERNET`, `SYSTEM_ALERT_WINDOW`, `VIBRATE` e armazenamento (≤ API 32), que a app não precisa. Opções: (a) deixar; (b) remover com `android.blockedPermissions` em `app.json` antes do E2E (recomendado, mudança pequena).
- (2026-11-29, decidir antes do APK da fase 5) **Margem inferior em edge-to-edge:** o projeto tem `edgeToEdgeEnabled=true` (targetSdk 36) e o `AppShell` só compensa a barra de cima (`StatusBar.currentHeight`, como manda o guia). A barra de separadores pode ficar por baixo da barra de navegação do Android (não verificado em dispositivo). Opções: (a) `npx expo install react-native-safe-area-context` e usar as margens seguras no `AppShell` — biblioteca nova, mudança pequena (recomendado); (b) margem fixa em baixo — frágil entre telemóveis; (c) esperar pela fase 6.
- (2026-11-29, não bloqueante) **Contraste do botão Barba selecionado:** texto branco sobre `#F59E0B` tem contraste baixo (~2:1), contra o requisito de alto contraste. Opções: (a) escurecer `colors.beard` para `#B45309` (~5:1) (recomendado); (b) manter.

## Fases

### [x] Fase 1 – Preparação do ambiente (1.6 pendente — só necessária na fase 6)
Resultado: todas as ferramentas instaladas no WSL. Concluída quando: `bash scripts/check-env.sh` mostra tudo OK.
- [x] **1.1** [agent] Commit inicial do plano e `.gitignore`
- [x] **1.2** [agent] Node 22 LTS instalado via nvm
- [x] **1.3** [agent] JDK 17 (Temurin) instalado via sdkman, sem mudar o default
- [x] **1.4** [agent] Android SDK command-line tools + platform-tools em `~/Android/Sdk`, licenças aceites
- [x] **1.5** [agent] `scripts/env.sh` e `scripts/check-env.sh` criados e a passar; commit
- [ ] **1.6** [human] Instalar Android Studio no Windows e criar um emulador (pode ser feito em paralelo; só é preciso na fase 6)

### [x] Fase 2 – Esqueleto do projeto
Resultado: app Expo vazia que compila para APK e corre testes. Concluída quando: `npm test`, `npm run typecheck` passam e `assembleRelease` gera um APK.
- [x] **2.1** [agent] Projeto Expo TypeScript criado na raiz do repositório
- [x] **2.2** [agent] Jest (jest-expo), Testing Library e scripts `test`/`typecheck`/`lint` configurados, com teste de fumo
- [x] **2.3** [agent] Primeiro build Android local (`prebuild` + `assembleRelease`) bem-sucedido; commit

### [x] Fase 3 – Domínio e base de dados
Resultado: toda a lógica de negócio testada. Concluída quando: todos os testes de `tests/unit` e `tests/db` passam.
- [x] **3.1** [agent] Tipos de domínio e `money.ts` (ler/formatar valores) com testes; commit
- [x] **3.2** [agent] `periods.ts` (intervalos hoje/semana/mês/ano/tudo, período anterior, barras do gráfico) com testes; commit
- [x] **3.3** [agent] `stats.ts` e `insights.ts` (somas, filtros, observações) com testes; commit
- [x] **3.4** [agent] Esquema SQLite, migração e repositório de vendas, testados com sql.js; commit

### [x] Fase 4 – Interface
Resultado: 3 ecrãs funcionais e testados. Concluída quando: testes de `tests/ui` passam.
- [x] **4.1** [agent] Estrutura da app (provider da BD, barra inferior) e ecrã **Registar** com testes; commit
- [x] **4.2** [agent] Ecrã **Dashboard** (filtros, cartões, gráficos, observações) com testes; commit
- [x] **4.3** [agent] Ecrã **Histórico** (lista e apagar com confirmação) com testes; commit

### Fase 5 – Versão inicial verificada
Resultado: versão inicial com todos os testes unitários verdes e APK pronto. Concluída quando: `npm run verify` passa e o APK existe.
- [ ] **5.1** [agent] `npm run verify` (typecheck + lint + testes) verde e script `scripts/build-apk.sh`; commit + tag `v0.1.0`
- [ ] **5.2** [gate] Revisão do utilizador: resultados dos testes e screenshots/descrição dos ecrãs antes do E2E

### Fase 6 – Testes end-to-end no emulador
Resultado: app validada num emulador Android. Concluída quando: todos os itens de `docs/E2E-CHECKLIST.md` estão OK.
- [ ] **6.1** [agent] `docs/E2E-CHECKLIST.md` e `scripts/install-emulator.sh` (instala o APK via `adb.exe`)
- [ ] **6.2** [human] Executar a checklist no emulador com o agente (o agente instala e tira screenshots; o utilizador confirma)
- [ ] **6.3** [agent] Corrigir defeitos encontrados (com testes de regressão); commit
- [ ] **6.4** [gate] Utilizador aprova a versão para o telemóvel

### Fase 7 – Instalação no dispositivo
Resultado: app instalada no telemóvel do barbeiro, assinada com chave própria. Concluída quando: a app abre no telemóvel e um registo de teste aparece na dashboard.
- [ ] **7.1** [human] Gerar o keystore de release fora do repositório e guardar a palavra-passe em local seguro
- [ ] **7.2** [agent] `scripts/sign-apk.sh` e `docs/INSTALACAO.md` (USB/adb ou ficheiro APK); commit + tag `v1.0.0`
- [ ] **7.3** [gate] Utilizador confirma antes de instalar no telemóvel real
- [ ] **7.4** [human] Instalar no telemóvel seguindo `docs/INSTALACAO.md` e apagar o registo de teste

## Plano de commits
| # | Quando | Mensagem |
|---|---|---|
| 1 | 1.1 | `docs: add phased plan 001` |
| 2 | 1.5 | `chore: add dev environment scripts` |
| 3 | 2.3 | `chore: scaffold Expo app with TypeScript and Jest` |
| 4 | 3.1 | `feat(domain): add service types and money helpers` |
| 5 | 3.2 | `feat(domain): add period ranges and chart buckets` |
| 6 | 3.3 | `feat(domain): add stats and insights` |
| 7 | 3.4 | `feat(db): add SQLite schema and sales repository` |
| 8 | 4.1 | `feat(ui): add app shell and register screen` |
| 9 | 4.2 | `feat(ui): add dashboard screen` |
| 10 | 4.3 | `feat(ui): add history screen` |
| 11 | 5.1 | `chore: add verify and build scripts` + tag `v0.1.0` |
| 12 | 6.1/6.3 | `test: add E2E checklist and emulator scripts` / `fix: <defeito>` (um por defeito) |
| 13 | 7.2 | `docs: add device installation guide` + tag `v1.0.0` |
| 14 | 7.4 | `docs: mark plan 001 as done` |
Regra: só se faz commit com `npm run verify` verde (a partir da fase 2). Cada fase também atualiza os ficheiros do plano no mesmo commit.

## Riscos
- Versões do Expo mudam → usar `create-expo-app@latest` e `npx expo install` (versões compatíveis); registar versões no README.
- JDK 24 é o default e o Gradle falha com ele → `scripts/env.sh` força `JAVA_HOME` para o JDK 17.
- WSL não vê o emulador do Windows → usar `adb.exe` do Windows com caminhos convertidos por `wslpath -w`.
- sql.js no ambiente Jest do Expo → testes de BD com `@jest-environment node`.
- Perder o keystore impede atualizar a app sem desinstalar (e perder dados) → guardar cópia de segurança do keystore e da palavra-passe.
- Desinstalar a app apaga os dados → avisar na documentação; backups ficam para um plano futuro.

## Log
- (2026-11-28) Plano criado.
- (2026-11-28) Plano aprovado pelo utilizador; início da fase 1.
- (2026-11-28) Fase 1 concluída (exceto 1.6, humana): Node v22.23.5, npm 10.9.9, JDK 17.0.21.1+2-tem (default sdkman continua 24.0.2-oracle), Android SDK (platform-tools r37.0.3, build-tools 35.0.0, platform 35). `check-env.sh` → exit 0.
- (2026-11-28) Fase 2 concluída: Expo 58.1.22, RN 0.88.1, `npm run verify` verde (1 teste), APK release de 70 MB (minSdk 24, targetSdk 36).
- (2026-11-29) Fase 3 concluída: domínio (`src/domain`) e SQLite (`src/db`), `npm run verify` verde com 71 testes; 4 commits.
- (2026-11-29) Fase 4 concluída: ecrãs Registar, Resumo e Histórico; `npm run verify` verde com 98 testes; `expo export` para Android compila; 3 commits.
