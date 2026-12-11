const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output/motion-lab-site/dist');
const hash=()=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'authored/rigs.json'))).digest('hex'),before=hash();
app.setPath('userData',fs.mkdtempSync(path.join(root,'test-output/wow-rebind-profile-')));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1200,height:900,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 try{await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('window.wildboundBoot.ready');
 const result=await w.webContents.executeJavaScript(`(async()=>{
  const pm=await import('./src/player-motion.mjs'),{DEFAULT_APPEARANCE}=await import('./src/appearance.mjs'),{RIG_SUBJECTS}=await import('./src/rig-subjects.mjs');
  const {default:source}=await import('./src/oathless-captain-data.mjs'),{WOW_EXPLORER_ACTIONS}=await import('./src/wow-explorer-rebind.mjs');
  const m=RIG_SUBJECTS.wow_explorer_rebind.data,actor={hp:100,appearance:{...DEFAULT_APPEARANCE},equipment:{},rigOverride:true};
  const images={},clips={},size=160,count=48;let maxLegError=0,maxArmDirectionError=0;
  for(const [action,sourceAction]of Object.entries(WOW_EXPLORER_ACTIONS)){
   const clip=m.clips[action],canvas=Object.assign(document.createElement('canvas'),{width:size*count,height:size*8}),c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
   const poses=[];
   for(let f=0;f<count;f++){
    const phase=f/(clip.loop?count:count-1),frame=phase*(clip.loop?clip.length:clip.length-1),p=pm.poseAt(m,action,frame),s=pm.poseAt(source,sourceAction,frame);
    if(!Object.values(p).flat().every(Number.isFinite))throw Error('Nonfinite pose');
    for(const id of ['pelvis','hipL','hipR','kneeL','kneeR','footL','footR','toeL','toeR'])maxLegError=Math.max(maxLegError,...p[id].map((v,i)=>Math.abs(v-s[id][i])));
    for(const id of ['elbowL','elbowR','handL','handR']){const parent=m.joints[id].parent,a=p[id].map((v,i)=>v-p[parent][i]),b=s[id].map((v,i)=>v-s[parent][i]);maxArmDirectionError=Math.max(maxArmDirectionError,...a.map((v,i)=>Math.abs(v/Math.hypot(...a)-b[i]/Math.hypot(...b))))}
    poses.push(Object.fromEntries(Object.entries(p).map(([id,v])=>[id,v.map(n=>+n.toFixed(5))])));
    actor.animationAction=action;actor.playerFrame=frame;
    for(let d=0;d<8;d++){[actor.faceX,actor.faceY]=pm.directionVector(d);c.save();c.translate(f*size+80,d*size+142);c.scale(2,2);pm.drawPlayer(c,actor,phase,m,p);c.restore()}
   }
   images[action+'-rebound']=canvas.toDataURL();clips[action]={poses,duration:(clip.loop?clip.length:clip.length-1)/clip.fps,loop:clip.loop};
  }
  if(maxLegError>1e-8||maxArmDirectionError>1e-8)throw Error('Source movement altered '+maxLegError+' '+maxArmDirectionError);
  const {RigStudio}=await import('./src/player-studio.mjs');const studio=new RigStudio(()=>{throw Error('Unexpected shared save')});studio.setSubject('wow_explorer_rebind');const host=document.createElement('div');document.body.append(host);studio.mount(host);studio.animate(0);if(studio.subject!=='wow_explorer_rebind'||!host.querySelector('.ps-subject'))throw Error('Studio selection');

  return {images,model:m,clips,size,origin:[80,142],scale:2,parents:Object.fromEntries(Object.entries(m.joints).map(([id,j])=>[id,j.parent])),height:m.joints.head.position[2],checks:{samples:48*8*6,maxLegError,maxArmDirectionError,studio:true}};
 })()`);
 for(const [name,url]of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(url.split(',')[1],'base64'));delete result.images;
 fs.writeFileSync(path.join(out,'wow-explorer-rig.json'),JSON.stringify(result.model));delete result.model;
 result.capturedAt=new Date().toISOString();result.sharedRigUnchanged=hash()===before;if(!result.sharedRigUnchanged)throw Error('Shared rig changed');
 fs.writeFileSync(path.join(out,'rebound.json'),JSON.stringify(result));fs.writeFileSync(path.join(root,'test-output/wow-rebind-qa.json'),JSON.stringify(result.checks,null,2));console.log(JSON.stringify(result.checks));app.exit(0);
 }catch(e){fs.writeFileSync(path.join(root,'test-output/wow-rebind-error.txt'),String(e.stack));console.error(e);app.exit(1)}
});
