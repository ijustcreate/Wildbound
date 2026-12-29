// Co-op joining reuses the real explorer art without exposing the delete/rename
// controls of the main character gallery. No player is spawned by this UI.
export function availableJoinHeroes(heroes,players,eligible=()=>true){
 return heroes.filter(h=>!players.some(p=>p.profileId===h.id)).map(h=>({hero:h,allowed:!!eligible(h)}));
}
export function createJoinPicker({device,playerNumber,choices,drawPreview,allowNew=true,lockReason='',onChoose,onNew,onCancel,help}){
 const dialog=document.createElement('dialog');dialog.id='drop-in-character-dialog';dialog.className='coop-join-dialog';
 dialog.dataset.dropIn='true';dialog.dataset.ownerDevice=device;
 dialog.innerHTML='<div class="coop-join-shell"><header><small>WILDBOUND · GATHER YOUR PARTY</small><h2>Choose your explorer</h2><p class="coop-player-tag"></p></header><div class="coop-portrait-stage"><canvas width="260" height="208" aria-label="Explorer preview"></canvas><button type="button" class="coop-prev" aria-label="Previous explorer">‹</button><button type="button" class="coop-next" aria-label="Next explorer">›</button><div class="coop-turns"><button type="button" data-turn="-1" aria-label="Rotate explorer left">↶</button><button type="button" data-turn="1" aria-label="Rotate explorer right">↷</button></div></div><div class="coop-hero-summary" aria-live="polite"><strong></strong><small></small><p></p></div><footer><button type="button" class="coop-confirm">Join expedition</button><button type="button" class="coop-new">+ New explorer</button><button type="button" class="coop-cancel">Back</button></footer><p class="coop-controls"></p></div>';
 const get=s=>dialog.querySelector(s);
 get('.coop-player-tag').textContent='PLAYER '+playerNumber+' · JOINING THE ADVENTURE';
 const confirm=get('.coop-confirm'),newHero=get('.coop-new'),cancel=get('.coop-cancel'),prev=get('.coop-prev'),next=get('.coop-next'),canvas=get('canvas'),ctx=canvas.getContext('2d');
 let index=Math.max(0,choices.findIndex(c=>c.allowed)),direction=0,closed=false,axisHeld=[0,0]; let frame;
 newHero.disabled=!allowNew;
 const selected=()=>choices[index];
 function paint(time=0){const h=selected()?.hero;drawPreview(ctx,h,{width:canvas.width,height:canvas.height,direction,time});}
 function show(){
  const choice=selected(),h=choice?.hero;
  get('.coop-hero-summary strong').textContent=h?.name||'A new story awaits';
  get('.coop-hero-summary small').textContent=h?'LEVEL '+(h.level||1)+(h.fate?' · '+h.fate.toUpperCase():''):'NO AVAILABLE EXPLORERS';
  get('.coop-hero-summary p').textContent=h&&!choice.allowed?lockReason:(!h&&!allowNew?lockReason:'');
  confirm.disabled=!choice?.allowed;prev.disabled=next.disabled=choices.length<2;paint();
 }
 function cycle(delta){if(choices.length<2)return;index=(index+delta+choices.length)%choices.length;show();}
 function rotate(delta){direction=(direction+delta+8)%8;paint();}
 function close(fn){if(closed)return;closed=true;cancelAnimationFrame(frame);dialog.close();dialog.remove();fn?.();}
 function chooseNow(){const c=selected();if(c?.allowed)close(()=>onChoose(c.hero));}
 function cancelNow(){close(onCancel);}
 dialog.cancelDropIn=cancelNow;
 dialog.oncancel=e=>{e.preventDefault();cancelNow();};
 confirm.onclick=chooseNow;newHero.onclick=()=>{if(allowNew)close(onNew);};cancel.onclick=cancelNow;
 prev.onclick=()=>cycle(-1);next.onclick=()=>cycle(1);for(const el of dialog.querySelectorAll('[data-turn]'))el.onclick=()=>rotate(Number(el.dataset.turn));
 function actions(){return [confirm,newHero,cancel].filter(e=>!e.disabled);}
 function navigate(dx,dy,accept,back,r){
   if(back){cancelNow();return;}
   if(r)rotate(r);if(dx){cycle(dx);if(!confirm.disabled)confirm.focus();}
   if(dy){const a=actions(),i=a.indexOf(document.activeElement);a[(Math.max(0,i)+dy+a.length)%a.length]?.focus();}
   if(accept&&!closed){const a=actions();(a.includes(document.activeElement)?document.activeElement:a[0])?.click();}
 }
 dialog.updateControllerFamily=(family,buttons)=>{get('.coop-controls').textContent=help(family,buttons);};
 dialog.stepDropInController=(pad,previous,buttons)=>{
   const rise=i=>!!pad.buttons[i]?.pressed&&!previous[i],axis=(i)=>Math.abs(pad.axes[i]||0)>.65?Math.sign(pad.axes[i]):0;
   const x=axis(0),y=axis(1),dx=(rise(15)||x>0&&axisHeld[0]<=0?1:0)-(rise(14)||x<0&&axisHeld[0]>=0?1:0),dy=(rise(13)||y>0&&axisHeld[1]<=0?1:0)-(rise(12)||y<0&&axisHeld[1]>=0?1:0);
   axisHeld=[x,y];navigate(dx,dy,rise(buttons.confirm),rise(buttons.back),(rise(5)?1:0)-(rise(4)?1:0));
 };
 dialog.addEventListener('keydown',e=>{if(e.repeat)return;const dx=(e.key==='ArrowRight'?1:0)-(e.key==='ArrowLeft'?1:0),dy=(e.key==='ArrowDown'?1:0)-(e.key==='ArrowUp'?1:0);if(dx||dy){e.preventDefault();navigate(dx,dy,false,false,0);}});
 document.body.append(dialog);show();dialog.showModal();actions()[0]?.focus();
 const animate=t=>{if(closed)return;paint(t/1000);frame=requestAnimationFrame(animate);};frame=requestAnimationFrame(animate);
 return dialog;
}
