// Spectre: lê os dados que o drone manda pelo ELRS, no formato CRSF (https://github.com/tbs-fpv/tbs-crsf-spec).
// Pacote: [início] [tamanho] [tipo] [dados…] [verificador]; o tamanho conta do tipo ao verificador. Números com o byte
// maior primeiro. Só o que a tela usa; o Betaflight manda bateria, posição, para onde aponta, modo e, desde a
// 2025.12, a altura do barômetro; o rádio manda o sinal. Conferido no crsf.c das versões 4.5.5, 2025.12.5, 2026.6.2 e 2026.12.2.
export const TIPO = { GPS: 0x02, BATERIA: 0x08, BARO: 0x09, SINAL: 0x14, ATITUDE: 0x1e, MODO: 0x21 };
const INICIO = [0xc8, 0xea, 0xee]; // controladora, controle remoto e módulo de rádio
const MAIOR = 62; // tamanho máximo do campo; o pacote inteiro tem até 64 bytes

const TABELA = Uint8Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 0x80 ? ((n << 1) ^ 0xd5) & 0xff : (n << 1) & 0xff; return n; });
const verificador = (b) => b.reduce((c, x) => TABELA[c ^ x], 0);

/** Monta um pacote (simulador e testes). */
export function quadro(tipo, dados) { const m = Buffer.concat([Buffer.from([tipo]), dados]); return Buffer.concat([Buffer.from([0xea, m.length + 1]), m, Buffer.from([verificador(m)])]); }

/** Junta os bytes que chegam da serial, em pedaços quaisquer, e devolve os pacotes inteiros. */
export class Leitor {
  estragados = 0;
  #resto = Buffer.alloc(0);
  receber(bytes) {
    const b = Buffer.concat([this.#resto, bytes]), prontos = [];
    let i = 0;
    while (b.length - i >= 2) {
      const n = b[i + 1];
      if (!INICIO.includes(b[i]) || n < 2 || n > MAIOR) { i++; continue; }
      if (b.length - i < n + 2) break; // ainda chegando
      const m = b.subarray(i + 2, i + 1 + n);
      if (verificador(m) !== b[i + 1 + n]) { this.estragados++; i++; continue; } // o início podia ser um dado: procura a partir do seguinte
      prontos.push({ tipo: m[0], dados: Buffer.from(m.subarray(1)) });
      i += n + 2;
    }
    this.#resto = Buffer.from(b.subarray(i));
    return prontos;
  }
}

/** Do pacote para valores com unidade: { bateria } | { gps } | { baro } | { sinal } | { atitude } | { modo }, ou null se não interessa ou veio curto. */
export function ler({ tipo, dados: d }) {
  if (tipo === TIPO.BATERIA && d.length >= 8) return { bateria: { v: d.readInt16BE(0) / 10, a: d.readInt16BE(2) / 10, mah: d.readUIntBE(4, 3), pct: d[7] } };
  // Altura do GPS: até a 2025.12 o Betaflight manda a contada do chão; da 2026.6 em diante, e no ArduPilot, a do mar. Ver voo.mjs.
  if (tipo === TIPO.GPS && d.length >= 15) return { gps: { lat: d.readInt32BE(0) / 1e7, lon: d.readInt32BE(4) / 1e7, kmh: d.readUInt16BE(8) / 10, rumo: d.readUInt16BE(10) / 100, alt: d.readUInt16BE(12) - 1000, sats: d[14] } };
  // Contada de onde o drone foi ligado: decímetros com 10000 somados, ou metros se o bit mais alto estiver ligado.
  if (tipo === TIPO.BARO && d.length >= 2) { const n = d.readUInt16BE(0); return { baro: { alt: n & 0x8000 ? n & 0x7fff : (n - 10_000) / 10 } }; }
  // Da estação para o drone, que é o sentido do controle; a força é a da antena em uso.
  if (tipo === TIPO.SINAL && d.length >= 10) return { sinal: { lq: d[2], dbm: -d[d[4] === 1 ? 1 : 0] } };
  // Para onde o nariz aponta, em graus a partir do norte: vem em décimos de milésimo de radiano, de -pi a pi. Antes vêm a inclinação para a frente e a de lado.
  if (tipo === TIPO.ATITUDE && d.length >= 6) return { atitude: { proa: (((d.readInt16BE(4) / 1e4) * 180) / Math.PI + 360) % 360 } };
  // Desarmado, o Betaflight põe um sinal no fim: "*" pronto para armar; desde a 2025.12, também "!" (algo impede) e "?" (sem
  // satélites para a volta sozinha). Em emergência ("!FS!") ele não diz se está armado: null. O ArduPilot só põe o "*" com a
  // opção 4096 somada em RC_OPTIONS; sem ela, pareceria sempre armado.
  if (tipo === TIPO.MODO && d.length) { const s = d.toString('latin1').split('\0')[0]; return { modo: { nome: s === '!FS!' ? s : s.replace(/[*!?]$/, ''), armado: s === '!FS!' ? null : !/[*!?]$/.test(s) } }; }
  return null;
}
