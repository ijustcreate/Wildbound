/** Small, surface-mounted objects for the 1885 shops. Entries follow furniture order. */
const rows=[
 'Room numbers:label|Brass room keys:key|Guest ledger:book|Ink bottle:ink|Blue quilt patch:cloth|Pillow roll:roll|Red quilt patch:cloth|Woven blanket:roll|Yellow quilt patch:cloth|Seed-thread bundle:thread|Blue bedspread:cloth|Linen roll:roll|Iron kettle:kettle|Firewood bundle:wood|Breakfast plates:plate|Tin cups:cup|Table lamp:lamp|Reading book:book|Shelf folios:book|Guest bell:bell|Registration pen:pen|Coal scuttle:bucket|Table vase:plant',
 'Rye loaf:bread|Round biscuits:bread|Spice jars:jar|Coiled twine:rope|Canvas roll:roll|Button tins:tin|Molasses bottle:bottle|Lamp oil: bottle|Apple basket:fruit|Pear basket:fruit|Barrel tap:tap|Scoop:spoon|Cart canvas:cloth|Cart rope:rope|Receipt book:book|Coin tray:plate|Weights:weight|Counter bell:bell|Flour scoop:spoon|Sack tie:thread|Nail tin:tin|Hammer handle:wood|Price slate:slate',
 'Bunk blanket:cloth|Bunk pillow:roll|Cell key:key|Key hook:hook|Iron lock:lock|Hinge plate:tin|Case notice:label|Blue thread:thread|Evidence sketch:label|Case ledger:book|Ink bottle:ink|Steel pen:pen|Desk lamp:lamp|Spare seal:stamp|Boot brush:brush|Oil tin:tin|Warrant folio:book|County map:label|Shelf docket:book|Red seal:stamp|Door bolt:tap|Dust cloth:cloth|Parcel twine:rope',
 'North mail letters:letter|North sorting tabs:label|East mail letters:letter|East sorting tabs:label|South mail letters:letter|South sorting tabs:label|West mail letters:letter|West sorting tabs:label|Address ledger:book|Pen nib:pen|Ink bottle:ink|Postmark stamp:stamp|Wax sticks:thread|Parcel scales:weight|Receipt slips:letter|Sorting tray:plate|Canvas mail sack:roll|Sack cord:rope|Registered tag:label|Cart mail bag:roll|Parcel knot:rope|Route map:label|Dispatch envelope:letter',
 'Crucible:cup|Coal chips:weight|Bellows handle:wood|Tongs grip:brush|Sample tongs:spoon|Tool tag:label|Balance weights:weight|Gold sample:coin|Grain sample:fruit|Assay ledger:book|Fine sieve:plate|Mortar pestle:spoon|Powder tin:tin|Sample jar:jar|Sack seal:stamp|Wheat heads:thread|Grain scoop:spoon|Sack cord:rope|Test note:label|Weight case:tin|Ledger ink:ink|Receipt pen:pen|Recorded assay:book',
 'Mirror bevel:tin|Shaving cup:cup|Soap cake:tin|Comb:brush|Folded towel:cloth|Hair tonic:bottle|Brush pot:cup|Razor case:tin|Second towel:cloth|Wash basin:plate|Soap dish:plate|Hair tonic bottle:bottle|Brush handle:brush|Linen bundle:roll|Hot water bucket:bucket|Bath soap:tin|Bath towel:cloth|Water pitcher:cup|Spare pail:bucket|Pail hoop:tap|Appointment slate:slate|Clean comb:brush|Scent bottle:bottle',
 'Safe dial:lock|Brass key:key|Coin roll:roll|Deposit bag:rope|Savings ledger:book|Loan register:book|Loan seal:stamp|Spring receipts:letter|Account book:book|Index tabs:label|Cash folio:book|Archive label:label|Counter grille:hook|Receipt tray:plate|Counter bell:bell|Ink bottle:ink|Loan ledger:book|Desk pen:pen|Coin scale:weight|Audit sheet:label|Desk ink:ink|Seal stamp:stamp|Potted fern:plant',
 'Oak barrel tap:tap|Barrel hoop:tin|Spare corks:weight|Barrel tag:label|Root beer:bottle|Sarsaparilla:bottle|Bottle label:label|Syrup jar:jar|Cider bottle:bottle|Glass mug:cup|Root beer mug:cup|Bar towel:cloth|Bar bell:bell|Table cups:cup|Coaster:plate|Supper bread:bread|Card deck:book|Music folio:book|Table lamp:lamp|Piano score:label|Fiddle rosin:tin|Song sheet:letter|Music stand clip:hook'
];
export const westernDetails=rows.map(row=>row.split('|').map(entry=>{
 const [name,type]=entry.split(':');return {name,type:type.trim()};
}));

