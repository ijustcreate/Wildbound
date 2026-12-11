const fs=require('fs'),{PNG}=require('pngjs'),dir='test-output/motion-lab-site/dist/';
const actions=['idle','walk','run','jump_takeoff','land','slash'],sheet=new PNG({width:1120,height:900});sheet.data.fill(218);
const report={};
for(const [r,a] of actions.entries()){
 const im=PNG.sync.read(fs.readFileSync(dir+a+'-rebound.png')),issues=[];let edge=0;
 for(let d=0;d<8;d++)for(let f=0;f<48;f++){
 const mask=new Uint8Array(160*160),sizes=[];
 for(let y=0;y<160;y++)for(let x=0;x<160;x++){
 const j=4*((d*160+y)*im.width+f*160+x);if(im.data[j+3]<128)continue;
 mask[y*160+x]=1;if(!x||!y||x===159||y===159)edge++;
 if(f===[0,9,12,22,10,23][r]&&x>=10&&x<150&&y>=10)im.data.copy(sheet.data,4*((150*r+y-10)*1120+140*d+x-10),j,j+4)
 }
 for(let i=0;i<mask.length;i++)if(mask[i]){
 let q=[i];mask[i]=0;for(let k=0;k<q.length;k++)for(const off of [-161,-160,-159,-1,1,159,160,161]){let n=q[k]+off;if(mask[n]){q.push(n);mask[n]=0}}
 sizes.push([q.length,i%160,Math.floor(i/160)])
 }
 sizes.sort((a,b)=>b[0]-a[0]);if(!sizes.length)throw Error('Empty '+a+' '+d+' '+f);if(sizes.length>1)issues.push({d,f,part:sizes[1]})
 }
 issues.sort((a,b)=>b.part[0]-a.part[0]);report[a]={edge,disconnected:issues.length,major:issues.filter(x=>x.part[0]>=5).length,worst:issues.slice(0,2)}
}
console.log(report);fs.writeFileSync('test-output/fit-audit.json',JSON.stringify(report));fs.writeFileSync('test-output/fit-audit.png',PNG.sync.write(sheet))

if(Object.values(report).some(a=>a.edge||a.disconnected))process.exitCode=1;
