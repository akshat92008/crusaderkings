// Starting seed stays fixed while the simulation advances independent cursors.
export function validCampaignSeed(n){
 return Number.isInteger(n)&&n>=0&&n<=0xffffffff;
}
export function campaignStream(seed,name){
 let n=seed^0x811c9dc5;
 for(const ch of name)n=Math.imul(n^ch.charCodeAt(0),16777619);
 n=Math.imul(n^(n>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)||1;
}
export function readCampaignSeed(input){
 const text=input.value.trim();
 if(!text)return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
 if(/^\d+$/.test(text)&&validCampaignSeed(Number(text)))return Number(text);
 input.setCustomValidity('Enter a whole number from 0 to 4294967295 or leave blank.');
 input.reportValidity();
 input.oninput=()=>input.setCustomValidity('');
 return null;
}
