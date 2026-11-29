// Pure map context derived from actual campaign state. No mutation or invented forecasts.
export function contextProvinceIds(game,kind,id){
 if(!game)return [];
 const provinces=game.provinces||{}, realm=kind==='realm'?id:kind==='character'?game.politics?.people?.[id]?.realm:game.player;
 if(kind==='province')return Object.hasOwn(provinces,id)?[id]:[];
 if(kind==='army')return [...new Set(Object.values(game.armies||{}).filter(a=>a.owner===game.player&&(a.infantry+a.archers+a.cavalry)>0&&Object.hasOwn(provinces,a.province)).map(a=>a.province))].sort();
 if(!realm||!['tax','food','realm','character'].includes(kind))return [];
 return Object.keys(provinces).filter(p=>provinces[p]?.owner===realm).sort();
}
