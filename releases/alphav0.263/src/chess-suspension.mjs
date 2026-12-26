// Only a local solo board can own the world's clock. Other players and moving
// supports still need physics even when their rider has a chess dialog open.
export function stationaryChess(world, hero, table) {
  if (world.phase !== 'play' || world.players.length !== 1 || world.players[0] !== hero ||
      hero.hp <= 0 || hero.device?.startsWith('net:') || world.worldTravel ||
      world.trainTest?.preparing || world.roll || world.trainTest?.boardInvitation ||
      world.trainTest?.homesteadBoard?.roll || world.trainTest?.homesteadBoard?.portal ||
      Math.hypot(hero.slideX || 0,hero.slideY || 0) > .01 ||
      String(table || '').startsWith('train:')) return false;
  return !['trainRide','pirateRide','vehicleId','brinebellBoat','broomMount','stableHorseId',
    'playLogId','divingBoardSupport','rvClimb','mountainDescent','peakFlight','wingHover',
    'jumpHeight','jumpVelocity','groundHeight','trainGround','trainDeck','swimming',
    'dashTime','knockback'].some(key => hero[key]);
}

// The existing canvas is the backdrop. Repaint only when its display geometry
// or the owning world changes, then retain it until chess closes.
export class ChessBackdrop {
  update(active, world, hero, width, height, ratio, now = 0) {
    if (!active) { this.world = null; return true; }
    const key = [hero.x,hero.y,hero.room,hero.wildLandsRoom,width,height,ratio].join('|');
    const stream = world.trainTest?.terrainStream;
    const coverage = world.trainTest?.streamCoverage;
    const pending = coverage && (coverage.groundPending || coverage.propPending || coverage.grassPending);
    const revision = [stream?.generation,stream?.ready.size,stream?.readyBytes,world.trainTest?.streamDisabled].join('|');
    const changed = this.world !== world || this.key !== key;
    if (changed) this.settleUntil = now + 350;
    // Let already requested scenery finish. Avoid freezing a temporary fallback
    // into the backdrop or repainting for every individual worker reply.
    const repaint = changed || (now > this.paintedAt && this.paintedAt < this.settleUntil) ||
      (!!pending && revision !== this.revision && now - this.paintedAt >= 500);
    this.world = world;
    this.key = key;
    if (repaint) { this.revision = revision; this.paintedAt = now; }
    return repaint;
  }
}
