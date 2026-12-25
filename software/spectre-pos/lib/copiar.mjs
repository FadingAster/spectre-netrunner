// Copia as gravações conferindo cada arquivo (SHA-256 dos dois lados). Nunca apaga nada na origem.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, rename, rm, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { rodar } from './video.mjs';

const ADB = process.env.ADB ?? 'C:/Tools/platform-tools/adb.exe', NO_CELULAR = '/sdcard/Android/data/spectre.camerateste/files';

export async function soma(arquivo) { const h = createHash('sha256'); for await (const b of createReadStream(arquivo)) h.update(b); return h.digest('hex'); }

/** Origem: uma pasta deste computador (cartão, HD, outra cópia). */
export function dePasta(pasta) {
  return {
    listar: async () => (await Promise.all((await readdir(pasta, { recursive: true, withFileTypes: true })).filter(f => f.isFile()).map(async f => { const c = join(f.parentPath, f.name); return { nome: relative(pasta, c).split(sep).join('/'), tamanho: (await stat(c)).size }; }))),
    soma: nome => soma(join(pasta, nome)), puxar: (nome, destino) => copyFile(join(pasta, nome), destino),
  };
}

/** Origem: a pasta do app no celular ligado pelo cabo. */
export function doCelular() {
  const casca = s => `'${s.replace(/'/g, "'\\''")}'`, adb = async (...a) => { try { return await rodar(ADB, a); } catch (e) { throw new Error('o celular não respondeu (cabo, tela desbloqueada e depuração USB): ' + e.message); } };
  return {
    listar: async () => (await adb('shell', `find ${NO_CELULAR} -type f -exec stat -c '%s %n' {} +`)).toString('utf8').split(/\r?\n/).map(l => /^(\d+) (.+)$/.exec(l)).filter(Boolean).map(m => ({ nome: m[2].slice(NO_CELULAR.length + 1), tamanho: +m[1] })),
    soma: async nome => (await adb('shell', 'sha256sum ' + casca(`${NO_CELULAR}/${nome}`))).toString().trim().split(/\s/)[0], puxar: (nome, destino) => adb('pull', `${NO_CELULAR}/${nome}`, destino),
  };
}

/** Devolve { copiados, repetidos, bytes }. Um arquivo só ganha o nome final depois de conferido. */
export async function copiar(origem, destino, aviso = () => {}) {
  const r = { copiados: 0, repetidos: 0, bytes: 0 }, base = resolve(destino);
  for (const { nome, tamanho } of await origem.listar()) {
    if (nome.endsWith('.key')) continue; // chave do rádio não é gravação
    const alvo = resolve(base, nome); if (!alvo.startsWith(base + sep)) throw new Error('nome de arquivo estranho: ' + nome);
    const certo = await origem.soma(nome), ja = await stat(alvo).catch(() => null);
    if (ja?.size === tamanho && await soma(alvo) === certo) { r.repetidos++; continue; }
    const temp = alvo + '.copiando'; await mkdir(dirname(alvo), { recursive: true }); aviso(nome, tamanho);
    try { await origem.puxar(nome, temp); if (await soma(temp) !== certo) throw new Error('a cópia de ' + nome + ' saiu diferente do original'); await rename(temp, alvo); } finally { await rm(temp, { force: true }); }
    r.copiados++; r.bytes += tamanho;
  }
  return r;
}
