# Architecture · Barber ledger

Planning baseline, 20 November 2026. One barber, one Android phone, EUR only. The ledger records completed services. It is a personal revenue tracker. The developer can fetch tools during setup. Every production workflow, including recovery from a local file, must work in airplane mode.

## Platform and dependency contract

| Decision | Selection and reason |
|---|---|
| Runtime | Expo stable SDK 58, React Native 0.88, React 19.3.0, strict TypeScript and Hermes. Use the template's matching patches. Expo lists minimum Node 22.13.x, Android 7+, compile API 37 and target 36. Use a supported Node 22 LTS patch ≥22.13. |
| Navigation | Expo Router from the default SDK 58 template. One Stack with a home dashboard, push routes for entry, history, editing and backups. Standard Android Back returns to the previous screen. No tab or gesture library added for this design. |
| Storage | expo-sqlite async APIs. One private database, one persistent table. No ORM. |
| Chart | Horizontal bars made from RN View and Text. Even twelve rows fit in a vertically scrolling dashboard. Each bar has an exact labelled amount. No drawing or animation dependency. |
| Native controls | SDK-compatible @react-native-community/datetimepicker for local date and time, expo-file-system for working files, expo-document-picker for input, expo-sharing for Android Sharesheet. |
| Testing | jest-expo 58, Jest 30, matching Jest types, RNTL 14 compatible stable release. Actual Android integration suite uses the production Expo SQLite API on separate disposable databases. |
| State | Form state belongs to the screen. One small context exposes the initialized database, mutation revision and a maintenance lock. No global entity cache. |
| Distribution | Local Gradle, signed universal APK, no EAS project, account, OTA updates, telemetry SDK, paid API or server. Disable Android app backup (android.allowBackup=false), disable Expo updates, omit optional remote observability. |

Resolve SDK modules with expo install, commit package-lock.json and record resolved direct versions in README at M1 and when adding modules. No previews, force-installed peers or independent upgrades of RN/React. Default template extras can be removed once their imports/config references are removed and the build is verified.

