const {app,BrowserWindow}=require('electron'),fs=require('fs'),os=require('os'),path=require('path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','rally-showroom-revision');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-sundae-bake-')));app.commandLine.appendSwitch('mute-audio');app.disableHardwareAcceleration();
const asset=path.join(root,'assets','felix-arcade'),data=u=>Buffer.from(u.split(',')[1],'base64');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const load=async page=>{await w.loadFile(path.join(root,'docs','arcade-rally-tools',page));for(let i=0;i<100&&!await w.webContents.executeJavaScript('!!window.ready');i++)await new Promise(r=>setTimeout(r,60));};
 try{
  await load('bake-preview-cars.html');
  const preview=await w.webContents.executeJavaScript('window.bake("maple-sundae")'),pbytes=data(preview.encoded);delete preview.encoded;
  preview.bytes=pbytes.length;preview.extents=[Math.min(...preview.bounds.map(b=>b[0])),Math.min(...preview.bounds.map(b=>b[1])),Math.max(...preview.bounds.map(b=>b[2])),Math.max(...preview.bounds.map(b=>b[3]))];
  await load('bake-sundae-row.html');
  const shell=await w.webContents.executeJavaScript('window.validateShell()'),native=await w.webContents.executeJavaScript('window.bakeRow()'),nbytes=data(native.encoded);delete native.encoded;
  const frontFailures=shell.filter(a=>a.front&&a.front[3]<200),sideFailures=shell.filter(a=>a.side&&a.side[3]<200);
  const report={preview,native,shell,frontFailures,sideFailures,errors};fs.writeFileSync(path.join(out,'bake-report.json'),JSON.stringify(report,null,2));
  if(errors.length||preview.distinct!==64||preview.bounds.some(b=>b[0]<=0||b[1]<=0||b[2]>=159||b[3]>=159)||native.distinct!==32||native.outside||!native.inside||frontFailures.length||sideFailures.length)throw Error('Sundae gate failed; see report');
  fs.writeFileSync(path.join(out,'after-sundae.png'),pbytes);fs.writeFileSync(path.join(out,'after-native-cars.png'),nbytes);
  // Deliberately write the selected car sheet and single replaced shared row.
  fs.writeFileSync(path.join(asset,'rally-preview','maple-sundae.png'),pbytes);fs.writeFileSync(path.join(asset,'rally-native-cars.png'),nbytes);
  const auditPath=path.join(root,'docs','arcade-rally-tools','preview-car-audit.json'),audit=JSON.parse(fs.readFileSync(auditPath,'utf8'));audit[audit.findIndex(a=>a.id===preview.id)]=preview;fs.writeFileSync(auditPath,JSON.stringify(audit,null,2));
  console.log(JSON.stringify({preview:preview.distinct,native:native.distinct,outside:native.outside,inside:native.inside,frontProbes:shell.filter(a=>a.front).length,sideProbes:shell.filter(a=>a.side).length}));app.exit(0);
 }catch(e){console.error(e,errors);app.exit(1);}
});
