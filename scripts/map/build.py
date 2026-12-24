"""OSM XML + 고도 두 벌(Terrarium, Copernicus GLO-30) -> src/map/data/{human,nature}.json
pip install pillow numpy opencv-python && python scripts/map/build.py
좌표: 원점 기준 미터. +x 동쪽, +z 남쪽."""
import json, math
from pathlib import Path
from xml.etree import ElementTree as ET
import cv2
import numpy as np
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
glo = {}
def copernicus(lon, lat):
    e = int(lon)
    if e not in glo: glo[e] = cv2.imread(f'.preview/dem/Copernicus_DSM_COG_10_N37_00_E{e}_00_DEM.tif', cv2.IMREAD_UNCHANGED)
    return float(cv2.getRectSubPix(glo[e], (1, 1), ((lon - e) * 3600 - .5, (38 - lat) * 3600 - .5))[0, 0])

STEP = 4; DEBUG = '--shade' in __import__('sys').argv
WIDTH = dict(trunk=16, trunk_link=8, primary=15, secondary=12, tertiary=10, residential=6, unclassified=6, service=5.5, pedestrian=5, living_street=5, footway=2.4, steps=2.4, path=1.6, track=2.6, cycleway=2.4)
def ease(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)
def fill(ring, box, n):
    """윤곽까지의 거리(안쪽은 0 이하), 미터"""
    m = np.zeros((n, n), np.uint8); cv2.fillPoly(m, [np.round((np.array(ring) - box[:2]) / STEP * 16).astype(np.int32)], 1, shift=4)
    return cv2.distanceTransform(1 - m, cv2.DIST_L2, 5) * STEP - m * .01
