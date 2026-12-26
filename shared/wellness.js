/* Morgen-Check, Beschwerden und Trainingsbewertung (RPE) – gemeinsam für Plan, Workout und Stats.
   Daten liegen vorerst nur auf dem Gerät (localStorage «cz-wellness-v1»); die Übertragung an den Coach folgt mit SQL-Teil 11.

   Aufbau der Daten:
   { v:1, upd,
     days: { "2026-12-08": { t, bed:"22:30", wake:"06:45", sleepMin, sq, en, so, soWhere:[…], mo, ment:{conf,flow,school,team,role} (1×/Woche), ill:"nein|leicht|krank", pain:"nein|ja", note } },
     rpe:  { "<key>": { d:"2026-12-08", n:"Training", src:"plan|gym", min:90, rpe:6, t } },
     comp: [ { id, t, d, reg, side:"l|r|b|", kind:"schmerz|verletzung", onset:"ploetzlich|schleichend", act, effect:"voll|eingeschraenkt|nicht",
               flags:{sw,numb,head}, note, hist:[{d,s,tr}], closed:null|"2026-12-10" } ] }

   Schnittstelle: window.CZW (siehe ganz unten). Alle Texte auf Deutsch; die Übersetzung macht i18n.js. */
(function(){
"use strict";
const KEY="cz-wellness-v1",PLAN_KEY="u15-ernaehrungswoche-v2",WO_KEY="u15-trainingseinheit-v1";
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const dk=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const parseDk=s=>{const [y,m,t]=s.split("-").map(Number);return new Date(y,m-1,t)};
const toMin=v=>{const m=/^(\d{1,2}):(\d{2})/.exec(v||"");return m?+m[1]*60+ +m[2]:null};
const fmtDur=min=>{const h=Math.floor(min/60),m=min%60;return m?`${h}:${pad(m)} h`:`${h} h`};
const WD=["so","mo","di","mi","do","fr","sa"];
function read(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}}
function load(){const s=read(KEY)||{};s.v=1;s.days=s.days||{};s.rpe=s.rpe||{};s.comp=s.comp||[];return s}
function save(s,quiet){s.upd=Date.now();try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}if(!quiet)schedulePush();try{document.dispatchEvent(new CustomEvent("czw-change"))}catch(e){}}

/* ---------- Synchronisation mit Supabase (Tabelle wellness_state, SQL-Teil 11) ----------
   Ein Eintrag pro Spieler mit dem ganzen Datensatz. Der Coach liest ihn nur bei Spielern, die teilen.
   Die App ruft CZW.attach(supabaseClient, user) auf, sobald jemand angemeldet ist. */
let SB=null,UID=null,pushT=null,syncOff=false;
function schedulePush(){if(!SB||!UID||syncOff)return;clearTimeout(pushT);pushT=setTimeout(push,1500)}
async function push(){if(!SB||!UID||syncOff)return;const st=load();if(!hasConsent(st))return;
  try{const r=await SB.from("wellness_state").upsert({user_id:UID,data:st,updated_at:new Date().toISOString()});if(r.error)handleErr(r.error)}catch(e){}}
function handleErr(e){const m=String((e&&(e.code+" "+e.message))||"");if(/42P01|PGRST205|does not exist|schema cache/i.test(m))syncOff=true}
/* zwei Stände zusammenführen: pro Tag/Bewertung/Beschwerde gewinnt der neuere */
function merge(a,b){const o={v:1,days:Object.assign({},a.days),rpe:Object.assign({},a.rpe),comp:(a.comp||[]).slice()};
  const su=[a.su,b.su].filter(Boolean).sort((x,y)=>(y.cfg||0)-(x.cfg||0))[0];if(su)o.su=su;
  const cs=[a.consent,b.consent].filter(Boolean).sort((x,y)=>(y.t||0)-(x.t||0))[0];if(cs)o.consent=cs;
  Object.entries(b.days||{}).forEach(([k,v])=>{const x=o.days[k];if(!x||(v&&(v.t||0)>(x.t||0)))o.days[k]=v});
  Object.entries(b.rpe||{}).forEach(([k,v])=>{const x=o.rpe[k];if(!x||(v&&(v.t||0)>(x.t||0)))o.rpe[k]=v});
  const stamp=c=>{const h=c.hist||[];return [(h.length?h[h.length-1].d:""),h.length,c.closed||""].join("|")};
  (b.comp||[]).forEach(c=>{const i=o.comp.findIndex(x=>x.id===c.id);if(i<0)o.comp.push(c);else if(stamp(c)>stamp(o.comp[i]))o.comp[i]=c});
  return o}
async function pull(){if(!SB||!UID||syncOff)return;
  try{const r=await SB.from("wellness_state").select("data,updated_at").eq("user_id",UID).maybeSingle();if(r.error){handleErr(r.error);return}
    const loc=load();if(!r.data||!r.data.data){if(Object.keys(loc.days).length||loc.comp.length||Object.keys(loc.rpe).length)push();return}
    const m=merge(loc,r.data.data);const changed=JSON.stringify([m.days,m.rpe,m.comp,m.su,m.consent])!==JSON.stringify([loc.days,loc.rpe,loc.comp,loc.su,loc.consent]);
    if(changed)save(Object.assign(loc,m),true);
    if(JSON.stringify([m.days,m.rpe,m.comp,m.su])!==JSON.stringify([r.data.data.days||{},r.data.data.rpe||{},r.data.data.comp||[],r.data.data.su]))push();suSync()}catch(e){}}
/* ---------- Teamtrainings und Spiele aus der Planung (SQL-Teil 12) ----------
   Der Spieler liest die Trainings seiner Teams (nur solche, bei denen er eingetragen ist) und speichert sie in «cz-team-v1»:
   {t, list:[{key:"t:<id>"|"t:<slot>:<date>", d:"YYYY-MM-DD", s:"HH:MM", e, n, team, place, kind:"training"|"spiel", off, plan:[Titel]}]} */
const TEAM_KEY="cz-team-v1";
/* Findet ein wiederkehrendes Training (Slot) an diesem Tag statt? (SQL-Teil 15)
   repeat: "w1" jede Woche · "w2" alle 2 Wochen ab start_date · "m" monatlich, gleicher Wochentag wie start_date
   (z. B. 1. Montag; 5. Wochentag = letzter im Monat). start_date/end_date ("YYYY-MM-DD") begrenzen den Zeitraum. */
function slotOn(s,day){if(!s||s.active===false)return false;const d=typeof day==="string"?parseDk(day):day;if(d.getDay()!==+s.weekday)return false;
  const k=dk(d);if(s.start_date&&k<s.start_date)return false;if(s.end_date&&k>s.end_date)return false;
  const r=s.repeat||"w1";if(r==="w1"||!s.start_date)return true;const a=parseDk(s.start_date);
  if(r==="w2")return Math.round((d-a)/864e5/7)%2===0;
  if(r==="m"){const n=Math.ceil(a.getDate()/7);return n>=5?addDays(d,7).getMonth()!==d.getMonth():Math.ceil(d.getDate()/7)===n}
  return true}
function teamList(){const t=read(TEAM_KEY);return (t&&t.list)||[]}
function teamOn(day){const key=typeof day==="string"?day:dk(day);return teamList().filter(x=>x.d===key).sort((a,b)=>(a.s||"").localeCompare(b.s||""))}
/* Teamtrainings, eigene Trainings (SQL-Teil 16: player_trainings) und eigene Abmeldungen (absences) */
const ABSR=[["krank","krank"],["verletzt","verletzt"],["schule","Schule / Prüfung"],["familie","Familie"],["ferien","Ferien"],["anderes","anderes"]];
async function teamSync(){if(!SB||!UID)return;try{
  const tp=await SB.from("team_players").select("team_id").eq("player_id",UID);if(tp.error){if(/42P01|PGRST205|does not exist|schema cache/i.test(String(tp.error.code+" "+tp.error.message)))return;return}
  const ids=(tp.data||[]).map(x=>x.team_id);
  const from=dk(addDays(new Date(),-14)),to=dk(addDays(new Date(),21));const none={data:[]};const soft=q=>q.then(r=>r.error?none:r,()=>none);
  const [tm,sl,ts,own,ab,fbq]=await Promise.all([ids.length?SB.from("teams").select("id,name").in("id",ids):none,ids.length?SB.from("slots").select("*").in("team_id",ids):none,ids.length?SB.from("team_sessions").select("*").in("team_id",ids).gte("date",from).lte("date",to):none,
    soft(SB.from("player_trainings").select("*").eq("player_id",UID)),soft(SB.from("absences").select("*").eq("player_id",UID).gte("date",from)),soft(SB.from("session_feedback").select("*").eq("player_id",UID))]);
  const TN=Object.fromEntries((tm.data||[]).map(t=>[t.id,t.name]));const saved=ts.data||[];const list=[];const abs=ab.data||[];
  const absOf=keys=>abs.find(a=>keys.includes(a.session_key))||null;
  /* Spiele mit Aufgebot (extra.call.st): auch wer auf Pikett oder nicht aufgeboten ist, sieht das Spiel mit seinem Status (ohne Gründe) */
  const add=(x,key,isSaved,alt)=>{const pl=x.players||[];const cst=x.kind==="spiel"?((((x.extra||{}).call)||{}).st||{})[UID]:null;if(!pl.includes(UID)&&!cst)return;const a=absOf([key,alt].filter(Boolean));
    list.push({key,d:x.date,s:x.start_time||"",e:x.end_time||"",n:x.title||"Training",team:TN[x.team_id]||"",tid:x.team_id,place:x.place||"",kind:x.kind||"training",off:!!x.cancelled,plan:isSaved?(x.plan||[]).map(b=>b.t).filter(Boolean):[],abs:a?{id:a.id,r:a.reason,n:a.note||"",k:a.session_key}:null,
      sid:isSaved?x.id:null,prog:isSaved&&(x.kind==="lehrgang"||x.kind==="spiel")?((x.extra||{}).prog||[]):null,trip:isSaved&&x.kind==="spiel"?((x.extra||{}).trip||null):null,call:cst||null})};
  saved.forEach(x=>add(x,"t:"+x.id,true,x.slot_id?"t:"+x.slot_id+":"+x.date:null));
  (sl.data||[]).filter(x=>x.active!==false).forEach(slot=>{for(let d=parseDk(from);d<=parseDk(to);d=addDays(d,1)){if(!slotOn(slot,d))continue;const k=dk(d);
    if(saved.some(x=>x.slot_id===slot.id&&x.date===k))continue;add(Object.assign({},slot,{date:k}),"t:"+slot.id+":"+k,false)}});
  /* eigene Trainings: wie Slots, «einmalig» nur am ersten Datum */
  (own.data||[]).forEach(o=>{for(let d=parseDk(from);d<=parseDk(to);d=addDays(d,1)){const k=dk(d);if(o.repeat==="once"?k!==o.start_date:!slotOn(o,d))continue;
    list.push({key:"o:"+o.id+":"+k,d:k,s:o.start_time||"",e:o.end_time||"",n:o.title||"Training",team:o.team_name||"",place:o.place||"",kind:o.kind||"training",off:false,plan:[],own:o.id})}});
  /* Feedbacks zu Lehrgängen: eigene (vorher/nachher) und die freigegebenen des Coaches, mit Titel und Datum des Lehrgangs */
  let fb=fbq.data||[];if(fb.length){const sids=[...new Set(fb.map(f=>f.session_id))];const meta=await soft(SB.from("team_sessions").select("id,title,date,team_id").in("id",sids));
    const M=Object.fromEntries((meta.data||[]).map(m=>[m.id,m]));fb=fb.map(f=>{const m=M[f.session_id]||{};return {sid:f.session_id,kind:f.kind,data:f.data||{},at:f.updated_at,title:m.title||"Lehrgang",date:m.date||"",team:TN[m.team_id]||""}})}
  localStorage.setItem(TEAM_KEY,JSON.stringify({t:Date.now(),list,own:own.data||[],fb}));document.dispatchEvent(new CustomEvent("czw-team"))}catch(e){}}
/* ---------- Lehrgang: Programm, Vorher-Check, Feedback danach, Feedback vom Coach (SQL-Teil 17) ---------- */
const CAMPR=[["infra","Infrastruktur / Halle"],["weg","Wegzeit / Anreise"],["prog","Programmpunkte"],["essen","Essen"],["trainer","Trainer"],["team","Stimmung im Team"],["total","Gesamt"]];
const PGK={training:"Training",theorie:"Theorieteil",aktivierung:"Aktivierung",footing:"Footing / Spaziergang",visual:"Visualisieren",recovery:"Active Recovery",essen:"Essen",spass:"Spass / Teambuilding",spiel:"Spiel",pause:"Pause",reise:"Anreise / Abreise",anderes:"Programm",
  treff:"Treffpunkt / Abfahrt",ankunft:"Ankunft Halle",besprechung:"Matchbesprechung",warmup:"Warm-up",einlaufen:"Einlaufen in der Halle",auslaufen:"Auslaufen / Cool-down"};
/* Anreise zum Spiel (extra.trip.mode) */
const TRIPM={car:"Anreise mit Car",none:"Ohne Anreise (vor Ort)",auto:"Auto / Fahrgemeinschaft",oev:"ÖV (Zug, Bus)",heim:"Heimspiel, keine Anreise"};
const S5=[["1","1"],["2","2"],["3","3"],["4","4"],["5","5"]];
/* Datum eines Lehrgangs in der gewählten Sprache (data-noi18n: nicht noch einmal übersetzen) */
function campDate(d,o){let en=false;try{en=localStorage.getItem("cz-lang")==="en"}catch(e){}return `<span data-noi18n>${esc(parseDk(d).toLocaleDateString(en?"en-GB":"de-CH",o))}</span>`}
function feedbacks(){return ((read(TEAM_KEY)||{}).fb)||[]}
const fbOf=(sid,kind)=>feedbacks().find(f=>f.sid===sid&&f.kind===kind)||null;
async function saveFb(item,kind,data,errEl){const row={session_id:item.sid,team_id:item.tid,player_id:UID,kind,data,updated_at:new Date().toISOString()};
  const q=await SB.from("session_feedback").upsert(row,{onConflict:"session_id,player_id,kind"}).then(x=>x,e=>({error:e}));
  if(q.error){errEl.textContent=/42P01|PGRST205|does not exist|schema cache/i.test(String(q.error.code+" "+q.error.message))?"Das geht erst, wenn dein Coach die Datenbank ergänzt hat (SQL-Teil 17).":"Nicht gespeichert: "+(q.error.message||q.error);errEl.hidden=false;return false}return true}
