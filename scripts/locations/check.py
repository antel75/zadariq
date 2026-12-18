"""Cross-check only public directory entries. Input files in the local audit folder, never in the app.
A DGU match identifies an address, not the tenant. Unmatched pins never get invented coordinates.
"""
import json, re, sys, unicodedata, math, csv
from collections import defaultdict, Counter
from pathlib import Path
from urllib.parse import urlencode, urlparse, parse_qs

root = Path(__file__).resolve().parents[2]
work = Path(sys.argv[1])
def read(name): return json.loads((work / (name+'.json')).read_text())
def norm(s):
    s = unicodedata.normalize("NFD", s.lower().replace("đ","d"))
    s = ''.join(v for v in s if unicodedata.category(v) != 'Mn')
    return ' '.join(re.sub('[^a-z0-9]+',' ',s).split())
def addr(s):
    s=norm(re.sub(r'\([^)]*\)|\b23\d{3}\b',' ',s))
    s=re.sub(r'\b(ul|ulica|hrvatska|croatia)\b','',s).replace('a g matosa','antuna gustava matosa')
    s=re.sub(r'(\d+) ([a-z])\b',r'\1\2',s)
    return ' '.join(s.split())
def dist(a,b):
    if not a or not b: return 9999999
    return round(math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*79830))
def pos(r):
    a=r.get('lat'); b=r.get('lng',r.get('lon'))
    if a and b and 43.55 < a < 45 and 14.4 < b < 16.3: return [round(a,7),round(b,7)]
def datafile(name):
    return json.loads((root / ('src/data/'+name+'.json')).read_text())
streets=defaultdict(list)
for name,a,b in read('dgu.checked'): streets[addr(name)].append([a,b])
def lookup(address):
    a=addr(address)
    for k in (a,a+' zadar'):
        if len(streets.get(k,[]))==1: return streets[k][0]
def extract(path):
    for line in (root/path).read_text().splitlines():
        if not line.startswith("  { id: '"):continue
        row=dict(re.findall(r"(\w+): '([^']*)'",line))
        row.update({k:float(v) for k,v in re.findall(r"(lat|lng): (\d+\.\d+)",line)})
        yield row
osm=read('osm')['elements']
pois=defaultdict(list)
for p in osm:
    xy=pos(p.get('center',p)); t=p['tags']
    if not xy: continue
    kind=t.get('amenity',t.get('natural','shop'))
    if 'shop' in t: kind='shop'
    pois[kind].append((xy,norm(' '.join(t.get(k,'') for k in ['name','brand','operator','alt_name'])),str(p['type'])+'/'+str(p['id'])))
groups={'gas':['fuel'],'nauticalGas':['fuel'],'parking':['parking'],'pharmacy':['pharmacy'],'restaurants':['restaurant','fast_food'],'cafes':['cafe','bar'],'shops':['shop'],'medicine':['hospital','doctors','clinic','dentist'],'ev':['charging_station'],'beach':['beach']}
records=[]
for v in extract('src/data/mockData.ts'):
    if v.get('category') in groups:records.append(v)
for v in read('pending_places'):
    records.append(dict(v, id='ap_'+v['id'], name=v['proposed_name'],address=v['proposed_address']))
for v in read('health_places'):records.append(dict(v,id='hp-'+v['id'],category='medicine'))
for v in read('ev_chargers'):records.append(dict(v,category='ev'))
for v in read('quest_checkpoints'):records.append(dict(v,category='quest',name='Quest '+str(v['order_num'])))
for v in extract('src/pages/Place.tsx'):records.append(dict(v,name=v['hr'],category='beach'))
for v in extract('src/pages/Znamenitosti.tsx'):records.append(dict(v,name=v['hr'],category='sight'))
for v in datafile('events/calendar'):
    if v.get('coords'): records.append(dict(id='evt-'+v['id'],name=v['venue'],url=v['url'],category='event',lat=v['coords'][0],lng=v['coords'][1]))
