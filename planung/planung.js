/* Planung – Teams, Trainings und Trainingsplanung für Coaches (Leistungszentrum, Vereine, Gruppen).
   Daten in Supabase (SQL-Teil 12): teams, team_coaches, team_players, slots (wiederkehrende Trainings mit Stammbesetzung),
   team_sessions (eine Einheit an einem Datum: Teilnehmer, Gäste, Ablauf, Notizen), drills (Unihockey-Übungen).
   Befinden und Belastung der Spieler kommen aus wellness_state (shared/wellness.js, nur wenn der Spieler teilt).
   Präsentieren (iPad) und Drucken (A4) zeigen keine Gesundheitsdaten. */
const SB_URL="https://momvxwtwrciwrkepkeig.supabase.co",SB_KEY="sb_publishable_m4X4Gblz8gWM0XAngsjiiQ_K1WbhBVl";
const UI_KEY="cz-planung-ui";
const DAYN=["So","Mo","Di","Mi","Do","Fr","Sa"],DAYL=["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"];
const WDORDER=[1,2,3,4,5,6,0];
const KINDS=[["rlz","Leistungszentrum"],["auswahl","Auswahl"],["verein","Verein"],["verband","Verband"],["team","Team"],["gruppe","Trainingsgruppe"]];
const KINDN=Object.fromEntries(KINDS);
/* Art eines Teams zur Auswahl: Verein und Verband sind keine Art mehr, sondern eine Gruppe (nur bei alten Teams noch sichtbar) */
function kindOpts(cur){return KINDS.filter(([k])=>!["verein","verband"].includes(k)||k===cur).map(([k,n])=>`<option value="${k}" ${cur===k?"selected":""}>${esc(n)}</option>`).join("")}
const PHASES=[["vorbereitung","Vorbereitung"],["saison","Saison (Spiele)"],["off","Off-Season / Übergang"]];
/* Kategorien der Unihockey-Übungen (Filter wie bei den Gym-Übungen) */
const DCATS=[["warm","Warm-up"],["akt","Aktivierung"],["technik","Technik"],["pass","Pass"],["abschluss","Abschluss"],["spielform","Spielform"],["taktik","Taktik"],["goalie","Goalie"],["kondi","Kondition"],["speed","Schnelligkeit"],["regen","Regeneration"],["solo","Allein / zuhause"]];
const DCATN=Object.fromEntries(DCATS);
/* Bibliothek = eigene Übungen der Coaches (Supabase) + Übungen von coach.floorball (coach-floorball.js, nur lesen) */
const allDrills=()=>[...D.drills,...(typeof CFDRILLS!=="undefined"?CFDRILLS:[])];
/* Herkunft einer Übung: eigene (Supabase), Basis-Bibliothek oder coach.floorball (Silvan, Instagram) */
const drillSrc=dr=>((dr&&dr.data)||{}).src==="coach.floorball"?"cf":isBase(dr)?"basis":"eigene";
const SRCN={eigene:"Eigene",basis:"Basis",cf:"@coach.floorball"};
function srcTag(dr){const k=drillSrc(dr);return k==="eigene"?"":` <span class="tag src-${k}">${esc(SRCN[k])}</span>`}
/* Video zur Übung: eigene Videos (videos/…mp4) direkt in der App abspielen, Links (YouTube, Instagram) in neuem Fenster */
function vidHTML(x,cls){if(!x||!x.video)return "";const own=/^videos\//.test(x.video);
  return own?`<button type="button" class="${cls||"vid"}" data-play="${esc(x.video)}">▶ Video</button>`:`<a class="${cls||"vid"}" href="${esc(x.video)}" target="_blank" rel="noopener">Video ↗</a>`}
function playVideo(src,title,by){dlg(`<h2>${esc(title||"Video")}</h2><video class="dvid" src="${esc(src)}" controls autoplay muted loop playsinline preload="metadata"></video>${by?`<p class="hint">Video: ${esc(by)}</p>`:""}
  <div class="acts"><button type="button" class="btn primary" data-close>Schliessen</button></div>`,d=>{d.querySelector("[data-close]").addEventListener("click",()=>d.close());d.addEventListener("close",()=>{const v=d.querySelector("video");if(v){v.pause();v.removeAttribute("src");v.load()}},{once:true})})}
document.addEventListener("click",e=>{const b=e.target.closest("[data-play]");if(!b)return;e.preventDefault();e.stopPropagation();const dr=b.dataset.drill?drillById(b.dataset.drill):null;
  playVideo(b.dataset.play,dr?dr.title:b.dataset.title,dr&&dr.data&&dr.data.by)},true);
/* Übung ansehen (Basis und coach.floorball: nur lesen, Kopie möglich) */
function drillViewDlg(dr){const x=dr.data||{};const own=x.video&&/^videos\//.test(x.video);
  dlg(`<h2>${esc(dr.title)}</h2><p class="dmeta">${drillMeta(x)}${srcTag(dr)}</p>
    ${own?`<video class="dvid" src="${esc(x.video)}" controls muted loop playsinline preload="metadata"></video>`:vidHTML(x)}
    ${x.desc?`<div class="ddesc" data-noi18n>${esc(x.desc)}</div>`:""}${x.by?`<p class="hint">Übung und Video: ${esc(x.by)}${x.posted?` · ${esc(x.posted)}`:""}</p>`:""}
    <div class="acts"><button type="button" class="btn" data-copy>Kopieren und anpassen</button><button type="button" class="btn primary" data-close>Schliessen</button></div>`,d=>{
    d.querySelector("[data-close]").addEventListener("click",()=>d.close());d.querySelector("[data-copy]").addEventListener("click",()=>{d.close();drillDlg(dr,()=>viewDrills())});
    d.addEventListener("close",()=>{const v=d.querySelector("video");if(v){v.pause();v.removeAttribute("src");v.load()}},{once:true})})}
const drillById=id=>allDrills().find(x=>x.id===id)||null;
const isBase=dr=>!!dr&&String(dr.id).startsWith("b:");
/* Gym-Kategorie → Inhalt (für «diese Woche schon trainiert») */
const EXTAG={warm:"regen",plyo:"plyo",beine:"kraft",ober:"kraft",rumpf:"kraft",cardio:"kondi"};
const ZORD={r:0,o:1,y:2,g:3,n:4,x:5};
const ZT={g:"gut",y:"beobachten",o:"Achtung",r:"kritisch",n:"keine Daten",x:"teilt nicht"};

