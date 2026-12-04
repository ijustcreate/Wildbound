const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const run=promisify(execFile);

async function carveStudioViews({sheet,count,palette=24,shade=.08,round=false}){
 if(typeof sheet!=='string'||sheet.length>2_000_000||!sheet.startsWith('data:image/png;base64,'))throw Error('Expected a four-view PNG sheet.');
 const data=Buffer.from(sheet.slice(22),'base64');
 if(data.length<24||data.toString('hex',0,8)!=='89504e470d0a1a0a'||data.readUInt32BE(16)>640||data.readUInt32BE(20)>180)throw Error('Invalid four-view sheet dimensions.');
 if(!Number.isInteger(count)||count<1||count>128||!Number.isInteger(palette)||palette<0||palette>128||!Number.isFinite(shade)||shade<0||shade>1)throw Error('Invalid slice settings.');
 const env=path.join(process.env.LOCALAPPDATA||os.homedir(),'WildboundStudio','pixel-tools');
 const py=path.join(env,process.platform==='win32'?'Scripts/python.exe':'bin/python');
 const interpreter=await fs.access(py).then(()=>py,()=>process.platform==='win32'?'python':'python3');
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'wildbound-prop-'));
 try{
  await fs.writeFile(path.join(dir,'views.png'),data);
  const args=[path.join(__dirname,'vendor/sprite-stacking/views_to_slices.py'),'views.png','slices.png','--order','reading','--top-nose','down','--side-nose','left','--dark-thresh','0','--slices',String(count),'--colours',String(palette),'--shade',String(shade)];
  if(round)args.push('--round');
  const {stdout}=await run(interpreter,args,{cwd:dir,windowsHide:true,timeout:45000,maxBuffer:256000});
  const match=/^(\d+) slices of (\d+) x (\d+) px/m.exec(stdout);
  if(!match)throw Error('The slicer did not report output dimensions.');
  const bytes=await fs.readFile(path.join(dir,'slices.png'));
  return {image:'data:image/png;base64,'+bytes.toString('base64'),h:Number(match[1]),w:Number(match[2]),d:Number(match[3]),report:stdout.split(/\r?\n/).filter(line=>line.startsWith('warning:')).join(' ')};
 }finally{await fs.rm(dir,{recursive:true,force:true});}
}
module.exports={carveStudioViews};
