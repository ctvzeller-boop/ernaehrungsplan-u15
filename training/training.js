/* Workout (CZ Training) – App-Logik. Übungsdaten: exercises.js (wird vorher geladen). */
/* Übungskarte: Infos, Alternativen, Tauschen */
function shortN(n){return String(n||"").split(" (")[0]}
function moreHTML(it){const e=exById(it.id);const desc=e&&e.b?e.b:"";const info=infoHTML(it.id),vids=vidLinks(it.v);
  const can=!(it.log||[]).length;const f0=famOf(it.id);const alts=can?altsOf(it.id).filter(a=>a!==it.orig&&!(f0&&famOf(a)===f0)):[];
  const back=can&&it.orig&&EXBY[it.orig]?`<button type="button" data-swap="${esc(it.orig)}">↩ Zurück zu ${esc(shortN(EXBY[it.orig].n))}</button>`:"";
  const own=/^c_/.test(it.id)&&exById(it.id);
  if(!info&&!vids&&!desc&&!alts.length&&!back&&!own)return "";
  const lab=[vids?"Video":"",desc?"Ausführung":"",(info||own)?"Infos":"",(alts.length||back)?"Alternative":"",own?"An Coach schicken":""].filter(Boolean);
  return `<details class="more"><summary>${lab.join(" · ")}</summary><div class="morebody">${vids?`<div>${vids}</div>`:""}${desc?`<p class="desc">${esc(desc)}</p>`:""}${info}${(info||own)?exHeatHTML(it.id):""}
    ${alts.length||back?`<div class="alts"><span class="small">Geht nicht oder Material fehlt? Tauschen:</span>${alts.map(a=>`<button type="button" data-swap="${esc(a)}">⇄ ${esc(shortN(EXBY[a].n))}</button>`).join("")}${back}</div>`:""}
    ${own?suggestHTML(it.id):""}</div></details>`}
function swapItem(it,to){const e=EXBY[to];if(!e||(it.log||[]).length)return false;
  if(to===it.orig){delete it.orig;if(it.ob!==undefined){it.b=it.ob;delete it.ob}}else{if(!it.orig){it.orig=it.id;it.ob=it.b||""}it.b=""}
  const g=it.goal;Object.assign(it,{id:e.id,n:e.n,k:e.k,s:e.s,w:e.w,p:e.p,r:e.r,v:(e.v||[]).slice(),kg:""});it.goal="";
  if(g&&goalsFor(it).includes(g))applyGoal(it,g);return true}

/* Vorlagen: [id, Superset mit vorheriger?, Überschreibungen] */
const TPL=[]; /* Vorlagen vorerst entfernt */

const KEY="u15-trainingseinheit-v1";
const SITE="https://ctvzeller-boop.github.io/ernaehrungsplan-u15/training/";
const ST={ok:"geschafft",less:"weniger",more:"mehr"};
let state=load();syncNames(state);
let filter={q:"",load:[],foc:[]};
if(!state.mode)state.mode=window.matchMedia("(max-width:760px)").matches?"train":"edit";

function uid(){return Math.random().toString(36).slice(2,9)}
function esc(s){return String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
function loadOf(id){const e=exById(id);return (e&&e.l)||[]}
function matOf(id){const e=exById(id);return (e&&e.m)||[]}
function fmtMat(m){const opt=m[0]==="?";return m.replace(/^\?/,"").split("|").join(" oder ")+(opt?" (optional)":"")}
function musOf(id){const e=exById(id);return (e&&e.mu)||""}
function infoHTML(id){const mu=musOf(id),ma=matLine(id);return (mu?`<span class="mus">${esc(mu)}</span>`:"")+(ma?`<span class="mat">${esc(ma)}</span>`:"")}
function matLine(id){return matOf(id).map(fmtMat).join(", ")}
function focOf(e){return e.f||CAT2FOC[e.k]||[]}
function nameHTML(n){const m=/^(.*?)\s\((.*)\)$/.exec(n||"");return m?`${esc(m[1])}<span class="de">${esc(m[2])}</span>`:esc(n)}
function howtoHTML(id){const e=exById(id);return e&&e.b?`<details class="howto"><summary>Ausführung</summary><p class="note">${esc(e.b)}</p></details>`:""}
const NOGOAL=[];
/* Isolationsübungen: Maximalkraft macht hier keinen Sinn, nur Volumen */
const NOMAX=["flies","latraise","facepull","curls","pushdown"];
function goalsFor(it){const e=exById(it.id);if(!e)return [];if(GSET[it.id])return GSET[it.id].split(" ");
  if(/^c_/.test(it.id)){if(e.k==="rumpf")return ["rk","ra"];if(e.k==="beine"||e.k==="ober")return isTime(e)?[]:["max","vol","ausd"]}return []}
function goalable(it){return goalsFor(it).length>0}
function perSide(w){const m=/\s*(\/\s*(Seite|Bein)|pro (Seite|Bein))\b.*$/i.exec(w||"");return m?" "+m[0].trim():""}
function applyGoal(it,g){const e=exById(it.id);if(!e)return;
  if(!g){Object.assign(it,{s:e.s,w:e.w,p:e.p,r:e.r});it.goal="";return}
  const G=GOALS[g],O=(GOV[it.id]||{})[g]||{};const t=isTime(e)&&G.tw;
  Object.assign(it,{s:O.s||G.s,w:(O.w||(t?G.tw:G.w))+perSide(e.w),p:O.p||(t?G.tp:G.p),r:O.r!=null?O.r:(t?"":G.r),goal:g})}
function goalHTML(it){if(!goalable(it))return "";const g=it.goal||"";
  return `<div class="goalpick" role="group" aria-label="Trainingsziel ${esc(it.n)}"><span class="eyebrow">Ziel</span>${[["","Standard"]].concat(goalsFor(it).map(k=>[k,GOALS[k].n])).map(([k,n])=>`<button type="button" data-goal="${k}" aria-pressed="${g===k}">${n}</button>`).join("")}</div>`}
/* Vom Coach freigegebene Übungen (für alle) */
var SHARED=[];try{SHARED=JSON.parse(localStorage.getItem("cz-shared")||"[]")}catch(e){SHARED=[]}
function exAll(){const done=new Set(SHARED.map(x=>x.from).filter(Boolean));return EX.concat(SHARED,(state.custom||[]).filter(c=>!done.has(c.id)).map(c=>Object.assign({k:"eigen"},c)))}
function exById(id){return EXBY[id]||SHARED.find(c=>c.id===id)||(state.custom||[]).find(c=>c.id===id)}
function swapVar(it,to){const e=EXBY[to],o=EXBY[it.id];if(!e||!o||to===it.id||(it.log||[]).length)return false;const g=it.goal;
  ["s","w","p","r"].forEach(f=>{if(String(it[f]||"")===String(o[f]||""))it[f]=e[f]||""});
  Object.assign(it,{id:e.id,n:e.n,k:e.k,v:(e.v||[]).slice(),kg:""});
  if(g){if(goalsFor(it).includes(g))applyGoal(it,g);else it.goal=""}return true}
function varHTML(it){const f=famOf(it.id);if(!f)return "";const lock=(it.log||[]).length>0;
  return `<div class="varsw" role="group" aria-label="Variante"><span class="vlab">Variante</span>${f.m.map(([id,l])=>`<button type="button" class="vchip" data-var="${id}" aria-pressed="${id===it.id}"${lock&&id!==it.id?` disabled title="Variante wechseln geht nur vor dem ersten Satz"`:""}>${esc(l)}</button>`).join("")}</div>`}
function itemFrom(e,ss,o){return Object.assign({u:uid(),id:e.id,n:e.n,k:e.k||"eigen",s:e.s||"",w:e.w||"",p:e.p||"",r:e.r||"",b:"",v:(e.v||[]).slice(),ss:!!ss,log:[]},o||{})}
function fromTpl(t){return {id:uid(),t:t.t,a:"",h:t.h||"",items:t.i.map(([id,ss,o])=>itemFrom(EXBY[id],ss,Object.assign({},t.o||{},o||{})))}}
function load(){
  try{const raw=localStorage.getItem(KEY);if(raw){const s=JSON.parse(raw);if(s&&Array.isArray(s.sessions)&&s.sessions.length)return s}}catch(e){}
  const first={id:uid(),t:"Neue Einheit",a:"",h:"",items:[]};return {sessions:[first],active:first.id,custom:[]};
}
/* Lower Abs Routine: früher 1 Satz, jetzt 3 (wie im Video) – bestehende Einheiten nachziehen */
function fixItem(it){if(it&&it.id==="lowerabs"&&String(it.s||"")==="1"&&(!it.w||it.w==="wie im Video")){it.s="3";it.w="1 Runde";if(!it.p)it.p="60 s"}return it}
/* ersetzte Standard-Videos: in gespeicherten Einheiten automatisch aktualisieren */
function syncNames(st){const OLDV={"https://youtu.be/5hyI0OuMSXI":1,"https://youtu.be/onUcwAbmZF8":1};(st.sessions||[]).forEach(se=>(se.items||[]).forEach(it=>{if(EXBY[it.id]){it.n=EXBY[it.id].n;if((!it.v||!it.v.length||(it.v.length===1&&OLDV[it.v[0]]))&&(EXBY[it.id].v||[]).length)it.v=EXBY[it.id].v.slice()}fixItem(it)}))}
function save(){state.upd=Date.now();try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}cloudSave();sbQueue()}
/* Nur in Claude: Einheiten, Verlauf und Bilder zusätzlich in der Datenbank des Artifacts speichern (geräteübergreifend).
   Auf GitHub Pages gibt es window.claude nicht – dort bleibt alles wie bisher im Browser. */
let cloud=null,cloudReady=false,cloudT=null;const cloudLast={};
function cloudParts(){const {hist,imgs,...main}=state;return {main,hist:hist||[],imgs:imgs||{}}}
function cloudSave(){if(!cloud||!cloudReady)return;clearTimeout(cloudT);cloudT=setTimeout(async()=>{const parts=cloudParts();
  for(const k of Object.keys(parts)){const j=JSON.stringify(parts[k]);if(j===cloudLast[k])continue;
    if(j.length>250000){if(k!=="imgs")flash("Zu viele Daten für den Claude-Speicher – im Browser gespeichert.");continue}
    try{await cloud.doc("coach/"+k).set({j,at:Date.now()});cloudLast[k]=j}catch(e){}}},800)}
async function cloudInit(){
  if(!(window.claude&&claude.use))return;let db=null;try{db=await claude.use("db")}catch(e){}if(!db)return;cloud=db;
  try{const [m,h,i]=await Promise.all(["main","hist","imgs"].map(k=>db.doc("coach/"+k).get()));
    if(m.exists){const main=JSON.parse(m.data().j);if(main&&Array.isArray(main.sessions)&&main.sessions.length){
        const mode=state.mode;state=Object.assign(main,{hist:h.exists?JSON.parse(h.data().j):[],imgs:i.exists?JSON.parse(i.data().j):{}});
        state.mode=main.mode||mode;syncNames(state);
        const p=cloudParts();for(const k in p)cloudLast[k]=JSON.stringify(p[k]);
        try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}renderCustom();renderAll()}}
    cloudReady=true;if(!m.exists)cloudSave();
    /* Einheiten, die Claude für dich abgelegt hat (Links aus dem Chat) */
    const inbox=await db.collection("inbox").get();state.imported=state.imported||{};
    for(const d of inbox.docs){const c=codeFrom("#e="+String((d.data()||{}).code||""));if(c&&!state.imported[c])await importCode(c)}
  }catch(e){cloudReady=true}}
function cur(){return state.sessions.find(s=>s.id===state.active)||state.sessions[0]}
function rmItem(c,u){const i=c.items.findIndex(x=>x.u===u);if(i<0)return;const [it]=c.items.splice(i,1);const ss0=c.items[0]&&c.items[0].ss;if(c.items[0])c.items[0].ss=false;save();renderItems();renderBar();renderProgress();
  undoToast(`${shortN(it.n)} entfernt`,()=>{if(c.items[0]&&i===0)c.items[0].ss=!!ss0;c.items.splice(i,0,it);save();renderItems();renderBar();renderProgress()})}
function askChoice(title,text,choices){return new Promise(res=>{const m=document.getElementById("choiceModal");document.getElementById("choiceTitle").textContent=title;document.getElementById("choiceText").textContent=text||"";
  document.getElementById("choiceList").innerHTML=choices.map((c,i)=>`<button type="button" class="${c.cls||""}" data-ch="${i}"><b>${esc(c.label)}</b>${c.sub?`<small>${esc(c.sub)}</small>`:""}</button>`).join("");
  const done=k=>{m.hidden=true;m.onclick=null;res(k)};m.onclick=e=>{if(e.target===m||e.target.closest("[data-close]")){done(null);return}const b=e.target.closest("[data-ch]");if(b)done(choices[+b.dataset.ch].key)};
  m.hidden=false;const f=m.querySelector("[data-ch]");if(f)f.focus()})}
function undoToast(msg,fn){let t=document.getElementById("undoToast");if(!t){t=document.createElement("div");t.id="undoToast";t.className="undotoast";t.setAttribute("role","status");document.body.appendChild(t)}
  t.innerHTML=`<span>${esc(msg)}</span><button type="button">↩ Rückgängig</button>`;t.hidden=false;clearTimeout(undoToast.t);
  t.querySelector("button").onclick=()=>{t.hidden=true;clearTimeout(undoToast.t);fn();flash("Wiederhergestellt")};undoToast.t=setTimeout(()=>{t.hidden=true},6000)}
function flash(msg){document.querySelectorAll(".status").forEach(s=>{s.textContent=msg});clearTimeout(flash.t);flash.t=setTimeout(()=>document.querySelectorAll(".status").forEach(s=>s.textContent=""),2600)}

function labels(items){
  const out=[];let g=-1,n=0;const size=[];
  items.forEach((it,i)=>{if(i===0||!it.ss){g++;n=0}n++;out.push([g,n]);size[g]=n});
  return out.map(([g,n])=>{const L=g<26?String.fromCharCode(65+g):"Z"+g;return size[g]>1?L+n:L});
}
function vidLinks(v){return (v||[]).map((u,i)=>{const lab=`▶ Video${v.length>1?" "+(i+1):""}`;const y=ytId(u);
  return y?`<button type="button" class="vid" data-yt="${esc(y)}"${/shorts\//.test(u)?' data-short="1"':""} data-url="${esc(u)}">${lab}</button>`:`<a class="vid" href="${esc(u)}" target="_blank" rel="noopener">${lab}</a>`}).join(" ")}
const vidModal=document.getElementById("vidModal");
function openVid(id,short,url){const w=document.getElementById("vidWrap");w.className="vidwrap"+(short?" short":"");
  w.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&playsinline=1&rel=0&modestbranding=1" title="Video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  document.getElementById("vidExt").href=url||("https://youtu.be/"+id);vidModal.hidden=false}
function closeVid(){vidModal.hidden=true;document.getElementById("vidWrap").innerHTML=""}
vidModal.addEventListener("click",e=>{if(e.target===vidModal||e.target.closest("[data-close]"))closeVid()});
const LB=0.45359237;
function r1(x){return Math.round(x*10)/10}
function numOf(v){const m=/^\s*(\d+(?:[.,]\d+)?)\s*$/.exec(String(v||""));return m?parseFloat(m[1].replace(",",".")):null}
/* «50 lbs» / «50 lb» im Text direkt in kg umrechnen */
function lbsToKgTxt(v){const m=/^\s*(\d+(?:[.,]\d+)?)\s*(lbs?|pfund)\s*$/i.exec(String(v||""));return m?String(r1(parseFloat(m[1].replace(",","."))*LB)):v}
function kgTxt(k){k=String(k||"").trim();return !k?"":/^\d+([.,]\d+)?$/.test(k)?k+" kg":k}
function rirTxt(r){r=String(r||"").trim();return !r?"":/^0$/.test(r)?"bis zum Muskelversagen":`noch ${r} Wdh im Tank`}
function doseT(e){if(isChallId(e.id))return challDose(e.id);if(e.k==="cardio")return [e.w,e.p&&("Pause "+e.p)].filter(Boolean).join(" · ");return [e.s&&e.w?`${e.s} × ${e.w}`:(e.w||e.s),kgTxt(e.kg),e.p&&("Pause "+e.p),rirTxt(e.r)].filter(Boolean).join(" · ")}
function dose(e){return [e.s&&e.w?`${e.s} × ${e.w}`:(e.w||e.s),kgTxt(e.kg),e.p&&("Pause "+e.p),e.r&&("RIR "+e.r)].filter(Boolean).join(" · ")}

/* Sätze */
function baseSets(it){const m=String(it.s||"").match(/\d+/g);return m?+m[m.length-1]:0}
function plannedSets(it){return baseSets(it)+(it.xs||0)}
function isTime(it){if(it&&isChallId(it.id))return CHAL[it.id].m==="hold";return /\d\s*(s|Sek|Min)\b/i.test(it.w||"")}
function unitOf(it){const m=/\d\s*(s|Sek\.?|Min\.?)(?=\s|$|\/)/i.exec(it.w||"");return m?m[1]:""}
function planShort(it){return String(it.w||"").replace(/\(.*?\)/g,"").replace(/\s*(\/\s*(Seite|Bein)|pro (Seite|Bein)).*$/i,"").replace(/\s*Sprünge?$/,"").trim()||"✓"}
function setVal(it,e){if(e.ch)return chTxt(e.ch);if(e.c)return cardioTxt(e.c,true)||"✓";const v=(e.v||"").trim();if(!v)return planShort(it);const u=unitOf(it);return u&&/^\d+([.,]\d+)?$/.test(v)?`${v} ${u}`:v}
function totals(c){let done=0,plan=0;c.items.forEach(it=>{const p=plannedSets(it),d=(it.log||[]).length;if(it.skip&&!d)return;if(it.opt&&!d)return;plan+=p;done+=Math.min(d,p||d)});return {done,plan}}

/* Bilder: eigenes Bild > Bilder aus dem PDF > Vorschaubild des Videos */
function ytId(u){const m=/(?:youtu\.be\/|shorts\/|[?&]v=)([A-Za-z0-9_-]{11})/.exec(u||"");return m?m[1]:null}
function imgsFor(id,v){
  const own=(state.imgs||{})[id];if(own)return {src:[own],k:"own"};
  if(PDFIMG[id])return {src:Array.from({length:PDFIMG[id]},(_,i)=>`img/${id}-${i+1}.jpg`),k:"pdf"};
  const e=exById(id);const vids=(v&&v.length?v:(e&&e.v)||[]);const y=vids.map(ytId).find(Boolean);
  return y?{src:[`https://i.ytimg.com/vi/${y}/mqdefault.jpg`],k:"yt"}:{src:[],k:""};
}
function thumbHTML(id,name,v){const im=imgsFor(id,v);
  return im.src.length?`<button type="button" class="thumb" data-show="${esc(id)}" aria-label="Bild und Ausführung: ${esc(name)}"><img src="${esc(im.src[0])}" alt="" loading="lazy" onerror="this.parentNode.classList.add('none');this.parentNode.textContent='＋';"></button>`
   :`<button type="button" class="thumb none" data-show="${esc(id)}" aria-label="Bild und Ausführung: ${esc(name)}">＋</button>`}

/* Modus */
function setMode(m){if(m!=="stats"&&statsView){statsView=null;statSel=null}if(m==="coach")setTimeout(openCoach,0);if(m==="stats"&&sbUser&&!isCoach)setTimeout(loadMyGroups,0);state.mode=m;save();document.body.dataset.mode=m;document.querySelectorAll("[data-mode]").forEach(b=>{if(b.tagName==="BUTTON")b.setAttribute("aria-pressed",String(b.dataset.mode===m))});renderAll()}

/* Einheiten-Leiste */
/* Ordner für Einheiten (z. B. «U15», «Finn», «Ich») */
var folderSel=null;try{folderSel=localStorage.getItem("cz-folder")}catch(e){}
function folders(){const set=new Set(state.folders||[]);state.sessions.forEach(x=>{if(x.folder)set.add(x.folder)});return [...set].sort((a,b)=>a.localeCompare(b,"de"))}
function setFolder(f){folderSel=f;try{f?localStorage.setItem("cz-folder",f):localStorage.removeItem("cz-folder")}catch(e){}}
function renderFolders(){const el=document.getElementById("folderBar");const F=folders();if(folderSel&&folderSel!=="__none"&&!F.includes(folderSel))setFolder(null);
  const none=state.sessions.some(x=>!x.folder);
  el.innerHTML=(F.length||state.mode==="edit")?`<button type="button" class="cat" data-folder="" aria-pressed="${!folderSel}">Alle</button>${F.map(f=>`<button type="button" class="cat" data-folder="${esc(f)}" aria-pressed="${folderSel===f}">${esc(f)} <small>${state.sessions.filter(x=>x.folder===f).length}</small></button>`).join("")}${F.length&&none?`<button type="button" class="cat" data-folder="__none" aria-pressed="${folderSel==="__none"}">Ohne Ordner</button>`:""}
    <button type="button" class="cat addf edit-only" id="newFolder" data-folderdrop="__new">＋ Ordner</button>${F.length?`<span class="dragtip edit-only" style="margin-top:0">Tipp: Einheit nach oben auf einen Ordner ziehen</span>`:""}${folderSel&&folderSel!=="__none"?`<button type="button" class="linkbtn edit-only" id="renFolder">Umbenennen</button><button type="button" class="linkbtn edit-only" id="delFolder" style="color:var(--warn)">Ordner löschen</button>`:""}`:"";}
function renderBar(){renderFolders();
  const s=state.sessions.filter(x=>!folderSel||(folderSel==="__none"?!x.folder:x.folder===folderSel)||x.id===state.active);
  document.getElementById("sessionBar").innerHTML=s.map(x=>{const t=totals(x);return `<button type="button" class="stab${x.free?" free":""}" data-sess="${x.id}" aria-pressed="${x.id===state.active}"><span>${esc(x.t||"Ohne Titel")}</span><small>${state.mode==="train"&&t.plan?`${t.done}/${t.plan}`:x.items.length}</small></button>`}).join("")+
   `<button type="button" id="newSess" class="edit-only" style="flex:none">+ Neue Einheit</button>
    ${TPL.length?"":"<!--"}<select id="tplPick" class="tplpick edit-only" aria-label="Neue Einheit aus Vorlage"><option value="">Aus Vorlage …</option>${TPL.map((t,i)=>`<option value="${i}">${esc(t.t)}</option>`).join("")}</select>${TPL.length?"":"-->"}`;
  const a=document.querySelector(".stab[aria-pressed=true]"),bar=document.getElementById("sessionBar");if(a&&bar.scrollWidth>bar.clientWidth)bar.scrollLeft=Math.max(0,a.offsetLeft-bar.offsetLeft-(bar.clientWidth-a.offsetWidth)/2);
}

/* Einheit: Kopf */
function renderHead(){const c=cur();const el=document.getElementById("sessHead");
  if(state.mode==="edit"){
    el.innerHTML=`<div class="sesshead">
      <div class="field"><label class="small" for="sTitle">Einheit</label><input type="text" id="sTitle" data-sf="t" value="${esc(c.t)}" placeholder="z. B. Oberkörper Kraft"></div>
      <div class="field"><label class="small" for="sAth">Athlet/in</label><input type="text" id="sAth" data-sf="a" value="${esc(c.a)}" placeholder="Name"></div>
      <div class="field"><label class="small" for="sFolder">Ordner</label><select id="sFolder"><option value="">Ohne Ordner</option>${folders().map(f=>`<option value="${esc(f)}"${c.folder===f?" selected":""}>${esc(f)}</option>`).join("")}<option value="__new">＋ Neuer Ordner …</option></select></div>
      <div class="field full"><label class="small" for="sNotes">Hinweise (Aufwärmen, Ablauf, Ziel)</label><textarea id="sNotes" data-sf="h" rows="2" placeholder="z. B. 10 Min. aufwärmen, Supersets abwechselnd ausführen">${esc(c.h)}</textarea></div>
    </div><div class="summary" id="summary" style="margin-top:10px"></div>
    <div class="goalpick" id="goalAll" role="group" aria-label="Ziel für alle passenden Übungen" style="margin-top:10px"><span class="eyebrow" title="Setzt das Ziel bei allen Übungen, für die es passt.">Alle passenden Übungen</span><button type="button" data-goal="max">Maximalkraft</button><button type="button" data-goal="vol">Volumen</button><button type="button" data-goal="pow">Schnellkraft</button><button type="button" data-goal="ausd">Kraftausdauer</button><button type="button" data-goal="rk">Rumpfkraft</button><button type="button" data-goal="ra">Rumpfausdauer</button><button type="button" data-goal="">Standard</button></div>`;
    renderSummary();
  }else{
    el.innerHTML=`<div style="display:flex;flex-direction:column;gap:8px">
      ${c.a?`<div class="eyebrow">${esc(c.a)}</div>`:""}<h2 class="stitle">${esc(c.t||"Trainingseinheit")}</h2>
      ${c.h?`<p class="snotes">${esc(c.h)}</p>`:""}
      ${sessMat(c).length?`<p class="matlist"><b>Material:</b> ${esc(sessMat(c).join(", "))}</p>`:""}
      <div id="doneSlot"></div>
      <div class="progress" id="progress"></div></div>`;
    renderProgress();
  }
}
function sessMat(c){const out=[];c.items.forEach(it=>matOf(it.id).forEach(m=>{if(m[0]==="?")return;const f=fmtMat(m);if(!out.includes(f))out.push(f)}));
  /* «A oder B» weglassen, wenn A oder B ohnehin gebraucht wird */
  return out.filter(f=>!(f.includes(" oder ")&&f.split(" oder ").some(x=>out.includes(x))))}
function doneCardHTML(){const c=cur();if(c.items.some(it=>(it.log||[]).length))return "";const h=lastSessHist(c);if(!h||Date.now()-h.d>36*3600e3)return "";
  let n=0;h.items.forEach(x=>n+=x.log.length);
  return `<div class="donecard" id="doneCard"><div><b>✓ Training gespeichert</b><span>${new Date(h.d).toLocaleDateString("de-CH")} · ${n} Sätze · alle Details unter «Stats»</span></div><span class="donebtns"><button type="button" data-heatlast="1">🔥 Muskel-Heatmap</button><button type="button" class="primary" data-sendlast="1">Ergebnis an Coach senden</button></span></div>`}
function renderProgress(){const sb=document.getElementById("saveSessBtn");if(sb)sb.hidden=!(cur().free&&cur().items.length);const el=document.getElementById("progress");if(!el)return;const t=totals(cur());
  const dc=document.getElementById("doneSlot");if(dc)dc.innerHTML=doneCardHTML();
  const pct=t.plan?Math.round(100*t.done/t.plan):0;
  el.innerHTML=`<div class="progline"><span class="eyebrow">Fortschritt</span><span><b>${t.done}</b> von ${t.plan} Sätzen${t.plan&&t.done>=t.plan?" · fertig":""}</span></div><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${t.plan}" aria-valuenow="${t.done}" aria-label="Erledigte Sätze"><i style="width:${pct}%"></i></div>`}
function renderSummary(){const el=document.getElementById("summary");if(!el)return;const c=cur();const groups=new Set(labels(c.items).map(l=>l[0])).size;
  const vids=c.items.filter(i=>i.v&&i.v.length).length;
  const mats=sessMat(c);const onlyKw=c.items.length&&c.items.every(it=>loadOf(it.id).includes("kw"));
  el.innerHTML=c.items.length?`<span><b>${c.items.length}</b> Übungen</span><span><b>${groups}</b> Blöcke</span><span><b>${vids}</b> mit Video</span>${onlyKw?`<span>✓ alles mit Körpergewicht möglich</span>`:""}${mats.length?`<span style="flex-basis:100%">Material: <b>${esc(mats.join(", "))}</b></span>`:""}`:"";}

/* Einheit: Übungen */
/* Verlauf: abgeschlossene Trainings, pro Übung abrufbar */
let statsView=null,coachPlayers=[];
function hist(){return statsView?statsView.hist:(state.hist||(state.hist=[]))}
function histFor(id){const out=[];hist().forEach(h=>h.items.forEach(x=>{if(x.id===id&&x.log&&x.log.length)out.push({d:h.d,t:h.t,log:x.log,w:x.w})}));return out.sort((a,b)=>b.d-a.d)}
function lastFor(id){return histFor(id)[0]||null}
function fmtDate(ms){return new Date(ms).toLocaleDateString("de-CH",{day:"2-digit",month:"2-digit"})}
function fmtDateY(ms){return new Date(ms).toLocaleDateString("de-CH",{day:"2-digit",month:"2-digit",year:"2-digit"})}
/* Total einer Übung: Wiederholungen (oder Sekunden/Minuten) aller Sätze. Leerer Satz = Plan (z. B. «10»);
   bei Plan-Spanne «8–10» zählt die untere Zahl und das Total wird mit «≈» markiert. Volumen = Σ kg × Wdh. */
