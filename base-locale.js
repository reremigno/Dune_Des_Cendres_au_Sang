/* Des Cendres au Sang · édition autonome (dossier local, GitHub Pages, itch.io, La Scénariothèque).
   Remplace la base partagée de claude.ai par une base enregistrée dans ce navigateur (localStorage).
   La console du MJ et la fenêtre du vidéoprojecteur, ouvertes dans le même navigateur, restent synchronisées.
   Migrations : chaque version ajoute ses corrections dans MIGRATIONS ; elles s'appliquent une seule fois. */
(function () {
  window.__LOCAL = true;
  const CLE = 'cendres-au-sang-base', canal = ('BroadcastChannel' in window) ? new BroadcastChannel('cendres-au-sang') : null;
  const cp = o => o === undefined ? undefined : JSON.parse(JSON.stringify(o));
  const lire = () => { try { return JSON.parse(localStorage.getItem(CLE) || '{}') || {}; } catch (e) { return {}; } };
  let D = lire();
  const ecrire = () => { try { localStorage.setItem(CLE, JSON.stringify(D)); } catch (e) { console.warn('Sauvegarde locale impossible', e); } };

  // ---- migrations des données existantes, version par version
  const MIGRATIONS = {
    'v1-structure': d => { const e = d['partie/etat']; if (e && !e.images) e.images = {}; if (e && !e.textes) e.textes = {}; },
    'v1-faits-ops': d => { const e = d['partie/etat']; if (e && e.faits) Object.values(e.faits).forEach(f => { if (!f.ops) f.ops = []; }); }
  };
  D._migrations = D._migrations || {};
  let n = 0;
  Object.keys(MIGRATIONS).forEach(k => { if (!D._migrations[k]) { try { MIGRATIONS[k](D); } catch (e) {} D._migrations[k] = 1; n++; } });
  if (n) ecrire();

  const L = {};
  const prevenir = (p, loin) => { Object.keys(L).forEach(k => { if (k === p) L[k].forEach(f => f()); }); if (!loin && canal) canal.postMessage(p); };
  if (canal) canal.onmessage = e => { D = lire(); prevenir(e.data, true); };
  window.addEventListener('storage', e => { if (e.key === CLE) { D = lire(); Object.values(L).forEach(a => a.forEach(f => f())); } });
  const snap = p => ({ id: p.split('/').pop(), exists: D[p] !== undefined, data: () => cp(D[p]), metadata: { fromCache: false } });
  const doc = p => ({
    get: async () => snap(p),
    set: async d => { D[p] = cp(d); ecrire(); setTimeout(() => prevenir(p), 0); },
    update: async d => { D[p] = Object.assign(D[p] || {}, cp(d)); ecrire(); setTimeout(() => prevenir(p), 0); },
    delete: async () => { delete D[p]; ecrire(); setTimeout(() => prevenir(p), 0); },
    onSnapshot: (cb) => { const f = () => cb(snap(p)); (L[p] = L[p] || []).push(f); setTimeout(f, 0); return () => { L[p] = L[p].filter(x => x !== f); }; }
  });
  const db = { doc };
  window.claude = { use: async n => n === 'db' ? db : null };
  window.reinitialiserBaseLocale = () => { localStorage.removeItem(CLE); location.reload(); };
})();
