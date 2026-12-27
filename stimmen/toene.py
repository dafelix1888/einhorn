# Eigene Signale je Schatzsuche (UNICORN-356, HPM-15, Regeln H2 bis H5 in HPM-2).
# Rechnet für Einhorn, Piraten, Dino, Ritter und Detektiv je drei Signale: da (Ankunft), zauber, ende (Schluss).
# Klangfarben und Melodien aus der Ton-Skizze von Head of Product (HPM-15, zweiter Kommentar).
# Gerechnet, nicht eingespielt: keine Kosten, keine Erzeugung bei ElevenLabs.
# Schreibt app/themen/<thema>/klang/<signal>.mp3 (mono, 64 kbit/s). Braucht numpy und ffmpeg.
#   python3 -I stimmen/toene.py
# Prüft dabei: höchstens 3 Sekunden je Signal, Klang nicht nur unter 150 Hz (H5), kein Signal doppelt (H4).
import hashlib, os, subprocess, sys
import numpy as np

SR = 44100
LANG = 3.0            # H5: höchstens 3 Sekunden
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(7)


def zeit(dauer):
    return np.arange(int(SR * dauer)) / SR


def ein_aus(n, ein=0.004, aus=0.03):
    h = np.ones(n)
    a = min(n, max(1, int(SR * ein)))
    b = min(n, max(1, int(SR * aus)))
    h[:a] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a)
    h[-b:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(b) / b)
    return h


class Spur:
    def __init__(self):
        self.teile = []
        self.ende = 0.0

    def leg(self, klang, start, laut=1.0):
        self.teile.append((int(SR * start), klang * laut))
        self.ende = max(self.ende, start + len(klang) / SR)

    def fertig(self, nachklang=0.1):
        n = int(SR * (self.ende + nachklang))
        x = np.zeros(n)
        for s, k in self.teile:
            e = min(n, s + len(k))
            x[s:e] += k[: e - s]
        return x


# ---------- Instrumente (wie in der Ton-Skizze) ----------
def glocke(f, dauer=1.7):
    t = zeit(dauer)
    x = np.zeros(len(t))
    for m, a, tau in ((1, 1.0, 0.55), (2.76, 0.40, 0.30), (5.40, 0.20, 0.16), (8.93, 0.08, 0.09)):
        if f * m < SR / 2.2:
            x += a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / tau)
    return x * ein_aus(len(t), 0.002, 0.08) * 0.5


def schifferklavier(f, dauer):
    t = zeit(dauer)
    x = np.zeros(len(t))
    for cent in (-5, 5):
        ff = f * 2 ** (cent / 1200)
        for n, a in enumerate((1, .62, .46, .30, .20, .12, .08, .05), start=1):
            if ff * n < SR / 2.2:
                x += a * np.sin(2 * np.pi * ff * n * t + n)
    beben = 1 + 0.09 * np.sin(2 * np.pi * 5.5 * t)
    return x * beben * ein_aus(len(t), 0.05, 0.09) * 0.12


def schiffsglocke(f=880, dauer=1.8):
    t = zeit(dauer)
    x = np.zeros(len(t))
    for m, a, tau in ((1, 1.0, 0.75), (2.0, .55, .50), (2.41, .42, .40), (3.0, .28, .30), (4.52, .18, .20), (5.83, .10, .12)):
        x += a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / tau)
    return x * ein_aus(len(t), 0.001, 0.1) * 0.22


def marimba(f, dauer=0.9):
    t = zeit(dauer)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.20)
    x += 0.28 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / 0.055)
    if 10 * f < SR / 2.2:
        x += 0.07 * np.sin(2 * np.pi * 10 * f * t) * np.exp(-t / 0.02)
    return x * ein_aus(len(t), 0.0015, 0.08) * 0.6


def stampfen(kraft=1.0):
    t = zeit(0.55)
    f = 46 + 74 * np.exp(-t / 0.045)
    ph = 2 * np.pi * np.cumsum(f) / SR
    # Obertöne, damit der Schritt auch auf dem Lautsprecher des Tablets zu hören ist (H5)
    x = (np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.28 * np.sin(3 * ph) + 0.15 * np.sin(4 * ph)) * np.exp(-t / 0.14)
    r = rng.standard_normal(len(t))
    r = np.convolve(r, np.ones(60) / 60, mode='same') * np.exp(-t / 0.03) * 2.2
    return (x + r) * ein_aus(len(t), 0.001, 0.1) * 0.85 * kraft


