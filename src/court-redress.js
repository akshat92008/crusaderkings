import {recordGrievance,recordLifeEvent} from './character-agency.js';
import {personalOpinion,changeOpinion} from './chronicle-systems.js';

function resident(g,id) {
  const p=g.politics.people[id];
  return p?.alive && p.realm===g.player && p.age>=18 && g.feudal?.prisoners?.[id]?.status!=='held' ? p : null;
}

function estates(g,p) {
  return Object.values(g.politics.holdings).filter(h=>h.realm===g.player && h.lord===p.id);
}

function loyalty(g,p,delta) {
  for (const h of estates(g,p)) h.loyalty=Math.max(0,Math.min(100,h.loyalty+delta));
}

function relatives(p) {
  return new Set([p.spouse,...(p.spouses||[]),...(p.children||[]),...(p.parents||[])].filter(Boolean));
}

// A marriage can connect adversaries directly or give them a shared mediator.
function bridge(g,a,b) {
  const left=relatives(a), right=relatives(b);
  if (left.has(b.id)||right.has(a.id)) return 'their family ties';
  for (const id of left) if (right.has(id) && resident(g,id)) return g.politics.people[id].name;
}

function parties(g,s,c) {
  const a=resident(g,c.claimant), b=resident(g,c.target);
  if (!a || !b || a.id===s.ruler) return;
  const grievance=a.grievances?.find(x=>x.against===b.id && x.reason===c.reason && x.turn===c.since);
  if (grievance) return {a,b,grievance};
}

function close(g,row,message) {
  row.history.unshift(g.year+' · '+message);
  row.history.length=Math.min(10,row.history.length);
  delete row.active;
  row.next=g.turn+24;
  return message;
}

function resolve(g,s,row,kind) {
  const c=row.active;
  const {a,b,grievance}=parties(g,s,c);
  const ruler=g.politics.people[s.ruler];
  const origin=a.name+' against '+b.name+' ('+c.reason+')';
  let result;
  if (kind==='compensate' || kind==='mediate') {
    // Resolve only this claim. Other offences and the history of the relationship survive.
    a.grievances=a.grievances.filter(x=>x!==grievance);
    const bond=g.agency?.people?.[a.id]?.bonds?.[b.id];
    if (bond) bond.grievance=Math.max(0,bond.grievance-grievance.severity);
    if (kind==='compensate') a.wealth=(a.wealth||0)+c.price;
    changeOpinion(g,a.id,b.id,kind==='mediate'?40:20);
    if(kind==='mediate')changeOpinion(g,b.id,a.id,40);
    if (b.id!==s.ruler) changeOpinion(g,a.id,s.ruler,15);
    loyalty(g,a,10);
    result=kind==='mediate'?'a family settlement':'restitution of '+c.price+' gold';
  } else {
    const ignored=kind==='expire';
    const loss=ignored?8:15;
    loyalty(g,a,-loss);
    changeOpinion(g,a.id,s.ruler,-loss*2);
    if (!ignored) {
      recordGrievance(g,a.id,s.ruler,'denied redress',45);
      if (b.id!==s.ruler) {
        changeOpinion(g,b.id,s.ruler,25);
        loyalty(g,b,10);
      }
    }
    result=ignored?'the crown remained silent':ruler.name+' refused redress';
  }
  const msg=origin+' — '+result+'.';
  recordLifeEvent(g,a,'redress',b,msg);
  recordLifeEvent(g,b,'redress',a,msg);
  return close(g,row,msg);
}

export function advanceRedress(g,s) {
  const ledger=(g.redress ??= {});
  const row=(ledger[g.player] ??= {history:[],next:g.turn+12,heard:[]});
  if (row.active) {
    const c=row.active;
    if (!parties(g,s,c)) return close(g,row,c.names+' — the original claim no longer stands.');
    if (g.turn>=c.deadline) return resolve(g,s,row,'expire');
    if (c.ruler!==s.ruler) {
      c.ruler=s.ruler;
      return c.names+' — the new ruler inherits the hearing.';
    }
    return;
  }
  if (g.turn<row.next) return;
  row.next=g.turn+6;
  let best;
  for (const a of Object.values(g.politics.people)) {
    if (!a.grievances?.length || a.id===s.ruler || !resident(g,a.id)) continue;
    for (const gr of a.grievances) {
      const b=resident(g,gr.against);
      if (!b || b.id===a.id || gr.reason==='denied redress' || gr.severity<(gr.permanent?30:45)) continue;
      const key=JSON.stringify([a.id,b.id,gr.reason,gr.turn]);
      if (row.heard.includes(key)) continue;
      const score=gr.severity+Math.min(20,estates(g,a).length*10)-personalOpinion(g,a.id,b.id)/5;
      if (!best || score>best.score) best={a,b,gr,key,score};
    }
  }
  if (!best) return;
  const {a,b,gr,key}=best;
  row.heard.unshift(key);
  row.heard.length=Math.min(96,row.heard.length);
  const names=a.name+' against '+b.name;
  row.active={claimant:a.id,target:b.id,reason:gr.reason,since:gr.turn,names,ruler:s.ruler,
    opened:g.turn,deadline:g.turn+12,price:Math.ceil(30+gr.severity)};
  return names+' — '+gr.reason+'. The court has one year to hear the claim.';
}

export function redressHearing(g,s) {
  const row=g.redress?.[g.player], c=row?.active;
  if (!c || c.deadline<=g.turn) return;
  const pair=parties(g,s,c);
  if (!pair) return;
  const {a,b,grievance}=pair;
  const mediator=bridge(g,a,b);
  const token='redress-'+c.opened+'-';
  const choice=(kind,label,cost)=>[token+kind,label,cost,()=>resolve(g,s,row,kind)];
  const choices=[choice('compensate','Pay '+c.price+' gold to '+a.name+' · settle claim, estate loyalty +10',c.price)];
  if (mediator) choices.push(choice('mediate','Accept family mediation · settle claim, mutual opinion +40, estate loyalty +10',0));
  choices.push(choice('deny','Refuse · '+a.name+' loses 15 estate loyalty and gains a grievance against you'+
    (b.id===s.ruler?'':', '+b.name+' gains 10 estate loyalty'),0));
  return {title:'A plea for redress',story:c.names+' · '+c.reason+'. '+a.name+' controls '+estates(g,a).length+
    ' estates. '+(grievance.permanent?'This grievance can pass to an estate heir. ':'')+
    (mediator?'A settlement is possible through '+mediator+'. ':'')+
    'Silence costs 8 estate loyalty and 16 opinion in '+(c.deadline-g.turn)+' months.',choices};
}
