import {TAROT_CARDS} from './tarot-card-data.mjs';
import {HOGSMEADE_BUILDINGS,inHogsmeadeBuilding} from './hogsmeade-layout.mjs';
import {expeditionReality,expeditionRoom} from './expedition-player-layers.mjs';
const inn=HOGSMEADE_BUILDINGS[0];
export const TAROT_WITCH=Object.freeze({id:'tavern-tarot-witch',name:'Madam Elspeth Rowan',title:'Reader of the cards',building:inn.id,x:inn.x-95,y:inn.y+25,seat:'table-stool',faceX:1,faceY:0,animationAction:'train_sit',sprite:'player',kind:'player',hp:1,maxHp:1,appearance:{skin:'#c69a80',hair:'waves',hairColor:'#b9abab',eyeColor:'#6d775c',shirt:'#735168',pants:'#423e54'},equipment:{head:'witch_hat_russet'}});
export const TAROT_SPREADS=Object.freeze({
 three:{name:'Three-card reading',positions:[
  ['What shaped this','Look at the conditions and experiences behind this question.'],['What is present','Consider the choice or tension as it stands now.'],['A possible approach','Consider a direction to explore; this is not a prediction.']]},
 cross:{name:'Celtic Cross',positions:[
  ['Present situation','What is at the heart of your question now?'],['Crossing influence','What could complicate or support the situation?'],['Foundation','What underlying condition might be significant?'],['Recent past','What experience may still colour the decision?'],['Conscious aim','What matters to you or feels worth reaching for?'],['Near direction','What is a possible next development to consider, not a forecast?'],['Your standpoint','Consider your part in the situation.'],['Surroundings','Consider the people or circumstances beyond your control.'],['Hopes and concerns','What might you want, or worry about, here?'],['Potential integration','What could you take from the full pattern?']]}
});
export function tarotDeck(seed=Date.now()){
 let x=(seed>>>0)||1;const next=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
 const deck=TAROT_CARDS.map(c=>({id:c.id,reversed:next()<.27}));
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}return deck;
}
export function createTarot(seed=Date.now()){return {seed:seed>>>0,screen:'private',privateQuestion:null,spread:null,cards:[],revealed:0,at:0,q:0,answers:[],long:false,lastResponse:null,flipAt:null};}
const close={label:'Leave the reading',action:'close'};
const back={label:'Back',action:'tarot:back'};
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
// A response is a temporary conversation beat, not a diagnosis. The image,
// spread position and response determine a different suggestion for the
// next decision; skipped answers never contribute to a score.
function latestReflection(t){
 const response=t.lastResponse;if(!response)return '';
 const card=t.cards[response.at],data=card&&TAROT_CARDS[card.id],q=data?.questions[response.q];
 const pos=TAROT_SPREADS[t.spread]?.positions[response.at]?.[0],a=t.answers[response.at]?.[response.q];
 if(!q||!pos)return '';
 const choices=responseInsights[q.weights[0]];
 if(a===1)return 'Then the image of '+q.motif+' has something to offer in “'+pos+'”. '+choices[0];
 if(a===-1)return 'We need not force '+q.motif+' to fit “'+pos+'”. '+choices[1];
 if(a===0)return 'Leave '+q.motif+' open in “'+pos+'” for now. What evidence would help you distinguish a possibility from an assumption?';
 return 'We can leave that image unspoken. It need not carry any weight in this reading.';
}

