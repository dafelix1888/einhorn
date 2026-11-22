#!/usr/bin/env python3
"""Wichtel: hellen Buchseiten-Rand im fertigen Video wegschneiden (UNICORN-138, Abnahme UNICORN-158).

Aufruf:  python3 stimmen/wichtel-randlos.py <video.mp4> [ziel.mp4] [hand]   (ohne Ziel: nur messen)

hand (optional): Ausschnitt je Abschnitt von Hand, für Bilder mit weichem, gemaltem Rand, wo der Automat
Köpfe abschneiden würde. Fünf Einträge mit Komma: "auto", "-" (nicht schneiden) oder "mx:oben:hoehe"
(Mitte x, Oberkante y, Höhe in Pixeln, Breite folgt aus 9:16). Beispiel: auto,auto,auto,-,360:100:1180

Das Video besteht aus 5 Abschnitten (siehe wichtel-video.sh): Bild 1 (0-3,5 s), Clip 1, Clip 2, Clip 3
(je 8 s) und das Schlussbild (ab 27,5 s). Je Abschnitt wird der Rand gemessen (cremefarbenes Papier:
hell, wenig Farbe, rot >= blau; Schnee ist bläulich und zählt nicht). Hat ein Abschnitt Rand, wird er
für den ganzen Abschnitt gleich weit vergrößert (kein Wackeln), mittig im Bild ohne Rand, 9:16.
Ton wird unverändert übernommen. Kostet kein Guthaben.
"""
import subprocess, sys
import numpy as np
from PIL import Image

W, H = 720, 1280
GRENZEN = [0, 3.5, 11.5, 19.5, 27.5, 999]
RAND = 14  # Pixel Sicherheitsabstand zum ausgefransten Rand


def papier(a):
    a = a.astype(np.int16)
    mn, mx = a.min(axis=2), a.max(axis=2)
    return (mn > 195) & ((mx - mn) < 40) & (a[:, :, 0] >= a[:, :, 2])


def kante(anteil):
    """Wie viele Zeilen ab der Kante gehören zum Rand? 0, wenn kein fester Rand da ist."""
    voll = 0
    while voll < len(anteil) and anteil[voll] > 0.6:
        voll += 1
    if voll < 8:
        return 0
    i = voll
    while i < voll + 60 and anteil[i] > 0.08:  # ausgefranster Rand, höchstens 60 Pixel
        i += 1
    return i + RAND


def rand(a):
    p = papier(a)
    z, s = p.mean(axis=1), p.mean(axis=0)
    return kante(z), kante(z[::-1]), kante(s), kante(s[::-1])  # oben, unten, links, rechts


def bilder(pfad):
    proc = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", pfad, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                            stdout=subprocess.PIPE)
    n = W * H * 3
    while True:
        b = proc.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3)
    proc.wait()


def abschnitt(i_bild):
    t = i_bild / 30
    return next(k for k in range(5) if GRENZEN[k] <= t < GRENZEN[k + 1])


def ausschnitt(o, u, l, r):
    """Größter 9:16-Ausschnitt im randlosen Bereich, mittig."""
    if not (o or u or l or r):
        return None
    hb, wb = H - o - u, W - l - r
    h = min(hb, wb * 16 / 9)
    w = h * 9 / 16
    x = l + (wb - w) / 2
    y = o + (hb - h) / 2
    return (x, y, x + w, y + h)


def main():
    quelle = sys.argv[1]
    ziel = sys.argv[2] if len(sys.argv) > 2 else None
    maxi = [[0, 0, 0, 0] for _ in range(5)]
    for i, a in enumerate(bilder(quelle)):
        k = abschnitt(i)
        maxi[k] = [max(x, y) for x, y in zip(maxi[k], rand(a))]
    boxen = [ausschnitt(*m) for m in maxi]
    if len(sys.argv) > 3:
        teile = sys.argv[3].split(",")
        assert len(teile) == 5, "hand braucht 5 Einträge"
        for k, t in enumerate(teile):
            if t == "-":
                boxen[k] = None
            elif t != "auto":
                mx, y, h = (float(v) for v in t.split(":"))
                w = h * 9 / 16
                assert mx - w / 2 >= 0 and mx + w / 2 <= W and y >= 0 and y + h <= H, "Ausschnitt ragt aus dem Bild: " + t
                boxen[k] = (mx - w / 2, y, mx + w / 2, y + h)
    for k, (m, b) in enumerate(zip(maxi, boxen)):
        zoom = f"{H / (b[3] - b[1]):.2f}" if b else "-"
        print(f"Abschnitt {k + 1}: Rand oben/unten/links/rechts {m}, Zoom {zoom}")
    if not ziel:
        return
    enc = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                            "-r", "30", "-i", "-", "-i", quelle, "-map", "0:v", "-map", "1:a", "-c:v", "libx264",
                            "-preset", "slow", "-crf", "26", "-profile:v", "high", "-pix_fmt", "yuv420p",
                            "-c:a", "copy", "-movflags", "+faststart", "-shortest", ziel], stdin=subprocess.PIPE)
    for i, a in enumerate(bilder(quelle)):
        b = boxen[abschnitt(i)]
        if b:
            a = np.asarray(Image.fromarray(a).resize((W, H), Image.LANCZOS, box=b))
        enc.stdin.write(a.tobytes())
    enc.stdin.close()
    enc.wait()


if __name__ == "__main__":
    main()
