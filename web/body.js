// Munde AI animation engine: an SVG body (front view, the person faces you: THEIR left is YOUR right)
// with organs, arteries, veins and nerves, plus effects driven by the voice agent's scene commands.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
};

// Region anchors (x, y, radius) in the 400 x 920 body space.
export const REGION = {
  head: [200, 86, 52], brain: [200, 70, 40], eyes: [200, 90, 26], throat: [200, 162, 18],
  chest: [200, 250, 70], heart: [214, 262, 26], lungs: [200, 252, 66], stomach: [222, 336, 30],
  liver: [176, 326, 32], kidneys: [200, 362, 44], intestines: [200, 404, 46], bladder: [200, 470, 20],
  back: [200, 380, 70], spine: [200, 330, 22], whole_body: [200, 460, 220], skin: [200, 460, 220],
  arteries: [200, 420, 200], veins: [200, 420, 200], nerves: [200, 420, 200],
  shoulder_right: [124, 206, 26], shoulder_left: [276, 206, 26], arm_right: [100, 306, 30], arm_left: [300, 306, 30],
  hand_right: [80, 430, 22], hand_left: [320, 430, 22], hip_right: [166, 494, 28], hip_left: [234, 494, 28],
  thigh_right: [170, 580, 32], thigh_left: [230, 580, 32], knee_right: [166, 664, 24], knee_left: [234, 664, 24],
  calf_right: [165, 750, 26], calf_left: [235, 750, 26], foot_right: [158, 866, 24], foot_left: [242, 866, 24],
};
const SIDE_VESSEL = {
  arm_right: 'arm-r', hand_right: 'arm-r', shoulder_right: 'arm-r', arm_left: 'arm-l', hand_left: 'arm-l', shoulder_left: 'arm-l',
  hip_right: 'leg-r', thigh_right: 'leg-r', knee_right: 'leg-r', calf_right: 'leg-r', foot_right: 'leg-r',
  hip_left: 'leg-l', thigh_left: 'leg-l', knee_left: 'leg-l', calf_left: 'leg-l', foot_left: 'leg-l',
  head: 'head', brain: 'head', eyes: 'head', throat: 'head', heart: 'trunk', chest: 'trunk',
};
const VESSELS = {
  // arteries leave the heart; veins run alongside (offset); nerves come down from the brain along the spine
  head: 'M210,250 C206,215 204,190 204,168 C204,140 206,112 200,80',
  trunk: 'M212,262 C206,300 202,340 200,380 C199,420 200,450 200,478',
  'arm-r': 'M206,236 C170,214 140,210 124,214 C108,250 100,300 94,352 C90,385 86,410 82,432',
  'arm-l': 'M216,236 C240,214 262,210 276,214 C292,250 300,300 306,352 C310,385 314,410 318,432',
  'leg-r': 'M200,478 C188,500 176,520 172,560 C168,610 166,650 166,690 C165,740 164,800 160,862',
  'leg-l': 'M200,478 C212,500 224,520 228,560 C232,610 234,650 234,690 C235,740 236,800 240,862',
};
const NERVE = {
  head: 'M200,96 L200,120 L200,170', trunk: 'M200,170 L200,250 L200,330 L200,470',
  'arm-r': 'M200,190 C170,196 140,204 122,220 C104,270 96,330 86,420', 'arm-l': 'M200,190 C230,196 260,204 278,220 C296,270 304,330 314,420',
  'leg-r': 'M200,470 C186,520 176,560 172,610 C168,680 166,760 162,850', 'leg-l': 'M200,470 C214,520 224,560 228,610 C232,680 234,760 238,850',
};
const COLORS = { pain: '#ff5a4f', pressure: '#ff3d6e', inflammation: '#ff7a3d', swelling: '#ff9a3d', infection: '#b4e04a',
  fever: '#ff8a3d', sugar: '#ffffff', nerve: '#ffd84a', stress: '#b68cff', highlight: '#5ee0ff', listen: '#5ee0ff',
  flow: '#ff4d5e', slow_flow: '#c43a4a', blockage: '#ff2d55', dehydration: '#5aa9ff', cramp: '#ff6a8a',
  fast_heartbeat: '#ff3d6e', breathing: '#7fd6ff' };

