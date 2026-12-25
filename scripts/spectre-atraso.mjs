#!/usr/bin/env node
// Modelo do atraso ponta a ponta (luz na lente -> luz na tela da NETRUNNER) do vídeo de pilotar do Spectre.
// Uso: node scripts/spectre-atraso.mjs            (tabela por cenário)
//      node scripts/spectre-atraso.mjs --json     (números em JSON, para comparar com as medições)
//
// TUDO AQUI É ESTIMATIVA, feita antes de o Xiaomi 12 Pro chegar. Serve para saber QUAIS etapas
// precisam mudar para chegar a 30 ms e se 15 ms é possível; não é medição. Cada parâmetro diz de
// onde saiu: ROM (arquivos da ROM oficial, lidos offline), FONTE (página do projeto citado em
// docs/03-video.md), CONTA (consequência de outro número) ou CHUTE (ordem de grandeza a medir).
//
// Referência de tempo: um acontecimento em instante aleatório, visto no CENTRO da imagem.
//  - Amostragem: o sensor fotografa a cada T; em média o acontecimento espera T/2 até o fim da
//    exposição que o registra (vale para qualquer exposição menor que T).
//  - Leitura: o sensor lê linha a linha (obturador rolante). O centro fica pronto na metade da leitura,
//    mas o processador de imagem só trabalha com o quadro inteiro: o centro espera R/2.
//  - Lotes: na sessão de alta velocidade o Android entrega B quadros por vez; o primeiro do lote espera
//    (B-1)·T, o último 0; média (B-1)·T/2.
//  - Compressor, ar e decodificador trabalham por quadro. Com fatias (N partes por quadro, cada uma
//    enviada assim que sai), as três etapas se sobrepõem: fica a maior delas mais o resto dividido por N.
//  - Tela: com sincronismo vertical, o quadro espera em média meio período da tela e depois a varredura
//    leva mais meio período até o centro; sem sincronismo (tela "rasgando"), só a varredura até o centro.
//    O compositor do sistema, quando entra, soma um período inteiro.

const cenarios = [
  {
    id: 'fabrica60',
    nome: '60 fps de fábrica, sessão normal, PC comum',
    fps: 60, leituraMs: 14, lote: 1,
    ispQuadros: 2, ispFixoMs: 3,          // CHUTE: DualPhoneFPV viu ~2 quadros da câmera ao compressor a 30 fps
    compMs: 4, fatias: 1,                 // CHUTE: 720p no VPU (a ROM declara 720p até 480 fps; aqui sobra fila)
    mbps: 12, fec: [8, 12], phyMbps: 45,  // FONTE: devourer 47–51 Mbps em 20 MHz no EU2; FEC 8/12 do PixelPilot
    fecFechaMs: 20,                       // FONTE: PixelPilot fecha o bloco por tempo-limite de 20 ms (pior caso)
    rxMs: 1, decMs: 5,
    telaHz: 60, vsync: true, compositor: true, painelMs: 5,
  },
  {
    id: 'hfr120',
    nome: '120 fps pela sessão de alta velocidade (lotes de 4)',
    fps: 120, leituraMs: 7, lote: 4,      // ROM: FPSForHALOutputBufferCombined=120, lote 120/30 = 4 (HIPÓTESE)
    ispQuadros: 1, ispFixoMs: 3,
    compMs: 3, fatias: 1,
    mbps: 12, fec: [8, 12], phyMbps: 45,
    fecFechaMs: 0.3,                      // bloco fechado no fim de cada quadro (PROPOSTA do app)
    rxMs: 1, decMs: 3,
    telaHz: 60, vsync: true, compositor: true, painelMs: 5,
  },
  {
    id: 'meta30',
    nome: 'Meta de 30 ms: 120 fps sem lotes, tela de 144 Hz sem sincronismo',
    fps: 120, leituraMs: 7, lote: 1,      // CONTA: ~1150 linhas × ~6,9 µs (docs/03-video.md); a confirmar
    ispQuadros: 0.5, ispFixoMs: 2,        // CHUTE: IFE em linha + IPE de 720p; exige preview e EIS/MCTF fora
    compMs: 2.5, fatias: 1,
    mbps: 12, fec: [8, 12], phyMbps: 45,
    fecFechaMs: 0.3,
    rxMs: 0.7, decMs: 2,                  // CHUTE: decodificador de hardware em modo de baixo atraso
    telaHz: 144, vsync: false, compositor: false, painelMs: 2,
  },
  {
    id: 'inv15',
    nome: 'Investigação de 15 ms: 240 fps, fatias, tela de 240 Hz',
    fps: 240, leituraMs: 3.5, lote: 1,    // FONTE: Samsung anuncia 1080p a 240 fps no JN1; sem modo pronto
    ispQuadros: 0.5, ispFixoMs: 1.5,
    compMs: 1.5, fatias: 4,               // HIPÓTESE: fatias com saída parcial no Codec2 (não comprovado)
    mbps: 12, fec: [8, 12], phyMbps: 45,
    fecFechaMs: 0.2,
    rxMs: 0.5, decMs: 1.5,
    telaHz: 240, vsync: false, compositor: false, painelMs: 0.5,
  },
];

