export function houseApplianceUsable(f){
 return !f.destroyed&&(f.kind==='sink'||f.kind==='stove')&&
  !(f.sectionDamage&&Object.values(f.sectionDamage).some(section=>section.broken));
}

// Session-only state follows shallow rendering copies but is omitted from saves.
const heat=Symbol('kettleSeconds');
export const hasKettle=f=>f.kind==='stove'&&f[heat]!==null&&
 (!f.surfaceItems||f.surfaceItems.some(item=>item.kind==='kettle'));
export const teaReady=f=>hasKettle(f)&&houseApplianceUsable(f)&&f.applianceOn&&f[heat]>=60;
export function tickKettle(f,dt){
 if(!hasKettle(f))return;
 const seconds=f.applianceOn&&houseApplianceUsable(f)?(f[heat]||0)+dt:0;
 f[heat]=seconds>=60-1e-9?60:seconds;
}
export function removeKettle(f){f[heat]=null;f.applianceOn=false;}
