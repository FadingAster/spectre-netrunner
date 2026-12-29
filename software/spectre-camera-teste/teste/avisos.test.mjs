// O que a tela da estação mostra, a partir do estado do celular (pc/avisos.mjs).  node --test teste/avisos.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Avisos, Sinal } from '../pc/avisos.mjs';

const T = 1_000_000, bom = { nivel: '', texto: 'bom' };
const cel = (mais = {}) => ({ gravar: '1', video: '2160p30', seg: '134', foco: '5', quali: '4k30', cor: 'travada', cor_travada: '1', borrao: 'auto', filma: 'frente', vol: '80', perdidos: '0', livre_gb: '212.4', termico: '0', bat_c: '34.0', piloto: '1', fps: '60', formato: 'h264', ...mais });
const entra = (estado, mais = {}) => ({ estado, tEstado: T, pendente: false, desejado: 1, erro: null, pedido: null, recusado: null, querendo: true, falando: false, erroVoz: null, tFala: 0, sinal: bom, atraso: 98.4, ...mais });
const de = (estado, mais, t = T) => new Avisos().montar(entra(estado, mais), t);

test('voando sem problema: números certos e nenhum aviso', () => {
  const m = de(cel());
  assert.equal(m.contato, true); assert.equal(m.gravando, true); assert.equal(m.parar, true); assert.equal(m.seg, 134); assert.equal(m.video, '4K 30'); assert.equal(m.aviso, null);
  assert.deepEqual(m.status, { sinal: { texto: 'bom', nota: '98 ms', nivel: '' }, celular: { texto: '34 °C', nota: 'temperatura normal', nivel: '' }, espaco: { texto: '212 GB', nota: 'livres', nivel: '' }, perdidos: { texto: '0', nota: 'nesta gravação', nivel: '' } });
  assert.deepEqual(m.ajustes, { foco: '5', quali: '4k30', cor: 'travada', borrao: 'auto', filma: 'frente', fps: '60', formato: 'h264', vol: 80 });
});

test('sem contato: aviso grave, números viram traço e diz se a gravação continua', () => {
  const m = de(cel(), {}, T + 1600);
  assert.equal(m.contato, false); assert.deepEqual(m.aviso, { texto: 'Sem contato com o celular. A gravação continua nele', grave: true });
  assert.equal(m.status.celular.texto, '—'); assert.equal(m.status.espaco.texto, '—'); assert.equal(m.status.perdidos.texto, '—');
  assert.equal(de(cel({ gravar: '0' }), {}, T + 1600).aviso.texto, 'Sem contato com o celular');
  assert.deepEqual(de(null, { tEstado: 0 }).aviso, { texto: 'Procurando o celular', grave: false });
  assert.equal(de(cel(), {}, T + 1400).contato, true);
});

test('os avisos graves ganham dos outros, nesta ordem', () => {
  const tudo = cel({ termico: '5', falha: 'sem_quadros', calor: 'filme_menor', livre_gb: '3.0' });
  assert.deepEqual(de(tudo).aviso, { texto: 'Celular vai desligar de quente: POUSE', grave: true });
  assert.deepEqual(de({ ...tudo, termico: '3' }).aviso, { texto: 'Não está gravando: a câmera parou de mandar imagem', grave: true });
  assert.deepEqual(de(cel({ gravar: '0', falha: 'calor', termico: '4', calor: 'filme_menor,filme_parado', livre_gb: '3.0' })).aviso, { texto: 'Filmagem parada pelo calor', grave: false });
  assert.deepEqual(de(cel({ calor: 'filme_menor', livre_gb: '9.9' })).aviso, { texto: 'Pouco espaço no celular: 9,9 GB', grave: false });
});

test('não está gravando: diz o motivo em português, e "abrindo" não é problema', () => {
  assert.equal(de(cel({ gravar: '0', falha: 'sem_espaco' })).aviso.texto, 'Não está gravando: acabou o espaço');
  assert.equal(de(cel({ gravar: '0', falha: 'IOException' })).aviso.texto, 'Não está gravando: IOException');
  assert.equal(de(cel({ gravar: '0' }), { erro: 'sem_camera_de_filmar' }).aviso.texto, 'Não está gravando: não achou a câmera de filmar');
  const a = de(cel({ gravar: '0', falha: 'abrindo' }));
  assert.equal(a.aviso, null); assert.equal(a.pedindo, 'gravar'); assert.equal(a.gravando, false);
});

