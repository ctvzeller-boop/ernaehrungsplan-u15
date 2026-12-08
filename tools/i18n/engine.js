/* CZ i18n – Deutsch (Original) / English.
   Die Apps sind auf Deutsch geschrieben; diese Datei übersetzt zur Laufzeit alles Angezeigte ins Englische,
   wenn oben «EN» gewählt ist. Die Wahl gilt für Start, Plan und Workout (localStorage «cz-lang»). */
(function(){
"use strict";
var K="cz-lang",lang="de";try{if(localStorage.getItem(K)==="en")lang="en"}catch(e){}
window.CZ_LANG=lang;document.documentElement.lang=lang;
var D=__DICT__,TP=__TPL__;
function norm(s){return String(s).replace(/\s+/g," ").trim()}
var DN=Object.create(null);for(var k in D)DN[norm(k)]=D[k];
function rx(s){return s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}
var PAT=TP.map(function(p){var de=norm(p[0]),parts=de.split(/\{\d\}/),idx=(de.match(/\{\d\}/g)||[]).map(function(x){return +x[1]});
  var key=parts.reduce(function(a,b){return b.length>a.length?b:a},"");
  return {re:new RegExp("^"+parts.map(rx).join("([\\s\\S]*?)")+"$"),idx:idx,en:p[1],key:key,len:parts.join("").length}}).sort(function(a,b){return b.len-a.len});
var GER=/[äöüÄÖÜß]|\b(mit|und|der|die|das|für|ohne|vom|zum|auf|im|am)\b/;
function cap(x,up){return x?(up?x[0].toUpperCase():x[0].toLowerCase())+x.slice(1):x}
/* core() mit Zwischenspeicher und Zeitlimit: lange Texte, die (noch) nicht im Wörterbuch stehen,
   dürfen die Seite nicht blockieren (Zusammensetzen aus Teilsätzen wächst sonst sehr schnell an) */
var MEMO=new Map(),DL=Infinity;
function core(t){var key=depth+"|"+t;if(MEMO.has(key))return MEMO.get(key);if(performance.now()>DL)return null;
  var r=core0(t);if(performance.now()<=DL&&MEMO.size<60000)MEMO.set(key,r);return r}
function core0(t){if(!t)return null;if(t in DN)return DN[t];
  /* gleicher Text mit anderem Anfangsbuchstaben (z. B. im Tooltip gross geschrieben) */
  var t2=cap(t,!/^[A-ZÄÖÜ]/.test(t));if(t2!==t&&t2 in DN&&DN[t2])return cap(DN[t2],/^[A-ZÄÖÜ]/.test(t));
  /* mit/ohne Punkt am Ende */
  var dot=/\.$/.test(t),t3=dot?t.slice(0,-1):t+".";if(t3 in DN&&DN[t3]){var v3=DN[t3];return dot?v3.replace(/\.?$/,"."):v3.replace(/\.$/,"")}
  if(dot){var t4=cap(t3,!/^[A-ZÄÖÜ]/.test(t3));if(t4 in DN&&DN[t4])return cap(DN[t4],/^[A-ZÄÖÜ]/.test(t))+"."}
  for(var i=0;i<PAT.length;i++){var p=PAT[i];if(p.key&&t.indexOf(p.key)<0)continue;var m=p.re.exec(t);if(m){var caps=[];for(var j=0;j<p.idx.length;j++)caps[p.idx[j]]=m[j+1];
    return p.en.replace(/\{(\d)(:s)?\}/g,function(_,n,s){var v=caps[+n]||"";if(s)return v?"s":"";var c=core(norm(v));return c==null?v:c})}}
  /* Übungsnamen «English (Deutsch)» → nur der englische Teil */
  var ex=/^(.+?) \(([^()]+)\)$/.exec(t);if(ex&&GER.test(ex[2])&&!/[äöüÄÖÜß]/.test(ex[1]))return ex[1];
  return compose(t)}
/* Zusammengesetzte Texte: in bekannte Teile zerlegen (Zahl am Rand, Wochentag am Ende, Trenner, Sätze) */
var WD={Montag:"Monday",Dienstag:"Tuesday",Mittwoch:"Wednesday",Donnerstag:"Thursday",Freitag:"Friday",Samstag:"Saturday",Sonntag:"Sunday",Mo:"Mon",Di:"Tue",Mi:"Wed",Do:"Thu",Fr:"Fri",Sa:"Sat",So:"Sun"};
var SEPS=[" · "," | "," – ",": ",", "," oder "," und "," + "," / "];
var SEPEN={" oder ":" or "," und ":" and "};
var depth=0;
function okPiece(p,r){return r!=null||!GER.test(p)}
function sentences(t){var sent=t.split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ«0-9•])/);if(sent.length<2)return null;var o=[],any=false,i=0;
  while(i<sent.length){var hit=null,len=1;for(var j=sent.length;j>i;j--){if(i===0&&j===sent.length)continue;var q=core(sent.slice(i,j).join(" "));if(q!=null){hit=q;len=j-i;break}}
    if(hit!=null)any=true;else if(GER.test(sent[i]))return null;o.push(hit!=null?hit:sent[i]);i+=len}
  return any?o.join(" "):null}
