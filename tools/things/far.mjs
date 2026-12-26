// a light copy of a mesh: node far.mjs <base> <triangles> <path to meshoptimizer>; reads base.v/.i (10 floats: place, normal, uv, part, ao)
import fs from 'fs';
const [base, want, lib] = process.argv.slice(2), { MeshoptSimplifier: S } = await import(lib); await S.ready;
const v = new Float32Array(fs.readFileSync(base + '.v').buffer.slice(0)), idx = new Uint32Array(new Uint8Array(fs.readFileSync(base + '.i')).buffer), n = v.length / 10, pos = new Float32Array(n * 3), att = new Float32Array(n * 5), parts = {};
for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = v[i * 10 + k]; att[i * 5 + k] = v[i * 10 + 3 + k]; } att[i * 5 + 3] = v[i * 10 + 6]; att[i * 5 + 4] = v[i * 10 + 7]; }
for (let i = 0; i < idx.length; i += 3) (parts[v[idx[i] * 10 + 8]] ??= []).push(idx[i], idx[i + 1], idx[i + 2]);
const out = [];
for (const [k, p] of Object.entries(parts)) { const src = new Uint32Array(p), goal = Math.max(60, Math.round(p.length / idx.length * want)) * 3 * (k === '0' ? 1.25 : .7) | 0, t = goal - goal % 3; if (p.length <= t) { out.push(...p); continue; } const a = S.simplifyWithAttributes(src, pos, 3, att, 5, [.3, .3, .3, 2, 2], null, t, 1, ['Prune'])[0], b = S.simplifySloppy(src, pos, 3, null, t, 1)[0]; out.push(...(a.length <= t * 1.6 ? a : b)); }
const map = new Map(), ii = new Uint32Array(out.map(i => { if (!map.has(i)) map.set(i, map.size); return map.get(i); })), vv = new Float32Array(map.size * 10); for (const [a, b] of map) vv.set(v.subarray(a * 10, a * 10 + 10), b * 10);
fs.writeFileSync(base + '.fv', Buffer.from(vv.buffer)); fs.writeFileSync(base + '.fi', Buffer.from(ii.buffer)); console.log(ii.length / 3, 'triangles');
