// Levels of detail for the Rocketbox people: node lod_rb.mjs <dir> <path to meshoptimizer>
import fs from 'fs';
const [dir, lib] = process.argv.slice(2), { MeshoptSimplifier: S, MeshoptEncoder: E } = await import(lib); await S.ready; await E.ready;
// the same triangles in an order that the card's memory of recent corners likes
const tidy = l => { const a = new Uint32Array(l), [to] = E.reorderMesh(a, true, false), back = new Map(); to.forEach((n, o) => { if (n !== 0xffffffff) back.set(n, o); }); return Array.from(a, i => back.get(i)); };
const { ids, hand, big = [] } = JSON.parse(fs.readFileSync(dir + '/list.json')), W = 18, H = new Set(hand);
// triangles kept by slot: head, upper, lower, extra, kippah, cap, eyes, hands
const goal = [null, [2300, 1300, 800, 700, 96, 260, 100, 520], [860, 620, 400, 400, 60, 150, 40, 260], [400, 560, 340, 260, 50, 110, 0, 120], [170, 270, 175, 85, 18, 34, 0, 36]];
const slot = (v, i) => { const p = v[i * W + 8]; return p === 1 && H.has(v[i * W + 10]) && !horse ? 7 : p; };
const area = (r, pos) => { let s = 0; for (let i = 0; i < r.length; i += 3) { const [a, b, c] = [r[i] * 3, r[i + 1] * 3, r[i + 2] * 3], u = [0, 1, 2].map(k => pos[b + k] - pos[a + k]), w = [0, 1, 2].map(k => pos[c + k] - pos[a + k]); s += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]); } return s; };
let horse = false;
// how far the light copy strays from the real body: root mean square, and the worst of the sampled corners, in metres
function stray(x, src, pos) {
  const T = []; for (let i = 0; i < x.length; i += 3) { const a = x[i] * 3, b = x[i + 1] * 3, c = x[i + 2] * 3; T.push([pos[a], pos[a + 1], pos[a + 2], pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2], pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]]); }
  const own = [...new Set(src)], step = Math.max(1, Math.floor(own.length / 260)); let sum = 0, worst = 0, n = 0; if (!T.length) return [1, 1];
  for (let q = 0; q < own.length; q += step) {
    const o = own[q] * 3, X = pos[o], Y = pos[o + 1], Z = pos[o + 2]; let best = 1e9;
    for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of T) {      // the nearest point of a triangle
      const px = X - ax, py = Y - ay, pz = Z - az, d1 = bx * px + by * py + bz * pz, d2 = cx * px + cy * py + cz * pz, bb = bx * bx + by * by + bz * bz, cc = cx * cx + cy * cy + cz * cz, bc = bx * cx + by * cy + bz * cz, den = bb * cc - bc * bc; let u = 0, w = 0;
      if (den > 1e-18) { u = (cc * d1 - bc * d2) / den; w = (bb * d2 - bc * d1) / den; }
      if (den <= 1e-18 || u < 0 || w < 0 || u + w > 1) {
        const e = [[Math.max(0, Math.min(1, d1 / (bb || 1))), 0], [0, Math.max(0, Math.min(1, d2 / (cc || 1)))]], k = Math.max(0, Math.min(1, ((px - bx) * (cx - bx) + (py - by) * (cy - by) + (pz - bz) * (cz - bz)) / (((cx - bx) ** 2 + (cy - by) ** 2 + (cz - bz) ** 2) || 1))); e.push([1 - k, k]);
        let m = 1e9; for (const [i, j] of e) { const dx = px - i * bx - j * cx, dy = py - i * by - j * cy, dz = pz - i * bz - j * cz, d = dx * dx + dy * dy + dz * dz; if (d < m) { m = d; u = i; w = j; } }
      }
      const dx = px - u * bx - w * cx, dy = py - u * by - w * cy, dz = pz - u * bz - w * cz, d = dx * dx + dy * dy + dz * dz; if (d < best) best = d;
    }
    sum += best; worst = Math.max(worst, best); n++;
  }
  return [Math.sqrt(sum / n), Math.sqrt(worst)];
}
// pieces of the picture that belong together: corners joined by triangles, or lying on the same spot of the body and of the picture
function islands(src, v, n) {
  const up = new Int32Array(n).map((_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, seen = new Map();
  for (const i of new Set(src)) { const k = [0, 1, 2].map(a => Math.round(v[i * W + a] * 1e4)).join() + ',' + Math.round(v[i * W + 6] * 2048) + ',' + Math.round(v[i * W + 7] * 2048); if (seen.has(k)) up[top(i)] = top(seen.get(k)); else seen.set(k, i); }
  for (let i = 0; i < src.length; i += 3) { up[top(src[i + 1])] = top(src[i]); up[top(src[i + 2])] = top(src[i]); }
  const by = new Map(); for (const i of new Set(src)) { const k = top(i); if (!by.has(k)) by.set(k, []); by.get(k).push(i); } return { top, by };
}
// a rough mesh may join corners of two different pieces, and the picture smears between them: give all three corners to one piece, and turn the faces outward.
// A corner keeps its place on the body, so that no hole opens; `more` takes the corners that this adds
function mend(r, src, v, n, more) {
  const { top, by } = islands(src, v, n), near = new Map(), made = new Map(), out = [];
  const stand = (i, j) => { if (i === j || Math.hypot(v[j * W] - v[i * W], v[j * W + 1] - v[i * W + 1], v[j * W + 2] - v[i * W + 2]) < 1e-5) return j; const key = i * 1e6 + j; if (!made.has(key)) { const c = v.slice(j * W, j * W + W); c.set(v.subarray(i * W, i * W + 3)); made.set(key, n + more.length); more.push(c); } return made.get(key); };
  const at = (i, k) => { const key = i * 4096 + k % 4096 + k * 1e7; if (near.has(key)) return near.get(key); let best = [1e9, i]; for (const j of by.get(k)) { const d = Math.hypot(v[j * W] - v[i * W], v[j * W + 1] - v[i * W + 1], v[j * W + 2] - v[i * W + 2]); if (d < best[0]) best = [d, j]; } near.set(key, best); return best; };
  for (let i = 0; i < r.length; i += 3) {
    let t = [r[i], r[i + 1], r[i + 2]]; const own = [...new Set(t.map(top))];
    if (own.length > 1) { let best = null; for (const k of own) { const q = t.map(c => at(c, k)), d = q[0][0] + q[1][0] + q[2][0]; if (!best || d < best[0]) best = [d, q.map((a, j) => stand(t[j], a[1]))]; } if (best) t = best[1]; }
    const P = t.map(c => c < n ? v.slice(c * W, c * W + 3) : more[c - n]), a = [0, 1, 2].map(k => P[1][k] - P[0][k]), b = [0, 1, 2].map(k => P[2][k] - P[0][k]), g = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    let s = 0; for (const c of t) for (let k = 0; k < 3; k++) s += g[k] * (c < n ? v[c * W + 3 + k] : more[c - n][3 + k]); if (s < 0) t = [t[0], t[2], t[1]];
    // a wide face can cut across a bay of its piece, where the picture is blank: then it takes the colour of the cloth under its middle
    const val = c => c < n ? v.subarray(c * W, c * W + W) : more[c - n], Q = t.map(val), mid = [0, 1, 2].map(k => (Q[0][k] + Q[1][k] + Q[2][k]) / 3), uv = [6, 7].map(k => (Q[0][k] + Q[1][k] + Q[2][k]) / 3), home = own.length > 1 ? null : by.get(own[0]);
    let list = home; if (!list) { const u0 = Q[0]; let k0 = own[0], d0 = 1e9; for (const k of own) for (const j of by.get(k)) { const d = Math.abs(v[j * W + 6] - u0[6]) + Math.abs(v[j * W + 7] - u0[7]); if (d < d0) { d0 = d; k0 = k; } } list = by.get(k0); }
    let b0 = 1e9, j0 = -1; for (const j of list) { const d = Math.hypot(v[j * W] - mid[0], v[j * W + 1] - mid[1], v[j * W + 2] - mid[2]); if (d < b0) { b0 = d; j0 = j; } }
    if (Math.hypot(v[j0 * W + 6] - uv[0], v[j0 * W + 7] - uv[1]) > .030) t = t.map((c, i) => { const q = Float32Array.from(Q[i]); q[6] = v[j0 * W + 6] + (Q[i][6] - uv[0]) * .06; q[7] = v[j0 * W + 7] + (Q[i][7] - uv[1]) * .06; more.push(q); return n + more.length - 1; });
    out.push(...t);
  }
  return new Uint32Array(out);
}
for (const id of ids) {
  horse = big.includes(id);
  const v = new Float32Array(fs.readFileSync(`${dir}/${id}.v`).buffer.slice(0)), idx = new Uint32Array(new Uint8Array(fs.readFileSync(`${dir}/${id}.i`)).buffer), n = v.length / W;
  for (let l = 0; l < 5; l++) {
    const parts = Array.from({ length: 8 }, () => []);
    for (let i = 0; i < idx.length; i += 3) parts[slot(v, idx[i])].push(idx[i], idx[i + 1], idx[i + 2]);
    const pos = new Float32Array(n * 3), att = new Float32Array(n * 5);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = v[i * W + k]; att[i * 5 + k] = v[i * W + 3 + k]; } att[i * 5 + 3] = v[i * W + 6]; att[i * 5 + 4] = v[i * W + 7]; }
    let out = [], loose = 0; const more = []; const got = [];
    parts.forEach((p, k) => {
      if (!p.length || (l && !goal[l][k])) return;
      const want = l ? Math.min(p.length, Math.max(goal[l][k], k === 2 || k === 1 ? p.length / 3 * [1, .22, .105, .045, .020][l] : 0) * (big.includes(id) ? [1, 1.7, 1.9, 2.2, 2.2][l] : 1) * 3 | 0) : p.length, src = new Uint32Array(p); let r = src;
      if (want < p.length) {
        const w = l > 2 ? [.05, .05, .05, .2, .2] : [.35, .35, .35, 1, 1], tries = [];
        for (const f of [[], ['Prune']]) { tries.push(S.simplifyWithAttributes(src, pos, 3, att, 5, w, null, want, 1, f)[0]); tries.push(S.simplify(src, pos, 3, want, 1, f)[0]); tries.push(S.simplify(src, pos, 3, Math.min(p.length, Math.round(want * 1.25 / 3) * 3), .05, f)[0]); }
        if (l >= 2) {      // without the seams of the picture the surface is whole and gives a much better light copy
          const spot = new Map(), one = src.map(q => { const k = [0, 1, 2].map(a => Math.round(pos[q * 3 + a] * 2e4)).join(); if (!spot.has(k)) spot.set(k, q); return spot.get(k); }), solid = [];
          for (let i = 0; i < one.length; i += 3) if (one[i] !== one[i + 1] && one[i + 1] !== one[i + 2] && one[i] !== one[i + 2]) solid.push(one[i], one[i + 1], one[i + 2]);
          for (const f of [[], ['Prune']]) for (const m of [1, .8]) tries.push(S.simplify(new Uint32Array(solid), pos, 3, Math.min(solid.length, Math.round(want * m / 3) * 3), 1, f)[0]);
        }
        const plain = 6, kind = tries.length;
        if (l >= 3) {      // the rough way may pick any corner it is given, so it is given only those of this part
          const own = [...new Set(p)], at = new Map(own.map((q, j) => [q, j])), few = new Float32Array(own.length * 3); own.forEach((q, j) => few.set(pos.subarray(q * 3, q * 3 + 3), j * 3));
          tries.push(S.simplifySloppy(src.map(q => at.get(q)), few, 3, null, want, 1)[0].map(q => own[q]));
        }
        const full = area(src, pos), cost = x => Math.abs(Math.log((x.length + 1) / want)) * (l < 3 ? .5 : l === 3 ? 1 : 2.2) + 7 * Math.max(0, Math.abs(1 - area(x, pos) / full) - (k === 3 ? .3 : .06)) + (k === 3 ? 0 : (q => q[0] / [1, .004, .007, .012, .026][l] * .7 + q[1] / [1, .03, .045, .065, .12][l] * .6)(stray(x, src, pos)));
        const pick = tries.map((x, j) => [cost(x) + (j >= kind ? 2.4 : 0), x, j]).sort((x, y) => x[0] - y[0])[0]; r = pick[1]; if (k !== 3 && l > 1) { const q = stray(r, src, pos); if (q[1] > [1, .03, .06, .11, .2][l]) console.log(id, 'level', l, 'part', k, 'way', pick[2], 'of', tries.length, 'triangles', r.length / 3, 'rms', q[0].toFixed(4), 'worst', q[1].toFixed(3)); }
        if (l >= 3 || pick[2] >= plain) r = mend(r, src, v, n, more);
      }
      const q = tidy(r); if (k === 3 && !horse) loose = q.length; got[k] = q;
    });
    // hair and lashes last: they are cut out by their picture and drawn on their own
    got.forEach((q, k) => { if (k !== 3) out.push(...q); }); if (got[3]) out.push(...got[3]);
    const map = new Map(), ii = new Uint32Array(out.map(i => { if (!map.has(i)) map.set(i, map.size); return map.get(i); })), vv = new Float32Array(map.size * W);
    for (const [a, b] of map) vv.set(a < n ? v.subarray(a * W, a * W + W) : more[a - n], b * W);
    fs.writeFileSync(`${dir}/${id}.${l}.v`, Buffer.from(vv.buffer)); fs.writeFileSync(`${dir}/${id}.${l}.i`, Buffer.from(ii.buffer)); fs.writeFileSync(`${dir}/${id}.${l}.n`, String(horse ? (got[3] || []).length : loose));
  }
}
