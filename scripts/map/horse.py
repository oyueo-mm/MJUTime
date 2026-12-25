"""백마상 조각: 둥근 덩어리를 부드럽게 이어 한 겉면으로 뽑는다.
길이 단위는 공 반지름, 원점은 공 가운데. x 앞, y 위, z 말의 오른쪽. 비율은 공개 사진 다섯 장과 거리뷰 네 방향에서 쟀다.
필요: numpy scikit-image fast-simplification. 쓰기: python scripts/map/horse.py src/map/nature/horse.bin"""
import base64, struct, sys
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs

R = .74                      # 공 반지름(m)
STEP = float(sys.argv[2]) if len(sys.argv) > 2 else .022
LO, HI = np.array([-4.15, -2.12, -1.35]), np.array([1.5, 3.95, 1.35])
ax = [np.arange(LO[i], HI[i], STEP, dtype=np.float32) for i in range(3)]
shape = tuple(len(a) for a in ax)

def grid(lo, hi):
    s = tuple(slice(max(0, int((lo[i] - LO[i]) / STEP) - 1), min(shape[i], int((hi[i] - LO[i]) / STEP) + 2)) for i in range(3))
    return s, np.meshgrid(*[ax[i][s[i]] for i in range(3)], indexing='ij', sparse=True)

class Clay:
    """거리장 하나. 더할 때는 덩어리 둘레만 셈한다"""
    def __init__(self): self.f = np.full(shape, 9., np.float32)
    def put(self, lo, hi, k, fn, cut=False):
        pad = k + .06; s, (x, y, z) = grid(np.array(lo) - pad, np.array(hi) + pad); d = fn(x, y, z).astype(np.float32); a = self.f[s]
        if cut:
            h = np.clip(.5 - .5 * (a + d) / k, 0, 1); self.f[s] = a * (1 - h) - d * h + k * h * (1 - h)
        else:
            h = np.clip(.5 + .5 * (a - d) / k, 0, 1); self.f[s] = a * (1 - h) + d * h - k * h * (1 - h)
    def egg(self, c, r, k=.1, tilt=0., yaw=0., cut=False):
        c, r = np.array(c, float), np.array(r, float); m = r.max(); ct, st, cy, sy = np.cos(tilt), np.sin(tilt), np.cos(yaw), np.sin(yaw)
        def fn(x, y, z):
            X, Y, Z = x - c[0], y - c[1], z - c[2]; X, Z = X * cy - Z * sy, X * sy + Z * cy; X, Y = X * ct + Y * st, -X * st + Y * ct
            p = np.sqrt((X / r[0]) ** 2 + (Y / r[1]) ** 2 + (Z / r[2]) ** 2); q = np.sqrt((X / r[0] ** 2) ** 2 + (Y / r[1] ** 2) ** 2 + (Z / r[2] ** 2) ** 2) + 1e-6; return p * (p - 1) / q
        self.put(c - m, c + m, k, fn, cut)
    def limb(self, pts, k=.08, flat=1., groove=0, cut=False):
        """마디마다 굵기가 다른 관. flat은 옆으로 납작한 정도, groove는 결의 깊이"""
        pts = [np.array(p, float) for p in pts]; n = len(pts); P = np.array(pts); r = P[:, 3].max() + groove
        def fn(x, y, z):
            best = None; run = 0.
            for a, b in zip(pts, pts[1:]):
                u = (b[:3] - a[:3]) * [1, 1, 1 / flat]; L = np.linalg.norm(u) + 1e-9
                X, Y, Z = x - a[0], y - a[1], (z - a[2]) / flat; t = np.clip((X * u[0] + Y * u[1] + Z * u[2]) / L ** 2, 0, 1)
                dx, dy, dz = X - t * u[0], Y - t * u[1], Z - t * u[2]; e = np.sqrt(dx * dx + dy * dy + dz * dz) - (a[3] + (b[3] - a[3]) * t)
                if groove:
                    n2 = np.array([-u[1], u[0]]) / max(1e-6, np.hypot(u[0], u[1])); w = np.arctan2(dz, dx * n2[0] + dy * n2[1]); e = e + groove * np.abs(np.sin(w * 3.5 + (run + t * L) * 2.2)) - groove * .5
                best = e if best is None else np.minimum(best, e); run += L
            return best * min(1, flat ** .5)
        lo = (P[:, :3] - r).min(0); hi = (P[:, :3] + r).max(0); self.put(lo, hi, k, fn, cut)

