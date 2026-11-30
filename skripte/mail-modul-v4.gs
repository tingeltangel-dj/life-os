/**
 * 📬 Kevins Mail-Modul (Weg B) – Version 4, 30.11.2026
 *
 * Neu in Version 4: „Mail-Texte – <adresse>.json“ mit dem ganzen Text der Mails der letzten 30 Tage,
 * damit Kevin sie im Life OS komplett lesen kann (Sicherheitsmails mit Codes ausgenommen).
 *
 * Neu in Version 3: zusätzlich ein Mail-Archiv der letzten 180 Tage (bis 1000 Unterhaltungen) für den
 *   Mails-Reiter im Life OS, gesendete Mails fliegen raus, mehr Sicherheitscodes werden geschwärzt,
 *   „öffnen“-Links gehen am Handy im richtigen Konto auf.
 * Neu in Version 2: Codes auch im Betreff geschwärzt, Werbung landet zuverlässig bei den Newslettern.
 *
 * Läuft in JEDER zusätzlichen Gmail (nicht in der Tingeltangel-Gmail, die ist schon direkt verbunden).
 * Alle 2 Stunden:
 *   1. Neue Mails ohne eigenes Label bekommen ein passendes Label (nichts wird gelöscht oder archiviert).
 *   2. Die Mails der letzten 14 Tage landen als Notiz „Mail-Eingang – <adresse>.md“
 *      im Vault-Ordner „Mail-Eingang“ (Google Drive von tingeltangel.nchtl@gmail.com).
 *   3. Mögliche Termine und Fristen stehen oben in der Notiz, damit Claude sie ins Life OS trägt.
 *   4. „Mail-Archiv – <adresse>.json“ (180 Tage) für den Mails-Reiter im Life OS – baut sich in Etappen auf,
 *      danach nur noch alle 6 Stunden neu.
 *   5. „Mail-Texte – <adresse>.json“ (ganzer Text, 30 Tage) zum Lesen im Life OS.
 *
 * Einrichten (einmal pro Konto):
 *   - Oben die Funktion „einrichten“ auswählen und auf „Ausführen“ klicken, dann Zugriff erlauben.
 * Ausschalten:
 *   - Funktion „ausschalten“ ausführen.
 */

// Vault-Ordner „Mail-Eingang“ (muss für dieses Konto als „Bearbeiter“ freigegeben sein)
const ZIEL_ORDNER_ID = '12sgLUxVEOrwyJDKtgB1PRv8n_bUhM4R_';
const TAGE_BEHALTEN = 14;   // so weit zurück stehen Mails in der Notiz
const MAX_THREADS = 100;    // höchstens so viele Unterhaltungen pro Durchlauf
const ZEITZONE = 'Europe/Berlin';
const ARCHIV_TAGE = 180;      // so weit zurück reicht das Archiv für den Mails-Reiter im Life OS
const ARCHIV_MAX = 1000;      // höchstens so viele Unterhaltungen im Archiv
const ARCHIV_TEXT_TAGE = 60;  // nur für Mails bis 60 Tage auch Vorschautext + Labels (schont das Google-Limit)
const ARCHIV_ALLE_STUNDEN = 6; // Archiv nur alle 6 Stunden neu (wenn es komplett ist)
const TEXT_TAGE = 30;          // für Mails bis 30 Tage steht der ganze Text in „Mail-Texte – <adresse>.json“
const TEXT_MAX = 300;          // höchstens so viele Unterhaltungen mit ganzem Text
const TEXT_ZEICHEN = 8000;     // höchstens so viele Zeichen pro Nachricht
const TEXT_ZEICHEN_WERBUNG = 2000; // bei Werbung/Newslettern weniger
const TEXT_MAX_BYTES = 8000000; // Datei bleibt unter 8 MB (Google erlaubt 10)
const TEXT_VERSION = 2;         // ändert sich, wenn der Sicherheitsfilter strenger wird → alles wird neu geholt
// Mails mit Codes/Anmelde-Links (breiter als die Sortier-Regel, damit nichts Geheimes in die Datei kommt)
const SICHER_TEXT = /\bcode\b|-code\b|codes?\s*(lautet|für|is|:)|dein [^ ]+code|ihr [^ ]+code|one.?time|einmal|\botp\b|\bpin\b|passwor|kennwort|verif|bestätigungslink|confirm your|login.?link|log.?in.?link|anmeldelink|neue anmeldung|sign.?in|magic link|access code|zugangscode|guard|2fa|zwei.?faktor|two.?factor|new device|neues gerät|security|sicherheit|accounts\.google\.com/i;
const TEXT_NACHRICHTEN = 3;    // die letzten 3 Nachrichten einer Unterhaltung
const LAUF_MAX_MIN = 4.5;      // ganzer Lauf höchstens so viele Minuten (Google erlaubt 6), Archiv-Rest beim nächsten Lauf
let LAUF_START = Date.now();

