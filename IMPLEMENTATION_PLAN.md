# Implementation handoff · Registo da Barbearia

**Deliverable today:** a plan. **First implementation target:** a locally runnable Android shell. **Production gate:** a signed offline APK that has preserved real SQLite data in a staged upgrade and restored an external backup on a second installation.

Read ARCHITECTURE.md for canonical SQL, numeric limits, date and file contracts. TEST_PLAN.md contains fixture values and expected results referenced below. README.md contains complete Windows commands. Use PowerShell from the repository root except where README explicitly says to use its parent. Each milestone depends on the preceding verified baseline. Leave native manual checks pending when the required hardware is unavailable; the milestone stays open. Do not silently substitute Jest mocks.

## Common execution and definition of done

For each milestone, inspect the working tree, implement the named files, run the named tests, run the common commands below, exercise the normal route, inspect the diff and report observed results plus outstanding verification. Existing files are modified in place; names in braces expand to separate paths. Generated package locks and referenced local template assets belong with their owning milestone. Do not implement later screens early. Where a destination is not ready, omit its action until its milestone. Record any small deviations in the milestone report.

**Gate A, every milestone** (each command from project root):

```powershell
npm run typecheck
npm run lint
npm test -- --runInBand
```

**Gate B, M2 onward:** npm run test\:native with one booted emulator and current local debug client. **Gate C, dependency changes:** npx expo install --check, npx expo-doctor, npm ls --depth=0 and npx expo run\:android. Each DoD below also includes all applicable gates, reviewing failed output and committing the lockfile when it changes. No green status without observed results.

## M1 · Scaffold and verify the Android shell

**Depends on:** five planning files in a clean repo; Windows/Android prerequisites in README. **Objective:** verify the real toolchain before accepting feature work.

**Create/modify:** package.json, package-lock.json, app.json, tsconfig.json, eslint.config.js, .gitignore, src/app/{\_layout,index}.tsx, src/components/ScreenFrame.tsx, tests/ui/home.test.tsx, README.md. Retain required generated Expo config/types and local icons. Remove generated demo-only routes/config; keep native build directories generated/untracked.

1. Follow README's sibling-scaffold procedure using SDK 58. Install expo-dev-client and compatible dev test/lint dependencies. Use Expo Router Stack from template, a single home route and strict extends expo/tsconfig.base. Set name “Registo da Barbearia”, slug barber-ledger, scheme barberledger, orientation default, package pt.fvieira.barberledger, versionCode 1 and data/updates settings from architecture. Do not lock font scale.
2. ScreenFrame({children}) provides scroll-safe padding, safe-area handling without double header inset and neutral background. Home shows “Resumo” and “Registo da Barbearia”; remove sample tabs and visible English labels. No DB placeholders pretending to show live data.
3. Set scripts: typecheck → tsc --noEmit, lint → expo lint, test → jest, android → expo run\:android. Configure package.json Jest preset jest-expo and restrict testMatch to tests/unit and tests/ui (\*.test.ts/tsx); keep native suite out. Keep SDK's flat ESLint config. Use async RNTL render and accessible text assertions in home.test.tsx.
4. Record resolved package versions, Node/JDK/Android SDK and local build command in README. Verify no remote assets/services. Do not add business logic, native signing secrets or a release APK.

**Commands and tests:** README one-time setup, Gate A and C; run npm ci then repeat Gate A to verify lockfile reproduction. Boot emulator and open shell by its normal icon with dev server running.\
**Acceptance:** one Android screen in Portuguese; type checking, lint and one genuine rendered component test run; matching SDK/dependency checks; no duplicate project directory.\
**Done when:** another checkout can follow README to launch the same shell and the report gives observed command and emulator results.

## M2 · SQLite, migrations and device test harness

