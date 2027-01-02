// A controller may temporarily drive a party follower instead of the owner's
// body. Keep this tolerant of older snapshots and authored follower shapes.
export function controlledUnit(game, owner) {
  if(!owner)return null;
  const direct = owner?.controlledFollower || owner?.controlledUnit || owner?.controlledActor;
  if (direct && direct !== owner && direct.hp > 0) return direct;
  const pools = [game?.followers, game?.allies, game?.ghosts, game?.enemies,game?.villageFollowers,
    [owner.hunterPet,owner.ritualPet,owner.scoobyPet]];
  for (const pool of pools) for (const actor of pool || []) {
    if (!actor || actor === owner || actor.hp <= 0) continue;
    if (owner.controlledFollowerId!=null&&actor.id===owner.controlledFollowerId||
        actor.controlledBy===owner.id||actor.controllerOwner===owner.id||actor.followingController===owner.id) return actor;
  }
  return null;
}

export function controlledUnitPresentation(owner,actor) {
  return {...actor,sprite:actor.sprite||actor.kind,isPlayer:true,controlledBy:owner.id,name:owner.name,color:owner.color};
}

export function expeditionPlayerPresentation(game,owner) {
  const actor=controlledUnit(game,owner);
  if(!actor)return owner;
  return {...owner,...controlledUnitPresentation(owner,actor),id:owner.id,
    appearance:actor.appearance,x:owner.x,y:owner.y,trainRide:owner.trainRide,pirateRide:owner.pirateRide};
}

export function followingHeroPresentation(owner) {
  const position=owner.controlPetPosition;
  if(!owner.controlledFollowerId||!position||position.room)return null;
  return {...owner,...position,...owner.controlMainLoadout,controlledFollowerId:null,controlledByFollower:true,
    trainRide:null,pirateRide:null,moving:!!position.moving,walking:!!position.walking,
    animationAction:null,poseTime:null,playerFrame:undefined,attack:0,charge:0,jumpHeight:0,groundHeight:0,
    dodge:0,dashTime:0,blocking:false,bowAiming:false};
}
export function prepareControlledUnit(owner, actor) {
  actor.owner ??= owner.id; actor.controllerOwner ??= owner.id;
  actor.name ||= owner.name; actor.color ||= owner.color;
  if(!actor.equipment || !Object.keys(actor.equipment).length) actor.equipment = structuredClone(owner.equipment || {});
  actor.inventory ||= owner.inventory || [];
  actor.faceX ??= owner.faceX ?? 0; actor.faceY ??= owner.faceY ?? 1;
  actor.hp ??= owner.hp; actor.maxHp ??= owner.maxHp || actor.hp;
  actor.faction ||= 'ally'; actor.moving = false; return actor;
}
export function isControlledUnit(game, actor) { return !!actor && game?.players?.some(owner => controlledUnit(game, owner) === actor); }
