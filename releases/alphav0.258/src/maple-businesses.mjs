import {westernDetails} from './maple-interior-details.mjs';
// Western plans use the same perimeter and street doors as the 2020 parcels.
// Coordinates are native pixels from the north-west corner, irrespective of frontage.
export const trades=[
 ['Maple Hotel','ROOMS · 25¢','Sign guest book','1885 • The Vales took in eighteen families when the creek rose. Room six became a school.'],
 ['General Store','PARK & CO.','Buy provisions · 1 coin','1871 • The Parks used wheat receipts as money. The first cash drawer was a biscuit tin.'],
 ["Sheriff’s Office",'BELL · COUNTY LAW','Read case book','1885 • Seven grain sacks missing. No arrests. Follow the blue thread to Reed Farm.'],
 ['Post Office','U.S. MAIL','Sort the mail','1885 • A damp letter for Sheriff Bell. “I moved the seed uphill. Look under the hotel stairs.”'],
 ['Assay Office','REED · WEIGHTS','Test the grain','1862 • A speck of gold brought the Reeds here. Their scales now weigh more wheat than gold.'],
 ['Barber','LIN · BATHS','Read the Gazette','1885 • Lin’s proof sheet reads SEVEN SACKS MISSING. Someone has crossed out the last word in blue.'],
 ['Bank','MOSS SAVINGS','Inspect the ledger','1885 • A note in the margin reads “Suspend all loans until the spring wheat comes in.”'],
 ['Saloon','FINCH · MUSIC','Order root beer · 1 coin','1885 • Finch rang the supper bell until every family reached the high ground.']
];
const plans=[
 [['screen',143,110,12],['screen',277,110,12],['screen',418,110,12],['screen',558,110,12],['bluebed',68,89],['redbed',214,89],['yellowbed',470,89],['bluebed',630,89],['hearth',60,211],['roundtable',156,240],['roundtable',557,242],['bookcase',665,210],['bar',494,355,166],['keys',634,336],['casks',75,393],['patiotables',191,375,100]],
 [['breadrack',60,64],['ropeshelf',280,64],['bottles',375,64],['fruitbaskets',62,161],['casks',373,171],['handcart',66,252],['bar',315,281,138],['floursack',63,378],['toolrack',375,381]],
 [['bunks',65,77],['shackles',139,76],['bars',92,134,147],['poster',245,76],['writingdesk',220,322,104],['toolrack',53,387],['bookcase',267,393]],
 [['mail',69,70,87],['mail',173,70,87],['mail',273,70,87],['writingdesk',252,159,115],['bar',233,263,158],['floursack',306,343],['handcart',135,342]],
 [['forgefire',64,83],['toolrack',331,74],['scales',77,175,95],['mortar',309,166],['floursack',62,265],['logdesk',320,264,94]],
 [['mirror',75,78,90],['chair',73,144],['mirror',221,166,92],['chair',221,231],['shavingbench',62,262],['tub',243,356],['metalbucket',53,361]],
 [['safe',84,95,101],['bookcase',208,63],['bookcase',321,63],['bars',140,154,224],['bar',140,201,220],['logdesk',95,346,115],['roundtable',220,317],['plant',45,391]],
 [['casks',59,67],['bottles',147,61],['bottles',232,61],['bar',128,131,199],['roundtable',66,234],['patiotables',178,280,91],['musicStand',237,331]]
];
const heights={screen:126,bars:72,safe:85,mail:78,mirror:76,bunks:72,chair:47,bar:49,shackles:56,floursack:45,keys:70};
export function businessPlan(b){
 const furniture=plans[b.index].map(([part,x,y,w=69])=>{
  const h=part==='screen'?91:part==='bars'?10:part==='bar'?29:part.endsWith('bed')?65:33;
  return {kind:'trade',lot:b.index,part,x:b.left+x-w/2,y:b.top+y-h,w,h,artLift:(heights[part]||66)-h};
 });
 const details=westernDetails[b.index];
 const slots=furniture.flatMap(f=>Array(Math.min(10,Math.floor(f.w*.76/12))).fill(f));
 for(let i=0;i<details.length;i++){
  const parent=slots[Math.floor(i*slots.length/details.length)];
  (parent.westernDetails??=[]).push(details[i]);
 }
 const walls=b.walls.filter(f=>f.x===b.left||f.y===b.top||f.x+f.w===b.right||f.y+f.h===b.front);
 const doors=b.doors.filter((d,i)=>!i||d.garden);
 return {...b,walls,doors,furniture,rugs:[],bathroom:null,trade:trades[b.index]};
}
