"""자료에 없는 주택가 채우기. 윤곽은 진짜가 아니라 어림이다: 골목 방향과 집 크기(폭 8~13m)만 실제를 따른다. id는 g로 시작.
SKIP은 항공사진으로 보고 집이 없다고 확인한 곳(아파트, 학교, 공원, 숲, 강, 넓은 길)을 대충 두른 것."""
import math
import cv2
import numpy as np

S = 2  # 1m에 두 칸
WIDTH = {'trunk': 24, 'trunk_link': 10, 'primary': 24, 'secondary': 19, 'tertiary': 15.5, 'residential': 7, 'living_street': 6, 'unclassified': 7, 'service': 6.4, 'pedestrian': 6, 'footway': 3, 'steps': 3, 'path': 3, 'track': 4, 'cycleway': 4}
SKIP = {'human': [
    [[-520, 185], [-440, 205], [-440, 250], [-470, 262], [-440, 300], [-420, 370], [-366, 446], [-410, 500], [-470, 556], [-500, 556], [-640, 510], [-760, 420], [-869, 365], [-869, 205], [-790, 215], [-730, 225], [-650, 256], [-585, 205], [-560, 172]],
    [[-869, 365], [-760, 420], [-640, 510], [-500, 545], [-480, 580], [-510, 620], [-575, 680], [-520, 760], [-470, 790], [-440, 845], [-869, 845]],
    [[-190, -277], [-50, -277], [-60, -215], [10, -215], [60, -260], [90, -255], [150, -140], [260, -140], [260, 260], [170, 170], [90, 70], [120, 40], [90, -20], [110, -60], [60, -90], [0, -130], [-40, -90], [-100, -80], [-160, -150], [-200, -190]],
    [[60, -277], [260, -277], [260, 240], [110, 60], [150, 20]], [[-832, -192], [-650, -192], [-636, -110], [-700, -88], [-826, -96]], [[-520, -277], [-330, -277], [-340, -195], [-420, -195], [-520, -235]],
    [[-110, 845], [-40, 755], [252, 575], [252, 845]], [[-10, 272], [28, 272], [34, 304], [12, 318], [-12, 306]], [[-122, 488], [-92, 488], [-92, 514], [-122, 514]], [[-445, 610], [-405, 610], [-405, 650], [-445, 650]],
]}

def infill(key, box, site, buildings, roads, areas):
    if key not in SKIP: return []
    w, h = int((box[2] - box[0]) * S), int((box[3] - box[1]) * S); to = lambda ring: np.round((np.array(ring, float) - box[:2]) * S).astype(np.int32)
    street = np.zeros((h, w), np.uint8); lines = [(np.array(r['p'], float), WIDTH.get(r['k'], 5), r['k']) for r in roads]
    for p, wide, _ in lines: cv2.polylines(street, [to(p)], False, 1, max(1, round((wide + 1.6) * S)))
    free = 1 - street
    for ring in SKIP[key]: cv2.fillPoly(free, [to(ring)], 0)
    for a in areas: cv2.fillPoly(free, [to(a['p'])], 0)
    cv2.fillPoly(free, [to(site)], 0); cv2.polylines(free, [to(site)], True, 0, 12 * S)
    for b in buildings: cv2.fillPoly(free, [to(b['p'])], 0); cv2.polylines(free, [to(b['p'])], True, 0, round(2.2 * S))
    free[:4 * S] = free[-4 * S:] = 0; free[:, :4 * S] = free[:, -4 * S:] = 0
    # 길로 나뉜 칸마다 둘레 길의 방향을 따른다
    count, blocks, stats, _ = cv2.connectedComponentsWithStats(1 - street, connectivity=4); marks = []
    for p, _, kind in lines:
        if kind in ('footway', 'steps', 'path', 'cycleway'): continue
        for a, b in zip(p, p[1:]):
            d = math.hypot(*(b - a)); n = max(1, int(d / 3)); marks += [(*(a + (b - a) * (i + .5) / n), math.atan2(b[1] - a[1], b[0] - a[0]), d / n) for i in range(n)]
    marks = np.array(marks); rng = np.random.default_rng(11); out = []
    for k in range(1, count):
        x, y, bw, bh, _ = stats[k]; cut = np.s_[y:y + bh, x:x + bw]; room = (free[cut] & (blocks[cut] == k)).astype(np.uint8)
        if room.sum() < 45 * S * S: continue
        lo, hi = box[0] + x / S - 14, box[0] + (x + bw) / S + 14; near = marks[(marks[:, 0] > lo) & (marks[:, 0] < hi) & (marks[:, 1] > box[1] + y / S - 14) & (marks[:, 1] < box[1] + (y + bh) / S + 14)]
        if not len(near): continue
        # 직각마다 같은 방향으로 보고 길이만큼 무게를 준다
        bins = np.zeros(90); np.add.at(bins, (np.round(np.degrees(near[:, 2])) % 90).astype(int) % 90, near[:, 3]); bins = sum(np.roll(bins, i) * (4 - abs(i)) for i in range(-3, 4)); turn = math.radians(float(bins.argmax()))
        # 칸을 돌려 놓고 왼쪽 위부터 채운다
        cx, cy = bw / 2, bh / 2; side = int(math.hypot(bw, bh)) + 4; M = cv2.getRotationMatrix2D((cx, cy), math.degrees(turn), 1); M[:, 2] += side / 2 - np.array([cx, cy]); flat = cv2.warpAffine(room, M, (side, side), flags=cv2.INTER_NEAREST); back = cv2.invertAffineTransform(M)
        ys, xs = np.nonzero(flat)
        if not len(ys): continue
        for v in range(ys.min(), ys.max(), S):
            u = xs.min()
            while u < xs.max():
                if not flat[v, u]: u += 1; continue
                want = [int(rng.uniform(8.5, 13.5) * S), int(rng.uniform(9, 14) * S)]; best = None
                for ww in range(want[0], int(6 * S) - 1, -2):
                    for dd in range(want[1], int(6 * S) - 1, -2):
                        if best and ww * dd <= best[0] * best[1]: break
                        part = flat[v:v + dd, u:u + ww]
                        if part.shape == (dd, ww) and part.all(): best = (ww, dd); break
                if not best or best[0] * best[1] < 46 * S * S: u += 2; continue
                ww, dd = best; gap = round(1.3 * S); flat[max(0, v - gap):v + dd + gap, max(0, u - gap):u + ww + gap] = 0
                if rng.random() < .95:  # 드물게 빈 터와 주차 자리
                    ring = [(u, v), (u + ww, v), (u + ww, v + dd), (u, v + dd)]
                    out.append({'id': f'g{len(out)}', 'p': [[round(float((back[0] @ (a, b, 1) + x) / S + box[0]), 1), round(float((back[1] @ (a, b, 1) + y) / S + box[1]), 1)] for a, b in ring]})
                u += ww + gap
    return out
