// Native regular scorpion only. Alternating four-leg support groups.
export function scorpionArtPose(e,time){
 const frozen=e.frozen>0||e.state==='snared',moving=e.moving&&!frozen,t=frozen?0:(e.step||0),legs=[],claws=[];
 for(const side of [-1,1]){
  for(let i=0;i<4;i++){
   const y=-8+i*5,u=((t*.30+(i+(side===1?1:0))%2*.5)%1+1)%1,swing=u>.62?(u-.62)/.38:0;
   const step=moving?(u<=.62?2.6-5.2*u/.62:-2.6+5.2*swing*swing*(3-2*swing)):0;
   const lift=moving?Math.sin(swing*Math.PI)*2.3:0;
   legs.push([[side*4,y,3],[side*12,y+4+step*.55,5.5+lift*.4],[side*19,y+step,1+lift]]);
  }
  const bob=moving?Math.sin(t*2.1+side*.75)*1.7:0;claws.push({side,bob});
 }
 const height=(e.state==='sting'?26:19)+(moving?Math.sin(t*1.9)*1.8:0);
 return {legs,claws,height,tail:[[0,-13,4],[0,-18,12+(height-19)*.35],[0,-12,height],[0,1,height+2]]};
}