def blech(f, dauer, laut=1.0):
    t = zeit(dauer)
    schweben = 1 + 0.005 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - 0.18) / 0.15, 0, 1)
    ff = f * (1 - 0.018 * np.exp(-t / 0.02)) * schweben
    ph = 2 * np.pi * np.cumsum(ff) / SR
    x = np.zeros(len(t))
    for n, a in enumerate((1, .85, .70, .52, .38, .27, .18, .12, .08, .05), start=1):
        if f * n < SR / 2.2:
            x += a * np.sin(n * ph) * np.clip(t / (0.018 + 0.007 * n), 0, 1)
    return x * ein_aus(len(t), 0.012, 0.09) * 0.11 * laut


def laute(f, dauer=1.5):
    n = max(2, int(round(SR / f)))
    p = rng.uniform(-1, 1, n)
    for _ in range(4):
        p = 0.5 * (p + np.roll(p, 1))
    p -= p.mean()
    bloecke = int(dauer * SR / n) + 1
    aus = np.empty(bloecke * n)
    for i in range(bloecke):
        aus[i * n:(i + 1) * n] = p
        p = 0.5 * (p + np.roll(p, 1)) * 0.996
    x = aus[: int(SR * dauer)]
    return x * ein_aus(len(x), 0.001, 0.15) * 0.55


def zupfbass(f, dauer=0.7):
    t = zeit(dauer)
    x = np.zeros(len(t))
    for m, a, tau in ((1, 1.0, 0.24), (2, .55, .15), (3, .30, .09), (4, .16, .06), (5, .08, .04)):
        x += a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / tau)
    return x * ein_aus(len(t), 0.003, 0.08) * 0.5


def schnipp():
    t = zeit(0.12)
    r = rng.standard_normal(len(t))
    r = r - np.convolve(r, np.ones(24) / 24, mode='same')
    return r * np.exp(-t / 0.012) * ein_aus(len(t), 0.0008, 0.03) * 0.30


def raum(x, anteil=0.16, tau=0.20):
    t = zeit(0.8)
    ir = rng.standard_normal(len(t)) * np.exp(-t / tau)
    ir /= np.sqrt(np.sum(ir ** 2))
    n = len(x) + len(ir) - 1
    m = 1 << (n - 1).bit_length()
    nass = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[:n]
    aus = np.zeros(n)
    aus[: len(x)] = x
    return aus + anteil * nass


N = {'D3': 146.83, 'C3': 130.81, 'G3': 196.00, 'A3': 220.00, 'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'A4': 440.00,
     'C5': 523.25, 'D5': 587.33, 'E5': 659.25, 'G5': 783.99, 'A5': 880.00, 'C6': 1046.50, 'E6': 1318.51, 'G6': 1567.98, 'B6': 1975.53,
     'C7': 2093.00, 'D7': 2349.32, 'E7': 2637.02, 'G7': 3135.96}


# ---------- Signale je Schatzsuche ----------
def einhorn_da():
    s = Spur()
    for i, n in enumerate(('C6', 'E6', 'G6', 'C7')):
        s.leg(glocke(N[n]), i * 0.12)
    s.leg(glocke(N['G7'], 1.0), 0.64, 0.28)
    s.leg(glocke(N['E7'], 1.0), 0.76, 0.22)
    return s.fertig(), (0.2, 0.26)


def einhorn_zauber():
    s = Spur()
    for i, n in enumerate(('G6', 'B6', 'D7', 'G7')):
        s.leg(glocke(N[n], 1.2), i * 0.07, 0.8)
    for i, n in enumerate(('E7', 'G7', 'D7', 'G7', 'E7', 'C7')):
        s.leg(glocke(N[n], 0.7), 0.36 + i * 0.055, 0.2)
    return s.fertig(), (0.2, 0.26)


