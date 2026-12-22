// Paper figures and the story folder, shared by the front desk and the practice desk.
const NS = 'http://www.w3.org/2000/svg';
export function el(tag, attrs = {}, parent, text) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text != null) node.textContent = text;
  parent?.append(node);
  return node;
}

const LOOKS = {
  dana: { paper: '#d9583b', skin: '#efc09a', hair: '#5a2c1d', long: true, dress: true },
  mark: { paper: '#2f7f79', skin: '#d9a57c', hair: '#23303f' },
  girl: { paper: '#e0a63a', skin: '#e6b48c', hair: '#4a2a1c', long: true, dress: true, child: true },
  boy: { paper: '#5b86c4', skin: '#e6b48c', hair: '#2f2a30', child: true },
  father: { paper: '#6d7f4a', skin: '#d9a57c', hair: '#b9b4aa' },
  mother: { paper: '#8c5aa0', skin: '#e0b28c', hair: '#d8d3c8', long: true, dress: true },
  luis: { paper: '#3f7d4e', skin: '#d29a6c', hair: '#2b1d18' },
  driver: { paper: '#8c5aa0', skin: '#c98e63', hair: '#3a2418', long: true, dress: true },
  tomasz: { paper: '#b8663a', skin: '#efc09a', hair: '#8a6a3c' },
  wife: { paper: '#8c5aa0', skin: '#f0c8a4', hair: '#7a4a24', long: true, dress: true },
  grace: { paper: '#d9583b', skin: '#8f5a3c', hair: '#1f1a1a', long: true, dress: true },
  agent: { paper: '#e0a63a', skin: '#a86f4a', hair: '#2b1d18', long: true, dress: true },
  seller: { paper: '#2f7f79', skin: '#f0c8a4', hair: '#b98a45' },
  adjuster: { paper: '#6d7f4a', skin: '#d9a57c', hair: '#23303f' },
  employer: { paper: '#5b86c4', company: true },
  insurer: { paper: '#c98a2b', company: true },
  rival: { paper: '#7d6bb0', company: true },
};
export const cellWidth = (look) => (LOOKS[look].child ? 108 : 124);

// Shrinks text to its panel by real measurement. The page's own words are never cut. A typed name
// is, from the middle, so names that differ only at the end still look different. Needs the node in the page.
export function fitText(node, text, width, max, min, typed = false) {
  node.textContent = text;
  node.setAttribute('font-size', max);
  const wide = node.getComputedTextLength();
  if (wide <= width) return;
  node.setAttribute('font-size', typed ? Math.max(min, max * width / wide) : max * width / wide);
  if (!typed) return;
  const letters = [...text];
  for (let keep = Math.min(letters.length - 1, 60); keep > 1 && node.getComputedTextLength() > width; keep--)
    node.textContent = `${letters.slice(0, Math.ceil(keep / 2)).join('').trimEnd()}…${letters.slice(-Math.floor(keep / 2)).join('').trimStart()}`;
}

