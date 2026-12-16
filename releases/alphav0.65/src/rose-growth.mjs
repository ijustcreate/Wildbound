// Store remaining game days per bush. Older saves only recorded a picked flag.
const remaining = value => value === true ? 3 : Number(value) || 0;
const stage = days => Math.ceil(days - 1e-9);

export function syncRoseGrowth(t, bush) {
  const days = stage(remaining(t.pickedRoses?.[bush.id]));
  bush.picked = days > 0;
  bush.roseBud = bush.picked ? 3 - days : 0;
}

export function harvestRoses(t, bush) {
  (t.pickedRoses ??= {})[bush.id] = 3;
  syncRoseGrowth(t, bush);
}

export function advanceRoseGrowth(t, days) {
  if (!t?.pickedRoses || days <= 0) return;
  let changed = false;
  for (const id in t.pickedRoses) {
    const before = remaining(t.pickedRoses[id]);
    const after = before - days;
    if (stage(after) > 0) t.pickedRoses[id] = after;
    else delete t.pickedRoses[id];
    if (stage(before) !== stage(after)) changed = true;
  }
  // Unloaded gardens are synced when their props are indexed.
  if (changed && t.cemeterySiteProps) {
    for (const bush of t.cemeterySiteProps) if (bush.rose) syncRoseGrowth(t, bush);
  }
}
