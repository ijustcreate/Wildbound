import {businesses,doorstep,X,Y,inCottage} from './maple-court.mjs';
import {courtSpeech} from './maple-visits.mjs';
import {trades} from './maple-businesses.mjs';

// One ancestor per portrait, with a distinct identity, outfit and beat.
const cast=[
 ['Silas','innkeeper','#804129','I marked the flood on the hotel post. The children think it measures how tall the creek grew.','Everybody gets a bed tonight. I can sleep at the desk.'],
 ['Alma','cook','#507676','We had flour for twelve. I rolled the dough thinner and called it supper for thirty.','Seven sacks under the stairs. I promised to keep them dry, not bake them.'],
 ['Dot','page','#b26143','I carry the room keys on a string. Six is missing because the teacher never goes home.','I found six! It was holding down a corner of the school map.'],
 ['Gus','runner','#ac8239','A blue stitch means seed wheat. Red means biscuits. I am under orders to learn the difference.','I helped Mrs Reed carry the blue ones. Don’t tell the sheriff until she gets here.'],
 ['Ezra','merchant','#763e34','I lent out my best canvas to cover the seed. Now the sugar is getting wet.','Never mind the sugar. Tomorrow we sell it by the brick.'],
 ['Mae','outfitter','#376661','I sewed blue thread through every seed sack. Even in the rain I could spot one across the road.','I saved a length of blue for the quilt. One square for each household.'],
 ['Josiah','sheriff','#385575','Seven sacks gone from Reed Farm. I followed the tracks until the creek took them.','Knox brought the letter. No thief after all. Tomorrow I’m helping carry them back.'],
 ['Pearl','postmaster','#79404c','The water took the bridge. I carried the mail across in a wash tub.','One wet letter cleared a good name. Now I dry every envelope by the stove.'],
 ['Ruth','assayer','#39654b','I weigh gold for a living. This morning I weighed out the last of our planting wheat.','My letter was late. Tell Bell I hid the seed at the hotel before the flood.'],
 ['Eli','gleaner','#aa5d32','I cut a path between the wheat rows. Follow it to the little grain cart.','Seven sacks, seven trips. I took the lightest and still had to sit down twice.'],
 ['May','seed keeper','#73485f','I count the full heads and knot blue thread round the best. Those are next year’s crop.','I kept one handful for the school garden. We’ll plant it when the water falls.'],
 ['Arthur','barber','#395967','Folks tell me things when I have a razor in my hand. Today I heard seven different thieves named.','I set the type myself. Tomorrow’s Gazette will print an apology on page one.'],
 ['Clara','banker','#68353b','Every farm on this ledger owes me money. Every name here also helped me lift the safe.','I drew a line through the debts. Let the children inherit the farms.'],
 ['Jude','fiddler','#674878','Three strokes of the supper bell means high water. I hope nobody comes looking for stew.','I wrote the flood tune in seven bars. Nobody can dance to it yet.']
];
export const years=[
 '1862 · Reed finds gold dust at the ford. The camp takes its name from a lone maple.',
 '1871 · Park opens a store. Wheat receipts buy boots, lamp oil and a night at the Vale hotel.',
 '1885 · A flood takes the bridge. Seven missing sacks turn up dry under the hotel stairs.',
 '1886 · The town sows the saved seed. Moss cancels the farm loans. Finch pays the bridge crew in stew.',
 '1891 · Lin’s Gazette prints the flood story. Knox saves the water-stained letter.',
 '1924 · A footbridge replaces the wagon crossing. The old bell becomes the park bell.',
 '1968 · The hotel and shops become houses. The Vale family keeps the guest book.',
 '2020 · The Reeds plant mint on the old farm. Look for the blue stitch on the family quilt.'
];
export function pioneers(g,neighbors){
 const time=(g.sky?.elapsed??120)%480;
 return neighbors.map(({actor,lot,slot},i)=>{
  const [first,job,shirt,morning,evening]=cast[i],b=businesses[lot];
  const kid=actor.size<45,field=i===9||i===10;
  // Walk between the counter and the street. The two gleaners work separate rows.
  const phase=(time+i*17)%96,span=phase<42?0:phase<49?(phase-42)/7:phase<89?1:(96-phase)/7;
  const shift=([0,-1,1,2][slot]||0)*31;
  const distance=[140,90,90,84,90,100,90,90][lot],outside=[90,24,55,55,55,24,55,55][lot];
  const offset=-distance+(distance+outside)*span;
  const post=doorstep(b,offset,shift*Math.min(1,Math.abs(offset)/58));
  const dir=phase<49?1:-1,moving=span>0&&span<1;
  const x=field?X(i===9?89:101)+Math.sin(time*.23+i)*46:post.x;
  const y=field?Y(281)+(i===9?63:123):post.y;
  const person={...actor,id:'maple-1885-'+i,name:first+' '+actor.name.split(' ').at(-1),job,lot,kid,mapleTailoring:job,
   appearance:{...actor.appearance,shirt,pants:i%2?'#513943':'#3c4249'},equipment:{
    ...(!kid&&['sheriff','gleaner','outfitter','runner','innkeeper','banker','postmaster'].includes(job)?{head:
     job==='sheriff'||job==='outfitter'?'marlow_hat':job==='gleaner'||job==='runner'?'maple_straw_hat':'maple_bowler_hat'}:{}),
    chest:['cook','merchant','barber','assayer','seed keeper'].includes(job)?'safari_vest':job==='sheriff'?'marlow_vest':['innkeeper','postmaster','banker'].includes(job)?'ranger_jacket':'marlow_vest',
    pants:'marlow_trousers',feet:'marlow_boots'
   },
   x,y,faceX:field?Math.sign(Math.cos(time*.23+i)):b.entry.nx*dir,faceY:field?0:b.entry.ny*dir,
   walking:field||moving,moving:field||moving,step:time*8,indoors:!field&&inCottage(b,{x,y}),
   line:time<240?morning:evening};
  return person;
 });
}
const near=(p,x,y,r)=>Math.hypot(p.x-x,p.y-y)<r;
export function heritageTarget(g,p,actors){
 const west=!!p.mapleWest;
 if(near(p,X(90),Y(53),50))return {history:true,label:west?'READ TOWN CHRONICLE · 1885':'READ MAPLE HISTORY · 2020'};
 if(!west)return;
 if(near(p,X(202),Y(128),54))return {recover:true,label:'RECALL DELOREAN TO GARAGE'};
 const person=actors.filter(a=>a.indoors===inCottage(businesses[a.lot],p)&&near(p,a.x,a.y,52))
  .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
 if(person)return {person,line:person.job+' · '+person.line,label:'TALK · '+person.name.toUpperCase()};
 if(Math.abs(p.x-X(95))<14*15&&Math.abs(p.y-Y(287))<14*7)
  return {harvest:true,label:p.reedSeed?'CHECK BLUE THREAD':'GATHER SEED WHEAT'};
 const shop=businesses.find(b=>inCottage(b,p));
 if(shop)return {shop,label:shop.index===2&&p.reedSeed&&!p.mapleCase?'SHOW BLUE THREAD':shop.trade[2].toUpperCase()};
}
export function useHeritage(g,p,target){
 const say=text=>courtSpeech(g,p,text);
 if(target.history){
  const count=p.mapleChronicle||0;
  p.mapleChronicle=(count+1)%(p.mapleWest?3:years.length);
  return say(years[count%(p.mapleWest?3:years.length)]);
 }
 if(target.harvest){
  p.reedSeed=true;g.persist?.();
  return say('Reed Farm · Seed wheat tied with blue thread. Show it to Sheriff Bell east of the park.');
 }
 const i=target.shop.index;
 if(i===2&&p.mapleCase)return say('Bell · Case closed. Ruth Reed saved the wheat. I owe her an apology, and a new pair of boots.');
 if(i===2&&p.reedSeed&&!p.mapleCase){
  p.mapleCase=true;p.coins=(p.coins||0)+3;g.persist?.();
  return say('Bell · That stitch matches the sacks at the hotel. Case closed! Three coins for your trouble.');
 }
 if(i===1||i===7){
  if(p.hp>=p.maxHp)return say(trades[i][3]);
  if(!(p.coins>=1))return say('One coin, please. Sheriff Bell is paying for leads on the missing wheat.');
  p.coins--;p.hp=Math.min(p.maxHp,p.hp+(i===1?45:25));g.persist?.();
  return say(i===1?'Park provisions · Bread and apples restored your health.':'Finch · One cold root beer, straight from the cellar.');
 }
 if(i===0){p.mapleGuest=true;g.persist?.();}
 return say(trades[i][3]);
}
