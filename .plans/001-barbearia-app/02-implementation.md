# 001 – Guia de implementação

## Handoff
> Posição atual: fases 1–4 concluídas (1.6 [human] adiada pelo utilizador)  ·  Próximo: passo 5.1.1 (em `02-implementation/phase-5.md`)
> Última sessão: 2026-11-29 — fase 4: interface com testes (98/98), 3 commits.
> Bloqueios: nenhum. Antes do APK da 5.1 convém o utilizador decidir as "Questões em aberto" do overview (margem inferior, permissões, contraste, tema). 1.6 só é necessária antes da fase 6.

## Contexto para o executor
- **Projeto:** app Android (Expo + React Native + TypeScript) para um barbeiro registar serviços (Cabelo / Barba / Cabelo + Barba) e ver uma dashboard com totais, gráficos de barras e observações. Dados em SQLite local (`expo-sqlite`). Totalmente gratuito e offline.
- **Raiz do repositório:** `/home/kiko/personal_projects/mobile_barber_app` (WSL2 Ubuntu 24.04, branch `main`).
- **Ambiente:** ANTES de qualquer comando `node`/`npm`/`npx`/`gradlew`, correr `source scripts/env.sh` no mesmo comando bash (o shell não guarda estado entre chamadas). Exemplo: `cd /home/kiko/personal_projects/mobile_barber_app && source scripts/env.sh && npm test`. Antes de existir `scripts/env.sh` (fase 1) seguir os comandos exatos dados nos passos.
- **Testar:** `npm test` (todos), `npm run typecheck`, `npm run lint`, `npm run verify` (os três).
- **Compilar APK:** `bash scripts/build-apk.sh` → `dist/barbearia-release.apk` (a partir da fase 5).
- **Convenções:** código, nomes de ficheiros e identificadores em inglês; TODO o texto visível ao utilizador em português de Portugal. Valores em cêntimos inteiros, datas em epoch ms. A UI nunca escreve SQL. Sem `Intl`/`toLocaleString` (formatar à mão). Componentes funcionais com hooks, `StyleSheet.create`.
- **Pacotes:** pacotes Expo/React Native instalam-se com `npx expo install <pkg>`; ferramentas de dev puras (sql.js) com `npm install -D`.
- **Commits:** só com `npm run verify` verde (a partir da fase 2). Mensagens exatamente como nos passos. Terminar cada mensagem de commit com a linha em branco + `Co-Authored-By: <modelo que fez o trabalho> <noreply@anthropic.com>` (usar a linha de atribuição indicada pela sessão atual). Nunca fazer `git push`. Incluir no commit as alterações aos ficheiros do plano (caixas marcadas).
- **Não tocar:** `.git/`, ficheiros fora do repositório exceto os de instalação de ferramentas indicados (`~/.nvm`, `~/.sdkman`, `~/Android/Sdk`, `~/.bashrc` só onde indicado). Nunca mudar o Java default do sdkman (`sdk default`). Nunca usar `sudo` — se for preciso, parar e pedir ao utilizador.
- **Ler primeiro:** `00-overview.md` (objetivo, decisões), `01-technical.md` (desenho, interfaces, regras de períodos e observações).

## Ficheiros por fase
- Fase 1 – Preparação do ambiente: [02-implementation/phase-1.md](02-implementation/phase-1.md)
- Fase 2 – Esqueleto do projeto: [02-implementation/phase-2.md](02-implementation/phase-2.md)
- Fase 3 – Domínio e base de dados: [02-implementation/phase-3.md](02-implementation/phase-3.md)
- Fase 4 – Interface: [02-implementation/phase-4.md](02-implementation/phase-4.md)
- Fase 5 – Versão inicial verificada: [02-implementation/phase-5.md](02-implementation/phase-5.md)
- Fase 6 – Testes end-to-end no emulador: [02-implementation/phase-6.md](02-implementation/phase-6.md)
- Fase 7 – Instalação no dispositivo: [02-implementation/phase-7.md](02-implementation/phase-7.md)

## Regras gerais de paragem
- Um comando falha duas vezes com o mesmo erro depois de seguir o "Se falhar" → parar, marcar `[!]` com o erro, atualizar o Handoff e reportar.
- Um teste falha e a correção exigiria mudar uma interface de `01-technical.md` → parar e reportar; não alterar o desenho por conta própria.
- Qualquer comando pede palavra-passe (`sudo`, keystore) → parar e pedir ao utilizador.
- Nunca apagar dados, a pasta `.plans/` ou commits; nunca `git reset --hard`, `git push --force`.

