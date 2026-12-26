const fs=require('fs'),path=require('path');
const {bundleWeb}=require('../scripts/bundle-web.cjs');
const {addOfflineSettings,alphaShell,alphaManifest}=require('../scripts/offline-release.cjs');
const version='alphav0.263', root=path.resolve('.'), output=path.resolve('web');
const homeIcon=JSON.parse(fs.readFileSync('manifest-base.json')).icons[0];
const feedbackOrigin='https://wildbound-playtest-feedback.felix13.chatgpt.site';
const updateMeta='\n    <meta name="wildbound-web-build" content="'+version+'" data-alpha-url="../../alpha/">';
const html=fs.readFileSync(path.join(root,'index.html'),'utf8')
.replace('initial-scale=1, viewport-fit=cover','initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover')
.replace('assets/wildbound-icon.png',homeIcon.src)
.replace('<head>', '<head>\n    <script src="src/web-storage.js"></script>\n    <meta name="wildbound-playtest-feedback" content="'+feedbackOrigin+'/api/feedback" data-version="'+version+'">'+updateMeta)
.replace('</head>', '  <link rel="manifest" href="wildbound.webmanifest">\n    <link rel="apple-touch-icon" sizes="'+homeIcon.sizes+'" href="'+homeIcon.src+'">\n    <meta name="apple-mobile-web-app-capable" content="yes">\n    <meta name="apple-mobile-web-app-title" content="Wildbound">\n  </head>')
.replace("connect-src 'self';", "connect-src 'self' "+feedbackOrigin+";")
.replace(/(<title>[^<]*)(<\/title>)/,(_,t,c)=>t+' · '+version+c);
const manifest=JSON.parse(fs.readFileSync('manifest-base.json'));
bundleWeb(root,output,addOfflineSettings(html)).then(bundled=>{
fs.writeFileSync(path.join(output,'index.html'),bundled);
fs.writeFileSync(path.join(output,'wildbound.webmanifest'),JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync(path.join(output,'offline-shell.html'),alphaShell(bundled,version));
fs.writeFileSync(path.join(output,'offline.webmanifest'),JSON.stringify(alphaManifest(manifest,version),null,2)+'\n');
console.log('BUNDLED!');}).catch(e=>{console.error(e);process.exitCode=1;});
