// Character knowledge is saved with the existing field journal.
export const knownFloo = p => Array.isArray(p?.field?.floo)?p.field.floo:[];
export const knowsFloo = (p,id) => knownFloo(p).includes(id);
export function discoverFloo(g,p,id){
 if(!id||knowsFloo(p,id))return false;
 (p.field??={}).floo=[...knownFloo(p),id];g?.persist?.();return true;
}
export function drawFlooRune(c,x,y,known){
 c.fillStyle=known?'#80eac0':'#393d40';
 x=Math.round(x);y=Math.round(y);
 c.fillRect(x,y,1,7);c.fillRect(x+1,y,3,1);c.fillRect(x+3,y+1,1,2);
 c.fillRect(x+1,y+3,2,1);c.fillRect(x+2,y+4,1,1);c.fillRect(x+3,y+5,1,2);
}
