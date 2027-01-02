import {sideRooms} from './case-circuits.mjs';
import {museumExtras,GALLERY} from './museum-plan.mjs';
const WIDTH=880,HEIGHT=580;
const point=(x,y)=>Object.freeze({x,y});
const floor=(x,y,w,h,material)=>Object.freeze({x,y,w,h,material});
const prop=(kind,x,y,w,d,variant=0)=>Object.freeze({kind,x,y,w,d,variant});
const clue=(id,name,x,y)=>({id,name,x,y});

function room(index,{name,theme,arrival,exit,friends,clues,trap,walk,props}){
 const id=`scooby-case-${index}`,origin=point(23000+index*1500,10800);
 const world=({x,y,...rest})=>Object.freeze({...rest,x:origin.x+x,y:origin.y+y});
 const bounds=Object.freeze({left:origin.x,top:origin.y,right:origin.x+WIDTH,bottom:origin.y+HEIGHT});
 return Object.freeze({id,name,theme,origin,bounds,width:WIDTH,height:HEIGHT,
  arrival:world(arrival),exit:world(exit),trap:world(trap),
  friends:Object.freeze(Object.fromEntries(Object.entries(friends).map(([key,at])=>[key,world(at)]))),
  clues:Object.freeze(clues.map(world)),walk:Object.freeze(walk),props:Object.freeze(props),
 });
}

export const SCOOBY_CASES=Object.freeze(Object.fromEntries([
 room(1,{name:'Midnight at the Museum',theme:'museum',arrival:point(416,493),exit:point(416,521),trap:point(432,179),
  friends:{fred:point(303,260),daphne:point(660,281),velma:point(196,270),shaggy:point(494,414)},
  clues:[clue('plate','Curator’s altered placard',319,172),clue('grease','Fresh grease',733,322),clue('thread','Costume thread',174,377)],
  walk:[floor(123,91,614,359,'stone'),floor(348,423,147,122,'entry'),floor(50,185,121,161,'stone'),floor(700,180,130,177,'stone')],
  props:[prop('wardrobe',158,136,48,21),prop('museum-curio',217,174,48,26),prop('museum-curio',624,173,46,26,1),
   prop('armor',432,134,44,34),prop('cabinet',558,267,64,36,1),prop('cabinet',328,355,63,29),
   prop('cabinet',538,355,63,29,1),prop('museum-seat',97,283,42,20),prop('museum-seat',779,246,44,22),
   prop('museum-tall-case',638,390,48,28),prop('vase',149,407,24,22),prop('vase',711,401,24,22,1),
   prop('lantern',360,464,12,16),prop('lantern',481,464,12,16),prop('caution-rope',432,187,84,0)],
 }),
 room(2,{name:'The Lanterns of Fog Harbor',theme:'harbor',arrival:point(445,513),exit:point(445,543),trap:point(644,111),
  friends:{fred:point(370,272),daphne:point(704,385),velma:point(196,308),shaggy:point(532,460)},
  clues:[clue('manifest','Waterlogged manifest',200,388),clue('hose','Freshly cut air hose',616,406),clue('brass','Brass valve',403,156)],
  walk:[floor(67,223,727,263,'dock'),floor(390,61,122,187,'dock'),floor(490,61,252,103,'dock'),
   floor(91,340,682,152,'quay'),floor(387,469,116,93,'entry')],
  props:[prop('dive-suit',653,84,42,24),prop('winch',705,137,42,19),prop('harbor-shed',136,274,73,39),
   prop('crate',559,91,48,31),prop('crate',608,97,48,26,1),prop('crate',743,287,47,29),
   prop('barrel',322,450,26,23),prop('barrel',348,455,28,23,1),prop('barrel',725,443,26,22),
   prop('mooring',83,244,14,13),prop('mooring',772,243,14,13),prop('mooring',401,86,13,14),
   prop('lantern',756,315,14,16),prop('lantern',412,96,13,15),prop('lantern',486,455,13,16),
   prop('net',164,450,54,0),prop('net',564,264,61,0,1),prop('coil',592,346,28,16)],
 }),
 room(3,{name:'The Phantom of Gullwatch Keep',theme:'keep',arrival:point(441,501),exit:point(441,531),trap:point(443,157),
  friends:{fred:point(289,278),daphne:point(653,270),velma:point(218,367),shaggy:point(483,454)},
  clues:[clue('wire','Suspension wire',177,299),clue('lens','Lantern lens',648,401),clue('mask','Stage mask',645,156)],
  walk:[floor(150,115,582,340,'stone'),floor(61,223,118,162,'stone'),floor(700,181,123,219,'stone'),
   floor(366,425,155,124,'entry'),floor(349,71,188,86,'stage')],
  props:[prop('optical-stage',441,117,155,33),prop('winch',128,274,37,21),prop('projector',441,394,45,27,1),
   ...[245,300].flatMap(y=>[prop('keep-seat',331,y,72,23),prop('keep-seat',548,y,72,23)]),
   prop('keep-seat',319,355,58,25),prop('keep-seat',548,355,57,25),prop('armor',158,201,35,26,1),
   prop('armor',705,209,35,25,1),prop('keep-shelf',650,126,53,23),prop('keep-shelf',755,371,47,24),
   prop('lantern',184,422,13,14),prop('lantern',706,417,13,16),prop('lantern',368,459,13,12),
   prop('lantern',511,459,13,12),prop('crate',646,431,34,22),prop('coil',304,211,29,0),prop('coil',591,213,29,0,1)],
 }),
].map(caseRoom=>[caseRoom.id,caseRoom])));

export const museumRooms=museumExtras(SCOOBY_CASES[GALLERY]);
export const caseRooms={...museumRooms,...sideRooms(SCOOBY_CASES['scooby-case-2']),...sideRooms(SCOOBY_CASES['scooby-case-3'])};
export function scoobyCase(id){
 if(typeof id!=='string')return null;
 if(Object.hasOwn(caseRooms,id))return caseRooms[id];
 return Object.hasOwn(SCOOBY_CASES,id)?SCOOBY_CASES[id]:null;
}

export function scoobyCaseGround(room,wx,wy){
 const x=wx-room.origin.x,y=wy-room.origin.y;
 return room.walk.some(f=>x>=f.x&&y>=f.y&&x<=f.x+f.w&&y<=f.y+f.h);
}

export function scoobyCaseBlocked(id,x,y,radius=0){
 const room=scoobyCase(id);
 if(!room)return false;
 if(![[0,0],[-radius,0],[radius,0],[0,-radius],[0,radius]].every(([dx,dy])=>scoobyCaseGround(room,x+dx,y+dy)))return true;
 const localX=x-room.origin.x,localY=y-room.origin.y;
 if(id==='scooby-case-2'&&Math.abs(localX-136)<36+radius&&Math.abs(localY-274)<20+radius){
  return localY<260+radius||Math.abs(localX-136)>27-radius||
    localY>288-radius&&Math.abs(localX-136)>16-radius;
 }
 return room.props.some(p=>p.d>0&&Math.abs(x-room.origin.x-p.x)<p.w/2+radius&&Math.abs(y-room.origin.y-p.y)<p.d/2+radius);
}
