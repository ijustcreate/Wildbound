// Midnight Hunt equipment: integer-pixel overlays bound to the existing hero poses.
// 32x32 cell, feet 16/27; original palettes, no texture or GPU readback.
import {HUNT_GEAR_POSES} from './felix-arcade-survivor-gear-poses.mjs';
export const HUNT_GEAR_WEAPONS=Object.freeze({
 wand:{colors:['#34263b','#815a43','#c4f3bb','#5ba991'],rows:['..OHH','..OHM','...O.','..OW.','.OW..','OW...']},
 sword:{colors:['#342a3d','#877251','#e5e8e2','#8cabc0'],rows:['....OH','...OHM','..OHM.','.OHM..','OWM...','OOO...','.W....']},
 charms:{colors:['#3f2a50','#8e64a4','#f6d8ff','#b38bd6'],rows:['.OOO.','OHMHO','OM.MO','OHMHO','.OOO.','..W..']},
 frost:{colors:['#253e59','#5a94b7','#d2fdff','#78cfe0'],rows:['..H..','.OMO.','HMMMH','.OMO.','..H..','..W..']},
 spark:{colors:['#382941','#946143','#fff4a0','#edac51'],rows:['.OOO.','.OHO.','OWMWO','OHMHO','OWWWO','.OOO.']},
 arrows:{colors:['#3c283b','#a56a46','#f6d7a3','#cd9e64'],rows:['..OH.','.OWH.','OW.H.','OM.H.','.OWH.','..OH.']},
 fire:{colors:['#432b40','#a14552','#fff0a7','#ee7651'],rows:['..WO.','..OO.','.OMHO','OHMMO','OMMMO','.OOO.']},
 boomerang:{colors:['#372a3c','#a86e4e','#efdd9f','#cfa46c'],rows:['.OOO.','OHWWO','OMWO.','OMO..','OWO..','.O...']},
 comet:{colors:['#3e2d58','#7053a3','#fff2db','#c2a1f3'],rows:['..H..','..MO.','HMHMH','.OMM.','..O..','..W..']},
 roots:{colors:['#354035','#765437','#c7e39a','#7da75d'],rows:['.H.M.','OHMMO','.MMO.','.OWO.','OOWOO','.OWO.']},
 pulse:{colors:['#3d3343','#8e7783','#fcf2d4','#c9ced7'],rows:['..W..','.OOO.','.OHM.','OHMMO','OOOOO','..H..']},
 cross:{colors:['#3b2f42','#ab8556','#fff1b0','#cfb070'],rows:['..H..','..M..','HHMHH','..M..','..M..','..O..']},
 moon:{colors:['#322843','#7465a0','#ece7ff','#a9a4e7'],rows:['..OHH','.OHM.','OHM..','OM...','.OW..','..W..']}
});
const passives=['might','haste','range','swift','slickboots','magnet','heart','guard','harvest','regen','fortune'];
const iron=['#354053','#607381','#9eacaf','#ecead1'],boots=['#463548','#806855','#cdb078','#e8c89a'];
const rgbRank=(rank)=>Math.min(3,Math.max(0,Math.floor((rank-1)/2)));
// Rank-dependent finishing colors for the hardware, not extra screen effects.
const trim=['#b29876','#d0ad7a','#e6c583','#f2d5a3','#fff0b8','#e9f2df'];
const finish=rank=>trim[Math.min(5,Math.max(0,rank-1))];
export function huntVisualWeapon(player){
 const list=player?.weapons||[];
 return list.find(w=>w.id===player.visualWeapon&&Object.hasOwn(HUNT_GEAR_WEAPONS,w.id))||[...list].reverse().find(w=>Object.hasOwn(HUNT_GEAR_WEAPONS,w.id))||null;
}
export function huntGearPose(direction,action,frame){
 const d=((Math.round(direction)%8)+8)%8,a=['idle','walk','attack','death'].indexOf(action);
 const f=action==='death'?Math.max(0,Math.min(3,Math.floor(frame))):((Math.floor(frame)%4)+4)%4;
 return HUNT_GEAR_POSES[d]?.[(a<0?0:a)*4+f]||null;
}
export function drawHuntEquippedHero(ctx,player,{x,y,dir=0,action='idle',frame=0,scale=1,drawBase}){
 if(!ctx||!player||typeof drawBase!=='function')return false;
 const pose=huntGearPose(dir,action,frame);
 if(!pose||action==='death'){drawBase();return true;}
 const [hx,hy,bx,by,handX,handY,torso,feet]=pose;
 const d=((Math.round(dir)%8)+8)%8,back=d>=3&&d<=5,mirror=d<=3;
 const left=Math.round(x-16*scale),top=Math.round(y-27*scale);
 const ps=player.passives||{},rank=id=>Math.max(0,Number(ps[id])||0);
 const px=(a,b,color)=>{if(a<0||b<0||a>=32||b>=32)return;ctx.fillStyle=color;const x0=Math.round(left+a*scale),y0=Math.round(top+b*scale);ctx.fillRect(x0,y0,Math.max(1,Math.round(left+(a+1)*scale)-x0),Math.max(1,Math.round(top+(b+1)*scale)-y0));};
 const row=(x,y,s,palette,flip=false)=>{for(let i=0;i<s.length;i++){const k='OWHM'.indexOf(s[i]);if(k>=0)px(x+(flip?s.length-1-i:i),y,palette[k]);}};
 const decal=(x,y,rows,palette,flip=false)=>rows.forEach((r,i)=>row(x,y+i,r,palette,flip));
 const weapon=huntVisualWeapon(player),form=weapon&&HUNT_GEAR_WEAPONS[weapon.id];
 const drawWeapon=()=>{
   if(!form)return;
   const palette=[...form.colors];
   if(weapon.level>=2)palette[2]=finish(weapon.level);
   if(weapon.level>=5)palette[3]='#f4c47b';
   const ww=form.rows[0].length,off=mirror?handX-ww+2:handX-1;
   decal(off,handY-form.rows.length+2,form.rows,palette,mirror);
   // A higher rank adds a bright metal/crystal collar at the physical grip.
   if(weapon.level>=2)px(handX,handY-1,palette[2]);
   if(weapon.level>=4)px(handX+(mirror?1:-1),handY,palette[3]);
 };
 ctx.save();
 try{
   // Capes and carried equipment behind the hero are occluded by the native sprite.
   if(rank('heart')){
     const cape=['#402637','#844351','#e89574','#bc6059'];
     const sway=action==='walk'?(Math.floor(frame)%2?1:-1):0;
     decal(bx-3+(back?0:sway),by-2,['.OOO.','OWWWO','OWMMO','OWMMO','OWWWO','OOWOO'],cape,d>=5);
   }
   if(back)drawWeapon();
   drawBase();
   if(rank('might')){for(const [a,b,tone] of torso)px(a,b,tone===3?finish(rank('might')):iron[Math.min(3,tone+(rank('might')>=4?1:0))]);if(torso.length)px(torso[0][0],torso[0][1],finish(rank('might')));}
   if(rank('heart')&&back)for(const [a,b,tone] of torso)if(Math.abs(a-bx)<=2)px(a,b,['#663647','#9b505a','#d78375','#f1b29b'][Math.min(3,tone+rgbRank(rank('heart')))]);
   if(rank('heart')&&!back){px(bx-2,by-2,'#b85a59');px(bx+2,by-2,'#e89574');}
   const flame=player.weapons?.find(w=>w.id==='flamepath');
   if(flame&&feet.length){const [fx,fy]=feet.at(-1);px(fx,fy,'#a64b42');px(fx,fy-1,flame.level>=3?'#ffd48b':'#f28f56');}
   if(rank('swift'))for(const [a,b,tone] of feet)px(a,b,tone===2?finish(rank('swift')):boots[Math.min(3,tone+rgbRank(rank('swift')))]);
   // Waxed teal gaiters and polished soles communicate the anti-silk item.
   if(rank('slickboots'))for(const [a,b,tone] of feet)px(a,b,tone>=2?['#8ec9c5','#c3e5da','#f2f1cf'][Math.min(2,rank('slickboots')-1)]:tone===1?'#559499':'#314c54');
   // Restrained, silhouette-readable leather/metal cap; no face is painted over.
   if(rank('range')){
     const palette=['#3d344c','#7a7299',finish(rank('range')),'#b3b5d3'];
     decal(hx-3,hy-1,['..OOO..','.OWMWO.','OWMMMHO','OOOOOOO'],palette,d>=5);
   }
   // Haste: fingerless bracers hug both grip and opposite cuff.
   if(rank('haste')){
     px(handX,handY-1,'#553e57');px(handX+1,handY-1,finish(rank('haste')));
   }
   // The front face carries jewellery; north view shows their fastenings instead.
   if(rank('magnet')){
     const a=bx+(back?0:1),b=by-2;px(a,b,'#553c42');px(a,b+1,finish(rank('magnet')));if(rank('magnet')>=3)px(a+1,b+1,'#fff0a0');
   }
   if(rank('guard')){
     const a=bx+(mirror?2:-3);decal(a,by-3,['.O.','OWH','OMO'],['#3a3d35','#647e55',finish(rank('guard')),'#a3bc77'],mirror);
   }
   if(rank('harvest')){
     const a=bx+(mirror?-4:2);decal(a,by+2,['OOO','OWO','OMO','OOO'],['#493344',finish(rank('harvest')),'#f4d193','#8a653e'],mirror);
   }
   if(rank('regen')){
     px(bx+(mirror?-1:2),by-1,'#35666c');px(bx+(mirror?-1:2),by,['#98e4d6','#a2ecd9','#c0f4e6','#e3fff2'][Math.min(3,rank('regen')-1)]);
   }
   if(rank('fortune')){
     px(bx,by+3,'#774c46');px(bx+1,by+3,finish(rank('fortune')));
   }
   if(!back)drawWeapon();
 }finally{ctx.restore();}
 return true;
}
export const HUNT_GEAR_PASSIVES=Object.freeze(passives);