**Depends on:** M1. **Objective:** constrain and exercise storage before wiring entry screens.\
**Create/modify:** src/domain/sale.ts, src/db/{migrate,sales}.ts, src/db/LedgerProvider.tsx, src/app/\_layout.tsx, scripts/native-tests.mjs, tests/native/{NativeRunner.tsx,storage.ts}, tests/ui/provider.test.tsx, package.json, package-lock.json, README.md.

1. Install npx expo install expo-sqlite. Expose Sale, SaleInput, ServiceType, Cursor, HistoryPage and validateSaleInput (structured field errors); require isR: boolean and map it to/from SQLite is_r (1 or 0) on writes and reads. Include it in the initial v1 schema. Distinguish storage validity from entry-time future-date policy. Implement architecture SQL and field mappings once.
2. migrate(db): Promise\<void> configures/verifies pragmas and user_version before mounting any screen. Use withExclusiveTransactionAsync and execute every migration statement via its tx. Fail atomically on incompatible schema; show “Não foi possível abrir os registos.” and “Tentar novamente”. Own open/close in one provider, protect against duplicate initialization/unmount, close failed handles before retry. Provider renders loading/retry or children and exposes db, revision, markChanged and a single synchronous busy guard for mutually exclusive writes/maintenance.
3. Implement insertSale(db,input): Promise\<number>, getSale(db,id): Promise\<Sale|null>, updateSale(db,id,input): Promise\<void>, deleteSale(db,id): Promise\<void>, listSales(db,cursor|null): Promise\<HistoryPage>. Simple writes resolve after statement completion. Only trusted static DDL through execAsync. Use async bound run/get methods elsewhere.
4. Build native test command and **DEV**-only conditional runner as specified in TEST_PLAN. Include fixture-only fault injection through a transaction callback that deliberately throws inside a test; exercise the real migration executor with a test migration that fails before its version write. Never expose a reset button or open barber.db in test mode.

**Tests and commands:** D1–D4 and C1 provider cases, Gate C, A, B. Simulate init failure and retry. Read sqlite_version(), journal_mode, synchronous and user_version in test output.\
**Acceptance:** app boots into same shell on an empty real DB; device tests demonstrate rollback and reopen persistence. Unknown schema retains records.\
**Done when:** native runner fails the command for a deliberately failing temporary assertion, then returns success for the restored real suite; report actual results.

## M3 · Quick registration

**Depends on:** M2. **Objective:** save a correctly priced service in a few taps.\
**Create/modify:** src/domain/{money,sale}.ts, src/components/SaleForm.tsx, src/screens/RegisterScreen.tsx, src/app/{register,index,\_layout}.tsx, tests/unit/money.test.ts, tests/ui/register.test.tsx, package.json, package-lock.json, README.md.

1. Install npx expo install @react-native-community/datetimepicker. Implement parseMoney(text,field) as a discriminated success/error result, formatEUR(cents), formatEditAmount(cents). Follow the architecture grammar, validation caps and storage checks. Use Portuguese field errors, e.g. “Introduza um preço superior a zero.”, “Use até duas casas decimais.”
2. SaleForm({mode,initialSale?,onSubmit}) owns raw strings, selection, automatic/manual timestamp and field-level errors. One accessible checkbox with tappable label shows “NR” by default for each new entry and “R” when checked. Bind accessibilityState.checked and preserve the flag after a failed submit. Visible radio-style service choices; “Preço (€)”, “Gorjeta (€)”, decimal keyboard and accessible buttons. Date/time can be changed independently with native pickers. Resolve “Agora” at submission, combine manual date/time locally, round-trip components and reject future entry. Keep keyboard from hiding submit on small devices.
3. Dashboard shell gains working “Registar serviço”. RegisterScreen awaits one guarded insert and returns to root with a single consumable notice “Serviço registado.” (clear route notice after announcement). Keep inputs on errors, suppress repeated presses in the same event tick, never increment revision on failure. Use the same guards for future edit mode.

