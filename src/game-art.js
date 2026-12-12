import {chronicleArt} from './ui/chronicle-art-data.js';

// Visually reviewed 4×4 icon sheets. Browser-safe sprite coordinates, no game-state mutation.
export const ICON_SHEETS={
  "personality": "Strategy_game_trait_icon_sheet_807567b6.jpg",
  "traits": "Character_trait_icon_sheet_fe2300f5.jpg",
  "skills": "Medieval_strategy_game_skill_icons_c1080878.jpg",
  "council": "Medieval_political_office_icon_s…_7042e0b0.jpg",
  "government": "Create_historical_strategy_game_…_7e8a58fa.jpg",
  "resources": "Medieval_strategy_game_icon_sheet_8967b69f.jpg"
};
export const ICON_NAMES={
  "personality": [
    "brave",
    "craven",
    "ambitious",
    "content",
    "honest",
    "deceitful",
    "generous",
    "greedy",
    "compassionate",
    "sadistic",
    "just",
    "arbitrary",
    "patient",
    "impatient",
    "diligent",
    "lazy"
  ],
  "traits": [
    "intelligent",
    "genius",
    "slow",
    "strong",
    "weak",
    "healthy",
    "sickly",
    "beautiful",
    "charismatic",
    "shy",
    "sociable",
    "paranoid",
    "zealous",
    "cynical",
    "temperate",
    "gluttonous"
  ],
  "skills": [
    "diplomacy",
    "martial",
    "stewardship",
    "intrigue",
    "learning",
    "prowess",
    "strategy",
    "administration",
    "scholarship",
    "medicine",
    "theology",
    "commerce",
    "leadership",
    "engineering",
    "seduction",
    "espionage"
  ],
  "council": [
    "monarch",
    "chancellor",
    "marshal",
    "steward",
    "spymaster",
    "religious adviser",
    "court physician",
    "regent",
    "commander",
    "governor",
    "treasurer",
    "royal tutor",
    "royal architect",
    "ambassador",
    "judge",
    "court musician"
  ],
  "government": [
    "feudal monarchy",
    "imperial government",
    "merchant republic",
    "tribal confederation",
    "nomadic khanate",
    "sultanate",
    "theocratic government",
    "bureaucratic monarchy",
    "infantry",
    "archers",
    "light cavalry",
    "heavy cavalry",
    "war elephants",
    "levy soldiers",
    "elite professional troops",
    "army commander"
  ],
  "resources": [
    "gold",
    "prestige",
    "piety",
    "legitimacy",
    "renown",
    "influence",
    "population",
    "manpower",
    "food supplies",
    "trade",
    "development",
    "stability",
    "unrest",
    "military morale",
    "authority",
    "diplomatic relations"
  ]
};

