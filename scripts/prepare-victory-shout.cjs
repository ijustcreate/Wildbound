// Decode a supplied voice take, remove excess silence and export portable PCM.
// Usage: electron scripts/prepare-victory-shout.cjs input.mp3 output.wav --mute-audio
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-voice-prep-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const input=path.resolve(process.argv[2]),output=path.resolve(process.argv[3]);
 const win=new BrowserWindow({show:false});win.webContents.setAudioMuted(true);
 await win.loadURL('about:blank');
 const result=await win.webContents.executeJavaScript(`(async()=>{
  const ctx=new AudioContext({sampleRate:24000});
  const raw=Uint8Array.from(atob(${JSON.stringify(fs.readFileSync(input).toString('base64'))}),c=>c.charCodeAt(0));
  const decoded=await ctx.decodeAudioData(raw.buffer),rate=decoded.sampleRate;
  const samples=new Float32Array(decoded.length);
  for(let c=0;c<decoded.numberOfChannels;c++){
   const channel=decoded.getChannelData(c);
   for(let i=0;i<samples.length;i++)samples[i]+=channel[i]/decoded.numberOfChannels;
  }
  let peak=0;for(const v of samples)peak=Math.max(peak,Math.abs(v));
  if(peak<.01)throw Error('Voice take is silent');
  const threshold=peak*.006;
  let first=0,last=samples.length-1;
  while(first<last&&Math.abs(samples[first])<threshold)first++;
  while(last>first&&Math.abs(samples[last])<threshold)last--;
  first=Math.max(0,first-Math.round(rate*.025));last=Math.min(samples.length,last+Math.round(rate*.10));
  const mono=samples.slice(first,last),gain=.78/peak,fade=Math.round(rate*.006);
  for(let i=0;i<mono.length;i++)mono[i]*=gain*Math.min(1,i/fade,(mono.length-1-i)/fade);
  await ctx.close();
  return {rate,originalDuration:decoded.duration,trimStart:first/rate,duration:mono.length/rate,peakBefore:peak,samples:Array.from(mono)};
 })()`);
 if(result.duration<.35||result.duration>2.5)throw Error('Unexpected shout duration '+result.duration);
 const pcm=Buffer.alloc(44+result.samples.length*2);
 pcm.write('RIFF');pcm.writeUInt32LE(pcm.length-8,4);pcm.write('WAVEfmt ',8);pcm.writeUInt32LE(16,16);
 pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(1,22);pcm.writeUInt32LE(result.rate,24);pcm.writeUInt32LE(result.rate*2,28);
 pcm.writeUInt16LE(2,32);pcm.writeUInt16LE(16,34);pcm.write('data',36);pcm.writeUInt32LE(pcm.length-44,40);
 result.samples.forEach((v,i)=>pcm.writeInt16LE(Math.round(v*32767),44+i*2));
 fs.writeFileSync(output,pcm);delete result.samples;console.log(JSON.stringify({output,...result},null,2));app.exit(0);
}).catch(error=>{console.error(error);app.exit(1);});
