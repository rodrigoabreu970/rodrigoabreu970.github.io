// Demonstrações: cada uma mostra, em pequeno, a ideia técnica do projeto.
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const cor = n => { const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(), m = v.match(/^rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)\)$/); return m ? '#' + m.slice(1, 4).map(x => Math.round(x).toString(16).padStart(2, '0')).join('') : v; };

/* Tela que segue o tamanho do elemento e só desenha à vista */
function tela(pa, desenha, sempre, calmo) {
  const c = $('canvas', pa), g = c.getContext('2d'); let raf = 0, vis = false, ult = 0;
  const f = t => { raf = 0; if (!vis) return; const w = pa.clientWidth, h = pa.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); const vivo = desenha(g, w, h, t, Math.min(50, t - ult)); ult = t; if ((sempre && !calmo.matches) || vivo) vai(); };
  const vai = () => { if (!raf) raf = requestAnimationFrame(f); };
  new IntersectionObserver(e => { vis = e[0].isIntersecting; vai(); }).observe(pa); new ResizeObserver(vai).observe(pa);
  return vai;
}

const demos = {
  /* Ferro: a anca desce, o pé e a barra ficam na vertical, o joelho é calculado */
  ferro(d, aoMudar, calmo) {
    const r = $('input', d), o = $('output', d), COXA = 1, PERNA = 1.02; let auto = !calmo.matches, v = 0, alvo = 0;
    const vai = tela($('.pa', d), (g, w, h, t) => {
      if (auto) { alvo = .5 - .5 * Math.cos(t / 1150); r.value = alvo * 100; } v += (alvo - v) * (auto ? 1 : .22); r.style.setProperty('--v', r.value + '%');
      const s = Math.min(w / 3.3, h / 4.35), cx = w / 2 - s * .12, ch = h * .5 + s * 1.92, P = (x, y) => [cx + x * s, ch - y * s];
      const pe = [0, .12], anca = [-.05 - .72 * v, 2.12 - 1.12 * v], dx = pe[0] - anca[0], dy = pe[1] - anca[1], D = Math.min(Math.hypot(dx, dy), COXA + PERNA - .001);
      const a = (COXA * COXA - PERNA * PERNA + D * D) / (2 * D), q = Math.sqrt(Math.max(0, COXA * COXA - a * a)), joelho = [anca[0] + dx / D * a - dy / D * q, anca[1] + dy / D * a + dx / D * q];
      const incl = .10 + .62 * v, ombro = [anca[0] + Math.sin(incl) * 1.32, anca[1] + Math.cos(incl) * 1.32], cab = [ombro[0] + Math.sin(incl * .5) * .42, ombro[1] + Math.cos(incl * .5) * .42], T = cor('--t'), M = cor('--m'), A = cor('--a'), L = cor('--l');
      const li = (p, q, e, c) => { g.beginPath(); g.moveTo(...P(...p)); g.lineTo(...P(...q)); g.lineWidth = e * s; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); };
      g.strokeStyle = L; g.lineWidth = 1; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(...P(0, 0), s * (.5 + i * .32), s * (.07 + i * .045), 0, 0, 7); g.stroke(); }
      for (const [e, r2] of [[COXA, anca], [PERNA, pe]]) { g.setLineDash([3, 6]); g.beginPath(); g.arc(...P(...r2), e * s, 0, 7); g.strokeStyle = L; g.lineWidth = 1; g.stroke(); g.setLineDash([]); }
      const b = [ombro[0] - .12, ombro[1] + .05]; g.beginPath(); g.arc(...P(...b), .40 * s, 0, 7); g.fillStyle = cor('--f2'); g.fill(); g.lineWidth = 2; g.strokeStyle = M; g.stroke(); g.beginPath(); g.arc(...P(...b), .28 * s, 0, 7); g.lineWidth = 1; g.strokeStyle = L; g.stroke();
      li([-.16, .05], [.34, .05], .12, M); li(pe, joelho, .19, M); li(anca, joelho, .25, A); li(anca, ombro, .30, T); g.beginPath(); g.arc(...P(...cab), .21 * s, 0, 7); g.fillStyle = T; g.fill(); li(ombro, [b[0] + .26, b[1] - .30], .13, T); li([b[0] + .26, b[1] - .30], b, .11, T); g.beginPath(); g.arc(...P(...b), .065 * s, 0, 7); g.fillStyle = A; g.fill();
      for (const p of [anca, joelho, pe]) { g.beginPath(); g.arc(...P(...p), .072 * s, 0, 7); g.fillStyle = cor('--f0'); g.fill(); g.lineWidth = 2; g.strokeStyle = T; g.stroke(); }
      const an = Math.acos(Math.max(-1, Math.min(1, (COXA * COXA + PERNA * PERNA - D * D) / (2 * COXA * PERNA)))) * 180 / Math.PI; o.textContent = Math.round(an) + '°';
      return Math.abs(alvo - v) > .002;
    }, true, calmo);
    alvo = v = r.value / 100; r.oninput = () => { auto = false; alvo = r.value / 100; vai(); }; aoMudar.push(() => vai());
  },

  /* Corpo 3D: a imagem é projetada numa superfície curva, coluna a coluna */
  corpo(d, aoMudar, calmo) {
    const [rr, rt] = $$('input', d); let rot = .35, tam = .62, mexeu = false, ax = null;
    const im = document.createElement('canvas'); im.width = 420; im.height = 560; const k = im.getContext('2d'); k.strokeStyle = '#10131c'; k.lineWidth = 9; k.lineJoin = k.lineCap = 'round';
    for (const p of ['M210 40a78 78 0 1 0 .1 0', 'M20 400L128 214 176 280 246 150 400 400Z', 'M128 214l-24 66 30 28-14 72M246 150l-22 92 46 34-12 92', 'M20 436q48-26 95 0t95 0 95 0 95 0M70 474q36-20 70 0t70 0 70 0 70 0M130 510q22-13 40 0t40 0 40 0 40 0']) k.stroke(new Path2D(p));
    const pa = $('.pa', d), vai = tela(pa, (g, w, h, t) => {
      if (!mexeu && !calmo.matches) { rot = .55 * Math.sin(t / 1900); rr.value = rot * 100; } rr.style.setProperty('--v', (+rr.value + 160) / 3.2 + '%'); rt.style.setProperty('--v', (rt.value - 30) / .7 + '%');
      const R0 = Math.min(w * .27, h * .30), cx = w / 2, raio = y => R0 * (1 + .10 * Math.sin((y / h) * 3.0 + .35) - .20 * Math.max(0, y / h - .35));
      for (let y = 0; y < h; y += 2) { const r = raio(y), gr = g.createLinearGradient(cx - r, 0, cx + r, 0); gr.addColorStop(0, '#6d4432'); gr.addColorStop(.2, '#c08a6b'); gr.addColorStop(.42, '#e6b494'); gr.addColorStop(.7, '#b97f61'); gr.addColorStop(1, '#4c2d22'); g.fillStyle = gr; g.fillRect(cx - r, y, 2 * r, 2.4); }
      const ht = R0 * 2.3 * tam, larg = ht * .75, y0 = h / 2 - ht / 2, meio = larg / R0 / 2; g.globalCompositeOperation = 'multiply';
      for (let a = -meio; a < meio; a += .006) { const n = a + rot; if (Math.abs(n) > 1.52) continue; const x = cx + Math.sin(n) * R0 * 1.06, lw = Math.cos(n) * R0 * .0066 + .7; g.globalAlpha = .88 * Math.min(1, Math.cos(n) * 3); g.drawImage(im, (a + meio) / (2 * meio) * 419, 0, 1, 560, x, y0, lw, ht); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.strokeStyle = '#ffffff3a'; g.lineWidth = 1; g.setLineDash([3, 6]); for (const y of [y0 - 10, y0 + ht + 10]) { g.beginPath(); for (let a = -1.5; a <= 1.5; a += .1) { const X = cx + Math.sin(a) * raio(y), Y = y + Math.cos(a) * R0 * .10; a < -1.45 ? g.moveTo(X, Y) : g.lineTo(X, Y); } g.stroke(); } g.setLineDash([]);
    }, true, calmo);
    rr.oninput = () => { mexeu = true; rot = rr.value / 100; vai(); }; rt.oninput = () => { tam = rt.value / 100; vai(); };
    pa.style.cursor = 'grab'; pa.onpointerdown = e => { ax = e.clientX; mexeu = true; pa.setPointerCapture(e.pointerId); }; pa.onpointermove = e => { if (ax === null) return; rot = Math.max(-1.6, Math.min(1.6, rot + (e.clientX - ax) / 170)); ax = e.clientX; rr.value = rot * 100; vai(); }; pa.onpointerup = pa.onpointercancel = () => ax = null;
  },

  /* Moreia: a cabeça segue o ponteiro e cada ponto do corpo segue o anterior */
  moreia(d, aoMudar, calmo) {
    const o = $('output', d), pa = $('.pa', d); let N = 26, corpo = null, com = [], alvo = null, dir = 0, pts = 0;
    const vai = tela(pa, (g, w, h, t, dt) => {
      if (!corpo) { corpo = Array.from({ length: N }, (_, i) => [w * .55 - i * 8, h * .5 + Math.sin(i * .35) * 14]); com = Array.from({ length: 11 }, () => [Math.random() * w, Math.random() * h, Math.random()]); }
      const c = corpo[0], q = alvo || [w / 2 + Math.cos(t / 1700) * w * .33, h / 2 + Math.sin(t / 1050) * h * .30]; let a = Math.atan2(q[1] - c[1], q[0] - c[0]) - dir; a = Math.atan2(Math.sin(a), Math.cos(a)); dir += Math.max(-.075, Math.min(.075, a)) * dt / 16;
      const v = Math.min(3.1, Math.hypot(q[0] - c[0], q[1] - c[1]) * .06) * dt / 16; c[0] += Math.cos(dir) * v; c[1] += Math.sin(dir) * v;
      for (let i = 1; i < corpo.length; i++) { const p = corpo[i - 1], e = corpo[i], x = e[0] - p[0], y = e[1] - p[1], l = Math.hypot(x, y) || 1; if (l > 8) { e[0] = p[0] + x / l * 8; e[1] = p[1] + y / l * 8; } }
      for (const m of com) { const l = Math.hypot(m[0] - c[0], m[1] - c[1]); if (l < 60) { m[0] += (c[0] - m[0]) * .10; m[1] += (c[1] - m[1]) * .10; } if (l < 16) { m[0] = 20 + Math.random() * (w - 40); m[1] = 20 + Math.random() * (h - 40); pts++; const u = corpo.at(-1); if (corpo.length < 90) corpo.push([...u], [...u]); }
        const s = 3.4 + Math.sin(t / 300 + m[2] * 9), gr = g.createRadialGradient(m[0], m[1], 0, m[0], m[1], s * 4); gr.addColorStop(0, cor('--luz')); gr.addColorStop(1, cor('--luz') + '00'); g.fillStyle = gr; g.globalAlpha = .55; g.fillRect(m[0] - 20, m[1] - 20, 40, 40); g.globalAlpha = 1; g.beginPath(); g.arc(m[0], m[1], s, 0, 7); g.fillStyle = cor('--a'); g.fill(); }
      const L = corpo.length, esp = i => 13 * Math.min(1, .62 + i / 9) * (1 - Math.pow(i / L, 2.4) * .86); g.lineCap = 'round';
      for (const [ex, cc] of [[3, '#2b1d05'], [0, '#f3b92b']]) for (let i = L - 1; i > 0; i--) { g.beginPath(); g.moveTo(...corpo[i]); g.lineTo(...corpo[i - 1]); g.lineWidth = 2 * esp(i) + ex * 2; g.strokeStyle = cc; g.stroke(); }
      g.beginPath(); g.arc(...c, 15.5, 0, 7); g.fillStyle = '#2b1d05'; g.fill(); g.beginPath(); g.arc(...c, 12.5, 0, 7); g.fillStyle = '#f7c43a'; g.fill();
      for (let i = 3; i < L - 2; i += 3) { const p = corpo[i], n = Math.atan2(corpo[i - 1][1] - p[1], corpo[i - 1][0] - p[0]) + 1.57, s = (i % 2 ? 1 : -1) * esp(i) * .42; g.beginPath(); g.arc(p[0] + Math.cos(n) * s, p[1] + Math.sin(n) * s, 2.3, 0, 7); g.fillStyle = '#3a2606'; g.fill(); }
      for (const s of [-1, 1]) { const x = c[0] + Math.cos(dir + s * .75) * 9, y = c[1] + Math.sin(dir + s * .75) * 9; g.beginPath(); g.arc(x, y, 4.6, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(x + Math.cos(dir) * 1.8, y + Math.sin(dir) * 1.8, 2.3, 0, 7); g.fillStyle = '#111'; g.fill(); }
      o.textContent = pts;
      return !!alvo;
    }, true, calmo);
    pa.onpointermove = pa.onpointerdown = e => { const r = pa.getBoundingClientRect(); alvo = [e.clientX - r.left, e.clientY - r.top]; vai(); }; pa.onpointerleave = () => alvo = null;
  },

  /* Guia: a mesma regra do gerador, com entradas reais do catálogo */
  guia(d) {
    let dia = 1, carro = false; const li = $$('.lug li', d), o = $('output', d);
    const f = () => { let n = 0; li.forEach(l => { const ab = !l.dataset.dias || l.dataset.dias.includes(dia), ac = carro || !('carro' in l.dataset), ok = ab && ac; l.classList.toggle('nao', !ok); $('span', l).textContent = ok ? d.dataset.sim : ab ? d.dataset.carro : d.dataset.fechado; n += ok; }); o.textContent = `${n} / ${li.length}`; $$('.dias button', d).forEach(b => b.setAttribute('aria-pressed', +b.value === dia)); $$('.sn button', d).forEach(b => b.setAttribute('aria-pressed', !!+b.value === carro)); };
    $$('.dias button', d).forEach(b => b.onclick = () => { dia = +b.value; f(); }); $$('.sn button', d).forEach(b => b.onclick = () => { carro = !!+b.value; f(); }); f();
  },

  /* RobRun: a imagem de 1440 × 1080 é esticada para ocupar o ecrã */
  robrun(d) {
    const m = $('.mon', d), o = $('output', d), b = $('.liga', d); let on = false;
    b.onclick = () => { on = !on; m.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.firstElementChild.textContent = on ? b.dataset.off : b.dataset.on; o.textContent = on ? '1440 × 1080' : '1920 × 1080'; };
  },
};

export function iniciar(aoMudar, calmo) { $$('.demo').forEach(d => demos[d.dataset.demo]?.(d, aoMudar, calmo)); }
