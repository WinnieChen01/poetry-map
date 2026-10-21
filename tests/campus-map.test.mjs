import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapById, isValidLocation, locationNames } from '../lib/maps.ts';
const campus=mapById('columbia');
function center(name) {
 const region=campus.regions.find(region=>region.name===name);assert(region,name);
 const points=region.points.split(/\s+/).map(pair=>pair.split(',').map(Number));
 return {x:points.reduce((s,p)=>s+p[0],0)/points.length,y:points.reduce((s,p)=>s+p[1],0)/points.length};
}
test('campus is north-up, with Barnard west and parks on both sides',()=>{
 const low=center('Low Library');assert(low.y<center('Butler Library').y);
 assert(Math.abs(low.x-558)<8, 'Low Library hotspot must align with the rebuilt artwork');
 assert(center('Uris / University Hall').y<low.y);
 assert(center('Pupin').y<low.y);
 assert(center('Barnard Hall').x<low.x);
 assert(center('Riverside Park').x<center('Barnard Hall').x);
 assert(center('Morningside Park').x>low.x);
 assert(center('John Jay').x>center('Lerner Hall').x);
});
test('traced building shapes and existing poem locations remain selectable',()=>{
 for(const name of ['Low Library','Butler Library','Milbank','Union Theological Seminary']) assert(campus.regions.find(r=>r.name===name)?.path,name);
 for(const region of campus.regions){assert(isValidLocation(region.name));for(const pair of region.points.split(/\s+/)){const[x,y]=pair.split(',').map(Number);assert(x>=0&&x<=campus.width&&y>=0&&y<=campus.height,region.name);}}
 const lawns=campus.regions.filter(r=>r.name==='Lawn');assert.equal(lawns.length,2);assert.notEqual(lawns[0].key,lawns[1].key);assert.equal(locationNames().filter(n=>n==='Lawn').length,1);
});

test('campus streets are text labels and Barnard buildings have no enclosing selection',()=>{
 for(const name of ['Barnard College','Broadway','Amsterdam Avenue','120th Street','116th Street','114th Street']) assert(!campus.regions.some(r=>r.name===name));
 for(const name of ['Barnard Hall','Milbank','The Diana Center']) assert(campus.regions.some(r=>r.name===name));
 for(const text of ['Broadway','Amsterdam Avenue','W 120th St','W 116th St','W 114th St']) assert(campus.labels.some(label=>label.text===text));
});
