/* Des Cendres au Sang · console de campagne (Acte I)
   Une seule page : la console du MJ, et l'écran des Agents (#agents) pour le vidéoprojecteur et les téléphones.
   L'état de la partie tient dans un document de la base partagée (partie/etat) ;
   dans l'édition autonome, base-locale.js remplace la base par le navigateur. */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NB = '\u00a0', FN = '\u202f';
const fr = s => String(s ?? '').replace(/\s+([:])/g, NB + '$1').replace(/\s+([;!?])/g, FN + '$1').replace(/«\s*/g, '«' + NB).replace(/\s*»/g, NB + '»');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cp = o => JSON.parse(JSON.stringify(o));
const uid = () => Math.random().toString(36).slice(2, 9);

const DON = window.DUNE_DONNEES, CAMP = DON.campagne, INTER = DON.intermedes || {};
const ACTES = Object.fromEntries(['I', 'II', 'III'].map((n, k) => [n, DON['acte' + (k + 1)]]).filter(x => x[1]));
let ACTE = ACTES.I;
const TOUS_T = Object.values(ACTES).flatMap(a => a.tableaux.map(t => ({ ...t, acte: a.num })));
const TAB = Object.fromEntries(TOUS_T.map(t => [t.id, t]));
const choisirActe = () => { ACTE = ACTES[E.acte] || ACTES.I; };
const PJ = CAMP.pretires, PJID = Object.fromEntries(PJ.map(p => [p.id, p]));
const PNJ_BASE = { ...CAMP.pnj, ...Object.assign({}, ...Object.values(ACTES).map(a => a.pnj || {})) };
const PNJ = new Proxy(PNJ_BASE, { get: (o, k) => (ACTE.pnj && ACTE.pnj[k]) || CAMP.pnj[k] || o[k] });
const PNJ_IDS = Object.keys(PNJ_BASE);
const _ = PUI = CAMP.puissances, PUID = Object.fromEntries(PUI.map(p => [p.id, p]));
const MAI = CAMP.maison;
const FORGE = window.DUNE_DONNEES.forge || null;
if (FORGE) FORGE.traits.forEach(t => { if (!MAI.traits.some(x => x.id === t.id)) MAI.traits.push(t); });
const FX = () => E.forge || {};
const NAV = () => ACTE.num === 'I' ? ACTE.navette || null : null;
const NAVD = () => (ACTES.I || {}).navette;
const COMPN = { analyse: 'Analyse', combat: 'Combat', discipline: 'Discipline', mobilite: 'Mobilité', rhetorique: 'Rhétorique' };
const PRINN = { devoir: 'Devoir', domination: 'Domination', foi: 'Foi', justice: 'Justice', verite: 'Vérité' };
const forgeScellee = () => !!(E.faits && E.faits.forge);
const devise = () => (FX().devise || '').trim();
const mondeNatal = () => (FX().monde || '').trim();
const DOMS = Object.fromEntries(MAI.domaines.map(d => [d.id, d]));
const HORL = Object.fromEntries(Object.values(ACTES).flatMap(a => a.horloges).map(h => [h.id, h]));
const ORDRE_RECO = ['donjon', 'puits', 'spatioport', 'manufactures', 'greniers', 'arsenal', 'academie', 'labos', 'reseau', 'scories', 'cendres', 'cache'];
const ETATS = { nagara: ['Maison Nagara', '#34406b'], allie: ['Allié', '#4d7a4a'], ennemi: ['Tenu par une rivale', '#9a3328'], neutre: ['Neutre', '#8a8170'], cache: ['Caché', '#6a4a90'] };
const ONGLETS = [['cabinet', 'Cabinet'], ['tableau', 'Tableau en cours'], ['maison', 'La Maison'], ['archives', 'Archives'], ['registre', 'Registre'],
  ['maisonnee', 'Maisonnée'], ['atlas', 'Atlas'], ['visages', 'Visages'], ['puissances', 'Puissances']];
const MJ_NOM = 'Hadrek Vunt', GUIDE_NOM = 'Ossian Krell';
const AGENTS = /^#(agents|secret)/.test(location.hash);
const URL_BASE = location.href.split('#')[0];

/* ======================================================================== état */
function E0() {
  const lieux = {};
  TOUS_T.forEach(t => lieux[t.id] = { etat: t.etatInitial, rev: !t.cache });
  return {
    v: 1, ts: 0, acte: 'I', theme: 'clair', systeme: 'melange', boite: true, guidage: 'debutant', adresse: '',
    montre: null, registre: [], ambiance: null,
    maison: { statut: 'naissante', dom: Object.fromEntries(MAI.domaines.map(d => [d.id, d.base])), res: 0, menace: 0, infl: 0,
      traits: Object.fromEntries(MAI.traits.map(t => [t.id, !!t.actif])), atouts: [], spec: null, regence: false, amorce: false, ame: null },
    horl: Object.fromEntries(Object.keys(HORL).map(k => [k, 0])),
    lieux, pos: {}, lieuxPerso: [],
    rel: { pnj: Object.fromEntries(PNJ_IDS.map(id => [id, PNJ_BASE[id].relation || 0])), pui: Object.fromEntries(PUI.map(p => [p.id, p.relation])) },
    vus: { pnj: {}, pui: {} }, suk: 1, joues: Object.fromEntries(PJ.map(p => [p.id, true])), morts: {},
    navette: { tenue: 0, chute: 1 }, equipes: {}, dossiers: {}, plans: {}, integral: false,
    pilote: null, faits: {}, intrigue: {}, tableaux: {}, textes: {}, images: {}
  };
}
function fusion(base, d) {
  for (const k in d) {
    if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) fusion(base[k], d[k]);
    else base[k] = d[k];
  }
  return base;
}
// parties enregistrées avant la version 3 : trois Tableaux de l'Acte III partageaient l'identifiant d'un Tableau antérieur
function chargerEtat(d) {
  const e = fusion(E0(), d);
  // le médecin Suk rejoint les parties qui n'ont pas encore amorcé leur réserve ; ensuite, le choix du meneur prime
  if (d && !d.suk) { if (!(d.maison || {}).amorce) e.joues.akira = true; } e.suk = 1;
  if (d && d.lieux && !d.lieux.spatioport3) {
    const base = E0();
    if (d.acte !== 'III') { ['spatioport', 'carthag', 'banquet'].forEach(k => { if (!Object.keys(d.faits || {}).some(f => f.startsWith(k + ':')) && d.lieux[k] && d.lieux[k].etat === base.lieux[k + '3'].etat) e.lieux[k] = base.lieux[k]; }); }
    else {
      ['spatioport', 'carthag', 'banquet'].forEach(k => {
        ['tableaux', 'intrigue', 'choix'].forEach(z => { if (e[z] && e[z][k] !== undefined) e[z][k + '3'] = e[z][k]; });
        Object.keys(e.faits).filter(f => f.startsWith(k + ':')).forEach(f => { if (e.faits[f].ts > ((e.transitions || {}).III || { ts: Infinity }).ts) { e.faits[k + '3' + f.slice(k.length)] = e.faits[f]; delete e.faits[f]; } });
        if (e.pilote && e.pilote.cle === k) e.pilote.cle = k + '3';
        if (e.montre && e.montre.id === k) e.montre.id = k + '3';
      });
    }
  }
  if (e.pilote && e.pilote.cle !== 'navette' && !['prologue', 'cloture'].includes(e.pilote.cle) && !(ACTES[e.acte] || ACTES.I).tableaux.some(t => t.id === e.pilote.cle)) e.pilote = null;
  return e;
}
let E = E0(), db = null, lu = false, enVol = false, encore = false, LOCAL_MAJ = null, PERSO = null;
const etatLocalVue = { onglet: 'tableau', sel: null, edition: false, lecteur: null, tiroir: null, dernierMontre: 0 };
try { const o = localStorage.getItem('dune-onglet'); if (o) etatLocalVue.onglet = o; } catch (e) {}

function poserMaj() { E = fusion(E0(), LOCAL_MAJ); if (PERSO && maFiche && PERSO.id === maFiche[0]) E.dossiers[PERSO.id] = PERSO.d; choisirActe(); if (E._registre) { E.registre = E._registre.map(c => { const m = lireM(c); let titre = ''; try { titre = titreMontre(m); } catch (e) {} return { ...m, k: uid(), titre, ts: 0 }; }).filter(r => r.titre); delete E._registre; } return E; }
/* ---- direct : la console envoie, les téléphones suivent. Les clés sont dans E.direct (MJ) et dans les QR (joueurs). */
const DIRECT_OK = () => !!(window.__LOCAL && window.RELAIS && window.RELAIS.possible());
const enDirect = () => DIRECT_OK() && !!(E.direct && E.direct.on);
let EMET = null, ENVOYE = {}, SUIVI = null, bilanDirect = { total: 0, prets: 0, ajour: 0 }, tDirect = 0;
function lireCle(n) { try { return JSON.parse(localStorage.getItem(n) || 'null'); } catch (e) { return null; } }
function poserCle(n, v) { try { localStorage.setItem(n, JSON.stringify(v)); } catch (e) {} }
// ce que les téléphones reçoivent : jamais les secrets, les notes du MJ ni les conditions cachées
const TEXTE_JOUEUR = k => /^(tableaux\.[^.]+\.(lire|integral)\.|[a-z]+-I+\.(lire|integral)\.)/.test(k) || /^@(pj\/[^/]+\/public|pnj\/[^/]+\/[^/]+\/public|tab\/[^/]+\/public\/[a-z]+|nav\/lecons\/\d+\/fiction)$/.test(k) || (/^@pnj\/[^/]+\/[^/]+\/role$/.test(k) && !(PNJ[k.split('/')[2]] || {}).rolePublic) || (k.startsWith('lieuPerso.') && E.lieuxPerso.some(l => l.rev && k === 'lieuPerso.' + l.id));
function etatJoueurs() {
  const o = { suk: 1 }, F = E.faits || {}, choix = (src, ok) => Object.fromEntries(Object.entries(src || {}).filter(([k]) => ok(k)));
  ['ts', 'acte', 'theme', 'systeme', 'boite', 'integral', 'maison', 'montre', 'joues', 'morts', 'navette', 'equipes', 'images', 'forge', 'pos', 'vus', 'intermede'].forEach(k => { if (E[k] !== undefined) o[k] = E[k]; });
  delete o.ts; o.registre = E.registre.slice(-60);
  o.horl = choix(E.horl, id => Object.values(ACTES).some(A => A.horloges.some(h => h.id === id && !h.secret)));
  o.lieux = {}; Object.entries(E.lieux).forEach(([k, l]) => { if (l.rev) o.lieux[k] = { etat: l.etat, rev: true }; });
  o.lieuxPerso = E.lieuxPerso.filter(l => l.rev); o.pos = choix(E.pos, k => (E.lieux[k] || {}).rev || o.lieuxPerso.some(l => l.id === k));
  o.faits = {}; Object.keys(F).filter(k => k === 'forge' || k.startsWith('inter-')).forEach(k => o.faits[k] = { choix: F[k].choix, ops: [], inv: [], ts: 0 });
  o.textes = choix(E.textes, TEXTE_JOUEUR); if (E.montre && E.montre.type === 'plan') o.plan = [E.montre.id, planCode(E.montre.id)];
  return o;
}
const dosJoueur = id => { const d = dossier(id); return { bonus: d.bonus, atouts: d.atouts.map(a => [a.nom, a.niv]), secrets: d.secrets, compl: d.compl }; };
function direct() {
  if (AGENTS || !lu) return;
  if (!enDirect()) { if (EMET) { EMET.fermer(); EMET = null; ENVOYE = {}; } return; }
  if (!EMET) { ENVOYE = {}; EMET = window.RELAIS.emettre(b => { bilanDirect = b; peindreDirect(); }); }
  clearTimeout(tDirect); tDirect = setTimeout(() => {
    if (!EMET || !enDirect()) return;
    const pousser = (k, o) => { const s = JSON.stringify(o); if (ENVOYE[k] === s) return; ENVOYE[k] = s; EMET.envoyer(k, { n: Date.now(), o }).catch(() => { delete ENVOYE[k]; }); };
    pousser(E.direct.t, etatJoueurs()); PJ.forEach(p => { if (E.direct.a[p.id]) pousser(E.direct.a[p.id], dosJoueur(p.id)); });
  }, 350);
}
const directMot = () => { const b = bilanDirect; return !b.prets ? ['Connexion aux relais…', 'non'] : b.ajour ? [`En direct · ${b.prets} relais sur ${b.total}`, 'oui'] : ['Envoi en cours…', 'non']; };
function peindreDirect() { const [m, c] = directMot(); $$('.etat-direct').forEach(n => { n.textContent = m; n.dataset.direct = c; }); const t = $('#temoin'); if (t) { t.hidden = !enDirect(); t.dataset.direct = c; t.title = m; t.setAttribute('aria-label', m); } }
const clesDirect = () => ({ t: window.RELAIS.cle(), a: Object.fromEntries(PJ.map(p => [p.id, window.RELAIS.cle()])) });
function suivreDirect() {
  const m = location.hash.match(/^#agents-d\.([A-Za-z0-9_-]{22})$/), q = location.hash.match(/^#secret-([a-z]+)-([a-z0-9]+)\.(?:.*\.)?d([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{22})$/), av = lireCle('dune-direct') || {};
  let neuf = false;
  if (m) { SUIVI = { ...av, t: m[1] }; neuf = m[1] !== av.t; history.replaceState(null, '', location.pathname + location.search + '#agents'); }
  else if (q && q[2] === codeSecret(q[1])) { SUIVI = { t: q[3], a: q[4], id: q[1] }; neuf = q[3] !== av.t || q[4] !== av.a; }
  else { let mj = false; try { mj = !!JSON.parse(localStorage.getItem('cendres-au-sang-base') || '{}')['partie/etat']; } catch (e) {} if (av.t && !(mj && /^#agents$/.test(location.hash))) SUIVI = av; }
  if (!SUIVI) return false;
  if (m || q) poserCle('dune-direct', SUIVI);
  if (neuf) try { localStorage.removeItem('dune-direct-etat'); if (q) localStorage.removeItem('dune-direct-dos'); } catch (e) {}
  return true;
}
function appliquerDirect() {
  const s = lireCle('dune-direct-etat'), d = lireCle('dune-direct-dos');
  if (s) { const o = cp(s.o), pl = o.plan; delete o.plan; E = chargerEtat(o); choisirActe(); if (pl) { E.plans = E.plans || {}; E.plans[pl[0]] = planLire(pl[0], pl[1]); } SUIVI.n = s.n; }
  else if (LOCAL_MAJ) E = poserMaj();
  if (d && maFiche && d.id === maFiche[0]) E.dossiers[d.id] = { ...d.o, atouts: d.o.atouts.map(([nom, niv]) => ({ nom, niv, id: uid() })), recu: d.n };
  else if (PERSO && maFiche && PERSO.id === maFiche[0]) E.dossiers[PERSO.id] = PERSO.d;
}
function ecouterDirect() {
  appliquerDirect(); lu = true; appliquerTheme(); rendre();
  window.RELAIS.suivre([SUIVI.t, SUIVI.a].filter(Boolean), (k, m) => {
    if (!m || !m.n || !m.o) return; const cleS = k === SUIVI.t ? 'dune-direct-etat' : 'dune-direct-dos', av = lireCle(cleS);
    if (av && av.n >= m.n) return;
    poserCle(cleS, k === SUIVI.t ? m : { ...m, id: SUIVI.id }); appliquerDirect(); appliquerTheme(); rendre();
  }, b => { SUIVI.prets = b.prets; peindreSuivi(); });
}
function peindreSuivi() { if (!SUIVI) return; let n = $('#suiviJ'); if (!n) { const r = $('#barreJ .reserve'); if (!r) return; n = document.createElement('span'); n.id = 'suiviJ'; r.appendChild(n); } n.className = SUIVI.prets ? 'oui' : 'non'; n.textContent = SUIVI.prets ? 'en direct' : 'connexion…'; }
async function demarrer() {
  appliquerTheme();
  if (AGENTS) document.body.classList.add('agents');
  rendre();
  // lien de mise à jour par QR (édition autonome, téléphones)
  const m = location.hash.match(/^#agents-maj-([A-Za-z0-9_-]+)$/);
  if (m) { try { LOCAL_MAJ = decoderMaj(m[1]); localStorage.setItem('dune-maj', m[1]); toast('État de la partie mis à jour'); } catch (e) {} }
  else {
    // QR personnel : dossier du joueur et état de la table, d'un seul scan ; l'adresse est ensuite nettoyée pour qu'un rechargement ne ramène pas un état périmé
    const q = location.hash.match(/^#secret-([a-z]+)-([a-z0-9]+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+?)(\.d[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{22})?$/);
    if (q && q[2] === codeSecret(q[1])) try { decoderMaj(q[3]); const d = persoLire(q[4]); localStorage.setItem('dune-maj', q[3]); localStorage.setItem('dune-perso', JSON.stringify({ id: q[1], d })); history.replaceState(null, '', location.pathname + location.search + '#secret-' + q[1] + '-' + q[2] + (q[5] || '')); toast('Votre dossier est à jour'); } catch (e) { toast('Ce QR est illisible, rescannez-le.'); }
    try { const s = localStorage.getItem('dune-maj'); if (s) LOCAL_MAJ = decoderMaj(s); PERSO = JSON.parse(localStorage.getItem('dune-perso') || 'null'); } catch (e) {}
  }
  if (AGENTS && DIRECT_OK() && suivreDirect()) { ecouterDirect(); return; }
  try { db = window.claude && window.claude.use ? await window.claude.use('db') : null; } catch (e) { db = null; }
  if (!db) { lu = true; const s = lireSecours(); if (s) E = chargerEtat(s); else if (AGENTS && LOCAL_MAJ) E = poserMaj(); rendre(); return; }
  const delai = setTimeout(() => { if (!lu) toast('La base partagée tarde à répondre…'); }, 10000);
  db.doc('partie/etat').onSnapshot(snap => {
    clearTimeout(delai);
    if (snap.exists) {
      const d = snap.data();
      if (!enVol && (d.ts || 0) >= (E.ts || 0)) E = chargerEtat(cp(d));
      lu = true;
    } else if (!(snap.metadata && snap.metadata.fromCache)) {
      lu = true;
      if (AGENTS && LOCAL_MAJ) E = poserMaj();
    }
    appliquerTheme(); rendre(); direct();
  }, err => { clearTimeout(delai); lu = true; toast('Base partagée indisponible : la partie reste dans ce navigateur.'); db = null; const s = lireSecours(); if (s) E = chargerEtat(s); rendre(); });
}
function lireSecours() { try { return JSON.parse(localStorage.getItem('dune-etat-secours') || 'null'); } catch (e) { return null; } }
function sauver() { direct();
  if (enVol) { encore = true; return; }
  enVol = true; E.ts = Date.now();
  const d = cp(E);
  const p = db ? db.doc('partie/etat').set(d) : Promise.resolve(localStorage.setItem('dune-etat-secours', JSON.stringify(d)));
  Promise.resolve(p).catch(e => toast('Écriture refusée (' + (e && (e.code || e.message) || e) + '). Seuls le MJ et ses co-MJ modifient la partie.'))
    .finally(() => { enVol = false; if (encore) { encore = false; sauver(); } });
}
function maj(fn) {
  if (AGENTS) return false;
  if (!lu) { toast('Connexion à la base en cours, un instant.'); return false; }
  fn(E); appliquerTheme(); rendre(); sauver(); return true;
}

/* ======================================================================== utilitaires */
function toast(t) { const n = $('#toast'); n.textContent = t; n.classList.add('on'); clearTimeout(n._t); n._t = setTimeout(() => n.classList.remove('on'), 3800); }
function appliquerTheme() { choisirActe(); document.documentElement.dataset.theme = E.theme === 'sombre' ? 'sombre' : 'clair'; document.body.classList.toggle('expert', E.guidage === 'experimente'); }
const expert = () => E.guidage === 'experimente';
const txt = (cle, def) => (E.textes && E.textes[cle] != null) ? E.textes[cle] : def;
/* Textes modifiés : clés « @racine/chemin » appliquées aux données elles-mêmes, pour que tous les écrans les reprennent. */
const ORIG = {};
function lieuTexte(k) {
  const a = k.slice(1).split('/'), r = a.shift(), c = a.pop();
  let o = r === 'nav' ? ACTES.I.navette : r === 'tab' ? TAB[a.shift()] : r === 'pj' ? PJID[a.shift()] : r === 'pnj' ? ((x, id) => x === 'C' ? CAMP.pnj[id] : ((ACTES[x] || {}).pnj || {})[id])(a.shift(), a.shift()) : null;
  for (const x of a) o = o && o[x];
  return o && typeof o[c] === 'string' ? [o, c] : null;
}
function appliquerTextes() {
  if (etatLocalVue.grand) setTimeout(() => { const g = document.querySelector('.grand'); if (etatLocalVue.grand && !(g && g.offsetWidth)) grandir(null); }, 60);
  const T = E.textes || {};
  Object.keys(ORIG).forEach(k => { if (T[k] == null) { const l = lieuTexte(k); if (l) l[0][l[1]] = ORIG[k]; delete ORIG[k]; } });
  Object.keys(T).forEach(k => { if (k[0] !== '@') return; const l = lieuTexte(k); if (!l) return; if (!(k in ORIG)) ORIG[k] = l[0][l[1]]; l[0][l[1]] = T[k]; });
}
const e2 = (cle, v) => `<span data-ed="@${esc(cle)}">${esc(v)}</span>`;
const pnjCle = id => 'pnj/' + (ACTE.pnj && ACTE.pnj[id] ? ACTE.num : 'C') + '/' + id + '/';
function ed(cle, def, tag = 'p', cls = '') { return `<${tag} class="${cls}" data-ed="${esc(cle)}">${esc(fr(txt(cle, def)))}</${tag}>`; }
const imgTab = id => (E.images && E.images[id]) || (TAB[id] ? TAB[id].image : '');
const nomPJ = id => PJID[id] ? PJID[id].nom.split(' ')[0] : id;
const joues = () => PJ.filter(p => E.joues[p.id] && !E.morts[p.id]);
const signe = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
function oeilSVG() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>'; }

// second clic qui expire au bout de 4 secondes, libellé propre à chaque bouton
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-arme]');
  if (!b) return;
  if (b.dataset.pret === '1') { b.dataset.pret = ''; clearTimeout(b._t); b.classList.remove('arme'); b.innerHTML = b._lib; return; }
  ev.stopImmediatePropagation(); ev.preventDefault();
  b._lib = b.innerHTML; b.dataset.pret = '1'; b.classList.add('arme'); b.textContent = b.dataset.arme;
  b._t = setTimeout(() => { b.dataset.pret = ''; b.classList.remove('arme'); b.innerHTML = b._lib; }, 4000);
}, true);

/* ======================================================================== effets (application unique, annulation) */
const CHEMIN = {
  dom: o => [['maison', 'dom', o[1]], v => clamp(v + o[2], 0, 6)],
  res: o => [['maison', 'res'], v => Math.max(0, v + o[1])],
  menace: o => [['maison', 'menace'], v => Math.max(0, v + o[1])],
  infl: o => [['maison', 'infl'], v => clamp(v + o[1], 0, 10)],
  horl: o => [['horl', o[1]], v => clamp(v + o[2], 0, HORL[o[1]].seg)],
  trait: o => [['maison', 'traits', o[1]], () => true],
  lieu: o => [['lieux', o[1], 'etat'], () => o[2]],
  rev: o => [['lieux', o[1], 'rev'], () => true],
  pui: o => [['rel', 'pui', o[1]], v => clamp(v + o[2], -2, 2)],
  pnj: o => [['rel', 'pnj', o[1]], v => clamp(v + o[2], -2, 2)],
  puiFixe: o => [['rel', 'pui', o[1]], () => o[2]],
  resZero: o => [['maison', 'res'], () => 0],
  domFixe: o => [['maison', 'dom', o[1]], () => o[2]],
  spec: o => [['maison', 'spec'], () => o[1]],
  flag: o => [['maison', o[1]], () => o[2]],
  nav: o => [['navette', o[1]], v => clamp(v + o[2], 0, o[1] === 'tenue' ? 8 : 6)],
  atout: o => [['maison', 'atouts'], v => [...v, { nom: o[1], niv: o[2], id: uid() }]],
};
const lirePath = p => p.reduce((a, k) => a == null ? a : a[k], E);
function ecrirePath(p, v) { let o = E; p.slice(0, -1).forEach(k => { if (o[k] == null) o[k] = {}; o = o[k]; }); o[p[p.length - 1]] = v; }
function appliquer(ops) {
  const inv = [];
  for (const o of ops) { const [p, f] = CHEMIN[o[0]](o); const avant = lirePath(p); inv.unshift([p, avant === undefined ? null : cp(avant)]); ecrirePath(p, f(avant ?? (o[0] === 'atout' ? [] : 0))); }
  return inv;
}
function defaire(inv) { inv.forEach(([p, v]) => ecrirePath(p, v)); }
function fxTexte(ops) {
  if (!ops || !ops.length) return 'sans effet chiffré';
  return ops.map(o => {
    switch (o[0]) {
      case 'dom': return `${DOMS[o[1]].nom} ${signe(o[2])}`;
      case 'res': return `réserve ${signe(o[1])}`;
      case 'menace': return `Menace ${signe(o[1])}`;
      case 'infl': return `Influence ${signe(o[1])}`;
      case 'horl': return `« ${HORL[o[1]].nom} » ${signe(o[2])}`;
      case 'trait': return `Trait « ${(MAI.traits.find(t => t.id === o[1]) || {}).nom} »`;
      case 'lieu': return `${TAB[o[1]] ? TAB[o[1]].nom : o[1]} ${{ nagara: 'repris par la Maison', allie: 'allié', ennemi: 'perdu', neutre: 'neutre' }[o[2]] || o[2]}`;
      case 'rev': return `révèle ${TAB[o[1]].nom}`;
      case 'pui': return `${PUID[o[1]].nom} ${signe(o[2])}`;
      case 'puiFixe': return `${PUID[o[1]].nom} à ${o[2]}`;
      case 'resZero': return 'réserve à zéro';
      case 'nav': return `« ${o[1] === 'tenue' ? 'Tenir la navette' : 'La chute'} » ${signe(o[2])}`;
      case 'domFixe': return `${(MAI.domaines.find(d => d.id === o[1]) || {}).nom} ${o[2]}`;
      case 'spec': return 'vocation ' + ((FORGE.vocs.find(v => v.id === o[1]) || {}).nom || o[1]);
      case 'pnj': return `${PNJ[o[1]].nom} ${signe(o[2])}`;
      case 'flag': return ({ regence: 'régence affermie', production: 'production stabilisée', comtesseMorte: 'la Comtesse est morte', effondrement: 'la réserve ne se reconstitue plus', poison: 'la voie du poison ouverte', separes: 'les héritiers voyagent séparément' })[o[1]] || o[1];
      case 'atout': return `Atout « ${o[1]} » (niv.${NB}${o[2]})`;
    }
  }).join(' · ');
}
// Après l'Acte I, les quatre Maisons rivales se sont soumises : leurs jauges repartent de 0 (fidélité du contingent).
const SOUMISES = ['vael', 'caradec', 'drosse', 'vohr'];
function soumission(E) { if (E.faits.soumission) return; const ops = SOUMISES.map(id => ['puiFixe', id, 0]); E.faits.soumission = { choix: 'ok', ops, inv: appliquer(ops), ts: Date.now() }; }
function resultat(cle, choix, ops) {
  maj(E => {
    if (E.faits[cle]) { toast('Ce résultat est déjà appliqué. Annulez-le d’abord pour en choisir un autre.'); return; }
    const inv = appliquer(ops);
    E.faits[cle] = { choix, ops, inv, ts: Date.now() };
  });
}
function annuler(cle) { maj(E => { const f = E.faits[cle]; if (!f) return; defaire(f.inv); delete E.faits[cle]; }); }

/* ======================================================================== montrer aux joueurs */
const TECH = ['accueil', 'titre', 'plan'];
function titreMontre(m) {
  switch (m.type) {
    case 'tableau': return `${(TAB[m.id] || {}).nom || m.id}${m.sub === 'lire' ? ' · à lire' + (m.part ? ' ' + (+m.part + 1) : '') : ''}`;
    case 'recit': return `${((ACTES[m.acte] || ACTE)[m.id] || {}).titre || m.id}${m.sub != null ? ' · ' + (+m.sub + 1) : ''}`;
    case 'image': return m.legende || 'Image';
    case 'pnj': return PNJ[m.id].nom;
    case 'pui': return PUID[m.id].nom;
    case 'lieu': return TAB[m.id] ? TAB[m.id].nom : (E.lieuxPerso.find(l => l.id === m.id) || {}).nom || 'Lieu';
    case 'pj': return PJID[m.id].nom;
    case 'maison': return 'La Maison Nagara';
    case 'forge': return 'La fiche de la Maison';
    case 'regle': return 'Leçon ' + (+m.id + 1) + ' · ' + NAVD().lecons[m.id].titre;
    case 'navpiste': return 'La Hayate · la descente';
    case 'plan': return 'Plan · ' + (PLANS.tableaux[m.id] || {}).titre;
    case 'horloges': return 'Les horloges';
    case 'regles': return 'Aide-mémoire des règles';
    default: return m.type;
  }
}
function montrer(m, parPilote) {
  maj(E => {
    E.montre = { ...m, ts: Date.now() };
    if (m.type === 'pnj') E.vus.pnj[m.id] = true;
    if (m.type === 'pui') E.vus.pui[m.id] = true;
    if (!TECH.includes(m.type)) {
      const cle = [m.type, m.id || '', m.sub ?? '', m.src || '', m.part || ''].join('|');
      const der = E.registre[E.registre.length - 1];
      if (!der || der.cle !== cle) E.registre.push({ k: uid(), cle, type: m.type, id: m.id, sub: m.sub, part: m.part, src: m.src, legende: m.legende, titre: titreMontre(m), ts: Date.now() });
      if (E.registre.length > 160) E.registre.splice(0, E.registre.length - 160);
    }
  });
  if (parPilote) toast('Étape suivante · projetée aux joueurs');
}
function liberer() { maj(E => { E.montre = null; }); }
function estMontre(m) { const c = E.montre; return !!c && c.type === m.type && (c.id || '') === (m.id || '') && String(c.sub ?? '') === String(m.sub ?? '') && (+c.part || 0) === (+m.part || 0) && (c.src || '') === (m.src || ''); }
function oeil(m) {
  const vu = estMontre(m);
  return `<button class="oeil ${vu ? 'vu' : ''}" data-montrer='${esc(JSON.stringify(m))}' title="${vu ? 'Montré aux joueurs (cliquer pour libérer l’écran)' : 'Montrer aux joueurs : un clic pour armer, un second pour montrer'}" aria-label="Montrer aux joueurs">${oeilSVG()}</button>`;
}
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-montrer]');
  if (!b) return;
  const m = JSON.parse(b.dataset.montrer);
  if (estMontre(m)) { liberer(); return; }
  if (b.classList.contains('arme')) { clearTimeout(b._t); montrer(m); return; }
  $$('.oeil.arme').forEach(x => x.classList.remove('arme'));
  b.classList.add('arme'); b.title = 'Cliquer encore pour montrer';
  b._t = setTimeout(() => b.classList.remove('arme'), 4000);
});