export class Body {
  constructor(host) {
    this.svg = el('svg', { viewBox: '0 0 400 920', class: 'body-svg', role: 'img', 'aria-label': 'Human body animation' }, host);
    this.view = { x: 0, y: 0, w: 400, h: 920 };
    const defs = el('defs', {}, this.svg);
    defs.innerHTML = `
      <linearGradient id="skinG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b4a6b"/><stop offset="1" stop-color="#1a3150"/></linearGradient>
      <radialGradient id="glowG"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <radialGradient id="heartG" cx=".4" cy=".35"><stop offset="0" stop-color="#ff8a9a"/><stop offset="1" stop-color="#c2183a"/></radialGradient>
      <radialGradient id="lungG" cx=".5" cy=".3"><stop offset="0" stop-color="#ffc2cf"/><stop offset="1" stop-color="#d96a86"/></radialGradient>
      <radialGradient id="brainG" cx=".5" cy=".4"><stop offset="0" stop-color="#ffd2e0"/><stop offset="1" stop-color="#d88aa8"/></radialGradient>
      <radialGradient id="organG" cx=".4" cy=".35"><stop offset="0" stop-color="#f2a37a"/><stop offset="1" stop-color="#b8583a"/></radialGradient>
      <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
      <filter id="softer" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>`;
    this.root = el('g', { class: 'root' }, this.svg);
    this.motion = matchMedia("(prefers-reduced-motion: reduce)");
    this.drawBody();
    this.fx = el('g', { class: 'fx' }, this.root);
    this.particles = [];
    this.raf = null;
    this.loop = this.loop.bind(this);
  }

