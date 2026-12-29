// Spectre: junta o canal de comandos e os avisos para a tela da estação (visor.html). Usado por receber.mjs --comandos.
import { Avisos, Sinal } from './avisos.mjs';
import { Canal, LISTAS } from './canal.mjs';
import { Pontos } from './mundo.mjs';

const MARCAS = 9; // quantas aparecem na imagem, das últimas
const SEM_NOTICIA = 30_000; // ms sem sinal com os motores ligados até destravar o Diário
const tem = (campo) => Object.hasOwn(LISTAS, campo ?? '');

export class Estacao {
  #avisos = new Avisos(); #semCanal = 'os comandos ainda não abriram'; #tMarca = 0; #parado = 0; #tContato = -Infinity; #pontos = new Pontos();
  sinal = new Sinal();
  /** Média do início da exposição até o quadro ser desenhado (ms), ou null. */
  atraso = null;
  /** Copiloto por voz (spectre-copiloto), ou null. Quem o cria é o receber.mjs, porque ele também usa esta estação. */
  copiloto = null;
  /** A casa e os momentos marcados por cima do vídeo (tecla P). */
  comPontos = true;
  /** A janela única (janela.mjs), com o Diário e os botões de ligar, ou null se a tela foi aberta sozinha. */
  janela = null;
  /**
   * voo: o que chega do drone pelo ELRS (voo.mjs), ou null. diario: guarda cada voo (spectre-diario), ou null.
   * abrirDiario(): abre a página dele, em outro programa. marcas: guarda os momentos marcados (spectre-diario), ou null.
   * relogio(): a hora agora no relógio da câmera do celular (ms), ou null se ainda não se sabe.
   */
  constructor({ voo = null, diario = null, abrirDiario = null, marcas = null, relogio = () => null, ...canal }) { this.canal = new Canal(canal); this.voo = voo; this.diario = diario; this.abrirDiario = abrirDiario; this.marcas = marcas; this.relogio = relogio; }

  /** Motores ligados, até onde se sabe. Se o sinal sumiu há mais tempo, ele pode ter caído: a última posição está no Diário. */
  noAr(agora = Date.now()) {
    const v = this.voo?.medir(agora); if (!v?.armado) return false; if (v.contato) this.#tContato = agora;
    return agora - this.#tContato < SEM_NOTICIA;
  }

  /** Algumas vezes por segundo: o diário guarda o instante. Um erro dele não pode derrubar o vídeo. */
  guardar(agora = Date.now()) {
    if (!this.diario || !this.voo) return;
    const e = this.canal.estado; try { this.diario.passo(this.voo.ponto(agora), agora, e && this.canal.vivo(agora) ? { gravando: e.gravar === '1' && !e.falha } : null, this.relogio()); } catch (x) { this.diario.erro = x.message; }
  }

  /** O que desenhar por cima de um quadro do vídeo (mundo.mjs). rumo: para onde a câmera apontava nele (ltr.mjs), ou null. */
  pontos(rumo, agora = Date.now()) {
    const l = this.comPontos ? this.voo?.lugar(agora) ?? null : null; // as marcas contam desde que os motores ligaram, mesmo as sem lugar
    const marcas = l && rumo && this.marcas ? this.marcas.lista.filter((m) => m.t >= l.armou).map((m, i) => ({ ...m, n: i + 1 })).filter((m) => typeof m.lat === 'number').slice(-MARCAS) : [];
    return this.#pontos.quadro(rumo, l, marcas, agora);
  }

  /** O que o celular disse por último. Sem contato ele continua gravando, então ainda vale. */
  #filmando() { const e = this.canal.estado; return !!e && e.gravar === '1' && !e.falha; }

