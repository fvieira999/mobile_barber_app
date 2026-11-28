# 001 – Guia de implementação

## Handoff
> Posição atual: não iniciado  ·  Próximo: passo 1.1.1 (em `02-implementation/phase-1.md`)
> Última sessão: –
> Bloqueios: nenhum

## Contexto para o executor
- **Projeto:** app Android (Expo + React Native + TypeScript) para um barbeiro registar serviços (Cabelo / Barba / Cabelo + Barba) e ver uma dashboard com totais, gráficos de barras e observações. Dados em SQLite local (`expo-sqlite`). Totalmente gratuito e offline.
- **Raiz do repositório:** `/home/kiko/personal_projects/mobile_barber_app` (WSL2 Ubuntu 24.04, branch `main`).
- **Ambiente:** ANTES de qualquer comando `node`/`npm`/`npx`/`gradlew`, correr `source scripts/env.sh` no mesmo comando bash (o shell não guarda estado entre chamadas). Exemplo: `cd /home/kiko/personal_projects/mobile_barber_app && source scripts/env.sh && npm test`. Antes de existir `scripts/env.sh` (fase 1) seguir os comandos exatos dados nos passos.
- **Testar:** `npm test` (todos), `npm run typecheck`, `npm run lint`, `npm run verify` (os três).
- **Compilar APK:** `bash scripts/build-apk.sh` → `dist/barbearia-release.apk` (a partir da fase 5).
- **Convenções:** código, nomes de ficheiros e identificadores em inglês; TODO o texto visível ao utilizador em português de Portugal. Valores em cêntimos inteiros, datas em epoch ms. A UI nunca escreve SQL. Sem `Intl`/`toLocaleString` (formatar à mão). Componentes funcionais com hooks, `StyleSheet.create`.
- **Pacotes:** pacotes Expo/React Native instalam-se com `npx expo install <pkg>`; ferramentas de dev puras (sql.js) com `npm install -D`.
- **Commits:** só com `npm run verify` verde (a partir da fase 2). Mensagens exatamente como nos passos. Terminar cada mensagem de commit com a linha em branco + `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Nunca fazer `git push`. Incluir no commit as alterações aos ficheiros do plano (caixas marcadas).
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
