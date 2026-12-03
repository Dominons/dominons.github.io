/* 04-config-router.js - configuracion, i18n, planes (extraido verbatim de originalindex.html) */
    // =========================================================
    // --- CONFIGURATION & VIEW ROUTER ---
    // =========================================================
    // =========================================================
    (function() {
      window.currentLang = localStorage.getItem('danifu_lang') || 'es';
      const I18N = {
        es: {
          plans: 'PLANES',
          plansTitle: 'Planes de membresia',
          notepad: 'Bloc de Notas - Nota ',
          chart: 'TradingView',
          calculator: 'Calculadora',
          pomodoro: 'Pomodoro',
          start: 'INICIAR',
          projects: 'Proyectos',
          qHint: 'SCROLL: ZOOM | DRAG: PAN | CLICK: NUEVO BLOQUE | CLIC DERECHO: ARCHIVO',
          exportNote: 'Export',
          importNote: 'Import',
          },
        en: {
          plans: 'PLANS',
          plansTitle: 'Membership plans',
          notepad: 'Notepad - Note ',
          chart: 'TradingView',
          calculator: 'Calculator',
          pomodoro: 'Pomodoro',
          start: 'START',
          projects: 'Projects',
          qHint: 'SCROLL: ZOOM | DRAG: PAN | CLICK: NEW BLOCK | RIGHT-CLICK: FILE',
          exportNote: 'Export',
          importNote: 'Import'
        }
      };

      function qs(sel) { return document.querySelector(sel); }
      function setText(sel, text) { const el = qs(sel); if (el) el.textContent = text; }

      window.showPlanPopup = function(message) {
        const popup = document.getElementById('miniPlanPopup');
        if (!popup) return alert(message);
        popup.textContent = message;
        popup.classList.add('open');
        clearTimeout(window._planPopupTimer);
        window._planPopupTimer = setTimeout(function() { popup.classList.remove('open'); }, 2600);
      };

      window.applyGlobalStaticLanguage = function() {
        const L = I18N[window.currentLang] || I18N.es;
        const planBtn = document.getElementById('openPlansBtn');
        if (planBtn) planBtn.innerHTML = '<i class="fa-solid fa-gem"></i> ' + L.plans;
        setText('#plansTitle', L.plansTitle);
        setText('#main-dashboard-view .chart-header h2', L.chart);
        const title = document.getElementById('notepad-title');
        if (title) title.textContent = L.notepad + (window.activeTab || '1');
        setText('#main-dashboard-view .calculator-panel h2', L.calculator);
        setText('#main-dashboard-view .pomodoro-panel h2', L.pomodoro);
        setText('#start-btn', L.start);
        setText('#quantis-sidebar-header span', L.projects);
        setText('#q-zoom-hint', L.qHint);
        const exportNote = document.getElementById('exportNoteBtn');
        const importNote = document.getElementById('importNoteBtn');
        if (exportNote) exportNote.innerHTML = '<i class="fa-solid fa-file-export"></i> ' + L.exportNote;
        if (importNote) importNote.innerHTML = '<i class="fa-solid fa-file-import"></i> ' + L.importNote;
        document.querySelectorAll('#dominonLangToggle,#quantisLangToggle').forEach(function(toggle) {
          toggle.textContent = window.currentLang.toUpperCase();
        });
      };

      window.setGlobalLanguage = function(lang, source) {
        window.currentLang = lang === 'en' ? 'en' : 'es';
        localStorage.setItem('danifu_lang', window.currentLang);
        window.applyGlobalStaticLanguage();
        if (source !== 'deep-flow' && typeof window.deepFlowSetLanguage === 'function') {
          window.deepFlowSetLanguage(window.currentLang);
        }
      };

      function closeConfigDropdowns(exceptId) {
        ['dominon-config-dropdown', 'quantis-config-dropdown'].forEach(function(id) {
          if (id !== exceptId) document.getElementById(id)?.classList.remove('open');
        });
      }

      function toggleConfig(dropdownId, e) {
        e.stopPropagation();
        closeConfigDropdowns(dropdownId);
        document.getElementById(dropdownId)?.classList.toggle('open');
      }

      document.addEventListener('DOMContentLoaded', function() {
        var animationToggle = document.getElementById('animToggleBtn');
        var animationsEnabled = localStorage.getItem('danifu_anim_enabled') !== 'false';
        document.documentElement.classList.toggle('anim-on', animationsEnabled);
        document.documentElement.classList.toggle('anim-off', !animationsEnabled);
        if (animationToggle) {
          animationToggle.innerHTML = animationsEnabled
            ? '<i class="fa-solid fa-wand-magic-sparkles"></i> Animaciones: ON'
            : '<i class="fa-solid fa-wand-magic-sparkles"></i> Animaciones: OFF';
          animationToggle.addEventListener('click', function() {
            animationsEnabled = !animationsEnabled;
            localStorage.setItem('danifu_anim_enabled', String(animationsEnabled));
            document.documentElement.classList.toggle('anim-on', animationsEnabled);
            document.documentElement.classList.toggle('anim-off', !animationsEnabled);
            animationToggle.innerHTML = animationsEnabled
              ? '<i class="fa-solid fa-wand-magic-sparkles"></i> Animaciones: ON'
              : '<i class="fa-solid fa-wand-magic-sparkles"></i> Animaciones: OFF';
          });
        }
        document.getElementById('dominonConfigBtn')?.addEventListener('click', function(e) {
          toggleConfig('dominon-config-dropdown', e);
        });
        document.getElementById('quantisConfigBtn')?.addEventListener('click', function(e) {
          toggleConfig('quantis-config-dropdown', e);
        });
        document.getElementById('dominonLangToggle')?.addEventListener('click', function() {
          window.setGlobalLanguage(window.currentLang === 'en' ? 'es' : 'en');
        });
        document.getElementById('quantisLangToggle')?.addEventListener('click', function() {
          window.setGlobalLanguage(window.currentLang === 'en' ? 'es' : 'en');
        });
        document.getElementById('openPlansBtn')?.addEventListener('click', function() {
          document.getElementById('plansModal')?.classList.add('open');
        });
        document.getElementById('closePlansBtn')?.addEventListener('click', function() {
          document.getElementById('plansModal')?.classList.remove('open');
        });
        document.getElementById('plansModal')?.addEventListener('click', function(e) {
          if (e.target.id === 'plansModal') e.currentTarget.classList.remove('open');
        });
        document.querySelectorAll('.plan-option').forEach(function(btn) {
          btn.addEventListener('click', function() {
            document.getElementById('planContactCard')?.classList.add('open');
          });
        });
        document.addEventListener('click', function(e) {
          if (!e.target.closest('#dominon-config-dropdown,#quantis-config-dropdown,#dominonConfigBtn,#quantisConfigBtn')) {
            closeConfigDropdowns();
          }
        });
        window.applyGlobalStaticLanguage();
      });
    })();