  /** Marca o momento para achar depois, no vídeo e no Diário. Aperto repetido em menos de 1 s é o mesmo. */
  marcar(agora = Date.now()) {
    if (!this.marcas) return false; if (agora - this.#tMarca < 1000) return true;
    this.#tMarca = agora; const cel = this.relogio(), l = this.voo?.lugar(agora); this.marcas.marcar({ t: agora, cel: cel === null ? null : Math.round(cel), filmando: this.#filmando(), ...(l ? { lat: l.lat, lon: l.lon, altura: l.altura === null ? null : Math.round(l.altura) } : {}) }); return true;
  }

  /** Falso se a porta dos comandos não abriu: aí a tela mostra só o vídeo. */
  async abrir() {
    try { await this.canal.abrir(); this.#semCanal = null; } catch (e) { this.#semCanal = e.code === 'EADDRINUSE' ? 'outra estação já está aberta' : e.message; }
    return !this.#semCanal;
  }

  /** Quantas marcas há na gravação de agora. */
  #contar(agora) {
    if (!this.marcas) return null; if (!this.#filmando()) this.#parado = agora;
    return { quantas: this.marcas.lista.filter((m) => m.filmando && m.t > this.#parado).length, ultima: this.marcas.lista.at(-1) ?? null, erro: this.marcas.erro };
  }

  tela(agora = Date.now()) { const m = this.#montar(agora); return { ...m, ajustes: { ...m.ajustes, pontos: this.comPontos ? '1' : '0' }, copiloto: this.copiloto?.estado(agora) ?? null, janela: this.janela?.estado(agora) ?? null }; }

  #montar(agora) {
    const c = this.canal, video = { sinal: this.sinal.medir(agora), atraso: this.atraso, voo: this.voo?.medir(agora), noAr: this.noAr(agora), diario: this.diario && { pronto: this.diario.pronto, erro: this.diario.erro }, marcas: this.#contar(agora) };
    if (this.#semCanal) return this.#avisos.montar({ semCanal: this.#semCanal, ...video }, agora);
    return this.#avisos.montar({ estado: c.estado, tEstado: c.tEstado, pendente: c.pendente, desejado: c.desejado, erro: c.erro, querendo: c.querendo(), pedido: c.ajustador.pedido, recusado: c.ajustador.erro,
      falando: c.voz.falando, erroVoz: c.erroVoz, tFala: c.tFala, tReinicio: c.tReinicio, ...video }, agora);
  }

  /** Comando vindo da página. Falso se não for um dos conhecidos: nada do que ela manda vai direto para o celular. */
  comando(c) {
    if (c?.acao === 'marcar') return this.marcar();
    if (c?.acao === 'pontos') { this.comPontos = typeof c.ligar === 'boolean' ? c.ligar : !this.comPontos; return true; }
    if (c?.acao === 'copiloto') { if (!this.copiloto) return false; this.copiloto.alternar(); return true; }
    if (c?.acao === 'simular' || c?.acao === 'ouvir') return !!this.janela && typeof c.ligar === 'boolean' && this.janela[c.acao](c.ligar);
    // Funciona mesmo sem o celular. Com o drone armado, não: abriria uma janela na frente do vídeo.
    if (c?.acao === 'diario') { if (!this.abrirDiario || this.noAr()) return false; this.abrirDiario(); return true; }
    if (this.#semCanal || !c || typeof c !== 'object') return false;
    switch (c.acao) {
      case 'gravar': this.canal.alternar(); return true;
      case 'falar': this.canal.falar(); return true;
      case 'volume': if (c.d !== 10 && c.d !== -10) return false; this.canal.volume(c.d); return true;
      case 'seguinte': if (!tem(c.campo)) return false; this.canal.seguinte(c.campo); return true;
      case 'ajuste': if (!tem(c.campo) || !LISTAS[c.campo].includes(c.valor)) return false; this.canal.pedir({ [c.campo]: c.valor }); return true;
      case 'video': if (typeof c.ligar !== 'boolean') return false; this.canal.video(c.ligar); return true;
      case 'reiniciar': this.canal.reiniciar(); return true;
      default: return false;
    }
  }

  fechar() { this.copiloto?.fechar(); try { this.diario?.fechar(); } catch { /* o que já foi guardado continua lá */ } this.canal.fechar(); }
}
