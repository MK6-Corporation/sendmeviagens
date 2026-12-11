/* Send Me Viagens — comportamento do site
   Configure as três constantes abaixo. Nada mais precisa ser alterado. */
const PIXEL_ID = '2033011077696936'; // ID do Meta Pixel. O código base (PageView) já está no <head> de cada página.
const WHATSAPP = '5591984438240'; // 55 + DDD + número
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwCKsPHiQQRHFGP5bQslp2X6GD9cxQolS3BFNGKQZW9FcwxHmBGNfctsCdiSiqT8qZk/exec';     // URL do App da Web do Google Apps Script. Vazio = não grava em planilha.
const ABRIR_WHATSAPP_AO_ENVIAR = true; // true: ao enviar, abre o WhatsApp com as respostas. Sem planilha, fica sempre ligado.

(function () {
  'use strict';
  var page = document.body.dataset;               // data-destino, data-valor
  var destinoPagina = page.destino || '';
  var valorPagina = parseFloat(page.valor || '0') || undefined;

  /* ---------- Meta Pixel ---------- */
  function fbq() { if (window.fbq) window.fbq.apply(null, arguments); }
  if (PIXEL_ID && !window.fbq) {   /* reserva: só carrega aqui se o código do <head> faltar */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', PIXEL_ID);
    window.fbq('track', 'PageView');
  }
  function evParams(extra) {
    var p = { content_name: destinoPagina || 'Site Send Me' };
    if (valorPagina) { p.value = valorPagina; p.currency = 'BRL'; }
    return Object.assign(p, extra || {});
  }

  /* Página de obrigado: Lead */
  if (document.body.classList.contains('page-obrigado')) {
    /* O Lead já dispara no envio; aqui só se não tiver disparado (evita contar duas vezes) */
    var d = sessionStorage.getItem('sm_lead_destino') || 'Site Send Me';
    if (!sessionStorage.getItem('sm_lead_fired')) fbq('track', 'Lead', { content_name: d });
    sessionStorage.removeItem('sm_lead_fired');
    var back = document.getElementById('wa-retry');
    var url = sessionStorage.getItem('sm_lead_wa');
    if (back && url) { back.removeAttribute('data-wa'); back.href = url; back.target = '_blank'; back.rel = 'noopener'; }
    if (back) back.addEventListener('click', function () { fbq('track', 'Contact', { content_name: d }); });
    var grupo = document.querySelector('[data-grupo]');
    if (grupo) grupo.addEventListener('click', function () { fbq('trackCustom', 'GrupoOfertas', { content_name: d }); });
    var hr = sessionStorage.getItem('sm_lead_horario'), hrEl = document.querySelector('[data-horario]');
    if (hr && hrEl) hrEl.textContent = hr === 'Qualquer horário' ? 'assim que possível' : 'no período da ' + hr.toLowerCase().replace('manhã', 'manhã').replace(/^noite/, 'noite');
  }

  /* ---------- UTMs e fbclid (guardados na sessão para a navegação inteira) ---------- */
  var keys = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid'];
  var qs = new URLSearchParams(location.search);
  keys.forEach(function (k) { if (qs.get(k)) sessionStorage.setItem('sm_' + k, qs.get(k)); });
  document.querySelectorAll('form[data-lead]').forEach(function (f) {
    keys.forEach(function (k) {
      var i = document.createElement('input');
      i.type = 'hidden'; i.name = k; i.value = sessionStorage.getItem('sm_' + k) || '';
      f.appendChild(i);
    });
    var pg = document.createElement('input');
    pg.type = 'hidden'; pg.name = 'pagina'; pg.value = location.pathname;
    f.appendChild(pg);
  });

  /* ---------- Botões de contato: levam ao formulário (filtro antes do WhatsApp) ---------- */
  function waUrl(text) { return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text); }
  var formAlvo = document.getElementById('conversar');
  document.querySelectorAll('[data-wa]').forEach(function (a) {
    if (a.id === 'wa-retry') return;               /* só a página de obrigado abre o WhatsApp direto */
    a.removeAttribute('data-wa');
    a.href = formAlvo ? '#conversar' : (page.root || '') + 'index.html#conversar';
  });
  document.querySelectorAll('#wa-retry[data-wa]').forEach(function (a) {
    var msg = a.getAttribute('data-wa') || (destinoPagina
      ? 'Olá, vim pelo site da Send Me e quero conversar sobre o roteiro ' + destinoPagina + '.'
      : 'Olá, vim pelo site da Send Me e quero conversar sobre uma viagem.');
    a.href = waUrl(msg);
    a.target = '_blank'; a.rel = 'noopener';
  });

  /* ---------- ViewContent: quando a oferta aparece ---------- */
  var offer = document.querySelector('[data-viewcontent]');
  if (offer && 'IntersectionObserver' in window) {
    var seen = false;
    new IntersectionObserver(function (es, o) {
      es.forEach(function (e) { if (e.isIntersecting && !seen) { seen = true; fbq('track', 'ViewContent', evParams()); o.disconnect(); } });
    }, { threshold: 0.4 }).observe(offer);
  }

  /* ---------- Botão flutuante some enquanto o topo está na tela (no celular) ---------- */
  var heroEl = document.querySelector('.hero');
  if (heroEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { document.body.classList.toggle('at-hero', es[0].intersectionRatio > 0.35); }, { threshold: [0, 0.35, 1] }).observe(heroEl);
  }

  /* ---------- Barra de CTA no mobile ---------- */
  var mbar = document.querySelector('.mbar');
  var hero = document.querySelector('.hero');
  var conv = document.getElementById('conversar');
  if (mbar && hero && 'IntersectionObserver' in window) {
    var heroIn = true, convIn = false;
    var upd = function () { mbar.classList.toggle('on', !heroIn && !convIn); };
    new IntersectionObserver(function (es) { heroIn = es[0].isIntersecting; upd(); }).observe(hero);
    if (conv) new IntersectionObserver(function (es) { convIn = es[0].isIntersecting; upd(); }).observe(conv);
  }

  /* ---------- Formulário de pré-qualificação (3 etapas) ---------- */
  document.querySelectorAll('form[data-lead]').forEach(function (form) {
    var steps = [].slice.call(form.querySelectorAll('.pq-step'));
    var cur = 0, started = false;
    var bar = form.querySelector('.pq-bar span');
    var nEl = form.querySelector('[data-step-n]'), nameEl = form.querySelector('[data-step-name]');

    form.addEventListener('focusin', function () {
      if (!started) { started = true; fbq('track', 'InitiateCheckout', evParams()); }
    });
    form.addEventListener('click', function () {
      if (!started) { started = true; fbq('track', 'InitiateCheckout', evParams()); }
    }, { once: true });

    var tel = form.querySelector('input[name="whatsapp"]');
    if (tel) tel.addEventListener('input', function () {
      var v = tel.value.replace(/\D/g, '').slice(0, 11);
      if (v.length > 6) tel.value = '(' + v.slice(0,2) + ') ' + v.slice(2, v.length - 4) + '-' + v.slice(-4);
      else if (v.length > 2) tel.value = '(' + v.slice(0,2) + ') ' + v.slice(2);
      else tel.value = v;
    });

    function setErr(box, bad) {
      box.classList.toggle('invalid', bad);
      var el = box.querySelector('input,select');
      if (el) el.setAttribute('aria-invalid', bad ? 'true' : 'false');
      return bad;
    }
    function radioVal(name) { var r = form.querySelector('input[name="' + name + '"]:checked'); return r ? r.value : ''; }

    function validStep(i) {
      var bad = false, first = null, step = steps[i];
      step.querySelectorAll('.field, .consent').forEach(function (box) {
        var isBad = false, focusEl;
        if (box.hidden) { setErr(box, false); return; }
        if (box.dataset.radio) { isBad = !radioVal(box.dataset.radio); focusEl = box.querySelector('input'); }
        else {
          var el = box.querySelector('input,select'); if (!el) return; focusEl = el;
          if (el.type === 'checkbox') isBad = !el.checked;
          else if (el.name === 'whatsapp') isBad = el.value.replace(/\D/g,'').length < 10;
          else if (el.required) isBad = el.value.trim().length < (el.name === 'nome' ? 2 : 1);
        }
        if (setErr(box, isBad)) { bad = true; first = first || focusEl; }
      });
      if (first) first.focus({ preventScroll: false });
      return !bad;
    }

    function go(i) {
      var from = steps[cur], to = steps[i], dir = i > cur ? 1 : -1;
      if (from === to) return;
      from.classList.remove('is-active');
      from.hidden = true;
      to.hidden = false;
      to.style.setProperty('--dir', dir);
      to.classList.remove('is-active'); void to.offsetWidth; to.classList.add('is-active');
      cur = i;
      if (bar) bar.style.transform = 'scaleX(' + ((i + 1) / steps.length) + ')';
      if (nEl) nEl.textContent = i + 1;
      if (nameEl) nameEl.textContent = to.dataset.name;
      var top = form.getBoundingClientRect().top;
      if (top < 0) window.scrollBy({ top: top - 96, behavior: 'smooth' });
      var f = to.querySelector('select, input:not([type=radio]):not([type=checkbox])');
      if (f && !('ontouchstart' in window)) setTimeout(function () { f.focus({ preventScroll: true }); }, 350);
    }
    if (bar) bar.style.transform = 'scaleX(' + (1 / steps.length) + ')';

    form.addEventListener('click', function (e) {
      if (e.target.closest('[data-next]')) {
        if (!validStep(cur)) return;
        if (window.fbq) window.fbq('trackCustom', 'PreQualEtapa', { etapa: cur + 2, content_name: form.elements.destino.value });
        go(cur + 1);
      }
      if (e.target.closest('[data-prev]')) go(cur - 1);
    });
    form.addEventListener('change', function (e) {
      var box = e.target.closest('.invalid'); if (box) setErr(box, false);
      if (e.target.name === 'destino') toggleOutro(true);
    });

    /* Ao digitar, o aviso de erro some na hora (evita o botão "pular" no clique) */
    form.addEventListener('input', function (e) {
      var box = e.target.closest('.invalid');
      if (box && e.target.value && e.target.value.trim()) setErr(box, false);
    });

    /* "Outro destino": abre uma caixa para digitar o destino */
    var outroBox = form.querySelector('[data-outro-box]');
    var outroIn = outroBox && outroBox.querySelector('input');
    function toggleOutro(focar) {
      if (!outroBox) return;
      var on = form.elements.destino.value === 'Outro destino';
      outroBox.hidden = !on; outroIn.required = on;
      if (!on) setErr(outroBox, false);
      else { outroBox.classList.remove('is-open'); void outroBox.offsetWidth; outroBox.classList.add('is-open');
        if (focar) setTimeout(function () { outroIn.focus({ preventScroll: true }); }, 60); }
    }
    toggleOutro(false);
    document.querySelectorAll('[data-outro]').forEach(function (a) {
      a.addEventListener('click', function () {
        form.elements.destino.value = 'Outro destino';
        if (cur !== 0) go(0);
        toggleOutro(false);
        setTimeout(function () { outroIn.focus({ preventScroll: true }); }, 700);
      });
    });
    /* Enter num campo avança a etapa em vez de enviar */
    form.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && cur < steps.length - 1) {
        e.preventDefault(); form.querySelector('.pq-step:not([hidden]) [data-next]').click();
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      for (var i = 0; i < steps.length; i++) { if (!validStep(i)) { go(i); validStep(i); return; } }
      var f = form.elements;
      var destino = f.destino.value, horario = radioVal('horario');
      if (destino === 'Outro destino' && f.destino_outro) destino = f.destino_outro.value.trim() + ' (fora dos roteiros do site)';
      var linhas = [
        'Olá, sou ' + f.nome.value.trim() + '. Preenchi o formulário no site da Send Me.',
        '',
        'Destino: ' + destino,
        'Quando: ' + f.periodo.value,
        'Pessoas: ' + radioVal('pessoas') + (radioVal('criancas') === 'Sim' ? ' (com crianças)' : ''),
        'Motivo: ' + radioVal('motivo'),
        'Saindo de: ' + f.saida.value.trim(),
        'Investimento: ' + radioVal('investimento'),
        'Pagamento: ' + radioVal('pagamento'),
        'Decisão: ' + radioVal('decisao'),
        '',
        'Melhor horário para a ligação: ' + horario,
        'Telefone: ' + f.whatsapp.value
      ];
      var url = waUrl(linhas.join('\n'));
      sessionStorage.setItem('sm_lead_destino', destino);
      sessionStorage.setItem('sm_lead_wa', url);
      sessionStorage.setItem('sm_lead_horario', horario);
      var evLead = evParams({ content_name: destino, content_category: radioVal('motivo'), status: radioVal('decisao') });
      fbq('track', 'Lead', evLead, { eventID: 'lead-' + Date.now() });
      fbq('track', 'Schedule', { content_name: destino, horario: horario });
      if (window.fbq) sessionStorage.setItem('sm_lead_fired', '1');

      var btn = form.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.textContent = 'Enviando'; }

      if (APPS_SCRIPT_URL) {
        try {
          /* Envia como formulário simples (x-www-form-urlencoded): o Apps Script lê tudo em e.parameter */
          var dados = new URLSearchParams(new FormData(form));
          /* sendBeacon continua enviando mesmo quando a página muda para o WhatsApp (celular e computador) */
          var foi = navigator.sendBeacon && navigator.sendBeacon(APPS_SCRIPT_URL, dados);
          if (!foi) fetch(APPS_SCRIPT_URL, { method: 'POST', mode: 'no-cors', body: dados, keepalive: true });
        } catch (err) {
          try { fetch(APPS_SCRIPT_URL, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(new FormData(form)) }); } catch (e2) {}
        }
      }
      var root = document.body.dataset.root || '';
      /* Sem planilha, o WhatsApp é o canal que leva as respostas até a Send Me */
      var abrirWa = ABRIR_WHATSAPP_AO_ENVIAR || !APPS_SCRIPT_URL;
      if (!abrirWa) { setTimeout(function () { location.href = root + 'obrigado.html'; }, 400); return; }
      var isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      if (isMobile) {
        /* pequena pausa para o envio à planilha sair antes de trocar de app */
        setTimeout(function () {
          location.href = url;
          setTimeout(function () { location.href = root + 'obrigado.html'; }, 1500);
        }, 600);
      } else {
        window.open(url, '_blank', 'noopener');
        setTimeout(function () { location.href = root + 'obrigado.html'; }, 600);
      }
    });
  });

  /* ---------- Vídeo do hero: carrega depois da página, só com movimento liberado ---------- */
  var vid = document.querySelector('.hero-video');
  if (vid) {
    var saveData = navigator.connection && navigator.connection.saveData;
    var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!saveData && !reduceMotion) {
      var start = function () {
        vid.src = vid.dataset.src;
        vid.addEventListener('playing', function () { vid.parentElement.classList.add('playing'); }, { once: true });
        var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {});
        if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
          if (es[0].isIntersecting) { var q = vid.play(); if (q && q.catch) q.catch(function () {}); } else vid.pause();
        }).observe(vid.closest('.hero'));
      };
      if (document.readyState === 'complete') setTimeout(start, 300); else addEventListener('load', function () { setTimeout(start, 300); });
    }
  }

  /* ---------- Instagram: carrega o embed oficial só se houver posts ---------- */
  if (document.querySelector('.instagram-media')) {
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.instagram.com/embed.js';
    document.body.appendChild(s);
  }
})();

/* ---------- Ampliar prints de clientes ---------- */
(function () {
  var lb = document.getElementById('lb');
  if (!lb || typeof lb.showModal !== 'function') return;
  var im = lb.querySelector('img');
  document.querySelectorAll('[data-lb]').forEach(function (b) {
    b.addEventListener('click', function () {
      im.src = b.getAttribute('data-lb'); im.alt = b.getAttribute('data-lb-alt') || '';
      lb.showModal();
    });
  });
  lb.addEventListener('click', function (ev) { if (ev.target === lb || ev.target.classList.contains('lb-close')) lb.close(); });
})();
