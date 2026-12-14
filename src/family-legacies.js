// Only the injured house remembers the wrong. Personal grievances have their
// own lifetime and remain separate even when the houses agree to make peace.
const key=(a,b)=>JSON.stringify([a,b]);
export function rememberWrong(g,p,q,reason,severity){
 if(!p.house||!q.house||p.house===q.house||severity<45)return;
 const rows=g.agency.feuds??={},k=key(p.house,q.house);
 const previous=feudStrength(g,p,q);
 rows[k]={injured:p.house,against:q.house,from:p.name,by:q.name,reason,
  turn:g.turn,strength:Math.min(80,Math.round(severity*.75+previous*.5))};
}
export function remaining(g,row){
 return row?Math.max(0,row.strength-Math.floor((g.turn-row.turn)/12)*2):0;
}
export function feudStrength(g,p,q){
 if(!g.agency?.feuds||!p?.house||!q?.house||p.house===q.house)return 0;
 return remaining(g,g.agency.feuds[key(p.house,q.house)]);
}
export function pruneFeuds(g){
 const rows=g.agency?.feuds||{};
 for(const [k,f] of Object.entries(rows))if(!remaining(g,f))delete rows[k];
}
export function courtFeuds(g,ruler){
 const houses=new Map();
 for(const p of Object.values(g.politics.people)){
  if(!p.alive||p.realm!==ruler.realm||p.age<18||g.feudal?.prisoners?.[p.id]?.status==='held')continue;
  const old=houses.get(p.house);
  if(!old||p.age>old.age)houses.set(p.house,p);
 }
 const out=[];
 for(const [k,f] of Object.entries(g.agency?.feuds||{})){
  const strength=remaining(g,f),speaker=houses.get(f.injured);
  if(!strength||!speaker||!houses.has(f.against))continue;
  const cost=40+strength*2;
  const story=f.injured+' holds '+f.against+' responsible for '+f.reason+' ('+f.from+' and '+f.by+'). Political support −'+Math.ceil(strength/8)+'.';
  const choices=[];
  if(f.against===ruler.house){
   choices.push(['settle-house-'+speaker.id+'-'+f.turn,'Pay '+cost+' gold to '+speaker.name+' to settle the family claim',cost,()=>{
    speaker.wealth=(speaker.wealth||0)+cost;
    delete g.agency.feuds[k];
    return ruler.name+' paid '+speaker.name+' '+cost+' gold to settle the dispute over '+f.reason+'. Personal grievances remain.';
   }]);
  }
  if(f.against!==ruler.house&&f.injured!==ruler.house){
   const respondent=houses.get(f.against);
   choices.push(['settle-house-'+speaker.id+'-'+respondent.id+'-'+f.turn,'Mediate for '+cost+' gold',cost,()=>{
    speaker.wealth=(speaker.wealth||0)+cost;
    delete g.agency.feuds[k];
    return ruler.name+' mediated between '+f.injured+' and '+f.against+' over '+f.reason+'.';
   }]);
  }
  out.push({story,choices});
 }
 return out;
}

const mastery=p=>Object.values(p.skills||{}).reduce((n,v)=>n+v,0);
const ambitions={
 'seek influence':['gain influence',p=>p.influence||0,12],
 'accumulate wealth':['build a reserve',p=>p.wealth||0,60],
 'develop ability':['master a skill',mastery,1],
 'build friendships':['secure a household pact',()=>0,1],
 'secure household':['build a reserve',p=>p.wealth||0,40]
};

// A setback reduces progress, never the original objective. Review at the
// actor's normal decision date, before selecting this season's action.
export function reviewAmbition(g,p,x,motive){
 let a=x.ambition;
 if(a?.ended!=null){
  if(g.turn-a.ended<12)return;
  delete x.ambition;
  a=null;
 }
 if(!a){
  if(motive==='seek influence'&&p.influence>88)motive='build friendships';
  if(motive==='develop ability'&&!Object.values(p.skills||{}).some(v=>v<5))motive='secure household';
  const spec=ambitions[motive];
  if(!spec||motive==='build friendships'&&x.compact)return;
  const [label,value,required]=spec;
  a=x.ambition={motive,label,baseline:value(p),required,started:g.turn,progress:0};
 }
 const value=ambitions[a.motive][1];
 a.progress=a.motive==='build friendships'?Number(Boolean(x.compact)):Math.max(0,value(p)-a.baseline);
 if(a.progress>=a.required||g.turn-a.started>=60){
  a.ended=g.turn;
  a.fulfilled=a.progress>=a.required;
  if(a.fulfilled)p.prestige=(p.prestige||0)+5;
  return p.name+(a.fulfilled?' fulfilled the ambition to ':' abandoned the ambition to ')+a.label+'.';
 }
 x.agenda=a.motive;
}