test('qualidade reduzida pelo calor: avisa por 6 s e depois só marca o celular; se piorar, avisa de novo', () => {
  const a = new Avisos(), e = (c, t) => a.montar(entra(cel(c), { tEstado: t }), t);
  const m = e({ termico: '3', calor: 'filme_menor', video: '1080p30', bat_c: '43.2' }, T);
  assert.deepEqual(m.aviso, { texto: 'Esquentou: filmagem reduzida', grave: false }); assert.equal(m.status.celular.nivel, 'ruim'); assert.equal(m.status.celular.texto, '43 °C');
  assert.equal(e({ termico: '3', calor: 'filme_menor' }, T + 5900).aviso?.texto, 'Esquentou: filmagem reduzida');
  const d = e({ termico: '3', calor: 'filme_menor' }, T + 6100);
  assert.equal(d.aviso, null); assert.equal(d.status.celular.nivel, 'ruim'); assert.equal(d.status.celular.nota, 'qualidade reduzida');
  assert.equal(e({ termico: '3', calor: 'filme_menor,piloto_menor' }, T + 9000).aviso?.texto, 'Esquentou: filmagem e imagem de pilotar reduzidas');
  assert.equal(de(cel({ termico: '2' })).aviso.texto, 'Celular esquentando');
});

test('o que o celular recusou aparece por 4 s; o que ele não aceita fica apagado', () => {
  const a = new Avisos(), e = (r, t) => a.montar(entra(cel(), { recusado: r, tEstado: t }), t);
  assert.equal(e('borrao', T).aviso.texto, 'O celular não aceitou o limite de borrão'); assert.equal(e('borrao', T + 3900).aviso?.texto, 'O celular não aceitou o limite de borrão'); assert.equal(e('borrao', T + 4100).aviso, null);
  assert.equal(e(null, T + 5000).aviso, null); assert.equal(e('foco', T + 6000).aviso.texto, 'O celular não aceitou o foco');
  assert.deepEqual(de(cel({ borrao_falha: 'nao_aceita' })).naoAceita, ['borrao']);
  assert.deepEqual(de(cel({ chao: '0' })).naoAceita, ['filma'], 'celular sem câmera de zoom'); assert.deepEqual(de(cel({ chao: '1', filma: 'chao' })).naoAceita, []);
  assert.equal(e('filma', T).aviso.texto, 'O celular não aceitou trocar de câmera');
});

test('enquanto o celular não confirma, mostra o pedido como pedido', () => {
  const m = de(cel({ gravar: '0' }), { pendente: true, desejado: 1, pedido: { foco: '10' } });
  assert.equal(m.gravando, false); assert.equal(m.pedindo, 'gravar'); assert.deepEqual(m.mudando, { foco: '10' }); assert.equal(m.ajustes.foco, '5');
  assert.equal(de(cel(), { pendente: true, desejado: 0 }).pedindo, 'parar');
  assert.equal(de(cel({ cor_travada: '0' })).mudando.cor, 'travada'); // pediu para travar e o branco ainda está assentando
});

test('voz: só diz que está falando quando o celular diz que toca', () => {
  const v = (e, m, t = T) => de(cel(e), { tEstado: t, ...m }, t);
  assert.equal(v({}, {}).voz, 'mudo'); assert.equal(v({ voz: '1' }, { falando: true, tFala: T - 3000 }).voz, 'falando'); assert.equal(v({}, { falando: true, tFala: T - 500 }).voz, 'abrindo');
  assert.equal(v({}, { falando: true, tFala: T - 3000 }).aviso.texto, 'A voz não está saindo no celular');
  assert.equal(v({ vol: '0', voz: '1' }, { falando: true, tFala: T - 3000 }).aviso.texto, 'Celular sem volume: ninguém ouve');
  assert.equal(v({}, { erroVoz: 'nenhum microfone neste PC' }).aviso.texto, 'Voz: nenhum microfone neste PC');
});