function repTotal(y){if(isSimpleId(y.id)||isCardioId(y.id)||isChallId(y.id))return null;let sum=0,n=0,approx=false,vol=0;
  (y.log||[]).forEach(z=>{if(z.c)return;let v=String(z.v||"").trim(),est=false;if(!v){v=planShort(y);est=true}
    const m=/^(\d+(?:[.,]\d+)?)\s*(?:[-–]\s*(\d+))?/.exec(v);if(!m)return;const x=parseFloat(m[1].replace(",","."));if(m[2]&&est)approx=true;
    sum+=x;n++;const kg=parseFloat(String(z.kg||"").replace(",","."));if(kg>0&&!unitOf(y))vol+=kg*x});
  if(!n)return null;const u=unitOf(y),side=/(\/\s*(Seite|Bein)|pro (Seite|Bein))/i.test(y.w||"");
  return {sum:Math.round(sum*10)/10,approx,vol:Math.round(vol),u:/^s|sek/i.test(u)?"s":/^min/i.test(u)?"min":"",side}}
function totTxt(t){if(!t)return "";const v=t.u==="s"?(t.sum>=90?`${Math.floor(t.sum/60)}:${String(Math.round(t.sum%60)).padStart(2,"0")} Min.`:`${t.sum} s`):t.u==="min"?`${t.sum} Min.`:`${t.sum} Wdh`;
  return (t.approx?"≈ ":"")+v+(t.side?" pro Seite":"")}
function setTxt(e,w){if(e.ch)return chTxt(e.ch);if(e.c)return cardioTxt(e.c)||"erledigt";const v=(e.v||"").trim()||String(w||"").replace(/\(.*?\)/g,"").replace(/\s*(\/\s*(Seite|Bein)|pro (Seite|Bein)).*$/i,"").trim();return v+(e.kg?" @ "+kgTxt(e.kg)+(e.lbs?` (${e.lbs} lbs)`:""):"")}
function lastHTML(it){if(isSimple(it))return "";const l=lastFor(it.id);if(!l)return "";
  return `<div class="lasttime"><span class="eyebrow">Letztes Mal · ${fmtDate(l.d)}</span><span>${l.log.map(e=>`<b class="lt-${e.st}">${esc(setTxt(e,l.w))}</b>`).join(" ")}</span></div>`}
/* kleine Verlaufskurve rechts neben der Übung; Tipp darauf zeigt den grossen Verlauf */
function miniSpark(id){if(isSimpleId(id)||isCardioId(id))return "";const S=seriesFor(id);if(S.length<1)return "";const k=S.some(x=>x.kgs.some(v=>v!==null))?"kgs":"reps";
  const v=S.flatMap(x=>x[k]).filter(x=>x!==null);if(!v.length)return "";
  const W=96,H=40,P=5;let mn=Math.min(...v),mx=Math.max(...v);if(mn===mx){mn-=1;mx+=1}
  const X=i=>v.length===1?W/2:P+i*(W-2*P)/(v.length-1),Y=x=>H-P-(x-mn)/(mx-mn)*(H-2*P);let segs="";
  for(let q=1;q<v.length;q++)segs+=`<line class="seg ${trendCls(v[q-1],v[q])}" x1="${X(q-1)}" y1="${Y(v[q-1])}" x2="${X(q)}" y2="${Y(v[q])}" style="stroke-width:2.5"/>`;
  const lv=v[v.length-1];
  return `<button type="button" class="minispark" data-spark="${esc(id)}" aria-expanded="false" aria-label="Verlauf vergrössern"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${segs}<circle cx="${X(v.length-1)}" cy="${Y(lv)}" r="3.5" fill="var(--ink)"/></svg><span>${Math.round(lv*10)/10}${k==="kgs"?" kg":""}</span></button>`}
function chartDetails(id,open){return !isSimpleId(id)&&!isCardioId(id)&&histFor(id).length?`<details class="chartdet"${open?" open":""}><summary>Verlauf anzeigen</summary>${chartHTML(id)}</details>`:""}
/* Gewicht vom letzten Mal: gleicher Satz, sonst letzter Satz mit Gewicht; zuerst abgeschlossene Trainings, dann offene Sätze in anderen Einheiten */
function prevKg(it,idx){for(const h of histFor(it.id)){const l=h.log;if(l[idx]&&l[idx].kg)return l[idx].kg;const w=[...l].reverse().find(x=>x.kg);if(w)return w.kg}
  for(const se of state.sessions)for(const x of se.items){if(x===it||x.id!==it.id)continue;const w=[...(x.log||[])].reverse().find(y=>y.kg);if(w)return w.kg}
  return ""}
function bestKg(log){let m=null;log.forEach(e=>{const k=parseFloat(String(e.kg||"").replace(",","."));if(!isNaN(k)&&(m===null||k>m))m=k});return m}
function finishTraining(){const c=cur();const items=c.items.filter(it=>(it.log||[]).length).map(it=>({id:it.id,n:it.n,s:it.s,w:it.w,p:it.p,r:it.r,ss:!!it.ss,log:it.log.map(e=>Object.assign({},e))}));
  if(!items.length){flash("Noch keine Sätze erfasst.");return}
  hist().push({d:Date.now(),sid:c.id,t:c.t,items});c.items.forEach(it=>{it.log=[];it.xs=0});if(c.free){c.items=[];c.t="Freies Training"}else{c.items=c.items.filter(it=>!it.temp);c.items.forEach(it=>{delete it.added;delete it.skip});if(c.items[0])c.items[0].ss=false}save();renderAll();flash(`Gespeichert ✓ – ${items.length} Übungen im Verlauf`);
  const dc=document.getElementById("doneCard");if(dc)dc.scrollIntoView({block:"center",behavior:"smooth"});
  try{openHeat(hist().length-1)}catch(e){}}
/* Aufwärmen & Mobilität: nur «erledigt», keine Werte und keine Stats */
/* Cardio: Dauer, Distanz, Watt, Höhenmeter, kcal statt Wdh/Gewicht */
const CF=[["min","Dauer","Min"],["km","Distanz","km"],["w","Watt (Ø)","W"],["hm","Höhenmeter","Hm"],["kcal","Kalorien","kcal"]];
function isCardioId(id){const e=exById(id);return !!e&&e.k==="cardio"}
function isCardio(it){return it.k==="cardio"||isCardioId(it.id)}
function cardioTxt(c,short){if(!c)return "";const p=CF.filter(([k])=>c[k]!=null&&c[k]!=="").map(([k,,u])=>`${c[k]} ${u}`);return (short?p.slice(0,2):p).join(" · ")}
function isSimpleId(id){const e=exById(id);return !!e&&e.k==="warm"}
function isSimple(it){return isSimpleId(it.id)||it.k==="warm"}
function simpleSetsHTML(it){const log=it.log||[],p=Math.max(1,plannedSets(it));const done=log.length>=p;
  const boxes=log.map((e,j)=>`<button type="button" class="setbox ok" data-edit="${j}" aria-label="Erledigt. Zum Rückgängigmachen tippen">✓</button>`).join("");
  const todo=Array.from({length:Math.max(0,p-log.length)},()=>`<span class="setbox todo" aria-hidden="true">✓</span>`).join("");
  return `<div class="sets">${p>1?boxes+todo:""}${done?`<span class="donetag">✓ Erledigt</span>${p<=1?`<button type="button" class="linkbtn" data-edit="0">Rückgängig</button>`:""}`:`<button type="button" class="setbtn" data-log="1">✓ ${p>1?`Runde ${log.length+1} von ${p} erledigt`:"Erledigt"}</button>`}</div>`}
/* Total aller Sätze (leer eingetragen = unterer Planwert) */
function totalOf(it,log){let t=0,n=0;const r=planRange(it.w);(log||[]).forEach(e=>{let v=numV(e.v);if(v===null&&r&&isFinite(r.mn))v=r.mn;if(v!==null){t+=v;n++}});return n?Math.round(t*10)/10:null}
function totalHTML(it,log){if(isCardio(it)){const t={};let wn=0,ws=0;(log||[]).forEach(e=>{const c=e.c||{};CF.forEach(([k])=>{const v=numOf(c[k]);if(v===null)return;if(k==="w"){ws+=v;wn++}else t[k]=(t[k]||0)+v})});if(wn)t.w=Math.round(ws/wn);
    const txt=cardioTxt(Object.fromEntries(Object.entries(t).map(([k,v])=>[k,r1(v)])));return (log||[]).length>1&&txt?`<p class="totreps">Total: <b>${esc(txt)}</b></p>`:""}const t=totalOf(it,log);if(t===null)return "";const time=isTime(it);const u=time?(unitOf(it)||"s").replace(/\.$/,""):"Wdh";const side=perSide(it.w);
  return `<p class="totreps">Total: <b>${t} ${esc(u)}</b>${side?` <span>${esc(side)}</span>`:""}</p>`}
function setsHTML(it){
  if(isChallId(it.id))return challSetsHTML(it);
  if(isSimple(it))return simpleSetsHTML(it);
  const log=it.log||[],p=plannedSets(it);
  const boxes=log.map((e,j)=>`<button type="button" class="setbox ${e.st}" data-edit="${j}" aria-label="Satz ${j+1}: ${esc(setVal(it,e))}${e.kg?", "+esc(kgTxt(e.kg)):""}, ${ST[e.st]}. Ändern"><span class="sv">${e.pr?`<span class="fire" aria-label="Bestwert">🏆</span>`:e.st==="more"?`<span class="fire" aria-hidden="true">🔥</span>`:""}${esc(setVal(it,e))}</span>${e.kg?`<small>${esc(kgTxt(e.kg))}</small>`:""}</button>`).join("");
  /* offene Sätze sind selbst die Buttons: Antippen öffnet den nächsten Satz */
  const n=log.length+1;
  const todo=Array.from({length:Math.max(0,p-log.length)},(_,j)=>`<button type="button" class="setbox todo${j===0?" next":""}" data-log="1"${j?` tabindex="-1"`:""} aria-label="Satz ${n} eintragen (Plan ${esc(planShort(it))})">${esc(planShort(it))}</button>`).join("");
  const addrm=`<button type="button" class="setbox addset" data-addset="1" aria-label="Satz hinzufügen">＋ Satz</button>${(it.xs||0)>0&&p>log.length?`<button type="button" class="setbox addset" data-rmset="1" aria-label="Zusätzlichen Satz entfernen">−</button>`:""}`;
  return `<div class="sets">${boxes}${todo}${addrm}</div>${totalHTML(it,log)}`;
}
var openMore;
document.addEventListener("toggle",e=>{const d=e.target;if(d.matches&&d.matches("details.imore")){openMore=openMore||new Set();d.open?openMore.add(d.dataset.more):openMore.delete(d.dataset.more)}},true);
function renderItems(focusSel){
  const c=cur(),lab=labels(c.items);const el=document.getElementById("items");const train=state.mode==="train";
  if(!c.items.length){el.innerHTML=`<div class="emptysess">${train?(c.free?"Freies Training: Tippe unten auf <b>＋ Übung hinzufügen</b> und wähle deine erste Übung. Danach einfach Sätze eintragen und die nächste Übung hinzufügen.":"Diese Einheit ist noch leer."):"Noch keine Übungen. Wähle in der Übungsliste eine Übung mit <b>+</b>."}</div>`}
  else el.innerHTML=(train&&c.free?`<div class="freehead"><label>Name des Trainings<input type="text" id="freeName" value="${esc(c.t==="Freies Training"?"":c.t)}" placeholder="z. B. Oberkörper Push" autocomplete="off"></label><button type="button" class="primary" data-savesess="1">Als Einheit speichern</button></div>`:"")+c.items.map((it,i)=>{const next=c.items[i+1];const p=plannedSets(it);const done=p&&(it.log||[]).length>=p;
    const cls=`item c-${esc(it.k)}${it.ss&&i>0?" linked":""}${next&&next.ss?" haslink":""}${train&&done?" done":""}${it.opt?" opt":""}${it.opt&&!(it.log||[]).length?" optidle":""}`;
    if(train&&it.skip&&!(it.log||[]).length)return `<div class="item skipped c-${esc(it.k)}" data-u="${it.u}"><div class="skiprow"><span><b>${esc(shortN(it.n))}</b> – heute ausgelassen</span><button type="button" class="linkbtn" data-unskip="1">Wieder aufnehmen</button></div></div>`;
    if(train)return `<div class="${cls}" data-u="${it.u}">
      <div class="ihead"><button type="button" class="draghandle" data-drag="1" aria-label="${esc(shortN(it.n))} verschieben (gedrückt halten und ziehen)">⠿</button><span class="badge">${train&&done?"✓":lab[i]}</span>${thumbHTML(it.id,it.n,it.v)}
        <div class="iname">${nameHTML(it.n)}<span class="idose">${it.temp?`<b class="temptag">Nur heute</b> `:""}${it.opt?`<b class="opttag">Optional</b> `:""}${it.goal&&GOALS[it.goal]?`<b class="goaltag">${GOALS[it.goal].n}</b> `:""}${esc(doseT(it))}</span></div>${!(it.log||[]).length?`<button type="button" class="hbtn del rmx" data-rmfree="1" aria-label="${esc(shortN(it.n))} auslassen" title="Übung auslassen"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg></button>`:""}</div>
      ${varHTML(it)}
      ${it.b&&it.b!==(exById(it.id)||{}).b?`<p class="inote">${esc(it.b)}</p>`:""}
      ${moreHTML(it)}
      ${lastHTML(it)}
      ${setsHTML(it)}
      ${(it.added||c.free)&&i>0?`<button type="button" class="ssbtn${it.ss?" on":""}" data-sslink="1" aria-pressed="${!!it.ss}">${it.ss?`✓ Superset mit ${esc(shortN(c.items[i-1].n))}`:`＋ Superset mit ${esc(shortN(c.items[i-1].n))}`}</button>`:""}
      ${chartDetails(it.id,false)}
    </div>`;
    const th=thumbHTML(it.id,it.n,it.v),hasImg=!/class="thumb none"/.test(th),g=it.goal&&GOALS[it.goal]?GOALS[it.goal].n:"";
    const tags=[g&&`Ziel: ${g}`,it.ss&&i>0&&"Superset",it.opt&&"Optional",it.b&&"Bemerkung"].filter(Boolean);
    const vids=vidLinks(it.v),info=infoHTML(it.id),how=howtoHTML(it.id);
    return `<div class="${cls} ecard" data-u="${it.u}">
      <div class="ihead"><button type="button" class="draghandle" data-drag="1" aria-label="${esc(shortN(it.n))} verschieben (gedrückt halten und ziehen)">⠿</button><span class="badge">${lab[i]}</span>${hasImg?th:""}
        <div class="iname">${nameHTML(it.n)}</div>
        <div class="imove">
          <button type="button" class="iconbtn" data-act="up" aria-label="${esc(it.n)} nach oben"${i===0?" disabled":""}>↑</button>
          <button type="button" class="iconbtn" data-act="down" aria-label="${esc(it.n)} nach unten"${i===c.items.length-1?" disabled":""}>↓</button>
          <button type="button" class="iconbtn" data-act="rm" aria-label="${esc(it.n)} entfernen">×</button>
        </div></div>
      ${varHTML(it)}
      <div class="dose">
        <label class="d-s"><input type="text" inputmode="numeric" data-f="s" value="${esc(it.s)}" placeholder="–"><span>Sätze</span></label>
        <span class="dx" aria-hidden="true">×</span>
        <label class="d-w"><input type="text" data-f="w" value="${esc(it.w)}" placeholder="–"><span>Wdh / Zeit</span></label>
        <label class="d-kg"><input type="text" data-f="kg" value="${esc(it.kg||"")}" placeholder="–"><span>kg / Band</span></label>
        <label class="d-p"><input type="text" data-f="p" value="${esc(it.p)}" placeholder="–"><span>Pause</span></label>
        <label class="d-r"><input type="text" inputmode="numeric" data-f="r" value="${esc(it.r)}" placeholder="–"><span title="Wiederholungen im Tank">RIR</span></label>
      </div>
      <details class="imore"${openMore&&openMore.has(it.u)?" open":""} data-more="${it.u}"><summary><span>Mehr</span>${tags.map(t=>`<b class="mtag">${esc(t)}</b>`).join("")}</summary>
        <div class="imorebody">
          ${goalHTML(it)}
          <input type="text" data-f="b" value="${esc(it.b)}" placeholder="Bemerkung für diese Einheit" aria-label="Bemerkung ${esc(it.n)}">
          <div class="ichecks">${i>0?`<label class="sslink"><input type="checkbox" data-f="ss"${it.ss?" checked":""}> Superset mit vorheriger</label>`:""}
          <label class="sslink"><input type="checkbox" data-f="opt"${it.opt?" checked":""}> Optional</label></div>
          ${vids||info?`<div class="iinfo">${vids}${info}</div>`:""}
          <div class="iimg">${hasImg?"":th}<span class="small">${hasImg?"":"Eigenes Bild hinzufügen"}</span></div>
          ${how}
        </div>
      </details>
    </div>`}).join("");
  renderSummary();renderProgress();
  if(focusSel){const f=el.querySelector(focusSel);if(f)f.focus()}
}

/* Bibliothek */
function renderCats(){
  document.getElementById("cats").innerHTML=`<span class="eyebrow fl">Fokus</span>`+FOCI.map(([k,n])=>`<button type="button" class="cat" data-foc="${k}" aria-pressed="${filter.foc.includes(k)}">${n}</button>`).join("");
}
function renderLoads(){
  document.getElementById("loads").innerHTML=`<span class="eyebrow fl">Belastung</span>`+LOADS.map(([k,n])=>`<button type="button" class="cat ld-${k}" data-load="${k}" aria-pressed="${filter.load.includes(k)}">${n}</button>`).join("");
}
function renderLib(){
  const q=filter.q.trim().toLowerCase();const inSess=new Set(cur().items.map(i=>i.id));
  const html=CATS.map(([k,n])=>{
    const list=exAll().filter(e=>e.k===k&&(!filter.foc.length||focOf(e).some(x=>filter.foc.includes(x)))&&(!filter.load.length||(e.l||[]).some(x=>filter.load.includes(x)))&&(!q||exMatch(e,q)));
    if(!list.length)return "";
    return `<div class="libgroup c-${k}"><h3><span class="dot"></span>${n}</h3>${grouped(k,units(list)).map(([gn,us])=>(gn?`<h4 class="libsub">${esc(gn)}</h4>`:"")+us.map(u=>{const e=u.e,multi=u.m.length>1;return `
      <div class="ex">${thumbHTML(e.id,e.n)}<details><summary>${nameHTML(unitName(u))}<span class="dose">${esc(dose(e))}</span>${infoHTML(e.id)}</summary>
        ${e.b?`<p class="note">${esc(e.b)}</p>`:""}</details>
        <div class="acts">${vidLinks(e.v)}<button type="button" class="addbtn" data-add="${esc(e.id)}" aria-label="${esc(unitName(u))} zur Einheit hinzufügen">+</button></div>
        ${multi?`<div class="libvars"><span class="vlab">Varianten</span>${u.m.map(x=>`<button type="button" class="vchip" data-add="${esc(x.id)}" aria-label="${esc(x.n)} zur Einheit hinzufügen">＋ ${esc(varLabel(x.id))}</button>`).join("")}</div>`:""}
        ${u.m.some(x=>inSess.has(x.id))?`<span class="added">✓ in dieser Einheit</span>`:""}
      </div>`}).join("")).join("")}</div>`}).join("");
  document.getElementById("lib").innerHTML=html||`<p class="empty">Keine Übung gefunden.</p>`;
}

/* Text */
function planText(c){c=c||cur();const lab=labels(c.items);const L=[];
  L.push((c.t||"Trainingseinheit")+(c.a?" – "+c.a:""));if(c.h)L.push(c.h);L.push("");
  c.items.forEach((it,i)=>{L.push(`${lab[i]}  ${it.n}${it.opt?" (optional)":""}`);const d=dose(it);if(d)L.push("    "+d);if(musOf(it.id))L.push("    Muskeln: "+musOf(it.id));if(matLine(it.id))L.push("    Material: "+matLine(it.id));if(it.b)L.push("    "+it.b);(it.v||[]).forEach(u=>L.push("    Video: "+u))});
  return L.join("\n")}
function lastSessHist(c){const h=hist().filter(x=>x.sid===c.id);return h.length?h[h.length-1]:null}
function resultText(c){c=c||cur();
  if(!c.items.some(it=>(it.log||[]).length)){const h=lastSessHist(c);if(h)return histResultText(c,h)}
  const lab=labels(c.items);const t=totals(c);const L=[];
  const d=new Date();L.push(`${c.t||"Training"}${c.a?" – "+c.a:""} (${d.toLocaleDateString("de-CH")})`);L.push(`${t.done} von ${t.plan} Sätzen erledigt`);L.push("");
  c.items.forEach((it,i)=>{const log=it.log||[];const sym={ok:"✓",less:"↓",more:"🔥"};
    L.push(`${lab[i]} ${it.n} (Ziel ${it.s} × ${it.w}${it.kg?" · "+kgTxt(it.kg):""})`);L.push("   "+(log.length?log.map(e=>`${sym[e.st]} ${setVal(it,e)}${e.kg?" @ "+kgTxt(e.kg):""}`).join("  |  "):(it.skip?"– heute ausgelassen":it.opt?"– optional, nicht gemacht":"– nicht gemacht")))});
  return L.join("\n")}
function histResultText(c,h){const lab=labels(c.items);const sym={ok:"✓",less:"↓",more:"🔥"};const L=[];
  let n=0;h.items.forEach(x=>n+=x.log.length);
  L.push(`${c.t||"Training"}${c.a?" – "+c.a:""} (${new Date(h.d).toLocaleDateString("de-CH")})`);L.push(`${n} Sätze erledigt`);L.push("");
  c.items.forEach((it,i)=>{const x=h.items.find(y=>y.id===it.id);L.push(`${lab[i]} ${it.n} (Ziel ${it.s} × ${it.w}${it.kg?" · "+kgTxt(it.kg):""})`);
    L.push("   "+(x?x.log.map(e=>`${sym[e.st]} ${setTxt(e,x.w)}`).join("  |  "):(it.skip?"– heute ausgelassen":it.opt?"– optional, nicht gemacht":"– nicht gemacht")))});
  return L.join("\n")}
function renderText(){const ta=document.getElementById("planText");if(ta)ta.value=planText()}
/* Übersicht aller abgeschlossenen Trainings */
function histEntryText(h){const sym={ok:"✓",less:"↓",more:"🔥"};const L=[];let n=0;h.items.forEach(x=>n+=x.log.length);
  L.push(`${h.t||"Training"} (${new Date(h.d).toLocaleDateString("de-CH")})`);L.push(`${n} Sätze erledigt`);L.push("");
  h.items.forEach(x=>{const e=EXBY[x.id];L.push(`${e?e.n:x.n}`);L.push("   "+x.log.map(z=>`${sym[z.st]} ${setTxt(z,x.w)}`).join("  |  "))});return L.join("\n")}
let statSel=null,chartEx=null;
/* Werte pro Training für eine Übung: höchstes Gewicht, Ø Wdh pro Satz, Anzahl Sätze */
function repsOf(z,w){const v=String(z.v||"").replace(",",".").match(/\d+(\.\d+)?/);if(v)return +v[0];const m=String(w||"").match(/\d+/);return m?+m[0]:null}
/* Pro Training: Gewicht und Wdh jedes einzelnen Satzes plus Durchschnitt */
function avgOf(a){const n=a.filter(x=>x!==null);return n.length?Math.round(10*n.reduce((p,q)=>p+q,0)/n.length)/10:null}
function seriesFor(id){return histFor(id).slice().reverse().map(h=>{
  const kgs=h.log.map(z=>{const k=parseFloat(String(z.kg||"").replace(",","."));return isNaN(k)?null:k});
  const reps=h.log.map(z=>repsOf(z,h.w));
  return {d:h.d,log:h.log,w:h.w,kgs,reps,kg:avgOf(kgs),rep:avgOf(reps),sets:h.log.length}})}
function trendCls(a,b){const d=Math.round((b-a)*10)/10;return d>0?"tup":d<0?"tdown":"tflat"}
const CW=640,CL=56,CR=16;
function chartX(S){const t0=S[0].d,t1=S[S.length-1].d,a=CL+26,b=CW-CR-26;return d=>S.length===1?(a+b)/2:a+(d-t0)/(t1-t0)*(b-a)}
function chartHTML(id){const S=seriesFor(id);if(!S.length)return "";
  const e=EXBY[id]||{};const time=isTime(e);
  const panels=[["kgs","kg","Gewicht","kg"],["reps","rep",time?"Zeit":"Wiederholungen",time?"s":""]].filter(([k])=>S.some(x=>x[k].some(v=>v!==null)));
  const PH=120,GAP=60,TOP=44,H=TOP+panels.length*(PH+GAP)-GAP+34;const X=chartX(S);
  /* Abstand der Satz-Punkte innerhalb eines Trainings */
  const minGap=S.length>1?Math.min(...S.slice(1).map((x,i)=>X(x.d)-X(S[i].d))):200;const spread=Math.min(14,minGap*.18);
  const nice=v=>Math.round(v*10)/10;let g="";
  panels.forEach(([k,ak,lab,unit],pi)=>{const y0=TOP+pi*(PH+GAP);
    const all=S.flatMap(x=>x[k]).filter(v=>v!==null);let mn=Math.min(...all),mx=Math.max(...all);if(mn===mx){mn-=1;mx+=1}
    const Y=v=>y0+PH*.06+(1-(v-mn)/(mx-mn))*PH*.88;
    const last=[...S].reverse().find(x=>x[ak]!==null);
    g+=`<text class="ct" x="0" y="${y0-12}">${lab}${unit?` (${unit})`:""}</text>${last?`<text class="cv" x="${CW-CR}" y="${y0-12}" text-anchor="end">Ø ${nice(last[ak])}${unit?" "+unit:""}</text>`:""}`;
    [mn,mx].forEach(v=>{g+=`<line class="cg" x1="${CL}" x2="${CW-CR}" y1="${Y(v)}" y2="${Y(v)}"/><text class="cy" x="${CL-8}" y="${Y(v)+6}" text-anchor="end">${nice(v)}</text>`});
    /* alle Sätze als Punkte (um das Trainingsdatum gruppiert), Linie verbindet jeden Satz der Reihe nach:
       grün = steigt, rot = sinkt, blau = gleich */
    const pts=[];S.forEach(x=>{const n=x[k].length;x[k].forEach((v,si)=>{if(v===null)return;const dx=n>1?(si-(n-1)/2)*spread:0;pts.push([X(x.d)+dx,Y(v),v,x.log[si].st])})});
    for(let q=1;q<pts.length;q++){const a=pts[q-1],b=pts[q];g+=`<line class="seg ${trendCls(a[2],b[2])}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`}
    pts.forEach(p=>{g+=`<circle class="sd st-${p[3]}" cx="${p[0]}" cy="${p[1]}" r="5"/>`});
  });
  const yb=H-6;g+=`<text class="cy" x="${CL}" y="${yb}" text-anchor="start">${fmtDate(S[0].d)}</text>`;if(S.length>1)g+=`<text class="cy" x="${CW-CR}" y="${yb}" text-anchor="end">${fmtDate(S[S.length-1].d)}</text>`;
  const cols=S.map((x,i)=>{const a=i?(X(S[i-1].d)+X(x.d))/2:0,b=i<S.length-1?(X(x.d)+X(S[i+1].d))/2:CW;return `<rect class="hz" x="${a}" y="0" width="${Math.max(8,b-a)}" height="${H}" data-ci="${i}"/>`}).join("");
  return `<div class="chartwrap" data-ex="${esc(id)}">${S.length===1?`<p class="hint">Erst 1 Training gespeichert – ab dem 2. Training siehst du hier den Verlauf.</p>`:""}<div class="ctip" aria-live="polite">Tippe auf ein Training für alle Sätze.</div><svg class="chart" viewBox="0 0 ${CW} ${H}" role="img" aria-label="Verlauf ${esc(e.n||id)}: Gewicht und Wiederholungen aller Sätze pro Training">${g}<line class="cx" x1="0" x2="0" y1="${TOP-6}" y2="${H-26}" visibility="hidden"/>${cols}</svg>
    <p class="hint chartkey"><span><i class="k tup"></i>steigt</span><span><i class="k tdown"></i>sinkt</span><span><i class="k tflat"></i>gleich</span><span>Linie verbindet alle Sätze</span><span>Punkte = einzelne Sätze (orange = mehr, rot = weniger geschafft)</span></p>
    <details class="ctable"><summary>Als Tabelle</summary><table class="htab"><thead><tr><th>Datum</th><th>Sätze</th></tr></thead><tbody>${S.slice().reverse().map(x=>`<tr><td>${fmtDateY(x.d)}</td><td>${x.log.map(z=>esc(setTxt(z,x.w))).join(" · ")}</td></tr>`).join("")}</tbody></table></details></div>`}
