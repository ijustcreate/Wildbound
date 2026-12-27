// Keep the contact timer available to sound, water and world interactions.
export const CONTACT_TIME=.22;

// Table drops and tap jumps stay below the full-body recovery range.
export function landingStrength(actor){
 return Math.max(0,Math.min(1,((actor.landingWeight??1)-.55)/.45));
}

export function landingDuration(actor){
 const strength=landingStrength(actor);
 return actor.moving ? .14*strength : .075+.145*strength;
}