locs=datafile('sunday/locations')
sunday={v['businessId']:v for v in locs.values()}
aliases={k:v['businessId'] for v in locs.values() for k in v['aliases']}
records.extend(dict(v,category='shops',id=k) for k,v in sunday.items() if not any(r['id']==k for r in records))
external={'ph1':[44.1088511,15.2387973],'ph2':[44.1142813,15.2280422],'ph3':[44.1135669,15.2266192],'ph4':[44.1286723,15.2307562],'ph5':[44.1386815,15.2416121]}
ev={v['id']:v for v in datafile('ev-locations')}
gas={v['id']:v for v in datafile('gas-locations')}
extra={v['id']:v for v in datafile('sunday/verified-pins')+datafile('health-points')}
lunches={p['slug']:p for p in datafile('guides/lunchPoints')}
lunch_ids={'rs57':'batak','rs58':'capo'}
walk=datafile('walk')
sights={'morske-orgulje':146457741,'pozdrav-suncu':8477184,'rimski-forum':363120334,'sv-donat':146453816,'sv-stosija':146453824,'zlato-srebro':3839987919,'kopnena-vrata':363196465}
historic={p['id']:p for p in read('quests-osm')['elements']}
verified={}
report=[]
for original in records:
    rid=original['id']
    sid=aliases.get(rid,rid)
    row=sunday.get(sid,original)
    cat=original['category']
    name=row.get('name') or ''
    address=row.get('address') or ''
    if rid=='ph5': address='Put Vrela 2, Zadar'
    if rid=='ph10': address='Ulica Matije Gupca 2A, Zadar'
    dgu=lookup(address)
    xy=pos(row)
    old=pos(original)
    alt=external.get(rid)
    evidence=row.get('locationEvidence','')
    target=None; mode='address' if address else 'review'; attribution=None
    tokens={word for word in norm(name).split() if len(word)>=3} - set('ulica put svetog park centar shopping gradska opca bolnica odjel medicinska pomoc trgovina marina shop hrvatske branimira starcevica cafe caffe restoran restaurant ljekarna ljekarne pharmacy zadar caffe bar zupanija benzinska grill hrvatska poliklinika konoba pizzeria luka doktor doktorica ordinacija dentalne medicine dr med spec medicine stomatoloska dentalna'.split())
    if not cat in ('ev','quest','event','sight','beach'):
        matches=[]
        for kind in groups.get(cat,[]):
            for point,label,ref in pois[kind]:
                if not dgu or not tokens.intersection(label.split()): continue
                distance=dist(point,dgu or xy)
                if distance <= 135: matches.append((distance,point,ref))
        if matches:
            _, target, attribution=min(matches);mode='osm'
    if sid in extra and extra[sid]['address']==address:
        target=pos(extra[sid]);mode=extra[sid]['kind'];attribution=extra[sid]['source'].replace('https://www.openstreetmap.org/','')
    elif rid in gas and gas[rid]['address']==address:
        address=gas[rid]['displayAddress']
        target=pos(gas[rid]);mode='gas-source';attribution=gas[rid]['source'];name=gas[rid]['name']
    elif rid in ('pk1','pk3'):
        c=next(p for p in osm if p['id']==(140487702 if rid=='pk1' else 1542869350))
        target=pos(c['center']);mode='osm';attribution=c['type']+'/'+str(c['id'])
    elif rid in ev and ev[rid]['address']==address:
        address=ev[rid]['displayAddress']
        target=pos(ev[rid]); mode='ev-source'; attribution=ev[rid]['source']
    elif cat=='sight' and rid in sights:
        c=historic[sights[rid]]
        target=pos(c.get('center',c));mode='osm';attribution=c['type']+'/'+str(c['id'])
    elif cat=='quest' and rid in walk and walk[rid]['before']==old:
        target=pos(walk[rid]);mode='walk';name=walk[rid]['name'];attribution=walk[rid]['source']
    elif rid in lunch_ids and lunches[lunch_ids[rid]]['address']==address:
        lunch=lunches[lunch_ids[rid]]
        target=pos(lunch)
        mode='official' if lunch['kind']=='venue' else 'address-point'
        attribution=lunch['source']
    elif alt:
        target=alt;mode='pharmacy'
    elif evidence in ('official','centre') and xy:
        target=xy;mode=evidence
    elif target is None and dgu and evidence in ('matched','directory','address') and (not xy or dist(xy,dgu)<170):
        target=dgu;mode='address-point'
    elif target is None and dgu and ((cat=='pharmacy') or (cat not in ('medicine','shops') and dist(dgu,xy)<105)):
        target=dgu;mode='address-point'
    elif cat in ('ev','beach') and xy:
        nearest=sorted((dist(xy,point),ref) for kind in groups[cat] for point,label,ref in pois[kind])
        if nearest and nearest[0][0] <= (50 if cat=='ev' else 185):
            target=xy;mode='osm';attribution=nearest[0][1]
    elif cat=='event' and xy:
        target=xy;mode=cat
    if mode=='address' and dgu and cat in ('gas','restaurants','cafes') and (not xy or dist(dgu,xy)<150):
        target=dgu;mode='address-point'
    if mode=='address' and (not re.search(r'\d',address) and len(norm(address).split())<2):mode='search-only' if cat=='medicine' else 'review'
    if mode=='review' and cat=='beach':
        town='Petrčane' if rid.startswith('petrcane') else 'Bibinje' if re.search('bibinje|lipauska|ruzica|branimirova',rid) else 'Sukošan' if re.search('sukosan|childrens|mulic|jaz',rid) else 'Zadar'
        address=town+', Hrvatska';mode='search-only'
    if rid in ('sh50','sh51','pk2') or (cat=='ev' and rid[:8] in {'97676372','3d528e44','51398918','6ab107fd','3ab912ad','64c0ae6e'}) or (cat=='ev' and 'moon' in name.lower() and 'put nina' in address.lower()):
        target=None;mode='disabled'
    if target and cat not in ('event','quest') and rid not in aliases:
        verified[rid]=[mode,*target,attribution,addr(address)]
    destination=','.join(map(str,target)) if target else (name+', '+address if mode in ('address','search-only') else '')
    if destination:
        route=target and cat not in ('sight','quest','nauticalGas','medicine','event') and rid!='gs23'
        key='destination' if route else 'query'
        link='https://www.google.com/maps/'+('dir/' if route else 'search/')+'?'+urlencode({'api':1,key:destination})
        assert parse_qs(urlparse(link).query)[key]==[destination] and len(link)<=2048
    else:link=''
    if mode=='pharmacy': attribution='https://ljekarna-zadar.hr/lokacije/'
    if mode=='address-point' and not attribution: attribution='https://geoportal.dgu.hr/cms/podaci-i-servisi/'
    if mode=='event': attribution=original.get('url')
    report.append(dict(id=rid,group=cat,name=name,address=address,mode=mode,old=old,ref=target,distance=dist(old,target or dgu) if old and (target or dgu) else None,alias=aliases.get(rid),link=link,source=('https://www.openstreetmap.org/'+attribution if mode=='osm' else attribution or row.get('locationUrl'))))