**Tests and commands:** U1/U2, C1 registration, cancellation and repeated presses including unresolved promise; Gate C, A, B. Verify manual date on emulator and correct persisted row with the native repository.\
**Acceptance:** Cabelo → price → submit suffices with zero tip; editing tip/date and service type works; delayed submission gets current time. Failed submit retains values.\
**Done when:** normal route returns success only after durable insertion, and app restart retains the record.

## M4 · Calendar periods and dashboard

**Depends on:** M3. **Objective:** accurate, responsive totals at each granularity.\
**Create/modify:** src/domain/{periods,money}.ts, src/db/reports.ts, src/components/PeriodSelector.tsx, src/screens/DashboardScreen.tsx, src/app/index.tsx, tests/unit/periods.test.ts, tests/ui/dashboard.test.tsx, tests/native/{reports.ts,NativeRunner.tsx}, tests/ui/home.test.tsx.

1. Implement PeriodKind, CivilDate, Period={kind,startMs,endMs,label}, Bucket={ordinal,startMs,endMs,label}; periodFor(kind,anchor), shiftPeriod(period,delta), bucketsFor(period). All calculations use local calendar constructors. Keep selected anchor inside the displayed period; after moving select its first civil day. Inject time for deterministic rollover tests. In addition to foreground/focus, schedule a one-shot refresh at the next local midnight while foregrounded; cancel on background/unmount.
2. getReport(db,period): Promise\<Report> returns ordered buckets with amount and the five numeric card values; implement ARCHITECTURE's single bound SQL statement. Implement getPeriodSummary(db,startMs,endMs) for independent integration comparisons. Compute average from all service cents and count. Handle empty rows before dividing.
3. Replace shell with DashboardScreen retaining create action and notice; default current month. Label selected period clearly. Subscribe to focus/revision/foreground, cancel stale result publication after query changes. Distinguish initial load, unavailable report + retry, empty period and zero metrics. Keep subsequent periods accessible.
4. PeriodSelector({period,onKindChange,onMove}) wraps controls for small widths, displays local inclusive end label derived from endMs−1. Use live currency formatting and pt-PT number/date formatting.

**Tests and commands:** U3/U4, D5/D6 and C2, including rapid navigation and a late prior result. Gate A, B; run periods suite under both timezone settings in TEST_PLAN.\
**Acceptance:** fixtures match the named cent totals; current month changes after returning from entry; leap Feb and Sunday/Monday boundaries hold on device.\
**Done when:** all three views return zero-filled ordered data and correct metrics with no historical sale array in JS.

## M5 · Accessible bar chart

**Depends on:** M4. **Objective:** show where the period’s receipts fall.\
**Create/modify:** src/components/RevenueChart.tsx, src/screens/DashboardScreen.tsx, tests/ui/chart.test.tsx.

1. RevenueChart({buckets}) accepts the exact Report bucket list. Title “Total recebido por período (€)”; sublabel “Inclui gorjetas”. One horizontal row per bucket, calendar label, track, fill and exact formatted EUR. Width = value/max \* 100%, or zero when max=0. All rows use one zero-based linear scale; never give zero a minimum fill. No chart library or extra query.
2. Use vertically stacked labels and track when font scaling/small widths require it. Keep label/amount in one accessible row with e.g. “Segunda-feira, 12,50 euros”; decorative fill hidden from TalkBack. Provide visible zero amounts for each bucket even with empty-state copy.\
   **Tests and commands:** C2/D6 reuse, component cases max=0, mixed values, 7/4–5/12 rows and tip-inclusive label; Gate A, B.\
   **Acceptance:** chart sum equals Total recebido for every view, the longest bar is the true maximum, all months readable at 360 dp.\
   **Done when:** inspect an empty and nonempty chart with large font scaling and screen reader; record results.

## M6 · History, editing and deletion

**Depends on:** M5. **Objective:** correct mistakes and immediately update summaries.\
**Create/modify:** src/app/history.tsx, src/app/sale/[id].tsx, src/app/\_layout.tsx, src/screens/{HistoryScreen,EditSaleScreen,DashboardScreen}.tsx, src/components/SaleForm.tsx, tests/ui/{history,edit,crud-refresh}.test.tsx.

