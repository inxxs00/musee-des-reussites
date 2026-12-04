"""Pré-enregistre la voix naturelle du musée avec Piper (synthèse vocale neuronale libre, voix fr_FR-siwis-medium).
Usage :
  python3 -m venv piper-env && piper-env/bin/pip install piper-tts
  piper-env/bin/python -m piper.download_voices fr_FR-siwis-medium
  node outils/textes-voix.js > /tmp/phrases.json
  piper-env/bin/python outils/voix.py /tmp/phrases.json fr_FR-siwis-medium.onnx audio/voix
Seules les phrases nouvelles sont générées. Conversion en AAC (.m4a) avec afconvert (macOS)."""
import json, os, subprocess, sys, tempfile, wave
from piper import PiperVoice, SynthesisConfig

phrases_json, modele, sortie = sys.argv[1:4]
os.makedirs(sortie, exist_ok=True)
voix = PiperVoice.load(modele)
reglage = SynthesisConfig(length_scale=1.08, noise_scale=0.6, noise_w_scale=0.8)
phrases = json.load(open(phrases_json, encoding='utf-8'))
faites = 0
for p in phrases:
    dest = os.path.join(sortie, p['cle'] + '.m4a')
    if os.path.exists(dest):
        continue
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
        chemin = tmp.name
    with wave.open(chemin, 'wb') as wf:
        voix.synthesize_wav(p['texte'], wf, syn_config=reglage)
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '40000', '-c', '1', chemin, dest], check=True)
    os.remove(chemin)
    faites += 1
json.dump(sorted(p['cle'] for p in phrases), open(os.path.join(sortie, 'index.json'), 'w'))
print(f'{faites} phrases générées, {len(phrases)} au total')