function openCampProg(item){const P=item.prog||[];const tr=item.trip||{};open(`<h2 id="czwTitle">${item.kind==="spiel"?"Matchday-Plan":""}${item.kind==="spiel"?`<small>${esc(item.n)}</small>`:esc(item.n)}</h2><p class="czw-hint">${esc(item.team)} · ${campDate(item.d,{weekday:"long",day:"numeric",month:"long"})}${item.place?" · "+esc(item.place):""}</p>
  ${item.call?`<p class="czw-call call-${esc(item.call)}">${{auf:"Du bist aufgeboten ✓",pik:"Du bist auf Pikett – nur bei Bedarf. Der Coach meldet sich.",no:"Du bist für dieses Spiel nicht aufgeboten."}[item.call]||""}</p>`:""}
  ${item.kind==="spiel"&&(tr.mode||tr.meet)?`<p class="czw-trip">${tr.mode?`<span>🚌 ${esc(TRIPM[tr.mode]||tr.mode)}</span>`:""}${tr.meet?`<span>📍 Treffpunkt: <b data-noi18n>${esc(tr.meet)}</b></span>`:""}</p>`:""}
  ${P.length?`<ol class="czw-prog">${P.map(b=>`<li><span class="czw-pt">${esc(b.s||"")}${b.e?"–"+esc(b.e):""}</span><span><b>${esc(b.t||PGK[b.k]||"")}</b>${b.k&&b.t&&PGK[b.k]&&!b.t.toLowerCase().includes(PGK[b.k].split(" /")[0].toLowerCase())?` <small>${esc(PGK[b.k])}</small>`:""}${b.p?`<small data-noi18n>${esc(b.p)}</small>`:""}</span></li>`).join("")}</ol>`:`<p class="czw-hint">Das Programm ist noch nicht eingetragen.</p>`}
  <div class="czw-acts"><button type="button" class="czw-primary" data-czw-close>Schliessen</button></div>`)}
function openCampPre(item,onDone){if(!hasConsent()){openConsent(()=>{if(hasConsent())openCampPre(item,onDone)});return}const o=(fbOf(item.sid,"pre")||{}).data||{};
  open(`<h2 id="czwTitle">Vor dem Lehrgang</h2><p class="czw-hint"><b>${esc(item.n)}</b> · ${campDate(item.d,{weekday:"long",day:"numeric",month:"numeric"})}</p><p class="czw-hint">Kurz ausfüllen – deine Trainer sehen es.</p>
    ${choiceHTML("feel",[["1","😣"],["2","🙁"],["3","😐"],["4","🙂"],["5","😄"]],o.feel,"Wie fühlst du dich?")}
    ${choiceHTML("energy",S5,o.energy,"Energie (1 = leer, 5 = voll)")}${choiceHTML("sleep",S5,o.sleep,"Schlaf letzte Nächte (1 = schlecht, 5 = sehr gut)")}${choiceHTML("moti",S5,o.moti,"Motivation für den Lehrgang")}
    ${choiceHTML("pain",[["nein","Keine Beschwerden"],["ja","Ja, Beschwerden / Verletzung"]],o.pain,"Beschwerden?")}
    <label class="czw-note">Wenn ja: was und wo? (optional)<textarea data-f="painTxt" rows="2" maxlength="300">${esc(o.painTxt||"")}</textarea></label>
    <label class="czw-note">Was möchtest du am Lehrgang zeigen oder lernen?<textarea data-f="goal" rows="2" maxlength="400">${esc(o.goal||"")}</textarea></label>
    <label class="czw-note">Bemerkung an die Trainer (optional)<textarea data-f="note" rows="2" maxlength="400">${esc(o.note||"")}</textarea></label>
    <p class="czw-err" role="alert" hidden></p><div class="czw-acts"><button type="button" class="czw-primary" data-ok>Senden</button></div>`,m=>{
    m.querySelector("[data-ok]").addEventListener("click",async()=>{const err=m.querySelector(".czw-err");const g=k=>pick(m,`[data-choice=${k}]`);const v=k=>m.querySelector(`[data-f=${k}]`).value.trim();
      const d={feel:g("feel"),energy:g("energy"),sleep:g("sleep"),moti:g("moti"),pain:g("pain"),painTxt:v("painTxt"),goal:v("goal"),note:v("note")};
      if(!d.feel||!d.energy||!d.pain){err.textContent="Bitte mindestens Befinden, Energie und Beschwerden ausfüllen.";err.hidden=false;return}
      if(await saveFb(item,"pre",d,err)){close();flash(null,"Gesendet ✓");await teamSync();onDone&&onDone()}})})}
function openCampPost(item,onDone){const o=(fbOf(item.sid,"post")||{}).data||{};const r=o.rate||{};
  open(`<h2 id="czwTitle">Nach dem Lehrgang</h2><p class="czw-hint"><b>${esc(item.n)}</b> · ${campDate(item.d,{weekday:"long",day:"numeric",month:"numeric"})}</p>
    <h3 class="czw-h3">Du</h3>${choiceHTML("self",S5,o.self,"Wie zufrieden bist du mit deiner Leistung? (1–5)")}
    <label class="czw-note">Selbstfeedback: Wie ist es dir gegangen?<textarea data-f="selfTxt" rows="3" maxlength="800">${esc(o.selfTxt||"")}</textarea></label>
    <label class="czw-note">Deine Stärken am Lehrgang<textarea data-f="str" rows="2" maxlength="600">${esc(o.str||"")}</textarea></label>
    <label class="czw-note">Woran willst du arbeiten? (Schwächen)<textarea data-f="weak" rows="2" maxlength="600">${esc(o.weak||"")}</textarea></label>
    <h3 class="czw-h3">Der Lehrgang (1 = schlecht, 5 = sehr gut)</h3>${CAMPR.map(([k,n])=>choiceHTML("r_"+k,S5,r[k],n)).join("")}
    <label class="czw-note">Was war gut?<textarea data-f="good" rows="2" maxlength="600">${esc(o.good||"")}</textarea></label>
    <label class="czw-note">Was können wir besser machen?<textarea data-f="better" rows="2" maxlength="600">${esc(o.better||"")}</textarea></label>
    <p class="czw-err" role="alert" hidden></p><div class="czw-acts"><button type="button" class="czw-primary" data-ok>Senden</button></div>`,m=>{
    m.querySelector("[data-ok]").addEventListener("click",async()=>{const err=m.querySelector(".czw-err");const g=k=>pick(m,`[data-choice=${k}]`);const v=k=>m.querySelector(`[data-f=${k}]`).value.trim();
      const rate={};CAMPR.forEach(([k])=>{const x=g("r_"+k);if(x)rate[k]=+x});
      const d={self:g("self"),selfTxt:v("selfTxt"),str:v("str"),weak:v("weak"),rate,good:v("good"),better:v("better")};
      if(!d.self||!rate.total){err.textContent="Bitte mindestens deine Zufriedenheit und die Gesamtbewertung angeben.";err.hidden=false;return}
      if(await saveFb(item,"post",d,err)){close();flash(null,"Danke für dein Feedback ✓");await teamSync();onDone&&onDone()}})})}
function coachFbHTML(f){const d=f.data||{};const sec=(t,x)=>x?`<div class="czw-fbs"><b>${esc(t)}</b><p data-noi18n>${esc(x).replace(/\n/g,"<br>")}</p></div>`:"";
  return sec("Stärken",d.str)+sec("Woran arbeiten",d.work)+sec("Allgemein",d.text)}
function openCoachFb(item){const f=fbOf(item.sid,"coach");if(!f)return;open(`<h2 id="czwTitle">Feedback vom Coach</h2><p class="czw-hint"><b>${esc(item.n)}</b> · ${campDate(item.d,{day:"numeric",month:"long",year:"numeric"})}</p>${coachFbHTML(f)}
  <div class="czw-acts"><button type="button" class="czw-primary" data-czw-close>Schliessen</button></div>`)}
/* Abmelden mit Grund (der Coach des Teams sieht es in der Planung) */
function openAbsence(item,onDone){open(`<h2 id="czwTitle">Abmelden</h2><p class="czw-hint"><b>${esc(item.n)}</b> · ${esc(item.team)} · ${esc(parseDk(item.d).toLocaleDateString("de-CH",{weekday:"long",day:"numeric",month:"numeric"}))}${item.s?" · "+esc(item.s):""}</p>
    ${choiceHTML("reason",ABSR,null,"Grund")}
    <label class="czw-note">Bemerkung für den Coach (optional)<textarea data-f="note" rows="2" maxlength="300"></textarea></label>
    <p class="czw-hint">Dein Coach sieht die Abmeldung und den Grund.</p><p class="czw-err" role="alert" hidden></p>
    <div class="czw-acts"><button type="button" class="czw-primary" data-ok>Abmelden</button><button type="button" class="czw-sec" data-czw-close>Abbrechen</button></div>`,m=>{
    m.querySelector("[data-ok]").addEventListener("click",async()=>{const err=m.querySelector(".czw-err");const r=pick(m,"[data-choice=reason]");if(!r){err.textContent="Bitte einen Grund wählen.";err.hidden=false;return}
      const row={player_id:UID,team_id:item.tid,session_key:item.key,date:item.d,reason:r,note:m.querySelector("[data-f=note]").value.trim()||null};
      const q=await SB.from("absences").upsert(row,{onConflict:"player_id,session_key"}).then(x=>x,e=>({error:e}));
      if(q.error){err.textContent=/42P01|PGRST205|does not exist|schema cache/i.test(String(q.error.code+" "+q.error.message))?"Abmelden geht erst, wenn dein Coach die Datenbank ergänzt hat (SQL-Teil 16).":"Nicht gespeichert: "+(q.error.message||q.error);err.hidden=false;return}
      close();flash(null,"Abgemeldet ✓");await teamSync();onDone&&onDone()})})}
async function undoAbsence(item,onDone){if(!item.abs)return;await SB.from("absences").delete().eq("id",item.abs.id).then(x=>x,()=>null);flash(null,"Abmeldung zurückgenommen");await teamSync();onDone&&onDone()}
/* eigenes Training (z. B. Verein ohne App): wie beim Coach – Wiederholung, Zeit, Ort */
function openOwnTraining(o,onDone){o=o||{};const REP=[["once","einmalig"],["w1","wöchentlich"],["w2","alle 2 Wochen"],["m","monatlich"]];const d0=o.start_date||dk(new Date());
  open(`<h2 id="czwTitle">${o.id?"Eigenes Training bearbeiten":"Eigenes Training"}</h2><p class="czw-hint">Für Trainings und Spiele, die dein Verein nicht in der App plant. Nur du siehst sie; sie zählen für deine Belastung.</p>
    ${choiceHTML("kind",[["training","Training"],["spiel","Spiel"]],o.kind||"training","Art")}
    <label class="czw-note">Titel<input data-f="title" value="${esc(o.title||"Training")}"></label>
    <label class="czw-note">Mannschaft / Verein<input data-f="team" value="${esc(o.team_name||"")}" placeholder="z. B. UHC Davos U16"></label>
    <label class="czw-note">Wiederholung<select data-f="rep">${REP.map(([k,n])=>`<option value="${k}" ${(o.repeat||"w1")===k?"selected":""}>${esc(n)}</option>`).join("")}</select></label>
    <label class="czw-note">Erstes Datum<input type="date" data-f="date" value="${esc(d0)}"></label>
    <div class="czw-row2"><label class="czw-note">Beginn<input type="time" data-f="s" value="${esc(o.start_time||"18:00")}"></label><label class="czw-note">Ende<input type="time" data-f="e" value="${esc(o.end_time||"19:30")}"></label></div>
    <label class="czw-note">Ort<input data-f="place" value="${esc(o.place||"")}"></label>
    <label class="czw-note" data-until>bis (optional)<input type="date" data-f="until" value="${esc(o.end_date||"")}"></label>
    <p class="czw-err" role="alert" hidden></p>
    <div class="czw-acts"><button type="button" class="czw-primary" data-ok>Speichern</button>${o.id?`<button type="button" class="czw-sec" data-del>Löschen</button>`:""}</div>`,m=>{
    const v=k=>m.querySelector(`[data-f=${k}]`);const err=m.querySelector(".czw-err");const fail=q=>{err.textContent=/42P01|PGRST205|does not exist|schema cache/i.test(String(q.error.code+" "+q.error.message))?"Eigene Trainings gehen erst nach dem Datenbank-Update (SQL-Teil 16).":"Nicht gespeichert: "+(q.error.message||q.error);err.hidden=false};
    m.querySelector("[data-ok]").addEventListener("click",async()=>{const date=v("date").value;if(!date){v("date").focus();return}
      const row={player_id:UID,title:v("title").value.trim()||"Training",team_name:v("team").value.trim()||null,kind:pick(m,"[data-choice=kind]")||"training",repeat:v("rep").value,start_date:date,end_date:v("until").value||null,weekday:parseDk(date).getDay(),start_time:v("s").value||null,end_time:v("e").value||null,place:v("place").value.trim()||null};
      if(o.id)row.id=o.id;const q=await SB.from("player_trainings").upsert(row).then(x=>x,e=>({error:e}));if(q.error){fail(q);return}close();flash(null,"Gespeichert ✓");await teamSync();onDone&&onDone()});
    const del=m.querySelector("[data-del]");if(del)del.addEventListener("click",async()=>{if(!confirm("Dieses eigene Training löschen?"))return;const q=await SB.from("player_trainings").delete().eq("id",o.id).then(x=>x,e=>({error:e}));if(q.error){fail(q);return}close();await teamSync();onDone&&onDone()})})}
