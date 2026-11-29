# Fase 3 – Domínio e base de dados

Prerequisitos: fase 2 concluída; `npm run verify` verde.
Todos os comandos: `cd /home/kiko/personal_projects/mobile_barber_app && source scripts/env.sh && <comando>`.
Regras: `src/domain/*` NÃO importa `react`, `react-native` nem `expo-*`. Datas de teste fixas; referência: `new Date(2026, 10, 28, 15, 0)` = **sábado 28/11/2026 15:00** (meses em JS começam em 0). Mudanças de hora em Lisboa 2026: 29/03 e 25/10 (domingos).

### [x] 3.1 – Tipos de domínio e `money.ts`; commit
- [x] **3.1.1** Criar `src/domain/types.ts` exatamente com o bloco "src/domain/types.ts" de `01-technical.md` (Interfaces).
- [x] **3.1.2** Criar `src/domain/money.ts`:
  ```ts
  export const MAX_AMOUNT_CENTS = 100_000;

  /** "12" | "12,5" | "12.50" | " 7 " → cêntimos. Inválido, 0 ou > 1000 € → null. */
  export function parseAmount(input: string): number | null {
    const s = input.trim().replace(',', '.');
    if (!/^\d{1,4}(\.\d{1,2})?$/.test(s)) return null;
    const [euros, dec = ''] = s.split('.');
    const cents = Number(euros) * 100 + Number(dec.padEnd(2, '0'));
    if (cents <= 0 || cents > MAX_AMOUNT_CENTS) return null;
    return cents;
  }

  /** 1250 → "12,50 €"; 123456 → "1 234,56 €"; -500 → "-5,00 €". Separador de milhares: espaço normal. */
  export function formatCents(cents: number): string {
    const sign = cents < 0 ? '-' : '';
    const abs = Math.abs(Math.round(cents));
    const euros = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const dec = (abs % 100).toString().padStart(2, '0');
    return `${sign}${euros},${dec} €`;
  }
  ```
- [x] **3.1.3** Criar `tests/unit/money.test.ts` com `it.each` cobrindo:
  | entrada `parseAmount` | esperado |
  |---|---|
  | `"12"` | 1200 |
  | `"12,5"` | 1250 |
  | `"12.50"` | 1250 |
  | `" 7 "` | 700 |
  | `"0,01"` | 1 |
  | `"1000"` | 100000 |
  | `"1000,01"` | null |
  | `"0"` / `"0,00"` | null |
  | `""` / `"abc"` / `"-5"` / `"1,234"` / `"1.2.3"` / `"12,"` | null |

  | entrada `formatCents` | esperado |
  |---|---|
  | 0 | `"0,00 €"` |
  | 5 | `"0,05 €"` |
  | 1250 | `"12,50 €"` |
  | 123456 | `"1 234,56 €"` |
  | 100000000 | `"1 000 000,00 €"` |
  | -500 | `"-5,00 €"` |
  Verify: `npm test -- tests/unit/money.test.ts` → todos passam.
- [x] **3.1.4** `npm run verify` verde → commit `feat(domain): add service types and money helpers` (com a linha Co-Authored-By, ver Contexto).