/* ======================================================================== rendu général */
function ongletsBords() { const n = $('#onglets'); if (!n) return; n.classList.toggle('deb', n.scrollLeft > 4); n.classList.toggle('fin', n.scrollLeft + n.clientWidth < n.scrollWidth - 4); }
document.addEventListener('scroll', e => { if (e.target && e.target.id === 'onglets') ongletsBords(); }, true);
window.addEventListener('resize', ongletsBords);
// l'adresse nue ne livre plus les secrets : chacun dit d'abord qui il est
function ouvrirNote() { const d = $('#note'), N = CAMP.note; if (!d || d.open) return; d.className = ''; d.querySelector('h3').textContent = N.titre;
  d.querySelector('.corps').innerHTML = N.texte.map(x => `<p>${x}</p>`).join('') + N.suite.map(([t, l]) => `<h4>${esc(t)}</h4>${l.map(x => `<p>${esc(x)}</p>`).join('')}`).join('') + `<p class="signe">${esc(N.signe)}</p><div class="ia"><h4>${esc(N.ia.titre)}</h4><p>${esc(N.ia.texte)}</p></div><button class="b plein" data-fermer>Entrer dans la campagne</button>`;
  try { localStorage.setItem('dune-note', '1'); } catch (e) {} d.showModal(); d.querySelector('.corps').scrollTop = 0; }
function ouvrirMonde() { const d = $('#note'), M = CAMP.monde; if (!d || d.open) return; d.className = 'monde'; d.querySelector('h3').textContent = M.titre;
  d.querySelector('.corps').innerHTML = `<p>${esc(M.intro)}</p>` + M.sections.map(([t, l]) => `<h4>${esc(t)}</h4>${l.map(x => `<p>${esc(x)}</p>`).join('')}`).join('')
    + `<h4>Où l’on se trouve</h4><ol class="frise">${M.chrono.map(([a, x, acte]) => [a, x, acte === ACTE.num]).map(([a, x, ici]) => `<li${ici ? ' class="ici"' : ''}><b>${esc(a)}</b>${ici ? '<em>Vous êtes ici</em>' : ''}<span>${esc(x)}</span></li>`).join('')}</ol><button class="b plein" data-fermer>${AGENTS ? 'Rejoindre la partie' : 'Fermer'}</button>`;
  if (AGENTS) try { localStorage.setItem('dune-monde', '1'); } catch (e) {} d.showModal(); d.querySelector('.corps').scrollTop = 0; }
document.addEventListener('click', ev => { if (ev.target.closest('[data-note]')) ouvrirNote(); if (ev.target.closest('[data-monde]')) ouvrirMonde(); });
{ let vue = null, role = null; try { vue = localStorage.getItem(AGENTS ? 'dune-monde' : 'dune-note'); role = localStorage.getItem('dune-role'); } catch (e) {}
  // l'écran projeté depuis l'ordinateur du meneur ne s'ouvre jamais sur une note
  if (!vue && !(AGENTS && role === 'mj') && !/^#agents-maj-/.test(location.hash)) setTimeout(AGENTS ? ouvrirMonde : ouvrirNote, 0); }
let ROLE = null; try { ROLE = localStorage.getItem('dune-role'); } catch (e) {}
function porte() {
  if (ROLE === 'mj') { document.body.classList.remove('porte'); const p = $('#porte'); if (p) p.remove(); return false; }
  document.body.classList.add('porte');
  if (!$('#porte')) { const d = document.createElement('div'); d.id = 'porte'; document.body.appendChild(d);
    d.innerHTML = `<div class="carte coins"><img src="img/blason/loup.png" alt=""><div class="sur">Une tragédie en trois actes</div><h1>Des Cendres au Sang</h1><p>Vous venez jouer, ou mener la partie&nbsp;?</p><button class="b plein" data-porte="joueur">Je suis joueur</button><button class="b" data-porte="mj">Je mène la partie</button><p class="petit doux">La console du meneur contient tous les secrets de la campagne. La lire avant de jouer gâche l’histoire.</p><button class="lien-note" data-note>Lire la note d’intention</button></div>`; }
  return true;
}
document.addEventListener('click', ev => { const b = ev.target.closest('[data-porte]'); if (!b) return;
  if (b.dataset.porte === 'joueur') { location.hash = '#agents'; return; }
  if (!b.dataset.sur) { b.dataset.sur = '1'; b.textContent = 'Confirmer : je suis le meneur'; return; }
  ROLE = 'mj'; try { localStorage.setItem('dune-role', 'mj'); } catch (e) {} rendre(); });
function rendre() {
  appliquerTextes();
  if (AGENTS) { rendreAgents(); return; }
  if (porte()) return;
  { const d = $('#fen'); if (d && d.open && d.dataset.vue === 'inter') d.querySelector('.corps').innerHTML = interHTML(etatLocalVue.inter); if (d && d.open && d.dataset.vue === 'forge' && !d.contains(document.activeElement && document.activeElement.matches('input') ? document.activeElement : null)) { d.querySelector('.corps').innerHTML = forgeHTML(); qrs(d); } }
  $('#sousTitre').textContent = `Acte ${ACTE.num} · ${ACTE.titre}` + (devise() ? ` · «${NB}${devise()}${NB}»` : '');
  $('#liberer').hidden = !E.montre;
  { const nav = $('#onglets'), h = ONGLETS.map(([id, nom]) => `<button role="tab" aria-selected="${etatLocalVue.onglet === id}" data-onglet="${id}">${nom}</button>`).join('');
    if (nav.dataset.h !== h) { const sl = nav.scrollLeft, change = nav.dataset.o !== etatLocalVue.onglet; nav.innerHTML = h; nav.dataset.h = h; nav.dataset.o = etatLocalVue.onglet; nav.scrollLeft = sl;
      const sel = nav.querySelector('[aria-selected=true]'); if (sel && change) { const r = sel.offsetLeft + sel.offsetWidth / 2 - nav.clientWidth / 2; nav.scrollTo({ left: r, behavior: 'smooth' }); }
      ongletsBords(); } }
  $$('.vue').forEach(v => v.classList.toggle('on', v.id === 'v-' + etatLocalVue.onglet));
  const f = VUES[etatLocalVue.onglet];
  const el = $('#v-' + etatLocalVue.onglet);
  const actif = document.activeElement;
  if (actif && actif.isContentEditable && el.contains(actif)) return; // ne jamais reconstruire un texte en cours d'édition
  const cleVue = etatLocalVue.onglet + ':' + JSON.stringify(E.pilote || 0);
  const ouverts = new Set([...el.querySelectorAll('details[open] > summary')].map(n => n.textContent.slice(0, 40))), memeVue = etatLocalVue.vueRendue === cleVue;
  el.innerHTML = f(); etatLocalVue.vueRendue = cleVue;
  if (memeVue && ouverts.size) el.querySelectorAll('details > summary').forEach(n => { if (ouverts.has(n.textContent.slice(0, 40))) n.parentNode.open = true; });
  crayons(el);
  qrs(el); apresRendu(etatLocalVue.onglet);
}
document.addEventListener('click', ev => {
  const o = ev.target.closest('[data-onglet]');
  if (o) { etatLocalVue.onglet = o.dataset.onglet; try { localStorage.setItem('dune-onglet', o.dataset.onglet); } catch (e) {} window.scrollTo(0, 0); rendre(); return; }
  if (ev.target.closest('#liberer')) { liberer(); return; }
  if (ev.target.closest('#ouvrirGuide')) { ouvrirGuide(); return; }
  const f = ev.target.closest('[data-fermer]'); if (f) { f.closest('dialog').close(); return; }
  const a = ev.target.closest('[data-act]'); if (a && !a.dataset.pret) { ACTIONS[a.dataset.act]?.(a.dataset, a, ev); }
});
const CRAYON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z M14 6l4 4"/></svg>';
function crayons(el) {
  if (AGENTS || !expert()) return;
  el.querySelectorAll('[data-ed]').forEach(n => { const m = E.textes && E.textes[n.dataset.ed] != null, b = document.createElement('button'); b.className = 'crayon' + (m ? ' modifie' : ''); b.dataset.crayon = ''; b.title = m ? 'Texte modifié · le reprendre' : 'Modifier ce texte'; b.setAttribute('aria-label', b.title); b.innerHTML = CRAYON; n.append(' ', b); });
}
function editer(n) {
  const b = n.querySelector('[data-crayon]'); if (b) b.remove();
  n.textContent = n.textContent.trim(); n._av = n.textContent; n.contentEditable = 'true'; n.classList.add('en-edition');
  const o = document.createElement('div'); o.className = 'outils-ed'; o.innerHTML = `<button class="b petit plein" data-edf="ok">Enregistrer</button><button class="b petit" data-edf="non">Annuler</button>${E.textes && E.textes[n.dataset.ed] != null ? '<button class="b petit" data-edf="orig">Rétablir le texte d’origine</button>' : ''}`;
  n.after(o); n._outils = o; n.focus({ preventScroll: true }); const r = document.createRange(); r.selectNodeContents(n); r.collapse(false); const g = getSelection(); g.removeAllRanges(); g.addRange(r);
}
function finirEdition(n, mode) {
  if (!n || !n.isContentEditable) return;
  const v = n.innerText.replace(/[ \t\r\n]+/g, ' ').trim(), k = n.dataset.ed; n.contentEditable = 'false'; if (n._outils) n._outils.remove();
  if (mode === 'orig') { maj(E => { delete E.textes[k]; }); toast('Texte d’origine rétabli.'); }
  else if (mode === 'non' || v === n._av || !v) rendre();
  else { maj(E => { E.textes = E.textes || {}; E.textes[k] = fr(v); }); toast('Texte enregistré.'); }
}
document.addEventListener('click', ev => { const b = ev.target.closest('[data-crayon]'); if (b) { ev.preventDefault(); ev.stopPropagation(); editer(b.closest('[data-ed]')); } }, true);
document.addEventListener('pointerdown', ev => { const b = ev.target.closest && ev.target.closest('[data-edf]'); if (b) { ev.preventDefault(); finirEdition(b.closest('.outils-ed').previousElementSibling, b.dataset.edf); } });
document.addEventListener('focusout', ev => { const n = ev.target.closest && ev.target.closest('[data-ed]'); if (n && n.isContentEditable) finirEdition(n, 'ok'); });
document.addEventListener('keydown', ev => { const n = ev.target.isContentEditable && ev.target.closest('[data-ed]'); if (!n) return; if (ev.key === 'Escape') { ev.preventDefault(); finirEdition(n, 'non'); } if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); finirEdition(n, 'ok'); } });
document.addEventListener('paste', ev => { if (!ev.target.closest || !ev.target.closest('.en-edition')) return; ev.preventDefault(); document.execCommand('insertText', false, ev.clipboardData.getData('text/plain')); });
function ouvrirFen(titre, html, apres) { const d = $('#fen'); d.dataset.vue = ''; d.querySelector('h3').textContent = titre; d.querySelector('.corps').innerHTML = html; if (!d.open) d.showModal(); qrs(d); apres && apres(d); }