def curve(pts, n):
    """점들을 지나는 부드러운 선"""
    P = np.array(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = P[i - 1:i + 3]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out.append(P[-2]); return out

body = Clay()
# ── 몸통: 엉덩이, 허리, 갈비, 가슴
body.egg((-2.5, .86, 0), (.60, .58, .50), .2, .3); body.egg((-1.95, .98, 0), (.62, .49, .43), .25, .25); body.egg((-1.3, 1.12, 0), (.72, .56, .49), .25, .35)
body.egg((-.72, 1.42, 0), (.58, .56, .47), .25, .6); body.egg((-.3, 1.62, 0), (.36, .46, .36), .22, .5)
# ── 목: 옆으로 납작하고 활처럼 휜다
body.limb(curve([(-.74, 1.75, 0, .54), (-.62, 2.25, 0, .46), (-.46, 2.72, 0, .375), (-.22, 3.02, 0, .3)], 4), .18, .62)
for z in (-1, 1): body.limb(curve([(-.16, 2.82, z * .13, .1), (-.24, 2.4, z * .19, .11), (-.26, 1.9, z * .22, .13)], 4), .13)   # 목 앞쪽 힘줄
# ── 머리(왼쪽으로 조금 돌렸다)
T = -.16
def h(x, y, z=0): c, s = np.cos(T), np.sin(T); X = x + .1; return (-.1 + X * c - z * s, y, X * s + z * c)
def H(x, y, z, r): return (*h(x, y, z), r)
body.egg(h(-.06, 3.06), (.36, .31, .235), .12, -.6, -T); body.limb([H(.05, 3.07, 0, .235), H(.38, 2.8, 0, .19), H(.66, 2.57, 0, .165)], .1, .8)
for z in (-1, 1):
    body.egg(h(-.02, 2.8, z * .12), (.29, .27, .105), .06, -.5, -T)                                    # 볼
    body.limb([H(.12, 2.9, z * .165, .05), H(.48, 2.66, z * .125, .035)], .06)                           # 광대뼈
    body.egg(h(.12, 3.06, z * .25), (.125, .1, .06), .05, -.45, -T, cut=True)                              # 눈구멍
    body.egg(h(.12, 3.06, z * .195), (.08, .066, .06), .012, -.45, -T)                                    # 눈알
    body.limb(curve([H(-.03, 3.08, z * .205, .02), H(.06, 3.15, z * .232, .036), H(.17, 3.12, z * .222, .034), H(.25, 3.0, z * .195, .018)], 4), .02)  # 윗눈꺼풀
    body.limb(curve([H(-.03, 3.07, z * .205, .015), H(.07, 2.985, z * .225, .022), H(.18, 2.975, z * .21, .02), H(.25, 3.0, z * .19, .012)], 4), .02)  # 아랫눈꺼풀
    body.limb([H(-.02, 3.2, z * .16, .05), H(.14, 3.2, z * .175, .055), H(.26, 3.08, z * .15, .035)], .06)  # 눈두덩
    body.egg(h(.74, 2.63, z * .085), (.09, .075, .065), .035, -.6, -T)                                    # 콧방울
    body.limb([H(-.17, 3.27, z * .12, .1), H(-.14, 3.43, z * .165, .115), H(-.07, 3.64, z * .16, .018)], .05, .8)  # 귀
    body.limb([H(-.05, 3.36, z * .17, .025), H(-.02, 3.46, z * .185, .06), H(-.03, 3.58, z * .165, .008)], .02, 1, cut=True)
    body.egg(h(.795, 2.63, z * .11), (.06, .045, .045), .02, -.9, -T, cut=True)
body.egg(h(.68, 2.54), (.165, .135, .14), .07, -.7, -T); body.limb([H(.05, 2.68, 0, .17), H(.38, 2.44, 0, .115), H(.6, 2.335, 0, .1)], .08, .95)  # 아래턱
body.limb([H(.42, 2.525, -.2, .010), H(.56, 2.445, -.17, .017), H(.9, 2.35, 0, .036), H(.56, 2.445, .17, .017), H(.42, 2.525, .2, .010)], .02, 1, cut=True); body.limb([H(.5, 2.48, 0, .02), H(.9, 2.35, 0, .036)], .02, 2.6, cut=True)  # 벌린 입
for t in range(3): body.limb(curve([H(-.1 - t * .05, 3.4, (t - 1) * .07, .08), H(.08, 3.32, (t - 1) * .1, .06), H(.2 + t * .03, 3.14, (t - 1) * .11, .015)], 3), .025, 1.2, groove=.015)  # 앞머리
# ── 앞다리: 오른발은 공 위쪽, 왼발은 공 앞쪽
for z, knee, fet, hoof in ((1, (.56, 1.6, .44), (.40, .99, .52), (.24, .83, .58)), (-1, (.80, 1.52, -.42), (1.07, .86, -.40), (.99, .60, -.40))):
    body.egg((-.62, 1.52, z * .33), (.36, .46, .2), .09, .5); body.egg((-.38, 1.28, z * .37), (.36, .25, .2), .05, .35); body.limb(curve([(-.1, 1.62, z * .3, .1), (-.42, 1.5, z * .47, .12), (-.82, 1.62, z * .4, .08)], 4), .05); body.egg((-.72, 1.1, z * .36), (.2, .26, .14), .06, .5)
    k = np.array(knee); f = np.array(fet); o = np.array(hoof); e = np.array((-.28, 1.2, z * .4)); m = e * .45 + k * .55
    body.limb([(*e, .27), (*(e * .7 + k * .3 + [0, .03, 0]), .235), (*m, .17), (*(k - (k - m) * .2), .125)], .08); body.egg(k, (.13, .14, .12), .05); body.egg(k + [.05, .03, 0], (.08, .1, .09), .03)
    body.limb([(*k, .11), (*(k * .7 + f * .3), .09), (*(k * .3 + f * .7), .085), (*f, .1)], .05); body.limb([(*(k + [-.07, -.12, 0]), .035), (*(f + [-.09, .04, 0]), .04)], .035); body.egg(f + [-.05, -.01, 0], (.1, .09, .1), .04)
    d = (o - f) / np.linalg.norm(o - f); body.limb([(*f, .09), (*(f + d * .16), .085)], .04); body.limb([(*(f + d * .17), .11), (*(f + d * .34), .152)], .018); body.limb([(*(f + d * .14), .112), (*(f + d * .16), .112)], .012)
# ── 뒷다리
for z, sti, hock, fet, hoof in ((1, (-2.22, .30, .42), (-3.02, -.42, .44), (-2.94, -1.22, .46), (-2.80, -1.46, .46)), (-1, (-2.0, .22, -.42), (-2.62, -.58, -.44), (-2.36, -1.28, -.46), (-2.20, -1.50, -.46))):
    s, k, f, o = map(np.array, (sti, hock, fet, hoof)); hip = np.array((-2.55, .9, z * .27))
    body.egg(hip, (.56, .6, .34), .1, .2); body.egg((-2.88, .66, z * .33), (.27, .54, .22), .045, .15); body.egg((-2.5, .6, z * .45), (.24, .52, .16), .045, -.1); body.egg((-2.2, .72, z * .42), (.24, .5, .16), .05, -.45); body.egg((hip + s) / 2 + [.12, 0, z * .03], (.26, .4, .22), .08, -.6)
    body.limb([(*s, .35), (*(s * .65 + k * .35), .285), (*(s * .3 + k * .7), .18), (*k, .14)], .2); body.egg(s + [.0, .02, z * .05], (.2, .24, .16), .12); body.egg(s * .62 + k * .38 + [.0, .04, z * .07], (.26, .16, .12), .05, .75)
    body.limb([(*(s * .5 + k * .5 + [-.14, .1, 0]), .05), (*(k + [-.1, .06, 0]), .05)], .06); body.egg(k + [-.06, .05, 0], (.11, .13, .1), .04); body.egg(k, (.13, .15, .125), .04)
    body.limb([(*k, .12), (*(k * .7 + f * .3), .105), (*(k * .3 + f * .7), .098), (*f, .11)], .05); body.limb([(*(k + [-.09, -.1, 0]), .04), (*(f + [-.08, .05, 0]), .045)], .035); body.egg(f + [-.05, 0, 0], (.11, .1, .11), .04)
    d = (o - f) / np.linalg.norm(o - f); body.limb([(*f, .1), (*(f + d * .16), .094)], .04); body.limb([(*(f + d * .17), .12), (*(f + d * .36), .172)], .018); body.limb([(*(f + d * .14), .125), (*(f + d * .16), .125)], .012)
body.egg((-1.95, .5, 0), (.16, .13, .12), .08)
# ── 갈기: 불꽃처럼 뒤로 날리는 머리채
crest = curve([(-.16, 3.36, 0), (-.42, 3.2, 0), (-.72, 2.86, 0), (-.94, 2.46, 0), (-1.12, 2.08, 0), (-1.3, 1.86, 0)], 5)
for i, p in enumerate(crest[:-1]):
    q = crest[i + 1]; u = (q - p) / np.linalg.norm(q - p); n = np.array([u[1], -u[0], 0]); n = n if n[0] < 0 else -n; L = .34 + .1 * (i % 3) - .006 * i
    for z in (-1, 1):
        a = p + [0, 0, z * .05]; b = a + n * .13 + u * .1 + [0, 0, z * (.07 + .03 * (i % 2))]; c = a + n * (.18 + .05 * ((i + (z > 0)) % 2)) + u * L * .62 + [0, 0, z * .1]; e = a + n * (.31 - .05 * (i % 2)) + u * L * 1.05 + [0, 0, z * .05]
        body.limb([(*t[:3], r) for t, r in zip(curve([a, b, c, e], 3), np.linspace(.1, .018, 10) ** 1)], .022, groove=.01)
    body.limb([(*(p - n * .03), .1), (*(q - n * .03), .1)], .05)
# ── 꼬리: 위로 솟았다가 뒤로 크게 휘어 발목까지
def lock(pts, r, k=.03, g=.03): c = curve(pts, 5); body.limb([(*p, w) for p, w in zip(c, np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(r)), r))], k, groove=g)
lock([(-2.92, 1.2, 0), (-3.12, 1.56, 0), (-3.46, 1.5, .02), (-3.66, .95, .03), (-3.6, .3, .02), (-3.66, -.35, 0), (-3.5, -.85, 0), (-3.12, -.86, .04), (-2.98, -.6, .1)], [.15, .2, .24, .27, .27, .25, .21, .14, .03], .06, .05)
for z in (-1, 1):
    lock([(-2.98, 1.3, z * .08), (-3.16, 1.5, z * .13), (-3.42, 1.32, z * .2), (-3.42, .6, z * .25), (-3.38, 0, z * .24), (-3.48, -.5, z * .2), (-3.3, -.78, z * .18), (-3.06, -.62, z * .2)], [.08, .11, .14, .15, .15, .13, .09, .02], .03, .03)
    lock([(-3.3, 1.62, z * .06), (-3.7, 1.36, z * .12), (-3.86, .6, z * .14), (-3.8, -.1, z * .16), (-3.9, -.6, z * .12), (-3.76, -1.02, z * .1), (-3.5, -1.12, z * .08)], [.05, .1, .12, .12, .11, .08, .02], .03, .025)
