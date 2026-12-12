# Regional market playtest

Open Economy → Trade, expand a province and compare its price to the world price. A positive difference means the good is expensive locally. Supplying tools and cloth adds 4% and 3% respectively to the provincial tax base in a month when the province can consume its required stock.

A trading partner must control land and be at peace with your realm. If relations are below +10, use diplomacy first. A charter costs 140 gold. A goods route is a separate 90-gold investment. Every shipment needs spare stock, unmet demand, a higher bid than the origin price and sufficient buyer cash above 100 gold. The buyer retains its tariff. Quoted shipment revenue can change before settlement. A route earning 15 gold per delivery needs six successful deliveries to recover its opening fee.

Embargoes immediately suspend bilateral merchant pact income and stop the next delivery. The issuing court can lift a restriction after six months. Relations fall by 12 when it starts. War closes goods routes on settlement and prevents new pacts. Existing market dues continue unless disrupted by blockade or embargo. The historical corridor system has separate blockade rules.

## Reproduce the checks

Run these from the repository root with Node.

```sh
node scripts/fiscal-audit.mjs vijayanagara 24 --full
node scripts/fiscal-audit.mjs vijayanagara 300 --full --markets
node --test tests/regional-markets.test.mjs tests/fiscal-book.test.mjs
```

Both runs used 122 initial factions and 929 provinces. The audit checks every month that the sum of cash transferred through goods routes is zero. The turnover field accumulates positive net receipts by realm, so it excludes offsetting sales and purchases. Shipments count route-months with a delivery. Volume describes only the sampled month.

| Checkpoint | Merchant pacts | Cumulative deliveries | Negative treasuries | Undefended landed realms | Persistent shortages |
|---|---:|---:|---:|---:|---:|
| Peaceful campaign, month 12 | 11 | 5 | 0 | 0 | 0 |
| Peaceful campaign, month 24 | 11 | 6 | 3 | 1 | 6 |
| Isolated market, month 300 | 122 | 7,918 | 0 | N/A | 0 |

The 24-month campaign used the normal monthly simulation on peaceful difficulty with no player orders. The isolated run connected neighboring entries in the faction list into a ring of pacts and advanced the economy alone. It excludes regular campaign revenue, war, diplomacy, succession and general AI planning. Do not infer 25-year campaign balance from that run.

The two-year campaign shows sparse deliveries, particularly in year two. Before release, check dormant routes, loan exposure and shortages across multiple starting realms, difficulties and longer campaigns. A positive treasury can include borrowed money.

## Delegated merchants and emergency grain

The table above describes the earlier build. In the revised build, use Economy → Trade to delegate a foreign route. Merchants review stalled shipments every three months and can switch ports and cargo within the same pair of realms. Embargoes and blockades still stop deliveries. Grain relief is automatic across controlled internal borders before consumption, keeping a local reserve with donors.

Using the same 24-month campaign, deliveries rose from 6 to 42 and persistent shortages fell from 6 to 4. Three realms still had negative cash and one was undefended. Median cash went from 83 to 81 gold. The isolated 60-month market test recorded 7,667 deliveries versus 1,576 at the same checkpoint previously. These are single runs, with no claim of long-term balance.
