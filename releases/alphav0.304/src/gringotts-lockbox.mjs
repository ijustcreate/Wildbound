import {dispatchDialogueInput} from './dialogue-input.mjs';
import {enableExpeditionLayers,expeditionPlayers,switchPartitionedExpeditionLayer,withExpeditionTravellers} from './expedition-player-layers.mjs';

export const BANK_LOCKBOX_ROOM='gringotts-lockboxes';
export const BANK_LOCKBOX_STORAGE='bank-lockbox';
export const BANK_LOCKBOX_KEY='gringotts_lockbox_key';
const entrance={x:7957,y:3804};
const door={x:8030,y:4032};
const attendant={x:8081,y:4060};
const chest={x:8030,y:3992};
const dock={x:8000,y:4142};
const route=[[7642,4275],[7710,4290],[7788,4300],[7852,4277],[7887,4210],[7948,4195],[8000,4142]];
const railLength=[0];
for(let i=1;i<route.length;i++)railLength.push(railLength[i-1]+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]));
const rideSeconds=5.4;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const accountOwner=p=>String(p.profileId||p.id);
const ledger=p=>p.npcQuests?.gringottsLockbox;
const canStand=p=>p.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.wingHover&&!p.broomMount;
export const inBankLockboxes=g=>g.trainTest?.design.activeRoom===BANK_LOCKBOX_ROOM;

export function lockboxAccount(p,give){
  const id=accountOwner(p);
  if(hasKey(p))return 'You already have your key. The carriage is through the rear door.';
  if(!give(p.inventory,BANK_LOCKBOX_KEY,1,32,{bankOwner:id}))return 'Clear a slot in your backpack for the lockbox key.';
  (p.npcQuests??={}).gringottsLockbox??={items:[]};
  return 'Here is your key. Go through the rear door and take the minecart down to the lockboxes.';
}

function hasKey(p){
  return Boolean(ledger(p))&&p.inventory.some(item=>item?.type===BANK_LOCKBOX_KEY&&item.bankOwner===accountOwner(p));
}

function state(g){
  return g.gringottsLockbox??={door:0,owner:null,next:null,trip:null};
}

function inside(p){
  return p.wildLandsRoom===BANK_LOCKBOX_ROOM&&p.y<door.y&&p.x>7991&&p.x<8069;
}

function ownerFor(g){
  return expeditionPlayers(g).find(p=>accountOwner(p)===state(g).owner);
}

export function bankStorageFor(g,p){
  if(!inBankLockboxes(g)||!inside(p)||state(g).door<1||p.ui?.storage!==BANK_LOCKBOX_STORAGE)return null;
  return ledger(ownerFor(g)||{})?.items||null;
}

function cartPoint(travel,behind=0){
  const beginning=railLength[1],traversed=Math.max(0,Math.min(1,travel))*(railLength.at(-1)-beginning);
  const position=Math.max(0,beginning+traversed-behind);
  const index=Math.max(0,railLength.findIndex(length=>length>=position)-1);
  const a=route[index],b=route[index+1],step=(position-railLength[index])/(railLength[index+1]-railLength[index]);
  return {x:a[0]+(b[0]-a[0])*step,y:a[1]+(b[1]-a[1])*step,angle:Math.atan2(b[1]-a[1],b[0]-a[0])};
}

function moveParty(g,players,room,points){
  enableExpeditionLayers(g);
  withExpeditionTravellers(g,players,()=>switchPartitionedExpeditionLayer(g,room));
  for(const [i,p] of players.entries()){
    Object.assign(p,points(i),{ui:null,room:null,moving:false,charge:0,jumpHeight:0,
      jumpVelocity:0,trainGround:0,trainDeck:false,trainVisualLift:0,swimming:false});
  }
  g.persist?.();
}

export function bankCarriagePrompt(g,p){
  return g.trainTest?.design.activeRoom==='diagon'&&canStand(p)&&distance(p,entrance)<24?
    'TAKE THE LOCKBOX MINECART':'';
}