# ── 공: 대륙을 도드라지게 새긴 지구
LAND = [  # 경도, 위도. 거친 윤곽
    [(-10, 36), (-9, 43), (0, 48), (8, 54), (10, 58), (6, 62), (18, 70), (30, 70), (60, 69), (80, 73), (110, 75), (140, 73), (178, 68), (162, 60), (156, 52), (142, 58), (136, 54), (141, 48), (130, 42), (127, 35), (120, 39), (122, 30), (114, 22), (108, 20), (108, 11), (104, 9), (101, 14), (98, 9), (103, 2), (98, 8), (95, 17), (88, 22), (80, 14), (77, 8), (73, 18), (67, 25), (57, 26), (58, 20), (45, 13), (35, 29), (36, 36), (27, 37), (22, 38), (14, 44), (18, 40), (8, 44), (0, 39)],
    [(-6, 35), (10, 37), (20, 32), (32, 31), (37, 20), (43, 12), (51, 11), (40, -4), (40, -16), (34, -25), (26, -34), (18, -34), (12, -18), (13, -6), (9, 4), (-8, 4), (-17, 14), (-16, 24)],
    [(114, -22), (122, -18), (131, -12), (137, -12), (141, -17), (143, -11), (153, -26), (150, -37), (140, -38), (131, -32), (116, -34)],
    [(-168, 66), (-140, 70), (-95, 72), (-80, 63), (-64, 60), (-56, 51), (-70, 43), (-76, 35), (-81, 26), (-90, 30), (-97, 25), (-88, 16), (-78, 8), (-95, 15), (-106, 22), (-118, 34), (-124, 46), (-135, 58), (-160, 57)],
    [(-78, 8), (-62, 10), (-50, 1), (-35, -7), (-40, -22), (-55, -35), (-66, -54), (-74, -48), (-71, -20), (-81, -5)], [(-45, 60), (-22, 70), (-30, 82), (-60, 80)],
    [(96, 5), (106, -6), (104, -2)], [(109, 1), (117, 7), (116, -4)], [(131, -1), (142, -3), (150, -10), (139, -8)], [(119, 1), (125, 1), (122, -5)], [(130, 32), (140, 36), (142, 44), (137, 36)], [(121, 14), (125, 11), (122, 18)], [(44, -14), (50, -16), (45, -25)]]