const SVG_GLYPHS={
  // Council & Quick-Nav offices
  'monarch':'<path d="M3 18h18l-1-10-4.5 4L12 5l-3.5 7L4 8l-1 10z"/><path d="M5 20h14"/>',
  'chancellor':'<path d="M4 5h16v11H7l-3 3V5z"/><path d="M8 9h8M8 12.5h5"/>',
  'marshal':'<path d="M14.5 4.5 19.5 9.5M5 19l6-6m2.5-6.5 4 4-9.5 9.5H4v-4L13.5 6.5z"/><path d="M15 4l5 5"/>',
  'steward':'<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9.5 9.5c0-1 1.1-1.7 2.5-1.7s2.5.7 2.5 1.7-1.1 1.7-2.5 2c-1.4.3-2.5 1-2.5 2s1.1 1.7 2.5 1.7 2.5-.7 2.5-1.7"/>',
  'spymaster':'<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.7"/>',
  'religious adviser':'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 7h7M9 11h7"/>',
  'court physician':'<path d="M12 4v16M4 12h16"/><circle cx="12" cy="12" r="9"/>',
  'regent':'<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/><path d="M9.5 11.5h5M12 9v5"/>',
  'commander':'<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/><path d="M9 12l2 2 4-4"/>',
  'governor':'<path d="M3 20h18M5 20V9l7-5 7 5v11"/><path d="M9 20v-6h6v6"/>',
  'treasurer':'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/>',
  'royal tutor':'<path d="M2 8l10-5 10 5-10 5-10-5z"/><path d="M6 10.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5"/>',
  'royal architect':'<path d="M3 20h18M6 20V8h4v12M14 20V5h4v15M10 12h4"/>',
  'ambassador':'<path d="M4 4v16M4 5h12l-2 4 2 4H4"/>',
  'judge':'<path d="M12 4v16M6 20h12M5 8h14M6 8l-2 5h4l-2-5zm12 0-2 5h4l-2-5z"/>',
  'court musician':'<path d="M9 18V5l10-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  // Resources
  'gold':'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 7.5v9"/>',
  'prestige':'<path d="M12 3l2.6 5.4 6 .8-4.3 4.2 1 6L12 16.6 6.7 19.4l1-6-4.3-4.2 6-.8L12 3z"/>',
  'piety':'<path d="M12 3v18M6 9h12"/><circle cx="12" cy="9" r="2"/>',
  'legitimacy':'<path d="M4 18h16l-1.5-9-4 3.5L12 6l-2.5 6.5-4-3.5L4 18z"/><path d="M6 20h12"/>',
  'renown':'<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z"/>',
  'influence':'<circle cx="12" cy="12" r="3"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>',
  'population':'<circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="16.5" cy="9" r="2.2"/><path d="M15.5 19a4.5 4.5 0 0 1 5-4.4"/>',
  'manpower':'<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/><path d="M9 9l6 6M15 9l-6 6"/>',
  'food supplies':'<path d="M12 20V6"/><path d="M12 14c-3.5 0-6-2.5-6-6 3.5 0 6 2.5 6 6zm0-3c3.5 0 6-2.5 6-6-3.5 0-6 2.5-6 6z"/>',
  'trade':'<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
  'development':'<path d="M3 20h18M5 20v-7h4v7M10 20V8h4v12M15 20V4h4v16"/>',
  'stability':'<path d="M12 4v15M6 19h12M4 8h16M7 8l-2 5h4L7 8zm10 0-2 5h4l-2-5z"/>',
  'unrest':'<path d="M12 3c2 3.5 5 5.5 5 10a5 5 0 1 1-10 0c0-2.5 1.2-4.8 3-6.5.2 2 1.2 3 2 3.5-.4-2.5-.3-5 0-7z"/>',
  'military morale':'<path d="M5 20V4h11l-2.2 4L16 12H5"/>',
  'authority':'<path d="M12 3v18M8 7l4-4 4 4M7 17h10"/>',
  'diplomatic relations':'<path d="M4 12h4l2-2 4 4 2-2h4"/><path d="M7 15l2 2 3-1 3 1 2-2"/>',
  // Skills & Government & Personality fallback glyphs
  'diplomacy':'<path d="M4 6h16v9H8l-4 4V6z"/><path d="M8 10h8"/>',
  'martial':'<path d="M6 18L18 6M13 6h5v5M5 13l6 6"/>',
  'stewardship':'<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 9h8M8 13h5"/>',
  'intrigue':'<path d="M12 4l6 8-6 8-6-8 6-8z"/><circle cx="12" cy="12" r="2"/>',
  'learning':'<path d="M4 5h7a3 3 0 0 1 3 3v11a2 2 0 0 0-2-2H4V5zm16 0h-7a3 3 0 0 0-3 3v11a2 2 0 0 1 2-2h8V5z"/>',
  'prowess':'<path d="M12 3l6 4v5c0 4-2.5 7-6 9-3.5-2-6-5-6-9V7l6-4z"/>',
  'brave':'<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/>',
  'ambitious':'<path d="M12 3l3 6 6 1-4.5 4.2L18 20l-6-3.2L6 20l1.5-5.8L3 10l6-1 3-6z"/>',
  'just':'<path d="M12 4v16M5 9h14M7 9l-2 5h4L7 9zm10 0-2 5h4l-2-5z"/>',
  'diligent':'<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
  'generous':'<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  'default':'<path d="M12 4l2.4 5.2L20 10l-4 4 1 5.6L12 17l-5 2.6 1-5.6-4-4 5.6-.8L12 4z"/>'
};

