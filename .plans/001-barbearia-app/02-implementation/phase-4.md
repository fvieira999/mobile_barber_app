# Fase 4 – Interface

Prerequisitos: fase 3 concluída; `npm run verify` verde.
Todos os comandos: `cd /home/kiko/personal_projects/mobile_barber_app && source scripts/env.sh && <comando>`.
Regras: todo o texto visível em português de Portugal. Sem bibliotecas novas. Os ecrãs obtêm dados SÓ via `useSales()`. Usar `react-native-safe-area-context` apenas se já vier no template; caso contrário, `paddingTop: StatusBar.currentHeight` no `AppShell`.

## Nota (fase 2, 2026-11-28): Testing Library 14
Foi instalada a `@testing-library/react-native` 14.1.0 (com `test-renderer`; NÃO usar `react-test-renderer`).
Nesta versão `render`, `rerender`, `unmount` e `fireEvent` / `fireEvent.press` / `fireEvent.changeText` são **assíncronos**:
usar sempre `await renderWithSales(...)` e `await fireEvent.press(...)`. No teste do duplo toque, disparar os dois
`press` sem esperar entre eles.
CORREÇÃO (fase 4): `Promise.all` de dois `press` NÃO funciona (act() sobrepostos, parte o teste seguinte). Além disso,
`fireEvent.press` espera pela Promise devolvida pelo `onPress`: usar `onPress={() => void onSave()}`. No duplo toque,
deixar `addSale` pendente, fazer dois `press` seguidos e só depois resolver dentro de `act`.
O `tsconfig.json` tem `"types": ["jest"]` (TypeScript 6 não inclui tipos globais automaticamente).

## testIDs (fixos — usados em testes UI e na checklist E2E)
| testID | Elemento |
|---|---|
| `tab-register`, `tab-dashboard`, `tab-history` | botões da barra inferior |
| `service-hair`, `service-beard`, `service-hair_beard` | botões de serviço (Registar) |
| `amount-input` | campo de valor |
| `quick-1000`, `quick-1200`, `quick-1500`, `quick-2000` | atalhos de valor |
| `save-button` | Guardar |
| `save-feedback` | mensagem após gravar / erro |
| `period-today` … `period-all` | chips de período |
| `filter-all`, `filter-hair`, `filter-beard`, `filter-hair_beard` | chips de serviço |
| `stat-total`, `stat-count`, `stat-average` | valores dos cartões |
| `chart-services`, `chart-evolution` | gráficos |
| `insights` | lista de observações |
| `history-list`, `history-item-<id>`, `delete-<id>` | histórico |

### [x] 4.1 – Estrutura da app e ecrã Registar; commit
- [x] **4.1.1** Criar `src/ui/theme.ts`:
  ```ts
  export const colors = { bg: '#F5F5F5', card: '#FFFFFF', text: '#1A1A1A', muted: '#666666',
    primary: '#1F6FEB', primaryText: '#FFFFFF', border: '#DDDDDD', danger: '#C62828', success: '#2E7D32',
    hair: '#1F6FEB', beard: '#F59E0B', hair_beard: '#7C3AED' };
  export const font = { body: 16, title: 22, big: 28 };
  export const touch = { minHeight: 56 };
  ```