function campBtns(x){const today=dk(new Date());const pre=fbOf(x.sid,"pre"),post=fbOf(x.sid,"post"),co=fbOf(x.sid,"coach");const b=(k,t)=>`<button type="button" class="czw-link" data-czw="${k}" data-key="${esc(x.key)}">${t}</button>`;
  return `<span class="czw-campb">${b("camp-prog","Programm")}${x.d>=today?b("camp-pre",pre?"✓ Vorher-Check (ändern)":"Vorher-Check ausfüllen"):""}${x.d<=today?b("camp-post",post?"✓ Feedback (ändern)":"Feedback nach dem Lehrgang"):""}${co?b("camp-fb","💬 Feedback vom Coach"):""}</span>`}
/* Klicks in der Team-Karte (Plan → Heute) */
function teamClick(e,done){const b=e.target.closest("[data-czw]");if(!b)return false;const k=b.dataset.czw;const it=()=>teamList().find(x=>x.key===b.dataset.key);
  if(k==="su"){openSuSetup(done);return true}if(k==="abs"){const x=it();if(x)openAbsence(x,done);return true}if(k==="unabs"){const x=it();if(x)undoAbsence(x,done);return true}
  if(k==="own-new"){openOwnTraining(null,done);return true}
  if(k==="camp-prog"){const x=it();if(x)openCampProg(x);return true}if(k==="camp-pre"){const x=it();if(x)openCampPre(x,done);return true}
  if(k==="camp-post"){const x=it();if(x)openCampPost(x,done);return true}if(k==="camp-fb"){const x=it();if(x)openCoachFb(x);return true}if(k==="own"){const t=read(TEAM_KEY)||{};openOwnTraining((t.own||[]).find(o=>o.id===b.dataset.id),done);return true}return false}
/* ---------- Einwilligung (Datenschutz) ----------
   Gesundheitsdaten (Schlaf, Befinden, Beschwerden) werden erst nach Einwilligung erfasst und synchronisiert.
   Unter 18: Die Eltern müssen einverstanden sein (Name der einwilligenden Person wird gespeichert).
   consent = {v, t, minor:boolean, parent:string} */
const CONSENT_V=1;
function hasConsent(st){const c=(st||load()).consent;return !!(c&&c.v>=CONSENT_V&&c.ok&&(!c.minor||c.parent))}
function openConsent(onDone){const st=load(),c=st.consent||{};
  open(`<h2 id="czwTitle">Bevor es losgeht</h2>
    <p>Im Morgen-Check erfasst du <b>Schlaf, Befinden, Stimmung, Schmerzen und Beschwerden</b> sowie wie streng deine Trainings waren. Das sind Gesundheitsdaten.</p>
    <ul class="czw-list"><li>Gespeichert auf deinem Gerät und – wenn du angemeldet bist – in deinem Konto.</li><li>Sehen dürfen es nur du und deine Coaches, und nur wenn du «Resultate mit Coach teilen» eingeschaltet hast (im Workout unter Konto).</li>
      <li>Dein Körpergewicht sieht der Coach nie.</li><li>Du kannst die Einwilligung jederzeit in Stats zurückziehen und alle Daten löschen.</li></ul>
    ${choiceHTML("minor",[["nein","18 oder älter"],["ja","unter 18"]],c.minor==null?null:c.minor?"ja":"nein","Wie alt bist du?")}
    <div data-par ${c.minor?"":"hidden"}><p class="czw-hint">Unter 18 braucht es das Einverständnis deiner Eltern. Zeig ihnen diesen Text.</p>
      <label class="czw-note">Name von Mutter, Vater oder erziehungsberechtigter Person<input type="text" data-f="parent" value="${esc(c.parent||"")}" autocomplete="off"></label>
      <label class="czw-chk"><input type="checkbox" data-f="pok" ${c.parent?"checked":""}> Meine Eltern sind einverstanden.</label></div>
    <p class="czw-err" role="alert" hidden></p>
    <div class="czw-acts"><button type="button" class="czw-primary" data-ok>Einverstanden</button><button type="button" class="czw-sec" data-czw-close>Nicht jetzt</button></div>`,m=>{
    m.addEventListener("czw-pick",e=>{const ch=e.detail.el.closest("[data-choice]");if(ch&&ch.dataset.choice==="minor")m.querySelector("[data-par]").hidden=e.detail.el.dataset.v!=="ja"});
    m.querySelector("[data-ok]").addEventListener("click",()=>{const err=m.querySelector(".czw-err");const mi=pick(m,"[data-choice=minor]");const par=m.querySelector("[data-f=parent]").value.trim();
      if(!mi){err.textContent="Bitte dein Alter angeben.";err.hidden=false;return}
      if(mi==="ja"&&(!par||!m.querySelector("[data-f=pok]").checked)){err.textContent="Bitte den Namen eintragen und das Einverständnis deiner Eltern bestätigen.";err.hidden=false;return}
      const st2=load();st2.consent={v:CONSENT_V,ok:true,t:Date.now(),minor:mi==="ja",parent:mi==="ja"?par:""};save(st2);close();flash(null,"Danke ✓");onDone&&onDone()})})}
/* Einwilligung zurückziehen: alles löschen (Gerät und Konto) */
async function wipe(){try{localStorage.removeItem(KEY);localStorage.removeItem(TEAM_KEY)}catch(e){}
  if(SB&&UID){try{await SB.from("wellness_state").delete().eq("user_id",UID)}catch(e){}}document.dispatchEvent(new CustomEvent("czw-change"))}

/* ---------- Spiele von swissunihockey.ch (öffentliche API v2) ----------
   Der Spieler wählt Verein und Mannschaften; Spiele werden höchstens alle 6 h geholt und in st.su gespeichert
   (synchronisiert mit wellness_state, damit der Coach die Spieltage in der Planung kennt):
   su = {cfg:<Zeitstempel Auswahl>, t:<letzter Abruf>, err, teams:[{id,name,club,clubId}], games:[{id,d,s,place,home,away,opp,team,league}]} */
/* api-v2.swissunihockey.ch verlangt seit 2026 eine Anmeldung; die freie API (Positivliste, nur lesen) liegt auf wc.swissunihockey.ch */
const SU="https://wc.swissunihockey.ch/";
const suSeason=()=>{const n=new Date();return n.getMonth()>=4?n.getFullYear():n.getFullYear()-1};
/* Zuerst direkt; blockiert der Browser (CORS), über die Supabase-Funktion «swissunihockey» (supabase/functions/swissunihockey) */
const SU_PROXY="https://momvxwtwrciwrkepkeig.supabase.co/functions/v1/swissunihockey?p=";
async function suFetch(url,headers){const c=new AbortController();const to=setTimeout(()=>c.abort(),12000);try{const r=await fetch(url,{signal:c.signal,headers});if(!r.ok){const e=new Error("HTTP "+r.status);e.status=r.status;throw e}return await r.json()}finally{clearTimeout(to)}}
async function suGet(path){let mode=null;try{mode=sessionStorage.getItem("cz-su-mode2")}catch(e){}
  if(mode!=="proxy"){try{const j=await suFetch(SU+path,{Accept:"application/json"});try{sessionStorage.setItem("cz-su-mode2","direct")}catch(e){}return j}catch(e){if(e.status)throw e}}
  /* Angemeldet: Login-Token mitschicken (falls die JWT-Prüfung der Funktion noch eingeschaltet ist) */
  const H={apikey:"sb_publishable_m4X4Gblz8gWM0XAngsjiiQ_K1WbhBVl"};try{const a=JSON.parse(localStorage.getItem("cz-training-auth")||"null");const tok=a&&(a.access_token||(a.currentSession&&a.currentSession.access_token));if(tok)H.Authorization="Bearer "+tok}catch(e){}
  try{const j=await suFetch(SU_PROXY+encodeURIComponent(path),H);try{sessionStorage.setItem("cz-su-mode2","proxy")}catch(e){}return j}
  catch(e){if(e.status===404)throw new Error("Zwischenschritt in Supabase fehlt");throw e}}
/* Dropdown-Antworten (Vereine, Teams): alle Einträge mit set_in_context, auch verschachtelt */
function suEntries(j,key){const out=[];const walk=L=>(L||[]).forEach(e=>{const c=e.set_in_context||{};if(c[key]!=null)out.push({id:c[key],name:String(e.text||"").trim()});if(e.entries)walk(e.entries)});walk(j&&(j.entries||(j.data&&j.data.entries)));return out}
const suTxt=c=>c==null?"":Array.isArray(c.text)?c.text.filter(x=>x!=null).join(" "):typeof c.text==="string"?c.text:typeof c==="string"?c:"";
const suNorm=x=>String(x||"").toLowerCase().replace(/[^a-z0-9äöü]+/g," ").trim();
function suParseGames(j,team){const data=(j&&j.data)||j||{};const H=(data.headers||[]).map(h=>suNorm(h.text||h.key||""));const rows=[];
  (data.regions||[]).forEach(r=>(r.rows||[]).forEach(x=>rows.push(x)));(data.rows||[]).forEach(x=>rows.push(x));
  const hi=re=>H.findIndex(h=>re.test(h));const iH=hi(/heim|home/),iA=hi(/gast|away|guest/),iP=hi(/ort|halle|location|venue|place/),iL=hi(/liga|league/),iR=hi(/result|resultat|ergebnis|score/);
  const out=[];rows.forEach(r=>{const cells=r.cells||[],T=cells.map(suTxt);let d=null,s="",di=-1;
    T.forEach((t,i)=>{const m=/(\d{1,2})\.(\d{1,2})\.(\d{2,4})/.exec(t);if(m&&!d){const y=m[3].length===2?"20"+m[3]:m[3];d=`${y}-${pad(m[2])}-${pad(m[1])}`;di=i;const tm=/\b(\d{1,2}):(\d{2})\b/.exec(t.slice(m.index+m[0].length));if(tm)s=pad(tm[1])+":"+tm[2]}});
    if(!d&&T[0]){const l=T[0].toLowerCase();const base=/heute|today/.test(l)?new Date():/gestern|yesterday/.test(l)?addDays(new Date(),-1):/morgen|tomorrow/.test(l)?addDays(new Date(),1):null;
      if(base){d=dk(base);di=0;const tm=/\b(\d{1,2}):(\d{2})\b/.exec(T[0]);if(tm)s=pad(tm[1])+":"+tm[2]}}
    if(!d)return;if(!s&&T[di+1]&&/^\s*\d{1,2}:\d{2}\s*$/.test(T[di+1]))s=T[di+1].trim().padStart(5,"0");
    let ip=iP>=0?iP:cells.findIndex(c=>c&&c.link&&/map/i.test(c.link.type||""));if(ip<0)ip=di+1;
    let home=iH>=0?T[iH]:"",away=iA>=0?T[iA]:"";if((!home||!away)&&di===0&&T.length>=4&&iH<0){home=T[2];away=T[3]}
    if(!home||!away){const cand=T.map((t,i)=>({t:t.trim(),i})).filter(x=>x.i!==di&&x.i!==ip&&x.i!==iL&&x.t&&!/^\d+\s*:\s*\d+/.test(x.t)&&!/^\d{1,2}:\d{2}$/.test(x.t));
      if(cand.length>=2){home=cand[cand.length-2].t;away=cand[cand.length-1].t}}
    const words=suNorm(team.club+" "+team.name).split(" ").filter(w=>w.length>2);const score=x=>words.filter(w=>suNorm(x).includes(w)).length;
    const opp=home&&away?(score(home)>=score(away)?away:home):"";
    const link=r.link||{};const id=String((link.ids&&link.ids[0])||link.id||(d+s+home+away));
    /* Resultat (z. B. «5:3» oder «4:5 n.V.»): Spalte «Resultat» oder eine Zelle nach Datum/Zeit mit Toren */
    let res="";const rx=/^\s*(\d{1,3})\s*:\s*(\d{1,3})(.*)$/;if(iR>=0&&rx.test(T[iR]||""))res=T[iR].trim();else T.forEach((t,i)=>{if(!res&&i>di+1&&i!==ip&&rx.test(t))res=t.trim()});
    let gf=null,ga=null;const mm=rx.exec(res);if(mm&&home&&away){const us=score(home)>=score(away)?"h":"a";gf=+(us==="h"?mm[1]:mm[2]);ga=+(us==="h"?mm[2]:mm[1])}
    /* Liga/Gruppe für die Tabelle: Link mit 4 Ids (Saison, Liga, Spielklasse, Gruppe) */
    let lg=null;cells.forEach(c=>{const l=c&&c.link;if(!lg&&l&&Array.isArray(l.ids)&&l.ids.length===4)lg={season:l.ids[0],league:l.ids[1],game_class:l.ids[2],group:l.ids[3]}});
    out.push({id,d,s,place:(T[ip]||"").trim(),home,away,opp,team:team.name,league:iL>=0?T[iL]:"",res,gf,ga,lg})});return out}
let suBusy=false;
async function suSync(force){const st=load();const su=st.su;if(!su||!(su.teams||[]).length||suBusy)return;if(!force&&su.t&&Date.now()-su.t<6*36e5)return;suBusy=true;
  try{const all=[];for(const tm of su.teams)all.push(...await suTeamGames(tm));
    const uniq=new Map();all.forEach(g=>uniq.set(g.team+"|"+g.id,g));all.length=0;all.push(...uniq.values());
    const from=dk(addDays(new Date(),-14));const st2=load();st2.su=Object.assign({},st2.su,{t:Date.now(),err:null,games:all.filter(g=>g.d>=from).sort((a,b)=>(a.d+a.s).localeCompare(b.d+b.s)).slice(0,60)});save(st2);
    document.dispatchEvent(new CustomEvent("czw-team"))}
  catch(e){const st2=load();if(st2.su){st2.su.err=String(e&&e.message||e);st2.su.t=Date.now()-5*36e5;save(st2,true)}}finally{suBusy=false}}
