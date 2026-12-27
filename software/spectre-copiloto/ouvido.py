# Spectre: o ouvido do copiloto (Vosk). Recebe som pela entrada padrão (16 kHz, 16 bits, mono) e escreve uma linha JSON por acontecimento:
#   {"pronto": true}   {"chamou": true, "t": 3.1}   {"ordem": "marcar", "frase": "marca", "certeza": 0.98, "t": 3.9}   {"ignorou": "grava", "t": 9.0}
# t: segundo do som em que decidiu. Nada do que se fala é guardado: só os últimos 12 s ficam na memória, para a segunda escuta.
#
# Só obedece a uma frase inteira de frases.json depois do nome, na mesma fala ("copiloto, marca") ou até 4 s depois ("copiloto... marca").
# A lista fechada faz o Vosk achar comando dentro de conversa ("meu copiloto grava tudo no caderno"). Por isso o mesmo trecho passa por
# uma segunda escuta, sem lista: se ela ouvir bem mais letras que o comando, era conversa. Conta letras porque nela "velocidade" pode sair "pela cidade".
import json, os, re, sys
from vosk import Model, KaldiRecognizer, SetLogLevel
HZ, SOBRA, ESPERA, ANTES, GUARDA = 16000, 4, 4.0, 0.5, 12


class Ouvido:
    def __init__(self, modelo, lista):
        self.modelo, self.nome, self.certeza, self.frases = modelo, lista['chamado'], lista['certeza'], lista['frases']
        self.junto = self.com_lista([self.nome] + [self.nome + ' ' + f for f in self.frases])
        self.livre = KaldiRecognizer(modelo, HZ)
        self.som, self.antes = bytearray(), 0  # antes: amostras que já saíram da memória
        self.solto = None  # ligado só enquanto espera o comando de quem chamou

    def com_lista(self, frases):
        k = KaldiRecognizer(self.modelo, HZ, json.dumps(frases + ['[unk]'], ensure_ascii=False))
        k.SetWords(True)
        return k

    def trecho(self, inicio): return bytes(self.som[max(0, inicio - self.antes) * 2:])

    def certo(self, r): return min(p['conf'] for p in r['result']) >= self.certeza

    def julgar(self, frase, r, inicio, agora):
        if not self.certo(r): return []
        self.livre.Reset()
        self.livre.AcceptWaveform(self.trecho(inicio))
        ouviu = re.sub(r'^((com )?o )?piloto\b|^' + self.nome + r'\b', '', json.loads(self.livre.FinalResult()).get('text', ''))
        if len(ouviu.replace(' ', '')) - len(frase.replace(' ', '')) > SOBRA: return [{'ignorou': frase, 't': agora / HZ}]
        return [{'ordem': self.frases[frase], 'frase': frase, 'certeza': round(min(p['conf'] for p in r['result']), 2), 't': agora / HZ}]

    def receber(self, pcm):
        self.som += pcm
        sobra = max(0, len(self.som) - GUARDA * HZ * 2)
        del self.som[:sobra]
        self.antes += sobra // 2
        agora, saida = self.antes + len(self.som) // 2, []
        if self.solto: saida += self.esperar(pcm, agora)
        if not self.junto.AcceptWaveform(pcm): return saida
        r = json.loads(self.junto.Result())
        texto = r.get('text', '')
        if texto == self.nome and self.certo(r):
            self.solto, self.comeco = self.com_lista(list(self.frases)), int(r['result'][-1]['end'] * HZ)
            saida += [{'chamou': True, 't': agora / HZ}] + self.esperar(self.trecho(self.comeco), agora)
        elif texto.startswith(self.nome + ' ') and texto[len(self.nome) + 1:] in self.frases:
            self.solto = None
            saida += self.julgar(texto[len(self.nome) + 1:], r, int((r['result'][0]['start'] - ANTES) * HZ), agora)
        return saida

    def esperar(self, pcm, agora):
        if self.solto.AcceptWaveform(pcm):
            r = json.loads(self.solto.Result())
            texto = r.get('text', '')
            if not texto: return []
            self.solto = None
            return self.julgar(texto, r, max(self.comeco, self.comeco + int((r['result'][0]['start'] - ANTES) * HZ)), agora) if texto in self.frases else []
        if agora - self.comeco > ESPERA * HZ and not json.loads(self.solto.PartialResult()).get('partial'): self.solto = None
        return []


if __name__ == '__main__':
    SetLogLevel(-1)
    P = os.environ.get('SPECTRE_COPILOTO') or os.path.expanduser('~/spectre-copiloto')
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'frases.json'), encoding='utf8') as f: lista = json.load(f)
    diz = lambda o: print(json.dumps(o, ensure_ascii=False), flush=True)
    o = Ouvido(Model(P + '/modelos/vosk-model-small-pt-0.3'), lista)
    diz({'pronto': True})
    while pcm := sys.stdin.buffer.read(HZ // 10 * 2):
        for x in o.receber(pcm): diz(x)
