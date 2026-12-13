const {app,BrowserWindow}=require('electron');
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output');
app.disableHardwareAcceleration();
app.setPath('userData',path.join(out,'character-select-'+randomUUID()));
app.whenReady().then(async()=>{
  const w=new BrowserWindow({show:false,width:1440,height:940,webPreferences:{offscreen:true}});
  w.webContents.setAudioMuted(true);
  try{
    await w.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
    await w.webContents.executeJavaScript('window.wildboundBoot.ready');
    const check=async code=>w.webContents.executeJavaScript(code);
    const bindings=await check(`(()=>Object.fromEntries([...document.querySelectorAll('#mapping-fields select')].map(e=>[e.dataset.mapping,Number(e.value)])))()`);
    if(bindings.attack!==2||bindings.jump!==0||bindings.interact!==3)throw Error('Gameplay button bindings did not load '+JSON.stringify(bindings));
    let result=await check(`(()=>{window.characterPreview=window.previewCharacterSelect();const {lobby,first}=window.characterPreview;const panel=lobby.nodes.get(first.id),area=lobby.panels.getBoundingClientRect(),box=panel.getBoundingClientRect();return {area:{x:area.x,width:area.width},box:{x:box.x,width:box.width},buttons:[...panel.querySelectorAll('button')].map(b=>b.textContent),stage:!!panel.querySelector('.lobby-character-stage'),scroll:panel.scrollHeight-panel.clientHeight};})()`);
    if(Math.abs(result.box.x+result.box.width/2-result.area.x-result.area.width/2)>2)throw Error('Solo select not centered '+JSON.stringify(result));
    if(!result.stage||!result.buttons.includes('Delete')||!result.buttons.includes('Back')||result.scroll>2)throw Error('Select content missing or scrolling '+JSON.stringify(result));
    const motion=await check(`(async()=>{
      const {lobby,first}=window.characterPreview,panel=lobby.nodes.get(first.id);
      const [left,right]=panel.querySelectorAll('[data-turn]'),view=panel._idlePreview;
      if(panel.querySelector('.lobby-focus')?.textContent!=='Choose')throw Error('Incorrect default selection');
      const angles=new Set(),frames=new Set();
      for(let i=0;i<8;i++){
        right.click();lobby.paintIdlePreview(panel,0);angles.add(view.canvas.toDataURL());
      }
      left.click();if(view.direction!==7)throw Error('Turn wrap failed');
      lobby.key({target:panel,code:'KeyE',key:'e',preventDefault(){}});
      if(view.direction!==0)throw Error('Keyboard turn failed');
      for(let i=0;i<12;i++){
        await new Promise(r=>setTimeout(r,100));frames.add(view.canvas.toDataURL());
      }
      return [angles.size,frames.size];
    })()`);
    console.log('Directions and live frames',motion);
    if(motion[0]!==8||motion[1]<2)throw Error('Static preview');
    fs.mkdirSync(out,{recursive:true});await new Promise(r=>setTimeout(r,120));fs.writeFileSync(path.join(out,'character-select-solo.png'),(await w.webContents.capturePage()).toPNG());
    const movement=await check(`(()=>{const {lobby,first,join}=window.characterPreview;const panel=lobby.nodes.get(first.id),before=panel.getBoundingClientRect().x;
      const second=join(),other=lobby.nodes.get(second.id);
      const pad={index:0,id:'Nintendo Switch Pro Controller',buttons:[],axes:[0,0]};
      pad.buttons[4]={pressed:true};lobby.controller(pad,[]);lobby.controller(pad,[false,false,false,false,true]);
      if(other._idlePreview.direction!==7||panel._idlePreview.direction!==0)throw Error('Shoulder input leaked or repeated');
      if(other.querySelector('[data-turn]').dataset.key!=='L')throw Error('Switch labels');
      pad.buttons[4].pressed=false;pad.buttons[5]={pressed:true};lobby.controller(pad,[]);
      if(other._idlePreview.direction!==0)throw Error('Right shoulder failed');
      return {before,after:panel.getBoundingClientRect().x,transition:getComputedStyle(panel).transitionDuration};})()`);
    await new Promise(r=>setTimeout(r,1150));
    const after=await check(`(()=>{const {lobby,first}=window.characterPreview;return lobby.nodes.get(first.id).getBoundingClientRect().x})()`);
    if(!(after<movement.before-100)||!movement.transition.includes('1s'))throw Error('Join movement missing '+JSON.stringify({movement,after}));
    fs.writeFileSync(path.join(out,'character-select-two-players.png'),(await w.webContents.capturePage()).toPNG());
    const modal=await check(`(()=>{const {lobby,first}=window.characterPreview;const panel=lobby.nodes.get(first.id);[...panel.querySelectorAll('button')].find(b=>b.textContent==='Delete').click();const next=lobby.nodes.get(first.id);return {buttons:[...next.querySelectorAll('button')].map(b=>b.textContent),focus:next.querySelector('.lobby-focus')?.textContent};})()`);
    if(modal.focus!=='Cancel'||modal.buttons[0]!=='Cancel')throw Error('Delete did not default to Cancel '+JSON.stringify(modal));
    const deletion=await check(`(async()=>{const {lobby,first,hero}=window.characterPreview;lobby.navigate(first,{accept:true},'keyboard');if(!lobby.profiles.data.heroes.some(h=>h.id===hero.id))throw Error('Cancel deleted character');[...lobby.nodes.get(first.id).querySelectorAll('button')].find(b=>b.textContent==='Delete').click();lobby.navigate(first,{y:1},'keyboard');if(lobby.nodes.get(first.id).querySelector('.lobby-focus')?.textContent!=='Delete character')throw Error('Cannot move focus to confirm');lobby.navigate(first,{accept:true},'keyboard');for(let i=0;i<40&&lobby.state.members.get(first.id).panel!=='choose';i++)await new Promise(r=>setTimeout(r,25));return {removed:!lobby.profiles.data.heroes.some(h=>h.id===hero.id),panel:lobby.state.members.get(first.id).panel};})()`);
    if(!deletion.removed||deletion.panel!=='choose')throw Error('Confirm did not delete test character '+JSON.stringify(deletion));
    await check(`(()=>{const {lobby,first}=window.characterPreview;[...lobby.nodes.get(first.id).querySelectorAll('button')].find(b=>b.textContent==='+ New character').click();})()`);
    const creator=await check(`(()=>{const {lobby,first}=window.characterPreview;const panel=lobby.nodes.get(first.id);return {height:panel.clientHeight,scroll:panel.scrollHeight-panel.clientHeight,bodyScroll:panel.querySelector('.creation-body').scrollHeight-panel.querySelector('.creation-body').clientHeight,buttons:[...panel.querySelectorAll('button')].map(b=>b.textContent)};})()`);
    if(creator.scroll>2||creator.bodyScroll>2)throw Error('Creator is scrolling '+JSON.stringify(creator));
    await new Promise(r=>setTimeout(r,120));fs.writeFileSync(path.join(out,'character-creator.png'),(await w.webContents.capturePage()).toPNG());
    const hair=await check(`(()=>{const {lobby,first}=window.characterPreview;const panel=lobby.nodes.get(first.id);[...panel.querySelectorAll('.creation-select-row')].find(b=>b.textContent.startsWith('Hair style')).click();const popup=panel.querySelector('.creation-inline-controls:not([hidden]) .creation-carousel-count');return {choice:popup.querySelector('.creation-carousel-name')?.textContent,count:popup.lastElementChild?.textContent,scroll:popup.scrollHeight-popup.clientHeight,preview:lobby.nodes.get(first.id).querySelector('canvas[aria-label="Explorer appearance preview"]').getBoundingClientRect().height};})()`);
    if(!hair.choice||hair.count!=='2 / 25'||hair.scroll>2)throw Error('Hair carousel failed '+JSON.stringify(hair));
    await new Promise(r=>setTimeout(r,120));fs.writeFileSync(path.join(out,'character-hair-carousel.png'),(await w.webContents.capturePage()).toPNG());
    await check(`(()=>{const {lobby,first}=window.characterPreview;const panel=lobby.nodes.get(first.id);panel.querySelector('.creation-inline-controls:not([hidden]) .creation-inline-done').click();[...panel.querySelectorAll('.creation-select-row')].find(b=>b.textContent.startsWith('Face details')).click();})()`);
    const face=await check(`(()=>{const {lobby,first}=window.characterPreview;const popup=lobby.nodes.get(first.id).querySelector('.creation-inline-controls:not([hidden]) .creation-carousel-count');return {choice:popup.querySelector('.creation-carousel-name')?.textContent,count:popup.lastElementChild?.textContent,scroll:popup.scrollHeight-popup.clientHeight};})()`);
    if(face.count!=='1 / 13'||face.scroll>2)throw Error('Face carousel failed '+JSON.stringify(face));
    await new Promise(r=>setTimeout(r,120));fs.writeFileSync(path.join(out,'character-face-carousel.png'),(await w.webContents.capturePage()).toPNG());
    w.setSize(1000,700);await new Promise(r=>setTimeout(r,250));
    const compact=await check(`(()=>{const {lobby,first}=window.characterPreview;const panel=lobby.nodes.get(first.id),popup=panel.querySelector('.creation-inline-controls:not([hidden]) .creation-carousel-count');return {panel:panel.scrollHeight-panel.clientHeight,popup:popup.scrollHeight-popup.clientHeight,preview:lobby.nodes.get(first.id).querySelector('canvas[aria-label="Explorer appearance preview"]').getBoundingClientRect().height};})()`);
    if(compact.panel>2||compact.popup>2)throw Error('Compact picker is scrolling '+JSON.stringify(compact));
    fs.writeFileSync(path.join(out,'character-face-carousel-1000.png'),(await w.webContents.capturePage()).toPNG());
    await check(`(()=>{const {lobby,first}=window.characterPreview;const panel=lobby.nodes.get(first.id);panel.querySelector('.creation-inline-controls:not([hidden]) .creation-inline-done').click();})()`);
    const compactCreator=await check(`(()=>{const {lobby,first}=window.characterPreview;const panel=lobby.nodes.get(first.id);return {panel:panel.scrollHeight-panel.clientHeight,body:panel.querySelector('.creation-body').scrollHeight-panel.querySelector('.creation-body').clientHeight};})()`);
    if(compactCreator.panel>2||compactCreator.body>2)throw Error('Compact creator is scrolling '+JSON.stringify(compactCreator));
    await new Promise(r=>setTimeout(r,120));fs.writeFileSync(path.join(out,'character-creator-1000.png'),(await w.webContents.capturePage()).toPNG());
    console.log(JSON.stringify({bindings,result,movement,after,modal,deletion,creator,hair,face,compact,compactCreator}));
    app.exit(0);
  }catch(error){console.error(error);app.exit(1);}
});