W, HH = 720, 360
from skimage.draw import polygon
from scipy.ndimage import distance_transform_edt as edt, map_coordinates
land = np.zeros((HH, W), bool)
for p in LAND: q = np.array(p, float); rr, cc = polygon((90 - q[:, 1]) * 2, (q[:, 0] + 180) * 2, (HH, W)); land[rr, cc] = True
near = np.where(land, edt(land), -edt(~land)) / 2                                                      # 바닷가까지 도
relief = .022 * np.clip(near / 1.4 + .5, 0, 1) - .028 * np.exp(-(near / 1.1) ** 2)
s, (x, y, z) = grid(np.array([-1.08] * 3), np.array([1.08] * 3)); r = np.sqrt(x * x + y * y + z * z) + 1e-6
lon = (np.degrees(np.arctan2(x, z)) + 38 + 180) % 360; lat = np.degrees(np.arcsin(np.clip(y / r, -1, 1)))
globe = Clay(); globe.f[s] = (r - 1 - map_coordinates(relief, np.stack(np.broadcast_arrays((90 - lat) * 2, lon * 2 % W)), order=1, mode='wrap')).astype(np.float32)

# ── 구름 받침: 소용돌이 구름이 공을 받치고 뒤로 이어진다
cloud = Clay(); rng = np.random.default_rng(7)
def scroll(cx, cy, z, r, turn, out, t=.085, a0=0.):
    """바깥을 보는 소용돌이 하나. out은 바깥 방향 (x, z)"""
    ox, oz = out; pts = []
    for i in range(30):
        f = i / 29; a = a0 + turn * f * 8.2; q = r * (1 - f * .84); pts.append((cx + np.cos(a) * q * abs(oz), cy + np.sin(a) * q, z + np.cos(a) * q * abs(ox), t * (1 - f * .4)))
    cloud.limb(pts, .04); cloud.egg((cx - ox * .13, cy, z - oz * .13), (r * 1.05 if oz else .16, r * 1.05, r * 1.05 if ox else .16), .06)