const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const sod=d=>{const x=new Date(d);x.setHours(0,0,0,0);return x};
const wstart=d=>{const x=sod(d);x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const fmtD=d=>pad(d.getDate())+"."+pad(d.getMonth()+1)+".";
const toMin=v=>{const m=/^(\d{1,2}):(\d{2})/.exec(v||"");return m?+m[1]*60+ +m[2]:null};
const hm=m=>pad(Math.floor(m/60)%24)+":"+pad(m%60);
const isoWeek=d=>{const x=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const n=x.getUTCDay()||7;x.setUTCDate(x.getUTCDate()+4-n);const y0=new Date(Date.UTC(x.getUTCFullYear(),0,1));return Math.ceil(((x-y0)/864e5+1)/7)};
const uid=()=>{if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();const b=[...Array(16)].map(()=>Math.floor(Math.random()*256));b[6]=b[6]&15|64;b[8]=b[8]&63|128;const h=b.map(x=>x.toString(16).padStart(2,"0")).join("");return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`};
const missing=e=>!!e&&(e.code==="42P01"||e.code==="PGRST205"||e.code==="PGRST202"||/does not exist|schema cache/i.test(e.message||""));
/* Vorname; endet der Name auf eine Zahl (z. B. «Test Spieler 12»), mit Zahl («Test 12»), sonst sind alle gleich */
const first=n=>{const p=String(n||"").trim().split(/\s+/);return p.length>1&&/^\d+$/.test(p[p.length-1])?p[0]+" "+p[p.length-1]:p[0]||""};

let sb=null,me=null;
/* Simulation (?demo): erfundene Teams, Spieler und 5 Wochen Daten, nichts wird gespeichert */
const DEMO=/[?&]demo\b/.test(location.search);
let SQLV=12;
const D={abs:[],tpi:[],teams:[],tc:[],tp:[],coaches:[],players:[],slots:[],ses:[],drills:[],wel:{},st:{}};
const UI=(()=>{let u={};try{u=JSON.parse(localStorage.getItem(UI_KEY)||"{}")||{}}catch(e){}return {team:u.team||"all",week:wstart(new Date())}})();
const saveUI=()=>{try{localStorage.setItem(UI_KEY,JSON.stringify({team:UI.team}))}catch(e){}};
const $=s=>document.querySelector(s);
const main=()=>$("#main");

/* ---------- Daten ---------- */
const myTeamIds=()=>new Set(D.tc.filter(x=>x.coach_id===me.id).map(x=>x.team_id));
const myTeams=()=>{const s=myTeamIds();return D.teams.filter(t=>s.has(t.id)).sort((a,b)=>a.name.localeCompare(b.name,"de",{numeric:true}))};
const teamById=id=>D.teams.find(t=>t.id===id);
const teamPlayers=tid=>D.tp.filter(x=>x.team_id===tid).map(x=>x.player_id);
const teamCoaches=tid=>D.tc.filter(x=>x.team_id===tid).map(x=>x.coach_id);
const pl=id=>D.players.find(p=>p.player_id===id);
const pname=id=>{const p=pl(id);return p?(p.name||p.email||"Spieler"):"Spieler (nicht mehr registriert)"};
const cname=id=>{const c=D.coaches.find(x=>x.coach_id===id);return c?c.name:(id===me.id?"Ich":"Coach")};
const byName=(a,b)=>pname(a).localeCompare(pname(b),"de",{numeric:true});
function stOf(id){return D.st[id]||{z:pl(id)&&pl(id).shares===false?"x":"n",why:[]}}

async function loadAll(){
  const q=p=>p.then(r=>r,e=>({error:e}));
  const [t,tc,tp,cl,pls,sl,dr]=await Promise.all([sb.from("teams").select("*"),sb.from("team_coaches").select("*"),sb.from("team_players").select("*"),
    sb.rpc("coach_list"),sb.rpc("coach_players"),sb.from("slots").select("*"),sb.from("drills").select("*")].map(q));
  if([t,tc,tp,sl].some(r=>r.error&&missing(r.error)))return "sql";
  D.teams=t.data||[];D.tc=tc.data||[];D.tp=tp.data||[];D.coaches=cl.data||[];D.players=pls.data||[];D.slots=sl.data||[];D.drills=dr.data||[];
  const mine=[...myTeamIds()];
  const ts=mine.length?await q(sb.from("team_sessions").select("*").in("team_id",mine).gte("date",(()=>{const a=CZW.dk(CZW.addDays(new Date(),-70)),b=seasonStart(CZW.dk(new Date()));return a<b?a:b})())):{data:[]}; /* ganze Saison (Goalie-Rotation, Penalty-Statistik) */
  D.ses=(ts.data||[]).map(s=>Object.assign(s,{players:s.players||[],guests:s.guests||[],plan:s.plan||[],extra:s.extra||{}}));
  if(SQLV>=13){const ti=await q(sb.from("team_player_info").select("*"));D.tpi=ti.data||[]}
  if(SQLV>=16&&mine.length){const ab=await q(sb.from("absences").select("*").in("team_id",mine).gte("date",seasonStart(CZW.dk(new Date()))));D.abs=ab.data||[]}
  await loadWellness();return "ok"}
/* Abmeldungen einer Einheit (Schlüssel wie beim Spieler: t:<id> oder t:<slot>:<datum>) */
const ABSN={krank:"krank",verletzt:"verletzt",schule:"Schule / Prüfung",familie:"Familie",ferien:"Ferien",anderes:"anderes"};
function absOf(s){const keys=[s.id&&!s.virtual?"t:"+s.id:null,s.slot_id?"t:"+s.slot_id+":"+s.date:null].filter(Boolean);return D.abs.filter(a=>keys.includes(a.session_key)&&a.team_id===s.team_id)}
/* Trainingspräsenz der letzten 8 Wochen: erwartet = eingetragen (Stammbesetzung/Teilnehmer) oder abgemeldet; da = eingetragen und nicht abgemeldet */
function presence(pid,weeks){weeks=weeks||8;const today=sod(new Date());let exp=0,here=0,ab=0,games=0;const tids=new Set(teamsOfPlayer(pid).map(t=>t.id));
  for(let i=1;i<=weeks*7;i++){const d=CZW.addDays(today,-i);sessionsOn(d).forEach(x=>{if(!tids.has(x.team_id)||x.cancelled)return;const a=absOf(x).some(y=>y.player_id===pid);const inP=x.players.includes(pid);
    if(!inP&&!a)return;if(x.kind==="spiel"){if(inP&&!a)games++;return}exp++;if(a)ab++;else here++})}
  return {exp,here,ab,games,q:exp?here/exp:null}}
async function loadWellness(){if(DEMO)return;const ids=D.players.filter(p=>p.shares!==false).map(p=>p.player_id);
  D.wel={};D.st={};if(!ids.length)return;
  const r=await sb.from("wellness_state").select("user_id,data").in("user_id",ids).then(r=>r,e=>({error:e}));
  (r.data||[]).forEach(x=>{D.wel[x.user_id]=x.data||{};D.st[x.user_id]=CZW.status(x.data||{})})}

/* Trainings eines Tages: wiederkehrende (Slots) + gespeicherte Einheiten */
function sessionsOn(day,teamFilter){const key=CZW.dk(day),mine=myTeamIds();const out=[];
  const occ=D.slots.filter(s=>mine.has(s.team_id)&&CZW.slotOn(s,day));const occIds=new Set(occ.map(s=>s.id));
  occ.forEach(s=>{const saved=D.ses.find(x=>x.slot_id===s.id&&x.date===key);
    out.push(saved||{key:"v:"+s.id+":"+key,virtual:true,team_id:s.team_id,slot_id:s.id,date:key,start_time:s.start_time,end_time:s.end_time,title:s.title,place:s.place,players:(s.players||[]).slice(),guests:[],plan:[],notes:"",planned_rpe:null,cancelled:false,extra:{}})});
  /* gespeicherte Einheiten immer zeigen, auch wenn das Training an diesem Tag nicht mehr wiederkehrt (z. B. neu alle 2 Wochen) */
  D.ses.filter(x=>x.date===key&&(!x.slot_id||!occIds.has(x.slot_id))&&mine.has(x.team_id)).forEach(x=>out.push(x));
  return out.filter(s=>!teamFilter||teamFilter==="all"||s.team_id===teamFilter).sort((a,b)=>(a.start_time||"").localeCompare(b.start_time||""))}
const skey=s=>s.virtual?s.key:s.id;
function getSession(k){if(k.startsWith("v:")){const [,sid,date]=k.split(":");const saved=D.ses.find(x=>x.slot_id===sid&&x.date===date);if(saved)return saved;
    const slot=D.slots.find(s=>s.id===sid);if(!slot)return null;return sessionsOn(CZW.parseDk(date)).find(s=>s.slot_id===sid)||null}
  return D.ses.find(x=>x.id===k)||null}
const durOf=s=>{const a=toMin(s.start_time),b=toMin(s.end_time);return a!=null&&b!=null&&b>a?b-a:null};
const planMin=s=>(s.plan||[]).reduce((a,b)=>a+(+b.min||0),0);

/* Speichern (automatisch, kurz verzögert) */
let saveT=null,saveS=null;
function setSaved(t,err){const el=$("#saved");if(el){el.textContent=t;el.classList.toggle("err",!!err)}}
function saveSession(s){
  /* ein anderes Training wartet noch aufs Speichern: zuerst dieses speichern, sonst geht die Änderung verloren */
  if(saveS&&saveS!==s)flushSave();
  if(s.virtual){const old=s.key;delete s.virtual;delete s.key;s.id=uid();D.ses.push(s);
    /* Adresse nur anpassen, wenn genau dieses Training offen ist (nicht beim Anlegen aus einem anderen Training heraus) */
    if(old&&decodeURIComponent(location.hash)==="#s/"+old)history.replaceState(null,"","#s/"+s.id)}
  saveS=s;clearTimeout(saveT);setSaved("speichert …");saveT=setTimeout(flushSave,600)}
function sesRow(s){const row={id:s.id,team_id:s.team_id,slot_id:s.slot_id||null,date:s.date,start_time:s.start_time||null,end_time:s.end_time||null,title:s.title||null,place:s.place||null,
    players:s.players,guests:s.guests,plan:s.plan,notes:s.notes||null,planned_rpe:s.planned_rpe==null?null:s.planned_rpe,cancelled:!!s.cancelled,kind:s.kind||"training",updated_at:new Date().toISOString(),updated_by:me.id};if(SQLV>=13)row.extra=s.extra||{};return row}
async function flushSave(){clearTimeout(saveT);const s=saveS;saveS=null;if(!s)return;
  const row=sesRow(s);
  const r=await sb.from("team_sessions").upsert(row).then(r=>r,e=>({error:e}));
  if(r.error){setSaved(r.error.code==="23505"?"Ein anderer Coach hat dieses Training gleichzeitig angelegt – Seite neu laden.":"Nicht gespeichert: "+(r.error.message||"Fehler"),true);return}
  s.updated_at=row.updated_at;setSaved("gespeichert ✓")}
window.addEventListener("pagehide",()=>{if(saveS)flushSave()});

/* ---------- Dialog ---------- */
function dlg(html,bind){let d=$("#dlg");if(!d){d=document.createElement("dialog");d.id="dlg";document.body.appendChild(d)}
  d.innerHTML=`<div class="dlg-in"><button type="button" class="dlg-x" data-close aria-label="Schliessen">✕</button>${html}</div>`;
  d.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>d.close()));
  d.addEventListener("click",e=>{if(e.target===d)d.close()},{once:true});
  if(d.showModal)d.showModal();else d.setAttribute("open","");bind&&bind(d);return d}
function toast(t){let el=$("#toast");if(!el){el=document.createElement("div");el.id="toast";el.setAttribute("role","status");document.body.appendChild(el)}el.textContent=t;el.classList.add("on");clearTimeout(toast._t);toast._t=setTimeout(()=>el.classList.remove("on"),2200)}

/* ---------- Bausteine ---------- */
const dot=z=>`<span class="zd z-${z}" title="${esc(ZT[z])}"></span>`;
function zCounts(ids){const c={r:0,o:0,y:0,g:0,n:0,x:0};ids.forEach(id=>c[stOf(id).z]++);return c}
function zBar(ids){const c=zCounts(ids);return `<span class="zbar">${["r","o","y","g","n"].map(z=>c[z]+(z==="n"?c.x:0)?`<span class="zc z-${z}" title="${esc(ZT[z])}">${c[z]+(z==="n"?c.x:0)}</span>`:"").join("")}</span>`}
/* Bereiche: 5 Reiter, darunter Unterbereiche; ⚙ = Einstellungen */
const AREAS=[["kalender","Kalender",[["woche","Woche"],["trainings","Trainings"]]],["kader","Kader",[["teams","Teams"],["spieler","Spieler"]]],["spiel","Spiel",[["linien","Linien"],["special","Special Teams"],["penalty","Penaltys"]]],["belastung","Belastung"],["uebungen","Übungen"]];
function tabs(cur){const A=AREAS.find(a=>a[0]===cur||(a[2]||[]).some(x=>x[0]===cur));
  return `<nav class="tabs" aria-label="Bereiche">${AREAS.map(a=>`<a href="#${a[2]?a[2][0][0]:a[0]}" ${a===A?'aria-current="page"':""}>${a[1]}</a>`).join("")}<a href="#einstellungen" class="gear" aria-label="Einstellungen" title="Einstellungen" ${cur==="einstellungen"?'aria-current="page"':""}>⚙</a></nav>
    ${A&&A[2]?`<nav class="subtabs" aria-label="${esc(A[1])}">${A[2].map(([k,n])=>`<a href="#${k}" ${cur===k?'aria-current="page"':""}>${n}</a>`).join("")}</nav>`:""}`}
/* «⋯»: selten gebrauchte Aktionen */
const moreMenu=items=>`<details class="more"><summary aria-label="Weitere Aktionen" title="Weitere Aktionen">⋯</summary><div class="menu">${items}</div></details>`;
document.addEventListener("click",e=>{document.querySelectorAll("details.more[open]").forEach(d=>{if(!d.contains(e.target))d.open=false})});
/* Hinweis statt SQL-Karte: alles Technische ist in den Einstellungen */
const sqlBanner=min=>!DEMO&&SQLV<min?`<section class="card sqlb"><p>Die Datenbank braucht ein Update, damit alles gespeichert wird.</p><a class="btn sm primary" href="#einstellungen">Zu den Einstellungen</a></section>`:"";

/* ---------- Woche ---------- */
function viewWeek(){const teams=myTeams();if(UI.team!=="all"&&!teams.some(t=>t.id===UI.team))UI.team="all";
  const w0=UI.week,days=WDORDER.map(wd=>CZW.addDays(w0,(wd+6)%7)),today=CZW.dk(new Date());
  let h=tabs("woche");
  if(!teams.length){main().innerHTML=h+`<section class="card"><h2>Noch kein Team</h2><p class="hint">Lege zuerst ein Team an (z. B. «RLZ Davos» oder «U16»), füge Spieler hinzu und erfasse die wiederkehrenden Trainings.</p><p><a class="btn primary" href="#teams">Team anlegen</a> <a class="btn" href="?demo">Simulation ansehen</a></p></section>`;return}
  h+=`<div class="bar"><div class="chips" role="group" aria-label="Team">${[["all","Alle Teams"],...teams.map(t=>[t.id,t.name])].map(([k,n])=>`<button type="button" class="chip" data-team="${esc(k)}" aria-pressed="${UI.team===k}">${esc(n)}</button>`).join("")}</div>
    <div class="wnav"><button type="button" class="btn icon" data-w="-1" aria-label="Woche zurück">‹</button><span class="wlab"><b>KW ${isoWeek(w0)}</b> <span>${fmtD(w0)}–${fmtD(CZW.addDays(w0,6))}</span></span><button type="button" class="btn icon" data-w="1" aria-label="Woche vor">›</button><button type="button" class="btn sm" data-w="0">Heute</button></div></div>
    <div class="week">`;
  days.forEach(d=>{const k=CZW.dk(d),list=sessionsOn(d,UI.team);
    h+=`<section class="day${k===today?" today":""}" aria-label="${esc(DAYL[d.getDay()])}"><header><span class="dh"><span class="dn"><span class="lg">${esc(DAYL[d.getDay()])}</span><span class="sh">${esc(DAYN[d.getDay()])}</span></span> <span class="dd">${fmtD(d)}</span></span><button type="button" class="add" data-add="${k}" aria-label="Training hinzufügen">+</button></header>
      ${list.length?list.map(s=>{const t=teamById(s.team_id),n=s.players.length+(s.guests||[]).length,pm=planMin(s);
        return `<a class="ses${s.cancelled?" off":""}${s.kind==="spiel"?" game":s.kind==="lehrgang"?" camp":""}" href="#s/${esc(skey(s))}" style="--tc:${esc((t&&t.color)||"var(--accent)")}"><span class="tm">${esc(s.start_time||"")}${s.end_time?"–"+esc(s.end_time):""}</span>
          <b class="tt">${esc(s.title||"Training")}</b><span class="tn">${esc(t?t.name:"")}${s.place?" · "+esc(s.place):""}</span>
          <span class="meta"><span class="np">${n-absOf(s).filter(a=>s.players.includes(a.player_id)).length} Spieler</span>${absOf(s).length?`<span class="tag off">${absOf(s).length} abgemeldet</span>`:""}${zBar(s.players)}${s.kind==="spiel"?(gameRes(s)||`<span class="tag game">Spiel</span>`):s.kind==="lehrgang"?`<span class="tag camp">Lehrgang</span>`:""}${(()=>{if(s.cancelled||s.kind==="spiel"||s.date<CZW.dk(new Date()))return "";const R=recommend(s);return R.level!=null?`<span class="rc lv${R.level}" title="Empfehlung">${esc(R.name)}</span>`:""})()}${s.cancelled?`<span class="tag off">fällt aus</span>`:s.kind==="spiel"?"":pm?`<span class="tag">Ablauf ${pm} Min.</span>`:`<span class="tag empty">kein Ablauf</span>`}</span></a>`}).join(""):`<p class="none">–</p>`}</section>`});
  main().innerHTML=h+`</div>${seasonHTML(UI.team)}${sqlBanner(16)}`;
  main().querySelectorAll("[data-team]").forEach(b=>b.addEventListener("click",()=>{UI.team=b.dataset.team;saveUI();viewWeek()}));
  main().querySelectorAll("[data-w]").forEach(b=>b.addEventListener("click",()=>{const v=+b.dataset.w;UI.week=v?CZW.addDays(UI.week,7*v):wstart(new Date());viewWeek()}));
  main().querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>newSessionDlg(b.dataset.add)));
  main().querySelectorAll("[data-tlw]").forEach(b=>b.addEventListener("click",()=>{UI.week=CZW.parseDk(b.dataset.tlw);viewWeek();scrollTo({top:0,behavior:"smooth"})}));
  {const sc=$("#tlScroll"),cur=sc&&sc.querySelector(".tlw.now");if(sc&&cur)sc.scrollLeft=Math.max(0,cur.offsetLeft-sc.clientWidth/2+cur.offsetWidth/2)}
}

/* ---------- Einstellungen: Datenbank, swissunihockey.ch, Simulation ---------- */
const SQLPARTS=[[13,"teil-13-teams-einteilen.sql","Teams einteilen und Goalie-Rotation"],[14,"teil-14-linien.sql","Linien, Positionen, Stockauslage"],[15,"teil-15-wiederholung.sql","Trainings alle 2 Wochen und monatlich"],[16,"teil-16-abmelden-eigene-trainings.sql","Abmelden vom Training, eigene Trainings der Spieler"],[17,"teil-17-lehrgang-feedback.sql","Lehrgänge mit Feedback der Spieler und des Coaches"],[18,"teil-18-aufgebot.sql","Aufgebot: Gründe nur für Coaches"]];
function viewSettings(){const teams=myTeams();const need=SQLPARTS.filter(x=>SQLV<x[0]);
  main().innerHTML=tabs("einstellungen")+`<section class="card"><header><h2>Datenbank</h2><span class="hint">${DEMO?"Simulation":`Stand: Teil ${SQLV}`}</span></header>
    ${DEMO?`<p class="hint">In der Simulation wird nichts gespeichert.</p>`:need.length?`<p class="hint"><b>Es fehlen ${need.length} Teile.</b> Der Reihe nach kopieren, in Supabase im SQL Editor einfügen (alten Text ersetzen), «Run», danach die Seite neu laden.</p>
      <ul class="sqll">${need.map(([n,f,d])=>`<li><b>Teil ${n}</b> <span class="hint">${esc(d)}</span><button type="button" class="btn sm primary" data-sql="${esc(f)}">SQL kopieren</button></li>`).join("")}</ul>
      <p><a class="btn sm" href="https://supabase.com/dashboard/project/momvxwtwrciwrkepkeig/sql/new" target="_blank" rel="noopener">Supabase öffnen ↗</a> <button type="button" class="btn sm ghost" id="reload">Seite neu laden</button></p>`
      :`<p>✓ Alles aktuell.</p>`}</section>
   <section class="card"><header><h2>Spiele von swissunihockey.ch</h2><span class="hint">Pro Team die Mannschaft verbinden</span></header>
    ${teams.length?`<ul class="sqll">${teams.map(t=>{const su=(t.lines||{}).su;return `<li><b>${esc(t.name)}</b> <span class="hint">${su?esc(su.club+" – "+su.name)+(su.t?" · geladen "+esc(new Date(su.t).toLocaleDateString("de-CH")):""):"nicht verbunden"}</span>
      ${su?`<button type="button" class="btn sm" data-sul="${esc(t.id)}">Neu laden</button>`:""}<button type="button" class="btn sm${su?" ghost":" primary"}" data-suc="${esc(t.id)}"${SQLV<14&&!DEMO?" disabled":""}>${su?"Ändern":"Verbinden"}</button></li>`}).join("")}</ul>`:`<p class="empty">Noch kein Team. <a class="btn sm primary" href="#teams">Team anlegen</a></p>`}</section>
   <section class="card"><header><h2>Farben</h2><span class="hint">überall in den Apps gleich</span></header><ul class="colleg">
     <li><i style="background:#2f9e5b"></i>Grün: alles gut · frei · passt · leichte Woche · Sieg</li><li><i style="background:#d9a514"></i>Gelb: beobachten · normale Woche · möglich</li>
     <li><i style="background:#ec7a2e"></i>Orange: Achtung · Spiel</li><li><i style="background:#d93b3b"></i>Rot: handeln · strenge Woche · Niederlage · passt nicht</li>
     <li><i style="background:#3b7dd8"></i>Blau: Training</li><li><i style="background:#9aa5ad"></i>Grau: keine Daten · nicht im Training · fällt aus</li></ul></section>
   <section class="card"><header><h2>Simulation</h2></header><p class="hint">Belastungsempfehlung, Linien und Generator mit erfundenen Spielern ausprobieren – nichts wird gespeichert.</p>
    <p>${DEMO?`<a class="btn sm" href="./">Simulation beenden</a>`:`<a class="btn sm" href="?demo">Simulation ansehen</a>`}</p></section>`;
  const m=main();
  m.querySelectorAll("[data-sql]").forEach(b=>b.addEventListener("click",()=>fetch("../supabase/"+b.dataset.sql).then(r=>r.text()).then(x=>navigator.clipboard.writeText(x)).then(()=>toast("Kopiert ✓")).catch(()=>toast("Kopieren nicht möglich"))));
  const rl=$("#reload");if(rl)rl.addEventListener("click",()=>location.reload());
  m.querySelectorAll("[data-sul]").forEach(b=>b.addEventListener("click",()=>{b.disabled=true;importGames(teamById(b.dataset.sul)).then(viewSettings)}));
  m.querySelectorAll("[data-suc]").forEach(b=>b.addEventListener("click",()=>{const t=teamById(b.dataset.suc),su=(t.lines||{}).su;CZW.openSuSetup(null,{cur:su?[su]:[],onPick:async arr=>{const pick=arr[arr.length-1];if(!pick)return;await setTeamSu(t,pick);await importGames(t);viewSettings()}})}))}
/* ---------- Saison-Zeitstrahl (Woche, unten) ----------
   Spalte = Woche (oben Monat und Kalenderwoche), Zeile = Wochentag (links Mo–So), Feld = Tag mit Datum und Symbol:
   Pokal = Spiel (vorbei: grün W / rot L / grau U), Ball = Unihockey-Training, Hantel = Gym/Athletik (beides: beide Symbole), schraffiert = fällt aus.
   Balken oben = geplante Belastung der Woche (Σ Dauer × geplante Anstrengung, Spiel ohne Angabe = 8, Training = 5)
   im Vergleich zum Median der Saison: leicht / normal / streng. */
const TLI={
  cup:`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 3h10v2h3v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 14.9V17h3v3H8v-3h3v-2.1A5 5 0 0 1 8.3 12H8a4 4 0 0 1-4-4V5h3V3Zm0 4H6v1a2 2 0 0 0 1 1.7V7Zm10 0v2.7A2 2 0 0 0 18 8V7h-1Z"/></svg>`,
  ball:`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><g fill="currentColor"><circle cx="12" cy="7.6" r="1.6"/><circle cx="7.8" cy="11" r="1.6"/><circle cx="16.2" cy="11" r="1.6"/><circle cx="9.4" cy="15.8" r="1.6"/><circle cx="14.6" cy="15.8" r="1.6"/></g></svg>`,
  gym:`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2 10h2V8h3v8H4v-2H2v-4Zm20 0h-2V8h-3v8h3v-2h2v-4ZM8 6h2.5v12H8V6Zm5.5 0H16v12h-2.5V6ZM10.5 11h3v2h-3v-2Z"/></svg>`};
const GYMRX=/gym|kraft|athletik|fitness/i;
function sesGym(x){return GYMRX.test(x.title||"")||(x.plan||[]).some(b=>b.k==="ex"&&(b.cat||[]).some(c=>["beine","ober","rumpf","plyo"].includes(c)))}
function sesFloor(x){if(x.kind==="spiel")return false;const P=x.plan||[];return !GYMRX.test(x.title||"")||P.some(b=>b.k!=="ex")}
function seasonHTML(team){const today=CZW.dk(new Date()),ss=CZW.parseDk(seasonStart(today)),se=new Date(ss.getFullYear()+1,3,30);
  const weeks=[];for(let w=wstart(ss);w<=se;w=CZW.addDays(w,7)){const days=[...Array(7)].map((_,i)=>{const d=CZW.addDays(w,i),k=CZW.dk(d),L=sessionsOn(d,team).filter(x=>x.date===k);const act=L.filter(x=>!x.cancelled);
      const g=act.filter(x=>x.kind==="spiel");const ty=g.length?"g":act.length?"t":L.length?"x":"f";
      /* Resultat des (letzten) Spiels des Tages: W / L / U aus Sicht des eigenen Teams */
      const gr=g.map(x=>x.extra||{}).filter(e=>e.gf!=null&&e.ga!=null).pop();const res=gr?(gr.gf>gr.ga?"w":gr.gf<gr.ga?"l":"u"):"";
      return {k,d,ty,L:act,game:g.length>0,floor:act.some(sesFloor),gym:act.some(sesGym),res,score:gr?`${gr.gf}:${gr.ga}`:""}});
    const load=days.reduce((a,x)=>a+x.L.reduce((b,y)=>b+(durOf(y)||90)*(y.planned_rpe!=null?y.planned_rpe:y.kind==="spiel"?8:5),0),0);weeks.push({w,days,load})}
  const nz=weeks.map(x=>x.load).filter(v=>v>0).sort((a,b)=>a-b);const med=nz.length?nz[Math.floor(nz.length/2)]:0;
  const cls=v=>!v?"lv-0":v<med*.75?"lv-1":v>med*1.25?"lv-3":"lv-2";const curW=CZW.dk(wstart(new Date()));
  const games=weeks.flatMap(x=>x.days).filter(x=>x.ty==="g"),gp=games.filter(x=>x.k<today).length,ws=weeks.findIndex(x=>CZW.dk(x.w)===curW);
  const won=games.filter(x=>x.res==="w").length,lost=games.filter(x=>x.res==="l").length;
  const mon=["Jan","Feb","Mär","Apr","Mai","Jun","Jul","Aug","Sep","Okt","Nov","Dez"];const sel=CZW.dk(UI.week);
  const tip=x=>x.L.length?x.L.map(y=>`${y.start_time||""} ${y.title||"Training"}${y.kind==="spiel"&&(y.extra||{}).res?" "+y.extra.res:""}`).join(", "):x.ty==="x"?"fällt aus":"frei";
  const cell=y=>{const past=y.k<today;const ic=y.game?(y.res&&past?`<b class="tlr">${{w:"W",l:"L",u:"U"}[y.res]}</b>`:`<i class="tli cup">${TLI.cup}</i>`):"";
    const ic2=(y.floor?`<i class="tli ball">${TLI.ball}</i>`:"")+(y.gym?`<i class="tli gym">${TLI.gym}</i>`:"");
    return `<span class="tld d-${y.ty}${y.res&&past?" r-"+y.res:""}${past?" past":""}${y.k===today?" td":""}" title="${esc(DAYN[y.d.getDay()]+" "+fmtD(y.d)+": "+tip(y))}"><span class="tln">${y.d.getDate()}</span><span class="tlic${y.game&&ic2?" two":""}">${ic}${y.game?"":ic2}</span></span>`};
  return `<section class="card tl"><header><h2>Saison ${ss.getFullYear()}/${String(ss.getFullYear()+1).slice(2)}</h2><span class="hint"><span>${ws>=0?`Woche ${ws+1} von ${weeks.length} · `:""}${games.length?`${gp} von ${games.length} Spielen gespielt`:"noch keine Spiele"}</span>${won+lost?` · <b class="tlwin">${won} W</b> <b class="tlloss">${lost} L</b>`:""}</span></header>
    <div class="tlwrap"><div class="tlw tlhead" aria-hidden="true"><span class="tlm"></span><span class="tlkw">KW</span><span class="tlb"></span>${[1,2,3,4,5,6,0].map(i=>`<span class="tldn">${DAYN[i]}</span>`).join("")}</div>
    <div class="tlscroll" id="tlScroll"><div class="tlgrid">${weeks.map(x=>{const k=CZW.dk(x.w);
      return `<button type="button" class="tlw ${cls(x.load)}${k===curW?" now":""}${k===sel?" sel":""}" data-tlw="${k}" title="KW ${isoWeek(x.w)} · ${fmtD(x.w)}" aria-label="KW ${isoWeek(x.w)} ab ${fmtD(x.w)}">
        <span class="tlm">${x.days.some(y=>y.d.getDate()===1)||k===CZW.dk(wstart(ss))?esc(mon[(x.days.find(y=>y.d.getDate()===1)||x.days[0]).d.getMonth()]):""}</span><span class="tlkw">${isoWeek(x.w)}</span><span class="tlb"></span>
        ${x.days.map(cell).join("")}</button>`}).join("")}</div></div></div>
    <p class="tlleg"><span class="lg"><i class="tli cup">${TLI.cup}</i>Spiel</span><span class="lg"><b class="tlr lgw">W</b><b class="tlr lgl">L</b>gewonnen / verloren</span><span class="lg"><i class="tli ball">${TLI.ball}</i>Unihockey-Training</span><span class="lg"><i class="tli gym">${TLI.gym}</i>Gym / Athletik</span><span class="lg"><span class="tld d-x mini"></span>fällt aus</span>
      <span class="lg">Woche: <span class="tlb lv-1"></span>leicht <span class="tlb lv-2"></span>normal <span class="tlb lv-3"></span>streng</span><span class="lg">Woche antippen = öffnen</span></p></section>`}
function newSessionDlg(date){const teams=myTeams();const t0=UI.team!=="all"?UI.team:teams[0].id;
  dlg(`<h2>Training, Spiel oder Lehrgang</h2><p class="hint">Einmalig (Zusatztraining, Spiel, Lehrgang, Termin) oder wiederkehrend: wöchentlich, alle 2 Wochen oder monatlich.</p>
    <div class="form"><div class="chips" role="radiogroup" aria-label="Art"><button type="button" class="chip" data-kind="training" aria-pressed="true">Training</button><button type="button" class="chip" data-kind="spiel" aria-pressed="false">Spiel</button><button type="button" class="chip" data-kind="lehrgang" aria-pressed="false">Lehrgang</button></div><label>Team<select data-f="team">${teams.map(t=>`<option value="${esc(t.id)}" ${t.id===t0?"selected":""}>${esc(t.name)}</option>`).join("")}</select></label>
    <label>Titel<input data-f="title" value="Zusatztraining" data-def="1"></label>
    ${repFieldsHTML("once",date,"")}
    <div class="row2"><label>Beginn<input type="time" data-f="start" value="17:30"></label><label>Ende<input type="time" data-f="end" value="19:00"></label></div>
    <label>Ort<input data-f="place" placeholder="z. B. Halle Davos"></label>
    <label class="chk"><input type="checkbox" data-f="all" checked> alle Spieler des Teams eintragen</label></div>
    <div class="acts"><button type="button" class="btn primary" data-ok>Anlegen</button></div>`,d=>{
    const v=k=>d.querySelector(`[data-f=${k}]`);const up=bindRep(d);let kind="training";
    const defTitle=()=>{const t=v("title");if(t.dataset.def)t.value=kind==="spiel"?"Spiel gegen …":kind==="lehrgang"?"Lehrgang":v("rep").value==="once"?"Zusatztraining":"Training"};
    d.querySelectorAll("[data-kind]").forEach(b=>b.addEventListener("click",()=>{kind=b.dataset.kind;d.querySelectorAll("[data-kind]").forEach(x=>x.setAttribute("aria-pressed",x===b));
      /* Spiele und Lehrgänge sind immer einmalig; ein Lehrgang dauert den ganzen Tag */
      if(kind!=="training")v("rep").value="once";v("rep").disabled=kind!=="training";if(kind==="lehrgang"){v("start").value="08:00";v("end").value="17:00"}up();defTitle()}));
    v("rep").addEventListener("change",defTitle);
    v("title").addEventListener("input",e=>delete e.target.dataset.def);
    d.querySelector("[data-ok]").addEventListener("click",async()=>{const tid=v("team").value;if(!v("date").value){v("date").focus();return}
      const players=v("all").checked?teamPlayers(tid):[],rep=v("rep").value;
      if(rep!=="once"){const f={rep,date:v("date").value,dateTouched:true,until:v("until")?v("until").value:"",title:v("title").value.trim()||"Training",start:v("start").value,end:v("end").value,place:v("place").value.trim(),players,active:true};
        if(f.until&&f.until<f.date){alert("«bis» liegt vor dem ersten Training.");return}
        if(await storeSlot(null,tid,f)){d.close();toast("Wiederkehrendes Training angelegt ✓");render()}return}
      const s={virtual:true,kind,team_id:tid,slot_id:null,date:v("date").value,start_time:v("start").value,end_time:v("end").value,title:v("title").value.trim()||"Training",place:v("place").value.trim(),
        players,guests:[],plan:[],notes:"",planned_rpe:null,cancelled:false,extra:kind==="lehrgang"?{prog:campTemplate(v("start").value)}:{}};
      saveSession(s);d.close();location.hash="#s/"+s.id})})}

/* ---------- Team-Übersicht Belastung: Spieler × Tag ---------- */
function viewLoad(){const teams=myTeams();if(UI.team!=="all"&&!teams.some(t=>t.id===UI.team))UI.team="all";
  const w0=UI.week,days=[...Array(7)].map((_,i)=>CZW.addDays(w0,i)),today=CZW.dk(new Date());
  const ids=[...new Set(D.tp.filter(x=>(UI.team==="all"?myTeamIds().has(x.team_id):x.team_id===UI.team)).map(x=>x.player_id))].sort(byName);
  const games=id=>new Set([...(((D.wel[id]||{}).su||{}).games||[]).map(g=>g.d),...D.ses.filter(x=>x.kind==="spiel"&&!x.cancelled&&x.players.includes(id)).map(x=>x.date)]);
  const rows=ids.map(id=>{const w=D.wel[id];const L=w?CZW.loads(w):[];const day=days.map(d=>{const k=CZW.dk(d);return L.filter(x=>x.d===k).reduce((a,x)=>a+x.load,0)});
    const tot=day.reduce((a,b)=>a+b,0);const prev=[1,2,3,4].map(i=>{const a=CZW.addDays(w0,-7*i),b=CZW.addDays(a,7);return L.filter(x=>{const d=CZW.parseDk(x.d);return d>=a&&d<b}).reduce((t,x)=>t+x.load,0)});
    const n=prev.filter(v=>v>0).length,av=prev.reduce((a,b)=>a+b,0)/4;const q=n>=2&&av>0?tot/av:null;
    const chk=days.map(d=>{const x=w&&w.days&&w.days[CZW.dk(d)];return x?x.en:null});return {id,w,day,tot,q,g:games(id),chk}});
  const mx=Math.max(400,...rows.flatMap(r=>r.day));const shade=v=>v?`background:color-mix(in srgb,var(--accent) ${Math.round(12+60*Math.min(1,v/mx))}%,var(--surface));color:${v/mx>.55?"#fff":"inherit"}`:"";
  main().innerHTML=tabs("belastung")+`<div class="bar"><div class="chips" role="group" aria-label="Team">${[["all","Alle Teams"],...teams.map(t=>[t.id,t.name])].map(([k,n])=>`<button type="button" class="chip" data-team="${esc(k)}" aria-pressed="${UI.team===k}">${esc(n)}</button>`).join("")}</div>
    <div class="wnav"><button type="button" class="btn icon" data-w="-1" aria-label="Woche zurück">‹</button><span class="wlab"><b>KW ${isoWeek(w0)}</b> <span>${fmtD(w0)}–${fmtD(CZW.addDays(w0,6))}</span></span><button type="button" class="btn icon" data-w="1" aria-label="Woche vor">›</button><button type="button" class="btn sm" data-w="0">Heute</button></div></div>
    <section class="card"><header><h2>Belastung pro Tag</h2><span class="hint">Anstrengung × Minuten, laut Spielern · S = Spiel · Woche im Vergleich zum Schnitt der letzten 4 Wochen</span></header>
    ${ids.length?`<div class="ltwrap"><table class="lt"><thead><tr><th>Spieler</th>${days.map(d=>`<th class="${CZW.dk(d)===today?"td":""}"><span>${esc(DAYN[d.getDay()])}</span> <small>${fmtD(d)}</small></th>`).join("")}<th>Woche</th><th>vs. Schnitt</th></tr></thead><tbody>
      ${rows.map(r=>`<tr><th><span class="ln">${dot(stOf(r.id).z)} <span>${esc(pname(r.id))}</span></span></th>${r.day.map((v,i)=>{const k=CZW.dk(days[i]);const g=r.g.has(k);return `<td class="${g?"g":""}${k===today?" td":""}" style="${shade(v)}" title="${esc(pname(r.id))} ${fmtD(days[i])}: ${Math.round(v)}${g?" · Spiel":""}${r.chk[i]!=null?" · Energie "+r.chk[i]+"/5":""}">${v?Math.round(v):""}${g?`<b class="gm">S</b>`:""}</td>`}).join("")}
        <td class="tsum">${r.w?Math.round(r.tot):"–"}</td><td class="tsum">${r.q==null?`<span class="hint">${r.w?"zu wenig Daten":"teilt nicht"}</span>`:`<span class="qv q-${r.q>1.5?"r":r.q>1.3?"o":r.q>=.8?"g":"n"}">${Math.round(r.q*100)} %</span>`}</td></tr>`).join("")}</tbody></table></div>
      <p class="hint">Grün 80–130 %, orange 130–150 %, rot über 150 % des Schnitts. Ohne Morgen-Check-Freigabe sind keine Werte sichtbar.</p>`
      :`<p class="empty">Keine Spieler in diesem Team.</p>`}</section>`;
  main().querySelectorAll("[data-team]").forEach(b=>b.addEventListener("click",()=>{UI.team=b.dataset.team;saveUI();viewLoad()}));
  main().querySelectorAll("[data-w]").forEach(b=>b.addEventListener("click",()=>{const v=+b.dataset.w;UI.week=v?CZW.addDays(UI.week,7*v):wstart(new Date());viewLoad()}))}

/* ---------- Teams ---------- */
/* ---------- Teams: alle Teams auf einer Seite, auf- und zuklappbar; Spieler zuweisen ---------- */
const COLORS=["#1D63C9","#2E8B57","#C2412D","#B7791F","#7A4FC2","#0E7C86","#5A6A73"];
/* Teams beim Öffnen immer zugeklappt; Vereine aufgeklappt (Zustand nur bis zum Neuladen) */
const OPEN=new Set(),CLUBX=new Set();const saveOpen=()=>{};
const clubOf=t=>String(((t.lines||{}).club)||(((t.lines||{}).su||{}).club)||"").trim();
const slotsOf=tid=>D.slots.filter(s=>s.team_id===tid).sort((a,b)=>((a.weekday+6)%7)-((b.weekday+6)%7)||String(a.start_time).localeCompare(String(b.start_time)));
const slotLabel=s=>`${DAYN[s.weekday]} ${s.start_time}${s.end_time?"–"+s.end_time:""}`;
/* Wiederholung (SQL-Teil 15): w1 jede Woche, w2 alle 2 Wochen, m monatlich (gleicher Wochentag wie das erste Datum); «einmalig» = Einheit ohne Slot */
const REPN={once:"einmalig",w1:"wöchentlich",w2:"alle 2 Wochen",m:"monatlich"},ORDN=["ersten","zweiten","dritten","vierten","letzten"];
const repShort=s=>{const r=s.repeat||"w1";return r==="w1"?"":REPN[r]||""};
function repText(r,date){if(!date)return "";const d=CZW.parseDk(date),wd=DAYL[d.getDay()];
  if(r==="once")return `nur am ${fmtD(d)}`;if(r==="w2")return `alle 2 Wochen am ${wd}`;if(r==="m")return `jeden ${ORDN[Math.min(4,Math.ceil(d.getDate()/7)-1)]} ${wd} im Monat`;return `jeden ${wd}`}
/* Felder «Wiederholung, Datum, bis» für beide Dialoge */
function repFieldsHTML(r,date,until){const lock=SQLV<15&&!DEMO;
  return `<div class="row2"><label>Wiederholung<select data-f="rep">${["once","w1","w2","m"].map(k=>`<option value="${k}" ${k===r?"selected":""} ${lock&&(k==="w2"||k==="m")?"disabled":""}>${esc(REPN[k])}</option>`).join("")}</select></label>
    <label><span data-dl="once">Datum</span><span data-dl="rep">Erstes Training</span><input type="date" data-f="date" value="${esc(date||"")}"></label></div>
    <p class="hint reptxt" data-reptxt></p>
    ${lock?`<p class="hint">«Alle 2 Wochen», «monatlich» und «bis» brauchen den SQL-Teil 15 (⚙ Einstellungen).</p>`:`<label data-until>bis (optional, z. B. Saisonende)<input type="date" data-f="until" value="${esc(until||"")}"></label>`}`}
function bindRep(d){const v=k=>d.querySelector(`[data-f=${k}]`);const up=()=>{const r=v("rep").value,once=r==="once";
    d.querySelectorAll("[data-dl]").forEach(x=>x.hidden=(x.dataset.dl==="once")!==once);const u=d.querySelector("[data-until]");if(u)u.hidden=once;
    d.querySelectorAll("[data-only-rep]").forEach(x=>x.hidden=once);d.querySelector("[data-reptxt]").textContent=repText(r,v("date").value)};
  v("rep").addEventListener("change",up);v("date").addEventListener("input",up);v("date").addEventListener("change",up);up();return up}
/* Slot aus den Dialogfeldern bauen und speichern */
async function storeSlot(old,tid,f){const row={id:old?old.id:uid(),team_id:tid,title:f.title,weekday:CZW.parseDk(f.date).getDay(),start_time:f.start||"17:30",end_time:f.end||null,place:f.place||null,players:f.players,active:old?f.active:true};
  if(SQLV>=15||DEMO){row.repeat=f.rep;row.start_date=old&&!old.start_date&&f.rep==="w1"&&!f.dateTouched?null:f.date;row.end_date=f.until||null}
  const r=await sb.from("slots").upsert(row);if(r.error){alert("Nicht gespeichert: "+r.error.message);return null}
  if(old)Object.assign(old,row);else D.slots.push(row);return row}
/* Datum, an dem ein bestehender Slot in der angezeigten Woche liegt (für Slots ohne erstes Datum) */
const slotDateInWeek=x=>CZW.dk(CZW.addDays(UI.week,(x.weekday+6)%7));
const teamsOfPlayer=pid=>myTeams().filter(t=>D.tp.some(x=>x.team_id===t.id&&x.player_id===pid));
async function addPlayer(tid,pid){if(D.tp.some(x=>x.team_id===tid&&x.player_id===pid))return true;const r=await sb.from("team_players").insert({team_id:tid,player_id:pid});
  if(r.error){alert("Konnte den Spieler nicht hinzufügen: "+r.error.message);return false}D.tp.push({team_id:tid,player_id:pid});if(!D.wel[pid])await loadWellness();toast(first(pname(pid))+" → "+teamById(tid).name);return true}
async function removePlayer(tid,pid){if(!confirm(pname(pid)+" aus «"+teamById(tid).name+"» entfernen?"))return false;const r=await sb.from("team_players").delete().eq("team_id",tid).eq("player_id",pid);
  if(r.error){alert(r.error.message);return false}D.tp=D.tp.filter(x=>!(x.team_id===tid&&x.player_id===pid));return true}
async function updTeam(tid,v){const t=teamById(tid);Object.assign(t,v);const r=await sb.from("teams").update(v).eq("id",tid);if(r.error)toast("Nicht gespeichert: "+r.error.message);else toast("gespeichert ✓")}
/* Neue Gruppe (Verein, Verband …): Name, bestehende Teams hineinnehmen und/oder gleich ein neues Team anlegen */
function newGroupDlg(){const T=myTeams().slice().sort((a,b)=>a.name.localeCompare(b.name,"de",{numeric:true}));
  dlg(`<h2>Neue Gruppe</h2><p class="hint">Eine Gruppe ist ein Verein, ein Verband (z. B. UVSGA), eine Auswahl oder eine andere Gruppe. Darin ordnest du deine Teams.</p>
    <div class="form"><label>Name der Gruppe<input data-f="gname" placeholder="z. B. UHC Davos, UVSGA, Auswahl GR"></label>
    ${T.length?`<fieldset><legend>Bestehende Teams in die Gruppe nehmen</legend><div class="pick2 gpick">${T.map(t=>`<label class="chk"><input type="checkbox" data-gt="${esc(t.id)}"> ${esc(t.name)}${clubOf(t)?` <span class="hint">(${esc(clubOf(t))})</span>`:""}</label>`).join("")}</div></fieldset>`:""}
    <label>Neues Team in der Gruppe <span class="hint">optional</span><input data-f="tname" placeholder="z. B. U16, Damen, U18 Auswahl"></label>
    <label>Art des neuen Teams<select data-f="kind">${kindOpts("team")}</select></label></div>
    ${SQLV<14&&!DEMO?`<p class="hint">Die Gruppe wird erst mit SQL-Teil 14 gespeichert (⚙ Einstellungen).</p>`:""}
    <p class="hint err" data-f="err" hidden></p><div class="acts"><button type="button" class="btn primary" data-ok>Gruppe anlegen</button></div>`,d=>{const v=k=>d.querySelector(`[data-f=${k}]`);
    d.querySelector("[data-ok]").addEventListener("click",async()=>{const g=v("gname").value.trim(),tn=v("tname").value.trim();const ids=[...d.querySelectorAll("[data-gt]:checked")].map(x=>x.dataset.gt);
      const err=t=>{const e=v("err");e.textContent=t;e.hidden=false};
      if(!g)return err("Bitte einen Namen für die Gruppe eingeben.");if(!ids.length&&!tn)return err("Wähle mindestens ein bestehendes Team oder gib ein neues Team ein.");
      for(const id of ids){const t=teamById(id);const lines=Object.assign({},t.lines||{},{club:g});if(DEMO)t.lines=lines;else if(SQLV>=14)await updTeam(id,{lines})}
      if(tn){const t={id:uid(),name:tn,kind:v("kind").value,color:COLORS[myTeams().length%COLORS.length],phase:"saison",created_by:me.id};if(SQLV>=14||DEMO)t.lines={club:g};
        const r=await sb.from("teams").insert(t);if(r.error){err("Konnte das Team nicht anlegen: "+r.error.message);return}
        D.teams.push(t);if(!D.tc.some(x=>x.team_id===t.id&&x.coach_id===me.id))D.tc.push({team_id:t.id,coach_id:me.id})}
      CLUBX.delete(g);d.close();location.hash="#teams";render();toast("Gruppe «"+g+"» angelegt ✓")})})}
function newTeamDlg(group){group=group||"";dlg(`<h2>Neues Team</h2><div class="form"><label>Name<input data-f="name" placeholder="z. B. RLZ Davos, U16, Montagsgruppe"></label>
     ${groupField(group)}
     <label>Art<select data-f="kind">${kindOpts("team")}</select></label></div>
     <div class="acts"><button type="button" class="btn primary" data-ok>Anlegen</button></div>`,d=>{
    d.querySelector("[data-ok]").addEventListener("click",async()=>{const name=d.querySelector("[data-f=name]").value.trim();if(!name)return;
      const t={id:uid(),name,kind:d.querySelector("[data-f=kind]").value,color:COLORS[myTeams().length%COLORS.length],phase:"saison",created_by:me.id};
      const club=d.querySelector("[data-f=club]").value.trim();if(club&&(SQLV>=14||DEMO))t.lines={club};
      const r=await sb.from("teams").insert(t);if(r.error){alert("Konnte das Team nicht anlegen: "+r.error.message);return}
      D.teams.push(t);if(!D.tc.some(x=>x.team_id===t.id&&x.coach_id===me.id))D.tc.push({team_id:t.id,coach_id:me.id});OPEN.add(t.id);saveOpen();d.close();location.hash="#teams";render()})})}
/* ---------- Spiele einer Mannschaft von swissunihockey.ch (Coach) ----------
   Verbindung in teams.lines.su = {id, name, club, clubId, t}. Spiele als team_sessions kind «spiel» mit extra.su = Spiel-ID (neu laden aktualisiert Datum, Zeit, Ort). */
async function setTeamSu(t,su){t.lines=Object.assign({},t.lines||{},{su:{id:su.id,name:su.name,club:su.club,clubId:su.clubId,t:0}});if(DEMO||SQLV<14)return;
  const r=await sb.from("teams").update({lines:t.lines}).eq("id",t.id);if(r.error)toast("Nicht gespeichert: "+r.error.message)}
async function importGames(t,silent){const su=t&&(t.lines||{}).su;if(!su)return;let games;
  try{games=await CZW.suTeamGames(su)}catch(e){if(!silent)toast("swissunihockey.ch ist gerade nicht erreichbar ("+(e&&e.message||e)+")");return}
  const out=[];const end=s=>{const m=toMin(s);if(m==null)return null;const e=m+120;return String(Math.floor(e/60)%24).padStart(2,"0")+":"+String(e%60).padStart(2,"0")};
  games.forEach(g=>{let x=D.ses.find(y=>y.team_id===t.id&&y.extra&&y.extra.su===g.id);const title=g.opp?"Spiel gegen "+g.opp:(g.home+" – "+g.away);
    if(!x){x={id:uid(),team_id:t.id,slot_id:null,players:teamPlayers(t.id),guests:[],plan:[],notes:"",planned_rpe:null,cancelled:false,kind:"spiel",extra:{}};D.ses.push(x)}
    Object.assign(x,{date:g.d,start_time:g.s||null,end_time:g.s?end(g.s):null,title,place:g.place||null,kind:"spiel"});x.extra=Object.assign({},x.extra,{su:g.id,home:g.home,away:g.away,league:g.league||"",res:g.res||"",gf:g.gf,ga:g.ga});out.push(x)});
  /* Liga/Gruppe für die Tabelle: die häufigste aus den Spielen */
  const cnt=new Map();games.forEach(g=>{if(g.lg){const k=JSON.stringify(g.lg);cnt.set(k,(cnt.get(k)||0)+1)}});const best=[...cnt.entries()].sort((a,b)=>b[1]-a[1])[0];
  const lgName=(games.find(g=>g.league)||{}).league||"";
  t.lines=Object.assign({},t.lines,{su:Object.assign({},su,{t:Date.now(),lg:best?JSON.parse(best[0]):su.lg||null,league:lgName||su.league||""})});
  if(!DEMO){if(out.length){const r=await sb.from("team_sessions").upsert(out.map(sesRow));if(r.error){toast("Spiele nicht gespeichert: "+r.error.message);return}}
    await sb.from("teams").update({lines:t.lines}).eq("id",t.id)}
  if(!silent)toast(out.length?out.length+" Spiele geladen ✓":"Keine Spiele gefunden")}
/* beim Öffnen: verbundene Teams höchstens alle 12 h still aktualisieren */
async function autoImportGames(){for(const t of myTeams()){const su=(t.lines||{}).su;if(su&&(!su.t||Date.now()-su.t>12*36e5))await importGames(t,true)}}
/* Gruppe eines Teams: Verein, Verband (z. B. UVSGA), Auswahl oder jede andere Gruppe – gespeichert in teams.lines.club */
function groupField(v){const L=[...new Set(myTeams().map(clubOf).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"de",{numeric:true}));
  return `<label>Gruppe <span class="hint">Verein, Verband oder andere Gruppe</span><input data-f="club" list="clubList" value="${esc(v||"")}" placeholder="z. B. UHC Davos, UVSGA, Auswahl GR"></label><datalist id="clubList">${L.map(c=>`<option value="${esc(c)}">`).join("")}</datalist>`}
/* Teams nach Gruppe (Verein, Verband …) gruppiert, auf- und zuklappbar, mit «+» für ein neues Team der Gruppe; ohne Gruppen eine einfache Liste */
function clubsHTML(teams){const by=new Map();teams.forEach(t=>{const c=clubOf(t);if(!by.has(c))by.set(c,[]);by.get(c).push(t)});
  const keys=[...by.keys()].sort((a,b)=>!a?1:!b?-1:a.localeCompare(b,"de",{numeric:true}));
  if(keys.length===1&&!keys[0])return `<p class="hint">Tipp: Teamnamen antippen, um das Team zu bearbeiten und einer Gruppe zuzuordnen (Verein, Verband wie UVSGA oder andere Gruppe).</p><div class="teams">${teams.map(teamHTML).join("")}</div>`;
  return keys.map(k=>`<details class="club" data-club="${esc(k)}" ${CLUBX.has(k)?"":"open"}><summary><b>${esc(k||"Ohne Gruppe")}</b><span class="hint">${by.get(k).length} ${by.get(k).length===1?"Team":"Teams"}</span><button type="button" class="grpadd" data-act="new-team" data-club="${esc(k)}" aria-label="${k?"Neues Team in dieser Gruppe":"Neues Team ohne Gruppe"}" title="${k?"Neues Team in dieser Gruppe":"Neues Team ohne Gruppe"}">+</button><span class="chev" aria-hidden="true">›</span></summary><div class="teams">${by.get(k).map(teamHTML).join("")}</div></details>`).join("")}
/* Team bearbeiten: Name, Gruppe, Art, Saisonphase, Farbe */
function teamEditDlg(tid){const t=teamById(tid);if(!t)return;let color=t.color||COLORS[0];
  dlg(`<h2>Team bearbeiten</h2><div class="form"><label>Name<input data-f="name" value="${esc(t.name)}"></label>
    ${groupField(clubOf(t))}
    <div class="row2"><label>Art<select data-f="kind">${kindOpts(t.kind)}</select></label>
    <label>Saisonphase<select data-f="phase">${PHASES.map(([k,n])=>`<option value="${k}" ${(t.phase||"saison")===k?"selected":""}>${esc(n)}</option>`).join("")}</select></label></div>
    <fieldset><legend>Farbe</legend><div class="colors">${COLORS.map(c=>`<button type="button" class="cbtn" data-c="${c}" style="background:${c}" aria-pressed="${color===c}" aria-label="Farbe ${c}"></button>`).join("")}</div></fieldset></div>
    ${SQLV<14&&!DEMO?`<p class="hint">Die Gruppe wird erst mit SQL-Teil 14 gespeichert (⚙ Einstellungen).</p>`:""}
    <div class="acts"><button type="button" class="btn ghost danger" data-del>Team löschen</button><button type="button" class="btn primary" data-ok>Speichern</button></div>`,d=>{const v=k=>d.querySelector(`[data-f=${k}]`);
    d.querySelector("[data-del]").addEventListener("click",async()=>{if(await deleteTeam(tid))d.close()});
    d.querySelectorAll("[data-c]").forEach(b=>b.addEventListener("click",()=>{color=b.dataset.c;d.querySelectorAll("[data-c]").forEach(x=>x.setAttribute("aria-pressed",x===b))}));
    d.querySelector("[data-ok]").addEventListener("click",async()=>{const name=v("name").value.trim()||t.name;const club=v("club").value.trim();
      const patch={name,kind:v("kind").value,phase:v("phase").value,color};if(SQLV>=14||DEMO)patch.lines=Object.assign({},t.lines||{},{club});
      if(DEMO)Object.assign(t,patch);else await updTeam(tid,patch);d.close();viewTeams()})})}
/* Resultate: die letzten 5 Spiele mit Resultat, dazu das nächste Spiel */
function gameRes(x){const e=x.extra||{};if(!e.res)return "";const w=e.gf!=null&&e.ga!=null?(e.gf>e.ga?"win":e.gf<e.ga?"loss":"draw"):"";return `<span class="tag res ${w}">${esc(e.res)}</span>`}
function resultsHTML(t){const g=D.ses.filter(x=>x.team_id===t.id&&x.kind==="spiel"&&x.extra&&x.extra.su).sort((a,b)=>(a.date+(a.start_time||"")).localeCompare(b.date+(b.start_time||"")));
  const today=CZW.dk(new Date()),done=g.filter(x=>x.extra.res).slice(-5).reverse(),next=g.find(x=>x.date>=today&&!x.extra.res);
  const row=x=>{const d=CZW.parseDk(x.date);return `<li><a href="#s/${esc(x.id)}"><span class="ud">${esc(DAYN[d.getDay()])} ${fmtD(d)}</span><span class="un">${esc(x.title||"Spiel")}</span>${gameRes(x)}</a></li>`};
  return done.length||next?`<ul class="resl">${next?`<li class="next"><a href="#s/${esc(next.id)}"><span class="ud">${esc(DAYN[CZW.parseDk(next.date).getDay()])} ${fmtD(CZW.parseDk(next.date))}</span><span class="un">${esc(next.title||"Spiel")}</span><span class="tag">${esc(next.start_time||"")}</span></a></li>`:""}${done.map(row).join("")}</ul>`:""}
/* Tabelle der Gruppe von swissunihockey.ch (Liga/Gruppe aus den Spielen) */
async function tableDlg(t){const su=(t.lines||{}).su||{};const lg=su.lg;
  if(!lg){alert("Für dieses Team ist noch keine Liga bekannt. Bitte zuerst «Spiele neu laden».");return}
  dlg(`<h2>Tabelle</h2><p class="hint">${esc(su.club+" – "+su.name)}${su.league?" · "+esc(su.league):""}</p><div data-tb><p class="hint">Tabelle wird geladen …</p></div>`,async d=>{const box=d.querySelector("[data-tb]");
    try{const j=await CZW.suGet(`rankings?season=${encodeURIComponent(lg.season)}&league=${encodeURIComponent(lg.league)}&game_class=${encodeURIComponent(lg.game_class)}&group=${encodeURIComponent(lg.group)}`);
      const data=(j&&j.data)||{};const H=(data.headers||[]).map(h=>h.text||"");const rows=[];(data.regions||[]).forEach(r=>(r.rows||[]).forEach(x=>rows.push(x)));(data.rows||[]).forEach(x=>rows.push(x));
      const txt=c=>c==null?"":Array.isArray(c.text)?c.text.filter(x=>x!=null).join(" "):typeof c.text==="string"?c.text:"";const words=(su.club+" "+su.name).toLowerCase().split(/\s+/).filter(w=>w.length>2);
      box.innerHTML=rows.length?`<div class="mxwrap"><table class="mx rank">${H.length?`<thead><tr>${H.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead>`:""}<tbody>${rows.map(r=>{const T=(r.cells||[]).map(txt);const me2=words.filter(w=>T.join(" ").toLowerCase().includes(w)).length>=Math.min(2,words.length);
        return `<tr class="${me2?"me":""}">${T.map(x=>`<td>${esc(x)}</td>`).join("")}</tr>`}).join("")}</tbody></table></div>`:`<p class="empty">Keine Tabelle gefunden.</p>`}
    catch(e){box.innerHTML=`<p class="empty">Die Tabelle ist gerade nicht erreichbar (${esc(String(e&&e.message||e))}). Falls das so bleibt: Die Supabase-Funktion «swissunihockey» muss neu bereitgestellt werden (siehe Einstellungen).</p>`}})}
function teamHTML(t){const ps=teamPlayers(t.id).sort((a,b)=>ZORD[stOf(a).z]-ZORD[stOf(b).z]||byName(a,b)),cs=teamCoaches(t.id),sl=slotsOf(t.id).filter(x=>x.active!==false);
  return `<details class="team" data-tid="${esc(t.id)}" style="--tc:${esc(t.color||"var(--accent)")}" ${OPEN.has(t.id)?"open":""}>
   <summary><span class="tsw"></span><span class="tsm"><b class="tnm" role="button" tabindex="0" data-act="edit-team" data-tid="${esc(t.id)}" title="Team bearbeiten">${esc(t.name)} <span class="ed" aria-hidden="true">✎</span></b><span>${esc(KINDN[t.kind]||"Team")} · ${esc((PHASES.find(x=>x[0]===(t.phase||"saison"))||[,""])[1])} · ${ps.length} Spieler · ${sl.length} Trainings/Woche</span></span>${zBar(ps)}<span class="chev" aria-hidden="true">›</span></summary>
   <div class="tbody">
    <div class="tsec"><h3>Spieler <span class="cnt">${ps.length}</span></h3>
     <div class="pchips2">${ps.map(p=>`<span class="pc">${dot(stOf(p).z)}<span>${esc(pname(p))}</span><button type="button" data-act="rmp" data-tid="${esc(t.id)}" data-pid="${esc(p)}" aria-label="${esc(pname(p))} entfernen">✕</button></span>`).join("")||`<span class="hint">Noch keine Spieler.</span>`}</div>
     <p><button type="button" class="btn sm primary" data-act="pick" data-tid="${esc(t.id)}">Spieler auswählen (${D.players.length} registriert)</button></p>
     <label class="search"><span class="sr">Spieler hinzufügen</span><input type="search" data-psearch="${esc(t.id)}" placeholder="+ Spieler hinzufügen: Name suchen …" autocomplete="off"></label><div class="hits" data-hits="${esc(t.id)}"></div></div>
    <div class="tsec"><h3>Spiele <span class="hint">swissunihockey.ch</span></h3>${(()=>{const su=(t.lines||{}).su;const n=D.ses.filter(x=>x.team_id===t.id&&x.kind==="spiel"&&x.extra&&x.extra.su).length;
      return su?`<p><b>${esc(su.club+" – "+su.name)}</b> · ${n} Spiele${su.t?` · geladen ${esc(new Date(su.t).toLocaleDateString("de-CH"))}`:""}</p>${resultsHTML(t)}<p><button type="button" class="btn sm primary" data-act="su-load" data-tid="${esc(t.id)}">Spiele neu laden</button> <button type="button" class="btn sm" data-act="su-table" data-tid="${esc(t.id)}">Tabelle</button> <button type="button" class="btn sm ghost" data-act="su-link" data-tid="${esc(t.id)}">Andere Mannschaft</button></p>`
        :`<p class="hint">Verbinde das Team mit seiner Mannschaft bei swissunihockey.ch: Alle Spiele der Saison (Anpfiff, Halle, Gegner) kommen dann automatisch als Spiele in die Planung – auch in den Plan der Spieler.</p><p><button type="button" class="btn sm primary" data-act="su-link" data-tid="${esc(t.id)}"${SQLV<14&&!DEMO?" disabled":""}>Mit swissunihockey.ch verbinden</button></p>`})()}</div>
    <div class="tsec"><h3>Trainings</h3>
     <div class="slotl">${sl.map(x=>`<button type="button" class="slotb" data-act="slot" data-tid="${esc(t.id)}" data-sid="${esc(x.id)}"><b>${esc(slotLabel(x))}</b> ${esc(x.title)}${repShort(x)?` <i class="rep">${esc(repShort(x))}</i>`:""}<span>${(x.players||[]).length} Spieler${x.place?" · "+esc(x.place):""}</span></button>`).join("")}
      <button type="button" class="slotb add" data-act="new-slot" data-tid="${esc(t.id)}">+ Training</button></div>
     ${slotsOf(t.id).some(x=>x.active===false)?`<p class="hint">Pausiert: ${slotsOf(t.id).filter(x=>x.active===false).map(x=>`<button type="button" class="linkb" data-act="slot" data-tid="${esc(t.id)}" data-sid="${esc(x.id)}">${esc(slotLabel(x)+" "+x.title)}</button>`).join(", ")}</p>`:""}</div>
    <details class="tset"><summary>Einstellungen und Coaches</summary><div class="form">
     <div class="row3"><label>Name<input data-tf="name" data-tid="${esc(t.id)}" value="${esc(t.name)}"></label>
      <label>Art<select data-tf="kind" data-tid="${esc(t.id)}">${kindOpts(t.kind)}</select></label>
      <label>Saisonphase<select data-tf="phase" data-tid="${esc(t.id)}">${PHASES.map(([k,n])=>`<option value="${k}" ${(t.phase||"saison")===k?"selected":""}>${esc(n)}</option>`).join("")}</select></label></div>
     <div class="colors" role="group" aria-label="Farbe">${COLORS.map(c=>`<button type="button" class="cbtn" data-act="color" data-tid="${esc(t.id)}" data-color="${c}" style="background:${c}" aria-pressed="${(t.color||COLORS[0])===c}" aria-label="Farbe ${c}"></button>`).join("")}</div>
     <div><b class="lbl">Coaches</b> ${cs.map(c=>`<span class="pc"><span>${esc(cname(c))}${c===me.id?" (ich)":""}</span>${cs.length>1?`<button type="button" data-act="rmc" data-tid="${esc(t.id)}" data-cid="${esc(c)}" aria-label="Coach entfernen">✕</button>`:""}</span>`).join(" ")}</div>
     ${D.coaches.filter(c=>!cs.includes(c.coach_id)).length?`<label>Coach hinzufügen<select data-addcoach="${esc(t.id)}"><option value="">– wählen –</option>${D.coaches.filter(c=>!cs.includes(c.coach_id)).map(c=>`<option value="${esc(c.coach_id)}">${esc(c.name)}</option>`).join("")}</select></label>`:""}
     <p><button type="button" class="btn ghost sm" data-act="del-team" data-tid="${esc(t.id)}">Team löschen</button></p></div></details>
   </div></details>`}
/* Alle registrierten Spieler als Liste mit Häkchen: wer angekreuzt ist, ist im Team */
function pickPlayersDlg(tid){const t=teamById(tid),cur=new Set(teamPlayers(tid));const L=D.players.slice().sort((a,b)=>(a.name||a.email||"").localeCompare(b.name||b.email||"","de",{numeric:true}));
  dlg(`<h2>Spieler für ${esc(t.name)}</h2><p class="hint">Alle Spieler, die sich in der App registriert haben. Ankreuzen = im Team.</p>
    <label class="search"><span class="sr">Suchen</span><input type="search" data-q placeholder="Spieler suchen …" autocomplete="off"></label>
    <div class="btnrow"><button type="button" class="btn sm" data-all>alle</button><button type="button" class="btn sm" data-none>keine</button><span class="hint" data-cnt></span></div>
    ${L.length?`<div class="checks pick2">${L.map(p=>`<label class="chk" data-n="${esc(((p.name||"")+" "+(p.email||"")).toLowerCase())}"><input type="checkbox" data-p="${esc(p.player_id)}" ${cur.has(p.player_id)?"checked":""}> ${dot(stOf(p.player_id).z)} <span>${esc(p.name||p.email)}</span>${teamsOfPlayer(p.player_id).filter(x=>x.id!==tid).map(x=>`<small class="hint">${esc(x.name)}</small>`).join("")}</label>`).join("")}</div>`
      :`<p class="empty">Noch keine Spieler registriert. Spieler registrieren sich unter «Start».</p>`}
    <div class="acts"><button type="button" class="btn primary" data-ok>Speichern</button></div>`,d=>{
    const boxes=[...d.querySelectorAll("[data-p]")],cnt=()=>{const el=d.querySelector("[data-cnt]");if(el)el.textContent=boxes.filter(b=>b.checked).length+" ausgewählt"};cnt();
    d.querySelector(".dlg-in").addEventListener("change",cnt);
    d.querySelector("[data-q]").addEventListener("input",e=>{const q=e.target.value.trim().toLowerCase();d.querySelectorAll("label[data-n]").forEach(l=>l.hidden=!!q&&!l.dataset.n.includes(q))});
    d.querySelector("[data-all]").addEventListener("click",()=>{boxes.forEach(b=>{if(!b.closest("label").hidden)b.checked=true});cnt()});
    d.querySelector("[data-none]").addEventListener("click",()=>{boxes.forEach(b=>{if(!b.closest("label").hidden)b.checked=false});cnt()});
    d.querySelector("[data-ok]").addEventListener("click",async()=>{const want=new Set(boxes.filter(b=>b.checked).map(b=>b.dataset.p));
      const add=[...want].filter(id=>!cur.has(id)),rm=[...cur].filter(id=>!want.has(id));
      if(rm.length&&!confirm(rm.length+" Spieler aus «"+t.name+"» entfernen?"))return;
      if(add.length){const r=await sb.from("team_players").insert(add.map(id=>({team_id:tid,player_id:id})));if(r.error){alert("Konnte die Spieler nicht hinzufügen: "+r.error.message);return}add.forEach(id=>D.tp.push({team_id:tid,player_id:id}))}
      for(const id of rm){const r=await sb.from("team_players").delete().eq("team_id",tid).eq("player_id",id);if(r.error){alert(r.error.message);return}D.tp=D.tp.filter(x=>!(x.team_id===tid&&x.player_id===id))}
      d.close();OPEN.add(tid);saveOpen();toast((add.length||rm.length)?`${t.name}: +${add.length} / −${rm.length}`:"Keine Änderung");render()})})}
function viewTeams(openId){if(openId){OPEN.add(openId);saveOpen()}const teams=myTeams(),mine=myTeamIds();const other=D.teams.filter(t=>!mine.has(t.id));
  const assigned=new Set(D.tp.filter(x=>mine.has(x.team_id)).map(x=>x.player_id));const free=D.players.filter(p=>!assigned.has(p.player_id)).sort((a,b)=>(a.name||"").localeCompare(b.name||"","de",{numeric:true}));
  main().innerHTML=tabs("teams")+`<div class="bar"><div class="btnrow"><button type="button" class="btn primary sm" data-act="new-team">+ Team</button><button type="button" class="btn sm" data-act="new-group">+ Gruppe</button>${teams.length?`<button type="button" class="btn sm" data-act="open-all">Alle aufklappen</button><button type="button" class="btn sm" data-act="close-all">Alle zuklappen</button>`:""}</div></div>
   ${teams.length?clubsHTML(teams):`<section class="card"><p class="empty">Noch kein Team. Ein Team kann ein Leistungszentrum, ein Vereinsteam, eine Auswahl eines Verbands oder eine Trainingsgruppe sein. Mehrere Coaches können dasselbe Team planen.</p></section>`}
   ${teams.length&&free.length?`<section class="card"><header><h2>Ohne Team <span class="cnt">${free.length}</span></h2><span class="hint">Registrierte Spieler, die in keinem deiner Teams sind</span></header>
     <ul class="freel">${free.map(p=>`<li>${dot(stOf(p.player_id).z)}<span class="pn">${esc(p.name||p.email)}</span><select data-assign="${esc(p.player_id)}" aria-label="Team zuweisen"><option value="">Team zuweisen …</option>${teams.map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("")}</select></li>`).join("")}</ul></section>`:""}
   ${other.length?`<section class="card"><header><h2>Andere Teams</h2></header><p class="hint">Teams anderer Coaches. Möchtest du mitplanen? Ein Coach des Teams kann dich hinzufügen.</p>
      <ul class="plain">${other.map(t=>`<li><b>${esc(t.name)}</b> <span class="hint">${teamCoaches(t.id).map(c=>esc(cname(c))).join(", ")}</span></li>`).join("")}</ul></section>`:""}`;
  const m=main();
  m.querySelectorAll("details.team").forEach(d=>d.addEventListener("toggle",()=>{d.open?OPEN.add(d.dataset.tid):OPEN.delete(d.dataset.tid);saveOpen()}));
  m.querySelectorAll("details.club").forEach(d=>d.addEventListener("toggle",()=>{d.open?CLUBX.delete(d.dataset.club):CLUBX.add(d.dataset.club)}));
  m.querySelectorAll(".tnm").forEach(el=>el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();teamEditDlg(el.dataset.tid)}}));
  m.querySelectorAll("[data-tf]").forEach(el=>el.addEventListener("change",()=>{const v=el.value.trim();if(!v)return;updTeam(el.dataset.tid,{[el.dataset.tf]:v}).then(()=>{if(el.dataset.tf!=="name")viewTeams()})}));
  m.querySelectorAll("[data-psearch]").forEach(inp=>inp.addEventListener("input",()=>{const tid=inp.dataset.psearch,hits=m.querySelector(`[data-hits="${tid}"]`),q=inp.value.trim().toLowerCase();if(!q){hits.innerHTML="";return}
    const ps=teamPlayers(tid);const L=D.players.filter(p=>!ps.includes(p.player_id)&&((p.name||"")+" "+(p.email||"")).toLowerCase().includes(q)).slice(0,8);
    hits.innerHTML=L.length?L.map(p=>`<button type="button" class="hit" data-act="addp" data-tid="${esc(tid)}" data-pid="${esc(p.player_id)}">+ ${esc(p.name||p.email)}</button>`).join(""):`<p class="hint">Kein Spieler gefunden.</p>`}));
  m.querySelectorAll("[data-assign]").forEach(sel=>sel.addEventListener("change",async()=>{if(!sel.value)return;if(await addPlayer(sel.value,sel.dataset.assign)){OPEN.add(sel.value);saveOpen();viewTeams()}}));
  m.querySelectorAll("[data-addcoach]").forEach(sel=>sel.addEventListener("change",async()=>{const tid=sel.dataset.addcoach,cid=sel.value;if(!cid)return;const r=await sb.from("team_coaches").insert({team_id:tid,coach_id:cid});
    if(r.error){alert("Konnte den Coach nicht hinzufügen: "+r.error.message);return}D.tc.push({team_id:tid,coach_id:cid});viewTeams()}));
  m.onclick=async e=>{const b=e.target.closest("[data-act]");if(!b||!m.contains(b))return;const a=b.dataset.act,tid=b.dataset.tid;
    if(a==="new-team"){e.preventDefault();newTeamDlg(b.dataset.club)}
    else if(a==="new-group")newGroupDlg();
    else if(a==="open-all"){teams.forEach(t=>OPEN.add(t.id));CLUBX.clear();saveOpen();viewTeams()}else if(a==="close-all"){OPEN.clear();saveOpen();viewTeams()}
    else if(a==="pick")pickPlayersDlg(tid);
    else if(a==="addp"){if(await addPlayer(tid,b.dataset.pid)){viewTeams();const i=main().querySelector(`[data-psearch="${tid}"]`);i&&i.focus()}}
    else if(a==="rmp"){if(await removePlayer(tid,b.dataset.pid))viewTeams()}
    else if(a==="slot")slotDlg(tid,D.slots.find(x=>x.id===b.dataset.sid));else if(a==="new-slot")slotDlg(tid,null);
    else if(a==="edit-team"){e.preventDefault();teamEditDlg(tid);return}
    else if(a==="su-table")tableDlg(teamById(tid));
    else if(a==="su-link"){const t=teamById(tid),su=(t.lines||{}).su;CZW.openSuSetup(null,{cur:su?[su]:[],onPick:async arr=>{const pick=arr[arr.length-1];if(!pick)return;await setTeamSu(t,pick);await importGames(t);viewTeams()}})}
    else if(a==="su-load"){b.disabled=true;importGames(teamById(tid)).then(()=>viewTeams())}
    else if(a==="color"){await updTeam(tid,{color:b.dataset.color});viewTeams()}
    else if(a==="rmc"){const cid=b.dataset.cid;if(!confirm((cid===me.id?"Dich selbst":cname(cid))+" als Coach entfernen?"))return;const r=await sb.from("team_coaches").delete().eq("team_id",tid).eq("coach_id",cid);
      if(r.error){alert(r.error.message);return}D.tc=D.tc.filter(x=>!(x.team_id===tid&&x.coach_id===cid));viewTeams()}
    else if(a==="del-team")deleteTeam(tid)}}
