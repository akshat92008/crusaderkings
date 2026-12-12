# Reign 1450 • Rival court tests

Three deterministic four-year runs used the 929-province map with 122 starting realms. The player made no voluntary orders and the harness automatically resolved ready invasions. The first run in each pair uses the initial recovery rules in 4a71e0d. The second permits additional paid options after three months without troops. No direct comparison of difficulty is possible because each run also changes starting realm.

| Start | Difficulty | Papua’s longest gap before → after | Rival gaps resolved | Rivals still without troops | Negative treasuries at month 48 |
|---|---|---|---:|---:|---:|
| Vijayanagara | peaceful | 20 → 14 months | 4 | 1 | 12 |
| England | normal | 20 → 8 months | 3 | 0 | 13 |
| Ottomans | hard | 20 → 14 months | 5 | 1 | 17 |

A gap is a consecutive stretch of month ends when a landed rival has no native field troops. Losing all territory ends tracking without counting a recovery. An army outside the realm counts as fielded. The measure cannot establish whether a particular border is defended. Cash includes borrowed funds. Annual checkpoints list the current recruitment obstacles. The full campaign, player challenge, long-term debt and human enjoyment remain unverified.

## Reproduce the updated runs

```sh
node scripts/fiscal-audit.mjs vijayanagara 48 --full
node scripts/fiscal-audit.mjs england 48 --full --normal
node scripts/fiscal-audit.mjs ottomans 48 --full --hard
```
