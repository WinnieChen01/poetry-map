// Prepare an idempotent backfill plan; database writes are applied separately.
// Usage: node --experimental-strip-types scripts/prepare-image-description-backfill.mjs /absolute/plan.json
import { writeFile, readFile } from 'node:fs/promises';
import nextEnv from '@next/env';
const { loadEnvConfig } = nextEnv;
import { createClient } from '@supabase/supabase-js';
import { imageSourceHash, needsImageDescription } from '../lib/image-source.ts';
import { describePhoto } from '../lib/image-description.ts';
loadEnvConfig(process.cwd());
const output = process.argv[2];
if (!output) throw new Error('Supply an output plan path. No database changes are made by this script.');
const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
const db = createClient(base, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {auth:{persistSession:false,autoRefreshToken:false}});
const {data: photos,error} = await db.from('images').select('id,image_url,description,user_id,source_hash').order('created_at');
if(error) throw new Error('Could not load image metadata.');
const groups = new Map();
for(const photo of photos){
 const url=new URL(photo.image_url);
 if(url.origin!==new URL(base).origin || !url.pathname.startsWith('/storage/v1/object/public/meme-images/')) throw new Error('Unsupported image source.');
 const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!response.ok) throw new Error('Source image unavailable.');
 const bytes=new Uint8Array(await response.arrayBuffer());
 if(bytes.length>8*1024*1024) throw new Error('Source image too large.');
 const hash=imageSourceHash(bytes);
 groups.set(hash,[...(groups.get(hash)||[]),photo]);
}
let prior=[];
try{prior=JSON.parse(await readFile(output,'utf8'));}catch{}
const plan=[];
for(const [hash,group] of groups){
 const reusable=group.find(photo=>!needsImageDescription(photo.description))?.description
   || prior.find(item=>item.content_hash===hash && item.description)?.description;
 const needs=group.some(photo=>needsImageDescription(photo.description));
 const description=needs ? reusable || await describePhoto(group[0].image_url) : undefined;
 const owners=new Map();
 for(const photo of group) if(photo.user_id && (!owners.has(photo.user_id)||photo.source_hash===hash)) owners.set(photo.user_id,photo.id);
 for(const photo of group) plan.push({
  id:photo.id,image_url:photo.image_url,expected_description:photo.description,
  content_hash:hash,source_hash:owners.get(photo.user_id)===photo.id?hash:null,
  ...(needsImageDescription(photo.description)?{description}:{}),
 });
 await writeFile(output,JSON.stringify(plan,null,2));
 console.log(JSON.stringify({processed:plan.length,total:photos.length,same_source_records:group.length,description_generated:needs&&!reusable}));
}
console.log(JSON.stringify({records:photos.length,unique_sources:groups.size,descriptions_to_fill:plan.filter(p=>p.description).length,plan:output}));
