import {TAROT_CARDS} from './tarot-card-data.mjs';
import {TAROT_SYMBOL_GUIDE} from './tarot-symbol-guide.mjs';
import {HOGSMEADE_BUILDINGS,inHogsmeadeBuilding} from './hogsmeade-layout.mjs';
import {expeditionReality,expeditionRoom} from './expedition-player-layers.mjs';
const inn=HOGSMEADE_BUILDINGS[0];
export const TAROT_WITCH=Object.freeze({id:'tavern-tarot-witch',name:'Wynonna Ryder Waite',title:'Tarot Card Reader',building:inn.id,x:inn.x-95,y:inn.y+25,seat:'table-stool',faceX:1,faceY:0,animationAction:'train_sit',sprite:'player',kind:'player',hp:1,maxHp:1,tavernPatron:'tarot',beat:.9,appearance:{skin:'#d7b3a1',hair:'bob',hairColor:'#2e2228',eyeColor:'#47312e',face:'brinebell_soft',build:'slim',facialHair:'none',shirt:'#3d293c',pants:'#2c2831',shoes:'#382a32'},equipment:{chest:'arcanist_robe'}});
export const TAROT_SPREADS=Object.freeze({
 three:{name:'Three-card reading',positions:[
  ['Past','Look at the conditions and experiences behind this question.'],['Present','Consider the choice or tension as it stands now.'],['Future','Consider a possible direction to explore; this is not a prediction.']]},
 cross:{name:'Celtic Cross',positions:[
  ['Present situation','What is at the heart of your question now?'],['Crossing influence','What could complicate or support the situation?'],['Foundation','What underlying condition might be significant?'],['Recent past','What experience may still colour the decision?'],['Conscious aim','What matters to you or feels worth reaching for?'],['Near direction','What is a possible next development to consider, not a forecast?'],['Your standpoint','Consider your part in the situation.'],['Surroundings','Consider the people or circumstances beyond your control.'],['Hopes and concerns','What might you want, or worry about, here?'],['Potential integration','What could you take from the full pattern?']]}
});
export function tarotDeck(seed=Date.now()){
 let x=(seed>>>0)||1;const next=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
 const deck=TAROT_CARDS.map(c=>({id:c.id,reversed:next()<.27}));
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}return deck;
}
export function createTarot(seed=Date.now()){return {seed:seed>>>0,screen:'greeting',privateQuestion:null,spread:null,cards:[],revealed:0,at:0,q:0,answers:[],long:false,lastResponse:null,flipAt:null,agreed:false,dealUntil:null,cardFocus:null,inspect:null,inspectSymbol:0,resonances:[],interlude:null,leaveConfirm:false,waiting:false,finished:false,resumeScreen:null};}
const close={label:'Leave',action:'close'},back={label:'← Back',action:'tarot:back'};
const responseChoices=[{label:'Yes, it applies',action:'tarot:answer:1'},{label:'Kind of',action:'tarot:answer:0.5'},{label:'No',action:'tarot:answer:-1'},{label:'I’m uncertain',action:'tarot:answer:0'},{label:'Skip',action:'tarot:answer:skip'}];
export const TAROT_DEAL_MS=330;
export const tarotDealDuration=t=>t.cards.length*TAROT_DEAL_MS+380;
const responseInsights={
 R:['A small, reversible step may be more useful than waiting for complete certainty.','There is no need to commit just because the image suggests readiness.'],
 U:['Make room for what you do not yet know before committing.','If uncertainty is not the obstacle, look instead for a decision you can make with the facts you have.'],
 H:['Let the feelings or values involved have a place alongside the practical outcome.','You need not make feelings the deciding factor; examine the concrete consequences.'],
 P:['Look for something tangible you can check or do, rather than relying on hope alone.','There may be more to the question than practical calculation; consider what you value as well.'],
 A:['Give that insight one modest action you could actually take.','An immediate move need not be the answer; allow yourself time to observe first.'],
 I:['Give yourself a quiet moment to consider it before forcing an answer.','You need not keep waiting if a small practical step would clarify things.'],
 S:['Notice which choice or boundary genuinely belongs to you.','Do not take responsibility for circumstances that you cannot direct.'],
 C:['Distinguish your own part from conditions or people you cannot control.','Look for a choice within your own reach rather than letting outside circumstances decide for you.']
};
const theme=(data,card)=>card.reversed?data.reversed:data.upright;
function responseSubject(t,at,q){const card=t.cards[at],data=card&&TAROT_CARDS[card.id];return q===0?theme(data,card):data.questions[q].motif;}
function latestReflection(t){
 const response=t.lastResponse;if(!response)return '';
 const card=t.cards[response.at],data=card&&TAROT_CARDS[card.id],q=data?.questions[response.q];
 const pos=TAROT_SPREADS[t.spread]?.positions[response.at]?.[0],a=t.answers[response.at]?.[response.q];
 if(!q||!pos)return '';
 const choices=responseInsights[q.weights[0]],subject=responseSubject(t,response.at,response.q);
 if(a===1)return response.q===0?'I see. That theme does seem to resonate. '+choices[0]:'Then '+subject+' has something to offer here. '+choices[0];
 if(a===.5)return 'Ah, part of it fits, but not everything. Keep what feels useful and leave the rest. '+choices[0];
 if(a===-1)return 'We need not make '+(response.q===0?'the card’s meaning':subject)+' fit. '+choices[1];
 if(a===0)return 'That is quite all right. Sometimes the picture raises another question rather than resolving one.';
 return 'Of course. We can leave that thought open.';
}
export function tarotAvailable(g,p){
 return !!(g.trainTest?.design?.wildLands&&!g.trainTest.design.activeRoom&&!expeditionRoom(g,p)&&!expeditionReality(g,p)&&p.hp>0&&!p.room&&!p.trainRide&&!p.swimming&&inHogsmeadeBuilding(inn,p.x,p.y,-4)&&Math.hypot(p.x-TAROT_WITCH.x,p.y-TAROT_WITCH.y)<72);
}
const intros=['Ah, here we have','Now, look closely at','Well, this is','Our next card is','Let us consider','Here is'];
const detailIntros=['Notice','Look here at','See','Take a moment to look at','This detail catches my eye:'];
// An inspected symbol is a voluntary, ephemeral addition to this reading.
export const tarotCanReflect=t=>!!(t?.agreed&&['ready','general','detail','summary-ready'].includes(t.screen)&&!t.leaveConfirm&&!t.interlude&&t.inspect!=null&&t.inspect>=0&&t.inspect<t.revealed);
export const tarotSymbolIncluded=(t,at,symbol)=>(t.resonances||[]).some(r=>r.at===at&&r.symbol===symbol&&r.cardId===t.cards[at]?.id);
const resonanceNode=(t,r)=>r&&t.cards[r.at]?.id===r.cardId?TAROT_SYMBOL_GUIDE[r.cardId]?.[r.symbol]:null;
function resonanceText(t){
 const r=t.interlude,n=resonanceNode(t,r);if(!n)return 'Let us return to the reading.';
 const name=TAROT_CARDS[r.cardId].name,pos=TAROT_SPREADS[t.spread].positions[r.at][0];
 return 'Ah, '+n.label+' in '+name+' speaks to you. '+n.text+' In the position “'+pos+'”, keep that image alongside '+(t.privateQuestion?'the question you are holding privately.':'what you are considering.')+' You need not decide what it means just yet.';
}
export function tarotView(t){
 if(!t)t=createTarot(1);
 const card=t.cards[t.at],data=card&&TAROT_CARDS[card.id],pos=TAROT_SPREADS[t.spread]?.positions[t.at];
 let text,choices;
 if(t.inspect!=null){return {text:tarotCanReflect(t)?'Do any of these elements speak to you?':'Take your time with the picture.',choices:[...(tarotCanReflect(t)&&!tarotSymbolIncluded(t,t.inspect,t.inspectSymbol)?[{label:'This symbol speaks to me',action:'tarot:inspect-include'}]:[]),{label:'Close card',action:'tarot:inspect-close'}],tarot:t};}
 if(t.leaveConfirm){return {text:'Are you sure you want to leave your reading? This reading will be lost.',choices:[{label:'No, continue my reading',action:'tarot:leave:no'},{label:'Yes, leave',action:'tarot:leave:yes'}],tarot:t};}
 if(t.interlude)return {text:resonanceText(t),choices:[{label:'Continue reading',action:'tarot:interlude-return'},{label:'Leave reading',action:'tarot:interlude-leave'}],tarot:t};
 switch(t.screen){
  case 'greeting':
   text="Hello, I’m "+TAROT_WITCH.name+". Would you like a tarot card reading?";
   choices=[{label:'Yes',action:'tarot:greet:yes'},{label:'No, thank you',action:'tarot:greet:no'}];break;
  case 'farewell':
   text='It was lovely to meet you. If you ever feel like a reading, you are always welcome at my table.';
   choices=[{label:'Goodbye',action:'tarot:goodbye'}];break;
  case 'private':
   text='Wonderful. The tarot cards are a wonderful way to work through questions you may have. Do you have a question you want to ask the deck? Keep it in your mind; you need not tell me.';
   choices=[{label:'Yes, I have one in mind',action:'tarot:private:yes'},{label:'No, just a general reading',action:'tarot:private:no'},back];break;
  case 'spread':
   text='We can read three cards for a short look at the past, present and possible future, or the Celtic Cross: ten cards that help us consider your question from several angles. Neither promises what will happen.';
   choices=[{label:'Three cards · Past, Present, Future',action:'tarot:spread:three'},{label:'Celtic Cross · Ten cards',action:'tarot:spread:cross'},back];
   if(t.resumeScreen){text+=' You may return to your current reading, or choose a new spread to begin again.';choices.unshift({label:'Return to this reading',action:'tarot:resume'});}break;
  case 'dealing':
   text=t.privateQuestion?'Focus on your question while I deal the cards.':'Settle your thoughts while I deal the cards.';
   choices=[back];break;
  case 'ready':
   text=(t.waiting?'Of course. Take as much time as you need. ':t.lastResponse?latestReflection(t)+' ':'')+(t.at===0?'Shall we turn the first card?':'Are you ready to turn the next card?')+' '+pos[0]+'. '+pos[1];
   choices=[{label:t.at<t.revealed?'Return to this card':'Yes, flip the card',action:'tarot:draw'},{label:'No, wait a little',action:'tarot:wait'},back];break;
  case 'general':
   text=intros[(card.id+t.at)%intros.length]+' '+data.name+(card.reversed?' reversed':'')+'. In “'+pos[0]+'”, it may speak of '+theme(data,card)+'. '+pos[1]+' Does that general meaning apply to '+(t.privateQuestion?'your question':'your situation')+'?';
   choices=[...responseChoices,back];break;
  case 'detail':{
   const q=data.questions[1];
   text=latestReflection(t)+' '+detailIntros[(card.id*3+t.at)%detailIntros.length]+' '+q.motif+'. '+q.text+' Does this detail connect with '+(t.privateQuestion?'your question':'what you have been considering')+'?';
   choices=[...responseChoices,back];break;}
  case 'summary-ready':
   text=(t.waiting?'Of course, there is no hurry. ':latestReflection(t)+' ')+"Now that we’ve reached the end, I’d like to sum this up for you. Are you ready for the final reading?";
   choices=[{label:'Yes, I’m ready',action:'tarot:final'},{label:'No, wait a little',action:'tarot:wait'},back];break;
  case 'summary':{
   const read=synthesizeTarot(t);text=latestReflection(t)+' '+read.summary;
   choices=[{label:t.long?'Show the short reading':'Read the full card-by-card reflection',action:'tarot:detail'},back,{label:'Deal another reading',action:'tarot:restart'}];break;}
  default:text='Let us begin again.';choices=[back];
 }
 return {text,choices:[...choices,...(t.screen==='farewell'?[]:[close])],tarot:t};
}
function rewind(t){
 t.waiting=false;t.lastResponse=null;t.cardFocus=null;t.inspect=null;
 if(t.screen==='greeting'){return;}
 if(t.screen==='private'||t.screen==='farewell'){t.screen='greeting';return;}
 if(t.screen==='spread'){t.screen='private';return;}
 if(t.screen==='dealing'||t.screen==='ready'&&t.at===0&&t.revealed===0){
  t.screen='spread';t.spread=null;t.cards=[];t.answers=[];t.resonances=[];t.interlude=null;t.revealed=0;t.dealUntil=null;t.at=0;return;
 }
 if(t.screen==='summary'){t.screen='summary-ready';return;}
 if(t.screen==='summary-ready'){t.screen='detail';t.at=t.cards.length-1;t.q=1;return;}
 if(t.screen==='detail'){t.screen='general';t.q=0;return;}
 if(t.screen==='general'){t.screen='ready';t.q=0;return;}
 if(t.screen==='ready'&&t.at===0){t.resumeScreen='ready';t.screen='spread';return;}
 if(t.screen==='ready'&&t.at>0){t.at--;t.q=1;t.screen='detail';}
}
export function tarotAction(t,action,now=Date.now()){
 if(!t||t.finished)return false;
 if(action==='close'){
  if(t.inspect!=null){t.inspect=null;t.inspectSymbol=0;return true;}
  if(t.leaveConfirm){t.leaveConfirm=false;return true;}
  if(t.interlude){t.interlude=null;t.cardFocus=null;return true;}
  if(t.agreed&&t.screen!=='summary'){t.leaveConfirm=true;t.cardFocus=null;return true;}
  t.finished=true;return true;
 }
 if(action==='tarot:dealt'){
  if(t.screen!=='dealing'||now<t.dealUntil)return false;
  t.screen='ready';t.dealUntil=null;return true;
 }
 if(action==='tarot:cards'){
  if(!t.revealed||t.inspect!=null||t.leaveConfirm||t.interlude)return false;
  t.cardFocus=t.cardFocus==null?Math.min(t.at,t.revealed-1):null;return true;
 }
 if(action==='tarot:inspect-close'&&t.inspect!=null){t.inspect=null;t.inspectSymbol=0;return true;}
 if(action==='tarot:inspect-include'){
  if(!tarotCanReflect(t)||tarotSymbolIncluded(t,t.inspect,t.inspectSymbol))return false;
  const r={at:t.inspect,cardId:t.cards[t.inspect].id,symbol:t.inspectSymbol||0};if(!resonanceNode(t,r))return false;
  (t.resonances??=[]).push(r);t.interlude={...r};t.inspect=null;t.inspectSymbol=0;t.cardFocus=null;return true;
 }
 if(action==='tarot:interlude-return'&&t.interlude&&!t.leaveConfirm){t.interlude=null;t.cardFocus=null;return true;}
 if(action==='tarot:interlude-leave'&&t.interlude&&!t.leaveConfirm){t.leaveConfirm=true;return true;}

 if(action.startsWith('tarot:inspect-symbol:')){const i=Number(action.split(':').at(-1)),nodes=t.inspect!=null?TAROT_SYMBOL_GUIDE[t.cards[t.inspect].id]:null;if(!nodes||!Number.isInteger(i)||i<0||i>=nodes.length)return false;t.inspectSymbol=i;return true;}
 if(action.startsWith('tarot:inspect:')){
  const i=Number(action.split(':').at(-1));
  if(t.leaveConfirm||t.interlude||t.inspect!=null||!Number.isInteger(i)||i<0||i>=t.revealed)return false;
  t.cardFocus=i;t.inspect=i;t.inspectSymbol=0;return true;
 }
 if(!tarotView(t).choices.some(c=>c.action===action))return false;
 if(action==='tarot:leave:yes'||action==='tarot:goodbye'){t.finished=true;return true;}
 if(action==='tarot:leave:no'){t.leaveConfirm=false;return true;}
 if(action==='tarot:greet:yes'){t.screen='private';return true;}
 if(action==='tarot:greet:no'){t.screen='farewell';return true;}
 if(action.startsWith('tarot:private:')){t.privateQuestion=action.endsWith(':yes');t.agreed=true;t.screen='spread';return true;}
 if(action==='tarot:resume'){t.screen=t.resumeScreen||'ready';t.resumeScreen=null;return true;}
 if(action.startsWith('tarot:spread:')){
  t.spread=action.split(':').at(-1);t.cards=tarotDeck(t.seed).slice(0,TAROT_SPREADS[t.spread].positions.length);t.answers=t.cards.map(()=>[null,null]);t.resonances=[];t.interlude=null;t.at=0;t.revealed=0;t.q=0;t.lastResponse=null;t.flipAt=null;t.cardFocus=null;t.inspect=null;t.waiting=false;t.screen='dealing';t.resumeScreen=null;t.dealUntil=now+tarotDealDuration(t);return true;
 }
 if(action==='tarot:wait'){t.waiting=true;return true;}
 if(action==='tarot:draw'){
  const first=t.at>=t.revealed;t.revealed=Math.max(t.revealed,t.at+1);t.screen='general';t.q=0;t.lastResponse=null;t.waiting=false;t.cardFocus=null;t.flipAt=first?now:null;return true;
 }
 if(action.startsWith('tarot:answer:')){
  const v=action.split(':').at(-1);t.answers[t.at][t.q]=v==='skip'?null:Number(v);t.lastResponse={at:t.at,q:t.q};t.cardFocus=null;
  if(t.q===0){t.q=1;t.screen='detail';}
  else if(t.at===t.cards.length-1){t.screen='summary-ready';t.waiting=false;}
  else {t.at++;t.q=0;t.screen='ready';t.waiting=false;}
  return true;
 }
 if(action==='tarot:final'){t.screen='summary';t.waiting=false;return true;}
 if(action==='tarot:detail'){t.long=!t.long;return true;}
 if(action==='tarot:restart'){Object.assign(t,createTarot(t.seed+1),{screen:'private'});return true;}
 if(action==='tarot:back'){rewind(t);return true;}
 return false;
}
const dimensions={R:[0,1],U:[0,-1],H:[1,1],P:[1,-1],A:[2,1],I:[2,-1],S:[3,1],C:[3,-1]};
const poles=[['more ready to proceed','more need for information or steadiness'],['feelings and values','practical facts and needs'],['taking a deliberate step','making space to reflect'],['your own choices and boundaries','circumstances and other people']];
const answerDescription=a=>a===1?'resonated':a===.5?'partly resonated':a===-1?'did not fit':a===0?'remained uncertain':'was left open';
export function synthesizeTarot(t){
 const score=[0,0,0,0],evidence=[],details=[],threads=[],positions=TAROT_SPREADS[t.spread]?.positions||[];
 for(const [i,card] of t.cards.entries()){
  const data=TAROT_CARDS[card.id],answers=t.answers[i]||[],pos=positions[i]?.[0]||'';
  const context=theme(data,card),name=data.name+(card.reversed?' (reversed)':''),motif=data.questions[1].motif;
  for(const [j,q] of data.questions.entries()){
   const a=answers[j];if(a==null||a===0)continue;
   const weight=1+((t.spread==='cross'&&[0,1,6,8,9].includes(i)||t.spread==='three'&&i===1)?.32:0);
   for(const code of q.weights){const [dimension,sign]=dimensions[code];score[dimension]+=a*sign*weight;}
   evidence.push({i,j,a,name:data.name,motif:j===0?'the general theme':q.motif,pos,weight,q:q.text,context});
  }
  const general=answers[0],detail=answers[1];
  const line=pos+' · '+name+': '+context+'. You said the general reading '+answerDescription(general)+', and '+motif+' '+answerDescription(detail)+'.';
  const resonances=(t.resonances||[]).filter(r=>r.at===i&&r.cardId===card.id).map(r=>resonanceNode(t,r)).filter(Boolean);
  details.push(line+resonances.map(n=>' You chose to include '+n.label+' as a detail that spoke to you. '+n.text).join(''));
  const approach=general>0?(general===.5?'You found part of this theme useful.':'You found this theme relevant.'):general===-1?'You did not feel this theme fit, so we should not force it.':general===0?'You were unsure whether this theme fit.':'You chose to leave this theme open.';
  const image=detail>0?' '+motif+(detail===.5?' partly connected.':' connected for you.'):detail===-1?' '+motif+' did not fit.':detail===0?' '+motif+' remains uncertain.':' You left that detail open.';
  threads.push('For '+pos.toLowerCase()+', '+name+' brings '+context+'. '+approach+image+resonances.map(n=>' You also chose '+n.label+' as an image that spoke to you.').join(''));
 }
 const primary=score.map((v,i)=>({v,i})).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v))[0];
 const yes=evidence.filter(e=>e.a>0).sort((a,b)=>b.a*b.weight-a.a*a.weight),no=evidence.filter(e=>e.a<0).sort((a,b)=>b.weight-a.weight);
 const first=yes[0]||no[0],opposite=first&&(first.a>0?no[0]:yes[0]);
 const strongest=first?'The thread I would pay attention to is '+first.name+' in “'+first.pos+'”: '+first.context+'. '+(first.a>0?'You found '+first.motif+' '+(first.a===.5?'partly ':'')+'relevant.':'You did not recognise '+first.motif+', so leave that possibility aside.'):'You left the images open; nothing in these responses settles a direction.';
 const direction=Math.abs(primary.v)>.01?' Taken together, your answers give more weight to '+poles[primary.i][primary.v>0?0:1]+'.':' Taken together, your answers do not point consistently in one direction.';
 const tension=opposite?' There is a useful contrast in '+opposite.name+': '+opposite.motif+(opposite.a>0?' did connect.':' did not fit.'):'';
 const ending=t.privateQuestion?' Your question remains your own; these cards cannot answer it with certainty. What is one small practical choice you can consider now?':' Let this be a way to reflect, not a promised future. What is one small practical choice you can consider now?';
 return {summary:threads.join(' ')+' '+strongest+direction+tension+ending,details,score};
}
export function hogsmeadeTarotView(g,p){
 if(!tarotAvailable(g,p)||p.ui?.ownerDevice!==p.device)return {npc:TAROT_WITCH,text:'Come back to my table another time.',choices:[close]};
 const u=p.ui;u.tarot??=createTarot((Date.now()^Math.floor((g.time||0)*1000))>>>0);
 return {npc:TAROT_WITCH,...tarotView(u.tarot)};
}
const endTarot=p=>{p.ui=null;p.consumeInput=true;p.interactUsed=true;return true;};
export function hogsmeadeTarotAction(g,p,action){
 const u=p.ui;if(!u||u.hogsmeadeNpc!==TAROT_WITCH.id)return false;
 if(!tarotAvailable(g,p)||u.ownerDevice!==p.device)return endTarot(p);
 const t=u.tarot??=createTarot((Date.now()^Math.floor((g.time||0)*1000))>>>0);
 const choices=tarotView(t).choices;
 const redraw=(reset=false)=>{u.revision=(u.revision||0)+1;if(reset)u.index=0;return true;};
 if(['next','down','prev','up','panel'].includes(action)){
  if(t.inspect!=null){const count=TAROT_SYMBOL_GUIDE[t.cards[t.inspect].id].length;if(action!=='panel'&&count){t.inspectSymbol=((t.inspectSymbol||0)+count+(['next','down'].includes(action)?1:-1))%count;return redraw();}return true;}
  if(t.leaveConfirm||t.interlude){
   if(action!=='panel'){u.index=((u.index||0)+choices.length+(['next','down'].includes(action)?1:-1))%choices.length;}
   return true;
  }
  if(t.cardFocus!=null){
   if(action==='down'||action==='panel'){t.cardFocus=null;return redraw();}
   if(action==='next'||action==='prev'){t.cardFocus=(t.cardFocus+t.revealed+(action==='next'?1:-1))%t.revealed;return redraw();}
   return true;
  }
  if(t.revealed&&(action==='panel'||action==='up'&&(u.index||0)===0||action==='next'||action==='prev')){
   t.cardFocus=Math.min(t.at,t.revealed-1);return redraw();
  }
  if(action!=='panel')u.index=((u.index||0)+choices.length+(['next','down'].includes(action)?1:-1))%choices.length;
  return true;
 }
 if(action==='use'&&t.inspect!=null)action=tarotCanReflect(t)&&!tarotSymbolIncluded(t,t.inspect,t.inspectSymbol)?'tarot:inspect-include':'tarot:inspect-close';
 else if(action==='use')action=t.cardFocus!=null&&t.inspect==null&&!t.leaveConfirm?'tarot:inspect:'+t.cardFocus:choices[u.index||0]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(!action)return true;
 const keepFocus=action==='tarot:inspect-close'||action==='close'&&t.inspect!=null||action.startsWith('tarot:inspect-symbol:');
 const oldIndex=u.index||0,returnIndex=t.interlude?.returnIndex,returning=!!t.interlude&&!t.leaveConfirm&&(action==='tarot:interlude-return'||action==='close');
 if(!tarotAction(t,action))return true;
 if(t.finished)return endTarot(p);
 if(action==='tarot:inspect-include'&&t.interlude)t.interlude.returnIndex=oldIndex;
 if(returning){u.index=Math.min(returnIndex||0,Math.max(0,tarotView(t).choices.length-1));return redraw();}
 return redraw(!keepFocus&&action!=='tarot:cards'&&!action.startsWith('tarot:inspect:'));
}
