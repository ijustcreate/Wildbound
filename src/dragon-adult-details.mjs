// Original adult-only geometry, sculpted in articulated rig space. The mesh
// is sampled at twice the baby pixel dimensions; plates and rib details are
// separately intersecting 3D surfaces, never a stretched baby image.
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),add=(a,b)=>a.map((x,i)=>x+b[i]);
export function addAdultDragonDetails(p,actor,{loft,flat,bead,tube}){
 const bone=actor.dragonVariant==='bone',ice=actor.dragonVariant==='blue';
 const mat=bone?3:6;
 // Swept broad adult crown and jaw-side high cheek armor.
 for(const sign of [-1,1]){
  const side=sign<0?'L':'R',horn=p['horn'+side],tip=p['hornTip'+side],far=add(tip,[sign*.95,-2.8,2.8]);
  loft([[horn,1.9,1.7],[mix(horn,tip,.57),1.2,1.08],[tip,.64,.56],[far,.10,.10]],3,3);
  const cheek=add(mix(p.head,p.snout,.35),[sign*4.3,-1,-.4]),ear=add(cheek,[sign*1.8,-3.1,2.5]);
  loft([[cheek,1.4,1.5],[mix(cheek,ear,.55),.84,.90],[ear,.12,.12]],mat,2);
  for(let k=0;k<4;k++){
   const center=add(mix(p.chest,p.neck,(k+1)/5),[sign*(5.6-k*.65),0,1.0]);
   const upper=add(center,[sign*.5,-.75,1.15]),lower=add(center,[sign*.7,.45,-.95]),rear=add(center,[sign*.1,-1.95,-.05]);
   flat(upper,lower,rear,mat);tube(upper,rear,.27,.12,mat);
  }
  if(!bone){
   // Overlapping adult shoulder and thigh armor, diamond-like scales near the
   // dorsal edge. Different face normals keep every piece depth-lit.
   for(let k=0;k<7;k++){
    const center=add(mix(p.pelvis,p.chest,(k+.6)/7),[sign*(7.1+.9*Math.sin(k*Math.PI/7)),0,2.1]);
    const peak=add(center,[sign*.91,0,.64]),top=add(center,[0,.10,1.17]),bottom=add(center,[0,.12,-1.13]),lead=add(center,[0,1.24,0]),trail=add(center,[0,-1.2,0]);
    flat(top,lead,peak,mat);flat(lead,bottom,peak,0);flat(bottom,trail,peak,0);flat(trail,top,peak,mat);
   }
   for(const joint of [p['shoulder'+side],p['hip'+side]]){const mid=add(joint,[sign*1.3,0,.8]);bead(mid,1.7,2.05,1.25,mat);}
  }else{
   // Adult skeletal ribs have actual free spaces and individual joints.
   for(let k=0;k<6;k++){const q=add(mix(p.pelvis,p.chest,(k+.5)/6),[sign*(4.2+.65*Math.sin(k*Math.PI/6)),0,1.2]);bead(q,.68,.75,.73,3);}
  }
 }
 // Distinct mature dorsal crest; alternating height/taper follows animated
 // neck, chest and tail positions. Ice gets a pointed crystal-like silhouette.
 for(const [a,b,n,h] of [[p.neck,p.chest,4,3.2],[p.chest,p.pelvis,7,4.3],[p.tailBase,p.tailMid,5,2.65],[p.tailMid,p.tailTip,4,1.6]]){
  for(let k=0;k<n;k++){
   const t=(k+.35)/n,base=add(mix(a,b,t),[0,0,(a===p.neck?4.1:a===p.chest?(bone?3.3:7.0):a===p.tailBase?2.25:1.35)]),peak=add(base,[0,-1.3,h*(1-.27*t)*(ice?1.2:1)]),rear=add(base,[0,-1.8,.2]),front=add(base,[0,1.0,0]);
   flat(add(front,[-.55,0,0]),peak,add(rear,[-.42,0,0]),mat);
   flat(add(front,[.55,0,0]),add(rear,[.42,0,0]),peak,mat);
  }
 }
}