// Sortier-Regeln: die erste passende Regel gewinnt. Gleiche Labels wie in der Tingeltangel-Gmail.
const SICHERHEIT_LABEL = '🔐 Konten & Sicherheit';
const REGELN = [
  { label: SICHERHEIT_LABEL, muster: /sicherheitswarnung|security alert|neue anmeldung|new sign.?in|passwort|password|bestätigungscode|verification code|verifizier|zwei.?faktor|2fa|(login|anmelde|einmal|sicherheits|security|bestätigungs)[- ]?code|is your .{0,40}code|passcode|\botp\b|magic link|anmeldelink|sign.?in link/i },
  { label: '🧾 Steuer', muster: /finanzamt|steuer|elster|umsatzsteuer|steuerbescheid/i },
  { label: '🎛️ Plugins & Käufe', muster: /bestellbestätigung|deine bestellung|ihre bestellung|order confirmation|your order|receipt|quittung|kaufbeleg|lizenz|license key|plugin|serial number/i },
  { label: '💿 Label & Releases', muster: /\brelease\b|\blabel\b|mastering|premiere|distrokid|bandcamp|beatport|compilation|\bpromo\b|demo/i },
  { label: '🎤 Auftritte & Rechnungen', muster: /booking|\bgig\b|auftritt|line.?up|festival|gage|\brechnung\b|invoice|veranstalt|timetable|set.?time/i },
  { label: '🎓 Mentoring & Lernen', muster: /mentoring|masterclass|kurs|course|webinar|tutorial/i },
];
const NEWSLETTER_LABEL = '📰 Newsletter';
// Echte Vorgänge (Käufe, Rechnungen, Tickets …) bleiben bei den Mails, auch wenn sie einen Abmelde-Link haben
const VORGANG_MUSTER = /bestellung|bestellbestätigung|order|rechnung|invoice|receipt|beleg|quittung|zahlung|payment|ticket|lizenz|license|serial|versand|lieferung|shipped|kündigung|vertrag|termin|einladung|invitation/i;

// Hinweise auf Termine und Fristen
const MONATE = 'januar|februar|märz|maerz|april|mai|juni|juli|august|september|oktober|november|dezember';
const DATUM_MUSTER = new RegExp(
  '\\b\\d{1,2}\\.\\d{1,2}\\.(?:\\d{2,4})?(?!\\d)' +                 // 12.12. oder 12.12.2026
  '|\\b\\d{1,2}\\.\\s?(?:' + MONATE + ')(?:\\s\\d{4})?' +          // 12. Dezember (2026)
  '|\\b\\d{4}-\\d{2}-\\d{2}\\b',                                    // 2026-12-12
  'gi');
const FRIST_MUSTER = /frist|deadline|fällig|spätestens|bis zum|termin|einladung|invitation|anmeldeschluss|läuft ab|expires/i;

// ---------------------------------------------------------------------------

function einrichten() {
  ausschalten();
  ScriptApp.newTrigger('abgleichen').timeBased().everyHours(2).create();
  abgleichen();
  Logger.log('✅ Fertig eingerichtet. Läuft ab jetzt alle 2 Stunden von allein.');
}

function ausschalten() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'abgleichen') ScriptApp.deleteTrigger(t);
  });
}

