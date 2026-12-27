import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {drawMysteryDog} from './mystery-inc-art.mjs';
import {drawDiagonVisitingCreature} from './diagon-visiting-creature-art.mjs';
import {drawLagoonMermaid} from './lagoon-mermaid-art.mjs';
import {drawSnowyOwl} from './snowy-owl-art.mjs';
import {drawWorldSpeech} from './pixel-chat.mjs';

const metals={
  brass:['#3c2b25','#63462e','#a47745','#d4aa70','#6f4e36'],
  oak:['#302019','#5b3828','#8a5b3c','#b68b5b','#644132'],
  silver:['#30292e','#514549','#847575','#c5ad97','#65575d'],
  verdigris:['#253237','#3b5350','#618878','#a1aa7d','#496e66'],
};
const scenery={
  garden:['#293848','#3c5961','#506459','#849079','#a8a899'],
  library:['#30282e','#4d3c3a','#745447','#a57958','#d8ad6d'],
  stair:['#282c38','#384654','#566174','#8e8174','#c7a182'],
  stars:['#262a43','#343f63','#575879','#7d8094','#cfbd9a'],
  shore:['#334151','#4a5a67','#656c72','#a7867b','#dab091'],
  drape:['#382935','#583a4c','#755265','#a8797c','#c6a17f'],
  neverland:['#202a3f','#344763','#476775','#71908f','#e0b892'],
  ship:['#292738','#484252','#776159','#a9815c','#dbac66'],
  greenwood:['#273b39','#3e5c47','#55744f','#8a9167','#beb387'],
  mystery:['#2a2938','#47414e','#665560','#827067','#d4aa6b'],
};
const ink=(c,x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(Math.round(x),Math.round(y),w,h);};
function polygon(c,points,color){pixelPolygon(c,points.map(([x,y])=>({x,y})),color);}

function storyBacking(c,w,h,setting,colors,time) {
  const [dark,base,mid,light,shine]=colors;
  ink(c,0,0,w,h,base);
  if(setting==='neverland'){
    ink(c,0,h*.63,w,h*.37,mid);
    polygon(c,[[0,h*.78],[w*.24,h*.71],[w*.43,h*.82],[w*.72,h*.7],[w,h*.76],[w,h],[0,h]],dark);
    const star=Math.sin(time*1.8)>0?shine:light;
    ink(c,w*.7-2,h*.19,5,1,star);
    ink(c,w*.7,h*.19-2,1,5,star);
    for(let i=0;i<4;i++)ink(c,((i*7+Math.floor(time))%Math.max(1,w-4)),h*(.66+i*.065),3,1,light);
    polygon(c,[[0,h*.65],[0,h*.4],[w*.15,h*.26],[w*.24,h*.47],[w*.45,h*.65]],dark);
  }else if(setting==='ship'){
    ink(c,0,h*.61,w,h*.39,mid);
    for(let i=0;i<4;i++)ink(c,0,h*(.65+i*.12),w,1,dark);
    ink(c,w*.18,0,2,h*.76,dark);
    polygon(c,[[w*.21,1],[w*.52,h*.12],[w*.60,h*.45],[w*.23,h*.36]],light);
    ink(c,w*.77,h*.4,2,3,Math.sin(time*2)>-.3?shine:light);
    ink(c,0,h*.56,w,1,dark);
  }else if(setting==='greenwood'){
    ink(c,0,h*.26,w,h*.74,mid);
    polygon(c,[[w*.37,h],[w*.51,h*.63],[w*.79,h*.55],[w*.92,h*.63],[w*.6,h*.74],[w*.65,h]],light);
    for(const [trunk,canopy] of [[.10,.21],[.34,.1],[.86,.17]]){
      ink(c,w*trunk,h*canopy,2,h*.62,dark);
      ink(c,w*trunk-4,h*canopy+1,8,4,base);
      ink(c,w*trunk-2,h*canopy,4,2,dark);
    }
  }else{
    ink(c,0,h*.77,w,h*.23,dark);
    ink(c,w*.68,2,w*.22,h*.69,dark);
    ink(c,w*.73,4,1,h*.55,Math.sin(time*.85)>.3?shine:light);
    ink(c,w*.68,3,w*.18,1,mid);
    for(let i=0;i<3;i++)ink(c,w*.09,h*(.74+i*.11),w*(.27-i*.04),1,light);
    ink(c,w*.18,h*.29,2,3,shine);
  }
}