def terrain(box, back, buildings, roads, areas, skip):
    """높이 자료에는 건물과 나무 높이가 섞여 있다. 건물 자리는 둘레 값으로 메우고, 길은 옆으로 평평하게, 터는 고르게 다듬는다."""
    span = box[2] - box[0]; c = round(span / 10) + 1; n = round(span / STEP) + 1
    raw = np.array([[(lambda p: elevation(*p) * .55 + copernicus(*p) * .45)(back(box[0] + i * 10, box[1] + j * 10)) for i in range(c)] for j in range(c)], np.float32)
    trust = np.ones((c, c), np.float32)
    for b in buildings:
        m = np.zeros((c * 4, c * 4), np.uint8); cv2.fillPoly(m, [np.round((np.array(b['p']) - box[:2]) / 10 * 4 + 1.5).astype(np.int32)], 1)
        trust -= cv2.resize(m.astype(np.float32), (c, c), interpolation=cv2.INTER_AREA)
    trust = np.clip(cv2.GaussianBlur(trust, (3, 3), 0), .04, 1) ** 2
    blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
    low = raw - np.clip(1 - trust, 0, 1) * 1.5  # 건물 위에서 잰 값은 조금 높다
    smooth = blur(low * trust, 1.1) / blur(trust, 1.1)
    g = np.arange(n, dtype=np.float32) * STEP / 10; H = cv2.remap(smooth, *np.meshgrid(g, g), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    H = blur(H, 1.2)
    at = lambda p: float(H[min(n - 1, max(0, round((p[1] - box[1]) / STEP))), min(n - 1, max(0, round((p[0] - box[0]) / STEP)))])
    tracks = [np.array(a['p'], np.float32) for a in areas if a['k'] == 'track']; pads = []
    for a in areas:
        if a['k'] not in ('track', 'pitch', 'water', 'parking'): continue
        mid = tuple(map(float, np.mean(a['p'], 0)))
        if a['k'] != 'track' and any(cv2.pointPolygonTest(t, mid, False) > 0 for t in tracks): continue
        if skip is not None and cv2.pointPolygonTest(np.array(skip, np.float32), mid, False) > 0: continue
        d = fill(a['p'], box, n); inside = d <= 0
        if inside.sum() < 3: continue
        jj, ii = np.nonzero(inside); v = H[inside]
        if a['k'] == 'parking':  # 주차장은 5%까지 기울 수 있다
            A = np.c_[ii * STEP - ii.mean() * STEP, jj * STEP - jj.mean() * STEP, np.ones(len(ii))]; (sx, sz, y), *_ = np.linalg.lstsq(A, v, rcond=None); k = min(1, .05 / max(1e-6, math.hypot(sx, sz)))
            J, I = np.mgrid[0:n, 0:n]; plane = y + (I - ii.mean()) * STEP * sx * k + (J - jj.mean()) * STEP * sz * k
        else: plane = np.full((n, n), np.percentile(v, 5) if a['k'] == 'water' else v.mean(), np.float32)
        t = ease(1 - d / (7 if a['k'] == 'parking' else 11)); pads.append((d <= 0, plane)); H = H + (plane - H) * t
    # 길: 같은 점을 나누는 길끼리 이어서 앞뒤로 고른다
    ids, pts, near, half, hold = {}, [], [], [], []
    def node(p, w):
        key = (round(p[0], 1), round(p[1], 1))
        if key not in ids: ids[key] = len(pts); pts.append(p); near.append(set()); half.append(w / 2); hold.append(.12)
        i = ids[key]; half[i] = max(half[i], w / 2); hold[i] = min(hold[i], .02 if w >= 5 else .12); return i
    for r in roads:
        if r['k'] in ('path', 'track'): continue  # 산길은 땅을 따라간다
        w = WIDTH.get(r['k'], 3); last = node(r['p'][0], w)
        for a, b in zip(r['p'], r['p'][1:]):
            m = max(1, round(math.dist(a, b) / 4))
            for q in range(1, m + 1):
                i = node(b if q == m else [a[0] + (b[0] - a[0]) * q / m, a[1] + (b[1] - a[1]) * q / m], w)
                if i != last: near[i].add(last); near[last].add(i)
                last = i
    first = np.array([at(p) for p in pts]); y = first.copy(); link = np.array([(i, j) for i, s in enumerate(near) for j in s])
    hold = np.array(hold); count = np.maximum(1, np.bincount(link[:, 0], minlength=len(pts)))
    for _ in range(260): y = np.bincount(link[:, 0], y[link[:, 1]], len(pts)) / count * (1 - hold) + first * hold
    edge = np.full((n, n), 1e9); total = np.zeros((n, n)); weight = np.zeros((n, n))
    for p, v, w in zip(pts, y, half):
        reach = w + 11; i0, i1 = [int(np.clip((p[0] + s * reach - box[0]) / STEP, 0, n - 1)) for s in (-1, 1)]; j0, j1 = [int(np.clip((p[1] + s * reach - box[1]) / STEP, 0, n - 1)) for s in (-1, 1)]
        J, I = np.mgrid[j0:j1 + 1, i0:i1 + 1]; d = np.hypot(I * STEP + box[0] - p[0], J * STEP + box[1] - p[1]); k = np.exp(-(d / 3.2) ** 2) + 1e-6 * (d < reach); s = np.s_[j0:j1 + 1, i0:i1 + 1]
        edge[s] = np.minimum(edge[s], d - w); total[s] += k * v; weight[s] += k
    t = ease(1 - (edge - 2) / 7); H = H + (np.where(weight > 0, total / np.maximum(weight, 1e-12), H) - H) * t
    for inside, plane in pads: H = np.where(inside & (edge > 1.5), plane, H)
    if DEBUG: cv2.imwrite(f'.preview/dem/{round(box[0])}.png', np.clip(127 + 90 * (np.roll(H, 1, 1) - H + np.roll(H, 1, 0) - H) / 2, 0, 255).astype(np.uint8).repeat(3, 0).repeat(3, 1))
    return H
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
    marks = {'cross': [], 'signal': [], 'bus': []}
    for nd in root.findall('node'):
        t = tags(nd); p = nodes[nd.get('id')]; what = t.get('highway')
        if not inside(p): continue
        if what == 'crossing': marks['cross'].append(p + [int(t.get('crossing') == 'traffic_signals')])
        if what == 'traffic_signals': marks['signal'].append(p)
        if what == 'bus_stop': marks['bus'].append(p + [t.get('name', '')])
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
                    if len(part) > 1: roads.append({'k': t['highway'], 'p': part, **({'one': 1} if t.get('oneway') == 'yes' else {})})
                    part = []
        elif closed:
            kind = t.get('leisure') or t.get('natural') or t.get('landuse') or t.get('amenity')
            if kind in ('pitch', 'track', 'park', 'garden', 'wood', 'forest', 'scrub', 'grass', 'grassland', 'water', 'parking', 'farmland', 'allotments', 'playground') and any(map(inside, p)):
                areas.append({'k': 'wood' if kind == 'forest' else kind, **({'s': t['sport']} if 'sport' in t else {}), 'p': p[:-1]})
    more = RAW / f'more-{key}.json'  # 원본 지도에 빠진 주변 건물
    if more.exists():
        known = [np.array(b['p'], np.float32) for b in buildings]; hit = lambda ring, p: cv2.pointPolygonTest(ring, (float(p[0]), float(p[1])), True) > -1.5
        campus = np.array(site, np.float32); streets = [(np.array(r['p']), 3.2 if r['k'] in ('residential', 'service', 'unclassified', 'living_street') else 6) for r in roads if r['k'] not in ('footway', 'path', 'steps', 'track')]
        def crosses(p):
            for line, w in streets:
                for a, b in zip(line, line[1:]):
                    v = b - a; t = np.clip(((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1]) / (v @ v or 1), 0, 1)
                    if np.hypot(*(a + v * t - p)) < w: return True
            return False
        for n, ring in enumerate(json.loads(more.read_text())):
            p = [xy(q) for q in ring[:-1]]; mid = [sum(q[i] for q in p) / len(p) for i in (0, 1)]; mine = np.array(p, np.float32)
            if not inside(mid) or cv2.contourArea(mine) < 25 or hit(campus, mid) or crosses(mid): continue
            if any(abs(b[0][0] - mid[0]) < 160 and abs(b[0][1] - mid[1]) < 160 and (any(hit(b, q) for q in p + [mid]) or any(hit(mine, q) for q in b)) for b in known): continue
            buildings.append({'id': f'e{n}', 'p': p})
    back = lambda x, z: (x / k + lon0, -z / 111320 + lat0); mcc = next((b['p'] for b in buildings if b['id'] == '1127358152'), None)
    H = terrain(box, back, buildings, roads, areas, mcc); grid = np.round(H * 20).astype(int); size = len(grid)
    heights = np.diff(grid.ravel(), prepend=0).tolist()  # 5cm 단위, 앞 칸과의 차이
    data = {'origin': c['origin'], 'box': [round(v, 1) for v in box], 'site': site, 'terrain': {'size': size, 'step': STEP, 'delta': heights}, 'marks': marks, 'buildings': buildings, 'roads': roads, 'areas': areas}
    OUT.mkdir(parents=True, exist_ok=True); target = OUT / f'{key}.json'
    target.write_text(json.dumps(data, separators=(',', ':')), encoding='utf8')
    from collections import Counter
    print(key, target.stat().st_size // 1024, 'KB', len(buildings), 'buildings', len(roads), 'roads', round(float(H.min())), round(float(H.max())), {q: len(v) for q, v in marks.items()}, dict(Counter(a['k'] for a in areas)), 'box', data['box'])
