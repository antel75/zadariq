// Verify public Maps link reachability only. No account, cookies, user location or page extraction.
import { readFile,writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';

const work=process.argv[2];
const rows=JSON.parse(await readFile(join(work,'public-places.json'),'utf8'));
const urls=[...new Set(rows.filter(r=>r.link).map(r=>r.link))];
const file=join(work,'maps-status.json');
const seen=await readFile(file,'utf8').then(JSON.parse).catch(()=>({}));
const pending=urls.filter(k=>seen[k]!==200);
for(const key of urls) {
  const u=new URL(key);
  if(u.origin!=='https://www.google.com' || !['/maps/dir/','/maps/search/'].includes(u.pathname)
    || u.searchParams.get('api')!=='1' || !u.searchParams.get(u.pathname==='/maps/dir/'?'destination':'query')
    || u.username || u.password || u.hash || u.href.length>2048) throw Error('Invalid map link');
}
console.log('Public destinations',urls.length,'outstanding',pending.length);
let stop=false;
async function check() {
  while(pending.length&&!stop){
    const u=pending.shift();
    try {
      const r=await fetch(u,{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(11000)});
      seen[u]=r.status;
      if([403,405,429].includes(r.status)) stop=true;
    } catch {seen[u]=0;}
    if(Object.keys(seen).length%50===0) console.log('Checked',Object.keys(seen).length);
    await pause(450);
  }
}
await Promise.all([check(),check()]);
await writeFile(file,JSON.stringify(seen,null,2));
const totals={};
for(const u of urls) {
  const k=seen[u]??'not-checked';
  totals[k]=(totals[k]||0)+1;
}
console.log(totals);
if(totals[200]!==urls.length)process.exitCode=1;
