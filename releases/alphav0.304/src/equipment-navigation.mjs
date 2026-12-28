// Spatial topology for the identical 5-row paper dolls in the normal inventory
// and Hemming. Item IDs and save ordering are intentionally independent.
export const EQUIPMENT_LAYOUT=Object.freeze([
 Object.freeze([null,'head',null]),
 Object.freeze(['back','neck','cape']),
 Object.freeze(['gloves','chest','shoulders']),
 Object.freeze(['hand1','pants','hand2']),
 Object.freeze([null,'feet',null]),
]);
const position=slot=>{
 const row=EQUIPMENT_LAYOUT.findIndex(line=>line.includes(slot));
 return row<0?null:[row,EQUIPMENT_LAYOUT[row].indexOf(slot)];
};
export function equipmentNeighbor(slot,direction){
 const p=position(slot);if(!p)return 'head';
 const [row,col]=p;
 if(direction==='prev'||direction==='next'){
  const dx=direction==='prev'?-1:1,target=EQUIPMENT_LAYOUT[row][col+dx];
  if(target)return target;
  // At either tapered end of the doll, diagonally adjacent flanks are
  // the closest horizontally. Never wrap from one side to the other.
  if(row===0||row===4)return EQUIPMENT_LAYOUT[row===0?1:3][col+dx]||slot;
  return slot;
 }
 if(direction!=='up'&&direction!=='down')return slot;
 const line=EQUIPMENT_LAYOUT[row+(direction==='up'?-1:1)];
 if(!line)return slot;
 return line[col]||line[1]||slot;
}
export const EQUIPMENT_NEIGHBORS=Object.fromEntries(EQUIPMENT_LAYOUT.flat().filter(Boolean).map(slot=>[
 slot,Object.fromEntries(['prev','next','up','down'].map(d=>[d,equipmentNeighbor(slot,d)]))
]));
// A rectangular grid cannot cross from the end of one row into the next
// on a horizontal input, or from its bottom to its top on a down input.
export function gridNeighbor(index,direction,columns,count){
 index=Math.max(0,Math.min(count-1,index));
 const col=index%columns;
 if(direction==='prev')return col>0?index-1:index;
 if(direction==='next')return col<columns-1&&index+1<count?index+1:index;
 if(direction==='up')return index>=columns?index-columns:index;
 if(direction==='down')return index+columns<count?index+columns:index;
 return index;
}
// The game places the gear grid on the right half of the full-width bag.
// When entering the bag for the first time, start beneath the feet.
export const defaultFeetPackColumn=5;

// Only the solo portrait inventory varies the backpack grid; save data stays in its
// original 32-slot order and the desktop/co-op default remains eight columns.
export const inventoryPackColumns=ui=>ui?.inventoryColumns===6?6:8;
