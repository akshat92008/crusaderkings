import {realmArtRegion} from './game-art.js';
import {buildingComplex} from './hometown-art.js';
import {CAPITAL_KEYS} from './hometown.js';

export function capitalCulture(realm){
 const region=realmArtRegion(realm);
 if(['northindia','southindia'].includes(region))return 'india';
 if(['ottoman','persian','arabia','northafrica','arab'].includes(region))return 'ottoman';
 if(['ming','japan','southeast'].includes(region))return 'east';
 return 'europe';
}
export function capitalArt(realm,key,base,level,busy=false){
 if(key!=='town'&&!CAPITAL_KEYS.includes(key))return buildingComplex(key,base,level,busy);
 const culture=capitalCulture(realm);
 const stage=Math.max(1,Math.min(5,Math.ceil(level/2)));
 const regional=['palace','house','market','chapel'].includes(key);
 const sprite=key==='town'?(stage===1?'town':culture+'-palace'):regional?culture+'-'+key:key;
 const badge=busy?'<span class="ht-build-puff" data-town-extra="fx_build_puff"></span>':'';
 return '<span class="ht-complex ht-rank-'+stage+'" data-culture="'+culture+'"><span class="ht-complex-main"><img class="ht-sprite" alt="" style="transform-origin:bottom center;transform:scale('+(0.84+stage*.055)+')" src="assets/capital/'+sprite+'.webp"></span>'+badge+'</span>';
}
