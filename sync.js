/* Life OS – Abgleich mit dem Kevin-Vault in Google Drive (+ Gmail)
   Daten: Kevin-Vault/Life OS/life-os.json  ·  lesbare Notizen daneben  ·  Eingang.md wird eingesammelt */
(function () {
  'use strict';
  const CFG = Object.assign({
    clientId: '',
    vault: 'Kevin-Vault',
    folder: 'Life OS',
    file: 'life-os.json',
    inbox: 'Eingang.md',
    scopes: 'https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/gmail.modify https://www.googleapis.com/auth/userinfo.email',
    mailEveryMin: 20
  }, window.LOS_CONFIG || {});

  /* ---------- Speicher im Gerät ---------- */
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('los-' + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } },
    set(k, v) { try { localStorage.setItem('los-' + k, JSON.stringify(v)) } catch (e) { } },
    del(k) { try { localStorage.removeItem('los-' + k) } catch (e) { } }
  };
  const J = JSON.stringify;
  function stable(v) {
    if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).filter(k => v[k] !== undefined && k[0] !== '_').sort().map(k => J(k) + ':' + stable(v[k])).join(',') + '}';
    return J(v === undefined ? null : v);
  }
  const eq = (a, b) => stable(a) === stable(b);
  function clean(v) {
    if (Array.isArray(v)) return v.map(clean);
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) if (k[0] !== '_' && v[k] !== undefined) o[k] = clean(v[k]); return o }
    return v;
  }
  const copy = v => v == null ? v : JSON.parse(J(v));

  /* ---------- Zusammenführen (3-Wege) ---------- */
  function keyOf(x) {
    if (typeof x === 'string' || typeof x === 'number') return 's' + x;
    if (!x || typeof x !== 'object') return null;
    if (x.id != null) return 'i' + x.id;
    if (x.at) return 'a' + x.at;
    if (x.t != null) return 't' + x.t + '|' + (x.d || '');
    return null;
  }
  function keyed(a) { if (!Array.isArray(a)) return false; const s = new Set(); for (const x of a) { const k = keyOf(x); if (k == null || s.has(k)) return false; s.add(k) } return true }
  function maxId(v, m = 0) {
    if (Array.isArray(v)) { for (const x of v) m = maxId(x, m) }
    else if (v && typeof v === 'object') { if (typeof v.id === 'number' && v.id > m) m = v.id; for (const k of Object.keys(v)) if (v[k] && typeof v[k] === 'object') m = maxId(v[k], m) }
    return m;
  }
  function merge3(base, local, remote) {
    const ctx = { next: Math.max(maxId(base), maxId(local), maxId(remote)) + 1 };
    const out = m3(base, local, remote, '', ctx);
    if (out && typeof out === 'object') out.next = Math.max(out.next || 0, ctx.next, maxId(out) + 1);
    return out;
  }
  /* Doppelte Nummern in einer Liste auflösen. Sonst gilt die ganze Liste als „nicht zuordenbar“ und das Gerät überschreibt die andere Seite.
     Gleicher Eintrag (Nummer + Text) bekommt in allen drei Ständen dieselbe neue Nummer. */
  function undup(arrs, ctx) {
    const ik = x => x && typeof x === 'object' && typeof x.id === 'number' ? J([x.id, x.t || x.n || x.name || x.who || '']) : null;
    const ren = new Map(); let hit = false;
    for (const a of arrs) if (Array.isArray(a)) {
      const seen = new Map();
      for (const x of a) { const k = ik(x); if (!k) continue; if (!seen.has(x.id)) seen.set(x.id, k); else { hit = true; if (seen.get(x.id) !== k) ren.set(k, 0) } }
    }
    if (!hit) return arrs;
    for (const k of ren.keys()) ren.set(k, ctx.next++);
    return arrs.map(a => {
      if (!Array.isArray(a)) return a;
      const done = new Set();
      return a.filter(x => { const k = ik(x); if (!k) return true; if (done.has(k)) return false; done.add(k); return true })
        .map(x => { const k = ik(x); return k && ren.has(k) ? Object.assign(copy(x), { id: ren.get(k) }) : x });
    });
  }
  function m3(b, l, r, key, ctx) {
    if (eq(l, r)) return l;
    if (b !== undefined && eq(b, l)) return r;
    if (b !== undefined && eq(b, r)) return l;
    if (key === 'next' && typeof l === 'number' && typeof r === 'number') return Math.max(l, r);
    if (Array.isArray(l) && Array.isArray(r)) [b, l, r] = undup([b, l, r], ctx);
    if (keyed(l) && keyed(r)) {
      const bb = keyed(b) ? b : [];
      const B = new Map(bb.map(x => [keyOf(x), x])), L = new Map(l.map(x => [keyOf(x), x])), R = new Map(r.map(x => [keyOf(x), x]));
      const res = [];
      for (const x of r) {
        const k = keyOf(x), bi = B.get(k), li = L.get(k);
        if (li !== undefined) {
          if (bi === undefined && !eq(li, x) && k[0] === 'i') { res.push(x); res.push(Object.assign(copy(li), { id: ctx.next++ })) } // beide neu, gleiche Nummer
          else res.push(m3(bi, li, x, '', ctx));
        } else if (bi === undefined || !eq(bi, x)) res.push(x); // lokal nicht gelöscht oder drüben geändert
      }
      // nur lokal vorhandene an ihrer Stelle einfügen
      let prev = null;
      for (const x of l) {
        const k = keyOf(x);
        if (R.has(k)) { prev = k; continue }
        const bi = B.get(k);
        if (bi !== undefined && eq(bi, x)) continue; // drüben gelöscht
        let pos = 0;
        if (prev != null) { const i = res.findIndex(y => keyOf(y) === prev); pos = i + 1 }
        res.splice(pos, 0, x); prev = k;
      }
      return res;
    }
    if (l && r && typeof l === 'object' && typeof r === 'object' && !Array.isArray(l) && !Array.isArray(r)) {
      const bo = (b && typeof b === 'object' && !Array.isArray(b)) ? b : {};
      const o = {};
      for (const k of new Set([...Object.keys(r), ...Object.keys(l)])) {
        const bv = bo[k], lv = l[k], rv = r[k];
        if (lv === undefined) { if (bv !== undefined && eq(bv, rv)) continue; o[k] = rv; continue }
        if (rv === undefined) { if (bv !== undefined && eq(bv, lv)) continue; o[k] = lv; continue }
        o[k] = m3(bv, lv, rv, k, ctx);
      }
      return o;
    }
    return l; // echter Konflikt bei einem Einzelwert: das Gerät gewinnt
  }

  /* ---------- Google-Login ---------- */
  let tok = LS.get('tok', null);
  const hasTok = () => !!(tok && tok.exp > Date.now() + 60000);
  /* Anmeldung per Weiterleitung (kein Popup): nötig fürs Mac-Widget, klappt überall außer im iPhone-Home-Bildschirm-Modus */
  const IOS_APP = /iP(hone|ad|od)/.test(navigator.userAgent) && navigator.standalone === true;
  const RURI = location.origin + location.pathname.replace(/index\.html$/, '');
  function saveEmail() {
    if (!tok) return;
    fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + tok.t } })
      .then(r => r.ok ? r.json() : null).then(u => { if (u && u.email) LS.set('email', u.email) }).catch(() => { });
  }
  (function backFromGoogle() {
    const raw = location.hash || '';
    if (raw.indexOf('access_token=') < 0 && raw.indexOf('error=') < 0) return;
    const h = new URLSearchParams(raw.slice(1)), ok = !!h.get('state') && h.get('state') === LS.get('ost', null);
    LS.del('ost');
    if (ok && h.get('access_token')) {
      tok = { t: h.get('access_token'), exp: Date.now() + (+h.get('expires_in') || 3600) * 1000 }; LS.set('tok', tok); LS.del('sfail'); saveEmail();
    } else { LS.set('sfail', Date.now()); LS.set('serr', h.get('error') || 'state') }
    const back = LS.get('ohash', ''); LS.del('ohash');
    history.replaceState(null, '', location.pathname + location.search + (back || ''));
  })();
  function redirectLogin(silent) {
    const st = Math.random().toString(36).slice(2) + Date.now().toString(36); LS.set('ost', st);
    LS.set('ohash', /^#[a-z]+(\/[a-z0-9_-]+)*$/.test(location.hash) ? location.hash : '');
    const p = new URLSearchParams({ client_id: CFG.clientId, redirect_uri: RURI, response_type: 'token', scope: CFG.scopes, include_granted_scopes: 'true', state: st });
    const em = LS.get('email', ''); if (em) p.set('login_hint', em);
    if (silent) p.set('prompt', 'none'); else if (!em) p.set('prompt', 'consent');
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + p.toString());
  }
  /* Beim Start still neu anmelden, wenn die Stunde abgelaufen ist (ohne Fenster, nur kurze Weiterleitung) */
  function trySilent() {
    if (IOS_APP || !CFG.clientId || hasTok() || !navigator.onLine) return false;
    if (!tok && !LS.get('email', '')) return false;               // noch nie verbunden → normaler Start
    if (Date.now() - LS.get('sfail', 0) < 10 * 60000) return false; // gerade erst fehlgeschlagen → nicht im Kreis drehen
    redirectLogin(true); return true;
  }
  function gis() {
    return new Promise(res => {
      if (window.google && google.accounts && google.accounts.oauth2) return res(true);
      const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = () => res(true); s.onerror = () => res(false); document.head.appendChild(s);
    });
  }
  async function login() {
    if (!CFG.clientId) throw new Error('Noch keine Google-Client-ID eingetragen (config.js)');
    if (!IOS_APP) { LS.del('sfail'); redirectLogin(false); return new Promise(() => { }) }
    if (!(await gis()) || !window.google) throw new Error('Google-Login gerade nicht erreichbar');
    return new Promise((res, rej) => {
      const tc = google.accounts.oauth2.initTokenClient({
        client_id: CFG.clientId, scope: CFG.scopes, login_hint: LS.get('email', '') || undefined,
        callback: r => {
          if (r.error) return rej(new Error(r.error_description || r.error));
          tok = { t: r.access_token, exp: Date.now() + (+r.expires_in || 3600) * 1000 }; LS.set('tok', tok); saveEmail(); res(tok);
        },
        error_callback: e => rej(new Error(e && e.type === 'popup_closed' ? 'Anmeldefenster geschlossen' : 'Anmeldung abgebrochen'))
      });
      tc.requestAccessToken({ prompt: LS.get('email', '') ? '' : 'consent' });
    });
  }
  function logout() { if (tok && window.google && google.accounts) try { google.accounts.oauth2.revoke(tok.t) } catch (e) { } tok = null; LS.del('tok'); LS.del('mhub'); LS.del('mailDir'); mhMem = null; setStatus('login') }
  class AuthErr extends Error { constructor() { super('Google-Verbindung abgelaufen'); this.auth = true } }
  async function api(url, opt = {}) {
    if (!hasTok()) throw new AuthErr();
    opt.headers = Object.assign({ Authorization: 'Bearer ' + tok.t }, opt.headers || {});
    const r = await fetch(url, opt);
    if (r.status === 401) { tok = null; LS.del('tok'); throw new AuthErr() }
    if (!r.ok) { let m = r.status + ''; try { const j = await r.json(); m = (j.error && j.error.message) || m } catch (e) { } const e = new Error(m); e.status = r.status; throw e }
    return r;
  }

  /* ---------- Google Drive ---------- */
  const DA = 'https://www.googleapis.com/drive/v3/files', DU = 'https://www.googleapis.com/upload/drive/v3/files';
  const esc = s => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  async function find(q, fields) {
    const r = await api(DA + '?pageSize=50&spaces=drive&q=' + encodeURIComponent(q) + '&fields=' + encodeURIComponent('files(' + (fields || 'id,name,modifiedTime') + ')'));
    return (await r.json()).files || [];
  }
  async function mkFolder(name, parent) {
    const r = await api(DA + '?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: J({ name, mimeType: 'application/vnd.google-apps.folder', parents: [parent] }) });
    return (await r.json()).id;
  }
  async function mkFile(name, parent, text, mime) {
    const b = 'losb' + Math.random().toString(36).slice(2);
    const body = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${J({ name, parents: [parent], mimeType: mime })}\r\n--${b}\r\nContent-Type: ${mime}; charset=UTF-8\r\n\r\n${text}\r\n--${b}--`;
    const r = await api(DU + '?uploadType=multipart&fields=id,modifiedTime', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body });
    return r.json();
  }
  async function putFile(id, text, mime) {
    const r = await api(DU + '/' + id + '?uploadType=media&fields=id,modifiedTime', { method: 'PATCH', headers: { 'Content-Type': mime + '; charset=UTF-8' }, body: text });
    return r.json();
  }
  const meta = async id => (await api(DA + '/' + id + '?fields=id,modifiedTime,trashed')).json();
  const download = async id => (await api(DA + '/' + id + '?alt=media')).text();

  async function ids() {
    const m = LS.get('ids', {});
    if (!m.vault) {
      let f = await find(`name='${esc(CFG.vault)}' and mimeType='application/vnd.google-apps.folder' and 'root' in parents and trashed=false`, 'id,name,parents,capabilities(canAddChildren)');
      if (!f.length) f = await find(`name='${esc(CFG.vault)}' and mimeType='application/vnd.google-apps.folder' and trashed=false`, 'id,name,parents,capabilities(canAddChildren)');
      const ok = f.filter(x => x.capabilities && x.capabilities.canAddChildren);
      if (!ok.length) { const e = new Error(f.length ? 'VAULT_BACKUP' : 'VAULT_MISSING'); e.code = e.message; throw e }
      m.vault = ok[0].id;
    }
    if (!m.folder) {
      const f = await find(`name='${esc(CFG.folder)}' and mimeType='application/vnd.google-apps.folder' and '${m.vault}' in parents and trashed=false`);
      m.folder = f.length ? f[0].id : await mkFolder(CFG.folder, m.vault);
    }
    if (!m.file) {
      const f = await find(`name='${esc(CFG.file)}' and '${m.folder}' in parents and trashed=false`);
      m.file = f.length ? f[0].id : null;
    }
    LS.set('ids', m);
    return m;
  }

  /* ---------- Programme › Kanal-Zentrale: Ordner „Life OS/Kanal-Zentrale“ im Vault ----------
     kz.json (Kanäle, Videos, Ideen, Zahlen, Claudes Rückmeldungen) schreibt Claude, die App liest sie nur.
     Kevins Klicks stehen in life-os.json unter kz.stand. Videos und Bilder liegen als Dateien im selben Ordner. */
  let kzData = null; LS.del('kz'); LS.del('kzmod');   // 0.57: Kanal-Zentrale aus, alter Zwischenspeicher weg
  const kzMem = {};
  async function kzDir(m) {
    let dir = LS.get('kzdir', null);
    if (!dir) {
      const d = await find(`name='Kanal-Zentrale' and mimeType='application/vnd.google-apps.folder' and '${m.folder}' in parents and trashed=false`);
      if (!d.length) return null;
      dir = d[0].id; LS.set('kzdir', dir);
    }
    return dir;
  }
  const kzForget = () => { LS.del('kzdir'); LS.del('kzfid') };
  async function kzPull(m) {
    const dir = await kzDir(m); if (!dir) return false;
    let id = LS.get('kzfid', null);
    if (!id) { const f = await find(`name='kz.json' and '${dir}' in parents and trashed=false`); if (!f.length) return false; id = f[0].id; LS.set('kzfid', id) }
    let me; try { me = await meta(id) } catch (e) { if (e.status === 404) kzForget(); throw e }
    if (me.trashed) { kzForget(); return false }
    if (kzData && me.modifiedTime === LS.get('kzmod', null)) return false;
    const d = JSON.parse(await download(id));
    if (!d || typeof d !== 'object') return false;
    kzData = d; LS.set('kz', d); LS.set('kzmod', me.modifiedTime);
    return true;
  }
  function kzFile(name) {
    if (kzMem[name]) return kzMem[name];
    return kzMem[name] = (async () => {
      const dir = await kzDir(await ids());
      if (!dir) throw new Error('Ordner Kanal-Zentrale fehlt im Vault');
      const f = await find(`name='${esc(name)}' and '${dir}' in parents and trashed=false`);
      if (!f.length) throw new Error('Datei fehlt im Vault: ' + name);
      const r = await api(DA + '/' + f[0].id + '?alt=media');
      return URL.createObjectURL(await r.blob());
    })().catch(e => { delete kzMem[name]; if (e.status === 404) kzForget(); throw e });
  }

  /* ---------- 0.52 Claude-Details (08.12.2026): Details, Schritte und Claudes Teil für To-dos ----------
     Die Zentrale kann bei To-dos nur Titel/Datum/Prio/Gruppe ändern. Claude legt darum „Life OS/Claude-Details.json“ an:
     {"v":"…","todos":{"<id>":{"x":"Details","s":["Schritt 1","Schritt 2"],"cl":"was Claude danach macht"}}}
     Die App übernimmt jeden Eintrag genau einmal pro Version (merkt sich das in life-os.json → detv), danach gilt, was Kevin ändert. */
  function detApply(D, d) {
    if (!D || !Array.isArray(D.todos) || !d || typeof d.todos !== 'object') return { n: 0, wait: 0 };
    const v = String(d.v || ''), done = D.detv = (D.detv && typeof D.detv === 'object') ? D.detv : {};
    let n = 0, wait = 0;
    for (const [id, e] of Object.entries(d.todos)) {
      if (!e || typeof e !== 'object' || done[id] === v) continue;
      const t = D.todos.find(x => String(x.id) === String(id)); if (!t) { wait++; continue }
      if ('x' in e) { const x = String(e.x || '').trim(); if (x) t.x = x; else delete t.x }
      if ('s' in e) {
        const old = Array.isArray(t.s) ? t.s : [], L = (Array.isArray(e.s) ? e.s : []).map(z => typeof z === 'string' ? { t: z } : z).filter(z => z && String(z.t || '').trim());
        if (L.length) t.s = L.map(z => { const tx = String(z.t).trim(), o = old.find(y => y.t === tx); return { t: tx, d: !!(z.d || (o && o.d)) } }); else delete t.s;
      }
      if ('cl' in e) { const c = String(e.cl || '').trim(); if (c) t.cl = c; else delete t.cl }
      done[id] = v; n++;
    }
    return { n, wait };
  }
  async function detPull(m) {
    let id = LS.get('detid', null);
    if (!id) { const f = await find(`name='Claude-Details.json' and '${m.folder}' in parents and trashed=false`); if (!f.length) return false; id = f[0].id; LS.set('detid', id) }
    let me; try { me = await meta(id) } catch (e) { if (e.status === 404) LS.del('detid'); throw e }
    if (me.trashed) { LS.del('detid'); return false }
    if (me.modifiedTime === LS.get('detmod', null)) return false;
    const r = detApply(LOS.data, JSON.parse(await download(id)));
    if (!r.wait) LS.set('detmod', me.modifiedTime);   // noch nicht da gewesene To-dos beim nächsten Abgleich nochmal versuchen
    return r.n > 0;
  }

  /* ---------- 0.61 Tageszettel (23.12.2026) ----------
     Claude legt „Tageszettel JJJJ-MM-TT HHMM.json“ in den Ordner Life OS (immer eine NEUE Datei, das geht auch vom Handy-Chat aus).
     Der neueste gilt. Danach heißt die Datei „Erledigt – …“, wie beim Cloud-Eingang. Aufbau: siehe app.js → 0.61. */
  function zettelApply(D, z) {
    if (!D || !Array.isArray(D.todos) || !z || !/^\d{4}-\d{2}-\d{2}$/.test(z.tag || '') || !Array.isArray(z.bloecke)) return false;
    let cur = null; try { cur = JSON.parse(D.zettel || 'null') } catch (e) { }
    if (cur && cur.tag > z.tag) return false;
    for (const b of z.bloecke) for (const p of (b && Array.isArray(b.p) ? b.p : [])) {
      const m = String(p && p.id || '').match(/^T(\d+)$/), t = m && D.todos.find(x => x.id === +m[1]);
      if (!t || !Array.isArray(p.s)) continue;
      const old = Array.isArray(t.s) ? t.s : [], L = p.s.map(x => String(x || '').trim()).filter(Boolean);
      if (L.length) t.s = L.map(x => { const o = old.find(y => y.t === x); return { t: x, d: !!(o && o.d) } });
    }
    D.zettel = J(z); return true;
  }
  async function zettelPull(m) {
    const fs = (await find(`name contains 'Tageszettel' and '${m.folder}' in parents and trashed=false`)).filter(f => /^Tageszettel \d{4}-\d{2}-\d{2}.*\.json$/.test(f.name)).sort((a, b) => a.name.localeCompare(b.name));
    let n = 0;
    for (const f of fs) {
      if (LOS.hooks && LOS.hooks.busy && LOS.hooks.busy()) break;
      let z; try { z = JSON.parse(await download(f.id)) } catch (e) { if (e.auth) throw e; console.warn('Tageszettel kaputt', f.name); continue }
      await api(DA + '/' + f.id + '?fields=id', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: J({ name: 'Erledigt – ' + f.name }) });
      if (zettelApply(LOS.data, z)) n++;
      LS.set('data', clean(LOS.data));
    }
    return n;
  }

  /* ---------- Notizen für Obsidian ---------- */
  const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h };
  const bodyOf = s => s.replace(/\(Stand [^)]*\)/, ''); // Zeitstempel zählt nicht als Änderung
  async function writeNotes(m) {
    if (!LOS.hooks || !LOS.hooks.markdown) return;
    const files = LOS.hooks.markdown(), H = LS.get('mdh', {}), I = LS.get('mdid', {});
    for (const [name, text] of Object.entries(files)) {
      const h = hash(bodyOf(text));
      if (H[name] === h && I[name]) continue;
      try {
        if (!I[name]) { const f = await find(`name='${esc(name)}' and '${m.folder}' in parents and trashed=false`); I[name] = f.length ? f[0].id : null }
        if (I[name]) await putFile(I[name], text, 'text/markdown'); else I[name] = (await mkFile(name, m.folder, text, 'text/markdown')).id;
        H[name] = h;
      } catch (e) { if (e.status === 404) delete I[name]; else throw e }
    }
    LS.set('mdh', H); LS.set('mdid', I);
  }
  const INBOX_TPL = `---\ntags: [life-os]\n---\n# 📥 Eingang\n\n> Schreib hier einfach Zeilen mit „- “ davor (To-dos, Termine, Ideen – z. B. „- Idee: Track mit Hypnox“ oder „- Gig Rostock am 21.11.“). Die Life-OS-App holt sie beim nächsten Abgleich ab, sortiert sie ein und leert diese Liste wieder.\n\n`;
  async function inbox(m) {
    let id = LS.get('inboxId', null), mt = LS.get('inboxMod', null);
    if (!id) { const f = await find(`name='${esc(CFG.inbox)}' and '${m.folder}' in parents and trashed=false`); id = f.length ? f[0].id : null }
    if (!id) { const f = await mkFile(CFG.inbox, m.folder, INBOX_TPL, 'text/markdown'); LS.set('inboxId', f.id); LS.set('inboxMod', f.modifiedTime); return 0 }
    let me; try { me = await meta(id) } catch (e) { if (e.status === 404) { LS.del('inboxId'); return 0 } throw e }
    if (me.trashed) { LS.del('inboxId'); return 0 }
    LS.set('inboxId', id);
    if (me.modifiedTime === mt) return 0;
    const txt = await download(id);
    const lines = txt.split(/\r?\n/).map(s => (s.match(/^\s*[-*+]\s+(?:\[[ xX]\]\s*)?(.+?)\s*$/) || [])[1]).filter(Boolean);
    if (lines.length && LOS.hooks && LOS.hooks.capture) {
      lines.forEach(t => LOS.hooks.capture(t));
      logEntry('Aus Obsidian-Eingang übernommen: ' + lines.join(' · '));
      const f = await putFile(id, INBOX_TPL, 'text/markdown'); LS.set('inboxMod', f.modifiedTime);
      return lines.length;
    }
    LS.set('inboxMod', me.modifiedTime); return 0;
  }
  /* Cloud-Eingang: Dateien „Eingang JJJJ-MM-TT….md“, die Claude nachts ohne PC/Mac in den Ordner legt.
     Erst umbenennen (= „hab ich“), dann eintragen – so holt kein zweites Gerät dieselbe Datei nochmal. Gelöscht wird nichts. */
  async function cloudInbox(m) {
    const fs = (await find(`name contains 'Eingang' and '${m.folder}' in parents and trashed=false`)).filter(f => /^Eingang \d{4}-\d{2}-\d{2}.*\.md$/.test(f.name));
    let n = 0;
    for (const f of fs) {
      const txt = await download(f.id);
      const lines = txt.split(/\r?\n/).map(s => (s.match(/^\s*[-*+]\s+(?:\[[ xX]\]\s*)?(.+?)\s*$/) || [])[1]).filter(Boolean);
      if (!lines.length || !LOS.hooks || !LOS.hooks.capture) continue;
      await api(DA + '/' + f.id + '?fields=id', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: J({ name: 'Erledigt – ' + f.name }) });
      lines.forEach(t => LOS.hooks.capture(t)); n += lines.length;
      logEntry('Aus Cloud-Eingang übernommen: ' + lines.join(' · '));
      LS.set('data', clean(LOS.data));
    }
    return n;
  }
  /* Mail-Check: Dateien „Mail-Check JJJJ-MM-TT….json“ ({funde:[…]}) von Claude → Vorschläge im Mails-Reiter.
     Erst umbenennen (= „hab ich“), dann eintragen – wie beim Cloud-Eingang. Doppelte erkennt die App an der Kennung k. */
  async function cloudMailCheck(m) {
    const fs = (await find(`name contains 'Mail-Check' and '${m.folder}' in parents and trashed=false`)).filter(f => /^Mail-Check \d{4}-\d{2}-\d{2}.*\.json$/.test(f.name));
    let n = 0;
    for (const f of fs) {
      if (!LOS.hooks || !LOS.hooks.mcAdd) break;
      if (LOS.hooks.busy && LOS.hooks.busy()) break;   // Fenster offen → beim nächsten Abgleich holen (sonst könnte ein späteres Zurückspielen den Import überschreiben)
      let j; try { j = JSON.parse(await download(f.id)) } catch (e) { if (e.auth) throw e; console.warn('Mail-Check-Datei kaputt', f.name); continue }
      const L = Array.isArray(j) ? j : Array.isArray(j && j.funde) ? j.funde : null;
      if (!L) { console.warn('Mail-Check-Datei ohne Liste „funde“', f.name); continue }
      await api(DA + '/' + f.id + '?fields=id', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: J({ name: 'Erledigt – ' + f.name }) });
      let k = 0; try { k = LOS.hooks.mcAdd(L) } catch (e) { console.warn('Mail-Check', e) } n += k;
      if (k) logEntry('Mail-Check: ' + k + ' neue Vorschläge aus Mails');
      LS.set('data', clean(LOS.data));
    }
    return n;
  }
  /* Abhaken aus der Cloud: Dateien „Abgehakt JJJJ-MM-TT….md“ mit Zeilen „- [x] #Nummer genauer To-do-Text“ (Nummer optional).
     0.48: Mit #Nummer wird genau dieses To-do abgehakt. Ohne Nummer über den Text – auch alle offenen Doppelten mit gleichem Text.
     Was (noch) nicht gefunden wird, geht NICHT mehr verloren: die Zeile bleibt 3 Tage in der Datei und wird bei jedem Abgleich neu versucht
     (z. B. wenn das To-do erst über den Cloud-Eingang eines anderen Geräts ankommt). Erst danach landet sie im Protokoll als „nicht möglich“. */
  async function cloudTicks(m) {
    const fs = (await find(`name contains 'Abgehakt' and '${m.folder}' in parents and trashed=false`)).filter(f => /^Abgehakt \d{4}-\d{2}-\d{2}.*\.md$/.test(f.name));
    let n = 0;
    for (const f of fs) {
      const lines = (await download(f.id)).split(/\r?\n/).map(s => (s.match(/^\s*[-*+]\s+\[[xX]\]\s*(.+?)\s*$/) || [])[1]).filter(Boolean);
      if (!lines.length || !LOS.data || !LOS.data.todos) continue;
      const d = new Date(), p = x => String(x).padStart(2, '0'), today = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
      const ok = [], no = [];
      for (const raw of lines) {
        const idm = raw.match(/(?:^|\s)#(\d{1,16})\b/), t = raw.replace(/(?:^|\s)#\d{1,16}\b/, ' ').trim();
        let hit = idm ? LOS.data.todos.filter(x => String(x.id) === idm[1] && !x.rep) : [];
        if (!hit.length) hit = LOS.data.todos.filter(x => !x.rep && normT(x.t) === normT(t));
        const open = hit.filter(x => !x.done);
        if (open.length) { open.forEach(x => { x.done = true; x.at = today }); ok.push(t) }
        else if (hit.length) ok.push(t + ' (war schon erledigt)');
        else no.push(raw);
      }
      const fd = f.name.match(/(\d{4})-(\d{2})-(\d{2})/), age = fd ? (Date.now() - new Date(+fd[1], fd[2] - 1, +fd[3]).getTime()) / 864e5 : 99;
      if (no.length && age < 3) {
        await putFile(f.id, no.map(s => '- [x] ' + s).join('\n') + '\n', 'text/markdown');   // Rest bleibt liegen → nächster Abgleich versucht es nochmal
      } else {
        await api(DA + '/' + f.id + '?fields=id', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: J({ name: 'Erledigt – ' + f.name }) });
        if (no.length) logEntry('Abhaken nicht möglich (3 Tage lang nicht gefunden): ' + no.join(' · '));
      }
      n += ok.length;
      if (ok.length) logEntry('Von Claude abgehakt: ' + ok.join(' · '));
      LS.set('data', clean(LOS.data));
    }
    return n;
  }
  /* 0.48: Doppelte offene To-dos (gleicher Text) zusammenlegen. Entstehen, wenn zwei Geräte oder ein Claude-Chat
     denselben Eintrag gleichzeitig anlegen und jeder eine eigene Nummer vergibt. Behalten wird der älteste (kleinste Nummer);
     ein Datum, eine höhere Prio oder eine Gruppe vom Doppelten wird übernommen, falls dem behaltenen das fehlt. */
  function normT(s) { return String(s || '').replace(/\\/g, '').replace(/\s+/g, ' ').trim().toLowerCase() } // Google Drive setzt manchmal Schrägstriche dazu
  function dedupTodos() {
    const D = LOS.data; if (!D || !Array.isArray(D.todos)) return 0;
    const keep = new Map(), drop = new Set(), gone = [];
    for (const x of [...D.todos].sort((a, b) => (+a.id || 0) - (+b.id || 0))) {
      if (x.done || x.rep) continue;
      const k = normT(x.t); if (!k) continue;
      const k0 = keep.get(k);
      if (!k0) { keep.set(k, x); continue }
      if (!k0.d && x.d) k0.d = x.d;
      if (x.p && (!k0.p || x.p < k0.p)) k0.p = x.p;
      if (!k0.g && x.g) k0.g = x.g;
      for (const f of ['x', 's', 'cl', 'ho', 'cs']) if (k0[f] == null && x[f] != null) k0[f] = x[f];   // 0.51: Details, Schritte, Claude-Teil mitnehmen · 0.64: Handwahl „Mit Claude starten“
      drop.add(x); gone.push(x.t);
    }
    if (!drop.size) return 0;
    D.todos = D.todos.filter(x => !drop.has(x));
    logEntry('Doppelte To-dos zusammengelegt: ' + gone.join(' · '));
    return drop.size;
  }
  function logEntry(text) {
    const D = LOS.data; if (!D) return; D.log = D.log || [];
    const n = new Date(), p = x => String(x).padStart(2, '0');
    const at = n.getFullYear() + '-' + p(n.getMonth() + 1) + '-' + p(n.getDate()) + 'T' + p(n.getHours()) + ':' + p(n.getMinutes());
    if (D.log[0] && D.log[0].at.slice(0, 13) === at.slice(0, 13) && D.log[0].app) D.log[0].items.push(text);
    else D.log.unshift({ at, app: true, items: [text] });
    D.log = D.log.slice(0, 60);
  }

  /* ---------- Gmail ---------- */
  const GM = 'https://gmail.googleapis.com/gmail/v1/users/me';
  async function gmailMarkRead(ths) { for (const id of ths) await api(GM + '/threads/' + id + '/modify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: J({ removeLabelIds: ['UNREAD'] }) }) }
  function queueRead(ths) { const q = LS.get('readq', []); LS.set('readq', [...new Set([...q, ...ths])]) }
  async function flushRead() { const q = LS.get('readq', []); if (!q.length) return; await gmailMarkRead(q); LS.set('readq', []) }
  async function pullMails(force) {
    if (!force && Date.now() - LS.get('gmt', 0) < CFG.mailEveryMin * 60000) return false;
    LS.set('gmt', Date.now());
    const D = LOS.data; D.mails = D.mails || []; let changed = false;
    const q = 'is:unread is:important in:inbox newer_than:7d -category:promotions -category:social -category:forums';
    const list = await (await api(GM + '/threads?maxResults=15&q=' + encodeURIComponent(q))).json();
    const known = new Set(D.mails.flatMap(m => m.th || []));
    const p = x => String(x).padStart(2, '0');
    for (const t of (list.threads || []).reverse()) {
      if (known.has(t.id)) continue;
      const th = await (await api(GM + '/threads/' + t.id + '?format=metadata&metadataHeaders=From&metadataHeaders=Subject')).json();
      const msg = th.messages[th.messages.length - 1], H = n => ((msg.payload.headers || []).find(h => h.name === n) || {}).value || '';
      const d = new Date(+msg.internalDate);
      const from = (H('From').replace(/<[^>]*>/, '').replace(/"/g, '').trim()) || H('From');
      D.next = Math.max(D.next || 0, maxId(D) + 1);
      D.mails.unshift({ id: D.next++, d: d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()), from, t: H('Subject') || '(ohne Betreff)', note: '', hot: false, th: [t.id], done: false, auto: true });
      changed = true;
    }
    // in Gmail schon gelesen → hier abhaken
    for (const m of D.mails.filter(m => !m.done && m.th && m.th.length).slice(0, 12)) {
      let th = null; try { th = await (await api(GM + '/threads/' + m.th[0] + '?format=minimal')).json() } catch (e) { if (e.auth) throw e }
      if (th && th.messages && !th.messages.some(x => (x.labelIds || []).includes('UNREAD'))) {
        m.done = true; const n = new Date(); m.at = n.getFullYear() + '-' + p(n.getMonth() + 1) + '-' + p(n.getDate()); changed = true;
      }
    }
    if (D.mails.length > 80) D.mails = D.mails.filter(m => !m.done).concat(D.mails.filter(m => m.done).slice(0, 40));
    return changed;
  }

  /* ---------- Mail-Zentrale: alle Konten ----------
     Tingeltangel-Gmail direkt über die Gmail-API, die anderen Konten über die Notizen
     „Mail-Eingang – <adresse>.md“, die das Google-Skript im Vault-Ordner „Mail-Eingang“ schreibt.
     Bleibt nur auf dem Gerät (kommt nicht in life-os.json). */
  const MH_EVERY = 10 * 60000;
  const MON = 'januar|februar|märz|maerz|april|mai|juni|juli|august|september|oktober|november|dezember';
  const DATE_RX = new RegExp('\\b\\d{1,2}\\.\\d{1,2}\\.(?:\\d{2,4})?(?!\\d)|\\b\\d{1,2}\\.\\s?(?:' + MON + ')(?:\\s\\d{4})?|\\b\\d{4}-\\d{2}-\\d{2}\\b', 'gi');
  const DUE_RX = /frist|deadline|fällig|spätestens|bis zum|termin|einladung|invitation|anmeldeschluss|läuft ab|expires/i;
  const SEC_RX = /sicherheitswarnung|security alert|neue anmeldung|new sign.?in|passwort|password|bestätigungscode|verification code|verifizier|zwei.?faktor|2fa|\bcode\b|-code\b|anmeldecode|sicherheitscode|einmal.?code|passcode|\botp\b|magic link|anmeldelink|sign.?in link|login code/i;
  const mask = t => String(t || '').replace(/https?:\/\/\S+/g, '[Link]').replace(/\b\d{3}[ -]\d{3}\b/g, '••••').replace(/\b\d{4,8}\b(?![.,]\d)/g, z => /^(19|20)\d\d$/.test(z) ? z : '••••');
  /* „29.11. 23:32“ → Zeitstempel (Jahr erraten: liegt der Tag in der Zukunft, ist es letztes Jahr) */
  function stamp(s) {
    const m = String(s || '').match(/(\d{1,2})\.(\d{1,2})\.\s*(\d{1,2}):(\d{2})/); if (!m) return 0;
    const n = new Date(); let d = new Date(n.getFullYear(), +m[2] - 1, +m[1], +m[3], +m[4]);
    if (d - n > 2 * 864e5) d = new Date(n.getFullYear() - 1, +m[2] - 1, +m[1], +m[3], +m[4]);
    return d.getTime();
  }
  const safeUrl = u => /^https:\/\/mail\.google\.com\//.test(u || '') ? u : '';
  const addrOf = f => ((String(f || '').match(/<([^>]+)>/) || [, String(f || '')])[1] || '').trim().toLowerCase();
  const nameOf = f => (String(f || '').replace(/<[^>]*>/, '').replace(/"/g, '').trim()) || String(f || '').replace(/[<>]/g, '');
  function parseMailNote(txt) {
    const L = String(txt || '').split(/\r?\n/), acc = { addr: '', upd: '', mails: [], news: [], dates: [] };
    let sec = '', cur = null;
    for (const raw of L) {
      const l = raw.trimEnd();
      let m;
      if ((m = l.match(/^konto:\s*(.+)$/))) { acc.addr = m[1].trim(); continue }
      if ((m = l.match(/^aktualisiert:\s*(.+)$/))) { acc.upd = m[1].trim(); continue }
      if (/^## /.test(l)) { sec = /⏰|Termin/.test(l) ? 't' : /📥|^## Mails/.test(l) ? 'm' : /📰|Newsletter/.test(l) ? 'n' : ''; cur = null; continue }
      if (sec === 't' && (m = l.match(/^- (?:\*\*(.+?)\*\* – )?(.+) \(von (.+), (\d{1,2}\.\d{1,2}\. \d{1,2}:\d{2})\) · \[öffnen\]\((.+)\)\s*$/))) {
        acc.dates.push({ when: m[1] || '', t: m[2], from: nameOf(m[3]), fa: addrOf(m[3]), at: stamp(m[4]), link: safeUrl(m[5]) }); continue
      }
      if (sec === 'm') {
        if ((m = l.match(/^### (🔵 )?(\d{1,2}\.\d{1,2}\. \d{1,2}:\d{2}) · (.+)$/))) { cur = { un: !!m[1], at: stamp(m[2]), from: nameOf(m[3]), fa: addrOf(m[3]), t: '', lab: '', link: '', txt: '' }; acc.mails.push(cur); continue }
        if (cur && !cur.t && (m = l.match(/^\*\*(.*)\*\*(?: · (.*?))? · \[öffnen\]\((.+)\)\s*$/))) { cur.t = m[1] || '(ohne Betreff)'; cur.lab = (m[2] || '').trim(); cur.link = safeUrl(m[3]); continue }
        if (cur && /^> /.test(l)) { cur.txt = (cur.txt ? cur.txt + ' ' : '') + l.slice(2); continue }
      }
      if (sec === 'n' && (m = l.match(/^- (🔵 )?(\d{1,2}\.\d{1,2}\. \d{1,2}:\d{2}) · (.+)$/))) {
        const r = m[3], cut = r.indexOf('> – ') >= 0 ? r.indexOf('> – ') + 1 : r.indexOf(' – ');
        acc.news.push({ un: !!m[1], at: stamp(m[2]), from: nameOf(cut > 0 ? r.slice(0, cut) : r), fa: addrOf(cut > 0 ? r.slice(0, cut) : r), t: cut > 0 ? r.slice(cut).replace(/^\s*– /, '') : '', lab: '📰 Newsletter', link: '', txt: '' });
      }
    }
    acc.mails.forEach(x => { if (!x.t) x.t = '(ohne Betreff)' });
    // Skript Version 1 schreibt Links ohne Konto → Gmail öffnet sonst immer das erste Konto
    if (acc.addr) acc.mails.concat(acc.dates).forEach(x => { if (/^https:\/\/mail\.google\.com\/mail\?/.test(x.link || '')) x.link = x.link.replace('/mail?', '/mail/u/?authuser=' + encodeURIComponent(acc.addr) + '&') });
    return acc;
  }
  const MAIL_DAYS = 180, MAIL_MAX = 1500;
  async function ownGmail(old, note, part) {
    const me = LS.get('email', '') || 'tingeltangel.nchtl@gmail.com';
    const q = 'newer_than:' + MAIL_DAYS + 'd -in:spam -in:trash -in:chats -in:drafts -in:sent';
    let threads = [], tokn = '';
    do {   // bis zu 1500 Unterhaltungen (180 Tage)
      const r = await (await api(GM + '/threads?maxResults=100&q=' + encodeURIComponent(q) + (tokn ? '&pageToken=' + tokn : ''))).json();
      threads = threads.concat(r.threads || []); tokn = r.nextPageToken || '';
    } while (tokn && threads.length < MAIL_MAX);
    const cache = new Map(((old && old.mails) || []).concat((old && old.news) || []).filter(x => x.id).map(x => [x.id, x]));
    const todo = threads.filter(t => { const x = cache.get(t.id); return !x || x.h !== t.historyId || x.v !== 2 });
    let done = 0;
    const build = () => {
      const acc = { addr: me, upd: '', live: true, days: MAIL_DAYS, mails: [], news: [], dates: [] }, d14 = Date.now() - 14 * 864e5;
      for (const t of threads) {
        const x = cache.get(t.id); if (!x) continue;
        (x.news ? acc.news : acc.mails).push(x);
        if (!x.news && x.at >= d14 && !/Sicherheit/.test(x.lab)) {
          const s = x.t + ' ' + x.txt, d = (s.match(DATE_RX) || []).filter((v, i, a) => a.indexOf(v) === i);
          if (d.length || DUE_RX.test(s)) acc.dates.push({ when: d.join(', '), t: x.t, from: x.from, fa: x.fa, at: x.at, link: x.link });
        }
      }
      if (threads.length >= MAIL_MAX) { const old0 = Math.min(...acc.mails.concat(acc.news).map(x => x.at)); if (isFinite(old0)) acc.days = Math.max(1, Math.floor((Date.now() - old0) / 864e5)) }
      const n = new Date(), p = v => String(v).padStart(2, '0');
      acc.upd = p(n.getDate()) + '.' + p(n.getMonth() + 1) + '.' + n.getFullYear() + ' ' + p(n.getHours()) + ':' + p(n.getMinutes());
      return acc;
    };
    const getTh = async id => {   // einzelne Fehler überspringen, bei „zu viele Anfragen“ kurz warten und nochmal
      for (let k = 0; k < 3; k++) {
        try { return await (await api(GM + '/threads/' + id + '?format=metadata&metadataHeaders=From&metadataHeaders=Subject')).json() }
        catch (e) { if (e.auth) throw e; if (e.status === 429 || e.status === 403 || e.status >= 500) { await new Promise(r => setTimeout(r, 1500 * (k + 1))); continue } return null }
      }
      return null;
    };
    for (let i = 0; i < todo.length; i += 5) {   // 5 gleichzeitig
      await Promise.all(todo.slice(i, i + 5).map(async t => {
        const th = await getTh(t.id); if (!th) return;   // alter Eintrag (falls vorhanden) bleibt
        const msgs = (th.messages || []).filter(mm => !(mm.labelIds || []).includes('DRAFT')); if (!msgs.length) return;
        const first = msgs[0], last = msgs[msgs.length - 1], H = (mm, n) => (((mm.payload || {}).headers || []).find(h => h.name === n) || {}).value || '';
        const labs = new Set(msgs.flatMap(mm => mm.labelIds || []));
        const t0 = H(first, 'Subject') || '(ohne Betreff)', from = H(last, 'From');
        const sec = SEC_RX.test(t0 + ' ' + from);
        const news = ['CATEGORY_PROMOTIONS', 'CATEGORY_SOCIAL', 'CATEGORY_FORUMS'].some(c => labs.has(c));
        cache.set(t.id, { v: 2, id: t.id, h: t.historyId, at: +last.internalDate, from: nameOf(from), fa: addrOf(from), t: t0, un: labs.has('UNREAD'), news,
          lab: sec ? '🔐 Konten & Sicherheit' : news ? '📰 Newsletter' : labs.has('IMPORTANT') ? '⭐ Wichtig' : '',
          txt: sec ? '' : mask(String(t.snippet || '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')).slice(0, 220),
          link: 'https://mail.google.com/mail/u/?authuser=' + encodeURIComponent(me) + '#all/' + t.id });
      }));
      done += 5; if (note && todo.length > 24) note('Hole Tingeltangel-Mails … ' + Math.min(done, todo.length) + '/' + todo.length);
      if (part && done % 100 === 0) part(build());   // Zwischenstand anzeigen, während der Rest lädt
    }
    return build();
  }
  /* „Mail-Archiv – <adresse>.json“ (Skript Version 2): 90 Tage, gelesen + ungelesen */
  function parseArchive(txt) {
    const j = JSON.parse(txt), out = { mails: [], news: [], days: +j.tage || 90, voll: !!j.voll };
    for (const e of (j.mails || [])) {
      const sec = SEC_RX.test((e.t || '') + ' ' + (e.from || '') + ' ' + (e.txt || ''));
      const x = { id: e.id || '', at: Date.parse(e.d) || 0, from: nameOf(e.from), fa: addrOf(e.from), t: e.t || '(ohne Betreff)', un: !!e.un,
        lab: String(e.lab || ''), txt: sec ? '' : mask(e.txt).slice(0, 220), link: safeUrl(e.link) };
      (e.nl || /Newsletter/.test(x.lab) ? out.news : out.mails).push(x);
    }
    out.mails.sort((a, b) => b.at - a.at); out.news.sort((a, b) => b.at - a.at);
    if (out.voll) { const old0 = Math.min(...out.mails.concat(out.news).map(x => x.at)); if (isFinite(old0)) out.days = Math.min(out.days, Math.max(1, Math.floor((Date.now() - old0) / 864e5))) }
    return out;
  }
  let mhBusy = null, mhMem = null;
  function mailHub(force, note) {
    let old = mhMem || LS.get('mhub', null); if (old && old.ver !== 3) old = null;
    if (!force && old && Date.now() - (old.at || 0) < MH_EVERY) return Promise.resolve(old);
    if (mhBusy) return mhBusy;
    mhBusy = (async () => {
      const m = await ids(), out = { ver: 3, at: Date.now(), accounts: [], errors: [] };
      const prev = old && (old.accounts || []).find(a => a.live);
      const part = acc => { if (!note) return; mhMem = { ver: 3, at: out.at, accounts: [acc].concat(((old && old.accounts) || []).filter(a => !a.live)), errors: [], partial: true }; note('', true) };
      try { out.accounts.push(await ownGmail(prev, note, part)) } catch (e) { if (e.auth) throw e; out.errors.push('Tingeltangel-Gmail: ' + (e.message || e)); if (prev) out.accounts.push(prev) }
      try {
        let fid = LS.get('mailDir', null);
        if (!fid) { const f = await find(`name='Mail-Eingang' and mimeType='application/vnd.google-apps.folder' and '${m.vault}' in parents and trashed=false`); fid = f.length ? f[0].id : null; if (fid) LS.set('mailDir', fid) }
        if (fid) {
          let fs; try { fs = await find(`'${fid}' in parents and trashed=false`) } catch (e) { if (e.status === 404) LS.del('mailDir'); throw e }
          const notes = fs.filter(f => /^Mail-Eingang – .+\.md$/.test(f.name)).sort((a, b) => a.name.localeCompare(b.name));
          const arch = new Map(fs.filter(f => /^Mail-Archiv – .+\.json$/.test(f.name)).map(f => [f.name.replace(/^Mail-Archiv – |\.json$/g, ''), f]));
          if (!notes.length) { LS.del('mailDir'); out.errors.push('Im Ordner „Mail-Eingang“ liegen gerade keine Notizen') }
          const keep = new Map(((old && old.accounts) || []).filter(a => a.fid).map(a => [a.fid, a]));
          for (const f of notes) {
            const addr = f.name.replace(/^Mail-Eingang – |\.md$/g, ''), af = arch.get(addr), k = keep.get(f.id);
            if (k && k.mod === f.modifiedTime && (k.amod || '') === (af ? af.modifiedTime : '')) { out.accounts.push(k); continue }
            note && note('Lese ' + addr.split('@')[0] + ' …');
            try {
              const a = parseMailNote(await download(f.id)); a.fid = f.id; a.mod = f.modifiedTime; a.days = 14; if (!a.addr) a.addr = addr;
              if (af) { try { const r = parseArchive(await download(af.id)); a.mails = r.mails; a.news = r.news; a.days = r.days; a.voll = r.voll; a.amod = af.modifiedTime } catch (e) { if (e.auth) throw e; out.errors.push(af.name + ': ' + (e.message || e)) } }
              out.accounts.push(a);
            } catch (e) { if (e.auth) throw e; out.errors.push(f.name + ': ' + (e.message || e)); if (k) out.accounts.push(k) }
          }
        } else out.errors.push('Kein Ordner „Mail-Eingang“ im Vault gefunden');
      } catch (e) { if (e.auth) throw e; out.errors.push('Mail-Eingang: ' + (e.message || e)) }
      mhMem = out; LS.set('mhub', out);
      return out;
    })().finally(() => { mhBusy = null });
    return mhBusy;
  }
  /* Ganzer Text der anderen Konten: „Mail-Texte – <adresse>.json“ (Mail-Skript Version 4, letzte 30 Tage)
     Ergebnis: { e: Eintrag {h, n:[{from,d,txt}], sicher?} oder null, fertig, tage } · undefined = Datei fehlt (Skript noch alt) */
  const mtMem = {};
  async function mailTexts(addr, id) {
    const fid = LS.get('mailDir', null); if (!fid) return undefined;
    const f = (await find(`name='${esc('Mail-Texte – ' + addr + '.json')}' and '${fid}' in parents and trashed=false`))[0];
    if (!f) return undefined;
    let c = mtMem[addr];
    if (!c || c.mod !== f.modifiedTime) { c = mtMem[addr] = { mod: f.modifiedTime, p: download(f.id).then(t => JSON.parse(t) || {}) }; c.p.catch(() => { if (mtMem[addr] === c) delete mtMem[addr] }) }
    const j = await c.p, T = j.texte || {};
    return { e: Object.prototype.hasOwnProperty.call(T, id) ? T[id] : null, fertig: !!j.fertig, tage: +j.tage || 30 };
  }
  /* Eine ganze Unterhaltung holen, damit das Life OS die Mail selbst anzeigen kann (Handy: Gmail-Links landen sonst nur im Posteingang) */
  function b64txt(data, cs) {
    const bin = atob(String(data || '').replace(/-/g, '+').replace(/_/g, '/')), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    try { return new TextDecoder(cs || 'utf-8').decode(u8) } catch (e) { return new TextDecoder('utf-8').decode(u8) }
  }
  async function gmailThread(id) {
    const th = await (await api(GM + '/threads/' + encodeURIComponent(id) + '?format=full')).json();
    const msgs = (th.messages || []).filter(m => !(m.labelIds || []).includes('DRAFT')).map(m => {
      const hs = (m.payload || {}).headers || [], H = n => (hs.find(h => h.name.toLowerCase() === n) || {}).value || '';
      const files = [];
      const walk = (p, out) => {   // out = { html: [], text: [] }
        if (!p) return out;
        const ph = p.headers || [], PH = n => (ph.find(h => h.name.toLowerCase() === n) || {}).value || '';
        const mt = (p.mimeType || '').toLowerCase(), cs = (PH('content-type').match(/charset=["']?([^"';\s]+)/i) || [])[1];
        const inline = /^inline/i.test(PH('content-disposition')) || !!PH('content-id');
        if (p.filename) { if (!(inline && /^image\//.test(mt))) files.push(p.filename); return out }
        if (mt === 'multipart/alternative') {   // gleiche Mail in mehreren Formen → beste nehmen (HTML vor Text)
          const subs = (p.parts || []).map(c => walk(c, { html: [], text: [] }));
          const best = subs.filter(x => x.html.length).pop() || subs.filter(x => x.text.length).pop();
          if (best) { out.html.push(...best.html); out.text.push(...best.text) }
          return out;
        }
        if (/^multipart\//.test(mt)) { (p.parts || []).forEach(c => walk(c, out)); return out }
        const b = p.body || {};
        if (b.data || b.attachmentId) {   // sehr lange Texte schickt Google separat (attachmentId)
          const v = { d: b.data, att: b.attachmentId, cs };
          if (mt === 'text/html') out.html.push(v); else if (mt === 'text/plain') out.text.push(v);
        }
        return out;
      };
      const o = walk(m.payload, { html: [], text: [] });
      return { id: m.id, from: H('from'), to: H('to'), cc: H('cc'), subj: H('subject'), at: +m.internalDate || 0, html: o.html, text: o.text, files, snip: m.snippet || '' };
    });
    const get = async (mid, L) => {
      const out = [];
      for (const v of L) {
        try { if (!v.d && v.att) v.d = (await (await api(GM + '/messages/' + mid + '/attachments/' + v.att)).json()).data; if (v.d) out.push(b64txt(v.d, v.cs)) } catch (e) { if (e.auth) throw e }
      }
      return out;
    };
    for (const m of msgs) { const h = await get(m.id, m.html); m.html = h.join('<hr>'); m.text = m.html ? '' : (await get(m.id, m.text)).join('\n\n') }
    return msgs;
  }
  async function gmailOpenRead(id) { await gmailMarkRead([id]); const h = mhMem || LS.get('mhub', null); if (h) { mhMem = h; h.accounts.forEach(a => a.live && a.mails.concat(a.news).forEach(x => { if (x.id === id) x.un = false })); LS.set('mhub', h) } }

  /* ---------- Abgleich ---------- */
  let state = 'idle', detail = '', syncing = false, again = false, tmr = null, pending = null;
  function setStatus(s, d) { state = s; detail = d || ''; try { document.body.dataset.st = s } catch (e) { } const b = document.getElementById('cld'); if (b) b.innerHTML = badge(); if (panelOpen()) LOS.panel(true) }
  function panelOpen() { const p = document.getElementById('losp'), ov = document.getElementById('ov'); return !!(p && ov && ov.classList.contains('on')) }
  function badge() {
    const t = LS.get('last', 0), hm = t ? new Date(t).toTimeString().slice(0, 5) : '';
    return ({ ok: '☁ ✓ ' + hm, sync: '☁ …', login: '☁ Verbinden', offline: '☁ Offline', err: '☁ ⚠', vault: '☁ ⚠ Vault', nocfg: '☁ Einrichten', idle: '☁' })[state] || '☁';
  }
  function apply(next) {
    const D = LOS.data;
    if (LOS.hooks && LOS.hooks.busy && LOS.hooks.busy()) { pending = next; return false }
    for (const k of Object.keys(D)) if (!(k in next)) delete D[k];
    Object.assign(D, copy(next)); LS.set('data', clean(D));
    if (LOS.hooks && LOS.hooks.render) LOS.hooks.render();
    return true;
  }
  setInterval(() => { if (pending && !(LOS.hooks && LOS.hooks.busy && LOS.hooks.busy())) { const n = pending; pending = null; apply(n) } }, 1000);

  async function sync(opts = {}) {
    if (!CFG.clientId) return setStatus('nocfg');
    if (!navigator.onLine) return setStatus('offline');
    if (!hasTok()) return setStatus('login');
    if (syncing) { again = true; return }
    syncing = true; setStatus('sync');
    try {
      const m = await ids();
      const snap = clean(LOS.data || {}), base = LS.get('base', null);
      let remote = null, rmod = LS.get('rmod', null);
      if (m.file) {
        let me; try { me = await meta(m.file) } catch (e) { if (e.status === 404) { m.file = null; LS.set('ids', m) } else throw e }
        if (me && me.trashed) { m.file = null; LS.set('ids', m) }
        if (m.file && (me.modifiedTime !== rmod || !base)) { remote = JSON.parse(await download(m.file)); rmod = me.modifiedTime }
      }
      let merged;
      if (!LOS.data) merged = remote;                                         // neues Gerät: nur holen
      else if (remote) merged = base ? merge3(base, snap, remote) : remote;    // drüben geändert: zusammenführen
      else merged = snap;
      if (!merged) { setStatus('err', 'Im Vault liegt noch keine life-os.json'); return }
      const ref = remote || base;
      if (!m.file) { const f = await mkFile(CFG.file, m.folder, J(merged, null, 1), 'application/json'); m.file = f.id; LS.set('ids', m); rmod = f.modifiedTime }
      else if (!ref || !eq(merged, ref)) { const f = await putFile(m.file, J(merged, null, 1), 'application/json'); rmod = f.modifiedTime }
      LS.set('rmod', rmod); LS.set('base', merged);
      if (!LOS.data) { LOS.data = copy(merged); LS.set('data', merged) }
      else if (!eq(merged, snap)) {
        const now = clean(LOS.data);
        apply(eq(now, snap) ? merged : merge3(snap, now, merged)); // während des Abgleichs Getipptes bleibt erhalten
        if (!eq(now, snap)) again = true;
      }
      if (LOS.started) {
        let ch = false;
        try { await flushRead() } catch (e) { }
        try { ch = (await inbox(m)) > 0 || ch } catch (e) { console.warn('Eingang', e) }
        try { ch = (await cloudInbox(m)) > 0 || ch } catch (e) { console.warn('Cloud-Eingang', e) }
        try { ch = (await cloudTicks(m)) > 0 || ch } catch (e) { console.warn('Abhaken', e) }
        try { ch = (dedupTodos() > 0) || ch } catch (e) { console.warn('Doppelte', e) }
        try { ch = (await cloudMailCheck(m)) > 0 || ch } catch (e) { console.warn('Mail-Check', e) }
        // 0.57 (11.12.2026): Kanal-Zentrale abgeschaltet – kz.json wird nicht mehr geholt.
        try { ch = (await detPull(m)) || ch } catch (e) { console.warn('Claude-Details', e) }
        try { ch = (await zettelPull(m)) > 0 || ch } catch (e) { console.warn('Tageszettel', e) }
        // Abos/Kündigungen erst NACH dem Zusammenführen eintragen (frischer Stand → keine doppelten Einträge von zwei Geräten)
        try { if (!pending && LOS.hooks && LOS.hooks.mcAuto && !(LOS.hooks.busy && LOS.hooks.busy())) ch = (LOS.hooks.mcAuto() > 0) || ch } catch (e) { console.warn('Mail-Check Automatik', e) }
        try { ch = (await pullMails(opts.mails)) || ch } catch (e) { console.warn('Gmail', e) }
        if (ch) { LS.set('data', clean(LOS.data)); if (LOS.hooks && LOS.hooks.render && !(LOS.hooks.busy && LOS.hooks.busy())) LOS.hooks.render(); again = true }
        try { await writeNotes(m) } catch (e) { console.warn('Notizen', e) }
      }
      LS.set('last', Date.now()); setStatus('ok');
      if (document.getElementById('ztold') && LOS.hooks && LOS.hooks.render && !(LOS.hooks.busy && LOS.hooks.busy())) LOS.hooks.render();   // 0.62: „nicht verbunden“-Karte wegräumen
    } catch (e) {
      if (e.auth) setStatus('login');
      else if (e.code === 'VAULT_MISSING' || e.code === 'VAULT_BACKUP') { LS.del('ids'); setStatus('vault', e.code) }
      else setStatus(navigator.onLine ? 'err' : 'offline', e.message || String(e));
    } finally {
      syncing = false;
      if (again) { again = false; clearTimeout(tmr); tmr = setTimeout(() => sync(), 1500) }
    }
  }
  function changed() {
    if (LOS.data) LS.set('data', clean(LOS.data));
    clearTimeout(tmr); tmr = setTimeout(() => sync(), 2500);
    if (state === 'ok') setStatus('ok');
  }

  /* ---------- Panel (☁) ---------- */
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e });
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  function panel(refresh) {
    const H = LOS.hooks; if (!H || !H.sheet) return;
    if (refresh && !panelOpen()) return; // nur auffrischen, wenn das Fenster gerade offen ist – sonst nie von selbst öffnen
    const t = LS.get('last', 0), when = t ? new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'noch nie';
    const txt = ({
      ok: 'Verbunden mit deinem Vault in Google Drive.',
      sync: 'Gleiche gerade mit dem Vault ab …',
      login: 'Nicht verbunden. Tipp auf „Mit Google verbinden“ – deine Eingaben bleiben solange sicher auf dem Gerät und werden danach übertragen.',
      offline: 'Offline. Alles wird auf dem Gerät gespeichert und beim nächsten Netz automatisch übertragen.',
      err: 'Fehler beim Abgleich: ' + detail,
      vault: detail === 'VAULT_BACKUP' ? 'Der Kevin-Vault liegt noch unter „Computer“ (Backup) – dort darf die App nicht schreiben. Bitte den Vault nach „Meine Ablage“ verschieben.' : 'Kein Ordner „Kevin-Vault“ in deiner Google-Drive-Ablage gefunden.',
      nocfg: 'Die App ist noch nicht mit Google eingerichtet (Client-ID fehlt in config.js).',
      idle: ''
    })[state] || '';
    H.sheet(`<div id="losp"><div class="row"><b style="font-size:calc(18px*var(--fs,1))">☁ Vault &amp; App</b><button class="x" id="lcl">✕</button></div>
      <p style="margin:6px 0 12px;color:var(--mu);font-size:calc(13.5px*var(--fs,1));line-height:1.5">${txt}</p>
      <div style="font-family:var(--mono);font-size:calc(11.5px*var(--fs,1));color:var(--mu);margin-bottom:12px">Letzter Abgleich: ${when}<br>Ablage: Meine Ablage › ${CFG.vault} › ${CFG.folder}</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        ${hasTok() ? `<button class="btn" id="lsy">↻ Jetzt abgleichen</button><button class="btn g" id="lml">✉ Mails holen</button>` : `<button class="btn" id="lli">Mit Google verbinden</button>`}
        ${installEvt && !standalone ? `<button class="btn g" id="lin">⬇ App installieren</button>` : ''}
        ${hasTok() ? `<button class="btn g" id="llo" style="margin-left:auto">Abmelden</button>` : ''}
      </div>
      ${!standalone && isIOS ? `<p style="margin-top:12px;font-size:calc(12.5px*var(--fs,1));color:var(--mu)">Aufs iPhone holen: in Safari unten auf <b>Teilen</b> → <b>Zum Home-Bildschirm</b>.</p>` : ''}
      ${!standalone && !isIOS && !installEvt ? `<p style="margin-top:12px;font-size:calc(12.5px*var(--fs,1));color:var(--mu)">Installieren: im Browser-Menü (⋮) auf <b>App installieren</b> bzw. <b>Zum Startbildschirm hinzufügen</b>.</p>` : ''}
      <p style="margin-top:12px;font-size:calc(12px*var(--fs,1));color:var(--mu)">Alles, was du hier einträgst, landet automatisch im Vault: <code>life-os.json</code> (Daten) plus lesbare Notizen für Obsidian. Was du in Obsidian unter <b>Life OS › Eingang</b> schreibst, holt die App ab.</p></div>`);
    const on = (id, f) => { const e = document.getElementById(id); if (e) e.onclick = f };
    on('lcl', H.close);
    on('lli', async () => { try { await login(); await sync({ mails: true }); panel(true) } catch (e) { setStatus('login'); alert(e.message) } });
    on('lsy', () => sync({ mails: true }));
    on('lml', () => sync({ mails: true }));
    on('lin', async () => { installEvt.prompt(); await installEvt.userChoice; installEvt = null; panel(true) });
    on('llo', () => { logout(); panel(true) });
  }

  /* ---------- Start ---------- */
  window.addEventListener('online', () => sync());
  window.addEventListener('offline', () => setStatus('offline'));
  let day = new Date().toDateString();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (new Date().toDateString() !== day) { location.reload(); return }
    sync();
  });
  setInterval(() => { if (document.visibilityState === 'visible') sync() }, 90000);

  window.LOS = {
    cfg: CFG, data: LS.get('data', null), hooks: null, started: false,
    changed, sync, login, trySilent, logout, badge, panel, gmailMarkRead, queueRead, setStatus,
    mailHub, gmailThread, mailTexts, mailCache: () => { if (!mhMem) { const h = LS.get('mhub', null); if (h && h.ver === 3) mhMem = h } return mhMem }, gmailOpenRead, _parseMailNote: parseMailNote,
    _merge3: merge3, _eq: eq, hasTok, kzFile, kz: () => kzData, detApply, zettelApply
  };
})();
