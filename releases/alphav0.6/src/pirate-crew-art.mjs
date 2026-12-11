import {drawActorGameplayFx} from './gameplay-fx.mjs';
import {drawWorldSpeech} from './pixel-chat.mjs';

const lift=actor=>actor.pirateVisualLift||0;

export function drawPirateCrewMember(renderer,g,actor){
 const c=renderer.ctx,size=actor.pirateSize||45;
 const visual={...actor,y:actor.y-lift(actor)};
 drawActorGameplayFx(c,g,visual,size,'back');
 renderer.animator.draw(c,visual,g.time,size);
 drawActorGameplayFx(c,g,visual,size,'front');
}

export function drawPirateCrewSpeech(c,actor,text,bounds){
 return drawWorldSpeech(c,{text,anchorX:actor.x,anchorY:actor.y-lift(actor)-(actor.pirateSize||45),
  bounds,maxWidth:172,maxLines:4});
}
