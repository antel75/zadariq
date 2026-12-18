// Write an offline-only editorial report. The output contains directory data, never serve it from public/.
import { readFile,writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import schedule from '../../src/data/sunday/schedule.json' with {type:'json'};
import locations from '../../src/data/sunday/locations.json' with {type:'json'};
import sources from '../../src/data/sunday/sources.json' with {type:'json'};

const work=process.argv[2];
const date=process.argv[3];
if(!work || !/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Use report.mjs workdir YYYY-MM-DD');
const rows=JSON.parse(await readFile(join(work,'public-places.json'),'utf8'));
const status=JSON.parse(await readFile(join(work,'maps-status.json'),'utf8'));
for(const row of rows)row.http=status[row.link]||null;
const shops=Object.values(locations).map(({businessId:id,address,name})=>{
  const r=rows.find(v=>v.id===id);
  const hours=schedule.rows.filter(item=>locations[item.key]?.businessId===id).map(item=>({
    day:item.sunday, hours:item.opens+'–'+item.closes, official:item.evidence==='official',
    url:sources[item.sources[0]]?.url, source:item.sources.map(s=>sources[s]?.name).join(' + '),
  }));
  return {...r,id,name,address,hours};
}).sort((a,b)=>a.name.localeCompare(b.name,'hr'));
const json=JSON.stringify({rows,shops}).replaceAll('<','\\u003c');
const dayLabel=new Intl.DateTimeFormat('hr',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Zagreb'}).format(new Date(date+'T12:00Z'));
const html = `<!doctype html><html lang="hr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline';style-src 'unsafe-inline';base-uri 'none';form-action 'none'">
<meta name="referrer" content="no-referrer"><title>Provjera lokacija · ZadarIQ</title><style>
*{box-sizing:border-box}body{margin:0 auto;color:#162e28;background:#faf9f5;max-width:1260px;padding:24px;font:15px/1.5 system-ui,sans-serif}
header,nav,form,section,.line{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header{justify-content:space-between;border-bottom:1px solid #dadfd7;padding-bottom:12px}
header b{font-size:23px;letter-spacing:-.05em}header b:before{content:'↗';background:#ffd039;border-radius:50%;margin-right:7px;display:inline-flex;width:32px;height:32px;align-items:center;justify-content:center}
h1{font-size:clamp(34px,5.4vw,64px);line-height:1;letter-spacing:-.056em;margin:28px 0 15px}
p{color:#53635f;max-width:880px;margin:6px 0 16px}
button,input,select{border-radius:16px;background:white;color:inherit;font:inherit;border:1px solid #d6ddd8;padding:10px 15px;max-width:100%}
button,select{cursor:pointer}button{font-weight:690}button[aria-pressed=true]{background:#194e43;color:white;border-color:#194e43}
input{flex:1;min-width:170px}a{font-weight:620;color:#155f50;text-underline-offset:3px}
nav,form{margin:19px 0}section div{flex:1;min-width:135px;padding:16px 21px;border-radius:18px;border:1px solid #dbe3da;background:#fff}
section div:first-child{background:#ffdf72;border-color:#ffdf72}section b{display:block;font-size:30px;line-height:1.15;letter-spacing:-.04em}
summary{cursor:pointer;font-weight:650}details{margin:18px 0}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(345px,100%),1fr));gap:13px;margin:16px 0 28px}
article{border:1px solid #dce1dc;border-radius:18px;background:white;padding:18px;overflow-wrap:anywhere;display:flex;flex-direction:column;align-items:flex-start}
article h2{font-size:19px;line-height:1.2;letter-spacing:-.035em;margin:9px 0 0}
article p{font-size:14px;margin:6px 0}small{color:#5d6d66}article small{display:block;margin:4px 0 12px}
.line{font-size:13px;margin-top:auto}.flag{color:#7a400c;background:#fff2d6}.ok{background:#e5f4ed;color:#165c46}
span{padding:3px 8px;border-radius:12px;font-size:12px;font-weight:650}footer{margin-top:22px;border-top:1px solid #dadfd7;padding-top:12px;font-size:13px}
@media(max-width:600px){body{padding:15px}section div{padding:11px 14px}form{align-items:stretch;flex-direction:column}nav,section,form{gap:7px}button{font-size:13px;padding:9px 11px}}
</style></head><body>
<header><b>ZadarIQ</b><small>Urednički pregled · ${dayLabel}</small></header>
<h1>Provjera lokacija.</h1>
<p>Odaberi nedjelju ili pregledaj cijeli imenik s izletima i događanjima. Podaci su snimljeni na dan provjere. Za nova radna vremena otvori <a href="http://127.0.0.1:8080/radar?layer=sunday">lokalni radar</a>.</p>
<section></section><nav aria-label="Prikaz"></nav>
<form><input type="search" aria-label="Traži" placeholder="Naziv, mjesto ili ulica…"><select aria-label="Skupina"></select><select aria-label="Provjera"></select><button type="reset">Poništi</button></form>
<details><summary>Kako čitati rezultate</summary>
<p>Jedna zgrada može imati više poslovnica, događanja ili odjela. HTTP 200 potvrđuje otvaranje adrese karte. Ne jamči ulaz, voznu rutu ni radno vrijeme. Oznaka kućnog broja vrijedi za zgradu. Odstupanje je zračna udaljenost stare točke od nove ili od adrese iz registra ako točku još nemamo. Za nautičke postaje prikazujemo orijentir na obali.</p>
<p>Raspored vrijedi samo za naznačeni datum. Preostala mjesta mogu čekati potvrdu ili imaju različite objave. Izostanak rasporeda ne znači da je trgovina zatvorena.</p></details>
<strong id="total" aria-live="polite"></strong><div class="grid"></div><button id="more">Prikaži još</button>
<footer>Izvori položaja uključuju <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors · ODbL</a> i <a href="https://geoportal.dgu.hr/cms/podaci-i-servisi/">DGU · Adrese</a>. Za detalje pogledaj izvore uz unose.</footer>
<script>
const {rows,shops}=${json};
const groupNames={beach:'Plaže',shops:'Trgovine',ev:'Punjači',pharmacy:'Ljekarne',medicine:'Zdravstvo',zdravlje:'Zdravstvo',event:'Događanja',gas:'Gorivo',nauticalGas:'Nautičko gorivo',parking:'Parking',quest:'Šetnja',sight:'Znamenitosti',restaurants:'Restorani',cafes:'Kafići',marenda:'Marenda',izlet:'Izleti'};
const labels={osm:'OSM orijentir',address:'Pretraga adrese','address-point':'Zgrada / kućni broj',official:'Službena lokacija',centre:'Centar',pharmacy:'Ljekarna',walk:'Točka šetnje',marker:'Oznaka na karti',access:'Polazište','search-only':'Pretraga','ev-source':'Izvor za punjač','gas-source':'Izvor postaje',description:'Opis bez oznake',disabled:'Bez zasebne karte'};
const $=s=>document.querySelector(s),[group,filter]=document.querySelectorAll('select');
const add=(el,tag,txt)=>{const a=document.createElement(tag);a.textContent=txt;el.append(a);return a};
const link=(el,url,txt)=>{if(!url||!url.startsWith('https://'))return;const a=add(el,'a',txt);a.href=url;a.rel='noopener noreferrer';a.target='_blank'};
const day=d=>d.split('-').reverse().join('.')+'.';
const dates=[...new Set(shops.flatMap(r=>r.hours.map(h=>h.day)))].sort();
let mode=dates[0]||'all',count=24;
for(const [n,l] of [[shops.length,'nedjeljnih lokacija'],[shops.filter(r=>r.ref).length,'s položajem'],[rows.length,'zapisa u vodiču'],[new Set(rows.filter(r=>r.http===200).map(r=>r.link)).size,'poveznica HTTP 200']]){
 const box=add($('section'),'div','');add(box,'b',n);add(box,'small',l);
}
for(const [key,text] of [['all','Svi zapisi'],['stores','Sve poslovnice'],...dates.map(d=>[d,day(d)])]){
 const b=add($('nav'),'button',text);b.dataset.mode=key;b.onclick=()=>{mode=key;group.value='';filter.value='';count=24;render()};
}
for(const text of ['Sve skupine',...new Set(Object.values(groupNames).sort((a,b)=>a.localeCompare(b,'hr')))])add(group,'option',text).value=text==='Sve skupine'?'':text;
const tests={'Sve provjere':r=>true,'Bez potvrđene točke':r=>!r.ref,'Odstupanje preko 200 m':r=>r.distance>200,'Samo adresa zgrade':r=>r.mode==='address-point','Bez poveznice':r=>!r.link,'Službena satnica':r=>r.h?.official,'Podudarni izvori':r=>r.h&&!r.h.official};
for(const text of Object.keys(tests))add(filter,'option',text).value=text;
const norm=s=>s.toLowerCase().replaceAll('đ','d').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');
function render(){
 const dated=dates.includes(mode);
 group.hidden=mode!=='all';
 for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(mode===b.dataset.mode));
 for(const o of Array.from(filter.options).slice(-2))o.hidden=!dated;
 const list=(mode==='all'?rows:shops).map(r=>({...r,h:r.hours?.find(h=>h.day===mode)})).filter(r=>(!dated||r.h)&&(!group.value||groupNames[r.group]===group.value)&&(tests[filter.value]||tests['Sve provjere'])(r)&&norm([r.name,r.address,r.id].join(' ')).includes(norm($('input').value.trim())));
 $('#total').textContent='Prikazano '+Math.min(list.length,count)+' od '+list.length;
 $('#more').hidden=count>=list.length;$('.grid').replaceChildren();
 for(const r of list.slice(0,count)){
   const a=add($('.grid'),'article','');
   const badge=add(a,'span',r.h?(r.h.official?'Službeni raspored':'Podudarni izvori'):labels[r.mode]||r.mode);
   badge.className=r.h?r.h.official?'ok':'flag':r.ref?'ok':'flag';
   add(a,'h2',r.name||r.address);add(a,'p',r.address||groupNames[r.group]);
   if(r.h)add(a,'strong',r.h.hours);
   add(a,'small',[groupNames[r.group],r.h?labels[r.mode]:null,r.distance!=null?r.distance+' m razlike':null,r.http?'HTTP '+r.http:null].filter(Boolean).join(' · '));
   const row=add(a,'div','');row.className='line';link(row,r.link,'Karta ↗');link(row,r.source,'Izvor ↗');link(row,r.h?.url,'Raspored ↗');
 }
}
$('form').oninput=()=>{count=24;render()};$('form').onreset=()=>queueMicrotask(()=>{count=24;render()});$('form').onsubmit=e=>e.preventDefault();
$('#more').onclick=()=>{count+=60;render()};render();
</script></body></html>`;
await writeFile(join(work,'report.html'),html);
