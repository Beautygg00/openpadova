"""Carta del gioco (mappa in basso e mappa grande): public/journey/map.bin, relief.webp, done.json.
Usa i dati e gli edifici di citta.py, che viene solo importato. Uso: python3 strumenti/mappa_ui.py"""
import json, os, sys
import numpy as np, shapely
from PIL import Image, ImageDraw, ImageFilter
from shapely.ops import unary_union, linemerge
sys.dont_write_bytecode = True
import citta as C

FUORI = os.path.join(C.QUI, '..', 'public', 'journey')
CARTA = [-1280, -2048, 3328, 3328]                      # x0 z0 larghezza altezza, metri
ORDINE = ['works', 'park', 'wood', 'pitch', 'square', 'water', 'house']
QUADRO = shapely.box(CARTA[0], CARTA[1], CARTA[0] + CARTA[2], CARTA[1] + CARTA[3])


def areali(f):
    g = [C.poly(p) for t, p, n in C.WAY.values() if n and n[0] == n[-1] and f(t)]
    g += [C.anelli(e) for e in C.REL.values() if f(e.get('tags', {})) and e.get('tags', {}).get('type') == 'multipolygon']
    return unary_union([q for q in g if q is not None and not q.is_empty]).intersection(QUADRO)


def poligoni(g, liscio=.4, minimo=6):
    g = g.simplify(liscio)
    return [q for q in shapely.get_parts(g) if q.geom_type == 'Polygon' and q.area > minimo]


class Tratti:
    """Punti in mezzi metri, ciascuno come passo dal precedente lungo tutta la lista."""
    def __init__(s): s.passi, s.n, s.x, s.z = [], [], 0, 0
    def anello(s, punti):
        q = [(round(x * 2), round(z * 2)) for x, z in punti]
        for x, z in q: s.passi += [x - s.x, z - s.z]; s.x, s.z = x, z
        s.n.append(len(q))
    def vettori(s, nome):
        a = np.array(s.passi, np.int32)
        return {nome: a.astype(np.int16) if not a.size or abs(a).max() < 32767 else a, nome + '_n': np.array(s.n, np.uint16)}


def forme(nome, parti):
    t, p = Tratti(), []
    for g in sorted(parti, key=lambda g: (g.centroid.x // 256, g.centroid.y // 256)):
        t.anello(list(g.exterior.coords)[:-1])
        for b in g.interiors: t.anello(list(b.coords)[:-1])
        p.append(1 + len(g.interiors))
    return {**t.vettori(nome), nome + '_p': np.array(p, np.uint16)}


def linee(nome, f):
    l = [shapely.LineString(p) for t, p, n in C.WAY.values() if len(p) > 1 and f(t)]
    t, g = Tratti(), unary_union(l).intersection(QUADRO) if l else shapely.LineString()
    if not g.is_empty:
        g = linemerge(g) if g.geom_type != 'LineString' else g
        for q in C.linee(g.simplify(.6)): t.anello(q.coords)
    print(nome, len(t.n)); return t.vettori(nome)


def rilievo(lato=1280):
    """Padova è piana: al posto dei monti la carta porta l'ombra leggera delle case. Grigio medio = niente."""
    k, S = lato / CARTA[2], 2; img = Image.new('L', (lato * S, lato * S), 0); d = ImageDraw.Draw(img)
    P = lambda c: [((x - CARTA[0]) * k * S, (z - CARTA[1]) * k * S) for x, z in c]
    for i, t, g in C.ED:
        h = min(255, int(C.altezza(i, t, g) * 5)); d.polygon(P(g.exterior.coords), fill=h)
        for b in g.interiors: d.polygon(P(b.coords), fill=0)
    h = np.asarray(img.resize((lato, lato), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.1)), float)
    gx, gz = np.gradient(h, axis=1), np.gradient(h, axis=0); luce = np.clip(-(gx + gz) * -1.1, -70, 60)
    largo = np.asarray(Image.fromarray(h.astype(np.uint8)).filter(ImageFilter.GaussianBlur(9)), float)
    return Image.fromarray(np.clip(134 + luce - largo * .16, 0, 255).astype(np.uint8)).convert('RGB')


def main():
    case = unary_union([g.buffer(0) for g in C.PIENI])
    acqua = areali(lambda t: t.get('natural') == 'water' or t.get('waterway') == 'riverbank')
    canale = C.anelli(C.REL[10832473]); acqua = unary_union([acqua, canale])
    prato = C.poly(C.WAY[37719894][1])
    strati = {
        'works': areali(lambda t: t.get('landuse') in ('industrial', 'commercial', 'railway') or t.get('amenity') in ('hospital', 'university', 'school')),
        'park': areali(lambda t: t.get('leisure') in ('park', 'garden', 'dog_park') or t.get('landuse') in ('grass', 'village_green', 'meadow', 'cemetery', 'flowerbed')),
        'wood': areali(lambda t: t.get('natural') in ('wood', 'scrub') or t.get('landuse') == 'forest'),
        'pitch': areali(lambda t: t.get('leisure') == 'pitch'),
        'square': unary_union([prato.difference(acqua), areali(lambda t: t.get('place') == 'square' or t.get('highway') in ('pedestrian', 'footway') and t.get('area') == 'yes')]),
        'water': acqua, 'house': case}
    # la piazza sta sopra il verde nella carta: l'isola e i prati restano verdi
    strati['square'] = strati['square'].difference(strati['park'])
    arr = {}
    for n in ORDINE: q = poligoni(strati[n]); print(n, len(q)); arr.update(forme(n, q))
    arr.update(linee('rail', lambda t: t.get('railway') == 'rail' and t.get('tunnel') != 'yes'))
    arr.update(linee('burn', lambda t: t.get('waterway') in ('river', 'canal', 'stream', 'ditch') and t.get('tunnel') not in ('yes', 'culvert')))
    arr.update(linee('subway', lambda t: t.get('railway') == 'tram'))      # la linea del tram
    fatte = [[int(i), int(j)] for i in range(C.I0, C.I1 + 1) for j in range(C.J0, C.J1 + 1)]
    C.pacco(os.path.join(FUORI, 'map.bin'), {'box': CARTA, 'order': ORDINE, 'built': fatte}, arr)
    r = rilievo(); r.save(os.path.join(FUORI, 'relief.webp'), quality=82, method=6); r.resize((640, 640), Image.LANCZOS).save(os.path.join(FUORI, 'relief.s.webp'), quality=80, method=6)
    json.dump({'box': CARTA, 'done': 0, 'of': 0, 'at': []}, open(os.path.join(FUORI, 'done.json'), 'w'))
    print({f: os.path.getsize(os.path.join(FUORI, f)) for f in ('map.bin', 'relief.webp', 'relief.s.webp')})


if __name__ == '__main__': main()