/* Team löschen (mit allen Trainings, Spielen und Plänen; die Spielerkonten bleiben) */
async function deleteTeam(tid){const t=teamById(tid);if(!t)return false;
  if(!confirm(`Team «${t.name}» mit allen Trainings, Spielen und Plänen löschen? Die Spieler und ihre Konten bleiben erhalten.`))return false;
  if(!DEMO){const r=await sb.from("teams").delete().eq("id",tid);if(r.error){alert("Konnte das Team nicht löschen: "+r.error.message);return false}}
  D.teams=D.teams.filter(x=>x.id!==tid);D.tc=D.tc.filter(x=>x.team_id!==tid);D.tp=D.tp.filter(x=>x.team_id!==tid);D.slots=D.slots.filter(x=>x.team_id!==tid);D.ses=D.ses.filter(x=>x.team_id!==tid);
  if(UI.team===tid){UI.team="all";try{saveUI()}catch(e){}}toast("Team «"+t.name+"» gelöscht");viewTeams();return true}

/* ---------- Trainings: alle wiederkehrenden Trainings, Spieler per Häkchen zuweisen ---------- */
let slotSaveT={};
function saveSlot(x){clearTimeout(slotSaveT[x.id]);slotSaveT[x.id]=setTimeout(async()=>{const r=await sb.from("slots").upsert(x);if(r.error)toast("Nicht gespeichert: "+r.error.message)},500)}
let pastDays=28,trFilter="kommend";
function viewTrainings(){const teams=myTeams().filter(t=>UI.team==="all"||t.id===UI.team);
  const up=[];for(let i=0;i<14;i++){const d=CZW.addDays(sod(new Date()),i);sessionsOn(d,UI.team).forEach(x=>up.push(x))}
  /* vergangene Einheiten: neueste zuerst, «Ältere anzeigen» bis Saisonbeginn */
  const past=[],ss=seasonStart(CZW.dk(new Date()));for(let i=1;i<=pastDays;i++){const d=CZW.addDays(sod(new Date()),-i);if(CZW.dk(d)<ss&&i>28)break;sessionsOn(d,UI.team).slice().reverse().forEach(x=>past.push(x))}
  const upItem=x=>{const d=CZW.parseDk(x.date),R=x.kind==="spiel"||x.cancelled||x.date<CZW.dk(new Date())?null:recommend(x),t=teamById(x.team_id);
       return `<li><a href="#s/${esc(skey(x))}" style="--tc:${esc((t&&t.color)||"var(--accent)")}"><span class="ud"><b>${esc(DAYN[d.getDay()])}</b> ${fmtD(d)}</span><span class="un"><b>${esc(x.title||"Training")}</b><small>${esc(t?t.name:"")} · ${esc(x.start_time||"")}</small></span>
         <span class="um">${x.players.length+(x.guests||[]).length} Spieler ${zBar(x.players)}${x.kind==="spiel"?`<span class="tag game">Spiel</span>`:x.kind==="lehrgang"?`<span class="tag camp">Lehrgang</span>`:""}${x.cancelled?`<span class="tag off">fällt aus</span>`:""}${R&&R.level!=null?`<span class="rc lv${R.level}">${esc(R.name)}</span>`:""}${R==null&&(x.plan||[]).length?`<span class="tag">Ablauf ✓</span>`:""}</span></a></li>`};
  main().innerHTML=tabs("trainings")+teamChips()+
   sqlBanner(15)+`<div class="bar"><div class="chips" role="group" aria-label="Anzeige">${[["kommend","Kommend"],["vergangen","Vergangen"],["serien","Serien"]].map(([k,n])=>`<button type="button" class="chip" data-tf="${k}" aria-pressed="${trFilter===k}">${n}</button>`).join("")}</div></div>`+
   (trFilter!=="serien"?"":
   (teams.length?teams.map(t=>{const sl=slotsOf(t.id).filter(x=>x.active!==false);const ps=[...new Set([...teamPlayers(t.id),...sl.flatMap(x=>x.players||[])])].sort(byName);
    return `<section class="card tmx" style="--tc:${esc(t.color||"var(--accent)")}"><header><h2><span class="tsw"></span>${esc(t.name)}</h2><button type="button" class="btn sm" data-act="new-slot" data-tid="${esc(t.id)}">+ Training</button></header>
     ${sl.length&&ps.length?`<div class="mxwrap"><table class="mx"><thead><tr><th class="mxp">Spieler</th>${sl.map(x=>`<th><button type="button" class="linkb" data-act="slot" data-tid="${esc(t.id)}" data-sid="${esc(x.id)}"><b>${esc(slotLabel(x))}</b><span>${esc(x.title)}</span>${repShort(x)?`<i class="rep">${esc(repShort(x))}</i>`:""}</button></th>`).join("")}</tr>
        <tr class="mxall"><th class="mxp"><span class="hint">alle / keine</span></th>${sl.map(x=>`<th><button type="button" class="mini" data-act="all" data-sid="${esc(x.id)}" aria-label="alle eintragen">✓</button><button type="button" class="mini" data-act="none" data-sid="${esc(x.id)}" aria-label="alle austragen">–</button></th>`).join("")}</tr></thead>
       <tbody>${ps.map(p=>`<tr><th class="mxp"><span class="ln">${dot(stOf(p).z)}<span>${esc(pname(p))}</span>${teamPlayers(t.id).includes(p)?"":`<span class="hint">extern</span>`}</span></th>${sl.map(x=>`<td><input type="checkbox" data-sid="${esc(x.id)}" data-pid="${esc(p)}" ${(x.players||[]).includes(p)?"checked":""} aria-label="${esc(pname(p))} – ${esc(x.title)}"></td>`).join("")}</tr>`).join("")}</tbody>
       <tfoot><tr><th class="mxp">Total</th>${sl.map(x=>`<td data-cnt="${esc(x.id)}">${(x.players||[]).length}</td>`).join("")}</tr></tfoot></table></div>`
      :`<p class="empty">${sl.length?"Noch keine Spieler im Team – unter «Teams» zuweisen.":"Noch keine Trainings. Zum Beispiel «Montagstraining», Montag 17:30–19:00."}</p>`}</section>`}).join("")
    :`<section class="card"><p class="empty">Noch kein Team. <a class="btn sm primary" href="#teams">Team anlegen</a></p></section>`))+
   (trFilter!=="kommend"?"":`<section class="card"><header><h2>Nächste 14 Tage</h2><span class="hint">Pro Datum ein- und austragen: Einheit antippen</span></header>
     ${up.length?`<ul class="upl">${up.map(upItem).join("")}</ul>`:`<p class="empty">Keine Einheiten in den nächsten 14 Tagen.</p>${teams.length?`<p><button type="button" class="btn sm primary" id="newTr">+ Training anlegen</button></p>`:""}`}</section>`)+
   (trFilter!=="vergangen"?"":`<section class="card"><header><h2>Vergangene Trainings</h2><span class="hint">Neueste zuerst</span></header>
     ${past.length?`<ul class="upl past">${past.map(upItem).join("")}</ul>`:`<p class="empty">Keine vergangenen Einheiten in dieser Zeit.</p>`}
     ${CZW.dk(CZW.addDays(new Date(),-pastDays))>ss?`<p><button type="button" class="btn sm" id="morePast">Ältere anzeigen</button></p>`:""}</section>`);
  const m=main();bindTeamChips(viewTrainings);
  const mp=$("#morePast");if(mp)mp.addEventListener("click",()=>{pastDays+=28;viewTrainings()});
  m.querySelectorAll("[data-tf]").forEach(b=>b.addEventListener("click",()=>{trFilter=b.dataset.tf;viewTrainings()}));
  const nt=$("#newTr");if(nt)nt.addEventListener("click",()=>newSessionDlg(CZW.dk(new Date())));
  m.querySelectorAll(".mx input[type=checkbox]").forEach(cb=>cb.addEventListener("change",()=>{const x=D.slots.find(y=>y.id===cb.dataset.sid);const p=cb.dataset.pid;
    x.players=cb.checked?[...new Set([...(x.players||[]),p])]:(x.players||[]).filter(y=>y!==p);m.querySelector(`[data-cnt="${x.id}"]`).textContent=x.players.length;saveSlot(x)}));
  m.onclick=e=>{const b=e.target.closest("[data-act]");if(!b||!m.contains(b))return;const a=b.dataset.act;
    if(a==="slot")slotDlg(b.dataset.tid,D.slots.find(x=>x.id===b.dataset.sid));else if(a==="new-slot")slotDlg(b.dataset.tid,null);
    else if(a==="all"||a==="none"){const x=D.slots.find(y=>y.id===b.dataset.sid);const tbl=b.closest("table");const ids=[...tbl.querySelectorAll(`input[data-sid="${x.id}"]`)].map(c=>c.dataset.pid);
      x.players=a==="all"?[...new Set([...(x.players||[]),...ids])]:(x.players||[]).filter(y=>!ids.includes(y));saveSlot(x);viewTrainings()}}}
function teamChips(){const teams=myTeams();if(UI.team!=="all"&&!teams.some(t=>t.id===UI.team))UI.team="all";
  return teams.length>1?`<div class="bar"><div class="chips" role="group" aria-label="Team">${[["all","Alle Teams"],...teams.map(t=>[t.id,t.name])].map(([k,n])=>`<button type="button" class="chip" data-team="${esc(k)}" aria-pressed="${UI.team===k}">${esc(n)}</button>`).join("")}</div></div>`:""}
function bindTeamChips(fn){main().querySelectorAll("[data-team]").forEach(b=>b.addEventListener("click",()=>{UI.team=b.dataset.team;saveUI();fn()}))}

/* ---------- Spieler: alle Spieler auf einen Blick ---------- */
function viewPlayers(){const F=viewPlayers.F=viewPlayers.F||{q:"",f:"all"};const mine=myTeamIds();const inMine=new Set(D.tp.filter(x=>mine.has(x.team_id)).map(x=>x.player_id));
  let L=D.players.slice();if(F.f==="mine")L=L.filter(p=>inMine.has(p.player_id));else if(F.f==="free")L=L.filter(p=>!inMine.has(p.player_id));else if(F.f==="warn")L=L.filter(p=>["r","o","y"].includes(stOf(p.player_id).z));
  if(F.q)L=L.filter(p=>((p.name||"")+" "+(p.email||"")).toLowerCase().includes(F.q));
  L.sort((a,b)=>ZORD[stOf(a.player_id).z]-ZORD[stOf(b.player_id).z]||(a.name||"").localeCompare(b.name||"","de",{numeric:true}));
  const teams=myTeams();
  main().innerHTML=tabs("spieler")+`<div class="bar"><div class="chips" role="group" aria-label="Filter">${[["all","Alle registrierten"],["mine","In meinen Teams"],["free","Ohne Team"],["warn","Mit Warnung"]].map(([k,n])=>`<button type="button" class="chip" data-f="${k}" aria-pressed="${F.f===k}">${esc(n)}</button>`).join("")}</div>
     <label class="search pq"><span class="sr">Spieler suchen</span><input type="search" id="pq" value="${esc(F.q)}" placeholder="Spieler suchen …" autocomplete="off"></label></div>
   <section class="card"><header><h2>Spieler <span class="cnt">${L.length}</span></h2><span class="hint">Kritische zuerst · Belastung = letzte 7 Tage im Vergleich zum 4-Wochen-Schnitt · Präsenz = Trainings der letzten 8 Wochen</span></header>
   ${L.length?`<div class="ltwrap"><table class="pt"><thead><tr><th>Spieler</th><th>Teams</th><th>Morgen-Check</th><th>Belastung</th><th>Präsenz</th><th>Beschwerden</th><th></th></tr></thead><tbody>
    ${L.map(p=>{const id=p.player_id,st=stOf(id),lr=st.lr||{};const tms=teamsOfPlayer(id);const last=st.last;
      return `<tr><th><span class="ln">${dot(st.z)}<span>${esc(p.name||p.email)}</span></span>${st.why&&st.why.length&&st.z!=="g"?`<small class="why">${esc(st.why.slice(0,2).join(" · "))}</small>`:""}</th>
       <td>${tms.map(t=>`<span class="tchip" style="--tc:${esc(t.color||"var(--accent)")}">${esc(t.name)}</span>`).join("")}${teams.length?`<select data-assign="${esc(id)}" aria-label="Team zuweisen"><option value="">+ Team</option>${teams.filter(t=>!tms.includes(t)).map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("")}</select>`:""}</td>
       <td>${st.z==="x"?`<span class="hint">teilt nicht</span>`:st.ago==null?`<span class="hint">–</span>`:st.ago===0&&last?`<span class="mc">E ${last.en} · MK ${last.so} · ${last.sleepMin?esc(CZW.fmtDur(last.sleepMin)):""}</span>`:`<span class="hint">${st.ago===1?"gestern":"vor "+st.ago+" Tagen"}</span>`}</td>
       <td>${lr.q!=null?`<span class="qv q-${lr.q>1.5?"r":lr.q>1.3?"o":lr.q>=.8?"g":"n"}">${Math.round(lr.q*100)} %</span>`:`<span class="hint">–</span>`}</td>
       <td>${(()=>{const pr=presence(id);const ab=D.abs.filter(a=>a.player_id===id).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
         return pr.exp?`<span class="qv q-${pr.q>=.85?"g":pr.q>=.7?"o":"r"}" title="${esc(ab.map(a=>fmtD(CZW.parseDk(a.date))+" "+(ABSN[a.reason]||a.reason)+(a.note?": "+a.note:"")).join("\n"))}">${Math.round(pr.q*100)} %</span><small class="hint"> ${pr.here}/${pr.exp}${pr.ab?` · ${pr.ab} abgem.`:""}</small>`:`<span class="hint">–</span>`})()}</td>
       <td>${(st.open||[]).map(c=>`<span class="czw-chip czw-${CZW.painZone(CZW.lastScore(c)||0)}">${esc(CZW.compLabel(c))} <b>${CZW.lastScore(c)||0}/10</b></span>`).join("")||`<span class="hint">–</span>`}</td>
       <td>${DEMO?"":`<a class="btn sm" href="../stats/?p=${encodeURIComponent(id)}&n=${encodeURIComponent(p.name||"")}">Stats</a>`}</td></tr>`}).join("")}</tbody></table></div>`:`<p class="empty">Keine Spieler für diesen Filter.</p>`}</section>`;
  const m=main();
  m.querySelectorAll("[data-f]").forEach(b=>b.addEventListener("click",()=>{F.f=b.dataset.f;viewPlayers()}));
  $("#pq").addEventListener("input",e=>{F.q=e.target.value.trim().toLowerCase();clearTimeout(viewPlayers._t);viewPlayers._t=setTimeout(()=>{viewPlayers();const q=$("#pq");q.focus();q.setSelectionRange(q.value.length,q.value.length)},250)});
  m.querySelectorAll("[data-assign]").forEach(sel=>sel.addEventListener("change",async()=>{if(!sel.value)return;if(await addPlayer(sel.value,sel.dataset.assign))viewPlayers()}))}

function slotDlg(tid,s,date0){const ps=teamPlayers(tid).sort(byName);const sel=new Set(s?s.players||[]:ps);
  const date=s?(s.start_date||slotDateInWeek(s)):(date0||CZW.dk(new Date()));
  dlg(`<h2>${s?"Training bearbeiten":"Neues Training"}</h2><div class="form"><label>Titel<input data-f="title" value="${esc(s?s.title:"Training")}"></label>
    ${repFieldsHTML(s?s.repeat||"w1":"w1",date,s?s.end_date:"")}
    <div class="row2"><label>Beginn<input type="time" data-f="start" value="${esc(s?s.start_time:"17:30")}"></label><label>Ende<input type="time" data-f="end" value="${esc(s?s.end_time||"":"19:00")}"></label></div>
    <label>Ort<input data-f="place" value="${esc(s?s.place||"":"")}" placeholder="z. B. Halle Davos"></label>
    <fieldset><legend><span data-dl="rep">Stammbesetzung</span><span data-dl="once">Teilnehmer</span> <span class="hint">(${ps.length} Spieler im Team)</span></legend>${ps.length?`<div class="checks">${ps.map(p=>`<label class="chk"><input type="checkbox" data-p="${esc(p)}" ${sel.has(p)?"checked":""}> ${esc(pname(p))}</label>`).join("")}</div>`:`<p class="hint">Zuerst Spieler zum Team hinzufügen.</p>`}</fieldset>
    ${s?`<label class="chk" data-only-rep><input type="checkbox" data-f="active" ${s.active!==false?"checked":""}> aktiv (in der Woche anzeigen)</label>`:""}</div>
    <div class="acts"><button type="button" class="btn primary" data-ok>Speichern</button>${s?`<button type="button" class="btn ghost" data-del>Löschen</button>`:""}</div>`,d=>{
    const v=k=>d.querySelector(`[data-f=${k}]`);bindRep(d);let touched=false;v("date").addEventListener("input",()=>touched=true);
    d.querySelector("[data-ok]").addEventListener("click",async()=>{const f={rep:v("rep").value,date:v("date").value,dateTouched:touched,until:v("until")?v("until").value:"",title:v("title").value.trim()||"Training",
        start:v("start").value,end:v("end").value,place:v("place").value.trim(),players:[...d.querySelectorAll("[data-p]:checked")].map(x=>x.dataset.p),active:v("active")?v("active").checked:true};
      if(!f.date){v("date").focus();return}
      if(f.until&&f.until<f.date){alert("«bis» liegt vor dem ersten Training.");return}
      if(f.rep==="once"){await makeOnce(tid,f,s);d.close();render();return}
      if(await storeSlot(s,tid,f)){d.close();render()}});
    const del=d.querySelector("[data-del]");if(del)del.addEventListener("click",async()=>{if(!confirm("Dieses wiederkehrende Training löschen? Bereits geplante Einheiten bleiben erhalten."))return;
      const r=await sb.from("slots").delete().eq("id",s.id);if(r.error){alert(r.error.message);return}D.slots=D.slots.filter(x=>x.id!==s.id);D.ses.forEach(x=>{if(x.slot_id===s.id)x.slot_id=null});d.close();render()})})}
/* «einmalig»: eine Einheit an einem Datum; aus einem bestehenden wiederkehrenden Training wird der Slot gelöscht */
async function makeOnce(tid,f,old){
  if(old){if(!confirm("Das wiederkehrende Training wird gelöscht und nur noch einmal am gewählten Datum angelegt. Bereits geplante Einheiten bleiben erhalten."))return;
    const r=await sb.from("slots").delete().eq("id",old.id);if(r.error){alert(r.error.message);return}D.slots=D.slots.filter(x=>x.id!==old.id);D.ses.forEach(x=>{if(x.slot_id===old.id)x.slot_id=null})}
  const ex=old&&D.ses.find(x=>x.team_id===tid&&x.date===f.date&&x.title===old.title&&!x.slot_id);
  const x=ex||{virtual:true,kind:"training",team_id:tid,slot_id:null,date:f.date,guests:[],plan:[],notes:"",planned_rpe:null,cancelled:false,extra:{}};
  Object.assign(x,{title:f.title,start_time:f.start,end_time:f.end,place:f.place,players:f.players});saveSession(x);toast("Einmaliges Training angelegt ✓")}

/* ---------- Training planen ---------- */
function weekTrained(s,ids){const w0=wstart(CZW.parseDk(s.date)),end=CZW.parseDk(s.date);const agg={},tags={};let gym=0;
  ids.forEach(id=>{const w=D.wel[id];if(!w)return;Object.values(w.rpe||{}).forEach(r=>{if(!r||r.skip||r.rpe==null||!r.d)return;const d=CZW.parseDk(r.d);if(d<w0||d>end)return;
    const g=r.d+"|"+(r.n||"")+"|"+(r.src||"");const a=agg[g]=agg[g]||{d:r.d,n:r.n||"Training",src:r.src,ids:new Set(),rpe:[],min:[],tags:{}};a.ids.add(id);a.rpe.push(+r.rpe);a.min.push(+r.min||0);
    if(r.src==="gym")gym++;(r.tags||[]).forEach(t=>{a.tags[t]=(a.tags[t]||0)+1;tags[t]=(tags[t]||0)+1})})});
  const team=D.ses.filter(x=>x!==s&&x.id!==s.id&&!x.cancelled&&x.date>=CZW.dk(w0)&&x.date<=s.date&&(x.date<s.date||(x.start_time||"")<(s.start_time||""))&&x.players.some(p=>ids.includes(p)));
  return {list:Object.values(agg).sort((a,b)=>a.d.localeCompare(b.d)),tags,gym,team}}
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;

function pRowHTML(id,on,ab){const st=stOf(id),d=st.last,fresh=st.ago!=null&&st.ago<=1;const zl=v=>v>=4?"g":v===3?"y":"r";
  const chip=(l,v,z)=>`<span class="czw-chip czw-${z}">${esc(l)} <b>${esc(v)}</b></span>`;
  let det="";if(st.z==="x")det=`<span class="hint">teilt nicht</span>`;else if(!d&&!(st.open||[]).length)det=`<span class="hint">noch kein Morgen-Check</span>`;
  else{if(d&&fresh)det+=(d.sleepMin?chip("Schlaf",CZW.fmtDur(d.sleepMin),d.sleepMin>=480?"g":d.sleepMin>=420?"y":"r"):"")+chip("Energie",d.en+"/5",zl(d.en))+chip("Muskelkater",d.so+"/5",zl(d.so))+chip("Stimmung",d.mo+"/5",zl(d.mo));
    else if(st.ago!=null)det+=`<span class="hint">letzter Check vor ${st.ago} Tagen</span>`;
    (st.open||[]).forEach(c=>{const sc=CZW.lastScore(c)||0;det+=`<span class="czw-chip czw-${CZW.painZone(sc)}">${esc(CZW.compLabel(c))} <b>${sc}/10</b></span>`});
    const lr=st.lr||{};if(lr.q!=null)det+=`<span class="czw-chip czw-${lr.q>1.5?"r":lr.q>1.3?"y":"g"}">Belastung <b>${Math.round(lr.q*100)} %</b></span>`}
  return `<li class="pr${on?"":" out"}${ab?" abs":""}"><label class="tog"><input type="checkbox" data-in="${esc(id)}" ${on?"checked":""}><span class="sr">${esc(pname(id))} dabei</span></label>${dot(st.z)}
    <div class="pm"><span class="pn">${esc(pname(id))}${ab?` <span class="tag off">abgemeldet · ${esc(ABSN[ab.reason]||ab.reason)}</span>`:""}</span>${on&&st.why&&st.why.length&&st.z!=="g"?`<span class="why">${esc(st.why.join(" · "))}</span>`:""}${on?`<div class="pchips">${det}</div>`:""}</div></li>`}

