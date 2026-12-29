// Spectre: a faixa do alto da janela única, igual em todas as partes. Na tela do voo ela some com o vídeo inteiro.
const PARTES = [['/', 'Voar'], ['/diario/', 'Diário'], ['/gravacoes/', 'Gravações']];

/** Põe a faixa no alto da página e a devolve. O que é só de uma parte vai no <div> dela. */
export function montarAbas(atual) {
  const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/abas.css' }), n = Object.assign(document.createElement('header'), { id: 'abas' });
  n.innerHTML = `<nav aria-label="Partes do Spectre">${PARTES.map(([u, t]) => `<a href="${u}"${u === atual ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav><div></div>`;
  document.head.append(css); document.body.prepend(n); document.body.classList.add('com-abas'); return n;
}
