// Retarget Wowhead's Scourge male 121768 MD21 joints to the explorer skeleton.
const fs=require('node:fs'),path=require('node:path');
const {loadM2}=require('./lib/wow-m2.cjs');
async function main(){
 const source=loadM2(process.argv[2]);
 const {zombieMotion:model}=await import('../src/zombie-motion.mjs');
 const bones={pelvis:2,chest:14,head:37,shoulderL:26,elbowL:33,handL:42,shoulderR:25,elbowR:31,handR:40,hipL:10,kneeL:15,footL:29,hipR:13,kneeR:18,footR:30};
 const clips={};
 for(const [name,id] of Object.entries({idle:0,walk:4,run:5,claw:16,death:1})){
  const seq=source.sequences.findIndex(s=>s.id===id);
  if(seq<0)throw Error('Missing animation '+id);
  const duration=source.sequences[seq].duration,length=Math.max(4,Math.round(duration*.012)),keys=[];
  for(let frame=0;frame<length;frame++){
   const sample=source.sample(seq,duration*frame/length).positions,root=sample[0],joints={};
   for(const [joint,i] of Object.entries(bones)){
    const [x,y,z]=sample[i],rest=model.joints[joint].position;
    joints[joint]=[-(y-root[1])*16,(x-root[0])*16,z*16].map((n,k)=>Math.round((n-rest[k])*100)/100);
   }
   for(const face of ['eyeL','eyeR','earL','earR','nose','mouth'])joints[face]=joints.head;
   keys.push({frame,joints});
  }
  clips[name]={fps:length*1000/duration,length,loop:['idle','walk','run'].includes(name),keys};
 }
 fs.writeFileSync(path.join(__dirname,'../src/forsaken-motion-data.mjs'),'// Wowhead Scourge male 121768; generated with scripts/import-forsaken-motion.cjs.\nexport const forsakenClips='+JSON.stringify(clips)+';\n');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