- [x] **4.1.2** Criar `src/state/SalesContext.tsx`:
  ```tsx
  import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
  import type { SalesRepository } from '../db/salesRepository';

  interface SalesState { repo: SalesRepository; revision: number; notifyChanged: () => void }
  const Ctx = createContext<SalesState | null>(null);

  /** Em produção recebe `load` = openSalesRepository; nos testes recebe um repo falso. */
  export function SalesProvider({ load, children }: { load: () => Promise<SalesRepository>; children: React.ReactNode }) {
    const [repo, setRepo] = useState<SalesRepository | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [revision, setRevision] = useState(0);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => { let alive = true; setError(null);
      load().then(r => alive && setRepo(r)).catch(e => alive && setError(String(e?.message ?? e)));
      return () => { alive = false; }; }, [load, attempt]);
    const notifyChanged = useCallback(() => setRevision(r => r + 1), []);
    if (error) return /* ecrã: "Erro ao abrir a base de dados" + texto do erro + botão "Tentar de novo" (setAttempt(a => a + 1)) */;
    if (!repo) return /* ActivityIndicator centrado */;
    return <Ctx.Provider value={{ repo, revision, notifyChanged }}>{children}</Ctx.Provider>;
  }
  export function useSales(): SalesState { const v = useContext(Ctx); if (!v) throw new Error('useSales outside SalesProvider'); return v; }
  ```
  Completar os dois `return` comentados com componentes RN simples (`View`, `Text`, `Pressable`, `ActivityIndicator`).
- [x] **4.1.3** Criar `src/ui/components/Chip.tsx`: `Chip({ label, selected, onPress, testID })` — `Pressable` com `accessibilityRole="button"`, `accessibilityState={{ selected }}`, fundo `colors.primary` quando selecionado, `minHeight: 44`, `borderRadius: 22`, `paddingHorizontal: 16`.
- [x] **4.1.4** Criar `src/ui/AppShell.tsx`: estado `tab: 'register' | 'dashboard' | 'history'` (default `'register'`); conteúdo ocupa `flex: 1`; barra inferior com 3 `Pressable` iguais (`flex: 1`, `minHeight: touch.minHeight`), rótulos **Registar**, **Resumo**, **Histórico**, testIDs `tab-register`/`tab-dashboard`/`tab-history`, `accessibilityState={{ selected }}`; o separador ativo tem texto/borda `colors.primary`. Renderiza `RegisterScreen`, `DashboardScreen` ou `HistoryScreen` (criar já os dois últimos como placeholders `<Text>Em breve</Text>`).
- [x] **4.1.5** Substituir `App.tsx`:
  ```tsx
  import { StatusBar } from 'expo-status-bar';
  import { openSalesRepository } from './src/db/openDatabase';
  import { SalesProvider } from './src/state/SalesContext';
  import { AppShell } from './src/ui/AppShell';

  export default function App() {
    return (<><StatusBar style="dark" /><SalesProvider load={openSalesRepository}><AppShell /></SalesProvider></>);
  }
  ```
  `openSalesRepository` é uma função de módulo (referência estável) — não passar uma arrow function inline (re-dispararia o `useEffect`).
- [x] **4.1.6** Criar `src/ui/screens/RegisterScreen.tsx`:
  - Título "Novo registo" (`font.title`).
  - 3 botões de serviço em coluna (largura total, `minHeight: 64`, `font.big`-ish 20): `SERVICE_LABELS`; selecionado → fundo da cor do serviço (`colors[service]`) e texto branco; testIDs `service-<tipo>`; `accessibilityState={{ selected }}`.
  - Rótulo "Valor pago (€)"; `TextInput` testID `amount-input`, `keyboardType="decimal-pad"`, `placeholder="0,00"`, `font.big`, centrado.
  - Linha de 4 `Chip` atalhos `10 €`, `12 €`, `15 €`, `20 €` (testIDs `quick-1000` etc.) → preenchem o campo com `"10"`, `"12"`, `"15"`, `"20"`.
  - `amountCents = parseAmount(text)`; se `text !== ''` e `amountCents === null` → texto `colors.danger` "Valor inválido (0,01 € a 1000 €)" com testID `save-feedback`.
  - Botão "Guardar" testID `save-button`, `minHeight: touch.minHeight`, `disabled` quando `!service || amountCents === null || saving`; `accessibilityState={{ disabled }}`.
  - Gravar:
    ```ts
    const savingRef = useRef(false);
    async function onSave() {
      if (savingRef.current || !service || amountCents === null) return;
      savingRef.current = true; setSaving(true);
      try {
        await repo.addSale({ service, amountCents, createdAt: Date.now() });
        notifyChanged();
        setFeedback({ kind: 'ok', text: `Registado: ${SERVICE_LABELS[service]} · ${formatCents(amountCents)}` });
        setService(null); setText('');
      } catch {
        setFeedback({ kind: 'error', text: 'Não foi possível guardar. Tente de novo.' }); // mantém os dados do formulário
      } finally { savingRef.current = false; setSaving(false); }
    }
    ```
    Mensagem `ok` a verde com testID `save-feedback`; desaparece quando o utilizador começa outro registo (mudar serviço ou valor).
  - Envolver em `ScrollView` com `keyboardShouldPersistTaps="handled"`.
