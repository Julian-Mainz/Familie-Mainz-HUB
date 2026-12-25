// Astro räumt auf – Lichtgitter für Depot-01 vorausrechnen (Strahlenverfolgung auf der CPU, läuft nur in der Werkstatt, nie im Spiel).
// Aufruf: backen <ordner> <innen|aussen> <strahlen> <durchgänge>. Liest die Dreiecke aus export.js und raeume.txt (name x0 y0 z0 x1 y1 z1 zelle), schreibt gitter-<art>.bin.
// Je Gitterpunkt: mittlere Helligkeit in Rot, Grün, Blau (L0) und die Richtung, aus der das Licht überwiegend kommt (L1 / L0).
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <string>
#include <algorithm>
#include <thread>
#include <atomic>
#include <fstream>
#include <sstream>
#include <functional>
using namespace std;
struct V { float x = 0, y = 0, z = 0; float operator[](int i) const { return i == 0 ? x : i == 1 ? y : z; } };
static inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static inline V operator*(V a, float k) { return {a.x * k, a.y * k, a.z * k}; }
static inline V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline V norm(V a) { float l = len(a); return l > 0 ? a * (1 / l) : V{0, 1, 0}; }
static inline float lum(V a) { return .2126f * a.x + .7152f * a.y + .0722f * a.z; }
static const float PI = 3.14159265f;
struct Rng { uint64_t s; uint32_t n() { s = s * 6364136223846793005ULL + 1442695040888963407ULL; uint32_t x = ((s >> 18) ^ s) >> 27, r = s >> 59; return (x >> r) | (x << ((-r) & 31)); } float f() { return (n() >> 8) * (1.f / 16777216.f); } };
struct Tri { V a, e1, e2; };
struct Node { V lo, hi; int links, zahl; };
vector<Tri> T; vector<V> C, E; vector<Node> N; vector<int> ord;
template <class F> void parallel(int n, F f) { atomic<int> i{0}; const int st = n > 20000 ? 256 : 1; int k = max(1u, thread::hardware_concurrency()); vector<thread> t; for (int j = 0; j < k; j++) t.emplace_back([&] { for (int q; (q = i.fetch_add(st)) < n;) for (int m = q; m < min(n, q + st); m++) f(m); }); for (auto &x : t) x.join(); }
vector<float> lies(string p) { ifstream f(p, ios::binary); if (!f) { fprintf(stderr, "fehlt: %s\n", p.c_str()); exit(1); } f.seekg(0, ios::end); size_t n = f.tellg(); f.seekg(0); vector<float> v(n / 4); f.read((char *)v.data(), n); return v; }
void bvh() {
    int n = T.size(); vector<V> lo(n), hi(n), mi(n); ord.resize(n);
    for (int i = 0; i < n; i++) { ord[i] = i; V a = T[i].a, b = a + T[i].e1, c = a + T[i].e2; lo[i] = {min({a.x, b.x, c.x}), min({a.y, b.y, c.y}), min({a.z, b.z, c.z})}; hi[i] = {max({a.x, b.x, c.x}), max({a.y, b.y, c.y}), max({a.z, b.z, c.z})}; mi[i] = (lo[i] + hi[i]) * .5f; }
    N.reserve(2 * n); N.push_back({}); struct J { int k, a, b; }; vector<J> st{{0, 0, n}};
    auto fl = [](V a, V b) { V d = b - a; return d.x * d.y + d.y * d.z + d.z * d.x; };
    auto mn = [](V a, V b) { return V{min(a.x, b.x), min(a.y, b.y), min(a.z, b.z)}; }; auto mx = [](V a, V b) { return V{max(a.x, b.x), max(a.y, b.y), max(a.z, b.z)}; };
    while (!st.empty()) { J j = st.back(); st.pop_back(); V L{1e9, 1e9, 1e9}, H{-1e9, -1e9, -1e9}, cl = L, ch = H; for (int i = j.a; i < j.b; i++) { int t = ord[i]; L = mn(L, lo[t]); H = mx(H, hi[t]); cl = mn(cl, mi[t]); ch = mx(ch, mi[t]); }
        N[j.k].lo = L; N[j.k].hi = H; int z = j.b - j.a; if (z <= 3) { N[j.k].links = j.a; N[j.k].zahl = z; continue; }
        float best = 1e30; int ba = 0, bs = 0; const int B = 12;
        for (int ax = 0; ax < 3; ax++) { float c0 = cl[ax], w = ch[ax] - c0; if (w < 1e-5) continue; V bl[B], bh[B]; int bn[B] = {}; for (int b = 0; b < B; b++) { bl[b] = {1e9, 1e9, 1e9}; bh[b] = {-1e9, -1e9, -1e9}; }
            for (int i = j.a; i < j.b; i++) { int t = ord[i], b = min(B - 1, int((mi[t][ax] - c0) / w * B)); bn[b]++; bl[b] = mn(bl[b], lo[t]); bh[b] = mx(bh[b], hi[t]); }
            float ra[B]; int rn[B]; V l{1e9, 1e9, 1e9}, h{-1e9, -1e9, -1e9}; int q = 0; for (int b = B - 1; b > 0; b--) { l = mn(l, bl[b]); h = mx(h, bh[b]); q += bn[b]; ra[b] = q ? fl(l, h) : 0; rn[b] = q; }
            l = {1e9, 1e9, 1e9}; h = {-1e9, -1e9, -1e9}; q = 0; for (int b = 0; b < B - 1; b++) { l = mn(l, bl[b]); h = mx(h, bh[b]); q += bn[b]; if (!q || !rn[b + 1]) continue; float k = fl(l, h) * q + ra[b + 1] * rn[b + 1]; if (k < best) { best = k; ba = ax; bs = b; } } }
        int m; if (best > 1e29) m = (j.a + j.b) / 2; else { float c0 = cl[ba], w = ch[ba] - c0; m = partition(ord.begin() + j.a, ord.begin() + j.b, [&](int t) { return min(B - 1, int((mi[t][ba] - c0) / w * B)) <= bs; }) - ord.begin(); if (m == j.a || m == j.b) m = (j.a + j.b) / 2; }
        int l = N.size(); N.push_back({}); N.push_back({}); N[j.k].links = l; N[j.k].zahl = 0; st.push_back({l, j.a, m}); st.push_back({l + 1, m, j.b}); }
    vector<Tri> t2(n); vector<V> c2(n), e2(n); for (int i = 0; i < n; i++) { t2[i] = T[ord[i]]; c2[i] = C[ord[i]]; e2[i] = E[ord[i]]; } T.swap(t2); C.swap(c2); E.swap(e2);
}
struct Hit { float t; int i; bool hinten; };
bool strahl(V o, V d, float tmax, Hit &h, bool irgend) {
    V inv{1 / (fabsf(d.x) < 1e-9f ? 1e-9f : d.x), 1 / (fabsf(d.y) < 1e-9f ? 1e-9f : d.y), 1 / (fabsf(d.z) < 1e-9f ? 1e-9f : d.z)}; int st[64], p = 0; st[p++] = 0; h.t = tmax; h.i = -1;
    auto box = [&](const Node &n) { float a = (n.lo.x - o.x) * inv.x, b = (n.hi.x - o.x) * inv.x, t0 = min(a, b), t1 = max(a, b); a = (n.lo.y - o.y) * inv.y; b = (n.hi.y - o.y) * inv.y; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b)); a = (n.lo.z - o.z) * inv.z; b = (n.hi.z - o.z) * inv.z; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b)); return t1 >= max(t0, 0.f) && t0 < h.t ? max(t0, 0.f) : 1e30f; };
    while (p) { const Node &n = N[st[--p]]; if (n.zahl) { for (int i = n.links; i < n.links + n.zahl; i++) { const Tri &t = T[i]; V q = cross(d, t.e2); float D = dot(t.e1, q); if (fabsf(D) < 1e-12f) continue; float f = 1 / D; V s = o - t.a; float u = dot(s, q) * f; if (u < 0 || u > 1) continue; V r = cross(s, t.e1); float v = dot(d, r) * f; if (v < 0 || u + v > 1) continue; float w = dot(t.e2, r) * f; if (w > 1e-4f && w < h.t) { h.t = w; h.i = i; h.hinten = D < 0; if (irgend) return true; } } }
        else { float a = box(N[n.links]), b = box(N[n.links + 1]); int l = n.links, r = l + 1; if (a > b) { swap(a, b); swap(l, r); } if (b < 1e29f && p < 63) st[p++] = r; if (a < 1e29f) st[p++] = l; } }
    return h.i >= 0;
}
static inline bool frei(V a, V b) { V d = b - a; float l = len(d); Hit h; return !strahl(a, d * (1 / l), l - 0.02f, h, true); }
struct Lampe { V p, f; float w; };
struct Raum { string name; V a, b; int n[3]; float zelle; size_t ab; };
struct Liste { vector<int> lampen, leucht; vector<float> cdf; float summe = 0; };   // Leuchten in der Nähe
const float FELD = 12, NAH = 16; float VERST = 1;                                      // außen: Listen je Feld von 12 m, Leuchten bis 16 m weit
vector<Lampe> L; vector<Raum> R; vector<Liste> LI; int LF[3]; V LA; vector<V> l0, l1, i0, i1; vector<char> gut; vector<float> flae;
// Beleuchtung an einem Punkt aus den Gittern (nur der indirekte Teil), Richtung n
V ausGitter(const Raum &r, V p, V n) {
    float q[3]; int k[3]; for (int a = 0; a < 3; a++) { float g = (p[a] - r.a[a]) / (r.b[a] - r.a[a]) * r.n[a] - .5f; g = max(0.f, min(g, r.n[a] - 1.001f)); k[a] = int(g); q[a] = g - k[a]; }
    V s0{}, s1{}; for (int c = 0; c < 8; c++) { int x = min(k[0] + (c & 1), r.n[0] - 1), y = min(k[1] + (c >> 1 & 1), r.n[1] - 1), z = min(k[2] + (c >> 2), r.n[2] - 1); float w = (c & 1 ? q[0] : 1 - q[0]) * (c >> 1 & 1 ? q[1] : 1 - q[1]) * (c >> 2 ? q[2] : 1 - q[2]); size_t i = r.ab + x + r.n[0] * (y + (size_t)r.n[1] * z); s0 = s0 + i0[i] * w; s1 = s1 + i1[i] * w; }
    float l = lum(s0); if (l < 1e-6f) return {}; V d = s1 * (1 / l); float m = min(1.f, len(d)), c = m > 1e-4f ? dot(d, n) / m : 0, w = max(0.f, .5f * (1 + c)), e = 1 + 2 * m, a = (1 - m) / (1 + m); return s0 * (PI * (a + (1 - a) * (e + 1) * powf(w, e)));
}
int raumBei(V p) { for (size_t i = 0; i < R.size(); i++) { auto &r = R[i]; if (p.x >= r.a.x && p.x <= r.b.x && p.y >= r.a.y && p.y <= r.b.y && p.z >= r.a.z && p.z <= r.b.z) return i; } return -1; }
bool INNEN; const Liste *liste(int raum, V p) { if (INNEN) return raum >= 0 ? &LI[raum] : nullptr; int k[3]; for (int a = 0; a < 3; a++) { k[a] = int(floorf((p[a] - LA[a]) / FELD)); if (k[a] < 0 || k[a] >= LF[a]) return nullptr; } return &LI[k[0] + LF[0] * (k[1] + LF[1] * k[2])]; }
V SONNE, SONNE_F{4.2f, 3.69f, 3.0f}; const float DIREKT = 0.7f;                   // so viel des Lampenlichts steckt im Gitter, den Rest geben die Lampen im Spiel (Glanz, Relief)
V himmel(V d) { float k = max(0.f, min(1.f, (-d.y - .2f) * 12)); return V{.004f, .005f, .008f} + V{.15f, .145f, .14f} * (INNEN ? k : 2 * k); }   // Sterne, darunter der sonnige Planet
float lampeE(const Lampe &l, float d) { float k = d / l.w; if (k >= 1) return 0; k = 1 - k * k * k * k; return k * k * powf(max(d, .25f), -1.4f); }
// eine Leuchtfläche nach Beitrag auswählen; zurück: Lichtmenge/pdf (ohne Kosinus am Ziel), Richtung in w
V leucht(const Liste &r, V p, Rng &z, V &w, int m = 6) {
    if (r.leucht.empty()) return {}; float s = 0; V bf{}, bp{}; float bg = 0; for (int i = 0; i < m; i++) { float u = z.f() * r.summe; int k = min<int>(r.cdf.size() - 1, lower_bound(r.cdf.begin(), r.cdf.end(), u) - r.cdf.begin()), t = r.leucht[k]; float a = z.f(), b = z.f(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const Tri &q = T[t]; V y = q.a + q.e1 * a + q.e2 * b, n = norm(cross(q.e1, q.e2)), d = y - p; float dd = max(dot(d, d), .01f); float c = fabsf(dot(n, d)) / sqrtf(dd); V f = E[t] * (c / dd); float g = lum(f), pdf = lum(E[t]) / r.summe, wi = g / max(pdf, 1e-12f); s += wi; if (z.f() * s < wi) { bf = f; bp = y; bg = g; } }
    if (bg <= 0) return {}; w = norm(bp - p); if (!frei(p + w * .01f, bp)) return {}; return bf * (s / m / bg);
}
V direktAuf(const Liste *r, V p, V n, Rng &z) {   // Bestrahlung einer getroffenen Fläche
    V e{}; float c = dot(n, SONNE); if (c > 0) { Hit h; if (!strahl(p, SONNE, 500, h, true)) e = e + SONNE_F * c; }
    if (!r) return e; float s = 0; int b = -1; V bf{}, bd{}; for (int i : r->lampen) { V d = L[i].p - p; float l = len(d), k = dot(d, n) / l; if (k <= 0) continue; V f = L[i].f * (lampeE(L[i], l) * k); float g = lum(f); if (g <= 0) continue; s += g; if (z.f() * s < g) { b = i; bf = f * (1 / g); } }
    if (b >= 0 && frei(p, L[b].p + V{z.f() - .5f, z.f() - .5f, z.f() - .5f} * .3f)) e = e + bf * s; V w; V f = leucht(*r, p, z, w, 4); float k = dot(w, n); if (k > 0) e = e + f * (k * VERST); return e;
}
int main(int c, char **v) {
    string o = v[1]; INNEN = string(v[2]) == "innen"; int strahlen = atoi(v[3]), gaenge = atoi(v[4]); { ifstream f(o + "/sonne.txt"); f >> SONNE.x >> SONNE.y >> SONNE.z; SONNE = norm(SONNE); }
    for (const char *t : {"i", "a"}) { auto p = lies(o + "/" + t + "-p.bin"), k = lies(o + "/" + t + "-c.bin"), e = lies(o + "/" + t + "-e.bin"); for (size_t i = 0; i + 8 < p.size(); i += 9) { V a{p[i], p[i + 1], p[i + 2]}, b{p[i + 3], p[i + 4], p[i + 5]}, d{p[i + 6], p[i + 7], p[i + 8]}; Tri q{a, b - a, d - a}; float A = len(cross(q.e1, q.e2)); if (!(A > 1e-9f)) continue; T.push_back(q); C.push_back({k[i / 3], k[i / 3 + 1], k[i / 3 + 2]}); V le{min(6.f, e[i / 3]), min(6.f, e[i / 3 + 1]), min(6.f, e[i / 3 + 2])}; E.push_back(le); } }
    bvh(); flae.resize(T.size()); for (size_t i = 0; i < T.size(); i++) flae[i] = .5f * len(cross(T[i].e1, T[i].e2)); fprintf(stderr, "%zu Dreiecke, %zu Knoten\n", T.size(), N.size());
    { auto l = lies(o + "/licht.bin"); for (size_t i = 0; i + 6 < l.size(); i += 7) L.push_back({{l[i], l[i + 1], l[i + 2]}, {l[i + 3], l[i + 4], l[i + 5]}, l[i + 6]}); }
    { ifstream f(o + "/" + v[2] + ".txt"); string z; while (getline(f, z)) { istringstream s(z); Raum r; s >> r.name >> r.a.x >> r.a.y >> r.a.z >> r.b.x >> r.b.y >> r.b.z >> r.zelle; if (r.name.empty()) continue; R.push_back(r); } }
    size_t ges = 0; for (auto &r : R) { for (int a = 0; a < 3; a++) r.n[a] = max(2, int(roundf((r.b[a] - r.a[a]) / r.zelle))); r.ab = ges; ges += (size_t)r.n[0] * r.n[1] * r.n[2]; }
    // Lampen und Leuchtflächen je Raum
    VERST = INNEN ? 1 : 9; auto fuelle = [&](Liste &l, V a, V b, float nah, float lnah) { auto ab = [&](V p) { V d{max({a.x - p.x, 0.f, p.x - b.x}), max({a.y - p.y, 0.f, p.y - b.y}), max({a.z - p.z, 0.f, p.z - b.z})}; return len(d); };
        for (size_t i = 0; i < L.size(); i++) if (ab(L[i].p) < min(L[i].w, lnah)) l.lampen.push_back(i); for (size_t i = 0; i < T.size(); i++) if (lum(E[i]) > .02f && ab(T[i].a) < nah) { l.leucht.push_back(i); l.summe += lum(E[i]) * flae[i]; l.cdf.push_back(l.summe); } };
    if (INNEN) { LI.resize(R.size()); parallel(R.size(), [&](int i) { fuelle(LI[i], R[i].a, R[i].b, 5, 12); }); }
    else { LA = R[0].a; for (int a = 0; a < 3; a++) LF[a] = int(ceilf((R[0].b[a] - LA[a]) / FELD)); LI.resize(LF[0] * LF[1] * LF[2]); parallel(LI.size(), [&](int i) { V a = LA + V{float(i % LF[0]), float(i / LF[0] % LF[1]), float(i / LF[0] / LF[1])} * FELD; fuelle(LI[i], a, a + V{FELD, FELD, FELD}, NAH, 20); }); }
    fprintf(stderr, "%zu Punkte in %zu Gittern, %zu Lampen\n", ges, R.size(), L.size());
    l0.assign(ges, {}); l1.assign(ges, {}); i0 = l0; i1 = l1; gut.assign(ges, 1); vector<V> d0(ges), d1(ges); vector<V> pos(ges); vector<int> rnr(ges);
    for (size_t q = 0; q < R.size(); q++) { auto &r = R[q]; size_t i = r.ab; for (int z = 0; z < r.n[2]; z++) for (int y = 0; y < r.n[1]; y++) for (int x = 0; x < r.n[0]; x++, i++) { pos[i] = {r.a.x + (x + .5f) * (r.b.x - r.a.x) / r.n[0], r.a.y + (y + .5f) * (r.b.y - r.a.y) / r.n[1], r.a.z + (z + .5f) * (r.b.z - r.a.z) / r.n[2]}; rnr[i] = q; } }
    auto fuellen = [&](vector<V> &a, vector<V> &b, bool glatt) {   // Punkte in Wänden bekommen das Licht ihrer Nachbarn, danach leicht glätten
        for (auto &r : R) { auto I = [&](int x, int y, int z) { return r.ab + x + r.n[0] * (y + (size_t)r.n[1] * z); }; vector<char> g(gut.begin() + r.ab, gut.begin() + r.ab + (size_t)r.n[0] * r.n[1] * r.n[2]);
            for (int m = 0; m < 8; m++) { auto g2 = g; bool was = false; for (int z = 0; z < r.n[2]; z++) for (int y = 0; y < r.n[1]; y++) for (int x = 0; x < r.n[0]; x++) { size_t i = I(x, y, z); if (g[i - r.ab]) continue; V s{}, t{}; float w = 0; for (int e = -1; e < 2; e++) for (int f = -1; f < 2; f++) for (int h = -1; h < 2; h++) { int X = x + h, Y = y + f, Z = z + e; if (X < 0 || Y < 0 || Z < 0 || X >= r.n[0] || Y >= r.n[1] || Z >= r.n[2]) continue; size_t j = I(X, Y, Z); if (!g[j - r.ab]) continue; float k = 1.f / (h * h + f * f + e * e); s = s + a[j] * k; t = t + b[j] * k; w += k; } if (w > 0) { a[i] = s * (1 / w); b[i] = t * (1 / w); g2[i - r.ab] = 1; was = true; } } g = g2; if (!was) break; }
            if (glatt) for (int ax = 0; ax < 3; ax++) { int s = ax == 0 ? 1 : ax == 1 ? r.n[0] : r.n[0] * r.n[1]; vector<V> A(a.begin() + r.ab, a.begin() + r.ab + g.size()), B(b.begin() + r.ab, b.begin() + r.ab + g.size()); for (int z = 0; z < r.n[2]; z++) for (int y = 0; y < r.n[1]; y++) for (int x = 0; x < r.n[0]; x++) { int k = ax == 0 ? x : ax == 1 ? y : z; size_t i = I(x, y, z) - r.ab, l = k > 0 ? i - s : i, h = k < r.n[ax] - 1 ? i + s : i; a[i + r.ab] = (A[l] + A[h] + A[i] * 2) * .25f; b[i + r.ab] = (B[l] + B[h] + B[i] * 2) * .25f; } } } };
    // 1. direktes Licht der Lampen und Leuchtflächen
    parallel(ges, [&](int i) { Rng z{(uint64_t)i * 7919 + 1}; z.n(); V p = pos[i]; const Liste *li = liste(rnr[i], p); if (!li) return; const Liste &r = *li; V s0{}, s1{};
        for (int k : r.lampen) { V d = L[k].p - p; float l = len(d), a = lampeE(L[k], l) * DIREKT; if (a <= 0) continue; int da = 0; const int M = 8; for (int m = 0; m < M; m++) da += frei(p, L[k].p + V{z.f() - .5f, z.f() - .5f, z.f() - .5f} * .5f); if (!da) continue; V f = L[k].f * (a * da / M / (4 * PI)); s0 = s0 + f; s1 = s1 + d * (lum(f) / l); }
        const int M = INNEN ? 48 : 64; for (int m = 0; m < M; m++) { V w{}; V f = leucht(r, p, z, w) * (VERST / M / (4 * PI)); float g = lum(f); const float D = (INNEN ? .5f : 3.f) / M; if (g > D) { f = f * (D / g); g = D; } s0 = s0 + f; s1 = s1 + w * g; } d0[i] = s0; d1[i] = s1; });
    fprintf(stderr, "direkt fertig\n");
    // 2. zurückgeworfenes Licht, in Durchgängen
    for (int g = 0; g < gaenge; g++) { int S = g == gaenge - 1 ? strahlen : max(24, strahlen / 3); vector<V> n0(ges), n1(ges);
        parallel(ges, [&](int i) { Rng z{(uint64_t)i * 104729 + g * 31 + 7}; z.n(); V p = pos[i], s0{}, s1{}; int hinten = 0; float dreh = z.f(), v0 = z.f();
            for (int k = 0; k < S; k++) { float y = 1 - 2 * (k + v0) / S, r = sqrtf(max(0.f, 1 - y * y)), a = 2 * PI * (dreh + k * .61803399f); V d{r * cosf(a), y, r * sinf(a)}; Hit h; V f; if (!strahl(p, d, 1000, h, false)) f = himmel(d); else { if (h.hinten) hinten++; V n = norm(cross(T[h.i].e1, T[h.i].e2)); if (dot(n, d) > 0) n = n * -1; V q = p + d * h.t + n * .01f; int m = raumBei(q + n * .25f); V e = direktAuf(liste(m, q), q, n, z); if (m >= 0) e = e + ausGitter(R[m], q + n * .3f, n); f = C[h.i] * e * (1 / PI); float l = lum(f); if (l > 4) f = f * (4 / l); }
                s0 = s0 + f; s1 = s1 + d * lum(f); }
            gut[i] = hinten < S * .3f; n0[i] = s0 * (1.f / S); n1[i] = s1 * (1.f / S); });
        i0 = n0; i1 = n1; fuellen(i0, i1, true); fprintf(stderr, "Durchgang %d fertig\n", g + 1); }
    fuellen(d0, d1, false); size_t schlecht = 0; for (char q : gut) schlecht += !q; ofstream f(o + "/gitter-" + v[2] + ".bin", ios::binary);
    for (size_t i = 0; i < ges; i++) { V a = d0[i] + i0[i], b = d1[i] + i1[i]; float w[6] = {a.x, a.y, a.z}; float l = max(1e-6f, lum(a)); w[3] = b.x / l; w[4] = b.y / l; w[5] = b.z / l; f.write((char *)w, 24); }
    printf("["); for (size_t i = 0; i < R.size(); i++) { auto &r = R[i]; double m = 0; size_t z = (size_t)r.n[0] * r.n[1] * r.n[2]; for (size_t k = r.ab; k < r.ab + z; k++) m += lum(d0[k] + i0[k]); printf("%s{\"id\":\"%s\",\"a\":[%g,%g,%g],\"b\":[%g,%g,%g],\"n\":[%d,%d,%d],\"ab\":%zu,\"mittel\":%.4f}", i ? "," : "", r.name.c_str(), r.a.x, r.a.y, r.a.z, r.b.x, r.b.y, r.b.z, r.n[0], r.n[1], r.n[2], r.ab, m / z); } printf("]\n"); fprintf(stderr, "%.1f %% in Wänden\n", 100. * schlecht / ges);
}