export function tarotAvailable(g,p){
 return !!(g.trainTest?.design?.wildLands&&!g.trainTest.design.activeRoom&&!expeditionRoom(g,p)&&!expeditionReality(g,p)&&p.hp>0&&!p.room&&!p.trainRide&&!p.swimming&&inHogsmeadeBuilding(inn,p.x,p.y,-4)&&Math.hypot(p.x-TAROT_WITCH.x,p.y-TAROT_WITCH.y)<72);
}
export function tarotView(t){
 if(!t)return {text:'The cards are not answers written in stone. I can lay a few out, if you wish. Keep your question to yourself; we’ll look at the pictures and what they bring to mind.',choices:[{label:'Ask for a Tarot reading',action:'tarot:open'},close]};
 const card=t.cards[t.at],data=card&&TAROT_CARDS[card.id],pos=TAROT_SPREADS[t.spread]?.positions[t.at],q=data?.questions[t.q];
 let text,choices;
 if(t.screen==='private'){
  text='Do you have a yes/no question in mind? You need not tell me the question. These pictures offer a way to reflect rather than foretell a certain outcome.';
  choices=[{label:"Yes, I have one in mind",action:'tarot:private:yes'},{label:'No, just a general reading',action:'tarot:private:no'}];
 }else if(t.screen==='spread'){
  text='Shall we lay just three cards for a short reflection, or ten in the Celtic Cross? Each place gives the image a different part of our conversation.';
  choices=[{label:'Three cards · past, present, possible approach',action:'tarot:spread:three'},{label:'Celtic Cross · ten cards',action:'tarot:spread:cross'},back];
 }else if(t.screen==='draw'){
  text='Place '+(t.at+1)+' · '+pos[0]+'. '+pos[1]+' Turn over the next card when you are ready.';
  choices=[{label:'Turn the card',action:'tarot:draw'},back];
 }else if(t.screen==='question'){
  text=data.name+(card.reversed?' reversed':' upright')+' in “'+pos[0]+'” suggests '+(card.reversed?data.reversed:data.upright)+'. Look at '+q.motif+'. '+q.text;
  choices=[{label:'It applies',action:'tarot:answer:1'},{label:'I’m uncertain',action:'tarot:answer:0'},{label:'It doesn’t apply',action:'tarot:answer:-1'},{label:'Skip this question',action:'tarot:answer:skip'},back];
 }else{
  const read=synthesizeTarot(t);
  text=read.summary;
  choices=[{label:t.long?'Show the short reading':'Read the full card-by-card reflection',action:'tarot:detail'},back,{label:'Deal another reading',action:'tarot:restart'}];
 }
 const response=latestReflection(t);
 return {text:response?response+' '+text:text,choices:[...choices,close],tarot:t};
}
function next(t){
 if(t.q===0){t.q=1;return;}
 if(t.at===t.cards.length-1){t.screen='summary';return;}
 t.at++;t.q=0;t.screen=t.at<t.revealed?'question':'draw';
}
export function tarotAction(t,action){
 if(!t||!tarotView(t).choices.some(c=>c.action===action))return false;
 if(action.startsWith('tarot:private:')){t.privateQuestion=action.endsWith(':yes');t.screen='spread';return true;}
 if(action.startsWith('tarot:spread:')){
  t.spread=action.split(':').at(-1);t.cards=tarotDeck(t.seed).slice(0,TAROT_SPREADS[t.spread].positions.length);t.answers=t.cards.map(()=>[null,null]);t.at=0;t.revealed=0;t.q=0;t.lastResponse=null;t.flipAt=null;t.screen='draw';return true;
 }
 if(action==='tarot:draw'){
  t.revealed=Math.max(t.revealed,t.at+1);t.screen='question';t.lastResponse=null;t.flipAt=Date.now();return true;
 }
 if(action.startsWith('tarot:answer:')){const v=action.split(':').at(-1);t.answers[t.at][t.q]=v==='skip'?null:Number(v);t.lastResponse={at:t.at,q:t.q};next(t);return true;}
 if(action==='tarot:detail'){t.long=!t.long;return true;}
 if(action==='tarot:restart'){Object.assign(t,createTarot(t.seed+1));return true;}
 if(action==='tarot:back'){
  t.lastResponse=null;
  if(t.screen==='spread')t.screen='private';
  else if(t.screen==='summary'){t.screen='question';t.at=t.cards.length-1;t.q=1;}
  else if(t.screen==='question'&&t.q===1)t.q=0;
  else if(t.screen==='question'&&t.at===0){t.screen='draw';t.q=0;}
  else if(t.at>0){t.at--;t.q=1;t.screen='question';}
  else {t.screen='spread';t.cards=[];t.answers=[];t.revealed=0;}
  return true;
 }
 return false;
}
const dimensions={R:[0,1],U:[0,-1],H:[1,1],P:[1,-1],A:[2,1],I:[2,-1],S:[3,1],C:[3,-1]};
const poles=[['more ready to proceed','more need for information or steadiness'],['feelings and values','practical facts and needs'],['taking a deliberate step','making space to reflect'],['your own choices and boundaries','circumstances and other people']];
export function synthesizeTarot(t){
 const score=[0,0,0,0],evidence=[],details=[],positions=TAROT_SPREADS[t.spread]?.positions||[];
 for(const [i,card] of t.cards.entries()){
  const data=TAROT_CARDS[card.id],answers=t.answers[i]||[],pos=positions[i]?.[0]||'';
  const context=card.reversed?data.reversed:data.upright;
  const observed=[];
  for(const [j,q] of data.questions.entries()){
   const a=answers[j];if(a===null||a===undefined)continue;
   observed.push(a===1?'you felt '+q.motif+' applied':a===-1?'you did not identify with '+q.motif:'you were unsure about '+q.motif);
   if(a===0)continue;
   const weight=1+((t.spread==='cross'&&[0,1,6,8,9].includes(i)||t.spread==='three'&&i===1)?.32:0);
   for(const code of q.weights){const [dimension,sign]=dimensions[code];score[dimension]+=a*sign*weight;}
   evidence.push({i,j,a,name:data.name,motif:q.motif,pos,weight,q:q.text,context});
  }
  details.push(pos+' · '+data.name+(card.reversed?' (reversed)':'')+': '+context+'. '+(observed.length?observed.join('; ')+'.':'No answer supplied; leave this image open to your interpretation.'));
 }
 const primary=score.map((v,i)=>({v,i})).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v))[0];
 const yes=evidence.filter(e=>e.a===1).sort((a,b)=>b.weight-a.weight),no=evidence.filter(e=>e.a===-1).sort((a,b)=>b.weight-a.weight);
 const first=yes[0]||no[0],opposite=first&&(first.a===1?no[0]:yes[0]);
 const strongest=first?'You '+(first.a===1?'recognised':'did not identify with')+' '+first.motif+' on '+first.name+' in “'+first.pos+'”. '+(first.a===1?'That makes its theme of '+first.context+' worth exploring.':'That suggests we should not force its theme of '+first.context+' onto this question.'):'You left the images open; none of your answers establishes a clear direction.';
 const direction=Math.abs(primary.v)>.01?' Across the spread your responses give more weight to '+poles[primary.i][primary.v>0?0:1]+'. This is a reflection of your choices here, not a fixed trait.':' Your responses do not point consistently in one direction.';
 const tension=opposite?' There is also another thread: '+opposite.motif+' on '+opposite.name+' in “'+opposite.pos+'” '+(opposite.a===1?'did resonate with you.':'did not resonate.'):'';
 const last=t.cards.at(-1),lastData=last&&TAROT_CARDS[last.id];
 const ending=lastData?' The final position brings '+lastData.name+' ('+(last.reversed?lastData.reversed:lastData.upright)+') into the picture: what small choice would let you honour the strongest theme without ignoring the tension?':'';
 const privacy=t.privateQuestion?' Your yes/no question remains your own; I would not turn this into a certain yes or no.':' Let the pictures offer a question to consider, not a promised future.';
 return {summary:strongest+direction+tension+ending+privacy,details,score};
}
export function hogsmeadeTarotView(g,p){
 if(!tarotAvailable(g,p)||p.ui?.ownerDevice!==p.device)return {npc:TAROT_WITCH,text:'Come back to my table another time.',choices:[close]};
 return {npc:TAROT_WITCH,...tarotView(p.ui.tarot)};
}
export function hogsmeadeTarotAction(g,p,action){
 const u=p.ui;if(!u||u.hogsmeadeNpc!==TAROT_WITCH.id)return false;
 if(!tarotAvailable(g,p)||u.ownerDevice!==p.device||action==='close'){p.ui=null;p.consumeInput=true;p.interactUsed=true;return true;}
 const choices=hogsmeadeTarotView(g,p).choices;
 if(['next','down','prev','up'].includes(action)){u.index=(u.index+choices.length+(['next','down'].includes(action)?1:-1))%choices.length;return true;}
 if(action==='use')action=choices[u.index]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(action==='close'){p.ui=null;p.consumeInput=true;p.interactUsed=true;return true;}
 if(!choices.some(c=>c.action===action))return true;
 if(action==='tarot:open')u.tarot=createTarot((Date.now()^Math.floor((g.time||0)*1000))>>>0);
 else if(!tarotAction(u.tarot,action))return true;
 u.revision=(u.revision||0)+1;u.index=0;return true;
}