### [ ] 3.2 – `periods.ts`; commit
- [ ] **3.2.1** Criar `src/domain/periods.ts`:
  ```ts
  export type PeriodKey = 'today' | 'week' | 'month' | 'year' | 'all';
  export interface Range { start: number; end: number }
  export interface Bucket extends Range { label: string }

  export const PERIOD_KEYS: readonly PeriodKey[] = ['today', 'week', 'month', 'year', 'all'];
  export const PERIOD_LABELS: Record<PeriodKey, string> =
    { today: 'Hoje', week: 'Semana', month: 'Mês', year: 'Ano', all: 'Tudo' };
  export const WEEKDAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  export const MONTH_LABELS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

  const day = (y: number, m: number, d: number) => new Date(y, m, d).getTime(); // local 00:00, normaliza overflow

  function mondayOf(now: Date): Date {
    const offset = (now.getDay() + 6) % 7; // segunda=0 … domingo=6
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
  }

  export function getPeriodRange(key: PeriodKey, now: Date): Range {
    const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    switch (key) {
      case 'today': return { start: day(y, m, d), end: day(y, m, d + 1) };
      case 'week': { const mo = mondayOf(now); const [yy, mm, dd] = [mo.getFullYear(), mo.getMonth(), mo.getDate()];
        return { start: day(yy, mm, dd), end: day(yy, mm, dd + 7) }; }
      case 'month': return { start: day(y, m, 1), end: day(y, m + 1, 1) };
      case 'year': return { start: day(y, 0, 1), end: day(y + 1, 0, 1) };
      case 'all': return { start: 0, end: day(y, m, d + 1) };
    }
  }

  export function getPreviousRange(key: PeriodKey, now: Date): Range | null {
    const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    switch (key) {
      case 'today': return getPeriodRange('today', new Date(y, m, d - 1));
      case 'week': return getPeriodRange('week', new Date(y, m, d - 7));
      case 'month': return getPeriodRange('month', new Date(y, m - 1, 1));
      case 'year': return getPeriodRange('year', new Date(y - 1, 0, 1));
      case 'all': return null;
    }
  }

  export function buildBuckets(key: PeriodKey, now: Date, firstSaleAt: number | null): Bucket[] {
    // today → []
    // week  → 7 buckets a partir de segunda; label WEEKDAY_LABELS[i]; start=day(..dd+i), end=day(..dd+i+1)
    // month → [1,8), [8,15), [15,22), [22,29), [29, dia 1 do mês seguinte) — o último só se o mês tiver > 28 dias;
    //         labels "1–7", "8–14", "15–21", "22–28", "29–<últimoDia>" (traço é EN DASH U+2013)
    // year  → 12 buckets; label MONTH_LABELS[i]; [day(y,i,1), day(y,i+1,1))
    // all   → firstSaleAt null → []; senão um bucket por ano de new Date(firstSaleAt).getFullYear() até y;
    //         label String(ano); [day(ano,0,1), day(ano+1,0,1))
  }
  ```
  Implementar `buildBuckets` exatamente como descrito nos comentários (último dia do mês: `new Date(y, m + 1, 0).getDate()`).
- [ ] **3.2.2** Criar `tests/unit/periods.test.ts`. `now = new Date(2026, 10, 28, 15, 0)`. Casos (comparar com `new Date(...).getTime()`):
  - `today` → `[28/11 00:00, 29/11 00:00)`; anterior → `[27/11, 28/11)`.
  - `week` → `[seg 23/11, seg 30/11)`; anterior → `[16/11, 23/11)`.
  - `week` com `now` = domingo `new Date(2026, 10, 29, 23, 59)` → mesmo intervalo `[23/11, 30/11)`.
  - `week` com `now` = segunda `new Date(2026, 10, 23, 0, 0)` → `[23/11, 30/11)`.
  - `week` com `now = new Date(2026, 9, 21)` (contém mudança de hora 25/10) → `end - start === 7*86400000 + 3600000`.
  - `month` → `[1/11, 1/12)`; anterior → `[1/10, 1/11)`. Com `now = new Date(2026, 0, 15)` anterior → `[1/12/2025, 1/1/2026)`.
  - `year` → `[1/1/2026, 1/1/2027)`; anterior → `[1/1/2025, 1/1/2026)`.
  - `all` → `start === 0`, `end === 29/11/2026 00:00`; anterior → `null`.
  - `buildBuckets('today', …)` → `[]`.
  - `buildBuckets('week', …)` → 7 itens, labels `Seg…Dom`, primeiro começa a 23/11, último acaba a 30/11.
  - `buildBuckets('month', now)` (novembro, 30 dias) → 5 itens, labels `["1–7","8–14","15–21","22–28","29–30"]`, último acaba a 1/12.
  - `buildBuckets('month', new Date(2026, 1, 10))` (fevereiro 2026, 28 dias) → 4 itens.
  - `buildBuckets('month', new Date(2028, 1, 10))` (fevereiro 2028, bissexto) → 5 itens, último label `"29–29"`.
  - `buildBuckets('year', …)` → 12 itens, labels `Jan…Dez`.
  - `buildBuckets('all', now, null)` → `[]`; com `firstSaleAt = new Date(2024, 5, 1).getTime()` → labels `["2024","2025","2026"]`.
  - Os buckets de cada período são contíguos: `b[i].end === b[i+1].start`, e o 1.º `start`/último `end` coincidem com `getPeriodRange` (exceto `all`).
  Verify: `npm test -- tests/unit/periods.test.ts` → todos passam.
  Se o teste de mudança de hora falhar com diferença 0: o Jest não está em `TZ=Europe/Lisbon` → correr via `npm test`, não `npx jest`.
