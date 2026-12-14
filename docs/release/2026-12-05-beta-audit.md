# Cake Connect controlled beta audit — 5 December 2026

Status: NO-GO. A compiled frontend or debug APK is not controlled beta evidence.

## Source and repairs

The latest branded Android candidate (`13cfc85b0178cf71731125348a76019f443c0e8b`) diverged from the separately merged private QA safety candidate (`c406802e46c3d64b5a16d2975abbc0ec3d92dd2f`). This isolated repair branch reconciles both without altering the approved customer/owner/admin UI, logos, prices, paused commission, records or production configuration.

- Preserve branded Android launcher while restoring merged source-matched mutation gating, Access-cookie isolation and restricted-role/private-staging deployment preflight.
- Verify Managed Neon EdDSA JWTs with the pinned JWKS and issuer origin without requiring an audience claim the provider does not promise. Required sub/iat/exp, maximum token age15 minutes, foreign/path-bearing issuer rejection and subject validation remain enforced. No identity migration or account creation.
- Return generic no-store503 errors when Auth or the private service binding throws, rather than an unhandled Worker exception. Auth requests have a12-second timeout. Interrupted API writes are never silently retried or claimed failed/completed.
- Separate Cake browser tests onto strict port4187 (override CAKE_QA_TEST_PORT). Never reuse another application's Vite process.
- Run mobile acceptance and runtime dependency audits on candidate branch CI.
- Add the previously reviewed owner-held signing helper and certificate-pinning tests. Android builds require a manual exact-source invocation, private-qa environment, all approved signing settings and a private repository. No replacement app key is generated and no new APK is uploaded from this public source repository. A private build orchestrator is required before distributing a candidate.

## Verified staging observations

Read-only Cloudflare inspection found the dedicated `cake-connect-neon-staging` Pages project and owner-only Access application covering canonical and wildcard hostnames. Anonymous access returns302 to Access. Pages has no canonical deployment, source/build configuration, environment variables or QA_API service binding. The existing `cake-connect-api-qa` Worker has no configured bindings or runtime variables, no source SHA marker, and no nodejs_compat compatibility flag in its remote settings. Its workers.dev and preview URLs are disabled. Therefore neither database connectivity nor live authentication is verified. No remote staging, schema, secret, record or account changes were made by this audit.

The repository pins a distinct intended Neon endpoint, database neondb and restricted cc_worker role. A public configuration target is not evidence that the schema, role permissions, Auth trusted origins or database connection exist and work.

## Remaining gates and exact requirements

1. Configure the existing dedicated Neon project through owner-held private settings. Verify migrations, restricted cc_worker role, RLS, Auth trusted staging origin and authorized customer/bakery/admin test accounts. Do not substitute Kota's database or an owner/BYPASSRLS credential.
2. Bind the protected Pages host to the private Cake Worker with QA_API in both deployment modes, fail_open=false. Deploy the same reviewed SHA in frontend and Worker only after preflight passes. Keep public Worker routes and previews disabled.
3. Delivery remains disabled by default. Configure separate reviewed source lookup/intake/callback keys and approved immutable Cake quotes/payment-or-COD evidence, package weight, car vehicle mapping, callback/notification permissions and recovery policy. Complete six-digit shop/customer proof and live GPS tracking integration before enabling delivery. Current local lifecycle tests do not establish those missing live capabilities.
4. Custom cake and financial features remain under their existing approval/migration guards. Do not invent deposit confirmations, paid status, price/commission rules or payment services. Verify approved beta scope with its authorized payment/COD policy.
5. Store the existing authorized Android keystore, passwords and alias as ANDROID_STAGING_KEYSTORE_BASE64, ANDROID_STAGING_STORE_PASSWORD, ANDROID_STAGING_KEY_ALIAS, ANDROID_STAGING_KEY_PASSWORD, and its approved SHA256 as ANDROID_STAGING_CERT_SHA256 in the protected private build environment. Do not paste values into chat, Git or logs. Build with app ID za.co.cakeconnect.staging and minSDK26. Historical debug APKs were not stable owner-signed upgrades.
6. Run real authorized live staging checkout -> bakery acceptance -> immutable quote -> automatic Delivery dispatch -> offered car driver -> pickup verification -> fresh GPS/customer tracking -> handover verification -> one earnings/commission record, with failure/retry and cross-account denial checks. Local HTTP/SQL fixtures are not live acceptance.
7. On physical Android8 and a current Android device, install/upgrade without uninstalling or clearing data; verify certificate continuity, Access and Neon sign-in/session restoration, UI/keyboard/Back behaviour, interruptions/recovery, repeat-order protection, delivery proof/GPS/notifications, sign-out and no residual cross-account data. Record device/OS, APK hash, signer SHA, source/deployment SHA, order IDs and actual results. Until this passes, no beta readiness claim or public distribution.

