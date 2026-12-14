/* Stats – alles zur Belastung und Entwicklung eines Spielers an einem Ort.
   Liest: Morgen-Check/Beschwerden/RPE (shared/wellness.js, «cz-wellness-v1») und das Workout («u15-trainingseinheit-v1»: Verlauf, Körpergewicht).
   Schreibt nur: Körpergewicht ins Workout (state.bw), damit es dort und in der Cloud-Synchronisation des Workouts gleich bleibt. */
const WO_KEY="u15-trainingseinheit-v1";
/* Coach-Ansicht: stats/?p=<Spieler-ID>&n=<Name> zeigt die Daten eines Spielers (nur lesen, ohne Körpergewicht) */
const VIEW={coach:false,wel:null,wo:null,name:""};
const SB_URL="https://momvxwtwrciwrkepkeig.supabase.co",SB_KEY="sb_publishable_m4X4Gblz8gWM0XAngsjiiQ_K1WbhBVl";
function readWO(){if(VIEW.coach)return VIEW.wo||{};try{return JSON.parse(localStorage.getItem(WO_KEY)||"{}")||{}}catch(e){return {}}}
function getWel(){if(VIEW.coach){const w=VIEW.wel||{};return {days:w.days||{},rpe:w.rpe||{},comp:w.comp||[]}}return CZW.load()}
function esc(s){return String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
/* von shared/heatmap.js benötigt */
function exById(id){return EXBY[id]||(readWO().custom||[]).find(c=>c.id===id)}
function isCardioId(id){const e=exById(id);return !!e&&e.k==="cardio"}
function isSimpleId(id){const e=exById(id);return !!e&&e.k==="warm"}

const DAYN=["So","Mo","Di","Mi","Do","Fr","Sa"];
const sod=d=>{const x=new Date(d);x.setHours(0,0,0,0);return x};
const wstart=d=>{const x=sod(d);x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const fmtD=d=>d.toLocaleDateString("de-CH",{day:"2-digit",month:"2-digit"});
const baseName=n=>String(n||"").replace(/\s*\(.*\)$/,"");
const num=v=>{const m=/-?\d+(?:[.,]\d+)?/.exec(String(v||""));return m?parseFloat(m[0].replace(",",".")):null};
const r1=v=>Math.round(v*10)/10;

function barsSVG(vals,labels,cur,unit){const W=480,H=170,PL=34,PB=24,PT=12,n=vals.length,mx=Math.max(1,...vals);const bw=(W-PL-8)/n;
  const nice=mx<=10?10:Math.ceil(mx/Math.pow(10,Math.floor(Math.log10(mx))))*Math.pow(10,Math.floor(Math.log10(mx)));const Y=v=>PT+(H-PT-PB)*(1-v/nice);
  return `<svg class="bars" viewBox="0 0 ${W} ${H}" role="img" aria-label="${labels.map((l,i)=>l+": "+Math.round(vals[i])+" "+unit).join(", ")}">
    ${[0,nice/2,nice].map(v=>`<line class="gl" x1="${PL}" x2="${W-6}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${PL-6}" y="${Y(v)+4}" text-anchor="end">${Math.round(v)}</text>`).join("")}
    ${vals.map((v,i)=>`<rect class="bar${i===cur?" now":""}" x="${PL+i*bw+bw*.18}" y="${Y(v)}" width="${bw*.64}" height="${Math.max(0,H-PB-Y(v))}" rx="4"><title>${esc(labels[i])}: ${Math.round(v)} ${unit}</title></rect><text x="${PL+i*bw+bw/2}" y="${H-7}" text-anchor="middle">${esc(labels[i])}</text>`).join("")}</svg>`}

/* ---------- Belastung ---------- */
function loadCard(st){const L=CZW.loads(st);const now=new Date(),w0=wstart(now);const weeks=[...Array(8)].map((_,i)=>CZW.addDays(w0,-7*(7-i)));
  const sum=weeks.map(w=>L.filter(x=>{const d=CZW.parseDk(x.d);return d>=w&&d<CZW.addDays(w,7)}).reduce((a,x)=>a+x.load,0));
  /* Ampel: letzte 7 Tage vs. Wochenschnitt der 4 Wochen davor (gleich wie Coach-Ansicht, CZW.loadRatio) */
  const LR=CZW.loadRatio(st),cur=LR.cur,avg=LR.avg,withData=LR.q!=null?2:0;
  let amp=["n",VIEW.coach?"Noch zu wenig Daten für einen Vergleich (mind. 2 Wochen mit bewerteten Trainings).":"Noch zu wenig Daten für einen Vergleich. Bewerte nach jedem Training, wie streng es war (0–10)."];
  if(LR.q!=null){const q=LR.q;
    amp=q>1.5?["r",`Letzte 7 Tage: ${Math.round(q*100)} % vom Schnitt der 4 Wochen davor – starker Anstieg. Achtung, das Verletzungsrisiko steigt. Mit dem Coach anschauen.`]
      :q>1.3?["o",`Letzte 7 Tage: ${Math.round(q*100)} % vom Schnitt der 4 Wochen davor – deutlich mehr als sonst.`]
      :q>=.8?["g",`Letzte 7 Tage: ${Math.round(q*100)} % vom Schnitt der 4 Wochen davor – im normalen Bereich.`]
      :["n",`Letzte 7 Tage: ${Math.round(q*100)} % vom Schnitt der 4 Wochen davor – weniger als sonst.`]}
  const thisW=L.filter(x=>CZW.parseDk(x.d)>=w0).sort((a,b)=>a.d<b.d?1:-1);
  const todo=VIEW.coach?[]:[...Array(7)].flatMap((_,i)=>CZW.unrated(CZW.addDays(now,-i),st)).filter(s=>s.end<=Date.now());
  return `<section class="card" id="belastung"><header><h2>Belastung</h2><span class="hint">Belastung = Anstrengung (0–10) × Minuten</span></header>
    <div class="kpis"><div class="kpi"><b>${Math.round(cur)}</b><span>letzte 7 Tage</span></div><div class="kpi"><b>${withData?Math.round(avg):"–"}</b><span>Schnitt 4 Wochen</span></div><div class="kpi"><b>${thisW.length}</b><span>bewertete Trainings</span></div></div>
    <div class="ampel ${amp[0]}">${esc(amp[1])}</div>
    ${barsSVG(sum,weeks.map(w=>fmtD(w)),7,"")}
    ${todo.length?`<div><p class="hint">Noch nicht bewertet:</p><div class="btnrow">${todo.map(s=>`<button type="button" class="btn" data-rate="${esc(s.key)}" data-d="${esc(s.d)}">${esc(DAYN[CZW.parseDk(s.d).getDay()])}: ${esc(s.n)}</button>`).join("")}</div></div>`:""}
    ${thisW.length?`<ul class="list">${thisW.map(x=>`<li><span>${esc(DAYN[CZW.parseDk(x.d).getDay()])} · ${esc(x.n)}${x.tags.length?`<small class="tags">${x.tags.map(t=>esc(CZW.TAGN[t]||t)).join(" · ")}</small>`:""}</span><span class="r">${x.min} Min. × ${x.rpe} = <b>${Math.round(x.load)}</b></span></li>`).join("")}</ul>`:""}</section>`}

/* ---------- Recovery (Morgen-Check) ---------- */
function recCard(st){const today=new Date();const days=[...Array(14)].map((_,i)=>CZW.addDays(today,i-13));
  const cl=v=>v==null?"n":["r","o","y","l","g"][v-1];const sl=m=>m==null?"n":m>=480?"g":m>=420?"y":"r";
  const rows=[["Schlaf (h)",d=>{const m=d&&d.sleepMin;return [sl(m),m?r1(m/60):""]}],...["sq","en","so","mo"].map(k=>[CZW.LIKSHORT[k],d=>{const v=d&&d[k];return [cl(v),v||""]}])];
  const filled=days.filter(d=>st.days[CZW.dk(d)]);const last7=days.slice(7).map(d=>st.days[CZW.dk(d)]).filter(Boolean);
  const avg=k=>{const v=last7.map(d=>d[k]).filter(x=>x!=null);return v.length?r1(v.reduce((a,b)=>a+b,0)/v.length):"–"};
  const sleepAvg=(()=>{const v=last7.map(d=>d.sleepMin).filter(Boolean);return v.length?CZW.fmtDur(Math.round(v.reduce((a,b)=>a+b,0)/v.length)):"–"})();
  return `<section class="card" id="recovery"><header><h2>Recovery</h2><span class="hint">${filled.length} von 14 Tagen ausgefüllt</span></header>
    <div class="kpis"><div class="kpi"><b>${sleepAvg}</b><span>Schlaf Ø 7 Tage</span></div><div class="kpi"><b>${avg("en")}</b><span>Energie Ø (1–5)</span></div><div class="kpi"><b>${avg("so")}</b><span>Muskelkater Ø (5 = keiner)</span></div></div>
    ${filled.length?`<div class="rgrid" role="table" aria-label="Morgen-Check der letzten 14 Tage"><span></span>${days.map(d=>`<span class="day">${DAYN[d.getDay()].slice(0,2)}<br>${d.getDate()}</span>`).join("")}
      ${rows.map(([l,f])=>`<span class="lab">${esc(l)}</span>${days.map(d=>{const [c,v]=f(st.days[CZW.dk(d)]);return `<span class="c ${c}" title="${esc(fmtD(d)+": "+l+" "+(v||"–"))}">${v}</span>`}).join("")}`).join("")}</div>
      <p class="hint">5 = gut (grün), 1 = schlecht (rot). Krank-Meldungen: ${days.filter(d=>{const x=st.days[CZW.dk(d)];return x&&x.ill&&x.ill!=="nein"}).length}</p>`
    :`<p class="empty">Noch kein Morgen-Check. Starte ihn oben oder im Plan unter «Heute».</p>`}</section>`}

/* ---------- Mental (1× pro Woche im Morgen-Check) ---------- */
function mentCard(st){const w0=wstart(new Date());const weeks=[...Array(8)].map((_,i)=>CZW.addDays(w0,-7*(7-i)));
  const inWeek=w=>{const e=Object.entries(st.days).filter(([d,x])=>x&&x.ment&&CZW.parseDk(d)>=w&&CZW.parseDk(d)<CZW.addDays(w,7)).sort((a,b)=>a[0]<b[0]?1:-1);return e.length?e[0][1].ment:null};
  const W=weeks.map(inWeek);const any=W.some(Boolean);const cl=v=>v==null?"n":["r","o","y","l","g"][v-1];const last=[...W].reverse().find(Boolean);
  return `<section class="card" id="mental"><header><h2>Mental</h2><span class="hint">1× pro Woche · 5 = stimmt völlig</span></header>
    ${any?`${last?`<div class="kpis">${CZW.MENT.slice(0,3).map(([k,,sh])=>`<div class="kpi"><b>${last[k]}/5</b><span>${esc(sh)}</span></div>`).join("")}</div>`:""}
      <div class="rgrid mgrid" role="table" aria-label="Mental der letzten 8 Wochen"><span></span>${weeks.map(w=>`<span class="day">${esc(fmtD(w))}</span>`).join("")}
      ${CZW.MENT.map(([k,q,sh])=>`<span class="lab" title="${esc(q)}">${esc(sh)}</span>${W.map((m,i)=>{const v=m&&m[k];return `<span class="c ${cl(v)}" title="${esc(fmtD(weeks[i])+": "+q+" "+(v?CZW.AGREE[v-1]:"–"))}">${v||""}</span>`}).join("")}`).join("")}</div>`
    :`<p class="empty">Die Mental-Fragen kommen einmal pro Woche im Morgen-Check.</p>`}</section>`}

/* ---------- Beschwerden ---------- */
function compCard(st){const open=st.comp.filter(c=>!c.closed),closed=st.comp.filter(c=>c.closed).sort((a,b)=>a.closed<b.closed?1:-1);
  const EFF={voll:"kann voll trainieren",eingeschraenkt:"eingeschränkt",nicht:"kann nicht trainieren"};
  const one=c=>{const s=CZW.lastScore(c),n=CZW.daysSince(c.d),h=c.hist||[],tr=h.length?h[h.length-1].tr:"";
    return `<div class="comp"><button type="button" class="open" data-comp="${c.id}"><span class="czw-dot czw-${CZW.painZone(s||0)}"></span>${esc(CZW.compLabel(c))} · ${s}/10</button>
      ${c.flags&&(c.flags.sw||c.flags.numb||c.flags.head)?`<span class="czw-adv czw-r">${[c.flags.sw&&"Schwellung/Fehlstellung",c.flags.numb&&"Taubheit/Gelenk gibt nach",c.flags.head&&"Kopf"].filter(Boolean).map(esc).join(" · ")}</span>`:""}${c.note?`<span class="meta">«${esc(c.note)}»</span>`:""}<span class="meta">${c.closed?`${esc(fmtD(CZW.parseDk(c.d)))} – ${esc(fmtD(CZW.parseDk(c.closed)))}`:`${n===0?"seit heute":n===1?"seit gestern":`seit ${n} Tagen`}${tr&&tr!=="neu"?" · "+esc(tr):""} · ${esc(EFF[c.effect]||"")}`}</span>
      ${h.length>1?CZW.histHTML(c):""}${!c.closed&&n>=3&&s>=3?`<span class="czw-adv czw-o">Seit mehr als 3 Tagen: Lass es von einem Physio anschauen.</span>`:""}</div>`};
  return `<section class="card" id="beschwerden"><header><h2>Beschwerden</h2>${VIEW.coach?"":`<button type="button" class="btn" data-compnew>+ Beschwerde melden</button>`}</header>
    ${open.length?open.map(one).join(""):`<p class="empty">${VIEW.coach?"Keine offenen Beschwerden.":"Keine offenen Beschwerden. Wenn etwas zwickt: gleich beim ersten Mal melden."}</p>`}
    ${closed.length?`<details><summary>Abgeschlossen (${closed.length})</summary>${closed.map(one).join("")}</details>`:""}</section>`}

/* ---------- Körpergewicht ---------- */
function bwCard(){const L=(readWO().bw||[]).slice().sort((a,b)=>a.d<b.d?-1:1);const t=CZW.dk(new Date());const last=L[L.length-1];
  let chart="";if(L.length>=2){const W=640,H=170,PL=40,PR=10,PT=12,PB=24;const xs=L.map(e=>+CZW.parseDk(e.d)),ys=L.map(e=>+e.kg);let x0=Math.min(...xs),x1=Math.max(...xs);if(x0===x1)x1=x0+864e5;
    let y0=Math.min(...ys),y1=Math.max(...ys);const p=Math.max(.5,(y1-y0)*.15);y0=Math.floor(y0-p);y1=Math.ceil(y1+p);const X=v=>PL+(v-x0)/(x1-x0)*(W-PL-PR),Y=v=>PT+(y1-v)/(y1-y0)*(H-PT-PB);
    chart=`<svg class="line" viewBox="0 0 ${W} ${H}" role="img" aria-label="Körpergewicht: ${L[0].kg} bis ${last.kg} kg">${[y0,(y0+y1)/2,y1].map(v=>`<line class="gl" x1="${PL}" x2="${W-PR}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${PL-6}" y="${Y(v)+4}" text-anchor="end">${r1(v)}</text>`).join("")}
      <polyline points="${L.map((e,i)=>X(xs[i])+","+Y(ys[i])).join(" ")}"/>${L.map((e,i)=>`<circle cx="${X(xs[i])}" cy="${Y(ys[i])}" r="${L.length>40?2.5:4}"><title>${esc(fmtD(CZW.parseDk(e.d)))}: ${esc(e.kg)} kg</title></circle>`).join("")}
      <text x="${PL}" y="${H-6}">${esc(fmtD(CZW.parseDk(L[0].d)))}</text><text x="${W-PR}" y="${H-6}" text-anchor="end">${esc(fmtD(CZW.parseDk(last.d)))}</text></svg>`}
  return `<section class="card" id="gewicht"><header><h2>Körpergewicht</h2><span class="hint">Freiwillig · nur du siehst es</span></header>
    <div class="bwform"><label>Datum<input type="date" id="bwDate" value="${t}" max="${t}"></label><label>Gewicht (kg)<input type="text" id="bwKg" inputmode="decimal" placeholder="z. B. 62.5" autocomplete="off"></label><button type="button" class="btn primary" id="bwSave">Speichern</button></div>
    ${last?`<div class="kpis"><div class="kpi"><b>${esc(last.kg)} kg</b><span>zuletzt (${esc(fmtD(CZW.parseDk(last.d)))})</span></div>${L.length>1?`<div class="kpi"><b>${(ys=>{const d=r1(ys[ys.length-1]-ys[0]);return (d>0?"+":"")+d})(L.map(e=>+e.kg))} kg</b><span>seit ${esc(fmtD(CZW.parseDk(L[0].d)))}</span></div>`:""}<div class="kpi"><b>${L.length}</b><span>Einträge</span></div></div>`:`<p class="empty">Noch keine Einträge.</p>`}
    ${chart||(L.length===1?`<p class="hint">Ab dem zweiten Eintrag erscheint hier die Kurve.</p>`:"")}</section>`}
function bwSave(){const d=document.getElementById("bwDate").value||CZW.dk(new Date());const v=num(document.getElementById("bwKg").value);
  if(v===null||v<20||v>250){toast("Bitte ein Gewicht in kg eingeben, z. B. 62.5");return}
  let s={};try{s=JSON.parse(localStorage.getItem(WO_KEY)||"{}")||{}}catch(e){}s.bw=(s.bw||[]).filter(e=>e.d!==d);s.bw.push({d,kg:String(r1(v))});s.delB=(s.delB||[]).filter(x=>x!==d);s.upd=Date.now();
  try{localStorage.setItem(WO_KEY,JSON.stringify(s))}catch(e){}render();toast(`${r1(v)} kg gespeichert ✓`)}

/* ---------- Gym ---------- */
function gymCard(){const H=readWO().hist||[];const now=new Date(),w0=wstart(now);const weeks=[...Array(8)].map((_,i)=>CZW.addDays(w0,-7*(7-i)));
  const inW=(x,w)=>x.d>=+w&&x.d<+CZW.addDays(w,7);const cnt=weeks.map(w=>H.filter(x=>inW(x,w)).length),sets=weeks.map(w=>H.filter(x=>inW(x,w)).reduce((a,x)=>a+(x.items||[]).reduce((b,y)=>b+(y.log||[]).length,0),0));
  const best={};H.forEach(x=>(x.items||[]).forEach(y=>(y.log||[]).forEach(z=>{const kg=num(z.kg);if(kg==null||kg<=0)return;const r=num(z.v)||0;const b=best[y.id];
    if(!b||kg>b.kg||(kg===b.kg&&r>b.r))best[y.id]={kg,r,d:x.d,n:y.n}})));
  const prs=Object.entries(best).sort((a,b)=>b[1].d-a[1].d).slice(0,12);
  return `<section class="card" id="gym"><header><h2>Gym</h2><a class="czw-link" href="../training/">Details im Workout →</a></header>
    ${H.length?`<div class="kpis"><div class="kpi"><b>${cnt[7]}</b><span>Trainings diese Woche</span></div><div class="kpi"><b>${sets[7]}</b><span>Sätze diese Woche</span></div><div class="kpi"><b>${H.length}</b><span>Trainings insgesamt</span></div></div>
      ${barsSVG(sets,weeks.map(w=>fmtD(w)),7,"Sätze")}<p class="hint">Sätze pro Woche</p>
      ${prs.length?`<h3 class="czw-h3">Bestleistungen</h3><div class="prs">${prs.map(([id,b])=>`<span>${esc(baseName((exById(id)||{}).n||b.n))}</span><span>${r1(b.kg)} kg${b.r?" × "+b.r:""} · ${esc(fmtD(new Date(b.d)))}</span>`).join("")}</div>`:""}`
    :`<p class="empty">Noch keine Trainings im Workout abgeschlossen.</p>`}</section>`}

/* ---------- Muskeln (Heatmap der Woche) ---------- */
function muscleCard(){const H=readWO().hist||[];const w0=+wstart(new Date());let items=H.filter(x=>x.d>=w0).flatMap(x=>x.items||[]),lab="Diese Woche (Mo–So)";
  if(!items.length){items=H.filter(x=>x.d>=w0-7*864e5&&x.d<w0).flatMap(x=>x.items||[]);lab="Letzte Woche"}
  const h=items.length?heatHTML({items}):"";
  return `<section class="card" id="muskeln"><header><h2>Muskeln</h2><span class="hint">${esc(lab)}</span></header>${h||`<p class="empty">Noch keine Gym-Trainings in den letzten zwei Wochen.</p>`}</section>`}

/* ---------- Verlauf ---------- */
function histCard(st){const H=readWO().hist||[];const since=Date.now()-30*864e5;const ev=[];
  H.filter(x=>x.d>=since).forEach(x=>{const r=st.rpe["g:"+x.d];const n=(x.items||[]).reduce((a,y)=>a+(y.log||[]).length,0);ev.push({t:x.d,n:x.t||"Gym",m:`Gym · ${n} Sätze${r&&r.rpe!=null?` · Anstrengung ${r.rpe}`:""}`})});
  CZW.loads(st).filter(x=>!x.key.startsWith("g:")&&+CZW.parseDk(x.d)>=since).forEach(x=>ev.push({t:+CZW.parseDk(x.d)+1,n:x.n,m:`${x.min} Min. · Anstrengung ${x.rpe}`}));
  ev.sort((a,b)=>b.t-a.t);
  return `<section class="card" id="verlauf"><header><h2>Verlauf</h2><span class="hint">letzte 30 Tage</span></header>
    ${ev.length?`<ul class="list">${ev.slice(0,12).map(e=>`<li><span>${esc(DAYN[new Date(e.t).getDay()])} ${esc(fmtD(new Date(e.t)))} · ${esc(e.n)}</span><span class="r">${esc(e.m)}</span></li>`).join("")}</ul>${ev.length>12?`<details><summary>Alle ${ev.length} anzeigen</summary><ul class="list">${ev.slice(12).map(e=>`<li><span>${esc(DAYN[new Date(e.t).getDay()])} ${esc(fmtD(new Date(e.t)))} · ${esc(e.n)}</span><span class="r">${esc(e.m)}</span></li>`).join("")}</ul></details>`:""}`:`<p class="empty">Noch keine Trainings.</p>`}</section>`}

function toast(t){let f=document.getElementById("czwFlash");if(!f){f=document.createElement("div");f.id="czwFlash";f.className="czw-flash";f.setAttribute("role","status");document.body.appendChild(f)}f.textContent=t;f.classList.add("on");clearTimeout(f._t);f._t=setTimeout(()=>f.classList.remove("on"),2600)}
function render(){const st=getWel();document.getElementById("check").innerHTML=VIEW.coach?"":CZW.cardHTML();
  document.getElementById("stats").innerHTML=(VIEW.coach?"":fbCard())+loadCard(st)+recCard(st)+mentCard(st)+compCard(st)+(VIEW.coach?"":bwCard())+gymCard()+muscleCard()+histCard(st)+(VIEW.coach?"":privCard())}
/* ---------- Datenschutz: Einwilligung und Daten löschen ---------- */
function privCard(){const c=CZW.load().consent;const ok=CZW.hasConsent();
  return `<section class="card" id="datenschutz"><header><h2>Datenschutz</h2></header>
    <p class="hint">${ok?`Einwilligung erteilt am ${esc(new Date(c.t).toLocaleDateString("de-CH"))}${c.minor?` (mit Einverständnis von ${esc(c.parent)})`:""}.`:"Noch keine Einwilligung: Morgen-Check, Beschwerden und Bewertungen sind ausgeschaltet."}</p>
    <p class="hint">Deine Coaches sehen Befinden, Beschwerden und Belastung nur, wenn «Resultate mit Coach teilen» eingeschaltet ist (im Workout unter Konto). Körpergewicht sehen sie nie.</p>
    <div class="btnrow">${ok?`<button type="button" class="btn" id="privWipe">Einwilligung zurückziehen und Daten löschen</button>`:`<button type="button" class="btn primary" id="privOk">Einwilligung lesen</button>`}</div></section>`}
CZW.bindCard(document.getElementById("check"),{statsHref:"",onChange:render});
document.getElementById("stats").addEventListener("click",e=>{const t=e.target;
  if(VIEW.coach)return;
  const r=t.closest("[data-rate]");if(r){const s=CZW.sessionsFor(r.dataset.d).find(x=>x.key===r.dataset.rate);if(s)CZW.openRpe(s,render);return}
  const c=t.closest("[data-comp]");if(c){CZW.openComplaint(c.dataset.comp,render);return}
  if(t.closest("[data-compnew]")){CZW.openComplaint(null,render);return}
  if(t.closest("#bwSave"))bwSave();
  if(t.closest("#privOk"))CZW.openConsent(render);
  if(t.closest("#privWipe")&&confirm("Alle Morgen-Checks, Beschwerden und Bewertungen auf diesem Gerät und in deinem Konto löschen? Das kann nicht rückgängig gemacht werden."))CZW.wipe().then(render)});
document.addEventListener("czw-change",()=>setTimeout(render,0));document.addEventListener("czw-team",()=>setTimeout(render,0));
/* Feedbacks vom Coach zu Lehrgängen (nur sichtbar, wenn der Coach sie freigegeben hat) und das eigene Selbstfeedback */
function fbCard(){const F=CZW.feedbacks?CZW.feedbacks():[];const co=F.filter(f=>f.kind==="coach").sort((a,b)=>(b.date||"").localeCompare(a.date||""));const me=F.filter(f=>f.kind==="post");
  if(!co.length&&!me.length)return "";const dt=d=>d?CZW.campDate(d,{day:"numeric",month:"long",year:"numeric"}):"";
  const sids=[...new Set([...co,...me].map(f=>f.sid))];
  return `<section class="card" id="feedbacks"><header><h2>Feedbacks</h2></header><p class="hint">Was dir deine Trainer nach Lehrgängen geschrieben haben – und dein eigenes Feedback.</p>
    ${sids.map(sid=>{const c=co.find(f=>f.sid===sid),p=me.find(f=>f.sid===sid),f=c||p;const pd=(p&&p.data)||{};
      return `<article class="fbitem"><div class="fbh"><b>${esc(f.title)}</b><small>${dt(f.date)}${f.team?" · "+esc(f.team):""}</small></div>
        ${c?`<div class="fbco"><span class="fbl">💬 Vom Coach</span>${CZW.coachFbHTML(c)}</div>`:`<p class="hint">Das Feedback deiner Trainer folgt noch.</p>`}
        ${p?`<details class="fbme"><summary>Dein Selbstfeedback${pd.self?` · ${esc(pd.self)}/5`:""}</summary>${[["Wie es dir gegangen ist",pd.selfTxt],["Stärken",pd.str],["Woran arbeiten",pd.weak]].filter(x=>x[1]).map(([t,x])=>`<div class="czw-fbs"><b>${esc(t)}</b><p data-noi18n>${esc(x)}</p></div>`).join("")}</details>`:""}</article>`}).join("")}</section>`}
addEventListener("pageshow",()=>{if(!VIEW.coach||VIEW.wel)render()});
/* Anmeldung (für die Synchronisation und die Coach-Ansicht) */
const QP=new URLSearchParams(location.search);
async function sbStart(){let sb=null;try{sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:"cz-training-auth"}})}catch(e){return}
  let user=null;try{const {data}=await sb.auth.getSession();user=data&&data.session?data.session.user:null}catch(e){}
  const pid=QP.get("p");
  if(pid){const box=document.getElementById("stats");
    if(!user){box.innerHTML=`<p class="empty">Bitte zuerst unter «Start» als Coach anmelden.</p>`;return}
    VIEW.coach=true;VIEW.name=QP.get("n")||"Spieler";document.querySelector("h1").textContent="Stats: "+VIEW.name;
    document.querySelector(".sub").innerHTML=`<a class="czw-link" href="../start/">← Zurück zu Start</a>`;document.querySelector(".local").textContent="Nur lesen. Körpergewicht siehst du nie.";
    document.querySelector('.jump a[href="#gewicht"]')?.remove();box.innerHTML=`<p class="hint">Wird geladen …</p>`;document.getElementById("check").innerHTML="";
    const [w,a]=await Promise.all([sb.from("wellness_state").select("data").eq("user_id",pid).maybeSingle(),sb.from("app_state").select("data").eq("user_id",pid).maybeSingle()].map(q=>q.then(r=>r,e=>({error:e}))));
    if(w.error&&!a.data){box.innerHTML=`<p class="empty">Keine Daten. Entweder teilt der Spieler nicht mit dir, oder in Supabase fehlt noch der SQL-Teil 11 (siehe Start).</p>`;return}
    VIEW.wel=(w.data&&w.data.data)||{};VIEW.wo=(a.data&&a.data.data)||{};render();return}
  if(user)CZW.attach(sb,user)}
if(QP.get("p")){VIEW.coach=true;document.getElementById("check").innerHTML="";document.getElementById("stats").innerHTML=`<p class="hint">Wird geladen …</p>`}else render();
{let n=0;const go=()=>{if(window.supabase&&window.supabase.createClient){sbStart();return}if(++n<100)setTimeout(go,100);else if(QP.get("p"))document.getElementById("stats").innerHTML=`<p class="empty">Keine Verbindung.</p>`};go()}
