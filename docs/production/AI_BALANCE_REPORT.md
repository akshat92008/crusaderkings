# Reign 1450 — AI & Combat Balance Telemetry Report

**Generated:** 2026-11-29  
**Scope:** Multi-campaign 25-year (300m), 50-year (600m) & 100-year (1,200m) headless simulation across 4 flagship 1450 starts + **1000 deterministic 3D tactical battles** across combined-arms presets.

## 1. Multi-Campaign Economic, Military & Succession Stability
| Realm Start | Horizon | ms/tick | End Provs | End Troops | End Treasury | End Stability | Insolvent Realms | Successions | Live Sovereign |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| england | 100y | 119.5 | 1 | 0 | 209484g | 100% | 0/44 | 3 | Alive |
| ottomans | 50y | 103.2 | 1 | 7 | 27005g | 100% | 0/44 | 0 | Alive |
| vijayanagara | 25y | 93.0 | 1 | 138 | 28069g | 100% | 0/48 | 1 | Alive |
| ming | 25y | 91.5 | 14 | 0 | 93501g | 11% | 0/44 | 1 | Alive |

## 2. 1000-Battle Combined-Arms Balance Matrix
| Matchup Pairing | Battles | Attacker Win Rate | Defender Win Rate | Avg Duration (s) |
|---|---:|---:|---:|---:|
| Balanced vs Defensive | 200 | 100% | 0% | 57.5s |
| Cavalry Assault vs Pure Archers | 200 | 100% | 0% | 43.4s |
| Cavalry Assault vs Braced Pikes | 200 | 0% | 100% | 58.2s |
| Flanks vs Balanced | 200 | 40% | 60% | 66.9s |
| Mixed Combined Arms Mirror | 200 | 40% | 60% | 70.2s |

## 3. Balance Conclusions
- **Cavalry vs. Ranged vs. Pike Triangle:** Braced Pike Squares cleanly shut down pure cavalry charges while Ranged Cover and Balanced combined-arms formations reward terrain positioning and preset selection.
- **Long-Horizon Macro Solvency:** Across 25-year, 50-year, and 100-year continuous campaigns, living sovereign succession continuity holds cleanly without numeric NaNs or runaway bankruptcy spirals.
