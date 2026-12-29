// Spectre: do estado do celular e do vídeo para o que a tela da estação mostra. Sem rede e sem relógio próprio.
//
// Um aviso por vez, o mais grave primeiro. "grave" é o que pode custar o celular, o drone ou a filmagem.
import { SEM_CONTATO } from './canal.mjs';

const BREVE = 6000, RECUSA = 4000, POUCO_GB = 10, JANELA = 2000, VOZ = 2000, REINICIO = 20_000, MARCOU = 2500; // ms, GB
const MOTIVOS = { sem_quadros: 'a câmera parou de mandar imagem', sem_espaco: 'acabou o espaço', sem_camera_de_filmar: 'não achou a câmera de filmar', sem_tamanho_de_video: 'a câmera não tem esse tamanho de vídeo' };
const NOMES = { foco: 'o foco', quali: 'a qualidade', cor: 'a cor', borrao: 'o limite de borrão', filma: 'trocar de câmera', vol: 'o volume', fps: 'os quadros por segundo', formato: 'o formato do vídeo', piloto: 'o vídeo de pilotar', reiniciar: 'reiniciar' };
/** Nomes que o Betaflight manda (crsf.c). AIR é o acro com os motores sempre girando. */
const MODOS = { ACRO: 'Acro', AIR: 'Acro', STAB: 'Nivelado', HOR: 'Horizonte', RTH: 'Voltando', MANU: 'Manual', ANGL: 'Nivelado', PASS: 'Manual', ALTH: 'Segura altura', POSH: 'Parado no ar', PHFL: 'Perdeu o ponto', WAIT: 'Sem GPS', '!FS!': 'Falha' };
const LQ_FRACO = 70, LQ_RUIM = 50; // %; valores de partida, para acertar em voo
const VAZIA = 3.3, CHEIA = 4.2, DECOLA = 4, SATELITES = 8; // V por célula; decola com quase cheia; os dois últimos também são de partida
const numero = (v) => (v === undefined || v === null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
const virgula = (n) => String(n).replace('.', ',');

/** "2160p30" -> "4K 30". */
export const tamanho = (v) => { const m = /^(\d+)p(\d+)$/.exec(v ?? ''); return m ? `${m[1] === '2160' ? '4K' : m[1] + 'p'} ${m[2]}` : v ?? ''; };

/** "120_h265" -> "120 quadros em H.265". */
const doPiloto = (v) => { const [q, f] = v.split('_'); return `${q} quadros em ${f === 'h265' ? 'H.265' : 'H.264'}`; };

const LADOS = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'];
/** 312 -> "312° noroeste". */
const paraOnde = (g) => `${Math.round(g) % 360}° ${LADOS[Math.round(g / 45) % 8]}`;

/** Os números do drone, a partir de Voo.medir. */
function doDrone(v) {
  const caixa = (texto, nota = '', nivel = '') => ({ texto: texto ?? '—', nota: texto === null ? '' : nota, nivel }), n = (x, unidade) => (x === null ? null : `${Math.round(x)}${unidade}`), usb = v.celula !== null && v.celula < 1;
  const s = v.voando ?? 0, d = (x) => String(x).padStart(2, '0');
  return {
    drone: usb ? { texto: '—', nota: 'sem bateria', nivel: '' } : caixa(v.v === null ? null : `${virgula(v.v.toFixed(1))} V`, v.v === null ? '' : `${virgula(v.celula.toFixed(2))} V por célula`, v.bateria),
    controle: !v.visto ? { texto: '—', nota: 'esperando o drone', nivel: '' } : !v.contato ? { texto: 'sem sinal', nota: '', nivel: v.armado ? 'pior' : 'ruim' } : caixa(`${v.lq}%`, `−${Math.abs(v.dbm)} dBm`, v.lq < LQ_RUIM ? 'pior' : v.lq < LQ_FRACO ? 'ruim' : ''),
    altura: caixa(n(v.altura, ' m'), 'do chão'), distancia: caixa(n(v.distancia, ' m'), 'da partida'), velocidade: caixa(n(v.velocidade, ' km/h')),
    modo: caixa(v.modo === null ? null : MODOS[v.modo] ?? v.modo, v.armado ? 'armado' : 'desarmado', v.contato && v.modo === '!FS!' ? 'pior' : ''),
    gps: caixa(n(v.sats, ''), 'satélites'), bussola: caixa(v.bussola == null ? null : paraOnde(v.bussola)), tempo: caixa(v.voando === null ? null : `${d(Math.floor(s / 60))}:${d(s % 60)}`, v.mah === null ? '' : `${v.mah} mAh gastos`),
  };
}

/** O que falta para decolar, pelos números da tela. Sem ELRS, só fala do celular. */
function conferir(v, s, contato, termico) {
  const bom = { sinal: s.sinal.texto === 'bom', celular: contato && termico < 2 && !s.celular.nivel, espaco: contato && s.espaco.texto !== '—' && !s.espaco.nivel };
  const faltam = Object.entries(v ? { drone: v.celula !== null && v.celula >= DECOLA, controle: v.contato && !s.controle.nivel, gps: v.sats !== null && v.sats >= SATELITES, ...bom } : bom).filter(([, sim]) => !sim).map(([id]) => id);
  if (v?.armado) return { texto: 'No ar', ok: true, faltam: [] };
  return { texto: faltam.length ? 'Ainda não' : !v ? 'Celular pronto' : v.simulado ? 'Pronto (simulado)' : 'Pronto para voar', ok: !faltam.length, faltam };
}

/** Quadros que chegaram inteiros nos últimos 2 s. */
export class Sinal {
  #q = [];
  quadro(bom, t) { this.#q.push([t, bom]); this.#limpar(t); }
  #limpar(t) { while (this.#q.length > 1 && t - this.#q[0][0] > JANELA) this.#q.shift(); } // o último fica: diz que já houve vídeo
  /** null enquanto nenhum vídeo chegou. */
  medir(t) {
    if (!this.#q.length) return null;
    this.#limpar(t);
    if (t - this.#q.at(-1)[0] > 1000) return { texto: 'sem imagem', nivel: 'pior' };
    const p = this.#q.filter((x) => x[1]).length / this.#q.length;
    return p >= 0.99 ? { texto: 'bom', nivel: '' } : p >= 0.9 ? { texto: 'fraco', nivel: 'ruim' } : { texto: 'ruim', nivel: 'pior' };
  }
}

export class Avisos {
  #desde = new Map(); #perdidos = 0; #tPerdeu = -Infinity;
  /** O aviso só vale por algum tempo depois de aparecer; quando muda de texto, conta de novo. */
  #breve(tipo, texto, t, ms) {
    if (!texto) { this.#desde.delete(tipo); return null; }
    const d = this.#desde.get(tipo);
    if (d?.texto !== texto) this.#desde.set(tipo, { texto, t });
    return t - this.#desde.get(tipo).t <= ms ? texto : null;
  }

  /**
   * entrada: { estado, tEstado, pendente, desejado, erro, querendo, pedido, recusado, falando, erroVoz, tFala, tReinicio } do Canal, { sinal, atraso }
   * do vídeo, { voo } de Voo.medir se houver ELRS, noAr: motores ligados e com notícia recente, { diario: { pronto, erro } } se os voos são guardados, { marcas: { quantas, ultima, erro } } se dá para marcar o momento, ou { semCanal: motivo } se a porta dos comandos não abriu.
   */
  montar(x, agora) {
    const contato = !x.semCanal && !!x.estado && agora - x.tEstado <= SEM_CONTATO, e = contato ? x.estado : {};
    const gravando = e.gravar === '1' && !e.falha, abrindo = e.falha === 'abrindo', termico = numero(e.termico) ?? 0;
    const calor = (e.calor ?? '').split(','), menor = calor.includes('filme_menor'), piloto = calor.includes('piloto_menor'), parado = calor.includes('filme_parado') || e.falha === 'calor';
    const gb = numero(e.livre_gb), graus = numero(e.bat_c), perd = contato ? numero(e.perdidos) : null, vol = numero(e.vol);
    if (perd !== null) { if (perd > this.#perdidos) this.#tPerdeu = agora; if (perd < this.#perdidos) this.#tPerdeu = -Infinity; this.#perdidos = perd; }

    const reduzido = menor && piloto ? 'Esquentou: filmagem e imagem de pilotar reduzidas' : menor ? 'Esquentou: filmagem reduzida' : piloto ? 'Esquentou: imagem de pilotar reduzida' : termico >= 2 ? 'Celular esquentando' : null;
    const quente = this.#breve('calor', reduzido, agora, BREVE);
    const recusa = this.#breve('recusa', x.recusado ? `O celular não aceitou ${NOMES[x.recusado] ?? x.recusado}` : null, agora, RECUSA);
    const falha = e.falha && !abrindo && e.falha !== 'calor' ? e.falha : contato && x.erro ? x.erro : null;
    const ligado = e.piloto !== '0', trocando = ligado && e.trocando === '1', cego = x.sinal?.texto === 'sem imagem';
    const naoTrocou = this.#breve('piloto', e.piloto_falha ? `O celular não conseguiu ${doPiloto(e.piloto_falha)}: voltou ao que estava` : null, agora, BREVE);
    const guardado = this.#breve('diario', x.diario?.pronto && !x.diario.erro ? 'Voo guardado. Complete no Diário (tecla D)' : null, agora, BREVE);
    const marca = x.marcas?.ultima, naoMarcou = !!x.marcas?.erro && agora - x.marcas.erro.t <= RECUSA, marcou = !!marca && agora - marca.t <= MARCOU;
    const daMarca = naoMarcou ? 'A marca não foi guardada' : !marcou ? null : !marca.filmando ? (x.estado ? 'Marcado, mas o celular não está gravando' : 'Marcado só no Diário: sem contato com o celular') : marca.cel === null ? 'Marcado só no Diário: ligue o vídeo de pilotar' : 'Momento marcado';
    const reiniciando = !!x.tReinicio && agora - x.tReinicio < REINICIO;
    const sinal = !ligado ? { texto: 'parado', nivel: 'ruim' } : trocando && cego ? { texto: 'trocando', nivel: '' } : x.sinal;
    const calado = x.falando && e.voz !== '1' && agora - x.tFala > VOZ;
    const voz = x.erroVoz ? 'falha' : !x.falando ? 'mudo' : e.voz === '1' ? 'falando' : calado ? 'falha' : 'abrindo';

    const drone = x.voo ? doDrone(x.voo) : {}, noAr = !!x.voo?.armado;
    const lista = [
      [noAr && !x.voo.contato, 'Drone sem sinal do controle', true],
      [noAr && x.voo.modo === '!FS!', 'Drone em emergência: perdeu o controle', true],
      [noAr && x.voo.bateria === 'pior', 'Bateria do drone no fim: POUSE', true],
      [termico >= 5, 'Celular vai desligar de quente: POUSE', true],
      [noAr && x.voo.bateria === 'ruim', 'Bateria do drone baixa: volte'],
      [noAr && drone.controle.nivel === 'pior', 'Sinal do controle fraco: volte'],
      [!!daMarca, daMarca],
      [!!x.semCanal, `Só vídeo: ${x.semCanal}`],
      [!x.semCanal && !contato && reiniciando, 'Reiniciando o app do celular'],
      [!x.semCanal && !contato && !reiniciando && !!x.estado, 'Sem contato com o celular' + (x.estado?.gravar === '1' ? '. A gravação continua nele' : ''), true],
      [!!x.diario?.erro, 'Este voo não está sendo guardado no Diário'],
      [!!guardado, guardado],
      [!x.semCanal && !x.estado, 'Procurando o celular'],
      [!!falha, `Não está gravando: ${MOTIVOS[falha] ?? falha}`, true],
      [!!x.erroVoz, `Voz: ${x.erroVoz}`],
      [contato && x.falando && vol === 0, 'Celular sem volume: ninguém ouve'],
      [contato && calado, 'A voz não está saindo no celular'],
      [!ligado, 'Vídeo de pilotar parado'],
      [parado, 'Filmagem parada pelo calor'],
      [gb !== null && gb < POUCO_GB, `Pouco espaço no celular: ${virgula(gb)} GB`],
      [!!recusa, recusa],
      [!!naoTrocou, naoTrocou],
      [!!quente, quente],
    ];
    const a = lista.find(([sim, , grave]) => sim && grave) ?? lista.find(([sim]) => sim);

    const status = {
      sinal: { texto: sinal?.texto ?? '—', nota: sinal && !cego && ligado && x.atraso !== null && x.atraso !== undefined ? `${Math.round(x.atraso)} ms` : '', nivel: sinal?.nivel ?? '' },
      celular: { texto: graus === null ? '—' : `${Math.round(graus)} °C`, nota: !contato ? '' : termico >= 5 ? 'vai desligar' : menor || piloto || parado ? 'qualidade reduzida' : termico >= 2 ? 'esquentando' : 'temperatura normal', nivel: termico >= 5 ? 'pior' : reduzido || parado ? 'ruim' : '' },
      espaco: { texto: gb === null ? '—' : `${gb < POUCO_GB ? virgula(gb) : Math.floor(gb)} GB`, nota: gb === null ? '' : 'livres', nivel: gb !== null && gb < POUCO_GB ? 'ruim' : '' },
      perdidos: { texto: perd === null ? '—' : String(perd), nota: perd === null ? '' : 'nesta gravação', nivel: perd !== null && agora - this.#tPerdeu <= BREVE ? 'ruim' : '' },
      ...drone,
    };
    return {
      contato, gravando, parar: !!x.querendo, seg: numero(e.seg) ?? 0, video: tamanho(e.video), lente: e.lente ?? null,
      pedindo: x.pendente ? (x.desejado ? 'gravar' : 'parar') : abrindo ? 'gravar' : null,
      status,
      /** Para os mostradores e o radar; carga: de 0 (vazia) a 1 (cheia), só pela tensão. */
      voo: x.voo ? { simulado: x.voo.simulado, contato: x.voo.contato, armado: x.voo.armado, carga: x.voo.celula === null ? null : Math.round(Math.min(1, Math.max(0, (x.voo.celula - VAZIA) / (CHEIA - VAZIA))) * 100) / 100, lq: x.voo.lq, kmh: x.voo.velocidade, distancia: x.voo.distancia, direcao: x.voo.direcao, proa: x.voo.proa, bussola: x.voo.bussola ?? null } : null,
      pronto: conferir(x.voo, status, contato, termico),
      ajustes: { foco: e.foco ?? null, quali: e.quali ?? null, cor: e.cor ?? null, borrao: e.borrao ?? null, filma: e.filma ?? null, fps: trocando ? null : e.fps ?? null, formato: trocando ? null : e.formato ?? null, vol },
      mudando: { ...(e.cor === 'travada' && e.cor_travada === '0' ? { cor: 'travada' } : {}), ...(trocando ? { fps: e.fps, formato: e.formato } : {}), ...x.pedido },
      naoAceita: [...(e.borrao_falha ? ['borrao'] : []), ...(contato && (e.chao === '0' || e.filma === undefined) ? ['filma'] : []), ...(contato && e.piloto === undefined ? ['fps', 'formato', 'piloto'] : [])], // 'chao=0': o celular não achou a câmera de zoom; o que ele não informa é de um app antigo
      piloto: { ligado, trocando }, diario: !x.diario ? null : { livre: !(x.noAr ?? noAr) }, marcas: x.marcas?.quantas ?? null,
      voz, aviso: a ? { texto: a[1], grave: !!a[2] } : null,
    };
  }
}
