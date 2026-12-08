/* Muskel-Heatmap (gemeinsam für Workout und Stats).
   Braucht von der einbindenden Seite: esc(), exById(id), isSimpleId(id), isCardioId(id) und MUS/EXBY aus training/exercises.js.
   Muskeln einer Übung: Text in MUS («Gesäss (Gluteus maximus), Hamstrings …») → MRULES ordnet ihn den Körperflächen zu. */
const MNAME={chest:"Brust",frontdelt:"Schulter vorne",sidedelt:"Schulter seitlich",reardelt:"Schulter hinten",traps:"Trapez / Nacken",upperback:"Oberer Rücken",lats:"Latissimus",lowerback:"Unterer Rücken",
 biceps:"Bizeps",triceps:"Trizeps",forearms:"Unterarme",abs:"Gerader Bauch",obliques:"Seitlicher Bauch",hipflex:"Hüftbeuger",glutes:"Gesäss",abductors:"Seitliches Gesäss",adductors:"Adduktoren",
 quads:"Quadrizeps",hamstrings:"Beinbeuger (Hamstrings)",calves:"Waden",tibialis:"Schienbein"};
/* Muskel-Text einer Übung (z.B. «Gesäss, Hamstrings, Rumpf») -> {muskel: Anteil} */
const MRULES=[
 [/achilles/i,{calves:.5}],[/schienbein|tibialis/i,{tibialis:1}],[/seitliches gesäss|abduktor/i,{abductors:1}],[/gesäss|po\b/i,{glutes:1}],
 [/hamstring|beinbeuger|oberschenkel-rückseite/i,{hamstrings:1}],[/quadrizeps/i,{quads:1}],[/adduktor/i,{adductors:1}],[/wade/i,{calves:1}],[/hüftbeuger/i,{hipflex:1}],
 [/gerade und schräge/i,{abs:1,obliques:1}],[/schräge|seitlicher rumpf/i,{obliques:1}],[/bauch/i,{abs:1}],[/rumpf/i,{abs:1,obliques:.8,lowerback:.6}],
 [/unterer rücken/i,{lowerback:1}],[/unterer trapez|schulterblatt|oberer rücken/i,{upperback:1,traps:.4}],[/trapez|nacken/i,{traps:1}],[/latissimus/i,{lats:1}],[/rücken/i,{lats:.7,upperback:.7,lowerback:.4}],
 [/brust/i,{chest:1}],[/vordere und seitliche schulter/i,{frontdelt:1,sidedelt:1}],[/vordere schulter/i,{frontdelt:1}],[/seitliche schulter/i,{sidedelt:1}],[/hintere schulter/i,{reardelt:1}],
 [/rotatorenmanschette/i,{reardelt:.6,upperback:.3}],[/schulter/i,{frontdelt:1,sidedelt:.85,reardelt:.55}],
 [/trizeps/i,{triceps:1}],[/bizeps/i,{biceps:1}],[/unterarm|griff|handgelenk/i,{forearms:1}],[/\barme\b/i,{biceps:.7,triceps:.7}],
 [/^beine$/i,{quads:.7,hamstrings:.6,glutes:.5,calves:.5}],[/ganzkörper(?! \(mob)|ganzer körper/i,{quads:.3,glutes:.3,hamstrings:.3,chest:.3,lats:.3,upperback:.3,frontdelt:.3,abs:.3,calves:.3,triceps:.2,biceps:.2}]];
const CATMUS={beine:"Quadrizeps, Gesäss, Hamstrings",ober:"Brust, Latissimus, Schultern",rumpf:"Bauch, schräge Bauchmuskeln",plyo:"Quadrizeps, Gesäss, Waden"};
function musShares(id){const e=exById(id)||{};let txt=e.mu||MUS[id]||"";
  if(!txt&&e.k&&CATMUS[e.k])txt=CATMUS[e.k];const out={};
  let i=0;txt.split(/,\s*(?![^()]*\))/).forEach(p=>{const q=p.replace(/\s*\(.*$/,"").trim();const r=MRULES.find(([re])=>re.test(q));if(!r)return;const role=i===0?1:i===1?.75:i===2?.55:.45;i++;
    Object.entries(r[1]).forEach(([m,f])=>{out[m]=Math.max(out[m]||0,f*role)})});return out}
/* Punkte pro Muskel: erledigte Sätze × Anteil × Einsatz (🔥 mehr geschafft zählt mehr) */
function heatScores(x){const S={};(x.items||[]).forEach(y=>{if(isSimpleId(y.id))return;const sh=musShares(y.id);let load=0;
    if(isCardioId(y.id))(y.log||[]).forEach(z=>{const m=parseFloat(z.c&&z.c.min||z.min||0);load+=m?Math.min(4,m/12):1});
    else (y.log||[]).forEach(z=>load+=z.st==="more"?1.15:z.st==="less"?.85:1);
    Object.entries(sh).forEach(([m,f])=>S[m]=(S[m]||0)+load*f)});return S}
function heatCol(v){if(!(v>0))return "var(--heat0)";const t=Math.min(1,v);
  const h=52-52*t,l=72-24*t,s=95;return `hsl(${h.toFixed(0)} ${s}% ${l.toFixed(0)}%)`}
const HBASE={/* Silhouetten */
 front:`<ellipse cx="60" cy="20" rx="11" ry="13"/><rect x="54" y="30" width="12" height="12" rx="3"/><path d="M40 44 Q60 38 80 44 L88 52 Q90 70 84 80 L80 112 Q82 118 78 122 L42 122 Q38 118 40 112 L36 80 Q30 70 32 52 Z"/><path d="M30 50 Q22 70 24 92 L21 118 Q24 126 29 120 L32 96 Q38 76 38 58 Z"/><path d="M90 50 Q98 70 96 92 L99 118 Q96 126 91 120 L88 96 Q82 76 82 58 Z"/><path d="M42 114 Q36 150 42 176 Q40 200 44 228 L52 232 L54 228 Q52 200 54 176 Q58 150 59 120 Z"/><path d="M78 114 Q84 150 78 176 Q80 200 76 228 L68 232 L66 228 Q68 200 66 176 Q62 150 61 120 Z"/>`,
 back:`<ellipse cx="60" cy="20" rx="11" ry="13"/><rect x="54" y="30" width="12" height="12" rx="3"/><path d="M40 44 Q60 38 80 44 L88 52 Q90 70 84 80 L80 112 Q82 118 78 122 L42 122 Q38 118 40 112 L36 80 Q30 70 32 52 Z"/><path d="M30 50 Q22 70 24 92 L21 118 Q24 126 29 120 L32 96 Q38 76 38 58 Z"/><path d="M90 50 Q98 70 96 92 L99 118 Q96 126 91 120 L88 96 Q82 76 82 58 Z"/><path d="M42 114 Q36 150 42 176 Q40 200 44 228 L52 232 L54 228 Q52 200 54 176 Q58 150 59 120 Z"/><path d="M78 114 Q84 150 78 176 Q80 200 76 228 L68 232 L66 228 Q68 200 66 176 Q62 150 61 120 Z"/>`,
 side:`<ellipse cx="62" cy="20" rx="11" ry="13"/><rect x="55" y="30" width="11" height="13" rx="3"/><path d="M50 40 L68 40 Q80 50 78 68 Q76 92 72 112 Q70 120 64 122 L46 122 Q42 112 46 96 Q42 76 46 58 Q46 46 50 40 Z"/><path d="M54 50 Q50 70 54 92 Q56 106 58 118 L64 120 Q68 106 66 92 Q70 70 66 52 Z"/><path d="M46 116 Q42 140 50 170 Q46 196 50 226 L52 232 L70 234 L70 229 L60 226 Q62 200 60 172 Q72 144 66 116 Z"/>`};
const HMUS={/* Muskelflächen: [Muskel, Pfad] */
 front:[["traps","M53 40 L42 46 L53 47 Z M67 40 L78 46 L67 47 Z"],["frontdelt","M41 46 Q31 48 31 60 Q34 64 40 60 Q42 54 44 48 Z M79 46 Q89 48 89 60 Q86 64 80 60 Q78 54 76 48 Z"],
  ["sidedelt","M31 52 Q29 58 31 62 L34 60 Q33 55 35 50 Z M89 52 Q91 58 89 62 L86 60 Q87 55 85 50 Z"],
  ["chest","M59 47 L45 48 Q40 56 42 64 Q48 70 59 68 Z M61 47 L75 48 Q80 56 78 64 Q72 70 61 68 Z"],
  ["biceps","M32 64 Q28 74 30 86 L35 86 Q38 76 37 64 Z M88 64 Q92 74 90 86 L85 86 Q82 76 83 64 Z"],
  ["forearms","M29 90 Q24 102 23 114 L28 116 Q32 104 34 92 Z M91 90 Q96 102 97 114 L92 116 Q88 104 86 92 Z"],
  ["abs","M53 71 L67 71 L66 108 Q60 112 54 108 Z"],["obliques","M44 70 L51 72 L52 106 L46 110 Q42 90 44 70 Z M76 70 L69 72 L68 106 L74 110 Q78 90 76 70 Z"],
  ["hipflex","M47 112 L55 114 L56 122 L50 120 Z M73 112 L65 114 L64 122 L70 120 Z"],
  ["quads","M43 120 Q38 146 44 170 L52 172 Q56 150 55 124 Q50 118 43 120 Z M77 120 Q82 146 76 170 L68 172 Q64 150 65 124 Q70 118 77 120 Z"],
  ["adductors","M56 124 Q59 138 57 154 L54 152 Q55 138 55 124 Z M64 124 Q61 138 63 154 L66 152 Q65 138 65 124 Z"],
  ["tibialis","M45 180 Q43 200 46 222 L49 222 Q49 200 50 180 Z M75 180 Q77 200 74 222 L71 222 Q71 200 70 180 Z"],
  ["calves","M51 182 Q55 196 52 214 L50 214 Q51 196 50 182 Z M69 182 Q65 196 68 214 L70 214 Q69 196 70 182 Z"]],
 back:[["traps","M60 36 L46 46 L60 74 L74 46 Z"],["reardelt","M41 46 Q31 48 31 60 Q34 64 40 60 Q42 54 44 48 Z M79 46 Q89 48 89 60 Q86 64 80 60 Q78 54 76 48 Z"],
  ["upperback","M46 50 L58 58 L58 76 L48 70 Z M74 50 L62 58 L62 76 L72 70 Z"],
  ["lats","M42 62 Q40 80 50 98 L58 94 L58 80 L47 72 Z M78 62 Q80 80 70 98 L62 94 L62 80 L73 72 Z"],
  ["triceps","M32 62 Q28 74 30 86 L36 86 Q38 74 37 62 Z M88 62 Q92 74 90 86 L84 86 Q82 74 83 62 Z"],
  ["forearms","M29 90 Q24 102 23 114 L28 116 Q32 104 34 92 Z M91 90 Q96 102 97 114 L92 116 Q88 104 86 92 Z"],
  ["lowerback","M53 96 L67 96 L67 112 L53 112 Z"],["abductors","M41 106 Q38 114 42 120 L48 114 Z M79 106 Q82 114 78 120 L72 114 Z"],
  ["glutes","M43 114 Q42 130 52 134 Q59 132 59 116 Q52 110 43 114 Z M77 114 Q78 130 68 134 Q61 132 61 116 Q68 110 77 114 Z"],
  ["hamstrings","M43 138 Q40 156 45 172 L52 172 Q55 154 56 138 Z M77 138 Q80 156 75 172 L68 172 Q65 154 64 138 Z"],
  ["adductors","M56 136 Q58 146 57 156 L55 155 Q55 146 55 136 Z M64 136 Q62 146 63 156 L65 155 Q65 146 65 136 Z"],
  ["calves","M44 182 Q42 198 47 214 L52 214 Q55 198 53 182 Q48 178 44 182 Z M76 182 Q78 198 73 214 L68 214 Q65 198 67 182 Q72 178 76 182 Z"]],
 side:[["traps","M51 40 L63 40 L58 48 L50 47 Z"],["sidedelt","M53 48 Q60 44 67 50 Q68 58 62 62 Q55 60 53 54 Z"],["chest","M68 48 Q79 54 76 68 L68 68 Q70 58 67 50 Z"],
  ["lats","M47 58 Q44 74 50 92 L53 90 Q52 74 53 58 Z"],["obliques","M56 76 L68 76 L68 104 L54 106 Q55 90 56 76 Z"],["abs","M70 72 Q76 88 72 108 L68 108 L68 72 Z"],
  ["lowerback","M46 92 L51 92 L52 112 L47 112 Q45 102 46 92 Z"],
  ["triceps","M54 62 Q52 74 55 88 L59 88 Q58 74 58 62 Z"],["biceps","M61 64 Q66 74 64 88 L60 88 Q61 74 60 64 Z"],["forearms","M56 92 Q58 106 59 116 L64 116 Q65 104 63 92 Z"],
  ["glutes","M46 112 Q40 126 48 134 Q55 132 56 118 Z"],["hipflex","M64 114 L70 114 L67 122 L62 120 Z"],
  ["quads","M58 122 Q70 142 64 168 L58 168 Q60 146 56 124 Z"],["hamstrings","M47 136 Q46 154 52 168 L57 168 Q56 150 55 134 Z"],
  ["calves","M50 178 Q45 196 51 216 L55 216 Q57 196 56 178 Z"],["tibialis","M57 178 Q61 198 59 222 L56 222 Q57 198 56 178 Z"]]};
function heatSVG(S,mx){const v=k=>(S[k]||0)/mx;
  const one=(view,lab)=>`<figure class="hfig"><svg viewBox="16 4 88 234" role="img" aria-label="${lab}"><g class="hbase">${HBASE[view]}</g>${HMUS[view].map(([k,d])=>`<path d="${d}" fill="${heatCol(v(k))}" class="hm"><title>${esc(MNAME[k])}</title></path>`).join("")}</svg><figcaption>${lab}</figcaption></figure>`;
  return `<div class="hfigs">${one("front","Vorne")}${one("side","Seite")}${one("back","Hinten")}</div>`}
function heatHTML(x){const S=heatScores(x);const L=Object.entries(S).filter(([,v])=>v>=.3).sort((a,b)=>b[1]-a[1]);if(!L.length)return "";
  const mx=Math.max(6,L[0][1]);
  return `<div class="heat"><div class="heatgrid">${heatSVG(S,mx)}<div class="htop"><div class="eyebrow">Am meisten trainiert</div>${L.slice(0,6).map(([k,v])=>`<div class="hbar"><span class="hn">${esc(MNAME[k])}</span><span class="hb"><i style="width:${Math.max(6,Math.round(v/mx*100))}%;background:${heatCol(v/mx)}"></i></span><span class="hs">≈ ${Math.max(1,Math.round(v))} ${Math.round(v)===1?"Satz":"Sätze"}</span></div>`).join("")}
    <div class="hleg"><span>wenig</span><i></i><span>viel</span></div></div></div></div>`}
function exHeatHTML(id){const S=musShares(id);if(!Object.keys(S).length)return "";
  return `<div class="heat exheat">${heatSVG(S,1)}<div class="hleg2"><span><i style="background:${heatCol(1)}"></i>Hauptmuskel</span><span><i style="background:${heatCol(.55)}"></i>mittrainiert</span></div></div>`}