/* Alle Spiele einer Mannschaft in dieser Saison (mit Blättern vor/zurück); auch für die Planung der Coaches */
async function suTeamGames(tm){const all=[];const base=`games?mode=team&team_id=${encodeURIComponent(tm.id)}&season=${suSeason()}`;const j=await suGet(base);all.push(...suParseGames(j,tm));
  for(const dir of ["prev","next"]){let cur=j,seen=new Set();for(let i=0;i<12;i++){const ctx=cur&&cur.data&&cur.data.slider&&cur.data.slider[dir]&&cur.data.slider[dir].set_in_context;if(!ctx)break;
    const q=Object.entries(ctx).map(([k,v])=>encodeURIComponent(k)+"="+encodeURIComponent(v)).join("&");if(seen.has(q))break;seen.add(q);cur=await suGet(base+"&"+q);all.push(...suParseGames(cur,tm))}}
  const u=new Map();all.forEach(g=>u.set(g.id,g));return [...u.values()].sort((a,b)=>(a.d+a.s).localeCompare(b.d+b.s))}
function suGames(){return ((load().su||{}).games)||[]}
/* Auswahl: Verein suchen, Mannschaften ankreuzen */
/* opts.onPick(teams): nur auswählen, nichts beim Spieler speichern (Planung: Mannschaft eines Teams verbinden); opts.cur = schon gewählt */
function openSuSetup(onDone,opts){opts=opts||{};const st=load();const cur=opts.onPick?(opts.cur||[]):((st.su&&st.su.teams)||[]);let clubs=null,club=null,teams=[];const sel=new Map(cur.map(t=>[String(t.id),t]));
  open(`<h2 id="czwTitle">${opts.onPick?"Mannschaft bei swissunihockey.ch":"Meine Mannschaften"}</h2><p class="czw-hint">${opts.onPick?"Wähle den Verein und die Mannschaft. Ihre Spiele (Anpfiff, Halle, Gegner) werden dann als Spiele in die Planung übernommen.":"Wähle deinen Verein und die Mannschaften, in denen du spielst. Die Spiele (Anpfiff, Halle, Gegner) kommen dann automatisch von swissunihockey.ch."}</p>
    ${cur.length?`<p class="czw-hint">Gewählt: <b>${cur.map(t=>esc(t.club+" – "+t.name)).join(", ")}</b></p>`:""}
    <label class="czw-note">Verein suchen<input type="search" data-su="q" placeholder="z. B. Davos" autocomplete="off"></label>
    <div class="czw-su" data-su="list"><p class="czw-hint">Vereine werden geladen …</p></div>
    <p class="czw-err" role="alert" hidden></p>
    <div class="czw-acts"><button type="button" class="czw-primary" data-su="save">Speichern</button>${cur.length?`<button type="button" class="czw-sec" data-su="clear">Alle entfernen</button>`:""}</div>`,m=>{
    const L=m.querySelector('[data-su=list]'),q=m.querySelector('[data-su=q]'),err=m.querySelector(".czw-err");
    const fail=e=>{err.textContent="swissunihockey.ch ist gerade nicht erreichbar ("+(e&&e.message||e)+"). Später nochmals versuchen.";err.hidden=false};
    const drawClubs=()=>{if(!clubs)return;const f=suNorm(q.value);const hits=clubs.filter(c=>!f||suNorm(c.name).includes(f)).slice(0,30);
      L.innerHTML=hits.length?`<ul>${hits.map(c=>`<li><button type="button" class="czw-link" data-club="${esc(c.id)}">${esc(c.name)}</button></li>`).join("")}</ul>`:`<p class="czw-hint">Kein Verein gefunden.</p>`};
    const drawTeams=()=>{L.innerHTML=`<p><button type="button" class="czw-link" data-su="back">← anderer Verein</button></p><p class="czw-hint"><b>${esc(club.name)}</b></p>${teams.length?`<div class="czw-ch czw-multi">${teams.map(t=>`<button type="button" aria-pressed="${sel.has(String(t.id))}" data-team="${esc(t.id)}">${esc(t.name)}</button>`).join("")}</div>`:`<p class="czw-hint">Keine Mannschaften gefunden.</p>`}`};
    L.addEventListener("click",async e=>{const c=e.target.closest("[data-club]"),t=e.target.closest("[data-team]"),b=e.target.closest("[data-su=back]");
      if(b){club=null;drawClubs();return}
      if(c){club=clubs.find(x=>String(x.id)===c.dataset.club);L.innerHTML=`<p class="czw-hint">Mannschaften werden geladen …</p>`;
        try{teams=suEntries(await suGet(`teams?mode=by_club&club_id=${encodeURIComponent(club.id)}&season=${suSeason()}`),"team_id");drawTeams()}catch(x){fail(x);drawClubs()}return}
      if(t){const id=String(t.dataset.team),tm=teams.find(x=>String(x.id)===id);if(sel.has(id))sel.delete(id);else sel.set(id,{id:tm.id,name:tm.name,club:club.name,clubId:club.id});t.setAttribute("aria-pressed",String(sel.has(id)))}});
    q.addEventListener("input",()=>{if(!club)drawClubs()});
    let cached=null;try{cached=JSON.parse(localStorage.getItem("cz-su-clubs")||"null")}catch(e){}
    if(cached&&cached.s===suSeason()&&Date.now()-cached.t<7*864e5){clubs=cached.list;drawClubs()}
    else suGet(`clubs?season=${suSeason()}`).then(j=>{clubs=suEntries(j,"club_id").sort((a,b)=>a.name.localeCompare(b.name,"de"));try{localStorage.setItem("cz-su-clubs",JSON.stringify({t:Date.now(),s:suSeason(),list:clubs}))}catch(e){}drawClubs()}).catch(e=>{L.innerHTML="";fail(e)});
    const fin=teamsArr=>{if(opts.onPick){close();opts.onPick(teamsArr);return}const st2=load();st2.su=Object.assign({},st2.su||{},{cfg:Date.now(),t:0,teams:teamsArr,games:teamsArr.length?((st2.su||{}).games||[]).filter(g=>teamsArr.some(x=>x.name===g.team)):[]});save(st2);close();
      flash(null,teamsArr.length?"Mannschaften gespeichert ✓":"Mannschaften entfernt");suSync(true).then(()=>onDone&&onDone());onDone&&onDone()};
    m.querySelector('[data-su=save]').addEventListener("click",()=>fin([...sel.values()]));
    const cl=m.querySelector('[data-su=clear]');if(cl)cl.addEventListener("click",()=>fin([]))})}
function attach(client,user){SB=client||null;UID=user&&user.id||null;if(SB&&UID){pull();teamSync();nPull();if(!attach._v){attach._v=1;document.addEventListener("visibilitychange",()=>{if(!document.hidden){pull();teamSync()}})}}}

/* ---------- Skalen ---------- */
const LIK={
  sq:["Wie gut hast du geschlafen?",["sehr schlecht – kaum geschlafen, oft wach","schlecht","okay","gut","sehr gut – durchgeschlafen, erholt"]],
  en:["Wie viel Energie hast du?",["total erschöpft","müde","normal","frisch","voller Energie"]],
  so:["Muskelkater?",["sehr stark – Bewegen fällt schwer","stark","spürbar","leicht","keiner"]],
  mo:["Wie fühlst du dich (Stimmung, Stress)?",["sehr gestresst oder schlecht gelaunt","eher gestresst","normal","gut","entspannt, super Laune"]]};
const LIKSHORT={sq:"Schlafqualität",en:"Energie",so:"Muskelkater",mo:"Stimmung"};
/* Mental: 1× pro Woche im Morgen-Check (wenn in den letzten 6 Tagen nicht beantwortet). 5 = stimmt völlig */
const AGREE=["stimmt gar nicht","stimmt eher nicht","teils, teils","stimmt eher","stimmt völlig"];
const MENT=[["conf","Ich fühle mich selbstbewusst.","Selbstvertrauen"],["flow","Es läuft mir gut im Unihockey.","Läuft im Unihockey"],["school","Es läuft mir gut in der Schule / Lehre.","Läuft in Schule/Lehre"],["team","Ich fühle mich wohl im Team.","Wohl im Team"],["role","Ich bin zufrieden mit meiner Rolle im Team.","Zufrieden mit Rolle"]];
MENT.forEach(([k,q,sh])=>{LIK["m_"+k]=[q,AGREE];LIKSHORT["m_"+k]=sh});
function mentalDue(st,today){const t=parseDk(today);return !Object.entries(st.days).some(([d,x])=>x&&x.ment&&d!==today&&(t-parseDk(d))/864e5<6)}
const PAIN=[
  ["Keine Schmerzen, alles normal","Normal trainieren"],
  ["Ich spüre etwas (leichtes Ziehen oder Spannen), es verschwindet beim Aufwärmen","Normal trainieren"],
  ["Leichte Schmerzen nur bei voller Belastung (Sprints, Sprünge, Schüsse), danach sofort weg","Normal trainieren, beobachten"],
  ["Leichte Schmerzen bei Belastung, die auch nach dem Training noch kurz da sind","Trainieren ok, Coach informieren"],
  ["Deutliche Schmerzen bei Belastung, ich muss aufpassen und mich zurückhalten","Angepasst trainieren, Coach entscheidet"],
  ["Schmerzen schon bei normalem Training (Laufen, Passen), ich kann nicht voll mitmachen","Nur eingeschränkt, Ersatzübungen"],
  ["Schmerzen beim Gehen oder Treppensteigen","Kein Unihockey, Physio empfohlen"],
  ["Schmerzen auch in Ruhe, beim Sitzen oder Stillhalten","Kein Training für diese Stelle, zum Physio oder Arzt"],
  ["Starke Schmerzen, auch nachts oder sie wecken mich auf","Zum Arzt"],
  ["Sehr starke Schmerzen, ich kann den Körperteil kaum bewegen oder belasten","Sofort zum Arzt"],
  ["Unerträgliche Schmerzen","Notfall, Tel. 144"]];
const painZone=s=>s<=2?"g":s<=4?"y":s<=6?"o":"r";
const RPE=["Ruhe","sehr leicht","leicht","mässig","etwas streng","streng","streng","sehr streng","sehr streng","extrem","Maximum"];
/* Inhalt eines Trainings (Spieler tippt an, Coach sieht, was die Woche schon trainiert wurde) */
const TAGS=[["technik","Technik"],["pass","Pass"],["abschluss","Abschluss"],["spielform","Spielform"],["taktik","Taktik"],["kondi","Kondition / Ausdauer"],["speed","Schnelligkeit"],["kraft","Kraft"],["plyo","Sprung / Plyo"],["goalie","Goalie"],["regen","Regeneration"],["match","Match"]];
const TAGN=Object.fromEntries(TAGS);
function tagsHTML(sel){sel=sel||[];return `<fieldset class="czw-q czw-tags"><legend>Was habt ihr gemacht? <span class="czw-opt">(optional)</span></legend><div class="czw-ch czw-multi">${TAGS.map(([k,n])=>`<button type="button" aria-pressed="${sel.includes(k)}" data-tag="${k}">${esc(n)}</button>`).join("")}</div></fieldset>`}
const tagsOf=root=>[...root.querySelectorAll("[data-tag][aria-pressed=true]")].map(b=>b.dataset.tag);
const rpeZone=s=>s<=2?"g":s<=4?"y":s<=6?"o":"r";
const REG=[["kopf","Kopf",0],["nacken","Nacken",0],["schulter","Schulter",1],["oberarm","Oberarm",1],["ellbogen","Ellbogen",1],["unterarm","Unterarm / Handgelenk",1],["hand","Hand / Finger",1],
  ["brust","Brust / Rippen",0],["bauch","Bauch",0],["oberer_ruecken","Oberer Rücken",0],["unterer_ruecken","Unterer Rücken",0],["huefte","Hüfte / Leiste",1],["gesaess","Gesäss",1],
  ["oberschenkel_v","Oberschenkel vorne",1],["oberschenkel_h","Oberschenkel hinten",1],["knie","Knie",1],["schienbein","Schienbein",1],["wade","Wade / Achillessehne",1],["sprunggelenk","Sprunggelenk",1],["fuss","Fuss / Zehen",1]];
const REGN=Object.fromEntries(REG.map(r=>[r[0],r[1]]));const SIDED=Object.fromEntries(REG.map(r=>[r[0],!!r[2]]));
const SIDEN={l:"links",r:"rechts",b:"beidseitig"};
const SORE=[["oberschenkel_v","Oberschenkel vorne"],["oberschenkel_h","Oberschenkel hinten"],["gesaess","Gesäss"],["wade","Waden"],["unterer_ruecken","Rücken"],["schulter","Schultern"],["brust","Brust"],["oberarm","Arme"],["bauch","Bauch"]];
function compLabel(c){return REGN[c.reg]+(SIDED[c.reg]&&c.side?" "+SIDEN[c.side]:"")}
function lastScore(c){const h=c.hist||[];return h.length?h[h.length-1].s:null}
function openComps(st){return (st||load()).comp.filter(c=>!c.closed)}
function daysSince(d){return Math.round((parseDk(dk(new Date()))-parseDk(d))/864e5)}
function advice(s,f){f=f||{};const out=[];
  if(f.head)out.push(["r","Schlag auf den Kopf: Training sofort stoppen und von einem Arzt abklären lassen. Auch wenn es dir gut geht."]);
  if(s===10)out.push(["r","Notfall: Ruf 144 an oder lass dich sofort in den Notfall bringen."]);
  else if(s>=8)out.push(["r","Geh heute noch zum Arzt."]);
  else if(s>=6)out.push(["o","Kein Unihockey mit dieser Stelle. Lass es von einem Physio oder Arzt anschauen."]);
  else if(s===5)out.push(["o","Nur eingeschränkt trainieren und mit deinem Coach Ersatzübungen absprechen."]);
  else if(s>=3)out.push(["y","Trainieren ist ok. Sag es deinem Coach. Ist es morgen schlechter: Pause und zum Physio."]);
  if((f.sw||f.numb)&&s<8)out.push(["o","Schwellung, Fehlstellung, Taubheit oder ein Gelenk, das nachgibt: Lass das von einem Arzt oder Physio anschauen."]);
  return out}
const adviceHTML=a=>a.map(([z,t])=>`<p class="czw-adv czw-${z}">${esc(t)}</p>`).join("");

