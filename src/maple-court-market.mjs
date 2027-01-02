import {yardPose,yardAction,paintYardScooter,paintYardBicycleShadow} from './maple-yard-art.mjs';
import {pioneerDress} from './maple-trade-art.mjs';
import {breadSign,lemonSign,bakeryMat} from './maple-court-trim.mjs';
import {drawVisits} from './maple-visit-art.mjs';
import {homeSpeech} from './maple-court-home.mjs';
import {homePose,paintResident} from './maple-court-home-art.mjs';
import {drawWorldSpeech} from './pixel-chat.mjs';
import {speechMouth} from './dialogue-mouth.mjs';
import {courtSeatPose} from './maple-court-life.mjs';
import {X,Y,seats,inCottage,earlyBird} from './maple-court.mjs';
import {drawEarlyBirdFacade,paintCafeTable,paintCafeChair,paintCafePlanter,paintCafeUmbrella,paintCafeStage,paintCafeLamp,paintCafeBorder} from './early-bird-art.mjs';
import {neighbors,residents,lemonadeServer,lemonadeHours} from './maple-court-people.mjs';
import {drawShopShell} from './diagon-shop-architecture.mjs';
import {SHOP_FRONTAGES} from './diagon-shop-frontages.mjs';
import {drawBrinebellFixture} from './brinebell-fixture-art.mjs';
import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';

const shop={id:'early-bird',frontEntrance:true,x:X(29),y:Y(304)-82,
 frontage:{...SHOP_FRONTAGES.floreans,name:'EARLY BIRD',bay:'arches',roof:['#47323b','#873e3a','#b45b42','#ebac66']}};
function fixture(c,g,brinebellPart,x,y,w,h){
 drawBrinebellFixture(c,{brinebellPart,x:x-w/2,y:y-h,w,h,artLift:0},g);
}
function counter(c,g,x,y){
 fixture(c,g,'bar',x,y+12,96,43);
 // Enamel plaque and a row of glasses at the counter's native pixel scale.
 const block=(dx,dy,w,h,col)=>{c.fillStyle=col;c.fillRect(x+dx,y+dy,w,h);};
 block(-32,-6,64,14,'#503329');block(-30,-5,60,11,'#ecb746');
 drawPixelChatText(c,'LEMONADE',x-Math.floor(pixelChatTextWidth('LEMONADE')/2),y-3,'#513926');
 for(const u of [-31,-24,26]){
  block(u,-20,6,9,'#54332e');block(u+1,-19,4,7,'#ffdd58');
  block(u+1,-19,4,1,'#fffccc');block(u+3,-23,1,5,'#f8fff2');
 }
}
export function drawMarket(bounds,g,objects,mini,animator){
 const queue=(depth,courtPaint)=>objects.push({depth,courtPaint});
 const visible=(x,y,r)=>x+r>=bounds.left&&x-r<=bounds.right&&y+r>=bounds.top&&y-r<=bounds.bottom;
 if(visible(shop.x+70,shop.y,350)){
  if(!g.trainTest?.finalGame?.western){
   queue(Y(304)-2,c=>{
    if(!drawEarlyBirdFacade(c,earlyBird,g.time,mini)){
     drawShopShell(c,shop,1,false);breadSign(c,shop.x,shop.y+1,g);
    }
   });
   queue(Y(304)-125,c=>paintCafeBorder(c,earlyBird));
   queue(earlyBird.stage.top-9,c=>paintCafeStage(c,earlyBird.stage));
   for(const p of earlyBird.lamps)queue(p.y,c=>paintCafeLamp(c,p));
   for(const table of earlyBird.tables){
    queue(table.y,c=>paintCafeTable(c,table));
    if(table.umbrella)queue(table.y+18,c=>paintCafeUmbrella(c,table,g.players.some(p=>Math.hypot(p.x-table.x,p.y-table.y)<50)));
   }
   for(const seat of earlyBird.seats){
    queue(seat.y-35,c=>paintCafeChair(c,seat,false));
    queue(seat.y+2,c=>paintCafeChair(c,seat,true));
   }
   for(const p of earlyBird.planters)queue(p.y,c=>paintCafePlanter(c,p));
  }else{

  queue(Y(304)-100,c=>bakeryMat(c,shop.x,Y(305)));
  queue(Y(304),c=>{
   drawShopShell(c,shop,1,false);
   breadSign(c,shop.x,shop.y+1,g);
   fixture(c,g,'breadtable',X(24),Y(304)+1,60,47);
   fixture(c,g,'floursack',X(34),Y(304),40,44);
  });
   }
 }
 if(mini)return;
 drawVisits(g,queue,visible,animator);
 const t=g.trainTest,lines=t?.finalGame?.speech||{};
 for(const [id,line] of Object.entries(lines)){
  if(line.until<t.time||!!line.western!==!!t.finalGame.western)continue;
  const truck=id==='sundae-driver'?g.house?.vehicles?.find(v=>v.iceCream):null;
  const actor=truck||residents(g).find(a=>a.id===id)||line;
  if(visible(actor.x,actor.y,140))queue(Infinity,c=>drawWorldSpeech(c,{text:line.text,
   anchorX:actor.x-(truck?26:0),anchorY:actor.y-(truck?97:55),bounds,maxWidth:200}));
 }
 const x=X(76),y=Y(101);
 if(!t.finalGame.western&&visible(x,y,130)){
  queue(y-23,c=>{fixture(c,g,'awning',x,y-10,105,90);lemonSign(c,x,y-80);});
  queue(y+7,c=>{counter(c,g,x,y);
   if(!lemonadeServer(g)){const label=lemonadeHours.replace('–','-');c.fillStyle='#e2ca92';c.fillRect(x-36,y+13,72,10);drawPixelChatText(c,label,x-Math.floor(pixelChatTextWidth(label)/2),y+15,'#513926');}
  });
 }
 if(!animator)return;
 const actors=residents(g);
 for(const [i,a] of actors.entries()){
  if(a.cafeDoorIdle||!visible(a.x,a.y,70)||a.indoors&&!g.players.some(p=>inCottage(neighbors[i].home,p)))continue;
  const home=yardPose(a,g.time)??homePose(a);
  const pose=home?.actor??(a.courtSeat?courtSeatPose(g,a,a.size):a);
  const seat=a.courtSeat&&seats.find(s=>s.id===a.courtSeat);
  const speech=lines[a.id]?.until>=t.time||a.job?null:a.speech||homeSpeech(neighbors[i],a,actors,(g.sky?.elapsed||0)%480);
  queue(home?.depth??(seat?.swing?seat.base+7:a.y),c=>{
   const speaker=speech?{...pose,speechMouth:speechMouth(speech,g.time%3)}:pose;
   c.save();if(a.yardUse?.action==='scoot')paintYardScooter(c,a,speaker);else if(a.yardUse?.action==='ride')paintYardBicycleShadow(c,a,speaker);paintResident(c,speaker,g.time,animator);
   if(a.job)pioneerDress(c,a);else yardAction(c,a,g.time);
   c.restore();
  });
  if(speech)queue(Infinity,c=>{
   // Keep the bubble clear of the people across the table.
   const table=a.homeUse?.kind==='eat'?a.homeUse.table:null;
   const anchorY=table?Math.min(pose.y-a.size,table.y-72):pose.y-a.size;
   drawWorldSpeech(c,{text:speech,anchorX:pose.x,anchorY,bounds,maxWidth:178,
    avoid:table?[{x:table.x-44,y:table.y-66,w:table.w+88,h:table.h+112}]:[]});
  });
 }
}
