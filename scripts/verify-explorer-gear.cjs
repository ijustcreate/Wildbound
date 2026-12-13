const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),out=path.join(root,'test-output','explorer-gear');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{offscreen:true}});
 win.webContents.setAudioMuted(true);
 await win.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
 await win.webContents.executeJavaScript('window.wildboundBoot.ready');
 const render=async()=>{
  const {drawPlayer}=await import('./src/player-motion.mjs');
  const {ITEMS}=await import('./src/items.mjs');
  const {DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
  const {GREYHAVEN_RESIDENT_PROFILES}=await import('./src/wild-castle-residents.mjs');
  const actor={hp:10,stockExplorerPreview:true,animationAction:'idle',appearance:DEFAULT_APPEARANCE};
  const sheets={};
  function sheet(name,list,cols,scale,check){
   const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
   const w=52*scale,h=55*scale;
   canvas.width=w*cols;canvas.height=h*Math.ceil(list.length/cols);
   c.fillStyle='#70847a';c.fillRect(0,0,canvas.width,canvas.height);
   list.forEach(({a,d=0,t=.5,label},i)=>{
    const x=i%cols*w,y=Math.floor(i/cols)*h;
    c.save();c.translate(x+w/2,y+45*scale);c.scale(scale,scale);
    drawPlayer(c,{...actor,...a,faceX:-Math.sin(d*Math.PI/4),faceY:Math.cos(d*Math.PI/4)},t);
    check?.(d);
    c.restore();c.fillStyle='#fff';c.font='10px sans-serif';c.textAlign='center';c.fillText(label||'',x+w/2,y+h-4,w-4);
   });
   sheets[name]=canvas.toDataURL().split(',')[1];
  }
  const items=Object.entries(ITEMS).filter(([,v])=>v.slot?.startsWith('hand'));
  sheet('hands',items.map(([id,v])=>({a:{equipment:{[v.slot]:id}},label:id})),10,2);
  const models=[{equipment:{hand1:'starter_sword',hand2:'starter_shield',cape:'cape'}},{equipment:{hand1:'bow'}},{equipment:{hand1:'cursed_axe'}},{equipment:{hand1:'scythe'}},{equipment:{hand1:'reaper_scythe'}},GREYHAVEN_RESIDENT_PROFILES.find(a=>a.id==='greyhaven-dracula')].filter(Boolean);
  sheet('views',models.flatMap(a=>Array.from({length:8},(_,d)=>({a,d}))),8,3);
  const {explorerIdleBeat}=await import('./src/explorer-idle.mjs');
  sheet('loop',Array.from({length:21},(_,i)=>({a:{...models[0],explorerIdle:explorerIdleBeat(i/2)},t:i/2})),7,2);
  const {playerModelFor}=await import('./src/player-motion.mjs');
  const model=playerModelFor(actor);
  const {renderLayers}=await import('./src/render-order.mjs');
  const count={...GREYHAVEN_RESIDENT_PROFILES.find(a=>a.id==='greyhaven-dracula'),hp:1,kind:'player'};
  const countModel=playerModelFor(count);
  // Recolor the hair to detect any strands leaking below the moving collar.
  const probe=document.createElement('canvas');probe.width=128;probe.height=128;
  const pen=probe.getContext('2d',{willReadFrequently:true});
  for(const cape of ['nightcourt_cloak','cape'])for(let d=0;d<8;d++)for(const playerFrame of [0,2,4,6]){
    const sample=hairColor=>{
      pen.resetTransform();pen.clearRect(0,0,128,128);
      pen.translate(64,108);pen.scale(2,2);
      const pose=drawPlayer(pen,{...actor,appearance:{...DEFAULT_APPEARANCE,hair:'long',hairColor},
        faceX:-Math.sin(d*Math.PI/4),faceY:Math.cos(d*Math.PI/4),equipment:{cape},
        animationAction:'walk',moving:true,playerFrame},playerFrame/10);
      const scale=model.gameplayScale||1;
      return {pixels:pen.getImageData(0,0,128,128).data,line:Math.ceil(108+(pose.shoulderL.y+pose.shoulderR.y)*scale)};
    };
    const {pixels,line}=sample('#aa3311'),other=sample('#134bd0').pixels;
    const split=line*128*4;
    if(!pixels.subarray(0,split).some((v,i)=>v!==other[i]))throw Error('Missing visible hair at '+d);
    const exposed=pixels.subarray(split).some((v,i)=>v!==other[i+split]);
    if(cape==='nightcourt_cloak'&&exposed)throw Error('Hair below collar at '+d+' frame '+playerFrame);
    if(cape==='cape'&&d===0&&!exposed)throw Error('Ordinary cape clipped long hair');
  }
  const orders=new Map();
  for(const action of ['idle','walk','interact']){
    const frames=Array.from({length:80},(_,index)=>{
      const d=Math.floor(index/10),i=index%10;
      return {d,t:i*.12,a:{...count,moving:action==='walk',animationAction:action,
        animationProgress:action==='interact'?i/9:undefined,playerFrame:i*countModel.clips[action].length/10}};
    });
    sheet('count-'+action,frames,10,2,d=>{
      const layers=renderLayers(countModel,d).filter(id=>!id.startsWith('Held item'));
      const rear=d>=3&&d<=5;
      if(layers.includes('Cape yoke'))throw Error('Unexpected Nightcourt shoulder piece at '+d+' '+action);
      const collar=layers.indexOf('Raised collar');
      if(collar<0||(rear?collar<=layers.indexOf('Head and headwear'):
        collar>=layers.indexOf('Head shape')))throw Error('Incorrect collar depth at '+d+' '+action);
      if(!layers.includes('Cape')||['Leg L','Leg R'].some(id=>!layers.includes(id)||(layers.indexOf(id)<layers.indexOf('Cape'))!==rear))
        throw Error('Incorrect cloak depth at '+d+' '+action);
      if(orders.has(d)&&orders.get(d)!==layers.join('|'))throw Error('Dracula layer order changed at '+d+' '+action);
      orders.set(d,layers.join('|'));
    });
  }
  const {drawItem}=await import('./src/item-art.mjs');
  const {drawCastleResident}=await import('./src/wild-castle-scene.mjs');
  const {castleInteriorSubjects,drawCastleInteriorGround}=await import('./src/wild-castle-interior.mjs');
  const {Animator}=await import('./src/animation.mjs');
  const {castleResidents,tickCastleResidents}=await import('./src/wild-castle-residents.mjs');
  const renderer={animator:new Animator()};
  function canvasShot(name,w,h,paint){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#526960';c.fillRect(0,0,w,h);
    paint(c);sheets[name]=canvas.toDataURL().split(',')[1];
  }
  canvasShot('icons',800,100,c=>['cursed_axe','scythe','reaper_scythe','krampus_whip','succubus_whip','nightcourt_cloak','dracula_waistcoat','pip_the_bat'].forEach((id,i)=>drawItem(c,id,i*100+50,50,96)));
  for(const [name,elapsed] of [['room',10],['evening',310]]){
    const g={time:1,sky:{elapsed},players:[],trainTest:{design:{activeRoom:'castle-greyhaven-2',wildLands:true}}};
    tickCastleResidents(g,.1);
    canvasShot(name,480,480,c=>{
      c.scale(2,2);c.translate(-600,name==='room'?-305:-115);
      drawCastleInteriorGround(c,2);
      const subjects=castleInteriorSubjects(2);
      for(const a of castleResidents(g,2))subjects.push({depth:a.y+(a.sleeping?25:0),paint:c=>drawCastleResident(c,renderer,a,1)});
      subjects.sort((a,b)=>a.depth-b.depth).forEach(o=>o.paint(c));
    });
  }
  canvasShot('whips',1200,640,c=>{
   for(let row=0;row<4;row++)for(let i=0;i<6;i++){
     const action='swipe_one',d=row<2?6:0;
     c.save();c.translate(i*200+(row<2?65:100),Math.floor(row)*160+110);c.scale(2,2);
     drawPlayer(c,{...actor,equipment:{hand1:row<2?'krampus_whip':'succubus_whip'},animationAction:action,playerFrame:(model.clips[action].length-1)*(i+row%2*6)/11,faceX:d?1:0,faceY:d?0:1},1);
     c.restore();
   }
  });
  canvasShot('feet',1200,480,c=>{
    ['walk','run','jump_air','jump_fall'].forEach((action,j)=>{
      for(let i=0;i<10;i++){
        const frame=i*model.clips[action].length/10;
        c.save();c.translate(i*120+60,j*120+94);c.scale(5,5);
        c.beginPath();c.rect(-12,-18,24,23);c.clip();
        drawPlayer(c,{...actor,equipment:{},animationAction:action,playerFrame:frame,faceX:0,faceY:j===0?1:-1},1);
        c.restore();
      }
    });
  });
  return sheets;
 };
 const result=await win.webContents.executeJavaScript('('+render.toString()+')().catch(e=>({error:e.stack}))');
 if(result.error)throw Error(result.error);
 for(const [key,data] of Object.entries(result))fs.writeFileSync(path.join(out,key+'.png'),Buffer.from(data,'base64'));
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