  drawBody() {
    const g = el('g', { class: 'silhouette' }, this.root);
    const skin = { fill: 'url(#skinG)', stroke: 'url(#skinG)', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    el('ellipse', { cx: 200, cy: 86, rx: 50, ry: 60, ...skin }, g);
    el('rect', { x: 184, y: 132, width: 32, height: 50, rx: 12, ...skin }, g);
    el('path', { d: 'M164,176 C140,180 116,186 108,208 C100,232 110,300 118,336 C124,372 128,410 130,440 C132,468 140,492 148,508 L252,508 C260,492 268,468 270,440 C272,410 276,372 282,336 C290,300 300,232 292,208 C284,186 260,180 236,176 Z', ...skin }, g);
    for (const d of ['M120,212 Q100,300 86,400', 'M280,212 Q300,300 314,400']) el('path', { d, fill: 'none', stroke: 'url(#skinG)', 'stroke-width': 34, 'stroke-linecap': 'round' }, g);
    el('ellipse', { cx: 82, cy: 430, rx: 16, ry: 24, ...skin }, g); el('ellipse', { cx: 318, cy: 430, rx: 16, ry: 24, ...skin }, g);
    for (const [a, b] of [['M172,500 L168,662', 'M168,662 L162,846'], ['M228,500 L232,662', 'M232,662 L238,846']]) {
      el('path', { d: a, fill: 'none', stroke: 'url(#skinG)', 'stroke-width': 58, 'stroke-linecap': 'round' }, g);
      el('path', { d: b, fill: 'none', stroke: 'url(#skinG)', 'stroke-width': 42, 'stroke-linecap': 'round' }, g);
    }
    el('ellipse', { cx: 156, cy: 868, rx: 26, ry: 12, ...skin }, g); el('ellipse', { cx: 244, cy: 868, rx: 26, ry: 12, ...skin }, g);
    const muscles = el('g', {fill:'#77969b', opacity:'.32'}, g);
    for (const d of ['M150 504 Q173 478 188 511 Q181 579 167 626 Q152 596 150 504Z',
                     'M152 690 Q178 671 179 715 Q174 780 160 827 Q149 776 152 690Z',
                     'M111 235 Q126 214 134 236 Q128 278 103 309 Q96 285 111 235Z']) {
      el('path',{d},muscles); el('path',{d,transform:'translate(400 0) scale(-1 1)'},muscles);
    }
    for (const key of ['knee_right','knee_left','shoulder_right','shoulder_left']) {
      const [cx,cy]=REGION[key];el('ellipse',{cx,cy,rx:13,ry:10,fill:'#b3c7c5',opacity:'.46'},g);
    }
    // outline shimmer
    el('ellipse', { cx: 200, cy: 86, rx: 50, ry: 60, fill: 'none', stroke: '#7fd6ff', 'stroke-opacity': .25, 'stroke-width': 1.5 }, g);

    const sys = el('g', { class: 'systems' }, this.root);
    this.vessel = {}; this.vein = {}; this.nerve = {};
    const vg = el('g', { class: 'veins' }, sys), ag = el('g', { class: 'arteries' }, sys), ng = el('g', { class: 'nerves' }, sys);
    for (const [k, d] of Object.entries(VESSELS)) {
      this.vein[k] = el('path', { d, class: 'vein', transform: 'translate(-5,3)' }, vg);
      this.vessel[k] = el('path', { d, class: 'artery' }, ag);
    }
    for (const [k, d] of Object.entries(NERVE)) this.nerve[k] = el('path', { d, class: 'nerve' }, ng);

    const og = el('g', { class: 'organs' }, this.root);
    this.organ = {};
    const O = (k, node) => { node.classList.add('organ'); node.dataset.r = k; this.organ[k] = node; og.appendChild(node); };
    O('brain', el('path', { d: 'M164,74 C160,46 186,30 202,34 C226,30 244,48 238,74 C240,92 222,98 200,96 C180,98 164,92 164,74 Z', fill: 'url(#brainG)' }));
    const eyes = el('g', {}); el('circle', { cx: 183, cy: 92, r: 6, fill: '#e9f6ff' }, eyes); el('circle', { cx: 217, cy: 92, r: 6, fill: '#e9f6ff' }, eyes); O('eyes', eyes);
    O('throat', el('rect', { x: 192, y: 146, width: 16, height: 30, rx: 8, fill: '#ff9db0', opacity: .7 }));
    const lungs = el('g', {});
    el('path', { d: 'M192,214 C170,210 150,232 146,270 C142,300 152,312 172,310 C188,308 194,290 194,262 Z', fill: 'url(#lungG)' }, lungs);
    el('path', { d: 'M208,214 C230,210 250,232 254,270 C258,300 248,312 228,310 C212,308 206,290 206,262 Z', fill: 'url(#lungG)' }, lungs);
    for (const d of ['M199 195 v29 l-28 34 -12 24 M180 248 l-12 -2 M172 257 l5 23',
                     'M201 195 v29 l28 34 12 24 M220 248 l12 -2 M228 257 l-5 23'])
      el('path',{d, fill:'none',stroke:'#ffe8db','stroke-width':3,opacity:.64},lungs);
    O('lungs', lungs);
    O('heart', el('path', { d: 'M214,286 C196,272 194,252 206,246 C214,242 220,248 222,254 C226,246 236,244 240,252 C246,266 230,280 214,286 Z', fill: 'url(#heartG)' }));
    O('liver', el('path', { d: 'M150,318 C160,300 196,300 204,312 C206,330 186,346 160,344 C150,340 146,330 150,318 Z', fill: 'url(#organG)' }));
    O('stomach', el('path', { d: 'M214,314 C232,306 248,318 244,338 C240,356 220,360 210,350 C204,340 214,334 214,314 Z', fill: '#f3b07e' }));
    const kid = el('g', {}); el('ellipse', { cx: 178, cy: 364, rx: 10, ry: 16, fill: '#c96a5a' }, kid); el('ellipse', { cx: 222, cy: 364, rx: 10, ry: 16, fill: '#c96a5a' }, kid); O('kidneys', kid);
    O('intestines', el('path', { d: 'M170,384 C170,370 230,370 230,384 C238,400 230,426 214,430 C200,436 176,430 170,418 C164,408 176,398 188,402 C204,406 214,396 206,390', fill: 'none', stroke: '#f0a27a', 'stroke-width': 9, 'stroke-linecap': 'round' }));
    O('bladder', el('ellipse', { cx: 200, cy: 470, rx: 14, ry: 11, fill: '#f6c56a', opacity: .85 }));
    O('spine', el('path', { d: 'M200,176 L200,486', fill: 'none', stroke: '#e7eef7', 'stroke-width': 5, 'stroke-dasharray': '7 4', opacity: .35 }));
  }

  // ---------- camera ----------
  focus(region) {
    const r = REGION[region];
    let target = { x: 0, y: 0, w: 400, h: 920 };
    if (r && !['whole_body', 'skin', 'arteries', 'veins', 'nerves'].includes(region)) {
      const w = Math.max(250, r[2] * 6.5), h = w * 2.1;
      target = { x: Math.min(Math.max(r[0] - w / 2, -40), 440 - w), y: Math.min(Math.max(r[1] - h / 2, -20), 940 - h), w, h };
    }
    cancelAnimationFrame(this.camera);
    if (this.motion.matches) {this.view = target; this.svg.setAttribute("viewBox", Object.values(target).join(" ")); return;}
    const from = { ...this.view }, t0 = performance.now(), dur = 900;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      for (const p of ['x', 'y', 'w', 'h']) this.view[p] = from[p] + (target[p] - from[p]) * e;
      this.svg.setAttribute('viewBox', `${this.view.x} ${this.view.y} ${this.view.w} ${this.view.h}`);
      if (k < 1) this.camera = requestAnimationFrame(step);
    };
    this.camera = requestAnimationFrame(step);
  }

