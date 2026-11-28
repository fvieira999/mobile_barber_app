# 001 – Desenho técnico

## Arquitetura

```
┌──────────────── App (React Native / Expo) ────────────────┐
│  App.tsx                                                   │
│   └─ SalesProvider (abre BD, expõe repo + revision)        │
│       └─ AppShell (estado: tab)                            │
│           ├─ RegisterScreen   ── repo.addSale()            │
│           ├─ DashboardScreen  ── repo.listSalesBetween()   │
│           │     └─ domain: periods → stats → insights      │
│           └─ HistoryScreen    ── repo.listRecent/delete    │
│                                                            │
│  src/domain (TS puro, sem RN)   src/db (SQL)               │
│                                  └─ SqlDb (interface)      │
└────────────────────────────────────┬───────────────────────┘
                 produção: expo-sqlite│ testes: sql.js (wasm)
                                     ▼
                            barber.db (SQLite no telemóvel)
```

- A UI nunca escreve SQL; fala com `SalesRepository`.
- `src/domain` não importa React Native → testes rápidos em Node.
- `revision` (número no contexto) incrementa após cada escrita confirmada; Dashboard e Histórico recarregam quando muda.

## Ambiente (WSL2 Ubuntu 24.04)

| Ferramenta | Origem | Local |
|---|---|---|
| Node 22 LTS + npm | nvm (`.nvmrc` = `22`) | `~/.nvm` |
| JDK 17 Temurin | sdkman (`sdk install java 17.x-tem`), default continua 24 | `~/.sdkman/candidates/java/17.*-tem` |
| Android cmdline-tools, platform-tools, build-tools | dl.google.com + `sdkmanager` | `~/Android/Sdk` (`ANDROID_HOME`) |
| Android Studio + emulador | Windows (utilizador) | `C:\Users\fmvca\AppData\Local\Android\Sdk` |

`scripts/env.sh` (sourced antes de qualquer comando npm/gradle) define `JAVA_HOME`, `ANDROID_HOME`, `PATH` e ativa o Node 22. O Gradle descarrega automaticamente platforms/NDK que faltem, desde que as licenças estejam aceites.

## Ficheiros e módulos

| Caminho | Conteúdo |
|---|---|
| `.nvmrc` | `22` |
| `scripts/env.sh` | variáveis de ambiente para build |
| `scripts/check-env.sh` | verifica versões de node, java, sdkmanager, adb |
| `scripts/build-apk.sh` | `expo prebuild` + `gradlew assembleRelease`, copia APK para `dist/` |
| `scripts/install-emulator.sh` | instala `dist/barbearia-release.apk` via `adb.exe` do Windows |
| `scripts/sign-apk.sh` | assina o APK com keystore próprio via `apksigner` |
| `App.tsx` | raiz: `SalesProvider` + `AppShell` |
| `app.json` | nome "Barbearia", `slug` "barbearia", `android.package` = `pt.fvieira.barbearia`, `android.versionCode` 1; mantém o backup automático do Android (default) |
| `src/domain/types.ts` | `ServiceType`, `Sale`, `NewSale`, rótulos |
| `src/domain/money.ts` | `parseAmount`, `formatCents` |
| `src/domain/periods.ts` | `PeriodKey`, `getPeriodRange`, `getPreviousRange`, `buildBuckets` |
| `src/domain/stats.ts` | `filterByService`, `summarize`, `totalsByService`, `totalsByBucket` |
| `src/domain/insights.ts` | `buildInsights` |
| `src/db/sqlDb.ts` | interface `SqlDb` |
| `src/db/migrate.ts` | `migrate(db)` via `PRAGMA user_version` |
| `src/db/salesRepository.ts` | `SalesRepository` + `createSalesRepository(db)` |
| `src/db/openDatabase.ts` | abre `barber.db` com expo-sqlite e migra |
| `src/state/SalesContext.tsx` | `SalesProvider`, `useSales()` |
| `src/ui/theme.ts` | cores, tamanhos de letra |
| `src/ui/AppShell.tsx` | barra inferior com 3 separadores |
| `src/ui/components/{Chip,BarChart,StatCard}.tsx` | componentes simples |
| `src/ui/screens/{RegisterScreen,DashboardScreen,HistoryScreen}.tsx` | ecrãs |
| `tests/unit/*.test.ts` | domínio |
| `tests/db/*.test.ts` | SQL com sql.js |
| `tests/ui/*.test.tsx` | ecrãs com Testing Library + repo falso |
| `tests/helpers/{sqljsDb,fakeRepository,renderWithSales}.ts(x)` | utilitários de teste |
| `docs/E2E-CHECKLIST.md`, `docs/INSTALACAO.md` | verificação manual e instalação |
| `README.md` | como correr, testar, compilar; versões resolvidas |

