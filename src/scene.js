// Draws the front desk and moves it. Text from the visitor only ever goes in through textContent.
import { drawerFor } from './check.js';
const NS = 'http://www.w3.org/2000/svg';
function el(tag, attrs = {}, parent, text) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text != null) node.textContent = text;
  parent?.append(node);
  return node;
}

const WIDE = { w: 1440, h: 400, desk: 372, folder: [70, 372, 1], dolls: [650, 380, 1.16], cab: [956, 356, 1], file: [950, 24, 1.12], door: 1336 };
const TALL = { w: 390, h: 352, desk: 326, folder: [10, 184, .62], dolls: [195, 338, .74], cab: [214, 172, .56], file: [176, 12, .82], door: null };
const RANGE = ['A–D', 'E–H', 'I–M', 'N–R', 'S–V', 'W–Z'];
const SPACING = 124;
const COLOURS = { dana: '#d9583b', mark: '#2f7f79', girl: '#e0a63a', boy: '#5b86c4', luis: '#3f7d4e', driver: '#8c5aa0', company: '#5b86c4' };

export class Scene {
  constructor(svg) { this.svg = svg; this.run = 0; this.paused = false; this.instant = false; }

  // One clock for everything, so Pause and Replay work everywhere.
  tween(ms, draw) {
    const run = this.run;
    if (this.instant) { draw(1); return Promise.resolve(); }
    return new Promise((done, stop) => {
      let spent = 0, last = performance.now();
      const frame = (now) => {
        if (run !== this.run) return stop(new DOMException('replaced', 'AbortError'));
        if (!this.paused) spent += Math.min(now - last, 60);
        last = now;
        const t = Math.min(spent / ms, 1);
        draw(t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
        t < 1 ? requestAnimationFrame(frame) : done();
      };
      requestAnimationFrame(frame);
    });
  }
  wait(ms) { return this.tween(ms, () => {}); }

  build(story, people) {
    const L = this.L = matchMedia('(max-width:760px)').matches ? TALL : WIDE;
    const { svg } = this;
    svg.setAttribute('viewBox', `0 0 ${L.w} ${L.h}`);
    [...svg.children].slice(1).forEach((n) => n.remove());
    if (L.door) this.drawDoor(L);
    this.drawCabinet(L);
    el('rect', { x: -10, y: L.desk, width: L.w + 20, height: 60, fill: '#c0683c' }, svg);
    this.drawFolder(L, story);
    this.dollLayer = el('g', { transform: `translate(${L.dolls[0]} ${L.dolls[1]}) scale(${L.dolls[2]})` }, svg);
    this.dolls = people.map((p, i) => this.drawDoll(p, (i - (people.length - 1) / 2) * SPACING, i, people.length));
    this.top = el('g', {}, svg);
  }

  drawDoor(L) {
    const g = el('g', { transform: `translate(${L.door} ${L.desk})` }, this.svg);
    el('rect', { x: -92, y: -350, width: 184, height: 350, fill: '#7a4a2c' }, g);
    el('rect', { x: -76, y: -334, width: 152, height: 334, fill: '#94603c' }, g);
    this.glass = el('rect', { x: -58, y: -314, width: 116, height: 160, fill: '#fff4d2' }, g);
    el('path', { d: 'M-40-154c0-40 18-50 40-50s40 10 40 50zM0-212a24 24 0 1 0 0-48 24 24 0 0 0 0 48z', fill: '#d9c18f' }, g);
    el('text', { y: -278, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: '#1e3a5f', 'letter-spacing': 2 }, g, 'LAWYER');
    el('circle', { cx: -62, cy: -130, r: 8, fill: '#e0a63a' }, g);
  }

  drawCabinet(L) {
    const [x, y, s] = L.cab;
    const g = el('g', { transform: `translate(${x} ${y}) scale(${s})` }, this.svg);
    el('rect', { x: -8, y: -330, width: 276, height: 346, rx: 4, fill: '#132a47' }, g);
    this.drawers = RANGE.map((label, i) => {
      const dx = (i % 2) * 132, dy = -322 + Math.floor(i / 2) * 110;
      el('rect', { x: dx, y: dy, width: 126, height: 104, fill: '#0b1a2e' }, g);
      for (let k = 0; k < 4; k++) el('rect', { x: dx + 12 + k * 25, y: dy + 6 + (k % 2) * 4, width: 22, height: 40, fill: ['#f1dcae', '#fffdf7'][k % 2] }, g);
      const front = el('g', {}, g);
      el('rect', { x: dx, y: dy, width: 126, height: 104, rx: 3, fill: '#2b5183' }, front);
      el('rect', { x: dx + 28, y: dy + 18, width: 70, height: 32, rx: 3, fill: '#fffdf7', stroke: '#e0a63a', 'stroke-width': 4 }, front);
      el('text', { x: dx + 63, y: dy + 41, 'text-anchor': 'middle', 'font-size': 21, 'font-weight': 700, fill: '#16263d' }, front, label);
      el('rect', { x: dx + 38, y: dy + 70, width: 50, height: 11, rx: 5, fill: '#e0a63a' }, front);
      return { front, x: x + (dx + 63) * s, y: y + (dy + 30) * s, s };
    });
  }
  slideDrawer(i, open) {
    const { front } = this.drawers[i];
    return this.tween(220, (t) => front.setAttribute('transform', `translate(0 ${(open ? t : 1 - t) * 40})`));
  }

  drawFolder(L, story) {
    const [x, y, s] = L.folder;
    this.folderAt = [x, y, s];
    const g = this.folder = el('g', { transform: `translate(${x} ${y}) scale(${s})` }, this.svg);
    el('path', { d: 'M0 0V-222h96l18 22h136V0z', fill: '#d3a24a' }, g);
    this.sheet = el('g', {}, g);
    el('rect', { x: 16, y: -246, width: 216, height: 220, fill: '#fffdf7', stroke: '#e4d6bb' }, this.sheet);
    for (let k = 0; k < 3; k++) el('path', { d: `M34 ${-226 + k * 16}h${[170, 180, 120][k]}`, stroke: '#8996a8', 'stroke-width': 5 }, this.sheet);
    el('path', { d: 'M0 0V-168H250V0z', fill: '#efc36c' }, g);
    this.title = el('text', { x: 125, y: -118, 'text-anchor': 'middle', 'font-size': 32, class: 'hand', fill: '#16263d' }, g, story.folder);
    this.tag = el('text', { x: 125, y: -22, 'text-anchor': 'middle', 'font-size': 21, 'font-weight': 650, fill: '#6a4308' }, g, 'Waiting at the desk');
    this.flap = el('path', { d: 'M0-222H250V-168L125-84 0-168z', fill: '#dfae52', opacity: 0 }, g);
    this.seal = el('g', { opacity: 0 }, g);
    el('path', { d: 'M0-26c8-7 14 1 21 4s10 9 9 18-8 12-8 18-13 9-22 9-18 0-22-9-9-10-9-18 3-15 9-18 14-11 22-4z', fill: '#b3261e' }, this.seal);
    el('path', { d: 'M-8-2v-5a8 8 0 0 1 16 0v5M-12-2h24v16h-24z', fill: 'none', stroke: '#fff', 'stroke-width': 4 }, this.seal);
  }

  drawDoll(p, x, i, n) {
    const child = p.look === 'girl' || p.look === 'boy';
    const g = el('g', { transform: `translate(${x} 0)` }, this.dollLayer);
    const body = el('g', {}, g);
    const h = child ? .78 : 1;
    // Hands meet halfway to the next person; end hands hang down.
    const top = p.look === 'company' ? 118 : 132 * h;
    const reach = (side, joined) => joined
      ? `M${side * 12} ${-top}L${side * SPACING / 2}-126V-112L${side * 14} ${-top + 20}z`
      : `M${side * 12} ${-top}L${side * 48} ${-top + 54}L${side * 37} ${-top + 62}L${side * 12} ${-top + 26}z`;
    const arms = p.look === 'company' ? (i ? reach(-1, true) : '') + (i < n - 1 ? reach(1, true) : '') : reach(-1, i > 0) + reach(1, i < n - 1);
    const shape = p.look === 'company'
      ? 'M-50 0V-150H-20V-186H50V0z'
      : `M0${-138 * h - 26}m-24 0a24 24 0 1 0 48 0a24 24 0 1 0-48 0M-19${-138 * h}H19L${child || p.look === 'dana' ? 50 : 38} 0H6L0-14-6 0H${child || p.look === 'dana' ? -50 : -38}z`;
    const outline = { fill: '#fffdf7', stroke: '#16263d', 'stroke-width': 2.5, 'stroke-dasharray': '7 6', 'stroke-linejoin': 'round' };
    for (const d of [arms, shape]) el('path', { d, ...outline }, body);
    const id = `fill${i}`;
    const clip = el('rect', { x: -70, width: 140, y: 0, height: 0 }, el('clipPath', { id }, body));
    const colour = el('g', { 'clip-path': `url(#${id})` }, body);
    for (const d of [arms, shape]) el('path', { d, fill: COLOURS[p.look], stroke: COLOURS[p.look], 'stroke-width': 3, 'stroke-linejoin': 'round' }, colour);
    const hy = -138 * h - 26;
    if (p.look === 'company') {
      for (let k = 0; k < 6; k++) el('rect', { x: -10 + (k % 3) * 18, y: -174 + Math.floor(k / 3) * 22, width: 11, height: 13, fill: '#fff4d2' }, colour);
    } else {
      el('circle', { cy: hy, r: 22, fill: ['#efc09a', '#c98e63', '#f0c8a4', '#d9a57c'][i % 4] }, colour);
      const hair = p.look === 'dana' || p.look === 'girl' || p.look === 'driver'
        ? `M-25 ${hy + 16}V${hy - 4}a25 25 0 0 1 50 0V${hy + 16}h-8V${hy - 4}q-18 0-24-9-2 7-10 9V${hy + 16}z`
        : `M-24 ${hy - 2}a24 24 0 0 1 48 0q-12-3-16-10-14 10-32 10z`;
      el('path', { d: hair, fill: ['#5a2c1d', '#3a2418', '#7a4a24', '#23303f'][i % 4] }, colour);
      el('path', { d: `M-8 ${hy + 3}v3M8 ${hy + 3}v3M-6 ${hy + 12}q6 5 12 0`, stroke: '#16263d', 'stroke-width': 3, 'stroke-linecap': 'round', fill: 'none' }, colour);
    }
    const label = el('g', { transform: `translate(0 ${child ? -58 : -62})` }, g);
    el('rect', { x: -55, y: -24, width: 110, height: 50, rx: 3, fill: '#fffdf7', stroke: '#16263d', 'stroke-width': 1.5 }, label);
    const lines = [el('text', { y: -3, 'text-anchor': 'middle', class: 'hand', fill: '#16263d' }, label), el('text', { y: 17, 'text-anchor': 'middle', class: 'hand', fill: '#16263d' }, label)];
    const flag = el('g', { transform: `translate(0 ${hy - (p.look === 'company' ? 60 : 42)})`, opacity: 0 }, g);
    const doll = { g, body, clip, lines, flag, x, person: p, hy };
    this.setName(doll, p.name, true);
    return doll;
  }

  setName(doll, name, now) {
    const words = name.trim().split(/\s+/);
    const text = name.trim() ? [words.slice(0, -1).join(' ') || words[0], words.length > 1 ? words.at(-1) : ''] : ['no name', doll.person.role];
    doll.lines.forEach((line, k) => {
      line.textContent = text[k];
      line.setAttribute('font-size', Math.min(21, 205 / Math.max(text[k].length, 1)));
      line.setAttribute('fill', name.trim() ? '#16263d' : '#b3261e');
    });
    const fill = (t) => { doll.clip.setAttribute('y', -215 * t); doll.clip.setAttribute('height', t && 215 * t + 4); };
    if (!name.trim()) { fill(0); return null; }
    return now ? fill(1) : this.tween(600, fill);
  }

  setFlag(doll, state) {
    const [text, fill] = { clear: ['no match', '#2d6a4f'], match: ['match', '#b3261e'], unnamed: ['not checked', '#16263d'] }[state];
    doll.flag.replaceChildren();
    const w = text.length * 9 + 20;
    el('rect', { x: -w / 2, y: -15, width: w, height: 28, rx: 14, fill }, doll.flag);
    el('text', { y: 5, 'text-anchor': 'middle', 'font-size': 16.5, 'font-weight': 700, fill: '#fff' }, doll.flag, text);
    doll.flag.setAttribute('opacity', 1);
  }

  // The chain is folded inside the folder, then pulls open across the desk.
  unfold() {
    const [cx, cy, s] = this.L.dolls;
    const from = this.folderAt[0] + 120 * this.folderAt[2];
    return this.tween(900, (t) => {
      this.dollLayer.setAttribute('transform', `translate(${from + (cx - from) * t} ${cy}) scale(${s})`);
      this.dolls.forEach((d) => d.g.setAttribute('transform', `translate(${d.x * t} 0) scale(${.12 + .88 * t} 1)`));
    });
  }

  async checkPerson(i, result) {
    const doll = this.dolls[i], [cx, cy, s] = this.L.dolls;
    const start = [cx + doll.x * s, cy - 62 * s];
    const card = el('g', {}, this.top);
    const named = result.state !== 'unnamed';
    el('rect', { x: -40 * s, y: -20 * s, width: 80 * s, height: 40 * s, rx: 3, fill: '#fffdf7', stroke: '#16263d', 'stroke-width': 2, ...(named ? {} : { 'stroke-dasharray': '6 5' }) }, card);
    if (named) el('path', { d: `M${-26 * s}${-5 * s}h${50 * s}M${-26 * s} ${6 * s}h${34 * s}`, stroke: '#16263d', 'stroke-width': 3 }, card);
    const move = (a, b, ms) => this.tween(ms, (t) => card.setAttribute('transform', `translate(${a[0] + (b[0] - a[0]) * t} ${a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 34})`));
    const n = named ? drawerFor(result.person.name, result.person.company) : null;
    if (named) {
      const d = this.drawers[n];
      await move(start, [d.x, d.y], 420);
      await this.slideDrawer(n, true);
      await this.wait(130);
      if (result.state === 'clear') await this.slideDrawer(n, false);
      else this.openDrawer = n;
      card.remove();
    } else {
      // No name means no letter, so there is no drawer to open.
      const mid = [(this.drawers[0].x + this.drawers[1].x) / 2 + (i - 1.5) * 100 * s, this.drawers[2].y];
      await move(start, mid, 420);
      for (const dx of [-9, 9, -6, 0]) await this.tween(80, (t) => card.setAttribute('transform', `translate(${mid[0] + dx * t} ${mid[1]})`));
      await move(mid, start, 420);
      card.remove();
    }
    this.setFlag(doll, result.state);
  }

  async showFile(hit) {
    const [x, y, s] = this.L.file;
    const g = el('g', {}, this.top);
    el('path', { d: 'M0 0h86l12 16h156v108H0z', fill: '#b3261e' }, g);
    el('rect', { x: 8, y: 24, width: 238, height: 92, fill: '#fffdf7' }, g);
    const former = hit.via === 'former';
    const rows = [hit.record.name.trim(), former ? `was ${hit.record.former.trim()}` : hit.record.role];
    el('text', { x: 14, y: 16, 'font-size': 14, 'font-weight': 700, fill: '#fff' }, g, 'FOUND');
    rows.forEach((t, k) => el('text', { x: 20, y: 60 + k * 32, 'font-size': Math.min(k ? 19 : 26, (k ? 430 : 480) / Math.max(t.length, 1)), class: k ? '' : 'hand', 'font-weight': k ? 600 : 400, fill: '#16263d' }, g, t));
    await this.tween(420, (t) => { g.setAttribute('transform', `translate(${x} ${y + (1 - t) * 90}) scale(${s})`); g.setAttribute('opacity', t); });
  }

  async sealFolder() {
    await this.tween(260, (t) => this.sheet.setAttribute('transform', `translate(0 ${t * 24})`));
    this.flap.setAttribute('opacity', 1);
    this.title.setAttribute('opacity', 0);
    await this.tween(260, (t) => {
      this.seal.setAttribute('opacity', t);
      this.seal.setAttribute('transform', `translate(125 -86) scale(${3 - 1.7 * t})`);
    });
    this.tag.textContent = 'Sealed, unread';
  }

  async sendFolder() {
    const [x, y, s] = this.folderAt, L = this.L;
    if (L.door) {
      this.svg.insertBefore(this.folder, this.top);
      await this.tween(1000, (t) => this.folder.setAttribute('transform', `translate(${x + (L.door - 100 - x) * t} ${y - Math.sin(t * Math.PI) * 30}) scale(${s - .2 * t})`));
    }
    await this.tween(350, (t) => this.sheet.setAttribute('transform', `translate(0 ${-46 * t})`));
    this.tag.textContent = 'Read by the lawyer';
  }
}