/* ======================================================================== CABINET */
function seg(act, val, opts) { return `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${val === v}">${l}</button>`).join('')}</div>`; }
const LIEN_CLAUDE = 'https://claude.ai/artifact/FyucGzzLzLpYj18duLxkxJ';
const adresse = () => E.adresse && /^https?:\/\//.test(E.adresse) ? E.adresse.split('#')[0] : window.__LOCAL || /^(file|http):/.test(URL_BASE) ? URL_BASE : LIEN_CLAUDE;
function directHTML() {
  if (enDirect()) return `<div class="encadre meca"><b>Téléphones en direct</b><p style="margin:4px 0"><span class="etat-direct" data-direct="${directMot()[1]}">${directMot()[0]}</span></p>Chaque joueur scanne une seule fois le QR de son agent (Maisonnée)&nbsp;: la Maison, la carte, l’écran partagé et son dossier suivent. Les joueurs sans agent scannent le QR ci-contre. Gardez cette console ouverte pendant la partie.
   <details><summary class="petit">Réglages et secours</summary><p class="petit">Les données partent chiffrées par des relais publics gratuits&nbsp;; la clé n’est que dans les QR. Si le réseau du lieu les bloque, passez l’ordinateur en partage de connexion, ou montrez le QR de mise à jour.</p><div class="rang"><button class="b petit" data-act="qrMaj">QR de mise à jour</button><button class="b petit" data-act="directNon">Couper le direct</button><button class="b petit ko" data-act="directCles" data-arme="Tous devront rescanner. Changer ?">Changer les clés</button></div></details></div>`;
  return (DIRECT_OK() ? `<div class="encadre"><b>Téléphones en direct</b>Un seul scan par joueur, puis les téléphones suivent la partie. Rien à installer, aucun compte.<div class="rang"><button class="b plein" data-act="directOui">Ouvrir le direct</button></div><p class="petit doux" style="margin-bottom:0">La partie est chiffrée, puis envoyée par des relais publics gratuits (Eclipse, HiveMQ, EMQX).</p></div>` : '') + `<div class="encadre meca"><b>Sans le direct</b>Les téléphones ne suivent pas la partie en direct. Après chaque Tableau, montrez-leur le <b>QR de mise à jour</b> : il emporte l’état de la Maison, de la carte et du Registre.<div class="rang"><button class="b" data-act="qrMaj">QR de mise à jour</button></div><p class="petit" style="margin-bottom:0">Les joueurs qui tiennent un agent scannent plutôt le <b>QR de leur agent</b>, dans la Maisonnée&nbsp;: il contient la même chose, plus leur dossier.</p></div>`;
}
function lienAgents() { return adresse() + '#agents'; }
function lienJoueurs() { const t = SUIVI ? SUIVI.t : enDirect() ? E.direct.t : ''; return lienAgents() + (t ? '-d.' + t : ''); }
function vCabinet() {
  const m = E.montre;
  return `<div class="titre-onglet"><h2>Cabinet</h2><p>Les réglages de la console, l’écran des Agents, la banque d’images et la sauvegarde de la campagne.</p></div>
  <div class="grille">
   <div class="carte coins"><div class="sur">Système de règles</div>${seg('systeme', E.systeme, [['melange', 'Système Mélange'], ['officiel', 'Les Agents de Dune']])}
    <p class="petit doux">Le choix convertit les encadrés de jets du pilote, les talents des pré-tirés et les aides de Krell. ${E.systeme === 'melange' ? 'Système Mélange : toujours 2d20, une seule ressource, le Mélange.' : 'Règles officielles : Impulsion, Détermination et achat de d20 (5 au plus).'}</p></div>
   <div class="carte coins"><div class="sur">Boîte Les Agents de Dune</div>${seg('boite', E.boite ? 'oui' : 'non', [['oui', 'Je joue avec'], ['non', 'Sans la boîte']])}
    <p class="petit doux">${E.boite ? 'Le pilote signale les cartes et les plans à sortir dans un encart «&nbsp;Sur la table&nbsp;».' : 'Aucun encart&nbsp;: tout se joue avec la console et des dés.'}</p>
    ${E.boite ? `<details><summary><b>Préparer le matériel</b></summary><p class="petit"><b>À remettre au début.</b> ${PJ.filter(p => MAT.agents[p.id]).map(p => esc(p.nom.split(' ')[0]) + '&nbsp;: ' + MAT.agents[p.id].map(c => esc(MAT.cartes[c][0])).join(', ')).join(' · ')}.</p>
     ${['I', 'II', 'III'].filter(a => ACTES[a]).map(a => { const L = [...(a === 'I' ? [['navette', 'La Hayate']] : []), ...ACTES[a].tableaux.map(t => [t.id, t.nom])].filter(([i]) => MAT.gestes[i]); return `<p class="petit"><b>Acte ${a}.</b> ${L.map(([i, n]) => esc(n) + '&nbsp;: ' + [...new Set(MAT.gestes[i].flatMap(g => g[0]))].map(c => esc(MAT.cartes[c][0])).join(', ')).join(' · ')}.</p>`; }).join('')}</details>` : ''}</div>
   <div class="carte coins"><div class="sur">Guidage</div>${seg('guidage', E.guidage, [['debutant', 'Débutant'], ['experimente', 'Expérimenté']])}
    <p class="petit doux">${expert() ? 'Expérimenté : liste complète des Tableaux, micro-gestion, lieux et images à modifier. Un crayon suit chaque texte modifiable.' : 'Débutant : le pilote fait tout, étape par étape. Les boutons de modification sont cachés.'}</p></div>
   <div class="carte coins"><div class="sur">Thème</div>${seg('theme', E.theme, [['clair', 'Clair'], ['sombre', 'Sombre']])}
    <p class="petit doux">Le thème clair reprend la mise en page des livres. Le sombre est plus immersif. L’écran des Agents suit le même thème.</p></div>
   <div class="carte coins"><div class="sur">Textes à lire</div>${seg('textesLus', E.integral ? 'integral' : 'court', [['court', 'Resserrés'], ['integral', 'Intégraux']])}
    <p class="petit doux">Resserrés&nbsp;: le Prologue de l’Acte I et les Tableaux de l’Acte III sont coupés pour la lecture à voix haute. Intégraux&nbsp;: votre texte complet.</p></div>
  </div>
  <div class="carte coins" style="margin-top:16px"><div class="deux">
   <div><h3>Écran des Agents</h3>
    <p>Ouvrez cette adresse sur l’ordinateur relié au vidéoprojecteur. Les joueurs y voient ce que vous leur montrez, et rien d’autre.</p>
    <div class="rang"><a class="b plein" href="${esc(lienAgents())}" target="_blank" rel="noopener">Ouvrir l’écran des Agents</a><button class="b" data-act="copierLien">Copier l’adresse</button><button class="b" data-monde>Lire la présentation des joueurs</button></div>
    <p class="petit doux">Adresse publique de la console (à remplir seulement si vous hébergez la console ailleurs)&nbsp;:</p>
    <input id="adresse" value="${esc(E.adresse)}" placeholder="https://claude.ai/…" style="width:100%;padding:8px;border:1px solid var(--filet);background:var(--papier2)">
    <div class="rang"><button class="b petit" data-act="adresse">Enregistrer l’adresse</button></div>
    ${window.__LOCAL ? directHTML() : ''}
   </div>
   <div style="text-align:center"><div class="sur">QR des téléphones</div><div class="qr" data-qr="${esc(lienJoueurs())}" data-qrw="200"></div><p class="petit doux">Les joueurs consultent, ils n’écrivent rien.</p></div>
  </div></div>
  <details class="volet" ${m ? 'open' : ''}><summary>Pendant la partie</summary><div>
   <p><b>À l’écran&nbsp;:</b> ${m ? esc(titreMontre(m)) : '<span class="doux">rien, l’écran des Agents affiche l’accueil.</span>'}</p>
   ${m ? `<div class="rang"><button class="b-action" data-act="liberer">✕ Libérer l’écran</button></div>` : ''}
   <p><b>Ambiance&nbsp;:</b> ${E.ambiance ? `« ${esc(E.ambiance)} » sur <a href="https://tabletopaudio.com/" target="_blank" rel="noopener">Tabletop Audio</a> (cherchez le titre dans le site)` : '<span class="doux">aucune, le pilote la propose à chaque Tableau.</span>'}</p>
   <p><b>Génériques&nbsp;:</b> <a href="${esc(ACTE.generique)}" target="_blank" rel="noopener">générique de l’Acte ${ACTE.num}</a> (YouTube), à lancer à l’ouverture et sur l’Épilogue.</p>
  </div></details>
  <details class="volet"><summary>Banque d’images</summary><div>
   <p class="petit doux">Toutes les illustrations de l’acte. L’œil les montre aux joueurs${expert() ? ' ; « Associer » remplace l’image d’un Tableau' : ''}.</p>
   <div class="galerie">${banque().map(([src, leg]) => `<figure><img src="${esc(src)}" alt="" loading="lazy"><figcaption><span>${esc(leg)}</span>${oeil({ type: 'image', src, legende: leg })}</figcaption>
    ${expert() ? `<select class="exp" data-act="associer" data-src="${esc(src)}" style="width:100%;margin-top:4px"><option value="">Associer à un Tableau…</option>${ACTE.tableaux.map(t => `<option value="${t.id}">${esc(t.nom)}</option>`).join('')}</select>` : ''}</figure>`).join('')}</div>
  </div></details>
  <details class="volet"><summary>Sauvegarde de la campagne</summary><div>
   <p>La sauvegarde contient tout&nbsp;: état de la Maison, horloges, lieux et positions sur la carte, Registre, avancement du pilote, résultats appliqués, textes modifiés.${window.__LOCAL ? ' Seules les clés du direct n’y sont pas&nbsp;: sur un autre ordinateur, les joueurs rescannent leur QR une fois.' : ''}</p>
   <div class="rang"><button class="b plein" data-act="sauvegarder">Sauvegarder (.json)</button><label class="b">Restaurer<input type="file" accept=".json,application/json" id="restaurer" hidden></label>
   <button class="b ko" data-act="zero" data-arme="Confirmer : tout effacer ?">Repartir de zéro</button></div>
  </div></details>`;
}
function banque() {
  if (ACTE.banque) return ACTE.banque;
  const l = [['img/scenes/couverture.webp', 'Couverture de l’Acte I'], ['img/scenes/prologue.webp', 'Prologue · le tarmac'], ['img/scenes/conseil.webp', 'Le Conseil'],
    ...ACTE.tableaux.map(t => [t.image, t.nom]), ['img/scenes/donjon-falaise.webp', 'Le Donjon dans la faille'], ['img/scenes/donjon-eperon.webp', 'Le Donjon sur son éperon'],
    ['img/scenes/cloture.webp', 'La Maison devant le Trône'], ['img/scenes/epilogue.webp', 'L’homme sur la dune'], [ACTE.carte.image, ACTE.carte.nom], ['img/portraits/akira-pied.webp', 'Akira Tsumo']];
  return l;
}

/* ======================================================================== TABLEAU EN COURS : choix et pilote */
function quota() { return (MAI.statuts.find(s => s.id === E.maison.statut) || {}).quota || 1; }
function vocActive() { return forgeScellee() && FORGE ? FORGE.vocs.find(v => v.id === FX().voc) : null; }
function vocFav(tid) { const v = vocActive(); return v && v.tableaux.includes(tid) ? v : null; }
const MAT = CAMP.materiel, carteM = (c, tous) => `<span class="carte-m">${esc(MAT.cartes[c][0])}${tous && MAT.cartes[c][1] > 1 ? NB + '×' + NB + MAT.cartes[c][1] : ''}</span>`;
const regleCarte = () => E.systeme === 'melange' ? 'Une carte autorise l’action et ne donne aucun bonus. Pour 1 jeton de Mélange (Façonner), elle devient un atout le temps de la scène.' : 'Une carte est un atout matériel, au sens de votre livret.';
const carteMaison = () => { const v = E.boite && vocActive(); return v ? MAT.maison[v.id] : ''; };
function surTable(id) { const g = E.boite && MAT.gestes[id]; return g ? `<div class="encadre table"><b>Sur la table</b>${g.map(([c, x]) => `<p>${c.map(z => carteM(z, true)).join(' ')}<br>${esc(x)}</p>`).join('')}${g.some(([c]) => c.some(z => z[0] !== 'p' || z === 'paracompas' || z === 'pulsion')) ? `<p class="petit doux" style="margin-bottom:0">${regleCarte()}</p>` : ''}</div>` : ''; }
function distribution() {
  if (!E.boite) return '';
  return `<div class="encadre table"><b>Sur la table · à remettre aux joueurs</b>${carteMaison() ? `<p><span class="carte-m">${esc(carteMaison())}</span><br>L’invention de la Maison. Posez-la au centre&nbsp;: elle y reste toute la campagne.</p>` : ''}
   <table class="tab petit">${joues().filter(p => MAT.agents[p.id]).map(p => `<tr><td>${esc(p.nom)}</td><td>${MAT.agents[p.id].map(c => carteM(c)).join(' ')}</td></tr>`).join('')}</table><p class="petit doux" style="margin-bottom:0">${regleCarte()}</p></div>`;
}
/* ---- plans interactifs ---- */
const PLANS = CAMP.plans, planF = id => PLANS.fonds[PLANS.tableaux[id].fond];
const planZ = (id, z) => planF(id).zones.find(x => x[0] === z);
const planEt = id => ({ p: {}, c: {}, v: 0, t: 0, ...((E.plans || {})[id] || {}) });
const planMaj = (id, fn) => maj(E => { const P = cp(planEt(id)); fn(P); E.plans = E.plans || {}; E.plans[id] = P; });
// tous les pions d'un plan : agents joués puis pions de la scène ; lieu = lettre de zone ou [x, y]
function planPions(id) {
  const T = PLANS.tableaux[id], P = planEt(id);
  return [...PJ.filter(p => E.joues[p.id] && !E.morts[p.id]).map(p => ({ id: p.id, nom: p.nom.split(' ')[0], ag: 1, img: p.image, lieu: P.p[p.id] || T.agents, cache: !!P.c[p.id] })),
    ...T.pions.map(([k, nom, sig, z, c]) => ({ id: k, nom, sig, img: sig === 'personne' ? (PNJ[k === 'vunt' && ACTE.num === 'III' ? 'vunt3' : k] || {}).image : '', lieu: P.p[k] || z, cache: P.c[k] == null ? !!c : !!P.c[k] }))];
}
function planXY(id, L) {
  const G = {}; L.forEach(q => { if (typeof q.lieu === 'string') (G[q.lieu] = G[q.lieu] || []).push(q); else [q.x, q.y] = q.lieu; });
  Object.entries(G).forEach(([z, g]) => { const [, , x, y] = planZ(id, z), n = g.length, r = n < 2 ? 0 : n < 3 ? 48 : n < 4 ? 58 : n < 5 ? 78 : n < 7 ? 92 : 104, dep = n === 2 ? Math.PI : -Math.PI / 2; g.forEach((q, k) => { const a = dep + k * 2 * Math.PI / n; q.x = clamp(Math.round(x + r * Math.cos(a) * 1.15), 40, 1560); q.y = clamp(Math.round(y + r * Math.sin(a) * (n > 4 ? 1.12 : 1.25)), 40, 925); }); });
  return L;
}
function planVer(id, L) {
  const V = PLANS.tableaux[id].ver, P = planEt(id); if (!V) return null;
  const c = V[3] === 'agents' ? L.filter(q => q.ag) : L.filter(q => q.id === V[3]), x = c.length ? c.reduce((s, q) => s + q.x, 0) / c.length : 800, y = c.length ? c.reduce((s, q) => s + q.y, 0) / c.length : 500, t = clamp(P.v, 0, V[2]) / V[2];
  return { x: Math.round(V[0] + (x - V[0]) * t), y: Math.round(V[1] + (y - V[1]) * t), pas: P.v, n: V[2] };
}
const SIGP = {
  engin: '<path d="M-17 -9H9L16 0V9H-17Z M-13 14H13"/>', aile: '<path d="M0 -14V14M-19 -7Q-8 -12 0 -3Q8 -12 19 -7M-7 12H7"/>', garde: '<path d="M-12 -13H12V1Q12 11 0 16Q-12 11 -12 1Z"/>',
  groupe: '<circle cx="-9" cy="-3" r="5"/><circle cx="9" cy="-3" r="5"/><path d="M-18 13Q-9 2 0 13Q9 2 18 13"/>', carnet: '<path d="M-12 -14H12V14H-12ZM-6 -6H6M-6 0H6M-6 6H2"/>',
  trace: '<path d="M-15 -8L0 -15L15 -8V8L0 15L-15 8ZM0 -15V15"/>', faille: '<path d="M4 -17L-7 -3L4 1L-5 17"/>' };
function planPion(q, mj, sel) {
  const ini = q.nom.replace(/^(Le|La|L’)\s?/, '').slice(0, 1);
  return `<g class="pion${q.cache ? ' cache' : ''}${sel === q.id ? ' sel' : ''}" data-pion="${q.id}" transform="translate(${q.x} ${q.y})"${mj ? ` role="button" tabindex="0" aria-label="${esc(q.nom)}"` : ''}><circle class="omb" r="35" cx="4" cy="6"/>${q.img ? `<circle r="35" class="bord${q.ag ? ' ag' : ''}"/><image href="${esc(q.img)}" x="-31" y="-31" width="62" height="62" clip-path="url(#planRond)" preserveAspectRatio="xMidYMin slice"/>` : `<circle r="33" class="bord"/>${SIGP[q.sig] ? `<g class="sig">${SIGP[q.sig]}</g>` : `<text class="ini" y="11">${esc(ini)}</text>`}`}<text class="nomp" y="55">${esc(q.nom)}</text></g>`;
}
function planSVG(id, mj) {
  const T = PLANS.tableaux[id], F = planF(id), P = planEt(id), tous = planXY(id, planPions(id).filter(q => mj || !q.cache)), v = planVer(id, tous), sel = mj ? etatLocalVue.pion : null, nuit = T.tempete && P.t;
  return `<div class="plan${mj ? ' mj' : ''}${sel ? ' choisi' : ''}${etatLocalVue.grand === 'plan' ? ' grand' : ''}"><div class="zoomctl">${btnGrand('plan')}</div><svg viewBox="0 0 1600 1000" data-plan="${id}" role="img" aria-label="Plan : ${esc(T.titre)}"><defs><clipPath id="planRond"><circle r="31"/></clipPath></defs>
   <image href="${F.src}" width="1600" height="1000"/>
   ${F.liens.map(l => { const a = planZ(id, l[0]), b = planZ(id, l[1]); return `<path class="lien" d="M${a[2]} ${a[3]}L${b[2]} ${b[3]}"/>`; }).join('')}
   ${F.zones.map(([z, n, x, y]) => `<g class="zone" data-zone="${z}"><circle cx="${x}" cy="${y}" r="118"/><text x="${clamp(x, 130, 1470)}" y="${tous.filter(q => q.lieu === z).length > 4 ? y + 8 : Math.min(y + 146, 980)}">${esc(n)}</text></g>`).join('')}
   ${v && (mj || v.pas) ? `<g class="ver${v.pas ? '' : ' cache'}" data-pion="_ver" transform="translate(${v.x} ${v.y})"><circle class="onde" r="${40 + 12 * v.pas}"/><circle class="onde b" r="${26 + 9 * v.pas}"/><circle class="gueule" r="${20 + 5 * v.pas}"/>${Array.from({ length: 10 }, (_, k) => `<path class="dent" d="M-4 ${-19 - 5 * v.pas}L0 ${-8 - 3 * v.pas}L4 ${-19 - 5 * v.pas}Z" transform="rotate(${k * 36})"/>`).join('')}</g>` : ''}
   ${tous.map(q => planPion(q, mj, sel)).join('')}
   ${nuit ? `<g class="tempete"${mj ? ' opacity=".55"' : ''}><image href="img/plans/tempete.webp" width="1600" height="1000"/>${mj ? '' : '<text x="800" y="520">La tempête</text>'}</g>` : ''}</svg></div>`;
}
function planHTML(id, e) {
  const T = PLANS.tableaux[id]; if (!T || !e) return '';
  const ouvert = etatLocalVue.planVu == null ? e.id[0] === 's' && /^s\d/.test(e.id) : etatLocalVue.planVu, P = planEt(id), L = planPions(id), q = L.find(x => x.id === etatLocalVue.pion), m = { type: 'plan', id };
  return `<div class="volet-plan"><button class="b" data-act="planVoir" data-v="${ouvert ? 0 : 1}" aria-expanded="${!!ouvert}">${ouvert ? 'Replier le plan' : 'Ouvrir le plan interactif'}</button>${ouvert ? `
   <p class="petit doux">${esc(T.aide)} <b>Pour déplacer un pion&nbsp;:</b> glissez-le, ou touchez-le puis touchez sa destination.</p>${planSVG(id, true)}
   <div class="rang">${oeil(m)}<span class="petit ${estMontre(m) ? '' : 'doux'}">${estMontre(m) ? '<span class="etiq ok">Les joueurs suivent le plan</span>' : 'Montrer le plan aux joueurs'}</span>
    ${T.ver ? `<span class="sur" style="margin:0 0 0 12px">Le ver</span><button class="b petit" data-act="planVer" data-id="${id}" data-d="-1" aria-label="Le ver recule"${P.v ? '' : ' disabled'}>−</button><span class="petit">${P.v ? P.v + ' sur ' + T.ver[2] : 'absent'}</span><button class="b petit" data-act="planVer" data-id="${id}" data-d="1" aria-label="Le ver approche"${P.v >= T.ver[2] ? ' disabled' : ''}>+</button>` : ''}
    ${T.tempete ? `<button class="b petit" data-act="planTempete" data-id="${id}">${P.t ? 'Lever la tempête' : 'Lancer la tempête'}</button>` : ''}<button class="b petit ko" data-act="planZero" data-id="${id}" data-arme="Tout replacer ?">Replacer les pions</button></div>
   <div class="rang petit">${q ? `<b>${esc(q.nom)}</b> choisi. <button class="b petit" data-act="planCache" data-id="${id}" data-q="${q.id}" data-v="${q.cache ? 0 : 1}">${q.cache ? 'Révéler aux joueurs' : 'Cacher aux joueurs'}</button><button class="b petit" data-act="planLache">Annuler</button>` : L.filter(x => x.cache).map(x => `<button class="b petit" data-act="planCache" data-id="${id}" data-q="${x.id}" data-v="0">Révéler&nbsp;: ${esc(x.nom)}</button>`).join('')}</div>` : ''}</div>`;
}
// état compact pour le QR : positions dans l'ordre des pions, « . » pour la place d'origine
const planIds = id => [...PJ.map(p => p.id), ...PLANS.tableaux[id].pions.map(q => q[0])];
const planCode = id => { const P = planEt(id); return [P.v, P.t ? 1 : 0, planIds(id).map(k => P.c[k] == null ? '-' : P.c[k] ? 1 : 0).join(''), ...planIds(id).map(k => { const l = P.p[k]; return !l ? '' : typeof l === 'string' ? l : l.join('_'); })].join('.'); };
const planLire = (id, s) => { const a = String(s).split('.'), P = { v: +a[0], t: +a[1], c: {}, p: {} }; planIds(id).forEach((k, i) => { if (a[2][i] !== '-') P.c[k] = +a[2][i]; const l = a[3 + i]; if (l) P.p[k] = /_/.test(l) ? l.split('_').map(Number) : l; }); return P; };
const planPos = () => Object.fromEntries($$('#scene [data-pion]').map(n => [n.dataset.pion, n.getAttribute('transform')]));
function planGlisser(av) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const px = t => t.replace(/translate\((\S+) (\S+)\)/, 'translate($1px,$2px)'); $$('#scene [data-pion]').forEach(n => { const a = av[n.dataset.pion], b = n.getAttribute('transform'); if (a && a !== b && n.animate) n.animate([{ transform: px(a) }, { transform: px(b) }], { duration: 900, easing: 'ease-in-out' }); }); }
// sur téléphone, le plan défile en largeur : on garde sa place d'un rendu à l'autre
const planDefil = () => $$('.plan').forEach(n => { if (etatLocalVue.planX) n.scrollLeft = etatLocalVue.planX; });
document.addEventListener('scroll', ev => { const n = ev.target; if (n.classList && n.classList.contains('plan')) etatLocalVue.planX = n.scrollLeft; }, true);
{ let g = null;
  const pt = (svg, ev) => { const q = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [clamp(Math.round(q.x), 36, 1564), clamp(Math.round(q.y), 36, 950)]; };
  const poser = (id, k, xy) => { const z = planF(id).zones.map(z => [Math.hypot(z[2] - xy[0], z[3] - xy[1]), z[0]]).sort((a, b) => a[0] - b[0])[0]; etatLocalVue.pion = null; planMaj(id, P => { P.p[k] = z[0] < 125 ? z[1] : xy; }); };
  document.addEventListener('pointerdown', ev => { const s = ev.target.closest && ev.target.closest('.plan.mj svg'); if (!s || ev.button) return; const n = ev.target.closest('[data-pion]'), k = n && n.dataset.pion !== '_ver' ? n.dataset.pion : null; g = { s, n: k ? n : null, k, x: ev.clientX, y: ev.clientY, bouge: false }; if (k) ev.preventDefault(); });
  document.addEventListener('pointermove', ev => { if (!g || !g.k) return; if (!g.bouge && Math.hypot(ev.clientX - g.x, ev.clientY - g.y) < 7) return; g.bouge = true; const [x, y] = pt(g.s, ev); g.n.setAttribute('transform', `translate(${x} ${y})`); });
  document.addEventListener('pointerup', ev => { if (!g) return; const q = g; g = null; const id = q.s.dataset.plan, sel = etatLocalVue.pion;
    if (q.bouge) return poser(id, q.k, pt(q.s, ev));
    if (Math.hypot(ev.clientX - q.x, ev.clientY - q.y) > 7) return;
    if (sel && sel !== q.k && !q.k) return poser(id, sel, pt(q.s, ev));
    if (q.k) { etatLocalVue.pion = sel === q.k ? null : q.k; rendre(); } });
  document.addEventListener('pointercancel', () => { if (g && g.bouge) rendre(); g = null; });
  document.addEventListener('keydown', ev => { const n = ev.target.closest && ev.target.closest('.plan.mj [data-pion]'); if (n && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); etatLocalVue.pion = n.dataset.pion; rendre(); } }); }
function forgeEncadre(t) {
  if (ACTE.num !== 'I' || !forgeScellee()) return '';
  let h = '';
  if (FX().install === t.id) h += `<div class="encadre meca"><b>Fief tenu depuis la Forge</b>La table a choisi ce lieu à la séance zéro : la Maison le tient au début de l’acte. Ici, on ne reprend pas, on défend. Réussite : le rival renonce et le lieu reste au loup. Échec : il passe à l’ennemi (changez son état sur l’Atlas).</div>`;
  const v = vocFav(t.id);
  if (v) h += `<div class="encadre meca"><b>Vocation · ${esc(v.nom)}</b>Le Tableau touche au cœur de la vocation choisie à la Forge (${esc(v.equip)}). Difficulté du jet étendu −1, et le Trait « ${esc((MAI.traits.find(x => x.id === v.trait) || {}).nom || '')} » s’y invoque sans dépenser de jeton, une fois.</div>`;
  return h;
}
function vTableau() {
  const p = E.pilote;
  const tete = `<div class="titre-onglet"><h2>${p ? esc(nomPilote(p.cle)) : 'Tableau en cours'}</h2>
   <div class="rang" style="margin:0"><span class="sur" style="margin:0">Acte de la table</span>
    <div class="seg">${['I', 'II', 'III'].map(a => `<button ${!ACTES[a] ? 'disabled title="À venir dans la console"' : ''} aria-pressed="${E.acte === a}" ${ACTES[a] && a !== E.acte ? `data-act="acte" data-v="${a}" data-arme="${(E.transitions || {})[a] || a === 'I' ? 'Revenir à l’Acte ' + a + ' ?' : 'Passer à l’Acte ' + a + ' ?'}"` : ''}>Acte ${a}</button>`).join('')}</div>
    <button class="b" data-act="intermede">Intermède</button>
    ${p ? `<button class="b" data-act="quitterPilote">Revenir au choix</button>` : ''}</div></div>`;
  if (!p) return tete + vChoix();
  return tete + vPilote();
}
const cleJ = cle => ['prologue', 'cloture', 'epilogue'].includes(cle) ? cle + '-' + ACTE.num : cle;
const suivant = () => ({ I: 'II', II: 'III' })[ACTE.num] && ACTES[({ I: 'II', II: 'III' })[ACTE.num]] ? ({ I: 'II', II: 'III' })[ACTE.num] : null;
function nomPilote(cle) { return cle === 'navette' ? NAV().sur + ' · ' + NAV().titre : cle === 'prologue' ? 'Prologue · ' + ACTE.prologue.titre : cle === 'cloture' ? 'Clôture et Épilogue' : `Tableau ${TAB[cle].num} · ${TAB[cle].nom}`; }
function reco() { return (ACTE.ordre || ORDRE_RECO).find(id => E.tableaux[id] !== 'joue' && TAB[id] && !TAB[id].declenche && (E.lieux[id] || {}).rev !== false); }
function vChoix() {
  const r = E.tableaux[cleJ('prologue')] === 'joue' ? (NAV() && E.tableaux.navette !== 'joue' ? 'navette' : reco()) : 'prologue';
  const carteT = t => {
    const st = E.lieux[t.id] || {}, joue = E.tableaux[t.id] === 'joue';
    const cache = !st.rev;
    if (t.declenche) return `<button class="tcarte ${joue ? 'fini' : ''}" data-act="pilote" data-cle="${t.id}"><img src="${esc(imgTab(t.id))}" alt="" loading="lazy"><span><span class="sur">Tableau ${t.num} · se déclenche</span><b>${esc(t.nom)}</b><span class="petit doux">${esc(t.declenche)}</span>${joue ? '<span class="etiq ok">joué</span>' : ''}</span></button>`;
    return `<button class="tcarte ${r === t.id ? 'reco' : ''} ${joue ? 'fini' : ''}" data-act="pilote" data-cle="${t.id}"><img src="${esc(imgTab(t.id))}" alt="" loading="lazy">
     <span><span class="sur">Tableau ${t.num}${t.verrou ? ' · verrou' : ''}${ACTE.num === 'I' && FX().install === t.id && forgeScellee() ? ' · fief de la Forge' : ''}${ACTE.num === 'I' && vocFav(t.id) ? ' · vocation' : ''}</span><b>${esc(t.nom)}</b>
     <span class="etiq" style="border-color:${ETATS[st.etat] ? ETATS[st.etat][1] : ''}">${cache ? 'caché' : ETATS[st.etat] ? ETATS[st.etat][0] : ''}</span>${joue ? '<span class="etiq ok">joué</span>' : ''}${r === t.id ? '<span class="etiq vin">conseillé</span>' : ''}</span></button>`;
  };
  return `<div class="deux"><div>
   <div class="banniere"><h3>La boucle d’une séance</h3><p>Phase Intrigue (la Maison choisit et lance son jet étendu), Phase Agents (on joue le Tableau), puis Récolte. Choisissez un Tableau&nbsp;: le pilote vous mène de bout en bout.</p></div>
   <div class="choix-t" style="margin-top:14px">
    ${ACTE.num === 'I' && FORGE ? `<button class="tcarte ${forgeScellee() ? 'fini' : 'reco'}" data-act="forge"><img src="img/blason/loup-grand.png" alt="" style="object-fit:contain;background:var(--papier2)"><span><span class="sur">Séance zéro · avant tout</span><b>La Forge</b>${forgeScellee() ? `${esc(mondeNatal())} · «${NB}${esc(devise())}${NB}»<span class="etiq ok">scellée</span>` : 'La table crée le monde natal et la Maison <span class="etiq vin">à faire en premier</span>'}</span></button>` : ''}
    <button class="tcarte ${r === 'prologue' && forgeScellee() ? 'reco' : ''} ${E.tableaux[cleJ('prologue')] === 'joue' ? 'fini' : ''}" data-act="pilote" data-cle="prologue"><img src="${esc(ACTE.prologue.image)}" alt=""><span><span class="sur">Ouverture</span><b>Prologue</b>${esc(ACTE.prologue.titre)}${r === 'prologue' ? ' <span class="etiq vin">conseillé</span>' : ''}</span></button>
    ${NAV() ? `<button class="tcarte ${r === 'navette' ? 'reco' : ''} ${E.tableaux.navette === 'joue' ? 'fini' : ''}" data-act="pilote" data-cle="navette"><img src="${esc(NAV().images[0])}" alt=""><span><span class="sur">${esc(NAV().sur)}</span><b>${esc(NAV().titre)}</b>Six leçons pour apprendre les règles${r === 'navette' ? ' <span class="etiq vin">conseillé</span>' : ''}${E.tableaux.navette === 'joue' ? '<span class="etiq ok">jouée</span>' : ''}</span></button>` : ''}
    ${ACTE.tableaux.map(carteT).join('')}
    <button class="tcarte ${E.tableaux[cleJ('cloture')] === 'joue' ? 'fini' : ''}" data-act="pilote" data-cle="cloture"><img src="${esc(ACTE.cloture.image)}" alt=""><span><span class="sur">Fin de l’acte</span><b>Clôture et Épilogue</b>${esc(ACTE.epilogue.titre)}</span></button>
   </div></div>
   <div>
    <div class="carte coins"><h3>Où en est la Maison</h3>${resumeMaison()}</div>${equipesHTML()}
    <div class="spoiler"><b>Le fil de l’Acte ${ACTE.num} · réservé au MJ</b><p>${esc(ACTE.synopsis)}</p>${(ACTE.avantPropos || []).map(x => `<details><summary>${esc(x.titre)}</summary>${x.paras.map(y => `<p>${esc(y)}</p>`).join('')}</details>`).join('')}
     <details><summary>Chronologie, ce qui s’est vraiment passé</summary>${(ACTE.chronologie || []).map(x => `<p>${esc(x)}</p>`).join('')}</details></div>
   </div></div>`;
}
function resumeMaison() {
  const M = E.maison;
  return `<p><b>Statut&nbsp;:</b> ${esc((MAI.statuts.find(s => s.id === M.statut) || {}).nom)} · <b>Réserve&nbsp;:</b> ${M.res} · <b>Menace&nbsp;:</b> ${M.menace} · <b>Influence&nbsp;:</b> ${M.infl}${M.regence || ACTE.num !== 'I' ? '' : ' · <span class="etiq ko">régence non affermie : +1 aux actions de Maison</span>'}${M.separes && ACTE.num === 'I' ? ' · <span class="etiq">héritiers séparés</span>' : ''}</p>
  <p class="petit">${MAI.domaines.map(d => `${d.nom}${NB}${M.dom[d.id]}`).join(' · ')}</p>
  ${ACTE.horloges.map(h => `<div class="petit">${esc(h.nom)}${h.secret ? ' <span class="doux">(secrète)</span>' : ''} ${E.horl[h.id]}/${h.seg}</div><div class="horloge" style="margin-bottom:6px">${Array.from({ length: h.seg }, (_, i) => `<button class="${i < E.horl[h.id] ? 'on' : ''}" data-act="horl" data-id="${h.id}" data-n="${i + 1}" aria-label="${esc(h.nom)} ${i + 1}"></button>`).join('')}</div>`).join('')}`;
}

// --------- étapes du pilote
function forgeRappel() { return ACTE.num === 'I' && FORGE && !forgeScellee() ? '<div class="spoiler"><b>Séance zéro</b>La Maison n’est pas encore scellée. La campagne commence par la Forge : <button class="b petit" data-act="forge">Ouvrir la séance zéro</button></div>' : ''; }
function etapes(cle) {
  if (cle === 'navette') return navEtapes();
  if (cle === 'prologue') {
    const parts = morceaux(LU(ACTE.prologue).lire);
    return [{ id: 'ouv', nom: 'Ouverture', auto: { type: 'image', src: ACTE.couverture, legende: 'Des Cendres au Sang · Acte ' + ACTE.num } },
      ...parts.map((_, i) => ({ id: 'p' + i, nom: 'Récit ' + (i + 1), auto: { type: 'recit', id: 'prologue', sub: i, acte: ACTE.num } })),
      { id: 'lancer', nom: ACTE.num === 'I' ? 'Lancer la campagne' : 'Lancer l’Acte ' + ACTE.num }];
  }
  if (cle === 'cloture') {
    const parts = morceaux(ACTE.epilogue.lire);
    return [{ id: 'clo', nom: 'Clôture', auto: ACTE.cloture.lire && ACTE.cloture.lire.length ? { type: 'recit', id: 'cloture', sub: 0, acte: ACTE.num } : null }, ...(ACTE.cloture.lire && ACTE.cloture.lire.includes('◈') ? morceaux(ACTE.cloture.lire).slice(1).map((_, i) => ({ id: 'q' + (i + 1), nom: 'Clôture ' + (i + 2), auto: { type: 'recit', id: 'cloture', sub: i + 1, acte: ACTE.num } })) : []), ...(ACTE.num === 'I' ? [{ id: 'ame', nom: 'L’âme de la Maison' }] : []),
      ...parts.map((_, i) => ({ id: 'e' + i, nom: 'Épilogue ' + (i + 1), auto: { type: 'recit', id: 'epilogue', sub: i, acte: ACTE.num } })), { id: 'fin', nom: 'Fin de l’acte' }];
  }
  const t = TAB[cle];
  return [{ id: 'ouv', nom: 'Ouverture', auto: { type: 'tableau', id: cle, sub: 'ouverture' } },
    ...(LU(t).lire.includes('◈') ? morceaux(LU(t).lire).map((_, k) => ({ id: k ? 'lire' + k : 'lire', nom: k ? 'À lire ' + (k + 1) : 'À lire', auto: { type: 'tableau', id: cle, sub: 'lire', part: k } })) : [{ id: 'lire', nom: 'À lire', auto: { type: 'tableau', id: cle, sub: 'lire' } }]),
    { id: 'intrigue', nom: t.intrigue && t.intrigue.dp ? 'Phase Intrigue' : (t.intrigue && t.intrigue.titre) || 'Phase Intrigue' },
    ...t.scenes.map((s, i) => ({ id: 's' + i, nom: s.titre })),
    ...(t.scenes.length ? [] : [{ id: 's0', nom: 'Les jets' }]),
    ...(t.choixOpts ? [{ id: 'choix', nom: 'Le choix' }] : []),
    { id: 'compli', nom: 'Complications' }, { id: 'recolte', nom: 'Récolte' }];
}
const LU = o => E.integral && o.integral ? { lire: o.integral, images: o.imagesIntegral || o.images, titres: o.titresIntegral || o.titres } : o;
const cleLu = o => E.integral && o.integral ? '.integral' : '.lire';
function partieLire(t, k) { const l = LU(t).lire || []; return l.includes('◈') ? morceaux(l)[k] || [] : l; }
function morceaux(lst) { const r = [[]]; lst.forEach(p => { if (p === '◈') r.push([]); else r[r.length - 1].push(p); }); return r.filter(x => x.length); }
function vPilote() {
  const p = E.pilote, et = etapes(p.cle), i = clamp(p.etape, 0, et.length - 1), e = et[i];
  const nav = `<div class="etapes">${et.map((x, k) => `<button class="${k === i ? 'cour' : k < i ? 'fait' : ''}" data-act="etape" data-n="${k}">${k + 1}. ${esc(x.nom)}</button>`).join('')}</div>`;
  const bas = `<div class="rang">${i > 0 ? `<button class="b" data-act="etape" data-n="${i - 1}">Étape précédente</button>` : ''}
   ${i < et.length - 1 ? `<button class="b plein" data-act="etape" data-n="${i + 1}">Étape suivante${et[i + 1].auto ? ' · projetée' : ''}</button>` : ''}</div>`;
  const montreIci = e.auto && estMontre(e.auto) ? '<span class="annonce">Projetée aux joueurs</span>' : (e.auto ? `<div class="rang">${oeil(e.auto)}<span class="petit doux">Projeter de nouveau</span></div>` : '');
  let corps;
  if (p.cle === 'navette') corps = etapeNavette(e);
  else if (p.cle === 'prologue') corps = etapeRecit(e, i);
  else if (p.cle === 'cloture') corps = etapeCloture(e, i);
  else corps = etapeTableau(TAB[p.cle], e);
  return nav + `<div class="carte coins">${montreIci}${corps}${planHTML(p.cle, e)}${bas}</div>` + (expert() && TAB[p.cle] ? `<details class="volet exp"><summary>Fiche complète du Tableau (micro-gestion)</summary><div>${ficheTableau(TAB[p.cle])}</div></details>` : '');
}
function consigne(l) { return `<div class="consigne"><ol>${l.map(x => `<li>${x}</li>`).join('')}</ol></div>`; }
function lireBloc(titre, paras, cle) { return `<div class="lire"><b>${esc(titre)}</b>${paras.map((x, k) => ed(cle + '.' + k, x)).join('')}</div>`; }

function etapeRecit(e, i) {
  const P = ACTE.prologue, parts = morceaux(LU(P).lire);
  if (e.id === 'ouv') return forgeRappel() + consigne(['Lancez le générique de l’acte, puis laissez la couverture à l’écran.', ACTE.num === 'I' ? 'Présentez la table&nbsp;: une Maison mineure, un deuil, un nom trop lourd.' : 'Rappelez où en est la Maison, puis laissez le récit faire le reste.', 'Passez au récit quand le silence s’installe.'])
    + `<div class="pilote"><img class="illus" src="${esc(ACTE.couverture)}" alt=""><div><p><a class="b" href="${esc(ACTE.generique)}" target="_blank" rel="noopener">♪ Générique (YouTube)</a></p><p class="doux">Ambiance conseillée pour le Prologue&nbsp;: « ${esc(P.ambiance)} » (Tabletop Audio).</p><div class="rang"><button class="b" data-act="ambiance" data-v="${esc(P.ambiance)}">Noter cette ambiance</button></div><p class="petit doux">Mots clés de l’illustration&nbsp;: ${esc(P.motscles)}</p></div></div>`;
  if (e.id === 'lancer') return consigne(['Lisez le conseil ci-dessous pour vous, pas pour la table.', 'Vérifiez dans Maisonnée qui joue&nbsp;: l’amorce compte ' + quota() + ' jeton' + (quota() > 1 ? 's' : '') + ' par agent joué.', NAV() ? 'Amorcez la réserve&nbsp;: la leçon du Mélange s’en servira. Puis embarquez sur la Hayate.' : 'Amorcez la réserve, puis passez au Tableau I.'])
    + forgeRappel() + `<div class="encadre"><b>${ACTE.num === 'I' ? 'Lancer la campagne' : 'Lancer l’Acte ' + ACTE.num}</b>${ed(cleJ('prologue') + '.conseil', P.conseil)}</div>${repriseHTML()}
    <p>Agents joués&nbsp;: <b>${joues().map(p => esc(p.nom)).join(', ') || 'aucun'}</b>, soit une amorce de <b>${joues().length * quota()}</b>${NB}jeton${joues().length * quota() > 1 ? 's' : ''}.</p>
    <div class="rang">${E.maison.amorce ? '<span class="etiq ok">Réserve amorcée</span>' : `<button class="b plein" data-act="amorce" data-arme="Confirmer l’amorce ?">Amorcer la réserve (${joues().length * quota()})</button>`}
    ${NAV() ? '<button class="b ok" data-act="enchainer" data-cle="prologue" data-v="navette">Prologue joué, embarquer sur la Hayate</button><button class="b" data-act="finTableau" data-cle="prologue">Choisir un Tableau</button>' : '<button class="b ok" data-act="finTableau" data-cle="prologue">Prologue joué, choisir un Tableau</button>'}</div>` + (ACTE.num === 'I' ? distribution() : '');
  const k = +e.id.slice(1), txt = parts[k];
  return consigne([k === 0 ? 'Lisez à voix haute, lentement&nbsp;: le texte est projeté en même temps.' : 'Continuez la lecture. Chaque passage est projeté à son tour.', ACTE.num === 'I' ? 'Ne commentez rien&nbsp;: le Prologue installe le deuil et l’enjeu du nom.' : 'Ne commentez rien&nbsp;: le Prologue installe la cage dorée et la chaleur d’Arrakis.', `Passage ${k + 1} sur ${parts.length}.`])
    + lireBloc(LU(P).titres && LU(P).titres[k] ? LU(P).titres[k] : 'À lire aux joueurs', txt, cleJ('prologue') + cleLu(P) + '.' + k);
}
function etapeCloture(e) {
  const C = ACTE.cloture, Ep = ACTE.epilogue, parts = morceaux(Ep.lire);
  if (e.id === 'clo') return C.lire && C.lire.length ? consigne(['Lisez la Clôture&nbsp;: elle est projetée.', 'Rappelez à la table ce qu’elle tient entre les mains.', 'Passez au choix de la Cache.']) + lireBloc('À lire aux joueurs', morceaux(C.lire)[0], cleJ('cloture') + '.lire' + (C.lire.includes('◈') ? '.0' : '')) + `<div class="spoiler"><b>${esc(C.conseilTitre || 'Le choix qui ouvre l’acte suivant')}</b>${ed(cleJ('cloture') + '.conseil', C.conseil)}</div>`
    : consigne(['Lisez pour vous le déclencheur ci-dessous.', 'Vérifiez l’horloge qui ouvre la Clôture.', 'Passez à l’Épilogue&nbsp;: il est projeté passage par passage.']) + `<div class="spoiler"><b>${esc(C.titre)}</b>${ed(cleJ('cloture') + '.conseil', C.conseil)}</div>${C.horloge ? `<p>« ${esc(HORL[C.horloge].nom)} »&nbsp;: <b>${E.horl[C.horloge]}/${HORL[C.horloge].seg}</b>${E.horl[C.horloge] >= HORL[C.horloge].seg ? ' <span class="etiq vin">pleine, la Clôture s’ouvre</span>' : ''}</p>` : ''}`;
  if (e.id[0] === 'q') { const k = +e.id.slice(1); return consigne(['Continuez la Clôture&nbsp;: la page est projetée.']) + lireBloc('À lire aux joueurs', morceaux(C.lire)[k], cleJ('cloture') + '.lire.' + k); }
  if (e.id === 'ame') {
    const v = E.maison.ame;
    const opts = [['garder', 'Garder la preuve', 'un levier permanent, mais une cible dans le dos'], ['monnayer', 'La monnayer aux Harkonnen', 'promotion accélérée, au prix d’entériner le meurtre du père'], ['transmettre', 'La transmettre à un tiers', 'Bene Gesserit, CHOM ou Landsraad']];
    return consigne(['Laissez la table trancher, sans l’aider.', 'Notez la voie choisie&nbsp;: elle rouvrira à l’Acte II et à l’Acte III.', 'Pour « Monnayer », la console comble « Faveur harkonnen ».'])
      + `<div class="grille">${opts.map(([id, n, d]) => `<div class="carte ${v === id ? 'coins' : ''}"><h4>${n}</h4><p class="petit">${d}.</p>${v === id ? '<span class="etiq vin">voie choisie</span>' : v ? '' : `<button class="b" data-act="ame" data-v="${id}">Noter ce choix</button>`}</div>`).join('')}</div>
      ${v ? `<div class="rang"><button class="b ko petit" data-act="annulerAme" data-arme="Annuler ce choix ?">Annuler le choix</button></div>` : ''}`;
  }
  if (e.id === 'fin') return consigne(['Lancez le générique de fin.', ACTE.num === 'I' ? 'Laissez l’homme sur la dune à l’écran le temps du générique.' : 'Laissez la tempête à l’écran le temps du générique.', suivant() ? 'Passez ensuite à l’Acte ' + suivant() + '&nbsp;: la réserve restante devient progression.' : 'C’est la fin de la trilogie.'])
    + `<div class="rang"><a class="b" href="${esc(ACTE.generique)}" target="_blank" rel="noopener">♪ Générique de fin</a><button class="b" data-act="intermede">Intermède</button><button class="b ok" data-act="finTableau" data-cle="cloture">Acte ${ACTE.num} terminé</button>${suivant() ? `<button class="b plein" data-act="acte" data-v="${suivant()}" data-arme="Passer à l’Acte ${suivant()} ?">Passer à l’Acte ${suivant()}</button>` : ''}</div>`;
  const k = +e.id.slice(1);
  return consigne(['Lisez l’Épilogue en générique de fin&nbsp;: chaque passage est projeté.', k === parts.length - 1 ? 'Dernier passage&nbsp;: les joueurs savent, les agents non. Laissez le silence.' : 'Un personnage par passage.', `Passage ${k + 1} sur ${parts.length}.`])
    + lireBloc('À lire aux joueurs', parts[k], cleJ('epilogue') + '.lire.' + k);
}

// --------- héritiers séparés : deux équipes menées en parallèle
const EQ0 = { shizu: 'shizu', zafir: 'shizu', akira: 'shizu', jiro: 'jiro', natalia: 'jiro', alice: 'jiro' };
const equipe = id => id === 'shizu' || id === 'jiro' ? id : (E.equipes || {})[id] || EQ0[id];
const enEquipes = () => !!E.maison.separes && ACTE.num === 'I' && E.joues.shizu && E.joues.jiro;
function equipesHTML(t) {
  if (!enEquipes()) return '';
  const G = k => joues().filter(p => equipe(p.id) === k);
  const col = k => `<div><p style="margin:0"><b>Équipe de ${nomPJ(k)}</b></p>${G(k).map(p => `<div class="rang" style="justify-content:space-between;margin:2px 0"><span>${esc(p.nom)}</span>${p.id === k ? '' : `<button class="b petit" data-act="equipe" data-id="${p.id}" data-v="${k === 'shizu' ? 'jiro' : 'shizu'}">→ ${k === 'shizu' ? 'Jiro' : 'Shizu'}</button>`}</div>`).join('')}</div>`;
  let sc = '';
  if (t && t.scenes.length) { const n = { shizu: 0, jiro: 0 };
    sc = `<p class="petit" style="margin-bottom:2px"><b>Qui mène quoi ici</b></p>${t.scenes.map((x, i) => { const pj = ((t.jets[i] || {}).pj || []).filter(id => E.joues[id]), a = pj.filter(id => equipe(id) === 'shizu').length, b = pj.length - a; const k = a === b ? (n.shizu <= n.jiro ? 'shizu' : 'jiro') : a - n.shizu > b - n.jiro ? 'shizu' : 'jiro'; n[k]++; return `<p class="petit" style="margin:0">${esc(x.titre)}&nbsp;: <b>équipe de ${nomPJ(k)}</b></p>`; }).join('')}
     ${t.pnj.length ? `<p class="petit">Seconds rôles à confier aux joueurs de l’autre équipe&nbsp;: ${t.pnj.filter(id => id !== 'vunt').map(id => esc(PNJ[id].nom)).join(', ') || 'un garde, un témoin, un vassal'}. Donnez-leur la présence et la voix du personnage, jamais ses secrets.</p>` : ''}`; }
  return `<div class="encadre"><b>Héritiers séparés · deux équipes</b><p class="petit">Tout le monde joue à chaque séance. Alternez&nbsp;: une scène pour une équipe, une scène pour l’autre, et coupez au moment où la tension monte.</p><div class="deux" style="gap:14px">${col('shizu')}${col('jiro')}</div>${sc}</div>`;
}

// --------- scène d'introduction : la Hayate
function navEtapes() {
  const N = NAV(), R = k => ({ type: 'recit', id: 'navette', sub: k, acte: 'I' });
  return [{ id: 'ouv', nom: 'Ouverture', auto: { type: 'image', src: N.image, legende: N.sur + ' · ' + N.titre } },
    { id: 'r0', nom: N.titres[0], auto: R(0) }, { id: 'r1', nom: N.titres[1], auto: R(1) },
    ...N.lecons.map((L, k) => ({ id: 'l' + k, nom: 'Leçon ' + (k + 1) + ' · ' + L.titre, auto: { type: 'regle', id: k } })),
    { id: 'pose', nom: 'L’atterrissage', auto: { type: 'navpiste' } },
    { id: 'r2', nom: N.titres[2], auto: R(2) },
    { id: 'choix', nom: 'Les deux héritiers' }, { id: 'fin', nom: 'La Maison est rentrée' }];
}
// un geste par agent : on n'en donne deux à personne tant qu'un autre attend ; l'aide revient à la table s'il ne reste personne
function navRoles() {
  const la = joues().map(p => p.id), pris = {}, r = {}, L = NAVD().lecons;
  const seules = L.filter(x => !x.commune);
  seules.forEach(x => { const id = x.pj.find(k => la.includes(k) && !pris[k]); if (id) { r[x.id] = id; pris[id] = 1; } });
  seules.filter(x => !r[x.id]).forEach(x => { const id = la.find(k => !pris[k]) || x.pj.filter(k => la.includes(k)).sort((a, b) => pris[a] - pris[b])[0] || la.sort((a, b) => (pris[a] || 0) - (pris[b] || 0))[0]; if (id) { r[x.id] = id; pris[id] = (pris[id] || 0) + 1; } });
  L.filter(x => x.commune).forEach(x => { r[x.id] = la.find(k => !pris[k]) || null; });
  return r;
}
function navAgent(L) { const id = navRoles()[L.id], p = PJID[id || L.pj[0]]; return { id, p, tous: !id && !!L.commune && joues().length > 0, c: p.competences[L.comp] || [0, ''] }; }
function navPiste(clic) {
  const N = NAVD(), s = E.navette || {};
  return ['tenue', 'chute'].map(k => { const P = N.piste[k], v = s[k] || 0;
    return `<div class="${clic ? 'petit' : ''}" style="margin-top:8px"><b>${esc(P.nom)}</b> ${v}/${P.seg}${k === 'chute' ? '<span class="doux"> · à ' + P.seg + ', l’impact</span>' : '<span class="doux"> · à ' + P.seg + ', la navette est posée</span>'}</div>
     <div class="horloge ${k === 'chute' ? 'chute' : 'tenue'}" style="max-width:560px">${Array.from({ length: P.seg }, (_, i) => `<button ${clic ? `data-act="navPas" data-k="${k}" data-n="${i + 1}"` : 'tabindex="-1"'} class="${i < v ? 'on' : ''}" aria-label="${esc(P.nom)} ${i + 1}"></button>`).join('')}</div>`; }).join('');
}
function navOps(cle, ch) {
  const N = NAVD(), k = cle.split(':')[1];
  if (k === 'jeton') return [['res', -1], ['menace', 1]];
  if (k === 'pose') return N.pose.ops[ch] || [];
  if (k === 'choix') return N.choix.ops[ch] || [];
  const L = N.lecons.find(x => x.id === k); return ((L || {}).ops || {})[ch] || [];
}
function navSeuils(a, L, prs) { return `<p class="petit"><b>Seuils de ${esc(a.p.nom.split(' ')[0])} en ${COMPN[L.comp]}</b> (${a.c[0]})${a.c[1] ? ` · Spécialisation&nbsp;: ${esc(a.c[1])}` : ''}</p>
         <table class="tab petit">${prs.map(([id, [v, m]]) => `<tr${L.princ.includes(id) ? ' class="conseil"' : ''}><td>${PRINN[id]}${L.princ[0] === id ? ' <span class="etiq vin">conseillé</span>' : ''}</td><td class="n">${a.c[0]} + ${v} = <b>${a.c[0] + v}</b></td><td>${m ? '« ' + esc(m) + ' »' : ''}</td></tr>`).join('')}</table>`; }
function etapeNavette(e) {
  const N = NAV(), parts = morceaux(N.lire);
  if (e.id === 'ouv') {
    const lignes = N.lecons.map((L, k) => { const a = navAgent(L); return `<tr><td>${k + 1}. ${esc(L.titre)}</td><td>${esc(L.geste)}</td><td>${a.tous ? 'Toute la table' : a.id ? esc(a.p.nom) : '<span class="doux">aucun agent joué</span>'}</td></tr>`; }).join('');
    return consigne(['Vérifiez dans Maisonnée qui joue&nbsp;: la console confie chaque leçon au bon agent.', 'L’image du spatioport est projetée. Lancez l’ambiance.', 'Passez à l’embarquement&nbsp;: le texte est projeté.'])
      + `<div class="pilote"><img class="illus" src="${esc(N.images[0])}" alt=""><div>${N.ouverture.map((x, kx) => `<p>${e2('nav/ouverture/' + kx, x)}</p>`).join('')}
       <p><b>Ambiance&nbsp;:</b> « ${esc(N.ambiance)} » <span class="doux">(Tabletop Audio)</span> <button class="b petit" data-act="ambiance" data-v="${esc(N.ambiance)}">Noter cette ambiance</button></p></div></div>
       ${surTable('navette')}<h3>Qui fait quoi</h3><table class="tab"><tr><th>Leçon</th><th>Geste</th><th>Agent</th></tr>${lignes}</table>
       <div class="rang"><span class="petit doux">Compteurs de la scène</span><button class="b petit ko" data-act="navZero" data-arme="Remettre la scène à zéro ?">Remettre à zéro</button></div>`;
  }
  if (e.id[0] === 'r') {
    const k = +e.id.slice(1);
    const cons = [['Lisez lentement&nbsp;: le texte est projeté.', 'Personne ne joue encore&nbsp;: laissez la table regarder sa famille monter à bord.', 'Passez à l’alerte.'],
      ['Lisez jusqu’à la dernière phrase, puis taisez-vous.', 'Figez le temps&nbsp;: chaque leçon qui suit est un plan de la même minute.', 'Passez à la première leçon&nbsp;: la règle est projetée.'],
      ['Lisez le retour au Donjon.', E.faits['navette:pose'] && E.faits['navette:pose'].choix === 'dure' ? 'La navette s’est écrasée&nbsp;: dites « Elle tombe dans les éboulis, à cent pas des marches » à la place de la deuxième phrase.' : 'Si la navette s’est écrasée, remplacez la deuxième phrase par la chute dans les éboulis.', 'Passez au choix des deux héritiers.']][k];
    return consigne(cons) + lireBloc(N.titres[k], parts[k], 'navette-I.lire.' + k);
  }
  if (e.id[0] === 'l') {
    const k = +e.id.slice(1), L = N.lecons[k], a = navAgent(L), off = E.systeme === 'officiel';
    const R = off && L.regleOff ? L.regleOff : L.regle;
    const prs = Object.entries(a.p.principes).sort((x, y) => (L.princ.indexOf(x[0]) + 1 || 9) - (L.princ.indexOf(y[0]) + 1 || 9));
    const libs = { r: 'Réussite', ...(L.ops && L.ops.m ? { m: 'Réussite mitigée' } : {}), e: 'Échec' };
    return consigne([esc(L.mj), 'La règle est projetée&nbsp;: lisez-la avec le joueur, puis faites lancer.', L.piste ? 'Reportez les succès sur le compteur&nbsp;; avancez La chute à chaque tour.' : 'Cliquez l’issue&nbsp;: la console l’applique une seule fois.'])
      + `<div class="pilote"><div>
        <div class="rang" style="align-items:center;flex-wrap:nowrap">${a.tous ? '' : visage(a.p)}<div><div class="sur">Leçon ${k + 1} sur ${N.lecons.length} · ${esc(L.titre)}</div><h3 style="margin:2px 0">${esc(L.geste)}</h3><p class="petit">${a.tous ? 'Toute la table&nbsp;: un agent différent aide à chaque tour' : esc(a.p.nom)}</p></div></div>
        <p><i>${e2(`nav/lecons/${k}/fiction`, L.fiction)}</i></p>
        <div class="encadre meca"><b>Le jet</b><p>${e2(`nav/lecons/${k}/jet`, L.jet)}</p>
         ${a.tous ? `<table class="tab petit">${joues().map(q => `<tr><td>${esc(q.nom.split(' ')[0])}</td><td class="n">${COMPN[L.comp]} ${q.competences[L.comp][0]} + ${PRINN[L.princ[0]]} ${q.principes[L.princ[0]][0]} = <b>${q.competences[L.comp][0] + q.principes[L.princ[0]][0]}</b></td></tr>`).join('')}</table>` : navSeuils(a, L, prs)}
         ${L.diff != null ? `<p class="petit">Difficulté&nbsp;: <b>${L.diff}</b>${L.trait ? ` (${L.diff - 1} avec le Trait ${esc(L.trait)})` : ''}</p>` : ''}</div>
        <div class="encadre"><b>La règle projetée${off && L.regleOff ? ' · Agents de Dune' : ''}</b><ol>${R.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>
       </div><div>
        ${L.issues ? Object.keys(libs).map(c => L.issues[c] ? `<p class="fx"><b>${libs[c]}&nbsp;:</b> ${esc(L.issues[c])}</p>` : '').join('') + boiteResultat('navette:' + L.id, L.ops, libs) : ''}
        ${L.jeton ? `<div class="encadre meca"><b>Le jeton de Mélange</b><p class="petit">Réserve commune&nbsp;: <b>${E.maison.res}</b> · Menace&nbsp;: <b>${E.maison.menace}</b>${E.maison.amorce ? '' : ' <span class="etiq ko">réserve non amorcée</span>'}</p>${boiteResultat('navette:jeton', { d: [['res', -1], ['menace', 1]] }, { d: 'Dépenser un jeton' })}</div>` : ''}
        <div class="carte">${navPiste(true)}</div>
       </div></div>`;
  }
  if (e.id === 'pose') {
    const s = E.navette || {}, t = s.tenue || 0, c = s.chute || 0, P = N.pose;
    const verdict = t >= N.piste.tenue.seg ? 'La navette est tenue&nbsp;: elle se pose sur l’éperon.' : c >= N.piste.chute.seg ? 'La chute est pleine&nbsp;: la Hayate s’écrase dans les éboulis.' : 'Ni l’un ni l’autre n’est plein&nbsp;: faites encore lancer le pilote, La chute avance à chaque tour.';
    return consigne(['Le compteur et l’horloge sont projetés&nbsp;: la table voit la course.', 'Faites lancer le pilote jusqu’à ce que l’un des deux soit plein.', 'Notez l’issue&nbsp;: la console l’applique une seule fois.'])
      + `<div class="deux"><div class="carte coins">${navPiste(true)}<p style="margin-top:12px"><b>${verdict}</b></p></div><div><p>${e2('nav/pose/texte', P.texte)}</p>
       ${Object.keys(P.lib).map(c => `<p class="fx"><b>${esc(P.lib[c])}&nbsp;:</b> ${esc(P.fx[c])}</p>`).join('')}${boiteResultat('navette:pose', P.ops, P.lib)}</div></div>`;
  }
  if (e.id === 'choix') {
    const C = N.choix, lib = Object.fromEntries(C.opts.map(o => [o.id, o.nom]));
    return consigne(['Ce n’est pas un jet&nbsp;: c’est la première décision de la Maison.', 'Laissez la table débattre, puis notez ce qu’elle décide.', 'Annuler demande deux clics.'])
      + `<p><i>${e2('nav/choix/intro', C.intro)}</i></p><div class="spoiler"><b>Pour le MJ</b>${e2('nav/choix/conseil', C.conseil)}</div>
       <div class="grille">${C.opts.map(o => `<div class="carte"><h4>${esc(o.nom)}</h4><p class="petit">${esc(o.texte)}</p><p class="fx">${esc(fxTexte(C.ops[o.id]))}</p></div>`).join('')}</div>${boiteResultat('navette:choix', C.ops, lib)}
       <details class="spoiler"><summary>Ce que les agents peuvent apprendre</summary>${N.indices.map(x => `<p>${esc(x)}</p>`).join('')}</details>
       <details class="spoiler"><summary>Ce qui s’est vraiment passé · MJ seul</summary><p>${esc(N.verite)}</p></details>`;
  }
  return consigne(['Rendez la main à la table&nbsp;: les règles sont posées.', 'Ouvrez le premier Conseil au Donjon, ou laissez les joueurs choisir leur cible sur l’Atlas.', 'Le pilote vous suit de Tableau en Tableau.'])
    + `<div class="encadre"><b>La Maison est rentrée</b>${e2('nav/liberte', N.liberte)}${E.maison.separes ? ' Les héritiers voyagent désormais séparément.' : ''}</div>${equipesHTML()}
     <div class="rang"><button class="b plein" data-act="enchainer" data-cle="navette" data-v="donjon">Scène jouée, ouvrir le Tableau I</button><button class="b ok" data-act="finTableau" data-cle="navette">Scène jouée, choisir un Tableau</button></div>`;
}

// boîte de jet selon le système
function noteSysteme(duel) {
  if (E.systeme === 'officiel') return duel ? 'Les Agents de Dune&nbsp;: résolvez en conflit de duel selon le livre de base.' : 'Les Agents de Dune&nbsp;: 2d20 et d20 achetés (5 au plus), seuil Compétence + Principe&nbsp;; avec Spécialisation, chaque dé ≤ Compétence vaut 2 succès&nbsp;; succès en trop = Impulsion.';
  return duel ? 'Système Mélange&nbsp;: duel en tâche étendue opposée, Garde 6 (premier sang) ou 9 (décisif), passes à difficulté 1, botte à difficulté 3 (manuel, §6.4).' : 'Système Mélange&nbsp;: 2d20, seuil Compétence + Principe&nbsp;; un 1 vaut 2 succès si une Spécialisation ou la Maxime s’applique&nbsp;; un 20 = complication (rachat&nbsp;: 1 jeton).';
}
function pnjDuJet(t, j) { return t.pnj.filter(id => j.texte.includes(PNJ[id].nom.split(' ').pop()) || j.titre.includes(PNJ[id].nom.split(' ').pop())); }
const LIB_CHOIX = { majeure: 'réussite majeure ou magistrale', mineure: 'réussite mineure', echec: 'échec', r: 'réussite', e: 'échec' };
function gestesHTML(t) {
  if (!t.gestes || !t.gestes.length) return '';
  return `<div class="encadre meca"><b>Gestes de l’acte</b><p class="petit doux">Chaque geste s’applique une fois par clic&nbsp;; le dernier s’annule en deux clics.</p>${t.gestes.map(g => {
    const cles = Object.keys(E.faits).filter(k => k.startsWith(`${t.id}:g:${g.id}:`)).sort((a, b) => E.faits[a].ts - E.faits[b].ts), n = cles.length, der = cles[n - 1];
    return `<div class="rang" style="justify-content:space-between;border-bottom:1px solid var(--filet);padding:4px 0"><span>${esc(g.nom)} <span class="petit doux">${esc(fxTexte(g.ops))}</span>${n ? ` <span class="etiq vin">${g.repete ? '×' + n : 'fait'}</span>` : ''}</span>
     <span>${!n || g.repete ? `<button class="b petit" data-act="geste" data-t="${t.id}" data-g="${g.id}">${n && g.repete ? 'Encore' : 'Noter'}</button>` : ''}${n ? ` <button class="b petit ko" data-act="annuler" data-cle="${esc(der)}" data-arme="Annuler le dernier ?">Annuler</button>` : ''}</span></div>`; }).join('')}</div>`;
}
function forgeManque() {
  const F = FX(), m = [];
  if (!(F.monde || '').trim()) m.push('le nom du monde natal'); if (!(F.devise || '').trim()) m.push('la devise'); if (!F.env) m.push('l’environnement');
  if ((F.wtraits || []).length < 2) m.push('deux traits du monde'); if (!F.install) m.push('la seconde installation'); if (!F.voc) m.push('la vocation'); if (!F.libre) m.push('le point libre de Domaine');
  return m;
}
function forgeDomaines() { const F = FX(), b = { ...FORGE.base }, v = FORGE.vocs.find(x => x.id === F.voc); if (v) b[v.dom] += 1; if (F.libre && b[F.libre] < 2) b[F.libre] += 1; return b; }
function forgeOps() {
  if (forgeManque().length) return null;
  const F = FX(), v = FORGE.vocs.find(x => x.id === F.voc), D = forgeDomaines();
  return [...Object.entries(D).map(([k, n]) => ['domFixe', k, n]), ['trait', 'lignee'], ['trait', 'loup'], ['trait', v.trait], ...(F.opt ? [['trait', F.opt]] : []), ['spec', F.voc], ['lieu', F.install, 'nagara'], ['rev', F.install]];
}
function decoderForge(c) { try { const m = c.match(/NAGARA1[.:](.+)$/); if (!m) return null; const o = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))))); const inst = FORGE.installs.find(i => i.nom === o.i || i.tableau === o.i);
  const D = o.d || {}, b = { ...FORGE.base }, v = FORGE.vocs.find(x => x.id === o.v); if (v) b[v.dom] += 1; const libre = Object.keys(b).find(k => (D[k] || 0) > b[k]) || null;
  const opt = o.o ? (o.o.startsWith('Héritage') ? 'heritage' : ({ 'Le sang ancien': 'sangancien', 'Patience de pierre': 'patience', 'Réseau d’anciens vassaux': 'vassaux', "Réseau d'anciens vassaux": 'vassaux' })[o.o] || null) : null;
  return { monde: o.w || '', devise: o.m || '', env: o.e || null, wtraits: (o.t || []).map(t => t.replace(/'/g, '’')), install: inst ? inst.tableau : null, voc: o.v || null, libre, opt, heritage: o.o && o.o.startsWith('Héritage') ? o.o.replace(/^Héritage : /, '') : '' }; } catch (e) { return null; } }
const ENV_DESC = { forge: 'un monde-forge au ciel d’ardoise, dont les fonderies ne s’éteignent jamais', mers: 'un archipel sombre d’îles-citadelles posées sur un océan de saumure minérale', steppe: 'une steppe de vents sans fin, où l’on apprend à tenir debout avant de marcher', jardin: 'un monde-jardin de vergers en terrasses, rare clémence dans l’Imperium', toundra: 'une toundra de fer, gel perpétuel et mines profondes', canyons: 'un dédale de cités-canyons creusées à l’abri des tempêtes' };
function forgeTextes() {
  const F = FX(), v = FORGE.vocs.find(x => x.id === F.voc), w = mondeNatal() || 'ce monde', e = FORGE.envs.find(x => x.id === F.env), ins = FORGE.installs.find(x => x.tableau === F.install);
  const tr = (F.wtraits || []).length ? F.wtraits.join(' et ').toLowerCase() : 'ses rudesses propres';
  return [
    ['Présentation', (F.intro || '').trim() || `${w} est ${e ? ENV_DESC[e.id] : 'un monde des marges de l’Imperium'}. Berceau de la Maison Nagara, ce monde sans prestige tient sa valeur d’une seule chose : ${v ? v.res : 'sa ressource'}, assez pour qu’on le convoite, trop peu pour qu’on le protège.`],
    ['Histoire', `Fief de la Maison Nagara depuis des générations, ${w} a grandi à l’écart des grandes querelles. La mort du Comte sur Arrakis et la régence de la Comtesse ouvrent l’heure la plus incertaine de son histoire : celle où une Maison décide de se relever, ou de disparaître.`],
    ['Culture', `On y respecte la lame, la parole donnée et la patience. ${tr.charAt(0).toUpperCase() + tr.slice(1)} ont façonné un peuple sobre et endurant, fidèle au loup d’argent.`],
    ['Lieux importants', `La Maison ne tient plus que deux bastions : le Donjon ancestral${ins ? ', et ' + ins.nom.toLowerCase() : ''}. Tout le reste de ${w} est passé aux mains de Maisons rivales, promptes à profiter de la mort du Comte.`]];
}
function forgeFiche(proj) {
  const F = FX(), v = FORGE.vocs.find(x => x.id === F.voc), e = FORGE.envs.find(x => x.id === F.env), ins = FORGE.installs.find(x => x.tableau === F.install), D = forgeDomaines();
  const traits = ['Lignée acculée', 'Le loup ne meurt pas', ...(v ? [(MAI.traits.find(x => x.id === v.trait) || {}).nom] : []), ...(F.opt ? [F.opt === 'heritage' ? 'Héritage du monde natal' : (MAI.traits.find(x => x.id === F.opt) || {}).nom] : [])];
  return `<div class="fiche-forge ${proj ? 'proj-fiche' : ''}"><div class="rang" style="flex-wrap:nowrap;align-items:center"><img src="img/blason/ecu.webp" alt="" style="height:90px"><div><div class="sur">Registre du Landsraad · fiche de Maison</div><h2 style="margin:0">Maison Nagara${mondeNatal() ? ' de ' + esc(mondeNatal()) : ''}</h2>${devise() ? `<p class="devise" style="text-align:left;margin:4px 0">«${NB}${esc(devise())}${NB}»</p>` : '<p class="doux">La devise reste à choisir.</p>'}</div></div>
   <div class="grille" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr));margin-top:10px">
    <div><b>Environnement</b><br>${e ? esc(e.nom) : '<span class="doux">à choisir</span>'}<br><b>Traits du monde</b><br>${(F.wtraits || []).length ? esc(F.wtraits.join(' · ')) : '<span class="doux">à choisir</span>'}<br><b>Fiefs tenus</b><br>Le Donjon ancestral${ins ? ' · ' + esc(ins.nom) : ''}</div>
    <div><b>Vocation</b><br>${v ? `${esc(v.nom)} · ${esc(v.equip)}${E.boite && !proj ? ` <span class="carte-m">carte à poser au centre</span>` : ''}<br><span class="petit doux">convoité : ${esc(v.res)}</span>` : '<span class="doux">à choisir</span>'}<br><b>Traits de Maison</b><br>${esc(traits.join(' · '))}</div>
    <div>${MAI.domaines.map(d => `<div class="rang" style="justify-content:space-between;margin:0"><span>${esc(d.nom)}</span><span class="pips">${Array.from({ length: 6 }, (_, k) => `<button tabindex="-1" class="${k < D[d.id] ? 'on' : ''}"></button>`).join('')}</span></div>`).join('')}</div>
   </div>
   ${forgeTextes().map(([t, x]) => `<p><b>${t}.</b> ${esc(x)}</p>`).join('')}</div>`;
}
const ETAPES_FORGE = ['Le monde', 'La vocation', 'Les Domaines', 'Les Traits', 'Le registre'];
function forgeHTML() {
  if (!FORGE) return '';
  const F = FX(), sc = forgeScellee(), dis = sc ? 'disabled' : '', n = etatLocalVue.forgeEtape || 0;
  const ch = (k, v, on, lab, sous) => `<button class="opt ${on ? 'sel' : ''}" ${dis} data-act="fo" data-k="${k}" data-v="${esc(v)}"><b>${esc(lab)}</b>${sous ? `<span class="petit doux">${esc(sous)}</span>` : ''}</button>`;
  const D = forgeDomaines(), v = FORGE.vocs.find(x => x.id === F.voc), manque = forgeManque();
  const montre = E.montre && E.montre.type === 'forge';
  let corps = '';
  if (n === 0) corps = `<label>Nom du monde natal<br><input data-fo="monde" ${dis} value="${esc(F.monde || '')}" placeholder="${esc(FORGE.noms[0])}"></label>
   <p class="petit doux">Suggestions : ${FORGE.noms.map(x => `<button class="b petit" ${dis} data-act="fo" data-k="monde" data-v="${esc(x)}">${esc(x)}</button>`).join(' ')}</p>
   <label>Devise de la Maison<br><input data-fo="devise" ${dis} value="${esc(F.devise || '')}" placeholder="${esc(FORGE.devises[0])}"></label>
   <p class="petit doux">Suggestions : ${FORGE.devises.map(x => `<button class="b petit" ${dis} data-act="fo" data-k="devise" data-v="${esc(x)}">${esc(x)}</button>`).join(' ')}</p>
   <div class="sur">Environnement</div><div class="opts">${FORGE.envs.map(e => ch('env', e.id, F.env === e.id, e.nom, e.desc)).join('')}</div>
   <div class="sur">Deux traits du monde</div><div class="opts">${FORGE.traitsMonde.map(t => ch('wt', t, (F.wtraits || []).includes(t), t)).join('')}</div>
   <div class="sur">Seconde installation tenue (le Donjon ancestral est acquis)</div><div class="opts">${FORGE.installs.map(i => ch('install', i.tableau, F.install === i.tableau, i.nom, 'Tableau de l’Acte I : ' + ((TAB[i.tableau] || {}).nom || '') + ', tenu dès le départ')).join('')}</div>
   <label>Présentation du monde, en quelques lignes (facultatif)<br><textarea data-fo="intro" ${dis} rows="3">${esc(F.intro || '')}</textarea></label>`;
  if (n === 1) corps = `<p class="petit doux">La vocation donne le Domaine fort, un Trait, et un avantage sur les Tableaux de l’Acte I qui lui correspondent.</p><div class="opts">${FORGE.vocs.map(x => ch('voc', x.id, F.voc === x.id, x.nom + ' · ' + x.equip, 'Domaine fort : ' + (MAI.domaines.find(d => d.id === x.dom) || {}).nom + ' · convoité : ' + x.res + ' · Acte I : ' + x.tableaux.map(t => (TAB[t] || {}).nom).join(', '))).join('')}</div>`;
  if (n === 2) corps = `<p>${MAI.domaines.map(d => `${esc(d.nom)}${NB}<b>${D[d.id]}</b>`).join(' · ')}</p><div class="sur">Le point libre (2 au plus par Domaine à l’Acte I)</div><div class="opts">${MAI.domaines.map(d => { const b = { ...FORGE.base }; if (v) b[v.dom] += 1; return b[d.id] < 2 ? ch('libre', d.id, F.libre === d.id, '+1 ' + d.nom, d.sub || '') : ''; }).join('')}</div>`;
  if (n === 3) corps = `<p>Acquis : <b>Lignée acculée</b> · <b>Le loup ne meurt pas</b>${v ? ' · <b>' + esc((MAI.traits.find(x => x.id === v.trait) || {}).nom) + '</b>' : ''}</p><div class="sur">Un trait facultatif</div><div class="opts">${['heritage', ...FORGE.optionnels].map(id => { const t = MAI.traits.find(x => x.id === id); return ch('opt', id, F.opt === id, id === 'heritage' ? 'Héritage du monde natal' + ((F.wtraits || []).length ? ' (' + F.wtraits.join(' ou ') + ')' : '') : t.nom, t.desc); }).join('')}</div>`;
  if (n === 4) corps = forgeFiche(false) + (sc ? `<div class="encadre"><b>Maison scellée</b>La console applique la fiche : Domaines, Traits, vocation et fief tenu. La devise est sur l’écran et les téléphones. <button class="b petit ko" data-act="annuler" data-cle="forge" data-arme="Desceller la Maison ?">Desceller</button></div>`
      : manque.length ? `<p class="spoiler"><b>Il manque</b>${manque.join(', ')}.</p>` : `<div class="rang"><button class="b plein" data-act="forgeSceller" data-arme="Sceller la Maison ?">Sceller la Maison</button></div>`) + `<div class="rang"><button class="b" data-act="forgeImprimer">${window.__LOCAL ? 'Imprimer la fiche (PDF)' : 'Enregistrer la fiche à imprimer'}</button></div>`;
  return `${consigne(['Créez la Maison avec la table, étape par étape : chaque choix s’affiche en direct sur l’écran partagé.', 'Au registre, relisez la fiche à voix haute, puis scellez.', 'Le sceau applique tout à la console ; la devise part sur l’écran et les téléphones.'])}
   <div class="rang"><button class="b ${montre ? 'ok' : 'plein'}" data-act="forgeMontrer">${montre ? 'La fiche est à l’écran' : 'Montrer la fiche à la table'}</button><span class="petit doux">La projection suit chaque choix.</span></div>
   <div class="etapes">${ETAPES_FORGE.map((x, k) => `<button class="${k === n ? 'actif' : ''}" data-act="forgeEtape" data-n="${k}">${k + 1}. ${x}</button>`).join('')}</div>
   <div class="forge">${corps}</div>
   <div class="rang">${n > 0 ? `<button class="b" data-act="forgeEtape" data-n="${n - 1}">Étape précédente</button>` : ''}${n < 4 ? `<button class="b plein" data-act="forgeEtape" data-n="${n + 1}">Étape suivante</button>` : ''}</div>`;
}
function boiteResultat(cle, choixOps, libelles) {
  const f = E.faits[cle];
  if (f) return `<p><span class="etiq ok">Appliqué&nbsp;: ${esc(libelles[f.choix] || f.choix)}</span></p><p class="fx">${esc(fxTexte(choixOps[f.choix]))}</p><div class="rang"><button class="b ko petit" data-act="annuler" data-cle="${esc(cle)}" data-arme="Annuler ce résultat ?">Annuler ce résultat</button></div>`;
  return `<div class="rang">${Object.keys(libelles).map(k => `<button class="b ${k === 'echec' || k === 'e' ? 'ko' : 'ok'}" data-act="resultat" data-cle="${esc(cle)}" data-choix="${k}">${esc(libelles[k])}</button>`).join('')}</div>
   ${Object.keys(libelles).map(k => `<p class="fx"><b>${esc(libelles[k])}&nbsp;:</b> ${esc(fxTexte(choixOps[k]))}</p>`).join('')}`;
}
function etapeTableau(t, e) {
  const st = E.lieux[t.id];
  if (e.id === 'ouv') {
    const pj = [...new Set(t.jets.flatMap(j => j.pj || []))].filter(id => E.joues[id]);
    return consigne(['L’image du lieu est projetée. Lancez l’ambiance si vous le souhaitez.', 'Rappelez qui tient le lieu et pourquoi la Maison y va.', 'Passez au texte à lire.'])
      + `<div class="pilote"><img class="illus" src="${esc(imgTab(t.id))}" alt=""><div>
      <p class="sur">${esc(t.type)}</p><p><b>Tenu par&nbsp;:</b> ${esc(t.proprio)}</p>
      <p><b>Ambiance&nbsp;:</b> « ${esc(t.ambiance)} » <span class="doux">(Tabletop Audio)</span></p><div class="rang"><button class="b petit" data-act="ambiance" data-v="${esc(t.ambiance)}">Noter cette ambiance</button><a class="b petit" href="https://tabletopaudio.com/" target="_blank" rel="noopener">Ouvrir Tabletop Audio</a></div>
      ${!st.rev ? `<div class="encadre"><b>Lieu caché</b>Les joueurs ne le voient pas encore sur la carte. <button class="b petit" data-act="reveler" data-id="${t.id}">Le révéler</button></div>` : ''}
      ${t.id === 'depot' && !(E.lieux.port.etat === 'nagara' && E.maison.production && (E.maison.traits.amis || E.horl.desertjuge >= 6)) ? '<div class="spoiler"><b>Attention</b>Le Dépôt ne s’ouvre qu’aux trois verrous réunis&nbsp;: le Port à la Maison, la production stabilisée (Concession) et l’alliance du Sietch.</div>' : ''}
      ${t.declenche ? `<div class="encadre"><b>Tableau déclenché</b>${esc(t.declenche)}${t.declencheHorl ? ` <span class="etiq ${E.horl[t.declencheHorl] >= HORL[t.declencheHorl].seg ? 'vin' : ''}">${E.horl[t.declencheHorl] >= HORL[t.declencheHorl].seg ? 'horloge pleine' : E.horl[t.declencheHorl] + '/' + HORL[t.declencheHorl].seg}</span>` : ''}${t.id === 'eau' ? ` <span class="etiq ${E.maison.production && E.horl.soif >= (HORL.soif || {}).seg ? 'vin' : ''}">${E.maison.production && E.horl.soif >= (HORL.soif || {}).seg ? 'conditions réunies' : 'pas encore'}</span>` : ''}</div>` : ''}
      ${t.id === 'cache' && !['puits', 'spatioport', 'scories'].every(x => E.lieux[x].etat === 'nagara') ? '<div class="spoiler"><b>Attention</b>On n’atteint la Cache qu’après avoir recoupé Les Puits, Le Spatioport et Le Comptoir.</div>' : ''}
      <p class="petit doux">Agents à mettre en avant&nbsp;: ${pj.map(nomPJ).join(', ') || 'au choix de la table'}.</p>${equipesHTML(t)}${surTable(t.id)}</div></div>`;
  }
  if (e.id.startsWith('lire')) return consigne(['Lisez l’encadré à voix haute&nbsp;: il est projeté.', 'Laissez les joueurs réagir, puis dites ce que la Maison peut tenter ici.', 'Passez à l’étape suivante.'])
    + lireBloc('À lire aux joueurs', partieLire(t, +e.id.slice(4) || 0), `tableaux.${t.id}${cleLu(t)}.${+e.id.slice(4) || 0}`) + `<p class="petit doux">Mots clés de l’illustration&nbsp;: ${esc(t.motscles)}</p>`;
  if (e.id === 'intrigue') {
    const I = t.intrigue || {}, lib = t.fxLabels || { majeure: 'Réussite majeure ou magistrale', mineure: 'Réussite mineure', echec: 'Échec' };
    if (!I.dp) return consigne(I.consigne || ['Lisez pour vous le texte ci-dessous.', 'Jouez la scène&nbsp;: la mécanique soutient, le jeu décide.', 'Choisissez l’issue&nbsp;: la console l’applique une seule fois.'])
      + `<div class="encadre meca"><b>${esc(I.titre || 'Phase Intrigue')}</b>${(I.texte || []).map((x, k) => ed(`tableaux.${t.id}.intrigue.${k}`, x)).join('')}</div>
      ${Object.keys(lib).map(k => t.fxTexte && t.fxTexte[k] ? `<p class="fx"><b>${esc(lib[k])}&nbsp;:</b> ${esc(t.fxTexte[k])}</p>` : '').join('')}
      ${forgeEncadre(t)}${Object.keys(lib).length ? boiteResultat(t.id + ':intrigue', t.fx, lib) : ''}${t.noteFx ? `<p class="petit doux">${esc(t.noteFx)}</p>` : ''}${gestesHTML(t)}`;
    const dom = Object.values(DOMS).find(d => I.dp.startsWith(d.nom)), v = dom ? E.maison.dom[dom.id] : null;
    const horlSeuil = I.horlogeSeuil && HORL[I.horlogeSeuil];
    const prog = horlSeuil ? E.horl[I.horlogeSeuil] : (E.intrigue[t.id] || {}).prog || 0, seuil = horlSeuil ? horlSeuil.seg : (E.intrigue[t.id] || {}).seuil || I.seuil;
    const malus = !E.maison.regence && ACTE.num === 'I' && t.id !== 'donjon', off = E.systeme === 'officiel', voc = ACTE.num === 'I' && vocFav(t.id), jf = (E.intrigue[t.id] || {}).jets || 0;
    const paires = [...I.dp.matchAll(/(Analyse|Combat|Discipline|Mobilité|Rhétorique)(?: de Maison)? \+ (Devoir|Domination|Foi|Justice|Vérité)/g)].map(m => [Object.values(DOMS).find(d => d.nom === m[1]), Object.keys(PRINN).find(k => PRINN[k] === m[2])]).slice(0, 2);
    const seuils = !off && paires.length ? `<table class="tab petit"><tr><th>Agent qui mène</th>${paires.map(([d, q]) => `<th>${d.nom} + ${PRINN[q]}</th>`).join('')}</tr>${joues().map(a => `<tr><td>${esc(a.nom.split(' ')[0])}</td>${paires.map(([d, q]) => `<td class="n">${E.maison.dom[d.id]} + ${a.principes[q][0]} = <b>${E.maison.dom[d.id] + a.principes[q][0]}</b></td>`).join('')}</tr>`).join('')}</table>` : '';
    return consigne(['Un joueur engage la Maison et lance pour elle, avec le Principe de son agent.', horlSeuil ? `Ici, c’est l’horloge « ${esc(horlSeuil.nom)} » qui sert de compteur.` : 'Reportez les succès cumulés sur le compteur, jet après jet (3 à 5 jets).', 'Choisissez l’aboutissement&nbsp;: la console applique Domaines, Atouts, réserve et horloges.'])
      + `<div class="encadre meca"><b>Jet étendu de Maison</b><p><b>Domaine + Principe&nbsp;:</b> ${esc(I.dp)}${dom ? ` <span class="etiq vin">${dom.nom} de Maison&nbsp;: ${v}</span>` : ''}</p>
       ${seuils}
       <p><b>Difficulté par jet&nbsp;:</b> ${esc(I.difficulte)}${malus ? ' <span class="etiq ko">+1 tant que la régence n’est pas affermie</span>' : ''}${voc ? ' <span class="etiq ok">−1&nbsp;: vocation</span>' : ''} · <b>Seuil&nbsp;:</b> ${horlSeuil ? esc(I.seuilTxt) : seuil + ' succès'}</p>
       ${off ? '<p class="petit">Les Agents de Dune&nbsp;: tâche étendue de Maison, mêmes Domaines, achat de d20 possible.</p>' : `<p class="petit">Tous les succès s’additionnent. Un jet sous la difficulté verse quand même les siens, mais l’étape tourne mal&nbsp;: +1 Menace, ou une horloge avance. Un 1 vaut deux succès si un Trait de Maison ou la maxime de l’agent s’applique&nbsp;; un 20 fait fuiter l’intrigue. Un jeton donne un succès sûr.</p>
       ${horlSeuil ? '' : `<p class="petit"><b>Aboutissement</b> (3 à 5 jets)&nbsp;: seuil atteint au dernier jet, mineure&nbsp;; avec un jet d’avance ou dépassé de moitié, majeure&nbsp;; avec deux jets d’avance ou doublé, magistrale&nbsp;; sinon, échec.</p>
       <div class="rang" style="align-items:center"><span class="petit"><b>Jets lancés</b> ${jf}/5</span><div class="horloge" style="width:200px">${Array.from({ length: 5 }, (_, k) => `<button class="${k < jf ? 'on' : ''}" data-act="intrigueJet" data-id="${t.id}" data-n="${k + 1}" aria-label="Jet ${k + 1}"></button>`).join('')}</div></div>`}
       <div class="rang"><button class="b petit" data-act="menace" data-d="1">Jet insuffisant&nbsp;: +1 Menace</button><span class="petit doux">ou avancez une horloge dans La Maison</span></div>`}</div>
      <p><b>Enjeu&nbsp;:</b> ${esc(I.enjeu)}</p>
      <div class="rang"><span class="sur" style="margin:0">${horlSeuil ? esc(horlSeuil.nom) : 'Succès cumulés'} ${prog}/${seuil}</span></div>
      <div class="horloge" style="max-width:520px">${Array.from({ length: seuil }, (_, k) => `<button class="${k < prog ? 'on' : ''}" data-act="${horlSeuil ? 'horl' : 'intriguePas'}" data-id="${horlSeuil ? I.horlogeSeuil : t.id}" data-n="${k + 1}" aria-label="${k + 1} succès"></button>`).join('')}</div>
      ${horlSeuil ? '' : `<div class="rang exp"><button class="b petit" data-act="seuil" data-id="${t.id}" data-d="-1">Seuil −1</button><button class="b petit" data-act="seuil" data-id="${t.id}" data-d="1">Seuil +1</button></div>`}
      ${I.mineure ? `<p class="fx"><b>Mineure&nbsp;:</b> ${esc(I.mineure)}</p>` : ''}${I.majeure ? `<p class="fx"><b>Majeure ou magistrale&nbsp;:</b> ${esc(I.majeure)}</p>` : ''}${I.echec ? `<p class="fx"><b>Échec&nbsp;:</b> ${esc(I.echec)}</p>` : ''}
      ${boiteResultat(t.id + ':intrigue', t.fx, lib)}
      ${t.noteFx ? `<p class="petit doux">${esc(t.noteFx)}</p>` : ''}
      ${I.horloge ? `<div class="encadre"><b>Horloge</b>${esc(I.horloge)}</div>` : ''}${forgeEncadre(t)}${gestesHTML(t)}`;
  }
  if (e.id.startsWith('s')) {
    const k = +e.id.slice(1), sc = t.scenes[k];
    const jk = !t.scenes.length ? t.jets.map((_, i) => i) : k === t.scenes.length - 1 ? t.jets.map((_, i) => i).filter(i => i >= k) : t.jets[k] ? [k] : [];
    const tous = jk.flatMap(i => t.jets[i].pj || []).filter(id => E.joues[id]);
    return consigne([k === 0 ? esc(t.agentsIntro || 'Jouez la scène.') : 'Les scènes peuvent se jouer dans l’ordre que la table préfère.', `Jet conseillé à ${[...new Set(tous)].map(nomPJ).join(' ou ') || 'l’agent le plus concerné'}&nbsp;; la jauge du personnage concerné s’ajoute au seuil.`, 'Cliquez Réussite ou Échec&nbsp;: la console applique les effets une seule fois.'])
      + `<div class="pilote"><div>${sc ? `<h3>${esc(sc.titre)}</h3>${ed(`tableaux.${t.id}.scenes.${k}`, sc.texte)}` : ''}
        ${t.pnj.map(id => miniPnj(id)).join('')}</div>
       <div>${jk.map(i => jetBox(t, i)).join('')}</div></div>`;
  }
  if (e.id === 'choix') {
    const v = (E.choix || {})[t.id];
    return consigne(['Ce n’est pas un combat&nbsp;: c’est un choix. Laissez la table trancher.', 'Notez la voie retenue&nbsp;: elle écrit la suite de la campagne.', 'Annuler le choix demande deux clics.'])
      + `${t.choixIntro ? `<p><i>${esc(t.choixIntro)}</i></p>` : ''}<div class="grille">${t.choixOpts.map((o, ko) => `<div class="carte ${v === o.id ? 'coins' : ''}"><h4>${esc(o.nom)}</h4><p class="petit">${e2(`tab/${t.id}/choixOpts/${ko}/texte`, o.texte)}</p><p class="fx">${esc(fxTexte(o.ops))}</p>${v === o.id ? '<span class="etiq vin">voie choisie</span>' : v ? '' : `<button class="b" data-act="choisir" data-id="${t.id}" data-v="${o.id}">Noter ce choix</button>`}</div>`).join('')}</div>
      ${v ? `<div class="rang"><button class="b ko petit" data-act="annulerChoix" data-id="${t.id}" data-arme="Annuler ce choix ?">Annuler le choix</button></div>` : ''}`;
  }
  if (e.id === 'compli') return consigne(['Gardez ces complications sous la main&nbsp;: un 20, la hâte ou la brutalité les déclenchent.', 'Les couches de secret sont pour vous seul&nbsp;: ne précipitez pas la Couche 2.', 'Passez à la Récolte quand le Tableau est joué.'])
    + t.complications.map((c, k) => `<div class="encadre"><b>⚡ ${esc(c.titre)}</b>${ed(`tableaux.${t.id}.compli.${k}`, c.texte)}</div>`).join('')
    + `<div class="spoiler"><b>Secrets en couches · réservé au MJ</b>${t.couches.map((c, k) => `<p><b>Couche ${k}&nbsp;:</b> ${e2(`tab/${t.id}/couches/${k}`, c)}</p>`).join('')}</div>
    ${t.choix ? `<div class="spoiler"><b>Choix de la table</b><p>${esc(t.choix)}</p></div>` : ''}`;
  if (e.id === 'recolte') {
    const faits = Object.entries(E.faits).filter(([k]) => k.startsWith(t.id + ':'));
    return consigne(['Récapitulez avec la table ce que la Maison a gagné ou perdu.', 'Réglez l’état du lieu sur la carte s’il a changé sans passer par l’intrigue.', 'Marquez le Tableau comme joué&nbsp;: le pilote revient au choix suivant.'])
      + `<div class="encadre"><b>Ce qui a été appliqué</b>${faits.length ? faits.map(([k, f]) => `<p class="fx"><b>${k.split(':')[1] === 'intrigue' ? 'Phase Intrigue' : 'Jet ' + (+k.slice(-1) + 1)} · ${esc(LIB_CHOIX[f.choix] || f.choix)}&nbsp;:</b> ${esc(fxTexte(f.ops))}</p>`).join('') : '<p class="doux">Aucun résultat appliqué pour ce Tableau.</p>'}</div>
      <p><b>Récompenses du livret&nbsp;:</b> ${esc(t.recompense)}</p><p class="petit doux"><b>Liens sur l’Atlas&nbsp;:</b> ${esc(t.liens)}</p>
      <div class="rang"><span class="sur" style="margin:0">État du lieu</span>${seg('etatLieu:' + t.id, st.etat, Object.entries(ETATS).filter(([k]) => k !== 'cache').map(([k, v]) => [k, v[0]]))}</div>
      <div class="rang"><button class="b ok" data-act="finTableau" data-cle="${t.id}">Tableau joué, revenir au choix</button></div>`;
  }
  return '';
}
function jetBox(t, i) {
  const j = t.jets[i], pnjs = pnjDuJet(t, j), duel = /[Dd]uel/.test(j.titre + j.texte);
  return `<div class="encadre meca"><b>Jet suggéré</b><p><b>${esc(j.titre)}</b>&nbsp;: ${e2(`tab/${t.id}/jets/${i}/texte`, j.texte)}</p>
   ${pnjs.map(id => { const r = E.rel.pnj[id] || 0; return r ? `<p class="petit">Relation avec ${esc(PNJ[id].nom)}&nbsp;: <b>${signe(r)}</b> au seuil.</p>` : ''; }).join('')}
   <p class="petit">${noteSysteme(duel)}</p></div>${boiteResultat(`${t.id}:jet${i}`, { r: j.r || [], e: j.e || [] }, { r: 'Réussite', e: 'Échec' })}`;
}
function miniPnj(id) {
  const p = PNJ[id], r = E.rel.pnj[id] || 0;
  return `<details class="encadre"><summary><b>${esc(p.nom)}</b> <span class="doux">· ${esc(p.role)}</span> <span class="etiq">${signe(r) || '0'}</span></summary>
   ${p.presence ? `<p class="petit"><b>Présence&nbsp;:</b> ${esc(p.presence)}</p>` : ''}${p.voix ? `<p class="petit"><b>Voix&nbsp;:</b> ${esc(p.voix)}</p>` : ''}${p.citation ? `<p class="petit"><i>${esc(p.citation)}</i></p>` : ''}
   <div class="rang">${jauge('pnj', id, r)}${oeil({ type: 'pnj', id })}</div></details>`;
}
function ficheTableau(t) {
  return `<p class="sur">${esc(t.type)}</p><p>${e2(`tab/${t.id}/public/decor`, t.public.decor)}</p>
  <div class="encadre"><b>Branches</b>${e2(`tab/${t.id}/branche`, t.branche)}</div>
  ${t.noteMJ ? `<p class="petit doux">${esc(t.noteMJ)}</p>` : ''}
  <h4>Issues prévues par l’Atlas</h4>${t.issuesAtlas.map(([k, n, d]) => `<p class="fx"><b>${esc(n)}&nbsp;:</b> ${esc(d)}</p>`).join('')}
  ${t.suite ? `<div class="spoiler"><b>Pour la suite</b>${esc(t.suite)}</div>` : ''}
  <div class="rang">${oeil({ type: 'lieu', id: t.id })}<span class="petit doux">montrer la fiche publique du lieu</span></div>`;
}

/* ======================================================================== LA MAISON */
function jauge(type, id, v) { return `<span class="jauge" role="group" aria-label="Relation">${[-2, -1, 0, 1, 2].map(n => `<button class="${n === v ? 'on' : ''} ${n === 0 ? 'zero' : ''}" data-act="rel" data-t="${type}" data-id="${id}" data-n="${n}">${signe(n) || '0'}</button>`).join('')}</span>`; }
function vMaison() {
  const M = E.maison;
  return `<div class="titre-onglet"><h2>La Maison Nagara</h2><p>Statut, Domaines, réserve de Mélange, Menace, horloges, Traits et Atouts. Les résultats du pilote s’inscrivent ici d’eux-mêmes.</p>${oeil({ type: 'maison' })}<span class="petit doux">la Maison</span>${oeil({ type: 'regles' })}<span class="petit doux">l’aide-mémoire</span></div>
  <div class="deux"><div>
   <div class="carte coins"><div class="rang"><img src="img/blason/ecu.webp" alt="" style="height:90px"><div><div class="sur">Statut</div>${seg('statut', M.statut, MAI.statuts.map(s => [s.id, s.nom]))}
    <p class="petit doux">Quota d’amorce&nbsp;: ${quota()} jeton${quota() > 1 ? 's' : ''} par agent joué.</p></div></div>
    <p ${ACTE.num !== 'I' ? 'hidden' : ''}>${M.regence ? '<span class="etiq ok">Régence affermie</span>' : '<span class="etiq ko">Régence non affermie&nbsp;: +1 de difficulté aux actions de Maison</span>'} <button class="b petit exp" data-act="regence">${M.regence ? 'Retirer' : 'Affermir'}</button></p></div>
   <div class="carte coins" style="margin-top:14px"><h3>Domaines</h3>
    ${MAI.domaines.map(d => `<div class="rang" style="justify-content:space-between"><span><b>${d.nom}</b> <span class="doux petit">${esc(d.sous)}</span></span><span class="pips">${Array.from({ length: 6 }, (_, k) => `<button class="${k < M.dom[d.id] ? 'on' : ''}" data-act="dom" data-id="${d.id}" data-n="${k + 1}" aria-label="${d.nom} ${k + 1}"></button>`).join('')}<b style="margin-left:8px">${M.dom[d.id]}</b></span></div>`).join('')}
    <p class="petit doux">De 0 à 6. Une Maison ne s’entraîne pas&nbsp;: elle grandit de ce qu’elle prend.</p></div>
   <div class="carte coins" style="margin-top:14px"><h3>Horloges de l’Acte I</h3>
    ${ACTE.horloges.map(h => `<div style="margin:8px 0"><div class="rang" style="justify-content:space-between;margin:0"><b>${esc(h.nom)}</b><span class="doux petit">${h.secret ? 'secrète · ' : ''}${E.horl[h.id]}/${h.seg}</span></div>
     <div class="horloge">${Array.from({ length: h.seg }, (_, k) => `<button class="${k < E.horl[h.id] ? 'on' : ''}" data-act="horl" data-id="${h.id}" data-n="${k + 1}"></button>`).join('')}</div><p class="petit doux">${esc(h.texte)}</p></div>`).join('')}
    ${oeil({ type: 'horloges' })} <span class="petit doux">montrer les horloges publiques</span></div>
  </div><div>
   <div class="carte coins"><h3>Réserve de Mélange</h3>
    <div class="rang" style="justify-content:space-between"><span>Réserve commune</span><span class="compteur"><button data-act="res" data-d="-1" data-arme="−1 ?" aria-label="Retirer un jeton">−</button><b>${M.res}</b><button data-act="res" data-d="1" aria-label="Ajouter un jeton">+</button></span></div>
    <div class="rang"><button class="b plein" data-act="depenser" ${M.res ? '' : 'disabled'} data-arme="Confirmer la dépense ?">Dépenser 1 jeton (+1 Menace)</button>
     ${M.amorce ? '<span class="etiq ok">amorcée</span>' : `<button class="b" data-act="amorce" data-arme="Confirmer l’amorce ?">Amorcer (${joues().length * ((MAI.statuts.find(s => s.id === M.statut) || {}).quota || 1)})</button>`}</div>
    <div class="rang" style="justify-content:space-between"><span>Menace du MJ</span><span class="compteur"><button data-act="menace" data-d="-1" aria-label="Menace moins">−</button><b>${M.menace}</b><button data-act="menace" data-d="1" aria-label="Menace plus">+</button></span></div>
    <div class="rang" style="justify-content:space-between"><span>Influence (0 à 10)</span><span class="compteur"><button data-act="infl" data-d="-1" aria-label="Influence moins">−</button><b>${M.infl}</b><button data-act="infl" data-d="1" aria-label="Influence plus">+</button></span></div>
    <p class="petit doux">Pool commun nourri par la seule conquête. Tout jeton dépensé donne 1 Menace au MJ, strictement. Le reliquat de fin d’acte devient progression.</p></div>
   <div class="carte coins" style="margin-top:14px"><h3>Traits de Maison</h3>
    ${MAI.traits.filter(t => !t.acte || 'I II III'.split(' ').indexOf(t.acte) <= 'I II III'.split(' ').indexOf(ACTE.num) || M.traits[t.id]).map(t => { const on = !!M.traits[t.id], lock = t.verrou && (MAI.statuts.findIndex(s => s.id === M.statut) < MAI.statuts.findIndex(s => s.id === t.verrou)); return `<div class="rang" style="align-items:flex-start;justify-content:space-between"><span><b>${esc(t.nom)}</b><br><span class="petit doux">${esc(t.desc)}</span></span>${lock ? '<span class="etiq">verrouillé</span>' : `<button class="b petit ${on ? 'ok' : ''}" data-act="trait" data-id="${t.id}">${on ? 'Acquis' : 'Non acquis'}</button>`}</div>`; }).join('')}</div>
   <div class="carte coins" style="margin-top:14px"><h3>Atouts de Maison</h3>
    ${M.atouts.length ? M.atouts.map(a => `<div class="rang" style="justify-content:space-between"><span>${esc(a.nom)} <span class="etiq">niv.${NB}${a.niv}</span></span><span><button class="b petit" data-act="atoutNiv" data-id="${a.id}" data-d="1">+</button><button class="b petit" data-act="atoutNiv" data-id="${a.id}" data-d="-1">−</button><button class="b petit ko" data-act="atoutSuppr" data-id="${a.id}" data-arme="Retirer ?">Retirer</button></span></div>`).join('') : '<p class="doux">Aucun atout pour l’instant&nbsp;: ils viennent des Tableaux.</p>'}
    <div class="rang"><input id="nouvelAtout" placeholder="Nouvel atout" style="flex:1;padding:8px;border:1px solid var(--filet);background:var(--papier2)"><button class="b" data-act="atoutAjout">Ajouter</button></div></div>
   ${forgeScellee() ? `<div class="carte coins" style="margin-top:14px"><h3>Le monde natal · ${esc(mondeNatal())}</h3><p class="devise" style="text-align:left">«${NB}${esc(devise())}${NB}»</p>${forgeTextes().map(([t, x]) => `<p class="petit"><b>${t}.</b> ${esc(x)}</p>`).join('')}</div>` : ''}<div class="carte coins" style="margin-top:14px"><h3>Spécialisation de Maison</h3><p class="petit doux">Choisie à la séance zéro. <button class="b petit" data-act="forge">Ouvrir la séance zéro</button></p>
    ${MAI.specs.map(s => `<div class="rang" style="justify-content:space-between;align-items:flex-start"><span><b>${esc(s.nom)}</b> · ${esc(s.equip)}<br><span class="petit doux">${esc(s.desc)}</span></span><button class="b petit ${M.spec === s.id ? 'ok' : ''}" data-act="spec" data-v="${s.id}">${M.spec === s.id ? 'Choisie' : 'Choisir'}</button></div>`).join('')}</div>
  </div></div>`;
}

/* ======================================================================== ARCHIVES */
function vArchives() {
  const L = CAMP.livres;
  const carte = l => `<div class="carte coins"><img class="illus" src="${esc(l.couv)}" alt="" loading="lazy" style="aspect-ratio:16/9"><h3 style="margin-top:10px">${esc(l.titre)}</h3><p class="petit doux">${l.n} pages</p>
   <div class="rang"><button class="b plein" data-act="lire" data-id="${l.id}">Lire</button><button class="b" data-act="telecharger" data-src="${esc(l.pdf)}">Télécharger le PDF</button></div></div>`;
  return `<div class="titre-onglet"><h2>Archives</h2><p>Les livres de la campagne, lisibles ici et téléchargeables, et tous les liens de la campagne.</p></div>
  <div class="spoiler"><b>Pour le MJ · spoilers</b>Le livret de l’acte contient tous les secrets. Ne le projetez pas.</div>
  <div class="grille">${L.filter(l => l.pour === 'mj').map(carte).join('')}</div>
  <h3 style="margin-top:24px">Pour les joueurs</h3>
  <div class="grille">${L.filter(l => l.pour === 'joueurs').map(carte).join('')}
   <div class="carte coins"><h3>Fiche d’agent vierge</h3><p>En couleur, à imprimer ou à photocopier, pour le Système Mélange et Les Agents de Dune.</p><div class="rang"><a class="b plein" href="fiche.html" target="_blank" rel="noopener">Ouvrir la fiche vierge</a></div></div></div>
  <h3 style="margin-top:24px">Liens de la campagne</h3>
  <div class="grille">${CAMP.liens.map(l => `<a class="carte" href="${esc(l.url)}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><b style="color:var(--vin)">${esc(l.titre)}</b><br><span class="petit doux">${esc(l.sous)}</span></a>`).join('')}</div>`;
}
function ouvrirLecteur(id, page) {
  const l = CAMP.livres.find(x => x.id === id); page = clamp(page || 1, 1, l.n);
  ouvrirFen(l.titre, `<div class="lecteur"><div class="rang"><button class="b" data-act="page" data-id="${id}" data-n="${page - 1}" ${page <= 1 ? 'disabled' : ''}>Page précédente</button><span>Page ${page} sur ${l.n}</span><button class="b" data-act="page" data-id="${id}" data-n="${page + 1}" ${page >= l.n ? 'disabled' : ''}>Page suivante</button>
   <select data-act="pageSel" data-id="${id}">${Array.from({ length: l.n }, (_, k) => `<option value="${k + 1}" ${k + 1 === page ? 'selected' : ''}>p. ${k + 1}</option>`).join('')}</select></div>
   <img src="${esc(l.pages)}${String(page).padStart(2, '0')}.webp" alt="Page ${page}"></div>`);
}

/* ======================================================================== REGISTRE */
function vRegistre() {
  const R = [...E.registre].reverse();
  return `<div class="titre-onglet"><h2>Registre</h2><p>Tout ce qui a été montré aux joueurs, du plus récent au plus ancien. Retirez une entrée montrée par erreur&nbsp;: elle disparaît aussi des téléphones.</p></div>
  ${R.length ? `<div class="carte">${R.map(r => `<div class="rang" style="justify-content:space-between;border-bottom:1px solid var(--filet);padding-bottom:6px"><span><b>${esc(r.titre)}</b> <span class="petit doux">${new Date(r.ts).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</span></span>
   <span class="rang" style="margin:0">${oeil({ type: r.type, id: r.id, sub: r.sub, src: r.src, legende: r.legende })}<button class="b petit ko" data-act="retirer" data-k="${r.k}">Retirer</button></span></div>`).join('')}</div>` : '<p class="doux">Rien n’a encore été montré.</p>'}`;
}

/* ======================================================================== MAISONNÉE */
function visage(p, cl) { return p.image ? `<img class="portrait ${cl || ''}" src="${esc(p.image)}" alt="">` : monogramme(p.nom); }
function monogramme(nom) { return `<div class="monogramme"><span>${esc(nom.split(' ').map(x => x[0]).join('').slice(0, 2))}</span></div>`; }
function codeSecret(id) { let h = 7; for (const c of id + 'nagara-wolf') h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36).slice(0, 5); }
const deNom = n => /^[AEIOUYÉÈH]/i.test(n) ? 'd’' + n : 'de ' + n;
const DOS0 = { bonus: 0, atouts: [], secrets: [], compl: [] };
const dossier = id => ({ ...DOS0, ...((E.dossiers || {})[id] || {}) });
const majDos = (id, fn) => maj(E => { const d = cp(dossier(id)); fn(d); E.dossiers[id] = d; });
const nivBase = p => clamp(p.atoutNiv + dossier(p.id).bonus, 0, 3);
const atoutsDe = p => [{ nom: p.atout, niv: nivBase(p), base: 1 }, ...dossier(p.id).atouts];
const secretsDe = p => { const n = ['I', 'II', 'III'].indexOf(E.acte), s = p.secrets || {}; return [{ t: p.secret, titre: 'Depuis le premier jour' }, ...['II', 'III'].slice(0, Math.max(0, n)).filter(a => s[a]).map(a => ({ t: s[a], titre: 'Acte ' + a })), ...dossier(p.id).secrets.map(t => ({ t, titre: 'Appris en jeu' }))]; };
const NIVA = ['Une couleur de récit, sans bonus.', '1 jeton\u00a0: +1 succès, ou difficulté −1.', 'Gratuit une fois par scénario, puis 1 jeton.', 'Gratuit à chaque scène où il s’applique.'];
const persoSig = id => { const d = dossier(id); return JSON.stringify([d.bonus, d.atouts.map(a => [a.nom, a.niv]), d.secrets, d.compl, E.acte]); };
const persoCode = id => { const d = dossier(id); return enB64(JSON.stringify({ b: d.bonus, a: d.atouts.map(a => [a.nom, a.niv]), s: d.secrets, c: d.compl, t: Math.round(Date.now() / 60000) })); };
const persoLire = s => { const o = JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))); return { bonus: o.b, atouts: o.a.map(([nom, niv]) => ({ nom, niv, id: uid() })), secrets: o.s, compl: o.c, recu: o.t * 60000 }; };
const persoUrl = id => { const u = adresse() + '#secret-' + id + '-' + codeSecret(id); if (!window.__LOCAL) return u; const c = persoCode(id), D = enDirect() ? '.d' + E.direct.t + '.' + E.direct.a[id] : ''; return u + '.' + encoderMaj(Math.max(300, (D ? 900 : QR_MAX) - c.length)) + '.' + c + D; };
function dossierMJ(p) {
  const d = dossier(p.id), lig = (t, a) => `<div class="rang" style="justify-content:space-between;flex-wrap:nowrap"><span style="min-width:0">${t}</span><span style="white-space:nowrap;flex:none">${a}</span></div>`, pm = (act, x) => `<button class="b petit" data-act="${act}" data-id="${p.id}" ${x} data-d="-1" aria-label="Baisser d’un niveau">−</button><button class="b petit" data-act="${act}" data-id="${p.id}" ${x} data-d="1" aria-label="Monter d’un niveau">+</button>`,
    x = (z, k) => `<button class="b petit ko" data-act="dosSuppr" data-id="${p.id}" data-z="${z}" data-k="${k}" data-arme="Retirer ?" aria-label="Retirer">✕</button>`, champ = (z, ph) => `<div class="rang" style="flex-wrap:nowrap"><input id="dos-${z}-${p.id}" maxlength="${z === 'secrets' ? 220 : 90}" placeholder="${ph}" style="flex:1;min-width:0;padding:8px;border:1px solid var(--filet);background:var(--papier2)"><button class="b petit" data-act="dosAjout" data-id="${p.id}" data-z="${z}">Ajouter</button></div>`;
  return `<details class="spoiler dossier"${etatLocalVue.dos === p.id ? ' open' : ''}><summary data-act="dosOuvert" data-id="${p.id}"><b>Dossier personnel</b> <span class="petit doux">secrets, atouts, complications</span></summary>
   <h4>Secrets</h4>${secretsDe(p).slice(0, -d.secrets.length || undefined).map(s => `<p class="petit"><b>${esc(s.titre)}.</b> ${esc(s.t)}</p>`).join('')}${d.secrets.map((t, k) => lig(`<span class="petit">${esc(t)}</span>`, x('secrets', k))).join('')}${champ('secrets', 'Ce que ce joueur vient d’apprendre, seul')}
   <h4>Atouts</h4>${lig(`<span class="petit">${esc(p.atout)}</span> <span class="etiq">niv.${NB}${nivBase(p)}</span>`, pm('dosBase', ''))}${d.atouts.map((a, k) => lig(`<span class="petit">${esc(a.nom)}</span> <span class="etiq">niv.${NB}${a.niv}</span>`, pm('dosNiv', `data-k="${k}"`) + x('atouts', k))).join('')}${champ('atouts', 'Nouvel atout personnel')}
   <h4>Complications</h4>${d.compl.map((t, k) => lig(`<span class="petit">${esc(t)}</span>`, x('compl', k))).join('')}${champ('compl', 'Blessé, repéré, épuisé…')}</details>`;
}
function ficheHTML(p, joueur) {
  const sys = E.systeme;
  return `<div class="fiche"><table><tr><th>Compétence</th><th></th><th>Spécialisations</th></tr>
   ${Object.entries(p.competences).map(([k, [v, s]]) => `<tr><td>${esc({ analyse: 'Analyse', combat: 'Combat', discipline: 'Discipline', mobilite: 'Mobilité', rhetorique: 'Rhétorique' }[k])}</td><td class="n">${v}</td><td class="petit">${esc(s)}</td></tr>`).join('')}</table>
   <table style="margin-top:8px"><tr><th>Principe</th><th></th><th>Maxime</th></tr>
   ${Object.entries(p.principes).map(([k, [v, m]]) => `<tr><td>${esc({ devoir: 'Devoir', domination: 'Domination', foi: 'Foi', justice: 'Justice', verite: 'Vérité' }[k])}</td><td class="n">${v}</td><td class="petit"><i>${esc(m)}</i></td></tr>`).join('')}</table>
   <h4 style="margin-top:10px">Talents · ${sys === 'officiel' ? 'Les Agents de Dune' : 'Système Mélange'}</h4>
   ${p.talents.map(t => `<p class="petit"><b>${esc(t.nom)}.</b> ${esc(sys === 'officiel' ? t.officiel : (t.melange === 'Identique.' ? t.officiel : t.melange))}</p>`).join('')}
   ${joueur ? '' : `<p class="petit"><b>Atout&nbsp;:</b> ${esc(p.atout)}${sys === 'melange' ? ` <span class="etiq">niveau ${nivBase(p)}</span>` : ''}</p>`}
   <p class="petit doux">${sys === 'melange' ? 'Mélange&nbsp;: pas d’achat de dés&nbsp;; tout coût se lit « 1 jeton », toute dépense donne 1 Menace.' : 'Officiel&nbsp;: Impulsion du groupe, Détermination, Menace de départ du MJ.'}</p></div>`;
}
const vivre = (n, oui) => { const v = n && n.querySelector('video'); if (!v) return; if (oui) { if (matchMedia('(prefers-reduced-motion: reduce)').matches && !n.matches('.force')) return; v.muted = true; const j = v.play(); if (j) j.catch(() => {}); n.classList.add('joue'); } else { v.pause(); n.classList.remove('joue', 'force'); } };
document.addEventListener('pointerover', ev => { const n = ev.pointerType === 'mouse' && ev.target.closest && ev.target.closest('[data-vivant]'); if (n && !n.contains(ev.relatedTarget)) vivre(n, true); });
document.addEventListener('pointerout', ev => { const n = ev.pointerType === 'mouse' && ev.target.closest && ev.target.closest('[data-vivant]'); if (n && !n.contains(ev.relatedTarget)) vivre(n, false); });
let doigt = false; document.addEventListener('pointerdown', ev => { doigt = ev.pointerType !== 'mouse'; });
document.addEventListener('click', ev => { const n = ev.target.closest('[data-vivant]'); if (!n || (!doigt && ev.detail)) return; const on = n.classList.contains('joue'); $$('[data-vivant].joue').forEach(x => vivre(x, false)); if (!on) { n.classList.add('force'); vivre(n, true); } });
function vMaisonnee() {
  return `<div class="titre-onglet"><h2>Maisonnée</h2><p>Les six pré-tirés. Chaque joueur scanne le QR de son agent&nbsp;: son téléphone ouvre une fiche que lui seul voit, avec sa vidéo, ses secrets et ses atouts. ${enDirect() ? 'Un seul scan suffit&nbsp;: le direct est ouvert.' : window.__LOCAL ? 'Remontrez-lui ce QR en fin de séance, et dès que l’étiquette passe à «&nbsp;à rescanner&nbsp;»&nbsp;: il met aussi à jour la Maison, la carte et le Registre.' : 'Elle se met à jour toute seule pendant la partie.'}</p></div>
  <div class="grille" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr))">${PJ.map(p => {
    const mort = E.morts[p.id];
    return `<div class="carte coins"><div class="rang" style="align-items:flex-start;flex-wrap:nowrap">${p.video ? `<button class="vivant" data-vivant aria-label="Animer le portrait ${esc(deNom(p.nom))}"><video src="${esc(p.video)}" poster="${esc(p.affiche || p.imagePied)}" muted loop playsinline preload="none" tabindex="-1"></video><span class="invite" aria-hidden="true"><i class="souris">Survolez pour animer</i><i class="doigt">Touchez pour animer</i><i class="stop">Touchez pour arrêter</i></span></button>` : p.image ? `<img class="portrait" src="${esc(p.image)}" alt="">` : monogramme(p.nom)}
     <div style="flex:1;min-width:0"><h3 style="margin:0">${esc(p.nom)}</h3><p class="doux" style="margin:0"><i>${esc(p.role)}</i></p><p class="petit">${e2('pj/' + p.id + '/public', p.public)}</p>
     <div class="rang">${seg('joue:' + p.id, E.joues[p.id] ? 'oui' : 'non', [['oui', 'Joué'], ['non', 'Non joué']])}${oeil({ type: 'pj', id: p.id })}</div>${mort ? '<span class="etiq ko">mort</span>' : ''}</div></div>
     <details><summary><b>Fiche</b> <span class="petit doux">${esc(p.traits)} · Ambition&nbsp;: ${esc(p.ambition)}</span></summary>${ficheHTML(p)}</details>
     ${E.boite && MAT.agents[p.id] ? `<p class="petit" style="margin:8px 0"><b>Sur la table&nbsp;:</b> ${MAT.agents[p.id].map(c => carteM(c)).join(' ')}</p>` : ''}
     ${dossierMJ(p)}
     <div class="rang"><button class="b" data-act="qrSecret" data-id="${p.id}">QR ${esc(deNom(p.nom.split(' ')[0]))}</button>${enDirect() ? (dossier(p.id).cle === E.direct.a[p.id] ? '<span class="etiq ok">QR montré · suit en direct</span>' : '<span class="etiq vin">à scanner une fois</span>') : window.__LOCAL ? (dossier(p.id).scan === persoSig(p.id) ? '<span class="etiq ok">à jour</span>' : dossier(p.id).scan ? '<span class="etiq vin">à rescanner</span>' : '<span class="petit doux">jamais montré</span>') : '<span class="petit doux">à montrer à son seul joueur</span>'}</div>
     <div class="rang exp">${mort ? `<button class="b petit" data-act="ressusciter" data-id="${p.id}" data-arme="Annuler la mort ?">Annuler la mort</button>` : `<button class="b petit ko" data-act="mort" data-id="${p.id}" data-arme="Confirmer la mort ?">Mort de l’agent</button>`}</div></div>`;
  }).join('')}</div>
  <h3 style="margin-top:28px">Autour des agents</h3><p class="petit doux">La jauge de relation, de −2 à +2, s’ajoute au seuil des jets d’interaction avec ces personnages (ou s’en retranche).</p>
  <div class="grille" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr))">${(ACTE.maisonnee || ['comtesse', 'hoshi']).filter(id => PNJ[id]).map(id => cartePnj(PNJ[id])).join('')}</div>`;
}