- [x] **4.1.7** Criar `tests/helpers/fakeRepository.ts`:
  ```ts
  import type { SalesRepository } from '../../src/db/salesRepository';
  import type { NewSale, Sale } from '../../src/domain/types';

  export function createFakeRepository(initial: Sale[] = []): SalesRepository & { sales: Sale[] } {
    const sales = [...initial];
    let nextId = Math.max(0, ...sales.map(s => s.id)) + 1;
    return {
      sales,
      addSale: jest.fn(async (s: NewSale) => { const sale = { id: nextId++, ...s }; sales.push(sale); return sale; }),
      listSalesBetween: jest.fn(async (a, b) => sales.filter(s => s.createdAt >= a && s.createdAt < b).sort((x, y) => x.createdAt - y.createdAt)),
      listRecent: jest.fn(async n => [...sales].sort((x, y) => y.createdAt - x.createdAt || y.id - x.id).slice(0, n)),
      deleteSale: jest.fn(async id => { const i = sales.findIndex(s => s.id === id); if (i >= 0) sales.splice(i, 1); }),
      getFirstSaleAt: jest.fn(async () => (sales.length ? Math.min(...sales.map(s => s.createdAt)) : null)),
    };
  }
  ```
- [x] **4.1.8** Criar `tests/helpers/renderWithSales.tsx`:
  ```tsx
  import { render } from '@testing-library/react-native';
  import type { SalesRepository } from '../../src/db/salesRepository';
  import { SalesProvider } from '../../src/state/SalesContext';

  export function renderWithSales(ui: React.ReactElement, repo: SalesRepository) {
    const load = () => Promise.resolve(repo);
    return render(<SalesProvider load={load}>{ui}</SalesProvider>);
  }
  ```
  Nos testes, esperar pelo carregamento com `await screen.findByTestId(...)`.
- [x] **4.1.9** Criar `tests/ui/RegisterScreen.test.tsx` (usar `screen`, `fireEvent`, `waitFor`; `jest.useFakeTimers` NÃO é necessário):
  - Botão Guardar desativado no início (`expect(btn).toBeDisabled()`).
  - Escolher `service-hair` + escrever `12,50` + Guardar → `repo.addSale` chamado 1× com `{ service: 'hair', amountCents: 1250, createdAt: expect.any(Number) }`; aparece `"Registado: Cabelo · 12,50 €"`; campo volta a `""`.
  - Atalho `quick-1500` preenche `amount-input` com `"15"`.
  - Escrever `abc` → mostra `"Valor inválido (0,01 € a 1000 €)"` e Guardar desativado.
  - Dois `fireEvent.press` seguidos em Guardar → `addSale` chamado 1×.
  - `addSale` rejeita (`mockRejectedValueOnce`) → mostra `"Não foi possível guardar. Tente de novo."` e o valor escrito mantém-se.
- [x] **4.1.10** Criar `tests/ui/AppShell.test.tsx`: abre em Registar (vê "Novo registo"); carregar em `tab-dashboard` muda de ecrã; `SalesProvider` com `load` que rejeita mostra "Erro ao abrir a base de dados" e "Tentar de novo".
  Verify: `npm test -- tests/ui` → passam. Se o Jest se queixar de matchers (`toBeDisabled`), confirmar que a versão de `@testing-library/react-native` é ≥ 12.4 (matchers incluídos) e registar os matchers: `"setupFilesAfterEnv": ["@testing-library/react-native/extend-expect"]` à config `jest` (só se necessário).