function canvasBacking(c,w,h,setting,seed,time) {
  const [dark,base,mid,light,shine]=scenery[setting];
  ink(c,0,0,w,h,dark);
  if(setting==='garden'||setting==='shore'||setting==='stars'){
    ink(c,0,0,w,Math.floor(h*.68),base);
    ink(c,0,Math.round(h*.41),w,Math.round(h*.24),mid);
    const half=h*.46;
    polygon(c,[[0,h],[0,half+1],[w*.13,half-2],[w*.28,half+4],[w*.41,half-3],[w*.58,half+3],[w*.81,half-1],[w,half+5],[w,h]],dark);
    if(setting==='garden'){
      for(const [x,top] of [[w*.10,h*.32],[w*.2,h*.38],[w*.89,h*.22]]){
        ink(c,x,top,1,Math.round(h*.58),dark);
        ink(c,x-1,top+2,3,3,dark);
      }
    }else if(setting==='shore'){
      for(let line=0;line<4;line++){
        const y=(.56+line*.08)*h,d=Math.round(Math.sin(time*.8+line)*1.3);
        ink(c,((seed+line*4)%Math.max(1,w-5))+d,y,4-line%2,1,light);
      }
    }else{
      for(let star=0;star<6;star++){
        const phase=time*1.5+star*1.93;
        ink(c,(seed+star*11)%(w-2),2+(seed+star*7)%Math.max(1,Math.floor(h*.48)-2),1,1,Math.sin(phase)>.4?shine:light);
      }
    }
  }else if(setting==='library'){
    for(let shelf=0;shelf<3;shelf++){
      const y=(shelf+1)*h*.27;
      ink(c,0,y,w,1,mid);
      for(let x=2;x<w-3;x+=3){
        const t=(seed+shelf*3+x*11)%5;
        ink(c,x,y-2-t%3,2,2+t%3,t>=3?mid:t===0?base:light);
      }
    }
  }else if(setting==='stair'){
    ink(c,0,0,w,h*.73,base);
    for(let step=0;step<6;step++){
      const x=w*.28+step*w*.12,y=h*.88-step*h*.105;
      ink(c,x,y,Math.ceil(w*.18),Math.ceil(h*.1),dark);
      ink(c,x,y,Math.ceil(w*.18),1,mid);
    }
    ink(c,w*.17,h*.15,2,Math.floor(h*.6),mid);
    ink(c,w*.17,h*.15,Math.round(w*.65),1,light);
  }else if(setting==='drape'){
    ink(c,0,0,w,h,base);
    for(let fold=0;fold<7;fold++){
      const drop=Math.round(h*(.24+fold*.062)),d=Math.round(Math.sin(time+fold*.2));
      ink(c,fold*2+d,0,1,drop,fold%2?mid:light);
      ink(c,w-fold*2-1-d,0,1,drop,fold%2?mid:dark);
    }
    ink(c,0,h*.81,w,1,light);
  }else{
    storyBacking(c,w,h,setting,scenery[setting],time);
  }
  // Sparse horizontal pigment flecks stay fixed to the sheet as its sitter moves.
  for(let i=0;i<9;i++){
    ink(c,(seed+i*17)%Math.max(1,w-2),(seed*3+i*13)%Math.max(1,h-1),1+i%2,1,i%3===0?'#cbaa7726':'#201b2c24');
  }
}

function frameFinish(c,w,h,frame) {
  const [shadow,body,crest,glint,groove]=metals[frame.material];
  const x=w/2;
  // Rails are shallow painted relief. The dark right/bottom marks pin the frame to its masonry.
  ink(c,1,2,w,h,'#14131d8f');
  if(frame.style==='arched'){
    polygon(c,[[0,h],[0,4],[2,2],[w*.25,0],[w*.75,0],[w-3,2],[w-1,4],[w-1,h]],body);
    ink(c,3,2,w-6,1,crest);
  }else{
    ink(c,0,0,w,h,body);
    ink(c,1,1,w-2,1,glint);
  }
  if(frame.style==='carved'){
    for(const at of [2,x-1,w-4]){
      ink(c,at,0,2,2,crest);ink(c,at,1,1,1,glint);
      ink(c,at,h-3,2,2,crest);
    }
  }
  ink(c,0,2,1,h-3,crest);
  ink(c,w-2,2,1,h-2,groove);
  ink(c,1,h-2,w-2,2,shadow);
  ink(c,3,3,w-6,h-6,shadow);
  ink(c,3,h-4,w-6,1,crest);
  if(frame.style==='arched')ink(c,x-1,h-2,3,1,groove);
}

