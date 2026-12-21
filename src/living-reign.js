import {backsLeader} from './estate-blocs.js';
import {pendingVassalPetitions,petitionTerms,resolveVassalPetition,estateGuarantees} from './vassal-courts.js';
import {houseAccount,houseAlliance} from './house-strategy.js';
import {claimantSupport} from './claimant-support.js';
import {courtFeuds} from './family-legacies.js';
import {activeCompact} from './household-plans.js';
import {advancePledges,seekPledge,pledgeView} from './estate-pledges.js';
import {advanceRedress,redressHearing} from './court-redress.js';
import {recordGrievance,recordLifeEvent} from './character-agency.js';
import {changeOpinion, changeMutualOpinion, personalOpinion} from './chronicle-systems.js';
import {successionCandidates} from './succession-systems.js';
import {humanControlsRealm} from './player-career.js';

const clamp = value => Math.max(-100, Math.min(100, value));
const has = (person, ...traits) => traits.some(t => person?.traits?.includes(t));
const refuse = msg => ({ok:false, msg});

export function scruple(person, kind) {
  if (kind === 'discredit' && has(person, 'pious', 'zealous', 'devoted'))
    return refuse(person.name + ' refuses to spread slander on grounds of faith. Investigate instead.');
}

export function highGroundObjection(g, world, forces, from, to) {
  const elevation = id => {
    const terrain = world.provinces.find(p => p.id === id)?.terrain;
    if (/mountain/i.test(terrain)) return 2;
    return /hill|highland/i.test(terrain) ? 1 : 0;
  };
  if (elevation(to) <= elevation(from)) return;
  for (const army of forces) {
    const leader = g.politics.people[g.military?.armies?.[army.id]?.commander];
    if (leader?.alive && has(leader, 'coward', 'craven'))
      return refuse(leader.name + ' refuses an uphill assault. Replace the commander or approach from higher ground.');
  }
}

function officer(g, role, realm = g.player) {
  const court = g.politics.realms[realm];
  const person = g.politics.people[court?.council?.[role]];
  if (person?.alive && person.id !== court.ruler) return person;
}

function regard(g, role, realm = g.player) {
  const person = officer(g, role, realm);
  return person ? personalOpinion(g, person.id, g.politics.realms[realm].ruler) : 0;
}

export function trustedSpy(g, realm) {
  return regard(g, 'spymaster', realm) >= 50;
}

export function leakedOrders(g, attacker, defender) {
  const leak = g.livingReign?.leak;
  return defender === g.player && leak?.enemy === attacker && leak.until > g.turn &&
    g.livingReign.ruler === g.politics.realms[defender]?.ruler;
}

function remember(g, state, message) {
  const ruler = g.politics.people[state.ruler];
  const text = ruler.name + ' · ' + message;
  state.memories.unshift(g.year + ' · ' + message);
  state.memories.length = Math.min(12, state.memories.length);
  g.chronicles.history.unshift({realm:g.player,turn:g.turn,message:text});
  g.chronicles.history.length = Math.min(240,g.chronicles.history.length);
  g.log.unshift({date:g.year + ' · Court', text});
  g.log.length = Math.min(30, g.log.length);
}

function mood(g, key, delta) {
  const bloc = g.causalPolitics.realms[g.player].blocs[key];
  bloc.approval = clamp(bloc.approval + delta);
}

function inheritTrait(person, trait, opposite) {
  person.traits = (person.traits || []).filter(t => t !== opposite && t !== trait);
  if (trait === 'brave') person.traits = person.traits.filter(t => !['craven','cautious'].includes(t));
  person.traits.push(trait);
}

function courtHeir(g) {
  const candidate = g.politics.people[g.politics.realms[g.player].heir];
  return candidate?.alive ? candidate : successionCandidates(g,g.player)[0];
}

// Unsettled obligations belong to the realm and can outlive the ruler who made them.
function leaveObligation(g, subject, ruler, kind) {
  const obligations = (g.courtObligations ??= []);
  obligations.push({realm:g.player, subject:subject.id, ruler:ruler.id, kind, due:g.turn+48});
  if (obligations.length > 48) obligations.shift();
}

