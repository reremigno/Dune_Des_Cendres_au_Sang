/* Des Cendres au Sang · relais en direct entre la console du MJ et les téléphones (édition autonome).
   La console envoie chaque changement, chiffré (AES-GCM 256), à plusieurs relais publics MQTT à la fois ;
   les téléphones reçoivent la première copie arrivée. Les clés ne voyagent que dans les QR.
   Client MQTT 3.1.1 minimal, sans dépendance. */
(function () {
  const RELAIS = ['wss://mqtt.eclipseprojects.io/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
  const te = new TextEncoder(), td = new TextDecoder();
  const b64 = u => { let s = ''; u.forEach(x => s += String.fromCharCode(x)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const cle = () => b64(crypto.getRandomValues(new Uint8Array(16)));
  const hache = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(s)));
  // une clé donne une adresse (que le relais voit) et un chiffre (qu'il ne voit pas)
  const memo = {};
  const deriver = k => memo[k] || (memo[k] = (async () => ({ sujet: 'cendres-au-sang/' + b64((await hache('sujet|' + k)).slice(0, 18)), aes: await crypto.subtle.importKey('raw', await hache('chiffre|' + k), 'AES-GCM', false, ['encrypt', 'decrypt']) }))());
  async function chiffrer(k, o) { const d = await deriver(k), iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, d.aes, te.encode(JSON.stringify(o)))), u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12); return u; }
  async function dechiffrer(k, u) { const d = await deriver(k); return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, d.aes, u.slice(12)))); }

  const chaine = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  function trame(tete, corps, charge) {
    let n = corps.length + (charge ? charge.length : 0); const l = []; do { let x = n % 128; n = Math.floor(n / 128); if (n) x |= 128; l.push(x); } while (n);
    const u = new Uint8Array(1 + l.length + corps.length + (charge ? charge.length : 0)); u[0] = tete; u.set(l, 1); u.set(corps, 1 + l.length); if (charge) u.set(charge, 1 + l.length + corps.length); return u;
  }
  function Lien(url, S) {
    const L = { url, pret: false, recus: {}, attente: {} }; let ws, tampon, num = 0, ping, garde, essai = 0, reprise, vu = 0;
    const env = u => { if (ws && ws.readyState === 1) ws.send(u); };
    L.publier = (sujet, u, v) => { if (!L.pret) return; num = num % 65000 + 1; L.attente[num] = [sujet, v]; env(trame(0x33, [...chaine(sujet), num >> 8, num & 255], u)); };
    L.fermer = () => { L.mort = true; clearTimeout(reprise); fin(); };
    L.reveiller = () => { if (L.mort) return; if (!L.pret || Date.now() - vu > 45000) { clearTimeout(reprise); essai = 0; fin(); ouvrir(); } else env(new Uint8Array([0xC0, 0])); };
    const fin = () => { clearInterval(ping); clearTimeout(garde); const w = ws; ws = null; if (L.pret) { L.pret = false; S.etat(); } if (w) { w.onopen = w.onmessage = w.onclose = w.onerror = null; try { w.close(); } catch (e) {} } };
    const perdu = () => { fin(); if (!L.mort) { essai++; clearTimeout(reprise); reprise = setTimeout(ouvrir, Math.min(60000, 1500 * 2 ** Math.min(essai, 6)) * (.7 + Math.random() * .6)); } };
    function ouvrir() {
      if (L.mort) return; tampon = new Uint8Array(0); L.attente = {};
      try { ws = new WebSocket(url, 'mqtt'); } catch (e) { return perdu(); }
      ws.binaryType = 'arraybuffer'; ws.onclose = ws.onerror = perdu; garde = setTimeout(perdu, 12000);
      ws.onopen = () => env(trame(0x10, [...chaine('MQTT'), 4, 2, 0, 60, ...chaine('cas' + b64(crypto.getRandomValues(new Uint8Array(12))).replace(/[-_]/g, 'x'))]));
      ws.onmessage = ev => {
        vu = Date.now(); const n = new Uint8Array(ev.data), t = new Uint8Array(tampon.length + n.length); t.set(tampon); t.set(n, tampon.length); tampon = t;
        for (;;) {
          let i = 1, l = 0, m = 1, x; if (tampon.length < 2) return;
          do { if (i >= tampon.length) return; x = tampon[i++]; l += (x & 127) * m; m *= 128; } while (x & 128);
          if (tampon.length < i + l) return; const p = tampon.slice(i, i + l), h = tampon[0]; tampon = tampon.slice(i + l); lire(h, p);
        }
      };
    }
    function lire(h, p) {
      const t = h >> 4;
      if (t === 2) { if (p[1]) return perdu(); clearTimeout(garde); essai = 0; L.pret = true; L.recus = {}; ping = setInterval(() => { if (Date.now() - vu > 70000) perdu(); else env(new Uint8Array([0xC0, 0])); }, 25000); if (S.sujets.length) env(trame(0x82, [0, 1, ...S.sujets.flatMap(s => [...chaine(s), 1])])); S.pret(L); S.etat(); }
      else if (t === 4) { const id = p[0] << 8 | p[1], a = L.attente[id]; if (a) { L.recus[a[0]] = a[1]; delete L.attente[id]; S.etat(); } }
      else if (t === 3) { const n = p[0] << 8 | p[1], s = td.decode(p.slice(2, 2 + n)); let k = 2 + n; if (h >> 1 & 3) { env(new Uint8Array([0x40, 2, p[k], p[k + 1]])); k += 2; } if (p.length > k) S.recu(s, p.slice(k)); }
    }
    ouvrir(); return L;
  }
  const adresses = () => { try { const x = JSON.parse(localStorage.getItem('dune-relais') || 'null'); if (Array.isArray(x) && x.length) return x; } catch (e) {} return RELAIS; };
  const reveils = new Set(); const reveiller = () => { if (!document.hidden) reveils.forEach(f => f()); };
  document.addEventListener('visibilitychange', reveiller); window.addEventListener('online', reveiller); window.addEventListener('pageshow', reveiller);

  /* Côté MJ : envoyer(cle, objet) garde la dernière version de chaque sujet et la redonne à tout relais qui se (re)connecte. */
  function emettre(etat) {
    const der = {}; let v = 0, liens = [];
    const S = { sujets: [], etat: () => etat(bilan()), recu() {}, pret: L => Object.entries(der).forEach(([s, d]) => L.publier(s, d.u, d.v)) };
    const bilan = () => ({ total: liens.length, prets: liens.filter(l => l.pret).length, ajour: liens.filter(l => l.pret && Object.entries(der).every(([s, d]) => (l.recus[s] || 0) >= d.v)).length });
    liens = adresses().map(u => Lien(u, S)); const r = () => liens.forEach(l => l.reveiller()); reveils.add(r);
    const envoi = async (k, u) => { const { sujet } = await deriver(k), d = { u, v: ++v }; der[sujet] = d; liens.forEach(l => l.publier(sujet, d.u, d.v)); S.etat(); };
    return { envoyer: async (k, o) => envoi(k, await chiffrer(k, o)), effacer: k => envoi(k, new Uint8Array(0)), bilan, fermer: () => { reveils.delete(r); liens.forEach(l => l.fermer()); } };
  }
  /* Côté téléphone : suivre([cles], (cle, objet) => …) */
  async function suivre(cles, recu, etat) {
    const par = {}; for (const k of cles) par[(await deriver(k)).sujet] = k;
    let liens = []; const S = { sujets: Object.keys(par), etat: () => etat({ total: liens.length, prets: liens.filter(l => l.pret).length }), pret() {}, recu: async (s, u) => { const k = par[s]; if (!k) return; let o; try { o = await dechiffrer(k, u); } catch (e) { return; } recu(k, o); } };
    liens = adresses().map(u => Lien(u, S)); reveils.add(() => liens.forEach(l => l.reveiller()));
  }
  window.RELAIS = { possible: () => !!(window.crypto && crypto.subtle && window.WebSocket), cle, emettre, suivre };
})();