- [ ] **3.2.3** `npm run verify` verde → commit `feat(domain): add period ranges and chart buckets`.

### [ ] 3.3 – `stats.ts` e `insights.ts`; commit
- [ ] **3.3.1** Criar `src/domain/stats.ts` com as assinaturas de `01-technical.md`:
  - `filterByService(sales, 'all')` devolve o mesmo array; senão filtra por `service`.
  - `summarize`: `totalCents` = soma; `count` = length; `averageCents = count ? Math.round(total / count) : 0`.
  - `totalsByService`: objeto com as 3 chaves sempre presentes (0 se não houver).
  - `totalsByBucket`: para cada bucket, soma das vendas com `start <= createdAt < end`.
- [ ] **3.3.2** Criar `src/domain/insights.ts`:
  ```ts
  import { formatCents } from './money';
  import type { Bucket, PeriodKey } from './periods';
  import { summarize, totalsByBucket, totalsByService } from './stats';
  import { SERVICE_LABELS, SERVICE_TYPES, type Sale, type ServiceFilter } from './types';

  export interface InsightInput { periodKey: PeriodKey; filter: ServiceFilter; current: Sale[]; previous: Sale[] | null; buckets: Bucket[] }

  const PREVIOUS_NAME: Record<Exclude<PeriodKey, 'all'>, { face: string; sem: string }> = {
    today: { face: 'face a ontem', sem: 'ontem' },
    week:  { face: 'face à semana passada', sem: 'na semana passada' },
    month: { face: 'face ao mês passado', sem: 'no mês passado' },
    year:  { face: 'face ao ano passado', sem: 'no ano passado' },
  };
  const BUCKET_NOUN: Record<PeriodKey, string> = { today: '', week: 'dia', month: 'semana', year: 'mês', all: 'ano' };

  export function buildInsights(i: InsightInput): string[] { /* regras abaixo */ }
  ```
  Regras, por esta ordem (o input `current`/`previous` JÁ vem filtrado por serviço):
  1. `current.length === 0` → devolver `["Ainda sem registos neste período."]` e terminar.
  2. Se `filter === 'all'`: serviço com maior total (`totalsByService`; empate → primeiro em `SERVICE_TYPES`); `pct = Math.round(top / total * 100)` → `"${SERVICE_LABELS[s]} representa ${pct}% da faturação."`
  3. Se `previous !== null` (e `periodKey !== 'all'`): `prev = summarize(previous).totalCents`.
     - `prev === 0` → `"Sem faturação ${sem}."` (ex. `"Sem faturação na semana passada."`, `"Sem faturação ontem."`)
     - senão `pct = Math.round((cur - prev) / prev * 100)`:
       `pct > 0` → `"+${pct}% ${face} (${formatCents(prev)})."`; `pct < 0` → `"${pct}% ${face} (${formatCents(prev)})."`; `pct === 0` → `"Igual ${face.replace('face ', '')} (${formatCents(prev)})."` — ex. `"Igual à semana passada (120,00 €)."`, `"Igual a ontem (…)."`
  4. `totals = totalsByBucket(current, buckets)`; se pelo menos 2 buckets têm valor > 0: melhor = maior valor (empate → o primeiro) → `"Melhor ${BUCKET_NOUN[periodKey]}: ${label} (${formatCents(valor)})."` ex. `"Melhor dia: Sáb (80,00 €)."`
- [ ] **3.3.3** Criar `tests/helpers/sales.ts`:
  ```ts
  import type { Sale, ServiceType } from '../../src/domain/types';
  let nextId = 1;
  export function sale(service: ServiceType, euros: number, at: Date): Sale {
    return { id: nextId++, service, amountCents: Math.round(euros * 100), createdAt: at.getTime() };
  }
  ```
