// A pair shares interaction timing, never sentiment. In old saves the sole
// opinion was reciprocal. Freeze that value on the first directional write.
const key=(a,b)=>a<b?a+'|'+b:b+'|'+a;
const bound=n=>Math.max(-100,Math.min(100,n));
export const opinionKind=n=>n>=50?'friend':n<=-50?'rival':'acquaintance';
const relIndexCache=new WeakMap();
function getRelIndex(rels){
 let idx=relIndexCache.get(rels);
 if(!idx){
  idx=new Map();
  for(const x of Object.values(rels)){
   if(!x)continue;
   if(x.a){let a=idx.get(x.a);if(!a){a=[];idx.set(x.a,a);}a.push(x);}
   if(x.b&&x.b!==x.a){let b=idx.get(x.b);if(!b){b=[];idx.set(x.b,b);}b.push(x);}
  }
  // Small or partially loaded courts may receive legacy rows directly.
  // Avoid memoizing an empty or incomplete index before they are populated.
  if(idx.size>=32)relIndexCache.set(rels,idx);
 }
 return idx;
}
export function invalidateOpinionIndex(g){
 const rels=g?.chronicles?.relationships;
 if(rels)relIndexCache.delete(rels);
}

export function relationshipRecord(g,a,b){
 const rows=g.chronicles.relationships??={};
 const k=key(a,b);
 let row=rows[k];
 if(!row){
  row=rows[k]={a,b,opinion:0,reverseOpinion:0,kind:'acquaintance',last:-120};
  const idx=relIndexCache.get(rows);
  if(idx){
   let la=idx.get(a);if(!la){la=[];idx.set(a,la);}la.push(row);
   if(b!==a){let lb=idx.get(b);if(!lb){lb=[];idx.set(b,lb);}lb.push(row);}
  }
 }
 if(!row.a&&!row.b){row.a=a;row.b=b;relIndexCache.delete(rows);}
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
 const rels=g.chronicles?.relationships;
 if(!rels)return [];
 const rows=getRelIndex(rels).get(id);
 if(!rows||!rows.length)return [];
 const out=[];
 for(let i=0;i<rows.length;i++){
  const x=rows[i];
  if(x.a!==id&&x.b!==id)continue;
  const other=x.a===id?x.b:x.a,opinion=opinionFrom(x,id),reverseOpinion=opinionFrom(x,other);
  out.push({...x,a:id,b:other,other,opinion,reverseOpinion,kind:opinionKind(opinion),reverseKind:opinionKind(reverseOpinion)});
 }
 return out;
}