function abgleichen() {
  LAUF_START = Date.now();
  const adresse = Session.getEffectiveUser().getEmail() || 'unbekannt';
  const ordner = DriveApp.getFolderById(ZIEL_ORDNER_ID);
  const labelCache = {};

  const threads = GmailApp.search('newer_than:' + TAGE_BEHALTEN + 'd -in:spam -in:trash -in:chats -in:sent', 0, MAX_THREADS);
  const grenze = new Date(Date.now() - TAGE_BEHALTEN * 24 * 3600 * 1000);

  const mails = [];
  const newsletter = [];
  const termine = [];

  threads.forEach(function (thread) {
    if (thread.getLastMessageDate() < grenze) return;
    const nachrichten = thread.getMessages().filter(function (m) { return !m.isDraft(); });
    if (nachrichten.length === 0) return;
    const letzte = nachrichten[nachrichten.length - 1];

    const betreff = schwaerzen(thread.getFirstMessageSubject() || '(kein Betreff)');
    const absender = letzte.getFrom();
    let text = kurz(letzte.getPlainBody(), 400);

    const regelLabel = regelFuer(betreff + ' ' + absender + ' ' + text);
    // Newsletter = hat Abmelde-Link und ist kein echter Vorgang (Kauf, Rechnung, Ticket …) und keine Sicherheitsmail
    const istNewsletter = regelLabel !== SICHERHEIT_LABEL && !!letzte.getHeader('List-Unsubscribe') && !VORGANG_MUSTER.test(betreff);
    // Sicherheitsmails: keinen Text in die Notiz (Codes, Anmelde-Links)
    if (regelLabel === SICHERHEIT_LABEL) text = '';

    // 1. Sortieren – nur Unterhaltungen, die noch kein eigenes Label haben
    let label = '';
    const vorhandene = thread.getLabels();
    const eigeneLabels = REGELN.map(function (r) { return r.label; });
    const nurEigene = vorhandene.length > 0 && vorhandene.every(function (l) { return eigeneLabels.indexOf(l.getName()) >= 0; });
    if (vorhandene.length === 0) {
      label = istNewsletter ? NEWSLETTER_LABEL : regelLabel;
      if (label) thread.addLabel(holeLabel(label, labelCache));
    } else if (istNewsletter && nurEigene) {
      // Werbung, die Version 1 falsch einsortiert hat, wandert zu den Newslettern
      vorhandene.forEach(function (l) { thread.removeLabel(l); });
      thread.addLabel(holeLabel(NEWSLETTER_LABEL, labelCache));
      label = NEWSLETTER_LABEL;
    } else {
      label = vorhandene.map(function (l) { return l.getName(); }).join(', ');
    }

    const eintrag = {
      datum: letzte.getDate(),
      absender: absender,
      betreff: betreff,
      text: text,
      label: label,
      ungelesen: thread.isUnread(),
      link: mailLink(adresse, thread),
    };

    if (istNewsletter) {
      newsletter.push(eintrag);
      return;
    }
    mails.push(eintrag);

    // 3. Termine und Fristen finden
    const suchtext = betreff + ' ' + text;
    const daten = (suchtext.match(DATUM_MUSTER) || []).filter(eindeutig);
    if (daten.length > 0 || FRIST_MUSTER.test(suchtext)) {
      termine.push({ eintrag: eintrag, daten: daten });
    }
  });

  mails.sort(neuesteZuerst);
  newsletter.sort(neuesteZuerst);
  termine.sort(function (a, b) { return b.eintrag.datum - a.eintrag.datum; });

  // 2. Notiz schreiben
  const jetzt = Utilities.formatDate(new Date(), ZEITZONE, 'dd.MM.yyyy HH:mm');
  const zeilen = [];
  zeilen.push('---');
  zeilen.push('tags: [mail, eingang]');
  zeilen.push('konto: ' + adresse);
  zeilen.push('aktualisiert: ' + jetzt);
  zeilen.push('---');
  zeilen.push('# 📬 Mail-Eingang – ' + adresse);
  zeilen.push('');
  zeilen.push('> Automatisch vom Mail-Modul (Google-Skript), alle 2 Stunden neu. Nicht von Hand bearbeiten – wird überschrieben.');
  zeilen.push('> Stand: ' + jetzt + ' · ' + mails.length + ' Mails · ' + newsletter.length + ' Newsletter · letzte ' + TAGE_BEHALTEN + ' Tage');
  if (threads.length === MAX_THREADS) {
    zeilen.push('> ⚠️ Mehr als ' + MAX_THREADS + ' Unterhaltungen – ältere Mails fehlen in dieser Notiz.');
  }
  zeilen.push('');

  zeilen.push('## ⏰ Mögliche Termine & Fristen');
  if (termine.length === 0) zeilen.push('- (keine gefunden)');
  termine.forEach(function (t) {
    const e = t.eintrag;
    zeilen.push('- ' + (t.daten.length ? '**' + t.daten.join(', ') + '** – ' : '') +
      sauber(e.betreff) + ' (von ' + sauber(e.absender) + ', ' + zeit(e.datum) + ') · [öffnen](' + e.link + ')');
  });
  zeilen.push('');

  zeilen.push('## 📥 Mails (ohne Newsletter)');
  if (mails.length === 0) zeilen.push('- (keine)');
  mails.forEach(function (e) {
    zeilen.push('### ' + (e.ungelesen ? '🔵 ' : '') + zeit(e.datum) + ' · ' + sauber(e.absender));
    zeilen.push('**' + sauber(e.betreff) + '**' + (e.label ? ' · ' + e.label : '') + ' · [öffnen](' + e.link + ')');
    if (e.text) zeilen.push('> ' + sauber(e.text));
    zeilen.push('');
  });

  zeilen.push('## 📰 Newsletter (nur Betreff)');
  if (newsletter.length === 0) zeilen.push('- (keine)');
  newsletter.forEach(function (e) {
    zeilen.push('- ' + (e.ungelesen ? '🔵 ' : '') + zeit(e.datum) + ' · ' + sauber(e.absender) + ' – ' + sauber(e.betreff));
  });
  zeilen.push('');

  const name = 'Mail-Eingang – ' + adresse + '.md';
  const inhalt = zeilen.join('\n');
  let datei = null;
  const treffer = ordner.getFilesByName(name);
  while (treffer.hasNext()) {
    const f = treffer.next();
    if (!f.isTrashed()) { datei = f; break; }
  }
  if (datei) {
    datei.setContent(inhalt);
  } else {
    ordner.createFile(name, inhalt, 'text/markdown');
  }
  Logger.log('📬 ' + mails.length + ' Mails, ' + termine.length + ' mögliche Termine → ' + name);

  // 4. Archiv für den Mails-Reiter (Fehler hier stören die Notiz oben nicht)
  try { archivieren(adresse, ordner); } catch (e) { Logger.log('⚠️ Archiv: ' + e); }
  // 5. Ganzer Text zum Lesen im Life OS
  try { texteSichern(adresse, ordner); } catch (e) { Logger.log('⚠️ Mail-Texte: ' + e); }
}

