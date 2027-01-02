import catalog from '../assets/astronomy/sky-catalog.json' with {type:'json'};
import {
  Body, Constellation, Equator, EquatorFromVector, Horizon, Illumination, MakeTime, MoonPhase, Observer,
  Spherical, VectorFromHorizon, Rotation_HOR_EQJ, Refraction, RotateVector, Rotation_EQD_EQJ, Rotation_EQJ_HOR, SiderealTime,
} from './vendor/astronomy-engine/astronomy.mjs';

export const OBSERVATORY_REFERENCE_SITE=Object.freeze({latitude:56.82,longitude:-5.44,height:0});
export const SKY_CATALOG_COUNTS=Object.freeze({stars:catalog.stars.length,constellations:catalog.constellations.length});

const RAD=Math.PI/180;
const MILLIARCSECOND=RAD/3600000;
const AU_KM=149597870.7;
const cycle=angle=>((angle%360)+360)%360;
const cos=angle=>Math.cos(angle*RAD);
const sin=angle=>Math.sin(angle*RAD);
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
// The empirical Saemundsson fit is slightly negative immediately at the
// zenith. Physical refraction is zero there. Astronomy Engine's inverse uses
// an unbounded fixed-point loop; bent=90 oscillates forever between 90 and
// 90.000032132 degrees because the latter is outside its valid domain.
export function apparentSkyAltitude(geometric){
  const h=clamp(geometric,-90,90);
  if(!Number.isFinite(h))return NaN;
  if(h===90||h===-90)return h;
  return clamp(h+Math.max(0,Refraction('normal',h)),-90,90);
}
export function geometricSkyAltitude(apparent){
  if(!Number.isFinite(apparent))return NaN;
  const target=clamp(apparent,-90,90);
  if(target===90||target===-90)return target;
  // Invert the same monotone physical curve in a fixed 48-step bracket.
  // Maximum remaining interval ~6.4e-13 degrees, safely below the catalog
  // and practical optical precision without a convergence/hang condition.
  let lo=-90,hi=target;
  for(let i=0;i<48;i++){
    const mid=(lo+hi)/2;
    if(apparentSkyAltitude(mid)<target)lo=mid;else hi=mid;
  }
  return (lo+hi)/2;
}
const zodiac=new Set(['Ari','Tau','Gem','Cnc','Leo','Vir','Lib','Sco','Sgr','Cap','Aqr','Psc']);