test('quadros perdidos: marca por 6 s quando aumenta; sem gravar, traço', () => {
  const a = new Avisos(), e = (n, t) => a.montar(entra(cel({ perdidos: n }), { tEstado: t }), t).status.perdidos;
  assert.equal(e('0', T).nivel, ''); assert.equal(e('3', T + 1000).nivel, 'ruim'); assert.equal(e('3', T + 6900).nivel, 'ruim'); assert.equal(e('3', T + 7100).nivel, ''); assert.equal(e('0', T + 8000).nivel, '');
  assert.equal(de(cel({ gravar: '0', perdidos: undefined })).status.perdidos.texto, '—');
});

test('sinal: conta os quadros bons dos últimos 2 s', () => {
  const s = new Sinal();
  assert.equal(s.medir(T), null);
  for (let i = 0; i < 100; i++) s.quadro(true, T + i * 10);
  assert.deepEqual(s.medir(T + 1000), { texto: 'bom', nivel: '' });
  for (let i = 0; i < 5; i++) s.quadro(false, T + 1000 + i);
  assert.deepEqual(s.medir(T + 1010), { texto: 'fraco', nivel: 'ruim' });
  for (let i = 0; i < 20; i++) s.quadro(false, T + 1020 + i);
  assert.deepEqual(s.medir(T + 1050), { texto: 'ruim', nivel: 'pior' });
  s.quadro(true, T + 3500); assert.deepEqual(s.medir(T + 3500), { texto: 'bom', nivel: '' }); // os ruins já passaram
  assert.deepEqual(s.medir(T + 6000), { texto: 'sem imagem', nivel: 'pior' });
  assert.equal(de(cel(), { sinal: null, atraso: null }).status.sinal.texto, '—');
});

test('sem o canal de comandos, a tela mostra só o vídeo e o sinal', () => {
  const m = new Avisos().montar({ semCanal: 'outra estação já está aberta', sinal: bom, atraso: 50 }, T);
  assert.deepEqual(m.aviso, { texto: 'Só vídeo: outra estação já está aberta', grave: false }); assert.equal(m.contato, false); assert.equal(m.status.sinal.texto, 'bom');
});

test('vídeo de pilotar parado pela estação: diz isso, sem alarme de imagem perdida', () => {
  const m = de(cel({ piloto: '0' }), { sinal: { texto: 'sem imagem', nivel: 'pior' } });
  assert.deepEqual(m.piloto, { ligado: false, trocando: false }); assert.deepEqual(m.status.sinal, { texto: 'parado', nota: '', nivel: 'ruim' });
  assert.deepEqual(m.aviso, { texto: 'Vídeo de pilotar parado', grave: false });
  assert.equal(de(cel({ piloto: '0', gravar: '0', falha: 'sem_espaco' })).aviso.texto, 'Não está gravando: acabou o espaço');
});

test('trocando os quadros por segundo: o novo aparece como pedido, e o buraco na imagem não é defeito', () => {
  const m = de(cel({ fps: '120', trocando: '1' }), { sinal: { texto: 'sem imagem', nivel: 'pior' } });
  assert.equal(m.piloto.trocando, true); assert.equal(m.ajustes.fps, null); assert.equal(m.mudando.fps, '120'); assert.equal(m.mudando.formato, 'h264');
  assert.deepEqual(m.status.sinal, { texto: 'trocando', nota: '', nivel: '' }); assert.equal(m.aviso, null);
});

test('o celular não conseguiu o que foi pedido: diz o quê, por alguns segundos', () => {
  const a = new Avisos(), e = (t) => a.montar(entra(cel({ piloto_falha: '120_h265' }), { tEstado: t }), t);
  assert.deepEqual(e(T).aviso, { texto: 'O celular não conseguiu 120 quadros em H.265: voltou ao que estava', grave: false });
  assert.equal(e(T + 5900).aviso?.texto, 'O celular não conseguiu 120 quadros em H.265: voltou ao que estava'); assert.equal(e(T + 6100).aviso, null);
});

test('app reiniciando a pedido: não é falta de contato, mas só por 20 s', () => {
  const x = (t) => de(cel(), { tReinicio: T }, t).aviso;
  assert.deepEqual(x(T + 3000), { texto: 'Reiniciando o app do celular', grave: false }); assert.equal(x(T + 20_100).grave, true); assert.equal(de(cel(), { tReinicio: T }, T + 500).aviso, null);
});

