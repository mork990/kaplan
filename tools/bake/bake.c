/* Offline light for the night scene.
 * gcc -O3 -march=native -ffast-math -fopenmp bake.c -lm -o ../../work/bake
 * work/bake work/scene.bin work/lamps.txt work/grade.f32 work/out
 *
 * Writes: ground.f32  (N*N*3 light arriving on the street, direct + bounced)
 *         height.f32  (H*H surface height)
 *         probe.f32   (PX*PY*PZ*7: mean colour, direction, inside-solid fraction)
 */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float x, y, z; } V;
static V v3(float x, float y, float z) { V a = {x, y, z}; return a; }
static V add(V a, V b) { return v3(a.x + b.x, a.y + b.y, a.z + b.z); }
static V sub(V a, V b) { return v3(a.x - b.x, a.y - b.y, a.z - b.z); }
static V mul(V a, float s) { return v3(a.x * s, a.y * s, a.z * s); }
static V had(V a, V b) { return v3(a.x * b.x, a.y * b.y, a.z * b.z); }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V cross(V a, V b) { return v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static V norm(V a) { return mul(a, 1.f / sqrtf(dot(a, a) + 1e-20f)); }

typedef struct { V a, e1, e2, n, alb, em; float op; } Tri;
typedef struct { float lo[3], hi[3]; int left, n; } Node;
typedef struct { V p, c, aim; float cut; int flood; } Lamp;     /* flood: a tilted panel with a wide beam; otherwise a street lamp looking down */
static Tri *T; static int nT, *order; static Node *B; static int nB; static Lamp L[512]; static int nL;
static float (*cen)[3], (*bl)[3], (*bh)[3];

static void grow(float *lo, float *hi, const float *a, const float *b) {
  for (int k = 0; k < 3; k++) { if (a[k] < lo[k]) lo[k] = a[k]; if (b[k] > hi[k]) hi[k] = b[k]; }
}
static void build(int id, int s, int n) {
  Node *N = &B[id]; float cl[3] = {1e9, 1e9, 1e9}, ch[3] = {-1e9, -1e9, -1e9};
  for (int k = 0; k < 3; k++) { N->lo[k] = 1e9; N->hi[k] = -1e9; }
  for (int i = s; i < s + n; i++) { int t = order[i]; grow(N->lo, N->hi, bl[t], bh[t]); grow(cl, ch, cen[t], cen[t]); }
  N->left = s; N->n = n; if (n <= 4) return;
  float best = 1e30f; int ax = -1, bs = 0; enum { K = 16 };
  for (int a = 0; a < 3; a++) {
    float w = ch[a] - cl[a]; if (w < 1e-5f) continue;
    int cnt[K] = {0}; float lo[K][3], hi[K][3];
    for (int k = 0; k < K; k++) for (int j = 0; j < 3; j++) { lo[k][j] = 1e9; hi[k][j] = -1e9; }
    for (int i = s; i < s + n; i++) { int t = order[i], k = (int)((cen[t][a] - cl[a]) / w * K * .9999f); cnt[k]++; grow(lo[k], hi[k], bl[t], bh[t]); }
    float ra[K]; int rc[K]; float l[3] = {1e9, 1e9, 1e9}, h[3] = {-1e9, -1e9, -1e9}; int c = 0;
#define AREA(l, h) ((h[0]-l[0])*(h[1]-l[1])+(h[1]-l[1])*(h[2]-l[2])+(h[2]-l[2])*(h[0]-l[0]))
    for (int k = K - 1; k > 0; k--) { if (cnt[k]) grow(l, h, lo[k], hi[k]); c += cnt[k]; rc[k] = c; ra[k] = c ? AREA(l, h) : 0; }
    for (int j = 0; j < 3; j++) { l[j] = 1e9; h[j] = -1e9; } c = 0;
    for (int k = 0; k < K - 1; k++) { if (cnt[k]) grow(l, h, lo[k], hi[k]); c += cnt[k]; if (!c || !rc[k + 1]) continue;
      float q = AREA(l, h) * c + ra[k + 1] * rc[k + 1]; if (q < best) { best = q; ax = a; bs = k; } }
  }
  if (ax < 0) return;
  float w = ch[ax] - cl[ax]; int i = s, j = s + n - 1;
  while (i <= j) { int k = (int)((cen[order[i]][ax] - cl[ax]) / w * K * .9999f); if (k <= bs) i++; else { int t = order[i]; order[i] = order[j]; order[j--] = t; } }
  int m = i - s; if (!m || m == n) return;
  int c0 = nB; nB += 2; N->left = c0; N->n = 0; build(c0, s, m); build(c0 + 1, s + m, n - m);
}
typedef struct { float t; int id; } Hit;
static inline uint32_t rnd(uint32_t *s) { uint32_t x = *s; x ^= x << 13; x ^= x >> 17; x ^= x << 5; return *s = x; }
static inline float rf(uint32_t *s) { return (rnd(s) >> 8) * (1.f / 16777216.f); }
/* any=1: stop at the first blocker */
static Hit cast(V o, V d, float tmax, int any, uint32_t *rs) {
  Hit h = {tmax, -1}; int st[64], sp = 0; st[sp++] = 0; float id[3] = {1 / (fabsf(d.x) < 1e-9f ? 1e-9f : d.x), 1 / (fabsf(d.y) < 1e-9f ? 1e-9f : d.y), 1 / (fabsf(d.z) < 1e-9f ? 1e-9f : d.z)}, oo[3] = {o.x, o.y, o.z};
#define BOX(M, tn) { float t0 = 0, t1 = h.t; for (int k = 0; k < 3; k++) { float p = ((M)->lo[k] - oo[k]) * id[k], q = ((M)->hi[k] - oo[k]) * id[k]; float mn = p < q ? p : q, mx = p < q ? q : p; if (mn > t0) t0 = mn; if (mx < t1) t1 = mx; } tn = t0 <= t1 ? t0 : 1e30f; }
  while (sp) {
    Node *N = &B[st[--sp]];
    if (N->n) {
      for (int i = N->left; i < N->left + N->n; i++) {
        Tri *t = &T[order[i]]; V p = cross(d, t->e2); float det = dot(t->e1, p); if (fabsf(det) < 1e-12f) continue;
        float inv = 1 / det; V s = sub(o, t->a); float u = dot(s, p) * inv; if (u < 0 || u > 1) continue;
        V q = cross(s, t->e1); float v = dot(d, q) * inv; if (v < 0 || u + v > 1) continue;
        float x = dot(t->e2, q) * inv; if (x < 1e-4f || x >= h.t) continue;
        if (t->op < 1 && rf(rs) > t->op) continue;
        h.t = x; h.id = order[i]; if (any) return h;
      }
    } else {
      float a, b; Node *l = &B[N->left], *r = l + 1; BOX(l, a) BOX(r, b)
      int near = N->left, far = near + 1; if (b < a) { int t = near; near = far; far = t; float q = a; a = b; b = q; }
      if (b < h.t) st[sp++] = far; if (a < h.t) st[sp++] = near;
    }
  }
  return h;
}
static inline V lampLight(int i, V p, V *dir, float *dist) {
  V q = sub(L[i].p, p); float d2 = dot(q, q), d = sqrtf(d2); q = mul(q, 1 / d); *dir = q; *dist = d;
  if (L[i].flood) { float a = -dot(q, L[i].aim), x = (a - .05f) / .75f; if (x <= 0) return v3(0, 0, 0); if (x > 1) x = 1; x = x * x * (3 - 2 * x); return mul(L[i].c, x / (d2 + .02f)); }
  float c = q.z; if (c < .13f) return v3(0, 0, 0);
  float x = (c - .13f) / .30f; if (x > 1) x = 1; x = x * x * (3 - 2 * x);
  float wing = 1.f + .85f * (1 - c * c);                      /* street optics push light sideways */
  return mul(L[i].c, x * wing / (d2 + .02f));
}
static V sky(V d) { float z = d.z < 0 ? 0 : d.z, h = powf(1 - z, 3); return v3(.0060f + .020f * h, .0066f + .0125f * h, .0098f + .0085f * h); }
/* light arriving at a point facing n from the lamps; soft=number of shadow rays */
static V direct(V p, V n, int soft, uint32_t *rs) {
  V sum = {0, 0, 0}; for (int i = 0; i < nL; i++) {
    float dx = L[i].p.x - p.x, dy = L[i].p.y - p.y; if (dx * dx + dy * dy > L[i].cut * L[i].cut) continue;
    V w; float d; V e = lampLight(i, p, &w, &d); float c = dot(w, n); if (c <= 0 || (e.x + e.y + e.z) * c < .008f) continue;
    int hit = 0, m = soft > 4 ? 4 : soft; float a0 = rf(rs);
    for (int k = 0; k < soft; k++) {
      if (k == m && (hit == 0 || hit == m)) { soft = soft; break; }
      float a = 6.2831853f * (k * .61803f + a0), r = .21f * sqrtf((k + rf(rs)) / soft); V q = v3(L[i].p.x + r * cosf(a), L[i].p.y + r * sinf(a), L[i].p.z);
      V o = sub(q, p); float l = sqrtf(dot(o, o)); hit += cast(p, mul(o, 1 / l), l - .35f, 1, rs).id >= 0; if (k + 1 > m) m = k + 1;
    }
    sum = add(sum, mul(e, c * (1 - (float)hit / m)));
  }
  return sum;
}
/* one lamp, chosen in proportion to what it would add if nothing stood in the way */
static V pick(V p, V n, uint32_t *rs) {
  V w, best = {0, 0, 0}, bd = {0, 0, 1}; float d, total = 0, bw = 0, bl_ = 0;
  for (int i = 0; i < nL; i++) {
    float dx = L[i].p.x - p.x, dy = L[i].p.y - p.y; if (dx * dx + dy * dy > L[i].cut * L[i].cut) continue;
    V e = lampLight(i, p, &w, &d); float c = dot(w, n); if (c <= 0) continue; float k = (e.x + e.y + e.z) * c; if (k <= 0) continue;
    total += k; if (rf(rs) * total < k) { best = mul(e, c); bw = k; bd = w; bl_ = d; }
  }
  if (total <= 0 || cast(p, bd, bl_ - .35f, 1, rs).id >= 0) return v3(0, 0, 0);
  return mul(best, total / bw);
}
static V surfel(V o, V d, Hit h, uint32_t *rs) {
  if (h.id < 0) return sky(d);
  Tri *t = &T[h.id]; V n = t->n; int back = dot(n, d) > 0; if (back) n = mul(n, -1);
  V p = add(add(o, mul(d, h.t)), mul(n, .004f)); V e = pick(p, n, rs);
  e = add(e, v3(.030f, .025f, .022f));                        /* stand-in for further bounces */
  return add(t->em, had(t->alb, mul(e, .3183f)));
}
static V hemi(V n, float u, float a) {
  float r = sqrtf(u); V t = norm(fabsf(n.z) < .9f ? cross(n, v3(0, 0, 1)) : cross(n, v3(1, 0, 0))), b = cross(n, t);
  return norm(add(add(mul(t, r * cosf(a)), mul(b, r * sinf(a))), mul(n, sqrtf(1 - u))));
}
static void dump(const char *dir, const char *f, void *d, size_t n) { char s[512]; snprintf(s, 512, "%s/%s", dir, f); FILE *o = fopen(s, "wb"); fwrite(d, 4, n, o); fclose(o); }
enum { N = 2048, Q = 512, PX = 128, PY = 128, PZ = 12 };
static const float X0 = -116, Y0 = -88, SIZE = 160;
int main(int c, char **a) {
  FILE *f = fopen(a[1], "rb"); uint32_t n; if (fread(&n, 4, 1, f) != 1) return 1; nT = n; float *r = malloc((size_t)n * 64);
  if (fread(r, 64, n, f) != n) return 1; fclose(f);
  T = malloc(n * sizeof(Tri)); order = malloc(n * 4); B = malloc(2 * n * sizeof(Node)); cen = malloc(12 * n); bl = malloc(12 * n); bh = malloc(12 * n);
  for (uint32_t i = 0; i < n; i++) { float *q = r + i * 16; V p0 = v3(q[0], q[1], q[2]), p1 = v3(q[3], q[4], q[5]), p2 = v3(q[6], q[7], q[8]);
    T[i].a = p0; T[i].e1 = sub(p1, p0); T[i].e2 = sub(p2, p0); T[i].n = norm(cross(T[i].e1, T[i].e2)); T[i].alb = v3(q[9], q[10], q[11]); T[i].em = v3(q[12], q[13], q[14]); T[i].op = q[15];
    for (int k = 0; k < 3; k++) { float x = q[k], y = q[3 + k], z = q[6 + k]; bl[i][k] = fminf(x, fminf(y, z)); bh[i][k] = fmaxf(x, fmaxf(y, z)); cen[i][k] = (bl[i][k] + bh[i][k]) * .5f; } order[i] = i; }
  nB = 1; build(0, 0, n); fprintf(stderr, "bvh %d nodes\n", nB);
  f = fopen(a[2], "r"); while (fscanf(f, "%f %f %f %f %f %f %f", &L[nL].p.x, &L[nL].p.y, &L[nL].p.z, &L[nL].c.x, &L[nL].c.y, &L[nL].c.z, &L[nL].cut) == 7) { Lamp *l = &L[nL]; l->flood = l->cut < 0; if (l->flood) { l->cut = -l->cut; if (fscanf(f, "%f %f %f", &l->aim.x, &l->aim.y, &l->aim.z) != 3) return 1; } nL++; } fclose(f);
  float *gr = malloc(4 * Q * Q); f = fopen(a[3], "rb"); if (fread(gr, 4, Q * Q, f) != Q * Q) return 1; fclose(f);
  /* street surface under every coarse cell */
  float *hz = malloc(4 * Q * Q);
#pragma omp parallel for schedule(dynamic, 4)
  for (int j = 0; j < Q; j++) for (int i = 0; i < Q; i++) { uint32_t s = 7 + j * 7919 + i * 104729; float x = X0 + (i + .5f) * SIZE / Q, y = Y0 + (j + .5f) * SIZE / Q, g = gr[j * Q + i];
      Hit h = cast(v3(x, y, g + .42f), v3(0, 0, -1), 1.2f, 0, &s); hz[j * Q + i] = h.id >= 0 ? g + .42f - h.t : g; }
  dump(a[4], "height.f32", hz, Q * Q);
  float *ind = calloc(Q * Q * 3, 4), *dir = calloc((size_t)N * N * 3, 4);
#pragma omp parallel for schedule(dynamic, 2)
  for (int j = 0; j < Q; j++) for (int i = 0; i < Q; i++) { uint32_t s = 91 + j * 15731 + i * 789221; V sum = {0, 0, 0}; enum { M = 196 }; V p = v3(X0 + (i + .5f) * SIZE / Q, Y0 + (j + .5f) * SIZE / Q, hz[j * Q + i] + .03f);
      float o1 = rf(&s), o2 = rf(&s); for (int k = 0; k < M; k++) { V o = v3(p.x + (rf(&s) - .5f) * SIZE / Q, p.y + (rf(&s) - .5f) * SIZE / Q, p.z); V d = hemi(v3(0, 0, 1), fmodf((k + .5f) / M + o1, 1), 6.2831853f * fmodf(k * .61803398f + o2, 1)); sum = add(sum, surfel(o, d, cast(o, d, 600, 0, &s), &s)); }
      float *q = ind + (j * Q + i) * 3; q[0] = sum.x * 3.14159f / M; q[1] = sum.y * 3.14159f / M; q[2] = sum.z * 3.14159f / M; }
  dump(a[4], "indirect.f32", ind, Q * Q * 3); fprintf(stderr, "bounce done\n");
#pragma omp parallel for schedule(dynamic, 4)
  for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) { uint32_t s = 17 + j * 6101 + i * 49999; float x = X0 + (i + .5f) * SIZE / N, y = Y0 + (j + .5f) * SIZE / N, u = (i + .5f) / N * Q - .5f, w = (j + .5f) / N * Q - .5f;
      int A = (int)floorf(u + .5f), C = (int)floorf(w + .5f); if (A < 0) A = 0; if (A > Q - 1) A = Q - 1; if (C < 0) C = 0; if (C > Q - 1) C = Q - 1; float g = hz[C * Q + A]; Hit h = cast(v3(x, y, g + .3f), v3(0, 0, -1), .8f, 0, &s); if (h.id >= 0) g += .3f - h.t;
      V e = direct(v3(x, y, g + .015f), v3(0, 0, 1), 20, &s); float *q = dir + ((size_t)j * N + i) * 3; q[0] = e.x; q[1] = e.y; q[2] = e.z; }
  dump(a[4], "direct.f32", dir, (size_t)N * N * 3); fprintf(stderr, "direct done\n");
  float *pr = calloc(PX * PY * PZ * 7, 4);
#pragma omp parallel for schedule(dynamic, 2)
  for (int j = 0; j < PY; j++) for (int i = 0; i < PX; i++) for (int k = 0; k < PZ; k++) { uint32_t s = 5 + j * 7717 + i * 93199 + k * 611953; float x = X0 + (i + .5f) * SIZE / PX, y = Y0 + (j + .5f) * SIZE / PY; float z = hz[(j * 4 + 2) * Q + i * 4 + 2] + .3f + 1.15f * k; V o = v3(x, y, z), sum = {0, 0, 0}, ax = {0, 0, 0}; enum { M = 160 }; int bad = 0; float a0 = rf(&s), a1 = rf(&s);
      for (int m = 0; m < M; m++) { float cz = 1 - 2 * (m + a1) / M, rr = sqrtf(fmaxf(0, 1 - cz * cz)), an = 6.2831853f * (m * .61803398f + a0); V d = v3(rr * cosf(an), rr * sinf(an), cz); Hit h = cast(o, d, 600, 0, &s); if (h.id >= 0 && dot(T[h.id].n, d) > 0 && h.t < 3) bad++; V e = mul(surfel(o, d, h, &s), 1.f / M); sum = add(sum, e); ax = add(ax, mul(d, e.x * .3f + e.y * .59f + e.z * .11f)); }
      for (int q = 0; q < nL; q++) { V w; float d, vis = 0; for (int m = 0; m < 5; m++) { V oo = v3(x + (rf(&s) - .5f) * .8f, y + (rf(&s) - .5f) * .8f, z + (rf(&s) - .5f) * .5f); lampLight(q, oo, &w, &d); if (d > L[q].cut) { vis = 0; break; } vis += cast(oo, w, d - .35f, 1, &s).id < 0; } if (vis <= 0) continue;
        V e = mul(lampLight(q, o, &w, &d), vis / 5 / 12.566f); sum = add(sum, e); ax = add(ax, mul(w, e.x * .3f + e.y * .59f + e.z * .11f)); }
      float *q = pr + ((k * PY + j) * PX + i) * 7; q[0] = sum.x; q[1] = sum.y; q[2] = sum.z; q[3] = ax.x; q[4] = ax.y; q[5] = ax.z; q[6] = (float)bad / M; }
  dump(a[4], "probe.f32", pr, PX * PY * PZ * 7); fprintf(stderr, "probes done\n"); return 0; }
