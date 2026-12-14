# Cake Connect branding handover

The founder's approved reference is the five-tile board provided on 14 December 2026. Target: Pink tile with a decorated cake. Preserve the visual composition, wordmark, KonexaTech identity and colours. The board was visible inline. Its original pixel data was unavailable to the repository tooling. These hashes identify the **current build assets**; no board extraction or permanent replacement was performed.

## Current asset inventory

Manifest references resolve locally. The PNG dimensions match their manifest declarations.

| Path | Pixels | SHA-256 |
|---|---|---|
| `manifest.json` | — | `c80fba04c61d38c8b745e85622596d683aec384ddba2f64c1af9e5efd58f2c24` |
| `icon.svg` | — | `0d9063749f034388c8a5feda5c456142b471f599b0999ef56c1c0f776b0e0327` |
| `scripts/prepare-private-debug-wrapper.mjs` | — | `5387b7752abf9af2f83a55b282b6f6c0680bb4674d7f8b3b4e63a1ca5fba0e3b` |
| `.github/workflows/android-device-qa.yml` | — | `1007965594bb46f5fef6ee42f5b98a21285fdeaafe65a2650e824aefda6b30c4` |

The existing staging workflow rasterizes icon.svg and verifies that the APK launcher resource matches the rendered artwork.

## Permanent update procedure

1. Obtain the original board as a downloadable image, or save the displayed board losslessly and import that file. Crop the assigned tile directly, keep a byte-preserved crop as the master, and record board and crop SHA-256. Retain the text, palette and artwork. Avoid redrawing or changing the visual identity.
2. Derive manifest PNGs at 192 and 512 pixels, favicons at 16 and 32 pixels, and a separate maskable version with all important detail in the safe area. Keep the master separate from the generated files.
3. Derive Android legacy and round PNGs at 48, 72, 96, 144 and 192 pixels. Prepare adaptive foreground/background resources with the foreground identity inside the safe area. Verify the rendered splash across Android versions. Review the results at actual launcher size before removing files.
4. Wire the approved master into the existing build paths together. Verify the web manifest, favicon and splash. Inspect the built APK resources, package ID, certificate and version before private distribution. Remove an old asset only after checking its uses across the retained app variants.
