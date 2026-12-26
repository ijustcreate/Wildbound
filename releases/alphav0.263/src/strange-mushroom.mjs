export const STRANGE_MUSHROOM='unknown_mushroom';
export const GROWTH_SECONDS=15;
export const mushroomActive=p=>p?.field?.mushroomRemaining>0;

export function growthScale(p){
 const left=p?.field?.mushroomRemaining;
 if(!(left>0))return 1;
 const t=Math.max(0,Math.min(1,left,GROWTH_SECONDS-left));
 return 1+t*t*(3-2*t);
}

// Match the visual growth curve: twice the linear attack power and reach;
// four times the contact force against ordinary destructible scenery at full size.
export const giantDamageScale=p=>growthScale(p);
export const giantSceneryScale=p=>growthScale(p)**2;

export function eatStrangeMushroom(g,p,index){
 const item=p.inventory?.[index];
 if(p.hp<=0||item?.type!==STRANGE_MUSHROOM||!(item.qty>0))return false;
 if(mushroomActive(p)||p.field?.shrinkingCandyRemaining>0){
  if(p.ui)p.ui.notice='Wait until you return to normal size.';
  return false;
 }
 if(--item.qty===0)p.inventory[index]=null;
 (p.field??={}).mushroomRemaining=GROWTH_SECONDS;
 const notice='Double size, attack damage and reach; quadruple scenery impact at full growth. Lasts 15 seconds.';
 if(p.ui)p.ui.notice=notice;
 g.message?.(notice);g.onSound?.('magic',p);g.persist?.();
 return true;
}

export function tickGrowth(p,dt){
 if(!mushroomActive(p))return;
 p.field.mushroomRemaining-=dt;
 if(p.field.mushroomRemaining<1e-8)delete p.field.mushroomRemaining;
}

export function rejectGiantEntry(g,p){
 if(!mushroomActive(p))return false;
 g.message?.((p.name||'An explorer')+' is too big for the doorway. Wait to shrink or use a portal.');
 return true;
}