function viewSession(k){const s=getSession(k);if(!s){main().innerHTML=`<p><a class="back" href="#woche">← Woche</a></p><p class="empty">Training nicht gefunden.</p>`;return}
  const t=teamById(s.team_id),d=CZW.parseDk(s.date),pool=[...new Set([...teamPlayers(s.team_id),...s.players])];
  const on=s.players.slice().sort((a,b)=>ZORD[stOf(a).z]-ZORD[stOf(b).z]||byName(a,b)),off=pool.filter(p=>!s.players.includes(p)).sort(byName);
  const wt=weekTrained(s,s.players),dur=durOf(s),pm=planMin(s),c=zCounts(s.players);
  const sharing=s.players.filter(id=>D.wel[id]);const lrs=sharing.map(id=>stOf(id).lr&&stOf(id).lr.q).filter(q=>q!=null);
  const avgK=k=>{const v=sharing.map(id=>{const x=stOf(id);return x.ago!=null&&x.ago<=1&&x.last?x.last[k]:null}).filter(v=>v!=null);return v.length?Math.round(avg(v)*10)/10:null};
  main().innerHTML=`<p class="topline"><a class="back" href="#woche">← Woche</a><span id="saved" class="saved" aria-live="polite"></span></p>
  <section class="card head" style="--tc:${esc((t&&t.color)||"var(--accent)")}">
    <div class="eyebrow">${esc(t?t.name:"")} · <span>${esc(DAYL[d.getDay()])}</span> ${fmtD(d)}${s.kind==="spiel"?" · Spiel":s.kind==="lehrgang"?" · Lehrgang":s.slot_id?"":" · Einzeltraining"}${(()=>{const md=mdInfo(s);return md.label?" · "+esc(md.label):""})()}</div>
    <input class="ttl" data-s="title" value="${esc(s.title||"Training")}" aria-label="Titel">
    <div class="row3"><label>Beginn<input type="time" data-s="start_time" value="${esc(s.start_time||"")}"></label><label>Ende<input type="time" data-s="end_time" value="${esc(s.end_time||"")}"></label><label>Ort<input data-s="place" value="${esc(s.place||"")}"></label></div>
    ${s.kind==="spiel"||s.kind==="lehrgang"?`<label class="dl">Datum<input type="date" data-s="date" value="${esc(s.date)}"></label>`:(()=>{const sl=s.slot_id&&D.slots.find(x=>x.id===s.slot_id);
      return `<div class="repbox" id="repBox">${repFieldsHTML(sl?sl.repeat||"w1":"once",sl?(sl.start_date||s.date):s.date,sl?sl.end_date||"":"")}
        <div class="btnrow"><button type="button" class="btn primary sm" id="repSave">Speichern</button><span class="hint">${sl?"Wiederholung, Zeit und Ort gelten für alle Termine dieser Serie.":"Wird es wiederkehrend, ist dieses Training der erste Termin."}</span></div></div>`})()}
    <div class="acts"><a class="btn primary" href="#p/${esc(skey(s))}">Präsentieren (iPad)</a><label class="chk"><input type="checkbox" data-s="cancelled" ${s.cancelled?"checked":""}> fällt aus</label>
      ${moreMenu(`<button type="button" id="print">Drucken (A4)</button>${s.slot_id?"":`<button type="button" id="delSes" class="danger">Löschen</button>`}`)}</div></section>
  <div class="cols"><div class="col">
  <section class="card"><header><h2>Teilnehmer <span class="cnt">${s.players.length+s.guests.length-absOf(s).filter(a=>s.players.includes(a.player_id)).length}</span></h2>${zBar(s.players)}<button type="button" class="btn sm" id="teamsBtn">Teams einteilen</button></header>
    ${(()=>{const A=absOf(s);return A.length?`<div class="absl"><b>Abgemeldet (${A.length})</b><ul>${A.map(a=>`<li><b>${esc(pname(a.player_id))}</b> <span class="tag off">${esc(ABSN[a.reason]||a.reason)}</span>${a.note?` <span class="hint">«${esc(a.note)}»</span>`:""}</li>`).join("")}</ul></div>`:""})()}
    ${teamsHTML(s)}
    ${(()=>{const h=sessionLinesHTML(s,false);if(!h)return "";const own=s.extra&&hasLines(s.extra.lines),t=teamById(s.team_id);
      return `<details class="ldet" open><summary>${own?`Linien dieses Trainings${t&&!sameLines(linesFrom(s.extra.lines),linesOf(t))?` <button type="button" class="btn sm" id="takeL">fürs Team übernehmen</button>`:""}`:`Linien <a href="#linien" class="hint">bearbeiten</a>`} <button type="button" class="btn sm" id="pdfS">📄 PDF</button></summary><p class="hint">Linien vom letzten Training. Grau = nicht im Training. Position antippen zum Ersetzen.</p>${h}</details>`})()}
    ${penRecHTML(s)}
    ${s.players.length?`<div class="sum">${c.r?`<span class="sumi z-r">${c.r} kritisch</span>`:""}${c.o?`<span class="sumi z-o">${c.o} Achtung</span>`:""}${c.y?`<span class="sumi z-y">${c.y} beobachten</span>`:""}${c.g?`<span class="sumi z-g">${c.g} gut</span>`:""}${c.n+c.x?`<span class="sumi z-n">${c.n+c.x} ohne Daten</span>`:""}</div>
      <p class="hint">${["en","so","mo"].map(k=>{const v=avgK(k);return v==null?"":`<span>Ø ${esc(CZW.LIKSHORT[k])} <b>${v}/5</b></span>`}).filter(Boolean).join("<span> · </span>")}${lrs.length?`<span> · </span><span>Ø Belastung 7 Tage <b>${Math.round(avg(lrs)*100)} %</b> vom Schnitt</span>`:""}</p>`:""}
    <ul class="plist big">${on.map(id=>pRowHTML(id,true,absOf(s).find(a=>a.player_id===id))).join("")}</ul>
    ${off.length?`<details class="offl"><summary>Nicht dabei (${off.length})</summary><ul class="plist big">${off.map(id=>pRowHTML(id,false)).join("")}</ul></details>`:""}
    <div class="addrow"><label class="search"><span class="sr">Weitere Spieler</span><input type="search" id="xSearch" placeholder="Weiteren Spieler eintragen …" autocomplete="off"></label><div id="xHits" class="hits"></div></div>
    <div class="guests">${s.guests.map((g,i)=>`<span class="gchip">${esc(g.name)} <span class="hint">Gast</span><button type="button" data-rmg="${i}" aria-label="Gast entfernen">✕</button></span>`).join("")}
      <span class="gadd"><input id="gName" placeholder="Gast ohne Konto (Name)"><button type="button" class="btn sm" id="gAdd">+ Gast</button></span></div></section>
  <section class="card"><header><h2>Diese Woche schon trainiert</h2><span class="hint">seit Montag, laut Spielern</span></header>
    ${Object.keys(wt.tags).length||wt.gym?`<div class="tagsum">${Object.entries(wt.tags).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<span class="tg">${esc(CZW.TAGN[k]||k)} <b>${n}×</b></span>`).join("")}${wt.gym?`<span class="tg">Gym <b>${wt.gym}×</b></span>`:""}</div>`:""}
    ${wt.list.length?`<ul class="wlist">${wt.list.map(a=>`<li><span class="wd">${esc(DAYN[CZW.parseDk(a.d).getDay()])}</span><span class="wn">${esc(a.n)}${Object.keys(a.tags).length?`<small>${Object.keys(a.tags).map(x=>esc(CZW.TAGN[x]||x)).join(" · ")}</small>`:""}</span><span class="wr">${a.ids.size} Sp. · RPE Ø ${Math.round(avg(a.rpe)*10)/10} · ${Math.round(avg(a.min))}′</span></li>`).join("")}</ul>`
      :`<p class="empty">Noch nichts bewertet diese Woche. Spieler bewerten ihre Trainings (auch Vereinstrainings) im Morgen-Check oder in Stats.</p>`}
    ${wt.team.length?`<h3>In deinen Teams geplant</h3><ul class="wlist">${wt.team.map(x=>`<li><span class="wd">${esc(DAYN[CZW.parseDk(x.date).getDay()])}</span><span class="wn">${esc(x.title||"Training")} <small>${esc((teamById(x.team_id)||{}).name||"")}${x.plan.length?" · "+esc(blockCats(x).join(" · ")):""}</small></span><span class="wr">${x.players.filter(p=>s.players.includes(p)).length} Sp.${x.planned_rpe!=null?" · RPE "+x.planned_rpe:""}</span></li>`).join("")}</ul>`:""}</section>
  </div><div class="col">
  ${s.kind==="lehrgang"?progHTML(s)+fbSecHTML(s):s.kind==="spiel"?progHTML(s)+callHTML(s):""}
  <section class="card"${s.kind==="spiel"?" hidden":""}><header><h2>${s.kind==="lehrgang"?"Ablauf der Trainings":"Ablauf"}</h2><span class="hint" id="pmin">${pm} ${dur?`von ${dur} Min.`:"Min."}</span></header>
    <ol class="blocks" id="blocks">${blocksHTML(s)}</ol>
    <div class="btnrow"><button type="button" class="btn primary" id="gen">🎲 Training generieren</button><button type="button" class="btn" id="addDrill">+ Unihockey-Übung</button><button type="button" class="btn" id="addEx">+ Gym / Athletik</button><button type="button" class="btn" id="addFree">+ Freier Block</button></div></section>
  <section class="card"><header><h2>Geplante Intensität</h2></header><div id="rec">${recHTML(s)}</div>
    <div class="rpe"><input type="range" min="0" max="10" step="1" data-s="planned_rpe" value="${s.planned_rpe==null?5:s.planned_rpe}" aria-label="Geplante Anstrengung 0–10"><output id="rpeOut">${s.planned_rpe==null?"–":s.planned_rpe+" · "+esc(CZW.RPE[s.planned_rpe])}</output></div>
    <label>Notizen<textarea data-s="notes" rows="3" placeholder="Ziele, Material, Hinweise …">${esc(s.notes||"")}</textarea></label></section>
  </div></div>`;
  $("#printArea").innerHTML=printHTML(s);
  const m=main();
  m.querySelectorAll("[data-s]").forEach(el=>{const f=el.dataset.s;const ev=el.type==="checkbox"||el.type==="date"?"change":"input";el.addEventListener(ev,()=>{
    let v=el.type==="checkbox"?el.checked:el.value;if(f==="planned_rpe"){v=+v;$("#rpeOut").textContent=v+" · "+CZW.RPE[v]}if(f==="title"||f==="place")v=String(v);
    if(f==="date"&&!v)return;s[f]=v;saveSession(s);if(f==="planned_rpe"||f==="end_time"||f==="start_time")updRec(s);if(f==="start_time")$("#blocks").innerHTML=blocksHTML(s);if(f==="cancelled"||f==="date")viewSession(skey(s))})});
  bindPenRec(s);bindRepBox(s);if(s.kind==="lehrgang"){bindProg(s);bindFb(s)}else if(s.kind==="spiel"){bindProg(s);bindCall(s)}
  const ps2=$("#pdfS");if(ps2)ps2.addEventListener("click",e=>{e.preventDefault();const t=teamById(s.team_id),L=sesLines(s);if(t&&L){const d=CZW.parseDk(s.date);linesPDF(t,L,{present:s.players,sub:`${s.title||"Training"} · ${DAYL[d.getDay()]} ${fmtD(d)}${d.getFullYear()}`})}});
  const tl=$("#takeL");if(tl)tl.addEventListener("click",e=>{e.preventDefault();takeLines(s);viewSession(skey(s))});
  const ld=m.querySelector("details.ldet");if(ld){const go=e=>{const g=e.target.closest("[data-slot]");if(!g||!ld.contains(g)||g.dataset.st)return;e.preventDefault();replaceDlg(s,+g.dataset.line,g.dataset.slot)};
    ld.addEventListener("click",go);ld.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" ")go(e)})}
  m.querySelectorAll("[data-in]").forEach(cb=>cb.addEventListener("change",()=>{const id=cb.dataset.in;s.players=cb.checked?[...new Set([...s.players,id])]:s.players.filter(x=>x!==id);saveSession(s);viewSession(skey(s))}));
  const xs=$("#xSearch"),xh=$("#xHits");xs.addEventListener("input",()=>{const q=xs.value.trim().toLowerCase();if(!q){xh.innerHTML="";return}
    const L=D.players.filter(p=>!pool.includes(p.player_id)&&((p.name||"")+" "+(p.email||"")).toLowerCase().includes(q)).slice(0,8);
    xh.innerHTML=L.length?L.map(p=>`<button type="button" class="hit" data-x="${esc(p.player_id)}">+ ${esc(p.name||p.email)}</button>`).join(""):`<p class="hint">Kein Spieler gefunden. Ohne Konto: als Gast eintragen.</p>`;
    xh.querySelectorAll("[data-x]").forEach(b=>b.addEventListener("click",async()=>{s.players=[...new Set([...s.players,b.dataset.x])];saveSession(s);await loadWellness();viewSession(skey(s))}))});
  const gAdd=()=>{const n=$("#gName").value.trim();if(!n)return;s.guests=[...s.guests,{name:n}];saveSession(s);viewSession(skey(s));$("#gName")&&$("#gName").focus()};
  $("#gAdd").addEventListener("click",gAdd);$("#gName").addEventListener("keydown",e=>{if(e.key==="Enter")gAdd()});
  m.querySelectorAll("[data-rmg]").forEach(b=>b.addEventListener("click",()=>{s.guests=s.guests.filter((_,i)=>i!==+b.dataset.rmg);saveSession(s);viewSession(skey(s))}));
  bindBlocks(s);updRec(s);
  $("#addDrill").addEventListener("click",()=>drillPicker(s));$("#gen").addEventListener("click",()=>genDlg(s));$("#teamsBtn").addEventListener("click",()=>splitDlg(s));$("#addEx").addEventListener("click",()=>exPicker(s));
  $("#addFree").addEventListener("click",()=>{s.plan.push({k:"frei",t:"",min:10});saveSession(s);refreshBlocks(s);const ins=m.querySelectorAll("[data-bt]");ins.length&&ins[ins.length-1].focus()});
  $("#print").addEventListener("click",()=>{if(saveS)flushSave();window.print()});
  const del=$("#delSes");if(del)del.addEventListener("click",async()=>{if(!confirm("Dieses Einzeltraining löschen?"))return;if(!s.virtual&&s.id){clearTimeout(saveT);saveS=null;const r=await sb.from("team_sessions").delete().eq("id",s.id);if(r.error){alert(r.error.message);return}}
    D.ses=D.ses.filter(x=>x!==s);location.hash="#woche"})}

/* Empfehlung: wie streng soll dieses Training sein? Aus Bereitschaft, Belastung der Woche und dem Vortag der Teilnehmer.
   Bewusst einfache, nachvollziehbare Regeln (Gründe werden angezeigt). Kein Ersatz für das Gespräch mit den Spielern. */
/* Spieltag: Tage bis zum nächsten / seit dem letzten Spiel der Teilnehmer (Spiele in der Planung, kind = spiel) */
function mdInfo(s){if(s.kind==="spiel")return {label:"Spieltag",next:0,prev:0};const d0=CZW.parseDk(s.date);
  const games=D.ses.filter(x=>x.kind==="spiel"&&!x.cancelled&&x!==s&&(x.team_id===s.team_id||x.players.some(p=>s.players.includes(p))));
  /* Spiele der Teilnehmer von swissunihockey.ch (von den Spielern gewählt, in wellness_state.su) */
  s.players.forEach(id=>(((D.wel[id]||{}).su||{}).games||[]).forEach(g=>games.push({date:g.d})));
  const diff=x=>Math.round((CZW.parseDk(x.date)-d0)/864e5);
  const nx=games.map(diff).filter(v=>v>=0&&v<=6).sort((a,b)=>a-b)[0],pv=games.map(diff).filter(v=>v<0&&v>=-3).sort((a,b)=>b-a)[0];
  const label=nx===0?"Spiel am selben Tag":nx!=null?"MD−"+nx:pv!=null?"MD+"+(-pv):"";return {label,next:nx,prev:pv==null?null:-pv}}
/* Wochenbelastung der Gruppe (Ø pro Spieler) für die letzten Wochen vor diesem Training */
function groupWeeks(s,ids,n){const w0=wstart(CZW.parseDk(s.date));return [...Array(n)].map((_,i)=>{const a=CZW.addDays(w0,-7*(n-i)),b=CZW.addDays(a,7);
  return avg(ids.map(id=>CZW.loads(D.wel[id]).filter(x=>{const d=CZW.parseDk(x.d);return d>=a&&d<b}).reduce((t,x)=>t+x.load,0)))||0})}
function recommend(s){const ids=s.players.filter(id=>D.wel[id]);const n=ids.length;const why=[],warn=[];
  if(s.kind==="spiel")return {level:null,why:["Spiel: keine Trainingsempfehlung. Nach dem Spiel bewerten die Spieler Einsatz und Anstrengung."],warn};
  const md=mdInfo(s),t=teamById(s.team_id)||{},phase=t.phase||"saison";
  if(!n&&md.next==null&&md.prev==null)return {level:null,why:["Keine Daten: Die Teilnehmer teilen noch keinen Morgen-Check."],warn};
  if(!n)return mdOnly(s,md);
  const S=ids.map(id=>stOf(id));const c={r:0,o:0,y:0,g:0,n:0};S.forEach(x=>c[x.z]=(c[x.z]||0)+1);
  const fresh=S.filter(x=>x.ago!=null&&x.ago<=1&&x.last);const av=k=>avg(fresh.map(x=>x.last[k]).filter(v=>v!=null));
  const en=av("en"),so=av("so"),sl=avg(fresh.map(x=>x.last.sleepMin).filter(Boolean));const qs=S.map(x=>x.lr&&x.lr.q).filter(q=>q!=null);const q=avg(qs);
  const yest=CZW.dk(CZW.addDays(CZW.parseDk(s.date),-1));const hardY=ids.filter(id=>Object.values(D.wel[id].rpe||{}).some(r=>r&&r.d===yest&&!r.skip&&+r.rpe>=7)).length;
  /* Training in 2+ Tagen: heutiges Befinden zählt noch nicht (Prognose nur aus Spieltag und Wochenbelastung) */
  const ahead=Math.round((CZW.parseDk(s.date)-sod(new Date()))/864e5),now=ahead<=1;
  const bad=(c.r+c.o)/n;let lv=2;/* 0 Regeneration · 1 leicht · 2 normal · 3 streng · 4 kurz und scharf (MD−1) */
  let mdCap=null;
  if(md.next===0){lv=0;why.push("Spiel am selben Tag: höchstens kurze Aktivierung, sonst Pause")}
  else if(md.next===1){mdCap=4;why.push("Spiel morgen (MD−1): kurz und scharf, Aktivierung, Standards – kein Muskelkater erzeugen")}
  else if(md.prev===1){lv=0;why.push("Spiel gestern (MD+1): Regeneration, Mobilität, Technik locker")}
  else if(md.next===2){lv=Math.min(lv,2);why.push("Spiel in 2 Tagen (MD−2): mittel, Taktik und kurze Schnelligkeit, frisch bleiben")}
  else if(md.next===3||md.next===4){why.push(`Spiel in ${md.next} Tagen (MD−${md.next}): Hauptbelastung der Woche möglich (Kraft, intensive Spielformen)`)}
  if(phase!=="saison"&&n){const W=groupWeeks(s,ids,3);if(W.every(v=>v>0)&&W[1]>=W[0]&&W[2]>=W[1]){lv=Math.min(lv,1);why.push("3 Wochen in Folge gesteigert: Entlastungswoche einplanen (30–40 % weniger Umfang)")}}
  if(now&&bad>=.3){lv=Math.min(lv,1);why.push(`${c.r+c.o} von ${n} Spielern mit Ampel orange oder rot`)}
  if(now&&en!=null&&en<=2.5){lv=Math.min(lv,1);why.push(`Energie tief (Ø ${Math.round(en*10)/10}/5)`)}
  if(now&&so!=null&&so<=2.5){lv=Math.min(lv,1);why.push(`viel Muskelkater (Ø ${Math.round(so*10)/10}/5)`)}
  if(now&&sl!=null&&sl<420){lv=Math.min(lv,1);why.push(`wenig Schlaf (Ø ${CZW.fmtDur(Math.round(sl))})`)}
  if(ahead<=0&&hardY/n>=.5){lv=Math.min(lv,1);why.push(`${hardY} von ${n} hatten gestern ein strenges Training (RPE 7+)`)}
  if(q!=null&&q>1.3){lv=Math.min(lv,q>1.5&&now?0:1);why.push(`Belastung der letzten 7 Tage: ${Math.round(q*100)} % vom Schnitt`)}
  if(lv===2&&(md.next==null||md.next>=3)&&q!=null&&q<.8&&(!now||c.g/n>=.7&&(en==null||en>=3.5))){lv=3;why.push(`Gruppe frisch und Belastung erst ${Math.round(q*100)} % vom Schnitt`)}
  if(lv===2&&!why.length)why.push("Bereitschaft und Belastung im normalen Bereich");
  if(!now)why.push("Prognose: Befinden am Trainingstag nochmals prüfen");
  ids.forEach(id=>{const x=stOf(id),nm=first(pname(id));if(x.z==="r")warn.push(`${nm}: ${x.why.slice(0,2).join(", ")} – nur nach Absprache, eher Pause oder Ersatzprogramm`);
    else if((x.open||[]).some(cp=>(CZW.lastScore(cp)||0)>=3))warn.push(`${nm}: ${(x.open||[]).map(cp=>CZW.compLabel(cp)+" "+(CZW.lastScore(cp)||0)+"/10").join(", ")} – angepasst trainieren`);
    else if(x.lr&&x.lr.q!=null&&x.lr.q>1.5)warn.push(`${nm}: Belastung ${Math.round(x.lr.q*100)} % – Umfang reduzieren`)});
  if(mdCap===4&&lv>=1)lv=4;
  const L=RECL[lv];
  const dur=durOf(s);return {level:lv,name:L[0],rpe:L[1],min:dur?Math.round(dur*L[2]/5)*5:null,why,warn}}
const RECL=[["Regeneration",[2,3],.6],["leicht",[3,4],.8],["normal",[5,6],1],["streng möglich",[7,8],1],["kurz und scharf",[3,4],.65]];
function mdOnly(s,md){const dur=durOf(s);const lv=md.next===1?4:md.prev===1?0:md.next===2?2:null;if(lv==null)return {level:null,why:["Keine Daten: Die Teilnehmer teilen noch keinen Morgen-Check."],warn:[]};
  const L=RECL[lv];return {level:lv,name:L[0],rpe:L[1],min:dur?Math.round(dur*L[2]/5)*5:null,why:[md.next===1?"Spiel morgen (MD−1)":md.prev===1?"Spiel gestern (MD+1)":"Spiel in 2 Tagen (MD−2)","Keine Morgen-Check-Daten der Teilnehmer"],warn:[]}}
/* Was die geplante Intensität für jeden Teilnehmer bedeutet (Woche danach im Vergleich zum Schnitt) */
function projected(s){const r=s.planned_rpe,m=durOf(s)||planMin(s);if(r==null||!m)return [];
  return s.players.filter(id=>D.wel[id]).map(id=>{const lr=stOf(id).lr||{};if(!lr.avg)return null;const q2=(lr.cur+r*m)/lr.avg;return q2>1.5?{id,q:q2}:null}).filter(Boolean)}
/* Geplant vs. tatsächlich: Bewertungen der Spieler zu dieser Einheit (Schlüssel aus shared/wellness.js teamSync) */
function actualHTML(s){const keys=["t:"+s.id,"t:"+s.slot_id+":"+s.date];const R=s.players.map(id=>{const w=D.wel[id];if(!w)return null;const r=keys.map(k=>(w.rpe||{})[k]).find(Boolean);return r&&!r.skip&&r.rpe!=null?{id,r}:null}).filter(Boolean);
  if(!R.length)return "";const a=Math.round(avg(R.map(x=>+x.r.rpe))*10)/10,m=Math.round(avg(R.map(x=>+x.r.min||0)));const diff=s.planned_rpe!=null?a-s.planned_rpe:null;
  return `<div class="actual"><b>Bewertung der Spieler</b> <span>${R.length} von ${s.players.length} bewertet · Ø Anstrengung <b>${a}</b>${s.planned_rpe!=null?` (geplant ${s.planned_rpe})`:""} · Ø ${m} Min.</span>
    ${diff!=null&&Math.abs(diff)>=1.5?`<span class="${diff>0?"over":"hint"}">${diff>0?"Strenger empfunden als geplant.":"Leichter empfunden als geplant."}</span>`:""}
    <span class="hint">${R.sort((x,y)=>y.r.rpe-x.r.rpe).map(x=>esc(first(pname(x.id)))+" "+x.r.rpe).join(" · ")}</span></div>`}
function recHTML(s){const R=recommend(s);const P=projected(s);
  return `${actualHTML(s)}${R.level==null?`<p class="hint">${esc(R.why[0])}</p>`:`<div class="rec lv${R.level}"><div class="rech"><span>Empfehlung</span><b>${esc(R.name)}</b><span class="rv">Intensität ${R.rpe[0]}–${R.rpe[1]}${R.min?` · ca. ${R.min} Min.`:""}</span>
    <button type="button" class="btn sm" id="recTake" data-rpe="${Math.round((R.rpe[0]+R.rpe[1])/2)}">Übernehmen</button></div>
    <ul>${R.why.map(w=>`<li>${esc(w)}</li>`).join("")}</ul>${R.warn.length?`<p class="hint"><b>Einzelne Spieler</b></p><ul class="warn">${R.warn.map(w=>`<li>${esc(w)}</li>`).join("")}</ul>`:""}</div>`}
    ${P.length?`<p class="over">Mit Intensität ${s.planned_rpe} kämen über 150 % ihres Schnitts: ${P.map(x=>esc(first(pname(x.id)))+" ("+Math.round(x.q*100)+" %)").join(", ")}</p>`:""}`}
function updRec(s){const el=$("#rec");if(!el)return;el.innerHTML=recHTML(s);const b=$("#recTake");if(b)b.addEventListener("click",()=>{const v=+b.dataset.rpe;s.planned_rpe=v;const r=main().querySelector("[data-s=planned_rpe]");r.value=v;$("#rpeOut").textContent=v+" · "+CZW.RPE[v];saveSession(s);updRec(s)})}
function blockCats(s){const c={};(s.plan||[]).forEach(b=>(b.cat||[]).forEach(x=>{const n=b.k==="ex"?(CZW.TAGN[EXTAG[x]]||"Athletik"):(DCATN[x]||x);c[n]=1}));return Object.keys(c)}
function blockTimes(s){let t=toMin(s.start_time);return (s.plan||[]).map(b=>{const a=t;if(t!=null)t+=+b.min||0;return a})}
function blocksHTML(s){const T=blockTimes(s);if(!s.plan.length)return `<li class="empty">Noch leer. Füge Übungen aus der Bibliothek, Gym-Übungen oder freie Blöcke hinzu.</li>`;
  return s.plan.map((b,i)=>{const dr=b.k==="drill"?drillById(b.id):null;
    return `<li class="blk k-${b.k}"><span class="bt">${T[i]!=null?hm(T[i]):""}</span>
    <div class="bm">${b.k==="frei"?`<input data-bt="${i}" value="${esc(b.t)}" placeholder="z. B. Einlaufen, Besprechung, Match 5 gegen 5" aria-label="Titel">`:`<b>${esc(b.t)}</b>`}
      ${b.cat&&b.cat.length?`<span class="bc">${b.cat.map(x=>esc(b.k==="ex"?"Gym":DCATN[x]||x)).filter((v,j,a)=>a.indexOf(v)===j).join(" · ")}</span>`:""}
      ${dr&&dr.data&&dr.data.desc?`<details><summary>Beschreibung</summary><p>${esc(dr.data.desc)}</p></details>`:""}
      <input class="bn" data-bn="${i}" value="${esc(b.note||"")}" placeholder="Notiz (optional)" aria-label="Notiz"></div>
    <label class="bmin"><input type="number" min="1" max="180" inputmode="numeric" data-bmin="${i}" value="${esc(b.min)}"><span>Min.</span></label>
    <span class="bctl">${b.k==="drill"&&b.slot?`<button type="button" data-swap="${i}" aria-label="andere Übung" title="Andere Übung">🎲</button>`:""}<button type="button" data-up="${i}" aria-label="nach oben" ${i?"":"disabled"}>↑</button><button type="button" data-dn="${i}" aria-label="nach unten" ${i<s.plan.length-1?"":"disabled"}>↓</button><button type="button" data-rm="${i}" aria-label="entfernen">✕</button></span></li>`}).join("")}
function refreshBlocks(s){$("#blocks").innerHTML=blocksHTML(s);const dur=durOf(s);$("#pmin").textContent=planMin(s)+" "+(dur?`von ${dur} Min.`:"Min.");$("#pmin").classList.toggle("over",!!dur&&planMin(s)>dur);bindBlocks(s);$("#printArea").innerHTML=printHTML(s)}
function bindBlocks(s){const B=$("#blocks");if(B._b)return;B._b=1;
  B.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const P=s.plan;
    if(b.dataset.swap){const i=+b.dataset.swap;const nb=swapDrill(s,i);if(!nb){toast("Keine andere passende Übung");return}P[i]=nb}
    else if(b.dataset.up){const i=+b.dataset.up;[P[i-1],P[i]]=[P[i],P[i-1]]}else if(b.dataset.dn){const i=+b.dataset.dn;[P[i+1],P[i]]=[P[i],P[i+1]]}else if(b.dataset.rm)P.splice(+b.dataset.rm,1);else return;
    saveSession(s);refreshBlocks(s)});
  B.addEventListener("input",e=>{const el=e.target;if(el.dataset.bt!=null)s.plan[+el.dataset.bt].t=el.value;else if(el.dataset.bn!=null)s.plan[+el.dataset.bn].note=el.value;
    else if(el.dataset.bmin!=null){s.plan[+el.dataset.bmin].min=Math.max(0,+el.value||0);const T=blockTimes(s);B.querySelectorAll(".bt").forEach((x,i)=>x.textContent=T[i]!=null?hm(T[i]):"");const dur=durOf(s);$("#pmin").textContent=planMin(s)+" "+(dur?`von ${dur} Min.`:"Min.");$("#pmin").classList.toggle("over",!!dur&&planMin(s)>dur)}
    else return;saveSession(s);$("#printArea").innerHTML=printHTML(s)})}

/* ---------- Linien: Spielsystem auf dem Unihockeyfeld, Spieler auf Positionen ziehen ----------
   Pro Spieler und Team (team_player_info, nur Coaches): mögliche Positionen, bevorzugte Position, Stockseite.
   Aufstellung pro Team in teams.lines (SQL-Teil 14), v3:
     {v:3, system:'2-1-2'|'M'|'2-2-1'|'1-2-2'|'custom', custom:[[Slot,Typ,x,y]] (eigene Formation), nt (Anzahl Teams), n (Linien pro Team),
      lines:[{<Slot>:spielerId}] (nt × n, Team A zuerst), gk:[Ersatzgoalie],
      st:{pp|six|bp:{n, pos:{<Slot>:[x,y]}, u:[{sl:{<Slot>:spielerId}, ext:[spielerId]}]}} (Special Teams), pen:[5 Penaltyschützen in Reihenfolge], upd}
   Der Goalie ist eine Position jeder Linie (Slot «G» im eigenen Tor). Alte Daten (v fehlt: gk[0] = Goalie) werden beim Lesen umgestellt.
   Feld: ganzes Feld, Angriff nach oben, links = links aus Sicht des Teams. Rechtsausleger (Stock R) passen links, Linksausleger rechts. */
const POS=[["V","Verteidigung"],["C","Center"],["F","Flügel"],["ST","Stürmer"],["G","Goalie"]];
const POSN=Object.fromEntries(POS);
const SYSTEMS={
  "2-1-2":{n:"2:1:2",d:"2 Verteidiger, 1 Center, 2 Flügel",slots:[["FL","F",50,100],["FR","F",150,100],["C","C",100,190],["VL","V",55,258],["VR","V",145,258],["G","G",100,316]]},
  "M":{n:"M-System",d:"2 Verteidiger, 1 Center, 2 Flügel, versetzt: rechts Flügel hoch und Verteidiger tief, links Flügel und Verteidiger dazwischen, Center in der Mitte – verbunden ein M",slots:[["FR","F",145,100],["FL","F",55,140],["C","C",100,178],["VL","V",52,205],["VR","V",142,266],["G","G",100,316]]},
  "2-2-1":{n:"2:2:1",d:"2 Verteidiger, 2 Center, 1 Stürmer",slots:[["ST","ST",100,85],["CL","C",55,172],["CR","C",145,172],["VL","V",55,258],["VR","V",145,258],["G","G",100,316]]},
  "1-2-2":{n:"1:2:2",d:"1 Point-Verteidiger, 2 Center, 2 Flügel",slots:[["FL","F",55,88],["FR","F",145,88],["CL","C",55,180],["CR","C",145,180],["V","V",100,256],["G","G",100,316]]}};
/* Special Teams: Positionen frei verschiebbar (pos), ext = Ergänzungsspieler (nicht auf dem Feld) */
const STS={
  pp:{n:"Powerplay 5:4",d:"Wir sind 5, der Gegner 4. Dazu 2 Ergänzungsspieler.",ext:2,slots:[["P1","*",65,78],["P2","*",135,78],["P3","*",100,120],["P4","*",50,165],["P5","*",150,165],["G","G",100,316]]},
  bp:{n:"Boxplay 4:5",d:"Wir sind 4, der Gegner 5: Box vor dem eigenen Tor.",ext:0,def:2,slots:[["P1","*",62,212],["P2","*",138,212],["P3","*",62,270],["P4","*",138,270],["G","G",100,316]]},
  six:{n:"6:5 ohne Goalie",d:"Goalie raus: 6 Feldspieler gegen 5.",ext:0,slots:[["P1","*",60,80],["P2","*",140,80],["P3","*",100,112],["P4","*",40,160],["P5","*",100,168],["P6","*",160,160]]}};
const SLOTN={G:"Goalie",FL:"Flügel links",FR:"Flügel rechts",C:"Center",CL:"Center links",CR:"Center rechts",VL:"Verteidiger links",VR:"Verteidiger rechts",V:"Point-Verteidiger",ST:"Stürmer",
  P1:"Position 1",P2:"Position 2",P3:"Position 3",P4:"Position 4",P5:"Position 5",P6:"Position 6"};
const TEAMN=["Team A","Team B","Team C"];
const linesOf=t=>linesFrom(t.lines);
function linesFrom(src){const L=JSON.parse(JSON.stringify(Object.assign({system:"2-1-2",n:3,lines:[],gk:[]},src||{})));
  if(!L.v){const g=(L.gk||[])[0];L.lines=L.lines.slice(0,L.n);if(g&&!L.lines.some(x=>x.G))L.lines.forEach(x=>{x.G=g});L.gk=g?(L.gk||[]).slice(1):(L.gk||[])}
  L.nt=Math.max(1,Math.min(3,+L.nt||1));L.n=Math.max(1,Math.min(5,+L.n||3));while(L.lines.length<L.nt*L.n)L.lines.push({});L.lines=L.lines.slice(0,L.nt*L.n);
  if(L.system==="custom"&&!(L.custom||[]).length)L.system="2-1-2";
  L.gk=(L.gk||[]).filter(Boolean).slice(0,1);L.pen=[0,1,2,3,4].map(i=>(L.pen||[])[i]||null);L.st=L.st||{};
  Object.keys(STS).forEach(k=>{const old=L.st[k];const x=L.st[k]=Object.assign({n:STS[k].def||1,pos:{},u:[]},old);
    /* v4: Boxplay standardmässig mit 2 Formationen, wenn noch niemand eingeteilt ist */
    if((L.v||0)<4&&STS[k].def&&x.n<STS[k].def&&!Object.keys(x.pos||{}).length&&!(x.u||[]).some(u=>Object.keys(u.sl||{}).length||(u.ext||[]).some(Boolean)))x.n=STS[k].def;
    x.n=Math.max(1,Math.min(3,+x.n||1));while(x.u.length<x.n)x.u.push({});x.u=x.u.slice(0,x.n).map(u=>({sl:u.sl||{},ext:(u.ext||[]).slice(0,STS[k].ext)}))});
  L.v=4;return L}
/* Positionen der Linien (Spielsystem oder eigene Formation) und der Special Teams */
const posSlots=L=>L.system==="custom"&&(L.custom||[]).length?L.custom:(SYSTEMS[L.system]||SYSTEMS["2-1-2"]).slots;
const stSlots=(L,k)=>STS[k].slots.map(([key,type,x,y])=>{const p=((L.st[k]||{}).pos||{})[key];return [key,type,p?p[0]:x,p?p[1]:y]});
const sysName=L=>L.system==="custom"?"Eigene Formation":(SYSTEMS[L.system]||SYSTEMS["2-1-2"]).n;
const lineLabel=(L,i)=>L.nt>1?"ABC"[Math.floor(i/L.n)]+(i%L.n+1):String(i+1);
let linesT=null;
function saveLines(t,L){freezeLines(t);t.lines=Object.assign({},L,{upd:Date.now()});clearTimeout(linesT);linesT=setTimeout(async()=>{if(SQLV<14||DEMO)return;
  const r=await sb.from("teams").update({lines:t.lines}).eq("id",t.id);if(r.error)toast("Nicht gespeichert: "+r.error.message)},500)}
/* Linien pro Training festhalten: Bevor sich die Team-Linien ändern, bekommen alle vergangenen Trainings seit der letzten Änderung
   (und das heutige, wenn es schon vorbei ist) die bisherigen Linien in extra.lines. So zeigt jedes Training seine eigenen Linien. */
const sameLines=(A,B)=>{const f=x=>JSON.stringify([x.system,x.system==="custom"?x.custom:null,x.nt,x.lines,x.gk,x.st,x.pen]);return f(linesFrom(A))===f(linesFrom(B))};
function takeLines(s){const t=teamById(s.team_id);if(!t)return;saveLines(t,linesFrom(s.extra.lines));toast("Linien übernommen ✓")}
const lineUsed=x=>Object.keys(x||{}).some(k=>k!=="G");
const stUsed=L=>Object.values(L.st||{}).some(x=>(x.u||[]).some(u=>Object.keys(u.sl||{}).some(k=>k!=="G")||(u.ext||[]).some(Boolean)));
const hasLines=L=>!!(L&&((L.lines||[]).some(lineUsed)||stUsed(L)||(L.pen||[]).some(Boolean)));
const sesLines=s=>{const t=teamById(s.team_id);return s.extra&&hasLines(s.extra.lines)?linesFrom(s.extra.lines):t&&hasLines(t.lines)?linesOf(t):null};
function sesOver(s){const now=new Date(),today=CZW.dk(now);if(s.date<today)return true;if(s.date>today)return false;const e=toMin(s.end_time||s.start_time);return e!=null&&e<=now.getHours()*60+now.getMinutes()}
function freezeLines(t){const old=t.lines;if(!hasLines(old)||!old.upd||(SQLV<14&&!DEMO))return;
  const snap=Object.assign(linesOf(t),{upd:old.upd});const out=[];
  for(let d=sod(new Date(old.upd)),i=0;d<=sod(new Date())&&i<120;d=CZW.addDays(d,1),i++)sessionsOn(d,t.id).forEach(x=>{
    if(x.team_id!==t.id||x.cancelled||!sesOver(x)||(x.extra&&x.extra.lines))return;
    if(x.virtual){delete x.virtual;delete x.key;x.id=uid();D.ses.push(x)}x.extra=Object.assign({},x.extra,{lines:snap});out.push(x)});
  if(!out.length||DEMO)return;sb.from("team_sessions").upsert(out.map(sesRow)).then(r=>{if(r.error)toast("Linien der letzten Trainings nicht gespeichert: "+r.error.message)},()=>{})}
/* Linien einer Einheit ändern (Spieler ersetzen). Ist es das neueste Training mit Linien, gelten sie ab jetzt auch fürs Team. */
function setSesLines(s,L){const t=teamById(s.team_id);L=Object.assign(L,{v:3,upd:Date.now()});s.extra=Object.assign({},s.extra,{lines:L});saveSession(s);
  if(t&&!D.ses.some(x=>x!==s&&x.team_id===s.team_id&&x.extra&&hasLines(x.extra.lines)&&x.date>s.date))saveLines(t,JSON.parse(JSON.stringify(L)))}
/* Wo spielt ein Spieler? L1 / A2 (Linien), G, E (Ersatzgoalie), PP/6:5/BP (Special Teams) */
function whereIn(L,id,withSt){const a=[];const add=v=>{if(!a.includes(v))a.push(v)};
  L.lines.forEach((ln,i)=>Object.entries(ln).forEach(([k,v])=>{if(v===id)add(k==="G"?"G":(L.nt>1?"":"L")+lineLabel(L,i))}));if((L.gk||[]).includes(id))add("E");
  if(withSt)(L.pen||[]).forEach((v,i)=>{if(v===id)add("P"+(i+1))});
  if(withSt)Object.entries(L.st||{}).forEach(([k,x])=>(x.u||[]).forEach(u=>{if(Object.values(u.sl||{}).includes(id)||(u.ext||[]).includes(id))add(STAB[k])}));return a}
const STAB={pp:"PP",six:"6:5",bp:"BP"};
/* ---------- Lehrgang (ganzer Tag): Tagesprogramm in extra.prog, Feedback der Spieler und des Coaches (SQL-Teil 17, session_feedback) ---------- */
const PGK=[["training","Training"],["theorie","Theorieteil"],["aktivierung","Aktivierung"],["footing","Footing / Spaziergang"],["visual","Visualisieren"],["recovery","Active Recovery"],["essen","Essen"],["spass","Spass / Teambuilding"],["spiel","Spiel"],["pause","Pause"],["reise","Anreise / Abreise"],["anderes","Anderes"]];
/* Matchday (Spiel): eigene Arten von Programmpunkten */
const PGM=[["treff","Treffpunkt / Abfahrt"],["reise","Anreise / Abreise"],["essen","Essen"],["ankunft","Ankunft Halle"],["besprechung","Matchbesprechung"],["warmup","Warm-up"],["einlaufen","Einlaufen in der Halle"],["spiel","Spiel"],["auslaufen","Auslaufen / Cool-down"],["pause","Pause"],["anderes","Anderes"]];
const PGKN=Object.fromEntries(PGK.concat(PGM));
/* Anreise zum Spiel (extra.trip): mode "none" = ohne Anreise (Treffpunkt in der Halle), "car" = mit Car; home = Heimspiel, setup = aufstellen.
   Ältere Werte (auto, oev, heim) werden weiter angezeigt. */
const TRIPM=[["none","Ohne Anreise (vor Ort)"],["car","Mit Anreise (Car)"],["auto","Auto / Fahrgemeinschaft"],["oev","ÖV (Zug, Bus)"],["heim","Heimspiel, keine Anreise"]];
const tripOf=s=>{const t=(s.extra&&s.extra.trip)||{};const mode=t.mode==="car"||t.mode==="auto"||t.mode==="oev"?"car":"none";return {mode,via:t.mode,min:t.min,meet:t.meet||"",home:!!t.home||t.mode==="heim",setup:!!t.setup}};
const fmtMin=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")};
/* Vorlage Matchday (wie Calvins Aufgebot): rückwärts ab Anpfiff A, Spielende E. Mit Car: Treffpunkt, Abfahrt, Ankunft Car (hin und zurück).
   Heimspiel mit Aufstellen: Aufstellen vor der Besammlung, Abbauen nach dem Spiel. Alles danach frei anpassbar. */
function matchTemplate(s){const tr=tripOf(s);const A=toMin(s.start_time)??toMin("14:00"),E=toMin(s.end_time)??A+120,B=A-100,T=tr.mode==="car"?Math.max(0,+tr.min||45):0;
  const opp=((s.title||"").match(/gegen\s+(.+)$/i)||[])[1];const R=[["essen",A-210,A-180,"Essen (3–4 h vor Anpfiff)","Kohlenhydrate, wenig Fett, genug trinken"]];
  if(T)R.push(["treff",B-T-15,0,"Treffpunkt Car",tr.meet],["reise",B-T-10,B-5,"Abfahrt Car",""],["ankunft",B-5,0,"Ankunft Car",""]);
  if(tr.home&&tr.setup)R.push(["anderes",B-35,B-5,"Aufstellen (Banden, Tore)",""]);
  R.push(["treff",B,0,T?"Besammlung":"Besammlung in der Halle",T?"":tr.meet||"vor Ort (individuelle Anreise)"],["warmup",A-90,0,"Footing & 2touch",""],["besprechung",A-80,0,"Teammeeting",""],["einlaufen",A-60,0,"Warmup On-Field",""],
    ["anderes",A-15,0,"Mental und physisch bereit",""],["anderes",A-7,0,"Bereit für Walkout",""],["spiel",A,E,opp?"Anpfiff vs "+opp:"Anpfiff",s.place||""],
    ["besprechung",E,0,"Debriefing Spiel",""],["auslaufen",E+5,0,"Cooldown",""],["anderes",E+20,0,"Duschen",""]);
  if(tr.home&&tr.setup)R.push(["anderes",E+30,E+60,"Abbauen",""]);
  R.push(["anderes",E+35,0,"Verabschiedung",""]);
  if(T)R.push(["reise",E+45,0,"Abfahrt Car",""],["ankunft",E+45+T,0,"Ankunft Car",tr.meet]);
  return R.sort((a,b)=>a[1]-b[1]).map(([k,a,b,t,p])=>({s:fmtMin(a),e:b>a?fmtMin(b):"",k,t,p:p||""}))}
/* ---------- Aufgebot für Spiele ----------
   extra.call = {st:{Spieler-ID:"auf"|"pik"|"no"}, show: Gründe im Aufgebot zeigen}. Wer aufgeboten ist, steht auch in players.
   Gründe für «kein Aufgebot» (verletzt, krank …) sind persönliche Daten: Tabelle session_private (SQL-Teil 18, nur Coaches);
   vorher nur lokal auf diesem Gerät. Teamweit in teams.lines: nums (Rückennummern), capt (Captain), logo, staff, bring (Mitnehmen). */
const CALLR=[["","nicht aufgeboten"],["verletzt","verletzt"],["rekonv","rekonvaleszent"],["krank","krank"],["abwesend","abwesend"],["team","spielt in anderem Team"],["anderes","anderes"]];
const CALLRN=Object.fromEntries(CALLR);
const MONL=["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
const PRIV={},PRIVK="cz-planung-priv";
function privLocal(){try{return JSON.parse(localStorage.getItem(PRIVK)||"{}")}catch(e){return {}}}
async function loadPriv(s){if(PRIV[s.id])return PRIV[s.id];let d=null;
  if(!DEMO&&SQLV>=18&&!s.virtual){const r=await sb.from("session_private").select("data").eq("session_id",s.id);const row=!r.error&&Array.isArray(r.data)?r.data[0]:r.data;if(row&&row.data)d=row.data}
  if(!d)d=privLocal()[s.id]||{};PRIV[s.id]=d;return d}
let privT=0;
function savePriv(s){const d=PRIV[s.id]||{};clearTimeout(privT);privT=setTimeout(async()=>{
  if(!DEMO&&SQLV>=18&&!s.virtual){const r=await sb.from("session_private").upsert({session_id:s.id,team_id:s.team_id,data:d,updated_at:new Date().toISOString()},{onConflict:"session_id"});
    if(r.error)toast("Grund nicht gespeichert: "+r.error.message);else{const L=privLocal();if(L[s.id]){delete L[s.id];try{localStorage.setItem(PRIVK,JSON.stringify(L))}catch(e){}}}return}
  const L=privLocal();L[s.id]=d;try{localStorage.setItem(PRIVK,JSON.stringify(L))}catch(e){}},400)}
function callOf(s){s.extra=s.extra||{};let c=s.extra.call;
  if(!c){c=s.extra.call={st:{},show:true};const ab=absOf(s).map(a=>a.player_id);teamPlayers(s.team_id).forEach(pid=>{c.st[pid]=s.players.includes(pid)&&!ab.includes(pid)?"auf":"no"})}
  teamPlayers(s.team_id).forEach(pid=>{if(!c.st[pid])c.st[pid]="no"});return c}
function syncCall(s){const c=callOf(s);s.players=teamPlayers(s.team_id).filter(p=>c.st[p]==="auf");saveSession(s)}
const callSort=(s,N)=>teamPlayers(s.team_id).slice().sort((a,b)=>(+N[a]||999)-(+N[b]||999)||pname(a).localeCompare(pname(b),"de",{numeric:true}));
function callHTML(s){if(s.kind!=="spiel")return "";const t=teamById(s.team_id);if(!t)return "";const c=callOf(s),L=t.lines||{},N=L.nums||{},pv=PRIV[s.id];
  const P=callSort(s,N),cnt=k=>P.filter(p=>c.st[p]===k).length;
  return `<section class="card callc"><header><h2>Aufgebot</h2><span class="hint">${cnt("auf")} aufgeboten · ${cnt("pik")} Pikett · ${cnt("no")} nicht</span></header>
    <div class="acts"><a class="btn primary sm" href="#a/${esc(skey(s))}">Aufgebot ansehen und teilen ›</a><button type="button" class="btn sm" data-call="all">Alle aufbieten</button></div>
    ${P.length?"":`<p class="empty">Dieses Team hat noch keine Spieler.</p>`}
    <ul class="calll">${P.map(pid=>{const st=c.st[pid];const w=(pv&&pv.why&&pv.why[pid])||{};const g=infoOf(s.team_id,pid).pos==="G";
      return `<li data-cp="${esc(pid)}" class="cs-${st}"><input class="cnr" inputmode="numeric" maxlength="3" data-cnr value="${esc(N[pid]||"")}" placeholder="#" aria-label="Rückennummer">
        <span class="cnm">${esc(pname(pid))}${g?` <span class="tag">TW</span>`:""}<button type="button" class="ccap${L.capt===pid?" on":""}" data-ccap title="Captain" aria-label="Captain" aria-pressed="${L.capt===pid}">C</button></span>
        <span class="cseg">${[["auf","Aufgebot"],["pik","Pikett"],["no","Nein"]].map(([k,n])=>`<button type="button" data-cst="${k}" aria-pressed="${st===k}">${esc(n)}</button>`).join("")}</span>
        ${st==="no"?`<span class="cwhy"><select data-cwr aria-label="Grund">${CALLR.map(([k,n])=>`<option value="${k}" ${(w.r||"")===k?"selected":""}>${esc(n)}</option>`).join("")}</select><input data-cwt value="${esc(w.t||"")}" placeholder="${w.r==="team"?"Team, z. B. Red Devils U18":"Notiz (optional)"}" aria-label="Notiz zum Grund"></span>`:""}</li>`}).join("")}</ul>
    ${pv?"":`<p class="hint">Gründe werden geladen …</p>`}
    <label class="chk"><input type="checkbox" data-cshow ${c.show!==false?"checked":""}> Gründe im Aufgebot zeigen</label>
    <p class="hint">${SQLV<18&&!DEMO?`Die Gründe bleiben bis zum SQL-Teil 18 nur auf diesem Gerät. <a href="#einstellungen">Zu den Einstellungen</a>`:"Die Gründe sehen nur die Coaches des Teams und alle, denen du das Aufgebot zeigst."}</p>
    <div class="row2"><label>Staff<input data-cl="staff" value="${esc(L.staff||"")}" placeholder="z. B. Mario Stauffer, Roger Näf"></label>
      <label>Vereinslogo<span class="logorow">${L.logo?`<img src="${esc(L.logo)}" alt="Vereinslogo" class="clogo">`:""}<input type="file" accept="image/*" data-clogo aria-label="Vereinslogo wählen">${L.logo?`<button type="button" class="mini" data-clogox aria-label="Logo entfernen">✕</button>`:""}</span></label></div>
    <label>Mitnehmen <span class="hint">eine Zeile pro Punkt</span><textarea data-cl="bring" rows="4" placeholder="Match-Shirt&#10;eigene Trinkflasche">${esc(L.bring||"")}</textarea></label>
    <p class="hint">Rückennummern, Captain, Staff, Mitnehmen und Logo gelten für alle Spiele von ${esc(t.name)}.</p></section>`}
function logoData(f){return new Promise((ok,no)=>{const img=new Image(),u=URL.createObjectURL(f);
  img.onload=()=>{const m=240,k=Math.min(1,m/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL("image/png"))};img.onerror=()=>{URL.revokeObjectURL(u);no(new Error("Bild"))};img.src=u})}
function bindCall(s){const box=main().querySelector(".card.callc");if(!box)return;const c=callOf(s),t=teamById(s.team_id),k=skey(s);
  if(!PRIV[s.id])loadPriv(s).then(()=>{if(decodeURIComponent(location.hash)==="#s/"+k)viewSession(k)});
  const saveT=v=>{t.lines=Object.assign({},t.lines||{},v);if(DEMO||SQLV<14)return;updTeam(t.id,{lines:t.lines})};
  box.addEventListener("click",e=>{const li=e.target.closest("[data-cp]"),pid=li&&li.dataset.cp;
    const b=e.target.closest("[data-cst]");if(b){c.st[pid]=b.dataset.cst;syncCall(s);viewSession(k);return}
    if(e.target.closest("[data-ccap]")){saveT({capt:(t.lines||{}).capt===pid?null:pid});viewSession(k);return}
    if(e.target.closest("[data-call=all]")){teamPlayers(s.team_id).forEach(p=>{if(c.st[p]!=="pik")c.st[p]="auf"});syncCall(s);viewSession(k);return}
    if(e.target.closest("[data-clogox]")){saveT({logo:null});viewSession(k)}});
  box.addEventListener("change",async e=>{const el=e.target,li=el.closest("[data-cp]"),pid=li&&li.dataset.cp;
    if(el.matches("[data-cnr]")){const N=Object.assign({},(t.lines||{}).nums||{}),v=el.value.replace(/\D/g,"").slice(0,3);if(v)N[pid]=v;else delete N[pid];el.value=v;saveT({nums:N});return}
    if(el.matches("[data-cwr],[data-cwt]")){const d=PRIV[s.id]=PRIV[s.id]||{};d.why=d.why||{};const w=d.why[pid]=d.why[pid]||{};
      if(el.matches("[data-cwr]")){w.r=el.value;savePriv(s);viewSession(k)}else{w.t=el.value.trim();savePriv(s)}return}
    if(el.matches("[data-cshow]")){c.show=el.checked;saveSession(s);return}
    if(el.matches("[data-cl]")){saveT({[el.dataset.cl]:el.value.trim()});return}
    if(el.matches("[data-clogo]")&&el.files&&el.files[0]){try{saveT({logo:await logoData(el.files[0])});viewSession(k)}catch(err){alert("Das Bild konnte nicht gelesen werden.")}}})}
/* Aufgebot als Blatt (#a/…): zum Zeigen, als Screenshot schicken oder drucken (A4, hell) */
function callupSheet(s,t){const c=callOf(s),L=t.lines||{},N=L.nums||{},W=(PRIV[s.id]||{}).why||{},d=CZW.parseDk(s.date),tr=tripOf(s),P=callSort(s,N);
  const of=k=>P.filter(p=>c.st[p]===k),nr=pid=>N[pid]?esc(N[pid]):"–";
  const tags=pid=>(L.capt===pid?`<i class="agtag">C</i>`:"")+(infoOf(s.team_id,pid).pos==="G"?`<i class="agtag">TW</i>`:"");
  const why=pid=>{if(c.show===false)return "";const w=W[pid]||{};if(!w.r)return w.t||"";return (w.r==="team"||w.r==="anderes")&&w.t?w.t:CALLRN[w.r]+(w.t?" · "+w.t:"")};
  const prog=((s.extra||{}).prog||[]).length?s.extra.prog:matchTemplate(s);
  const meet=tr.mode==="car"?(tr.meet||"Treffpunkt Car"):(tr.meet||"vor Ort");
  return `<article class="agb"><aside class="agl"><h2>Matchday</h2><p class="agd">${esc(DAYL[d.getDay()])}, ${d.getDate()}. ${esc(MONL[d.getMonth()])} ${d.getFullYear()}</p><p class="agd">${esc(s.title||"Spiel")}</p>
      <ol class="agt">${prog.map(b=>`<li class="${b.k==="spiel"?"kick":""}"><b>${esc(b.s||"")}</b><span>${esc(b.t||PGKN[b.k]||"")}</span></li>`).join("")}</ol>
      ${L.staff?`<div class="agstaff"><small>Staff</small><p>${esc(L.staff)}</p></div>`:""}</aside>
    <section class="agm"><header class="agh"><h1>Aufgebot <span>${esc(t.name||"")}</span></h1>${L.logo?`<img class="aglogo" src="${esc(L.logo)}" alt="Vereinslogo">`:""}</header>
      <div class="agcards"><div><small>Treffpunkt</small><b>${esc(meet)}</b><span>${tr.mode==="car"?"Anreise mit Car":"(individuelle Anreise)"}</span></div><div><small>Spielort</small><b>${esc(s.place||"–")}</b>${tr.home?"<span>Heimspiel</span>":""}</div></div>
      <ul class="agp">${of("auf").map(pid=>`<li><span class="agn">${nr(pid)}</span><span class="agname">${esc(pname(pid))}</span>${tags(pid)}</li>`).join("")}${(s.guests||[]).map(g=>`<li><span class="agn">–</span><span class="agname">${esc(g.name||"Gast")}</span></li>`).join("")}</ul>
      ${of("pik").length?`<h3>Pikett <small>· nur bei Bedarf</small></h3><div class="agchips">${of("pik").map(pid=>`<span><b>${nr(pid)}</b> ${esc(pname(pid))}</span>`).join("")}</div>`:""}
      ${of("no").length?`<div class="agno"><h3>Kein Aufgebot</h3><div class="agchips">${of("no").map(pid=>{const y=why(pid),r=c.show===false?"":((W[pid]||{}).r||"");return `<span class="w-${esc(r||"none")}"><b>${nr(pid)}</b> ${esc(pname(pid))}${y?` <em>· ${esc(y)}</em>`:""}</span>`}).join("")}</div></div>`:""}
      ${L.bring?`<h3>Mitnehmen</h3><ul class="agbring">${L.bring.split(/\n+/).map(x=>x.trim()).filter(Boolean).map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}
    </section></article>`}
async function viewCallup(k){const s=getSession(k);if(!s||s.kind!=="spiel"){location.hash="#woche";return}const t=teamById(s.team_id)||{};await loadPriv(s);
  document.body.classList.add("present");const html=callupSheet(s,t);
  main().innerHTML=`<div class="agbar"><a class="btn" href="#s/${esc(k)}">← Bearbeiten</a><button type="button" class="btn primary" id="agPrint">Drucken / als PDF</button></div>${html}`;
  $("#printArea").innerHTML=html;$("#agPrint").addEventListener("click",()=>window.print())}
const CAMPR=[["infra","Infrastruktur / Halle"],["weg","Wegzeit / Anreise"],["prog","Programmpunkte"],["essen","Essen"],["trainer","Trainer"],["team","Stimmung im Team"],["total","Gesamt"]];
function campTemplate(start){return [["08:00","08:30","reise","Eintreffen, Garderobe"],["08:30","08:50","aktivierung","Aktivierung"],["08:50","10:15","training","Training 1: Technik"],["10:30","11:00","theorie","Theorieteil"],
    ["11:00","12:00","training","Training 2: Spielformen"],["12:00","13:00","essen","Mittagessen"],["13:00","13:40","footing","Footing / Spaziergang"],["13:45","14:05","visual","Visualisieren"],
    ["14:15","15:45","training","Training 3: Spiel"],["15:45","16:15","recovery","Active Recovery"],["16:15","16:45","spass","Spass / Teambuilding"],["16:45","17:00","reise","Feedbackrunde, Abreise"]].map(([s,e,k,t])=>({s,e,k,t,p:""}))}
const FB={};
async function loadFb(s){if(!s||s.virtual||SQLV<17||DEMO)return FB[s.id]||[];const r=await sb.from("session_feedback").select("*").eq("session_id",s.id);FB[s.id]=r.error?[]:(r.data||[]);return FB[s.id]}
function progHTML(s){const P=(s.extra&&s.extra.prog)||[];const M=s.kind==="spiel",K=M?PGM:PGK,tr=tripOf(s);
  return `<section class="card camp${M?" match":""}"><header><h2>${M?"Matchday-Plan":"Tagesprogramm"}</h2><span class="hint">${M?"Die Spieler sehen den Plan beim Spiel im Plan":"Die Spieler sehen das Programm im Plan"}</span></header>
    ${M?`<div class="trip"><div class="chips" role="radiogroup" aria-label="Anreise">${TRIPM.slice(0,2).map(([k,n])=>`<button type="button" class="chip" data-trip="${k}" aria-pressed="${tr.mode===k}">${esc(n)}</button>`).join("")}</div>
      <div class="row2">${tr.mode==="car"?`<label>Fahrzeit (Min.)<input type="number" min="0" max="600" step="5" data-tr="min" value="${esc(tr.min==null?"":tr.min)}" placeholder="45"></label>`:""}<label>${tr.mode==="car"?"Treffpunkt Car":"Treffpunkt"}<input data-tr="meet" value="${esc(tr.meet)}" placeholder="${tr.mode==="car"?"z. B. Bahnhof Rapperswil":"vor Ort (individuelle Anreise)"}"></label></div>
      <div class="chkrow"><label class="chk"><input type="checkbox" data-trb="home" ${tr.home?"checked":""}> Heimspiel</label>${tr.home?`<label class="chk"><input type="checkbox" data-trb="setup" ${tr.setup?"checked":""}> wir stellen auf (Banden, Tore)</label>`:""}</div>
      <p><button type="button" class="btn sm${P.length?"":" primary"}" id="pgMatch">${P.length?"Zeitplan neu berechnen":"Zeitplan erstellen"}</button> <span class="hint">rückwärts ab Anpfiff: Besammlung 100 Min. vorher, Warmup On-Field 60 Min., Walkout 7 Min.</span></p></div>`:""}
    <ol class="prog">${P.map((b,i)=>`<li data-pi="${i}" class="pk-${esc(b.k||"anderes")}"><span class="ptm"><input type="time" data-pg="s" value="${esc(b.s||"")}" aria-label="Beginn"><input type="time" data-pg="e" value="${esc(b.e||"")}" aria-label="Ende"></span>
      <span class="pbd"><input data-pg="t" value="${esc(b.t||"")}" placeholder="Programmpunkt" aria-label="Programmpunkt"><span class="prow"><select data-pg="k" aria-label="Art">${(K.some(x=>x[0]===b.k)||!b.k?K:K.concat([[b.k,PGKN[b.k]||b.k]])).map(([k,n])=>`<option value="${k}" ${b.k===k?"selected":""}>${esc(n)}</option>`).join("")}</select><input data-pg="p" value="${esc(b.p||"")}" placeholder="Ort / Notiz" aria-label="Ort oder Notiz"></span></span>
      <span class="pact"><button type="button" class="mini" data-pmv="-1" aria-label="nach oben">↑</button><button type="button" class="mini" data-pmv="1" aria-label="nach unten">↓</button><button type="button" class="mini" data-pdel aria-label="Programmpunkt löschen">✕</button></span></li>`).join("")}</ol>
    <p><button type="button" class="btn sm primary" id="pgAdd">+ Programmpunkt</button> ${P.length||M?"":`<button type="button" class="btn sm" id="pgTpl">Vorlage einsetzen</button>`}</p></section>`}
function bindProg(s){const m=main();const box=m.querySelector(".card.camp");if(!box)return;const P=()=>{s.extra=s.extra||{};s.extra.prog=s.extra.prog||[];return s.extra.prog};
  box.addEventListener("change",e=>{const li=e.target.closest("[data-pi]");if(!li||!e.target.dataset.pg)return;const b=P()[+li.dataset.pi];b[e.target.dataset.pg]=e.target.value;if(e.target.dataset.pg==="k")li.className="pk-"+e.target.value;saveSession(s)});
  box.addEventListener("click",e=>{const li=e.target.closest("[data-pi]");const i=li?+li.dataset.pi:-1;
    if(e.target.closest("[data-pdel]")){P().splice(i,1);saveSession(s);viewSession(skey(s));return}
    const mv=e.target.closest("[data-pmv]");if(mv){const j=i+ +mv.dataset.pmv;const A=P();if(j<0||j>=A.length)return;[A[i],A[j]]=[A[j],A[i]];saveSession(s);viewSession(skey(s));return}});
  const add=$("#pgAdd");if(add)add.addEventListener("click",()=>{const A=P(),last=A[A.length-1];A.push({s:last?last.e||"":s.start_time||"",e:"",k:"training",t:"",p:""});saveSession(s);viewSession(skey(s))});
  const tp=$("#pgTpl");if(tp)tp.addEventListener("click",()=>{P().push(...campTemplate(s.start_time));saveSession(s);viewSession(skey(s))});
  /* Matchday: Anreise, Fahrzeit, Treffpunkt, Zeitplan ab Anpfiff */
  const TR=()=>{s.extra=s.extra||{};s.extra.trip=s.extra.trip||{};return s.extra.trip};
  box.querySelectorAll("[data-trip]").forEach(b=>b.addEventListener("click",()=>{const t=TR();t.mode=b.dataset.trip;if(t.mode==="car")t.home=false;saveSession(s);viewSession(skey(s))}));
  box.querySelectorAll("[data-trb]").forEach(el=>el.addEventListener("change",()=>{const t=TR();t[el.dataset.trb]=el.checked;if(el.dataset.trb==="home"){if(el.checked)t.mode="none";else t.setup=false}saveSession(s);viewSession(skey(s))}));
  box.querySelectorAll("[data-tr]").forEach(el=>el.addEventListener("change",()=>{const k=el.dataset.tr;TR()[k]=k==="min"?(el.value===""?null:+el.value):el.value.trim();saveSession(s)}));
  const mt=$("#pgMatch");if(mt)mt.addEventListener("click",()=>{if(P().length&&!confirm("Den Zeitplan neu berechnen? Deine Änderungen an den Programmpunkten gehen verloren."))return;s.extra.prog=matchTemplate(s);saveSession(s);viewSession(skey(s))})}
function fbBoxHTML(s){const F=FB[s.id]||[];const by=(pid,k)=>F.find(f=>f.player_id===pid&&f.kind===k);const FE=["","😣","🙁","😐","🙂","😄"];
  const rows=s.players.map(pid=>{const pre=by(pid,"pre"),post=by(pid,"post"),co=by(pid,"coach");const pd=(pre&&pre.data)||{},qd=(post&&post.data)||{};
    return `<tr><th class="mxp">${esc(pname(pid))}</th>
      <td>${pre?`<button type="button" class="linkb" data-fbv="pre" data-pid="${esc(pid)}">${FE[+pd.feel]||"✓"} ${pd.pain==="ja"?`<span class="tag off">Beschwerden</span>`:""}</button>`:`<span class="hint">–</span>`}</td>
      <td>${post?`<button type="button" class="linkb" data-fbv="post" data-pid="${esc(pid)}">✓ ${qd.rate&&qd.rate.total?"★"+qd.rate.total:""}</button>`:`<span class="hint">–</span>`}</td>
      <td><button type="button" class="btn sm${co?"":" primary"}" data-fbw="${esc(pid)}">${co?((co.data||{}).pub?"✓ Freigegeben":"✎ Entwurf"):"✎ Schreiben"}</button></td></tr>`}).join("");
  const posts=F.filter(f=>f.kind==="post").map(f=>f.data||{});const R=CAMPR.map(([k,n])=>{const a=avg(posts.map(p=>(p.rate||{})[k]).filter(x=>x));return [n,a]});
  return `<div class="mxwrap"><table class="mx fbt"><thead><tr><th class="mxp">Spieler</th><th>Vorher</th><th>Nachher</th><th>Dein Feedback</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="hint">${F.filter(f=>f.kind==="pre").length}/${s.players.length} Vorher-Checks · ${posts.length}/${s.players.length} Feedbacks danach · Die Spieler sehen dein Feedback erst, wenn es freigegeben ist.</p>
    ${posts.length?`<h3>Bewertung des Lehrgangs <span class="hint">(${posts.length} Antworten, 1–5)</span></h3><ul class="rateb">${R.map(([n,a])=>`<li><span>${esc(n)}</span><span class="rbar"><i style="width:${a?a/5*100:0}%"></i></span><b>${a?a.toFixed(1):"–"}</b></li>`).join("")}</ul>
      ${[["Was war gut?","good"],["Was können wir besser machen?","better"]].map(([t,k])=>{const L=posts.map(p=>p[k]).filter(Boolean);return L.length?`<details><summary>${esc(t)} (${L.length})</summary><ul class="cmts" data-noi18n>${L.map(x=>`<li>«${esc(x)}»</li>`).join("")}</ul></details>`:""}).join("")}`:""}`}
function fbSecHTML(s){if(s.kind!=="lehrgang")return "";
  return `<section class="card"><header><h2>Feedback</h2><span class="hint">Vorher-Check und Feedback der Spieler, dein Feedback an jeden Spieler</span></header>
    ${s.virtual?`<p class="hint">Wird nach dem ersten Speichern verfügbar.</p>`:SQLV<17&&!DEMO?`<p class="hint">Für das Feedback braucht die Datenbank ein Update (Teil 17). <a href="#einstellungen">Zu den Einstellungen</a></p>`:`<div id="fbBox">${FB[s.id]?fbBoxHTML(s):`<p class="hint">Wird geladen …</p>`}</div>`}</section>`}
function bindFb(s){if(s.kind!=="lehrgang"||s.virtual)return;const box=$("#fbBox");if(!box)return;
  if(!FB[s.id])loadFb(s).then(()=>{const b=$("#fbBox");if(b)b.innerHTML=fbBoxHTML(s)});
  box.addEventListener("click",e=>{const v=e.target.closest("[data-fbv]");if(v){fbViewDlg(s,v.dataset.pid,v.dataset.fbv);return}const w=e.target.closest("[data-fbw]");if(w)fbWriteDlg(s,w.dataset.fbw)})}
function fbViewDlg(s,pid,kind){const f=(FB[s.id]||[]).find(x=>x.player_id===pid&&x.kind===kind);if(!f)return;const d=f.data||{};const FE=["","😣 schlecht","🙁 eher schlecht","😐 mittel","🙂 gut","😄 sehr gut"];
  const row=(t,x,u)=>x?`<div class="fbrow"><b>${esc(t)}</b><span${u?" data-noi18n":""}>${esc(x)}</span></div>`:"";
  dlg(`<h2>${esc(pname(pid))}</h2><p class="hint">${kind==="pre"?"Vorher-Check":"Feedback nach dem Lehrgang"} · ${esc(s.title||"Lehrgang")}</p>
    ${kind==="pre"?row("Befinden",FE[+d.feel])+row("Energie",d.energy&&d.energy+"/5")+row("Schlaf",d.sleep&&d.sleep+"/5")+row("Motivation",d.moti&&d.moti+"/5")+row("Beschwerden",d.pain==="ja"?"Ja":"Keine")+row("Was und wo",d.painTxt,1)+row("Zeigen / lernen",d.goal,1)+row("Bemerkung",d.note,1)
      :row("Zufriedenheit mit sich",d.self&&d.self+"/5")+row("Selbstfeedback",d.selfTxt,1)+row("Stärken",d.str,1)+row("Woran arbeiten",d.weak,1)+CAMPR.map(([k,n])=>row(n,(d.rate||{})[k]&&"★".repeat((d.rate||{})[k])+" "+(d.rate||{})[k]+"/5")).join("")+row("Was war gut",d.good,1)+row("Besser machen",d.better,1)}
    <div class="acts"><button type="button" class="btn primary" data-close>Schliessen</button></div>`,dd=>dd.querySelector("[data-close]").addEventListener("click",()=>dd.close()))}
function fbWriteDlg(s,pid){const F=FB[s.id]||[];const cur=F.find(x=>x.player_id===pid&&x.kind==="coach");const d=(cur&&cur.data)||{};const post=(F.find(x=>x.player_id===pid&&x.kind==="post")||{}).data||{};
  dlg(`<h2>Feedback an ${esc(pname(pid))}</h2><p class="hint">${esc(s.title||"Lehrgang")} · Der Spieler sieht es in Stats → Feedbacks, sobald du es freigibst.</p>
    ${post.str||post.weak?`<details class="fbself"><summary>Selbsteinschätzung des Spielers</summary>${post.str?`<p><b>Stärken:</b> <span data-noi18n>${esc(post.str)}</span></p>`:""}${post.weak?`<p><b>Woran arbeiten:</b> <span data-noi18n>${esc(post.weak)}</span></p>`:""}</details>`:""}
    <div class="form"><label>Stärken<textarea data-f="str" rows="3">${esc(d.str||"")}</textarea></label><label>Woran arbeiten<textarea data-f="work" rows="3">${esc(d.work||"")}</textarea></label>
    <label>Allgemein<textarea data-f="text" rows="3">${esc(d.text||"")}</textarea></label><label class="chk"><input type="checkbox" data-f="pub" ${d.pub?"checked":""}> für den Spieler freigeben</label></div>
    <div class="acts"><button type="button" class="btn primary" data-ok>Speichern</button></div>`,dd=>{const v=k=>dd.querySelector(`[data-f=${k}]`);
    dd.querySelector("[data-ok]").addEventListener("click",async()=>{const data={str:v("str").value.trim(),work:v("work").value.trim(),text:v("text").value.trim(),pub:v("pub").checked};
      const row={session_id:s.id,team_id:s.team_id,player_id:pid,kind:"coach",data,updated_at:new Date().toISOString()};
      if(!DEMO){const r=await sb.from("session_feedback").upsert(row,{onConflict:"session_id,player_id,kind"});if(r.error){alert("Nicht gespeichert: "+r.error.message);return}}
      FB[s.id]=(FB[s.id]||[]).filter(x=>!(x.player_id===pid&&x.kind==="coach")).concat([row]);dd.close();const b=$("#fbBox");if(b)b.innerHTML=fbBoxHTML(s);toast(data.pub?"Freigegeben ✓":"Als Entwurf gespeichert")})})}
/* Penaltys: pro Einheit in extra.pens = [{p:spielerId, ok:true|false}]. Statistik: letzte 10 Versuche im Spiel und im Training */
function penStats(tid,pid){const g=[],tr=[];D.ses.filter(x=>x.team_id===tid&&x.extra&&(x.extra.pens||[]).length).sort((a,b)=>(b.date+(b.start_time||"")).localeCompare(a.date+(a.start_time||"")))
    .forEach(x=>x.extra.pens.slice().reverse().forEach(a=>{if(a.p===pid)(x.kind==="spiel"?g:tr).push(!!a.ok)}));
  const f=a=>{const l=a.slice(0,10);return l.length?{ok:l.filter(Boolean).length,n:l.length}:null};return {g:f(g),t:f(tr)}}
function penTxt(st){const p=[];if(st.g)p.push(`Spiel ${st.g.ok}/${st.g.n}`);if(st.t)p.push(`Training ${st.t.ok}/${st.t.n}`);return p.join(" · ")}
/* Wiederholung direkt im Training einstellen und speichern */
function bindRepBox(s){const box=$("#repBox");if(!box)return;bindRep(box);const v=k=>box.querySelector(`[data-f=${k}]`);let touched=false;v("date").addEventListener("input",()=>touched=true);
  $("#repSave").addEventListener("click",async()=>{const hd=main().querySelector(".card.head");const g=k=>hd.querySelector(`[data-s=${k}]`).value;
    const f={rep:v("rep").value,date:v("date").value,until:v("until")?v("until").value:"",dateTouched:touched,title:(g("title")||"").trim()||"Training",start:g("start_time"),end:g("end_time"),place:(g("place")||"").trim(),active:true};
    if(!f.date){v("date").focus();return}if(f.until&&f.until<f.date){alert("«bis» liegt vor dem ersten Training.");return}
    const sl=s.slot_id&&D.slots.find(x=>x.id===s.slot_id);let go=null;
    if(sl){if(f.rep==="once"){f.players=s.players.slice();await makeOnce(s.team_id,f,sl);if(D.slots.includes(sl))return;const n=D.ses.find(x=>x.team_id===s.team_id&&x.date===f.date&&!x.slot_id&&x.title===f.title);go=n&&n.id}
      else{f.players=sl.players||[];f.active=sl.active!==false;const row=await storeSlot(sl,s.team_id,f);if(!row)return;
        if(!s.virtual){Object.assign(s,{title:f.title,start_time:f.start,end_time:f.end,place:f.place});saveSession(s);go=s.id}
        else{let d=CZW.parseDk(f.date>s.date?f.date:s.date);for(let i=0;i<70&&!CZW.slotOn(row,d);i++)d=CZW.addDays(d,1);go=CZW.slotOn(row,d)?"v:"+row.id+":"+CZW.dk(d):null}
        toast("Gespeichert ✓")}}
    else{if(f.rep==="once"){Object.assign(s,{date:f.date,title:f.title,start_time:f.start,end_time:f.end,place:f.place});saveSession(s);go=s.id;toast("Gespeichert ✓")}
      else{const row=await storeSlot(null,s.team_id,Object.assign(f,{players:s.players.slice()}));if(!row)return;Object.assign(s,{slot_id:row.id,date:f.date,title:f.title,start_time:f.start,end_time:f.end,place:f.place});saveSession(s);go=s.id;toast("Wiederkehrendes Training angelegt ✓")}}
    if(go){if(location.hash==="#s/"+go)viewSession(go);else location.hash="#s/"+go}else location.hash="#trainings"})}
function penRecHTML(s){if(s.virtual&&!s.players.length)return "";const L=sesLines(s);const list=(s.extra&&s.extra.pens)||[];
  const takers=((L&&L.pen)||[]).filter(Boolean);const order=[...takers.filter(id=>s.players.includes(id)),...s.players.filter(id=>!takers.includes(id)).sort(byName)];
  const row=id=>{const st=penStats(s.team_id,id);const r=list.filter(a=>a.p===id);return `<li><span class="pnm">${takers.includes(id)?`<b class="pnr">${takers.indexOf(id)+1}</b>`:""}<b>${esc(pname(id))}</b><small>${esc(penTxt(st))}</small></span>
    <span class="pres">${r.map(a=>a.ok?"✓":"✗").join(" ")}</span><span class="pbt"><button type="button" class="mini ok" data-penok="${esc(id)}" aria-label="Penalty verwandelt: ${esc(pname(id))}">✓</button><button type="button" class="mini ko" data-penko="${esc(id)}" aria-label="Penalty verschossen: ${esc(pname(id))}">✗</button></span></li>`};
  return `<details class="ldet penrec"${list.length||s.kind==="spiel"?" open":""}><summary>Penaltys ${list.length?`<span class="hint">${list.filter(a=>a.ok).length}/${list.length} verwandelt</span>`:""}</summary>
    <p class="hint">Nach jedem Penalty ✓ (Tor) oder ✗ antippen. Die Statistik zählt die letzten 10 Versuche im Spiel und im Training.</p>
    <ul class="penrows">${order.slice(0,takers.length?Math.max(takers.length,5):order.length).map(row).join("")}</ul>
    ${takers.length&&order.length>takers.length?`<details class="penmore"><summary>Weitere Spieler</summary><ul class="penrows">${order.slice(Math.max(takers.length,5)).map(row).join("")}</ul></details>`:""}
    ${list.length?`<p><button type="button" class="btn sm ghost" id="penUndo">Letzten Penalty löschen</button></p>`:""}</details>`}
function bindPenRec(s){const m=main();const add=(pid,ok)=>{s.extra=Object.assign({},s.extra,{pens:[...((s.extra&&s.extra.pens)||[]),{p:pid,ok}]});saveSession(s);const y=scrollY;viewSession(skey(s));scrollTo(0,y);toast(first(pname(pid))+(ok?": Tor ✓":": kein Tor"))};
  m.querySelectorAll("[data-penok]").forEach(b=>b.addEventListener("click",()=>add(b.dataset.penok,true)));
  m.querySelectorAll("[data-penko]").forEach(b=>b.addEventListener("click",()=>add(b.dataset.penko,false)));
  const u=$("#penUndo");if(u)u.addEventListener("click",()=>{s.extra=Object.assign({},s.extra,{pens:((s.extra&&s.extra.pens)||[]).slice(0,-1)});saveSession(s);viewSession(skey(s))})}
function replaceDlg(s,li,k){const t=teamById(s.team_id),L=sesLines(s);if(!t||!L)return;const sl=posSlots(L).find(x=>x[0]===k)||[];const type=sl[1],xpos=sl[2];const cur=(L.lines[li]||{})[k];
  const where=id=>whereIn(L,id).join(" ");
  const FO={g:0,y:1,n:2,r:3};const cand=s.players.filter(id=>id!==cur).sort((a,b)=>(!!where(a))-(!!where(b))||FO[fitAt(t.id,a,type,xpos)]-FO[fitAt(t.id,b,type,xpos)]||byName(a,b));
  dlg(`<h2>${esc(SLOTN[k]||k)} · Linie ${esc(lineLabel(L,li))}</h2>
    ${cur?`<p><b>${esc(pname(cur))}</b>${s.players.includes(cur)?"":` <span class="tag off">nicht im Training</span>`}</p>`:`<p class="hint">Position frei.</p>`}
    <p class="hint">Ersetzen durch (zuerst Spieler ohne Linie, dann nach Position):</p>
    <div class="rpl">${cand.map(id=>`<button type="button" data-pick="${esc(id)}"><span class="lgd fit-${fitAt(t.id,id,type,xpos)}"></span><b>${esc(pname(id))}</b><small>${esc(where(id))}</small></button>`).join("")||`<p class="hint">Keine weiteren Spieler im Training.</p>`}</div>
    <div class="acts">${cur?`<button type="button" class="btn ghost" data-pick="">Position leeren</button>`:""}</div>`,d=>{
    d.querySelectorAll("[data-pick]").forEach(b=>b.addEventListener("click",()=>{const pid=b.dataset.pick;const nl=JSON.parse(JSON.stringify(L));const ln=nl.lines[li]=nl.lines[li]||{};
      const other=pid&&Object.keys(ln).find(kk=>kk!==k&&ln[kk]===pid);if(other){if(cur)ln[other]=cur;else delete ln[other]}
      if(pid)ln[k]=pid;else delete ln[k];setSesLines(s,nl);d.close();viewSession(skey(s));toast(pid?first(pname(pid))+" → "+(SLOTN[k]||k):"Position geleert")}))})}
/* letztes vergangenes Training mit eigenen Linien (für «übernehmen») */
function lastLinesSession(t){return D.ses.filter(x=>x.team_id===t.id&&x.extra&&hasLines(x.extra.lines)&&sesOver(x)).sort((a,b)=>(b.date+(b.start_time||"")).localeCompare(a.date+(a.start_time||"")))[0]||null}
/* Passt der Spieler? g = bevorzugt (und Stockseite passt), y = möglich oder falsche Stockseite, r = keine seiner Positionen, n = nichts erfasst.
   Seite aus der x-Position: links < 80, rechts > 120. Rechtsausleger (R) passen links, Linksausleger (L) rechts. */
const fitOf=(tid,pid,type)=>fitAt(tid,pid,type,100);
function fitAt(tid,pid,type,x){const i=infoOf(tid,pid);const side=x<80?"L":x>120?"R":"";
  let f=type==="*"?(i.pref==="G"?"r":"n"):!i.pref&&!(i.positions||[]).length?"n":i.pref===type?"g":(i.positions||[]).includes(type)?"y":"r";
  if(type==="G"||!side||!i.stick||f==="r")return f;const good=i.stick!==side;
  if(type==="*")return good?"g":"y";return f==="g"&&!good?"y":f}
/* Ganzes Feld (40 × 20 m, Länge leicht gestaucht): oben das gegnerische Tor (Angriff nach oben), unten das eigene.
   x: 10 Einheiten pro Meter, y: 9 pro Meter. Torlinie 3,5 m vor der Bande, Torraum 5 × 4 m, Goalieraum 2,5 × 1 m, Tor 1,6 m. */
function rinkSVG(inner,cls){const goal=(gl,dir)=>{const f=v=>gl+dir*v;const yr=(a,b)=>`y="${Math.min(f(a),f(b))}" height="${Math.abs(f(b)-f(a))}"`;
    return `<rect x="75" ${yr(-4.5,36)} width="50" class="rk-ln"/><rect x="87.5" ${yr(0,9)} width="25" class="rk-ln"/><rect x="92" ${yr(-6,0)} width="16" class="rk-goal"/>
      <line x1="92" y1="${gl}" x2="108" y2="${gl}" class="rk-ln"/><circle cx="35" cy="${gl}" r="2" class="rk-dot"/><circle cx="165" cy="${gl}" r="2" class="rk-dot"/>`};
  return `<svg class="rink ${cls||""}" viewBox="0 0 200 360" role="img" aria-label="Unihockeyfeld">
  <rect x="2" y="2" width="196" height="356" rx="26" class="rk-bg"/>${goal(31.5,1)}${goal(328.5,-1)}${inner}</svg>`}
/* Feld mit Positionen; attrs(k) = data-Attribute der Position */
function fieldHTML(t,slots,asg,attrs,o){o=o||{};
  return rinkSVG(slots.map(([k,type,x,y])=>{const pid=asg[k];const absent=o.present&&pid&&!o.present.includes(pid);const fit=pid&&!o.readonly?fitAt(t.id,pid,type,x):"";const inf=pid?infoOf(t.id,pid):{};
    const nm=pid?first(pname(pid)):"";const lab=/^P\d$/.test(k)?k.slice(1):k;
    return `<g class="slot${pid?" on":""}${absent?" absent":""}${fit?" fit-"+fit:""}${o.move?" mv":""}" ${attrs(k)} ${o.readonly?"":`tabindex="0" role="button" aria-label="${esc(SLOTN[k]||k)}${pid?": "+esc(pname(pid)):""}"`}>
      <circle cx="${x}" cy="${y}" r="15"/><text x="${x}" y="${y+4}" class="sl">${esc(lab)}</text>${pid?`<text x="${x}" y="${y+28}" class="pn">${esc(nm)}${inf.stick?` (${esc(inf.stick)})`:""}</text>`:""}</g>`}).join(""),o.move?"moving":"")}
function lineFieldHTML(t,L,li,o){return fieldHTML(t,posSlots(L),L.lines[li]||{},k=>`data-line="${li}" data-slot="${k}"`,o)}
function stFieldHTML(t,L,k,ui,o){return fieldHTML(t,stSlots(L,k),((L.st[k].u||[])[ui]||{}).sl||{},key=>`data-st="${k}" data-u="${ui}" data-slot="${key}"`,o)}
function playerInfoDlg(tid,pid,done){const x=Object.assign({positions:[],pref:"",stick:"",lvl:2},infoOf(tid,pid));const sel=new Set(x.positions||[]);
  dlg(`<h2>${esc(pname(pid))}</h2><p class="hint">Nur für Coaches sichtbar.</p><div class="form">
    <fieldset><legend>Mögliche Positionen</legend><div class="chips" data-ps>${POS.map(([k,n])=>`<button type="button" class="chip" data-p="${k}" aria-pressed="${sel.has(k)}">${esc(n)}</button>`).join("")}</div></fieldset>
    <fieldset><legend>Bevorzugte Position</legend><div class="chips" data-pf>${POS.map(([k,n])=>`<button type="button" class="chip" data-f="${k}" aria-pressed="${x.pref===k}">${esc(n)}</button>`).join("")}</div></fieldset>
    <fieldset><legend>Stockauslage</legend><div class="chips">${[["L","Links"],["R","Rechts"]].map(([k,n])=>`<button type="button" class="chip" data-st="${k}" aria-pressed="${x.stick===k}">${esc(n)}</button>`).join("")}</div><p class="hint">Rechtsausleger spielen am besten links, Linksausleger rechts.</p></fieldset>
    <fieldset><legend>Stärke (für ausgeglichene Teams)</legend><div class="chips">${[1,2,3].map(l=>`<button type="button" class="chip" data-l="${l}" aria-pressed="${(x.lvl||2)===l}">${l}</button>`).join("")}</div></fieldset></div>
    ${SQLV<14&&!DEMO?`<p class="hint">Zum Speichern braucht es den SQL-Teil 14 (⚙ Einstellungen).</p>`:""}
    <div class="acts"><button type="button" class="btn primary" data-ok>Speichern</button></div>`,d=>{
    const press=(sel2,attr,val)=>d.querySelectorAll(sel2).forEach(b=>b.setAttribute("aria-pressed",b.dataset[attr]===String(val)));
    d.querySelectorAll("[data-p]").forEach(b=>b.addEventListener("click",()=>{const k=b.dataset.p;sel.has(k)?sel.delete(k):sel.add(k);b.setAttribute("aria-pressed",sel.has(k))}));
    d.querySelectorAll("[data-f]").forEach(b=>b.addEventListener("click",()=>{x.pref=x.pref===b.dataset.f?"":b.dataset.f;if(x.pref){sel.add(x.pref);d.querySelectorAll("[data-p]").forEach(c=>c.setAttribute("aria-pressed",sel.has(c.dataset.p)))}press("[data-f]","f",x.pref)}));
    d.querySelectorAll("[data-st]").forEach(b=>b.addEventListener("click",()=>{x.stick=x.stick===b.dataset.st?"":b.dataset.st;press("[data-st]","st",x.stick)}));
    d.querySelectorAll("[data-l]").forEach(b=>b.addEventListener("click",()=>{x.lvl=+b.dataset.l;press("[data-l]","l",x.lvl)}));
    d.querySelector("[data-ok]").addEventListener("click",async()=>{const row={team_id:tid,player_id:pid,lvl:x.lvl||2,pos:x.pref==="V"?"V":x.pref==="G"?"G":"S",positions:POS.map(p=>p[0]).filter(k=>sel.has(k)),pref:x.pref||null,stick:x.stick||null};
      let cur=D.tpi.find(y=>y.team_id===tid&&y.player_id===pid);if(cur)Object.assign(cur,row);else D.tpi.push(row);
      if(!DEMO&&SQLV>=13){const send=SQLV>=14?row:{team_id:tid,player_id:pid,lvl:row.lvl,pos:row.pos};const r=await sb.from("team_player_info").upsert(send);if(r.error){alert("Nicht gespeichert: "+r.error.message);return}}
      d.close();done&&done()})})}
/* Vorschlag: Linie 1 mit den stärksten Spielern, bevorzugte Position und passende Stockseite zuerst.
   Mehrere Teams: abwechselnd verteilt (A1, B1, A2, B2 …), jedes Team bekommt einen eigenen Goalie. */
function autoLines(t,L){const slots=posSlots(L);const ps=teamPlayers(t.id);const used=new Set();const FV={g:4,y:2,n:1,r:0};
  const gk=ps.filter(id=>infoOf(t.id,id).pref==="G").sort((a,b)=>(infoOf(t.id,b).lvl||2)-(infoOf(t.id,a).lvl||2));gk.forEach(id=>used.add(id));
  const order=slots.filter(x=>x[0]!=="G").sort((a,b)=>ps.filter(id=>fitAt(t.id,id,a[1],a[2])!=="r").length-ps.filter(id=>fitAt(t.id,id,b[1],b[2])!=="r").length);
  const lines=L.lines.map(()=>({}));
  for(let j=0;j<L.n;j++)for(let ti=0;ti<L.nt;ti++){const line=lines[ti*L.n+j];order.forEach(([k,type,x])=>{const c=ps.filter(id=>!used.has(id)).map(id=>({id,v:FV[fitAt(t.id,id,type,x)]+(infoOf(t.id,id).lvl||2)*.8})).sort((a,b)=>b.v-a.v)[0];
    if(c){line[k]=c.id;used.add(c.id)}})}
  lines.forEach((line,i)=>{const g=gk[Math.floor(i/L.n)];if(g)line.G=g});
  return Object.assign({},L,{lines,gk:gk.slice(L.nt,L.nt+1)})}
/* Anzahl Teams oder Linien ändern: Linien pro Team behalten */
function resizeLines(L,nt,n){const out=[];for(let ti=0;ti<nt;ti++)for(let j=0;j<n;j++)out.push(ti<L.nt&&j<L.n?L.lines[ti*L.n+j]||{}:{});return Object.assign({},L,{nt,n,lines:out})}
let linePick=null;
/* Penaltys: Rangliste 1–5 und Statistik aller Spieler des Teams */
function penaltyPartHTML(t,L){const ps=teamPlayers(t.id);const rows=ps.map(id=>{const st=penStats(t.id,id);const ok=(st.g?st.g.ok:0)+(st.t?st.t.ok:0),n=(st.g?st.g.n:0)+(st.t?st.t.n:0);return {id,st,ok,n,q:n?ok/n:-1}}).sort((a,b)=>b.q-a.q||b.n-a.n||byName(a.id,b.id));
  return `<section class="card"><header><h2>Penaltyschützen</h2><span class="hint">Reihenfolge 1–5, vor jedem Spiel anpassen. Aus der Liste unten ziehen oder antippen; ziehen zum Tauschen.</span></header>
    <div class="gkslots penl">${L.pen.map((pid,i)=>`<button type="button" class="gks pen${pid?" on":""}" data-pen="${i}"><b class="pnr">${i+1}</b>${pid?`${esc(pname(pid))}${(()=>{const x=penTxt(penStats(t.id,pid));return x?` <small>${esc(x)}</small>`:""})()}`:"+ Schütze"}</button>`).join("")}</div></section>
   <section class="card"><header><h2>Statistik</h2><span class="hint">Letzte 10 Versuche im Spiel und im Training – erfasst im Training oder Spiel unter «Penaltys»</span></header>
    ${rows.some(r=>r.n)?`<div class="mxwrap"><table class="mx pst"><thead><tr><th class="mxp">Spieler</th><th>Spiel</th><th>Training</th><th>Quote</th></tr></thead><tbody>${rows.map(r=>`<tr><th class="mxp">${esc(pname(r.id))}</th><td>${r.st.g?`${r.st.g.ok}/${r.st.g.n}`:"–"}</td><td>${r.st.t?`${r.st.t.ok}/${r.st.t.n}`:"–"}</td><td>${r.n?Math.round(r.q*100)+" %":"–"}</td></tr>`).join("")}</tbody></table></div>`
      :`<p class="empty">Noch keine Penaltys erfasst. Öffne ein Training oder Spiel und tippe unter «Penaltys» nach jedem Versuch ✓ oder ✗.</p>`}</section>`}
let linePart="linien",benchOpen=(()=>{try{const v=localStorage.getItem("cz-planung-bench");return v==null?!matchMedia("(max-width:600px)").matches:v==="1"}catch(e){return true}})();
function viewLines(part){if(part)linePart=part;const P=linePart;const teams=myTeams();if(!teams.length){main().innerHTML=tabs(P)+`<section class="card"><p class="empty">Noch kein Team. <a class="btn sm primary" href="#teams">Team anlegen</a></p></section>`;return}
  const t=teams.find(x=>x.id===UI.team)||teams.slice().sort((a,b)=>teamPlayers(b.id).length-teamPlayers(a.id).length)[0];const L=linesOf(t);const ps=teamPlayers(t.id).sort(byName);
  const desc=L.system==="custom"?"Eigene Formation: Positionen frei verschoben":(SYSTEMS[L.system]||SYSTEMS["2-1-2"]).d;
  const lineCard=i=>`<section class="card lcard"><header><h3>Linie ${i%L.n+1}</h3></header>${lineFieldHTML(t,L,i)}</section>`;
  const anyLine=L.lines.some(lineUsed);
  main().innerHTML=tabs(P)+`<div class="bar"><div class="chips" role="group" aria-label="Team">${teams.map(x=>`<button type="button" class="chip" data-team="${esc(x.id)}" aria-pressed="${x.id===t.id}">${esc(x.name)}</button>`).join("")}</div></div>
   ${sqlBanner(14)}
   ${P!=="linien"?"":`
   ${(()=>{const ls=lastLinesSession(t);if(!ls||sameLines(ls.extra.lines,L))return "";const d=CZW.parseDk(ls.date);
     return `<section class="card lastl"><p>Letztes Training mit anderen Linien: <b>${esc(ls.title||"Training")} · ${esc(DAYN[d.getDay()])} ${fmtD(d)}</b></p><p><button type="button" class="btn sm" id="lastL">Diese Linien übernehmen</button> <a class="btn sm ghost" href="#s/${esc(ls.id)}">Training ansehen</a></p></section>`})()}
   <section class="card"><header><h2>Spielsystem</h2><span class="hint">${esc(desc)}</span></header>
    <div class="chips" role="radiogroup" aria-label="Spielsystem">${Object.entries(SYSTEMS).map(([k,x])=>`<button type="button" class="chip" data-sys="${k}" aria-pressed="${L.system===k}">${esc(x.n)}</button>`).join("")}${(L.custom||[]).length?`<button type="button" class="chip" data-sys="custom" aria-pressed="${L.system==="custom"}">Eigene Formation</button>`:""}</div>
    <div class="btnrow"><span class="hint">Teams</span><button type="button" class="mini" data-nt="-1" aria-label="ein Team weniger">−</button><b>${L.nt}</b><button type="button" class="mini" data-nt="1" aria-label="ein Team mehr">+</button>
      <span class="hint">Linien${L.nt>1?" pro Team":""}</span><button type="button" class="mini" data-n="-1" aria-label="eine Linie weniger">−</button><b>${L.n}</b><button type="button" class="mini" data-n="1" aria-label="eine Linie mehr">+</button></div>
    <div class="btnrow"><button type="button" class="btn sm primary" id="autoL">Vorschlag aus Positionen</button><button type="button" class="btn sm" id="pdfL">📄 Aufstellung als PDF</button>${moreMenu(`<button type="button" id="clearL">Alle Linien leeren</button>`)}</div>
    <p class="hint">✥ Eigene Formation: einen Kreis aufs freie Feld ziehen – die Position wandert mit, in allen Linien. Auf eine andere Position oder die Spielerliste gezogen, wechselt der Spieler.</p></section>
   ${anyLine?"":`<section class="card emptyc"><p><b>Noch keine Linien.</b> Lass dir einen Vorschlag aus den erfassten Positionen machen – oder zieh die Spieler aus der Liste unten auf die Positionen.</p><button type="button" class="btn sm primary" id="autoL2">Vorschlag aus Positionen</button></section>`}
   ${L.nt>1?`<div class="lteams" style="--nt:${L.nt}">${[...Array(L.nt)].map((_,ti)=>`<div class="lteam"><h3 class="lth b${ti}">${esc(TEAMN[ti])}</h3><div class="lgrid">${[...Array(L.n)].map((_,j)=>lineCard(ti*L.n+j)).join("")}</div></div>`).join("")}</div>`
     :`<div class="lgrid">${L.lines.map((_,i)=>lineCard(i)).join("")}</div>`}
   <div class="lgrid"><section class="card lcard"><header><h3>Ersatzgoalie</h3></header><p class="hint">Der Goalie steht in jeder Linie unten im Tor (G).</p><div class="gkslots">${[0].map(i=>{const pid=L.gk[i];return `<button type="button" class="gks${pid?" on":""}" data-gk="${i}">${pid?`🥅 ${esc(pname(pid))}`:"+ Ersatzgoalie"}</button>`}).join("")}</div></section>
    <section class="card lcard"><header><h3>Farben</h3></header><p class="hint lleg"><span class="lgd fit-g"></span>passt (Position und Stockseite) <span class="lgd fit-y"></span>möglich oder falsche Seite <span class="lgd fit-r"></span>keine seiner Positionen · (L)/(R) = Stockauslage. Rechtsausleger spielen am besten links, Linksausleger rechts.</p></section></div>`}
   ${P!=="special"?"":`<section class="card"><header><h2>Special Teams</h2><span class="hint">Von links nach rechts: Powerplay, Boxplay, 6:5. Positionen frei verschiebbar.</span></header>
    <div class="stctl">${Object.entries(STS).map(([k,S2])=>{const SX=L.st[k];return `<div class="strow"><div><b>${esc(S2.n)}</b> <span class="hint">${esc(S2.d)}</span></div>
      <div class="btnrow"><span class="hint">Formationen</span><button type="button" class="mini" data-sn="-1" data-k="${k}" aria-label="eine Formation weniger">−</button><b>${SX.n}</b><button type="button" class="mini" data-sn="1" data-k="${k}" aria-label="eine Formation mehr">+</button>
        ${moreMenu(`${Object.keys(SX.pos||{}).length?`<button type="button" data-rs="${k}">Positionen zurücksetzen</button>`:""}<button type="button" data-cl="${k}">Leeren</button>`)}</div></div>`}).join("")}</div>
    ${stUsed(L)?"":`<p class="hint emptyh"><b>Noch niemand eingeteilt.</b> Zieh die Spieler aus der Liste unten auf die Positionen. Einen Kreis aufs freie Feld ziehen verschiebt die Position.</p>`}</section>
   <div class="lgrid stgrid">${Object.entries(STS).map(([k,S2])=>{const SX=L.st[k];return SX.u.map((u,ui)=>`<section class="card lcard st-${k}"><header><h3>${esc(S2.n)}${SX.n>1?" · "+(ui+1):""}</h3></header>${stFieldHTML(t,L,k,ui)}
     ${S2.ext?`<div class="gkslots ext"><span class="hint">Ergänzung (nicht auf dem Feld)</span>${[...Array(S2.ext)].map((_,xi)=>{const pid=(u.ext||[])[xi];return `<button type="button" class="gks${pid?" on":""}" data-st="${k}" data-u="${ui}" data-ext="${xi}">${pid?esc(pname(pid)):"+ Ergänzung"}</button>`}).join("")}</div>`:""}</section>`).join("")}).join("")}</div>`}
   ${P!=="penalty"?"":penaltyPartHTML(t,L)}
   <section class="card bench${benchOpen?"":" min"}"><header><h2>Spieler <span class="cnt">${ps.length}</span></h2><button type="button" class="btn sm ghost benchtg" id="benchTg" aria-expanded="${benchOpen}">${benchOpen?"▾ kleiner":"▴ alle zeigen"}</button><span class="hint">Grün = noch in keiner Linie. Auf eine Position ziehen – oder antippen und dann die Position antippen. Auch in eine zweite Linie möglich. ✎ = Positionen und Stock</span></header>
    <div class="benchl" data-bench>${ps.map(id=>{const x=infoOf(t.id,id);const w=whereIn(L,id,true);const inLine=whereIn(L,id).length>0;return `<span class="bp${inLine?" used":" free"}${linePick===id?" sel":""}" data-pid="${esc(id)}" tabindex="0" role="button" aria-pressed="${linePick===id}">${dot(stOf(id).z)}<b>${esc(pname(id))}</b>
      <small>${x.pref?esc(x.pref):"–"}${(x.positions||[]).filter(p=>p!==x.pref).length?"/"+(x.positions||[]).filter(p=>p!==x.pref).join("/"):""}${x.stick?" · "+esc(x.stick):""}</small>${w.length?`<span class="bpl">${esc(w.join(" "))}</span>`:""}
      <button type="button" class="bpe" data-edit="${esc(id)}" aria-label="Positionen und Stock von ${esc(pname(id))}">✎</button></span>`}).join("")||`<span class="hint">Noch keine Spieler im Team.</span>`}</div></section>`;
  const m=main();const upd=nl=>{saveLines(t,nl);viewLines()};
  m.querySelectorAll("[data-team]").forEach(b=>b.addEventListener("click",()=>{UI.team=b.dataset.team;saveUI();linePick=null;viewLines()}));
  m.querySelectorAll("[data-sys]").forEach(b=>b.addEventListener("click",()=>{const k=b.dataset.sys;if(k===L.system)return;const ns=k==="custom"?L.custom:SYSTEMS[k].slots,os=posSlots(L);
    /* Spieler behalten, wenn der Positionstyp im neuen System vorkommt */
    const lines=L.lines.map(ln=>{const out={},left=Object.entries(ln).map(([kk,id])=>({id,type:(os.find(x=>x[0]===kk)||[])[1],k:kk}));
      ns.forEach(([kk,type])=>{const i=left.findIndex(x=>x.k===kk)>=0?left.findIndex(x=>x.k===kk):left.findIndex(x=>x.type===type);if(i>=0){out[kk]=left[i].id;left.splice(i,1)}});
      ns.forEach(([kk])=>{if(!out[kk]&&left.length)out[kk]=left.shift().id});return out});
    upd(Object.assign({},L,{system:k,lines}))}));
  m.querySelectorAll("[data-n]").forEach(b=>b.addEventListener("click",()=>upd(resizeLines(L,L.nt,Math.max(1,Math.min(5,L.n+ +b.dataset.n))))));
  m.querySelectorAll("[data-nt]").forEach(b=>b.addEventListener("click",()=>upd(resizeLines(L,Math.max(1,Math.min(3,L.nt+ +b.dataset.nt)),L.n))));
  m.querySelectorAll("[data-sn]").forEach(b=>b.addEventListener("click",()=>{const nl=JSON.parse(JSON.stringify(L));const x=nl.st[b.dataset.k];x.n=Math.max(1,Math.min(3,x.n+ +b.dataset.sn));upd(linesFrom(nl))}));
  m.querySelectorAll("[data-rs]").forEach(b=>b.addEventListener("click",()=>{const nl=JSON.parse(JSON.stringify(L));nl.st[b.dataset.rs].pos={};upd(nl)}));
  m.querySelectorAll("[data-cl]").forEach(b=>b.addEventListener("click",()=>{if(!confirm("Diese Special Teams leeren?"))return;const nl=JSON.parse(JSON.stringify(L));const x=nl.st[b.dataset.cl];x.u=x.u.map(()=>({sl:{},ext:[]}));upd(nl)}));
  const ll=$("#lastL");if(ll)ll.addEventListener("click",()=>{const ls=lastLinesSession(t);if(ls){takeLines(ls);viewLines()}});
  const on=(id,f)=>{const el=$("#"+id);if(el)el.addEventListener("click",f)};
  on("pdfL",()=>linesPDF(t,L));
  const auto=()=>{if(L.lines.some(x=>Object.keys(x).length)&&!confirm("Aktuelle Linien durch einen Vorschlag ersetzen?"))return;upd(autoLines(t,L))};on("autoL",auto);on("autoL2",auto);
  on("clearL",()=>{if(!confirm("Alle Linien leeren?"))return;upd(Object.assign({},L,{lines:L.lines.map(()=>({})),gk:[]}))});
  on("benchTg",e=>{e.stopPropagation();benchOpen=!benchOpen;try{localStorage.setItem("cz-planung-bench",benchOpen?"1":"0")}catch(_){}viewLines()});
  /* Ziele: Linien-Position {line,slot}, Special-Team-Position {st,u,slot}, Ergänzung {st,u,ext}, Ersatzgoalie {gk}, Bank */
  const getT=(X,tg)=>tg.pen!=null?X.pen[tg.pen]:tg.gk!=null?X.gk[tg.gk]:tg.ext!=null?(X.st[tg.st].u[tg.u].ext||[])[tg.ext]:tg.st?X.st[tg.st].u[tg.u].sl[tg.slot]:X.lines[tg.line][tg.slot];
  const setT=(X,tg,v)=>{if(tg.pen!=null){X.pen[tg.pen]=v||null;return}if(tg.gk!=null){X.gk[tg.gk]=v||null;return}if(tg.ext!=null){const e=X.st[tg.st].u[tg.u].ext=X.st[tg.st].u[tg.u].ext||[];e[tg.ext]=v||null;return}
    const o=tg.st?X.st[tg.st].u[tg.u].sl:X.lines[tg.line];if(v)o[tg.slot]=v;else delete o[tg.slot]};
  const groupOf=(X,tg)=>tg.gk!=null||tg.pen!=null?null:tg.st?X.st[tg.st].u[tg.u]:{sl:X.lines[tg.line]};
  const put=(pid,from,to)=>{const nl=JSON.parse(JSON.stringify(L));nl.gk=[nl.gk[0]||null];const occ=to?getT(nl,to):null;
    if(from)setT(nl,from,null);
    /* Penaltyschütze nur einmal in der Rangliste */if(to&&to.pen!=null&&!(from&&from.pen!=null))nl.pen=nl.pen.map(x=>x===pid?null:x);
    if(to){/* in derselben Linie/Formation nur einmal */const g=groupOf(nl,to);if(g&&!from){Object.keys(g.sl).forEach(k=>{if(g.sl[k]===pid&&!(to.slot===k&&!to.ext))delete g.sl[k]});if(g.ext)g.ext=g.ext.map(x=>x===pid?null:x)}
      if(occ&&from)setT(nl,from,occ);setT(nl,to,pid)}
    nl.gk=nl.gk.filter(Boolean);Object.values(nl.st).forEach(x=>x.u.forEach(u=>{u.ext=(u.ext||[]).map(v=>v||null)}));linePick=null;upd(nl)};
  const target=el=>{if(!el)return null;const sl=el.closest("[data-slot]");if(sl&&m.contains(sl))return sl.dataset.st?{st:sl.dataset.st,u:+sl.dataset.u,slot:sl.dataset.slot}:{line:+sl.dataset.line,slot:sl.dataset.slot};
    const ex=el.closest("[data-ext]");if(ex)return {st:ex.dataset.st,u:+ex.dataset.u,ext:+ex.dataset.ext};const pn=el.closest("[data-pen]");if(pn&&m.contains(pn))return {pen:+pn.dataset.pen};const g=el.closest("[data-gk]");if(g)return {gk:+g.dataset.gk};if(el.closest("[data-bench]"))return "bench";return null};
  const pidAt=tg=>tg&&tg!=="bench"?getT(L,tg):null;
  m.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();playerInfoDlg(t.id,b.dataset.edit,viewLines)}));
  /* Positionen verschieben (eigene Formation / Special Teams) */
  const svgPt=(svg,e)=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const r=p.matrixTransform(svg.getScreenCTM().inverse());return [Math.round(Math.max(16,Math.min(184,r.x))),Math.round(Math.max(16,Math.min(344,r.y)))]};
  const savePos=(tg,xy)=>{const nl=JSON.parse(JSON.stringify(L));if(tg.st){nl.st[tg.st].pos=Object.assign({},nl.st[tg.st].pos,{[tg.slot]:xy})}else{nl.custom=posSlots(nl).map(s=>s[0]===tg.slot?[s[0],s[1],xy[0],xy[1]]:s);nl.system="custom"}upd(nl)};
  /* Ziehen mit Finger oder Maus (Drag & Drop):
     Spieler aus der Liste → auf eine Position. Kreis auf dem Feld → auf eine andere Position oder die Liste = Spieler wechselt;
     aufs freie Feld = die Position wandert dorthin (eigene Formation bzw. Special-Team-Position). */
  let drag=null;
  m.onpointerdown=e=>{if(e.target.closest("[data-edit]"))return;const bp=e.target.closest(".bp");const slotG=e.target.closest("g.slot");
    if(slotG&&m.contains(slotG)){const tg=target(slotG);const c=slotG.querySelector("circle");drag={from:tg,pid:pidAt(tg)||null,g:slotG,svg:slotG.ownerSVGElement,x0:+c.getAttribute("cx"),y0:+c.getAttribute("cy"),x:e.clientX,y:e.clientY,moved:false,ghost:null};e.preventDefault();return}
    const tg=target(e.target);const src=bp?{pid:bp.dataset.pid,from:null}:(tg&&tg!=="bench"&&pidAt(tg)?{pid:pidAt(tg),from:tg}:null);
    if(!src)return;drag=Object.assign(src,{x:e.clientX,y:e.clientY,moved:false,ghost:null})};
  const ghostAt=(d,e,show)=>{if(!d.ghost&&show&&d.pid){d.ghost=document.createElement("div");d.ghost.className="dragghost";d.ghost.textContent=first(pname(d.pid));document.body.appendChild(d.ghost)}
    if(d.ghost){d.ghost.hidden=!show;d.ghost.style.left=e.clientX+"px";d.ghost.style.top=e.clientY+"px"}};
  m.onpointermove=e=>{if(!drag)return;if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
    if(drag.g){if(!drag.moved){drag.moved=true;drag.g.style.pointerEvents="none";drag.g.classList.add("dragging");try{m.setPointerCapture(e.pointerId)}catch(_){}}
      const r=drag.svg.getBoundingClientRect(),inside=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
      const [x,y]=svgPt(drag.svg,e);drag.xy=[x,y];drag.g.setAttribute("transform",`translate(${x-drag.x0} ${y-drag.y0})`);ghostAt(drag,e,!inside);e.preventDefault();return}
    if(!drag.moved){drag.moved=true;try{m.setPointerCapture(e.pointerId)}catch(_){}}
    ghostAt(drag,e,true);e.preventDefault()};
  m.onpointerup=e=>{if(!drag)return;const d=drag;drag=null;if(d.ghost)d.ghost.remove();if(!d.moved)return;
    const el=document.elementFromPoint(e.clientX,e.clientY);const tg=target(el);
    if(d.g){const same=tg&&tg!=="bench"&&JSON.stringify(tg)===JSON.stringify(d.from);
      if(d.pid&&tg==="bench"){put(d.pid,d.from,null);return}
      if(d.pid&&tg&&tg!=="bench"&&!same){put(d.pid,d.from,tg);return}
      if(el&&d.svg.contains(el)&&d.xy&&d.from.ext==null&&d.from.gk==null){savePos(d.from,d.xy);return}
      viewLines();return}
    if(tg==="bench"){if(d.from)put(d.pid,d.from,null)}else if(tg)put(d.pid,d.from,tg)};
  /* Tippen: Spieler wählen, dann Position tippen */
  m.querySelectorAll(".bp").forEach(bp=>bp.addEventListener("click",e=>{if(e.target.closest("[data-edit]"))return;e.stopPropagation();linePick=linePick===bp.dataset.pid?null:bp.dataset.pid;viewLines()}));
  m.onclick=e=>{if(!linePick)return;const tg=target(e.target);if(tg&&tg!=="bench"){put(linePick,null,tg)}}}
