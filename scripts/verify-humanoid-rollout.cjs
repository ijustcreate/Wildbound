const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const game=path.resolve(process.argv.slice(2).find(arg=>!arg.startsWith('--'))||root);
const out=path.join(root,'test-output');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'humanoid-rollout-')));
app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
  const win=new BrowserWindow({show:false,width:1240,height:860,webPreferences:{offscreen:true}});
  win.webContents.setAudioMuted(true);
  const errors=[];
  win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
  try{
    await win.loadFile(path.join(game,'index.html'),{query:{tools:'1'}});
    await win.webContents.executeJavaScript('window.wildboundBoot.ready');
    const result=await win.webContents.executeJavaScript(`(async()=>{
      const {RIG_SUBJECTS}=await import('./src/rig-subjects.mjs');
      const {drawPlayer,playerModelFor,playerMotion,playerPose,poseAt,directionVector}=await import('./src/player-motion.mjs');
      const {EXPLORER_LOOKS}=await import('./src/appearance.mjs');
      const {drawStorageRobot}=await import('./src/robot-art.mjs');
      const spec=[
        ['player','Explorer',EXPLORER_LOOKS.Explorer],['player','Sunward',EXPLORER_LOOKS.Sunward],
        ['player','River',EXPLORER_LOOKS.River],['player','Flint',EXPLORER_LOOKS.Flint],
        ['villager','Village resident'],['brinebell_fenna','Brinebell · Fenna'],['brinebell_tam','Brinebell · Tam'],
        ['alan','Alan'],['oathless_captain','Oathless Captain'],['safari_hunter','Safari Hunter'],
        ['hunter','Night Hunter'],['alley_goblin','Alley Goblin'],['shore_goblin','Shore Goblin'],
        ['skeleton','Skeleton'],['zombie','Zombie'],['ghost','Ghost'],
        ['grim_reaper','Grim Reaper'],['necromancer','Necromancer'],['banshee_queen','Banshee Queen'],
        ['succubus','Succubus'],['imp','Imp'],['robot','Storage Robot'],
      ];
      const canvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
      const sample=canvas(128,144),pen=sample.getContext('2d',{willReadFrequently:true});
      const sheet=canvas(1200,Math.ceil(spec.length/4)*154),out=sheet.getContext('2d');
      out.fillStyle='#102622';out.fillRect(0,0,sheet.width,sheet.height);
      out.imageSmoothingEnabled=false;
      const renders=[];
      for(const [i,[id,label,appearance]] of spec.entries()){
        const subject=RIG_SUBJECTS[id],shortlist=['idle','walk','run',subject?.clip].filter(Boolean);
        let count=0;
        for(let direction=0;direction<8;direction++){
          const [faceX,faceY]=directionVector(direction);
          for(const action of new Set(shortlist)){
            pen.resetTransform();pen.clearRect(0,0,128,144);
            pen.setTransform(2,0,0,2,64,114);
            const actor={sprite:id,kind:id==='player'?'player':id,hp:100,appearance,faceX,faceY,moving:action!=='idle',animationAction:action,playerFrame:1};
            if(id==='robot')drawStorageRobot(pen,{x:0,y:0},{roomX:faceX,roomY:faceY},0);
            else if(subject)subject.draw(pen,actor,0,subject.data);
            else throw Error('Missing humanoid '+id);
            if(!pen.getImageData(0,0,128,144).data.some((v,i)=>i%4===3&&v))throw Error('Empty '+id+'/'+action+'/'+direction);
            if(direction===1&&action==='idle'){
              const x=i%4*300,y=Math.floor(i/4)*154;
              out.drawImage(sample,x+53,y+1,150,137);
              out.fillStyle='#f8e5c7';out.font='15px system-ui';out.fillText(label,x+24,y+143);
            }
            count++;
          }
        }
        renders.push({id,label,count});
      }
      const visitor={kind:'npc',sprite:'captain',appearance:EXPLORER_LOOKS.River,faceX:0,faceY:1,hp:100,animationAction:'walk'};
      const selected=playerModelFor(visitor,playerMotion);
      if(!selected.explorerTurnaround)throw Error('Ordinary world humanoid missed the live rig');
      const stand=playerPose({...visitor,animationAction:'idle',playerFrame:0},0,playerMotion).pelvis[2],walk=[];
      for(let f=0;f<selected.clips.walk.length;f+=.25)walk.push(playerPose({...visitor,playerFrame:f},0,playerMotion).pelvis[2]);
      if(Math.min(...walk)<stand-.45)throw Error('Walk still squats below standing height');
      return {renders,walkMin:Math.min(...walk),stand,poseCount:renders.reduce((n,r)=>n+r.count,0),image:sheet.toDataURL()};
    })()`);
    const {image,...report}=result;
    fs.writeFileSync(path.join(out,'humanoid-rollout.png'),Buffer.from(image.split(',')[1],'base64'));
    fs.writeFileSync(path.join(out,'humanoid-rollout-report.json'),JSON.stringify({...report,errors},null,2));
    console.log(JSON.stringify({...report,errors}));
    app.exit(errors.length?1:0);
  }catch(error){fs.writeFileSync(path.join(out,'humanoid-rollout-error.txt'),String(error.stack)+'\n'+JSON.stringify(errors));console.error(error,errors);app.exit(1);}
});