References: [SDK release](https://expo.dev/changelog/sdk-58), [compatibility matrix](https://docs.expo.dev/versions/latest/), [Expo Router](https://docs.expo.dev/router/introduction/), [testing](https://docs.expo.dev/develop/unit-testing/), [SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/), [picker](https://docs.expo.dev/versions/latest/sdk/date-time-picker/), [files](https://docs.expo.dev/versions/latest/sdk/filesystem/), [documents](https://docs.expo.dev/versions/latest/sdk/document-picker/), [sharing](https://docs.expo.dev/versions/latest/sdk/sharing/).

### SDK 58 package snapshot

| Direct package | SDK documentation recommendation on 20 Nov 2026 |
|---|---|
| expo-router | ~58.0.32 |
| expo-dev-client | ~58.0.21 |
| expo-sqlite | ~58.0.18 |
| @react-native-community/datetimepicker | 9.2.1 |
| expo-file-system | ~58.0.14 |
| expo-document-picker | ~58.0.5 |
| expo-sharing | ~58.0.23 |

Use this snapshot as a cross-check against the installed SDK’s compatibility map. The lockfile records the actual resolved patches. [Router package](https://docs.expo.dev/versions/latest/sdk/router/), [development client](https://docs.expo.dev/versions/latest/sdk/dev-client/).

## Source layout and responsibilities

| Location | Ownership |
|---|---|
| src/app/{_layout,index,register,history,backup}.tsx and src/app/sale/[id].tsx | Router boundaries and thin route parameter guards. |
| src/screens/ | DashboardScreen, RegisterScreen, HistoryScreen, EditSaleScreen, BackupScreen. |
| src/components/ | SaleForm, PeriodSelector, RevenueChart and ScreenFrame. Shared form accepts initial values, mode and async submit. |
| src/domain/ | sale.ts exports domain types, validation and service labels. money.ts holds parsing, formatting and rounded averages. periods.ts owns local calendar arithmetic and labels. |
| src/db/ | migrate.ts initializes schema, sales.ts owns CRUD and history, reports.ts owns bucket queries, LedgerProvider.tsx owns connection lifetime and invalidation. |
| src/backup/ | format.ts encodes/validates records and streams, transfer.ts orchestrates Android files, snapshot and transactional replacement. |
| tests/{unit,ui,native}/ | Pure Jest, component Jest and Android-only database contracts. Native runner outside router and gated out of release. |
| android/ | Generated in local builds. Identity and version come from app.json. Release signing via Android Studio wizard with external keystore. |

## Storage and money contracts

Public model Sale = {id, serviceType, priceCents, tipCents, occurredAtMs, isR: boolean}. SaleInput omits id. All numeric fields are safe integers. ServiceType is 'hair' or 'hair_beard', rendered “Cabelo” or “Cabelo e Barba”. SQL columns map explicitly to camelCase fields. One generated integer key per sale, preserved by import. Price and tip individually cap at 99,999,999 cents (€999,999.99) as a documented input and numeric safety assumption. 50,000 rows at both maxima fit precisely in JS. Reject unsafe aggregates explicitly if the ledger ever exceeds JS safe totals. Supported service instants are 1900-01-01 UTC inclusive to 2100-01-01 UTC exclusive. Epoch milliseconds preserve ordering through repeated local clock hours. All local displays and reports are interpreted in the **current device timezone**, including historical sales after travel. Store no formatted date.

SQL below is the implementation specification. On open use fixed PRAGMA journal_mode=WAL, busy_timeout=5000 and synchronous=FULL on the main connection. On each transaction connection keep durability at FULL (verify on Android). Read PRAGMA user_version. Version 0 with no application tables gets v1 in one exclusive transaction including the version bump. For 0 with unexpected user tables or a newer version, stop before schema changes. v1 opens without recreating anything. Future migrations advance by exactly one version per transaction. Rethrow failures; show retry with original file retained. Never recover by wiping or recreating a populated file.

```sql
CREATE TABLE sales (
  id INTEGER PRIMARY KEY CHECK(id BETWEEN 1 AND 9007199254740991),
  service_type TEXT NOT NULL CHECK(service_type IN ('hair','hair_beard')),
  price_cents INTEGER NOT NULL CHECK(typeof(price_cents)='integer' AND price_cents BETWEEN 1 AND 99999999),
  tip_cents INTEGER NOT NULL DEFAULT 0 CHECK(typeof(tip_cents)='integer' AND tip_cents BETWEEN 0 AND 99999999),
  is_r INTEGER NOT NULL DEFAULT 0 CHECK(typeof(is_r)='integer' AND is_r IN (0,1)),
  occurred_at_ms INTEGER NOT NULL CHECK(typeof(occurred_at_ms)='integer'
    AND occurred_at_ms >= -2208988800000 AND occurred_at_ms < 4102444800000)
);
CREATE INDEX sales_time_id ON sales(occurred_at_ms DESC,id DESC);
PRAGMA user_version=1;
```

Perform insert/update/delete via runAsync with bound values. Return lastInsertRowId only after success. Update/delete must change one row or signal missing. Read an edit by id with getFirstAsync. A primary key may be reused after deletion. Discard history cursors and close stale editors after a restore. Cursor = {occurredAtMs,id} of the last displayed item, page size 40. Fetch 41 rows, show 40, use the extra row only to determine hasMore.

```sql
INSERT INTO sales(service_type,price_cents,tip_cents,occurred_at_ms,is_r) VALUES(?,?,?,?,?);
UPDATE sales SET service_type=?,price_cents=?,tip_cents=?,occurred_at_ms=?,is_r=? WHERE id=?;
DELETE FROM sales WHERE id=?;
SELECT id,service_type,price_cents,tip_cents,occurred_at_ms,is_r FROM sales WHERE id=?;
-- Page one
SELECT id,service_type,price_cents,tip_cents,occurred_at_ms,is_r FROM sales
ORDER BY occurred_at_ms DESC,id DESC LIMIT ?;
-- Subsequent pages
SELECT id,service_type,price_cents,tip_cents,occurred_at_ms,is_r FROM sales
WHERE (occurred_at_ms,id) < (?,?)
ORDER BY occurred_at_ms DESC,id DESC LIMIT ?;
```

## Reporting contract

PeriodKind = week | month | year. Store a local calendar anchor and kind. Start of week = local midnight minus (weekday+6)%7 calendar days. Month/year begin on day 1/January 1. End is next local Monday/month/year start, exclusive. Construct midnight using year/month/day components, including overflow for calendar increments. Never add 24 hours to advance a day. Previous/next moves from the normalized start, avoiding January 31 rollover. Switching kind opens the period containing the selected anchor. On startup choose today/current month. When returning to foreground recompute in the current zone; if previously following the current period, advance it, otherwise preserve the selected civil anchor.

| View | Nonoverlapping bucket intervals [start,end) | Visible label example |
|---|---|---|
| Week | Seven local days, Monday first | Seg., 16/11 |
| Month | Day 1–7, 8–14, 15–21, 22–28, 29–last when present. Describe as day ranges, never calendar weeks. | 22–28 nov. |
| Year | Twelve local calendar months | jan., fev. … dez. |

General-purpose summary query, also the independent test oracle for the production report. Average excludes tips and is rounded half up to the nearest cent, zero for an empty period.

```sql
SELECT COALESCE(SUM(price_cents),0) AS serviceCents,
       COALESCE(SUM(tip_cents),0) AS tipCents,
       COALESCE(SUM(price_cents+tip_cents),0) AS totalCents,
       COUNT(*) AS serviceCount,
       CASE WHEN COUNT(*)=0 THEN 0
            ELSE (SUM(price_cents)+COUNT(*)/2)/COUNT(*) END AS averageCents
FROM sales WHERE occurred_at_ms >= ? AND occurred_at_ms < ?;
```

Production dashboard uses a single statement for all cards and bars. Build exactly one fixed "(?,?,?)" placeholder group per bucket and bind ordinal/startMs/endMs triples. Below is the complete one-bucket form. Generate 7, 4–5 or 12 groups for the selected period. All bounds originate in periods.ts. Never supply localtime conversions or date strings in SQL.

```sql
WITH buckets(ord,lo,hi) AS (VALUES (?,?,?))
SELECT b.ord, COUNT(s.id) AS serviceCount,
       COALESCE(SUM(s.price_cents),0) AS serviceCents,
       COALESCE(SUM(s.tip_cents),0) AS tipCents
FROM buckets b LEFT JOIN sales s
  ON s.occurred_at_ms >= b.lo AND s.occurred_at_ms < b.hi
GROUP BY b.ord ORDER BY b.ord;
```

Map each result to totalCents=serviceCents+tipCents. Fold at most 12 bucket rows to produce card totals and count. Round the overall service sum divided by overall count once (integer quotient plus one if remainder ≥ ceil(count/2)). The bars and cards therefore share a database snapshot. EXPLAIN QUERY PLAN should show an indexed range search on sales. A temporary grouping tree for the small bucket set is acceptable if the performance gate passes.

## Entry and screen behavior

Dashboard opens with “Registar serviço” as primary action above five metrics. Secondary actions “Histórico” and “Cópias de segurança”. Layout scrolls, uses safe areas, ≥48 dp targets, system font scaling, high contrast and text alongside status colours. Pair “Anterior”/“Seguinte” with visible period dates and “Semana”, “Mês”, “Ano”. Show service income as “Receita de serviços”, “Gorjetas”, “Total recebido”, “Serviços” and “Preço médio do serviço”. Empty/future periods retain controls, zeros and “Sem serviços neste período.” Errors offer “Tentar novamente”. Distinguish stale data/loading from empty results.

Each sale has one independent R/NR checkbox. Show “NR” when unchecked (new-entry default), “R” when checked, and expose checkbox role and checked state to TalkBack. Use the same control in edit mode, initialized from the saved value. History displays the literal R or NR. Treat these as opaque labels with no effect on validation of other fields, amounts, counts, averages or charts. Persist true as integer 1 and false as 0, converting explicitly on reads and writes. Include the field in the initial schema and backup v1 because this is a pre-implementation change.

Entry defaults visibly to Cabelo and an empty price. Blank tip means zero. Trim outer whitespace and accept only ASCII digits with an optional single comma or dot and one or two fractional digits. Split and right-pad fraction, check limits before numeric conversion, combine as integers. Reject grouping, internal whitespace, signs, exponent, dangling separators and currency symbols. Preserve raw text during typing. Format read-only amounts with Intl.NumberFormat('pt-PT',{style:'currency',currency:'EUR'}). Edit fields use ungrouped decimal commas. For quick registration show “Agora”; resolve Date.now() on submit unless the user chose “Alterar data e hora”. Native controls use the Android system language; set the barber's app/device language to pt-PT for system dialogs. Use 24-hour time and explicit pt-PT dates in app-owned UI. Keep original timestamp on price-only edits. Dismissing a picker preserves its prior value. For a manually changed wall time require the constructed components to round-trip (reject spring gaps); in autumn use the earlier occurrence for ambiguous manual input and preserve an untouched original instant. Reject a future instant on new/edited date entry for completed services; unchanged edits and backups preserve valid stored instants despite device clock changes.

Claim a synchronous in-flight ref before awaiting any save, disable the action, re-enable on error, keep entered fields, announce feedback. On success increment revision once and return to dashboard with “Serviço registado.” On update/delete return to refreshed history. Screens reload on focus and revision and ignore stale async completions by request generation/cleanup. Do not retry an uncertain write automatically; offer checking Histórico first. FlatList loads pages on demand, prevents concurrent loads, discards pending pages on invalidation. No automatic demo data.

## Portable backup v1

UTF-8 newline-delimited JSON, extension .jsonl, MIME application/octet-stream (picker accepts any file, content determines validity). One header, zero or more sales in ascending id order, one trailer, final LF. Accept CRLF. Each line is a separate object. Example, including a valid single sale:

```jsonl
{"format":"pt.barber.ledger","version":1,"currency":"EUR"}
{"id":7,"serviceType":"hair","priceCents":1500,"tipCents":50,"occurredAtMs":1704067200000,"isR":true}
{"count":1}
```

Require isR to be a JSON boolean on every sale line (reject missing, null, numeric and string values). Require exact field sets, correct JSON types, bounds shared with storage, strictly increasing IDs and exact nonnegative safe count at EOF. Reject invalid UTF-8, BOM, missing trailer, extra/blank lines (allow one terminal LF), duplicate ids, unknown versions and truncation. No current-clock check on import. File is unencrypted personal financial data. The count detects incomplete exports, not deliberate changes to valid figures.

1. Acquire exclusive app maintenance flag synchronously, including navigation/Back guard; wait for any active mutation before starting or refuse until idle. One operation at a time. Export a consistent ordered snapshot from a single SELECT, iterate in bounded pages/chunks using a prepared cursor, finalize in finally. Write header, records and trailer to a unique private cache file. Only share a closed complete file. Use buffered writes (~64 KiB), yield between chunks. Offer both “Partilhar cópia” via shareAsync and “Guardar numa pasta” using Android's directory picker and provider-backed file copy, since Sharesheet destinations vary. Report share sheet opened; only claim saved after the explicit copy succeeds. Avoid overwriting existing exports. Retain the shared private file until next cold start so recipients can finish reading; clean only app-owned stale backup work files.
2. On import copy the selected file once to private cache (document picker copyToCacheDirectory=true). Stream lines with a 1 KiB line limit and ~64 KiB chunks. V1 contains ASCII-only values/keys; export ASCII JSON and reject non-ASCII bytes to guarantee strict decoding without platform-specific UTF-8 decoder options. First pass validates all rows, order and footer, retaining only count/previous id. Use the same immutable private copy in both passes. Confirm “Substituir os X serviços atuais pelos Y da cópia?” with “Cancelar” default and “Substituir”. Explicitly flag an empty valid backup. Cancellation leaves all rows untouched.
3. After confirmation use withExclusiveTransactionAsync(async tx => …) on live DB. DELETE FROM sales, then stream and validate again, insert explicit id and five values via one prepared statement on tx, check footer and inserted count. Always finalize; throw on any read/constraint/count/storage error so rollback restores old rows. All import SQL uses tx. Signal success/revision only after commit. App process death relies on SQLite atomic recovery. Unlock and remove private import work file on exit. Never delete the source selected by the user. If system space runs out, keep live data and explain how to retry. Keep normal CRUD disabled from preview through completion. Await all file/native operations and show progress every few hundred rows. No artificial record cap or whole-file JSON.parse.
4. Message in Backup screen: “Guarde uma cópia fora da aplicação e do telemóvel, por exemplo num computador ou numa pen USB. Se perder o telemóvel, precisará dessa cópia para recuperar os registos.” No automatic cloud sync. Export and test restoration before the first live sale.

## Tradeoffs and operational risks

A single-device design makes local transactions sufficient. Concurrent read results can arrive out of order; revision and request-generation checks handle navigation races. DST and timezone changes affect dashboard grouping by design. External backup plus safe upgrades are the recovery path for uninstall/device loss. Missing signing key prevents a normal in-place update. Manual backups require the barber to keep current copies. Measure report time, backup time, scrolling and memory at 50,000 rows before deployment; exercise the release build on the intended hardware.
