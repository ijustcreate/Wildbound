import {tradeGestureActor} from './diagon-trade-gestures.mjs';
import {drawDiagonCarolMuppet} from './diagon-carol-muppet-art.mjs';
import {drawDiagonCarolSpirit} from './diagon-carol-spirit-art.mjs';

export function paintDiagonVisitorForm(c,actor,time,size,paint,portrait=false,conversation,tradeTime=time,animator){
 if(actor.carolKind&&animator&&(drawDiagonCarolMuppet(c,actor,time,animator,size)||drawDiagonCarolSpirit(c,actor,time,animator,size)))return;
 actor=tradeGestureActor(actor,tradeTime,conversation);
 if(actor.visitorForm==='elf'){
  paint(actor,portrait?size:size*.83);
  return;
 }
 if(actor.visitorForm!=='ghost'&&actor.visitorForm!=='poltergeist'){
  paint(actor,size);
  return;
 }
 const ghost=actor.visitorForm==='ghost';
 const lift=(ghost?5:8)+Math.sin(time*(ghost?1.65:2.45))*2;
 c.save();
 c.globalAlpha*=ghost ? .66 : .9;
 paint({...actor,y:actor.y-lift},size);
 c.restore();
}
