// Store repeated record layouts and repeated string values once.
// Keep arrays unambiguous with a negative shape index, and escape literal '~' strings as '~~'.
const sections=['politics','agency','feudal','economy','identity','chronicles','deepSystems','vassalCourts'];

export function packReplay(game){
 const shapes=[], ids=new Map(), counts=new Map(), out={...game,replayLayouts:shapes};
 function countStrings(x){
  if(typeof x==='string'){
   if(x.length>=4)counts.set(x,(counts.get(x)||0)+1);
   return;
  }
  if(x===null||typeof x!=='object')return;
  if(Array.isArray(x)){for(let i=0;i<x.length;i++)countStrings(x[i]);return;}
  for(const k of Object.keys(x))if(x[k]!==undefined)countStrings(x[k]);
 }
 for(const field of sections)if(game[field])countStrings(game[field]);

 const strings=[], strIds=new Map();
 // Intern only strings whose saved bytes actually shrink: raw JSON ~len+2 vs "~"+idx (base36) + table entry once.
 for(const [s,cnt] of counts){
  if(cnt<2)continue;
  const idx=strings.length;
  const tokLen=1+idx.toString(36).length;
  if(cnt*s.length>(cnt*tokLen+s.length+3)){
   strIds.set(s,'~'+idx.toString(36));
   strings.push(s);
  }
 }
 if(strings.length)out.replayStrings=strings;

 function encode(x){
  if(typeof x==='string'){
   const hit=strIds.get(x);
   if(hit!==undefined)return hit;
   return strings.length&&x.charCodeAt(0)===126?'~'+x:x;
  }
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
 const strings=g?.replayStrings;
 if(strings!==undefined&&(!Array.isArray(strings)||!strings.every(s=>typeof s==='string')))throw Error('Invalid replay strings');
 function decode(x){
  if(typeof x==='string'){
   if(strings&&x.charCodeAt(0)===126){
    if(x.charCodeAt(1)===126)return x.slice(1);
    const idx=parseInt(x.slice(1),36);
    if(!Number.isInteger(idx)||idx<0||idx>=strings.length)throw Error('Invalid replay string ref');
    return strings[idx];
   }
   return x;
  }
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
 delete g.replayStrings;
 return g;
}
