// Apply only to gameplay copies, after Wilds assigns location-based save IDs.
// Match the shipped footprints so resized or moved editor pieces stay authored.
const footprints=new Map();
function fit(kind,w,h,width,depth,...positions){
 for(const [x,y,left=x+(w-width)/2,top=y] of positions)
  footprints.set([kind,x,y,w,h].join(),{x:left,y:top,w:width,h:depth});
}
fit('bed',80,112,51,56,[912,512]);
fit('bed',96,112,51,56,[928,496]);
fit('mailbox',24,32,16,20,[1136,1360,1140,1366],[880,1440,884,1446],[896,1440,900,1446]);
fit('dresser',48,32,32,22,[1032,512],[1048,496]);
fit('chest',48,32,30,20,[1032,560],[248,1184]);
fit('plant',32,32,22,22,[880,512],[880,496],[1056,880],[1072,912],[512,352],[496,864]);
fit('sofa',35,94,28,90,[512,736,512],[496,736,496]);
fit('piano',25,86,24,60,[1072,736,1080]);
fit('bookcase',24,96,20,64,[688,992],[864,976]);
// North wall of the east study, beyond the door jamb.
fit('bookcase',32,112,72,20,[1040,976,1016,960],[1072,976,1016,960]);
// Match only the original Villa lamps. Keep the gallery and door approaches open.
fit('lamp',24,24,24,24,
 [612,636,708,640],[708,492,708,640], // kitchen southeast corner, clear of counter and dining aisle
 [964,636,990,516],[1060,508,1012,500], // bedside
 [964,788,1072,700],[1076,692,1072,700], // piano corner
 [708,892,518,834],[692,924,502,834], // beside the sofa
 [612,1068,500,976],[500,972,500,976], // study northwest wall, clear garage approach
 [1072,1072,1076,984],[928,992,1076,984]); // east study
fit('table',80,48,56,34,[544,576,556,583],[656,560,668,567]);
fit('table',64,48,44,32,[944,848,954,856]);
fit('table',48,64,32,44,[976,768,984,778]);
fit('desk',112,40,72,28,[512,992],[592,1056,612,1068]);
fit('desk',80,40,28,56,[896,992,1076,1016],[944,1056,1076,1016]);
fit('bench',112,32,68,24,[528,288]);
fit('bench',112,48,72,32,[576,272,596,280]);
// Pull seats toward their smaller tables, keeping both sides accessible.
fit('chair',32,32,20,20,[544,1040,552,1028],[624,1008,634,1040]);
fit('chair',24,24,20,20,[560,640,562,624],[600,560,588,558],[912,1048,1044,1034],
 [704,624,700,608],[712,528,700,540],[664,528,672,540],[664,624,672,608],
 [976,1016,1044,1034],[584,240,604,254],[648,240,640,254],[584,336,604,320],[648,352,640,320]);

function narrowOpening(house,door){
 const gate=door.kind==='gate';
 if(!gate&&door.kind!=='door')return;
 const [axis,length,cross,thickness]=door.w>door.h?['x','w','y','h']:['y','h','x','w'];
 if(door[thickness]!==16||!(gate?[96,128]:[64,96]).includes(door[length]))return;
 const kind=gate?'fence':'wall';
 const aligned=house.walls.filter(w=>w.kind===kind&&w[cross]===door[cross]&&w[thickness]===16);
 const before=aligned.find(w=>w[axis]+w[length]===door[axis]);
 const after=aligned.find(w=>w[axis]===door[axis]+door[length]);
 if(!before&&!after)return;
 const width=gate?52:36,delta=door[length]-width;
 // A corner opening can terminate directly against a perpendicular wall.
 // The saved Villa's side exit already has a square wall in its first 16 units.
 const inset=aligned.find(w=>w[axis]===door[axis]&&w[length]===16);
 const start=before?(after?Math.max(inset?.[length]||0,delta/2):delta):0;
 if(inset&&before)inset[length]=start;
 else if(before)before[length]+=start;
 if(after){after[axis]-=delta-start;after[length]+=delta-start;}
 door[axis]+=start;
 door[length]=width;
}

export function fitGardenVilla(house,dx=0,dy=0){
 if(house.name!=='The Garden Villa'||house.floorplanVersion!==3)return house;
 const bay=house.floors?.find(f=>f.x===320+dx&&f.y===1120+dy&&f.w===240);
 if(bay){
  Object.assign(bay,{material:'cement',garageBay:true});
  const window=house.walls.find(b=>b.x===376+dx&&b.y===1120+dy&&b.kind==='window');
  const side=house.walls.find(b=>b.x===320+dx&&b.y===1120+dy&&b.h===136);
  if(window){
   window.kind='wall';
   if(side&&!house.walls.some(b=>b.kind==='window'&&b.x===side.x&&b.y>=side.y)){
    side.h=56;
    house.walls.push({...side,id:'villa:bay-glass',kind:'window',y:side.y+56,h:48},
     {...side,id:'villa:bay-sill',y:side.y+104,h:32});
   }
  }
  house.furniture=house.furniture.filter(f=>!(f.kind==='lamp'&&f.x>=bay.x&&f.x<bay.x+bay.w&&f.y>=bay.y&&f.y<bay.y+bay.h));
  if(!house.furniture.some(f=>f.fluorescent)){
   house.furniture.push({id:'villa:strip',kind:'ceiling_light',fluorescent:true,x:dx+400,y:dy+1124,w:64,h:12,lightMode:'on',lightRadius:278},
    {id:'villa:spade',kind:'shovel_mount',x:dx+353,y:dy+1124,w:20,h:12});
  }
 }
 for(const f of house.furniture){
  const fit=footprints.get([f.kind,f.x-dx,f.y-dy,f.w,f.h].join());
  if(!fit)continue;
  Object.assign(f,fit,{x:fit.x+dx,y:fit.y+dy});
  if(f.kind==='desk'&&fit.x===1076)f.artTurn=1;
  if(f.kind==='chair'&&fit.x===1044)Object.assign(f,{artTurn:3,chairFacing:'east',faceX:1,faceY:0});
  // The patio uses a bench footprint and seat-height as its picnic table.
  // The authored table never needs a bench backrest (the extra raised edge).
  if(f.kind==='bench'&&fit.y<400)f.picnicTable=true;
  if(f.kind==='chair'&&fit.y<400&&!Number.isInteger(f.artTurn)&&!f.facing)
   f.chairFacing=fit.y<272?'south':'north';
 }
 for(const door of house.doors)narrowOpening(house,door);
 return house;
}