function calcular(c) {
  const T = 1000 / c.fps;
  const quadroKB = (c.mbps * 1000) / 8 / c.fps;           // kB comprimidos por quadro médio
  const noArKB = (quadroKB * c.fec[1]) / c.fec[0];       // com os pacotes extras do FEC
  const arMs = (noArKB * 8) / c.phyMbps;                  // kB·8 / Mbps = ms
  const Td = 1000 / c.telaHz;
  const tela = (c.vsync ? Td / 2 : 0) + Td / 2 + (c.compositor ? Td : 0);
  // Compressor, ar e decodificador, sobrepostos se houver fatias.
  const trio = [c.compMs, arMs, c.decMs];
  const maior = Math.max(...trio);
  const trioMs = c.fatias > 1 ? maior + (trio.reduce((a, b) => a + b, 0) - maior) / c.fatias : trio.reduce((a, b) => a + b, 0);
  const etapas = [
    ['amostragem (espera pelo quadro)', T / 2],
    ['leitura do sensor até o fim do quadro', c.leituraMs / 2],
    ['espera do lote', ((c.lote - 1) * T) / 2],
    ['processador de imagem (ISP) e câmera do Android', c.ispQuadros * T + c.ispFixoMs],
    [c.fatias > 1 ? `compressor + ar + decodificador (${c.fatias} fatias)` : 'compressor', c.fatias > 1 ? trioMs : c.compMs],
    ['fechar o bloco de FEC', c.fecFechaMs],
    ...(c.fatias > 1 ? [] : [[`ar (${noArKB.toFixed(1)} kB por quadro com FEC)`, arMs]]),
    ['recepção (driver, FEC, UDP)', c.rxMs],
    ...(c.fatias > 1 ? [] : [['decodificador', c.decMs]]),
    [`tela de ${c.telaHz} Hz${c.vsync ? ' com sincronismo' : ' sem sincronismo'}${c.compositor ? ' + compositor' : ''}`, tela],
    ['painel (resposta do pixel)', c.painelMs],
  ];
  const total = etapas.reduce((a, [, v]) => a + v, 0);
  return { id: c.id, nome: c.nome, periodoMs: T, quadroKB, noArKB, etapas, total };
}

const r = cenarios.map(calcular);

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(r, null, 2));
} else {
  console.log('Atraso ponta a ponta do vídeo de pilotar, centro da imagem (ESTIMATIVA, nada medido)\n');
  for (const x of r) {
    console.log(`${x.nome}  [${x.id}]`);
    for (const [n, v] of x.etapas) if (v > 0.005) console.log(`  ${n.padEnd(56)} ${v.toFixed(1).padStart(5)} ms`);
    console.log(`  ${'TOTAL'.padEnd(56)} ${x.total.toFixed(1).padStart(5)} ms\n`);
  }
  // O que sobra para o celular: tudo do sensor até o pacote sair, com a estação do cenário de 30 ms.
  const m = r.find((x) => x.id === 'meta30');
  const estacao = m.etapas.filter(([n]) => /recep|decod|tela|painel/.test(n)).reduce((a, [, v]) => a + v, 0);
  const ar = m.etapas.filter(([n]) => /^ar /.test(n)).reduce((a, [, v]) => a + v, 0);
  console.log(`No cenário de 30 ms, a estação gasta ${estacao.toFixed(1)} ms e o ar ${ar.toFixed(1)} ms;`);
  console.log(`para o celular (amostragem, sensor, ISP, compressor, FEC) sobram ${(30 - estacao - ar).toFixed(1)} ms.`);
  console.log('Com 15 ms de meta e a mesma estação e ar, sobrariam ' + (15 - estacao - ar).toFixed(1) + ' ms: só a amostragem e a leitura a 120 fps já passam disso.');
}
