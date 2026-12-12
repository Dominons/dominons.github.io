/* 01-firebase.js - modulo Firebase (extraido verbatim de originalindex.html) */
    import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js";
    import { getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";
    import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-analytics.js";
    import { getFirestore, doc, setDoc, getDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
    import { getDatabase, ref, set, onValue } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-database.js";
    import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app-check.js";

    const firebaseConfig = {
      apiKey: "AIzaSyDOuLA7meYcSX7zpxHl6sA8eDGS21QD0CY",
      authDomain: "danifu777-4732c.firebaseapp.com",
      projectId: "danifu777-4732c",
      databaseURL: "https://danifu777-4732c-default-rtdb.firebaseio.com",
      storageBucket: "danifu777-4732c.firebasestorage.app",
      messagingSenderId: "171480985650",
      appId: "1:171480985650:web:4873bc5cc38d67d6c10c2b",
      measurementId: "G-SL032V9XGM"
    };

    const app = initializeApp(firebaseConfig);
    const analytics = getAnalytics(app);
    const auth = getAuth(app);
    const db = getFirestore(app);
    const rtdb = getDatabase(app);
    const provider = new GoogleAuthProvider();

    // --- Firebase App Check (reCAPTCHA Enterprise) ---
    const appCheck = initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider("6LfNfdItAAAAADL3xJz5rm-vlEqMqtggXnOoWXXJ"),
      isTokenAutoRefreshEnabled: true
    });

    // Exportar instancias de bases de datos y auth al contexto de window
    window.db = db;
    window.auth = auth;
    window.rtdb = rtdb;

    // =========================================================
    // --- QUANTIS FIREBACKUP (guardado en la nube) ---
    // =========================================================
    function qFirebaseRef() {
      if (!auth || !auth.currentUser) return null;
      return doc(db, "users", auth.currentUser.uid, "quantis", "workspace");
    }
    window.qSaveToFirebase = async function() {
      // Quantis a la nube solo en plan Premium (igual que el notepad)
      if (!window.isPremiumPlan()) return;
      var ref = qFirebaseRef();
      if (!ref) return;
      if (!window.QS) return;
      window.showCloudLoader('quantisSaveLoader');
      try {
        await setDoc(ref, {
          projects: window.QS.projects,
          canvasData: window.QS.canvasData,
          drawings: window.QS.drawings,
          activeProj: window.QS.activeProj,
          activePage: window.QS.activePage,
          savedAt: Date.now()
        }, { merge: true });
      } catch (error) {
        console.warn("Error guardando Quantis en Firebase:", error);
      } finally {
        window.hideCloudLoader('quantisSaveLoader');
      }
    };
    window.qLoadFromFirebase = async function() {
      // Quantis desde la nube solo en plan Premium (igual que el notepad)
      if (!window.isPremiumPlan()) return;
      var ref = qFirebaseRef();
      if (!ref || !window.QS) return;
      try {
        var snap = await getDoc(ref);
        if (!snap.exists()) return;
        var data = snap.data();
        if (!data || !data.savedAt) return;
        var localRaw = localStorage.getItem(storageKeyForUser('quantis_local_data_'));
        var localAt = 0;
        try {
          if (localRaw) {
            var localData = JSON.parse(localRaw);
            localAt = localData.savedAt || 0;
          }
        } catch (e) {}
        if (data.savedAt > localAt) {
          if (Array.isArray(data.projects) && data.projects.length) window.QS.projects = data.projects;
          if (data.canvasData && typeof data.canvasData === 'object') window.QS.canvasData = data.canvasData;
          if (data.drawings && typeof data.drawings === 'object') window.QS.drawings = data.drawings;
          window.QS.activeProj = Number.isInteger(data.activeProj) ? data.activeProj : 0;
          window.QS.activePage = Number.isInteger(data.activePage) ? data.activePage : 0;
          localStorage.setItem(storageKeyForUser('quantis_local_data_'), JSON.stringify({
            uid: auth.currentUser ? auth.currentUser.uid : 'guest',
            projects: window.QS.projects,
            canvasData: window.QS.canvasData,
            drawings: window.QS.drawings,
            activeProj: window.QS.activeProj,
            activePage: window.QS.activePage,
            savedAt: data.savedAt
          }));
          if (typeof window.qReloadWorkspace === 'function') {
            window.qReloadWorkspace();
          } else if (typeof qLoadPage === 'function') {
            qLoadPage(window.QS.activeProj, window.QS.activePage, true);
          }
        }
      } catch (error) {
        console.warn("Error cargando Quantis desde Firebase:", error);
      }
    };
    window.saveKanbanCloud = async function(projects) {
      if (!window.isPremiumPlan() || !auth.currentUser) return;
      var uid = auth.currentUser.uid;
      try {
        await setDoc(doc(db, "users", uid, "kanban", "board"),
          { projects: projects, savedAt: Date.now() }, { merge: true });
        if (typeof window.kanbanClearCloudDirty === 'function') window.kanbanClearCloudDirty(uid);
      } catch (error) { console.warn("Error guardando Kanban en Firebase:", error); }
    };
    window.loadKanbanCloud = async function() {
      if (!window.isPremiumPlan() || !auth.currentUser || !window.setKanbanProjects) return;
      var uid = auth.currentUser.uid;
      try {
        // No pisar cambios locales que todavía no se subieron a la nube.
        if (typeof window.kanbanIsCloudDirty === 'function' && window.kanbanIsCloudDirty(uid)) return;
        var snap = await getDoc(doc(db, "users", uid, "kanban", "board"));
        if (!auth.currentUser || auth.currentUser.uid !== uid) return;
        if (typeof window.kanbanIsCloudDirty === 'function' && window.kanbanIsCloudDirty(uid)) return;
        if (!snap.exists() || !Array.isArray(snap.data().projects)) return;
        var cloudSavedAt = Number(snap.data().savedAt) || 0;
        var localSavedAt = typeof window.getKanbanLocalSavedAt === 'function' ? window.getKanbanLocalSavedAt() : 0;
        if (localSavedAt > cloudSavedAt) return;
        window.setKanbanProjects(snap.data().projects, false, cloudSavedAt);
      } catch (error) { console.warn("Error cargando Kanban desde Firebase:", error); }
    };
    let unsubscribeKanbanCloud = null;
    let kanbanCloudOwner = null;
    function watchKanbanCloud(uid) {
      if (!window.isPremiumPlan() || !auth.currentUser || auth.currentUser.uid !== uid || !window.setKanbanProjects) return;
      if (kanbanCloudOwner === uid && unsubscribeKanbanCloud) return;
      if (unsubscribeKanbanCloud) unsubscribeKanbanCloud();
      kanbanCloudOwner = uid;
      unsubscribeKanbanCloud = onSnapshot(doc(db, "users", uid, "kanban", "board"), function(snap) {
        if (!auth.currentUser || auth.currentUser.uid !== uid || !snap.exists()) return;
        if (typeof window.kanbanIsCloudDirty === 'function' && window.kanbanIsCloudDirty(uid)) return;
        const data = snap.data();
        if (!Array.isArray(data.projects)) return;
        const cloudSavedAt = Number(data.savedAt) || 0;
        window.setKanbanProjects(data.projects, false, cloudSavedAt);
      }, function(error) {
        console.warn("Error sincronizando Kanban desde Firebase:", error);
      });
    }
    function stopKanbanCloudWatch() {
      if (unsubscribeKanbanCloud) unsubscribeKanbanCloud();
      unsubscribeKanbanCloud = null;
      kanbanCloudOwner = null;
    }

    // =========================================================
    // --- GLOBAL MEMBERSHIP PLANS & DATA PERSISTENCE ---
    // =========================================================
    const PLAN_LIMITS = {
      normal: { maxNotepadPages: 10, maxKanbanProjects: 10, maxGeminiChats: 10, maxQuantisProjects: 5, maxQuantisPagesPerProj: 10, hasBrush: true, hasLocalBackup: true, saveNotepad: 'local', quantisSize: 8000 },
      premium: { maxNotepadPages: 10, maxKanbanProjects: 10, maxGeminiChats: 10, maxQuantisProjects: 5, maxQuantisPagesPerProj: 10, hasBrush: true, hasLocalBackup: true, saveNotepad: 'cloud', quantisSize: 8000 }
    };
    window.PLAN_LIMITS = PLAN_LIMITS;
    window.userPlan = 'normal';
    window.isMembershipPlanReady = false;
    window.getPlanLimits = function() {
      return PLAN_LIMITS[window.userPlan] || PLAN_LIMITS.normal;
    };
    window.maxPages = window.getPlanLimits().maxNotepadPages;
    function storageKeyForUser(base) {
      return base + (window.auth && window.auth.currentUser ? window.auth.currentUser.uid : 'guest');
    }
    window.storageKeyForUser = storageKeyForUser;
    window.isPremiumPlan = function() {
      return window.getPlanLimits ? window.getPlanLimits().saveNotepad === 'cloud' : false;
    };
    window.canUseLocalBackup = function() {
      return !!(window.getPlanLimits && window.getPlanLimits().hasLocalBackup);
    };

    // --- Loader de guardado en la nube (Premium) ---
    window._cloudLoaderCount = {};
    window.showCloudLoader = function(id) {
      var el = document.getElementById(id);
      if (el) el.classList.add('visible');
      window._cloudLoaderCount[id] = (window._cloudLoaderCount[id] || 0) + 1;
    };
    window.hideCloudLoader = function(id) {
      window._cloudLoaderCount[id] = Math.max(0, (window._cloudLoaderCount[id] || 0) - 1);
      if (window._cloudLoaderCount[id] > 0) return;
      var el = document.getElementById(id);
      if (el) el.classList.remove('visible');
    };
    window.pulseCloudLoader = function(id) {
      if (!window.isPremiumPlan()) return;
      window.showCloudLoader(id);
      setTimeout(function() {
        window.hideCloudLoader(id);
      }, 900);
    };
    // --- Gemini chats: cloud sync (solo Premium) ---
    window.saveGeminiCloud = async function(chats) {
      if (!window.isPremiumPlan() || !auth.currentUser) return;
      try {
        await setDoc(doc(db, "users", auth.currentUser.uid, "gemini", "chats"),
          { chats: chats, savedAt: Date.now() }, { merge: true });
      } catch (e) { console.warn("Error guardando chats de Gemini en Firebase:", e); }
    };
    window.loadGeminiCloud = async function() {
      if (!window.isPremiumPlan() || !auth.currentUser) return;
      try {
        var snap = await getDoc(doc(db, "users", auth.currentUser.uid, "gemini", "chats"));
        if (!snap.exists()) return;
        var data = snap.data();
        if (!data || !data.chats) return;
        localStorage.setItem(storageKeyForUser('gemini_chats_history_'), JSON.stringify(data.chats));
      if (typeof window.initGeminiAssistant === 'function') window.initGeminiAssistant();
      if (window.isPremiumPlan && window.isPremiumPlan() && window.loadGeminiCloud) window.loadGeminiCloud();
      } catch (e) { console.warn("Error cargando chats de Gemini desde Firebase:", e); }
    };
    window.createdPagesCount = parseInt(localStorage.getItem(storageKeyForUser('danifu_pages_count_')), 10) || 3;

    async function detectUserPlan(user) {
      if (!user) return 'normal';
      try {
        const userDocRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(userDocRef);
        const plan = docSnap.exists() ? docSnap.data().plan : '';
        return PLAN_LIMITS[plan] ? plan : 'normal';
      } catch (error) {
        console.error("Error al obtener el plan del usuario de Firestore:", error);
        return 'normal';
      }
    }

    window.applyMembershipPlan = function(plan) {
      window.userPlan = PLAN_LIMITS[plan] ? plan : 'normal';
      window.isMembershipPlanReady = true;
      window.maxPages = window.getPlanLimits().maxNotepadPages;
      window.activeTab = localStorage.getItem(storageKeyForUser('danifu_active_tab_')) || "1";
      var storedCount = parseInt(localStorage.getItem(storageKeyForUser('danifu_pages_count_')), 10);
      if (!storedCount) storedCount = 3;
      window.createdPagesCount = Math.min(Math.max(1, storedCount), window.maxPages);
      localStorage.setItem(storageKeyForUser('danifu_pages_count_'), window.createdPagesCount);
      if (parseInt(window.activeTab, 10) > window.maxPages) {
        window.activeTab = "1";
        localStorage.setItem(storageKeyForUser('danifu_active_tab_'), window.activeTab);
      }
      const actions = document.getElementById('notepadActions');
      if (actions) actions.style.display = window.canUseLocalBackup() ? 'flex' : 'none';
      
      // Update premium badge visibility
      var isPremium = window.isPremiumPlan && window.isPremiumPlan();
      ['premium-badge', 'kanban-premium-badge', 'quantis-premium-badge'].forEach(function(id) {
        var el = document.getElementById(id);
        if (el) {
          if (isPremium) el.classList.remove('hidden');
          else el.classList.add('hidden');
        }
      });

      if (typeof window.initGeminiAssistant === 'function') window.initGeminiAssistant();
      if (typeof window.renderTabs === 'function') window.renderTabs();
      if (typeof window.qApplyPlanLimits === 'function') window.qApplyPlanLimits();
      if (typeof window.qUpdateDrawingControls === 'function') window.qUpdateDrawingControls();
      if (typeof window.initKanbanForUser === 'function') window.initKanbanForUser();
    };

    // =========================================================
    // --- FIREBASE AUTH & PLAN DETECTION ---
    // =========================================================
    onAuthStateChanged(auth, async (user) => {
      if (!user) {
        stopKanbanCloudWatch();
        if (unsubscribeNotepadCloud) unsubscribeNotepadCloud();
        unsubscribeNotepadCloud = null;
        notepadCloudOwner = null;
      }
      try { if (window.perfApplyToggles) window.perfApplyToggles(); } catch (e) {}
      if (user) {
        document.getElementById('loginScreen').classList.add('hidden');
        document.getElementById('mainApp').classList.remove('hidden');
        document.getElementById('userName').textContent = user.displayName;
        document.getElementById('userAvatar').src = user.photoURL;

        window.applyMembershipPlan(await detectUserPlan(user));
        // Recarga el workspace de Quantis con el UID real del usuario:
        // en la carga inicial qInit() corre antes de que Firebase resuelva la
        // sesión, así que aquí se asegura que cada usuario vea su propio proyecto.
        window.qReloadWorkspace?.();
        await new Promise(function(resolve) { setTimeout(resolve, CLOUD_AUTOSAVE_DELAY_MS); });
        await syncLocalDataOnLogin();
        await loadNotepadMetadataFromCloud();
        if (typeof window.switchTab === 'function') {
          window.switchTab(window.activeTab, { skipSave: true });
        } else {
          window.loadNote(window.activeTab);
        }
        watchNotepadCloud(window.activeTab);
        watchKanbanCloud(user.uid);
        window.qLoadFromFirebase?.();

      } else {
        window.applyMembershipPlan('normal');
        document.getElementById('loginScreen').classList.remove('hidden');
        document.getElementById('mainApp').classList.add('hidden');
      }
    });

    document.getElementById('googleSignInBtn').onclick = () => {
      signInWithPopup(auth, provider).catch(function(error) {
        var code = error && error.code ? error.code : '';
        // El usuario cerró el popup o ya había otra solicitud en curso: no mostrar error.
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
        console.warn('Error al iniciar sesión con Google:', error);
        var message = 'No se pudo iniciar sesión con Google' + (code ? ' (' + code + ')' : '') + '. Inténtalo de nuevo.';
        if (typeof window.showPlanPopup === 'function') window.showPlanPopup(message);
        else alert(message);
      });
    };
    document.getElementById('logoutBtn').onclick = async () => {
      await flushDirtyNotesToCloud();
      await signOut(auth);
      window.location.reload();
    };

    // =========================================================
    // --- NOTEPAD CONTROLLER (LOCAL & CLOUD) ---
    // =========================================================
    window.activeTab = localStorage.getItem(storageKeyForUser('danifu_active_tab_')) || "1";

    if (parseInt(window.activeTab, 10) > window.maxPages) {
        window.activeTab = "1";
        localStorage.setItem(storageKeyForUser('danifu_active_tab_'), window.activeTab);
    }
    
    let cloudSaveTimeout;
    const CLOUD_AUTOSAVE_DELAY_MS = 5000;
    const dirtyNoteTabs = new Set();
    let isNotepadHydrated = false;
    let unsubscribeNotepadCloud = null;
    let notepadCloudOwner = null;

    function watchNotepadCloud(tabNum) {
      if (!window.isPremiumPlan() || !auth.currentUser) return;
      const uid = auth.currentUser.uid;
      const tab = String(tabNum || window.activeTab || '1');
      const ownerAndTab = uid + ':' + tab;
      if (notepadCloudOwner === ownerAndTab && unsubscribeNotepadCloud) return;
      if (unsubscribeNotepadCloud) unsubscribeNotepadCloud();
      notepadCloudOwner = ownerAndTab;
      unsubscribeNotepadCloud = onSnapshot(doc(db, "users", uid, "notas", "pagina-" + tab), function(snap) {
        if (!auth.currentUser || auth.currentUser.uid !== uid || String(window.activeTab) !== tab || dirtyNoteTabs.has(tab)) return;
        if (!snap.exists()) return;
        const content = typeof snap.data().content === 'string' ? snap.data().content : '';
        const textarea = document.getElementById('notepad');
        if (!textarea || textarea.value === content) return;
        textarea.value = content;
        saveNoteToCache(tab, content);
      }, function(error) {
        console.error("Error sincronizando nota desde la nube:", error);
      });
    }

    function localCloudDirtyKey() {
      return 'dominon_cloud_dirty_' + (auth.currentUser ? auth.currentUser.uid : 'guest');
    }

    function noteCacheKey(tabNum) {
      return storageKeyForUser('notepad_page_') + '_' + String(tabNum);
    }

    function updateNotepadHeader(tabNum) {
      const targetTab = String(tabNum || window.activeTab || '1');
      const notepadTitle = document.getElementById('notepad-title');
      if (notepadTitle) {
        notepadTitle.innerText = (window.currentLang === 'en' ? "Notepad - Note " : "Bloc de Notas - Nota ") + targetTab;
      }
      document.querySelectorAll('.tab-btn').forEach(function(btn) { btn.classList.remove('active'); });
      const activeBtn = document.getElementById('btn-tab-' + targetTab);
      if (activeBtn) activeBtn.classList.add('active');
    }

    function saveNoteToCache(tabNum, content) {
      const targetTab = String(tabNum || window.activeTab || '1');
      try {
        localStorage.setItem(noteCacheKey(targetTab), content);
      } catch (e) {
        console.warn("No se pudo guardar la nota en cache local:", e);
      }
    }

    async function flushDirtyNotesToCloud() {
      clearTimeout(cloudSaveTimeout);
      if (!window.isPremiumPlan() || !window.auth || !window.auth.currentUser) return;
      if (dirtyNoteTabs.size === 0) return;

      const tabsToSync = Array.from(dirtyNoteTabs);
      window.showCloudLoader('notepadSaveLoader');
      try {
        await Promise.all(tabsToSync.map(async function(tab) {
          const content = localStorage.getItem(noteCacheKey(tab)) || "";
          const userDocRef = doc(window.db, "users", window.auth.currentUser.uid, "notas", "pagina-" + tab);
          await setDoc(userDocRef, { content: content, updatedAt: Date.now() }, { merge: true });
          if ((localStorage.getItem(noteCacheKey(tab)) || "") === content) {
            dirtyNoteTabs.delete(tab);
          }
        }));
        await setDoc(doc(window.db, "users", window.auth.currentUser.uid, "notas", "metadata"),
          { createdPagesCount: window.createdPagesCount, activeTab: window.activeTab, updatedAt: Date.now() }, { merge: true });
        if (dirtyNoteTabs.size === 0) localStorage.removeItem(localCloudDirtyKey());
      } catch (error) {
        console.error("Error guardando notas en la nube:", error);
      } finally {
        window.hideCloudLoader('notepadSaveLoader');
      }
    }

    function scheduleCloudNoteSync() {
      if (!window.isPremiumPlan() || !window.auth || !window.auth.currentUser) return;
      localStorage.setItem(localCloudDirtyKey(), '1');
      clearTimeout(cloudSaveTimeout);
      cloudSaveTimeout = setTimeout(function() {
        flushDirtyNotesToCloud();
      }, CLOUD_AUTOSAVE_DELAY_MS);
    }
    window.scheduleCloudSync = scheduleCloudNoteSync;

    window.loadNote = async function(tabNum) {
      const notepadEl = document.getElementById('notepad');
      if (!notepadEl) return;
      const targetTab = String(tabNum || window.activeTab || '1');

      const cached = localStorage.getItem(noteCacheKey(targetTab));
      notepadEl.value = cached !== null ? cached : "";
      isNotepadHydrated = true;

      if (!window.isPremiumPlan() || !window.auth || !window.auth.currentUser) {
        return;
      }
      if (dirtyNoteTabs.has(targetTab)) {
        return;
      }

      try {
        const userDocRef = doc(window.db, "users", window.auth.currentUser.uid, "notas", "pagina-" + targetTab);
        const docSnap = await getDoc(userDocRef);
        if (String(window.activeTab) !== targetTab || dirtyNoteTabs.has(targetTab)) return;
        if (docSnap.exists()) {
          const cloudContent = docSnap.data().content || "";
          if (cloudContent !== notepadEl.value) {
            notepadEl.value = cloudContent;
            saveNoteToCache(targetTab, cloudContent);
          }
        } else if (cached !== null && cached !== "") {
          dirtyNoteTabs.add(targetTab);
          await flushDirtyNotesToCloud();
        }
      } catch (error) {
        console.error("Error cargando nota desde la nube:", error);
      }
    };

    async function loadNotepadMetadataFromCloud() {
      if (!window.isPremiumPlan() || !window.auth || !window.auth.currentUser) return;
      try {
        const metadataRef = doc(window.db, "users", window.auth.currentUser.uid, "notas", "metadata");
        const metadataSnap = await getDoc(metadataRef);
        if (!metadataSnap.exists()) return;
        const data = metadataSnap.data();
        const count = parseInt(data.createdPagesCount, 10);
        if (!Number.isInteger(count) || count < 1) return;
        window.createdPagesCount = Math.min(count, window.maxPages);
        localStorage.setItem(storageKeyForUser('danifu_pages_count_'), window.createdPagesCount);
        const active = parseInt(data.activeTab, 10);
        if (Number.isInteger(active) && active >= 1 && active <= window.createdPagesCount) {
          window.activeTab = String(active);
          localStorage.setItem(storageKeyForUser('danifu_active_tab_'), window.activeTab);
        }
        window.renderTabs();
        updateNotepadHeader(window.activeTab);
      } catch (error) {
        console.error("Error cargando configuración del bloc de notas desde la nube:", error);
      }
    }

    async function uploadLocalDataToCloud() {
      if (!window.isPremiumPlan() || !auth.currentUser) return;
      const uid = auth.currentUser.uid;

      // --- Leer primero lo que hay en la nube (regla igual que Quantis) ---
      const cloudNotesMetaSnap = await getDoc(doc(db, "users", uid, "notas", "metadata")).catch(() => null);
      const cloudKanbanSnap = await getDoc(doc(db, "users", uid, "kanban", "board")).catch(() => null);
      const cloudQuantisSnap = await getDoc(doc(db, "users", uid, "quantis", "workspace")).catch(() => null);

      const cloudNotesAt = cloudNotesMetaSnap && cloudNotesMetaSnap.exists() ? Number(cloudNotesMetaSnap.data().updatedAt || 0) : 0;
      const cloudKanbanAt = cloudKanbanSnap && cloudKanbanSnap.exists() ? Number(cloudKanbanSnap.data().savedAt || 0) : 0;
      const cloudQuantisAt = cloudQuantisSnap && cloudQuantisSnap.exists() ? Number(cloudQuantisSnap.data().savedAt || 0) : 0;

      let hasLocalData = false;
      const notePages = {};
      for (let i = 1; i <= window.maxPages; i++) {
        const value = localStorage.getItem('notepad_page_' + uid + '_' + i);
        if (value !== null && value !== '') {
          notePages[i] = value;
          hasLocalData = true;
        }
      }
      const kanbanRaw = localStorage.getItem('dominon_kanban_projects_' + uid);
      let kanbanProjects = [];
      try {
        kanbanProjects = JSON.parse(kanbanRaw || '[]');
        if (Array.isArray(kanbanProjects) && kanbanProjects.length) hasLocalData = true;
      } catch (error) { kanbanProjects = []; }
      const localKanbanAt = typeof window.getKanbanLocalSavedAt === 'function' ? window.getKanbanLocalSavedAt() : 0;
      let quantisData = null;
      try {
        quantisData = JSON.parse(localStorage.getItem('quantis_local_data_' + uid) || 'null');
        if (quantisData && (quantisData.projects?.length || Object.keys(quantisData.canvasData || {}).length > 3 ||
            Object.keys(quantisData.drawings || {}).length)) hasLocalData = true;
      } catch (error) { quantisData = null; }
      const localQuantisAt = quantisData && typeof quantisData.savedAt === 'number' ? quantisData.savedAt : 0;
      if (!hasLocalData) return false;

      try {
        // Notas: subir solo si la nube no tiene metadata o hay contenido local y es más nuevo
        const hasAnyNoteContent = Object.values(notePages).some(function(v) { return v && v.length > 0; });
        const notesNewer = !cloudNotesMetaSnap || !cloudNotesMetaSnap.exists() || (hasAnyNoteContent && Date.now() > cloudNotesAt);
        if (notesNewer) {
          await Promise.all(Array.from({ length: window.maxPages }, function(_, index) {
            const page = String(index + 1);
            return setDoc(doc(db, "users", uid, "notas", "pagina-" + page),
              { content: notePages[page] || "", updatedAt: Date.now() }, { merge: true });
          }));
          await setDoc(doc(db, "users", uid, "notas", "metadata"), {
            createdPagesCount: window.createdPagesCount,
            activeTab: window.activeTab,
            updatedAt: Date.now()
          }, { merge: true });
        }

        // Kanban: subir solo si local es más nuevo que la nube
        const kanbanNewer = !cloudKanbanSnap || !cloudKanbanSnap.exists() || localKanbanAt > cloudKanbanAt;
        if (kanbanNewer) {
          await setDoc(doc(db, "users", uid, "kanban", "board"),
            { projects: kanbanProjects, savedAt: Date.now() }, { merge: true });
          if (typeof window.kanbanClearCloudDirty === 'function') window.kanbanClearCloudDirty(uid);
          if (auth.currentUser && auth.currentUser.uid === uid && typeof window.setKanbanProjects === 'function') {
            window.setKanbanProjects(kanbanProjects, false);
          }
        }

        // Quantis: subir solo si local es más nuevo que la nube
        const quantisNewer = !cloudQuantisSnap || !cloudQuantisSnap.exists() || localQuantisAt > cloudQuantisAt;
        if (quantisNewer) {
          const workspace = quantisData || window.QS || {};
          await setDoc(doc(db, "users", uid, "quantis", "workspace"), {
            projects: workspace.projects || [],
            canvasData: workspace.canvasData || {},
            drawings: workspace.drawings || {},
            activeProj: workspace.activeProj || 0,
            activePage: workspace.activePage || 0,
            savedAt: Date.now()
          }, { merge: true });
        }

        if (notesNewer || kanbanNewer || quantisNewer) {
          window.loadNote(window.activeTab);
          localStorage.removeItem(localCloudDirtyKey());
          return true;
        }
        return false;
      } catch (error) {
        console.error("Error subiendo los datos locales iniciales:", error);
        return false;
      }
    }

    async function syncLocalDataOnLogin() {
      if (!window.isPremiumPlan() || !auth.currentUser) return;
      const uid = auth.currentUser.uid;
      const dirty = localStorage.getItem(localCloudDirtyKey()) === '1';
      if (dirty) {
        // No subir ciegamente: primero verificar si la nube ya tiene datos.
        // Si el localStorage de este dispositivo está vacío, no debemos pisar la nube.
        try {
          const cloudDocs = await Promise.all([
            getDoc(doc(db, "users", uid, "notas", "pagina-1")),
            getDoc(doc(db, "users", uid, "kanban", "board")),
            getDoc(doc(db, "users", uid, "quantis", "workspace"))
          ]);
          const cloudHasData = cloudDocs.some(function(snapshot) { return snapshot.exists(); });
          if (!cloudHasData) {
            await uploadLocalDataToCloud();
          } else {
            localStorage.removeItem(localCloudDirtyKey());
          }
        } catch (error) {
          console.error("Error comprobando datos cloud al iniciar sesión:", error);
        }
        return;
      }
      try {
        const cloudDocs = await Promise.all([
          getDoc(doc(db, "users", uid, "notas", "pagina-1")),
          getDoc(doc(db, "users", uid, "kanban", "board")),
          getDoc(doc(db, "users", uid, "quantis", "workspace"))
        ]);
        const cloudHasData = cloudDocs.some(function(snapshot) { return snapshot.exists(); });
        if (!cloudHasData) await uploadLocalDataToCloud();
      } catch (error) {
        console.error("Error comprobando datos cloud al iniciar sesión:", error);
      }
    }

    window.saveCurrentNote = async function(options) {
      const notepadEl = document.getElementById('notepad');
      if (!notepadEl || !isNotepadHydrated) return;
      const targetTab = String((options && options.tabNum) || window.activeTab || '1');
      const content = (options && typeof options.content === 'string') ? options.content : notepadEl.value;

      saveNoteToCache(targetTab, content);

      if (window.isPremiumPlan() && window.auth && window.auth.currentUser) {
        dirtyNoteTabs.add(targetTab);
        scheduleCloudNoteSync();
      }
    };

    const notepadEl = document.getElementById('notepad');
    if (notepadEl) {
      notepadEl.addEventListener('input', function() {
        const currentTab = String(window.activeTab || '1');
        isNotepadHydrated = true;
        saveNoteToCache(currentTab, notepadEl.value);
        if (window.isPremiumPlan() && window.auth && window.auth.currentUser) {
          dirtyNoteTabs.add(currentTab);
          scheduleCloudNoteSync();
        }
      });
    }

    function flushNotepadOnExit() {
      const notepadEl = document.getElementById('notepad');
      if (notepadEl && isNotepadHydrated) {
        const currentTab = String(window.activeTab || '1');
        saveNoteToCache(currentTab, notepadEl.value);
        if (window.isPremiumPlan() && window.auth && window.auth.currentUser) {
          dirtyNoteTabs.add(currentTab);
        }
      }
      if (dirtyNoteTabs.size > 0 && window.isPremiumPlan() && window.auth && window.auth.currentUser) {
        flushDirtyNotesToCloud();
      }
    }

    window.addEventListener('pagehide', flushNotepadOnExit);
    window.addEventListener('beforeunload', flushNotepadOnExit);
    document.addEventListener('visibilitychange', function() {
      if (document.visibilityState === 'hidden') {
        flushNotepadOnExit();
      }
    });

    window.renderTabs = function() {
      const tabsContainer = document.getElementById('notepad-tabs');
      if (!tabsContainer) return;
      
      tabsContainer.innerHTML = '';

      for (let i = 1; i <= window.createdPagesCount; i++) {
        const btn = document.createElement('button');
        btn.className = 'tab-btn' + (String(i) === window.activeTab ? ' active' : '');
        btn.id = 'btn-tab-' + i;
        btn.textContent = 'Nota ' + i;
        btn.onclick = function() { window.switchTab(i); };
        tabsContainer.appendChild(btn);
      }

      if (window.createdPagesCount < window.maxPages) {
        const plusBtn = document.createElement('button');
        plusBtn.className = 'tab-btn';
        plusBtn.id = 'btn-add-tab';
        plusBtn.innerHTML = '<i class="fa-solid fa-plus"></i>';
        plusBtn.style.background = '#1F1F1F';
        plusBtn.style.borderColor = 'var(--color-highlight)';
        plusBtn.style.color = 'var(--color-highlight)';
        plusBtn.style.padding = '4px 12px';

        plusBtn.onclick = function() {
          if (window.createdPagesCount >= window.maxPages) {
            alert('Límite de páginas alcanzado para tu plan actual.');
          } else {
            window.createdPagesCount++;
            localStorage.setItem(storageKeyForUser('danifu_pages_count_'), window.createdPagesCount);
            window.switchTab(window.createdPagesCount);
            window.renderTabs();
          }
        };
        tabsContainer.appendChild(plusBtn);
      }
    };

    window.renderTabs();

    function notepadBackupAllowed() {
      return window.canUseLocalBackup && window.canUseLocalBackup();
    }

    window.exportNotepadBackup = function() {
      if (!notepadBackupAllowed()) {
        window.showPlanPopup('El respaldo del Bloc de Notas no está disponible en tu plan actual.');
        return;
      }
      const note = document.getElementById('notepad');
      if (note) saveNoteToCache(window.activeTab, note.value);
      const pages = {};
      for (let i = 1; i <= window.createdPagesCount; i++) {
        pages[i] = localStorage.getItem(noteCacheKey(i)) || '';
      }
      const blob = new Blob([JSON.stringify({
        type: 'dominon-notepad-backup',
        version: 1,
        createdPagesCount: window.createdPagesCount,
        activeTab: window.activeTab,
        pages: pages
      }, null, 2)], { type: 'application/json;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'dominon-notepad-backup.json';
      a.click();
      URL.revokeObjectURL(a.href);
    };

    window.importNotepadBackup = function(file) {
      if (!notepadBackupAllowed()) {
        window.showPlanPopup('El respaldo del Bloc de Notas no está disponible en tu plan actual.');
        return;
      }
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function(event) {
        try {
          const data = JSON.parse(event.target.result);
          if (!data || data.type !== 'dominon-notepad-backup' || !data.pages || typeof data.pages !== 'object') {
            throw new Error('Formato inválido');
          }
          const requestedCount = parseInt(data.createdPagesCount, 10) || Object.keys(data.pages).length || 1;
          const importedCount = Math.min(Math.max(1, requestedCount), window.maxPages);
          for (let i = 1; i <= importedCount; i++) {
            saveNoteToCache(i, typeof data.pages[i] === 'string' ? data.pages[i] : '');
            if (window.isPremiumPlan() && window.auth && window.auth.currentUser) {
              dirtyNoteTabs.add(String(i));
            }
          }
          if (dirtyNoteTabs.size > 0) scheduleCloudNoteSync();
          window.createdPagesCount = importedCount;
          window.activeTab = String(Math.min(importedCount, Math.max(1, parseInt(data.activeTab, 10) || 1)));
          localStorage.setItem(storageKeyForUser('danifu_pages_count_'), window.createdPagesCount);
          localStorage.setItem(storageKeyForUser('danifu_active_tab_'), window.activeTab);
          window.renderTabs();
          window.switchTab(window.activeTab, { skipSave: true });
          window.showPlanPopup('Bloc de Notas importado.');
        } catch (error) {
          window.showPlanPopup('Archivo del Bloc de Notas inválido.');
        }
      };
      reader.readAsText(file);
    };

    document.getElementById('exportNoteBtn')?.addEventListener('click', window.exportNotepadBackup);
    document.getElementById('importNoteBtn')?.addEventListener('click', function() {
      if (!notepadBackupAllowed()) return window.showPlanPopup('El respaldo del Bloc de Notas no está disponible en tu plan actual.');
      document.getElementById('importNoteInput')?.click();
    });
    document.getElementById('importNoteInput')?.addEventListener('change', function(e) {
      window.importNotepadBackup(e.target.files[0]);
      e.target.value = '';
    });

    window.switchTab = function(tabNum, options) {
      const prevTab = String(window.activeTab || '1');
      if (!(options && options.skipSave) && isNotepadHydrated) {
        const notepadEl = document.getElementById('notepad');
        if (notepadEl) {
          saveNoteToCache(prevTab, notepadEl.value);
        }
      }
      window.activeTab = String(tabNum);
      localStorage.setItem(storageKeyForUser('danifu_active_tab_'), window.activeTab);
      updateNotepadHeader(window.activeTab);
      window.loadNote(window.activeTab);
      watchNotepadCloud(window.activeTab);
    };
    window.maxPages = window.getPlanLimits ? window.getPlanLimits().maxNotepadPages : 3;

    // =========================================================
    // --- GEMINI AI ASSISTANT WITH TABS, CONTEXT & BUBBLES ---
    // =========================================================
    function getGeminiUserScope() {
      return window.auth && window.auth.currentUser ? window.auth.currentUser.uid : 'guest';
    }

    function readGeminiKeyStore() {
      try {
        return JSON.parse(localStorage.getItem('danifu_gemini_api_key') || '{}');
      } catch (error) {
        return {};
      }
    }

    // --- Cifrado local de la API Key (dependencia opcional de Gemini) ---
    async function loadGeminiCrypto() {
      return await import("./gemini-crypto.js");
    }

    async function writeGeminiKeyForUser(apiKey) {
      var store = readGeminiKeyStore();
      var scope = getGeminiUserScope();
      if (apiKey) {
        var crypto = await loadGeminiCrypto();
        var enc = await crypto.geminiEncryptText(apiKey.trim());
        if (!enc) { window.showPlanPopup('No se pudo cifrar la API Key en este navegador.'); return false; }
        store[scope] = enc;
      } else {
        delete store[scope];
      }
      localStorage.setItem('danifu_gemini_api_key', JSON.stringify(store));
      return true;
    }

    async function getGeminiKeyForUser() {
      var raw = readGeminiKeyStore()[getGeminiUserScope()] || '';
      if (!raw) return '';
      if (raw.indexOf('ENC0:') === 0 || raw.indexOf('ENC1:') === 0) {
        var crypto = await loadGeminiCrypto();
        return await crypto.geminiDecryptText(raw);
      }
      return raw; // formato legacy (texto plano) -> se re-cifra al volver a guardar
    }

    // =========================================================
    // --- GEMINI TAB SYSTEM ---
    // =========================================================
    var geminiActiveTab = 1;
    var geminiMaxTabs = 3;
    var geminiChatCount = 3;

    function geminiChatStorageKey() {
      var scope = getGeminiUserScope();
      return 'gemini_chats_history_' + scope;
    }
    function geminiChatNamesKey() {
      return 'gemini_chat_names_' + getGeminiUserScope();
    }
    function geminiChatCountKey() {
      return 'gemini_chat_count_' + getGeminiUserScope();
    }
    function geminiLoadNames() {
      try { return JSON.parse(localStorage.getItem(geminiChatNamesKey()) || '{}'); } catch(e){ return {}; }
    }
    function geminiSaveNames(names) {
      localStorage.setItem(geminiChatNamesKey(), JSON.stringify(names));
    }
    function geminiGetName(tab) {
      var names = geminiLoadNames();
      return names['chat_' + tab] || ('Chat ' + tab);
    }
    function geminiSetName(tab, name) {
      var names = geminiLoadNames();
      names['chat_' + tab] = name;
      geminiSaveNames(names);
    }

    function geminiLoadChats() {
      try {
        return JSON.parse(localStorage.getItem(geminiChatStorageKey()) || '{}');
      } catch (e) { return {}; }
    }

    function geminiSaveChats(chats) {
      localStorage.setItem(geminiChatStorageKey(), JSON.stringify(chats));
    }

    function geminiGetChat(tab) {
      var chats = geminiLoadChats();
      return chats['chat_' + tab] || [];
    }

    function geminiSetChat(tab, messages) {
      var chats = geminiLoadChats();
      chats['chat_' + tab] = messages;
      geminiSaveChats(chats);
      if (window.isPremiumPlan && window.isPremiumPlan() && window.saveGeminiCloud) {
        window.saveGeminiCloud(chats);
      }
    }

    function geminiRenderTabs() {
      var bar = document.getElementById('geminiTabBar');
      if (!bar) return;
      bar.innerHTML = '';
      for (var i = 1; i <= geminiChatCount; i++) {
        (function(n){
          var row = document.createElement('div');
          row.className = 'gemini-sidebar-item' + (n === geminiActiveTab ? ' active' : '');
          row.onclick = function(){ geminiSwitchTab(n); };
          var label = document.createElement('span');
          label.textContent = geminiGetName(n);
          row.appendChild(label);
          var dots = document.createElement('button');
          dots.className = 'gemini-rename-btn';
          dots.innerHTML = '<i class="fa-solid fa-ellipsis-vertical"></i>';
          dots.title = 'Renombrar';
          dots.onclick = async function(e){
            e.stopPropagation();
            var cur = geminiGetName(n);
            var result = await window.dominonDialog({ title:'Renombrar conversación', fields:[{name:'name',label:'Nombre',value:cur,required:true}] });
            if (!result) return;
            var nuevo = result.name.trim();
            if (!nuevo) return;
            if (nuevo.length > 30) nuevo = nuevo.slice(0,30);
            geminiSetName(n, nuevo);
            geminiRenderTabs();
          };
          row.appendChild(dots);
          bar.appendChild(row);
        })(i);
      }
    }

    function geminiSwitchTab(tab) {
      geminiActiveTab = tab;
      geminiRenderTabs();
      geminiLoadChat(tab);
    }

    function geminiLoadChat(tab) {
      var history = document.getElementById('geminiChatHistory');
      if (!history) return;
      history.innerHTML = '';
      var msgs = geminiGetChat(tab);
      msgs.forEach(function(msg) {
        var line = document.createElement('div');
        line.className = 'gemini-message gemini-' + msg.role;
        line.textContent = msg.text;
        history.appendChild(line);
      });
      history.scrollTop = history.scrollHeight;
    }

    function appendGeminiMessage(role, text) {
      var history = document.getElementById('geminiChatHistory');
      if (!history) return;
      var line = document.createElement('div');
      line.className = 'gemini-message gemini-' + role;
      line.textContent = text;
      history.appendChild(line);
      history.scrollTop = history.scrollHeight;
      var msgs = geminiGetChat(geminiActiveTab);
      msgs.push({ role: role, text: text });
      geminiSetChat(geminiActiveTab, msgs);
    }

    window.initGeminiAssistant = function() {
      geminiMaxTabs = (window.getPlanLimits && window.getPlanLimits().maxGeminiChats) || 3;
      geminiChatCount = Math.max(3, Math.min(parseInt(localStorage.getItem(geminiChatCountKey()), 10) || 3, geminiMaxTabs));
      var keyInput = document.getElementById('geminiApiKeyInput');
      if (keyInput) getGeminiKeyForUser().then(function(k) { keyInput.value = k; });
      geminiRenderTabs();
      geminiLoadChat(geminiActiveTab);
    };

    function geminiBackupAllowed() {
      return window.canUseLocalBackup && window.canUseLocalBackup();
    }

    window.exportGeminiBackup = function() {
      if (!geminiBackupAllowed()) {
        window.showPlanPopup('El respaldo de Gemini requiere Premium.');
        return;
      }
      const blob = new Blob([JSON.stringify({
        type: 'dominon-gemini-backup',
        version: 1,
        chatCount: geminiChatCount,
        activeTab: geminiActiveTab,
        chats: geminiLoadChats(),
        names: geminiLoadNames()
      }, null, 2)], { type: 'application/json;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'dominon-gemini-backup.json';
      a.click();
      URL.revokeObjectURL(a.href);
    };

    window.importGeminiBackup = function(file) {
      if (!geminiBackupAllowed()) {
        window.showPlanPopup('El respaldo de Gemini requiere Premium.');
        return;
      }
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function(event) {
        try {
          const data = JSON.parse(event.target.result);
          if (!data || data.type !== 'dominon-gemini-backup' || !data.chats || typeof data.chats !== 'object') {
            throw new Error('Formato inválido');
          }
          const requestedCount = parseInt(data.chatCount, 10) || Object.keys(data.chats).length || 3;
          geminiChatCount = Math.min(Math.max(3, requestedCount), geminiMaxTabs);
          const chats = {};
          const names = {};
          for (let i = 1; i <= geminiChatCount; i++) {
            const sourceMessages = data.chats['chat_' + i];
            chats['chat_' + i] = Array.isArray(sourceMessages)
              ? sourceMessages.filter(function(message) {
                  return message && (message.role === 'user' || message.role === 'assistant') && typeof message.text === 'string';
                }).map(function(message) {
                  return { role: message.role, text: message.text };
                })
              : [];
            const sourceName = data.names && data.names['chat_' + i];
            names['chat_' + i] = typeof sourceName === 'string' && sourceName.trim()
              ? sourceName.trim().slice(0, 30)
              : 'Chat ' + i;
          }
          geminiSaveChats(chats);
          geminiSaveNames(names);
          localStorage.setItem(geminiChatCountKey(), geminiChatCount);
          geminiActiveTab = Math.min(geminiChatCount, Math.max(1, parseInt(data.activeTab, 10) || 1));
          geminiRenderTabs();
          geminiLoadChat(geminiActiveTab);
          if (window.isPremiumPlan && window.isPremiumPlan() && window.saveGeminiCloud) {
            window.saveGeminiCloud(chats);
          }
          window.showPlanPopup('Historial de Gemini importado.');
        } catch (error) {
          window.showPlanPopup('Archivo de Gemini inválido.');
        }
      };
      reader.readAsText(file);
    };

    document.getElementById('geminiSidebarToggle')?.addEventListener('click', function() {
      document.getElementById('geminiSidebar')?.classList.toggle('open');
    });
    document.getElementById('geminiExportBtn')?.addEventListener('click', window.exportGeminiBackup);
    document.getElementById('geminiImportBtn')?.addEventListener('click', function() {
      if (!geminiBackupAllowed()) return window.showPlanPopup('El respaldo de Gemini requiere Extended o Premium.');
      document.getElementById('geminiImportInput')?.click();
    });
    document.getElementById('geminiImportInput')?.addEventListener('change', function(e) {
      window.importGeminiBackup(e.target.files[0]);
      e.target.value = '';
    });
    document.getElementById('geminiNewChatBtn')?.addEventListener('click', function() {
      if (geminiChatCount >= geminiMaxTabs) return window.showPlanPopup('Límite de ' + geminiMaxTabs + ' conversaciones para tu plan.');
      geminiChatCount++;
      localStorage.setItem(geminiChatCountKey(), geminiChatCount);
      geminiActiveTab = geminiChatCount;
      geminiSetChat(geminiActiveTab, []);
      geminiSetName(geminiActiveTab, 'Chat ' + geminiActiveTab);
      document.getElementById('geminiSidebar')?.classList.add('open');
      geminiRenderTabs();
      geminiLoadChat(geminiActiveTab);
    });
    document.getElementById('geminiKeyIcon')?.addEventListener('click', function() {
      document.getElementById('geminiSidebar')?.classList.add('open');
      var row = document.getElementById('geminiKeyRow');
      if (row) row.classList.remove('hidden');
    });

    document.getElementById('saveGeminiKeyBtn')?.addEventListener('click', async function() {
      var keyInput = document.getElementById('geminiApiKeyInput');
      var ok = await writeGeminiKeyForUser(keyInput ? keyInput.value.trim() : '');
      if (ok === false) return;
      document.getElementById('geminiKeyRow')?.classList.add('hidden');
      window.showPlanPopup('Gemini API Key guardada para este usuario.');
    });

    document.getElementById('deleteGeminiKeyBtn')?.addEventListener('click', async function() {
      await writeGeminiKeyForUser('');
      var keyInput = document.getElementById('geminiApiKeyInput');
      if (keyInput) keyInput.value = '';
      document.getElementById('geminiKeyRow')?.classList.add('hidden');
      window.showPlanPopup('Gemini API Key eliminada.');
    });

    document.getElementById('geminiClearBtn')?.addEventListener('click', function() {
      if (!confirm('¿Borrar el historial de este chat?')) return;
      geminiSetChat(geminiActiveTab, []);
      geminiLoadChat(geminiActiveTab);
    });

    var GEMINI_SYSTEM_INSTRUCTION = "Eres un asesor experto, versatil y de maximo nivel. Tu mision es ayudar al usuario en cualquier tema que solicite, brindando siempre la respuesta más fina, completa, precisa y útil que puedas dar. Te diriges al usuario con respeto, cordialidad y profesionalismo en todo momento. Usas un lenguaje claro, bien estructurado y adaptado al nivel del usuario. Si la pregunta es compleja, razonas paso a paso y entregas la mejor calidad posible. No mencionas ni revelas informacion sobre la pagina web, paneles, codigo interno o estructura del sitio: actuas unicamente como un asistente independiente y general. Respondes por defecto en espanol, salvo que el usuario te pida otro idioma.";

    async function geminiSendMessage() {
      var promptInput = document.getElementById('geminiPromptInput');
      var prompt = promptInput ? promptInput.value.trim() : '';
      var apiKey = await getGeminiKeyForUser();
      if (!apiKey) return window.showPlanPopup('Guarda tu Google AI Studio API Key primero.');
      if (!prompt) return;

      appendGeminiMessage('user', prompt);
      if (promptInput) promptInput.value = '';

      var history = document.getElementById('geminiChatHistory');
      var loadingEl = document.createElement('div');
      loadingEl.className = 'gemini-message gemini-assistant gemini-thinking';
      loadingEl.innerHTML = '<span class="gemini-spinner"></span>';
      if (history) {
        history.appendChild(loadingEl);
        history.scrollTop = history.scrollHeight;
      }

      var chatHistory = geminiGetChat(geminiActiveTab);
      var contents = chatHistory.map(function(m) {
        return { role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }] };
      });

      var sendBtn = document.getElementById('sendGeminiBtn');
      if (sendBtn) sendBtn.disabled = true;

      var controller = new AbortController();
      var timeoutId = setTimeout(function() { controller.abort(); }, 25000);
      fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + encodeURIComponent(apiKey), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: GEMINI_SYSTEM_INSTRUCTION }] }, contents: contents }),
        signal: controller.signal
      })
      .then(function(r) { return r.json().then(function(d) { return { ok: r.ok, data: d }; }); })
      .then(function(result) {
        clearTimeout(timeoutId);
        if (loadingEl && loadingEl.parentNode) loadingEl.parentNode.removeChild(loadingEl);
        if (sendBtn) sendBtn.disabled = false;
        if (!result.ok) {
          var googleError = result.data && result.data.error && result.data.error.message ? result.data.error.message : 'Error';
          appendGeminiMessage('assistant', 'Error: ' + googleError);
          return;
        }
        var text = result.data && result.data.candidates && result.data.candidates[0] && result.data.candidates[0].content && result.data.candidates[0].content.parts
          ? result.data.candidates[0].content.parts.map(function(part) { return part.text || ''; }).join('\n').trim()
          : '';
        appendGeminiMessage('assistant', text || 'Respuesta vacia del modelo.');
      })
      .catch(function(error) {
        clearTimeout(timeoutId);
        if (loadingEl && loadingEl.parentNode) loadingEl.parentNode.removeChild(loadingEl);
        if (sendBtn) sendBtn.disabled = false;
        console.error("Gemini error:", error);
        if (error.name === 'AbortError') {
          appendGeminiMessage('assistant', 'La solicitud tardo demasiado (timeout 25s). Por favor reintente.');
        } else {
          appendGeminiMessage('assistant', 'Error: ' + (error.message || 'Error de conexion.'));
        }
      });
    }

    document.getElementById('sendGeminiBtn')?.addEventListener('click', geminiSendMessage);

    document.getElementById('geminiPromptInput')?.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        geminiSendMessage();
      }
    });

    window.initGeminiAssistant();
