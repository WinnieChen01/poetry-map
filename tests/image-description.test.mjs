import { test } from 'node:test';
import assert from 'node:assert/strict';
import { imageSourceHash, needsImageDescription, normalizeImageDescription } from '../lib/image-source.ts';
import { completeImageDescription } from '../lib/image-description.ts';

test('image identity follows content, while custom descriptions are preserved', () => {
 assert.equal(imageSourceHash(Buffer.from('same photo')),imageSourceHash(Buffer.from('same photo')));
 assert.notEqual(imageSourceHash(Buffer.from('same photo')),imageSourceHash(Buffer.from('another photo')));
 assert(needsImageDescription(' Uploaded photo '));assert(needsImageDescription(''));
 assert(!needsImageDescription('Two dogs playing on a lawn.'));
 assert.equal(normalizeImageDescription('Two dogs\n run  together.'),'Two dogs run together.');
 assert(normalizeImageDescription('A photo with '+ 'many details '.repeat(30)).length<=200);
});
function database(initial){
 const state={row:{...initial},writes:0};
 return {state,from(){
  const filters=[];let values;
  const q={select(){return q;},eq(k,v){filters.push([k,v]);return q;},
   async single(){return {data:{...state.row},error:null};},
   update(v){values=v;return q;},
   then(resolve,reject){if(values&&filters.every(([k,v])=>state.row[k]===v)){Object.assign(state.row,values);state.writes++;}return Promise.resolve({error:null}).then(resolve,reject);}};
  return q;
 }};
}
const photo={id:'photo',image_url:'https://example/source',description:'Uploaded photo'};
test('background enrichment updates the existing image, not a new record',async()=>{
 const db=database({...photo,user_id:'owner'});
 await completeImageDescription(db,photo,'owner',async()=> 'Two dogs on an autumn lawn.');
 assert.equal(db.state.row.id,'photo');assert.equal(db.state.row.description,'Two dogs on an autumn lawn.');assert.equal(db.state.writes,1);
});
test('a staff edit made while AI is running wins over the generated description',async()=>{
 const db=database({...photo,user_id:'owner'});
 await completeImageDescription(db,photo,'owner',async()=>{db.state.row.description='Staff-written description';return 'AI description';});
 assert.equal(db.state.row.description,'Staff-written description');assert.equal(db.state.writes,0);
});
test('changing the image source while AI is running prevents a stale save',async()=>{
 const db=database({...photo,user_id:'owner'});
 await completeImageDescription(db,photo,'owner',async()=>{db.state.row.image_url='https://example/new-source';return 'Old-source description';});
 assert.equal(db.state.writes,0);
});
test('existing meaningful descriptions do not trigger another AI call',async()=>{
 const current={...photo,description:'A tree in a garden.'};let called=false;
 await completeImageDescription(database({...current,user_id:'owner'}),current,'owner',async()=>{called=true;return 'Replacement';});
 assert.equal(called,false);
});
