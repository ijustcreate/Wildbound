import test from 'node:test';
import assert from 'node:assert/strict';
import {arcadeInvitationCandidates} from '../src/felix-arcade-party.mjs';
const p=(id,device,opts={})=>({id,device,hp:100,wildLandsRoom:'felix-arcade',...opts});
const world=players=>({phase:'play',players,trainTest:{design:{activeRoom:'felix-arcade',wildLands:true},expeditionRoomActors:{}}});
test('local party invitations are limited to present distinct controllers and four total',()=>{
 const owner=p(1,'keyboard'),a=p(2,'pad:0'),b=p(3,'pad:1'),c=p(4,'pad:2'),d=p(5,'pad:3');
 assert.deepEqual(arcadeInvitationCandidates(world([owner,a,b,c,d]),owner).map(p=>p.id),[2,3,4]);
 assert.deepEqual(arcadeInvitationCandidates(world([owner,a,b,c,d]),owner,2).map(p=>p.id),[2]);
 const bad=[p(6,'pad:4',{hp:0}),p(7,'pad:5',{spectator:true}),p(8,'pad:6',{lobbyDisconnected:true}),p(9,'net:remote'),p(10,'pad:7',{ui:{shop:'inventory'}}),p(11,'keyboard'),p(12,'pad:0'),p(13,'pad:8',{wildLandsRoom:'other-room'})];
 assert.deepEqual(arcadeInvitationCandidates(world([owner,a,...bad]),owner).map(p=>p.id),[2]);
});
