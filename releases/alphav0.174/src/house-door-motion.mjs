const motion = new WeakMap();

export function houseDoorProgress(door, time=0) {
 const state = motion.get(door), target = Number(!!door.open);
 if(!state) return target;
 if(state.target !== target){motion.delete(door);return target;}
 const phase = Math.max(0, Math.min(1, (time - state.at) / state.duration));
 if(phase === 1) motion.delete(door);
 return state.from + (target - state.from) * phase * phase * (3 - 2 * phase);
}

export function setHouseDoorOpen(door, open, time=0) {
 const target = Number(open), from = houseDoorProgress(door, time);
 if(door.open === open) return;
 door.open = open;
 const duration = door.kind === 'garage' ? .56 : door.kind === 'gate' ? .38 : .28;
 motion.set(door, { from, target, at: time, duration: Math.max(.09, duration * Math.abs(target - from)) });
}