A pasta `android/` é gerada por `expo prebuild` e fica no `.gitignore` (Continuous Native Generation). Todas as configurações nativas vão para `app.json`.

## Interfaces

```ts
// src/domain/types.ts
export type ServiceType = 'hair' | 'beard' | 'hair_beard';
export const SERVICE_TYPES: readonly ServiceType[] = ['hair', 'beard', 'hair_beard'];
export const SERVICE_LABELS: Record<ServiceType, string> =
  { hair: 'Cabelo', beard: 'Barba', hair_beard: 'Cabelo + Barba' };
export interface Sale { id: number; service: ServiceType; amountCents: number; createdAt: number } // createdAt = epoch ms
export type NewSale = Omit<Sale, 'id'>;
export type ServiceFilter = ServiceType | 'all';

// src/domain/money.ts
export const MAX_AMOUNT_CENTS = 100_000;               // 1000 €
export function parseAmount(input: string): number | null; // "12" "12,5" "12.50" " 7 " → cents; inválido/0/>max → null
export function formatCents(cents: number): string;    // 1250 → "12,50 €"; 123456 → "1 234,56 €"; -500 → "-5,00 €"

// src/domain/periods.ts
export type PeriodKey = 'today' | 'week' | 'month' | 'year' | 'all';
export interface Range { start: number; end: number }          // [start, end) epoch ms, hora local
export interface Bucket extends Range { label: string }
export const PERIOD_LABELS: Record<PeriodKey, string>;          // Hoje, Semana, Mês, Ano, Tudo
export function getPeriodRange(key: PeriodKey, now: Date): Range;          // 'all' → {start: 0, end: fim de hoje}
export function getPreviousRange(key: PeriodKey, now: Date): Range | null; // 'all' → null
export function buildBuckets(key: PeriodKey, now: Date, firstSaleAt: number | null): Bucket[];

// src/domain/stats.ts
export interface Summary { totalCents: number; count: number; averageCents: number } // média arredondada; 0 se count=0
export function filterByService(sales: Sale[], f: ServiceFilter): Sale[];
export function summarize(sales: Sale[]): Summary;
export function totalsByService(sales: Sale[]): Record<ServiceType, number>;
export function totalsByBucket(sales: Sale[], buckets: Bucket[]): number[];

// src/domain/insights.ts
export interface InsightInput { periodKey: PeriodKey; filter: ServiceFilter; current: Sale[]; previous: Sale[] | null; buckets: Bucket[] }
export function buildInsights(input: InsightInput): string[];

// src/db/sqlDb.ts  — subconjunto compatível com SQLiteDatabase do expo-sqlite
export type SqlParam = string | number | null;
export interface SqlDb {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: SqlParam[]): Promise<{ lastInsertRowId: number; changes: number }>;
  getAllAsync<T>(sql: string, params: SqlParam[]): Promise<T[]>;
}

// src/db/salesRepository.ts
export interface SalesRepository {
  addSale(s: NewSale): Promise<Sale>;
  listSalesBetween(start: number, end: number): Promise<Sale[]>; // ordenado por createdAt ASC
  listRecent(limit: number): Promise<Sale[]>;                    // createdAt DESC, id DESC
  deleteSale(id: number): Promise<void>;
  getFirstSaleAt(): Promise<number | null>;
}
```

## Dados