function obligationPetition(g, ruler) {
  const obligation = g.courtObligations?.find(row => row.realm === g.player && !row.resolved &&
    row.due <= g.turn && g.politics.people[row.subject]?.alive &&
    g.politics.people[row.subject].realm === g.player);
  if (!obligation) return;
  const subject = g.politics.people[obligation.subject];
  const patron = g.politics.people[obligation.ruler]?.name || 'the former ruler';
  const sameReign = ruler.id === obligation.ruler;
  const favorable = obligation.kind === 'sponsor';
  const close = (settlement, opinion, approval) => {
    obligation.resolved = settlement;
    if (settlement==='deny') recordGrievance(g,subject.id,ruler.id,'broken court promise',50);
    changeOpinion(g,subject.id,ruler.id,opinion);
    mood(g,'nobility',approval);
    recordLifeEvent(g,subject,'court-obligation',ruler,
      ruler.name + (settlement === 'honor' ? ' settled the obligation to ' : ' rejected the petition of ') + subject.name + '.');
  };
  return {
    title:favorable ? 'A patron remembered' : 'The insult returns',
    story:subject.name + (favorable
      ? ' offers to bring their household into your service in return for a pension. '
      : ' has rallied their household and demands a public settlement. ') +
      (sameReign ? 'The petition recalls your decision four years ago.' : 'They trace the dispute back to ' + patron + '’s reign.') + ' The household will withdraw its petition a year after it was first presented.',
    choices:[
      ['honor-obligation','Settle publicly · 120 gold, opinion +45, nobles −8',120,()=>close('honor',45,-8)],
      ['deny-obligation','Reject the petition · opinion −35, nobles +8',0,()=>close('deny',-35,8)]
    ]
  };
}

function faithVocabulary(g) {
  const f = g.factions?.[g.player];
  const r = String(f?.faith || g.civic?.realms?.[g.player]?.faith || f?.religion || f?.civicProfile?.[2] || '').toLowerCase();
  if (/islam|sunni|shia|ibadi/.test(r)) return { elders: 'ulama scholars', estate: 'ulama', vow: 'a solemn endowment', hospice: 'a caravanserai and hospice', hall: 'the Divan', lords: 'beys' };
  if (/hindu/.test(r)) return { elders: 'temple brahmins', estate: 'priesthood', vow: 'a temple grant', hospice: 'a dharamshala', hall: 'the sabha', lords: 'nayakas' };
  if (/buddh|theravada|tibetan|kami/.test(r)) return { elders: 'monastic abbots', estate: 'sangha', vow: 'a monastic vow', hospice: 'a pilgrim hospice', hall: 'the court', lords: 'lords' };
  if (/chinese|confucian|vietnamese/.test(r)) return { elders: 'court scholars', estate: 'mandarins', vow: 'a rite of harmony', hospice: 'a grain hospice', hall: 'the Secretariat', lords: 'officials' };
  if (/christian|latin|eastern|orthodox|ethiopian/.test(r)) return { elders: 'senior bishops', estate: 'clergy', vow: 'a public vow', hospice: 'a pilgrim hospice', hall: 'the council', lords: 'lords' };
  return { elders: 'court elders', estate: 'elders', vow: 'a public vow', hospice: 'a pilgrim hospice', hall: 'the council', lords: 'lords' };
}

function petition(g, state) {
  const ruler = g.politics.people[state.ruler];
  const years = Math.floor((g.turn - state.start) / 12);
  const chief = officer(g, 'chancellor');
  const guardCost = has(ruler,'coward','craven','cautious') ? 90 : 0;
  const faithCost = has(ruler,'cynical','greedy') ? 90 : 0;
  const fv = faithVocabulary(g);
  const obligation = obligationPetition(g,ruler);
  if (obligation) return obligation;
  if (!state.oath) return {
    title:'The first seal', story:'Your captains want the first audience. The '+fv.elders+' have already taken their seats.',
    choices:[
      ['guard','Stand with the captains · Brave, army +15, '+fv.estate+' −8' + (guardCost ? ' · 90 gold to secure the captains’ backing' : ''),guardCost,() => {
        state.oath = 'guard'; inheritTrait(ruler,'brave','coward');
        mood(g,'military',15); mood(g,'clergy',-8);
      }],
      ['faith','Take '+fv.vow+' · Devoted, '+fv.estate+' +15, army −8, refuse slander' + (faithCost ? ' · 90 gold in alms' : ''),faithCost,() => {
        state.oath = 'faith'; inheritTrait(ruler,'devoted','cynical');
        mood(g,'clergy',15); mood(g,'military',-8);
      }]
    ]
  };
  if (chief && !state.patron && years >= 2) {
    const daughter = chief.children?.map(id => g.politics.people[id]).find(p => p?.alive && p.sex === 'female');
    const kin = daughter ? 'daughter ' + daughter.name : 'protégé';
    return {
      title:'A place at your table', story:chief.name + ' asks you to sponsor their ' + kin + ' at court. The nobles insist the seat is theirs to fill.',
      choices:[
        ['sponsor','Sponsor the appointment · 90 gold, chancellor +40, nobles −10',90,() => {
          state.patron = chief.id; changeOpinion(g,chief.id,ruler.id,40);
          leaveObligation(g,daughter ?? chief,ruler,'sponsor'); mood(g,'nobility',-10);
        }],
        ['snub','Dismiss the petition in public · chancellor −60, nobles +12',0,() => {
          state.patron = chief.id; changeOpinion(g,chief.id,ruler.id,-60);
          leaveObligation(g,daughter ?? chief,ruler,'snub'); mood(g,'nobility',12);
        }]
      ]
    };
  }
  if (!state.work && years >= 8) return {
    title:'The price of a promise', story:state.oath === 'guard'
      ? 'Veterans who stood beside you now sleep outside the city gates. Their petition bears your first seal.'
      : 'The elders bring your first vow back to court. They ask for a hospice along the pilgrim road.',
    choices:[
      ['build','Commission the quarter · 240 gold, Architect, guilds +20, merchants +10',240,() => {
        state.work = 'quarter'; inheritTrait(ruler,'architect'); mood(g,'guilds',20); mood(g,'merchants',10);
      }],
      ['vault','Lock the vault · Greedy, merchants −12, private skimming begins',0,() => {
        state.work = 'vault'; inheritTrait(ruler,'greedy','generous'); mood(g,'merchants',-12);
      }]
    ]
  };
  const heir = g.politics.people[state.restless];
  if (heir?.alive && courtHeir(g)?.id === heir.id && !state.settlement && !state.legacy) {
    return {
      title:'An empty chair beside the throne',
      story:heir.name + ' has begun receiving petitions in a private hall. The lords now ask whose signature they should honour.',
      choices:[
        ['seat','Give the heir a seat · 120 gold, heir +35, pressure −3',120,() => {
          state.settlement = 'seat';
          changeOpinion(g,heir.id,ruler.id,35);
        }],
        ['ban','Close the hall · heir −40, army +15, nobles −10',0,() => {
          state.settlement = 'ban';
          changeOpinion(g,heir.id,ruler.id,-40);
          mood(g,'military',15);
          mood(g,'nobility',-10);
        }]
      ]
    };
  }
  if (!state.legacy && state.work && years >= 16 && (ruler.age >= 55 || years >= 30)) return {
    title:'A second seal', story:(state.work === 'quarter' ? 'The quarter you built now hosts' : 'The families you turned away now fund') +
      ' clandestine meetings about the next reign. A guard brings you a list of names.',
    choices:[
      ['watch','Put the houses under watch · Paranoid, nobles −18, army +12',0,() => {
        state.legacy = 'watch'; inheritTrait(ruler,'paranoid','trusting'); mood(g,'nobility',-18); mood(g,'military',12);
      }],
      ['share','Share the seal · 180 gold, Generous, nobles +20, ease succession pressure',180,() => {
        state.legacy = 'share'; inheritTrait(ruler,'generous','greedy'); mood(g,'nobility',20);
      }]
    ]
  };
}