/* ---------- Aufstellung als PDF (zum Verschicken per Handy und zum Aufhängen in der Garderobe) ----------
   Felder als Bilder (SVG → Canvas → JPEG), A4 hoch, 4 Felder pro Reihe. Keine Gesundheitsdaten, keine Farben der Positions-Eignung. */
const shortN=id=>{const p=String(pname(id)||"").trim().split(/\s+/);return p.length>1?p[0]+" "+p[p.length-1][0]+".":p[0]||""};
function printRinkSVG(tid,slots,asg,present){const A=(o)=>Object.entries(o).map(([k,v])=>`${k}="${v}"`).join(" ");const LN=A({stroke:"#444","stroke-width":1.3,fill:"none"});
  const goal=(gl,dir)=>{const f=v=>gl+dir*v;const yr=(a,b)=>`y="${Math.min(f(a),f(b))}" height="${Math.abs(f(b)-f(a))}"`;
    return `<rect x="75" ${yr(-4.5,36)} width="50" ${LN}/><rect x="87.5" ${yr(0,9)} width="25" ${LN}/><rect x="92" ${yr(-6,0)} width="16" stroke="#111" stroke-width="1.8" fill="none"/><line x1="92" y1="${gl}" x2="108" y2="${gl}" ${LN}/>`};
  const dots=slots.map(([k,type,x,y])=>{const pid=asg[k];const absent=pid&&present&&!present.includes(pid);const lab=/^P\d$/.test(k)?k.slice(1):k;const inf=pid?infoOf(tid,pid):{};
    return `<circle cx="${x}" cy="${y}" r="15" fill="${pid?(absent?"#e6e6e6":"#ffffff"):"none"}" stroke="${pid?(absent?"#aaaaaa":"#111111"):"#bbbbbb"}" stroke-width="${pid?2.2:1.4}"/>
      <text x="${x}" y="${y+4}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="9" font-weight="700" fill="${pid?"#333":"#999"}">${esc(lab)}</text>
      ${pid?`<text x="${x}" y="${y+29}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="12.5" font-weight="700" fill="${absent?"#999":"#000"}" stroke="#ffffff" stroke-width="3" paint-order="stroke">${esc(shortN(pid))}${inf.stick?` (${esc(inf.stick)})`:""}</text>`:""}`}).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 360" width="400" height="720"><rect x="2" y="2" width="196" height="356" rx="26" fill="#f2f6fa" stroke="#222" stroke-width="2.5"/>${goal(31.5,1)}${goal(328.5,-1)}${dots}</svg>`}
function svgToJpeg(svg){return new Promise((ok,ko)=>{const img=new Image();img.onload=()=>{const c=document.createElement("canvas");c.width=400;c.height=720;const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,400,720);g.drawImage(img,0,0,400,720);ok(c.toDataURL("image/jpeg",.88))};img.onerror=ko;
  img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg)})}
async function linesPDF(t,L,o){o=o||{};const J=window.jspdf&&window.jspdf.jsPDF;if(!J){alert("Der PDF-Export ist gerade nicht geladen. Bitte Internetverbindung prüfen und die Seite neu laden.");return}
  toast("PDF wird erstellt …");const doc=new J({unit:"mm",format:"a4"});const M=12,W=210-2*M,COLS=4,GAP=5,cw=(W-GAP*(COLS-1))/COLS,ch=cw*1.8,BOT=285;let y=M;
  const today=new Date();doc.setFont("helvetica","bold");doc.setFontSize(17);doc.text(`${t.name} – Aufstellung`,M,y+5);
  doc.setFont("helvetica","normal");doc.setFontSize(10);doc.text([sysName(L),o.sub||fmtD(today)+today.getFullYear()].filter(Boolean).join(" · "),M,y+11);y+=17;
  const card=(title,svg)=>({title,svg});const sections=[];
  const lineCard=(i,prefix)=>lineUsed(L.lines[i])||!o.present?card((prefix||"")+"Linie "+(i%L.n+1),printRinkSVG(t.id,posSlots(L),L.lines[i]||{},o.present)):null;
  if(L.nt>1&&L.nt*L.n<=COLS)sections.push({h:"Linien",cards:[...Array(L.nt*L.n)].map((_,i)=>lineCard(i,TEAMN[Math.floor(i/L.n)]+" · ")).filter(Boolean)});
  else if(L.nt>1)[...Array(L.nt)].forEach((_,ti)=>sections.push({h:TEAMN[ti],cards:[...Array(L.n)].map((_,j)=>lineCard(ti*L.n+j)).filter(Boolean)}));
  else sections.push({h:"Linien",cards:L.lines.map((_,i)=>lineCard(i)).filter(Boolean)});
  const stc=[],extra=[];Object.entries(STS).forEach(([k,S2])=>L.st[k].u.forEach((u,ui)=>{if(!Object.keys(u.sl||{}).some(x=>x!=="G"))return;const nm=S2.n+(L.st[k].n>1?" · "+(ui+1):"");stc.push(card(nm,printRinkSVG(t.id,stSlots(L,k),u.sl,o.present)));
    const ex=(u.ext||[]).filter(Boolean);if(ex.length)extra.push(`${nm} – Ergänzung: ${ex.map(shortN).join(", ")}`)}));
  if(stc.length)sections.push({h:"Special Teams",cards:stc});
  for(const sec of sections){if(!sec.cards.length)continue;if(y+7+ch+6>BOT){doc.addPage();y=M}
    doc.setFont("helvetica","bold");doc.setFontSize(12);doc.text(sec.h,M,y+4);y+=7;
    for(let i=0;i<sec.cards.length;i+=COLS){if(y+ch+6>BOT){doc.addPage();y=M}
      const row=sec.cards.slice(i,i+COLS);for(let j=0;j<row.length;j++){const x=M+j*(cw+GAP);doc.setFont("helvetica","bold");doc.setFontSize(9);doc.text(row[j].title,x,y+3);
        doc.addImage(await svgToJpeg(row[j].svg),"JPEG",x,y+5,cw,ch)}y+=ch+9}}
  const txt=[...extra];if(L.gk.length)txt.push("Ersatzgoalie: "+L.gk.map(shortN).join(", "));
  if(L.pen.some(Boolean))txt.push("Penaltyschützen: "+L.pen.map((id,i)=>id?`${i+1}. ${shortN(id)}`:"").filter(Boolean).join("   "));
  if(txt.length){if(y+txt.length*6+4>BOT){doc.addPage();y=M}doc.setFont("helvetica","normal");doc.setFontSize(10.5);txt.forEach(l=>{doc.text(l,M,y+4);y+=6})}
  doc.setFontSize(7.5);doc.setTextColor(120);doc.text("(L)/(R) = Stockauslage · G = Goalie",M,292);doc.setTextColor(0);
  const fname=(t.name+" Aufstellung "+CZW.dk(today)).replace(/[^\wäöüÄÖÜ .-]+/g,"").replace(/\s+/g,"-")+".pdf";const blob=doc.output("blob");
  try{const f=new File([blob],fname,{type:"application/pdf"});if(matchMedia("(pointer:coarse)").matches&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:t.name+" – Aufstellung"});return}}catch(e){if(e&&e.name==="AbortError")return}
  doc.save(fname)}
