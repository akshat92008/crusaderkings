const xy=i=>({x:400+(i%8-Math.floor(i/8))*45,y:110+(i%8+Math.floor(i/8))*23});
function farmField(x,y,rank,index){const cropKey=rank>=7?'crop_stage3':rank>=4?'crop_stage2':'crop_stage1';let q='<g transform="translate('+x+' '+y+')"><path d="M-42 0L0 -21L42 0L0 21Z" fill="'+(rank>=7?'#806537':'#8e7342')+'" stroke="#594d2b"/>';for(let i=0;i<6;i++){const offset=-30+i*10;q+='<path d="M'+offset+' '+(-15+Math.abs(offset)*.4)+'l'+(42-Math.abs(offset))+' '+((42-Math.abs(offset))*.5)+'" stroke="#cbb268" stroke-width="3" opacity=".9"/>';}q+='<image data-town-svg-extra="'+cropKey+'" x="-28" y="-18" width="56" height="32" preserveAspectRatio="xMidYMid meet" visibility="hidden"/>';if(rank>=4)q+='<path d="M-42 1L0 22L42 1" stroke="#9bb8b4" stroke-width="2" fill="none"/>';if(rank>=7)q+='<path d="M-42 0L0 -21L42 0" stroke="#b2a26a" stroke-width="2" fill="none"/>';return q+'</g>';}
function wall(x,y,dx,dy,height){return '<g><path d="M'+x+' '+y+'l'+dx+' '+dy+'v-'+height+'l'+(-dx)+' '+(-dy)+'Z" fill="#8f886d" stroke="#594e3a"/><path d="M'+x+' '+(y-height)+'l'+dx+' '+dy+'" stroke="#d2c49b" stroke-width="4"/><path d="M'+x+' '+(y-height*.5)+'l'+dx+' '+dy+'" stroke="#665a46" stroke-width="1" opacity=".65"/></g>';}
export function landscape(level,positions,farmLevel=1,culture='europe'){
 const region=['india','ottoman','east','europe'].includes(culture)?culture:'europe';
 const tier=level>=9?5:level>=7?4:level>=5?3:level>=3?2:1;
 let s='<svg class="ht-landscape ht-tier-'+tier+'" viewBox="0 0 800 520" aria-hidden="true">';
 // Natural ground remains continuous. Only reveal the buildable grid in placement mode.
 const roads=['M61 75Q215 144 400 248T754 425','M720 85Q550 169 400 248T110 398','M194 144Q280 172 400 248','M618 137Q488 186 400 248'];
 for(const d of roads){
  s+='<g fill="none" stroke-linecap="round"><path d="'+d+'" stroke="#845026" opacity=".15" stroke-width="21"/><path d="'+d+'" stroke="'+(level>=5?'#bcae8c':'#e3bd80')+'" opacity=".33" stroke-width="13"/><path d="'+d+'" stroke="#835932" opacity=".24" stroke-width="1.8" stroke-dasharray="4 7"/></g>';
 }
 // The town crossing is paved as the settlement grows.
 if(level>=3){
  s+='<polygon points="332,248 400,214 468,248 400,282" fill="#bfa67a" stroke="#94734d" stroke-width="3" opacity=".77"/>';
  for(let n=-3;n<=3;n++){
   const w=4-Math.abs(n);
   s+='<path d="M'+(400+n*15-w*8)+' '+(248+n*7+w*4)+'l'+(16*w)+' '+(-8*w)+'" stroke="#70553b" opacity=".45"/>';
  }
 }
 // Small peripheral dwellings are scenery, distinct from upgradable plots.
 const homes=[[194,144],[239,165],[575,158],[618,137],[550,370],[260,362],[125,183],[650,206],[314,427],[497,436],[220,306],[583,322]];
 for(const [x,y] of homes.slice(0,4+tier)){
  s+='<ellipse cx="'+x+'" cy="'+y+'" rx="24" ry="9" fill="#24180c" opacity=".32"/><image href="assets/capital/'+region+'-house.webp" x="'+(x-26)+'" y="'+(y-49)+'" width="52" height="54"/>';
 }
 // Tier II (lv 3-4): timber palisade stakes; Tier III+ (lv 5+): full ashlar stone curtain walls; Tier V (lv 9+): gilded parapet trim.
 if(level>=3&&level<5){for(let i=0;i<7;i++){const p=xy(i),q=xy(56+i);s+=wall(p.x-45,p.y,45,23,6)+wall(q.x-45,q.y+23,45,23,6);}}
 if(level>=5){for(let i=0;i<7;i++){const p=xy(i);s+=wall(p.x-45,p.y,45,23,level>=9?19:level>=7?16:11);const q=xy(56+i);s+=wall(q.x-45,q.y+23,45,23,level>=9?19:level>=7?16:11);}}
 if(level>=7){for(const i of [0,7,56,63]){const {x,y}=xy(i);s+='<g transform="translate('+x+' '+(y-2)+')"><path d="M-10 0L0 6L10 0V-22L0 -28L-10 -22Z" fill="#a99b7b" stroke="#66563f"/><path d="M-10 -22L0 -16L10 -22L0 -28Z" fill="'+(level>=9?'#e7cd84':'#d3c6a3')+'"/><path d="M0 -28V-43l14 4-14 5" stroke="#e4cf9c" fill="'+(level>=9?'#8e241d':'#b15540')+'"/></g>';}}
 if(positions.farm!==undefined&&farmLevel>0){const {x,y}=xy(positions.farm);s+='<g transform="translate('+x+' '+y+')"><path d="M-42 0L0 -21L42 0L0 21Z" fill="#93743b" stroke="#67512d"/>';for(let i=0;i<Math.min(10,3+farmLevel);i++)s+='<path d="M'+(-35+i*7)+' '+(-i*3.5)+'l36 18" stroke="'+(farmLevel>=7?'#eadc83':'#d4bf65')+'" stroke-width="'+(farmLevel>=4?3:2)+'" opacity=".85"/>';if(farmLevel>=4)s+='<path d="M-40 0L0 20L40 0" stroke="#abc5c2" stroke-width="2" fill="none"/>';if(farmLevel>=7)s+='<path d="M-42 -1L0 -22L42 -1" stroke="#947e4e" stroke-width="3" fill="none"/>';s+='<image data-town-svg-extra="farmland" x="-42" y="-23" width="84" height="46" preserveAspectRatio="xMidYMid meet" visibility="hidden"/></g>';}
 if(farmLevel>0&&positions.farm!==undefined){const count=Math.min(5,Math.ceil(farmLevel/2)),plots=[[83,379],[128,402],[83,425],[128,448],[173,471]];s+='<g class="ht-farm-estate">';for(let i=0;i<count;i++)s+=farmField(...plots[i],farmLevel,i);s+='<text x="82" y="365" fill="#f1e1ac" font-size="12" font-weight="600">Farm estate · '+farmLevel+'</text></g>';}
 return s+'</svg>';}