import {togetherParty} from './party-travel.mjs';
export function interactBankCarriage(g,p){
 if(p.fate)return false;
  if(!bankCarriagePrompt(g,p))return false;
  if(togetherParty(g)){g.message?.("The minecart cannot split the party in shared-screen mode.");return true;}
  if(!hasKey(p)){g.message?.('Ask Griphook for a character lockbox key first.');return true;}
  if(state(g).trip){g.message?.('The driver is still on the track.');return true;}
  if(expeditionPlayers(g).some(guest=>guest.wildLandsRoom===BANK_LOCKBOX_ROOM)){
    g.message?.('The driver is waiting for the current party to return.');return true;
  }
  const boarding=[p,...g.players.filter(guest=>guest!==p&&canStand(guest)&&!guest.ui&&distance(guest,p)<56)].slice(0,5);
  state(g).trip={elapsed:0,returning:false,passengers:boarding.map(guest=>guest.id)};
  moveParty(g,boarding,BANK_LOCKBOX_ROOM,index=>({x:route[1][0]-index*15,y:route[1][1]}));
  return true;
}

export function bankLockboxPrompt(g,p){
  if(!inBankLockboxes(g)||!canStand(p)||state(g).trip?.passengers.includes(p.id))return '';
  if(distance(p,attendant)<37)return 'TALK TO THE VAULT ATTENDANT';
  if(inside(p)&&distance(p,chest)<36&&state(g).owner)return 'OPEN THE GOLDEN LOCKBOX';
  if(distance(p,dock)<62)return 'RIDE BACK TO GRINGOTTS';
  return '';
}

export function interactBankLockbox(g,p){
 if(p.fate)return false;
  const prompt=bankLockboxPrompt(g,p);
  if(!prompt)return false;
  if(prompt==='OPEN THE GOLDEN LOCKBOX'){
    g.openInventory(p,BANK_LOCKBOX_STORAGE);
    return true;
  }
  if(prompt==='RIDE BACK TO GRINGOTTS'){
    if(state(g).trip)return true;
    const boarding=[p,...g.players.filter(guest=>guest!==p&&canStand(guest)&&!guest.ui&&distance(guest,dock)<62)].slice(0,5);
    if(boarding.includes(ownerFor(g))&&g.players.some(inside)){
      g.message?.('Ask your guests to step out of the vault before leaving.');return true;
    }
    if(boarding.includes(ownerFor(g)))Object.assign(state(g),{owner:null,next:null,door:0});
    state(g).trip={elapsed:0,returning:true,passengers:boarding.map(guest=>guest.id)};
    g.persist?.();
    return true;
  }
  p.ui={shop:'npc-dialogue',ownerDevice:p.device,bankLockbox:true,index:0};
  p.consumeInput=true;
  return true;
}

export function bankLockboxDialogue(g,p){
  const valid=inBankLockboxes(g)&&p.ui?.ownerDevice===p.device&&distance(p,attendant)<52&&p.hp>0;
  if(!valid)return {text:'The lockbox attendant is out of reach.',choices:[{label:'Leave',action:'close'}]};
  const guests=g.players.some(q=>q!==p&&canStand(q));
  return {
    npc:{name:'Dabwick',title:'Lockbox attendant',sprite:'alley_goblin',kind:'alley_goblin',goblinRole:'banker',faceY:1,hp:1},
    text:'Do you want to open your private storage? '+(guests?
      'Anyone on this platform with you can enter your vault and take items. For a private visit, ride here alone.':
      'You arrived alone. Your lockbox is private until a guest joins you on the platform.'),
    choices:[{label:'Open my lockbox',action:'open'},{label:'Leave',action:'close'}],
    notice:p.ui.notice,
  };
}

export function bankLockboxAction(g,p,action){
  const {choices,npc}=bankLockboxDialogue(g,p);
  if(!npc||action==='close'){p.ui=null;return true;}
  if(['next','prev','up','down'].includes(action)){p.ui.index=1-p.ui.index;return true;}
  if(action==='use')action=choices[p.ui.index]?.action;
  if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
  if(action==='close'){p.ui=null;return true;}
  if(action!=='open')return true;
  if(!hasKey(p)){p.ui.notice='Only your own lockbox key can open a vault. Ask Griphook upstairs.';return true;}
  const vault=state(g),id=accountOwner(p);
  if(vault.owner===id&&!vault.next){p.ui.notice='That is already your lockbox.';return true;}
  if(vault.next){p.ui.notice='The attendant is changing the vault. Wait for the door to reopen.';return true;}
  if(g.players.some(inside)){
    p.ui.notice='Someone’s in the vault. You have to ask them to get out.';
    return true;
  }
  vault.next=id;
  p.ui=null;
  g.onSound?.('doorOpen',door);
  g.persist?.();
  return true;
}

