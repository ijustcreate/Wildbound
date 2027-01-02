// A missing value (including existing pre-radar heroes) is always enabled.
// Never transplant a legacy device-wide preference into a character.
export const radarMinimapEnabled=character=>character?.radarMinimapEnabled!==false;
export function setRadarMinimapEnabled(character,enabled){
 if(!character)return false;
 character.radarMinimapEnabled=!!enabled;
 return character.radarMinimapEnabled;
}
