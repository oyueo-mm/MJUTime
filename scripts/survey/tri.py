# 여러 거리뷰에서 고른 점을 한꺼번에 맞춰 자리와 높이를 구한다. 카메라 위치·높이·기울기도 조금씩 풀어 준다.
import numpy as np, sys, json
def least_squares(res, x, **_):
    lam = 1e-2
    def weigh(r): return 1 / np.sqrt(np.sqrt(1 + r * r))
    def cost(r): return np.sum(2 * (np.sqrt(1 + r * r) - 1))
    r = res(x); c = cost(r)
    for _i in range(150):
        J = np.empty((len(r), len(x)))
        for j in range(len(x)): h = np.zeros(len(x)); h[j] = 1e-5; J[:, j] = (res(x + h) - r) / 1e-5
        w = weigh(r); A = (J * w[:, None]).T @ (J * w[:, None]); g = (J * w[:, None]).T @ (r * w)
        for _k in range(12):
            d = np.linalg.solve(A + lam * np.diag(np.diag(A) + 1e-9), -g); r2 = res(x + d); c2 = cost(r2)
            if c2 < c: break
            lam *= 4
        else: break
        done = c - c2 < 1e-7 * c; x, r, c = x + d, r2, c2; lam = max(lam / 5, 1e-9)
        if done: break
    class S: pass
    s = S(); s.x = x; return s
HARD = [1.5, 1.5, .7, .04, .07, .07]
def solve(cams, obs, prior, same=(), level=(), twin=(), grid=None, name=None, fix={}):
    """cams {이름:(x,z,pan°)}, obs {점:{카메라:(px,py)}}, prior {점:(x,z,오차)}, same [(위점,아래점)] 같은 x,z, level [(점,점)] 같은 높이"""
    cn, pn = list(cams), list(obs)
    def cam(v): return v.reshape(-1, 6)
    x0c = np.zeros((len(cn), 6))            # dx dz dh dpan pitch roll
    x0p = []
    for p in pn:
        if p in fix: x0p.append([*fix[p][:3]]); continue
        if p in prior: x0p.append([prior[p][0], prior[p][1], cams[next(iter(obs[p]))][3] if len(cams[next(iter(obs[p]))]) > 3 else 0]); continue
        c, (u, w) = next(iter(obs[p].items())); a = np.radians(cams[c][2]) + np.arctan((u - 640) / 400); x0p.append([cams[c][0] + 18 * np.sin(a), cams[c][1] - 18 * np.cos(a), cams[c][3] if len(cams[c]) > 3 else 0])
    k = len(cn) * 6
    def proj(c, q, P):
        x, z, pan = cams[c][:3]; gy = cams[c][3] if len(cams[c]) > 3 else 0; dx, dz, dh, dp, pi, ro = q; a = np.radians(pan) + dp
        d = np.array([P[0] - x - dx, P[2] - gy - 2.4 - dh, P[1] - z - dz])
        f = np.array([np.sin(a), 0, -np.cos(a)]); r = np.array([np.cos(a), 0, np.sin(a)]); u = np.array([0, 1, 0])
        # 기울기는 월드 축에 붙인다: pi 북쪽으로 숙임, ro 동쪽으로 기움
        d = d + np.array([ro * d[1], -ro * d[0] - pi * -d[2], -pi * d[1]])
        t = max(d @ f, .3); return 640 + 400 * (d @ r) / t, 400 - 400 * (d @ u) / t
    G = len(grid['x0']) if grid else 0
    def node(g, i, j): return np.array([g[0] - i * g[3] * np.cos(g[2]), g[1] - i * g[3] * np.sin(g[2]), g[4] + j * g[5]])
    def res(v):
        g = v[len(v) - G:] if G else None; v = v[:len(v) - G] if G else v
        q, P = cam(v[:k]), v[k:].reshape(-1, 3); out = []
        if G:
            for c, i, j, u, w in grid['obs']: a, b = proj(c, q[cn.index(c)], node(g, i, j)); out += [(a - u) / 2, (b - w) / 2]
            out += list((g - np.array(grid['x0'])) / np.array(grid['sd']))
        for i, p in enumerate(pn):
            for c, (u, w) in obs[p].items():
                a, b = proj(c, q[cn.index(c)], P[i])
                if u is not None: out.append((a - u) / 4)
                if w is not None: out.append((b - w) / 4)
            if p in fix: out += list((P[i] - np.array(fix[p][:3])) / .15)
            if p in prior: out += [(P[i][0] - prior[p][0]) / prior[p][2], (P[i][1] - prior[p][1]) / prior[p][2]]
        for a, b in same: out += list((P[pn.index(a)][:2] - P[pn.index(b)][:2]) / .05)
        for a, b in level: out.append((P[pn.index(a)][2] - P[pn.index(b)][2]) / .08)
        for a, b in twin:
            d = q[cn.index(a)] - q[cn.index(b)]; out += list(d / np.array([.02, .02, .02, .01, .003, .003]))
        out += list((q / np.array(HARD)).ravel()); out += list(P[:, 2] / 40)
        return np.array(out)
    s = least_squares(res, np.concatenate([x0c.ravel(), np.array(x0p).ravel(), np.array(grid['x0'] if grid else [])]), loss='soft_l1', max_nfev=400)
    q, P = cam(s.x[:k]), (s.x[k:len(s.x) - G]).reshape(-1, 3)
    if G:
        g = s.x[-G:]; print('격자 x %.1f z %.1f 돌림 %.1f° 칸 %.2f 1줄 %.2f 층 %.2f' % (g[0], g[1], np.degrees(g[2]), g[3], g[4], g[5]), '오차', ' '.join('%.0f' % np.hypot(*(np.array(proj(c, q[cn.index(c)], node(g, i, j))) - (u, w))) for c, i, j, u, w in grid['obs']))
    for i, c in enumerate(cn): print(f'{c:4} x {cams[c][0]+q[i][0]:.1f} z {cams[c][1]+q[i][1]:.1f} 땅 {q[i][2] + (cams[c][3] if len(cams[c]) > 3 else 0):.2f} pan {cams[c][2]+np.degrees(q[i][3]):.1f} tilt {np.degrees(q[i][4]):.1f} {np.degrees(q[i][5]):.1f}')
    for i, p in enumerate(pn):
        e = [np.hypot(*[(a - b) if b is not None else 0 for a, b in zip(proj(c, q[cn.index(c)], P[i]), uv)]) for c, uv in obs[p].items()]
        print(f'{p:14} x {P[i][0]:7.1f} z {P[i][1]:6.1f} y {P[i][2]:5.2f}  err {" ".join(f"{v:.0f}" for v in e)}')
    json.dump({c: [cams[c][0] + q[i][0], cams[c][1] + q[i][1], 2.4 + q[i][2] + (cams[c][3] if len(cams[c]) > 3 else 0), np.radians(cams[c][2]) + q[i][3], q[i][4], q[i][5]] for i, c in enumerate(cn)}, open('.preview/pose-' + (name or 'x') + '.json', 'w'))
    return dict(zip(pn, P.tolist()))