/* Linien in der Einheit: wer heute fehlt, ist grau; Special Teams darunter (nur ansehen) */
function sessionLinesHTML(s,readonly){const t=teamById(s.team_id);const L=sesLines(s);if(!t||!L)return "";
  const card=i=>lineUsed(L.lines[i])?`<div><b>Linie ${esc(lineLabel(L,i))}</b>${lineFieldHTML(t,L,i,{present:s.players,readonly})}</div>`:"";
  const lines=L.nt>1?`<div class="lteams" style="--nt:${L.nt}">${[...Array(L.nt)].map((_,ti)=>`<div class="lteam"><h4 class="lth b${ti}">${esc(TEAMN[ti])}</h4><div class="slines">${[...Array(L.n)].map((_,j)=>card(ti*L.n+j)).join("")}</div></div>`).join("")}</div>`
    :`<div class="slines">${L.lines.map((_,i)=>card(i)).join("")}</div>`;
  const st=Object.keys(STS).map(k=>L.st[k].u.map((u,ui)=>Object.keys(u.sl||{}).some(x=>x!=="G")?`<div><b>${esc(STS[k].n)}${L.st[k].n>1?" · "+(ui+1):""}</b>${stFieldHTML(t,L,k,ui,{present:s.players,readonly:true})}${(u.ext||[]).filter(Boolean).length?`<small class="hint">Ergänzung: ${(u.ext||[]).filter(Boolean).map(id=>esc(first(pname(id)))).join(", ")}</small>`:""}</div>`:"").join("")).join("");
  return lines+(st?`<h4>Special Teams</h4><div class="slines">${st}</div>`:"")+(L.gk.length?`<p class="hint">Ersatzgoalie: ${L.gk.map(id=>esc(pname(id))+(s.players.includes(id)?"":" (fehlt)")).join(", ")}</p>`:"")+
    (L.pen.some(Boolean)?`<p class="hint">Penaltyschützen: ${L.pen.map((id,i)=>id?`${i+1}. ${esc(pname(id))}${s.players.includes(id)?"":" (fehlt)"}`:"").filter(Boolean).join(" · ")}</p>`:"")}