- [ ] **3.3.4** Criar `tests/unit/stats.test.ts`: lista vazia → `{0,0,0}`; 3 vendas (10, 12, 15 €) → total 3700, count 3, média 1233; `filterByService` por cada tipo; `totalsByService` com chaves a 0; `totalsByBucket` respeita limite half-open (venda exatamente em `end` vai para o bucket seguinte).
- [ ] **3.3.5** Criar `tests/unit/insights.test.ts` (usar `buildBuckets('week', now, null)` com `now` = 28/11/2026). Casos com o texto EXATO:
  - vazio → `["Ainda sem registos neste período."]`
  - hair 30 € (seg) + beard 20 € (sáb), previous = [hair 40 €], filter all → `["Cabelo representa 60% da faturação.", "+25% face à semana passada (40,00 €).", "Melhor dia: Seg (30,00 €)."]`
  - mesmo `current`, previous = [] → contém `"Sem faturação na semana passada."`
  - previous total igual → contém `"Igual à semana passada (50,00 €)."`
  - previous 100 € → contém `"-50% face à semana passada (100,00 €)."`
  - filter `'hair'` → NÃO contém frase "representa".
  - só 1 bucket com vendas → NÃO contém "Melhor".
  - periodKey `'all'`, previous null → não contém "face".
  - periodKey `'today'`, previous [hair 10 €], current [hair 10 €] → contém `"Igual a ontem (10,00 €)."`
  Verify: `npm test -- tests/unit` → tudo passa.
- [ ] **3.3.6** `npm run verify` verde → commit `feat(domain): add stats and insights`.

### [ ] 3.4 – Esquema SQLite, migração e repositório (sql.js); commit
- [ ] **3.4.1** Criar `src/db/sqlDb.ts` com `SqlParam` e `SqlDb` de `01-technical.md`.
- [ ] **3.4.2** Criar `src/db/migrate.ts`:
  ```ts
  import type { SqlDb } from './sqlDb';
  export const SCHEMA_VERSION = 1;
  const V1 = `
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      service TEXT NOT NULL CHECK (service IN ('hair','beard','hair_beard')),
      amount_cents INTEGER NOT NULL CHECK (amount_cents > 0 AND amount_cents <= 100000),
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at);
    PRAGMA user_version = 1;`;

  export async function getVersion(db: SqlDb): Promise<number> {
    const rows = await db.getAllAsync<{ user_version: number }>('PRAGMA user_version', []);
    return rows[0]?.user_version ?? 0;
  }

  export async function migrate(db: SqlDb): Promise<void> {
    const v = await getVersion(db);
    if (v > SCHEMA_VERSION) throw new Error(`Unsupported database version ${v}`);
    if (v === 0) await db.execAsync(`BEGIN; ${V1} COMMIT;`);
  }
  ```
  Nunca acrescentar `DROP` nem apagar a BD em caso de erro.
- [ ] **3.4.3** Criar `src/db/salesRepository.ts`:
  ```ts
  import type { NewSale, Sale, ServiceType } from '../domain/types';
  import type { SqlDb } from './sqlDb';

  export interface SalesRepository { /* exatamente como em 01-technical.md */ }

  interface Row { id: number; service: ServiceType; amount_cents: number; created_at: number }
  const COLS = 'id, service, amount_cents, created_at';
  const toSale = (r: Row): Sale => ({ id: Number(r.id), service: r.service, amountCents: Number(r.amount_cents), createdAt: Number(r.created_at) });

  export function createSalesRepository(db: SqlDb): SalesRepository {
    return {
      async addSale(s) {
        const r = await db.runAsync('INSERT INTO sales (service, amount_cents, created_at) VALUES (?, ?, ?)', [s.service, s.amountCents, s.createdAt]);
        return { id: r.lastInsertRowId, ...s };
      },
      async listSalesBetween(start, end) {
        const rows = await db.getAllAsync<Row>(`SELECT ${COLS} FROM sales WHERE created_at >= ? AND created_at < ? ORDER BY created_at ASC, id ASC`, [start, end]);
        return rows.map(toSale);
      },
      async listRecent(limit) {
        const rows = await db.getAllAsync<Row>(`SELECT ${COLS} FROM sales ORDER BY created_at DESC, id DESC LIMIT ?`, [limit]);
        return rows.map(toSale);
      },
      async deleteSale(id) { await db.runAsync('DELETE FROM sales WHERE id = ?', [id]); },
      async getFirstSaleAt() {
        const rows = await db.getAllAsync<{ first: number | null }>('SELECT MIN(created_at) AS first FROM sales', []);
        return rows[0]?.first == null ? null : Number(rows[0].first);
      },
    };
  }
  ```
  O repositório NÃO valida valores (a UI valida com `parseAmount`; os `CHECK` do SQL são a última barreira).
