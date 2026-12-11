export const REDWOOD_ITEMS={
  redwood_star_crystal:{
    name:'Incomplete star crystal',stack:1,rarity:'unique',sellPrice:0,color:'#accaff',
    description:'Six pieces of fallen starlight, joined by the canopy elder. The crystal still needs a home.',
  },
  redwood_mystic_staff:{
    name:'Staff of the canopy mystics',stack:1,rarity:'unique',sellPrice:0,color:'#bc935f',
    description:'Old redwood heartwood cradles an empty socket below a crescent of worn gold.',
  },
  redwood_starfall_staff:{
    name:'Starfall Staff',base:'staff',slot:'hand1',twoHanded:true,stack:1,
    magic:true,redwoodStarfall:true,damage:32,manaCost:15,rarity:'unique',sellPrice:0,
    color:'#c6b6ff',artColor:'#97745b',
    description:'Tap to call down a star shard. Aim and hold the cast to call a shower across the glowing circle.',
  },
};

function pixels(context,x,y,rows,colors){
  for(const [dy,row] of rows.entries()){
    for(const [dx,key] of [...row].entries()){
      if(key==='.')continue;
      context.fillStyle=colors[key];
      context.fillRect(Math.round(x)+dx,Math.round(y)+dy,1,1);
    }
  }
}

const moon=['..ggg..','..ggh..','.ggh...','.gg....','.ggy.y.','..ggggg','...sss.','...sis.','....s..'];
const wood=['....oi','...oi.','..oi..','.oi...','oi....'];
const colors={g:'#a98850',h:'#fff0b6',y:'#dfbd73',s:'#5b467d',i:'#c4cfff',o:'#523b32'};

export function drawRedwoodStaff(context,butt,tip,lit=true){
  const steps=Math.max(1,Math.ceil(Math.hypot(tip.x-butt.x,tip.y-butt.y)));
  for(let i=0;i<=steps;i++){
    const x=Math.round(butt.x+(tip.x-butt.x)*i/steps),y=Math.round(butt.y+(tip.y-butt.y)*i/steps);
    context.fillStyle='#392b2a';context.fillRect(x-1,y-1,3,3);
    context.fillStyle=i%7===0?'#be925d':'#805646';context.fillRect(x,y,1,1);
  }
  pixels(context,tip.x-3,tip.y-5,moon,lit?colors:{...colors,i:'#392b40'});
}

export function drawRedwoodItem(context,id){
  if(id==='redwood_star_crystal'){
    pixels(context,8,6,['.....s....','....sis...','...siii...','..siihs...','.siiiiis..','.sighiiss.','..siiis...','...sss....'],colors);
  }else if(id==='redwood_starfall_staff'||id==='redwood_mystic_staff'){
    drawRedwoodStaff(context,{x:4,y:20},{x:17,y:7},id==='redwood_starfall_staff');
    pixels(context,3,17,wood,{o:'#392b2a',i:'#be925d'});
  }else return false;
  return true;
}
