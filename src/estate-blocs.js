import {personalOpinion} from './opinions.js';
import {feudStrength} from './family-legacies.js';
import {humanControlsCharacter} from './player-career.js';

function willing(g,person,leader){
 return person?.alive && leader?.alive && person.realm===leader.realm &&
  person.age>=18 && !humanControlsCharacter(g,person.id) &&
  !(person.noRebelUntil>g.turn) && g.feudal?.prisoners?.[person.id]?.status!=='held' &&
  personalOpinion(g,person.id,leader.id)>=0 && !feudStrength(g,person,leader) &&
  !(person.grievances||[]).some(x=>x.against===leader.id&&x.severity>=30);
}

export function backsLeader(g,person,leader){
 const bloc=g.vassalCourts?.blocs?.[leader.id];
 return !!bloc && bloc.realm===leader.realm && bloc.until>g.turn &&
  bloc.members.includes(person.id) && willing(g,person,leader);
}

// A lord may sponsor only one leader at a time. A new signature can realign
// a court without erasing the former allies' personal opinions.
export function leaveBloc(g,id){
 for(const bloc of Object.values(g.vassalCourts?.blocs||{})){
  bloc.members=bloc.members.filter(member=>member!==id);
  if(!bloc.members.length)delete g.vassalCourts.blocs[bloc.leader];
 }
}

export function signPetition(g,x){
 if(!x.backers.length)return;
 const blocs=g.vassalCourts.blocs??={};
 const leader=g.politics.people[x.person];
 const members=x.backers.filter(id=>willing(g,g.politics.people[id],leader));
 if(!members.length)return;
 for(const id of members)leaveBloc(g,id);
 blocs[x.person]={leader:x.person,realm:x.realm,kind:x.kind,members,until:g.turn+48};
}

export function reviewBlocs(g){
 const blocs=g.vassalCourts?.blocs;
 if(!blocs||!Object.keys(blocs).length)return;
 const landed=new Set();
 for(const [id,h] of Object.entries(g.politics.holdings)){
  if(g.provinces[id]?.owner===h.realm&&g.politics.people[h.lord]?.realm===h.realm)landed.add(h.lord);
 }
 for(const bloc of Object.values(blocs)){
  const leader=g.politics.people[bloc.leader];
  if(!leader?.alive||leader.realm!==bloc.realm||bloc.until<=g.turn||
     (!landed.has(leader.id)&&g.politics.realms[bloc.realm]?.ruler!==leader.id)){
   delete blocs[bloc.leader];
   continue;
  }
  bloc.members=bloc.members.filter(id=>landed.has(id)&&willing(g,g.politics.people[id],leader));
  if(!bloc.members.length)delete blocs[bloc.leader];
 }
}
