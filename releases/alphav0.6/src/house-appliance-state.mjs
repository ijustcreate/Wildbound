export function houseApplianceUsable(f){
 return !f.destroyed&&(f.kind==='sink'||f.kind==='stove')&&
  !(f.sectionDamage&&Object.values(f.sectionDamage).some(section=>section.broken));
}