function chartTip(wrap,i){const id=wrap.dataset.ex;const S=seriesFor(id);const x=S[i];if(!x)return;const tip=wrap.querySelector(".ctip");const svg=wrap.querySelector("svg");
  const X=chartX(S)(x.d);const line=svg.querySelector(".cx");line.setAttribute("x1",X);line.setAttribute("x2",X);line.setAttribute("visibility","visible");
  tip.innerHTML=`<b>${fmtDateY(x.d)}</b><span>${x.log.map(z=>`<b class="lt-${z.st}">${esc(setTxt(z,x.w))}</b>`).join(" · ")}</span>${x.kg!==null?`<span>Ø <b>${x.kg} kg</b></span>`:""}`;
}
document.addEventListener("pointermove",e=>{const z=e.target.closest&&e.target.closest(".hz");if(z)chartTip(z.closest(".chartwrap"),+z.dataset.ci)});
document.addEventListener("pointerdown",e=>{const z=e.target.closest&&e.target.closest(".hz");if(z)chartTip(z.closest(".chartwrap"),+z.dataset.ci)});
document.addEventListener("pointerleave",e=>{},true);
document.addEventListener("change",e=>{if(e.target.id==="chartPick"){chartEx=e.target.value;const c=document.getElementById("chartSlot");if(c)c.innerHTML=chartHTML(chartEx)}});
function weekStart(){const d=new Date();const day=(d.getDay()+6)%7;d.setHours(0,0,0,0);d.setDate(d.getDate()-day);return d.getTime()}
/* Serie: Wochen hintereinander mit mindestens einem Training (diese Woche zählt, sobald trainiert) */
function wkOf(ms){const d=new Date(ms);const day=(d.getDay()+6)%7;d.setHours(0,0,0,0);d.setDate(d.getDate()-day);return d.getTime()}
function streak(){const W=new Set(hist().map(h=>wkOf(h.d)));let w=wkOf(Date.now());if(!W.has(w)){const d=new Date(w);d.setDate(d.getDate()-7);w=d.getTime()}
  let n=0;while(W.has(w)){n++;const d=new Date(w);d.setDate(d.getDate()-7);w=wkOf(d.getTime())}return n}
/* ===== Körpergewicht (freiwillig) ===== */
function todayISO(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function bwList(){return (state.bw||[]).slice().sort((a,b)=>a.d<b.d?-1:1)}
function isoMs(d){const [y,m,t]=d.split("-").map(Number);return new Date(y,m-1,t).getTime()}
function fmtISO(d,y){return new Date(isoMs(d)).toLocaleDateString("de-CH",y?{day:"2-digit",month:"2-digit",year:"2-digit"}:{day:"2-digit",month:"2-digit"})}
function bwChart(L){if(L.length<2)return L.length?`<p class="hint">Ab dem zweiten Eintrag erscheint hier die Kurve.</p>`:"";
  const W=640,H=200,PL=44,PR=14,PT=14,PB=28;const xs=L.map(e=>isoMs(e.d)),ys=L.map(e=>+e.kg);
  let x0=Math.min(...xs),x1=Math.max(...xs);if(x0===x1)x1=x0+864e5;let y0=Math.min(...ys),y1=Math.max(...ys);const pad=Math.max(.5,(y1-y0)*.15);y0=Math.floor((y0-pad)*2)/2;y1=Math.ceil((y1+pad)*2)/2;
  const X=v=>PL+(v-x0)/(x1-x0)*(W-PL-PR),Y=v=>PT+(y1-v)/(y1-y0)*(H-PT-PB);
  const ticks=[y0,(y0+y1)/2,y1].map(v=>`<line class="grid" x1="${PL}" x2="${W-PR}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${PL-6}" y="${Y(v)+4}" text-anchor="end">${r1(v)}</text>`).join("");
  const pts=L.map((e,i)=>[X(xs[i]),Y(ys[i])]);const line=`<polyline class="bwline" points="${pts.map(p=>p.join(",")).join(" ")}"/>`;
  const dots=L.map((e,i)=>`<circle class="bwdot" cx="${pts[i][0]}" cy="${pts[i][1]}" r="${L.length>40?2.5:4}"><title>${fmtISO(e.d,true)}: ${e.kg} kg</title></circle>`).join("");
  const xl=[0,L.length-1].map(i=>`<text x="${pts[i][0]}" y="${H-8}" text-anchor="${i?"end":"start"}">${fmtISO(L[i].d)}</text>`).join("");
  return `<svg class="bwchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Körpergewicht von ${fmtISO(L[0].d,true)} bis ${fmtISO(L[L.length-1].d,true)}: ${L[0].kg} bis ${L[L.length-1].kg} kg">${ticks}${line}${dots}${xl}</svg>`}
function bwCard(){const L=bwList();const last=L[L.length-1];const t=todayISO();const todayE=L.find(e=>e.d===t);
  return `<div class="card" id="bwCard"><h2>Körpergewicht</h2><p class="hint">Freiwillig: Gewicht eintragen, wann du möchtest. Pro Tag zählt der letzte Eintrag.</p>
    <div class="bwform"><label>Datum<input type="date" id="bwDate" value="${t}" max="${t}"></label><label>Gewicht (kg)<input type="text" id="bwKg" inputmode="decimal" placeholder="z. B. 62.5" value="${todayE?esc(todayE.kg):""}" autocomplete="off"></label><button type="button" class="primary" id="bwSave">Speichern</button></div>
    ${last?`<div class="summary"><span>Zuletzt <b>${esc(last.kg)} kg</b> am ${fmtISO(last.d,true)}</span>${L.length>1?`<span>Erster Eintrag <b>${esc(L[0].kg)} kg</b> am ${fmtISO(L[0].d,true)}</span>`:""}</div>`:""}
    ${bwChart(L)}
    ${L.length?`<details class="ctable"><summary>Alle Einträge (${L.length})</summary><table class="htab"><tbody>${L.slice().reverse().map(e=>`<tr><th scope="row">${fmtISO(e.d,true)}</th><td>${esc(e.kg)} kg</td><td style="text-align:right"><button type="button" class="hbtn del" data-bwdel="${e.d}" aria-label="Eintrag vom ${fmtISO(e.d,true)} löschen" title="Löschen" style="width:34px;height:34px"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg></button></td></tr>`).join("")}</tbody></table></details>`:""}</div>`}
function bwSaveEntry(){const d=document.getElementById("bwDate").value||todayISO();let raw=document.getElementById("bwKg").value.trim().replace(/\s*kg$/i,"");raw=lbsToKgTxt(raw);
  const v=numOf(raw);if(v===null||v<20||v>250){flash("Bitte ein Gewicht in kg eingeben, z. B. 62.5");document.getElementById("bwKg").focus();return}
  state.bw=(state.bw||[]).filter(e=>e.d!==d);state.bw.push({d,kg:String(r1(v))});state.delB=(state.delB||[]).filter(x=>x!==d);save();renderStats();flash(`${r1(v)} kg am ${fmtISO(d,true)} gespeichert ✓`);
  const c=document.getElementById("bwCard");if(c)c.scrollIntoView({block:"nearest"})}
function backupCard(){return `<div class="card"><h2>Backup</h2><p class="hint">Speichert alle Einheiten, eigenen Übungen und deinen ganzen Verlauf als Excel-Datei – z. B. in «Dateien» oder per WhatsApp an dich selbst. Bei neuem Handy oder gelöschtem Browser: «Backup importieren».</p>
  <div class="bkrow"><button type="button" class="primary" id="bkSave">Backup erstellen (Excel)</button><button type="button" id="bkLoad">Backup importieren</button></div></div>`}
/* Excel-Bibliothek erst bei Bedarf laden */
function loadXLSX(){if(window.XLSX)return Promise.resolve(window.XLSX);if(loadXLSX.p)return loadXLSX.p;
  loadXLSX.p=new Promise((res,rej)=>{const sc=document.createElement("script");sc.src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";sc.onload=()=>window.XLSX?res(window.XLSX):rej();sc.onerror=()=>{loadXLSX.p=null;rej()};document.head.appendChild(sc)});return loadXLSX.p}
const STN={ok:"im Plan",less:"weniger",more:"mehr"};
function buildWorkbook(X){const wb=X.utils.book_new();const dt=ms=>new Date(ms);
  /* 1. Trainings: eine Zeile pro Satz */
  const tr=[["Datum","Uhrzeit","Training","Übung","Satz","Wdh / Zeit","Gewicht (kg)","Ergebnis","Bestwert","Ziel","Übungs-ID","Zeitstempel","Dauer (Min)","Distanz (km)","Watt (Ø)","Höhenmeter","kcal"]];
  hist().slice().sort((a,b)=>a.d-b.d).forEach(h=>h.items.forEach(y=>{const e=exById(y.id);const nm=(e&&e.n)||y.n||y.id;
    (y.log||[]).forEach((z,k)=>{const kg=numOf(z.kg);tr.push([dt(h.d),new Date(h.d).toLocaleTimeString("de-CH",{hour:"2-digit",minute:"2-digit"}),h.t||"",nm,k+1,isSimpleId(y.id)?"erledigt":z.c?cardioTxt(z.c):(z.v||planShort({w:y.w})),kg!==null?kg:(z.kg||""),isSimpleId(y.id)?"":STN[z.st]||"",z.pr?"ja":"",y.w||"",y.id,h.d].concat(CF.map(([k])=>z.c&&z.c[k]!=null?z.c[k]:"")))})}));
  const ws1=X.utils.aoa_to_sheet(tr,{cellDates:true});ws1["!cols"]=[12,8,22,40,6,11,12,10,9,14,12,15,11,11,9,11,8].map(w=>({wch:w}));
  for(let r=1;r<tr.length;r++){const c=ws1[X.utils.encode_cell({r,c:0})];if(c)c.z="dd.mm.yyyy"}
  X.utils.book_append_sheet(wb,ws1,"Trainings");
  /* 2. Einheiten: eine Zeile pro Übung */
  const se=[["Einheit","Athlet/in","Block","Übung","Sätze","Wdh / Zeit","Pause","RIR","Gewicht","Optional","Hinweise","Übungs-ID"]];
  state.sessions.forEach(c=>{const lab=labels(c.items);if(!c.items.length)se.push([c.t||"",c.a||"","","","","","","","","",c.h||"",""]);
    c.items.forEach((it,k)=>se.push([c.t||"",c.a||"",lab[k],it.n,it.s||"",it.w||"",it.p||"",it.r||"",kgTxt(it.kg),it.opt?"ja":"",k===0?(c.h||""):"",it.id]))});
  const ws2=X.utils.aoa_to_sheet(se);ws2["!cols"]=[22,14,6,40,6,12,12,6,10,8,30,12].map(w=>({wch:w}));X.utils.book_append_sheet(wb,ws2,"Einheiten");
  /* 3. Eigene Übungen */
  const cu=[["Name","Kategorie","Belastung","Sätze","Wdh / Zeit","Pause","Material","Muskeln","Video","Ausführung","Übungs-ID"]];
  (state.custom||[]).forEach(e=>cu.push([e.n,(CATS.find(c=>c[0]===e.k)||[,""])[1],(e.l||[]).map(l=>LOADN[l]).join(", "),e.s||"",e.w||"",e.p||"",(e.m||[]).join(", "),e.mu||"",(e.v||[]).join(" "),e.b||"",e.id]));
  const ws3=X.utils.aoa_to_sheet(cu);ws3["!cols"]=[30,18,14,6,12,10,16,22,30,30,12].map(w=>({wch:w}));X.utils.book_append_sheet(wb,ws3,"Eigene Übungen");
  if((state.bw||[]).length){const bw=[["Datum","Körpergewicht (kg)"]].concat(bwList().map(e=>[new Date(isoMs(e.d)),+e.kg]));const ws4=X.utils.aoa_to_sheet(bw,{cellDates:true});ws4["!cols"]=[{wch:12},{wch:18}];
    for(let r=1;r<bw.length;r++){const c=ws4[X.utils.encode_cell({r,c:0})];if(c)c.z="dd.mm.yyyy"}X.utils.book_append_sheet(wb,ws4,"Körpergewicht")}
  /* 4. Vollständige Daten für den Import (bitte nicht ändern) */
  const js=JSON.stringify(Object.assign({app:"cz-training",v:1,saved:Date.now()},state));const rows=[["CZ Training – Daten für «Backup importieren». Bitte nicht verändern."]];
  for(let k=0;k<js.length;k+=30000)rows.push([js.slice(k,k+30000)]);
  X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(rows),"_daten");wb.Workbook={Sheets:wb.SheetNames.map(n=>n==="_daten"?{Hidden:1}:{})};
  return wb}
async function saveBackup(){let X;try{X=await loadXLSX()}catch(e){flash("Excel braucht einmal Internet – bitte später nochmals.");return}
  const d=new Date();const filename=`CZ-Training-Backup-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}.xlsx`;
  const type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  const blob=new Blob([X.write(buildWorkbook(X),{bookType:"xlsx",type:"array",cellDates:true})],{type});
  if(downloadsApi){try{const r=await downloadsApi.save({filename,data:blob});flash(r&&r.status==="saved"?"Backup gespeichert ✓":"Backup übergeben")}catch(e){flash(e&&e.code==="declined"?"Abgebrochen":"Speichern hier nicht möglich")}return}
  try{const f=new File([blob],filename,{type});if(navigator.canShare&&navigator.canShare({files:[f]})&&matchMedia("(pointer:coarse)").matches){await navigator.share({files:[f],title:"CZ Training Backup"});flash("Backup übergeben ✓");return}}catch(e){if(e&&e.name==="AbortError"){flash("Abgebrochen");return}}
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);flash("Backup gespeichert ✓")}
function applyBackup(d){if(!d||!Array.isArray(d.sessions))throw 0;delete d.app;delete d.v;delete d.saved;d.mode=state.mode;
  /* Verlauf zusammenführen statt überschreiben */
  const seen=new Set(hist().map(h=>h.d+"|"+h.sid));const merged=hist().concat((d.hist||[]).filter(h=>!seen.has(h.d+"|"+h.sid)));
  const ids=new Set(d.sessions.map(x=>x.id));const extra=state.sessions.filter(x=>!ids.has(x.id)&&x.items.length);
  const cid=new Set((d.custom||[]).map(c=>c.id));const custom=(d.custom||[]).concat((state.custom||[]).filter(c=>!cid.has(c.id)));
  const sessions=d.sessions.concat(extra);if(!sessions.length)sessions.push({id:uid(),t:"Neue Einheit",a:"",h:"",items:[]});
  state=Object.assign(d,{hist:merged,sessions,custom,imgs:Object.assign({},state.imgs||{},d.imgs||{})});if(!state.sessions.some(x=>x.id===state.active))state.active=state.sessions[0].id;
  syncNames(state);save();renderCustom();renderAll();flash(`Backup importiert ✓ – ${state.sessions.length} Einheiten, ${merged.length} Trainings`)}
/* Excel ohne _daten (z. B. von Hand bearbeitet): Trainings aus der Tabelle lesen */
function fromSheets(X,wb){const ws=wb.Sheets["Trainings"];if(!ws)throw 0;const rows=X.utils.sheet_to_json(ws,{defval:""});const by={};
  rows.forEach(r=>{const ts=+r["Zeitstempel"]||(r["Datum"] instanceof Date?r["Datum"].getTime():Date.parse(r["Datum"]));if(!ts)return;
    const h=by[ts]||(by[ts]={d:ts,sid:"import",t:r["Training"]||"Training",items:[]});const id=r["Übungs-ID"]||String(r["Übung"]);let y=h.items.find(x=>x.id===id);
    if(!y){y={id,n:r["Übung"],w:r["Ziel"]||"",log:[]};h.items.push(y)}const st=Object.keys(STN).find(k=>STN[k]===r["Ergebnis"])||"ok";const v=String(r["Wdh / Zeit"]||"");
    y.log.push(Object.assign({st,v:v==="erledigt"?"":v},r["Gewicht (kg)"]!==""?{kg:String(r["Gewicht (kg)"])}:{},r["Bestwert"]?{pr:1}:{}))});
  return Object.assign({},state,{hist:Object.values(by),sessions:state.sessions.slice()})}
document.getElementById("bkFile").addEventListener("change",async e=>{const f=e.target.files&&e.target.files[0];e.target.value="";if(!f)return;
  try{if(/\.json$/i.test(f.name)||f.type==="application/json"){applyBackup(JSON.parse(await f.text()));return}
    let X;try{X=await loadXLSX()}catch(err){flash("Excel braucht einmal Internet – bitte später nochmals.");return}
    const wb=X.read(await f.arrayBuffer(),{type:"array",cellDates:true});const ds=wb.Sheets["_daten"];
    if(ds){const rows=X.utils.sheet_to_json(ds,{header:1,defval:""});applyBackup(JSON.parse(rows.slice(1).map(r=>r[0]).join("")));return}
    applyBackup(fromSheets(X,wb))}
  catch(err){flash("Diese Datei ist kein CZ-Training-Backup.")}});
function hIcons(i,dl){return `<button type="button" class="hbtn" data-hsend="${i}" aria-label="Training vom ${dl} an Coach senden" title="An Coach senden"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg></button><button type="button" class="hbtn" data-hsess="${i}" aria-label="Training vom ${dl} als Einheit speichern" title="Als Einheit speichern"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/><path d="M12 7v6M9 10h6"/></svg></button>${statsView?"":`<button type="button" class="hbtn del" data-hdel="${i}" aria-label="Training vom ${dl} löschen" title="Löschen"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg></button>`}`}
function playerBar(){const SP=coachPlayers.filter(p=>p.shares!==false);if(!SP.length)return "";
  return `<div class="card playerbar"><span class="eyebrow">Trainings ansehen von</span><div class="cats" role="group" aria-label="Spieler"><button type="button" class="cat" data-viewp="" aria-pressed="${!statsView}">Ich</button>${SP.map(p=>`<button type="button" class="cat" data-viewp="${esc(p.player_id)}" aria-pressed="${statsView&&statsView.id===p.player_id?"true":"false"}">${esc(p.name||p.email||"Spieler")}</button>`).join("")}</div>
    ${statsView?`<p class="hint" style="margin:0">Du siehst die Trainings von <b>${esc(statsView.name)}</b> – nur lesen${statsView.at?` · Stand ${new Date(statsView.at).toLocaleString("de-CH",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}`:""}. Mit dem Lesezeichen kannst du ein Training als eigene Einheit übernehmen.</p>`:""}</div>`}
function renderStats(){const el=document.getElementById("statsView");if(!el)return;
  const own=statsView?"":`${bwCard()}${backupCard()}`;
  const H=hist().map((x,i)=>({x,i})).sort((a,b)=>b.x.d-a.x.d);
  if(!H.length){el.innerHTML=playerBar()+myGroupsHTML()+`<div class="card"><h2>Noch keine Trainings</h2><p class="empty">Nach dem Training im Tab «Training» ganz unten auf «✓ Training abschliessen &amp; speichern» tippen. Dann erscheint es hier.</p></div>${own}`;return}
  if(statSel===null||!hist()[statSel])statSel=H[0].i;
  let sets=0,fire=0;H.forEach(({x})=>x.items.forEach(y=>y.log.forEach(z=>{sets++;if(z.st==="more")fire++})));
  const ws=weekStart(),week=H.filter(({x})=>x.d>=ws).length;
  /* Bestwerte: höchstes Gewicht pro Übung */
  const best={};H.forEach(({x})=>x.items.forEach(y=>{const k=bestKg(y.log);if(k!==null&&(!best[y.id]||k>best[y.id].k))best[y.id]={k,d:x.d}}));
  const bestRows=Object.entries(best).sort((a,b)=>b[1].d-a[1].d).slice(0,8);
  const x=hist()[statSel];let n=0;x.items.forEach(y=>n+=y.log.length);
  el.innerHTML=playerBar()+myGroupsHTML()+`<div class="kpis">
      <div class="kpi"><b>${H.length}</b><span>Trainings</span></div>
      <div class="kpi"><b>${week}</b><span>diese Woche</span></div>
      <div class="kpi"><b>${streak()}</b><span>🔥 Wochen in Folge</span></div>
      <div class="kpi"><b>${fire}</b><span>🔥 mehr geschafft</span></div></div>
    ${(()=>{const cnt={};H.forEach(({x})=>x.items.forEach(y=>{if(!isSimpleId(y.id)&&!isCardioId(y.id))cnt[y.id]=(cnt[y.id]||0)+1}));
      /* am häufigsten gemachte Übung zuerst (bei Gleichstand die zuletzt gemachte) */
      const ids=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]);if(!ids.length)return "";
      if(!chartEx||!ids.includes(chartEx))chartEx=ids[0];
      return `<div class="card"><h2>Verlauf pro Übung</h2><select id="chartPick" aria-label="Übung wählen">${ids.map(id=>`<option value="${esc(id)}"${id===chartEx?" selected":""}>${esc((EXBY[id]?EXBY[id].n:id).split(" (")[0])} (${histFor(id).length}×)</option>`).join("")}</select><div id="chartSlot">${chartHTML(chartEx)}</div><p class="hint">Gewicht = schwerster Satz, Wdh = Durchschnitt pro Satz.</p></div>`})()}
    ${bestRows.length?`<div class="card"><h2>Bestwerte</h2><table class="htab best"><tbody>${bestRows.map(([id,b])=>{const e=EXBY[id];return `<tr><th scope="row">${esc(e?e.n.split(" (")[0]:id)}</th><td>${esc(kgTxt(String(b.k)))}</td><td class="bd">${fmtDate(b.d)}</td></tr>`}).join("")}</tbody></table></div>`:""}
    <div class="card"><h2>Absolvierte Trainings</h2>
      <div class="hlist" role="list">${H.map(({x,i})=>{let c=0;x.items.forEach(y=>c+=y.log.length);const dl=new Date(x.d).toLocaleDateString("de-CH",{weekday:"short",day:"2-digit",month:"2-digit",year:"2-digit"});
      return `<div role="listitem" class="hrow${i===statSel?" sel":""}"><button type="button" class="hsel" data-hsel="${i}" aria-pressed="${i===statSel}"><span class="hdate">${dl}</span><span class="htitle">${esc(x.t||"Training")}</span><span class="hcount">${c} ${c===1?"Satz":"Sätze"}${(()=>{const r=Math.round(x.items.map(repTotal).filter(t=>t&&!t.u).reduce((a,t)=>a+t.sum,0));return r?` · ${r} Wdh`:""})()}</span></button><span class="hacts">${hIcons(i,dl)}</span></div>`}).join("")}</div></div>
    <div class="card" id="statDetail">
      <div class="dhead"><div class="eyebrow">${new Date(x.d).toLocaleDateString("de-CH",{weekday:"long",day:"2-digit",month:"long",year:"numeric"})} · ${new Date(x.d).toLocaleTimeString("de-CH",{hour:"2-digit",minute:"2-digit"})}</div><span class="hacts">${hIcons(statSel,fmtDateY(x.d))}</span></div>
      <div class="htitlerow"><h2 class="stitle" id="hTitle">${esc(x.t||"Training")}</h2>${statsView?"":`<button type="button" class="hbtn" data-hren="${statSel}" aria-label="Training umbenennen" title="Umbenennen"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>`}</div>
      <div class="summary"><span><b>${x.items.length}</b> Übungen</span><span><b>${n}</b> Sätze</span>${(()=>{const T=x.items.map(repTotal).filter(t=>t&&!t.u);const r=T.reduce((a,t)=>a+t.sum,0),v=T.reduce((a,t)=>a+t.vol,0);
        return (r?`<span><b>${(T.some(t=>t.approx)?"≈ ":"")+Math.round(r)}</b> Wdh total</span>`:"")+(v?`<span><b>${v.toLocaleString("de-CH")} kg</b> Volumen</span>`:"")})()}</div>
      ${(()=>{const h=heatHTML(x);return h?`<details class="heatdet" open><summary>Muskel-Heatmap</summary>${h}</details>`:""})()}
      <div class="items">${x.items.map(y=>{const e=EXBY[y.id]||{n:y.n,k:"eigen"};const fake={w:y.w};
        return `<div class="item c-${esc(e.k||"eigen")}"><div class="ihead">${thumbHTML(y.id,e.n,e.v)}<div class="iname">${nameHTML(e.n||y.n)}${y.w?`<span class="idose">Ziel: ${esc(y.w)}</span>`:""}</div>${miniSpark(y.id)}</div>
          <div class="sets">${isSimpleId(y.id)?`<span class="donetag">✓ Erledigt</span>`:y.log.map((z,j)=>`<span class="setbox ${z.st}" aria-label="Satz ${j+1}: ${esc(setTxt(z,y.w))}"><span class="sv">${z.st==="more"?`<span class="fire" aria-hidden="true">🔥</span>`:""}${esc(setVal(fake,z))}</span>${z.kg?`<small>${esc(kgTxt(z.kg))}</small>`:""}</span>`).join("")}</div>${(()=>{const t=repTotal(y);return t?`<div class="stot"><span>Total <b>${esc(totTxt(t))}</b></span>${t.vol?`<span>Volumen <b>${esc(t.vol.toLocaleString("de-CH"))} kg</b></span>`:""}</div>`:""})()}<div class="bigchart" data-big="${esc(y.id)}" hidden></div></div>`}).join("")}</div>
      <div class="toolbar">${statsView?"":`<button type="button" class="primary" data-hsend="${statSel}">An Coach senden</button>`}<button type="button" data-hsess="${statSel}">Als Einheit speichern</button>${statsView?"":`<button type="button" data-hdel="${statSel}" data-label="Training löschen">Training löschen</button>`}</div>
    </div>${own}`;
}
function renderAll(){if(state.mode==="coach"&&!isCoach)state.mode="train";document.body.dataset.mode=state.mode;document.querySelectorAll("button[data-mode]").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.mode===state.mode)));renderBar();renderHead();renderItems();renderStats();if(state.mode==="coach")renderCoach();if(state.mode==="edit"){renderCats();renderLoads();renderLib();renderText()}}
function changed(){save();renderBar();renderSummary();renderText()}

/* Events */
document.getElementById("sessHead").addEventListener("input",e=>{const f=e.target.dataset.sf;if(!f)return;cur()[f]=e.target.value;changed()});
document.getElementById("search").addEventListener("input",e=>{filter.q=e.target.value;renderLib()});
document.getElementById("items").addEventListener("input",e=>{
  const f=e.target.dataset.f;if(!f||f==="ss"||f==="opt")return;const box=e.target.closest("[data-u]");
  const it=cur().items.find(x=>x.u===box.dataset.u);it[f]=e.target.value;if(["s","w","p","r"].includes(f)&&it.goal){it.goal="";const gp=box.querySelector(".goalpick");if(gp)gp.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.goal==="")))}save();renderText()});
document.getElementById("items").addEventListener("change",e=>{
  if(e.target.dataset.f==="kg"){const nv=lbsToKgTxt(e.target.value);if(nv!==e.target.value){e.target.value=nv;const it=cur().items.find(x=>x.u===e.target.closest("[data-u]").dataset.u);it.kg=nv;save();renderText();flash(`In kg umgerechnet: ${nv} kg`)}return}
  const ff=e.target.dataset.f;if(ff==="opt"){const u=e.target.closest("[data-u]").dataset.u;cur().items.find(x=>x.u===u).opt=e.target.checked;save();renderItems(`[data-u="${u}"] [data-f=opt]`);renderText();return}
  if(ff!=="ss")return;const u=e.target.closest("[data-u]").dataset.u;
  cur().items.find(x=>x.u===u).ss=e.target.checked;save();renderItems(`[data-u="${u}"] [data-f=ss]`);renderText()});
