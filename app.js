
const D=window.LOS.data;
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const AR=id=>D.areas.find(a=>a.id==id)||D.areas[0];
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const TODAY=new Date();TODAY.setHours(0,0,0,0);const T0=iso(TODAY);
const P=s=>{const[a,b,c]=s.split('-');return new Date(+a,b-1,+c)};
const days=s=>Math.round((P(s)-TODAY)/864e5);
const WD=['So','Mo','Di','Mi','Do','Fr','Sa'],MO=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
const WDL=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'],MOL=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const fd=s=>{const d=P(s);return WD[d.getDay()]+' '+pad(d.getDate())+'.'+pad(d.getMonth()+1)+'.'};
const monday=d=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const WK=iso(monday(TODAY));
function shift(s){const ex=D.shifts.exc[s];const d=P(s),wd=d.getDay();if(ex)return ex;
 if(D.events.some(e=>/^\s*urlaub/i.test(e.t)&&evOn(e,s)))return 'urlaub';   // 0.61: Urlaub, der nur als Termin eingetragen ist, zählt auch (stand am 23.12. trotz Urlaub als Spätschicht da)
 if(wd==0||wd==6)return 'frei';
 const w=Math.round((monday(d)-P(D.shifts.base))/(7*864e5));return(Math.abs(w)%2==0)?D.shifts.baseType:(D.shifts.baseType=='früh'?'spät':'früh')}
const SH={früh:['Frühschicht','fr','6:00–14:30'],spät:['Spätschicht','sp','ab 13 Uhr, ~23 Uhr zu Hause'],urlaub:['Urlaub','ur','frei'],frei:['Wochenende','ur','frei'],tag:['Tagschicht','fr','9–17 Uhr']};
const PG={läuft:['▶ Läuft','LÄUFT',['läuft']],queue:['⏳ Warteschlange','WARTESCHLANGE',['bald','idee']],steht:['⏸ Steht gerade','STEHT GERADE',['pause']],fertig:['✓ Fertig','FERTIG',['fertig']]};
const SEC2A={musik:'musik',studio:'lernen',social:'musik',karriere:'musik',ki:'projekte',leben:'ich',labor:'labor'};
const PA=p=>p.a||SEC2A[p.sec]||'projekte';
const RATE=[[1,'😞','Gar nicht'],[2,'😕','Eher nicht'],[3,'😐','Geht so'],[4,'🙂','Zufrieden'],[5,'🤩','Richtig gut']];
const remo=n=>(RATE.find(r=>r[0]==n)||[0,'·'])[1];
const rated=aid=>(D.projects||[]).filter(p=>p.st=='fertig'&&p.rate&&PA(p)==aid);
function areaRecalc(aid){const R=rated(aid),a=D.areas.find(x=>x.id==aid);if(a&&R.length)a.s=Math.round(R.reduce((s,p)=>s+p.rate,0)/R.length*2)}
const PGC=(k,t)=>({läuft:t.ok,steht:t.mu,queue:t.amb,fertig:t.cy})[k];
const PJ=k=>{const O={bald:0,idee:1};return (D.projects||[]).filter(p=>PG[k][2].includes(p.st)).sort((a,b)=>k=='fertig'?(b.done||'').localeCompare(a.done||''):(O[a.st]??0)-(O[b.st]??0))};
const REP={monat:['monatlich',1],woche:['wöchentlich',0]};
const nextDate=r=>{const d=new Date(TODAY);if(r=='woche')d.setDate(d.getDate()+7);else d.setMonth(d.getMonth()+1);return iso(d)};
const sleeping=t=>t.rep&&t.d&&days(t.d)>3;
function tick(t){if(t.rep&&!t.done){t.d=nextDate(t.rep);t.last=T0;return true}t.done=!t.done;if(t.done)t.at=T0;return false}
const open=()=>D.todos.filter(t=>!t.done&&!sleeping(t));
const score=()=>Math.round(D.areas.reduce((s,a)=>s+a.s,0)/D.areas.length*10);
let view='start',route=[];   // „#programme/kz/freigabe“ → view 'programme', route ['kz','freigabe']
function setView(h){const p=String(h||'start').split('/');view=p[0]||'start';route=p.slice(1);if(view=='programme'){view='start';route=[]}}   // 0.57: Programme/Kanal-Zentrale gibt es nicht mehr
setView((location.hash||'#start').slice(1));

/* ---------- Finanzen ---------- */
const CATS={"Wohnen":"#7aa7ff","Musik":"#b98cff","Mobilität":"#5ef2c9","Abos":"#ffb36b","Handy & Internet":"#4fd1e8","Lebensmittel":"#ffe36b","Versicherungen":"#ff8fb0","Sonstiges":"#a59cc4"};
const eur=n=>(n||0).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
const curM=new Date().getFullYear()*12+new Date().getMonth();
const mIdx=b=>{const[y,m]=b.split('-').map(Number);return y*12+m-1};
const left=x=>x.bis?mIdx(x.bis)-curM+1:null,ended=x=>(x.bis&&left(x)<=0)||(x.end&&x.end<=T0),active=x=>x.on&&!ended(x);
const endTxt=x=>x.end?(x.end<=T0?'🛑 beendet seit '+fd(x.end)+' · ':'🛑 gekündigt, endet '+fd(x.end)+' · '):'';
const fmtBis=b=>{const[y,m]=b.split('-');return MO[+m-1]+' '+y};
const plusM=n=>{const t=curM+n-1;return Math.floor(t/12)+'-'+pad(t%12+1)};
const fsum=l=>l.filter(active).reduce((a,x)=>a+(+x.b||0),0);
function ftot(){const F=D.fin,e=fsum(F.einnahmen),a=fsum(F.monat),j=fsum(F.jaehrlich)/12;return{e,a,j,r:e-a-j}}
let ftab='monat';

const APPV='0.64 (24.12. Knopf „Mit Claude starten“ an To-dos)';   // Kevin: bis zur offiziellen 1.0 immer 0.x zählen
const IC={start:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
 todos:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12.5l2.7 2.7L16 9.5"/></svg>',
 kalender:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
 finanzen:'<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="14" rx="2.5"/><path d="M3 10h18M16 15h2"/></svg>',
 musik:'<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
 projekte:'<svg viewBox="0 0 24 24"><path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/></svg>',
 design:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 000 18z" fill="currentColor"/></svg>',
 cloud:'<svg viewBox="0 0 24 24"><path d="M7 18h10a4 4 0 00.5-8 6 6 0 00-11.5 1.5A3.3 3.3 0 007 18z"/></svg>',
 search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
 mails:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/></svg>',
 bolt:'<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
 programme:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 10l3 2.5L7 15M13 15h4"/></svg>'};
const PAGE={todos:['To-dos','Heute, diese Woche, irgendwann – abhaken, wischen oder antippen für Details.'],kalender:['Kalender','Termine, Gigs und deine Schichten im Überblick.'],finanzen:['Finanzen','Was reinkommt, was rausgeht – und was im Monat bleibt.'],musik:['Musik','Tingeltangel: Zahlen, Releases und alles rund ums Studio.'],projekte:['Projekte & Ideen','Alles, was wir bauen wollen oder schon bauen.'],mails:['Mails','Alle deine Gmail-Konten an einem Ort.'],ideen:['Projekte & Ideen','Alles, was wir bauen wollen oder schon bauen.'],programme:['Programme','Kleine Werkzeuge direkt im Life OS. Das erste: deine Kanal-Zentrale.']};
/* Einmalige Bereinigungen (Kevin-Wünsche). Läuft vor jedem Zeichnen, jede nur einmal. */
function migrate(){const M=D.mig=D.mig||[];let ch=false;
 if(!M.includes('oma-weg')){D.todos=D.todos.filter(t=>!/zeit für oma und eltern/i.test(t.t||''));M.push('oma-weg');ch=true}   // 02.12.2026: braucht er nirgends
 if(!M.includes('uhrzeit-z')){(D.events||[]).forEach(e=>{const m=!e.z&&String(e.t||'').match(/^(\d{1,2})(?::(\d\d))?\s*Uhr:?\s*/i);if(m&&+m[1]<24){e.z=pad(+m[1])+':'+(m[2]||'00');e.t=e.t.slice(m[0].length)}});M.push('uhrzeit-z');ch=true}   // 02.12.: „17 Uhr: …“ → Uhrzeit-Feld, sonst doppelt
 if(ch)setTimeout(save,0)}
function render(){migrate();SG().forEach(x=>{if(x.st==0){x.st=1;if(x.checks){delete x.checks['0-0'];delete x.checks['0-1']}}if(x.rang>0){x.foc=true;x.prio=x.rang}if('rang' in x)delete x.rang});
 if(view!==mLastView){if(view=='mails')mFold.g={};mLastView=view}
 const h=new Date().getHours(),gr=h<5?'Gute Nacht':h<11?'Guten Morgen':h<17?'Hallo':h<22?'Guten Abend':'Gute Nacht';
 const st=shift(T0),S=SH[st]||SH.frei,tm=new Date(TODAY);tm.setDate(tm.getDate()+1);const ST=SH[shift(iso(tm))]||SH.frei;
 const nx=EVX().filter(e=>days(e.d)>=0&&e.gig).sort((a,b)=>a.d.localeCompare(b.d))[0];
 const views=[['start','Heute'],['todos','To-dos'],['kalender','Kalender'],['finanzen','Finanzen'],['musik','Musik'],['mails','Mails'],['projekte','Projekte']];
 if(!views.some(v=>v[0]==view)&&view!='ideen'){view='start';route=[]}
 const pg=view=='programme'?prPage():PAGE[view];
 const o=open(),hi=o.filter(x=>x.p==1).length,cur=view=='ideen'?'projekte':view,psearch=(view=='projekte'||view=='ideen');
 const cnt={todos:o.length,projekte:(D.projects||[]).filter(p=>p.st=='läuft').length,kalender:EVX().filter(e=>days(e.d)>=0&&days(e.d)<=7).length,mails:mailUnread()};
 const gigName=nx?esc(nx.t.split(/[,–(]/)[0].trim()):'';
 const hero=view=='start'?`<section class="h5hd"><div class="hlab">${WDL[TODAY.getDay()]}, ${pad(TODAY.getDate())}.${pad(TODAY.getMonth()+1)}. · ${S[0]}${S[2]&&S[2]!='frei'?' · '+S[2]:''}</div>
  <h1>${gr}, Kevin.</h1><div class="hint" id="qh"></div></section>`
  :`<section class="phead"><h1>${pg[0]}</h1><p>${pg[1]}</p>${psearch?'':'<div class="hint" id="qh"></div>'}</section>`;
 $('root').innerHTML=`<aside class="side"><a class="brand" href="#start"><b>LIFE</b> OS<small>Kevin · Tingeltangel</small></a>
 <nav class="snav">${views.map(v=>`<a href="#${v[0]}" class="${cur==v[0]?'on':''}"><i>${IC[v[0]]}</i>${v[1]}${cnt[v[0]]?`<em>${cnt[v[0]]}</em>`:''}</a>${v[0]=='programme'&&view=='programme'?prSide():''}`).join('')}</nav>
 <div class="sdiv"></div>
 <nav class="snav"><a href="javascript:void 0" id="sdsg"><i>${IC.design}</i>Design</a><a href="javascript:void 0" id="scld"><i>${IC.cloud}</i>Vault &amp; Sync</a></nav>
 <div class="scard ${S[1]}" id="sshift"><b><i>${IC.bolt}</i>${esc(S[0])}</b><span><em>Heute</em> · ${esc(S[2])}</span><small>Morgen: ${esc(ST[0])} ›</small></div></aside>
 <div class="main"><header class="top">
 ${psearch?`<div class="srch psrch"><i>${IC.search}</i><input id="pq" placeholder="Projekte durchsuchen …" value="${esc(pq)}" autocomplete="off"><kbd>Strg K</kbd><div id="psug" class="psug"></div></div>`
  :`<div class="srch"><i>${IC.search}</i><input id="qi" placeholder="Eintragen: Termin, To-do oder Idee …" autocomplete="off"><kbd>Strg K</kbd><button class="btn w s" id="qb">Capture</button></div>`}
 ${nx?`<a class="gpill" href="#kalender" title="${esc(nx.t)}"><i></i><span>${gigName}</span><em>${days(nx.d)} T.</em></a>`:''}
 <button class="sync" id="cld">${LOS.badge()}</button><button class="ava" id="dsg" title="Design & Farben">KE</button></header>
 ${hero}<div id="v" class="mt"></div><div class="ver">Life OS · Version ${APPV}</div></div>
 ${tab5(cur)}`;
 $('tbmore').onclick=()=>moreSheet(cnt);
 $('dsg').onclick=designSheet;$('sdsg').onclick=designSheet;$('cld').onclick=()=>LOS.panel();$('scld').onclick=()=>LOS.panel();$('sshift').onclick=()=>{location.hash='#kalender'};
 if($('hrev'))$('hrev').onclick=reviewSheet;if($('hcap'))$('hcap').onclick=()=>{$('qi').focus()};
 if($('qi')){$('qb').onclick=quick;$('qi').onkeydown=e=>{if(e.key=='Enter')quick();if(e.key=='Escape')e.target.blur()}}
 if($('pq')){$('pq').oninput=e=>{pq=e.target.value;projSug()};$('pq').onfocus=projSug;$('pq').onblur=()=>setTimeout(()=>{const bx=$('psug');if(bx)bx.style.display='none'},150);$('pq').onkeydown=e=>{if(e.key=='Escape'){pq='';e.target.value='';projSug();e.target.blur()}}}
 ({start:vStart,todos:vTodos,kalender:vCal,finanzen:vFin,musik:vMusik,mails:vMails,projekte:vProj,ideen:vProj,programme:vProg})[view]();
}
addEventListener('keydown',e=>{if($('ov').classList.contains('on'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='k'){const f=$('qi')||$('pq');if(f){e.preventDefault();f.focus();f.select()}}});
/* Sprung-Links (data-jump="id"): Reiter wechseln und direkt zur Karte scrollen (Kevin 02.12.: „Alle anzeigen“ bei Warte auf → gleich dort landen) */
let jumpTo=null;document.addEventListener('click',e=>{const j=e.target.closest&&e.target.closest('[data-jump]');if(j)jumpTo=j.dataset.jump},true);
function doJump(){const id=jumpTo;jumpTo=null;const el=id&&$(id);if(!el){window.scrollTo(0,0);return}
 window.scrollTo(0,Math.max(0,el.getBoundingClientRect().top+scrollY-12));const tb=document.querySelector('.top'),tbb=tb?tb.getBoundingClientRect().bottom:0,et=el.getBoundingClientRect().top;if(tbb>0&&tbb+12>et)window.scrollBy(0,et-tbb-12);   // nur wenn die Kopfleiste oben stehen bleibt
 el.classList.remove('jumped');void el.offsetWidth;el.classList.add('jumped')}
window.onhashchange=()=>{setView((location.hash||'#start').slice(1));render();doJump()};


/* ---------- Mails: alle Gmail-Konten ---------- */
const MCOL=['#ff4f9a','#33c4ea','#f5c84c','#3ddc84','#9b7bff','#ff8a5c','#2fd4c0','#e39ab8'];
let mAcc='all';
/* Sortierung: erste passende Gruppe gewinnt. Erst Betreff+Absender, dann (nur für echte Themen) der Mail-Text. */
const MCAT=[
 ['sec','🔐','Konten & Sicherheit',/sicherheitswarnung|security alert|neue anmeldung|new sign.?in|passwort|password|bestätigungscode|verification code|verifizier|zwei.?faktor|2fa|-code\b|is your .{1,30}code\b|dein [^ ]+code|code für|anmeldecode|neue[mns]? gerät|new device|sicherheitscode|einmal.?code|passcode|\botp\b|magic link|anmeldelink|sign.?in link|login code|accounts\.google\.com/i,1],
 ['ign','🔕','Bewusst ignoriert',/distrokid.*(kreditkarte|credit card|rechnungsdaten|billing|online bleibt|gelöscht|deleted|problem mit deinem|aktion erforderlich)|(kreditkarte|rechnungsdaten|online bleibt|gelöscht|problem mit deinem|aktion erforderlich).*distrokid/i,1],
 ['gig','🎤','Auftritte & Gigs',/booking(?!\.com)|\bgig\b|auftritt|line.?up|\bgage\b|timetable|set.?time|veranstalter|\brider\b|soundcheck|anfahrt/i,0],
 ['kauf','🧾','Käufe, Tickets & Rechnungen',/bestellbestätigung|deine bestellung|ihre bestellung|order confirm|your order|receipt|quittung|kaufbeleg|(deine|ihre|your) tickets?\b|e-?ticket|ticketbestätigung|\brechnung\b|invoice|license key|lizenzschlüssel|serial number|zahlungsbestätigung|payment received|für deinen kauf|kaufbestätigung|thanks for your purchase|your purchase/i,0],
 ['deal','🏷️','Angebote & Deals',/black ?friday|cyber ?monday|black ?week|\bsale\b|% ?off|rabatt|\bdeals?\b|gutschein|angebot|\boffer\b|discount|cashback|\bfree new\b|specials?\b|letzte chance|last chance|nur noch heute|price on|for the price|bis zu -?\d+ ?%|\btemu\b|shein|aliexpress/i,1],
 ['label','💿','Label & Releases',/\brelease\b|\blabel\b|mastering|premiere|bandcamp|beatport|compilation|\bpromo\b|\bdemo\b|\bep\b|remix|distrokid|spotify for artists|royalt/i,0],
 ['geld','💶','Geld & Steuer',/finanzamt|steuer|elster|\bbank\b|kontoauszug|gehalt|lohn|adp|paypal|überweisung|sparkasse|c24|etoro|depot|lastschrift/i,0],
 ['lern','🎓','Lernen',/mentoring|masterclass|\bkurs\b|course|webinar|tutorial|workshop/i,0]];
const MCX={pers:['💬','Persönlich',0],musik:['🎚️','Musik-Dienste (Spotify, Ableton, Plugins …)',1],upd:['📣','Updates & Infos',1],sonst:['📦','Sonstiges',0],nl:['📰','Newsletter & Werbung',1]};
const MSVC=/spotify|beatport|ableton|\blive 1\d|splice|distrokid|bandcamp|soundcloud|viberate|plugin|serum|xfer|native instruments|izotope|fabfilter|loopcloud|rone|traxsource|juno|landr|songtradr|labelradar|submithub|groover|musicinfo|believe|tunecore/i;
const MFREE=/@(gmail|googlemail|gmx|web|yahoo|hotmail|outlook|live|icloud|me|t-online|freenet|aol|proton|protonmail|posteo|mail)\.(com|de|net|me|ch|at)$/i;
/* echter Mensch? private Adresse, oder Vor-/Nachname steckt in der Adresse (max.muster@label.de) */
function mHuman(x){const fa=x.fa||'';if(!fa||MBOT.test(fa))return false;if(MFREE.test(fa))return true;const loc=fa.split('@')[0].toLowerCase();
 const nm=String(x.from||'').trim(),ws=nm.toLowerCase().split(/[^a-zäöüßáéíóúàèñç]+/).filter(Boolean);if(ws.length<2||/\bvon\b|\bfrom\b|\||team|newsletter|academy|records|music|official|invest|paket|gmbh|\bag\b|bank|shop|store|club|group|gruppe|service|support|versand|media|verlag|online|digital|\bapp\b|deals?/i.test(nm))return false;
 return ws.some(w=>w.length>=3&&loc.includes(w))&&!/team|support|service|info|news|shop|store|hello|kontakt|contact|office|admin|billing/.test(loc)}
const MGC={gig:'#ff4f9a',pers:'#33c4ea',label:'#9b7bff',kauf:'#f5c84c',geld:'#3ddc84',lern:'#2fd4c0',sonst:'#b0b8bc',musik:'#ff8a5c',upd:'#7fb3ff',deal:'#e39ab8',nl:'#8a8f98',sec:'#d97a7a',ign:'#6b7076'};
// Reihenfolge nach Kevin (30.11.): Käufe, Updates, Angebote, Newsletter – danach die restlichen Gruppen
const MGROUPS=['kauf','upd','deal','nl','gig','pers','label','geld','lern','musik','sonst','sec','ign'];
const MBOT=/no.?reply|newsletter|notification|mailer|mailing|mailbot|^news|news@|^info@|support|service|^team|^hello@|marketing|^updates?@|account|^ticket@|archiv@|@emails?\.|@e\.|@mail\.|@connect\.|@em\.|bounce|promo|offers?@|^shop|kundenservice|^kontakt@|^contact@/i;
function mCat(x){if(x._c)return x._c;
 const head=(x.t||'')+' '+(x.from||'')+' '+(x.fa||''),txt=x.txt||'',test=k=>(MCAT.find(r=>r[0]==k)||[])[3].test(head),bot=MBOT.test(x.fa||'');
 const human=mHuman(x),nl=x._nl||/newsletter/i.test(x.lab||'');
 // Sicherheit – bei echten Menschen zählt ein „Code“ (z. B. Promo-Code) nicht
 if(test('sec')&&!(human&&!/sicherheitswarnung|security alert|neue anmeldung|new sign.?in|passwort|password|verifizier|zwei.?faktor|2fa/i.test(head)))return x._c='sec';
 if(test('ign'))return x._c='ign';
 const gig=test('gig');
 if(test('deal')&&!human&&!gig)return x._c='deal';
 if(nl&&!human&&!gig)return x._c=test('kauf')?'kauf':'nl';
 if(gig)return x._c='gig';
 if(test('kauf'))return x._c='kauf';
 if(test('geld'))return x._c='geld';
 if(human){const c=['label','lern'].find(k=>test(k)||(MCAT.find(r=>r[0]==k)||[])[3].test(txt))||(MCAT.find(r=>r[0]=='gig')[3].test(txt)?'gig':'');return x._c=c||'pers'}
 // Werbung von Spotify, Beatport & Co. → Musik-Dienste; Label-Themen von echten Firmen-Adressen bleiben „Label“
 if(MSVC.test(head)||(bot&&test('label')))return x._c='musik';
 if(test('label'))return x._c='label';
 if(test('lern'))return x._c='lern';
 return x._c=x.fa&&!bot?'sonst':(x.fa?'upd':'sonst')}
/* frühestes Datum ab heute (bis 12 Monate) aus „15.05.27, 3. Januar, 2026-12-01“ – Belege von gestern oder Versionsnummern fallen raus */
const MMON=['januar','februar','märz','april','mai','juni','juli','august','september','oktober','november','dezember'];
function mNext(w){const t0=new Date(new Date().toDateString()),max=new Date(t0);max.setFullYear(max.getFullYear()+1);const out=[];const s=String(w||'').toLowerCase().replace('maerz','märz');
 const add=(d,m,y)=>{if(m<0||m>11||d<1||d>31)return;let yy=y==null?t0.getFullYear():y<100?2000+y:y;let x=new Date(yy,m,d);if(y==null&&x<t0){if(t0-x<60*864e5)return;x=new Date(yy+1,m,d)}if(x.getDate()==d&&x>=t0&&x<=max)out.push(x)};
 s.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g,(_,y,m,d)=>add(+d,+m-1,+y));
 s.replace(/\b(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?!\d)/g,(_,d,m,y)=>add(+d,+m-1,y?+y:null));
 s.replace(new RegExp('\\b(\\d{1,2})\\.\\s?('+MMON.join('|')+')(?:\\s(\\d{4}))?','g'),(_,d,m,y)=>add(+d,MMON.indexOf(m),y?+y:null));
 return out.sort((a,b)=>a-b)[0]||null}
const mInfo=k=>{const r=MCAT.find(r=>r[0]==k);return r?[r[1],r[2],r[4]]:MCX[k]};
const mImp=x=>!['sec','ign','deal','upd'].includes(mCat(x));
const mRecentUn=x=>x.un&&x.at>=Date.now()-14*864e5&&mImp(x);   // Zähler: wichtige ungelesene der letzten 14 Tage
const SCRIPTLAB=/Konten & Sicherheit|Steuer|Plugins & Käufe|Label & Releases|Auftritte & Rechnungen|Mentoring & Lernen|Newsletter|Wichtig/;
// Kevin 30.11.: alle Gruppen (auch „Mails mit kommenden Terminen“) sind beim Öffnen des Mails-Reiters zu – aufklappen macht er selbst.
// Was er aufklappt, bleibt offen, solange er im Reiter bleibt (Filter, Konten, Neu laden); beim nächsten Öffnen ist wieder alles zu.
const mFold={g:{}};try{localStorage.removeItem('los-mfold')}catch(e){}
const mSaveFold=()=>{};
let mLastView='';
const mShort=a=>String(a||'').split('@')[0];
function mailUnread(){const h=LOS.mailCache&&LOS.mailCache();if(!h)return 0;return h.accounts.reduce((s,a)=>s+a.mails.filter(mRecentUn).length,0)}
function mAge(t){if(!t)return '';const d=new Date(t),td=new Date();const same=d.toDateString()==td.toDateString(),y=new Date(td);y.setDate(y.getDate()-1);
 const hm=pad(d.getHours())+':'+pad(d.getMinutes());return same?hm:d.toDateString()==y.toDateString()?'gestern '+hm:WD[d.getDay()]+' '+pad(d.getDate())+'.'+pad(d.getMonth()+1)+'.'}
const mView=(()=>{let v;try{v=JSON.parse(localStorage.getItem('los-mview'))}catch(e){}if(!v||v.v!==2)v={};return Object.assign({v:2,st:'alle',rg:'30',von:'',bis:''},v)})();
const mSaveView=()=>{try{localStorage.setItem('los-mview',JSON.stringify(mView))}catch(e){}};
let mQ='',mMore={};
const MRG=[['heute','Heute'],['7','7 Tage'],['30','30 Tage'],['90','90 Tage'],['180','180 Tage'],['frei','Zeitraum …']];
function mRange(){const n=new Date(),d0=new Date(n);d0.setHours(0,0,0,0);
 if(mView.rg=='heute')return[d0.getTime(),Infinity,1];
 if(mView.rg=='frei'){const f=mView.von?P(mView.von).getTime():0;let t=Infinity;if(mView.bis){const b=P(mView.bis);t=new Date(b.getFullYear(),b.getMonth(),b.getDate()+1).getTime()}return[f,t,f?Math.ceil((Date.now()-f)/864e5):9999]}
 const k=+mView.rg||7;return[d0.getTime()-(k-1)*864e5,Infinity,k]}
function vMails(load){
 const h=LOS.mailCache&&LOS.mailCache();
 if(!h){$('v').innerHTML=`<div class="card"><div class="empty" id="mmsg">${LOS.hasTok&&LOS.hasTok()?'Hole deine Mails aus allen Konten … (beim ersten Mal kann das ein paar Sekunden dauern)':'Verbinde dich oben bei ☁ mit Google, dann erscheinen hier die Mails aus allen Konten.'}</div></div>`;if(load!==false)mailLoad(false);return}
 const A=h.accounts.map((a,i)=>Object.assign({},a,{c:MCOL[i%MCOL.length],i}));
 const un=a=>a.mails.filter(mRecentUn).length;
 const seg=(id,list,cur)=>`<div class="mseg" id="${id}">${list.map(([k,l])=>`<button data-v="${k}" class="${cur==k?'on':''}">${l}</button>`).join('')}</div>`;
 $('v').innerHTML=`<div class="ftabs mtabs"><button data-acc="all" class="${mAcc=='all'?'on':''}">Alle <em>${A.reduce((s,a)=>s+un(a),0)||''}</em></button>${A.map(a=>`<button data-acc="${esc(a.addr)}" class="${mAcc==a.addr?'on':''}" title="${esc(a.addr)}"><i style="background:${a.c}"></i>${esc(mShort(a.addr))}${un(a)?` <em>${un(a)}</em>`:''}</button>`).join('')}</div>
 <div class="mtool"><div class="msrch"><i>${IC.search}</i><input id="mq" placeholder="Mails durchsuchen: Absender, Betreff, Text …" value="${esc(mQ)}" autocomplete="off">${mQ?'<button id="mqx" title="Suche leeren">✕</button>':''}</div>
  <div class="mrow2">${seg('mst',[['neu','Ungelesen'],['alle','Alle'],['gel','Gelesen']],mView.st)}${seg('mrg',MRG,mView.rg)}</div>
  ${mView.rg=='frei'?`<div class="mfrei"><label>von <input type="date" id="mvon" value="${esc(mView.von)}"></label><label>bis <input type="date" id="mbis" value="${esc(mView.bis)}"></label></div>`:''}
  <div class="mbar"><button class="btn g s" id="mre">↻ Neu laden</button><span class="hint" id="mmsg"></span></div></div>
 <div id="mres"></div>`;
 mRes(h,A);
 document.querySelectorAll('[data-acc]').forEach(b=>b.onclick=()=>{mAcc=b.dataset.acc;mMore={};
  // Seite und Konto-Leiste bleiben genau da, wo sie waren
  const y=scrollY,t=document.querySelector('.mtabs'),sx=t?t.scrollLeft:0;vMails(false);const t2=document.querySelector('.mtabs');if(t2)t2.scrollLeft=sx;scrollTo(0,y)});
 document.querySelectorAll('#mst button').forEach(b=>b.onclick=()=>{mView.st=b.dataset.v;mSaveView();mMore={};vMails(false)});
 document.querySelectorAll('#mrg button').forEach(b=>b.onclick=()=>{mView.rg=b.dataset.v;if(b.dataset.v=='frei'&&!mView.von){const d=new Date(TODAY);d.setDate(d.getDate()-30);mView.von=iso(d);mView.bis=T0}mSaveView();mMore={};vMails(false)});
 if($('mvon')){$('mvon').onchange=e=>{mView.von=e.target.value;mSaveView();mRes(h,A)};$('mbis').onchange=e=>{mView.bis=e.target.value;mSaveView();mRes(h,A)}}
 let qt;$('mq').oninput=e=>{mQ=e.target.value;clearTimeout(qt);qt=setTimeout(()=>{mMore={};mRes(h,A)},180)};
 $('mq').onkeydown=e=>{if(e.key=='Escape'){mQ='';e.target.value='';mRes(h,A);e.target.blur()}};
 if($('mqx'))$('mqx').onclick=()=>{mQ='';vMails(false)};
 $('mre').onclick=()=>mailLoad(true);
 if(load!==false)mailLoad(false);
}
function mRes(h,A){
 const box=$('mres');if(!box)return;mItems=[];
 const sel=A.filter(a=>mAcc=='all'||a.addr==mAcc);
 const tag=(x,a)=>Object.assign({},x,{a});
 const [from,to,span]=mRange();
 const q=mQ.trim().toLowerCase(),qs=q?q.split(/\s+/):[];
 const hit=x=>!qs.length||qs.every(w=>((x.t||'')+' '+(x.from||'')+' '+(x.fa||'')+' '+(x.txt||'')+' '+(x.when||'')).toLowerCase().includes(w));
 const inR=x=>x.at>=from&&x.at<to;
 const stOk=x=>mView.st=='alle'||(mView.st=='neu'?x.un:!x.un);
 const M=sel.flatMap(a=>a.mails.map(x=>tag(x,a)).concat(a.news.map(x=>Object.assign(tag(x,a),{_nl:1})))).filter(x=>inR(x)&&stOk(x)&&hit(x)).sort((x,y)=>y.at-x.at);
 const T=sel.flatMap(a=>a.dates.map(x=>Object.assign(tag(x,a),{_d:mNext(x.when)}))).filter(x=>x._d&&hit(x)&&!['sec','ign','deal','nl','upd','musik'].includes(mCat(x))&&(mCat(x)!='kauf'||/ticket|einlass|veranstaltung|event|konzert|festival|zahlungsinformation|zahlungserinnerung|fällig|frist/i.test(x.t||''))).sort((x,y)=>x._d-y._d)
  .filter((x,i,L)=>L.findIndex(y=>y.t==x.t&&+y._d==+x._d)==i);
 const short=sel.filter(a=>(a.days||14)<span);
 const old=short.filter(a=>!a.live&&(a.days||14)<=14),shortTxt=(old.length?`${old.length==1?'1 Konto zeigt':old.length+' Konten zeigen'} nur die letzten 14 Tage (${old.map(a=>esc(mShort(a.addr))).join(', ')}) – dafür fehlt dort noch das Mail-Skript Version 3.`:'')+short.filter(a=>!old.includes(a)).map(a=>' '+esc(mShort(a.addr))+': nur '+(a.days||14)+' Tage.').join('');
 const chip=a=>`<span class="macc" style="--c:${a.c}"><i></i>${esc(mShort(a.addr))}</span>`;
 const row=x=>`<${x.link?'a':'div'} class="mrow ${x.un?'un':''}"${x.link?` href="${esc(x.link)}" target="_blank" rel="noopener"`:''} data-mi="${mItems.push(x)-1}">
  <div class="mhd">${mAcc=='all'?chip(x.a):''}<b>${esc(x.from)}</b><code>${mAge(x.at)}</code></div>
  <span class="msub">${x.un?'<em class="dot"></em>':''}${esc(x.t)}</span>
  ${x.txt?`<small>${esc(x.txt)}</small>`:''}${x.lab&&!SCRIPTLAB.test(x.lab)?`<span class="chip">${esc(x.lab)}</span>`:''}</${x.link?'a':'div'}>`;
 const LIM=25;
 const rows=(key,G,fn,lim)=>{const n=mMore[key]?G.length:Math.min(G.length,lim||LIM);return G.slice(0,n).map(fn).join('')+(G.length>n?`<button class="mmore" data-more="${key}">+ ${G.length-n} weitere anzeigen</button>`:'')};
 // Jede Gruppe = eigene große Karte (Kevin 30.11.: nichts mehr im Posteingang verstecken)
 const by={};M.forEach(x=>{const c=mCat(x);(by[c]=by[c]||[]).push(x)});
 const keys=MGROUPS.filter(k=>by[k]);
 const cards=keys.map(k=>{const [ic,nm,shutDef]=mInfo(k),G=by[k],u=G.filter(x=>x.un).length,key='c-'+k,sh=q?0:(key in mFold.g?mFold.g[key]:1);
   return `<div class="card mcard mbig mgcard ${sh?'shut':''}" style="--c:${MGC[k]}"><h2 data-mg="${key}"><span><i class="mgi">${ic}</i>${esc(nm)}</span><span class="r"><em>${G.length}</em>${u&&mView.st!='neu'?`<span class="mnew">${u} neu</span>`:''}<span class="chev">▸</span></span></h2><div class="mbody mlist">${rows(key,G,row,5)}</div></div>`}).join('');
 const trow=x=>{const d=x._d,n=Math.round((d-new Date(new Date().toDateString()))/864e5);return `<${x.link?'a':'div'} class="mrow mt1"${x.link?` href="${esc(x.link)}" target="_blank" rel="noopener"`:''} data-mi="${mItems.push(x)-1}"><b>${WD[d.getDay()]} ${pad(d.getDate())}.${pad(d.getMonth()+1)}.${String(d.getFullYear()).slice(2)}</b><span class="msub">${esc(x.t)}</span>${mAcc=='all'?chip(x.a):''}<code>${n==0?'heute':n==1?'morgen':'in '+n+' T.'}</code></${x.link?'a':'div'}>`};
 const empty=q?'Nichts gefunden.':mView.st=='neu'?'Alles gelesen ✓':'Keine Mails in diesem Zeitraum.';
 const selA=A.find(a=>a.addr==mAcc);
 box.innerHTML=`${selA?`<div class="mfilt" style="--c:${selA.c}"><i></i>Nur <b>${esc(selA.addr)}</b> · ${M.length} Mails<button id="mall">✕ Alle Konten</button></div>`:''}${short.length?`<p class="mwarn">ℹ ${shortTxt}</p>`:''}
 ${T.length||M.length?`<div class="mggrid">${T.length?`<div class="card mcard mbig mgcard ${q?'':('c-t' in mFold.g?mFold.g['c-t']:1)?'shut':''}" style="--c:var(--h-kalender,#33c4ea)"><h2 data-mg="c-t"><span><i class="mgi">📅</i>Mails mit kommenden Terminen</span><span class="r"><em>${T.length}</em><span class="chev">▸</span></span></h2><div class="mbody mlist">${rows('t',T,trow,5)}
  <p class="sub" style="margin:8px 0 0">Mails, in denen ein Termin in der Zukunft steht – sortiert nach Datum. Sag Claude, was davon ins Life OS soll.</p></div></div>`:''}${cards}</div>`:''}
 ${M.length?'':`<div class="card"><div class="empty">${empty}</div></div>`}
 ${mcCard(q,selA,hit)}
 <div class="mfoot">${A.map(a=>`<span><i style="background:${a.c}"></i>${esc(a.addr)} · ${a.live?'live':'Stand'} ${esc(a.upd||'')} · ${a.days||14} Tage</span>`).join('')}${(h.errors||[]).map(e=>`<span class="merr">⚠ ${esc(e)}</span>`).join('')}</div>`;
 mcBind(box,h,A);
 box.querySelectorAll('[data-mg]').forEach(el=>el.onclick=()=>{const k=el.dataset.mg,g=el.closest('.mcard'),now=!g.classList.contains('shut');mFold.g[k]=now?1:0;mSaveFold();g.classList.toggle('shut',now)});
 const cnt=a=>a.mails.concat(a.news).filter(x=>inR(x)&&stOk(x)&&hit(x)).length;
 document.querySelectorAll('.mtabs [data-acc]').forEach(b=>{const a=A.find(a=>a.addr==b.dataset.acc),n=a?cnt(a):A.reduce((s,a)=>s+cnt(a),0);let e=b.querySelector('em');if(!e){e=document.createElement('em');b.appendChild(e)}e.textContent=n||''});
 if($('mall'))$('mall').onclick=()=>{mAcc='all';mMore={};vMails(false)};
 box.querySelectorAll('[data-more]').forEach(b=>b.onclick=()=>{mMore[b.dataset.more]=1;mRes(h,A)});
 // Antippen = Mail direkt hier im Life OS lesen (Kevin 30.11.: am Handy landete der Gmail-Link nur im Posteingang). Strg/Mittelklick = wie früher Gmail im Browser
 box.querySelectorAll('[data-mi]').forEach(el=>el.addEventListener('click',e=>{const x=mItems[+el.dataset.mi];if(!x)return;if(e.ctrlKey||e.metaKey||e.shiftKey){if(x.a&&x.a.live&&x.un&&x.id)LOS.gmailOpenRead(x.id).then(()=>{mRedraw=true}).catch(()=>{});return}e.preventDefault();mailSheet(x)}));
}
let mItems=[];
/* ---------- 📥 Mail-Check (Kevin 30.11.): wichtige Mails als Vorschläge, Kevin entscheidet, wohin sie kommen ---------- */
// Funde schreibt Claude (Master-Abgleich) als „Mail-Check JJJJ-MM-TT HHMM.json“ in den Ordner „Life OS“; sync.js holt sie ab.
let mcPending=null,mcShowDone=false,mcBulk=0;setTimeout(()=>{try{if(D.mcheck){const a=JSON.stringify(D.mcheck);mcTidy();if(JSON.stringify(D.mcheck)!=a)save()}}catch(e){}},3000);
const MCK={abo:['🔁','Abo'],zahlung:['💶','Zahlung'],rechnung:['🧾','Rechnung'],frist:['⏰','Frist'],termin:['📅','Termin'],aufgabe:['✅','Aufgabe'],warten:['⏳','Warten auf'],kuendigung:['🛑','Abo beendet'],wichtig:['❗','Wichtig']};
const MCT={todo:'To-do',fin:'Finanzen',cal:'Kalender',wait:'Warte auf'};
const MCA={neu:'🤖 in Finanzen eingetragen',schon:'🤖 stand schon in Finanzen',preis:'🤖 Preis in Finanzen angepasst',wieder:'🤖 in Finanzen wieder aktiv',ende:'🤖 in Finanzen als beendet markiert'};
const mcList=()=>D.mcheck||[],mcArr=()=>(D.mcheck=D.mcheck||[]);
// zwei Geräte können dieselbe Datei gleichzeitig holen → gleiche Kennung k nur einmal zeigen, entschiedene gewinnen
const mcOpen=()=>{const L=mcList(),dec=new Set(L.filter(x=>x.st!='neu').map(x=>x.k)),seen=new Set();return L.filter(x=>x.st=='neu'&&!dec.has(x.k)&&!seen.has(x.k)&&seen.add(x.k))};
function mcAdd(L){let n=0;mcArr();const have=new Set(mcList().map(x=>x.k));
 (Array.isArray(L)?L:[]).forEach(f=>{if(!f||typeof f!='object'||!f.titel)return;const mid0=String(f.mailId||'').replace(/[^0-9a-f]/gi,'');const k=String(f.k||(mid0?(f.konto||'')+'|'+mid0:(f.konto||'')+'|'+(f.mail||'')+'|'+f.titel)).slice(0,200);if(have.has(k))return;have.add(k);
  const num=v=>{let t=String(v??'').trim();if(t.includes(','))t=t.replace(/\./g,'').replace(',','.');const z=parseFloat(t);return isFinite(z)?Math.round(z*100)/100:null};
  mcList().push({id:D.next++,k,art:MCK[f.art]?f.art:'wichtig',t:String(f.titel).slice(0,160),why:String(f.warum||'').slice(0,300),amt:num(f.betrag),per:f.turnus=='jahr'?'jahr':f.turnus=='monat'?'monat':'',
   tag:String(f.tag||'').slice(0,12),zahl:String(f.zahlart||'').slice(0,40),d:(()=>{const ok=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'');return f.art=='kuendigung'&&ok(f.ende)?f.ende:ok(f.datum)?f.datum:ok(f.ende)?f.ende:''})(),to:MCT[f.ziel]?f.ziel:(['abo','kuendigung'].includes(f.art)?'fin':'todo'),from:String(f.von||'').slice(0,80),acc:String(f.konto||'').slice(0,80),
   name:String(f.name||'').slice(0,60),fin:String(f.fin||'').slice(0,80),at:String(f.mail||'').slice(0,30),mid:String(f.mailId||'').replace(/[^0-9a-f]/gi,'').slice(0,24),link:/^https:\/\/mail\.google\.com\//.test(f.link||'')?f.link:'',st:'neu'});n++});
 mcTidy();return n}
// entschiedene Einträge nach 45 Tagen nur noch als Kennung behalten, doppelte Kennungen zusammenlegen (Datei bleibt klein)
function mcTidy(){if(!D.mcheck)return;const old=Date.now()-45*864e5,seen=new Set();
 D.mcheck=D.mcheck.filter(x=>{if(x.st!='neu')return true;const dec=D.mcheck.some(y=>y!==x&&y.k==x.k&&y.st!='neu');if(dec||seen.has(x.k))return false;seen.add(x.k);return true})
  .map(x=>x.st!='neu'&&x.t&&x.dd&&Date.parse(x.dd)<old?{id:x.id,k:x.k,st:x.st,dd:x.dd}:x)}
function mcAfter(to){if(!mcPending)return;const x=mcList().find(i=>i.id==mcPending);mcPending=null;if(x){x.st='ok';x.to=to;x.dd=T0}}
function mcPre(x,to){
 if(to=='todo')return{t:x.t+(x.amt?' – '+eur(x.amt):''),d:x.d||'',a:x.amt||['abo','zahlung','rechnung'].includes(x.art)?(D.areas.some(r=>r.id=='finanzen')?'finanzen':'ich'):'musik',p:x.art=='frist'||x.art=='rechnung'?1:2};
 if(to=='cal')return{t:x.t,d:x.d||T0,dl:x.art=='frist'};
 if(to=='wait')return{who:x.from||'',what:x.t,since:/^\d{4}-\d{2}-\d{2}/.test(x.at||'')?x.at.slice(0,10):T0};
 return{name:x.t,b:x.amt||'',cat:x.art=='abo'?'Abos':'Sonstiges',tag:x.tag||'',zahl:x.zahl||''}}
function mcGo(x,to){if(to=='fin'){const tab=x.per=='jahr'?'jaehrlich':'monat';finSheet(null,tab,mcPre(x,'fin'))}else if(to=='todo')todoSheet(null,mcPre(x,'todo'));else if(to=='cal')evSheet(null,mcPre(x,'cal'));else waitSheet(null,mcPre(x,'wait'));mcPending=x.id}
// Kevin 01.12.: Abos immer automatisch in Finanzen eintragen, gekündigte/beendete Abos automatisch als beendet markieren
const mcNorm=s=>String(s||'').toLowerCase().replace(/abo über|jahresabo|abonnement|\(zahlungsdienst\)|zahlungsdienst|\babo\b/g,'').replace(/[^a-z0-9äöüß]/g,'');
const mcClean=t=>String(t||'').replace(/^Abo über\s*/i,'').replace(/[„“"]/g,'').replace(/\s*\(Zahlungsdienst\)/i,'').trim();
// Treffer in Finanzen: nur Abos (keine Raten), erst exakter Name, sonst genau EIN eindeutiger Treffer; im Zweifel nichts automatisch
function mcFind(x){const tab=x.per=='jahr'?'jaehrlich':'monat';
 const L=D.fin.monat.filter(f=>!f.bis).map(f=>[f,'monat']).concat(D.fin.jaehrlich.map(f=>[f,'jaehrlich']));
 const ok=e=>!x.per||x.art!='abo'||e[1]==tab?e:'?';   // Monat/Jahr passt nicht → nicht automatisch
 if(x.fin){const e=L.find(([f])=>f.name==x.fin);if(e)return ok(e)}
 const a=mcNorm(x.name||x.t);if(!a)return null;
 const ex=L.filter(([f])=>mcNorm(f.name)===a);if(ex.length==1)return ok(ex[0]);if(ex.length>1)return '?';
 const fz=L.filter(([f])=>{const b=mcNorm(f.name);return b.length>=4&&a.length>=4&&(a.startsWith(b)||b.startsWith(a))});
 if(fz.length==1)return ok(fz[0]);if(fz.length>1)return '?';
 // kein Treffer: bei sehr kurzen Namen oder ähnlich klingenden Einträgen lieber Kevin fragen
 if(a.length<4||L.some(([f])=>{const b=mcNorm(f.name);return b.length>=3&&(a.includes(b)||b.includes(a))}))return '?';
 return null}
function mcAuto(fromSync){if(!D.mcheck)return 0;let n=0;
 mcOpen().forEach(x=>{if(x.noauto||x.to!='fin')return;
  if(x.art=='abo'&&x.amt&&x.per){const hit=mcFind(x);if(hit=='?')return;
   if(hit){const [f]=hit;x.how='schon';if(Math.abs((+f.b||0)-x.amt)>0.05){x.prev=f.b;f.b=x.amt;x.how='preis'}if(f.end&&x.d&&x.d>f.end){x.prevEnd=f.end;delete f.end;x.how='wieder'}x.fid=f.id}
   else{const o={id:5e12+x.id,on:true,name:x.name||mcClean(x.t),b:x.amt,tag:x.tag||'',zahl:x.zahl||''};   // feste ID → zwei Geräte erzeugen denselben Eintrag
    if(D.fin.monat.concat(D.fin.jaehrlich).some(f=>f.id==o.id))return;
    if(x.per=='jahr')D.fin.jaehrlich.push(o);else{o.cat='Abos';o.bis=null;D.fin.monat.push(o)}x.fid=o.id;x.fname=o.name;x.how='neu'}
   x.st='ok';x.auto=1;x.dd=T0;n++}
  else if(x.art=='kuendigung'){const hit=mcFind(x);if(!hit||hit=='?')return;const [f]=hit;x.prevEnd=f.end||'';f.end=x.d||T0;x.fid=f.id;x.how='ende';x.st='ok';x.auto=1;x.dd=T0;n++}});
 if(n&&!fromSync)save();return n}
// ↩: nur zurückdrehen, was seitdem nicht von Hand geändert wurde
function mcUndo(x){const L=D.fin.monat.concat(D.fin.jaehrlich),f=L.find(i=>i.id==x.fid);
 if(x.auto&&f){
  if(x.how=='neu'){if(f.name===x.fname&&Math.abs((+f.b||0)-x.amt)<0.01){D.fin.monat=D.fin.monat.filter(i=>i!==f);D.fin.jaehrlich=D.fin.jaehrlich.filter(i=>i!==f)}}
  else{if(x.prev!=null&&Math.abs((+f.b||0)-x.amt)<0.01)f.b=x.prev;
   if(x.how=='ende'&&f.end===(x.d||f.end)){if(x.prevEnd)f.end=x.prevEnd;else delete f.end}
   if(x.how=='wieder'&&x.prevEnd&&!f.end)f.end=x.prevEnd}}
 x.noauto=1;['auto','fid','fname','how','prev','prevEnd'].forEach(k=>delete x[k])}
const mcDup=x=>{const n=s=>String(s||'').toLowerCase().replace(/[^a-z0-9äöüß]/g,'');const a=n(x.t);return a.length>2&&D.fin.monat.concat(D.fin.jaehrlich).some(f=>{const b=n(f.name);return b.length>2&&(a.includes(b)||b.includes(a))})};
// Kevin 01.12.: Mail-Check folgt dem Konto-Filter oben (und der Suche)
let mcSel=null,mcHit=null;
const mcAccOk=x=>!mcSel||String(x.acc||'').trim().toLowerCase()==String(mcSel.addr||'').trim().toLowerCase();
const mcVis=()=>mcOpen().filter(x=>mcAccOk(x)&&(!mcHit||mcHit({t:x.t,from:x.from,txt:x.why})));
function mcAbos(){return mcVis().filter(x=>x.art=='abo'&&x.amt&&x.per&&!mcDup(x))}
function mcCard(q,selA,hit){mcSel=selA||null;mcHit=q?hit:null;const all=mcOpen(),O=mcVis(),other=all.length-O.length,done=mcList().filter(x=>x.st!='neu'&&x.t&&mcAccOk(x)).sort((a,b)=>(b.dd||'').localeCompare(a.dd||'')).slice(0,15);if(!all.length&&!mcList().some(x=>x.st!='neu'&&x.t))return '';
 const ab=mcAbos();
 const wk=new Date(TODAY);wk.setDate(wk.getDate()-7);const au=mcList().filter(x=>x.auto&&x.t&&x.dd>=iso(wk)&&mcAccOk(x));
 const rank={frist:0,rechnung:1,zahlung:2,termin:3,abo:4,kuendigung:4,warten:5,aufgabe:6,wichtig:7};
 const L=O.slice().sort((a,b)=>(rank[a.art]-rank[b.art])||((a.d||'9')<(b.d||'9')?-1:(a.d||'9')>(b.d||'9')?1:0)||(b.at||'').localeCompare(a.at||''));
 const when=x=>{const d=x.at?new Date(x.at):null;return d&&!isNaN(d)?pad(d.getDate())+'.'+pad(d.getMonth()+1)+'.'+String(d.getFullYear()).slice(2):''};
 const row=x=>{const [ic,nm]=MCK[x.art]||MCK.wichtig;return `<div class="mcrow" data-mcid="${x.id}"><div class="mch"><i>${ic}</i><b>${esc(x.t)}</b>${x.amt?`<code>${eur(x.amt)}${x.per=='monat'?' / Monat':x.per=='jahr'?' / Jahr':''}</code>`:''}</div>
  ${x.why?`<small>${esc(x.why)}</small>`:''}<div class="mcmeta"><span class="chip">${nm}</span>${x.art=='abo'&&mcDup(x)?'<span class="mcin">✓ steht schon in Finanzen</span>':''}${x.d?`<span>📆 ${esc(fd(x.d))}</span>`:''}${x.from?`<span>${esc(x.from)}</span>`:''}${x.acc?`<span>${esc(mShort(x.acc))}</span>`:''}${when(x)?`<span>Mail ${when(x)}</span>`:''}</div>
  <div class="mcbtn">${['fin','todo','cal','wait'].map(t=>`<button class="btn s ${t==x.to?'':'g'}" data-mcgo="${x.id}:${t}">→ ${MCT[t]}</button>`).join('')}${x.mid||x.link?`<button class="btn g s" data-mcm="${x.id}">✉ Mail</button>`:''}<button class="btn g s mcx" data-mcx="${x.id}">Verwerfen</button></div></div>`};
 const drow=x=>`<div class="mcdone"><span>${x.st=='ok'?(x.auto?MCA[x.how]||'🤖 automatisch':'✓ '+(MCT[x.to]||'')):'✕ verworfen'}</span><b>${esc(x.t)}</b><button class="btn g s" data-mcu="${x.id}">↩ zurück</button></div>`;
 return `<section class="mcsec" style="--c:#ffb020"><div class="mcsh"><i class="mgi">📥</i><div><b>Mail-Check</b><small>${selA?`nur <span style="color:${selA.c}">${esc(selA.addr)}</span>`:'alle Konten'}${q?' · passend zur Suche':''}</small></div>${O.length?`<span class="mnew">${O.length} zu prüfen</span>`:'<em>✓</em>'}</div><div class="card mccard"><div class="mbody">
  <p class="sub" style="margin:0 0 10px">Wichtiges aus deinen Mails (Zahlungen, Fristen, Termine, Aufgaben). Du entscheidest: übernehmen, wohin du willst, oder verwerfen. Der hervorgehobene Knopf ist mein Vorschlag. Abos und Kündigungen trage ich selbst in Finanzen ein – mit ↩ machst du das rückgängig.</p>
  ${au.length?`<div class="mcauto"><b>🤖 Automatisch erledigt (letzte 7 Tage)</b>${au.map(x=>`<div><span>${x.how=='ende'?'🛑':'🔁'} ${esc(x.name||mcClean(x.t))}${x.amt?' – '+eur(x.amt)+(x.per=='jahr'?'/Jahr':x.per=='monat'?'/Monat':''):''}</span><button class="btn g s" data-mcu="${x.id}" title="rückgängig">↩</button><small>${esc((MCA[x.how]||'').replace('🤖 ',''))}${x.prev!=null?' (vorher '+eur(x.prev)+')':''}${x.how=='ende'&&x.d?' ab '+esc(fd(x.d)):''}</small></div>`).join('')}</div>`:''}
  ${ab.length?`<button class="btn mcall" id="mcall">${Date.now()-mcBulk<6000?'Wirklich '+(ab.length==1?'1 Abo':ab.length+' Abos')+' in Finanzen eintragen? Nochmal tippen':(ab.length==1?'🔁 Das neue Abo':'🔁 Alle '+ab.length+' neuen Abos')+' in Finanzen übernehmen'}</button>`:''}
  ${L.map(row).join('')||`<div class="empty">${selA||q?'Hier nichts zu prüfen ✓':'Alles geprüft ✓'}</div>`}${other>0?`<p class="sub mcother">${other==1?'1 weiterer Eintrag':other+' weitere Einträge'} ${selA?'in anderen Konten':''}${selA&&q?' bzw. ':''}${q?'passt nicht zur Suche':''} – ${selA?'oben „Alle“ antippen':'Suche leeren'}, um ${other==1?'ihn':'sie'} zu sehen.</p>`:''}
  ${done.length?`<button class="mmore" id="mcsd">${mcShowDone?'Entschiedene ausblenden':'Zuletzt entschieden ('+done.length+')'}</button>${mcShowDone?done.map(drow).join(''):''}`:''}</div></div></section>`}
function mcBind(box,h,A){const re=()=>mRes(h,A),one=id=>mcList().find(x=>x.id==id);
 box.querySelectorAll('[data-mcgo]').forEach(b=>b.onclick=()=>{const [id,to]=b.dataset.mcgo.split(':'),x=one(+id);if(x)mcGo(x,to)});
 box.querySelectorAll('[data-mcx]').forEach(b=>b.onclick=()=>{const x=one(+b.dataset.mcx);if(!x)return;x.st='weg';x.dd=T0;save();re()});
 box.querySelectorAll('[data-mcu]').forEach(b=>b.onclick=()=>{const x=one(+b.dataset.mcu);if(!x)return;mcUndo(x);x.st='neu';delete x.dd;save();re()});
 box.querySelectorAll('[data-mcm]').forEach(b=>b.onclick=()=>{const x=one(+b.dataset.mcm);if(!x)return;let hit=null;
  if(x.mid)(h.accounts||[]).forEach(a=>{const m=a.mails.concat(a.news).find(m=>mTid(m)==x.mid);if(m&&!hit)hit=Object.assign({},m,{a})});
  if(hit)mailSheet(hit);else if(x.link)window.open(x.link,'_blank','noopener');else if(x.mid){const a=(h.accounts||[]).find(a=>a.addr==x.acc);mailSheet({id:x.mid,t:x.t,from:x.from,at:Date.parse(x.at)||0,a:a||{addr:x.acc}})}});
 if($('mcsd'))$('mcsd').onclick=()=>{mcShowDone=!mcShowDone;re()};
 if($('mcall'))$('mcall').onclick=()=>{if(Date.now()-mcBulk>=6000){mcBulk=Date.now();re();setTimeout(()=>{if($('mcall')&&Date.now()-mcBulk>=6000)re()},6100);return}mcBulk=0;
  const t0=Date.now();mcAbos().forEach((x,i)=>{if(mcDup(x))return;const o={id:t0+i,on:true,name:x.t,b:x.amt,tag:x.tag||'',zahl:x.zahl||''};if(x.per=='jahr')D.fin.jaehrlich.push(o);else{o.cat='Abos';o.bis=null;D.fin.monat.push(o)}x.st='ok';x.to='fin';x.dd=T0});save();re()};
}
const mTid=x=>x.id||((String(x.link||'').match(/#[a-z]+\/([0-9a-f]{10,})$/i)||[])[1])||'';
function mWhen(t){if(!t)return '';const d=new Date(t);return `${WD[d.getDay()]} ${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()} · ${pad(d.getHours())}:${pad(d.getMinutes())}`}
function mailFrame(html){   // Mail-HTML abgeschottet anzeigen: keine Skripte, Links gehen nach draußen
 const css='<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'none\'; object-src \'none\'; img-src https: data:; style-src \'unsafe-inline\' https:; font-src https: data:"><meta name="referrer" content="no-referrer"><base target="_blank"><style>html{margin:0;padding:0}body{margin:0;padding:10px;background:#fff;color:#111;zoom:'+fsGet()+';font:15px/1.45 -apple-system,Segoe UI,Roboto,Arial,sans-serif;word-wrap:break-word;overflow-wrap:anywhere}img{max-width:100%!important;height:auto!important}table{max-width:100%!important}pre{white-space:pre-wrap}</style>';
 return `<iframe class="mfr" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" srcdoc="${esc(css+html)}"></iframe>`}
function mailText(t){return `<div class="mtx">${esc(t).replace(/https?:\/\/[^\s<>"']+?(?=&gt;|&lt;|&quot;|[)\].,;!?]*(?:\s|$))/g,u=>`<a href="${u}" target="_blank" rel="noopener">${u}</a>`)}</div>`}
function mailThreadHtml(box,L){   // L = [{from,at,html,text,files}]
 const one=(m,open)=>{const body=m.html?mailFrame(m.html):mailText(m.text||m.snip||''),fl=(m.files||[]).length?`<div class="mfiles">📎 ${m.files.map(esc).join(' · ')}</div>`:'';
  return L.length==1?body+fl:`<details class="mmsg"${open?' open':''}><summary><b>${esc((m.from||'').replace(/\s*<.*>$/,'').replace(/^"|"$/g,''))}</b><small>${mWhen(m.at)}</small></summary>${body}${fl}</details>`};
 box.innerHTML=(L.length>1?`<p class="sub" style="margin:0 0 6px">${L.length} Nachrichten in dieser Unterhaltung – die neueste ist offen.</p>`:'')+L.map((m,i)=>one(m,i==L.length-1)).join('');
 const fit=(f,shrink)=>{try{const d=f.contentDocument;if(!d||!d.body)return;if(shrink)f.style.height='40px';f.style.height=Math.min(Math.max(d.documentElement.scrollHeight+4,80),20000)+'px'}catch(e){}};
 box.querySelectorAll('iframe.mfr').forEach(f=>{f.addEventListener('load',()=>{fit(f,1);try{if(window.ResizeObserver)new ResizeObserver(()=>fit(f)).observe(f.contentDocument.body)}catch(e){}});setTimeout(()=>fit(f),400)});
 box.querySelectorAll('details.mmsg').forEach(d=>d.addEventListener('toggle',()=>d.querySelectorAll('iframe.mfr').forEach(f=>fit(f))));
 const last=box.querySelector('details.mmsg[open]');if(last)last.scrollIntoView({block:'start'});
}
function mailSheet(x){
 const cur=mailSheet.cur={},a=x.a||{},tid=mTid(x),gm=x.link?`<a class="btn g s" href="${esc(x.link)}" target="_blank" rel="noopener">In Gmail öffnen ↗</a>`:'';
 const pre=x.txt?mailText(x.txt+' …'):'';
 sheet(`<div class="row"><b style="font-size:calc(13px*var(--fs,1));color:var(--mu)">✉ ${esc(a.addr||'')}</b><button class="x" id="cl">✕</button></div>
 <div class="mread"><h3>${esc(x.t||'(ohne Betreff)')}</h3>
  <div class="mmeta"><b>${esc(x.from||'')}</b>${x.fa&&x.fa!=x.from?` <span>&lt;${esc(x.fa)}&gt;</span>`:''}<small>${mWhen(x.at)}</small></div>
  <div id="mbd">${tid?'<div class="empty">Lade Mail …</div>':(pre||'<div class="empty">Keine Vorschau vorhanden.</div>')}</div>
  <div class="mact">${gm}</div></div>`);
 $('sh').classList.add('mwide');
 $('cl').onclick=()=>{close();render()};
 const note=t=>`<p class="sub mnote">${t}</p>`;
 if(!tid){if(!a.live)$('mbd').insertAdjacentHTML('beforeend',note('Den ganzen Text siehst du über „In Gmail öffnen“.'));return}
 const mine=()=>mailSheet.cur===cur&&$('mbd')&&$('ov').classList.contains('on');
 if(a.live){
  if(x.un)LOS.gmailOpenRead(tid).then(()=>{x.un=false;mRedraw=true}).catch(()=>{});
  LOS.gmailThread(tid).then(L=>{if(!mine())return;if(!L.length){$('mbd').innerHTML='<div class="empty">Mail nicht gefunden – vielleicht gelöscht.</div>';return}mailThreadHtml($('mbd'),L)})
  .catch(e=>{if(mine())$('mbd').innerHTML=`<div class="empty">${e&&e.auth?'Google-Verbindung abgelaufen – oben bei ☁ neu verbinden.':'Mail konnte nicht geladen werden ('+esc((e&&e.message)||'Fehler')+').'}</div>`+pre});
  return;
 }
 // andere Konten: ganzer Text aus „Mail-Texte – <adresse>.json“ (Mail-Skript Version 4)
 const noPre=pre||'<div class="empty">Keine Vorschau vorhanden.</div>';
 if(mCat(x)=='sec'){$('mbd').innerHTML=noPre+note('Sicherheitsmail (Codes, Anmelde-Links) – die gibt es aus Sicherheitsgründen nur in Gmail.');return}
 (LOS.mailTexts?LOS.mailTexts(a.addr,tid):Promise.resolve(undefined)).then(r=>{if(!mine())return;const e=r&&r.e;
  if(e&&e.n&&e.n.length&&e.n.some(n=>n.txt)){mailThreadHtml($('mbd'),e.n.map(n=>({from:n.from,at:Date.parse(n.d)||0,html:'',text:n.txt,files:[]})));
   if(x.at&&Date.parse(e.h)<x.at-60000)$('mbd').insertAdjacentHTML('beforeend',note('Die neueste Antwort ist hier noch nicht dabei – kommt beim nächsten Lauf des Mail-Skripts (alle 2 Stunden). Bis dahin über „In Gmail öffnen“.'));return}
  const old=x.at&&x.at<Date.now()-((r&&r.tage)||30)*864e5;
  $('mbd').innerHTML=noPre+note(e&&e.sicher?'Sicherheitsmail (Codes, Anmelde-Links) – die gibt es aus Sicherheitsgründen nur in Gmail.':!r?'Für dieses Konto ist der ganze Text noch nicht da – das Mail-Skript holt ihn beim nächsten Lauf (alle 2 Stunden). Bis dahin über „In Gmail öffnen“.':old?'Den ganzen Text speichert das Mail-Skript nur für Mails der letzten '+((r&&r.tage)||30)+' Tage. Ältere öffnest du über „In Gmail öffnen“.':'Der ganze Text dieser Mail ist noch nicht da – kommt beim nächsten Lauf des Mail-Skripts (alle 2 Stunden). Bis dahin über „In Gmail öffnen“.')})
 .catch(e=>{if(mine())$('mbd').innerHTML=noPre+note(e&&e.auth?'Google-Verbindung abgelaufen – oben bei ☁ neu verbinden.':'Ganzer Text konnte nicht geladen werden – über „In Gmail öffnen“ geht es immer.')});
}
let mLoading=false,mRedraw=false;
setInterval(()=>{if(mRedraw&&view=='mails'&&!$('ov').classList.contains('on')&&!(document.activeElement&&document.activeElement.id=='mq')){mRedraw=false;vMails(false)}},1000);
function mailLoad(force){if(mLoading||!LOS.mailHub||!(LOS.hasTok&&LOS.hasTok()))return;mLoading=true;const msg=t=>{const e=$('mmsg');if(e)e.textContent=t;else if(view=='mails'&&!LOS.mailCache())$('v').innerHTML=`<div class="card"><div class="empty">${esc(t)}</div></div>`};msg(force?'Lade alle Konten …':'');
 const before=JSON.stringify(LOS.mailCache&&LOS.mailCache());
 LOS.mailHub(force,(t,partial)=>{if(partial)mRedraw=true;else msg(t)}).then(h=>{mLoading=false;if(view!='mails')return;const ch=JSON.stringify(h)!=before;if(ch||force){const typing=document.activeElement&&document.activeElement.id=='mq';if(!$('ov').classList.contains('on')&&!typing)vMails(false);else mRedraw=true;if(force)msg('✓ Aktuell')}})
 .catch(e=>{mLoading=false;msg(e&&e.auth?'Google-Verbindung abgelaufen – bitte oben bei ☁ neu verbinden':e&&/VAULT/.test(e.code||'')?'Vault nicht gefunden – oben bei ☁ nachsehen':'Mails konnten nicht geladen werden: '+((e&&e.message)||e))})}

/* ---------- Schriftgröße (0.45): pro Gerät einstellbar. Liegt nur im Gerät (localStorage), nicht im Vault –
   so haben Handy, PC, Laptop, Mac und Mac-Widget jeweils ihre eigene Größe. Wirkt über --fs auf alle font-size im CSS. ---------- */
const FSK='lifeos-fs',FSMIN=.8,FSMAX=1.6;
let fsCur=(()=>{try{const f=parseFloat(localStorage.getItem(FSK));return f>=.7&&f<=1.7?f:1}catch(e){return 1}})();   // aktueller Wert auch im Arbeitsspeicher, falls das Gerät nichts speichern darf
const fsGet=()=>fsCur;
function fsSet(f){f=fsCur=Math.max(FSMIN,Math.min(FSMAX,Math.round(f*10)/10));try{if(f==1)localStorage.removeItem(FSK);else localStorage.setItem(FSK,String(f))}catch(e){}
 const h=document.documentElement;h.style.setProperty('--fs',f);h.classList.toggle('fsbig',f>1);return f}
/* ---------- Farben (Farbwähler) ---------- */
const DEF={bg:'#040a0e',panel:'#0e161b',item:'#121c22',line:'#1c2a30',br:'#3b4b53',tx:'#e8f1f4',mu:'#5d7178',cy:'#4db7df',cy2:'#87b8a8',amb:'#e6c273',ok:'#4fae6e',p1:'#d97a7a',p2:'#8fd1b4',p3:'#7fb8e6',
 hub:{musik:'#e05a5a',projekte:'#7fd3c4',finanzen:'#4fc28a',todos:'#e8a04a',kalender:'#a98bea',leben:'#4db7df',warten:'#e39ab8'}};
const PRESETS={
 'RONE':{bg:'#0e0e10',panel:'#161618',item:'#1c1c1f',line:'#27272b',br:'#3a3a40',tx:'#f3f3f5',mu:'#74747e',cy:'#33c4ea',cy2:'#ff4f9a',amb:'#f5c84c',ok:'#3ddc84',p1:'#ff5c8a',p2:'#f5c84c',p3:'#33c4ea',
  hub:{musik:'#ff4f9a',projekte:'#9b7bff',finanzen:'#3ddc84',todos:'#f5c84c',kalender:'#33c4ea',leben:'#2fd4c0',warten:'#ff8a5c'}},
 'Dominik':{},
 'Gold Night':{cy:'#e6c273',cy2:'#e6c273',amb:'#4db7df',br:'#4a4636',line:'#2a2a24',panel:'#12120f',bg:'#080806',item:'#191813'},
 'Matrix':{cy:'#4fd18b',cy2:'#9fe0b5',amb:'#c8f06a',br:'#2f4a3a',line:'#173022',panel:'#0b1510',bg:'#030805',item:'#0f1d15',ok:'#4fd18b'},
 'Sunset':{cy:'#ff8a5c',cy2:'#f3b27a',amb:'#ffd36b',br:'#4d3a36',line:'#2b201e',panel:'#161012',bg:'#0a0607',item:'#1d1517'},
 'Neon Mac':{bg:'#05040b',panel:'#0c0917',item:'#130e22',line:'#231a3b',br:'#4b3a75',tx:'#f1ecfc',mu:'#8579a3',cy:'#c46bff',cy2:'#8f7dff',amb:'#ff5fcf',ok:'#5fd6c0',p1:'#ff5f9e',p2:'#b49cff',p3:'#7d93ff',
  hub:{musik:'#ff4fa8',projekte:'#9a7bff',finanzen:'#5fd6c0',todos:'#ff8bdc',kalender:'#6f86ff',leben:'#c46bff',warten:'#e6a0ff'}},
 'Ice':{cy:'#9fd8ff',cy2:'#c7e6f5',amb:'#ffffff',br:'#41505c',line:'#1f2a33',panel:'#0d141a',bg:'#05090d',item:'#131c24'}};
const TH=()=>{const t=D.theme||{};return Object.assign({},DEF,t,{hub:Object.assign({},DEF.hub,t.hub||{})})};
function rgb(c){const n=parseInt(c.slice(1),16);return `${n>>16},${n>>8&255},${n&255}`}
function applyTheme(){const t=TH(),s=document.documentElement.style;['bg','panel','item','line','br','tx','mu','cy','cy2','amb','ok','p1','p2','p3'].forEach(k=>s.setProperty('--'+k,t[k]));s.setProperty('--cyRGB',rgb(t.cy));Object.keys(t.hub).forEach(k=>s.setProperty('--h-'+k,t.hub[k]));s.setProperty('--red',t.p1);s.setProperty('--ac2',t.p2)}
const PC=p=>TH()['p'+p]||TH().p2;
function hexA(c,a){const n=parseInt(c.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`}
const ACOL={musik:'#b3a1f0',lernen:'#7fb8e6',projekte:'#7fd3c4',labor:'#8fd1b4',finanzen:'#e6c273',gesundheit:'#e0a372',ich:'#e39ab8',liebe:'#d97a7a',familie:'#e8b48a',zukunft:'#93a8e8'};
let capArea=null;

/* ---------- Neural Nexus (Netz wie bei Dominik) ---------- */
const NX={sel:null,k:0,hits:[],last:0,hover:null,dust:Array.from({length:70},()=>[Math.random(),Math.random(),Math.random()*6,Math.random()*.6+.2])};
const ease=v=>v<.5?2*v*v:1-Math.pow(-2*v+2,2)/2;
const short=(s,n)=>{s=String(s).replace(/^[^\wÄÖÜäöü]+/u,'').trim();return s.length>n?s.slice(0,n-1)+'…':s};
const todayIdx=(TODAY.getDay()+6)%7;
const habDone=h=>!!((D.hlog[WK]||{})[h.id]||[])[todayIdx];
function MODS(){const t=TH(),H=t.hub,o=open(),ev=EVX().filter(e=>days(e.e||e.d)>=0).sort((a,b)=>a.d.localeCompare(b.d)),f=ftot(),
 gig=ev.find(e=>e.gig),hd=D.habits.filter(habDone).length,gAvg=Math.round(D.goals.reduce((s,g)=>s+g.p,0)/(D.goals.length||1)),low=[...D.areas].sort((a,b)=>a.s-b.s);
 const K=id=>(D.kpis.find(k=>k.id==id)||{}).v||'–';
 return [
 {id:'musik',n:'MUSIK',c:H.musik,pos:[-.36,-.68],sub:gig?`Gig in ${days(gig.d)} T.`:'Studio',kids:[{n:'SONGS',s:SG().filter(sFoc).length+' im Fokus'},{n:'INSTAGRAM',s:K('ig')},{n:'BEATPORT',s:K('bp')},{n:'NÄCHSTER GIG',s:gig?short(gig.t.split(/[,–]/)[0],14)+' · '+days(gig.d)+' T.':'–'}],
  items:()=>[...SG().filter(sFoc).sort(sSort).map(x=>({t:'♫ '+x.t+' · '+SST[x.st][0],s:sNext(x),c:H.musik,go:()=>songSheet(x.id)})),...EVX().filter(e=>(e.gig||e.dl)&&days(e.d)>=0).map(e=>({t:e.t,s:fd(e.d),c:e.gig?H.musik:t.p1,go:()=>evSheet(e.id)})),...D.kpis.map(k=>({t:k.l+': '+k.v,s:k.s,c:H.musik,go:()=>kpiSheet(k.id)}))]},
 {id:'projekte',n:'PROJEKTE',c:H.projekte,pos:[.36,-.68],sub:PJ('läuft').length+' laufen',kids:Object.keys(PG).map(k=>({n:PG[k][1],s:PJ(k).length+' Projekte',c:PGC(k,t),f:k})),
  items:()=>{const G=Object.keys(PG);if(!PG[NX.sub])return G.map(k=>({t:PG[k][0],s:PJ(k).length+' Projekte',c:PGC(k,t),go:()=>{NX.sub=k}}));
   const L=PJ(NX.sub).map(p=>({t:p.t,s:NX.sub=='fertig'?(p.rate?remo(p.rate)+' ':'☆ ')+short(p.rate?(p.lesson||'fertig'+(p.done?' · '+fd(p.done):'')):'Noch nicht bewertet – antippen',30):short((NX.sub=='queue'?PST[p.st][0]+(p.next?' · ':''):'')+(p.next||''),($('nexus')?.clientWidth||900)<560?30:34),c:p.st=='läuft'?t.ok:p.st=='bald'?t.cy:p.st=='idee'?t.amb:t.mu,go:()=>projSheet(p.id)}));
   const out=L.length?L.slice(0,14):[{t:'Gerade nichts hier',s:'',c:t.mu,go:()=>{NX.sub=null}}];if(L.length>14)out.push({t:'+ '+(L.length-14)+' weitere',s:'alle anzeigen',c:H.projekte,go:()=>{location.hash='#projekte'}});
   return out}},
 {id:'finanzen',n:'FINANZEN',c:H.finanzen,pos:[.84,-.1],sub:Math.round(f.r)+' € frei',kids:[{n:'BLEIBT',s:Math.round(f.r)+' €'},{n:'FIXKOSTEN',s:Math.round(f.a)+' €'},{n:'RATEN',s:D.fin.monat.filter(x=>x.bis&&active(x)).length+' laufend'},{n:'EINNAHMEN',s:Math.round(f.e)+' €'}],
  items:()=>D.fin.monat.filter(active).sort((a,b)=>b.b-a.b).slice(0,9).map(x=>({t:x.name,s:eur(x.b),c:H.finanzen,go:()=>{location.hash='#finanzen'}}))},
 {id:'todos',n:'TO-DOS',c:H.todos,pos:[.56,.58],sub:o.length+' offen',kids:[1,2,3].map(p=>({n:['','HOCH','MITTEL','NIEDRIG'][p],s:o.filter(x=>x.p==p).length+' offen',c:PC(p),f:p})).concat([{n:'FÄLLIG',s:o.filter(x=>x.d&&days(x.d)<=2).length+' in 2 Tagen',c:t.p1,f:'due'}]),
  items:()=>{const L=[...D.todos.filter(x=>(!x.done||x._just)&&!sleeping(x)&&(!NX.sub||(NX.sub=='due'?(x.d&&days(x.d)<=2):x.p==NX.sub)))].sort((a,b)=>a.p-b.p||(a.d||'9').localeCompare(b.d||'9')).map(x=>({t:x.t,s:x.d?fd(x.d):'',c:PC(x.p),done:x.done,todo:x.id}));const out=L.slice(0,15);if(L.length>15)out.push({t:'+ '+(L.length-15)+' weitere',s:'alle anzeigen',c:H.todos,go:()=>{location.hash='#todos'}});return out.concat([{add:1}])}},
 {id:'kalender',n:'KALENDER',c:H.kalender,pos:[-.6,.52],sub:ev.filter(e=>days(e.d)==0||(e.e&&days(e.d)<=0)).length+' heute',kids:[{n:'HEUTE',s:ev.filter(e=>days(e.d)<=0).length+' Termine'},{n:'7 TAGE',s:ev.filter(e=>days(e.d)<=7).length+' Events'},{n:'SCHICHT',s:(SH[shift(T0)]||SH.frei)[0]}],
  items:()=>ev.slice(0,10).map(e=>({t:e.t,s:fd(e.d),c:e.gig?H.musik:e.dl?t.p1:H.kalender,go:()=>evSheet(e.id)}))},
 {id:'warten',n:'WARTE AUF',c:H.warten,pos:[0,.74],sub:(D.waits||[]).length+' offen',kids:[...(D.waits||[])].sort((a,b)=>(a.since||'9').localeCompare(b.since||'9')).slice(0,3).map(w=>({n:short(w.who,12).toUpperCase(),s:w.since?'seit '+since(w.since)+' T.':'seit ?'})),
  items:()=>(D.waits||[]).map(w=>({t:w.who+': '+w.what,s:w.since?'seit '+since(w.since)+' T.':'',c:H.warten,go:()=>waitSheet(w.id)}))},
 {id:'leben',n:'LEBEN',c:H.leben,pos:[-.86,-.1],sub:`Score ${score()}`,kids:low.slice(0,4).map(a=>({n:a.n.toUpperCase().slice(0,12),s:a.s+'/10',c:a.c})),
  items:()=>D.areas.map(a=>({t:a.n,s:a.s+'/10'+(rated(a.id).length?' · aus '+rated(a.id).length+' Projekt'+(rated(a.id).length>1?'en':''):'')+' · '+open().filter(x=>x.a==a.id).length+' offen',c:a.c,area:a.id}))}]}
function hexPath(x,cx,cy,r){x.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;const px=cx+r*Math.cos(a),py=cy+r*Math.sin(a);i?x.lineTo(px,py):x.moveTo(px,py)}x.closePath()}
function hexNode(x,X,Y,r,c,al,t,seed,big){const pul=.85+.15*Math.sin(t/900+seed);
 const g=x.createRadialGradient(X,Y,0,X,Y,r*2.6);g.addColorStop(0,hexA(c,.22*al*pul));g.addColorStop(1,hexA(c,0));x.fillStyle=g;x.beginPath();x.arc(X,Y,r*2.6,0,7);x.fill();
 hexPath(x,X,Y,r);x.fillStyle=`rgba(8,13,17,${.92*al})`;x.fill();x.strokeStyle=`rgba(200,215,220,${(big?.38:.28)*al})`;x.lineWidth=1;x.stroke();
 const cg=x.createRadialGradient(X,Y,0,X,Y,r*.62);cg.addColorStop(0,`rgba(255,255,255,${.95*al})`);cg.addColorStop(.35,hexA(c,al));cg.addColorStop(1,hexA(c,0));x.fillStyle=cg;x.beginPath();x.arc(X,Y,r*.62,0,7);x.fill()}
function curve(x0,y0,x1,y1,b){const mx=(x0+x1)/2,my=(y0+y1)/2,dx=x1-x0,dy=y1-y0;return[mx-dy*b,my+dx*b]}
function qpt(x0,y0,cx,cy,x1,y1,f){const u=1-f;return[u*u*x0+2*u*f*cx+f*f*x1,u*u*y0+2*u*f*cy+f*f*y1]}
/* ---------- Neural Nexus 0.30: Mindmap mit Fokus ----------
   Übersicht: jeder Bereich zeigt gleich seine Zahlen daneben.
   1 Klick auf einen Bereich: er rückt in die Mitte, alle Einträge als lesbare Äste (kein Zoomen nötig).
   Zurück: Mitte antippen, Esc oder „Übersicht“ in der Leiste. Mausrad/Ziehen = nur noch optional. */
const NXO=['musik','projekte','finanzen','todos','warten','kalender','leben'],NXA=[-115,-65,-13,39,90,141,193],NXAM=[-130,-50,0,35,90,145,180];
const NXP={musik:'#musik',projekte:'#projekte',finanzen:'#finanzen',todos:'#todos',kalender:'#kalender'};
const G={nodes:[],by:{},st:{},cam:{x:0,y:0,k:1},ct:null,W:0,H:0,Hn:0,Hb:0,hover:null,hl:null,hits:[],drag:null,ptr:new Map(),pinch:null,moved:false,dirty:true,mx:-1,my:-1,lay:''};
const nxF=()=>{const n=NX.sel&&G.by[NX.sel];return n&&n.d==1?n:null};
function nxTree(){const t=TH(),H=t.hub,M=MODS(),o=open(),ev=EVX().filter(e=>days(e.e||e.d)>=0).sort((a,b)=>a.d.localeCompare(b.d)),L=[];
 const add=(key,par,d,n,s,c,act,extra)=>{L.push(Object.assign({key,par,d,n,s:s||'',c,act},extra||{}))};
 add('root',null,0,'LIFE SCORE',String(score()),t.amb,{fit:1});
 M.forEach(m=>add(m.id,'root',1,m.n,m.sub,m.c,{zoom:1}));
 /* Musik */
 add('mu:tr','musik',2,'Songs',SG().filter(sFoc).length+' im Fokus',H.musik,{zoom:1});
 SG().filter(sFoc).sort(sSort).forEach(x=>add('tr:'+x.id,'mu:tr',3,x.t+' · '+SST[x.st][0],sNext(x),H.musik,{go:()=>songSheet(x.id)}));
 const gd=EVX().filter(e=>(e.gig||e.dl)&&days(e.d)>=0);add('mu:gig','musik',2,'Gigs & Deadlines',gd.length+' anstehend',t.p1,{zoom:1});
 gd.forEach(e=>add('mg:'+e.id,'mu:gig',3,e.t,fd(e.d),e.gig?H.musik:t.p1,{go:()=>evSheet(e.id)}));
 add('mu:kpi','musik',2,'Zahlen',D.kpis.length+' Werte',H.musik,{zoom:1});
 D.kpis.forEach(k=>add('kp:'+k.id,'mu:kpi',3,k.l+': '+k.v,k.s,H.musik,{go:()=>kpiSheet(k.id)}));
 /* Projekte */
 Object.keys(PG).forEach(g=>{const P=PJ(g);add('pj:'+g,'projekte',2,PG[g][0].replace(/^\S+\s/,''),P.length+' Projekte',PGC(g,t),{zoom:1});
  P.forEach(p=>add('p:'+p.id,'pj:'+g,3,p.t,p.next||PST[p.st][0],p.st=='läuft'?t.ok:p.st=='bald'?t.cy:p.st=='idee'?t.amb:t.mu,{go:()=>projSheet(p.id)}))});
 /* Finanzen */
 const F=D.fin,fa=F.monat.filter(active),f=ftot();
 add('fi:fix','finanzen',2,'Fixkosten',Math.round(f.a)+' € / Monat',H.finanzen,{zoom:1});
 fa.filter(x=>!x.bis).sort((a,b)=>b.b-a.b).forEach(x=>add('fm:'+x.id,'fi:fix',3,x.name,eur(x.b),H.finanzen,{go:()=>finSheet(x.id,'monat')}));
 const ra=fa.filter(x=>x.bis);add('fi:rat','finanzen',2,'Raten',ra.length+' laufend',t.amb,{zoom:1});
 ra.forEach(x=>add('fr:'+x.id,'fi:rat',3,x.name,eur(x.b)+' · bis '+fmtBis(x.bis),t.amb,{go:()=>finSheet(x.id,'monat')}));
 add('fi:ein','finanzen',2,'Einnahmen',Math.round(f.e)+' €',t.ok,{zoom:1});
 F.einnahmen.filter(active).forEach(x=>add('fe:'+x.id,'fi:ein',3,x.name,eur(x.b),t.ok,{go:()=>finSheet(x.id,'einnahmen')}));
 /* To-dos */
 [1,2,3].forEach(p=>{const T=o.filter(x=>x.p==p).sort((a,b)=>(a.d||'9').localeCompare(b.d||'9'));add('td:'+p,'todos',2,['','Hoch','Mittel','Niedrig'][p],T.length+' offen',PC(p),{zoom:1});
  T.forEach(x=>add('t:'+x.id,'td:'+p,3,x.t,x.d?fd(x.d):'',PC(p),{go:()=>todoSheet(x.id)}))});
 /* Kalender */
 const wk=ev.filter(e=>days(e.d)<=7),lt=ev.filter(e=>days(e.d)>7);
 add('ka:w','kalender',2,'Nächste 7 Tage',wk.length+(wk.length==1?' Termin':' Termine'),H.kalender,{zoom:1});
 wk.forEach(e=>add('e:'+e.id,'ka:w',3,e.t,fd(e.d),e.gig?H.musik:e.dl?t.p1:H.kalender,{go:()=>evSheet(e.id)}));
 add('ka:l','kalender',2,'Später',(n=>n+(n==1?' Termin':' Termine'))(ev.filter(e=>days(e.d)>7).length),H.kalender,{zoom:1});
 lt.forEach(e=>add('e:'+e.id,'ka:l',3,e.t,fd(e.d),e.gig?H.musik:e.dl?t.p1:H.kalender,{go:()=>evSheet(e.id)}));
 /* Warte auf + Leben: Punkte direkt am Bereich */
 (D.waits||[]).forEach(w=>add('w:'+w.id,'warten',3,w.who+': '+w.what,w.since?'seit '+since(w.since)+' T.':'',H.warten,{go:()=>waitSheet(w.id)}));
 D.areas.forEach(a=>add('a:'+a.id,'leben',3,a.n,a.s+'/10',a.c,{go:()=>rateSheet(a.id)}));
 return L}
/* Baum aufbereiten: Kinder verknüpfen, sehr lange Listen kürzen (Rest als „+N weitere“) */
function nxBuild(){const L=nxTree(),by={},T=TH(),CAP=25,out=[];
 L.forEach(n=>{by[n.key]=n;n.kids=[]});L.forEach(n=>{n.parent=by[n.par]||null;if(n.parent)n.parent.kids.push(n)});
 L.forEach(n=>{if(n.cut)return;out.push(n);
  if(n.d<3&&n.kids.length>CAP&&n.kids.every(c=>c.d==3)){const rest=n.kids.slice(CAP);rest.forEach(c=>{c.cut=1;delete by[c.key]});
   const hub=n.d==1?n:n.parent,pg=NXP[hub.key],m={key:'more:'+n.key,par:n.key,d:3,n:'+ '+rest.length+' weitere',s:pg?'alle anzeigen →':'',c:T.mu,act:pg?{go:()=>{location.hash=pg}}:{},kids:[],parent:n,more:1};
   n.kids=n.kids.slice(0,CAP).concat(m);by[m.key]=m;out.push(m)}});
 G.nodes=out;G.by=by;G.lay=''}
const nxHub=n=>n.d<=1?n:n.parent.d==1?n.parent:n.parent.parent;
/* Übersicht: Position eines Bereichs auf dem Ring */
const MC=document.createElement('canvas').getContext('2d'),NXF="'Plus Jakarta Sans',Inter,system-ui,sans-serif";
function nxPill(n,SM){const cnt=n.kids.filter(k=>!k.more).length+(n.kids.some(k=>k.more)?+(n.kids.find(k=>k.more).n.replace(/\D/g,'')):0);MC.font=`700 ${SM?11.5:12.5}px ${NXF}`;return{cnt,w:MC.measureText(n.n+'  '+cnt).width+(SM?18:22)}}
function nxOv(i){const W=G.W,H=G.Hb,SM=W<900,a=(SM?NXAM:NXA)[i]*Math.PI/180,rx=SM?Math.min(W/2-70,290):Math.min(W/2-200,360),ry=SM?H/2-(W<600?112:130):H/2-130;return[Math.cos(a)*rx,Math.abs(Math.sin(a))<1e-6?0:Math.sin(a)*ry]}
/* Zielpositionen für den aktuellen Modus berechnen */
function nxLayout(){const W=G.W,SM=W<600,CO=W<900,f=nxF(),root=G.by.root,T=TH();if(!root||!W)return;
 G.nodes.forEach(n=>{n.ta=0;n.side=1});if(G.hl&&(!f||!G.by[G.hl]||nxHub(G.by[G.hl])!==f))G.hl=null;
 NXO.forEach((id,i)=>{const n=G.by[id];if(!n)return;const[x,y]=nxOv(i);n.ox=x;n.oy=y;const deg=NXA[i]>180?NXA[i]-360:NXA[i];
  n.blk=CO?(y<-1?'up':'down'):(deg>-135&&deg<-45?'up':deg>=-45&&deg<=45?'right':deg>45&&deg<135?'down':'left');
  const cap=SM||n.blk=='down'?3:4;let src=n.kids.filter(c=>c.d==2).map(c=>({t:c.n,v:c.s,c:c.c,key:c.key}));
  if(!src.length){let K=n.kids.filter(c=>!c.more);const num=s=>parseFloat(String(s).replace(/[^\d.,-]/g,'').replace(',','.'))||0;
   if(id=='leben')K=[...K].sort((a,b)=>num(a.s)-num(b.s));if(id=='warten')K=[...K].sort((a,b)=>num(b.s)-num(a.s));
   const sh=K.length>cap?cap-1:cap;src=K.slice(0,sh).map(c=>({t:c.n,v:c.s,c:c.c,key:c.key,leaf:1}));if(K.length>sh)src.push({t:'+ '+(K.length-sh)+' weitere',v:'',c:T.mu,more:1})}
  n.lines=src.slice(0,cap)});
 if(!f){root.tx=0;root.ty=0;root.ta=1;NXO.forEach(id=>{const n=G.by[id];if(n){n.tx=n.ox;n.ty=n.oy;n.ta=1}});
  G.nodes.forEach(n=>{if(n.d>=2){const h=nxHub(n);n.tx=h.tx;n.ty=h.ty}});G.Hn=G.Hb;return}
 /* Fokus: Bereich in die Mitte, Gruppen und Einträge als Äste links/rechts (Handy: alles rechts untereinander) */
 root.tx=0;root.ty=0;NXO.forEach(id=>{const n=G.by[id];if(n&&n!==f){n.tx=n.ox*1.7;n.ty=n.oy*1.7}});
 const groups=f.kids.filter(c=>c.d==2),direct=f.kids.filter(c=>c.d==3);groups.forEach(g=>{g.pw=nxPill(g,SM).w});
 if(SM){const hx=-W/2+22,P=[];let y=50;
  groups.forEach(g=>{P.push([g,hx+16,y+12]);y+=30;g.kids.forEach(l=>{P.push([l,hx+36,y+12]);y+=24});y+=10});
  direct.forEach(l=>{P.push([l,hx+20,y+12]);y+=24});
  G.Hn=Math.max(320,y+14);const top=-G.Hn/2;Object.assign(f,{tx:hx,ty:top+26,ta:1});P.forEach(([n,X,Y])=>Object.assign(n,{tx:X,ty:top+Y,ta:1,side:1}));
  G.nodes.forEach(n=>{if(n.ta==0&&n.d>=2){n.tx=f.tx;n.ty=f.ty}});return}
 const rowH=22,gap=14;
 let blocks=groups.map(g=>({g,L:g.kids}));if(direct.length){const h=Math.ceil(direct.length/2);blocks=[{g:null,L:direct.slice(0,h)}];if(direct.length>h)blocks.push({g:null,L:direct.slice(h)})}
 const bh=b=>Math.max(1,b.L.length)*rowH+gap,sides=[[],[]],hs=[0,0];
 blocks.forEach(b=>{const s=hs[0]<=hs[1]?0:1;sides[s].push(b);hs[s]+=bh(b)});
 const need=Math.max(hs[0],hs[1])+56;G.Hn=Math.max(Math.min(G.Hb,440),need);
 const hx=0;f.tx=hx;f.ty=0;f.ta=1;
 const go=Math.min(140,W*.14),lo=go+Math.min(92,W*.095),dl=Math.min(120,W*.12);
 sides.forEach((S,si)=>{const dir=si?-1:1,X=o=>hx+dir*o;let y=-hs[si]/2+gap/2;
  S.forEach(b=>{const h0=bh(b),top=y;if(b.g){Object.assign(b.g,{tx:X(go),ty:top+(h0-gap)/2,ta:1,side:dir})}
   b.L.forEach((n,i)=>Object.assign(n,{tx:X(b.g?lo:dl),ty:top+i*rowH+rowH/2,ta:1,side:dir}));
   y+=h0})});
 G.nodes.forEach(n=>{if(n.ta==0&&n.d>=2){const h=nxHub(n);n.tx=h.tx;n.ty=h.ty}})}
/* Weiche Bewegung zu den Zielpositionen */
function nxStep(){let mv=false;const e=.2;G.nodes.forEach(n=>{let s=G.st[n.key];
  if(!s){const p=n.parent&&G.st[n.parent.key];s=G.st[n.key]={x:p?p.x:n.tx,y:p?p.y:n.ty,a:0}}n.S=s;
  const dx=n.tx-s.x,dy=n.ty-s.y,da=n.ta-s.a;if(Math.abs(dx)+Math.abs(dy)>.3||Math.abs(da)>.01){s.x+=dx*e;s.y+=dy*e;s.a+=da*e;mv=true}else{s.x=n.tx;s.y=n.ty;s.a=n.ta}});
 const dh=G.Hn-G.Hc;if(Math.abs(dh)>.5){G.Hc+=dh*e;mv=true}else G.Hc=G.Hn;
 if(G.ct){const c=G.cam,t=G.ct;c.x+=(t.x-c.x)*e;c.y+=(t.y-c.y)*e;c.k*=Math.pow(t.k/c.k,e);if(Math.abs(t.k/c.k-1)<.002&&Math.hypot(t.x-c.x,t.y-c.y)<.4){G.cam={x:t.x,y:t.y,k:t.k};G.ct=null}else mv=true}
 return mv}
function fitT(x,s,w){s=String(s||'');if(w<=10)return'';if(x.measureText(s).width<=w)return s;let lo=0,hi=s.length;while(lo<hi){const m=(lo+hi+1)>>1;x.measureText(s.slice(0,m)+'…').width<=w?lo=m:hi=m-1}return lo?s.slice(0,lo).trimEnd()+'…':''}
function rr(x,l,t,w,h,r){x.beginPath();x.moveTo(l+r,t);x.lineTo(l+w-r,t);x.quadraticCurveTo(l+w,t,l+w,t+r);x.lineTo(l+w,t+h-r);x.quadraticCurveTo(l+w,t+h,l+w-r,t+h);x.lineTo(l+r,t+h);x.quadraticCurveTo(l,t+h,l,t+h-r);x.lineTo(l,t+r);x.quadraticCurveTo(l,t,l+r,t);x.closePath()}
function sCurve(x,x0,y0,x1,y1){const m=(x1-x0)*.5;x.beginPath();x.moveTo(x0,y0);x.bezierCurveTo(x0+m,y0,x1-m,y1,x1,y1);x.stroke()}
const toW=(sx,sy)=>[(sx-G.W/2)/G.cam.k+G.cam.x,(sy-G.H/2)/G.cam.k+G.cam.y];
function nxFrame(){requestAnimationFrame(nxFrame);const cv=$('nexus');if(!cv||!G.nodes.length)return;
 const W=cv.clientWidth;if(!W)return;const SM=W<600,Hb=Math.round(W<900?Math.min(700,Math.max(600,W*1.8)):Math.min(680,Math.max(600,W*.66)));
 if(W!=G.W||Hb!=G.Hb||G.lay!=(NX.sel||'')+'|'+G.nodes.length){G.W=W;G.Hb=Hb;nxLayout();G.lay=(NX.sel||'')+'|'+G.nodes.length;if(!G.H){G.H=G.Hc=G.Hn}G.dirty=true}
 const mv=nxStep();if(!(mv||G.dirty))return;G.dirty=false;
 const H=Math.round(G.Hc||G.Hn),dpr=Math.min(devicePixelRatio||1,2);G.H=H;
 if(cv.width!=Math.round(W*dpr)||cv.height!=Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.height=H+'px'}
 const x=cv.getContext('2d'),T=TH(),F="'Plus Jakarta Sans',Inter,system-ui,sans-serif",c=G.cam,f=nxF(),hv=G.hover;
 x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
 x.setTransform(dpr*c.k,0,0,dpr*c.k,dpr*(W/2-c.x*c.k),dpr*(H/2-c.y*c.k));
 G.hits=[];const N=G.nodes,vis=n=>n.S&&n.S.a>.02,hlA=n=>{if(!G.hl)return 1;const g=G.by[G.hl];return n===g||n.parent===g?1:.28};
 const glow=(X,Y,r,col,a)=>{const g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,hexA(col,a));g.addColorStop(1,hexA(col,0));x.fillStyle=g;x.beginPath();x.arc(X,Y,r,0,7);x.fill()};
 /* Linien */
 x.lineCap='round';
 N.forEach(n=>{if(!vis(n)||!n.parent||!vis(n.parent))return;const p=n.parent,a=Math.min(n.S.a,p.S.a);
  if(p.d==0){if(f)return;x.strokeStyle=hexA(n.c,.32*a);x.lineWidth=1.4;const[mx,my]=curve(p.S.x,p.S.y,n.S.x,n.S.y,.08);x.beginPath();x.moveTo(p.S.x,p.S.y);x.quadraticCurveTo(mx,my,n.S.x,n.S.y);x.stroke();return}
  if(!f)return;const lit=hv&&(hv===n||hv===p&&p.d==2),ha=hlA(n);x.strokeStyle=hexA(n.d==2?n.c:p.d==2?p.c:n.c,(lit?.85:.4)*a*ha);x.lineWidth=lit?1.8:n.d==2?1.6:1.1;
  if(SM){const tx0=p.d==1?p.S.x:p.S.x+8,y0=p.d==1?p.S.y+15:p.S.y+11,ex=n.d==2?n.S.x:n.S.x-4,ey=n.S.y;x.beginPath();x.moveTo(tx0,y0);if(ey-y0>7&&ex-tx0>7)x.arcTo(tx0,ey,ex,ey,6);else x.lineTo(tx0,ey);x.lineTo(ex,ey);x.stroke();return}
  const pw=p.d==2?(p.pw||60)/2:p.d==1?(SM?15:24):0,nw=n.d==2?(n.pw||60)/2:4;sCurve(x,p.S.x+n.side*pw,p.S.y,n.S.x-n.side*nw,n.S.y)});
 /* Übersicht: Mitte mit Life Score */
 const root=G.by.root;if(root&&vis(root)){const s=root.S,a=s.a,cr=SM?22:27,sc=score();x.globalAlpha=a;glow(s.x,s.y,cr*2.6,T.amb,.16);
  x.fillStyle=T.panel;x.beginPath();x.arc(s.x,s.y,cr,0,7);x.fill();x.strokeStyle=hexA(T.amb,.18);x.lineWidth=3;x.beginPath();x.arc(s.x,s.y,cr+3,0,7);x.stroke();
  x.strokeStyle=T.amb;x.beginPath();x.arc(s.x,s.y,cr+3,-Math.PI/2,-Math.PI/2+Math.max(.02,sc/100)*6.283);x.stroke();
  x.fillStyle=T.amb;x.textAlign='center';x.textBaseline='middle';x.font=`800 ${Math.round(cr*.78)}px ${F}`;x.fillText(sc,s.x,s.y-cr*.1);x.fillStyle=T.mu;x.font=`700 ${Math.max(7,Math.round(cr*.24))}px ${F}`;x.fillText('SCORE',s.x,s.y+cr*.45);x.globalAlpha=1}
 /* Bereiche */
 NXO.forEach(id=>{const n=G.by[id];if(!n||!vis(n))return;const s=n.S,a=s.a,isF=n===f,hov=hv===n,r=isF?(SM?15:24):(SM?9:11)*(hov?1.18:1);x.globalAlpha=a;
  glow(s.x,s.y,r*(isF&&SM?2:3.2),n.c,hov||isF?.34:.22);x.fillStyle=n.c;x.beginPath();x.arc(s.x,s.y,r,0,7);x.fill();x.strokeStyle=hexA('#ffffff',.3);x.lineWidth=1;x.beginPath();x.arc(s.x,s.y,r+.5,0,7);x.stroke();
  if(a>.5)G.hits.push({n,t:'hub',c:1,x:s.x,y:s.y,r:r+12});
  if(isF){if(SM){const lx=s.x+r+10;x.textAlign='left';x.textBaseline='middle';x.font=`800 13px ${F}`;x.fillStyle=T.tx;x.fillText(n.n,lx,s.y-7);const nw=x.measureText(n.n).width;x.font=`700 11.5px ${F}`;x.fillStyle=n.c;x.fillText(n.s,lx+nw+8,s.y-6.5);
    x.fillStyle=T.mu;x.font=`600 10.5px ${F}`;x.fillText('← zurück zur Übersicht',lx,s.y+10);if(a>.5)G.hits.push({n,t:'hub',l:s.x-r,tp:s.y-r,rt:lx+Math.max(nw+70,130),b:s.y+r});x.globalAlpha=1;return}
   x.textAlign='center';x.textBaseline='top';x.fillStyle=T.tx;x.font=`800 15px ${F}`;x.fillText(n.n,s.x,s.y+r+9);x.fillStyle=n.c;x.font=`600 12.5px ${F}`;x.fillText(n.s,s.x,s.y+r+29);
   x.fillStyle=T.mu;x.font=`600 11px ${F}`;x.fillText('← zurück',s.x,s.y-r-22);if(a>.5)G.hits.push({n,t:'hub',l:s.x-60,tp:s.y-r-26,rt:s.x+60,b:s.y+r+46});x.globalAlpha=1;return}
  /* Info-Block neben dem Bereich */
  const B=n.blk,mw=SM?Math.min(118,W*.31):W<900?150:196,lh=SM?15:16.5,L=n.lines||[],hb=(SM?32:36)+L.length*lh,gap=r+(SM?8:12);
  let ax,top,al;if(B=='up'){ax=s.x;top=s.y-gap-hb;al='center'}else if(B=='down'){ax=s.x;top=s.y+gap;al='center'}else if(B=='right'){ax=s.x+gap;top=s.y-9;al='left'}else{ax=s.x-gap;top=s.y-9;al='right'}
  const fx=w=>Math.max(-G.W/2+6,Math.min(G.W/2-6-w,al=='center'?ax-w/2:al=='left'?ax:ax-w));x.textBaseline='top';x.textAlign='left';
  x.font=`800 ${SM?12:13.5}px ${F}`;let tw=x.measureText(n.n).width;x.fillStyle=T.tx;x.fillText(n.n,fx(tw),top);
  x.font=`700 ${SM?11:12}px ${F}`;const sub=fitT(x,n.s,mw),sw=x.measureText(sub).width;x.fillStyle=n.c;x.fillText(sub,fx(sw),top+(SM?15:17));
  if(a>.5)G.hits.push({n,t:'hub',l:fx(Math.max(tw,sw))-4,tp:top-3,rt:fx(Math.max(tw,sw))+Math.max(tw,sw)+4,b:top+(SM?30:34)});
  L.forEach((ln,i)=>{const y=top+(SM?32:36)+i*lh,fs=SM?11:12;x.font=`700 ${fs-.5}px ${F}`;const v=ln.v?fitT(x,ln.v,mw*.55):'',vw=v?x.measureText(v).width+6:0;
   x.font=`${ln.more?500:600} ${fs}px ${F}`;const t=fitT(x,ln.t,mw-vw-10),ttw=x.measureText(t).width,w=10+ttw+vw,l=fx(w),lit=hv&&hv.line===ln;
   if(lit){x.fillStyle=hexA(ln.c,.14);rr(x,l-5,y-2.5,w+10,lh,5);x.fill()}
   x.fillStyle=ln.c;x.beginPath();x.arc(l+3,y+fs*.55,ln.more?1.6:2.6,0,7);x.fill();x.fillStyle=ln.more?T.mu:hexA(T.tx,.86);x.fillText(t,l+10,y);
   if(v){x.font=`700 ${fs-.5}px ${F}`;x.fillStyle=ln.leaf?T.mu:ln.c;x.fillText(v,l+10+ttw+6,y+.5)}
   if(a>.5)G.hits.push({n,t:'line',line:ln,l:l-5,tp:y-2.5,rt:l+w+5,b:y+lh-2.5})});
  x.globalAlpha=1});
 /* Fokus: Gruppen (Pillen) und Einträge */
 if(f){N.forEach(n=>{if(!vis(n)||n.d<2)return;const s=n.S,ha=hlA(n),a=s.a*ha;x.globalAlpha=a;
  if(n.d==2){x.font=`700 ${SM?11.5:12.5}px ${F}`;const pp=nxPill(n,SM),cnt=pp.cnt,w=pp.w,h=SM?22:25,px=SM?s.x+w/2:s.x;n.pw=w;
   const on=G.hl===n.key||hv===n;x.fillStyle=on?hexA(n.c,.22):T.panel;rr(x,px-w/2,s.y-h/2,w,h,h/2);x.fill();x.strokeStyle=hexA(n.c,on?.95:.6);x.lineWidth=1.2;x.stroke();
   x.textAlign='center';x.textBaseline='middle';x.fillStyle=T.tx;x.fillText(n.n,px-x.measureText('  '+cnt).width/2,s.y+.5);x.fillStyle=n.c;x.textAlign='left';x.fillText(String(cnt),px+w/2-(SM?9:11)-x.measureText(String(cnt)).width,s.y+.5);
   if(s.a>.5)G.hits.push({n,t:'grp',l:px-w/2,tp:s.y-h/2,rt:px+w/2,b:s.y+h/2});x.globalAlpha=1;return}
  const dir=n.side,hov=hv===n,fs=SM?12:12.5,lw=Math.max(40,(dir>0?G.W/2-s.x:s.x+G.W/2)-18);
  x.fillStyle=n.c;x.beginPath();x.arc(s.x,s.y,n.more?2:hov?4.6:3.6,0,7);x.fill();if(!n.more){glow(s.x,s.y,11,n.c,.25)}
  x.font=`${n.more?500:hov?600:500} ${fs}px ${F}`;const tw0=x.measureText(String(n.n)).width;x.font=`700 ${fs-1.5}px ${F}`;const sw0=n.s?x.measureText(String(n.s)).width:0;
  let sub=n.s?fitT(x,n.s,Math.max(Math.min(sw0,lw*.36),lw-tw0-8)):'';const sw=sub?x.measureText(sub).width+8:0;
  x.font=`${n.more?500:hov?600:500} ${fs}px ${F}`;const t=fitT(x,n.n,lw-sw),tw=x.measureText(t).width,w=tw+sw,l=dir>0?s.x+10:s.x-10-w;
  if(hov){x.fillStyle=hexA(n.c,.13);rr(x,l-5,s.y-10,w+10,20,6);x.fill()}
  x.textAlign='left';x.textBaseline='middle';x.fillStyle=n.more?T.mu:hov?T.tx:hexA(T.tx,.88);x.fillText(t,l,s.y+.5);
  if(sub){x.font=`700 ${fs-1.5}px ${F}`;x.fillStyle=n.more?n.parent.c:hexA(n.c,.95);x.fillText(sub,l+tw+8,s.y+1)}
  n.cutT=t!==String(n.n)||sub!==String(n.s||'');if(s.a>.5)G.hits.push({n,t:'leaf',l:Math.min(l,s.x)-6,tp:s.y-10,rt:Math.max(l+w,s.x)+6,b:s.y+10});x.globalAlpha=1})}
 /* Tooltip mit vollem Text, wenn etwas abgeschnitten ist */
 x.setTransform(dpr,0,0,dpr,0,0);
 const tp=hv&&(hv.cutT&&hv.d==3?{t:hv.n,s:hv.s,c:hv.c}:hv.line&&hv.line.leaf?{t:hv.line.t,s:hv.line.v,c:hv.line.c}:null);
 if(tp&&G.mx>=0){x.font=`600 12.5px ${F}`;const cut=(s,m)=>{s=String(s||'');return s.length>m?s.slice(0,m-1)+'…':s},t1=cut(tp.t,90),w1=x.measureText(t1).width;x.font=`700 11.5px ${F}`;const t2=cut(tp.s,80),w2=x.measureText(t2).width,w=Math.max(w1,w2)+20,h=t2?44:28;
  let l=Math.min(W-w-6,Math.max(6,G.mx+14)),t=G.my+18;if(t+h>H-4)t=G.my-h-12;x.fillStyle=hexA(T.panel,.96);rr(x,l,t,w,h,8);x.fill();x.strokeStyle=hexA(tp.c,.6);x.lineWidth=1;x.stroke();
  x.textAlign='left';x.textBaseline='top';x.fillStyle=T.tx;x.font=`600 12.5px ${F}`;x.fillText(t1,l+10,t+8);if(t2){x.fillStyle=tp.c;x.font=`700 11.5px ${F}`;x.fillText(t2,l+10,t+25)}}
 if(G.drag&&!G.drag.n&&G.moved)cv.style.cursor='grabbing'}
requestAnimationFrame(nxFrame);
function nxHit(mx,my){const[wx,wy]=toW(mx,my);let best=null,bd=1e9;
 for(let i=G.hits.length-1;i>=0;i--){const h=G.hits[i];if(h.c){const d=Math.hypot(h.x-wx,h.y-wy);if(d<h.r&&d<bd){bd=d;best=h}}else if(wx>=h.l&&wx<=h.rt&&wy>=h.tp&&wy<=h.b){if(!best||!best.c)return h;}}return best}
/* Modus wechseln: null = Übersicht, sonst Bereich (optional mit hervorgehobener Gruppe) */
function nxFocus(id,hl){NX.sel=id&&G.by[id]?id:null;NX.sub=null;G.hl=hl||null;G.hover=null;G.ct={x:0,y:0,k:1};G.lay='';G.dirty=true;nxBar();try{uiSave()}catch(e){}}
function nxAct(h){if(!h)return;const n=h.n,f=nxF();
 if(h.t=='hub'){if(n===f)nxFocus(null);else nxFocus(n.key);return}
 if(h.t=='line'){const ln=h.line;if(ln.leaf){const L=G.by[ln.key];if(L&&L.act.go){L.act.go();return}}nxFocus(n.key,ln.leaf||ln.more?null:ln.key);return}
 if(h.t=='grp'){G.hl=G.hl===n.key?null:n.key;G.dirty=true;return}
 if(h.t=='leaf'&&n.act&&n.act.go)n.act.go()}
function nxBar(){const el=$('nxbar');if(!el)return;const f=nxF(),T=TH();
 el.innerHTML=`<button data-nxf="" class="${f?'':'on'}"><i style="background:${T.amb}"></i>Übersicht</button>`+NXO.map(id=>{const n=G.by[id];return n?`<button data-nxf="${id}" class="${f===n?'on':''}" style="--c:${n.c}"><i></i>${esc(n.n.charAt(0)+n.n.slice(1).toLowerCase())}<small>${esc(n.s)}</small></button>`:''}).join('');
 el.querySelectorAll('[data-nxf]').forEach(b=>b.onclick=()=>{const id=b.dataset.nxf;nxFocus(id||null)});
 const ab=el.querySelector('.on');if(ab&&el.scrollWidth>el.clientWidth)el.scrollLeft=Math.max(0,ab.offsetLeft-el.offsetLeft-24);
 const hi=$('nxh');if(hi)hi.textContent=f?'Eintrag antippen = öffnen · Gruppe = hervorheben · Mitte oder Esc = zurück':'Bereich oder Zeile antippen = alles dazu · Mausrad = Zoom (optional)'}
function nxFlush(){if(G.pendR&&!G.ptr.size&&!G.drag&&!G.pinch){G.pendR=false;setTimeout(()=>{if(!$('ov').classList.contains('on')){applyTheme();render()}else G.pendR=true},60)}}
function nxZoomAt(sx,sy,fk){const[wx,wy]=toW(sx,sy),k=Math.max(.6,Math.min(2.6,G.cam.k*fk));G.ct=null;G.cam.k=k;G.cam.x=wx-(sx-G.W/2)/k;G.cam.y=wy-(sy-G.H/2)/k;G.dirty=true}
function bindNexus(){const cv=$('nexus');if(!cv)return;G.hover=null;G.ptr.clear();G.drag=null;G.pinch=null;G.dirty=true;
 try{nxBuild()}catch(e){console.error('Nexus',e)}nxBar();
 const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 cv.onpointerdown=e=>{const[mx,my]=pos(e);if(e.isPrimary||e.pointerType=='mouse'){G.ptr.clear();G.pinch=null}G.ptr.set(e.pointerId,[mx,my]);try{cv.setPointerCapture(e.pointerId)}catch(_){}
  if(G.ptr.size==2){const[a,b]=[...G.ptr.values()];G.pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};G.drag=null;G.moved=true;return}
  G.drag={sx:mx,sy:my,cx:G.cam.x,cy:G.cam.y};G.moved=false;G.tap=false};
 cv.onpointermove=e=>{const[mx,my]=pos(e);G.mx=mx;G.my=my;if(G.ptr.has(e.pointerId))G.ptr.set(e.pointerId,[mx,my]);
  if(G.pinch&&G.ptr.size==2){const[a,b]=[...G.ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];nxZoomAt(m[0],m[1],d/G.pinch.d);
   G.cam.x-=(m[0]-G.pinch.m[0])/G.cam.k;G.cam.y-=(m[1]-G.pinch.m[1])/G.cam.k;G.pinch={d,m};return}
  const D0=G.drag;if(D0){if(!G.moved&&Math.hypot(mx-D0.sx,my-D0.sy)>6)G.moved=true;if(G.moved&&e.pointerType!='touch'){G.ct=null;G.cam.x=D0.cx-(mx-D0.sx)/G.cam.k;G.cam.y=D0.cy-(my-D0.sy)/G.cam.k;G.hover=null;G.dirty=true}return}
  if(e.pointerType=='mouse'){const h=nxHit(mx,my),n=h?(h.t=='line'?{line:h.line}:h.n):null,same=h&&G.hover&&(h.t=='line'?G.hover.line===h.line:G.hover===h.n);
   if(!same){G.hover=n;G.dirty=true}else if(n&&(n.cutT||n.line))G.dirty=true;cv.style.cursor=h&&!(h.t=='leaf'&&!(h.n.act&&h.n.act.go))?'pointer':'grab'}};
 const up=e=>{if(!G.ptr.has(e.pointerId)&&!G.drag)return;G.ptr.delete(e.pointerId);G.dirty=true;
  if(G.pinch){G.pinch=null;G.drag=null;if(G.ptr.size==1){const[r]=[...G.ptr.values()];G.drag={sx:r[0],sy:r[1],cx:G.cam.x,cy:G.cam.y};G.moved=true}else if(G.ptr.size>=2){const[a,b]=[...G.ptr.values()];G.pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]}}G.tap=false;nxFlush();return}
  if(G.ptr.size)return;const D0=G.drag;G.drag=null;if(e.type!='pointerup'){G.tap=false;nxFlush();return}G.tap=!!D0&&!G.moved;nxFlush()};
 cv.onclick=e=>{if(!G.tap)return;G.tap=false;const[mx,my]=pos(e),h=nxHit(mx,my);if(h)nxAct(h);else if(G.hl){G.hl=null;G.dirty=true}};
 cv.onpointerup=up;cv.onpointercancel=up;cv.onlostpointercapture=up;cv.onpointerleave=e=>{if(e.pointerType=='mouse'&&!G.drag){G.hover=null;G.mx=-1;G.dirty=true}};
 cv.onwheel=e=>{e.preventDefault();G.hover=null;const[mx,my]=pos(e);nxZoomAt(mx,my,Math.exp(-Math.max(-160,Math.min(160,e.deltaY))*(e.ctrlKey?.008:.0016)))};
 cv.ondblclick=e=>{const[mx,my]=pos(e);if(!nxHit(mx,my))G.ct={x:0,y:0,k:1},G.dirty=true};
 document.querySelectorAll('[data-nz]').forEach(b=>b.onclick=()=>{const z=b.dataset.nz;if(z=='fit'){G.ct={x:0,y:0,k:1};G.dirty=true}else nxZoomAt(G.W/2,G.H/2,z=='in'?1.3:1/1.3)});
 if(!window._nxKey){window._nxKey=1;addEventListener('keydown',e=>{if(!$('nexus')||$('ov').classList.contains('on')||/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||''))return;
  if(e.key=='Escape'&&nxF()){nxFocus(null)}else if((e.key=='ArrowRight'||e.key=='ArrowLeft')&&nxF()&&!e.altKey&&!e.metaKey&&!e.ctrlKey){const i=NXO.indexOf(NX.sel),j=(i+(e.key=='ArrowRight'?1:NXO.length-1))%NXO.length;e.preventDefault();nxFocus(NXO[j])}})}
}

function clearJust(){D.todos.forEach(o=>delete o._just);refreshSide()}
function refreshSide(){if(view!='start')return;if(!$('ov').classList.contains('on'))render();else setTimeout(()=>{if(view=='start')render()},0)}
function rateSheet(id){const a=AR(id);sheet(`<div class="row"><b style="font-size:calc(17px*var(--fs,1))">${a.i} ${esc(a.n)}</b><button class="x" id="cl">✕</button></div>${rated(id).length?`<div style="font-size:calc(12.5px*var(--fs,1));color:var(--mu);margin:6px 0">Berechnet aus ${rated(id).length} fertigen Projekt${rated(id).length>1?'en':''}: ${rated(id).map(p=>remo(p.rate)+' '+esc(p.t)).join(' · ')}. Der nächste Projektabschluss rechnet neu.</div>`:`<div style="font-size:calc(12.5px*var(--fs,1));color:var(--mu);margin:6px 0">Noch kein fertiges Projekt hier bewertet. Sobald du eins abschließt, berechnet sich der Wert automatisch.</div>`}<label>Wie zufrieden bist du gerade? (1–10)</label><div class="seg">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button data-sc="${n}" style="${n==a.s?`background:${a.c};color:#05080a;font-weight:600`:''}">${n}</button>`).join('')}</div>`);
 $('cl').onclick=close;document.querySelectorAll('[data-sc]').forEach(b=>b.onclick=()=>{a.s=+b.dataset.sc;save();close();refreshSide()})}
function designSheet(){const t=TH();
 const cp=(k,l,v,dat)=>`<label class="cp"><input type="color" value="${v}" ${dat}><span>${l}</span><code>${v.toUpperCase()}</code></label>`;
 const base=[['bg','Hintergrund'],['panel','Panels'],['item','Einträge'],['line','Linien'],['br','Ecken'],['tx','Text'],['mu','Text grau'],['cy','Akzent'],['cy2','Begrüßung'],['amb','Score / Gold'],['ok','Erledigt / Fortschritt']];
 sheet(`<div class="row"><b style="font-size:calc(17px*var(--fs,1))">◐ Design & Farben</b><button class="x" id="cl">✕</button></div>
 <div class="sec">Schriftgröße · nur dieses Gerät</div><div class="fsz"><button data-fs="-1" title="Schrift kleiner">A−</button><b id="fsv"></b><button data-fs="1" title="Schrift größer">A+</button><button data-fs="0" class="rs">Standard</button></div>
 <div class="hint">Gilt nur hier. Handy, PC, Laptop, Mac und Mac-Widget merken sich jeweils ihre eigene Größe.</div>
 <div class="sec">Vorlagen</div><div class="presets">${Object.entries(PRESETS).map(([n,p])=>{const m=Object.assign({},DEF,p);return `<button data-pre="${n}"><i>${[m.bg,m.cy,m.amb,m.cy2].map(c=>`<b style="background:${c}"></b>`).join('')}</i>${n}</button>`}).join('')}</div>
 <div class="sec">Grundfarben</div><div class="cpick">${base.map(([k,l])=>cp(k,l,t[k],`data-k="${k}"`)).join('')}</div>
 <div class="sec">Prioritäten</div><div class="cpick">${[['p1','Hoch'],['p2','Mittel'],['p3','Niedrig']].map(([k,l])=>cp(k,l,t[k],`data-k="${k}"`)).join('')}</div>
 <div class="sec">Neural Nexus – Module</div><div class="cpick">${Object.keys(DEF.hub).map(k=>cp(k,k.toUpperCase().replace('TODOS','TO-DOS').replace('WARTEN','WARTE AUF'),t.hub[k],`data-hub="${k}"`)).join('')}</div>
 <div class="sec">Lebensbereiche</div><div class="cpick">${D.areas.map(a=>cp(a.id,a.i+' '+a.n,a.c,`data-area="${a.id}"`)).join('')}</div>
 <button class="btn g" id="rst" style="width:100%;margin-top:16px">Alles auf RONE-Look zurücksetzen</button>`);
 const set=()=>{applyTheme()};
 const fsShow=()=>{const f=fsGet();$('fsv').textContent=Math.round(f*100)+' %';document.querySelector('[data-fs="-1"]').disabled=f<=FSMIN;document.querySelector('[data-fs="1"]').disabled=f>=FSMAX;document.querySelector('[data-fs="0"]').disabled=f==1};
 document.querySelectorAll('[data-fs]').forEach(b=>b.onclick=()=>{const d=+b.dataset.fs;fsSet(d?fsGet()+d*.1:1);fsShow()});fsShow();
 document.querySelectorAll('#sh input[type=color]').forEach(inp=>{inp.oninput=()=>{D.theme=D.theme||{};const v=inp.value;
  if(inp.dataset.k)D.theme[inp.dataset.k]=v;else if(inp.dataset.hub){D.theme.hub=D.theme.hub||{};D.theme.hub[inp.dataset.hub]=v}else if(inp.dataset.area)AR(inp.dataset.area).c=v;
  inp.parentNode.querySelector('code').textContent=v.toUpperCase();set()};inp.onchange=()=>save()});
 document.querySelectorAll('[data-pre]').forEach(b=>b.onclick=()=>{D.theme=JSON.parse(JSON.stringify(PRESETS[b.dataset.pre]));applyTheme();save();designSheet()});
 $('rst').onclick=()=>{D.theme=JSON.parse(JSON.stringify(PRESETS.RONE));D.areas.forEach(a=>{if(ACOL[a.id])a.c=ACOL[a.id]});applyTheme();save();designSheet()};
 $('cl').onclick=()=>{close();render()};
}

/* ---------- Heute-Plan, Tracks, Warte auf, Check-in ---------- */
const PLAN={früh:[['Labor','6:00–14:30'],['Runterkommen','15–16 Uhr'],['Studio','16–18 Uhr'],['Freundin','ab 18 Uhr'],['PC / Claude','21:30–0 Uhr']],
 spät:[['Studio / PC','10–13 Uhr'],['Labor','13–23 Uhr'],['Studio','23–3 Uhr']],
 tag:[['Labor','9–17 Uhr'],['Studio','ab 18 Uhr']],
 urlaub:[['Studio','vormittags'],['Erledigungen','nachmittags'],['Freundin & Freizeit','abends']],
 frei:[['Gig / Studio','spontan'],['Freundin & Freizeit','']]};
const since=d=>d?days(d)*-1:null;
function heutePanel(){const st=shift(T0),S=SH[st]||SH.frei,P=PLAN[st]||PLAN.frei,f=focusList().slice(0,3),tm=new Date(TODAY);tm.setDate(tm.getDate()+1);const ST=SH[shift(iso(tm))]||SH.frei,
 evs=EVX().filter(e=>days(e.d)==0||(e.e&&days(e.d)<0&&days(e.e)>=0)&&!/urlaub/i.test(e.t)).filter(e=>!/urlaub/i.test(e.t));
 return `<div class="card mt"><h2><span><i class="ico" style="--c:var(--h-leben)">☀</i>Heute · ${S[0]}</span><span class="r">Morgen: ${ST[0]}</span></h2>
 <div class="hgrid"><div><div class="sec" style="margin-top:0">Top 3 für heute</div>${f.map((t,i)=>`<div class="top3"><b>${i+1}</b><span>${esc(t.t)}</span><button class="ck" data-done="${t.id}"></button></div>`).join('')||'<div class="empty">Nichts Dringendes – Zeit fürs Studio 🎛</div>'}
 ${evs.length?`<div class="sec">Termine heute</div>${evs.map(e=>`<div class="top3"><b>●</b><span>${esc(e.t)}</span></div>`).join('')}`:''}</div>
 <div><div class="sec" style="margin-top:0">Dein Tag</div>${P.map(([a,b])=>`<div class="slot"><span>${a}</span><code>${b}</code></div>`).join('')}</div></div></div>`}
function waitPanel(){const L=[...(D.waits||[])].sort((a,b)=>(a.since||'9').localeCompare(b.since||'9'));return `<div class="card" id="warteauf"><h2><span><i class="ico" style="--c:var(--h-warten)">⏳</i>Warte auf …</span><button data-wt="0">+ Neu</button></h2>${L.map(w=>{const s=since(w.since);return `<div class="trk" data-wt="${w.id}"><div class="t"><b>${esc(w.who)}</b><small>${esc(w.what)}</small>${w.next?`<small class="nx">→ ${esc(w.next)}</small>`:''}</div><span class="chip" style="${s>=10?'color:var(--p1);border-color:var(--p1)':''}">${s==null?'seit ?':s==0?'seit heute':'seit '+s+' T.'}</span></div>`}).join('')||'<div class="empty">Du wartest gerade auf niemanden.</div>'}</div>`}
function logPanel(){const L=D.log||[];return `<div class="card mt"><h2><span><i class="ico" style="--c:var(--h-leben)">⌁</i>Check-in mit Claude</span><span class="r">${L[0]?'Zuletzt '+fdt(L[0].at):'noch keiner'}</span></h2>
 <div class="hgrid"><div><div class="sec" style="margin-top:0">Was sich geändert hat</div>${L.slice(0,3).map(c=>`<div class="logc"><code>${fdt(c.at)}</code>${c.items.map(i=>`<div class="li">${esc(i)}</div>`).join('')}</div>`).join('')||'<div class="empty">Schreib Claude kurz, was offen ist – das Update erscheint hier.</div>'}</div>
 <div id="mailbox">${mailList()}</div></div></div>`}
function mailList(){const M=D.mails||[],O=M.filter(m=>!m.done),dn=M.length-O.length;
 return `<div class="sec" style="margin-top:0;display:flex;justify-content:space-between"><span>Wichtige Mails (Tingeltangel-Gmail)</span><span>${M.length?dn+' / '+M.length+' durch':''}</span></div>
 ${O.slice(0,5).map(m=>`<div class="mail ${m.hot?'hot':''}" data-mid="${m.id}"><div class="mt2"><div class="row"><b>${esc(m.from)}</b><code>${esc(m.d?fd(m.d):'')}</code></div><span>${esc(m.t)}</span>${m.note?`<small>→ ${esc(m.note)}</small>`:''}</div><button class="ck mck" data-mck="${m.id}" title="Durchgegangen – in Gmail als gelesen markieren"></button></div>`).join('')||'<div class="empty">Alles durchgegangen ✓</div>'}
 ${O.length>5?`<div class="more" style="cursor:default">+ ${O.length-5} weitere rutschen nach</div>`:''}<div class="hint" id="mailmsg"></div>`}
async function markRead(m){const msg=t=>{const e=$('mailmsg');if(e)e.textContent=t};if(!(m.th&&m.th.length))return;
 try{await LOS.gmailMarkRead(m.th);msg('✓ In Gmail als gelesen markiert')}catch(e){msg(e&&e.auth?'Abgehakt – in Gmail markiere ich es, sobald du oben bei ☁ verbunden bist':'In Gmail nicht markiert ('+(e.message||'Fehler')+') – abgehakt ist es trotzdem');LOS.queueRead(m.th)}}
function bindMails(){document.querySelectorAll('[data-mck]').forEach(b=>b.onclick=()=>{const m=(D.mails||[]).find(x=>x.id==+b.dataset.mck);if(!m||m.done)return;b.classList.add('on');b.textContent='✓';
 const el=b.closest('.mail');el.style.maxHeight=el.offsetHeight+'px';el.offsetHeight;el.classList.add('gone');m.done=true;m.at=T0;save();markRead(m);
 setTimeout(()=>{const box=$('mailbox');if(box){const keep=($('mailmsg')||{}).textContent||'';box.innerHTML=mailList();if(keep&&$('mailmsg'))$('mailmsg').textContent=keep;bindMails()}},700)})}
const fdt=s=>{if(!s)return '';const[d,t]=s.split('T');return fd(d)+(t?' '+t.slice(0,5):'')};
function bindExt(){bindMails();bindSongs();document.querySelectorAll('[data-wt]').forEach(b=>b.onclick=()=>waitSheet(+b.dataset.wt))}
/* ---------- 0.34 Songs: Song-Pipeline im Life OS (Kevin, 02.12.2026) ----------
   D.songs: {id,t,st(0–7),foc (im Fokus, setzt Kevin selbst),prio (Reihenfolge im Fokus: 1 = wichtigste),type,partners[],label,dl,released,wait,paused,fav,bpm,key,notes,ref,link,todos[{t,d}],checks{},log[{d,t}]}
   D.songtpl: Checklisten pro Stage {0:[{id,t}],…}. Song-Aufgaben gehören hierher, nicht in die To-do-Liste. */
const SST=[['Rework','#7d74a6'],['Idee','#8f6fe0'],['Draft','#a06cf0'],['Arrangement','#c08cff'],['Feinschliff','#e08cf0'],['Mixdown','#8fb4ff'],['Mastering','#6fe0e0'],['Released','#5ef2a9']];
let sF={k:'fokus',st:null};try{const v=JSON.parse(localStorage.getItem('los-sflt')||'null');if(v)sF=v}catch(e){}
const sFSave=()=>{try{localStorage.setItem('los-sflt',JSON.stringify(sF))}catch(e){}};
const SG=()=>D.songs=D.songs||[],STP=()=>D.songtpl=D.songtpl||{0:[],1:[],2:[],3:[],4:[],5:[],6:[],7:[]};
const sTpl=st=>STP()[st]||[];
const sDone=(s,st)=>sTpl(st).filter(x=>(s.checks||{})[x.id]).length;
const sPct=s=>{if(s.st==0)return 5;if(s.st>=7)return 100;const n=sTpl(s.st).length;return Math.round(((s.st-1)+(n?sDone(s,s.st)/n:0))/6*100)};
const sAct=s=>s.st>0&&s.st<7&&!s.paused&&!s.wait;
/* 0.40 Fokus (Kevin, 04.12.2026): Kevin stellt Songs selbst in den Fokus (🎯-Knopf im Song, wie Favorit).
   Reihenfolge im Fokus = Prio 1, 2, 3 … (trägt er selbst ein). Wartende Fokus-Songs bleiben drin (mit ⏳). */
const sFoc=s=>s.st<7&&!s.paused&&!!s.foc;
const sWith=s=>(s.partners||[]).length?'mit '+s.partners.join(' & '):'Solo';
/* nächster Schritt: erst eigene Song-To-dos, dann der erste offene Punkt der Checkliste */
function sNext(s){const t=(s.todos||[]).find(x=>!x.d);if(t)return t.t;if(s.st>=7)return '';const c=sTpl(s.st).find(x=>!(s.checks||{})[x.id]);return c?c.t:(s.st<7?'Checkliste fertig → weiter zu '+SST[s.st+1][0]:'')}
const sOpen=s=>(s.todos||[]).filter(x=>!x.d).length;
const sRing=(s,sz=38)=>{const c=SST[s.st][1],p=sPct(s);return `<div class="sring" style="width:calc(${sz}px*min(var(--fs,1),1.3));height:calc(${sz}px*min(var(--fs,1),1.3));background:conic-gradient(${c} ${p}%,rgba(255,255,255,.08) 0)"><i>${s.paused?'⏸':s.wait?'⏳':p+'%'}</i></div>`};
const sSort=(a,b)=>(a.paused-b.paused)||((a.prio??99)-(b.prio??99))||(a.dl||'9').localeCompare(b.dl||'9')||b.st-a.st;
/* 0.43: drei Filter, die sich kombinieren lassen – Art (Solo/Collab), Stage, Liste (Fokus, In Arbeit …) */
const sTyp=(s,t)=>!t||(t=='collab'?(s.partners||[]).length>0:!(s.partners||[]).length);
function sFilter(o){o=Object.assign({},sF,o||{});return SG().filter(s=>{if(!sTyp(s,o.typ))return false;if(o.who&&!(s.partners||[]).some(p=>p.toLowerCase()==o.who.toLowerCase()))return false;if(o.st!==null&&o.st!==undefined&&s.st!==o.st)return false;const k=o.k;
 if(k=='fokus')return sFoc(s);if(k=='aktiv')return sAct(s);if(k=='wait')return !!s.wait&&s.st<7;if(k=='pause')return !!s.paused;if(k=='ideen')return s.st==0||(s.st==1&&!s.foc);if(k=='rel')return s.st==7;if(k=='fav')return !!s.fav;return true})}
function songRow(s,mini){const dd=s.dl?days(s.dl):null,n=sTpl(s.st).length,nx=sNext(s),o=sOpen(s),ok=/zugesagt|angenommen|signed/i.test(s.label||'');
 return `<div class="srow ${s.paused?'paused':''}" data-song="${s.id}">${sFoc(s)&&s.prio?`<span class="srank">${s.prio}</span>`:''}${sRing(s,mini?34:40)}<div class="t"><b>${esc(s.t)}${s.fav?' <span class="sfav">♥</span>':''}</b>
 <small><span style="color:${SST[s.st][1]}">${SST[s.st][0]}${n&&s.st<7&&s.st>0?` ✓${sDone(s,s.st)}/${n}`:''}</span> · ${esc(sWith(s))}${s.label?' · '+(ok?'<span class="sok">'+esc(s.label)+'</span>':esc(s.label)):''}${s.st==7&&s.released?' · '+fd(s.released):''}</small>
 ${nx&&s.st<7?`<small class="nx">→ ${esc(nx)}${o>1?` <span class="sub">(+${o-1})</span>`:''}</small>`:''}${s.wait&&s.st<7?`<small class="sw">⏳ wartet auf ${esc(s.wait=='label'?(s.label||'Label').replace(/\s*\(.*\)$/,''):((s.partners||[]).join(' & ')||'Partner'))}</small>`:''}</div>
 ${s.dl?`<span class="chip" style="${dd<=14?'color:var(--p1);border-color:var(--p1)':''}">${dd<0?'überfällig':dd==0?'heute':'bis '+fd(s.dl)}</span>`:''}</div>`}
/* Startseite + Musik oben: Songs in Arbeit */
function tracksPanel(){const A=SG().filter(s=>sFoc(s)).sort(sSort),W=SG().filter(s=>s.wait&&s.st<7&&!s.paused&&!sFoc(s));
 return `<div class="card"><h2><span><i class="ico" style="--c:var(--h-musik)">♫</i>Songs im Fokus</span><span><a href="#musik" style="margin-right:10px">Alle Songs →</a><button data-song="0">+ Song</button></span></h2>
 ${A.slice(0,6).map(s=>songRow(s,1)).join('')||'<div class="empty">Noch kein Song im Fokus – im Song auf „🎯 Fokus“ tippen.</div>'}
 ${W.length?`<div class="swait">⏳ Wartet auf andere: ${W.map(s=>`<a data-song="${s.id}">${esc(s.t)}</a>`).join(' · ')}</div>`:''}</div>`}
/* Musik-Seite: komplette Pipeline */
function songsPanel(){const S=SG(),act=S.filter(sAct),L=sFilter().sort(sSort),cnt=o=>sFilter(o).length;
 const tabs=[['fokus','🎯 Fokus'],['aktiv','In Arbeit'],['wait','Wartet'],['pause','Pause'],['ideen','Ideen'],['rel','Released'],['fav','♥'],['alle','Alle']].map(([k,l])=>[k,l,cnt({k})]);
 const typs=[['','Alle'],['solo','🎧 Solo'],['collab','🤝 Collab']];
 /* 0.44: Leute aus allen Collabs, mit Anzahl (passend zu den anderen Filtern), meiste zuerst */
 const ppl=sF.typ=='collab'?[...new Map(S.flatMap(s=>s.partners||[]).map(p=>[p.toLowerCase(),p])).values()].map(p=>[p,cnt({who:p})]).filter(([p,c])=>c>0||(sF.who||'').toLowerCase()==p.toLowerCase()).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])):[];
 return `<div class="card songs"><h2><span><i class="ico" style="--c:var(--h-musik)">♫</i>Song-Pipeline</span><span><button id="stpl">Checklisten ✎</button><button data-song="0">+ Song</button></span></h2>
 <div class="shero"><div><small>In Arbeit</small><b>${act.length}</b></div><div class="sbar">${SST.map((x,i)=>{const c=act.filter(s=>s.st==i).length;return c?`<span style="flex:${c};background:${x[1]}" title="${x[0]}: ${c}"></span>`:''}).join('')}</div><div><small>Released</small><b>${S.filter(s=>s.st==7).length}</b></div></div>
 <div class="stabs styp">${typs.map(([t,l])=>`<button data-styp="${t}" class="${(sF.typ||'')==t?'on':''}">${l} <span>${cnt({typ:t,who:''})}</span></button>`).join('')}</div>
 ${ppl.length?`<div class="stabs swho">${ppl.map(([p,c])=>`<button data-swho="${esc(p)}" class="${(sF.who||'').toLowerCase()==p.toLowerCase()?'on':''}">${esc(p)} <span>${c}</span></button>`).join('')}</div>`:''}
 <div class="spipe">${SST.map((x,i)=>i==0?'':`<button data-sst="${i}" class="${sF.st===i?'on':''}"><i style="background:${x[1]}"></i>${x[0]} <b>${cnt({st:i})}</b></button>`).join('')}</div>
 <div class="stabs">${tabs.map(([k,l,c])=>`<button data-sk="${k}" class="${sF.k==k?'on':''}">${l} <span>${c}</span></button>`).join('')}</div>
 ${(sF.typ||sF.who||sF.st!==null||sF.k!='alle')?`<div class="sfsum">${L.length} Songs · ${[sF.typ?({solo:'Solo',collab:'Collab'}[sF.typ]+(sF.who?' mit '+esc(sF.who):'')):'',sF.st!==null?SST[sF.st][0]:'',sF.k!='alle'?(tabs.find(t=>t[0]==sF.k)||[])[1]:''].filter(Boolean).join(' + ')} <a id="sfreset">Filter zurücksetzen</a></div>`:''}
 ${L.map(s=>songRow(s)).join('')||'<div class="empty">Keine Songs in diesem Filter.</div>'}</div>`}
function bindSongs(root=document){root.querySelectorAll('[data-song]').forEach(b=>b.onclick=e=>{e.preventDefault();songSheet(+b.dataset.song)});
 root.querySelectorAll('[data-sst]').forEach(b=>b.onclick=()=>{const i=+b.dataset.sst;sF.st=sF.st===i?null:i;sFSave();render()});
 root.querySelectorAll('[data-sk]').forEach(b=>b.onclick=()=>{sF.k=sF.k==b.dataset.sk?'alle':b.dataset.sk;sFSave();render()});
 root.querySelectorAll('[data-styp]').forEach(b=>b.onclick=()=>{sF.typ=b.dataset.styp;sF.who='';sFSave();render()});
 root.querySelectorAll('[data-swho]').forEach(b=>b.onclick=()=>{const w=b.dataset.swho;sF.who=(sF.who||'').toLowerCase()==w.toLowerCase()?'':w;sFSave();render()});
 const rs=root.querySelector('#sfreset');if(rs)rs.onclick=()=>{sF={k:'alle',st:null,typ:'',who:''};sFSave();render()};
 const tp=root.querySelector('#stpl');if(tp)tp.onclick=songTplSheet}
function songSheet(id){const S=SG(),orig=id?S.find(x=>x.id==id):null;
 const d=orig?JSON.parse(JSON.stringify(orig)):{id:D.next,t:'',st:1,prio:null,type:'Original',partners:[],label:'',dl:'',released:'',wait:'',paused:false,fav:false,bpm:'',key:'',notes:'',ref:'',link:'',todos:[],checks:{},log:[]};
 ['todos','log','partners'].forEach(k=>d[k]=d[k]||[]);d.checks=d.checks||{};
 /* 0.42: Stage antippen zeigt nur deren Checkliste (vs), ändert die Stage nicht. Frühere Stages gelten als komplett abgehakt. */
 let vs=d.st;
 const ck=(x,st)=>{const on=st<d.st||!!d.checks[x.id];return `<label class="sck ${on?'done':''}"><input type="checkbox" data-c="${x.id}" ${on?'checked':''} ${st<d.st?'disabled':''}><span>${esc(x.t)}</span></label>`};
 const draw=()=>{if(vs<1||vs>7)vs=d.st;const n=sTpl(vs).length,dn=vs<d.st?n:sDone(d,vs);sheet(`<div class="row"><b style="font-size:calc(13px*var(--fs,1));letter-spacing:1.4px;text-transform:uppercase;color:var(--mu2)">${orig?'♫ Song':'♫ Neuer Song'}</b><button class="x" id="cl">✕</button></div>
 <div class="shead">${sRing(d,54)}<div style="flex:1;min-width:0"><input id="s_t" value="${esc(d.t)}" placeholder="Songname"><small class="sub">${esc(sWith(d))}${d.label?' · '+esc(d.label):''}</small></div></div>
 <label>Stage</label><div class="sstg">${SST.map((x,i)=>{if(i==0)return '';const n=sTpl(i).length,fin=i<d.st||(i==d.st&&i<7&&n>0&&sDone(d,i)==n);return `<button data-i="${i}" class="${d.st==i?'on':''} ${fin?'dn':''}" style="${d.st==i?'background:'+x[1]+';color:#0b0b10':fin?'border-color:'+x[1]+';color:'+x[1]:''}${vs==i&&d.st!=i?';box-shadow:0 0 0 2px '+x[1]:''}">${fin?'✓ ':''}${x[0]}</button>`}).join('')}</div>
 <div class="ssec">✅ Checkliste ${SST[vs][0]}${vs<d.st?' – fertig':vs>d.st?' – kommt noch':''} <span>${dn}/${n}</span></div>${sTpl(vs).map(x=>ck(x,vs)).join('')||'<div class="sub" style="font-size:calc(12.5px*var(--fs,1))">Keine Punkte für diese Stage (über „Checklisten ✎“ anlegen).</div>'}
 ${vs!=d.st?`<button class="btn g s" id="sset" style="width:100%;margin-top:8px">Song auf ${SST[vs][0]} setzen (jetzt: ${SST[d.st][0]})</button>`:''}${vs==d.st&&n&&dn==n&&d.st>0&&d.st<7?`<button class="btn" id="snext" style="width:100%;margin-top:8px">✓ Alles erledigt → weiter zu ${SST[d.st+1][0]}</button>`:''}
 <div class="ssec">🎯 Song-To-dos <span>${d.todos.filter(x=>!x.d).length} offen</span></div>
 ${d.todos.map((t,i)=>`<div class="std ${t.d?'done':''}"><input type="checkbox" data-ti="${i}" ${t.d?'checked':''}><input type="text" data-tt="${i}" value="${esc(t.t)}"><button class="x" data-tx="${i}">✕</button></div>`).join('')}
 <div class="std"><span style="width:18px"></span><input type="text" id="s_nt" placeholder="Neuer Punkt, z. B. Kick tauschen …"><button class="btn g s" id="s_add">+</button></div>
 <div class="ssec">📓 Song-Tagebuch <span>${d.log.length} Einträge</span></div>
 <div class="std"><span style="width:18px"></span><input type="text" id="s_nl" placeholder="Was ist passiert? z. B. Break neu gebaut"><button class="btn g s" id="s_addl">+</button></div>
 <div class="slog">${[...d.log].map((x,i)=>({...x,i})).reverse().map(x=>`<div><time>${fd(x.d)}</time><span>${esc(x.t)}</span><button class="x" data-lx="${x.i}">✕</button></div>`).join('')||'<div class="sub" style="font-size:calc(12.5px*var(--fs,1))">Noch nichts eingetragen. Erzähl Claude einfach, was im Song passiert ist.</div>'}</div>
 <div class="sfoc"><button class="btn ${d.foc?'':'g'} s" id="s_fo">${d.foc?'🎯 Im Fokus':'◎ In den Fokus nehmen'}</button>${d.foc?`<label for="s_prio">Prio</label><input id="s_prio" type="number" min="1" placeholder="1" value="${d.prio??''}">`:''}</div>
 <div class="stog"><button class="btn g s" id="s_w" style="flex:1">${d.wait?'▶ Wieder bei mir':'⏳ Wartet auf andere'}</button><button class="btn g s" id="s_p" style="flex:1">${d.paused?'▶ Fortsetzen':'⏸ Pausieren'}</button><button class="btn g s" id="s_f" style="flex:1">${d.fav?'♥ Favorit':'♡ Favorit'}</button></div>
 <details class="sdet"><summary>Details (Collab, Label, Deadline, BPM …)</summary>
 <label>Collab mit (leer = Solo, mehrere mit Komma)</label><input id="s_partners" value="${esc(d.partners.join(', '))}">
 <div class="g2"><div><label>Art</label><select id="s_type">${['Original','Remix','Remake'].map(x=>`<option ${d.type==x?'selected':''}>${x}</option>`).join('')}</select></div><div></div></div>
 <div class="g2"><div><label>Label</label><input id="s_label" value="${esc(d.label)}"></div><div><label>Deadline</label><input id="s_dl" type="date" value="${d.dl||''}"></div></div>
 <div class="g2"><div><label>BPM</label><input id="s_bpm" value="${esc(d.bpm)}"></div><div><label>Key</label><input id="s_key" value="${esc(d.key)}"></div></div>
 <div class="g2"><div><label>Release-Datum</label><input id="s_released" type="date" value="${d.released||''}"></div><div><label>Link</label><input id="s_link" value="${esc(d.link)}"></div></div>
 <label>Referenz / Inspiration</label><input id="s_ref" value="${esc(d.ref)}">
 <label>Bemerkungen</label><textarea id="s_notes" rows="3">${esc(d.notes)}</textarea>
 <div class="ssec">Andere Stages</div>${SST.map((x,i)=>i==0||i==d.st||!sTpl(i).length?'':`<div style="margin-top:8px;color:${x[1]};font-size:calc(12.5px*var(--fs,1));font-weight:600">${x[0]} (${sDone(d,i)}/${sTpl(i).length})</div>`+sTpl(i).map(x=>ck(x,i)).join('')).join('')}
 </details>
 <div class="row" style="margin-top:16px">${orig?'<button class="btn g" id="s_del" style="color:var(--red)">Löschen</button>':'<span></span>'}<button class="btn" id="s_ok">Speichern</button></div>`);
 const sh=$('sh');
 const grab=()=>{d.t=$('s_t').value.trim();['type','label','dl','released','notes','ref','link','bpm','key'].forEach(k=>d[k]=$('s_'+k).value.trim());if($('s_prio'))d.prio=$('s_prio').value?+$('s_prio').value:null;d.partners=$('s_partners').value.split(',').map(x=>x.trim()).filter(Boolean);sh.querySelectorAll('[data-tt]').forEach(e=>d.todos[+e.dataset.tt].t=e.value)};
 sh.querySelectorAll('.sstg button').forEach(b=>b.onclick=()=>{grab();vs=+b.dataset.i;draw()});
 if($('sset'))$('sset').onclick=()=>{grab();d.st=vs;d.log.push({d:T0,t:'→ '+SST[d.st][0]});if(d.st==7&&!d.released)d.released=T0;draw()};
 sh.querySelectorAll('[data-c]').forEach(b=>b.onchange=()=>{grab();if(b.checked)d.checks[b.dataset.c]=1;else delete d.checks[b.dataset.c];draw()});
 sh.querySelectorAll('[data-ti]').forEach(b=>b.onchange=()=>{grab();d.todos[+b.dataset.ti].d=b.checked;if(b.checked)d.log.push({d:T0,t:'✓ '+d.todos[+b.dataset.ti].t});draw()});
 sh.querySelectorAll('[data-tx]').forEach(b=>b.onclick=()=>{grab();d.todos.splice(+b.dataset.tx,1);draw()});
 sh.querySelectorAll('[data-lx]').forEach(b=>b.onclick=()=>{grab();d.log.splice(+b.dataset.lx,1);draw()});
 const addT=()=>{grab();const v=$('s_nt').value.trim();if(v){d.todos.push({t:v,d:false});draw();$('s_nt').focus()}};
 const addL=()=>{grab();const v=$('s_nl').value.trim();if(v){d.log.push({d:T0,t:v});draw();$('s_nl').focus()}};
 $('s_add').onclick=addT;$('s_nt').onkeydown=e=>{if(e.key=='Enter')addT()};$('s_addl').onclick=addL;$('s_nl').onkeydown=e=>{if(e.key=='Enter')addL()};
 if($('snext'))$('snext').onclick=()=>{grab();d.st++;vs=d.st;d.log.push({d:T0,t:'→ '+SST[d.st][0]});if(d.st==7&&!d.released)d.released=T0;draw()};
 $('s_w').onclick=()=>{grab();d.wait=d.wait?'':'partner';draw()};$('s_p').onclick=()=>{grab();d.paused=!d.paused;draw()};$('s_f').onclick=()=>{grab();d.fav=!d.fav;draw()};$('s_fo').onclick=()=>{grab();d.foc=!d.foc;draw()};
 $('cl').onclick=close;
 $('s_ok').onclick=()=>{grab();if(!d.t){$('s_t').focus();return}if(orig)Object.assign(orig,d);else{D.next++;S.push(d)}close();render();save()};
 if(orig)$('s_del').onclick=()=>{if($('s_del').dataset.c){D.songs=S.filter(x=>x.id!=id);close();render();save()}else{$('s_del').dataset.c=1;$('s_del').textContent='Wirklich löschen?'}};
 };draw()}
function songTplSheet(){const T=STP();const draw=()=>{sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">Checklisten pro Stage</b><button class="x" id="cl">✕</button></div><p class="sub" style="font-size:calc(12.5px*var(--fs,1))">Gilt für alle Songs. Punkte ändern, löschen oder neue hinzufügen.</p>`+SST.map((x,i)=>i==0?'':`<div class="ssec" style="color:${x[1]}">${x[0]}</div>`+(T[i]||[]).map((c,j)=>`<div class="std"><input type="text" data-s="${i}" data-j="${j}" value="${esc(c.t)}"><button class="x" data-rm="${i}-${j}">✕</button></div>`).join('')+`<div class="std"><input type="text" id="nt${i}" placeholder="Neuer Punkt …"><button class="btn g s" data-ad="${i}">+</button></div>`).join('')+`<button class="btn" id="ok" style="width:100%;margin-top:14px">Fertig</button>`);
 const g=()=>$('sh').querySelectorAll('[data-s]').forEach(e=>T[e.dataset.s][e.dataset.j].t=e.value);
 $('sh').querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{g();const[i,j]=b.dataset.rm.split('-');T[i].splice(+j,1);draw()});
 $('sh').querySelectorAll('[data-ad]').forEach(b=>b.onclick=()=>{g();const i=b.dataset.ad,v=$('nt'+i).value.trim();if(v){(T[i]=T[i]||[]).push({id:i+'-n'+(D.next++),t:v});draw()}});
 $('cl').onclick=$('ok').onclick=()=>{g();close();render();save()}};draw()}
/* Markdown für den Vault: Songs.md */
function songsMd(head,dd){let m=head('Songs','♫');const S=SG();
 const sec=(ti,L)=>L.length?`## ${ti} (${L.length})\n`+L.map(s=>{const nx=(s.todos||[]).filter(x=>!x.d).map(x=>x.t);const cl=s.st>0&&s.st<7?sTpl(s.st).filter(x=>!(s.checks||{})[x.id]).map(x=>x.t):[];
  return `### ${s.t} – ${SST[s.st][0]} (${sPct(s)} %)\n- ${sWith(s)}${s.label?' · '+s.label:''}${s.dl?' · Deadline '+dd(s.dl):''}${s.wait?' · ⏳ wartet auf '+(s.wait=='label'?(s.label||'Label'):'Partner'):''}${s.paused?' · ⏸ pausiert':''}\n`+(nx.length?nx.map(x=>`- [ ] ${x}`).join('\n')+'\n':'')+(cl.length?`- Checkliste offen: ${cl.join(' · ')}\n`:'')+((s.log||[]).length?`- Zuletzt: ${dd(s.log[s.log.length-1].d)} – ${s.log[s.log.length-1].t}\n`:'')}).join('\n')+'\n':'';
 m+=sec('🎯 Fokus',S.filter(s=>sFoc(s)).sort(sSort).map(x=>Object.assign({},x,{t:(x.prio?x.prio+'. ':'')+x.t})))+sec('Wartet auf andere',S.filter(s=>s.wait&&s.st<7&&!sFoc(s)))+sec('Weitere in Arbeit',S.filter(s=>sAct(s)&&!sFoc(s)).sort(sSort))+sec('Pausiert',S.filter(s=>s.paused&&s.st<7));
 m+=`## Ideen\n`+(S.filter(s=>s.st==0||(s.st==1&&!s.prio&&!s.wait&&!s.paused&&false)).map(s=>`- ${s.t}${(s.partners||[]).length?' ('+sWith(s)+')':''}`).join('\n')||'_keine_')+'\n\n';
 m+=`## Released\n`+(S.filter(s=>s.st==7).sort((a,b)=>(b.released||'').localeCompare(a.released||'')).map(s=>`- ${s.t}${s.label?' · '+s.label:''}${s.released?' · '+dd(s.released):''}`).join('\n')||'_noch keine_')+'\n';
 return m}

function waitSheet(id,pre){D.waits=D.waits||[];const w=id?D.waits.find(x=>x.id==id):Object.assign({id:D.next,who:'',what:'',since:T0,next:'',a:'musik',_n:1},pre||{});
 sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">${id?'Warte auf …':'Neu: Warte auf …'}</b><button class="x" id="cl">✕</button></div>
 <label>Auf wen?</label><input id="w1" value="${esc(w.who)}"><label>Worauf?</label><input id="w2" value="${esc(w.what)}">
 <div class="g2"><div><label>Seit</label><input type="date" id="w3" value="${w.since}"></div><div><label>Bereich</label><select id="w5">${areaOpts(w.a)}</select></div></div>
 <label>Nächster Schritt (optional)</label><input id="w4" value="${esc(w.next)}" placeholder="z. B. Ab 25.11. nachhaken">
 <div class="row" style="margin-top:16px">${id?'<button class="btn g" id="del" style="color:var(--ok)">✓ Ist angekommen</button>':'<span></span>'}<button class="btn" id="ok">Speichern</button></div>`);
 $('cl').onclick=close;$('ok').onclick=()=>{w.who=$('w1').value.trim();if(!w.who)return;w.what=$('w2').value.trim();w.since=$('w3').value;w.a=$('w5').value;w.next=$('w4').value.trim();if(w._n){delete w._n;D.next++;D.waits.push(w);mcAfter('wait')}close();render();save()};
 if(id)$('del').onclick=()=>{D.waits=D.waits.filter(x=>x.id!=id);close();render();save()}}

/* ---------- Projekte & Ideen ---------- */
const PST={läuft:['Läuft','var(--ok)'],bald:['Als Nächstes','var(--cy)'],idee:['Idee','var(--amb)'],pause:['Pausiert','var(--mu)'],fertig:['Fertig','var(--mu2)']};
let pflt='aktiv';
const PSEC=[['musik','🎛','Musik & Releases','Songs, Releases, alles rund um Tingeltangel-Veröffentlichungen'],['studio','🔊','Sounddesign & Studio','Lernen, Workflow, Ableton & Plugins'],['social','📸','Social & Reichweite','Instagram, Content, Fans gewinnen'],['karriere','🚀','Karriere & Business','Gigs, Bookings, Einnahmen neben dem Labor'],['ki','🤖','Apps & KI','Tools und Automatisierungen, die wir bauen'],['leben','🧭','Lebensoptimierung','Alltag, Ordnung, Zeit für dich'],['labor','🧪','Labor','AMG Lithium & Methoden']];
const psec=id=>PSEC.find(x=>x[0]==id)||PSEC[4];
const DEV={ueberall:['📱','Überall','#4fae6e'],pc:['🖥','Studio-PC','#4db7df'],mac:['💻','MacBook','#b3a1f0'],arbeit:['🏭','Auf Arbeit','#e0a372']};
const SWC={'Claude':'#d9a26a','Claude Code':'#e6c273','Ableton':'#9fd8ff','Serum':'#7fd3c4','Blender':'#ff9a4d','OBS':'#c79bff','ComfyUI':'#ff7aa8','Abacus AI':'#8fd1b4','Obsidian':'#a78bfa','Word':'#7fb8e6','Instagram':'#e39ab8','Metricool':'#7fb3ff','Viberate':'#f2c14e','Gmail':'#d97a7a','YouTube':'#ff6b6b','CapCut':'#e8e8e8','Scanner':'#b0b8bc'};
const swCol=n=>{if(SWC[n])return SWC[n];let h=0;for(const c of n)h=(h*31+c.charCodeAt(0))%360;return `hsl(${h},55%,70%)`};
let pdev='alle';
function tagBar(p){const d=(p.dev||[]).map(k=>DEV[k]?`<span class="tg" style="--c:${DEV[k][2]}">${DEV[k][0]} ${DEV[k][1]}</span>`:'').join(''),w=(p.sw||[]).map(n=>`<span class="tg sw" style="--c:${swCol(n)}">${esc(n)}</span>`).join('');return d||w?`<div class="tags">${d}${w}</div>`:''}
function pCard(p){return `<div class="proj"><div class="row" style="align-items:flex-start"><div><b>${esc(p.t)}</b><div style="margin-top:5px"><span class="chip" style="color:${PST[p.st][1]};border-color:${PST[p.st][1]}">${PST[p.st][0]}</span></div></div><button class="x" data-pe="${p.id}">✎</button></div>
  ${p.desc?`<p>${esc(p.desc)}</p>`:''}${p.next?`<p class="nx">→ ${esc(p.next)}</p>`:''}${p.where?`<code>${esc(p.where)}</code>`:''}
  ${p.st!='fertig'?`<div class="pbtns"><button class="btn s pst" data-ps="${p.id}">▶ Mit Claude starten</button><button class="btn g s" data-pd="${p.id}">✓ Fertig</button></div>`:`<div class="fdone">${p.rate?remo(p.rate)+' '+RATE[p.rate-1][2]:'☆ Noch nicht bewertet'}${p.done?' · '+fd(p.done):''}${p.lesson?'<br><small>'+esc(p.lesson)+'</small>':''}${p.rate?'':`<button class="btn g s" data-pd="${p.id}">Bewerten</button>`}</div>`}${tagBar(p)}</div>`}
function startText(p){return `Lass uns mit dem Projekt „${p.t}“ weitermachen.\nStand: ${p.desc||'–'}\nNächster Schritt: ${p.next||'–'}${p.where?'\nWo es liegt: '+p.where:''}`}
const popen=new Set();let pq='';
function projSug(){const P=D.projects||[],q=pq.trim().toLowerCase(),bx=$('psug');if(!bx)return;if(!q){bx.innerHTML='';bx.style.display='none';return}
 const hl=s=>{s=String(s||'');const i=s.toLowerCase().indexOf(q);return i<0?esc(s):esc(s.slice(0,i))+'<mark>'+esc(s.slice(i,i+q.length))+'</mark>'+esc(s.slice(i+q.length))};
 const sn=p=>{const s=String(p.desc||'');const i=s.toLowerCase().indexOf(q);if(i<0)return esc(s.length>80?s.slice(0,80)+'…':s);const a=Math.max(0,i-30);return(a?'…':'')+hl(s.slice(a,a+100))+(a+100<s.length?'…':'')};
 const R=P.filter(p=>((p.t||'')+' '+(p.desc||'')+' '+(p.next||'')).toLowerCase().includes(q)).sort((a,b)=>(String(b.t).toLowerCase().includes(q))-(String(a.t).toLowerCase().includes(q)));
 bx.innerHTML=R.length?R.slice(0,8).map(p=>`<button data-sg="${p.id}"><b>${hl(p.t)}</b><small>${psec(p.sec||'ki')[1]} ${PST[p.st]?PST[p.st][0]:''}${p.desc?' · '+sn(p):''}</small></button>`).join(''):'<div class="empty" style="padding:10px 12px">Nichts gefunden.</div>';bx.style.display='block';
 bx.querySelectorAll('[data-sg]').forEach(x=>x.onmousedown=e=>{e.preventDefault();bx.style.display='none';projSheet(+x.dataset.sg)})}
function vProj(){const P=D.projects||[],cnt=k=>P.filter(p=>p.st==k).length;
 const F=[['aktiv','Läuft & Als Nächstes'],['idee','Ideen'],['fertig','Fertig'],['alle','Alle']];
 const L=P.filter(p=>pdev=='alle'||(p.dev||[]).includes(pdev)||(p.dev||[]).includes('ueberall')).filter(p=>pflt=='alle'||(pflt=='aktiv'?(p.st=='läuft'||p.st=='bald'):pflt=='idee'?(p.st=='idee'||p.st=='pause'):p.st==pflt)).sort((a,b)=>['läuft','bald','idee','pause','fertig'].indexOf(a.st)-['läuft','bald','idee','pause','fertig'].indexOf(b.st));
 $('v').innerHTML=`<div class="card"><h2><span><i class="ico" style="--c:var(--h-projekte)">✦</i>Deine Projekte</span><button id="padd">+ Projekt</button></h2>
 <p class="sub" style="margin:-4px 0 12px"><b style="color:var(--tx)">▶ Starten</b> kopiert dir einen Satz – in einen neuen Chat mit Claude einfügen, und es geht los.</p>
 <div class="devf"><span>Wo bin ich gerade?</span>${[['alle','Alle'],...Object.entries(DEV).map(([k,v])=>[k,v[0]+' '+v[1]])].map(([k,l])=>`<button data-dv="${k}" class="${pdev==k?'on':''}" style="${k!='alle'?'--c:'+DEV[k][2]:''}">${l}</button>`).join('')}</div>
 <div class="ftabs">${F.map(([k,l])=>`<button data-pf="${k}" class="${pflt==k?'on':''}">${l} <span style="opacity:.6">${k=='aktiv'?cnt('läuft')+cnt('bald'):k=='idee'?cnt('idee')+cnt('pause'):k=='alle'?P.length:cnt(k)}</span></button>`).join('')}</div>
 ${PSEC.map(sc=>{const G=L.filter(p=>(p.sec||'ki')==sc[0]);return G.length?`<div class="psec ${popen.has(sc[0])?'open':''}"><div class="psh" data-sx="${sc[0]}"><span class="pi">${sc[1]}</span><div><b>${sc[2]}</b><small>${sc[3]}</small></div><span class="chip">${G.length}</span><span class="chev">▸</span></div><div class="pgrid">${G.map(pCard).join('')}</div></div>`:''}).join('')||'<div class="empty">Hier ist noch nichts.</div>'}</div></div>
 <div class="card mt"><h2><span><i class="ico" style="--c:var(--h-todos)">💡</i>Schnelle Ideen</span><span class="r">aus dem Capture-Feld</span></h2>${D.ideas.map((x,i)=>`<div class="idea"><span>${AR(x.a).i}</span><div class="t">${esc(x.t)}<br><small class="sub">${fd(x.d)}</small></div><button class="btn g s" data-ip="${i}">→ Projekt</button><button class="btn g s" data-it="${i}">→ To-do</button><button class="x" data-id="${i}">✕</button></div>`).join('')||'<div class="empty">Schreib oben z. B. „Idee: Presetpack aus dem Alien Sound Lab verkaufen“ – landet hier.</div>'}</div>`;
 document.querySelectorAll('[data-pf]').forEach(b=>b.onclick=()=>{pflt=b.dataset.pf;uiSave();render()});document.querySelectorAll('[data-dv]').forEach(b=>b.onclick=()=>{pdev=b.dataset.dv;uiSave();render()});
 document.querySelectorAll('[data-sx]').forEach(h=>h.onclick=()=>{const k=h.dataset.sx;popen.has(k)?popen.delete(k):popen.add(k);h.parentNode.classList.toggle('open',popen.has(k))});
 document.querySelectorAll('[data-pe]').forEach(b=>b.onclick=()=>projSheet(+b.dataset.pe));document.querySelectorAll('[data-pd]').forEach(b=>b.onclick=()=>finishSheet(+b.dataset.pd));$('padd').onclick=()=>projSheet(0);
 document.querySelectorAll('[data-ps]').forEach(b=>b.onclick=async()=>{const p=P.find(x=>x.id==+b.dataset.ps);try{await navigator.clipboard.writeText(startText(p));b.textContent='✓ Kopiert – in neuen Chat einfügen'}catch(e){projSheet(p.id,true)}});
 document.querySelectorAll('[data-ip]').forEach(b=>b.onclick=()=>{const x=D.ideas.splice(+b.dataset.ip,1)[0];D.projects=D.projects||[];D.projects.push({id:D.next++,t:x.t,sec:({musik:'musik',lernen:'studio',labor:'labor',finanzen:'karriere'})[x.a]||'leben',st:'idee',desc:'',next:'',where:'',since:x.d});render();save()});
 document.querySelectorAll('[data-it]').forEach(b=>b.onclick=()=>{const x=D.ideas.splice(+b.dataset.it,1)[0];D.todos.push(withG({id:D.next++,t:x.t,a:x.a,p:3,d:'',done:false}));render();save()});
 document.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{D.ideas.splice(+b.dataset.id,1);render();save()});
}
function finishSheet(id){const p=D.projects.find(x=>x.id==id),a=AR(PA(p));let pick=p.rate||0;
 sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">✓ Projekt abschließen</b><button class="x" id="cl">✕</button></div>
 <div style="font-size:calc(15px*var(--fs,1));margin:4px 0 2px"><b>${esc(p.t)}</b></div>
 <label>Wie zufrieden bist du mit dem Projekt?</label><div class="rate">${RATE.map(([n,e,l])=>`<button data-rt="${n}" class="${pick==n?'on':''}"><span>${e}</span><small>${l}</small></button>`).join('')}</div>
 <label>Was nimmst du mit? (optional)</label><input id="fl" value="${esc(p.lesson||'')}" placeholder="z. B. lief super · nächstes Mal früher anfangen">
 <div style="margin-top:10px;font-size:calc(12px*var(--fs,1));color:var(--mu)">Zählt für ${a.i} ${esc(a.n)}: Der Zufriedenheitsbalken dort berechnet sich aus allen fertigen Projekten.</div>
 <div class="row" style="margin-top:14px"><span></span><button class="btn" id="fok" ${pick?'':'disabled style="opacity:.4"'}>✓ Abschließen</button></div>`);
 $('cl').onclick=close;document.querySelectorAll('[data-rt]').forEach(b=>b.onclick=()=>{pick=+b.dataset.rt;document.querySelectorAll('[data-rt]').forEach(x=>x.classList.toggle('on',x==b));$('fok').disabled=false;$('fok').style.opacity=1});
 $('fok').onclick=()=>{if(!pick)return;p.rate=pick;p.lesson=$('fl').value.trim();if(p.st!='fertig'){p.st='fertig';p.done=T0}areaRecalc(PA(p));close();render();save()}}
function projSheet(id,showStart){D.projects=D.projects||[];const p=id?D.projects.find(x=>x.id==id):{id:D.next,t:'',sec:'ki',st:'idee',desc:'',next:'',where:'',since:T0,_n:1};
 sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">${id?'Projekt':'Neues Projekt'}</b><button class="x" id="cl">✕</button></div>
 ${id?(p.st!='fertig'?`<button class="btn fin" id="pfin">✓ Projekt ist fertig</button>`:`<div class="fdone">${p.rate?remo(p.rate)+' '+RATE[p.rate-1][2]:'☆ Noch nicht bewertet'}${p.done?' · fertig seit '+fd(p.done):''}${p.lesson?'<br><small>'+esc(p.lesson)+'</small>':''}<button class="btn g s" id="pfin">${p.rate?'Bewertung ändern':'Jetzt bewerten'}</button></div>`):''}
 ${showStart?`<label>Diesen Text in einen neuen Chat mit Claude einfügen</label><textarea readonly>${esc(startText(p))}</textarea>`:''}
 <label>Name</label><input id="p1" value="${esc(p.t)}"><div class="g2"><div><label>Status</label><select id="p2">${Object.entries(PST).map(([k,v])=>`<option value="${k}" ${p.st==k?'selected':''}>${v[0]}</option>`).join('')}</select></div><div><label>Sektion</label><select id="p3">${PSEC.map(x=>`<option value="${x[0]}" ${(p.sec||'ki')==x[0]?'selected':''}>${x[1]} ${x[2]}</option>`).join('')}</select></div></div>
 <label>Zählt für Lebensbereich</label><select id="p8">${D.areas.map(a=>`<option value="${a.id}" ${PA(p)==a.id?'selected':''}>${a.i} ${esc(a.n)}</option>`).join('')}</select>
 <label>Wo kann ich daran arbeiten?</label><div class="devpick">${Object.entries(DEV).map(([k,v])=>`<label class="dvp"><input type="checkbox" data-dk="${k}" ${(p.dev||[]).includes(k)?'checked':''}> ${v[0]} ${v[1]}</label>`).join('')}</div>
 <label>Software (mit Komma trennen)</label><input id="p7" value="${esc((p.sw||[]).join(', '))}" placeholder="z. B. Ableton, Claude Code">
 <label>Worum geht's / Stand</label><textarea id="p4">${esc(p.desc)}</textarea><label>Nächster Schritt</label><input id="p5" value="${esc(p.next)}"><label>Wo es liegt (Ordner, Chat, Tool)</label><input id="p6" value="${esc(p.where)}">
 <div class="row" style="margin-top:16px">${id?'<button class="btn g" id="del" style="color:var(--p1)">Löschen</button>':'<span></span>'}<button class="btn" id="ok">Speichern</button></div>`);
 $('cl').onclick=close;$('ok').onclick=()=>{p.t=$('p1').value.trim();if(!p.t)return;p.st=$('p2').value;p.sec=$('p3').value;p.desc=$('p4').value.trim();p.next=$('p5').value.trim();p.where=$('p6').value.trim();p.dev=[...document.querySelectorAll('[data-dk]')].filter(c=>c.checked).map(c=>c.dataset.dk);p.sw=$('p7').value.split(',').map(x=>x.trim()).filter(Boolean);const oa=PA(p);p.a=$('p8').value;if(p._n){delete p._n;D.next++;D.projects.push(p)}if(p.st=='fertig'&&!p.done)p.done=T0;areaRecalc(oa);areaRecalc(p.a);close();render();save();if(p.st=='fertig'&&!p.rate)finishSheet(p.id)};
 if($('pfin'))$('pfin').onclick=()=>finishSheet(p.id);
 if(id)$('del').onclick=()=>{if($('del').dataset.c){D.projects=D.projects.filter(x=>x.id!=id);close();render();save()}else{$('del').dataset.c=1;$('del').textContent='Wirklich löschen?'}}}

/* ---------- Views ---------- */
/* 0.33 To-do-Gruppen: To-dos mit gleichem Feld g werden zu einem aufklappbaren Punkt (Kevin, 02.12.2026).
   0.50 (Kevin, 07.12.2026): Die Gruppe steht in JEDER Prio-Spalte, in der sie offene To-dos hat, dort nur mit den To-dos dieser Prio. Ist der letzte hohe abgehakt, verschwindet sie unter Hoch, bleibt aber unter Mittel/Niedrig. Startet zugeklappt. */
const TGK='los-tgfold';let tgOpen={};try{tgOpen=JSON.parse(localStorage.getItem(TGK)||'{}')||{}}catch(e){}
const tgSave=()=>{try{localStorage.setItem(TGK,JSON.stringify(tgOpen))}catch(e){}};
const tdSort=(a,b)=>(a.d||'9').localeCompare(b.d||'9');
function tgCols(L){const G={},cols={1:[],2:[],3:[]};
 L.forEach(t=>{const g=(t.g||'').trim();if(g){(G[g]=G[g]||[]).push(t)}else cols[t.p]&&cols[t.p].push({t,k:t.d||'9'})});
 Object.entries(G).forEach(([g,M])=>{if(M.length<2){cols[M[0].p].push({t:M[0],k:M[0].d||'9'});return}[1,2,3].forEach(p=>{const N=M.filter(x=>x.p==p).sort(tdSort);if(N.length)cols[p].push({g,M:N,k:N[0].d||'9',key:g+'@'+p})})});
 [1,2,3].forEach(p=>cols[p].sort((a,b)=>a.k.localeCompare(b.k)||(a.g?0:1)-(b.g?0:1)));return cols}
function tgRow(e){if(!e.g)return todoRow(e.t).replace('class="item','class="tc item');
 const on=!!tgOpen[e.key],a=AR(e.M[0].a),nd=e.k!='9'?e.k:'',dd=nd?days(nd):null;
 return `<div class="tdg ${on?'on':''}"><button class="tdgh" data-tg="${esc(e.key)}"><span class="tdga">${on?'▾':'▸'}</span><span class="t">${esc(e.g)}<small><span class="chip">${e.M.length} ${e.M.length==1?'Punkt':'Punkte'}</span><span class="chip" style="color:${a.c}">${a.i} ${esc(a.n)}</span>${nd?`<span class="chip" style="${dd<0?'color:var(--red)':dd<=1?'color:var(--cy)':''}">nächstes: ${dd==0?'heute':dd==1?'morgen':dd<0?'überfällig · '+fd(nd):fd(nd)}</span>`:''}</small></span></button>${on?`<div class="tdgb">${e.M.map(t=>todoRow(t,false).replace('class="item','class="tc item')).join('')}</div>`:''}</div>`}
function bindTg(root=document){root.querySelectorAll('[data-tg]').forEach(b=>b.onclick=()=>{const g=b.dataset.tg;tgOpen[g]=!tgOpen[g];if(!tgOpen[g])delete tgOpen[g];tgSave();render()})}
function todoRow(t,showArea=true){const a=AR(t.a),dd=t.d?days(t.d):null;
 return `<div class="item ${t.done?'done':''}"><button class="ck ${t.done?'on':''}" data-done="${t.id}">${t.done?'✓':''}</button><div class="t">${esc(t.t)}<small>${showArea?`<span class="chip" style="color:${a.c}">${a.i} ${esc(a.n)}</span>`:''}${t.rep?`<span class="chip" style="color:var(--amb)">↻ ${REP[t.rep][0]}</span>`:''}${t.d?`<span class="chip" style="${dd<0&&!t.done?'color:var(--red)':dd<=1?'color:var(--cy)':''}">${dd==0?'heute':dd==1?'morgen':dd<0?'überfällig · '+fd(t.d):fd(t.d)}</span>`:''}</small>${csBtn(t)}</div><button class="x" data-ed="${t.id}">✎</button></div>`}
function bindTodos(){document.querySelectorAll('#v [data-done]').forEach(b=>b.onclick=e=>{e.stopPropagation();tickU(D.todos.find(x=>x.id==+b.dataset.done))});
 document.querySelectorAll('#v [data-ed]').forEach(b=>b.onclick=()=>todoSheet(+b.dataset.ed));bindTg($('v'))}
function focusList(){const o=open();const due=o.filter(t=>t.d&&days(t.d)<=2).sort((a,b)=>a.d.localeCompare(b.d));const hi=o.filter(t=>t.p==1&&!due.includes(t));return[...due,...hi].slice(0,6)}
function evRow(e){const d=P(e.d),dd=days(e.d),a=AR(e.a);return `<div class="ev"><div class="date"><small>${WD[d.getDay()]}</small><b>${d.getDate()}</b><small>${MO[d.getMonth()]}</small></div><div class="evt" style="flex:1;min-width:0;font-size:calc(14px*var(--fs,1))">${e.gig?'🎤 ':e.dl?'⏰ ':''}${evTime(e)}${esc(e.t)}<div style="margin-top:3px"><span class="chip" style="color:${a.c}">${a.i} ${esc(a.n)}</span>${e.ca?'<span class="chip">Datum ca.</span>':''}</div></div><div class="evx"><div class="cd">${dd==0?'heute':dd==1?'morgen':'in '+dd+' T.'}</div><button class="x" data-eve="${e.id}">✎</button></div></div>`}
function upcoming(n){return EVX().filter(e=>days(e.e||e.d)>=0).sort((a,b)=>a.d.localeCompare(b.d)||(a.z||'99').localeCompare(b.z||'99')).slice(0,n)}
function bindEv(root=document){root.querySelectorAll('[data-eve]').forEach(b=>b.onclick=()=>evSheet(+b.dataset.eve))}

function todoPanel(){const o=open(),T=TH(),C=tgCols(o);return `<div class="cols">${[1,2,3].map(p=>{const L=C[p];return `<div class="col"><h3><span class="dot" style="background:${PC(p)};color:${PC(p)}"></span>${['','Hoch','Mittel','Niedrig'][p]} <span class="chip">${L.length}</span></h3>${L.slice(0,5).map(tgRow).join('')||'<div class="empty">Leer 🎉</div>'}${L.length>5?`<a class="more" href="#todos">+ ${L.length-5} weitere →</a>`:''}</div>`}).join('')}</div>`}
function habToday(){return D.habits.map(h=>{const d=habDone(h),ic=(h.t.match(/^\S+/)||[''])[0],nm=h.t.replace(/^\S+\s*/,''),c=((D.hlog[WK]||{})[h.id]||[]).filter(Boolean).length;return `<div class="hrow"><div class="ib">${esc(ic)}</div><div class="t">${esc(nm)}<small>${c}/${h.goal} DIESE WOCHE</small></div><button class="ck ${d?'on':''}" data-ht="${h.id}">${d?'✓':''}</button></div>`}).join('')}
function bindStart(){bindTodos();document.querySelectorAll('[data-ht]').forEach(b=>b.onclick=()=>{const L=D.hlog[WK]=D.hlog[WK]||{};const r=L[b.dataset.ht]=L[b.dataset.ht]||[0,0,0,0,0,0,0];r[todayIdx]=r[todayIdx]?0:1;save();refreshSide()})}
/* ---------- 0.35 Startseite neu (Kevin, 02.12.2026): in 5 Sekunden wissen, was heute los ist ----------
   Oben das Wichtigste, nichts doppelt, kein Zoomen. Nexus raus, To-do-Spalten/Mails/Zahlen/Check-in-Liste liegen in ihren Reitern. */
const evTime=e=>e.z?e.z+' · ':'';
function slotRange(s){const m=String(s||'').match(/(\d{1,2})(?::(\d{2}))?(?:\s*[–-]\s*(\d{1,2})(?::(\d{2}))?)?/);if(!m)return null;
 return[+m[1]+(m[2]?+m[2]/60:0),m[3]!=null?+m[3]+(m[4]?+m[4]/60:0):null]}
/* ---------- 0.58 Wochenplan + Wochen-Score (Kevin, 12.12.2026) ----------
   Termine, deren Text mit „Plan:“ beginnt, sind Plan-Blöcke. Gibt es heute welche, baut sich die Tagesleiste daraus
   (Labor kommt weiter aus der Schicht). Ende steht im Text als „(bis 18:00)“, weil die Zentrale nur eine Uhrzeit kennt.
   Block antippen = geschafft (e.ok = Datum). Plan-Blöcke stehen nur im Kalender-Reiter, nicht doppelt in Heute/Listen. */
const isPlan=e=>/^Plan:/i.test(e&&e.t||'');
const EVX=()=>D.events.filter(e=>!isPlan(e));
const plT=e=>String(e.t||'').replace(/^Plan:\s*/i,'').replace(/\s*\((bis \d{1,2}:\d{2}|wann du willst)\)\s*$/i,'');
const plEnd=e=>{const m=String(e.t||'').match(/\(bis (\d{1,2}):(\d{2})\)/);return m?+m[1]+(+m[2])/60:null};
const hmN=x=>{const m=String(x||'').match(/^(\d{1,2}):(\d{2})/);return m?+m[1]+(+m[2])/60:null};
const hmS=h=>{h=((h%24)+24)%24;return Math.floor(h)+':'+pad(Math.round((h%1)*60))};
const plDur=e=>{const a=hmN(e.z),b=plEnd(e);if(a==null||b==null)return 0;let d=b-a;if(d<=0)d+=24;return d};
const plOn=ds=>D.events.filter(e=>isPlan(e)&&e.d==ds).sort((a,b)=>(a.z||'99').localeCompare(b.z||'99'));
function dayBar(){const PL=plOn(T0);if(!PL.length)return dayBarAlt();
 const now=new Date(),h=now.getHours()+now.getMinutes()/60,S=[];
 (PLAN[shift(T0)]||[]).forEach(([a,b])=>{if(/labor/i.test(a))S.push({a,b,r:slotRange(b)})});
 PL.forEach(e=>{const st=hmN(e.z),en=plEnd(e);S.push({a:plT(e),b:st!=null?hmS(st)+(en!=null?'–'+hmS(en):''):'wann du willst',r:st!=null?[st,en]:null,ev:e})});
 S.sort((x,y)=>(x.r?x.r[0]:99)-(y.r?y.r[0]:99));
 S.forEach((x,i)=>{const r=x.r;if(!r)return;if(r[1]==null){const n=S.slice(i+1).find(y=>y.r);r[1]=n?n.r[0]:24}if(r[1]<=r[0])r[1]+=24});
 let cur=-1;S.forEach((x,i)=>{if(x.r&&cur<0&&h>=x.r[0]&&h<x.r[1])cur=i});
 return `<div class="h5bar">${S.map((x,i)=>{const r=x.r,past=!!(r&&(i<cur||(cur<0&&r[1]<=h))),e=x.ev,ok=e&&e.ok;
  return `<div class="h5slot ${i==cur?'now':''} ${past?'past':''} ${e?'pl':''} ${ok?'ok':''}" ${e?`data-pb="${e.id}" title="Antippen = geschafft"`:''}>${ok?'<em class="okm">✓ geschafft</em>':i==cur?'<em>Jetzt</em>':''}<b>${esc(x.a)}</b><small>${esc(x.b)}</small></div>`}).join('')}</div>`}
const wkMon=ds=>{const d=P(ds);d.setDate(d.getDate()-(d.getDay()+6)%7);return iso(d)};
const wkAdd=(ds,n)=>{const d=P(ds);d.setDate(d.getDate()+n);return iso(d)};
const PCAT=[['🎬','Aufnahmen',/aufnahme/i],['🎛','Ableton',/ableton/i,1],['🧪','Psychemist',/psychemist/i],['📸','Insta',/insta/i],['🧘','Meditation',/meditation/i],['💜','Marie',/marie/i]];
function plStats(mon,live){const end=wkAdd(mon,6),now=new Date(),h=now.getHours()+now.getMinutes()/60;
 const B=D.events.filter(e=>isPlan(e)&&e.d>=mon&&e.d<=end);
 const due=e=>!live||e.d<T0||!!e.ok||(e.d==T0&&plEnd(e)!=null&&(plEnd(e)<=hmN(e.z)?false:plEnd(e)<=h));   // läuft die Woche noch: nur, was schon vorbei ist (oder schon abgehakt); Prüfer 12.12.: fällig erst ab Blockende
 const D2=B.filter(due),ok=B.filter(e=>e.ok);
 const cat=PCAT.map(([i,n,re,hrs])=>{const c=B.filter(e=>re.test(e.t));const k=c.filter(e=>e.ok);
  return {i,n,hrs,all:hrs?c.reduce((a,e)=>a+plDur(e),0):c.length,ok:hrs?k.reduce((a,e)=>a+plDur(e),0):k.length}}).filter(c=>c.all>0);
 const dayP=[0,1,2,3,4,5,6].map(i=>{const ds=wkAdd(mon,i),x=B.filter(e=>e.d==ds),d=x.filter(due);return {ds,n:x.length,due:d.length,ok:x.filter(e=>e.ok).length}});
 return {n:B.length,due:D2.length,ok:ok.length,pct:D2.length?Math.round(ok.length/D2.length*100):null,cat,dayP}}
function scoreCard(){let mon=wkMon(T0),A=plStats(mon,true),pre=false;
 if(!A.n){const nm=wkAdd(mon,7),N=plStats(nm,true);if(!N.n)return '';mon=nm;A=N;pre=true}   // 0.60: Vorschau, wenn erst nächste Woche geplant ist (Kevin sah die Karte am Sa 12.12. nicht)
 const V=plStats(wkAdd(mon,-7),false),hist=[];for(let w=1;w<=12;w++){const s=plStats(wkAdd(mon,-7*w),false);if(s.n)hist.push(s.pct||0)}
 const best=hist.length?Math.max(...hist):null,pct=A.pct==null?0:A.pct;
 let vgl;if(pre)vgl=`<span class="ws-v">Startet <b>${fd(mon)}</b> · Block in der Tagesleiste antippen = geschafft</span>`;
 else if(!V.n)vgl='<span class="ws-v">Erste Plan-Woche – ab nächster Woche siehst du hier den Vergleich</span>';
 else if(!A.due)vgl=`<span class="ws-v">Vorwoche <b>${V.pct||0} %</b> · heute geht's los</span>`;
 else{const df=pct-(V.pct||0);vgl=`<span class="ws-v">Vorwoche <b>${V.pct||0} %</b> <i class="${df>=0?'up':'dn'}">${df>=0?'▲ +':'▼ '}${df} %</i>${best!=null&&pct>best&&A.due>=20?' · 🏆 neuer Rekord':''}</span>`}
 let streak=0;for(let i=0;i<60;i++){const ds=wkAdd(T0,-i),x=D.events.filter(e=>isPlan(e)&&e.d==ds);if(!x.length){if(i==0)continue;break}
  const hh=new Date().getHours()+new Date().getMinutes()/60,due=ds<T0?x:x.filter(e=>e.ok||plEnd(e)!=null&&plEnd(e)>hmN(e.z)&&plEnd(e)<=hh);if(ds==T0&&!due.length)continue;
  if(x.filter(e=>e.ok).length/Math.max(due.length,1)>=.75)streak++;else{if(ds==T0)continue;break}}
 const fmt=(c,v)=>c.hrs?String(Math.round(v*10)/10).replace('.',','):v;
 const WDn=['Mo','Di','Mi','Do','Fr','Sa','So'];
 return `<div class="card h5c wsc" id="wscore" style="order:1"><h2><span><i class="ico" style="--c:var(--p1)">🏆</i>Wochen-Score</span><span class="r">${pre?'Vorschau':streak>=2?'🔥 '+streak+' Tage in Folge':'Block antippen = geschafft'}</span></h2>
 <div class="ws-top"><div class="ws-big">${pre?'0\u00a0%':A.pct==null?'–':pct+'\u00a0%'}</div><div class="ws-sub"><span>${pre?`Nächste Woche: <b>${A.n} Blöcke</b> geplant`:`${A.ok} von ${A.due} fälligen Blöcken geschafft <small>(${A.n} geplant)</small>`}</span>${vgl}</div></div>
 <div class="ws-bar"><i style="width:${pct}%"></i>${V.n?`<u style="left:${V.pct||0}%" title="Vorwoche"></u>`:''}</div>
 <div class="ws-cats">${A.cat.map(c=>`<div class="ws-cat ${c.ok>=c.all?'full':''}"><span>${c.i}</span><b>${fmt(c,c.ok)}<small>/${fmt(c,c.all)}${c.hrs?' h':''}</small></b><em>${c.n}</em></div>`).join('')}</div>
 <div class="ws-days">${A.dayP.map((d,i)=>{const q=d.due?d.ok/d.due:null,cl=d.ds==T0?'td':'';return `<div class="ws-day ${cl}"><i style="--q:${q==null?0:q}" class="${q==null?'na':q>=.75?'g':q>=.4?'m':'l'}"></i><small>${WDn[i]}</small></div>`}).join('')}</div></div>`}
function plRefresh(){const b=document.querySelector('.h5bar');if(b){const sl=b.scrollLeft;b.outerHTML=dayBar();const n=document.querySelector('.h5bar');if(n)n.scrollLeft=sl}const c=$('wscore');if(c){const x=scoreCard();if(x)c.outerHTML=x}}
function plCenter(){const b=document.querySelector('.h5bar'),n=b&&(b.querySelector('.now')||b.querySelector('.h5slot:not(.past)'));if(b&&n)b.scrollLeft=Math.max(0,n.offsetLeft-b.offsetLeft-12)}
document.addEventListener('click',ev=>{const s=ev.target.closest&&ev.target.closest('[data-pb]');if(!s)return;const e=D.events.find(x=>String(x.id)==s.dataset.pb);if(!e)return;
 if(e.ok)delete e.ok;else e.ok=T0;save();plRefresh()});
function dayBarAlt(){const P=PLAN[shift(T0)]||PLAN.frei,now=new Date(),h=now.getHours()+now.getMinutes()/60;
 const R=P.map(x=>slotRange(x[1]));R.forEach((r,i)=>{if(!r)return;if(r[1]==null){const n=R.slice(i+1).find(Boolean);r[1]=n?n[0]:24}if(r[1]<=r[0])r[1]+=24});
 let cur=-1;R.forEach((r,i)=>{if(r&&cur<0&&h>=r[0]&&h<r[1])cur=i});   // nach Mitternacht nichts als „Jetzt“ raten (Prüfer 02.12.)
 return `<div class="h5bar">${P.map(([a,b],i)=>{const r=R[i],past=cur<0?(r&&r[1]<=24&&r[1]<=h):i<cur;
  return `<div class="h5slot ${i==cur?'now':''} ${past?'past':''}">${i==cur?'<em>Jetzt</em>':''}<b>${esc(a)}</b><small>${esc(b)}</small></div>`}).join('')}</div>`}
const evOn=(e,ds)=>e.d==ds||(e.e&&e.d<=ds&&e.e>=ds);
/* 0.47 (Kevin, 06.12.2026): „Heute wichtig“ zeigt NUR, was heute dran oder überfällig ist.
   Hohe Priorität allein reicht nicht – ein Prio-1-To-do für morgen gehört in „Diese Woche wichtig“, nie in „Heute“. */
const pSort=(a,b)=>(a.p||2)-(b.p||2)||(a.d||'9').localeCompare(b.d||'9');
function todayList(){return open().filter(t=>t.d&&days(t.d)<=0).sort((a,b)=>{const x=days(a.d)<0,y=days(b.d)<0;return y-x||pSort(a,b)})}
/* „Diese Woche wichtig“: To-dos der nächsten 7 Tage (ab morgen) + wichtige ohne Datum, wichtigste zuerst */
function weekList(){return open().filter(t=>t.d?(days(t.d)>=1&&days(t.d)<=7):t.p==1).sort(pSort)}
let h5Auf={};   // aufgeklappte Listen auf der Startseite (bleibt beim Abhaken offen)
const H5N=3;    // so viele werden gezeigt, der Rest lässt sich aufklappen
function h5Liste(id,rows){if(rows.length<=H5N)return rows.join('');const auf=!!h5Auf[id];
 return rows.slice(0,H5N).join('')+`<div class="h5mehr${auf?' auf':''}" data-h5l="${id}">${rows.slice(H5N).join('')}</div>`+
  `<button class="more h5auf" type="button" data-h5auf="${id}">${auf?'▴ weniger anzeigen':'▾ '+(rows.length-H5N)+' weitere anzeigen'}</button>`}
function h5Wo(t){const tag=!t.d?['ohne Datum','var(--mu)']:[(days(t.d)==1?'morgen · ':'')+fd(t.d),'var(--cy)'];
 return `<div class="h5row"><button class="ck" data-done="${t.id}"></button><div class="t" data-ed="${t.id}"><span class="tx">${esc(t.t)}</span><small><span style="color:${tag[1]}">${tag[0]}</span>${t.p==1?` · <span style="color:var(--p1)">wichtig</span>`:''}${t.g?' · '+esc(t.g):''}</small></div></div>`}
function bindH5Auf(){document.querySelectorAll('#v [data-h5auf]').forEach(b=>b.onclick=()=>{const id=b.dataset.h5auf;h5Auf[id]=!h5Auf[id];
 const box=document.querySelector(`#v [data-h5l="${id}"]`);if(box)box.classList.toggle('auf',h5Auf[id]);
 b.textContent=h5Auf[id]?'▴ weniger anzeigen':'▾ '+(box?box.children.length:0)+' weitere anzeigen'})}
function h5Todo(t){const dd=t.d?days(t.d):null,tag=dd!=null&&dd<0?['überfällig','var(--red)']:dd==0?['heute','var(--cy)']:t.p==1?['wichtig','var(--p1)']:null;
 return `<div class="h5row"><button class="ck" data-done="${t.id}"></button><div class="t" data-ed="${t.id}"><span class="tx">${esc(t.t)}</span>${tag?`<small style="color:${tag[1]}">${tag[0]}${dd!=null&&dd!=0?(dd<0?' · ':' · bis ')+fd(t.d):''}${t.g?' · '+esc(t.g):''}</small>`:t.g?`<small>${esc(t.g)}</small>`:''}</div></div>`}
function h5Ev(e){return `<div class="h5row ev5" data-eve="${e.id}"><i>${e.gig?'🎤':e.dl?'⏰':'📅'}</i><div class="t">${evTime(e)}${esc(e.t)}</div></div>`}
function heuteCard(){const tm=new Date(TODAY);tm.setDate(tm.getDate()+1);const ST=SH[shift(iso(tm))]||SH.frei;
 const evs=EVX().filter(e=>evOn(e,T0)&&!/urlaub/i.test(e.t)).sort((a,b)=>(a.z||'99').localeCompare(b.z||'99')),L=todayList();
 const sd=SG().filter(s=>s.dl&&s.st<7&&days(s.dl)<=0);
 return `<div class="card h5c" style="order:1"><h2><span><i class="ico" style="--c:var(--h-leben)">☀</i>Heute wichtig</span><span class="r">Morgen: ${esc(ST[0])}</span></h2>
 ${h5Liste('heute',[...evs.map(h5Ev),...sd.map(s=>`<div class="h5row ev5" data-song="${s.id}"><i>⏰</i><div class="t">Song-Deadline: ${esc(s.t)}${days(s.dl)<0?`<small style="color:var(--red)">überfällig · ${fd(s.dl)}</small>`:''}</div></div>`),...L.map(h5Todo)])}
 ${!evs.length&&!L.length&&!sd.length?'<div class="empty">Heute nichts Dringendes – Zeit fürs Studio 🎛</div>':''}</div>`}
function wocheCard(){const L=weekList(),a=new Date(TODAY),b=new Date(TODAY);a.setDate(a.getDate()+1);b.setDate(b.getDate()+7);
 return `<div class="card h5c" style="order:2"><h2><span><i class="ico" style="--c:var(--p1)">★</i>Diese Woche wichtig</span><span class="r">${pad(a.getDate())}.${pad(a.getMonth()+1)}. – ${pad(b.getDate())}.${pad(b.getMonth()+1)}.</span></h2>
 ${h5Liste('woche',L.map(h5Wo))||'<div class="empty">Für die nächsten 7 Tage ist nichts Wichtiges eingetragen.</div>'}</div>`}
function weekCard(){const out=[];
 for(let i=1;i<=7;i++){const d=new Date(TODAY);d.setDate(d.getDate()+i);const ds=iso(d);
  const ev=EVX().filter(e=>e.d==ds&&!/urlaub/i.test(e.t)).sort((a,b)=>(a.z||'99').localeCompare(b.z||'99')),td=[],   /* 0.47: To-dos stehen in „Diese Woche wichtig“ */sd=SG().filter(s=>s.dl==ds&&s.st<7);
  if(!ev.length&&!td.length&&!sd.length)continue;const sh=shift(ds),sl={früh:'Früh',spät:'Spät',frei:'frei',urlaub:'Urlaub',tag:'Tag'}[sh]||'';
  out.push(`<div class="h5day"><div class="h5d"><b>${i==1?'Morgen':WD[d.getDay()]+' '+pad(d.getDate())+'.'}</b><small class="${sh=='spät'?'sp':sh=='früh'?'fr':''}">${sl}</small></div><div class="h5dl">
   ${ev.map(e=>`<div class="h5li" data-eve="${e.id}">${e.gig?'🎤 ':e.dl?'⏰ ':'📅 '}${evTime(e)}${esc(e.t)}${e.e&&e.e!=e.d?' (bis '+fd(e.e)+')':''}</div>`).join('')}
   ${sd.map(s=>`<div class="h5li" data-song="${s.id}">⏰ Song-Deadline: ${esc(s.t)}</div>`).join('')}
   ${td.map(t=>`<div class="h5li" data-ed="${t.id}">☐ ${esc(t.t)}</div>`).join('')}</div></div>`)}
 const later=EVX().filter(e=>days(e.d)>7).sort((a,b)=>a.d.localeCompare(b.d))[0];
 return `<div class="card h5c" style="order:3"><h2><span><i class="ico" style="--c:var(--h-kalender)">▦</i>Nächste 7 Tage</span><a href="#kalender">Kalender →</a></h2>
 ${out.join('')||'<div class="empty">Die nächsten 7 Tage ist nichts eingetragen.</div>'}
 ${later?`<div class="h5later">Danach: <b>${fd(later.d)}</b> · ${esc(later.t)} <span>in ${days(later.d)} T.</span></div>`:''}</div>`}
function songsCard(){const A=SG().filter(s=>sFoc(s)).sort(sSort),W=SG().filter(s=>s.wait&&s.st<7&&!s.paused&&!sFoc(s));
 return `<div class="card h5c" style="order:4"><h2><span><i class="ico" style="--c:var(--h-musik)">♫</i>Songs im Fokus</span><a href="#musik">Alle Songs →</a></h2>
 ${A.slice(0,5).map(s=>songRow(s,1)).join('')||'<div class="empty">Noch kein Song im Fokus – im Song auf „🎯 Fokus“ tippen.</div>'}
 ${A.length>5?`<a class="more" href="#musik">+ ${A.length-5} weitere im Fokus →</a>`:''}
 ${W.length?`<a class="h5later" href="#musik">⏳ ${W.length} Songs warten auf andere (Label/Partner) →</a>`:''}</div>`}
function waitCard(){const L=[...(D.waits||[])].sort((a,b)=>(a.since||'9').localeCompare(b.since||'9'));
 return `<div class="card h5c" style="order:5"><h2><span><i class="ico" style="--c:var(--h-warten)">⏳</i>Warte auf …</span><span><a href="#musik" data-jump="warteauf" style="margin-right:10px">Alle ${L.length} →</a><button data-wt="0">+ Neu</button></span></h2>
 ${L.slice(0,3).map(w=>{const s=since(w.since);return `<div class="h5row ev5" data-wt="${w.id}"><div class="t"><b>${esc(w.who)}</b>${w.next?`<small>→ ${esc(w.next)}</small>`:`<small>${esc(w.what)}</small>`}</div><span class="chip" style="${s>=10?'color:var(--p1);border-color:var(--p1)':''}">${s==null?'seit ?':s==0?'seit heute':'seit '+s+' T.'}</span></div>`}).join('')||'<div class="empty">Du wartest gerade auf niemanden.</div>'}</div>`}
function checkinLine(){const L=D.log||[];return `<button class="h5ci" id="h5ci"><i>⌁</i><span>Check-in mit Claude · ${L[0]?'zuletzt '+fdt(L[0].at):'noch keiner'}</span><em>Ansehen ›</em></button>`}
function checkinSheet(){const L=D.log||[];sheet(`<div class="row"><b style="font-size:calc(17px*var(--fs,1))">⌁ Check-ins mit Claude</b><button class="x" id="cl">✕</button></div>
 <div style="margin-top:10px">${L.slice(0,6).map(c=>`<div class="logc"><code>${fdt(c.at)}</code>${c.items.map(i=>`<div class="li">${esc(i)}</div>`).join('')}</div>`).join('')||'<div class="empty">Noch keine Check-ins.</div>'}</div>
 <button class="btn w" id="h5rev" style="margin-top:12px;width:100%">Wochen-Check-in starten</button>`);
 $('cl').onclick=close;$('h5rev').onclick=reviewSheet}
/* ---------- 0.36 Nexus neu (Kevin, 02.12.2026 abends): animiert, ohne Zoom, ohne Scroll-Falle ----------
   Mitte = Life Score, 7 Punkte im Kreis mit je einer kleinen Live-Info. Antippen → darunter die wichtigen Einzelpunkte.
   Darunter ein Ticker, der alle paar Sekunden eine kleine wichtige Sache zeigt. */
let N5sel=(()=>{try{return localStorage.getItem('los-n5')||'todos'}catch(e){return 'todos'}})(),N5tick=0;
function n5Nodes(){const o=open(),t=ftot(),od=o.filter(x=>x.d&&days(x.d)<0).length,hi=o.filter(x=>x.p==1).length;
 const ev7=EVX().filter(e=>days(e.d)>=0&&days(e.d)<=7&&!/urlaub/i.test(e.t)),foc=SG().filter(s=>sFoc(s)),run=(D.projects||[]).filter(p=>p.st=='läuft'),mc=mcOpen(),W=D.waits||[];
 const oldW=[...W].filter(w=>w.since&&w.since<=T0).sort((a,b)=>a.since.localeCompare(b.since))[0];
 return[
  {k:'todos',n:'To-dos',c:'var(--h-todos)',f:od?od+' überfällig':o.length+' offen',hot:od>0||hi>0,sub:hi?hi+' hoch':''},
  {k:'kalender',n:'Kalender',c:'var(--h-kalender)',f:ev7.length?ev7.length+' in 7 Tagen':'frei',hot:EVX().some(e=>days(e.d)==0)},
  {k:'musik',n:'Songs',c:'var(--h-musik)',f:foc.length+' im Fokus',hot:SG().some(s=>s.dl&&s.st<7&&days(s.dl)<=14)},
  {k:'projekte',n:'Projekte',c:'var(--h-projekte)',f:run.length+' laufen'},
  {k:'mails',n:'Mails',c:'var(--cy)',f:mc.length?mc.length+' offen':'alles durch',hot:mc.length>0},
  {k:'finanzen',n:'Geld',c:'var(--h-finanzen)',f:eur(t.r).replace(',00','').replace(/,\d\d €/,' €')+' frei',hot:t.r<0},
  {k:'warten',n:'Warte auf',c:'var(--h-warten)',f:W.length+' offen',hot:oldW&&since(oldW.since)>=10,sub:oldW?'längste '+since(oldW.since)+' T.':''}]}
function n5List(k){const li=(attr,ic,t,s,c,x)=>`<div class="n5li" ${attr}><i style="${c?'color:'+c:''}">${ic}</i><div><b>${t}</b>${s?`<small>${s}</small>`:''}${x||''}</div></div>`;
 const more=(h,txt)=>`<a class="n5more" href="${h}">${txt} →</a>`;
 if(k=='todos'){const Z=ztIds(),L=open().filter(t=>!Z.has(t.id)).sort((a,b)=>a.p-b.p||(a.d||'9').localeCompare(b.d||'9'));   // 0.61: was auf dem Tageszettel steht, nicht daneben nochmal
  return L.slice(0,5).map(t=>{const dd=t.d?days(t.d):null;
  return li(`data-ed="${t.id}"`,'●',esc(t.t),[t.g,dd==null?'':dd<0?'überfällig · '+fd(t.d):dd==0?'heute':dd==1?'morgen':fd(t.d)].filter(Boolean).map(esc).join(' · '),PC(t.p),csBtn(t))}).join('')+more('#todos','Alle '+open().length+' To-dos')}
 if(k=='kalender'){const L=EVX().filter(e=>days(e.e||e.d)>=0).sort((a,b)=>a.d.localeCompare(b.d));return L.slice(0,5).map(e=>li(`data-eve="${e.id}"`,e.gig?'🎤':e.dl?'⏰':'📅',esc(e.t),fd(e.d)+' · '+(days(e.d)<=0?'heute':days(e.d)==1?'morgen':'in '+days(e.d)+' T.'))).join('')+more('#kalender','Zum Kalender')}
 if(k=='musik'){const L=SG().filter(s=>sFoc(s)).sort(sSort),ig=(D.kpis||[]).find(x=>x.id=='ig');
  return L.slice(0,4).map(s=>li(`data-song="${s.id}"`,'♫',esc((s.prio?s.prio+'. ':'')+s.t),esc(SST[s.st][0])+(sNext(s)?' → '+esc(sNext(s)):''),SST[s.st][1])).join('')+(ig?li('data-n5go="#musik"','📸',esc(ig.v)+' Instagram-Follower',esc(ig.s)):'')+more('#musik','Alle Songs')}
 if(k=='projekte'){const L=(D.projects||[]).filter(p=>p.st=='läuft');return (L.slice(0,5).map(p=>li(`data-n5p="${p.id}"`,'▶',esc(p.t),p.next?'→ '+esc(p.next):'')).join('')||'<div class="empty">Gerade läuft kein Projekt.</div>')+more('#projekte','Alle Projekte')}
 if(k=='mails'){const L=mcOpen();return (L.slice(0,5).map(x=>li('data-n5go="#mails"','✉',esc(x.t),esc([x.from,x.art=='abo'&&x.amt?eur(x.amt):''].filter(Boolean).join(' · ')))).join('')||'<div class="empty">Im Mail-Check ist nichts offen.</div>')+more('#mails','Zu den Mails')}
 if(k=='finanzen'){const t=ftot(),A=(D.fin.monat||[]).filter(active).sort((a,b)=>(+b.b||0)-(+a.b||0));
  return li('data-n5go="#finanzen"','◆','Bleibt im Monat: '+eur(t.r),'Einnahmen '+eur(t.e)+' · Ausgaben '+eur(t.a+t.j),t.r<0?'var(--red)':'var(--h-finanzen)')+A.slice(0,4).map(x=>li('data-n5go="#finanzen"','·',esc(x.name||x.n||x.t||''),eur(+x.b)+(x.bis?' · noch '+left(x)+' Mon.':''))).join('')+more('#finanzen','Zu den Finanzen')}
 if(k=='warten'){const L=[...(D.waits||[])].sort((a,b)=>(a.since||'9').localeCompare(b.since||'9'));return L.slice(0,5).map(w=>{const s0=since(w.since),s=s0!=null&&s0<0?null:s0;return li(`data-wt="${w.id}"`,'⏳',esc(w.who),(s==null?'':s==0?'seit heute · ':'seit '+s+' T. · ')+esc(w.next||w.what),s>=10?'var(--p1)':'')}).join('')+`<a class="n5more" href="#musik" data-jump="warteauf">Alle ${L.length} anzeigen →</a>`||'<div class="empty">Du wartest auf niemanden.</div>'}
 return ''}
function n5Facts(){const F=[],o=open();
 o.filter(t=>heuteDran(t)&&days(t.d)<0).slice(0,2).forEach(t=>F.push(['⚠️','Überfällig: '+t.t]));
 const nx=EVX().filter(e=>days(e.d)>=1).sort((a,b)=>a.d.localeCompare(b.d))[0];if(nx)F.push(['📅',(days(nx.d)==1?'Morgen':'In '+days(nx.d)+' Tagen')+': '+nx.t]);
 const gig=EVX().filter(e=>e.gig&&days(e.d)>=0).sort((a,b)=>a.d.localeCompare(b.d))[0];if(gig)F.push(['🎤','Nächster Gig '+(days(gig.d)==0?'heute':days(gig.d)==1?'morgen':'in '+days(gig.d)+' Tagen')+': '+gig.t.split(/[,(]/)[0].trim()]);
 SG().filter(s=>sFoc(s)).sort(sSort).slice(0,2).forEach(s=>{const n=sNext(s);if(n)F.push(['♫',s.t+': '+n])});
 SG().filter(s=>s.dl&&s.st<7&&days(s.dl)>=0).sort((a,b)=>a.dl.localeCompare(b.dl)).slice(0,1).forEach(s=>F.push(['⏰',s.t+' muss '+(days(s.dl)==0?'heute':days(s.dl)==1?'morgen':'in '+days(s.dl)+' Tagen')+' fertig sein']));
 const w=[...(D.waits||[])].filter(x=>x.since&&x.since<=T0).sort((a,b)=>a.since.localeCompare(b.since))[0];if(w&&since(w.since)>0)F.push(['⏳',w.who+' – du wartest seit '+since(w.since)+' Tagen']);
 const mc=mcOpen().length;if(mc)F.push(['✉',mc+' Mails warten auf deine Entscheidung']);
 const ig=(D.kpis||[]).find(x=>x.id=='ig');if(ig)F.push(['📸',ig.v+' Instagram-Follower ('+ig.s+')']);
 const t=ftot();F.push(['◆',eur(t.r).replace(',00','')+' bleiben diesen Monat übrig']);
 return F}
function nexusCard(){const N=n5Nodes();if(!N.some(n=>n.k==N5sel))N5sel='todos';const cnt=N.length,F=n5Facts(),f=F[N5tick%F.length]||['',''];
 const pos=N.map((n,i)=>{const a=-Math.PI/2+i*2*Math.PI/cnt;return[50+38*Math.cos(a),50+37*Math.sin(a)]});
 return `<div class="card h5c n5card" style="order:2"><h2><span><i class="ico" style="--c:var(--h-leben)">◈</i>Neural Nexus</span><span class="r">Tippen zeigt Details</span></h2>
 <div class="n5"><svg class="n5l" viewBox="0 0 100 100" preserveAspectRatio="none">${N.map((n,i)=>`<line x1="50" y1="50" x2="${pos[i][0].toFixed(1)}" y2="${pos[i][1].toFixed(1)}" style="stroke:${n.c};animation-delay:${(-i*0.37).toFixed(2)}s" class="${n.k==N5sel?'on':''}"/>`).join('')}</svg>
 <button class="n5core" id="n5core" title="Wochen-Check-in: Lebensbereiche bewerten"><b>${score()}</b><small>Life Score</small></button>
 ${N.map((n,i)=>`<button class="n5n ${n.k==N5sel?'on':''} ${n.hot?'hot':''} ${pos[i][1]<40?'up':''}" data-n5="${n.k}" style="left:${pos[i][0].toFixed(1)}%;top:${pos[i][1].toFixed(1)}%;--c:${n.c};animation-delay:${(-i*0.9).toFixed(1)}s"><i></i><b>${n.n}</b><em>${esc(n.f)}</em></button>`).join('')}</div>
 <div class="n5tick" id="n5tick"><i>${f[0]}</i><span>${esc(f[1])}</span></div>
 <div class="n5det" id="n5det"><div class="n5dh" style="--c:${N.find(n=>n.k==N5sel).c}">${N.find(n=>n.k==N5sel).n}</div>${n5List(N5sel)}</div></div>`}
function bindNexus5(){const v=$('v');
 v.querySelectorAll('[data-n5]').forEach(b=>b.onclick=()=>{N5sel=b.dataset.n5;try{localStorage.setItem('los-n5',N5sel)}catch(e){}
  v.querySelectorAll('[data-n5]').forEach(x=>x.classList.toggle('on',x===b));const i=[...v.querySelectorAll('[data-n5]')].indexOf(b);v.querySelectorAll('.n5l line').forEach((l,j)=>l.classList.toggle('on',j==i));
  const d=$('n5det');const N=n5Nodes().find(n=>n.k==N5sel);d.innerHTML=`<div class="n5dh" style="--c:${N.c}">${N.n}</div>${n5List(N5sel)}`;d.classList.remove('in');void d.offsetWidth;d.classList.add('in');bindN5det()});
 if($('n5core'))$('n5core').onclick=reviewSheet;
 bindN5det()}
function bindN5det(){const d=$('n5det');if(!d)return;
 d.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>todoSheet(+b.dataset.ed));d.querySelectorAll('[data-eve]').forEach(b=>b.onclick=()=>evSheet(+b.dataset.eve));
 d.querySelectorAll('[data-song]').forEach(b=>b.onclick=()=>songSheet(+b.dataset.song));d.querySelectorAll('[data-wt]').forEach(b=>b.onclick=()=>waitSheet(+b.dataset.wt));
 d.querySelectorAll('[data-n5p]').forEach(b=>b.onclick=()=>projSheet(+b.dataset.n5p));d.querySelectorAll('[data-n5go]').forEach(b=>b.onclick=()=>{location.hash=b.dataset.n5go})}
setInterval(()=>{if(view!='start'||document.hidden)return;const el=$('n5tick');if(!el)return;const F=n5Facts();if(!F.length)return;N5tick=(N5tick+1)%F.length;
 el.classList.add('out');setTimeout(()=>{const f=F[N5tick];el.innerHTML=`<i>${f[0]}</i><span>${esc(f[1])}</span>`;el.classList.remove('out')},350)},4500);
setInterval(()=>{if(view!='start')return;plRefresh()},60000);
/* ---------- 0.51 Kaffee-Startseite (Kevin, 08.12.2026) → Vault: „Life OS – Kaffee-Startseite (Plan 08.12.2026)“ ----------
   Morgens beim ersten Kaffee in 5 Sekunden wissen, was los ist. Startseite: Kopf → Tagesleiste → 3 für heute → Wartet auf dein OK
   → Heute im Kalender → Songs im Fokus → Warte auf → Nexus → „Claude ist dran“. To-dos: Heute / Woche / Irgendwann statt Prio.
   Schritte als Checkliste + Knopf „Meine Schritte sind fertig – Claude ist dran“ (kopiert den Start-Text).
   Neue To-do-Felder in life-os.json: x = Details, s = Schritte [{t,d}], cl = was Claude danach macht, ho = Tag der Übergabe an Claude. */
const K3K='los-k3';
function k3State(){try{const s=JSON.parse(localStorage.getItem(K3K)||'{}');return s.d==T0&&Array.isArray(s.skip)?s:{d:T0,skip:[]}}catch(e){return{d:T0,skip:[]}}}
function k3Save(s){try{localStorage.setItem(K3K,JSON.stringify(s))}catch(e){}}
/* Eimer: Heute = überfällig oder heute fällig · Woche = nächste 7 Tage (+ wichtige ohne Datum) · Irgendwann = der Rest */
/* 0.62 (Kevin, 23.12.2026: „wirklich nur Sachen, die ich heute machen kann“): Was nur auf Arbeit geht, zählt an freien Tagen (Wochenende, Urlaub) nicht zu heute. */
const nurArbeit=t=>t.a=='labor'||/\b(auf|in der) arbeit\b|arbeitspostfach|personalabteilung/i.test(t.t+' '+(t.x||''));
const heuteGeht=t=>!nurArbeit(t)||!['frei','urlaub'].includes(shift(T0));
const heuteDran=t=>!!t.d&&days(t.d)<=0&&heuteGeht(t);
function bucket(t){if(!t.d)return t.p==1?'woche':'irgendwann';const dd=days(t.d);return dd<=0?(heuteGeht(t)?'heute':'woche'):dd<=7?'woche':'irgendwann'}
/* „3 für heute“ (Kevins Entscheidung): überfällig → heute fällig → nächster Schritt vom Fokus-Song Prio 1. Nie etwas von morgen (Regel 0.47). */
function k3Cands(){const o=open(),out=[];
 o.filter(t=>heuteDran(t)&&days(t.d)<0).sort(pSort).forEach(t=>out.push({k:'t'+t.id,t}));
 o.filter(t=>heuteDran(t)&&days(t.d)==0).sort(pSort).forEach(t=>out.push({k:'t'+t.id,t}));
 const s=SG().filter(x=>sFoc(x)&&x.st<7&&x.prio==1).sort(sSort)[0],n=s&&sNext(s);if(n)out.push({k:'s'+s.id,s,n});
 return out}
function k3List(){const st=k3State(),A=k3Cands(),C=[...A.filter(c=>!st.skip.includes(c.k)),...st.skip.map(k=>A.find(c=>c.k==k)).filter(Boolean)];return{top:C.slice(0,3),rest:Math.max(0,C.length-3)}}   // getauschte Punkte rutschen ans Ende, nicht weg (Prüfer 08.12.)
const stepN=z=>String(z||'').replace(/^\s*(\d+[.)]|[-•*]|☐|☑)\s*/,'').trim();
const stepChip=t=>{const S=t.s||[];return S.length?`☑ ${S.filter(x=>x.d).length}/${S.length}`:''};
function k3Row(c,swap){const sw=swap?`<button class="k3sw" data-k3sw="${c.k}" title="Gegen den nächsten tauschen" aria-label="Tauschen">⇄</button>`:'';
 if(c.s){const s=c.s,hasT=(s.todos||[]).some(x=>!x.d);
  return `<div class="k3row">${hasT?`<button class="ck k3ck" data-k3song="${s.id}" aria-label="Erledigt"></button>`:'<i class="k3i">♫</i>'}<div class="t" data-song="${s.id}"><span class="tx">${esc(c.n)}</span><small><span style="color:var(--h-musik)">Song im Fokus</span> · ${esc(s.t)}</small></div>${sw}</div>`}
 const t=c.t,dd=days(t.d),ch=stepChip(t);
 return `<div class="k3row swp"><button class="ck k3ck" data-done="${t.id}" aria-label="Erledigt"></button><div class="t" data-ed="${t.id}"><span class="tx">${esc(t.t)}</span><small><span style="color:${dd<0?'var(--red)':'var(--cy)'}">${dd<0?'überfällig · '+fd(t.d):'heute'}</span>${t.g?' · '+esc(t.g):''}${ch?' · '+ch:''}${t.cl?' · <span style="color:var(--cy)">dann Claude</span>':''}</small>${csBtn(t)}</div>${sw}</div>`}
/* 0.62: Gerät nicht verbunden und letzter Abgleich nicht von heute → keine alten Aufgaben als „heute“ zeigen, sondern sagen, was los ist */
function altCard(){let l=0;try{l=+JSON.parse(localStorage.getItem('los-last')||'0')}catch(e){}if(LOS.hasTok()||(l&&iso(new Date(l))==T0))return '';
 return `<div class="card h5c k3c" style="order:1" id="ztold"><h2><span><i class="ico" style="--c:var(--h-leben)">☀</i>Heute zu erledigen</span></h2><div class="empty">Dieses Gerät ist nicht verbunden${l?' (letzter Abgleich '+fd(iso(new Date(l)))+')':''}. Verbinde es, dann kommt dein aktueller Zettel.</div><button class="btn w" id="ztcon" style="width:100%">☁ Verbinden</button></div>`}
function k3Card(){const alt=altCard();if(alt)return alt;const {top,rest}=k3List();
 return `<div class="card h5c k3c" style="order:1"><h2><span><i class="ico" style="--c:var(--h-leben)">☀</i>Heute zu erledigen</span><a href="#todos" data-jump="tb-heute">${rest?'+ '+rest+' weitere →':'Alle To-dos →'}</a></h2>
 ${top.map(c=>k3Row(c,rest>0)).join('')||'<div class="empty">Heute ist nichts fällig – Zeit fürs Studio 🎛</div>'}<small class="zth">Noch kein Zettel für heute, das hier ist das Dringendste. Schreib Claude „Guten Morgen“, dann kommt er.</small></div>`}
/* ---------- 0.61 Tageszettel (Kevin, 23.12.2026): ersetzt „3 für heute“ ----------
   Claude legt nach dem Guten-Morgen-Bericht „Tageszettel JJJJ-MM-TT HHMM.json“ in den Ordner Life OS (Einlesen: sync.js → zettelPull):
   {"tag":"2026-12-23","bloecke":[{"i":"🎁","t":"Zuerst","p":[{"id":"T123","s":["Schritt"],"w":1},{"id":"S45","t":"genauer Text des Song-Schritts","h":"Hinweis"}]}]}
   Der Zettel zeigt nur auf echte To-dos (T) und Song-Schritte (S): Abhaken hier = abgehakt überall, nichts steht doppelt in den Daten.
   Liegt in life-os.json als Text (D.zettel), damit zwei Geräte ihn nie halb mischen. Bis 5 Uhr früh gilt noch der von gestern (Nachtschicht im Studio). */
function ztData(){let z;try{z=JSON.parse(D.zettel||'null')}catch(e){}if(!z||!Array.isArray(z.bloecke))return null;
 if(z.tag==T0)return z;const y=new Date(TODAY);y.setDate(y.getDate()-1);return z.tag==iso(y)&&new Date().getHours()<5?z:null}
function ztItems(z){return z.bloecke.map(b=>({i:b.i||'',t:b.t||'',L:(Array.isArray(b.p)?b.p:[]).map(p=>{const m=String(p&&p.id||'').match(/^([TS])(\d+)$/);if(!m)return null;
  if(m[1]=='T'){const t=D.todos.find(x=>x.id==+m[2]);return t&&(t.done||!t.d||t.d<=z.tag)?{p,t,done:!!t.done}:null}   // auf einen anderen Tag verschoben → fällt vom Zettel
  const s=SG().find(x=>x.id==+m[2]),td=s&&(s.todos||[]).find(x=>x.t==p.t);return td?{p,s,td,done:!!td.d}:null}).filter(Boolean)})).filter(b=>b.L.length)}
const ztIds=()=>{const z=ztData();return new Set(z?ztItems(z).flatMap(b=>b.L).filter(c=>c.t).map(c=>c.t.id):[])};
function ztRow(c){const w=c.p.w?'<span style="color:var(--p1)">★ ganz wichtig</span>':'',h=c.p.h?esc(c.p.h):'',ck=a=>`<button class="ck k3ck ${c.done?'on':''}" ${a} aria-label="${c.done?'Wieder öffnen':'Erledigt'}">${c.done?'✓':''}</button>`;
 if(c.s)return `<div class="k3row ${c.done?'dn':''}">${ck(`data-zsong="${c.s.id}" data-zt="${esc(c.td.t)}"`)}<div class="t" data-song="${c.s.id}"><span class="tx">${esc(c.s.t)}: ${esc(c.td.t)}</span>${c.done?'':`<small>${[w,h].filter(Boolean).join(' · ')}</small>`}</div></div>`;
 const t=c.t,S=t.s||[];
 return `<div class="k3row ${c.done?'dn':'swp'}">${ck(`data-done="${t.id}"`)}<div class="t" data-ed="${t.id}"><span class="tx">${esc(t.t)}</span>${c.done?'':`<small>${[w,h,t.g?esc(t.g):''].filter(Boolean).join(' · ')}</small>`+csBtn(t)}</div></div>
 ${!c.done&&S.length?`<div class="zts">${S.map((x,i)=>`<label class="${x.d?'on':''}"><input type="checkbox" data-zst="${t.id}:${i}" ${x.d?'checked':''}><span>${esc(x.t)}</span></label>`).join('')}</div>`:''}`}
/* 0.63 (Kevin, 23.12.2026): Gruppen zuklappbar, am Anfang alle offen. Merkt sich das Gerät nur für diesen Zettel, der nächste startet wieder offen. */
const ZTK='los-ztzu';let ztZuS=(()=>{try{return JSON.parse(localStorage.getItem(ZTK)||'null')}catch(e){return null}})();
const ztZu=tag=>ztZuS&&ztZuS.d==tag&&Array.isArray(ztZuS.z)?ztZuS.z:[];
function ztKlapp(tag,k){const z=ztZu(tag);ztZuS={d:tag,z:z.includes(k)?z.filter(x=>x!=k):[...z,k]};try{localStorage.setItem(ZTK,JSON.stringify(ztZuS))}catch(e){}}
function zettelCard(){const z=ztData(),B=z?ztItems(z):[];if(!B.length)return k3Card();
 const A=B.flatMap(b=>b.L),n=A.filter(c=>c.done).length,on=new Set(A.filter(c=>c.t).map(c=>c.t.id)),rest=open().filter(t=>heuteDran(t)&&!on.has(t.id)).length;
 return `<div class="card h5c k3c ztc" style="order:1"><h2><span><i class="ico" style="--c:var(--h-leben)">☀</i>Heute zu erledigen <span class="chip">${n}/${A.length}</span></span><a href="#todos" data-jump="tb-heute">${rest?'+ '+rest+' weitere →':'Alle To-dos →'}</a></h2>
 <div class="ztb"><i style="width:${Math.round(100*n/A.length)}%"></i></div>
 ${B.map(b=>{const zu=ztZu(z.tag).includes(b.t),f=b.L.filter(c=>c.done).length;
  return `<button type="button" class="k5g ztg" data-ztg="${esc(b.t)}" data-ztd="${z.tag}" aria-expanded="${!zu}"><span>${esc((b.i+' '+b.t).trim())}</span><em>${f}/${b.L.length}</em><i>▾</i></button><div class="ztl" ${zu?'hidden':''}>${b.L.map(ztRow).join('')}</div>`}).join('')}
 ${n==A.length?'<div class="empty">Alles geschafft 🎉</div>':''}</div>`}
function bindZettel(){const v=$('v');if($('ztcon'))$('ztcon').onclick=()=>LOS.panel();
 v.querySelectorAll('[data-ztg]').forEach(b=>b.onclick=()=>{ztKlapp(b.dataset.ztd,b.dataset.ztg);const zu=ztZu(b.dataset.ztd).includes(b.dataset.ztg);b.setAttribute('aria-expanded',String(!zu));b.nextElementSibling.hidden=zu});
 v.querySelectorAll('[data-zsong]').forEach(b=>b.onclick=e=>{e.stopPropagation();const sid=+b.dataset.zsong,tt=b.dataset.zt,set=f=>{const s=SG().find(x=>x.id==sid),td=s&&(s.todos||[]).find(x=>x.t==tt);if(!td)return;td.d=f===undefined?!td.d:f;render();save();return td.d};
  if(set())undoBar('Song-Schritt erledigt: '+tt,()=>set(false))});
 v.querySelectorAll('[data-zst]').forEach(c=>c.onchange=()=>{const [id,i]=c.dataset.zst.split(':').map(Number),t=D.todos.find(x=>x.id==id),x=t&&t.s&&t.s[i];if(!x)return;x.d=c.checked;
  if(c.checked&&!t.done&&!t.cl&&!t.rep&&t.s.every(y=>y.d)){tick(t);render();save();   // letzter Schritt fertig → ganzes To-do abgehakt; Rückgängig öffnet beides wieder
   return undoBar('✓ Erledigt: '+t.t,()=>{const t2=D.todos.find(y=>y.id==id);if(!t2)return;t2.done=false;delete t2.at;if(t2.s&&t2.s[i])t2.s[i].d=false;render();save()})}
  render();save()})}
/* Wartet auf dein OK: alles, was Kevin freigeben muss, als Zahl. Antippen öffnet die Liste. */
function okCard(){let m=0;try{m=mcOpen().length}catch(e){}
 if(!m)return '';   // 0.61: leere Karte weglassen
 const T=[[m,'✉','Mail-Vorschläge','#mails']];   // 0.57: Kanal-Zentrale raus (Psychemist läuft nur noch in der Fabrik am PC)
 return `<div class="card h5c okc" style="order:2"><h2><span><i class="ico" style="--c:var(--p1)">✋</i>Wartet auf dein OK</span></h2>
 ${T.some(x=>x[0]>0)?`<div class="oktl">${T.map(([n,ic,l,h])=>`<a class="okt ${n?'':'z'}" href="${h}"><b>${n}</b><span>${ic} ${l}</span></a>`).join('')}</div>`:'<div class="empty">Nichts wartet auf dich ✓</div>'}</div>`}
function heuteKal(){const tm=new Date(TODAY);tm.setDate(tm.getDate()+1);const ST=SH[shift(iso(tm))]||SH.frei;
 const evs=EVX().filter(e=>evOn(e,T0)&&!/urlaub/i.test(e.t)).sort((a,b)=>(a.z||'99').localeCompare(b.z||'99')),sd=SG().filter(s=>s.dl&&s.st<7&&days(s.dl)<=0);
 if(!evs.length&&!sd.length)return '';   // 0.61: leere Karte weglassen
 return `<div class="card h5c" style="order:3"><h2><span><i class="ico" style="--c:var(--h-kalender)">▦</i>Heute im Kalender</span><a href="#kalender">Morgen: ${esc(ST[0])} →</a></h2>
 ${evs.map(h5Ev).join('')}${sd.map(s=>`<div class="h5row ev5" data-song="${s.id}"><i>⏰</i><div class="t">Song-Deadline: ${esc(s.t)}${days(s.dl)<0?`<small style="color:var(--red)">überfällig · ${fd(s.dl)}</small>`:''}</div></div>`).join('')}
 ${!evs.length&&!sd.length?'<div class="empty">Heute keine Termine.</div>':''}</div>`}
/* „Claude ist dran“: Übergaben per Knopf (letzte 3 Tage) + Videos, die der Automat gerade dreht */
function claudeLine(){let run=[];try{const K=KZ(),C=K.claude||{},I=K.ideen||[];run=Object.entries(C).filter(([,x])=>x&&(x.status=='laeuft'||x.status=='start')).map(([id])=>{const i=I.find(x=>x.id==id);return '🎬 '+(i?i.titel:id)})}catch(e){}
 const L=[...D.todos.filter(t=>t.ho&&days(t.ho)>=-3).map(t=>t.cl||t.t),...run];const lg=(D.log||[])[0];
 return `<button class="h5ci" id="h5ci"><i>⌁</i><span>${L.length?'Claude ist dran: '+esc(L.slice(0,2).join(' · '))+(L.length>2?' · +'+(L.length-2):''):'Claude ist gerade an nichts dran'+(lg?' · letzter Check-in '+fdt(lg.at):'')}</span><em>Ansehen ›</em></button>`}
function claudeSheet(){let run=[];try{const K=KZ(),C=K.claude||{},I=K.ideen||[];run=Object.entries(C).filter(([,x])=>x&&(x.status=='laeuft'||x.status=='start')).map(([id])=>{const i=I.find(x=>x.id==id);return i?i.titel:id})}catch(e){}
 const H=D.todos.filter(t=>t.ho&&days(t.ho)>=-7).sort((a,b)=>b.ho.localeCompare(a.ho));
 sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">⌁ Claude ist dran</b><button class="x" id="cl">✕</button></div>
 <div class="stl">${H.map(t=>`<div class="stp"><span><b>${esc(t.cl||'deinen Teil übernehmen')}</b><br><small class="sayh" style="margin:0">nach „${esc(t.t)}“ · übergeben ${fd(t.ho)}</small></span></div>`).join('')}${run.map(x=>`<div class="stp"><span>🎬 Video wird gedreht: ${esc(x)}</span></div>`).join('')}${!H.length&&!run.length?'<div class="empty">Gerade hast du Claude nichts übergeben.</div>':''}</div>
 <button class="btn w" id="clci" style="width:100%">Check-ins mit Claude ansehen</button>`);$('cl').onclick=close;$('clci').onclick=checkinSheet}
function bindK3(){const v=$('v');
 v.querySelectorAll('[data-k3sw]').forEach(b=>b.onclick=e=>{e.stopPropagation();const st=k3State(),k=b.dataset.k3sw;st.skip=st.skip.filter(x=>x!=k);st.skip.push(k);k3Save(st);render()});
 v.querySelectorAll('[data-k3song]').forEach(b=>b.onclick=e=>{e.stopPropagation();const s=SG().find(x=>x.id==+b.dataset.k3song),td=s&&(s.todos||[]).find(x=>!x.d);if(!td)return;td.d=true;const sid=s.id,tt=td.t;render();save();
  undoBar('Song-Schritt erledigt: '+tt,()=>{const s2=SG().find(x=>x.id==sid),t2=s2&&(s2.todos||[]).find(x=>x.t==tt&&x.d);if(t2){t2.d=false;render();save()}})});
 bindSwipe(v)}
/* Wischen nach rechts = abhaken (Handy) */
function bindSwipe(root){root.querySelectorAll('.swp').forEach(r=>{let x0=null,y0=0,dx=0;
 r.addEventListener('touchstart',e=>{const t=e.touches[0];x0=t.clientX;y0=t.clientY;dx=0},{passive:true});
 r.addEventListener('touchmove',e=>{if(x0==null)return;const t=e.touches[0];dx=t.clientX-x0;if(Math.abs(t.clientY-y0)>24&&Math.abs(dx)<40){x0=null;r.style.transform='';r.classList.remove('swon');return}
  if(dx>8){r.style.transform=`translateX(${Math.min(dx,130)}px)`;r.classList.toggle('swon',dx>90)}},{passive:true});
 const end=()=>{if(x0==null)return;x0=null;r.style.transform='';const go=dx>90;r.classList.remove('swon');if(go){const b=r.querySelector('[data-done]');if(b)b.click()}};
 r.addEventListener('touchend',end);r.addEventListener('touchcancel',()=>{x0=null;r.style.transform='';r.classList.remove('swon')})})}
function undoBar(msg,fn){let u=$('undo');if(u)u.remove();u=document.createElement('div');u.id='undo';u.className='undo';
 u.innerHTML=`<span>${esc(msg)}</span>${fn?'<button type="button">Rückgängig</button>':''}`;document.body.appendChild(u);
 if(fn)u.querySelector('button').onclick=()=>{u.remove();fn()};setTimeout(()=>{if(u.isConnected)u.remove()},7000)}
/* Abhaken mit Rückgängig (nicht bei wiederkehrenden, die springen weiter) */
function tickU(t){if(!t)return;const id=t.id,was=t.done,rep=!!t.rep,old={d:t.d,last:t.last};tick(t);render();save();if(was)return;   // beim Rückgängig neu nachschlagen – ein Abgleich kann die Objekte ersetzen (Prüfer 08.12.)
 undoBar((rep?'↻ Weiter auf '+fd(t.d)+': ':'✓ Erledigt: ')+t.t,()=>{const x=D.todos.find(y=>y.id==id);if(!x)return;if(rep){x.d=old.d;if(old.last)x.last=old.last;else delete x.last}else{x.done=false;delete x.at}render();save()})}
/* ---------- To-dos: Heute / Woche / Irgendwann ---------- */
function tdRow(t,showG=true){const dd=t.d?days(t.d):null,od=dd!=null&&dd<0,ch=stepChip(t);
 return `<div class="item swp k5r ${od?'od':''}"><button class="ck" data-done="${t.id}" aria-label="Erledigt"></button><div class="t" data-ed="${t.id}"><span class="tx">${esc(t.t)}</span><small>${t.d?`<span class="chip" style="${od?'color:var(--red)':dd<=1?'color:var(--cy)':''}">${dd==0?'heute':dd==1?'morgen':od?'überfällig · '+fd(t.d):fd(t.d)}</span>`:''}${t.rep?`<span class="chip" style="color:var(--amb)">↻ ${REP[t.rep][0]}</span>`:''}${showG&&t.g?`<span class="chip">${esc(t.g)}</span>`:''}${ch?`<span class="chip">${ch}</span>`:''}${t.cl?'<span class="chip" style="color:var(--cy)">→ dann Claude</span>':''}</small>
 ${od?`<div class="odb">${t.rep?'':`<button type="button" data-odok="${t.id}">✓ Erledigt</button>`}<button type="button" data-odmo="${t.id}">→ Morgen</button>${t.rep?`<button type="button" data-odok="${t.id}">↻ Überspringen</button>`:`<button type="button" data-odweg="${t.id}">✕ Weg</button>`}${csBtn(t)}</div>`:csBtn(t)}</div><button class="x" data-ed="${t.id}" aria-label="Bearbeiten">✎</button></div>`}
function tdGrouped(L){const S=[...L].sort((a,b)=>(a.g?1:0)-(b.g?1:0)||String(a.g||'').localeCompare(String(b.g||''),'de')||pSort(a,b));let cur=null,out='';
 S.forEach(t=>{const g=t.g||'';if(g!==cur){cur=g;out+=`<div class="k5g">${g?esc(g):'Einzelne Punkte'}</div>`}out+=tdRow(t,false)});return out}
function weekEvs(){const out=[];
 for(let i=1;i<=7;i++){const d=new Date(TODAY);d.setDate(d.getDate()+i);const ds=iso(d);
  const ev=EVX().filter(e=>e.d==ds&&!/urlaub/i.test(e.t)).sort((a,b)=>(a.z||'99').localeCompare(b.z||'99')),sd=SG().filter(s=>s.dl==ds&&s.st<7);
  if(!ev.length&&!sd.length)continue;const sh=shift(ds),sl={früh:'Früh',spät:'Spät',frei:'frei',urlaub:'Urlaub',tag:'Tag'}[sh]||'';
  out.push(`<div class="h5day"><div class="h5d"><b>${i==1?'Morgen':WD[d.getDay()]+' '+pad(d.getDate())+'.'}</b><small class="${sh=='spät'?'sp':sh=='früh'?'fr':''}">${sl}</small></div><div class="h5dl">
   ${ev.map(e=>`<div class="h5li" data-eve="${e.id}">${e.gig?'🎤 ':e.dl?'⏰ ':'📅 '}${evTime(e)}${esc(e.t)}${e.e&&e.e!=e.d?' (bis '+fd(e.e)+')':''}</div>`).join('')}
   ${sd.map(s=>`<div class="h5li" data-song="${s.id}">⏰ Song-Deadline: ${esc(s.t)}</div>`).join('')}</div></div>`)}
 return out.length?`<div class="k5g">Termine der nächsten 7 Tage</div>${out.join('')}`:''}
function bindOver(){const v=$('v'),get=id=>D.todos.find(x=>x.id==+id);
 v.querySelectorAll('[data-odok]').forEach(b=>b.onclick=e=>{e.stopPropagation();tickU(get(b.dataset.odok))});
 v.querySelectorAll('[data-odmo]').forEach(b=>b.onclick=e=>{e.stopPropagation();const t=get(b.dataset.odmo),id=t.id,old=t.d,m=new Date(TODAY);m.setDate(m.getDate()+1);t.d=iso(m);render();save();undoBar('Auf morgen geschoben',()=>{const x=D.todos.find(y=>y.id==id);if(x){x.d=old;render();save()}})});
 v.querySelectorAll('[data-odweg]').forEach(b=>b.onclick=e=>{e.stopPropagation();const t=get(b.dataset.odweg),i=D.todos.indexOf(t);if(i<0)return;D.todos.splice(i,1);render();save();
  undoBar('Entfernt: '+t.t,()=>{if(!D.todos.some(y=>y.id==t.id))D.todos.splice(Math.min(i,D.todos.length),0,t);render();save()})})}
/* ---------- Untere Leiste am Handy: To-dos · Kalender · Heute (groß, Mitte) · Musik · Mehr – Sagen-Knopf raus (Kevin 08.12.: doppelt mit Capture) ---------- */
const IC5={mic:'<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',more:'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>'};
const MORE5=[['finanzen','Finanzen'],['mails','Mails'],['projekte','Projekte']];
function tab5(cur){const mo=MORE5.some(x=>x[0]==cur)||cur=='ideen';const a=(h,l)=>`<a href="#${h}" class="${cur==h?'on':''}"><i>${IC[h]}</i><span>${l}</span></a>`;
 return `<nav class="tabbar t5">${a('todos','To-dos')}${a('kalender','Kalender')}<a href="#start" class="say${cur=='start'?' on':''}"><i>${IC.start}</i><span>Heute</span></a>${a('musik','Musik')}<a href="javascript:void 0" id="tbmore" class="${mo?'on':''}"><i>${IC5.more}</i><span>Mehr</span></a></nav>`}
function moreSheet(cnt){sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">Mehr</b><button class="x" id="cl">✕</button></div>
 <div class="mgrid">${MORE5.map(([k,l])=>`<a class="mtile" href="#${k}"><i>${IC[k]}</i><b>${l}</b>${cnt&&cnt[k]?`<em>${cnt[k]}</em>`:''}</a>`).join('')}<a class="mtile" href="javascript:void 0" id="mdsg"><i>${IC.design}</i><b>Design</b></a><a class="mtile" href="javascript:void 0" id="mcld"><i>${IC.cloud}</i><b>Vault &amp; Sync</b></a></div>`);
 $('cl').onclick=close;document.querySelectorAll('#sh .mtile[href^="#"]').forEach(x=>x.addEventListener('click',close));$('mdsg').onclick=designSheet;$('mcld').onclick=()=>{close();LOS.panel()}}
/* ---------- Sagen-Knopf: diktieren, die App sortiert ein (wie Capture). „… erledigt“ hakt das passende To-do ab. ---------- */
let sayRec=null;
function sayStart(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return sayType();
 if(sayRec){try{sayRec.stop()}catch(e){}return}
 let r;try{r=new SR()}catch(e){return sayType()}sayRec=r;r.lang='de-DE';r.interimResults=true;r.continuous=false;let fin='';
 sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">🎤 Sag es einfach</b><button class="x" id="cl">✕</button></div>
 <div class="sayl" id="sayl">Ich höre zu …</div><small class="sayh">Zum Beispiel: „Morgen Rico schreiben“ · „Termin 12.12. 14 Uhr Studio“ · „Bremen nachfragen erledigt“</small>
 <div class="row" style="margin-top:12px"><button class="btn g" id="saytx">Lieber tippen</button><button class="btn" id="sayok">Fertig</button></div>`);
 const stop=()=>{try{r.stop()}catch(e){}};
 $('cl').onclick=()=>{fin='';try{r.abort()}catch(e){}sayRec=null;close()};$('sayok').onclick=stop;$('saytx').onclick=()=>{fin='';try{r.abort()}catch(e){}sayRec=null;close();sayType()};
 r.onresult=e=>{let s='';for(const x of e.results)s+=x[0].transcript;fin=s;const l=$('sayl');if(l)l.textContent=s};
 r.onerror=e=>{fin='';sayRec=null;const l=$('sayl');if(l)l.textContent=e.error=='not-allowed'||e.error=='service-not-allowed'?'Kein Zugriff aufs Mikro. Tipp auf „Lieber tippen“ und nimm das Mikro der Tastatur.':'Nichts verstanden – schließen und nochmal tippen.'};
 r.onend=()=>{sayRec=null;const t=fin.trim(),live=$('sayl')&&$('ov').classList.contains('on');   // Blatt weggetippt → nichts eintragen (Prüfer 08.12.)
  if(!live)return;if(t){close();sayDo(t)}else{const l=$('sayl');if(l&&/Ich höre zu/.test(l.textContent))l.textContent='Nichts verstanden – schließen und nochmal tippen.';$('sayok').onclick=close}};
 try{r.start()}catch(e){sayRec=null;close();sayType()}}
function sayType(){sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">🎤 Sagen oder tippen</b><button class="x" id="cl">✕</button></div>
 <input id="sayi" placeholder="Tipp hier – oder nimm das Mikro der Tastatur" autocomplete="off"><small class="sayh">Zum Beispiel: „Morgen Rico schreiben“ · „Termin 12.12. 14 Uhr Studio“ · „Bremen nachfragen erledigt“</small>
 <div class="row" style="margin-top:12px"><span></span><button class="btn" id="sayok">Eintragen</button></div>`);
 const go=()=>{const t=$('sayi').value.trim();if(!t)return;close();sayDo(t)};$('cl').onclick=close;$('sayok').onclick=go;$('sayi').onkeydown=e=>{if(e.key=='Enter')go()};setTimeout(()=>$('sayi').focus(),60)}
const SAYSTOP=/^(das|die|der|den|dem|ist|und|mit|für|von|bei|habe|hab|ich|ein|eine|einen|zu|im|in|am|an|auf|wegen|schon|jetzt|noch|mal)$/;
const sayWords=q=>capN(q).replace(/[^\p{L}\p{N} ]+/gu,' ').split(' ').filter(x=>x.length>2&&!SAYSTOP.test(x));
/* Passendes To-do zu „… erledigt“: ganze Wörter, und nur wenn eindeutig. Sonst Auswahl (Prüfer 08.12.: „Mix fertig“ traf „gemixten“) */
function sayMatch(q){const w=sayWords(q);if(!w.length)return[];
 return open().map(t=>{const tw=new Set(sayWords(t.t));const n=w.filter(x=>tw.has(x)).length;return{t,s:n/w.length,n}}).filter(x=>x.n>0).sort((a,b)=>b.s-a.s||b.n-a.n)}
function sayDo(t){const m=t.match(/^(.+?)\s+(?:ist\s+|sind\s+|hab\s+ich\s+|habe\s+ich\s+)?(?:erledigt|fertig|gemacht|abgehakt)[.!]?$/i);
 if(m){const M=sayMatch(m[1]),a=M[0],b=M[1];
  if(a&&a.s>=.6&&a.n>=Math.min(2,sayWords(m[1]).length)&&(!b||a.s-b.s>=.25))return tickU(a.t);
  const C=M.filter(x=>x.s>=.34).slice(0,3);
  if(!C.length)return undoBar('Kein passendes To-do gefunden: „'+m[1]+'“');
  sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">Welches ist erledigt?</b><button class="x" id="cl">✕</button></div><small class="sayh">Du hast gesagt: „${esc(t)}“</small>
  <div class="stl">${C.map(x=>`<button class="stp sayc" data-sayc="${x.t.id}"><span>${esc(x.t.t)}</span></button>`).join('')}</div>`);
  $('cl').onclick=close;document.querySelectorAll('#sh [data-sayc]').forEach(x=>x.onclick=()=>{close();tickU(D.todos.find(y=>y.id==+x.dataset.sayc))});return}
 const {where,a,dt}=capture(t,null);render();save();undoBar(`Eingetragen in ${where.replace(/^\S+\s/,'')} · ${AR(a).n}${dt?' · '+fd(dt):''}: ${t}`)}
/* ---------- Schritte-Knopf im To-do: Start-Text für Claude kopieren + abhaken ---------- */
function handText(t){return `Ich habe T${t.id} erledigt: ${t.t}. Mach jetzt deinen Teil${t.cl?': '+t.cl:'.'}`}
function handOff(t){const txt=handText(t);const show=ok=>{sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">${ok?'📋 Start-Text kopiert':'📋 Start-Text'}</b><button class="x" id="cl">✕</button></div>
 <p class="sayh" style="margin-top:8px">${ok?'Füg ihn in einen Chat mit Claude ein (Handy, Mac oder PC). Das To-do ist abgehakt.':'Kopieren ging nicht automatisch – Text markieren und kopieren. Das To-do ist abgehakt.'}</p>
 <textarea readonly id="hotx">${esc(txt)}</textarea><div class="row" style="margin-top:12px"><span></span><button class="btn" id="hook">Fertig</button></div>`);
 $('cl').onclick=$('hook').onclick=()=>{close();render()};if(!ok){const x=$('hotx');x.focus();x.select()}};
 if(!t.done)tick(t);t.ho=T0;save();
 try{navigator.clipboard.writeText(txt).then(()=>show(true),()=>show(false))}catch(e){show(false)}}
/* ---------- 0.64 „Mit Claude starten“ (Kevin, 24.12.2026) ----------
   Feld t.cs am To-do: 1 = Knopf immer, 0 = nie, fehlt = automatisch (das Wort „Claude“ steht im Titel oder in den Details). Die Handwahl gewinnt.
   Links nur so, wie sie in der offiziellen Hilfe stehen (support.claude.com: „Open Claude Desktop with a link“ und „Open the Claude mobile app with a link“):
   claude://claude.ai/new?q=… (App am Mac/PC, neuer Chat) und claude://code/new?q=… (Code, auch am Handy). Beide füllen den Text nur vor, gesendet wird nichts.
   Der Text ist privat: Er steht nie in einer https-Adresse. Fürs Web wird er kopiert und nur https://claude.ai/new geöffnet.
   Windows-Browser öffnen App-Links nur bis ca. 2000 Zeichen, darum wird der Text im Link bei Bedarf gekürzt (kopiert wird immer der ganze).
   Starten hakt nichts ab. */
const csAuto=t=>/(^|[^\p{L}\p{N}_])claudes?(?![\p{L}\p{N}_])/iu.test((t.t||'')+'\n'+(t.x||''));
const csOn=t=>!!t&&!t.done&&(t.cs==null?csAuto(t):!!+t.cs);
const csBtn=t=>csOn(t)?`<button type="button" class="cst" data-cs="${t.id}">▶ Mit Claude starten</button>`:'';
/* Ein bestimmter Chat lässt sich nur öffnen, wenn sein Link in den Details steht. Erlaubt sind nur https://claude.ai/… und claude://… */
function csLink(t){for(const m of String(t.x||'').matchAll(/(?:^|[^\w.+-])((?:https:\/\/claude\.ai\/|claude:\/\/)[^\s<>"'„“”«»()\[\]]+)/gi)){
  try{const u=new URL(m[1].replace(/[.,;:!?]+$/,''));if(u.href.length<=400&&(u.protocol=='claude:'||(u.protocol=='https:'&&u.hostname=='claude.ai'&&!u.username&&!u.port)))return u.href}catch(e){}}
 return ''}
function csChat(t){const s=(t.t||'')+'\n'+(t.x||'');let m=s.match(/\bChat\s*:?\s*[„“"«»]([^„“”"«»\n]{1,80})[“”"«»]/);if(m)return m[1].trim();
 m=s.match(/\b(?:[Ii]m|[Ii]n den|[Ii]n dem|[Aa]us dem)\s+(?:Claude-)?Chat\s+(\p{Lu}[\p{L}\p{N}-]*(?:\s+[\p{Lu}\d][\p{L}\p{N}-]*){0,3})/u);return m?m[1]:''}
/* Start-Text. lv 0 = ganz (zum Kopieren), 1–3 = immer kürzer (nur für den App-Link) */
function csText(t,lv=0){const cut=(s,n)=>{const a=Array.from(String(s||'').replace(/\r/g,'').trim());return a.length>n?a.slice(0,n-1).join('').trimEnd()+'…':a.join('')};
 const dd=t.d?days(t.d):null,dat=t.d?fd(t.d)+P(t.d).getFullYear():'',S=(t.s||[]).filter(x=>x&&x.t),ch=csChat(t),nX=[600,200,0,0][lv],nS=[10,5,0,0][lv];
 const L=['Lass uns dieses To-do aus meinem Life OS zusammen machen.','To-do T'+t.id+': '+cut(t.t,[300,200,160,80][lv])];
 if(t.g)L.push('Gruppe: '+cut(t.g,60));
 L.push('Fällig: '+(dd==null?'ohne Datum':dd==0?'heute ('+dat+')':dd==1?'morgen ('+dat+')':dd<0?'überfällig seit '+dat:dat));
 if(t.x&&nX)L.push('Notiz: '+cut(t.x,nX));
 if(S.length&&nS)L.push('Schritte:',...S.slice(0,nS).map(x=>(x.d?'☑ ':'☐ ')+cut(x.t,100)),...(S.length>nS?['… und '+(S.length-nS)+' weitere']:[]));
 if((t.x&&!nX)||(S.length&&!nS))L.push('Notiz und Schritte stehen im Life OS.');
 if(t.cl&&lv<3)L.push('Danach macht Claude: '+cut(t.cl,160));
 if(ch)L.push('Dazu gibt es den Chat „'+cut(ch,80)+'“. Hol dir den Stand von dort, wenn du kannst.');
 L.push('Schau bitte zuerst im Vault nach, was es dazu schon gibt. '+(t.rep?'Das To-do kommt wieder (↻), abhaken mache ich selbst in der App.':'Wenn wir fertig sind, hak T'+t.id+' im Life OS ab.'));
 return L.join('\n')}
function csUrl(pre,t){for(let lv=0;lv<4;lv++){try{const x=csText(t,lv),u=pre+encodeURIComponent(x.toWellFormed?x.toWellFormed():x);if(u.length<=2000)return u}catch(e){}}return pre}
const csMob=()=>/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
/* Wege zu Claude auf diesem Gerät. in = der Text reist im App-Link mit (bleibt auf dem Gerät), sonst geht er über die Zwischenablage. */
function csWays(t){const ln=csLink(t),mob=csMob(),W=[];
 if(ln)W.push({k:'ln',l:'Chat aus der Notiz öffnen',u:ln});
 if(!mob)W.push({k:'chat',l:'Claude-App: neuer Chat',u:csUrl('claude://claude.ai/new?q=',t),in:1});
 const code={k:'code',l:'Claude-App: Code',u:csUrl('claude://code/new?q=',t),in:1},web={k:'web',l:mob?'Claude öffnen':'Claude im Browser',u:'https://claude.ai/new'};
 W.push(...(mob?[web,code]:[code,web]));return W}
function csCopy(txt){let ok=false;try{const a=document.createElement('textarea');a.value=txt;a.setAttribute('readonly','');a.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;padding:0;opacity:0';document.body.appendChild(a);a.select();a.setSelectionRange(0,txt.length);ok=document.execCommand('copy');a.remove()}catch(e){}
 if(ok)return Promise.resolve(true);try{return navigator.clipboard.writeText(txt).then(()=>true,()=>false)}catch(e){return Promise.resolve(false)}}
function csGo(u){if(/^https:/.test(u))window.open(u,'_blank','noopener');else location.href=u}
function csStart(t){const txt=csText(t),W=csWays(t);let pref='';try{pref=localStorage.getItem('los-csweg')||''}catch(e){}
 const cur=W.find(w=>w.k=='ln')||W.find(w=>w.k==pref)||W[0];
 const show=ok=>{const rest=ok?'Der Text ist kopiert, einfach einfügen.':cur.in?'Dann den Text unten markieren und kopieren.':'Kopieren ging nicht. Text unten markieren und kopieren.';
  sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">▶ Mit Claude starten</b><button class="x" id="cl">✕</button></div>
 <p class="sayh" style="margin-top:8px" id="csm">${cur.in?'Die Claude-App geht auf. Der Text steht schon drin, du musst nur senden. Geht nichts auf? '+rest:(cur.k=='ln'?'Der Chat aus der Notiz geht auf. ':'Claude geht auf. ')+rest}</p>
 <textarea readonly id="cstx">${esc(txt)}</textarea>
 <div class="csw">${W.map(w=>`<a class="btn ${w.k==cur.k?'w':'g'}" href="${esc(w.u)}" data-csw="${w.k}"${/^https:/.test(w.u)?' target="_blank" rel="noopener"':''}><span>${w.l}</span><small>${w.in?'Text steht schon drin':'Text einfügen'}</small></a>`).join('')}</div>
 <small class="sayh">Die App-Knöpfe gehen nur, wenn die Claude-App auf diesem Gerät ist. Gesendet wird erst, wenn du es willst. Dieses Gerät merkt sich deinen Weg. Das To-do bleibt offen.</small>
 <div class="row" style="margin-top:12px"><button class="btn g" id="cscp">Text kopieren</button><button class="btn" id="csok">Fertig</button></div>`);
  $('cl').onclick=$('csok').onclick=()=>{close();render()};if(!ok){const x=$('cstx');x.focus();x.select()}
  $('cscp').onclick=()=>csCopy(txt).then(k=>{$('cscp').textContent=k?'✓ Kopiert':'Bitte von Hand markieren'});
  document.querySelectorAll('#sh [data-csw]').forEach(a=>a.onclick=()=>{csCopy(txt);if(a.dataset.csw!='ln')try{localStorage.setItem('los-csweg',a.dataset.csw)}catch(e){}
   document.querySelectorAll('#sh [data-csw]').forEach(b=>{b.classList.toggle('w',b==a);b.classList.toggle('g',b!=a)})})};
 const done=csCopy(txt);csGo(cur.u);done.then(show)}
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-cs]');if(!b)return;e.preventDefault();e.stopPropagation();   // ein Mal für alle Listen; fängt den Tipp ab, bevor die Zeile das To-do öffnet
 const t=D.todos.find(x=>x.id==+b.dataset.cs);if(t)csStart(t)},true);
function vStart(){
 $('v').innerHTML=`<div class="h5 k5">${dayBar()}<div class="h5col">${zettelCard()}${okCard()}${heuteKal()}${songsCard()}</div><div class="h5col">${scoreCard()}${waitCard()}${nexusCard().replace('style="order:2"','style="order:6"')}</div></div>${claudeLine()}`;
 bindTodos();bindEv($('v'));bindExt();bindNexus5();bindK3();bindZettel();plCenter();
 $('h5ci').onclick=claudeSheet;
}
function vTodos(){
 const o=open(),B={heute:[],woche:[],irgendwann:[]};o.forEach(t=>B[bucket(t)].push(t));
 B.heute.sort((a,b)=>(days(a.d)<0?0:1)-(days(b.d)<0?0:1)||pSort(a,b));B.woche.sort((a,b)=>(a.d||'9').localeCompare(b.d||'9')||pSort(a,b));
 const evH=EVX().filter(e=>evOn(e,T0)&&!/urlaub/i.test(e.t)).sort((a,b)=>(a.z||'99').localeCompare(b.z||'99'));
 const done=D.todos.filter(t=>t.done).sort((a,b)=>(b.at||'').localeCompare(a.at||''));
 const sec=(k,ic,l,c,body,n)=>`<div class="card k5b" id="tb-${k}"><h2><span><i class="ico" style="--c:${c}">${ic}</i>${l} <span class="chip">${n}</span></span>${k=='heute'?'<button id="tnew">+ Neu</button>':''}</h2>${body}</div>`;
 $('v').innerHTML=`<div class="k5cols">${sec('heute','☀','Heute','var(--h-leben)',evH.map(h5Ev).join('')+(B.heute.map(t=>tdRow(t)).join('')||'<div class="empty">Heute ist nichts fällig 🎉</div>'),B.heute.length)}
 ${sec('woche','★','Diese Woche','var(--p1)',(B.woche.map(t=>tdRow(t)).join('')||'<div class="empty">Für die nächsten 7 Tage ist nichts eingetragen.</div>')+weekEvs(),B.woche.length)}
 ${sec('irgendwann','◌','Irgendwann','var(--mu)',tdGrouped(B.irgendwann)||'<div class="empty">Leer 🎉</div>',B.irgendwann.length)}</div>
 ${(()=>{const W=D.todos.filter(t=>sleeping(t)&&!t.done).sort((a,b)=>a.d.localeCompare(b.d));return W.length?`<div class="card" style="margin-top:12px"><h2><span><i class="ico" style="--c:var(--h-todos)">↻</i>Kommt wieder (${W.length})</span></h2>${W.map(t=>todoRow(t)).join('')}</div>`:''})()}
 <div class="card" style="margin-top:12px"><h2><span><i class="ico" style="--c:var(--h-finanzen)">✓</i>Erledigt (${done.length})</span> <button id="clr">Erledigte löschen</button></h2>${done.slice(0,15).map(t=>todoRow(t)).join('')||'<div class="empty">Noch nichts abgehakt.</div>'}</div>`;
 bindTodos();bindOver();bindEv($('v'));bindExt();bindSwipe($('v'));$('tnew').onclick=()=>todoSheet(0);$('clr').onclick=()=>{D.todos=D.todos.filter(t=>!t.done);render();save()};
}
/* ---------- 0.38 Kalender klassisch (Kevin, 02.12.2026): Monat blättern, Tag antippen = Tag ansehen, nochmal antippen / + = Termin eintragen ---------- */
let calOff=0,calSel=T0,calPicked=null;
const evsOn=ds=>D.events.filter(e=>e.d==ds||(e.e&&e.d<ds&&e.e>=ds)).sort((a,b)=>(a.z||'99').localeCompare(b.z||'99'));
const evCol=e=>e.gig?TH().hub.musik:e.dl?TH().p1:AR(e.a).c;
function calMonth(){const m=new Date(TODAY.getFullYear(),TODAY.getMonth()+calOff,1),first=(m.getDay()+6)%7,n=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();
 let h=`<div class="card cal5"><div class="c5head"><button class="c5nav" data-cm="-1" aria-label="Monat zurück">‹</button><b>${MOL[m.getMonth()]} ${m.getFullYear()}</b><button class="c5nav" data-cm="1" aria-label="Monat vor">›</button>${calOff||calSel!=T0?'<button class="c5today" id="c5t">Heute</button>':''}</div>
 <div class="c5grid">${['Mo','Di','Mi','Do','Fr','Sa','So'].map(x=>`<div class="c5wd">${x}</div>`).join('')}${'<div class="c5e"></div>'.repeat(first)}`;
 for(let d=1;d<=n;d++){const s=iso(new Date(m.getFullYear(),m.getMonth(),d)),EA=evsOn(s),E=EA.filter(e=>!/urlaub/i.test(e.t)).sort((x,y)=>isPlan(x)-isPlan(y)),sh=EA.filter(e=>/urlaub/i.test(e.t)).length?'urlaub':shift(s),td=D.todos.filter(t=>!t.done&&t.d==s).length,past=s<T0;
  h+=`<button class="c5d sh-${sh} ${s==T0?'today':''} ${s==calSel?'sel':''} ${past?'past':''}" data-cd="${s}"><span class="n">${d}</span>
   <span class="c5ev">${E.slice(0,2).map(e=>`<em style="--c:${evCol(e)}">${esc(e.t.replace(/^\d{1,2}(:\d\d)?\s*Uhr:\s*/,''))}</em>`).join('')}${E.length>2?`<em class="more">+${E.length-2}</em>`:''}</span>
   <span class="c5dots">${E.slice(0,3).map(e=>`<i style="background:${evCol(e)}"></i>`).join('')}${td?'<i class="td"></i>':''}</span></button>`}
 return h+`</div><div class="c5leg"><span><i class="fr"></i>Früh</span><span><i class="sp"></i>Spät</span><span><i class="ur"></i>frei/Urlaub</span><span><i style="background:${TH().hub.musik}"></i>Gig</span><span><i style="background:${TH().p1}"></i>Deadline</span><span><i class="td"></i>To-do fällig</span></div></div>`}
function calDay(){const s=calSel,d=P(s),sh=SH[shift(s)]||SH.frei,E=evsOn(s),T=D.todos.filter(t=>!t.done&&t.d==s),S=SG().filter(x=>x.dl==s&&x.st<7),dd=days(s);
 return `<div class="card c5day"><h2><span><i class="ico" style="--c:var(--h-kalender)">◉</i>${WDL[d.getDay()]}, ${pad(d.getDate())}. ${MOL[d.getMonth()]}</span><span class="r">${dd==0?'heute':dd==1?'morgen':dd==-1?'gestern':dd>0?'in '+dd+' T.':'vor '+(-dd)+' T.'}</span></h2>
 <div class="c5sh sh-${shift(s)}">${esc(sh[0])}${sh[2]&&sh[2]!='frei'?' · '+esc(sh[2]):''}</div>
 ${E.map(e=>`<div class="c5row" data-eve="${e.id}"><i style="background:${evCol(e)}"></i><div><b>${e.gig?'🎤 ':e.dl?'⏰ ':''}${esc(e.t)}</b><small>${e.z?e.z+' Uhr · ':''}${AR(e.a).i} ${esc(AR(e.a).n)}${e.e&&e.e!=e.d?' · '+fd(e.d)+' – '+fd(e.e):''}</small></div><span class="x">✎</span></div>`).join('')}
 ${S.map(x=>`<div class="c5row" data-song="${x.id}"><i style="background:${TH().p1}"></i><div><b>⏰ Song-Deadline: ${esc(x.t)}</b></div></div>`).join('')}
 ${T.length?`<div class="sec">Fällige To-dos</div>${T.map(t=>`<div class="c5row" data-ed="${t.id}"><i class="td"></i><div><b>${esc(t.t)}</b>${csBtn(t)}</div><span class="x">✎</span></div>`).join('')}`:''}
 ${!E.length&&!S.length&&!T.length?'<div class="empty">Nichts eingetragen.</div>':''}
 <button class="btn w c5add" id="c5add">＋ Termin am ${pad(d.getDate())}.${pad(d.getMonth()+1)}. eintragen</button></div>`}
function calRefresh(){const a=$('c5m'),b=$('c5day');if(!a||!b)return render();a.innerHTML=calMonth();b.innerHTML=calDay();bindCal()}
function bindCal(){const v=$('v');
 v.querySelectorAll('[data-cd]').forEach(b=>b.onclick=()=>{const s=b.dataset.cd;if(s==calPicked)return evSheet(0,{d:s});calSel=calPicked=s;calRefresh()});
 v.querySelectorAll('[data-cm]').forEach(b=>b.onclick=()=>{calOff+=+b.dataset.cm;const m=new Date(TODAY.getFullYear(),TODAY.getMonth()+calOff,1);calSel=calOff==0?T0:iso(m);calPicked=null;calRefresh()});
 if($('c5t'))$('c5t').onclick=()=>{calOff=0;calSel=T0;calPicked=null;calRefresh()};
 $('c5add').onclick=()=>evSheet(0,{d:calSel});
 const day=$('c5day');day.querySelectorAll('[data-eve]').forEach(b=>b.onclick=()=>evSheet(+b.dataset.eve));day.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>todoSheet(+b.dataset.ed));day.querySelectorAll('[data-song]').forEach(b=>b.onclick=()=>songSheet(+b.dataset.song));
 const g=v.querySelector('.c5grid');if(g){let x0=null,y0=0;g.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
  g.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy)){calOff+=dx<0?1:-1;const m=new Date(TODAY.getFullYear(),TODAY.getMonth()+calOff,1);calSel=calOff==0?T0:iso(m);calPicked=null;calRefresh()}},{passive:true})}}
function vCal(){
 $('v').innerHTML=`<div class="c5wrap"><div id="c5m">${calMonth()}</div><div class="c5side"><div id="c5day">${calDay()}</div>
 <div class="card"><h2><span><i class="ico" style="--c:var(--h-kalender)">⏰</i>Als Nächstes</span><button id="ne">+ Termin</button></h2>${upcoming(12).map(evRow).join('')||'<div class="empty">Keine Termine.</div>'}</div>
 <div class="card"><h2><span><i class="ico" style="--c:var(--h-kalender)">◑</i>Schicht-Rhythmus</span></h2><p class="sub" style="margin:0 0 10px">Ab ${fd(D.shifts.base)} beginnt eine <b>${D.shifts.baseType}</b>-Woche, danach im Wechsel. Urlaub oder Tagschicht trägst du als Ausnahme ein.</p><button class="btn g s" id="exc">+ Ausnahme / Urlaub</button></div></div></div>`;
 bindEv($('v'));bindCal();$('ne').onclick=()=>evSheet(0,{d:calSel});$('exc').onclick=excSheet;
}
function habitWeek(){
 const mon=monday(TODAY),L=D.hlog[WK]||{};let h=`<table class="hab"><tr><th></th>${[0,1,2,3,4,5,6].map(i=>{const d=new Date(mon);d.setDate(d.getDate()+i);return `<th class="${iso(d)==T0?'today':''}">${['Mo','Di','Mi','Do','Fr','Sa','So'][i]}</th>`}).join('')}<th></th></tr>`;
 D.habits.forEach(x=>{const r=L[x.id]||[];const c=r.filter(Boolean).length;h+=`<tr><td>${esc(x.t)}</td>${[0,1,2,3,4,5,6].map(i=>`<td><button class="hc ${r[i]?'on':''}" data-h="${x.id}" data-i="${i}">${r[i]?'✓':''}</button></td>`).join('')}<td class="sum" style="${c>=x.goal?'color:var(--ac2)':''}">${c}/${x.goal}</td></tr>`});
 return h+'</table>';
}
function bindHab(){document.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{const L=D.hlog[WK]=D.hlog[WK]||{};const r=L[b.dataset.h]=L[b.dataset.h]||[0,0,0,0,0,0,0];r[+b.dataset.i]=r[+b.dataset.i]?0:1;render();save()})}
function vHabits(){
 const weeks=Object.keys(D.hlog).sort().slice(-8);
 $('v').innerHTML=`<div class="card"><h2><span><i class="ico" style="--c:var(--h-todos)">▤</i>Diese Woche</span> <button id="hed">Routinen bearbeiten</button></h2>${habitWeek()}</div>
 <div class="card" style="margin-top:12px"><h2><span><i class="ico" style="--c:var(--h-finanzen)">↗</i>Verlauf (Wochenziel erreicht)</span></h2>${weeks.length?D.habits.map(x=>`<div class="goal"><div class="row"><span style="font-size:calc(14px*var(--fs,1))">${esc(x.t)}</span><span class="sub" style="margin:0">${weeks.map(w=>{const c=((D.hlog[w]||{})[x.id]||[]).filter(Boolean).length;return c>=x.goal?'🟣':c?'⚪':'·'}).join(' ')}</span></div></div>`).join(''):'<div class="empty">Ab nächster Woche siehst du hier deinen Verlauf.</div>'}</div>`;
 bindHab();$('hed').onclick=habitSheet;
}
function bindKpi(){document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>kpiSheet(b.dataset.k))}

function vFin(){
 const t=ftot(),F=D.fin,bycat={};F.monat.filter(active).forEach(x=>bycat[x.cat]=(bycat[x.cat]||0)+(+x.b||0));
 const base=Math.max(t.e,t.a+t.j)||1,raten=F.monat.filter(x=>x.bis&&active(x));
 const list=(arr,meta,col)=>arr.length?arr.map(x=>`<div class="fi ${active(x)?'':'off'}" data-fid="${x.id}"><span class="dot" style="background:${col(x)};color:${col(x)}"></span><div class="n"><b>${esc(x.name)}</b><small>${meta(x)}</small></div><div class="v">${eur(+x.b)}</div>${ftab=='monat'?(x.end?(ended(x)?'<div class="rm"><b>🛑</b>beendet</div>':'<div class="rm"><b>🛑</b>gekündigt</div>'):x.bis?(ended(x)?'<div class="rm"><b>✅</b>fertig</div>':`<div class="rm has"><b>${left(x)}</b>Mon.</div>`):'<div class="rm"><b>–</b>läuft</div>'):''}<button class="tog ${x.on?'on':''}" data-tg="${x.id}"></button></div>`).join(''):'<div class="empty">Noch nichts drin.</div>';
 let body='';
 if(ftab=='monat')body=list(F.monat,x=>endTxt(x)+(x.bis&&!ended(x)?`bis ${fmtBis(x.bis)} · Rest ${eur(left(x)*x.b)} · `:'')+`${esc(x.cat)} · am ${esc(x.tag||'–')}${x.zahl?' · '+esc(x.zahl):''}`,x=>CATS[x.cat]||'#888');
 else if(ftab=='einnahmen')body=list(F.einnahmen,()=>'pro Monat',()=>'#5ef2c9');
 else body=list(F.jaehrlich,x=>`${endTxt(x)}fällig ${esc(x.tag||'–')} · ${eur(x.b/12)} pro Monat`,()=>'#ffffff99');
 $('v').innerHTML=`<div class="grid"><div class="stack"><div class="fhero t3"><div class="l">Bleibt dir im Monat</div><div class="big" style="${t.r<0?'color:var(--red)':''}">${eur(t.r)}</div>
 <div class="bar" style="height:10px">${Object.entries(bycat).map(([c,v])=>`<span style="width:${v/base*100}%;background:${CATS[c]||'#888'}"></span>`).join('')}<span style="width:${t.j/base*100}%;background:#fff8"></span></div>
 <div class="row3"><div>Einnahmen<b>${eur(t.e)}</b></div><div>Fixkosten<b>${eur(t.a)}</b></div><div>Jahres-Abos/Mon.<b>${eur(t.j)}</b></div></div></div>
 <div class="card"><h2><span><i class="ico" style="--c:var(--h-finanzen)">◔</i>Nach Kategorie</span></h2>${Object.entries(bycat).sort((a,b)=>b[1]-a[1]).map(([c,v])=>`<div class="cat"><span class="t"><span class="dot" style="background:${CATS[c]||'#888'};color:${CATS[c]||'#888'}"></span>${esc(c)}</span><b>${eur(v)}</b></div>`).join('')}</div>
 ${raten.length?`<div class="card"><h2><span><i class="ico" style="--c:var(--h-finanzen)">⇄</i>Laufende Raten</span></h2>${raten.map(x=>`<div class="goal"><div class="row"><span style="font-size:calc(14px*var(--fs,1))">${esc(x.name)}</span><span class="sub" style="margin:0">noch ${left(x)} Mon. · ${eur(left(x)*x.b)}</span></div></div>`).join('')}</div>`:''}</div>
 <div class="card"><h2><span><i class="ico" style="--c:var(--h-finanzen)">≡</i>Einträge</span> <button id="fadd">+ Neu</button></h2><div class="ftabs" style="margin-top:0">${[['monat','Monatlich'],['einnahmen','Einnahmen'],['jaehrlich','Jährlich']].map(([k,l])=>`<button data-ft="${k}" class="${ftab==k?'on':''}">${l}</button>`).join('')}</div>${body}
 <p class="sub" style="margin-top:10px">Tippe auf einen Eintrag zum Bearbeiten · Schalter = zählt mit / pausiert</p></div></div>`;
 document.querySelectorAll('[data-ft]').forEach(b=>b.onclick=()=>{ftab=b.dataset.ft;render()});
 document.querySelectorAll('[data-tg]').forEach(b=>b.onclick=e=>{e.stopPropagation();const x=D.fin[ftab].find(i=>i.id==b.dataset.tg);x.on=!x.on;render();save()});
 document.querySelectorAll('[data-fid]').forEach(b=>b.onclick=()=>finSheet(+b.dataset.fid));$('fadd').onclick=()=>finSheet(0);
}
function finSheet(id,tab=ftab,pre){const x=id?D.fin[tab].find(i=>i.id==id):null,v=x||pre||null;
 const f=(k,l,type='text')=>`<label>${l}</label><input id="f_${k}" type="${type}" ${type=='number'?'step="0.01" inputmode="decimal"':''} value="${esc(v?v[k]??'':'')}">`;
 let h=`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">${x?'Bearbeiten':'Neu'} – ${tab=='monat'?'Fixkosten':tab=='einnahmen'?'Einnahme':'Jahres-Abo'}</b><button class="x" id="cl">✕</button></div>`+f('name','Name')+f('b',tab=='jaehrlich'?'Betrag pro Jahr (€)':'Betrag pro Monat (€)','number');
 if(tab=='monat')h+=`<div class="g2"><div><label>Kategorie</label><select id="f_cat">${Object.keys(CATS).map(c=>`<option ${v&&v.cat==c?'selected':''}>${c}</option>`).join('')}</select></div><div>${f('tag','Abbuchung am')}</div></div>`+f('zahl','Zahlart / Anbieter')+`<label>Raten: noch wie viele Monate? (leer = läuft unbegrenzt)</label><div class="g2"><input id="f_rm" type="number" inputmode="numeric" placeholder="z. B. 24" value="${x&&x.bis&&left(x)>0?left(x):''}"><input id="f_bis" type="month" value="${x&&x.bis?x.bis:''}"></div>`;
 if(tab=='jaehrlich')h+=`<div class="g2"><div>${f('tag','Fällig am')}</div><div>${f('zahl','Zahlart')}</div></div>`;
 if(tab!='einnahmen')h+=`<label>Gekündigt / endet am (leer = läuft weiter)</label><input id="f_end" type="date" value="${esc(v&&v.end?v.end:'')}">`;
 h+=`<div class="row" style="margin-top:12px">${x?'<button class="btn g" id="del" style="color:var(--red)">Löschen</button>':'<span></span>'}<button class="btn" id="ok">Speichern</button></div>`;
 sheet(h);$('cl').onclick=close;
 const rm=$('f_rm'),bi=$('f_bis');if(rm){rm.oninput=()=>{const n=parseInt(rm.value);bi.value=n>0?plusM(n):''};bi.oninput=()=>{rm.value=bi.value&&left({bis:bi.value})>0?left({bis:bi.value}):''}}
 if(x)$('del').onclick=()=>{if($('del').dataset.c){D.fin[tab]=D.fin[tab].filter(i=>i!==x);close();render();save()}else{$('del').dataset.c=1;$('del').textContent='Wirklich löschen?'}};
 $('ok').onclick=()=>{const g=k=>{const e=$('f_'+k);return e?e.value.trim():undefined};const o=x||{id:Date.now(),on:true};
  o.name=g('name')||'Ohne Namen';o.b=parseFloat((g('b')||'0').replace(',','.'))||0;
  if(tab=='monat'){o.cat=g('cat');o.tag=g('tag');o.zahl=g('zahl');o.bis=g('bis')||null}if(tab=='jaehrlich'){o.tag=g('tag');o.zahl=g('zahl')}
  if(tab!='einnahmen'){const e=g('end');if(/^\d{4}-\d{2}-\d{2}$/.test(e||''))o.end=e;else delete o.end}
  if(!x){D.fin[tab].push(o);mcAfter('fin')}close();render();save()};
}

function vMusik(){
 const gigs=EVX().filter(e=>e.gig).sort((a,b)=>a.d.localeCompare(b.d)),dl=EVX().filter(e=>e.dl&&days(e.d)>=0);
 const cols=[['sp','Spotify'],['bp','Beatport'],['sc','SoundCloud'],['yt','YouTube'],['am','Apple']];
 $('v').innerHTML=`${songsPanel()}<div style="margin:12px 0">${waitPanel()}</div><div class="card"><h2><span><i class="ico" style="--c:var(--h-musik)">#</i>Zahlen</span> <span class="sub" style="margin:0;text-transform:none;letter-spacing:0">Tippen zum Ändern</span></h2><div class="kpis">${D.kpis.map(k=>`<div class="kpi ed" data-k="${k.id}"><small>${esc(k.l)}</small><b>${esc(k.v)}</b><i>${esc(k.s)}</i></div>`).join('')}</div></div>
 <div class="grid" style="margin-top:12px"><div class="card"><h2><span><i class="ico" style="--c:var(--h-musik)">🎤</i>Gigs</span></h2>${gigs.map(evRow).join('')}</div><div class="card"><h2><span><i class="ico" style="--c:var(--h-musik)">⏰</i>Deadlines</span></h2>${dl.map(evRow).join('')||'<div class="empty">Keine Deadlines.</div>'}</div></div>
 <div class="card" style="margin-top:16px;overflow-x:auto"><h2><span><i class="ico" style="--c:var(--h-musik)">♫</i>Song-Tracker (releaste Songs)</span> <button id="addrel">+ Song</button></h2>
 <p class="sub" style="margin:0 0 8px">Streams/Plays pro Plattform – erstmal von Hand oder von Claude im Morgen-Briefing, später automatisch.</p>
 <table class="rel"><tr><th>Song</th>${cols.map(c=>`<th>${c[1]}</th>`).join('')}<th>Σ</th></tr>${D.releases.map((r,i)=>{const sum=cols.reduce((s,c)=>s+(+String(r[c[0]]).replace(/\D/g,'')||0),0);return `<tr><td style="min-width:170px"><b style="font-weight:500">${esc(r.t)}</b><br><small class="sub">${esc(r.lab)} · ${fd(r.d)}</small></td>${cols.map(c=>`<td><input inputmode="numeric" data-r="${i}" data-c="${c[0]}" value="${esc(r[c[0]])}" placeholder="–"></td>`).join('')}<td><b>${sum?sum.toLocaleString('de-DE'):'–'}</b></td></tr>`}).join('')}</table></div>
 <div class="card" style="margin-top:12px"><h2><span><i class="ico" style="--c:var(--h-musik)">✺</i>Tingeltangel</span></h2><div class="links">${[['https://open.spotify.com/intl-de/artist/2YXrzWLczeCOkk1CsUQzEx','🟢','Spotify'],['https://www.beatport.com/artist/tingeltangel/2499191','🎚','Beatport'],['https://soundcloud.com/tingeltangel_music','☁️','SoundCloud'],['https://www.instagram.com/tingeltangel_music/','📸','Instagram'],['https://www.youtube.com/@tingeltangel_music','▶️','YouTube'],['https://linktr.ee/tingeltangel_music','🌳','Linktree']].map(a=>`<a class="lk" href="${a[0]}" target="_blank"><span>${a[1]}</span>${a[2]}</a>`).join('')}</div></div>`;
 bindEv($('v'));bindKpi();bindExt();
 document.querySelectorAll('[data-r]').forEach(e=>e.onchange=()=>{D.releases[+e.dataset.r][e.dataset.c]=e.value.trim();render();save()});
 $('addrel').onclick=()=>{D.releases.unshift({t:'Neuer Song',lab:'',d:T0,sp:'',bp:'',sc:'',yt:'',am:''});render();save()};
}
function vZiele(){
 $('v').innerHTML=`<div class="card"><h2><span><i class="ico" style="--c:var(--h-projekte)">★</i>5-Jahres-Ziel (≈ 2031)</span></h2>${D.goals.map((g,i)=>`<div class="goal"><div class="row"><span style="font-size:calc(14px*var(--fs,1))">${esc(g.t)}</span><b style="color:var(--cy)">${g.p}%</b></div><input type="range" min="0" max="100" step="5" value="${g.p}" data-g="${i}"></div>`).join('')}</div>
 <div class="card" style="margin-top:12px"><h2><span><i class="ico" style="--c:var(--h-leben)">↗</i>Lebensbereiche – Verlauf</span> <button id="rev2">Wochen-Check-in</button></h2>${D.reviews.length?`<p class="sub" style="margin:0 0 8px">Life Score pro Woche</p><div style="display:flex;align-items:flex-end;gap:6px;height:110px">${D.reviews.slice(-12).map(r=>`<div style="flex:1;text-align:center"><div style="height:${r.sc}px;background:linear-gradient(0deg,rgba(77,183,223,.2),var(--cy));border-radius:2px;box-shadow:0 0 12px rgba(77,183,223,.4)"></div><small class="sub" style="font-size:calc(10px*var(--fs,1))">${r.d.slice(8,10)}.${r.d.slice(5,7)}.</small></div>`).join('')}</div>`:'<div class="empty">Mach sonntags den Wochen-Check-in: jeden Bereich 1–10 bewerten, dann siehst du hier, wie sich dein Leben entwickelt.</div>'}</div>`;
 document.querySelectorAll('[data-g]').forEach(r=>r.onchange=()=>{D.goals[+r.dataset.g].p=+r.value;render();save()});$('rev2').onclick=reviewSheet;
}
function vIdeen(){
 $('v').innerHTML=`<div class="card"><h2><span><i class="ico" style="--c:var(--h-todos)">💡</i>Ideen-Parkplatz</span></h2><p class="sub" style="margin:0 0 10px">Alles, was im Eingabefeld als Idee erkannt wird, landet hier. Nichts geht verloren, nichts drängelt.</p>${D.ideas.map((x,i)=>`<div class="idea"><span>${AR(x.a).i}</span><div class="t">${esc(x.t)}<br><small class="sub">${fd(x.d)}</small></div><button class="btn g s" data-it="${i}">→ To-do</button><button class="x" data-id="${i}">✕</button></div>`).join('')||'<div class="empty">Noch keine Ideen. Schreib oben z. B. „Idee: Live-Stream aus dem Studio“.</div>'}</div>`;
 document.querySelectorAll('[data-it]').forEach(b=>b.onclick=()=>{const x=D.ideas.splice(+b.dataset.it,1)[0];D.todos.push(withG({id:D.next++,t:x.t,a:x.a,p:3,d:'',done:false}));render();save()});
 document.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{D.ideas.splice(+b.dataset.id,1);render();save()});
}

/* ---------- Fenster ---------- */
const sheet=h=>{mcPending=null;$('sh').classList.remove('mwide');$('sh').innerHTML=h;$('ov').classList.add('on')},close=()=>$('ov').classList.remove('on');
$('ov').onclick=e=>{if(e.target.id=='ov'){close();render()}};
const areaOpts=sel=>D.areas.map(a=>`<option value="${a.id}" ${a.id==sel?'selected':''}>${a.i} ${esc(a.n)}</option>`).join('');
function areaSheet(id){const a=AR(id),L=D.todos.filter(t=>t.a==id&&!t.done&&!sleeping(t)),E=EVX().filter(e=>e.a==id&&days(e.d)>=0);
 const PR=[[1,'Hoch',PC(1)],[2,'Mittel',PC(2)],[3,'Niedrig',PC(3)]];
 const row=t=>{const dd=t.d?days(t.d):null,c=PR[t.p-1][2];return `<div class="atd" style="border-left-color:${c}"><button class="ck" data-done="${t.id}"></button><div class="t">${esc(t.t)}${t.d?`<small><span class="chip" style="${dd<0?'color:var(--red)':dd<=1?'color:var(--cy)':''}">${dd==0?'heute':dd==1?'morgen':dd<0?'überfällig · '+fd(t.d):fd(t.d)}</span></small>`:''}</div><button class="x" data-ed="${t.id}">✎</button></div>`};
 sheet(`<div class="row"><div class="ahead"><div class="ic" style="background:${a.c}26;filter:drop-shadow(0 0 10px ${a.c}66)">${a.i}</div><div><b>${esc(a.n)}</b><small>${L.length} offen${E.length?' · '+E.length+' Termin'+(E.length>1?'e':''):''}</small></div></div><button class="x" id="cl" style="font-size:calc(20px*var(--fs,1))">✕</button></div>
 <label style="margin-top:14px">Wie zufrieden bist du gerade mit diesem Bereich?</label>
 <div class="seg">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button data-sc="${n}" style="${n==a.s?`background:${a.c};color:#03080c;font-weight:600;box-shadow:0 0 12px ${a.c}`:''}">${n}</button>`).join('')}</div>
 ${PR.map(([p,l,c])=>{const G=L.filter(t=>t.p==p).sort((x,y)=>(x.d||'9').localeCompare(y.d||'9'));return G.length?`<div class="agrp"><h4><span class="dot" style="background:${c};color:${c}"></span>${l} · ${G.length}</h4>${G.map(row).join('')}</div>`:''}).join('')||'<div class="empty" style="margin-top:14px">Keine offenen To-dos – läuft. ✨</div>'}
 <div class="addrow"><input id="nt" placeholder="Neues To-do für ${esc(a.n)}…"><select id="np"><option value="1">Hoch</option><option value="2" selected>Mittel</option><option value="3">Niedrig</option></select><button class="btn" id="ntb">+</button></div>
 ${E.length?`<div class="agrp"><h4>📅 Termine</h4>${E.map(evRow).join('')}</div>`:''}`);
 $('cl').onclick=()=>{close();render()};
 document.querySelectorAll('[data-sc]').forEach(b=>b.onclick=()=>{a.s=+b.dataset.sc;save();areaSheet(id)});
 const add=()=>{const v=$('nt').value.trim();if(!v)return;D.todos.push(withG({id:D.next++,t:v,a:id,p:+$('np').value,d:'',done:false}));save();areaSheet(id);$('nt').focus()};
 $('ntb').onclick=add;$('nt').onkeydown=e=>{if(e.key=='Enter')add()};
 document.querySelectorAll('#sh [data-done]').forEach(b=>b.onclick=()=>{const t=D.todos.find(x=>x.id==+b.dataset.done);tick(t);save();areaSheet(id)});
 document.querySelectorAll('#sh [data-ed]').forEach(b=>b.onclick=()=>todoSheet(+b.dataset.ed));bindEv($('sh'));
}
function todoSheet(id,pre){const t=id?D.todos.find(x=>x.id==id):Object.assign({id:D.next,t:'',a:'musik',p:2,d:'',done:false,_n:1},pre||{});
 sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">${id?'To-do bearbeiten':'Neues To-do'}</b><button class="x" id="cl">✕</button></div>
 ${id&&t.x?`<div class="tdx">${esc(t.x)}</div>`:''}${id&&(t.s||[]).length?`<div class="stl">${t.s.map((x,i)=>`<label class="stp ${x.d?'on':''}"><input type="checkbox" data-stp="${i}" ${x.d?'checked':''}><span>${esc(x.t)}</span></label>`).join('')}</div>`:''}
 ${id&&!t.done&&(t.cl||(t.s||[]).length)?`<button class="btn w hand" id="hand">✓ Meine Schritte sind fertig – Claude ist dran</button>`:''}${id&&!t.done?`<button class="btn hand" id="tcst" ${csOn(t)?'':'hidden'}>▶ Mit Claude starten</button>`:''}
 <label>Was? <small class="lhint">kurz, Verb zuerst</small></label><input id="tt" value="${esc(t.t)}"><div class="g2"><div><label>Bereich</label><select id="ta">${areaOpts(t.a)}</select></div><div><label>Priorität</label><select id="tp">${[[1,'Hoch'],[2,'Mittel'],[3,'Niedrig']].map(([v,l])=>`<option value="${v}" ${t.p==v?'selected':''}>${l}</option>`).join('')}</select></div></div>
 <div class="g2"><div><label>Fällig am (optional)</label><input type="date" id="td" value="${t.d}"></div><div><label>Wiederholen</label><select id="tr"><option value="">Nie</option>${Object.entries(REP).map(([k,v])=>`<option value="${k}" ${t.rep==k?'selected':''}>${v[0]}</option>`).join('')}</select></div></div>
 <label>Gruppe (optional, z. B. Mentoring)</label><input id="tgi" list="tgl" value="${esc(t.g||'')}" placeholder="Leer = einzelner Punkt"><datalist id="tgl">${[...new Set(D.todos.filter(x=>x.g).map(x=>x.g))].sort().map(g=>`<option value="${esc(g)}">`).join('')}</datalist>
 <label>Details (optional)</label><textarea id="tx" placeholder="Wo, wer, Links …">${esc(t.x||'')}</textarea>
 <label>Schritte (optional, eine Zeile pro Schritt)</label><textarea id="tsx" placeholder="1. App öffnen&#10;2. Ordner hinzufügen&#10;3. …">${esc((t.s||[]).map(x=>x.t).join('\n'))}</textarea>
 <label>Danach macht Claude (optional)</label><input id="tcl" value="${esc(t.cl||'')}" placeholder="z. B. Master-Abgleich umstellen">
 <label class="stp tcs"><input type="checkbox" id="tcs" ${(t.cs==null?csAuto(t):!!+t.cs)?'checked':''}><span>Knopf „Mit Claude starten“ zeigen<br><small class="lhint">Kommt von allein, wenn „Claude“ im Text steht. Hier schaltest du ihn von Hand an oder aus.</small></span></label>
 <div style="margin-top:8px;font-size:calc(12px*var(--fs,1));color:var(--mu)">↻ Wiederkehrende To-dos springen beim Abhaken automatisch weiter und tauchen 3 Tage vor dem Termin wieder auf.</div>
 <div class="row" style="margin-top:12px">${id?'<button class="btn g" id="del" style="color:var(--red)">Löschen</button>':'<span></span>'}<button class="btn" id="ok">Speichern</button></div>`);
 $('cl').onclick=()=>{close();render()};const tsx0=$('tsx').value;let csTip=false;const formApply=()=>{t.t=$('tt').value.trim();if(!t.t)return false;t.a=$('ta').value;t.p=+$('tp').value;t.d=$('td').value;t.rep=$('tr').value||undefined;{const g=$('tgi').value.trim();if(g)t.g=g;else delete t.g}
  {const x=$('tx').value.trim();if(x)t.x=x;else delete t.x;if($('tsx').value!==tsx0){const L=$('tsx').value.split('\n').map(stepN).filter(Boolean),old=t.s||[];if(L.length)t.s=L.map(z=>{const o=old.find(y=>stepN(y.t)==z);return{t:z,d:!!(o&&o.d)}});else delete t.s}const c=$('tcl').value.trim();if(c)t.cl=c;else delete t.cl;if(csTip){const w=$('tcs').checked;if(w==csAuto(t))delete t.cs;else t.cs=w?1:0}}   // 0.64: nur die Handwahl wird gespeichert (Schalter angefasst), sonst gilt automatisch
  if(t.rep&&!t.d)t.d=T0;if(t._n){delete t._n;D.next++;D.todos.push(withG(t));mcAfter('todo')}return true};
 $('ok').onclick=()=>{if(!formApply())return;close();render();save()};
 if(id)$('del').onclick=()=>{D.todos=D.todos.filter(x=>x.id!=id);close();render();save()};
 document.querySelectorAll('#sh [data-stp]').forEach(c=>c.onchange=()=>{const x=t.s&&t.s[+c.dataset.stp];if(!x)return;x.d=c.checked;c.closest('.stp').classList.toggle('on',c.checked);save()});
 if($('hand'))$('hand').onclick=()=>{if(formApply())handOff(t)};   // Änderungen im Formular erst übernehmen (Prüfer 08.12.)
 {const zeig=()=>{if($('tcst'))$('tcst').hidden=!$('tcs').checked};$('tcs').onchange=()=>{csTip=true;zeig()};   // 0.64: Schalter von Hand = Handwahl; sonst folgt er beim Tippen dem Text
  $('tt').oninput=$('tx').oninput=()=>{if(csTip||t.cs!=null)return;$('tcs').checked=csAuto({t:$('tt').value,x:$('tx').value});zeig()};
  if($('tcst'))$('tcst').onclick=()=>{if(formApply()){save();csStart(t)}}}   // Formular erst übernehmen, abgehakt wird nichts
}
function evSheet(id,pre){const e=id?D.events.find(x=>x.id==id):Object.assign({id:D.next,t:'',d:T0,a:'musik',_n:1},pre||{});
 sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">${id?'Termin bearbeiten':'Neuer Termin'}</b><button class="x" id="cl">✕</button></div>
 <label>Was?</label><input id="et" value="${esc(e.t)}" placeholder="z. B. Session mit Mark, Gig in Leipzig …"><div class="g2"><div><label>Datum</label><input type="date" id="ed" value="${e.d}"></div><div><label>Uhrzeit (optional)</label><input type="time" id="ez" value="${esc(e.z||'')}"></div></div>
 <div class="g2"><div><label>Bis (mehrtägig, optional)</label><input type="date" id="ee" value="${esc(e.e||'')}" min="${e.d}"></div><div><label>Bereich</label><select id="ea">${areaOpts(e.a)}</select></div></div>
 <label>Art</label><select id="ek"><option value="">Termin</option><option value="gig" ${e.gig?'selected':''}>🎤 Gig</option><option value="dl" ${e.dl?'selected':''}>⏰ Deadline</option></select>
 <div class="row" style="margin-top:12px">${id?'<button class="btn g" id="del" style="color:var(--red)">Löschen</button>':'<span></span>'}<button class="btn" id="ok">Speichern</button></div>`);
 $('ed').oninput=()=>{$('ee').min=$('ed').value};$('cl').onclick=close;$('ok').onclick=()=>{e.t=$('et').value.trim();if(!e.t)return;if($('ee').value&&$('ee').value<$('ed').value){$('ee').focus();$('ee').style.borderColor='var(--red)';return}e.d=$('ed').value||T0;e.a=$('ea').value;const z=$('ez').value,ee=$('ee').value;if(z)e.z=z;else delete e.z;if(ee&&ee>e.d)e.e=ee;else delete e.e;const k=$('ek').value;e.gig=k=='gig';e.dl=k=='dl';if(e._n){delete e._n;D.next++;D.events.push(e);mcAfter('cal')}close();render();save()};
 if(id)$('del').onclick=()=>{D.events=D.events.filter(x=>x.id!=id);close();render();save()};
}
function excSheet(){sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">Schicht-Ausnahme</b><button class="x" id="cl">✕</button></div>
 <div class="g2"><div><label>Von</label><input type="date" id="x1" value="${T0}"></div><div><label>Bis</label><input type="date" id="x2" value="${T0}"></div></div>
 <label>Was?</label><select id="xt"><option value="urlaub">Urlaub / frei</option><option value="früh">Frühschicht</option><option value="spät">Spätschicht</option><option value="tag">Tagschicht 9–17</option></select>
 <label>Oder: Rhythmus neu setzen – diese Woche ist eine …</label><select id="xb"><option value="">(nicht ändern)</option><option value="früh">Frühschicht-Woche</option><option value="spät">Spätschicht-Woche</option></select>
 <button class="btn" id="ok" style="width:100%;margin-top:16px">Speichern</button>`);
 $('cl').onclick=close;$('ok').onclick=()=>{const a=P($('x1').value||T0),b=P($('x2').value||T0);for(let d=new Date(a);d<=b;d.setDate(d.getDate()+1))D.shifts.exc[iso(d)]=$('xt').value;
  if($('xb').value){D.shifts.base=WK;D.shifts.baseType=$('xb').value}close();render();save()}}
function habitSheet(){sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">Routinen bearbeiten</b><button class="x" id="cl">✕</button></div><p class="sub">Name und Wochenziel (wie oft pro Woche).</p>
 ${D.habits.map((x,i)=>`<div class="row" style="margin-top:8px"><input data-hn="${i}" value="${esc(x.t)}"><input data-hg="${i}" type="number" min="1" max="7" value="${x.goal}" style="width:70px"><button class="x" data-hr="${i}">✕</button></div>`).join('')}
 <div class="row" style="margin-top:8px"><input id="nh" placeholder="Neue Routine, z. B. 🎧 Referenztrack analysieren"><button class="btn g" id="nhb">+</button></div><button class="btn" id="ok" style="width:100%;margin-top:16px">Fertig</button>`);
 const g=()=>document.querySelectorAll('[data-hn]').forEach(e=>{const i=+e.dataset.hn;D.habits[i].t=e.value;D.habits[i].goal=+document.querySelector(`[data-hg="${i}"]`).value||1});
 document.querySelectorAll('[data-hr]').forEach(b=>b.onclick=()=>{g();D.habits.splice(+b.dataset.hr,1);habitSheet()});
 $('nhb').onclick=()=>{g();const v=$('nh').value.trim();if(v){D.habits.push({id:'h'+D.next++,t:v,goal:3});habitSheet()}};
 $('cl').onclick=$('ok').onclick=()=>{g();close();render();save()}}
function kpiSheet(id){const k=D.kpis.find(x=>x.id==id);sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">${esc(k.l)}</b><button class="x" id="cl">✕</button></div>
 <label>Wert</label><input id="kv" value="${esc(k.v)}"><label>Stand / Info</label><input id="ks" value="Stand ${fd(T0)}"><button class="btn" id="ok" style="width:100%;margin-top:16px">Speichern</button>`);
 $('cl').onclick=close;$('ok').onclick=()=>{k.v=$('kv').value;k.s=$('ks').value;close();render();save()}}
function reviewSheet(){sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">Wochen-Check-in</b><button class="x" id="cl">✕</button></div><p class="sub">Wie zufrieden bist du gerade mit jedem Bereich? 1 = gar nicht, 10 = perfekt. Ehrlich, nicht schön.</p>
 ${D.areas.map((a,i)=>`<label>${a.i} ${esc(a.n)} <b id="rv${i}" style="color:${a.c}">${a.s}</b></label><input type="range" min="1" max="10" value="${a.s}" data-rv="${i}">`).join('')}
 <label>Was lief diese Woche gut, was nicht? (optional)</label><textarea id="rn"></textarea>
 <button class="btn" id="ok" style="width:100%;margin-top:16px">Check-in speichern</button>`);
 document.querySelectorAll('[data-rv]').forEach(r=>r.oninput=()=>$('rv'+r.dataset.rv).textContent=r.value);
 $('cl').onclick=close;$('ok').onclick=()=>{document.querySelectorAll('[data-rv]').forEach(r=>D.areas[+r.dataset.rv].s=+r.value);
  D.reviews=D.reviews.filter(r=>r.d!=T0);D.reviews.push({d:T0,sc:score(),s:Object.fromEntries(D.areas.map(a=>[a.id,a.s])),n:$('rn').value.trim()});close();render();save()}}

/* ---------- Eingabefeld: Claude sortiert ein ---------- */
function guessArea(t){t=t.toLowerCase();const k=[['musik',/gig|studio|session|song|track|label|release|insta|story|reel|collab|kollab|beatport|spotify|set\b|booking|mix|master|ep\b/],['lernen',/serum|sound|ableton|template|plugin|tutorial|masterclass|lernen/],['projekte',/alien|canvas|claude|vault|macbook|ki\b|app|multiplayer/],['labor',/labor|amg|arbeit|lpv|jomesa|chef/],['finanzen',/rechnung|geld|versicher|elster|steuer|bank|abo|zahlen|konto|rate/],['gesundheit',/arzt|sport|rad|schlaf|gesund|training/],['liebe',/freundin|marie|date/],['familie',/oma|eltern|mama|papa|geburtstag|freund/],['zukunft',/haus|brasilien|kind|zukunft/]];for(const[a,r]of k)if(r.test(t))return a;return 'ich'}
function guessDate(t){const m=t.match(/(\d{1,2})\.(\d{1,2})\.?(\d{2,4})?/);if(m){let y=m[3]?(+m[3]<100?2000+ +m[3]:+m[3]):TODAY.getFullYear();let d=new Date(y,m[2]-1,+m[1]);if(!m[3]&&d<TODAY)d.setFullYear(y+1);return iso(d)}
 if(/übermorgen/i.test(t)){const d=new Date(TODAY);d.setDate(d.getDate()+2);return iso(d)}if(/morgen/i.test(t)){const d=new Date(TODAY);d.setDate(d.getDate()+1);return iso(d)}if(/heute/i.test(t))return T0;return ''}
function fallback(t){const idea=/^idee[:\s]/i.test(t),d=guessDate(t),termin=!idea&&d&&/\b(gig|auftritt|termin|treffen|session|call|party|festival|um \d)/i.test(t);
 return{typ:idea?'idee':termin?'termin':'todo',text:t.replace(/^idee[:\s]*/i,''),bereich:guessArea(t),prio:/dringend|wichtig|asap|sofort/i.test(t)?1:2,datum:d}}
/* 0.48: capture trägt nichts doppelt ein – steht derselbe Text schon als offenes To-do / gleicher Termin am selben Tag / gleiche Idee drin, bleibt es bei einem. */
const capN=s=>String(s||'').replace(/\\/g,'').replace(/\s+/g,' ').trim().toLowerCase();
/* 0.49: Neue To-dos landen automatisch in der passenden Gruppe (Kevin, 06.12.2026: „07.12. Mentoring … Discord-RESSOURCEN“ stand neben statt in der Gruppe Mentoring).
   1) Der Name einer vorhandenen Gruppe steht als eigenes Wort im Text (z. B. „Mentoring“, „Psychemist“) → diese Gruppe (bei mehreren die längste).
   2) Sonst: gleicher Anfang „Xyz:“ wie ein To-do, das schon in einer Gruppe ist → diese Gruppe. Gilt nur für NEUE To-dos – eine Gruppe, die Kevin selbst entfernt, bleibt weg. */
const grpEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function grpOf(t){const k=capN(t);if(!k)return'';const names=[...new Set(D.todos.map(x=>String(x.g||'').trim()).filter(Boolean))];let best='';
 for(const g of names){const n=capN(g);if(n.length<3)continue;if(new RegExp('(^|[^\\p{L}\\p{N}])'+grpEsc(n)+'(?=$|[^\\p{L}\\p{N}])','u').test(k)&&n.length>capN(best).length)best=g}
 if(best)return best;const m=k.match(/^([^:]{3,40}):/);if(m){const o=D.todos.find(x=>x.g&&capN(x.t).startsWith(m[1]+':'));if(o)return o.g}return''}
const withG=t=>{if(!t.g){const g=grpOf(t.t);if(g)t.g=g}return t};
function capture(t,area){const r=fallback(t);const a=area||(D.areas.some(x=>x.id==r.bereich)?r.bereich:guessArea(t)),txt=r.text||t,dt=r.datum||'';let where;const k=capN(txt);
 if(r.typ=='termin'&&dt){if(D.events.some(e=>e.d==dt&&capN(e.t)==k))where='📅 Kalender (stand schon drin)';else{D.events.push({id:D.next++,t:txt,d:dt,a,gig:!!r.gig,dl:!!r.deadline});where='📅 Kalender'}}
 else if(r.typ=='idee'){if((D.ideas||[]).some(x=>capN(x.t)==k))where='💡 Ideen (stand schon drin)';else{D.ideas.unshift({t:txt,a,d:T0});where='💡 Ideen'}}
 else{const o=D.todos.find(x=>!x.done&&capN(x.t)==k);if(o){if(!o.d&&dt)o.d=dt;where='✅ To-dos (stand schon drin)'}else{D.todos.push(withG({id:D.next++,t:txt,a,p:+r.prio||2,d:dt,done:false}));where='✅ To-dos'}}
 return{where,a,dt}}
async function quick(){const t=$('qi').value.trim();if(!t)return;$('qb').disabled=true;
 const {where,a,dt}=capture(t,capArea);
 capArea=null;render();$('qh').textContent=`Eingetragen in ${where} · ${AR(a).i} ${AR(a).n}${dt?' · '+fd(dt):''}`;save()}

/* ---------- Programme (0.46, 06.12.2026): Unterprogramme im Life OS. Das erste: Kanal-Zentrale ----------
   Inhalte (Kanäle, Videos, Ideen, Zahlen, Claudes Rückmeldungen) stehen im Vault in „Life OS/Kanal-Zentrale/kz.json“.
   Die schreibt nur Claude, die App liest sie beim Abgleich (LOS.kz). Videos und Bilder liegen als Dateien daneben.
   Die App schreibt nur Kevins Klicks: life-os.json → kz.stand[id]. Im App-Code stehen keine Kanal-Namen. */
const KZ=()=>(LOS.kz&&LOS.kz())||{};
const kzKev=id=>((D.kz||{}).stand||{})[id]||(KZ().stand0||{})[id]||{};   // Kevins letzter Klick (stand0 = aus der alten App übernommen)
/* Gültiger Stand = Kevins Klick + Claudes Antwort darauf. Tatsachen (gepostet, gedreht) zählen immer;
   alles andere von Claude gilt nur, solange Kevin danach nichts Neues geklickt hat (zu = Zeitstempel seines Klicks). */
function kzSt(id){const K=kzKev(id),C=(KZ().claude||{})[id];if(!C)return K;
 const z=C.status=='gepostet'||C.status=='fertig'||(C.zu||'')==(K.am||'')?Object.assign({},K,C):K;
 /* 0.55 (09.12.2026): Eingeplant + Postzeit seit 20 Min vorbei = hochgeladen. Metricool postet von selbst,
    dafür muss kein Claude-Lauf mehr kommen (vorher blieb das Video in „Warte auf Upload“ hängen). */
 if(z.status=='eingeplant'){const t=new Date(z.zeit);if(!isNaN(t)&&Date.now()>t.getTime()+20*60000)return Object.assign({},z,{status:'gepostet',gepostet_am:z.gepostet_am||z.zeit,auto:true})}
 return z}
const KZP={entwurf:'wartet auf dich',aendern:'Änderung gewünscht',zugesagt:'wartet auf Upload',eingeplant:'wartet auf Upload',gepostet:'hochgeladen'};
const KZI={vorschlag:'Vorschlag',wartet:'wartet auf Start',start:'Start gedrückt',laeuft:'Claude nimmt auf',fertig:'gedreht',spaeter:'zurückgestellt'};
const KZSTU=[['vorschlaege','Vorschläge'],['aufnahme','Warte auf Aufnahme'],['freigabe','Freigabe'],['upload','Warte auf Upload'],['fertig','Hochgeladen']];
const KZKURZ={instagram:'IG',tiktok:'TT',threads:'TH',youtube:'YT'};
const KZM={follower:'Follower',aufrufe:'Aufrufe',likes:'Likes',kommentare:'Kommentare',geteilt:'Geteilt',gespeichert:'Gespeichert',reichweite:'Reichweite',videos:'Videos'};
const kzPst=p=>{const s=kzSt(p.id).status;return KZP[s]?s:'entwurf'},kzIst=i=>{const s=kzSt(i.id).status;return KZI[s]?s:'vorschlag'};
const kzStufe=p=>{const s=kzPst(p);return s=='gepostet'?'fertig':(s=='zugesagt'||s=='eingeplant')?'upload':'freigabe'};
const kzText=p=>{const c=kzSt(p.id).caption;return typeof c=='string'&&c?c:(p.caption||'')};
const kzOk=u=>typeof u=='string'&&u.indexOf('https://')==0;
const kzDat=x=>{const d=new Date(x);return !x||isNaN(d)?null:d};
const kzZeit=x=>{const d=kzDat(x);return d?WD[d.getDay()]+' '+pad(d.getDate())+'.'+pad(d.getMonth()+1)+'.'+d.getFullYear()+', '+pad(d.getHours())+':'+pad(d.getMinutes())+' Uhr':(x?esc(String(x)):'')};
const kzKurzZ=x=>{const d=kzDat(x);return d?WD[d.getDay()]+' '+pad(d.getDate())+'.'+pad(d.getMonth()+1)+'., '+pad(d.getHours())+':'+pad(d.getMinutes()):''};
const kzIso=d=>iso(d)+'T'+pad(d.getHours())+':'+pad(d.getMinutes());
const kzDatei=n=>/^[a-z0-9_.-]+\.(jpg|png|webp|mp4|webm)$/i.test(n||'');
let kzK=null,kzPend=false,kzTm;const kzT={},kzO={},kzN={},kzU={};   // kzT: Getipptes · kzO: aufgeklappt · kzN: Video-Kästen · kzU: geladene Bilder
function kzCtx(){const k=KZ(),KA=k.kanaele||[];if(!KA.some(x=>x.id==kzK))kzK=KA.length?KA[0].id:null;
 const kanal=KA.find(x=>x.id==kzK)||null,posts=(k.posts||[]).filter(p=>p.kanal==kzK),ideen=(k.ideen||[]).filter(i=>i.kanal==kzK),n={vorschlaege:0,aufnahme:0,freigabe:0,upload:0,fertig:0};
 posts.forEach(p=>n[kzStufe(p)]++);ideen.forEach(i=>{const s=kzIst(i);if(s=='vorschlag')n.vorschlaege++;else if(s=='wartet'||s=='start'||s=='laeuft')n.aufnahme++});
 const netze=(kanal&&kanal.netze)||[];let pg=route[1]||'';const nz=pg.indexOf('netz-')==0?netze.find(x=>'netz-'+x.id==pg):null;
 if(!KZSTU.some(x=>x[0]==pg)&&pg!='kanaele'&&pg!='stats'&&!nz)pg=n.freigabe?'freigabe':n.aufnahme?'aufnahme':n.upload?'upload':'vorschlaege';
 return{KA,kanal,posts,ideen,n,netze,pg,nz}}
function kzOffen(){try{return (KZ().posts||[]).filter(p=>kzStufe(p)=='freigabe').length}catch(e){return 0}}
function kzItems(c){const L=[['Upload-Zentrale']];
 KZSTU.forEach((x,i)=>L.push([x[0],String(i+1),x[1],`<em>${c.n[x[0]]}</em>`]));
 L.push(['Kanäle']);L.push(['kanaele','KA','Alle Kanäle',`<em>${c.netze.filter(x=>x.verbunden).length}</em>`]);
 c.netze.forEach(z=>L.push(['netz-'+z.id,KZKURZ[z.id]||esc(String(z.name||'').slice(0,2).toUpperCase()),esc(z.name),`<span class="dot${z.verbunden?' an':''}"></span>`]));
 L.push(['stats','ST','Statistiken','']);return L}
const kzNav=c=>kzItems(c).map(x=>x.length==1?`<b>${x[0]}</b>`:`<a href="#programme/kz/${esc(x[0])}" class="${c.pg==x[0]?'on':''}"><i>${x[1]}</i><span>${x[2]}</span>${x[3]}</a>`).join('');
function prSide(){try{return prSideL()}catch(e){return ''}}
function prSideL(){const kz=route[0]=='kz';return `<div class="ssub"><a href="#programme/kz" class="${kz?'on':''}"><i>▸</i><span>Kanal-Zentrale</span></a>${kz&&(KZ().kanaele||[]).length?kzNav(kzCtx()):''}</div>`}
function prPage(){try{return prPageL()}catch(e){return PAGE.programme}}
function prPageL(){if(route[0]!='kz')return PAGE.programme;const c=kzCtx(),s=KZSTU.find(x=>x[0]==c.pg);
 return['Kanal-Zentrale',s?'Upload-Zentrale · '+s[1]:c.nz?'Kanäle · '+esc(c.nz.name):c.pg=='stats'?'Statistiken':'Alle Kanäle']}
function kzSet(id,ch,leise){const k=D.kz=D.kz||{};k.stand=k.stand||{};k.stand[id]=Object.assign({},kzKev(id),ch,{am:new Date().toISOString()});if(!leise)render();save()}
function kzSag(t){msg(t);clearTimeout(kzTm);kzTm=setTimeout(()=>msg(''),3200)}
/* Solange Kevin tippt oder ein Video läuft, zeichnet der Abgleich nicht dazwischen neu */
function kzBusy(){const a=document.activeElement,v=$('v');if(!v)return false;if(a&&v.contains(a)&&/^(TEXTAREA|INPUT)$/.test(a.tagName))return true;return [...v.querySelectorAll('video')].some(x=>!x.paused&&!x.ended)}
function kzNach(){setTimeout(()=>{if(kzPend&&view=='programme'&&!kzBusy()&&!$('ov').classList.contains('on')){kzPend=false;applyTheme();render()}},400)}
document.addEventListener('focusout',e=>{if(kzPend&&$('v')&&$('v').contains(e.target))kzNach()});

function vProg(){kzPend=false;try{vProgL()}catch(e){console.warn('Programme',e);$('v').innerHTML='<div class="card"><div class="empty">Die Kanal-Zentrale kann ihre Daten gerade nicht lesen. Sag Claude kurz Bescheid.</div></div>'}}
function vProgL(){if(route[0]=='kz')return vKz();
 const c=kzCtx(),hat=(KZ().kanaele||[]).length,an=c.netze.filter(x=>x.verbunden).length;
 const lage=!hat?'Noch keine Daten – sie kommen mit dem nächsten Abgleich aus dem Vault.':(c.n.freigabe?`<b style="color:var(--tx)">${c.n.freigabe==1?'1 Video wartet':c.n.freigabe+' Videos warten'} auf deine Freigabe</b>`:c.n.aufnahme?'Die Aufnahme wartet auf dich':c.n.upload?(c.n.upload==1?'1 Video ist':c.n.upload+' Videos sind')+' eingeplant':'Gerade nichts zu tun')+` · ${an} ${an==1?'Kanal':'Kanäle'} verbunden`;
 $('v').innerHTML=`<div class="kzgrid"><a class="card kzk" href="#programme/kz"><div class="kzkopf"><span class="kzav">${IC.programme}</span><div><strong>Kanal-Zentrale</strong><span>Videos freigeben, Kanäle und Zahlen</span></div></div><p class="sub">${lage}</p><span class="btn g s">Öffnen ›</span></a>
 <div class="card kzk aus"><div class="kzkopf"><span class="kzav">+</span><div><strong>Nächstes Programm</strong><span>Sag Claude, was du brauchst – es kommt hier dazu.</span></div></div></div></div>`}
function vKz(){const c=kzCtx();
 if(!c.kanal){$('v').innerHTML=`<div class="kzbar"><a class="btn g s" href="#programme">‹ Programme</a></div><div class="card"><div class="empty">Die Kanal-Zentrale hat noch keine Daten. Sie kommen automatisch mit dem nächsten Abgleich aus dem Vault.</div></div>`;return}
 const cur=kzItems(c).find(x=>x[0]==c.pg);
 let h=`<div class="kzbar"><a class="btn g s" href="#programme">‹</a><button class="btn g s" id="kzmb" type="button"><span>☰ ${cur?cur[2]:''}</span><span>Menü ▾</span></button></div>`;
 if(c.KA.length>1)h+=`<div class="ftabs">${c.KA.map(x=>`<button data-kzk="${esc(x.id)}" class="${x.id==kzK?'on':''}">${esc(x.name)}</button>`).join('')}</div>`;
 h+=c.nz?kzNetz(c):({vorschlaege:kzVor,aufnahme:kzAuf,freigabe:kzVid,upload:kzVid,fertig:kzVid,kanaele:kzKan,stats:kzStats})[c.pg](c);
 $('v').innerHTML=h;kzWire(c)}

/* Upload-Zeit automatisch: Rhythmus des Kanals, stärkste Stunde */
function kzAuto(kanal,posts){const ab=(kanal&&kanal.abstand_tage)||2,uhr=((kanal&&kanal.uhr)||'10:00').split(':');
 const slot=d=>{const x=new Date(d);x.setHours(+uhr[0]||0,+uhr[1]||0,0,0);return x},wt=d=>{const x=new Date(d);while(kanal&&kanal.nur_werktags&&(x.getDay()==0||x.getDay()==6))x.setDate(x.getDate()+1);return x};
 const jetzt=new Date();let basis=slot(jetzt),frei=null;if(basis-jetzt<15*60000)basis.setDate(basis.getDate()+1);   // basis: nächster Platz im Rhythmus · frei: frühestens nach dem zuletzt Geplanten
 posts.forEach(p=>{const s=kzPst(p),z=kzSt(p.id),t=kzDat(s=='gepostet'?(z.gepostet_am||z.zeit):z.zeit);if(s=='entwurf'||s=='aendern'||!t)return;const f=slot(t);f.setDate(f.getDate()+ab);if(!frei||f>frei)frei=f});
 if(frei&&frei>basis)basis=frei;
 const aus={};
 posts.forEach(p=>{const s=kzPst(p);if(s!='entwurf'&&s!='aendern')return;const w=kzDat(p.vorschlag),ok=!!w&&w-jetzt>5*60000&&(!frei||w>=frei),t=ok?w:wt(basis);aus[p.id]={zeit:kzIso(t),wunsch:ok};frei=slot(t);frei.setDate(frei.getDate()+ab);if(frei>basis)basis=frei});
 return aus}
/* Stand eines Videos auf einem einzelnen Kanal */
function kzNS(nz,p){const s=kzPst(p),z=kzSt(p.id),e=(z.netze&&z.netze[nz.id])||{};
 if(!nz.verbunden)return{k:'aus',t:'kommt, sobald der Kanal verbunden ist',kurz:'–',c:'mu'};
 if(e.fehler)return{k:'fehler',t:'hat nicht geklappt: '+e.fehler,kurz:'Fehler',c:'err'};
 if(kzOk(e.link)||e.online)return{k:'online',t:'online'+(e.am||z.gepostet_am?' seit '+kzKurzZ(e.am||z.gepostet_am):''),kurz:'online',c:'ok',link:e.link};
 if(s=='gepostet')return{k:'online',t:'hochgeladen'+(z.gepostet_am?' '+kzKurzZ(z.gepostet_am):''),kurz:'online',c:'ok'};
 if(s=='eingeplant')return{k:'plan',t:'eingeplant: '+kzKurzZ(z.zeit),kurz:kzKurzZ(z.zeit)};
 if(s=='zugesagt')return{k:'zugesagt',t:'freigegeben, wird eingeplant',kurz:'wird eingeplant'};
 return{k:'frei',t:'wartet auf deine Freigabe',kurz:'Freigabe offen',c:'mu'}}

/* Videos: Freigabe → Warte auf Upload → Hochgeladen */
function kzVid(c){const auto=kzAuto(c.kanal,c.posts),L=c.posts.filter(p=>kzStufe(p)==c.pg);
 const LEER={freigabe:'Gerade wartet kein fertiges Video auf deine Freigabe.',upload:'Nichts in der Warteschlange. Gib unter Freigabe ein Video mit „Zu dieser Zeit posten“ frei.',fertig:'Noch nichts hochgeladen.'};
 if(!L.length)return `<div class="card"><div class="empty">${LEER[c.pg]}</div></div>`;
 return (c.pg=='freigabe'?`<p class="sub kzhint">Tipp auf ein Video: ansehen, Text prüfen, Zeit bestätigen. Gepostet wird nur, was du mit „Zu dieser Zeit posten“ freigibst.</p>`:'')+L.map(p=>kzPost(c,p,auto)).join('')}
function kzPost(c,p,auto){const s=kzPst(p),z=kzSt(p.id),id=esc(p.id),a=auto[p.id]||{zeit:p.vorschlag||''};
 const meta=s=='gepostet'?kzKurzZ(z.gepostet_am):(s=='zugesagt'||s=='eingeplant')?kzKurzZ(z.zeit):kzKurzZ(a.zeit);
 return `<details class="card kzd" data-kzd="${id}" ${kzO[p.id]?'open':''}><summary><h3>${esc(p.titel)}</h3><small>${meta}</small><span class="chip kz-${s}">${KZP[s]}</span></summary>
 <div class="kzin kzpost"><div data-kzf="${id}"></div><div class="kzblock">${kzBlock(c,p,s,z,a)}</div></div></details>`}
/* 0.56 (09.12.2026): Metricool-Knöpfe. Ohne Metricool-API (nur im Bezahl-Abo) schaltet Kevin dort selbst um:
   die App öffnet jeden Post direkt im Metricool-Planer. blogId und uuids stehen nur im privaten kz.json. */
function kzMcL(p){const b=(KZ().metricool||{}).blogId,m=p.metricool||{};if(!b)return '';
 const N={instagram:'Instagram',tiktok:'TikTok',threads:'Threads',youtube:'YouTube'};
 return Object.keys(m).filter(n=>m[n]).map(n=>`<a class="btn g s" href="https://app.metricool.com/planner/calendar?blogId=${encodeURIComponent(b)}&openWithPostUuid=${encodeURIComponent(m[n])}" target="_blank" rel="noopener">${esc(N[n]||n)} ↗</a>`).join('')}
function kzMc(p,s,z){const L=kzMcL(p);if(!L)return '';const id=esc(p.id);
 if(s=='zugesagt')return `<div class="kzfest warn"><strong>Noch 1 Schritt: in Metricool einplanen</strong><span>Öffne jeden Post, stell die Zeit auf ${kzZeit(z.zeit)}, schalte „Entwurf“ aus und tippe auf Planen. Hast du den Text hier geändert: vorher „Text kopieren“ und dort einfügen.</span></div>
  <div class="kzrow">${L}</div><div class="kzrow"><button class="btn w" type="button" data-kzmcok="${id}">Ist in Metricool eingeplant ✓</button></div>`;
 return `<div class="kzteil"><div class="kzlab">In Metricool öffnen</div><div class="kzrow">${L}</div><p class="sub">Zurücknehmen: dort jeden Post auf „Entwurf“ stellen, dann hier „Doch nicht“ tippen.</p></div>`}
function kzBlock(c,p,s,z,a){const id=esc(p.id),k=c.kanal||{},cap=`<p class="kzcap">${esc(kzText(p))}</p>`,kopie=`<button class="btn g s" type="button" data-kzcp="${id}">Text kopieren</button>`;
 if(s=='gepostet'){const li=c.netze.map(nz=>{const r=kzNS(nz,p);return kzOk(r.link)?`<a href="${esc(r.link)}" target="_blank" rel="noopener">${esc(nz.name)} ansehen</a>`:''}).filter(Boolean).join(' · ');
  return `<div class="kzfest"><strong>Hochgeladen${z.gepostet_am?': '+kzZeit(z.gepostet_am):''}</strong>${li?`<span>${li}</span>`:'<span>Wo es überall online ist, siehst du unter „Alle Kanäle“.</span>'}</div><div class="kzrow"><span class="kzlab">Beschreibung</span>${kopie}</div>${cap}`}
 if(s=='zugesagt'||s=='eingeplant')return `<div class="kzfest"><strong>Wird gepostet: ${kzZeit(z.zeit)}</strong><span>${!k.upload_bereit?'Die Upload-Automatik ist für diesen Kanal noch nicht eingerichtet. Bis dahin postest du selbst: Video laden, Text hier kopieren.':s=='eingeplant'?'Ist eingeplant und geht automatisch raus'+(k.plattform?' ('+esc(k.plattform)+')':'')+'. Dein PC muss dafür nicht an sein.':kzMcL(p)?'Freigabe gespeichert.':'Freigabe gespeichert. Claude plant das Video beim nächsten Abgleich ein. Eilig? Schreib Claude im Chat kurz „Freigabe“.'}</span></div>
  ${k.upload_bereit?kzMc(p,s,z):''}
  ${z.fehler?`<div class="kzfest warn"><strong>Upload hat nicht geklappt</strong><span>${esc(z.fehler)}</span></div>`:''}
  <div class="kzrow"><span class="kzlab">Beschreibung</span>${kopie}</div>${cap}
  <div class="kzrow"><button class="btn g s" type="button" data-kzback="${id}">Doch nicht: zurück zur Freigabe</button></div>
  ${s=='eingeplant'&&!kzMcL(p)?'<p class="sub">Nimmst du die Freigabe zurück, holt Claude das Video beim nächsten Abgleich wieder aus dem Plan. Wird es bis zur Upload-Zeit knapp, schreib Claude kurz im Chat.</p>':''}`;
 const t0=kzText(p),d=kzT[p.id]||(kzT[p.id]={wahl:'vorschlag',zeit:'',notiz:'',caption:t0,von:t0});if(d.caption===d.von&&d.von!==t0)d.caption=d.von=t0;
 return `${s=='aendern'?`<div class="kzfest warn"><strong>Änderung gewünscht</strong><span>${esc(z.notiz||'')}</span><span>Claude sieht das beim nächsten Abgleich. Eilig? Schreib im Chat kurz „Änderung“.</span></div>`:''}
  <div class="kzteil"><label class="kzlab" for="kzc-${id}">Beschreibung (kannst du ändern)</label><textarea id="kzc-${id}" class="kzlang" maxlength="2200" data-kzc="${id}">${esc(d.caption)}</textarea>
   <div class="kzrow"><button class="btn g s" type="button" data-kzsv="${id}">Text speichern</button>${kopie}<small class="sub" data-kzn="${id}">${d.caption.length} / 2200</small></div></div>
  <div class="kzteil"><div class="kzlab">Upload-Zeit</div><div class="kzzeit">${kzZeit(a.zeit)}</div>
   <p class="sub">${a.wunsch&&p.grund?esc(p.grund):`Automatisch gewählt: nächster freier Platz im Rhythmus des Kanals (alle ${+k.abstand_tage||2} Tage, ${k.nur_werktags?'werktags ':''}${esc(k.uhr||'10:00')} Uhr, die stärkste Stunde).`}</p>
   <div class="kzwahl"><label><input type="radio" name="kzw-${id}" data-kzw="${id}" value="vorschlag" ${d.wahl=='vorschlag'?'checked':''}>Diese Zeit nehmen</label>
    <label><input type="radio" name="kzw-${id}" data-kzw="${id}" value="eigen" ${d.wahl=='eigen'?'checked':''}>Eigene Zeit<input type="datetime-local" data-kzdt="${id}" value="${esc(d.zeit||a.zeit)}" aria-label="Eigene Upload-Zeit"></label></div>
   <div class="kzrow"><button class="btn w" type="button" data-kzja="${id}" data-z="${esc(a.zeit)}">Zu dieser Zeit posten</button></div></div>
  <div class="kzteil"><label class="kzlab" for="kzn-${id}">Etwas ist komisch oder soll anders? Schreib es Claude</label><textarea id="kzn-${id}" data-kznt="${id}" maxlength="1000" placeholder="z. B. Bei Sekunde 20 steht der falsche Wert. Der Bass ist zu laut. Text unten zu klein.">${esc(d.notiz)}</textarea>
   <div class="kzrow"><button class="btn g" type="button" data-kznein="${id}">Änderung an Claude schicken</button></div></div>
  <p class="kzmsg" data-kzm="${id}"></p>`}
/* Video-Kasten: bleibt beim Neuzeichnen stehen. Das Video wird erst auf Tipp aus dem Vault geladen. */
function kzFilm(p){const key=p.id+'|'+p.video+'|'+p.poster;if(kzN[key])return kzN[key];
 const box=document.createElement('div');box.className='kzfilm';box.innerHTML='<div class="kzph"><button class="btn g s" type="button">▶ Video laden</button><small></small></div>';
 const ph=box.firstChild,b=ph.querySelector('button'),sm=ph.querySelector('small'),info=(p.laenge_s?p.laenge_s+' s':'')+(p.cover?' · '+p.cover:'');sm.textContent=info;
 if(kzDatei(p.poster))LOS.kzFile(p.poster).then(u=>{ph.style.backgroundImage='linear-gradient(rgba(0,0,0,.35),rgba(0,0,0,.35)),url("'+u+'")'}).catch(()=>{});
 b.onclick=async()=>{if(!kzDatei(p.video)){sm.textContent='Für dieses Video liegt noch keine Datei im Vault.';return}
  b.disabled=true;b.textContent='Lädt … (kann kurz dauern)';
  try{const u=await LOS.kzFile(p.video),v=document.createElement('video');v.controls=true;v.playsInline=true;v.setAttribute('playsinline','');v.src=u;v.setAttribute('aria-label','Video '+(p.titel||''));
   v.addEventListener('pause',kzNach);v.addEventListener('ended',kzNach);ph.replaceWith(v);const s2=document.createElement('small');s2.textContent=info;box.appendChild(s2);v.play().catch(()=>{})}
  catch(e){b.disabled=false;b.textContent='▶ Video laden';sm.textContent=e&&e.auth?'Erst oben rechts mit Google verbinden, dann noch mal tippen.':navigator.onLine?'Video nicht gefunden – sag Claude Bescheid.':'Offline: das Video braucht Internet.'}};
 return kzN[key]=box}

/* Vorschläge und Warte auf Aufnahme */
const kzBrauche=i=>`<dl class="kzdl">${[['Ableton',i.ableton],['Plugins',i.plugins],['Samples',i.samples],['Von dir',i.von_dir],['Dauer',i.dauer]].filter(x=>x[1]).map(x=>`<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl>`;
function kzVor(c){const L=c.ideen.filter(i=>{const s=kzIst(i);return s=='vorschlag'||s=='spaeter'}).sort((a,b)=>(kzIst(a)=='spaeter')-(kzIst(b)=='spaeter')||(a.reihenfolge||99)-(b.reihenfolge||99));
 if(!L.length)return `<div class="card"><div class="empty">Gerade keine offenen Vorschläge. Sag Claude, wenn du neue willst.</div></div>`;
 return `<p class="sub kzhint">Tipp auf ein Video, um das Briefing aufzuklappen. „Machen“ schiebt es zu „Warte auf Aufnahme“.</p>`+L.map(i=>{const s=kzIst(i),id=esc(i.id),tip=i.tipp&&s=='vorschlag',dk=i.id+':v';
  return `<details class="card kzd${s=='spaeter'?' dim':''}" data-kzd="${esc(dk)}" ${kzO[dk]?'open':''}><summary><h3>${esc(i.titel)}</h3><span class="chip kz-${tip?'tipp':s}">${tip?'Empfehlung':KZI[s]}</span></summary><div class="kzin">
   ${tip?`<p class="kztip">${esc(i.tipp)}</p>`:''}${i.hook?`<p class="kzhook">„${esc(i.hook)}“</p>`:''}${i.kurz?`<p>${esc(i.kurz)}</p>`:''}
   ${(i.inhalt||[]).length?`<div class="kzlab">Im Video</div><ul class="kzul">${i.inhalt.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}
   <div class="kzlab">Das brauche ich</div>${kzBrauche(i)}${i.quelle?`<p class="sub">Werte als Mitte aus: ${esc(i.quelle)}</p>`:''}
   <div class="kzrow">${s=='vorschlag'?`<button class="btn w" type="button" data-kzi="${id}|wartet">Machen</button><button class="btn g" type="button" data-kzi="${id}|spaeter">Nicht jetzt</button>`:`<button class="btn g s" type="button" data-kzi="${id}|vorschlag">Doch wieder vorschlagen</button>`}</div></div></details>`}).join('')}
function kzAuf(c){const O={laeuft:0,start:1,wartet:2},L=c.ideen.filter(i=>O[kzIst(i)]!=null).sort((a,b)=>O[kzIst(a)]-O[kzIst(b)]||(a.reihenfolge||99)-(b.reihenfolge||99));
 if(!L.length)return `<div class="card"><div class="empty">Noch nichts auf Warte. Such dir unter Vorschläge ein Video aus.</div></div>`;
 return `<p class="sub kzhint">Hier wartet, was gedreht werden soll. Drück Start, sobald du am PC bist und Claude aufnehmen kann. Danach landet das Video unter Freigabe.</p>`+L.map(i=>{const s=kzIst(i),z=kzSt(i.id),id=esc(i.id),dk=i.id+':a',auf=kzO[dk]!=null?kzO[dk]:s!='wartet';
  return `<details class="card kzd" data-kzd="${esc(dk)}" ${auf?'open':''}><summary><h3>${esc(i.titel)}</h3><span class="chip kz-${s}">${KZI[s]}</span></summary><div class="kzin">${i.kurz?`<p>${esc(i.kurz)}</p>`:''}
   ${s=='wartet'?`<div class="kzlab">Bevor du Start drückst</div><ul class="kzul">${[i.ableton?'Ableton: '+i.ableton:'','Nichts über das Plugin-Fenster schieben, Ableton nicht auf ASIO',i.dauer||'',i.von_dir&&i.von_dir!='nichts'?'Von dir: '+i.von_dir:''].filter(Boolean).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>${kzBrauche(i)}
    <div class="kzrow"><button class="btn kzgo" type="button" data-kzi="${id}|start">Start: ich bin am PC</button><button class="btn g s" type="button" data-kzi="${id}|vorschlag">Zurück zu den Vorschlägen</button></div>`
   :s=='start'?`<div class="kzfest"><strong>Start gedrückt${z.start_am?': '+kzZeit(z.start_am):''}</strong><span>Schreib Claude im Chat kurz „Start“. Für die Aufnahme muss Claude live an deinem PC sein, das geht nicht über den Abgleich.</span></div><div class="kzrow"><button class="btn g s" type="button" data-kzi="${id}|wartet">Doch noch nicht</button></div>`
   :`<div class="kzfest"><strong>Claude nimmt gerade auf</strong><span>${esc(z.info||'Bitte den PC so lange nicht anfassen.')}</span></div>`}</div></details>`}).join('')}

/* Kanäle: alle zusammen, jeder einzeln, Zahlen */
const kzBild=(k,nz)=>nz.verbunden&&kzDatei(k.bild)?`<img data-kzimg="${esc(k.bild)}" ${kzU[k.bild]?`src="${kzU[k.bild]}"`:'hidden'} alt="">`:'';
function kzKan(c){if(!c.netze.length)return `<div class="card"><div class="empty">Hier sind noch keine Kanäle eingetragen.</div></div>`;
 let h=`<p class="sub kzhint">Jedes Video geht mit demselben Text auf alle verbundenen Kanäle. Tipp auf einen Kanal für die Einzelansicht.</p><div class="kzgrid">`+c.netze.map(nz=>{const n={plan:0,online:0};c.posts.forEach(p=>{const r=kzNS(nz,p);if(n[r.k]!=null)n[r.k]++});const of=(nz.offen||[]).length;
  return `<a class="card kzk" href="#programme/kz/netz-${esc(nz.id)}"><div class="kzkopf">${kzBild(c.kanal,nz)}<div><strong>${esc(nz.name)}</strong><span>${esc(nz.handle||'noch kein Kanal')}</span></div></div>
   <div class="kzrow"><span class="chip kz-${nz.verbunden?'an':'fehlt'}">${nz.verbunden?'verbunden':'fehlt noch'}</span><small class="sub">${n.plan} eingeplant · ${n.online} online</small></div>${of?`<span class="kztip">${of==1?'1 Punkt offen':of+' Punkte offen'}</span>`:''}</a>`}).join('')+`</div>`;
 h+=`<div class="card mt"><h2><span>Zeitplan: was geht wann wohin</span></h2>${c.posts.length?`<div class="kzwrap"><table class="kztab"><tr><th>Video</th>${c.netze.map(z=>`<th>${esc(z.name)}</th>`).join('')}</tr>${c.posts.map(p=>`<tr><td>${esc(p.titel)}</td>${c.netze.map(z=>{const r=kzNS(z,p);return `<td class="${r.c||''}">${esc(r.kurz)}</td>`}).join('')}</tr>`).join('')}</table></div>`:'<div class="empty">Noch keine Videos.</div>'}</div>`;
 return h}
function kzNetz(c){const nz=c.nz;
 return `<div class="card"><div class="kzkopf">${kzBild(c.kanal,nz)}<div><strong>${esc(nz.handle||nz.name)} <span class="chip kz-${nz.verbunden?'an':'fehlt'}">${nz.verbunden?'verbunden':'fehlt noch'}</span></strong><span>${esc(nz.profil||'')}</span></div>${kzOk(nz.link)?`<a class="btn g s" href="${esc(nz.link)}" target="_blank" rel="noopener">Kanal öffnen</a>`:''}</div>
  ${(nz.offen||[]).length?`<div class="kzlab mt">Noch offen</div><ul class="kzul">${nz.offen.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}
  <div class="kzlab mt">Videos auf ${esc(nz.name)}${nz.format?' ('+esc(nz.format)+')':''}</div>
  ${c.posts.map(p=>{const r=kzNS(nz,p);return `<div class="kzv"><b>${esc(p.titel)}</b><span class="${r.c||''}">${esc(r.t)}</span>${kzOk(r.link)?`<a href="${esc(r.link)}" target="_blank" rel="noopener">ansehen</a>`:''}</div>`}).join('')||'<div class="empty">Noch keine Videos.</div>'}</div>
  <div class="kzrow mt"><a class="btn g s" href="#programme/kz/kanaele">← Alle Kanäle</a></div>`}
function kzStats(c){const S=(KZ().stats||{})[c.kanal.id]||{},N=S.netze||{},V=S.videos||{},num=v=>typeof v=='number'?v.toLocaleString('de-DE'):esc(v);
 const mit=c.netze.filter(z=>N[z.id]&&Object.keys(N[z.id]).length);
 if(!mit.length)return `<div class="card"><div class="empty">Noch keine Zahlen. Claude trägt sie nachts automatisch ein, sobald die ersten Videos online sind: Aufrufe, Likes und Follower je Kanal.</div></div>`;
 let h=`<p class="sub kzhint">Stand: ${kzZeit(S.am)} · kommt jede Nacht neu.</p><div class="kzgrid">`+mit.map(z=>`<div class="card"><h2><span>${esc(z.name)}</span></h2><div class="row3">${Object.entries(N[z.id]).filter(x=>typeof x[1]=='number'||typeof x[1]=='string').map(x=>`<div>${esc(KZM[x[0]]||x[0])}<b>${num(x[1])}</b></div>`).join('')}</div></div>`).join('')+`</div>`;
 const PV=c.posts.filter(p=>V[p.id]);
 if(PV.length)h+=`<div class="card mt"><h2><span>Aufrufe je Video</span></h2><div class="kzwrap"><table class="kztab"><tr><th>Video</th>${c.netze.map(z=>`<th>${esc(z.name)}</th>`).join('')}</tr>${PV.map(p=>`<tr><td>${esc(p.titel)}</td>${c.netze.map(z=>{const e=V[p.id][z.id];return `<td>${e&&e.aufrufe!=null?num(e.aufrufe)+(e.likes!=null?` <small class="mu">· ${num(e.likes)} ♥</small>`:''):'–'}</td>`}).join('')}</tr>`).join('')}</table></div></div>`;
 if(S.hinweis)h+=`<p class="sub kzhint">${esc(S.hinweis)}</p>`;
 return h}

/* Klicks anbinden (nach jedem Zeichnen) */
function kzWire(c){const Q=(s,f)=>document.querySelectorAll('#v '+s).forEach(f),P=id=>c.posts.find(p=>p.id==id),one=(a,id)=>document.querySelector('#v ['+a+'="'+CSS.escape(id)+'"]');
 const say=(id,t)=>{const m=one('data-kzm',id);if(m)m.textContent=t};
 Q('[data-kzk]',b=>b.onclick=()=>{kzK=b.dataset.kzk;render()});
 if($('kzmb'))$('kzmb').onclick=()=>{sheet(`<div class="row"><b style="font-size:calc(18px*var(--fs,1))">Kanal-Zentrale</b><button class="x" id="kzx">✕</button></div><div class="kzmenu">${kzNav(c)}</div>`);$('kzx').onclick=close;document.querySelectorAll('#sh .kzmenu a').forEach(a=>a.onclick=close)};
 Q('details[data-kzd]',d=>{const id=d.dataset.kzd,f=()=>{const h=d.querySelector('[data-kzf]'),p=P(id);if(d.open&&h&&p&&!h.firstChild)h.appendChild(kzFilm(p))};f();d.addEventListener('toggle',()=>{kzO[id]=d.open;f()})});
 Q('[data-kzc]',t=>t.oninput=()=>{const id=t.dataset.kzc;kzT[id].caption=t.value;const n=one('data-kzn',id),b=one('data-kzsv',id);if(n)n.textContent=t.value.length+' / 2200';if(b)b.textContent='Text speichern'});
 Q('[data-kznt]',t=>t.oninput=()=>{kzT[t.dataset.kznt].notiz=t.value});
 Q('[data-kzw]',r=>r.onchange=()=>{const id=r.dataset.kzw,d=kzT[id];d.wahl=r.value;if(r.value=='eigen'){const dt=one('data-kzdt',id);d.zeit=dt?dt.value:''}});
 Q('[data-kzdt]',t=>t.oninput=()=>{const id=t.dataset.kzdt,d=kzT[id];d.zeit=t.value;d.wahl='eigen';Q('[data-kzw]',r=>{if(r.dataset.kzw==id)r.checked=r.value=='eigen'})});
 Q('[data-kzsv]',b=>b.onclick=()=>{const id=b.dataset.kzsv,p=P(id),s=p?kzPst(p):'entwurf',t=kzT[id].caption.trim();kzT[id].caption=kzT[id].von=t;kzSet(id,{status:s=='eingeplant'?'zugesagt':s,caption:p&&t==(p.caption||'')?'':t},true);b.textContent='Gespeichert ✓'});
 Q('[data-kzcp]',b=>b.onclick=async()=>{const id=b.dataset.kzcp,p=P(id),t=one('data-kzc',id)?kzT[id].caption:kzText(p);let ok=true;try{await navigator.clipboard.writeText(t)}catch(e){ok=false}b.textContent=ok?'Kopiert ✓':'Bitte von Hand markieren';setTimeout(()=>{b.textContent='Text kopieren'},1800)});
 Q('[data-kzja]',b=>b.onclick=()=>{const id=b.dataset.kzja,d=kzT[id],zeit=d.wahl=='eigen'?d.zeit:b.dataset.z,t=kzDat(zeit);
  if(!t)return say(id,'Bitte eine eigene Zeit eintragen oder die vorgeschlagene nehmen.');
  if(t<Date.now())return say(id,'Die Zeit liegt in der Vergangenheit. Bitte eine spätere wählen.');
  const cap=d.caption.trim(),p0=P(id);delete kzT[id];kzSet(id,{status:'zugesagt',zeit,caption:p0&&cap==(p0.caption||'')?'':cap,notiz:'',fehler:''});kzSag('Freigegeben – steht jetzt unter „Warte auf Upload“')});
 Q('[data-kznein]',b=>b.onclick=()=>{const id=b.dataset.kznein,d=kzT[id],n=d.notiz.trim();if(!n){say(id,'Schreib kurz rein, was anders soll.');const f=one('data-kznt',id);if(f)f.focus();return}
  d.notiz='';kzSet(id,{status:'aendern',zeit:'',notiz:n});kzSag('Änderung gespeichert – Claude sieht sie beim nächsten Abgleich')});
 Q('[data-kzmcok]',b=>b.onclick=()=>{const id=b.dataset.kzmcok;kzSet(id,{status:'eingeplant',zeit:kzSt(id).zeit,fehler:''});kzSag('Eingeplant – rutscht nach der Postzeit von selbst unter „Hochgeladen“')});
 Q('[data-kzback]',b=>b.onclick=()=>{kzSet(b.dataset.kzback,{status:'entwurf',zeit:'',fehler:''});kzSag('Zurück unter „Freigabe“')});
 Q('[data-kzi]',b=>b.onclick=()=>{const x=b.dataset.kzi.split('|');kzSet(x[0],x[1]=='start'?{status:'start',start_am:new Date().toISOString()}:{status:x[1]});kzSag(({wartet:'Steht jetzt unter „Warte auf Aufnahme“',spaeter:'Zurückgestellt',vorschlag:'Wieder bei den Vorschlägen',start:'Start gespeichert – schreib Claude im Chat „Start“'})[x[1]]||'Gespeichert')});
 Q('img[data-kzimg]',im=>{const n=im.dataset.kzimg;if(kzU[n])return;LOS.kzFile(n).then(u=>{kzU[n]=u;document.querySelectorAll('img[data-kzimg]').forEach(x=>{if(x.dataset.kzimg==n){x.src=u;x.hidden=false}})}).catch(()=>{})})}

/* ---------- Speichern ---------- */
let timer;function msg(t){$('sv').textContent=t;$('sv').style.display=t?'block':'none'}
const UIK='lifeos-ui';
function uiSave(){try{localStorage.setItem(UIK,JSON.stringify({pflt,pdev,view:[view,...route].join('/'),y:scrollY,nx:[NX.sel,NX.sub],t:Date.now()}))}catch(e){}}
function uiLoad(){try{return JSON.parse(localStorage.getItem(UIK)||'null')}catch(e){return null}}
function save(){uiSave();LOS.changed()}
const BODY=`
<canvas id="stars"></canvas><div class="floor"></div>
<div class="wrap" id="root"></div>
<div class="ov" id="ov"><div class="sheet" id="sh"></div></div><div class="save" id="sv"></div>
`;

/* ---------- Sternenhimmel ---------- */
(function(){const c=$('stars');if(getComputedStyle(c).display=='none')return;const x=c.getContext('2d');let S=[];function rs(){c.width=innerWidth;c.height=innerHeight;S=Array.from({length:90},()=>({x:Math.random()*c.width,y:Math.random()*c.height,r:Math.random()*1.3+.2,p:Math.random()*6,v:Math.random()*.08+.02}))}rs();addEventListener('resize',rs);
 (function f(t){x.clearRect(0,0,c.width,c.height);S.forEach(s=>{s.y-=s.v;if(s.y<0)s.y=c.height;x.globalAlpha=.25+.4*Math.sin(t/1400+s.p);x.fillStyle='#a9c7cf';x.globalAlpha*=.6;x.beginPath();x.arc(s.x,s.y,s.r,0,7);x.fill()});requestAnimationFrame(f)})(0)})();
/* Neuer Look (RONE-Stil) einmalig aktivieren – alte Vorlagen bleiben unter Design wählbar */
window.migrateSkin=function(){if(D.skin==='rone')return;D.skin='rone';D.theme=JSON.parse(JSON.stringify(PRESETS.RONE));applyTheme();if(!$('ov').classList.contains('on'))render();save()};
{const u=uiLoad();if(u){if(u.pflt)pflt=u.pflt;if(u.pdev)pdev=u.pdev;const fresh=Date.now()-u.t<120000;
 if(fresh){if(!location.hash&&u.view&&u.view!='start'){setView(u.view);history.replaceState(null,'','#'+u.view)}if(u.nx&&u.nx[0]){NX.sel=u.nx[0];NX.sub=u.nx[1];NX.k=1}}
 applyTheme();render();if(fresh&&u.y)requestAnimationFrame(()=>scrollTo(0,u.y))}else{applyTheme();render()}}



/* ---------- Lesbare Notizen für Obsidian ---------- */
function lifeMarkdown(){
 const now=new Date(),stamp=pad(now.getDate())+'.'+pad(now.getMonth()+1)+'.'+now.getFullYear()+', '+pad(now.getHours())+':'+pad(now.getMinutes())+' Uhr';
 const head=(title,icon)=>`---\ntags: [life-os]\n---\n# ${icon} ${title}\n\n> ⚙ Wird automatisch von der **Life-OS-App** geschrieben (Stand ${stamp}). Änderungen hier werden überschrieben – neue Sachen bitte in der App oder in [[Eingang]] eintragen.\n\n`;
 const ar=id=>{const a=AR(id);return a?a.i+' '+a.n:''};
 const dd=s=>s?fd(s):'';
 const PR={1:'🔴 Hoch',2:'🟢 Mittel',3:'🔵 Niedrig'};
 const o=open(),F=ftot();
 const tdLine=t=>`- [${t.done?'x':' '}] ${t.g?'**'+t.g+':** ':''}${t.t}${t.d?' · 📅 '+dd(t.d):''}${t.rep?' · ↻ '+(REP[t.rep]||[t.rep])[0]:''} · ${ar(t.a)}`;
 // Übersicht
 const st=shift(T0),S=SH[st]||SH.frei;
 let u=head('Life OS – Übersicht','🌌');
 u+=`**Heute:** ${WDL[TODAY.getDay()]}, ${pad(TODAY.getDate())}.${pad(TODAY.getMonth()+1)}. · ${S[0]} (${S[2]}) · Life Score **${score()}**\n\n`;
 u+=`## Fokus (hohe Priorität)\n`+(o.filter(t=>t.p==1).map(tdLine).join('\n')||'_nichts Dringendes_')+'\n\n';
 u+=`## Als Nächstes im Kalender\n`+(upcoming(6).map(e=>`- ${dd(e.d)}${e.e?' – '+dd(e.e):''}: ${e.t}${e.gig?' 🎧':''}`).join('\n')||'_keine Termine_')+'\n\n';
 u+=`## Songs im Fokus\n`+(SG().filter(sFoc).sort(sSort).map(t=>`${t.prio?t.prio+'. ':'- '}**${t.t}** (${sWith(t)}) – ${SST[t.st][0]} ${sPct(t)} %${sNext(t)?' → '+sNext(t):''}${t.dl?' · bis '+dd(t.dl):''}`).join('\n')||'_keine_')+'\n→ alles pro Song: [[Songs]]\n\n';
 u+=`## Warte auf …\n`+((D.waits||[]).map(w=>`- **${w.who}**: ${w.what}${w.since?' (seit '+dd(w.since)+')':''}${w.next?' → '+w.next:''}`).join('\n')||'_nichts_')+'\n\n';
 u+=`## Projekte, die laufen\n`+PJ('läuft').map(p=>`- **${p.t}**${p.next?' → '+p.next:''}`).join('\n')+'\n\n';
 u+=`## Lebensbereiche\n`+D.areas.map(a=>`- ${a.i} ${a.n}: **${a.s}/10**`).join('\n')+'\n\n';
 u+=`## Finanzen\n- Einnahmen ${eur(F.e)} · Fixkosten ${eur(F.a)} · Abos/Jahr anteilig ${eur(F.j)}\n- **Bleibt im Monat: ${eur(F.r)}**\n\n`;
 u+=`## Cockpit\n`+(D.kpis||[]).map(k=>`- ${k.l}: **${k.v}** (${k.s})`).join('\n')+'\n\n';
 u+=`Siehe auch: [[To-dos]] · [[Projekte]] · [[Kalender]] · [[Check-in-Protokoll]] · [[Eingang]]\n`;
 // To-dos
 let t=head('To-dos','✅');
 for(const p of [1,2,3]){const L=o.filter(x=>x.p==p);t+=`## ${PR[p]} (${L.length})\n`+(L.map(tdLine).join('\n')||'_leer_')+'\n\n'}
 const W=D.todos.filter(x=>!x.done&&sleeping(x));if(W.length)t+=`## ↻ Kommt wieder\n`+W.map(tdLine).join('\n')+'\n\n';
 const Dn=D.todos.filter(x=>x.done&&x.at&&days(x.at)>=-14).sort((a,b)=>b.at.localeCompare(a.at));t+=`## Erledigt (letzte 14 Tage)\n`+(Dn.map(x=>`- [x] ${x.t} · ${dd(x.at)}`).join('\n')||'_noch nichts_')+'\n';
 // Projekte
 let p=head('Projekte','✦');
 const SECN=Object.fromEntries(PSEC.map(s=>[s[0],s[1]+' '+s[2]]));
 const DEVN={ueberall:'📱 Überall',pc:'🖥 Studio-PC',mac:'💻 MacBook',arbeit:'🏭 Auf Arbeit'};
 for(const k of Object.keys(PG)){const L=PJ(k);p+=`## ${PG[k][0]} (${L.length})\n`;
  if(!L.length){p+='_Gerade nichts._\n\n';continue}
  for(const x of L){p+=`- **${x.t}** (${SECN[x.sec]||''}${k=='queue'?' · '+PST[x.st][0]:''})${x.desc?' – '+x.desc:''}\n`;
   if(x.st=='fertig')p+=`  - Zufriedenheit: ${x.rate?remo(x.rate)+' '+RATE[x.rate-1][2]:'☆ noch nicht bewertet'}${x.done?' · fertig seit '+dd(x.done):''}${x.lesson?' · „'+x.lesson+'“':''}\n`;
   else if(x.next)p+=`  - → ${x.next}\n`;
   const dv=(x.dev||[]).map(d=>DEVN[d]||d).join(' · '),sw=(x.sw||[]).join(', ');
   if(dv||sw)p+=`  - ${dv||'–'}${sw?' · Software: '+sw:''}\n`;
   p+=`  - Zählt für: ${ar(PA(x))}${x.where?' · Liegt: '+x.where:''}\n`}
  p+='\n'}
 if((D.ideas||[]).length)p+=`## 💭 Schnelle Ideen\n`+D.ideas.map(i=>`- ${i.t}${i.d?' ('+dd(i.d)+')':''}`).join('\n')+'\n';
 // Kalender
 let k=head('Kalender','📅');
 const E=EVX().filter(e=>days(e.e||e.d)>=0&&days(e.d)<=90).sort((a,b)=>a.d.localeCompare(b.d));
 k+=`## Nächste 90 Tage\n`+(E.map(e=>`- ${dd(e.d)}${e.e?' – '+dd(e.e):''}: ${e.t}${e.gig?' 🎧 Gig':''}${e.dl?' ⏰ Deadline':''} · ${ar(e.a)}`).join('\n')||'_keine_')+'\n\n';
 k+=`## Schichten (nächste 14 Tage)\n`;for(let i=0;i<14;i++){const d=new Date(TODAY);d.setDate(d.getDate()+i);const s=SH[shift(iso(d))]||SH.frei;k+=`- ${fd(iso(d))}: ${s[0]}\n`}
 // Protokoll
 let l=head('Check-in-Protokoll','🗒');
 l+=(D.log||[]).map(x=>`## ${x.at.replace('T',' · ')}\n`+(x.items||[]).map(i=>'- '+i).join('\n')).join('\n\n')+'\n';
 return {'Life OS – Übersicht.md':u,'Songs.md':songsMd(head,dd),'To-dos.md':t,'Projekte.md':p,'Kalender.md':k,'Check-in-Protokoll.md':l};
}
/* ---------- Anbindung an Sync-Modul ---------- */
LOS.hooks={render:()=>{if(view=='mails'&&document.activeElement&&document.activeElement.id=='mq'){mRedraw=true;return}if(view=='programme'&&kzBusy()){kzPend=true;return}if(G.ptr.size||G.drag||G.pinch){G.pendR=true;return}applyTheme();render()},sheet,close,capture:(t)=>capture(t),busy:()=>$('ov').classList.contains('on'),markdown:()=>lifeMarkdown(),mcAdd:L=>mcAdd(L),mcAuto:()=>mcAuto(true)};