// --- Archiv: „Mail-Archiv – <adresse>.json“ (nur für die Life-OS-App, Claude liest es nicht) ---

function archivieren(adresse, ordner) {
  // Arbeitet nur, bis der Lauf LAUF_MAX_MIN Minuten alt ist (Google erlaubt 6), und macht beim nächsten Lauf weiter.
  const zuLang = function () { return Date.now() - LAUF_START > LAUF_MAX_MIN * 60 * 1000; };
  const name = 'Mail-Archiv – ' + adresse + '.json';
  const treffer = ordner.getFilesByName(name);
  let datei = null;
  while (treffer.hasNext()) { const f = treffer.next(); if (!f.isTrashed()) { datei = f; break; } }
  let alt = { mails: [], fertig: false };
  if (datei) { try { alt = JSON.parse(datei.getBlob().getDataAsString()) || { mails: [], fertig: false }; } catch (e) { alt = { mails: [], fertig: false }; } }
  // Ist das Archiv komplett und jünger als 6 Stunden: nichts zu tun (braucht keine zusätzliche Google-Erlaubnis)
  if (datei && alt.fertig && Date.now() - datei.getLastUpdated().getTime() < ARCHIV_ALLE_STUNDEN * 3600 * 1000 - 5 * 60 * 1000) return;

  const bekannt = {};
  (alt.mails || []).forEach(function (e) { if (e.id) bekannt[e.id] = e; });
  const threads = sucheAlle('newer_than:' + ARCHIV_TAGE + 'd -in:spam -in:trash -in:chats -in:sent', ARCHIV_MAX);
  const textGrenze = new Date(Date.now() - ARCHIV_TEXT_TAGE * 24 * 3600 * 1000);
  // Gelesen/ungelesen und Werbung mit je einer Suche statt jede Mail einzeln zu fragen
  const ungelesen = {};
  sucheAlle('is:unread newer_than:' + ARCHIV_TAGE + 'd -in:spam -in:trash', ARCHIV_MAX).forEach(function (t) { ungelesen[t.getId()] = true; });
  const werbung = {};
  sucheAlle('newer_than:' + ARCHIV_TAGE + 'd category:(promotions OR social OR forums)', ARCHIV_MAX)
    .forEach(function (t) { werbung[t.getId()] = true; });

  // Neu holen: alles, was noch nicht im Archiv ist, und Unterhaltungen mit neuen Antworten (nur bei den 50 neuesten prüfen)
  const neuHolen = threads.filter(function (t, i) {
    const e = bekannt[t.getId()];
    return !e || (i < 50 && new Date(e.d) < t.getLastMessageDate());
  });
  let fertig = true;
  for (let i = 0; i < neuHolen.length && fertig; i += 25) {
    if (zuLang()) { fertig = false; break; }
    const teil = neuHolen.slice(i, i + 25);
    const alleNachrichten = GmailApp.getMessagesForThreads(teil);
    for (let k = 0; k < teil.length; k++) {
      if (zuLang()) { fertig = false; break; }
      const thread = teil[k];
      const nachrichten = alleNachrichten[k].filter(function (m) { return !m.isDraft(); });
      if (nachrichten.length === 0) continue;
      const letzte = nachrichten[nachrichten.length - 1];
      const betreff = schwaerzen(nachrichten[0].getSubject() || '(kein Betreff)');
      const absender = letzte.getFrom();
      const jung = letzte.getDate() > textGrenze;
      const text = jung ? kurz(letzte.getPlainBody(), 400) : '';
      const sicher = regelFuer(betreff + ' ' + absender + ' ' + text) === SICHERHEIT_LABEL;
      bekannt[thread.getId()] = {
        id: thread.getId(),
        d: letzte.getDate().toISOString(),
        from: absender,
        t: betreff,
        txt: sicher ? '' : text.slice(0, 220),
        lab: jung ? thread.getLabels().map(function (l) { return l.getName(); }).join(', ') : '',
        un: false,
        nl: false,
        link: mailLink(adresse, thread)
      };
    }
  }
  // Liste in der Reihenfolge der Suche (neueste zuerst), Status immer frisch
  const liste = [];
  threads.forEach(function (t) {
    const e = bekannt[t.getId()];
    if (!e) return;
    e.un = !!ungelesen[e.id];
    e.nl = !!werbung[e.id];
    liste.push(e);
  });
  const inhalt = JSON.stringify({ konto: adresse, stand: new Date().toISOString(), tage: ARCHIV_TAGE, voll: threads.length === ARCHIV_MAX, fertig: fertig, mails: liste });
  if (datei) datei.setContent(inhalt); else ordner.createFile(name, inhalt, 'application/json');
  Logger.log('🗄️ Archiv: ' + liste.length + ' von ' + threads.length + ' Unterhaltungen' + (fertig ? ' (komplett)' : ' – Rest folgt beim nächsten Lauf') + ' → ' + name);
}

