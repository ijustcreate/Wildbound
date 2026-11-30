import test from 'node:test';
import assert from 'node:assert/strict';
import {OBSERVATORY_LOCATIONS} from '../src/observatory-locations.mjs';
import {observeSky} from '../src/observatory-sky.mjs';
import {observatoryLocalDate,observatoryPreviewInstant} from '../src/observatory-clock.mjs';

test('the observatory offers an alphabetical city list weighted toward the United States',()=>{
 const ids=OBSERVATORY_LOCATIONS.map(site=>site.id);
 const labels=OBSERVATORY_LOCATIONS.map(site=>site.label);
 assert.equal(new Set(ids).size,ids.length);
 assert.deepEqual(labels,labels.toSorted((a,b)=>a.localeCompare(b,'en')));
 assert.equal(labels.filter(label=>/, [A-Z]{2}$/.test(label)).length,25);
 assert.equal(labels.length,35);
 for(const id of ['anchorage','honolulu','seattle','new-york','cape-town','sydney','tokyo'])assert.ok(ids.includes(id));
});

test('Stockton uses the verified California city center and Pacific civil time',()=>{
 const site=OBSERVATORY_LOCATIONS.find(place=>place.id==='stockton');
 assert.deepEqual(site,{id:'stockton',label:'Stockton, CA',latitude:37.95770,longitude:-121.29078,timeZone:'America/Los_Angeles',height:4});
 for(const [utc,local] of [['2026-11-26T04:00:00Z','2026-11-25 20:00'],['2026-07-20T04:30:00Z','2026-07-19 21:30']]){
  assert.equal(observatoryLocalDate(new Date(utc),site.timeZone),local);
  assert.equal(observatoryPreviewInstant(local,site.timeZone),Date.parse(utc));
 }
 assert.equal(observatoryPreviewInstant('2026-03-08 02:30',site.timeZone),null);
 assert.equal(observatoryPreviewInstant('2026-11-01 01:30',site.timeZone),Date.parse('2026-11-01T08:30:00Z'));
 assert.equal(observatoryPreviewInstant('2026-02-30 21:00',site.timeZone),null);
});

test('each city supplies valid local calendar and sky coordinates',()=>{
 const date=new Date('2026-11-26T04:00:00Z');
 const seenZones=new Set();
 for(const site of OBSERVATORY_LOCATIONS){
  const local=new Intl.DateTimeFormat('en',{timeZone:site.timeZone,dateStyle:'full',timeStyle:'short'});
  assert.ok(local.format(date).length>10,site.label);
  const sky=observeSky({...site,date});
  assert.equal(sky.latitude,site.latitude);
  assert.equal(sky.longitude,site.longitude);
  assert.ok(Number.isFinite(sky.sun.alt));
  seenZones.add(site.timeZone);
 }
 assert.ok(seenZones.size>=15);
});