/* ---------- Trainings, die eine Bewertung (RPE) brauchen ---------- */
function workoutState(){return read(WO_KEY)||{}}
function setsOf(x){return (x.items||[]).reduce((a,y)=>a+(y.log||[]).length,0)}
function gymMin(x){return Math.min(120,Math.max(20,Math.round((setsOf(x)*2.5+10)/5)*5))}
/* alle Trainings eines Tages: aus dem Plan (Trainings, Spiele, Gym) und abgeschlossene Workouts */
function sessionsFor(day){const d=typeof day==="string"?parseDk(day):day,key=dk(d);const out=[];
  const team=teamOn(key).filter(x=>!x.off&&!x.abs&&x.call!=="no"&&x.call!=="pik");
  team.forEach(x=>{const a=toMin(x.s),b=toMin(x.e);const end=new Date(d);end.setHours(0,(b!=null?b:(a!=null?a+90:20*60)),0,0);
    out.push({key:x.key,d:key,n:x.n+(x.team?" ("+x.team+")":""),min:a!=null&&b!=null&&b>a?b-a:90,src:x.kind==="spiel"?"spiel":"team",end:+end})});
  if(!team.some(x=>x.kind==="spiel"))suGames().filter(g=>g.d===key).forEach(g=>{const a=toMin(g.s);const end=new Date(d);end.setHours(0,(a!=null?a+90:20*60),0,0);
    team.push({s:g.s});out.push({key:"su:"+g.id,d:key,n:"Spiel"+(g.opp?" gegen "+g.opp:""),min:60,src:"spiel",end:+end})});
  const nearTeam=a=>a!=null&&team.some(x=>{const t=toMin(x.s);return t!=null&&Math.abs(t-a)<=45});
  const hist=(workoutState().hist||[]).filter(x=>dk(new Date(x.d))===key);
  hist.forEach(x=>out.push({key:"g:"+x.d,d:key,n:x.t||"Gym",min:gymMin(x),src:"gym",end:x.d}));
  const pl=read(PLAN_KEY);const day0=pl&&pl.plan&&pl.plan[WD[d.getDay()]];
  ((day0&&day0.ses)||[]).forEach(s=>{if(s.g&&hist.length)return;const a=toMin(s.s),b=toMin(s.e);if(a==null||(!s.g&&nearTeam(a)))return;
    const min=b!=null&&b>a?b-a:60;const end=new Date(d);end.setHours(0,(b!=null?b:a+60),0,0);
    out.push({key:"p:"+key+":"+s.s+":"+(s.n||""),d:key,n:s.n||"Training",min,src:s.g?"gym":"plan",end:+end})});
  return out}
function unrated(day,st){st=st||load();return sessionsFor(day).filter(s=>!st.rpe[s.key])}
function loads(st){st=st||load();return Object.entries(st.rpe).filter(([,r])=>r&&r.rpe!=null&&!r.skip).map(([k,r])=>({key:k,d:r.d,n:r.n,src:r.src,min:+r.min||0,rpe:+r.rpe,load:(+r.min||0)*(+r.rpe),tags:r.tags||[]}))}

/* ---------- Bausteine ---------- */
function likHTML(k,v){const [q,L]=LIK[k];return `<fieldset class="czw-q" data-lik="${k}"><legend>${esc(q)}</legend>
  <div class="czw-lik" role="radiogroup">${L.map((t,i)=>`<button type="button" class="czw-l czw-l${i+1}" role="radio" aria-checked="${v===i+1}" data-v="${i+1}" aria-label="${i+1}: ${esc(t)}">${i+1}</button>`).join("")}</div>
  <div class="czw-ltxt" aria-hidden="true">${v?esc(L[v-1]):"&nbsp;"}</div></fieldset>`}
function choiceHTML(name,opts,v,label){return `<fieldset class="czw-q" data-choice="${name}"><legend>${esc(label)}</legend><div class="czw-ch" role="radiogroup">${opts.map(([k,t])=>`<button type="button" role="radio" aria-checked="${v===k}" data-v="${k}">${esc(t)}</button>`).join("")}</div></fieldset>`}
function rangeHTML(kind,id,v,label){const set=v!=null&&v!=="";const L=kind==="pain"?PAIN:RPE.map(x=>[x,""]);
  return `<div class="czw-range-wrap" data-kind="${kind}"><label for="${id}" class="czw-rl">${esc(label)}</label>
   <div class="czw-rrow"><input type="range" min="0" max="10" step="1" id="${id}" class="czw-range" value="${set?v:5}" ${set?"":'data-unset="1"'} aria-valuetext="${set?esc(v+": "+L[v][0]):"Bitte wählen"}"><output class="czw-rv czw-${set?(kind==="pain"?painZone(+v):rpeZone(+v)):"n"}">${set?v:"–"}</output></div>
   <div class="czw-rtxt">${set?`<b>${esc(L[v][0])}</b>${L[v][1]?`<span>${esc(L[v][1])}</span>`:""}`:"Bitte ziehen oder tippen, um zu wählen"}</div></div>`}
function rangeVal(root,id){const r=root.querySelector("#"+id);return !r||r.dataset.unset?null:+r.value}
/* Körperfigur zum Antippen */
const FIG=`<ellipse cx="60" cy="20" rx="11" ry="13"/><rect x="54" y="30" width="12" height="12" rx="3"/><path d="M40 44 Q60 38 80 44 L88 52 Q90 70 84 80 L80 112 Q82 118 78 122 L42 122 Q38 118 40 112 L36 80 Q30 70 32 52 Z"/><path d="M30 50 Q22 70 24 92 L21 118 Q24 126 29 120 L32 96 Q38 76 38 58 Z"/><path d="M90 50 Q98 70 96 92 L99 118 Q96 126 91 120 L88 96 Q82 76 82 58 Z"/><path d="M42 114 Q36 150 42 176 Q40 200 44 228 L52 232 L54 228 Q52 200 54 176 Q58 150 59 120 Z"/><path d="M78 114 Q84 150 78 176 Q80 200 76 228 L68 232 L66 228 Q68 200 66 176 Q62 150 61 120 Z"/>`;
/* [Region, x, y, rx, ry] – x<60 auf der Vorderansicht ist die RECHTE Körperseite des Spielers */
const SPOTS={front:[["kopf",60,18,9,10],["nacken",60,37,6,4],["schulter",37,50,6,6],["schulter",83,50,6,6],["brust",60,58,13,8],["oberarm",31,70,5,9],["oberarm",89,70,5,9],["ellbogen",28,88,4.5,4.5],["ellbogen",92,88,4.5,4.5],
   ["unterarm",25,104,4,8],["unterarm",95,104,4,8],["hand",24,121,4.5,5],["hand",96,121,4.5,5],["bauch",60,92,12,13],["huefte",48,115,6,5],["huefte",72,115,6,5],["oberschenkel_v",48,144,7,17],["oberschenkel_v",72,144,7,17],
   ["knie",48,173,5.5,5.5],["knie",72,173,5.5,5.5],["schienbein",47,199,4,13],["schienbein",73,199,4,13],["sprunggelenk",48,223,4.5,3.5],["sprunggelenk",72,223,4.5,3.5],["fuss",50,231,5,3],["fuss",70,231,5,3]],
 back:[["kopf",60,18,9,10],["nacken",60,37,6,4],["schulter",37,50,6,6],["schulter",83,50,6,6],["oberer_ruecken",60,64,15,12],["oberarm",31,70,5,9],["oberarm",89,70,5,9],["ellbogen",28,88,4.5,4.5],["ellbogen",92,88,4.5,4.5],
   ["unterarm",25,104,4,8],["unterarm",95,104,4,8],["hand",24,121,4.5,5],["hand",96,121,4.5,5],["unterer_ruecken",60,101,11,9],["gesaess",50,124,8,8],["gesaess",70,124,8,8],["oberschenkel_h",48,152,7,15],["oberschenkel_h",72,152,7,15],
   ["knie",48,175,5,4.5],["knie",72,175,5,4.5],["wade",47,196,5,12],["wade",73,196,5,12],["sprunggelenk",48,223,4.5,3.5],["sprunggelenk",72,223,4.5,3.5],["fuss",50,231,5,3],["fuss",70,231,5,3]]};
function spotSide(view,reg,x){if(!SIDED[reg])return "";const left=x<60;return view==="front"?(left?"r":"l"):(left?"l":"r")}
function bodyHTML(reg,side){const one=(view,lab)=>`<figure class="czw-fig"><svg viewBox="16 4 88 234" aria-hidden="true"><g class="czw-base">${FIG}</g>${SPOTS[view].map(([r,x,y,rx,ry])=>{const sd=spotSide(view,r,x);
    return `<ellipse class="czw-spot${r===reg&&(sd===side||!sd||side==="b")?" on":""}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" data-reg="${r}" data-side="${sd}"><title>${esc(REGN[r]+(sd?" "+SIDEN[sd]:""))}</title></ellipse>`}).join("")}</svg><figcaption>${lab}</figcaption></figure>`;
  return `<div class="czw-body">${one("front","Vorne")}${one("back","Hinten")}</div>
   <div class="czw-regrow"><label class="czw-sel">Stelle<select data-f="reg"><option value="">– bitte wählen –</option>${REG.map(([k,n])=>`<option value="${k}"${k===reg?" selected":""}>${esc(n)}</option>`).join("")}</select></label>
   <div class="czw-ch czw-side" role="radiogroup" aria-label="Seite" ${reg&&SIDED[reg]?"":"hidden"}>${["l","r","b"].map(s=>`<button type="button" role="radio" aria-checked="${side===s}" data-side="${s}">${SIDEN[s]}</button>`).join("")}</div></div>`}

/* ---------- Dialog ---------- */
let modal=null,lastFocus=null;
function ensureModal(){if(modal)return modal;modal=document.createElement("div");modal.className="czw-modal";modal.hidden=true;
  modal.innerHTML=`<div class="czw-box" role="dialog" aria-modal="true" aria-labelledby="czwTitle"><button type="button" class="czw-x" data-czw-close aria-label="Schliessen">×</button><div class="czw-body-wrap"></div></div>`;
  document.body.appendChild(modal);
  modal.addEventListener("click",e=>{if(e.target===modal||e.target.closest("[data-czw-close]"))close()});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&modal&&!modal.hidden){e.stopPropagation();close()}},true);
  return modal}
function open(html,bind){const m=ensureModal();lastFocus=document.activeElement;m.querySelector(".czw-body-wrap").innerHTML=html;m.hidden=false;document.documentElement.classList.add("czw-lock");
  wire(m);bind&&bind(m);const h=m.querySelector("h2");if(h){h.tabIndex=-1;h.focus()}}
function close(){if(!modal)return;modal.hidden=true;document.documentElement.classList.remove("czw-lock");if(lastFocus&&lastFocus.focus)try{lastFocus.focus()}catch(e){}}
function flash(m,t){let f=document.getElementById("czwFlash");if(!f){f=document.createElement("div");f.id="czwFlash";f.className="czw-flash";f.setAttribute("role","status");document.body.appendChild(f)}f.textContent=t;f.classList.add("on");clearTimeout(f._t);f._t=setTimeout(()=>f.classList.remove("on"),2600)}
/* gemeinsames Verhalten: Skalen-Knöpfe, Auswahl, Regler, Körperfigur */
function wire(root){
  root.addEventListener("click",e=>{const t=e.target.closest("button[data-tag]");if(t&&root.contains(t)&&!e._czwTag){e._czwTag=1;t.setAttribute("aria-pressed",String(t.getAttribute("aria-pressed")!=="true"));root.dispatchEvent(new CustomEvent("czw-tag",{detail:{el:t}}))}});
  root.addEventListener("click",e=>{const b=e.target.closest("button[role=radio]");if(!b||!root.contains(b))return;const grp=b.parentElement;
    grp.querySelectorAll("button[role=radio]").forEach(x=>x.setAttribute("aria-checked",String(x===b)));
    const lk=b.closest("[data-lik]");if(lk){const k=lk.dataset.lik;lk.querySelector(".czw-ltxt").textContent=LIK[k][1][+b.dataset.v-1]}
    root.dispatchEvent(new CustomEvent("czw-pick",{detail:{el:b}}))});
  root.addEventListener("input",e=>{const r=e.target.closest(".czw-range");if(!r)return;delete r.dataset.unset;const w=r.closest(".czw-range-wrap"),kind=w.dataset.kind,v=+r.value;
    const L=kind==="pain"?PAIN:RPE.map(x=>[x,""]);const o=w.querySelector("output");o.textContent=v;o.className="czw-rv czw-"+(kind==="pain"?painZone(v):rpeZone(v));
    w.querySelector(".czw-rtxt").innerHTML=`<b>${esc(L[v][0])}</b>${L[v][1]?`<span>${esc(L[v][1])}</span>`:""}`;r.setAttribute("aria-valuetext",v+": "+L[v][0]);
    root.dispatchEvent(new CustomEvent("czw-range",{detail:{el:r}}))});
  /* Tippen ohne Ziehen setzt den Wert ebenfalls */
  root.addEventListener("pointerup",e=>{const r=e.target.closest(".czw-range");if(r&&r.dataset.unset)r.dispatchEvent(new Event("input",{bubbles:true}))})}
const pick=(root,sel)=>{const b=root.querySelector(sel+" button[aria-checked=true]");return b?b.dataset.v:null};