function compose(t){if(depth>6)return null;depth++;try{var m,r;
  if((r=sentences(t))!=null)return r;
  if((m=/^(.*\S)\s+([\d.,:–×x%\/ -]+(?:\s?(?:kg|g|l|h|s|km|m|Min\.?|min))?)$/.exec(t))&&/[A-Za-zÄÖÜäöü]/.test(m[1])&&(r=core(m[1]))!=null)return r+" "+m[2];
  if((m=/^([\d.,:–×x%\/ -]*\d[\d.,:–×x%\/ -]*?(?:\s?(?:kg|g|l|h|s|km|m))?)\s+(.*[A-Za-zÄÖÜäöü].*)$/.exec(t))&&(r=core(m[2]))!=null)return m[1]+" "+r;
  if((m=/^(.*\S)\s+(\S+)$/.exec(t))&&WD[m[2]]&&(r=core(m[1]))!=null)return r+" "+WD[m[2]];
  for(var i=0;i<SEPS.length;i++){var sp=SEPS[i];if(t.indexOf(sp)<0)continue;var parts=sp===": "?[t.slice(0,t.indexOf(sp)),t.slice(t.indexOf(sp)+2)]:t.split(sp);
    var out=[],any=false,ok=true;for(var j=0;j<parts.length;j++){var p=parts[j],q=p.trim()?core(norm(p)):null;if(q!=null)any=true;if(!okPiece(p,q)){ok=false;break}out.push(q!=null?q:p)}
    if(ok&&any)return out.join(SEPEN[sp]||sp)}
  return null}finally{depth--}}
/* Ergebnisse merken: derselbe Text kommt oft vor (Listen, Neuzeichnen), so bleibt die Seite auf Englisch schnell */
var CACHE=new Map(),OUT=new Set();
function tr(s){if(lang!=="en"||typeof s!=="string")return s;var t=norm(s);if(!t||!/[A-Za-zÄÖÜäöü]/.test(t))return s;var r;
  if(OUT.has(t))return s;/* schon übersetzter Text (z. B. nach dem eigenen Ersetzen erneut gemeldet) */
  if(CACHE.has(t))r=CACHE.get(t);else{DL=performance.now()+60;r=core(t);DL=Infinity;if(CACHE.size<30000)CACHE.set(t,r)}if(r==null)return s;
  var nr=norm(r);if(nr!==t&&!(nr in DN)&&OUT.size<30000)OUT.add(nr);
  return s.match(/^\s*/)[0]+r+s.match(/\s*$/)[0]}