/* ---------- Teams einteilen und Goalie-Rotation ----------
   Position (S/V/G) und Stärke 1–3 pro Spieler und Team (team_player_info, nur Coaches). Ausgeglichen: Goalies je ein Team,
   dann Verteidiger und Stürmer nach Stärke abwechselnd verteilt (immer ans schwächste Team). Rotation (Junioren):
   wer in dieser Saison am wenigsten im Tor stand, ist als Nächster dran. Gespeichert in team_sessions.extra.teams. */
const BIBS=["Weiss","Schwarz","Rot","Blau"];
const infoOf=(tid,pid)=>D.tpi.find(x=>x.team_id===tid&&x.player_id===pid)||{};
/* S/V/G für «Teams einteilen»: aus bevorzugter Position (Linien) oder direkt gesetzt */
const posOf=(tid,pid)=>{const x=infoOf(tid,pid);return x.pref==="V"?"V":x.pref==="G"?"G":x.pref?"S":(x.pos||"S")};
const pkey=x=>typeof x==="string"?x:"g:"+x;   /* Spieler-ID oder Gast «g:<Index>» */
const nameOfKey=(s,k)=>k.startsWith("g:")?((s.guests[+k.slice(2)]||{}).name||"Gast"):pname(k);
const seasonStart=d=>{const x=CZW.parseDk(d);return CZW.dk(new Date(x.getMonth()>=7?x.getFullYear():x.getFullYear()-1,7,1))};
function goalieCount(s){const from=seasonStart(s.date),c={},last={};D.ses.filter(x=>x!==s&&x.team_id===s.team_id&&x.date>=from&&x.date<s.date&&x.extra&&x.extra.teams).forEach(x=>(x.extra.teams.gk||[]).forEach(id=>{c[id]=(c[id]||0)+1;if(!last[id]||x.date>last[id])last[id]=x.date}));return {c,last}}
function balance(s,nT,gks){let seed=Date.now()%2147483646+1;const rand=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};
  const keys=[...s.players,...s.guests.map((_,i)=>"g:"+i)].filter(k=>!gks.includes(k));const G=[...Array(nT)].map(()=>({p:[],sum:0}));
  gks.slice(0,nT).forEach((k,i)=>G[i].p.push(k));
  const lv=k=>k.startsWith("g:")?2:(infoOf(s.team_id,k).lvl||2),pos=k=>k.startsWith("g:")?"S":posOf(s.team_id,k);
  ["V","S","G"].forEach(ps=>keys.filter(k=>pos(k)===ps).map(k=>({k,v:lv(k)+rand()*.5})).sort((a,b)=>b.v-a.v).forEach(({k})=>{
    const t=G.slice().sort((a,b)=>a.p.length-b.p.length||a.sum-b.sum)[0];t.p.push(k);t.sum+=lv(k)}));
  return G.map(g=>g.p)}
function teamsHTML(s){const T=s.extra&&s.extra.teams;if(!T||!T.groups)return "";
  return `<div class="tsplit">${T.groups.map((g,i)=>`<div class="tgrp b${i}"><b>${esc(BIBS[i]||"Team "+(i+1))}</b><ul>${g.map(k=>`<li>${(T.gk||[]).includes(k)?"🥅 ":""}${esc(nameOfKey(s,k))}</li>`).join("")}</ul></div>`).join("")}</div>`}
function splitDlg(s){const keys=[...s.players,...s.guests.map((_,i)=>"g:"+i)];if(keys.length<4){toast("Zu wenige Teilnehmer");return}
  const cur=(s.extra&&s.extra.teams)||{};const st={n:cur.n||2,mode:cur.mode||(D.tpi.some(x=>x.team_id===s.team_id&&posOf(x.team_id,x.player_id)==="G"&&s.players.includes(x.player_id))?"fix":"rot")};
  const GC=goalieCount(s);const rotOrder=s.players.slice().sort((a,b)=>(GC.c[a]||0)-(GC.c[b]||0)||String(GC.last[a]||"").localeCompare(String(GC.last[b]||""))||byName(a,b));
  let res=cur.groups?{groups:cur.groups,gk:cur.gk||[]}:null;
  const gksFor=()=>st.mode==="fix"?s.players.filter(id=>posOf(s.team_id,id)==="G").slice(0,st.n):st.mode==="rot"?rotOrder.slice(0,st.n):[];
  dlg(`<h2>Teams einteilen</h2>
    <div class="row2"><label>Anzahl Teams<select data-n>${[2,3,4].map(n=>`<option ${n===st.n?"selected":""}>${n}</option>`).join("")}</select></label>
      <label>Goalies<select data-mode><option value="fix" ${st.mode==="fix"?"selected":""}>feste Goalies (Position G)</option><option value="rot" ${st.mode==="rot"?"selected":""}>Rotation (Junioren)</option><option value="none" ${st.mode==="none"?"selected":""}>ohne Goalie</option></select></label></div>
    <p class="hint" data-rot></p>
    <details class="tset"><summary>Position und Stärke der Spieler</summary><p class="hint">Nur für dich sichtbar, nicht für die Spieler. S = Sturm, V = Verteidigung, G = Goalie · Stärke 1–3.</p>
      <ul class="plist pinfo">${s.players.slice().sort(byName).map(id=>{const x=infoOf(s.team_id,id);return `<li>${dot(stOf(id).z)}<span class="pn">${esc(pname(id))}</span>
        <span class="seg" data-pos="${esc(id)}">${["S","V","G"].map(p=>`<button type="button" data-v="${p}" aria-pressed="${(x.pos||"S")===p}">${p}</button>`).join("")}</span>
        <span class="seg" data-lvl="${esc(id)}">${[1,2,3].map(l=>`<button type="button" data-v="${l}" aria-pressed="${(x.lvl||2)===l}">${l}</button>`).join("")}</span></li>`}).join("")}</ul>
      ${SQLV<13&&!DEMO?`<p class="hint">Damit Position, Stärke und Einteilung gespeichert werden, braucht es den SQL-Teil 13 (⚙ Einstellungen).</p>`:""}</details>
    <div data-res></div>
    <div class="acts"><button type="button" class="btn primary" data-ok>Übernehmen</button><button type="button" class="btn" data-mix>🎲 Neu mischen</button>${cur.groups?`<button type="button" class="btn ghost" data-clear>Einteilung löschen</button>`:""}</div>`,d=>{
    const drawRot=()=>{d.querySelector("[data-rot]").innerHTML=st.mode==="rot"?`Nächste im Tor (Saison): ${rotOrder.slice(0,Math.max(st.n,4)).map((id,i)=>`<span class="${i<st.n?"b":""}">${esc(first(pname(id)))} ${GC.c[id]||0}×</span>`).join(", ")}`:""};
    const mix=()=>{const gks=gksFor();res={groups:balance(s,st.n,gks),gk:gks};draw()};
    const draw=()=>{drawRot();d.querySelector("[data-res]").innerHTML=teamsHTML({players:s.players,guests:s.guests,team_id:s.team_id,extra:{teams:{groups:res.groups,gk:res.gk}}})};
    if(!res)mix();else draw();
    d.querySelector("[data-n]").addEventListener("change",e=>{st.n=+e.target.value;mix()});
    d.querySelector("[data-mode]").addEventListener("change",e=>{st.mode=e.target.value;mix()});
    d.querySelector("[data-mix]").addEventListener("click",mix);
    d.querySelectorAll(".seg button").forEach(b=>b.addEventListener("click",async()=>{const seg=b.parentElement,pid=seg.dataset.pos||seg.dataset.lvl,f=seg.dataset.pos?"pos":"lvl";
      seg.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));let x=D.tpi.find(y=>y.team_id===s.team_id&&y.player_id===pid);
      if(!x){x={team_id:s.team_id,player_id:pid,pos:"S",lvl:2};D.tpi.push(x)}x[f]=f==="lvl"?+b.dataset.v:b.dataset.v;
      if(SQLV>=13&&teamPlayers(s.team_id).includes(pid)){const r=await sb.from("team_player_info").upsert(x);if(r.error)toast("Nicht gespeichert: "+r.error.message)}}));
    d.querySelector("[data-ok]").addEventListener("click",()=>{s.extra=Object.assign({},s.extra,{teams:{n:st.n,mode:st.mode,groups:res.groups,gk:res.gk}});saveSession(s);d.close();viewSession(skey(s))});
    const cl=d.querySelector("[data-clear]");if(cl)cl.addEventListener("click",()=>{s.extra=Object.assign({},s.extra);delete s.extra.teams;saveSession(s);d.close();viewSession(skey(s))})})}

/* ---------- Trainings-Generator ----------
   Baut einen Ablauf aus der Bibliothek: Aufbau nach Stufe der Belastungsempfehlung (Regeneration … kurz und scharf),
   Schwerpunkt = was die Gruppe diese Woche am wenigsten trainiert hat, passend zu Teilnehmerzahl und Goalies,
   ohne Übungen, die das Team in den letzten 14 Tagen schon gemacht hat. Jede Übung lässt sich mit 🎲 tauschen. */
const GEN_FOCUS=["technik","pass","abschluss","spielform","taktik","speed","kondi"];
function genSuggest(s,lv){const wt=weekTrained(s,s.players);const t=wt.tags||{};
  const pool=lv===0||lv===1?["technik","pass","abschluss","taktik"]:lv===4?["abschluss","taktik","speed"]:lv===3?["spielform","kondi","speed","abschluss","pass"]:GEN_FOCUS;
  return pool.slice().sort((a,b)=>(t[a]||0)-(t[b]||0)).slice(0,2)}
function genTemplate(lv,focus,D0){const f1=focus[0]||"technik",f2=focus[1]||f1;
  const T={0:[["warm",[1,1],.15,"Einlaufen"],[f1,[1,1],.5],["spielform",[1,2],.2],["regen",[1,1],.15,"Auslaufen und Dehnen"]],
    1:[["warm",[1,1],.15,"Einlaufen"],["akt",[1,2],.1],[f1,[1,2],.3],["spielform",[1,2],.3],["regen",[1,1],.15,"Auslaufen und Dehnen"]],
    2:[["warm",[1,2],.12,"Einlaufen"],["akt",[1,3],.1],[f1,[1,2],.23],[f2,[1,3],.2],["spielform",[2,3],.25],["regen",[1,1],.1,"Auslaufen und Dehnen"]],
    3:[["warm",[1,2],.12,"Einlaufen"],["speed",[2,3],.1],[f1,[2,3],.2],["spielform",[3,3],.3],["kondi",[2,3],.18],["regen",[1,1],.1,"Auslaufen und Dehnen"]],
    4:[["warm",[1,2],.2,"Einlaufen"],["speed",[2,3],.2],["abschluss",[1,2],.25],["taktik",[1,2],.25,"Standards"],["regen",[1,1],.1,"Auslaufen und Dehnen"]]}[lv];
  let left=D0;return T.map(([cat,int,fr,name],i)=>{let m=i===T.length-1?left:Math.max(5,Math.round(D0*fr/5)*5);if(i<T.length-1)left-=m;return {cat,int,min:Math.max(5,m),name}})}
function recentDrillIds(s){const from=CZW.dk(CZW.addDays(CZW.parseDk(s.date),-14));return new Set(D.ses.filter(x=>x!==s&&x.team_id===s.team_id&&x.date>=from&&x.date<=s.date).flatMap(x=>(x.plan||[]).filter(b=>b.k==="drill").map(b=>b.id)))}
function pickDrill(slot,n,gk,avoid,rand){const L=allDrills().filter(dr=>{const x=dr.data||{};const int=x.int||2;
    return (x.cat||[]).includes(slot.cat)&&(!x.pmin||n>=x.pmin)&&(!x.pmax||n<=x.pmax+4)&&(x.gk==null||+x.gk<=gk)&&int>=slot.int[0]&&int<=slot.int[1]});
  if(!L.length)return null;const sc=dr=>(avoid.has(dr.id)?-5:0)+((dr.data.cat||[])[0]===slot.cat?1.5:0)+(+(dr.data.gk||0)===Math.min(gk,2)&&slot.cat!=="warm"?.5:0)+rand()*2;
  return L.map(dr=>({dr,v:sc(dr)})).sort((a,b)=>b.v-a.v)[0].dr}
function blockFor(dr,slot){return {k:"drill",id:dr.id,t:dr.title,min:slot.min,cat:dr.data.cat||[],slot:{cat:slot.cat,int:slot.int}}}
function swapDrill(s,i){const b=s.plan[i];const n=s.players.length+s.guests.length,gk=genGk(s);const used=new Set(s.plan.map(x=>x.id));
  const L=allDrills().filter(dr=>!used.has(dr.id)&&(dr.data.cat||[]).includes(b.slot.cat)&&(dr.data.int||2)>=b.slot.int[0]&&(dr.data.int||2)<=b.slot.int[1]&&(!dr.data.pmin||n>=dr.data.pmin)&&(dr.data.gk==null||+dr.data.gk<=gk));
  if(!L.length)return null;const dr=L[Math.floor(Math.random()*L.length)];return Object.assign(blockFor(dr,{cat:b.slot.cat,int:b.slot.int,min:b.min}),{note:b.note||""})}
function genGk(s){const tp=s.players.filter(id=>posOf(s.team_id,id)==="G").length;return tp||(s.players.length+s.guests.length>=10?2:1)}
function generate(s,opt){let seed=opt.seed||Date.now();const rand=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};
  const n=s.players.length+s.guests.length,avoid=recentDrillIds(s),used=new Set();
  return genTemplate(opt.lv,opt.focus,opt.min).map(slot=>{if(slot.cat==="frei")return {k:"frei",t:slot.name,min:slot.min};
    const dr=pickDrill(slot,n,opt.gk,new Set([...avoid,...used]),rand);if(!dr)return {k:"frei",t:slot.name||DCATN[slot.cat]||slot.cat,min:slot.min,note:"Keine passende Übung in der Bibliothek"};
    used.add(dr.id);return blockFor(dr,slot)})}
function genDlg(s){const R=recommend(s);const lv0=R.level==null?2:R.level;const n=s.players.length+s.guests.length;
  const st={lv:lv0,focus:genSuggest(s,lv0),min:(R.min&&R.level!=null?R.min:durOf(s))||90,gk:genGk(s)};let prev=null;
  dlg(`<h2>Training generieren</h2><p class="hint">Der Vorschlag berücksichtigt die Belastungsempfehlung, den Spieltag, was die Gruppe diese Woche schon trainiert hat (${n} Teilnehmer) und welche Übungen das Team in den letzten 14 Tagen gemacht hat.</p>
    <div class="form"><label>Stufe<select data-g="lv">${RECL.map((x,i)=>`<option value="${i}" ${i===lv0?"selected":""}>${esc(x[0])}${i===R.level?" (Empfehlung)":""}</option>`).join("")}</select></label>
    <fieldset><legend>Schwerpunkt</legend><div class="chips" data-gf>${GEN_FOCUS.map(k=>`<button type="button" class="chip" data-f="${k}" aria-pressed="${st.focus.includes(k)}">${esc(DCATN[k])}</button>`).join("")}</div></fieldset>
    <div class="row2"><label>Dauer (Min.)<input type="number" min="20" max="180" step="5" inputmode="numeric" data-g="min" value="${st.min}"></label>
      <label>Goalies<select data-g="gk">${[0,1,2].map(g=>`<option value="${g}" ${g===Math.min(2,st.gk)?"selected":""}>${g?g+" Goalie"+(g>1?"s":""):"ohne Goalie"}</option>`).join("")}</select></label></div></div>
    <ol class="blocks gprev" data-prev></ol>
    <div class="acts"><button type="button" class="btn primary" data-ok>Übernehmen</button><button type="button" class="btn" data-again>🎲 Neu würfeln</button></div>`,d=>{
    const draw=()=>{prev=generate(s,Object.assign({},st,{seed:st.seed}));let t=toMin(s.start_time);
      d.querySelector("[data-prev]").innerHTML=prev.map(b=>{const a=t;if(t!=null)t+=b.min;return `<li class="blk k-${b.k}"><span class="bt">${a!=null?hm(a):""}</span><div class="bm"><b>${esc(b.t)}</b>${b.cat?`<span class="bc">${b.cat.map(c=>esc(DCATN[c]||c)).join(" · ")}</span>`:""}${b.note?`<span class="bc">${esc(b.note)}</span>`:""}</div><span class="bt">${b.min}′</span></li>`}).join("")};
    st.seed=Date.now()%2147483646+1;draw();
    d.querySelector("[data-g=lv]").addEventListener("change",e=>{st.lv=+e.target.value;st.focus=genSuggest(s,st.lv);d.querySelectorAll("[data-f]").forEach(b=>b.setAttribute("aria-pressed",st.focus.includes(b.dataset.f)));draw()});
    d.querySelector("[data-g=min]").addEventListener("change",e=>{st.min=Math.max(20,+e.target.value||90);draw()});
    d.querySelector("[data-g=gk]").addEventListener("change",e=>{st.gk=+e.target.value;draw()});
    d.querySelectorAll("[data-f]").forEach(b=>b.addEventListener("click",()=>{const k=b.dataset.f;st.focus=st.focus.includes(k)?st.focus.filter(x=>x!==k):[...st.focus,k].slice(-2);d.querySelectorAll("[data-f]").forEach(x=>x.setAttribute("aria-pressed",st.focus.includes(x.dataset.f)));draw()}));
    d.querySelector("[data-again]").addEventListener("click",()=>{st.seed=(st.seed*48271)%2147483647||1;draw()});
    d.querySelector("[data-ok]").addEventListener("click",()=>{if(s.plan.length&&!confirm("Bestehenden Ablauf ersetzen?"))return;s.plan=prev;
      if(s.planned_rpe==null||st.lv!==lv0)s.planned_rpe=Math.round((RECL[st.lv][1][0]+RECL[st.lv][1][1])/2);saveSession(s);d.close();viewSession(skey(s))})})}

