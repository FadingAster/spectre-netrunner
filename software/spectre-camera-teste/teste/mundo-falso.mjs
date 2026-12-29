// Uma câmera de mentira para conferir pc/mundo.mjs. A conta de onde um lugar cai na imagem é outra, a da projeção da esfera
// (gnomônica), para um erro de sinal não passar pelos dois lados.
const G = Math.PI / 180;
export const FOCAL = 0.5 / Math.tan(52 * G); // lente que enxerga 104 graus de lado a lado

/** Onde um lugar (metros para leste, norte e cima, a partir da câmera) cai na imagem, de 0 a 1; null se está atrás. Câmera: proa, sobe, tomba (horário), em graus. */
export function olhar([e, n, h], proa, sobe, tomba, proporcao = 16 / 9) {
  const lado = Math.atan2(e, n) - proa * G, alto = Math.atan2(h, Math.hypot(e, n)), s = sobe * G, c = Math.sin(s) * Math.sin(alto) + Math.cos(s) * Math.cos(alto) * Math.cos(lado); if (c <= 0) return null;
  const x = Math.cos(alto) * Math.sin(lado) / c, y = (Math.cos(s) * Math.sin(alto) - Math.sin(s) * Math.cos(alto) * Math.cos(lado)) / c, t = tomba * G; // y para cima, sem o tombo
  return { x: 0.5 + FOCAL * (x * Math.cos(t) - y * Math.sin(t)), y: 0.5 - FOCAL * (x * Math.sin(t) + y * Math.cos(t)) * proporcao };
}

const vezes = ([a, b, c, d], [e, f, g, h]) => [a * e - b * f - c * g - d * h, a * f + b * e + c * h - d * g, a * g - b * h + c * e + d * f, a * h + b * g - c * f + d * e];
const giro = (graus, x, y, z) => { const a = graus * G / 2, s = Math.sin(a); return [Math.cos(a), x * s, y * s, z * s]; };
/** O quatérnio que o sensor do Android daria (aparelho para o mundo) com a câmera assim e o sensor girado `quartos` quartos de volta. */
export function celular(proa, sobe, tomba, quartos) {
  // De pé, de frente para o norte: 90 graus em torno de x. Depois o aparelho gira em torno do eixo da câmera até a imagem ficar em pé.
  return [giro(-proa, 0, 0, 1), giro(sobe, 1, 0, 0), giro(tomba, 0, 1, 0), giro(90, 1, 0, 0), giro(90 * quartos, 0, 0, 1)].reduce(vezes);
}
