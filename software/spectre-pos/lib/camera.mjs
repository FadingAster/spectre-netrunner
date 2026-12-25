// Lê a ficha que o app grava com cada vídeo (*-camera.txt).

/** { largura, altura, fps, leitura (ms), focal (pixels do vídeo, estimada), difRelogio (s) }; o que faltar fica undefined. */
export function lerCamera(txt) {
  const c = Object.fromEntries(txt.split(/\r?\n/).map(l => l.split('=')).filter(p => p.length === 2)), n = v => v !== undefined && /^-?[\d.]+(E-?\d+)?$/i.test(v) ? +v : undefined, par = v => v?.match(/[\d.]+/g)?.map(Number) ?? [];
  const largura = n(c.largura), mm = n(c.focal_mm), [sensor] = par(c.sensor_mm), [matriz] = par(c.matriz), a = par(c.ativa), leitura = n(c.leitura_ns), dif = n(c.relogio_do_quadro_menos_do_video_ns);
  // sem a ficha, 3/4 da largura (uns 67 graus) é o comum da câmera principal; a imagem corrige depois
  const focal = mm && sensor && matriz && a.length === 4 ? mm / sensor * matriz * largura / (a[2] - a[0]) : 0.75 * largura;
  return { largura, altura: n(c.altura), fps: n(c.fps), leitura: leitura === undefined ? undefined : leitura / 1e6, focal, difRelogio: dif === undefined ? undefined : dif / 1e9 };
}