export function advanceReign(g, restoring = false) {
  if (!humanControlsRealm(g,g.player)) return;
  const court = g.politics.realms[g.player];
  const ruler = g.politics.people[court?.ruler];
  if (!ruler?.alive) return;
  if (g.livingReign?.ruler !== ruler.id || g.livingReign.realm !== g.player) {
    const chapter = g.reignChapters?.active?.[g.player];
    const start = chapter?.rulerId === ruler.id ? chapter.startTurn ?? g.turn : g.turn;
    g.livingReign = {realm:g.player,ruler:ruler.id,start,memories:[],pressure:0,skim:0};
  }
  const state = g.livingReign;
  if (state.last === g.turn) return;
  state.last = g.turn;
  if (restoring) return;
  const elapsed = g.turn - state.start;
  const treasury = g.factions[g.player];
  if (elapsed && elapsed % 3 === 0) {
    const steward = officer(g,'steward');
    const thief = [steward,ruler].find(p => has(p,'greedy'));
    if (thief && treasury.treasury >= 20) {
      const amount = Math.min(45,Math.floor(treasury.treasury / 20));
      treasury.treasury -= amount;
      thief.wealth = (thief.wealth || 0) + amount;
      state.skim += amount;
      if (!state.thief || elapsed % 12 === 0) remember(g,state,thief.name + ' diverted ' + amount + ' gold into private accounts.');
      state.thief = thief.name;
    }
    const chief = officer(g,'chancellor');
    if (chief && regard(g,'chancellor') <= -50 && !(state.leak?.until > g.turn)) {
      const war = Object.values(g.conflict?.wars || {}).find(w => w.status === 'active' && [w.attacker,w.defender].includes(g.player));
      if (war) {
        const enemy = war.attacker === g.player ? war.defender : war.attacker;
        state.leak = {enemy,until:g.turn+12};
        remember(g,state,chief.name + ' sent sealed orders to ' + (g.factions[enemy]?.name || enemy) + '. Enemy plot success +15 points for one year.');
      }
    }
  }
  if (elapsed && elapsed % 12 === 0 && (elapsed >= 240 || ruler.age >= 60)) {
    const heir = courtHeir(g);
    if (state.restless !== heir?.id) delete state.settlement;
    state.restless = heir?.age >= 18 ? heir.id : null;
    const ambitious = Object.values(g.politics.holdings).filter(h => {
      const lord = g.politics.people[h.lord];
      return h.realm === g.player && lord?.alive && lord.id !== ruler.id && has(lord,'ambitious');
    });
    for (const holding of ambitious) holding.loyalty = Math.max(0,holding.loyalty-3);
    const restless = heir?.age >= 18;
    state.pressure = Math.max(1,5 + Math.min(6,Math.floor(elapsed/120)) + (restless ? 3 : 0)
      + Math.min(3,ambitious.length) - (state.settlement === 'seat' ? 3 : 0)
      + (ruler.age >= 65 ? 2 : 0) - (state.legacy === 'share' ? 5 : 0));
    mood(g,'nobility',-state.pressure);
    if (restless) changeOpinion(g,heir.id,ruler.id,-Math.ceil(state.pressure/3));
    const discontent = g.causalPolitics.realms[g.player].blocs.nobility.approval < -25;
    if (discontent) treasury.legitimacy = Math.max(0,treasury.legitimacy-2);
    remember(g,state,(restless ? heir.name + ' gathers supporters' : 'The nobles debate succession') +
      ' · nobles −' + state.pressure + (ambitious.length ? ', ambitious holdings −3 loyalty' : '') + (discontent ? ', legitimacy −2' : ''));
  }
  for (const row of g.courtObligations || []) {
    if (row.realm !== g.player || row.resolved || row.due + 12 > g.turn) continue;
    const subject = g.politics.people[row.subject];
    row.resolved = 'lapsed';
    if (!subject?.alive || subject.realm !== g.player) continue;
    const loss = row.kind === 'snub' ? 25 : 15;
    changeOpinion(g,subject.id,ruler.id,-loss);
    mood(g,'nobility',-5);
    remember(g,state,subject.name + ' withdrew their petition after a year of silence · opinion −' + loss + ', nobles −5.');
  }
  const pledgeNotice=advancePledges(g,state);
  if(pledgeNotice) remember(g,state,pledgeNotice);
  else if(elapsed>=12 && elapsed%6===0){
    const offer=seekPledge(g,state);
    if(offer)remember(g,state,offer);
  }
  advanceRivalry(g,state);
  const notice=advanceRedress(g,state);
  if (notice) remember(g,state,notice);
  const pending = petition(g,state);
  if (pending && pending.title !== state.announced) {
    state.announced = pending.title;
    remember(g,state,pending.title + ' — a decision awaits in Court.');
  }
}