- [ ] **3.4.4** Criar `src/db/openDatabase.ts` (só usado em produção; não testado em Jest):
  ```ts
  import * as SQLite from 'expo-sqlite';
  import { migrate } from './migrate';
  import { createSalesRepository, type SalesRepository } from './salesRepository';

  export async function openSalesRepository(): Promise<SalesRepository> {
    const db = await SQLite.openDatabaseAsync('barber.db');
    await db.execAsync('PRAGMA journal_mode = WAL;');
    await migrate(db);
    return createSalesRepository(db);
  }
  ```
  Verify: `npm run typecheck` → sem erros (confirma que `SQLiteDatabase` é compatível com `SqlDb`). Se o tipo não for compatível (ex. assinatura de `runAsync`), criar um adaptador pequeno dentro de `openDatabase.ts` que implementa `SqlDb` chamando os métodos do expo-sqlite; NÃO mudar a interface `SqlDb`.
- [ ] **3.4.5** Criar `tests/helpers/sqljsDb.ts`:
  ```ts
  import initSqlJs, { type Database } from 'sql.js';
  import type { SqlDb, SqlParam } from '../../src/db/sqlDb';

  export async function createTestDb(): Promise<SqlDb & { raw: Database }> {
    const SQL = await initSqlJs();
    const raw = new SQL.Database();
    return {
      raw,
      async execAsync(sql) { raw.exec(sql); },
      async runAsync(sql, params: SqlParam[]) {
        raw.run(sql, params);
        const changes = raw.getRowsModified();
        const id = raw.exec('SELECT last_insert_rowid()')[0].values[0][0];
        return { lastInsertRowId: Number(id), changes };
      },
      async getAllAsync<T>(sql: string, params: SqlParam[]) {
        const stmt = raw.prepare(sql);
        stmt.bind(params);
        const rows: T[] = [];
        while (stmt.step()) rows.push(stmt.getAsObject() as T);
        stmt.free();
        return rows;
      },
    };
  }
  ```
- [ ] **3.4.6** Criar `tests/db/salesRepository.test.ts` com docblock na 1.ª linha:
  ```ts
  /** @jest-environment node */
  ```
  Casos (cada teste cria uma BD nova com `createTestDb()` + `migrate`):
  - `migrate` numa BD nova → `getVersion` = 1; tabela `sales` existe.
  - `migrate` duas vezes → não falha, dados mantidos (inserir 1 venda entre as duas chamadas).
  - BD com `PRAGMA user_version = 2` → `migrate` rejeita com `/Unsupported database version 2/`.
  - `addSale` devolve `id` 1, 2, … e os mesmos campos.
  - `listSalesBetween(start, end)`: venda em `start` incluída, venda em `end` excluída; ordem ASC.
  - `listRecent(2)` com 3 vendas → as 2 mais recentes, DESC.
  - `deleteSale` remove só a venda indicada.
  - `getFirstSaleAt` → `null` em BD vazia; o menor `createdAt` caso contrário.
  - INSERT direto com `amount_cents = 0` ou `service = 'x'` via `db.runAsync` → rejeita (CHECK).
  Verify: `npm test -- tests/db` → todos passam.
  Se `initSqlJs` falhar a encontrar o `.wasm`: passar `initSqlJs({ locateFile: f => require.resolve('sql.js/dist/' + f) })`. Se continuar a falhar, parar e reportar.
- [ ] **3.4.7** `npm run verify` verde → commit `feat(db): add SQLite schema and sales repository`.

Fase 3 concluída quando: `npm test -- tests/unit tests/db` verde; 4 commits feitos.
