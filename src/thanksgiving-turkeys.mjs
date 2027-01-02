export function thanksgivingTurkeyPose(actor,time){
 const phase=time*3.4+(actor.x%13)*.23;
 if(actor.holidayActivity==='scratch')return {...actor,animationAction:'eat',poseTime:.32+Math.sin(phase)*.18};
 if(actor.holidayActivity==='preen')return {...actor,animationAction:'idle',faceX:Math.sin(phase*.34)*.7};
 if(actor.holidayActivity==='inspect')return {...actor,animationAction:'idle',faceX:Math.sin(phase*.28)};
 return actor;
}

