export const HOGWARTS_DIVINATION_ROOM='hogwarts-divination';
export const DIVINATION_CLASSROOM='Divination Classroom';

export const DIVINATION_TOWER_ENTRANCE=Object.freeze({
  id:'divination-up', x:248, y:486, arrival:{x:263,y:490},
  label:'Climb the ladder to Divination Tower', to:HOGWARTS_DIVINATION_ROOM, toPort:'divination-down', style:'trapdoor',
});

const footprint=(id,x,y,rx,ry)=>({id,x,y,rx,ry});
const tables=[[166,183],[394,183],[164,265],[396,265],[185,345],[375,345]].map(([x,y],index)=>{
  const id=`tea-table-${index+1}`;
  const chairs=[-1,1].map(side=>{
    const upholstered=(index%2===0&&side<0)||(index===3&&side>0);
    const name=side<0?'west':'east';
    return {...footprint(`${id}-${name}`,x+side*41,y+16,13,9),side,upholstered,cushionHeight:18};
  });
  return {...footprint(id,x,y,23,13),chairs};
});
const furniture={
  readingTable:footprint('reading-table',280,138,28,12),
  wingback:{...footprint('wingback',333,126,18,12),side:0,upholstered:true,cushionHeight:16},
  hearth:footprint('hearth',147,122,29,14),
  westShelf:footprint('west-shelf',88,155,17,12),
  eastShelf:footprint('east-shelf',472,155,17,12),
  sideboard:footprint('tea-sideboard',447,218,21,11),
};

export const DIVINATION_TOWER_MAP=Object.freeze({
  id:HOGWARTS_DIVINATION_ROOM, name:'Divination Tower', width:560, height:480,
  floor:[[104,95],[456,95],[518,145],[518,366],[454,416],[106,416],[42,366],[42,145]].map(([x,y])=>({x,y})),
  tables, furniture, hearths:[],
  ports:[{id:'divination-down',x:280,y:377,arrival:{x:280,y:341},reach:33,
    label:'Descend through the trapdoor',to:'hogwarts-floor-3',toPort:'divination-up'}],
});

const blockers=[...tables.flatMap(table=>[table,...table.chairs]),...Object.values(furniture)];
const [hatch]=DIVINATION_TOWER_MAP.ports;
const walls=DIVINATION_TOWER_MAP.floor.map((a,index,points)=>{
  const b=points[(index+1)%points.length], dx=b.x-a.x,dy=b.y-a.y;
  const length=Math.hypot(dx,dy);
  return {x:a.x,y:a.y,nx:-dy/length,ny:dx/length};
});
const inside=(x,y,inset)=>walls.every(wall=>(x-wall.x)*wall.nx+(y-wall.y)*wall.ny>=inset);

export function divinationTowerWalkable(x,y,radius=0){
  if(!inside(x,y,radius+6))return false;
  const hatchDistance=((x-hatch.x)/(22+radius))**2+((y-hatch.y)/(12+radius))**2;
  if(hatchDistance<=1)return false;
  return blockers.every(prop=>{
    const dx=Math.max(0,Math.abs(x-prop.x)-prop.rx),dy=Math.max(0,Math.abs(y-prop.y)-prop.ry);
    return dx*dx+dy*dy>radius*radius;
  });
}

// There are no internal walls. A segment between two points inside the octagon stays inside.
export function divinationTowerAcousticBlocked(x1,y1,x2,y2){
  return !inside(x1,y1,3)||!inside(x2,y2,3);
}
