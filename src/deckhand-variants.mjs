// Render-only variants for the existing skeleton_deckhand identity.
// Wreck hat remains an existing mechanics flag; never write it for cosmetics.
import {pixelPolygon} from './pixel-shapes.mjs';
export const DECKHAND_VARIANTS=Object.freeze(['plain','bandana','hat']);
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
export function deckhandVariant(actor){
 if(actor?.pirateWreckHat)return 'hat';
 if(DECKHAND_VARIANTS.includes(actor?.deckhandVariant))return actor.deckhandVariant;
 const key=actor?.wildSpawnKey??actor?.pirateRole??actor?.id;
 return key==null?'bandana':DECKHAND_VARIANTS[hash(key)%3];
}
export function deckhandHatColor(actor){
 const color=actor?.pirateWreckHat??actor?.deckhandHatColor;
 return ['charcoal','wine','moss'].includes(color)?color:'charcoal';
}
export function drawDeckhandVariant(c,head,d,actor){
 const type=deckhandVariant(actor);
 if(type==='plain')return;
 if(type==='hat'){drawFittedDeckhandTricorn(c,head,d,deckhandHatColor(actor));return;}
 const x=Math.round(head.x),y=Math.round(head.y),side=d===2||d===6,rear=d>=3&&d<=5;
 // Red cloth hugs the skull crown; rear knot and trailing two ends turn
 // around the head rather than following the screen's fixed left edge.
 const l=x-(side?5:6),w=side?10:13;
 c.fillStyle='#432c35';c.fillRect(l,y-7,w,5);
 c.fillStyle='#9c4746';c.fillRect(l+1,y-7,w-2,3);
 c.fillStyle='#cb7763';c.fillRect(l+2,y-7,w-4,1);
 c.fillStyle='#68363d';c.fillRect(l+1,y-3,w-2,1);
 const knot=d===4?x-1:d<=3?l+1:l+w-3;
 if(rear||side||d===1||d===7){
  c.fillStyle='#5c323c';c.fillRect(knot,y-4,3,3);
  c.fillRect(knot+(d<=3?-1:1),y-1,2,4);
  c.fillStyle='#b45c53';c.fillRect(knot,y-4,2,1);c.fillRect(knot+(d<=3?-1:1),y-1,1,3);
 }
}

// Opaque fitted tricorn: a complete filled felt crown and brim, rather
// than a floating thin outline through which the skull can show.
function drawFittedDeckhandTricorn(c,head,d,variant){
 const x=Math.round(head.x),y=Math.round(head.y),profile=d===2||d===6,back=d>=3&&d<=5,flip=d>=5?-1:1;
 const [body,light,trim]=({charcoal:['#453b46','#675a61','#b69762'],wine:['#573a45','#79525c','#c69b62'],moss:['#424b3d','#6b7153','#b99d62']})[variant]||['#453b46','#675a61','#b69762'];
 const shape=(pts,col)=>pixelPolygon(c,pts.map(([u,v])=>({x:x+u*flip,y:y+v})),col);
 const outside=profile?[[-7,-3],[-8,-6],[-4,-8],[-2,-12],[3,-12],[6,-9],[8,-7],[7,-4],[1,-2],[-4,-2]]:[[-9,-8],[-5,-7],[-3,-12],[3,-12],[5,-7],[9,-8],[8,-4],[5,-3],[0,-2],[-5,-3],[-8,-4]];
 shape(outside,'#29252c');
 shape(profile?[[-6,-4],[-6,-6],[-3,-8],[-1,-11],[3,-11],[5,-8],[7,-7],[6,-5],[1,-3],[-4,-3]]:[[-8,-7],[-5,-6],[-2,-11],[2,-11],[5,-6],[8,-7],[7,-5],[4,-4],[0,-3],[-4,-4],[-7,-5]],body);
 // Filled underside wraps around the skull rather than leaving gaps.
 shape(profile?[[-6,-5],[-3,-4],[3,-4],[7,-6],[6,-3],[0,-2],[-5,-3]]:[[-8,-6],[-4,-4],[0,-4],[5,-5],[8,-7],[7,-4],[0,-2],[-7,-4]],'#342e36');
 shape(profile?[[-5,-5],[-2,-4],[3,-4],[6,-6],[6,-5],[3,-3],[-2,-3]]:[[-7,-6],[-4,-5],[0,-4],[4,-5],[7,-6],[5,-4],[0,-3],[-5,-4]],trim);
 c.fillStyle=light;c.fillRect(x-2,y-10,4,1);
 if(!back&&!profile){c.fillStyle='#d7caab';c.fillRect(x-1,y-9,3,2);c.fillRect(x,y-7,1,1);}
}
