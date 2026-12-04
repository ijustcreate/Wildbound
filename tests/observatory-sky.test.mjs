import test from 'node:test';
import assert from 'node:assert/strict';
import {observeSky,skySeparation,visibleSkyLessons} from '../src/observatory-sky.mjs';

const time='2026-11-26T06:00:00.000Z';
const west={latitude:37.7749,longitude:-122.4194};
const south={latitude:-33.8688,longitude:151.2093};
const site=(location,date=time)=>observeSky({...location,date});

test('all line vertices refer to HIP measurements and the zodiac has twelve figures',()=>{
  const sky=site(west);
  assert.equal(sky.starById.size,49110);
  assert.equal(sky.constellations.length,88);
  assert.equal(sky.starById.get(3).mag,6.61);
  assert.equal(sky.starById.get(4).mag,8.06);
  for(const group of sky.constellations){
    assert.ok(group.name&&group.description&&group.segments.length,group.id);
    const ids=new Set(group.stars.map(star=>star.id));
    for(const path of group.segments)assert.ok(path.every(id=>ids.has(id)&&sky.starById.has(id)));
  }
  assert.equal(sky.constellations.filter(group=>group.zodiac).length,12);
  assert.equal(sky.constellations.filter(group=>group.ecliptic).length,13);
  const orion=sky.constellations.find(group=>group.id==='Ori');
  for(const name of ['Alnitak','Alnilam','Mintaka'])assert.ok(orion.stars.some(star=>star.name===name));
});

test('measured Hipparcos proper motions change the geometry over decades',()=>{
  const rad=Math.PI/180;
  const context=(records,year)=>{
    const [ra,dec,pmRA,pmDec]=records;
    const elapsed=year-1991.25;
    return {
      az:ra+elapsed*pmRA/(3600000*Math.cos(dec*rad)),
      alt:dec+elapsed*pmDec/3600000,
    };
  };
  const sirius=[101.28854105,-16.71314306,-546.01,-1223.08];
  const rigel=[78.63446353,-8.20163919,1.87,-.56];
  const actual=[];
  for(const year of [1995,2026]){
    const sky=site(west,`${year}-01-01T12:00:00Z`);
    const separation=skySeparation(sky.starById.get(32349),sky.starById.get(24436));
    const expected=skySeparation(context(sirius,year),context(rigel,year));
    assert.ok(Math.abs(separation-expected)<.07/3600);
    actual.push(separation);
  }
  assert.ok(Math.abs(actual[1]-actual[0])>3/3600);
});

test('local azimuth and altitude change with time and location while stellar geometry remains fixed',()=>{
  const first=site(west), later=site(west,'2026-11-26T09:00:00Z'), antarctic=site(south);
  const [polaris,rigel,betelgeuse]=[11767,24436,27989];
  assert.ok(Math.abs(first.starById.get(polaris).alt-west.latitude)<1);
  assert.ok(Math.abs(antarctic.starById.get(polaris).alt-south.latitude)<1);
  assert.ok(skySeparation(first.starById.get(rigel),later.starById.get(rigel))>30);
  const beltShape=sky=>skySeparation(sky.starById.get(rigel),sky.starById.get(betelgeuse));
  assert.ok(Math.abs(beltShape(first)-beltShape(later))<.000001);
  assert.ok(Math.abs(beltShape(first)-beltShape(antarctic))<.000001);
  assert.ok(first.daylight<.01&&antarctic.daylight>.99);
  assert.deepEqual(first.stars,site(west,'2026-11-25T22:00:00-08:00').stars);
});

test('offline ephemerides agree with NASA/JPL Horizons airless topocentric azimuth and elevation',()=>{
  // Observer table quantity 4 from Horizons, COMMAND 10/301/599/699,
  // CENTER=coord@399, GEODETIC, elevations at 0 km, 26 Nov 2026 06:00 UTC.
  const north=site(west), australia=site(south);
  for(const [body,az,alt] of [
    [north.sun,295.428298,-59.681727],[north.moon,86.325853,43.499310],
    [north.bodies.find(body=>body.id==='jupiter'),62.852670,-11.468884],
    [north.bodies.find(body=>body.id==='saturn'),216.930834,46.829344],
    [australia.moon,89.429390,-55.988060],
  ])assert.ok(skySeparation(body,{az,alt})<1/60,body.name);
  assert.equal(north.bodies.length,9);
  assert.equal(north.bodies.filter(body=>body.kind==='planet').length,7);
  assert.ok(north.moon.phase>.93&&north.moon.angularDiameter>.45&&north.moon.angularDiameter<.6);
  assert.ok(north.moon.phaseCycle>180&&north.moon.phaseCycle<235);
});

test('lessons adapt to the above-horizon local night or day',()=>{
  const night=visibleSkyLessons(site(west)), day=visibleSkyLessons(site(south));
  assert.equal(night.length,4);
  assert.ok(night.every(item=>item.alt>0&&item.kind!=='sun'&&item.description));
  assert.ok(night.some(item=>item.kind==='constellation'));
  assert.ok(night.some(item=>item.kind==='moon'||item.kind==='planet'));
  assert.ok(day.some(item=>item.kind==='sun'&&item.alt>0));
  assert.ok(day.every(item=>item.kind!=='constellation'));
  assert.equal(visibleSkyLessons(site(west),{limit:0}).length,0);
});

test('invalid coordinates and dates are rejected',()=>{
  assert.throws(()=>observeSky({latitude:125,longitude:0}),RangeError);
  assert.throws(()=>observeSky({latitude:0,longitude:181}),RangeError);
  assert.throws(()=>observeSky({date:'not a date'}),RangeError);
  assert.doesNotThrow(()=>observeSky({latitude:-90,longitude:180,date:time}));
});

test('Stockton eyepiece reproduces the two photographed fields around Alcyone',()=>{
  // Angular separations recovered from the matched stellar centroids in the
  // Dec 3 phone photos, allowing 0.2 degrees for the wide-angle camera fit.
  const fields=[
    ['2026-12-04T07:43:00Z',[[24608,28.31],[21421,13.66],[25428,22.54]]],
    ['2026-12-04T07:42:00Z',[[9884,22.86],[15863,26.14],[14576,18.70]]],
  ];
  for(const [date,measurements] of fields){
    const sky=observeSky({date,latitude:37.99,longitude:-121.35,apparent:true});
    const anchor=sky.starById.get(17702);
    for(const [id,degrees] of measurements){
      const star=sky.starById.get(id);
      assert.ok(star.alt>0 && Math.abs(skySeparation(anchor,star)-degrees)<.2,star.name);
    }
    const low=sky.stars.find(star=>star.alt>0 && star.alt<1);
    const geometric=observeSky({date,latitude:37.99,longitude:-121.35}).starById.get(low.id);
    assert.ok(low.alt-geometric.alt>.3 && low.alt-geometric.alt<.7);
    assert.ok(Math.abs(low.direction.z-Math.sin(low.alt*Math.PI/180))<1e-12);
  }
});
