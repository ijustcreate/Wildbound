const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
if (!process.versions.electron) {
  const env = {...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  const result = require('node:child_process').spawnSync(
    path.join(root, 'node_modules/electron/dist/electron.exe'), [__filename, '--mute-audio'],
    {cwd: root, env, encoding: 'utf8', timeout: 180000}
  );
  process.stdout.write(result.stdout || '');
  process.stderr.write(result.stderr || '');
  process.exit(result.status ?? 1);
}

const {app, BrowserWindow} = require('electron');
const appRoot = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);
const out = path.join(root, 'test-output/case-dialogue', process.env.WILDBOUND_REPORT || 'source');
fs.mkdirSync(out, {recursive: true});
app.setPath('userData', fs.mkdtempSync(path.join(out, 'profile-')));
app.commandLine.appendSwitch('mute-audio');
const deadline = setTimeout(() => app.exit(1), 170000);
app.whenReady().then(async () => {
  const window = new BrowserWindow({show: false, width: 1080, height: 480,
    webPreferences: {backgroundThrottling: false}});
  const errors = [];
  window.webContents.setAudioMuted(true);
  window.webContents.on('console-message', event => { if (event.level === 'error') errors.push(event.message); });
  try {
    await window.loadFile(path.join(appRoot, 'index.html'));
    await window.webContents.executeJavaScript('wildboundBoot.ready');
    const result = await window.webContents.executeJavaScript(`(async () => {
      window.requestAnimationFrame = () => 0;
      const {Game}=await import('./src/core.mjs');
      const {SCOOBY_CASES}=await import('./src/scooby-case-layout.mjs');
      const {witnesses}=await import('./src/case-discoveries.mjs');
      const {npcDialoguePanel}=await import('./src/npc-dialogue-ui.mjs');
      const {dialogueDimensions}=await import('./src/universal-dialogue.mjs');
      const {controllerButtonNames}=await import('./src/controls.mjs');
      const {interactScoobyTunnel,scoobyMysteryAction}=await import('./src/scooby-tunnel-cases.mjs');
      const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Tester');
      g.persist=()=>{};
      const host=document.createElement('div');host.id='hero-overlays';
      document.getElementById('hero-overlays')?.removeAttribute('id');host.style.cssText='position:fixed;inset:0;z-index:99999;background:#203629';document.body.append(host);
      const button=(_,id,fn)=>{const b=document.createElement('button');b.onclick=fn;b.dataset.action=id;return b;};
      let checks=0;
      for(const room of Object.values(SCOOBY_CASES)){
        g.trainTest={design:{activeRoom:room.id},time:1};
        Object.assign(p,room.friends.velma);
        p.npcQuests={scoobyTunnel:{cases:{[room.id]:{stage:'search',clues:room.clues.map(c=>c.id)}}}};
        for(const [family,width] of [['keyboard',680],['xbox',360],['playstation',310],['switch',460]]){
          Object.assign(p,room.friends.velma);
          p.device=family==='keyboard'?family:'gamepad';p.controllerFamily=family;
          p.ui=null;interactScoobyTunnel(g,p);
          const panel=document.createElement('section');
          panel.className='hero-panel npc-dialogue-session npc-dialogue-compact';
          panel.style.cssText='width:'+width+'px;height:200px;left:0;top:0';
          host.replaceChildren(panel);
          const render=()=>{
            panel.replaceChildren();
            npcDialoguePanel(panel,g,p,button);
            const box=dialogueDimensions(panel,{width,height:200});panel.style.width=box.width+'px';panel.style.height=box.height+'px';panel.style.maxHeight=box.height+'px';
            const body=panel.querySelector('.npc-dialogue-body');
            if(!body.clientHeight||body.scrollWidth>body.clientWidth+2)throw Error('Overflow '+family+' '+body.scrollWidth+'/'+body.clientWidth);
            if(family!=='keyboard'&&!panel.querySelector('.npc-dialogue-help').textContent.includes(controllerButtonNames(family)[0]))throw Error('Controls '+family);
            const choices=[...panel.querySelectorAll('.npc-dialogue-choice')];
            for(const choice of choices){
              choice.scrollIntoView({block:'nearest'});
              const box=choice.getBoundingClientRect(),bounds=body.getBoundingClientRect();
              if(box.bottom>bounds.bottom+2||box.top<bounds.top-2)throw Error('Unreachable '+choice.innerText);
            }
            checks++;
            return action=>{
              const i=panel.npcDialogueView.choices.findIndex(c=>c.action===action);
              if(i<0)throw Error(action);
              choices[i].click();
            };
          };
          render()('note:'+room.clues[1].id);
          render()('back');
          render()('question');
          const click=render();
          click(panel.npcDialogueView.choices.find(c=>c.action.startsWith('retry:')).action);
          if(!p.ui.feedback)throw Error('Missing feedback');
          render();
          scoobyMysteryAction(g,p,'down');
          if(p.ui.index!==1)throw Error('Selection');
          scoobyMysteryAction(g,p,'close');
          const state=p.npcQuests.scoobyTunnel.cases[room.id];
          state.confirmed=[];
          for(const witness of witnesses(room,state,g.trainTest.time)){
            Object.assign(p,{x:witness.x,y:witness.y});
            interactScoobyTunnel(g,p);
            if(p.ui?.scoobyMystery!==witness.id)throw Error('Witness interaction '+witness.id);
            render()('try:0');
            if(p.ui.feedback)render()('try:1');
            render()('close');
          }
          if(state.confirmed.length!==3)throw Error('Witness assist');
          state.stage='solved';
          Object.assign(p,room.trap);
          interactScoobyTunnel(g,p);
          render()('confession');
          render()('close');
          state.stage='search';
          if(room.theme==='museum'){
            const {SCOOBY_PAW_LAYOUT:hub}=await import('./src/scooby-paw-layout.mjs');
            g.trainTest.design.activeRoom=hub.room;
            Object.assign(p,hub.returnStand.world);
            p.npcQuests.scoobyTunnel.attuned=true;
            p.npcQuests.scoobyPet={active:true};
            p.scoobyPet={kind:'scooby_doo',name:'Scooby',owner:p.id,ownerProfileId:p.profileId,hp:100,...hub.platform.world};
            interactScoobyTunnel(g,p);
            if(p.ui?.scoobyMystery!=='paw-board')throw Error('Missing selector');
            render()('gate:2');
            if(!p.ui?.notice)throw Error('No lock hint');
            render()('close');
            g.trainTest.design.activeRoom=room.id;
          }
        }
      }
      return checks;
    })()`);
    if(errors.length)throw Error(errors.join('\n'));
    console.log({dialogueChecks:result,rendererErrors:errors.length});
  } catch(error) {
    console.error(error.stack||error);
    app.exit(1);
    return;
  }
  clearTimeout(deadline);
  window.destroy();
  app.quit();
});