## Não fazer
- Adicionar bibliotecas não listadas (navegação, gráficos, estado global, UI kits).
- Usar EAS, contas Expo, serviços cloud, analytics.
- Implementar funcionalidades fora do âmbito (editar registos, backups, gorjetas, escolher data).
- Commitar a pasta `android/`, `dist/`, keystores ou palavras-passe.

## Session log
- (2026-11-28) Plano criado; nada implementado.
- (2026-11-28) Fase 1: 1.1–1.5 feitas. Ficheiros: `.gitignore`, `.nvmrc`, `scripts/env.sh`, `scripts/check-env.sh`; fora do repo: `~/.nvm` (+3 linhas no `~/.bashrc` pelo instalador do nvm), `~/.sdkman/candidates/java/17.0.21.1+2-tem`, `~/Android/Sdk`. Verificação: `bash scripts/check-env.sh` → 6× OK + WARN adb.exe, exit 0. Desvios: (a) `nvm install` dentro de um pipe não altera o PATH — verificar em comando separado; (b) ids do sdkman agora têm `+build` (`17.0.21.1+2-tem`) — regex do passo 1.3.1 corrigida.
- (2026-11-28) Fase 2: 2.1–2.3 feitas. Ficheiros: `App.tsx`, `index.ts`, `app.json`, `assets/`, `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.js`, `tests/unit/smoke.test.ts`, `README.md`, `.gitignore`. Verificação: `npm run verify` verde (1/1 teste); `expo install --check` atualizado; `gradlew assembleRelease` BUILD SUCCESSFUL (7m53s), `app-release.apk` 70 MB. Desvios: (a) o template trouxe `.claude/settings.json` (ativava um plugin), `AGENTS.md` (Expo Router/EAS, contra o plano) e `LICENSE` do Expo — não copiados; (b) `--save-dev` ignorado pelo `expo install`, movido à mão; (c) RNTL 14: API assíncrona + `test-renderer` (nota no guia da fase 4); (d) TS 6 exige `"types": ["jest"]`. `npm audit`: avisos moderados; em produção só 3, via `minimatch`/`@expo/fingerprint` (ferramenta de build); não correr `audit fix --force`.
- (2026-11-29) Fase 3: 3.1–3.4 feitas. Ficheiros: `src/domain/{types,money,periods,stats,insights}.ts`, `src/db/{sqlDb,migrate,salesRepository,openDatabase}.ts`, `tests/unit/{money,periods,stats,insights}.test.ts`, `tests/db/salesRepository.test.ts`, `tests/helpers/{sales,sqljsDb}.ts`. Verificação: `npm run verify` verde (6 suites, 71 testes). Sem desvios de desenho; `SQLiteDatabase` é compatível com `SqlDb` no typecheck (sem adaptador); sql.js carregou sem `locateFile`. Testes extra: desempate por id em `listRecent`, base de versão futura não é alterada. `openDatabase.ts` ainda não foi executado num dispositivo (fase 6).
- (2026-11-29) Fase 4: 4.1–4.3 feitas. Ficheiros: `App.tsx`, `src/state/SalesContext.tsx`, `src/ui/{theme.ts,AppShell.tsx}`, `src/ui/components/{Chip,StatCard,BarChart}.tsx`, `src/ui/screens/{Register,Dashboard,History}Screen.tsx`, `src/domain/dates.ts`, `tests/ui/{AppShell,RegisterScreen,DashboardScreen,HistoryScreen,AppFlow}.test.tsx`, `tests/unit/dates.test.ts`, `tests/helpers/{fakeRepository.ts,renderWithSales.tsx}`. Verificação: `npm run verify` verde (12 suites, 98 testes), 0 avisos de consola, `expo export --platform android` compila. Desvios: (a) RNTL 14: `Promise.all` de dois press causa act() sobrepostos e `fireEvent.press` espera a Promise do `onPress` → `onPress={() => void onSave()}`; duplo toque testado com gravação pendente (confirmado que sem a proteção grava 2×; o teste cobre botão desativado + `savingRef` em conjunto, não cada um isolado); (b) lint `react-hooks/preserve-manual-memoization` → cálculo do Resumo extraído para `deriveView`; o período lido é guardado com os dados; (c) `SalesProvider` limpa o erro no botão de repetir em vez de no efeito; (d) `react-native-safe-area-context` não vem no template. Testes extra: erros de leitura/apagar, períodos Ano/Tudo. Nada foi ainda executado num dispositivo.
