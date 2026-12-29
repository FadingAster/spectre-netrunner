// Chama o Gyroflow pela linha de comando para tirar o tremor usando um movimento já nos eixos da câmera.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escreverGcsv } from './gcsv.mjs';
import { vigiar } from './video.mjs';

export const gyroflow = process.env.GYROFLOW ?? resolve(dirname(fileURLToPath(import.meta.url)), '../../../local/ferramentas/gyroflow-1.7.1/Gyroflow.exe');
const barra = s => resolve(s).replace(/\\/g, '/');

/** Lente sem distorção, só com a distância focal (px). O processador do celular já entrega a imagem corrigida. */
function lente({ largura: w, altura: h, fps }, focal) {
  const d = { w, h };
  return { name: 'spectre', calibrated_by: 'spectre-pos', camera_brand: 'Spectre', camera_model: 'medida', lens_model: '', camera_setting: '', calib_dimension: d, orig_dimension: d, output_dimension: d, frame_readout_time: null, gyro_lpf: null,
    input_horizontal_stretch: 1, input_vertical_stretch: 1, num_images: 1, fps, crop: null, official: false, asymmetrical: false, note: '', use_opencv_fisheye: false, use_opencv_standard: true,
    fisheye_params: { RMS_error: 0, camera_matrix: [[focal, 0, w / 2], [0, focal, h / 2], [0, 0, 1]], distortion_coeffs: [], radial_distortion_limit: null }, distortion_model: 'opencv_standard',
    digital_lens: null, digital_lens_params: null, identifier: 'spectre-pos', calibrator_version: '1.7.1', date: '2026-12-23', compatible_settings: [], sync_settings: null };
}

/**
 * Tira o tremor de `video` e grava em `saida`.
 * @param movimento { t, w } nos eixos da câmera e no tempo do vídeo (lib/compara.mjs)
 * @param focal     em pixels do vídeo
 * @param leitura   tempo de leitura do sensor (ms)
 * @param suave     0,1 (quase igual ao gravado) a 1 (câmera flutuando)
 */
export async function estabilizar({ video, dados, movimento, focal, leitura, saida, suave = 0.5, largura = dados.largura, altura = dados.altura, mbps = 60, limite = 600 }) {
  if (!existsSync(gyroflow)) throw new Error('não achei o Gyroflow em ' + gyroflow);
  if (barra(saida).toLowerCase() === barra(video).toLowerCase()) throw new Error('a saída não pode ser o próprio vídeo gravado');
  const pasta = mkdtempSync(join(tmpdir(), 'spectre-gf-')), mov = join(pasta, 'movimento.gcsv'), len = join(pasta, 'lente.json'), destino = barra(saida);
  try {
    writeFileSync(mov, escreverGcsv({ ...movimento, nome: basename(video), leitura })); writeFileSync(len, JSON.stringify(lente(dados, focal)));
    rmSync(destino, { force: true }); // sobra de uma rodada anterior não pode passar por resultado novo
    const ajuste = JSON.stringify({ version: 2, offsets: { 0: 0 }, stabilization: { fov: 1, method: 'Default', smoothing_params: [{ name: 'smoothness', value: suave }], adaptive_zoom_window: 4, ...(leitura > 0 && { frame_readout_time: leitura }) } });
    const sai = JSON.stringify({ codec: 'H.264/AVC', bitrate: mbps, use_gpu: true, audio: false, output_width: largura, output_height: altura, output_path: destino });
    const texto = await new Promise((ok, falha) => {
      const p = vigiar(spawn(gyroflow, [barra(video), barra(len), '-g', barra(mov), '-f', '--preset', ajuste.replace(/"/g, "'"), '-p', sai.replace(/"/g, "'")], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })); let s = '';
      const junta = d => { s = (s + d).slice(-20000); }; p.stdout.on('data', junta); p.stderr.on('data', junta);
      const x = setTimeout(() => { p.kill(); falha(new Error(`o Gyroflow passou de ${limite} s`)); }, limite * 1000); p.on('error', falha); p.on('close', c => { clearTimeout(x); c === 0 ? ok(s) : falha(new Error(`o Gyroflow terminou com ${c}: ${s.slice(-800)}`)); });
    });
    if (!existsSync(destino) || !statSync(destino).size) throw new Error('o Gyroflow não gravou o vídeo: ' + texto.slice(-800)); // ele pode sair com 0 mesmo assim
    return destino;
  } finally { rmSync(pasta, { recursive: true, force: true }); }
}
