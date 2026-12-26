// Presentation switches leave the expedition's actor registry available to AI and collision.
export function renderedEnemyActors(game) {
  const actors = game.enemies || [];
  if (game.liveEditView?.enemies !== false) return actors;
  return actors.filter(actor => actor.controlledBy || actor.hunterPet || actor.faction === 'ally');
}