document.addEventListener("change",e=>{
  if(e.target.id==="tplPick"&&e.target.value!==""){const s=fromTpl(TPL[+e.target.value]);state.sessions.push(s);state.active=s.id;save();renderAll();flash(`Vorlage „${s.t}“ geladen`)}
});
document.addEventListener("click",e=>{
  const t=e.target;
  const yt=t.closest("[data-yt]");if(yt){e.preventDefault();openVid(yt.dataset.yt,yt.dataset.short==="1",yt.dataset.url);return}
  const vb=t.closest("[data-var]");if(vb){const u=vb.closest("[data-u]").dataset.u;const it=cur().items.find(x=>x.u===u);if(!it||vb.dataset.var===it.id)return;
    if(swapVar(it,vb.dataset.var)){save();renderItems();renderText();if(state.mode==="edit")renderLib();flash(`Variante: ${varLabel(it.id)}`)}else flash("Variante wechseln geht nur vor dem ersten Satz.");return}
  const sw=t.closest("[data-swap]");if(sw){const u=sw.closest("[data-u]").dataset.u;const it=cur().items.find(x=>x.u===u);const from=shortN(it.n);
    if(swapItem(it,sw.dataset.swap)){save();renderItems();renderText();flash(`${from} → ${shortN(it.n)} getauscht`)}else flash("Erst Sätze löschen, dann tauschen.");return}
  const fo=t.closest("[data-folder]");if(fo){const f=fo.dataset.folder||null;setFolder(f);
    if(f){const vis=state.sessions.filter(x=>f==="__none"?!x.folder:x.folder===f);if(vis.length&&!vis.some(x=>x.id===state.active)){state.active=vis[0].id;save();renderAll();return}}renderBar();return}
  if(t.closest("#newFolder")){folderInput("Neuer Ordner","",n=>{(state.folders=state.folders||[]);if(!state.folders.includes(n))state.folders.push(n);setFolder(n);save();renderBar();flash(`Ordner «${n}» angelegt – Einheiten über «Ordner» im Kopf der Einheit zuordnen`)});return}
  if(t.closest("#renFolder")){const old=folderSel;folderInput(`Ordner «${old}» umbenennen`,old,n=>{state.sessions.forEach(x=>{if(x.folder===old)x.folder=n});state.folders=(state.folders||[]).filter(f=>f!==old);if(!state.folders.includes(n))state.folders.push(n);setFolder(n);save();renderBar();renderHead();flash("Umbenannt")});return}
  if(t.closest("#delFolder")){const old=folderSel;askChoice(`Ordner «${old}» löschen?`,"Die Einheiten bleiben erhalten und sind danach ohne Ordner.",[{key:"del",label:"Ordner löschen",cls:"danger"}]).then(k=>{if(k!=="del")return;state.sessions.forEach(x=>{if(x.folder===old)delete x.folder});state.folders=(state.folders||[]).filter(f=>f!==old);setFolder(null);save();renderBar();renderHead();flash(`Ordner «${old}» gelöscht`)});return}
  const xbp=t.closest("[data-bp]");if(xbp){boardPeriod=xbp.dataset.bp;if(state.mode==="coach")renderCoach();else renderStats();return}
  const xcf=t.closest("[data-cfilter]");if(xcf){coachFilter=xcf.dataset.cfilter;renderCoach();return}
  const xgm=t.closest("[data-gmem]");if(xgm){groupMembers(xgm.dataset.gmem);return}
  const xgs=t.closest("[data-gses]");if(xgs){groupSessions(xgs.dataset.gses);return}
  const xgb=t.closest("[data-gboard]");if(xgb){const id=xgb.dataset.gboard;if(openBoard===id){openBoard=null;renderCoach()}else{openBoard=id;renderCoach();loadFeed(id).then(renderCoach)}return}
  if(t.closest("#gNew")){const row=document.getElementById("gNewRow");row.innerHTML=`<div class="acctrow" style="margin:6px 0 10px"><input type="text" id="gNewName" placeholder="z. B. U15" style="flex:1;min-width:120px;min-height:44px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;font-size:1rem"><button type="button" class="primary" id="gNewOk">Anlegen</button></div>`;document.getElementById("gNewName").focus();return}
  if(t.closest("#gNewOk")){const n=document.getElementById("gNewName").value.trim();if(!n){flash("Bitte einen Namen eingeben.");return}sb.from("groups").insert({coach_id:sbUser.id,name:n}).then(async r=>{if(r.error){flash(sbMsg(r.error));return}await loadGroups();renderCoach();flash(`Gruppe «${n}» angelegt`)});return}
  const xgr=t.closest("[data-gren]");if(xgr){const g=coachGroups.find(x=>x.id===xgr.dataset.gren);const row=xgr.closest(".crow").querySelector(".cmain b");row.outerHTML=`<span class="acctrow"><input type="text" id="gRenName" value="${esc(g.name)}" style="flex:1;min-width:120px;min-height:40px;padding:6px 10px;border:1.5px solid var(--accent);border-radius:8px;font-size:1rem"><button type="button" class="primary" data-grenok="${esc(g.id)}">OK</button></span>`;document.getElementById("gRenName").focus();return}
  const xgro=t.closest("[data-grenok]");if(xgro){const n=document.getElementById("gRenName").value.trim();if(!n)return;sb.from("groups").update({name:n}).eq("id",xgro.dataset.grenok).then(async r=>{if(r.error){flash(sbMsg(r.error));return}await loadGroups();renderCoach();flash("Umbenannt")});return}
  const xgd=t.closest("[data-gdel]");if(xgd){const g=coachGroups.find(x=>x.id===xgd.dataset.gdel);askChoice(`Gruppe «${g.name}» löschen?`,"Die Spieler bleiben erhalten. Einheiten, die sie nur über diese Gruppe hatten, werden bei ihnen entfernt.",[{key:"del",label:"Gruppe löschen",cls:"danger"}]).then(async k=>{if(k!=="del")return;
      try{await revokeSids(g.members,g.sids,g.id);const r=await sb.from("groups").delete().eq("id",g.id);if(r.error)throw r.error;if(coachFilter===g.id)coachFilter="";if(openBoard===g.id)openBoard=null;flash(`Gruppe «${g.name}» gelöscht`)}catch(e){flash(sbMsg(e))}await Promise.all([loadGroups(),loadAssign()]);renderCoach()});return}
  const sap=t.closest("[data-sapp]");if(sap){const x=coachSugg.find(z=>z.id===sap.dataset.sapp);if(x)approveSugg(x);return}
  const sed=t.closest("[data-sedit]");if(sed){const x=coachSugg.find(z=>z.id===sed.dataset.sedit);if(x)openEditEx(x.data||{},"Vorschlag anpassen","Freigeben für alle",ed=>approveSugg(x,ed));return}
  const srj=t.closest("[data-srej]");if(srj){sb.from("exercise_suggestions").update({status:"rejected",decided_at:new Date().toISOString()}).eq("id",srj.dataset.srej).then(async r=>{if(r.error){flash(sbMsg(r.error));return}await loadSugg();renderCoach();flash("Vorschlag abgelehnt")});return}
  const she=t.closest("[data-shedit]");if(she){const e=SHARED.find(z=>z.id===she.dataset.shedit);if(e)openEditEx(e,"Freigegebene Übung bearbeiten","Speichern",async ed=>{const data=Object.assign({},e,ed);delete data.id;delete data.own;const r=await sb.from("shared_exercises").update({data,updated_at:new Date().toISOString()}).eq("id",e.id);if(r.error){flash(sbMsg(r.error));return}await loadShared();renderCoach();flash("Gespeichert")});return}
  const shd=t.closest("[data-shdel]");if(shd){const e=SHARED.find(z=>z.id===shd.dataset.shdel);askChoice(`«${e.n}» aus der Liste entfernen?`,"Die Übung verschwindet für alle aus der Übungsliste. Bereits gemachte Trainings bleiben erhalten.",[{key:"del",label:"Entfernen",cls:"danger"}]).then(async k=>{if(k!=="del")return;const r=await sb.from("shared_exercises").delete().eq("id",e.id);if(r.error){flash(sbMsg(r.error));return}await loadShared();renderCoach();flash("Entfernt")});return}
  const asg=t.closest("[data-assign]");if(asg){openAssign(asg.dataset.assign);return}
  const ua=t.closest("[data-unassign]");if(ua){const a=coachAssign.find(x=>x.id===ua.dataset.unassign);sb.from("assignments").delete().eq("id",ua.dataset.unassign).then(async r=>{if(r.error){flash(sbMsg(r.error));return}await loadAssign();renderCoach();flash(a?`«${a.title}» bei ${pName(a.player_id)} entfernt`:"Entfernt")});return}
  const ce=t.closest("[data-cedit]");if(ce){state.active=ce.dataset.cedit;setMode("edit");scrollTo({top:0});return}
  const cv=t.closest("[data-cview]");if(cv){setMode("stats");viewPlayer(cv.dataset.cview);return}
  if(t.closest("#cNew")){const x={id:uid(),t:"Neue Einheit",a:"",h:"",items:[]};if(folderSel&&folderSel!=="__none")x.folder=folderSel;state.sessions.push(x);state.active=x.id;setMode("edit");scrollTo({top:0});flash("Neue Einheit – Titel oben eintragen");return}
  if(t.closest("#cReload")){openCoach().then(()=>flash("Aktualisiert"));return}
  const vp=t.closest("[data-viewp]");if(vp){viewPlayer(vp.dataset.viewp);return}
  if(t.closest("#bwSave")){bwSaveEntry();return}
  const bd=t.closest("[data-bwdel]");if(bd){const d=bd.dataset.bwdel;const old=(state.bw||[]).find(e=>e.d===d);state.bw=(state.bw||[]).filter(e=>e.d!==d);(state.delB=state.delB||[]).push(d);save();renderStats();
    undoToast(`Eintrag vom ${fmtISO(d,true)} gelöscht`,()=>{state.delB=(state.delB||[]).filter(x=>x!==d);if(old)state.bw.push(old);save();renderStats()});return}
  const hr=t.closest("[data-hren]");if(hr){const i=+hr.dataset.hren;const h=hist()[i];if(!h)return;const row=hr.closest(".htitlerow");
    row.innerHTML=`<input type="text" id="hRename" value="${esc(h.t||"")}" aria-label="Name des Trainings" autocomplete="off"><button type="button" class="primary" id="hRenameOk">OK</button>`;
    const inp=document.getElementById("hRename");inp.focus();inp.select();let done=false;
    const fin=()=>{if(done)return;done=true;const v=inp.value.trim();if(v&&v!==h.t){h.t=v;save();flash(`Umbenannt in «${v}»`)}renderStats()};
    inp.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();fin()}else if(e.key==="Escape"){done=true;renderStats()}});
    inp.addEventListener("blur",()=>setTimeout(fin,150));document.getElementById("hRenameOk").addEventListener("click",fin);return}
  const hss=t.closest("[data-hsess]");if(hss){const h=hist()[+hss.dataset.hsess];if(!h)return;let nm=h.t&&h.t!=="Freies Training"?h.t:"Mein Training "+fmtDate(h.d);if(state.sessions.some(x=>x.t===nm))nm+=" ("+fmtDate(h.d)+")";const s=sessFromItems(h.items,nm);save();renderBar();savedMsg(s);return}
  const sgx=t.closest("[data-suggest]");if(sgx){suggestEx(sgx.dataset.suggest);return}
  const sx=t.closest("[data-sendex]");if(sx){copyOrShare(exSendText(sx.dataset.sendex),"Übung kopiert – jetzt dem Coach schicken.","Neue Übung");return}
  if(t.closest("[data-savesess]")){saveFreeAsSess();return}
  if(t.closest("[data-sslink]")){const u=t.closest("[data-u]").dataset.u;const c=cur();const i=c.items.findIndex(x=>x.u===u);if(i<1)return;const it=c.items[i];it.ss=!it.ss;save();renderItems(`[data-u="${u}"] [data-sslink]`);
    flash(it.ss?`Superset: ${labels(c.items)[i-1]} und ${labels(c.items)[i]} abwechselnd`:"Superset aufgehoben");return}
  if(t.closest("[data-unskip]")){const u=t.closest("[data-u]").dataset.u;const it=cur().items.find(x=>x.u===u);if(it){delete it.skip;save();renderItems();renderBar();renderProgress();flash(`${shortN(it.n)} wieder dabei`)}return}
  if(t.closest("[data-rmfree]")){const u=t.closest("[data-u]").dataset.u;const c=cur();const i0=c.items.findIndex(x=>x.u===u);if(i0<0)return;const it0=c.items[i0];
    if(!c.free&&!it0.temp){askChoice(`${shortN(it0.n)} entfernen?`,"",[{key:"today",label:"Nur heute auslassen",sub:"Beim nächsten Mal ist die Übung wieder in der Einheit.",cls:"primary"},{key:"perm",label:"Dauerhaft aus der Einheit löschen",sub:"Die Übung ist auch bei allen nächsten Trainings weg.",cls:"danger"}]).then(k=>{
      if(k==="today"){it0.skip=1;save();renderItems();renderBar();renderProgress();flash(`${shortN(it0.n)} heute ausgelassen`)}
      else if(k==="perm")rmItem(c,u)});return}
    rmItem(c,u);return}
  if(t.closest("#bkSave")){saveBackup();return}
  if(t.closest("#bkLoad")){document.getElementById("bkFile").click();return}
  const mb=t.closest("button[data-mode]");if(mb){setMode(mb.dataset.mode);return}
  const sp=t.closest("[data-spark]");if(sp){const item=sp.closest(".item");const big=item&&item.querySelector(".bigchart");if(big){const open=big.hidden;if(open&&!big.innerHTML)big.innerHTML=chartHTML(sp.dataset.spark);big.hidden=!open;sp.setAttribute("aria-expanded",String(open))}return}
  const hsl=t.closest("[data-hsel]");if(hsl){statSel=+hsl.dataset.hsel;renderStats();const d=document.getElementById("statDetail");if(d&&innerWidth<900)d.scrollIntoView({block:"start",behavior:"smooth"});return}
  const hs=t.closest("[data-hsend]");if(hs){copyOrShare(histEntryText(hist()[+hs.dataset.hsend]),"Ergebnis kopiert – jetzt dem Coach schicken.","Trainingsergebnis");return}
  const hd=t.closest("[data-hdel]");if(hd){if(!hd._arm){hd._arm=true;const icon=hd.classList.contains("hbtn");if(!icon)hd.textContent="Wirklich löschen?";else{hd.title="Nochmals tippen zum Löschen";flash("Nochmals auf den Mülleimer tippen zum Löschen")}hd.classList.add("warn");setTimeout(()=>{hd._arm=false;if(!icon)hd.textContent=hd.dataset.label||"Löschen";hd.classList.remove("warn")},4000);return}
    {const [h]=hist().splice(+hd.dataset.hdel,1);if(h)(state.delH=state.delH||[]).push(h.d+"|"+h.sid)}statSel=null;save();renderAll();flash("Training gelöscht");return}
  if(t.closest("[data-heatlast]")){const h=lastSessHist(cur());const i=hist().indexOf(h);if(i>=0)openHeat(i);return}
  if(t.closest("[data-sendlast]")){copyOrShare(resultText(),"Ergebnis kopiert – jetzt dem Coach schicken.","Trainingsergebnis");return}
  const as=t.closest("[data-addset]");if(as){const u=as.closest("[data-u]").dataset.u;const it=cur().items.find(x=>x.u===u);it.xs=(it.xs||0)+1;save();renderItems(`[data-u="${u}"] [data-addset]`);renderBar();flash(`Satz hinzugefügt – jetzt ${plannedSets(it)} Sätze`);return}
  const rs=t.closest("[data-rmset]");if(rs){const u=rs.closest("[data-u]").dataset.u;const it=cur().items.find(x=>x.u===u);it.xs=Math.max(0,(it.xs||0)-1);save();renderItems(`[data-u="${u}"] [data-addset]`);renderBar();return}
  const chs=t.closest("[data-chal]");if(chs){openChal(chs.closest("[data-u]").dataset.u);return}
  const chr=t.closest("[data-chres]");if(chr){openChal(chr.closest("[data-u]").dataset.u,+chr.dataset.chres);return}
  const lgS=t.closest("[data-log]");if(lgS){const it=cur().items.find(x=>x.u===lgS.closest("[data-u]").dataset.u);if(it&&isSimple(it)){(it.log=it.log||[]).push({st:"ok"});save();renderItems(`[data-u="${it.u}"] [data-edit]`);renderBar();flash("Erledigt ✓");return}}
  const edS=t.closest("[data-edit]");if(edS){const it=cur().items.find(x=>x.u===edS.closest("[data-u]").dataset.u);if(it&&isSimple(it)){it.log.splice(+edS.dataset.edit,1);save();renderItems(`[data-u="${it.u}"] [data-log]`);renderBar();flash("Rückgängig gemacht");return}}
  const lg=t.closest("[data-log]");if(lg){openLog(lg.closest("[data-u]").dataset.u,null,lg);return}
  const ed=t.closest("[data-edit]");if(ed){openLog(ed.closest("[data-u]").dataset.u,+ed.dataset.edit,ed);return}
  const sh=t.closest("[data-show]");if(sh){openEx(sh.dataset.show,sh);return}
  const stb=t.closest("[data-sess]");if(stb){state.active=stb.dataset.sess;save();renderAll();return}
  if(t.id==="newSess"){const s={id:uid(),t:"Neue Einheit",a:cur().a||"",h:"",items:[]};if(folderSel&&folderSel!=="__none")s.folder=folderSel;state.sessions.push(s);state.active=s.id;save();renderAll();const ti=document.getElementById("sTitle");if(ti)ti.select();return}
  const gb=t.closest("[data-goal]");if(gb){const g=gb.dataset.goal;
    if(gb.closest("#goalAll")){let n=0;cur().items.forEach(it=>{if(g?goalsFor(it).includes(g):goalable(it)){applyGoal(it,g);n++}});save();renderItems();renderText();flash(n?`${n} Übungen auf ${g?GOALS[g].n:"Standard"} gesetzt`:"Keine passenden Übungen in dieser Einheit");return}
    const u=gb.closest("[data-u]").dataset.u;const it=cur().items.find(x=>x.u===u);applyGoal(it,g);save();renderItems(`[data-u="${u}"] [data-goal="${g}"]`);renderText();return}
  const lb=t.closest("[data-load]");if(lb){const k=lb.dataset.load;filter.load=filter.load.includes(k)?filter.load.filter(x=>x!==k):filter.load.concat(k);renderLoads();renderLib();return}
  const fb=t.closest("[data-foc]");if(fb){const k=fb.dataset.foc;filter.foc=filter.foc.includes(k)?filter.foc.filter(x=>x!==k):filter.foc.concat(k);renderCats();renderLib();return}
  const ab=t.closest("[data-add]");if(ab){const e2=exById(ab.dataset.add);cur().items.push(itemFrom(e2,false));save();renderItems();renderLib();renderBar();renderText();flash(`„${e2.n}“ hinzugefügt`);
    const again=document.querySelector(`[data-add="${CSS.escape(e2.id)}"]`);if(again)again.focus();return}
  const act=t.closest("[data-act]");if(act){const box=act.closest("[data-u]");const items=cur().items;const i=items.findIndex(x=>x.u===box.dataset.u);const a=act.dataset.act;
    if(a==="rm"){const [it]=items.splice(i,1);if(items[0])items[0].ss=false;save();renderItems();renderLib();renderBar();renderText();flash(`„${it.n}“ entfernt`);return}
    const j=a==="up"?i-1:i+1;if(j<0||j>=items.length)return;[items[i],items[j]]=[items[j],items[i]];if(items[0])items[0].ss=false;
    save();renderItems();renderText();const u=box.dataset.u;const b=document.querySelector(`[data-u="${u}"] [data-act="${a}"]:not([disabled])`)||document.querySelector(`[data-u="${u}"] [data-act=rm]`);if(b)b.focus();return}
  const rc=t.closest("[data-rmc]");if(rc){const id=rc.dataset.rmc;state.custom=state.custom.filter(c=>c.id!==id);if(state.imgs)delete state.imgs[id];save();renderCustom();renderCats();renderLib();return}
});
function armed(btn,label,confirmLabel,fn,cls){cls=cls||"warn";btn.addEventListener("click",()=>{
  if(!btn._arm){btn._arm=true;btn.textContent=confirmLabel;btn.classList.add(cls);btn._t=setTimeout(()=>{btn._arm=false;btn.textContent=label;btn.classList.remove(cls)},4000);return}
  clearTimeout(btn._t);btn._arm=false;btn.textContent=label;btn.classList.remove(cls);fn()})}
armed(document.getElementById("delBtn"),"Einheit löschen","Wirklich löschen?",()=>{
  const name=cur().t;(state.delS=state.delS||[]).push(state.active);if(cur().assign)(state.dismissed=state.dismissed||[]).push(cur().assign);state.sessions=state.sessions.filter(s=>s.id!==state.active);
  if(!state.sessions.length)state.sessions.push({id:uid(),t:"Neue Einheit",a:"",h:"",items:[]});
  state.active=state.sessions[state.sessions.length-1].id;save();renderAll();flash(`„${name||"Einheit"}“ gelöscht`)});
armed(document.getElementById("resetLogBtn"),"Sätze zurücksetzen","Ohne Speichern löschen?",()=>{
  cur().items.forEach(it=>{it.log=[];it.xs=0});save();renderAll();flash("Sätze gelöscht")});
armed(document.getElementById("finishBtn"),"✓ Training abschliessen & speichern","✓ Nochmals tippen zum Abschliessen",finishTraining,"confirm");
document.getElementById("dupBtn").addEventListener("click",()=>{const c=JSON.parse(JSON.stringify(cur()));c.id=uid();c.t=(c.t||"Einheit")+" (Kopie)";c.items.forEach(i=>{i.u=uid();i.log=[]});
  state.sessions.push(c);state.active=c.id;save();renderAll();flash("Einheit dupliziert")});
function copyOrShare(txt,okMsg,title){
  const fb=()=>{const ta=document.getElementById("planText");if(ta&&state.mode==="edit"){ta.value=txt;ta.focus();ta.select();flash("Text unten markiert – jetzt kopieren.")}else flash("Kopieren nicht möglich.")};
  if(navigator.share&&matchMedia("(pointer:coarse)").matches){navigator.share({title,text:txt}).catch(()=>{});return}
  try{navigator.clipboard.writeText(txt).then(()=>flash(okMsg),fb)}catch(e){fb()}}
document.getElementById("copyBtn").addEventListener("click",()=>{const txt=planText();
  try{navigator.clipboard.writeText(txt).then(()=>flash("Einheit kopiert"),()=>copyOrShare(txt,"Einheit kopiert",cur().t))}catch(e){copyOrShare(txt,"Einheit kopiert",cur().t)}});
document.getElementById("resultBtn").addEventListener("click",()=>copyOrShare(resultText(),"Ergebnis kopiert – jetzt dem Coach schicken.","Trainingsergebnis"));

/* Satz erfassen */
const logModal=document.getElementById("logModal");let logCtx=null;
function openLog(u,idx,from){const it=cur().items.find(x=>x.u===u);if(!it)return;
  const log=it.log||[];const e=idx==null?null:log[idx];const p=plannedSets(it);const n=idx==null?log.length+1:idx+1;
  logCtx={u,idx,from,y:scrollY};
  document.getElementById("logEyebrow").textContent=`Satz ${n}${p?" von "+p:""}`;
  document.getElementById("logTitle").innerHTML=nameHTML(it.n);
  document.getElementById("logGoal").innerHTML=`Ziel: <b>${esc(it.w||"–")}</b>${it.kg?` · <b>${esc(kgTxt(it.kg))}</b>`:""}${it.r?` · ${esc(rirTxt(it.r))}`:""}`;
  const time=isTime(it);
  document.getElementById("logValLbl").textContent=time?"Zeit":"Wiederholungen";
  const inp=document.getElementById("logVal");inp.value=e?e.v||"":"";inp.placeholder=planShort(it);inp.inputMode=time?"text":"numeric";
  const lastKg=[...log].reverse().find(x=>x.kg);const kgIn=document.getElementById("logKg");
  const prev=lastFor(it.id);const pIdx=idx==null?log.length:idx;const pSet=prev?(prev.log[pIdx]||prev.log[prev.log.length-1]):null;
  const same=(()=>{const h=histFor(it.id)[0];return h&&h.log[pIdx]&&h.log[pIdx].kg?h.log[pIdx].kg:""})();
  const sug=same||(lastKg?lastKg.kg:"")||prevKg(it,pIdx)||it.kg||"";
  let pre=String(e?(e.kg||sug):sug).replace(/\s*kg$/i,"");
  if(curUnit()==="lbs"&&numOf(pre)!==null){const src=e&&e.kg?e:null;pre=src&&src.lbs?src.lbs:String(Math.round(numOf(pre)/LB*2)/2)}
  kgIn.value=pre;setUnitUI();const isBand=loadOf(it.id).includes("band");kgIn.inputMode=isBand?"text":"decimal";kgIn.placeholder=isBand?"kg oder Band":"kg";
  document.getElementById("logHint").textContent=(pSet?`Letztes Mal (${fmtDate(prev.d)}), Satz ${Math.min(pIdx,prev.log.length-1)+1}: ${setTxt(pSet,prev.w)}. `:"")+`Leer lassen = ${planShort(it)} wie im Plan.`;
  const cardio=isCardio(it);document.querySelector("#logModal .logfields").hidden=cardio;document.getElementById("cardioFields").hidden=!cardio;document.getElementById("logJudge").hidden=cardio;
  if(cardio){document.getElementById("logEyebrow").textContent=p>1||n>1?`Einheit ${n}${p>1?" von "+p:""}`:"Cardio";document.getElementById("logGoal").innerHTML=`Plan: <b>${esc(it.w||"–")}</b>`;
    const pc=pSet&&pSet.c?pSet.c:{};CF.forEach(([k])=>{const f=document.getElementById("cf_"+k);f.value=e&&e.c&&e.c[k]!=null?e.c[k]:"";f.placeholder=pc[k]!=null?String(pc[k]):""});
    document.getElementById("logHint").textContent=(pSet&&pSet.c?`Letztes Mal (${fmtDate(prev.d)}): ${cardioTxt(pSet.c)}. `:"")+"Alles freiwillig – trag ein, was du weisst.";
    const b=document.getElementById("logSave");b.className="savebtn ok";b.textContent="✓ Speichern"}
  else{document.getElementById("logSave").textContent="✓ Satz speichern";updJudge()}
  document.getElementById("logDel").hidden=!e;
  logModal.hidden=false;document.getElementById(cardio?"cf_min":"logVal").focus({preventScroll:true});
}
/* Status automatisch aus den eingegebenen Wdh/Sekunden im Vergleich zum Plan: weniger / geschafft / mehr */
function planRange(w){const t=String(w||"");const n=(t.match(/\d+(?:[.,]\d+)?/g)||[]).map(x=>parseFloat(x.replace(",",".")));if(!n.length)return null;
  const mn=n[0];let mx=/[–-]\s*\d/.test(t)&&n.length>1?n[1]:n[0];if(/max/i.test(t))mx=Infinity;if(/min\.?\b/i.test(t)&&!/\d\s*s\b/.test(t)){} return {mn,mx}}
function judge(it,v){if(isCardio(it))return "ok";const val=numOf(String(v||"").replace(/\s*(s|sek|min\.?)$/i,""));if(val===null)return "ok";const r=planRange(it.w);if(!r)return "ok";
  return val<r.mn?"less":val>r.mx?"more":"ok"}
function updJudge(){const it=logCtx&&cur().items.find(x=>x.u===logCtx.u);if(!it)return;const v=document.getElementById("logVal").value;const st=judge(it,v);
  const el=document.getElementById("logJudge"),btn=document.getElementById("logSave");
  const has=numOf(String(v||"").replace(/\s*(s|sek|min\.?)$/i,""))!==null;
  el.className="judge "+st;el.textContent=!has?`Leer = ${planShort(it)} wie im Plan → geschafft`:st==="more"?"🔥 Mehr als geplant":st==="less"?"↓ Weniger als geplant":"✓ Im Plan – geschafft";
  btn.className="savebtn "+st}
function closeLog(){logModal.hidden=true;const c=logCtx;logCtx=null;
  if(c){const b=document.querySelector(`[data-u="${c.u}"] [data-log]`);if(b)b.focus({preventScroll:true});
    /* iPhone: Tastatur/Modal verschieben die Seite – zurück auf die alte Höhe */
    const y=c.y;scrollTo(0,y);requestAnimationFrame(()=>scrollTo(0,y));setTimeout(()=>scrollTo(0,y),120);setTimeout(()=>scrollTo(0,y),350)}}
logModal.addEventListener("click",e=>{
  if(e.target===logModal||e.target.closest("[data-close]")){closeLog();return}
  const it=logCtx&&cur().items.find(x=>x.u===logCtx.u);if(!it)return;it.log=it.log||[];
  const sb=e.target.closest("#logSave");
  if(sb&&isCardio(it)){const c={};CF.forEach(([k])=>{const v=numOf(document.getElementById("cf_"+k).value.trim().replace(/\s*(min|km|w|hm|kcal)$/i,""));if(v!==null)c[k]=r1(v)});
    if(!Object.keys(c).length){flash("Bitte mindestens einen Wert eintragen, z. B. die Dauer.");document.getElementById("cf_min").focus();return}
    const entry={st:"ok",c};const isNew=logCtx.idx==null;if(isNew)it.log.push(entry);else it.log[logCtx.idx]=entry;save();renderItems();renderBar();closeLog();flash(`Gespeichert: ${cardioTxt(c)}`);return}
  if(sb){let entry_lbs="";const entry={st:judge(it,document.getElementById("logVal").value),v:document.getElementById("logVal").value.trim(),kg:(()=>{let v=lbsToKgTxt(document.getElementById("logKg").value.trim().replace(/\s*kg$/i,""));if(curUnit()==="lbs"&&numOf(v)!==null){entry_lbs=String(numOf(v));v=String(r1(numOf(v)*LB))}return v})()};if(!entry.kg)delete entry.kg;else if(entry_lbs)entry.lbs=entry_lbs;
    const isNew=logCtx.idx==null;const pr=isNew?prCheck(it,entry):null;if(pr)entry.pr=1;
    if(isNew)it.log.push(entry);else it.log[logCtx.idx]=entry;
    save();renderItems();renderBar();closeLog();
    if(pr)showPR(pr);else flash(entry.st==="more"?"Stark! 🔥":entry.st==="less"?"Gespeichert – nächstes Mal klappt’s.":"Satz gespeichert ✓");
    if(isNew){unlockAudio();startRest(it)}return}
  if(e.target.id==="logDel"){it.log.splice(logCtx.idx,1);save();renderItems();renderBar();closeLog();flash("Satz gelöscht")}
});
/* Bestwert: schwerer als je zuvor (bei Gewichtsübungen) oder mehr Wdh/Sekunden als je zuvor (ohne Gewicht) */
function numV(x){return numOf(String(x||"").replace(/\s*(s|sek|min\.?)$/i,""))}
function prCheck(it,entry){if(isSimple(it)||isCardio(it)||!histFor(it.id).length)return null;const prev=[];histFor(it.id).forEach(h=>h.log.forEach(e=>prev.push(e)));(it.log||[]).forEach(e=>prev.push(e));
  if(!prev.length)return null;const kg=numOf(entry.kg);
  if(kg!==null){const ks=prev.map(e=>numOf(e.kg)).filter(x=>x!==null);if(ks.length&&kg>Math.max(...ks))return `${kgTxt(String(kg))} – so schwer wie noch nie!`;return null}
  if(prev.some(e=>numOf(e.kg)!==null))return null;
  const v=numV(entry.v);const vs=prev.map(e=>numV(e.v)).filter(x=>x!==null);if(v!==null&&vs.length&&v>Math.max(...vs))return `${setVal(it,entry)} – so viel wie noch nie!`;return null}
