// The front desk. Visitor text only ever goes in through textContent.
import { drawerFor } from './check.js';
import { about, short } from './result.js';
import { el, fitText, paintFigure, paintFolder, cellWidth } from './figures.js';

const WIDE = { w: 1440, h: 400, desk: 372, folder: [52, 372, .98], dolls: [622, 380, 620, 1.16], cab: [952, 26, 1, 2], file: [950, 30, 1.12], door: 1336, clock: [622, 74, 64, 26], flag: 19, name: 17 };
const TALL = { w: 390, h: 246, desk: 230, folder: [12, 122, .5], dolls: [195, 240, 382, .515], cab: [186, 4, .47, 3], file: [172, 4, .84], door: null, clock: [43, 74, 25, 40], flag: 23.4, name: 23.5 };
export const SMALL = '(max-width:1100px)';
const RANGE = ['A–D', 'E–H', 'I–M', 'N–R', 'S–V', 'W–Z'];
const FLAG = { nofile: ['no match', '#5c6675'], match: ['match', '#b3261e'], missed: ['missed', '#8a4b00'], unnamed: ['no name', '#16263d'] };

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
    const L = this.L = matchMedia(SMALL).matches ? TALL : WIDE;
    const { svg } = this;
    svg.setAttribute('viewBox', `0 0 ${L.w} ${L.h}`);
    [...svg.children].slice(1).forEach((n) => n.remove());
    if (L.door) this.drawDoor(L);
    this.drawCabinet(L);
    el('rect', { x: -1500, y: L.desk, width: L.w + 3000, height: 60, fill: '#b9793f' }, svg);
    const [fx, fy, fs] = L.folder;
    this.folder = paintFolder(svg, story.folder);
    this.folder.g.setAttribute('transform', `translate(${fx} ${fy}) scale(${fs})`);
    this.folder.tag.textContent = 'Waiting at the desk';

    const [cx, cy, room, most] = L.dolls;
    const total = people.reduce((sum, p) => sum + cellWidth(p.look), 0);
    this.dollsAt = [cx, cy, Math.min(most, room / total)];
    this.dollLayer = el('g', {}, svg);
    let edge = -total / 2;
    this.dolls = people.map((p, i) => {
      const cell = cellWidth(p.look), x = edge + cell / 2;
      edge += cell;
      return this.drawDoll(p, x, i > 0, i < people.length - 1);
    });
    this.top = el('g', {}, svg);
  }

  drawDoor(L) {
    const g = el('g', { transform: `translate(${L.door} ${L.desk})` }, this.svg);
    el('rect', { x: -92, y: -350, width: 184, height: 350, fill: '#7a4a2c' }, g);
    el('rect', { x: -76, y: -334, width: 152, height: 334, fill: '#94603c' }, g);
    el('rect', { x: -58, y: -314, width: 116, height: 160, fill: '#fff4d2' }, g);
    el('path', { d: 'M-40-154c0-40 18-50 40-50s40 10 40 50zM0-212a24 24 0 1 0 0-48 24 24 0 0 0 0 48z', fill: '#d9c18f' }, g);
    el('text', { y: -278, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: '#1e3a5f', 'letter-spacing': 2 }, g, 'LAWYER');
    el('circle', { cx: -62, cy: -130, r: 8, fill: '#e0a63a' }, g);
  }

  drawCabinet(L) {
    const [x, y, s, cols] = L.cab, rows = 6 / cols;
    const g = el('g', { transform: `translate(${x} ${y}) scale(${s})` }, this.svg);
    el('rect', { x: -8, width: cols * 132 + 10, height: rows * 110 + 16, rx: 4, fill: '#132a47' }, g);
    this.drawers = RANGE.map((label, i) => {
      const dx = (i % cols) * 132, dy = 8 + Math.floor(i / cols) * 110;
      el('rect', { x: dx, y: dy, width: 126, height: 104, fill: '#0b1a2e' }, g);
      for (let k = 0; k < 4; k++) el('rect', { x: dx + 12 + k * 25, y: dy + 6 + (k % 2) * 4, width: 22, height: 40, fill: ['#f1dcae', '#fffdf7'][k % 2] }, g);
      const front = el('g', {}, g);
      el('rect', { x: dx, y: dy, width: 126, height: 104, rx: 3, fill: '#2b5183' }, front);
      el('rect', { x: dx + 20, y: dy + 16, width: 86, height: 36, rx: 3, fill: '#fffdf7', stroke: '#e0a63a', 'stroke-width': 4 }, front);
      el('text', { x: dx + 63, y: dy + 43, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 700, fill: '#16263d' }, front, label);
      el('rect', { x: dx + 38, y: dy + 72, width: 50, height: 11, rx: 5, fill: '#e0a63a' }, front);
      return { front, x: x + (dx + 63) * s, y: y + (dy + 30) * s };
    });
  }
  slideDrawer(i, open) {
    return this.tween(200, (t) => this.drawers[i].front.setAttribute('transform', `translate(0 ${(open ? t : 1 - t) * 40})`));
  }

  drawDoll(person, x, left, right) {
    const g = el('g', { transform: `translate(${x} 0)` }, this.dollLayer);
    const { fill, headY } = paintFigure(g, person.look, left, right);
    const width = cellWidth(person.look) - 6;
    const label = el('g', { transform: 'translate(0 -56)' }, g);
    el('rect', { x: -width / 2, y: -24, width, height: 50, rx: 3, fill: '#fffdf7', stroke: '#16263d', 'stroke-width': 1.5 }, label);
    const lines = [-3, 19].map((y) => el('text', { y, 'text-anchor': 'middle', class: 'hand' }, label));
    const flag = el('g', { class: 'flag', transform: `translate(0 ${headY - 38})` }, g);
    const doll = { g, x, person, fill, lines, flag, width };
    this.setName(doll, person, true);
    return doll;
  }

  setName(doll, person, now) {
    const named = person.state !== 'unnamed', words = (named ? person.name : person.role).split(' ');
    // Two lines, broken where the longer one is shortest.
    const text = words.map((_, k) => [words.slice(0, k + 1).join(' '), words.slice(k + 1).join(' ')])
      .reduce((a, b) => (Math.max(...b.map((t) => t.length)) < Math.max(...a.map((t) => t.length)) ? b : a));
    doll.lines.forEach((line, k) => {
      fitText(line, text[k], doll.width - 8, 24, this.L.name, person.changed);
      line.setAttribute('fill', named ? '#16263d' : '#b3261e');
    });
    if (!named) { doll.fill(0); return null; }
    return now ? doll.fill(1) : this.tween(450, doll.fill);
  }

  setFlag(doll, { state, where }) {
    const [text, fill] = where ? [where, '#2b5183'] : FLAG[state], size = this.L.flag;
    doll.flag.replaceChildren();
    const pill = el('rect', { y: -size * .88, height: size * 1.65, rx: size * .82, fill }, doll.flag);
    const w = el('text', { y: size * .3, 'text-anchor': 'middle', 'font-size': size, 'font-weight': 700, 'letter-spacing': -.4, fill: '#fff' }, doll.flag, text).getComputedTextLength() + 7;
    pill.setAttribute('x', -w / 2);
    pill.setAttribute('width', w);
  }

  // The chain is folded inside the folder, then pulls open across the desk.
  unfold() {
    const [cx, cy, s] = this.dollsAt, [fx, , fs] = this.L.folder;
    const from = fx + 120 * fs;
    return this.tween(700, (t) => {
      this.dollLayer.setAttribute('transform', `translate(${from + (cx - from) * t} ${cy}) scale(${s})`);
      this.dolls.forEach((d) => d.g.setAttribute('transform', `translate(${d.x * t} 0) scale(${.12 + .88 * t} 1)`));
    });
  }

  // The chain already open, for every step after the first.
  stand(people) {
    const [cx, cy, s] = this.dollsAt;
    this.dollLayer.setAttribute('transform', `translate(${cx} ${cy}) scale(${s})`);
    this.dolls.forEach((d, i) => { d.g.setAttribute('transform', `translate(${d.x} 0)`); this.setFlag(d, people[i]); });
  }

  // People whose names share a drawer go together. People with no name find no drawer to open.
  async checkAll(people, only) {
    const groups = new Map();
    people.forEach((person, i) => {
      if (only && !only.includes(i)) return this.setFlag(this.dolls[i], person);
      const drawer = person.state === 'unnamed' ? -1 : drawerFor(person.name, person.company);
      groups.set(drawer, [...(groups.get(drawer) ?? []), i]);
    });
    for (const [drawer, group] of [...groups].sort(([a], [b]) => (a < 0) - (b < 0))) {
      if (drawer < 0) await this.noDrawer(group);
      else await this.lookUp(drawer, group, group.some((i) => people[i].state === 'match'));
      group.forEach((i) => this.setFlag(this.dolls[i], people[i]));
    }
  }

  card(i, named) {
    const [cx, cy, s] = this.dollsAt, k = Math.max(s, .75);
    const g = el('g', {}, this.top);
    el('rect', { x: -40 * k, y: -20 * k, width: 80 * k, height: 40 * k, rx: 3, fill: '#fffdf7', stroke: '#16263d', 'stroke-width': 2, 'stroke-dasharray': named ? 'none' : '6 5' }, g);
    if (named) el('path', { d: `M${-26 * k}${-5 * k}h${50 * k}M${-26 * k} ${6 * k}h${34 * k}`, stroke: '#16263d', 'stroke-width': 3 }, g);
    return { g, home: [cx + this.dolls[i].x * s, cy - 62 * s] };
  }
  move(card, a, b) {
    return this.tween(400, (t) => card.setAttribute('transform', `translate(${a[0] + (b[0] - a[0]) * t} ${a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 34})`));
  }
  async lookUp(drawer, group, hit) {
    const d = this.drawers[drawer], cards = group.map((i) => this.card(i, true));
    await Promise.all(cards.map((c) => this.move(c.g, c.home, [d.x, d.y])));
    await this.slideDrawer(drawer, true);
    await this.wait(100);
    cards.forEach((c) => c.g.remove());
    if (!hit) await this.slideDrawer(drawer, false);
  }
  async noDrawer(group) {
    const cards = group.map((i) => this.card(i, false)), a = this.drawers[0], b = this.drawers[5];
    const spots = cards.map((_, k) => [(a.x + b.x) / 2 + (k - (cards.length - 1) / 2) * Math.min(92 * this.dollsAt[2], 280 * this.L.cab[2] / cards.length), (a.y + b.y) / 2]);
    await Promise.all(cards.map((c, k) => this.move(c.g, c.home, spots[k])));
    await this.tween(420, (t) => cards.forEach((c, k) => c.g.setAttribute('transform', `translate(${spots[k][0] + Math.sin(t * Math.PI * 4) * 8} ${spots[k][1]})`)));
    await Promise.all(cards.map((c, k) => this.move(c.g, spots[k], c.home)));
    cards.forEach((c) => c.g.remove());
  }

  // Forty minutes of a consultation, in a second and a half.
  runClock() {
    const [x, y, r, size] = this.L.clock;
    const g = el('g', { transform: `translate(${x} ${y}) scale(${r / 60})` }, this.top);
    el('circle', { r: 60, fill: '#fff', stroke: '#16263d', 'stroke-width': 6 }, g);
    const wedge = el('path', { fill: '#f0b8b0' }, g);
    for (let k = 0; k < 12; k++) el('path', { d: 'M0-52V-44', stroke: '#16263d', 'stroke-width': 4, transform: `rotate(${k * 30})` }, g);
    const hand = el('path', { d: 'M0 6V-44', stroke: '#b3261e', 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
    const label = el('text', { x: 74, y: size * .35, 'font-size': size, 'font-weight': 700, fill: '#16263d' }, g);
    // On a phone the clock sits on the folder.
    if (!this.L.door) this.folder.name.setAttribute('opacity', 0);
    return this.tween(1500, (t) => {
      const a = t * Math.PI * 4 / 3;
      wedge.setAttribute('d', `M0 0V-41A41 41 0 ${a > Math.PI ? 1 : 0} 1 ${41 * Math.sin(a)} ${-41 * Math.cos(a)}z`);
      hand.setAttribute('transform', `rotate(${t * 240})`);
      label.textContent = `${Math.round(t * 40)} min`;
    });
  }

  // One sheet from the cabinet: a client's file, or a line for each client when more than one comes up.
  async showFiles(files) {
    const [x, y, s] = this.L.file, one = files.length === 1;
    const g = el('g', { class: 'file' }, this.top), missed = files[0].state === 'missed';
    el('path', { d: 'M0 0h142l12 16h100v108H0z', fill: FLAG[files[0].state][1] }, g);
    el('rect', { x: 8, y: 24, width: 238, height: 92, fill: '#fffdf7' }, g);
    el('text', { x: 14, y: 17, 'font-size': 15, 'font-weight': 700, fill: '#fff' }, g, missed ? 'Still a client' : one ? 'Current client' : 'Current clients');
    const width = 214, probe = el('text', { 'font-size': 14.5, 'font-weight': 600, visibility: 'hidden' }, g);
    const fits = (text) => { probe.textContent = text; return probe.getComputedTextLength() <= width; };
    const rows = files.flatMap(({ record, state, link }) => {
      // With three or more clients there is room for names only.
      const name = short(record.name), tail = state === 'missed' ? 'still a client' : record.former ? `was ${record.former}` : files.length > 2 ? '' : record.about;
      const whole = one ? about(record) : [name, tail].filter(Boolean).join(', ');
      const lines = one || fits(whole) || !tail ? [whole] : [name, tail];
      // What ties the client to the story goes right under their own line.
      return [...lines.map((text, k) => ({ text, typed: record.typed && !one && !k, 'font-weight': k ? 500 : 600, fill: '#16263d' })),
        ...(link ? link.split(/(?<=,) /) : []).map((text) => ({ text, 'font-weight': 750, fill: '#b3261e' }))];
    });
    probe.remove();
    let line = 26;
    if (one) fitText(el('text', { x: 20, y: (line += 26) - 4, class: 'hand', fill: '#16263d' }, g), files[0].record.name, width, 28, 18, files[0].record.typed);
    const step = Math.min(19, (111 - line) / rows.length);
    for (const { text, typed, ...look } of rows) fitText(el('text', { x: 20, y: line += step, ...look }, g), text, width, 16, 14.5, typed);
    await this.tween(380, (t) => { g.setAttribute('transform', `translate(${x} ${y + (1 - t) * 90}) scale(${s})`); g.setAttribute('opacity', t); });
  }

  // A folder picked further down the page arrives on the desk.
  walkIn() {
    const [x, y, s] = this.L.folder;
    this.dollLayer.setAttribute('visibility', 'hidden');
    return this.tween(500, (t) => this.folder.g.setAttribute('transform', `translate(${x - (1 - t) * 320} ${y - Math.abs(Math.sin(t * Math.PI * 3)) * 14}) scale(${s})`))
      .then(() => this.dollLayer.removeAttribute('visibility'));
  }

  async sealFolder() {
    await this.tween(220, this.folder.sheet);
    await this.tween(240, this.folder.seal);
    this.folder.tag.textContent = 'Sealed, unread';
  }

  async sendFolder() {
    const [x, y, s] = this.L.folder, { door } = this.L;
    if (door) {
      this.svg.insertBefore(this.folder.g, this.top);
      await this.tween(900, (t) => this.folder.g.setAttribute('transform', `translate(${x + (door - 100 - x) * t} ${y - Math.sin(t * Math.PI) * 30}) scale(${s - .2 * t})`));
    }
    await this.tween(300, (t) => this.folder.sheet(door ? -t : -t * .1));
    this.folder.tag.textContent = 'Read by the lawyer';
  }
}
