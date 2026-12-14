# Cake Connect staging handover

Updated 14 December 2026. Application evidence below is pinned to `d75984016276aa64f01bf476082da0dd98bb5d72` on `repair/cake-beta-reliability-20261205`. The handover commit is separate from the application and release refs.

## Evidence and decision

- [Frontend CI](https://github.com/KonexaTech/Cake-Connect-/actions/runs/47784498580) and [marketplace checks](https://github.com/KonexaTech/Cake-Connect-/actions/runs/47784498574) passed on the selected source.
- The reviewed staging Android workflow requires a private repository and existing owner signing settings. The repository currently reports public visibility. No owner-signed private APK or current hosted role acceptance was verified.

- The handover branch updates the Worker toolchain to Wrangler 4.171.0 with ws 8.23.1, resolving GHSA-37g9-w4hg-h9qr. Frozen install, zero-finding audit, Worker dry run and 30 Worker tests passed.
- Local frontend/root checks passed 59 tests and the build. The same 13 browser scenarios passed at both 390px and 1280px. Install Worker dependencies before the root checks, which import Worker modules.
- A fresh [read-only QA probe](https://github.com/KonexaTech/Cake-Connect-/actions/runs/49299877132/job/151689067839) failed at the restricted Neon role and Cloudflare token check. The detailed log is blocked by the managed proxy.

- The handover branch repairs the private owner APK workflow. It installs the existing Capacitor 7.6.9 wrapper lockfile with npm ci, audits the full wrapper and verifies the packaged staging URL and approved Cloudflare Access host. The repository privacy and owner-signing guards remain in place. Worker/frontend checks reported 60 passes after the repair, five focused wrapper/signing tests passed, and the isolated Capacitor generation and sync matched the configured private route. Gradle signing and private artifact delivery remain pending an eligible private job.

**Physical-device readiness remains open.** Existing UI automation covers representative journeys. An exhaustive action-by-action audit across all roles and viewports is still pending. Treat build, local fixture, hosted and physical evidence as separate checks.

## Exact continuation

1. Use qa-role-connectivity.yml for approved read-only verification of the existing isolated Neon and Cloudflare QA settings. Check PRIVATE_QA_DEPLOYMENT.md and PRIVATE_DEVICE_TEST_HOSTING.md under docs/release before any deployment.
2. Run `npm ci`, `npm run check`, `npm run build`, `npm --prefix worker run check` and `npm run test:e2e`. Audit the existing quote, custom-cake decisions, business approval, menu editing and guest order interactions on narrow and desktop widths.
3. Leave the private-only owner APK guard in place. Use an approved private signing route and preserve the existing key and staging package ID. Perform isolated TEST fulfillment and physical acceptance after hosted auth and signing pass.

Inspect managed cloud connectivity and credential metadata again if settings change. An HTTP 403 from the repository Secrets API prevents metadata readback. Use guarded CI or permitted management-plane checks to distinguish credential absence from authorization and network denial. Record only sanitized outcomes and exact source/run IDs. Do not expose secret values, change production or bypass distribution guards.

## Final blocker sprint

Fixed concurrent checkout submissions and preserved the idempotency key on a failed confirmation. The regression reproduced the enabled submit control before the fix, then passed with all 14 browser cases, the root checks and a build. The read-only credential job now emits safe annotations. The existing private Android guard is unchanged.

[UI control inventory](UI-CONTROLS.tsv) lists source declarations and bindings, with file and line references. It includes legacy markup and dynamic control factories. Counts are source entries, not executed actions. Use the existing browser suites and controlled device checks for runtime role coverage.

## Verified sprint outcomes

The [read-only QA probe](https://github.com/KonexaTech/Cake-Connect-/actions/runs/49302906323) rejected the existing NEON_DATABASE_URL before attempting network or checking the Cloudflare token. Confirm PostgreSQL URL format, the exact isolated `EXPECTED_NEON_HOST` from worker/wrangler.jsonc (direct or matching pooler) and the existing `cc_worker` role for database `neondb`. The repository owner must compare these in the approved store and correct only the mismatched repository binding. Use the private owner-build guard and existing private-qa signing settings once staging connectivity passes.

[Cake checkout and Android wrapper PR](https://github.com/KonexaTech/Cake-Connect-/pull/21) passed three GitHub checks and merged as e753e4a564fad55a5d68d1d6f78fc3dd58d14879 into the existing repair ref repair/cake-beta-reliability-20261205. This is the new reviewed code ref for the two repairs. The separate handover retains the Worker patch and credential diagnostic evidence. The hosted QA credentials and private signed build remain blocked.

## Professional application sprint

- **Before.** A slow earlier menu could replace the latest shop selection. Keyboard entry to the preview popup kept focus outside the dialog.
- **After.** The customer screen clears stale menu and cart state, ignores superseded requests and shows loading/empty feedback. Preview dialogs move focus inside, contain Tab, and return focus to the invoker on close.
- **Verified locally.** Both defects reproduced before repair. Build, 60 root checks, 30 Worker checks and 16 Chromium cases at each of 390px and 1280px passed, including the new menu and dialog regressions and the prior checkout retry repair. These checks use mocks or disposable fixtures and do not establish hosted acceptance.
- **Configuration still required.** The hosted probe requires this app’s exact isolated QA Neon URL and cc_worker role. Owner-signed output still requires the eligible private deployment and signing lane.
- **Branding.** [Asset inventory and standards](BRANDING.md) identifies the currently shipped assets with SHA-256. The approved inline board is visually available, but its image bytes are needed before cropping and repackaging. Current artwork and signing identities were preserved.
- **Functionality register.** [Source controls with action-level evidence](UI-VERIFICATION.tsv) starts from the prior source inventory and records unexercised declarations explicitly. The final hosted and physical suites remain open.
- **Dependency audit.** Fresh npm audit reports found zero vulnerabilities across this repository’s root, Worker and Android wrapper lockfiles that are present.

Before promoting this handover branch, review the intended deployment ref, rerun the protected acceptance workflow once its configuration is correct and compare the installed APK's signer and version with the new candidate. Use the existing [five-app physical device checklist](https://github.com/KonexaTech/Konexa-Delivery/blob/a2256ca7f9d8728b86f6705b12e39a3d999c13a9/PHYSICAL-DEVICE-TESTING.md).

[Exact-source marketplace CI](https://github.com/KonexaTech/Cake-Connect-/actions/runs/49310984770) completed its frontend, Worker, Chromium, dependency audit and isolated QA build checks on commit 1b53971751a9.
