"""둥근 덩어리를 부드럽게 이어 붙이는 거리장. 조각을 빚는 스크립트가 같이 쓴다. 필요: numpy scipy scikit-image fast-simplification"""
import struct
import numpy as np
from scipy.ndimage import map_coordinates
from skimage.measure import marching_cubes
import fast_simplification as fs

class Clay:
    def __init__(self, lo, hi, step):
        self.lo, self.step = np.array(lo, float), step
        self.ax = [np.arange(lo[i], hi[i], step, dtype=np.float32) for i in range(3)]; self.f = np.full([len(a) for a in self.ax], 9., np.float32); self.zoom = None
    def put(self, lo, hi, k, fn, cut=False):
        if self.zoom:                                       # 한 점을 두고 키운 자리에 놓는다
            o, m = self.zoom; plain = fn; lo, hi, k = o + (np.array(lo) - o) * m, o + (np.array(hi) - o) * m, k * m; fn = lambda x, y, z: plain((x - o[0]) / m + o[0], (y - o[1]) / m + o[1], (z - o[2]) / m + o[2]) * m
        pad = k + 4 * self.step; s = tuple(slice(max(0, int((lo[i] - pad - self.lo[i]) / self.step)), max(0, int((hi[i] + pad - self.lo[i]) / self.step) + 2)) for i in range(3))
        d = fn(*np.meshgrid(*[self.ax[i][s[i]] for i in range(3)], indexing='ij', sparse=True)); a = self.f[s]
        if not a.size: return
        if cut: h = np.clip(.5 - .5 * (a + d) / k, 0, 1); self.f[s] = a * (1 - h) - d * h + k * h * (1 - h)
        else: h = np.clip(.5 + .5 * (a - d) / k, 0, 1); self.f[s] = a * (1 - h) + d * h - k * h * (1 - h)
    def egg(self, c, r, k=.02, tilt=0., yaw=0., cut=False):
        """달걀꼴. tilt는 xy 면에서, yaw는 xz 면에서 돌린 각"""
        c, r = np.array(c, float), np.array(r, float); m = r.max(); ct, st, cy, sy = np.cos(tilt), np.sin(tilt), np.cos(yaw), np.sin(yaw)
        def fn(x, y, z):
            X, Y, Z = x - c[0], y - c[1], z - c[2]; X, Z = X * cy - Z * sy, X * sy + Z * cy; X, Y = X * ct + Y * st, -X * st + Y * ct
            p = np.sqrt((X / r[0]) ** 2 + (Y / r[1]) ** 2 + (Z / r[2]) ** 2); q = np.sqrt((X / r[0] ** 2) ** 2 + (Y / r[1] ** 2) ** 2 + (Z / r[2] ** 2) ** 2) + 1e-6; return p * (p - 1) / q
        self.put(c - m, c + m, k, fn, cut)
    def box(self, c, r, round_=.01, k=.01, cut=False):
        c, r = np.array(c, float), np.array(r, float)
        def fn(x, y, z):
            q = [np.abs(v - c[i]) - r[i] + round_ for i, v in enumerate((x, y, z))]
            return np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - round_
        self.put(c - r, c + r, k, fn, cut)
    def limb(self, pts, k=.015, cut=False, flat=None):
        """마디마다 (x, y, z, 굵기)인 관. flat=(축, 비율)이면 그 축으로 납작하다"""
        P = np.array(pts, float); r = P[:, 3].max(); w = np.ones(3)
        if flat: w[flat[0]] = 1 / flat[1]
        def fn(x, y, z):
            best = None
            for a, b in zip(P, P[1:]):
                u = (b[:3] - a[:3]) * w; L = u @ u + 1e-12; X, Y, Z = (x - a[0]) * w[0], (y - a[1]) * w[1], (z - a[2]) * w[2]; t = np.clip((X * u[0] + Y * u[1] + Z * u[2]) / L, 0, 1)
                e = np.sqrt((X - t * u[0]) ** 2 + (Y - t * u[1]) ** 2 + (Z - t * u[2]) ** 2) - (a[3] + (b[3] - a[3]) * t); best = e if best is None else np.minimum(best, e)
            return best * (min(1, flat[1] ** .5) if flat else 1)
        self.put((P[:, :3] - r).min(0), (P[:, :3] + r).max(0), k, fn, cut)
    def tri(self, a, b, c, r, k=.01, cut=False):
        """두께가 r인 세모 천 조각. 옷깃처럼 얇고 모난 것"""
        A, B, C = (np.array(v, float) for v in (a, b, c)); n = np.cross(B - A, C - A); n /= np.linalg.norm(n)
        def fn(x, y, z):
            q = (x, y, z); dot = lambda o, u: sum((q[i] - o[i]) * u[i] for i in range(3)); edge = inside = None
            for o, e in ((A, B), (B, C), (C, A)):
                u = e - o; t = np.clip(dot(o, u) / (u @ u), 0, 1); d = np.sqrt(sum((q[i] - o[i] - t * u[i]) ** 2 for i in range(3))); s = dot(o, np.cross(n, u))
                edge = d if edge is None else np.minimum(edge, d); inside = s if inside is None else np.minimum(inside, s)
            return np.where(inside > 0, np.abs(dot(A, n)), edge) - r
        P = np.array((A, B, C)); self.put(P.min(0) - r, P.max(0) + r, k, fn, cut)
    def block(self, c, r, u, v, round_=.004, k=.004, cut=False):
        """비스듬히 놓인 상자. u, v는 첫째와 둘째 축의 방향"""
        c, u, v = (np.array(a, float) for a in (c, u, v)); u /= np.linalg.norm(u); v -= u * (u @ v); v /= np.linalg.norm(v); axes = (u, v, np.cross(u, v)); m = np.linalg.norm(r)
        def fn(x, y, z):
            q = [np.abs((x - c[0]) * a[0] + (y - c[1]) * a[1] + (z - c[2]) * a[2]) - r[i] + round_ for i, a in enumerate(axes)]
            return np.sqrt(sum(np.maximum(w, 0) ** 2 for w in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - round_
        self.put(c - m, c + m, k, fn, cut)
    def pack(self, faces):
        """겉면을 뽑아 줄이고, 움푹한 곳의 어둡기와 함께 묶는다: 점 수, 면 수, 시작점 셋, 너비 셋, 자리(16비트), 어둡기(8비트), 면(16비트)"""
        v, t, _, _ = marching_cubes(self.f, 0); v, t = v.astype(np.float32), t.astype(np.int32)
        for agg in (4, 6, 8, 10): v, t = fs.simplify(v, t, target_count=faces, agg=agg) if len(t) > faces * 1.05 else (v, t)
        g = np.gradient(self.f); s = lambda p, a: map_coordinates(a, p.T, order=1, mode='nearest'); n = np.stack([s(v, a) for a in g], 1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
        dim = np.ones(len(v))
        for d in (2, 4, 7): dim *= np.clip(s(v + n * d, self.f) / (d * self.step), .0, 1) * .3 + .7
        a, b, c = (v[t[:, i]] for i in range(3))
        if ((np.cross(b - a, c - a)) * n[t[:, 0]]).sum() < 0: t = t[:, ::-1]
        return bundle(v * self.step + self.lo, t, dim)

def bundle(p, t, dim, n=None):
    """n을 주면 방향도 팔면체로 펴서 두 바이트로 싣고, 면 수의 맨 윗자리로 알린다"""
    lo, span = p.min(0), np.ptp(p, axis=0); assert len(p) < 65536
    raw = struct.pack('<2I6f', len(p), len(t) | (n is not None) << 31, *lo, *span) + np.round((p - lo) / span * 65535).astype('<u2').tobytes() + np.round(np.clip(dim, 0, 1) * 255).astype(np.uint8).tobytes()
    if n is not None:
        q = n / np.abs(n).sum(1, keepdims=True); a, b = q[:, 0], q[:, 1]; s = np.where(q[:, :2] < 0, -1, 1); low = q[:, 2:] < 0; q = np.where(low, (1 - np.abs(np.c_[b, a])) * s, q[:, :2])
        raw += np.round(q * 127).astype(np.int8).tobytes()
    raw += b'\0' * (-len(raw) % 4) + t.astype('<u2').tobytes(); return raw + b'\0' * (-len(raw) % 4)

def curve(pts, n=5):
    """점들을 지나는 부드러운 선. 넷째 값(굵기)도 같이 잇는다"""
    P = np.array(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]; out += [.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for t in np.linspace(0, 1, n, endpoint=False)]
    out.append(P[-2]); out = np.array(out); out[:, 3] = np.maximum(out[:, 3], .001); return out