// --- Mail-Texte: „Mail-Texte – <adresse>.json“ (nur für die Life-OS-App zum Lesen, Claude liest es nicht) ---

function texteSichern(adresse, ordner) {
  // nur starten, wenn noch mindestens 1 Minute vom Lauf übrig ist
  if (Date.now() - LAUF_START > (LAUF_MAX_MIN - 1) * 60 * 1000) return;
  const zuLang = function () { return Date.now() - LAUF_START > LAUF_MAX_MIN * 60 * 1000; };
  const name = 'Mail-Texte – ' + adresse + '.json';
  const treffer = ordner.getFilesByName(name);
  let datei = null;
  while (treffer.hasNext()) { const f = treffer.next(); if (!f.isTrashed()) { datei = f; break; } }
  let alt = {};
  if (datei) { try { alt = JSON.parse(datei.getBlob().getDataAsString()) || {}; } catch (e) { alt = {}; } }
  // Einträge einer älteren Datei-Version (anderer Sicherheitsfilter) werden neu geholt
  const altTexte = (alt.v === TEXT_VERSION && alt.texte) || {};
  const threads = sucheAlle('newer_than:' + TEXT_TAGE + 'd -in:spam -in:trash -in:chats -in:sent', TEXT_MAX);
  const werbung = {};
  sucheAlle('newer_than:' + TEXT_TAGE + 'd category:(promotions OR social OR forums)', TEXT_MAX).forEach(function (t) { werbung[t.getId()] = true; });
  const texte = {};
  const neu = [];
  threads.forEach(function (t) {
    const e = altTexte[t.getId()];
    if (e && e.h === t.getLastMessageDate().toISOString()) texte[t.getId()] = e; else neu.push(t);
  });
  let fertig = true;
  for (let i = 0; i < neu.length; i += 20) {
    if (zuLang()) { fertig = false; break; }
    const teil = neu.slice(i, i + 20);
    const alleNachrichten = GmailApp.getMessagesForThreads(teil);
    for (let k = 0; k < teil.length; k++) {
      if (zuLang()) { fertig = false; break; }
      const nachrichten = alleNachrichten[k].filter(function (m) { return !m.isDraft(); });
      if (nachrichten.length === 0) continue;
      const id = teil[k].getId();
      const betreff = nachrichten[0].getSubject() || '';
      // Werbung/Newsletter kürzer, damit die Datei klein bleibt
      const max = (werbung[id] || !!nachrichten[nachrichten.length - 1].getHeader('List-Unsubscribe')) ? TEXT_ZEICHEN_WERBUNG : TEXT_ZEICHEN;
      const eintrag = { h: teil[k].getLastMessageDate().toISOString(), n: [] };
      let pruef = betreff;
      nachrichten.slice(-TEXT_NACHRICHTEN).forEach(function (m) {
        const txt = ganzerText(m.getPlainBody(), max);
        pruef += ' ' + m.getFrom() + ' ' + txt;
        eintrag.n.push({ from: m.getFrom(), d: m.getDate().toISOString(), txt: txt });
      });
      // Sicherheitsmails (Codes, Anmelde-Links) kommen nicht in die Datei – die öffnet Kevin in Gmail
      if (SICHER_TEXT.test(pruef) || regelFuer(pruef) === SICHERHEIT_LABEL) { texte[id] = { h: eintrag.h, n: [], sicher: true }; continue; }
      texte[id] = eintrag;
    }
  }
  // Noch nicht neu geholte Einträge (Zeit war um) bleiben vorerst in der alten Form erhalten
  threads.forEach(function (t) { if (!texte[t.getId()] && altTexte[t.getId()]) texte[t.getId()] = altTexte[t.getId()]; });
  // Größe begrenzen (Google erlaubt höchstens 10 MB pro Datei): älteste Unterhaltungen fliegen zuerst raus
  const reihenfolge = threads.map(function (t) { return t.getId(); }).filter(function (id) { return texte[id]; });
  let inhalt = '';
  while (true) {
    inhalt = JSON.stringify({ v: TEXT_VERSION, konto: adresse, stand: new Date().toISOString(), tage: TEXT_TAGE, fertig: fertig, texte: texte });
    if (Utilities.newBlob(inhalt).getBytes().length < TEXT_MAX_BYTES || !reihenfolge.length) break;
    const weg = reihenfolge.splice(Math.max(0, reihenfolge.length - 20), 20);
    weg.forEach(function (id) { delete texte[id]; });
    fertig = false;
  }
  // Nichts geändert → Datei nicht neu schreiben (spart dem Life OS das erneute Herunterladen)
  if (datei && alt.v === TEXT_VERSION && JSON.stringify(alt.texte) === JSON.stringify(texte) && alt.fertig === fertig) {
    Logger.log('📖 Mail-Texte: unverändert (' + Object.keys(texte).length + ' Unterhaltungen)');
    return;
  }
  if (datei) datei.setContent(inhalt); else ordner.createFile(name, inhalt, 'application/json');
  Logger.log('📖 Mail-Texte: ' + Object.keys(texte).length + ' von ' + threads.length + ' Unterhaltungen' + (fertig ? '' : ' – Rest folgt beim nächsten Lauf') + ' → ' + name);
}