test('app antigo, que não sabe trocar o vídeo de longe: esses botões ficam apagados', () => {
  const { piloto, fps, formato, ...velho } = cel();
  const m = de(velho); assert.deepEqual(m.naoAceita, ['fps', 'formato', 'piloto']); assert.equal(m.piloto.ligado, true);
  assert.deepEqual(de(velho, {}, T + 1600).naoAceita, []);
});

const ar = (mais = {}) => ({ simulado: false, visto: true, contato: true, lq: 98, dbm: -62, armado: true, modo: 'ACRO', v: 22.4, celula: 22.4 / 6, mah: 812, bateria: '', altura: 25, velocidade: 42.3, sats: 14, distancia: 179.6, direcao: 317, proa: 35, voando: 133, ...mais });
const noAr = (voo, estado = cel(), mais = {}) => de(estado, { voo: ar(voo), ...mais });

test('sem ELRS, a tela não mostra nada do drone', () => { const m = de(cel()); assert.equal(m.voo, null); assert.equal('drone' in m.status, false); });

test('drone no ar: bateria, sinal do controle e voo com unidade', () => {
  const m = noAr(); assert.deepEqual(m.voo, { simulado: false, contato: true, armado: true, carga: 0.48, lq: 98, kmh: 42.3, distancia: 179.6, direcao: 317, proa: 35, bussola: null }); assert.equal(m.aviso, null);
  assert.deepEqual(m.status.drone, { texto: '22,4 V', nota: '3,73 V por célula', nivel: '' }); assert.deepEqual(m.status.controle, { texto: '98%', nota: '−62 dBm', nivel: '' });
  assert.deepEqual(m.status.altura, { texto: '25 m', nota: 'do chão', nivel: '' }); assert.deepEqual(m.status.distancia, { texto: '180 m', nota: 'da partida', nivel: '' }); assert.deepEqual(m.status.velocidade, { texto: '42 km/h', nota: '', nivel: '' });
  assert.deepEqual(m.status.modo, { texto: 'Acro', nota: 'armado', nivel: '' }); assert.deepEqual(m.status.gps, { texto: '14', nota: 'satélites', nivel: '' }); assert.deepEqual(m.status.tempo, { texto: '02:13', nota: '812 mAh gastos', nivel: '' });
});

test('para onde o nariz aponta, com o nome do lado', () => {
  const b = (g) => noAr({ bussola: g }).status.bussola.texto; assert.deepEqual([0, 22, 23, 90, 180, 270, 312, 359.7].map(b), ['0° norte', '22° norte', '23° nordeste', '90° leste', '180° sul', '270° oeste', '312° noroeste', '0° norte']); assert.equal(b(null), '—'); assert.equal(noAr({ bussola: 12 }).voo.bussola, 12);
});

test('drone que ainda não apareceu, ou parado: nenhum número inventado e nenhum susto', () => {
  const nada = { visto: false, contato: false, lq: null, dbm: null, armado: false, modo: null, v: null, celula: null, mah: null, altura: null, velocidade: null, sats: null, distancia: null, voando: null };
  const m = noAr(nada); assert.equal(m.aviso, null); assert.deepEqual(m.status.drone, { texto: '—', nota: '', nivel: '' }); assert.deepEqual(m.status.controle, { texto: '—', nota: 'esperando o drone', nivel: '' }); assert.equal(m.status.modo.texto, '—'); assert.equal(m.status.tempo.texto, '—');
  const solto = noAr({ ...nada, visto: true, modo: 'ACRO' }); assert.equal(solto.aviso, null, 'bateria tirada no chão'); assert.deepEqual(solto.status.controle, { texto: 'sem sinal', nota: '', nivel: 'ruim' });
  const usb = noAr({ v: 0, celula: 0, armado: false, modo: 'WAIT', distancia: null, sats: 3 }); assert.deepEqual(usb.status.drone, { texto: '—', nota: 'sem bateria', nivel: '' }); assert.deepEqual(usb.status.modo, { texto: 'Sem GPS', nota: 'desarmado', nivel: '' }); assert.deepEqual(usb.status.distancia, { texto: '—', nota: '', nivel: '' });
});

