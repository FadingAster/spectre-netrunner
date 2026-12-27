# Spectre: a boca do copiloto (Piper, voz faber). Recebe um texto por linha e devolve o som: 4 bytes com o tamanho (menor primeiro) e
# as amostras (22.050 Hz, 16 bits, mono). O primeiro pedaço vem vazio e quer dizer "pronta".
import os, struct, sys, warnings
warnings.filterwarnings('ignore')
from piper_tts import PiperVoice

if __name__ == '__main__':
    P = os.environ.get('SPECTRE_COPILOTO') or os.path.expanduser('~/spectre-copiloto')
    voz = PiperVoice.load(P + '/baixado/pt_BR-faber-medium.onnx')
    dizer = lambda t: b''.join(p.audio_int16_bytes for p in voz.synthesize(t))
    def manda(b): sys.stdout.buffer.write(struct.pack('<I', len(b)) + b); sys.stdout.buffer.flush()
    dizer('pronto')  # a primeira fala demora mais; fica para trás aqui
    manda(b'')
    for linha in sys.stdin.buffer: manda(dizer(linha.decode('utf8').strip()))