export function townAdornment(level){let s='<svg class="ht-town-ornament" viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="104" rx="43" ry="10" fill="#16251a" opacity=".45"/>';
 // Each hall rank adds an individually recognizable development feature.
 if(level>=2)s+='<path d="M17 101L60 80L103 101L60 119Z" fill="#ad9870" stroke="#74613e"/>';
 if(level>=3)s+='<path d="M20 100V78M100 100V78" stroke="#956d3f" stroke-width="4"/>';
 if(level>=4)s+='<path d="M13 95L23 89V79L13 85ZM97 89L107 95V85L97 79Z" fill="#b6a684"/>';
 if(level>=5)s+='<path d="M11 81V64M109 81V64" stroke="#cbb083" stroke-width="2"/><path d="M11 64l12 4-12 5M109 64l-12 4 12 5" fill="#aa4d38"/>';
 if(level>=6)s+='<path d="M6 103L19 110L30 105M90 105L101 110L114 103" stroke="#d9c79d" stroke-width="5" fill="none"/>';
 if(level>=7)s+='<path d="M10 100V83L18 78L26 83V100M94 100V83L102 78L110 83V100" fill="#999278" stroke="#65563d"/>';
 if(level>=8)s+='<path d="M60 20V3l20 6-20 6" stroke="#e9d094" fill="#b15b40"/>';
 if(level>=9)s+='<path d="M34 113L60 100L86 113L60 119Z" fill="#e6c982" opacity=".9"/>';
 if(level>=10)s+='<circle cx="60" cy="9" r="4" fill="#ffe3a2"/><path d="M4 98V68M116 98V68" stroke="#edcd7d" stroke-width="3"/><path d="M4 68l18 6-18 7M116 68l-18 6 18 7" fill="#a34436"/>';
 return s+'</svg>';}
export function townsfolk(people,besieged){
 if(besieged||people<=0)return '';
 const routes=[[132,111,1],[397,248,-1],[400,248,1],[666,384,-1]];
 return routes.map(([x,y,d],index)=>'<span aria-hidden="true" class="ht-walker" style="left:'+x+'px;top:'+y+'px;--run:'+d+';--delay:-'+(index*3)+'s"><i></i></span>').slice(0,Math.min(4,Math.ceil(people/4))).join('');
}
export function ambientTown(level,hasConstruction=false,state={}){
 const besieged=Boolean(state?.besieged||(state?.damagedCount||0)>0);
 const famine=Boolean(state?.famine);
 const prosperous=Boolean(state?.prosperous&&!besieged&&!famine);
 const cls='ht-ambient'+(besieged?' ht-ambient-siege':'')+(famine?' ht-ambient-famine':'')+(prosperous?' ht-ambient-prosperous':'');
 return '<div class="'+cls+'" aria-hidden="true">'
  +(famine?'':'<span class="ht-person person-a" data-town-extra="villager_walk_strip"><i></i></span>')
  +'<span class="ht-person person-b" data-town-extra="villager_walk_strip"><i></i></span>'
  +(level>=5&&!famine?'<span class="ht-person person-c" data-town-extra="villager_walk_strip"><i></i></span>':'')
  +(level>=7||prosperous?'<span class="ht-person person-d" data-town-extra="villager_walk_strip"><i></i></span>':'')
  +(level>=3&&!besieged&&!famine?'<span class="ht-cart" data-town-extra="cart">▰</span>':'')
  +(besieged?'<span class="ht-guard-badge" title="Garrison on alert">⚔</span><span class="ht-smoke smoke-siege" data-town-extra="fx_smoke"></span>':'')
  +'<span class="ht-smoke smoke-a" data-town-extra="fx_smoke"></span>'
  +'<span class="ht-smoke smoke-b" data-town-extra="fx_smoke"></span>'
  +(hasConstruction?'<span class="ht-smoke smoke-c" data-town-extra="fx_build_puff"></span>':'')
  +'</div>';
}
