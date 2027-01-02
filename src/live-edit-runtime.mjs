import {LiveEditState,liveEditScene} from './live-edit-state.mjs';

// Replay sparse saved edits even for browser players who have no inspector.
export function createLiveEditor(options){
  const {root,authoring,getContext}=options;
  const state=new LiveEditState(),original=new Map();
  const toggle=document.createElement('button'),panel=document.createElement('section');
  toggle.type='button';
  toggle.textContent='Edit';
  toggle.className='live-edit-toggle';
  toggle.setAttribute('aria-expanded','false');
  toggle.setAttribute('aria-controls','live-edit-inspector');
  panel.id='live-edit-inspector';
  panel.setAttribute('aria-label','Live editor');
  panel.hidden=toggle.hidden=toggle.disabled=true;
  if(authoring)root.append(toggle,panel);
  let editor,replay,loaded=false,opening=false;
  const runtime={
    toggle,panel,state,original,
    get active(){return !!editor?.active;},
    get holding(){return !!editor?.holding;},
    keyboard(event){return editor?.keyboard(event);},
    pointerDown(event){return editor?.pointerDown(event);},
    draw(renderer){editor?.draw(renderer);},
    tick(){
      if(editor)return editor.tick();
      const {available,game,renderer}=getContext();
      if(toggle.hidden===available)toggle.hidden=!available;
      if(!available||!loaded||!game||!renderer||!replay)return;
      const scene=liveEditScene(game),design=game.trainTest?.design||null;
      if(game===runtime.game&&scene===runtime.scene&&design===runtime.design)return;
      if(game!==runtime.game){
        for(const [key,value] of Object.entries(state.records('characters','headwear')||{})){
          replay.applyEdit.headwear(game,key,value);
        }
      }
      original.clear();
      replay.restoreScene(state,game,scene,original);
      Object.assign(runtime,{game,scene,design});
    }
  };
  state.load().then(async()=>{
    if(Object.keys(state.data.scenes).length)replay=await import('./live-edit-replay.mjs');
  }).catch(error=>{runtime.loadError=error;console.error(error);}).finally(()=>{
    loaded=true;
    toggle.disabled=false;
  });
  toggle.onclick=async()=>{
    if(opening||!loaded)return;
    opening=toggle.disabled=true;
    toggle.textContent='Loading…';
    try{
      const {LiveEditor}=await import('./live-editor.mjs');
      runtime.tick();
      editor=new LiveEditor(options,runtime);
      editor.tick();
      editor.setActive(getContext().available);
    }catch(error){
      console.error(error);
      toggle.textContent='Retry Edit';
    }finally{opening=toggle.disabled=false;}
  };
  return runtime;
}