function audiences(g,state) {
  const options = [];
  for (const role of ['chancellor','spymaster','steward','marshal','scholar']) {
    const person = officer(g,role);
    if (!person) continue;
    const value = regard(g,role);
    options.push({role,person,value,choices:[
      ['favor','Grant a pension · 75 gold, opinion +30',75,() => {
        changeOpinion(g,person.id,state.ruler,30);
        mood(g,'nobility',-4);
      }],
      ['rebuke','Public rebuke · opinion −35, nobles +6',0,() => {
        changeOpinion(g,person.id,state.ruler,-35);
        mood(g,'nobility',6);
      }]
    ]});
  }
  return options;
}

export function innerCourtAction(g,kind,subject,token) {
  const s = g.livingReign;
  if (!s || !humanControlsRealm(g,g.player) || s.realm !== g.player ||
      s.ruler !== g.politics.realms[g.player].ruler || token !== s.ruler)
    return refuse('This audience has ended.');
  if(kind?.startsWith('petition/')){
    const [,choice,id,price]=kind.split('/');
    const request=pendingVassalPetitions(g,g.player).find(x=>x.id===id);
    if(!request||subject)return refuse('This petition is closed.');
    if(choice==='separate'&&price!==petitionTerms(g,request).swing?.id)return refuse('This backer has changed sides.');
    if(choice==='compromise'&&Number(price)!==petitionTerms(g,request).price)return refuse('The terms changed. Review the new offer.');
    return resolveVassalPetition(g,g.player,id,choice);
  }
  const meeting = audiences(g,s).find(row => row.person.id === subject);
  const event = kind?.startsWith('settle-house-') ?
    courtFeuds(g,g.politics.people[s.ruler]).find(f=>f.choices.some(c=>c[0]===kind)) :
    kind?.startsWith('pledge-') ? pledgeView(g,s) : kind?.startsWith('redress-') ? redressHearing(g,s) : kind?.startsWith('grant-') ? hearing(g,s) : petition(g,s);
  if (subject && (!meeting || s.nextAudience > g.turn)) return refuse('Audience unavailable.');
  const choice = (subject ? meeting : event)?.choices.find(row => row[0] === kind);
  if (!choice) return refuse('This petition has already changed.');
  const [,label,cost,apply] = choice;
  const f = g.factions[g.player];
  if (f.treasury < cost && cost > 0) return refuse('Insufficient gold.');
  f.treasury -= cost;
  const outcome=apply();
  if (subject) s.nextAudience = g.turn + 12;
  const msg = typeof outcome==='string' ? outcome : (subject ? meeting.person.name : event.title) + ' · ' + label;
  recordLifeEvent(g,g.politics.people[s.ruler],'court-decision',subject,msg);
  if (subject) recordLifeEvent(g,meeting.person,'court-audience',s.ruler,msg);
  remember(g,s,msg);
  return {ok:true,msg};
}