(work/'review.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
if '--write' in sys.argv:
    (root/'src/lib/locations/points.json').write_text('{\n'+',\n'.join('  '+json.dumps(k)+': '+json.dumps(verified[k],ensure_ascii=False) for k in sorted(verified))+'\n}\n')
headers=read('maps-status') if (work/'maps-status.json').exists() else {}
for r in report: r['http']=headers.get(r['link'])
with (work/'review.csv').open('w',encoding='utf-8-sig',newline='') as csv_out:
    fields=['id','group','name','address','mode','old','ref','distance','alias','source','link','http']
    writer=csv.DictWriter(csv_out,fieldnames=fields,delimiter=';')
    writer.writeheader()
    for r in report:
        writer.writerow({k:("'"+v if isinstance(v,str) and v.lstrip().startswith(('=','@','+','-')) else v) for k,v in r.items()})
print(len(report),'entries',len(verified),'independent pins',sum(r['distance'] is not None and r['distance']>200 for r in report),'over 200m',sum(bool(r['link']) for r in report),'valid routes')
for group in sorted({r['group'] for r in report}):
    print(group,dict(Counter(r['mode'] for r in report if r['group']==group)))
print('Sunday missing',[(r['name'],r['address']) for r in report if r['id'] in sunday and not r['ref']])
