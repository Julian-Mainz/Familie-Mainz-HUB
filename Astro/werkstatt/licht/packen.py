# Lichtgitter fürs Spiel verpacken: packen.py <ordner> <innen|aussen> <ziel>. Legt alle Räume in einen gemeinsamen Quader, schreibt <ziel>.dat (gzip) und <ziel>.json
import sys, json, gzip, numpy as np
o, art, ziel = sys.argv[1:4]; R = json.load(open(f'{o}/{art}.json')); D = np.fromfile(f'{o}/gitter-{art}.bin', np.float32).reshape(-1, 6)
W, H = max(r['n'][0] for r in R), max(r['n'][1] for r in R); hoch = np.zeros((H, W), int); lage = {}
for r in sorted(R, key=lambda r: -r['n'][0] * r['n'][1] * r['n'][2]):   # jeder Raum dorthin, wo er am tiefsten liegt
    nx, ny, nz = r['n']; best = min(((hoch[y:y + ny, x:x + nx].max(), y, x) for y in range(0, H - ny + 1) for x in range(0, W - nx + 1)))
    z, y, x = map(int, best); lage[r['id']] = (x, y, z); hoch[y:y + ny, x:x + nx] = z + nz
T = int(hoch.max()); A = np.zeros((T, H, W, 4), np.float16); B = np.full((T, H, W, 4), 128, np.uint8)
for r in R:
    nx, ny, nz = r['n']; x, y, z = lage[r['id']]; d = D[r['ab']:r['ab'] + nx * ny * nz].reshape(nz, ny, nx, 6)
    A[z:z + nz, y:y + ny, x:x + nx, :3] = np.minimum(d[..., :3], 60); B[z:z + nz, y:y + ny, x:x + nx, :3] = np.clip(np.round(d[..., 3:] * 127 + 128), 1, 255); r['o'] = [x, y, z]; r['mittel'] = round(r['mittel'], 3); del r['ab']
# getrennte Ebenen lassen sich deutlich besser packen
roh = A[..., :3].transpose(3, 0, 1, 2).copy().view(np.uint8).reshape(3, T, H, W, 2).transpose(0, 4, 1, 2, 3).tobytes() + B[..., :3].transpose(3, 0, 1, 2).tobytes()
z = gzip.compress(roh, 9, mtime=0); open(ziel + '.dat', 'wb').write(z); json.dump({'g': [W, H, T], 'r': [[r['id'], r['a'], r['b'], r['n'], r['o'], r['mittel']] for r in R]}, open(ziel + '.json', 'w'), separators=(',', ':'))
print(art, 'Quader', W, H, T, 'gefüllt %.0f %%' % (100 * sum(np.prod(r['n']) for r in R) / (W * H * T)), 'Datei %.2f MB' % (len(z) / 1e6), 'Grafikspeicher %.1f MB' % (W * H * T * 12 / 1e6))
