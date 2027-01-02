import {crtPhosphorGeometry} from './crt-filter.mjs';

// Wide marquee art is generated from the approved reference sheet, with native proportional crops.
// Text stays native DOM, and names never depend on generated lettering.
const IMAGE_IDS=new Set(['midnight-hunt','star-runner','crystal-stack','ironwood-siege','underhold','burrow-blitz','bubble-burrow','frog-crossing','wilds-duel','wildbound-rally','ghost-maze','dragon-riders','wildwest-pinball','jungle-temple-pinball','ember-vanguard','legendary-frontier','arcade-chess','prize-claw','sky-squadron','broomstick-rally','air-hockey','skee-ball','wildbound-arcade','felix-arcade']);
export function arcadeMarqueeId(gameId,theme){
 if(gameId==='sky-squadron')return theme==='planes'?'sky-squadron':'dragon-riders';
 if(gameId==='wildbound-rally')return theme==='brooms'?'broomstick-rally':'wildbound-rally';
 return IMAGE_IDS.has(gameId)?gameId:null;
}
export function arcadeMarqueeURL(gameId,theme,format='wide'){
 const id=arcadeMarqueeId(gameId,theme);return id?new URL('../assets/felix-arcade/marquees/'+'approved'+'/'+id+'.png',import.meta.url).href:null;
}
const APPROVED_EDGES={"air-hockey":["#010f51","#011156"],"arcade-chess":["#08090b","#08090b"],"broomstick-rally":["#150242","#150243"],"bubble-burrow":["#050116","#060118"],"burrow-blitz":["#4b1916","#4e1a16"],"crystal-stack":["#0a011f","#0a011f"],"dragon-riders":["#0b091f","#0a0630"],"ember-vanguard":["#01100c","#01100b"],"felix-arcade":["#010440","#010440"],"frog-crossing":["#010f0f","#011010"],"ghost-maze":["#01022a","#01022a"],"ironwood-siege":["#021c0f","#021e0f"],"jungle-temple-pinball":["#01100a","#01100a"],"legendary-frontier":["#010c28","#010c28"],"midnight-hunt":["#010236","#010236"],"prize-claw":["#0c0114","#0e0116"],"skee-ball":["#390115","#3b0115"],"sky-squadron":["#fdf5df","#fdf5df"],"star-runner":["#000332","#010433"],"underhold":["#160a0e","#140a0d"],"wildbound-arcade":["#011618","#011617"],"wildbound-rally":["#030711","#030712"],"wilds-duel":["#010106","#010104"],"wildwest-pinball":["#1a0706","#1a0706"]};
function approvedSurround(header,id){const edge=APPROVED_EDGES[id];if(!header||!edge)return;header.style.setProperty('--approved-edge-left',edge[0]);header.style.setProperty('--approved-edge-right',edge[1]);}
export function mountArcadeMarquee(header,gameId,theme){
 const src=arcadeMarqueeURL(gameId,theme,header?.classList?.contains('ah-head')?'compact':'wide');if(!header||!src)return null;
 const art=document.createElement('img');art.className='cab-marquee-art';art.alt='';art.setAttribute('aria-hidden','true');art.decoding='async';art.addEventListener('load',()=>{header.dataset.logoArt='true';});art.addEventListener('error',()=>{delete header.dataset.logoArt;if(!art.dataset.panoramaFallback){art.dataset.panoramaFallback='true';art.src=art.src.replace(/\/marquees\/approved\//,'/marquees/');}});art.src=src;
 approvedSurround(header,arcadeMarqueeId(gameId,theme));header.prepend(art);return art;
}
export function updateArcadeMarquee(state,theme){
 const src=arcadeMarqueeURL(state.gameId,theme,state.marqueeFormat);if(src&&state.marqueeArt&&state.marqueeArt.src!==src&&state.marqueeArt.src!==src.replace(/\/marquees\/approved\//,'/marquees/')){delete state.marquee.dataset.logoArt;delete state.marqueeArt.dataset.panoramaFallback;state.marqueeArt.src=src;approvedSurround(state.marquee,arcadeMarqueeId(state.gameId,theme));}
 const title=state.marquee?.querySelector('.cab-marquee-name'),rect=state.marquee?.getBoundingClientRect();
 if(title&&rect?.width>0&&rect.height>0){
  const size=Math.max(12,Math.min(36,rect.height*.48,rect.width*.69/(Math.max(7,title.textContent.length)*.61)));
  state.dialog.style.setProperty('--cab-title-size',Math.floor(size)+'px');
 }
}
export function cabinetReflectionGeometry(layout,header,deck,screen,{pinball=false,count=1,inviting=false}={}){
 if(!layout||layout.handheldPlay||layout.tiny||layout.split||pinball||count!==1||inviting||
  !header||header.height<28||!deck||deck.width<306||deck.height<45||!screen||screen.width<130||screen.height<85)return null;
 // No reflection from a partly cropped deck/screen. Viewport-relative
 // intersections are checked once at placement, never each rendered frame.
 if(deck.top<header.bottom||screen.bottom>deck.top+2||deck.top>=deck.bottom)return null;
 const width=Math.min(128,Math.max(64,Math.round(deck.width/4)));
 const height=Math.min(32,Math.max(12,Math.round(deck.height/3)));
 return {width,height};
}
export function setArcadePhosphorGeometry(dialog,w,h,dpr=globalThis.devicePixelRatio||1){
 const g=crtPhosphorGeometry(w,h,dpr);
 dialog.style.setProperty('--cab-crt-subpixel',g.subpixel+'px');
 dialog.style.setProperty('--cab-crt-triplet',g.triplet+'px');
 dialog.style.setProperty('--cab-crt-scan',Math.max(2/dpr,g.scan)+'px');
}
// Spend only genuinely unused cabinet height on the larger illuminated
// header. This is placement-only, not a frame/animation task. Existing canvas
// and controls cannot lose an actual pixel or get clipped by this adjustment.
export function growArcadeMarquee(state,layout,{count=1,inviting=false}={}){
 const header=state.marquee,shell=state.dialog?.querySelector('.cab-shell'),screen=state.canvas,deck=state.controlDeck;
 if(!header||!shell||!screen||!deck)return 0;
 header.style.removeProperty('height');
 const tube=screen.parentElement;if(tube?.dataset.approvedMarqueeInset){delete tube.dataset.approvedMarqueeInset;if(!layout.handheldPlay)tube.style.removeProperty('width');tube.style.removeProperty('margin-inline');}
 if(layout.handheldPlay||layout.split||layout.tiny||count!==1||inviting||state.dialog.dataset.duelTwo==='true')return 0;
 const h=header.getBoundingClientRect(),s=screen.getBoundingClientRect(),d=deck.getBoundingClientRect(),box=shell.getBoundingClientRect();
 if(h.height<26||!s.width||!d.height)return 0;
 const slack=Math.max(0,Math.floor(layout.height-Math.max(box.height,shell.scrollHeight)-3));
 // Desktop: enlarge the authentic marquee and proportionally inset the
 // CRT instead of cropping or reducing the physical controls. Short screens
 // keep their existing game surface, including handheld landscape play.
 if(!layout.compact&&layout.width>=620&&layout.height>=620&&h.width>=580&&s.width>=576&&s.height>=324&&tube){
  const goal=Math.min(144,Math.max(118,Math.round(h.height*1.58)));
  const extra=goal-h.height,reduce=Math.max(0,Math.ceil(extra-slack+3));
  const scale=(s.height-reduce)/s.height;
  if(extra>0&&scale>=.84&&s.width*scale>=512&&s.height*scale>=288){
   header.style.height=goal+'px';tube.dataset.approvedMarqueeInset='true';tube.style.width=Math.floor(s.width*scale)+'px';tube.style.marginInline='auto';
   const a=screen.getBoundingClientRect(),b=deck.getBoundingClientRect(),v=globalThis.visualViewport,top=v?.offsetTop||0,bottom=top+(v?.height||globalThis.innerHeight||Infinity);
   const sameRatio=Math.abs(a.width/a.height-s.width/s.height)<.025;
   if(sameRatio&&header.getBoundingClientRect().height>=goal-.5&&a.width>=512&&a.height>=288&&b.width>=d.width-.5&&b.height>=d.height-.5&&b.bottom<=bottom+1&&a.bottom<=bottom+1&&shell.scrollHeight<=layout.height&&header.getBoundingClientRect().top>=top-.5)return extra;
   header.style.removeProperty('height');delete tube.dataset.approvedMarqueeInset;tube.style.removeProperty('width');tube.style.removeProperty('margin-inline');
  }
 }
 const cap=layout.compact?(layout.height>580?28:10):28;
 const extra=Math.min(slack,cap);if(extra<4)return 0;
 header.style.height=Math.floor(h.height+extra)+'px';
 const after=screen.getBoundingClientRect(),controls=deck.getBoundingClientRect();
 const visible=globalThis.visualViewport,top=visible?.offsetTop||0,bottom=top+(visible?.height||globalThis.innerHeight||Infinity);
 if(after.width<s.width-.5||after.height<s.height-.5||controls.width<d.width-.5||controls.height<d.height-.5||
    controls.bottom>bottom+1||after.bottom>bottom+1||header.getBoundingClientRect().top<top||shell.scrollHeight>layout.height){
  header.style.removeProperty('height');return 0;
 }
 return extra;
}
export function placeArcadeOptics(state,layout,{count=1,inviting=false}={}){
 growArcadeMarquee(state,layout,{count,inviting});
 const header=state.marquee?.getBoundingClientRect(),deck=state.controlDeck?.getBoundingClientRect(),screen=state.canvas?.getBoundingClientRect();
 // Narrow portrait keeps the whole original stacked logo; widescreen and
 // handheld titles can use the enlarged horizontal pixel-wordmark variant.
 if(header?.height>0)state.marqueeFormat=header.width/header.height>=8.4?'wide':'compact';
 if(screen?.width&&screen?.height)setArcadePhosphorGeometry(state.dialog,screen.width,screen.height);
 updateArcadeMarquee(state,state.gameId==='sky-squadron'?state.lastSkyTitle:state.dialog.dataset.rallySkin);
 const viewport=globalThis.visualViewport,top=viewport?.offsetTop||0,left=viewport?.offsetLeft||0,right=left+(viewport?.width||globalThis.innerWidth||Infinity),bottom=top+(viewport?.height||globalThis.innerHeight||Infinity);
 const clipped=deck&&(deck.top<top||deck.bottom>bottom+1||deck.left<left||deck.right>right+1)||screen&&(screen.top<top||screen.bottom>bottom+1);
 const g=clipped?null:cabinetReflectionGeometry(layout,header,deck,screen,{pinball:state.config.pinball,count,inviting});
 state.deckReflectionGeometry=g;
 if(!g){
  if(state.deckReflection){state.deckReflection.canvas.remove();state.deckReflection=null;}
  return;
 }
 const r=state.deckReflection;
 if(r&&(r.canvas.width!==g.width||r.canvas.height!==g.height)){r.canvas.width=g.width;r.canvas.height=g.height;r.fade=null;r.last=-Infinity;}
}
function allocateReflection(state){
 const g=state.deckReflectionGeometry;if(!g)return null;
 const canvas=document.createElement('canvas');canvas.className='cab-deck-reflection';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;
 canvas.width=g.width;canvas.height=g.height;const c=canvas.getContext('2d',{alpha:true});
 if(!c)return null;state.controlDeck.prepend(canvas);return state.deckReflection={canvas,c,last:-Infinity,fade:null};
}
export function paintCabinetReflection(source,target,ctx,fade=null){
 if(!source?.width||!source.height||!target.width||!target.height)return false;
 const w=target.width,h=target.height;
 ctx.save();ctx.setTransform(1,0,0,-1,0,h);ctx.globalAlpha=1;ctx.globalCompositeOperation='copy';ctx.imageSmoothingEnabled=true;
 // Mirror the already-rendered game screen, not DOM/UI or the whole world.
 ctx.drawImage(source,0,0,w,h);
 ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='destination-in';
 const mask=fade||ctx.createLinearGradient(0,0,0,h);
 if(!fade){mask.addColorStop(0,'#ffffffff');mask.addColorStop(.24,'#ffffffa0');mask.addColorStop(1,'#ffffff00');}
 ctx.fillStyle=mask;ctx.fillRect(0,0,w,h);ctx.restore();return mask;
}
export function drawArcadeDeckReflection(state,now=globalThis.performance?.now?.()??0){
 if(!state.deckReflectionGeometry)return false;
 const visible=state.dialog.open&&!state.closed&&!state.question&&state.dialog.dataset.phase==='playing'&&state.menu.hidden&&globalThis.document?.visibilityState!=='hidden';
 if(!visible){if(state.deckReflection){state.deckReflection.canvas.hidden=true;state.deckReflection.last=-Infinity;}return false;}
 const r=state.deckReflection||allocateReflection(state);if(!r)return false;
 if(now-r.last<84)return false; // <=12 samples/s; the faded reflection is a highlight, not another game.
 r.last=now;const mask=paintCabinetReflection(state.canvas,r.canvas,r.c,r.fade);
 if(!mask)return false;r.fade=mask;r.canvas.hidden=false;return true;
}