function canWalk(g,x,y){
  const vault=state(g);
  const platform=x>=7939&&x<=8105&&y>=door.y&&y<=4170;
  const lockbox=x>=7991&&x<=8069&&y>=3965&&y<=door.y;
  if(lockbox)return vault.door>=1;
  return platform&&!(y<door.y+10&&(x<8009||x>8051));
}

export function tickBankLockboxes(g,dt,inputs,readInput,primary){
  const train=g.trainTest,vault=state(g);
  if(primary){train.time+=dt;g.time+=dt;}
  train.preparing=false;
  if(vault.next&&!g.players.some(inside)){
    vault.door=Math.max(0,vault.door-dt*1.6);
    if(!vault.door){vault.owner=vault.next;vault.next=null;g.persist?.();}
  }else if(vault.owner&&!vault.next)vault.door=Math.min(1,vault.door+dt*1.3);
  const trip=vault.trip;
  if(trip){
    trip.elapsed+=dt;
    const party=g.players.filter(p=>trip.passengers.includes(p.id));
    const ratio=Math.min(1,trip.elapsed/rideSeconds),progress=trip.returning?1-ratio:ratio;
    const position=cartPoint(progress),rear=cartPoint(progress,43);
    for(const [i,p] of party.entries()){
      const car=i<2?position:rear,row=i<4?-6:8,seat=i===4?0:i%2?6:-6;
      p.x=car.x+Math.cos(car.angle)*row-Math.sin(car.angle)*seat;
      p.y=car.y+Math.sin(car.angle)*row+Math.cos(car.angle)*seat;
      p.faceX=Math.cos(car.angle);p.faceY=Math.sin(car.angle);
      p.moving=false;p.bankingRider=true;
    }
    if(Math.floor((trip.elapsed-dt)*7)!==Math.floor(trip.elapsed*7))g.onSound?.('clack',position);
    if(ratio>=1){
      vault.trip=null;
      for(const p of party)delete p.bankingRider;
      if(trip.returning){
        if(!g.players.some(inside)&&!g.players.some(p=>!trip.passengers.includes(p.id))){
          vault.owner=null;vault.next=null;vault.door=0;
        }
        moveParty(g,party,'diagon',i=>({x:entrance.x+8*Math.floor(i/2),y:entrance.y+18+(i%2)*12}));
        return true;
      }
      for(const [i,p] of party.entries()){p.x=dock.x+((i%3)-1)*21;p.y=dock.y+Math.floor(i/3)*17-6;}
      g.persist?.();
    }
  }
  for(const p of g.players){
    const input=readInput(g.players,p,inputs),old=train.previous.get(p.id)||{};
    train.previous.set(p.id,{...input});
    if(trip?.passengers.includes(p.id)||p.hp<=0)continue;
    g.tickHeroVitals?.(p,dt);
    if(p.ui){
      p.moving=false;
      if(!dispatchDialogueInput(g,p,input,old,!!p.ui.bankLockbox))for(const action of ['close','next','prev','down','up','panel','use','store']){
        if(!p.ui)break;
        const pressed=input[action]||action==='use'&&p.ui.bankLockbox&&input.interact;
        if(pressed&&!(old[action]||action==='use'&&old.interact))g.inventoryAction?.(p,action);
      }
      if(input.inventory&&!old.inventory)p.ui=null;
      continue;
    }
    const mx=input.x||0,my=input.y||0,magnitude=Math.hypot(mx,my),step=95*dt/Math.max(1,magnitude);
    const x=p.x+mx*step,y=p.y+my*step;
    p.moving=false;
    if(canWalk(g,x,p.y)&&x!==p.x){p.x=x;p.moving=true;}
    if(canWalk(g,p.x,y)&&y!==p.y){p.y=y;p.moving=true;}
    if(p.moving){p.faceX=mx/magnitude;p.faceY=my/magnitude;p.step=(p.step||0)+step*.13;}
    if(input.interact&&!old.interact)interactBankLockbox(g,p);
    else if(input.inventory&&!old.inventory)g.openInventory?.(p);
  }
  return true;
}

export function bankCartPosition(g){
  const trip=state(g).trip;
  const travel=trip?(trip.returning?1-trip.elapsed/rideSeconds:trip.elapsed/rideSeconds):1;
  return {...cartPoint(travel),rear:cartPoint(travel,43),moving:!!trip,route,dock,door,chest,attendant,progress:state(g).door};
}
