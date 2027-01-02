export function cameraParty(players) {
  const living = players.filter(player => !(player.hp <= 0));
  return living.length ? living : players.slice(0,1);
}
