"""먼 산: 지도 가운데서 1~14km를 원 모양 격자로 떠서 src/map/far.json에 적는다.
고도는 build.py와 같은 공개 자료(AWS Terrain Tiles). 쓰기: python scripts/map/far.py"""
import io, json, math, urllib.request
from pathlib import Path
from PIL import Image

TURNS = 160; RINGS = [1130, 1330, 1580, 1900, 2300, 2800, 3500, 4500, 6000, 8000, 10500, 14000]; Z = 12
tiles = {}
def pixel(px, py):
    key = (px // 256, py // 256)
    if key not in tiles: tiles[key] = Image.open(io.BytesIO(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{key[0]}/{key[1]}.png', timeout=30).read())).convert('RGB')
    r, g, b = tiles[key].getpixel((px % 256, py % 256)); return r * 256 + g + b / 256 - 32768
def height(lon, lat):
    n = 2 ** Z * 256; return pixel(int((lon + 180) / 360 * n), int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n))
out = {}
for name in ('human', 'nature'):
    data = json.loads(Path(f'src/map/data/{name}.json').read_text()); (lon, lat), box = data['origin'], data['box']
    k = 111320 * math.cos(math.radians(lat)); lon += (box[0] + box[2]) / 2 / k; lat -= (box[1] + box[3]) / 2 / 111320; rows = []
    for i, r in enumerate(RINGS):
        row = []
        for t in range(TURNS):
            # 칸 안에서 가장 높은 곳을 골라 능선이 깎이지 않게 한다
            best = -1e9
            for f in (.86, .93, 1, 1.07, 1.14):
                for d in (-.35, 0, .35):
                    a = (t + d) / TURNS * math.tau; best = max(best, height(lon + math.sin(a) * r * f / k, lat + math.cos(a) * r * f / 111320))
            row.append(round(best) if r > 1300 else round(height(lon + math.sin(t / TURNS * math.tau) * r / k, lat + math.cos(t / TURNS * math.tau) * r / 111320)))
        rows.append(row)
    out[name] = rows; print(name, [max(r) for r in rows])
Path('src/map/far.json').write_text(json.dumps({'rings': RINGS, **out}, separators=(',', ':')) + '\n')
