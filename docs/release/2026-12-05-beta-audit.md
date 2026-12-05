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
