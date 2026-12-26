const living = actor => actor && actor.hp > 0 && !actor.room && !actor.dead;

// A strike startles the critter; it does not change allegiance or initiate a
// combat move. Coordinates also allow it to flee an attacker not in the crowd.
export function markSkunkAttacked(_game, skunk, attacker = null) {
  if (skunk?.kind !== 'skunk' || !living(skunk) || skunk.faction === 'ally' || skunk.allyOwner != null) return false;
  skunk.skunkAttacked = true;
  if (attacker && Number.isFinite(attacker.x) && Number.isFinite(attacker.y)) {
    skunk.skunkThreatX = attacker.x;
    skunk.skunkThreatY = attacker.y;
  }
  skunk.aggro = false;
  return true;
}
