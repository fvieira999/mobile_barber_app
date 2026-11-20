# Verification contract

Status at handoff: specification only. No application, executable tests, device measurements or APK exist yet. Keep observed results, environment, commands and failures separate from these expected outcomes.

The SQL examples in ARCHITECTURE.md were smoke-checked on host SQLite 3.53.1 while preparing the plan: schema creation, insert/read/update/delete, both page queries, empty chart bucket and aggregate fixture D5. Android driver behavior, migration fault recovery and performance still require the implementation suites below.

## Execution layers

| Suite | Runner | What it proves |
|---|---|---|
| Pure logic | Jest 30 with jest-expo, fixed clock; date suite under Europe/Lisbon and UTC | Parse/format, range generation, bucket definitions, backup encoding and validation. |
| UI and navigation behavior | Jest + jest-expo + RNTL 14; asynchronous render/events, accessible queries, controlled repository promises | Visible values, validation, guards, state transitions and refresh triggers. Mock picker/share/DB boundary here. |
| Native integration | Automated assertions executed **inside Android**, Hermes + expo-sqlite + real files, against disposable database names | Shipped SQL syntax, storage types, real transactions, reopen persistence, query plans, streaming and file handling. Jest’s native module mocks cannot establish these. |
| Device acceptance | Emulator and intended physical phone; signed release, offline | Real keyboard/pickers, Android permissions/sharing, process death, timezones, TalkBack, signing and upgrade. External provider choices require human interaction. |

## Commands

From the repository root in Windows PowerShell, after M1: npm ci, npm run typecheck, npm run lint, npm test -- --runInBand. Target a file with npm test -- --runInBand tests/unit/money.test.ts. Set $env:TZ='Europe/Lisbon' **before launching Jest**; repeat with $env:TZ='UTC' and remove Env:TZ afterwards. Branch DST-specific numeric expectations by explicitly tested zone; fail setup if Intl reports an unexpected zone. Keep system clock independent of fixtures. npm run test:native (M2 onward) needs one booted emulator, installed matching debug build and adb on PATH. Rebuild with npx expo run:android after native dependency changes. Run npx expo install --check and npx expo-doctor after each dependency change.

Native execution design: scripts/native-tests.mjs starts its own Expo Metro on a free designated port (8082), with EXPO_PUBLIC_NATIVE_TESTS=1 and EXPO_NO_TELEMETRY=1 set only in the child process. Use SDK-compatible expo-dev-client and its development-client URL with the configured scheme barberledger, adb reverse tcp:8082 tcp:8082, launch via adb shell am start -a android.intent.action.VIEW -d with the encoded local Metro URL. Stop a stale running debug activity first. Restrict to a disposable emulator (adb -e), check package and development build before launch. The root layout conditionally mounts a test-only component before mounting LedgerProvider when __DEV__ and the exact flag match. Test files live outside src/app. Never mount or open barber.db in test mode. Use unique ledger-test-*.db paths, fail closed on any other name before cleanup. Harness runs sequential suites with plain throwing assertions, cleanup/finalize in finally, and prints one machine-readable terminal marker with unique run id, totals and failures via ReactNativeJS logcat. Pass run id in Metro child environment, ignore other ids, timeout after 10 minutes, return nonzero for startup error, zero tests, missing marker, timeout or failing assertion. Release emitted JS must exclude native test fixtures and runner. Capture stderr/output; stop spawned Metro and remove reverse mapping in finally. Manual fallback for diagnosis: start flagged Metro on the same port, open its dev-client URL and read the runner's on-screen case results. Record a blocked runner as blocked.

## Cases to implement

