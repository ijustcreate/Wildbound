// The PC runs the only simulation. A low-resolution remote camera uses the
// existing scene renderer; only its compressed pixels and its own HUD leave
// the host. A newest-frame-only transport avoids queues on a slow handheld.
export const LAN_FRAME_SIZE=Object.freeze({w:360,h:240});
export const LAN_FRAME_INTERVAL=1000/12;
export const localLanOwner=game=>game.players.find(p=>!p.device?.startsWith('net:'));
export const remoteLanOwner=game=>game.players.find(p=>p.device==='net:lan'&&!p.netDisconnected);
export const lanOwners=game=>({local:localLanOwner(game),remote:remoteLanOwner(game)});
export function lanSoloTarget(owner,zoom=1){return {x:owner.x,y:owner.y-(owner.jumpHeight||0)*.5,zoom};}
function ownMenu(game,p,lobby,items){
 if(p.ui){
  const u=p.ui, pack=u.panel==='gear'?Object.entries(p.equipment||{}).map(([slot,type])=>slot+': '+(items[type]?.name||type||'Empty')):
    u.panel==='chest'&&game.storageFor? (game.storageFor(p)||[]).map(x=>x?((items[x.type]?.name||x.type)+' ×'+(x.qty||1)):'—'):
    (p.inventory||[]).map(x=>x?((items[x.type]?.name||x.type)+' ×'+(x.qty||1)):'—');
  const index=Number.isInteger(u.index)?u.index:0,a=Math.max(0,index-3),b=Math.min(pack.length,index+5);
  return {title:u.chestTitle||u.shop||'Inventory · '+(u.panel||'pack'),items:pack.slice(a,b).map((line,i)=>(a+i===index?'▶ ':'  ')+line)};
 }
 const member=lobby?.state.members.get(p.id);
 const node=member?.panel&&lobby.nodes?.get(p.id);
 if(node){const heading=node.querySelector('h2,h3')?.textContent||member.panel;
  const entries=[...node.querySelectorAll('button:not([disabled])')].slice(0,12).map((b,i)=>(i===member.focus?'▶ ':'')+b.textContent.trim().slice(0,100));
  return {title:heading.slice(0,100),items:entries};}
 return null;
}
export class LanSecondScreen {
 constructor({Renderer,assets,send,items={} }){
  this.Renderer=Renderer;this.assets=assets;this.send=send;this.items=items;this.last=0;this.encoding=false;this.generation=0;
 }
 clear(){this.generation++;this.last=0;this.encoding=false;this.renderer?.clearSplitRenderers?.();this.renderer=null;this.canvas=null;this.owner=null;}
 frame({game,lobby,screen,paused,now,dt}){
  const p=remoteLanOwner(game);
  if(!p||!['lobby','play'].includes(screen)){if(this.canvas)this.clear();return;}
  if(p.id!==this.owner){this.clear();this.owner=p.id;}
  if(this.encoding||now-this.last<LAN_FRAME_INTERVAL)return;
  this.last=now;
  if(!this.canvas){this.canvas=document.createElement('canvas');this.canvas.width=LAN_FRAME_SIZE.w;this.canvas.height=LAN_FRAME_SIZE.h;}
  const canvas=this.canvas;
  try{
   if(screen==='lobby'&&lobby)lobby.drawLanView(canvas,p.id);
   else if(screen==='play'){
    if(!this.renderer){
     const r=this.renderer=new this.Renderer(canvas,this.assets);
     r.lanAuxiliary=true;r.cameraViewId='lan-second-screen';r.setDynamicShadows(false);
     r.resize=()=>{r.ctx.setTransform(1,0,0,1,0,0);r.ctx.imageSmoothingEnabled=false;r.viewport={...LAN_FRAME_SIZE};return r.viewport;};
    }
    this.renderer.lanOwnerId=p.id;this.renderer.draw(game,Math.min(.15,Math.max(dt,1/12)));
   }else return;
   this.encoding=true;
   const generation=this.generation, menu=ownMenu(game,p,screen==='lobby'?lobby:null,this.items);
   const hero={name:p.name,hp:p.hp,maxHp:p.maxHp};
   const notice=paused?'Host paused':screen==='lobby'?'Move with D-pad/stick · Act to interact':'';
   // Encoding is asynchronous; at most one outstanding frame is retained.
   canvas.toBlob(blob=>{
    if(generation!==this.generation)return;
    if(!blob){this.encoding=false;return;}
    const reader=new FileReader();
    reader.onloadend=()=>{if(generation!==this.generation)return;this.encoding=false;if(typeof reader.result==='string')this.send({type:'frame',peer:'lan',image:reader.result,hero,menu,screen,paused:!!paused,notice});};
    reader.readAsDataURL(blob);
   },'image/png');
  }catch(error){this.encoding=false;this.send({type:'status',peer:'lan',message:'Host camera unavailable; retrying.'});console.warn('LAN remote camera:',error);}
 }
}