/* ======================================================================== ATLAS */
function posLieu(id, l) { const p = E.pos[id]; return p ? p : { x: l.x, y: l.y }; }
function lieuxTous() { return [...ACTE.tableaux.map(t => ({ id: t.id, nom: t.nom, x: t.x, y: t.y, perso: false })), ...E.lieuxPerso.filter(l => (l.acte || 'I') === ACTE.num).map(l => ({ ...l, perso: true }))]; }
const btnGrand = q => { const on = etatLocalVue.grand === q; return `<button data-grand="${q}" title="${on ? 'Quitter le plein écran' : 'Plein écran'}" aria-label="${on ? 'Quitter le plein écran' : 'Plein écran'}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="${on ? 'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6' : 'M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6'}"/></svg></button>`; };
function grandir(q) {
  etatLocalVue.grand = q; if (q === 'carte' || !q) etatLocalVue.zoom = {};
  document.body.classList.toggle('plein-ecran', !!q);
  try { if (q && !document.fullscreenElement && document.documentElement.requestFullscreen) { const r = document.documentElement.requestFullscreen(); if (r) r.catch(() => {}); } else if (!q && document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
  if (AGENTS) $('#scene')._html = null; rendre();
}
document.addEventListener('click', ev => { const b = ev.target.closest('[data-grand]'); if (b) grandir(etatLocalVue.grand === b.dataset.grand ? null : b.dataset.grand); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && etatLocalVue.grand) grandir(null); });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && etatLocalVue.grand) grandir(null); });
function carteHTML(joueurs) {
  const Z = zoomEtat();
  return `<div class="carto ${Z.z > 1 ? 'zoome' : ''} ${etatLocalVue.grand === 'carte' ? 'grand' : ''}" id="carto"><div class="zoom" style="transform:translate(${Z.x}px,${Z.y}px) scale(${Z.z});--z:${Z.z}"><div class="scene"><img src="${esc(ACTE.carte.image)}" alt="${esc(ACTE.carte.nom)}" draggable="false"></div><div class="marques">
   ${lieuxTous().filter(l => !joueurs || (l.perso ? l.rev : E.lieux[l.id].rev)).map(l => {
     const st = l.perso ? { etat: l.etat || 'neutre', rev: l.rev } : E.lieux[l.id], p = posLieu(l.id, l);
     const coul = ETATS[st.rev || l.perso ? st.etat : 'cache'] || ETATS.neutre;
     return `<button class="mk ${(joueurs ? etatLocalVue.selJ : etatLocalVue.sel) === l.id ? 'sel' : ''} ${!st.rev ? 'cachee' : ''}" data-lieu="${l.id}" data-x="${p.x}" data-y="${p.y}" style="left:${p.x}%;top:${p.y}%;--c:${coul[1]}"><i style="background:${coul[1]}"></i><span>${esc(l.nom)}</span></button>`;
   }).join('')}</div></div><div class="balayage"></div>
   <div class="zoomctl"><button data-zoom="1" title="Zoomer" aria-label="Zoomer">+</button><button data-zoom="-1" title="Dézoomer" aria-label="Dézoomer">−</button><button data-zoom="0" class="un" title="Vue d’ensemble" aria-label="Vue d’ensemble">1:1</button>${btnGrand('carte')}</div></div>
   <div class="leg">${Object.entries(ETATS).filter(([k]) => !joueurs || k !== 'cache').map(([k, v]) => `<span><i style="background:${v[1]}"></i>${v[0]}</span>`).join('')}</div>`;
}
function nomCarte() { return ACTE.num === 'I' && mondeNatal() ? `${mondeNatal()}, le monde natal` : ACTE.carte.nom; }
function vAtlas() {
  const id = etatLocalVue.sel, t = TAB[id], lp = E.lieuxPerso.find(l => l.id === id);
  let panneau = '<p class="doux">Cliquez un lieu sur la carte.</p>';
  if (t) {
    const st = E.lieux[id];
    panneau = `<img class="illus" src="${esc(imgTab(id))}" alt=""><h3 style="margin-top:10px">${esc(t.nom)}</h3><p class="sur">Tableau ${t.num} · ${esc(t.type)}</p>
     <div class="rang">${oeil({ type: 'lieu', id })}<span class="petit doux">montrer la fiche publique</span></div>
     <div class="rang"><span class="sur" style="margin:0">État</span>${seg('etatLieu:' + id, st.etat, Object.entries(ETATS).filter(([k]) => k !== 'cache').map(([k, v]) => [k, v[0]]))}</div>
     <div class="rang"><button class="b petit" data-act="${st.rev ? 'cacher' : 'reveler'}" data-id="${id}">${st.rev ? 'Cacher aux joueurs' : 'Révéler aux joueurs'}</button><button class="b petit" data-act="pilote" data-cle="${id}">Ouvrir dans le pilote</button></div>
     <p>${e2(`tab/${t.id}/public/decor`, t.public.decor)}</p><p class="petit"><b>Enjeu pour les joueurs&nbsp;:</b> ${e2(`tab/${t.id}/public/enjeu`, t.public.enjeu)}</p>
     <div class="spoiler"><b>Couches de secret</b>${t.couches.map((c, k) => `<p class="petit"><b>${k}&nbsp;:</b> ${esc(c)}</p>`).join('')}</div>`;
  } else if (lp) {
    panneau = `<h3>${esc(lp.nom)}</h3><div class="rang">${oeil({ type: 'lieu', id })}</div>
     <div class="rang"><span class="sur" style="margin:0">État</span>${seg('etatPerso:' + id, lp.etat || 'neutre', Object.entries(ETATS).filter(([k]) => k !== 'cache').map(([k, v]) => [k, v[0]]))}</div>
     <div class="rang"><button class="b petit" data-act="revPerso" data-id="${id}">${lp.rev ? 'Cacher aux joueurs' : 'Révéler aux joueurs'}</button></div>
     <p data-ed="lieuPerso.${id}">${esc(txt('lieuPerso.' + id, lp.texte || 'Description à écrire.'))}</p>
     <div class="rang exp"><button class="b petit ko" data-act="supprLieu" data-id="${id}" data-arme="Supprimer ce lieu ?">Supprimer le lieu</button></div>`;
  }
  return `<div class="titre-onglet"><h2>Atlas · ${esc(nomCarte())}</h2><p>Les ${ACTE.tableaux.length} Tableaux de l’acte. ${expert() ? 'En Expérimenté, faites glisser un lieu pour le déplacer.' : 'Passez en Expérimenté (Cabinet) pour déplacer les lieux.'}</p></div>
  <div class="deux"><div>${carteHTML(false)}<div class="rang exp"><input id="nomLieu" placeholder="Nom d’un nouveau lieu" style="flex:1;padding:8px;border:1px solid var(--filet);background:var(--papier2)"><button class="b" data-act="ajoutLieu">Ajouter un lieu</button><button class="b" data-act="posDefaut" data-arme="Replacer tous les lieux ?">Replacer les lieux d’origine</button></div></div>
  <div class="carte coins">${panneau}</div></div>`;
}
function brancherCarte() {
  const c = $('#carto'); if (!c) return;
  c.querySelectorAll('.mk').forEach(m => {
    m.addEventListener('pointerdown', ev => {
      const id = m.dataset.lieu;
      if (!expert() || AGENTS) return;
      ev.preventDefault(); m.setPointerCapture(ev.pointerId);
      let bouge = false;
      const mv = e => { const r = m.closest('.zoom').getBoundingClientRect(); bouge = true; m.style.left = clamp((e.clientX - r.left) / r.width * 100, 0, 100) + '%'; m.style.top = clamp((e.clientY - r.top) / r.height * 100, 0, 100) + '%'; };
      const up = e => { m.removeEventListener('pointermove', mv); m.removeEventListener('pointerup', up);
        if (bouge) { const x = parseFloat(m.style.left), y = parseFloat(m.style.top); maj(E => { const lp = E.lieuxPerso.find(l => l.id === id); if (lp) { lp.x = +x.toFixed(2); lp.y = +y.toFixed(2); } else E.pos[id] = { x: +x.toFixed(2), y: +y.toFixed(2) }; }); }
        else { etatLocalVue.sel = id; rendre(); } };
      m.addEventListener('pointermove', mv); m.addEventListener('pointerup', up);
    });
    m.addEventListener('click', () => { if (expert() && !AGENTS) return; if (AGENTS) { etatLocalVue.selJ = m.dataset.lieu; rendreAgents(); } else { etatLocalVue.sel = m.dataset.lieu; rendre(); } });
  });
}

