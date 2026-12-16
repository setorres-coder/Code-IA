/* Tu primera web · GitHub Pages — navegación de la línea */
(() => {
  const slides = [...document.querySelectorAll('.slide')];
  const total = slides.length;
  const svg = document.getElementById('line');
  const stopsEl = document.getElementById('stops');
  const map = document.querySelector('.map');
  const curEl = document.getElementById('cur');
  const totEl = document.getElementById('tot');
  const toast = document.getElementById('toast');
  const NS = 'http://www.w3.org/2000/svg';
  const KEY = 'gp-linea-estacion';
  const pad2 = n => String(n).padStart(2, '0');

  totEl.textContent = pad2(total);

  /* Etiquetas cortas en el mapa: estaciones 1–8 y errores 1–8 */
  let mainN = 0, branchN = 0;
  const meta = slides.map((s, i) => {
    const line = s.dataset.line;
    let tag = '';
    if (s.dataset.station) tag = s.dataset.station;
    else if (line === 'branch' && s.id !== 'incidencias') tag = String(++branchN);
    return { el: s, i, line, name: s.dataset.name, tag, id: s.id || null };
  });

  /* ── Construcción del mapa ── */
  const stopNodes = meta.map(m => {
    const li = document.createElement('li');
    li.className = `stop stop--${m.line}`;
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `${pad2(m.i + 1)}: ${m.el.getAttribute('aria-label')}`);
    b.addEventListener('click', () => go(m.i));
    li.append(b);
    if (m.tag) {
      const t = document.createElement('span');
      t.className = 'stop__tag';
      t.textContent = m.tag;
      li.append(t);
    }
    stopsEl.append(li);
    return li;
  });

  const train = document.createElement('div');
  train.className = 'train';
  train.setAttribute('aria-hidden', 'true');
  const label = document.createElement('div');
  label.className = 'train__label';
  label.setAttribute('aria-hidden', 'true');
  map.append(train, label);

  const mk = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  };

  let geo = null;
  const firstBranch = meta.findIndex(m => m.line === 'branch');
  const lastBranch = meta.length - 1 - [...meta].reverse().findIndex(m => m.line === 'branch');

  function layout() {
    const w = map.clientWidth, h = map.clientHeight;
    const padX = Math.max(28, Math.min(w * 0.05, 88));
    const yMain = h * 0.4, yBranch = h * 0.78;
    const step = (w - padX * 2) / (total - 1);
    const pts = meta.map(m => ({
      x: padX + m.i * step,
      y: m.line === 'branch' ? yBranch : yMain
    }));

    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.replaceChildren();

    const x0 = pts[0].x, x1 = pts[total - 1].x;
    const bx0 = pts[firstBranch - 1].x, bx1 = pts[lastBranch + 1].x;
    const fb = pts[firstBranch].x, lb = pts[lastBranch].x;
    const mainD = `M${x0},${yMain} H${x1}`;
    const branchD = `M${bx0},${yMain} C${(bx0 + fb) / 2},${yMain} ${(bx0 + fb) / 2},${yBranch} ${fb},${yBranch} H${lb} C${(lb + bx1) / 2},${yBranch} ${(lb + bx1) / 2},${yMain} ${bx1},${yMain}`;

    const defs = mk('defs', {});
    const cm = mk('clipPath', { id: 'clip-main' });
    const cb = mk('clipPath', { id: 'clip-branch' });
    const rm = mk('rect', { class: 'clip-rect', x: 0, y: 0, height: h, width: w });
    const rb = mk('rect', { class: 'clip-rect', x: 0, y: 0, height: h, width: w });
    cm.append(rm); cb.append(rb); defs.append(cm, cb);

    svg.append(
      defs,
      mk('path', { d: branchD, class: 'base base--branch' }),
      mk('path', { d: mainD, class: 'base base--main' }),
      mk('path', { d: branchD, class: 'done done--branch', 'clip-path': 'url(#clip-branch)' }),
      mk('path', { d: mainD, class: 'done done--main', 'clip-path': 'url(#clip-main)' })
    );

    stopNodes.forEach((n, i) => {
      n.style.left = pts[i].x + 'px';
      n.style.top = pts[i].y + 'px';
    });

    geo = { pts, rm, rb, w, h, bx0 };
    paint(true);
  }

  /* ── Estado ── */
  let index = 0;

  function paint(instant) {
    if (!geo) return;
    const { pts, rm, rb, w, bx0 } = geo;
    const m = meta[index];
    const p = pts[index];

    if (instant) { rm.style.transition = rb.style.transition = 'none'; }
    // Línea principal recorrida: hasta la estación actual (o hasta el desvío si vas por el ramal)
    const mainX = m.line === 'branch' ? bx0 : p.x;
    rm.style.transform = `scaleX(${Math.max(0, mainX) / w})`;
    // Ramal: vacío antes, hasta el punto actual dentro, completo después
    let bw = 0;
    if (m.line === 'branch') bw = p.x;
    else if (index > lastBranch) bw = w;
    rb.style.transform = `scaleX(${bw / w})`;
    if (instant) requestAnimationFrame(() => { rm.style.transition = rb.style.transition = ''; });

    train.style.transform = `translate(${p.x}px, ${p.y}px)`;
    train.classList.toggle('on-branch', m.line === 'branch');
    if (instant) { train.style.transition = 'none'; requestAnimationFrame(() => train.style.transition = ''); }

    label.textContent = m.name;
    const lw = label.offsetWidth, lh = label.offsetHeight;
    let lx = p.x - lw / 2;
    lx = Math.max(8, Math.min(lx, w - lw - 8));
    const ly = m.line === 'branch' ? p.y - lh - 22 : p.y - lh - 24;
    label.style.transform = `translate(${lx}px, ${Math.max(4, ly)}px)`;
    if (instant) { label.style.transition = 'none'; requestAnimationFrame(() => label.style.transition = ''); }

    stopNodes.forEach((n, i) => {
      // Recorrido = estaciones anteriores en tu trayecto (el ramal solo cuenta si lo has tomado)
      let done = i < index;
      if (meta[i].line === 'branch' && m.line !== 'branch' && index < firstBranch) done = false;
      n.classList.toggle('is-done', done);
      n.querySelector('button').setAttribute('aria-current', i === index ? 'step' : 'false');
    });
  }

  function go(i, opts = {}) {
    i = Math.max(0, Math.min(total - 1, i));
    const prev = index;
    index = i;
    slides.forEach((s, k) => {
      const active = k === i;
      s.classList.toggle('is-active', active);
      s.classList.toggle('is-past', k < i);
      s.inert = !active;
      s.setAttribute('aria-hidden', String(!active));
      if (active) s.scrollTop = 0;
    });
    curEl.textContent = pad2(i + 1);
    paint(opts.instant);
    const id = slides[i].id || String(i + 1);
    if (!opts.noHash) history.replaceState(null, '', '#' + id);
    try { localStorage.setItem(KEY, String(i)); } catch (_) {}
    if (prev !== i && !opts.instant) slides[i].focus?.({ preventScroll: true });
  }

  const byTarget = t => {
    const el = document.getElementById(t);
    return el ? slides.indexOf(el) : -1;
  };

  function fromHash() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h) return -1;
    if (/^\d+$/.test(h)) return Number(h) - 1;
    return byTarget(h);
  }

  /* ── Entradas ── */
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': case ' ':
        if (e.key === ' ' && tag === 'button') return;
        e.preventDefault(); go(index + 1); break;
      case 'ArrowLeft': case 'PageUp':
        e.preventDefault(); go(index - 1); break;
      case 'Home': e.preventDefault(); go(0); break;
      case 'End': e.preventDefault(); go(total - 1); break;
      case 'f': case 'F': toggleFs(); break;
    }
  });

  document.addEventListener('click', e => {
    const g = e.target.closest('[data-goto]');
    if (g) { const k = byTarget(g.dataset.goto); if (k >= 0) go(k); }
  });

  let tx = null, ty = null;
  const deck = document.getElementById('deck');
  deck.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  deck.addEventListener('touchend', e => {
    if (tx === null) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(index + (dx < 0 ? 1 : -1));
    tx = ty = null;
  });

  window.addEventListener('hashchange', () => { const k = fromHash(); if (k >= 0 && k !== index) go(k, { noHash: true }); });

  /* Pantalla completa */
  function toggleFs() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.();
  }
  document.getElementById('fs').addEventListener('click', toggleFs);
  document.getElementById('prev').addEventListener('click', () => go(index - 1));
  document.getElementById('next').addEventListener('click', () => go(index + 1));

  /* Copiar prompts */
  let toastT;
  function say(msg) {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove('is-on'), 2200);
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.append(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (_) {}
      ta.remove(); return ok;
    }
  }
  document.querySelectorAll('.copy').forEach(btn => {
    btn.addEventListener('click', async () => {
      const text = btn.closest('.prompt').querySelector('blockquote').innerText.trim();
      const ok = await copyText(text);
      const span = btn.querySelector('span');
      if (ok) {
        btn.classList.add('is-done'); span.textContent = 'Copiado';
        say('Prompt copiado. Rellena los [corchetes] antes de enviarlo.');
        setTimeout(() => { btn.classList.remove('is-done'); span.textContent = 'Copiar'; }, 2000);
      } else {
        say('No se pudo copiar: selecciona el texto y usa Ctrl+C.');
      }
    });
  });

  /* Arranque: hash > última estación visitada > portada */
  let start = fromHash();
  if (start < 0) { try { start = Number(localStorage.getItem(KEY)) || 0; } catch (_) { start = 0; } }
  slides.forEach(s => s.setAttribute('tabindex', '-1'));
  layout();
  go(start, { instant: true });

  let rz;
  window.addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(layout); });
  document.fonts?.ready.then(() => paint(true));
})();
