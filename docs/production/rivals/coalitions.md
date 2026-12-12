# Defensive calls and five-year campaign checks

## How a call is resolved

* A reciprocal alliance can support either side. A coalition, guarantee or named defensive pact covers only the defender against the relevant aggressor. A rival court checks its relations with the caller, treaty restrictions, home wars, troop commitments, available gold and projected cash reserve. It cannot automatically deploy the player's army.
* An eligible donor spends 200 gold and the recipient receives 100. The donor needs at least 50 available soldiers. With a controlled route and a suitable formation, up to 30% of one formation (maximum 160) marches from home. The contingent counts in combat only after it arrives. Without a qualifying expedition the court contributes logistics based on available troops. The same donor cannot supply both forms of aid in the same war.
* The Foreign Affairs panel lists willing and unwilling courts by war. A refusal can break an alliance and cannot be farmed for repeated prestige penalties. A court fighting multiple wars calls defensive partners in order of urgency.
* The Hard regional-power test gives England a claim against France after France and Burgundy form a coalition. Declaring war brings in Burgundy. Since the route goes through England, Burgundy contributes logistics. Separate tests cover actual field arrival, recall and a saved march.

## Reproduction

Run the commands in [the rival test guide](README.md) with 60 months. The full-map runs start with 122 realms and 929 provinces. No discretionary player orders are issued. The audit auto-resolves ready invasions. The support counters count distinct war and donor pairs observed at month end, including ordinary allied aid. A defensive order is a subset of the field and logistical orders. Short-lived orders between observations can be missed.

## Results at month 60

| Start | Field orders | Logistical orders | Of which defensive | Negative treasuries | Rivals without troops | Longest gap in months |
|---|---:|---:|---:|---:|---:|---:|
| Vijayanagara, peaceful | 2 | 1 | 2 | 26 | 3 | 7 |
| England, normal | 1 | 1 | 2 | 24 | 3 | 14 |
| Ottomans, hard | 11 | 7 | 11 | 20 | 3 | 3 |

The three coalition JSONL logs contain the annual observations. The cash count includes all landed realms except independents. The gap tracks landed rivals with no native field forces. At month 48, the same runs had 0, 2 and 1 rivals without troops respectively, compared with 0, 0 and 1 in the previous [court runs](court.md). In England, Papua remained without troops from month 47 through month 60. Ming reached a monthly surplus of 1,029 in the Ottoman run. These remain release risks.

## Rejected fiscal experiment

A separate run added a paid tolerance decree for high unrest and a limited emergency tax before repeat borrowing. It lowered negative treasuries to 23, 20 and 19 respectively. However, 7, 4 and 2 landed rivals finished without troops, with longest gaps of 10, 14 and 13 months. The build retains the previous fiscal policy. These three starts are deterministic scenarios, insufficient to establish long-term solvency, causality for an individual realm or challenge against experienced players.
