// Spectre: a mesma divisão da imagem que o app faz (Faixas.java). teste/faixas-teste.sh confere que as duas batem.

/** Altura de cada faixa, de cima para baixo. */
export function dividir(altura, n) {
  const linhas = Math.ceil(altura / 16), h = [];
  if (!(n >= 1 && n <= linhas)) throw new Error('faixas=' + n);
  let resto = altura;
  for (let i = 0; i < n; i++) {
    h.push(i === n - 1 ? resto : 16 * (Math.floor(linhas / n) + (i < linhas % n ? 1 : 0)));
    resto -= h[i];
  }
  return h;
}
