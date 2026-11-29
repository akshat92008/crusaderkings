# Release Verification & Evidence Bundle — Reign 1450

- **Generated (UTC):** `2026-11-29T05:32:02.666Z`
- **Branch / Commit:** `main@692c63bca7431b798a884154beb58d6f63a0f066` (dirty: `true`)
- **Canonical Counts:** `929` districts · `122` realms · `3051` events (+`18` reactive/DLC) · `437` decisions/mandates · `136` test suites
- **Year-10 Determinism Hash:** `0e2d5329b13186db:5304149` (identical=`true`)
- **100-Year Macro Economy Ratios:** seed 2840318249: 0x (0/54 zero-troop AI), seed 4237173707: 2.51x (0/53 zero-troop AI), seed 125618743: 0.02x (0/55 zero-troop AI)
- **Commercial Audio Guarantee:** `44` cleared CC0 files (`21` unverified files held out of commercial dist)
- **0 A.D. CC BY-SA 3.0 Audit:** `211` GLBs verified (`ok=true`)
- **Overall Gate Status:** **PASS**

## Verification Step Results

| Step | Status | Duration |
|---|---|---:|
| `build:metadata` | PASS | 596 ms |
| `check` | PASS | 2888 ms |
| `verify:guard` | PASS | 2938 ms |
| `audit:audio-rights` | PASS | 0 ms |
| `audit:0ad-obligations` | PASS | 0 ms |
| `audit:battle-assets` | PASS | 0 ms |
| `manifest:runtime` | PASS | 0 ms |
| `audit:events` | PASS | 55199 ms |
| `determinism:year10` | PASS | 21716 ms |
| `economy:100y-observer` | PASS | 546762 ms |
| `npm:test` | PASS | 266983 ms |
| `package:check` | PASS | 782 ms |

## Artifact SHA-256 Checksums (`verification/checksums.sha256`)

```
5e1b494d37325903d45457cedfc9debd64fb23d79676c88151033973d66dafa3  package.json
18e78c182d03ad412bcacf65246094e023256efdfbfefb6c4b89788c62d35374  THIRD_PARTY_LICENSES.txt
d6a6eaaf824838a4be40ab59082ea763b32cf289b07af638be26c05eb69b2659  data/build-metadata.json
7a4988328f82021885dd15ee3554ff6b5ab7e6a8d31fcbabb496b3e3595638ea  data/runtime-asset-manifest.json
0c04e820eaec5f7c8d2b776e2966c7949e28f4d88f99e776137cd46bba7a7541  docs/CAPABILITY_REPORT.md
bdede04af559ed149dc5dc18e32d690e10185eb8e150db302bc8a7c68a82b7a8  verification/report.json
36fa32f3db59d53d636d4a88628fc31f277563ced399d310f7ea6abbfb6a612e  verification/event-audit.json
dd64f7e5b150da14ca40dbb160d4186c0ce52bf7014f103947b11d6d92d0d21d  verification/audio-rights-ledger.json
1780b4d7a11061dc469ce34247ba9a312e5e7270313ddce2dbc5959218800351  verification/0ad-obligations-audit.json
27b4c658a8d55917e96219df52306d7bf1c8bae93c8e4c877ac18e1b54db8f4e  verification/battle-asset-audit.json
fc30d607ffa7232b429731af04b0cf71e9cf30009b0171fe614e93eaeea8cff8  verification/hardware-benchmark.json
21bffbe972af413ac5393c1ac2376eb3a4a88ea9501dc4a851111014b3bf4105  dist/Crown-of-Nations-1450-Cultural-Warfare-Playtest.zip
83397848b9892c464b147603614034289e5cfdf8c0cd6a8487603d038ee6ea92  dist/Reign-1450-Commercial-Clean.zip
```