const fieldNotes={
  And:'Follow the two diverging chains from Alpheratz, the star she shares visually with the Great Square of Pegasus.',
  Aqr:'Start with the small Water Jar and trace the fainter stream dropping toward the Southern Fish.',
  Aql:'Bright Altair sits between Tarazed and Alshain. Altair, Deneb and Vega make the Summer Triangle.',
  Ara:'The low rectangular pattern is the Altar. Find it just south of the curved tail of Scorpius.',
  Ari:'The Ram begins with a short, bent line. Hamal is the brighter star at the bend.',
  Boo:'Arc away from the handle of the Big Dipper to find warm orange Arcturus, the base of the kite.',
  CMa:'Sirius is the brightest star in our night sky. Follow Orion’s Belt toward it to find the Great Dog.',
  CMi:'Find bright Procyon and fainter Gomeisa. They draw the short line of the Little Dog.',
  Cnc:'The Crab is faint. Its stars frame the Beehive region between Gemini and Leo.',
  Cap:'Look for a broad wedge with Deneb Algedi at an eastern corner. These stars make the Sea Goat.',
  Car:'Canopus is the brilliant star of the Keel, one of the pieces of the old ship Argo.',
  Cas:'Five bright stars spell a W or an M as the sky turns, depending on the angle of the chair.',
  Cen:'Alpha and Beta Centauri form a conspicuous pair. Follow them toward the Southern Cross.',
  Cet:'Look for the long Sea Monster below Pisces. Its variable star Mira can be conspicuous or disappear to the unaided eye.',
  CrB:'A shallow half-ring marks the Northern Crown, with Alphecca at its center.',
  Cru:'The short crossing bar and the longer shaft give the Southern Cross its shape. The shaft points roughly toward the south celestial pole.',
  Cyg:'Deneb sits at one end of the Northern Cross. Follow its long axis down the Swan toward Albireo.',
  Dra:'Draco winds between the two Bears. Trace the curve from its little four-star head toward the north pole.',
  Gem:'Start with Castor and Pollux. Their two trailing rows mark the bodies of the Twins.',
  Her:'Find the four stars of the Keystone. They form the small quadrilateral at the center of Hercules.',
  Leo:'Look for the curved Sickle, like a backward question mark. Regulus anchors it at the Lion’s chest.',
  Lib:'Zubenelgenubi and Zubeneschamali are the two brighter stars in the Scales, west of Scorpius.',
  Lyr:'Vega is the bright anchor. The small slanted parallelogram beside it draws the frame of the Lyre.',
  Oph:'Ophiuchus holds the Serpent. The ecliptic crosses this region between Scorpius and Sagittarius.',
  Ori:'The three near-even Belt stars are Alnitak, Alnilam and Mintaka. Reddish Betelgeuse and blue-white Rigel sit at opposite corners.',
  Peg:'The Great Square is the easiest starting point. Its Alpheratz corner is also part of Andromeda’s figure.',
  Per:'From Mirfak, trace the forked figure toward the variable star Algol and across toward Cassiopeia.',
  Psc:'Find the Circlet, then follow the long line to the knot at Alrescha where the two Fish meet.',
  PsA:'Find bright Fomalhaut south of the Water Jar. Its name comes from the mouth of the Southern Fish.',
  Sco:'Orange-red Antares marks the Scorpion’s heart. Follow the curve south toward the close pair at the stinger.',
  Sgr:'Several stars of the Archer make the Teapot. The Milky Way runs past its spout toward the Galactic Center.',
  Ser:'The Serpent makes two separated figures. Ophiuchus stands between its head and tail.',
  Tau:'Find orange Aldebaran beside the Hyades V. This red-orange foreground star marks the Bull’s eye.',
  UMa:'The Big Dipper is part of the Great Bear. The two bowl stars Merak and Dubhe point toward Polaris.',
  UMi:'Polaris is at the end of the Little Dipper’s handle, close to the north celestial pole.',
  Vir:'Bright Spica marks the ear of grain. To find it, follow the Big Dipper’s curved handle past Arcturus.',
};

const solarSystem=[
  [Body.Sun,'#fff1b9',695700,'The Sun marks local day and the direction of twilight. Earth’s rotation carries it across the sky.'],
  [Body.Moon,'#e4ebf0',1737.4,'Only the sunlit part of the Moon shows. Its illuminated shape changes as it orbits Earth.'],
  [Body.Mercury,'#d6c4b2',2439.7,'Mercury stays near the Sun in our sky. Its best views normally come low in a bright dawn or dusk.'],
  [Body.Venus,'#fff0ce',6051.8,'Venus is often brighter than any star in the night sky. It passes through phases like the Moon.'],
  [Body.Mars,'#e69b76',3389.5,'Iron-rich dust gives Mars its warm color. Its position shifts relative to the background stars over successive nights.'],
  [Body.Jupiter,'#e6ceb3',69911,'Jupiter shines steadily. An optical telescope can show its cloud bands and the four large Galilean moons.'],
  [Body.Saturn,'#e8d297',58232,'Saturn’s rings are broad but thin. Their tilt changes the planet’s apparent brightness over the years.'],
  [Body.Uranus,'#a8e3e2',25362,'Uranus is faint. Methane absorbs red light and gives the planet its blue-green cast.'],
  [Body.Neptune,'#96b7fa',24622,'Neptune is the faintest of the seven planets in this instrument. Use the charts and a darker sky to separate it from neighboring stars.'],
];

function spectralColor(bv){
  if(bv===null)return '#e6e6f2';
  if(bv<0)return '#b7ceff';
  if(bv<.28)return '#d4e2ff';
  if(bv<.59)return '#f0f1fa';
  if(bv<.9)return '#fff0ca';
  if(bv<1.3)return '#ffd9ad';
  return bv<1.68?'#ffbe8f':'#f9a179';
}

function horizontalVector(north,west,up){
  return {az:cycle(Math.atan2(-west,north)/RAD),alt:Math.atan2(up,Math.hypot(north,west))/RAD};
}

