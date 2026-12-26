import {DAY_LENGTH,timeOfDay} from './night-cycle.mjs';
const freeze=Object.freeze;
// Match the default private-storage rift hue; the lamppost stays warm.
export const WARDROBE_PORTAL_COLOR='#79d7ba';
// A natural snowy clearing well south of the Frostmere path and distant from rails.
// The lighted clearing is deliberately visible from the south approach.
export const WARDROBE_WILDS_SITE=freeze({
 id:'wardrobe-winter-return',name:'The Lamppost Clearing',x:9616,y:4992,
 arrival:freeze({x:9616,y:5054}),
 lamp:freeze({x:9552,y:5016}),
 trees:freeze([
 freeze({x:9530,y:4954,size:105,kind:'snow_tree'}),
 freeze({x:9700,y:4970,size:112,kind:'snow_tree'}),
 freeze({x:9502,y:4940,size:76,kind:'snow_tree'}),
 freeze({x:9729,y:4944,size:82,kind:'snow_tree'})
 ])
});
export const WARDROBE_TUMNUS=freeze({id:'wardrobe-tumnus',name:'Mr Tumnus',title:'Mr Tumnus',x:9543,y:5048,kind:'npc',size:42});
export function wardrobeWildsSiteActive(g){
 const t=g?.trainTest,d=t?.design;
 return !!(d?.wildLands&&!d.activeRoom&&!t.activeTwilightReality&&!t.wildLandsOverview&&!(t.finalGame?.neighborhood&&!t.finalGame.opened));
}
export function wardrobeWildsPortalVisible(g){return wardrobeWildsSiteActive(g)&&timeOfDay(g)!=='night';}
const traveler=p=>p?.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.broomMount&&!p.wingHover&&!p.swimming&&!p.underBridge;
export function wardrobeWildsPortalNear(g,p){
 return wardrobeWildsPortalVisible(g)&&traveler(p)&&Math.hypot(p.x-WARDROBE_WILDS_SITE.x,p.y-WARDROBE_WILDS_SITE.y)<=52;
}
export function wardrobeTumnusNear(g,p){
 return wardrobeWildsSiteActive(g)&&traveler(p)&&Math.hypot(p.x-WARDROBE_TUMNUS.x,p.y-WARDROBE_TUMNUS.y)<=45;
}
export function wardrobeWildsSiteBlocked(x,y,radius=8,from=null){
 const site=WARDROBE_WILDS_SITE;
 if(Math.abs(x-site.x)>180+radius||Math.abs(y-site.y)>110+radius)return false;
 const blockers=[{...site.lamp,r:7},...site.trees.map(p=>({...p,r:p.size*.10})),{...WARDROBE_TUMNUS,r:6}];
 return blockers.some(o=>{
  const next=Math.hypot(x-o.x,y-o.y);
  // Permit an already intersecting actor to walk outward if arriving in a save.
  return next<o.r+radius&&(!from||next<=Math.hypot(from.x-o.x,from.y-o.y));
 });
}
export function wardrobeWildsLights(g){
 if(!wardrobeWildsSiteActive(g))return [];
 const lamp=WARDROBE_WILDS_SITE.lamp;
 const lights=[{...lamp,owner:'wardrobe:lamppost',height:66,radius:155,intensity:.94,color:'#ffd89d'}];
 if(wardrobeWildsPortalVisible(g))lights.push({x:WARDROBE_WILDS_SITE.x,y:WARDROBE_WILDS_SITE.y,height:30,radius:102,intensity:.62,color:WARDROBE_PORTAL_COLOR,owner:'wardrobe:return-glow'});
 return lights;
}
const text={
 greeting:"Good heavens! A visitor. You're a long way from the ordinary world. Come, warm yourself by the lamppost a moment.",
 lamp:"The lamppost has been growing here for as long as anyone remembers. Even in the snow, its flame never goes out.",
 doorway:"The doorway shows a room beyond the snow, but only while there is daylight in the Wilds. Once night falls, it vanishes. Wait for dawn if you need to go back.",
 snow:"It can be terribly cold here. Keep your coat close, and follow the glow through the trees. The snow is beautiful, though, isn't it?"
};
// Use the same eight-minute sky clock and exact dawn phase boundary, not
// the independent 13-15 attic clock (which controls return through the wardrobe).
export function wardrobeSecondsUntilDawn(g){
 if(timeOfDay(g)!=='night')return 0;
 const elapsed=((Number(g.sky?.elapsed)||0)%DAY_LENGTH+DAY_LENGTH)%DAY_LENGTH;
 return Math.max(1,Math.ceil(450-elapsed));
}
function dawnAdvice(g){
 const wait=wardrobeSecondsUntilDawn(g);
 if(!wait)return '';
 const minutes=Math.floor(wait/60),seconds=wait%60;
 const duration=[minutes?minutes+' minute'+(minutes===1?'':'s'):'',seconds?seconds+' second'+(seconds===1?'':'s'):''].filter(Boolean).join(' and ');
 return "I'm afraid that curious doorway stays hidden at night. At half past four in the morning, when the sky first lightens at dawn, it returns (in about "+duration+"). Do stay by the lamppost until then, won't you?";
}
const leave={label:'Goodbye',action:'close'};
const options=()=>[{label:'What is this lamppost?',action:'lamp'},{label:'Where does that doorway lead?',action:'doorway'},{label:'Is it always this snowy?',action:'snow'},leave];
export function wardrobeTumnusPrompt(g,p){return wardrobeTumnusNear(g,p)?'TALK TO MR TUMNUS':'';}
export function interactWardrobeTumnus(g,p){
 if(!wardrobeTumnusNear(g,p))return false;
 p.ui={shop:'npc-dialogue',wardrobeTumnus:true,npcId:WARDROBE_TUMNUS.id,ownerDevice:p.device,node:'greeting',index:0};
 return true;
}
export function wardrobeTumnusDialogueView(g,p){
 if(!p?.ui?.wardrobeTumnus||p.ui.ownerDevice!==p.device||!wardrobeTumnusNear(g,p))
  return {text:'The lamppost is quiet.',choices:[leave]};
 const node=p.ui.node;
 return {npc:WARDROBE_TUMNUS,title:WARDROBE_TUMNUS.title,text:(node==='greeting'||node==='doorway')&&dawnAdvice(g)?(node==='greeting'?text.greeting+' ':'The odd doorway leads to a room beyond the snow; once night falls, it disappears. ')+dawnAdvice(g):(text[node]||text.greeting),
  choices:node==='greeting'?options():[{label:'Ask something else',action:'greeting'},leave]};
}
export function wardrobeTumnusDialogueAction(g,p,action){
 const ui=p?.ui;if(!ui?.wardrobeTumnus)return false;
 const view=wardrobeTumnusDialogueView(g,p);
 if(action==='use')action=view.choices[ui.index]?.action;
 if(action?.startsWith('choice:'))action=view.choices[Number(action.slice(7))]?.action;
 if(!view.npc||action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(['up','prev','down','next'].includes(action)){
  const step=action==='down'||action==='next'?1:-1;
  ui.index=((ui.index||0)+view.choices.length+step)%view.choices.length;
 }else if(view.choices.some(o=>o.action===action)&&text[action]){ui.node=action;ui.index=0;}
 return true;
}