```sql
CREATE TABLE IF NOT EXISTS sales (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  service      TEXT    NOT NULL CHECK (service IN ('hair','beard','hair_beard')),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0 AND amount_cents <= 100000),
  created_at   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at);
PRAGMA user_version = 1;
```
- Migração: lê `PRAGMA user_version`; `0` → cria v1; `1` → nada; `> 1` → lança erro (`Unsupported database version`), nunca apaga dados.
- Valores sempre em cêntimos inteiros; datas em epoch ms; nada formatado na BD.
- Mapeamento explícito `amount_cents → amountCents`, `created_at → createdAt`.

## Lógica principal

**Períodos (hora local, semana começa segunda):**
- `today`: 00:00 de hoje → 00:00 de amanhã. Anterior: ontem.
- `week`: segunda 00:00 → segunda seguinte. Anterior: semana passada. Buckets: 7 dias, rótulos `Seg Ter Qua Qui Sex Sáb Dom`.
- `month`: dia 1 → dia 1 do mês seguinte. Anterior: mês passado. Buckets: dias 1–7, 8–14, 15–21, 22–28, 29–fim (o último só se o mês tiver > 28 dias); rótulos `1–7`, … `29–31`.
- `year`: 1 jan → 1 jan seguinte. Anterior: ano passado. Buckets: 12 meses `Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez`.
- `all`: `start = 0`, `end` = 00:00 de amanhã. Sem anterior. Buckets: um por ano, do ano de `firstSaleAt` até ao ano atual (vazio se `firstSaleAt` null).
- `today`: buckets = `[]` (sem gráfico de evolução).
- Datas construídas com `new Date(y, m, d)` (hora local) para respeitar mudanças de hora (DST); nunca somar `24*3600*1000`.

**Observações (`buildInsights`)**, por esta ordem, cada uma só se aplicável:
1. Sem vendas no período → só `"Ainda sem registos neste período."`
2. Só com filtro `all`: serviço com maior faturação → `"Cabelo representa 60% da faturação."` (percentagem arredondada; empate → ordem de `SERVICE_TYPES`).
3. Se `previous` não é null: total anterior > 0 → `"+15% face à semana passada (120,00 €)."` / `"-10% face ao mês passado (300,00 €)."` / `"Igual ao ano passado (…)."` quando 0%; total anterior = 0 → `"Sem faturação na semana passada."`. Nomes: today→`ontem`, week→`à semana passada`, month→`ao mês passado`, year→`ao ano passado` (frase: `face ${nome}`; para ontem: `"face a ontem"`).
4. Se há ≥ 2 buckets com valor > 0: melhor bucket → `"Melhor dia: Sáb (80,00 €)."`; nome: week→`dia`, month→`semana`, year→`mês`, all→`ano`.
(Os textos exatos estão no guia de implementação e nos testes.)

**Dashboard:** carrega `listSalesBetween` para o período atual e o anterior, filtra por serviço em memória, calcula `summarize`, `totalsByService` (gráfico "Por serviço", só com filtro `all`), `totalsByBucket` (gráfico "Evolução", só se houver buckets) e `buildInsights`. Volume esperado (milhares de registos/ano) é pequeno para fazer isto em JS.

## UI (simples e intuitiva)
- Barra inferior fixa com 3 botões grandes: **Registar**, **Resumo**, **Histórico**. Abre em **Registar**.
- **Registar:** 3 botões grandes de serviço (seleção única, destacado quando escolhido) → campo de valor (`keyboardType="decimal-pad"`, sufixo €) + atalhos `10 €`, `12 €`, `15 €`, `20 €` → botão **Guardar** (desativado até haver serviço e valor válido; desativado enquanto grava para evitar duplos toques). Após gravar: mensagem `"Registado: Cabelo · 12,00 €"` e formulário limpo. Valor inválido: `"Valor inválido (0,01 € a 1000 €)"`.
- **Resumo:** chips de período (Hoje/Semana/Mês/Ano/Tudo, default Semana), chips de serviço (Todos/Cabelo/Barba/Cabelo + Barba), 3 cartões (Total, Clientes, Média), gráfico "Por serviço", gráfico "Evolução", lista "Observações".
- **Histórico:** últimos 100 registos (`28/11 14:32 · Cabelo · 12,00 €`) com botão **Apagar** → `Alert` de confirmação ("Apagar registo?" / Cancelar / Apagar).
- Letra ≥ 16, botões ≥ 56 dp de altura, alto contraste, tema claro fixo.
- `testID`s fixos (lista no guia) usados por testes UI e E2E.