export function reignPanel(g,esc) {
  const s = g.livingReign;
  if (!s || !humanControlsRealm(g,g.player) || s.realm !== g.player ||
      s.ruler !== g.politics.realms[g.player].ruler) return '';
  const ruler = g.politics.people[s.ruler];
  const pending = petition(g,s);
  const pledge=pledgeView(g,s);
  const pledges=g.estatePledges?.[g.player]?.history;
  const plea=redressHearing(g,s);
  const records=g.redress?.[g.player]?.history;
  const grant = hearing(g,s);
  const ledger = g.grantLedger?.[g.player];
  const buttons = (choices,subject='') => choices.map(([kind,label,cost]) =>
    '<button class="rowbtn" data-action="inner-court" data-type="'+kind+'" data-id="'+esc(subject)+
    '" data-ruler="'+esc(s.ruler)+'" '+(cost > 0 && g.factions[g.player].treasury < cost ? 'disabled' : '')+'>'+esc(label)+'</button>').join('');
  const blocs=claimantSupport(g,s.realm,Object.entries(g.politics.holdings)).map(v=>{
    const reasons=Object.entries(v.factors).filter(([,n])=>n).map(([k,n])=>k+' '+(n>0?'+':'')+n);
    return g.politics.people[v.lord].name+' would back '+g.politics.people[v.claimant].name+' with '+v.members.length+' estate(s) · '+reasons.join(', ');
  });
  const present=new Set(Object.values(g.politics.people).filter(p=>p.alive&&p.realm===s.realm).map(p=>p.house));
  const budgets=[...present].map(h=>houseAccount(g,h)).filter(Boolean).sort((a,b)=>b.gold-a.gold);
  const alliances=Object.values(g.housePolitics?.bonds||{}).filter(b=>b.houses.some(h=>present.has(h))&&houseAlliance(g,{house:b.houses[0]},{house:b.houses[1]}));
  const networks=[];
  for(const bloc of Object.values(g.vassalCourts?.blocs||{})){
    const leader=g.politics.people[bloc.leader];
    if(bloc.realm!==s.realm||!leader?.alive)continue;
    const allies=bloc.members.map(id=>g.politics.people[id]).filter(p=>p&&backsLeader(g,p,leader));
    if(!allies.length)continue;
    networks.push(leader.name+' · '+bloc.kind+' petition · '+(bloc.until-g.turn)+' months left. Backed by '+allies.map(p=>p.name).join(', ')+'.');
  }
  const requests=pendingVassalPetitions(g,g.player).map(x=>{
    const lord=g.politics.people[x.person],terms=petitionTerms(g,x);
    const actions=[
      ['petition/compromise/'+x.id+'/'+terms.price,'Settle for '+terms.price+' gold',terms.price],
      ['petition/reject/'+x.id,'Refuse',0]
    ];
    if(terms.available)actions.unshift(['petition/accept/'+x.id,terms.grant,terms.cost]);
    if(terms.swing)actions.push(['petition/separate/'+x.id+'/'+terms.swing.id,'Grant '+terms.swing.name+' 40 gold to withdraw · petitioner opinion of them −15',40]);
    return '<h4>'+esc(lord.name+' · '+terms.demand)+'</h4><p>'+esc(x.province+' · '+Math.max(0,x.deadline-g.turn)+' months left. '+terms.summary)+'</p>'+(terms.factionRisk?'<p class="smallnote dossier-fallout-note"><b>If refused:</b> '+esc(terms.factionRisk)+'</p>':'')+buttons(actions);
  });
  const guarantees=estateGuarantees(g,g.player).map(d=>'<p>'+esc(d.signer+' pledged '+d.province+' '+d.kind+
    (d.kind==='tax'?' at most ':' at least ')+d.level+' · '+(d.until-g.turn)+' months left')+'</p>');
  const compacts=[],plans=[],ambitions=[],feuds=courtFeuds(g,ruler);
  for(const [id,x] of Object.entries(g.agency?.people||{})){
    const p=g.politics.people[id];
    if(!p?.alive||p.realm!==g.player)continue;
    const a=x.ambition;
    if(a){
      const status=a.ended==null?Math.min(a.progress,a.required)+'/'+a.required+' · '+Math.max(0,60-g.turn+a.started)+' months left':a.fulfilled?'fulfilled':'abandoned';
      ambitions.push(p.name+' · '+a.label+' · '+status);
    }
    const partner=x.compact?.partner;
    if(partner&&id<partner&&activeCompact(g,id,partner)){
      compacts.push(p.name+' and '+g.politics.people[partner].name+' · '+(x.compact.until-g.turn)+' months left');
    }
    if(x.intention&&g.turn-x.intention.reviewed<6){
      plans.push(p.name+' · '+x.intention.reason);
    }
  }
  const waiting = s.nextAudience > g.turn;
  const opBadge = (lbl, n) => '<span class="ic-op '+(n>=15?'pos':n<=-15?'neg':'neu')+'" title="'+esc(lbl)+'">'+(n>0?'+':'')+n+'</span>';
  const roleShort = {chancellor:'Chancellor',marshal:'Marshal',steward:'Steward',spymaster:'Spymaster',scholar:'Scholar'};
  const members = audiences(g,s).map(({role,person,value,choices}) => {
    const mine = personalOpinion(g,s.ruler,person.id);
    const traits = (person.traits||[]).slice(0,3).map(t=>'<span class="ic-trait">'+esc(t)+'</span>').join('');
    return '<details class="ic-councilor"><summary><span class="ic-c-name"><b>'+esc(person.name)+'</b><small>'+esc(roleShort[role]||role)+'</small></span><span class="ic-c-ops"><small>Them</small>'+opBadge('Their opinion of you',value)+'<small>You</small>'+opBadge('Your opinion of them',mine)+'</span></summary>'+
      '<div class="ic-c-body">'+(traits?'<div class="ic-traits">'+traits+'</div>':'')+
      (g.agency?.people?.[person.id]?.agenda ? '<p class="smallnote">Agenda · '+esc(g.agency.people[person.id].agenda)+'</p>' : '')+
      (waiting ? '<p class="smallnote">Next audience available in '+(s.nextAudience-g.turn)+' months.</p>' : buttons(choices,person.id))+
      '</div></details>';
  }).join('');
  const moods = Object.entries(g.causalPolitics.realms[g.player].blocs).map(([name,b]) =>
    '<div>'+esc(name)+' <meter min="-100" max="100" low="-25" high="25" optimum="80" value="'+b.approval+'"></meter> '+Math.round(b.approval)+'</div>').join('');
  return '<section class="card"><div class="label">THE INNER COURT</div><h3>'+esc(ruler.name)+' · Year '+
    (1+Math.floor((g.turn-s.start)/12))+'</h3><p>'+esc((ruler.traits||[]).join(' · '))+'</p>'+
    (scruple(ruler,'discredit') ? '<p>Faith forbids slander.</p>' : '')+
    (networks.length?'<details><summary>Political blocs</summary><p>Backers give their leader 12 extra points in elections and 15 when weighing rival claims. A feud can end support early.</p>'+networks.map(text=>'<p>'+esc(text)+'</p>').join('')+'</details>':'')+
    requests.join('')+
    (guarantees.length?'<details><summary>Estate guarantees</summary>'+guarantees.join('')+'<p>Breaking a guarantee costs 20 loyalty and 30 opinion and starts a family dispute.</p></details>':'')+
    (pledge ? '<h3>'+esc(pledge.title)+'</h3><p>'+esc(pledge.story)+'</p>'+buttons(pledge.choices) : '')+
    (pledges?.length ? '<details><summary>Estate pledges</summary>'+pledges.map(t=>'<p>'+esc(t)+'</p>').join('')+'</details>' : '')+
    (pending ? '<h3>'+esc(pending.title)+'</h3><p>'+esc(pending.story)+'</p>'+buttons(pending.choices) : '')+
    (plea ? '<h3>'+esc(plea.title)+'</h3><p>'+esc(plea.story)+'</p>'+buttons(plea.choices) : '')+
    (records?.length ? '<details><summary>Judgments and appeals</summary>'+records.map(t=>'<p>'+esc(t)+'</p>').join('')+'</details>' : '')+
    (grant ? '<h3>'+esc(grant.title)+'</h3><p>'+esc(grant.story)+'</p>'+buttons(grant.choices) :
      ledger?.active?.patron ? '<p>Outstanding grant · '+esc(ledger.active.pair.map(b=>g.politics.people[b.id]?.name).join(' over '))+' · review in '+(ledger.active.due-g.turn)+' months or sooner upon war or succession.</p>' : '')+
    (ledger?.history.length ? '<details><summary>Past grants</summary>'+ledger.history.map(t=>'<p>'+esc(t)+'</p>').join('')+'</details>' : '')+
    (compacts.length?'<h4>Household compacts</h4><p>Allies gain 6 political support with each other. Serious grievances can break their agreement.</p>'+compacts.map(t=>'<p>'+esc(t)+'</p>').join(''):'')+
    (budgets.length?'<details><summary>Family funds and ambitions</summary><p>Families review their goals each year. Contributions come from personal wealth above 90 gold. Each allied house gains 4 political support and 12 points when choosing a claimant.</p>'+
     alliances.map(b=>'<p>'+esc(b.houses.join(' and ')+' · '+b.couple.join(' married ')+' · '+(b.until-g.turn)+' months left')+'</p>').join('')+
     budgets.map(h=>'<details><summary>'+esc(h.name+' · '+h.gold+' gold · '+h.goal)+'</summary>'+h.entries.map(e=>'<p>'+esc('Month '+e.turn+' · '+e.reason+' ('+(e.amount>0?'+':'')+e.amount+' gold)')+'</p>').join('')+'</details>').join('')+'</details>':'')+
    (blocs.length?'<details><summary>Support for rival claimants</summary><p>Projected support before war. Positive scores favour a challenge. Each lord backs only their highest-scoring claimant.</p>'+blocs.map(t=>'<p>'+esc(t)+'</p>').join('')+'</details>':'')+
    (feuds.length?'<h4>Family disputes</h4><p>Resentment fades by two points a year. Settlements leave personal grievances intact.</p>'+feuds.map(f=>'<p>'+esc(f.story)+'</p>'+buttons(f.choices)).join(''):'')+
    (ambitions.length?'<details><summary>Long-term ambitions</summary>'+ambitions.map(t=>'<p>'+esc(t)+'</p>').join('')+'</details>':'')+
    (plans.length?'<details><summary>Recent household priorities</summary>'+plans.map(t=>'<p>'+esc(t)+'</p>').join('')+'</details>':'')+
    '<h4>Private audiences</h4><p class="smallnote">'+(waiting ? 'Next audience in '+(s.nextAudience-g.turn)+' months.' :
      'One audience per year. Pensions also cost 4 noble approval.')+'</p>'+members+
    '<details class="ic-rules-note"><summary>Court modifiers &amp; rules</summary><p class="smallnote">At +50 your spymaster checks for plots monthly. At −50 your chancellor leaks orders during war. Greedy stewards or rulers take 5% quarterly, up to 45 gold.</p></details>'+
    (s.skim ? '<p>Diverted this reign · '+s.skim+' gold</p>' : '')+
    '<h4>Approval</h4>'+moods+
    '<p class="smallnote">After 20 years or age 60, succession pressure erodes noble support annually. Below −25 approval you lose 2 legitimacy each year.'+
    (s.pressure ? ' Last pressure · −'+s.pressure : '')+'</p>'+
    '<details><summary>Memories of this reign</summary>'+s.memories.map(t => '<p>'+esc(t)+'</p>').join('')+'</details></section>';
}