function ganzerText(text, max) {
  // ohne zitierte ältere Nachrichten (nur echte Zitat-Kopfzeilen bzw. mehrere „>“-Zeilen am Stück), Länge begrenzt
  const ohneZitat = String(text || '').split(/\r?\n(?:Am [^\n]{5,120}schrieb[^\n]*:[ \t]*\r?\n|On [^\n]{5,120}wrote:[ \t]*\r?\n|>[^\n]*\r?\n>)/)[0];
  const t = ohneZitat.replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return t.length > max ? Array.from(t).slice(0, max).join('') + ' …' : t;
}

// --- Helfer ----------------------------------------------------------------

// Gmail liefert höchstens 500 Treffer auf einmal – darum seitenweise holen
function sucheAlle(abfrage, grenze) {
  let alle = [];
  for (let start = 0; start < grenze; start += 500) {
    const teil = GmailApp.search(abfrage, start, Math.min(500, grenze - start));
    alle = alle.concat(teil);
    if (teil.length < Math.min(500, grenze - start)) break;
  }
  return alle;
}

// Link, der am Handy im richtigen Konto aufgeht (getPermalink öffnet sonst immer das erste Konto)
function mailLink(adresse, thread) {
  return 'https://mail.google.com/mail/u/?authuser=' + encodeURIComponent(adresse) + '#all/' + thread.getId();
}

