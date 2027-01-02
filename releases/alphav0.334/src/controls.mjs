import {getGamepads} from './gamepads.mjs';
import {railServiceOfRide} from './railway-service-id.mjs';
export const PAD_NAMES = [
  "A",
  "B",
  "X",
  "Y",
  "LB",
  "RB",
  "LT",
  "RT",
  "Back",
  "Start",
  "L3",
  "R3",
  "D-up",
  "D-down",
  "D-left",
  "D-right",
];
export const DEFAULT_MAPPING = {attack:2,jump:0,dodge:7,loot:1,trap:10,interact:3,pause:9,board:14,potion:4,block:6,controlCycle:5,inventory:8,portal:12,map:13,field:11};
export const isDpadButton=index=>index>=12&&index<=15;
// Normal world only; modal, arcade, cab, transport, interaction panels and
// explicitly remapped shoulders retain their existing physical meaning.
export function worldShoulderEligible(g,p,{screen='play',paused=false,modal=false,joinedNow=false,inCab=false,rescuing=false}={}){
 const room=p?.wildLandsRoom!==undefined?p.wildLandsRoom:g?.trainTest?.design?.activeRoom;
 return screen==='play'&&!paused&&!modal&&!joinedNow&&!inCab&&!rescuing&&g?.phase==='play'&&!g.openingBoard&&!g.portalTransition&&!g.worldTravel&&!g.liveEditView?.expand&&!g.trainTest?.preparing&&!g.trainTest?.wildLandsOverview&&
 !!p&&p.hp>0&&!p.ui&&!p.room&&!p.consumeInput&&!p.trainRide&&!p.vehicleId&&!p.rvCabin&&!p.broomMount&&!p.wingHover&&!p.pirateRide&&!p.brinebellBoat&&!p.stableHorseId&&!p.northernAquarium&&!p.northernTunnel&&!p.courtSeat&&!p.bedRest&&!p.sleeping&&!p.fishing&&!p.waterFishing&&!p.carriedBy&&
 !/^(quidditch-pitch|diagon-arena|felix-arcade|ashen-duel-sanctum|.*hockey.*)$/.test(room||'');
}
const leftZoom=m=>m.potion===4&&m.block===6;
const rightZoom=m=>m.controlCycle===5&&m.interact===3;
export function worldShoulderActionLabel(mapping,action,family){
 const names=controllerButtonNames(family),label=i=>names[i]||'Button '+i;
 if(action==='potion'&&leftZoom(mapping))return label(6)+'+'+label(4);
 if(action==='controlCycle'&&rightZoom(mapping))return label(3)+'+'+label(5);
 if(action==='controlCycleReverse'&&rightZoom(mapping)&&mapping.block===6)return label(3)+'+'+label(6);
 return label(mapping[action]);
}
export function createWorldShoulderRouter(){
 let frame=0;const states=new Map();
 return {beginFrame(){return ++frame;},route(pad,previous=[],mapping=DEFAULT_MAPPING,eligible=false,{holdInteract=false,base={}}={}){
  const down=i=>!!pad.buttons[i]?.pressed,rise=i=>down(i)&&!previous[i];
  let s=states.get(pad.index);if(!s||s.frame!==frame-1){s={};states.set(pad.index,s);}
  s.frame=frame;
  for(const [key,index] of [['left',4],['right',5],['trigger',6]])if(!down(index)||rise(index))delete s[key];
  const out={...base,zoom:0,controlCycleReverse:false};
  const left=eligible&&leftZoom(mapping),right=eligible&&rightZoom(mapping),reverse=right&&mapping.block===6;
  const y=down(3),lt=down(6),lb=down(4),rb=down(5);
  if(!eligible){s.yMode=null;if(s.left)out.potion=false;if(s.right)out.controlCycle=false;if(s.trigger)out.block=out.holdPosition=false;return out;}
  if(right&&rise(3))s.yMode=holdInteract?'pass':'pending';
  // The ordinary tap commits on release and can therefore never interact if
  // it became a companion chord. Genuine hold-to-use contexts pass through.
  const allowsChord=right&&y&&s.yMode!=='pass';
  const next=allowsChord&&rb&&(rise(5)||rise(3)),back=allowsChord&&reverse&&lt&&(rise(6)||rise(3));
  if(next||back){
   s.yMode='chord';
   if(rb)s.right='chord';
   if(lt&&reverse)s.trigger='chord';
   out.controlCycle=next!==back;out.controlCycleReverse=back&&!next;
  }else if(right)out.controlCycle=false;
  if(right){
   if(y&&s.yMode!=='pass')out.interact=false;
   if(!y){out.interact=s.yMode==='pending';s.yMode=null;}
   if(s.yMode==='chord')out.resurrect=false;
  }
  if(left){
   out.potion=false;
   if(rise(4)){
    s.left='used';
    if(lt&&!y){out.potion=true;s.trigger='chord';}
    else if(!y)out.zoom--;
   }
  }
  if(right&&rise(5)&&!y){s.right='used';out.zoom++;}
  if(s.trigger){out.block=false;out.holdPosition=false;}
  return out;
 }};
}