/* Unihockey-Übung auswählen */
function drillMeta(x){return [...(x.cat||[]).map(c=>DCATN[c]||c),x.pmin||x.pmax?`${x.pmin||"?"}–${x.pmax||"?"} Spieler`:"",x.gk!=null&&x.gk!==""?(+x.gk?x.gk+" Goalie":"ohne Goalie"):"",x.min?`${x.min} Min.`:""].filter(Boolean).map(t=>`<span>${esc(t)}</span>`).join("<span> · </span>")}
function drillFits(dr,n){const x=dr.data||{};return (!x.pmin||n>=x.pmin)&&(!x.pmax||n<=x.pmax)}
function drillPicker(s){const F={cat:new Set(),gk:"",q:"",fit:false};const n=s.players.length+s.guests.length;
  dlg(`<h2>Unihockey-Übung</h2><div class="chips" data-dc>${DCATS.map(([k,v])=>`<button type="button" class="chip" data-c="${k}" aria-pressed="false">${esc(v)}</button>`).join("")}</div>
    <div class="row2"><label>Goalies<select data-gk><option value="">egal</option><option value="0">ohne Goalie</option><option value="1">1 Goalie</option><option value="2">2 Goalies</option></select></label>
    <label class="search"><span class="sr">Suchen</span><input type="search" data-q placeholder="Suchen …"></label></div>
    <label class="chk"><input type="checkbox" data-fit> passt für ${n} Spieler</label>
    <ul class="pick" data-list></ul><div class="acts"><button type="button" class="btn" data-new>+ Neue Übung erfassen</button></div>`,d=>{
    const L=d.querySelector("[data-list]");
    const draw=()=>{const hits=allDrills().filter(dr=>{const x=dr.data||{};return (!F.cat.size||(x.cat||[]).some(c=>F.cat.has(c)))&&(F.gk===""||String(x.gk||0)===F.gk)&&(!F.fit||drillFits(dr,n))&&(!F.q||(dr.title+" "+(x.desc||"")).toLowerCase().includes(F.q))})
        .sort((a,b)=>a.title.localeCompare(b.title,"de",{numeric:true}));
      L.innerHTML=hits.length?hits.map(dr=>{const x=dr.data||{};return `<li><button type="button" data-pick="${esc(dr.id)}"><b>${esc(dr.title)}${srcTag(dr)}</b><span>${drillMeta(x)}${x.video?"<span> · ▶ Video</span>":""}</span></button></li>`}).join("")
        :`<li class="empty">${allDrills().length?"Keine Übung passt zu diesen Filtern.":"Die Übungs-Bibliothek ist noch leer. Erfasse eigene Übungen."}</li>`;
      L.querySelectorAll("[data-pick]").forEach(b=>b.addEventListener("click",()=>{const dr=drillById(b.dataset.pick);const x=dr.data||{};
        s.plan.push({k:"drill",id:dr.id,t:dr.title,min:+x.min||10,cat:x.cat||[]});saveSession(s);refreshBlocks(s);d.close()}))};
    d.querySelectorAll("[data-c]").forEach(b=>b.addEventListener("click",()=>{const k=b.dataset.c;F.cat.has(k)?F.cat.delete(k):F.cat.add(k);b.setAttribute("aria-pressed",F.cat.has(k));draw()}));
    d.querySelector("[data-gk]").addEventListener("change",e=>{F.gk=e.target.value;draw()});d.querySelector("[data-q]").addEventListener("input",e=>{F.q=e.target.value.trim().toLowerCase();draw()});
    d.querySelector("[data-fit]").addEventListener("change",e=>{F.fit=e.target.checked;draw()});
    d.querySelector("[data-new]").addEventListener("click",()=>drillDlg(null,dr=>{s.plan.push({k:"drill",id:dr.id,t:dr.title,min:+(dr.data.min)||10,cat:dr.data.cat||[]});saveSession(s);refreshBlocks(s)}));
    draw()})}
/* Gym / Athletik aus dem Workout */
function exPicker(s){let cat="",q="";
  dlg(`<h2>Gym / Athletik</h2><div class="chips">${[["","Alle"],...CATS.filter(c=>c[0]!=="eigen")].map(([k,v])=>`<button type="button" class="chip" data-c="${k}" aria-pressed="${k===""}">${esc(v)}</button>`).join("")}</div>
    <label class="search"><span class="sr">Suchen</span><input type="search" data-q placeholder="Übung suchen …"></label><ul class="pick" data-list></ul>`,d=>{
    const L=d.querySelector("[data-list]");
    const draw=()=>{const hits=EX.filter(e=>(!cat||e.k===cat)&&(!q||e.n.toLowerCase().includes(q))).slice(0,80);
      L.innerHTML=hits.map(e=>`<li><button type="button" data-pick="${esc(e.id)}"><b>${esc(e.n)}</b><span>${esc((CATS.find(c=>c[0]===e.k)||[,""])[1])}${e.s?` · ${esc(e.s)} × ${esc(e.w)}`:""}</span></button></li>`).join("")||`<li class="empty">Nichts gefunden.</li>`;
      L.querySelectorAll("[data-pick]").forEach(b=>b.addEventListener("click",()=>{const e=EXBY[b.dataset.pick];s.plan.push({k:"ex",id:e.id,t:e.n,min:e.k==="warm"?3:8,cat:[e.k],note:e.s?`${e.s} × ${e.w}`:""});saveSession(s);refreshBlocks(s);d.close()}))};
    d.querySelectorAll("[data-c]").forEach(b=>b.addEventListener("click",()=>{cat=b.dataset.c;d.querySelectorAll("[data-c]").forEach(x=>x.setAttribute("aria-pressed",x===b));draw()}));
    d.querySelector("[data-q]").addEventListener("input",e=>{q=e.target.value.trim().toLowerCase();draw()});draw()})}

/* ---------- Übungs-Bibliothek ---------- */
function drillDlg(dr,onSaved){if(isBase(dr)){const c=dr;dr=null;drillDlg._base=c}else drillDlg._base=null;const base=drillDlg._base;const x=base?Object.assign({},base.data,{src:"eigene"}):dr?dr.data||{}:{};const sel=new Set(x.cat||[]);
  dlg(`<h2>${base?"Als eigene Übung speichern":dr?"Übung bearbeiten":"Neue Unihockey-Übung"}</h2>${base?`<p class="hint">Diese Übung kannst du nicht ändern. Mit «Speichern» entsteht eine eigene Kopie, die du anpassen kannst.</p>`:""}<div class="form"><label>Name<input data-f="title" value="${esc(base?base.title:dr?dr.title:"")}" placeholder="z. B. 2 gegen 1 Konter"></label>
    <fieldset><legend>Kategorien</legend><div class="chips">${DCATS.map(([k,v])=>`<button type="button" class="chip" data-c="${k}" aria-pressed="${sel.has(k)}">${esc(v)}</button>`).join("")}</div></fieldset>
    <div class="row3"><label>Spieler ab<input type="number" min="1" max="40" inputmode="numeric" data-f="pmin" value="${esc(x.pmin||"")}"></label><label>bis<input type="number" min="1" max="40" inputmode="numeric" data-f="pmax" value="${esc(x.pmax||"")}"></label>
      <label>Goalies<select data-f="gk">${[["","–"],["0","ohne"],["1","1 Goalie"],["2","2 Goalies"]].map(([k,v])=>`<option value="${k}" ${String(x.gk??"")===k?"selected":""}>${esc(v)}</option>`).join("")}</select></label></div>
    <label>Dauer (Min.)<input type="number" min="1" max="120" inputmode="numeric" data-f="min" value="${esc(x.min||10)}"></label>
    <label>Beschreibung<textarea data-f="desc" rows="4" placeholder="Aufbau, Ablauf, Coaching-Punkte">${esc(x.desc||"")}</textarea></label>
    <label>Video-Link<input type="url" data-f="video" value="${esc(x.video||"")}" placeholder="https://www.instagram.com/… oder YouTube"></label></div>
    <div class="acts"><button type="button" class="btn primary" data-ok>Speichern</button>${dr&&dr.created_by===me.id?`<button type="button" class="btn ghost" data-del>Löschen</button>`:""}</div>`,d=>{
    d.querySelectorAll("[data-c]").forEach(b=>b.addEventListener("click",()=>{const k=b.dataset.c;sel.has(k)?sel.delete(k):sel.add(k);b.setAttribute("aria-pressed",sel.has(k))}));
    const v=k=>d.querySelector(`[data-f=${k}]`).value.trim();
    d.querySelector("[data-ok]").addEventListener("click",async()=>{const title=v("title");if(!title){d.querySelector("[data-f=title]").focus();return}
      const data={cat:DCATS.map(c=>c[0]).filter(k=>sel.has(k)),pmin:+v("pmin")||null,pmax:+v("pmax")||null,gk:v("gk")===""?null:+v("gk"),min:+v("min")||10,int:x.int||2,desc:v("desc"),video:v("video"),src:x.src||"eigene"};
      const row={id:dr?dr.id:uid(),title,data,created_by:dr?dr.created_by:me.id};
      const r=dr?await sb.from("drills").update({title,data}).eq("id",dr.id):await sb.from("drills").insert(row);if(r.error){alert("Nicht gespeichert: "+r.error.message);return}
      if(dr)Object.assign(dr,{title,data});else D.drills.push(row);d.close();onSaved&&onSaved(dr||row)});
    const del=d.querySelector("[data-del]");if(del)del.addEventListener("click",async()=>{if(!confirm("Übung löschen?"))return;const r=await sb.from("drills").delete().eq("id",dr.id);if(r.error){alert(r.error.message);return}
      D.drills=D.drills.filter(y=>y.id!==dr.id);d.close();onSaved&&onSaved(null)})})}
function viewDrills(){const F=viewDrills.F=viewDrills.F||{cat:"",q:"",src:""};
  const hits=allDrills().filter(dr=>(!F.src||drillSrc(dr)===F.src)&&(!F.cat||((dr.data||{}).cat||[]).includes(F.cat))&&(!F.q||(dr.title+" "+((dr.data||{}).desc||"")).toLowerCase().includes(F.q))).sort((a,b)=>a.title.localeCompare(b.title,"de",{numeric:true}));
  main().innerHTML=tabs("uebungen")+`<section class="card"><header><h2>Unihockey-Übungen <span class="cnt">${allDrills().length}</span></h2><button type="button" class="btn primary sm" id="newDrill">+ Übung</button></header>
    <p class="hint">Gemeinsame Bibliothek aller Coaches und ${typeof CFDRILLS!=="undefined"?CFDRILLS.length:0} Übungen von @coach.floorball (Silvan) mit Video.</p>
    <div class="chips src">${[["","Alle Quellen"],["eigene","Eigene"],["cf","@coach.floorball"]].map(([k,v])=>`<button type="button" class="chip" data-s="${k}" aria-pressed="${F.src===k}">${esc(v)}</button>`).join("")}</div>
    <div class="chips">${[["","Alle"],...DCATS].map(([k,v])=>`<button type="button" class="chip" data-c="${k}" aria-pressed="${F.cat===k}">${esc(v)}</button>`).join("")}</div>
    <label class="search"><span class="sr">Suchen</span><input type="search" id="dq" value="${esc(F.q)}" placeholder="Suchen …"></label>
    <ul class="pick">${hits.map(dr=>{const x=dr.data||{};return `<li><button type="button" data-ed="${esc(dr.id)}"><b>${esc(dr.title)}${srcTag(dr)}</b><span>${drillMeta(x)}</span></button>${vidHTML(x).replace("data-play=",`data-drill="${esc(dr.id)}" data-play=`)}</li>`}).join("")||`<li class="empty">Keine Übungen.</li>`}</ul></section>`;
  $("#newDrill").addEventListener("click",()=>drillDlg(null,()=>viewDrills()));
  main().querySelectorAll("[data-c]").forEach(b=>b.addEventListener("click",()=>{F.cat=b.dataset.c;viewDrills()}));
  main().querySelectorAll("[data-s]").forEach(b=>b.addEventListener("click",()=>{F.src=b.dataset.s;viewDrills()}));
  $("#dq").addEventListener("input",e=>{F.q=e.target.value.trim().toLowerCase();clearTimeout(viewDrills._t);viewDrills._t=setTimeout(()=>{viewDrills();const q=$("#dq");q.focus();q.setSelectionRange(q.value.length,q.value.length)},250)});
  main().querySelectorAll("[data-ed]").forEach(b=>b.addEventListener("click",()=>{const dr=drillById(b.dataset.ed);if(isBase(dr))drillViewDlg(dr);else drillDlg(dr,()=>viewDrills())}))}

/* ---------- Präsentieren (iPad) und Drucken: ohne Gesundheitsdaten ---------- */
function viewPresent(k){const s=getSession(k);if(!s){location.hash="#woche";return}const t=teamById(s.team_id),d=CZW.parseDk(s.date),T=blockTimes(s);
  document.body.classList.add("present");
  main().innerHTML=`<div class="pres"><header><div><div class="eyebrow">${esc(t?t.name:"")} · <span>${esc(DAYL[d.getDay()])}</span> ${fmtD(d)} · ${esc(s.start_time||"")}${s.end_time?"–"+esc(s.end_time):""}${s.place?" · "+esc(s.place):""}</div><h1>${esc(s.title||"Training")}</h1></div>
    <div class="pact"><button type="button" class="btn" id="pPrint">Drucken</button><a class="btn primary" href="#s/${esc(skey(s))}">Fertig</a></div></header>
    <p class="pplayers"><b>${s.players.length+s.guests.length} Spieler:</b> ${[...s.players.slice().sort(byName).map(pname),...s.guests.map(g=>g.name)].map(n=>esc(n)).join(", ")}</p>
    ${s.notes?`<p class="pnotes">${esc(s.notes)}</p>`:""}${teamsHTML(s)}${sessionLinesHTML(s,true)}
    <ol class="pblocks">${s.plan.map((b,i)=>{const dr=b.k==="drill"?drillById(b.id):null;const x=dr&&dr.data||{};
      return `<li tabindex="0" data-i="${i}"><span class="pt">${T[i]!=null?hm(T[i]):""}</span><div><b>${esc(b.t||"Block")}</b><span class="pmn">${esc(b.min)} Min.</span>${b.note?`<p>${esc(b.note)}</p>`:""}${x.desc?`<p class="pd">${esc(x.desc)}</p>`:""}${vidHTML(x,"pvid").replace("data-play=",`data-drill="${esc(b.id)}" data-play=`)}</div></li>`}).join("")||`<li class="empty">Noch kein Ablauf geplant.</li>`}</ol></div>`;
  $("#printArea").innerHTML=printHTML(s);
  main().querySelectorAll(".pblocks li[data-i]").forEach(li=>li.addEventListener("click",e=>{if(e.target.closest("a"))return;main().querySelectorAll(".pblocks li").forEach(x=>x.classList.toggle("cur",x===li&&!li.classList.contains("cur")))}));
  $("#pPrint").addEventListener("click",()=>window.print())}
function printHTML(s){const t=teamById(s.team_id),d=CZW.parseDk(s.date),T=blockTimes(s);const names=[...s.players.slice().sort(byName).map(pname),...s.guests.map(g=>g.name+" (Gast)")];
  return `<header><div><div class="eyebrow">${esc(t?t.name:"")}</div><h1>${esc(s.title||"Training")}</h1></div><div class="pr-meta"><span>${esc(DAYL[d.getDay()])}</span> ${fmtD(d)}${d.getFullYear()}<br>${esc(s.start_time||"")}${s.end_time?"–"+esc(s.end_time):""}${s.place?"<br>"+esc(s.place):""}</div></header>
   ${(()=>{const P=(s.extra&&s.extra.prog)||[];if(!P.length||s.kind==="training")return "";const tr=(s.extra&&s.extra.trip)||{};const tm=(TRIPM.find(x=>x[0]===tr.mode)||[,""])[1]+(tr.home?" · Heimspiel":"");
     return `<h2>${s.kind==="spiel"?"Matchday-Plan":"Tagesprogramm"}</h2>${tm||tr.meet?`<p>${tm?"Anreise: "+esc(tm):""}${tm&&tr.meet?" · ":""}${tr.meet?"Treffpunkt: "+esc(tr.meet):""}</p>`:""}
       <table><thead><tr><th>Zeit</th><th>Programmpunkt</th><th>Ort / Notiz</th></tr></thead><tbody>${P.map(b=>`<tr><td>${esc(b.s||"")}${b.e?"–"+esc(b.e):""}</td><td><b>${esc(b.t||PGKN[b.k]||"")}</b></td><td>${esc(b.p||"")}</td></tr>`).join("")}</tbody></table>`})()}
   ${s.kind==="spiel"?"":`<table><thead><tr><th>Zeit</th><th>Min.</th><th>Übung</th><th>Notizen</th></tr></thead><tbody>${s.plan.map((b,i)=>{const dr=b.k==="drill"?drillById(b.id):null;const x=dr&&dr.data||{};
     return `<tr><td>${T[i]!=null?hm(T[i]):""}</td><td>${esc(b.min)}</td><td><b>${esc(b.t||"Block")}</b>${x.desc?`<div class="pd">${esc(x.desc)}</div>`:""}</td><td>${esc(b.note||"")}</td></tr>`}).join("")||`<tr><td colspan="4">Noch kein Ablauf.</td></tr>`}</tbody></table>
   <p class="pr-sum">Total ${planMin(s)} Min.${s.planned_rpe!=null?` · geplante Intensität ${s.planned_rpe}/10`:""}</p>`}
   ${s.notes?`<h2>Notizen</h2><p>${esc(s.notes)}</p>`:""}
   ${s.extra&&s.extra.teams?`<h2>Teams</h2>${teamsHTML(s)}`:""}${(()=>{const h=sessionLinesHTML(s,true);return h?`<h2>Linien</h2>${h}`:""})()}
   <h2>Teilnehmer (${names.length})</h2><ol class="pr-names">${names.map(n=>`<li>${esc(n)}</li>`).join("")}</ol>`}

/* ---------- Router ---------- */
let READY=false;
function render(){if(!READY)return;document.body.classList.remove("present");main().onclick=null;const h=location.hash.slice(1);
  if(h.startsWith("s/"))viewSession(decodeURIComponent(h.slice(2)));else if(h.startsWith("p/"))viewPresent(decodeURIComponent(h.slice(2)));else if(h.startsWith("a/"))viewCallup(decodeURIComponent(h.slice(2)));
  else if(h.startsWith("t/"))viewTeams(h.slice(2));else if(h==="teams")viewTeams();else if(h==="trainings")viewTrainings();else if(h==="linien"||h==="special"||h==="penalty")viewLines(h);else if(h==="einstellungen")viewSettings();else if(h==="spieler")viewPlayers();else if(h==="belastung")viewLoad();else if(h==="uebungen")viewDrills();else{$("#printArea").innerHTML="";viewWeek()}
  if(!h.startsWith("s/")&&!h.startsWith("p/")&&!h.startsWith("a/"))$("#printArea").innerHTML="";window.scrollTo(0,0)}
window.addEventListener("hashchange",()=>{if(saveS)flushSave();render()});

function msg(h){main().innerHTML=`<section class="card">${h}</section>`}

/* ---------- Simulation: Belastungsempfehlung mit erfundenen Daten ausprobieren ---------- */
const SCEN=[["normal","Normale Woche"],["spiel","Spiel morgen"],["muede","Nach Turnier (müde)"],["spike","Off-Season: 3 Wochen gesteigert"]];
function demoClient(){const res={data:null,error:null};const P=new Proxy(function(){},{get(t,k){if(k==="then")return ok=>ok(res);return ()=>P},apply(){return P}});return {from:()=>P,rpc:()=>P}}
function demoData(sc){let seed=7;const R=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};const ri=(a,b)=>a+Math.floor(R()*(b-a+1));const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
  const today=sod(new Date()),dkx=d=>CZW.dk(d);
  /* 20 erfundene Spieler (zum Vorzeigen): Test Spieler 1–20 */
  const N=[...Array(20)].map((_,i)=>"Test Spieler "+(i+1));
  const P=N.map((n,i)=>({player_id:"p"+i,name:n,email:"",shares:i!==14}));
  const phase=sc==="spike"?"off":"saison";
  const T=[{id:"t1",name:"RLZ Test",kind:"rlz",color:"#1D63C9",phase},{id:"t2",name:"Test U16A",kind:"team",color:"#C2412D",phase},{id:"t3",name:"Goalies",kind:"gruppe",color:"#2E8B57",phase}];
  const TP=[...[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>({team_id:"t1",player_id:"p"+i})),...[...Array(20).keys()].map(i=>({team_id:"t2",player_id:"p"+i})),...[2,9,14].map(i=>({team_id:"t3",player_id:"p"+i}))];
  const inT=tid=>TP.filter(x=>x.team_id===tid).map(x=>x.player_id);
  const SL=[{id:"s1",team_id:"t1",title:"Athletik & Technik",weekday:1,start_time:"17:30",end_time:"19:00",place:"Halle Davos",players:inT("t1"),active:true},
    {id:"s2",team_id:"t1",title:"Schnelligkeit",weekday:3,start_time:"17:30",end_time:"19:00",place:"Halle Davos",players:inT("t1"),active:true},
    {id:"s3",team_id:"t2",title:"Teamtraining",weekday:2,start_time:"18:30",end_time:"20:00",place:"Halle Klosters",players:inT("t2"),active:true},
    {id:"s4",team_id:"t2",title:"Teamtraining",weekday:4,start_time:"18:30",end_time:"20:00",place:"Halle Klosters",players:inT("t2"),active:true},
    {id:"s5",team_id:"t3",title:"Goalietraining",weekday:5,start_time:"16:00",end_time:"17:00",place:"Halle Davos",players:inT("t3"),active:true,repeat:"w2",start_date:dkx(CZW.addDays(wstart(today),4))},
    {id:"s6",team_id:"t1",title:"Leistungstest",weekday:6,start_time:"09:00",end_time:"11:00",place:"Halle Davos",players:inT("t1"),active:true,repeat:"m",start_date:dkx((()=>{const d=new Date(today.getFullYear(),today.getMonth(),1);while(d.getDay()!==6)d.setDate(d.getDate()+1);return d})())}];
  /* Spiele U16: samstags; Szenario «Spiel morgen»: Spiel für alle Teams morgen */
  const SES=[];const gameDays=new Set();
  if(sc!=="spike")for(let w=-5;w<=2;w++){const d=CZW.addDays(wstart(today),7*w+5);gameDays.add(dkx(d))}
  if(sc==="spiel"){gameDays.clear();gameDays.add(dkx(CZW.addDays(today,1)));for(let w=-5;w<=-1;w++)gameDays.add(dkx(CZW.addDays(today,7*w+1)))}
  const tourney=sc==="muede"?[dkx(CZW.addDays(today,-2)),dkx(CZW.addDays(today,-1))]:[];
  [...gameDays,...tourney].forEach((k,i)=>{["t2",...(sc==="spiel"||tourney.includes(k)?["t1"]:[])].forEach(tid=>SES.push({id:"g"+i+tid,team_id:tid,slot_id:null,date:k,start_time:"14:00",end_time:"15:30",title:tid==="t2"?"Spiel gegen "+["UHC Test","Unihockey Beispiel","Floorball Muster"][i%3]:"Turnier",place:tid==="t2"?"Sporthalle Klosters":"Sporthalle",kind:"spiel",players:inT(tid),guests:[],plan:[],notes:"",planned_rpe:null,cancelled:false,extra:{}}))});
  /* Wellness: 35 Tage; Belastung je nach Szenario */
  const W={};
  P.forEach((p,pi)=>{if(!p.shares)return;const base={en:ri(3,4),so:ri(3,4),mo:ri(3,5),sl:ri(450,510)};const w={v:1,days:{},rpe:{},comp:[],consent:{v:1,ok:true,t:Date.now()}};
    for(let i=35;i>=0;i--){const d=CZW.addDays(today,-i),k=dkx(d),wk=Math.floor(i/7);
      const fac=sc==="spike"?[1.35,1.2,1.05,.9,.75,.7][Math.min(5,wk)]:1;
      if(i>0){SL.forEach(x=>{if(CZW.slotOn(x,d)&&x.players.includes(p.player_id)&&R()<.9)w.rpe["t:"+x.id+":"+k]={d:k,n:x.title,src:"team",min:Math.round(90*fac/5)*5,rpe:cl(ri(4,7)+(fac>1.2?1:0),1,10),t:1,tags:[["technik","pass"],["kondi","speed"],["spielform","taktik"]][ri(0,2)]}});
        SES.filter(x=>x.date===k&&x.kind==="spiel"&&x.players.includes(p.player_id)).forEach(x=>{w.rpe["t:"+x.id]={d:k,n:x.title,src:"spiel",min:tourney.includes(k)?120:60,rpe:tourney.includes(k)?9:ri(7,8),t:1,tags:["match"]}});
        if(R()<.25*fac)w.rpe["g:"+k]={d:k,n:"Gym",src:"gym",min:60,rpe:ri(5,7),t:1}}
      if(R()<(i===0?.85:.75)){const tired=(sc==="muede"&&i<=1)?-2:0,spk=sc==="spike"&&i<=7?-1:0;
        w.days[k]={t:1,sleepMin:cl(base.sl+ri(-50,30)+(tired?-60:0),300,600),sq:ri(3,5),en:cl(base.en+ri(-1,1)+tired+spk,1,5),so:cl(base.so+ri(-1,0)+tired+spk,1,5),mo:cl(base.mo+ri(-1,0),1,5),ill:"nein",pain:"nein"}}}
    if(pi===1)w.comp.push({id:"k1",t:1,d:dkx(CZW.addDays(today,-4)),reg:"knie",side:"r",kind:"schmerz",effect:"eingeschraenkt",flags:{},hist:[{d:dkx(today),s:6,tr:"gleich"}],closed:null});
    if(pi===7&&w.days[dkx(today)])Object.assign(w.days[dkx(today)],{ill:"ja",en:1,mo:2});
    W[p.player_id]=w});
  const DR=[];/* Bibliothek: Übungen von coach.floorball (coach-floorball.js) */
  const PF=["V","C","F","F","V","ST","C","F","V","G","F","C","V","F","G","C","V","F","ST","V"];
  const TPI=TP.map(x=>{const i=+x.player_id.slice(1);const pref=[2,9,14].includes(i)?"G":PF[i]==="G"?"F":PF[i];const alt={V:["C"],C:["F","ST"],F:["C","ST"],ST:["F","C"],G:[]}[pref];
    return {team_id:x.team_id,player_id:x.player_id,pos:pref==="V"?"V":pref==="G"?"G":"S",lvl:1+(i*7)%3,pref,positions:[pref,...alt],stick:i%3===1?"R":"L"}});
  return {tpi:TPI,teams:T,tc:[...T.map(t=>({team_id:t.id,coach_id:"demo-coach"})),{team_id:"t2",coach_id:"demo-c2"}],tp:TP,coaches:[{coach_id:"demo-coach",name:"Du (Coach)"},{coach_id:"demo-c2",name:"Marco (Coach)"}],players:P,slots:SL,ses:SES,drills:DR,wel:W}}
function startDemo(){SQLV=18;const sc=(/[?&]demo=(\w+)/.exec(location.search)||[,"normal"])[1];sb=demoClient();me={id:"demo-coach"};
  Object.assign(D,demoData(sc));D.teams.forEach(t=>t.lines=autoLines(t,linesOf(t)));
  /* Zum Vorzeigen: Gruppe, Rückennummern, Captain, Staff, Mitnehmen; nächstes Spiel mit Matchday-Plan und Aufgebot; Lehrgang mit Feedback */
  {const NR=[4,5,6,8,9,10,11,12,13,14,18,21,23,24,26,27,29,31,88,7];
    D.teams.forEach(t=>{t.lines=Object.assign({},t.lines,{club:t.id==="t3"?"":"Test-Verein",nums:Object.fromEntries([...Array(20)].map((_,i)=>["p"+i,String(NR[i])]))})});
    const u=teamById("t2");u.lines=Object.assign(u.lines,{capt:"p0",staff:"Coach Test, Assistent Test",bring:"Match-Shirt\nWarmup-Shirt\npersönliche Unihockeyausrüstung\neigene Trinkflasche\nHallen- und Aussenschuhe\nmind. zwei Unihockeystöcke"});
    const today=CZW.dk(new Date());const g=D.ses.filter(x=>x.team_id==="t2"&&x.kind==="spiel"&&x.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0];
    if(g){g.start_time="13:00";g.end_time="15:00";g.extra={trip:{mode:"car",min:50,meet:"Bahnhof Davos Platz"}};g.extra.prog=matchTemplate(g);
      const c=g.extra.call={st:{},show:true};teamPlayers("t2").forEach((pid,i)=>c.st[pid]=i<15?"auf":i<17?"pik":"no");g.players=teamPlayers("t2").filter(p=>c.st[p]==="auf");
      PRIV[g.id]={why:{p17:{r:"verletzt"},p18:{r:"rekonv"},p19:{r:"team",t:"Test U18"}}}}
    const ld=CZW.dk(CZW.addDays(wstart(new Date()),12));const L={id:"lg1",team_id:"t1",slot_id:null,date:ld,start_time:"08:00",end_time:"17:00",title:"Lehrgang Test-Auswahl",place:"Sporthalle Davos",kind:"lehrgang",players:teamPlayers("t1"),guests:[],plan:[],notes:"",planned_rpe:null,cancelled:false,extra:{prog:campTemplate("08:00")}};D.ses.push(L);
    FB[L.id]=teamPlayers("t1").slice(0,7).map((pid,i)=>({session_id:L.id,team_id:"t1",player_id:pid,kind:"pre",data:{feel:String(3+i%3),energy:String(3+i%2),sleep:"4",moti:"5",pain:i===3?"ja":"nein",painTxt:i===3?"Knie leicht":"",goal:"Tempo im Abschluss"}}))}
  /* Abmeldungen: zwei für das nächste RLZ-Training, einige in den letzten Wochen */
  {const next=[...Array(8)].map((_,i)=>sessionsOn(CZW.addDays(new Date(),i),"t1")[0]).find(Boolean);const R=["krank","schule","familie","verletzt","ferien"];
    if(next)D.abs.push({id:"a1",player_id:"p3",team_id:"t1",session_key:skey(next).replace(/^v:/,"t:"),date:next.date,reason:"krank",note:"Fieber seit gestern"},{id:"a2",player_id:"p7",team_id:"t1",session_key:skey(next).replace(/^v:/,"t:"),date:next.date,reason:"schule",note:"Prüfung am Morgen"});
    for(let i=3;i<50;i+=6){const x=sessionsOn(CZW.addDays(new Date(),-i),"t1")[0];if(x)D.abs.push({id:"ap"+i,player_id:"p"+(i%5),team_id:"t1",session_key:skey(x).replace(/^v:/,"t:"),date:x.date,reason:R[i%5],note:""})}}D.st={};Object.entries(D.wel).forEach(([id,w])=>D.st[id]=CZW.status(w));
  const ban=document.createElement("div");ban.className="demo-ban";ban.innerHTML=`<div><b>Simulation</b> – erfundene Spieler und Daten, nichts wird gespeichert. Szenario:</div>
    <div class="chips">${SCEN.map(([k,n])=>`<a class="chip" href="?demo=${k}${location.hash}" aria-pressed="${sc===k}">${esc(n)}</a>`).join("")}</div><a class="btn sm" href="./">Simulation beenden</a>`;
  document.querySelector(".wrap").insertBefore(ban,main());READY=true;render()}
async function sbStart(){try{sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:"cz-training-auth"}})}catch(e){msg(`<p class="empty">Keine Verbindung.</p>`);return}
  try{const {data}=await sb.auth.getSession();me=data&&data.session?data.session.user:null}catch(e){}
  if(!me){msg(`<h2>Bitte anmelden</h2><p class="hint">Die Planung ist für Coaches. Melde dich unter «Start» mit deinem Coach-Konto an.</p><p><a class="btn primary" href="../start/">Zu Start</a></p>`);return}
  const ic=await sb.rpc("is_coach").then(r=>r,e=>({error:e}));
  if(ic.error||ic.data!==true){msg(`<h2>Nur für Coaches</h2><p class="hint">Dein Konto ist ein Spieler-Konto. Deine Trainings siehst du im Plan.</p><p><a class="btn primary" href="../">Zum Plan</a></p>`);return}
  try{localStorage.setItem("cz-coach","1")}catch(e){}
  const v=await sb.rpc("cz_sql_version").then(r=>r,e=>({error:e}));
  SQLV=v.data||0;const res=SQLV<12?"sql":await loadAll();
  if(res==="sql"){msg(`<h2>Datenbank ergänzen</h2><p class="hint">Für Teams und Trainingsplanung braucht es den SQL-Teil 12. Kopiere ihn und führe ihn in Supabase aus (Dashboard → SQL Editor → einfügen → Run). Danach diese Seite neu laden.</p>
    <p><button type="button" class="btn primary" id="cpSql">SQL kopieren</button> <a class="btn" href="https://supabase.com/dashboard/project/momvxwtwrciwrkepkeig/sql/new" target="_blank" rel="noopener">Supabase öffnen ↗</a></p><pre id="sqlTxt" class="sql">wird geladen …</pre>`);
    fetch("../supabase/teil-12-teams-planung.sql").then(r=>r.text()).then(t=>{$("#sqlTxt").textContent=t}).catch(()=>{});
    $("#cpSql").addEventListener("click",()=>{navigator.clipboard&&navigator.clipboard.writeText($("#sqlTxt").textContent).then(()=>toast("Kopiert ✓"))});return}
  READY=true;render();
  autoImportGames().then(()=>{if(/^#?(woche|teams|trainings)?$/.test(location.hash))render()}).catch(()=>{})}
{let n=0;const go=()=>{if(DEMO){startDemo();return}if(window.supabase&&window.supabase.createClient){sbStart();return}if(++n<100)setTimeout(go,100);else msg(`<p class="empty">Keine Verbindung. Bist du online?</p>`)};go()}
