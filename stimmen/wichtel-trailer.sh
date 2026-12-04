#!/bin/sh
# Wichtel Bommi: Trailer zusammensetzen (UNICORN-138). Drehbuch: app/themen/wichtel/geschichten.json, Abschnitt "trailer".
# Keine neuen Video-Szenen: Schnitt aus den fertigen Videos der Geschichten, dazu eine Aufnahme von Bommi und eine Texttafel.
# Aufruf (im Repo-Wurzelordner): stimmen/wichtel-trailer.sh <bommi-ton.mp3> <ziel.mp4>
# Bommis Ton setzt nach 0,6 s ein. Die Schnitte liegen auf seinen Satzpausen (gemessen mit silencedetect, siehe herstellung.md).
# Erst jede Szene einzeln schneiden, dann zusammensetzen: Mit allen Quellen in einem ffmpeg-Aufruf bleibt ffmpeg hängen.
set -e
T="$1"; Z="$2"
W=app/themen/wichtel
FONT=/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf
L=28.5
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
FF="ffmpeg -nostdin -loglevel error -y"

# Szene: Nummer, Quelle, Start im Quell-Video, Länge, [Zoom gegen Papierrand, z. B. 1.18]
szene() {
  Q=${5:-1}
  $FF -ss "$3" -t "$4" -i "$2" -an -vf "fps=30,scale=iw*$Q:ih*$Q,crop=iw/$Q:ih/$Q,scale=720:1280,setsar=1" -c:v libx264 -preset veryfast -crf 16 -pix_fmt yuv420p "$TMP/s$1.mp4"
}
szene 1 $W/muster/g1-video.mp4 4.0  2.9   # Tür im Schnee (G1): "Psst! Ich bin's, Bommi."
szene 2 $W/muster/g1-video.mp4 23.5 3.5   # kleine rote Tür (G1): "Im Advent ziehe ich bei euch ein …"
szene 3 $W/g3/g3-video.mp4     4.0  2.5   # Erde fliegt (G3): "Und nachts? Da ist was los!"
szene 4 $W/g2/g2-video.mp4     4.0  1.6   # Kekse (G2): "Kekskrümel überall."
szene 5 $W/g4/g4-video.mp4     8.0  1.7 1.32   # Schaum (G4): "Schaum bis unter die Mütze."
szene 6 $W/g5/g5-video.mp4     4.0  2.4   # Baustelle (G5): "Eine Baustelle mitten im Zimmer!"
# Szene 7: Aufbau vor der Wichteltür (Bild 5 aus G1, Tür, Schild, Wollschnur mit Bommel), langsam eingezoomt (UNICORN-167).
# Ein Bild mit einer Hand gibt es nicht; neu erzeugt wird nichts.
$FF -loop 1 -framerate 30 -t 4.3 -i $W/muster/g1-bild5.jpg -an -vf "scale=1440:2560,zoompan=z='1.08+0.12*on/129':x='iw/2-(iw/zoom/2)':y='ih*0.62-(ih/zoom*0.62)':d=1:s=720x1280:fps=30,setsar=1" -t 4.3 -c:v libx264 -preset veryfast -crf 16 -pix_fmt yuv420p "$TMP/s7.mp4"
szene 8 $W/g4/g4-video.mp4     20.0 3.4   # Wäscheleine mit Freunden (G4): "Für jede gute Tat wächst unsere Bommel-Kette!"

# Szene 9: Texttafel mit Bommi (6,2 s). „schatzweg.de“ groß und eigene Zeile, Bommi näher am Text (UNICORN-167).
$FF -f lavfi -i "color=c=0xFCFAEF:s=720x1280:r=30:d=6.2" -i $W/muster/bommi-vorlage.jpg -filter_complex "\
[1:v]scale=560:1003,setsar=1[bo];[0:v][bo]overlay=x=80:y=258,\
drawtext=fontfile=$FONT:text='8 Wichtelgeschichten':fontsize=54:fontcolor=0x9E2B25:x=(w-text_w)/2:y=80,\
drawtext=fontfile=$FONT:text='statt 24 Tage Stress':fontsize=46:fontcolor=0x4E6B2E:x=(w-text_w)/2:y=152,\
drawtext=fontfile=$FONT:text='Kostenlos auf':fontsize=40:fontcolor=0x5A3E2B:x=(w-text_w)/2:y=232,\
drawtext=fontfile=$FONT:text='schatzweg.de':fontsize=72:fontcolor=0x9E2B25:x=(w-text_w)/2:y=284,\
setsar=1,format=yuv420p" -t 6.2 -c:v libx264 -preset veryfast -crf 16 "$TMP/s9.mp4"

# Bild: Szenen aneinander, Einblende am Anfang, Ausblende am Ende
for i in 1 2 3 4 5 6 7 8 9; do echo "file '$TMP/s$i.mp4'"; done > "$TMP/liste.txt"
$FF -f concat -safe 0 -i "$TMP/liste.txt" -c copy "$TMP/bild.mp4"

# Ton für sich: Melodie leise am Anfang und lauter unter der Texttafel, Bommi ab 0,6 s.
# Alles vorher auf mono 44,1 kHz bringen; mit gemischten Formaten und asplit blieb ffmpeg beim Ende der Melodie hängen.
M="aresample=44100,aformat=channel_layouts=mono"
$FF -i $W/muster/bommi-melodie.mp3 -i $W/muster/bommi-melodie.mp3 -i "$T" -filter_complex "\
[0:a]$M,volume=0.35,afade=t=out:st=2.5:d=1.5[m1];[1:a]$M,volume=0.8,adelay=22300[m2];[2:a]$M,adelay=600[s];\
[m1][m2][s]amix=inputs=3:normalize=0:duration=longest[x];[x]apad=whole_dur=$L,atrim=0:$L,afade=t=out:st=27.6:d=0.9[a]" \
 -map "[a]" "$TMP/ton.wav"

# Bild und Ton zusammen
$FF -i "$TMP/bild.mp4" -i "$TMP/ton.wav" -vf "fade=t=in:st=0:d=0.5,fade=t=out:st=27.6:d=0.9" \
 -c:v libx264 -preset slow -crf 27 -profile:v high -movflags +faststart -c:a aac -b:a 96k -ac 1 -t $L "$Z"
