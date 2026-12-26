/* Ray helpers for the character builder: gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC rays.c -lm -o ../../work/rays.so */
#define main bake_main
#include "bake.c"
#undef main
static void load(const float *q, int n) {
  T = realloc(T, n * sizeof(Tri)); order = realloc(order, n * 4); B = realloc(B, 2 * n * sizeof(Node)); cen = realloc(cen, 12 * n); bl = realloc(bl, 12 * n); bh = realloc(bh, 12 * n);
  for (int i = 0; i < n; i++, q += 9) { V a = v3(q[0], q[1], q[2]); T[i].a = a; T[i].e1 = sub(v3(q[3], q[4], q[5]), a); T[i].e2 = sub(v3(q[6], q[7], q[8]), a); T[i].op = 1; T[i].n = norm(cross(T[i].e1, T[i].e2));
    for (int k = 0; k < 3; k++) { float x = q[k], y = q[3 + k], z = q[6 + k]; bl[i][k] = fminf(x, fminf(y, z)) - 1e-5f; bh[i][k] = fmaxf(x, fmaxf(y, z)) + 1e-5f; cen[i][k] = (bl[i][k] + bh[i][k]) * .5f; } order[i] = i; }
  nB = 1; build(0, 0, n);
}
/* distance along +normal to the first surface */
void reach(const float *tri, int n, const float *p, const float *d, int m, float max, float *out) {
  load(tri, n);
#pragma omp parallel for
  for (int i = 0; i < m; i++) { uint32_t s = 3 + i; V o = v3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]), w = v3(d[i * 3], d[i * 3 + 1], d[i * 3 + 2]); Hit h = cast(o, w, max, 0, &s); out[i] = h.id < 0 ? max : h.t; }
}
/* openness of every point, distance-weighted up to max */
void ambient(const float *tri, int n, const float *p, const float *d, int m, float max, int rays, float *out) {
  load(tri, n);
#pragma omp parallel for schedule(dynamic, 64)
  for (int i = 0; i < m; i++) { uint32_t s = 77 + i * 2654435761u; V nn = v3(d[i * 3], d[i * 3 + 1], d[i * 3 + 2]), o = add(v3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]), mul(nn, max * .004f)); float a = rf(&s), sum = 0;
    for (int k = 0; k < rays; k++) { V w = hemi(nn, (k + .5f) / rays, 6.2831853f * fmodf(k * .61803398f + a, 1)); Hit h = cast(o, w, max, 0, &s); sum += h.id < 0 ? 1 : sqrtf(h.t / max) * .8f; } out[i] = sum / rays; }
}
