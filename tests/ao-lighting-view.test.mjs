import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readDiagnosticLightingView,setDiagnosticLightingView,diagnosticLightingViewEnabled,withDiagnosticMaterials,preserveDiagnosticLighting} from '../src/ao-lighting-view.mjs';
function storage(){let data=new Map();return {getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};}
test('experimental material view defaults off, persists and is independent of ambient-occlusion strength',()=>{
 const st=storage();assert.equal(readDiagnosticLightingView(st),false);
 setDiagnosticLightingView(true,st);assert.equal(readDiagnosticLightingView(st),true);assert.equal(diagnosticLightingViewEnabled(),true);
 setDiagnosticLightingView(false,st);assert.equal(readDiagnosticLightingView(st),false);assert.equal(diagnosticLightingViewEnabled(),false);
});
test('neutral material painting is scoped, explicit lighting and alpha compositing remain untouched',()=>{
 const observed=[];const c={fillStyle:'#a62c28',strokeStyle:'#123456',globalAlpha:1,globalCompositeOperation:'source-over',filter:'none',canvas:{},fillRect(){observed.push(this.fillStyle);},stroke(){observed.push(this.strokeStyle);},drawImage(){observed.push(this.filter);}};
 const original=c.fillRect,originalImage=c.drawImage;
 withDiagnosticMaterials(c,()=>{
  c.fillRect(0,0,1,1);assert.match(observed[0],/^#(..)\1\1$/);assert.equal(c.fillStyle,'#a62c28');
  preserveDiagnosticLighting(c,()=>c.fillRect(0,0,1,1));assert.equal(observed[1],'#a62c28');
  c.globalAlpha=.2;c.fillRect();assert.equal(observed[2],'#a62c28');c.globalAlpha=1;
  c.globalCompositeOperation='multiply';c.fillRect();assert.equal(observed[3],'#a62c28');c.globalCompositeOperation='source-over';
  c.drawImage({},0,0);assert.match(observed[4],/grayscale\(1\)/);assert.equal(c.filter,'none');
  preserveDiagnosticLighting(c,()=>c.drawImage({},0,0));assert.equal(observed[5],'none');
  withDiagnosticMaterials(c,()=>{c.stroke();assert.match(observed[6],/^#(..)\1\1$/);});
 });
 assert.equal(c.fillRect,original);assert.equal(c.drawImage,originalImage);c.fillRect();assert.equal(observed[7],'#a62c28');
});
test('diagnostic exceptions restore methods; explicit lighting remains enabled after failure',()=>{
 const c={fillStyle:'#a62c28',globalAlpha:1,globalCompositeOperation:'source-over',fillRect(){throw Error('paint');}};const original=c.fillRect;
 assert.throws(()=>withDiagnosticMaterials(c,()=>c.fillRect()),/paint/);assert.equal(c.fillStyle,'#a62c28');assert.equal(c.fillRect,original);
});
test('Graphics & Audio exposes experimental accessible checkbox and saved handler',()=>{
 const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),app=fs.readFileSync(new URL('../app.mjs',import.meta.url),'utf8');
 assert.match(html,/id="ao-lighting-view-toggle" type="checkbox" aria-describedby="ao-lighting-view-help"/);
 assert.match(html,/AO &amp; Lighting view \(Experimental\)/);
 assert.match(app,/\$\('ao-lighting-view-toggle'\)\.onchange=e=>setDiagnosticLightingView\(e.target.checked\)/);
});