/* ---------- Challenges (Kategorie «chall»; Ablauf in CHAL, exercises.js) ----------
   Laufende Challenge im Item: it.run = {t0, laps:[Zeitpunkt jeder fertigen Runde], stop, fin} (übersteht Neuladen).
   Ergebnis als Satz: {st:"ok", v:"<Runden|Sekunden>", ch:{m:"amrap", r, x, sp:[Sekunden pro Runde], t} | {m:"hold", t}}.
   Nur Funktionsdeklarationen (werden beim Laden schon gebraucht). */
function isChallId(id){return typeof CHAL!=="undefined"&&!!CHAL[id]}
function mmss(s){s=Math.max(0,Math.round(s||0));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")}
function minTxt(s){return s%60?mmss(s):String(s/60)}
function challDose(id){const C=CHAL[id];return C.m==="amrap"?`${minTxt(C.dur)} Min. · so viele Runden wie möglich`:`bis ${minTxt(C.max)} Min. durchhalten`}
function chTxt(ch){if(!ch)return "";if(ch.m==="amrap")return ch.x?`${ch.r} Runden + ${ch.x} Wdh`:`${ch.r} Runden`;return `${mmss(ch.t)} Min.`}
function chAvg(ch){const sp=(ch&&ch.sp)||[];return sp.length?sp.reduce((a,b)=>a+b,0)/sp.length:null}
function challSetsHTML(it){const log=it.log||[],run=it.run;
  const res=log.map((e,j)=>{const a=chAvg(e.ch);return `<button type="button" class="setbox ok chres" data-chres="${j}" aria-label="Ergebnis ${j+1}: ${esc(chTxt(e.ch))}. Details"><span class="sv">${e.pr?`<span class="fire" aria-label="Bestwert">🏆</span>`:""}${esc(chTxt(e.ch))}</span>${a?`<small>Ø ${mmss(a)} pro Runde</small>`:""}</button>`}).join("");
  return `<div class="sets">${res}<button type="button" class="setbtn chstart${run?" running":""}" data-chal="1">${CHAL[it.id].m==="hold"?(log.length?"＋ Zeit eintragen":"▶ Challenge starten"):run?(run.fin?"⏱ Fertig – Ergebnis speichern":"⏱ Läuft – öffnen"):log.length?"▶ Nochmals":"▶ Challenge starten"}</button></div>`}
var chal={u:null,view:null,tick:null,lock:null};
function chalIt(){return chal.u?cur().items.find(x=>x.u===chal.u):null}
function chalEl(){let m=document.getElementById("chalModal");if(m)return m;m=document.createElement("div");m.id="chalModal";m.className="chal";m.hidden=true;
  m.setAttribute("role","dialog");m.setAttribute("aria-modal","true");m.setAttribute("aria-labelledby","chTitle");document.body.appendChild(m);m.addEventListener("click",chalClick);
  m.addEventListener("keydown",e=>{if(e.key==="Escape")closeChal()});return m}
async function chalWake(on){try{if(on&&navigator.wakeLock&&!chal.lock){chal.lock=await navigator.wakeLock.request("screen");chal.lock.addEventListener("release",()=>{chal.lock=null})}else if(!on&&chal.lock){await chal.lock.release();chal.lock=null}}catch(e){}}
function openChal(u,view){const it=cur().items.find(x=>x.u===u);if(!it)return;chal.u=u;chal.view=view==null?null:view;unlockAudio();const m=chalEl();m.hidden=false;document.body.classList.add("chal-open");
  chalRender();clearInterval(chal.tick);chal.tick=setInterval(chalTick,250);if(it.run&&!it.run.fin)chalWake(true);const f=m.querySelector("[data-chgo],[data-chlap],[data-chend],[data-chsave],[data-chx]");if(f)f.focus({preventScroll:true})}
function closeChal(){const m=document.getElementById("chalModal");if(m)m.hidden=true;clearInterval(chal.tick);chalWake(false);document.body.classList.remove("chal-open");chal.u=null;chal.view=null;renderItems();renderBar()}
function chalElapsed(run){return ((run.stop||Date.now())-run.t0)/1000}
function chalSplits(run){return run.laps.map((t,i)=>Math.round((t-(i?run.laps[i-1]:run.t0))/1000))}
function splitsHTML(sp,t0off){if(!sp.length)return "";let cum=0;const rows=sp.map((v,i)=>{cum+=v;return `<li><span>Runde ${i+1}</span><b>${mmss(v)}</b><small>${mmss(cum)}</small></li>`});
  const best=Math.min(...sp);return `<ol class="chsplits">${rows.reverse().join("")}</ol><p class="hint">Schnellste Runde: ${mmss(best)} · Ø ${mmss(sp.reduce((a,b)=>a+b,0)/sp.length)}</p>`}
function chalRender(){const it=chalIt();if(!it){closeChal();return}const C=CHAL[it.id],run=it.run,m=chalEl();const ex=exById(it.id)||{};const vid=((it.v&&it.v.length?it.v:ex.v)||[])[0];
  const head=`<header class="chhead"><div><div class="eyebrow">Challenge</div><h2 id="chTitle">${nameHTML(it.n)}</h2></div><button type="button" class="iconbtn" data-chx aria-label="Schliessen">✕</button></header>`;
  const round=C.m==="amrap"?`<p class="chround">${C.round.map(([n,t])=>`<span><b>${n}</b> ${esc(t)}</span>`).join("")}</p>`:`<p class="chround"><span>Bei jedem «up» im Song hochdrücken, bei jedem «down» runter – die ganze Dauer des Songs.</span></p>`;
  let body;
  if(chal.view!=null){const e=(it.log||[])[chal.view];if(!e){chal.view=null;chalRender();return}const ch=e.ch||{};
    body=`<p class="chres1"><b>${esc(chTxt(ch))}</b>${ch.m==="amrap"?` in ${mmss(ch.t)} Min.`:""}${e.pr?" 🏆":""}</p>${ch.m==="amrap"?splitsHTML(ch.sp||[]):""}
      <div class="chacts"><button type="button" class="primary" data-chx>Schliessen</button><button type="button" class="warn" data-chdel="${chal.view}">Ergebnis löschen</button></div>`}
  /* Halten (Bring Sally Up): Song/Video laufen lassen, danach die Zeit eintragen, bis zu der man durchgehalten hat */
  else if(C.m==="hold"){const pre=run?Math.min(C.max,Math.round(chalElapsed(run))):0;
    body=`${round}${vid?`<a class="chbig chvidbig" href="${esc(vid)}" target="_blank" rel="noopener">▶ Song / Video öffnen</a>`:""}
      <div class="chtime"><span>Durchgehalten bis</span><span class="chmmss"><input type="number" inputmode="numeric" min="0" max="${Math.floor(C.max/60)}" value="${Math.floor(pre/60)}" data-hm aria-label="Minuten"><b>:</b><input type="number" inputmode="numeric" min="0" max="59" value="${String(pre%60).padStart(2,"0")}" data-hs aria-label="Sekunden"></span><small>Min. : Sek.</small></div>
      <div class="chacts"><button type="button" class="primary" data-hsave>Speichern</button><button type="button" data-hfull>Bis zum Schluss geschafft (${minTxt(C.max)})</button></div>`}
  else if(!run)body=`${round}<div class="chclock"><b data-el>0:00</b><small>${C.m==="amrap"?`${minTxt(C.dur)} Min. Zeit`:`Ziel ${minTxt(C.max)} Min.`}</small></div>
      <button type="button" class="chbig" data-chgo>▶ Start</button>
      ${vid?`<a class="chvid" href="${esc(vid)}" target="_blank" rel="noopener">${C.m==="hold"?"Song / Video öffnen ↗":"Video ansehen ↗"}</a>`:""}
      <p class="hint">Die Stoppuhr läuft weiter, auch wenn du die App kurz verlässt.</p>`;
  else if(run.fin){const t=chalElapsed(run);
    body=C.m==="amrap"?`<p class="chres1"><b>${run.laps.length} Runden</b> in ${mmss(t)} Min.</p>
        <label class="chpart">Wiederholungen der angefangenen Runde<input type="number" inputmode="numeric" min="0" max="${C.round.reduce((a,x)=>a+x[0],0)-1}" value="0" data-chpart></label>
        ${splitsHTML(chalSplits(run))}<div class="chacts"><button type="button" class="primary" data-chsave>Speichern</button><button type="button" class="warn" data-chabort>Verwerfen</button></div>`
      :`<p class="chres1"><b>${mmss(t)} Min.</b>${t>=C.max?" – geschafft! 🎉":""}</p><div class="chacts"><button type="button" class="primary" data-chsave>Speichern</button><button type="button" class="warn" data-chabort>Verwerfen</button></div>`}
  else body=C.m==="amrap"?`${round}<div class="chclock"><b data-el>0:00</b><small data-rem></small><small data-cur></small></div>
      <button type="button" class="chbig" data-chlap>✓ Runde ${run.laps.length+1} fertig</button>
      <div data-sp>${splitsHTML(chalSplits(run))}</div>
      <div class="chacts">${run.laps.length?`<button type="button" data-chundo>Letzte Runde zurück</button>`:""}<button type="button" data-chend>Jetzt beenden</button><button type="button" class="warn" data-chabort>Abbrechen</button></div>`
    :`${round}<div class="chclock"><b data-el>0:00</b><small data-rem></small></div>
      <button type="button" class="chbig stop" data-chend>✋ Abgesetzt</button>
      <div class="chacts"><button type="button" class="warn" data-chabort>Abbrechen</button></div>`;
  m.innerHTML=`<div class="chin">${head}${body}</div>`;chalTick()}
function chalTick(){const it=chalIt();if(!it||!it.run||it.run.fin||chal.view!=null||CHAL[it.id].m==="hold")return;const run=it.run,C=CHAL[it.id],m=chalEl();const lim=C.m==="amrap"?C.dur:C.max,el=chalElapsed(run);
  if(el>=lim){run.stop=run.t0+lim*1000;run.fin=1;save();beep();if(navigator.vibrate)try{navigator.vibrate([300,120,300])}catch(e){}chalWake(false);chalRender();return}
  if(C.m==="amrap"&&lim-el<=60&&!run.w1){run.w1=1;save();beep()}
  const q=k=>m.querySelector(k);if(q("[data-el]"))q("[data-el]").textContent=mmss(el);
  if(q("[data-rem]"))q("[data-rem]").textContent=C.m==="amrap"?`noch ${mmss(lim-el)}`:`Ziel ${mmss(lim)} Min.`;
  if(q("[data-cur]"))q("[data-cur]").textContent=`Runde ${run.laps.length+1}: ${mmss((Date.now()-(run.laps.length?run.laps[run.laps.length-1]:run.t0))/1000)}`}
function chalClick(e){const it=chalIt();const b=e.target.closest("button");if(e.target===chalEl()){closeChal();return}if(!b||!it)return;const run=it.run;
  if(b.hasAttribute("data-chx")){closeChal();return}
  if(b.hasAttribute("data-chgo")){it.run={t0:Date.now(),laps:[]};save();chalWake(true);if(navigator.vibrate)try{navigator.vibrate(40)}catch(_){}chalRender();return}
  if(b.hasAttribute("data-chlap")&&run){run.laps.push(Date.now());save();if(navigator.vibrate)try{navigator.vibrate(30)}catch(_){}chalRender();return}
  if(b.hasAttribute("data-chundo")&&run){run.laps.pop();save();chalRender();return}
  if(b.hasAttribute("data-chend")&&run){run.stop=Date.now();run.fin=1;save();chalWake(false);chalRender();return}
  if(b.hasAttribute("data-chabort")){if(!confirm("Challenge verwerfen? Die Zeit wird nicht gespeichert."))return;delete it.run;save();chalWake(false);chalRender();return}
  if(b.hasAttribute("data-hsave")||b.hasAttribute("data-hfull")){const C=CHAL[it.id],mm=chalEl();let t=C.max;
    if(b.hasAttribute("data-hsave")){t=(parseInt(mm.querySelector("[data-hm]").value,10)||0)*60+(parseInt(mm.querySelector("[data-hs]").value,10)||0);t=Math.min(C.max,t)}
    if(t<=0){mm.querySelector("[data-hm]").focus();return}
    const entry={st:"ok",v:String(t),ch:{m:"hold",t}};it.log=it.log||[];const pr=prCheck(it,entry);if(pr)entry.pr=1;it.log.push(entry);delete it.run;save();closeChal();if(pr)showPR(pr);else flash(`Gespeichert: ${chTxt(entry.ch)}`);return}
  if(b.hasAttribute("data-chdel")){if(!confirm("Dieses Ergebnis löschen?"))return;it.log.splice(+b.dataset.chdel,1);save();closeChal();flash("Ergebnis gelöscht");return}
  if(b.hasAttribute("data-chsave")&&run){const C=CHAL[it.id],t=Math.round(chalElapsed(run));let entry;
    if(C.m==="amrap"){const inp=chalEl().querySelector("[data-chpart]");const x=Math.max(0,Math.min(+inp.max||29,parseInt(inp.value,10)||0));
      entry={st:"ok",v:String(run.laps.length),ch:{m:"amrap",r:run.laps.length,x,sp:chalSplits(run),t}};if(!x)delete entry.ch.x}
    else entry={st:"ok",v:String(t),ch:{m:"hold",t}};
    it.log=it.log||[];const pr=prCheck(it,entry);if(pr)entry.pr=1;it.log.push(entry);delete it.run;save();closeChal();if(pr)showPR(pr);else flash(`Gespeichert: ${chTxt(entry.ch)}`)}}
function showPR(txt){const t=document.getElementById("prToast");t.innerHTML=`<b>🏆 Neuer Bestwert!</b><span>${esc(txt)}</span>`;t.classList.add("show");if(navigator.vibrate)try{navigator.vibrate([60,40,60])}catch(e){}
  clearTimeout(showPR.t);showPR.t=setTimeout(()=>t.classList.remove("show"),3200)}
/* Pausen-Timer */
function pauseSec(p){const t=String(p||"");const m=t.match(/\d+(?:[.,]\d+)?/);if(!m)return 0;const n=parseFloat(m[0].replace(",","."));return Math.round(/min/i.test(t)?n*60:n)}
let rest={end:0,iv:null,ctx:null};const restBar=document.getElementById("restBar");
function fmtSec(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")}
function unlockAudio(){try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;if(!rest.ctx)rest.ctx=new A();if(rest.ctx.state==="suspended")rest.ctx.resume()}catch(e){}}
function beep(){try{const c=rest.ctx;if(!c)return;[0,.25,.5].forEach((d,i)=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=i===2?1320:880;o.connect(g);g.connect(c.destination);
  g.gain.setValueAtTime(.0001,c.currentTime+d);g.gain.exponentialRampToValueAtTime(.3,c.currentTime+d+.02);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+d+.18);o.start(c.currentTime+d);o.stop(c.currentTime+d+.2)})}catch(e){}}
function grpOf(it){const c=cur();let j=c.items.indexOf(it);while(j>0&&c.items[j].ss)j--;const g=[c.items[j]];for(let k=j+1;k<c.items.length&&c.items[k].ss;k++)g.push(c.items[k]);return g}
function nextTxt(it){const c=cur();const g=grpOf(it);
  if(g.length>1){const open=g.filter(x=>(x.log||[]).length<plannedSets(x));if(open.length){const m=open.reduce((a,b)=>(b.log||[]).length<(a.log||[]).length?b:a);return `Als Nächstes: ${shortN(m.n)}, Satz ${(m.log||[]).length+1}`}it=g[g.length-1]}
  const left=plannedSets(it)-(it.log||[]).length;
  if(left>0)return `Als Nächstes: ${shortN(it.n)}, Satz ${(it.log||[]).length+1}`;
  const i=c.items.indexOf(it);const nx=c.items.slice(i+1).find(x=>(x.log||[]).length<plannedSets(x)&&!x.opt&&!x.skip)||c.items.find(x=>(x.log||[]).length<plannedSets(x)&&!x.opt&&!x.skip);
  return nx?`Als Nächstes: ${shortN(nx.n)}`:"Alle Sätze geschafft"}
function startRest(it){const c=cur();const i=c.items.indexOf(it);const nx=c.items[i+1];
  const sec=pauseSec(it.p);if(!sec)return;rest.end=Date.now()+sec*1000;
  document.getElementById("restNext").textContent=nextTxt(it);document.getElementById("restLbl").textContent="Pause";
  restBar.classList.remove("go");restBar.hidden=false;document.body.classList.add("resting");clearInterval(rest.iv);tickRest();rest.iv=setInterval(tickRest,250)}
function tickRest(){const left=(rest.end-Date.now())/1000;document.getElementById("restTime").textContent=fmtSec(left);
  if(left<=0){clearInterval(rest.iv);rest.iv=null;restBar.classList.add("go");document.getElementById("restLbl").textContent="Pause vorbei";document.getElementById("restTime").textContent="Los!";
    beep();if(navigator.vibrate)try{navigator.vibrate([200,100,200])}catch(e){}clearTimeout(rest.hide);rest.hide=setTimeout(stopRest,6000)}}
function stopRest(){clearInterval(rest.iv);rest.iv=null;restBar.hidden=true;document.body.classList.remove("resting")}
document.getElementById("restPlus").addEventListener("click",()=>{if(!rest.iv){rest.end=Date.now();clearTimeout(rest.hide);restBar.classList.remove("go");document.getElementById("restLbl").textContent="Pause";rest.iv=setInterval(tickRest,250)}rest.end+=15000;tickRest()});
document.getElementById("restSkip").addEventListener("click",stopRest);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&rest.iv)tickRest()});
/* Einheit kg/lbs pro Übung merken (Geräte sind unterschiedlich beschriftet) */
function unitKey(){const it=logCtx&&cur().items.find(x=>x.u===logCtx.u);return it?it.id:""}
function curUnit(){const k=unitKey();return (state.units&&state.units[k])||"kg"}
function setUnit(u){const k=unitKey();if(!k)return;state.units=state.units||{};if(u==="kg")delete state.units[k];else state.units[k]=u}
function setUnitUI(){const u=curUnit()==="lbs"?"lbs":"kg";document.querySelectorAll("[data-unit]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.unit===u)));
  const v=numOf(document.getElementById("logKg").value);document.getElementById("kgConv").textContent=u==="lbs"&&v!==null?`= ${r1(v*LB)} kg (wird in kg gespeichert)`:""}
document.querySelector(".unitsw").addEventListener("click",e=>{const b=e.target.closest("[data-unit]");if(!b)return;const nu=b.dataset.unit;const old=curUnit()==="lbs"?"lbs":"kg";if(nu===old)return;
  const inp=document.getElementById("logKg");const v=numOf(inp.value);if(v!==null)inp.value=String(nu==="lbs"?Math.round(v/LB*2)/2:r1(v*LB));setUnit(nu);save();setUnitUI();inp.focus()});
document.getElementById("logKg").addEventListener("input",setUnitUI);
document.getElementById("logVal").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();document.getElementById("logKg").focus()}});
document.getElementById("logKg").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();document.getElementById("logSave").click()}});
document.getElementById("logVal").addEventListener("input",updJudge);

