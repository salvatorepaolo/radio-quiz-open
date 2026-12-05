#!/usr/bin/env bash
# Scarica i modelli di IA usati nel browser (TotalSegmentator, MONAI noduli, SynthSeg, onnxruntime-web: tutti open source)
# in cloud/web/modelli-ia e ne controlla lo SHA-256. Non stanno in git per le dimensioni (~120 MB compressi).
# Serve solo a chi costruisce l'immagine dai sorgenti: l'immagine pronta (ghcr.io/salvatorepaolo/radio-quiz-onpremise)
# li contiene già. Senza modelli la piattaforma funziona lo stesso, ma senza le funzioni di IA nel visualizzatore.
#   bash onprem/scarica-modelli.sh            (dalla cartella piattaforma-quiz)
set -euo pipefail
VER=modelli-ia-1
SHA=c5068be0d5e133f9802e560fe3e60219277792883962fab0c97ff360346565d3
URL="https://github.com/salvatorepaolo/radio-quiz-open/releases/download/${VER}/${VER}.tar.gz"
cd "$(dirname "$0")/../cloud/web"
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
echo "Scarico ${URL}"
curl -fL --retry 3 -o "$TMP" "$URL"
if command -v sha256sum >/dev/null; then CALC=$(sha256sum "$TMP" | cut -d' ' -f1); else CALC=$(shasum -a 256 "$TMP" | cut -d' ' -f1); fi
[ "$CALC" = "$SHA" ] || { echo "✖ SHA-256 diverso: atteso $SHA, trovato $CALC"; exit 1; }
tar -xzf "$TMP" --no-same-owner
chmod -R a+rX modelli-ia
echo "✓ modelli in $(pwd)/modelli-ia"; du -sh modelli-ia