1. “Histórico” opens virtualized FlatList. Each row displays date/time, service name, labelled price, tip, total, literal R/NR, plus an accessible edit action. Empty copy “Ainda não há serviços registados.” Keep list separate from an outer ScrollView. First-page error/retry and next-page retry retain existing rows. Key by stable id; request next page once per cursor and stop at hasMore=false.
2. /sale/[id] accepts a positive safe decimal id only. Load one sale, show loading/error/missing states. Initialize the edit checkbox from saved isR, allow toggling in either direction and preserve the flag on unrelated edits. Reuse SaleForm edit mode and untouched instant. Save updates by id. “Eliminar serviço” opens Android Alert including service/date/total, with “Cancelar” and explicit “Eliminar”. Back/dismiss cancels. Prevent duplicate writes. Report success only when changes=1.
3. On commit increment revision once and return to history; next dashboard focus receives updated data. Reset pagination on return after changes. Discard outdated responses and handle moving the timestamp out of a selected period.\
   **Tests and commands:** C3, D4, navigation sequence register → dashboard → history → edit → dashboard → delete → dashboard. Gate A, B.\
   **Acceptance:** no gaps/repeats with tied dates; cancellation preserves a row; zero totals after deleting the last matching sale.\
   **Done when:** real emulator edits/deletes survive reopen and dashboard, chart and history agree.

## M7 · External backup and transactional recovery

**Depends on:** M6. **Objective:** deliver mandatory offline recovery before handoff.\
**Create/modify:** src/backup/{format,transfer}.ts, src/screens/{BackupScreen,DashboardScreen}.tsx, src/app/{backup,\_layout}.tsx, src/db/LedgerProvider.tsx, tests/unit/backup.test.ts, tests/ui/backup.test.tsx, tests/native/{backup.ts,NativeRunner.tsx}, package.json, package-lock.json, README.md.

1. Install npx expo install expo-file-system expo-sharing expo-document-picker. Implement encodeHeader, encodeSale, encodeTrailer and validateBackup(lines,onSale?) returning validated row count; use the v1 JSONL format verbatim, including required isR as a JSON boolean. Round-trip a mixed R/NR ledger and reject missing or malformed flags before replacement. Keep parsed records typed only after checking unknown JSON. Test independent chunk-boundary reader and writer, not just round trips.
2. Implement exportBackup(db) → completed private File, inspectBackup(file) → count and replaceFromBackup(db,file) → committed count. Isolate native pick/share/save from parsing. Use File/Directory modern SDK APIs and bounded chunks; prefer async file methods/streams where available. Always close cursor/file handles. Use <=200 rows per buffered insertion group if optimizing within **one** transaction, bind values and respect SQLite parameter limits. No commits per group.
3. BackupScreen owns picking, busy/progress and cancel/confirm states; apply global maintenance guard to CRUD and hardware Back. Stage a cached input, confirm old/new counts, then run second pass with one exclusive transaction. Successful return resets data views to fresh snapshots. On errors release the lock, explain the failure in pt-PT, retain existing database. Deliberately test full-storage and interrupted writes. Remove only owned temporary files.
4. Provide separate save-to-folder and native-share choices, generate unique filenames (date + time + unique suffix), include external-copy guidance. Avoid claiming transfer completed based solely on a closed sharesheet. Test SAF directory provider on a real device with offline storage.\
   **Tests and commands:** B1–B4, C4; Gate C, A, B. On emulator export, change ledger, import and compare; cancel and fail mid-import; test valid empty replacement. Execute 50k export/restore gate before live use.\
   **Acceptance:** portable file is readable externally and reloadable offline; invalid/cancelled/failed restores leave the complete original. A valid restore preserves IDs/timestamps/cents and refreshes all views.\
   **Done when:** demonstrate a successful external recovery and a failed replacement with the original intact; record results and elapsed time.

