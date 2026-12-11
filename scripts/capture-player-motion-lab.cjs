const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output/motion-lab-site/dist');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(root,'test-output/motion-lab-profile-')));
app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1200,height:900,webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('render-process-gone',(_,d)=>errors.push(d.reason));
 try{
  await win.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await win.webContents.executeJavaScript('window.wildboundBoot.ready');
  const data=await win.webContents.executeJavaScript(`(async()=>{
   const pm=await import('./src/player-motion.mjs'),{DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
   const {default:donor}=await import('./src/oathless-captain-data.mjs');
   const {applyIK}=await import('./src/ik.mjs');
   const actor={hp:100,appearance:{...DEFAULT_APPEARANCE},equipment:{},faceX:0,faceY:1};
   const model=pm.playerModelFor(actor,pm.playerMotion);
   if(!model.explorerTurnaround)throw Error('Expected current compact Explorer renderer');
   const original=JSON.stringify(pm.playerMotion);
   const actions={run:'run',walk:'walk',idle:'idle',jump_takeoff:'jump_start',land:'land',slash:'slash'};
   const count=48,size=128,images={},clips={};
   const selected=['pelvis','spine','chest','neck','head','shoulderL','elbowL','handL','shoulderR','elbowR','handR','hipL','kneeL','footL','toeL','hipR','kneeR','footR','toeR'];
   const compact=p=>Object.fromEntries(selected.filter(n=>p[n]).map(n=>[n,p[n].map(v=>+v.toFixed(4))]));
   for(const [action,sourceAction]of Object.entries(actions)){
    const clip=model.clips[action],dc=donor.clips[sourceAction];
    if(!clip||!dc)throw Error('Missing clip '+action);
    const current=document.createElement('canvas'),draft=document.createElement('canvas');
    current.width=draft.width=count*size;current.height=draft.height=8*size;
    const c=current.getContext('2d'),q=draft.getContext('2d');c.imageSmoothingEnabled=q.imageSmoothingEnabled=false;
    const poses=[],sourcePoses=[],draftPoses=[];
    for(let f=0;f<count;f++){
     const phase=f/(clip.loop?count:count-1),frame=phase*(clip.loop?clip.length:clip.length-1);
     Object.assign(actor,{animationAction:action,playerFrame:frame});
     const pose=pm.playerPose(actor,phase,model),sourcePose=pm.poseAt(donor,sourceAction,(f/(dc.loop?count:count-1))*(dc.loop?dc.length:dc.length-1));
     const study=structuredClone(pose);
     if(action==='walk'||action==='run'){
      const run=action==='run',ground=model.joints.footL.position[2],a=phase*Math.PI*2;
      const stretch=1+(run?.055:.025)*Math.sin(2*a),pelvis=study.pelvis[2];
      for(const [id,p]of Object.entries(study))if(!/^(hip|knee|foot|toe)/.test(id)){
       p[2]=pelvis+(p[2]-pelvis)*stretch;
       p[0]/=Math.sqrt(stretch);
      }
      for(const side of ['L','R']){
       const foot=study['foot'+side];foot[1]*=run?1.14:1.10;
       foot[2]=ground+Math.max(0,foot[2]-ground)*(run?1.55:1.35);
       for(const part of ['elbow','hand'])study[part+side][1]=study['shoulder'+side][1]+(study[part+side][1]-study['shoulder'+side][1])*(run?1.4:1.25);
      }
      applyIK(model,study,clip.ikDisabled||[]);
     }
     poses.push(compact(pose));sourcePoses.push(compact(sourcePose));draftPoses.push(compact(study));
     for(let d=0;d<8;d++){
      [actor.faceX,actor.faceY]=pm.directionVector(d);
      for(const [pen,p]of [[c,null],[q,study]]){
       pen.save();pen.translate(f*size+64,d*size+110);pen.scale(2,2);
       pm.drawPlayer(pen,actor,phase,model,p);pen.restore();
      }
     }
    }
    images[action]=current.toDataURL();images[action+'-study']=draft.toDataURL();
    clips[action]={sourceAction,loop:clip.loop,sourceLoop:dc.loop,duration:(clip.loop?clip.length:clip.length-1)/clip.fps,sourceDuration:donor.provenance.clips[sourceAction].duration,stride:clip.stride||null,poses,sourcePoses,draftPoses};
   }
   if(original!==JSON.stringify(pm.playerMotion))throw Error('Capture modified current player rig');
   return {images,clips,count,size,parents:Object.fromEntries(selected.filter(n=>donor.joints[n]).map(n=>[n,donor.joints[n].parent])),currentParents:Object.fromEntries(selected.filter(n=>model.joints[n]).map(n=>[n,model.joints[n].parent])),height:model.joints.head.position[2],sourceHeight:donor.joints.head.position[2],provenance:donor.provenance,appearance:actor.appearance,rigUnchanged:true};
  })()`);
  for(const [name,url]of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(url.split(',')[1],'base64'));
  delete data.images;
  data.capturedAt=new Date().toISOString();data.gitCommit=require('node:child_process').execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
  data.sourceModified=true;data.sourceHashes=Object.fromEntries(['src/player-motion.mjs','src/explorer-turnaround-rig.mjs','src/native-humanoid-base.mjs','src/oathless-captain-data.mjs','authored/rigs.json'].map(file=>[file,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')]));
  fs.writeFileSync(path.join(out,'capture.json'),JSON.stringify(data));
  console.log(JSON.stringify({clips:Object.keys(data.clips),poses:48*8*6*2,rigUnchanged:data.rigUnchanged,errors,out}));app.exit(errors.length?1:0);
 }catch(e){console.error(e);app.exit(1);}
});
