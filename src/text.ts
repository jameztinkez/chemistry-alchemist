// Writing chemistry properly. In our own sentences a formula goes in braces: {SO4^2-}, or {C_(n)H_(2n)} with letters.

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** H2O, SO4^2- or Ca(OH)2 with its small numbers in the right places. */
export const chem = (f: string) => {
  const [body, q] = f.split('^');
  return `<span class="chem">${esc(body).replace(/([A-Za-z)\]])(\d+)/g, '$1<sub>$2</sub>').replace(/_\(([^)]+)\)/g, '<sub>$1</sub>')}${q ? `<sup>${q.replace('-', '−')}</sup>` : ''}</span>`;
};
export const prose = (s: string) => esc(s).replace(/\{([^}]+)\}/g, (_, f) => chem(f)).replace(/(\d) (?=(mL|mmol|mol|kJ|°C|Å)\b)/g, '$1\u00a0');
/** The same without the markup, for labels that are read aloud. */
export const plain = (s: string) => s.replace(/\{([^}]+)\}/g, (_, f: string) => f.replace('^', ' ').replace(/_\(([^)]+)\)/g, '$1'));

export const fmt = (n: number, places = 2) => {
  const r = Number(n.toFixed(places));
  return String(r === 0 ? 0 : r).replace('-', '−');
};
export const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
