import {visualActorId} from './animation-id.mjs';
export const TARANTULA_FORMS=Object.freeze([
 Object.freeze({key:'sandy',scale:1}),
 Object.freeze({key:'umber',scale:.86,palette:Object.freeze({body:'#815537',shade:'#4c3328',light:'#b78050',face:'#97603b',eye:'#fff2c3',outline:'#2a1c17',band:'#ae7950',fur:'#c29064',fang:'#d9c6a0'})}),
 Object.freeze({key:'stocky',scale:1.18,shape:Object.freeze({legWidth:4,bodyWidth:13,abdomenHeight:10})}),
]);
export function tarantulaForm(a){
 if(a?.kind!=='tarantula'||a.id==null||a.hunterPet||a.owner!=null||a.denQueen||a.forestBossSkin||a.spiderling||a.rigOverride)return TARANTULA_FORMS[0];
 let n;
 if(Number.isSafeInteger(a.id))n=(a.id%3+3)%3;
 else n=visualActorId(String(a.id))%3;
 return TARANTULA_FORMS[n];
}
export const tarantulaScale=a=>tarantulaForm(a).scale;
