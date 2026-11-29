// Hard rulers compare two consecutive quarterly decisions and stress-test their
// cash and food over the next year. Orders carry estimates, never mutate saves.
const QUARTER = 3;
const RESERVE_MONTHS = 12;
const INVESTMENT_MONTHS = 36;

function project(state, order) {
 const next = {
  ...state,
  gold: state.gold - order.gold,
  food: state.food - (order.food || 0),
  goldFlow: state.goldFlow + order.goldFlow,
  foodFlow: state.foodFlow + order.foodFlow,
  capability: Math.max(0, state.capability - order.capability)
 };
 const delay = Math.min(RESERVE_MONTHS, order.delay || 0);
 const debitGold = (order.goldFlow < 0 ? order.goldFlow : 0) * delay;
 const debitFood = (order.foodFlow < 0 ? order.foodFlow : 0) * delay;
 const lowestCash = Math.min(next.gold, next.gold + state.goldFlow * delay + debitGold,
  next.gold + state.goldFlow * delay + next.goldFlow * (RESERVE_MONTHS - delay));
 const lowestFood = Math.min(next.food, next.food + state.foodFlow * delay + debitFood,
  next.food + state.foodFlow * delay + next.foodFlow * (RESERVE_MONTHS - delay));
 const beforeCash = Math.min(state.gold, state.gold + state.goldFlow * RESERVE_MONTHS);
 const beforeFood = Math.min(state.food, state.food + state.foodFlow * RESERVE_MONTHS);
 const famineBeforeNextOrder=state.foodFlow<0&&state.food+state.foodFlow*(QUARTER+1)<0;
 if(famineBeforeNextOrder&&lowestFood<=beforeFood)return null;
 const buildsResilience = (lowestFood >= beforeFood && order.foodFlow > 0) ||
   (lowestCash >= beforeCash && order.goldFlow > 0);
 if (next.gold < state.reserve ||
     (lowestCash < 0 && lowestCash < beforeCash) ||
     (lowestFood < 0 && lowestFood < beforeFood)) return null;
 if (order.capability > 0 && !buildsResilience && (lowestCash < 45 || lowestFood < 12)) return null;
 // Food already filling the granaries has low marginal value. Food that buys
 // time to survive a deficit can beat an otherwise profitable market.
 const shortage = Math.max(0, 150 - beforeFood);
 const foodCredit = Math.min(240, Math.max(0, lowestFood - beforeFood), shortage) * 1.8 +
   order.foodFlow * Math.min(8, shortage / 20);
 const militaryCredit = Math.min(state.capability, order.capability) * state.militaryValue;
 const incomeCredit = order.goldFlow * (INVESTMENT_MONTHS - delay);
 const score = incomeCredit + militaryCredit + foodCredit + (order.strategicValue || 0) - order.gold;
 next.gold += state.goldFlow * Math.min(delay, QUARTER) + next.goldFlow * Math.max(0, QUARTER - delay);
 next.food += state.foodFlow * Math.min(delay, QUARTER) + next.foodFlow * Math.max(0, QUARTER - delay);
 // A project still under construction cannot fund a purchase next quarter.
 if (delay > QUARTER) {
  next.goldFlow = state.goldFlow;
  next.foodFlow = state.foodFlow;
 }
 return {next, score};
}

export function chooseCompetitiveOrder(state, orders) {
 const available = orders.flatMap(order => {
  const projection = project(state, order);
  return projection ? [{order, ...projection}] : [];
 }).sort((a, b) => b.score - a.score || a.order.id.localeCompare(b.order.id)).slice(0, 8);
 let best = null;
 const saved={...state,gold:state.gold+state.goldFlow*QUARTER,food:state.food+state.foodFlow*QUARTER};
 let bestScore = 0;
 if(saved.gold>=0&&saved.food>=0){
  for(const option of orders){
   const future=project(saved,option);
   if(future)bestScore=Math.max(bestScore,future.score*.78);
  }
 }
 for (const {order, next, score} of available) {
  let followup = 0;
  for (const option of orders) {
   if (option.id === order.id) continue;
   const candidate = project(next, option);
   if (candidate) followup = Math.max(followup, candidate.score);
  }
  const value = score + followup * .42;
  // A valuable follow-up alone does not justify a bad opening purchase.
  if (value > bestScore && score > 0) {
   best = order;
   bestScore = value;
  }
 }
 return best;
}