// Keep a realm's unsettled business across ruler changes. No callbacks enter the save.
const bids = {
  marshal:['military','pay the widows of the levy'],
  steward:['merchants','reopen the river warehouses'],
  scholar:['clergy','house novices displaced by fire'],
  chancellor:['nobility','redeem the estates of indebted families'],
  spymaster:['guilds','protect the printers who exposed a forgery']
};

function closeCase(g,s,row,msg) {
  row.history.unshift(g.year+' · '+g.politics.people[s.ruler].name+' · '+msg);
  row.history.length=Math.min(8,row.history.length);
  remember(g,s,msg);
  delete row.active;
  row.next=g.turn+48;
}

function advanceRivalry(g,s) {
  const ledger=(g.grantLedger ??= {});
  const row=(ledger[g.player] ??= {cycle:0,next:g.turn+6,history:[]});
  const people=g.politics.people;
  if (!row.active && g.turn>=row.next) {
    const candidates=[];
    for (const role of Object.keys(bids)) {
      const p=officer(g,role);
      if (!p || p.realm!==g.player || candidates.some(x=>x.id===p.id)) continue;
      let h=(g.courtSeed ?? 1450) ^ Math.imul(row.cycle+1,2654435761);
      for (const ch of g.player+role+p.id) h=Math.imul(h ^ ch.charCodeAt(0),16777619);
      const support=g.causalPolitics.realms[g.player].blocs[bids[role][0]].approval;
      const score=(h>>>0)/4294967296*60-support/4+regard(g,role)/5+
        (has(p,'ambitious','greedy')?15:0);
      candidates.push({role,id:p.id,score});
    }
    const [a,b]=candidates.sort((x,y)=>y.score-x.score);
    if (!b) { row.next=g.turn+12; return; }
    row.active={pair:[a,b],serial:++row.cycle,deadline:g.turn+12};
    remember(g,s,people[a.id].name+' and '+people[b.id].name+' seek the same grant. Decide in Court within a year.');
  }
  const c=row.active;
  if (!c) return;
  for (const bid of c.pair) {
    const p=people[bid.id];
    if (p?.alive && p.realm===g.player && p.id!==s.ruler) continue;
    const kin=p?.children?.map(id=>people[id]).find(k=>k?.alive && k.realm===g.player &&
      k.age>=16 && k.id!==s.ruler && !c.pair.some(other=>other.id===k.id));
    if (!kin) {
      closeCase(g,s,row,(p?.name || 'A petitioner')+' left the dispute without a local successor. The case is closed.');
      return;
    }
    remember(g,s,kin.name+' took up the petition of '+p.name+'.');
    bid.predecessor=p.name;
    bid.id=kin.id;
  }
  const [a,b]=c.pair.map(x=>people[x.id]);
  if (c.patron && !c.crisis) {
    const war=Object.values(g.conflict?.wars || {}).some(w=>w.status==='active' && [w.attacker,w.defender].includes(g.player));
    if (s.ruler!==c.patron) c.crisis='succession';
    else if (war) c.crisis='war';
    else if (g.turn>=c.due) c.crisis=has(b,'deceitful','ambitious','greedy') ||
      personalOpinion(g,b.id,s.ruler)<=-40 ? 'scandal' : 'peace';
    if (c.crisis) {
      c.deadline=g.turn+12;
      remember(g,s,b.name+' reopened the grant awarded to '+a.name+'. Decide in Court within a year.');
    }
  } else if (g.turn>=c.deadline) {
    if (!c.patron) {
      for (const p of [a,b]) changeOpinion(g,p.id,s.ruler,-15);
      closeCase(g,s,row,a.name+' and '+b.name+' withdrew their bids. Both lost 15 opinion of the crown.');
    } else {
      const bloc=bids[c.pair[1].role][0];
      mood(g,bloc,-12);
      changeOpinion(g,b.id,s.ruler,-20);
      closeCase(g,s,row,b.name+' rallied the '+bloc+' against '+a.name+' after the crown stayed silent. Approval −12, opinion −20.');
    }
  }
}

