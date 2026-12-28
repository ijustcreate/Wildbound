export function scorpionArtPose(e,time){
 const frozen=e.frozen>0||e.state==='snared',moving=e.moving&&!frozen,t=frozen?0:(e.step||time*3),legs=[];
 for(const side of [-1,1])for(let i=0;i<4;i++){const y=-8+i*5,step=moving?Math.sin(t*2+i*Math.PI/2+side)*2:0;legs.push([[side*4,y,3],[side*13,y+step-3,2],[side*19,y+step+4,1]]);}
 const height=e.state==='sting'?26:19;
 return {legs,height,tail:[[0,-13,4],[0,-18,12],[0,-12,height],[0,1,height+2]]};
}
