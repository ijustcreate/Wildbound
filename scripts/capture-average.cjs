const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output/scale-site/dist');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(root,'test-output/scale-profile-')));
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


   const actor={hp:100,appearance:{...DEFAULT_APPEARANCE},equipment:{},faceX:0,faceY:1};
   const model=pm.gameplayExplorer(pm.playerMotion,pm.playerModelFor({kind:'npc'}),pm.defaultNativePlayerMotion());
   if(!model.explorerTurnaround)throw Error('Expected current compact Explorer renderer');
   const original=JSON.stringify(pm.playerMotion);
   const {averageExplorer}=await import('./scripts/average-explorer.mjs');
   const halfway=averageExplorer(model,.5),unlined=structuredClone(halfway),size=192,images={},clips={};
   const {fallPose}=await import('./scripts/explorer-falls.mjs');
   const rigs=[['current',model],['halfway',halfway],['v2',unlined]];
   const {Parts}=await import('./test-output/scale-site/dist/parts.js');
   const partsPass=new Parts();
   const dolls={};
   function cleanEdges(c){
     const {width:w,height:h}=c.canvas;
     const image=c.getImageData(0,0,w,h),a=image.data;
     for(let i=3;i<a.length;i+=4)a[i]=a[i]<128?0:255;
     // Resolve isolated transparent pinholes and detached flecks at native resolution.
     const row=w*4;
     for(let i=row+7;i<a.length-row-4;i+=4){
       if(a[i]){
         if(!(a[i-4]||a[i+4]||a[i-row]||a[i+row]||a[i-row-4]||a[i-row+4]||a[i+row-4]||a[i+row+4]))a[i]=0;
       }else if(a[i-4]&&a[i+4]&&a[i-row]&&a[i+row])a.copyWithin(i-3,i-7,i-3);
     }
     c.putImageData(image,0,0);
     return a;
   }
   for(const [label,rig] of rigs){
     const atlas=document.createElement('canvas');atlas.width=72*(label==='current'?10:11);atlas.height=72*8;
     const pen=atlas.getContext('2d');pen.imageSmoothingEnabled=false;pen.__humanoidDetail=true;pen.__unlined=rig===unlined;
     const unit=3*rig.gameplayScale;

     const arm=rig.wowRebound.armArt*2+3.8;
     const shoulder=rig.joints.shoulderR.position[0],hip=rig.joints.hipR.position[0];
     dolls[label]={headScale:label==='current'?1:1.1,arm:arm*unit,shoulder:shoulder*unit,hip:hip*unit};
     for(let d=0;d<8;d++){
       Object.assign(actor,{animationAction:'idle',playerFrame:0});
       [actor.faceX,actor.faceY]=pm.directionVector(d);
       const pose=pm.playerPose(actor,0,rig);
       for(const side of ['L','R']){
         const sign=side==='L'?-1:1;
         for(const [id,h] of [['shoulder',32],['elbow',32-arm],['hand',32-2*arm],['hip',19],['knee',10],['foot',1]])
           pose[id+side]=[sign*(['shoulder','elbow','hand'].includes(id)?shoulder:hip),0,h];
       }
       pose.pelvis=[0,0,20];pose.chest=[0,0,28];
       let parts,points;
       pm.drawPlayer(pen,{...actor,_collectItemBody:(q,p)=>{parts=new Map(q.map(x=>[x.id,x.fn]));points=p}},0,rig,pose);
       const stamp=(col,joint,names,clip)=>{
         const pt=points[joint];pen.save();const pivot=col===0?34:24;pen.translate(col*72+36,d*72+pivot);
         pen.beginPath();pen.rect(-36,-pivot,72,72);pen.clip();
         pen.scale(unit,unit);pen.translate(-pt.x,-pt.y);
         if(clip){
           const knee=points['knee'+joint.at(-1)];
           pen.beginPath();
           pen.rect(pt.x-15,knee.y+(clip===1?-15:-.8),30,clip===1?15.5:16);
           if(rig.wowRebound.tailored){
             const radius=1.79*1.15*rig.wowRebound.legWidth;
             pen.moveTo(knee.x+radius,knee.y);
             pen.arc(knee.x,knee.y,radius,0,2*Math.PI);
           }
           pen.clip();
         }
         for(const id of names)parts.get(id)?.();
         pen.restore();
       };
       let fringe;
       if(label!=='current')pen.__fringe={capture:paint=>{fringe={paint,m:pen.getTransform()}}};
       stamp(0,'head',['Hair / nape and accessory','Head shape','Head and headwear']);
       if(fringe){
         const {paint,m}=fringe;
         pen.save();pen.setTransform(m.a,m.b,m.c,m.d,m.e+720,m.f);paint();pen.restore();
       }
       pen.__fringe=null;
       stamp(1,'chest',['Trouser seat','Body and pelvis']);
       for(const [i,side] of ['L','R'].entries()){
         stamp(2+i*4,'shoulder'+side,['Upper arm '+side]);
         stamp(3+i*4,'elbow'+side,['Forearm '+side]);
         stamp(4+i*4,'hip'+side,['Leg '+side],1);
         stamp(5+i*4,'knee'+side,['Leg '+side],2);
       }
     }
     if(label!=='current')cleanEdges(pen);
     images['doll-'+label]=atlas.toDataURL();
   }
   const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
   const punch=Array.from({length:halfway.clips.punch.length},(_,f)=>{
     Object.assign(actor,{animationAction:'punch',playerFrame:f});
     return pm.playerPose(actor,f/halfway.clips.punch.length,halfway);
   });
   for(const side of ['L','R']){
     const foot='foot'+side;
     if(punch.some(p=>dist(p[foot],punch[0][foot])>1e-6))throw Error('Punch foot moved '+side);
   }
   for(const f of [4,5]){
     const {shoulderR:s,elbowR:e,handR:h}=punch[f];
     if(Math.abs(dist(s,e)+dist(e,h)-dist(s,h))>1e-6)throw Error('Punch reach');
   }
   if(halfway.clips.dash.length/halfway.clips.dash.fps!==model.clips.dash.length/model.clips.dash.fps)
     throw Error('Dash timing');
   for(const action of ['idle','walk','run','jump_takeoff','land','slash','punch','dash','sleep','knockdown','collapse']){
    if(${!!process.env.TRACKS_ONLY}&&!['walk','run','slash'].includes(action))continue;
    if(${!!process.env.GAIT_ONLY}&&!['walk','jump_takeoff'].includes(action))continue;
    const baseline=action==='jump_takeoff'?167:151;
    const fall=['knockdown','collapse'].includes(action);
    const clip=fall?{length:action==='knockdown'?36:48,fps:24}:halfway.clips[action];
    if(!clip)continue;

    clips[action]={count:clip.length,fps:clip.fps};
    for(const [suffix,tilt] of (action==='walk'?[['',0],['-slow',-7],['-easy',-4.5],['-fast',5]]:[['',0]])){
    const output=action+suffix;
    const meta=suffix?(clips.walk[suffix]={}):clips[action];
    for(const [label,rig] of rigs){
     if(suffix&&label==="current")continue;
     const count=fall?clip.length:rig.clips[action].length;
     const heads=meta[label]=[],knees=[];
     const sheet=document.createElement('canvas');
     const cols=Math.min(24,count);sheet.width=size*cols;sheet.height=size*8*Math.ceil(count/cols);
     const c=sheet.getContext('2d');c.imageSmoothingEnabled=false;c.__unlined=rig===unlined;
     const mask=label==='v2'?document.createElement('canvas'):null;
     if(mask){mask.width=sheet.width;mask.height=sheet.height}
     for(let f=0;f<count;f++){
      Object.assign(actor,{animationAction:fall?'idle':action,playerFrame:fall?0:f,reviewFall:null});
      for(let d=0;d<8;d++){
       [actor.faceX,actor.faceY]=pm.directionVector(d);
       const phase=f/count;
       if(label!=='current'){
         // Positive pitch lifts the tips. Lag the crest of each step and
         // settle on impacts. Drive by clip time so scrubbing is deterministic.
         const cycle=phase*Math.PI*2;
         const angle=action==='idle'?.043*Math.sin(cycle*2-.92):
           action==='walk'?.079*Math.sin(cycle*2+1.04):
           action==='run'?.124*Math.sin(cycle*2-2.3):
           action==='sleep'?0:
           .12*Math.sin(cycle*1.8)*Math.sin(cycle*.5);
         c.__fringe={angle};
       }
       let pose=pm.playerPose(actor,phase,rig);
       if(tilt){
         // Pitch about the pelvis, keeping the gaze level and the entire
         // lower-body pose identical when scrubbing between speeds.
         const a=tilt*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
         const [,y,z]=pose.pelvis,neck=pose.neck.slice();
         for(const id of ['spine','chest','neck','shoulderL','shoulderR','elbowL','elbowR','handL','handR']){
           const [x,u,v]=pose[id];
           pose[id]=[x,y+(u-y)*c+(v-z)*s,z+(v-z)*c-(u-y)*s];
         }
         for(const id of ['head','headUp','headFront','earL','earR','nose','eyeL','eyeR','mouth','hair'])
           pose[id]=pose[id].map((n,i)=>n+pose.neck[i]-neck[i]);
       }
       if(fall){
         const result=fallPose(pose,action,f,d);
         pose=result.pose;
         for(const side of ['L','R']){
           const h=pose['hip'+side],k=pose['knee'+side],a=pose['foot'+side];
           const forward=v=>v[1]+(action==='knockdown'?.38:-.54)*v[0];
           const signed=(k[2]-h[2])*(forward(a)-forward(k))-(a[2]-k[2])*(forward(k)-forward(h));
           if(signed<-.00001)throw Error('Reverse knee '+[action,label,f,d,side]);
         }
         actor.reviewFall=result.settings;actor.animationAction='death';
       }
       if(action==='jump_takeoff'){
         // The takeoff clip carries a vertical root dip. Keep the planted
         // ankle above the stage until lift-off.
         const correction=Math.max(0,1.119-Math.min(pose.footL[2],pose.footR[2]));
         if(correction)for(const v of Object.values(pose))v[2]+=correction;
       }
       const h=pm.playerProjector(rig)(pose.head,d);
       heads.push([Math.round(96+h.x*3*rig.gameplayScale),Math.round(baseline+h.y*3*rig.gameplayScale)]);
       c.save();c.translate((f%cols)*size+96,(d+8*Math.floor(f/cols))*size+baseline);c.scale(3,3);
       const points=pm.drawPlayer(c,actor,phase,rig,pose);c.restore();
       if(mask){
         const m=partsPass.begin(size);m.__unlined=true;m.__fringe=c.__fringe;
         m.translate(96,baseline);m.scale(3,3);
         m.__partPass=(id,p)=>{
           const side=id.endsWith('R')?1:0;
           const arm=/arm/i.test(id);
           const group=/Head|Hair/.test(id)?6:arm?4+side:id.startsWith('Leg ')?2+side:1;
           const joint=arm&&p['shoulder'+id.slice(-1)];
           const pt=joint&&m.getTransform().transformPoint(joint);
           partsPass.stamp(group,pt?[pt.x,pt.y]:null);
         };
         pm.drawPlayer(m,actor,phase,rig,pose);
         mask.getContext('2d').drawImage(partsPass.map.canvas,(f%cols)*size,(d+8*Math.floor(f/cols))*size);
       }
       if(label!=='current')for(const side of ['L','R']){
         for(const joint of ['knee','foot','elbow']){
         const point=points[joint+side];
         knees.push({x:(f%cols)*size+96+point.x*3*rig.gameplayScale,
           y:(d+8*Math.floor(f/cols))*size+baseline+point.y*3*rig.gameplayScale,f,d,side,joint});}
       }
      }
     }
     // Check the whole joint core, since a connected silhouette can still
     // have missing pixels along a rotated thigh-to-shin seam.
     if(knees.length){
       const pixels=cleanEdges(c);
       for(const {x,y,f,d,side,joint} of knees){
         for(let j=Math.floor(y-4);j<=y+4;j++)for(let i=Math.floor(x-4);i<=x+4;i++)
           if(Math.hypot(i+.5-x,j+.5-y)<=(joint==='elbow'?2.75:joint==='foot'?2.25:4)&&pixels[(j*sheet.width+i)*4+3]<250)
             throw Error(joint+' gap '+[action,f,d,side,i,j]);
       }
     }
     if(mask)images[output+'-parts']=mask.toDataURL();
     images[output+'-'+label]=sheet.toDataURL();
    }
    }
   }
   if(original!==JSON.stringify(pm.playerMotion))throw Error('Changed source');
   return {images,clips,dolls,size,rigUnchanged:true};  })()`);
  if(process.env.TRACKS_ONLY||process.env.GAIT_ONLY){
    const prev=JSON.parse(fs.readFileSync(path.join(out,'capture.json')));
    data.dolls={...prev.dolls,...data.dolls};
    for(const k in data.clips)data.clips[k]={...prev.clips[k],...data.clips[k]};
    data.clips={...prev.clips,...data.clips};
  }
  delete data.dolls.v3;
  for(const clip of Object.values(data.clips))delete clip.v3;
  for(const [name,url]of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(url.split(',')[1],'base64'));
  delete data.images;
  data.capturedAt=new Date().toISOString();data.gitCommit=require('node:child_process').execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
  data.sourceModified=true;data.sourceHashes=Object.fromEntries(['scripts/chart-explorer.mjs','scripts/average-explorer.mjs','scripts/halfway-motion.mjs','scripts/explorer-falls.mjs','src/explorer-turnaround-art.mjs','src/explorer-pixel-parts.mjs','src/explorer-sleep.mjs','src/player-motion.mjs','src/explorer-turnaround-rig.mjs','src/native-humanoid-base.mjs','src/oathless-captain-data.mjs','authored/rigs.json'].map(file=>[file,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')]));
  fs.writeFileSync(path.join(out,'capture.json'),JSON.stringify(data));
  console.log(JSON.stringify({clips:Object.keys(data.clips),frames:Object.values(data.clips).map(c=>c.count),rigUnchanged:data.rigUnchanged,errors,out}));app.exit(errors.length?1:0);
 }catch(e){console.error(e);app.exit(1);}
});