function regelFuer(text) {
  for (let i = 0; i < REGELN.length; i++) {
    if (REGELN[i].muster.test(text)) return REGELN[i].label;
  }
  return '';
}

function holeLabel(name, cache) {
  if (!cache[name]) cache[name] = GmailApp.getUserLabelByName(name) || GmailApp.createLabel(name);
  return cache[name];
}

function schwaerzen(text) {
  // Codes unkenntlich (auch „482 913“ / „482-913“), Jahreszahlen bleiben
  return String(text || '').replace(/\b\d{3}[ -]\d{3}\b/g, '••••').replace(/\b\d{4,8}\b(?![.,]\d)/g, function (z) {
    return /^(19|20)\d\d$/.test(z) ? z : '••••';
  });
}

function kurz(text, laenge) {
  const ohneZitat = (text || '').split(/\n(?:>|Am .{5,80} schrieb|On .{5,80} wrote)/)[0];
  const flach = schwaerzen(ohneZitat
    .replace(/https?:\/\/\S+/g, '[Link]'))         // keine Links (Anmelde-/Reset-Links)
    .replace(/\s+/g, ' ').trim();
  return flach.length > laenge ? flach.slice(0, laenge) + ' …' : flach;
}

function sauber(text) {
  // verhindert, dass Mail-Text die Markdown-Struktur der Notiz zerschießt
  return String(text || '').replace(/[\r\n]+/g, ' ').replace(/^#+/, '').replace(/\[\[|\]\]/g, '').trim();
}

function zeit(datum) {
  return Utilities.formatDate(datum, ZEITZONE, 'dd.MM. HH:mm');
}

function neuesteZuerst(a, b) { return b.datum - a.datum; }

function eindeutig(wert, index, liste) { return liste.indexOf(wert) === index; }