## APK availability

Existing historical inspection artifact14919830258 belongs to source13cfc85b0178cf71731125348a76019f443c0e8b / Actions run45391163122. It reports an ordinary Gradle debug build, not approved stable signing or physical acceptance. It expires8 December2026. It must not be presented as the requested private, upgrade-compatible beta APK. No updated approved-signed APK is available from this audit.

## Test evidence on the reconciled repair candidate

- Root check:46 passed,0 failed (isolated SQL/custom-order/dispatch/callback/role/config tests).
- Worker check:29 passed,0 failed, including the new signed Managed Neon no-audience JWT regression.
- Focused proxy/private-deploy recovery:9 passed,0 failed.
- Owner-pinned signing helper:3 passed,0 failed using a disposable local fixture key only. A restricted sandbox run initially returned child-process EPERM; the permitted outside-sandbox rerun passed. This does not prove the owner's actual signing configuration exists.
- Mobile Chromium browser acceptance:10 passed,0 failed on dedicated Cake test port4187. Auth/API calls are controlled fixtures and the original preview workflow includes simulated data; this is not an authenticated live Cake -> Delivery journey.
- Frontend and source-bound private QA builds passed. QA output identifies source81d6b00666c0cf146170a1a37202c35510f63c02. Documentation-only follow-up changes do not alter runtime assets; deployment must still rebuild from its final exact reviewed source.
- Frontend and Worker runtime dependency audits each reported0 vulnerabilities.
- Live database/auth/commerce/delivery/GPS/verification acceptance:NOT RUN. Physical Android acceptance:NOT RUN.

The final attempted outside-sandbox command to launch a redundant browser rerun and push the repair branch was not executed: automatic approval review failed with an account usage-limit error. This is a review-service failure, not a finding that the action is unsafe. No remote repair branch/PR was created by that rejected attempt; no CI or deployment is claimed for it. Resolve the approval-service limit before retrying the authorized push and draft PR; do not bypass the approval check.

## Cake car adapter follow-up

Signed source-proof and GPS adapters are now implemented locally, disabled by default. POST `/api/owner/orders/:id/delivery-code` maps to collection; POST `/api/orders/:id/delivery-code` maps to handover. Bodies must be empty JSON objects; callers cannot choose another order, participant, proof purpose or PIN. Existing JWT/owner-role checks precede the route. The adapter checks the actual order's raw customer/owner subject, test_order=true, approved shop, delivery fulfillment, ready source stage, pinned delivery job and delivery stage. Pickup requires assigned/ready; handover requires enroute. Codes are issued solely by Konexa Delivery, returned only to the correct authenticated party, never generated/persisted/retried in Cake. Lost/already-issued responses require audited Delivery review rather than exposing another code.

The tracking adapter adds `courier_location` to existing authorized order delivery tracking. Only actual customers/owners of approved synthetic orders may receive precise GPS in collected/enroute stages; an administrator's general history permission alone grants no precise GPS. Coordinates must be finite, within latitude/longitude bounds, accurate to100m or better, and younger than90 seconds with no future timestamp. Invalid, stale, unconfigured, interrupted or terminal-state responses produce no location. No position is fabricated, cached or retimestamped.

The bounded private transport signs source `cake` with the existing Delivery intake/proof/tracking canonical domains. It refuses domain/path mismatches, invalid origins, expired/missing Access settings, redirects and oversized/non-JSON acknowledgements. Existing dispatch uses the same client, fixing missing Access headers when targeting the protected Delivery staging host. Browser JWTs, cookies, subjects, arbitrary job IDs and locations are not forwarded.

Affected tests:5 proof/GPS/client tests PASS, including actual isolated PostgreSQL (PGlite) participants/pinned-job/immutable-car-quote fixture;2 existing lost-ack/concurrent dispatch tests PASS;5 trusted car source lookup tests PASS. No live transport, real-party code issuance, GPS phone measurement or financial completion is claimed. No UI, schema, existing row, credentials or remote configuration was changed.

### Exact private runtime settings still required

