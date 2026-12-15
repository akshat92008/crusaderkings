// Store repeated record layouts once. Keep arrays unambiguous with a negative shape index.
const sections=['politics','agency','feudal','economy','identity','chronicles','deepSystems','vassalCourts'];
export function packReplay(game){
 const shapes=[], ids=new Map(), out={...game,replayLayouts:shapes};
 function encode(x){
  if(x===null||typeof x!=='object')return x;
  if(Array.isArray(x))return x.length?[0,...x.map(encode)]:[];
  const keys=Object.keys(x).filter(k=>x[k]!==undefined);
  const signature=JSON.stringify(keys);
  if(!ids.has(signature))ids.set(signature,-shapes.push(keys));
  return [ids.get(signature),...keys.map(k=>encode(x[k]))];
 }
 for(const field of sections)if(game[field])out[field]=encode(game[field]);
 return out;
}
export function unpackReplay(g){
 const layouts=g?.replayLayouts;
 if(!layouts)return g;
 if(!Array.isArray(layouts)||!layouts.every(a=>Array.isArray(a)&&a.every(k=>typeof k==='string'&&!['__proto__','constructor','prototype'].includes(k))))throw Error('Invalid replay layout');
 function decode(x){
  if(!Array.isArray(x)||!x.length)return x;
  if(x[0]===0)return x.slice(1).map(decode);
  const keys=layouts[-x[0]-1];
  if(!Number.isInteger(x[0])||!keys||x.length!==keys.length+1)throw Error('Invalid replay record');
  const row={};
  keys.forEach((k,i)=>row[k]=decode(x[i+1]));
  return row;
 }
 for(const field of sections)if(g[field])g[field]=decode(g[field]);
 delete g.replayLayouts;
 return g;
}