/* ---------- Zoom et déplacement de la carte (molette, pincement, glisser, boutons) ---------- */
function zoomEtat() { etatLocalVue.zoom = etatLocalVue.zoom || {}; return etatLocalVue.zoom[ACTE.num] = etatLocalVue.zoom[ACTE.num] || { z: 1, x: 0, y: 0 }; }
function zoomAppliquer(nz, cx, cy) {
  const c = $('#carto'), w = c && c.querySelector('.zoom'); if (!w) return;
  const Z = zoomEtat(), W = w.offsetWidth, H = w.offsetHeight;
  nz = clamp(nz, 1, 5);
  if (cx == null) { cx = W / 2; cy = H / 2; }
  Z.x = cx - (cx - Z.x) * nz / Z.z; Z.y = cy - (cy - Z.y) * nz / Z.z; Z.z = nz;
  Z.x = clamp(Z.x, W * (1 - Z.z), 0); Z.y = clamp(Z.y, H * (1 - Z.z), 0);
  w.style.transform = `translate(${Z.x}px,${Z.y}px) scale(${Z.z})`; w.style.setProperty('--z', Z.z);
  c.classList.toggle('zoome', Z.z > 1);
}
function zoomLocal(c, e) { const r = c.querySelector('.zoom').getBoundingClientRect(), Z = zoomEtat(); return [e.clientX - r.left + Z.x, e.clientY - r.top + Z.y]; }
document.addEventListener('wheel', e => {
  const c = e.target.closest && e.target.closest('#carto'); if (!c) return;
  const Z = zoomEtat(); if (Z.z === 1 && e.deltaY > 0) return;
  e.preventDefault(); const [x, y] = zoomLocal(c, e); zoomAppliquer(Z.z * (e.deltaY < 0 ? 1.18 : 1 / 1.18), x, y);
}, { passive: false });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-zoom]'); if (!b) return; const Z = zoomEtat(), k = +b.dataset.zoom; zoomAppliquer(k === 0 ? 1 : Z.z * (k > 0 ? 1.5 : 1 / 1.5)); });
document.addEventListener('dblclick', e => { const c = e.target.closest && e.target.closest('#carto'); if (!c || e.target.closest('.mk,.zoomctl')) return; const [x, y] = zoomLocal(c, e); zoomAppliquer(zoomEtat().z * 1.8, x, y); });
{ const pts = new Map(); let base = null;
  document.addEventListener('pointerdown', e => {
    const c = e.target.closest && e.target.closest('#carto'); if (!c || e.target.closest('.mk,.zoomctl')) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { c.setPointerCapture(e.pointerId); } catch (_) {}
    base = null;
  });
  document.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; const c = $('#carto'); if (!c) { pts.clear(); return; }
    const av = pts.get(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const Z = zoomEtat();
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), m = { clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 };
      if (base) { const [x, y] = zoomLocal(c, m); zoomAppliquer(Z.z * d / base, x, y); }
      base = d; e.preventDefault();
    } else if (pts.size === 1 && Z.z > 1) {
      Z.x += e.clientX - av.x; Z.y += e.clientY - av.y; zoomAppliquer(Z.z); e.preventDefault();
    }
  });
  const fin = e => { pts.delete(e.pointerId); base = null; };
  document.addEventListener('pointerup', fin); document.addEventListener('pointercancel', fin);
}

