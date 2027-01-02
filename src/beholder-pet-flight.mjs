// A restored/adopted or charmed friendly beholder is an airborne companion.
// Keep hostile encounter behavior unchanged; never turn other pets into flyers.
export const beholderPetFlies=actor=>actor?.kind==='beholder'&&
 (actor.hunterPet===true||actor.allyOwner!=null||actor.faction==='ally');
