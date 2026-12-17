import {loadHumanoidArt} from '../src/humanoid-hd.mjs';
export {scarves} from '../src/explorer-kit-art.mjs';
export const ready=loadHumanoidArt();
import {scarfLayer,robePanels,hasRobePanels} from '../src/explorer-kit-art.mjs';
import * as pm from '../src/player-motion.mjs';
import {DEFAULT_APPEARANCE,HAIR_STYLES} from '../src/appearance.mjs';
import {averageExplorer} from './average-explorer.mjs';
import {fallPose} from './explorer-falls.mjs';
import {lookFor} from '../src/explorer-kit-art.mjs';
export {HAIR_STYLES};
export const outfits=[["Explorer"],["Iron guard","armor","pants","boots","shoulder_armor"],["Sun knight","sun_plate","scale_pants","volcano_boots","sun_shoulders"],["Ranger","ranger_jacket","ranger_pants","ranger_trailboots"],["Safari","safari_vest","safari_pants","safari_boots","safari_shoulders"],["Ember mage","ember_robe","ash_greaves","volcano_boots"],["Marlow","marlow_vest","marlow_trousers","marlow_boots"],["Warlock","warlock_robe","warlock_trousers","warlock_boots","warlock_mantle"],["Bone carver","bone_carver_coat","bone_carver_skirt","bone_carver_boots"],["Moonsteel","moonsteel_plate","moonsteel_greaves","moon_steps"],["Winter","santa_coat","santa_trousers","santa_boots"],["Reedwatch","reedwatch_trooper_plate","reedwatch_trooper_guards","reedwatch_sentry_boots","reedwatch_trooper_pauldrons"],["Duelist","reedwatch_duel_coat","reedwatch_duel_sash","reedwatch_duel_boots"],["Hunter","hunter_coat","linen_pants","ranger_boots"]];
outfits.push(['Hogwarts uniform'],['Moonstitch robes'],['Keeper robes'],['Ember robes']);
export const capes={cape:'Traveller',short_cape:'Scout',pointed_cape:'Swiftwing',moss_cape:'Mossweave',night_cape:'Nightfall',dawn_cape:'Dawnkeeper',tattered_cape:'Wayfarer',nightcourt_cloak:"Dracula's cape"};
export const hats={moon_helm:'Moonsteel helm',reedwatch_trooper_helmet:'Night helm',horned_helm:'Horned helm',ranger_hood:'Ranger hood',leather_hood:'Tracker hood',warlock_hood:'Warlock hood',rasputin_hood:'Deepwood hood',moon_circlet:'Moon circlet',arcanist_circlet:'Arcanist circlet',robin_hat:'Robin Hood hat'};
pm.replacePlayerMotion(pm.defaultNativePlayerMotion());
const model=pm.gameplayExplorer(pm.playerMotion,pm.playerModelFor({kind:'npc'}),pm.defaultNativePlayerMotion());
const halfway=averageExplorer(model,.5),unlined=structuredClone(halfway),size=192;
const rigs=[['current',model],['halfway',halfway],['v2',unlined]];
function dress(index,hair,head,cape){
 return {hp:100,appearance:{...DEFAULT_APPEARANCE,...(+index?lookFor(+index):{}),hair},previewHat:head,equipment:{cape:cape||null},faceX:0,faceY:1};
}
function cleanEdges(c){
     const {width:w,height:h}=c.canvas;
     const image=c.getImageData(0,0,w,h),a=image.data;
     for(let i=3;i<a.length;i+=4)a[i]=a[i]<128?0:255;
     // Resolve isolated transparent pinholes and detached flecks at native resolution.
     const row=w*4;
     for(let i=row+7;i<a.length-row-4;i+=4){
       if(a[i]){
         if(!(a[i-4]||a[i+4]||a[i-row]||a[i+row]||a[i-row-4]||a[i-row+4]||a[i+row-4]||a[i+row+4]))a[i]=0;
       }else if(a[i-4]&&a[i+4]&&a[i-row]&&a[i+row])a.copyWithin(i-3,i-7,i-3);
     }
     c.putImageData(image,0,0);
     return a;
   }