function drawSitter(c,w,h,sitter,g,animator,bust,crowd) {
  const {profile,facing,faceY,position,step,alpha,gesture,action,rise}=sitter;
  const personScale=bust?h*2.07:h*(crowd>2?1.10:1.29);
  const aim=action==='bow';
  const actor={kind:'player',sprite:'player',isPlayer:true,...profile,id:`portrait-sitter:${profile.id}`,hp:100,
    x:w*position,y:h+1+(bust?personScale*.28:0)-rise,faceX:facing,faceY,portrait:true,
    moving:step>0,walking:step>0,step,bowAiming:aim,charge:aim?gesture*1.2:0,
    animationAction:aim?undefined:action,
    ...(gesture&&action!=='walk'&&!aim?{poseTime:gesture}:{})};
  if(!animator){
    ink(c,actor.x-4,h*.44,7,h*.53,profile.appearance.shirt);
    ink(c,actor.x-3,h*.29,5,5,profile.appearance.skin);
    ink(c,actor.x-3,h*.22,5,3,profile.appearance.hairColor);
    return;
  }
  c.save();c.globalAlpha*=alpha;
  c.filter='brightness(.88) saturate(.66) sepia(.10)';
  const time=g.time??0;
  if(profile.portraitForm==='dog'){
    drawMysteryDog(c,actor,time,personScale*.86);
  }else if(profile.portraitForm==='mermaid'){
    drawLagoonMermaid(c,{...actor,size:personScale,y:actor.y-5},time);
  }else if(profile.portraitForm==='owl'){
    drawSnowyOwl(c,{...actor,owlPhase:'perch',owlHeight:0},time,personScale*.84);
  }else if(profile.portraitForm==='creature'){
    c.translate(Math.round(actor.x),Math.round(actor.y));
    c.scale(personScale/60,personScale/60);
    drawDiagonVisitingCreature(c,{...actor,residentId:profile.npcId,x:0,y:0},time);
  }else if(profile.visitorForm==='ghost'||profile.visitorForm==='poltergeist'){
    c.globalAlpha*=profile.visitorForm==='ghost'?.66:.87;
    animator.draw(c,{...actor,y:actor.y-2-Math.sin(time*1.7)},time,personScale);
  }else{
    animator.draw(c,actor,time,personScale*(profile.visitorForm==='elf'?.83:1));
  }
  c.restore();
}

export function paintHogwartsPortrait(c,frame,sitters,g,animator) {
  const w=frame.width,h=frame.height,x=Math.round(frame.x-w/2),y=Math.round(frame.y-h);
  const innerW=w-8,innerH=h-8;
  c.save();c.translate(x,y);c.imageSmoothingEnabled=false;
  frameFinish(c,w,h,frame);
  c.save();c.translate(4,4);
  c.beginPath();c.rect(0,0,innerW,innerH);c.clip();
  canvasBacking(c,innerW,innerH,frame.setting,frame.seed,g.time??0);
  const lead=frame.composition==='bust'?frame.home[0]:null;
  for(const sitter of sitters)if(sitter.profile!==lead)drawSitter(c,innerW,innerH,sitter,g,animator,false,sitters.length);
  const closeup=sitters.find(sitter=>sitter.profile===lead);
  if(closeup)drawSitter(c,innerW,innerH,closeup,g,animator,true,sitters.length);
  ink(c,0,0,innerW,innerH,'#a88c5e1a');
  ink(c,0,0,innerW,1,'#2420307d');
  ink(c,0,1,1,innerH-1,'#2a202941');
  if(innerW>=20)pixelLine(c,{x:3,y:2},{x:innerW*.41,y:2},'#eee1bc38');
  c.restore();
  c.restore();
}

export function paintPortraitAside(c,frame,{line,phase,id},sitters,bounds){
  const sitter=sitters.find(({profile})=>profile.id===id);
  const top=frame.y-frame.height,left=frame.x-frame.width/2;
  const anchorX=left+4+(frame.width-8)*(sitter?.position??.5);
  const anchorY=top+Math.max(4,(frame.height-8)*.24-(sitter?.rise||0));
  c.save();
  c.globalAlpha*=Math.min(1,phase*6,(2.6-phase)*6);
  drawWorldSpeech(c,{text:line,anchorX,anchorY,bounds,maxWidth:124,maxLines:3,
    avoid:[{x:left,y:top,w:frame.width,h:frame.height}]});
  c.restore();
}