function rotatedHorizontal([x,y,z],matrix){
  const [a,b,c]=matrix;
  const north=x*a[0]+y*b[0]+z*c[0],west=x*a[1]+y*b[1]+z*c[1],up=x*a[2]+y*b[2]+z*c[2];
  return {...horizontalVector(north,west,up),direction:{x:-west,y:north,z:up}};
}

let referenceStars;
function starAtlas(){
  referenceStars??=catalog.stars.map(([id,ra,dec,mag,bv,name,pmRA,pmDec,epoch=catalog.epoch])=>{
    const cosRA=cos(ra),sinRA=sin(ra),cosDec=cos(dec),sinDec=sin(dec);
    const east=(pmRA??0)*MILLIARCSECOND,north=(pmDec??0)*MILLIARCSECOND;
    return {id,name,mag,epoch,color:spectralColor(bv),position:[cosDec*cosRA,cosDec*sinRA,sinDec],
      motion:[-east*sinRA-north*sinDec*cosRA,east*cosRA-north*sinDec*sinRA,north*cosDec]};
  });
  return referenceStars;
}

function observedStar({id,name,mag,color,position,motion,epoch},year,rotation,apparent){
  // Hipparcos pmRA already contains cos(declination). Move along the two
  // tangent axes so the longitude stays well behaved near the poles.
  const elapsed=year-epoch;
  const x=position[0]+elapsed*motion[0],y=position[1]+elapsed*motion[1],z=position[2]+elapsed*motion[2];
  const horizontal=rotatedHorizontal([x,y,z],rotation);
  if(apparent){
    horizontal.alt=apparentSkyAltitude(horizontal.alt);
    const radius=cos(horizontal.alt);
    horizontal.direction={x:sin(horizontal.az)*radius,y:cos(horizontal.az)*radius,z:sin(horizontal.alt)};
  }
  return {id,name,mag,color,az:horizontal.az,alt:horizontal.alt,direction:horizontal.direction};
}
const constellationDefinitions=catalog.constellations.map(([id,name,figure,paths])=>{
  const ids=[...new Set(paths.flat())];
  const segments=paths.flatMap(path=>path.slice(1).map((end,index)=>[path[index],end]));
  const figureName=figure===name?name:figure;
  const description=fieldNotes[id]||`Trace the highlighted stars of ${name}${figureName===name?'':`, the ${figureName.toLowerCase()}`}. The lines mark the chart figure. The stars themselves lie at different distances.`;
  return {id,name,figure,ids,segments,description,zodiac:zodiac.has(id),ecliptic:zodiac.has(id)||id==='Oph'};
});

function constellationCenter(stars){
  let north=0,west=0,up=0;
  for(const {az,alt} of stars){
    const horizontal=cos(alt);
    north+=horizontal*cos(az);west-=horizontal*sin(az);up+=sin(alt);
  }
  return horizontalVector(north,west,up);
}

function locateBody([body,color,radius,description],time,observer,toJ2000,apparent){
  const position=Equator(body,time,observer,true,true);
  const {azimuth:az,altitude:geometricAlt}=Horizon(time,observer,position.ra,position.dec,null);
  const alt=apparent?apparentSkyAltitude(geometricAlt):geometricAlt;
  const {ra,dec}=EquatorFromVector(RotateVector(toJ2000,position.vec));
  const {name:constellation,symbol:constellationId}=Constellation(ra,dec);
  const brightness=Illumination(body,time);
  const kind=body===Body.Sun?'sun':body===Body.Moon?'moon':'planet';
  return {id:body.toLowerCase(),name:body,kind,az,alt,color,description,constellation,constellationId,
    mag:brightness.mag,phase:brightness.phase_fraction,phaseAngle:brightness.phase_angle,
    phaseCycle:kind==='moon'?MoonPhase(time):null,ringTilt:brightness.ring_tilt,
    distanceAu:position.dist,angularDiameter:2*Math.atan2(radius,position.dist*AU_KM)/RAD};
}