def fold(pts, r, k=.05): c = curve(pts, 6); cloud.limb([(*p, w) for p, w in zip(c, np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(r)), r))], k)
cloud.egg((-.03, -1.4, 0), (1.14, .62, 1.04), .1); cloud.egg((-1.3, -1.6, 0), (1.2, .52, .74), .25); cloud.egg((-2.5, -1.95, 0), (1.05, .36, .76), .25)
def ring(a, r, y): return (np.cos(a) * r - .02, y, np.sin(a) * r * .92)
for i in range(5):                                                                                             # 공을 감싸고 도는 물결 자락
    a = i * 2 * np.pi / 5 + .25 + .12 * (i % 3); lift = .07 * (i % 2)
    fold([ring(a - .8, 1.0, -1.5), ring(a - .42, 1.04, -1.18 + lift), ring(a, .98, -1.0 + lift), ring(a + .3, .98, -1.12), ring(a + .52, 1.04, -1.34), ring(a + .36, 1.1, -1.42)], [.1, .2, .24, .2, .13, .05], .13)
    fold([ring(a - .4, 1.04, -1.78), ring(a, 1.1, -1.56), ring(a + .4, 1.06, -1.66), ring(a + .62, 1.1, -1.86)], [.12, .2, .17, .06], .15)
for z in (-1, 1):
    scroll(-.98, -1.28, z * .72, .3, -1, (0, z), .1, 2.4); scroll(-1.62, -1.56, z * .7, .24, 1, (0, z), .08, .6); scroll(-2.16, -1.72, z * .7, .17, -1, (0, z), .06, 2.8)
    fold([(-.62, -1.55, z * .84), (-1.2, -1.72, z * .82), (-1.9, -1.84, z * .8), (-2.7, -1.92, z * .74), (-3.3, -1.98, z * .6)], [.13, .15, .13, .11, .05])
