// Single geometry source for the canvas choice cards and accessible DOM hit areas.
export const HUNT_UPGRADE_CARD = Object.freeze({x:25,y:65,w:334,h:31,gap:37,width:384,height:216});
export function huntUpgradeCardRect(index){
 const {x,y,w,h,gap}=HUNT_UPGRADE_CARD;
 return {x,y:y+index*gap,w,h};
}
export function makeHuntUpgradeHitTarget(choice,index,onSelect,onConfirm){
 const b=document.createElement('button');b.type='button';b.className='cab-native-upgrade-hit cab-choice';
 b.setAttribute('aria-label',[(choice.category||'Gift'),choice.title,choice.description].filter(Boolean).join('. '));
 b.setAttribute('aria-current',String(index===0));
 const {x,y,w,h}=huntUpgradeCardRect(index),{width,height}=HUNT_UPGRADE_CARD;
 Object.assign(b.style,{left:x/width*100+'%',top:y/height*100+'%',width:w/width*100+'%',height:h/height*100+'%'});
 b.addEventListener('focus',()=>onSelect(index));b.addEventListener('click',()=>{onSelect(index);onConfirm(index);});
 return b;
}
export function setHuntUpgradeSelection(engine,buttons,index){
 buttons.forEach((b,i)=>{b.classList.toggle('cab-selected',i===index);b.setAttribute('aria-current',String(i===index));});
 engine?.setUpgradeSelection?.(index);
}
