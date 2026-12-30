# Ton der Trailer (UNICORN-507): Stimme auf den Takt schneiden, Musik und Geräusche dazu, prüfen. Braucht numpy und ffmpeg, kostet nichts.
# Gerufen von stimmen/trailer.cjs. Einzeln, im Repo-Wurzelordner:
#   python3 stimmen/trailer-bau/ton.py plan <thema>              Phrasen einer neuen Aufnahme auf den Takt legen, schreibt ins Drehbuch
#   python3 stimmen/trailer-bau/ton.py stimme <thema> <ordner>   stimme.npy nach zeit.json (zeiten4 in stimmen/trailer-daten.cjs), dazu „huelle“ für den Mund
#   python3 stimmen/trailer-bau/ton.py mix <thema> <ordner>      ton.wav aus stimme.npy, Musik und marken.json (Geräusche der Bühne)
#   python3 stimmen/trailer-bau/ton.py pruefen <video.mp4>       Einstellungen, Stillstand, Blitze, Lautheit als JSON
# Geräusche: zwölf aufgenommene liegen in stimmen/trailer/fassung4/geraeusche, der Rest wird gerechnet (wie stimmen/toene.py).
import json, math, os, subprocess, sys
import numpy as np

SR = 48000
WURZEL = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
W = lambda p: os.path.join(WURZEL, p)
LAUTHEIT = -14.5                      # LUFS, für alle Trailer gleich
rng = np.random.default_rng(5)        # fester „Zufall“: gleicher Bau, gleicher Ton


def pfad(t): return W('stimmen/trailer/start/start.json' if t == 'start' else f'stimmen/erklaer/{t}.json' if '/' in t else f'stimmen/trailer/fassung4/{t}.json')      # „schnell/ritter“ = Erklärvideo (UNICORN-516), „start“ = Start-Trailer (UNICORN-522), „ritter“ = Trailer
def drehbuch(t): return json.load(open(pfad(t), encoding='utf-8'))


def lade(f, af='', kan=1):
    c = ['ffmpeg', '-nostdin', '-loglevel', 'error', '-i', f] + (['-af', af] if af else []) + ['-ac', str(kan), '-ar', str(SR), '-f', 'f32le', '-']
    x = np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).astype(np.float64)
    return x if kan == 1 else x.reshape(-1, kan)


def schlag(B): return 60 / 128 / B['musik']['schneller']      # alle vier Stücke haben 128 Schläge je Minute


# ---------- Planen: Tafeln und „zack!“ auf den Schlag, alles andere so, wie es gesprochen ist (Raster 1/8 Schlag, 58 ms) ----------
# UNICORN-515 (Felix: „etwas zu künstlich beschleunigt“): Die Aufnahme ist von sich aus flott, die Pausen bleiben dort, wo die Stimme sie gemacht hat. Reicht der
# Platz nicht, werden alle Pausen gleichmäßig kürzer, nie die Sätze schneller.
# UNICORN-517 (Felix: „hohles Hallen im Hintergrund“): gar kein Zeitraffer mehr. Schon ×1,05 mit rubberband verwischt die Stimme so, dass sie nach leerem Raum klingt.
TAFELPAUSE = .1
WECHSEL = .12                         # Luft, wenn die nächste Figur spricht (Start-Trailer, mehrere Aufnahmen)


