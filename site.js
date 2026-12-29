// Interação comum a todas as páginas: ambientes, luz do ponteiro, vídeos, competências e a cena da abertura.
const raiz = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calmo = matchMedia('(prefers-reduced-motion:reduce)');
requestAnimationFrame(() => requestAnimationFrame(() => raiz.classList.add('pronto')));

/* Cabeçalho */
const topo = $('.topo'), aoRolar = () => topo.classList.toggle('baixo', scrollY > 24);
addEventListener('scroll', aoRolar, { passive: true }); aoRolar();

/* Ambientes */
const ouvintes = [];
function ambiente(t, guardar) {
  raiz.dataset.tema = t; $('.hora i').dataset.g = t;
  $('meta[name=theme-color]').content = getComputedStyle(raiz).getPropertyValue('--f0').trim() || '#050609';
  if (guardar) try { localStorage.setItem('ambiente', t); } catch {}
  ouvintes.forEach(f => f(t));
}
$$('[name=amb]').forEach(r => { r.checked = r.value === raiz.dataset.tema; r.onchange = () => ambiente(r.value, true); });
$('.hora i').dataset.g = raiz.dataset.tema;

/* Luz que segue o ponteiro em botões e imagens */
addEventListener('pointermove', e => {
  const b = e.target.closest?.('.bt,.q'); if (!b) return;
  const r = b.getBoundingClientRect(); b.style.setProperty('--x', e.clientX - r.left + 'px'); b.style.setProperty('--y', e.clientY - r.top + 'px');
}, { passive: true });

/* Vídeos: só correm à vista, param com o botão e respeitam o movimento reduzido */
const vistos = new IntersectionObserver(l => l.forEach(({ target: v, isIntersecting }) => { if (v.dataset.parado) return; isIntersecting ? v.play().catch(() => {}) : v.pause(); }), { threshold: .2 });
$$('video').forEach(v => {
  const b = v.parentElement.querySelector('.pausa'), rot = () => { const p = !!v.dataset.parado; b.setAttribute('aria-pressed', p); b.setAttribute('aria-label', p ? b.dataset.play : b.dataset.pause); };
  if (calmo.matches) v.dataset.parado = 1;
  b.hidden = false; b.onclick = e => { e.preventDefault(); if (v.dataset.parado) { delete v.dataset.parado; v.play(); } else { v.dataset.parado = 1; v.pause(); } rot(); };
  rot(); vistos.observe(v);
});

/* Competências: escolher uma tecnologia mostra onde foi usada */
const comp = $('.comp');
if (comp) {
  let presa = null;
  const mostra = b => { comp.classList.toggle('at', !!b); $$('.te button').forEach(x => x.setAttribute('aria-pressed', x === b)); const onde = b ? b.dataset.p.split(' ') : []; $$('.onde li').forEach(l => l.classList.toggle('sim', onde.includes(l.dataset.id)));
    $('.onde [aria-live]').textContent = b ? b.textContent + ': ' + $$('.onde li.sim').map(l => l.textContent.trim()).join(', ') : ''; };
  $$('.te button').forEach(b => { b.onclick = () => { presa = presa === b ? null : b; mostra(presa); }; b.onpointerenter = e => e.pointerType === 'mouse' && mostra(b); });
  $('.gr').onpointerleave = () => mostra(presa);
}

/* Copiar o email */
$$('[data-copia]').forEach(b => { b.hidden = !navigator.clipboard; const t = b.firstElementChild, o = t.textContent; b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copia); t.textContent = b.dataset.ok; setTimeout(() => t.textContent = o, 1800); } catch {} }; });

