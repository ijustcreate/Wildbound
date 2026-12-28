const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=process.cwd(),out=path.join(root,'test-output/vehicle-speed-display');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-speed-display-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1000,height:700,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');const data=await w.webContents.executeJavaScript('('+verify.toString()+')()');for(const [name,img] of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(img.split(',')[1],'base64'));delete data.images;console.log(JSON.stringify({...data,errors}));app.exit(errors.length?1:0);}
 catch(e){console.error(e,errors);app.exit(1);}
});
async function verify(){
 const {drawSpeedometer,carMph,carDisplayMph}=await import('./src/car-time.mjs'),{drawPixelChatText}=await import('./src/pixel-chat-font.mjs'),{createWildboundRallyGame}=await import('./src/felix-arcade-rally.mjs');
 const images={},checks=[],check=(v,label)=>{if(!v)throw Error(label);checks.push(label)};
 const {Game}=await import('./src/core.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{wildHomestead}=await import('./src/wild-homestead-layout.mjs'),{makeCourtCars}=await import('./src/maple-court.mjs'),{tickWildHomesteadVehicle}=await import('./src/wild-homestead.mjs'),{TIME_CROSSING_SPEED}=await import('./src/car-time-speed.mjs');
 const live=new Game(()=>.5,{deferWorld:true}),driver=live.addPlayer('pad:0','Driver');live.phase='play';live.persist=live.onSound=()=>{};check(enterWildLands(live,{persistent:true}).ok,'native Maple session');
 const t=live.trainTest,fleet=makeCourtCars(),car=fleet.find(v=>v.kind==='time-machine'),start={x:6310,y:6632},angle=78*Math.PI/180;
 live.openingBoard=false;t.preparing=false;t.streamDisabled=true;t.finalGame={neighborhood:true,opened:false,western:false,courtCars:fleet};live.house=wildHomestead(t.design);live.house.vehicles=fleet;
 Object.assign(car,start,{heading:Math.atan2(Math.cos(angle),-Math.sin(angle)),speed:0,wheelAngle:0,engineOn:true,occupiable:true,seats:{driver:driver.id},occupiedBy:driver.id});
 Object.assign(driver,start,{vehicleId:car.id,vehicleSeat:'driver',mapleWest:false,room:null,ui:null,hp:1000,maxHp:1000});
 let elapsed=0,travel=0,previous=0;
 while(!driver.mapleWest&&elapsed<16){const x=driver.x,y=driver.y;previous=car.speed;live.time+=1/60;t.time+=1/60;tickWildHomesteadVehicle(live,driver,{vehicleGas:1},{},1/60,false);elapsed+=1/60;travel+=Math.hypot(driver.x-x,driver.y-y);if(car.speed<TIME_CROSSING_SPEED&&driver.mapleWest)throw Error('premature crossing');}
 check(driver.mapleWest&&previous<TIME_CROSSING_SPEED&&carDisplayMph(car)===88,'actual native Maple vehicle reaches display 88 and crosses');check(travel>2300&&travel<2700&&elapsed>10&&elapsed<12,'native runway sustains harder acceleration');

 const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const actual=make(200,100),expected=make(200,100),ac=actual.getContext('2d'),ec=expected.getContext('2d'),v={kind:'time-machine',speed:440,id:'v'},g={players:[{id:1,vehicleId:'v'}],house:{vehicles:[v]}};
 drawSpeedometer(ac,g,200,100,[1]);ec.save();ec.translate(12,64);ec.fillStyle='#101c21dc';ec.fillRect(0,0,76,24);ec.fillStyle='#79efff';ec.fillRect(0,0,2,24);drawPixelChatText(ec,'MPH',52,11,'#79efff');ec.scale(2,2);drawPixelChatText(ec,'88',11,2,'#fff6dc');ec.restore();
 check(actual.toDataURL()===expected.toDataURL(),'native DeLorean HUD exactly renders 88 at the adjusted trigger');
 check(v.speed===440&&carMph(v)===176&&carDisplayMph(v)===88,'physical velocity and displayed crossing agree');images['main-speed-88']=actual.toDataURL();
 const cv=make(384,216),r=createWildboundRallyGame({canvas:cv,seed:123});r.start();for(let i=0;i<300;i++)r.update(1/60,{fire:true});r.draw();
 const s=r.getState(),digits=String(Math.round(s.speed*.32)).padStart(3,'0'),old=Math.round(s.speed*.64),c=cv.getContext('2d');
 const font={'0':['01110','10001','10011','10101','11001','10001','01110'],'1':['010','110','010','010','010','010','111'],'2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11110','00001','00001','01110','00001','00001','11110'],'4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','10000','11110','00001','00001','11110'],'6':['01110','10000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],'8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00001','01110']};
 let x=8;for(const digit of digits){const glyph=font[digit];for(const [row,bits] of glyph.entries())for(let col=0;col<bits.length;col++){const px=c.getImageData(x+col,199+row,1,1).data,ink=px[0]===249&&px[1]===228&&px[2]===183;check(ink===(bits[col]==='1'),'actual Rally glyph pixel '+digit+':'+row+':'+col);}x+=glyph[0].length+1;}
 check(s.speed>0&&Number(digits)<old,'Rally actual forward raw speed displays half number');images['rally-half-speed']=cv.toDataURL();r.dispose();
 return {images,checks:checks.length,main:{raw:v.speed,old:176,new:88},rally:{raw:s.speed,old,new:Number(digits)},actualMaple:{elapsed,travel,raw:car.speed,display:carDisplayMph(car)}};
}