def plan(t):
    B = drehbuch(t); V = schlag(B) / 8; N = 8 * B['musik']['schlaege']; P = B['phrasen']; dt = .0025; h = int(dt * SR)
    hl = {q: 20 * np.log10(np.sqrt((x[:len(x) // h * h].reshape(-1, h) ** 2).mean(1) + 1e-12)) for q, x in ((q, lade(W(a['datei']))) for q, a in B['aufnahme'].items())}; D = []
    for x in P:                       # Stille an den Rändern abschneiden (nur nach innen, die Kanten im Drehbuch sind von Hand geprüft), „anker“ = erste laute Silbe
        e = hl[x['quelle']]; laut = np.percentile(e, 95); a, b = round(x['von'] / dt), round(x['bis'] / dt); s = e[a:b] > laut - 38; a, b = a + max(0, int(np.argmax(s)) - 3), b - max(0, int(np.argmax(s[::-1])) - 8)
        seg = e[a:b]; x['von'], x['bis'], x['anker'] = round(a * dt, 3), round(b * dt, 3), round(min(.16, int(np.argmax(seg > seg.max() - 11)) * dt), 3)
        D.append((len(seg) - min(20, int(np.argmax(seg[::-1] > laut - 34)))) * dt)      # hörbare Länge: Vom leisen Ausklang dürfen höchstens 50 ms in die Pause ragen
    G = [0 if i + 1 == len(P) else max(0 if x['tafel'] == P[i + 1]['tafel'] else TAFELPAUSE, WECHSEL if P[i + 1]['quelle'] != x['quelle'] else min(.4, P[i + 1]['von'] - x['von'] - D[i])) for i, x in enumerate(P)]; wie = [round(1000 * g) for g in G]
    for x, d in zip(P, D):            # „halt“: Sekunden, die das Bild nach dem Satz noch stehen soll, höchstens ein Viertel weniger
        if x.get('halt'): x['mindestens'] = round(d + .75 * x['halt'], 3)
    frei = N * V - sum(max(d, x.get('mindestens', 0)) for x, d in zip(P, D)); U = [TAFELPAUSE if i + 1 < len(P) and (x['tafel'], x['quelle']) != (P[i + 1]['tafel'], P[i + 1]['quelle']) else 0 for i, x in enumerate(P)]
    eng = min(1, max(0, frei - sum(U)) / max(1e-9, sum(G) - sum(U))); G = [max(u + (g - u) * eng, x.get('halt', 0)) for g, u, x in zip(G, U, P)]      # Luftholen zwischen den Tafeln zuerst, den Rest teilen sich die übrigen Pausen
    LAENGST = N if '/' in t else 4.47 / V      # Im Trailer ist „Mit Tablet“ eine einzige Szene, sie darf höchstens 4,5 Sekunden stehen (tests/trailer.test.cjs); m = ihr Beginn. Im Erklärvideo sind es mehrere
    beste = None
    for start, aufschlag in ((8, 0), (4, 6), (2, 14)):
        if start < B['musik'].get('raster', 2): continue      # „raster“: 4 = mindestens halbe Schläge (Start-Trailer: Mit der Tafel wechselt auch die Musik)
        # Tafeln am liebsten auf ganze Schläge; klingt es sonst gehetzt, auf halbe oder Viertel
        Z = [{(0, 0): (0, None)}]
        for i, x in enumerate(P):
            neu = {}; d = D[i]; g = G[i]; neue = i == 0 or P[i - 1]['tafel'] != x['tafel']; raster = start if neue else min(4, start) if x['k'] == 'zack' or P[i - 1]['quelle'] != x['quelle'] else 1
            for (p, m), (c, _) in Z[-1].items():
                if p % raster or (m and x['tafel'] != 'geraet' and p - m > LAENGST): continue
                n = (p if neue else m) if x['tafel'] == 'geraet' else 0
                for k in range(max(2, math.ceil((max(d, x.get('mindestens', 0)) - .006) / V)), math.ceil((d + x.get('halt', 0) + .7) / V)):
                    leer, q = k * V - d, (p + k, n); w = c + ((leer - g) / .07) ** 2 * (1 if leer > g else 5 if U[i] else 1.6)
                    if q[0] <= N and (q not in neu or w < neu[q][0]): neu[q] = (w, ((p, m), k))
            Z.append(neu)
        if (N, 0) in Z[-1] and (beste is None or Z[-1][N, 0][0] + aufschlag < beste[0]): beste = (Z[-1][N, 0][0] + aufschlag, Z, start)
    if beste is None: raise SystemExit(f'{t}: Die Sätze passen nicht in {B["musik"]["schlaege"]} Schläge, flotter aufnehmen (nicht im Schnitt beschleunigen, das hallt)')
    _, Z, start = beste; q = (N, 0)
    for i in range(len(P), 0, -1):
        q, k = Z[i][q][1]; P[i - 1].update(schlag=q[0] / 8, halbe=k / 4, tempo=1)
    return B, start, [round(1000 * (x['halbe'] * V * 4 - d)) for x, d in zip(P, D)], wie


def schreiben(t, B):                  # Drehbuch lesbar: je Phrase, Satz und Aufnahme eine Zeile
    eine = lambda x: json.dumps(x, ensure_ascii=False); block = lambda k, v: f' "{k}": ' + ('[\n' + ',\n'.join('  ' + eine(q) for q in v) + '\n ]' if isinstance(v, list) else '{\n' + ',\n'.join(f'  "{a}": {eine(q)}' for a, q in v.items()) + '\n }' if k in ('texte', 'aufnahme', 'buehne') else eine(v))
    open(pfad(t), 'w', encoding='utf-8').write('{\n' + ',\n'.join(block(k, v) for k, v in B.items()) + '\n}\n')


# ---------- Stimme ----------
def stimme(t, ordner):
    B = drehbuch(t); zeit = os.path.join(ordner, 'zeit.json'); Z = json.load(open(zeit, encoding='utf-8')); y = np.zeros(int(Z['gesamt'] * SR) + SR)
    P = list(zip(B['phrasen'], Z['phrasen'], strict=True)); teile = []
    for x, p in P:                    # Was ohne Pause gesprochen ist, bleibt ein Stück (UNICORN-515): keine Naht mitten im Redefluss
        v = teile[-1][-1][0] if teile else None
        if v and v['quelle'] == x['quelle'] and v['tafel'] == x['tafel'] and 0 <= x['von'] - v['bis'] < .02: teile[-1].append((x, p))
        else: teile.append([(x, p)])
    pegel = lambda s: (lambda e: np.sqrt((e[e > e.max() * .12] ** 2).mean()))(np.sqrt((s[:len(s) // 480 * 480].reshape(-1, 480) ** 2).mean(1) + 1e-12)); S = []
    for T in teile: x = T[0][0]; a0 = max(0, x['von'] - .012); S.append(lade_schnitt(W(B['aufnahme'][x['quelle']]['datei']), a0, T[-1][0]['bis'] - a0 + .03))
    tafel = {k: np.exp(np.mean([np.log(pegel(s)) for T, s in zip(teile, S) if T[0][0]['tafel'] == k])) for k in {x['tafel'] for x, _ in P}}
    for T, s in zip(teile, S):        # Lautheit halb je Stück, halb je Tafel: verständlich über der Musik, aber die Betonung der Aufnahme bleibt
        x, p = T[0]; g = 10 ** (-17.5 / 20) / np.sqrt(pegel(s) * tafel[x['tafel']]) * {'pfff': .62, 'ruf': 1.12, 'ist': 1.12, 'ende': 1.12, 'zack': 1.12}.get(x['k'], 1) * x.get('lauter', 1)
        i = int(p['ein'] * SR); y[i:i + len(s)] += s * g
    e = np.sqrt(np.convolve(y ** 2, np.ones(960) / 960, 'same') + 1e-9); z = 10 ** (-17.5 / 20); y *= np.convolve(np.where(e > z, (z / e) ** .25, 1), np.ones(480) / 480, 'same')   # nur leicht verdichten: Stärker hebt es den Ausklang der Sätze an, das klingt nach Raum (UNICORN-517)
    y *= min(1, .89 / np.abs(y).max()); np.save(os.path.join(ordner, 'stimme.npy'), y.astype(np.float32))
    h = SR // 60; m = len(y) // h; v = np.sqrt((y[:m * h].reshape(m, h) ** 2).mean(1)); v = np.clip(v / np.percentile(v[v > .01], 92), 0, 1)   # Mund der Figur, 60 Werte je Sekunde
    Z['huelle'] = [round(float(q), 2) for q in v]; json.dump(Z, open(zeit, 'w', encoding='utf-8'), ensure_ascii=False)


def lade_schnitt(f, a, dauer):          # bewusst ohne rubberband oder atempo (UNICORN-517)
    v = ['ffmpeg', '-nostdin', '-loglevel', 'error', '-ss', f'{a:.4f}', '-t', f'{dauer:.4f}', '-i', f, '-af', f'aresample={SR},highpass=f=85,adeclick', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
    x = np.frombuffer(subprocess.run(v, capture_output=True, check=True).stdout, np.float32).astype(np.float64)
    n, m = int(.006 * SR), int(.03 * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 2; return x


# ---------- Geräusche ----------
T = lambda d: np.arange(int(d * SR)) / SR
rausch = lambda d: rng.standard_normal(int(d * SR))
norm = lambda x, p: x * (p / (np.abs(x).max() + 1e-9))


def rand(n, ein=.002, aus=.02):
    h = np.ones(n); a, b = min(n, max(1, int(ein * SR))), min(n, max(1, int(aus * SR))); h[:a] *= np.linspace(0, 1, a); h[-b:] *= np.linspace(1, 0, b); return h


def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(np.fft.rfft(x) * np.sqrt(1 / (1 + (max(lo, 1) / np.maximum(f, 1)) ** 6) / (1 + (f / hi) ** 6)), len(x))


def lauf(f): return np.sin(2 * np.pi * np.cumsum(f) / SR)       # Ton mit wandernder Höhe


def glocke(f, d=.9, h=1): t = T(d); return sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / tau) for m, a, tau in ((1, 1, .38 * h), (2.76, .42, .16 * h), (5.4, .2, .07 * h), (8.9, .08, .035))) * rand(len(t), .001, .05)
def zupf(f, d=.5): t = T(d); return sum(np.sin(2 * np.pi * f * n * t) / n ** 1.3 * np.exp(-t * (4 + 2.6 * n)) for n in range(1, 9)) * rand(len(t), .001, .05)
def holz(f, d=.2): t = T(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t / .035) + .5 * np.sin(2 * np.pi * f * 2.71 * t) * np.exp(-t / .014)) * rand(len(t), .0008, .04)


INSTRUMENT = {'einhorn': glocke, 'piraten': zupf, 'dino': holz, 'ritter': zupf}
AUFGENOMMEN = {'jubel': (.36, 0, None), 'muenzen': (.3, .32, 1.2), 'truhe': (.32, 0, .42), 'knack': (.62, .3, .62), 'pieps': (.34, .45, .86), 'feuer': (.5, .05, None), 'papier': (.24, .08, .7), 'rennen': (.26, .16, None), 'schere': (.34, .42, .72), 'pfff': (.36, 0, None)}
_datei = {}


def datei(n, a=0, b=None):
    if n not in _datei: _datei[n] = lade(W(f'stimmen/trailer/fassung4/geraeusche/{n}.mp3'))
    x = _datei[n][int(a * SR):(int(b * SR) if b else None)].copy(); return x * rand(len(x), .003, .04)


def auf(y, x, wann=0.): a = int(wann * SR); y[a:a + len(x)] += x[:len(y) - a]; return y


def klang(m, inst, grund, moll):
    s, n = m['s'], m.get('ton', 0); ST = [0, 3, 5, 7, 10, 12, 15, 17] if moll else [0, 2, 4, 7, 9, 12, 14, 16]   # fünf Töne je Tonart, die zu jedem Akkord passen
    hz = lambda i, o=2: grund * 2 ** (o + ST[min(i, 7)] / 12); leer = lambda d: np.zeros(int(d * SR))
    if s in AUFGENOMMEN: l, a, b = AUFGENOMMEN[s]; return norm(datei(s, a, b), l)
    if s == 'schlag': t = T(.5); x = lauf(46 + 110 * np.exp(-t * 26)) * np.exp(-t * 8.5) + band(rausch(.5), 900, 7000) * np.exp(-t * 42) * .24 + band(rausch(.5), 120, 900) * np.exp(-t * 16) * .22; return norm(x * rand(len(x), .0008, .06), .62)
    if s == 'wusch': t = T(.42); u = t / .42; r = rausch(.42); x = sum(band(r, lo, hi) * np.exp(-((u - c) / .17) ** 2) for lo, hi, c in ((300, 900, .25), (700, 2200, .45), (1800, 6000, .62))); return norm(x * rand(len(x), .02, .08), .2)
    if s == 'weg': t = T(.62); f = 1180 * np.exp(-t * 2.9) * (1 + .035 * np.sin(2 * np.pi * 9 * t)); x = lauf(f) * .7 + lauf(2 * f) * .16; w = band(rausch(.62), 900, 6000) * np.exp(-((t - .1) / .1) ** 2) * .5; return norm((x * np.exp(-t * 2.2) + w) * rand(len(x), .004, .12), .3)
    if s == 'plopp': t = T(.13); x = lauf((340 + 620 * (t / .13) ** .6) * (1 + .12 * n)) * np.exp(-t * 26); return norm(x * rand(len(x), .002, .03), .34)
    if s == 'trommel':
        d = m['dauer']; x = leer(d); z = 0.
        while z < d - .02: q = T(.07); auf(x, (band(rausch(.07), 180, 5200) * np.exp(-q * 46) * .7 + np.sin(2 * np.pi * 170 * q) * np.exp(-q * 50)) * (.25 + .75 * (z / d) ** 1.4), z); z += .0372
        return norm(x * rand(len(x), .01, .02), .26)
    if s == 'funkeln':
        y = auf(leer(1.5), norm(datei('funkeln'), .13))
        for i, j in enumerate((0, 2, 3, 5)): auf(y, glocke(hz(j, 3), .8) * .075, i * .055)
        return y
    if s == 'pling': y = leer(1.2); [auf(y, glocke(hz(j), 1.0) * .1) for j in (0, 2, 3)]; return y
    if s == 'karte7': t = T(.09); return auf(auf(leer(.5), norm(band(rausch(.09), 1500, 8000) * np.exp(-t * 55), .16)), norm(inst(hz(n), .5), .17))
    if s == 'ton': return norm(inst(hz(n), .6), .24)
    if s == 'stempel': t = T(.22); return norm(lauf(70 + 150 * np.exp(-t * 60)) * np.exp(-t * 24) + band(rausch(.22), 400, 3500) * np.exp(-t * 60) * .6, .5)
    if s == 'platsch': t = T(.3); x = lauf((420 + 90 * n) * (1 + 5 * t)) * np.exp(-t * 16) * .8 + band(rausch(.3), 500, 4200) * np.exp(-t * 26) * .45; return auf(auf(leer(.6), norm(x, .22)), norm(inst(hz(n), .6), .12))
    if s == 'an': y = leer(.7); [auf(y, glocke(hz(j), .55) * .16, i * .07) for i, j in enumerate((0, 3, 5))]; return y
    if s == 'taste': z = (.19, .345, .487, .735, .89)[n % 5]; return norm(datei('tippen', z - .012, z + .06), .2)
    if s == 'anlauf': d = m['dauer']; t = T(d); u = t / d; x = band(rausch(d), 700, 9000) * u ** 2.4 * .6 + lauf(220 * 2 ** (2.2 * u)) * u ** 2 * .4; return norm(x * rand(len(x), .02, .006), .27)
    if s == 'zauber':
        d = max(.6, m['dauer'] + .35); y = leer(d + .6); t = T(d)
        for i in range(16): auf(y, glocke(grund * 2 ** (min(2 + i // 5, 4) + ST[i % 5] / 12), .6) * .055 * (1 - .3 * i / 16), i / 16 * d)
        return auf(y, norm(band(rausch(d), 3500, 12000) * np.sin(np.pi * t / d) ** 2, .07))
    if s == 'drucker': t = T(.52); x = np.sign(np.sin(2 * np.pi * 92 * t)) * .12 + np.sin(2 * np.pi * 184 * t) * .1 + band(rausch(.52), 1200, 6500) * (np.sin(2 * np.pi * 13.5 * t) > -.1) * .25; return norm(band(x, 90, 7000) * rand(len(x), .01, .05), .2)
    if s == 'rascheln': t = T(.4); return norm(band(rausch(.4), 1600, 8500) * np.sin(2 * np.pi * 11 * t) ** 2 * np.exp(-t * 5) * rand(len(t)), .2)
    if s == 'kasse':
        y = auf(leer(1.4), norm(band(rausch(.05), 1200, 7000) * np.exp(-T(.05) * 70), .22)); [auf(y, norm(glocke(f * 1.05, 1.1, 1.3), .17), a) for a, f in ((.06, 2093), (.13, 2637))]; return auf(y, norm(datei('muenzen', .34, 1.0), .14), .1)
    if s == 'klick': t = T(.05); return norm((np.sin(2 * np.pi * 1900 * t) * .5 + band(rausch(.05), 2000, 9000)) * np.exp(-t * 120), .26)
    if s == 'reissen': t = T(.4); kr = (rng.random(len(t)) < .012) * rng.standard_normal(len(t)) * 9; return norm(band(rausch(.4) * .6 + kr, 1300, 9500) * (.35 + .65 * np.abs(np.sin(2 * np.pi * (7 + 40 * t) * t))) * np.exp(-t * 3) * rand(len(t), .003, .08), .3)
    if s == 'stampf': t = T(.6); return norm((lauf(38 + 60 * np.exp(-t * 20)) * np.exp(-t * 7) + band(rausch(.6), 50, 320) * np.exp(-t * 13) * .5) * rand(len(t), .001, .1), .66)
    raise SystemExit('Geräusch fehlt: ' + s)


# ---------- Mischen ----------
def mix(t, ordner):
    B = drehbuch(t); MU = B['musik']; O = lambda n: os.path.join(ordner, n); Z = json.load(open(O('zeit.json'))); M = json.load(open(O('marken.json'))); ph = {p['k']: p for p in Z['phrasen']}; A = lambda k: ph[k]['start']; G = Z['gesamt']; N = int(G * SR)
    v = np.load(O('stimme.npy')).astype(float)[:N]; v = np.pad(v, (0, N - len(v))); db = lambda x: 10 ** (x / 20); kurve = lambda *P: np.interp(np.arange(N) / SR, [p[0] for p in P], [p[1] for p in P])
    # Musik etwas schneller (Tonhöhe steigt mit), dazu eine dumpfe Fassung für die Momente, in denen etwas fehlt
    basis = lambda versatz: f"aresample=48000,atrim=start={versatz},asetpts=PTS-STARTPTS,asetrate={int(48000 * MU['schneller'])},aresample={SR}"; fuell = lambda x: np.pad(x, ((0, max(0, N - len(x))), (0, 0)))[:N]
    stueck = lambda datei, versatz, af='': fuell(lade(W(datei), basis(versatz) + af, 2)); pegel = lambda x: db(-19.8) / np.sqrt((x[:20 * SR] ** 2).mean()); mehrere = 'stuecke' in MU
    if not mehrere: mu = stueck(MU['datei'], MU['versatz']); du = stueck(MU['datei'], MU['versatz'], ',lowpass=f=420,lowpass=f=420'); g = pegel(mu); mu *= g; du *= g * 1.25
    erkl = 'weg' not in ph      # Erklärvideo: ruhigere Musik, keine Stelle, an der etwas fehlt
    if mehrere:                 # Start-Trailer (UNICORN-522): Jeder Hilferuf hat die Musik seiner Welt. Alle Stücke haben 128 Schläge je Minute und laufen von Anfang an mit, der Wechsel liegt auf dem Takt
        m = np.zeros((N, 2)); ab = [A(k) for k, _, _ in MU['stuecke']] + [G]; r = int(.012 * SR)
        for (_, f, versatz), a, b in zip(MU['stuecke'], ab, ab[1:]):
            x = stueck(f, versatz); i, j = int(a * SR), min(N, int(b * SR) + r); q = x[i:j] * pegel(x); q[:r] *= np.linspace(0, 1, r)[:, None]; q[-r:] *= np.linspace(1, 0, r)[:, None]; m[i:j] += q
        for a, b in ((A('pfff'), A('frage')), (A('puste'), Z['licht'])): m *= kurve((0, 1), (a - .01, 1), (a + .03, 0), (b - .02, 0), (b, 1), (G + 1, 1))[:, None]     # Dodo pustet: Musik weg, bis die nächste Szene oder die Kerze da ist
        z = A('zack'); m *= kurve((0, 1), (z - .44, 1), (z - .3, .42), (z - .02, .3), (z, 1.12), (Z['schluss'], 1.12), (G, 1))[:, None]
    elif erkl: d = np.zeros((N, 1)); mu *= db(MU.get('leiser', -2.5)); m = mu.copy()
    else:
     wg = next(w[1] for w in ph['weg']['worte'] if w[0].lower().startswith(B['buehne']['weg']['wort'])); ab = A('weg') if 'pfff' in ph else wg
     namen = [p['k'] for p in Z['phrasen']]; leise = []      # „Psst!“: Musik dumpf, bis die nächste Phrase kommt (UNICORN-528)
     if 'leise' in ph: a, b = A('leise'), A(namen[namen.index('leise') + 1]); leise = [(a - .03, 0), (a + .06, 1), (b - .04, 1), (b + .01, 0)]
     d = kurve((0, 0), (ab - .02, 0), (ab + .04, 1), (A('bande') - .03, 1), (A('bande') + .02, 0), *leise, (A('schatz') - .01, 0), (A('schatz') + .05, .85), (A('ist') - .02, .85), (A('ist') + .015, 0), (G, 0))[:, None]; m = mu * (1 - d) + du * d
     if 'pfff' in ph: a, b = A('pfff'), A('weg'); m *= kurve((0, 1), (a - .01, 1), (a + .03, 0), (b - .02, 0), (b + .03, 1), (G, 1))[:, None]     # Dodos Feuer geht aus: Musik weg
     z = A('laut'); m *= kurve((0, 1), (z - .44, 1), (z - .3, .42), (z - .02, .3), (z, 1.15), (z + 1.2, 1.15), (z + 1.6, 1), (A('ist') - .02, 1), (A('ist') + .02, 1.12), (Z['schluss'], 1.12), (G, 1))[:, None]     # Luft holen, dann rufen alle (UNICORN-528)
    # Musik und Geräusche weichen der Stimme
    e = np.clip(np.sqrt(np.convolve(v ** 2, np.ones(1200) / 1200, 'same')) / db(-20), 0, 1); h = 48; ein, aus = 1 - np.exp(-h / (.02 * SR)), 1 - np.exp(-h / (.17 * SR)); y = 0.; gl = []
    for q in e[:N // h * h].reshape(-1, h).max(1): y += (q - y) * (ein if q > y else aus); gl.append(y)
    weich = np.interp(np.arange(N), np.arange(len(gl)) * h, gl); m *= db(-10.5 * weich)[:, None]
    grund = 261.63 * 2 ** (MU['grundton'] / 12) * MU['schneller'] / 2; grund /= 2 if grund > 200 else 1; s = np.zeros((N + 3 * SR, 2))
    for q in M:
        x = klang(q, INSTRUMENT.get(t.split('/')[-1], glocke), grund, MU['moll']) * q['l']; i = max(0, int(q['t'] * SR)); p = q.get('p', 0); k = min(len(x), len(s) - i)
        s[i:i + k, 0] += x[:k] * np.cos((p + 1) * np.pi / 4) * 1.414; s[i:i + k, 1] += x[:k] * np.sin((p + 1) * np.pi / 4) * 1.414
    x = v[:, None] + m + s[:N] * db(-6.5 * weich)[:, None] * .82; n = int(.16 * SR); x[-n:] *= np.linspace(1, 0, n)[:, None]; k = int(.03 * SR); x[:k] *= np.linspace(0, 1, k)[:, None] ** .7   # kurz einblenden: Ein voller Schlag im ersten AAC-Block übersteuert
    roh = O('mix.f32'); x.astype(np.float32).tofile(roh)
    kette = lambda g: f'volume={g:.2f}dB,aresample=192000,alimiter=limit=0.7:attack=3:release=60:level=false,aresample={SR}'; roh_ein = ['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', roh]
    g = LAUTHEIT - lufs(roh_ein)[0]; g += LAUTHEIT - lufs(roh_ein, kette(g))[0]
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y'] + roh_ein + ['-af', kette(g), '-c:a', 'pcm_s16le', O('ton.wav')], check=True); os.remove(roh)


def lufs(ein, kette=''):
    o = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner'] + ein + ['-af', (kette + ',' if kette else '') + 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    j = json.loads(o[o.rindex('{'):o.rindex('}') + 1]); return float(j['input_i']), float(j['input_tp'])


# ---------- Prüfen: Schnitte, Stillstand, Blitze (WCAG 2.3.1: höchstens 3 je Sekunde), Lautheit ----------
def pruefen(f):
    B, H, fps = 90, 160, 30; r = subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-i', f, '-vf', f'fps={fps},scale={B}:{H}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(r, np.uint8).reshape(-1, H, B, 3).astype(np.float32); n = len(x); d = np.abs(np.diff(x, axis=0)).mean((1, 2, 3)); ruhig = laengste = 0
    for q in d: ruhig = ruhig + 1 if q < .35 else 0; laengste = max(laengste, ruhig)
    L = (x / 255) ** 2.2 @ np.array([.2126, .7152, .0722]); art = []
    for i in range(1, n):
        q = L[i] - L[i - 1]; dunkler = np.minimum(L[i], L[i - 1]) < .8; hell, dunk = ((q > .1) & dunkler).mean(), ((q < -.1) & dunkler).mean()
        if max(hell, dunk) > .25: art.append((i, 1 if hell > dunk else -1))
    paare = [b for (a, p), (b, q) in zip(art, art[1:]) if p != q]; I, TP = lufs(['-i', f])
    return dict(sekunden=round(n / fps, 2), laengsterStillstand=round(laengste / fps, 2), blitzeJeSekunde=max([sum(t <= q < t + fps for q in paare) / 2 for t in range(0, n, 3)] or [0]), lufs=round(I, 1), spitzeDb=round(TP, 1))


if __name__ == '__main__':
    was = sys.argv[1] if len(sys.argv) > 1 else ''
    if was == 'plan':
        t = sys.argv[2]; B, start, pause, wie = plan(t); schreiben(t, B); print(f'{t}: Tafeln auf {dict([(8, "ganze"), (4, "halbe"), (2, "Viertel-")])[start]} Schläge')
        for x, a, b in zip(B['phrasen'], pause, wie): print(f"{x['tafel']:<11}{x['k']:<9}Schlag {x['schlag']:>6}  Pause {a:>4} ms (Aufnahme {b:>4})  {x['text']}")
    elif was in ('stimme', 'mix'): {'stimme': stimme, 'mix': mix}[was](sys.argv[2], sys.argv[3])
    elif was == 'pruefen': print(json.dumps(pruefen(sys.argv[2])))
    else: raise SystemExit('Aufruf: ton.py plan|stimme|mix|pruefen …')