/* Cena da abertura */
const tela = $('.abre canvas');
if (tela && !navigator.connection?.saveData) import('./cena.js').then(async ({ criarCena, TEMAS }) => {
  const cena = await criarCena(tela).catch(() => null); if (!cena) return;
  const abre = tela.parentElement; let atual = TEMAS[raiz.dataset.tema] || TEMAS.escuro, de = null, tm = 0; cena.usar(atual);
  let q = 1, lento = 0, ult = 0, raf = 0, vis = true, luz = 0, alvoLuz = 0, x = 0, y = 0, ax = 0, ay = 0, sujo = true; const t0 = performance.now();
  let intro = calmo.matches ? 1 : 0;
  const plano = () => {
    const w = tela.clientWidth, h = tela.clientHeight, a = w / h, alto = a < .9;
    // horizonte e monograma ajustam-se à forma do ecrã; o texto ocupa sempre a parte de baixo
    const hz = alto ? .60 : .66, esc = Math.min(.285, a * (alto ? .345 : .225)), cy = Math.min((1 - (1 - hz)) - esc * .62 - .09, alto ? .30 : .335);
    return { w, h, cam: [alto ? 1.75 : Math.max(1.95, a * 1.02), alto ? .06 : 0, hz, luz], logo: [0, cy, esc, 1] };
  };
  const quadro = agora => {
    raf = 0; if (!vis || document.hidden) return;
    const dt = agora - ult, parado = calmo.matches;
    if (!parado && dt < 30 && !sujo && Math.abs(alvoLuz - luz) < .01 && !de && intro >= 1) { raf = requestAnimationFrame(quadro); return; } // 30 fps em repouso
    ult = agora;
    if (dt > 48 && dt < 300) { if (++lento > 10 && q > .45) { q *= .8; lento = 0; } } else if (dt < 36 && lento) lento--;
    if (intro < 1) intro = Math.min(1, intro + Math.min(dt, 60) / 1900);
    const k = 1 - Math.pow(.0025, Math.min(dt, 60) / 1000 * 1.6); x += (ax - x) * k; y += (ay - y) * k; luz += (alvoLuz - luz) * k;
    if (de) { const t = parado ? 1 : Math.min(1, (agora - tm) / 1100), e = t * t * (3 - 2 * t); cena.misturar(de, atual, e); if (t >= 1) de = null; }
    const p = plano(), d = Math.min(devicePixelRatio || 1, 1.6) * q, lim = Math.min(1, 1900 / (p.w * d));
    p.cam[3] = luz; cena.desenhar({ w: Math.round(p.w * d * lim), h: Math.round(p.h * d * lim), time: parado ? 4 : (agora - t0) / 1000, ptr: [x, y], cam: p.cam, logo: p.logo, intro });
    sujo = false; tela.classList.add('on');
    if (!parado || de) raf = requestAnimationFrame(quadro);
  };
  const vai = () => { sujo = true; if (!raf) raf = requestAnimationFrame(quadro); };
  ouvintes.push(t => { de = Object.fromEntries(Object.entries(cena.cor).map(([k, v]) => [k, [...v]])); atual = TEMAS[t]; tm = performance.now(); vai(); });
  abre.addEventListener('pointermove', e => { if (calmo.matches) return; const r = tela.getBoundingClientRect(), hz = plano().cam[2]; ax = (e.clientX - r.left - r.width / 2) / r.height; ay = hz - (e.clientY - r.top) / r.height; if (luz < .02) { x = ax; y = ay; } alvoLuz = 1; vai(); }, { passive: true });
  abre.addEventListener('pointerleave', () => { alvoLuz = 0; vai(); }); abre.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') { alvoLuz = 0; vai(); } });
  new IntersectionObserver(e => { vis = e[0].isIntersecting; vai(); }).observe(tela); new ResizeObserver(vai).observe(tela);
  document.addEventListener('visibilitychange', vai); calmo.addEventListener('change', vai);
  tela.addEventListener('webglcontextlost', () => tela.classList.remove('on')); vai();
}).catch(() => {});

/* Demonstrações nas páginas de projeto */
if ($('.demo')) import('./demos.js').then(m => m.iniciar(ouvintes, calmo));