- Cake Cloudflare Worker `cake-connect-api-qa`: existing dedicated Neon `DATABASE_URL` secret using restricted `cc_worker`/`neondb`; `NEON_ONLY_MODE=true`; `NEON_AUTH_URL=https://ep-lingering-sun-bekugkhi.neonauth.c-9.us-east-2.aws.neon.tech/neondb/auth`; `EXPECTED_NEON_HOST=ep-lingering-sun-bekugkhi.c-9.us-east-2.aws.neon.tech`; `EXPECTED_NEON_ROLE=cc_worker`; staging-only allowed origin; nodejs_compat. Validate migrations and actual restricted grants before deployment.
- Cake Pages `cake-connect-neon-staging`: `QA_API` private service binding to `cake-connect-api-qa`, fail_open=false in both modes, reviewed branch/source preflight, existing canonical/wildcard Access protection.
- Cake Worker delivery secrets: approved, app-specific `DELIVERY_INTAKE_SECRET`, distinct inbound `DELIVERY_LOOKUP_TOKEN` and directional `DELIVERY_CALLBACK_SECRET`; existing authorized `DELIVERY_CF_ACCESS_CLIENT_ID` and `DELIVERY_CF_ACCESS_CLIENT_SECRET`. Plain runtime settings: `DELIVERY_SERVICE_URL=https://konexa-delivery-private-staging.pages.dev`, actual `DELIVERY_ACCESS_EXPIRES_AT` future ISO timestamp. No values belong in Git/chat/logs; do not mint replacement keys.
- Keep `DELIVERY_SOURCE_LOOKUP_ENABLED`, `DELIVERY_DISPATCH_ENABLED`, `DELIVERY_CALLBACKS_ENABLED`, `DELIVERY_SOURCE_PROOFS_ENABLED` and `DELIVERY_SOURCE_TRACKING_ENABLED` false until the paired source, approved immutable quotes, least-privilege role tests and complete journey are ready. Source-bound preflight intentionally rejects enabled flags until separately reviewed.
- Konexa Delivery requires a reviewed private Cake source connection. The existing private Cake Worker has public routes disabled, so it needs a paired private `CAKE_API` service binding or equivalent reviewed protected transport; no public Worker fallback. Parent integration must configure Cake's separate lookup/HMAC/callback credentials while preserving Kota/Kasii sources. The Cake adapters alone do not create that remote connection.
- Required existing source fields are `cc_orders.id/customer_subject/test_order/fulfillment_type/status/delivery_cents`, `cc_shops.owner_subject/approved`, pinned `cc_delivery_dispatches.job_id/intake_status`, callback `cc_delivery_state.job_id/status`, and immutable `cc_delivery_quotes` pickup/dropoff coordinates, route_distance_m, weight_grams, fee_cents, payout_cents, payment_verified or cash_on_delivery_approved, dispatch_ready, not_before, approved_at and approved_by. Their design exists; actual remote schema/grants/approved quote provisioning are unverified. No new columns are needed for these adapters and no values may be invented to bypass those gates.
- Existing customer/owner code-display controls must be connected to the new capability-gated API and accepted with the approved design before claiming complete end-user proof flow. This follow-up adds server adapters, not a simulated UI or a live journey.

## Existing screen binding follow-up

The existing owner Customer orders and customer Track your order sections now contain capability-gated pickup/handover code controls using the same approved buttons, colours and layout. The code purpose follows the signed-in role and selected source order; no verification-stage selector or arbitrary Delivery job field is added. Only the exact server response appears in the current DOM; codes are not logged, stored or copied into generic Activity output. The display clears on order changes, account requests, sign-out, hidden/offline screens and its15-minute lifetime, and stale asynchronous responses cannot repopulate it. Server denial leaves no code visible.

Customer tracking uses the existing Track flow and an optional current-location refresh control. It displays only actual validated fresh coordinates, accuracy and observed time, with a Maps link to those coordinates. Foreground updates run every15 seconds only after active tracking; old coordinates clear before an interrupted/pending read, and hidden/offline/account/order changes remove them. No mock map, background GPS or new map service is introduced. New module is included in source-bound QA packaging.

Full mobile browser suite after this binding:13 passed,0 failed, including code privacy/account-order race handling, backend denial, disabled capabilities, GPS freshness/offline clearing and all prior customer/owner/custom-cake/approved-home regressions. Frontend build PASS; QA packaging/proxy regression8 passed. These are isolated browser fixtures; live credentials, quote approval, signed transport, actual code completion and physical Android still require acceptance.

The earlier approval-service usage limit recovered after the owner's renewed instruction; the original push succeeded through the same approval flow and draft PR20 was opened without merge or deployment. No alternate channel bypass was used.