/* ---------- Morgen-Check ---------- */
function openCheck(opts){opts=opts||{};const st=load();const today=dk(new Date());const d0=st.days[today]||{};
  const y=addDays(new Date(),-1);const sl=opts.sleep||{};const bed=d0.bed||sl.bed||"",wake=d0.wake||sl.wake||"";
  const ses=sessionsFor(y).filter(s=>!st.rpe[s.key]||(d0.rated||[]).includes(s.key));
  const comps=openComps(st);const showMent=!!d0.ment||mentalDue(st,today);
  const html=`<h2 id="czwTitle">Morgen-Check</h2><p class="czw-hint">Wie geht's dir heute? Dauert etwa 30 Sekunden.</p>
   <fieldset class="czw-q"><legend>Schlaf letzte Nacht</legend><div class="czw-sleep"><label>Ins Bett<input type="time" data-f="bed" value="${esc(bed)}"></label><label>Aufgestanden<input type="time" data-f="wake" value="${esc(wake)}"></label><output class="czw-sdur" data-f="sdur"></output></div></fieldset>
   ${likHTML("sq",d0.sq)}${likHTML("en",d0.en)}${likHTML("so",d0.so)}
   <fieldset class="czw-q czw-sore" ${d0.so&&d0.so<=3?"":"hidden"}><legend>Wo hast du Muskelkater? <span class="czw-opt">(optional)</span></legend><div class="czw-ch czw-multi">${SORE.map(([k,n])=>`<button type="button" aria-pressed="${(d0.soWhere||[]).includes(k)}" data-sore="${k}">${esc(n)}</button>`).join("")}</div></fieldset>
   ${likHTML("mo",d0.mo)}
   ${showMent?`<h3 class="czw-h3">Mental <span class="czw-opt">(1× pro Woche)</span></h3><p class="czw-hint">Wie sehr stimmt das für dich in den letzten Tagen? 1 = stimmt gar nicht, 5 = stimmt völlig.</p>${MENT.map(([k])=>likHTML("m_"+k,(d0.ment||{})[k])).join("")}`:""}
   ${choiceHTML("ill",[["nein","Nein"],["leicht","Leicht (Schnupfen, Halsweh)"],["krank","Krank (Fieber, Grippe, Magen-Darm)"]],d0.ill,"Bist du krank?")}
   <p class="czw-adv czw-o" data-illhint ${d0.ill==="krank"?"":"hidden"}>Wenn du krank bist: heute kein Training. Sag deinem Coach Bescheid und erhol dich gut.</p>
   ${comps.map(c=>{const h=(c.hist||[]).find(x=>x.d===today);return `<fieldset class="czw-q czw-fu" data-comp="${c.id}"><legend>${esc(compLabel(c))}: wie ist es heute?</legend>
     ${choiceHTML("tr-"+c.id,[["besser","besser"],["gleich","gleich"],["schlechter","schlechter"],["weg","weg ✓"]],h&&h.tr,"Verlauf").replace('<legend>Verlauf</legend>','<legend class="czw-sr">Verlauf</legend>')}
     <div data-fupain ${h&&h.tr==="weg"?"hidden":""}>${rangeHTML("pain","czwp-"+c.id,h&&h.tr!=="weg"?h.s:null,"Wie stark ist es heute?")}</div></fieldset>`}).join("")}
   ${choiceHTML("pain",[["nein","Nein"],["ja","Ja"]],d0.pain,comps.length?"Hast du neue Schmerzen oder Beschwerden?":"Hast du irgendwo Schmerzen oder Beschwerden?")}
   <p class="czw-hint" data-painhint ${d0.pain==="ja"?"":"hidden"}>Nach dem Speichern meldest du die Beschwerde: Stelle antippen und Stärke wählen.</p>
   ${ses.length?`<h3 class="czw-h3">Wie streng war das Training gestern?</h3>${ses.map((s,i)=>{const r=st.rpe[s.key]||{};return `<fieldset class="czw-q czw-rpe" data-rpe="${esc(s.key)}"><legend>${esc(s.n)}</legend>
     ${rangeHTML("rpe","czwr"+i,r.skip?null:r.rpe,"Anstrengung 0–10")}<div class="czw-rpemeta"><label>Dauer<input type="number" min="5" max="400" step="5" inputmode="numeric" data-min value="${esc(r.min||s.min)}"> Min.</label>
     <label class="czw-chk"><input type="checkbox" data-skip ${r.skip?"checked":""}> nicht mitgemacht</label></div>${s.src==="gym"?"":tagsHTML(r.tags)}</fieldset>`}).join("")}`:""}
   <label class="czw-note">Bemerkung <span class="czw-opt">(optional)</span><textarea data-f="note" rows="2">${esc(d0.note||"")}</textarea></label>
   <p class="czw-err" role="alert" hidden></p>
   <button type="button" class="czw-primary" data-save>Speichern</button>`;
  open(html,m=>{
    const sdur=()=>{const a=toMin(m.querySelector('[data-f=bed]').value),b=toMin(m.querySelector('[data-f=wake]').value);const o=m.querySelector('[data-f=sdur]');
      if(a==null||b==null){o.textContent="";return null}let d=(b-a+1440)%1440;if(!d)d=1440;o.textContent="= "+fmtDur(d)+" Schlaf";o.className="czw-sdur czw-"+(d>=480?"g":d>=420?"y":"r");return d};sdur();
    m.querySelectorAll('[data-f=bed],[data-f=wake]').forEach(i=>i.addEventListener("input",sdur));
    m.addEventListener("czw-pick",e=>{const b=e.detail.el;const lk=b.closest("[data-lik]");
      if(lk&&lk.dataset.lik==="so")m.querySelector(".czw-sore").hidden=+b.dataset.v>3;
      const ch=b.closest("[data-choice]");if(!ch)return;const n=ch.dataset.choice;
      if(n==="ill")m.querySelector("[data-illhint]").hidden=b.dataset.v!=="krank";
      if(n==="pain")m.querySelector("[data-painhint]").hidden=b.dataset.v!=="ja";
      if(n.startsWith("tr-")){const fu=ch.closest("[data-comp]");fu.querySelector("[data-fupain]").hidden=b.dataset.v==="weg"}});
    m.querySelectorAll("[data-sore]").forEach(b=>b.addEventListener("click",()=>b.setAttribute("aria-pressed",String(b.getAttribute("aria-pressed")!=="true"))));
    m.querySelector("[data-save]").addEventListener("click",()=>{const err=m.querySelector(".czw-err");const miss=[];
      const v={};["sq","en","so","mo"].concat(showMent?MENT.map(x=>"m_"+x[0]):[]).forEach(k=>{v[k]=+pick(m,`[data-lik=${k}]`)||null;if(!v[k])miss.push(LIKSHORT[k])});
      v.ill=pick(m,"[data-choice=ill]");if(!v.ill)miss.push("Krank");v.pain=pick(m,"[data-choice=pain]");if(!v.pain)miss.push("Schmerzen");
      const fus=comps.map(c=>{const tr=pick(m,`[data-choice="tr-${c.id}"]`);const s=tr==="weg"?0:rangeVal(m,"czwp-"+c.id);if(!tr||(tr!=="weg"&&s==null))miss.push(compLabel(c));return {c,tr,s}});
      if(miss.length){err.textContent="Bitte noch ausfüllen: "+miss.join(", ");err.hidden=false;err.scrollIntoView({block:"nearest"});return}
      const st2=load();const dur=sdur();
      st2.days[today]=Object.assign({},st2.days[today],{t:Date.now(),bed:m.querySelector('[data-f=bed]').value,wake:m.querySelector('[data-f=wake]').value,sleepMin:dur,
        sq:v.sq,en:v.en,so:v.so,mo:v.mo,ment:showMent?Object.fromEntries(MENT.map(([k])=>[k,v["m_"+k]])):undefined,soWhere:v.so<=3?[...m.querySelectorAll('[data-sore][aria-pressed=true]')].map(b=>b.dataset.sore):[],ill:v.ill,pain:v.pain,
        note:m.querySelector('[data-f=note]').value.trim(),rated:[]});
      fus.forEach(({c,tr,s})=>{const cc=st2.comp.find(x=>x.id===c.id);if(!cc)return;cc.hist=(cc.hist||[]).filter(h=>h.d!==today);cc.hist.push({d:today,s,tr});if(tr==="weg")cc.closed=today});
      m.querySelectorAll("[data-rpe]").forEach(f=>{const k=f.dataset.rpe,s=ses.find(x=>x.key===k);const skip=f.querySelector("[data-skip]").checked;const r=rangeVal(f,f.querySelector(".czw-range").id);
        if(!skip&&r==null)return;st2.rpe[k]={d:s.d,n:s.n,src:s.src,min:+f.querySelector("[data-min]").value||s.min,rpe:skip?null:r,skip:skip||undefined,tags:skip?undefined:(tagsOf(f).length?tagsOf(f):undefined),t:Date.now()};st2.days[today].rated.push(k)});
      save(st2);close();flash(null,"Morgen-Check gespeichert ✓");opts.onDone&&opts.onDone();
      if(v.pain==="ja")setTimeout(()=>openComplaint(null,opts.onDone),150)})})}

/* ---------- Beschwerde melden / aktualisieren ---------- */
function openComplaint(id,onDone){const st=load();const c=id?st.comp.find(x=>x.id===id):null;const today=dk(new Date());
  let reg=c?c.reg:"",side=c?c.side:"";const last=c?lastScore(c):null;
  const html=`<h2 id="czwTitle">${c?esc(compLabel(c)):"Beschwerde melden"}</h2>
   ${c?`<p class="czw-hint">Gemeldet am ${esc(parseDk(c.d).toLocaleDateString("de-CH"))} · ${(c.hist||[]).length} Einträge</p>${histHTML(c)}`:`<p class="czw-hint">Am besten gleich beim ersten Mal melden. Tippe die Stelle an.</p>`}
   ${c?"":`<fieldset class="czw-q"><legend>Wo?</legend>${bodyHTML(reg,side)}</fieldset>`}
   ${c?"":choiceHTML("kind",[["schmerz","Schmerz / Beschwerde"],["verletzung","Verletzung (umgeknickt, Schlag, Sturz)"]],null,"Was ist es?")}
   ${c?"":choiceHTML("onset",[["ploetzlich","plötzlich"],["schleichend","schleichend, immer mehr"]],null,"Wie hat es angefangen?")}
   ${c?"":choiceHTML("act",[["training","Unihockey-Training"],["spiel","Spiel"],["gym","Gym"],["alltag","Schule / Alltag"],["unklar","weiss nicht"]],null,"Wobei?")}
   ${rangeHTML("pain","czwPain",null,c?"Wie stark ist es heute?":"Wie stark ist der Schmerz?")}
   <fieldset class="czw-q czw-flags"><legend>Ist eines davon so?</legend>
     ${[["sw","Schwellung, Bluterguss oder etwas sieht anders aus (Fehlstellung)"],["numb","Taubheit, Kribbeln oder das Gelenk gibt nach"],["head","Schlag auf den Kopf oder Kopfverletzung"]].map(([k,t])=>
       `<div class="czw-flag"><span>${esc(t)}</span>${choiceHTML("f-"+k,[["nein","Nein"],["ja","Ja"]],c&&c.flags?(c.flags[k]?"ja":"nein"):null,t).replace(/<legend>[\s\S]*?<\/legend>/,"")}</div>`).join("")}</fieldset>
   ${choiceHTML("effect",[["voll","kann voll trainieren"],["eingeschraenkt","eingeschränkt"],["nicht","kann nicht trainieren"]],c?c.effect:null,"Was kannst du?")}
   <label class="czw-note">Notiz <span class="czw-opt">(optional)</span><textarea data-f="note" rows="2">${esc(c?c.note||"":"")}</textarea></label>
   <div class="czw-advbox" aria-live="polite"></div>
   <p class="czw-err" role="alert" hidden></p>
   <div class="czw-acts"><button type="button" class="czw-primary" data-save>Speichern</button>${c?`<button type="button" class="czw-sec" data-done>Ist weg ✓</button>`:""}</div>`;
  open(html,m=>{
    const upd=()=>{const s=rangeVal(m,"czwPain");const f={sw:pick(m,'[data-choice="f-sw"]')==="ja",numb:pick(m,'[data-choice="f-numb"]')==="ja",head:pick(m,'[data-choice="f-head"]')==="ja"};
      m.querySelector(".czw-advbox").innerHTML=s==null&&!f.sw&&!f.numb&&!f.head?"":adviceHTML(advice(s==null?0:s,f))};
    m.addEventListener("czw-range",upd);m.addEventListener("czw-pick",upd);
    const body=m.querySelector(".czw-body");
    const setReg=(r,s)=>{reg=r;side=SIDED[r]?(s||side||""):"";const fs=body.closest("fieldset");fs.innerHTML=`<legend>Wo?</legend>`+bodyHTML(reg,side);bindBody()};
    const bindBody=()=>{const fs=m.querySelector(".czw-body");if(!fs)return;const wrap=fs.closest("fieldset");
      wrap.querySelectorAll(".czw-spot").forEach(sp=>sp.addEventListener("click",()=>setReg(sp.dataset.reg,sp.dataset.side)));
      wrap.querySelector("select[data-f=reg]").addEventListener("change",e=>setReg(e.target.value,""));
      wrap.querySelectorAll("[data-side]").forEach(b=>{if(b.tagName==="BUTTON")b.addEventListener("click",()=>{side=b.dataset.side;setReg(reg,side)})})};
    if(body)bindBody();
    const doSave=closed=>{const err=m.querySelector(".czw-err");const miss=[];const s=closed?0:rangeVal(m,"czwPain");
      if(!c&&!reg)miss.push("Stelle");if(!c&&reg&&SIDED[reg]&&!side)miss.push("Seite");
      const kind=c?c.kind:pick(m,"[data-choice=kind]"),onset=c?c.onset:pick(m,"[data-choice=onset]"),act=c?c.act:pick(m,"[data-choice=act]");
      if(!c&&!kind)miss.push("Was");if(!closed&&s==null)miss.push("Stärke");
      const f={};["sw","numb","head"].forEach(k=>{const v=pick(m,`[data-choice="f-${k}"]`);if(!closed&&!v)miss.push("Ja/Nein-Fragen");f[k]=v==="ja"});
      const eff=closed?"voll":pick(m,"[data-choice=effect]");if(!eff)miss.push("Was kannst du");
      if(miss.length){err.textContent="Bitte noch ausfüllen: "+[...new Set(miss)].join(", ");err.hidden=false;err.scrollIntoView({block:"nearest"});return}
      const st2=load();let cc=c?st2.comp.find(x=>x.id===c.id):null;
      if(!cc){cc={id:Math.random().toString(36).slice(2,9),t:Date.now(),d:today,reg,side,kind,onset,act,hist:[],closed:null};st2.comp.push(cc)}
      cc.flags=f;cc.effect=eff;cc.note=m.querySelector("[data-f=note]").value.trim();
      const prev=lastScore(cc);cc.hist=(cc.hist||[]).filter(h=>h.d!==today);cc.hist.push({d:today,s,tr:closed?"weg":prev==null?"neu":s<prev?"besser":s>prev?"schlechter":"gleich"});
      if(closed)cc.closed=today;save(st2);
      const a=advice(s,f);if(!closed&&a.length&&(s>=6||f.sw||f.numb||f.head)){m.querySelector(".czw-body-wrap").innerHTML=`<h2 id="czwTitle">Gespeichert ✓</h2>${adviceHTML(a)}<button type="button" class="czw-primary" data-czw-close>Verstanden</button>`;onDone&&onDone();return}
      close();flash(null,closed?"Beschwerde abgeschlossen ✓":"Beschwerde gespeichert ✓");onDone&&onDone()};
    m.querySelector("[data-save]").addEventListener("click",()=>doSave(false));const dn=m.querySelector("[data-done]");if(dn)dn.addEventListener("click",()=>doSave(true))})}
