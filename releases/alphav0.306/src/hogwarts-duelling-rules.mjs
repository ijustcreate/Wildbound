import {HOGWARTS_DUELLING_CLUB as club} from './hogwarts-duelling-club-layout.mjs';

export const inHogwartsDuellingFloor=g=>g.trainTest?.design?.activeRoom===club.room;
export function inHogwartsDuelRing(point,padding=0){
 if(!point)return false;
 const r=club.ring;
 return point.x>=r.x-padding&&point.x<=r.x+r.w+padding&&point.y>=r.y-padding&&point.y<=r.y+r.h+padding;
}

const actorId=source=>source?.owner??source?.id;
export function hogwartsDuelMatch(g){return g.trainTest?.hogwartsDuellingClub?.match??null;}

export function hogwartsDuelAttackAllowed(g,p){
 if(!inHogwartsDuellingFloor(g))return true;
 const match=hogwartsDuelMatch(g);
 if(match?.players.includes(p.id))return match.phase==='live'&&inHogwartsDuelRing(p,12);
 return !inHogwartsDuelRing(p,42);
}

// null preserves the ordinary combat rules away from the club.
export function hogwartsDuelTargetRule(g,source,target){
 if(!inHogwartsDuellingFloor(g))return null;
 const match=hogwartsDuelMatch(g),owner=actorId(source),targetId=target?.id;
 const participant=match?.players.includes(owner),opponent=match?.players.includes(targetId);
 const sourceIsEnemy=match?.opponentId!=null&&owner===match.opponentId;
 const targetIsEnemy=match?.opponentId!=null&&targetId===match.opponentId;
 if(!participant&&!opponent&&!sourceIsEnemy&&!targetIsEnemy&&!inHogwartsDuelRing(source,42)&&!inHogwartsDuelRing(target,42))return null;
 if(match?.phase!=='live'||!inHogwartsDuelRing(target,12))return false;
 return owner!==targetId&&((participant&&(targetIsEnemy||match.mode==='player'&&opponent))||sourceIsEnemy&&opponent);
}

export function hogwartsDuelSnapshotPlayer(player){
 const before=player.hogwartsDuelReturn;
 if(!before)return player;
 return {...player,...before,attack:0,charge:0,jumpHeight:0,groundHeight:0,moving:false,walking:false,ui:null};
}

export function hogwartsDuelSnapshotActors(actors,match){
 if(!match||!actors)return {};
 const saved={};
 if(actors.enemies)saved.enemies=actors.enemies.filter(enemy=>!enemy.duellingClubMatch);
 for(const key of ['spells','arrows','boomerangs','rifleShots','traps','fireballs'])if(Array.isArray(actors[key])){
  saved[key]=actors[key].filter(shot=>!match.players.includes(shot.owner)&&shot.owner!==match.opponentId);
 }
 return saved;
}
