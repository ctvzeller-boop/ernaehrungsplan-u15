/* Smoke-Test für Start, Plan, Workout, Stats und Planung (Deutsch + Englisch).
   Lädt die Seiten aus diesem Repo unter https://cz.test/ (kein Server nötig), ersetzt Supabase durch tests/mock-supabase.js
   und klickt die wichtigsten Abläufe durch. Fehler in der Seite (pageerror) lassen den Test scheitern.
   Aufruf:  node tests/smoke.js                 → prüfen
            node tests/smoke.js --snap out/a    → zusätzlich sichtbaren Text jedes Schritts speichern (zum Vergleichen vor/nach einem Umbau)
            node tests/smoke.js --shots out/a   → zusätzlich Screenshots speichern */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const REPO=path.resolve(__dirname,'..'),O='https://cz.test/';
const arg=k=>{const i=process.argv.indexOf(k);return i>0?process.argv[i+1]:null};
const SNAP=arg('--snap'),SHOTS=arg('--shots');[SNAP,SHOTS].forEach(d=>d&&fs.mkdirSync(d,{recursive:true}));
const MOCK=fs.readFileSync(path.join(__dirname,'mock-supabase.js'),'utf8');
const TYPES={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
/* Einheit wie ein Coach-Link kodieren (#e=y…) */
const enc=o=>'y'+zlib.deflateRawSync(Buffer.from(JSON.stringify(o)),{level:9}).toString('base64url');
const CHALS={t:'Test Challenge',a:'Test',f:'Test',i:['cindy','sallyup']};
const SESSION={t:'Test Beine',a:'Test',f:'Test',i:['warmup',{i:'hipthrustbb',s:'3'},'splitsq','rdl',{i:'calf21'},'abs11']};
const dkey=d=>d.toISOString().slice(0,10),ago=n=>dkey(new Date(Date.now()-n*864e5));
const freshDB=()=>({users:[{id:'coach',email:'coach@x.ch',pw:'secret1',name:'Calvin',coach:true},{id:'finn',email:'f@x.ch',pw:'secret1',name:'Finn Kessler'}],
  t:{groups:[{id:'g1',coach_id:'coach',name:'U15',sids:[],social:false}],group_members:[{group_id:'g1',player_id:'finn'}],profiles:[{id:'coach',name:'Calvin',is_coach:true},{id:'finn',name:'Finn Kessler'}],
    /* Morgen-Check eines Spielers für die Coach-Ansicht */
    wellness_state:[{user_id:'finn',updated_at:new Date().toISOString(),data:{v:1,days:{[ago(0)]:{t:1,sleepMin:410,sq:3,en:2,so:2,mo:4,ill:'nein',pain:'ja',ment:{conf:4,flow:3,school:4,team:5,role:2}},[ago(1)]:{t:1,sleepMin:450,sq:4,en:3,so:3,mo:4,ill:'nein',pain:'nein'}},
      rpe:{['p:'+ago(1)+':18:00:Training']:{d:ago(1),n:'Training',min:90,rpe:6,t:1}},comp:[{id:'k1',t:1,d:ago(2),reg:'knie',side:'r',kind:'schmerz',effect:'eingeschraenkt',flags:{},hist:[{d:ago(2),s:4,tr:'neu'},{d:ago(0),s:5,tr:'schlechter'}],closed:null}]}}],
    app_state:[{user_id:'finn',data:{hist:[{d:Date.now()-864e5,t:'Gym',items:[{id:'hipthrustbb',n:'x',log:[{v:'10',kg:'60',st:'ok'},{v:'10',kg:'60',st:'ok'}]}]}],sessions:[]}}]}});
const errs=[];let step=0;
async function snap(p,lang,name){step++;const tag=`${String(step).padStart(2,'0')}-${lang}-${name}`;
  if(SNAP){const t=await p.evaluate(()=>document.body.innerText.replace(/\d{1,2}[.:]\d{2}(:\d{2})?|\d{4}-\d{2}-\d{2}|\d{1,2}\.\s?\w+\.?\s\d{4}/g,'#'));fs.writeFileSync(path.join(SNAP,tag+'.txt'),t)}
  if(SHOTS)await p.screenshot({path:path.join(SHOTS,tag+'.png')})}
async function ctx(b,lang,DB,vp){const c=await b.newContext({viewport:vp||{width:420,height:900},serviceWorkers:'block'});
  await c.addInitScript(([l,d])=>{try{localStorage.setItem('cz-lang',l);if(!localStorage.getItem('__mockdb'))localStorage.setItem('__mockdb',d)}catch(e){}},[lang,JSON.stringify(DB)]);
  await c.route('**/*',async r=>{const u=new URL(r.request().url());
    if(u.host==='cdn.jsdelivr.net'&&u.pathname.includes('supabase'))return r.fulfill({contentType:'application/javascript',body:MOCK});
    if(u.host==='cz.test'){
      let p=decodeURIComponent(u.pathname).replace(/^\//,'');if(!p||p.endsWith('/'))p+='index.html';const f=path.join(REPO,p);
      if(fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({body:fs.readFileSync(f),contentType:TYPES[path.extname(f)]||'application/octet-stream'});
      return r.fulfill({status:404,body:''})}
    /* swissunihockey.ch-API: Beispielantworten (Format wie API v2: Dropdown für Vereine/Teams, Tabelle für Spiele) */
    /* swissunihockey.ch, freie API (wc.swissunihockey.ch): Vereine/Teams als Dropdown, Spiele als Tabelle mit 10 pro Seite («slider»).
       Gleiche Antworten über die Supabase-Funktion (Zwischenschritt, falls der Browser direkt blockiert wird). */
    const SUH=u.host==='wc.swissunihockey.ch',SUP=u.pathname.endsWith('/functions/v1/swissunihockey');
    if(SUH||SUP){const q=SUP?new URL('https://x/'+(u.searchParams.get('p')||'')):u;const pth=q.pathname.split('/').pop();
      const f=d=>`${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`;
      const row=(d,t,id,h,a)=>({cells:[{text:[d,t]},{text:['Sporthalle Davos'],link:{type:'map'}},{text:[h]},{text:[a]},{text:['']}],link:{type:'game',ids:[id]}});
      const p2=q.searchParams.get('page')==='2';
      const J={clubs:{type:'dropdown',text:'Verein',entries:[{text:'UHC Davos',set_in_context:{club_id:411}},{text:'Chur Unihockey',set_in_context:{club_id:12}}]},
        teams:{type:'dropdown',text:'Team',entries:[{text:'Junioren U16 A',set_in_context:{team_id:4321}}]},
        games:{type:'table',data:{headers:[{text:'Datum'},{text:'Ort'},{text:''},{text:''},{text:''}],
          regions:[{rows:p2?[row(f(new Date(Date.now()+864e5)),'14:00',999,'Chur Unihockey','UHC Davos U16 A')]:[row(f(new Date(Date.now()-3*864e5)),'18:00',998,'UHC Davos U16 A','Unihockey Prättigau')]}],
          slider:p2?{prev:{set_in_context:{page:1}}}:{next:{set_in_context:{page:2}}}}}}[pth];
      return r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(J||{})})}
    if(/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net/.test(u.host))return r.fulfill({contentType:'application/javascript',body:''});
    return r.fulfill({status:404,body:''})});
  return c}
const watch=(p,app,lang)=>{p.on('pageerror',e=>errs.push(`[${app}/${lang}] ${e.message}`));p.on('dialog',d=>d.accept())};
/* goto/reload: auf «commit» warten, dann bis die Seite fertig ist (domcontentloaded hängt mit route() in Playwright manchmal) */
const go=async(p,url)=>{await p.goto(url,{waitUntil:'commit'});await p.waitForFunction(()=>document.readyState==='complete',null,{timeout:15000})};
/* Element zuerst in die Bildschirmmitte holen (die App-Leiste unten kann es sonst verdecken) */
const tryClick=async(p,sel)=>{try{await p.$eval(sel,e=>e.scrollIntoView({block:'center'})).catch(()=>{});await p.click(sel,{timeout:2000});await p.waitForTimeout(300);return true}catch(e){return false}};
(async()=>{const b=await chromium.launch();
for(const lang of ['de','en']){
  /* Plan */
  let c=await ctx(b,lang,freshDB());let p=await c.newPage();watch(p,'plan',lang);
  await go(p,O);await p.waitForTimeout(1200);await snap(p,lang,'plan-heute');
  for(const v of ['woche','gerichte','trainer']){if(await tryClick(p,`[data-nav="${v}"]`))await snap(p,lang,'plan-'+v)}
  await tryClick(p,'[data-nav="woche"]');if(await tryClick(p,'#foodBtn'))await snap(p,lang,'plan-ohne-essen');
  /* Morgen-Check und Beschwerde (shared/wellness.js) */
  await tryClick(p,'[data-nav="heute"]');
  /* Einwilligung vor dem ersten Morgen-Check (unter 18: Eltern) */
  if(!await tryClick(p,'[data-czw=consent]'))errs.push(`[plan/${lang}] Einwilligung fehlt`);
  else{await p.click('.czw-modal [data-choice=minor] [data-v=ja]');await p.fill('.czw-modal [data-f=parent]','Anna Kessler');await p.check('.czw-modal [data-f=pok]');await snap(p,lang,'einwilligung');await p.click('.czw-modal [data-ok]');await p.waitForTimeout(400)}
  if(!await tryClick(p,'[data-czw=check]'))errs.push(`[plan/${lang}] Morgen-Check-Karte fehlt`);
  else{for(const k of ['sq','en','so','mo'])await p.click(`.czw-modal [data-lik=${k}] [data-v="4"]`);
    for(const k of ['m_conf','m_flow','m_school','m_team','m_role'])if(await p.$(`.czw-modal [data-lik=${k}]`))await p.click(`.czw-modal [data-lik=${k}] [data-v="4"]`);else errs.push(`[plan/${lang}] Mental-Fragen fehlen im ersten Morgen-Check`);
    await p.click('.czw-modal [data-choice=ill] [data-v=nein]');await p.click('.czw-modal [data-choice=pain] [data-v=ja]');await snap(p,lang,'morgen-check');
    await p.click('.czw-modal [data-save]');await p.waitForTimeout(400);
    await p.click('.czw-modal .czw-spot[data-reg=knie][data-side=r] >> nth=0');
    for(const [n,v] of [['kind','schmerz'],['onset','schleichend'],['act','training'],['f-sw','nein'],['f-numb','nein'],['f-head','nein'],['effect','voll']])await p.click(`.czw-modal [data-choice="${n}"] [data-v=${v}]`);
    await p.evaluate(()=>{const r=document.getElementById('czwPain');r.value=3;r.dispatchEvent(new Event('input',{bubbles:true}))});await snap(p,lang,'beschwerde');
    await p.click('.czw-modal [data-save]');await p.waitForTimeout(400);
    const w=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('cz-wellness-v1')||'{}');return Object.keys(s.days||{}).length+'/'+(s.comp||[]).length});
    if(w!=='1/1')errs.push(`[plan/${lang}] Morgen-Check/Beschwerde nicht gespeichert (${w})`);await snap(p,lang,'plan-heute-mit-check')}
  /* Stats mit denselben Daten */
  await go(p,O+'stats/');await p.waitForTimeout(400);await snap(p,lang,'stats');
  if(!await p.evaluate(()=>document.querySelectorAll('#stats .card').length>=7))errs.push(`[stats/${lang}] Bereiche fehlen`);
  await c.close();
  /* Workout */
  c=await ctx(b,lang,freshDB());p=await c.newPage();watch(p,'workout',lang);
  await go(p,O+'training/#e='+enc(SESSION));await p.waitForTimeout(1200);await snap(p,lang,'workout-import');
  await p.evaluate(()=>{const it=cur().items.find(x=>x.id==='splitsq');const b=document.querySelector(`[data-u="${it.u}"] [data-var="bbsplitsq"]`);b&&b.click()});await p.waitForTimeout(200);
  const v=await p.evaluate(()=>cur().items.some(x=>x.id==='bbsplitsq'));if(!v)errs.push(`[workout/${lang}] Varianten-Schalter hat nicht gewechselt`);
  await p.evaluate(()=>{cur().items.forEach(it=>{const n=Math.max(1,parseInt(it.s)||3);it.log=Array.from({length:n},()=>({st:'ok',v:'10',kg:'20'}))});save();finishTraining()});
  await p.waitForTimeout(500);await snap(p,lang,'workout-heatmap');
  const hm=await p.evaluate(()=>!document.getElementById('heatModal').hidden);if(!hm)errs.push(`[workout/${lang}] Heatmap nach dem Training fehlt`);
  if(!await p.evaluate(()=>!!document.querySelector('#heatModal .czw-rpeblock')))errs.push(`[workout/${lang}] Trainingsbewertung (RPE) nach dem Training fehlt`);
  await p.evaluate(()=>document.getElementById('heatModal').hidden=true);
  for(const m of ['stats','edit','train']){if(await tryClick(p,`[data-mode="${m}"]`))await snap(p,lang,'workout-'+m)}
  await p.evaluate(()=>openPick());await p.waitForTimeout(300);await snap(p,lang,'workout-uebung-hinzufuegen');
  await go(p,O+'training/');await p.waitForTimeout(800);await snap(p,lang,'workout-neu-geladen');

  /* Challenges: Cindy (Runden antippen, Zeit pro Runde) und Bring Sally Up (halten) */
  await go(p,O+'training/#e='+enc(CHALS));await p.waitForTimeout(1200);await tryClick(p,'[data-mode="train"]');await p.waitForTimeout(300);
  if(!await tryClick(p,'[data-chal]'))errs.push(`[workout/${lang}] Challenge-Knopf fehlt`);
  else{await p.click('#chalModal [data-chgo]');await p.evaluate(()=>{const it=cur().items.find(x=>x.id==='cindy');it.run.t0-=300000;save()});
    for(let i=0;i<3;i++){await p.click('#chalModal [data-chlap]');await p.waitForTimeout(80)}
    await snap(p,lang,'workout-cindy');
    await p.evaluate(()=>{const it=cur().items.find(x=>x.id==='cindy');it.run.t0-=1200000;save()});await p.waitForTimeout(600);
    if(!await p.evaluate(()=>!!document.querySelector('#chalModal [data-chsave]')))errs.push(`[workout/${lang}] Cindy endet nicht nach 20 Minuten`);
    await p.fill('#chalModal [data-chpart]','12');await p.click('#chalModal [data-chsave]');await p.waitForTimeout(300);
    const r=await p.evaluate(()=>{const e=(cur().items.find(x=>x.id==='cindy').log||[])[0];return e&&e.ch?[e.ch.r,e.ch.x,e.ch.sp.length].join():''});
    if(r!=='3,12,3')errs.push(`[workout/${lang}] Cindy-Ergebnis falsch (${r})`);
    await p.click('[data-chal] >> nth=1');await p.fill('#chalModal [data-hm]','1');await p.fill('#chalModal [data-hs]','35');await snap(p,lang,'workout-sally');await p.click('#chalModal [data-hsave]');await p.waitForTimeout(300);
    const h=await p.evaluate(()=>{const e=(cur().items.find(x=>x.id==='sallyup').log||[])[0];return e&&e.ch?e.ch.t:0});if(h<95||h>97)errs.push(`[workout/${lang}] Sally-Up-Zeit falsch (${h})`);
    await snap(p,lang,'workout-challenges')}
  await c.close();
  /* Start */
  {const sdb=freshDB();const wd=new Date().getDay();Object.assign(sdb.t,{teams:[{id:'tm1',name:'RLZ Davos',color:'#1D63C9',kind:'rlz',lines:{}}],team_coaches:[{team_id:'tm1',coach_id:'coach'}],team_players:[{team_id:'tm1',player_id:'finn'}],
    slots:[{id:'sl1',team_id:'tm1',title:'Abendtraining',weekday:wd,start_time:'23:58',end_time:'23:59',place:'Halle',players:['finn'],active:true}],absences:[{id:'ab1',player_id:'finn',team_id:'tm1',session_key:'t:sl1:'+ago(0),date:ago(0),reason:'krank',note:''}]});
  c=await ctx(b,lang,sdb,{width:1100,height:900})}p=await c.newPage();watch(p,'start',lang);
  await go(p,O+'start/');await p.waitForTimeout(1000);await snap(p,lang,'start-login');
  try{await p.fill('#acMail','coach@x.ch');await p.fill('#acPw','secret1');await p.click('button[type=submit]');await p.waitForTimeout(1200);await snap(p,lang,'start-coach');
    await p.waitForTimeout(600);if(!await p.evaluate(()=>/Abendtraining/.test((document.getElementById('today')||{}).textContent||'')&&/abgemeldet|unregistered/.test(document.getElementById('today').textContent)))errs.push(`[start/${lang}] «Heute» des Coaches fehlt`);
    if(await tryClick(p,'[data-pl="finn"]'))await snap(p,lang,'start-spieler');
    if(!await p.evaluate(()=>!!document.querySelector('.wdot.z-r,.wdot.z-o')))errs.push(`[start/${lang}] Befinden-Ampel beim Spieler fehlt`);
    if(!await p.evaluate(()=>/Knie/.test((document.getElementById('panel')||{}).textContent||'')||/Knee/.test((document.getElementById('panel')||{}).textContent||'')))errs.push(`[start/${lang}] Beschwerde fehlt im Spieler-Panel`);
    await go(p,O+'stats/?p=finn&n=Finn%20Kessler');await p.waitForTimeout(800);await snap(p,lang,'stats-coach');
    if(!await p.evaluate(()=>document.querySelectorAll('#stats .card').length>=6&&!document.getElementById('gewicht')))errs.push(`[stats/${lang}] Coach-Ansicht unvollständig`);
    /* Planung (Coach): Team, Spieler, wiederkehrendes Training, Einheit planen, Präsentieren */
    /* Team aus dem «Heute»-Test entfernen: die Planung beginnt leer */
    await p.evaluate(()=>{const d=JSON.parse(localStorage.__mockdb);['teams','team_coaches','team_players','slots','absences'].forEach(k=>delete d.t[k]);localStorage.__mockdb=JSON.stringify(d)});
    await go(p,O+'planung/');await p.waitForTimeout(800);await snap(p,lang,'planung-leer');
    await p.evaluate(()=>location.hash='#teams');await p.waitForTimeout(300);await p.click('[data-act=new-team]');await p.fill('#dlg [data-f=name]','RLZ Davos');await p.click('#dlg [data-ok]');await p.waitForTimeout(500);
    await p.click('details.team [data-act=pick]');await p.check('#dlg [data-p=finn]');await snap(p,lang,'planung-spieler-auswahl');await p.click('#dlg [data-ok]');await p.waitForTimeout(300);await p.waitForTimeout(400);
    await p.click('details.team [data-act=new-slot]');await p.fill('#dlg [data-f=title]','Montagstraining');await p.selectOption('#dlg [data-f=rep]','w1');await p.click('#dlg [data-ok]');await p.waitForTimeout(400);await snap(p,lang,'planung-team');
    /* Wiederholung: alle 2 Wochen, monatlich, Zeitraum (CZW.slotOn) und «einmalig» aus dem Trainings-Dialog */
    const rp=await p.evaluate(()=>{const S=(r,a,b,e)=>({weekday:1,repeat:r,start_date:a,end_date:e||null});const f=(s,k)=>CZW.slotOn(s,k);
      return [f(S('w2','2026-12-07'),'2026-12-14')===false,f(S('w2','2026-12-07'),'2026-12-21')===true,f(S('w2','2026-12-07'),'2026-11-30')===false,
        f(S('m','2026-12-07'),'2027-01-04')===true,f(S('m','2026-12-07'),'2027-01-11')===false,f(S('m','2026-12-28'),'2027-01-25')===true,
        f(S('w1','2026-12-07',0,'2026-12-31'),'2027-01-04')===false,f(S('w1',null),'2026-12-14')===true].every(Boolean)});
    if(!rp)errs.push(`[planung/${lang}] Wiederholung (alle 2 Wochen/monatlich) falsch berechnet`);
    await p.click('details.team [data-act=new-slot]');await p.selectOption('#dlg [data-f=rep]','once');await p.fill('#dlg [data-f=title]','Testspiel-Training');await p.evaluate(()=>{const i=document.querySelector('#dlg [data-f=date]');i.value=CZW.dk(CZW.addDays(new Date(),1));i.dispatchEvent(new Event('input',{bubbles:true}))});
    if(!await p.evaluate(()=>/nur am/.test(document.querySelector('#dlg [data-reptxt]').textContent)||/only on/.test(document.querySelector('#dlg [data-reptxt]').textContent)))errs.push(`[planung/${lang}] Hinweis zur Wiederholung fehlt`);
    await snap(p,lang,'planung-einmalig');await p.click('#dlg [data-ok]');await p.waitForTimeout(900);
    if(!await p.evaluate(()=>D.ses.some(x=>x.title==='Testspiel-Training'&&!x.slot_id)))errs.push(`[planung/${lang}] Einmaliges Training nicht angelegt`);
    /* Übungsbibliothek: Übungen von @coach.floorball mit Video in der App */
    await go(p,O+'planung/#uebungen');await p.waitForTimeout(700);
    if(!await tryClick(p,'.chips.src [data-s=cf]'))errs.push(`[planung/${lang}] Filter @coach.floorball fehlt`);
    else{await p.waitForTimeout(300);
      if(!await p.evaluate(()=>document.querySelectorAll('ul.pick li [data-play^="videos/cf/"]').length>=200))errs.push(`[planung/${lang}] Übungen von coach.floorball fehlen`);
      await p.click('ul.pick li:first-child [data-ed]');await p.waitForTimeout(400);
      if(!await p.evaluate(()=>{const v=document.querySelector('#dlg video.dvid');return !!v&&/videos\/cf\/cf\d+\.mp4$/.test(v.getAttribute('src'))&&/@coach\.floorball/.test(document.getElementById('dlg').innerText)}))errs.push(`[planung/${lang}] Übung von coach.floorball ohne Video`);
      await snap(p,lang,'planung-coachfloorball');await p.keyboard.press('Escape');await p.waitForTimeout(200)}
    await go(p,O+'planung/#woche');await p.waitForTimeout(700);
    /* Spiel: Matchday-Plan statt Übungen (Anreise Car, Fahrzeit, Treffpunkt, Zeitplan rückwärts ab Anpfiff) */
    await p.evaluate(()=>newSessionDlg(CZW.dk(CZW.addDays(new Date(),3))));await p.click('#dlg [data-kind=spiel]');await p.fill('#dlg [data-f=title]','Testspiel Matchday');await p.fill('#dlg [data-f=start]','15:00');await p.fill('#dlg [data-f=end]','17:00');
    await p.click('#dlg [data-ok]');await p.waitForTimeout(900);
    if(!await tryClick(p,'.card.match [data-trip=car]'))errs.push(`[planung/${lang}] Matchday-Plan fehlt beim Spiel`);
    else{await p.waitForTimeout(300);await p.fill('.card.match [data-tr=min]','60');await p.press('.card.match [data-tr=min]','Tab');await p.fill('.card.match [data-tr=meet]','Bahnhof Jona');await p.press('.card.match [data-tr=meet]','Tab');
      await p.click('#pgMatch');await p.waitForTimeout(900);await snap(p,lang,'planung-matchday');
      if(!await p.evaluate(()=>{const x=D.ses.find(y=>y.title==='Testspiel Matchday');const P=(x.extra||{}).prog||[];const at=k=>(P.find(b=>b.k===k)||{}).s;
        return x.extra.trip.mode==='car'&&x.extra.trip.min===60&&at('essen')==='11:30'&&at('treff')==='12:05'&&at('ankunft')==='13:15'&&at('einlaufen')==='14:00'&&at('spiel')==='15:00'&&P.some(b=>b.t==='Bereit für Walkout'&&b.s==='14:53')&&!!document.querySelector('#blocks').closest('section[hidden]')}))errs.push(`[planung/${lang}] Matchday-Zeitplan falsch`)}
    /* Heimspiel ohne Anreise mit Aufstellen; Aufgebot: Nummer, Pikett, kein Aufgebot mit Grund, Blatt #a/ */
    if(await tryClick(p,'.card.match [data-trip=none]')){await p.waitForTimeout(300);await p.check('.card.match [data-trb=home]');await p.waitForTimeout(300);await p.check('.card.match [data-trb=setup]');await p.waitForTimeout(300);
      await p.click('#pgMatch');await p.waitForTimeout(700);
      if(!await p.evaluate(()=>{const P=D.ses.find(y=>y.title==='Testspiel Matchday').extra.prog;return P.some(b=>b.t==='Aufstellen (Banden, Tore)')&&P.some(b=>b.t==='Besammlung in der Halle'&&b.s==='13:20')&&!P.some(b=>b.t==='Treffpunkt Car')}))errs.push(`[planung/${lang}] Heimspiel mit Aufstellen falsch`)}
    else errs.push(`[planung/${lang}] Anreise-Auswahl fehlt`);
    {const pid='finn';const row=`.callc li[data-cp="${pid}"]`;
      if(!await p.$(row))errs.push(`[planung/${lang}] Aufgebot fehlt beim Spiel`);
      else{await p.fill(row+' [data-cnr]','25');await p.press(row+' [data-cnr]','Tab');await p.waitForTimeout(300);
        const other=await p.evaluate(()=>{const s=D.ses.find(y=>y.title==='Testspiel Matchday');return teamPlayers(s.team_id).find(x=>x!=='finn')});
        if(other){await p.click(`.callc li[data-cp="${other}"] [data-cst=no]`);await p.waitForTimeout(400);await p.selectOption(`.callc li[data-cp="${other}"] [data-cwr]`,'verletzt');await p.waitForTimeout(700)}
        await p.click(row+' [data-cst=pik]');await p.waitForTimeout(400);await p.click(row+' [data-cst=auf]');await p.waitForTimeout(400);await snap(p,lang,'planung-aufgebot');
        if(!await p.evaluate(o=>{const s=D.ses.find(y=>y.title==='Testspiel Matchday');return s.extra.call.st.finn==='auf'&&s.players.includes('finn')&&(!o||(s.extra.call.st[o]==='no'&&!s.players.includes(o)&&!JSON.stringify(s.extra).includes('verletzt')))&&teamById(s.team_id).lines.nums.finn==='25'},other))errs.push(`[planung/${lang}] Aufgebot nicht gespeichert (oder Grund in extra)`);
        await p.click('.callc a[href^="#a/"]');await p.waitForTimeout(700);
        if(!await p.evaluate(o=>{const a=document.querySelector('#main .agb');return !!a&&/Aufgebot|Squad/.test(a.innerText)&&(!o||/verletzt|injured/i.test(a.innerText))&&a.querySelectorAll('ol.agt li').length>=10&&/Aufstellen|Set up/.test(a.innerText)&&/25/.test(a.querySelector('ul.agp').innerText)},other))errs.push(`[planung/${lang}] Aufgebot-Blatt unvollständig`);
        await snap(p,lang,'planung-aufgebot-blatt');await p.goBack();await p.waitForTimeout(500)}}
    /* Lehrgang (ganzer Tag): Tagesprogramm aus der Vorlage, Programmpunkt ergänzen, Feedback an den Spieler schreiben */
    await p.evaluate(()=>newSessionDlg(CZW.dk(new Date())));await p.click('#dlg [data-kind=lehrgang]');await p.fill('#dlg [data-f=title]','Testlehrgang');await snap(p,lang,'planung-lehrgang-neu');
    await p.click('#dlg [data-ok]');await p.waitForTimeout(900);
    if(!await p.evaluate(()=>D.ses.some(x=>x.kind==='lehrgang'&&x.title==='Testlehrgang'&&x.extra.prog.length>=10&&x.start_time==='08:00'&&!x.slot_id)))errs.push(`[planung/${lang}] Lehrgang nicht angelegt`);
    await p.evaluate(()=>{const x=D.ses.find(y=>y.kind==='lehrgang');location.hash='#s/'+x.id});await p.waitForTimeout(600);
    if(!await tryClick(p,'#pgAdd'))errs.push(`[planung/${lang}] Tagesprogramm fehlt`);
    else{await p.fill('ol.prog li:last-child [data-pg=t]','Video-Analyse');await p.press('ol.prog li:last-child [data-pg=t]','Tab');await p.selectOption('ol.prog li:last-child [data-pg=k]','theorie');await p.waitForTimeout(900);
      if(!await p.evaluate(()=>(JSON.parse(localStorage.__mockdb).t.team_sessions||[]).some(x=>x.kind==='lehrgang'&&(x.extra.prog||[]).some(b=>b.t==='Video-Analyse'&&b.k==='theorie'))))errs.push(`[planung/${lang}] Programmpunkt nicht gespeichert`)}
    await p.waitForTimeout(300);await snap(p,lang,'planung-lehrgang');
    if(await tryClick(p,'#fbBox [data-fbw=finn]')){await p.fill('#dlg [data-f=str]','Starke Pässe');await p.fill('#dlg [data-f=work]','Abschluss');await p.check('#dlg [data-f=pub]');await p.click('#dlg [data-ok]');await p.waitForTimeout(500);
      if(!await p.evaluate(()=>(JSON.parse(localStorage.__mockdb).t.session_feedback||[]).some(f=>f.kind==='coach'&&f.player_id==='finn'&&f.data.pub&&f.data.str==='Starke Pässe')))errs.push(`[planung/${lang}] Feedback an Spieler nicht gespeichert`)}
    else errs.push(`[planung/${lang}] Feedback-Tabelle im Lehrgang fehlt`);
    /* Trainings: Spieler per Häkchen; Spieler-Übersicht */
    await p.evaluate(()=>location.hash='#trainings');await p.waitForTimeout(300);await p.click('[data-tf=serien]');await p.waitForTimeout(200);await snap(p,lang,'planung-trainings');
    if(!await p.evaluate(()=>document.querySelectorAll('.mx input[type=checkbox]:checked').length>=1))errs.push(`[planung/${lang}] Trainings-Übersicht ohne Spieler`);
    await p.evaluate(()=>location.hash='#spieler');await p.waitForTimeout(300);await snap(p,lang,'planung-spieler');
    if(!await p.evaluate(()=>/Finn/.test(document.querySelector('.pt').innerText)))errs.push(`[planung/${lang}] Spieler-Übersicht fehlt`);
    await p.evaluate(()=>location.hash='#woche');await p.waitForTimeout(400);await snap(p,lang,'planung-woche');
    if(!await tryClick(p,'.day.today .ses'))errs.push(`[planung/${lang}] Training heute fehlt in der Woche`);
    else{/* Generator und Teams einteilen */
      await p.click('#gen');await p.waitForTimeout(200);await snap(p,lang,'planung-generator');await p.click('#dlg [data-ok]');await p.waitForTimeout(500);
      if(!await p.evaluate(()=>document.querySelectorAll('#blocks .blk').length>=4))errs.push(`[planung/${lang}] Generator ohne Ablauf`);
      await p.evaluate(()=>{const s=getSession(decodeURIComponent(location.hash.slice(3)));s.plan=[];saveSession(s);viewSession(skey(s))});await p.waitForTimeout(300);
      await p.click('#addFree');await p.fill('[data-bt="0"]','Einlaufen');await p.click('#addEx');await p.click('#dlg [data-pick] >> nth=0');await p.waitForTimeout(900);await snap(p,lang,'planung-training');
      if(!await p.evaluate(()=>!!document.querySelector('.pr .zd.z-o,.pr .zd.z-r')))errs.push(`[planung/${lang}] Bereitschaft des Spielers fehlt`);
      if(!await p.evaluate(()=>!!document.querySelector('#rec .rec')))errs.push(`[planung/${lang}] Belastungsempfehlung fehlt`);
      const n=await p.evaluate(()=>(JSON.parse(localStorage.__mockdb).t.team_sessions||[]).map(x=>x.plan.length).sort().join());if(!/2$/.test(n))errs.push(`[planung/${lang}] Ablauf nicht gespeichert (${n})`);
      await p.click('a[href^="#p/"]');await p.waitForTimeout(300);await snap(p,lang,'planung-praesentieren');
      if(await p.evaluate(()=>/Knie|Knee|Schlaf|Sleep/.test(document.getElementById('main').innerText)))errs.push(`[planung/${lang}] Präsentieren zeigt Gesundheitsdaten`)};
    await go(p,O+'planung/?demo=normal#woche');await p.waitForTimeout(700);await p.evaluate(()=>{const x=D.slots.find(y=>y.players.length>=8);location.hash='#s/v:'+x.id+':'+CZW.dk(CZW.addDays(wstart(new Date()),(x.weekday+6)%7))});await p.waitForTimeout(400);
    await p.click('#teamsBtn');await p.waitForTimeout(200);await p.click('#dlg [data-ok]');await p.waitForTimeout(300);await snap(p,lang,'planung-teams-einteilen');
    if(!await p.evaluate(()=>document.querySelectorAll('#main .tsplit .tgrp').length===2))errs.push(`[planung/${lang}] Teams einteilen fehlt`);
    /* Linien: Spieler antippen und auf Position setzen, System wechseln */
    await go(p,O+'planung/?demo=normal#linien');await p.waitForTimeout(700);
    await p.evaluate(()=>{const b=document.getElementById('clearL');b.closest('details').open=true});await p.click('#clearL');await p.waitForTimeout(200);await p.click('.bp b >> nth=0');await p.$eval('[data-line="0"][data-slot="C"]',e=>e.scrollIntoView({block:'center'}));await p.click('[data-line="0"][data-slot="C"] circle',{force:true});await p.waitForTimeout(200);
    await p.click('[data-sys=M]');await p.waitForTimeout(200);await snap(p,lang,'planung-linien');
    if(!await p.evaluate(()=>{const t=myTeams().find(x=>x.id===UI.team)||myTeams().sort((a,b)=>teamPlayers(b.id).length-teamPlayers(a.id).length)[0];return t.lines.system==='M'&&!!t.lines.lines[0].C}))errs.push(`[planung/${lang}] Linien: Spieler nicht gesetzt`);
    /* Linien pro Training: ändern sich die Linien, behalten vergangene Trainings die alten */
    await p.evaluate(()=>{const t=myTeams().find(x=>x.id===UI.team)||myTeams().sort((a,b)=>teamPlayers(b.id).length-teamPlayers(a.id).length)[0];t.lines.upd=Date.now()-10*864e5});
    await p.click('[data-sys="2-2-1"]');await p.waitForTimeout(300);
    if(!await p.evaluate(()=>D.ses.some(x=>x.extra&&x.extra.lines&&x.extra.lines.system==='M'&&x.date<CZW.dk(new Date()))))errs.push(`[planung/${lang}] Linien vergangener Trainings nicht festgehalten`);
    if(!await p.evaluate(()=>!!document.getElementById('lastL')))errs.push(`[planung/${lang}] «Linien vom letzten Training übernehmen» fehlt`);
    /* erwartet: das System des letzten vorbeigegangenen Trainings mit Linien (je nach Uhrzeit nicht immer «M») */
    const lastSys=await p.evaluate(()=>{const t=myTeams().find(x=>x.id===UI.team)||myTeams().sort((a,b)=>teamPlayers(b.id).length-teamPlayers(a.id).length)[0];const ls=lastLinesSession(t);return ls?ls.extra.lines.system:'M'});
    await p.click('#lastL');await p.waitForTimeout(300);
    if(!await p.evaluate(sys=>!document.getElementById('lastL')&&!!document.querySelector(`[data-sys="${sys}"][aria-pressed=true]`),lastSys))errs.push(`[planung/${lang}] Linien vom letzten Training nicht übernommen`);
    /* Training: wer fehlt, ist grau und lässt sich ersetzen */
    await p.click('#autoL');await p.waitForTimeout(300);
    const sk=await p.evaluate(()=>{const t=myTeams().find(x=>x.id===UI.team)||myTeams().sort((a,b)=>teamPlayers(b.id).length-teamPlayers(a.id).length)[0];
      let x=null;for(let i=1;i<14&&!x;i++)x=sessionsOn(CZW.addDays(new Date(),i),t.id).find(y=>y.team_id===t.id&&y.kind!=='spiel');
      const miss=t.lines.lines[0].C;x.players=x.players.filter(id=>id!==miss);saveSession(x);location.hash='#s/'+skey(x);return miss});
    await p.waitForTimeout(500);
    if(!await p.evaluate(()=>!!document.querySelector('details.ldet [data-line="0"][data-slot="C"].absent')))errs.push(`[planung/${lang}] Fehlender Spieler in den Linien nicht ausgegraut`);
    await p.$eval('details.ldet [data-line="0"][data-slot="C"]',e=>e.scrollIntoView({block:'center'}));await p.click('details.ldet [data-line="0"][data-slot="C"] circle',{force:true});await p.waitForTimeout(300);
    await snap(p,lang,'planung-ersetzen');await p.click('#dlg [data-pick] >> nth=0');await p.waitForTimeout(400);
    if(!await p.evaluate(m=>{const s=getSession(location.hash.slice(3));return !!(s&&s.extra&&s.extra.lines&&s.extra.lines.lines[0].C&&s.extra.lines.lines[0].C!==m)},sk))errs.push(`[planung/${lang}] Ersetzen in den Linien hat nicht geklappt`);
    /* Linien: 2 Teams nebeneinander, Bank grün/grau, eigene Formation, Special Teams */
    await p.evaluate(()=>location.hash='#linien');await p.waitForTimeout(400);await p.evaluate(()=>{const b=document.getElementById('clearL');b.closest('details').open=true});await p.click('#clearL');await p.waitForTimeout(200);
    if(!await p.evaluate(()=>document.querySelectorAll('.bp.free').length>0&&!document.querySelector('.bp.used')))errs.push(`[planung/${lang}] Bank: freie Spieler nicht grün`);
    await p.click('[data-nt="1"]');await p.waitForTimeout(200);await p.click('#autoL');await p.waitForTimeout(300);
    if(!await p.evaluate(()=>document.querySelectorAll('.lteams .lteam').length===2&&!!document.querySelector('.bp.used')))errs.push(`[planung/${lang}] Zwei Teams nebeneinander fehlen`);
    
    await p.$eval('[data-line="0"][data-slot="C"]',e=>e.scrollIntoView({block:'center'}));
    {const bb=await (await p.$('[data-line="0"][data-slot="C"] circle')).boundingBox();await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await p.mouse.down();await p.mouse.move(bb.x+bb.width/2+20,bb.y+bb.height/2-30,{steps:4});await p.mouse.up();await p.waitForTimeout(300)}
    if(!await p.evaluate(()=>{const t=myTeams().find(x=>x.id===UI.team)||myTeams().sort((a,b)=>teamPlayers(b.id).length-teamPlayers(a.id).length)[0];const c=(t.lines.custom||[]).find(x=>x[0]==='C');return t.lines.system==='custom'&&c&&c[3]<190}))errs.push(`[planung/${lang}] Eigene Formation: Position nicht verschoben`);
    await p.evaluate(()=>location.hash='#special');await p.waitForTimeout(300);
    await p.click('.bp b >> nth=0');await p.$eval('[data-st="pp"][data-u="0"][data-slot="P1"]',e=>e.scrollIntoView({block:'center'}));await p.click('[data-st="pp"][data-u="0"][data-slot="P1"] circle',{force:true});await p.waitForTimeout(200);
    await p.click('.bp b >> nth=1');await p.click('[data-st="pp"][data-ext="0"]');await p.waitForTimeout(200);await snap(p,lang,'planung-special');
    if(!await p.evaluate(()=>{const t=myTeams().find(x=>x.id===UI.team)||myTeams().sort((a,b)=>teamPlayers(b.id).length-teamPlayers(a.id).length)[0];const u=t.lines.st.pp.u[0];return !!u.sl.P1&&!!(u.ext||[])[0]}))errs.push(`[planung/${lang}] Powerplay: Spieler nicht gesetzt`);
    if(!await p.evaluate(()=>{const c=[...document.querySelectorAll('.stgrid > .lcard')].map(x=>x.className.match(/st-(\w+)/)[1]).join();return c==='pp,bp,bp,six'}))errs.push(`[planung/${lang}] Special Teams nicht in der Reihenfolge Powerplay, Boxplay 1, Boxplay 2, 6:5`);
    /* Penaltyschützen (Rangliste 1–5) und Penaltys in der Einheit mit Statistik; PDF-Knopf */
    await p.evaluate(()=>location.hash='#penalty');await p.waitForTimeout(300);
    await p.click('.bp b >> nth=2');await p.click('[data-pen="0"]');await p.waitForTimeout(200);
    const pt=await p.evaluate(()=>{const t=myTeams().find(x=>x.id===UI.team)||myTeams().sort((a,b)=>teamPlayers(b.id).length-teamPlayers(a.id).length)[0];return t.lines.pen[0]});
    if(!pt)errs.push(`[planung/${lang}] Penaltyschütze nicht gesetzt`);if(!await p.evaluate(()=>{location.hash='#linien';return new Promise(r=>setTimeout(()=>r(!!document.getElementById('pdfL')),300))}))errs.push(`[planung/${lang}] PDF-Knopf fehlt`);
    await p.evaluate(()=>{const t=myTeams().find(x=>x.id===UI.team)||myTeams().sort((a,b)=>teamPlayers(b.id).length-teamPlayers(a.id).length)[0];let x=D.ses.find(y=>y.team_id===t.id&&y.kind==='spiel');for(let i=0;i<8&&!x;i++)x=sessionsOn(CZW.addDays(new Date(),i),t.id)[0];location.hash='#s/'+skey(x)});await p.waitForTimeout(500);
    await p.evaluate(()=>{const d=document.querySelector('details.penrec');if(d)d.open=true});
    if(await tryClick(p,`[data-penok="${pt}"]`)){await p.waitForTimeout(300);await snap(p,lang,'planung-penaltys');
      if(!await p.evaluate(id=>D.ses.some(x=>x.extra&&(x.extra.pens||[]).some(a=>a.p===id&&a.ok)),pt))errs.push(`[planung/${lang}] Penalty nicht gespeichert`)}
    else errs.push(`[planung/${lang}] Penalty-Knöpfe in der Einheit fehlen`);
    /* Training öffnen: Wiederholung direkt einstellen und speichern */
    {const sid=await p.evaluate(()=>{let x=null;for(let i=0;i<8&&!x;i++)x=sessionsOn(CZW.addDays(new Date(),i)).find(y=>y.slot_id);location.hash='#s/'+skey(x);return x.slot_id});await p.waitForTimeout(500);
      if(!await p.evaluate(()=>!!document.querySelector('#repBox [data-f=rep]')))errs.push(`[planung/${lang}] Wiederholung im Training fehlt`);
      else{await p.selectOption('#repBox [data-f=rep]','w2');await p.click('#repSave');await p.waitForTimeout(500);
        if(!await p.evaluate(id=>(D.slots.find(x=>x.id===id)||{}).repeat==='w2',sid))errs.push(`[planung/${lang}] Wiederholung im Training nicht gespeichert`)}}
    /* Spiele einer Mannschaft von swissunihockey.ch übernehmen (Abruf simuliert) und Saison-Zeitstrahl */
    {const r=await p.evaluate(async()=>{const t=myTeams()[0];const k=CZW.dk(CZW.addDays(new Date(),3));let g=[{id:'g1',d:k,s:'19:00',place:'Halle Davos',home:'Davos',away:'Chur',opp:'Chur',team:'U16'}];
        CZW.suTeamGames=async()=>g;await setTeamSu(t,{id:1,name:'U16',club:'Davos'});await importGames(t,true);g=[Object.assign({},g[0],{s:'20:00'})];await importGames(t,true);
        const L=D.ses.filter(x=>x.extra&&x.extra.su==='g1');return [L.length,L[0]&&L[0].kind,L[0]&&L[0].start_time].join()});
      if(r!=='1,spiel,20:00')errs.push(`[planung/${lang}] Spiele von swissunihockey.ch nicht übernommen (${r})`)}
    /* Resultate aus der Spielliste lesen (Spalte «Resultat») */
    {const r=await p.evaluate(()=>{const j={data:{headers:[{text:'Datum'},{text:'Ort'},{text:'Heim'},{text:'Gast'},{text:'Resultat'}],regions:[{rows:[{link:{ids:[77]},cells:[{text:['12.12.2026','19:00']},{text:'Davos'},{text:'UHC Davos U16'},{text:'Chur'},{text:'5:3',link:{ids:[2026,2,11,4]}}]}]}]}};
      const g=CZW.suParseGames(j,{name:'U16',club:'UHC Davos'})[0];return g?[g.res,g.gf,g.ga,g.lg&&g.lg.group].join():''});
      if(r!=='5:3,5,3,4')errs.push(`[planung/${lang}] Resultat nicht gelesen (${r})`)}
    /* Abmeldungen beim Coach: im Training und Präsenz in der Spielerliste */
    {const ok=await p.evaluate(()=>{let x=null;for(let i=0;i<8&&!x;i++)x=sessionsOn(CZW.addDays(new Date(),i),"t1")[0];location.hash='#s/'+skey(x);return !!x});await p.waitForTimeout(500);
      if(ok&&!await p.evaluate(()=>!!document.querySelector('.absl')&&!!document.querySelector('.pr.abs')))errs.push(`[planung/${lang}] Abmeldungen im Training fehlen`)}
    await p.evaluate(()=>location.hash='#spieler');await p.waitForTimeout(400);
    if(!await p.evaluate(()=>[...document.querySelectorAll('.pt thead th')].some(t=>/Präsenz|Attendance/.test(t.textContent))&&/%/.test(document.querySelector('.pt tbody').innerText)))errs.push(`[planung/${lang}] Präsenz in der Spielerliste fehlt`);
    /* Teams: zugeklappt, Teamname öffnet «Team bearbeiten», Verein gruppiert */
    await p.evaluate(()=>location.hash='#teams');await p.waitForTimeout(400);
    if(await p.evaluate(()=>!!document.querySelector('details.team[open]')))errs.push(`[planung/${lang}] Teams nicht zugeklappt`);
    await p.click('details.team .tnm >> nth=0');await p.waitForTimeout(200);
    if(!await p.evaluate(()=>!!document.querySelector('#dlg [data-f=club]')))errs.push(`[planung/${lang}] Team bearbeiten fehlt`);
    else{await p.fill('#dlg [data-f=club]','UHC Davos');await p.click('#dlg [data-ok]');await p.waitForTimeout(300);
      if(!await p.evaluate(()=>!!document.querySelector('details.club[data-club="UHC Davos"]')))errs.push(`[planung/${lang}] Verein-Gruppe fehlt`);
      /* «+» neben der Gruppe: neues Team gleich in dieser Gruppe (z. B. Verband) */
      else if(await tryClick(p,'details.club[data-club="UHC Davos"] .grpadd')){
        if(!await p.evaluate(()=>document.querySelector('#dlg [data-f=club]').value==='UHC Davos'))errs.push(`[planung/${lang}] Gruppe beim neuen Team nicht vorausgefüllt`);
        await p.fill('#dlg [data-f=name]','U16 Davos');await p.click('#dlg [data-ok]');await p.waitForTimeout(600);await snap(p,lang,'planung-gruppe-plus');
        if(!await p.evaluate(()=>[...document.querySelectorAll('details.club[data-club="UHC Davos"] details.team')].length===2))errs.push(`[planung/${lang}] Neues Team nicht in der Gruppe`)}
      else errs.push(`[planung/${lang}] «+» neben der Gruppe fehlt`)}
    /* «+ Gruppe»: neue Gruppe (z. B. Verband) mit einem bestehenden und einem neuen Team; «Verein» ist keine Art mehr */
    if(await tryClick(p,'[data-act=new-group]')){
      if(await p.evaluate(()=>!!document.querySelector('#dlg [data-f=kind] option[value=verein]')))errs.push(`[planung/${lang}] «Verein» noch als Art wählbar`);
      await p.fill('#dlg [data-f=gname]','UVSGA');await p.check('#dlg label.chk:has-text("U16 Davos") input');await p.fill('#dlg [data-f=tname]','U18 Auswahl');await snap(p,lang,'planung-neue-gruppe');
      await p.click('#dlg [data-ok]');await p.waitForTimeout(700);
      if(!await p.evaluate(()=>document.querySelectorAll('details.club[data-club="UVSGA"] details.team').length===2))errs.push(`[planung/${lang}] Neue Gruppe nicht angelegt`)}
    else errs.push(`[planung/${lang}] «+ Gruppe» fehlt`);
    /* Team direkt im Dialog «Team bearbeiten» löschen */
    {const n0=await p.evaluate(()=>D.teams.length);
      await p.click('details.club[data-club="UVSGA"] details.team:has-text("U18 Auswahl") .tnm');await p.waitForTimeout(200);
      if(!await tryClick(p,'#dlg [data-del]'))errs.push(`[planung/${lang}] «Team löschen» fehlt im Dialog`);
      else{await p.waitForTimeout(500);if(!await p.evaluate(n=>D.teams.length===n-1&&!D.teams.some(t=>t.name==='U18 Auswahl'),n0))errs.push(`[planung/${lang}] Team nicht gelöscht`)}}
    await p.evaluate(()=>location.hash='#woche');await p.waitForTimeout(400);await snap(p,lang,'planung-saison');
    if(!await p.evaluate(()=>document.querySelectorAll('.tl .tlw').length>30&&!!document.querySelector('.tl .tlw.now')&&!!document.querySelector('.tl .tld.d-g')))errs.push(`[planung/${lang}] Saison-Zeitstrahl fehlt`);
    /* Zeitstrahl: Datum in jedem Feld, Wochentage links, KW oben, Symbole für Spiel / Training */
    if(!await p.evaluate(()=>document.querySelectorAll('.tl .tlhead .tldn').length===7&&!!document.querySelector('.tl .tlw .tlkw')&&!!document.querySelector('.tl .tld .tln')&&!!document.querySelector('.tl .tld.d-g .tli.cup')&&!!document.querySelector('.tl .tld .tli.ball')))errs.push(`[planung/${lang}] Zeitstrahl: Datum, Wochentage oder Symbole fehlen`);
    /* Simulation: erfundene Daten, Empfehlungen für alle Szenarien */
    for(const sc of ['normal','spiel','muede','spike']){await go(p,O+'planung/?demo='+sc+'#woche');await p.waitForTimeout(700);
      if(!await p.evaluate(()=>!!document.querySelector('.demo-ban')&&document.querySelectorAll('.ses').length>=5))errs.push(`[planung/${lang}] Simulation ${sc} leer`)}
    await snap(p,lang,'planung-simulation');
    /* Spieler sieht das Teamtraining im Plan unter «Heute» */
    await p.evaluate(()=>{localStorage.setItem('cz-training-auth',JSON.stringify({user:{id:'finn',email:'f@x.ch'}}));localStorage.removeItem('cz-coach')});
    await go(p,O);await p.waitForTimeout(1500);await snap(p,lang,'plan-team');
    if(!await p.evaluate(()=>/Montagstraining|Monday training/.test((document.getElementById('hTeam')||{}).innerText||'')))errs.push(`[plan/${lang}] Teamtraining fehlt unter «Heute»`);
    /* Spieler: vom Training abmelden (mit Grund) und eigenes Training eintragen */
    if(await tryClick(p,'#hTeam [data-czw=abs]')){await p.waitForTimeout(200);await p.click('.czw-modal [data-choice=reason] button >> nth=1').catch(()=>{});await p.click('[data-choice=reason] button >> nth=1').catch(()=>{});
      await p.fill('[data-f=note]','Prüfung');await snap(p,lang,'plan-abmelden');await p.click('.czw-primary[data-ok]');await p.waitForTimeout(800);
      if(!await p.evaluate(()=>(JSON.parse(localStorage.__mockdb).t.absences||[]).some(a=>a.player_id==='finn'&&a.reason)))errs.push(`[plan/${lang}] Abmeldung nicht gespeichert`);
      if(!await p.evaluate(()=>/abgemeldet|unregistered/.test(document.getElementById('hTeam').innerText)))errs.push(`[plan/${lang}] Abmeldung nicht angezeigt`)}
    else errs.push(`[plan/${lang}] «Abmelden» fehlt beim Teamtraining`);
    if(await tryClick(p,'#hTeam [data-czw=own-new]')){await p.waitForTimeout(200);await p.fill('[data-f=title]','Vereinstraining');await p.fill('[data-f=team]','UHC Test');await p.click('.czw-primary[data-ok]');await p.waitForTimeout(800);
      if(!await p.evaluate(()=>(JSON.parse(localStorage.__mockdb).t.player_trainings||[]).some(x=>x.title==='Vereinstraining')))errs.push(`[plan/${lang}] Eigenes Training nicht gespeichert`);
      if(!await p.evaluate(()=>/Vereinstraining/.test(document.getElementById('hTeam').innerText)))errs.push(`[plan/${lang}] Eigenes Training nicht angezeigt`)}
    else errs.push(`[plan/${lang}] «+ Eigenes Training» fehlt`);
    if(await p.evaluate(()=>!document.querySelector('.appnav [data-coach]').hidden))errs.push(`[plan/${lang}] Spieler sieht «Planung» in der Navigation`);
    /* Spiel morgen: Spieler sieht den Matchday-Plan */
    if(!await p.$('#hTeam li:has-text("Testspiel Matchday") .czw-tag.call-auf'))errs.push(`[plan/${lang}] Aufgebot-Status fehlt beim Spieler`);
    if(!await tryClick(p,'#hTeam li:has-text("Testspiel Matchday") [data-czw=camp-prog]'))errs.push(`[plan/${lang}] Matchday-Plan fehlt beim Spieler`);
    else{await p.waitForTimeout(200);if(!await p.evaluate(()=>/Bahnhof Jona/.test(document.querySelector('.czw-modal').innerText)&&document.querySelectorAll('.czw-modal .czw-prog li').length>=10))errs.push(`[plan/${lang}] Matchday-Plan unvollständig`);
      await snap(p,lang,'plan-matchday');await tryClick(p,'.czw-modal [data-czw-close]')}
    /* Lehrgang: Spieler füllt Vorher-Check und Feedback danach aus und liest das Feedback des Coaches in Stats */
    if(await tryClick(p,'#hTeam [data-czw=camp-pre]')){/* Gesundheitsdaten: zuerst die Einwilligung (unter 18 mit Eltern) */
      if(await p.$('.czw-modal [data-choice=minor]')){await p.click('.czw-modal [data-choice=minor] [data-v=ja]');await p.fill('.czw-modal [data-f=parent]','Anna Kessler');await p.check('.czw-modal [data-f=pok]');await p.click('.czw-modal [data-ok]');await p.waitForTimeout(400)}
      for(const [k,v] of [['feel','4'],['energy','4'],['sleep','3'],['moti','5'],['pain','nein']])await p.click(`.czw-modal [data-choice=${k}] [data-v="${v}"]`);
      await snap(p,lang,'plan-lehrgang-vorher');await p.click('.czw-modal [data-ok]');await p.waitForTimeout(900);
      if(!await p.evaluate(()=>(JSON.parse(localStorage.__mockdb).t.session_feedback||[]).some(f=>f.kind==='pre'&&f.player_id==='finn'&&f.data.feel==='4')))errs.push(`[plan/${lang}] Vorher-Check nicht gespeichert`)}
    else errs.push(`[plan/${lang}] Vorher-Check zum Lehrgang fehlt`);
    if(await tryClick(p,'#hTeam [data-czw=camp-post]')){await p.click('.czw-modal [data-choice=self] [data-v="4"]');for(const k of ['infra','essen','trainer','total'])await p.click(`.czw-modal [data-choice=r_${k}] [data-v="5"]`);
      await p.fill('.czw-modal [data-f=str]','Tempo');await snap(p,lang,'plan-lehrgang-nachher');await p.click('.czw-modal [data-ok]');await p.waitForTimeout(900);
      if(!await p.evaluate(()=>(JSON.parse(localStorage.__mockdb).t.session_feedback||[]).some(f=>f.kind==='post'&&f.data.rate.total===5&&f.data.str==='Tempo')))errs.push(`[plan/${lang}] Feedback nach dem Lehrgang nicht gespeichert`)}
    else errs.push(`[plan/${lang}] Feedback nach dem Lehrgang fehlt`);
    if(!await tryClick(p,'#hTeam [data-czw=camp-fb]'))errs.push(`[plan/${lang}] Feedback vom Coach fehlt im Plan`);else{await snap(p,lang,'plan-lehrgang-coachfb');await tryClick(p,'.czw-modal [data-czw-close]')}
    await go(p,O+'stats/');await p.waitForTimeout(900);
    if(!await p.evaluate(()=>/Starke Pässe/.test((document.getElementById('feedbacks')||{}).innerText||'')))errs.push(`[stats/${lang}] Feedbacks vom Coach fehlen`);else await snap(p,lang,'stats-feedbacks');
    await go(p,O);await p.waitForTimeout(1200);
    /* Mannschaften wählen → Spiel von swissunihockey.ch erscheint unter «Als Nächstes» */
    await p.click('#hTeam [data-czw=su]');await p.waitForTimeout(500);await p.fill('.czw-modal [data-su=q]','Davos');await p.click('.czw-modal [data-club="411"]');await p.waitForTimeout(400);
    await p.click('.czw-modal [data-team="4321"]');await snap(p,lang,'plan-mannschaften');await p.click('.czw-modal [data-su=save]');await p.waitForTimeout(1200);await snap(p,lang,'plan-spiel');
    if(!await p.evaluate(()=>/Chur Unihockey/.test(document.getElementById('hTeam').innerText)))errs.push(`[plan/${lang}] Spiel von swissunihockey.ch fehlt`)}catch(e){errs.push(`[start/${lang}] Login-Ablauf: ${e.message.split('\n').slice(0,3).join(' | ')}`)}
  await c.close()}
await b.close();
if(errs.length){console.error('FEHLER:\n'+errs.join('\n'));process.exit(1)}console.log(`OK – ${step} Schritte ohne Fehler`)})();
