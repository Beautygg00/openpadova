import json,math
LON0,LAT0=11.876,45.3985
_p=math.radians(LAT0);KX=111412.84*math.cos(_p)-93.5*math.cos(3*_p);KZ=111132.92-559.82*math.cos(2*_p)+1.175*math.cos(4*_p)
E={}
for f in ['osm','osm_full']:
    for e in json.load(open(f''+__import__('os').path.dirname(__file__)+f'/dati/{f}.json'))['elements']:
        k=(e['type'],e['id'])
        if k not in E or len(e.get('tags',{}))>=len(E[k].get('tags',{})):E[k]=e
NODE={i:((e['lon']-LON0)*KX,-(e['lat']-LAT0)*KZ) for (t,i),e in E.items() if t=='node'}
WAY={i:(e.get('tags',{}),[NODE[k] for k in e['nodes'] if k in NODE],e['nodes']) for (t,i),e in E.items() if t=='way'}
REL={i:e for (t,i),e in E.items() if t=='relation'}
NTAG={i:(e['tags'],NODE[i]) for (t,i),e in E.items() if t=='node' and e.get('tags')}
# le vie e le case che mancano ai bordi (strumenti/bordo.py): nodi e vie nuove hanno numeri negativi
_b=__import__('os').path.dirname(__file__)+'/dati/bordo.json'
if __import__('os').path.exists(_b) and not __import__('os').environ.get('SENZA_BORDO'):
    _b=json.load(open(_b));NODE.update({int(i):tuple(p) for i,p in _b['nodi'].items()});_k=-1
    for _t,_n in _b['vie']: WAY[_k]=(_t,[NODE[i] for i in _n],_n);_k-=1
    for _i,_t,_p in _b['case']: WAY[_i if _i not in WAY else _k]=(_t,[tuple(q) for q in _p],[0]*len(_p));_k-=1
    for _t,_p in _b['aree']: WAY[_k]=(_t,[tuple(q) for q in _p],[0]*len(_p));_k-=1
