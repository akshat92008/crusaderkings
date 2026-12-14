// A pair shares interaction timing, never sentiment. In old saves the sole
// opinion was reciprocal. Freeze that value on the first directional write.
const key=(a,b)=>[a,b].sort().join('|');
const bound=n=>Math.max(-100,Math.min(100,n));
export const opinionKind=n=>n>=50?'friend':n<=-50?'rival':'acquaintance';

export function relationshipRecord(g,a,b){
 const rows=g.chronicles.relationships??={};
 const row=rows[key(a,b)]??={a,b,opinion:0,reverseOpinion:0,kind:'acquaintance',last:-120};
 if(!row.a&&!row.b){row.a=a;row.b=b;}
 return row;
}

export function opinionFrom(row,observer){
 if(!row)return 0;
 if(!row.a&&!row.b)return row.opinion??0;
 if(row.a===observer)return row.opinion??0;
 if(row.b===observer)return row.reverseOpinion??row.opinion??0;
 return 0;
}

export function personalOpinion(g,observer,subject){
 if(!observer||!subject||observer===subject)return 0;
 return opinionFrom(g.chronicles?.relationships?.[key(observer,subject)],observer);
}

export function changeOpinion(g,observer,subject,delta){
 if(!Number.isFinite(delta)||!observer||!subject||observer===subject||
    !g.politics?.people?.[observer]?.alive||!g.politics.people[subject]?.alive||!g.chronicles)return false;
 const row=relationshipRecord(g,observer,subject);
 row.reverseOpinion??=row.opinion??0;
 if(row.a===observer){
  row.opinion=bound((row.opinion??0)+delta);
  row.kind=opinionKind(row.opinion);
 }else if(row.b===observer)row.reverseOpinion=bound(row.reverseOpinion+delta);
 else return false;
 return true;
}

export function changeMutualOpinion(g,a,b,delta){
 return changeOpinion(g,a,b,delta)&&changeOpinion(g,b,a,delta);
}

// Oriented copies for consumers. Persisted rows always retain their original order.
export function opinionsOf(g,id){
 if(!id)return [];
 return Object.values(g.chronicles?.relationships||{}).filter(x=>x.a===id||x.b===id).map(x=>{
  const other=x.a===id?x.b:x.a,opinion=opinionFrom(x,id),reverseOpinion=opinionFrom(x,other);
  return {...x,a:id,b:other,other,opinion,reverseOpinion,kind:opinionKind(opinion),reverseKind:opinionKind(reverseOpinion)};
 });
}
