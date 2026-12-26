#define main bake_main
#include "bake.c"
#undef main
static float (*UV)[6]; static int *M; static unsigned char *X;
static V look(int id, V hit, float *al) {
  Tri *t = &T[id]; V q = sub(hit, t->a); float a = dot(t->e1, t->e1), b = dot(t->e1, t->e2), c = dot(t->e2, t->e2), d = dot(q, t->e1), e = dot(q, t->e2), k = a * c - b * b; float u = (c * d - b * e) / k, w = (a * e - b * d) / k;
  float *z = UV[id], s = z[0] + u * (z[2] - z[0]) + w * (z[4] - z[0]), r = z[1] + u * (z[3] - z[1]) + w * (z[5] - z[1]); int m = M[id]; *al = 1; if (m >= 48 || m < 0) return v3(.5, .5, .5);
  if (m == 1) { s = hit.x * .21f; r = hit.y * .21f; }
  int i = (int)((s - floorf(s)) * 256) & 255, j = (int)((r - floorf(r)) * 256) & 255; unsigned char *o = X + ((m * 256 + j) * 256 + i) * 4; *al = o[3] / 255.f; return v3(o[0] / 255.f, o[1] / 255.f, o[2] / 255.f); }
int main(int argc, char **a) {
  FILE *f = fopen(a[1], "rb"); uint32_t n; if (fread(&n, 4, 1, f) != 1) return 1; float *r = malloc((size_t)n * 76); if (fread(r, 76, n, f) != n) return 1; fclose(f); X = malloc(48 * 262144); f = fopen(a[2], "rb"); if (fread(X, 262144, 48, f) != 48) return 1; fclose(f);
  T = malloc(n * sizeof(Tri)); order = malloc(n * 4); B = malloc(2 * n * sizeof(Node)); cen = malloc(12 * n); bl = malloc(12 * n); bh = malloc(12 * n); UV = malloc(n * 24); M = malloc(n * 4);
  for (uint32_t i = 0; i < n; i++) { float *q = r + i * 19; V p0 = v3(q[0], q[1], q[2]); T[i].a = p0; T[i].e1 = sub(v3(q[3], q[4], q[5]), p0); T[i].e2 = sub(v3(q[6], q[7], q[8]), p0); T[i].n = norm(cross(T[i].e1, T[i].e2)); T[i].alb = v3(q[15], q[16], q[17]); T[i].op = 1; memcpy(UV[i], q + 9, 24); M[i] = (int)q[18];
    for (int k = 0; k < 3; k++) { float x = q[k], y = q[3 + k], z = q[6 + k]; bl[i][k] = fminf(x, fminf(y, z)); bh[i][k] = fmaxf(x, fmaxf(y, z)); cen[i][k] = (bl[i][k] + bh[i][k]) * .5f; } order[i] = i; }
  nB = 1; build(0, 0, n); enum { WW = 1980, HH = 1980, S = 6 };      /* three pixels a metre */ unsigned char *out = malloc(WW * HH * 3); V sun = norm(v3(-.45f, -.38f, .95f));
#pragma omp parallel for schedule(dynamic, 8)
  for (int j = 0; j < HH; j++) for (int i = 0; i < WW; i++) { uint32_t s = 9 + j * 7919 + i * 104729; V sum = {0, 0, 0};
      for (int k = 0; k < S; k++) { V o = v3(-230 + (i + rf(&s)) / 3, 270 - (j + rf(&s)) / 3, 320), d = v3(0, 0, -1), col = v3(.3, .3, .3); 
        for (int step = 0; step < 6; step++) { Hit h = cast(o, d, 700, 0, &s); if (h.id < 0) break; V p = add(o, mul(d, h.t)); float al; V t = look(h.id, p, &al); if (M[h.id] == 19 && al < .43f) { o = add(p, mul(d, .01f)); continue; }
          V nn = T[h.id].n; if (nn.z < 0) nn = mul(nn, -1); V al3 = had(t, T[h.id].alb); if (M[h.id] == 1) al3 = mul(add(al3, v3(.10f, .10f, .105f)), .85f); int gl_ = M[h.id] == 4 || M[h.id] == 5 || M[h.id] == 6 || M[h.id] == 13 || M[h.id] == 38; if (gl_ && nn.z > .5f) al3 = v3(.52f, .51f, .49f);
          float lit = cast(add(p, mul(nn, .02f)), sun, 400, 1, &s).id < 0 ? fmaxf(dot(nn, sun), 0) : 0, amb = .40f; V w = hemi(nn, rf(&s), 6.2831853f * rf(&s)); if (cast(add(p, mul(nn, .02f)), w, 14, 1, &s).id >= 0) amb *= .35f;
          col = had(al3, v3(amb + lit * .92f, amb + lit * .88f, amb * 1.12f + lit * .80f)); break; }
        sum = add(sum, col); }
      unsigned char *q = out + (j * WW + i) * 3; float g[3] = {sum.x / S, sum.y / S, sum.z / S}; for (int k = 0; k < 3; k++) { float x = g[k] * 1.12f; q[k] = x > 1 ? 255 : (int)(255 * x); } }
  f = fopen(a[3], "wb"); fwrite(out, 3, WW * HH, f); fclose(f); return 0; }