  // ---------- effects ----------
  clear(keepListen = false) {
    for (const n of [...this.fx.children]) if (!(keepListen && n.dataset.kind === 'listen')) n.remove();
    this.svg.querySelectorAll('.lit,.pumping,.breathing,.pressured,.slow,.flowing,.zap,.fast').forEach(n => n.classList.remove('lit', 'pumping', 'breathing', 'pressured', 'slow', 'flowing', 'zap', 'fast'));
    this.particles = [];
    this.svg.classList.remove('feverish', 'dry');
  }

  glow(region, color, kind = 'scene', size = 1) {
    const r = REGION[region]; if (!r) return;
    if (region === "whole_body") size *= .55;
    const g = el('g', { class: `glow ${kind}`, 'data-kind': kind, 'data-region':region }, this.fx);
    el('circle', { cx: r[0], cy: r[1], r: r[2] * 1.3 * size, fill: color, opacity: .25, filter: 'url(#softer)' }, g);
    el('circle', { cx: r[0], cy: r[1], r: r[2] * .7 * size, fill: color, opacity: .34, filter: 'url(#soft)' }, g);
    if (this.organ[region]) this.organ[region].classList.add('lit');
  }

  rings(region, color) {
    const r = REGION[region]; if (!r) return;
    for (let i = 0; i < 3; i++) {
      const c = el('circle', { cx: r[0], cy: r[1], r: r[2] * .5, fill: 'none', stroke: color, 'stroke-width': 3, class: 'ring', style: `animation-delay:${i * .55}s`, 'data-kind': 'scene' }, this.fx);
      c.style.transformOrigin = `${r[0]}px ${r[1]}px`;
    }
    // the pain "spark" at the centre
    el('circle', { cx: r[0], cy: r[1], r: 6, fill: '#fff', class: 'spark', 'data-kind': 'scene' }, this.fx);
  }

  vesselsFor(regions) {
    const keys = new Set();
    for (const r of regions) {
      if (['arteries', 'veins', 'whole_body', 'skin', 'heart', 'chest'].includes(r)) Object.keys(VESSELS).forEach(k => keys.add(k));
      if (SIDE_VESSEL[r]) keys.add(SIDE_VESSEL[r]);
    }
    if (!keys.size) keys.add('trunk');
    return [...keys];
  }