// Each object uses a 16 by 14 native-pixel cell with a dark contour and lit edge.
export function drawWesternDetail(c,type){
 const r=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const ink='#392b2a',wood='#98603b',light='#d7a267',paper='#e6c48a',metal='#9a9990',gold='#e4b65d',red='#a35438',green='#638064';
 const box=(x,y,w,h,col,shine=light)=>{r(ink,x,y,w,h);r(col,x+1,y+1,w-2,h-2);r(shine,x+2,y+1,w-4,1);};
 const oval=(x,y,w,h,col)=>{r(ink,x+2,y,w-4,1);r(ink,x+1,y+1,w-2,h-2);r(ink,x,y+2,w,h-4);r(col,x+2,y+1,w-4,h-2);r(col,x+1,y+2,w-2,h-4);};
 switch(type){
 case 'book':case 'slate':
  box(1,3,14,10,type==='slate'?green:red);r(paper,3,10,10,2);r(gold,3,4,2,6);r(light,7,6,5,1);break;
 case 'letter':case 'label':
  box(1,3,14,9,paper,'#f3dca7');r(wood,4,6,7,1);r(wood,4,8,5,1);r(red,11,8,2,2);break;
 case 'cloth':case 'roll':
  box(1,4,14,9,type==='cloth'?green:wood);r(paper,3,6,10,1);r(gold,5,5,2,7);r(ink,12,6,1,5);break;
 case 'bottle':case 'jar':
  r(ink,5,1,6,3);r(gold,6,1,4,2);box(3,4,10,9,green,'#a3b68b');r(paper,5,7,6,3);break;
 case 'cup':case 'kettle':case 'bucket':
  box(3,4,9,9,type==='kettle'?wood:metal);r(ink,11,5,4,6);r(metal,12,6,2,3);r(ink,4,2,7,2);break;
 case 'plate':case 'coin':
  oval(1,5,14,7,type==='coin'?gold:metal);r(paper,4,6,7,2);break;
 case 'key':case 'hook':case 'lock':
  oval(2,2,7,7,gold);r(ink,4,4,3,3);r(gold,8,6,6,2);r(gold,12,7,2,3);break;
 case 'ink':case 'stamp':case 'tin':
  box(3,5,10,8,type==='ink'?'#495363':metal);r(ink,5,2,6,3);r(gold,6,2,4,1);break;
 case 'pen':case 'spoon':
  r(ink,2,9,12,3);r(light,3,9,10,1);oval(10,5,5,5,metal);break;
 case 'lamp':case 'bell':
  box(4,3,8,9,gold);r(paper,6,4,4,5);r(ink,3,11,10,2);r(gold,6,1,4,2);break;
 case 'rope':case 'thread':
  oval(2,3,12,10,wood);oval(4,5,8,6,gold);r(ink,6,7,4,2);break;
 case 'bread':case 'fruit':
  oval(2,4,12,9,type==='bread'?wood:red);r(gold,4,5,6,2);r(ink,7,5,1,3);break;
 case 'wood':case 'brush':
  box(1,5,14,7,wood);for(let x=4;x<13;x+=3)r(gold,x,7,1,4);break;
 case 'weight':case 'tap':
  box(4,5,8,8,metal);r(gold,6,2,4,3);break;
 case 'plant':
  box(5,9,6,5,wood);r(green,7,2,2,8);r(green,3,4,4,3);r(green,9,3,4,3);break;
 default:box(2,4,12,9,wood);
 }
}