- [x] **4.1.11** `npm run verify` verde → commit `feat(ui): add app shell and register screen`.

### [x] 4.2 – Ecrã Dashboard; commit
- [x] **4.2.1** Criar `src/ui/components/StatCard.tsx`: `StatCard({ label, value, testID })` — cartão branco, `label` em `colors.muted` 14, `value` (`Text` com o `testID`) em `font.title` negrito; 3 lado a lado (`flex: 1`).
- [x] **4.2.2** Criar `src/ui/components/BarChart.tsx`:
  ```tsx
  export interface BarDatum { label: string; valueCents: number; color?: string }
  export function BarChart({ title, data, testID }: { title: string; data: BarDatum[]; testID: string }) { … }
  ```
  - Barras horizontais: por linha, rótulo à esquerda (largura fixa 64), barra (`height: 20`, `borderRadius: 4`, largura `${max ? Math.round(v / max * 100) : 0}%` dentro de um contentor `flex: 1`), valor `formatCents(v)` à direita.
  - Valor 0 → barra com largura 0 mas linha visível. Se `max === 0`, mostrar "Sem dados" em vez das barras.
  - `accessibilityLabel` por linha: `"${label}: ${formatCents(v)}"`.
- [x] **4.2.3** Criar `src/ui/screens/DashboardScreen.tsx`:
  - Estado: `period: PeriodKey = 'week'`, `filter: ServiceFilter = 'all'`, `data` com `{ current: Sale[]; previous: Sale[] | null; firstSaleAt: number | null }`.
  - Carregar em `useEffect` dependente de `[period, revision, repo]`:
    ```ts
    const now = new Date();
    const range = getPeriodRange(period, now);
    const prevRange = getPreviousRange(period, now);
    const [current, previous, firstSaleAt] = await Promise.all([
      repo.listSalesBetween(range.start, range.end),
      prevRange ? repo.listSalesBetween(prevRange.start, prevRange.end) : Promise.resolve(null),
      repo.getFirstSaleAt(),
    ]);
    ```
    (Guardar `now` em estado junto com os dados, para os buckets usarem o mesmo instante.)
  - Derivados (`useMemo`): `cur = filterByService(current, filter)`, `prev = previous && filterByService(previous, filter)`, `summary = summarize(cur)`, `buckets = buildBuckets(period, now, firstSaleAt)`, `insights = buildInsights({ periodKey: period, filter, current: cur, previous: prev, buckets })`.
  - Layout (`ScrollView`): título "Resumo"; linha horizontal de chips de período (`PERIOD_KEYS`, `PERIOD_LABELS`, testIDs `period-<key>`); linha de chips de serviço ("Todos" + `SERVICE_LABELS`, testIDs `filter-<x>`); 3 `StatCard`: "Total" `formatCents(summary.totalCents)` (`stat-total`), "Clientes" `String(summary.count)` (`stat-count`), "Média" `formatCents(summary.averageCents)` (`stat-average`); `BarChart` "Por serviço" (`chart-services`) com os 3 serviços e cores do tema — só se `filter === 'all'`; `BarChart` "Evolução" (`chart-evolution`) com `buckets.map((b, i) => ({ label: b.label, valueCents: totalsByBucket(cur, buckets)[i] }))` — só se `buckets.length > 0`; secção "Observações" (`View` testID `insights`) com cada frase num `Text` precedido de "• ".
  - Enquanto carrega pela 1.ª vez: `ActivityIndicator`. Erro de leitura: texto "Não foi possível carregar os dados."