  flow(keys, color, speed = 1, n = 6, size = 3.2) {
    for (const k of keys) {
      const path = this.vessel[k]; if (!path) continue;
      path.classList.add(speed < .6 ? 'slow' : 'flowing');
      const len = path.getTotalLength();
      if (this.motion.matches || !(len > 0)) continue;
      if (!path.samples) path.samples = Array.from({length:97}, (_,i)=>path.getPointAtLength(len*i/96));
      for (let i = 0; i < n; i++) {
        const dot = el('circle', { r: size, fill: color, 'data-kind': 'scene', class: 'particle' }, this.fx);
        this.particles.push({dot, points:path.samples, phase:i/n, speed:speed/2.6});
      }
    }
    if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(this.loop); }
  }

  loop(t) {
    const dt = Math.max(0, Math.min(.05, (t - this.last) / 1000)); this.last = t;
    for (const p of this.particles) {
      p.phase = (p.phase + p.speed * dt) % 1;
      const position = p.phase * (p.points.length-1), i = Math.min(p.points.length-2, Math.floor(position));
      const a = p.points[i], b = p.points[i+1], f = position-i;
      p.dot.setAttribute('transform', `translate(${a.x+(b.x-a.x)*f} ${a.y+(b.y-a.y)*f})`);
    }
    this.raf = this.particles.length && !this.motion.matches ? requestAnimationFrame(this.loop) : null;
  }

  apply(effect, regions, intensity = .6, kind = 'scene') {
    const color = COLORS[effect] || COLORS.highlight;
    const rs = regions.length ? regions : ['whole_body'];
    const vk = this.vesselsFor(rs);
    switch (effect) {
      case 'sleep': this.waves(); this.glow('brain', '#96abcc'); break;
      case 'acid': this.glow('stomach', '#eea264'); this.rings('stomach', '#e6b684'); break;
      case 'breath': case 'breathing': this.organ.lungs?.classList.add('breathing'); break;
      case 'pain': case 'spasm': case 'cramp': rs.forEach(r => { this.glow(r, color, kind); this.rings(r, color); }); break;
      case 'pressure':
        vk.forEach(k => this.vessel[k]?.classList.add('pressured'));
        this.organ.heart?.classList.add('pumping');
        this.flow(vk, '#ffd0d8', 1.5 + intensity, 5);
        rs.filter(r=>r!=='arteries').forEach(r=>this.glow(r,color,kind,.8));
        rs.filter(r=>r.startsWith('calf_')).forEach(r=>this.rings(r,'#f0aa78')); break;
      case 'flow': this.flow(vk, '#ffd0d8', 1, 6); break;
      case 'slow_flow': this.flow(vk, '#ff9aa8', .35, 4, 4); rs.forEach(r => this.glow(r, '#8a5cff', kind, .8)); break;
      case 'blockage': this.flow(vk, '#ff9aa8', .25, 3, 4); rs.forEach(r => { this.glow(r, color, kind); this.rings(r, color); }); break;
      case 'sugar': this.flow(vk, '#ffffff', .9, 9, 2.4); rs.forEach(r => this.glow(r, '#e8f7ff', kind, .7)); break;
      case 'nerve': (rs.map(r => SIDE_VESSEL[r]).filter(Boolean).length ? rs.map(r => SIDE_VESSEL[r]).filter(Boolean) : Object.keys(NERVE))
        .forEach(k => this.nerve[k]?.classList.add('zap')); rs.forEach(r => this.glow(r, color, kind, .7)); break;
      case 'fever': this.svg.classList.add('feverish'); this.glow('head', color, kind); this.glow('whole_body', color, kind, .7); break;
      case 'dehydration': this.svg.classList.add('dry'); this.glow('kidneys', color, kind); break;
      case 'fast_heartbeat': this.organ.heart?.classList.add('pumping', 'fast'); this.glow('heart', color, kind); this.flow(['trunk', 'head'], '#ffd0d8', 2.2, 5); break;

      case 'stress': this.glow('brain', color, kind); this.waves(); break;
      case 'infection': rs.forEach(r => { this.glow(r, '#ff7a3d', kind); this.germs(r); }); break;
      default: rs.forEach(r => this.glow(r, color, kind));   // highlight, inflammation, swelling, listen
    }
  }

  germs(region) {
    const r = REGION[region]; if (!r) return;
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * 6.28, d = Math.random() * r[2] * .8;
      el('circle', { cx: r[0] + Math.cos(a) * d, cy: r[1] + Math.sin(a) * d, r: 3 + Math.random() * 2, fill: '#b4e04a', class: 'germ', style: `animation-delay:${i * .2}s`, 'data-kind': 'scene' }, this.fx);
    }
  }

  waves() {
    for (let i = 0; i < 3; i++) el('path', { d: `M140,${30 - i * 10} q15,-12 30,0 t30,0 t30,0 t30,0`, fill: 'none', stroke: '#b68cff', 'stroke-width': 3, class: 'wave', style: `animation-delay:${i * .4}s`, 'data-kind': 'scene' }, this.fx);
  }

  listen(regions, effect) {
    for (const n of [...this.fx.querySelectorAll('[data-kind="listen"]')]) n.remove();
    for (const r of regions) {
      if (['arteries', 'veins'].includes(r)) Object.values(this.vessel).forEach(v => v.classList.add('flowing'));
      else if (r === 'nerves') Object.values(this.nerve).forEach(v => v.classList.add('zap'));
      else this.glow(r, COLORS.listen, 'listen', (REGION[r] || [0, 0, 0])[2] >= 200 ? .35 : .9);
    }
  }

  scene(s) {
    this.clear();
    const regions = s.regions || [];
    this.apply(s.effect || 'highlight', regions, s.intensity || .6);
    this.focus(s.focus || (regions.length === 1 ? regions[0] : 'whole_body'));
  }
}
