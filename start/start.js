/* Start – Anmeldung, Konto und Coach-Übersicht (Spieler, Gruppen, Pläne schicken). Wird von start/index.html geladen. */
const SB_URL="https://momvxwtwrciwrkepkeig.supabase.co",SB_KEY="sb_publishable_m4X4Gblz8gWM0XAngsjiiQ_K1WbhBVl",UKEY="cz-training-user",AKEY="cz-training-auth";
const NKEY="u15-ernaehrungswoche-v2",TKEY="u15-trainingseinheit-v1",HUB="cz-coach-hub";
const DAYS=[["mo","Mo"],["di","Di"],["mi","Mi"],["do","Do"],["fr","Fr"],["sa","Sa"],["so","So"]];
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);
const readJSON=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}};
const toM=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(t||"");return m?(+m[1])*60+(+m[2]):null};
const fmt=m=>{m=((Math.round(m)%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")};
const fdate=d=>{if(!d)return "";const x=new Date(d);return isNaN(x)?"":x.toLocaleDateString("de-CH",{day:"numeric",month:"numeric"})+", "+x.toLocaleTimeString("de-CH",{hour:"2-digit",minute:"2-digit"})};
function showCoachNav(){let on=false;try{on=localStorage.getItem("cz-coach")==="1"}catch(e){}document.querySelectorAll(".appnav [data-coach]").forEach(a=>a.hidden=!on)}
function toast(msg){const t=$("toast");t.textContent=msg;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,3200)}
function sbMsg(e){const m=String(e&&e.message||e||"");if(/Invalid login/i.test(m))return "E-Mail oder Passwort stimmt nicht.";if(/already registered|already exists/i.test(m))return "Für diese E-Mail gibt es schon ein Konto – bitte «Anmelden».";
  if(/Password should be/i.test(m))return "Das Passwort ist zu kurz (mind. 6 Zeichen).";if(/valid email|invalid.*email/i.test(m))return "Bitte eine gültige E-Mail-Adresse eingeben.";if(/fetch|network/i.test(m))return "Keine Verbindung – bitte Internet prüfen.";return m}
const missing=e=>{const m=String(e&&((e.code||"")+" "+(e.message||"")));return /42P01|PGRST205/.test(m)||/nutrition_state/.test(m)&&/exist|find|schema/i.test(m)};
function cacheUser(u){try{u?localStorage.setItem(UKEY,JSON.stringify({id:u.id,email:u.email,user_metadata:u.user_metadata||{}})):localStorage.removeItem(UKEY)}catch(e){}}
let sb=null,user=null,isCoach=false,players=[],sel=null,info={},noNut=false,oldList=false,groups=[],gfilter="",gsel=null,needG=false,gNew=false,needW=false;
const uname=()=>user?((user.user_metadata||{}).name||String(user.email||"").split("@")[0]):"";

/* ---------- Ansichten ---------- */
const ICON={plan:"🗓",nut:"🍽",tr:"🏋",st:"📈"};
function appCards(st){st=st||{};const c=(cls,href,ic,name,txt,ok)=>`<a class="app ${cls}" href="${href}"><span class="ic" aria-hidden="true">${ic}</span><span><b>${name}</b><span class="st${ok?" ok":""}">${txt}</span></span><span class="go" aria-hidden="true">›</span></a>`;
  return `<div class="apps">${c("c-plan","../",ICON.plan,"Plan",st.plan||"Deine Woche: Schule, Trainings, Schlaf und Essen",st.planOk)}
  ${c("c-tr","../training/",ICON.tr,"Workout",st.tr||"Deine Trainingseinheiten, Sätze und Gewichte",st.trOk)}
  ${c("c-st","../stats/",ICON.st,"Stats","Morgen-Check, Belastung, Beschwerden und Fortschritt",false)}</div>`}
function viewLogin(msg){$("app").innerHTML=`<h1>CZ Athlete</h1><p class="lead">Plan und Workout in einem Konto. Melde dich einmal an – dein Coach schickt dir Wochenplan, Trainings und Ernährungsplan direkt hierhin, auf jedem Gerät.</p>
  <div class="card"><h2>Anmelden oder Konto erstellen</h2>
  <form id="acForm" autocomplete="on">
    <div class="f"><label for="acMail">E-Mail</label><input type="email" id="acMail" autocomplete="email" required inputmode="email" autocapitalize="off"></div>
    <div class="f"><label for="acPw">Passwort (mind. 6 Zeichen)</label><input type="password" id="acPw" autocomplete="current-password" required minlength="6"></div>
    <div class="f"><label for="acName">Vor- und Nachname (nur für neues Konto)</label><input type="text" id="acName" autocomplete="name" placeholder="z. B. Finn Doswald"></div>
    <div class="acts"><button type="submit" class="btn pri">Anmelden</button><button type="button" class="btn" id="acUp">Neues Konto erstellen</button></div>
  </form><p class="err" id="acErr">${esc(msg||"")}</p></div>
  <p class="hint" style="margin:0 0 8px">Ohne Konto funktionieren die Apps auch, dann bleibt alles nur auf diesem Gerät.</p>${appCards()}`}
async function viewPlayer(){$("app").innerHTML=`<div class="who"><h1>Hallo ${esc(uname())}</h1><button type="button" class="btn sm" id="acOut">Abmelden</button></div><p class="lead">Das hat dein Coach für dich bereit:</p><div id="pc">${appCards({plan:"Lädt …",tr:"Lädt …"})}</div>
  <div class="card"><p class="hint" style="margin:0"><b>Tipp:</b> Leg dir Plan und Workout auf den Homescreen (Teilen › «Zum Home-Bildschirm»). Auf dem iPhone musst du dich in der Homescreen-App einmal anmelden – danach kommt alles vom Coach automatisch.</p></div>`;
  const st={};
  const [n,a]=await Promise.all([sb.from("nutrition_state").select("data,updated_at").eq("user_id",user.id).maybeSingle(),sb.from("assignments").select("title,updated_at").eq("player_id",user.id)].map(q=>q.then(r=>r,e=>({error:e}))));
  const nd=n.data&&n.data.data;st.plan=nd&&nd.p?`«${nd.n||"Plan"}» vom Coach${nd.nf?"":", mit Essen"}`:"Noch kein Plan vom Coach";st.planOk=!!(nd&&nd.p);
  const tl=(a.data||[]).map(x=>x.title).filter(Boolean);st.tr=tl.length?`${tl.length} Einheit${tl.length===1?"":"en"}: ${tl.join(", ")}`:"Noch keine Einheiten vom Coach";st.trOk=!!tl.length;
  if($("pc"))$("pc").innerHTML=appCards(st)}

/* ---------- Coach ---------- */
function hub(){return readJSON(HUB)||{}}
function setHub(h){try{localStorage.setItem(HUB,JSON.stringify(h))}catch(e){}}
function nutPlans(){const n=readJSON(NKEY);if(!n)return [];if(Array.isArray(n.plans))return n.plans.filter(p=>p.plan);return n.plan?[{id:"main",name:n.name||"Plan",plan:n.plan,veg:n.veg,kg:n.kg}]:[]}
function trSessions(){const t=readJSON(TKEY);return ((t&&t.sessions)||[]).filter(s=>!s.free&&!s.assign&&(s.items||[]).length)}
function sessPayload(x){return {id:x.id,t:x.t||"",a:x.a||"",h:x.h||"",items:(x.items||[]).map(it=>{const {log,xs,skip,temp,added,...r}=it;return r})}}
const norm=s=>String(s||"").trim().toLowerCase();
function pname(p){return p.name||p.email||"Spieler"}
async function coachPlayersRPC(){try{const r=await sb.rpc("coach_players");if(!r.error)return {list:r.data||[],old:false}}catch(e){}
  try{const r=await sb.rpc("my_players");return {list:(r.data||[]).map(p=>Object.assign({shares:true,confirmed:true},p)),old:true}}catch(e){return {list:[],old:true}}}
async function loadGroups(){groups=[];try{const g=await sb.from("groups").select("id,name,social,sids").eq("coach_id",user.id);if(g.error)return;
  const ids=(g.data||[]).map(x=>x.id);let mem=[];if(ids.length){const m=await sb.from("group_members").select("group_id,player_id").in("group_id",ids);if(!m.error)mem=m.data||[]}
  groups=(g.data||[]).map(x=>Object.assign({},x,{sids:x.sids||[],members:mem.filter(m=>m.group_id===x.id).map(m=>m.player_id)})).sort((a,b)=>a.name.localeCompare(b.name,"de"))}catch(e){}
  try{const v=await sb.rpc("cz_sql_version");needG=!!(v.error||!(v.data>=10));needW=!!(v.error||!(v.data>=11))}catch(e){needG=true;needW=true}}
const gOf=pid=>groups.filter(g=>g.members.includes(pid));
async function loadCoach(){await loadGroups();const r=await coachPlayersRPC();oldList=r.old;players=r.list.slice().sort((a,b)=>pname(a).localeCompare(pname(b),"de"));const ids=players.map(p=>p.player_id);info={};
  ids.forEach(id=>info[id]={plan:null,nut:null,tr:[]});if(!ids.length)return;
  const [p,n,a]=await Promise.all([sb.from("planner_state").select("user_id,data,updated_at").in("user_id",ids),sb.from("nutrition_state").select("user_id,data,updated_at").in("user_id",ids),sb.from("assignments").select("id,player_id,sid,title,updated_at").eq("coach_id",user.id)].map(q=>q.then(r=>r,e=>({error:e}))));
  (p.data||[]).forEach(x=>{if(info[x.user_id])info[x.user_id].plan=x});
  noNut=!!(n.error&&missing(n.error));(n.data||[]).forEach(x=>{if(info[x.user_id])info[x.user_id].nut=x});
  (a.data||[]).forEach(x=>{if(info[x.player_id])info[x.player_id].tr.push(x)});
  /* Was der Spieler im Workout hat (nur von Spielern, die mit dir teilen) */
  const shareIds=players.filter(p=>p.shares!==false).map(p=>p.player_id);
  if(shareIds.length)try{const w=await sb.from("app_state").select("user_id,data").in("user_id",shareIds);(w.data||[]).forEach(x=>{const d=x.data||{};if(!info[x.user_id])return;
    info[x.user_id].hist=d.hist||[];const H=(d.hist||[]);info[x.user_id].app=(d.sessions||[]).filter(z=>!z.free&&(z.items||[]).length).map(z=>{const done=H.filter(h=>h.sid===z.id||(!h.sid&&h.t===z.t)).map(h=>+h.d).sort((p,q)=>q-p);return {t:z.t||"Einheit",coach:!!z.assign,n:done.length,last:done[0]||0}})})}catch(e){}
  /* Morgen-Check, Beschwerden, Belastung (SQL-Teil 11) */
  if(shareIds.length&&window.CZW)try{const w=await sb.from("wellness_state").select("user_id,data,updated_at").in("user_id",shareIds);(w.data||[]).forEach(x=>{if(info[x.user_id]){info[x.user_id].wel=x.data||{};info[x.user_id].st=CZW.status(x.data)}})}catch(e){}}
const ZT={g:"alles gut",y:"beobachten",o:"Achtung",r:"handeln",n:"keine Daten"};
function wDot(id){const i=info[id]||{},s=i.st;if(!s)return "";return `<span class="wdot z-${s.z}" title="${esc(ZT[s.z]+(s.why.length?": "+s.why.join(", "):""))}" aria-label="Befinden: ${esc(ZT[s.z])}"></span>`}
function dots(id){const i=info[id]||{},nb=i.plan&&i.plan.data&&i.plan.data.tpl?Object.values(i.plan.data.tpl).reduce((s,d)=>s+((d&&d.b)||[]).length,0):0;
  return `<span class="dots">${wDot(id)}<span class="dot c-plan${i.nut?" on":""}" title="Plan">${ICON.plan}${i.nut?" ✓":""}</span><span class="dot c-tr${i.tr&&i.tr.length?" on":""}" title="Trainings">${ICON.tr} ${i.tr?i.tr.length:0}</span></span>`}
function viewCoach(){const plans=nutPlans(),S=trSessions();
  let h=`<div class="who"><div><h1>Spieler</h1><p class="hint" style="margin:0">Coach: <b>${esc(uname())}</b></p></div><button type="button" class="btn sm" id="acOut">Abmelden</button></div>
  <div id="today">${todayHTML()}</div>
  <a class="plancard" href="../planung/"><span class="ic" aria-hidden="true">📋</span><span><b>Planung</b><span>Teams, Trainings, Linien, Teilnehmer, Bereitschaft und Ablauf – auch fürs iPad und zum Drucken</span></span><span aria-hidden="true">→</span></a>
  <p class="lead">Wähle einen Spieler und schick ihm seinen Plan (Woche mit Schule, Trainings, Schlaf und Essen) und Trainings. Er sieht alles sofort, wenn er mit seinem Konto angemeldet ist.</p>`;
  if(noNut||oldList)h+=sqlCard();else if(needG)h+=sqlCardG();else if(needW)h+=sqlCardW();
  if(!players.length)h+=`<div class="card"><h2>Noch keine Spieler</h2><p>Schick deinen Spielern diesen Link. Sie erstellen dort ihr Konto und erscheinen dann hier:</p><p><b>${esc(location.origin+location.pathname)}</b></p><div class="acts"><button type="button" class="btn" id="copyStart">Link kopieren</button></div></div>`;
  else{h+=`<div class="card"><div class="f" style="margin-bottom:8px"><label for="pq">Spieler suchen</label><input type="search" id="pq" placeholder="Name oder E-Mail"></div><div id="plist">${playerList("")}</div>
    <div class="acts" style="margin-top:10px"><button type="button" class="btn sm" id="copyStart">Anmelde-Link für neue Spieler kopieren</button></div></div>`;
    if(groups.length)h=h.replace('<div id="plist">','<p class="hint" style="margin:-2px 0 8px">Tipp: Spieler mit der Maus in eine andere Gruppe ziehen.</p><div id="plist">');
    if(sel&&players.some(p=>p.player_id===sel))h+=playerPanel(plans,S);
    h+=groupsCard(S)}
  $("app").innerHTML=h;if(!TODAY.t||Date.now()-TODAY.t>60000)loadToday()}
/* ---------- Coach: «Heute» – nächste Trainings und Spiele, wer fehlt, wer rot ist ----------
   Liest Teams, Trainings (Slots), Einheiten und Abmeldungen der eigenen Teams (wie die Planung). */
let TODAY={t:0,ev:[],err:null};
async function loadToday(){if(!window.CZW||!sb||!user)return;try{
  const tc=await sb.from("team_coaches").select("team_id").eq("coach_id",user.id);if(tc.error)throw tc.error;const ids=(tc.data||[]).map(x=>x.team_id);
  if(!ids.length){TODAY={t:Date.now(),ev:[],none:true};paintToday();return}
  const from=CZW.dk(new Date()),to=CZW.dk(CZW.addDays(new Date(),7));const soft=q=>q.then(r=>r.error?{data:[]}:r,()=>({data:[]}));
  const [tm,sl,ts,ab]=await Promise.all([sb.from("teams").select("id,name,color").in("id",ids),sb.from("slots").select("*").in("team_id",ids),sb.from("team_sessions").select("*").in("team_id",ids).gte("date",from).lte("date",to),soft(sb.from("absences").select("*").in("team_id",ids).gte("date",from))]);
  const T=Object.fromEntries((tm.data||[]).map(t=>[t.id,t]));const saved=ts.data||[],abs=ab.data||[],ev=[];
  for(let d=CZW.parseDk(from);d<=CZW.parseDk(to);d=CZW.addDays(d,1)){const k=CZW.dk(d);
    (sl.data||[]).forEach(x=>{if(!CZW.slotOn(x,d))return;const sv=saved.find(y=>y.slot_id===x.id&&y.date===k);if(sv)return;ev.push({key:"v:"+x.id+":"+k,akeys:["t:"+x.id+":"+k],d:k,s:x.start_time,e:x.end_time,n:x.title,tid:x.team_id,place:x.place,players:x.players||[],kind:"training",off:false})});
    saved.filter(y=>y.date===k).forEach(y=>ev.push({key:y.id,akeys:["t:"+y.id,y.slot_id?"t:"+y.slot_id+":"+k:""],d:k,s:y.start_time,e:y.end_time,n:y.title,tid:y.team_id,place:y.place,players:y.players||[],kind:y.kind||"training",off:!!y.cancelled,res:(y.extra||{}).res}))}
  ev.forEach(x=>{x.team=T[x.tid]||{name:""};x.abs=abs.filter(a=>a.team_id===x.tid&&x.akeys.includes(a.session_key))});
  const now=new Date(),nowM=now.getHours()*60+now.getMinutes(),toM=v=>{const m=/(\d+):(\d+)/.exec(v||"");return m?+m[1]*60+ +m[2]:null};
  TODAY={t:Date.now(),ev:ev.filter(x=>x.d>from||toM(x.e||x.s)==null||toM(x.e||x.s)>=nowM).sort((a,b)=>(a.d+(a.s||"")).localeCompare(b.d+(b.s||"")))};paintToday()}
  catch(e){TODAY={t:Date.now(),ev:[],err:String(e&&e.message||e)};paintToday()}}
function paintToday(){const el=$("today");if(el)el.innerHTML=todayHTML()}
function todayHTML(){if(!TODAY.t)return `<div class="card today"><h2>Heute</h2><p class="hint">Wird geladen …</p></div>`;
  if(TODAY.none||TODAY.err)return "";const ev=TODAY.ev.filter(x=>!x.off);const WD=["So","Mo","Di","Mi","Do","Fr","Sa"],today=CZW.dk(new Date());
  const zOf=id=>((info[id]||{}).st||{}).z;const nm=id=>{const p=players.find(x=>x.player_id===id);return p?pname(p):"Spieler"};
  const row=x=>{const d=CZW.parseDk(x.d);const red=x.players.filter(id=>["r","o"].includes(zOf(id))&&!x.abs.some(a=>a.player_id===id));
    return `<li><a href="../planung/#s/${encodeURIComponent(x.key)}" style="--tc:${esc(x.team.color||"var(--ink)")}"><span class="tdd">${x.d===today?"Heute":esc(WD[d.getDay()]+" "+d.getDate()+"."+(d.getMonth()+1)+".")}<b>${esc(x.s||"")}</b></span>
      <span class="tdn"><b>${esc(x.n||"Training")}</b>${x.kind==="spiel"?` <span class="tg game">Spiel</span>`:""}<small>${esc(x.team.name)}${x.place?" · "+esc(x.place):""}</small>
      <small>${x.players.length-x.abs.length} Spieler${x.abs.length?` · <span class="tg off">${x.abs.length} abgemeldet</span>`:""}${red.length?` · <span class="tg warn">${red.length} rot/orange</span>`:""}</small></span><span aria-hidden="true">›</span></a></li>`};
  const next=ev.slice(0,3),game=ev.find(x=>x.kind==="spiel");
  const reds=players.filter(p=>zOf(p.player_id)==="r").slice(0,6);
  /* Titel: «Heute», wenn heute etwas ansteht, sonst «Als Nächstes» (die Einträge zeigen das Datum) */
  const hasToday=ev.some(x=>x.d===today);
  return `<div class="card today"><h2>${hasToday?"Heute":"Als Nächstes"}</h2>${!hasToday&&next.length?`<p class="hint">Heute steht nichts an.</p>`:""}
    ${next.length?`<ul class="tdl">${next.map(row).join("")}${game&&!next.includes(game)?row(game):""}</ul>`:`<p class="hint">In den nächsten 7 Tagen sind keine Trainings geplant. <a href="../planung/#trainings">Training anlegen</a></p>`}
    ${reds.length?`<p class="tdr"><b>Handeln:</b> ${reds.map(p=>`<button type="button" class="lnk" data-pl="${esc(p.player_id)}">${esc(pname(p))}</button>`).join(", ")}</p>`:""}
    ${(()=>{const A=TODAY.ev.flatMap(x=>x.abs.map(a=>({a,x}))).slice(0,4);return A.length?`<p class="tdr"><b>Abgemeldet:</b> ${A.map(({a,x})=>`${esc(nm(a.player_id))} <span class="hint">(${esc(ABSNS[a.reason]||a.reason)}, ${esc(x.n||"Training")})</span>`).join(" · ")}</p>`:""})()}</div>`}
const ABSNS={krank:"krank",verletzt:"verletzt",schule:"Schule / Prüfung",familie:"Familie",ferien:"Ferien",anderes:"anderes"};
function filterChips(){if(!groups.length)return "";const n=id=>id==="-"?players.filter(p=>!gOf(p.player_id).length).length:id?(groups.find(g=>g.id===id)||{members:[]}).members.length:players.length;
  return `<div class="chips" role="group" aria-label="Nach Gruppe filtern">${[["","Alle"]].concat(groups.map(g=>[g.id,g.name]),[["-","Ohne Gruppe"]]).map(([id,l])=>`<button type="button" class="chip" data-gf="${esc(id)}" aria-pressed="${gfilter===id}">${esc(l)} <span>${n(id)}</span></button>`).join("")}</div>`}
function inFilter(p){if(!gfilter)return true;const G=gOf(p.player_id);return gfilter==="-"?!G.length:G.some(g=>g.id===gfilter)}
function pRow(p,from){return `<li><button type="button" data-pl="${esc(p.player_id)}" aria-pressed="${p.player_id===sel}"${groups.length?` draggable="true" data-drag="${esc(p.player_id)}" data-from="${esc(from||"")}" title="Antippen zum Öffnen · in eine andere Gruppe ziehen zum Verschieben"`:""}><span><span class="nm">${esc(pname(p))}</span>${p.email&&p.name?`<span class="em">${esc(p.email)}</span>`:""}${tags(p)}</span>${dots(p.player_id)}</button></li>`}
function playerList(q){q=norm(q);const P=players.filter(p=>!q||norm(p.name).includes(q)||norm(p.email).includes(q));if(!P.length)return `<p class="hint">Kein Spieler gefunden.</p>`;
  if(!groups.length)return `<ul class="players">${P.map(p=>pRow(p)).join("")}</ul>`;
  const sec=(title,L,id)=>(L.length||!q)?`<div class="gsec" data-drop="${esc(id)}"><h3 class="ghead">${esc(title)} <span>${L.length}</span></h3>${L.length?`<ul class="players">${L.map(p=>pRow(p,id)).join("")}</ul>`:`<p class="dropzone">${id==="-"?"Hierher ziehen, um aus der Gruppe zu nehmen":"Spieler hierher ziehen"}</p>`}</div>`:"";
  return groups.map(g=>sec(g.name,P.filter(p=>g.members.includes(p.player_id)),g.id)).join("")+sec("Ohne Gruppe",P.filter(p=>!gOf(p.player_id).length),"-")}
function tags(p){const t=gOf(p.player_id).length>1?gOf(p.player_id).map(g=>"👥 "+g.name):[];if(p.shares===false)t.push("teilt keine Resultate");if(p.confirmed===false)t.push("E-Mail noch nicht bestätigt");return t.length?`<span class="tags">${t.map(x=>`<span class="tag">${x}</span>`).join("")}</span>`:""}
function guessPlan(p,plans){const h=hub()[sel]||{};if(h.plan&&plans.some(x=>x.id===h.plan))return h.plan;const n=norm(pname(p)),first=n.split(" ")[0];
  const i=info[sel];if(i&&i.nut&&i.nut.data){const m=plans.find(x=>norm(x.name)===norm(i.nut.data.n));if(m)return m.id}
  const m=plans.find(x=>norm(x.name)===n)||plans.find(x=>first&&norm(x.name).includes(first)&&norm(x.name).split(" ").every(w=>n.includes(w)));return m?m.id:""}
function playerPanel(plans,S){const p=players.find(x=>x.player_id===sel),i=info[sel]||{},hb=hub()[sel]||{},place=hb.place||{};
  const as=new Set((i.tr||[]).map(a=>a.sid)),nm=norm(pname(p));
  const nb=i.plan&&i.plan.data&&i.plan.data.tpl?Object.values(i.plan.data.tpl).reduce((s,d)=>s+((d&&d.b)||[]).length,0):0;
  const pid=guessPlan(p,plans);
  /* Einheiten: zugewiesene zuerst, dann solche mit dem Namen des Spielers */
  const rank=x=>as.has(x.id)?0:norm(x.a)&&nm.includes(norm(x.a).split(" ")[0])?1:2;const SS=S.slice().sort((a,b)=>rank(a)-rank(b));
  const dayOpts=v=>`<option value="">nicht im Plan</option>`+DAYS.map(([k,l])=>`<option value="${k}"${v===k?" selected":""}>${l}</option>`).join("");
  return `<div class="card" id="panel"><h2>${esc(pname(p))}</h2>${p.email?`<p class="hint">${esc(p.email)}</p>`:""}${p.shares===false?`<p class="hint">Er teilt seine Resultate nicht mit dir. Pläne und Trainings kannst du ihm trotzdem schicken.</p>`:""}${p.confirmed===false?`<p class="hint">Seine E-Mail ist noch nicht bestätigt. Was du schickst, sieht er nach dem Bestätigen.</p>`:""}
  ${groups.length?`<div class="chips" role="group" aria-label="Gruppen von ${esc(pname(p))}"><span class="hint" style="align-self:center">Gruppen:</span>${groups.map(g=>`<button type="button" class="chip" data-gtog="${esc(g.id)}" aria-pressed="${g.members.includes(sel)}">${g.members.includes(sel)?"✓ ":""}${esc(g.name)}</button>`).join("")}</div>`:""}
  ${wellSec(p,i)}
  <div class="sec c-plan"><div class="sechead"><span class="ic" aria-hidden="true">${ICON.plan}</span><h3>Plan</h3></div>
    <p class="now${i.nut?" ok":""}">${i.nut?`Hat jetzt: «${esc(i.nut.data.n||"Plan")}», geschickt ${fdate(i.nut.updated_at)}`:noNut?"Zuerst das SQL oben in Supabase ausführen.":"Noch kein Plan geschickt."}</p>
    ${plans.length?`<div class="f"><label for="nutSel">Plan</label><select id="nutSel"><option value="">– keinen schicken –</option>${plans.map(x=>`<option value="${esc(x.id)}"${x.id===pid?" selected":""}>${esc(x.name||"Ohne Name")}</option>`).join("")}</select></div>`:`<p class="hint">Auf diesem Gerät gibt es noch keinen Plan. <a href="../">In Plan erstellen</a> – für Spieler ohne Ernährung dort «Essen anzeigen» ausschalten.</p>`}
  </div>
  <div class="sec c-tr"><div class="sechead"><span class="ic" aria-hidden="true">${ICON.tr}</span><h3>Trainings</h3></div>
    ${p.shares===false?`<p class="now">${(i.tr||[]).length?`Von dir zugewiesen: ${i.tr.map(a=>esc(a.title)).join(", ")}. `:""}Er teilt nicht – welche Einheiten er sonst nutzt, siehst du nicht.</p>`:i.app?`<p class="now" style="margin-bottom:4px">Hat in seinem Workout:</p><ul class="uses">${i.app.length?i.app.map(u=>`<li><b>${esc(u.t)}</b><span>${u.coach?"von dir zugewiesen":"eigene / per Link"} · ${u.n?`${u.n}× trainiert, zuletzt ${new Date(u.last).toLocaleDateString("de-CH",{day:"numeric",month:"numeric"})}`:"noch nicht trainiert"}</span></li>`).join(""):`<li class="hint">Noch keine Einheiten.</li>`}</ul>`:`<p class="now${(i.tr||[]).length?" ok":""}">${(i.tr||[]).length?`Hat jetzt: ${i.tr.map(a=>esc(a.title)).join(", ")}`:"Noch keine Einheiten zugewiesen."}</p>`}
    ${SS.length?(()=>{const li=x=>{const pl=place[x.id]||{};return `<li><input type="checkbox" id="tr-${esc(x.id)}" data-sid="${esc(x.id)}"${as.has(x.id)?" checked":""}><label class="tt" for="tr-${esc(x.id)}">${esc(x.t||"Ohne Titel")}<small>${x.items.length} Übungen${x.a?" · "+esc(x.a):""}${!as.has(x.id)&&(i.app||[]).some(u=>norm(u.t)===norm(x.t))?' · <span style="color:var(--ok)">hat er schon (eigene Kopie) – Ankreuzen verbindet sie mit dir</span>':""}</small></label>
      <span class="place"><label class="hint" for="pd-${esc(x.id)}">Im Plan:</label><select id="pd-${esc(x.id)}" data-pd="${esc(x.id)}">${dayOpts(pl.d||"")}</select><input type="time" data-pt="${esc(x.id)}" value="${esc(pl.t||"17:30")}" aria-label="Beginn" step="300"></span></li>`};const mine=new Set([nm].concat(gOf(sel).map(g=>norm(g.name))));const fr=f=>!f?2:mine.has(norm(f))?0:1;
      const F=[...new Set(SS.map(x=>x.folder||""))].sort((a,b)=>fr(a)-fr(b)||a.localeCompare(b,"de"));
      return F.map(f=>{const L=SS.filter(x=>(x.folder||"")===f),n=L.filter(x=>as.has(x.id)).length,open=fr(f)===0||n>0;
        return `<details class="fold"${open?" open":""}><summary class="fhead"><h4>${esc(f||"Ohne Ordner")} <span>${L.length}${n?` · ${n} zugewiesen`:""}</span></h4>${L.length>1?`<button type="button" class="btn sm" data-fall="${esc(f)}">Alle wählen</button>`:""}</summary><ul class="tlist">${L.map(li).join("")}</ul></details>`}).join("")})():`<p class="hint">Auf diesem Gerät gibt es noch keine Trainingseinheit. <a href="../training/">In Workout erstellen</a></p>`}
  </div>
  <div class="sendall"><button type="button" class="btn pri" id="sendAll">An ${esc(pname(p).split(" ")[0])} schicken</button><p class="err" id="sendErr"></p></div></div>`}
function groupsCard(S){const g=gsel&&groups.find(x=>x.id===gsel);
  let h=`<div class="card" id="gcard"><div class="who" style="margin-bottom:8px"><h2 style="margin:0">Gruppen</h2><button type="button" class="btn sm" id="gAdd">＋ Neue Gruppe</button></div>`;
  if(gNew)h+=`<div class="acts" style="margin:0 0 10px"><input type="text" id="gName" placeholder="z. B. U15, Goalies, Fitness" aria-label="Name der neuen Gruppe" style="flex:1;min-width:180px"><button type="button" class="btn pri sm" id="gCreate">Erstellen</button></div>`;
  h+=groups.length?`<ul class="glist">${groups.map(x=>`<li data-drop="${esc(x.id)}"><span><b>${esc(x.name)}</b><span class="hint">${x.members.length} Spieler · ${x.sids.length} Einheit${x.sids.length===1?"":"en"} · ${x.social?"👀 Mitglieder sehen sich gegenseitig":"🔒 Mitglieder sehen sich nicht"}</span></span><button type="button" class="btn sm" data-gopen="${esc(x.id)}" aria-pressed="${x.id===gsel}">${x.id===gsel?"Schliessen":"Bearbeiten"}</button></li>`).join("")}</ul>`:`<p class="hint">Noch keine Gruppen. Lege z. B. «U15» oder «Goalies» an. Einheiten einer Gruppe bekommen alle Mitglieder automatisch, auch Spieler, die später dazukommen.</p>`;
  if(g){const SS=S.filter(x=>!x.free);h+=`<div class="sec" id="gpanel" style="border-top:1px solid var(--line);padding-top:14px">
    <div class="f"><label for="gRen">Name</label><input type="text" id="gRen" value="${esc(g.name)}"></div>
    <label class="check" style="margin:2px 0 8px"><input type="checkbox" id="gSoc"${g.social?" checked":""}> <span>Mitglieder sehen Rangliste und Trainings der anderen <span class="hint">(Anzahl Trainings, Sätze und neue Bestleistungen – nie Körpergewicht oder ganzen Verlauf)</span></span></label>
    <h3 style="margin:10px 0 6px">Mitglieder</h3><ul class="mlist">${players.map(p=>`<li><label class="check"><input type="checkbox" data-gm="${esc(p.player_id)}"${g.members.includes(p.player_id)?" checked":""}> <span>${esc(pname(p))}${p.shares===false?' <span class="hint">(teilt nicht)</span>':""}</span></label></li>`).join("")}</ul>
    <h3 style="margin:10px 0 6px">Einheiten für alle Mitglieder</h3>${SS.length?`<ul class="mlist">${SS.map(x=>`<li><label class="check"><input type="checkbox" data-gs="${esc(x.id)}"${g.sids.includes(x.id)?" checked":""}> <span>${esc(x.t||"Ohne Titel")}</span></label></li>`).join("")}</ul>`:`<p class="hint">Auf diesem Gerät gibt es noch keine Einheit. <a href="../training/">In Workout erstellen</a></p>`}
    <div class="acts"><button type="button" class="btn pri" id="gSave">Gruppe speichern</button><button type="button" class="btn" id="gDel">Gruppe löschen</button></div><p class="err" id="gErr"></p></div>`}
  return h+`</div>`}
const rlsErr=e=>/row-level|policy|permission|42501/i.test(String(e&&((e.code||"")+" "+(e.message||e))));
function gErrMsg(e){const raw=String(e&&((e.code?e.code+": ":"")+(e.message||""))||e||"");if(rlsErr(e)){return "Speichern nicht erlaubt"+(needG?" – zuerst das SQL «Teil 10» oben in Supabase ausführen":"")+". Meldung von Supabase: "+raw}return sbMsg(e)+(raw&&raw!==sbMsg(e)?" ("+raw+")":"")}
function sidsOfPlayer(pid,exceptG){const set=new Set();groups.forEach(g=>{if(g.id!==exceptG&&g.members.includes(pid))g.sids.forEach(x=>set.add(x))});return set}
async function grantSids(pids,sids){const S=trSessions(),now=new Date().toISOString(),rows=[];pids.forEach(pid=>sids.forEach(sid=>{const x=S.find(z=>z.id===sid);if(x)rows.push({coach_id:user.id,player_id:pid,sid,title:x.t||"Einheit",session:sessPayload(x),updated_at:now})}));
  if(rows.length){const r=await sb.from("assignments").upsert(rows,{onConflict:"coach_id,player_id,sid"});if(r.error)throw r.error}}
async function revokeSids(pids,sids,gid){for(const pid of pids){const keep=sidsOfPlayer(pid,gid);for(const sid of sids){if(keep.has(sid))continue;const r=await sb.from("assignments").delete().eq("coach_id",user.id).eq("player_id",pid).eq("sid",sid);if(r.error)throw r.error}}}
async function setMembers(g,want){const add=[...want].filter(x=>!g.members.includes(x)),rem=g.members.filter(x=>!want.has(x));
  if(add.length){const r=await sb.from("group_members").insert(add.map(pid=>({group_id:g.id,player_id:pid})));if(r.error)throw r.error;await grantSids(add,g.sids)}
  for(const pid of rem){const r=await sb.from("group_members").delete().eq("group_id",g.id).eq("player_id",pid);if(r.error)throw r.error}
  g.members=[...want];if(rem.length)await revokeSids(rem,g.sids,g.id);return {add,rem}}
async function setSids(g,want){const add=[...want].filter(x=>!g.sids.includes(x)),rem=g.sids.filter(x=>!want.has(x));if(!add.length&&!rem.length)return;
  const r=await sb.from("groups").update({sids:[...want]}).eq("id",g.id);if(r.error)throw r.error;await grantSids(g.members,add);g.sids=[...want];await revokeSids(g.members,rem,g.id)}
async function refresh(keepScroll){const y=scrollY;await loadCoach();viewCoach();if(keepScroll)scrollTo(0,y)}
/* Befinden & Belastung eines Spielers (Morgen-Check, Beschwerden, RPE) */
function wellSec(p,i){const head=`<div class="sec c-st"><div class="sechead"><span class="ic" aria-hidden="true">${ICON.st}</span><h3>Befinden &amp; Belastung</h3></div>`;
  if(!window.CZW)return "";
  if(p.shares===false)return head+`<p class="now">Er teilt nicht – Morgen-Check, Beschwerden und Belastung siehst du nicht.</p></div>`;
  if(needW)return head+`<p class="now">Zuerst den SQL-Teil 11 oben in Supabase ausführen.</p></div>`;
  const s=i.st;if(!s||s.z==="n")return head+`<p class="now">Noch kein Morgen-Check. Der Spieler findet ihn im Plan unter «Heute» oder in Stats.</p></div>`;
  const d=s.last,chip=(l,v,z)=>`<span class="czw-chip czw-${z}">${esc(l)} <b>${esc(v)}</b></span>`,zl=v=>v>=4?"g":v===3?"y":"r";
  const lr=s.lr||{};const amp=lr.q==null?"":`<span class="czw-chip czw-${lr.q>1.5?"r":lr.q>1.3?"y":"g"}">Belastung <b>${Math.round(lr.q*100)} %</b></span>`;
  return head+`<div class="wsum z-${s.z}"><b>${esc(ZT[s.z])}</b>${s.why.length?" – "+s.why.map(esc).join(" · "):""}</div>
    ${d?`<p class="now" style="margin:8px 0 4px">Letzter Morgen-Check: ${s.ago===0?"heute":s.ago===1?"gestern":`vor ${s.ago} Tagen`}</p>
    <div class="czw-chips">${d.sleepMin?chip("Schlaf",CZW.fmtDur(d.sleepMin),d.sleepMin>=480?"g":d.sleepMin>=420?"y":"r"):""}${d.sq?chip("Schlafqualität",d.sq+"/5",zl(d.sq)):""}${d.en?chip("Energie",d.en+"/5",zl(d.en)):""}${d.so?chip("Muskelkater",d.so+"/5",zl(d.so)):""}${d.mo?chip("Stimmung",d.mo+"/5",zl(d.mo)):""}${d.ill&&d.ill!=="nein"?chip("Krank",d.ill,d.ill==="krank"?"r":"y"):""}${amp}</div>`:""}
    ${(s.open||[]).length?`<ul class="czw-comps">${s.open.map(c=>{const sc=CZW.lastScore(c)||0,n=CZW.daysSince(c.d);return `<li><div class="wcomp"><span class="czw-dot czw-${CZW.painZone(sc)}"></span><b>${esc(CZW.compLabel(c))}</b> <span>${sc}/10 · ${n===0?"seit heute":n===1?"seit gestern":`seit ${n} Tagen`}</span></div></li>`}).join("")}</ul>`:""}
    <p style="margin:10px 0 0"><a class="czw-link" href="../stats/?p=${encodeURIComponent(p.player_id)}&n=${encodeURIComponent(pname(p))}">Alle Stats von ${esc(pname(p).split(" ")[0])} ansehen →</a></p></div>`}
function sqlCardW(){setTimeout(async()=>{const el=$("sqlW");if(!el)return;try{const r=await fetch("../supabase/teil-11-wellness.sql",{cache:"no-cache"});el.textContent=r.ok?await r.text():"SQL konnte nicht geladen werden."}catch(e){el.textContent="SQL konnte nicht geladen werden."}},0);
  return `<div class="card"><h2>Einmalig: Supabase für Stats ergänzen</h2><p>Damit du <b>Morgen-Check, Beschwerden und Belastung</b> deiner Spieler siehst, braucht Supabase eine neue Tabelle. Du siehst nur Spieler, die «Resultate mit Coach teilen» eingeschaltet haben; das Körpergewicht siehst du nie.</p>
  <p>Öffne Supabase → <b>SQL Editor</b>, füge dieses Skript ein und klicke <b>Run</b>. Danach hier neu laden.</p>
  <p class="hint">Gesundheitsdaten von Minderjährigen: Hol vorher das Einverständnis der Eltern ein.</p>
  <pre id="sqlW">Wird geladen …</pre><div class="acts"><button type="button" class="btn" id="copySqlW">SQL kopieren</button><button type="button" class="btn" id="reload">Erledigt – neu laden</button></div></div>`}
function sqlCardG(){return `<div class="card"><h2>Einmalig: Supabase für Gruppen ergänzen</h2><p>Damit du <b>alle registrierten Spieler</b> in Gruppen einteilen kannst (auch solche, die ihre Resultate nicht teilen, z. B. Diego), braucht Supabase noch eine kleine Ergänzung. Öffne in Supabase den <b>SQL Editor</b>, füge dieses Skript ein und klicke <b>Run</b>:</p>
  <pre id="sqlTxt">${esc(SQL10)}</pre><div class="acts"><button type="button" class="btn" id="copySql" data-sql="10">SQL kopieren</button><button type="button" class="btn" id="reload">Erledigt – neu laden</button></div></div>`}
const SQL10=`-- Teil 10: Gruppen für alle registrierten Spieler (auch ohne «Resultate teilen»).
-- Was ein Spieler trainiert, sehen Coach und Gruppe weiterhin nur, wenn er teilt.
-- Das Skript kann mehrmals ausgeführt werden. Es setzt Teil 8 + 9 voraus.
drop policy if exists "gm_coach_all_read" on public.group_members;
drop policy if exists "gm_coach_all_insert" on public.group_members;
drop policy if exists "gm_coach_all_update" on public.group_members;
drop policy if exists "gm_coach_all_delete" on public.group_members;
create policy "gm_coach_all_read" on public.group_members for select using (exists (select 1 from public.groups g where g.id = group_members.group_id and g.coach_id = auth.uid()));
create policy "gm_coach_all_insert" on public.group_members for insert with check (exists (select 1 from public.groups g where g.id = group_members.group_id and g.coach_id = auth.uid()) and public.is_registered_player(player_id));
create policy "gm_coach_all_update" on public.group_members for update using (exists (select 1 from public.groups g where g.id = group_members.group_id and g.coach_id = auth.uid())) with check (exists (select 1 from public.groups g where g.id = group_members.group_id and g.coach_id = auth.uid()) and public.is_registered_player(player_id));
create policy "gm_coach_all_delete" on public.group_members for delete using (exists (select 1 from public.groups g where g.id = group_members.group_id and g.coach_id = auth.uid()));
grant select, insert, update, delete on public.group_members to authenticated;
grant select, insert, update, delete on public.groups to authenticated;
-- Erkennungszeichen für die Start-Seite
create or replace function public.cz_sql_version() returns int language sql stable as $fn$ select 10 $fn$;
grant execute on function public.cz_sql_version() to authenticated;`;
function sqlCard(){return `<div class="card"><h2>Einmalig: Supabase ergänzen</h2><p>Damit du <b>alle registrierten Spieler</b> siehst und ihnen Wochenplan, Ernährungsplan und Trainings schicken kannst, braucht Supabase eine Ergänzung. Resultate siehst du weiterhin nur von Spielern, die mit dir teilen. Öffne in Supabase den <b>SQL Editor</b>, füge dieses Skript ein und klicke <b>Run</b>:</p>
  <pre id="sqlTxt">${esc(SQL)}</pre><div class="acts"><button type="button" class="btn" id="copySql">SQL kopieren</button><button type="button" class="btn" id="reload">Erledigt – neu laden</button></div></div>`}
const SQL=`-- Teil 8 + 9: Coach sieht alle registrierten Spieler und kann allen Pläne schicken.
-- Resultate (absolvierte Trainings) bleiben wie bisher nur für Spieler sichtbar, die teilen.
-- Das Skript kann mehrmals ausgeführt werden.

-- Alle registrierten Konten ausser Coaches, mit «teilt Resultate» und «E-Mail bestätigt»
create or replace function public.coach_players()
returns table(player_id uuid, name text, email text, shares boolean, confirmed boolean)
language sql stable security definer set search_path = public, auth as $fn$
  select u.id,
         coalesce(nullif(p.name::text, ''), u.raw_user_meta_data->>'name', split_part(u.email::text, '@', 1)),
         u.email::text,
         not coalesce(p.share_opt_out, false),
         u.email_confirmed_at is not null
  from auth.users u left join public.profiles p on p.id = u.id
  where public.is_coach() and u.id <> auth.uid() and not coalesce(p.is_coach, false)
$fn$;
revoke all on function public.coach_players() from public, anon;
grant execute on function public.coach_players() to authenticated;

create or replace function public.is_registered_player(pid uuid)
returns boolean language sql stable security definer set search_path = public, auth as $fn$
  select exists (select 1 from auth.users u left join public.profiles p on p.id = u.id
                 where u.id = pid and not coalesce(p.is_coach, false))
$fn$;
revoke all on function public.is_registered_player(uuid) from public, anon;
grant execute on function public.is_registered_player(uuid) to authenticated;

-- Ernährungsplan vom Coach
create table if not exists public.nutrition_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  coach_id uuid references auth.users(id) on delete set null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.nutrition_state enable row level security;
grant select, insert, update, delete on public.nutrition_state to authenticated;
drop policy if exists "nutrition_own_read" on public.nutrition_state;
drop policy if exists "nutrition_coach_read" on public.nutrition_state;
drop policy if exists "nutrition_coach_insert" on public.nutrition_state;
drop policy if exists "nutrition_coach_update" on public.nutrition_state;
drop policy if exists "nutrition_coach_delete" on public.nutrition_state;
create policy "nutrition_own_read" on public.nutrition_state for select using (auth.uid() = user_id);
create policy "nutrition_coach_read" on public.nutrition_state for select using (public.is_coach() and public.is_registered_player(user_id));
create policy "nutrition_coach_insert" on public.nutrition_state for insert with check (public.is_coach() and public.is_registered_player(user_id));
create policy "nutrition_coach_update" on public.nutrition_state for update using (public.is_coach() and public.is_registered_player(user_id)) with check (public.is_coach() and public.is_registered_player(user_id));
create policy "nutrition_coach_delete" on public.nutrition_state for delete using (public.is_coach() and public.is_registered_player(user_id));

-- Trainings zuweisen: an alle registrierten Spieler
drop policy if exists "assign_coach_all_read" on public.assignments;
drop policy if exists "assign_coach_all_insert" on public.assignments;
drop policy if exists "assign_coach_all_update" on public.assignments;
drop policy if exists "assign_coach_all_delete" on public.assignments;
create policy "assign_coach_all_read" on public.assignments for select using (coach_id = auth.uid() and public.is_coach());
create policy "assign_coach_all_insert" on public.assignments for insert with check (coach_id = auth.uid() and public.is_coach() and public.is_registered_player(player_id));
create policy "assign_coach_all_update" on public.assignments for update using (coach_id = auth.uid() and public.is_coach()) with check (coach_id = auth.uid() and public.is_coach() and public.is_registered_player(player_id));
create policy "assign_coach_all_delete" on public.assignments for delete using (coach_id = auth.uid() and public.is_coach());

-- Wochenplan (Planner) für alle registrierten Spieler erstellen und bearbeiten
drop policy if exists "planner_coach_all_read" on public.planner_state;
drop policy if exists "planner_coach_all_insert" on public.planner_state;
drop policy if exists "planner_coach_all_update" on public.planner_state;
create policy "planner_coach_all_read" on public.planner_state for select using (public.is_coach() and public.is_registered_player(user_id));
create policy "planner_coach_all_insert" on public.planner_state for insert with check (public.is_coach() and public.is_registered_player(user_id));
create policy "planner_coach_all_update" on public.planner_state for update using (public.is_coach() and public.is_registered_player(user_id)) with check (public.is_coach() and public.is_registered_player(user_id));

`+SQL10.split("\n").slice(3).join("\n")+``;

/* Ernährungsplan → Planner-Woche: die Nutrition-App rechnet die Essenszeiten selbst (verstecktes iframe) */
let nutReady=null;
function nutApi(){if(nutReady)return nutReady;nutReady=new Promise((res,rej)=>{const f=$("nutFrame");let n=0;const chk=()=>{try{const w=f.contentWindow;if(w&&typeof w.czExport==="function"){res(w);return}}catch(e){}if(++n>150){nutReady=null;rej(new Error("Nutrition lädt nicht"));return}setTimeout(chk,100)};f.src="../";f.onload=chk});return nutReady}
async function sendAll(){const btn=$("sendAll"),errEl=$("sendErr");btn.disabled=true;errEl.textContent="";const p=players.find(x=>x.player_id===sel),first=pname(p).split(" ")[0];
  const pid=$("nutSel")?$("nutSel").value:"";const S=trSessions();
  const want=[...document.querySelectorAll("[data-sid]")].filter(c=>c.checked).map(c=>c.dataset.sid);
  const place={};document.querySelectorAll("[data-pd]").forEach(s=>{const id=s.dataset.pd,t=document.querySelector(`[data-pt="${CSS.escape(id)}"]`);place[id]={d:s.value,t:t?t.value:""}});
  const h=hub();h[sel]={plan:pid,place};setHub(h);
  const done=[],errs=[];const now=new Date().toISOString();
  /* nur Einheiten mit gewähltem Tag werden im Plan (neu) eingetragen; von Hand eingetragene bleiben unberührt */
  const gp=want.map(sid=>{const x=S.find(z=>z.id===sid),pl=place[sid];return x&&pl&&pl.d&&toM(pl.t)!=null?{d:pl.d,s:pl.t,t:x.t||"Gym"}:null}).filter(Boolean);
  const gyms={titles:gp.map(g=>g.t),place:gp};
  if(!pid&&gyms.place.length)errs.push("Gym-Einheiten im Plan: zuerst oben einen Plan wählen – die Einheiten werden in seinen Plan eingetragen.");
  try{
    /* 1. Plan (Woche mit Schule, Trainings, Gym, Schlaf und – falls eingeschaltet – Essen) */
    if(pid){btn.textContent="Plan wird vorbereitet …";let exp=null;try{const w=await nutApi();exp=w.czExport(pid,gyms)}catch(e){errs.push("Plan: "+e.message)}
      if(exp){const r=await sb.from("nutrition_state").upsert({user_id:sel,coach_id:user.id,data:exp.obj,updated_at:now});if(r.error)errs.push(missing(r.error)?"Plan: zuerst das SQL in Supabase ausführen (siehe oben).":"Plan: "+sbMsg(r.error));else done.push("Plan")}}
    /* 2. Trainings */
    btn.textContent="Trainings werden zugewiesen …";
    const cur=(info[sel]||{}).tr||[],rows=want.map(sid=>S.find(x=>x.id===sid)).filter(Boolean).map(x=>({coach_id:user.id,player_id:sel,sid:x.id,title:x.t||"Einheit",session:sessPayload(x),updated_at:now}));
    let trErr=null;if(rows.length){const r=await sb.from("assignments").upsert(rows,{onConflict:"coach_id,player_id,sid"});if(r.error)trErr=r.error}
    for(const a of cur.filter(a=>!want.includes(a.sid)&&S.some(x=>x.id===a.sid))){const r=await sb.from("assignments").delete().eq("id",a.id);if(r.error)trErr=r.error}
    if(trErr)errs.push("Trainings: "+sbMsg(trErr));else if(rows.length||cur.length)done.push(`${rows.length} Training${rows.length===1?"":"s"}`);
  }catch(e){errs.push(sbMsg(e))}
  await loadCoach();viewCoach();
  if(done.length)toast(`An ${first} geschickt: ${done.join(", ")}`);
  if(errs.length){const el=$("sendErr");if(el)el.textContent=errs.join(" · ")}}

/* ---------- Ablauf ---------- */
async function route(){if(!user){viewLogin();return}
  try{const r=await sb.rpc("is_coach");isCoach=!r.error&&r.data===true}catch(e){isCoach=false}
  if(window.CZW)CZW.attach(sb,user);
  /* Coach-Kennzeichen für die Navigation (zeigt «Planung» in allen Apps) */
  try{if(isCoach)localStorage.setItem("cz-coach","1");else localStorage.removeItem("cz-coach")}catch(e){}showCoachNav();
  if(isCoach){$("app").innerHTML=`<p class="loading">Spieler werden geladen …</p>`;try{await loadCoach()}catch(e){}viewCoach()}else viewPlayer()}
document.addEventListener("submit",async e=>{if(e.target.id!=="acForm")return;e.preventDefault();
  const {data,error}=await sb.auth.signInWithPassword({email:$("acMail").value.trim(),password:$("acPw").value});if(error){$("acErr").textContent=sbMsg(error);return}user=data.user;cacheUser(user);route()});
document.addEventListener("input",e=>{if(e.target.id==="pq")$("plist").innerHTML=playerList(e.target.value)});
document.addEventListener("click",async e=>{const t=e.target;
  if(t.closest("#acUp")){const f=$("acForm");if(!f.reportValidity())return;const name=$("acName").value.trim();if(!name){$("acErr").textContent="Bitte deinen Namen eintragen, damit dich der Coach findet.";$("acName").focus();return}
    const {data,error}=await sb.auth.signUp({email:$("acMail").value.trim(),password:$("acPw").value,options:{data:{name}}});if(error){$("acErr").textContent=sbMsg(error);return}
    if(!data.session){$("acErr").textContent="Konto erstellt – bitte die E-Mail bestätigen und dann hier anmelden.";return}
    try{await sb.from("profiles").update({name}).eq("id",data.user.id)}catch(_){}user=data.user;cacheUser(user);route();return}
  if(t.closest("#acOut")){await sb.auth.signOut();user=null;cacheUser(null);isCoach=false;try{localStorage.removeItem("cz-coach")}catch(_){}showCoachNav();sel=null;viewLogin();return}
  const pl=t.closest("[data-pl]");if(pl){sel=pl.dataset.pl===sel?null:pl.dataset.pl;viewCoach();const pn=$("panel");if(pn)pn.scrollIntoView({behavior:"smooth",block:"start"});return}
  if(t.closest("#sendAll")){sendAll();return}
  const fa=t.closest("[data-fall]");if(fa){e.preventDefault();const dd=fa.closest("details");if(dd)dd.open=true;const f=fa.dataset.fall;const cbs=[...document.querySelectorAll("[data-sid]")].filter(c=>{const x=trSessions().find(z=>z.id===c.dataset.sid);return x&&(x.folder||"")===f});const on=!cbs.every(c=>c.checked);cbs.forEach(c=>c.checked=on);fa.textContent=on?"Keine wählen":"Alle wählen";return}
  const gf=t.closest("[data-gf]");if(gf){gfilter=gf.dataset.gf;viewCoach();return}
  if(t.closest("#gAdd")){gNew=!gNew;viewCoach();if(gNew&&$("gName"))$("gName").focus();return}
  if(t.closest("#gCreate")){const n=$("gName").value.trim();if(!n){$("gName").focus();return}const r=await sb.from("groups").insert({coach_id:user.id,name:n});if(r.error){toast(gErrMsg(r.error));return}gNew=false;await loadGroups();const g=groups.find(x=>x.name===n);gsel=g?g.id:null;viewCoach();const gp=$("gpanel");if(gp)gp.scrollIntoView({behavior:"smooth",block:"start"});toast(`Gruppe «${n}» erstellt – jetzt Mitglieder wählen`);return}
  const go=t.closest("[data-gopen]");if(go){gsel=gsel===go.dataset.gopen?null:go.dataset.gopen;viewCoach();const gp=$("gpanel");if(gp)gp.scrollIntoView({behavior:"smooth",block:"start"});return}
  if(t.closest("#gSave")){const g=groups.find(x=>x.id===gsel);if(!g)return;const b=t.closest("#gSave");b.disabled=true;$("gErr").textContent="";
    const nm=$("gRen").value.trim(),wm=new Set([...document.querySelectorAll("[data-gm]")].filter(c=>c.checked).map(c=>c.dataset.gm)),ws=new Set([...document.querySelectorAll("[data-gs]")].filter(c=>c.checked).map(c=>c.dataset.gs));
    const soc=$("gSoc").checked;
    try{const upd={};if(nm&&nm!==g.name)upd.name=nm;if(soc!==!!g.social)upd.social=soc;if(Object.keys(upd).length){const r=await sb.from("groups").update(upd).eq("id",g.id);if(r.error)throw r.error}
      let step="Einheiten";try{await setSids(g,new Set([...ws].concat(g.sids.filter(x=>!trSessions().some(s=>s.id===x)))));step="Mitglieder";await setMembers(g,wm)}catch(e2){e2.step=step;throw e2}await refresh(true);toast(`«${nm||g.name}»: ${wm.size} Spieler, ${ws.size} Einheit${ws.size===1?"":"en"}`)}
    catch(e){const m=(e&&e.step?e.step+": ":"")+gErrMsg(e);await refresh(true);const el=$("gErr");if(el)el.textContent=m}return}
  if(t.closest("#gDel")){const g=groups.find(x=>x.id===gsel);if(!g||!confirm(`Gruppe «${g.name}» löschen? Die Mitglieder verlieren die Einheiten der Gruppe (ausser sie haben sie auch einzeln oder über eine andere Gruppe).`))return;
    try{await revokeSids(g.members,g.sids,g.id);const r=await sb.from("groups").delete().eq("id",g.id);if(r.error)throw r.error;gsel=null;if(gfilter===g.id)gfilter="";await refresh(true);toast(`Gruppe «${g.name}» gelöscht`)}catch(e){toast(gErrMsg(e))}return}
  const gt=t.closest("[data-gtog]");if(gt){const g=groups.find(x=>x.id===gt.dataset.gtog);if(!g)return;gt.disabled=true;const want=new Set(g.members);want.has(sel)?want.delete(sel):want.add(sel);
    try{const r=await setMembers(g,want);await refresh(true);toast(r.add.length?`In «${g.name}» aufgenommen${g.sids.length?` – ${g.sids.length} Einheit${g.sids.length===1?"":"en"} zugewiesen`:""}`:`Aus «${g.name}» entfernt`)}catch(e){toast(gErrMsg(e));await refresh(true)}return}
  if(t.closest("#copyStart")){const l=location.origin+location.pathname;try{await navigator.clipboard.writeText(l);toast("Link kopiert – jetzt den Spielern schicken")}catch(_){prompt("Link kopieren:",l)}return}
  if(t.closest("#copySqlW")){try{await navigator.clipboard.writeText($("sqlW").textContent);toast("SQL kopiert")}catch(_){toast("Bitte den Text markieren und kopieren")}return}
  if(t.closest("#copySql")){const txt=t.closest("#copySql").dataset.sql==="10"?SQL10:SQL;try{await navigator.clipboard.writeText(txt);toast("SQL kopiert")}catch(_){const r=document.createRange();r.selectNodeContents($("sqlTxt"));getSelection().removeAllRanges();getSelection().addRange(r)}return}
  if(t.closest("#reload")){location.reload();return}});
/* Spieler per Drag & Drop in eine Gruppe ziehen: aus Gruppe A nach B = verschieben, aus «Ohne Gruppe» = aufnehmen, nach «Ohne Gruppe» = aus Gruppe A nehmen */
let dragP=null;
document.addEventListener("dragstart",e=>{const b=e.target.closest&&e.target.closest("[data-drag]");if(!b)return;dragP={pid:b.dataset.drag,from:b.dataset.from||"-"};b.classList.add("dragging");
  try{e.dataTransfer.setData("text/plain",dragP.pid);e.dataTransfer.effectAllowed="move"}catch(_){}});
document.addEventListener("dragend",e=>{document.querySelectorAll(".dragging,.over").forEach(x=>x.classList.remove("dragging","over"));dragP=null});
document.addEventListener("dragover",e=>{if(!dragP)return;const z=e.target.closest&&e.target.closest("[data-drop]");document.querySelectorAll(".over").forEach(x=>{if(x!==z)x.classList.remove("over")});if(!z)return;e.preventDefault();z.classList.add("over")});
document.addEventListener("drop",async e=>{if(!dragP)return;const z=e.target.closest&&e.target.closest("[data-drop]");if(!z)return;e.preventDefault();const {pid,from}=dragP,to=z.dataset.drop;dragP=null;
  document.querySelectorAll(".over,.dragging").forEach(x=>x.classList.remove("over","dragging"));if(to===from)return;
  const p=players.find(x=>x.player_id===pid),who=p?pname(p).split(" ")[0]:"Spieler",gTo=groups.find(g=>g.id===to),gFrom=groups.find(g=>g.id===from);
  try{if(gTo&&!gTo.members.includes(pid)){const w=new Set(gTo.members);w.add(pid);await setMembers(gTo,w)}
    if(gFrom&&gFrom.members.includes(pid)){const w=new Set(gFrom.members);w.delete(pid);await setMembers(gFrom,w)}
    await refresh(true);toast(gTo?`${who} → «${gTo.name}»${gFrom?` (aus «${gFrom.name}» verschoben)`:""}`:`${who} aus «${gFrom?gFrom.name:"Gruppe"}» genommen`)}
  catch(err){toast(gErrMsg(err));await refresh(true)}});
/* Gym-Tag gewählt → Häkchen setzen */
document.addEventListener("change",e=>{const d=e.target.dataset&&e.target.dataset.pd;if(d&&e.target.value){const c=document.querySelector(`[data-sid="${CSS.escape(d)}"]`);if(c)c.checked=true}});
async function init(){try{sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:AKEY}})}catch(e){sb=null}
  if(!sb){$("app").innerHTML=`<h1>CZ Athlete</h1><p class="lead">Die Anmeldung braucht Internet. Bitte später nochmals versuchen.</p>${appCards()}`;return}
  try{const {data}=await sb.auth.getSession();user=data&&data.session?data.session.user:null}catch(e){}
  if(user)cacheUser(user);route()}
{let n=0;const go=()=>{if(window.supabase&&window.supabase.createClient){init();return}if(++n<150)setTimeout(go,100);else $("app").innerHTML=`<h1>CZ Athlete</h1><p class="lead">Keine Verbindung – die Apps funktionieren trotzdem auf diesem Gerät.</p>${appCards()}`};go()}
