# Fase 6 – Testes end-to-end no emulador

Prerequisitos:
- Fase 5 concluída e aprovada (gate 5.2).
- Tarefa 1.6 feita: Android Studio instalado no Windows, emulador criado. Verificar: `bash scripts/check-env.sh` → `OK   adb.exe (Windows)`. Se `WARN`: pedir ao utilizador para fazer a 1.6 e PARAR.
- `dist/barbearia-release.apk` existe (senão `bash scripts/build-apk.sh`).

Nota: o `adb` do WSL não vê o emulador do Windows. Usar SEMPRE `"$WIN_ADB"` (definido em `scripts/env.sh`). O `adb.exe` não lê caminhos do WSL, por isso o APK é copiado para a pasta temporária do Windows.

### [ ] 6.1 – `docs/E2E-CHECKLIST.md` e `scripts/install-emulator.sh`; commit
- [ ] **6.1.1** Criar `scripts/install-emulator.sh` (executável):
  ```bash
  #!/usr/bin/env bash
  set -euo pipefail
  cd "$(dirname "$0")/.."
  # shellcheck disable=SC1091
  source scripts/env.sh
  APK="${1:-dist/barbearia-release.apk}"
  WIN_TMP="/mnt/c/Users/fmvca/AppData/Local/Temp"
  test -f "$APK" || { echo "APK não encontrado: $APK"; exit 1; }
  "$WIN_ADB" devices | grep -q "emulator-" || { echo "Nenhum emulador ligado. Abra o emulador no Android Studio."; exit 1; }
  cp "$APK" "$WIN_TMP/barbearia.apk"
  "$WIN_ADB" install -r "$(wslpath -w "$WIN_TMP/barbearia.apk")"
  "$WIN_ADB" shell monkey -p pt.fvieira.barbearia -c android.intent.category.LAUNCHER 1 > /dev/null
  echo "Instalado e aberto."
  ```
- [ ] **6.1.2** Criar `scripts/screenshot.sh` (executável): `source scripts/env.sh; mkdir -p dist/screens; "$WIN_ADB" exec-out screencap -p > "dist/screens/${1:-shot}.png"; echo dist/screens/${1:-shot}.png`.
- [ ] **6.1.3** Criar `docs/E2E-CHECKLIST.md` com uma tabela `| # | Passo | Resultado esperado | OK? |` contendo estes casos (colunas OK vazias):
  1. Abrir a app pela 1.ª vez → ecrã "Novo registo", barra com Registar / Resumo / Histórico.
  2. Guardar desativado sem serviço/valor.
  3. Cabelo + escrever `12` + Guardar → "Registado: Cabelo · 12,00 €"; formulário limpo.
  4. Barba + atalho `10 €` + Guardar → "Registado: Barba · 10,00 €".
  5. Cabelo + Barba + `20,50` + Guardar → "Registado: Cabelo + Barba · 20,50 €".
  6. Escrever `abc` ou `2000` → "Valor inválido (0,01 € a 1000 €)"; Guardar desativado.
  7. Tocar duas vezes rápido em Guardar → só 1 registo novo no Histórico.
  8. Teclado aberto não esconde o botão Guardar (ou é possível fazer scroll até ele).
  9. Resumo → Hoje: Total 42,50 €, Clientes 3, Média 14,17 €.
  10. Resumo → filtro Barba: Total 10,00 €; gráfico "Por serviço" escondido.
  11. Resumo → Semana / Mês / Ano / Tudo: gráfico "Evolução" com barras corretas (o dia/mês/ano atual tem 42,50 €).
  12. Observações mostram percentagem do serviço principal e comparação com o período anterior.
  13. Histórico: 3 registos, mais recente primeiro, com data/hora corretas.
  14. Apagar → Cancelar: registo mantém-se. Apagar → Apagar: registo desaparece; Resumo atualiza.
  15. Fechar a app à força (`"$WIN_ADB" shell am force-stop pt.fvieira.barbearia`) e reabrir → dados mantidos.
  16. Modo de avião ativado → registar e consultar continua a funcionar.
  17. Botão "voltar" do Android no ecrã principal → sai da app sem erro; reabrir mantém dados.
  18. Texto legível, botões fáceis de tocar, sem textos cortados (ecrã Pixel 7).
- [ ] **6.1.4** Commit `test: add E2E checklist and emulator scripts` (a partir daqui o `verify` continua obrigatório).

### [ ] 6.2 – [human] Executar a checklist com o utilizador
- [ ] **6.2.1** Pedir ao utilizador para abrir o emulador (Android Studio → Device Manager → ▶). Depois: `bash scripts/install-emulator.sh`.
  Verify: output termina em "Instalado e aberto." Se `INSTALL_FAILED_UPDATE_INCOMPATIBLE`: `"$WIN_ADB" uninstall pt.fvieira.barbearia` (só no EMULADOR, nunca no telemóvel do barbeiro) e repetir.
- [ ] **6.2.2** Para cada caso da checklist: o utilizador executa (ou o agente executa com `"$WIN_ADB" shell input tap X Y` / `input text 12` se o utilizador preferir), o agente tira screenshot com `bash scripts/screenshot.sh e2e-<n>` e lê a imagem para confirmar o resultado esperado. Marcar `OK` / `FALHA: <descrição>` no `docs/E2E-CHECKLIST.md`.
- [ ] **6.2.3** Registar no Session log quantos casos passaram e a lista de falhas.

### [ ] 6.3 – Corrigir defeitos; commit
- [ ] **6.3.1** Para cada falha: primeiro escrever um teste (unit/db/ui) que reproduz o defeito e falha; depois corrigir; `npm run verify` verde. Se a falha não for reproduzível em Jest (ex. teclado, layout), corrigir e justificar no Session log.
- [ ] **6.3.2** `bash scripts/build-apk.sh && bash scripts/install-emulator.sh` e repetir os casos falhados (+ casos 3, 9, 15 como regressão).
- [ ] **6.3.3** Um commit por defeito: `fix: <descrição curta em inglês>`. Se não houver defeitos: marcar 6.3 como `[-] — sem defeitos`.
  Se uma correção exigir mudar o desenho (`01-technical.md`) ou adicionar dependência: PARAR e reportar.

### [ ] 6.4 – [gate] Aprovação para o telemóvel
Mostrar ao utilizador a checklist preenchida e screenshots principais (`dist/screens/`). Perguntar: "Aprovas preparar a instalação no telemóvel (fase 7)?". PARAR até aprovação; registar no Log do overview.

Fase 6 concluída quando: todos os 18 casos `OK` em `docs/E2E-CHECKLIST.md`, `npm run verify` verde, aprovação registada.
