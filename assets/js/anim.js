/* Send Me Viagens — camada de movimento.
   Sem bibliotecas. Respeita prefers-reduced-motion (nesse caso, nada se move). */
(function () {
  'use strict';
  var html = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(pointer: fine) and (min-width: 1024px)').matches;
  try { sessionStorage.setItem('sm_intro', '1'); } catch (e) {}

  /* ---------- Divide títulos em palavras com máscara ---------- */
  function split(el, baseDelay) {
    if (el.classList.contains('tsplit')) return;
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map(function (w, i) {
      return '<span class="w" aria-hidden="true"><span style="--i:' + i + '">' + w + '</span></span>';
    }).join(' ');
    if (baseDelay) el.style.setProperty('--d', baseDelay);
    el.classList.add('tsplit');
  }

  if (reduce) { document.querySelectorAll('.fio').forEach(function (f) { f.classList.add('in'); }); return; }

  /* Título do hero: entra depois da abertura */
  var h1 = document.querySelector('.hero h1');
  if (h1) {
    var delay = html.classList.contains('intro') ? '1.65s' : '.25s';
    split(h1, delay);
    requestAnimationFrame(function () { requestAnimationFrame(function () { h1.classList.add('in'); }); });
  }

  /* ---------- Marca elementos para revelar ao rolar ---------- */
  document.querySelectorAll('main section:not(.hero) h2, .simple h1').forEach(function (h) { split(h); });
  var rvSel = ['.sec-head .label', '.sec-head .lead', '.pillar', '.card', '.exp', '.step', '.inc', '.summary',
    '.testi', '.proof-side > *', '.faq details', '.offer', '.flight', '.about > div:last-child > p', '.facts > div',
    '.conv-side .lead', '.conv-side li', '.form', '.ig-handle', '#instagram p', '#instagram .btn',
    '.split > div > .lead', '.split > div > p', '.foot > div', '.simple main p'].join(',');
  var groups = new Map();
  document.querySelectorAll(rvSel).forEach(function (el) {
    if (el.closest('.hero')) return;
    var p = el.parentElement, n = groups.get(p) || 0;
    groups.set(p, n + 1);
    el.style.setProperty('--s', Math.min(n, 6));
    el.setAttribute('data-rv', '');
  });
  var wipeSel = '.card-img, .split figure, .gallery figure, .about-photo, .proof-print img';
  var wg = new Map();
  document.querySelectorAll(wipeSel).forEach(function (el) {
    var p = el.parentElement.parentElement, n = wg.get(p) || 0;
    wg.set(p, n + 1);
    el.style.setProperty('--s', Math.min(n, 4));
    el.setAttribute('data-wipe', '');
  });

  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      if (e.target.dataset.count !== undefined) countUp(e.target);
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
  document.querySelectorAll('[data-rv], .fio, main section:not(.hero) h2.tsplit, .simple h1.tsplit, .flight, [data-count]')
    .forEach(function (el) { io.observe(el); });
  /* Elemento com clip-path fechado tem área zero para o IntersectionObserver: observa o pai */
  var wio = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      (e.target._wipes || []).forEach(function (w) { w.classList.add('in'); });
      wio.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
  document.querySelectorAll('[data-wipe]').forEach(function (el) {
    var t = el.parentElement; (t._wipes = t._wipes || []).push(el); wio.observe(t);
  });

  /* ---------- Contadores ---------- */
  document.querySelectorAll('.facts .num, .offer .val').forEach(function (el) {
    var m = el.textContent.match(/^(R\$ )?([\d.]+)(%|x)?$/);
    if (!m) return;
    el.dataset.count = m[2].replace(/\./g, '');
    el.dataset.prefix = m[1] || ''; el.dataset.suffix = m[3] || '';
    el.style.minWidth = el.offsetWidth + 'px';
    io.observe(el);
  });
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function countUp(el) {
    var end = +el.dataset.count, t0 = performance.now(), dur = end > 100 ? 1600 : 1100;
    (function tick(t) {
      var k = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - k, 4)));
      el.textContent = el.dataset.prefix + fmt(v) + el.dataset.suffix;
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }

  /* ---------- Faixa de destinos: velocidade acompanha a rolagem ---------- */
  var tracks = [].slice.call(document.querySelectorAll('.marquee-track'));
  tracks.forEach(function (t) { t.innerHTML += t.innerHTML; });

  /* ---------- Loop de rolagem: cabeçalho, progresso, parallax, faixa ---------- */
  var header = document.querySelector('.site-header');
  var prog = document.createElement('span'); prog.className = 'scroll-prog';
  if (header) header.appendChild(prog);
  var heroImg = document.querySelector('.hero-media img');
  var heroIn = document.querySelector('.hero-inner');
  var plx = [].slice.call(document.querySelectorAll('.gallery figure img'));
  plx.forEach(function (i) { i.classList.add('plx'); });
  var lastY = scrollY, vel = 0, mx = 0, ticking = false;

  function frame() {
    var y = scrollY, h = innerHeight, max = document.documentElement.scrollHeight - h;
    var dy = y - lastY; lastY = y;
    if (header) {
      header.classList.toggle('solid', y > 60 || document.body.classList.contains('simple'));
      header.classList.toggle('hide', dy > 0 && y > h * 0.9 && !header.contains(document.activeElement));
      if (dy < -2) header.classList.remove('hide');
      prog.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    }
    if (heroImg && y < h * 1.2) {
      heroImg.style.translate = '0 ' + (y * 0.28).toFixed(1) + 'px';
      if (heroIn) { heroIn.style.translate = '0 ' + (y * -0.08).toFixed(1) + 'px'; heroIn.style.opacity = Math.max(0, 1 - y / (h * 0.85)).toFixed(3); }
    }
    plx.forEach(function (img) {
      var r = img.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > h) return;
      var p = (r.top + r.height / 2 - h / 2) / h;
      img.style.translate = '0 ' + (p * -40).toFixed(1) + 'px';
      img.style.scale = '1.14';
    });
    vel += (Math.abs(dy) - vel) * 0.1;
    mx -= 0.6 + Math.min(vel, 60) * 0.35;
    tracks.forEach(function (t) {
      var w = t.scrollWidth / 2; if (mx <= -w) mx += w;
      t.style.transform = 'translate3d(' + mx.toFixed(1) + 'px,0,0) skewX(' + (-Math.min(vel, 40) * 0.25).toFixed(2) + 'deg)';
    });
    ticking = false;
  }
  function loop() { frame(); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);

  if (!fine) return;

  /* ---------- Desktop: cursor, cards 3D, botões magnéticos ---------- */
  html.classList.add('has-cursor');
  var cur = document.createElement('div'); cur.className = 'cursor'; cur.innerHTML = '<span>Ver</span>';
  var dot = document.createElement('div'); dot.className = 'cursor-dot';
  document.body.appendChild(cur); document.body.appendChild(dot);
  var px = innerWidth / 2, py = innerHeight / 2, cx = px, cy = py;
  addEventListener('mousemove', function (e) { px = e.clientX; py = e.clientY; dot.style.transform = 'translate(' + px + 'px,' + py + 'px)'; }, { passive: true });
  document.addEventListener('mouseleave', function () { cur.classList.add('hidden'); dot.classList.add('hidden'); });
  document.addEventListener('mouseenter', function () { cur.classList.remove('hidden'); dot.classList.remove('hidden'); });
  (function follow() {
    cx += (px - cx) * 0.16; cy += (py - cy) * 0.16;
    cur.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px)';
    requestAnimationFrame(follow);
  })();
  document.addEventListener('mouseover', function (e) {
    var t = e.target;
    cur.classList.toggle('view', !!t.closest('a.card, .gallery figure'));
    cur.classList.toggle('hover', !t.closest('a.card, .gallery figure') && !!t.closest('a, button, summary, .chip, select, input, label'));
    var hide = !!t.closest('input[type=text], input[type=tel], select');
    cur.classList.toggle('hidden', hide); dot.classList.toggle('hidden', hide);
  });

  document.querySelectorAll('a.card').forEach(function (c) {
    var g = document.createElement('span'); g.className = 'glare'; c.appendChild(g);
    c.addEventListener('mousemove', function (e) {
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.transition = 'border-color .2s ease, transform .15s ease-out';
      c.style.transform = 'perspective(900px) rotateX(' + ((0.5 - y) * 7).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * 9).toFixed(2) + 'deg) translateZ(0)';
      c.style.setProperty('--gx', (x * 100) + '%'); c.style.setProperty('--gy', (y * 100) + '%');
    });
    c.addEventListener('mouseleave', function () { c.style.transition = ''; c.style.transform = ''; });
  });

  document.querySelectorAll('.btn:not(.btn-block), .header-wa, .wa-float').forEach(function (b) {
    b.addEventListener('mousemove', function (e) {
      var r = b.getBoundingClientRect();
      var x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
      b.style.transition = 'background-color .2s ease, transform .2s ease-out';
      b.style.transform = 'translate(' + (x * 0.22).toFixed(1) + 'px,' + (y * 0.35).toFixed(1) + 'px)';
    });
    b.addEventListener('mouseleave', function () { b.style.transition = 'background-color .2s ease, transform .7s cubic-bezier(.16,1,.3,1)'; b.style.transform = ''; });
  });
})();