/* ======================================================================== VISAGES et PUISSANCES */
function vVisages() {
  const mai = ACTE.maisonnee || ['comtesse', 'hoshi'];
  const groupes = [...ACTE.tableaux.map(t => [`Tableau ${t.num} · ${t.nom}`, t.pnj.filter(id => !mai.includes(id))])].filter(g => g[1].length);
  return `<div class="titre-onglet"><h2>Visages</h2><p>Les personnages de l’acte, par Tableau. Les agents et leurs proches sont dans l’onglet Maisonnée. La jauge de relation, de −2 à +2, s’ajoute au seuil des jets d’interaction avec eux (ou s’en retranche).</p></div>
  ${groupes.map(([g, ids]) => `<h3 style="margin-top:20px">${esc(g)}</h3><div class="grille">${ids.map(id => cartePnj(PNJ[id])).join('')}</div>`).join('')}`;
}
function cartePnj(p) {
  const r = E.rel.pnj[p.id] || 0;
  return `<div class="carte coins pnj"><div class="rang" style="flex-wrap:nowrap;align-items:flex-start">${visage(p)}<div style="flex:1"><h3>${esc(p.nom)}</h3><div class="role">${e2(pnjCle(p.id) + 'role', p.role)}</div>
   <div class="rang">${jauge('pnj', p.id, r)}${oeil({ type: 'pnj', id: p.id })}</div><p class="petit">Seuil d’interaction&nbsp;: <b>${signe(r) || '±0'}</b>${E.vus.pnj[p.id] ? ' · <span class="etiq ok">connu des joueurs</span>' : ''}</p></div></div>
   ${p.public && expert() ? `<p class="petit"><b>Ce que voient les joueurs&nbsp;:</b> ${e2(pnjCle(p.id) + 'public', p.public)}</p>` : ''}
   ${p.presence ? `<p class="petit"><b>Présence&nbsp;:</b> ${e2(pnjCle(p.id) + 'presence', p.presence)}</p>` : ''}
   ${p.profil ? `<p class="petit"><b>Profil&nbsp;:</b> ${e2(pnjCle(p.id) + 'profil', p.profil)}</p>` : ''}${p.talent ? `<p class="petit"><b>Talent&nbsp;:</b> ${e2(pnjCle(p.id) + 'talent', p.talent)}</p>` : ''}
   ${p.voix ? `<p class="petit"><b>Voix&nbsp;:</b> ${e2(pnjCle(p.id) + 'voix', p.voix)}</p>` : ''}${p.citation ? `<p><i>${e2(pnjCle(p.id) + 'citation', p.citation)}</i></p>` : ''}
   ${p.principes && p.principes.length ? `<details><summary class="petit">Principes</summary><div class="princ">${p.principes.map(([n, v, m]) => `<b>${esc(n)}</b><span>${v}</span><i>${esc(m)}</i>`).join('')}</div></details>` : ''}
   ${commentaireKrell(p.id) ? `<div class="bulle petit"><b>Krell&nbsp;:</b> ${esc(commentaireKrell(p.id))}</div>` : ''}</div>`;
}
function emblem(id) {
  const c = 'currentColor', s = { balance: '<path d="M32 10v40M18 50h28M14 22h36M14 22l-6 14h12zM50 22l-6 14h12z"/>', chevron: '<path d="M10 44 32 14l22 30M18 50 32 30l14 20"/>', losange: '<path d="M32 8 54 32 32 56 10 32z"/><circle cx="32" cy="32" r="6"/>',
    'cercle-brise': '<path d="M32 10a22 22 0 1 1-20 13"/><path d="M14 14l8 8"/>', ailes: '<path d="M32 40 8 18l12 26zM32 40l24-22-12 26zM32 40v14"/>', triangle: '<path d="M10 14h44L32 54z"/><path d="M20 24h24M26 34h12"/>',
    orbe: '<circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="10"/><path d="M32 8v48"/>', anneau: '<circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="13"/><path d="M32 19v26M24 32h16"/>', couronne: '<path d="M12 46 8 18l14 12 10-16 10 16 14-12-4 28z"/><path d="M12 52h40"/><circle cx="32" cy="36" r="4"/>' }[PUID[id].emb];
  return `<svg class="emb" viewBox="0 0 64 64" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" style="color:${esc(PUID[id].couleur)}">${s}</svg>`;
}
function vPuissances() {
  return `<div class="titre-onglet"><h2>Puissances</h2><p>Maisons, ordres et compagnies. La jauge de −2 à +2 s’ajoute au seuil des jets d’interaction avec leurs gens. Les emblèmes sont des créations originales.</p></div>
  <div class="grille">${PUI.filter(p => !p.actes || p.actes.includes(ACTE.num)).map(p => { const r = E.rel.pui[p.id] || 0, T = p.texte || {}; return `<div class="carte coins"><div class="rang" style="flex-wrap:nowrap">${emblem(p.id)}<div><h3 style="margin:0">${esc(p.nom)}</h3><div class="petit doux">${esc(ACTE.num !== 'I' && p.sousApres || p.sous)}</div></div></div>
   <div class="rang">${jauge('pui', p.id, r)}${oeil({ type: 'pui', id: p.id })}</div>
   ${T.presence ? `<p class="petit">${esc(T.presence)}</p>` : ''}${T.profil ? `<p class="petit"><b>Profil&nbsp;:</b> ${esc(T.profil)}</p>` : ''}${T.talent ? `<p class="petit"><b>Talent&nbsp;:</b> ${esc(T.talent)}</p>` : ''}${T.citation ? `<p><i>${esc(T.citation)}</i></p>` : ''}</div>`; }).join('')}</div>`;
}