## M8 · Release qualification and signed APK

**Depends on:** M7. **Objective:** ship a verified, locally signed APK and repeatable update procedure.\
**Create/modify:** tests/native/{performance.ts,NativeRunner.tsx}, app.json, README.md, TEST_PLAN.md. Generated android project and APK are local build outputs. Signing secrets are external.

1. Run 50k query, cursor and backup workloads on a disposable DB, inspect indexed plans and record percentiles. Use the debug runner for automated SQL evidence and time actual report/history navigation in the signed build using an imported 50k test backup on a disposable installation. Remove shared test data from the release handoff. No hidden production seed or diagnostics route.
2. Run full device matrix, airplane-mode cold launch, large fonts, persistence after forced stop, wrong/corrupt backup and release A → B rehearsal from TEST_PLAN. Inspect final release JS export for test-runner sentinel and fixture names; verify normal release launch cannot enter test mode.
3. Follow README's Android Studio local signing workflow. Inspect final certificate fingerprint, APK package/version/permissions and release size. Preserve baseline release + verified external backup. Rehearse transfer/installation with adb -s SERIAL install -r APK before the physical handoff. Record environment, commands, results, signing fingerprint and APK SHA-256 (public values only).\
   **Tests and commands:** Gate A/B/C; npm ci; both timezone suites; npx expo export --platform android for bundle inspection (when Hermes bytecode obscures names, inspect production source map/bundle with export options supported by installed CLI); npx expo prebuild --platform android; Android Studio signed APK and README's verification/install commands.\
   **Acceptance:** signed release works without Metro/network, measured reports and pagination meet budgets, no destructive recovery path, certificate matches expected identity, data survives in-place update and separate-device restoration.\
   **Done when:** barber can enter a service, find totals, fix a mistake and keep a recoverable external copy on the target phone. Mark anything unobserved pending; no “ready for use” signoff until all mandatory gates succeed.

## Final handoff

**Architecture summary.** Native Expo Android, one private SQLite ledger, integer cents, local calendar bounds, indexed SQL summaries, one shared result for dashboard and bars, keyset history and validated transactional JSONL restore.

**Milestone checklist**

- [ ] M1 Android shell and test toolchain
- [ ] M2 SQLite persistence and device test harness
- [ ] M3 Fast service entry
- [ ] M4 Periods and dashboard
- [ ] M5 Accessible receipt chart
- [ ] M6 History and corrections
- [ ] M7 Backup and restoration
- [ ] M8 Device qualification, signed APK and upgrade rehearsal

**Key risks.** Wrong SDK peers prevent reliable builds; check and lock them. DST and month-end arithmetic can misplace revenue; verify explicit boundaries. Async screens can show stale figures; gate responses and invalidate after commit. Interrupted import, lost phone or lost signing key can break continuity; test rollback, keep off-device backups and protect the release key. Device behavior, Fonts/SAF and 50k timing require measurement.

**Start Codex.** Place all five files at the root of a fresh Git repository. Open that folder in VS Code/Codex on Windows. Select GPT-6.2 Sol with workspace write and terminal access; launch the Android emulator first. Paste the following as the first task:

> Read AGENTS.md, IMPLEMENTATION_PLAN.md, ARCHITECTURE.md, TEST_PLAN.md and README.md. Implement M1 only in this repository. Preserve all five handoff files and any user changes. Follow the sibling scaffold procedure for the stable Expo SDK 58 Android shell. Configure strict TypeScript, Router, lint, Jest 30/jest-expo and RNTL, and render the Portuguese home screen. Run the M1 installation, compatibility, clean-install, test, lint, type and emulator gates. Record resolved versions and actual command results. Report changed files, emulator evidence, failures and any check you could not execute. Stop after M1. Do not implement SQLite, sales, dashboards or later milestones.
