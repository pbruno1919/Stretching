/*
 * Stretching — interfaccia. Dati di partenza in data.js, funzioni Android in native.js (solo APK).
 */
(function () {
  'use strict';
  const D = window.Data;
  const VERSION = '0.9.1';
  const NAT = window.Native && window.Native.isNative ? window.Native : null;
  const GROUPS = D.GROUPS;
  const GNAME = Object.fromEntries(GROUPS.map(g => [g.id, g.name]));

  let S = null;
  const ui = { tab: 'home', routine: null, editing: null, group: 'femorali', ex: null, theory: null, testOpen: null };
  let run = null;          // seduta in corso (non salvata: si ricostruisce)
  let tick = null, audioCtx = null, dlBusy = false, dlPct = -1, waitInstallPerm = false;

  // ---------------------------------------------------------------- archivio
  const DB = {
    db: null, fallback: false,
    open() {
      return new Promise(res => {
        try {
          const r = indexedDB.open('stretching', 1);
          r.onupgradeneeded = () => r.result.createObjectStore('kv');
          r.onsuccess = () => { this.db = r.result; res(); };
          r.onerror = () => { this.fallback = true; res(); };
        } catch (e) { this.fallback = true; res(); }
      });
    },
    get(key) {
      if (this.fallback) { try { return Promise.resolve(JSON.parse(localStorage.getItem('st:' + key))); } catch (e) { return Promise.resolve(null); } }
      return new Promise((res, rej) => { const t = this.db.transaction('kv'); const q = t.objectStore('kv').get(key); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
    },
    put(key, val) {
      if (this.fallback) { try { localStorage.setItem('st:' + key, JSON.stringify(val)); } catch (e) {} return Promise.resolve(); }
      return new Promise((res, rej) => { const t = this.db.transaction('kv', 'readwrite'); t.objectStore('kv').put(val, key); t.oncomplete = res; t.onerror = () => rej(t.error); });
    }
  };
  let saveT = null;
  function save(now) {
    clearTimeout(saveT);
    const go = () => DB.put('state', S).catch(e => toast('Errore di salvataggio: ' + e));
    if (now) return go();
    saveT = setTimeout(go, 250);
  }

  // ---------------------------------------------------------------- utilità
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => { if (v === '' || v == null) return null; const n = Number(String(v).replace(',', '.')); return isNaN(n) ? null : n; };
  const pad = n => String(n).padStart(2, '0');
  const todayISO = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const isoOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const fmtN = (n, dec) => (n == null ? '–' : String(Math.round(n * Math.pow(10, dec || 0)) / Math.pow(10, dec || 0)).replace('.', ','));
  const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + pad(s % 60); };
  const minLabel = s => { const m = Math.round(s / 60); return m < 1 ? '<1′' : m + '′'; };
  function toast(msg, ms) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms || 2200); }
  function vib(p) { if (!S.settings.vibrate) return; if (NAT) NAT.vibrate(p); else if (navigator.vibrate) navigator.vibrate(p); }
  function tap() { if (!S || !S.settings.vibrate) return; if (NAT) NAT.tap(); else if (navigator.vibrate) navigator.vibrate(10); }
  function beep(freqs, dur, vol) {
    if (!S.settings.sound) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      let t = audioCtx.currentTime;
      for (const f of freqs) {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.frequency.value = f; o.type = 'sine';
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + dur + 0.02);
        t += dur + 0.07;
      }
    } catch (e) {}
  }
  const ex = id => S.exercises[id];
  const exName = id => (ex(id) ? ex(id).name : id);
  /** Nome mostrato per una voce della routine: il titolo proprio della voce (es. dal programma del libro) o il nome dell'esercizio. */
  const itName = it => (it && it.title) || exName(it && it.exId);
  const SHAPES = { cerchio: 'tenute', quadrato: 'mobilità', triangolo: 'respiro e rilassamento' };
  /* Famiglie degli esercizi: statico a respiri, statico a tempo, PNF, mobilità dinamica. */
  const FAM = {
    br: { name: 'Statico a respiri', short: 'respiri', icon: '<svg class="fam" viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="3.5" width="19" height="17" fill="none" stroke="#6F7D5C" stroke-width="1.8"/><path d="M6 20.5v-5a2 2 0 0 1 4 0v5M14 20.5v-5a2 2 0 0 1 4 0v5M6 11.5v-3a2 2 0 0 1 4 0v3M14 11.5v-3a2 2 0 0 1 4 0v3" fill="none" stroke="#6F7D5C" stroke-width="1.6"/></svg>' },
    tm: { name: 'Statico a tempo', short: 'tempo', icon: '<svg class="fam" viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="3.5" width="19" height="17" fill="none" stroke="#8E9A7C" stroke-width="1.8"/><path d="M6 20.5v-5a2 2 0 0 1 4 0v5M14 20.5v-5a2 2 0 0 1 4 0v5" fill="none" stroke="#8E9A7C" stroke-width="1.6"/><circle cx="12" cy="9.5" r="3.6" fill="none" stroke="#8E9A7C" stroke-width="1.5"/><path d="M12 7.6v2l1.3 1" stroke="#8E9A7C" stroke-width="1.3" fill="none"/></svg>' },
    pnf: { name: 'PNF contrai e rilassa', short: 'PNF', icon: '<svg class="fam" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h7M6 8.5l3.5 3.5L6 15.5M22 12h-7M18 8.5L14.5 12l3.5 3.5" fill="none" stroke="#B9862A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 5v14" stroke="#B9862A" stroke-width="1.6" stroke-dasharray="2 2"/></svg>' },
    dyn: { name: 'Mobilità dinamica', short: 'mobilità', icon: '<svg class="fam" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 14c2.5-5 5-5 7.5 0s5 5 7.5 0 3.5-4 5-2" fill="none" stroke="#C8553D" stroke-width="2" stroke-linecap="round"/><path d="M2 19c2.5-3 5-3 7.5 0s5 3 7.5 0" fill="none" stroke="#C8553D" stroke-width="1.3" stroke-linecap="round" opacity=".55"/></svg>' }
  };
  const FAM_ORDER = ['br', 'tm', 'pnf', 'dyn'];
  const famOf = e => !e ? 'br' : e.kind === 'mob' ? 'dyn' : e.pnf ? 'pnf' : e.kind === 'hold' ? 'tm' : 'br';
  function famOfItem(it) { const e = ex(it.exId); if (!e) return 'br'; if (it.usePnf) return 'pnf'; const m = itemMode(it); return m === 'reps' || (e.kind === 'mob' && !it.ladder) ? 'dyn' : m === 'time' ? 'tm' : 'br'; }
  const famIcon = k => FAM[k].icon;
  const NAVI = {
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h11M4 18h7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="19.5" cy="17.5" r="2.5" fill="currentColor"/></svg>',
    sch: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 9h8M8 13h8M8 17h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    lib: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 9.5h14M12 9.5v5.5M12 15l-4 6.5M12 15l4 6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    prog: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M4 17h4v-4h4V9h4V5h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    teo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C9.5 4.8 6.5 4.5 3 5v13c3.5-.5 6.5-.2 9 1.5 2.5-1.7 5.5-2 9-1.5V5c-3.5-.5-6.5-.2-9 1.5zM12 6.5v13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>'
  };
  const shp = s => `<span class="shp ${s || 'cerchio'}" aria-hidden="true"></span>`;
  const ICON = {
    x: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.8"/></svg>',
    play: '<svg width="20" height="22" viewBox="0 0 20 22" aria-hidden="true"><path d="M2 1L19 11 2 21z" fill="currentColor"/></svg>',
    prev: '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M16 1L3 9l13 8z" fill="currentColor"/></svg>',
    next: '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 1l13 8-13 8z" fill="currentColor"/></svg>',
    pause: '<span style="width:6px;height:20px;background:var(--ink)"></span><span style="width:6px;height:20px;background:var(--ink)"></span>',
    resume: '<svg width="18" height="20" viewBox="0 0 18 20" aria-hidden="true"><path d="M2 1l15 9-15 9z" fill="var(--ink)"/></svg>',
    half: '<svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true"><path d="M14 2A12 12 0 0 0 14 26Z" fill="currentColor"/><path d="M14 2A12 12 0 0 1 14 26" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    halfR: '<svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true"><path d="M14 2A12 12 0 0 1 14 26Z" fill="currentColor"/><path d="M14 2A12 12 0 0 0 14 26" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    full: '<svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12" fill="currentColor"/></svg>'
  };
  function brand() {
    return `<div class="brand"><span class="shp cerchio"></span><span class="shp quadrato"></span><span class="shp triangolo"></span><span class="w">stretching</span></div>`;
  }
  function logoSVG() {
    return `<svg class="logo" viewBox="0 0 220 220" role="img" aria-label="Stretching"><rect width="220" height="220" rx="50" fill="#F1F5F4"/><rect x="38" y="104" width="78" height="78" rx="20" fill="#F0735A"/><circle cx="148" cy="74" r="38" fill="#167271"/><path d="M116 104 L148 74" stroke="#1D2B2E" stroke-width="7" stroke-linecap="round"/><path d="M143 150 Q146 146 149 150 L162 176 Q164 182 158 182 H128 Q122 182 124 176 Z" fill="#F2BE45"/></svg>`;
  }

  // ---------------------------------------------------------------- routine: durata e passi della seduta
  const breathSec = () => Math.max(2, (+S.settings.breathIn || 3) + (+S.settings.breathOut || 3));
  const repSec = () => Math.max(1, +S.settings.repSec || 4);
  /** PNF nel formato 2 (relax in respiri, contrazione e antagonista in secondi). Converte il vecchio formato a secondi. */
  function normPnf(p) {
    if (!p) return null;
    if (p.v === 2) return Object.assign({}, D.PNF_DEFAULT, p);
    return { v: 2, relax: Math.max(1, Math.round((p.post || p.pre || 20) / 6)), contract: p.contract || 6, antag: 0, cycles: p.cycles || 2 };
  }
  function itemPnf(it) { return it.usePnf ? Object.assign({}, D.PNF_DEFAULT, normPnf((ex(it.exId) || {}).pnf) || {}, normPnf(it.pnf) || {}) : null; }
  function itemMode(it) { const e = ex(it.exId); return it.mode || (e && e.kind === 'breath' ? 'breath' : e && e.kind === 'mob' ? 'reps' : 'time'); }
  function itemPhases(it) { const e = ex(it.exId); return it.phases || (e && e.def && e.def.phases) || null; }
  function itemReps(it) { const e = ex(it.exId); return it.reps || (e && e.def.reps) || 10; }
  // ---------------------------------------------------------------- scale di progressione (pancake, compressioni)
  const ladder = id => D.LADDERS.find(l => l.id === id);
  const ladState = id => { S.ladders = S.ladders || {}; return S.ladders[id] || (S.ladders[id] = { level: 0, since: todayISO(), tests: [], log: [] }); };
  const ladLevel = id => { const L = ladder(id); return Math.max(0, Math.min(L.levels.length - 1, ladState(id).level || 0)); };
  /** Una voce { ladder, role } diventa l’esercizio del livello attuale; le altre restano come sono. */
  function atLevel(it) {
    const L = it && it.ladder && it.lv == null ? ladder(it.ladder) : null; if (!L) return it;
    const n = ladLevel(L.id), r = L.levels[n].roles[it.role]; if (!r || !ex(r.exId)) return Object.assign({}, it, { lv: n });
    const o = Object.assign({}, it, r, { lv: n });
    o.note = r.onlyNote || [it.note, r.note].filter(Boolean).join(' ');
    if (r.titleAdd) o.title = exName(r.exId) + ' · ' + r.titleAdd;
    return o;
  }
  const ladPasses = id => { const st = ladState(id); let n = 0; for (let i = st.tests.length - 1; i >= 0 && st.tests[i].ok; i--) n++; return Math.min(2, n); };
  /** Scale usate da un gruppo di routine (solo dove c’è l’esercizio principale della scala). */
  const laddersIn = rs => D.LADDERS.filter(L => rs.some(r => (r.items || []).some(it => it.ladder === L.id && it.role === L.main)));
  function ladCard(L, open) {
    const n = ladLevel(L.id), V = L.levels[n], st = ladState(L.id), k = ladPasses(L.id), nx = L.levels[n + 1], today = st.tests.length && st.tests[st.tests.length - 1].date === todayISO() ? st.tests[st.tests.length - 1] : null;
    return `<details class="lad" data-lad="${L.id}" ${open ? 'open' : ''}><summary><div><b>${esc(L.name)}</b><div class="bs">Livello ${n} · ${esc(V.name)}</div></div><span class="ldots" aria-label="Livello ${n} di ${L.levels.length - 1}">${L.levels.map((_, i) => `<i class="${i < n ? 'done' : i === n ? 'cur' : ''}"></i>`).join('')}</span></summary>
      <div class="ltest"><span class="lab">La prova</span><p>${esc(V.test)}</p><p class="small muted">Vale solo senza dolore. ${nx ? 'Superala in due sedute di fila per salire.' : 'È l’ultimo livello.'}</p></div>
      <div class="grid2"><button class="btn small ${today && today.ok ? 'primary' : ''}" data-act="ladTest" data-id="${L.id}" data-ok="1">Superata oggi</button><button class="btn small ${today && !today.ok ? 'primary' : ''}" data-act="ladTest" data-id="${L.id}" data-ok="0">Non ancora</button></div>
      ${nx ? `<div class="lnext small"><span class="muted">${k} di 2 superate</span><span class="muted">Poi: ${esc(nx.name)}</span></div>` : ''}
      <div class="${n && nx ? 'grid2' : ''}">${n ? `<button class="btn small ghost ${nx ? '' : 'block'}" data-act="ladMove" data-id="${L.id}" data-d="-1">Scendi al livello ${n - 1}</button>` : ''}${nx ? `<button class="btn small ${k >= 2 ? 'red' : 'ghost'} ${n ? '' : 'block'}" data-act="ladMove" data-id="${L.id}" data-d="1">Passa al livello ${n + 1}</button>` : ''}</div></details>`;
  }
  const ladOpen = id => !!(ui.ladOpen && ui.ladOpen[id]);
  /** Sequenza di passi di una routine: preparazione, tenute a tempo o a respiri, ripetizioni, fasi PNF, cambio lato, pause. */
  function buildSteps(r) {
    const st = S.settings, steps = [], bs = breathSec();
    r.items.forEach((it0, i) => {
      const it = atLevel(it0), e = ex(it.exId); if (!e) return;
      const rs = (e.def && +e.def.repSec) || repSec();
      const sides = it.sides === 2 ? [1, 2] : [0];
      const pnf = itemPnf(it), mode = itemMode(it), phases = itemPhases(it);
      const base = { item: i, exId: it.exId, sets: it.sets || 1 };
      const B = (x, o) => steps.push(Object.assign({}, base, x, o));
      const holdBr = (x, n, ph, cue) => B(x, { kind: 'hold', unit: 'resp', n, sec: n * bs, ph, cue: cue || '' });
      const reps = (x, n, ph) => B(x, { kind: 'mob', unit: 'rep', n, rs, sec: n * rs, ph, cue: n + ' ripetizioni lente e controllate' });
      const pnfBlock = (x, label) => {
        holdBr(x, pnf.relax, label || 'Relax', 'Rilassati in allungamento');
        for (let c = 1; c <= pnf.cycles; c++) {
          B(x, { kind: 'contract', unit: 's', sec: pnf.contract, ph: 'Contrai · ' + c + ' di ' + pnf.cycles, cue: 'Spingi contro l’appoggio, senza muoverti' });
          if (pnf.antag > 0) B(x, { kind: 'antag', unit: 's', sec: pnf.antag, ph: 'Antagonista', cue: 'Contrai il muscolo opposto: portati più in là' });
          holdBr(x, pnf.relax, 'Più a fondo', 'Espira, rilascia e scendi un po’ di più');
        }
      };
      for (let s = 1; s <= (it.sets || 1); s++) {
        sides.forEach((side, k) => {
          const x = { set: s, side };
          const prepSec = k === 1 ? st.switchSec : st.prep;
          if (prepSec > 0) B(x, { kind: 'prep', unit: 's', sec: prepSec, ph: k === 1 ? 'Cambia lato' : 'Preparati', cue: k === 1 ? 'Passa all’altro lato' : (e.how || 'Mettiti in posizione') });
          if (phases) phases.forEach(p => {
            if (p.t === 'pnf') { if (pnf) pnfBlock(x, p.label); else holdBr(x, p.n || itemReps(it), p.label || 'Tenuta'); }
            else if (p.t === 'breath') holdBr(x, p.n, p.label || 'Tenuta');
            else if (p.t === 'reps') reps(x, p.n, p.label || 'Ripetizioni');
            else if (p.t === 'contract') B(x, { kind: 'contract', unit: 's', sec: p.n, ph: p.label || 'Contrai', cue: 'Spingi contro l’appoggio, senza muoverti' });
            else if (p.t === 'antag') B(x, { kind: 'antag', unit: 's', sec: p.n, ph: p.label || 'Antagonista', cue: 'Contrai il muscolo opposto: portati più in là' });
            else B(x, { kind: 'hold', unit: 's', sec: p.n, ph: p.label || 'Tenuta', cue: '' });
          });
          else if (pnf) pnfBlock(x);
          else if (mode === 'breath') holdBr(x, itemReps(it), 'Tenuta', (e.cues && e.cues[0]) || '');
          else if (mode === 'reps') reps(x, itemReps(it), 'Mobilità');
          else B(x, { kind: 'hold', unit: 's', sec: it.sec || 30, ph: 'Tenuta', cue: (e.cues && e.cues[0]) || '' });
        });
        const rest = it.rest != null ? +it.rest : e.def && e.def.rest != null ? +e.def.rest : st.setRest;   // pausa propria dell’esercizio, se c’è
        if (s < (it.sets || 1) && rest > 0) B({ set: s, side: 0 }, { kind: 'rest', unit: 's', sec: rest, ph: 'Pausa', cue: 'Respira, poi la prossima serie' });
      }
    });
    return steps;
  }
  function routineSec(r) { return buildSteps(r).reduce((a, s) => a + s.sec, 0); }

  // ---------------------------------------------------------------- avvio
  async function init() {
    await DB.open();
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    S = await DB.get('state');
    if (S) migrate();
    if (!S) return welcome();
    start();
  }
  /** edited: elenco dei campi cambiati a mano (true = tutto, per compatibilità). */
  const isEdited = (e, k) => e.edited === true || (Array.isArray(e.edited) && e.edited.includes(k));
  const EX_FIELDS = ['name', 'group', 'groups2', 'kind', 'def', 'how', 'cues', 'descr', 'pnfDescr', 'pnf'];
  /** Allinea l’archivio del dispositivo alla versione dell’app: aggiunge esercizi e pagine nuove e aggiorna testi e
      parametri di quelli che l’utente non ha modificato a mano (flag edited). Le modifiche fatte a mano restano. */
  function migrate() {
    const old = S.schema || 1;
    S.settings = Object.assign(D.defaultSettings(), S.settings || {});
    S.exercises = S.exercises || {};
    if (old < 2) {
      // 0.1.0 non aveva il flag: considero modificato a mano un esercizio con testi propri o con il nome cambiato.
      for (const id in S.exercises) {
        const e = S.exercises[id]; if (e.custom) continue;
        const L = D.LEGACY_NAMES[id], f = [];
        if (e.descr) f.push('descr'); if (e.pnfDescr) f.push('pnfDescr'); if (L && e.name !== L) f.push('name');
        if (f.length) e.edited = f;
      }
    }
    const defs = D.exercisesMap();
    for (const id in defs) {
      const cur = S.exercises[id];
      if (!cur) S.exercises[id] = defs[id];
      else if (!cur.custom) { for (const k of EX_FIELDS) if (!isEdited(cur, k)) cur[k] = defs[id][k]; }
    }
    for (const id in S.exercises) { const e = S.exercises[id]; if (e.pnf && e.pnf.v !== 2) e.pnf = normPnf(e.pnf); }
    S.routines = S.routines || []; S.sessions = S.sessions || [];
    S.routines.forEach(r => r.items.forEach(it => {
      if (it.pnf && it.pnf.v !== 2) it.pnf = normPnf(it.pnf);
      if (!it.mode) { const e = ex(it.exId); it.mode = e && e.kind === 'mob' ? 'reps' : 'time'; }
    }));
    S.programs = S.programs || []; if (S.activeProgram === undefined) S.activeProgram = null;
    S.tests = S.tests || { defs: D.TESTS, log: {} };
    S.theory = S.theory || [];
    if (old < 2) S.theory.forEach(p => { if (p.body) p.edited = true; });
    for (const t of D.THEORY) {
      const cur = S.theory.find(x => x.id === t.id);
      if (!cur) S.theory.push(JSON.parse(JSON.stringify(t)));
      else if (!cur.edited) { cur.title = t.title; cur.body = t.body; }
    }
    if (old < 3) S.routines = S.routines.filter(r => r.id !== 'prova');   // la routine di prova non serve più
    S.schema = 3;
    S.ladders = S.ladders || {}; D.LADDERS.forEach(L => { const st = ladState(L.id); st.tests = st.tests || []; st.log = st.log || []; });
    tidyReplaced();
  }
  /** Programma "replace" importato con una versione precedente alla 0.6.0, che aggiungeva senza togliere: una volta sola
      rimette nei blocchi le routine facoltative (palestra) e toglie quelle del vecchio programma. Le routine create a mano
      (id generato da uid) e quelle degli altri programmi non si toccano. */
  const UID_RE = /^m[a-z0-9]{8,12}$/;
  function tidyReplaced() {
    (S.programs || []).filter(p => p.replace && !p.tidy).forEach(p => {
      const used = new Set(); S.programs.forEach(x => (x.blocks || []).forEach(B => (B.routines || []).forEach(id => used.add(id))));
      const own = id => UID_RE.test(id);
      const orphans = S.routines.filter(r => !used.has(r.id) && !own(r.id));
      orphans.filter(r => r.extra).forEach((r, k) => { const B = p.blocks[Math.min(k, p.blocks.length - 1)]; B.routines.push(r.id); });
      S.routines = S.routines.filter(r => used.has(r.id) || own(r.id) || r.extra);
      p.tidy = true;
    });
  }
  /** Vista dell'animazione: "base" (disegno), "persp" o "top" per gli esercizi che hanno anche le viste 3D (anim3d.js). */
  const has3d = id => !!(window.Stretch3D && Stretch3D.has(id));
  const has2d = id => !!(window.StretchAnim && StretchAnim.has(id));
  const hasAnim = id => has2d(id) || has3d(id);
  const animView = id => { if (!has3d(id)) return 'base'; const v = (S && S.settings.animView) || 'persp'; return v === 'base' && !has2d(id) ? 'persp' : v; };
  function viewChips(id) {
    if (!has3d(id)) return '';
    const v = animView(id);
    return `<div class="vchips" role="group" aria-label="Vista dell’animazione">${[['persp', 'Prospettiva'], ['top', 'Dall’alto'], ['base', 'Disegno']].filter(x => x[0] !== 'base' || has2d(id)).map(([k, l]) => `<button class="${v === k ? 'on' : ''}" data-act="setView" data-v="${k}" aria-pressed="${v === k}">${l}</button>`).join('')}</div>`;
  }
  /** Monta le animazioni delle posizioni (anim.js) dove c'è un riquadro data-anim. */
  function mountAnims(root) {
    if (!window.StretchAnim) return;
    (root || document).querySelectorAll('[data-anim]:not([data-mounted])').forEach(el => {
      el.setAttribute('data-mounted', '1');
      const v = animView(el.dataset.anim);
      if (el.dataset.still && !has2d(el.dataset.anim) && has3d(el.dataset.anim)) { if (Stretch3D.mount(el, el.dataset.anim, 'persp', { still: true })) el.classList.add('has-anim'); return; }
      if (!el.dataset.still && v !== 'base' && Stretch3D.mount(el, el.dataset.anim, v)) { el.classList.add('has-anim'); return; }
      if (StretchAnim.mount(el, el.dataset.anim, el.dataset.still ? { still: true } : null)) el.classList.add('has-anim');
    });
  }
  new MutationObserver(() => mountAnims()).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('toggle', ev => { const d = ev.target; if (d && d.classList && d.classList.contains('famsec')) { ui.famClosed = ui.famClosed || {}; ui.famClosed[d.dataset.fam] = !d.open; }
    if (d && d.classList && d.classList.contains('sblk')) { ui.schOpen = ui.schOpen || {}; ui.schOpen[d.dataset.sb] = d.open; }
    if (d && d.classList && d.classList.contains('lad')) { ui.ladOpen = ui.ladOpen || {}; ui.ladOpen[d.dataset.lad] = d.open; } }, true);
  function start() {
    $('#nav').style.display = '';
    renderNav(); render(); registerSW(); nativeStart();
    if (!start.done) { start.done = true; document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkPack(false); }); }
    checkPack(false);
  }
  function welcome() {
    $('#nav').style.display = 'none';
    $('#main').innerHTML = `<div class="wrap welcome">${logoSVG()}<h1>Stretching</h1>
      <p class="muted">Routine a tempo, PNF, libreria e progressi. I dati restano solo su questo dispositivo.</p>
      <div class="stack" style="margin-top:24px">
        <button class="btn primary block" data-act="newUser">Inizia da zero</button>
        <button class="btn block" data-act="importBackup">Ho un backup o un programma: importa</button>
      </div></div>`;
  }
  function registerSW() {
    if (NAT || !('serviceWorker' in navigator) || location.protocol === 'file:') return;
    navigator.serviceWorker.register('sw.js').then(reg => {
      reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast('Nuova versione pronta: riapri l’app', 4000); }); });
    }).catch(() => {});
  }
  function nativeStart() {
    if (!NAT) return;
    if (!S.settings.nativeInit) { S.settings.nativeInit = true; S.settings.notify = true; save(true); }
    NAT.onBack(onBack);
    autoBackup(false);
    const day = todayISO();
    if (S.settings.update && !verNewer(S.settings.update.version, VERSION)) { delete S.settings.update; save(); }
    checkForUpdate(false).catch(() => {});
    if (!nativeStart.done) NAT.onResume(() => {
      checkForUpdate(false).catch(() => {});
      if (waitInstallPerm) { waitInstallPerm = false; NAT.canInstall().then(ok => { if (ok) A.doUpdate(); else toast('Permesso non attivato: senza, l’aggiornamento non si installa', 3500); }); }
    });
    nativeStart.done = true;
  }
  // ---------------------------------------------------------------- programma online (link privato, per esempio un gist segreto)
  /** Il link non è mai nel codice: lo inserisce la persona in Altro. Accetta la pagina di un gist, il suo id o un link diretto al JSON. */
  function packSource(u) {
    u = String(u || '').trim();
    const g = u.match(/gist\.github\.com\/(?:[^/\s]+\/)?([0-9a-f]{8,})/i) || u.match(/^([0-9a-f]{20,})$/i);
    if (g && !/gist\.githubusercontent\.com/i.test(u)) return { api: 'https://api.github.com/gists/' + g[1] };
    if (/^https:\/\//i.test(u)) return { raw: u };
    return null;
  }
  async function fetchPack(u) {
    const src = packSource(u); if (!src) throw new Error('link non valido');
    let txt;
    if (src.api) {
      const r = await fetch(src.api, { cache: 'no-store', headers: { Accept: 'application/vnd.github+json' } });
      if (!r.ok) throw new Error(r.status === 404 ? 'gist non trovato' : 'errore ' + r.status);
      const j = await r.json(), files = Object.values(j.files || {});
      const fl = files.find(x => /\.json$/i.test(x.filename)) || files[0];
      if (!fl) throw new Error('il gist è vuoto');
      txt = fl.truncated ? await (await fetch(fl.raw_url, { cache: 'no-store' })).text() : fl.content;
    } else {
      const r = await fetch(src.raw + (src.raw.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error('errore ' + r.status);
      txt = await r.text();
    }
    let d; try { d = JSON.parse(txt); } catch (e) { throw new Error('il contenuto non è un file JSON'); }
    if (d.app !== 'stretching-pack') throw new Error('non è un programma di Stretching');
    return d;
  }
  const packName = d => (d.programs || []).map(p => p.name).join(', ') || (d.routines || []).length + ' routine';
  const packPending = () => (S && S.settings.packUrl && S.settings.packNew && (S.settings.packNew.version || 0) > (S.settings.packVersion || 0) ? S.settings.packNew : null);
  /** Controlla il programma online all'apertura e al ritorno nell'app (al massimo una volta l'ora). Non applica da solo: mostra l'avviso. */
  function checkPack(force) {
    if (!S || !S.settings.packUrl) return Promise.resolve(null);
    if (!force && Date.now() - (S.settings.packCheckedAt || 0) < 36e5) return Promise.resolve(packPending());
    return fetchPack(S.settings.packUrl).then(d => {
      const had = packPending();
      S.settings.packCheckedAt = Date.now();
      if ((d.version || 0) > (S.settings.packVersion || 0)) S.settings.packNew = d; else delete S.settings.packNew;
      save();
      if (packPending() && (!had || had.version !== d.version)) { if (!run) render(); toast('Programma aggiornato disponibile', 3000); }
      return packPending();
    });
  }
  function packBanner() {
    const d = packPending(); if (!d) return '';
    return `<div class="updbar"><div><b>Programma aggiornato</b><span>${esc(packName(d))}${d.updated ? ' · ' + esc(d.updated) : ''}</span></div><button class="btn red small" data-act="applyPackNew">Applica</button></div>`;
  }
  // ---------------------------------------------------------------- aggiornamenti (solo APK)
  function verNewer(a, b) {
    const pa = String(a).replace(/^v/, '').split('.').map(Number), pb = String(b).replace(/^v/, '').split('.').map(Number);
    for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0); }
    return false;
  }
  const upd = () => (NAT && S.settings.update && verNewer(S.settings.update.version, VERSION) ? S.settings.update : null);
  /** Controlla la Release più recente all'apertura e al ritorno in primo piano (al massimo una volta l'ora). */
  function checkForUpdate(force) {
    if (!NAT) return Promise.resolve(null);
    const last = S.settings.updateCheckedAt || 0;
    if (!force && Date.now() - last < 36e5) return Promise.resolve(upd());
    return NAT.checkUpdate(VERSION).then(u => {
      S.settings.updateCheckedAt = Date.now();
      const had = upd();
      if (u) S.settings.update = { version: u.version, url: u.url, notes: u.notes || '' }; else delete S.settings.update;
      save();
      if (u && (!had || had.version !== u.version)) { renderNav(); if (!run) render(); toast('Nuova versione ' + u.version + ' disponibile', 3500); }
      return u;
    });
  }
  function updNotes(u, max) {
    return String(u.notes || '').split('\n').map(l => l.trim()).filter(l => /^[-*•]\s+/.test(l)).map(l => l.replace(/^[-*•]\s+/, '')).slice(0, max);
  }
  function updProgressTxt() { return dlPct < 0 ? 'Scarico…' : 'Scarico… ' + dlPct + '%'; }
  function setUpdProgress() { document.querySelectorAll('[data-upd-btn]').forEach(b => { b.textContent = dlBusy ? updProgressTxt() : 'Aggiorna'; b.disabled = dlBusy; }); }
  function updBanner() {
    const u = upd(); if (!u) return '';
    return `<div class="updbar"><div><b>Versione ${esc(u.version)} disponibile</b><span>I tuoi dati restano</span></div><button class="btn red small" data-act="doUpdate" data-upd-btn ${dlBusy ? 'disabled' : ''}>${dlBusy ? updProgressTxt() : 'Aggiorna'}</button></div>`;
  }
  async function autoBackup(force) {
    if (!NAT) return;
    const last = S.settings.lastAutoBackup ? Date.parse(S.settings.lastAutoBackup) : 0;
    if (!force && Date.now() - last < 6.5 * 864e5) return;
    try {
      const who = (S.settings.name || 'utente').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '') || 'utente';
      const where = await NAT.autoBackup('stretching-auto-' + who + '-' + todayISO() + '.json', JSON.stringify(exportData()));
      S.settings.lastAutoBackup = new Date().toISOString(); S.settings.lastAutoBackupPath = where; save();
    } catch (e) {}
  }
  function onBack() {
    if ($('#modal').classList.contains('show')) { if (confirmRes) { const r = confirmRes; confirmRes = null; closeModal(); r(false); } else closeModal(); return true; }
    if (run) { stopAsk(); return true; }
    if (ui.editing) { ui.editing = null; render(); return true; }
    if (ui.routine) { ui.routine = null; render(); return true; }
    if (ui.theory) { ui.theory = null; render(); return true; }
    if (ui.tab !== 'home') { ui.tab = 'home'; renderNav(); render(); return true; }
    return false;
  }

  // ---------------------------------------------------------------- navigazione
  const TABS = [['home', 'Oggi'], ['sch', 'Scheda'], ['prog', 'Progressi'], ['teo', 'Teoria'], ['more', 'Altro']];
  function renderNav() {
    $('#nav').innerHTML = TABS.map(([id, l]) => `<button class="${ui.tab === id ? 'on' : ''}" data-act="tab" data-tab="${id}"><span class="ni">${NAVI[id]}${id === 'more' && upd() ? '<i class="ndot"></i>' : ''}</span><span>${l}</span></button>`).join('');
  }
  function render() {
    document.body.classList.toggle('in-session', !!run);
    const m = $('#main');
    if (run) { m.innerHTML = viewSession(); paintSession(true); return; }
    if (ui.tab === 'lib') { ui.tab = 'sch'; ui.schPane = 'lib'; }
    const v = { home: viewHome, sch: viewSch, prog: viewProg, teo: viewTheory, more: viewMore }[ui.tab] || viewHome;
    m.innerHTML = v();
  }

  // ---------------------------------------------------------------- home: routine
  function weekDays() {
    const now = new Date(); const dow = (now.getDay() + 6) % 7; const mon = new Date(now); mon.setDate(now.getDate() - dow);
    return Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return isoOf(d); });
  }
  function doneOn(iso) { return S.sessions.some(s => s.date === iso); }
  /** Stato del programma attivo: blocco e settimana in base alla data di inizio. */
  function progState() {
    const p = (S.programs || []).find(x => x.id === S.activeProgram);
    if (!p || !p.blocks || !p.blocks.length) return null;
    const days = Math.floor((Date.parse(todayISO()) - Date.parse(p.start || todayISO())) / 864e5);
    const wk = Math.max(0, Math.floor(days / 7));
    let acc = 0;
    for (let b = 0; b < p.blocks.length; b++) {
      const B = p.blocks[b], last = b === p.blocks.length - 1;
      if (wk < acc + B.weeks || last) {
        const d = new Date(p.start || todayISO()); d.setDate(d.getDate() + acc * 7);
        return { p, b, block: B, week: Math.min(B.weeks, wk - acc + 1), over: wk >= acc + B.weeks, blockStart: isoOf(d),
          routines: (B.routines || []).map(id => S.routines.find(r => r.id === id)).filter(Boolean) };
      }
      acc += B.weeks;
    }
    return null;
  }
  function nextRoutine() {
    const ps = progState();
    // le routine "extra" (per esempio quella della palestra) stanno nel blocco ma non entrano nell'alternanza
    const main = rs => rs.filter(r => !r.extra);
    const pool = ps && main(ps.routines).length ? main(ps.routines) : main(S.routines).length ? main(S.routines) : S.routines;
    if (!pool.length) return null;
    const ids = pool.map(r => r.id);
    const last = S.sessions.slice().reverse().find(x => ids.includes(x.routineId));
    if (!last) return pool[0];
    const i = ids.indexOf(last.routineId);
    return pool[(i + 1) % pool.length] || pool[0];
  }
  function testDue(ps) {
    if (!ps || ps.week !== 1) return false;
    const from = new Date(ps.blockStart); from.setDate(from.getDate() - 3); const f = isoOf(from);
    return !Object.values(S.tests.log || {}).some(l => l.some(m => m.date >= f));
  }
  function progCard(ps) {
    if (!ps) return '';
    const B = ps.block;
    return `<div class="prog"><div class="between"><span class="lab">${esc(ps.p.name)}</span><span class="small muted">blocco ${ps.b + 1} di ${ps.p.blocks.length}</span></div>
      <div class="pname">${esc(B.name || 'Blocco ' + (ps.b + 1))}</div>
      <div class="pweeks">${Array.from({ length: B.weeks }, (_, k) => `<i class="${k + 1 < ps.week ? 'done' : k + 1 === ps.week ? 'cur' : ''}"></i>`).join('')}<span class="small">settimana ${ps.week} di ${B.weeks}${ps.over ? ' · programma finito' : ''}</span></div>
</div>`;
  }
  /** Colore della routine: A laguna, B lavanda, P giallo, le altre corallo. */
  function rk(r) {
    const t = (r && r.tag || '').toUpperCase();
    if (t === 'A') return 'k1'; if (t === 'B') return 'k4'; if (t === 'P') return 'k3';
    const i = S.routines.indexOf(r); return ['k1', 'k4', 'k2', 'k3'][(i < 0 ? 0 : i) % 4];
  }
  function rtag(r, cls) { return `<span class="rtag ${rk(r)} ${cls || ''}">${esc(r.tag || (r.name || '?').charAt(0).toUpperCase())}</span>`; }
  /** Primo esercizio della routine (non di riscaldamento) che ha un'animazione: va nella miniatura del banner. */
  function heroEx(r) {
    const its = r.items.filter(it => !it.warm).concat(r.items.filter(it => it.warm)).map(atLevel);
    const it = its.find(it => hasAnim(it.exId)); return it ? it.exId : null;
  }
  function afterNext(nx) {
    const ps = progState(), main = rs => rs.filter(r => !r.extra);
    const pool = ps && main(ps.routines).length ? main(ps.routines) : main(S.routines);
    if (pool.length < 2) return null;
    const i = pool.indexOf(nx); return i < 0 ? null : pool[(i + 1) % pool.length];
  }
  const durTxt = sec => { const m = Math.round(sec / 60); return m >= 60 ? Math.floor(m / 60) + ' h ' + pad(m % 60) + '′' : m + '′'; };
  /** Nome breve del programma per i pulsanti di scelta. */
  const progShort = p => p.short || p.name.replace(/^Libro · /, 'Libro ').replace(/^Libro (\w)/, (m, c) => 'Libro ' + c.toLowerCase());
  /** Pulsanti per scegliere il programma da seguire (solo se ce n'è più di uno). Ogni programma tiene la sua settimana e la sua alternanza A/B. */
  function progPick() {
    const ps = S.programs || []; if (ps.length < 2) return '';
    return `<div class="ppick" role="radiogroup" aria-label="Programma da seguire">${ps.map(p => `<button role="radio" aria-checked="${p.id === S.activeProgram}" class="${p.id === S.activeProgram ? 'on' : ''}" data-act="setProg" data-id="${p.id}">${esc(progShort(p))}</button>`).join('')}</div>`;
  }
  function viewHome() {
    if (ui.editing) return viewEditor();
    if (ui.routine) return viewRoutine(S.routines.find(r => r.id === ui.routine));
    const days = weekDays(), today = todayISO(), L = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
    const nx = nextRoutine(), ps = progState(), after = nx && afterNext(nx);
    const dateTxt = new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric' });
    const wkS = S.sessions.filter(x => days.includes(x.date)), wkSec = wkS.reduce((a, x) => a + (x.durationSec || 0), 0);
    let hero = '';
    if (nx) {
      const sec = routineSec(nx), gs = routineGroups(nx).slice(0, 4), hx = heroEx(nx);
      const where = ps && ps.routines.includes(nx) ? (S.programs.length > 1 ? esc(progShort(ps.p)) + ' · ' : '') + 'settimana ' + ps.week + ' di ' + ps.block.weeks : 'a rotazione';
      hero = `<button class="hero" data-act="openRoutine" data-id="${nx.id}" aria-label="Apri ${esc(nx.name)}">
        <div class="hl">Oggi · ${where}</div>
        <div class="hrow"><div><div class="ht">${nx.tag ? `<span class="rtag">${esc(nx.tag)}</span> ` : ''}${esc(nx.name)}</div><div class="hm">${nx.items.length} esercizi · ${Math.round(sec / 60)} min</div></div>
          ${hx ? `<div class="htile anim-slot" data-anim="${hx}" data-still="1"></div>` : ''}</div>
        ${gs.length ? `<div class="hchips">${gs.map(([g, v]) => `<span>${esc(GNAME[g])} ${Math.max(1, Math.round(v / 60))}′</span>`).join('')}</div>` : ''}
        <div class="hgo"><span>Tocca per iniziare</span><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div></button>`;
    } else hero = `<button class="hero free" data-act="tab" data-tab="sch"><div class="hl">Oggi</div><div class="ht" style="margin-top:6px">Nessuna routine</div><div class="hm">Creane una o importa il programma dalla Scheda</div><div class="hgo"><span>Vai alla Scheda</span></div></button>`;
    const check = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const week = `<div class="ocard"><div class="oh"><b>Questa settimana</b><span>${wkS.length ? nUnit(wkS.length, 'seduta', 'sedute') + ' · ' + durTxt(wkSec) : 'ancora nessuna seduta'}</span></div>
      <div class="wk">${days.map((d, i) => { const dn = doneOn(d); return `<div class="dc"><span class="dl">${L[i]}</span><span class="dn ${dn ? 'done' : ''} ${d === today ? 'tdy' : ''}">${dn ? check : +d.slice(8)}</span></div>`; }).join('')}</div></div>`;
    let prog = '';
    if (ps) {
      const B = ps.block, nb = ps.p.blocks[ps.b + 1];
      prog = `<div class="ocard"><div class="oh"><b>${esc(ps.p.name)}</b><span>blocco ${ps.b + 1} di ${ps.p.blocks.length}</span></div>
        <div class="pn">${esc(B.name || 'Blocco ' + (ps.b + 1))}</div>
        <div class="pbar">${Array.from({ length: B.weeks }, (_, k) => `<i class="${k + 1 < ps.week ? 'done' : k + 1 === ps.week ? 'cur' : ''}"></i>`).join('')}</div>
        <div class="ps">settimana ${ps.week} di ${B.weeks}${ps.over ? ' · programma finito' : nb ? ' · poi “' + esc(nb.name || 'Blocco ' + (ps.b + 2)) + '”' : ''}</div></div>`;
    }
    const lads = ps ? laddersIn(ps.routines) : [];
    const ladBox = lads.length ? `<div class="ocard lads"><div class="oh"><b>I tuoi livelli</b><span>un passo alla volta</span></div>${lads.map(L => ladCard(L, ladOpen(L.id))).join('')}</div>` : '';
    const nxt = after ? `<button class="nextr" data-act="openRoutine" data-id="${after.id}">${rtag(after)}<div><div class="nn">Prossima: ${esc(after.name)}</div><div class="ns">${Math.round(routineSec(after) / 60)} min · ${routineGroups(after).slice(0, 3).map(([g]) => esc(GNAME[g]).toLowerCase()).join(', ')}</div></div><span class="arr">›</span></button>` : '';
    return `<div class="wrap">${updBanner()}${packBanner()}<div class="ohead">${brand()}<span class="small muted">${esc(dateTxt)}</span></div>
      ${progPick()}<div class="two oggi"><div>${hero}</div><div>${week}${ladBox}${prog}${nxt}</div></div></div>`;
  }
  /** Scheda: programma a blocchi con le routine, e la libreria degli esercizi. */
  function viewSch() {
    if (ui.editing) return viewEditor();
    if (ui.routine) return viewRoutine(S.routines.find(r => r.id === ui.routine));
    const pane = ui.schPane === 'lib' ? 'lib' : 'prog', ps = progState();
    const seg = `<div class="seg"><button class="${pane === 'prog' ? 'on' : ''}" data-act="schPane" data-p="prog">Programma</button><button class="${pane === 'lib' ? 'on' : ''}" data-act="schPane" data-p="lib">Libreria</button></div>`;
    const head = `<div class="ohead">${brand().replace('>stretching<', '>Scheda<')}<span class="small muted">${ps ? esc(ps.p.name) : ''}</span></div>`;
    if (pane === 'lib') return viewLib().replace('<div class="wrap">', `<div class="wrap">${head}${seg}`);
    const max = Math.max(1, ...S.routines.map(routineSec));
    const p = ps && ps.p, used = new Set();
    let html = '';
    if (p) p.blocks.forEach((B, k) => {
      const rs = (B.routines || []).map(id => S.routines.find(r => r.id === id)).filter(Boolean); rs.forEach(r => used.add(r.id));
      const cur = k === ps.b, open = ui.schOpen && k in ui.schOpen ? ui.schOpen[k] : cur;
      html += `<details class="sblk" data-sb="${k}" ${open ? 'open' : ''}><summary><div><b>${esc(B.name || 'Blocco ' + (k + 1))}</b><div class="bs">${B.weeks} settimane</div></div>${cur ? `<span class="pill">in corso · sett. ${ps.week}</span>` : k < ps.b ? '<span class="pill ok">fatto</span>' : ''}</summary>
        ${rs.map(r => srow(r, max)).join('') || '<div class="empty">Nessuna routine</div>'}</details>`;
    });
    const free = S.routines.filter(r => !used.has(r.id));
    if (free.length) html += `<details class="sblk" data-sb="altre" ${!p || (ui.schOpen && ui.schOpen.altre) ? 'open' : ''}><summary><div><b>${p ? 'Altre routine' : 'Le tue routine'}</b><div class="bs">${nUnit(free.length, 'routine', 'routine')}</div></div></summary>${free.map(r => srow(r, max)).join('')}</details>`;
    if (!S.routines.length) html = '<div class="empty">Nessuna routine. Creane una o importa il programma da Altro.</div>';
    const libEx = Object.values(S.exercises).length, lx = ['glutei_piccione_blocco', 'fem_pike_seduto', 'anca_couch'].find(id => window.StretchAnim && StretchAnim.has(id));
    return `<div class="wrap">${head}${seg}${progPick()}${html}
      <button class="libteaser" data-act="schPane" data-p="lib">${lx ? `<div class="lt anim-slot" data-anim="${lx}" data-still="1"></div>` : ''}<div><b>Libreria</b><div class="bs">${libEx} esercizi divisi per muscolo</div></div><span class="arr">›</span></button>
      <button class="newr" data-act="newRoutine">+ Nuova routine</button></div>`;
  }
  function srow(r, max) {
    const sec = routineSec(r), its = r.items.filter(it => !it.warm).map(atLevel), shown = its.slice(0, its.length > 5 ? 4 : 5);
    return `<button class="srr" data-act="openRoutine" data-id="${r.id}"><div class="rtop">${rtag(r)}<div class="rn">${esc(r.name)}${r.extra ? '<small> · facoltativa</small>' : ''}</div><span class="rm">${Math.round(sec / 60)}′</span></div>
      <div class="kbar"><i class="${rk(r)}" style="width:${Math.max(6, sec / max * 100)}%"></i></div>
      <div class="th">${shown.map(it => `<div class="anim-slot" data-anim="${it.exId}" data-still="1"></div>`).join('')}${its.length > shown.length ? `<span class="more">+${its.length - shown.length}</span>` : ''}</div></button>`;
  }
  function rrow(r, max) {
    const sec = routineSec(r);
    return `<button class="rrow" data-act="openRoutine" data-id="${r.id}"><span class="rtag">${esc(r.tag || (r.name || '?').charAt(0).toUpperCase())}</span><div><div class="nm">${esc(r.name)}${r.extra ? '<span class="small muted"> · facoltativa</span>' : ''}</div><div class="dur" style="width:${Math.max(6, sec / max * 100)}%"></div></div><span class="mn">${minLabel(sec)}</span></button>`;
  }
  /** Routine raggruppate: blocco in corso aperto, gli altri blocchi del programma in menu a tendina, poi le routine libere. */
  function routineLists(ps, max) {
    if (!S.routines.length) return '<div class="empty">Nessuna routine. Creane una con “+ Nuova”.</div>';
    const p = ps && ps.p, used = new Set();
    let html = '';
    if (p) p.blocks.forEach((B, k) => {
      const rs = (B.routines || []).map(id => S.routines.find(r => r.id === id)).filter(Boolean); rs.forEach(r => used.add(r.id));
      const cur = k === ps.b;
      const head = `${esc(B.name || 'Blocco ' + (k + 1))}<span class="small muted"> · ${B.weeks} settimane${cur ? ' · settimana ' + ps.week : k < ps.b ? ' · fatto' : ''}</span>`;
      html += `<details class="blk" ${cur ? 'open' : ''}><summary>${head}</summary><div class="rlist">${rs.map(r => rrow(r, max)).join('')}</div></details>`;
    });
    const free = S.routines.filter(r => !used.has(r.id));
    if (free.length) html += p ? `<details class="blk" ${used.size ? '' : 'open'}><summary>Altre routine</summary><div class="rlist">${free.map(r => rrow(r, max)).join('')}</div></details>` : `<div class="rlist">${free.map(r => rrow(r, max)).join('')}</div>`;
    return html;
  }
  function pnfLine(p) { return `PNF ${p.cycles}× · relax ${p.relax} resp · contrai ${p.contract}″${p.antag ? ' · antagonista ' + p.antag + '″' : ''}`; }
  function pnfLong(p) { return `relax ${p.relax} respiri → contrai ${p.contract}″${p.antag ? ' → antagonista ' + p.antag + '″' : ''} → di nuovo relax, ${p.cycles} ${p.cycles === 1 ? 'ciclo' : 'cicli'}`; }
  const nUnit = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  /** Riga leggibile: «2 serie da 20 respiri · per lato». */
  function itemHuman(it) {
    const e = ex(it.exId); if (!e) return { main: '', pnf: '' };
    const pnf = itemPnf(it), mode = itemMode(it), phases = itemPhases(it), sets = it.sets || 1;
    const unit = (t, n) => t === 'breath' ? nUnit(n, 'respiro', 'respiri') : t === 'reps' ? nUnit(n, 'ripetizione', 'ripetizioni') : n + ' secondi';
    let what;
    if (phases) what = phases.map(p => p.t === 'pnf' ? 'PNF' : unit(p.t, p.n)).join(' → ');
    else if (pnf) what = 'PNF';
    else what = mode === 'breath' ? unit('breath', itemReps(it)) : mode === 'reps' ? unit('reps', itemReps(it)) : unit('time', it.sec || 30);
    const main = (sets > 1 ? sets + ' serie da ' : '1 serie · ') + what + (it.sides === 2 ? ' · per lato' : '');
    return { main, pnf: pnf ? pnfLong(pnf) : '' };
  }
  /** Tempo per gruppo muscolare di una routine (secondi), dai passi della seduta. */
  function routineGroups(r) {
    const g = {};
    buildSteps(r).forEach(st => { if (st.kind === 'prep' || st.kind === 'rest') return; const e = ex(st.exId); if (e) g[e.group] = (g[e.group] || 0) + st.sec; });
    return Object.entries(g).sort((a, b) => b[1] - a[1]);
  }
  function phaseLine(p) { return p.t === 'pnf' ? (p.label || 'PNF') : p.t === 'contract' ? 'PNF ' + p.n + '″' : p.t === 'antag' ? 'antagonista ' + p.n + '″' : p.n + (p.t === 'breath' ? ' resp' : p.t === 'reps' ? '×' : '″') + ' ' + (p.label || '').toLowerCase(); }
  function itemLine(it) {
    const e = ex(it.exId); if (!e) return '';
    const pnf = itemPnf(it), mode = itemMode(it), phases = itemPhases(it);
    let t;
    if (phases) t = phases.map(p => p.t === 'pnf' && pnf ? pnfLine(pnf) : phaseLine(p)).join(' → ');
    else if (pnf) t = pnfLine(pnf);
    else t = mode === 'breath' ? itemReps(it) + ' respiri' : mode === 'reps' ? itemReps(it) + ' ripetizioni' : (it.sec || 30) + '″';
    return t + ' · ' + (it.sets || 1) + ' serie' + (it.sides === 2 ? ' · per lato' : '');
  }
  /** Attrezzi da preparare per le voci di una scheda, dagli esercizi del livello attuale e dalle note (“zaino”, “cinghia”). */
  function gearLine(items) {
    const need = {}, N = D.GEAR_NAMES;
    items.forEach(it => {
      const g = Object.assign({}, D.GEAR[it.exId]), n = it.note || '';
      if (/zain/i.test(n) && !/senza zain/i.test(n)) g.zaino = 1;
      if (/cingh/i.test(n) && !g.cinghia) g.cinghia = 1;
      for (const k in g) need[k] = Math.max(need[k] || 0, g[k]);
    });
    const t = Object.keys(N).filter(k => need[k]).map(k => need[k] > 1 && N[k][1] ? need[k] + ' ' + N[k][1] : k === 'blocchi' ? '1 blocco' : N[k][0]);
    return t.length ? `<div class="gear"><span class="lab">Ti serve</span><p>${esc(t.join(' · '))}</p></div>` : '';
  }
  function viewRoutine(r) {
    if (!r) { ui.routine = null; return viewHome(); }
    r = withJolly(r);
    const skip = ui.skip && ui.skip.id === r.id ? ui.skip.set : new Set();
    const active = Object.assign({}, r, { items: r.items.filter((_, i) => !skip.has(i)) });
    const sec = routineSec(active), ps = progState();
    const inProg = ps && ps.routines.some(x => x.id === r.id);
    const groups = routineGroups(active).slice(0, 7);
    const card = (it, i) => {
      const e = ex(it.exId), h = itemHuman(it), fam = famOfItem(it), off = skip.has(i);
      return `<div class="rcard ${off ? 'off' : ''}">
        <div class="thumb anim-slot light" data-anim="${it.exId}" data-still="1" data-act="zoomAnim" data-ex="${it.exId}" role="button" aria-label="Ingrandisci l’animazione"><span class="zoomhint" aria-hidden="true"></span></div>
        <div class="rc-body"><div class="rc-top"><span class="n">${pad(i + 1)}</span>${famIcon(fam)}<span class="fam-l">${FAM[fam].short}</span>${it.jolly ? '<span class="jolly">Jolly</span>' : ''}${it.ladder && it.role === ladder(it.ladder).main ? `<span class="jolly lvl">Livello ${it.lv}</span>` : ''}</div>
          <div class="nm">${esc(itName(it))}</div>${it.note ? `<div class="booknote">${esc(it.note)}</div>` : ''}
          <div class="sub">${esc(h.main)}</div>${h.pnf ? `<div class="sub pnfl">${esc(h.pnf)}</div>` : ''}
          ${it.jolly ? `<button class="btn small jbtn" data-act="nextJolly" data-id="${r.id}">Cambia esercizio</button>` : ''}
          <details><summary>Come si fa</summary><div class="txt">${e && e.descr ? esc(e.descr) : esc((e && e.how) || '')}</div>
            ${e && e.cues && e.cues.length ? `<ol>${e.cues.map(c => `<li>${esc(c)}</li>`).join('')}</ol>` : ''}
            <button class="btn small ghost" data-act="toggleSkip" data-i="${i}">${off ? 'Rimetti nella seduta di oggi' : 'Salta solo oggi'}</button></details>
        </div></div>`;
    };
    const warm = r.items.map((it, i) => [it, i]).filter(([it]) => it.warm), main = r.items.map((it, i) => [it, i]).filter(([it]) => !it.warm);
    return `<div class="wrap rview"><button class="btn small ghost" data-act="backHome">← ${ui.tab === 'sch' ? 'Scheda' : 'Oggi'}</button>
      ${inProg ? `<div class="lab" style="margin-top:20px">${esc(ps.block.name || 'Blocco ' + (ps.b + 1))} · settimana ${ps.week} di ${ps.block.weeks}</div>` : ''}
      <h1 style="font-size:32px;margin-top:6px">${r.tag ? `<span class="rtag big ${rk(r)}">${esc(r.tag)}</span>` : ''}${esc(r.name)}</h1>
      <p class="muted" style="margin:6px 0 0">${active.items.length} esercizi · circa ${Math.round(sec / 60)} minuti${skip.size ? ` · ${skip.size} saltati oggi` : ''}</p>
      <div class="gchips">${groups.map(([g, v]) => `<span>${esc(GNAME[g])} <b>${Math.max(1, Math.round(v / 60))}′</b></span>`).join('')}</div>
      ${gearLine(active.items)}
      ${warm.length ? `<div class="lab sect">Riscaldamento</div>${warm.map(([it, i]) => card(it, i)).join('')}<div class="lab sect">${main.some(([it]) => /^(tronco|tec)_/.test(it.exId)) ? main.some(([it]) => /^tec_/.test(it.exId)) ? 'Tecnica, forza e allungamenti' : 'Tronco e allungamenti' : 'Allungamenti'}</div>` : ''}
      ${main.map(([it, i]) => card(it, i)).join('') || '<div class="empty">Nessuna posizione: aggiungine da “Modifica”.</div>'}
      <div class="grid2" style="margin-top:22px"><button class="btn" data-act="editRoutine" data-id="${r.id}">Modifica routine</button><button class="btn ghost" data-act="dupRoutine" data-id="${r.id}">Duplica</button></div>
      <div class="startbar"><button class="btn red block" data-act="startRoutine" data-id="${r.id}" ${active.items.length ? '' : 'disabled'}>${ICON.play} Inizia · ${Math.round(sec / 60)} min</button></div></div>`;
  }

  // ---------------------------------------------------------------- editor routine
  function viewEditor() {
    const r = ui.editing;
    return `<div class="wrap"><div class="between"><button class="btn small ghost" data-act="cancelEdit">Annulla</button><button class="btn small primary" data-act="saveRoutine">Salva</button></div>
      <label class="f">Nome</label><input type="text" id="rName" value="${esc(r.name)}" placeholder="Es. Dopo la corsa">
      <label class="f">Sigla (una lettera, facoltativa)</label><input type="text" id="rTag" maxlength="2" value="${esc(r.tag || '')}" placeholder="Es. A">
      <div class="between" style="margin-top:20px"><span class="lab">Posizioni</span><span class="small muted">circa ${minLabel(routineSec(r))}</span></div>
      ${r.items.map((it, i) => {
        const pnf = itemPnf(it), mode = itemMode(it), phases = itemPhases(it);
        const canPnf = it.ladder ? false : phases ? phases.some(p => p.t === 'pnf') : mode !== 'reps';
        return `<div class="edit-item"><div class="between"><b style="font-weight:500">${pad(i + 1)} · ${it.pool ? 'Jolly: a rotazione' : esc(itName(atLevel(it)))}</b>
          <div class="row" style="gap:4px"><button class="btn small icon ghost" data-act="mvItem" data-i="${i}" data-d="-1" aria-label="Su">↑</button><button class="btn small icon ghost" data-act="mvItem" data-i="${i}" data-d="1" aria-label="Giù">↓</button><button class="btn small icon ghost" data-act="rmItem" data-i="${i}" aria-label="Rimuovi">${ICON.x}</button></div></div>
          ${it.ladder ? `<p class="small muted" style="margin:8px 0 0">Segue il livello ${ladLevel(it.ladder)} di ${esc(ladder(it.ladder).name)}: l’esercizio cambia quando cambi livello.</p>` : phases ? `<div class="phases">${phases.map((p, j) => `<div class="phr"><span>${esc(p.label || '')}${p.t === 'pnf' ? ' · PNF' : ''}</span>${p.t === 'pnf' ? '' : `<input type="number" inputmode="numeric" data-ph="${i}" data-pj="${j}" value="${p.n}"><small>${p.t === 'breath' ? 'resp' : p.t === 'reps' ? 'rip.' : 's'}</small>`}</div>`).join('')}</div>` : `
          <div class="nums"><div><small>Conta</small><select data-it="${i}" data-k="mode"><option value="time" ${mode === 'time' ? 'selected' : ''}>secondi</option><option value="breath" ${mode === 'breath' ? 'selected' : ''}>respiri</option><option value="reps" ${mode === 'reps' ? 'selected' : ''}>ripetizioni</option></select></div>
          <div><small>${pnf ? '(con PNF non serve)' : mode === 'time' ? 'Secondi' : mode === 'breath' ? 'Respiri' : 'Ripetizioni'}</small><input type="number" inputmode="numeric" data-it="${i}" data-k="${mode === 'time' ? 'sec' : 'reps'}" value="${mode === 'time' ? (it.sec || 30) : itemReps(it)}"></div></div>`}
          <div class="nums"><div><small>Serie</small><input type="number" inputmode="numeric" data-it="${i}" data-k="sets" value="${it.sets}"></div>
          <div><small>Lati</small><select data-it="${i}" data-k="sides"><option value="1" ${it.sides !== 2 ? 'selected' : ''}>uno</option><option value="2" ${it.sides === 2 ? 'selected' : ''}>per lato</option></select></div></div>
          ${canPnf ? `<label class="tg" style="border:0;padding:10px 0 0"><span>PNF contrai-rilassa</span><input type="checkbox" data-it="${i}" data-k="usePnf" ${it.usePnf ? 'checked' : ''}></label>` : ''}
          ${pnf ? `<div class="pnfgrid four">${PNF_F.map(([k, l]) => `<div><small>${l}</small><input type="number" inputmode="numeric" data-pnf="${i}" data-k="${k}" value="${pnf[k]}"></div>`).join('')}</div>` : ''}
        </div>`;
      }).join('')}
      <button class="btn block" style="margin-top:14px" data-act="addItem">+ Aggiungi posizione</button>
      ${S.routines.some(x => x.id === r.id) ? '<button class="btn block ghost" style="margin-top:28px;color:var(--red)" data-act="delRoutine">Elimina routine</button>' : ''}
    </div>`;
  }
  const PNF_F = [['relax', 'Relax (resp)'], ['contract', 'Contrai (s)'], ['antag', 'Antagonista (s)'], ['cycles', 'Cicli']];
  function editItemFromEx(id) {
    const e = ex(id);
    const it = { exId: id, mode: e.kind === 'breath' ? 'breath' : e.kind === 'mob' ? 'reps' : 'time', sec: e.def.sec || 30, sets: e.def.sets, sides: e.def.sides, usePnf: !!e.pnf, reps: e.def.reps || null };
    if (e.def.phases) it.phases = JSON.parse(JSON.stringify(e.def.phases));
    return it;
  }
  function pickExercise(onPick) {
    pickExercise.cb = onPick;
    const byG = GROUPS.map(g => ({ g, xs: Object.values(S.exercises).filter(e => e.group === g.id).sort((a, b) => a.name.localeCompare(b.name, 'it')) })).filter(x => x.xs.length);
    openModal(`<div class="sheet-head"><h2>Scegli un esercizio</h2><button class="xclose" data-act="closeModal" aria-label="Chiudi">${ICON.x}</button></div>
      <input type="text" id="pickSearch" placeholder="Cerca">
      <div id="pickList">${byG.map(x => `<div class="lab" style="margin-top:16px">${esc(x.g.name)}</div>${x.xs.map(e => `<button class="exrow" data-act="pickEx" data-id="${e.id}" data-name="${esc(e.name.toLowerCase())}">${famIcon(famOf(e))}<div><div class="nm">${esc(e.name)}</div><div class="sub">${esc(e.how || '')}</div></div><span></span></button>`).join('')}`).join('')}</div>`);
  }

  /** Jolly: una posizione con it.pool propone ogni volta un esercizio diverso (in base alle sedute fatte); “Cambia” passa al successivo. */
  function withJolly(r) {
    if (!r) return r;
    if (r.items.some(it => it.ladder)) r = Object.assign({}, r, { items: r.items.map(atLevel) });
    if (!r.items.some(it => it.pool && it.pool.length)) return r;
    const n = S.sessions.filter(s => s.routineId === r.id).length, off = ui.jolly && ui.jolly.id === r.id ? ui.jolly.n : 0;
    return Object.assign({}, r, { items: r.items.map(it => {
      const pool = (it.pool || []).filter(x => ex(x.exId)); if (!pool.length) return it;
      return Object.assign({ jolly: true }, pool[(n + off) % pool.length]);
    }) });
  }

  // ---------------------------------------------------------------- seduta
  function startRoutine(id) {
    let r = withJolly(S.routines.find(x => x.id === id)); if (!r) return;
    if (ui.skip && ui.skip.id === id && ui.skip.set.size) r = Object.assign({}, r, { items: r.items.filter((_, i) => !ui.skip.set.has(i)) });
    const steps = buildSteps(r);
    if (!steps.length) return toast('La routine è vuota');
    unlockAudio(); breathCSS();
    run = { r, steps, i: 0, end: 0, paused: false, left: 0, startedAt: Date.now(), groups: {}, done: false, last3: -1 };
    if (NAT && S.settings.notify) NAT.notifyPermission();
    keepAwake(true);
    enterStep(0, true);
    render();
    tick = setInterval(onTick, 200);
  }
  function unlockAudio() { try { if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) {} }
  function keepAwake(on) {
    if (!S.settings.wakeLock) return;
    if (NAT) return NAT.keepAwake(on);
    try { if (on && 'wakeLock' in navigator) navigator.wakeLock.request('screen').then(w => { keepAwake.w = w; }).catch(() => {}); else if (keepAwake.w) { keepAwake.w.release(); keepAwake.w = null; } } catch (e) {}
  }
  /** Ritmo del cerchio del respiro dalle impostazioni (inspira / espira). */
  function breathCSS() {
    const i = Math.max(1, +S.settings.breathIn || 3), o = Math.max(1, +S.settings.breathOut || 3), pc = Math.round(i / (i + o) * 100);
    let el = document.getElementById('brkf');
    if (!el) { el = document.createElement('style'); el.id = 'brkf'; document.head.appendChild(el); }
    el.textContent = `@keyframes respiro2{0%,100%{transform:scale(.62)}${pc}%{transform:scale(1)}}.timer .breath.on{animation:respiro2 ${i + o}s ease-in-out infinite}`;
  }
  function cueFor(kind) {
    if (kind === 'contract') { vib([120, 80, 120, 80, 120]); beep([660, 660, 660], 0.09); }
    else if (kind === 'antag') { vib([150, 90, 150]); beep([550, 770], 0.1); }
    else if (kind === 'deep') { vib([70]); beep([740], 0.07, 0.14); }
    else if (kind === 'relax') { vib([450]); beep([440], 0.35, 0.25); }
    else if (kind === 'prep') { vib([60, 60, 60]); beep([520, 780], 0.12, 0.25); }
    else if (kind === 'rest') { vib([200]); beep([520], 0.2, 0.25); }
    else { vib([220]); beep([880], 0.18); }
  }
  function enterStep(i, silent) {
    run.i = i; run.last3 = -1; run.lastDeep = 0;
    const s = run.steps[i];
    run.end = Date.now() + s.sec * 1000; run.paused = false;
    if (!silent) cueFor(s.kind);
    scheduleNotice();
  }
  function scheduleNotice() {
    if (!NAT) return;
    const s = run && run.steps[run.i], n = run && run.steps[run.i + 1];
    if (!s || run.paused) return NAT.setRest(null);
    NAT.setRest({ end: run.end, title: n ? n.ph : 'Routine finita', label: n ? itName(run.r.items[n.item]) : run.r.name, enabled: !!S.settings.notify });
  }
  function addGroupTime(s, secs) {
    if (!(s.kind === 'hold' || s.kind === 'contract' || s.kind === 'relax' || s.kind === 'antag' || s.kind === 'mob')) return;
    const e = ex(s.exId); if (!e) return;
    run.groups[e.group] = (run.groups[e.group] || 0) + secs;
  }
  function onTick() {
    if (!run || run.paused || run.done) return;
    const left = (run.end - Date.now()) / 1000;
    const s = run.steps[run.i];
    const every = +S.settings.deepenEvery || 0;
    if (every > 0 && s.unit === 'resp' && s.kind === 'hold') {
      const bs = breathSec(), done = Math.floor((s.sec - left) / bs);
      if (done > 0 && done % every === 0 && done !== run.lastDeep && left > bs * 0.8) { run.lastDeep = done; if (!(NAT && NAT.isBackground())) cueFor('deep'); }
    }
    if (left <= 3.05 && left > 0 && s.kind !== 'contract' && s.kind !== 'antag') {
      const k = Math.ceil(left);
      if (k !== run.last3 && k <= 3) { run.last3 = k; if (!(NAT && NAT.isBackground())) beep([1000], 0.05, 0.12); }
    }
    if (left <= 0) {
      addGroupTime(s, s.sec);
      if (run.i + 1 >= run.steps.length) return finish();
      if (NAT && NAT.isBackground()) { run.i++; run.end = run.end + run.steps[run.i].sec * 1000; run.last3 = -1; scheduleNotice(); }
      else enterStep(run.i + 1);
    }
    paintSession();
  }
  function itemSegs() {
    const n = run.r.items.length, cur = run.steps[run.i].item;
    return `<div class="segs" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${run.r.items.map((_, k) => `<span class="${k < cur ? 'done' : k === cur ? 'cur' : ''}"></span>`).join('')}</div>`;
  }
  function viewSession() {
    if (run.done) return viewDone();
    return `<div class="sess" id="sess">${itemSegs()}
      <div class="top"><span id="sCount"></span><button data-act="stopAsk" aria-label="Interrompi">${ICON.x}</button></div>
      <div class="left"><h2 id="sTitle"></h2><div class="snote" id="sNote" data-act="toggleSNote" role="button" aria-label="Mostra tutta l’indicazione" hidden></div><div class="meta"><span class="side" id="sSide"></span><span class="sets" id="sSets"></span></div>
        <div class="anim-slot" id="sAnim">Animazione della posizione</div><div id="sViews"></div></div>
      <div class="right">
        <div class="timer" id="sTimer"><svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="144" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="10"/><circle id="sArc" cx="150" cy="150" r="144" fill="none" stroke="#F0735A" stroke-linecap="round" stroke-width="10" stroke-dasharray="905" stroke-dashoffset="905" transform="rotate(-90 150 150)"/></svg>
          <div class="breath" id="sBreath"></div><div class="num"><b id="sNum">–</b><span id="sOf"></span></div></div>
        <div class="phase"><div class="ph" id="sPh"></div><div class="cue" id="sCue"></div></div>
        <div class="ctrls"><button data-act="sPrev" aria-label="Indietro">${ICON.prev.replace('currentColor', '#EFEBE3')}</button><button class="main" data-act="sPause" id="sPauseBtn" aria-label="Pausa">${ICON.pause}</button><button data-act="sNext" aria-label="Avanti">${ICON.next.replace('currentColor', '#EFEBE3')}</button></div>
      </div>
      <div class="next" id="sNext"></div></div>`;
  }
  function paintSession(full) {
    if (!run || run.done) return;
    const s = run.steps[run.i], e = ex(s.exId), it = run.r.items[s.item];
    const left = run.paused ? run.left : Math.max(0, (run.end - Date.now()) / 1000);
    if (full || paintSession.i !== run.i || paintSession.p !== run.paused) {
      paintSession.i = run.i; paintSession.p = run.paused;
      if (!$('#sess')) { $('#main').innerHTML = viewSession(); }
      const segs = $('#sess .segs'); if (segs) segs.outerHTML = itemSegs();
      $('#sCount').textContent = (s.item + 1) + ' di ' + run.r.items.length + ' · ' + run.r.name;
      $('#sTitle').textContent = it ? itName(it) : (e ? e.name : '');
      const sn = $('#sNote'); if (sn) { sn.textContent = (it && it.note) || ''; sn.hidden = !(it && it.note); }
      const sa = $('#sAnim');
      if (sa && sa.dataset.cur !== s.exId) { sa.dataset.cur = s.exId; sa.dataset.anim = s.exId; sa.removeAttribute('data-mounted'); sa.classList.remove('has-anim'); sa.textContent = 'Animazione della posizione'; mountAnims(sa.parentNode); const sv = $('#sViews'); if (sv) sv.innerHTML = viewChips(s.exId); }
      if (sa) sa.classList.toggle('mirror', s.side === 2);
      $('#sSide').innerHTML = s.side === 1 ? ICON.half + 'Lato sinistro' : s.side === 2 ? ICON.halfR + 'Lato destro' : '';
      $('#sSets').innerHTML = (s.sets > 1 ? 'Serie ' : '') + (s.sets > 1 ? Array.from({ length: s.sets }, (_, k) => `<i class="${k + 1 < s.set ? 'done' : k + 1 === s.set ? 'cur' : ''}"></i>`).join('') : '');
      const T = $('#sTimer'); T.className = 'timer ' + s.kind;
      const br = $('#sBreath');
      if (paintSession.br !== run.i) { paintSession.br = run.i; br.classList.remove('on'); void br.offsetWidth; }
      br.classList.toggle('on', S.settings.breath && s.kind === 'hold' && !run.paused);
      $('#sPh').textContent = run.paused ? 'In pausa' : s.ph; $('#sPh').className = 'ph ' + s.kind;
      $('#sCue').textContent = s.cue || '';
      $('#sOf').textContent = s.unit === 'resp' ? 'di ' + s.n + (s.n === 1 ? ' respiro' : ' respiri') : s.unit === 'rep' ? 'di ' + s.n + ' ripetizioni' : s.kind === 'prep' || s.kind === 'rest' ? 'secondi' : 'di ' + s.sec + ' secondi';
      $('#sPauseBtn').innerHTML = run.paused ? ICON.resume : ICON.pause;
      $('#sPauseBtn').setAttribute('aria-label', run.paused ? 'Riprendi' : 'Pausa');
      const n = run.steps.slice(run.i + 1).find(x => x.item !== s.item);
      $('#sNext').innerHTML = n ? `<span class="lbl">Poi</span><span>${esc(itName(run.r.items[n.item]))}</span>` : '<span class="lbl">Ultima posizione</span><span></span>';
    }
    $('#sNum').textContent = s.unit === 'resp' ? Math.min(s.n, Math.ceil(left / breathSec())) : s.unit === 'rep' ? Math.min(s.n, Math.ceil(left / (s.rs || repSec()))) : Math.ceil(left);
    const a = $('#sArc'); if (a) a.setAttribute('stroke-dashoffset', String(905 * (left / s.sec)));
  }
  function goStep(d) {
    if (!run) return;
    if (d > 0 && !run.paused) { const cur = run.steps[run.i]; addGroupTime(cur, Math.max(0, cur.sec - Math.max(0, (run.end - Date.now()) / 1000))); }
    const j = Math.max(0, Math.min(run.steps.length - 1, run.i + d));
    if (d > 0 && run.i === run.steps.length - 1) return finish();
    enterStep(j); paintSession(true);
  }
  function togglePause() {
    if (!run) return;
    if (run.paused) { run.end = Date.now() + run.left * 1000; run.paused = false; }
    else { run.left = Math.max(0, (run.end - Date.now()) / 1000); run.paused = true; }
    scheduleNotice(); paintSession(true);
  }
  async function stopAsk() {
    if (!run) return;
    const elapsed = (Date.now() - run.startedAt) / 1000;
    const ok = await confirmBox(elapsed > 60 ? 'Interrompere la routine? Il tempo fatto finora viene salvato.' : 'Interrompere la routine?', 'Interrompi');
    if (!ok) return;
    if (elapsed > 60) finish(true); else endRun();
  }
  function endRun() {
    clearInterval(tick); tick = null; if (NAT) NAT.setRest(null); keepAwake(false);
    run = null; render(); window.scrollTo(0, 0);
  }
  function finish(partial) {
    const dur = Math.round((Date.now() - run.startedAt) / 1000);
    const hold = Object.values(run.groups).reduce((a, b) => a + b, 0);
    S.sessions.push({ id: D.uid(), date: todayISO(), routineId: run.r.id, routineName: run.r.name, durationSec: dur, holdSec: hold, groups: run.groups, partial: !!partial });
    save(true); autoBackup(true);
    run.done = true; run.dur = dur; run.hold = hold; run.partial = !!partial;
    clearInterval(tick); tick = null; if (NAT) NAT.setRest(null); keepAwake(false);
    vib([200, 100, 200, 100, 400]); beep([660, 880, 1100], 0.16);
    render();
  }
  function viewDone() {
    const gs = Object.entries(run.groups).sort((a, b) => b[1] - a[1]);
    return `<div class="sess"><div class="sess-done"><div class="row" style="justify-content:center;gap:10px"><span class="shp cerchio"></span><span class="shp quadrato"></span><span class="shp triangolo"></span></div>
      <h2 style="margin-top:20px">${run.partial ? 'Routine interrotta' : 'Routine finita'}</h2><div class="big">${mmss(run.dur)}</div><div class="small" style="color:var(--muted-d)">durata · ${mmss(run.hold)} in allungamento</div></div>
      <div style="margin-top:26px">${gs.map(([g, v]) => `<div class="between" style="padding:9px 0;border-bottom:1px solid var(--ink3)"><span>${esc(GNAME[g] || g)}</span><span style="font-variant-numeric:tabular-nums">${mmss(v)}</span></div>`).join('')}</div>
      ${!run.partial && laddersIn([run.r]).length ? `<div class="ocard lads done"><div class="oh"><b>Com’è andata la prova?</b><span>facoltativo</span></div>${laddersIn([run.r]).map(L => ladCard(L, true)).join('')}</div>` : ''}
      <button class="btn block" style="margin-top:auto;background:var(--paper);color:var(--ink);border-color:var(--paper)" data-act="closeRun">Chiudi</button></div>`;
  }

  // ---------------------------------------------------------------- libreria e omino
  const P = '999px', O = '50%';
  const TH = '48% 52% 40% 44% / 30% 30% 70% 70%', TH2 = '52% 48% 44% 40% / 30% 30% 70% 70%';
  const LIMBS = [{ x: 18, y: 118, w: 14, h: 42, rot: 10 }, { x: 118, y: 118, w: 14, h: 42, rot: -10 }, { x: 13, y: 157, w: 15, h: 15, r: O }, { x: 122, y: 157, w: 15, h: 15, r: O }, { x: 46, y: 284, w: 22, h: 11 }, { x: 82, y: 284, w: 22, h: 11 }];
  const FRONT = [
    { x: 56, y: 0, w: 38, h: 42, r: O }, { g: 'collo', x: 66, y: 38, w: 18, h: 14, r: '7px' },
    { g: 'braccia', x: 23, y: 72, w: 16, h: 46, rot: 8 }, { g: 'braccia', x: 111, y: 72, w: 16, h: 46, rot: -8 }, ...LIMBS,
    { x: 51, y: 222, w: 17, h: 64 }, { x: 82, y: 222, w: 17, h: 64 },
    { g: 'quadricipiti', x: 46, y: 142, w: 27, h: 80, rot: 4, r: TH }, { g: 'quadricipiti', x: 77, y: 142, w: 27, h: 80, rot: -4, r: TH2 },
    { g: 'adduttori', x: 62, y: 148, w: 11, h: 40, rot: 8, r: '40% 60% 50% 50% / 30% 30% 70% 70%' }, { g: 'adduttori', x: 77, y: 148, w: 11, h: 40, rot: -8, r: '60% 40% 50% 50% / 30% 30% 70% 70%' },
    { g: 'addome', x: 57, y: 80, w: 36, h: 48, r: '16px' },
    { g: 'anca', x: 49, y: 120, w: 16, h: 26, rot: -32 }, { g: 'anca', x: 85, y: 120, w: 16, h: 26, rot: 32 },
    { g: 'petto', x: 50, y: 50, w: 26, h: 30, r: '14px 6px 14px 16px' }, { g: 'petto', x: 74, y: 50, w: 26, h: 30, r: '6px 14px 16px 14px' },
    { g: 'spalle', x: 26, y: 46, w: 30, h: 28, r: O }, { g: 'spalle', x: 94, y: 46, w: 30, h: 28, r: O }
  ];
  const BACK = [
    { x: 56, y: 0, w: 38, h: 42, r: O }, { g: 'collo', x: 66, y: 38, w: 18, h: 14, r: '7px' },
    { g: 'braccia', x: 23, y: 72, w: 16, h: 46, rot: 8 }, { g: 'braccia', x: 111, y: 72, w: 16, h: 46, rot: -8 }, ...LIMBS,
    { x: 53, y: 262, w: 14, h: 26 }, { x: 83, y: 262, w: 14, h: 26 },
    { g: 'polpacci', x: 50, y: 220, w: 20, h: 54, r: O }, { g: 'polpacci', x: 80, y: 220, w: 20, h: 54, r: O },
    { g: 'femorali', x: 46, y: 150, w: 27, h: 72, rot: 4, r: TH }, { g: 'femorali', x: 77, y: 150, w: 27, h: 72, rot: -4, r: TH2 },
    { g: 'glutei', x: 49, y: 122, w: 28, h: 32, r: O }, { g: 'glutei', x: 73, y: 122, w: 28, h: 32, r: O },
    { g: 'lombari', x: 59, y: 100, w: 32, h: 24, r: '11px' },
    { g: 'dorsali', x: 50, y: 50, w: 25, h: 54, rot: 9 }, { g: 'dorsali', x: 75, y: 50, w: 25, h: 54, rot: -9 },
    { g: 'spalle', x: 26, y: 46, w: 30, h: 28, r: O }, { g: 'spalle', x: 94, y: 46, w: 30, h: 28, r: O }
  ];
  const LAYERS = [[9, '#F4A12A'], [6, '#5A3D2B'], [3, '#74C2AC']];
  function figure(parts, label) {
    const st = p => `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;border-radius:${p.r || P};transform:rotate(${p.rot || 0}deg)`;
    const shadow = LAYERS.map(([d, c]) => parts.map(p => `<span aria-hidden="true" style="${st(Object.assign({}, p, { x: p.x + d, y: p.y + d }))};background:${c}"></span>`).join('')).join('');
    const top = parts.map(p => p.g
      ? `<button class="mus ${p.g === ui.group ? 'on' : ''}" data-act="pickGroup" data-g="${p.g}" aria-label="${esc(GNAME[p.g])}" style="${st(p)}"></button>`
      : `<span class="pl" aria-hidden="true" style="${st(p)}"></span>`).join('');
    return `<div class="fig"><div class="body">${shadow}${top}</div><span class="tag">${label}</span></div>`;
  }
  /** Sagoma femminile: spalle più strette, vita segnata, fianchi e glutei più ampi, chignon. */
  function femalize(parts) {
    const out = parts.map(p => Object.assign({}, p));
    out.forEach(p => {
      if (p.g === 'spalle') { p.w = 25; p.h = 25; p.x = p.x < 75 ? 32 : 93; p.y = 48; }
      if (p.g === 'braccia') { p.x = p.x < 75 ? 27 : 107; p.w = 14; }
      if (!p.g && p.y >= 118 && p.y < 160 && p.w < 20) { p.x = p.x < 75 ? p.x + 5 : p.x - 5; }
      if (p.g === 'addome') { p.x = 59; p.w = 32; }
      if (p.g === 'dorsali') { p.w = 22; p.x = p.x < 75 ? 53 : 75; }
      if (p.g === 'glutei') { p.w = 32; p.h = 34; p.x = p.x < 60 ? 44 : 74; }
      if (p.g === 'quadricipiti' || p.g === 'femorali') { p.w = 29; p.x = p.x < 75 ? 44 : 77; }
      if (p.g === 'anca') { p.x = p.x < 75 ? 45 : 89; }
    });
    out.unshift({ x: 68, y: -8, w: 16, h: 16, r: '50%' });
    return out;
  }
  function exOfGroup(g) { return Object.values(S.exercises).filter(e => e.group === g || (e.groups2 || []).includes(g)).sort((a, b) => (b.group === g) - (a.group === g) || a.name.localeCompare(b.name, 'it')); }
  function viewLib() {
    const xs = exOfGroup(ui.group);
    const wide = window.innerWidth >= 760;
    if (wide && (!ui.ex || !xs.find(e => e.id === ui.ex))) ui.ex = xs[0] ? xs[0].id : null;
    return `<div class="wrap"><div class="two lib"><div class="stick">
        <div class="between"><span class="small muted">Tocca un muscolo per vedere i suoi esercizi</span></div>
        <div class="mapcard">${figure(S.settings.body === 'f' ? femalize(FRONT) : FRONT, 'DAVANTI')}${figure(S.settings.body === 'f' ? femalize(BACK) : BACK, 'DIETRO')}</div>
      </div><div>
        <div class="ghead"><h2>${esc(GNAME[ui.group])}</h2><span class="small muted">${xs.length === 1 ? '1 esercizio' : xs.length + ' esercizi'}</span></div>
        ${FAM_ORDER.map(k => { const fx = xs.filter(e => famOf(e) === k); if (!fx.length) return '';
          return `<details class="famsec" ${ui.famClosed && ui.famClosed[k] ? '' : 'open'} data-fam="${k}"><summary>${famIcon(k)}<span>${FAM[k].name}</span><span class="small muted">${fx.length}</span></summary>
          ${fx.map(e => `<button class="exrow ${wide && ui.ex === e.id ? 'sel' : ''}" data-act="openEx" data-id="${e.id}">${famIcon(k)}<div><div class="nm">${esc(e.name)}</div><div class="sub">${esc(e.how || '')}${e.group !== ui.group ? ' · anche ' + esc(GNAME[e.group]) : ''}</div></div><span class="small" style="font-variant-numeric:tabular-nums">${exVal(e)}</span></button>`).join('')}</details>`; }).join('') || '<div class="empty">Nessun esercizio per questo gruppo.</div>'}
        <button class="btn block ghost" style="margin-top:16px" data-act="newEx">+ Nuovo esercizio</button>
        ${wide && ui.ex ? `<div style="margin-top:20px">${exSheet(ui.ex, false)}</div>` : ''}
      </div></div></div>`;
  }
  const KIND = { hold: 'tenuta a tempo', breath: 'tenuta a respiri', mob: 'mobilità' };
  function exVal(e) { return e.kind === 'mob' ? e.def.reps + '×' : e.kind === 'breath' ? e.def.reps + ' resp' : e.def.sec + '″'; }
  function exSheet(id, inModal) {
    const e = ex(id); if (!e) return '';
    const p = e.pnf ? normPnf(e.pnf) : null;
    const phs = e.def.phases;
    return `<div class="xsheet"><div class="between"><span class="lab">${esc(GNAME[e.group])} · ${KIND[e.kind] || 'tenuta'}</span>${inModal ? `<button class="xclose" data-act="closeModal" aria-label="Chiudi">${ICON.x}</button>` : ''}</div>
      <h2>${esc(e.name)}</h2>
      <div class="groups-tags"><span class="p">${esc(GNAME[e.group])}</span>${(e.groups2 || []).map(g => `<span>${esc(GNAME[g])}</span>`).join('')}</div>
      <div class="anim-slot light" style="margin-top:16px" data-anim="${e.id}">Animazione della posizione</div>${viewChips(e.id)}
      <div class="params"><div><small>${e.kind === 'mob' ? 'Ripetizioni' : e.kind === 'breath' ? 'Respiri' : 'Tenuta'}</small><b>${exVal(e)}</b></div><div><small>Serie</small><b>${e.def.sets}</b></div><div><small>Lati</small><b>${e.def.sides === 2 ? '2' : '1'}</b></div></div>
      ${phs ? `<div class="sec"><div class="lab">Fasi</div><ol>${phs.map(x => `<li>${esc(x.t === 'pnf' ? (x.label || 'PNF') + ' · PNF' : phaseLine(x))}</li>`).join('')}</ol></div>` : ''}
      <div class="sec"><div class="lab">Descrizione</div><div class="txt ${e.descr ? '' : 'wait'}">${e.descr ? esc(e.descr) : 'In attesa del tuo testo.'}</div></div>
      ${p || e.pnfDescr ? `<div class="sec"><div class="lab">PNF</div>${p ? `<div class="txt">Relax ${p.relax} respiri → contrai ${p.contract}″${p.antag ? ' → contrai l’antagonista ' + p.antag + '″' : ''} → relax ${p.relax} respiri più a fondo, per ${p.cycles} ${p.cycles === 1 ? 'ciclo' : 'cicli'}.</div>` : ''}<div class="txt ${e.pnfDescr ? '' : 'wait'}">${e.pnfDescr ? esc(e.pnfDescr) : 'In attesa del tuo testo sul PNF.'}</div></div>` : ''}
      ${e.cues && e.cues.length ? `<div class="sec"><div class="lab">In breve</div><ol>${e.cues.map(c => `<li>${esc(c)}</li>`).join('')}</ol></div>` : ''}
      <div class="btns"><button class="btn" style="color:var(--paper)" data-act="editEx" data-id="${e.id}">Modifica testi</button><button class="btn red" data-act="addToRoutine" data-id="${e.id}">Aggiungi a routine</button></div></div>`;
  }
  function exEditor(id) {
    const e = id ? ex(id) : { id: '', name: '', group: ui.group, groups2: [], kind: 'hold', def: { sec: 30, sets: 2, sides: 1, reps: null }, how: '', cues: [], descr: '', pnfDescr: '', pnf: null, custom: true };
    const p = e.pnf ? normPnf(e.pnf) : null;
    openModal(`<div class="sheet-head"><h2>${id ? 'Modifica esercizio' : 'Nuovo esercizio'}</h2><button class="xclose" data-act="closeModal" aria-label="Chiudi">${ICON.x}</button></div>
      <input type="hidden" id="xId" value="${esc(e.id)}">
      <label class="f">Nome</label><input type="text" id="xName" value="${esc(e.name)}">
      <div class="grid2"><div><label class="f">Gruppo principale</label><select id="xGroup">${GROUPS.map(g => `<option value="${g.id}" ${g.id === e.group ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></div>
      <div><label class="f">Tipo</label><select id="xKind"><option value="hold" ${e.kind === 'hold' ? 'selected' : ''}>Tenuta a tempo</option><option value="breath" ${e.kind === 'breath' ? 'selected' : ''}>Tenuta a respiri</option><option value="mob" ${e.kind === 'mob' ? 'selected' : ''}>Mobilità a ripetizioni</option></select></div></div>
      <label class="f">Anche questi muscoli</label><div class="chips" id="xG2">${GROUPS.map(g => `<button class="chip ${(e.groups2 || []).includes(g.id) ? 'on' : ''}" data-act="toggleG2" data-g="${g.id}">${esc(g.name)}</button>`).join('')}</div>
      <div class="grid3"><div><label class="f">Secondi, respiri o ripetizioni</label><input type="number" id="xSec" value="${e.kind === 'hold' ? e.def.sec : e.def.reps}"></div><div><label class="f">Serie</label><input type="number" id="xSets" value="${e.def.sets}"></div><div><label class="f">Lati</label><select id="xSides"><option value="1" ${e.def.sides !== 2 ? 'selected' : ''}>uno</option><option value="2" ${e.def.sides === 2 ? 'selected' : ''}>per lato</option></select></div></div>
      <label class="f">Riga breve (sotto il nome)</label><input type="text" id="xHow" value="${esc(e.how)}">
      <label class="f">Descrizione</label><textarea id="xDescr" placeholder="Il tuo testo">${esc(e.descr)}</textarea>
      <label class="tg" style="margin-top:8px"><span>PNF contrai-rilassa<small>Sequenza proposta quando aggiungi l’esercizio a una routine</small></span><input type="checkbox" id="xPnf" ${p ? 'checked' : ''}></label>
      <div class="pnfgrid four">${PNF_F.map(([k, l]) => `<div><small>${l}</small><input type="number" id="xP_${k}" value="${(p || D.PNF_DEFAULT)[k]}"></div>`).join('')}</div>
      <label class="f">Descrizione del PNF</label><textarea id="xPnfDescr" placeholder="Il tuo testo sul PNF">${esc(e.pnfDescr)}</textarea>
      <label class="f">Indicazioni brevi (una per riga, compaiono durante la seduta)</label><textarea id="xCues" style="min-height:100px">${esc((e.cues || []).join('\n'))}</textarea>
      <button class="btn primary block" style="margin-top:18px" data-act="saveEx">Salva</button>
      ${id && !e.custom && e.edited ? '<button class="btn block ghost" style="margin-top:10px" data-act="resetEx">Ripristina la versione dell’app</button>' : ''}
      ${id && e.custom ? '<button class="btn block ghost" style="margin-top:10px;color:var(--red)" data-act="delEx">Elimina esercizio</button>' : ''}`);
  }

  // ---------------------------------------------------------------- progressi
  function viewProg() {
    const now = new Date(), ws = weekDays();
    const weekSec = S.sessions.filter(s => ws.includes(s.date)).reduce((a, s) => a + s.durationSec, 0);
    const d30 = new Date(now); d30.setDate(now.getDate() - 29); const from = isoOf(d30);
    const last30 = S.sessions.filter(s => s.date >= from);
    const g30 = {}; last30.forEach(s => Object.entries(s.groups || {}).forEach(([g, v]) => { g30[g] = (g30[g] || 0) + v; }));
    const gmax = Math.max(1, ...Object.values(g30));
    // calendario: 5 settimane fino a questa
    const mon = new Date(ws[0]); mon.setDate(mon.getDate() - 28);
    const cells = Array.from({ length: 35 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return isoOf(d); });
    const today = todayISO();
    let streak = 0; { const d = new Date(); if (!doneOn(isoOf(d))) d.setDate(d.getDate() - 1); while (doneOn(isoOf(d))) { streak++; d.setDate(d.getDate() - 1); } }
    return `<div class="wrap"><h1 style="font-size:28px">Progressi</h1>
      <div class="two"><div>
      <div class="stats"><div><b>${Math.round(weekSec / 60)}</b><small>minuti questa settimana</small></div><div><b>${last30.length}</b><small>sedute in 30 giorni</small></div><div><b>${streak}</b><small>giorni di fila</small></div></div>
      <div class="lab" style="margin-top:24px">Ultime cinque settimane</div>
      <div class="weekl" style="margin-top:10px">${['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div>
      <div class="cal">${cells.map(d => `<div class="${doneOn(d) ? 'done' : ''} ${d === today ? 'today' : ''} ${d > today ? 'out' : ''}" title="${d}"></div>`).join('')}</div>
      <div class="lab" style="margin-top:26px">Tempo in allungamento · 30 giorni</div>
      <div style="margin-top:8px">${GROUPS.map(g => `<div class="gbar"><span>${esc(g.name)}</span><span class="tr"><i style="width:${(g30[g.id] || 0) / gmax * 100}%"></i></span><span class="v">${g30[g.id] ? mmss(g30[g.id]) : '–'}</span></div>`).join('')}</div>
      </div><div>
      <div class="lab" style="margin-top:24px">Ultime sedute</div>
      ${S.sessions.slice(-8).reverse().map(x => `<div class="lastses"><span>${esc(x.routineName || '')}</span><span class="small muted">${x.date.slice(8)}/${x.date.slice(5, 7)} · ${Math.round(x.durationSec / 60)} min</span></div>`).join('') || '<div class="empty">Ancora nessuna seduta.</div>'}
      </div></div></div>`;
  }
  function testRow(t) {
    const log = (S.tests.log[t.id] || []).slice().sort((a, b) => a.date < b.date ? -1 : 1);
    const last = log[log.length - 1], first = log[0];
    let delta = '';
    if (last && first && log.length > 1) {
      const d = last.value - first.value, good = t.better === 'down' ? d < 0 : d > 0;
      delta = `<span class="d ${d === 0 ? '' : good ? 'up' : 'down'}">${d > 0 ? '+' : ''}${fmtN(d, 1)} ${esc(t.unit)} dal ${last.date !== first.date ? first.date.slice(8) + '/' + first.date.slice(5, 7) : ''}</span>`;
    }
    return `<div class="test"><div class="between"><div><div class="nm">${esc(t.name)}</div><div class="small muted" style="margin-top:2px">${esc(t.how || '')}</div></div></div>
      <div class="between" style="margin-top:8px"><div><span class="val">${last ? fmtN(last.value, 1) : '–'}</span> <span class="small muted">${esc(t.unit)}</span><div>${delta}</div></div>${spark(log, t)}
      <button class="btn small" data-act="addMeasure" data-id="${t.id}">Misura</button></div></div>`;
  }
  function spark(log, t) {
    if (log.length < 2) return '<span class="spark"></span>';
    const vs = log.map(l => l.value), mn = Math.min(...vs), mx = Math.max(...vs), sp = mx - mn || 1;
    const pts = vs.map((v, i) => `${(i / (vs.length - 1) * 116 + 2).toFixed(1)},${(34 - (v - mn) / sp * 30).toFixed(1)}`).join(' ');
    const lastPt = pts.split(' ').pop().split(',');
    return `<svg class="spark" viewBox="0 0 120 36" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="#262624" stroke-width="1.6"/><circle cx="${lastPt[0]}" cy="${lastPt[1]}" r="3.5" fill="#C8553D"/></svg>`;
  }

  // ---------------------------------------------------------------- teoria
  function viewTheory() {
    if (ui.theory) {
      const p = S.theory.find(x => x.id === ui.theory);
      if (p) return `<div class="wrap" style="max-width:760px"><button class="btn small ghost" data-act="theoryBack">← Teoria</button>
        <h1 style="font-size:32px;margin-top:20px">${esc(p.title)}</h1>
        <div class="tbody ${p.body ? '' : 'wait'}">${p.body ? esc(p.body) : 'Pagina in attesa del tuo testo. Mandamelo in chat (anche come foto) oppure scrivilo con “Modifica”.'}</div>
        <div class="row" style="margin-top:26px;gap:10px"><button class="btn ghost" data-act="editTheory" data-id="${p.id}">Modifica</button>${p.edited && D.THEORY.some(t => t.id === p.id) ? `<button class="btn ghost" data-act="resetTheory" data-id="${p.id}">Ripristina il testo dell’app</button>` : ''}</div></div>`;
    }
    return `<div class="wrap"><h1 style="font-size:28px">Teoria</h1><p class="muted" style="margin-top:6px">Spiegazioni e principi. Le schede dei singoli esercizi sono nella Libreria.</p>
      <div style="margin-top:14px">${S.theory.map((p, i) => `<button class="tpage" data-act="openTheory" data-id="${p.id}"><span class="k">${pad(i + 1)}</span><span class="nm">${esc(p.title)}</span><span class="small muted">${p.body ? '' : 'da scrivere'}</span></button>`).join('')}</div>
      <button class="btn block ghost" style="margin-top:16px" data-act="newTheory">+ Nuova pagina</button></div>`;
  }

  // ---------------------------------------------------------------- altro
  function tgl(k, label, sub) { return `<label class="tg"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" data-setting="${k}" ${S.settings[k] ? 'checked' : ''}></label>`; }
  function viewMore() {
    const st = S.settings;
    return `<div class="wrap" style="max-width:720px"><h1 style="font-size:28px">Altro</h1>
      <div class="lab" style="margin-top:22px">Profilo</div>
      <label class="f">Nome</label><input type="text" data-setting-text="name" value="${esc(st.name)}">
      <label class="f">Sagoma dell’omino</label><select data-setting-sel="body"><option value="m" ${st.body !== 'f' ? 'selected' : ''}>Uomo</option><option value="f" ${st.body === 'f' ? 'selected' : ''}>Donna</option></select>
      <div class="lab" style="margin-top:26px">Seduta</div>
      <div class="grid3"><div><label class="f">Preparazione (s)</label><input type="number" data-setting-num="prep" value="${st.prep}"></div><div><label class="f">Cambio lato (s)</label><input type="number" data-setting-num="switchSec" value="${st.switchSec}"></div><div><label class="f">Pausa tra serie (s)</label><input type="number" data-setting-num="setRest" value="${st.setRest}"></div></div>
      ${tgl('sound', 'Suoni', 'Segnale a ogni cambio di fase e negli ultimi 3 secondi')}
      ${tgl('vibrate', 'Vibrazione', 'Tre colpi brevi = contrai, due = antagonista, uno lungo = rilascia, uno breve = più a fondo')}
      <div class="grid2"><div><label class="f">Inspira (s)</label><input type="number" data-setting-num="breathIn" value="${st.breathIn}"></div><div><label class="f">Espira (s)</label><input type="number" data-setting-num="breathOut" value="${st.breathOut}"></div></div>
      <div class="grid2"><div><label class="f">Più a fondo ogni (resp)</label><input type="number" data-setting-num="deepenEvery" value="${st.deepenEvery}"></div><div><label class="f">Secondi per ripetizione</label><input type="number" data-setting-num="repSec" value="${st.repSec}"></div></div>
      ${tgl('breath', 'Cerchio del respiro', 'Dà il ritmo dei respiri: si allarga mentre inspiri e si stringe mentre espiri')}
      ${tgl('wakeLock', 'Schermo sempre acceso durante la seduta')}
      ${NAT ? tgl('notify', 'Avviso a schermo spento', 'Notifica al cambio di fase se blocchi il telefono') : ''}
      <div class="grid2" style="margin-top:12px"><button class="btn small" data-act="testSignal">Prova segnali</button>${NAT ? '<button class="btn small" data-act="testNotify">Prova notifica</button>' : ''}</div>
      <div class="lab" style="margin-top:26px">Programma</div>
      ${(S.programs || []).length ? `<label class="f">Programma attivo</label><select data-act-sel="activeProgram"><option value="">Nessuno: solo routine</option>${S.programs.map(p => `<option value="${p.id}" ${p.id === S.activeProgram ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
        ${progState() ? (() => { const ps = progState(); return `<label class="f">Data di inizio</label><input type="date" data-prog-start="${ps.p.id}" value="${esc(ps.p.start)}">
          <div class="small muted" style="margin-top:8px">${ps.p.blocks.map((b, k) => `${k === ps.b ? '<b>' : ''}${esc(b.name || 'Blocco ' + (k + 1))} · ${b.weeks} settimane${k === ps.b ? '</b>' : ''}`).join('<br>')}</div>
          <p class="small muted">Per ripetere o saltare un blocco sposta la data di inizio.</p>`; })() : ''}` : '<p class="small muted">Nessun programma. Importa il file del programma che ti è stato mandato.</p>'}
      <button class="btn block" style="margin-top:10px" data-act="importPack">Importa programma da file</button>
      <label class="f">Programma online (link privato)</label>
      ${st.packUrl ? `<div class="card small" style="margin-top:6px"><b>Collegato</b>${st.packVersion ? ' · versione ' + esc(String(st.packVersion)) : ''}${st.packCheckedAt ? '<br><span class="muted">Ultimo controllo: ' + esc(new Date(st.packCheckedAt).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '</span>' : ''}${packPending() ? '<br><b style="color:var(--red)">Nuova versione ' + esc(String(packPending().version)) + ' disponibile</b>' : ''}</div>
      <div class="grid2" style="margin-top:10px">${packPending() ? '<button class="btn small red" data-act="applyPackNew">Applica</button>' : '<button class="btn small" data-act="checkPackNow">Controlla ora</button>'}<button class="btn small ghost" data-act="unlinkPack">Scollega</button></div>`
      : `<input type="url" id="packUrl" placeholder="Incolla il link del gist" autocomplete="off"><button class="btn block" style="margin-top:10px" data-act="linkPack">Collega</button>
      <p class="small muted">L’app controlla da sola se il programma cambia e ti avvisa nella home. Il link resta solo su questo dispositivo.</p>`}
      <div class="lab" style="margin-top:26px">Dati</div>
      <div class="stack" style="margin-top:10px"><button class="btn block" data-act="exportBackup">Esporta backup</button><button class="btn block" data-act="importBackup">Ripristina backup</button></div>
      <p class="small muted">${NAT ? 'Backup automatico a fine seduta e una volta a settimana in Documenti/Stretching (gli ultimi 8). ' : ''}Per passare i dati tra telefono e tablet: esporta il backup su uno e ripristinalo sull’altro.</p>
      ${NAT ? (() => { const u = upd(), notes = u ? updNotes(u, 6) : []; return `<div class="lab" style="margin-top:26px">Versione</div><div class="stack" style="margin-top:10px"><p class="small muted" style="margin:0">Installata: ${esc(VERSION)}</p>${u ? `<p style="margin:0"><b>Disponibile la versione ${esc(u.version)}</b>. L’app la scarica e apre l’installazione di Android: conferma “Aggiorna”, i dati restano.</p>${notes.length ? `<ul class="updnotes">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}<button class="btn red block" data-act="doUpdate" data-upd-btn ${dlBusy ? 'disabled' : ''}>${dlBusy ? updProgressTxt() : 'Aggiorna'}</button><button class="btn small ghost block" data-act="openUpdate">Problemi? Scarica dal browser</button>` : ''}<button class="btn small block" data-act="checkUpdate">Controlla aggiornamenti</button></div>`; })() : ''}
      <div class="lab" style="margin-top:26px">Ricomincia</div>
      <button class="btn block ghost" style="margin-top:10px;color:var(--red)" data-act="resetAll">Cancella tutto</button>
      <p class="small muted" style="text-align:center;margin-top:26px">Stretching ${VERSION}${NAT ? ' · app Android' : ''}</p></div>`;
  }

  // ---------------------------------------------------------------- backup
  function exportData() { return Object.assign({}, S, { exportedAt: new Date().toISOString(), app: 'stretching', version: VERSION }); }
  function download(name, text) {
    if (NAT) { NAT.shareFile(name, text).catch(e => toast('Esportazione non riuscita: ' + (e && e.message || e), 3500)); return; }
    const blob = new Blob([text], { type: 'application/json' });
    const file = new File([blob], name, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) { navigator.share({ files: [file], title: name }).catch(() => dl()); } else dl();
    function dl() { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  }
  function pickFile(accept) { return new Promise(res => { const i = $('#fileInput'); i.value = ''; i.accept = accept || ''; i.onchange = () => res(i.files[0] || null); i.click(); }); }
  /** Pacchetto privato (programma, routine, eventuali esercizi e testi): si unisce ai dati senza toccare le modifiche a mano. */
  function applyPack(d) {
    for (const id in (d.exercises || {})) {
      const cur = S.exercises[id], nx = d.exercises[id];
      if (!cur) S.exercises[id] = Object.assign({ custom: true }, nx);
      else for (const k in nx) if (!isEdited(cur, k)) cur[k] = nx[k];
    }
    (d.routines || []).forEach(r => { const i = S.routines.findIndex(x => x.id === r.id); if (i >= 0) S.routines[i] = r; else S.routines.push(r); });
    (d.programs || []).forEach(p => {
      const i = S.programs.findIndex(x => x.id === p.id);
      if (i >= 0) {
        const was = S.programs[i]; p.start = was.start || p.start;
        if (p.replace) {
          // il programma nuovo prende il posto del vecchio: restano le routine facoltative (palestra), spariscono le altre
          const find = id => S.routines.find(r => r.id === id), now = new Set();
          p.blocks.forEach((B, k) => { const ob = (was.blocks || [])[k];
            ((ob && ob.routines) || []).forEach(id => { const r = find(id); if (r && r.extra && !B.routines.includes(id)) B.routines.push(id); }); });
          S.programs[i] = p; S.programs.forEach(x => (x.blocks || []).forEach(B => (B.routines || []).forEach(id => now.add(id))));
          const old = new Set(); (was.blocks || []).forEach(B => (B.routines || []).forEach(id => old.add(id)));
          S.routines = S.routines.filter(r => !old.has(r.id) || now.has(r.id) || r.extra);
        } else S.programs[i] = p;
      } else S.programs.push(Object.assign({ start: todayISO() }, p, { start: p.start || todayISO() }));
    });
    if (d.activeProgram && !(S.programs || []).some(p => p.id === S.activeProgram)) S.activeProgram = d.activeProgram;
    if (d.version != null && (d.version || 0) >= (S.settings.packVersion || 0)) { S.settings.packVersion = d.version; if (S.settings.packNew && (S.settings.packNew.version || 0) <= d.version) delete S.settings.packNew; }
    (d.theory || []).forEach(t => { const cur = S.theory.find(x => x.id === t.id); if (!cur) S.theory.push(t); else if (!cur.edited) Object.assign(cur, t); });
    migrate();
  }
  async function importPack(d0) {
    let d = d0;
    if (!d) { const f = await pickFile('application/json,.json'); if (!f) return; try { d = JSON.parse(await f.text()); } catch (e) { return toast('Impossibile leggere il file', 3000); } }
    if (d.app !== 'stretching-pack') return toast('Non è un file di programma di Stretching', 3000);
    const n = (d.programs || []).map(p => p.name).join(', ') || (d.routines || []).length + ' routine';
    if (!(await confirmBox('Importare “' + n + '”? Le routine del programma vengono aggiunte o aggiornate; le tue modifiche agli esercizi restano.', 'Importa'))) return;
    if (!S) { S = D.emptyState(''); migrate(); }
    applyPack(d); save(true); ui.tab = 'home'; ui.routine = null; start(); toast('Programma importato');
  }
  async function importBackup() {
    const f = await pickFile('application/json,.json'); if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (d.app === 'stretching-pack') return importPack(d);
      if (d.app !== 'stretching' || !d.exercises || !d.routines) throw new Error('non è un backup di Stretching');
      delete d.exportedAt; delete d.app; delete d.version;
      if (S && !(await confirmBox('Il backup sostituisce tutti i dati attuali. Continuare?', 'Ripristina'))) return;
      S = d; migrate(); save(true); ui.tab = 'home'; start(); toast('Backup ripristinato');
    } catch (e) { toast('Impossibile leggere il file: ' + e.message, 3500); }
  }

  // ---------------------------------------------------------------- modale
  let confirmRes = null;
  function openModal(html, dark) {
    $('#modalInner').innerHTML = html;
    $('#modal .sheet').classList.toggle('dark', !!dark);
    $('#modal').classList.add('show'); $('#modal .sheet').scrollTop = 0;
  }
  function closeModal() { $('#modal').classList.remove('show'); $('#modalInner').innerHTML = ''; }
  function confirmBox(text, ok) {
    return new Promise(res => { confirmRes = res; openModal(`<p style="font-size:17px">${esc(text)}</p><div class="grid2" style="margin-top:16px"><button class="btn" data-act="confirmNo">Annulla</button><button class="btn primary" data-act="confirmYes">${esc(ok || 'OK')}</button></div>`); });
  }
  function promptBox(title, fields, onOk) {
    promptBox.cb = onOk;
    openModal(`<div class="sheet-head"><h2>${esc(title)}</h2><button class="xclose" data-act="closeModal" aria-label="Chiudi">${ICON.x}</button></div>
      ${fields.map(f => `<label class="f">${esc(f.label)}</label>${f.area ? `<textarea id="pf_${f.k}" style="min-height:${f.h || 140}px">${esc(f.v || '')}</textarea>` : `<input type="${f.type || 'text'}" ${f.type === 'number' ? 'inputmode="decimal" step="any"' : ''} id="pf_${f.k}" value="${esc(f.v == null ? '' : f.v)}">`}`).join('')}
      <button class="btn primary block" style="margin-top:18px" data-act="promptOk">Salva</button>`);
    setTimeout(() => { const i = $('#modalInner input, #modalInner textarea'); if (i && !fields[0].area) i.focus(); }, 50);
  }

  // ---------------------------------------------------------------- azioni
  const A = {
    tab(el) { ui.tab = el.dataset.tab; ui.routine = null; ui.editing = null; ui.theory = null; renderNav(); render(); window.scrollTo(0, 0); },
    ladTest(el) {
      const id = el.dataset.id, st = ladState(id), ok = el.dataset.ok === '1', d = todayISO();
      st.tests = st.tests.filter(t => t.date !== d); st.tests.push({ date: d, ok, level: ladLevel(id) });
      (ui.ladOpen = ui.ladOpen || {})[id] = true; save(true); render();
      toast(!ok ? 'Segnato: resta su questo livello' : ladPasses(id) >= 2 && ladder(id).levels[ladLevel(id) + 1] ? 'Due su due: puoi salire' : 'Prova superata');
    },
    async ladMove(el) {
      const id = el.dataset.id, L = ladder(id), n = ladLevel(id), to = n + (+el.dataset.d); if (!L.levels[to]) return;
      const early = to > n && ladPasses(id) < 2;
      if (!(await confirmBox((early ? 'La prova non è ancora superata due volte di fila. ' : '') + (to > n ? 'Passare' : 'Tornare') + ' al livello ' + to + ', “' + L.levels[to].name + '”? Gli esercizi cambiano in tutte le schede.', to > n ? 'Passa' : 'Torna'))) return;
      const st = ladState(id); st.log.push({ date: todayISO(), from: n, to }); st.level = to; st.since = todayISO(); st.tests = [];
      (ui.ladOpen = ui.ladOpen || {})[id] = true; save(true); render(); toast(L.name + ': livello ' + to);
    },
    toggleSNote(el) { el.classList.toggle('open'); },
    schPane(el) { ui.schPane = el.dataset.p; ui.routine = null; ui.editing = null; render(); window.scrollTo(0, 0); },
    setProg(el) { if (S.activeProgram === el.dataset.id) return; S.activeProgram = el.dataset.id; ui.skip = null; save(); render(); },
    openLib() { ui.tab = 'sch'; ui.schPane = 'lib'; ui.routine = null; ui.editing = null; renderNav(); render(); window.scrollTo(0, 0); },
    closeModal() { if (confirmRes) { const r = confirmRes; confirmRes = null; closeModal(); r(false); } else closeModal(); },
    confirmYes() { const r = confirmRes; confirmRes = null; closeModal(); r && r(true); },
    confirmNo() { const r = confirmRes; confirmRes = null; closeModal(); r && r(false); },
    newUser() { S = D.emptyState(''); save(true); start(); },
    importBackup() { importBackup(); },
    importPack() { importPack(); },
    async linkPack() {
      const u = ($('#packUrl') && $('#packUrl').value || '').trim();
      if (!packSource(u)) return toast('Incolla il link del gist', 2500);
      toast('Scarico il programma…', 1500);
      let d; try { d = await fetchPack(u); } catch (e) { return toast('Non riesco a leggerlo: ' + e.message, 3500); }
      if (!(await confirmBox('Collegare e importare “' + packName(d) + '”' + (d.version ? ' (versione ' + d.version + ')' : '') + '? Le routine del programma vengono aggiunte o aggiornate; le tue modifiche agli esercizi restano.', 'Collega'))) return;
      S.settings.packUrl = u; S.settings.packCheckedAt = Date.now(); delete S.settings.packNew; S.settings.packVersion = 0;
      applyPack(d); save(true); render(); toast('Programma collegato');
    },
    async applyPackNew() {
      const d = packPending(); if (!d) return;
      if (!(await confirmBox('Applicare la nuova versione di “' + packName(d) + '”? Le routine del programma vengono aggiornate; le tue modifiche agli esercizi e le sedute restano.', 'Applica'))) return;
      applyPack(d); delete S.settings.packNew; save(true); render(); toast('Programma aggiornato');
    },
    checkPackNow() { checkPack(true).then(d => { render(); if (!d) toast('Il programma è già aggiornato'); }).catch(e => toast('Controllo non riuscito: ' + e.message, 3500)); },
    async unlinkPack() { if (!(await confirmBox('Scollegare il programma online? Routine e sedute restano; l’app smette solo di controllare gli aggiornamenti.', 'Scollega'))) return; delete S.settings.packUrl; delete S.settings.packNew; delete S.settings.packCheckedAt; save(); render(); },
    goTests() { ui.tab = 'prog'; renderNav(); render(); window.scrollTo(0, 0); },
    async resetEx() {
      const id = $('#xId').value, def = D.exercisesMap()[id]; if (!def) return;
      if (!(await confirmBox('Tornare alla versione dell’app? I tuoi testi per questo esercizio vengono sostituiti.', 'Ripristina'))) return;
      S.exercises[id] = Object.assign(def, { anim: S.exercises[id].anim }); save(); closeModal(); render(); toast('Esercizio ripristinato');
    },
    async resetTheory(el) {
      const t = D.THEORY.find(x => x.id === el.dataset.id), p = S.theory.find(x => x.id === el.dataset.id); if (!t || !p) return;
      if (!(await confirmBox('Tornare al testo dell’app per questa pagina?', 'Ripristina'))) return;
      p.title = t.title; p.body = t.body; p.edited = false; save(); render();
    },
    exportBackup() { download('stretching-backup-' + todayISO() + '.json', JSON.stringify(exportData(), null, 1)); },
    nextJolly(el) { const id = el.dataset.id; ui.jolly = { id, n: (ui.jolly && ui.jolly.id === id ? ui.jolly.n : 0) + 1 }; render(); },
    openRoutine(el) { ui.routine = el.dataset.id; ui.skip = null; render(); window.scrollTo(0, 0); },
    backHome() { ui.routine = null; render(); },
    startRoutine(el) { startRoutine(el.dataset.id); },
    toggleSkip(el) {
      const id = ui.routine, i = +el.dataset.i;
      if (!ui.skip || ui.skip.id !== id) ui.skip = { id, set: new Set() };
      ui.skip.set.has(i) ? ui.skip.set.delete(i) : ui.skip.set.add(i); render();
    },
    setView(el) {
      S.settings.animView = el.dataset.v; save();
      document.querySelectorAll('.vchips button').forEach(b => { const on = b.dataset.v === el.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      document.querySelectorAll('[data-anim][data-mounted]:not([data-still])').forEach(a => { if (has3d(a.dataset.anim)) a.removeAttribute('data-mounted'); });
      mountAnims(document);
    },
    zoomAnim(el) {
      const id = el.dataset.ex, e = ex(id);
      openModal(`<div class="sheet-head"><h2>${esc(exName(id))}</h2><button class="xclose" data-act="closeModal" aria-label="Chiudi">${ICON.x}</button></div>
        <div class="zoomanim anim-slot light" data-anim="${esc(id)}"></div>${viewChips(id)}
        ${e && e.how ? `<p class="small muted" style="margin:10px 0 0">${esc(e.how)}</p>` : ''}
        ${e && e.cues && e.cues.length ? `<ol class="zoomcues">${e.cues.map(c => `<li>${esc(c)}</li>`).join('')}</ol>` : ''}`);
    },
    playAnim(el) { if (el.dataset.still) { delete el.dataset.still; el.removeAttribute('data-mounted'); mountAnims(el.parentNode); } },
    newRoutine() { ui.editing = { id: D.uid(), name: '', shape: 'cerchio', items: [] }; ui.routine = null; render(); window.scrollTo(0, 0); },
    editRoutine(el) { const r = S.routines.find(x => x.id === el.dataset.id); ui.editing = JSON.parse(JSON.stringify(r)); render(); window.scrollTo(0, 0); },
    dupRoutine(el) { const r = S.routines.find(x => x.id === el.dataset.id); const c = JSON.parse(JSON.stringify(r)); c.id = D.uid(); c.name = r.name + ' (copia)'; S.routines.push(c); save(); ui.routine = c.id; render(); toast('Routine duplicata'); },
    cancelEdit() { ui.editing = null; render(); },
    pickShape(el) { syncEditor(); ui.editing.shape = el.dataset.s; render(); },
    addItem() { syncEditor(); pickExercise(id => { ui.editing.items.push(editItemFromEx(id)); closeModal(); render(); }); },
    pickEx(el) { pickExercise.cb && pickExercise.cb(el.dataset.id); },
    mvItem(el) { syncEditor(); const i = +el.dataset.i, j = i + (+el.dataset.d), it = ui.editing.items; if (j < 0 || j >= it.length) return; [it[i], it[j]] = [it[j], it[i]]; render(); },
    rmItem(el) { syncEditor(); ui.editing.items.splice(+el.dataset.i, 1); render(); },
    saveRoutine() {
      syncEditor(); const r = ui.editing;
      if (!r.name.trim()) return toast('Dai un nome alla routine');
      const i = S.routines.findIndex(x => x.id === r.id);
      if (i >= 0) S.routines[i] = r; else S.routines.push(r);
      save(); ui.editing = null; ui.routine = r.id; render(); toast('Routine salvata');
    },
    async delRoutine() { if (!(await confirmBox('Eliminare la routine “' + ui.editing.name + '”?', 'Elimina'))) return; S.routines = S.routines.filter(x => x.id !== ui.editing.id); save(); ui.editing = null; ui.routine = null; render(); },
    stopAsk() { stopAsk(); },
    sPause() { tap(); togglePause(); },
    sNext() { tap(); goStep(1); },
    sPrev() { tap(); goStep(-1); },
    closeRun() { endRun(); ui.tab = 'home'; ui.routine = null; renderNav(); render(); },
    pickGroup(el) { tap(); ui.group = el.dataset.g; ui.ex = null; render(); },
    openEx(el) {
      const id = el.dataset.id;
      if (ui.tab === 'sch' && ui.schPane === 'lib' && !ui.routine && !ui.editing && window.innerWidth >= 760) { ui.ex = id; render(); return; }
      openModal(exSheet(id, true), true);
    },
    newEx() { closeModal(); exEditor(null); },
    editEx(el) { closeModal(); exEditor(el.dataset.id); },
    toggleG2(el) { el.classList.toggle('on'); },
    saveEx() {
      const id = $('#xId').value || ('x_' + D.uid());
      const old = S.exercises[id] || { custom: true, anim: null };
      const name = $('#xName').value.trim(); if (!name) return toast('Scrivi il nome');
      const kind = $('#xKind').value, val = num($('#xSec').value) || (kind === 'hold' ? 30 : 10);
      const pnfOn = $('#xPnf').checked;
      const pnf = pnfOn ? Object.assign({ v: 2 }, Object.fromEntries(PNF_F.map(([k]) => { const v = num($('#xP_' + k).value); return [k, v == null ? D.PNF_DEFAULT[k] : v]; }))) : null;
      const nx = {
        id, name, group: $('#xGroup').value, kind,
        groups2: $$('#xG2 .chip.on').map(b => b.dataset.g).filter(g => g !== $('#xGroup').value),
        def: Object.assign({}, old.def || {}, { sec: kind === 'hold' ? val : ((old.def && old.def.sec) || 0), sets: num($('#xSets').value) || 1, sides: +$('#xSides').value, reps: kind === 'hold' ? null : val }),
        how: $('#xHow').value.trim(), descr: $('#xDescr').value.trim(), pnfDescr: $('#xPnfDescr').value.trim(), pnf,
        cues: $('#xCues').value.split('\n').map(s => s.trim()).filter(Boolean)
      };
      if (!old.custom) {
        const norm = (k, v) => k === 'groups2' ? (v || []).slice().sort() : k === 'pnf' ? normPnf(v) : v;
        const changed = EX_FIELDS.filter(k => JSON.stringify(norm(k, nx[k])) !== JSON.stringify(norm(k, old[k])));
        if (old.edited === true) nx.edited = true;
        else { const f = Array.from(new Set([].concat(old.edited || [], changed))); nx.edited = f.length ? f : false; }
      }
      S.exercises[id] = Object.assign({}, old, nx);
      save(); closeModal(); ui.group = S.exercises[id].group; ui.ex = id; render(); toast('Esercizio salvato');
    },
    async delEx() {
      const id = $('#xId').value;
      if (S.routines.some(r => r.items.some(i => i.exId === id))) return toast('È usato in una routine: toglilo prima da lì', 3000);
      if (!(await confirmBox('Eliminare questo esercizio?', 'Elimina'))) return;
      delete S.exercises[id]; save(); ui.ex = null; render();
    },
    addToRoutine(el) {
      const id = el.dataset.id;
      const rs = S.routines;
      openModal(`<div class="sheet-head"><h2>Aggiungi a…</h2><button class="xclose" data-act="closeModal" aria-label="Chiudi">${ICON.x}</button></div>
        ${rs.map(r => `<button class="rrow" data-act="addToR" data-r="${r.id}" data-id="${id}">${shp(r.shape)}<div class="nm">${esc(r.name)}${r.extra ? '<span class="small muted"> · facoltativa</span>' : ''}</div><span class="mn">${r.items.length}</span></button>`).join('')}
        <button class="btn block" style="margin-top:14px" data-act="addToNew" data-id="${id}">+ Nuova routine con questo esercizio</button>`);
    },
    addToR(el) { const r = S.routines.find(x => x.id === el.dataset.r); const it = editItemFromEx(el.dataset.id); if (ex(el.dataset.id).pnf) it.usePnf = true; r.items.push(it); save(); closeModal(); toast('Aggiunto a ' + r.name); },
    addToNew(el) { closeModal(); const it = editItemFromEx(el.dataset.id); ui.editing = { id: D.uid(), name: '', shape: 'cerchio', items: [it] }; ui.tab = 'home'; ui.routine = null; renderNav(); render(); window.scrollTo(0, 0); },
    addMeasure(el) {
      const t = S.tests.defs.find(x => x.id === el.dataset.id);
      promptBox(t.name, [{ k: 'v', label: 'Valore (' + t.unit + ')', type: 'number' }, { k: 'd', label: 'Data', v: todayISO() }], v => {
        const n = num(v.v); if (n == null) return toast('Scrivi un numero');
        (S.tests.log[t.id] = S.tests.log[t.id] || []).push({ date: v.d || todayISO(), value: n }); save(); closeModal(); render();
      });
    },
    newTest() {
      promptBox('Nuovo test', [{ k: 'n', label: 'Nome' }, { k: 'u', label: 'Unità (es. cm, °)', v: 'cm' }, { k: 'h', label: 'Come si misura', area: true, h: 90 }], v => {
        if (!v.n) return toast('Scrivi il nome');
        S.tests.defs.push({ id: 't_' + D.uid(), name: v.n, unit: v.u || '', better: 'up', how: v.h || '' }); save(); closeModal(); render();
      });
    },
    promptOk() { const v = {}; $$('#modalInner [id^=pf_]').forEach(i => { v[i.id.slice(3)] = i.value.trim(); }); promptBox.cb && promptBox.cb(v); },
    openTheory(el) { ui.theory = el.dataset.id; render(); window.scrollTo(0, 0); },
    theoryBack() { ui.theory = null; render(); },
    editTheory(el) {
      const p = S.theory.find(x => x.id === el.dataset.id);
      promptBox('Modifica pagina', [{ k: 't', label: 'Titolo', v: p.title }, { k: 'b', label: 'Testo', area: true, h: 320, v: p.body }], v => { p.title = v.t || p.title; p.body = v.b; p.edited = true; save(); closeModal(); render(); });
    },
    newTheory() {
      promptBox('Nuova pagina', [{ k: 't', label: 'Titolo' }, { k: 'b', label: 'Testo', area: true, h: 320 }], v => { if (!v.t) return toast('Scrivi il titolo'); S.theory.push({ id: 'p_' + D.uid(), title: v.t, body: v.b }); save(); closeModal(); render(); });
    },
    testSignal() { unlockAudio(); cueFor('hold'); setTimeout(() => cueFor('contract'), 900); setTimeout(() => cueFor('relax'), 2200); toast('Tenuta · contrai · rilascia'); },
    async testNotify() { if (!(await NAT.notifyPermission())) return toast('Permesso notifiche negato: attivalo dalle impostazioni di Android', 3500); NAT.testNotification().then(() => toast('Notifica tra 3 secondi: blocca il telefono')).catch(e => toast('Errore: ' + (e && e.message || e))); },
    openUpdate() { const u = upd(); if (u) NAT.openUrl(u.url); },
    async doUpdate() {
      const u = upd(); if (!u || dlBusy) return;
      if (!/\.apk(\?|$)/i.test(u.url)) return NAT.openUrl(u.url);
      if (!(await NAT.canInstall())) {
        if (await confirmBox('Per aggiornare, Android deve permettere a Stretching di installare app (serve una volta sola). Si apre l’impostazione: attiva “Consenti da questa fonte” e torna qui.', 'Apri impostazione')) { waitInstallPerm = true; NAT.openInstallSettings().catch(() => { waitInstallPerm = false; toast('Impostazione non disponibile', 3000); }); }
        return;
      }
      dlBusy = true; dlPct = -1; setUpdProgress();
      try {
        const path = await NAT.downloadUpdate(u.url, u.version, (d, t) => { const p = t > 0 ? Math.floor(d * 100 / t) : -1; if (p !== dlPct) { dlPct = p; setUpdProgress(); } });
        await NAT.installApk(path);
      } catch (e) {
        if (await confirmBox('Aggiornamento non riuscito (' + ((e && e.message) || e) + '). Vuoi scaricarlo dal browser?', 'Apri browser')) NAT.openUrl(u.url);
      } finally { dlBusy = false; dlPct = -1; setUpdProgress(); }
    },
    checkUpdate() { checkForUpdate(true).then(u => { renderNav(); render(); toast(u ? 'Nuova versione ' + u.version + ' disponibile' : 'Hai già l’ultima versione'); }).catch(() => toast('Controllo non riuscito: riprova tra qualche minuto')); },
    async resetAll() { if (!(await confirmBox('Cancellare routine, sedute, test e testi? Fai prima un backup se ti servono.', 'Cancella tutto'))) return; S = D.emptyState(S.settings.name); save(true); ui.tab = 'home'; renderNav(); render(); }
  };
  function syncEditor() {
    const r = ui.editing; if (!r) return;
    const n = $('#rName'); if (n) r.name = n.value;
    const tg = $('#rTag'); if (tg) r.tag = tg.value.trim().toUpperCase();
    $$('[data-it]').forEach(el => {
      const it = r.items[+el.dataset.it], k = el.dataset.k; if (!it) return;
      if (k === 'usePnf') it.usePnf = el.checked;
      else if (k === 'sides') it.sides = +el.value;
      else if (k === 'mode') it.mode = el.value;
      else { const v = num(el.value); it[k] = Math.max(1, v || 1); }
    });
    $$('[data-ph]').forEach(el => { const it = r.items[+el.dataset.ph]; if (!it || !it.phases) return; const v = num(el.value); if (v) it.phases[+el.dataset.pj].n = v; });
    $$('[data-pnf]').forEach(el => { const it = r.items[+el.dataset.pnf]; if (!it) return; it.pnf = Object.assign({}, itemPnf(Object.assign({}, it, { usePnf: true })), it.pnf || {}, { v: 2 }); const v = num(el.value); if (v != null) it.pnf[el.dataset.k] = el.dataset.k === 'antag' ? Math.max(0, v) : Math.max(1, v); });
  }

  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]'); if (!el) return;
    const fn = A[el.dataset.act]; if (!fn) return;
    if (el.tagName === 'INPUT' || el.tagName === 'SELECT') return;
    ev.preventDefault(); fn(el, ev);
  });
  document.addEventListener('change', ev => {
    const el = ev.target;
    if (el.dataset.it && (el.type === 'checkbox' || el.tagName === 'SELECT')) { syncEditor(); render(); return; }
    if (el.dataset.setting) {
      S.settings[el.dataset.setting] = el.checked;
      if (el.dataset.setting === 'notify' && el.checked && NAT) NAT.notifyPermission().then(ok => { if (!ok) { S.settings.notify = false; el.checked = false; toast('Permesso notifiche negato', 3000); save(); } });
      return save();
    }
    if (el.dataset.settingSel) { S.settings[el.dataset.settingSel] = el.value; return save(); }
    if (el.dataset.actSel === 'activeProgram') { S.activeProgram = el.value || null; save(); return render(); }
    if (el.dataset.progStart) { const p = S.programs.find(x => x.id === el.dataset.progStart); if (p && el.value) { p.start = el.value; save(); render(); } return; }
    if (el.dataset.settingNum) { const v = num(el.value); S.settings[el.dataset.settingNum] = v == null ? 0 : Math.max(0, v); return save(); }
    if (el.dataset.settingText) { S.settings[el.dataset.settingText] = el.value.trim(); return save(); }
  });
  document.addEventListener('input', ev => {
    if (ev.target.id === 'pickSearch') {
      const q = ev.target.value.trim().toLowerCase();
      $$('#pickList .exrow').forEach(b => { b.style.display = !q || b.dataset.name.includes(q) ? '' : 'none'; });
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && run && !run.done) { if (S.settings.wakeLock) keepAwake(true); paintSession(true); } });
  let lastW = window.innerWidth;
  window.addEventListener('resize', () => { const w = window.innerWidth; if ((w >= 760) !== (lastW >= 760)) { lastW = w; if (!run) render(); } lastW = w; });

  init();
})();