let serial = 0;
// Blank dashed paper underneath, coloured paper on top behind a clip that rises when a name arrives.
export function paintFigure(parent, look, left, right) {
  const { paper, skin, hair, long, dress, child, company } = LOOKS[look];
  const h = child ? .78 : 1, headY = company ? -186 : -138 * h - 26;
  const half = cellWidth(look) / 2, top = company ? 118 : 132 * h, hip = child ? 38 : dress ? 50 : 38;
  // Hands meet halfway to the next person. End hands hang down.
  const reach = (side, joined) => joined
    ? `M${side * 12} ${-top}L${side * half}-126V-112L${side * 14} ${-top + 20}z`
    : company ? '' : `M${side * 12} ${-top}L${side * 48} ${-top + 54}L${side * 37} ${-top + 62}L${side * 12} ${-top + 26}z`;
  const arms = reach(-1, left) + reach(1, right);
  const shape = company ? 'M-50 0V-150H-20V-186H50V0z'
    : `M-24 ${headY}a24 24 0 1 0 48 0a24 24 0 1 0-48 0M-19 ${-138 * h}H19L${hip} 0H6L0-14-6 0H${-hip}z`;
  const g = el('g', {}, parent);
  for (const d of [arms, shape]) el('path', { d, fill: '#fffdf7', stroke: '#16263d', 'stroke-width': 2.5, 'stroke-dasharray': '7 6', 'stroke-linejoin': 'round' }, g);
  const id = `paper${serial++}`;
  const clip = el('rect', { x: -70, width: 140, y: 0, height: 0 }, el('clipPath', { id }, g));
  const colour = el('g', { 'clip-path': `url(#${id})` }, g);
  for (const d of [arms, shape]) el('path', { d, fill: paper, stroke: paper, 'stroke-width': 3, 'stroke-linejoin': 'round' }, colour);
  if (company) {
    for (let k = 0; k < 6; k++) el('rect', { x: -10 + (k % 3) * 18, y: -174 + Math.floor(k / 3) * 22, width: 11, height: 13, fill: '#fff4d2' }, colour);
  } else {
    el('circle', { cy: headY, r: 22, fill: skin }, colour);
    el('path', { fill: hair, d: long
      ? `M-25 ${headY + 16}V${headY - 4}a25 25 0 0 1 50 0V${headY + 16}h-8V${headY - 4}q-18 0-24-9-2 7-10 9V${headY + 16}z`
      : `M-24 ${headY - 2}a24 24 0 0 1 48 0q-12-3-16-10-14 10-32 10z` }, colour);
    el('path', { d: `M-8 ${headY + 3}v3M8 ${headY + 3}v3M-6 ${headY + 12}q6 5 12 0`, stroke: '#16263d', 'stroke-width': 3, 'stroke-linecap': 'round', fill: 'none' }, colour);
  }
  const fill = (t) => { clip.setAttribute('y', -215 * t); clip.setAttribute('height', t && 215 * t + 4); };
  return { g, fill, headY };
}

export function paintFolder(parent, title) {
  const g = el('g', {}, parent);
  el('path', { d: 'M0 0V-222h96l18 22h136V0z', fill: '#d3a24a' }, g);
  const sheet = el('g', {}, g);
  el('rect', { x: 16, y: -246, width: 216, height: 220, fill: '#fff', stroke: '#c9c4b6' }, sheet);
  for (let k = 0; k < 3; k++) el('path', { d: `M34 ${-226 + k * 16}h${[170, 180, 120][k]}`, stroke: '#8996a8', 'stroke-width': 5 }, sheet);
  el('path', { d: 'M0 0V-168H250V0z', fill: '#efc36c' }, g);
  const name = el('text', { x: 125, y: -100, 'text-anchor': 'middle', 'font-size': 34, class: 'hand', fill: '#16263d' }, g, title);
  const tag = el('text', { x: 125, y: -22, 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 650, fill: '#5c3a06' }, g);
  const flap = el('path', { d: 'M0-222H250V-168L125-84 0-168z', fill: '#dfae52' }, g);
  const seal = el('g', {}, g);
  el('path', { d: 'M0-26c8-7 14 1 21 4s10 9 9 18-8 12-8 18-13 9-22 9-18 0-22-9-9-10-9-18 3-15 9-18 14-11 22-4z', fill: '#b3261e' }, seal);
  el('path', { d: 'M-8-2v-5a8 8 0 0 1 16 0v5M-12-2h24v16h-24z', fill: 'none', stroke: '#fff', 'stroke-width': 4 }, seal);
  const folder = {
    g, tag, name,
    // Sheet: 1 tucked in, 0 resting, -1 pulled out to read.
    sheet: (t) => sheet.setAttribute('transform', `translate(0 ${t > 0 ? t * 24 : t * 46})`),
    seal(t) {
      name.setAttribute('opacity', t ? 0 : 1);
      flap.setAttribute('opacity', t ? 1 : 0);
      seal.setAttribute('opacity', t);
      seal.setAttribute('transform', `translate(125 -86) scale(${3 - 1.7 * t})`);
    },
  };
  folder.seal(0);
  return folder;
}