/* Eigene Übungen */
function renderCustom(){
  document.getElementById("cCat").innerHTML=CATS.map(([k,n])=>`<option value="${k}"${k==="eigen"?" selected":""}>${n}</option>`).join("");
  const c=state.custom||[];
  document.getElementById("customChips").innerHTML=c.length?c.map(x=>`<span class="chip">${esc(x.n)}<button type="button" data-rmc="${esc(x.id)}" aria-label="${esc(x.n)} aus der Übungsliste entfernen">×</button></span>`).join(""):`<span class="empty">Eigene Übungen erscheinen in der Übungsliste.</span>`;
}
document.getElementById("cAdd").addEventListener("click",async()=>{
  const n=document.getElementById("cName").value.trim();if(!n){flash("Bitte einen Namen eingeben.");document.getElementById("cName").focus();return}
  const d=document.getElementById("cDose").value.trim();const m=d.split(/\s*[×x]\s*/);
  const v=document.getElementById("cVid").value.trim();
  const ex={id:"c_"+uid(),n,k:document.getElementById("cCat").value,s:m.length>1?m[0]:"",w:m.length>1?m.slice(1).join(" × "):d,p:"",r:"",b:document.getElementById("cNote").value.trim(),v:/^https?:\/\//.test(v)?[v]:[],l:[document.getElementById("cLoad").value],mu:document.getElementById("cMus").value.trim(),m:document.getElementById("cMat").value.split(",").map(x=>x.trim()).filter(Boolean)};
  (state.custom=state.custom||[]).push(ex);save();
  const f=document.getElementById("cImg").files[0];if(f)await setOwnImg(ex.id,f);
  ["cName","cDose","cVid","cNote","cImg","cMat","cMus"].forEach(id=>document.getElementById(id).value="");
  filter.foc=[];filter.load=[];renderLoads();renderCustom();renderCats();renderLib();flash(`„${n}“ in der Übungsliste`)});

/* Bild & Ausführung */
const exModal=document.getElementById("exModal");let exReturn=null,exOpen=null;
function exInfo(id){const it=cur().items.find(x=>x.id===id);const e=exById(id);return Object.assign({},e||{id,n:id,v:[],b:""},it&&state.mode==="train"?{s:it.s,w:it.w,p:it.p,r:it.r}:{},{b:(e&&e.b)||""})}
function openEx(id,from){exOpen=id;if(from)exReturn=from;const e=exInfo(id);const im=imgsFor(id,e.v);
  const srcTxt={own:"Eigenes Bild",pdf:"Bilder aus «Rumpf U15»",yt:"Vorschaubild aus dem Video","":""}[im.k];
  document.getElementById("exBody").innerHTML=`<div class="eyebrow">${esc((CATS.find(c=>c[0]===e.k)||["",""])[1])}</div><h3 id="exTitle">${nameHTML(e.n)}</h3>
   ${im.src.length?`<div class="bigimgs">${im.src.map(u=>`<img src="${esc(u.replace("mqdefault","hqdefault"))}" alt="${esc(e.n)}" onerror="this.remove()">`).join("")}</div><div class="imgsrc">${srcTxt}</div>`:`<p class="empty">Noch kein Bild für diese Übung.</p>`}
   ${dose(e)?`<div><b>${esc(dose(e))}</b></div>`:""}
   ${musOf(id)?`<div class="matlist"><b>Muskeln:</b> ${esc(musOf(id))}</div>`:""}
   ${exHeatHTML(id)}
   ${matLine(id)?`<div class="matlist"><b>Material:</b> ${esc(matLine(id))}</div>`:""}
   ${e.b?`<p class="note">${esc(e.b)}</p>`:""}
   ${histHTML(id)}
   <div class="mrow">${vidLinks(e.v)}
     <label class="filebtn"><button type="button" tabindex="-1">${im.k==="own"?"Anderes Bild wählen":"Eigenes Bild hochladen"}</button><input type="file" accept="image/*" id="exImgFile" aria-label="Eigenes Bild für ${esc(e.n)} hochladen"></label>
     ${im.k==="own"?`<button type="button" class="linkbtn" id="exImgDel">Eigenes Bild entfernen</button>`:""}</div>`;
  exModal.hidden=false;exModal.querySelector(".modalclose").focus()}
function histHTML(id){const h=histFor(id);if(!h.length)return "";
  const pts=h.slice(0,12).reverse().map(x=>bestKg(x.log));const nums=pts.filter(x=>x!==null);
  let spark="";if(nums.length>=2){const mn=Math.min(...nums),mx=Math.max(...nums),W=300,H=60,P=7,R=52;const xs=i=>P+i*(W-R-P)/(pts.length-1);const ys=v=>mx===mn?H/2:H-P-(v-mn)*(H-2*P)/(mx-mn);
    const d=pts.map((v,i)=>v===null?null:[xs(i),ys(v)]).filter(Boolean);
    spark=`<svg class="spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="Höchstes Gewicht pro Training, von ${mn} bis ${mx} kg"><polyline points="${d.map(p=>p.join(",")).join(" ")}" fill="none" stroke="var(--ok)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${d.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="var(--ok)"/>`).join("")}<text x="${W-2}" y="${ys(mx)+4}" text-anchor="end">${mx} kg</text>${mx!==mn?`<text x="${W-2}" y="${ys(mn)+4}" text-anchor="end">${mn} kg</text>`:""}</svg>`}
  return `<div class="histbox"><div class="eyebrow">Verlauf (${h.length} Trainings)</div>${spark}
    <table class="htab"><tbody>${h.slice(0,10).map(x=>`<tr><th scope="row">${fmtDateY(x.d)}</th><td>${x.log.map(e=>`<span class="lt-${e.st}">${esc(setTxt(e,x.w))}</span>`).join(" · ")}</td></tr>`).join("")}</tbody></table></div>`}
function closeEx(){exModal.hidden=true;exOpen=null;if(exReturn&&document.body.contains(exReturn))exReturn.focus()}
exModal.addEventListener("click",e=>{if(e.target===exModal||e.target.closest("[data-close]")){closeEx();return}
  if(e.target.id==="exImgDel"){const id=exOpen;delete state.imgs[id];save();rerenderImgs();openEx(id);flash("Eigenes Bild entfernt")}});
function resizeImage(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>{const img=new Image();img.onload=()=>{
  const max=480,sc=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement("canvas");c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);
  const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",.78))};img.onerror=rej;img.src=r.result};r.onerror=rej;r.readAsDataURL(file)})}
async function setOwnImg(id,file){
  if(!file||!/^image\//.test(file.type)){flash("Bitte eine Bilddatei wählen.");return false}
  try{const url=await resizeImage(file);state.imgs=state.imgs||{};state.imgs[id]=url;
    try{localStorage.setItem(KEY,JSON.stringify(state))}catch(err){delete state.imgs[id];flash("Speicher voll – Bild konnte nicht gespeichert werden.");return false}
    return true}catch(e){flash("Bild konnte nicht gelesen werden.");return false}}
exModal.addEventListener("change",async e=>{if(e.target.id!=="exImgFile")return;const id=exOpen;
  if(await setOwnImg(id,e.target.files[0])){rerenderImgs();openEx(id);flash("Bild gespeichert")}});
function rerenderImgs(){renderItems();if(state.mode==="edit")renderLib()}

/* ===== Muskel-Heatmap: Berechnung und Zeichnung in ../shared/heatmap.js ===== */
const heatModal=document.getElementById("heatModal");
function openHeat(i){const x=hist()[i];if(!x)return;const h=heatHTML(x);if(!h)return;
  document.getElementById("heatBody").innerHTML=`<h2 id="heatTitle">Training gespeichert ✓</h2><p class="hint">${esc(x.t||"Training")} · So stark wurden deine Muskeln heute trainiert.</p>${h}${window.CZW&&!statsView?CZW.rpeBlockHTML({key:"g:"+x.d,n:x.t||"Gym",min:CZW.gymMin(x),d:CZW.dk(new Date(x.d)),src:"gym"}):""}`;
  if(window.CZW)CZW.bindRpeBlock(document.getElementById("heatBody"));
  heatModal.hidden=false;heatModal.querySelector(".modalclose").focus()}
heatModal.addEventListener("click",e=>{if(e.target===heatModal||e.target.closest("[data-close]"))heatModal.hidden=true});

/* Escape schliesst den obersten Dialog */
document.addEventListener("keydown",e=>{if(e.key!=="Escape")return;
  if(!heatModal.hidden)heatModal.hidden=true;else if(!logModal.hidden)closeLog();else if(!exModal.hidden)closeEx();else if(!pasteModal.hidden)pasteModal.hidden=true});

/* Teilen per Link */
function b64url(bytes){let bin="";bytes.forEach(b=>bin+=String.fromCharCode(b));return btoa(bin).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function unb64url(str){const bin=atob(str.replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from(bin,c=>c.charCodeAt(0))}
async function pipe(bytes,stream){const res=new Response(new Blob([bytes]).stream().pipeThrough(stream));return new Uint8Array(await res.arrayBuffer())}
/* Kompaktes Format: Übungen aus der Liste nur als Kürzel plus Abweichungen von der Vorgabe */
function packItem(it){const e=EXBY[it.id];const o={};
  if(!e){Object.assign(o,{n:it.n,k:it.k,v:it.v||[]});["s","w","p","r"].forEach(f=>{if(it[f])o[f]=it[f]})}
  else ["s","w","p","r"].forEach(f=>{if((it[f]||"")!==(e[f]||""))o[f]=it[f]||""});
  if(it.b)o.b=it.b;if(it.kg)o.g=it.kg;if(it.goal)o.z=it.goal;if(it.opt)o.o=1;if(it.ss)o.x=1;
  return Object.keys(o).length?Object.assign({i:it.id},o):it.id}
function unpackItem(x){const o=typeof x==="string"?{i:x}:x;const e=EXBY[o.i]||{};
  const f=k=>o[k]!==undefined?o[k]:(e[k]||"");
  return [o.i,o.n||e.n||o.i,o.k||e.k||"eigen",f("s"),f("w"),f("p"),f("r"),o.b||"",o.v||e.v||[],o.x?1:0,o.g||"",o.z||"",o.o?1:0]}
async function encodeSess(){const c=cur();
  const obj={t:c.t,i:c.items.map(packItem)};if(c.a)obj.a=c.a;if(c.h)obj.h=c.h;if(c.folder)obj.f=c.folder;
  const data=new TextEncoder().encode(JSON.stringify(obj));
  if(typeof CompressionStream!=="undefined"){try{return "y"+b64url(await pipe(data,new CompressionStream("deflate-raw")))}catch(e){}}
  return "c"+b64url(data)}
async function decodeSess(code){let bytes=unb64url(code.slice(1));if(code[0]==="z"||code[0]==="y")bytes=await pipe(bytes,new DecompressionStream("deflate-raw"));
  const d=JSON.parse(new TextDecoder().decode(bytes));if((code[0]==="y"||code[0]==="c")&&d&&Array.isArray(d.i))d.i=d.i.map(unpackItem);return d}
function baseUrl(){const l=window.location;return /^https?:$/.test(l.protocol)&&!/claude\.ai$/.test(l.hostname)&&!/claudeusercontent|claude\.site/.test(l.hostname)?l.origin+l.pathname:SITE}
document.getElementById("shareBtn").addEventListener("click",async()=>{
  if(!cur().items.length){flash("Die Einheit ist noch leer.");return}
  let link;try{link=baseUrl()+"#e="+await encodeSess()}catch(e){flash("Link konnte nicht erstellt werden.");return}
  if(navigator.share&&matchMedia("(pointer:coarse)").matches){navigator.share({title:cur().t||"Trainingseinheit",url:link}).catch(()=>{});return}
  const fb=()=>{const ta=document.getElementById("planText");ta.value=link;ta.focus();ta.select();flash("Link unten markiert – jetzt kopieren.")};
  try{navigator.clipboard.writeText(link).then(()=>flash("Link kopiert – jetzt dem Athleten schicken."),fb)}catch(e){fb()}});
let importedId=null;
/* Der Link bleibt in der Adresszeile: so landet die Einheit auch in der Homescreen-App (iPhone speichert die App getrennt vom Browser). */
async function importCode(code,fromPaste){
  state.imported=state.imported||{};
  const known=state.imported[code];
  if(known&&state.sessions.some(s=>s.id===known)){state.active=known;state.mode="train";save();renderAll();flash("Einheit geöffnet");scrollTo(0,0);return true}
  try{const d=await decodeSess(code);if(!d||!Array.isArray(d.i))throw 0;
    const s={id:uid(),t:d.t||"Geteilte Einheit",a:d.a||"",h:d.h||"",folder:typeof d.f==="string"&&d.f.trim()?d.f.trim().slice(0,40):"",items:d.i.map(([id,n,k,s,w,p,r,b,v,ss,kg,goal,opt])=>({u:uid(),id,opt:!!opt,goal:GOALS[goal]?goal:"",n:EXBY[id]?EXBY[id].n:n,k,s,w,p,r,b,kg:kg||"",v:Array.isArray(v)?v.filter(u=>/^https?:\/\//.test(u)):[],ss:!!ss,log:[]}))};
    /* Gleiche Einheit schon vorhanden (gleicher Name und Athlet)? Dann aktualisieren statt doppelt anlegen. */
    const norm=x=>String(x||"").trim().toLowerCase();const importedIds=Object.values(state.imported);
    const old=state.sessions.find(o=>norm(o.t)===norm(s.t)&&norm(o.a)===norm(s.a)&&(norm(s.a)||importedIds.includes(o.id)));
    const txt=document.getElementById("shareBannerText"),undo=document.getElementById("undoImport");
    if(old){
      replacedBackup=JSON.parse(JSON.stringify(old));
      /* laufende, noch nicht abgeschlossene Sätze behalten */
      const pool={};old.items.forEach(it=>{if((it.log||[]).length)(pool[it.id]=pool[it.id]||[]).push(it.log)});
      s.items.forEach(it=>{const l=pool[it.id];if(l&&l.length)it.log=l.shift()});
      old.h=s.h;old.items=s.items;old.a=s.a||old.a;if(s.folder)old.folder=s.folder;
      state.active=old.id;state.imported[code]=old.id;importedId=null;state.mode="train";save();renderAll();
      txt.textContent=`«${old.t}» wurde vom Coach aktualisiert. Deine bisherigen Werte im Verlauf bleiben erhalten.`;undo.textContent="Alte Version zurückholen";
    }else{
      replacedBackup=null;
      state.sessions.push(s);state.active=s.id;state.imported[code]=s.id;importedId=s.id;state.mode="train";save();renderAll();
      txt.textContent="Du hast eine Einheit von deinem Coach erhalten. Sie ist jetzt unter deinen Einheiten gespeichert.";undo.textContent="Wieder entfernen";
    }
    document.getElementById("shareBanner").hidden=false;browserHint();return true
  }catch(e){flash("Die geteilte Einheit konnte nicht gelesen werden.");return false}
}
function codeFrom(str){const m=String(str||"").match(/#e=([zbyc][A-Za-z0-9_-]+)/);return m?m[1]:null}
let replacedBackup=null;
document.getElementById("undoImport").addEventListener("click",()=>{
  if(replacedBackup){const i=state.sessions.findIndex(x=>x.id===replacedBackup.id);if(i>=0)state.sessions[i]=replacedBackup;replacedBackup=null;save();renderAll();document.getElementById("shareBanner").hidden=true;flash("Alte Version wiederhergestellt");return}
  state.sessions=state.sessions.filter(s=>s.id!==importedId);if(!state.sessions.length)state.sessions.push({id:uid(),t:"Neue Einheit",a:"",h:"",items:[]});
  state.active=state.sessions[state.sessions.length-1].id;save();renderAll();document.getElementById("shareBanner").hidden=true;flash("Geteilte Einheit entfernt")});
document.getElementById("copyHereBtn").addEventListener("click",()=>{const u=location.href;
  try{navigator.clipboard.writeText(u).then(()=>flash("Link kopiert – jetzt die App öffnen"),()=>flash("Bitte Link in der Adresszeile kopieren"))}catch(e){flash("Bitte Link in der Adresszeile kopieren")}});
document.getElementById("browserClose").addEventListener("click",()=>{document.getElementById("browserBanner").hidden=true});
document.getElementById("closeBanner").addEventListener("click",()=>{document.getElementById("shareBanner").hidden=true});
const pasteModal=document.getElementById("pasteModal");
document.getElementById("cardioFields").addEventListener("keydown",e=>{if(e.key!=="Enter")return;e.preventDefault();const ids=CF.map(([k])=>"cf_"+k);const i=ids.indexOf(e.target.id);if(i>=0&&i<ids.length-1)document.getElementById(ids[i+1]).focus();else document.getElementById("logSave").click()});
/* Design: Automatisch (wie Handy) · Dunkel · Hell */
(function(){const n=document.getElementById("notifyBtn");if(n)n.addEventListener("click",()=>{if(window.CZW&&CZW.openNotify)CZW.openNotify()})})();
(function(){const b=document.getElementById("themeBtn");if(!b)return;const L={"":"Automatisch",dark:"Dunkel",light:"Hell"};
  const get=()=>{try{return localStorage.getItem("cz-theme")||""}catch(e){return ""}};
  const show=()=>{const t=get();b.innerHTML=`<span class="tdot" aria-hidden="true"></span>Design: ${L[t]}`;b.setAttribute("aria-label",`Design: ${L[t]} – tippen zum Wechseln`)};
  b.addEventListener("click",()=>{const order=["","dark","light"];const n=order[(order.indexOf(get())+1)%3];try{n?localStorage.setItem("cz-theme",n):localStorage.removeItem("cz-theme")}catch(e){}
    if(n)document.documentElement.dataset.theme=n;else delete document.documentElement.dataset.theme;show()});show()})();

/* Einheiten per Ziehen in Ordner legen (Finger: kurz gedrückt halten, dann ziehen) */
(function(){const bar=document.getElementById("sessionBar"),fbar=document.getElementById("folderBar");let d=null,timer=null,suppress=0;
  function target(x,y){const el=document.elementFromPoint(x,y);return el&&el.closest("#folderBar [data-folder],#folderBar [data-folderdrop]")}
  function activate(){if(!d)return;d.on=true;d.src.classList.add("dragsrc");const g=document.createElement("div");g.className="stabghost";g.textContent="⠿ "+(d.sess.t||"Einheit");document.body.appendChild(g);d.g=g;
    if(!fbar.innerHTML.trim()){renderFolders()}fbar.classList.add("dropping");if(!document.getElementById("dragTip")){const tip=document.createElement("div");tip.id="dragTip";tip.className="dragtip";tip.textContent="Auf einen Ordner ziehen und loslassen";fbar.appendChild(tip)}
    if(navigator.vibrate)try{navigator.vibrate(20)}catch(_){}move(d.x,d.y)}
  function move(x,y){if(!d)return;d.x=x;d.y=y;if(!d.on)return;d.g.style.left=x+"px";d.g.style.top=y+"px";const t=target(x,y);fbar.querySelectorAll(".drophover").forEach(e=>{if(e!==t)e.classList.remove("drophover")});if(t&&t.dataset.folder!=="")t.classList.add("drophover")}
  function finish(){clearTimeout(timer);if(!d)return;const on=d.on,sess=d.sess,t=on?target(d.x,d.y):null;if(d.g)d.g.remove();d.src.classList.remove("dragsrc");fbar.classList.remove("dropping");const tip=document.getElementById("dragTip");if(tip)tip.remove();fbar.querySelectorAll(".drophover").forEach(e=>e.classList.remove("drophover"));d=null;
    if(!on)return;suppress=Date.now();if(!t)return;
    const put=f=>{if(f)sess.folder=f;else delete sess.folder;save();renderBar();if(state.mode==="edit")renderHead();flash(f?`«${sess.t||"Einheit"}» liegt jetzt in «${f}»`:`«${sess.t||"Einheit"}» ist jetzt ohne Ordner`)};
    if(t.dataset.folderdrop==="__new"){folderInput("Neuer Ordner","",n=>{state.folders=state.folders||[];if(!state.folders.includes(n))state.folders.push(n);put(n)});return}
    const f=t.dataset.folder;if(f==="")return;put(f==="__none"?null:f)}
  function begin(el,x,y){const sess=state.sessions.find(z=>z.id===el.dataset.sess);if(!sess)return false;d={src:el,sess,x,y,x0:x,y0:y,on:false};return true}
  bar.addEventListener("touchstart",e=>{const el=e.target.closest(".stab");if(!el||e.touches.length>1)return;const t=e.touches[0];if(!begin(el,t.clientX,t.clientY))return;timer=setTimeout(activate,380)},{passive:true});
  bar.addEventListener("touchmove",e=>{if(!d)return;const t=e.touches[0];const dx=t.clientX-d.x0,dy=t.clientY-d.y0;
    if(!d.on&&Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)*1.2){clearTimeout(timer);d.x=t.clientX;d.y=t.clientY;activate()}  /* nach oben/unten ziehen = sofort verschieben */
    if(d&&d.on){e.preventDefault();move(t.clientX,t.clientY)}else if(Math.hypot(dx,dy)>8){clearTimeout(timer);d=null}},{passive:false});
  bar.addEventListener("touchend",e=>{if(d&&d.on)e.preventDefault();finish()});bar.addEventListener("touchcancel",finish);
  bar.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse"||e.button!==0)return;const el=e.target.closest(".stab");if(!el)return;begin(el,e.clientX,e.clientY)});
  addEventListener("pointermove",e=>{if(!d||e.pointerType!=="mouse")return;if(!d.on&&Math.hypot(e.clientX-d.x0,e.clientY-d.y0)>6)activate();move(e.clientX,e.clientY)});
  addEventListener("pointerup",e=>{if(e.pointerType==="mouse")finish()});
  bar.addEventListener("contextmenu",e=>{if(e.target.closest(".stab"))e.preventDefault()});
  document.addEventListener("click",e=>{if(Date.now()-suppress<400&&e.target.closest&&e.target.closest(".stab,#folderBar")){e.stopPropagation();e.preventDefault()}},true)})();
function folderInput(title,val,cb){askChoice(title,"",[]).then(()=>{});const list=document.getElementById("choiceList");
  list.innerHTML=`<input type="text" id="fName" value="${esc(val||"")}" placeholder="z. B. U15, Finn, Ich" autocomplete="off" style="min-height:48px;padding:10px 12px;border:1.5px solid var(--accent);border-radius:8px;font-size:1rem"><button type="button" class="primary" id="fOk"><b>Speichern</b></button>`;
  const inp=document.getElementById("fName");inp.focus();inp.select();const go=()=>{const v=inp.value.trim();if(!v){inp.focus();return}document.getElementById("choiceModal").hidden=true;cb(v)};
  document.getElementById("fOk").onclick=go;inp.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();go()}}}
document.addEventListener("change",e=>{if(e.target.id!=="sFolder")return;const c=cur();const v=e.target.value;
  if(v==="__new"){e.target.value=c.folder||"";folderInput("Neuer Ordner",c.folder?"":"",n=>{(state.folders=state.folders||[]).includes(n)||state.folders.push(n);c.folder=n;save();renderBar();renderHead();flash(`«${c.t||"Einheit"}» liegt jetzt im Ordner «${n}»`)});return}
  if(v)c.folder=v;else delete c.folder;save();renderBar();flash(v?`In Ordner «${v}» verschoben`:"Aus dem Ordner genommen")});
document.addEventListener("change",e=>{const c=e.target.closest&&e.target.closest("[data-gsocial]");if(!c)return;const id=c.dataset.gsocial,v=c.checked;sb.from("groups").update({social:v}).eq("id",id).then(async r=>{if(r.error){c.checked=!v;flash(sbMsg(r.error));return}await loadGroups();renderCoach();flash(v?"Mitglieder sehen jetzt Rangliste und Trainings":"Rangliste für Mitglieder ausgeschaltet")})});
document.addEventListener("keydown",e=>{if(e.key!=="Enter")return;if(e.target.id==="gNewName"){e.preventDefault();document.getElementById("gNewOk").click()}else if(e.target.id==="gRenName"){e.preventDefault();const b=document.querySelector("[data-grenok]");if(b)b.click()}});
document.getElementById("acctModal").addEventListener("change",async e=>{if(e.target.id!=="acOptOut")return;const v=e.target.checked;e.target.disabled=true;
  const {error}=await sb.from("profiles").update({share_opt_out:v}).eq("id",sbUser.id);e.target.disabled=false;
  if(error){e.target.checked=!v;document.getElementById("acShareMsg").textContent=sbMsg(error);return}flash(v?"Wird nicht mehr mit dem Coach geteilt":"Wird wieder mit dem Coach geteilt");acctCoach()});
let assignCb=null;
document.getElementById("assignModal").addEventListener("click",e=>{if(e.target.id==="assignModal"||e.target.closest("[data-close]")){document.getElementById("assignModal").hidden=true;if(assignCb){const f=assignCb;assignCb=null;f(null)}return}
  if(e.target.closest("#assignSave")){if(assignCb){const f=assignCb;assignCb=null;document.getElementById("assignModal").hidden=true;f(new Set([...document.querySelectorAll("#assignList input:checked")].map(i=>i.value)))}else saveAssign()}});
function pickChecks(title,hint,items){return new Promise(res=>{document.getElementById("assignTitle").textContent=title;document.getElementById("assignHint").textContent=hint||"";
  document.getElementById("assignList").innerHTML=items.length?items.map(x=>`<label><input type="checkbox" value="${esc(x.id)}"${x.on?" checked":""}> ${esc(x.label)}</label>`).join(""):`<p class="empty">Nichts zum Auswählen.</p>`;
  assignCb=res;document.getElementById("assignModal").hidden=false})}
/* ===== Konto & Sync mit Supabase (freiwillig) ===== */
const SB_URL="https://momvxwtwrciwrkepkeig.supabase.co",SB_KEY="sb_publishable_m4X4Gblz8gWM0XAngsjiiQ_K1WbhBVl";
let sb=null,sbUser=null,sbT=null,sbBusy=false,sbDirty=false,sbLast=0,sbErr="";
const acctModal=document.getElementById("acctModal"),acctBtn=document.getElementById("acctBtn");
/* Körpergewicht geht in eine eigene, private Tabelle – ein Coach sieht es nie */
function sbPayload(){const {mode,bw,delB,...rest}=state;return rest}
function sbPrivate(){return {bw:state.bw||[],delB:state.delB||[]}}
/* Zwei Stände zusammenführen: Trainings und Einheiten gehen nie verloren, Gelöschtes bleibt gelöscht */
function mergeStates(a,b){/* b = neuerer Stand gewinnt bei Konflikten */
  const delH=[...new Set([...(a.delH||[]),...(b.delH||[])])],delS=[...new Set([...(a.delS||[]),...(b.delS||[])])];
  const hk=h=>h.d+"|"+h.sid;const H=new Map();(a.hist||[]).concat(b.hist||[]).forEach(h=>{if(!delH.includes(hk(h)))H.set(hk(h),h)});
  const S=new Map();(a.sessions||[]).concat(b.sessions||[]).forEach(x=>{if(!delS.includes(x.id))S.set(x.id,x)});
  const C=new Map();(a.custom||[]).concat(b.custom||[]).forEach(x=>C.set(x.id,x));
  const delB=[...new Set([...(a.delB||[]),...(b.delB||[])])];const B=new Map();(a.bw||[]).concat(b.bw||[]).forEach(x=>{if(!delB.includes(x.d))B.set(x.d,x)});
  const out=Object.assign({},a,b,{hist:[...H.values()].sort((x,y)=>x.d-y.d),sessions:[...S.values()],custom:[...C.values()],delH,delS,bw:[...B.values()],delB,
    units:Object.assign({},a.units||{},b.units||{}),imgs:Object.assign({},a.imgs||{},b.imgs||{}),imported:Object.assign({},a.imported||{},b.imported||{})});
  if(!out.sessions.length)out.sessions=[{id:uid(),t:"Neue Einheit",a:"",h:"",items:[]}];
  if(!out.sessions.some(x=>x.id===out.active))out.active=out.sessions[0].id;return out}
function acctUI(){const line=document.getElementById("acctLine"),who=document.getElementById("acctWho");
  acctBtn.hidden=!!sbUser;who.hidden=!sbUser;if(!sbUser)return;const nm=(sbUser.user_metadata||{}).name||String(sbUser.email||"").split("@")[0];
  who.className=sbErr?"err":"";who.title=sbErr?"Gerade offline – wird automatisch nachgeholt":"Alles in deinem Konto gesichert";
  who.innerHTML=`Angemeldet als: <b>${esc(nm)}</b><span class="dot" aria-hidden="true"></span>`}
function sbQueue(){if(!sb||!sbUser)return;sbDirty=true;clearTimeout(sbT);sbT=setTimeout(sbPush,1500)}
async function sbPush(){if(!sb||!sbUser||sbBusy)return;sbBusy=true;sbDirty=false;
  try{const now=new Date().toISOString();const {error}=await sb.from("app_state").upsert({user_id:sbUser.id,data:sbPayload(),updated_at:now});if(error)throw error;
    try{await sb.from("private_state").upsert({user_id:sbUser.id,data:sbPrivate(),updated_at:now})}catch(_){}pushAssignUpdates();sbLast=Date.now();sbErr=""}
  catch(e){sbErr=String(e&&e.message||e);sbDirty=true}finally{sbBusy=false;acctUI();if(sbDirty&&!sbErr)sbQueue()}}
async function sbPull(first){if(!sb||!sbUser)return;try{const {data,error}=await sb.from("app_state").select("data,updated_at").eq("user_id",sbUser.id).maybeSingle();if(error)throw error;
    let priv=null;try{const r=await sb.from("private_state").select("data").eq("user_id",sbUser.id).maybeSingle();if(!r.error&&r.data)priv=r.data.data}catch(_){}
    if(data&&data.data&&Array.isArray(data.data.sessions)){const remote=Object.assign({},data.data,priv?{bw:priv.bw||[],delB:priv.delB||[]}:{});const remoteNewer=(remote.upd||0)>(state.upd||0);
      const mode=state.mode;const merged=remoteNewer?mergeStates(state,remote):mergeStates(remote,state);merged.mode=mode;
      const before=JSON.stringify(sbPayload());state=merged;syncNames(state);try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}
      if(JSON.stringify(sbPayload())!==before){renderCustom();renderAll()}
      const {bw:_b,delB:_d,...rmain}=remote;if(JSON.stringify(sbPayload())!==JSON.stringify(rmain)||JSON.stringify(sbPrivate())!==JSON.stringify(priv?{bw:priv.bw||[],delB:priv.delB||[]}:{bw:[],delB:[]})||"bw" in data.data)await sbPush()}
    else await sbPush();
    await pullAssignments();sbErr="";if(first)flash("Mit deinem Konto synchronisiert")}catch(e){sbErr=String(e&&e.message||e)}acctUI()}
function acctRender(msg){const b=document.getElementById("acctBody");
  if(!sb){b.innerHTML=`<p>Die Anmeldung braucht Internet. Bitte später nochmals versuchen.</p>`;return}
  if(sbUser){const nm=(sbUser.user_metadata||{}).name||"";b.innerHTML=`<p>Angemeldet als <b>${esc(nm||sbUser.email)}</b>${nm?`<br><span class="small">${esc(sbUser.email)}</span>`:""}</p>
      <p class="hint">${sbErr?"Gerade keine Verbindung – deine Daten sind auf dem Handy gespeichert und werden automatisch nachgeladen.":`✓ Einheiten, Trainings und eigene Übungen sind in deinem Konto gesichert${sbLast?` (zuletzt ${new Date(sbLast).toLocaleTimeString("de-CH",{hour:"2-digit",minute:"2-digit"})})`:""}. Auf einem anderen Gerät einfach mit der gleichen E-Mail anmelden.`}</p>
      <div class="acctrow"><button type="button" class="primary" id="acSync">↻ Jetzt synchronisieren</button><button type="button" id="acOut">Abmelden</button></div><p class="accterr" id="acErr">${esc(msg||"")}</p>
      <div class="coachbox" id="acCoach"><p class="small">Lädt …</p></div>`;acctCoach();return}
  b.innerHTML=`<p class="hint">Freiwillig: Mit einem Konto sind deine Einheiten und Trainings gesichert und auf jedem Gerät gleich – auch nach Handywechsel oder gelöschtem Browser.</p>
    <form class="acctform" id="acForm" autocomplete="on"><label>E-Mail<input type="email" id="acMail" autocomplete="email" required inputmode="email" autocapitalize="off"></label>
    <label>Passwort (mind. 6 Zeichen)<input type="password" id="acPw" autocomplete="current-password" required minlength="6"></label>
    <label>Name (nur bei neuem Konto)<input type="text" id="acName" autocomplete="name" placeholder="z. B. Finn"></label>
    <div class="acctrow"><button type="submit" class="primary" id="acIn">Anmelden</button><button type="button" id="acUp">Neues Konto erstellen</button></div>
    <p class="accterr" id="acErr">${esc(msg||"")}</p><p class="small">Passwort vergessen? Dem Coach Bescheid geben.</p></form>`}
async function checkCoach(){if(!sb||!sbUser){isCoach=false}else{try{const r=await sb.rpc("is_coach");isCoach=!r.error&&r.data===true}catch(e){isCoach=false}}
  document.getElementById("coachTab").hidden=!isCoach;if(isCoach)await loadAssign();else loadMyGroups();if(!isCoach&&state.mode==="coach")setMode("train")}
async function acctCoach(){const box=document.getElementById("acCoach");if(!box||!sb||!sbUser)return;
  if(isCoach){box.innerHTML=`<p class="small">Du bist als <b>Coach</b> angemeldet. Deine Spieler und ihre Trainings findest du im Tab «Coaching».</p>`;return}
  try{const {data,error}=await sb.from("profiles").select("share_opt_out").eq("id",sbUser.id).maybeSingle();if(error)throw error;const out=!!(data&&data.share_opt_out);
    box.innerHTML=(myGroups.length?`<p class="small" style="margin:0 0 8px">Deine Gruppen: <b>${myGroups.map(g=>esc(g.name)).join(", ")}</b></p>`:"")+`<label style="display:flex;gap:10px;align-items:flex-start;cursor:pointer"><input type="checkbox" id="acOptOut"${out?" checked":""} style="width:20px;height:20px;margin-top:2px"><span><b>Nicht mit dem Coach teilen</b><br><span class="small">${out?"Dein Coach sieht deine absolvierten Trainings nicht. Er kann dir weiterhin Einheiten, Wochenplan und Ernährungsplan schicken.":"Dein Coach sieht deine absolvierten Trainings (nur lesen). Dein Körpergewicht sieht er nie. Einheiten und Pläne vom Coach bekommst du so oder so."}</span></span></label><p class="accterr" id="acShareMsg"></p>`}
  catch(e){box.innerHTML=`<p class="small">Teilen mit dem Coach ist noch nicht eingerichtet.</p>`}}
/* ===== Coaching: Einheiten planen und Spielern zuweisen ===== */
var isCoach=false,coachAssign=[],coachPlayerData={},assignSid=null;
function sessPayload(x){return {id:x.id,t:x.t||"",a:x.a||"",h:x.h||"",items:(x.items||[]).map(it=>{const {log,xs,skip,temp,added,...r}=it;return r})}}
async function loadAssign(){if(!isCoach)return;try{const {data,error}=await sb.from("assignments").select("id,player_id,sid,title,session,updated_at").eq("coach_id",sbUser.id);if(!error)coachAssign=data||[]}catch(e){}}
async function loadPlayerData(){coachPlayerData={};const ids=coachPlayers.filter(p=>p.shares!==false).map(p=>p.player_id);if(!ids.length)return;
  try{const {data,error}=await sb.from("app_state").select("user_id,data,updated_at").in("user_id",ids);if(!error)(data||[]).forEach(r=>coachPlayerData[r.user_id]={hist:(r.data&&r.data.hist)||[],at:r.updated_at})}catch(e){}}
/* ===== Gruppen ===== */
var coachGroups=[],myGroups=[],groupFeeds={},boardPeriod="w",coachFilter="",openBoard=null;
async function loadGroups(){coachGroups=[];if(!isCoach)return;try{const g=await sb.from("groups").select("id,name,social,sids").eq("coach_id",sbUser.id);if(g.error)return;
  const ids=(g.data||[]).map(x=>x.id);let mem=[];if(ids.length){const m=await sb.from("group_members").select("group_id,player_id").in("group_id",ids);if(!m.error)mem=m.data||[]}
  coachGroups=(g.data||[]).map(x=>Object.assign({},x,{sids:x.sids||[],members:mem.filter(m=>m.group_id===x.id).map(m=>m.player_id)})).sort((a,b)=>a.name.localeCompare(b.name))}catch(e){}}
async function loadMyGroups(){myGroups=[];groupFeeds={};if(!sb||!sbUser||isCoach)return;try{const r=await sb.rpc("my_groups");if(r.error)return;myGroups=r.data||[];
  await Promise.all(myGroups.filter(g=>g.social).map(async g=>{const f=await sb.rpc("group_feed",{gid:g.id});if(!f.error)groupFeeds[g.id]=f.data||[]}))}catch(e){}if(state.mode==="stats")renderStats()}
async function loadFeed(gid){try{const f=await sb.rpc("group_feed",{gid});if(!f.error)groupFeeds[gid]=f.data||[]}catch(e){}}
function monthStart(){const d=new Date();d.setHours(0,0,0,0);d.setDate(1);return d.getTime()}
function boardHTML(gid,title){const rows=groupFeeds[gid];if(!rows)return `<p class="small">Lädt …</p>`;const from=boardPeriod==="w"?wkOf(Date.now()):monthStart();
  const rank=rows.map(r=>({id:r.player_id,name:r.name,n:(r.trainings||[]).filter(t=>+t.d>=from).length})).sort((a,b)=>b.n-a.n||a.name.localeCompare(b.name));
  let place=0,prev=null;rank.forEach((r,i)=>{if(r.n!==prev){place=i+1;prev=r.n}r.place=place});
  const me=sbUser&&sbUser.id;
  const feed=[];rows.forEach(r=>(r.trainings||[]).forEach(t=>feed.push(Object.assign({name:r.name,me:r.player_id===me},t))));feed.sort((a,b)=>b.d-a.d);
  const prTxt=t=>(t.prs||[]).slice(0,2).map(x=>{const e=exById(x.id);return `🏆 ${esc(shortN((e&&e.n)||x.n||""))}${x.kg?" "+esc(kgTxt(x.kg)):x.v?" "+esc(x.v):""}`}).join(" · ");
  return `<div class="board"><div class="cats" role="group" aria-label="Zeitraum"><button type="button" class="cat" data-bp="w" aria-pressed="${boardPeriod==="w"}">Diese Woche</button><button type="button" class="cat" data-bp="m" aria-pressed="${boardPeriod==="m"}">Dieser Monat</button></div>
    <ol class="rank">${rank.map(r=>`<li class="${r.id===me?"me":""}"><span class="rp">${r.place}.</span><span class="rn">${esc(r.name)}${r.id===me?" (du)":""}</span><b>${r.n}</b><span class="small">Training${r.n===1?"":"s"}</span></li>`).join("")||`<li class="small">Noch keine Mitglieder.</li>`}</ol>
    <h4 class="eyebrow" style="margin:14px 0 4px">Letzte Trainings</h4>
    <ul class="feed">${feed.slice(0,25).map(t=>`<li><b>${esc(t.name)}</b> <span class="small">${fmtDate(+t.d)}</span><br>${esc(t.t||"Training")} · ${t.sets} Sätze${(t.prs||[]).length?` · ${prTxt(t)}`:""}</li>`).join("")||`<li class="small">In den letzten 60 Tagen noch keine Trainings.</li>`}</ul></div>`}
function myGroupsHTML(){if(statsView||!myGroups.length)return "";return myGroups.map(g=>`<div class="card"><div class="dhead"><h2>${esc(g.name)}</h2><span class="small">Coach: ${esc(g.coach_name||"")}</span></div>
  ${g.social?boardHTML(g.id):`<p class="small">Du bist Mitglied dieser Gruppe.</p>`}</div>`).join("")}
/* Gruppen-Einheiten als Einzel-Zuweisungen pflegen */
function sidsOfPlayer(pid,exceptG){const set=new Set();coachGroups.forEach(g=>{if(g.id!==exceptG&&g.members.includes(pid))g.sids.forEach(x=>set.add(x))});return set}
async function grantSids(pids,sids){const now=new Date().toISOString();const rows=[];pids.forEach(pid=>sids.forEach(sid=>{const x=state.sessions.find(z=>z.id===sid);if(x)rows.push({coach_id:sbUser.id,player_id:pid,sid,title:x.t||"Einheit",session:sessPayload(x),updated_at:now})}));
  if(rows.length){const r=await sb.from("assignments").upsert(rows,{onConflict:"coach_id,player_id,sid"});if(r.error)throw r.error}}
async function revokeSids(pids,sids,g){for(const pid of pids){const keep=sidsOfPlayer(pid,g);for(const sid of sids){if(keep.has(sid))continue;const r=await sb.from("assignments").delete().eq("coach_id",sbUser.id).eq("player_id",pid).eq("sid",sid);if(r.error)throw r.error}}}
async function groupMembers(gid){const g=coachGroups.find(x=>x.id===gid);if(!g)return;if(!coachPlayers.length){flash("Noch keine Spieler mit Konto.");return}
  const want=await pickChecks(`Mitglieder von «${g.name}»`,"Neue Mitglieder bekommen die Einheiten der Gruppe automatisch.",coachPlayers.map(p=>({id:p.player_id,label:p.name||p.email||"Spieler",on:g.members.includes(p.player_id)})));if(!want)return;
  const add=[...want].filter(x=>!g.members.includes(x)),rem=g.members.filter(x=>!want.has(x));
  try{if(add.length){const r=await sb.from("group_members").upsert(add.map(pid=>({group_id:gid,player_id:pid})));if(r.error)throw r.error;await grantSids(add,g.sids)}
    for(const pid of rem){const r=await sb.from("group_members").delete().eq("group_id",gid).eq("player_id",pid);if(r.error)throw r.error}
    g.members=[...want];if(rem.length)await revokeSids(rem,g.sids,gid);flash(`«${g.name}»: ${want.size} Mitglied${want.size===1?"":"er"}`)}catch(e){flash("Speichern ging nicht: "+sbMsg(e))}
  await Promise.all([loadGroups(),loadAssign()]);if(openBoard===gid)await loadFeed(gid);renderCoach()}
async function groupSessions(gid){const g=coachGroups.find(x=>x.id===gid);if(!g)return;const S=state.sessions.filter(x=>!x.free);
  const want=await pickChecks(`Einheiten für «${g.name}»`,"Alle Mitglieder bekommen diese Einheiten automatisch – auch Spieler, die später dazukommen.",S.map(x=>({id:x.id,label:x.t||"Ohne Titel",on:g.sids.includes(x.id)})));if(!want)return;
  const add=[...want].filter(x=>!g.sids.includes(x)),rem=g.sids.filter(x=>!want.has(x));
  try{const r=await sb.from("groups").update({sids:[...want]}).eq("id",gid);if(r.error)throw r.error;await grantSids(g.members,add);g.sids=[...want];await revokeSids(g.members,rem,gid);flash(`«${g.name}»: ${want.size} Einheit${want.size===1?"":"en"} zugewiesen`)}catch(e){flash("Speichern ging nicht: "+sbMsg(e))}
  await Promise.all([loadGroups(),loadAssign()]);renderCoach()}
/* Neue Einheiten des Coaches: Gruppen-Zuweisungen bei Änderungen mitnehmen (Titel/Inhalt via pushAssignUpdates) */
var coachSugg=[];
async function loadSugg(){coachSugg=[];try{const r=await sb.from("exercise_suggestions").select("id,user_id,data,created_at").eq("status","open");if(!r.error)coachSugg=(r.data||[]).sort((a,b)=>a.created_at<b.created_at?-1:1)}catch(e){}}
function exLine(e){const cat=(CATS.find(c=>c[0]===e.k)||[,""])[1];return [cat,(e.l||[]).map(l=>LOADN[l]).join(", "),[e.s,e.w].filter(Boolean).join(" × "),e.p&&"Pause "+e.p,(e.m||[]).join(", "),e.mu].filter(Boolean).join(" · ")}
function suggCardHTML(){const rows=coachSugg.map(x=>{const e=x.data||{};return `<div class="crow"><div class="cmain"><b>${esc(e.n||"Übung")}</b><span class="cmeta">von ${esc(e.by||pName(x.user_id))} · ${esc(exLine(e))}</span>${e.b?`<span class="cmeta">${esc(e.b)}</span>`:""}${(e.v||[])[0]?`<span class="cmeta"><a href="${esc(e.v[0])}" target="_blank" rel="noopener">Video</a></span>`:""}</div>
    <div class="cbtns"><button type="button" class="primary" data-sapp="${esc(x.id)}">Freigeben</button><button type="button" data-sedit="${esc(x.id)}">Anpassen & freigeben</button><button type="button" class="danger" data-srej="${esc(x.id)}">Ablehnen</button></div></div>`}).join("");
  const sh=SHARED.map(e=>`<div class="crow"><div class="cmain"><b>${esc(e.n)}</b><span class="cmeta">${esc(exLine(e))}${e.by?" · vorgeschlagen von "+esc(e.by):""}</span></div><div class="cbtns"><button type="button" data-shedit="${esc(e.id)}">Bearbeiten</button><button type="button" class="danger" data-shdel="${esc(e.id)}">Entfernen</button></div></div>`).join("");
  return `<div class="card"><h2>Übungs-Vorschläge${coachSugg.length?` <span class="small">(${coachSugg.length} offen)</span>`:""}</h2>${rows||`<p class="empty">Keine offenen Vorschläge. Spieler können eigene Übungen mit «Übung vorschlagen» an dich schicken.</p>`}
    ${SHARED.length?`<details class="ctable" style="margin-top:10px"><summary>Freigegebene Übungen (${SHARED.length})</summary>${sh}</details>`:""}</div>`}
async function approveSugg(x,edited){const e=Object.assign({},x.data||{},edited||{});const id="s_"+uid();const data=Object.assign({},e,{from:(x.data||{}).id||null});delete data.id;delete data.own;
  const r=await sb.from("shared_exercises").insert({id,data,created_by:sbUser.id});if(r.error){flash("Freigeben ging nicht: "+sbMsg(r.error));return}
  await sb.from("exercise_suggestions").update({status:"approved",decided_at:new Date().toISOString()}).eq("id",x.id);await Promise.all([loadSugg(),loadShared()]);renderCoach();flash(`«${e.n}» ist jetzt für alle in der Übungsliste`)}
async function openCoach(){if(!isCoach)return;await Promise.all([loadPlayers(),loadAssign(),loadGroups(),loadSugg()]);await loadPlayerData();if(openBoard)await loadFeed(openBoard);if(state.mode==="coach")renderCoach()}
function pName(id){const p=coachPlayers.find(x=>x.player_id===id);return p?(p.name||p.email||"Spieler"):"Spieler"}
function renderCoach(){const el=document.getElementById("coachView");if(!el)return;
  const S=state.sessions.filter(x=>!x.free).sort((a,b)=>(a.folder||"\uffff").localeCompare(b.folder||"\uffff","de"));let lastF;
  const sessRows=S.map(x=>{const fh=x.folder!==lastF&&(S.some(z=>z.folder))?`<h4 class="eyebrow" style="margin:14px 0 2px">${esc(x.folder||"Ohne Ordner")}</h4>`:"";lastF=x.folder;const as=coachAssign.filter(a=>a.sid===x.id);const n=x.items.length;
    return fh+`<div class="crow"><div class="cmain"><b>${esc(x.t||"Ohne Titel")}</b><span class="cmeta">${n} Übung${n===1?"":"en"}${x.a?" · "+esc(x.a):""}</span>
      ${as.length?`<div class="chips">${as.map(a=>`<span class="chip">${esc(pName(a.player_id))}<button type="button" data-unassign="${esc(a.id)}" aria-label="${esc(pName(a.player_id))} entfernen" title="Zuweisung entfernen">×</button></span>`).join("")}</div>`:""}</div>
      <div class="cbtns"><button type="button" class="primary" data-assign="${esc(x.id)}">Spielern zuweisen</button><button type="button" data-cedit="${esc(x.id)}">Bearbeiten</button></div></div>`}).join("")||`<p class="empty">Noch keine Einheiten.</p>`;
  const groupRows=coachGroups.map(g=>`<div class="crow"><div class="cmain"><b>${esc(g.name)}</b><span class="cmeta">${g.members.length} Mitglied${g.members.length===1?"":"er"} · ${g.sids.length} Einheit${g.sids.length===1?"":"en"}</span>
      ${g.members.length?`<div class="chips">${g.members.map(pid=>`<span class="chip plain">${esc(pName(pid))}</span>`).join("")}</div>`:""}
      ${g.sids.length?`<div class="chips">${g.sids.map(sid=>{const x=state.sessions.find(z=>z.id===sid);return `<span class="chip plain" style="background:var(--bg);color:var(--ink)">${esc(x?x.t:"(gelöscht)")}</span>`}).join("")}</div>`:""}
      <label class="small" style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" data-gsocial="${esc(g.id)}"${g.social?" checked":""}> Mitglieder sehen Rangliste und Trainings der anderen</label></div>
      <div class="cbtns"><button type="button" class="primary" data-gmem="${esc(g.id)}">Mitglieder</button><button type="button" data-gses="${esc(g.id)}">Einheiten</button><button type="button" data-gboard="${esc(g.id)}" aria-expanded="${openBoard===g.id}">Rangliste</button><button type="button" data-gren="${esc(g.id)}">Umbenennen</button><button type="button" class="danger" data-gdel="${esc(g.id)}">Löschen</button></div>
      ${openBoard===g.id?`<div style="flex-basis:100%">${boardHTML(g.id)}</div>`:""}</div>`).join("");
  const fg=coachFilter&&coachGroups.find(g=>g.id===coachFilter);
  const plRows=coachPlayers.filter(p=>!fg||fg.members.includes(p.player_id)).map(p=>{const d=coachPlayerData[p.player_id]||{hist:[]};const H=d.hist.slice().sort((a,b)=>b.d-a.d);const last=H[0];const as=coachAssign.filter(a=>a.player_id===p.player_id);
    const wk=H.filter(h=>Date.now()-h.d<7*864e5).length;
    const sh=p.shares!==false;
    return `<div class="crow"><div class="cmain"><b>${esc(p.name||p.email||"Spieler")}</b><span class="cmeta">${sh?`${H.length} Training${H.length===1?"":"s"} · ${wk} in den letzten 7 Tagen${last?` · zuletzt ${fmtDate(last.d)}: ${esc(last.t||"Training")}`:""}`:"Teilt keine Resultate – du kannst ihm trotzdem Einheiten schicken"}${p.confirmed===false?" · E-Mail noch nicht bestätigt":""}</span>
      <div class="chips">${as.length?as.map(a=>`<span class="chip">${esc(a.title||"Einheit")}<button type="button" data-unassign="${esc(a.id)}" aria-label="${esc(a.title||"Einheit")} entfernen" title="Zuweisung entfernen">×</button></span>`).join(""):`<span class="cmeta">Noch keine Einheit zugewiesen</span>`}</div></div>
      <div class="cbtns">${sh?`<button type="button" data-cview="${esc(p.player_id)}">Trainings ansehen</button>`:""}</div></div>`}).join("");
  el.innerHTML=suggCardHTML()+`<div class="card"><div class="dhead"><h2>Einheiten</h2><button type="button" id="cNew">＋ Neue Einheit</button></div>${sessRows}</div>
    <div class="card"><div class="dhead"><h2>Gruppen</h2><button type="button" id="gNew">＋ Neue Gruppe</button></div><div id="gNewRow"></div>${groupRows||`<p class="empty">Noch keine Gruppen. Lege z. B. «U15» an und füge Spieler hinzu.</p>`}</div>
    <div class="card"><h2>Spieler</h2>${coachGroups.length?`<div class="cats" role="group" aria-label="Nach Gruppe filtern" style="margin-bottom:6px"><button type="button" class="cat" data-cfilter="" aria-pressed="${!coachFilter}">Alle</button>${coachGroups.map(g=>`<button type="button" class="cat" data-cfilter="${esc(g.id)}" aria-pressed="${coachFilter===g.id}">${esc(g.name)}</button>`).join("")}</div>`:""}${plRows||`<p class="empty">Noch keine Spieler. Sobald sich ein Spieler in der App ein Konto erstellt, erscheint er hier – ausser er wählt «Nicht mit dem Coach teilen».</p>`}
    <div class="toolbar"><button type="button" id="cReload">↻ Aktualisieren</button></div></div>`}
function openAssign(sid){const x=state.sessions.find(z=>z.id===sid);if(!x)return;assignSid=sid;assignCb=null;if(!coachPlayers.length){flash("Noch keine Spieler – sie erscheinen, sobald sie ein Konto haben.");return}
  document.getElementById("assignTitle").textContent=`«${x.t||"Einheit"}» zuweisen`;document.getElementById("assignHint").textContent="Die Einheit erscheint beim Spieler automatisch in der App. Änderungen, die du später machst, kommen auch automatisch an.";
  const on=new Set(coachAssign.filter(a=>a.sid===sid).map(a=>a.player_id));
  document.getElementById("assignList").innerHTML=coachPlayers.map(p=>`<label><input type="checkbox" value="${esc(p.player_id)}"${on.has(p.player_id)?" checked":""}> ${esc(p.name||p.email||"Spieler")}</label>`).join("");document.getElementById("assignModal").hidden=false}
async function saveAssign(){const x=state.sessions.find(z=>z.id===assignSid);if(!x)return;const want=new Set([...document.querySelectorAll("#assignList input:checked")].map(i=>i.value));
  const cur0=coachAssign.filter(a=>a.sid===x.id);const now=new Date().toISOString();let err=null;
  const add=[...want].map(pid=>({coach_id:sbUser.id,player_id:pid,sid:x.id,title:x.t||"Einheit",session:sessPayload(x),updated_at:now}));
  if(add.length){const r=await sb.from("assignments").upsert(add,{onConflict:"coach_id,player_id,sid"});if(r.error)err=r.error}
  for(const a of cur0.filter(a=>!want.has(a.player_id))){const r=await sb.from("assignments").delete().eq("id",a.id);if(r.error)err=r.error}
  document.getElementById("assignModal").hidden=true;await loadAssign();renderCoach();flash(err?"Speichern ging nicht: "+sbMsg(err):`Zuweisung gespeichert – ${want.size} Spieler`)}
/* Änderungen an zugewiesenen Einheiten automatisch nachschicken */
async function pushAssignUpdates(){if(!isCoach||!coachAssign.length)return;const now=new Date().toISOString();const ups=[];
  coachAssign.forEach(a=>{const x=state.sessions.find(z=>z.id===a.sid);if(!x)return;const pl=sessPayload(x);if(JSON.stringify(pl)!==JSON.stringify(a.session)||a.title!==(x.t||"Einheit")){ups.push({coach_id:sbUser.id,player_id:a.player_id,sid:a.sid,title:x.t||"Einheit",session:pl,updated_at:now});a.session=pl;a.title=x.t||"Einheit"}});
  if(ups.length)try{await sb.from("assignments").upsert(ups,{onConflict:"coach_id,player_id,sid"})}catch(e){}}
/* Spieler: zugewiesene Einheiten übernehmen */
async function pullAssignments(){if(!sb||!sbUser)return;let rows;try{const {data,error}=await sb.from("assignments").select("id,sid,title,session,updated_at,coach_id").eq("player_id",sbUser.id);if(error)return;rows=data||[]}catch(e){return}
  const dis=new Set(state.dismissed||[]);let changed=false,news=[],ups=[];const ids=new Set(rows.map(r=>r.id));
  rows.forEach(r=>{if(dis.has(r.id))return;const loc=state.sessions.find(x=>x.assign===r.id);const src=r.session||{};
    const mk=()=>({t:r.title||src.t||"Einheit",a:src.a||"",h:src.h||"",items:(src.items||[]).map(it=>fixItem(Object.assign({},it,{u:uid(),log:[],xs:0})))});
    /* gleiche Einheit schon da (z. B. früher per Link bekommen)? Dann diese übernehmen statt doppelt anlegen */
    const twin=!loc&&state.sessions.find(x=>!x.assign&&!x.free&&String(x.t||"").trim().toLowerCase()===String(r.title||src.t||"").trim().toLowerCase());
    if(twin){twin.assign=r.id;twin.coachUpd=r.updated_at;if(!twin.items.some(it=>(it.log||[]).length)){const fo=twin.folder;Object.assign(twin,mk());if(fo)twin.folder=fo}changed=true}
    else if(!loc){state.sessions.push(Object.assign({id:uid(),assign:r.id,coachUpd:r.updated_at},mk()));news.push(r.title);changed=true}
    else if(loc.coachUpd!==r.updated_at&&!loc.items.some(it=>(it.log||[]).length)){Object.assign(loc,mk(),{coachUpd:r.updated_at});ups.push(r.title);changed=true}});
  state.sessions.filter(x=>x.assign&&!ids.has(x.assign)).forEach(x=>{if(!x.items.some(it=>(it.log||[]).length)){state.sessions=state.sessions.filter(z=>z!==x);(state.delS=state.delS||[]).push(x.id);changed=true}else delete x.assign});
  if(!state.sessions.length)state.sessions.push({id:uid(),t:"Neue Einheit",a:"",h:"",items:[]});if(!state.sessions.some(x=>x.id===state.active))state.active=state.sessions[0].id;
  if(changed){save();renderAll();if(news.length)flash(`Neu vom Coach: ${news.join(", ")}`);else if(ups.length)flash(`Vom Coach aktualisiert: ${ups.join(", ")}`)}}
/* alle registrierten Spieler (SQL Teil 9); ohne Teil 9: nur die, die teilen */
async function coachPlayersRPC(){try{const r=await sb.rpc("coach_players");if(!r.error)return {list:r.data||[],old:false}}catch(e){}
  try{const r=await sb.rpc("my_players");return {list:(r.data||[]).map(p=>Object.assign({shares:true,confirmed:true},p)),old:true}}catch(e){return {list:[],old:true}}}
async function loadPlayers(){coachPlayers=[];if(!sb||!sbUser)return;try{coachPlayers=(await coachPlayersRPC()).list}catch(e){}if(state.mode==="stats")renderStats()}
async function viewPlayer(id){if(!id){statsView=null;statSel=null;renderStats();return}const p=coachPlayers.find(x=>x.player_id===id);
  try{const {data,error}=await sb.from("app_state").select("data,updated_at").eq("user_id",id).maybeSingle();if(error)throw error;
    statsView={id,name:p?(p.name||p.email):"Spieler",hist:((data&&data.data&&data.data.hist)||[]).slice(),at:data&&data.updated_at};statSel=null;renderStats();scrollTo({top:0})}
  catch(e){flash("Trainings konnten nicht geladen werden.")}}
function sbMsg(e){const m=String(e&&e.message||e||"");if(/Invalid login/i.test(m))return "E-Mail oder Passwort stimmt nicht.";if(/already registered|already exists/i.test(m))return "Für diese E-Mail gibt es schon ein Konto – bitte «Anmelden».";
  if(/Password should be/i.test(m))return "Das Passwort ist zu kurz (mind. 6 Zeichen).";if(/valid email|invalid.*email/i.test(m))return "Bitte eine gültige E-Mail-Adresse eingeben.";if(/Email not confirmed/i.test(m))return "Die E-Mail ist noch nicht bestätigt.";if(/fetch|network/i.test(m))return "Keine Verbindung – bitte Internet prüfen.";return m}
acctBtn.addEventListener("click",()=>{acctRender();acctModal.hidden=false});document.getElementById("acctWho").addEventListener("click",()=>{acctRender();acctModal.hidden=false});
acctModal.addEventListener("click",async e=>{if(e.target===acctModal||e.target.closest("[data-close]")){acctModal.hidden=true;return}
  if(e.target.closest("#acOut")){sbManualOut=true;await sb.auth.signOut();cacheUser(null);sbManualOut=false;sbUser=null;coachPlayers=[];statsView=null;isCoach=false;coachAssign=[];myGroups=[];groupFeeds={};coachGroups=[];document.getElementById("coachTab").hidden=true;if(state.mode==="coach")setMode("train");acctUI();acctRender();if(state.mode==="stats")renderStats();flash("Abgemeldet – deine Daten bleiben auf diesem Gerät.");return}
  if(e.target.closest("#acSync")){e.target.disabled=true;await sbPull(false);acctRender(sbErr?sbMsg(sbErr):"✓ Synchronisiert");return}
  if(e.target.closest("#acUp")){const f=document.getElementById("acForm");if(!f.reportValidity())return;const email=document.getElementById("acMail").value.trim(),password=document.getElementById("acPw").value,name=document.getElementById("acName").value.trim();
    const {data,error}=await sb.auth.signUp({email,password,options:{data:{name}}});if(error){document.getElementById("acErr").textContent=sbMsg(error);return}
    if(!data.session){document.getElementById("acErr").textContent="Konto erstellt – bitte E-Mail bestätigen und dann anmelden.";return}
    sbUser=data.user;cacheUser(sbUser);if(name)try{await sb.from("profiles").update({name}).eq("id",sbUser.id)}catch(_){}await sbPull(true);acctRender();return}});
acctModal.addEventListener("submit",async e=>{if(e.target.id!=="acForm")return;e.preventDefault();const email=document.getElementById("acMail").value.trim(),password=document.getElementById("acPw").value;
  const {data,error}=await sb.auth.signInWithPassword({email,password});if(error){document.getElementById("acErr").textContent=sbMsg(error);return}sbUser=data.user;cacheUser(sbUser);await sbPull(true);acctRender();loadPlayers();checkCoach()});
/* Angemeldet bleiben: letzter Benutzer wird gemerkt, damit die App sofort (auch offline) angemeldet startet */
const UKEY="cz-training-user";
function cacheUser(u){try{u?localStorage.setItem(UKEY,JSON.stringify({id:u.id,email:u.email,user_metadata:u.user_metadata||{}})):localStorage.removeItem(UKEY)}catch(e){}}
function cachedUser(){try{return JSON.parse(localStorage.getItem(UKEY)||"null")}catch(e){return null}}
function hasStoredSession(){try{return !!localStorage.getItem("cz-training-auth")}catch(e){return false}}
let sbManualOut=false;
async function sbInit(){
  try{sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:"cz-training-auth"}})}catch(e){sb=null;return}
  let session=null;try{const {data}=await sb.auth.getSession();session=data&&data.session}catch(e){}
  if(session){sbUser=session.user;cacheUser(sbUser);sbErr=""}
  else if(sbUser&&hasStoredSession()){sbErr="offline"}  /* Sitzung noch gespeichert, nur gerade keine Verbindung */
  else{sbUser=null;cacheUser(null)}
  acctUI();loadShared();if(session){sbPull(false);loadPlayers();checkCoach().then(loadShared)}
  if(session&&window.CZW)CZW.attach(sb,session.user);
  sb.auth.onAuthStateChange((ev,ses)=>{if(ses){const first=!sbUser||sbErr==="offline";sbUser=ses.user;cacheUser(sbUser);if(first&&window.CZW)CZW.attach(sb,sbUser);if(first&&sbErr==="offline"){sbErr="";sbPull(false);loadPlayers();checkCoach()}}
    else if(ev==="SIGNED_OUT"){sbUser=null;cacheUser(null);if(!sbManualOut)flash("Bitte nochmals anmelden.")}acctUI()});
  document.addEventListener("visibilitychange",()=>{if(!sbUser)return;if(document.hidden){if(sbDirty){clearTimeout(sbT);sbPush()}}else sbPull(false)});
  addEventListener("online",()=>{if(sbUser)sbPull(false)})}
/* sofort angemeldet anzeigen, Supabase starten sobald geladen (nicht erst nach allen Bildern) */
{const cu=cachedUser();if(cu&&hasStoredSession()){sbUser=cu;acctUI()}
 let tries=0;const go=()=>{if(window.supabase&&window.supabase.createClient){sbInit();return}if(++tries<150)setTimeout(go,100);else{if(sbUser)sbErr="offline";acctUI()}};go()}
/* Übungen per Drag & Drop verschieben (Griff ⠿, Maus und Finger) */
(function(){const box=document.getElementById("items");let d=null,raf=null;
  function frame(){if(!d)return;const m=60,y=d.y;let v=0;if(y<m)v=-Math.ceil((m-y)/6);else if(y>innerHeight-m)v=Math.ceil((y-(innerHeight-m))/6);if(v){scrollBy(0,v);move()}raf=requestAnimationFrame(frame)}
  function move(){const dy=d.y-d.y0+(scrollY-d.sy);d.el.style.transform=`translateY(${dy}px)`;const top=d.r[d.from].top+dy,bot=d.r[d.from].bottom+dy;let to=d.from;
    d.list.forEach((x,i)=>{if(i===d.from)return;const xm=d.r[i].top+d.r[i].height/2;let sh=0;if(i>d.from&&bot>xm){sh=-d.h;to=Math.max(to,i)}else if(i<d.from&&top<xm){sh=d.h;to=Math.min(to,i)}x.style.transform=sh?`translateY(${sh}px)`:""});d.to=to}
  box.addEventListener("pointerdown",e=>{const h=e.target.closest("[data-drag]");if(!h||e.button>0)return;e.preventDefault();
    const el=h.closest(".item");const list=[...box.querySelectorAll(":scope > .item")];if(list.length<2)return;const r=list.map(x=>{const b=x.getBoundingClientRect();return {top:b.top,height:b.height,bottom:b.bottom}});
    const from=list.indexOf(el);const gap=list.length>1?Math.max(0,(from<list.length-1?r[from+1].top-r[from].bottom:r[from].top-r[from-1].bottom)):0;
    d={el,list,r,from,to:from,h:r[from].height+gap,y0:e.clientY,y:e.clientY,sy:scrollY,id:e.pointerId};try{h.setPointerCapture(e.pointerId)}catch(_){}
    box.classList.add("sorting");el.classList.add("dragging");document.body.classList.add("dragging-active");if(navigator.vibrate)try{navigator.vibrate(15)}catch(_){}raf=requestAnimationFrame(frame)});
  box.addEventListener("pointermove",e=>{if(!d||e.pointerId!==d.id)return;e.preventDefault();d.y=e.clientY;move()});
  function end(e){if(!d||(e&&e.pointerId!==d.id))return;cancelAnimationFrame(raf);const {from,to,list}=d;list.forEach(x=>x.style.transform="");box.classList.remove("sorting");d.el.classList.remove("dragging");document.body.classList.remove("dragging-active");const u=d.el.dataset.u;d=null;
    if(to===from)return;const items=cur().items;const [it]=items.splice(from,1);items.splice(to,0,it);if(items[0])items[0].ss=false;save();renderItems();if(typeof renderText==="function")renderText();
    flash(`${shortN(it.n)} verschoben`);const h=document.querySelector(`[data-u="${u}"] [data-drag]`);if(h)h.focus({preventScroll:true})}
  box.addEventListener("pointerup",end);box.addEventListener("pointercancel",end);
  /* Tastatur: Griff fokussieren und Pfeiltasten */
  box.addEventListener("keydown",e=>{const h=e.target.closest("[data-drag]");if(!h||(e.key!=="ArrowUp"&&e.key!=="ArrowDown"))return;e.preventDefault();const u=h.closest("[data-u]").dataset.u;const items=cur().items;const i=items.findIndex(x=>x.u===u);const j=e.key==="ArrowUp"?i-1:i+1;if(j<0||j>=items.length)return;
    [items[i],items[j]]=[items[j],items[i]];if(items[0])items[0].ss=false;save();renderItems();if(typeof renderText==="function")renderText();const nh=document.querySelector(`[data-u="${u}"] [data-drag]`);if(nh)nh.focus()})})();
/* Eigene Übung direkt im Training erstellen */
const newExModal=document.getElementById("newExModal");
var nxCb=null;
function openNewEx(name){nxCb=null;document.getElementById("newExTitle").textContent="Eigene Übung erstellen";document.getElementById("nxSave").textContent="＋ Erstellen & zum Training hinzufügen";document.getElementById("nxCat").innerHTML=CATS.map(([k,n])=>`<option value="${k}"${k==="eigen"?" selected":""}>${n}</option>`).join("");
  ["nxReps","nxPause","nxMat","nxMus","nxVid","nxNote"].forEach(id=>document.getElementById(id).value="");document.getElementById("nxSets").value="3";document.getElementById("nxLoad").value="kw";
  document.getElementById("nxName").value=name||"";pickModal.hidden=true;newExModal.hidden=false;document.getElementById("nxName").focus({preventScroll:true})}
newExModal.addEventListener("click",e=>{if(e.target===newExModal||e.target.closest("[data-close]")){newExModal.hidden=true;return}
  if(!e.target.closest("#nxSave"))return;const g=id=>document.getElementById(id).value.trim();
  const n=g("nxName");if(!n){flash("Bitte einen Namen eingeben.");document.getElementById("nxName").focus();return}const v=g("nxVid");
  const ex={id:"c_"+uid(),n,k:g("nxCat")||"eigen",s:g("nxSets"),w:g("nxReps"),p:g("nxPause"),r:"",b:g("nxNote"),v:/^https?:\/\//.test(v)?[v]:[],l:[g("nxLoad")],mu:g("nxMus"),m:g("nxMat").split(",").map(x=>x.trim()).filter(Boolean),own:1};
  if(nxCb){const f=nxCb;nxCb=null;newExModal.hidden=true;delete ex.own;delete ex.id;f(ex);return}
  (state.custom=state.custom||[]).push(ex);save();newExModal.hidden=true;renderCustom();addPicked(ex,true)});
var MYSUGG={};
function suggestHTML(id){const appr=SHARED.find(x=>x.from===id);if(appr)return `<div class="alts"><span class="small">✓ Vom Coach freigegeben – die Übung ist jetzt für alle in der Liste.</span></div>`;
  const st=MYSUGG[id];if(st==="open")return `<div class="alts"><span class="small">Vorgeschlagen – wartet auf Freigabe durch den Coach.</span></div>`;
  return `<div class="alts"><span class="small">${st==="rejected"?"Der Coach hat den Vorschlag nicht übernommen. ":""}Eigene Übung – soll sie für alle in die Liste?</span>${sbUser&&sb?`<button type="button" class="primary" data-suggest="${esc(id)}">Übung vorschlagen</button>`:`<button type="button" class="primary" data-sendex="${esc(id)}">An Coach schicken</button>`}</div>`}
async function loadShared(){if(!sb)return;try{const r=await sb.from("shared_exercises").select("id,data");if(!r.error){SHARED=(r.data||[]).map(x=>Object.assign({},x.data,{id:x.id,own:0}));try{localStorage.setItem("cz-shared",JSON.stringify(SHARED))}catch(e){}}
  if(sbUser&&!isCoach){const q=await sb.from("exercise_suggestions").select("data,status").eq("user_id",sbUser.id);if(!q.error){MYSUGG={};(q.data||[]).forEach(x=>{if(x.data&&x.data.id)MYSUGG[x.data.id]=x.status})}}}catch(e){}
  syncNames(state);renderCustom();renderAll()}
async function suggestEx(id){const e=exById(id);if(!e||!sb||!sbUser)return;const nm=(sbUser.user_metadata||{}).name||String(sbUser.email||"").split("@")[0];
  const data=Object.assign({},e,{by:nm});delete data.own;const r=await sb.from("exercise_suggestions").insert({user_id:sbUser.id,data});
  if(r.error){flash("Vorschlag ging nicht: "+sbMsg(r.error));return}MYSUGG[id]="open";renderItems();flash(`«${shortN(e.n)}» vorgeschlagen – der Coach gibt sie frei`)}
function openEditEx(e,title,btn,cb){openNewEx(e.n);document.getElementById("newExTitle").textContent=title;document.getElementById("nxSave").textContent=btn;
  const set=(id,v)=>{document.getElementById(id).value=v||""};set("nxCat",e.k||"eigen");set("nxLoad",(e.l||["kw"])[0]);set("nxSets",e.s);set("nxReps",e.w);set("nxPause",e.p);set("nxMat",(e.m||[]).join(", "));set("nxMus",e.mu);set("nxVid",(e.v||[])[0]);set("nxNote",e.b);nxCb=cb}
function exSendText(id){const e=exById(id);if(!e)return "";const cat=(CATS.find(c=>c[0]===e.k)||[,""])[1];
  return ["Neue Übung für CZ Training (bitte in die Übungsliste aufnehmen):","Name: "+e.n,"Kategorie: "+cat,"Belastung: "+(e.l||[]).map(l=>LOADN[l]).join(", "),
    "Sätze × Wdh/Zeit: "+[e.s,e.w].filter(Boolean).join(" × "),e.p?"Pause: "+e.p:"",(e.m||[]).length?"Material: "+e.m.join(", "):"",e.mu?"Muskeln: "+e.mu:"",(e.v||[]).length?"Video: "+e.v.join(" "):"",e.b?"Ausführung: "+e.b:""].filter(Boolean).join("\n")}
/* Training als feste Einheit speichern (aus freiem Training oder aus dem Verlauf) */
function sessFromItems(list,title){const s={id:uid(),t:title,a:"",h:"",items:list.map((x,i)=>{const e=exById(x.id)||{};
  return {u:uid(),id:x.id,n:e.n||x.n,k:e.k||x.k||"eigen",s:x.s!=null?x.s:(x.log?String(x.log.length):e.s||""),w:x.w||e.w||"",p:x.p!=null?x.p:(e.p||""),r:x.r!=null?x.r:(e.r||""),b:x.b||"",v:(x.v||e.v||[]).slice(),ss:i>0&&!!x.ss,goal:x.goal||"",kg:"",log:[]}})};
  state.sessions.push(s);return s}
function savedMsg(s){flash(`Gespeichert als «${s.t}» – oben bei den Einheiten. Umbenennen im Tab «Bearbeiten».`)}
function saveFreeAsSess(){const c=cur();if(!c.items.length){flash("Zuerst Übungen hinzufügen.");return}
  const nm=c.t&&c.t!=="Freies Training"?c.t:"Mein Training "+fmtDate(Date.now());
  const ex=state.sessions.find(x=>!x.free&&x.t===nm&&x.from===c.id);
  if(ex){const keep=ex.id;const n=sessFromItems(c.items,nm);state.sessions=state.sessions.filter(x=>x!==n);ex.items=n.items;save();renderBar();flash(`«${nm}» aktualisiert ✓`);return}
  const s=sessFromItems(c.items,nm);s.from=c.id;save();renderBar();flash(`Gespeichert als Einheit «${nm}» – oben in der Leiste, jederzeit wiederholbar.`)}
document.getElementById("saveSessBtn").addEventListener("click",saveFreeAsSess);
document.addEventListener("keydown",e=>{if(e.target&&e.target.id==="bwKg"&&e.key==="Enter"){e.preventDefault();bwSaveEntry()}});
document.getElementById("items").addEventListener("input",e=>{if(e.target.id!=="freeName")return;const c=cur();c.t=e.target.value.trim()||"Freies Training";save();renderBar();const h=document.querySelector(".stitle");if(h)h.textContent=c.t});
/* Freies Training: im Gym spontan Übung für Übung zusammenstellen */
document.getElementById("freeBtn").addEventListener("click",()=>{
  let s=state.sessions.find(x=>x.free&&!x.items.some(it=>(it.log||[]).length));
  if(!s){s={id:uid(),t:"Freies Training",a:"",h:"",free:true,items:[]};state.sessions.push(s)}
  state.active=s.id;state.mode="train";save();renderAll();scrollTo({top:0,behavior:"smooth"});openPick()});
const pickModal=document.getElementById("pickModal");
function recentIds(){const out=[];hist().slice().sort((a,b)=>b.d-a.d).forEach(h=>h.items.forEach(x=>{if(!out.includes(x.id)&&exById(x.id))out.push(x.id)}));return out.slice(0,8)}
function pickUnit(u){if(u.m.length<2)return pickRow(u.e);return `<div class="pickfam">${pickRow(u.e,unitName(u))}<div class="pickvars"><span class="vlab">Variante</span>${u.m.map(x=>`<button type="button" class="vchip" data-pick="${esc(x.id)}">${esc(varLabel(x.id))}</button>`).join("")}</div></div>`}
function pickRow(e,nm){return `<button type="button" class="pickrow" data-pick="${esc(e.id)}"><span class="pn">${nameHTML(nm||e.n)}</span><span class="pd">${esc([e.s&&e.w?e.s+" × "+e.w:e.w].filter(Boolean).join(""))}</span></button>`}
const pickF={foc:[],load:[]};
/* Suche: Deutsch/Englisch-Synonyme + kleine Tippfehler (bizep, biceps, schulter, shoulder …) */
const SYN=[["bizeps","biceps","bicep","bizep"],["trizeps","triceps","tricep"],["schulter","shoulder","delt","delts","deltoid"],["brust","chest","pec","pecs","brustmuskel"],
 ["rucken","back","lats","latissimus"],["bein","beine","leg","legs"],["gesass","glute","glutes","po","hintern"],["bauch","abs","core","rumpf","bauchmuskeln","sixpack"],
 ["quadrizeps","quad","quads","oberschenkel","quadriceps"],["hamstrings","hamstring","beinbeuger","beinruckseite","oberschenkelruckseite"],["wade","waden","calf","calves"],
 ["adduktoren","adductor","adductors","adduktor"],["kniebeuge","squat","squats"],["kreuzheben","deadlift","deadlifts"],["rudern","row","rows","rowing"],
 ["klimmzug","klimmzuge","pullup","pullups"],["liegestutz","liegestutze","pushup","pushups"],["drucken","press","presse"],["sprung","sprunge","jump","jumps","plyo","springen"],
 ["ausfallschritt","lunge","lunges"],["hufte","hip","hips","hufheben"],["unterarm","unterarme","forearm","forearms","grip"],["dehnen","stretch","stretching","mobility","mobilitat","beweglichkeit"],
 ["aufwarmen","warmup","aufwarmung","activation","aktivierung"],["schnelligkeit","speed","sprint","sprints","schnell"],["band","resistance","theraband","bander"],
 ["kurzhantel","kurzhanteln","dumbbell","dumbbells","kh"],["langhantel","barbell","lh"],["kabel","kabelzug","cable"],["korpergewicht","bodyweight"],["rotation","drehen","rotieren"],["stutz","plank","planks"]];
function normS(x){return String(x||"").toLowerCase().replace(/ä/g,"a").replace(/ö/g,"o").replace(/ü/g,"u").replace(/ß/g,"ss").replace(/[-‐–]/g,"")}
function lev(a,b){if(a===b)return 0;const m=a.length,n=b.length;if(Math.abs(m-n)>2)return 9;let pr=Array.from({length:n+1},(_,j)=>j);
  let pp=null;for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++){c[j]=Math.min(pr[j]+1,c[j-1]+1,pr[j-1]+(a[i-1]===b[j-1]?0:1));if(pp&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])c[j]=Math.min(c[j],pp[j-2]+1)}pp=pr;pr=c}return pr[n]}
function tokAlts(t){const out=new Set([t]);SYN.forEach(g=>{if(g.some(w=>w===t||(t.length>=4&&(w.startsWith(t)||t.startsWith(w)&&w.length>=4))||(t.length>=5&&lev(t,w)<=1)))g.forEach(w=>out.add(w))});return [...out]}
function tokMatch(t,hay,words){return tokAlts(t).some(a=>a.length<=3?words.some(w=>w.startsWith(a)):hay.includes(a))||(t.length>=6&&words.join("").includes(t))||
  (t.length>=5&&words.some(w=>w.length>=t.length-1&&lev(t,w.slice(0,t.length))<=(t.length>=8?2:1)))}
function exMatch(e,q){const toks=normS(q).split(/[\s,]+/).filter(Boolean);if(!toks.length)return true;const hay=normS(pickHay(e));const words=hay.split(/[^a-z0-9]+/).filter(Boolean);return toks.every(t=>tokMatch(t,hay,words))}
function nameHit(e,q){const n=normS(e.n);return normS(q).split(/\s+/).filter(Boolean).every(t=>tokAlts(t).some(a=>n.includes(a)))}
function pickHay(e){const fn=focOf(e).map(f=>(FOCI.find(x=>x[0]===f)||[,""])[1]);return [e.n,e.b,musOf(e.id),matLine(e.id),fn.join(" "),(e.l||[]).map(l=>LOADN[l]).join(" ")].join(" ").toLowerCase()}
function renderPickFilters(){document.getElementById("pickFilters").innerHTML=
  `<div class="cats" role="group" aria-label="Fokus">${FOCI.map(([k,n])=>`<button type="button" class="cat" data-pfoc="${k}" aria-pressed="${pickF.foc.includes(k)}">${n}</button>`).join("")}</div>`+
  `<div class="cats" role="group" aria-label="Belastung">${LOADS.map(([k,n])=>`<button type="button" class="cat" data-pload="${k}" aria-pressed="${pickF.load.includes(k)}">${n}</button>`).join("")}</div>`}
function renderPick(){const q=document.getElementById("pickSearch").value.trim().toLowerCase();const toks=q.split(/\s+/).filter(Boolean);
  const all=exAll().filter(e=>(!pickF.foc.length||focOf(e).some(x=>pickF.foc.includes(x)))&&(!pickF.load.length||(e.l||[]).some(x=>pickF.load.includes(x))));let h="";
  if(toks.length||pickF.foc.length||pickF.load.length){const hit=all.filter(e=>exMatch(e,q)).sort((a,b)=>(nameHit(b,q)?1:0)-(nameHit(a,q)?1:0));h=hit.length?units(hit).map(u=>{const f=u.f;return f?Object.assign(u,{m:f.m.map(([id])=>all.find(x=>x.id===id)).filter(Boolean)}):u}).map(pickUnit).join(""):`<p class="empty">Nichts gefunden.</p>`}
  else{const rec=recentIds();if(rec.length)h+=`<h4>Zuletzt gemacht</h4>`+rec.map(id=>pickRow(exById(id))).join("");
    CATS.forEach(([k,n])=>{const L=all.filter(e=>(e.k||"eigen")===k);if(L.length)h+=`<h4>${esc(n)}</h4>`+grouped(k,units(L)).map(([gn,us])=>(gn?`<h5 class="picksub">${esc(gn)}</h5>`:"")+us.map(pickUnit).join("")).join("")})}
  const qq=document.getElementById("pickSearch").value.trim();
  h+=`<button type="button" class="addcoach newex" data-newex="1">＋ Übung nicht gefunden? Eigene erstellen${qq?` «${esc(qq)}»`:""}</button>`;
  document.getElementById("pickList").innerHTML=h}
function openPick(){document.getElementById("pickSearch").value="";renderPickFilters();renderPick();pickModal.hidden=false;document.getElementById("pickList").scrollTop=0}
document.getElementById("addExBtn").addEventListener("click",openPick);
document.getElementById("pickSearch").addEventListener("input",renderPick);
pickModal.addEventListener("click",e=>{if(e.target===pickModal||e.target.closest("[data-close]")){pickModal.hidden=true;return}
  const pf=e.target.closest("[data-pfoc],[data-pload]");if(pf){const [arr,k]=pf.dataset.pfoc?[pickF.foc,pf.dataset.pfoc]:[pickF.load,pf.dataset.pload];const i=arr.indexOf(k);if(i>=0)arr.splice(i,1);else arr.push(k);
    const sl=[...document.querySelectorAll("#pickFilters .cats")].map(x=>x.scrollLeft);renderPickFilters();document.querySelectorAll("#pickFilters .cats").forEach((x,i)=>x.scrollLeft=sl[i]);renderPick();return}
  if(e.target.closest("[data-newex]")){openNewEx(document.getElementById("pickSearch").value.trim());return}
  const b=e.target.closest("[data-pick]");if(!b)return;const ex=exById(b.dataset.pick);if(!ex)return;
  pickModal.hidden=true;addPicked(ex)});
async function addPicked(ex,custom){const c=cur();let temp=false;
  if(!c.free){const k=await askChoice(`${shortN(ex.n)} hinzufügen`,"",[{key:"today",label:"Nur heute",sub:"Die Übung ist nur in diesem Training dabei.",cls:"primary"},{key:"perm",label:"Dauerhaft zur Einheit hinzufügen",sub:"Die Übung bleibt auch bei allen nächsten Trainings in der Einheit."}]);if(!k)return;temp=k==="today"}
  const it=itemFrom(ex,false,temp?{added:1,temp:1}:{added:1});c.items.push(it);save();if(custom)renderCustom();renderItems();renderBar();renderProgress();
  flash(`${shortN(ex.n)} ${temp?"für heute ":""}hinzugefügt`);const el=document.querySelector(`[data-u="${it.u}"]`);if(el)el.scrollIntoView({block:"center",behavior:"smooth"})}
document.getElementById("addCoachBtn").addEventListener("click",async()=>{
  try{if(navigator.clipboard&&navigator.clipboard.readText){const txt=await navigator.clipboard.readText();const c=codeFrom(txt);if(c){await importCode(c,true);return}}}catch(e){}
  pasteModal.hidden=false;document.getElementById("pasteInput").value="";document.getElementById("pasteInput").focus()});
["pasteLinkBtn","pasteLinkBtn2"].forEach(id=>document.getElementById(id).addEventListener("click",()=>{pasteModal.hidden=false;document.getElementById("pasteInput").value="";document.getElementById("pasteInput").focus()}));
pasteModal.addEventListener("click",e=>{if(e.target===pasteModal||e.target.closest("[data-close]"))pasteModal.hidden=true});
document.getElementById("pasteGo").addEventListener("click",async()=>{const c=codeFrom(document.getElementById("pasteInput").value);
  if(!c){flash("Das ist kein Einheiten-Link.");return}pasteModal.hidden=true;await importCode(c,true)});

/* PDF */
const CAT_RGB={warm:[46,139,87],plyo:[194,65,45],beine:[183,121,31],ober:[29,99,201],rumpf:[122,79,194],eigen:[110,124,132]};
function pdfSafe(s){return String(s||"").replace(/[×]/g,"x").replace(/[^\x00-\xFF–—•]/g,"")}
function loadImg(src){return new Promise(res=>{const i=new Image();i.crossOrigin="anonymous";const t=setTimeout(()=>res(null),6000);i.onload=()=>{clearTimeout(t);try{const c=document.createElement("canvas");const sc=Math.min(1,320/i.width);c.width=Math.round(i.width*sc);c.height=Math.round(i.height*sc);
  const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);res({d:c.toDataURL("image/jpeg",.8),w:c.width,h:c.height})}catch(e){res(null)}};i.onerror=()=>{clearTimeout(t);res(null)};i.src=src})}
async function buildPDF(){
  const pics=await Promise.all(cur().items.map(it=>{const im=imgsFor(it.id,it.v);return im.src[0]?loadImg(im.src[0]):null}));
  const {jsPDF}=window.jspdf;const c=cur();const lab=labels(c.items);
  const doc=new jsPDF({unit:"mm",format:"a4"});const W=210,H=297,M=14,INK=[20,35,44],MUTED=[96,112,121],ACC=[29,99,201],LINE=[220,227,232],SOFT=[244,247,249];const T=pdfSafe;
  doc.setFillColor(...INK);doc.rect(0,0,W,26,"F");
  doc.setTextColor(255,255,255);doc.setFont("helvetica","bold");doc.setFontSize(20);doc.text(T(c.t||"Trainingseinheit"),M,14);
  doc.setFont("helvetica","normal");doc.setFontSize(8.5);doc.setTextColor(185,200,210);doc.text("Unihockey · Athletik",M,20.5);
  if(c.a){doc.setFont("helvetica","bold");doc.setFontSize(12);doc.setTextColor(255,255,255);doc.text(T(c.a),W-M,14,{align:"right"})}
  let y=34;
  if(c.h){doc.setFont("helvetica","normal");doc.setFontSize(9.5);doc.setTextColor(...INK);const l=doc.splitTextToSize(T(c.h),W-2*M);doc.text(l,M,y);y+=l.length*4.4+3}
  const hasPic=pics.some(Boolean);
  const body=c.items.map((it,i)=>[lab[i],"",T(it.n)+(it.opt?" (optional)":"")+(musOf(it.id)?"\nMuskeln: "+T(musOf(it.id)):"")+(matLine(it.id)?"\nMaterial: "+T(matLine(it.id)):"")+(it.b?"\n"+T(it.b):""),T(it.s),T(it.w),T(kgTxt(it.kg)),T(it.p),T(it.r),(it.v&&it.v.length)?"Video":""]);
  doc.autoTable({head:[["","","Übung","Sätze","Wdh / Zeit","Gewicht / Band","Pause","RIR",""]].map(r=>r.map(T)),body,startY:y,margin:{left:M,right:M,bottom:16},theme:"grid",
    styles:{font:"helvetica",fontSize:9,cellPadding:2.4,textColor:INK,lineColor:LINE,lineWidth:.2,valign:"middle",overflow:"linebreak"},
    headStyles:{fillColor:SOFT,textColor:MUTED,fontStyle:"bold",fontSize:7.5},
    columnStyles:{0:{cellWidth:11,fontStyle:"bold",halign:"center",fontSize:11},1:{cellWidth:hasPic?26:0.01},2:{cellWidth:"auto"},3:{cellWidth:13},4:{cellWidth:25},5:{cellWidth:16},6:{cellWidth:17},7:{cellWidth:10},8:{cellWidth:14,textColor:ACC,fontStyle:"bold"}},
    bodyStyles:{minCellHeight:hasPic?18:0},
    didParseCell:x=>{if(x.section==="body"&&x.column.index===2)x.cell.styles.fontStyle="normal";if(x.column.index===1&&!hasPic){x.cell.styles.cellPadding=0;x.cell.styles.lineWidth=0}},
    didDrawCell:x=>{if(x.section!=="body")return;const it=c.items[x.row.index];
      if(x.column.index===0){doc.setFillColor(...(CAT_RGB[it.k]||CAT_RGB.eigen));doc.rect(x.cell.x,x.cell.y,1.4,x.cell.height,"F")}
      if(x.column.index===1&&pics[x.row.index]){const p=pics[x.row.index];const bw=x.cell.width-2,bh=x.cell.height-2;const r=Math.min(bw/p.w,bh/p.h);const w=p.w*r,h=p.h*r;
        doc.addImage(p.d,"JPEG",x.cell.x+1+(bw-w)/2,x.cell.y+1+(bh-h)/2,w,h)}
      if(x.column.index===8&&it.v&&it.v[0])doc.link(x.cell.x,x.cell.y,x.cell.width,x.cell.height,{url:it.v[0]})}
  });
  let ly=doc.lastAutoTable.finalY+8;
  if(ly<H-30){doc.setFontSize(7.8);doc.setTextColor(...MUTED);
    const l=doc.splitTextToSize(T("RIR = Wiederholungen, die bis zum Muskelversagen noch möglich gewesen wären. Gleicher Buchstabe (A1, A2) = Superset: abwechselnd ausführen. «Video» antippen öffnet das Video."),W-2*M);doc.text(l,M,ly)}
  const pages=doc.getNumberOfPages();
  for(let i=1;i<=pages;i++){doc.setPage(i);doc.setFontSize(7);doc.setTextColor(150,160,166);doc.text(T((c.t||"Trainingseinheit")+(c.a?" · "+c.a:"")),M,H-8);doc.text(`Seite ${i} von ${pages}`,W-M,H-8,{align:"right"})}
  return doc}
let downloadsApi=null;const pdfBtn=document.getElementById("pdfBtn");
if(window.claude&&typeof window.claude.use==="function"){window.claude.use("downloads").then(d=>{downloadsApi=d;pdfBtn.hidden=!d}).catch(()=>{pdfBtn.hidden=true})}else{pdfBtn.hidden=false}
pdfBtn.addEventListener("click",async()=>{
  if(!window.jspdf){flash("PDF konnte nicht erstellt werden: keine Internetverbindung.");return}
  if(!cur().items.length){flash("Die Einheit ist noch leer.");return}
  pdfBtn.disabled=true;flash("PDF wird erstellt …");let doc;try{doc=await buildPDF()}finally{pdfBtn.disabled=false}const c=cur();
  const filename=("Training_"+(c.t||"Einheit")+(c.a?"_"+c.a:"")).trim().replace(/\s+/g,"_").replace(/[^\wäöüÄÖÜ_-]/g,"")+".pdf";
  if(downloadsApi){downloadsApi.save({filename,data:doc.output("blob")}).then(r=>flash(r&&r.status==="saved"?"PDF gespeichert":"PDF übergeben"))
    .catch(e=>{const k=e&&e.code;if(k==="declined")flash("Speichern abgebrochen");else if(k==="rate_limited")flash("Bitte einen Moment warten.");else{flash("PDF-Export ist hier nicht verfügbar.");pdfBtn.hidden=true}})}
  else doc.save(filename)});

/* App auf dem Homescreen */
const isStandalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
/* iPhone: Links aus WhatsApp öffnen immer im Browser, die Homescreen-App hat einen eigenen Speicher */
function browserHint(){if(isStandalone||!/^https?:$/.test(location.protocol)||/claude/.test(location.hostname))return;
  if(!(/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1)))return;
  const b=document.getElementById("browserBanner");if(b)b.hidden=false}
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
let installEvt=null;
function showInstall(){
  let dismissed=false;try{dismissed=localStorage.getItem(KEY+"-noinstall")==="1"}catch(e){}
  if(isStandalone||dismissed||!/^https?:$/.test(location.protocol)||/claude/.test(location.hostname))return;
  const txt=document.getElementById("installText");
  if(installEvt){txt.textContent=" Dann startet das Training mit einem Tipp, auch ohne Browser.";document.getElementById("installBtn").hidden=false}
  else if(isIOS)txt.textContent=" In Safari unten auf «Teilen» (Quadrat mit Pfeil) tippen, dann «Zum Home-Bildschirm». Tipp: zuerst den Link vom Coach öffnen, dann speichern – so ist die Einheit gleich in der App.";
  else if(matchMedia("(pointer:coarse)").matches)txt.textContent=" Im Browser-Menü ⋮ «Zum Startbildschirm hinzufügen» wählen.";
  else return;
  document.getElementById("installCard").hidden=false}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installEvt=e;showInstall()});
document.getElementById("installBtn").addEventListener("click",async()=>{if(!installEvt)return;installEvt.prompt();try{await installEvt.userChoice}catch(e){}installEvt=null;document.getElementById("installCard").hidden=true});
document.getElementById("installClose").addEventListener("click",()=>{document.getElementById("installCard").hidden=true;try{localStorage.setItem(KEY+"-noinstall","1")}catch(e){}});
if("serviceWorker" in navigator&&location.protocol==="https:"&&!/claude/.test(location.hostname)){navigator.serviceWorker.register("sw.js").catch(()=>{})}

renderCustom();renderAll();showInstall();cloudInit();
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}

window.czSessions=()=>state.sessions.map(s=>({id:s.id,t:s.t||"",a:s.a||"",n:(s.items||[]).length}));
window.czExportSess=id=>{const c=state.sessions.find(s=>s.id===id);if(!c)return null;const o={t:c.t,i:c.items.map(packItem)};if(c.a)o.a=c.a;if(c.h)o.h=c.h;return o};
/* Link mit #e=… oder ?e=… (manche Apps schneiden den #-Teil eines Links ab) */
function codeFromUrl(){let q="";try{q=new URLSearchParams(location.search).get("e")||""}catch(e){}return codeFrom(location.hash)||codeFrom("#e="+q)}
const inboxReady=(async()=>{const c=codeFromUrl();if(c)await importCode(c)})();
/* Link in einen schon offenen Tab eingefügt: nur der #-Teil ändert sich, die Seite lädt nicht neu */
addEventListener("hashchange",()=>{const c=codeFrom(location.hash);if(c)importCode(c)});
/* Aus dem Wochenplaner: #open=<Einheit> öffnet diese Einheit direkt im Trainingsmodus */
async function openFromHash(){const m=/#open=([^&]+)/.exec(location.hash);if(!m)return;let sid=decodeURIComponent(m[1]);
  try{await inboxReady}catch(e){}if(sid.startsWith("t:")&&typeof pullAssignments==="function")try{await pullAssignments()}catch(e){}
  if(sid.startsWith("t:")){const t=sid.slice(2).trim().toLowerCase();const f=state.sessions.find(s=>String(s.t||"").trim().toLowerCase()===t);sid=f?f.id:""}
  if(state.sessions.some(s=>s.id===sid)){state.active=sid;setMode("train");renderAll();scrollTo(0,0)}else flash("Diese Einheit gibt es auf diesem Gerät nicht mehr.");
  try{history.replaceState(null,"",location.pathname+location.search)}catch(e){}}
openFromHash();addEventListener("hashchange",openFromHash);
