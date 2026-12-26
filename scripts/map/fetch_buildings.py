"""OpenStreetMap에 빠진 주변 건물 받기. duckdb 필요. 결과는 .preview/geo/more-<캠퍼스>.json (git 제외).
Overture Maps에 담긴 East Asian buildings(Shi 외, 2023, CC BY 4.0)만 고른다."""
import json, struct, duckdb
BOX = {'human': (126.9155, 37.5745, 126.9310, 37.5860), 'nature': (127.1780, 37.2135, 127.1970, 37.2285)}
SOURCE = 'doi:10.5281/zenodo.8174931'
con = duckdb.connect(); con.sql("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';")
found = con.sql("SELECT * FROM glob('s3://overturemaps-us-west-2/release/*/theme=buildings/type=building/*0000*')").fetchall()
files = f"s3://overturemaps-us-west-2/release/{sorted({r[0].split('/')[4] for r in found})[-1]}/theme=buildings/type=building/*"

def outline(blob):  # WKB 다각형의 바깥 테두리
    b = bytes(blob); o = 9 if struct.unpack_from('<I', b, 1)[0] == 6 else 0
    if struct.unpack_from('<I', b, o + 1)[0] != 3: return None
    n, = struct.unpack_from('<I', b, o + 9); return [list(struct.unpack_from('<2d', b, o + 13 + 16 * i)) for i in range(n)]
for key, (x0, y0, x1, y1) in BOX.items():
    rows = con.sql(f"""SELECT id, geometry::BLOB FROM read_parquet('{files}', hive_partitioning=1)
        WHERE bbox.xmin > {x0} AND bbox.xmax < {x1} AND bbox.ymin > {y0} AND bbox.ymax < {y1} AND sources[1].dataset = '{SOURCE}' ORDER BY id""").fetchall()
    rings = [ring for _, blob in rows if (ring := outline(blob))]
    with open(f'.preview/geo/more-{key}.json', 'w') as out: json.dump(rings, out)
    print(key, len(rings))