/* ======================================================================== le guide : Ossian Krell, Mentat de Vunt */
const KRELL_PNJ = {
  comtesse: 'Elle sait qu’elle meurt. Joue-la comme une femme qui range ses affaires&nbsp;: chaque scène avec elle doit sentir le compte à rebours.',
  vunt: 'C’est toi, Hadrek. Parle bas, laisse les silences travailler. Tu ne menaces jamais&nbsp;: tu transmets des souhaits.',
  korr: 'Un lâche avec un registre. Il plie dès qu’on lui promet la vie&nbsp;; ne lui offre pas de panache.',
  ouro: 'Elle compte ses morts. Si les agents les comptent avec elle, ils ont les mineurs.',
  dren: 'Il méprise les blasons. Fais-le répondre en chiffres, et laisse un joueur découvrir qu’il dit vrai.',
  obo: 'Vénal sans haine. Il vendra son maître au premier qui paie, toi compris.',
  reiko: 'L’honneur avant la victoire. Une belle défaite la gagne mieux qu’un coup bas.',
  nao: 'Silence et attention. Elle ne provoque pas&nbsp;: elle attend qu’on soit digne d’elle.',
  bako: 'Un honnête homme qu’on fait mal agir. Il veut qu’on le délivre de ce secret.',
  solen: 'Il sait qu’il est à la mauvaise place. Ne le rends pas méchant&nbsp;; rends-le digne.',
  veln: 'Tout se pèse. Si on la contraint, elle s’en souviendra à l’Acte II.',
  courtier: 'Il ne menace pas, il rappelle. Laisse entendre qu’il sait un secret de la table, sans dire lequel.',
  dain: 'Une rancune devenue colonne vertébrale. La Voix ferme sa porte pour toujours.',
  kei: 'La vraie serrure des Cendres. Qui la gagne n’a plus besoin de convaincre Daïn.',
  wira: 'Combien&nbsp;? Rien d’autre. Elle tient parole, au gramme près.',
  nesh: 'Le seul qui rit sous le feu. Donne-lui une réplique par scène, pas plus.',
  hoshi: 'Elle a donné un mari à la Maison. Elle juge l’héritière à ses morts.'
};
function commentaireKrell(id) { return (KRELL_PNJ[id] || '').replace(/&nbsp;/g, NB); }
function aideOnglet(o) {
  const deb = !expert();
  const A = {
    cabinet: [`Ici, tu règles la console. <b>Système de règles</b>&nbsp;: Système Mélange ou Les Agents de Dune&nbsp;; les jets du pilote et les fiches suivent ton choix.`,
      `<b>Guidage</b>&nbsp;: en Débutant, le pilote fait tout pour toi. En Expérimenté, tu retrouves la liste des Tableaux, la micro-gestion et l’édition.`,
      `Ouvre <b>Ouvrir l’écran des Agents</b> sur le vidéoprojecteur. Les téléphones scannent le <b>QR des téléphones</b>.`,
      `Avant chaque séance, <b>Sauvegarder (.json)</b>. On ne fait jamais confiance à une seule copie.`],
    tableau: deb ? [`Choisis un Tableau, ou laisse-moi te conseiller&nbsp;: celui qui porte l’étiquette <b>conseillé</b>. Commence par le <b>Prologue</b>.`,
      `Ensuite, suis les étapes&nbsp;: <b>Étape suivante · projetée</b> montre aux joueurs l’image ou le texte, et te le signale.`,
      `À la <b>Phase Intrigue</b>, choisis l’aboutissement&nbsp;: la console applique les effets une seule fois, même si un co-MJ clique de son côté. Pour revenir en arrière, <b>Annuler ce résultat</b> (deux clics).`]
      : [`Tu as la liste complète. Chaque Tableau garde sa <b>Fiche complète (micro-gestion)</b> sous le pilote&nbsp;: branches, issues, suites, et <b>Modifier les textes</b>.`,
      `Change d’acte avec les boutons <b>Acte I, II, III</b>&nbsp;: deux clics. `],
    maison: [`La Maison est un personnage. Les <b>Domaines</b> montent par la conquête, jamais par l’entraînement.`,
      `<b>Dépenser 1 jeton (+1 Menace)</b> demande deux clics&nbsp;: chaque grain d’épice dépensé me revient, à moi, à toi, à Giedi Prime.`,
      `Les horloges se cochent d’un clic. « Le désert remue » reste secrète&nbsp;: les joueurs ne la voient jamais.`],
    archives: [`<b>Lire</b> ouvre le livre page à page. <b>Télécharger le PDF</b> l’enregistre.`, `Le livret de l’acte est pour toi seul. Les règles, le livret d’Akira et la <b>fiche vierge</b> sont pour la table.`],
    registre: [`Tout ce que tu as montré s’inscrit ici. Une erreur&nbsp;? <b>Retirer</b>&nbsp;: l’entrée disparaît aussi des téléphones.`, `Les écrans techniques, l’accueil et le QR, n’y entrent jamais.`],
    maisonnee: [`Dis-moi qui joue&nbsp;: <b>Joué</b> ou <b>Non joué</b>. L’amorce de la réserve en dépend.`, `<b>QR personnel</b> ouvre la partie secrète sur le téléphone d’un seul joueur. Pas de verrou&nbsp;: on compte sur leur honneur.`],
    atlas: deb ? [`Clique un lieu pour sa fiche. <b>Révéler aux joueurs</b> l’ajoute à leur carte.`] : [`Fais glisser un lieu pour le déplacer. <b>Ajouter un lieu</b> crée un repère&nbsp;; <b>Supprimer le lieu</b> demande deux clics.`],
    visages: [`La jauge va de −2 à +2. Elle s’ajoute au seuil du joueur qui traite avec ce personnage. Je t’ai laissé un mot sur chacun.`],
    puissances: [`Même jauge pour les Maisons et les ordres. Les résultats du pilote les déplacent seuls&nbsp;: Caradec ralliée, Vohr apaisée.`]
  };
  return A[o] || [];
}
function aideEtape() {
  const p = E.pilote; if (!p || etatLocalVue.onglet !== 'tableau') return '';
  const e = etapes(p.cle)[p.etape] || {};
  const S = { intrigue: 'Le seuil, c’est le total de succès sur 3 à 5 jets. Sous le seuil à la fin, c’est un échec&nbsp;; atteint avec un jet d’avance, une réussite majeure.',
    compli: 'Une complication n’est pas une punition. C’est une porte. Ouvre-la quand la table a été trop prudente.', recolte: 'Fais-leur compter ce qu’ils ont repris. Vael, elle, compte ce qu’ils ont perdu.',
    lancer: 'Le ton de l’Acte I est intime et politique. Le danger vient d’en haut, pas des armées.', ame: 'Ne les aide pas. Ce choix est le leur, et il nous intéresse beaucoup.' };
  return S[e.id] ? `<div class="bulle"><b>Sur cette étape&nbsp;:</b> ${S[e.id]}</div>` : '';
}
function ouvrirGuide() {
  const d = $('#guide');
  d.querySelector('.corps').innerHTML = `<div class="krell">${monogramme(GUIDE_NOM)}<div><b>${GUIDE_NOM}</b><br><span class="petit doux">Mentat au service de ${MJ_NOM}, les lèvres rougies de sapho</span></div></div>
   <p class="petit">Écoute, Hadrek. Tu es l’œil du Baron sur ce monde gris&nbsp;; je suis ta mémoire. Voici ce qu’il faut savoir de l’onglet <b>${esc((ONGLETS.find(o => o[0] === etatLocalVue.onglet) || [])[1])}</b>.</p>
   ${aideOnglet(etatLocalVue.onglet).map(x => `<div class="bulle">${x}</div>`).join('')}${aideEtape()}
   <p class="petit doux">Mode ${expert() ? 'Expérimenté' : 'Débutant'} · ${E.systeme === 'officiel' ? 'Les Agents de Dune' : 'Système Mélange'}.</p>`;
  if (!d.open) d.showModal();
}

/* ======================================================================== actions */
const ACTIONS = {
  systeme: d => maj(E => E.systeme = d.v), guidage: d => maj(E => E.guidage = d.v), boite: d => maj(E => E.boite = d.v === 'oui'), theme: d => maj(E => E.theme = d.v),
  liberer: () => liberer(),
  adresse: () => { const v = $('#adresse').value.trim(); if (v && !/^https:\/\//.test(v)) { toast('L’adresse doit commencer par https://'); return; } maj(E => E.adresse = v); },
  copierLien: async () => { try { await navigator.clipboard.writeText(lienJoueurs()); toast('Adresse copiée'); } catch (e) { toast(lienJoueurs()); } },
  directOui: () => { maj(E => { E.direct = { ...(E.direct && E.direct.t ? E.direct : clesDirect()), on: 1 }; }); toast('Direct ouvert : montrez à chaque joueur le QR de son agent.'); },
  directNon: () => { maj(E => { E.direct.on = 0; }); peindreDirect(); toast('Direct coupé. Les QR déjà scannés resserviront.'); },
  directCles: () => { const v = E.direct, em = EMET; EMET = null; ENVOYE = {}; if (em) Promise.all([v.t, ...Object.values(v.a)].map(k => em.effacer(k))).finally(() => setTimeout(() => em.fermer(), 1500)); maj(E => { E.direct = { ...clesDirect(), on: 1 }; }); toast('Nouvelles clés : chaque joueur rescanne son QR.'); },
  qrMaj: () => { const u = adresse() + '#agents-maj-' + encoderMaj(); ouvrirFen('Mise à jour des téléphones', `<div style="text-align:center"><div class="qr" data-qr="${esc(u)}" data-qrw="726" style="max-width:min(100%,70vh);margin:0 auto"></div><p class="petit doux">Chaque joueur scanne ce QR&nbsp;: son téléphone enregistre l’état de la Maison, de la carte et du Registre.</p></div>`); },
  ambiance: d => maj(E => E.ambiance = d.v),
  sauvegarder: () => sauvegarder(),
  zero: () => { maj(E2 => { const t = E2.theme, dr = E2.direct; Object.keys(E2).forEach(k => delete E2[k]); Object.assign(E2, E0(), { theme: t }, dr ? { direct: dr } : {}); }); toast('La campagne repart de zéro.'); },
  acte: d => { passerActe(d.v); etatLocalVue.onglet = 'tableau'; rendre(); },
  choisir: d => { const o = TAB[d.id].choixOpts.find(x => x.id === d.v); maj(E => { if ((E.choix || {})[d.id]) return; E.choix = E.choix || {}; E.choix[d.id] = d.v; E.faits[d.id + ':choix'] = { choix: d.v, ops: o.ops, inv: appliquer(o.ops), ts: Date.now() }; }); },
  annulerChoix: d => maj(E => { const f = E.faits[d.id + ':choix']; if (f) { defaire(f.inv); delete E.faits[d.id + ':choix']; } delete E.choix[d.id]; }),
  fait: (d, el) => { const ops = JSON.parse(el.dataset.ops); resultat(d.cle, 'ok', ops); },
  intermede: d => { etatLocalVue.inter = (d && d.v) || etatLocalVue.inter || (ACTE.num === 'I' ? 'I' : 'II'); ouvrirFen('Intermède', interHTML(etatLocalVue.inter)); $('#fen').dataset.vue = 'inter'; },
  interVoir: d => { etatLocalVue.inter = d.v; $('#fen .corps').innerHTML = interHTML(d.v); },
  geste: d => { const t = TAB[d.t], g = t.gestes.find(x => x.id === d.g); let n = 0; while (E.faits[`${t.id}:g:${g.id}:${n}`]) n++; resultat(`${t.id}:g:${g.id}:${n}`, 'ok', g.ops); },
  forge: () => { ouvrirFen('Séance zéro · La Forge', forgeHTML()); $('#fen').dataset.vue = 'forge'; },
  fo: d => { if (forgeScellee()) return; maj(E => { const F = E.forge = E.forge || {}; const v = d.v;
    if (d.k === 'wt') { F.wtraits = F.wtraits || []; const i = F.wtraits.indexOf(v); if (i >= 0) F.wtraits.splice(i, 1); else if (F.wtraits.length < 2) F.wtraits.push(v); }
    else if (d.k === 'voc') { F.voc = v; F.libre = null; }
    else F[d.k] = F[d.k] === v && (d.k === 'opt' || d.k === 'libre') ? null : v; }); },
  forgeEtape: d => { etatLocalVue.forgeEtape = +d.n; $('#fen .corps').innerHTML = forgeHTML(); },
  forgeMontrer: () => montrer({ type: 'forge' }),
  forgeImprimer: () => {
    if (!window.__LOCAL) { enregistrerFichier('fiche-maison-nagara.html', new Blob([`<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><title>Maison Nagara</title><style>body{font:12pt/1.5 Georgia,serif;max-width:17cm;margin:1.5cm auto;color:#241a14}h1,h2,h3{font-weight:600;color:#5a1620}img{display:none}.devise{font-size:15pt;font-style:italic;color:#7d602a}table{border-collapse:collapse}td,th{padding:3px 8px;border-bottom:1px solid #ccb98a;text-align:left}button{border:1px solid #7d602a;width:11px;height:11px;padding:0;margin:1px;background:none}button.on{background:#7d602a}</style>${forgeFiche(false)}</html>`], { type: 'text/html' })); return; } const w = document.createElement('div'); w.id = 'impression'; w.innerHTML = forgeFiche(false); document.body.appendChild(w); document.body.classList.add('imprime'); setTimeout(() => { window.print(); document.body.classList.remove('imprime'); w.remove(); }, 100); },
  forgeImport: () => { const c = ($('#forgeCode') || {}).value || ''; const o = decoderForge(c.trim()); if (!o) { toast('Code de la Forge illisible.'); return; } maj(E => { E.forge = o; }); toast('Maison importée depuis la Forge.'); },
  forgeSceller: () => { const ops = forgeOps(); if (!ops) { toast('Il manque des choix : voir la liste en rouge.'); return; } resultat('forge', 'scelle', ops); toast('La Maison est scellée : le Prologue peut commencer.'); },
  textesLus: d => maj(E => { E.integral = d.v === 'integral'; E.montre = null; if (E.pilote) E.pilote.etape = 0; }),
  interTel: d => maj(E => { E.intermede = E.intermede === d.v ? null : d.v; }),
  interChoix: d => { maj(soumission); const S = INTER[d.n].saynetes.find(x => x.agent === d.a), c = S.choix.find(x => x.id === d.c); resultat('inter-' + d.n + ':' + d.a, d.c, c.ops); },
  pilote: d => maj(E => { E.pilote = { cle: d.cle, etape: 0 }; E.lieux[d.cle] && (E.ambiance = TAB[d.cle].ambiance); }) && (etatLocalVue.onglet = 'tableau', etapeAuto(0), rendre()),
  quitterPilote: () => maj(E => E.pilote = null),
  etape: d => { const n = +d.n; maj(E => { E.pilote.etape = n; }); etapeAuto(n); window.scrollTo({ top: 0 }); },
  resultat: d => { if (d.cle.startsWith('navette:')) { resultat(d.cle, d.choix, navOps(d.cle, d.choix)); return; } const t = TAB[d.cle.split(':')[0]], part = d.cle.split(':')[1]; const ops = part === 'intrigue' ? t.fx[d.choix] : (t.jets[+part.slice(3)] || {})[d.choix] || []; resultat(d.cle, d.choix, ops); },
  annuler: d => annuler(d.cle),
  intrigueJet: d => maj(E => { const c = E.intrigue[d.id] || { prog: 0, seuil: TAB[d.id].intrigue.seuil }; c.jets = c.jets === +d.n ? +d.n - 1 : +d.n; E.intrigue[d.id] = c; }),
  intriguePas: d => maj(E => { const c = E.intrigue[d.id] || { prog: 0, seuil: TAB[d.id].intrigue.seuil }; c.prog = c.prog === +d.n ? +d.n - 1 : +d.n; E.intrigue[d.id] = c; }),
  seuil: d => maj(E => { const c = E.intrigue[d.id] || { prog: 0, seuil: TAB[d.id].intrigue.seuil }; c.seuil = clamp(c.seuil + +d.d, 2, 12); c.prog = Math.min(c.prog, c.seuil); E.intrigue[d.id] = c; }),
  finTableau: d => maj(E => { E.tableaux[cleJ(d.cle)] = 'joue'; E.pilote = null; }),
  enchainer: d => { maj(E => { E.tableaux[cleJ(d.cle)] = 'joue'; E.pilote = { cle: d.v, etape: 0 }; if (TAB[d.v]) E.ambiance = TAB[d.v].ambiance; }); etapeAuto(0); window.scrollTo({ top: 0 }); },
  equipe: d => maj(E => { E.equipes = E.equipes || {}; E.equipes[d.id] = d.v; }),
  navPas: d => maj(E => { const n = +d.n; E.navette = E.navette || { tenue: 0, chute: 1 }; E.navette[d.k] = (E.navette[d.k] || 0) === n ? n - 1 : n; }),
  navZero: () => maj(E => { E.navette = { tenue: 0, chute: 1 }; Object.keys(E.faits).filter(k => k.startsWith('navette:')).forEach(k => delete E.faits[k]); }),
  amorce: () => maj(E => { const q = quota(); E.maison.res += joues().length * q; E.maison.amorce = true; }),
  ame: d => maj(E => { E.maison.ame = d.v; if (d.v === 'monnayer') { E.faits['cloture:ame'] = { choix: 'monnayer', ops: [['horl', 'faveur', 4]], inv: appliquer([['horl', 'faveur', 4]]), ts: Date.now() }; } }),
  annulerAme: () => maj(E => { if (E.faits['cloture:ame']) { defaire(E.faits['cloture:ame'].inv); delete E.faits['cloture:ame']; } E.maison.ame = null; }),
  reveler: d => maj(E => E.lieux[d.id].rev = true), cacher: d => maj(E => E.lieux[d.id].rev = false),
  horl: d => maj(E => { E.horl[d.id] = E.horl[d.id] === +d.n ? +d.n - 1 : +d.n; }),
  dom: d => maj(E => { const v = E.maison.dom[d.id]; E.maison.dom[d.id] = v === +d.n ? +d.n - 1 : +d.n; }),
  statut: d => maj(E => E.maison.statut = d.v), regence: () => maj(E => E.maison.regence = !E.maison.regence),
  res: d => maj(E => E.maison.res = Math.max(0, E.maison.res + +d.d)),
  depenser: () => maj(E => { if (E.maison.res > 0) { E.maison.res--; E.maison.menace++; } }),
  menace: d => maj(E => E.maison.menace = Math.max(0, E.maison.menace + +d.d)),
  infl: d => maj(E => E.maison.infl = clamp(E.maison.infl + +d.d, 0, 10)),
  trait: d => maj(E => E.maison.traits[d.id] = !E.maison.traits[d.id]),
  spec: d => maj(E => E.maison.spec = E.maison.spec === d.v ? null : d.v),
  atoutNiv: d => maj(E => { const a = E.maison.atouts.find(x => x.id === d.id); if (a) a.niv = clamp(a.niv + +d.d, 0, 3); }),
  atoutSuppr: d => maj(E => E.maison.atouts = E.maison.atouts.filter(x => x.id !== d.id)),
  atoutAjout: () => { const v = $('#nouvelAtout').value.trim(); if (v) maj(E => E.maison.atouts.push({ nom: v, niv: 0, id: uid() })); },
  lire: d => ouvrirLecteur(d.id, 1), page: d => ouvrirLecteur(d.id, +d.n),
  telecharger: d => telecharger(d.src),
  retirer: d => maj(E => { const r = E.registre.find(x => x.k === d.k); E.registre = E.registre.filter(x => x.k !== d.k); if (r && E.montre && estMontre({ type: r.type, id: r.id, sub: r.sub, src: r.src })) E.montre = null; }),
  qrSecret: d => {
    const p = PJID[d.id], L = joues(), k = L.findIndex(x => x.id === p.id), v = L.length > 1 && k >= 0 ? L[(k + 1) % L.length] : null, u = persoUrl(p.id);
    if (u.length > QR_MAX + 500) return toast('Dossier trop long pour un QR : retirez un ancien secret ou un ancien atout.');
    ouvrirFen('QR ' + deNom(p.nom), `<div style="text-align:center"><p style="margin-top:0">Pour le seul joueur qui incarne <b>${esc(p.nom)}</b>.</p><div class="qr" data-qr="${esc(u)}" data-qrw="${window.__LOCAL ? 726 : 300}" style="max-width:min(100%,56vh);margin:0 auto"></div><p class="petit doux">${enDirect() ? 'À scanner une seule fois&nbsp;: sa fiche, ses secrets et la table suivront ensuite en direct.' : window.__LOCAL ? 'Son téléphone reçoit sa fiche et l’état de la table. À rescanner après chaque Tableau, ou au moins en fin de séance.' : 'Sa fiche suit ensuite la partie en direct.'}</p>${v ? `<button class="b" data-act="qrSecret" data-id="${v.id}">Agent suivant&nbsp;: ${esc(v.nom.split(' ')[0])}</button>` : ''}</div>`);
    if (window.__LOCAL) majDos(p.id, z => { z.scan = persoSig(p.id); if (enDirect()) z.cle = E.direct.a[p.id]; });
  },
  planVoir: d => { etatLocalVue.planVu = d.v === '1'; etatLocalVue.pion = null; rendre(); },
  planLache: () => { etatLocalVue.pion = null; rendre(); },
  planVer: d => planMaj(d.id, P => { P.v = clamp(P.v + +d.d, 0, PLANS.tableaux[d.id].ver[2]); }),
  planTempete: d => planMaj(d.id, P => { P.t = P.t ? 0 : 1; }),
  planCache: d => { etatLocalVue.pion = null; planMaj(d.id, P => { P.c[d.q] = +d.v; }); },
  planZero: d => { etatLocalVue.pion = null; maj(E => { delete E.plans[d.id]; }); },
  dosOuvert: d => { etatLocalVue.dos = etatLocalVue.dos === d.id ? null : d.id; },
  dosAjout: d => { const n = $('#dos-' + d.z + '-' + d.id), v = n.value.trim(); if (v) majDos(d.id, z => { z[d.z].push(d.z === 'atouts' ? { nom: v, niv: 0, id: uid() } : v); }); },
  dosSuppr: d => majDos(d.id, z => { z[d.z].splice(+d.k, 1); }),
  dosNiv: d => majDos(d.id, z => { const a = z.atouts[+d.k]; a.niv = clamp(a.niv + +d.d, 0, 3); }),
  dosBase: d => majDos(d.id, z => { const b = PJID[d.id].atoutNiv; z.bonus = clamp(b + z.bonus + +d.d, 0, 3) - b; }),
  mort: d => maj(E => E.morts[d.id] = true), ressusciter: d => maj(E => delete E.morts[d.id]),
  rel: d => maj(E => { E.rel[d.t][d.id] = +d.n; }),
  edition: () => { etatLocalVue.edition = !etatLocalVue.edition; rendre(); toast(etatLocalVue.edition ? 'Cliquez un texte pour le modifier ; il s’enregistre en quittant le champ.' : 'Édition terminée.'); },
  revPerso: d => maj(E => { const l = E.lieuxPerso.find(x => x.id === d.id); if (l) l.rev = !l.rev; }),
  supprLieu: d => { maj(E => { E.lieuxPerso = E.lieuxPerso.filter(x => x.id !== d.id); }); etatLocalVue.sel = null; },
  ajoutLieu: () => { const v = $('#nomLieu').value.trim(); if (!v) { toast('Donnez un nom au lieu.'); return; } const id = 'perso-' + uid(); maj(E => E.lieuxPerso.push({ id, nom: v, x: 50, y: 50, etat: 'neutre', rev: false, texte: '', acte: ACTE.num })); etatLocalVue.sel = id; rendre(); },
  posDefaut: () => maj(E => E.pos = {}),
};
// sélecteurs segmentés génériques : etatLieu:<id>, etatPerso:<id>, joue:<id>
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a.startsWith('etatLieu:')) maj(E => E.lieux[a.slice(9)].etat = b.dataset.v);
  else if (a.startsWith('etatPerso:')) maj(E => { const l = E.lieuxPerso.find(x => x.id === a.slice(10)); if (l) l.etat = b.dataset.v; });
  else if (a.startsWith('joue:')) maj(E => E.joues[a.slice(5)] = b.dataset.v === 'oui');
});
document.addEventListener('change', ev => {
  if (ev.target.matches('[data-fo]') && !forgeScellee()) { const k = ev.target.dataset.fo, v = ev.target.value; maj(E => { E.forge = E.forge || {}; E.forge[k] = v; }); }
  if (ev.target.id === 'restaurer') { const f = ev.target.files[0]; if (!f) return; f.text().then(t => { try { const d = JSON.parse(t); if (!d || !d.maison) throw 0; maj(E2 => { const dr = E2.direct, vus = Object.entries(E2.dossiers || {}).filter(([, z]) => z.cle); Object.keys(E2).forEach(k => delete E2[k]); Object.assign(E2, chargerEtat(sansCles(d))); if (dr) { E2.direct = dr; vus.forEach(([id, z]) => { E2.dossiers[id] = { ...(E2.dossiers[id] || {}), cle: z.cle }; }); } }); toast('Campagne restaurée.'); } catch (e) { toast('Ce fichier n’est pas une sauvegarde de la console.'); } }); }
  if (ev.target.matches('select[data-act=associer]') && ev.target.value) { const v = ev.target.value, s = ev.target.dataset.src; maj(E => E.images[v] = s); toast('Image associée.'); }
  if (ev.target.matches('select[data-act=pageSel]')) ouvrirLecteur(ev.target.dataset.id, +ev.target.value);
});
function passerActe(n) {
  maj(E => {
    E.transitions = E.transitions || {};
    if (n !== 'I') soumission(E);
    if (n !== 'I' && !E.transitions[n]) {
      const A2 = ACTES[n], M = E.maison;
      E.transitions[n] = { resAvant: M.res, statutAvant: M.statut, domAvant: { ...M.dom }, ts: Date.now() };
      M.statut = A2.statut || M.statut;
      (A2.baseDomaines ? Object.entries(A2.baseDomaines) : []).forEach(([k, v]) => { M.dom[k] = Math.max(M.dom[k], v); });
      M.progression = (M.progression || 0) + M.res; M.res = 0; M.amorce = false;
      Object.entries(A2.traitsDebloques || {}).forEach(([k]) => { if (M.traits[k] == null) M.traits[k] = false; });
    }
    E.acte = n; E.pilote = null;
  });
  toast(`Acte ${n}. La réserve restante est convertie en progression ; amorcez la nouvelle au Prologue.`);
}
function testReprise(t) {
  if (!t) return true;
  if (t.horl) return (E.horl[t.horl] || 0) >= t.min;
  if (t.ame) return E.maison.ame === t.ame;
  if (t.fait) return !!E.faits[t.fait] && (!t.choix || E.faits[t.fait].choix === t.choix);
  return true;
}
function repriseHTML() {
  const L = ACTE.reprise; if (!L || !L.length) return '';
  return `<div class="encadre"><b>Reprendre l’acte précédent</b>${L.map(x => { const ok = testReprise(x.test), f = E.faits['reprise:' + x.cle];
    return `<div class="rang" style="justify-content:space-between;align-items:flex-start;border-bottom:1px solid var(--filet);padding-bottom:6px"><span><b>${esc(x.titre)}</b> ${ok ? '<span class="etiq vin">s’applique</span>' : '<span class="etiq">ne s’applique pas</span>'}<br><span class="petit">${esc(x.texte)}</span></span>
     ${x.ops && x.ops.length ? (f ? `<button class="b petit ko" data-act="annuler" data-cle="reprise:${x.cle}" data-arme="Annuler ?">Annuler</button>` : `<button class="b petit ${ok ? 'plein' : ''}" data-act="fait" data-cle="reprise:${x.cle}" data-ops='${esc(JSON.stringify(x.ops))}'>Appliquer (${esc(fxTexte(x.ops))})</button>`) : ''}</div>`; }).join('')}</div>`;
}
function etapeAuto(n) { const p = E.pilote; if (!p) return; const e = etapes(p.cle)[n]; if (e && e.auto && !estMontre(e.auto)) montrer(e.auto, true); }
async function enregistrerFichier(nom, blob) {
  let dl = null; try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) {}
  if (dl) { try { await dl.save({ filename: nom, data: blob }); return; } catch (e) { toast('Enregistrement refusé.'); return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function sansCles(e) { const d = cp(e); delete d.direct; Object.values(d.dossiers || {}).forEach(z => { delete z.cle; }); return d; }
function sauvegarder() { const d = new Date(), n = `cendres-au-sang-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`; enregistrerFichier(n, new Blob([JSON.stringify(sansCles(E), null, 1)], { type: 'application/json' })); }
async function telecharger(src) { try { const r = await fetch(src); if (!r.ok) throw 0; enregistrerFichier(src.split('/').pop(), await r.blob()); } catch (e) { window.open(src, '_blank'); } }

/* ======================================================================== QR */
function qrs(racine) {
  if (typeof QRCode === 'undefined') return;
  (racine || document).querySelectorAll('[data-qr]:not([data-fait])').forEach(n => { n.dataset.fait = '1'; try { new QRCode(n, { text: n.dataset.qr, width: +n.dataset.qrw || 160, height: +n.dataset.qrw || 160, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel ? QRCode.CorrectLevel.L : 1 }); } catch (e) { n.textContent = n.dataset.qr; } });
}
const ETL = { nagara: 'n', allie: 'a', ennemi: 'e', neutre: 'u', cache: 'c' }, LET = Object.fromEntries(Object.entries(ETL).map(([k, v]) => [v, k]));
const TMO = ['tableau', 'recit', 'image', 'pnj', 'pui', 'lieu', 'pj', 'maison', 'forge', 'regle', 'navpiste', 'horloges', 'regles', 'plan'];
const b36 = n => n.toString(36), codeM = m => { const t = TMO.indexOf(m.type); if (t < 0) return '';
  const id = m.type === 'tableau' || (m.type === 'lieu' && TAB[m.id]) ? '~' + b36(TOUS_T.findIndex(x => x.id === m.id)) : m.type === 'pnj' ? '~' + b36(PNJ_IDS.indexOf(m.id)) : (m.id ?? '');
  return [b36(t), id, m.sub ?? '', m.part || '', m.acte || '', m.src || ''].join('*').replace(/\*+$/, ''); };
const lireM = c => { const [t, id, sub, part, acte, src] = c.split('*'), type = TMO[parseInt(t, 36)], m = { type };
  if (id) m.id = id[0] === '~' ? (type === 'pnj' ? PNJ_IDS[parseInt(id.slice(1), 36)] : (TOUS_T[parseInt(id.slice(1), 36)] || {}).id) : id;
  if (sub) m.sub = sub; if (part) m.part = +part; if (acte) m.acte = acte; if (src) m.src = src; return m; };
const enB64 = o => btoa(unescape(encodeURIComponent(o))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const QR_MAX = 1400; // au-delà, un téléphone peine à lire le QR projeté
function encoderMaj(max = QR_MAX) {
  const M = E.maison, F = E.forge, base = E0();
  const o = { v: 3, A: E.acte, s: M.statut, d: MAI.domaines.map(d => M.dom[d.id]).join(''), r: M.res, m: M.menace, i: M.infl, g: M.regence ? 1 : 0, x: M.separes ? 1 : 0, y: E.systeme === 'officiel' ? 1 : 0, u: E.boite ? 0 : 1, w: E.integral ? 1 : 0, c: E.theme === 'sombre' ? 1 : 0,
    t: MAI.traits.map((t, k) => M.traits[t.id] ? b36(k) : '').join(''), a: M.atouts.map(a => a.nom + '|' + a.niv), h: ACTE.horloges.filter(h => !h.secret).map(h => E.horl[h.id]).join(''),
    l: TOUS_T.map(t => { const v = E.lieux[t.id], z = base.lieux[t.id]; return v.etat === z.etat && !!v.rev === !!z.rev ? '' : b36(TOUS_T.indexOf(t)) + (v.rev ? ETL[v.etat].toUpperCase() : ETL[v.etat]); }).filter(Boolean).join('.'),
    p: Object.keys(E.vus.pnj).map(id => b36(PNJ_IDS.indexOf(id))).join('.'), j: PJ.map(p => E.joues[p.id] ? 1 : 0).join(''), n: E.intermede || 0,
    q: [], e: E.montre ? codeM(E.montre) : 0, k: E.navette ? [E.navette.tenue || 0, E.navette.chute || 0] : 0 };
  if (E.montre && E.montre.type === 'plan') o.P = planCode(E.montre.id);
  if (E.intermede) o.z = PJ.map(p => { const f = E.faits['inter-' + E.intermede + ':' + p.id]; return f ? f.choix : ''; }).join('.');
  if (F) o.f = [F.monde || '', F.devise || '', F.voc || '', F.install || '', ...(F.wtraits || [])];
  const R = E.registre.map(r => codeM(r)).filter(Boolean); let s = '3' + enB64(JSON.stringify(o));
  for (let k = R.length - 1; k >= 0; k--) { if (o.q.includes(R[k])) continue; o.q.unshift(R[k]); const z = '3' + enB64(JSON.stringify(o)); if (z.length > max) break; s = z; }
  return s;
}
function decoderMaj3(s) {
  const o = JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))), e = E0(), M = e.maison;
  e.acte = o.A || 'I'; M.statut = o.s; MAI.domaines.forEach((d, k) => M.dom[d.id] = +o.d[k]); M.res = o.r; M.menace = o.m; M.infl = o.i; M.regence = !!o.g; M.separes = !!o.x;
  e.systeme = o.y ? 'officiel' : 'melange'; e.boite = !o.u; e.integral = !!o.w; e.theme = o.c ? 'sombre' : 'clair';
  MAI.traits.forEach((t, k) => M.traits[t.id] = o.t.includes(b36(k))); M.atouts = o.a.map(a => { const k = a.lastIndexOf('|'); return { nom: a.slice(0, k), niv: +a.slice(k + 1), id: uid() }; });
  (ACTES[e.acte] || ACTES.I).horloges.filter(h => !h.secret).forEach((h, k) => e.horl[h.id] = +o.h[k]);
  if (o.l) o.l.split('.').forEach(x => { const t = TOUS_T[parseInt(x.slice(0, -1), 36)], c = x.slice(-1); if (t) e.lieux[t.id] = { etat: LET[c.toLowerCase()], rev: c !== c.toLowerCase() }; });
  if (o.p) o.p.split('.').forEach(k => e.vus.pnj[PNJ_IDS[parseInt(k, 36)]] = true);
  PJ.forEach((p, k) => e.joues[p.id] = o.j[k] === '1'); e.intermede = o.n || null; if (o.k) e.navette = { tenue: o.k[0], chute: o.k[1] };
  if (o.z && o.n) o.z.split('.').forEach((c, k) => { if (c) e.faits['inter-' + o.n + ':' + PJ[k].id] = { choix: c, ops: [], inv: [], ts: 0 }; });
  if (o.f) e.forge = { monde: o.f[0], devise: o.f[1], voc: o.f[2], install: o.f[3], wtraits: o.f.slice(4) };
  e._registre = o.q; if (o.e) e.montre = { ...lireM(o.e), ts: Date.now() }; if (o.P && e.montre && e.montre.type === 'plan') e.plans[e.montre.id] = planLire(e.montre.id, o.P);
  return e;
}
function decoderMaj(s) {
  if (s[0] === '3') return decoderMaj3(s.slice(1));
  const o = JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))));
  const e = E0();
  e.acte = o.A || 'I'; const AA = ACTES[e.acte] || ACTES.I;
  e.maison.statut = o.s; MAI.domaines.forEach((d, k) => e.maison.dom[d.id] = o.d[k]); e.maison.res = o.r; e.maison.infl = o.i; e.maison.regence = !!o.g;
  Object.keys(e.maison.traits).forEach(k => e.maison.traits[k] = o.t.includes(k)); e.maison.atouts = o.a.map(([nom, niv]) => ({ nom, niv, id: uid() }));
  AA.horloges.filter(h => !h.secret).forEach((h, k) => e.horl[h.id] = o.h[k]);
  Object.entries(o.l).forEach(([k, v]) => { const [r, et] = v.split(':'); if (e.lieux[k]) { e.lieux[k].rev = r === '1'; e.lieux[k].etat = et; } });
  o.p.forEach(id => e.vus.pnj[id] = true); e.rel.pui = o.u; Object.keys(e.joues).forEach(k => e.joues[k] = o.j.includes(k));
  e.intermede = o.n || null; if (o.f) e.forge = o.f;
  e.registre = o.q.map(([type, id, sub, src, titre]) => ({ k: uid(), type, id, sub: sub === '' ? undefined : sub, src, titre, ts: 0 }));
  return e;
}