function histHTML(c){const h=c.hist||[];if(!h.length)return "";const W=300,H=70,P=6;const n=h.length;
  const X=i=>n<2?W/2:P+i*(W-2*P)/(n-1),Y=s=>H-P-s*(H-2*P)/10;
  return `<svg class="czw-hist" viewBox="0 0 ${W} ${H}" role="img" aria-label="Verlauf: ${h.map(x=>x.s).join(", ")}"><polyline points="${h.map((x,i)=>X(i)+","+Y(x.s)).join(" ")}"/>${h.map((x,i)=>`<circle class="czw-${painZone(x.s)}" cx="${X(i)}" cy="${Y(x.s)}" r="4"><title>${esc(parseDk(x.d).toLocaleDateString("de-CH"))}: ${x.s}/10</title></circle>`).join("")}</svg>`}

/* ---------- Trainingsbewertung einzeln (z. B. nach dem Workout oder heute im Plan) ---------- */
function rpeBlockHTML(s){if(!hasConsent())return `<div class="czw-rpeblock czw-needc" data-rpekey="${esc(s.key)}" data-n="${esc(s.n)}" data-d="${esc(s.d)}" data-src="${esc(s.src||"")}" data-min="${esc(s.min||60)}"><h3 class="czw-h3">Wie streng war das Training?</h3><p class="czw-hint">Für die Bewertung braucht es zuerst deine Einwilligung (Gesundheitsdaten).</p><button type="button" class="czw-link" data-cons>Einwilligung lesen</button></div>`;
  const st=load();const r=st.rpe[s.key]||{};const id="czwrb"+Math.random().toString(36).slice(2,7);
  return `<div class="czw-rpeblock" data-rpekey="${esc(s.key)}" data-n="${esc(s.n)}" data-d="${esc(s.d)}" data-src="${esc(s.src||"")}"><h3 class="czw-h3">Wie streng war das Training?</h3>
   ${rangeHTML("rpe",id,r.rpe,"Anstrengung 0–10")}<div class="czw-rpemeta"><label>Dauer<input type="number" min="5" max="400" step="5" inputmode="numeric" data-min value="${esc(r.min||s.min)}"> Min.</label><span class="czw-saved" aria-live="polite">${r.rpe!=null?"gespeichert ✓":""}</span></div>${s.src==="gym"?"":tagsHTML(r.tags)}</div>`}
function bindRpeBlock(root){root.querySelectorAll(".czw-rpeblock.czw-needc").forEach(b=>{if(b._w)return;b._w=1;b.querySelector("[data-cons]").addEventListener("click",()=>openConsent(()=>{
    const t=document.createElement("div");t.innerHTML=rpeBlockHTML({key:b.dataset.rpekey,n:b.dataset.n,d:b.dataset.d,src:b.dataset.src,min:+b.dataset.min});const nb=t.firstElementChild;b.replaceWith(nb);bindRpeBlock(nb.parentElement)}))});
  root.querySelectorAll(".czw-rpeblock:not(.czw-needc)").forEach(b=>{if(b._w)return;b._w=1;wire(b);
  const sv=()=>{const r=rangeVal(b,b.querySelector(".czw-range").id);if(r==null)return;const st=load();const tg=tagsOf(b);st.rpe[b.dataset.rpekey]={d:b.dataset.d,n:b.dataset.n,src:b.dataset.src,min:+b.querySelector("[data-min]").value||60,rpe:r,tags:tg.length?tg:undefined,t:Date.now()};save(st);b.querySelector(".czw-saved").textContent="gespeichert ✓"};
  b.addEventListener("change",sv);b.addEventListener("czw-tag",sv);b.addEventListener("czw-range",()=>{clearTimeout(b._t);b._t=setTimeout(sv,400)})})}
function openRpe(s,onDone){open(`<h2 id="czwTitle">${esc(s.n)}</h2>${rpeBlockHTML(s)}<button type="button" class="czw-primary" data-czw-close>Fertig</button>`,m=>{bindRpeBlock(m);m.querySelector("[data-czw-close].czw-primary").addEventListener("click",()=>onDone&&onDone())})}

/* ---------- Teamtermine eines Tages (Plan «Heute») ---------- */
function teamHTML(day){const su=load().su||{};const G=(su.games||[]).map(g=>({key:"su:"+g.id,d:g.d,s:g.s,e:"",n:g.opp?"gegen "+g.opp:(g.home+" – "+g.away),team:g.team,place:g.place,kind:"spiel",off:false,plan:[],su:1}));
  const all=teamList().concat(G.filter(g=>!teamList().some(x=>x.kind==="spiel"&&x.d===g.d)));const key=dk(day);
  const L=all.filter(x=>x.d===key).sort((a,b)=>(a.s||"").localeCompare(b.s||""));const nx=all.filter(x=>x.d>key&&!x.off).sort((a,b)=>(a.d+a.s).localeCompare(b.d+b.s)).slice(0,3);
  const foot=`<div class="czw-cardfoot"><button type="button" class="czw-link" data-czw="own-new">+ Eigenes Training</button> <button type="button" class="czw-link" data-czw="su">${(su.teams||[]).length?"Meine Mannschaften ("+su.teams.length+")":"+ Meine Mannschaften (Spiele von swissunihockey.ch)"}</button>${su.err?`<span class="czw-hint">Spiele konnten nicht geladen werden.</span>`:""}</div>`;
  /* Lehrgänge der letzten 14 und nächsten 21 Tage, die nicht schon oben stehen (Vorher-Check, Feedback, Feedback vom Coach) */
  const camps=all.filter(x=>x.kind==="lehrgang"&&x.sid&&!x.off&&!L.includes(x)&&!nx.includes(x));
  if(!L.length&&!nx.length&&!camps.length)return `<section class="czw-card czw-team" aria-label="Team"><div class="czw-eyebrow">Team</div>${foot}</section>`;const WDN=["So","Mo","Di","Mi","Do","Fr","Sa"];
  const row=(x,date)=>`<li class="czw-tm${x.off?" off":""}${x.kind==="spiel"?" game":""}"><span class="czw-tmt">${date?`<span>${esc(WDN[parseDk(x.d).getDay()])} ${esc(parseDk(x.d).getDate()+"."+(parseDk(x.d).getMonth()+1)+".")}</span> `:""}${esc(x.s)}${x.e?"–"+esc(x.e):""}</span>
    <span class="czw-tmn"><b>${esc(x.n)}</b>${x.kind==="spiel"?` <span class="czw-tag">Spiel</span>`:""}${x.call?` <span class="czw-tag call-${esc(x.call)}">${{auf:"aufgeboten ✓",pik:"Pikett",no:"nicht aufgeboten"}[x.call]||""}</span>`:""}${x.kind==="lehrgang"?` <span class="czw-tag camp">Lehrgang</span>`:""}${x.off?` <span class="czw-tag off">fällt aus</span>`:""}${x.own?` <span class="czw-tag">eigenes</span>`:""}${x.abs?` <span class="czw-tag off">abgemeldet · ${esc((ABSR.find(r=>r[0]===x.abs.r)||[,"anderes"])[1])}</span>`:""}<small>${esc(x.team)}${x.place?" · "+esc(x.place):""}</small>
    ${x.kind==="lehrgang"&&x.sid?campBtns(x):""}${x.kind==="spiel"&&x.prog&&x.prog.length?`<span class="czw-campb"><button type="button" class="czw-link" data-czw="camp-prog" data-key="${esc(x.key)}">Matchday-Plan</button></span>`:""}
    ${x.own?`<button type="button" class="czw-link" data-czw="own" data-id="${esc(x.own)}">bearbeiten</button>`:x.tid&&!x.off&&x.d>=dk(new Date())&&!x.su?(x.abs?`<button type="button" class="czw-link" data-czw="unabs" data-key="${esc(x.key)}">Abmeldung zurücknehmen</button>`:`<button type="button" class="czw-link" data-czw="abs" data-key="${esc(x.key)}">Abmelden</button>`):""}
    ${x.plan&&x.plan.length&&!date?`<small class="czw-tmp">${x.plan.map(esc).join(" · ")}</small>`:""}</span></li>`;
  return `<section class="czw-card czw-team" aria-label="Team"><div class="czw-eyebrow">Team</div>
    ${L.length?`<ul>${L.map(x=>row(x,false)).join("")}</ul>`:`<p class="czw-hint">Heute kein Teamtraining.</p>`}
    ${nx.length?`<div class="czw-eyebrow czw-next">Als Nächstes</div><ul>${nx.map(x=>row(x,true)).join("")}</ul>`:""}
    ${camps.length?`<div class="czw-eyebrow czw-next">Lehrgänge</div><ul>${camps.map(x=>row(x,true)).join("")}</ul>`:""}${foot}</section>`}