export function observeSky({date=new Date(),latitude=OBSERVATORY_REFERENCE_SITE.latitude,longitude=OBSERVATORY_REFERENCE_SITE.longitude,height=0,apparent=false}={}){
  const instant=new Date(date);
  if(!Number.isFinite(instant.valueOf()))throw RangeError('Use a valid observation date.');
  if(!Number.isFinite(latitude)||Math.abs(latitude)>90||!Number.isFinite(longitude)||Math.abs(longitude)>180||!Number.isFinite(height))
    throw RangeError('Enter a latitude from −90 to 90 and a longitude from −180 to 180.');
  const time=MakeTime(instant);
  const observer=new Observer(latitude,longitude,height);
  const {rot}=Rotation_EQJ_HOR(time,observer);
  // Proper motion updates the ICRS positions before this common rotation
  // applies equinox precession, nutation and the local sky orientation.
  const year=2000+time.tt/365.25;
  const stars=starAtlas().map(star=>observedStar(star,year,rot,apparent));
  const starById=new Map(stars.map(star=>[star.id,star]));
  const constellations=constellationDefinitions.map(({ids,...definition})=>{
    const members=ids.map(id=>starById.get(id));
    return {...definition,stars:members,...constellationCenter(members)};
  });
  const toJ2000=Rotation_EQD_EQJ(time);
  const bodies=solarSystem.map(body=>locateBody(body,time,observer,toJ2000,apparent));
  const [sun,moon]=bodies;
  const toEquatorial=Rotation_HOR_EQJ(time,observer);
  const regionAt=(az,alt)=>{
    if(!Number.isFinite(az)||!Number.isFinite(alt))return null;
    const trueAlt=apparent?geometricSkyAltitude(alt):clamp(alt,-90,90);
    // Explicitly geometric input avoids the vendor's unbounded inverse.
    const line=VectorFromHorizon(new Spherical(trueAlt,cycle(az),1),time,null);
    const eq=EquatorFromVector(RotateVector(toEquatorial,line));
    return Constellation(eq.ra,eq.dec);
  };
  const horizontalFromICRS=v=>{
    const point=rotatedHorizontal(v,rot);if(!apparent)return point.direction;
    const alt=apparentSkyAltitude(point.alt),radius=cos(alt);
    return {x:sin(point.az)*radius,y:cos(point.az)*radius,z:sin(alt)};
  };
  return {regionAt,horizontalFromICRS,date:instant,latitude,longitude,height,stars,starById,constellations,bodies,sun,moon,
    siderealAngle:cycle(SiderealTime(time)*15+longitude),
    daylight:clamp((sun.alt+18)/24,0,1)};
}

export function skySeparation(a,b){
  return Math.acos(clamp(sin(a.alt)*sin(b.alt)+cos(a.alt)*cos(b.alt)*cos(a.az-b.az),-1,1))/RAD;
}

export function visibleSkyLessons(sky,{limit=4}={}){
  if(limit<=0)return [];
  const sunAltitude=sky.sun.alt;
  const tonight=sunAltitude<=-6;
  const maxMag=clamp(1.4+(-sunAltitude-6)*.35,1.4,6);
  const instrumentLimit=sunAltitude<=-18?Math.max(8,maxMag):maxMag;
  const lessons=[];
  for(const body of sky.bodies){
    if(body.alt<2)continue;
    if(body.kind==='planet' && (!tonight||body.mag>instrumentLimit||skySeparation(sky.sun,body)<12))continue;
    if(body.kind==='moon' && !tonight && body.phase<.14)continue;
    const here=body.kind==='sun'?'':` It currently appears in ${body.constellation}.`;
    const score=body.kind==='sun'?100:body.kind==='moon'?84:56+.35*body.alt-3*body.mag;
    lessons.push({...body,description:body.description+here,score});
  }
  if(tonight)for(const item of sky.constellations){
    const visible=item.stars.filter(star=>star.alt>3 && star.mag<=maxMag);
    if(visible.length<Math.min(2,item.stars.length)||visible.length/item.stars.length<.39)continue;
    const center=constellationCenter(visible);
    const brightest=Math.min(...visible.map(star=>star.mag));
    const score=48+.53*center.alt-3*brightest+visible.length/item.stars.length*17;
    lessons.push({id:item.id,name:item.name,description:item.description,kind:'constellation',...center,score});
  }
  lessons.sort((a,b)=>b.score-a.score);
  const choices=lessons.slice(0,Math.floor(limit));
  const solarLesson=lessons.find(lesson=>lesson.kind!=='constellation');
  if(solarLesson&&choices.length>1&&choices.every(lesson=>lesson.kind==='constellation'))choices[choices.length-1]=solarLesson;
  return choices.map(({score,...lesson})=>lesson);
}
