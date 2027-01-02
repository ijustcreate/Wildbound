// Character knowledge is saved with the existing field journal.
export const knownFloo = p => Array.isArray(p?.field?.floo)?p.field.floo:[];
export const knowsFloo = (p,id) => knownFloo(p).includes(id);
export function discoverFloo(g,p,id){
 if(!id||knowsFloo(p,id))return false;
 (p.field??={}).floo=[...knownFloo(p),id];g?.persist?.();return true;
}
// Journal discoveries and the explicitly requested debug lesson belong to the
// selected hero, not to whichever expedition checkpoint was saved most recently.
export function mergeFlooKnowledge(p,...records){
 const all=[p,...records],floo=[...new Set(all.flatMap(knownFloo))];
 const gift=all.some(q=>q?.field?.flooGift===true),debug=all.some(q=>q?.field?.debugFlooAll===true);
 let changed=false;
 if(floo.length!==knownFloo(p).length||floo.some(id=>!knowsFloo(p,id))){(p.field??={}).floo=floo;changed=true;}
 if(gift&&!p.field?.flooGift){(p.field??={}).flooGift=true;changed=true;}
 if(debug&&p.field?.debugFlooAll!==true){(p.field??={}).debugFlooAll=true;changed=true;}
 return changed;
}
export function drawFlooRune(c,x,y,known){
 c.fillStyle=known?'#80eac0':'#393d40';
 x=Math.round(x);y=Math.round(y);
 c.fillRect(x,y,1,7);c.fillRect(x+1,y,3,1);c.fillRect(x+3,y+1,1,2);
 c.fillRect(x+1,y+3,2,1);c.fillRect(x+2,y+4,1,1);c.fillRect(x+3,y+5,1,2);
}
