"""OSM XML + Terrarium DEM -> src/map/data/{human,nature}.json (Pillow 필요)
python scripts/map/build.py
좌표: 원점 기준 미터. +x 동쪽, +z 남쪽."""
import json, math
from pathlib import Path
from xml.etree import ElementTree as ET
from PIL import Image

RAW = Path('.preview/geo'); OUT = Path('src/map/data')
CAMPUS = {
    'human': dict(src='osm-full.xml', origin=[126.9265, 37.58275], center=[126.9230, 37.5802], half=560, site='462886441'),
    'nature': dict(src='yongin-osm.xml', origin=[127.1870, 37.2215], center=[127.1872, 37.2210], half=680, site='778037269'),
}
images = {}
def pixel(px, py):
    key = (px // 256, py // 256)
    if key not in images: images[key] = Image.open(RAW / f'dem-{key[0]}-{key[1]}.png').convert('RGB')
    r, g, b = images[key].getpixel((px % 256, py % 256)); return r * 256 + g + b / 256 - 32768
def elevation(lon, lat):
    x = (lon + 180) / 360 * 8192 * 256 - .5; y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * 8192 * 256 - .5
    ix, iy = math.floor(x), math.floor(y); fx, fy = x - ix, y - iy
    return (pixel(ix, iy) * (1 - fx) + pixel(ix + 1, iy) * fx) * (1 - fy) + (pixel(ix, iy + 1) * (1 - fx) + pixel(ix + 1, iy + 1) * fx) * fy
def tags(e): return {t.get('k'): t.get('v') for t in e.findall('tag')}
def number(v):
    try: return float(v.replace('m', '').strip())
    except (AttributeError, ValueError): return None

for key, c in CAMPUS.items():
    root = ET.parse(RAW / c['src']).getroot(); lon0, lat0 = c['origin']; k = 111320 * math.cos(math.radians(lat0))
    xy = lambda p: [round((p[0] - lon0) * k, 1), round(-(p[1] - lat0) * 111320, 1)]
    cx, cz = xy(c['center']); h = c['half']; box = [cx - h, cz - h, cx + h, cz + h]
    inside = lambda p: box[0] <= p[0] <= box[2] and box[1] <= p[1] <= box[3]
    nodes = {n.get('id'): xy((float(n.get('lon')), float(n.get('lat')))) for n in root.findall('node')}
    ways = {w.get('id'): (tags(w), [nodes[n.get('ref')] for n in w.findall('nd') if n.get('ref') in nodes]) for w in root.findall('way')}
    for r in root.findall('relation'):  # multipolygon 외곽선도 건물·녹지로
        t = tags(r)
        if t.get('type') != 'multipolygon': continue
        for m in r.findall('member'):
            if m.get('role') == 'outer' and m.get('ref') in ways and not any(q in ways[m.get('ref')][0] for q in ('building', 'natural', 'landuse', 'leisure')):
                ways[m.get('ref')] = ({**ways[m.get('ref')][0], **t}, ways[m.get('ref')][1])
    buildings, roads, areas, site = [], [], [], None
    for wid, (t, p) in ways.items():
        if len(p) < 2: continue
        closed = len(p) > 3 and p[0] == p[-1]; mid = [sum(q[i] for q in p) / len(p) for i in (0, 1)]
        if wid == c['site']: site = p[:-1]
        if 'building' in t and closed:
            if not inside(mid): continue
            height = number(t.get('height')); levels = number(t.get('building:levels'))
            buildings.append({'id': wid, 'p': p[:-1], **({'h': height or levels * 3} if height or levels else {})})
        elif 'highway' in t:
            if t.get('tunnel') == 'yes': continue
            part = []
            for q in p + [None]:
                if q and inside(q): part.append(q)
                else:
                    if len(part) > 1: roads.append({'k': t['highway'], 'p': part})
                    part = []
        elif closed:
            kind = t.get('leisure') or t.get('natural') or t.get('landuse') or t.get('amenity')
            if kind in ('pitch', 'track', 'park', 'garden', 'wood', 'forest', 'scrub', 'grass', 'grassland', 'water', 'parking', 'farmland', 'allotments', 'playground') and any(map(inside, p)):
                areas.append({'k': 'wood' if kind == 'forest' else kind, **({'s': t['sport']} if 'sport' in t else {}), 'p': p[:-1]})
    size = round(2 * h / 10) + 1; back = lambda x, z: (x / k + lon0, -z / 111320 + lat0)
    heights = [round(elevation(*back(box[0] + i * 2 * h / (size - 1), box[1] + j * 2 * h / (size - 1))), 1) for j in range(size) for i in range(size)]
    data = {'origin': c['origin'], 'box': [round(v, 1) for v in box], 'site': site, 'terrain': {'size': size, 'heights': heights}, 'buildings': buildings, 'roads': roads, 'areas': areas}
    OUT.mkdir(parents=True, exist_ok=True); target = OUT / f'{key}.json'
    target.write_text(json.dumps(data, separators=(',', ':')), encoding='utf8')
    from collections import Counter
    print(key, target.stat().st_size // 1024, 'KB', len(buildings), 'buildings', len(roads), 'roads', min(heights), max(heights), dict(Counter(a['k'] for a in areas)), 'box', data['box'])