function hearing(g,s) {
  const row=g.grantLedger?.[g.player], c=row?.active;
  if (!c) return;
  const people=g.politics.people;
  const [a,b]=c.pair.map(x=>people[x.id]);
  if (![a,b].every(p=>p?.alive && p.realm===g.player && p.id!==s.ruler)) return;
  const token='grant-'+c.serial+'-'+a.id+'-'+b.id+'-';
  const name=i=>people[c.pair[i].id].name+(c.pair[i].predecessor?' (for '+c.pair[i].predecessor+')':'');
  const time=' Decide within '+(c.deadline-g.turn)+' months.';
  if (!c.patron) return {
    title:'Two seals, one purse',
    story:c.pair.map((bid,i)=>name(i)+' wants to '+bids[bid.role][1]+'.').join(' ')+
      ' A sole award costs 80 gold. The winner gains 30 opinion, the loser loses 30 and their mutual opinion falls by 40. Silence costs 15 opinion with both.'+time,
    choices:[...c.pair.map(({id,role},i)=>[token+i,'Back '+people[id].name+' · '+bids[role][0]+' +12',80,()=>{
      if (i) c.pair.reverse();
      c.patron=s.ruler;
      c.due=g.turn+36;
      changeOpinion(g,id,s.ruler,30);
      changeOpinion(g,c.pair[1].id,s.ruler,-30);
      changeMutualOpinion(g,a.id,b.id,-40);
      mood(g,bids[role][0],12);
      recordLifeEvent(g,people[c.pair[1].id],'court-grant',people[id],people[id].name+' won the grant over '+people[c.pair[1].id].name+'.');
    }]),[token+'share','Fund both · 170 gold, mutual opinion +25',170,()=>{
      changeMutualOpinion(g,a.id,b.id,25);
      closeCase(g,s,row,a.name+' and '+b.name+' shared the grant.');
    }]]
  };
  if (!c.crisis) return;
  const first=bids[c.pair[0].role][0], second=bids[c.pair[1].role][0];
  const stories={
    succession:'At the accession, '+name(1)+' challenges the grant sealed by '+(people[c.patron]?.name || 'the former court')+'.',
    war:name(1)+' offers emergency funds if you revoke the grant.',
    scandal:name(1)+' circulates a second set of accounts alleging fraud.',
    peace:name(1)+' brings a compromise signed by both households.'
  };
  const refund=c.crisis==='war'?65:30;
  const cost=c.crisis==='peace'?25:110;
  return {
    title:'The disputed seal',
    story:stories[c.crisis]+' '+name(0)+' holds the grant to '+bids[c.pair[0].role][1]+'. Silence costs 12 '+second+' approval and 20 opinion with '+b.name+'.'+time,
    choices:[
      [token+'uphold','Uphold · '+a.name+' +25, '+b.name+' −25, '+first+' +8 · loser may seek redress',0,()=>{
        changeOpinion(g,a.id,s.ruler,25); changeOpinion(g,b.id,s.ruler,-25); mood(g,first,8);
        recordGrievance(g,b.id,a.id,'disputed grant',c.crisis==='scandal'?60:45);
        closeCase(g,s,row,a.name+' kept the seal against '+b.name+' ('+c.crisis+').');
      }],
      [token+'revoke','Revoke · +'+refund+' gold, '+a.name+' −45, '+b.name+' +35, '+first+' −15 · grievance against crown',0,()=>{
        g.factions[g.player].treasury+=refund;
        changeOpinion(g,a.id,s.ruler,-45); changeOpinion(g,b.id,s.ruler,35); mood(g,first,-15);
        recordGrievance(g,a.id,s.ruler,'revoked grant',50);
        closeCase(g,s,row,b.name+' overturned the award to '+a.name+' ('+c.crisis+').');
      }],
      [token+'reconcile','Broker peace · mutual opinion +60, '+second+' +10 · '+cost+' gold',cost,()=>{
        changeMutualOpinion(g,a.id,b.id,60); mood(g,second,10);
        closeCase(g,s,row,a.name+' and '+b.name+' reconciled after the '+c.crisis+' hearing.');
      }]
    ]
  };
}