// Cab-specific controls follow the printed buttons. In particular Switch and
// RG34XXSP are ABXY, so their A/X are different *positions* from Xbox A/X.
// Only the cab reserves these three actions; never rewrite combat mappings.
export function trainCabButtons(mapping=DEFAULT_MAPPING,family='xbox'){
  const abxy=family==='switch'||family==='handheld';
  const bindings={jump:abxy?1:0,attack:abxy?3:2,dodge:7};
  const used=new Set(Object.values(bindings));
  for(const action of ['interact','pause']){
    const candidates=[mapping[action]??DEFAULT_MAPPING[action],action==='interact'?(abxy?2:3):9,9,0,1,2,3,4,5,6,8,10,11];
    const index=candidates.find(i=>Number.isInteger(i)&&i>=0&&i<12&&!used.has(i));
    bindings[action]=index;used.add(index);
  }
  return bindings;
}
export function trainCabOwnsControls(train,player){
  if(!player?.trainRide?.driving||!train)return false;
  const service=railServiceOfRide(train,player.trainRide);
  const state=train.railServiceState&&train.railService!==service?train.railServiceState[service]:train;
  return state?.driver===player.id;
}
export function trainCabPrompt(player,mapping=DEFAULT_MAPPING,{touch=false}={}){
  if(player.device==='keyboard')return touch?'STICK ↑↓ SPEED · DASH BRAKE · ATTACK WHISTLE · JUMP LEAVE':'W/S ↑↓ SPEED · SPACE BRAKE · F WHISTLE · J LEAVE';
  const family=player.controllerFamily||'generic',buttons=trainCabButtons(mapping,family),names=controllerButtonNames(family);
  const label=action=>names[buttons[action]]||'BTN '+buttons[action],brake=label('dodge'),attack=label('attack');
  return '↑↓ SPEED · '+brake+' BRAKE · '+attack+' WHISTLE · '+brake+'+'+attack+' BELL · '+label('jump')+' LEAVE';
}

