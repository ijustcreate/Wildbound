import {contains, furnitureHeight} from './house-design.mjs';
import {sectionBlocked} from './structure-destruction.mjs';

export const LOBBY_HOP_FURNITURE = [
  {id: 'hop-stool', kind: 'chair', x: 966, y: 261, w: 38, h: 30, surfaceHeight: 16},
  {id: 'hop-ottoman', kind: 'sofa', x: 966, y: 356, w: 38, h: 30, surfaceHeight: 22},
  {id: 'hop-bench', kind: 'bench', x: 966, y: 440, w: 38, h: 30, surfaceHeight: 18},
].map(furniture => ({...furniture, lobbySurface: true, jumpable: true}));
const hopSeats = new Set(LOBBY_HOP_FURNITURE.map(piece => piece.id));

export function lobbyHopSeatAt(furniture, {x, y}) {
  return furniture.find(piece => hopSeats.has(piece.id)
    && contains(piece, x, y) && sectionBlocked(piece, x, y, .1));
}

export class LobbyFurnitureStreaks {
  constructor() {
    this.players = new Map();
  }

  update(actors, furniture) {
    const events = [];
    for (const id of this.players.keys()) {
      if (!actors.some(actor => actor.id === id)) this.players.delete(id);
    }
    for (const actor of actors) {
      let streak = this.players.get(actor.id);
      if (!streak) {
        streak = {count: 0, best: 0, chair: null, from: null, jumped: false, x: actor.x, y: actor.y};
        this.players.set(actor.id, streak);
      }

      const airborne = actor.jumpHeight > 0;
      const tookOff = actor.jumpAge === 0 && actor.jumpVelocity > 0;
      if (!airborne || tookOff) {
        // A well-timed follow-up jump can leave its landing surface in the same tick.
        const groundHeight = tookOff ? actor.jumpSupportHeight : actor.groundHeight;
        // Jump physics resolves support before horizontal movement in the same frame.
        const seat = groundHeight > 0 ? lobbyHopSeatAt(furniture, streak) : null;
        const support = seat && furnitureHeight(seat) === groundHeight ? seat : null;
        if (support && streak.jumped && streak.from && streak.from !== support.id) {
          streak.count++;
          streak.best = Math.max(streak.best, streak.count);
          events.push({playerId: actor.id, count: streak.count, best: streak.best, kind: 'land'});
        } else if (!groundHeight && streak.count) {
          const finished = streak.count;
          streak.count = 0;
          events.push({playerId: actor.id, count: 0, best: streak.best, finished, kind: 'end'});
        }
        streak.chair = support?.id ?? null;
        streak.from = null;
        streak.jumped = false;
      }
      if (!streak.jumped && airborne && actor.jumpVelocity > 0 && !actor.wingHover) {
        streak.from = streak.chair;
        streak.jumped = true;
      }

      streak.x = actor.x;
      streak.y = actor.y;
    }
    return events;
  }
}