- [x] **4.2.4** Criar `tests/ui/DashboardScreen.test.tsx`. Usar `jest.useFakeTimers({ now: new Date(2026, 10, 28, 15, 0), doNotFake: ['nextTick', 'setImmediate'] })` e `jest.useRealTimers()` no `afterEach`. Dados: hair 30 € seg 23/11, beard 20 € sáb 28/11, hair_beard 25 € em 10/11 (fora da semana), hair 40 € em 18/11 (semana passada).
  - Por omissão (Semana, Todos): `stat-total` = `"50,00 €"`, `stat-count` = `"2"`, `stat-average` = `"25,00 €"`; observações contêm `"+25% face à semana passada (40,00 €)."`.
  - `period-month` → `stat-total` = `"115,00 €"`, `stat-count` = `"4"`.
  - `filter-beard` (semana) → `stat-total` = `"20,00 €"`; `chart-services` não existe (`queryByTestId` → null).
  - `period-today` → `chart-evolution` não existe; total `"20,00 €"`.
  - Repo vazio → `"Ainda sem registos neste período."` e `stat-total` = `"0,00 €"`.
  Verify: `npm test -- tests/ui/DashboardScreen.test.tsx` → passam.
  Se os fake timers bloquearem as promises: trocar para `jest.spyOn(Date, 'now')` + injetar `now` via prop opcional `now?: () => Date` no `DashboardScreen` (default `() => new Date()`) e passar a data fixa nos testes. Esta é a única alteração de desenho permitida aqui.
- [x] **4.2.5** `npm run verify` verde → commit `feat(ui): add dashboard screen`.

### [x] 4.3 – Ecrã Histórico; commit
- [x] **4.3.1** Criar `src/domain/dates.ts` (puro) com `formatDateTime(ms: number): string` → `"28/11 14:32"` (dia/mês com 2 dígitos, hora:min 24h, hora local) e testar em `tests/unit/dates.test.ts` (`new Date(2026, 0, 5, 9, 7)` → `"05/01 09:07"`).
- [x] **4.3.2** Criar `src/ui/screens/HistoryScreen.tsx`:
  - Título "Histórico" + subtítulo "Últimos 100 registos".
  - `FlatList` testID `history-list` com `repo.listRecent(100)`, recarrega quando `revision` muda.
  - Cada item (testID `history-item-<id>`): à esquerda `formatDateTime(createdAt)` e `SERVICE_LABELS[service]`; à direita `formatCents(amountCents)` e botão "Apagar" (testID `delete-<id>`, cor `colors.danger`, `minHeight: 44`).
  - Apagar:
    ```ts
    Alert.alert('Apagar registo?', `${SERVICE_LABELS[s.service]} · ${formatCents(s.amountCents)} · ${formatDateTime(s.createdAt)}`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Apagar', style: 'destructive', onPress: async () => { await repo.deleteSale(s.id); notifyChanged(); } },
    ]);
    ```
    Em erro ao apagar: `Alert.alert('Erro', 'Não foi possível apagar.')`.
  - Lista vazia: "Ainda não há registos."
- [x] **4.3.3** Criar `tests/ui/HistoryScreen.test.tsx` (`jest.spyOn(Alert, 'alert')`):
  - Mostra os itens mais recentes primeiro, com `"Cabelo"` e `"12,00 €"`.
  - Carregar `delete-<id>` chama `Alert.alert` com título `'Apagar registo?'`; executar o `onPress` do botão "Apagar" (3.º argumento, índice 1) → `repo.deleteSale` chamado com o id e o item desaparece.
  - Botão "Cancelar" → `deleteSale` não chamado.
  - Repo vazio → `"Ainda não há registos."`.
- [x] **4.3.4** Teste de integração em `tests/ui/AppFlow.test.tsx`: com `createFakeRepository()`, renderizar `<AppShell />` via `renderWithSales`; registar Cabelo 12 € → ir a `tab-dashboard` (período Hoje) → `stat-total` = `"12,00 €"` → ir a `tab-history` → item visível → apagar → voltar a Resumo → `"0,00 €"`.
- [x] **4.3.5** `npm run verify` verde → commit `feat(ui): add history screen`.

Fase 4 concluída quando: `npm test` verde (unit + db + ui); 3 commits feitos.