class Pose:
    """맞춘 카메라로 한 장에서 읽는다"""
    def __init__(s, name): s.c = json.load(open(f'.preview/pose-{name}.json'))
    def ray(s, c, u, w):
        x, z, h, a, pi, ro = s.c[c]; f = np.array([np.sin(a), 0, -np.cos(a)]); r = np.array([np.cos(a), 0, np.sin(a)])
        d = f + r * (u - 640) / 400 + np.array([0, (400 - w) / 400, 0])
        M = np.array([[1, ro, 0], [-ro, 1, pi], [0, -pi, 1]])   # d' = M d (x, y, z)
        return np.array([x, h, z]), np.linalg.solve(M, d)
    def at(s, c, u, w, y):      # 높이 y인 바닥 위의 점
        o, d = s.ray(c, u, w); t = (y - o[1]) / d[1]; return round(o[0] + d[0] * t, 1), round(o[2] + d[2] * t, 1)
    def up(s, c, u, w, x, z):   # (x,z) 부근 수직선 위의 높이
        o, d = s.ray(c, u, w); t = ((x - o[0]) * d[0] + (z - o[2]) * d[2]) / (d[0] ** 2 + d[2] ** 2); return round(o[1] + d[1] * t, 2)
    def cut(s, c, u, w, a, b):  # a-b 선을 지나는 수직면과 만나는 점
        o, d = s.ray(c, u, w); e = np.array([b[0] - a[0], b[1] - a[1]]); n = np.array([-e[1], e[0]]); t = ((a[0] - o[0]) * n[0] + (a[1] - o[2]) * n[1]) / (d[0] * n[0] + d[2] * n[1]); return round(o[0] + d[0] * t, 1), round(o[2] + d[2] * t, 1), round(o[1] + d[1] * t, 2)
