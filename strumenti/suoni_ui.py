"""Luoghi dei suoni di Padova: public/sound/places.json e portraits.json, da OpenStreetMap (ODbL).
Campane alle ore, bar e plateatici, porte dei negozi, l'acqua del canale. Uso: python3 strumenti/suoni_ui.py"""
import json, os, sys
import shapely
sys.dont_write_bytecode = True
import citta as C

FUORI = os.path.join(C.QUI, '..', 'public', 'sound')
IN = shapely.box(-1024, -1792, 1792, 1024)
q = lambda *v: [round(a, 1) for a in v]


def punti(f):
    l = [p for t, p in C.NTAG.values() if f(t)]
    for t, p, n in C.WAY.values():
        if f(t) and len(p) > 3: c = shapely.Polygon(p).centroid; l.append((c.x, c.y))
    return sorted({(round(x, 1), round(z, 1)) for x, z in l if IN.contains(shapely.Point(x, z))})


def fuori_casa(x, z, m=1.2):
    """Il punto sulla soglia: appena fuori dal muro piu' vicino."""
    p = shapely.Point(x, z)
    for k in C.ALB.query(p):
        g = C.PIENI[k]
        if g.contains(p):
            e = g.exterior; a = e.interpolate(e.project(p)); d = max(a.distance(p), .1); return a.x + (a.x - x) / d * m, a.y + (a.y - z) / d * m
    return x, z


def main():
    bar = punti(lambda t: t.get('amenity') in ('bar', 'pub', 'cafe')); cibo = punti(lambda t: t.get('amenity') in ('restaurant', 'ice_cream') or t.get('outdoor_seating') == 'yes')
    negozi = punti(lambda t: 'shop' in t); notte = punti(lambda t: t.get('amenity') == 'nightclub')
    canale = C.anelli(C.REL[10832473]); riva = canale.simplify(1).exterior
    acqua = [q(p.x, p.y) for p in (riva.interpolate(d) for d in range(0, int(riva.length), 12))] + [q(p.x, p.y) for p in (shapely.Polygon(canale.interiors[0]).exterior.interpolate(d) for d in range(0, int(shapely.Polygon(canale.interiors[0]).length), 12))] if canale.interiors else []
    for t, p, n in C.WAY.values():
        if t.get('waterway') in ('canal', 'river') and t.get('tunnel') not in ('yes', 'culvert') and len(p) > 1:
            l = shapely.LineString(p); acqua += [q(a.x, a.y) for a in (l.interpolate(d) for d in range(0, int(l.length), 15)) if IN.contains(a)]
    # campanili: x, z, altezza del suono
    torri = [[430, -318, .84, 0], [305, 290, .75, 0], [26, -285, 1.12, 0], [-309, -207, 1.19, 0], [-34, -668, 1.0, 0], [351, -699, .94, 0]]
    json.dump({'pubs': [q(*p) for p in bar], 'stations': [], 'weirs': [], 'water': acqua, 'towers': torri, 'markets': []}, open(FUORI + '/places.json', 'w'), separators=(',', ':'))
    porte = [q(*fuori_casa(*p)) + [1] for p in negozi]; vicoli = [q(*fuori_casa(*p, 1.5)) + [k % 3] for k, p in enumerate(cibo)]
    json.dump({'doors': porte, 'clubs': [q(*fuori_casa(*p)) for p in notte], 'terraces': [q(*fuori_casa(*p, 2.5)) for p in cibo + bar[::2]], 'lanes': vicoli[::2], 'motorway': [], 'over': [],
               'spots': [['organ', 390, -335, 6], ['organ', 280, 240, 6]], 'pitches': [['guitar', 262, -336], ['fiddle', -30, -352], ['guitar', 8, -640], ['sax', -40, -930]]}, open(FUORI + '/portraits.json', 'w'), separators=(',', ':'))
    print('bar', len(bar), 'locali', len(cibo), 'negozi', len(negozi), 'acqua', len(acqua))


if __name__ == '__main__': main()