test('avisos do drone: os graves ganham de tudo, os outros cedem para os graves do celular', () => {
  assert.deepEqual(noAr({ contato: false, lq: null, dbm: null }).aviso, { texto: 'Drone sem sinal do controle', grave: true }); assert.equal(noAr({ contato: false, lq: null, dbm: null }).status.controle.nivel, 'pior');
  assert.deepEqual(noAr({ modo: '!FS!' }).aviso, { texto: 'Drone em emergência: perdeu o controle', grave: true }); assert.equal(noAr({ modo: '!FS!' }).status.modo.nivel, 'pior');
  assert.deepEqual(noAr({ bateria: 'pior', v: 19.6, celula: 3.27 }, cel({ termico: '5' })).aviso, { texto: 'Bateria do drone no fim: POUSE', grave: true });
  const baixa = { bateria: 'ruim', v: 20.7, celula: 3.45 }; assert.deepEqual(noAr(baixa).aviso, { texto: 'Bateria do drone baixa: volte', grave: false }); assert.equal(noAr(baixa).status.drone.nivel, 'ruim');
  assert.match(noAr(baixa, cel(), { tEstado: T - 2000 }).aviso.texto, /Sem contato com o celular/); assert.equal(noAr(baixa, null).aviso.texto, 'Bateria do drone baixa: volte', 'procurar o celular espera');
  assert.deepEqual(noAr({ lq: 45 }).aviso, { texto: 'Sinal do controle fraco: volte', grave: false }); assert.equal(noAr({ lq: 45 }).status.controle.nivel, 'pior'); assert.equal(noAr({ lq: 65 }).status.controle.nivel, 'ruim'); assert.equal(noAr({ lq: 65 }).aviso, null);
  assert.equal(noAr({ bateria: 'ruim', armado: false, voando: 90 }).aviso, null, 'no chão, basta o número marcado'); assert.equal(noAr({ lq: 45, armado: false }).aviso, null);
});

test('sem o canal do celular, o drone continua na tela', () => {
  const m = new Avisos().montar({ semCanal: 'outra estação já está aberta', sinal: bom, atraso: 50, voo: ar({ bateria: 'pior' }) }, T); assert.equal(m.status.drone.texto, '22,4 V'); assert.equal(m.aviso.texto, 'Bateria do drone no fim: POUSE');
});

test('antes de decolar: diz o que falta, e só diz "pronto para voar" vendo o drone', () => {
  const chao = (voo = {}, estado = cel({ gravar: '0' }), mais = {}) => noAr({ armado: false, v: 25, celula: 25 / 6, voando: null, ...voo }, estado, mais).pronto;
  assert.deepEqual(chao(), { texto: 'Pronto para voar', ok: true, faltam: [] }); assert.deepEqual(de(cel()).pronto, { texto: 'Celular pronto', ok: true, faltam: [] }, 'sem ELRS não fala do drone');
  assert.deepEqual(chao({ simulado: true }).texto, 'Pronto (simulado)'); assert.deepEqual(chao({ v: 23.4, celula: 3.9 }), { texto: 'Ainda não', ok: false, faltam: ['drone'] });
  assert.deepEqual(chao({ sats: 7 }).faltam, ['gps']); assert.deepEqual(chao({ lq: 65 }).faltam, ['controle']); assert.deepEqual(chao({ v: 0, celula: 0 }).faltam, ['drone']);
  assert.deepEqual(chao({ visto: false, contato: false, lq: null, v: null, celula: null, sats: null, modo: null }).faltam, ['drone', 'controle', 'gps']);
  assert.deepEqual(chao({}, cel({ livre_gb: '4', termico: '2' })).faltam, ['celular', 'espaco']); assert.deepEqual(chao({}, cel(), { sinal: { texto: 'fraco', nivel: 'ruim' } }).faltam, ['sinal']); assert.deepEqual(chao({}, cel(), { sinal: null }).faltam, ['sinal']);
  assert.deepEqual(chao({}, null).faltam, ['celular', 'espaco']); assert.equal(noAr().pronto.texto, 'No ar');
});
