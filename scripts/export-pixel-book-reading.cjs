const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||path.join(require('os').homedir(),'Desktop','BOok')),out=path.join(__dirname,'..','assets','portable-library');
const {chromium}=require(path.join(root,'node_modules','playwright'));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.ttf':'font/ttf','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let file;try{file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(file===root)file=path.join(root,'index.html');if(!file.startsWith(root+path.sep))throw Error();}catch{res.writeHead(403).end();return;}fs.readFile(file,(err,data)=>{if(err)res.writeHead(404).end();else{res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(data);}})});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});try{
const page=await browser.newPage({viewport:{width:1412,height:978}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>loaded,null,{timeout:120000});await page.evaluate(()=>bookFonts.get('alagard').face.load());const ids=['dracula','frankenstein','dorian-gray','peter-pan','divine-comedy','time-machine','common-sense','secret-garden','romeo-juliet','inferno-dore'];
for(const id of ids){const source=JSON.parse(fs.readFileSync(path.join(out,id+'.json'),'utf8'));
const edition=await page.evaluate(id=>{
const base=starterLibrary.get(id);const book={...structuredClone(base),id:'export-'+id,bookFont:'alagard',pages:{},edgeBookmarks:[],insertMounts:[]};prepareReadingBook(book);
const derived=starterLibrary.get(book.starterId);Object.assign(bookContent,book);bookContent.pages={};syncActivePageFormat();pageCount=book.pageCount;activeBookId=book.id;bookName=book.name;textures.clear();bookBodySizes.clear();measuredWordWidths.clear();
const count=derived.sourcePageCount,sourceCount=base.sourcePageCount,pages=[];
const p=document.createElement('canvas').getContext('2d');adaptPageTextContext(p);const fill=p.fillText.bind(p),rect=p.fillRect.bind(p);
let commands;p.fillText=(str,x,y,max)=>{commands.push(['text',String(str),x,y,parseFloat(p.font),p.fillStyle,p.textAlign,max??null]);};p.fillRect=(x,y,w,h)=>{commands.push(['rect',x,y,w,h,p.fillStyle]);};
for(let n=0;n<count;n++){const d=structuredClone(bookPage(n));commands=[];p.save();p.textAlign='left';p.textBaseline='top';let tocLayout=null;
if(d.titlePage){drawSourceTitle(p,d.titlePage);}
else if(d.tocRows){drawSourceContents(p,n);tocLayout=sourceContentsLayout(n).map(({target,x,y,w,h})=>({target,x,y,w,h}));}
else if(d.playAct){drawPlayAct(p,d);drawPageNumber(p,n,'bottom-center','');}
else if(d.novel){drawChapterOpening(p,d);const l=layoutBookBody(d,p);p.fillStyle=d.ink||'#241c16';p.font=l.size+'px '+(l.family||bookFontFamily());p.textBaseline='top';
if(l.runs){if(d.playContinuation){p.save();p.textAlign='center';p.fillStyle='#806143';p.font='8px '+bookFontFamily();p.fillText(d.playContinuation+' continued',200,12);p.restore();}for(const r of l.runs){p.save();p.textAlign=r.center?'center':'left';p.font=r.size+'px '+bookFontFamily();p.fillStyle=r.kind==='speaker'?'#75472b':r.kind==='direction'?'#70563d':d.ink||'#241c16';p.fillText(r.text,r.x,r.y);p.restore();}}
else l.lines.forEach((line,i)=>p.fillText(line,(l.x??40)+(l.indents?.[i]||0),l.top+i*l.lineHeight));drawPageNumber(p,n,d.pageNumberPlacement||'bottom-center','');
}
p.restore();const span=derived.ranges?.[n]||[{page:n,start:0,end:String(d.body||'').trim().split(/\s+/).filter(Boolean).length}];
const figs=d.sourceFigures||[],hasText=!!novelBodyRegion(d).text.trim(),top=chapterHeadingLayout(d)?.bodyTop||34,available=hasText?Math.min(154,316-top-108):316-top,slot=available/Math.max(1,figs.length);
const figureSlots=figs.map((f,i)=>{const scale=Math.min(320*bookWidthScale()/f.width,(slot-8)/f.height),w=f.width*scale/bookWidthScale(),h=f.height*scale;return {x:(400-w)/2,y:top+i*slot+(slot-h)/2,w,h};});
pages.push({body:d.body??'',role:d.role,chapterOpening:d.chapterOpening,titlePage:d.titlePage,tocRows:d.tocRows,tocTitle:d.tocTitle,preserveLines:d.preserveLines,paragraphStarts:d.paragraphStarts,sourceRanges:span,print:commands,tocLayout,figureSlots});
}
return {sourceCount,format:derived.format,contents:derived.contents,pages,first:derived.firstSourcePage||Object.fromEntries(pages.map((p,i)=>[i,i])),isReading:!!derived.readingEdition};
},id);
assert.equal(edition.sourceCount,source.pages.length);const records=edition.pages.map(p=>{const first=p.sourceRanges[0]?.page;const figs=source.pages[first]?.sourceFigures;if(p.figureSlots.length){assert.equal(p.figureSlots.length,figs?.length,'figure count '+id);p.sourceFigures=figs;}const body=p.print.filter(c=>c[0]==='text'&&!(c[2]===200&&c[3]===326));if(body.some(c=>c[3]>320)){const top=Math.min(...body.map(c=>c[3])),last=Math.max(...body.map(c=>c[3]));for(const c of body)c[3]=top+(c[3]-top)*((311-top)/(last-top));}return p;});
const record={...source,sourcePageCount:source.pages.length,pageCount:records.length,format:edition.format||source.format,contents:edition.contents||source.contents,pages:records,firstSourcePage:edition.first,layoutVersion:1};
fs.writeFileSync(path.join(out,id+'.reading.json'),JSON.stringify(record)+'\n');console.log(id,source.pageCount,'=>',record.pageCount,record.pages.reduce((n,p)=>n+p.print.length,0),'draws');
}const meta=Object.fromEntries(ids.map(id=>{const r=JSON.parse(fs.readFileSync(path.join(out,id+'.reading.json'),'utf8'));return [id,{count:r.pageCount,first:r.firstSourcePage}]}));fs.writeFileSync(path.join(out,'../../src/portable-reading-map.mjs'),'// Generated from Pixel Book v1.0.47 reading editions. Source page indexes stay stable for old saves and discussions.\nexport const READING_PAGE_MAP='+JSON.stringify(meta)+';\n');console.log('Page errors:',JSON.stringify(errors));assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});