def einhorn_ende():
    s = Spur()
    for i, n in enumerate(('C6', 'E6', 'G6', 'C7', 'E7', 'G7')):
        s.leg(glocke(N[n]), i * 0.11)
    for n in ('C6', 'E6', 'G6', 'C7'):
        s.leg(glocke(N[n], 1.9), 0.78, 0.5)
    return s.fertig(), (0.2, 0.26)


def lied(s, folge, start):
    t = start
    for n, d in folge:
        s.leg(schifferklavier(N[n], d + 0.03), t)
        t += d
    return t


def piraten_da():
    s = Spur()
    ende = lied(s, (('D4', .28), ('F4', .14), ('A4', .28), ('D5', .14), ('A4', .52)), 0)
    s.leg(schifferklavier(N['D3'], ende), 0, 0.55)
    return s.fertig(), (0.14, 0.18)


def piraten_zauber():
    s = Spur()
    s.leg(schiffsglocke(), 0)
    s.leg(schiffsglocke(), 0.30, 0.9)
    return s.fertig(), (0.14, 0.18)


def piraten_ende():
    s = Spur()   # gekürzt, damit es mit den Glockenschlägen in 3 Sekunden passt
    ende = lied(s, (('D4', .22), ('F4', .11), ('A4', .22), ('D5', .11), ('C5', .22), ('A4', .11), ('D5', .55)), 0)
    s.leg(schifferklavier(N['D3'], ende), 0, 0.55)
    s.leg(schiffsglocke(dauer=1.3), ende - 0.1)
    s.leg(schiffsglocke(dauer=1.0), ende + 0.2, 0.9)
    return s.fertig(), (0.14, 0.18)


def dino_da():
    s = Spur()
    s.leg(stampfen(), 0)
    s.leg(stampfen(1.1), 0.36)
    for i, n in enumerate(('A3', 'C4', 'E4', 'A4')):
        s.leg(marimba(N[n]), 0.74 + i * 0.13)
    return s.fertig(), (0.12, 0.16)


def dino_zauber():
    s = Spur()
    for i, n in enumerate(('E4', 'G4', 'A4', 'C5', 'E5')):
        s.leg(marimba(N[n]), i * 0.085)
    s.leg(marimba(N['A5'], 0.6), 0.52, 0.6)
    return s.fertig(), (0.12, 0.16)


def dino_ende():
    s = Spur()
    for i in range(3):
        s.leg(stampfen(0.9 + 0.15 * i), i * 0.30)
    for i, n in enumerate(('A3', 'C4', 'E4', 'G4', 'A4', 'C5', 'E5')):
        s.leg(marimba(N[n]), 0.96 + i * 0.11)
    s.leg(stampfen(1.2), 0.96 + 6 * 0.11)
    return s.fertig(), (0.12, 0.16)


def ritter_da():
    s = Spur()
    t = 0
    for n, d in (('G4', .15), ('C5', .15), ('E5', .15)):
        s.leg(blech(N[n], d + 0.02), t)
        t += d
    s.leg(blech(N['G5'], 0.62), t)
    s.leg(blech(N['E5'], 0.62, 0.6), t)
    return s.fertig(), (0.16, 0.22)


def ritter_zauber():
    s = Spur()
    for i, n in enumerate(('C4', 'E4', 'G4', 'C5')):
        s.leg(laute(N[n]), i * 0.11)
    return s.fertig(), (0.16, 0.22)


def ritter_ende():
    s = Spur()
    t = 0
    for n, d in (('G4', .15), ('G4', .15), ('C5', .30), ('E5', .15), ('C5', .15), ('E5', .15)):
        s.leg(blech(N[n], d + 0.02), t)
        t += d
    s.leg(blech(N['G5'], 0.85), t)
    s.leg(blech(N['E5'], 0.85, 0.6), t)
    s.leg(blech(N['C5'], 0.85, 0.5), t)
    for i, n in enumerate(('C3', 'G3', 'C4', 'E4', 'G4')):
        s.leg(laute(N[n], 1.0), t + 0.6 + i * 0.028, 0.8)
    return s.fertig(), (0.16, 0.22)


def detektiv_da():
    s = Spur()   # auf leisen Sohlen: gezupfte Schritte, dazwischen Schnippen
    for i, n in enumerate(('D4', 'F4', 'G4', 'A4')):
        s.leg(zupfbass(N[n]), i * 0.26)
        s.leg(schnipp(), i * 0.26 + 0.13)
    s.leg(zupfbass(N['D5'], 1.0), 1.10, 1.1)
    return s.fertig(), (0.12, 0.14)


