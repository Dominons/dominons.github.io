/* 11-orbital.js - dashboard orbital de Dominons: reloj central, 5 iconos en orbita, paneles por capas (con GSAP + fallback) */
(function() {
  var G = (typeof window.gsap !== 'undefined') ? window.gsap : null;
  var ORB_LAYERS = [
    { key: 'trading', title: 'TradingView', icon: '<i class="fa-solid fa-chart-line"></i>' },
    { key: 'notepad', title: 'Bloc de Notas', icon: '<i class="fa-solid fa-pen-to-square"></i>' },
    { key: 'calculator', title: 'Calculadora', icon: '<i class="fa-solid fa-calculator"></i>' },
    { key: 'pomodoro', title: 'Pomodoro', icon: '<i class="fa-solid fa-stopwatch"></i>' },
    { key: 'gemini', title: 'Gemini', icon: '<svg width="22" height="22" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-label="Gemini"><defs><linearGradient id="geminiGradOrbit" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#4A8CFF"/><stop offset="50%" stop-color="#8B5CF6"/><stop offset="100%" stop-color="#EC4899"/></linearGradient></defs><path d="M12 0L13.9 8.1L22 12L13.9 15.9L12 24L10.1 15.9L2 12L10.1 8.1Z" fill="url(#geminiGradOrbit)"/></svg>' }
  ];
  var ES_DAYS = ['DOMINGO','LUNES','MARTES','MIÉRCOLES','JUEVES','VIERNES','SÁBADO'];
  var ES_MONTHS = ['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
  var EN_DAYS = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];
  var EN_MONTHS = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];

  var openStack = [];
  var buttons = {};
  var clockTimer = null;
  var accentCache = { v: '', rgb: '168,85,247' };
  var ORBIT_MS = 120000;
  var ORBIT_STEPS = 72;
  var orbAnimStart = 0;
  var wasAnimOn = true;
  var animPausedAt = 0;
  var orbitStyleEl = null;
  var lastKeyframeGeom = '';
  var orbGeomCache = null;
  var accentCur = '168,85,247';
  var lastW = window.innerWidth;
  function orbPointAt(a, g) {
    return [g.cx + g.rx * Math.cos(a), g.cy + g.ry * Math.sin(a)];
  }
  function orbMeasure() {
    var st = $('orbitalStage');
    if (!st) return null;
    var w = st.clientWidth, h = st.clientHeight;
    if (!w || !h) return null;
    var cw = 0, ch = 0;
    try {
      var clock = $('orbitalClock');
      if (clock) { cw = clock.offsetWidth || 0; ch = clock.offsetHeight || 0; }
    } catch (e) {}
    var rx = Math.min(w / 2 - 44, Math.max(200, cw / 2 + 72));
    var ry = Math.min(h / 2 - 44, Math.max(160, ch / 2 + 72));
    if (rx < 120) rx = 120;
    if (ry < 100) ry = 100;
    orbGeomCache = { st: st, w: w, h: h, rx: rx, ry: ry, cx: w / 2, cy: h / 2 };
    return orbGeomCache;
  }

  function $(id) { return document.getElementById(id); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function isAnimOn() {
    try { return !document.documentElement.classList.contains('anim-off'); }
    catch (e) { return true; }
  }
  function layerEl(key) {
    return document.querySelector('#main-dashboard-view .orbital-layer[data-orbital="' + key + '"]');
  }
  function setXY(el, x, y) {
    // Posición de respaldo para cuando las animaciones están desactivadas.
    // Con animaciones activas, la ruta la interpola la animación CSS orbPath.
    try { el.style.transform = 'translate3d(' + (Math.round(x * 10) / 10) + 'px,' + (Math.round(y * 10) / 10) + 'px,0) translate(-50%,-50%)'; }
    catch (e) {}
  }
  function clearXY(el) {
    try { el.style.transform = ''; } catch (e) {}
  }
  function accentRgb() {
    try {
      var view = $('main-dashboard-view');
      var v = view ? (getComputedStyle(view).getPropertyValue('--color-highlight') || '').trim() : '';
      if (v && v !== accentCache.v) {
        accentCache.v = v;
        var h = v.replace('#', '');
        if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        var n = parseInt(h, 16);
        if (!isNaN(n)) accentCache.rgb = ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
      }
    } catch (e) {}
    return accentCache.rgb;
  }

  function tickClock() {
    var t = $('orbClockTime'), d = $('orbClockDate');
    if (!t && !d) return;
    var now = new Date();
    if (t) t.textContent = pad2(now.getHours()) + ':' + pad2(now.getMinutes()) + ':' + pad2(now.getSeconds());
    if (d) {
      var en = false;
      try { en = (window.currentLang === 'en'); } catch (e) {}
      var days = en ? EN_DAYS : ES_DAYS, months = en ? EN_MONTHS : ES_MONTHS;
      d.textContent = days[now.getDay()] + ', ' + pad2(now.getDate()) + ' · ' + months[now.getMonth()] + ' · ' + now.getFullYear();
    }
  }

  function buildAll() {
    var st = $('orbitalStage');
    if (!st || st.querySelector('.orb-icon')) return;
    var clock = $('orbitalClock');
    if (clock && !clock.firstChild) {
      clock.innerHTML = '<div class="orbital-time" id="orbClockTime">00:00:00</div>' +
        '<div class="orbital-date" id="orbClockDate"></div>' +
        '<div class="rgb-line"></div>';
    }
    for (var i = 0; i < ORB_LAYERS.length; i++) {
      (function(def, idx) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'orb-icon';
        b.setAttribute('role', 'button');
        b.setAttribute('tabindex', '0');
        b.setAttribute('aria-label', def.title);
        b.setAttribute('data-orbital', def.key);
        b.title = def.title;
        b.innerHTML = def.icon;
        var ring = document.createElement('span');
        ring.className = 'orb-ring';
        ring.setAttribute('aria-hidden', 'true');
        b.appendChild(ring);
        b.style.order = idx >= 2 ? idx + 1 : idx;
        b.addEventListener('click', function() { toggleLayer(def.key); });
        st.appendChild(b);
        buttons[def.key] = b;
      })(ORB_LAYERS[i], i);
    }
  }

  function refresh() {
    var main = document.querySelector('#main-dashboard-view .orbital-main');
    var layers = document.querySelectorAll('#main-dashboard-view .orbital-layer');
    var openCount = 0;
    var largeCount = 0;
    var smallCount = 0;
    for (var i = 0; i < layers.length; i++) {
      var isOpen = openStack.indexOf(layers[i].getAttribute('data-orbital')) !== -1;
      layers[i].classList.toggle('open', isOpen);
      layers[i].classList.toggle('solo', isOpen && openStack.length === 1);
      if (isOpen) {
        openCount++;
        if (['trading', 'notepad', 'gemini'].indexOf(layers[i].getAttribute('data-orbital')) !== -1) largeCount++;
        if (['calculator', 'pomodoro'].indexOf(layers[i].getAttribute('data-orbital')) !== -1) smallCount++;
      }
    }
    if (main) {
      main.classList.toggle('has-open', openCount > 0);
      main.classList.toggle('layout-large-small', largeCount === 1 && smallCount > 0);
      main.classList.toggle('layout-multiple-large', largeCount > 1);
    }
    for (var k in buttons) {
      if (!Object.prototype.hasOwnProperty.call(buttons, k)) continue;
      buttons[k].classList.toggle('orb-active', openStack.indexOf(k) !== -1);
      if (openCount > 0) {
        buttons[k].classList.remove('orb-animated');
        clearXY(buttons[k]);
      }
    }
    if (openCount === 0) layoutCircle();
    else {
      try {
        var st2 = $('orbitalStage');
        var nIcons = st2 ? st2.querySelectorAll('.orb-icon').length : -1;
        var hasClock = !!(st2 && st2.querySelector('#orbitalClock'));
        if ((nIcons !== 5 || !hasClock) && console && console.warn) {
          console.warn('[orbital] barra incompleta: iconos=' + nIcons + ' reloj=' + hasClock);
        }
      } catch (e) {}
    }
  }

  function toggleLayer(key) {
    var idx = openStack.indexOf(key);
    if (idx !== -1) {
      openStack.splice(idx, 1);
      var el = layerEl(key);
      if (el) { el.classList.remove('open'); el.classList.remove('solo'); }
    } else {
      openStack.push(key);
      var el2 = layerEl(key);
      if (el2) el2.classList.add('open');
    }
    refresh();
  }

  function closeAll() {
    openStack = [];
    var layers = document.querySelectorAll('#main-dashboard-view .orbital-layer');
    for (var i = 0; i < layers.length; i++) {
      layers[i].classList.remove('open');
      layers[i].classList.remove('solo');
    }
    refresh();
  }

  var particles = [];
  var stars = [];
  function sizeCanvas() {
    var cv = $('orbitalStars');
    var main = document.querySelector('#main-dashboard-view .orbital-main');
    if (!cv || !main) return null;
    var w = main.clientWidth, h = main.clientHeight;
    if (!w || !h) return null;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var st = $('orbitalStage');
    var ox = 0, oy = 0;
    try { if (st) { ox = st.offsetLeft || 0; oy = st.offsetTop || 0; } } catch (e) {}
    return { ctx: ctx, w: w, h: h, main: main, ox: ox, oy: oy };
  }
  function ensureStars() {
    if (stars.length) return;
    for (var i = 0; i < 84; i++) {
      stars.push({ x: Math.random(), y: Math.random(), r: 0.7 + Math.random() * 1.9, ph: Math.random() * 6.28, sp: 0.5 + Math.random() * 1.5 });
    }
  }

  function circleGeom() {
    if (orbGeomCache) return orbGeomCache;
    return orbMeasure();
  }
  function clampXY(g, x, y) {
    var m = 36;
    if (x < m) x = m;
    if (x > g.w - m) x = g.w - m;
    if (y < m) y = m;
    if (y > g.h - m) y = g.h - m;
    return [x, y];
  }
  function nowMs() {
    return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  }
  function installOrbitKeyframes(g) {
    var geomKey = g.w + 'x' + g.h + ':' + g.rx.toFixed(1) + 'x' + g.ry.toFixed(1);
    if (geomKey === lastKeyframeGeom && orbitStyleEl) return;
    var css = '@keyframes orbPath{';
    for (var s = 0; s <= ORBIT_STEPS; s++) {
      var a = -Math.PI / 2 + (s / ORBIT_STEPS) * Math.PI * 2;
      var x = g.cx + g.rx * Math.cos(a);
      var y = g.cy + g.ry * Math.sin(a);
      css += ((s / ORBIT_STEPS) * 100).toFixed(2) + '%{transform:translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-50%)}';
    }
    css += '}';
    if (!orbitStyleEl) {
      orbitStyleEl = document.createElement('style');
      orbitStyleEl.id = 'orbital-path-keyframes';
      document.head.appendChild(orbitStyleEl);
    }
    orbitStyleEl.textContent = css;
    lastKeyframeGeom = geomKey;
  }
  var orbPlaced = false;
  function layoutCircle() {
    var main = document.querySelector('#main-dashboard-view .orbital-main');
    var keys = Object.keys(buttons);
    if (main && main.classList.contains('has-open')) {
      for (var j = 0; j < keys.length; j++) {
        var openButton = buttons[keys[j]];
        if (!openButton) continue;
        openButton.classList.remove('orb-animated');
        ['transform', 'translate', 'left', 'top', 'right', 'bottom'].forEach(function(prop) {
          openButton.style.removeProperty(prop);
        });
      }
      orbPlaced = true;
      return false;
    }
    var g = orbMeasure();
    if (!g) return false;
    installOrbitKeyframes(g);
    if (!orbAnimStart) orbAnimStart = nowMs();
    var elapsed = Math.max(0, nowMs() - orbAnimStart);
    var durS = ORBIT_MS / 1000;
    for (var i = 0; i < keys.length; i++) {
      var b = buttons[keys[i]];
      if (!b || b.parentNode !== g.st) continue;
      // Posición de respaldo (animaciones desactivadas); la animación CSS la sobrescribe.
      var phase = -Math.PI / 2 + (elapsed / ORBIT_MS + i / keys.length) * Math.PI * 2;
      var p = clampXY(g, g.cx + g.rx * Math.cos(phase), g.cy + g.ry * Math.sin(phase));
      setXY(b, p[0], p[1]);
      // Mantener la fase actual al abrir/cerrar paneles o redimensionar.
      var delay = -(((elapsed / 1000) + (i / keys.length) * durS) % durS);
      b.style.setProperty('--orb-delay', delay.toFixed(2) + 's');
      b.style.setProperty('--orb-duration', durS + 's');
      b.classList.add('orb-animated');
    }
    orbPlaced = true;
    return true;
  }

  var tick = 0;
  var lastDrawT = 0;
  var DRAW_MS = 33;   // ~30 fps para el canvas de estrellas
  var cvCtx = null, cvW = 0, cvH = 0, cvOX = 0, cvOY = 0;

  function orbitVisible() {
    try {
      var login = $('loginScreen');
      if (login && !login.classList.contains('hidden')) return false;
      var app = $('mainApp');
      if (app && app.classList.contains('hidden')) return false;
      var view = $('main-dashboard-view');
      if (view && view.classList.contains('hidden-view')) return false;
      return true;
    } catch (e) { return true; }
  }

  function frame(now) {
    try {
      if (document.hidden) return;
      // Pausar/reanudar la órbita sin perder la fase: al desactivar animaciones
      // se congelan los iconos y al reactivarlas continúan donde estaban.
      if (!isAnimOn()) {
        if (!orbitVisible()) return;
        if (!orbPlaced) { layoutCircle(); return; }
        if (wasAnimOn) {
          wasAnimOn = false;
          animPausedAt = nowMs();
          layoutCircle();
        }
        return;
      }
      if (!wasAnimOn) {
        wasAnimOn = true;
        if (animPausedAt) {
          orbAnimStart += Math.max(0, nowMs() - animPausedAt);
          animPausedAt = 0;
        }
        layoutCircle();
      }
      // Si la órbita no se está viendo (login, Kanban, Quantis...), no gastar CPU.
      if (!orbitVisible()) return;
      // Si el layout inicial se intentó con la vista oculta, reintentar al mostrarla.
      if (!orbPlaced) layoutCircle();

      var tms = nowMs();
      var stacked = openStack.length > 0;

      if (stacked) return;

      // Canvas de estrellas a ~30 fps; el parpadeo es lento y no necesita 60 fps.
      if (tms - lastDrawT < DRAW_MS) return;
      lastDrawT = tms;
      if (tick % 30 === 0) {
        try {
          var sc = sizeCanvas();
          if (sc) { cvCtx = sc.ctx; cvW = sc.w; cvH = sc.h; cvOX = sc.ox || 0; cvOY = sc.oy || 0; }
        } catch (e) {}
      }
      if (!cvCtx) return;
      if (tick % 60 === 0) {
        try { accentCur = accentRgb(); } catch (e) {}
      }
      var ctx = cvCtx, w = cvW, h = cvH;
      ctx.clearRect(0, 0, w, h);
      ensureStars();
      var t = tms / 1000, k, p2;
      var starColor = $('main-dashboard-view').classList.contains('light-theme') ? '#111111' : '#ffffff';
      ctx.fillStyle = starColor;
      for (k = 0; k < stars.length; k++) {
        p2 = stars[k];
        ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * p2.sp + p2.ph));
        ctx.beginPath();
        ctx.arc(p2.x * w, p2.y * h, p2.r, 0, 6.29);
        ctx.fill();
      }
      var keys2 = Object.keys(buttons);
      if (tick % 6 === 0 && particles.length < 40 && keys2.length) {
        var g2 = circleGeom();
        if (g2) {
          var bi = (tick / 6) % keys2.length | 0;
          var orbitPhase = -Math.PI / 2 + (((tms - orbAnimStart) % ORBIT_MS) / ORBIT_MS) * Math.PI * 2;
          var ba2 = orbitPhase + bi * (Math.PI * 2 / keys2.length);
          particles.push({
            x: cvOX + g2.cx + g2.rx * Math.cos(ba2), y: cvOY + g2.cy + g2.ry * Math.sin(ba2),
            vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5,
            life: 1
          });
        }
      }
      var rgb = accentCur;
      for (k = particles.length - 1; k >= 0; k--) {
        p2 = particles[k];
        p2.x += p2.vx; p2.y += p2.vy; p2.life -= 0.02;
        if (p2.life <= 0) { particles.splice(k, 1); continue; }
        ctx.globalAlpha = Math.max(0, p2.life) * 0.7;
        ctx.fillStyle = 'rgba(' + rgb + ',1)';
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, 1.6 * p2.life + 0.4, 0, 6.29);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      tick++;
    } catch (e) {}
  }
  function loop(now) {
    if (G) {
      try { G.ticker.add(frame); return; }
      catch (e) {}
    }
    requestAnimationFrame(function step(t) {
      frame(t);
      requestAnimationFrame(step);
    });
  }

  function init() {
    window.__orbitalBuild = '2026-12-08-css-orbit';
    try { if (console && console.info) console.info('[orbital] build 2026-12-08-css-orbit'); } catch (e) {}
    buildAll();
    tickClock();
    try { if (clockTimer) clearInterval(clockTimer); } catch (e) {}
    clockTimer = setInterval(tickClock, 1000);
    orbAnimStart = nowMs();
    layoutCircle();
    document.addEventListener('keydown', function(e) {
      if (!e || e.key !== 'Escape') return;
      if (openStack.length === 0) return;
      var tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.target && e.target.isContentEditable) return;
      closeAll();
    });
    window.addEventListener('resize', function() {
      var w = window.innerWidth;
      var ae = document.activeElement;
      var typing = !!ae && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT' || ae.isContentEditable);
      if (w === lastW || typing) return;
      lastW = w;
      var s = sizeCanvas();
      if (s) { stars = []; }
      // Si la vista está oculta, orbMeasure no puede medir: reintentar al mostrarla.
      orbPlaced = false;
      layoutCircle();
    });
    var notepad = document.getElementById('notepad');
    if (notepad) {
      var resetX = function() {
        requestAnimationFrame(function() {
          [
            document.scrollingElement,
            document.getElementById('main-dashboard-view'),
            document.querySelector('#main-dashboard-view .main')
          ].forEach(function(el) { if (el) el.scrollLeft = 0; });
        });
      };
      notepad.addEventListener('focus', resetX);
      notepad.addEventListener('input', resetX);
      notepad.addEventListener('blur', resetX);
    }
    var lastParallaxT = 0;
    window.addEventListener('pointermove', function(e) {
      if (!isAnimOn() || e.pointerType === 'touch' || openStack.length) return;
      var stage = $('orbitalStage');
      if (!stage) return;
      var t = nowMs();
      if (t - lastParallaxT < 100) return;
      lastParallaxT = t;
      var rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      // El parallax se aplica con una variable CSS para no escribir estilos por frame.
      stage.style.setProperty('--orb-px', (((e.clientX - rect.left) / rect.width - 0.5) * 2).toFixed(3));
      stage.style.setProperty('--orb-py', (((e.clientY - rect.top) / rect.height - 0.5) * 2).toFixed(3));
    });
    window.addEventListener('load', function() { layoutCircle(); });
    if (G) {
      try { G.ticker.add(frame); }
      catch (e) { loop(); }
    } else {
      loop();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