// The physical right trigger is also the momentary bell modifier in a cab.
export function trainCabSignalInput(pad){const rt=pad?.buttons?.[7];return {trainBellModifier:!!rt?.pressed||(rt?.value||0)>.45};}
export function trainCabSignal(input={},old={}){return input.attack&&!old.attack?(input.trainBellModifier?'bell':'whistle'):null;}
export function trainCabThrottleY(pad,stickY){
  const up=!!pad.buttons[12]?.pressed,down=!!pad.buttons[13]?.pressed;
  return up||down?Number(down)-Number(up):stickY;
}
const MAPPING_VERSION = 2;
export const KEYBOARD_ACTION_CODES = {bait:'KeyT',map:'KeyM'};
const PREVIOUS_MAPPING = {...DEFAULT_MAPPING,dodge:7,board:4,potion:5,block:6};
// Driving uses physical face positions, independently of combat remapping.
export function vehiclePadInput(pad) {
  const pedal=index=>Math.max(0,Math.min(1,pad.buttons[index]?.value ?? (pad.buttons[index]?.pressed?1:0)));
  return {vehicleGas:pedal(0),vehicleBrake:pedal(2),vehicleReverse:pedal(2)>0};
}
export function lobbyPadInput(pad){
  return {dodge:!!pad.buttons[7]?.pressed,block:!!pad.buttons[6]?.pressed,holdPosition:!!pad.buttons[6]?.pressed,inventory:!!pad.buttons[8]?.pressed,portal:!!pad.buttons[12]?.pressed,potion:!!pad.buttons[4]?.pressed};
}
const LEGACY_MAPPING = {...PREVIOUS_MAPPING,attack:0,jump:1,loot:2};
export function physicalControllerFamily(pad) {
  const id = String(pad?.id || '').toLowerCase();
  if (/switch|nintendo|joy[- ]?con|pro controller|057e/.test(id)) return 'switch';
  if (/xbox|xinput|360/.test(id)) return 'xbox';
  if (/dualsense|dualshock|playstation|ps[345]|sony/.test(id)) return 'playstation';
  return 'generic';
}
export function controllerFamily(pad) {
  const id = String(pad?.id || '').toLowerCase();
  const override=globalThis.localStorage?.getItem('wildbound-controller-family:'+id)||globalThis.localStorage?.getItem('wildbound-controller-family');
  return ['switch','xbox','playstation','generic'].includes(override)?override:physicalControllerFamily(pad);
}
// Menu navigation uses the same physical face positions for every controller.
export function controllerMenuButtons() {
  return {confirm:0,back:1};
}
export const CONTROLLER_NAMES = { switch:'Nintendo Switch', xbox:'Xbox / Xbox 360', playstation:'PlayStation', generic:'Game controller' };
const FACE_NAMES = {
  xbox: ['A','B','X','Y'],
  switch: ['B','A','Y','X'],
  playstation: ['Cross','Circle','Square','Triangle'],
  generic: ['South','East','West','North'],
};
export function controllerButtonNames(padOrFamily) {
  const family = typeof padOrFamily === 'string' ? padOrFamily : controllerFamily(padOrFamily);
  if(family==='handheld')return {0:'B',1:'A',2:'Y',3:'X',4:'L1',5:'R1',6:'L2',7:'R2',8:'Select',9:'Start',10:'L3',11:'R3',12:'D-up',13:'D-down',14:'D-left',15:'D-right'};
  const faces = FACE_NAMES[family] || FACE_NAMES.generic;
  const extra=family==='switch'?{4:'L',5:'R',6:'ZL',7:'ZR',8:'−',9:'+'}:family==='playstation'?{4:'L1',5:'R1',6:'L2',7:'R2',8:'Share',9:'Options'}:{};
  return { ...Object.fromEntries(faces.map((name, i) => [i, name])), 4:'LB', 5:'RB', 6:'LT', 7:'RT', 8:'View', 9:'Menu', 10:'L3', 11:'R3', 12:'D-up', 13:'D-down', 14:'D-left', 15:'D-right', ...extra };
}
export function labelsForController(mapping, padOrFamily) {
  const family = typeof padOrFamily === 'string' ? padOrFamily : controllerFamily(padOrFamily);
  const names = controllerButtonNames(family);
  return Object.fromEntries(Object.entries(mapping).map(([action, index]) => [action, names[index] || `Button ${index}`]));
}
export function serializeMapping(mapping) {
  return JSON.stringify({...mapping,mappingVersion:MAPPING_VERSION});
}
export function normalizeMapping({mappingVersion, ...saved} = {}) {
  if(!mappingVersion){
    // Repair the reversed menu pair without discarding other custom bindings.
    if(saved.inventory===9&&saved.pause===8){saved.inventory=8;saved.pause=9;}
    // Existing installs saved every default binding. Move that untouched layout
    // forward, while preserving any layout the player customized.
    if(Object.keys(saved).length&&[LEGACY_MAPPING,PREVIOUS_MAPPING].some(layout=>Object.entries(saved).every(([action,value])=>layout[action]===value)))saved={};
    // Older saves predate an explicit creature-control binding. L/R mean the
    // lower triggers; the right bumper owns creature control. Preserve faces.
    if(!Number.isInteger(saved.controlCycle)||[4,6].includes(saved.board)||(saved.dodge===5&&saved.block===4))
      Object.assign(saved,{dodge:7,block:6,board:14,potion:4,portal:12,controlCycle:5});
  }
  const result = {}, used = new Set([13]);
  for (const [action, fallback] of Object.entries(DEFAULT_MAPPING)) {
    if(action==='map'){result.map=13;continue;}
    const value = saved[action];
    const candidate = Number.isInteger(value) && value >= 0 && value <= 31 && !used.has(value) ? value :
      !used.has(fallback) ? fallback : Array.from({length:32},(_,i)=>i).find(i=>!used.has(i));
    result[action] = candidate; used.add(candidate);
  }
  return result;
}
export function renderPlayerMappings(root, game, mapping, pads = Array.from(getGamepads() || []).filter(Boolean)) {
  // One shared settings surface can display a different physical layout per player.
  const glyphModule=import('./controller-glyphs.mjs');
  root.replaceChildren();
  const rows = game.players.map(p=>({name:p.name, device:p.device, pad:pads.find(pad=>p.device==='pad:'+pad.index)}));
  for(const pad of pads) if(!rows.some(r=>r.pad===pad)) rows.push({name:'Unassigned controller',device:'pad:'+pad.index,pad});
  if(!rows.length) rows.push({name:'Keyboard / mouse',device:'keyboard'});
  for(const row of rows) {
    const card=document.createElement('section');card.className='controller-card';
    const title=document.createElement('h4');title.textContent=row.name;card.append(title);
    const desc=document.createElement('p');desc.textContent=row.device==='keyboard'?'Keyboard / mouse':row.pad?
      `Controller ${pads.indexOf(row.pad)+1} · ${CONTROLLER_NAMES[physicalControllerFamily(row.pad)]} · ${row.pad.id} · ${row.pad.mapping==='standard'?'standard layout':'device-specific button layout'}`:
      row.device.startsWith('pad:')?'Controller disconnected':row.device;card.append(desc);
    const list=document.createElement('dl');
      const bindings=row.device==='keyboard'?{Move:'WASD / arrows',Aim:'Mouse',...KEYS}:{Move:'Left stick',Aim:'Right stick','Loot labels':controllerButtonNames(row.pad||'generic')[15],'Summon skill':'Keyboard R · Tame / Raise Skeleton',...Object.fromEntries(Object.entries(mapping).map(([k,v])=>[k==='controlCycle'?'Control creature':k,`${labelsForController(mapping, row.pad || 'generic')[k]} · ${v}`]))};
    if(row.device!=='keyboard'){const names=controllerButtonNames(row.pad||'generic');Object.assign(bindings,{'World zoom out / in':(leftZoom(mapping)?names[4]:'custom')+' / '+(rightZoom(mapping)?names[5]:'custom'),'World potion':worldShoulderActionLabel(mapping,'potion',row.pad||'generic'),'World companion next':worldShoulderActionLabel(mapping,'controlCycle',row.pad||'generic'),...(rightZoom(mapping)&&mapping.block===6?{'World companion previous':worldShoulderActionLabel(mapping,'controlCycleReverse',row.pad||'generic')}:{}),'Lobby hold / ranged aim':names[6],'Lobby inventory':names[8],'Lobby pause':names[9],'Lobby dash':names[7],'Lobby storage portal':names[12],'Lobby potion':names[4]});}
    if(row.device==='keyboard')bindings['Special skill']='RMB / hold to choose';else {const names=controllerButtonNames(row.pad||'generic');if(mapping.loot===1){bindings.loot=names[3]+' · world / '+names[1]+' contextual';bindings['Cast selected skill']=names[1];}if(mapping.trap===10)bindings.trap='Choose Place trap from skill wheel';bindings['Choose special skill']=names[10]+' hold + left stick';}
    for(const [action,key] of Object.entries(bindings)){const term=document.createElement('dt'),value=document.createElement('dd');term.textContent=action;value.textContent=key;list.append(term,value);}
    card.append(list);root.append(card);
    const family=row.device==='keyboard'?'keyboard':row.pad?controllerFamily(row.pad):'xbox';
    const directions=document.createElement('div');directions.className='controller-directions';
    const appendGroup=(label,group,items)=>{
      const section=document.createElement('section'),heading=document.createElement('strong'),icons=document.createElement('div');
      section.className='controller-directions-group';heading.textContent=label;icons.className='controller-direction-icons';
      for(const [direction,title] of items){
        const cell=document.createElement('span'),name=document.createElement('small');cell.className='controller-direction-cell';
        name.textContent=title;cell.append(name);icons.append(cell);
        glyphModule.then(({controllerGlyph})=>cell.prepend(controllerGlyph(document.createElement('canvas'),family,group,direction)));
      }
      section.append(heading,icons);directions.append(section);
    };
    if(family==='keyboard'){
      appendGroup('MOVE · WASD','wasd',[['up','W'],['left','A'],['down','S'],['right','D']]);
      appendGroup('MOVE · ARROWS','arrows',[['up','↑'],['left','←'],['down','↓'],['right','→']]);
      appendGroup('MOUSE','mouse',[['left','Attack'],['right','Cast / hold skill wheel']]);
    }else{
      appendGroup('D-PAD','dpad',[['up','Up'],['left','Left'],['down','Down'],['right','Right']]);
      appendGroup('FACE BUTTON POSITIONS','face',[['up','Top'],['left','Left'],['right','Right'],['down','Bottom']]);
    }
    card.append(directions);
    if(row.pad){
      const label=document.createElement('label');label.textContent='Controller button labels ';
      const select=document.createElement('select');
      for(const [value,text] of Object.entries({auto:'Automatic detection',...CONTROLLER_NAMES}))select.add(new Option(text,value));
      const key='wildbound-controller-family:'+String(row.pad.id).toLowerCase();
      select.value=globalThis.localStorage?.getItem(key)||'auto';
      select.onchange=()=>{if(select.value==='auto')localStorage.removeItem(key);else localStorage.setItem(key,select.value);renderPlayerMappings(root,game,mapping,pads);};
      label.append(select);card.append(label);
    }
  }
}
export const KEYS = {
  attack: "F / click",
  jump: "J",
  dodge: "Space",
  loot: "E · tap near loot",
  interact: "E",
  trap: "Q",
  potion: "H",
  inventory: "I",
  portal: "P",
  block: "C",
  board: "B",
  pause: "Esc",
  bait: KEYBOARD_ACTION_CODES.bait.slice(3),
  map: KEYBOARD_ACTION_CODES.map.slice(3),
  field: "G",
  summon: "R · set skill: Tame / Raise Skeleton",
};
export function controlLabels(mapping) {
  return Object.fromEntries(
    Object.entries(mapping).map(([action, index]) => [
      action,
      `${KEYS[action] || action} / ${PAD_NAMES[index] || "button " + index}`,
    ]),
  );
}
export function controlHelp(mapping) {
  return [
    "attack",
    "dodge",
    "jump",
    "interact",
    "trap",
    "potion",
    "inventory",
    "portal",
  ]
    .map((action) => `${action}: ${controlLabels(mapping)[action]}`)
    .join(" · ");
}
