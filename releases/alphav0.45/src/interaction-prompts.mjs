import {drawTransitionPromptIcon,minimapTransitionKind} from './minimap-transition-icon.mjs';
import {recordPlayHud} from './play-hud-bounds.mjs';

export function compactInteraction(text){
 const split=text.indexOf(' · ');
 const key=split<0?'':text.slice(0,split+3),action=text.slice(key.length);
 if(action==="It's not your turn.")return action;
 if(/^talk to /i.test(action))return key+'Talk';
 if(/^inspect /i.test(action))return key+'Inspect';
 if(/^examine /i.test(action))return key+'Examine';
 if(/^visit /i.test(action))return key+'Visit';
 if(action==='WILDBOUND · ROLL DICE')return key+'Roll dice';
 if(action==='PLAY WILDBOUND')return key+'Play';
 return text;
}

function castlePromptIcon(prompt){
 const kind=minimapTransitionKind({label:prompt});
 if(kind!=='door')return kind;
 return /\b(through the .*doors?|enter (?:castle|hogwarts|the moving staircase gallery|greenhouse)|step outside|leave (?:the )?greenhouse|return to the .*gallery|open the passage)\b/i.test(prompt)?kind:null;
}

export function drawInteractionPrompts(ctx,renderer,w,h,speakers){
 const {camera,cameraOwnerIds}=renderer,labels=[];
 for(const {player,prompt,lift=0} of speakers){
  if(!prompt||player.ui||cameraOwnerIds?.length&&!cameraOwnerIds.includes(player.id))continue;
  const x=Math.round(w/2+(player.x-camera.x)*camera.zoom);
  const foot=Math.round(h/2+(player.y-lift-camera.y)*camera.zoom);
  const below=foot+16<h-8;
  const y=Math.round(foot+(below?16:-40*camera.zoom-4));
  if(x<0||x>w||y<18||y>h)continue;
  labels.push({x,y,prompt:compactInteraction(prompt),below,icon:castlePromptIcon(prompt),color:player.color||'#ffe3a7'});
 }
 if(!labels.length)return;
 ctx.save();
 ctx.font='600 11px system-ui';
 const labelWidth=label=>Math.min(w-20,ctx.measureText(label.prompt).width+(label.icon?12:0));
 for(const label of labels)label.half=labelWidth(label)/2;
 const crowded=labels.some((a,i)=>labels.slice(i+1).some(b=>Math.abs(a.x-b.x)<a.half+b.half+6&&Math.abs(a.y-b.y)<26));
 const gap=crowded?14:17,placed=[];
 ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.lineWidth=2.5;ctx.strokeStyle='#201e24';
 if(crowded)ctx.font='600 10px system-ui';
 for(const label of labels){
  const half=crowded?labelWidth(label)/2:label.half;
  const x=Math.max(half+8,Math.min(w-half-8,label.x));
  let {y}=label;
  const collides=()=>placed.some(p=>Math.abs(p.x-x)<p.half+half+6&&Math.abs(p.y-y)<gap);
  const direction=label.below?1:-1;
  while(collides())y+=gap*direction;
  if(y<18||y>h-7){
   y=label.y-gap*direction;
   while(collides())y-=gap*direction;
  }
  if(y<18||y>h-7)continue;
  placed.push({x,y,half});
  ctx.fillStyle=label.color;
  if(label.icon)drawTransitionPromptIcon(ctx,x-half+4,y-4,label.icon,.82);
  const textX=x+(label.icon?6:0),maxWidth=w-(label.icon?32:20);
  recordPlayHud(renderer,x-half-2,y-15,half*2+4,19);
  ctx.strokeText(label.prompt,textX,y,maxWidth);ctx.fillText(label.prompt,textX,y,maxWidth);
 }
 ctx.restore();
}
export function drawRoomInteraction(ctx,player,prompt,camera,{width,height,top,zoom=1}){
 const center={x:camera.x+width/(2*zoom),y:camera.y+(height/2-top)/zoom,zoom};
 drawInteractionPrompts(ctx,{camera:center},width,height,[{
  player:{...player,x:player.roomX,y:player.roomY},prompt,
 }]);
}