/* ======================================================================== INTERMÈDES */
function interHTML(n) {
  const X = INTER[n]; if (!X) return '<p>Intermède introuvable.</p>';
  const jou = PJ.filter(p => E.joues[p.id]);
  return `<div class="seg" style="margin-bottom:12px">${Object.values(INTER).map(x => `<button aria-pressed="${x.num === n}" data-act="interVoir" data-v="${x.num}">Intermède ${x.num} · ${esc(x.titre)}</button>`).join('')}</div>
   <p class="doux"><i>${esc(X.cadre)}</i></p>
   ${consigne(['Ouvrez l’intermède sur les téléphones&nbsp;: chaque joueur le lit par son QR personnel (onglet Maisonnée).', 'Chacun choisit en silence et vous annonce son choix.', 'Appliquez-le ci-dessous. Un choix appliqué s’annule en deux clics.'])}
   ${X.mj.map(p => `<p class="petit">${esc(p)}</p>`).join('')}
   <div class="rang"><button class="b ${E.intermede === n ? 'ok' : 'plein'}" data-act="interTel" data-v="${n}">${E.intermede === n ? 'Ouvert sur les téléphones · fermer' : 'Ouvrir sur les téléphones'}</button></div>
   ${jou.length ? '' : '<p class="spoiler">Aucun agent joué&nbsp;: cochez-les dans Maisonnée.</p>'}
   ${jou.map(p => { const S = X.saynetes.find(x => x.agent === p.id); if (!S) return ''; const f = E.faits['inter-' + n + ':' + p.id];
     return `<div class="carte coins" style="margin:12px 0"><div class="sur">${esc(p.nom)}</div><h3 style="margin-top:0">${esc(S.titre)}</h3>
      <details><summary>Lire la saynète</summary>${S.intro.map(x => `<p>${esc(x)}</p>`).join('')}</details>
      ${S.choix.map((c, k) => { const pris = f && f.choix === c.id; return `<div style="border-top:1px solid var(--filet);padding:8px 0${f && !pris ? ';opacity:.55' : ''}"><p style="margin:0"><b>${k + 1}. ${esc(c.annonce)}</b> <span class="petit doux">${esc(fxTexte(c.ops))}</span></p>
        <details ${pris ? 'open' : ''}><summary class="petit">Texte de l’issue</summary>${c.texte.map(x => `<p class="petit">${esc(x)}</p>`).join('')}</details>
        ${pris ? `<span class="etiq vin">choisi</span> <button class="b petit ko" data-act="annuler" data-cle="inter-${n}:${p.id}" data-arme="Annuler le choix de ${esc(p.nom.split(' ')[0])} ?">Annuler</button>` : f ? '' : `<button class="b petit" data-act="interChoix" data-n="${n}" data-a="${p.id}" data-c="${c.id}">Appliquer ce choix</button>`}</div>`; }).join('')}</div>`; }).join('')}`;
}
function interTelHTML(id) {
  const n = E.intermede, X = INTER[n]; if (!X) return '';
  const S = X.saynetes.find(x => x.agent === id); if (!S) return '';
  const f = E.faits['inter-' + n + ':' + id], lu = f ? f.choix : etatLocalVue.interLu, c = lu && S.choix.find(x => x.id === lu);
  return `<div class="carte coins" style="margin-bottom:14px"><div class="sur">Intermède ${n} · ${esc(X.titre)}</div><h2 style="margin-top:0">${esc(S.titre)}</h2>
   ${c ? `<p class="doux"><b>${esc(c.annonce)}</b></p>${c.texte.map(x => `<p>${esc(x)}</p>`).join('')}${f ? '<p class="etiq vin">Choix appliqué par le MJ</p>' : '<p class="spoiler"><b>À faire</b>Annoncez ce choix au MJ. Tant qu’il ne l’a pas appliqué, vous pouvez encore revenir en arrière.</p><button class="b" data-j="ir">Revenir aux choix</button>'}`
     : `${S.intro.map(x => `<p>${esc(x)}</p>`).join('')}<h3>Que fais-tu&nbsp;?</h3>${S.choix.map(x => `<button class="b" style="display:block;width:100%;text-align:left;margin:6px 0" data-j="ic:${x.id}">${esc(x.annonce)}</button>`).join('')}`}</div>`;
}

/* ======================================================================== ÉCRAN DES AGENTS */
const ICO = { ecran: '<rect x="3" y="5" width="18" height="12"/><path d="M8 21h8M12 17v4"/>', fiche: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>', maison: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>', atlas: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>', visages: '<circle cx="9" cy="9" r="3.5"/><circle cx="17" cy="10" r="2.5"/><path d="M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 15c3 0 5.500 1.500 5.500 5"/>', regles: '<path d="M5 3h12a2 2 0 012 2v16H7a2 2 0 01-2-2zM9 8h6M9 12h6M9 16h4"/>' };
const secretHash = location.hash.match(/^#secret-([a-z]+)-([a-z0-9]+)/);
let maFiche = secretHash ? [secretHash[1], secretHash[2]] : null;
try { if (maFiche) localStorage.setItem('dune-fiche', maFiche.join('-')); else { const f = localStorage.getItem('dune-fiche'); if (f) maFiche = f.split('-'); } } catch (e) {}
if (maFiche && (!PJID[maFiche[0]] || maFiche[1] !== codeSecret(maFiche[0]))) maFiche = secretHash ? maFiche : null;
if (secretHash) etatLocalVue.tiroir = 'fiche';
function ongletsJ() { return [['ecran', 'Écran'], ...(maFiche ? [['fiche', 'Ma fiche']] : []), ['maison', 'Maison'], ['atlas', 'Atlas'], ['visages', 'Visages'], ['regles', 'Règles']]; }
function rendreAgents() { appliquerTextes();
  const m = E.montre;
  if (m && m.ts !== etatLocalVue.dernierMontre) { etatLocalVue.dernierMontre = m.ts; if (etatLocalVue.tiroir && etatLocalVue.tiroir !== 'fiche') etatLocalVue.tiroir = null; }
  const o = etatLocalVue.tiroir;
  let bar = $('#barreJ'); if (!bar) { bar = document.createElement('div'); bar.id = 'barreJ'; $('#ecran').appendChild(bar); }
  const bouton = ([k, n]) => `<button data-j="${k === 'ecran' ? 'ecran' : 't:' + k}" aria-current="${(o || 'ecran') === k || (k === 'ecran' && (o === 'registre' || o === 'revoir'))}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg><span>${n}</span>${k === 'fiche' && E.intermede && !E.faits['inter-' + E.intermede + ':' + maFiche[0]] ? '<em aria-label="à lire"></em>' : ''}</button>`;
  bar.innerHTML = `<div class="reserve"><span>Mélange <b>${E.maison.res}</b></span><span>Menace <b>${E.maison.menace}</b></span><span>Influence <b>${E.maison.infl}</b></span></div><nav aria-label="Pages des joueurs">${ongletsJ().map(bouton).join('')}</nav>`;
  peindreSuivi(); $('#menuJ').innerHTML = `<button class="b" data-j="menu">${o ? '✕ Revenir à l’écran partagé' : '☰ Menu'}</button>`;
  $('#scene').hidden = !!o; $('#tiroir').hidden = !o;
  if (o) { const h = tiroirHTML(), T = $('#tiroir'); if (o === 'fiche' && T._html === h && T.firstChild) return; T._html = h; T.innerHTML = h; brancherCarte(); qrs(T); const v = T.querySelector('video'); if (v) { v.muted = true; const j = v.play(); if (j) j.catch(() => {}); } return; }
  const html = (m ? projection(m) : accueilHTML()) + (E.registre.length ? '<button class="b journal" data-j="t:registre">Revoir ce qui a été montré</button>' : '');
  if ($('#scene')._html === html && $('#scene').firstChild) return; // rien de neuf : une vidéo en cours ne repart pas du début
  const av = planPos(); $('#scene')._html = html; $('#scene').innerHTML = html; planGlisser(av); planDefil(); const vid = $('#scene video'); if (vid) { vid.muted = true; const j = vid.play(); if (j) j.catch(() => {}); }
  qrs($('#scene'));
}
const ANIME = () => matchMedia('(min-width:901px)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
function grandPj(p) { const img = `<img class="grand" src="${esc(p.imagePied)}" alt="">`; return p.video && ANIME() ? `<div class="anime"><video class="grand" src="${esc(p.video)}" autoplay muted loop playsinline preload="auto" poster="${esc(p.affiche || p.imagePied)}" aria-label="${esc(p.nom)}"></video></div>` : img; }
document.addEventListener('error', ev => { const v = ev.target; if (v.tagName === 'VIDEO' && v.closest('.anime')) { const p = PJ.find(x => x.video === v.getAttribute('src')); if (p) v.closest('.anime').outerHTML = `<img class="grand" src="${esc(p.imagePied)}" alt="">`; } }, true);
function accueilHTML() {
  return `<div class="accueil"><img class="loup" src="img/blason/loup.png" alt=""><div class="sur">Des Cendres au Sang · une tragédie en trois actes</div><h1>Acte ${ACTE.num} · ${esc(ACTE.titre)}</h1>${devise() ? `<p class="devise">«${NB}${esc(devise())}${NB}»</p>` : ''}<p class="doux"><i>${esc(ACTE.sous)}</i></p>
   <hr class="filet"><div class="qr" data-qr="${esc(lienJoueurs())}" data-qrw="170"></div><p class="petit doux grand-ecran">Scannez pour suivre la partie sur votre téléphone.</p><p class="doux petit-ecran">${SUIVI ? 'Votre téléphone suit la partie. Ce que le MJ montre apparaîtra ici.' : window.__LOCAL ? 'Votre téléphone est prêt. Scannez le QR de mise à jour quand le MJ le montre&nbsp;: Maison, carte et Registre suivront.' : 'Votre téléphone suit la partie. Ce que le MJ montre apparaîtra ici.'}</p><button class="b" data-monde>Découvrir l’univers de Dune</button></div>`;
}
function paras(l) { let premier = true; return l.map(x => { if (x === '◈') return '<p class="sep">◈ ◈ ◈</p>'; const h = premier && /^[A-Za-zÀ-ÖØ-öø-ÿŒœ]/.test(x) ? `<span class="lettrine">${esc(x[0])}</span>${esc(x.slice(1))}` : esc(x); premier = false; return `<p>${h}</p>`; }).join(''); }
function projection(m) {
  const T = TAB[m.id];
  switch (m.type) {
    case 'tableau': {
      const lire = partieLire(T, m.part || 0).map((x, k) => txt(`tableaux.${T.id}${cleLu(T)}.${m.part || 0}.${k}`, x));
      if (m.sub === 'lire') return `<div class="proj"><img class="grand" src="${esc((LU(T).images && LU(T).images[m.part || 0]) || imgTab(T.id))}" alt=""><div><div class="sur">Tableau ${T.num}</div><h1>${esc(T.nom)}</h1><div class="lire">${paras(lire)}</div></div></div>`;
      return `<div class="proj seul"><img class="grand" src="${esc(imgTab(T.id))}" alt=""><div style="text-align:center"><div class="sur">Tableau ${T.num} · ${esc(ACTE.num === 'I' && E.lieux[T.id] && E.lieux[T.id].etat === 'nagara' ? 'Tenu par la Maison Nagara' : T.public.type)}</div><h1>${esc(T.nom)}</h1></div></div>`;
    }
    case 'recit': {
      const AA = ACTES[m.acte] || ACTE, R0 = AA[m.id], R = { ...R0, ...LU(R0) }, parts = R.lire.includes('◈') ? morceaux(R.lire) : [R.lire], k = +m.sub || 0;
      const lst = (parts[k] || []).map((x, i) => txt(`${m.id}-${AA.num}${cleLu(R0)}.${R.lire.includes('◈') ? k + '.' : ''}${i}`, x));
      return `<div class="proj recit"><img class="grand" src="${esc((R.images && R.images[k]) || R.image)}" alt=""><div><div class="sur">${m.id === 'navette' ? 'Scène d’introduction' : m.id === 'prologue' ? 'Prologue' : m.id === 'epilogue' ? 'Épilogue' : 'Clôture de l’Acte ' + AA.num}</div><h1>${esc(R.titre)}</h1><div class="lire">${paras(lst)}</div></div></div>`;
    }
    case 'image': return `<div class="proj seul"><img class="grand" src="${esc(m.src)}" alt="">${m.legende ? `<p style="text-align:center" class="sur">${esc(m.legende)}</p>` : ''}</div>`;
    case 'pnj': { const p = PNJ[m.id]; return `<div class="proj seul"><div class="carte coins" style="text-align:center">${visage(p, 'grand-p')}<h1>${esc(p.nom)}</h1><p class="doux"><i>${esc(p.rolePublic || p.role)}</i></p><p style="font-size:20px">${esc(p.public || '')}</p></div></div>`; }
    case 'pui': { const p = PUID[m.id]; return `<div class="proj seul"><div class="carte coins" style="text-align:center"><div style="display:flex;justify-content:center">${emblem(p.id).replace('class="emb"', 'class="emb" style="width:120px;height:120px;color:' + esc(p.couleur) + '"')}</div><h1>${esc(p.nom)}</h1><p class="doux">${esc(p.sous)}</p>${p.texte && p.texte.presence ? `<p style="font-size:20px">${esc(p.texte.presence)}</p>` : ''}</div></div>`; }
    case 'lieu': {
      if (!T) { const l = E.lieuxPerso.find(x => x.id === m.id) || { nom: 'Lieu' }; return `<div class="proj seul"><div class="carte coins"><h1>${esc(l.nom)}</h1><p style="font-size:20px">${esc(txt('lieuPerso.' + m.id, l.texte || ''))}</p></div></div>`; }
      return `<div class="proj"><img class="grand" src="${esc(imgTab(T.id))}" alt=""><div><div class="sur">${esc(T.public.type)}</div><h1>${esc(T.nom)}</h1><p>${esc(T.public.decor)}</p><p><b>Enjeu&nbsp;:</b> ${esc(T.public.enjeu)}</p><p class="petit doux">${esc(T.public.recompense)}</p></div></div>`;
    }
    case 'pj': { const p = PJID[m.id]; return `<div class="proj ${p.imagePied ? '' : 'seul'}">${p.imagePied ? grandPj(p) : ''}<div class="carte coins">${p.imagePied ? '' : monogramme(p.nom)}<div class="sur">La Maisonnée</div><h1>${esc(p.nom)}</h1><p class="doux"><i>${esc(p.role)}</i></p><p style="font-size:20px">${esc(p.public)}</p></div></div>`; }
    case 'forge': return `<div class="proj seul"><div class="carte coins">${forgeFiche(true)}</div></div>`;
    case 'regle': { const N = NAVD(), L = N.lecons[m.id], a = navAgent(L), R = E.systeme === 'officiel' && L.regleOff ? L.regleOff : L.regle;
      return `<div class="proj seul"><div class="carte coins regle-proj"><div class="sur">${esc(N.sur)} · Leçon ${+m.id + 1} sur ${N.lecons.length}</div><h1>${esc(L.titre)}</h1>
       <div class="rang" style="flex-wrap:nowrap;align-items:center;gap:18px">${a.tous ? '' : visage(a.p)}<div><p class="geste"><b>${a.tous ? 'Toute la table' : esc(a.p.nom)}</b> · ${esc(L.geste)}</p><p><i>${esc(L.fiction)}</i></p></div></div>
       <ol class="regle">${R.map(x => `<li>${esc(x)}</li>`).join('')}</ol>${navPiste(false)}</div></div>`; }
    case 'plan': return PLANS.tableaux[m.id] ? `<div class="proj seul plan-proj"><h1>${esc(PLANS.tableaux[m.id].titre)}</h1>${planSVG(m.id, false)}</div>` : accueilHTML();
    case 'navpiste': return `<div class="proj seul"><div class="carte coins regle-proj"><div class="sur">${esc(NAVD().sur)}</div><h1>${esc(NAVD().titre)} · la descente</h1>${navPiste(false)}</div></div>`;
    case 'maison': return `<div class="proj seul"><div class="carte coins">${maisonJoueurs()}</div></div>`;
    case 'regles': return `<div class="proj seul large"><div class="carte coins"><h1>Les règles en bref</h1>${reglesHTML()}</div></div>`;
    case 'horloges': return `<div class="proj seul"><div class="carte coins"><h1>Ce qui se resserre</h1>${horlogesJoueurs()}</div></div>`;
  }
  return accueilHTML();
}
function reglesHTML() {
  if (E.systeme === 'officiel') return '<p>La table joue avec les règles des Agents de Dune&nbsp;: 2d20, d20 supplémentaires à acheter (cinq au plus), seuil Compétence + Principe. L’aide de jeu complète figure au dos de votre livret.</p>';
  return `<div class="regles">${CAMP.regles.map(r => `<section><h3>${esc(r.titre)}</h3><ul>${r.lignes.map(l => `<li>${esc(l)}</li>`).join('')}</ul></section>`).join('')}</div>`;
}
function maisonJoueurs() {
  const M = E.maison, st = MAI.statuts.find(s => s.id === M.statut) || {};
  return (forgeScellee() ? `<details class="monde"><summary>Le monde natal : ${esc(mondeNatal())}</summary>${forgeTextes().map(([t, x]) => `<p class="petit"><b>${t}.</b> ${esc(x)}</p>`).join('')}</details>` : '') + `<div class="rang" style="flex-wrap:nowrap"><img src="img/blason/ecu.webp" alt="" style="height:100px"><div><div class="sur">Maison ${esc(st.nom)}</div><h1 style="margin:0">Maison Nagara</h1><p class="doux">${M.regence ? 'Régence affermie' : 'La régence n’est pas encore reconnue'}</p></div></div>
   <div class="grille" style="grid-template-columns:repeat(auto-fill,minmax(160px,1fr))">${MAI.domaines.map(d => `<div><b>${d.nom}</b> <span class="pips">${Array.from({ length: 6 }, (_, k) => `<button tabindex="-1" class="${k < M.dom[d.id] ? 'on' : ''}" style="width:14px;height:14px;margin:2px"></button>`).join('')}</span></div>`).join('')}</div>
   <p><b>Réserve de Mélange&nbsp;:</b> ${M.res} · <b>Influence&nbsp;:</b> ${M.infl}</p>
   <p><b>Traits&nbsp;:</b> ${MAI.traits.filter(t => M.traits[t.id]).map(t => esc(t.nom)).join(', ') || 'aucun'}</p>
   <p><b>Atouts&nbsp;:</b> ${M.atouts.map(a => `${esc(a.nom)} (niv.${NB}${a.niv})`).join(', ') || 'aucun'}</p>`;
}
function horlogesJoueurs() { return ACTE.horloges.filter(h => !h.secret).map(h => `<div style="margin:10px 0"><b>${esc(h.nom)}</b> <span class="doux petit">${esc(h.sens)}</span><div class="horloge">${Array.from({ length: h.seg }, (_, k) => `<button tabindex="-1" class="${k < E.horl[h.id] ? 'on' : ''}"></button>`).join('')}</div></div>`).join(''); }
function tiroirHTML() {
  const o = etatLocalVue.tiroir, tabs = [...ongletsJ().slice(1), ['registre', 'Ce qui a été montré']];
  let c = '';
  if (o === 'fiche') c = secretHTML(...maFiche);
  if (o === 'regles') c = `<div class="carte coins"><h2 style="margin-top:0">Les règles en bref</h2>${reglesHTML()}</div>`;
  if (o === 'maison') c = `<div class="carte coins">${maisonJoueurs()}</div><div class="carte coins" style="margin-top:14px"><h3>Horloges</h3>${horlogesJoueurs()}</div>`;
  if (o === 'atlas') { const s = etatLocalVue.selJ && TAB[etatLocalVue.selJ]; c = carteHTML(true) + (s ? `<div class="carte coins" style="margin-top:12px"><h3>${esc(s.nom)}</h3><p class="sur">${esc(s.public.type)} · ${esc(ETATS[E.lieux[s.id].etat][0])}</p><p>${esc(s.public.decor)}</p><p><b>Enjeu&nbsp;:</b> ${esc(s.public.enjeu)}</p></div>` : '') + `<div class="lieux-j">${lieuxTous().filter(l => !l.perso && E.lieux[l.id].rev).map(l => `<button class="${etatLocalVue.selJ === l.id ? 'on' : ''}" data-j="l:${l.id}"><i style="background:${(ETATS[E.lieux[l.id].etat] || ETATS.neutre)[1]}"></i>${esc(l.nom)}</button>`).join('')}</div>`; }
  if (o === 'visages') { const ids = Object.keys(E.vus.pnj), rangee = (img, nom, sous, t) => `<div class="carte coins"><div class="rang" style="flex-wrap:nowrap;align-items:flex-start">${img}<div><h3 style="margin:0">${esc(nom)}</h3>${sous ? `<p class="doux" style="margin:2px 0"><i>${esc(sous)}</i></p>` : ''}${t ? `<p class="petit" style="margin:4px 0 0">${esc(t)}</p>` : ''}</div></div></div>`;
    c = `<h2>La Maisonnée</h2><div class="grille">${PJ.filter(p => E.joues[p.id] || p.id === 'akira').map(p => rangee(visage(p), p.nom, p.role, p.public)).join('')}</div>
     <h2>Ceux que vous avez rencontrés</h2>${ids.length ? `<div class="grille">${ids.map(id => PNJ[id]).filter(Boolean).map(p => rangee(visage(p), p.nom, p.rolePublic || p.role, p.public)).join('')}</div>` : '<p class="doux">Personne, pour l’instant.</p>'}
     <h2>Les Puissances</h2><div class="grille">${PUI.filter(p => !p.actes || p.actes.includes(ACTE.num)).map(p => rangee(emblem(p.id), p.nom, ACTE.num !== 'I' && p.sousApres || p.sous)).join('')}</div>`; }
  if (o === 'registre') { const R = [...E.registre].reverse(); c = R.length ? R.map(r => `<button class="tcarte" style="grid-template-columns:minmax(0,1fr)" data-j="revoir" data-r='${esc(JSON.stringify({ type: r.type, id: r.id, sub: r.sub, part: r.part, src: r.src, legende: r.legende }))}'><b>${esc(r.titre)}</b></button>`).join('') : '<p class="doux">Rien n’a encore été montré.</p>'; }
  if (o === 'revoir') c = `<div>${projection(etatLocalVue.revoir)}</div>`;
  return `${devise() && o === 'maison' ? `<p class="devise">Maison Nagara${mondeNatal() ? ' de ' + esc(mondeNatal()) : ''} · «${NB}${esc(devise())}${NB}»</p>` : ''}<div class="onglets-j">${tabs.map(([k, n]) => `<button class="b ${o === k ? 'plein' : ''}" data-j="t:${k}">${n}</button>`).join('')}</div>${c}<div class="liens-note"><button class="lien-note" data-monde>L’univers de Dune</button><button class="lien-note" data-note>Note d’intention</button></div>`;
}
function secretHTML(id, code) {
  const p = PJID[id];
  if (!p || code !== codeSecret(id)) return '<div class="carte"><p>Ce QR ne correspond à aucun dossier.</p></div>';
  const d = dossier(id), sys = E.systeme, C5 = { analyse: 'Analyse', combat: 'Combat', discipline: 'Discipline', mobilite: 'Mobilité', rhetorique: 'Rhétorique' }, bouge = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  return interTelHTML(id) + `<div class="carte coins fiche-perso">
   ${p.video && bouge ? `<div class="anime perso"><video class="grand" src="${esc(p.video)}" poster="${esc(p.affiche || p.imagePied || p.image)}" autoplay muted loop playsinline aria-label="${esc(p.nom)}"></video></div>` : p.imagePied ? `<img class="pied" src="${esc(p.imagePied)}" alt="">` : ''}
   <div class="sur">Dossier personnel · pour vous seul</div><h2 style="margin:0">${esc(p.nom)}</h2><p class="doux" style="margin:0"><i>${esc(p.role)}</i></p><p class="petit">${esc(p.traits)} · Ambition&nbsp;: ${esc(p.ambition)}</p>
   ${window.__LOCAL ? `<p class="petit doux">${d.recu ? 'Reçu le ' + new Date(d.recu).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '. ' : ''}${SUIVI ? 'La suite arrivera toute seule.' : 'Rescannez votre QR auprès du MJ pour recevoir la suite.'}</p>` : ''}
   <h3>Ce que vous seul savez</h3>${secretsDe(p).reverse().map(s => `<div class="spoiler"><b>${esc(s.titre)}</b><p>${esc(s.t)}</p></div>`).join('')}
   <h3>Vos atouts</h3>${atoutsDe(p).map(a => `<div class="atout-j"><b>${esc(a.nom)}</b>${sys === 'melange' ? `<span class="etiq">niveau ${a.niv}</span><p class="petit doux">${NIVA[a.niv]}</p>` : ''}</div>`).join('')}
   ${E.boite && MAT.agents[id] ? `<h3>Vos cartes</h3><p>${MAT.agents[id].map(c => carteM(c)).join(' ')}</p><p class="petit doux">Le MJ vous les remet au début de la campagne. ${regleCarte()}</p>` : ''}
   ${d.compl.length ? `<h3>Vos complications</h3>${d.compl.map(t => `<p class="etiq vin" style="margin-right:6px">${esc(t)}</p>`).join('')}` : ''}
   <h3>Votre fiche</h3>${ficheHTML(p, true)}
   <details><summary><b>Tous vos seuils</b> <span class="petit doux">Compétence + Principe</span></summary><div class="seuils"><table class="tab petit"><tr><th></th>${Object.values(C5).map(n => `<th title="${n}">${n.slice(0, 4)}.</th>`).join('')}</tr>${Object.entries(p.principes).map(([q, [v]]) => `<tr><td>${PRINN[q]}</td>${Object.keys(C5).map(c => `<td class="n">${p.competences[c][0] + v}</td>`).join('')}</tr>`).join('')}</table></div></details></div>`;
}
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-j]'); if (!b) return;
  const v = b.dataset.j;
  if (v === 'menu') etatLocalVue.tiroir = etatLocalVue.tiroir ? null : 'maison';
  else if (v.startsWith('l:')) etatLocalVue.selJ = v.slice(2);
  else if (v === 'ecran') etatLocalVue.tiroir = null;
  else if (v.startsWith('t:')) etatLocalVue.tiroir = v.slice(2);
  else if (v.startsWith('ic:')) etatLocalVue.interLu = v.slice(3);
  else if (v === 'ir') etatLocalVue.interLu = null;
  else if (v === 'revoir') { etatLocalVue.revoir = JSON.parse(b.dataset.r); etatLocalVue.tiroir = 'revoir'; }
  rendreAgents(); if (!v.startsWith('l:')) window.scrollTo(0, 0);
});
window.addEventListener('hashchange', () => location.reload());

function apresRendu(o) { peindreDirect(); planDefil(); $$('[data-vivant]:hover').forEach(n => { if (matchMedia('(hover:hover)').matches) vivre(n, true); }); if (o === 'atlas') brancherCarte(); }
const VUES = { cabinet: vCabinet, tableau: vTableau, maison: vMaison, archives: vArchives, registre: vRegistre, maisonnee: vMaisonnee, atlas: vAtlas, visages: vVisages, puissances: vPuissances };
window.__DUNE = { get E() { return E; }, maj, rendre, etapes, appliquer, fxTexte, encoderMaj, decoderMaj };
demarrer();
}
