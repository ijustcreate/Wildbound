import {give} from './items.mjs';

// Beside the eastern grave of the Forgotten Burial Ground.
export const LICH_TREASURE=Object.freeze({id:'dead-lich-treasure',x:4018,y:6410,rx:25,ry:22});
export function atLichTreasure(g,x,y){
 const d=g.trainTest?.design;
 return !!d?.wildLands&&!d.activeRoom&&Math.hypot((x-LICH_TREASURE.x)/LICH_TREASURE.rx,(y-LICH_TREASURE.y)/LICH_TREASURE.ry)<=1;
}
export function uncoverLichTreasure(g,x,y,state){
 if(!atLichTreasure(g,x,y))return false;
 state.lichChest??={born:g.time,opened:false};
 g.message?.('A dead lich’s chest rises from the earth.');
 return true;
}
export function interactLichTreasure(g,p){
 const chest=g.trainTest?.digging?.lichChest;
 if(!chest||chest.opened||p.room||p.hp<=0||!g.trainTest?.design.wildLands||g.trainTest.design.activeRoom||
    Math.hypot(p.x-LICH_TREASURE.x,p.y-LICH_TREASURE.y)>42)return false;
 if(!give(p.inventory,'broken_phylactery',1)){g.message?.('Make room in your backpack.');return true;}
 chest.opened=true;g.onSound?.('loot',p);g.message?.('You found the Broken Phylactery.');g.persist?.();return true;
}
export function lichTreasurePrompt(g,p){
 if(p.room||p.hp<=0||!g.trainTest?.design.wildLands||g.trainTest.design.activeRoom)return '';
 const d=Math.hypot(p.x-LICH_TREASURE.x,p.y-LICH_TREASURE.y),chest=g.trainTest.digging?.lichChest;
 return chest&&!chest.opened&&d<=42?'LOOT LICH CHEST':'';
}
export function drawLichChest(c,g){
 const chest=g.trainTest?.digging?.lichChest;
 if(!chest||chest.opened||!g.trainTest?.design.wildLands||g.trainTest.design.activeRoom)return;
 const {x,y}=LICH_TREASURE,age=g.time<chest.born?1:Math.max(0,Math.min(1,(g.time-chest.born)/1.1)),rise=1-(1-age)**3;
 c.save();c.translate(x,y);c.imageSmoothingEnabled=false;
 const r=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(a,b,w,h);};
 r(-24,-4,48,7,'#493326');r(-20,2,40,3,'#806044');
 c.save();c.beginPath();c.rect(-28,-44,56,45);c.clip();c.translate(0,9+Math.round((1-rise)*22));
 r(-17,-17,34,20,'#302831');r(-15,-15,30,16,'#67423a');
 r(-17,-19,34,6,'#382b30');r(-14,-23,28,4,'#4b3534');
 r(-12,-25,24,3,'#a36c4b');r(-14,-21,28,4,'#88533b');
 r(-10,-24,14,1,'#c08a59');r(-9,-22,18,1,'#b2784c');
 r(-13,-13,26,2,'#9d6847');r(-12,-7,24,1,'#473039');
 for(const a of [-12,9]){r(a,-21,3,22,'#614735');r(a,-20,2,19,'#c59a53');r(a,-19,1,2,'#f0ce83');}
 r(-17,-15,34,2,'#d5a356');r(-3,-15,6,8,'#6e573b');r(-2,-14,4,5,'#e8bd67');r(-1,-12,2,2,'#413339');
 c.restore();r(-22,1,7,2,'#a17a50');r(14,1,8,2,'#926442');c.restore();
}
export function phylacteryBonus(p){return p.equipment?.hand2==='broken_phylactery'?1.2:1;}
