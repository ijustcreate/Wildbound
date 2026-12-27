import {trainingPoints} from './training-points.mjs';
export const SKILLS = [
  { id: 'second_wind', name: 'Second Wind', cost: 1, max: 1, detail: 'Once per expedition, recover from a knockdown at 35 HP.' },
  { id: 'long_jump', name: 'Trail Legs', cost: 1, max: 2, detail: 'Jump farther and higher. Each rank adds 15% reach.' },
  { id: 'quick_revive', name: 'Quick Rescue', cost: 1, max: 2, detail: 'Each rank adds 20 units of revive reach, up to 105.' },
  { id: 'pack_mule', name: 'Pack Mule', cost: 1, max: 1, detail: 'Carry four additional backpack stacks.' },
  { id: 'scavenger', name: 'Scavenger', cost: 1, max: 2, detail: 'Each rank makes eligible enemy materials 25% more likely to drop for the party.' },
  { id: 'steady_hand', name: 'Steady Hand', cost: 1, max: 2, detail: 'Each rank charges bows 12% faster, up to 24%.' },
];
export const skillScrollId = id => 'skill_scroll_' + id;
export const skillAvailable = (p,id) => !!p.field?.skillScrolls?.[id] || (p.field?.skills?.[id] || 0) > 0;
export const skillRank=(player,id)=>Math.max(0,Math.min(SKILLS.find(skill=>skill.id===id)?.max||0,Number(player?.field?.skills?.[id])||0));
export function trainSkill(p,id) {
  const skill=SKILLS.find(s=>s.id===id);
  if(!skill || !skillAvailable(p,id))return 'Find this skill scroll on a defeated boss first.';
  const rank=skillRank(p,id);
  if(rank>=skill.max)return 'This skill is mastered.';
  if(trainingPoints(p)<1)return 'Need 1 Training Point. Gain a level to earn one.';
  p.field.trainingPoints--; (p.field.skills??={})[id]=rank+1;
  return `${skill.name} upgraded.`;
}
export const SCROLL_BOSSES = new Set(['skeleton_boss','necromancer','dragon','gorilla','golem','krampus','frost_skeleton_mage','dreadmane_lion','oathless_captain','grim_reaper']);
