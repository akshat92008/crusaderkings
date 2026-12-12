// Compatible with browsers that predate Map.groupBy.
export function groupBy(values,key){
 const groups=new Map();
 for(const value of values){
  const k=key(value);
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(value);
 }
 return groups;
}
