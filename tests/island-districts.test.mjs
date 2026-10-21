import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapById, isValidLocation, mapIdForLocation, locationNames } from '../lib/maps.ts';
import { validMemoryPin } from '../lib/memory-pin.ts';
test('every island district without a detailed map is a valid post location', () => {
 const island = mapById('manhattan');
 const districts = island.regions.filter(region => !region.goto);
 assert(districts.length > 0);
 for (const region of districts) {
  assert(isValidLocation(region.name), region.name);
  assert(locationNames().includes(region.name));
  assert.equal(mapIdForLocation(region.name), 'manhattan');
  const points = region.points.split(/\s+/).map(pair => pair.split(',').map(Number));
  assert(validMemoryPin({ mapId: island.id, location: region.name, x: points.reduce((s,p)=>s+p[0],0)/points.length, y: points.reduce((s,p)=>s+p[1],0)/points.length }));
 }
 assert.equal(island.regions.find(region=>region.name==='Columbia').goto, 'columbia');
 assert(isValidLocation('Butler Library'));
});