def detektiv_zauber():
    s = Spur()   # „Aha!“: zwei Töne, der zweite springt hoch
    s.leg(zupfbass(N['A4'], 0.4), 0, 0.8)
    s.leg(zupfbass(N['F4'], 0.4), 0.14, 0.7)
    s.leg(zupfbass(N['D5'], 0.9), 0.32, 1.1)
    s.leg(schnipp(), 0.32)
    return s.fertig(), (0.12, 0.14)


def detektiv_ende():
    s = Spur()   # Fall gelöst: die Schritte noch einmal, dann der Schlussakkord
    for i, n in enumerate(('D4', 'F4', 'G4', 'A4', 'C5', 'A4')):
        s.leg(zupfbass(N[n]), i * 0.18)
        if i % 2:
            s.leg(schnipp(), i * 0.18)
    for n in ('D4', 'A4', 'D5', 'F4'):
        s.leg(zupfbass(N[n], 1.2), 1.16, 0.7)
    s.leg(schnipp(), 1.16)
    return s.fertig(), (0.12, 0.14)


THEMEN = {
    'einhorn': (einhorn_da, einhorn_zauber, einhorn_ende),
    'piraten': (piraten_da, piraten_zauber, piraten_ende),
    'dino': (dino_da, dino_zauber, dino_ende),
    'ritter': (ritter_da, ritter_zauber, ritter_ende),
    'detektiv': (detektiv_da, detektiv_zauber, detektiv_ende),
}
NAMEN = ('da', 'zauber', 'ende')


def fertig_machen(x, hall):
    x = raum(x, *hall)
    n = int(SR * (LANG - 0.05))
    if len(x) > n:                       # Nachhall auf höchstens 3 Sekunden kürzen, sanft ausblenden
        x = x[:n]
        b = int(SR * 0.4)
        x[-b:] *= np.linspace(1, 0, b) ** 2
    else:
        b = int(SR * 0.05)
        x[-b:] *= np.linspace(1, 0, b)
    x = x - np.mean(x)
    x = x * (0.10 / max(1e-9, np.sqrt(np.mean(x ** 2))))   # alle Signale etwa gleich laut
    spitze = np.max(np.abs(x))
    if spitze > 0.89:
        x *= 0.89 / spitze
    return x


def anteil_ueber(x, grenze=150):
    sp = np.abs(np.fft.rfft(x)) ** 2
    fr = np.fft.rfftfreq(len(x), 1 / SR)
    return float(np.sum(sp[fr >= grenze]) / max(1e-12, np.sum(sp)))


def mp3(pfad, x):
    roh = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    r = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0',
                        '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', '-f', 'mp3', pfad],
                       input=roh, capture_output=True)
    if r.returncode != 0:
        sys.exit('ffmpeg scheitert: ' + r.stderr.decode()[:300])


gesehen = {}
for thema, signale in THEMEN.items():
    ordner = os.path.join(WURZEL, 'app', 'themen', thema, 'klang')
    os.makedirs(ordner, exist_ok=True)
    for name, f in zip(NAMEN, signale):
        roh, hall = f()
        x = fertig_machen(roh, hall)
        dauer = len(x) / SR
        hoch = anteil_ueber(x)
        if dauer > LANG:
            sys.exit(f'{thema}/{name}: {dauer:.2f} s, länger als {LANG} s (H5)')
        if hoch < 0.5:
            sys.exit(f'{thema}/{name}: nur {hoch:.0%} des Klangs über 150 Hz (H5)')
        pfad = os.path.join(ordner, name + '.mp3')
        mp3(pfad, x)
        h = hashlib.sha256(open(pfad, 'rb').read()).hexdigest()
        if h in gesehen:
            sys.exit(f'{thema}/{name} ist gleich wie {gesehen[h]} (H4)')
        gesehen[h] = f'{thema}/{name}'
        print(f'{thema}/{name}.mp3: {dauer:.2f} s, {hoch:.0%} über 150 Hz, {os.path.getsize(pfad) // 1024} KB')