| ID / milestone | Fixture or interaction | Expected assertion |
|---|---|---|
| U1 / M3 | Prices “15”, “ 15,5 ”, “15.50”, “0,01”, “0001,09”, “999999,99” | 1500, 1550, 1550, 1, 109, 99999999 cents. |
| U2 / M3 | Blank/whitespace, “0”, “0,00”, “-1”, “+1”, “1e2”, “12,”, “.50”, “1 000,00”, “1,000.00”, “1,234”, “€1”, huge digit strings | Clear validation failure for price. Tips allow blank, 0, “0,00”, “2.75”; reject negative, over-cap and mixed formats. Test round trip, comma output, EUR and spacing tolerant of ICU nonbreaking spaces. |
| D1 / M2 | Initialize a fresh file twice; inspect user_version, sqlite_master, index; insert, read, close all handles and reopen | v1, one row with same id/types/instant, empty file initially. |
| D2 / M2 | Insert at boundaries, update all fields then delete; update/delete missing id; inject fractional cents, bad type, null, out-of-range values via SQL | Valid changes persist; CHECK/NOT NULL rejects invalid storage; missing row surfaced; no implicit insert. |
| D3 / M2 | Corrupt/unsupported version and v0 with unexpected table; injected exception after DDL before bump in migration transaction | Error/retry UI, data preserved, version unchanged, no partially created schema. Never run on production DB. |
| D4 / M2, M6 | 83 sales with same millisecond, page size 40; edit/delete/change filters mid-read | Pages of 40/40/3 distinct ids descending, final hasMore false. Stale pages ignored after change. |
| U3 / M4 | Sunday 3 Jan 2027, Monday 4 Jan, Jan 31, Feb 2024/2025, Dec→Jan, backward/forward yearly and future navigation | Weeks begin 28 Dec/4 Jan. Month transitions never skip February. Feb ends on 29/28. Correct year switch and interval continuity. |
| U4 / M4 | Lisbon spring Sunday 29 Mar and autumn Sunday 25 Oct 2026; also UTC | Daily durations 23/25 h in Lisbon and 24/24 h UTC. Include both autumn 01:30 instants with different offsets once each. Test instant before/start/end−1/end; boundary belongs to exactly one bucket. |
| D5 / M4 | In range prices/tips in cents (1000,0), (1501,99), (500,1); records outside both ends | 3001 service, 100 tips, 3101 total, count 3, average 1000. Separate tie (1000,1001) gives 1001. Single sale and zero rows. |
| D6 / M4–5 | Put amounts on each bucket start and near final exclusive end for all kinds, include empty middle buckets, Feb with/without 29th | SQL summary matches folded report in every field; sum of chart values equals total. Ordered complete 7, 4/5 or 12 bars; no tip double count. |
| C1 / M1–3 | Home smoke; delayed init, rejected init/retry; blank submit then valid; rapid same-tick double press; slow success/failure | Portuguese text, busy state, one insert while pending, fields retained on failure, revision only on commit, dashboard success message. Fixed clock verifies delayed “Agora” and original timestamp on unedited fields. |
| C2 / M4–5 | Month default, switch periods, next/previous, overlapping async queries, empty/future, retry, foreground clock rollover | Correct title, values, EUR bar labels, zeros, no stale period result. All-zero chart retains labels, no division by zero. |
| C3 / M6 | Edit then return, open/delete/cancel then confirm; duplicate endReached; empty history, invalid route id, missing sale | Dashboard reload on insert/update/delete; moving sale across period removes old contribution. One page request, cancel leaves data, failed delete keeps row. |
| C4 / M7 | Export/share cancellation, missing share handler, picker cancellation, broken file, preview valid empty file, cancel/confirm restore, native I/O error | No false save claims; explicit counts and replace button; no changes without confirmation; retry possible; history and dashboard invalidate once after commit. |
| B1 / M7 | Golden ARCHITECTURE example; empty, both types, max money, pre-epoch, fixed ids; round-trip byte stream split at every boundary | Exact header/trailer, values and order; LF and CRLF accepted; exact export/import equivalence. |
| B2 / M7 | Invalid JSON, unsupported version, wrong currency/fields, string/float amount, unsafe id, unordered/duplicate id, invalid service/timestamp, overlong line, non-ASCII, truncated or extra data, incorrect count | Validation rejects at specific line before live deletion; malformed replacement after first-pass validation also aborts. |
| B3 / M7 | Start with A. Restore B and compare all rows/ids after reopen. Inject read/constraint/disk error after deleting A and inserting some rows; cancel valid empty import | Compare original A row-for-row after reopen on failure/cancel. Valid empty replaces only on confirmation. Successful import can be followed by a fresh insert with a distinct id. |
| B4 / M7 | Export while a mutation is pending; import while a read is outstanding; cache cleanup, unavailable destination | No interleaving writes or mixed snapshot, stale read ignored, original external file untouched; busy state released on all exit paths. |

### R/NR acceptance cases

| Milestone / suite | Action | Expected result |
|---|---|---|
| M2 native storage | Insert and reopen both states. Try SQL NULL, 2 and a nonnumeric string. | Read false/true from stored 0/1; invalid writes fail. |
| M3 component | Open registration, submit unchecked; open again, toggle to R, fail validation, correct price and submit. | NR default, one accessible checkbox, checked state survives validation, second insert receives true; next entry starts at NR. |
| M4–M6 native + component | Compare report before/after a flag-only edit. Open history, edit R→NR then NR→R; save an unrelated price change. | History and edit show the stored flag; flag-only edits leave every card and bar identical. Price change preserves the flag. |
| M7 unit + native | Export and restore a mixed ledger. Replace a flag with null, 0, 1, "false" or omit it. | Valid flags round-trip exactly; invalid input is rejected with all original rows intact. |

## Release gates

1. Seed **only a disposable emulator test DB** with deterministic 50,000 rows over multiple years, ties and a heavy month. Use prepared inserts in batches. Measure 20 warm reports per kind and 20 first/next history pages; record p50/p95, device model, Android version and build mode. Use EXPLAIN QUERY PLAN for report and keyset page. Target warm report ≤500 ms p95 and page ≤250 ms p95 on the reference phone or a comparable AVD. If missed, profile and record remediation before signoff. Compare results with independent fixture totals.
2. On the 50k fixture export/restore exact values, count, ids and sums. Stream without growing a JS array per row; observe memory in Android Studio, progress and responsiveness. Test insufficient space or injected file failure and force-stop during restore on the disposable device. On restart only the complete old or new snapshot may exist. Never seed the barber's phone.
3. On 360 dp width and enlarged Android fonts (including 200%), inspect every screen with keyboard visible. TalkBack can reach buttons, prices, period dates, all bars and feedback. Labels wrap, amounts remain readable, delete requires confirmation. Measure attempted double-tap. Check actual native pickers in Portuguese.
4. Sign builds A and B with the same key and increasing versionCode. Create known records on A, export externally, upgrade in place to B, reopen without Metro/in airplane mode and verify values, ids, history, dashboard. Restore backup onto a clean test installation. Check external file on a second device/computer. Verify release bundle excludes test entry and production starts empty. Use TEST_PLAN as the signoff record, keeping date/device/results and outstanding failures. No live use until M7 and M8 gates actually pass.