# 공 뒤에서 배 밑까지 솟는 구름. 몸을 받치고 끝자락은 공 위로 말린다
for i, (cx, cy, cz, r0) in enumerate([(-.98, -.8, 0, .5), (-1.1, -.35, .02, .42), (-1.1, .05, -.02, .4), (-1.15, .4, 0, .38), (-.8, .62, 0, .36), (-1.45, -1.05, 0, .5), (-1.85, -1.4, 0, .45)]): cloud.egg((cx, cy, cz), (r0, r0 * 1.2, r0 * .95), .14, .3 * (-1) ** i)
for z in (-1, 1):
    fold([(-1.2, -.95, z * .4), (-1.16, -.45, z * .42), (-1.02, .05, z * .4), (-.98, .5, z * .38), (-.7, .78, z * .42), (-.36, .9, z * .47), (-.16, .8, z * .62), (-.28, .7, z * .7)], [.12, .16, .17, .16, .16, .13, .1, .05], .08)
    fold([(-.75, .6, z * .16), (-.4, .92, z * .2), (0, 1.03, z * .16), (.22, .99, z * .24)], [.14, .15, .11, .04], .06)
for x0 in (-2.95, -2.35):  # 발 디딘 돌
    cloud.egg((x0 + .15, -1.86, .46 if x0 < -2.5 else -.46), (.42, .2, .34), .08)
bumps = .02 * (np.sin(ax[0] * 7.1)[:, None, None] * np.sin(ax[1] * 8.3 + 1)[None, :, None] * np.sin(ax[2] * 7.7 + 2)[None, None, :]); cloud.f += bumps.astype(np.float32)

def join(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
F = join(join(body.f, globe.f, .025), cloud.f, .035); F[:, 0, :] = np.maximum(F[:, 0, :], .01); F[:, :1, :] = .01

def ao(points, normals):
    """움푹한 곳을 어둡게: 겉에서 조금 떨어진 자리의 거리장을 잰다"""
    occ = np.zeros(len(points)); 
    for d, w in ((.05, 1.), (.11, .7), (.22, .5), (.42, .32)):
        q = ((points + normals * d - LO) / STEP).T; occ += w * np.clip(d - map_coordinates(F, q, order=1, mode='nearest', cval=9), 0, d) / d
    return np.clip(1 - occ * .42, .25, 1)

v, f, n, _ = marching_cubes(F, 0, spacing=(STEP,) * 3); v = v + LO; print('겉면', len(v), len(f))
# 따로 떨어진 부스러기를 버린다
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
_, lab = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), shape=(len(v),) * 2), False); f = f[lab[f[:, 0]] == np.bincount(lab).argmax()]; print('조각', lab.max() + 1)
out = bytearray()
for want in (46000, 3200):
    p, t = fs.simplify(v.astype(np.float32), f.astype(np.int32), target_count=want, agg=3 if want > 9999 else 9)
    used, inv = np.unique(t, return_inverse=True); p = p[used]; t = inv.reshape(-1, 3)
    e = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); nn = np.zeros_like(p); [np.add.at(nn, t[:, i], e) for i in range(3)]; nn /= np.linalg.norm(nn, axis=1)[:, None] + 1e-9
    g = np.stack([map_coordinates(F, ((p + np.eye(3)[i] * .03 - LO) / STEP).T, order=1) - map_coordinates(F, ((p - np.eye(3)[i] * .03 - LO) / STEP).T, order=1) for i in range(3)], 1)
    if (g * nn).sum() < 0: t = t[:, ::-1]; nn = -nn
    shade = ao(p, nn); lo, hi = p.min(0), p.max(0); q = np.round((p - LO) / (HI - LO) * 65535).astype('<u2'); assert len(p) < 65536
    out += struct.pack('<II', len(p), len(t)); out += q.tobytes(); out += np.round(shade * 255).astype('u1').tobytes(); out += b'\0' * (-len(out) % 4); out += t.astype('<u2').tobytes(); out += b'\0' * (-len(out) % 4); print(len(p), len(t))
cut = struct.unpack('<II', out[:8])
def pack(n, m): return (8 + n * 7 + 3) // 4 * 4 + (m * 6 + 3) // 4 * 4
edge = pack(*cut); open(sys.argv[1], 'wb').write(out[:edge])
open(sys.argv[1].replace('.bin', '-far.ts'), 'w').write("/** 멀리서 볼 백마상. scripts/map/horse.py가 만든다 */\nexport const FAR = '" + base64.b64encode(bytes(out[edge:])).decode() + "'\n"); print(edge, 'bytes')
