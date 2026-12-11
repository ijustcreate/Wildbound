// Four bars in D at 96 bpm. The melody, bowed-string synthesis and short room tail are original.
import fs from 'node:fs';
const phrase=[[74,1],[78,.5],[81,.5],[83,1],[81,1],[78,.75],[76,.25],[74,1],[69,1],[73,1],
 [74,.5],[76,.5],[78,.5],[81,.5],[83,.75],[81,.25],[78,1],[76,.5],[73,.5],[74,3]];
const rate=22050,seconds=10,buffer=new Float32Array(rate*seconds);
let offset=0,seed=1933;
for(const [key,beats] of phrase){
 const hz=440*2**((key-69)/12),duration=beats*.625,n=Math.floor(rate*duration*.97);
 let phase=0,noise=0;
 for(let i=0;i<n&&offset+i<buffer.length;i++){
  const t=i/rate;phase+=2*Math.PI*hz/rate*(1+.0028*Math.min(1,t*6)*Math.sin(2*Math.PI*5.45*t));
  const envelope=Math.min(1,t/.046)*Math.min(1,(n-i)/(.065*rate));
  let tone=0;
  for(let j=1;j<=11;j++)tone+=Math.sin(j*phase)*(.23+.65*Math.exp(-.5*((j*hz-1750)/1050)**2)+.35*Math.exp(-.5*((j*hz-2900)/620)**2))/j;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise=.67*noise+.33*(seed/4294967296-.5);
  buffer[offset+i]+=(tone*.62+noise*(.045+Math.exp(-t*45)*.10))*envelope*(.92+.08*Math.sin(t*7));
 }
 offset+=Math.round(rate*duration);
}
const wave=Buffer.alloc(44+buffer.length*2);
wave.write('RIFF');wave.writeUInt32LE(wave.length-8,4);wave.write('WAVEfmt ',8);wave.writeUInt32LE(16,16);wave.writeUInt16LE(1,20);wave.writeUInt16LE(1,22);wave.writeUInt32LE(rate,24);wave.writeUInt32LE(rate*2,28);wave.writeUInt16LE(2,32);wave.writeUInt16LE(16,34);wave.write('data',36);wave.writeUInt32LE(buffer.length*2,40);
for(let i=0;i<buffer.length;i++){
 const sample=buffer[i]+.13*(buffer[i-1103]||0)+.06*(buffer[i-2267]||0);
 wave.writeInt16LE(Math.round(31000*Math.tanh(sample)*Math.min(1,(buffer.length-i)/(rate*.14))),44+2*i);
}
fs.writeFileSync(new URL('../assets/sfx/ambience/brinebell-fiddle.wav',import.meta.url),wave);
