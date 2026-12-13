const fs=require('node:fs'),path=require('node:path');
const maps=require('./atlas-maps.json'),locations=require('../docs/art/direction/locations.json');
const out=path.join(__dirname,'../dist/Atlas');
for(let m of maps){
 const id=m.id;
 m.group=!m.room&&!m.env&&!m.dungeon?'':m.env?'Classic expeditions':id.startsWith('twilight-lighthouse')?'Lighthouse':id.startsWith('hogwarts-greenhouse')?'Greenhouses':id.startsWith('hogwarts')?'Hogwarts':id.startsWith('holiday')?'Holiday towns':id.startsWith('castle')?'Greyhaven':id.startsWith('scooby')?'Mysteries':m.dungeon||['caverns','shadow','smugglers-hollow'].includes(id)?'Underground':'Destinations';
 m.places=locations.filter(j=>!j.env&&!j.dungeon&&!j.interior&&!j.overview&&!j.ride&&j.x>=m.x&&j.x<m.x+m.w&&j.y>=m.y&&j.y<m.y+m.h&&(m.room?j.room===m.room:['wild','void'].includes(id)&&!j.room&&(!j.twilight||id==='void'))).map(({name,x,y})=>({name:name.replaceAll('â€™','’'),x,y}));
 if(['wild','void'].includes(id))m.places.push({name:'Twilight Lighthouse',x:9530,y:-7740});
 if(id==='court')m.places=[{name:'Homestead',x:8200,y:7050},{name:'Playground',x:7000,y:8100},{name:'Creek bridge',x:8410,y:11100}];
 m.places.sort((a,b)=>a.name.localeCompare(b.name));
}
fs.mkdirSync(out,{recursive:true});
for(let f of ['index.html','viewer.js'])fs.copyFileSync(path.join(__dirname,'../atlas',f),path.join(out,f));
fs.writeFileSync(path.join(out,'maps.js'),'const maps='+JSON.stringify(maps)+';');
console.log(maps.length+' maps');