export function atlas(i,index,hair,head,cape,scarf){
 const actor=dress(index,hair,head,cape),[label,rig]=rigs[i],dolls={};
 const atlas=document.createElement('canvas');atlas.hood=head?.endsWith('_hood');atlas.movingTip=atlas.hood||head==='robin_hat';atlas.collar=cape==="nightcourt_cloak"?(atlas.movingTip?20:15):0;atlas.width=72*((atlas.movingTip?20:15)+(atlas.collar?1:0));if(atlas.hood&&rig===unlined){
       atlas.rim=atlas.width/72;atlas.width+=72;
     }
     const flows=['long','waves','locs','salt_ringlets','ponytail','sideponytail','braids','twinbraids','netmaker_plait','orchard_braid'];
     if(flows.includes(hair)&&!(hair==='long'&&atlas.hood)){
       atlas.flowingHair=hair;
       actor.appearance.splitLocks=true;
     }
     atlas.loose=[];atlas.height=72*8;
     atlas.chestPivot=16;atlas.shoulderOrigin=true;
     const pen=atlas.getContext('2d');pen.__motion={action:"idle",phase:0,scarf};pen.__kit=+index;pen.imageSmoothingEnabled=false;pen.__humanoidDetail=true;pen.__unlined=rig===unlined;
     const unit=3*rig.gameplayScale;

     pen.__separate=true;
     if(cape)atlas.loose.push({col:11,pin:-11,length:54});
     if(hasRobePanels(+index))atlas.loose.push({col:12,pin:10,length:24});
     if(scarf)for(const col of [13,14])atlas.loose.push({col,pin:-11,length:col===13?28:20});
     const arm=rig.wowRebound.armArt*2+3.8;
     const shoulder=rig.joints.shoulderR.position[0],hip=rig.joints.hipR.position[0];
     dolls[label]={headScale:label==='current'?1:1.1,arm:arm*unit,shoulder:shoulder*unit,hip:hip*unit};
     for(let d=0;d<8;d++){
       Object.assign(actor,{animationAction:'idle',playerFrame:0});
       [actor.faceX,actor.faceY]=pm.directionVector(d);
       const pose=pm.playerPose(actor,0,rig);
       for(const side of ['L','R']){
         const sign=side==='L'?-1:1;
         for(const [id,h] of [['shoulder',32],['elbow',32-arm],['hand',32-2*arm],['hip',19],['knee',10],['foot',1]])
           pose[id+side]=[sign*(['shoulder','elbow','hand'].includes(id)?shoulder:hip),0,h];
       }
       pose.pelvis=[0,0,20];pose.chest=[0,0,28];
       let parts,points;
       pm.drawPlayer(pen,{...actor,_collectItemBody:(q,p)=>{parts=new Map(q.map(x=>[x.id,x.fn]));points=p}},0,rig,pose);
       const stamp=(col,joint,names,clip)=>{
         const pt=joint==='chest'?{x:(points.shoulderL.x+points.shoulderR.x)*.5,y:(points.shoulderL.y+points.shoulderR.y)*.5}:points[joint];
         pen.save();const pivot=col===0||col>=15&&col!==atlas.collar?34:col===atlas.collar?28:col===1||col>10?atlas.chestPivot:24;pen.translate(col*72+36,d*72+pivot);
         pen.beginPath();pen.rect(-36,-pivot,72,72);pen.clip();
         pen.scale(unit,unit);pen.translate(-pt.x,-pt.y);
         if(clip){
           const knee=points['knee'+joint.at(-1)];
           pen.beginPath();
           pen.rect(pt.x-15,knee.y+(clip===1?-15:-.8),30,clip===1?15.5:16);
           if(rig.wowRebound.tailored){
             const radius=1.79*1.15*rig.wowRebound.legWidth;
             pen.moveTo(knee.x+radius,knee.y);
             pen.arc(knee.x,knee.y,radius,0,2*Math.PI);
           }
           pen.clip();
         }
         for(const id of names)parts.get(id)?.();
         pen.restore();
       };
       let fringe;
       if(label!=='current'&&!head)pen.__fringe={capture:paint=>{fringe={paint,m:pen.getTransform()}}};
       stamp(0,'head',['Hair / nape and accessory','Head shape','Head and headwear']);
       if(atlas.rim){
         pen.__partPass=id=>{
           if(id!=='Head opening')return;
           pen.save();pen.resetTransform();pen.clearRect(atlas.rim*72,d*72,72,72);pen.restore();
         };
         stamp(atlas.rim,'head',['Head and headwear']);
         delete pen.__partPass;
       }
       if(atlas.movingTip){
         for(let j=-2;j<=2;j++){
           pen.__motion.tip=3*j;
           stamp(17+j,'head',['Head shape','Head and headwear']);
         }
         delete pen.__motion.tip;
       }
       if(fringe){
         const {paint,m}=fringe;
         pen.save();pen.setTransform(m.a,m.b,m.c,m.d,m.e+720,m.f);paint();pen.restore();
       }
       pen.__fringe=null;
       const bodyParts=['Trouser seat','Body and pelvis'];
       if(cape){
         stamp(11,'chest',['Cape']);
         bodyParts.push('Cape yoke');
         if(atlas.collar)stamp(atlas.collar,'chest',['Raised collar']);
       }
       if(scarf)bodyParts.push('Fitted scarf');
       parts.set('skirt',()=>robePanels(pen,points,d));
       parts.set('ends',()=>scarfLayer(pen,points,d));
       for(const {col} of atlas.loose)if(col>11){
         pen.__strand=col-13;
         stamp(col,'chest',[col===12?'skirt':'ends']);
       }
       pen.__strand=null;
       stamp(1,'chest',bodyParts);
       for(const [i,side] of ['L','R'].entries()){
         stamp(2+i*4,'shoulder'+side,['Upper arm '+side]);
         stamp(3+i*4,'elbow'+side,['Forearm '+side]);
         stamp(4+i*4,'hip'+side,['Leg '+side],1);
         stamp(5+i*4,'knee'+side,['Leg '+side],2);
       }
     }
     if(label!=='current')cleanEdges(pen);

 return atlas;
}
const scratch=rigs.map(()=>document.createElement('canvas'));
export function render(i,index,hair,action,d,f,count,tilt,partsPass,head,cape,scarf,wind,follow){
 const actor=dress(index,hair,head,cape),[label,rig]=rigs[i],fall=action==='collapse'||action==='knockdown',baseline=action==='jump_takeoff'?167:151;
 const sheet=scratch[i];sheet.width=sheet.height=size;
 const c=sheet.getContext('2d',{willReadFrequently:true});c.__kit=+index;c.imageSmoothingEnabled=false;c.__unlined=i===2;
 Object.assign(actor,{animationAction:fall?'idle':action,playerFrame:fall?0:f,reviewFall:null});

 [actor.faceX,actor.faceY]=pm.directionVector(d);
       const phase=f/count;c.__motion={action,phase,scarf,wind,follow};
       if(label!=='current'){
         // Positive pitch lifts the tips. Lag the crest of each step and
         // settle on impacts. Drive by clip time so scrubbing is deterministic.
         const cycle=phase*Math.PI*2;
         const angle=action==='idle'?.043*Math.sin(cycle*2-.92):
           action==='walk'?.079*Math.sin(cycle*2+1.04):
           action==='run'?.124*Math.sin(cycle*2-2.3):
           action==='sleep'?0:
           .12*Math.sin(cycle*1.8)*Math.sin(cycle*.5);
         c.__fringe={angle};
       }
       let pose=pm.playerPose(actor,phase,rig);
       if(tilt){
         // Pitch about the pelvis, keeping the gaze level and the entire
         // lower-body pose identical when scrubbing between speeds.
         const a=tilt*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
         const [,y,z]=pose.pelvis,neck=pose.neck.slice();
         for(const id of ['spine','chest','neck','shoulderL','shoulderR','elbowL','elbowR','handL','handR']){
           const [x,u,v]=pose[id];
           pose[id]=[x,y+(u-y)*c+(v-z)*s,z+(v-z)*c-(u-y)*s];
         }
         for(const id of ['head','headUp','headFront','earL','earR','nose','eyeL','eyeR','mouth','hair'])
           pose[id]=pose[id].map((n,i)=>n+pose.neck[i]-neck[i]);
       }
       if(fall){
         const result=fallPose(pose,action,f,d);
         pose=result.pose;
         for(const side of ['L','R']){
           const h=pose['hip'+side],k=pose['knee'+side],a=pose['foot'+side];
           const forward=v=>v[1]+(action==='knockdown'?.38:-.54)*v[0];
           const signed=(k[2]-h[2])*(forward(a)-forward(k))-(a[2]-k[2])*(forward(k)-forward(h));
           if(signed<-.00001)throw Error('Reverse knee '+[action,label,f,d,side]);
         }
         actor.reviewFall=result.settings;actor.animationAction='death';
       }
       if(action==='jump_takeoff'){
         // The takeoff clip carries a vertical root dip. Keep the planted
         // ankle above the stage until lift-off.
         const correction=Math.max(0,1.119-Math.min(pose.footL[2],pose.footR[2]));
         if(correction)for(const v of Object.values(pose))v[2]+=correction;
       }

 c.save();c.translate(96,baseline);c.scale(3,3);pm.drawPlayer(c,actor,phase,rig,pose);c.restore();
 if(i===2){
 const m=partsPass.begin(size);m.__motion=c.__motion;m.__kit=+index;m.__unlined=true;m.__fringe=c.__fringe;
         m.translate(96,baseline);m.scale(3,3);
         m.__partPass=(id,p)=>{
           const side=id.endsWith('R')?1:0;
           const arm=/arm/i.test(id);
           const group=id==="Hood rim"?7:/Head|Hair/.test(id)?6:arm?4+side:id.startsWith('Leg ')?2+side:1;
           const joint=arm&&p['shoulder'+id.slice(-1)];
           const pt=joint&&m.getTransform().transformPoint(joint);
           partsPass.stamp(group,pt?[pt.x,pt.y]:null);
         };
         pm.drawPlayer(m,actor,phase,rig,pose);

 }
 if(i)cleanEdges(c);
 return sheet;
}