/* ---------- Karte für «Heute» ---------- */
function cardHTML(){const st=load();
  if(!hasConsent(st))return `<section class="czw-card" aria-label="Morgen-Check"><div class="czw-cardhead"><div><div class="czw-eyebrow">Morgen-Check</div><p class="czw-cardq">Schlaf, Befinden und Beschwerden festhalten. <span>Zuerst kurz die Einwilligung lesen.</span></p></div><button type="button" class="czw-primary czw-small" data-czw="consent">Starten</button></div></section>`;const today=dk(new Date());const d=st.days[today];const comps=openComps(st);
  const now=Date.now();const todo=unrated(new Date(),st).filter(s=>s.end<=now);
  const chip=(l,v,z)=>`<span class="czw-chip czw-${z}">${esc(l)} <b>${esc(v)}</b></span>`;const zl=v=>v>=4?"g":v===3?"y":"r";
  return `<section class="czw-card" aria-label="Morgen-Check">
   ${d?`<div class="czw-cardhead"><div><div class="czw-eyebrow">Morgen-Check ✓</div><div class="czw-chips">${d.sleepMin?chip("Schlaf",fmtDur(d.sleepMin),d.sleepMin>=480?"g":d.sleepMin>=420?"y":"r"):""}${chip("Energie",d.en+"/5",zl(d.en))}${chip("Muskelkater",d.so+"/5",zl(d.so))}${chip("Stimmung",d.mo+"/5",zl(d.mo))}${d.ill&&d.ill!=="nein"?chip("Krank",d.ill,d.ill==="krank"?"r":"y"):""}</div></div>
      <button type="button" class="czw-link" data-czw="check">Ändern</button></div>`
   :`<div class="czw-cardhead"><div><div class="czw-eyebrow">Morgen-Check</div><p class="czw-cardq">Wie geht's dir heute? <span>Dauert 30 Sekunden.</span></p></div><button type="button" class="czw-primary czw-small" data-czw="check">Starten</button></div>`}
   ${comps.length?`<ul class="czw-comps">${comps.map(c=>{const s=lastScore(c),n=daysSince(c.d);return `<li><button type="button" data-czw="comp" data-id="${c.id}"><span class="czw-dot czw-${painZone(s||0)}"></span><b>${esc(compLabel(c))}</b> <span>${s}/10 · ${n===0?"seit heute":n===1?"seit gestern":`seit ${n} Tagen`}</span>${n>=3&&s>=3?`<em>Physio empfohlen</em>`:""}</button></li>`}).join("")}</ul>`:""}
   ${todo.length?`<div class="czw-todo">${todo.map(s=>`<button type="button" class="czw-link" data-czw="rpe" data-key="${esc(s.key)}">Bewerten: ${esc(s.n)}</button>`).join("")}</div>`:""}
   <div class="czw-cardfoot"><button type="button" class="czw-link" data-czw="comp-new">+ Beschwerde melden</button><button type="button" class="czw-link" data-czw="notify">🔔 Erinnerungen</button>${opts0.statsHref===""?"":`<a class="czw-link" href="${opts0.statsHref||"stats/"}">Alle Stats →</a>`}</div></section>`}
const opts0={};
function bindCard(root,opts){Object.assign(opts0,opts||{});root.addEventListener("click",e=>{const b=e.target.closest("[data-czw]");if(!b)return;const re=opts0.onChange||(()=>{});
  const a=b.dataset.czw;if(a==="consent"){openConsent(re);return}if(a==="notify"){openNotify();return}if((a==="check"||a==="comp-new"||a==="comp"||a==="rpe")&&!hasConsent()){openConsent(re);return}
  if(a==="check")openCheck({sleep:opts0.sleep?opts0.sleep():null,onDone:re});else if(a==="comp")openComplaint(b.dataset.id,re);else if(a==="comp-new")openComplaint(null,re);else if(a==="su")openSuSetup(re);else if(a==="notify")openNotify();
  else if(a==="rpe"){const s=sessionsFor(new Date()).find(x=>x.key===b.dataset.key);if(s)openRpe(s,re)}})}

/* ---------- Zusammenfassung für den Coach (Ampel) ---------- */
function weekStart(d){const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x}
/* Belastung: letzte 7 Tage (inkl. heute) im Vergleich zum Wochenschnitt der 4 Wochen davor (Akut:Chronisch).
   So ist der Wert auch unter der Woche aussagekräftig (früher: Kalenderwoche bis heute → am Mittwoch immer tief). */
function loadRatio(st){const L=loads(st),t0=addDays(parseDk(dk(new Date())),1);const sum=(a,b)=>L.filter(x=>{const d=parseDk(x.d);return d>=a&&d<b}).reduce((s,x)=>s+x.load,0);
  const cur=sum(addDays(t0,-7),t0),prev=[1,2,3,4].map(i=>sum(addDays(t0,-7*(i+1)),addDays(t0,-7*i))),n=prev.filter(v=>v>0).length,avg=prev.reduce((a,b)=>a+b,0)/4;
  return {cur,avg,q:n>=2&&avg>0?cur/avg:null}}
/* z: g/y/o/r/n (keine Daten), why: Gründe in Stichworten, last: letzter Morgen-Check */
function status(st){st={days:(st&&st.days)||{},rpe:(st&&st.rpe)||{},comp:(st&&st.comp)||[]};const why={r:[],o:[],y:[]};const today=dk(new Date());
  const ds=Object.keys(st.days).sort();const lastK=ds[ds.length-1],last=lastK?st.days[lastK]:null;const ago=lastK?daysSince(lastK):null;
  const open=st.comp.filter(c=>!c.closed);
  open.forEach(c=>{const s=lastScore(c)||0,f=c.flags||{},l=compLabel(c)+" "+s+"/10";if(s>=6||f.sw||f.numb||f.head||c.effect==="nicht")why.r.push(l);else if(s>=3||c.effect==="eingeschraenkt")why.o.push(l);else why.y.push(l)});
  const rec=ds.filter(k=>daysSince(k)<=2).map(k=>st.days[k]);
  if(rec.some(d=>d.ill==="krank"))why.r.push("krank");else if(rec.some(d=>d.ill==="leicht"))why.y.push("leicht krank");
  const avg=k=>{const v=rec.map(d=>d[k]).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const sl=avg("sleepMin");if(sl!=null&&sl<420)why.o.push("wenig Schlaf ("+fmtDur(Math.round(sl))+")");
  [["en","sehr müde"],["mo","Stimmung tief"],["so","starker Muskelkater"]].forEach(([k,t])=>{const v=avg(k);if(v!=null&&v<=2)why.o.push(t)});
  const lm=ds.slice().reverse().map(k=>st.days[k]).find(d=>d&&d.ment);if(lm&&MENT.some(([k])=>lm.ment[k]!=null&&lm.ment[k]<=2))why.y.push("Mental: "+MENT.filter(([k])=>lm.ment[k]<=2).map(x=>x[2]).join(", "));
  const lr=loadRatio(st);if(lr.q!=null){if(lr.q>1.5)why.r.push("Belastung "+Math.round(lr.q*100)+" %");else if(lr.q>1.3)why.o.push("Belastung "+Math.round(lr.q*100)+" %")}
  if(ago==null&&!open.length)return {z:"n",why:["Noch kein Morgen-Check"],last:null,ago,lr};
  if(ago!=null&&ago>=3)why.y.push(ago+" Tage kein Check");
  const z=why.r.length?"r":why.o.length?"o":why.y.length?"y":"g";return {z,why:[...why.r,...why.o,...why.y],last,lastK,ago,lr,open}}
/* ---------- Benachrichtigungen (Push, SQL-Teil 19 + Edge Function cz-push) ----------
   Einstellungen wie bei Lymio: Check beim Öffnen (nur auf dem Gerät), Morgen-Erinnerung, nach Trainings bewerten, Wochen-Reflexion.
   Push braucht ein Konto. Auf dem iPhone nur, wenn die App auf dem Home-Bildschirm liegt (ab iOS 16.4). */
const NKEY="cz-notify-v1";
const NDEF={start:{on:true},morning:{on:true,time:"07:30"},act:{on:true},week:{on:true,day:0,time:"18:00"}};
const WDN=["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"];
const ROOT=(()=>{try{const s=(document.currentScript&&document.currentScript.src)||"";return s?s.replace(/shared\/wellness\.js.*$/,""):new URL("./",location.href).href}catch(e){return "./"}})();
function nPrefs(){const x=read(NKEY)||{};const p=JSON.parse(JSON.stringify(NDEF));["start","morning","act","week"].forEach(k=>Object.assign(p[k],(x.p||{})[k]||{}));return p}
function nSave(p){const x=read(NKEY)||{};x.p=p;x.t=Date.now();try{localStorage.setItem(NKEY,JSON.stringify(x))}catch(e){}}
const inWorkout=()=>location.href.startsWith(ROOT+"training/");
function pushSupport(){const ok="serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  const standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
  return {ok,ios,standalone,perm:"Notification" in window?Notification.permission:"default"}}
async function swReg(){if(!("serviceWorker" in navigator))return null;const scope=inWorkout()?ROOT+"training/":ROOT;
  let r=await navigator.serviceWorker.getRegistration(scope);if(!r)r=await navigator.serviceWorker.register(scope+"sw.js",{scope});
  return navigator.serviceWorker.ready.then(()=>r)}
function b64key(k){const p="=".repeat((4-k.length%4)%4);const b=atob((k+p).replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from(b,c=>c.charCodeAt(0))}
async function pushSub(){const r=await swReg();return r?r.pushManager.getSubscription():null}
async function pushOn(){if(!SB||!UID)throw new Error("Bitte zuerst anmelden.");
  const perm=await Notification.requestPermission();if(perm!=="granted")throw new Error("Benachrichtigungen sind nicht erlaubt. Du kannst sie in den Einstellungen des Geräts erlauben.");
  const r=await swReg();if(!r)throw new Error("Auf diesem Gerät nicht möglich.");
  const k=await SB.functions.invoke("cz-push",{body:{action:"key"}});if(k.error||!k.data||!k.data.key)throw new Error("Der Server für Benachrichtigungen ist noch nicht bereit.");
  let sub=await r.pushManager.getSubscription();if(!sub)sub=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64key(k.data.key)});
  const j=sub.toJSON();const x=await SB.rpc("cz_push_subscribe",{ep:j.endpoint,k:j.keys.p256dh,a:j.keys.auth,ap:inWorkout()?"workout":"plan",agent:navigator.userAgent});if(x.error)throw x.error;
  await nSync(nPrefs());return true}
async function pushOff(){const sub=await pushSub();if(!sub)return;const ep=sub.endpoint;try{await sub.unsubscribe()}catch(e){}if(SB&&UID)try{await SB.rpc("cz_push_unsubscribe",{ep})}catch(e){}}
async function nSync(p){if(!SB||!UID)return;try{await SB.from("push_prefs").upsert({user_id:UID,prefs:p,tz:Intl.DateTimeFormat().resolvedOptions().timeZone||"Europe/Zurich",updated_at:new Date().toISOString()})}catch(e){}}
async function nPull(){if(!SB||!UID)return;try{const r=await SB.from("push_prefs").select("prefs,updated_at").eq("user_id",UID).maybeSingle();const loc=read(NKEY)||{};
  if(r.data&&r.data.prefs&&(!loc.t||+new Date(r.data.updated_at)>loc.t)){const p=nPrefs();["start","morning","act","week"].forEach(k=>Object.assign(p[k],r.data.prefs[k]||{}));nSave(p)}}catch(e){}}
function togHTML(k,icon,t,sub,on,extra){return `<div class="czw-ntile"><label class="czw-nrow"><span class="czw-nic" aria-hidden="true">${icon}</span><span class="czw-ntxt"><b>${esc(t)}</b><span>${esc(sub)}</span></span>
  <input type="checkbox" class="czw-switch" data-n="${k}" ${on?"checked":""}></label>${extra||""}</div>`}
async function openNotify(){const p=nPrefs(),sup=pushSupport();let sub=null;try{sub=sup.ok?await pushSub():null}catch(e){}
  const pushed=!!sub&&sup.perm==="granted";
  const head=!UID?`<p class="czw-adv czw-y">Für Erinnerungen per Push musst du angemeldet sein.</p>`
    :!sup.ok&&sup.ios&&!sup.standalone?`<p class="czw-adv czw-y">Auf dem iPhone kommen Erinnerungen nur, wenn die App auf dem Home-Bildschirm liegt: in Safari <b>Teilen → Zum Home-Bildschirm</b>, dann die App von dort öffnen und hier einschalten (ab iOS 16.4).</p>`
    :!sup.ok?`<p class="czw-adv czw-y">Dieser Browser kann keine Push-Benachrichtigungen.</p>`
    :sup.perm==="denied"?`<p class="czw-adv czw-y">Benachrichtigungen sind für diese App blockiert. Erlaube sie in den Einstellungen des Geräts.</p>`
    :pushed?`<p class="czw-adv czw-g">Push ist auf diesem Gerät eingeschaltet.</p>`:`<p class="czw-hint">Push ist auf diesem Gerät noch aus.</p>`;
  open(`<h2 id="czwTitle">Benachrichtigungen</h2>${head}
    ${togHTML("start","📝","Check beim Öffnen","Morgen-Check und Trainingsbewertung beim Öffnen der App automatisch zeigen (einmal pro Tag).",p.start.on)}
    ${togHTML("morning","🌅","Morgen-Erinnerung","Erinnert dich an den Morgen-Check, wenn er noch fehlt.",p.morning.on,`<label class="czw-nsub">Erinnern um <input type="time" data-nt="morning" value="${esc(p.morning.time)}"></label>`)}
    ${togHTML("act","🏋️","Nach Trainings und Spielen","Nach jedem geplanten Training: «Wie streng war es?»",p.act.on)}
    ${togHTML("week","🎯","Wöchentliche Ziel-Reflexion","Einmal pro Woche kurz zurückschauen und die Ziele prüfen.",p.week.on,`<div class="czw-nsub"><label>Erinnern am <select data-nd>${WDN.map((n,i)=>`<option value="${i}" ${+p.week.day===i?"selected":""}>${n}</option>`).join("")}</select></label><label>um <input type="time" data-nt="week" value="${esc(p.week.time)}"></label></div>`)}
    <p class="czw-err" data-nerr hidden></p>
    <div class="czw-nbtns">${UID&&sup.ok&&sup.perm!=="denied"?(pushed?`<button type="button" class="czw-primary" data-npush="test">Test senden</button><button type="button" class="czw-link" data-npush="off">Push auf diesem Gerät ausschalten</button>`:`<button type="button" class="czw-primary" data-npush="on">Push einschalten</button>`):`<button type="button" class="czw-primary" data-czw-close>Fertig</button>`}</div>
    <p class="czw-hint">Die Erinnerungen kommen per Push auf dieses Gerät. Du kannst sie hier oder in den Einstellungen des Geräts jederzeit ausschalten.</p>`,m=>{
    const err=m.querySelector("[data-nerr]");const show=t=>{err.textContent=t;err.hidden=!t};
    const upd=()=>{const q=nPrefs();m.querySelectorAll("[data-n]").forEach(i=>q[i.dataset.n].on=i.checked);m.querySelectorAll("[data-nt]").forEach(i=>{if(i.value)q[i.dataset.nt].time=i.value});
      const d=m.querySelector("[data-nd]");if(d)q.week.day=+d.value;nSave(q);nSync(q)};
    m.addEventListener("change",e=>{if(e.target.matches("[data-n],[data-nt],[data-nd]"))upd()});
    m.addEventListener("click",async e=>{const b=e.target.closest("[data-npush]");if(!b)return;b.disabled=true;show("");
      try{if(b.dataset.npush==="on"){await pushOn();flash(0,"Push eingeschaltet");openNotify()}
        else if(b.dataset.npush==="off"){await pushOff();flash(0,"Push auf diesem Gerät aus");openNotify()}
        else{const r=await SB.functions.invoke("cz-push",{body:{action:"test"}});if(r.error)throw r.error;flash(0,r.data&&r.data.sent?"Test geschickt":"Kein Gerät gefunden")}}
      catch(x){show(String((x&&x.message)||x))}b.disabled=false})})}
/* Aus einer Benachrichtigung geöffnet (?czw=check|rpe&key=…) oder «Check beim Öffnen» */
let autoDone=false;
function autoOpen(){if(autoDone)return;const q=new URLSearchParams(location.search);const a=q.get("czw");
  if(a){autoDone=true;const u=new URL(location.href);u.searchParams.delete("czw");u.searchParams.delete("key");history.replaceState(history.state,"",u.pathname+u.search+u.hash);
    if(!hasConsent()){openConsent(()=>{});return}
    if(a==="check"){openCheck({});return}
    if(a==="rpe"){const k=q.get("key");const find=()=>sessionsFor(new Date()).concat(sessionsFor(addDays(new Date(),-1))).find(x=>x.key===k);const s=find();if(s)openRpe(s,()=>{});else teamSync().then(()=>{const s2=find();if(s2)openRpe(s2,()=>{})});return}}
  if(q.get("p")||!nPrefs().start.on||!hasConsent()||document.querySelector(".czw-modal:not([hidden]),.modal:not([hidden])"))return;
  const today=dk(new Date()),st=load(),x=read(NKEY)||{};if(new Date().getHours()<4)return;
  if(!st.days[today]&&x.autoCheck!==today){autoDone=true;x.autoCheck=today;try{localStorage.setItem(NKEY,JSON.stringify(x))}catch(e){}openCheck({});return}
  const todo=unrated(new Date(),st).filter(s=>s.end<=Date.now());if(todo.length&&x.autoRpe!==today+todo[0].key){autoDone=true;x.autoRpe=today+todo[0].key;try{localStorage.setItem(NKEY,JSON.stringify(x))}catch(e){}openRpe(todo[0],()=>{})}}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(autoOpen,600));else setTimeout(autoOpen,600);
window.CZW={openNotify,pushSupport,nPrefs,autoOpen,KEY,load,save,attach,merge,pull,status,loadRatio,dk,parseDk,addDays,fmtDur,LIK,LIKSHORT,MENT,AGREE,mentalDue,PAIN,RPE,TAGS,TAGN,REG,REGN,painZone,rpeZone,compLabel,lastScore,openComps,daysSince,advice,
  hasConsent,openConsent,wipe,sessionsFor,unrated,loads,teamList,teamOn,teamSync,teamClick,ABSR,feedbacks,coachFbHTML,campDate,CAMPR,PGK,slotOn,suTeamGames,suGet,suSeason:()=>suSeason(),teamHTML,suSync,suGames,suParseGames,openSuSetup,gymMin,openCheck,openComplaint,openRpe,rpeBlockHTML,bindRpeBlock,cardHTML,bindCard,histHTML,setStatsHref:h=>{opts0.statsHref=h}};
})();
