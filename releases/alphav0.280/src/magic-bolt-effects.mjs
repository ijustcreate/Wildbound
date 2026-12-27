import {heatGround} from './terrain-fire.mjs';
import {drawFriendshipHeart} from './friendship-hearts.mjs';
import {emitGameplayFx} from './gameplay-fx.mjs';
import {magicChargePalette} from './magic-bolt-render.mjs';

const runes=[['010','111','010','010'],['100','010','001','010'],['101','111','101','001'],['011','110','100','110']];
const clamp=(value,low,high)=>Math.max(low,Math.min(high,value));

export function wandImpactProfile(damage=0){
 const power=Number.isFinite(damage)?damage:0;
 if(power<34)return {radius:9,pops:0,runes:0,duration:.24};
 if(power<60)return {radius:15+(power-34)*.2,pops:2,runes:0,duration:.42};
 return {radius:clamp(23+(power-60)*.17,23,33),pops:3,runes:5,duration:.62};
}

export function finishMagicBolt(g,bolt,hit=false,dealt=0){
 if(bolt.finished)return;bolt.finished=true;
 const utility=bolt.friendship||bolt.healing||bolt.imperioTarget!==undefined;
 if(hit&&bolt.fire&&!bolt.ice&&!bolt.water&&!utility)heatGround(g,bolt.x,bolt.y,{radius:Math.max(16,Math.min(26,12+(bolt.size||6)/2)),room:bolt.room||null,vegetationOnly:true});
 if(hit&&bolt.hostile&&!utility)emitGameplayFx(g,'magic',{x:bolt.x,y:bolt.y-16,room:bolt.room||null},
  {pxOptions:{palette:magicChargePalette(bolt.color||'#ace3ff')}});
 const impact=hit&&!bolt.hostile&&!utility?wandImpactProfile(dealt):null;
 const duration=impact?.duration??(hit?.32:.4);
 g.effects.push({magicBolt:true,hit,friendship:!!bolt.friendship,x:bolt.x,y:bolt.y-16,room:bolt.room||null,color:bolt.color||'#ace3ff',impact,visualScale:bolt.visualScale,life:duration,duration});
}

function spark(c,x,y,width,color,height=width){
 c.fillStyle=color;
 c.fillRect(Math.round(x),Math.round(y),width,height);
}

function drawPop(c,x,y,age,duration,radius,count,phase,palette,opacity){
 if(age<0||age>=duration)return;
 const t=age/duration,spread=1-(1-t)**2;
 c.globalAlpha=opacity*(1-t)**.8;
 if(t<.3){
  spark(c,x-3,y-1,7,palette[3],3);
  spark(c,x-1,y-3,3,palette[5],7);
  spark(c,x-1,y-1,3,palette[6]);
 }
 for(let index=0;index<count;index++){
  const angle=index*Math.PI*2/count+phase,reach=radius*spread*(.62+(index%3)*.2);
  const size=t>.6?1:index%3===0?3:2;
  spark(c,x+Math.cos(angle)*reach-size/2,y+Math.sin(angle)*reach*.75-size/2,size,palette[index%3===0?6:5]);
 }
}

function drawWandImpact(c,fx){
 const age=clamp(fx.duration-fx.life,0,fx.duration),opacity=c.globalAlpha;
 const {radius,pops,runes:count}=fx.impact;
 const palette=magicChargePalette(fx.color);
 c.save();c.globalCompositeOperation='source-over';
 drawPop(c,fx.x,fx.y,age,.24,radius,pops?11:7,.2,palette,opacity);
 for(let i=0;i<pops;i++){
  const angle=i*2.4-.65,reach=radius*(.32+i*.12);
  drawPop(c,fx.x+Math.cos(angle)*reach,fx.y+Math.sin(angle)*reach*.75,age-.09-i*.065,
   .20,radius*.48,5,angle,palette,opacity*.90);
 }
 if(count&&age>=.08){
  const lift=clamp((age-.08)/.34,0,1);
  for(let i=0;i<count;i++){
   const remaining=clamp((fx.duration-.035-age-i*.018)/.21,0,1);
   if(!remaining)continue;
   const angle=Math.PI*2*i/count-.95,reach=radius*(.56+.34*lift);
   const x=fx.x+Math.cos(angle)*reach,y=fx.y+Math.sin(angle)*reach*.72-lift*5;
   const glyph=runes[i%runes.length];
   c.globalAlpha=opacity*remaining*Math.min(1,lift*6)*.92;
   for(let row=0;row<glyph.length;row++)for(let col=0;col<glyph[row].length;col++)if(glyph[row][col]==='1'){
    spark(c,x+col*2-2,y+row*2-4,2,palette[row===0?6:5]);
   }
  }
 }
 c.restore();
}
export function drawMagicBurst(c,fx){
 if(fx.visualScale&&fx.visualScale!==1){
  c.save();c.translate(fx.x,fx.y);c.scale(fx.visualScale,fx.visualScale);c.translate(-fx.x,-fx.y);
  paintMagicBurst(c,fx);c.restore();return;
 }
 paintMagicBurst(c,fx);
}
function paintMagicBurst(c,fx){
 if(fx.healingRise){drawHealingRise(c,fx);return;}
 if(fx.impact){drawWandImpact(c,fx);return;}
 const t=Math.max(0,Math.min(1,1-fx.life/fx.duration)),count=fx.hit?13:7;
 c.save();c.globalAlpha*=1-t;c.globalCompositeOperation='source-over';
 for(let i=0;i<count;i++){
  const a=i*Math.PI*2/count,reach=(fx.hit?24:12)*t*(.7+(i%3)*.18);
  const x=fx.x+Math.cos(a)*reach,y=fx.y+Math.sin(a)*reach-(fx.hit?0:t*9);
  if(fx.friendship){if(i<3)drawFriendshipHeart(c,x,y-t*8,8*(1-t*.4));continue;}
  const size=t>.7?1:i%3===0?3:2;c.fillStyle=fx.color;
  c.fillRect(Math.round(x/size)*size,Math.round(y/size)*size,size,size);
  if(fx.hit&&t<.5&&i%2===0)c.fillRect(Math.round((x+Math.cos(a)*3)/2)*2,Math.round((y+Math.sin(a)*3)/2)*2,2,2);
 }
 c.restore();
}

export function drawHealingRise(c,fx){
 const t=Math.max(0,Math.min(1,1-fx.life/fx.duration));
 c.save();c.globalAlpha*=1-t;c.globalCompositeOperation='source-over';
 for(let i=0;i<14;i++){
  const size=t>.65?1:2,x=fx.x+((i*17)%23)-11+Math.sin(i+t*3)*2;
  const y=fx.y-((i*7)%19)-t*(19+(i%4)*4);
  c.fillStyle=i%4===0?'#dcf5ff':fx.color;
  c.fillRect(Math.round(x),Math.round(y),size,size);
 }
 c.restore();
}
