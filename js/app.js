/* Grow-IT — interfaccia */
(function () {
  'use strict';
  var CC = window.CC;
  var APP_VERSION_CODE = 28, APP_VERSION_NAME = '1.27';
  /* Versione web (PWA/browser, es. iPhone): nessun plugin Capacitor.
     Nell'APK Capacitor è presente e ogni percorso nativo resta invariato. */
  var IS_WEB = !(window.Capacitor && window.Capacitor.Plugins);
  var BRANDS = [], CONTENT = { methods: [], guides: [] };
  var state = null;
  var ui = { tab: 'panoramica', plantId: null, brandId: null, variantId: null, methodId: null, guideLevel: 'Tutti', guideCat: 'Tutti', guideQuery: '', guideId: null, defView: null, pestView: null, lightView: false, lightFrom: 'panoramica', light: { effId: 'e27', watts: 300, phaseId: 'vegetativa', fullTable: false }, lgView: false, lgFrom: 'guide', lg: { chapterId: null, synergyId: 'avanzato', pathId: 'upgrade', bandId: 'blu' }, spaceView: false, spaceFrom: 'panoramica', space: { w: 100, d: 100, method: 'living-soil', style: 'grandi', preset: '100x100' }, co2View: false, co2From: 'panoramica', calcTool: null, substratoFrom: 'hub', vpdFrom: 'hub', stockView: 'magazzino', stockQuery: '', stockItemId: null, calc: null, calMonth: null, calDay: null, tableMode: 'numerica', plantTab: 'promemoria', vpdOpen: false };

  var PHASES = { germinazione: 'Germinazione', vegetativa: 'Vegetativa', fioritura: 'Fioritura 12/12', essiccazione: 'Essiccazione', concia: 'Concia', conclusa: 'Conclusa' };
  var LOG_TYPES = { 'cloni-semi': 'Cloni/Semi', travaso: 'Travaso', training: 'Training/Topping', switch: 'Switch 12/12', irrigazione: 'Irrigazione', concimazione: 'Concimazione', 'top-dress': 'Top-dress', potatura: 'Potatura/Defogliazione', raccolta: 'Raccolta', osservazione: 'Osservazione', altro: 'Altro' };

  /* ---------- i18n: t() con msgid italiani; dizionari in js/i18n.js ---------- */
  if (window.CC_I18N) Object.keys(window.CC_I18N).forEach(function (l) { CC.registerI18n(l, window.CC_I18N[l]); });
  function t(s, vars) { return CC.t(s, vars); }
  function phaseLabel(k) { return t(PHASES[k] || k); }
  function logTypeLabel(k) { return t(LOG_TYPES[k] || k); }
  function plantTypeLabel(k) { return t(CC.PLANT_TYPES[k] || k); }
  function variantLabel(v) { return t(v.name); }
  function npkLabel(npk) { return CC.getLang() === 'en' ? String(npk).replace(/(\d),(\d)/g, '$1.$2') : npk; }
  function currentLang() { return CC.normalizeLang(state && state.settings ? state.settings.lang : 'it'); }
  function applyLangChrome() {
    var lang = currentLang();
    document.documentElement.lang = lang;
    var labels = { panoramica: t('Panoramica'), piante: t('Piante'), marche: t('Marche'), metodi: t('Metodi'), guide: t('Guide'), magazzino: t('Magazzino'), calcolatori: t('Calcolatori') };
    document.querySelectorAll('#tabbar .tab').forEach(function (tb) {
      var s = tb.querySelector('[data-tab-label]');
      if (s && labels[tb.dataset.tab]) s.textContent = labels[tb.dataset.tab];
    });
    var btn = el('btn-settings');
    if (btn && !availableUpdate()) btn.setAttribute('aria-label', t('Impostazioni'));
  }
  async function setLanguage(lang) {
    state.settings.lang = CC.normalizeLang(lang);
    CC.setLang(state.settings.lang);
    await loadData(state.settings.lang);
    save();
    applyLangChrome();
    render();
    if (el('st-close')) renderSettings();
  }
  var COLORS = ['#059669', '#e11d48', '#d97706', '#2563eb', '#7c3aed', '#0891b2', '#65a30d', '#db2777'];

  /* ---------- Storage ---------- */
  var Store = {
    key: 'cc_state_v1',
    async load() {
      try {
        if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Preferences) {
          var r = await Capacitor.Plugins.Preferences.get({ key: this.key });
          if (r && r.value) return JSON.parse(r.value);
        }
      } catch (e) { /* fallback */ }
      try { var s = localStorage.getItem(this.key); return s ? JSON.parse(s) : null; } catch (e) { return null; }
    },
    async save(st) {
      var s = JSON.stringify(st);
      try { localStorage.setItem(this.key, s); } catch (e) {}
      try {
        if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Preferences) await Capacitor.Plugins.Preferences.set({ key: this.key, value: s });
      } catch (e) {}
    }
  };
  function defaultState() {
    return { plants: [], logs: [], segments: [], tasks: [], mixes: [], states: {}, cloneBatches: [], lots: [], inventory: [], stockMovements: [], settings: { notifyEnabled: true, notifyTime: '16:30', theme: 'automatico', lang: 'it', updateAuto: true, lastUpdateCheck: null, lastAutoUpdateCheck: null, lastManualUpdateCheck: null, availableUpdate: null, vpd: { airTemp: 25, rh: 60, offset: -2, ppfd: 600, hours: 18, phase: 'vegetativa' }, lightChecklist: {}, co2: { w: 100, d: 100, h: 200, preset: '100x100', eff: 2.7, effCustom: '', phaseId: 'fioritura', target: '', baseline: 420, exchangeId: 'sigillata', achCustom: '', hours: 12, system: 'valutazione', tankKg: 5, tankCustom: '', refillPrice: '', bagPrice: '', bagType: '365', bagActivatedOn: '' } }, onboarded: false, nextId: 1 };
  }
  function nid() { return state.nextId++; }
  function save() { Store.save(state); updateBadge(); scheduleNotifications(); }

  /* ---------- Tema chiaro/scuro ---------- */
  var themeMedia = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function applyTheme() {
    var choice = CC.normalizeThemeChoice(state && state.settings ? state.settings.theme : 'automatico');
    var resolved = CC.resolveTheme(choice, themeMedia ? themeMedia.matches : false);
    document.documentElement.setAttribute('data-theme', resolved);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#0f1510' : '#14532d');
    try {
      if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.StatusBar) {
        Capacitor.Plugins.StatusBar.setStyle({ style: resolved === 'dark' ? 'DARK' : 'LIGHT' });
        Capacitor.Plugins.StatusBar.setBackgroundColor({ color: resolved === 'dark' ? '#0f1510' : '#14532d' });
      }
    } catch (e) { /* barra di stato non critica */ }
    return resolved;
  }
  if (themeMedia && themeMedia.addEventListener) {
    themeMedia.addEventListener('change', function () {
      if (state && CC.normalizeThemeChoice(state.settings.theme) === 'automatico') applyTheme();
    });
  }

  /* ---------- Controllo aggiornamenti ---------- */
  function updateManifestUrl() {
    return (window.CC_UPDATE_CONFIG && window.CC_UPDATE_CONFIG.manifestUrl) || '';
  }
  /* Link di download dell'ultima versione (stesso file Drive degli
     aggiornamenti): usato da "Condividi app", mai duplicato a mano. */
  function appDownloadUrl() {
    return (window.CC_UPDATE_CONFIG && window.CC_UPDATE_CONFIG.apkUrl) || '';
  }
  /* Nella versione web il link da condividere è l'indirizzo della pagina
     stessa (si apre dal browser e si aggiunge alla schermata Home);
     nell'APK resta il link Drive dell'ultima versione. */
  function shareUrl() {
    if (IS_WEB) return location.href.split('#')[0].split('?')[0];
    return appDownloadUrl();
  }
  function appShareText() {
    if (IS_WEB) return t('Ti mando Grow-IT, l\u2019app per la coltivazione: aprila dal browser e aggiungila alla schermata Home, parte vuota con le tue piante e si aggiorna da sola. {url}', { url: shareUrl() });
    return t('Ti mando Grow-IT, l\u2019app per la coltivazione: scaricala da qui, parte vuota con le tue piante e si aggiorna da sola. {url}', { url: appDownloadUrl() });
  }
  async function shareApp() {
    var txt = appShareText();
    try {
      if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Share) { await Capacitor.Plugins.Share.share({ title: t('Condividi app'), text: txt, dialogTitle: t('Condividi app') }); return; }
    } catch (e) { /* fallback */ }
    if (navigator.share) { try { await navigator.share({ title: t('Condividi app'), text: txt }); return; } catch (e) {} }
    toast(t('Condivisione non disponibile: usa Copia link'));
  }
  function copyAppLink() {
    var url = shareUrl();
    function done() { toast(t('Link copiato')); }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var okCopy = document.execCommand && document.execCommand('copy');
        document.body.removeChild(ta);
        if (okCopy) { done(); return; }
      } catch (e) { /* sotto */ }
      toast(t('Copia non riuscita'));
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback);
    else fallback();
  }
  /* Segnale visibile aggiornamento: stato persistente in settings.availableUpdate
     (resta tra le aperture finché la versione installata non raggiunge il manifest). */
  var dismissedUpdateCode = null; /* striscia chiusa per questa sessione (il badge resta) */
  function availableUpdate() {
    return CC.normalizeAvailableUpdate(state && state.settings ? state.settings.availableUpdate : null, APP_VERSION_CODE);
  }
  function updateUpdateBadge() {
    var b = el('badge-update');
    if (!b) return;
    var au = availableUpdate();
    b.hidden = !au;
    if (au) b.textContent = '1';
    var btn = el('btn-settings');
    if (btn) btn.setAttribute('aria-label', au ? t('Impostazioni (aggiornamento disponibile: versione {v})', { v: au.versionName }) : t('Impostazioni'));
  }
  function updateStripHtml() {
    var au = availableUpdate();
    if (!au || dismissedUpdateCode === au.versionCode) return '';
    return '<div class="update-strip" id="update-strip"><span>⬆ <strong>' + esc(t('Aggiornamento disponibile: versione {v}', { v: au.versionName })) + '</strong></span>' +
      '<span><button class="btn small" id="us-view">' + esc(t('Vedi')) + '</button><button class="btn small secondary" id="us-close" aria-label="' + esc(t('Chiudi avviso aggiornamento')) + '">✕</button></span></div>';
  }
  function bindUpdateStrip() {
    var view = el('us-view'), close = el('us-close');
    if (view) view.onclick = function () { var au = availableUpdate(); if (au) showUpdateDialog(au, au.forced); };
    if (close) close.onclick = function () { var au = availableUpdate(); dismissedUpdateCode = au ? au.versionCode : null; refreshUpdateStrip(); };
  }
  function refreshUpdateStrip() {
    var slot = el('update-strip-slot');
    if (!slot) return;
    slot.innerHTML = updateStripHtml();
    bindUpdateStrip();
  }
  /* Riga aggiornamenti nelle Impostazioni: slot aggiornato in modo reattivo
     quando un controllo (anche automatico, in background) trova un aggiornamento. */
  function settingsUpdateHtml() {
    var au = availableUpdate();
    if (!au) return '';
    return '<div class="update-available" id="st-update-available">⬆ <strong>' + esc(t('Nuova versione {v} disponibile', { v: au.versionName })) + '</strong><br><button class="btn small" id="st-update-view">' + esc(t('Vedi aggiornamento')) + '</button></div>';
  }
  function bindSettingsUpdate() {
    var stView = el('st-update-view');
    if (stView) stView.onclick = function () { var au = availableUpdate(); if (au) showUpdateDialog(au, au.forced); };
  }
  function refreshSettingsUpdateSlot() {
    var slot = el('st-update-slot');
    if (!slot) return;
    slot.innerHTML = settingsUpdateHtml();
    bindSettingsUpdate();
  }
  function refreshUpdateSignal() { updateUpdateBadge(); refreshUpdateStrip(); refreshSettingsUpdateSlot(); }
  function capacitorHttp() {
    try {
      if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.CapacitorHttp && Capacitor.Plugins.CapacitorHttp.request) return Capacitor.Plugins.CapacitorHttp;
      if (window.CapacitorHttp && window.CapacitorHttp.request) return window.CapacitorHttp;
    } catch (e) { /* plugin assente: si usa la fetch */ }
    return null;
  }
  async function fetchManifest() {
    var url = updateManifestUrl();
    if (!url) return { status: 'unconfigured' };
    /* Prima CapacitorHttp nativo (niente CORS), poi fetch WebView; timeout 10 s. */
    return CC.loadManifest(url, {
      nativeHttp: capacitorHttp(),
      fetchImpl: function (u, opts) { return fetch(u, opts); },
      currentCode: APP_VERSION_CODE,
      timeoutMs: 10000
    });
  }
  function openApkDownload(url) {
    try {
      if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Browser) {
        Capacitor.Plugins.Browser.open({ url: url });
        return;
      }
    } catch (e) { /* fallback */ }
    window.open(url, '_system');
  }
  /* Versione web: niente APK da installare. L'aggiornamento è la nuova
     copia della pagina: si attiva il service worker in attesa (se c'è) e
     si ricarica; i dati restano in localStorage. */
  function reloadForUpdate() {
    var reloaded = false;
    function doReload() { if (!reloaded) { reloaded = true; location.reload(); } }
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        navigator.serviceWorker.addEventListener('controllerchange', doReload);
        navigator.serviceWorker.getRegistration().then(function (reg) {
          if (!reg) { doReload(); return; }
          reg.update().then(function () {
            if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
            setTimeout(doReload, 1500);
          }, doReload);
        }, doReload);
        setTimeout(doReload, 3000);
        return;
      }
    } catch (e) { /* ricarica semplice */ }
    doReload();
  }
  function showUpdateDialog(manifest, forced) {
    if (IS_WEB) {
      openModal('<h3>' + esc(t('Nuova versione {v} disponibile', { v: manifest.versionName })) + '</h3>' +
        (manifest.notes ? '<div class="update-notes">' + esc(manifest.notes) + '</div>' : '') +
        '<p class="small muted">' + esc(t('Hai la versione {v}. Tocca "Ricarica ora": la pagina si aggiorna alla nuova versione senza perdere piante e diario, che restano salvati sul telefono.', { v: APP_VERSION_NAME })) + '</p>' +
        '<button class="btn" id="up-reload">🔄 ' + esc(t('Ricarica ora')) + '</button>' +
        (forced ? '' : '<button class="btn secondary" id="up-later">' + esc(t('Più tardi')) + '</button>'));
      el('up-reload').onclick = function () { reloadForUpdate(); };
      var laterW = el('up-later');
      if (laterW) laterW.onclick = function () { closeModal(); refreshUpdateSignal(); };
      return;
    }
    openModal('<h3>' + esc(t('Nuova versione {v} disponibile', { v: manifest.versionName })) + '</h3>' +
      (manifest.notes ? '<div class="update-notes">' + esc(manifest.notes) + '</div>' : '') +
      '<p class="small muted">' + esc(t('Hai la versione {v}. Tocca "Scarica e installa": il telefono scarica la nuova versione e ti chiede conferma per installarla sopra questa, senza perdere piante e diario.', { v: APP_VERSION_NAME })) + '</p>' +
      '<button class="btn" id="up-install">⬇ ' + esc(t('Scarica e installa')) + '</button>' +
      (forced ? '' : '<button class="btn secondary" id="up-later">' + esc(t('Più tardi')) + '</button>'));
    el('up-install').onclick = function () { openApkDownload(manifest.apkUrl); if (!forced) { closeModal(); refreshUpdateSignal(); } };
    var later = el('up-later');
    if (later) later.onclick = function () { closeModal(); refreshUpdateSignal(); };
  }
  var updateCheckInFlight = false;
  var updateCheckPromise = null;
  var pendingUpdate = null; /* {manifest, forced} obbligatorio trovato mentre l'app era in background o un dialogo era aperto */
  function modalOpen() { var r = el('modal-root'); return !!(r && r.innerHTML); }
  function presentUpdate(manifest, forced, manual) {
    /* Manuale: mostra subito il dialogo. Automatico: badge, striscia e riga Impostazioni
       sono già stati aggiornati da refreshUpdateSignal; il dialogo compare da solo solo
       per gli aggiornamenti obbligatori (rimandato alla prima apertura utile se serve). */
    if (manual) { pendingUpdate = null; showUpdateDialog(manifest, forced); return; }
    if (!forced) return;
    if (document.hidden || modalOpen()) { pendingUpdate = { manifest: manifest, forced: forced }; return; }
    pendingUpdate = null;
    showUpdateDialog(manifest, forced);
  }
  function flushPendingUpdate() {
    if (!pendingUpdate || document.hidden || modalOpen()) return;
    var p = pendingUpdate; pendingUpdate = null;
    showUpdateDialog(p.manifest, p.forced);
  }
  async function checkForUpdates(manual) {
    if (updateCheckInFlight) {
      /* Un controllo manuale non deve perdersi dietro a uno automatico in corso:
         aspetta che finisca e poi esegue il suo. */
      if (manual && updateCheckPromise) { try { await updateCheckPromise; } catch (e) {} }
      else return { status: 'busy' };
      if (updateCheckInFlight) return { status: 'busy' };
    }
    updateCheckInFlight = true;
    updateCheckPromise = (async function () {
      try {
        var res = await fetchManifest();
        if (res.status === 'unconfigured') {
          if (manual) toast(t('Aggiornamenti non ancora configurati'));
          return res;
        }
        if (res.status === 'invalid') {
          if (manual) toast(t('Controllo non riuscito: dati di aggiornamento non validi'));
          return res;
        }
        if (res.status === 'error') {
          if (manual) toast(t('Controllo non riuscito: verifica la connessione'));
          return res;
        }
        /* Timestamp separati e indipendenti: il controllo manuale non consuma
           né blocca quello automatico (niente più lastUpdateCheck condiviso). */
        if (manual) state.settings.lastManualUpdateCheck = Date.now();
        else state.settings.lastAutoUpdateCheck = Date.now();
        if (res.status === 'update') {
          state.settings.availableUpdate = Object.assign({}, res.manifest, { forced: res.forced, foundAt: Date.now() });
        } else {
          state.settings.availableUpdate = null; /* versione installata >= manifest: segnale azzerato */
        }
        Store.save(state);
        refreshUpdateSignal();
        if (res.status === 'update') presentUpdate(res.manifest, res.forced, manual);
        else if (manual) toast(t('Sei aggiornato: versione {v}', { v: APP_VERSION_NAME }));
        return res;
      } finally { updateCheckInFlight = false; updateCheckPromise = null; }
    })();
    return updateCheckPromise;
  }
  /* Stato del controllo automatico in questa sessione (in memoria: si azzera a ogni avvio a freddo).
     A ogni avvio a freddo il controllo parte subito, senza throttle: il badge deve comparire
     da solo appena si apre l'app. Il throttle (5 minuti) vale solo per i resume ravvicinati
     dopo un controllo riuscito; dopo un fallimento si riprova al primo ritorno in primo piano
     e con un nuovo tentativo automatico dopo 15 secondi (massimo 3 per sessione). */
  var autoCheckSession = { lastAttemptMs: null, lastSucceeded: false, failures: 0, retryTimer: null };
  var AUTO_RETRY_DELAY_MS = 15000, AUTO_RETRY_MAX = 3;
  function scheduleAutoRetry() {
    if (autoCheckSession.retryTimer || autoCheckSession.failures >= AUTO_RETRY_MAX) return;
    autoCheckSession.retryTimer = setTimeout(function () {
      autoCheckSession.retryTimer = null;
      if (!document.hidden) runAutoUpdateCheck(false);
    }, AUTO_RETRY_DELAY_MS);
  }
  async function runAutoUpdateCheck(coldStart) {
    try {
      if (!state || !state.settings || !state.settings.updateAuto) return;
      if (!updateManifestUrl()) return;
      if (updateCheckInFlight) return;
      var now = Date.now();
      if (!CC.shouldAutoCheckNow({ coldStart: !!coldStart, lastAttemptMs: autoCheckSession.lastAttemptMs, lastSucceeded: autoCheckSession.lastSucceeded }, now)) return;
      autoCheckSession.lastAttemptMs = now;
      var res = await checkForUpdates(false);
      if (res && (res.status === 'update' || res.status === 'current')) {
        autoCheckSession.lastSucceeded = true;
        autoCheckSession.failures = 0;
        if (autoCheckSession.retryTimer) { clearTimeout(autoCheckSession.retryTimer); autoCheckSession.retryTimer = null; }
      } else if (res && res.status !== 'busy') {
        autoCheckSession.lastSucceeded = false;
        autoCheckSession.failures++;
        scheduleAutoRetry();
      }
    } catch (e) { /* mai bloccare l'avvio */ }
  }
  function maybeAutoUpdateCheck() { runAutoUpdateCheck(false); }
  function onAppForeground() {
    flushPendingUpdate();
    runAutoUpdateCheck(false);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' || !document.hidden) onAppForeground();
  });
  window.addEventListener('focus', onAppForeground);
  try {
    if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.App && Capacitor.Plugins.App.addListener) {
      Capacitor.Plugins.App.addListener('resume', onAppForeground);
      Capacitor.Plugins.App.addListener('appStateChange', function (st) { if (st && st.isActive) onAppForeground(); });
    }
  } catch (e) { /* plugin App assente: bastano visibilitychange/focus */ }

  /* ---------- Utilità UI ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(id) { return document.getElementById(id); }
  function toast(msg) { var t = el('toast'); t.textContent = msg; t.classList.add('show'); setTimeout(function () { t.classList.remove('show'); }, 2600); }
  function plantById(id) { return state.plants.find(function (p) { return p.id === id; }); }
  function today() { return CC.todayISO(); }
  function appsFor(plant) { return CC.computeApplications(plant, state.segments, BRANDS, state.states, today()); }
  function allApps() { var out = []; state.plants.forEach(function (p) { out = out.concat(appsFor(p)); }); out.sort(function (a, b) { return a.effDate < b.effDate ? -1 : 1; }); return out; }
  function doseHtml(app, waterLiters) {
    var d = CC.doseFor(app.cell, app.row, plantById(app.plantId), waterLiters);
    var h = '<span class="dose">' + esc(d.text) + '</span>';
    if (d.detail) h += ' <span class="muted small">' + esc(d.detail) + '</span>';
    if (d.warn) h += '<div class="warn-text">⚠ ' + esc(d.warn) + '</div>';
    return h;
  }
  function openModal(html) {
    el('modal-root').innerHTML = '<div class="modal-bg" id="modal-bg"><div class="modal">' + html + '</div></div>';
    el('modal-bg').addEventListener('click', function (e) { if (e.target.id === 'modal-bg') closeModal(); });
  }
  function closeModal() { el('modal-root').innerHTML = ''; setTimeout(flushPendingUpdate, 0); }
  function confirmModal(title, text, okLabel, onOk) {
    openModal('<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p><button class="btn" id="cm-ok">' + esc(okLabel) + '</button><button class="btn secondary" id="cm-no">' + esc(t('Annulla')) + '</button>');
    el('cm-ok').onclick = function () { closeModal(); onOk(); };
    el('cm-no').onclick = closeModal;
  }

  /* ---------- Azioni applicazioni ---------- */
  function scaleStockForApp(app, dateISO, amountInItemUnit) {
    var item = CC.findStockItem(state.inventory, app.brand, app.product);
    if (!item || !(amountInItemUnit > 0)) return null;
    var plant = plantById(app.plantId);
    var res = CC.applyStockConsumption(item, amountInItemUnit, { id: nid(), date: dateISO, plantId: app.plantId, plantName: plant ? plant.name : '', appKey: app.key });
    item.quantity = res.quantity;
    state.stockMovements.push(res.movement);
    return res.movement;
  }
  function markDone(app, dateISO, waterLiters, notes, stockAmount) {
    var plant = plantById(app.plantId);
    var d = CC.doseFor(app.cell, app.row, plant, waterLiters);
    var type = (app.doseBasis === 'pot_g' || app.doseBasis === 'substrate_g_l' || app.doseBasis === 'plant_g') ? 'top-dress' : 'concimazione';
    var log = { id: nid(), plantId: app.plantId, date: dateISO, type: type, notes: app.product + ' — ' + d.text + (d.detail ? ' (' + d.detail + ')' : '') + (notes ? ' · ' + notes : ''), waterLiters: waterLiters || null, ec: null, ph: null };
    state.logs.push(log);
    state.states[app.key] = { status: 'done', logId: log.id, date: dateISO };
    var mv = stockAmount != null ? scaleStockForApp(app, dateISO, stockAmount) : null;
    save(); toast(mv ? t('Segnato fatto: {p} · scalati {q} {u} dal magazzino', { p: app.product, q: CC.fmtNum(mv.amount), u: mv.unit }) : t('Segnato fatto: {p}', { p: app.product }));
  }
  function markSkipped(app) { state.states[app.key] = { status: 'skipped', date: today() }; save(); toast(t('Segnata come non fatta')); }
  function markPostponed(app, toISO) { state.states[app.key] = { status: 'postponed', postponedTo: toISO }; save(); toast(t('Rimandata al {d}', { d: CC.fmtDate(toISO) })); }
  function restoreApp(app) { delete state.states[app.key]; save(); toast(t('Applicazione ripristinata')); }

  function doneModal(app) {
    var plant = plantById(app.plantId);
    var isWater = app.doseBasis === 'water_ml_l' || app.doseBasis === 'water_g_l' || app.doseBasis === 'drops_l';
    function stockHtml(water) {
      var item = CC.findStockItem(state.inventory, app.brand, app.product);
      var c = CC.consumptionFor(app, plant, water);
      if (!item) {
        return '<div class="note-box">📦 ' + esc(t('Prodotto non in magazzino.')) + ' <button class="btn small secondary" id="dm-stock-add">' + esc(t('Aggiungi al magazzino')) + '</button></div>';
      }
      var conv = c ? CC.convertAmount(c.amount, c.unit, item.unit) : null;
      var rangeTxt = '';
      if (c && c.min !== c.max) rangeTxt = ' (' + esc(t('intervallo {r} {u}', { r: CC.fmtRange(CC.convertAmount(c.min, c.unit, item.unit), CC.convertAmount(c.max, c.unit, item.unit)), u: item.unit })) + ')';
      return '<div class="note-box"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="dm-stock-on" checked> ' + esc(t('Scala dal magazzino')) + '</label>' +
        '<div class="muted small">' + esc(t('Giacenza attuale: {q} {u}', { q: CC.fmtNum(item.quantity), u: item.unit })) + rangeTxt + (c && c.estimated ? ' · ' + esc(t('quantità stimata, modificabile')) : '') + '</div>' +
        (c ? '' : '<div class="muted small">' + esc(t('Inserisci i litri d’acqua per calcolare il consumo, oppure scrivi la quantità a mano.')) + '</div>') +
        '<label>' + esc(t('Quantità da scalare ({u})', { u: item.unit })) + '</label><input type="number" step="0.1" min="0" id="dm-stock-amt" value="' + (conv != null ? CC.fmtNum(Math.round(conv * 1000) / 1000).replace(',', '.') : '') + '"></div>';
    }
    openModal('<h3>' + esc(t('Fatto')) + ' — ' + esc(app.product) + '</h3>' +
      '<p class="muted">' + esc(plant.name) + ' · ' + esc(app.weekLabel) + ' · ' + esc(t('prevista {d}', { d: CC.fmtDate(app.date) })) + ' · ' + esc(app.basisText) + '</p>' +
      '<div id="dm-dose">' + doseHtml(app) + '</div>' +
      '<label>' + esc(t('Data in cui l’hai data')) + '</label><input type="date" id="dm-date" value="' + app.date + '">' +
      (isWater ? '<label>' + esc(t('Litri d’acqua usati (facoltativo)')) + '</label><input type="number" step="0.1" min="0" id="dm-water" placeholder="' + esc(t('es. 10')) + '">' : '') +
      '<div id="dm-stock">' + stockHtml(null) + '</div>' +
      '<label>' + esc(t('Nota (facoltativa)')) + '</label><input type="text" id="dm-notes" placeholder="">' +
      '<button class="btn" id="dm-ok">' + esc(t('Conferma fatto')) + '</button><button class="btn secondary" id="dm-no">' + esc(t('Annulla')) + '</button>');
    function bindStock() {
      var add = el('dm-stock-add');
      if (add) add.onclick = function () {
        stockItemModal(null, { brand: app.brand, product: app.product, catalog: true, doseBasis: app.doseBasis }, function () { doneModal(app); });
      };
    }
    bindStock();
    if (isWater) el('dm-water').addEventListener('input', function () {
      var w = parseFloat(this.value) || null;
      el('dm-dose').innerHTML = doseHtml(app, w);
      el('dm-stock').innerHTML = stockHtml(w);
      bindStock();
    });
    el('dm-ok').onclick = function () {
      var w = isWater ? (parseFloat(el('dm-water').value) || null) : null;
      var on = el('dm-stock-on');
      var amt = on && on.checked ? (parseFloat(el('dm-stock-amt').value) || 0) : null;
      markDone(app, el('dm-date').value || app.date, w, el('dm-notes').value.trim(), amt);
      closeModal(); render();
    };
    el('dm-no').onclick = closeModal;
  }
  function postponeModal(app) {
    openModal('<h3>' + esc(t('Rimanda')) + ' — ' + esc(app.product) + '</h3><label>' + esc(t('Nuova data')) + '</label><input type="date" id="pm-date" value="' + CC.addDays(today(), 1) + '">' +
      '<button class="btn" id="pm-ok">' + esc(t('Rimanda')) + '</button><button class="btn secondary" id="pm-no">' + esc(t('Annulla')) + '</button>');
    el('pm-ok').onclick = function () { markPostponed(app, el('pm-date').value); closeModal(); render(); };
    el('pm-no').onclick = closeModal;
  }
  function appActionsHtml(app) {
    return '<div style="margin-top:6px"><button class="btn small" data-act="done" data-key="' + esc(app.key) + '">✓ ' + esc(t('Fatto')) + '</button>' +
      '<button class="btn small secondary" data-act="skip" data-key="' + esc(app.key) + '">' + esc(t('Non fatta')) + '</button>' +
      '<button class="btn small secondary" data-act="postpone" data-key="' + esc(app.key) + '">' + esc(t('Rimanda')) + '</button></div>';
  }
  function bindAppActions(root, apps) {
    root.querySelectorAll('[data-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var app = apps.find(function (a) { return a.key === b.dataset.key; });
        if (!app) return;
        if (b.dataset.act === 'done') doneModal(app);
        else if (b.dataset.act === 'skip') { markSkipped(app); render(); }
        else if (b.dataset.act === 'postpone') postponeModal(app);
        else if (b.dataset.act === 'restore') { restoreApp(app); render(); }
      });
    });
  }
  function appRowHtml(app, showPlant) {
    var plant = plantById(app.plantId);
    var past = app.isPast;
    return '<div class="app-row"><div class="app-head"><div>' +
      (showPlant ? '<span class="chip" style="background:' + esc(plant.color) + '">' + esc(plant.name) + '</span>' : '') +
      '<strong>' + esc(app.product) + '</strong> ' + doseHtml(app) + '</div>' +
      '<span class="tag ' + (past ? 'red' : 'amber') + '">' + CC.relLabel(today(), app.effDate) + '</span></div>' +
      '<div class="muted small">' + esc(app.weekLabel) + ' · ' + CC.fmtDate(app.date) + ' · ' + esc(app.basisText) + (app.state && app.state.status === 'postponed' ? ' · ' + esc(t('Rimandata al {d}', { d: CC.fmtShort(app.effDate) })) : '') + '</div>' +
      appActionsHtml(app) + '</div>';
  }

  /* ---------- Onboarding ---------- */
  function renderOnboarding() {
    var lang = currentLang();
    el('view').innerHTML = '<div class="onboard"><div class="big">🌱</div><h2>' + esc(t('Benvenuto in 🪴Grow-IT🪴')) + '</h2>' +
      '<label>Lingua / Language / Langue / Idioma</label><div class="seg" id="ob-lang">' +
      '<button data-ob-lang="it"' + (lang === 'it' ? ' class="on"' : '') + '>Italiano</button>' +
      '<button data-ob-lang="en"' + (lang === 'en' ? ' class="on"' : '') + '>English</button>' +
      '<button data-ob-lang="fr"' + (lang === 'fr' ? ' class="on"' : '') + '>Français</button>' +
      '<button data-ob-lang="es"' + (lang === 'es' ? ' class="on"' : '') + '>Español</button></div>' +
      '<p class="muted">' + esc(t('Il diario e i promemoria per le tue piante: schemi ufficiali di 25 marche, calcolatore substrato e guide. I dati restano solo sul tuo telefono.')) + '</p>' +
      '<button class="btn" id="ob-new">🌿 ' + esc(t('Crea la tua prima pianta')) + '</button>' +
      '<button class="btn secondary" id="ob-import">📥 ' + esc(t('Importa un backup')) + '</button>' +
      '<p class="small muted">' + esc(t('Puoi anche esplorare marche, metodi e guide senza piante.')) + '</p></div>';
    el('view').querySelectorAll('[data-ob-lang]').forEach(function (b) { b.addEventListener('click', function () { setLanguage(b.dataset.obLang); }); });
    el('ob-new').onclick = function () { plantWizard(); };
    el('ob-import').onclick = function () { importBackupFlow(); };
  }
  function emptyStateHtml(what) {
    return '<div class="empty"><div class="big">🌱</div><p>' + esc(t('Nessuna pianta ancora: aggiungi la prima per iniziare il diario e i promemoria.')) + '</p>' +
      '<button class="btn" id="es-new">+ ' + esc(t('Aggiungi pianta')) + '</button> <button class="btn secondary" id="es-import">' + esc(t('Importa backup')) + '</button></div>';
  }
  function bindEmpty() {
    var n = el('es-new'), i = el('es-import');
    if (n) n.onclick = function () { plantWizard(); };
    if (i) i.onclick = function () { importBackupFlow(); };
  }

  /* ---------- Creazione pianta guidata ---------- */
  function brandOptions(sel) {
    return '<option value="">' + esc(t('Nessuna marca (la collego dopo)')) + '</option>' + BRANDS.map(function (b) { return '<option value="' + esc(b.name) + '"' + (b.name === sel ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('');
  }
  function variantOptions(brandName) {
    var b = BRANDS.find(function (x) { return x.name === brandName; });
    if (!b) return '';
    return b.variants.map(function (v) { return '<option value="' + esc(v.name) + '">' + esc(variantLabel(v)) + '</option>'; }).join('');
  }
  function weekOptions(brandName, variantName) {
    var fv = CC.findVariant(BRANDS, brandName, variantName);
    if (!fv) return '';
    var out = '';
    for (var i = 0; i < fv.variant.vegWeeks + fv.variant.flowerWeeks; i++) {
      var lbl = i < fv.variant.vegWeeks ? t('Crescita {n}', { n: i + 1 }) : t('Fioritura {n}', { n: i - fv.variant.vegWeeks + 1 });
      out += '<option value="' + i + '">' + lbl + '</option>';
    }
    return out;
  }
  function plantWizard(existing) {
    var p = existing || { name: '', strain: '', phase: 'vegetativa', startDate: today(), switchDate: '', potCount: 1, potLiters: '', potDiameterCm: '', method: '', color: COLORS[state.plants.length % COLORS.length] };
    openModal('<h3>' + esc(existing ? t('Modifica pianta') : t('Nuova pianta')) + '</h3>' +
      '<label>' + esc(t('Nome della pianta')) + '</label><input id="pw-name" value="' + esc(p.name) + '" placeholder="' + esc(t('es. Pianta madre')) + '">' +
      '<label>' + esc(t('Varietà (facoltativa)')) + '</label><input id="pw-strain" value="' + esc(p.strain || '') + '">' +
      '<label>' + esc(t('Fase')) + '</label><select id="pw-phase">' + Object.keys(PHASES).map(function (k) { return '<option value="' + k + '"' + (p.phase === k ? ' selected' : '') + '>' + esc(phaseLabel(k)) + '</option>'; }).join('') + '</select>' +
      '<label>' + esc(t('Tipo pianta')) + '</label><select id="pw-type"><option value="">' + esc(t('Non impostato')) + '</option>' + Object.keys(CC.PLANT_TYPES).map(function (k) { return '<option value="' + k + '"' + (p.plantType === k ? ' selected' : '') + '>' + esc(plantTypeLabel(k)) + '</option>'; }).join('') + '</select>' +
      '<div id="pw-mother-wrap"><label>' + esc(t('Pianta madre (per i cloni)')) + '</label><select id="pw-mother"><option value="">' + esc(t('Nessuna')) + '</option>' + state.plants.filter(function (x) { return !existing || x.id !== existing.id; }).map(function (x) { return '<option value="' + x.id + '"' + (p.motherId === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></div>' +
      '<label>' + esc(t('Data inizio (germinazione/prelievo cloni)')) + '</label><input type="date" id="pw-start" value="' + (p.startDate || today()) + '">' +
      '<label>' + esc(t('Data Switch 12/12 (se già in fioritura)')) + '</label><input type="date" id="pw-switch" value="' + (p.switchDate || '') + '">' +
      '<div class="row2"><div><label>' + esc(t('Numero vasi/piante')) + '</label><input type="number" id="pw-count" min="1" value="' + (p.potCount || 1) + '"></div>' +
      '<div><label>' + esc(t('Litri per vaso')) + '</label><input type="number" step="0.5" id="pw-liters" value="' + (p.potLiters != null ? p.potLiters : '') + '" placeholder="' + esc(t('es. 56')) + '"></div></div>' +
      '<label>' + esc(t('Diametro interno vaso cm (facoltativo, per dosi top-dress esatte)')) + '</label><input type="number" step="0.5" id="pw-dia" value="' + (p.potDiameterCm != null ? p.potDiameterCm : '') + '">' +
      '<label>' + esc(t('Colore scheda')) + '</label><input type="color" id="pw-color" value="' + esc(p.color || '#059669') + '">' +
      (existing ? '' : '<label>' + esc(t('Marca in uso (facoltativa)')) + '</label><select id="pw-brand">' + brandOptions('') + '</select>' +
        '<div id="pw-brand-extra"></div>') +
      '<button class="btn" id="pw-ok">' + esc(existing ? t('Salva') : t('Crea pianta')) + '</button><button class="btn secondary" id="pw-no">' + esc(t('Annulla')) + '</button>');
    if (!existing) {
      el('pw-brand').addEventListener('change', function () {
        var bn = this.value;
        el('pw-brand-extra').innerHTML = bn ? '<label>' + esc(t('Variante')) + '</label><select id="pw-variant">' + variantOptions(bn) + '</select><label>' + esc(t('Settimana di partenza nel programma')) + '</label><select id="pw-week">' + weekOptions(bn, BRANDS.find(function (x) { return x.name === bn; }).variants[0].name) + '</select><label>' + esc(t('Data inizio programma')) + '</label><input type="date" id="pw-segstart" value="' + today() + '">' : '';
        var vs = el('pw-variant');
        if (vs) vs.addEventListener('change', function () { el('pw-week').innerHTML = weekOptions(bn, this.value); });
      });
    }
    el('pw-no').onclick = closeModal;
    el('pw-ok').onclick = function () {
      var name = el('pw-name').value.trim();
      if (!name) { toast(t('Dai un nome alla pianta')); return; }
      var data = {
        name: name, strain: el('pw-strain').value.trim(), phase: el('pw-phase').value,
        startDate: el('pw-start').value || today(), switchDate: el('pw-switch').value || null,
        potCount: Math.max(1, parseInt(el('pw-count').value) || 1),
        potLiters: el('pw-liters').value ? parseFloat(el('pw-liters').value) : null,
        potDiameterCm: el('pw-dia').value ? parseFloat(el('pw-dia').value) : null,
        color: el('pw-color').value, phaseStartDate: el('pw-start').value || today(),
        plantType: el('pw-type').value || null,
        motherId: el('pw-type').value === 'clone' && el('pw-mother').value ? +el('pw-mother').value : null
      };
      if (data.switchDate && data.phase === 'vegetativa') data.phase = 'fioritura';
      if (existing) { Object.assign(existing, data); }
      else {
        var plant = Object.assign({ id: nid(), method: '', notes: '', humidityDays: null, plannedSwitchDate: null }, data);
        state.plants.push(plant);
        var bn = el('pw-brand') ? el('pw-brand').value : '';
        if (bn) state.segments.push({ id: nid(), plantId: plant.id, brand: bn, variant: el('pw-variant').value, startDate: el('pw-segstart').value || today(), startWeek: parseInt(el('pw-week').value) || 0 });
        if (data.switchDate) state.logs.push({ id: nid(), plantId: plant.id, date: data.switchDate, type: 'switch', notes: 'Switch 12/12', waterLiters: null, ec: null, ph: null });
        ui.plantId = plant.id;
        ui.tab = 'piante';
      }
      state.onboarded = true;
      save(); closeModal(); toast(existing ? t('Pianta aggiornata') : t('Pianta creata')); render();
    };
  }

  /* ---------- Ambiente: VPD e DLI (v1.24: calcolatore nella sezione Calcolatori; in Panoramica solo riepilogo) ---------- */
  function vpdSummaryCardHtml() {
    var s = state.settings.vpd || { airTemp: 25, rh: 60, offset: -2, ppfd: 600, hours: 18, phase: 'vegetativa' };
    var vpd = CC.vpdLeafKpa(parseFloat(s.airTemp) || 0, Math.min(100, Math.max(0, parseFloat(s.rh) || 0)), isNaN(parseFloat(s.offset)) ? -2 : parseFloat(s.offset));
    var dli = CC.dliMol(parseFloat(s.ppfd) || 0, parseFloat(s.hours) || 0);
    var vt = CC.VPD_TARGETS.find(function (x) { return x.id === s.phase; }) || CC.VPD_TARGETS[1];
    return '<div class="card" id="vpd-card"><h3 style="margin-top:0">🌡️ ' + esc(t('Ambiente: VPD e DLI')) + '</h3>' +
      '<div class="kv"><span>' + esc(t('VPD foglia')) + '</span><strong>' + CC.fmtNum(Math.round(vpd * 100) / 100) + ' kPa</strong></div>' +
      '<div class="kv"><span>DLI</span><strong>' + CC.fmtNum(Math.round(dli * 100) / 100) + ' ' + esc(t('mol/m²/giorno')) + '</strong></div>' +
      '<div class="kv"><span>' + esc(t('Fascia {x}', { x: t(vt.label) })) + '</span><span>' + CC.fmtRange(vt.min, vt.max) + ' kPa · <strong>' + esc(t(CC.rangeStatus(vpd, vt.min, vt.max))) + '</strong></span></div>' +
      '<p class="small muted">' + esc(t('Ultime misure salvate: {t}°C, UR {rh}%, PPFD {ppfd} × {h} h. Per modificare le misure e usare gli altri strumenti apri la sezione Calcolatori.', { t: CC.fmtNum(parseFloat(s.airTemp) || 0), rh: CC.fmtNum(parseFloat(s.rh) || 0), ppfd: CC.fmtNum(parseFloat(s.ppfd) || 0), h: CC.fmtNum(parseFloat(s.hours) || 0) })) + '</p>' +
      '<button class="btn" data-calc-hub-open="1">🧮 ' + esc(t('Apri Calcolatori')) + '</button></div>';
  }
  function vpdInputsHtml() {
    var s = state.settings.vpd || { airTemp: 25, rh: 60, offset: -2, ppfd: 600, hours: 18, phase: 'vegetativa' };
    return '<div class="row2"><div><label>' + esc(t('Temperatura aria °C')) + '</label><input type="number" step="0.1" id="vpd-temp" value="' + s.airTemp + '"></div>' +
      '<div><label>' + esc(t('Umidità relativa %')) + '</label><input type="number" step="1" id="vpd-rh" value="' + s.rh + '"></div></div>' +
      '<div class="row2"><div><label>' + esc(t('Offset foglia °C')) + '</label><input type="number" step="0.1" id="vpd-offset" value="' + s.offset + '"></div>' +
      '<div><label>' + esc(t('Fase')) + '</label><select id="vpd-phase">' + CC.VPD_TARGETS.map(function (x) { return '<option value="' + x.id + '"' + (s.phase === x.id ? ' selected' : '') + '>' + esc(t(x.label)) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="row2"><div><label>PPFD µmol/m²/s</label><input type="number" step="10" id="vpd-ppfd" value="' + s.ppfd + '"></div>' +
      '<div><label>' + esc(t('Ore di luce')) + '</label><input type="number" step="0.5" id="vpd-hours" value="' + s.hours + '"></div></div>' +
      '<div id="vpd-out"></div>' +
      '<label>' + esc(t('Salva misura nel diario di')) + '</label><select id="vpd-plant"><option value="">' + esc(t('Non salvare')) + '</option>' + state.plants.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + '</option>'; }).join('') + '</select>' +
      '<button class="btn small" id="vpd-save">' + esc(t('Salva misura')) + '</button>' +
      '<div><button class="btn small secondary" data-guide-open="ambiente-vpd">📖 ' + esc(t('Guida VPD')) + '</button><button class="btn small secondary" data-guide-open="ambiente-dli">📖 ' + esc(t('Guida DLI')) + '</button><button class="btn small secondary" data-guide-open="ambiente-basi-clima">📖 ' + esc(t('Clima: le basi')) + '</button></div>' +
      (CONTENT.lighting && CONTENT.lighting.vpdNote ? '<p class="small muted">' + esc(CONTENT.lighting.vpdNote) + '</p>' : '') +
      '<p class="small muted">' + esc(t('VPD foglia con formula di Tetens: SVP(T)=0,61078·e^(17,27·T/(T+237,3)) kPa; VPD=SVP(Tfoglia)−SVP(Taria)·UR%. Offset foglia predefinito −2°C (foglia più fresca dell\u2019aria sotto LED; misura con termometro IR per il valore reale). Fasce target: riferimenti tecnici comuni, da adattare a varietà e risposta della pianta. DLI=PPFD×ore×0,0036 mol/m²/giorno.')) + '</p>';
  }
  function renderVpdTool() {
    var v = el('view');
    v.innerHTML = '<button class="btn small secondary" id="vpd-back">← ' + esc(t('Indietro')) + '</button>' +
      '<h2>🌡️ ' + esc(t('Ambiente: VPD e DLI')) + '</h2>' +
      '<div class="card" id="vpd-card">' + vpdInputsHtml() + '</div>';
    el('vpd-back').onclick = function () {
      if (ui.vpdFrom === 'illuminazione') { ui.lightView = true; render(); return; }
      if (ui.vpdFrom === 'guida-zio') { ui.lgView = true; render(); return; }
      ui.calcTool = null; render();
    };
    bindVpdTool(v);
  }
  function openVpdTool(from) {
    ui.vpdFrom = from || 'hub';
    ui.lgView = false; ui.lightView = false; ui.co2View = false; ui.spaceView = false;
    ui.tab = 'calcolatori'; ui.calcTool = 'vpd';
    render();
  }
  function bindCalcHubOpen(root) {
    if (!root) return;
    root.querySelectorAll('[data-calc-hub-open]').forEach(function (b) {
      b.addEventListener('click', function () { ui.tab = 'calcolatori'; ui.calcTool = null; ui.lightView = false; ui.lgView = false; ui.spaceView = false; ui.co2View = false; render(); });
    });
  }
  function vpdCompute() {
    var airT = parseFloat(el('vpd-temp').value) || 0;
    var rh = Math.min(100, Math.max(0, parseFloat(el('vpd-rh').value) || 0));
    var off = parseFloat(el('vpd-offset').value);
    if (isNaN(off)) off = -2;
    var ppfd = parseFloat(el('vpd-ppfd').value) || 0;
    var hours = parseFloat(el('vpd-hours').value) || 0;
    var phaseId = el('vpd-phase').value;
    var vpd = CC.vpdLeafKpa(airT, rh, off);
    var dli = CC.dliMol(ppfd, hours);
    var vt = CC.VPD_TARGETS.find(function (x) { return x.id === phaseId; }) || CC.VPD_TARGETS[1];
    var dt = CC.DLI_TARGETS.find(function (x) { return x.id === (phaseId === 'cloni' ? 'cloni' : phaseId === 'vegetativa' ? 'vegetativa' : 'fioritura'); }) || CC.DLI_TARGETS[1];
    state.settings.vpd = { airTemp: airT, rh: rh, offset: off, ppfd: ppfd, hours: hours, phase: phaseId };
    Store.save(state);
    var vpdAir = CC.svpKpa(airT) * (1 - rh / 100);
    el('vpd-out').innerHTML =
      '<div class="kv"><span>' + esc(t('VPD foglia')) + '</span><strong>' + CC.fmtNum(Math.round(vpd * 100) / 100) + ' kPa</strong></div>' +
      '<div class="kv"><span>' + esc(t('VPD aria (foglia = aria)')) + '</span><span>' + CC.fmtNum(Math.round(vpdAir * 100) / 100) + ' kPa</span></div>' +
      '<div class="kv"><span>' + esc(t('Fascia {x}', { x: t(vt.label) })) + '</span><span>' + CC.fmtRange(vt.min, vt.max) + ' kPa · <strong>' + esc(t(CC.rangeStatus(vpd, vt.min, vt.max))) + '</strong></span></div>' +
      '<div class="kv"><span>DLI</span><strong>' + CC.fmtNum(Math.round(dli * 100) / 100) + ' ' + esc(t('mol/m²/giorno')) + '</strong></div>' +
      '<div class="kv"><span>' + esc(t('Fascia DLI {x}', { x: t(dt.label) })) + '</span><span>' + CC.fmtRange(dt.min, dt.max) + ' · <strong>' + esc(t(CC.rangeStatus(dli, dt.min, dt.max))) + '</strong></span></div>';
    var sum = el('vpd-summary');
    if (sum) sum.textContent = '· ' + t('VPD foglia') + ' ' + CC.fmtNum(Math.round(vpd * 100) / 100) + ' kPa · DLI ' + CC.fmtNum(Math.round(dli * 100) / 100) + ' ' + t('mol/m²/giorno');
    return { vpd: vpd, dli: dli, airT: airT, rh: rh, off: off, ppfd: ppfd, hours: hours, phaseLabel: t(vt.label) };
  }
  function bindVpdTool(v) {
    if (!el('vpd-temp')) return;
    ['vpd-temp', 'vpd-rh', 'vpd-offset', 'vpd-ppfd', 'vpd-hours', 'vpd-phase'].forEach(function (id) {
      el(id).addEventListener('input', vpdCompute); el(id).addEventListener('change', vpdCompute);
    });
    vpdCompute();
    bindGuideLinks(v);
    el('vpd-save').onclick = function () {
      var pid = el('vpd-plant').value;
      if (!pid) { toast(t('Scegli una pianta per salvare la misura')); return; }
      var r = vpdCompute();
      state.logs.push({ id: nid(), plantId: +pid, date: today(), type: 'osservazione', notes: t('Ambiente: {t}°C, UR {rh}%, VPD foglia {vpd} kPa ({phase}), PPFD {ppfd} × {h}h = DLI {dli} mol/m²/giorno', { t: CC.fmtNum(r.airT), rh: CC.fmtNum(r.rh), vpd: CC.fmtNum(Math.round(r.vpd * 100) / 100), phase: r.phaseLabel, ppfd: CC.fmtNum(r.ppfd), h: CC.fmtNum(r.hours), dli: CC.fmtNum(Math.round(r.dli * 100) / 100) }), waterLiters: null, ec: null, ph: null, photo: null });
      save(); toast(t('Misura salvata nel diario')); render();
    };
  }

  /* ---------- Panoramica ---------- */
  function latestPhotoLog(p) {
    var ph = state.logs.filter(function (l) { return l.plantId === p.id && l.photo; });
    ph.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.id - b.id); });
    return ph.length ? ph[ph.length - 1] : null;
  }
  function homePhaseText(p, c) {
    if (c.cw && c.cw.week) {
      if (c.cw.week.phase === 'fioritura') return t('Fioritura Sett. {n}', { n: c.cw.week.num });
      if (c.cw.week.phase === 'crescita') return t('Crescita Sett. {n}', { n: c.cw.week.num });
      return t('Fine ciclo');
    }
    return phaseLabel(p.phase);
  }
  function homePlantNextHtml(p, apps, td) {
    var mine = apps.filter(function (a) { return a.plantId === p.id; });
    var due = CC.dueList(mine, td);
    var next = CC.nextApplication(mine, td);
    var h = '';
    if (next) h += '<span class="home-next">' + esc(t('Prossima:')) + ' <strong>' + esc(next.product) + '</strong> · ' + esc(CC.relLabel(td, next.effDate)) + '</span>';
    else if (due.length) h += '<span class="home-next">' + esc(t('Da confermare:')) + ' <strong>' + due.length + '</strong> ' + esc(due.length === 1 ? t('applicazione') : t('applicazioni')) + '</span>';
    else h += '<span class="home-next muted">' + esc(t('Niente da fare oggi')) + '</span>';
    if (next && due.length) h += '<span class="muted small">🔔 ' + esc(t('Da confermare:')) + ' ' + due.length + '</span>';
    return h;
  }
  function homePlantsHtml(apps, td) {
    var h = '<div class="card home-plants"><h3 style="margin-top:0">🌱 ' + esc(t('Le mie piante')) + '</h3>';
    state.plants.forEach(function (p) {
      var c = plantCounters(p);
      var ph = latestPhotoLog(p);
      var thumb = ph ? '<img class="home-thumb" src="' + ph.photo + '" alt="' + esc(t('Ultima foto di {name}', { name: p.name })) + '">' : '<span class="home-thumb home-thumb-color" style="background:' + esc(p.color) + '" aria-hidden="true">🌱</span>';
      var days = [];
      if (c.giorno) days.push(t('Giorno {n}', { n: c.giorno }));
      if (c.giornoF && p.phase === 'fioritura') days.push(t('Giorno F{n}', { n: c.giornoF }));
      h += '<button type="button" class="home-plant" data-home-plant="' + p.id + '" style="border-left-color:' + esc(p.color) + '">' + thumb +
        '<span class="home-plant-main"><span class="home-plant-name">' + esc(p.name) + '</span>' +
        '<span class="muted small">' + esc(homePhaseText(p, c)) + (days.length ? ' · ' + days.join(' · ') : '') + '</span>' +
        homePlantNextHtml(p, apps, td) + '</span><span class="home-plant-arrow" aria-hidden="true">›</span></button>';
    });
    h += '</div>';
    return h;
  }
  function renderPanoramica() {
    var v = el('view');
    if (!state.plants.length) { v.innerHTML = '<h2>' + esc(t('Panoramica')) + '</h2>' + emptyStateHtml(); bindEmpty(); return; }
    var td = today();
    var apps = allApps();
    var due = CC.dueList(apps, td);
    var upcoming = CC.upcomingList(apps, td, 7);
    var next = CC.nextApplication(apps, td);
    var tasksDue = state.tasks.filter(function (x) { return !x.done && x.date && CC.diffDays(x.date, td) >= 0; });
    var cloneDue = CC.dueCloneChecks(state.cloneBatches, td);
    var postDue = CC.duePostHarvest(state.lots, td);
    var html = '<h2>' + esc(t('Panoramica')) + '</h2>' + homePlantsHtml(apps, td) + '<div id="update-strip-slot">' + updateStripHtml() + '</div>' + stockCardHtml() + co2BagCardHtml();
    if (cloneDue.length || postDue.length) {
      html += '<div class="card"><h3 style="margin-top:0">🌿 ' + esc(t('Cloni e post-raccolta')) + '</h3>';
      cloneDue.forEach(function (x) {
        var m = plantById(x.batch.motherId);
        html += '<div class="app-row"><strong>' + esc(x.check.label) + '</strong> ' + (m ? '<span class="chip" style="background:' + esc(m.color) + '">' + esc(m.name) + '</span>' : '') +
          '<div class="muted small">' + esc(t('Prelievo {d} · {n} cloni · radicati {r}', { d: CC.fmtDate(x.batch.date), n: x.batch.count, r: (x.batch.rootedCount || 0) })) + '</div>' +
          '<button class="btn small" data-clone-open="' + x.batch.motherId + '">' + esc(t('Apri madre')) + '</button></div>';
      });
      postDue.forEach(function (x) {
        var p = plantById(x.lot.plantId);
        html += '<div class="app-row"><strong>' + esc(x.label) + '</strong> ' + (p ? '<span class="chip" style="background:' + esc(p.color) + '">' + esc(p.name) + '</span>' : '') +
          '<div class="muted small">' + esc(t('Lotto raccolto {d}', { d: CC.fmtDate(x.lot.harvestDate) })) + ' · ' + esc(phaseLabel(x.lot.phase)) + '</div>' +
          '<button class="btn small" data-lot-open="' + x.lot.plantId + '">' + esc(t('Apri post-raccolta')) + '</button></div>';
      });
      html += '</div>';
    }
    if (due.length) {
      html += '<div class="card"><h3 style="margin-top:0">🔔 ' + esc(t('Da confermare ({n})', { n: due.length })) + '</h3>';
      state.plants.forEach(function (p) {
        var list = due.filter(function (a) { return a.plantId === p.id; });
        if (!list.length) return;
        html += '<div style="margin-top:10px"><span class="chip" style="background:' + esc(p.color) + '">' + esc(p.name) + '</span> <span class="muted small">' + esc(t('{n} applicazioni', { n: list.length })) + '</span> ' +
          '<button class="btn small secondary" data-group="confirm" data-plant="' + p.id + '">' + esc(t('Conferma tutte')) + '</button><button class="btn small secondary" data-group="skip" data-plant="' + p.id + '">' + esc(t('Salta tutte')) + '</button></div>';
        list.forEach(function (a) { html += appRowHtml(a, false); });
      });
      html += '</div>';
    }
    html += '<div class="card"><h3 style="margin-top:0">' + esc(t('Oggi')) + '</h3>';
    if (tasksDue.length) {
      tasksDue.forEach(function (x) {
        var p = x.plantId ? plantById(x.plantId) : null;
        html += '<div class="app-row"><strong>' + esc(x.title) + '</strong> ' + (p ? '<span class="chip" style="background:' + esc(p.color) + '">' + esc(p.name) + '</span>' : '') +
          '<div class="muted small">' + CC.fmtDate(x.date) + (x.repeatDays ? ' · ' + esc(t('ogni {n} giorni', { n: x.repeatDays })) : '') + '</div>' +
          '<button class="btn small" data-task-done="' + x.id + '">✓ ' + esc(t('Fatto')) + '</button><button class="btn small secondary" data-task-postpone="' + x.id + '">' + esc(t('Rimanda a domani')) + '</button></div>';
      });
    } else if (!due.length) {
      html += '<p class="muted">' + esc(t('Niente da fare oggi.')) + (next ? ' ' + esc(t('Prossima applicazione:')) + ' <strong>' + esc(next.product) + '</strong> ' + esc(t('per {name} il {d} ({rel}).', { name: plantById(next.plantId).name, d: CC.fmtDate(next.effDate), rel: CC.relLabel(td, next.effDate).toLowerCase() })) : '') + '</p>';
    } else {
      html += '<p class="muted">' + esc(t('Nessun promemoria manuale per oggi: guarda "Da confermare" qui sopra.')) + '</p>';
    }
    html += '</div>';
    if (upcoming.length) {
      html += '<div class="card"><h3 style="margin-top:0">' + esc(t('Prossimi 7 giorni')) + '</h3>';
      upcoming.forEach(function (a) { html += appRowHtml(a, true); });
      html += '</div>';
    }
    html += vpdSummaryCardHtml();
    v.innerHTML = html;
    bindCalcHubOpen(v);
    bindStockOpen(v);
    bindCo2Links(v);
    bindUpdateStrip();
    v.querySelectorAll('[data-home-plant]').forEach(function (b) { b.addEventListener('click', function () { ui.plantId = +b.dataset.homePlant; ui.tab = 'piante'; ui.plantTab = 'promemoria'; render(); }); });
    v.querySelectorAll('[data-clone-open]').forEach(function (b) { b.addEventListener('click', function () { ui.plantId = +b.dataset.cloneOpen; ui.tab = 'piante'; render(); }); });
    v.querySelectorAll('[data-lot-open]').forEach(function (b) { b.addEventListener('click', function () { ui.plantId = +b.dataset.lotOpen; ui.tab = 'piante'; ui.plantTab = 'postraccolta'; render(); }); });
    bindAppActions(v, apps);
    v.querySelectorAll('[data-group]').forEach(function (b) {
      b.addEventListener('click', function () {
        var pid = +b.dataset.plant;
        var list = due.filter(function (a) { return a.plantId === pid; });
        var p = plantById(pid);
        if (b.dataset.group === 'confirm') {
          confirmModal(t('Conferma tutte'), t('Segnare come fatte {n} applicazioni di {name}? Le voci di diario saranno create alle date previste.', { n: list.length, name: p.name }), t('Conferma tutte'), function () {
            list.forEach(function (a) { markDoneSilent(a); }); save(); render();
          });
        } else {
          confirmModal(t('Salta tutte'), t('Segnare come non fatte {n} applicazioni di {name}? Resteranno nel Ciclo completo come saltate.', { n: list.length, name: p.name }), t('Salta tutte'), function () {
            list.forEach(function (a) { state.states[a.key] = { status: 'skipped', date: today() }; }); save(); render();
          });
        }
      });
    });
    v.querySelectorAll('[data-task-done]').forEach(function (b) {
      b.addEventListener('click', function () {
        var x = state.tasks.find(function (y) { return y.id === +b.dataset.taskDone; });
        if (x.repeatDays) { x.date = CC.addDays(today(), x.repeatDays); } else x.done = true;
        if (x.plantId) state.logs.push({ id: nid(), plantId: x.plantId, date: today(), type: 'osservazione', notes: x.title, waterLiters: null, ec: null, ph: null });
        save(); render();
      });
    });
    v.querySelectorAll('[data-task-postpone]').forEach(function (b) {
      b.addEventListener('click', function () {
        var x = state.tasks.find(function (y) { return y.id === +b.dataset.taskPostpone; });
        x.date = CC.addDays(today(), 1); save(); render();
      });
    });
  }
  function markDoneSilent(app) {
    var plant = plantById(app.plantId);
    var d = CC.doseFor(app.cell, app.row, plant, null);
    var type = (app.doseBasis === 'pot_g' || app.doseBasis === 'substrate_g_l' || app.doseBasis === 'plant_g') ? 'top-dress' : 'concimazione';
    var log = { id: nid(), plantId: app.plantId, date: app.date, type: type, notes: app.product + ' — ' + d.text + (d.detail ? ' (' + d.detail + ')' : ''), waterLiters: null, ec: null, ph: null };
    state.logs.push(log);
    state.states[app.key] = { status: 'done', logId: log.id, date: app.date };
    var item = CC.findStockItem(state.inventory, app.brand, app.product);
    if (item) {
      var c = CC.consumptionFor(app, plant, CC.lastWaterLiters(state.logs, plant.id));
      var conv = c ? CC.convertAmount(c.amount, c.unit, item.unit) : null;
      if (conv != null && conv > 0) scaleStockForApp(app, app.date, conv);
    }
  }

  /* ---------- Piante ---------- */
  function plantCounters(p) {
    var td = today();
    var giorno = p.startDate ? CC.diffDays(p.startDate, td) + 1 : null;
    var giornoF = p.switchDate ? CC.diffDays(p.switchDate, td) + 1 : null;
    var cw = CC.currentWeek(p, state.segments, BRANDS, td);
    return { giorno: giorno, giornoF: giornoF, cw: cw };
  }
  function renderPiante() {
    var v = el('view');
    if (ui.plantId && plantById(ui.plantId)) { renderPlantDetail(plantById(ui.plantId)); return; }
    var html = '<h2>' + esc(t('Le Mie Piante')) + '</h2>';
    if (!state.plants.length) { v.innerHTML = html + emptyStateHtml(); bindEmpty(); return; }
    state.plants.forEach(function (p) {
      var c = plantCounters(p);
      html += '<div class="card plant-card" style="border-left-color:' + esc(p.color) + '" data-plant="' + p.id + '">' +
        '<div class="plant-head"><span class="plant-name">' + esc(p.name) + '</span><span class="tag">' + esc(phaseLabel(p.phase)) + '</span></div>' +
        '<div class="muted small">' + (p.strain ? esc(p.strain) + ' · ' : '') + (c.giorno ? t('Giorno {n}', { n: c.giorno }) : '') + (c.giornoF && p.phase === 'fioritura' ? ' · ' + t('Giorno F{n}', { n: c.giornoF }) : '') +
        (c.cw ? ' · ' + esc(c.cw.label) + ' (' + esc(c.cw.brand.name) + ')' : '') + '</div>' +
        '<div class="muted small">' + esc(t('{n} {unit}', { n: p.potCount, unit: p.potCount === 1 ? t('vaso') : t('vasi') })) + (p.potLiters ? ' × ' + CC.fmtNum(p.potLiters) + ' L = ' + CC.fmtNum(p.potCount * p.potLiters) + ' ' + esc(t('L di substrato')) : ' · ' + esc(t('litri vaso da impostare'))) + '</div></div>';
    });
    html += '<button class="btn" id="pl-new">+ ' + esc(t('Nuova pianta')) + '</button>';
    v.innerHTML = html;
    v.querySelectorAll('[data-plant]').forEach(function (c) { c.addEventListener('click', function () { ui.plantId = +c.dataset.plant; ui.plantTab = 'promemoria'; render(); }); });
    el('pl-new').onclick = function () { plantWizard(); };
  }

  function renderPlantDetail(p) {
    var v = el('view');
    var c = plantCounters(p);
    var apps = appsFor(p);
    var html = '<button class="btn small secondary" id="pd-back">← ' + esc(t('Piante')) + '</button>' +
      '<div class="card plant-card" style="border-left-color:' + esc(p.color) + '"><div class="plant-head"><span class="plant-name">' + esc(p.name) + '</span><span>' + (p.plantType ? '<span class="tag">' + esc(plantTypeLabel(p.plantType)) + '</span>' : '') + '<span class="tag">' + esc(phaseLabel(p.phase)) + '</span></span></div>' +
      (p.plantType === 'clone' && p.motherId && plantById(p.motherId) ? '<div class="muted small">' + esc(t('Clone di:')) + ' <strong>' + esc(plantById(p.motherId).name) + '</strong></div>' : '') +
      '<div class="muted small">' + (p.strain ? esc(p.strain) + ' · ' : '') + (c.giorno ? t('Giorno {n}', { n: c.giorno }) : '') + (c.giornoF && p.phase === 'fioritura' ? ' · ' + t('Giorno F{n}', { n: c.giornoF }) : '') + (c.cw ? ' · ' + esc(c.cw.label) + ' · ' + esc(c.cw.basisText) : '') + '</div>' +
      '<div class="muted small">' + esc(t('Inizio {d}', { d: CC.fmtDate(p.startDate) })) + (p.switchDate ? ' · Switch 12/12 ' + CC.fmtDate(p.switchDate) : '') + '</div>' +
      '<div style="margin-top:8px"><button class="btn small secondary" id="pd-edit">' + esc(t('Modifica pianta')) + '</button><button class="btn small secondary" id="pd-addlog">+ ' + esc(t('Nuova nota')) + '</button><button class="btn small danger" id="pd-del">' + esc(t('Elimina')) + '</button></div></div>';

    /* Vasi e piante */
    html += '<div class="card"><h3 style="margin-top:0">' + esc(t('Vasi e piante')) + '</h3>' +
      '<div class="kv"><span>' + esc(t('Numero vasi')) + '</span><strong>' + p.potCount + '</strong></div>' +
      '<div class="kv"><span>' + esc(t('Litri per vaso')) + '</span><strong>' + (p.potLiters ? CC.fmtNum(p.potLiters) + ' L' : esc(t('da impostare'))) + '</strong></div>' +
      '<div class="kv"><span>' + esc(t('Diametro interno')) + '</span><strong>' + (p.potDiameterCm ? CC.fmtNum(p.potDiameterCm) + ' cm' : '—') + '</strong></div>' +
      (p.potLiters ? '<div class="kv"><span>' + esc(t('Substrato totale')) + '</span><strong>' + esc(t('{n} vasi × {l} L = {tot} L', { n: p.potCount, l: CC.fmtNum(p.potLiters), tot: CC.fmtNum(p.potCount * p.potLiters) })) + '</strong></div>' : '<div class="warn-text">⚠ ' + esc(t('Imposta i litri del vaso per dosi esatte')) + '</div>') +
      '<button class="btn small secondary" id="pd-pots">' + esc(t('Modifica vasi')) + '</button></div>';

    /* Programma marca */
    var segs = state.segments.filter(function (s) { return s.plantId === p.id; }).sort(function (a, b) { return a.startDate < b.startDate ? -1 : 1; });
    html += '<div class="card"><h3 style="margin-top:0">' + esc(t('Programma marca')) + '</h3>';
    if (c.cw) {
      html += '<div class="kv"><span>' + esc(t('Marca in uso')) + '</span><strong>' + esc(c.cw.brand.name) + '</strong></div>' +
        '<div class="kv"><span>' + esc(t('Variante')) + '</span><strong>' + esc(variantLabel(c.cw.variant)) + '</strong></div>' +
        '<div class="kv"><span>' + esc(t('Settimana corrente')) + '</span><strong>' + esc(c.cw.label) + '</strong></div>' +
        '<div class="kv"><span>Switch</span><strong>' + esc(t(c.cw.switchIsReal ? 'reale {d}' : 'previsto {d}', { d: CC.fmtDate(c.cw.switchDate) })) + '</strong></div>';
    } else html += '<p class="muted">' + esc(t('Nessuna marca collegata: i promemoria automatici partono quando colleghi una marca.')) + '</p>';
    if (segs.length > 1) html += '<p class="small muted">' + esc(t('Segmenti:')) + ' ' + segs.map(function (s) { return esc(s.brand) + ' ' + esc(t('dal {d}', { d: CC.fmtShort(s.startDate) })); }).join(' · ') + '</p>';
    html += '<label>' + esc(t('Data switch 12/12 prevista')) + '</label><input type="date" id="pd-planned" value="' + (p.plannedSwitchDate || '') + '">' +
      '<button class="btn small" id="pd-changebrand">' + esc(c.cw ? t('Cambia marca') : t('Collega una marca')) + '</button></div>';

    /* Madri e cloni */
    html += '<div class="card"><h3 style="margin-top:0">' + esc(t('Madri e cloni')) + '</h3>' + mothersCardHtml(p) + '<div><button class="btn small secondary" data-guide-open="basi-trapianti-cloni">📖 ' + esc(t('Guida trapianti, cloni e madri')) + '</button></div></div>';

    /* Tabs pianta */
    html += '<div class="filter-row">' + [['promemoria', 'Promemoria'], ['ciclo', 'Ciclo completo'], ['diario', 'Diario'], ['foto', 'Foto'], ['postraccolta', 'Post-raccolta'], ['calendario', 'Calendario']].map(function (x) { return '<button data-ptab="' + x[0] + '"' + (ui.plantTab === x[0] ? ' class="on"' : '') + '>' + esc(t(x[1])) + '</button>'; }).join('') + '</div>';
    html += '<div id="pd-tabbody"></div>';
    v.innerHTML = html;
    el('pd-back').onclick = function () { ui.plantId = null; render(); };
    el('pd-edit').onclick = function () { plantWizard(p); };
    el('pd-pots').onclick = function () { plantWizard(p); };
    el('pd-addlog').onclick = function () { logModal(p); };
    el('pd-del').onclick = function () {
      confirmModal(t('Elimina pianta'), t('Eliminare {name} con diario e promemoria? L\u2019operazione non è reversibile.', { name: p.name }), t('Elimina'), function () {
        state.plants = state.plants.filter(function (x) { return x.id !== p.id; });
        state.logs = state.logs.filter(function (x) { return x.plantId !== p.id; });
        state.segments = state.segments.filter(function (x) { return x.plantId !== p.id; });
        state.tasks = state.tasks.filter(function (x) { return x.plantId !== p.id; });
        ui.plantId = null; save(); render();
      });
    };
    el('pd-planned').addEventListener('change', function () { p.plannedSwitchDate = this.value || null; save(); render(); });
    el('pd-changebrand').onclick = function () { changeBrandModal(p); };
    v.querySelectorAll('[data-ptab]').forEach(function (b) { b.addEventListener('click', function () { ui.plantTab = b.dataset.ptab; render(); }); });

    bindMothersCard(v, p);
    var body = el('pd-tabbody');
    if (ui.plantTab === 'promemoria') renderPlantReminders(body, p, apps);
    else if (ui.plantTab === 'ciclo') renderPlantCycle(body, p, apps);
    else if (ui.plantTab === 'diario') renderPlantDiary(body, p);
    else if (ui.plantTab === 'foto') renderPlantPhotos(body, p);
    else if (ui.plantTab === 'postraccolta') renderPlantPostHarvest(body, p);
    else renderPlantCalendar(body, p, apps);
  }

  /* ---------- Madri e cloni ---------- */
  function mothersCardHtml(p) {
    var batches = (state.cloneBatches || []).filter(function (b) { return b.motherId === p.id; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var clones = state.plants.filter(function (x) { return x.motherId === p.id; });
    var html = '';
    if (p.plantType === 'madre' || batches.length) {
      var st = CC.cloneStats(state.cloneBatches, p.id);
      html += '<div class="kv"><span>' + esc(t('Cloni prelevati')) + '</span><strong>' + st.taken + '</strong></div>' +
        '<div class="kv"><span>' + esc(t('Radicati')) + '</span><strong>' + st.rooted + (st.rate != null ? ' (' + st.rate + '%)' : '') + '</strong></div>';
      batches.forEach(function (b) {
        html += '<div class="app-row"><strong>' + esc(t('Prelievo {d}', { d: CC.fmtDate(b.date) })) + '</strong> · ' + esc(t('{n} cloni · radicati {r}', { n: b.count, r: (b.rootedCount || 0) })) +
          '<div class="muted small">' + CC.cloneCheckDates(b).map(function (c) { return esc(c.label) + ': ' + CC.fmtShort(c.date); }).join(' · ') + (b.notes ? ' · ' + esc(b.notes) : '') + '</div>' +
          '<button class="btn small secondary" data-batch-edit="' + b.id + '">' + esc(t('Modifica esito')) + '</button><button class="btn small secondary" data-batch-del="' + b.id + '">' + esc(t('Elimina')) + '</button></div>';
      });
      html += '<button class="btn small" id="mc-add">+ ' + esc(t('Registra prelievo cloni')) + '</button>';
    }
    if (clones.length) {
      html += '<p class="small muted" style="margin-top:8px">' + esc(t('Cloni collegati:')) + ' ' + clones.map(function (c) { return esc(c.name); }).join(', ') + '</p>';
    }
    if (p.plantType === 'clone') {
      var m = p.motherId ? plantById(p.motherId) : null;
      html += '<p class="small muted">' + esc(t('Questo è un clone')) + (m ? ' ' + esc(t('di')) + ' <strong>' + esc(m.name) + '</strong>' : ' ' + esc(t('(madre non collegata: imposta il collegamento in Modifica pianta)'))) + '.</p>';
    }
    if (!html) html = '<p class="small muted">' + esc(t('Imposta il tipo pianta (Madre/Clone/Da seme) in Modifica pianta per usare registro prelievi e promemoria radicazione (controlli a 7 e 14 giorni, modificabili).')) + '</p>';
    return html;
  }
  function bindMothersCard(v, p) {
    bindGuideLinks(v);
    var add = el('mc-add');
    if (add) add.onclick = function () { batchModal(p, null); };
    v.querySelectorAll('[data-batch-edit]').forEach(function (b) { b.addEventListener('click', function () { batchModal(p, (state.cloneBatches || []).find(function (x) { return x.id === +b.dataset.batchEdit; })); }); });
    v.querySelectorAll('[data-batch-del]').forEach(function (b) { b.addEventListener('click', function () { state.cloneBatches = state.cloneBatches.filter(function (x) { return x.id !== +b.dataset.batchDel; }); save(); render(); }); });
  }
  function batchModal(p, batch) {
    var b = batch || { date: today(), count: 4, rootedCount: 0, notes: '', check7Days: 7, check14Days: 14 };
    openModal('<h3>' + esc(batch ? t('Modifica prelievo') : t('Registra prelievo cloni')) + ' — ' + esc(p.name) + '</h3>' +
      '<label>' + esc(t('Data prelievo')) + '</label><input type="date" id="bm-date" value="' + b.date + '">' +
      '<div class="row2"><div><label>' + esc(t('Cloni prelevati')) + '</label><input type="number" id="bm-count" min="1" value="' + b.count + '"></div>' +
      '<div><label>' + esc(t('Radicati')) + '</label><input type="number" id="bm-rooted" min="0" value="' + (b.rootedCount || 0) + '"></div></div>' +
      '<div class="row2"><div><label>' + esc(t('Controllo 1 dopo (giorni)')) + '</label><input type="number" id="bm-c7" min="1" value="' + (b.check7Days != null ? b.check7Days : 7) + '"></div>' +
      '<div><label>' + esc(t('Controllo 2 dopo (giorni)')) + '</label><input type="number" id="bm-c14" min="1" value="' + (b.check14Days != null ? b.check14Days : 14) + '"></div></div>' +
      '<label>' + esc(t('Nota')) + '</label><input id="bm-notes" value="' + esc(b.notes || '') + '">' +
      '<button class="btn" id="bm-ok">' + esc(t('Salva')) + '</button><button class="btn secondary" id="bm-no">' + esc(t('Annulla')) + '</button>');
    el('bm-no').onclick = closeModal;
    el('bm-ok').onclick = function () {
      var data = { motherId: p.id, date: el('bm-date').value || today(), count: Math.max(1, parseInt(el('bm-count').value) || 1), rootedCount: Math.max(0, parseInt(el('bm-rooted').value) || 0), notes: el('bm-notes').value.trim(), check7Days: parseInt(el('bm-c7').value) || 7, check14Days: parseInt(el('bm-c14').value) || 14 };
      if (batch) Object.assign(batch, data);
      else {
        state.cloneBatches.push(Object.assign({ id: nid() }, data));
        state.logs.push({ id: nid(), plantId: p.id, date: data.date, type: 'cloni-semi', notes: t('Prelievo {n} cloni', { n: data.count }) + (data.notes ? ' · ' + data.notes : ''), waterLiters: null, ec: null, ph: null, photo: null });
      }
      save(); closeModal(); toast(t('Prelievo registrato')); render();
    };
  }

  /* ---------- Diario fotografico ---------- */
  function resizePhoto(file, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 1280;
        var scale = Math.min(1, max / Math.max(img.width, img.height));
        var canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        cb(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = function () { toast(t('Immagine non leggibile')); cb(null); };
      img.src = reader.result;
    };
    reader.onerror = function () { toast(t('Lettura foto non riuscita')); cb(null); };
    reader.readAsDataURL(file);
  }
  function renderPlantPhotos(body, p) {
    var photos = state.logs.filter(function (l) { return l.plantId === p.id && l.photo; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var html = '<div class="card"><h3 style="margin-top:0">' + esc(t('Diario fotografico')) + '</h3><button class="btn small" id="ph-add">📷 ' + esc(t('Aggiungi foto')) + '</button>';
    if (!photos.length) html += '<p class="muted">' + esc(t('Nessuna foto ancora: aggiungila da una nota del diario o con il pulsante qui sopra.')) + '</p>';
    if (photos.length >= 2) {
      var first = photos[0], last = photos[photos.length - 1];
      html += '<h3>' + esc(t('Confronto prima / ultima')) + '</h3><div class="photo-compare">' +
        '<figure><img src="' + first.photo + '" alt="' + esc(t('Prima foto')) + '"><figcaption>' + CC.fmtDate(first.date) + '</figcaption></figure>' +
        '<figure><img src="' + last.photo + '" alt="' + esc(t('Ultima foto')) + '"><figcaption>' + CC.fmtDate(last.date) + '</figcaption></figure></div>';
    }
    html += '<div class="photo-grid">' + photos.map(function (l) {
      return '<figure class="photo-item"><img src="' + l.photo + '" alt="' + esc(t('Foto {d}', { d: CC.fmtDate(l.date) })) + '"><figcaption>' + CC.fmtShort(l.date) + (l.notes ? ' · ' + esc(l.notes.slice(0, 60)) : '') + '</figcaption>' +
        '<button class="btn small secondary" data-photodel="' + l.id + '">' + esc(t('Elimina foto')) + '</button></figure>';
    }).join('') + '</div>' +
      '<p class="small muted">' + esc(t('Le foto sono ridotte a max 1280 px e incluse nel backup JSON: con molte foto il file di backup cresce (avviso oltre circa 20 MB).')) + '</p></div>';
    body.innerHTML = html;
    el('ph-add').onclick = function () { logModal(p, true); };
    body.querySelectorAll('[data-photodel]').forEach(function (b) { b.addEventListener('click', function () { var l = state.logs.find(function (x) { return x.id === +b.dataset.photodel; }); if (l) l.photo = null; save(); render(); }); });
  }

  /* ---------- Post-raccolta ---------- */
  function renderPlantPostHarvest(body, p) {
    var lots = (state.lots || []).filter(function (l) { return l.plantId === p.id; }).sort(function (a, b) { return a.harvestDate < b.harvestDate ? 1 : -1; });
    var html = '<div class="card"><h3 style="margin-top:0">' + esc(t('Essiccazione e concia')) + '</h3>' +
      '<p class="small muted">' + esc(t('Schema burping comune dichiarato e modificabile dai dati del lotto: giornaliero la prima settimana, a giorni alterni fino al giorno 21, poi settimanale. Dettagli nelle guide di raccolta e concia:')) + '</p>' +
      '<div><button class="btn small secondary" data-guide-open="raccolta-essiccazione">📖 ' + esc(t('Guida essiccazione')) + '</button><button class="btn small secondary" data-guide-open="raccolta-concia">📖 ' + esc(t('Guida concia')) + '</button><button class="btn small secondary" data-guide-open="raccolta-conservazione-avanzata">📖 ' + esc(t('Conservazione avanzata')) + '</button></div>' +
      '<button class="btn small" id="lot-new">+ ' + esc(t('Nuovo lotto da raccolta')) + '</button>';
    if (!lots.length) html += '<p class="muted">' + esc(t('Nessun lotto: creane uno alla raccolta per seguire essiccazione, barattoli e resa.')) + '</p>';
    lots.forEach(function (lot) {
      var y = CC.lotYield(lot);
      var nb = CC.nextBurp(lot, today());
      html += '<div class="app-row"><strong>' + esc(t('Lotto {d}', { d: CC.fmtDate(lot.harvestDate) })) + '</strong> <span class="tag">' + esc(phaseLabel(lot.phase)) + '</span>' +
        '<div class="muted small">' + [lot.freshWeightG ? t('fresco {w} g', { w: CC.fmtNum(lot.freshWeightG) }) : '', lot.dryWeightG ? t('secco {w} g', { w: CC.fmtNum(lot.dryWeightG) }) : '', y ? t('resa secca {p}% (calo {l}%)', { p: CC.fmtNum(y.dryPct), l: CC.fmtNum(y.lossPct) }) : '', lot.cureStart ? t('concia dal {d}', { d: CC.fmtShort(lot.cureStart) }) : '', nb ? t('prossimo burping {d} (giorno {n})', { d: CC.fmtShort(nb.date), n: nb.day }) : ''].filter(Boolean).map(esc).join(' · ') + '</div>' +
        ((lot.readings || []).length ? '<div class="small">' + esc(t('Ultima lettura:')) + ' ' + esc(lot.readings[lot.readings.length - 1].date) + ' · ' + (lot.readings[lot.readings.length - 1].temp != null ? CC.fmtNum(lot.readings[lot.readings.length - 1].temp) + '°C · ' : '') + esc(t('UR')) + ' ' + CC.fmtNum(lot.readings[lot.readings.length - 1].rh) + '%</div>' : '') +
        ((lot.jars || []).length ? '<div class="small">' + esc(t('Barattoli:')) + ' ' + lot.jars.map(function (j) { var lastR = (j.readings || []).length ? j.readings[j.readings.length - 1] : null; return esc(j.label || t('Barattolo')) + (lastR ? ' ' + t('UR') + ' ' + CC.fmtNum(lastR.rh) + '%' : ''); }).join(' · ') + '</div>' : '') +
        '<div style="margin-top:6px"><button class="btn small secondary" data-lot-read="' + lot.id + '">' + esc(t('Registra T/UR')) + '</button>' +
        (lot.phase === 'essiccazione' ? '<button class="btn small secondary" data-lot-cure="' + lot.id + '">' + esc(t('Inizia concia')) + '</button>' : '') +
        (lot.phase === 'concia' ? '<button class="btn small" data-lot-burp="' + lot.id + '">✓ ' + esc(t('Burping fatto')) + '</button><button class="btn small secondary" data-lot-jar="' + lot.id + '">+ ' + esc(t('Barattolo/UR')) + '</button><button class="btn small secondary" data-lot-close="' + lot.id + '">' + esc(t('Concludi lotto')) + '</button>' : '') +
        '<button class="btn small secondary" data-lot-edit="' + lot.id + '">' + esc(t('Modifica')) + '</button><button class="btn small secondary" data-lot-del="' + lot.id + '">' + esc(t('Elimina')) + '</button></div></div>';
    });
    html += '</div>';
    body.innerHTML = html;
    bindGuideLinks(body);
    el('lot-new').onclick = function () { lotModal(p, null); };
    body.querySelectorAll('[data-lot-edit]').forEach(function (b) { b.addEventListener('click', function () { lotModal(p, state.lots.find(function (x) { return x.id === +b.dataset.lotEdit; })); }); });
    body.querySelectorAll('[data-lot-del]').forEach(function (b) { b.addEventListener('click', function () { state.lots = state.lots.filter(function (x) { return x.id !== +b.dataset.lotDel; }); save(); render(); }); });
    body.querySelectorAll('[data-lot-read]').forEach(function (b) { b.addEventListener('click', function () { readingModal(state.lots.find(function (x) { return x.id === +b.dataset.lotRead; })); }); });
    body.querySelectorAll('[data-lot-cure]').forEach(function (b) { b.addEventListener('click', function () { var lot = state.lots.find(function (x) { return x.id === +b.dataset.lotCure; }); lot.phase = 'concia'; lot.cureStart = today(); p.phase = 'concia'; p.phaseStartDate = today(); save(); toast(t('Concia iniziata')); render(); }); });
    body.querySelectorAll('[data-lot-burp]').forEach(function (b) { b.addEventListener('click', function () { var lot = state.lots.find(function (x) { return x.id === +b.dataset.lotBurp; }); lot.burps = lot.burps || []; lot.burps.push({ date: today() }); state.logs.push({ id: nid(), plantId: p.id, date: today(), type: 'osservazione', notes: t('Burping barattoli (lotto {d})', { d: CC.fmtShort(lot.harvestDate) }), waterLiters: null, ec: null, ph: null, photo: null }); save(); toast(t('Burping registrato')); render(); }); });
    body.querySelectorAll('[data-lot-jar]').forEach(function (b) { b.addEventListener('click', function () { jarModal(state.lots.find(function (x) { return x.id === +b.dataset.lotJar; })); }); });
    body.querySelectorAll('[data-lot-close]').forEach(function (b) { b.addEventListener('click', function () { var lot = state.lots.find(function (x) { return x.id === +b.dataset.lotClose; }); lot.phase = 'concluso'; save(); toast(t('Lotto concluso')); render(); }); });
  }
  function lotModal(p, lot) {
    var l = lot || { harvestDate: today(), freshWeightG: '', dryWeightG: '', notes: '' };
    openModal('<h3>' + esc(lot ? t('Modifica lotto') : t('Nuovo lotto post-raccolta')) + ' — ' + esc(p.name) + '</h3>' +
      '<label>' + esc(t('Data raccolta')) + '</label><input type="date" id="lot-date" value="' + (l.harvestDate || today()) + '">' +
      '<div class="row2"><div><label>' + esc(t('Peso fresco g (facoltativo)')) + '</label><input type="number" step="0.1" id="lot-fresh" value="' + (l.freshWeightG != null ? l.freshWeightG : '') + '"></div>' +
      '<div><label>' + esc(t('Peso secco finale g')) + '</label><input type="number" step="0.1" id="lot-dry" value="' + (l.dryWeightG != null ? l.dryWeightG : '') + '"></div></div>' +
      '<label>' + esc(t('Nota')) + '</label><input id="lot-notes" value="' + esc(l.notes || '') + '">' +
      '<button class="btn" id="lot-ok">' + esc(t('Salva')) + '</button><button class="btn secondary" id="lot-no">' + esc(t('Annulla')) + '</button>');
    el('lot-no').onclick = closeModal;
    el('lot-ok').onclick = function () {
      var data = { plantId: p.id, harvestDate: el('lot-date').value || today(), freshWeightG: el('lot-fresh').value ? parseFloat(el('lot-fresh').value) : null, dryWeightG: el('lot-dry').value ? parseFloat(el('lot-dry').value) : null, notes: el('lot-notes').value.trim() };
      if (lot) Object.assign(lot, data);
      else {
        state.lots.push(Object.assign({ id: nid(), phase: 'essiccazione', cureStart: null, readings: [], jars: [], burps: [] }, data));
        state.logs.push({ id: nid(), plantId: p.id, date: data.harvestDate, type: 'raccolta', notes: t('Raccolta') + (data.freshWeightG ? ' · ' + t('fresco {w} g', { w: data.freshWeightG }) : ''), waterLiters: null, ec: null, ph: null, photo: null });
        p.phase = 'essiccazione'; p.phaseStartDate = data.harvestDate;
      }
      save(); closeModal(); toast(t('Lotto salvato')); render();
    };
  }
  function readingModal(lot) {
    openModal('<h3>' + esc(t('Registra temperatura e umidità')) + '</h3>' +
      '<div class="row2"><div><label>' + esc(t('Temperatura °C')) + '</label><input type="number" step="0.1" id="rd-temp"></div>' +
      '<div><label>' + esc(t('Umidità relativa %')) + '</label><input type="number" step="1" id="rd-rh"></div></div>' +
      '<p class="small muted">' + esc(t('Riferimenti essiccazione: circa 18–21°C e 50–55% UR (OSU Extension); concia: 58–62% UR. Controlla anche odore e muffa.')) + '</p>' +
      '<button class="btn" id="rd-ok">' + esc(t('Salva lettura')) + '</button><button class="btn secondary" id="rd-no">' + esc(t('Annulla')) + '</button>');
    el('rd-no').onclick = closeModal;
    el('rd-ok').onclick = function () {
      lot.readings = lot.readings || [];
      lot.readings.push({ date: today(), temp: el('rd-temp').value ? parseFloat(el('rd-temp').value) : null, rh: el('rd-rh').value ? parseFloat(el('rd-rh').value) : null });
      save(); closeModal(); toast(t('Lettura registrata')); render();
    };
  }
  function jarModal(lot) {
    openModal('<h3>' + esc(t('Barattolo e umidità')) + '</h3>' +
      '<label>' + esc(t('Nome barattolo')) + '</label><input id="jar-label" placeholder="' + esc(t('es. Barattolo 1')) + '">' +
      '<label>' + esc(t('Umidità nel barattolo %')) + '</label><input type="number" step="1" id="jar-rh">' +
      '<p class="small muted">' + esc(t('Fascia di concia comune: 58–62% UR. Se è sopra, burping più frequenti; se è sotto, la concia rallenta.')) + '</p>' +
      '<button class="btn" id="jar-ok">' + esc(t('Salva')) + '</button><button class="btn secondary" id="jar-no">' + esc(t('Annulla')) + '</button>');
    el('jar-no').onclick = closeModal;
    el('jar-ok').onclick = function () {
      var label = el('jar-label').value.trim() || t('Barattolo {n}', { n: ((lot.jars || []).length + 1) });
      lot.jars = lot.jars || [];
      var jar = lot.jars.find(function (j) { return j.label === label; });
      if (!jar) { jar = { id: nid(), label: label, readings: [] }; lot.jars.push(jar); }
      if (el('jar-rh').value) jar.readings.push({ date: today(), rh: parseFloat(el('jar-rh').value) });
      save(); closeModal(); toast(t('Barattolo aggiornato')); render();
    };
  }

  function renderPlantReminders(body, p, apps) {
    var td = today();
    var due = CC.dueList(apps, td);
    var upcoming = CC.upcomingList(apps, td, 7);
    var tasks = state.tasks.filter(function (x) { return x.plantId === p.id && !x.done; });
    var html = '<div class="card"><h3 style="margin-top:0">' + esc(t('Da confermare ({n})', { n: due.length })) + '</h3>';
    if (!due.length) html += '<p class="muted">' + esc(t('Niente da confermare.')) + '</p>';
    due.forEach(function (a) { html += appRowHtml(a, false); });
    html += '</div><div class="card"><h3 style="margin-top:0">' + esc(t('Prossimi 7 giorni')) + '</h3>';
    if (!upcoming.length) html += '<p class="muted">' + esc(t('Nessuna applicazione nei prossimi 7 giorni.')) + '</p>';
    upcoming.forEach(function (a) { html += appRowHtml(a, false); });
    html += '</div><div class="card"><h3 style="margin-top:0">' + esc(t('Promemoria manuali')) + '</h3>';
    tasks.forEach(function (x) {
      html += '<div class="app-row"><strong>' + esc(x.title) + '</strong><div class="muted small">' + CC.fmtDate(x.date) + (x.repeatDays ? ' · ' + esc(t('ogni {n} giorni', { n: x.repeatDays })) : '') + '</div>' +
        '<button class="btn small" data-tdone="' + x.id + '">✓ ' + esc(t('Fatto')) + '</button><button class="btn small secondary" data-tdel="' + x.id + '">' + esc(t('Elimina')) + '</button></div>';
    });
    html += '<label>' + esc(t('Nuovo promemoria')) + '</label><input id="tk-title" placeholder="' + esc(t('es. Controllo umidità')) + '"><div class="row2"><div><label>' + esc(t('Data')) + '</label><input type="date" id="tk-date" value="' + td + '"></div><div><label>' + esc(t('Ripeti ogni (giorni, vuoto = una volta)')) + '</label><input type="number" id="tk-repeat" min="1" placeholder="' + esc(t('es. 3')) + '"></div></div>' +
      '<button class="btn small" id="tk-add">' + esc(t('Aggiungi promemoria')) + '</button></div>';
    body.innerHTML = html;
    bindAppActions(body, apps);
    el('tk-add').onclick = function () {
      var title = el('tk-title').value.trim(); if (!title) { toast(t('Scrivi il promemoria')); return; }
      state.tasks.push({ id: nid(), plantId: p.id, title: title, date: el('tk-date').value || td, repeatDays: el('tk-repeat').value ? parseInt(el('tk-repeat').value) : null, done: false });
      save(); render();
    };
    body.querySelectorAll('[data-tdone]').forEach(function (b) { b.addEventListener('click', function () { var x = state.tasks.find(function (y) { return y.id === +b.dataset.tdone; }); if (x.repeatDays) x.date = CC.addDays(today(), x.repeatDays); else x.done = true; state.logs.push({ id: nid(), plantId: p.id, date: today(), type: 'osservazione', notes: x.title, waterLiters: null, ec: null, ph: null }); save(); render(); }); });
    body.querySelectorAll('[data-tdel]').forEach(function (b) { b.addEventListener('click', function () { state.tasks = state.tasks.filter(function (y) { return y.id !== +b.dataset.tdel; }); save(); render(); }); });
  }

  function renderPlantCycle(body, p, apps) {
    var td = today();
    var html = '<div class="card"><h3 style="margin-top:0">' + esc(t('Ciclo completo')) + '</h3><p class="small muted">' + esc(t('Tutte le applicazioni fino a Fine ciclo, con la marca attiva a ogni data.')) + '</p>';
    var lastSeg = null, lastWeek = null;
    apps.forEach(function (a) {
      if (a.segmentId !== lastSeg) { html += '<h3>' + esc(a.brand) + ' — ' + esc(t(a.variant)) + '</h3>'; lastSeg = a.segmentId; lastWeek = null; }
      if (a.weekLabel !== lastWeek) { html += '<div class="muted small" style="margin-top:8px"><strong>' + esc(a.weekLabel) + '</strong> · ' + esc(t('dal {d}', { d: CC.fmtDate(a.date) })) + ' · ' + CC.relLabel(td, a.date) + ' · ' + esc(a.basisText) + '</div>'; lastWeek = a.weekLabel; }
      if (a.status === 'done') html += '<div class="app-row">✓ <strong>' + esc(a.product) + '</strong> ' + doseHtml(a) + ' <span class="tag">' + esc(t('Fatto {d}', { d: CC.fmtShort(a.state.date || a.date) })) + '</span></div>';
      else if (a.status === 'skipped') html += '<div class="app-row"><span class="muted">— <strong>' + esc(a.product) + '</strong> ' + doseHtml(a) + ' <span class="tag">' + esc(t('Saltata')) + '</span></span> <button class="btn small secondary" data-act="restore" data-key="' + esc(a.key) + '">' + esc(t('Ripristina')) + '</button></div>';
      else html += appRowHtml(a, false);
    });
    if (!apps.length) html += '<p class="muted">' + esc(t('Collega una marca per vedere il ciclo completo.')) + '</p>';
    html += '</div>';
    body.innerHTML = html;
    bindAppActions(body, apps);
  }

  function renderPlantDiary(body, p) {
    var logs = state.logs.filter(function (l) { return l.plantId === p.id; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var html = '<div class="card"><h3 style="margin-top:0">' + esc(t('Diario')) + '</h3><button class="btn small" id="dy-add">+ ' + esc(t('Nuova nota')) + '</button>';
    if (!logs.length) html += '<p class="muted">' + esc(t('Nessuna voce ancora.')) + '</p>';
    logs.forEach(function (l) {
      html += '<div class="app-row"><span class="tag">' + esc(logTypeLabel(l.type)) + '</span> <strong>' + CC.fmtDate(l.date) + '</strong>' +
        '<div>' + esc(l.notes) + '</div>' + (l.photo ? '<img class="photo-thumb" src="' + l.photo + '" alt="' + esc(t('Foto diario {d}', { d: CC.fmtDate(l.date) })) + '">' : '') +
        '<div class="muted small">' + [l.waterLiters ? CC.fmtNum(l.waterLiters) + ' L' : '', l.ec != null ? 'EC ' + CC.fmtNum(l.ec) : '', l.ph != null ? 'pH ' + CC.fmtNum(l.ph) : ''].filter(Boolean).join(' · ') + '</div>' +
        '<button class="btn small secondary" data-logdel="' + l.id + '">' + esc(t('Elimina')) + '</button></div>';
    });
    html += '</div>';
    body.innerHTML = html;
    el('dy-add').onclick = function () { logModal(p); };
    body.querySelectorAll('[data-logdel]').forEach(function (b) { b.addEventListener('click', function () { state.logs = state.logs.filter(function (x) { return x.id !== +b.dataset.logdel; }); save(); render(); }); });
  }

  function logModal(p, photoFirst) {
    var photoData = null;
    openModal('<h3>' + esc(t('Nuova nota')) + ' — ' + esc(p.name) + '</h3>' +
      '<label>' + esc(t('Categoria')) + '</label><select id="lm-type">' + Object.keys(LOG_TYPES).map(function (k) { return '<option value="' + k + '">' + esc(logTypeLabel(k)) + '</option>'; }).join('') + '</select>' +
      '<label>' + esc(t('Data')) + '</label><input type="date" id="lm-date" value="' + today() + '">' +
      '<label>' + esc(t('Nota')) + '</label><textarea id="lm-notes" rows="3"></textarea>' +
      '<label>' + esc(t('Foto (fotocamera o galleria, facoltativa)')) + '</label><input type="file" id="lm-photo" accept="image/*" capture="environment">' +
      '<div id="lm-photo-prev"></div>' +
      '<div class="row2"><div><label>' + esc(t('Litri acqua')) + '</label><input type="number" step="0.1" id="lm-water"></div><div><label>EC</label><input type="number" step="0.1" id="lm-ec"></div></div>' +
      '<label>pH</label><input type="number" step="0.1" id="lm-ph">' +
      '<button class="btn" id="lm-ok">' + esc(t('Salva nota')) + '</button><button class="btn secondary" id="lm-no">' + esc(t('Annulla')) + '</button>');
    el('lm-photo').addEventListener('change', function () {
      var f = this.files && this.files[0]; if (!f) return;
      resizePhoto(f, function (dataUrl) {
        photoData = dataUrl;
        if (dataUrl) el('lm-photo-prev').innerHTML = '<img class="photo-thumb" src="' + dataUrl + '" alt="' + esc(t('Anteprima foto')) + '">';
      });
    });
    if (photoFirst) el('lm-type').value = 'osservazione';
    el('lm-no').onclick = closeModal;
    el('lm-ok').onclick = function () {
      var type = el('lm-type').value, date = el('lm-date').value || today();
      state.logs.push({ id: nid(), plantId: p.id, date: date, type: type, notes: el('lm-notes').value.trim(), waterLiters: el('lm-water').value ? parseFloat(el('lm-water').value) : null, ec: el('lm-ec').value ? parseFloat(el('lm-ec').value) : null, ph: el('lm-ph').value ? parseFloat(el('lm-ph').value) : null, photo: photoData });
      if (type === 'switch') { p.switchDate = date; p.phase = 'fioritura'; p.phaseStartDate = date; }
      if (type === 'raccolta') { p.phase = 'essiccazione'; p.phaseStartDate = date; }
      save(); closeModal(); render();
    };
  }

  function renderPlantCalendar(body, p, apps) {
    var td = today();
    var base = ui.calMonth || td.slice(0, 7);
    var y = +base.slice(0, 4), m = +base.slice(5, 7);
    var first = new Date(Date.UTC(y, m - 1, 1));
    var startDow = (first.getUTCDay() + 6) % 7;
    var daysIn = new Date(Date.UTC(y, m, 0)).getUTCDate();
    var logsByDay = {}, appsByDay = {};
    state.logs.filter(function (l) { return l.plantId === p.id; }).forEach(function (l) { (logsByDay[l.date] = logsByDay[l.date] || []).push(l); });
    apps.forEach(function (a) { (appsByDay[a.effDate] = appsByDay[a.effDate] || []).push(a); });
    var html = '<div class="card"><h3 style="margin-top:0">' + esc(t('Calendario')) + '</h3><div style="display:flex;justify-content:space-between;align-items:center"><button class="btn small secondary" id="cal-prev">←</button><strong>' + esc(CC.monthLabel(y, m)) + '</strong><button class="btn small secondary" id="cal-next">→</button></div><div class="cal">';
    CC.weekdaysShort().forEach(function (d) { html += '<div class="dow">' + esc(d) + '</div>'; });
    for (var i = 0; i < startDow; i++) html += '<div></div>';
    for (var d = 1; d <= daysIn; d++) {
      var iso = base + '-' + String(d).padStart(2, '0');
      var dots = '';
      if (logsByDay[iso]) dots += '<span class="dot" style="background:' + esc(p.color) + '"></span>';
      if (appsByDay[iso]) dots += '<span class="dot" style="background:#f59e0b"></span>';
      html += '<div class="day' + (iso === td ? ' today' : '') + (ui.calDay === iso ? ' sel' : '') + '" data-day="' + iso + '">' + d + '<div class="dots">' + dots + '</div></div>';
    }
    html += '</div><div id="cal-detail" style="margin-top:10px"></div></div>';
    body.innerHTML = html;
    function showDay(iso) {
      ui.calDay = iso;
      var h = '<strong>' + CC.fmtDate(iso) + '</strong>';
      (logsByDay[iso] || []).forEach(function (l) { h += '<div class="app-row"><span class="tag">' + esc(logTypeLabel(l.type)) + '</span> ' + esc(l.notes) + '</div>'; });
      (appsByDay[iso] || []).forEach(function (a) { h += appRowHtml(a, false); });
      if (!logsByDay[iso] && !appsByDay[iso]) h += '<p class="muted">' + esc(t('Nessuna attività.')) + '</p>';
      el('cal-detail').innerHTML = h;
      bindAppActions(el('cal-detail'), apps);
      body.querySelectorAll('.day').forEach(function (x) { x.classList.toggle('sel', x.dataset.day === iso); });
    }
    body.querySelectorAll('.day').forEach(function (x) { x.addEventListener('click', function () { showDay(x.dataset.day); }); });
    el('cal-prev').onclick = function () { var mm = m - 1, yy = y; if (mm < 1) { mm = 12; yy--; } ui.calMonth = yy + '-' + String(mm).padStart(2, '0'); render(); };
    el('cal-next').onclick = function () { var mm = m + 1, yy = y; if (mm > 12) { mm = 1; yy++; } ui.calMonth = yy + '-' + String(mm).padStart(2, '0'); render(); };
    showDay(ui.calDay && ui.calDay.slice(0, 7) === base ? ui.calDay : td);
  }

  function changeBrandModal(p) {
    var cw = CC.currentWeek(p, state.segments, BRANDS, today());
    openModal('<h3>' + esc(cw ? t('Cambia marca') : t('Collega una marca')) + ' — ' + esc(p.name) + '</h3>' +
      '<label>' + esc(t('Marca')) + '</label><select id="cb-brand">' + BRANDS.map(function (b) { return '<option value="' + esc(b.name) + '">' + esc(b.name) + '</option>'; }).join('') + '</select>' +
      '<label>' + esc(t('Variante')) + '</label><select id="cb-variant"></select>' +
      '<label>' + esc(t('Da quando vale')) + '</label><input type="date" id="cb-date" value="' + today() + '">' +
      '<label>' + esc(t('Settimana di partenza nella nuova tabella')) + '</label><select id="cb-week"></select>' +
      '<div id="cb-summary" class="note-box"></div>' +
      '<p class="small muted">' + esc(t('Cambiare marca a ciclo in corso è una tua scelta: le applicazioni già registrate non cambiano, i nuovi promemoria usano la nuova marca dalla data scelta.')) + '</p>' +
      '<button class="btn" id="cb-ok">' + esc(t('Conferma')) + '</button><button class="btn secondary" id="cb-no">' + esc(t('Annulla')) + '</button>');
    function refresh() {
      var bn = el('cb-brand').value;
      el('cb-variant').innerHTML = variantOptions(bn);
      el('cb-week').innerHTML = weekOptions(bn, el('cb-variant').value);
      if (cw) {
        var fv = CC.findVariant(BRANDS, bn, el('cb-variant').value);
        var idx = Math.min(cw.week.index, fv.variant.vegWeeks + fv.variant.flowerWeeks - 1);
        el('cb-week').value = idx;
      }
      summary();
    }
    function summary() {
      var bn = el('cb-brand').value, vn = el('cb-variant').value, wk = parseInt(el('cb-week').value) || 0, dt = el('cb-date').value || today();
      var fv = CC.findVariant(BRANDS, bn, vn);
      var lbl = wk < fv.variant.vegWeeks ? t('Crescita {n}', { n: wk + 1 }) : t('Fioritura {n}', { n: wk - fv.variant.vegWeeks + 1 });
      el('cb-summary').innerHTML = esc(t('Dal')) + ' <strong>' + CC.fmtDate(dt) + '</strong> ' + esc(t('userai')) + ' <strong>' + esc(bn) + ' — ' + esc(t(vn)) + '</strong> ' + esc(t('partendo da')) + ' <strong>' + esc(lbl) + '</strong>.';
    }
    el('cb-brand').addEventListener('change', refresh);
    el('cb-variant').addEventListener('change', function () { el('cb-week').innerHTML = weekOptions(el('cb-brand').value, this.value); summary(); });
    el('cb-week').addEventListener('change', summary);
    el('cb-date').addEventListener('change', summary);
    refresh();
    el('cb-no').onclick = closeModal;
    el('cb-ok').onclick = function () {
      state.segments.push({ id: nid(), plantId: p.id, brand: el('cb-brand').value, variant: el('cb-variant').value, startDate: el('cb-date').value || today(), startWeek: parseInt(el('cb-week').value) || 0 });
      save(); closeModal(); toast(t('Programma marca aggiornato')); render();
    };
  }


  /* ---------- Magazzino prodotti (v1.21) ---------- */
  function stockStatusTag(item) {
    var st = CC.stockStatus(item);
    if (st === 'esaurito') return '<span class="tag red">' + esc(t('Esaurito')) + '</span>';
    if (st === 'basso') return '<span class="tag amber">' + esc(t('Basso')) + '</span>';
    return '<span class="tag">' + esc(t('Ok')) + '</span>';
  }
  function stockCardHtml() {
    var low = CC.lowStockItems(state.inventory);
    if (!state.inventory.length) {
      return '<div class="card"><h3 style="margin-top:0">📦 ' + esc(t('Magazzino prodotti')) + '</h3>' +
        '<p class="small muted">' + esc(t('Segna i prodotti che hai in casa: quando segni un’applicazione come fatta, la dose viene scalata da sola.')) + '</p>' +
        '<button class="btn small" data-stock-open>' + esc(t('Apri il magazzino')) + '</button></div>';
    }
    if (!low.length) {
      return '<div class="card"><h3 style="margin-top:0">📦 ' + esc(t('Magazzino prodotti')) + '</h3>' +
        '<p class="small muted">' + esc(t('{n} prodotti in magazzino, nessuna scorta bassa.', { n: state.inventory.length })) + '</p>' +
        '<button class="btn small secondary" data-stock-open>' + esc(t('Apri il magazzino')) + '</button></div>';
    }
    var h = '<div class="card"><h3 style="margin-top:0">📦 ' + esc(t('Magazzino: {n} prodotti da ricomprare', { n: low.length })) + '</h3>';
    low.forEach(function (it) {
      h += '<div class="app-row"><strong>' + esc(it.product) + '</strong> <span class="muted small">' + esc(it.brand) + '</span> ' + stockStatusTag(it) +
        '<div class="muted small">' + esc(t('Giacenza: {q} {u}', { q: CC.fmtNum(it.quantity), u: it.unit })) + '</div></div>';
    });
    h += '<button class="btn small" data-stock-open>' + esc(t('Apri il magazzino')) + '</button> <button class="btn small secondary" data-stock-shop>' + esc(t('Lista della spesa')) + '</button></div>';
    return h;
  }
  function bindStockOpen(root) {
    root.querySelectorAll('[data-stock-open]').forEach(function (b) { b.addEventListener('click', function () { ui.tab = 'magazzino'; ui.stockView = 'magazzino'; ui.stockItemId = null; render(); }); });
    root.querySelectorAll('[data-stock-shop]').forEach(function (b) { b.addEventListener('click', function () { ui.tab = 'magazzino'; ui.stockView = 'spesa'; ui.stockItemId = null; render(); }); });
  }
  function stockListHtml() {
    var q = (ui.stockQuery || '').trim().toLowerCase();
    var items = state.inventory.filter(function (it) {
      return !q || (it.brand + ' ' + it.product).toLowerCase().indexOf(q) >= 0;
    });
    if (!state.inventory.length) return '<div class="empty"><div class="big">📦</div><p>' + esc(t('Magazzino vuoto: aggiungi i prodotti che hai in casa, scegliendoli dai cataloghi delle marche o liberi.')) + '</p></div>';
    if (!items.length) return '<p class="muted">' + esc(t('Nessun prodotto corrisponde alla ricerca.')) + '</p>';
    var brands = [];
    items.forEach(function (it) { if (brands.indexOf(it.brand) < 0) brands.push(it.brand); });
    brands.sort();
    var h = '';
    brands.forEach(function (br) {
      h += '<h3>' + esc(br || t('Senza marca')) + '</h3>';
      items.filter(function (it) { return it.brand === br; }).forEach(function (it) {
        h += '<div class="card stock-item" data-stock-item="' + it.id + '"><div class="plant-head"><span class="plant-name">' + esc(it.product) + '</span>' + stockStatusTag(it) + '</div>' +
          '<div class="stock-bar"><div class="stock-fill ' + CC.stockStatus(it) + '" style="width:' + CC.stockLevelPct(it) + '%"></div></div>' +
          '<div class="muted small">' + esc(t('Giacenza: {q} {u}', { q: CC.fmtNum(it.quantity), u: it.unit })) +
          (it.threshold ? ' · ' + esc(t('avviso sotto {q} {u}', { q: CC.fmtNum(it.threshold), u: it.unit })) : '') +
          (it.expiry ? ' · ' + esc(t('scadenza {d}', { d: CC.fmtDate(it.expiry) })) : '') + '</div></div>';
      });
    });
    return h;
  }
  function shoppingText(list) {
    var lines = [t('Lista della spesa Grow-IT (prossime {n} settimane, quantità stimate)', { n: list.weeks })];
    list.rows.filter(function (r) { return r.status !== 'ok'; }).forEach(function (r) {
      lines.push('- ' + r.brand + ' ' + r.product + ': ' + t('servono circa {q} {u}', { q: CC.fmtNum(r.missing > 0 ? r.missing : r.needMid), u: r.unit }) + (r.inStock ? ' (' + t('in magazzino {q} {u}', { q: CC.fmtNum(r.stock), u: r.unit }) + ')' : ' (' + t('non in magazzino') + ')'));
    });
    return lines.join('\n');
  }
  function shoppingHtml() {
    var list = CC.shoppingList(allApps(), state.plants, state.inventory, state.logs, today(), 4);
    var needed = list.rows.filter(function (r) { return r.status !== 'ok'; });
    var h = '<p class="small muted">' + esc(t('Fabbisogno stimato delle applicazioni programmate fino al {d} (4 settimane), confrontato con le giacenze. Per i prodotti in acqua il volume usato è l’ultimo registrato per la pianta, altrimenti il 5% del substrato totale, altrimenti 10 L: sono stime, verifica prima di comprare.', { d: CC.fmtDate(list.horizon) })) + '</p>';
    if (!needed.length) h += '<p class="muted">' + esc(t('Niente da comprare: le giacenze coprono le prossime 4 settimane.')) + '</p>';
    needed.forEach(function (r) {
      h += '<div class="card"><div class="plant-head"><span class="plant-name">' + esc(r.product) + '</span>' +
        (r.status === 'mancante' ? '<span class="tag red">' + esc(t('Mancante')) + '</span>' : '<span class="tag amber">' + esc(t('In esaurimento')) + '</span>') + '</div>' +
        '<div class="muted small">' + esc(r.brand) + ' · ' + esc(t('{n} applicazioni', { n: r.applications })) + '</div>' +
        '<div class="kv"><span>' + esc(t('Fabbisogno stimato')) + '</span><span>' + esc(CC.fmtRange(r.needMin, r.needMax) + ' ' + r.unit) + '</span></div>' +
        '<div class="kv"><span>' + esc(t('In magazzino')) + '</span><span>' + (r.inStock ? esc(CC.fmtNum(r.stock) + ' ' + r.unit) : esc(t('non in magazzino'))) + '</span></div>' +
        (r.missing > 0 ? '<div class="kv"><span>' + esc(t('Da comprare (stima)')) + '</span><strong>' + esc(CC.fmtNum(r.missing) + ' ' + r.unit) + '</strong></div>' : '') + '</div>';
    });
    var okCount = list.rows.length - needed.length;
    if (okCount > 0) h += '<p class="small muted">' + esc(t('{n} prodotti coperti dalle giacenze non sono elencati.', { n: okCount })) + '</p>';
    if (needed.length) h += '<button class="btn" id="shop-copy">📋 ' + esc(t('Copia lista')) + '</button><button class="btn secondary" id="shop-share">' + esc(t('Condividi lista')) + '</button>';
    return { html: h, list: list };
  }
  function stockItemDetailHtml(it) {
    var moves = state.stockMovements.filter(function (m) { return m.itemId === it.id; }).slice().reverse();
    var h = '<button class="btn small secondary" id="si-back">← ' + esc(t('Magazzino')) + '</button>' +
      '<div class="card"><div class="plant-head"><span class="plant-name">' + esc(it.product) + '</span>' + stockStatusTag(it) + '</div>' +
      '<div class="muted small">' + esc(it.brand) + (it.catalog ? ' · ' + esc(t('da catalogo')) : ' · ' + esc(t('prodotto libero'))) + '</div>' +
      '<div class="stock-bar"><div class="stock-fill ' + CC.stockStatus(it) + '" style="width:' + CC.stockLevelPct(it) + '%"></div></div>' +
      '<div class="kv"><span>' + esc(t('Giacenza')) + '</span><strong>' + esc(CC.fmtNum(it.quantity) + ' ' + it.unit) + '</strong></div>' +
      '<div class="kv"><span>' + esc(t('Soglia di avviso')) + '</span><span>' + esc(CC.fmtNum(it.threshold || 0) + ' ' + it.unit) + '</span></div>' +
      (it.expiry ? '<div class="kv"><span>' + esc(t('Scadenza')) + '</span><span>' + CC.fmtDate(it.expiry) + '</span></div>' : '') +
      (it.notes ? '<p class="small">' + esc(it.notes) + '</p>' : '') +
      '<label>' + esc(t('Registra carico ({u})', { u: it.unit })) + '</label><input type="number" step="0.1" min="0" id="si-load">' +
      '<button class="btn small" id="si-load-ok">' + esc(t('Aggiungi alla giacenza')) + '</button>' +
      '<button class="btn small secondary" id="si-edit">' + esc(t('Modifica')) + '</button>' +
      '<button class="btn small danger" id="si-del">' + esc(t('Elimina')) + '</button></div>' +
      '<div class="card"><h3 style="margin-top:0">' + esc(t('Storico movimenti')) + '</h3>';
    if (!moves.length) h += '<p class="muted">' + esc(t('Nessun movimento registrato.')) + '</p>';
    moves.forEach(function (m) {
      h += '<div class="app-row"><strong>' + (m.type === 'carico' ? '+' : '−') + CC.fmtNum(m.amount) + ' ' + esc(m.unit) + '</strong> <span class="muted small">' + CC.fmtDate(m.date) + (m.plantName ? ' · ' + esc(m.plantName) : '') + (m.type === 'carico' ? ' · ' + esc(t('carico')) : ' · ' + esc(t('consumo'))) + (m.after != null ? ' · ' + esc(t('resta {q} {u}', { q: CC.fmtNum(m.after), u: m.unit })) : '') + '</span></div>';
    });
    h += '</div>';
    return h;
  }
  function renderMagazzino() {
    var v = el('view');
    var it = ui.stockItemId ? state.inventory.find(function (x) { return x.id === ui.stockItemId; }) : null;
    if (it) {
      v.innerHTML = stockItemDetailHtml(it);
      el('si-back').onclick = function () { ui.stockItemId = null; render(); };
      el('si-edit').onclick = function () { stockItemModal(it); };
      el('si-del').onclick = function () {
        confirmModal(t('Elimina prodotto'), t('Eliminare {p} dal magazzino? Lo storico dei movimenti resta nel backup ma il prodotto non sarà più scalato.', { p: it.product }), t('Elimina'), function () {
          state.inventory = state.inventory.filter(function (x) { return x.id !== it.id; });
          ui.stockItemId = null; save(); render();
        });
      };
      el('si-load-ok').onclick = function () {
        var amt = parseFloat(el('si-load').value) || 0;
        if (!(amt > 0)) { toast(t('Scrivi una quantità maggiore di zero')); return; }
        var before = +it.quantity || 0;
        it.quantity = Math.round((before + amt) * 1000) / 1000;
        state.stockMovements.push({ id: nid(), itemId: it.id, date: today(), type: 'carico', amount: amt, unit: it.unit, before: before, after: it.quantity, clamped: false, plantId: null, plantName: '', brand: it.brand, product: it.product, appKey: null });
        save(); toast(t('Carico registrato: giacenza {q} {u}', { q: CC.fmtNum(it.quantity), u: it.unit })); render();
      };
      return;
    }
    var low = CC.lowStockItems(state.inventory);
    var html = '<h2>📦 ' + esc(t('Magazzino prodotti')) + '</h2>' +
      '<p class="muted">' + esc(t('Le giacenze dei prodotti che hai in casa. Quando segni un’applicazione come fatta, la dose calcolata viene scalata dal magazzino.')) + '</p>' +
      '<div class="switch"><button data-stock-view="magazzino"' + (ui.stockView === 'magazzino' ? ' class="on"' : '') + '>' + esc(t('Magazzino')) + '</button><button data-stock-view="spesa"' + (ui.stockView === 'spesa' ? ' class="on"' : '') + '>' + esc(t('Lista della spesa')) + '</button></div>';
    if (low.length) html += '<div class="update-available">⚠ ' + esc(t('Magazzino: {n} prodotti da ricomprare', { n: low.length })) + '</div>';
    if (ui.stockView === 'spesa') {
      var sh = shoppingHtml();
      html += sh.html;
      v.innerHTML = html;
      var copyBtn = el('shop-copy'), shareBtn = el('shop-share');
      if (copyBtn) copyBtn.onclick = function () {
        var txt = shoppingText(sh.list);
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { toast(t('Lista copiata')); }, function () { toast(t('Copia non riuscita')); });
        else toast(t('Copia non disponibile su questo dispositivo'));
      };
      if (shareBtn) shareBtn.onclick = async function () {
        var txt = shoppingText(sh.list);
        try {
          if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Share) { await Capacitor.Plugins.Share.share({ title: t('Lista della spesa Grow-IT'), text: txt }); return; }
        } catch (e) { /* fallback */ }
        if (navigator.share) { try { await navigator.share({ title: t('Lista della spesa Grow-IT'), text: txt }); return; } catch (e) {} }
        toast(t('Condivisione non disponibile: usa Copia lista'));
      };
    } else {
      html += '<label>' + esc(t('Cerca prodotto')) + '</label><input type="search" id="stock-q" value="' + esc(ui.stockQuery || '') + '" placeholder="' + esc(t('Es. Biosys')) + '">' +
        '<button class="btn" id="stock-add">+ ' + esc(t('Aggiungi prodotto')) + '</button><div id="stock-list">' + stockListHtml() + '</div>';
      v.innerHTML = html;
      el('stock-add').onclick = function () { stockItemModal(null); };
      el('stock-q').addEventListener('input', function () {
        ui.stockQuery = this.value;
        el('stock-list').innerHTML = stockListHtml();
        bindStockItems(v);
      });
      bindStockItems(v);
    }
    v.querySelectorAll('[data-stock-view]').forEach(function (b) { b.addEventListener('click', function () { ui.stockView = b.dataset.stockView; render(); }); });
  }
  function bindStockItems(root) {
    root.querySelectorAll('[data-stock-item]').forEach(function (c) {
      c.addEventListener('click', function () { ui.stockItemId = +c.dataset.stockItem; render(); });
    });
  }
  function stockItemModal(item, prefill, onSaved) {
    var catalog = CC.catalogProducts(BRANDS);
    var brands = [];
    catalog.forEach(function (c) { if (brands.indexOf(c.brand) < 0) brands.push(c.brand); });
    var cur = item || prefill || {};
    var mode = cur.catalog === false ? 'libero' : 'catalogo';
    var selBrand = cur.brand || brands[0] || '';
    function productOptions(br, sel) {
      return catalog.filter(function (c) { return c.brand === br; }).map(function (c) {
        return '<option value="' + esc(c.product) + '"' + (c.product === sel ? ' selected' : '') + '>' + esc(c.product) + '</option>';
      }).join('');
    }
    openModal('<h3>' + esc(item ? t('Modifica prodotto') : t('Aggiungi prodotto')) + '</h3>' +
      '<div class="seg" id="st-mode"><button data-st-mode="catalogo"' + (mode === 'catalogo' ? ' class="on"' : '') + '>' + esc(t('Da catalogo')) + '</button><button data-st-mode="libero"' + (mode === 'libero' ? ' class="on"' : '') + '>' + esc(t('Prodotto libero')) + '</button></div>' +
      '<div id="st-cat"><label>' + esc(t('Marca')) + '</label><select id="st-brand">' + brands.map(function (b) { return '<option value="' + esc(b) + '"' + (b === selBrand ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('') + '</select>' +
      '<label>' + esc(t('Prodotto')) + '</label><select id="st-product">' + productOptions(selBrand, cur.product) + '</select></div>' +
      '<div id="st-free" hidden><label>' + esc(t('Marca')) + '</label><input type="text" id="st-brand-free" value="' + esc(cur.brand || '') + '">' +
      '<label>' + esc(t('Prodotto')) + '</label><input type="text" id="st-product-free" value="' + esc(cur.product || '') + '"></div>' +
      '<div class="row2"><div><label>' + esc(t('Quantità posseduta')) + '</label><input type="number" step="0.1" min="0" id="st-qty" value="' + (cur.quantity != null ? cur.quantity : '') + '"></div>' +
      '<div><label>' + esc(t('Unità')) + '</label><select id="st-unit">' + CC.STOCK_UNITS.map(function (u) { return '<option value="' + u + '"' + ((cur.unit || CC.defaultUnitForBasis(cur.doseBasis)) === u ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></div></div>' +
      '<div id="st-formats"></div>' +
      '<div class="row2"><div><label>' + esc(t('Soglia minima di avviso')) + '</label><input type="number" step="0.1" min="0" id="st-threshold" value="' + (cur.threshold != null ? cur.threshold : 0) + '"></div>' +
      '<div><label>' + esc(t('Scadenza (facoltativa)')) + '</label><input type="date" id="st-expiry" value="' + (cur.expiry || '') + '"></div></div>' +
      '<label>' + esc(t('Note (facoltative)')) + '</label><input type="text" id="st-notes" value="' + esc(cur.notes || '') + '">' +
      '<button class="btn" id="st-ok">' + esc(t('Salva')) + '</button><button class="btn secondary" id="st-no">' + esc(t('Annulla')) + '</button>');
    function setMode(m) {
      mode = m;
      el('st-cat').hidden = m !== 'catalogo';
      el('st-free').hidden = m !== 'libero';
      el('st-mode').querySelectorAll('[data-st-mode]').forEach(function (b) { b.classList.toggle('on', b.dataset.stMode === m); });
    }
    el('st-mode').querySelectorAll('[data-st-mode]').forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.stMode); renderStockFormats(); }); });
    setMode(mode);
    /* Preset formati ufficiali (v1.26): un tocco imposta quantità e unità, restano modificabili. */
    function renderStockFormats() {
      var box = el('st-formats'); if (!box) return;
      if (mode !== 'catalogo') { box.innerHTML = ''; return; }
      var entry = catalog.find(function (c) { return c.brand === el('st-brand').value && c.product === el('st-product').value; });
      var fmts = entry ? CC.productFormats(entry) : [];
      if (!fmts.length) { box.innerHTML = ''; return; }
      box.innerHTML = '<label>' + esc(t('Formati ufficiali')) + '</label><div class="fmt-chips">' +
        fmts.map(function (f, i) { return '<button type="button" class="fmt-chip" data-st-format="' + i + '">' + esc(CC.formatLabel(f)) + '</button>'; }).join('') +
        '</div><div class="small muted">' + esc(t('Tocca un formato per impostare quantità e unità')) + '</div>' +
        (entry.formatsNote ? '<div class="small muted">' + esc(entry.formatsNote) + '</div>' : '');
      box.querySelectorAll('[data-st-format]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var preset = CC.formatPreset(fmts[+btn.dataset.stFormat]);
          if (!preset) return;
          el('st-qty').value = preset.quantity;
          el('st-unit').value = preset.unit;
          box.querySelectorAll('[data-st-format]').forEach(function (b2) { b2.classList.toggle('on', b2 === btn); });
        });
      });
    }
    el('st-brand').addEventListener('change', function () { el('st-product').innerHTML = productOptions(this.value, null); renderStockFormats(); });
    el('st-product').addEventListener('change', renderStockFormats);
    renderStockFormats();
    el('st-no').onclick = function () { closeModal(); if (onSaved) onSaved(); };
    el('st-ok').onclick = function () {
      var brand = mode === 'catalogo' ? el('st-brand').value : el('st-brand-free').value.trim();
      var product = mode === 'catalogo' ? el('st-product').value : el('st-product-free').value.trim();
      if (!product) { toast(t('Scrivi il nome del prodotto')); return; }
      var dup = CC.findStockItem(state.inventory, brand, product);
      if (dup && (!item || dup.id !== item.id)) { toast(t('Prodotto già in magazzino: apro la sua scheda')); closeModal(); ui.tab = 'magazzino'; ui.stockItemId = dup.id; render(); return; }
      var data = {
        brand: brand, product: product, catalog: mode === 'catalogo',
        quantity: parseFloat(el('st-qty').value) || 0, unit: el('st-unit').value,
        threshold: parseFloat(el('st-threshold').value) || 0,
        expiry: el('st-expiry').value || null, notes: el('st-notes').value.trim()
      };
      if (item) { Object.assign(item, data); }
      else { data.id = nid(); state.inventory.push(data); }
      save(); closeModal(); toast(t('Magazzino aggiornato'));
      if (onSaved) onSaved(); else render();
    };
  }

  /* ---------- Marche ---------- */
  function renderMarche() {
    var v = el('view');
    if (ui.brandId) { renderBrandDetail(); return; }
    var html = '<h2>' + esc(t('Marche di fertilizzanti')) + '</h2><p class="muted">' + esc(t('Schemi ufficiali dei produttori, con calcolatore dosi. Tocca una marca per guida e tabelle.')) + '</p>' + '<button class="btn secondary" data-stock-open>📦 ' + esc(t('Magazzino prodotti')) + '</button>';
    BRANDS.forEach(function (b) {
      html += '<div class="card" data-brand="' + esc(b.id) + '" style="cursor:pointer"><div class="plant-head"><span class="plant-name">' + esc(b.name) + '</span><span class="tag">' + esc(methodName(b.method)) + '</span></div>' +
        '<div class="muted small">' + esc(t('{n} {v} · {p} prodotti', { n: b.variants.length, v: b.variants.length === 1 ? t('variante') : t('varianti'), p: b.products.length })) + '</div></div>';
    });
    v.innerHTML = html;
    bindStockOpen(v);
    v.querySelectorAll('[data-brand]').forEach(function (c) { c.addEventListener('click', function () { ui.brandId = c.dataset.brand; ui.variantId = null; render(); }); });
  }
  function methodName(id) {
    var m = CONTENT.methods.find(function (x) { return x.id === id; });
    return m ? m.name : id;
  }
  function cellHtml(cell, mode) {
    var v = CC.cellValue(cell);
    if (!v) return '';
    if (v.water) return '💧';
    if (mode === 'crocette') return '✓' + (v.opt ? '*' : '');
    if (v.tab) return '💊';
    return CC.fmtRange(v.min, v.max) + (v.opt ? '*' : '');
  }
  function brandTableHtml(b, variant, mode, forSchema) {
    var veg = variant.vegWeeks, flo = variant.flowerWeeks;
    var hasEnd = variant.rows.some(function (r) { return r.end != null; });
    var html = '<div class="table-wrap"><table class="grid"><thead><tr><th colspan="3"></th><th colspan="' + veg + '" class="band-veg">' + esc(t('FASE DI CRESCITA')) + '</th><th colspan="' + flo + '" class="band-flo">' + esc(t('FASE DI FIORITURA')) + '</th>' + (hasEnd ? '<th class="band-end"></th>' : '') + '</tr><tr><th>' + esc(t('Gruppo')) + '</th><th>' + esc(t('Prodotto')) + '</th><th>' + esc(t('Applicazione')) + '</th>';
    for (var i = 1; i <= veg; i++) html += '<th data-week="' + (i - 1) + '">C' + i + '</th>';
    for (var j = 1; j <= flo; j++) html += '<th data-week="' + (veg + j - 1) + '">F' + j + '</th>';
    if (hasEnd) html += '<th>' + esc(t('Fine ciclo')) + '</th>';
    html += '</tr></thead><tbody>';
    var lastGroup = null;
    variant.rows.forEach(function (r, ri) {
      if (r.group && r.group !== lastGroup) { lastGroup = r.group; }
      html += '<tr><td>' + esc(r.group || '') + '</td><td class="prod" data-prod="' + ri + '">' + esc(r.product) + '</td><td class="appl">' + esc(r.application || '') + '</td>';
      for (var w = 0; w < veg + flo; w++) {
        var cell = r.weeks[w];
        var cv = CC.cellValue(cell);
        html += '<td class="cell' + (cv && cv.water ? ' water' : '') + '" data-week="' + w + '" data-row="' + ri + '">' + cellHtml(cell, mode) + '</td>';
      }
      if (hasEnd) html += '<td class="cell" data-week="end" data-row="' + ri + '">' + cellHtml(r.end, mode) + '</td>';
      html += '</tr>';
    });
    html += '</tbody></table></div>';
    html += '<div class="legend">' + variant.rows.map(function (r, ri) { return '<span class="li" data-prod="' + ri + '">' + esc(r.product) + ' · ' + esc(r.application || '') + '</span>'; }).join('') + '</div>';
    if (mode === 'crocette') html += '<p class="small muted">' + esc(t('✓ = somministrare · * = dose opzionale · 💧 = sola acqua. Passa a Numerica per le dosi.')) + '</p>';
    return html;
  }
  /* Formati ufficiali delle confezioni (v1.26): riga visibile sulle schede prodotto. */
  function formatsHtml(pr) {
    var fmts = CC.productFormats(pr);
    if (!fmts.length) return '';
    var h = '<div class="fmt-line"><strong>' + esc(t('Formati')) + ':</strong> ' +
      fmts.map(function (f) { return '<span class="tag fmt-tag">' + esc(CC.formatLabel(f)) + '</span>'; }).join(' ') + '</div>';
    if (pr.formatsNote) h += '<div class="small muted">' + esc(pr.formatsNote) + '</div>';
    return h;
  }
  function renderBrandDetail() {
    var v = el('view');
    var b = BRANDS.find(function (x) { return x.id === ui.brandId; });
    if (!b) { ui.brandId = null; renderMarche(); return; }
    var variant = b.variants.find(function (x) { return x.id === ui.variantId; }) || b.variants[0];
    ui.variantId = variant.id;
    var hasDoses = variant.rows.some(function (r) { return r.weeks.some(function (c) { var cv = CC.cellValue(c); return cv && !cv.water; }); });
    var html = '<button class="btn small secondary" id="bd-back">← ' + esc(t('Marche')) + '</button><h2>' + esc(b.name) + '</h2><p>' + esc(b.intro || '') + '</p>';
    if (b.variants.length > 1) html += '<label>' + esc(t('Variante')) + '</label><select id="bd-variant">' + b.variants.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === variant.id ? ' selected' : '') + '>' + esc(variantLabel(x)) + '</option>'; }).join('') + '</select>';
    if (hasDoses) html += '<div class="switch"><button data-mode="crocette"' + (ui.tableMode === 'crocette' ? ' class="on"' : '') + '>' + esc(t('Crocette')) + '</button><button data-mode="numerica"' + (ui.tableMode === 'numerica' ? ' class="on"' : '') + '>' + esc(t('Numerica')) + '</button></div>';
    html += '<div id="bd-table">' + brandTableHtml(b, variant, ui.tableMode) + '</div>';
    html += '<button class="btn small secondary" id="bd-full">⛶ ' + esc(t('Tabella a tutto schermo')) + '</button>';
    html += '<div class="note-box"><strong>' + esc(t('Riepilogo della configurazione')) + '</strong><br>' + esc(variant.configSummary || '') + '</div>';
    if (variant.notes && variant.notes.length) html += '<div class="note-box"><strong>' + esc(t('Note')) + '</strong><ul>' + variant.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div>';
    /* Calcolatore */
    html += '<div class="card"><h3 style="margin-top:0">' + esc(t('Calcolatore dosi')) + '</h3>' +
      '<label>' + esc(t('Settimana')) + '</label><select id="bd-week">' + weekOptions(b.name, variant.name) + '</select>' +
      '<div class="row2"><div><label>' + esc(t('Litri d\u2019acqua')) + '</label><input type="number" step="0.5" id="bd-water" value="10"></div>' +
      '<div><label>' + esc(t('Litri substrato/vaso')) + '</label><input type="number" step="1" id="bd-sub" value="56"></div></div>' +
      '<div class="row2"><div><label>' + esc(t('Numero vasi')) + '</label><input type="number" id="bd-count" value="1" min="1"></div>' +
      '<div><label>' + esc(t('Diametro interno cm (top-dress)')) + '</label><input type="number" step="0.5" id="bd-dia"></div></div>' +
      '<div id="bd-calc"></div></div>';
    html += '<details class="schema"><summary>' + esc(t('Schema del produttore (tabella ricreata)')) + '</summary><p class="small muted">' + esc(b.sourceNote || t('Schema ufficiale del produttore — traduzione italiana')) + '. ' + esc(t('Dosi invariate rispetto allo schema ufficiale.')) + '</p>' + brandTableHtml(b, variant, 'numerica', true) + '</details>';
    /* Guida */
    html += '<div class="card"><h3 style="margin-top:0">' + esc(t('Guida {name}', { name: b.name })) + '</h3>';
    (b.guide || []).forEach(function (g) { html += '<h3>' + esc(g.title) + '</h3><p>' + esc(g.text) + '</p>'; });
    html += '<h3>' + esc(t('Prodotti della linea')) + '</h3>';
    b.products.forEach(function (pr) {
      html += '<div class="app-row"><strong>' + esc(pr.name) + '</strong> <span class="tag">' + esc(pr.group || '') + '</span>' + (pr.npk ? ' <span class="muted small">NPK ' + esc(npkLabel(pr.npk)) + '</span>' : '') +
        '<div class="muted small">' + esc(pr.application || '') + '</div>' + formatsHtml(pr) + '<div class="small">' + esc(pr.tips || '') + '</div></div>';
    });
    html += '</div>';
    v.innerHTML = html;
    el('bd-back').onclick = function () { ui.brandId = null; render(); };
    var vsel = el('bd-variant');
    if (vsel) vsel.addEventListener('change', function () { ui.variantId = this.value; render(); });
    v.querySelectorAll('[data-mode]').forEach(function (btn) { btn.addEventListener('click', function () { ui.tableMode = btn.dataset.mode; render(); }); });
    el('bd-full').onclick = function () { openViewer(b, variant); };
    function calc() {
      var wk = parseInt(el('bd-week').value) || 0;
      var fakePlant = { potCount: Math.max(1, parseInt(el('bd-count').value) || 1), potLiters: parseFloat(el('bd-sub').value) || null, potDiameterCm: parseFloat(el('bd-dia').value) || null };
      var water = parseFloat(el('bd-water').value) || null;
      var out = '';
      variant.rows.forEach(function (r) {
        var cell = r.weeks[wk];
        if (CC.cellValue(cell) == null) return;
        var d = CC.doseFor(cell, r, fakePlant, water);
        out += '<div class="kv"><span>' + esc(r.product) + '</span><span><span class="dose">' + esc(d.text) + '</span>' + (d.detail ? ' <span class="muted small">' + esc(d.detail) + '</span>' : '') + '</span></div>';
        if (d.warn) out += '<div class="warn-text">⚠ ' + esc(d.warn) + '</div>';
      });
      el('bd-calc').innerHTML = out || '<p class="muted">' + esc(t('Nessuna somministrazione in questa settimana.')) + '</p>';
    }
    ['bd-week', 'bd-water', 'bd-sub', 'bd-count', 'bd-dia'].forEach(function (id) { el(id).addEventListener('input', calc); el(id).addEventListener('change', calc); });
    calc();
    v.querySelectorAll('[data-prod]').forEach(function (c) {
      c.addEventListener('click', function () {
        var r = variant.rows[+c.dataset.prod];
        var pr = b.products.find(function (x) { return x.name === r.product; });
        openModal('<h3>' + esc(r.product) + '</h3><p class="muted">' + esc(r.application || '') + (pr && pr.npk ? ' · NPK ' + esc(npkLabel(pr.npk)) : '') + '</p>' + (pr ? formatsHtml(pr) : '') + '<p>' + esc(pr ? pr.tips || '' : '') + '</p><button class="btn" onclick="document.getElementById(\'modal-root\').innerHTML=\'\'">' + esc(t('Chiudi')) + '</button>');
      });
    });
    v.querySelectorAll('#bd-table td.cell, #bd-table th[data-week]').forEach(function (c) {
      c.addEventListener('click', function () {
        var wk = c.dataset.week;
        if (wk != null && wk !== 'end') { el('bd-week').value = wk; calc(); el('bd-calc').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      });
    });
  }
  function openViewer(b, variant) {
    var scale = 1, tx = 0, ty = 0, lastDist = 0;
    el('viewer-root').innerHTML = '<div class="viewer"><div class="viewer-bar"><strong style="flex:1">' + esc(b.name) + ' — ' + esc(variantLabel(variant)) + '</strong>' +
      '<button id="vw-out">−</button><button id="vw-in">+</button><button id="vw-fit">' + esc(t('Adatta allo schermo')) + '</button><button id="vw-close">' + esc(t('Chiudi')) + '</button></div>' +
      '<div class="viewer-stage" id="vw-stage"><div class="viewer-inner" id="vw-inner">' + brandTableHtml(b, variant, ui.tableMode) + '</div></div></div>';
    var inner = el('vw-inner'), stage = el('vw-stage');
    function apply() { inner.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')'; }
    function fit() {
      scale = Math.min(stage.clientWidth / inner.scrollWidth, stage.clientHeight / inner.scrollHeight, 1);
      tx = 0; ty = 0; apply();
    }
    el('vw-fit').onclick = fit;
    el('vw-in').onclick = function () { scale = Math.min(4, scale * 1.25); apply(); };
    el('vw-out').onclick = function () { scale = Math.max(0.2, scale / 1.25); apply(); };
    el('vw-close').onclick = function () { el('viewer-root').innerHTML = ''; };
    var pointers = {};
    stage.addEventListener('pointerdown', function (e) { pointers[e.pointerId] = { x: e.clientX, y: e.clientY }; });
    stage.addEventListener('pointerup', function (e) { delete pointers[e.pointerId]; lastDist = 0; });
    stage.addEventListener('pointermove', function (e) {
      if (!pointers[e.pointerId]) return;
      var prev = pointers[e.pointerId];
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pointers);
      if (ids.length === 1) { tx += e.clientX - prev.x; ty += e.clientY - prev.y; apply(); }
      else if (ids.length === 2) {
        var a = pointers[ids[0]], bb = pointers[ids[1]];
        var dist = Math.hypot(a.x - bb.x, a.y - bb.y);
        if (lastDist) { scale = Math.max(0.2, Math.min(4, scale * dist / lastDist)); apply(); }
        lastDist = dist;
      }
    });
    stage.addEventListener('dblclick', function () { scale = scale > 1.1 ? 1 : 2; apply(); });
    requestAnimationFrame(fit);
  }

  /* ---------- Metodi e Guide ---------- */
  var METHOD_COMPARE_ROWS = [
    ['nutrition', 'Fonte di nutrimento'], ['phec', 'Gestione pH/EC'], ['control', 'Impegno di controllo'],
    ['cost', 'Costo indicativo'], ['watering', 'Irrigazione'], ['difficulty', 'Difficoltà'], ['suited', 'Adatto a chi']
  ];
  function methodById(id) { return CONTENT.methods.find(function (x) { return x.id === id; }); }
  function methodBrands(m) {
    var seen = {}, out = [];
    BRANDS.forEach(function (b) { if (b.method === m.id && !seen[b.id]) { seen[b.id] = true; out.push(b); } });
    (m.brands || []).forEach(function (name) {
      var b = BRANDS.find(function (x) { return x.name === name; });
      if (b && !seen[b.id]) { seen[b.id] = true; out.push(b); }
    });
    return out;
  }
  function ratingHtml(label, n, color) {
    var dots = '';
    for (var i = 1; i <= 3; i++) dots += '<span class="rating-dot' + (i <= n ? ' on' : '') + '"' + (i <= n && color ? ' style="background:' + esc(color) + '"' : '') + '></span>';
    return '<span class="rating" role="img" aria-label="' + esc(t('{label}: {n} di 3', { label: label, n: n })) + '"><span class="rating-label">' + esc(label) + '</span><span class="rating-dots">' + dots + '</span></span>';
  }
  function methodRatingsHtml(m) {
    var r = m.ratings || {};
    return '<div class="method-ratings">' +
      ratingHtml(t('Difficoltà'), r.difficulty || 0, m.color) +
      ratingHtml(t('Controllo'), r.control || 0, m.color) +
      ratingHtml(t('Costo'), r.cost || 0, m.color) + '</div>';
  }
  function renderMetodi() {
    var v = el('view');
    if (ui.methodId) { renderMethodDetail(); return; }
    var html = '<h2>' + esc(t('Metodi di coltivazione')) + '</h2><p class="muted">' + esc(t('Confronta i quattro metodi e apri la scheda per il dettaglio completo.')) + '</p>';
    /* Tabella di confronto compatta: righe = criteri, colonne = metodi */
    html += '<div class="card"><h3 style="margin-top:0">' + esc(t('Confronto dei metodi')) + '</h3><div class="table-wrap"><table class="diag method-compare"><thead><tr><th></th>' +
      CONTENT.methods.map(function (m) { return '<th><button class="method-name-btn" data-method-open="' + esc(m.id) + '"><span class="method-dot" style="background:' + esc(m.color || '#999') + '"></span>' + esc(m.name) + '</button></th>'; }).join('') + '</tr></thead><tbody>';
    METHOD_COMPARE_ROWS.forEach(function (r) {
      html += '<tr><th scope="row">' + esc(t(r[1])) + '</th>' +
        CONTENT.methods.map(function (m) { return '<td>' + esc((m.compare || {})[r[0]] || '') + '</td>'; }).join('') + '</tr>';
    });
    html += '</tbody></table></div></div>';
    /* Schede metodo */
    CONTENT.methods.forEach(function (m) {
      html += '<button class="card method-card" data-method-open="' + esc(m.id) + '" style="border-left:6px solid ' + esc(m.color || '#999') + '">' +
        '<span class="plant-head"><span class="plant-name">' + esc(m.name) + '</span><span class="home-plant-arrow">›</span></span>' +
        '<span class="method-short">' + esc(m.short || m.summary || '') + '</span>' +
        ((m.keyPoints && m.keyPoints.length) ? '<span class="method-keys">' + m.keyPoints.map(function (k) { return '<span class="method-key">✓ ' + esc(k) + '</span>'; }).join('') + '</span>' : '') +
        methodRatingsHtml(m) +
        '<span class="method-open">' + esc(t('Apri scheda')) + ' →</span></button>';
    });
    html += '<p class="small muted">' + esc(t('Indicatori qualitativi di prassi colturale: più pallini, più impegno o costo.')) + '</p>';
    v.innerHTML = html;
    v.querySelectorAll('[data-method-open]').forEach(function (b) {
      b.addEventListener('click', function () { ui.methodId = b.dataset.methodOpen; render(); });
    });
  }
  function renderMethodDetail() {
    var v = el('view');
    var m = methodById(ui.methodId);
    if (!m) { ui.methodId = null; renderMetodi(); return; }
    var brands = methodBrands(m);
    var guides = (m.guideIds || []).map(guideById).filter(Boolean);
    var html = '<button class="btn small secondary" id="md-back">← ' + esc(t('Tutti i metodi')) + '</button>' +
      '<div class="card method-detail" style="border-top:6px solid ' + esc(m.color || '#999') + '">' +
      '<div class="plant-head"><span class="plant-name" style="font-size:20px">' + esc(m.name) + '</span></div>' +
      '<p>' + esc(m.short || m.summary || '') + '</p>' + methodRatingsHtml(m) +
      '<p class="small muted">' + esc(t('Indicatori qualitativi di prassi colturale: più pallini, più impegno o costo.')) + '</p>' +
      '<h3>' + esc(t('Come funziona')) + '</h3><p>' + esc(m.howItWorks || m.summary || '') + '</p>' +
      '<div class="pros-cons"><div class="note-box pros-box"><strong>' + esc(t('Vantaggi')) + '</strong><ul>' + (m.pros || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="note-box cons-box"><strong>' + esc(t('Limiti')) + '</strong><ul>' + (m.cons || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></div>' +
      '<h3>' + esc(t('Impostazione pratica')) + '</h3>' +
      (m.setup || []).map(function (s) { return '<div class="kv method-setup-row"><span><strong>' + esc(s.label) + '</strong></span></div><p class="method-setup-text">' + esc(s.text) + '</p>'; }).join('') +
      '<h3>' + esc(t('Errori comuni')) + '</h3><ul>' + (m.errors || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      (m.calcPreset ? '<button class="btn" id="md-calc">🧮 ' + esc(t('Calcola il substrato')) + '</button>' : '') +
      '</div>';
    if (brands.length) {
      html += '<div class="card"><h3 style="margin-top:0">' + esc(t('Marche collegate')) + '</h3><p class="small muted">' + esc(t('Tocca una marca per aprire guida e tabelle.')) + '</p>' +
        brands.map(function (b) { return '<button class="method-link-row" data-method-brand="' + esc(b.id) + '"><span><strong>' + esc(b.name) + '</strong> <span class="muted small">' + esc(t('{n} {v} · {p} prodotti', { n: b.variants.length, v: b.variants.length === 1 ? t('variante') : t('varianti'), p: b.products.length })) + '</span></span><span class="home-plant-arrow">›</span></button>'; }).join('') + '</div>';
    }
    if (guides.length) {
      html += '<div class="card"><h3 style="margin-top:0">' + esc(t('Guide collegate')) + '</h3>' +
        guides.map(function (g) { return '<button class="method-link-row" data-guide-open="' + esc(g.id) + '"><span><strong>' + esc(g.title) + '</strong> <span class="tag">' + esc(t(g.level)) + '</span> <span class="muted small">' + esc(t(g.category)) + '</span></span><span class="home-plant-arrow">›</span></button>'; }).join('') + '</div>';
    }
    if (m.sections && m.sections.length) {
      html += '<div class="card"><h3 style="margin-top:0">' + esc(t('Approfondimenti')) + '</h3>' +
        m.sections.map(function (s) { return '<h3>' + esc(s.title) + '</h3><p>' + esc(s.text) + '</p>'; }).join('') + '</div>';
    }
    v.innerHTML = html;
    el('md-back').onclick = function () { ui.methodId = null; render(); };
    var calcBtn = el('md-calc');
    if (calcBtn) calcBtn.onclick = function () {
      var preset = CC.SUBSTRATE_PRESETS.find(function (p) { return p.id === m.calcPreset; });
      if (!ui.calc) ui.calc = { presetId: 'coots', components: Object.assign({}, CC.SUBSTRATE_PRESETS[0].components), mode: 'litri', liters: 224, pots: 4, potLiters: 56, amendments: true };
      if (preset) { ui.calc.presetId = preset.id; ui.calc.components = Object.assign({}, preset.components); ui.calc.amendments = preset.amendments; }
      ui.substratoFrom = 'metodi'; ui.tab = 'calcolatori'; ui.calcTool = 'substrato'; render();
    };
    v.querySelectorAll('[data-method-brand]').forEach(function (b) {
      b.addEventListener('click', function () { ui.tab = 'marche'; ui.brandId = b.dataset.methodBrand; ui.variantId = null; ui.methodId = null; render(); });
    });
    bindGuideLinks(v);
  }
  var GUIDE_CATS = ['Basi di coltivazione', 'Living Soil', 'Organico', 'Ambiente e luce', 'Nutrizione e diagnosi', 'Training e chioma', 'Raccolta e concia', 'Estrazioni (panoramica)'];
  var GUIDE_LEVELS = ['Base', 'Intermedio', 'Avanzato'];
  function guideById(id) { return CONTENT.guides.find(function (g) { return g.id === id; }); }
  function guideTopicGuides(g) { return CONTENT.guides.filter(function (x) { return x.category === g.category && (x.topic || '') === (g.topic || ''); }); }
  function openGuide(id) {
    if (!guideById(id)) return;
    ui.tab = 'guide'; ui.guideId = id; ui.defView = null; ui.pestView = null; ui.lightView = false; ui.lgView = false; ui.plantId = null; ui.brandId = null;
    render();
  }
  function openLightGuide(chapterId) {
    ui.lgFrom = ui.lgView ? ui.lgFrom : (ui.lightView ? 'tabelle' : (ui.tab === 'guide' && ui.guideId ? 'guida' : ui.tab));
    ui.lgView = true; ui.co2View = false;
    if (chapterId !== undefined) ui.lg.chapterId = chapterId;
    render();
  }
  function openVpdCard() { openVpdTool(ui.lgView ? 'guida-zio' : 'hub'); }
  function bindGuideLinks(root) {
    if (!root) return;
    root.querySelectorAll('[data-guide-open]').forEach(function (b) {
      b.addEventListener('click', function () { openGuide(b.dataset.guideOpen); });
    });
    root.querySelectorAll('[data-def-open]').forEach(function (b) {
      b.addEventListener('click', function () { ui.tab = 'guide'; ui.guideId = null; ui.defView = 'grid'; ui.pestView = null; ui.lgView = false; render(); });
    });
    root.querySelectorAll('[data-pest-open]').forEach(function (b) {
      b.addEventListener('click', function () { ui.tab = 'guide'; ui.guideId = null; ui.pestView = 'grid'; ui.defView = null; ui.lgView = false; render(); });
    });
    root.querySelectorAll('[data-light-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.lightOpen === 'emergenza') ui.light.phaseId = 'emergenza';
        ui.lightFrom = ui.lgView ? 'guida-zio' : (ui.co2View ? 'co2' : ui.tab);
        ui.lgView = false; ui.co2View = false; ui.lightView = true; render();
      });
    });
    root.querySelectorAll('[data-lg-open]').forEach(function (b) {
      b.addEventListener('click', function () { openLightGuide(null); });
    });
    root.querySelectorAll('[data-lg-chapter]').forEach(function (b) {
      b.addEventListener('click', function () { openLightGuide(b.dataset.lgChapter); });
    });
    root.querySelectorAll('[data-vpd-open]').forEach(function (b) {
      b.addEventListener('click', function () { openVpdCard(); });
    });
    root.querySelectorAll('[data-co2-open]').forEach(function (b) {
      b.addEventListener('click', function () { openCo2(); });
    });
  }
  function guideInline(s) { return esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>'); }
  function guideTextHtml(text) {
    return String(text || '').split(/\n\s*\n/).map(function (block) {
      var lines = block.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
      if (!lines.length) return '';
      if (lines.length === 1 && lines[0].indexOf('## ') === 0) return '<h4 class="guide-h">' + guideInline(lines[0].slice(3)) + '</h4>';
      if (lines.every(function (l) { return l.indexOf('- ') === 0; })) return '<ul class="guide-ul">' + lines.map(function (l) { return '<li>' + guideInline(l.slice(2)) + '</li>'; }).join('') + '</ul>';
      if (lines.every(function (l) { return /^\d+\.\s/.test(l); })) return '<ol class="guide-ul">' + lines.map(function (l) { return '<li>' + guideInline(l.replace(/^\d+\.\s*/, '')) + '</li>'; }).join('') + '</ol>';
      return '<p>' + lines.map(guideInline).join('<br>') + '</p>';
    }).join('');
  }
  function guideDetailHtml(g) {
    var sibs = guideTopicGuides(g);
    var idx = sibs.indexOf(g);
    var next = idx >= 0 && idx < sibs.length - 1 ? sibs[idx + 1] : null;
    var prev = idx > 0 ? sibs[idx - 1] : null;
    var pathIds = CONTENT.guidePath || [];
    var pathIdx = pathIds.indexOf(g.id);
    var pathNext = pathIdx >= 0 && pathIdx < pathIds.length - 1 ? guideById(pathIds[pathIdx + 1]) : null;
    var html = '<button class="btn small secondary" id="guide-back">← ' + esc(t('Tutte le guide')) + '</button>' +
      '<div class="card guide-detail"><p class="small muted" style="margin:0">' + esc(t(g.category)) + (g.topic ? ' › ' + esc(t(g.topic)) : '') + '</p>' +
      (pathIdx >= 0 ? '<p class="small muted" style="margin:4px 0 0">' + esc(t('Percorso consigliato: lettura {n} di {tot}', { n: pathIdx + 1, tot: pathIds.length })) + '</p>' : '') +
      '<div class="plant-head"><span class="plant-name" style="font-size:19px">' + esc(g.title) + '</span><span class="tag">' + esc(t(g.level)) + '</span></div>' +
      (sibs.length > 1 ? '<div class="filter-row guide-levels">' + sibs.map(function (s) { return '<button data-guide-open="' + esc(s.id) + '"' + (s.id === g.id ? ' class="on"' : '') + '>' + esc(t(s.level)) + '</button>'; }).join('') + '</div>' : '') +
      guideTextHtml(g.text) +
      (g.table ? '<div class="table-wrap"><table class="diag"><thead><tr>' + g.table.head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + g.table.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : '') +
      (g.id === 'diagnosi-carenze' ? '<p><button class="btn small" data-def-open="1">🖼 ' + esc(t('Vedi le carenze in immagini')) + '</button></p>' : '') +
      (g.id === 'org-micorrize-ipm' ? '<p><button class="btn small" data-pest-open="1">🐛 ' + esc(t('Vedi parassiti e malattie in immagini')) + '</button></p>' : '') +
      (g.id === 'ambiente-illuminazione' ? '<p><button class="btn small" data-light-open="1">💡 ' + esc(t('Apri le tabelle operative')) + '</button><button class="btn small secondary" data-lg-open="1">📖 ' + esc(t('Apri la guida visuale dello Zio Wu')) + '</button></p>' : '') +
      (g.extra ? '<p>' + esc(g.extra) + '</p>' : '') +
      (g.sourceNote ? '<p class="small muted">' + esc(t('Fonti:')) + ' ' + esc(g.sourceNote) + '</p>' : '') +
      '<div class="guide-nav">' +
      (prev ? '<button class="btn small secondary" data-guide-open="' + esc(prev.id) + '">← ' + esc(t(prev.level)) + ': ' + esc(prev.title) + '</button>' : '') +
      (next ? '<button class="btn small" data-guide-open="' + esc(next.id) + '">' + esc(t('Continua con {level}:', { level: t(next.level) })) + ' ' + esc(next.title) + ' →</button>' : '') +
      (pathNext ? '<button class="btn small secondary" data-guide-open="' + esc(pathNext.id) + '">' + esc(t('Prossima nel percorso:')) + ' ' + esc(pathNext.title) + ' →</button>' : '') +
      '</div></div>';
    return html;
  }
  function guideMatches(g) {
    if (ui.guideLevel !== 'Tutti' && g.level !== ui.guideLevel) return false;
    if (ui.guideCat !== 'Tutti' && g.category !== ui.guideCat) return false;
    var q = (ui.guideQuery || '').trim().toLowerCase();
    if (q) {
      var hay = (g.title + ' ' + g.category + ' ' + t(g.category) + ' ' + (g.topic || '') + ' ' + t(g.topic || '') + ' ' + g.level + ' ' + t(g.level) + ' ' + g.text).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  }
  function guideFilterActive() {
    return ui.guideLevel !== 'Tutti' || ui.guideCat !== 'Tutti' || (ui.guideQuery || '').trim() !== '';
  }
  /* Unica lista numerata 1-39: 1-11 percorso consigliato, 12-39 le altre per categoria e livello. */
  function guideOrdered() {
    var pathIds = {};
    var ordered = [];
    (CONTENT.guidePath || []).forEach(function (id) {
      var g = guideById(id);
      if (g && !pathIds[id]) { pathIds[id] = true; ordered.push(g); }
    });
    var others = CONTENT.guides.filter(function (g) { return !pathIds[g.id]; });
    others.sort(function (a, b) {
      var ca = GUIDE_CATS.indexOf(a.category), cb = GUIDE_CATS.indexOf(b.category);
      if (ca !== cb) return ca - cb;
      var la = GUIDE_LEVELS.indexOf(a.level), lb = GUIDE_LEVELS.indexOf(b.level);
      if (la !== lb) return la - lb;
      return CONTENT.guides.indexOf(a) - CONTENT.guides.indexOf(b);
    });
    return ordered.concat(others).map(function (g, i) { return { g: g, n: i + 1, inPath: !!pathIds[g.id] }; });
  }
  function guideNumRowHtml(it) {
    return '<button class="guide-num-row' + (it.inPath ? ' path' : '') + '" data-guide-open="' + esc(it.g.id) + '" data-guide-num="' + it.n + '">' +
      '<span class="guide-num">' + it.n + '</span>' +
      '<span class="guide-row-main"><span class="guide-row-title">' + esc(it.g.title) + '</span><span class="guide-row-cat">' + esc(t(it.g.category)) + '</span></span>' +
      (it.inPath ? '<span class="tag guide-path-tag">' + esc(t('Percorso')) + '</span>' : '') +
      '<span class="tag">' + esc(t(it.g.level)) + '</span></button>';
  }
  function guideListHtml() {
    var notes = CONTENT.guideCategoryNotes || {};
    var ordered = guideOrdered();
    if (guideFilterActive()) {
      var results = ordered.filter(function (it) { return guideMatches(it.g); });
      if (!results.length) return '<div class="card"><p class="muted">' + esc(t('Nessuna guida trovata: prova a togliere filtri o a cercare un altro termine.')) + '</p></div>';
      var rh = '<h3 class="guide-section">' + esc(t('Risultati ({n})', { n: results.length })) + '</h3>';
      if (ui.guideCat !== 'Tutti' && notes[ui.guideCat]) rh += '<p class="small muted">' + esc(notes[ui.guideCat]) + '</p>';
      rh += '<div class="card guide-list-card">' + results.map(guideNumRowHtml).join('') + '</div>';
      return rh;
    }
    var pathLen = (CONTENT.guidePath || []).length;
    var html = '<div class="card guide-list-card">';
    html += '<div class="guide-group-head">' + esc(t('Percorso consigliato · 1–{n}', { n: pathLen })) + '</div><p class="small muted" style="margin:0 4px 4px">' + esc(t('Ordine di lettura per chi parte da zero.')) + '</p>';
    var lastCat = null;
    ordered.forEach(function (it) {
      if (!it.inPath && it.g.category !== lastCat) {
        lastCat = it.g.category;
        html += '<div class="guide-group-head">' + esc(t(lastCat)) + '</div>';
        if (notes[lastCat]) html += '<p class="small muted" style="margin:0 4px 4px">' + esc(notes[lastCat]) + '</p>';
      }
      html += guideNumRowHtml(it);
    });
    html += '</div>';
    return html;
  }
  /* ---------- Guida visiva carenze (v1.14) ---------- */
  function defLeavesLabel(key) {
    if (key === 'vecchie') return t('Foglie vecchie');
    if (key === 'giovani') return t('Foglie giovani');
    if (key === 'tutte') return t('Tutta la pianta');
    if (key === 'misto') return t('Quadro misto');
    return t('Riferimento');
  }
  function defEntryById(id) {
    var dv = CONTENT.deficiencyVisual;
    return dv ? dv.entries.find(function (e) { return e.id === id; }) : null;
  }
  function defCardHtml(e) {
    return '<button class="def-card" data-def-entry="' + esc(e.id) + '">' +
      '<span class="def-img-wrap"><img src="assets/carenze/thumbs/' + esc(e.img) + '" alt="' + esc(e.name) + '" loading="lazy"><span class="def-badge">' + esc(t('Illustrazione')) + '</span></span>' +
      '<span class="def-card-name">' + esc(e.name) + '</span>' +
      '<span class="tag">' + esc(defLeavesLabel(e.leavesKey)) + '</span></button>';
  }
  function defGridHtml() {
    var dv = CONTENT.deficiencyVisual;
    var healthy = dv.entries[0];
    var html = '<button class="btn small secondary" id="def-back">← ' + esc(t('Tutte le guide')) + '</button>' +
      '<h2>' + esc(t('Carenze in immagini')) + '</h2>' +
      '<p class="small muted">' + esc(t('Riconosci i sintomi dalle foglie: confronta la foglia sana con le 13 voci di carenze ed eccessi.')) + '</p>' +
      '<div class="def-warn">⚠ ' + esc(dv.warning) + '</div>' +
      '<p class="small muted">' + esc(t('Le illustrazioni sono disegni orientativi basati sulla descrizione dei sintomi; la foto è un esempio reale generico.')) + '</p>' +
      '<button class="def-card def-healthy" data-def-entry="' + esc(healthy.id) + '">' +
      '<span class="def-img-wrap"><img src="assets/carenze/thumbs/' + esc(healthy.img) + '" alt="' + esc(healthy.name) + '" loading="lazy"><span class="def-badge">' + esc(t('Illustrazione')) + '</span></span>' +
      '<span class="def-card-name">' + esc(healthy.name) + '</span>' +
      '<span class="tag">' + esc(defLeavesLabel(healthy.leavesKey)) + '</span></button>' +
      '<div class="def-grid">' + dv.entries.slice(1).map(defCardHtml).join('') + '</div>' +
      '<div class="card def-photo-card"><div class="def-img-wrap"><img src="assets/carenze/thumbs/' + esc(dv.photo.img) + '" alt="' + esc(dv.photo.name) + '" loading="lazy"><span class="def-badge photo">' + esc(t('Foto')) + '</span></div>' +
      '<p class="def-card-name">' + esc(dv.photo.name) + '</p>' +
      '<p>' + esc(dv.photo.caption) + '</p>' +
      '<p class="small muted">' + esc(dv.photo.attribution) + '</p></div>';
    return html;
  }
  function defDetailHtml(e) {
    var dv = CONTENT.deficiencyVisual;
    var healthy = dv.entries[0];
    var isHealthy = e.id === healthy.id;
    var html = '<button class="btn small secondary" id="def-back-grid">← ' + esc(t('Tutte le carenze in immagini')) + '</button>' +
      '<div class="card guide-detail"><div class="plant-head"><span class="plant-name" style="font-size:19px">' + esc(e.name) + '</span><span class="tag">' + esc(defLeavesLabel(e.leavesKey)) + '</span><span class="tag">' + esc(t('Illustrazione')) + '</span></div>' +
      '<button class="def-big" data-def-zoom="' + esc(e.img) + '"><img src="assets/carenze/' + esc(e.img) + '" alt="' + esc(e.name) + '"></button>' +
      '<p class="small muted" style="text-align:center">' + esc(t('Tocca l’immagine per ingrandirla')) + '</p>';
    if (!isHealthy) {
      html += '<h4 class="guide-h">' + esc(t('Confronto: sana e con sintomi')) + '</h4>' +
        '<div class="def-compare">' +
        '<figure><button class="def-big" data-def-zoom="' + esc(healthy.img) + '"><img src="assets/carenze/thumbs/' + esc(healthy.img) + '" alt="' + esc(healthy.name) + '" loading="lazy"></button><figcaption>' + esc(t('Sana')) + '</figcaption></figure>' +
        '<figure><button class="def-big" data-def-zoom="' + esc(e.img) + '"><img src="assets/carenze/thumbs/' + esc(e.img) + '" alt="' + esc(e.name) + '" loading="lazy"></button><figcaption>' + esc(e.name) + '</figcaption></figure>' +
        '</div>';
    }
    html += '<h4 class="guide-h">' + esc(t('Sintomi')) + '</h4><p>' + esc(e.symptoms) + '</p>' +
      '<h4 class="guide-h">' + esc(t('Mobilità — dove si vede prima')) + '</h4><p>' + esc(e.mobility) + '</p>' +
      (e.causes ? '<h4 class="guide-h">' + esc(t('Cause frequenti')) + '</h4><p>' + esc(e.causes) + '</p>' : '') +
      (e.corrections ? '<h4 class="guide-h">' + esc(t('Prima verifica e correzione generale')) + '</h4><p>' + esc(e.corrections) + '</p>' : '') +
      (e.confusable ? '<h4 class="guide-h">' + esc(t('Da non confondere con')) + '</h4><p>' + esc(e.confusable) + '</p>' : '') +
      '<div class="def-warn">⚠ ' + esc(dv.warning) + '</div>' +
      '<div class="guide-nav"><button class="btn small" data-guide-open="diagnosi-carenze">' + esc(t('Apri la guida Carenze ed eccessi')) + ' →</button></div>' +
      '</div>';
    return html;
  }
  function renderDefVisual() {
    var v = el('view');
    if (ui.defView && ui.defView !== 'grid') {
      var e = defEntryById(ui.defView);
      if (e) {
        v.innerHTML = defDetailHtml(e);
        el('def-back-grid').onclick = function () { ui.defView = 'grid'; render(); };
        v.querySelectorAll('[data-def-zoom]').forEach(function (b) {
          b.addEventListener('click', function () {
            var img = b.dataset.defZoom;
            var entry = CONTENT.deficiencyVisual.entries.find(function (x) { return x.img === img; });
            openModal('<h3>' + esc(entry ? entry.name : '') + '</h3><img class="def-zoom-img" src="assets/carenze/' + esc(img) + '" alt="' + esc(entry ? entry.name : '') + '"><p class="small muted">' + esc(t('Illustrazione')) + '</p><button class="btn" onclick="document.getElementById(\'modal-root\').innerHTML=\'\'">' + esc(t('Chiudi')) + '</button>');
          });
        });
        bindGuideLinks(v);
        return;
      }
      ui.defView = 'grid';
    }
    v.innerHTML = defGridHtml();
    el('def-back').onclick = function () { ui.defView = null; render(); };
    v.querySelectorAll('[data-def-entry]').forEach(function (b) {
      b.addEventListener('click', function () { ui.defView = b.dataset.defEntry; render(); });
    });
  }
  /* ---------- Guida visiva parassiti e malattie (v1.22) ---------- */
  function pestTypeLabel(key) { return key === 'malattia' ? t('Malattia') : t('Parassita'); }
  function pestZoneLabel(key) {
    if (key === 'apici') return t('Apici');
    if (key === 'substrato') return t('Substrato');
    if (key === 'fiori') return t('Fiori');
    if (key === 'radici') return t('Radici');
    return t('Foglie');
  }
  function pestEntryById(id) {
    var pv = CONTENT.pestVisual;
    return pv ? pv.entries.find(function (e) { return e.id === id; }) : null;
  }
  function pestBadgeHtml(e) {
    return e.imgKind === 'foto' ? '<span class="def-badge photo">' + esc(t('Foto')) + '</span>' : '<span class="def-badge">' + esc(t('Illustrazione')) + '</span>';
  }
  function pestCardHtml(e) {
    return '<button class="def-card" data-pest-entry="' + esc(e.id) + '">' +
      '<span class="def-img-wrap"><img src="assets/parassiti/thumbs/' + esc(e.img) + '" alt="' + esc(e.name) + '" loading="lazy">' + pestBadgeHtml(e) + '</span>' +
      '<span class="def-card-name">' + esc(e.name) + '</span>' +
      '<span class="pest-chips"><span class="tag">' + esc(pestTypeLabel(e.typeKey)) + '</span><span class="tag">' + esc(pestZoneLabel(e.zoneKey)) + '</span></span></button>';
  }
  function pestGridHtml() {
    var pv = CONTENT.pestVisual;
    return '<button class="btn small secondary" id="pest-back">← ' + esc(t('Tutte le guide')) + '</button>' +
      '<h2>' + esc(t('Parassiti e malattie in immagini')) + '</h2>' +
      '<p class="small muted">' + esc(t('10 voci con foto e illustrazioni: dove guardare, come riconoscerle e cosa fare con metodi biologici.')) + '</p>' +
      '<div class="def-warn">⚠ ' + esc(pv.warning) + '</div>' +
      '<p class="small muted">' + esc(t('Le foto sono esempi reali su piante ospiti diverse; le illustrazioni sono disegni orientativi basati sulla descrizione dei segni.')) + '</p>' +
      '<div class="def-grid">' + pv.entries.map(pestCardHtml).join('') + '</div>' +
      '<div class="card pest-overpar"><p class="def-card-name">💡 ' + esc(t('Bruciature da luce (Over-PAR): da non confondere')) + '</p>' +
      '<p>' + esc(t('Sbiancamenti, arricciamenti e crescita stentata sulle parti più esposte possono sembrare parassiti o carenze: confronta i sintomi Over-PAR nella guida visuale dell’illuminazione.')) + '</p>' +
      '<button class="btn small" data-lg-open="1">' + esc(t('Apri la guida visuale dello Zio Wu')) + ' →</button></div>';
  }
  function pestDetailHtml(e) {
    var pv = CONTENT.pestVisual;
    var guides = (e.guideIds || []).map(guideById).filter(Boolean);
    return '<button class="btn small secondary" id="pest-back-grid">← ' + esc(t('Tutte le voci parassiti e malattie')) + '</button>' +
      '<div class="card guide-detail"><div class="plant-head"><span class="plant-name" style="font-size:19px">' + esc(e.name) + '</span><span class="tag">' + esc(pestTypeLabel(e.typeKey)) + '</span><span class="tag">' + esc(pestZoneLabel(e.zoneKey)) + '</span><span class="tag">' + esc(e.imgKind === 'foto' ? t('Foto') : t('Illustrazione')) + '</span></div>' +
      '<button class="def-big" data-pest-zoom="' + esc(e.img) + '"><img src="assets/parassiti/' + esc(e.img) + '" alt="' + esc(e.name) + '"></button>' +
      '<p class="small muted" style="text-align:center">' + esc(t('Tocca l’immagine per ingrandirla')) + '</p>' +
      '<p class="small muted">' + esc(e.imgCaption) + (e.attribution ? ' ' + esc(e.attribution) + '.' : '') + '</p>' +
      '<h4 class="guide-h">' + esc(t('Riconoscimento')) + '</h4><p>' + esc(e.recognition) + '</p>' +
      '<h4 class="guide-h">' + esc(t('Condizioni favorevoli')) + '</h4><p>' + esc(e.conditions) + '</p>' +
      '<h4 class="guide-h">' + esc(t('Prevenzione')) + '</h4><p>' + esc(e.prevention) + '</p>' +
      '<h4 class="guide-h">' + esc(t('Controllo biologico')) + '</h4><p>' + esc(e.control) + '</p>' +
      '<h4 class="guide-h">' + esc(t('Da non confondere con')) + '</h4><p>' + esc(e.confusable) + '</p>' +
      '<p class="small muted">' + esc(e.sources) + '</p>' +
      '<div class="def-warn">⚠ ' + esc(pv.warning) + '</div>' +
      '<h4 class="guide-h">' + esc(t('Guide collegate')) + '</h4>' +
      '<div class="guide-nav">' + guides.map(function (g) { return '<button class="btn small" data-guide-open="' + esc(g.id) + '">' + esc(g.title) + ' →</button>'; }).join('') +
      '<button class="btn small secondary" data-def-open="1">🖼 ' + esc(t('Vedi le carenze in immagini')) + '</button></div>' +
      '</div>';
  }
  function renderPestVisual() {
    var v = el('view');
    if (ui.pestView && ui.pestView !== 'grid') {
      var e = pestEntryById(ui.pestView);
      if (e) {
        v.innerHTML = pestDetailHtml(e);
        el('pest-back-grid').onclick = function () { ui.pestView = 'grid'; render(); };
        v.querySelectorAll('[data-pest-zoom]').forEach(function (b) {
          b.addEventListener('click', function () {
            var img = b.dataset.pestZoom;
            var entry = CONTENT.pestVisual.entries.find(function (x) { return x.img === img; });
            openModal('<h3>' + esc(entry ? entry.name : '') + '</h3><img class="def-zoom-img" src="assets/parassiti/' + esc(img) + '" alt="' + esc(entry ? entry.name : '') + '"><p class="small muted">' + esc(entry ? entry.imgCaption : '') + (entry && entry.attribution ? ' ' + esc(entry.attribution) + '.' : '') + '</p><button class="btn" onclick="document.getElementById(\'modal-root\').innerHTML=\'\'">' + esc(t('Chiudi')) + '</button>');
          });
        });
        bindGuideLinks(v);
        return;
      }
      ui.pestView = 'grid';
    }
    v.innerHTML = pestGridHtml();
    el('pest-back').onclick = function () { ui.pestView = null; render(); };
    v.querySelectorAll('[data-pest-entry]').forEach(function (b) {
      b.addEventListener('click', function () { ui.pestView = b.dataset.pestEntry; render(); });
    });
    bindGuideLinks(v);
  }
  /* ---------- Illuminazione: tabelle operative (v1.17, guida Zio Wu / IBLABS) ---------- */
  function lightValueHtml(label, value, unit) {
    return '<div class="light-val"><span class="light-val-label">' + esc(label) + '</span><strong class="light-val-num">' + esc(value) + '</strong>' + (unit ? '<span class="light-val-unit">' + esc(unit) + '</span>' : '') + '</div>';
  }
  function lightCellHtml(cell) {
    return '<div class="light-grid">' +
      lightValueHtml('PPFD', CC.fmtIntRange(cell.ppfd[0], cell.ppfd[1]), 'µmol/m²/s') +
      lightValueHtml(t('Dimmer / Distanza'), CC.fmtRange(cell.dimmer[0], cell.dimmer[1]) + '%', CC.fmtRange(cell.dist[0], cell.dist[1]) + ' cm') +
      lightValueHtml('CO₂', CC.fmtIntRange(cell.co2[0], cell.co2[1]), 'ppm') +
      lightValueHtml('VPD / T / UR', CC.fmtRange(cell.vpd[0], cell.vpd[1]) + ' kPa', CC.fmtRange(cell.temp[0], cell.temp[1]) + ' °C · ' + CC.fmtRange(cell.rh[0], cell.rh[1]) + '%') +
      lightValueHtml('EC', CC.fmtRange(cell.ec[0], cell.ec[1]), 'mS/cm') +
      '</div>';
  }
  function lightFullTableHtml(L, cfg) {
    var head = '<tr><th>' + esc(t('Fase')) + '</th><th>PPFD</th><th>' + esc(t('Dimmer / Distanza')) + '</th><th>CO₂</th><th>VPD / T / UR</th><th>EC</th></tr>';
    var rows = CC.LIGHT_PHASES.map(function (ph) {
      var c = cfg.power.phases[ph.id];
      return '<tr><td><strong>' + esc(t(ph.label)) + '</strong></td><td>' + CC.fmtIntRange(c.ppfd[0], c.ppfd[1]) + '</td><td>' + CC.fmtRange(c.dimmer[0], c.dimmer[1]) + '% · ' + CC.fmtRange(c.dist[0], c.dist[1]) + ' cm</td><td>' + CC.fmtIntRange(c.co2[0], c.co2[1]) + '</td><td>' + CC.fmtRange(c.vpd[0], c.vpd[1]) + ' kPa · ' + CC.fmtRange(c.temp[0], c.temp[1]) + ' °C · ' + CC.fmtRange(c.rh[0], c.rh[1]) + '%</td><td>' + CC.fmtRange(c.ec[0], c.ec[1]) + '</td></tr>';
    }).join('');
    return '<div class="table-wrap"><table class="diag light-table"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>' +
      CC.LIGHT_PHASES.map(function (ph) {
        return '<p class="small"><strong>' + esc(t(ph.label)) + ' — ' + esc(t('Dieta consigliata')) + ':</strong> ' + esc(L.diets[ph.id].text) + '</p>';
      }).join('');
  }
  function renderLighting() {
    var v = el('view');
    var L = CONTENT.lighting;
    if (!L) { ui.lightView = false; render(); return; }
    var sel = ui.light;
    var found = CC.lightCell(L, sel.effId, sel.watts, sel.phaseId);
    if (!found) { ui.lightView = false; render(); return; }
    sel.effId = found.eff.id; sel.watts = found.power.w; sel.phaseId = found.phase.id;
    var html = '<button class="btn small secondary" id="light-back">← ' + esc(t('Indietro')) + '</button>' +
      '<h2>💡 ' + esc(t(L.title)) + '</h2>' +
      '<p class="small muted">' + esc(L.intro) + '</p>' +
      '<div class="card"><h3 class="light-h">' + esc(t('1 · Efficienza lampada')) + '</h3><div class="light-effs">' +
      L.efficiencies.map(function (e) {
        return '<button type="button" class="light-eff' + (e.id === sel.effId ? ' on' : '') + '" data-light-eff="' + esc(e.id) + '" aria-pressed="' + (e.id === sel.effId) + '"><strong>' + CC.fmtNum(e.eff) + ' µmol/J</strong><span>' + esc(e.effLabel) + '</span></button>';
      }).join('') + '</div>' +
      '<h3 class="light-h">' + esc(t('2 · Potenza')) + '</h3><div class="switch light-switch">' +
      found.eff.powers.map(function (p) {
        return '<button type="button" data-light-w="' + p.w + '"' + (p.w === sel.watts ? ' class="on"' : '') + '>' + p.w + ' W</button>';
      }).join('') + '</div>' +
      '<p class="small muted">' + esc(t('PPF totale')) + ': ~' + CC.fmtInt(found.power.ppf) + ' µmol/s · ' + esc(t('Spazio ideale')) + ': ' + esc(found.power.space) + '</p>' +
      '<h3 class="light-h">' + esc(t('3 · Fase')) + '</h3><div class="switch light-switch">' +
      CC.LIGHT_PHASES.map(function (ph) {
        return '<button type="button" data-light-phase="' + ph.id + '"' + (ph.id === sel.phaseId ? ' class="on"' : '') + '>' + esc(t(ph.label)) + '</button>';
      }).join('') + '</div></div>' +
      '<div class="card light-result"><h3 style="margin-top:0">' + esc(t(found.phase.label)) + ' · ' + CC.fmtNum(found.eff.eff) + ' µmol/J · ' + found.power.w + ' W</h3>' +
      lightCellHtml(found.cell) +
      '<h4 class="guide-h">' + esc(t('Dieta consigliata')) + '</h4><p>' + esc(L.diets[sel.phaseId].text) + '</p>' +
      '<div class="guide-nav"><button class="btn" id="light-to-vpd">' + esc(t('Usa nel calcolatore VPD/DLI')) + ' →</button>' +
      '<button class="btn secondary" id="light-full">' + esc(t(sel.fullTable ? 'Nascondi tabella completa' : 'Tabella completa')) + '</button></div>' +
      '<p class="small muted">' + esc(t('Il pulsante imposta nel calcolatore Ambiente la fase corrispondente, il PPFD centrale della fascia ({x} µmol/m²/s) e le ore di luce della fase ({h} h): poi regola con le tue misure reali.', { x: CC.fmtInt(CC.lightMidPpfd(found.cell)), h: found.phase.hours })) + '</p>' +
      (sel.fullTable ? '<h4 class="guide-h">' + esc(t('Tabella completa')) + ' — ' + CC.fmtNum(found.eff.eff) + ' µmol/J · ' + found.power.w + ' W</h4>' + lightFullTableHtml(L, found) : '') +
      '</div>' +
      '<div class="card"><h3 style="margin-top:0">' + esc(t('Note rapide su dimmer e altezza')) + '</h3><ul class="guide-ul">' +
      L.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' +
      '<p class="small muted">' + esc(L.vpdNote) + '</p>' +
      '<p class="small muted">' + esc(L.sourceNote) + '</p>' +
      '<div><button class="btn small secondary" data-guide-open="ambiente-illuminazione">📖 ' + esc(t('Guida: Illuminazione indoor')) + '</button><button class="btn small secondary" data-lg-open="1">📖 ' + esc(t('Apri la guida visuale dello Zio Wu')) + '</button></div></div>';
    v.innerHTML = html;
    el('light-back').onclick = function () {
      ui.lightView = false;
      if (ui.lightFrom === 'guida-zio') { ui.lgView = true; render(); return; }
      if (ui.lightFrom === 'co2') { ui.co2View = true; render(); return; }
      if (ui.lightFrom === 'calcolatori') { ui.tab = 'calcolatori'; ui.calcTool = null; render(); return; }
      ui.tab = ui.lightFrom || 'panoramica'; render();
    };
    v.querySelectorAll('[data-light-eff]').forEach(function (b) { b.addEventListener('click', function () { sel.effId = b.dataset.lightEff; render(); }); });
    v.querySelectorAll('[data-light-w]').forEach(function (b) { b.addEventListener('click', function () { sel.watts = +b.dataset.lightW; render(); }); });
    v.querySelectorAll('[data-light-phase]').forEach(function (b) { b.addEventListener('click', function () { sel.phaseId = b.dataset.lightPhase; render(); }); });
    el('light-full').onclick = function () { sel.fullTable = !sel.fullTable; render(); };
    el('light-to-vpd').onclick = function () {
      var s = state.settings.vpd || { airTemp: 25, rh: 60, offset: -2, ppfd: 600, hours: 18, phase: 'vegetativa' };
      s.phase = found.phase.vpdPhase;
      s.ppfd = CC.lightMidPpfd(found.cell);
      s.hours = found.phase.hours;
      state.settings.vpd = s;
      ui.lightView = false;
      save();
      openVpdTool('illuminazione');
    };
    bindGuideLinks(v);
  }

  /* ---------- Spazio e vasi (v1.19): pianificatore grow box ---------- */
  /* v1.24: Spazio e vasi si apre solo dall'hub Calcolatori (niente scheda doppione in Panoramica) */
  function spaceMapSvg(cfg, w, d, gap) {
    var D = cfg.diameterCm;
    var gridW = cfg.cols * D + (cfg.cols - 1) * gap;
    var gridD = cfg.rows * D + (cfg.rows - 1) * gap;
    var x0 = (w - gridW) / 2, y0 = (d - gridD) / 2;
    var fs = Math.max(8, Math.min(15, Math.max(w, d) / 16));
    var pad = fs * 1.6;
    var circles = '';
    for (var r = 0; r < cfg.rows; r++) {
      for (var c = 0; c < cfg.cols; c++) {
        var cx = x0 + D / 2 + c * (D + gap), cy = y0 + D / 2 + r * (D + gap);
        circles += '<circle class="sp-pot" cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (D / 2).toFixed(1) + '"/>' +
          '<circle class="sp-pot-c" cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + Math.max(1.2, D / 14).toFixed(1) + '"/>';
      }
    }
    return '<svg class="sp-map" viewBox="' + (-pad).toFixed(1) + ' ' + (-pad).toFixed(1) + ' ' + (w + pad * 2).toFixed(1) + ' ' + (d + pad * 2).toFixed(1) + '" role="img" aria-label="' + esc(t('Mappa dall’alto: box {w}×{d} cm', { w: w, d: d })) + '">' +
      '<rect class="sp-box" x="0" y="0" width="' + w + '" height="' + d + '"/>' + circles +
      '<text class="sp-lbl" x="' + (w / 2) + '" y="' + (d + fs * 1.25).toFixed(1) + '" text-anchor="middle" font-size="' + fs.toFixed(1) + '">' + w + ' cm</text>' +
      '<text class="sp-lbl" x="' + (-fs * 0.55).toFixed(1) + '" y="' + (d / 2) + '" text-anchor="middle" font-size="' + fs.toFixed(1) + '" transform="rotate(-90 ' + (-fs * 0.55).toFixed(1) + ' ' + (d / 2) + ')">' + d + ' cm</text></svg>';
  }
  function spaceConfigHtml(cfg, idx, w, d, gap) {
    var h = '<div class="card sp-config"><div class="plant-head"><span class="plant-name">' + esc(cfg.pots === 1 ? t('1 vaso × {l} L', { l: CC.fmtNum(cfg.liters) }) : t('{n} vasi × {l} L', { n: cfg.pots, l: CC.fmtNum(cfg.liters) })) + '</span>' +
      '<span class="tag">' + esc(t('Griglia {c}×{r}', { c: cfg.cols, r: cfg.rows })) + '</span></div>' +
      spaceMapSvg(cfg, w, d, gap) +
      '<div class="kv"><span>' + esc(t('Ø vaso')) + '</span><strong>' + esc(t('{d} cm · altezza ~{h} cm', { d: CC.fmtNum(cfg.diameterCm), h: CC.fmtNum(cfg.heightCm) })) + '</strong></div>' +
      '<div class="kv"><span>' + esc(t('Cella per pianta')) + '</span><span>' + esc(t('{w}×{d} cm', { w: CC.fmtNum(cfg.cellW), d: CC.fmtNum(cfg.cellD) })) + '</span></div>' +
      '<div class="kv"><span>' + esc(t('Area per pianta')) + '</span><span>' + esc(t('{a} cm²', { a: CC.fmtInt(cfg.areaPerPlantCm2) })) + '</span></div>' +
      '<div class="kv"><span>' + esc(t('Densità')) + '</span><span>' + esc(t('{d} piante/m²', { d: CC.fmtNum(cfg.densityPerM2) })) + '</span></div>' +
      '<div class="kv"><span>' + esc(t('Substrato totale')) + '</span><strong>' + esc(t('{tot} L', { tot: CC.fmtNum(cfg.totalLiters) })) + '</strong></div>';
    cfg.notes.forEach(function (n) { h += '<p class="small muted sp-note">• ' + esc(n) + '</p>'; });
    cfg.warnings.forEach(function (wn) { h += '<div class="sp-warn">⚠ ' + esc(wn) + '</div>'; });
    h += '<div class="guide-nav"><button class="btn small" data-sp-calc="' + idx + '">🧮 ' + esc(t('Usa nel calcolatore substrato')) + '</button>' +
      '<button class="btn small secondary" data-sp-create="' + idx + '">🌱 ' + esc(t('Crea piante')) + '</button></div></div>';
    return h;
  }
  function spaceResultsHtml() {
    var S = CONTENT.space;
    var sp = ui.space;
    var w = parseFloat(sp.w), d = parseFloat(sp.d);
    if (!(w >= 30 && w <= 400 && d >= 30 && d <= 400)) {
      return '<div class="card"><p class="muted">' + esc(t('Inserisci misure valide (30–400 cm).')) + '</p></div>';
    }
    var configs = CC.spaceConfigs(w, d, sp.method, sp.style, S);
    ui._spaceConfigs = configs;
    if (!configs.length) return '<div class="card"><p class="muted">' + esc(t('Nessun vaso del catalogo entra in questa box.')) + '</p></div>';
    var h = '<h3 class="sp-res-h">' + esc(t('Configurazioni suggerite')) + ' <span class="small muted">' + esc(t('Box {w}×{d} cm · {a} m²', { w: CC.fmtNum(w), d: CC.fmtNum(d), a: CC.fmtNum(Math.round(w * d / 100) / 100) })) + '</span></h3>';
    configs.forEach(function (cfg, i) { h += spaceConfigHtml(cfg, i, w, d, S.gapCm); });
    return h;
  }
  function spaceUseInCalc(cfg) {
    if (!ui.calc) ui.calc = { presetId: 'coots', components: Object.assign({}, CC.SUBSTRATE_PRESETS[0].components), mode: 'litri', liters: 224, pots: 4, potLiters: 56, amendments: true };
    ui.calc.mode = 'vasi';
    ui.calc.pots = cfg.pots;
    ui.calc.potLiters = cfg.liters;
    ui.substratoFrom = ui.spaceView ? 'spazio-overlay' : 'spazio-hub';
    ui.spaceView = false;
    ui.tab = 'calcolatori';
    ui.calcTool = 'substrato';
    render();
    var s2 = el('sc-step2');
    if (s2) s2.scrollIntoView({ block: 'start' });
    toast(t('Calcolatore impostato: {n} vasi × {l} L = {tot} L', { n: cfg.pots, l: CC.fmtNum(cfg.liters), tot: CC.fmtNum(cfg.totalLiters) }));
  }
  function spaceCreatePlants(cfg) {
    confirmModal(t('Crea piante'), cfg.pots === 1 ? t('Creare 1 pianta con vaso da {l} L?', { l: CC.fmtNum(cfg.liters) }) : t('Creare {n} piante con vasi da {l} L?', { n: cfg.pots, l: CC.fmtNum(cfg.liters) }), t('Crea piante'), function () {
      var names = {};
      state.plants.forEach(function (p) { names[p.name] = true; });
      var start = 1;
      while (names[t('Pianta {n}', { n: start })]) start++;
      for (var i = 0; i < cfg.pots; i++) {
        state.plants.push({
          id: nid(), name: t('Pianta {n}', { n: start + i }), strain: '', phase: 'germinazione',
          startDate: today(), phaseStartDate: today(), switchDate: null, plannedSwitchDate: null,
          potCount: 1, potLiters: cfg.liters, potDiameterCm: cfg.diameterCm,
          method: ui.space.method, notes: '', humidityDays: null, plantType: null, motherId: null,
          color: COLORS[state.plants.length % COLORS.length]
        });
      }
      state.onboarded = true;
      save();
      ui.spaceView = false;
      ui.tab = 'piante';
      ui.plantId = null;
      render();
      toast(cfg.pots === 1 ? t('1 pianta creata: la trovi in Le Mie Piante') : t('{n} piante create: le trovi in Le Mie Piante', { n: cfg.pots }));
    });
  }
  function renderSpace(fromShortcut) {
    var v = el('view');
    var S = CONTENT.space;
    if (!S) { ui.spaceView = false; ui.calcTool = null; render(); return; }
    var sp = ui.space;
    var rule = (S.methodRules || []).find(function (r) { return r.methodId === sp.method; });
    var html = (fromShortcut ? '<button class="btn small secondary" id="sp-back">← ' + esc(t('Indietro')) + '</button>' : '') +
      '<h2>📐 ' + esc(S.title) + '</h2>' +
      '<p class="small muted">' + esc(S.intro) + '</p>' +
      '<div class="card"><h3 class="light-h">' + esc(t('1 · Misure della grow box')) + '</h3>' +
      '<p class="small muted" style="margin:0 0 6px">' + esc(t('Misure standard (cm)')) + '</p><div class="sp-presets">' +
      S.presets.map(function (p) {
        return '<button type="button" class="sp-preset' + (sp.preset === p.id ? ' on' : '') + '" data-sp-preset="' + esc(p.id) + '" aria-pressed="' + (sp.preset === p.id) + '">' + p.w + '×' + p.d + '</button>';
      }).join('') + '</div>' +
      '<div class="row2"><div><label for="sp-w">' + esc(t('Larghezza cm')) + '</label><input type="number" id="sp-w" min="30" max="400" step="1" value="' + esc(sp.w) + '"></div>' +
      '<div><label for="sp-d">' + esc(t('Profondità cm')) + '</label><input type="number" id="sp-d" min="30" max="400" step="1" value="' + esc(sp.d) + '"></div></div>' +
      '<h3 class="light-h">' + esc(t('2 · Metodo di coltivazione')) + '</h3><div class="sp-methods">' +
      CONTENT.methods.map(function (m) {
        return '<button type="button" class="sp-method' + (sp.method === m.id ? ' on' : '') + '" data-sp-method="' + esc(m.id) + '" aria-pressed="' + (sp.method === m.id) + '">' + esc(m.name) + '</button>';
      }).join('') + '</div>' +
      (rule && rule.note ? '<p class="small muted">' + esc(rule.note) + '</p>' : '') +
      '<h3 class="light-h">' + esc(t('3 · Stile')) + '</h3><div class="sp-styles">' +
      S.styles.map(function (s) {
        var dens = s.densityMin > 0 ? t('{min}–{max} piante/m²', { min: s.densityMin, max: s.densityMax }) : t('1 pianta');
        return '<button type="button" class="sp-style' + (sp.style === s.id ? ' on' : '') + '" data-sp-style="' + esc(s.id) + '" aria-pressed="' + (sp.style === s.id) + '">' +
          '<span class="sp-style-name">' + esc(s.name) + '</span>' +
          '<span class="sp-style-meta">' + esc(dens) + ' · ' + esc(s.vegLabel) + '</span>' +
          '<span class="sp-style-desc">' + esc(s.desc) + '</span></button>';
      }).join('') + '</div></div>' +
      '<div id="sp-results">' + spaceResultsHtml() + '</div>' +
      '<div class="card"><h3 style="margin-top:0">' + esc(t('Fonti e metodo')) + '</h3><ul class="guide-ul">' +
      S.declarations.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<p class="small muted">' + esc(S.sourceNote) + '</p>' +
      '<button class="btn small" data-co2-open="1">🫧 ' + esc(t('Calcolatore CO2 per questa box')) + '</button></div>';
    v.innerHTML = html;
    function bindResults() {
      v.querySelectorAll('[data-sp-calc]').forEach(function (b) {
        b.addEventListener('click', function () { var cfg = (ui._spaceConfigs || [])[+b.dataset.spCalc]; if (cfg) spaceUseInCalc(cfg); });
      });
      v.querySelectorAll('[data-sp-create]').forEach(function (b) {
        b.addEventListener('click', function () { var cfg = (ui._spaceConfigs || [])[+b.dataset.spCreate]; if (cfg) spaceCreatePlants(cfg); });
      });
    }
    function refreshResults() {
      var box = el('sp-results');
      if (box) { box.innerHTML = spaceResultsHtml(); bindResults(); }
      v.querySelectorAll('[data-sp-preset]').forEach(function (b) {
        var on = sp.preset === b.dataset.spPreset;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on);
      });
    }
    v.querySelectorAll('[data-co2-open]').forEach(function (b) { b.addEventListener('click', function () { var cc = co2Settings(); cc.w = sp.w; cc.d = sp.d; cc.preset = sp.preset; save(); openCo2(ui.spaceView ? 'spazio-overlay' : 'spazio-hub'); }); });
    var spBack = el('sp-back');
    if (spBack) spBack.onclick = function () {
      ui.spaceView = false;
      if (ui.spaceFrom === 'hub' || ui.spaceFrom === 'calcolatore') { ui.tab = 'calcolatori'; ui.calcTool = ui.spaceFrom === 'calcolatore' ? 'substrato' : null; render(); if (ui.calcTool === 'substrato') { var s2 = el('sc-step2'); if (s2) s2.scrollIntoView({ block: 'start' }); } return; }
      ui.tab = ui.spaceFrom || 'panoramica';
      render();
    };
    v.querySelectorAll('[data-sp-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = S.presets.find(function (x) { return x.id === b.dataset.spPreset; });
        if (!p) return;
        sp.preset = p.id; sp.w = p.w; sp.d = p.d;
        render();
      });
    });
    ['sp-w', 'sp-d'].forEach(function (id) {
      el(id).addEventListener('input', function () {
        sp[id === 'sp-w' ? 'w' : 'd'] = this.value;
        sp.preset = null;
        refreshResults();
      });
    });
    v.querySelectorAll('[data-sp-method]').forEach(function (b) {
      b.addEventListener('click', function () { sp.method = b.dataset.spMethod; render(); });
    });
    v.querySelectorAll('[data-sp-style]').forEach(function (b) {
      b.addEventListener('click', function () { sp.style = b.dataset.spStyle; render(); });
    });
    bindResults();
  }

  /* ---------- v1.23: Calcolatore CO2 ---------- */
  var CO2_PRESET_H = { '60x60': 160, '80x80': 180, '100x100': 200, '120x120': 200, '120x60': 180, '150x150': 220, '240x120': 220 };
  function co2Settings() {
    if (!state.settings.co2) state.settings.co2 = defaultState().settings.co2;
    return state.settings.co2;
  }
  function co2BagStatusNow() {
    var c = co2Settings();
    if (!c.bagActivatedOn) return null;
    return CC.co2BagStatus(c.bagActivatedOn, CC.co2BagMonths(c.bagType, CONTENT.co2), today());
  }
  function co2BagCardHtml() {
    var st = co2BagStatusNow();
    if (!st || !st.warn) return '';
    var c = co2Settings();
    var typeLabel = c.bagType === '365' ? 'ExHale 365' : c.bagType === 'xl' ? 'ExHale XL' : 'ExHale Original';
    var txt = st.state === 'scaduto'
      ? t('Sacchetti CO2 {type}: durata dichiarata scaduta il {d}. Sostituiscili: la produzione è calata e il livello ppm reale va verificato con un sensore.', { type: typeLabel, d: CC.fmtDate(st.replaceOn) })
      : t('Sacchetti CO2 {type}: sostituzione stimata il {d} (tra {n} giorni). La produzione cala nel tempo: verifica il livello ppm con un sensore.', { type: typeLabel, d: CC.fmtDate(st.replaceOn), n: st.daysLeft });
    return '<div class="card"><h3 style="margin-top:0">🫧 ' + esc(t('Sacchetti CO2 da sostituire')) + '</h3>' +
      '<p class="small">' + esc(txt) + '</p>' +
      '<button class="btn small" data-co2-open="1">' + esc(t('Apri il calcolatore CO2')) + '</button></div>';
  }
  function co2VerdictText(v) {
    if (v === 'plausibili') return t('Con box sigillata e copertura piena, i sacchetti possono plausibilmente raggiungere il target: livello stimato senza controllo, da verificare con un sensore.');
    if (v === 'limite') return t('Target al limite per i sacchetti: potrebbero non bastare, soprattutto con la produzione in calo. Per un livello stabile e controllato la bombola con sensore è la scelta affidabile.');
    if (v === 'insufficienti') return t('Target troppo alto per i sacchetti: serve la bombola con elettrovalvola e sensore CO2.');
    return t('Con questo ricambio d\u2019aria i sacchetti sono inefficaci: la CO2 viene estratta prima di accumularsi. Sigilla la box o passa alla bombola con controllo del ricambio.');
  }
  function co2ResultsHtml() {
    var D = CONTENT.co2;
    var c = co2Settings();
    var ex = (D.exchange || []).find(function (x) { return x.id === c.exchangeId; }) || D.exchange[0];
    var ach = c.achCustom !== '' && c.achCustom != null && parseFloat(c.achCustom) >= 0 ? parseFloat(c.achCustom) : ex.ach;
    var eff = c.effCustom !== '' && c.effCustom != null && parseFloat(c.effCustom) > 0 ? parseFloat(c.effCustom) : parseFloat(c.eff);
    var r = CC.co2Calc({
      w: c.w, d: c.d, h: c.h, eff: eff, phaseId: c.phaseId,
      targetPpm: c.target, baselinePpm: c.baseline, ach: ach, hours: c.hours,
      tankKg: c.tankCustom !== '' && parseFloat(c.tankCustom) > 0 ? parseFloat(c.tankCustom) : c.tankKg,
      refillPrice: c.refillPrice, bagPrice: c.bagPrice
    }, D, CONTENT.lighting);
    if (!r) return '<div class="card"><p class="muted">' + esc(t('Inserisci misure valide della box.')) + '</p></div>';
    var band = (D.bands || []).find(function (b) { return b.id === r.band.id; }) || r.band;
    var h = '';
    /* Livello consigliato */
    h += '<div class="card co2-main"><h3 style="margin-top:0">🎯 ' + esc(t('Livello CO2 consigliato per la tua lampada')) + '</h3>' +
      '<div class="co2-big">' + CC.fmtIntRange(band.co2[0], band.co2[1]) + ' <span>ppm</span></div>' +
      '<p class="small muted">' + esc(band.label || '') + ' · ' + esc(t('target usato nei calcoli: {x} ppm', { x: CC.fmtInt(r.target) })) + '</p>' +
      '<div class="kv"><span>' + esc(t('Volume box')) + '</span><strong>' + CC.fmtNum(r.volumeM3) + ' m³</strong></div>' +
      '<div class="kv"><span>' + esc(t('Superficie chioma (pavimento)')) + '</span><span>' + CC.fmtNum(r.floorM2) + ' m²</span></div>' +
      '<div class="kv"><span>' + esc(t('Salto da colmare')) + '</span><span>' + CC.fmtInt(r.baseline) + ' → ' + CC.fmtInt(r.target) + ' ppm (Δ ' + CC.fmtInt(r.delta) + ')</span></div></div>';
    /* Calcolo passo passo */
    h += '<div class="card"><h3 style="margin-top:0">🧮 ' + esc(t('Il calcolo, passo passo')) + '</h3>' +
      '<div class="kv"><span>' + esc(t('1 · Volume')) + '</span><span>' + CC.fmtNum(c.w) + '×' + CC.fmtNum(c.d) + '×' + CC.fmtNum(c.h) + ' cm = ' + CC.fmtNum(r.volumeM3) + ' m³</span></div>' +
      '<div class="kv"><span>' + esc(t('2 · Primo riempimento')) + '</span><strong>' + CC.fmtNum(r.fillG) + ' g</strong></div>' +
      '<p class="small muted">' + esc(t('{v} m³ × Δ{d} ppm × 1,83 / 1000 = {g} g di CO2 ({l} L di gas). Riempire costa poco: mantenere il livello è la parte che consuma.', { v: CC.fmtNum(r.volumeM3), d: CC.fmtInt(r.delta), g: CC.fmtNum(r.fillG), l: CC.fmtNum(r.fillL) })) + '</p>' +
      '<div class="kv"><span>' + esc(t('3 · Assorbimento piante (stima)')) + '</span><span>' + CC.fmtNum(r.uptakeGh) + ' g/h</span></div>' +
      '<p class="small muted">' + esc(t('{a} m² × 4 g/m²/h × (PPFD {p}/1000). PPFD centrale dalle tabelle operative per la tua efficienza e fase.', { a: CC.fmtNum(r.floorM2), p: CC.fmtInt(r.ppfdMid) })) + '</p>' +
      '<div class="kv"><span>' + esc(t('4 · Perdite per ricambio aria')) + '</span><span>' + CC.fmtNum(r.lossGh) + ' g/h</span></div>' +
      '<p class="small muted">' + esc(t('{v} m³ × {ach} ricambi/h × Δ{d} ppm × 1,83 / 1000.', { v: CC.fmtNum(r.volumeM3), ach: CC.fmtNum(ach), d: CC.fmtInt(r.delta) })) + '</p>' +
      '<div class="kv"><span>' + esc(t('5 · Portata media di mantenimento')) + '</span><strong>' + CC.fmtNum(r.holdGh) + ' g/h · ' + CC.fmtNum(r.holdLmin) + ' L/min</strong></div>' +
      '<div class="kv"><span>' + esc(t('Consumo giornaliero ({h} h di luce)')) + '</span><strong>' + CC.fmtNum(r.dailyG) + ' g/giorno</strong></div></div>';
    /* Sacchetti in evidenza */
    h += '<div class="card co2-bags"><h3 style="margin-top:0">🫧 ' + esc(t('Quanti sacchetti servono per questo spazio')) + '</h3>' +
      '<div class="co2-big">' + r.bagsOriginal + ' <span>' + esc(r.bagsOriginal === 1 ? t('sacchetto Original/365') : t('sacchetti Original/365')) + '</span></div>' +
      '<p class="small muted">' + esc(t('Volume {v} m³ ÷ copertura dichiarata {c} m³ a sacchetto, arrotondato per eccesso. In alternativa: {n} sacchetto XL (copertura {x} m³).', { v: CC.fmtNum(r.volumeM3), c: CC.fmtNum(D.bags.originalM3), n: r.bagsXl, x: CC.fmtNum(D.bags.xlM3) })) + '</p>' +
      '<div class="kv"><span>' + esc(t('Livello realistico con i sacchetti (stima)')) + '</span><strong>≈ ' + CC.fmtIntRange(r.reachableLow, r.reachableHigh) + ' ppm</strong></div>' +
      '<p class="small muted">' + esc(t('In box sigillata e coperta: circa +{r} ppm sopra la base fino al valore dichiarato dal produttore (~{c} ppm). Nessun controllo: produzione 24/7, massima nella fase piena e calante nel tempo.', { r: CC.fmtInt(D.bags.risePpm), c: CC.fmtInt(D.bags.claimPpm) })) + '</p>' +
      '<div class="sp-warn">⚠ ' + esc(co2VerdictText(r.verdict)) + '</div>' +
      '<div class="kv"><span>' + esc(t('Durata dichiarata')) + '</span><span>' + esc(t('Original/XL: {m} mesi · 365: fino a {m9} mesi (circa {p} di produzione piena)', { m: D.bags.months, m9: D.bags.months365, p: D.bags.peakMonths })) + '</span></div>' +
      (r.bagCostDay != null ? '<div class="kv"><span>' + esc(t('Costo sacchetti stimato')) + '</span><span>' + CC.fmtNum(r.bagCostDay) + ' €/giorno</span></div>' : '') +
      '<p class="small muted">' + esc(D.bags.note) + '</p></div>';
    /* Bombola */
    h += '<div class="card"><h3 style="margin-top:0">🛢️ ' + esc(t('Bombola: durata stimata')) + '</h3>' +
      '<div class="kv"><span>' + esc(t('Bombola da {k} kg', { k: CC.fmtNum(r.tankKg) })) + '</span><strong>' + (r.tankDays != null ? '≈ ' + CC.fmtNum(r.tankDays) + ' ' + esc(t('giorni di luce')) : '—') + '</strong></div>' +
      '<p class="small muted">' + esc(t('{k} kg ÷ {g} g/giorno. Stima con le ipotesi sopra: il consumo reale si misura con un sensore CO2.', { k: CC.fmtNum(r.tankKg), g: CC.fmtNum(r.dailyG) })) + '</p>' +
      (r.tankCostDay != null ? '<div class="kv"><span>' + esc(t('Costo bombola stimato')) + '</span><span>' + CC.fmtNum(r.tankCostDay) + ' €/giorno</span></div>' : '') +
      '</div>';
    /* Confronto */
    h += '<div class="card"><h3 style="margin-top:0">⚖️ ' + esc(t('Bombola o sacchetti?')) + '</h3>' +
      '<div class="co2-compare"><div><strong>🛢️ ' + esc(t('Bombola')) + '</strong><ul class="guide-ul">' +
      '<li>' + esc(t('Controllo preciso con elettrovalvola e sensore: livello stabile al target.')) + '</li>' +
      '<li>' + esc(t('Si spegne di notte e con l\u2019estrazione: niente sprechi.')) + '</li>' +
      '<li>' + esc(t('Durata calcolata: ≈ {d} giorni con {k} kg.', { d: r.tankDays != null ? CC.fmtNum(r.tankDays) : '—', k: CC.fmtNum(r.tankKg) })) + '</li>' +
      (r.tankCostDay != null ? '<li>' + esc(t('Costo stimato: {c} €/giorno.', { c: CC.fmtNum(r.tankCostDay) })) + '</li>' : '') +
      '<li>' + esc(t('Serve sensore con allarme e bombola fissata in sicurezza.')) + '</li></ul></div>' +
      '<div><strong>🫧 ' + esc(t('Sacchetti')) + '</strong><ul class="guide-ul">' +
      '<li>' + esc(t('Nessun controllo: produzione continua 24/7, non regolabile.')) + '</li>' +
      '<li>' + esc(t('Livello stimato ≈ {a}–{b} ppm in box sigillata, calante nel tempo.', { a: CC.fmtInt(r.reachableLow), b: CC.fmtInt(r.reachableHigh) })) + '</li>' +
      '<li>' + esc(t('Durata dichiarata: {m} mesi (365 fino a {m9}).', { m: D.bags.months, m9: D.bags.months365 })) + '</li>' +
      (r.bagCostDay != null ? '<li>' + esc(t('Costo stimato: {c} €/giorno.', { c: CC.fmtNum(r.bagCostDay) })) + '</li>' : '') +
      '<li>' + esc(t('Inefficaci con estrazione moderata o forte.')) + '</li></ul></div></div>' +
      '<p class="small muted">' + esc(t('In sintesi: sacchetti per box piccole e sigillate con target moderato; bombola con sensore quando il target è alto o vuoi un livello stabile.')) + '</p></div>';
    /* Avvisi calcolo */
    r.warnings.forEach(function (wn) { h += '<div class="sp-warn">⚠ ' + esc(wn) + '</div>'; });
    return h;
  }
  function co2BagTrackerHtml() {
    var D = CONTENT.co2;
    var c = co2Settings();
    var st = co2BagStatusNow();
    var months = CC.co2BagMonths(c.bagType, D);
    var h = '<div class="card"><h3 style="margin-top:0">📅 ' + esc(t('Sacchetti in uso: durata e sostituzione')) + '</h3>' +
      '<label>' + esc(t('Tipo di sacchetto')) + '</label><div class="sp-methods">' +
      [{ id: 'original', label: 'Original · ' + D.bags.months + ' ' + t('mesi') }, { id: '365', label: '365 · ' + t('fino a') + ' ' + D.bags.months365 + ' ' + t('mesi') }, { id: 'xl', label: 'XL · ' + D.bags.months + ' ' + t('mesi') }].map(function (b) {
        return '<button type="button" class="sp-method' + (c.bagType === b.id ? ' on' : '') + '" data-co2-bagtype="' + b.id + '" aria-pressed="' + (c.bagType === b.id) + '">' + esc(b.label) + '</button>';
      }).join('') + '</div>' +
      '<label for="co2-bag-date">' + esc(t('Data di attivazione')) + '</label><input type="date" id="co2-bag-date" value="' + esc(c.bagActivatedOn || '') + '">' +
      '<p class="small muted">' + esc(t('Durata dichiarata dal produttore: {m} mesi. La produzione non è costante: dopo l\u2019attivazione (per il 365 colonizzazione di {a}–{b} giorni) è massima nella fase piena, poi decresce: anche il livello ppm reale cala col tempo e va verificato con un sensore.', { m: months, a: D.bags.colonizeDays[0], b: D.bags.colonizeDays[1] })) + '</p>';
    if (st) {
      h += '<div class="kv"><span>' + esc(t('Sostituzione stimata')) + '</span><strong>' + CC.fmtDate(st.replaceOn) + '</strong></div>' +
        '<div class="kv"><span>' + esc(t('Tempo rimanente')) + '</span><span>' + (st.daysLeft < 0 ? esc(t('scaduta da {n} giorni', { n: -st.daysLeft })) : esc(t('circa {m} mesi ({n} giorni)', { m: CC.fmtNum(st.monthsLeft), n: st.daysLeft }))) + '</span></div>' +
        (st.warn ? '<div class="sp-warn">⚠ ' + esc(st.state === 'scaduto' ? t('Durata dichiarata scaduta: sostituisci i sacchetti.') : t('Ultimi 30 giorni di durata dichiarata: prepara la sostituzione.')) + '</div>' : '') +
        '<button class="btn small" id="co2-bag-replaced">✔ ' + esc(t('Segna sostituito oggi')) + '</button>';
    } else {
      h += '<p class="small muted">' + esc(t('Imposta la data di attivazione: l\u2019app stima i mesi rimanenti e ti avvisa in Panoramica e nella notifica quando la sostituzione si avvicina (ultimi 30 giorni).')) + '</p>';
    }
    return h + '</div>';
  }
  function renderCo2() {
    var v = el('view');
    var D = CONTENT.co2;
    if (!D) { ui.co2View = false; render(); return; }
    var c = co2Settings();
    var presets = (CONTENT.space && CONTENT.space.presets) || [];
    var ex = (D.exchange || []).find(function (x) { return x.id === c.exchangeId; }) || D.exchange[0];
    var html = '<button class="btn small secondary" id="co2-back">← ' + esc(t('Indietro')) + '</button>' +
      '<h2>🫧 ' + esc(D.title) + '</h2><p class="small muted">' + esc(D.intro) + '</p>' +
      '<div class="card"><h3 class="light-h">' + esc(t('1 · Box e lampada')) + '</h3>' +
      '<p class="small muted" style="margin:0 0 6px">' + esc(t('Misure standard (cm)')) + '</p><div class="sp-presets">' +
      presets.map(function (p) {
        return '<button type="button" class="sp-preset' + (c.preset === p.id ? ' on' : '') + '" data-co2-preset="' + esc(p.id) + '" aria-pressed="' + (c.preset === p.id) + '">' + p.w + '×' + p.d + '</button>';
      }).join('') + '</div>' +
      '<div class="row3"><div><label for="co2-w">' + esc(t('Larghezza cm')) + '</label><input type="number" id="co2-w" min="30" max="400" value="' + esc(c.w) + '"></div>' +
      '<div><label for="co2-d">' + esc(t('Profondità cm')) + '</label><input type="number" id="co2-d" min="30" max="400" value="' + esc(c.d) + '"></div>' +
      '<div><label for="co2-h">' + esc(t('Altezza cm')) + '</label><input type="number" id="co2-h" min="50" max="400" value="' + esc(c.h) + '"></div></div>' +
      '<label>' + esc(t('Efficienza lampada (µmol/J)')) + '</label><div class="sp-methods">' +
      [2.2, 2.7, 3.1].map(function (e) {
        var on = !(parseFloat(c.effCustom) > 0) && parseFloat(c.eff) === e;
        return '<button type="button" class="sp-method' + (on ? ' on' : '') + '" data-co2-eff="' + e + '" aria-pressed="' + on + '">' + CC.fmtNum(e) + '</button>';
      }).join('') + '</div>' +
      '<div class="row2"><div><label for="co2-eff-custom">' + esc(t('oppure efficienza libera')) + '</label><input type="number" step="0.1" id="co2-eff-custom" value="' + esc(c.effCustom) + '" placeholder="2,8"></div>' +
      '<div><label>' + esc(t('Fase')) + '</label><div class="sp-methods">' +
      [{ id: 'vegetativa', label: t('Vegetativa') }, { id: 'fioritura', label: t('Fioritura') }].map(function (f) {
        return '<button type="button" class="sp-method' + (c.phaseId === f.id ? ' on' : '') + '" data-co2-phase="' + f.id + '" aria-pressed="' + (c.phaseId === f.id) + '">' + esc(f.label) + '</button>';
      }).join('') + '</div></div></div>' +
      '<h3 class="light-h">' + esc(t('2 · Target e ricambio aria')) + '</h3>' +
      '<div class="row2"><div><label for="co2-target">' + esc(t('Target ppm (vuoto = consigliato)')) + '</label><input type="number" step="10" id="co2-target" value="' + esc(c.target) + '" placeholder="auto"></div>' +
      '<div><label for="co2-baseline">' + esc(t('CO2 di partenza ppm')) + '</label><input type="number" step="10" id="co2-baseline" value="' + esc(c.baseline) + '"></div></div>' +
      '<label>' + esc(t('Ricambio aria')) + '</label><div class="sp-methods">' +
      D.exchange.map(function (x) {
        var on = !(parseFloat(c.achCustom) >= 0 && c.achCustom !== '') && c.exchangeId === x.id;
        return '<button type="button" class="sp-method' + (on ? ' on' : '') + '" data-co2-exchange="' + esc(x.id) + '" aria-pressed="' + on + '">' + esc(x.label) + '</button>';
      }).join('') + '</div>' +
      '<p class="small muted">' + esc(ex.note || '') + '</p>' +
      '<div class="row2"><div><label for="co2-ach">' + esc(t('oppure ricambi/ora liberi (ACH)')) + '</label><input type="number" step="0.25" id="co2-ach" value="' + esc(c.achCustom) + '" placeholder="' + CC.fmtNum(ex.ach) + '"></div>' +
      '<div><label for="co2-hours">' + esc(t('Ore di luce')) + '</label><input type="number" step="0.5" id="co2-hours" value="' + esc(c.hours) + '"></div></div>' +
      '<p class="small muted">' + esc(t('I tuoi ACH reali = portata estrattore (m³/h) ÷ volume box (m³).')) + '</p>' +
      '<h3 class="light-h">' + esc(t('3 · Sistema e costi (facoltativi)')) + '</h3>' +
      '<label>' + esc(t('Bombola')) + '</label><div class="sp-methods">' +
      D.tanks.map(function (k) {
        var on = !(parseFloat(c.tankCustom) > 0) && parseFloat(c.tankKg) === k;
        return '<button type="button" class="sp-method' + (on ? ' on' : '') + '" data-co2-tank="' + k + '" aria-pressed="' + on + '">' + k + ' kg</button>';
      }).join('') + '</div>' +
      '<div class="row3"><div><label for="co2-tank-custom">' + esc(t('kg liberi')) + '</label><input type="number" step="0.5" id="co2-tank-custom" value="' + esc(c.tankCustom) + '"></div>' +
      '<div><label for="co2-refill">' + esc(t('Prezzo ricarica €')) + '</label><input type="number" step="0.5" id="co2-refill" value="' + esc(c.refillPrice) + '"></div>' +
      '<div><label for="co2-bagprice">' + esc(t('Prezzo sacchetto €')) + '</label><input type="number" step="0.5" id="co2-bagprice" value="' + esc(c.bagPrice) + '"></div></div></div>' +
      '<div id="co2-results">' + co2ResultsHtml() + '</div>' +
      '<div id="co2-tracker">' + co2BagTrackerHtml() + '</div>' +
      '<div class="card co2-safety"><h3 style="margin-top:0">⚠️ ' + esc(t('Sicurezza CO2 — sempre')) + '</h3><ul class="guide-ul">' +
      D.safety.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="guide-nav"><button class="btn small secondary" data-lg-chapter-open="colli">🌈 ' + esc(t('Capitolo sinergia Luce–CO2')) + '</button>' +
      '<button class="btn small secondary" data-light-open="1">💡 ' + esc(t('Tabelle operative (colonna CO2)')) + '</button></div>' +
      '<div class="card"><h3 style="margin-top:0">' + esc(t('Fonti e metodo')) + '</h3><ul class="guide-ul">' +
      D.declarations.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<p class="small muted">' + esc(D.sourceNote) + '</p></div>';
    v.innerHTML = html;
    function refresh() {
      var box = el('co2-results');
      if (box) box.innerHTML = co2ResultsHtml();
    }
    function refreshTracker() {
      var box = el('co2-tracker');
      if (box) { box.innerHTML = co2BagTrackerHtml(); bindTracker(); }
    }
    function persist() { save(); }
    el('co2-back').onclick = function () {
      ui.co2View = false;
      if (ui.co2From === 'guida-zio') { ui.lgView = true; render(); return; }
      if (ui.co2From === 'spazio-overlay') { ui.spaceView = true; render(); return; }
      if (ui.co2From === 'spazio-hub') { ui.tab = 'calcolatori'; ui.calcTool = 'spazio'; render(); return; }
      if (ui.co2From === 'calcolatori') { ui.tab = 'calcolatori'; ui.calcTool = null; render(); return; }
      ui.tab = ui.co2From || 'panoramica';
      render();
    };
    v.querySelectorAll('[data-co2-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = presets.find(function (x) { return x.id === b.dataset.co2Preset; });
        if (!p) return;
        c.preset = p.id; c.w = p.w; c.d = p.d; c.h = CO2_PRESET_H[p.id] || 200;
        persist(); render();
      });
    });
    [['co2-w', 'w'], ['co2-d', 'd'], ['co2-h', 'h'], ['co2-eff-custom', 'effCustom'], ['co2-target', 'target'], ['co2-baseline', 'baseline'], ['co2-ach', 'achCustom'], ['co2-hours', 'hours'], ['co2-tank-custom', 'tankCustom'], ['co2-refill', 'refillPrice'], ['co2-bagprice', 'bagPrice']].forEach(function (pair) {
      el(pair[0]).addEventListener('input', function () {
        c[pair[1]] = this.value;
        if (pair[1] === 'w' || pair[1] === 'd' || pair[1] === 'h') c.preset = null;
        persist(); refresh();
      });
    });
    v.querySelectorAll('[data-co2-eff]').forEach(function (b) {
      b.addEventListener('click', function () { c.eff = parseFloat(b.dataset.co2Eff); c.effCustom = ''; persist(); render(); });
    });
    v.querySelectorAll('[data-co2-phase]').forEach(function (b) {
      b.addEventListener('click', function () {
        c.phaseId = b.dataset.co2Phase;
        c.hours = c.phaseId === 'fioritura' ? 12 : 18;
        persist(); render();
      });
    });
    v.querySelectorAll('[data-co2-exchange]').forEach(function (b) {
      b.addEventListener('click', function () { c.exchangeId = b.dataset.co2Exchange; c.achCustom = ''; persist(); render(); });
    });
    v.querySelectorAll('[data-co2-tank]').forEach(function (b) {
      b.addEventListener('click', function () { c.tankKg = parseFloat(b.dataset.co2Tank); c.tankCustom = ''; persist(); render(); });
    });
    function bindTracker() {
      v.querySelectorAll('[data-co2-bagtype]').forEach(function (b) {
        b.addEventListener('click', function () { c.bagType = b.dataset.co2Bagtype; persist(); refreshTracker(); });
      });
      var dt = el('co2-bag-date');
      if (dt) dt.addEventListener('change', function () { c.bagActivatedOn = this.value; persist(); refreshTracker(); });
      var rep = el('co2-bag-replaced');
      if (rep) rep.onclick = function () { c.bagActivatedOn = today(); persist(); refreshTracker(); toast(t('Sostituzione registrata: nuova scadenza tra {m} mesi', { m: CC.co2BagMonths(c.bagType, D) })); };
    }
    bindTracker();
    bindCo2Links(v);
    bindGuideLinks(v);
  }
  function openCo2(from) {
    ui.co2From = from || (ui.lgView ? 'guida-zio' : ui.tab);
    ui.co2View = true;
    ui.lgView = false; ui.lightView = false; ui.spaceView = false;
    render();
  }
  function bindCo2Links(root) {
    if (!root) return;
    root.querySelectorAll('[data-co2-open]').forEach(function (b) {
      b.addEventListener('click', function () { openCo2(); });
    });
    root.querySelectorAll('[data-lg-chapter-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        ui.co2View = false;
        ui.lgFrom = 'panoramica';
        ui.lgView = true;
        ui.lg.chapterId = b.dataset.lgChapterOpen;
        render();
      });
    });
  }

  /* ---------- v1.18: Guida visuale Zio Wu (15 capitoli) ---------- */
  function lgEff(min, max, kind) {
    if (kind === 'gt') return '>' + CC.fmtNum(min);
    if (kind === 'lt') return '<' + CC.fmtNum(min);
    if (kind === 'range') return CC.fmtRange(min, max);
    return '~' + CC.fmtNum(min);
  }
  function lgChapter(id) {
    var G = CONTENT.lightGuide;
    return G ? G.chapters.find(function (c) { return c.id === id; }) : null;
  }
  function lgLinksHtml(ch) {
    var btn = {
      tabelle: '<button class="btn small secondary" data-light-open="1">💡 ' + esc(t('Tabelle operative')) + '</button>',
      emergenza: '<button class="btn small" data-light-open="emergenza">💡 ' + esc(t('Tabelle operative · Emergenza')) + '</button>',
      vpd: '<button class="btn small secondary" data-vpd-open="1">🌡️ ' + esc(t('Calcolatore VPD/DLI')) + '</button>',
      co2: '<button class="btn small secondary" data-co2-open="1">🫧 ' + esc(t('Calcolatore CO2')) + '</button>',
      carenze: '<button class="btn small secondary" data-def-open="1">🖼 ' + esc(t('Carenze in immagini')) + '</button>',
      diagnosi: '<button class="btn small secondary" data-guide-open="diagnosi-carenze">📖 ' + esc(t('Guida diagnosi carenze')) + '</button>',
      guida28: '<button class="btn small secondary" data-guide-open="ambiente-illuminazione">📖 ' + esc(t('Guida: Illuminazione indoor')) + '</button>'
    };
    var map = {
      principio: ['tabelle', 'vpd', 'co2'],
      colli: ['co2', 'vpd', 'tabelle'],
      vie: ['tabelle', 'checklist'],
      fabbrica: ['vpd', 'tabelle'],
      spettro: ['tabelle', 'guida28'],
      forme: ['tabelle'],
      germinazione: ['emergenza', 'vpd'],
      box: ['vpd', 'tabelle'],
      overpar: ['carenze', 'stress'],
      stress: ['diagnosi', 'vpd'],
      misurare: ['vpd', 'tabelle'],
      diodi: ['classifiche', 'tabelle'],
      automazione: ['tabelle', 'spettro'],
      classifiche: ['diodi', 'vie'],
      checklist: ['vie', 'tabelle']
    };
    var keys = map[ch.id] || ['tabelle'];
    var out = keys.map(function (k) {
      if (btn[k]) return btn[k];
      var c = lgChapter(k);
      return c ? '<button class="btn small secondary" data-lg-chapter="' + esc(c.id) + '">🌈 ' + esc(c.title) + '</button>' : '';
    }).join('');
    return '<div class="lg-links"><h4 class="guide-h">' + esc(t('Vedi anche')) + '</h4><div>' + out + '</div></div>';
  }
  function lgChapterBodyHtml(ch) {
    var h = '';
    if (ch.text) h += guideTextHtml(ch.text);
    if (ch.id === 'principio') {
      h += '<div class="lg-balance">' + ch.balance.map(function (b) {
        return '<div class="lg-balance-item"><strong>' + esc(b.label) + '</strong><span>' + esc(b.text) + '</span></div>';
      }).join('') + '</div><div class="lg-rule">⭐ ' + esc(ch.rule) + '</div>';
    }
    if (ch.id === 'colli') {
      var syn = ch.synergy.find(function (s) { return s.id === ui.lg.synergyId; }) || ch.synergy[1];
      h += '<div class="lg-kv-row"><div class="lg-kv"><span>' + esc(t('CO2 in casa')) + '</span><strong>' + CC.fmtIntRange(ch.homeCo2[0], ch.homeCo2[1]) + ' ppm</strong></div>' +
        '<div class="lg-kv"><span>' + esc(t('CO2 richiesta (top)')) + '</span><strong>' + CC.fmtIntRange(ch.topCo2[0], ch.topCo2[1]) + ' ppm</strong></div></div>' +
        '<h4 class="guide-h">' + esc(t('Sinergia Luce–CO2 (Sez. 21): scegli l\u2019efficienza')) + '</h4><div class="light-effs">' +
        ch.synergy.map(function (s) {
          return '<button type="button" class="light-eff' + (s.id === syn.id ? ' on' : '') + '" data-lg-syn="' + esc(s.id) + '" aria-pressed="' + (s.id === syn.id) + '"><strong>' + esc(lgEff(s.effMin, s.effMax, s.effKind)) + ' µmol/J</strong><span>' + esc(s.label) + '</span></button>';
        }).join('') + '</div>' +
        '<div class="lg-detail"><div class="kv"><span>' + esc(t('Hardware')) + '</span><span>' + esc(syn.hardware) + '</span></div>' +
        '<div class="kv"><span>' + esc(t('CO2 necessaria')) + '</span><strong>' + CC.fmtIntRange(syn.co2[0], syn.co2[1]) + ' ppm</strong></div>' +
        '<p>' + esc(syn.text) + '</p></div>';
    }
    if (ch.id === 'vie') {
      var path = ch.paths.find(function (p) { return p.id === ui.lg.pathId; }) || ch.paths[1];
      h += '<div class="lg-paths">' + ch.paths.map(function (p) {
        return '<button type="button" class="lg-path' + (p.id === path.id ? ' on' : '') + '" data-lg-path="' + esc(p.id) + '" aria-pressed="' + (p.id === path.id) + '"><span class="lg-path-title">' + esc(p.title) + '</span><span class="tag">' + esc(lgEff(p.effMin, p.effMax, p.effKind)) + ' µmol/J</span>' + (p.recommended ? '<span class="tag lg-rec">' + esc(t('Consigliata dallo Zio Wu')) + '</span>' : '') + '</button>';
      }).join('') + '</div>' +
        '<div class="lg-detail"><h4 class="guide-h">' + esc(t('Azione')) + '</h4><p>' + esc(path.action) + '</p>' +
        '<h4 class="guide-h">' + esc(t('Risultato')) + '</h4><p>' + esc(path.result) + '</p></div>';
    }
    if (ch.id === 'fabbrica') h += '<div class="lg-rule">💡 ' + esc(ch.takeaway) + '</div>';
    if (ch.id === 'spettro') {
      var band = ch.bands.find(function (b) { return b.id === ui.lg.bandId; }) || ch.bands[1];
      var total = 750 - 380;
      h += '<div class="lg-spectrum" role="group" aria-label="' + esc(t('Spettro 400–750 nm')) + '">' + ch.bands.map(function (b) {
        var w = ((b.to - b.from) / total * 100).toFixed(1);
        return '<button type="button" class="lg-band' + (b.id === band.id ? ' on' : '') + '" data-lg-band="' + esc(b.id) + '" aria-pressed="' + (b.id === band.id) + '" style="width:' + w + '%;background:' + esc(b.color) + '"><span>' + esc(b.label.split(' · ')[0]) + '</span></button>';
      }).join('') + '</div><div class="lg-spectrum-scale"><span>400</span><span>500</span><span>600</span><span>700 nm</span></div>' +
        '<div class="lg-detail"><div class="kv"><span>' + esc(band.label) + '</span><strong>' + esc(band.nm) + '</strong></div><p>' + esc(band.text) + '</p></div>' +
        '<p class="small muted">' + esc(t('Tocca una banda per i dettagli.')) + '</p>';
    }
    if (ch.id === 'forme') {
      h += ch.forms.map(function (f) {
        return '<div class="lg-card"><div class="kv"><span><strong>' + esc(f.title) + '</strong></span><span class="tag">' + esc(f.space) + '</span></div><p>' + esc(f.text) + '</p></div>';
      }).join('');
    }
    if (ch.id === 'germinazione') {
      h += '<div class="lg-kv-row">' +
        '<div class="lg-kv"><span>PPFD</span><strong>' + CC.fmtIntRange(ch.ppfd[0], ch.ppfd[1]) + '</strong><span class="small muted">µmol/m²/s</span></div>' +
        '<div class="lg-kv"><span>' + esc(t('Distanza LED')) + '</span><strong>' + CC.fmtIntRange(ch.dist[0], ch.dist[1]) + ' cm</strong></div>' +
        '<div class="lg-kv"><span>Dimmer</span><strong>' + CC.fmtIntRange(ch.dimmer[0], ch.dimmer[1]) + '%</strong></div>' +
        '<div class="lg-kv"><span>' + esc(t('Alternative deboli')) + '</span><strong>' + CC.fmtIntRange(ch.altWatts[0], ch.altWatts[1]) + ' W</strong></div></div>';
    }
    if (ch.id === 'box' || ch.id === 'automazione') {
      if (ch.ramp) h += '<div class="lg-kv-row"><div class="lg-kv"><span>' + esc(t('Rampa alba/tramonto')) + '</span><strong>' + CC.fmtIntRange(ch.ramp[0], ch.ramp[1]) + ' min</strong></div></div>';
      h += ch.items.map(function (it) {
        return '<div class="lg-card"><strong>' + esc(it.title) + '</strong><p>' + esc(it.text) + '</p></div>';
      }).join('');
    }
    if (ch.id === 'overpar') {
      h += '<div class="lg-timeline">' + ch.timeline.map(function (s, i) {
        return '<div class="lg-stage lg-stage-' + i + '"><strong>' + esc(s.label) + '</strong><ul class="guide-ul">' + s.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div>';
      }).join('') + '</div><div class="lg-rule">⚠️ ' + esc(ch.insight) + '</div>' +
        '<h4 class="guide-h">' + esc(t('I tre sintomi')) + '</h4>' +
        ch.symptoms.map(function (s) {
          return '<div class="lg-card"><div class="kv"><span><strong>' + esc(s.title) + '</strong></span><span class="tag">' + esc(s.period) + '</span></div>' +
            '<p><strong>' + esc(t('Cosa si vede')) + ':</strong> ' + esc(s.see) + '</p>' +
            '<p><strong>' + esc(t('Significato')) + ':</strong> ' + esc(s.meaning) + '</p></div>';
        }).join('') +
        '<h4 class="guide-h">' + esc(t('Popcorn vs Foxtailing (Sez. 13)')) + '</h4>' +
        ch.versus.map(function (s) {
          return '<div class="lg-card"><strong>' + esc(s.title) + '</strong>' +
            '<p><strong>' + esc(t('Causa')) + ':</strong> ' + esc(s.cause) + '</p>' +
            '<p><strong>' + esc(t('Soluzione')) + ':</strong> ' + esc(s.solution) + '</p></div>';
        }).join('');
    }
    if (ch.id === 'stress') {
      h += '<div class="lg-problem"><strong>' + esc(t('Il problema')) + '</strong><p>' + esc(ch.problem) + '</p></div>' +
        '<div class="lg-kv-row"><div class="lg-kv"><span>' + esc(t('Potenza ridotta')) + '</span><strong>' + CC.fmtIntRange(ch.power[0], ch.power[1]) + '%</strong></div>' +
        '<div class="lg-kv"><span>' + esc(t('PPFD dolce')) + '</span><strong>' + CC.fmtIntRange(ch.ppfd[0], ch.ppfd[1]) + '</strong><span class="small muted">µmol/m²/s</span></div></div>' +
        ch.actions.map(function (a) {
          return '<div class="lg-card"><strong>' + esc(a.title) + '</strong><p>' + esc(a.text) + '</p></div>';
        }).join('');
    }
    if (ch.id === 'misurare') {
      h += '<div class="lg-kv-row"><div class="lg-kv"><span>' + esc(t('Banda sensori quantici')) + '</span><strong>' + CC.fmtIntRange(ch.range[0], ch.range[1]) + ' nm</strong></div></div>' +
        ch.cards.map(function (c) {
          return '<div class="lg-card lg-' + esc(c.kind) + '"><strong>' + (c.kind === 'bad' ? '✖ ' : c.kind === 'good' ? '✔ ' : '') + esc(c.title) + '</strong><p>' + esc(c.text) + '</p></div>';
        }).join('') + '<p class="small muted">' + esc(ch.spiderNote) + '</p>';
    }
    if (ch.id === 'diodi') {
      h += '<div class="lg-pyramid">' + ch.tiers.map(function (tr, i) {
        return '<div class="lg-tier lg-tier-' + i + '"><div class="kv"><span><strong>' + esc(tr.label) + '</strong></span><span class="tag">' + esc(lgEff(tr.effMin, tr.effMax, tr.effKind)) + ' µmol/J</span></div>' +
          '<p class="lg-diodes">' + esc(tr.diodes) + '</p><p>' + esc(tr.text) + '</p></div>';
      }).join('') + '</div>';
    }
    if (ch.id === 'classifiche') {
      h += '<div class="lg-problem"><strong>' + esc(t('Opinioni dello Zio Wu')) + '</strong><p>' + esc(t('Voti e posizioni sono valutazioni personali dell\u2019autore della guida, non verifiche indipendenti dell\u2019app.')) + '</p></div>' +
        ch.rankings.map(function (r) {
          return '<h4 class="guide-h">' + esc(r.title) + '</h4><p class="small muted">' + esc(t('Criteri')) + ': ' + esc(r.criteria) + '</p>' +
            r.entries.map(function (e, i) {
              return '<div class="lg-rank"><span class="lg-rank-pos">' + (i + 1) + '°</span><span class="lg-rank-main"><strong>' + esc(e.brand) + '</strong><span>' + esc(e.text) + '</span></span><span class="lg-rank-score">' + CC.fmtNum(e.score) + (e.score2 ? ' / ' + CC.fmtNum(e.score2) : '') + '</span></div>';
            }).join('') +
            (r.mention ? '<div class="lg-rank lg-mention"><span class="lg-rank-pos">★</span><span class="lg-rank-main"><strong>' + esc(r.mention.brand) + '</strong><span>' + esc(r.mention.text) + '</span></span><span class="lg-rank-score">' + CC.fmtNum(r.mention.score) + '</span></div>' : '');
        }).join('');
    }
    if (ch.id === 'checklist') {
      var done = state.settings.lightChecklist || {};
      var nDone = ch.items.filter(function (it) { return done[it.id]; }).length;
      h += '<p class="small muted">' + esc(t('Verificate {n} di {t}', { n: nDone, t: ch.items.length })) + '</p>' +
        ch.items.map(function (it) {
          var on = !!done[it.id];
          return '<button type="button" class="lg-check' + (on ? ' on' : '') + '" data-lg-check="' + esc(it.id) + '" aria-pressed="' + on + '"><span class="lg-check-box">' + (on ? '✔' : '') + '</span><span class="lg-check-main"><strong>' + esc(it.title) + '</strong><span>' + esc(it.text) + '</span></span></button>';
        }).join('') +
        '<div class="lg-rule">🏁 ' + esc(ch.conclusion) + '</div>' +
        '<button class="btn small secondary" id="lg-check-reset">' + esc(t('Azzera le spunte')) + '</button>';
    }
    return h;
  }
  function renderLightGuide() {
    var v = el('view');
    var G = CONTENT.lightGuide;
    if (!G) { ui.lgView = false; render(); return; }
    var ch = ui.lg.chapterId ? lgChapter(ui.lg.chapterId) : null;
    if (!ch) {
      v.innerHTML = '<button class="btn small secondary" id="lg-back">← ' + esc(t('Indietro')) + '</button>' +
        '<h2>🌈 ' + esc(G.title) + '</h2><p class="small muted">' + esc(G.intro) + '</p>' +
        '<div class="card"><h3 style="margin-top:0">' + esc(t('Capitoli')) + '</h3>' +
        G.chapters.map(function (c, i) {
          return '<button type="button" class="lg-chapter-row" data-lg-chapter="' + esc(c.id) + '"><span class="lg-chapter-num">' + (i + 1) + '</span><span class="lg-chapter-main"><strong>' + esc(c.title) + '</strong><span>' + esc(c.summary) + '</span></span><span class="lg-chapter-go">›</span></button>';
        }).join('') + '</div>' +
        '<div class="card"><p class="small muted">' + esc(G.sourceNote) + '</p>' +
        '<div><button class="btn small secondary" data-light-open="1">💡 ' + esc(t('Tabelle operative')) + '</button><button class="btn small secondary" data-guide-open="ambiente-illuminazione">📖 ' + esc(t('Guida: Illuminazione indoor')) + '</button></div></div>';
      el('lg-back').onclick = function () {
        ui.lgView = false;
        if (ui.lgFrom === 'tabelle') { ui.lightView = true; render(); return; }
        if (ui.lgFrom === 'guida') { ui.tab = 'guide'; ui.guideId = 'ambiente-illuminazione'; render(); return; }
        ui.tab = ui.lgFrom || 'guide'; render();
      };
      bindGuideLinks(v);
      return;
    }
    var idx = G.chapters.indexOf(ch);
    var prev = idx > 0 ? G.chapters[idx - 1] : null;
    var next = idx < G.chapters.length - 1 ? G.chapters[idx + 1] : null;
    v.innerHTML = '<button class="btn small secondary" id="lg-back">← ' + esc(t('Tutti i capitoli')) + '</button>' +
      '<div class="card guide-detail"><p class="small muted" style="margin:0">' + esc(t('Capitolo {n} di {t}', { n: idx + 1, t: G.chapters.length })) + ' · ' + esc(G.title) + '</p>' +
      '<div class="plant-head"><span class="plant-name" style="font-size:19px">' + esc(ch.title) + '</span></div>' +
      lgChapterBodyHtml(ch) + lgLinksHtml(ch) +
      '<div class="guide-nav">' +
      (prev ? '<button class="btn small secondary" data-lg-chapter="' + esc(prev.id) + '">← ' + esc(prev.title) + '</button>' : '') +
      (next ? '<button class="btn small" data-lg-chapter="' + esc(next.id) + '">' + esc(next.title) + ' →</button>' : '') +
      '</div></div>';
    el('lg-back').onclick = function () { ui.lg.chapterId = null; render(); };
    v.querySelectorAll('[data-lg-syn]').forEach(function (b) { b.addEventListener('click', function () { ui.lg.synergyId = b.dataset.lgSyn; render(); }); });
    v.querySelectorAll('[data-lg-path]').forEach(function (b) { b.addEventListener('click', function () { ui.lg.pathId = b.dataset.lgPath; render(); }); });
    v.querySelectorAll('[data-lg-band]').forEach(function (b) { b.addEventListener('click', function () { ui.lg.bandId = b.dataset.lgBand; render(); }); });
    v.querySelectorAll('[data-lg-check]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!state.settings.lightChecklist) state.settings.lightChecklist = {};
        state.settings.lightChecklist[b.dataset.lgCheck] = !state.settings.lightChecklist[b.dataset.lgCheck];
        save(); render();
      });
    });
    var reset = el('lg-check-reset');
    if (reset) reset.onclick = function () { state.settings.lightChecklist = {}; save(); render(); };
    bindGuideLinks(v);
  }
  function renderGuide() {
    var v = el('view');
    if (ui.defView) { renderDefVisual(); return; }
    if (ui.pestView) { renderPestVisual(); return; }
    if (ui.guideId) {
      var g = guideById(ui.guideId);
      if (g) {
        v.innerHTML = '<h2>' + esc(t('Guide')) + '</h2>' + guideDetailHtml(g);
        el('guide-back').onclick = function () { ui.guideId = null; render(); };
        bindGuideLinks(v);
        return;
      }
      ui.guideId = null;
    }
    var html = '<h2>' + esc(t('Guide')) + '</h2><p class="small muted">' + esc(t('Un\'unica lista numerata da 1 a {tot}: le prime {n} sono il percorso consigliato per iniziare, poi tutte le altre per categoria. Tocca una riga per aprire la guida.', { tot: CONTENT.guides.length, n: (CONTENT.guidePath || []).length })) + '</p>' +
      '<button class="card def-entry-card" data-def-open="1"><span class="def-entry-title">🖼 ' + esc(t('Carenze in immagini')) + '</span><span class="small muted">' + esc(t('Riconosci i sintomi dalle foglie: confronta la foglia sana con le 13 voci di carenze ed eccessi.')) + '</span></button>' +
      (CONTENT.pestVisual ? '<button class="card def-entry-card" data-pest-open="1"><span class="def-entry-title">🐛 ' + esc(t('Parassiti e malattie in immagini')) + '</span><span class="small muted">' + esc(t('Riconosci parassiti e malattie dalle immagini: segni, condizioni favorevoli e controlli biologici.')) + '</span></button>' : '') +
      (CONTENT.lightGuide ? '<button class="card def-entry-card" data-lg-open="1"><span class="def-entry-title">🌈 ' + esc(CONTENT.lightGuide.title) + '</span><span class="small muted">' + esc(t('15 capitoli visuali: spettro interattivo, sintomi Over-PAR, classifiche e checklist (Zio Wu / IBLABS).')) + '</span></button>' : '');
    html += '<label>' + esc(t('Cerca nelle guide')) + '</label><input type="search" id="guide-search" placeholder="' + esc(t('es. mineralizzazione, VPD, top-dress')) + '" value="' + esc(ui.guideQuery || '') + '">' +
      '<div class="filter-row" id="guide-level-row">' + ['Tutti'].concat(GUIDE_LEVELS).map(function (l) { return '<button data-lvl="' + l + '"' + (ui.guideLevel === l ? ' class="on"' : '') + '>' + esc(t(l)) + '</button>'; }).join('') + '</div>' +
      '<div class="filter-row" id="guide-cat-row">' + ['Tutti'].concat(GUIDE_CATS).map(function (c) { return '<button data-cat="' + esc(c) + '"' + (ui.guideCat === c ? ' class="on"' : '') + '>' + esc(t(c)) + '</button>'; }).join('') + '</div>' +
      '<div id="guide-list"></div>';
    v.innerHTML = html;
    function refreshList() {
      var list = el('guide-list');
      if (list) { list.innerHTML = guideListHtml(); bindGuideLinks(list); }
      v.querySelectorAll('[data-lvl]').forEach(function (b) { b.classList.toggle('on', b.dataset.lvl === ui.guideLevel); });
      v.querySelectorAll('[data-cat]').forEach(function (b) { b.classList.toggle('on', b.dataset.cat === ui.guideCat); });
    }
    el('guide-search').addEventListener('input', function () { ui.guideQuery = this.value; refreshList(); });
    v.querySelectorAll('[data-lvl]').forEach(function (b) { b.addEventListener('click', function () { ui.guideLevel = b.dataset.lvl; refreshList(); }); });
    v.querySelectorAll('[data-cat]').forEach(function (b) { b.addEventListener('click', function () { ui.guideCat = b.dataset.cat; refreshList(); }); });
    bindGuideLinks(v);
    refreshList();
  }

  /* ---------- Calcolatori (v1.24: hub unico, niente doppioni) ---------- */
  function calcHubCardHtml(tool, icon, title, desc) {
    return '<button type="button" class="card calc-hub-card" data-calc-tool="' + tool + '">' +
      '<span class="calc-hub-ico" aria-hidden="true">' + icon + '</span>' +
      '<span class="calc-hub-main"><span class="calc-hub-title">' + esc(title) + '</span>' +
      '<span class="small muted">' + esc(desc) + '</span></span>' +
      '<span class="home-plant-arrow" aria-hidden="true">›</span></button>';
  }
  function renderCalcolatori() {
    var v = el('view');
    v.innerHTML = '<h2>🧮 ' + esc(t('Calcolatori')) + '</h2>' +
      '<p class="small muted">' + esc(t('Tutti gli strumenti di calcolo in un unico posto: scegli quello che ti serve.')) + '</p>' +
      calcHubCardHtml('substrato', '🪴', t('Calcolatore substrato'), t('Ricette e litri dei componenti per il tuo mix, con ammendanti Coots.')) +
      calcHubCardHtml('spazio', '📐', t('Spazio e vasi'), t('Quanti vasi e di che misura per la tua grow box, con mappa dall’alto.')) +
      calcHubCardHtml('vpd', '🌡️', t('VPD e DLI'), t('VPD foglia e DLI dalle tue misure di temperatura, umidità e PPFD.')) +
      calcHubCardHtml('illuminazione', '💡', t('Illuminazione: tabelle operative'), t('Valori ideali per lampada, potenza e fase: PPFD, dimmer, CO2, VPD, EC e dieta (guida Zio Wu / IBLABS).')) +
      calcHubCardHtml('co2', '🫧', t('Calcolatore CO2'), t('Livello consigliato, consumi, durata bombola e sacchetti per la tua box.'));
    v.querySelectorAll('[data-calc-tool]').forEach(function (b) {
      b.addEventListener('click', function () {
        var tool = b.dataset.calcTool;
        if (tool === 'substrato') { ui.substratoFrom = 'hub'; ui.calcTool = 'substrato'; render(); }
        else if (tool === 'spazio') { ui.spaceFrom = 'hub'; ui.calcTool = 'spazio'; render(); }
        else if (tool === 'vpd') openVpdTool('hub');
        else if (tool === 'illuminazione') { ui.lightFrom = 'calcolatori'; ui.calcTool = null; ui.lightView = true; render(); }
        else if (tool === 'co2') openCo2('calcolatori');
      });
    });
  }

  /* ---------- Calcolatore substrato (v1.16: tre passi guidati) ---------- */
  var SC_COLORS = { cocco: '#c49a6c', torba: '#795548', aerazione: '#90a4ae', humus: '#4e342e', compost: '#558b2f', biochar: '#37474f', vermiculite: '#d7ccc8' };
  function scBarHtml(components, big) {
    var keys = Object.keys(CC.COMPONENT_LABELS).filter(function (k) { return (components[k] || 0) > 0; });
    var sum = keys.reduce(function (s, k) { return s + components[k]; }, 0) || 1;
    return '<span class="sc-bar' + (big ? ' sc-bar-big' : '') + '" aria-hidden="true">' + keys.map(function (k) {
      var w = Math.max(components[k] / sum * 100, 0);
      return '<span class="sc-bar-seg" style="width:' + w.toFixed(2) + '%;background:' + SC_COLORS[k] + '">' + (big && w >= 12 ? CC.fmtNum(components[k]) + '%' : '') + '</span>';
    }).join('') + '</span>';
  }
  function renderCalcolatore() {
    var v = el('view');
    if (!ui.calc) ui.calc = { presetId: 'coots', components: Object.assign({}, CC.SUBSTRATE_PRESETS[0].components), mode: 'litri', liters: 224, pots: 4, potLiters: 56, amendments: true };
    var c = ui.calc;
    function calcTotal() { return c.mode === 'litri' ? (parseFloat(c.liters) || 0) : (parseInt(c.pots) || 0) * (parseFloat(c.potLiters) || 0); }
    function compSum() { return Object.keys(CC.COMPONENT_LABELS).reduce(function (s, k) { return s + (parseFloat(c.components[k]) || 0); }, 0); }
    var total = calcTotal();
    var res = CC.substrateCalc(c.components, total, c.potLiters);

    function presetCard(p) {
      var on = c.presetId === p.id;
      return '<button type="button" class="sc-preset-card' + (on ? ' on' : '') + '" data-preset="' + p.id + '" aria-pressed="' + on + '">' +
        '<span class="sc-preset-head"><span class="sc-preset-name">' + esc(t(p.name)) + '</span>' + (on ? '<span class="sc-check">✓</span>' : '') + '</span>' +
        scBarHtml(p.components, false) +
        '<span class="sc-preset-pcts">' + Object.keys(CC.COMPONENT_LABELS).filter(function (k) { return p.components[k]; }).map(function (k) { return '<span class="sc-pct"><span class="sc-dot" style="background:' + SC_COLORS[k] + '"></span>' + esc(t(CC.COMPONENT_LABELS[k])) + ' ' + CC.fmtNum(p.components[k]) + '%</span>'; }).join('') + '</span>' +
        '<span class="sc-preset-desc">' + esc(t(p.desc)) + '</span></button>';
    }
    var customOn = c.presetId === 'custom';
    var customCard = '<button type="button" class="sc-preset-card' + (customOn ? ' on' : '') + '" data-preset="custom" aria-pressed="' + customOn + '">' +
      '<span class="sc-preset-head"><span class="sc-preset-name">' + esc(t('Personalizzata')) + '</span>' + (customOn ? '<span class="sc-check">✓</span>' : '') + '</span>' +
      '<span id="sc-custom-bar">' + scBarHtml(c.components, false) + '</span>' +
      '<span class="sc-preset-desc">' + esc(t('Regola tu le percentuali con gli slider: la somma deve fare 100%.')) + '</span></button>';

    var sliders = '';
    if (customOn) {
      var sum0 = compSum();
      sliders = '<div class="sc-sliders" id="sc-sliders">' +
        '<div class="sc-sum-row"><span>' + esc(t('Somma componenti')) + '</span><span class="sc-sum' + (Math.round(sum0) === 100 ? ' ok' : ' bad') + '" id="sc-sum">' + CC.fmtNum(Math.round(sum0 * 10) / 10) + '%</span></div>' +
        Object.keys(CC.COMPONENT_LABELS).map(function (k) {
          return '<div class="sc-slider-row"><label for="sc-rng-' + k + '"><span class="sc-dot" style="background:' + SC_COLORS[k] + '"></span>' + esc(t(CC.COMPONENT_LABELS[k])) + '</label>' +
            '<input type="range" min="0" max="100" step="1" id="sc-rng-' + k + '" data-comp="' + k + '" value="' + (c.components[k] || 0) + '">' +
            '<span class="sc-slider-val"><input type="number" min="0" max="100" step="1" data-comp-num="' + k + '" value="' + (c.components[k] || 0) + '" aria-label="' + esc(t(CC.COMPONENT_LABELS[k])) + ' %">%</span></div>';
        }).join('') + '</div>';
    }

    function stepper(id, label, value, step) {
      return '<div class="sc-stepper-wrap"><label for="' + id + '">' + esc(label) + '</label><div class="sc-stepper">' +
        '<button type="button" class="sc-step-btn" data-stepper="-1" data-target="' + id + '" data-step="' + step + '" aria-label="−">−</button>' +
        '<input type="number" id="' + id + '" value="' + value + '">' +
        '<button type="button" class="sc-step-btn" data-stepper="1" data-target="' + id + '" data-step="' + step + '" aria-label="+">+</button></div></div>';
    }

    var stepNav = '<div class="sc-steps" role="navigation">' +
      '<button type="button" class="sc-step-chip" data-goto="sc-step1"><span class="sc-step-num">1</span>' + esc(t('Ricetta')) + '</button><span class="sc-step-sep">›</span>' +
      '<button type="button" class="sc-step-chip" data-goto="sc-step2"><span class="sc-step-num">2</span>' + esc(t('Quantità')) + '</button><span class="sc-step-sep">›</span>' +
      '<button type="button" class="sc-step-chip" data-goto="sc-step3"><span class="sc-step-num">3</span>' + esc(t('Risultato')) + '</button></div>';

    var html = '<button class="btn small secondary" id="sc-back">← ' + esc(t('Indietro')) + '</button>' +
      '<h2>' + esc(t('Calcolatore substrato')) + '</h2>' + stepNav +
      '<div class="card sc-step" id="sc-step1"><h3 class="sc-step-title"><span class="sc-step-num">1</span>' + esc(t('Scegli la ricetta')) + '</h3>' +
      '<div class="sc-presets">' + CC.SUBSTRATE_PRESETS.map(presetCard).join('') + customCard + '</div>' + sliders +
      '<div id="sc-note" class="small muted sc-note"></div>' +
      '<label class="sc-amend-toggle"><input type="checkbox" id="sc-amend" style="width:auto" ' + (c.amendments ? 'checked' : '') + '> ' + esc(t('Ammendanti living soil (ricetta Coots)')) + '</label>' +
      '<button type="button" class="btn sc-next" data-goto="sc-step2">' + esc(t('Continua')) + ' →</button></div>' +

      '<div class="card sc-step" id="sc-step2"><h3 class="sc-step-title"><span class="sc-step-num">2</span>' + esc(t('Quanta terra ti serve')) + '</h3>' +
      '<div class="switch sc-mode"><button type="button" data-smode="litri"' + (c.mode === 'litri' ? ' class="on"' : '') + '>' + esc(t('Litri totali')) + '</button><button type="button" data-smode="vasi"' + (c.mode === 'vasi' ? ' class="on"' : '') + '>' + esc(t('Vasi × litri')) + '</button></div>' +
      (c.mode === 'litri' ? stepper('sc-liters', t('Litri totali'), c.liters, 1) : '<div class="row2">' + stepper('sc-pots', t('Numero vasi'), c.pots, 1) + stepper('sc-potliters', t('Litri/vaso'), c.potLiters, 1) + '</div>') +
      '<div class="sc-total" id="sc-total"></div>' +
      '<label>' + esc(t('Collega a una pianta (facoltativo)')) + '</label><select id="sc-plant"><option value="">' + esc(t('Nessuna')) + '</option>' + state.plants.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + ' (' + p.potCount + ' × ' + (p.potLiters || '?') + ' L)</option>'; }).join('') + '</select>' +
      '<button type="button" class="btn sc-next" data-goto="sc-step3">' + esc(t('Vedi il risultato')) + ' →</button></div>' +

      '<div class="card sc-step" id="sc-step3"><h3 class="sc-step-title"><span class="sc-step-num">3</span>' + esc(t('Risultato')) + '</h3>' +
      '<div id="sc-out"></div>' +
      '<label>' + esc(t('Nome mix da salvare')) + '</label><input id="sc-name" placeholder="' + esc(t('es. Mix living soil 224 L')) + '">' +
      '<button type="button" class="btn" id="sc-save">' + esc(t('Salva questa miscela')) + '</button> <button type="button" class="btn secondary" id="sc-reset">' + esc(t('Ricomincia')) + '</button></div>';

    if (state.mixes.length) {
      html += '<div class="card"><h3 style="margin-top:0">' + esc(t('Mix salvati')) + '</h3>' + state.mixes.map(function (m) {
        return '<div class="app-row"><strong>' + esc(m.name) + '</strong> <span class="muted small">' + (m.totalLiters ? CC.fmtNum(m.totalLiters) + ' L · ' : '') + (m.components || []).map(function (x) { return esc(t(x.label)) + ' ' + CC.fmtNum(x.pct) + '%'; }).join(', ') + '</span> <button class="btn small secondary" data-mixdel="' + m.id + '">' + esc(t('Elimina')) + '</button></div>';
      }).join('') + '</div>';
    }
    v.innerHTML = html;

    function fmtTbsp(x) { return CC.fmtNum(Math.round(x * 10) / 10); }
    function out() {
      var preset = CC.SUBSTRATE_PRESETS.find(function (p) { return p.id === c.presetId; });
      el('sc-note').textContent = preset ? t(preset.note) : t('Ricetta personalizzata: controlla che la somma faccia 100%.');
      total = calcTotal();
      res = CC.substrateCalc(c.components, total, c.potLiters);
      el('sc-total').innerHTML = '<span class="sc-total-label">' + esc(t('Totale substrato')) + '</span><span class="sc-total-val">' + CC.fmtNum(Math.round(total * 10) / 10) + ' L</span>';
      var h = '<div class="sc-result-head">' + esc(t('Risultato per {n} L', { n: CC.fmtNum(total) })) + '</div>' + scBarHtml(c.components, true);
      h += '<div class="sc-comp-list">' + res.rows.map(function (r) {
        return '<div class="sc-comp"><span class="sc-comp-name"><span class="sc-dot" style="background:' + SC_COLORS[r.key] + '"></span>' + esc(r.label) + '<span class="sc-comp-pct">' + CC.fmtNum(r.pct) + '%</span></span><span class="sc-comp-liters">' + CC.fmtNum(Math.round(r.liters * 10) / 10) + ' L</span></div>';
      }).join('') + '</div>';
      var warns = res.warnings.slice();
      if (c.mode === 'vasi' && c.amendments && (parseFloat(c.potLiters) || 0) < 20 && (c.components.torba || c.components.compost)) warns.push(t('Vasi living soil sotto i 20 L: consigliati vasi grandi (40–60 L).'));
      warns.forEach(function (w) { h += '<div class="sc-warn">⚠ ' + esc(w) + '</div>'; });
      if (c.amendments) {
        h += '<h3>' + esc(t('Ammendanti Coots')) + '</h3><p class="small muted">' + esc(t('Dosi per litro di mix dalla ricetta Coots (½ tazza per piede cubo ≈ 4,2 ml/L). Grammi approssimativi dalle densità indicative dichiarate. Cucchiaio = 15 ml.')) + '</p>';
        h += '<div class="sc-amend-grid">' + CC.amendmentsCalc(total).map(function (a) {
          var main = a.mlMin ? CC.fmtNum(Math.round(a.mlMin)) + '–' + CC.fmtNum(Math.round(a.mlMax)) + ' ml' : CC.fmtNum(Math.round(a.ml)) + ' ml';
          var tbsp = a.mlMin ? '≈ ' + fmtTbsp(a.tbspMin) + '–' + fmtTbsp(a.tbspMax) + ' ' + t('cucchiai') : '≈ ' + fmtTbsp(a.tbsp) + ' ' + t('cucchiai');
          var grams = a.mlMin ? '≈ ' + CC.fmtNum(Math.round(a.gMin)) + '–' + CC.fmtNum(Math.round(a.gMax)) + ' g' : '≈ ' + CC.fmtNum(Math.round(a.grams)) + ' g';
          return '<div class="sc-amend-card"><span class="sc-amend-name">' + esc(a.name) + '</span><span class="sc-amend-main">' + main + '</span><span class="sc-amend-sub">' + tbsp + ' · ' + grams + '</span></div>';
        }).join('') + '</div>';
      }
      el('sc-out').innerHTML = h;
    }
    function refreshSum() {
      var sumEl = el('sc-sum');
      if (sumEl) { var s = compSum(); sumEl.textContent = CC.fmtNum(Math.round(s * 10) / 10) + '%'; sumEl.className = 'sc-sum' + (Math.round(s) === 100 ? ' ok' : ' bad'); }
      var bar = el('sc-custom-bar'); if (bar) bar.innerHTML = scBarHtml(c.components, false);
    }
    function gotoStep(id) { var n = el(id); if (n) n.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    v.querySelectorAll('[data-goto]').forEach(function (b) { b.addEventListener('click', function () { gotoStep(b.dataset.goto); }); });
    v.querySelectorAll('[data-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        c.presetId = b.dataset.preset;
        var preset = CC.SUBSTRATE_PRESETS.find(function (p) { return p.id === c.presetId; });
        if (preset) { c.components = Object.assign({}, preset.components); c.amendments = preset.amendments; }
        render();
      });
    });
    v.querySelectorAll('[data-smode]').forEach(function (b) { b.addEventListener('click', function () { c.mode = b.dataset.smode; render(); }); });
    function bindComp(inp, isNum) {
      inp.addEventListener('input', function () {
        c.components[inp.dataset.comp || inp.dataset.compNum] = parseFloat(inp.value) || 0;
        c.presetId = 'custom';
        var key = inp.dataset.comp || inp.dataset.compNum;
        var rng = el('sc-rng-' + key); if (rng && rng !== inp) rng.value = inp.value;
        var num = v.querySelector('[data-comp-num="' + key + '"]'); if (num && num !== inp) num.value = inp.value;
        v.querySelectorAll('[data-preset]').forEach(function (b) { var on = b.dataset.preset === 'custom'; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        refreshSum(); out();
      });
    }
    v.querySelectorAll('[data-comp]').forEach(function (inp) { bindComp(inp, false); });
    v.querySelectorAll('[data-comp-num]').forEach(function (inp) { bindComp(inp, true); });
    function bindNum(id, key) { var n = el(id); if (n) n.addEventListener('input', function () { c[key] = this.value; out(); }); }
    bindNum('sc-liters', 'liters'); bindNum('sc-pots', 'pots'); bindNum('sc-potliters', 'potLiters');
    v.querySelectorAll('[data-stepper]').forEach(function (b) {
      b.addEventListener('click', function () {
        var inp = el(b.dataset.target); if (!inp) return;
        var step = parseFloat(b.dataset.step) || 1;
        var val = (parseFloat(inp.value) || 0) + parseInt(b.dataset.stepper, 10) * step;
        if (val < 0) val = 0;
        inp.value = val; inp.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
    el('sc-amend').addEventListener('change', function () { c.amendments = this.checked; out(); });
    el('sc-plant').addEventListener('change', function () {
      var p = plantById(+this.value);
      if (p && p.potLiters) { c.mode = 'vasi'; c.pots = p.potCount; c.potLiters = p.potLiters; render(); }
    });
    el('sc-save').onclick = function () {
      var name = el('sc-name').value.trim() || t('Mix {n} L', { n: CC.fmtNum(total) });
      state.mixes.push({ id: nid(), name: name, totalLiters: total, components: res.rows.map(function (r) { return { key: r.key, label: r.label, pct: r.pct, liters: Math.round(r.liters * 10) / 10 }; }), amendments: c.amendments, presetId: c.presetId });
      save(); toast(t('Mix salvato')); render();
    };
    el('sc-reset').onclick = function () {
      ui.calc = { presetId: 'coots', components: Object.assign({}, CC.SUBSTRATE_PRESETS[0].components), mode: 'litri', liters: 224, pots: 4, potLiters: 56, amendments: true };
      render();
    };
    v.querySelectorAll('[data-mixdel]').forEach(function (b) { b.addEventListener('click', function () { state.mixes = state.mixes.filter(function (m) { return m.id !== +b.dataset.mixdel; }); save(); render(); }); });
    el('sc-back').onclick = function () {
      if (ui.substratoFrom === 'metodi') { ui.tab = 'metodi'; render(); return; }
      if (ui.substratoFrom === 'spazio-overlay') { ui.spaceView = true; render(); return; }
      if (ui.substratoFrom === 'spazio-hub') { ui.calcTool = 'spazio'; render(); return; }
      ui.calcTool = null; render();
    };
    out();
  }

  /* ---------- Impostazioni, backup, notifiche ---------- */
  function renderSettings() {
    var s = state.settings || {};
    var theme = CC.normalizeThemeChoice(s.theme);
    var themeBtn = function (val, label) { return '<button data-theme-choice="' + val + '"' + (theme === val ? ' class="on"' : '') + '>' + label + '</button>'; };
    var lang = currentLang();
    var langBtn = function (val, label) { return '<button data-lang-choice="' + val + '"' + (lang === val ? ' class="on"' : '') + '>' + label + '</button>'; };
    openModal('<h3>' + esc(t('Impostazioni')) + '</h3>' +
      '<h3>Lingua / Language / Langue / Idioma</h3>' +
      '<div class="seg" id="st-lang">' + langBtn('it', 'Italiano') + langBtn('en', 'English') + langBtn('fr', 'Français') + langBtn('es', 'Español') + '</div>' +
      '<p class="small muted">' + esc(t('La lingua cambia subito, senza riavvio, ed è salvata sul telefono e inclusa nel backup.')) + '</p>' +
      '<h3>' + esc(t('Aspetto')) + '</h3><label>' + esc(t('Tema')) + '</label>' +
      '<div class="seg" id="st-theme">' + themeBtn('chiaro', '☀ ' + t('Chiaro')) + themeBtn('scuro', '🌙 ' + t('Scuro')) + themeBtn('automatico', t('Automatico')) + '</div>' +
      '<p class="small muted">' + esc(t('Automatico segue il tema del telefono. La scelta è salvata sul telefono e inclusa nel backup.')) + '</p>' +
      '<h3>' + esc(t('Notifiche')) + '</h3>' +
      (IS_WEB ? '<p class="small muted">' + esc(t('Nella versione web i promemoria sono dentro l\u2019app (Panoramica e badge sulle schede): le notifiche giornaliere sul telefono sono disponibili solo nell\u2019app Android.')) + '</p>' :
      '<label><input type="checkbox" id="st-notify" style="width:auto" ' + (s.notifyEnabled ? 'checked' : '') + '> ' + esc(t('Notifiche promemoria')) + '</label>' +
      '<label>' + esc(t('Orario avvisi (prima dell\u2019accensione luci)')) + '</label><input type="time" id="st-time" value="' + (s.notifyTime || '16:30') + '">' +
      '<p class="small muted">' + esc(t('Ogni giorno a quest\u2019ora ricevi un avviso solo se ci sono applicazioni da confermare o dovute.')) + '</p>') +
      '<h3>' + esc(t('Aggiornamenti')) + '</h3>' +
      '<div id="st-update-slot">' + settingsUpdateHtml() + '</div>' +
      '<p class="small muted">' + esc(t('Versione installata:')) + ' <strong>' + APP_VERSION_NAME + '</strong>. ' + esc(updateManifestUrl() ? (IS_WEB ? t('Quando è disponibile una nuova versione, ricarica la pagina per aggiornarla senza perdere i dati.') : t('Quando è disponibile una nuova versione, l\u2019app te la propone e la installi sopra questa senza perdere i dati.')) : t('Aggiornamenti non ancora configurati.')) + '</p>' +
      '<label><input type="checkbox" id="st-update-auto" style="width:auto" ' + (s.updateAuto !== false ? 'checked' : '') + '> ' + esc(t('Controllo automatico aggiornamenti (a ogni apertura dell\u2019app)')) + '</label>' +
      '<button class="btn secondary" id="st-update-check">🔄 ' + esc(t('Controlla aggiornamenti')) + '</button>' +
      ((IS_WEB || appDownloadUrl()) ? '<h3>' + esc(t('Condividi app')) + '</h3>' +
      '<p class="small muted">' + esc(IS_WEB ? t('Manda a un amico il link di Grow-IT: lo apre dal browser, lo aggiunge alla schermata Home e parte vuota con le sue piante.') : t('Manda a un amico il link per scaricare Grow-IT: ricever\u00e0 sempre l\u2019ultima versione, e l\u2019app parte vuota con le sue piante.')) + '</p>' +
      '<button class="btn" id="st-share-app">📲 ' + esc(t('Condividi app')) + '</button><button class="btn secondary" id="st-copy-link">🔗 ' + esc(t('Copia link')) + '</button>' : '') +
      '<h3>Backup</h3><p class="small muted">' + esc(t('Esporta piante, diario, programmi e mix in un file JSON da conservare o passare a un altro telefono.')) + '</p>' +
      (IS_WEB ? '<p class="small muted">' + esc(t('I dati restano salvati in questo browser: esporta un backup ogni tanto, perché iPhone può cancellare i dati dei siti non usati da settimane.')) + '</p>' : '') +
      '<button class="btn" id="st-export">📤 ' + esc(t('Esporta backup')) + '</button><button class="btn secondary" id="st-import">📥 ' + esc(t('Importa backup')) + '</button>' +
      '<h3>App</h3><p class="small muted">' + esc(t('Grow-IT {v} — dati solo sul tuo telefono, nessun account. Schemi da fonti ufficiali dei produttori; approssimazioni dichiarate nelle note.', { v: APP_VERSION_NAME })) + '</p>' +
      '<button class="btn secondary" id="st-close">' + esc(t('Chiudi')) + '</button>');
    el('st-close').onclick = closeModal;
    el('st-lang').querySelectorAll('[data-lang-choice]').forEach(function (b) {
      b.addEventListener('click', function () { setLanguage(b.dataset.langChoice); });
    });
    el('st-theme').querySelectorAll('[data-theme-choice]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.settings.theme = b.dataset.themeChoice;
        save(); applyTheme(); renderSettings();
      });
    });
    if (el('st-notify')) el('st-notify').addEventListener('change', function () { state.settings.notifyEnabled = this.checked; save(); });
    if (el('st-time')) el('st-time').addEventListener('change', function () { state.settings.notifyTime = this.value || '16:30'; save(); });
    el('st-update-auto').addEventListener('change', function () { state.settings.updateAuto = this.checked; save(); });
    el('st-update-check').onclick = function () { checkForUpdates(true); };
    bindSettingsUpdate();
    if (el('st-share-app')) el('st-share-app').onclick = function () { shareApp(); };
    if (el('st-copy-link')) el('st-copy-link').onclick = function () { copyAppLink(); };
    el('st-export').onclick = function () { exportBackup(); };
    el('st-import').onclick = function () { closeModal(); importBackupFlow(); };
  }
  async function exportBackup() {
    var data = CC.buildExport(state);
    var json = JSON.stringify(data, null, 2);
    if (json.length > CC.BACKUP_WARN_BYTES) toast(t('Attenzione: backup grande ({mb} MB) per le foto incluse', { mb: Math.round(json.length / 1048576) }));
    var fname = 'grow-it-backup-' + today() + '.json';
    try {
      if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Filesystem && Capacitor.Plugins.Share) {
        var res = await Capacitor.Plugins.Filesystem.writeFile({ path: fname, data: json, directory: 'CACHE', encoding: 'utf8' });
        await Capacitor.Plugins.Share.share({ title: t('Backup Grow-IT'), files: [res.uri] });
        toast(t('Backup pronto da condividere'));
        return;
      }
    } catch (e) { /* fallback download */ }
    /* Web (iPhone): condivisione del file se il browser la supporta;
       se l'utente annulla il foglio di condivisione, niente download a sorpresa. */
    try {
      var bfile = new File([json], fname, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [bfile] })) {
        await navigator.share({ title: t('Backup Grow-IT'), files: [bfile] });
        toast(t('Backup pronto da condividere'));
        return;
      }
    } catch (e) { if (e && e.name === 'AbortError') return; /* fallback download */ }
    var blob = new Blob([json], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = fname; a.click();
    toast(t('Backup esportato'));
  }
  function importBackupFlow() {
    openModal('<h3>' + esc(t('Importa backup')) + '</h3><p class="small muted">' + esc(t('Scegli il file JSON esportato da questa app (o dall\u2019app su Muse). L\u2019import sostituisce i dati attuali dopo la tua conferma.')) + '</p>' +
      '<input type="file" id="imp-file" accept=".json,application/json">' +
      '<button class="btn secondary" id="imp-no">' + esc(t('Annulla')) + '</button>');
    el('imp-no').onclick = closeModal;
    el('imp-file').addEventListener('change', function () {
      var f = this.files[0]; if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var norm = CC.normalizeImport(JSON.parse(reader.result));
          confirmModal(t('Conferma import'), t('Il backup contiene {p} piante, {l} voci di diario e {m} mix. Sostituire i dati attuali?', { p: norm.plants.length, l: norm.logs.length, m: norm.mixes.length }), t('Importa'), async function () {
            state.plants = norm.plants; state.logs = norm.logs; state.segments = norm.segments;
            state.tasks = norm.tasks; state.mixes = norm.mixes; state.states = norm.states;
            state.cloneBatches = norm.cloneBatches || []; state.lots = norm.lots || [];
            state.inventory = norm.inventory || []; state.stockMovements = norm.stockMovements || [];
            if (norm.settings) state.settings = Object.assign(state.settings, norm.settings);
            state.settings.availableUpdate = CC.normalizeAvailableUpdate(state.settings.availableUpdate, APP_VERSION_CODE);
            state.onboarded = true;
            var maxId = 0;
            [state.plants, state.logs, state.segments, state.tasks, state.mixes, state.cloneBatches, state.lots, state.inventory, state.stockMovements].forEach(function (arr) { arr.forEach(function (x) { if (x.id > maxId) maxId = x.id; }); });
            state.nextId = maxId + 1;
            state.settings.lang = CC.normalizeLang(state.settings.lang);
            CC.setLang(state.settings.lang);
            await loadData(state.settings.lang);
            ui.plantId = null; save(); applyTheme(); applyLangChrome(); toast(t('Backup importato')); render();
          });
        } catch (e) { toast(t('File non valido: {e}', { e: e.message })); }
      };
      reader.readAsText(f);
    });
  }

  async function scheduleNotifications() {
    try {
      if (!window.Capacitor || !Capacitor.Plugins || !Capacitor.Plugins.LocalNotifications) return;
      var LN = Capacitor.Plugins.LocalNotifications;
      var perm = await LN.checkPermissions();
      if (perm.display !== 'granted') { perm = await LN.requestPermissions(); if (perm.display !== 'granted') return; }
      var pending = await LN.getPending();
      if (pending.notifications.length) await LN.cancel({ notifications: pending.notifications.map(function (n) { return { id: n.id }; }) });
      if (!state.settings.notifyEnabled) return;
      var time = (state.settings.notifyTime || '16:30').split(':');
      var hh = +time[0], mm = +time[1];
      var td = today();
      var notifs = [];
      var idc = 1000;
      /* Avviso giornaliero per i prossimi 30 giorni se ci sono scadenze */
      var apps = allApps();
      for (var d = 0; d < 30; d++) {
        var day = CC.addDays(td, d);
        var dueThatDay = apps.filter(function (a) { return a.status !== 'done' && a.status !== 'skipped' && CC.diffDays(a.date, day) >= 0 && (d === 0 || a.effDate === day); });
        var dueCount = d === 0 ? CC.dueList(apps, td).length : apps.filter(function (a) { return a.status !== 'done' && a.status !== 'skipped' && a.effDate === day; }).length;
        if (d === 0) dueCount += CC.dueCloneChecks(state.cloneBatches, td).length + CC.duePostHarvest(state.lots, td).length;
        var lowStock = d === 0 ? CC.lowStockItems(state.inventory) : [];
        var co2Bag = d === 0 ? co2BagStatusNow() : null;
        if (!dueCount && !lowStock.length && !(co2Bag && co2Bag.warn)) continue;
        var when = new Date(day + 'T00:00:00'); when.setHours(hh, mm, 0, 0);
        if (when.getTime() <= Date.now()) continue;
        var names = [];
        (d === 0 ? CC.dueList(apps, td) : apps.filter(function (a) { return a.effDate === day && a.status !== 'done' && a.status !== 'skipped'; })).slice(0, 3).forEach(function (a) { names.push(a.product + ' (' + plantById(a.plantId).name + ')'); });
        var body = dueCount ? t(dueCount === 1 ? '{n} applicazione da fare: {names}' : '{n} applicazioni da fare: {names}', { n: dueCount, names: names.join(', ') }) + (dueCount > 3 ? '…' : '') : '';
        if (lowStock.length) body += (body ? ' · ' : '') + t('Magazzino: {n} prodotti da ricomprare: {names}', { n: lowStock.length, names: lowStock.slice(0, 3).map(function (x) { return x.product; }).join(', ') });
        if (co2Bag && co2Bag.warn) body += (body ? ' · ' : '') + t('Sacchetti CO2 da sostituire entro il {d}', { d: CC.fmtDate(co2Bag.replaceOn) });
        notifs.push({ id: idc++, title: t('Grow-IT — promemoria'), body: body, schedule: { at: when }, extra: { tab: 'panoramica' } });
        if (notifs.length >= 30) break;
      }
      if (notifs.length) await LN.schedule({ notifications: notifs });
    } catch (e) { /* notifiche non disponibili: l'app funziona comunque */ }
  }

  /* ---------- Render principale ---------- */
  function updateBadge() {
    if (!state) return;
    var n = 0;
    try { n = CC.dueList(allApps(), today()).length + CC.dueCloneChecks(state.cloneBatches, today()).length + CC.duePostHarvest(state.lots, today()).length + CC.lowStockItems(state.inventory).length + (co2BagStatusNow() && co2BagStatusNow().warn ? 1 : 0); } catch (e) {}
    var b = el('badge-due');
    b.hidden = !n; b.textContent = n;
    updateUpdateBadge();
  }
  function render() {
    document.querySelectorAll('#tabbar .tab').forEach(function (t) { t.classList.toggle('active', t.dataset.tab === ui.tab); });
    el('topbar-title').textContent = '🪴Grow-IT🪴';
    if (!state.onboarded && !state.plants.length && ui.tab === 'panoramica') { renderOnboarding(); updateBadge(); return; }
    if (ui.co2View) renderCo2();
    else if (ui.spaceView) renderSpace(true);
    else if (ui.lgView) renderLightGuide();
    else if (ui.lightView) renderLighting();
    else if (ui.tab === 'panoramica') renderPanoramica();
    else if (ui.tab === 'piante') renderPiante();
    else if (ui.tab === 'marche') renderMarche();
    else if (ui.tab === 'metodi') renderMetodi();
    else if (ui.tab === 'guide') renderGuide();
    else if (ui.tab === 'calcolatori') {
      if (ui.calcTool === 'substrato') renderCalcolatore();
      else if (ui.calcTool === 'spazio') renderSpace(true);
      else if (ui.calcTool === 'vpd') renderVpdTool();
      else renderCalcolatori();
    }
    else if (ui.tab === 'magazzino') renderMagazzino();
    updateBadge();
    window.scrollTo(0, 0);
  }

  async function loadData(lang) {
    var suffix = lang && lang !== 'it' ? '.' + lang : '';
    async function getJson(path) { var r = await fetch(path); if (!r.ok) throw new Error(path); return r.json(); }
    async function getLocalized(base, fallback) {
      try { return await getJson('data/' + base + suffix + '.json'); }
      catch (e) { try { return await getJson('data/' + base + '.json'); } catch (e2) { return fallback; } }
    }
    var a = await getLocalized('brands-a', { brands: [] });
    var b = await getLocalized('brands-b', { brands: [] });
    var c = await getLocalized('brands-c', { brands: [] });
    CONTENT = await getLocalized('content', { methods: [], guides: [] });
    BRANDS = (a.brands || []).concat(b.brands || []).concat(c.brands || []);
  }

  document.querySelectorAll('#tabbar .tab').forEach(function (t) {
    t.addEventListener('click', function () { ui.tab = t.dataset.tab; ui.lightView = false; ui.lgView = false; ui.spaceView = false; ui.co2View = false; if (ui.tab !== 'piante') ui.plantId = null; if (ui.tab !== 'marche') ui.brandId = null; if (ui.tab === 'metodi') ui.methodId = null; if (ui.tab === 'guide') { ui.guideId = null; ui.defView = null; ui.pestView = null; } if (ui.tab === 'magazzino') ui.stockItemId = null; if (ui.tab === 'calcolatori') ui.calcTool = null; render(); });
  });
  el('btn-settings').addEventListener('click', renderSettings);

  (async function init() {
    var saved = await Store.load();
    state = saved && saved.plants ? Object.assign(defaultState(), saved) : defaultState();
    state.settings = Object.assign(defaultState().settings, state.settings || {});
    state.settings.lang = CC.normalizeLang(state.settings.lang);
    CC.setLang(state.settings.lang);
    await loadData(state.settings.lang);
    state.settings.availableUpdate = CC.normalizeAvailableUpdate(state.settings.availableUpdate, APP_VERSION_CODE);
    if (!Array.isArray(state.cloneBatches)) state.cloneBatches = [];
    if (!Array.isArray(state.lots)) state.lots = [];
    if (!Array.isArray(state.inventory)) state.inventory = [];
    if (!Array.isArray(state.stockMovements)) state.stockMovements = [];
    applyTheme();
    applyLangChrome();
    render();
    scheduleNotifications();
    /* Avvio a freddo: controllo immediato senza throttle, così il badge
       compare da solo appena arriva la risposta del manifest. */
    runAutoUpdateCheck(true);
    try {
      if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.LocalNotifications) {
        Capacitor.Plugins.LocalNotifications.addListener('localNotificationActionPerformed', function () { ui.tab = 'panoramica'; render(); });
      }
    } catch (e) {}
  })();
})();