## Alternativas rejeitadas
- **Flutter / Kotlin nativo**: também gratuitos, mas o utilizador sugeriu React; Expo tem SQLite e build local simples.
- **EAS Build**: exige conta e tem limites no plano grátis; build local com Gradle é 100% offline e grátis.
- **Expo Router / React Navigation**: 3 ecrãs não justificam a dependência.
- **Bibliotecas de gráficos** (victory-native, chart-kit, skia): dependências nativas pesadas para barras simples.
- **Agregação em SQL**: possível, mas obriga a testar SQL com datas locais; JS puro é mais simples de testar e suficiente para o volume.
- **better-sqlite3 nos testes**: módulo nativo compilado; sql.js é JS/wasm puro, sem compilação.
- **Android Studio no WSL**: GUI via WSLg instável; utilizador escolheu Windows.

## Estratégia de testes
| Nível | O quê | Ferramenta | Comando |
|---|---|---|---|
| Unitário | money, periods (incl. limites de mês/ano, ano bissexto, segunda-feira), stats, insights | Jest (jest-expo) | `npm test -- tests/unit` |
| BD | migração (0→1, 1→1, versão futura falha), CRUD, ordenação, intervalos half-open, CHECKs | Jest + sql.js, `@jest-environment node` | `npm test -- tests/db` |
| UI | Registar (validação, gravar, duplo toque), Resumo (totais, filtros, vazio), Histórico (apagar com confirmação) | @testing-library/react-native + repo falso | `npm test -- tests/ui` |
| Estático | tipos, lint | `tsc --noEmit`, `expo lint` | `npm run typecheck`, `npm run lint` |
| Tudo | — | — | `npm run verify` |
| E2E | checklist manual no emulador, APK release | Android Studio (Windows) + `adb.exe` | `bash scripts/install-emulator.sh` |

Testes de períodos usam datas fixas (`new Date(2026, 10, 28, 15, 0)` = sábado 28/11/2026) — nunca `Date.now()`. Jest corre com `TZ=Europe/Lisbon` (definido no script `test`) para resultados determinísticos.

## Riscos, casos-limite e armadilhas
- **JDK default 24** → Gradle/AGP falha com "Unsupported class file major version". Usar sempre `source scripts/env.sh`.
- **`create-expo-app` recusa diretoria não vazia** → criar numa pasta temporária e mover os ficheiros para a raiz.
- **`expo install` vs `npm install`**: pacotes Expo/RN sempre com `npx expo install` para versões compatíveis com o SDK.
- **adb do WSL não vê o emulador do Windows** → usar `adb.exe` do Windows; caminhos com `wslpath -w`.
- **APK debug precisa do Metro** → para E2E usar `assembleRelease` (assinado com chave debug pelo template Expo).
- **Hermes / Intl**: `formatCents` e datas formatados à mão (sem `Intl`/`toLocaleString`) para comportamento igual em Jest e Android.
- **DST**: buckets e intervalos via construtor `Date(y,m,d)`; teste com a mudança de hora de 25/10/2026 e 29/03/2026 (Lisboa).
- **Duplo toque em Guardar** → flag `saving` + `useRef` síncrono.
- **Perda do keystore** → não é possível atualizar sem desinstalar (perde dados). Guardar backup fora do PC.
- **Desinstalar apaga `barber.db`** → avisar em `docs/INSTALACAO.md`. Atualizações (mesmo keystore + `versionCode` maior) preservam os dados.
- **Gradle lento no 1.º build** (descarrega ~1–2 GB) → timeout longo (até 30 min), correr em background.