export function iconSpec(group,name){
  const key=String(name||'').toLowerCase().trim().replace(/_/g,' ');
  const resolved=key==='scholar'&&group==='council'?'religious adviser':key==='grain'&&group==='resources'?'food supplies':key;
  const i=ICON_NAMES[group]?.indexOf(resolved)??-1;
  if(i<0)return null;
  if(ICON_SHEETS[group]){
    return {type:'sprite',path:'assets/icons/'+encodeURIComponent(ICON_SHEETS[group]),x:(i%4)*100/3,y:Math.floor(i/4)*100/3};
  }
  return {type:'svg',key:resolved,glyph:SVG_GLYPHS[resolved]||SVG_GLYPHS.default};
}
export function artIcon(group,name){
  const a=iconSpec(group,name);
  if(!a)return '';
  if(a.type==='sprite'){
    return '<span class="game-art-icon" aria-hidden="true" style="background-image:url(\''+a.path+'\');background-position:'+a.x+'% '+a.y+'%"></span>';
  }
  return '<span class="game-art-icon game-art-svg" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+a.glyph+'</svg></span>';
}
export function traitIcon(name){return artIcon('traits',name)||artIcon('personality',name);}
export function setupMenuVideo(doc=document){const screen=doc.getElementById('start-screen'),video=doc.getElementById('menu-video');if(!screen||!video)return;const preference=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');const sync=()=>{if(screen.hidden||doc.hidden||preference?.matches){video.pause();return;}video.play()?.catch(()=>{});};new MutationObserver(sync).observe(screen,{attributes:true,attributeFilter:['hidden']});doc.addEventListener('visibilitychange',sync);preference?.addEventListener?.('change',sync);sync();}

// Reviewed, cropped WebP assets. Every path below is verified on disk.
const artRoot='assets/game-art/';
const realmSheets={"europe":"england france castile portugal aragon burgundy imperial poland muscovy novgorod scotland brittany kalmar genoa venice cyprus","africa_asia":"ottomans mamluks timurids qara horde morocco ethiopia mali songhai kongo kilwa zayyanid oirats chagatai","eastern":"vijayanagara bahmani delhi bengal gujarat ming joseon ashikaga ayutthaya dai-viet majapahit malacca tibet lanxang sunda","americas":"mexica maya pueblo haudenosaunee inca muisca tupi mapuche maori fiji aboriginal"};
const groups={"western":"england france castile portugal aragon burgundy imperial scotland brittany kalmar genoa venice papacy ireland norway naples","eastern":"poland muscovy novgorod cyprus livonia perm byzantium serbia wallachia moldavia georgia trebizond","steppe":"horde oirats chagatai nogai sibir kazakh","ottoman":"ottomans mamluks morocco zayyanid karaman rasulids oman bahrain najd hafsids fezzan","persian":"timurids qara aq-qoyunlu persia safavids shirvan khorasan","southindia":"vijayanagara bahmani mysore madurai keladi ceylon kandy travancore kochi bijapur golconda","northindia":"delhi bengal gujarat orissa gondwana multan assam malwa jaunpur mewar marwar sindh ahmednagar khandesh kashmir","ming":"ming tibet taiwan jurchen manchu","japan":"ashikaga joseon hosokawa oda uesugi shimazu date takeda otomo","southeast":"ayutthaya dai-viet majapahit malacca lanxang sunda hanthawaddy shan khmer brunei","eastafrica":"ethiopia kilwa makuria darfur ajuran mutapa sotho merina","westafrica":"mali songhai kongo tuareg bornu hausa mossi benin luba kuba","mesoamerica":"mexica maya pueblo haudenosaunee tarascan arawak cahokia lakota","andean":"inca muisca tupi mapuche chimu chibcha aymara"};
const realmIndex=Object.fromEntries(Object.entries(realmSheets).flatMap(([group,list])=>list.split(' ').map((id,i)=>[id,[group,i]])));
const regionIndex=Object.fromEntries(Object.entries(groups).flatMap(([group,list])=>list.split(' ').map(id=>[id,group])));
const fallbackRegionForRealm={ireland:'western',norway:'western',livonia:'eastern',papacy:'western',karaman:'ottoman','aq-qoyunlu':'persian',rasulids:'ottoman',oman:'ottoman',bahrain:'ottoman',najd:'ottoman',nogai:'steppe',sibir:'steppe',kazakh:'steppe',perm:'eastern',buryatia:'steppe',yakutia:'steppe',kamchatka:'steppe',jurchen:'ming',ceylon:'southindia',orissa:'southindia',gondwana:'northindia',multan:'northindia',assam:'northindia',hanthawaddy:'southeast',shan:'southeast',khmer:'southeast',brunei:'southeast',tondo:'southeast',sulu:'southeast',tidore:'southeast',papua:'southeast',taiwan:'ming',kanak:'southeast',hafsids:'ottoman',fezzan:'ottoman',tuareg:'westafrica',makuria:'eastafrica',darfur:'eastafrica',bornu:'westafrica',hausa:'westafrica',mossi:'westafrica',benin:'westafrica',luba:'westafrica',kuba:'westafrica',mutapa:'eastafrica',sotho:'eastafrica',khoisan:'eastafrica',ajuran:'eastafrica',merina:'eastafrica',chimu:'andean',chibcha:'andean',aymara:'andean',arawak:'mesoamerica',marajo:'mesoamerica',guarani:'andean',tehuelche:'andean',taino:'mesoamerica',tarascan:'mesoamerica',cahokia:'mesoamerica',lakota:'mesoamerica',cree:'mesoamerica',dene:'steppe',inuit:'steppe',salish:'mesoamerica',california:'mesoamerica',hawaii:'southeast'};
export const realmArtRegion=id=>regionIndex[id]||fallbackRegionForRealm[id]||null;
const getRegion=realmArtRegion;
const tile=(type,group,i)=>artRoot+type+'/'+group+'-'+String(i).padStart(2,'0')+'.webp';
function hashArt(s){let h=2166136261;for(const c of String(s||''))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
export function realmArt(id){const a=realmIndex[id];if(a)return tile('realms',...a);const r=fallbackRegionForRealm[id];if(!r)return tile('realms','europe',hashArt(id||'realm')%16);const sheet=['western','eastern'].includes(r)?'europe':['ottoman','persian','steppe','eastafrica','westafrica'].includes(r)?'africa_asia':['northindia','southindia','ming','japan','southeast'].includes(r)?'eastern':'americas';return tile('realms',sheet,hashArt(id)%16);}
const SPRITE_CULTURE_BY_REGION={western:'europe_west',eastern:'europe_east',ottoman:'ottoman',persian:'persian',southindia:'southindia',northindia:'northindia',ming:'ming',japan:'japan',southeast:'southeast',steppe:'steppe',eastafrica:'eastafrica',westafrica:'africa',mesoamerica:'mesoamerica',andean:'andean'};
const REGIONAL_ARMIES={
 bahmani:'deccan',bijapur:'deccan',golconda:'deccan',ahmednagar:'deccan',
 joseon:'joseon',byzantium:'byzantium',trebizond:'byzantium',
 maori:'pacific',fiji:'pacific',hawaii:'pacific',aboriginal:'australia'
};
export function spriteCultureGroup(realmId){if(Object.hasOwn(REGIONAL_ARMIES,realmId))return REGIONAL_ARMIES[realmId];const r=getRegion(realmId);return SPRITE_CULTURE_BY_REGION[r]||null;}
const RULER_PORTRAITS={
 southindia:{male:[tile('portraits','india_extra',4),tile('portraits','india_extra',5),tile('portraits','india_extra',6),tile('portraits','southindia',4),tile('portraits','india_extra',2),tile('portraits','india_extra',3),tile('portraits','southindia',0),'assets/game-art/chronicle/portraits/15-04.webp','assets/game-art/chronicle/portraits/15-00.webp'],female:[tile('portraits','southindia',12),tile('portraits','india_extra',12),tile('portraits','southindia',8),tile('portraits','india_extra',8)]},
 northindia:{male:[tile('portraits','northindia',4),tile('portraits','northindia',5),tile('portraits','india_extra',4),tile('portraits','india_extra',5),'assets/game-art/chronicle/portraits/23-04.webp','assets/game-art/chronicle/portraits/23-00.webp'],female:[tile('portraits','northindia',12),tile('portraits','northindia',8),'assets/game-art/chronicle/portraits/23-12.webp']},
 western:{male:[tile('portraits','western',4),tile('portraits','western',0),tile('portraits','western',1),'assets/game-art/chronicle/portraits/18-04.webp'],female:[tile('portraits','western',12),tile('portraits','western',8)]},
 eastern:{male:[tile('portraits','eastern',4),tile('portraits','eastern',5),tile('portraits','eastern',0)],female:[tile('portraits','eastern',12),tile('portraits','eastern',8)]},
 ottoman:{male:[tile('portraits','ottoman',4),tile('portraits','ottoman',0),'assets/game-art/chronicle/portraits/25-04.webp'],female:[tile('portraits','ottoman',12),tile('portraits','ottoman',8),'assets/game-art/chronicle/portraits/25-12.webp']},
 persian:{male:[tile('portraits','persian',4),tile('portraits','persian',0),'assets/game-art/chronicle/portraits/27-04.webp'],female:[tile('portraits','persian',12),tile('portraits','persian',8)]},
 ming:{male:[tile('portraits','ming',4),tile('portraits','ming',0),'assets/game-art/chronicle/portraits/29-00.webp','assets/game-art/chronicle/portraits/29-04.webp'],female:[tile('portraits','ming',12),tile('portraits','ming',8),'assets/game-art/chronicle/portraits/29-12.webp']},
 japan:{male:[tile('portraits','japan',4),tile('portraits','japan',6),tile('portraits','japan',5)],female:[tile('portraits','japan',12),tile('portraits','japan',8)]},
 southeast:{male:[tile('portraits','southeast',4),tile('portraits','southeast',0)],female:[tile('portraits','southeast',12),tile('portraits','southeast',8)]},
 steppe:{male:[tile('portraits','steppe',4),tile('portraits','steppe',6),tile('portraits','steppe',0)],female:[tile('portraits','steppe',12),tile('portraits','steppe',8)]},
 eastafrica:{male:[tile('portraits','eastafrica',4),tile('portraits','eastafrica',6),tile('portraits','eastafrica',0)],female:[tile('portraits','eastafrica',12),tile('portraits','eastafrica',8)]},
 westafrica:{male:[tile('portraits','westafrica',4),tile('portraits','westafrica',2),tile('portraits','westafrica',0)],female:[tile('portraits','westafrica',12),tile('portraits','westafrica',8)]}
};
const COMMANDER_PORTRAITS={
 southindia:[tile('portraits','southindia',5),tile('portraits','southindia',1),'assets/game-art/chronicle/portraits/15-05.webp','assets/game-art/chronicle/portraits/15-01.webp','assets/game-art/chronicle/portraits/16-04.webp','assets/game-art/chronicle/portraits/16-07.webp'],
 northindia:[tile('portraits','northindia',6),tile('portraits','northindia',1),'assets/game-art/chronicle/portraits/23-06.webp','assets/game-art/chronicle/portraits/24-04.webp','assets/game-art/chronicle/portraits/24-07.webp'],
 western:[tile('portraits','western',6),tile('portraits','western',2)],
 eastern:[tile('portraits','eastern',6),tile('portraits','eastern',2)],
 ottoman:[tile('portraits','ottoman',3),'assets/game-art/chronicle/portraits/25-06.webp','assets/game-art/chronicle/portraits/25-03.webp'],
 persian:[tile('portraits','persian',5),tile('portraits','persian',2),'assets/game-art/chronicle/portraits/27-07.webp','assets/game-art/chronicle/portraits/27-02.webp'],
 ming:[tile('portraits','ming',5),tile('portraits','ming',2),'assets/game-art/chronicle/portraits/29-06.webp','assets/game-art/chronicle/portraits/29-03.webp'],
 japan:[tile('portraits','japan',5),tile('portraits','japan',3),tile('portraits','japan',0)],
 southeast:[tile('portraits','southeast',5),tile('portraits','southeast',1)],
 steppe:[tile('portraits','steppe',5),tile('portraits','steppe',1)],
 eastafrica:[tile('portraits','eastafrica',5),tile('portraits','eastafrica',1)],
 westafrica:[tile('portraits','westafrica',5),tile('portraits','westafrica',1)]
};
export function portraitArt(p){if(!p)return null;const region=getRegion(p.realm);if(!region)return null;const sex=p.sex==='female'?1:p.sex==='male'?0:null;if(sex===null||!Number.isFinite(p.age))return null;const salt=hashArt((p.id||'')+'|'+(p.name||'')+'|'+(p.house||''));if(p.age<18){const children={western:[0,1],eastern:[2,3],northindia:[4,5],southindia:[4,5],ottoman:[6,7],persian:[6,7],ming:[8,9],japan:[10,9],steppe:[10,11],westafrica:[12,13],eastafrica:[12,13],southeast:[14,9],mesoamerica:[15,15],andean:[15,15]};const i=children[region]?.[sex]??(sex?1:0);return tile('portraits','children',i);}const role=String(p.role||'').toLowerCase();const isRuler=role==='landed'||p._isRuler===true;const isCommander=role==='commander'||p._isCommander===true||(/marshal|general|senapati|captain|sardar|pasha|taisho/i.test(String(p.title||''))&&!isRuler);if(isRuler&&RULER_PORTRAITS[region]){const list=sex?RULER_PORTRAITS[region].female:RULER_PORTRAITS[region].male;if(list?.length)return list[salt%list.length];}if(isCommander&&sex===0&&COMMANDER_PORTRAITS[region]?.length){const list=COMMANDER_PORTRAITS[region];return list[salt%list.length];}const row=sex*2+(p.age>=45?1:0);
 const candidates=chronicleArt.portraits[region]?.filter(([group,url])=>group===row&&!/\/portraits\/17-/.test(url));
 if(candidates?.length&&salt%4!==0)return candidates[salt%candidates.length][1];
 const chosen=region==='southindia'&&salt%2?'india_extra':region==='northindia'&&salt%3===0?'india_extra':region;return tile('portraits',chosen,row*4+salt%4);}
export function dynastyArt(p){if(!p)return null;const r=getRegion(p.realm);if(!r)return null;const g=['western','eastern'].includes(r)?'europe':['northindia','southindia'].includes(r)?'india':['ottoman','persian','steppe'].includes(r)?'persia':'global';return tile('dynasties',g,hashArt(p.house||p.id)%16);}
export function assetImage(path,cls='game-art-image'){return path?'<img class="'+cls+'" src="'+path+'" alt="" loading="lazy" decoding="async">':'';}
export function portraitImage(p){const path=portraitArt(p);if(!path)return '';const tone=hashArt(p?.id||p?.name||path)%4;const tier=p?.epithet?'rank-legend':(p?.age<18?'rank-ward':'rank-noble');const age=Number.isFinite(p?.age)?p.age:28;const ageCls=age<18?'age-youth':age<45?'age-prime':age<65?'age-mature':'age-elder';const deadCls=p?.alive===false?' is-deceased':'';return '<span class="portrait-frame portrait-tone-'+tone+' '+tier+' '+ageCls+deadCls+'">'+assetImage(path,'portrait-photo')+'</span>';}
const eventRules=[
[/funeral|mourning|grief|bereave|death of|loss of|memorial/,'mourning'],
[/wedding|marriage|betrothal|birth|newborn|heir.*educat|family/,'family'],
[/coronat|accession|succession|new reign|crown election/,'succession'],
[/prison|ransom|trial|justice|arrest|captiv/,'justice'],
[/civil war|rival claim|pretender/,'civilwar'],
[/rebell|revolt|ultimatum|faction demand/,'rebellion'],
[/mobiliz|recruit|levies|muster|campaign preparation|supply train/,'mobilization'],
[/battle|victory|defeat|retreat|wounded/,'battle'],
[/conspir|scheme|intrigue|spy|secret|betray|blackmail|intelligence/,'intrigue'],
[/pilgrim|travel|journey|caravan route|expedition/,'travel'],
[/hunt|falconry/,'hunt'],[/tournament|joust|contest/,'tournament'],
[/feast|festival|celebrat|banquet/,'festival'],
[/drought|famine|flood|plague|disease|disaster|relief/,'crisis'],
[/friend|rivalry|ambition|relationship|lifestyle/,'relationships'],
[/scholar|education|learning|manuscript|university|examination/,'learning'],
[/religion|faith|temple|sanctuary|monastery|religious/,'religion'],
[/trade|merchant|economy|commerce|market|harbor/,'trade'],
[/diploma|treaty|embassy|alliance|truce/,'diplomacy'],
[/regional|frontier|border struggle/,'regional'],
];
export function eventArt(event,realm){const text=typeof event==='string'?event:[event?.category,event?.title,event?.name,event?.id].filter(Boolean).join(' ');const kind=eventRules.find(([re])=>re.test(text.toLowerCase()))?.[1]||'council';const region=regionIndex[realm];const asian=['ming','japan','southeast'].includes(region),indian=['southindia','northindia'].includes(region);const byRegion={council:indian?2:asian?1:region==='ottoman'?3:0,regional:indian?1:region==='japan'?2:asian?3:0,mobilization:indian?1:asian?3:region==='ottoman'?2:0,trade:indian?1:region==='steppe'||region==='persian'?2:region==='westafrica'?3:0,religion:indian?1:asian?3:['ottoman','persian','steppe'].includes(region)?2:0,learning:indian?1:asian?3:region==='persian'?2:0,festival:indian?1:asian?2:region==='westafrica'?3:0};const i=Object.hasOwn(byRegion,kind)?byRegion[kind]:hashArt(text)%4;
 const variants=chronicleArt.scenes[kind];
 const realmNeutral=!region||region==='western'||region==='eastern';
 if(realmNeutral&&variants?.length&&hashArt(text)%2===0)return variants[hashArt(text+realm)%variants.length];
 return tile('events',kind,i);}
export function eventImage(event,realm){return assetImage(eventArt(event,realm),'event-illustration');}
