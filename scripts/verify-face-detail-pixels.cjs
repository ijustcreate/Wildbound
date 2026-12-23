const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root,label=process.env.WILDBOUND_TEST_LABEL||'source',baseline=process.argv.includes('--baseline');
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio',...process.argv.slice(2)],{cwd:root,env,encoding:'utf8',timeout:180000});console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-face-detail-')));
app.commandLine.appendSwitch('mute-audio');app.disableHardwareAcceleration();app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1280,height:850,useContentSize:true,webPreferences:{offscreen:true}});win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),160000);
 try{await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');
 const data=await win.webContents.executeJavaScript('('+verify.toString()+')('+JSON.stringify(baseline)+')');
 const out=path.join(root,'test-output','face-detail-pixels',label);fs.mkdirSync(out,{recursive:true});
 for(const [name,image]of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(image.split(',')[1],'base64'));
 delete data.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1);}
});
async function verify(baseline){
 window.requestAnimationFrame=()=>0;
 const [{drawCreationPreview},{FACE_STYLES,DEFAULT_APPEARANCE},{directionVector},{Renderer}]=await Promise.all([import('./src/creation-preview.mjs'),import('./src/appearance.mjs'),import('./src/player-motion.mjs'),import('./src/render.mjs')]);
 const styles=['classic','freckles','scar','stubble','warpaint','brinebell_broad','glasses',...(!baseline?['glasses_round','glasses_rect','sunglasses','long_beard']:[])],skins=['#f2d6b3','#d9ab76','#865437'],images={},checks=[];
 const ok=(v,s)=>{if(!v)throw Error(s);checks.push(s)};
 const c2=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;let c=a.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=false;return [a,c];};
 const look=(face,skin,hair)=>({...DEFAULT_APPEARANCE,skin,face,hair,facialHair:face==='stubble'?'stubble':face==='long_beard'?'longbeard':'none',hairColor:'#593923',eyeColor:'#506c59'});
 // True creator preview at UI scale. All rotations, 3 skin tones, bald and crop.
 for(const [i,skin]of skins.entries()){
 const [sheet,ctx]=c2(8*116,styles.length*126);ctx.fillStyle='#122b23';ctx.fillRect(0,0,sheet.width,sheet.height);
 for(const [row,face]of styles.entries())for(let d=0;d<8;d++){
  const [tile,c]=c2(116,112);drawCreationPreview(c,look(face,skin,'crop'),{width:116,height:112,mode:'face',direction:d,time:0});
  ctx.drawImage(tile,d*116,row*126);ctx.fillStyle='#f2dab2';ctx.font='10px sans-serif';ctx.fillText(d===0?face:String(d),d*116+3,row*126+123);
 }
 images['creator-skin-'+i]=sheet.toDataURL();
 }
 const [bald,bc]=c2(8*116,styles.length*126);bc.fillStyle='#122b23';bc.fillRect(0,0,bald.width,bald.height);
 for(const [row,face]of styles.entries())for(let d=0;d<8;d++){
 const [tile,c]=c2(116,112);drawCreationPreview(c,look(face,skins[1],'none'),{width:116,height:112,mode:'face',direction:d,time:0});bc.drawImage(tile,d*116,row*126);bc.fillStyle='#f2dab2';bc.font='10px sans-serif';bc.fillText(d===0?face:String(d),d*116+3,row*126+123);}
 images['creator-bald']=bald.toDataURL();
 // Actual game renderer at stock 43; nearest-neighbor review crop at 3x.
 const [native,ctx]=c2(8*120,styles.length*174);ctx.fillStyle='#122b23';ctx.fillRect(0,0,native.width,native.height);
 const [dummy]=c2(160,160);const renderer=new Renderer(dummy,wildboundPolishTest.assets);
 for(const [row,face]of styles.entries())for(let d=0;d<8;d++){
  const [tile,c]=c2(72,72),[faceX,faceY]=directionVector(d);
  const actor={x:36,y:56,hp:100,maxHp:100,id:row*8+d+1,sprite:'player',kind:'player',isPlayer:true,device:'keyboard',appearance:look(face,skins[1],'crop'),equipment:{},faceX,faceY,animationAction:'idle',stockExplorerPreview:true};
  renderer.animator.draw(c,actor,0,43);const pixels=c.getImageData(0,0,72,72).data;
  ok(pixels.some((v,i)=>i%4===3&&v!==0),'native actor '+face+' '+d);
  ctx.drawImage(tile,0,0,72,72,d*120+24,row*174,72,72);
  ctx.drawImage(tile,23,17,26,23,d*120+16,row*174+75,78,69);
  ctx.fillStyle='#f2dab2';ctx.font='10px sans-serif';ctx.fillText(d===0?face:String(d),d*120+3,row*174+160);
 }
 images['native-gameplay']=native.toDataURL();
 if(!baseline){
  ok(styles.slice(-4).every(id=>FACE_STYLES[id]),'Four new creator choices registered and existing IDs retained');
  const {beardSway}=await import('./src/long-beard-art.mjs');
 for(let d=0;d<8;d++){
   ok(beardSway(d,{action:'idle',phase:.4})===0,'Idle beard fixed '+d);
   const seq=new Set(Array.from({length:8},(_,i)=>beardSway(d,{action:'run',phase:i/8})));
   ok(d>=3&&d<=5?seq.size===1:seq.size>1,'Movement beard sway '+d);
 }
 const [motionSheet,mc]=c2(8*114,4*150);mc.fillStyle='#122b23';mc.fillRect(0,0,motionSheet.width,motionSheet.height);
 for(let row=0;row<4;row++)for(let d=0;d<8;d++){
  const [tile,c]=c2(72,72),[faceX,faceY]=directionVector(d),actor={x:36,y:56,hp:100,maxHp:100,id:1000+row*8+d,sprite:'player',kind:'player',isPlayer:true,device:'keyboard',appearance:look('long_beard',skins[1],'crop'),equipment:{},faceX,faceY,animationAction:row===0?'idle':'run',playerFrame:row===0?0:(row-1)*3,moving:row>0,stockExplorerPreview:true};
  renderer.animator.draw(c,actor,row*.2,43);mc.drawImage(tile,0,0,72,72,d*114+21,row*150,72,72);mc.drawImage(tile,24,18,24,30,d*114+3,row*150+68,48,60);mc.fillStyle='#f2dab2';mc.font='10px sans-serif';mc.fillText(d===0?(row===0?'idle':'run '+row):String(d),d*114+2,row*150+144);
 }
 images['long-beard-motion']=motionSheet.toDataURL();
 const {lobby,first}=window.previewCharacterSelect(),state=lobby.state.members.get(first.id);
 state.panel='create';state.focus=0;state.creationLook={...DEFAULT_APPEARANCE,face:'classic',facialHair:'none'};lobby.renderPanel(first);
 const b=lobby.nodes.get(first.id);
 const row=[...b.querySelectorAll('.creation-select-row')].find(x=>x.textContent.startsWith('Face details'));row.click();
 const next=b.querySelector('[aria-label="Next face details"]'),view=b.querySelector('[aria-label="Rotate character view"]'),canvas=b.querySelector('.creation-preview-stage canvas');
 ok(next&&view&&canvas,'Actual creator face controls live');
 const found=new Set;for(let i=0;i<Object.keys(FACE_STYLES).length+1;i++){
   const id=state.creationLook.face;if(styles.slice(-4).includes(id)){
    found.add(id);const directions=new Set;for(let j=0;j<8;j++){view.click();directions.add(canvas.dataset.direction);}
    ok(directions.size===8,'Actual creator rotation '+id);
   }next.click();
  }
  ok(found.size===4,'Actual creator selects all round, rectangle, sunglasses and long beard');
  for(let i=0;i<Object.keys(FACE_STYLES).length&&state.creationLook.face!=='long_beard';i++)next.click();
  ok(state.creationLook.face==='long_beard'&&state.creationLook.facialHair==='longbeard','Creator long beard selects matching facial hair');
  const name=b.querySelector('[aria-label="Explorer name"]');name.value='Beard QA Explorer';name.dispatchEvent(new Event('input'));b.querySelector('.creation-primary').click();
  const saved=wildboundPolishTest.profiles.data.heroes.find(h=>h.name==='Beard QA Explorer');ok(saved?.appearance?.face==='long_beard'&&saved.appearance.facialHair==='longbeard','Actual profile save retains long beard');
 }
 return {checks:checks.filter(x=>!x.startsWith('native actor')),nativeChecks:checks.filter(x=>x.startsWith('native actor')).length,images};
}

