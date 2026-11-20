# Codex repository instructions

Implement only the requested milestone in IMPLEMENTATION_PLAN.md. Read ARCHITECTURE.md for authoritative schema/SQL, validation, UI and backup semantics. TEST_PLAN.md defines evidence; README.md contains Windows operations. Preserve these files when scaffolding. Keep each milestone runnable.

- English code, domain names and documentation; every app-owned user-facing string and accessibility label uses European Portuguese. Expose useful inline errors and preserve recoverable input.
- SDK 58 stable family, strict TypeScript, npm and committed package-lock.json. Use expo install for SDK packages, verify peer compatibility. No backend, paid service, cloud backup, remote assets, EAS requirement, analytics or remote update dependency.
- Use Expo Router Stack, RN components, domain helpers, async SQLite repositories and a small shared provider. Bind SQL parameters, use integer cents, epoch milliseconds, local calendar half-open ranges, complete indexed buckets and keyset history. Keep SQL out of UI.
- Preserve pt.fvieira.barberledger, barber.db, signing identity, existing rows and IDs across upgrades. Migrate transactionally, fail closed for unknown versions, never drop or reset data to fix an error. Never uninstall or clear the barber's app. No production seeders.
- Every sale has a boolean isR. One checkbox displays NR (unchecked, default) or R (checked). Preserve the flag through edits, history and backups. It has no financial meaning in the app.
- Guard repeated writes synchronously; invalidate only after commit. Never retry a write with uncertain outcome automatically. Require explicit delete and replace confirmations. Restoration must roll back in full. Keep private credentials/keystores outside git and generated native folders.
- Run npm run typecheck, npm run lint and npm test -- --runInBand every milestone. After M2 run npm run test:native on an emulator for database changes and at milestone signoff. After dependency changes run npx expo install --check and npx expo-doctor and rebuild native code. Run timezone and device gates from TEST_PLAN.md where applicable.
- Add the milestone's specified tests. Mocked SQLite is suitable only for UI behavior. Record executed commands/results, unexecuted checks, reason and remaining release gate. Never mark an unexecuted test or hardware gate passed.
- Keep edits scoped, reuse existing logic, preserve user changes. No real sales in fixtures/logs. Stop after the ordered milestone and report acceptance evidence before beginning another.