window.czT=tr;
/* ---------- Umschalter DE | EN in der App-Navigation ---------- */
var css=".appnav>div{display:flex!important}.appnav>div>a{flex:1 1 0;min-width:0}.appnav .langsw{flex:none}.langsw{display:flex;gap:2px;align-items:center;border:0;background:transparent;color:inherit;font:700 .76rem/1 system-ui,-apple-system,sans-serif;padding:0 2px 0 4px;cursor:pointer;min-height:32px}.langsw span{padding:6px 6px;border-radius:7px;opacity:.5}.langsw span.on{opacity:1;background:var(--ink,#14232C);color:var(--surface,#fff)}";
var st=document.createElement("style");st.textContent=css;(document.head||document.documentElement).appendChild(st);
function addToggle(){var nav=document.querySelector(".appnav>div");if(!nav||nav.querySelector(".langsw"))return;var b=document.createElement("button");b.type="button";b.className="langsw";b.setAttribute("data-noi18n","");
  b.innerHTML='<span'+(lang==="de"?' class="on"':'')+'>DE</span><span'+(lang==="en"?' class="on"':'')+'>EN</span>';
  b.setAttribute("aria-label",lang==="en"?"Language: English – switch to German":"Sprache: Deutsch – auf Englisch umstellen");b.title=lang==="en"?"Deutsch":"English";
  b.addEventListener("click",function(){try{localStorage.setItem(K,lang==="en"?"de":"en")}catch(e){}location.reload()});nav.appendChild(b)}
if(document.readyState!=="loading")addToggle();else document.addEventListener("DOMContentLoaded",addToggle);
if(lang!=="en")return;
/* ---------- Übersetzen: beim Laden und bei jeder Änderung der Seite ---------- */
var SKIP={SCRIPT:1,STYLE:1,NOSCRIPT:1},NOTXT={SCRIPT:1,STYLE:1,NOSCRIPT:1,TEXTAREA:1},AT=["placeholder","aria-label","title","alt"];
function off(el){return el.closest&&el.closest("[data-noi18n]")}
function doText(n){var p=n.parentNode;if(!p||NOTXT[p.nodeName]||off(p))return;var v=n.nodeValue,t=tr(v);if(t!==v)n.nodeValue=t}
function doEl(el){if(SKIP[el.nodeName]||off(el))return;for(var i=0;i<AT.length;i++){var v=el.getAttribute(AT[i]);if(v){var t=tr(v);if(t!==v)el.setAttribute(AT[i],t)}}
  if(el.nodeName==="INPUT"&&(el.type==="button"||el.type==="submit")&&el.value){var t2=tr(el.value);if(t2!==el.value)el.value=t2}}
function walk(root){if(root.nodeType===3){doText(root);return}if(root.nodeType!==1)return;doEl(root);var w=document.createTreeWalker(root,5),n;while((n=w.nextNode())){if(n.nodeType===3)doText(n);else doEl(n)}}
new MutationObserver(function(recs){for(var i=0;i<recs.length;i++){var r=recs[i];if(r.type==="characterData")doText(r.target);else if(r.type==="attributes")doEl(r.target);else for(var j=0;j<r.addedNodes.length;j++)walk(r.addedNodes[j])}})
  .observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:AT});
function all(){if(document.body)walk(document.body);document.title=tr(document.title)}
if(document.readyState!=="loading")all();else document.addEventListener("DOMContentLoaded",all);
["alert","confirm","prompt"].forEach(function(f){var o=window[f];if(!o)return;window[f]=function(m){var a=[].slice.call(arguments);a[0]=String(m==null?"":m).split("\n").map(tr).join("\n");return o.apply(window,a)}});
/* PDF-Export (jsPDF): Texte und Tabellen ebenfalls übersetzen */
function patchPdf(){var J=window.jspdf&&window.jspdf.jsPDF;if(!J||J.__cz)return;J.__cz=1;var A=J.API,T=A.text;
  A.text=function(txt){var a=[].slice.call(arguments);a[0]=Array.isArray(txt)?txt.map(function(x){return typeof x==="string"?tr(x):x}):typeof txt==="string"?txt.split("\n").map(tr).join("\n"):txt;return T.apply(this,a)};
  var AT2=A.autoTable;if(AT2)A.autoTable=function(o){var c=function(v){return typeof v==="string"?tr(v):v&&typeof v==="object"&&typeof v.content==="string"?Object.assign({},v,{content:tr(v.content)}):v};
    if(o&&typeof o==="object"){o=Object.assign({},o);["head","body","foot"].forEach(function(k){if(Array.isArray(o[k]))o[k]=o[k].map(function(r){return Array.isArray(r)?r.map(c):r})})}
    var a=[].slice.call(arguments);a[0]=o;return AT2.apply(this,a)}}
window.addEventListener("load",patchPdf);setTimeout(patchPdf,3000);
})();
