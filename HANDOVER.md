# Cake Connect staging handover

Updated 14 December 2026. Application evidence below is pinned to `d75984016276aa64f01bf476082da0dd98bb5d72` on `repair/cake-beta-reliability-20261205`. The handover commit is separate from the application and release refs.

## Evidence and decision

- [Frontend CI](https://github.com/KonexaTech/Cake-Connect-/actions/runs/47784498580) and [marketplace checks](https://github.com/KonexaTech/Cake-Connect-/actions/runs/47784498574) passed on the selected source.
- The reviewed staging Android workflow requires a private repository and existing owner signing settings. The repository currently reports public visibility. No owner-signed private APK or current hosted role acceptance was verified.

**Physical-device readiness remains open.** Existing UI automation covers representative journeys. An exhaustive action-by-action audit across all roles and viewports is still pending. Treat build, local fixture, hosted and physical evidence as separate checks.

## Exact continuation

1. Use qa-role-connectivity.yml for approved read-only verification of the existing isolated Neon and Cloudflare QA settings. Check PRIVATE_QA_DEPLOYMENT.md and PRIVATE_DEVICE_TEST_HOSTING.md under docs/release before any deployment.
2. Run `npm ci`, `npm run check`, `npm run build`, `npm --prefix worker run check` and `npm run test:e2e`. Audit the existing quote, custom-cake decisions, business approval, menu editing and guest order interactions on narrow and desktop widths.
3. Leave the private-only owner APK guard in place. Use an approved private signing route and preserve the existing key and staging package ID. Perform isolated TEST fulfillment and physical acceptance after hosted auth and signing pass.

Inspect managed cloud connectivity and credential metadata again if settings change. An HTTP 403 from the repository Secrets API prevents metadata readback. Use guarded CI or permitted management-plane checks to distinguish credential absence from authorization and network denial. Record only sanitized outcomes and exact source/run IDs. Do not expose secret values, change production or bypass distribution guards.
