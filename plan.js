/* Plan (CZ Plan) – Wochenplan mit Ernährung, Trainings und Gym. Wird von index.html geladen. */
const DAYS=[["mo","Montag","Mo"],["di","Dienstag","Di"],["mi","Mittwoch","Mi"],["do","Donnerstag","Do"],["fr","Freitag","Fr"],["sa","Samstag","Sa"],["so","Sonntag","So"]];
const TYPES={
  spiel:{n:"Matchday (intensiv)",p:[.25,.5,.25],h:"Viel Kohlenhydrate, genügend Protein",f:"¼ Gemüse & Früchte · ½ Kohlenhydrate · ¼ Protein"},
  ganztag:{n:"Trainingstag ganzer Tag (sehr intensiv)",p:[.2,.55,.25],h:"Sehr viel Kohlenhydrate, genügend Protein, regelmässig essen und trinken"},
  intensiv:{n:"Trainingstag (intensiv)",p:[.25,.5,.25],h:"Viel Kohlenhydrate, genügend Protein",f:"¼ Gemüse & Früchte · ½ Kohlenhydrate · ¼ Protein"},
  mittel:{n:"Trainingstag (normal)",p:[1/3,1/3,1/3],h:"Genügend Kohlenhydrate und Protein",f:"⅓ Gemüse & Früchte · ⅓ Kohlenhydrate · ⅓ Protein"},
  leicht:{n:"Restday (easy)",p:[.5,.25,.25],h:"Viel Gemüse und Früchte",f:"½ Gemüse & Früchte · ¼ Kohlenhydrate · ¼ Protein"}
};
const SLOTS=[
  ["fruehstueck","Frühstück",""],
  ["znueni","Znüni-Snack","Pause am Morgen"],
  ["mittag","Mittagessen",""],
  ["vor","Zvieri-Snack","vor dem Training"],
  ["abend","Nachtessen",""],
  ["nach","Nach-Training-Snack","innerhalb ca. 1 h"]
];
/* Eigenschaften der Gerichte:
   pre  = leicht verdaulich, gut 2–3 h vor Training/Spiel
   fast = schnelle Kohlenhydrate, als Snack bis kurz vor der Belastung
   fib  = viele Nahrungsfasern (Vollkorn, Hülsenfrüchte, Gemüse): gut mit Abstand zum Training
   rec  = Kohlenhydrate und Protein: gut nach dem Training
   heavy= fett- oder ballaststoffreich, schwer verdaulich */
const DP={
  "Protein-Birchermüesli":{fib:1,rec:1},
  "Vollkornbrot mit Avocado und Eiern":{fib:1,rec:1},
  "Vollkornbrot mit Butter und Konfi, Frucht + Proteinshake":{pre:1,rec:1},
  "Vollkornbrot mit Bündnerfleisch, Philadelphia und Gurken":{rec:1},
  "Pfannen-Oats mit Beeren und Skyr":{pre:1,rec:1},
  "Zopf mit Konfi oder Honig":{pre:1,fast:1},
  "Protein-Birchermüesli (kleine Portion)":{fib:1,rec:1},
  "Frucht und eine Handvoll Nüsse":{fib:1},
  "Skyr mit Frucht":{pre:1,rec:1},
  "Darvida":{pre:1,fast:1},
  "Studentenfutter":{heavy:1},
  "Banane":{pre:1,fast:1},
  "Apfel":{pre:1},"Birne":{pre:1},"Kaki":{pre:1},"Orange":{pre:1},"Mandarine/Clementine":{pre:1},"Nektarine/Pfirsich":{pre:1},
  "Proteinshake":{rec:1},
  "Trinkmahlzeit-Smoothie (YourStarter: Mango, Banane, Spinat)":{rec:1,fib:1},
  "Sandwich mit Fleisch und/oder Käse":{pre:1,rec:1},
  "Getreidewaffeln (Mais, Reis, Amaranth usw.)":{pre:1,fast:1},
  "Riegel":{pre:1,fast:1},
  "Dörrfrüchte":{pre:1,fast:1},
  "Schokoladenmilch":{rec:1,fast:1},
  "Brötli":{pre:1,fast:1},
  "Schokoladenmilch und Sandwich":{rec:1},
  "Spaghetti Bolognese oder Hörnli mit Ghackets, evtl. Apfelmus":{rec:1},
  "Reis mit Poulet und Gemüse":{pre:1,rec:1},
  "Vegi-Bolognese mit Linsen oder Sojahack":{fib:1,rec:1},
  "Reis mit Tofu und Gemüse":{pre:1,rec:1},
  "Reis mit Ei und Gemüse":{pre:1,rec:1},
  "Pasta mit Tomatensauce":{pre:1},
  "Gemüsecurry mit Reis":{fib:1},
  "Quinoa mit Gemüse oder Quinoa-Salat":{fib:1},
  "Couscous mit Gemüse":{fib:1},
  "Linsendal mit Reis":{fib:1,rec:1},
  "Pasta mit Thon-Tomatensauce":{pre:1,rec:1},
  "Pasta mit Poulet und Pesto":{rec:1},
  "Hörnli mit Hüttenkäse und Gemüse":{rec:1},
  "Lasagne mit Linsen oder Hackfleisch":{heavy:1,rec:1},
  "Poulet-Reis-Pfanne mit Ei (Fried Rice)":{rec:1},
  "Chili sin Carne mit Reis":{fib:1,rec:1},
  "Risotto mit Poulet und Erbsen":{pre:1,rec:1},
  "Burrito-Bowl mit Reis, Bohnen und Poulet oder Hackfleisch":{fib:1,rec:1},
  "Kartoffel-Gemüse-Blech mit Poulet oder Kichererbsen":{fib:1,rec:1},
  "Poulet-Wraps mit Bohnen und Salat":{fib:1,rec:1},
  "Couscous-Salat mit Feta und Kichererbsen":{fib:1},
  "Nudel-Pfanne mit Rindfleisch oder Tofu und Gemüse":{rec:1}
};
/* Nährwert-Profil pro Portion (Richtwerte für 13–16-jährige Athleten):
   p = Protein in g (ca.)
   k = Kohlenhydrate: s = schnell verdaulich (Weissmehl, Zucker, Früchte), l = langsam (Vollkorn, Dinkel, Hafer, Hülsenfrüchte), m = gemischt
   f = Fett: g = vor allem gesunde Fette (Nüsse, Avocado, Oliven-/Rapsöl, Fisch), u = eher gesättigte Fette (Butter, Rahm, Käse, Wurst), 0 = wenig Fett
   h = Gesundheitswert 3 = sehr gut, 2 = gut, 1 = ab und zu */
const NUT={
  "Protein-Birchermüesli":{p:28,k:"l",f:"g",h:3},
  "Vollkornbrot mit Avocado und Eiern":{p:18,k:"l",f:"g",h:3},
  "Vollkornbrot mit Butter und Konfi, Frucht + Proteinshake":{p:28,k:"m",f:"u",h:2},
  "Vollkornbrot mit Bündnerfleisch, Philadelphia und Gurken":{p:24,k:"l",f:"u",h:2},
  "Pfannen-Oats mit Beeren und Skyr":{p:24,k:"l",f:0,h:3},
  "Zopf mit Konfi oder Honig":{p:8,k:"s",f:"u",h:1},
  "Protein-Birchermüesli (kleine Portion)":{p:14,k:"l",f:"g",h:3},
  "Frucht und eine Handvoll Nüsse":{p:5,k:"m",f:"g",h:3},
  "Skyr mit Frucht":{p:17,k:"s",f:0,h:3},
  "Darvida":{p:3,k:"m",f:0,h:2},
  "Studentenfutter":{p:6,k:"m",f:"g",h:2},
  "Banane":{p:1,k:"s",f:0,h:3},"Apfel":{p:0,k:"s",f:0,h:3},"Orange":{p:1,k:"s",f:0,h:3},"Mandarine/Clementine":{p:1,k:"s",f:0,h:3},
  "Kaki":{p:1,k:"s",f:0,h:3},"Nektarine/Pfirsich":{p:1,k:"s",f:0,h:3},"Birne":{p:0,k:"s",f:0,h:3},
  "Proteinshake":{p:25,k:"m",f:"g",h:2},
  "Trinkmahlzeit-Smoothie (YourStarter: Mango, Banane, Spinat)":{p:13,k:"m",f:"g",h:3},
  "Sandwich mit Fleisch und/oder Käse":{p:15,k:"m",f:"u",h:2},
  "Getreidewaffeln (Mais, Reis, Amaranth usw.)":{p:2,k:"s",f:0,h:2},
  "Riegel":{p:4,k:"s",f:"u",h:1},
  "Dörrfrüchte":{p:1,k:"s",f:0,h:2},
  "Schokoladenmilch":{p:10,k:"s",f:"u",h:2},
  "Brötli":{p:5,k:"s",f:0,h:1},
  "Schokoladenmilch und Sandwich":{p:24,k:"s",f:"u",h:2},
  "Spaghetti Bolognese oder Hörnli mit Ghackets, evtl. Apfelmus":{p:28,k:"m",f:"u",h:2},
  "Reis mit Poulet und Gemüse":{p:32,k:"m",f:0,h:3},
  "Vegi-Bolognese mit Linsen oder Sojahack":{p:24,k:"l",f:0,h:3},
  "Reis mit Tofu und Gemüse":{p:20,k:"m",f:"g",h:3},
  "Reis mit Ei und Gemüse":{p:17,k:"m",f:"g",h:3},
  "Pasta mit Tomatensauce":{p:12,k:"s",f:0,h:2},
  "Gemüsecurry mit Reis":{p:10,k:"m",f:"u",h:2},
  "Quinoa mit Gemüse oder Quinoa-Salat":{p:13,k:"l",f:"g",h:3},
  "Couscous mit Gemüse":{p:10,k:"m",f:"g",h:2},
  "Linsendal mit Reis":{p:20,k:"l",f:0,h:3},
  "Pasta mit Thon-Tomatensauce":{p:30,k:"m",f:0,h:3},
  "Pasta mit Poulet und Pesto":{p:30,k:"m",f:"g",h:2},
  "Hörnli mit Hüttenkäse und Gemüse":{p:26,k:"m",f:0,h:3},
  "Lasagne mit Linsen oder Hackfleisch":{p:26,k:"m",f:"u",h:1},
  "Poulet-Reis-Pfanne mit Ei (Fried Rice)":{p:30,k:"m",f:"g",h:2},
  "Chili sin Carne mit Reis":{p:18,k:"l",f:0,h:3},
  "Risotto mit Poulet und Erbsen":{p:28,k:"s",f:"u",h:2},
  "Burrito-Bowl mit Reis, Bohnen und Poulet oder Hackfleisch":{p:34,k:"l",f:"g",h:3},
  "Kartoffel-Gemüse-Blech mit Poulet oder Kichererbsen":{p:26,k:"m",f:"g",h:3},
  "Poulet-Wraps mit Bohnen und Salat":{p:30,k:"l",f:0,h:3},
  "Couscous-Salat mit Feta und Kichererbsen":{p:18,k:"l",f:"g",h:3},
  "Nudel-Pfanne mit Rindfleisch oder Tofu und Gemüse":{p:26,k:"m",f:0,h:2}
};
const KTXT={s:"schnelle Kohlenhydrate",l:"langsame Kohlenhydrate (Vollkorn, Hafer, Hülsenfrüchte)",m:"gemischte Kohlenhydrate"};
const FTXT={g:"gesunde Fette",u:"eher gesättigte Fette (Butter, Käse, Fleisch)"};
function nutOf(n){return NUT[n]||null}
function protOf(n){const x=NUT[n];return x?x.p:0}
const SC={"Trinkmahlzeit-Smoothie (YourStarter: Mango, Banane, Spinat)":[5,3,3,4],"Protein-Birchermüesli": [4, 4, 3, 5], "Vollkornbrot mit Avocado und Eiern": [3, 3, 4, 5], "Vollkornbrot mit Butter und Konfi, Frucht + Proteinshake": [5, 4, 3, 3], "Vollkornbrot mit Bündnerfleisch, Philadelphia und Gurken": [3, 4, 3, 3], "Pfannen-Oats mit Beeren und Skyr": [4, 4, 2, 5], "Zopf mit Konfi oder Honig": [5, 1, 3, 1], "Protein-Birchermüesli (kleine Portion)": [3, 3, 2, 5], "Frucht und eine Handvoll Nüsse": [2, 2, 4, 5], "Skyr mit Frucht": [2, 4, 1, 5], "Darvida": [3, 1, 1, 3], "Studentenfutter": [3, 2, 4, 3], "Banane": [3, 1, 1, 5], "Apfel": [2, 1, 1, 5], "Orange": [2, 1, 1, 5], "Mandarine/Clementine": [2, 1, 1, 5], "Kaki": [3, 1, 1, 5], "Nektarine/Pfirsich": [2, 1, 1, 5], "Birne": [2, 1, 1, 5], "Proteinshake": [3, 5, 3, 4], "Sandwich mit Fleisch und/oder Käse": [3, 3, 3, 3], "Getreidewaffeln (Mais, Reis, Amaranth usw.)": [3, 1, 1, 3], "Riegel": [4, 1, 3, 2], "Dörrfrüchte": [4, 1, 1, 3], "Schokoladenmilch": [3, 3, 2, 3], "Brötli": [3, 1, 1, 2], "Schokoladenmilch und Sandwich": [4, 4, 3, 3], "Spaghetti Bolognese oder Hörnli mit Ghackets, evtl. Apfelmus": [4, 4, 3, 3], "Reis mit Poulet und Gemüse": [4, 5, 1, 5], "Vegi-Bolognese mit Linsen oder Sojahack": [4, 4, 1, 5], "Reis mit Tofu und Gemüse": [4, 3, 2, 5], "Reis mit Ei und Gemüse": [4, 3, 2, 4], "Pasta mit Tomatensauce": [5, 2, 1, 3], "Gemüsecurry mit Reis": [4, 2, 3, 4], "Quinoa mit Gemüse oder Quinoa-Salat": [3, 2, 2, 5], "Couscous mit Gemüse": [4, 2, 2, 4], "Linsendal mit Reis": [4, 3, 1, 5], "Pasta mit Thon-Tomatensauce": [4, 5, 1, 4], "Pasta mit Poulet und Pesto": [4, 5, 4, 3], "Hörnli mit Hüttenkäse und Gemüse": [4, 4, 1, 4], "Lasagne mit Linsen oder Hackfleisch": [4, 4, 4, 2], "Poulet-Reis-Pfanne mit Ei (Fried Rice)": [4, 4, 3, 3], "Chili sin Carne mit Reis": [4, 3, 1, 5], "Risotto mit Poulet und Erbsen": [4, 4, 3, 3], "Burrito-Bowl mit Reis, Bohnen und Poulet oder Hackfleisch": [4, 5, 2, 5], "Kartoffel-Gemüse-Blech mit Poulet oder Kichererbsen": [4, 4, 2, 5], "Poulet-Wraps mit Bohnen und Salat": [4, 5, 2, 4], "Couscous-Salat mit Feta und Kichererbsen": [3, 3, 3, 4], "Nudel-Pfanne mit Rindfleisch oder Tofu und Gemüse": [4, 4, 2, 4]};/* Bewertung 1–5: [Kohlenhydrate, Protein, Fett, Gesundheit] */
function healthOf(n){const r=SC[n];if(r)return (r[3]+1)/2;const x=NUT[n];return x?x.h:2}
function scoreOf(n){return SC[n]||null}
const HTXT=["","eher selten","ab und zu","gut","sehr gut","top"];
/* Farbe: wie günstig der Wert für Sportler ist (5 = grün, 1 = rot) */
const SX={"Trinkmahlzeit-Smoothie (YourStarter: Mango, Banane, Spinat)":[5,5,1,5,2,4],"Protein-Birchermüesli": [4, 4, 2, 3, 2, 4], "Vollkornbrot mit Avocado und Eiern": [4, 4, 1, 1, 2, 4], "Vollkornbrot mit Butter und Konfi, Frucht + Proteinshake": [3, 3, 3, 3, 3, 5], "Vollkornbrot mit Bündnerfleisch, Philadelphia und Gurken": [2, 3, 1, 1, 3, 3], "Pfannen-Oats mit Beeren und Skyr": [4, 4, 1, 3, 3, 4], "Zopf mit Konfi oder Honig": [1, 1, 4, 1, 5, 3], "Protein-Birchermüesli (kleine Portion)": [3, 3, 2, 3, 3, 2], "Frucht und eine Handvoll Nüsse": [4, 3, 1, 3, 2, 3], "Skyr mit Frucht": [3, 1, 1, 3, 4, 2], "Darvida": [1, 3, 1, 1, 4, 1], "Studentenfutter": [3, 3, 1, 4, 2, 3], "Banane": [3, 2, 1, 3, 5, 2], "Apfel": [3, 3, 1, 3, 4, 1], "Orange": [5, 2, 1, 3, 4, 1], "Mandarine/Clementine": [4, 2, 1, 3, 5, 1], "Kaki": [4, 3, 1, 4, 4, 2], "Nektarine/Pfirsich": [3, 2, 1, 3, 4, 1], "Birne": [2, 4, 1, 3, 3, 1], "Proteinshake": [3, 2, 1, 3, 4, 4], "Sandwich mit Fleisch und/oder Käse": [1, 2, 1, 1, 3, 3], "Getreidewaffeln (Mais, Reis, Amaranth usw.)": [1, 2, 1, 1, 5, 1], "Riegel": [1, 2, 5, 1, 4, 2], "Dörrfrüchte": [3, 3, 1, 5, 4, 2], "Schokoladenmilch": [2, 1, 4, 2, 4, 2], "Brötli": [1, 1, 1, 1, 5, 2], "Schokoladenmilch und Sandwich": [2, 2, 4, 2, 3, 4], "Spaghetti Bolognese oder Hörnli mit Ghackets, evtl. Apfelmus": [3, 2, 1, 2, 3, 5], "Reis mit Poulet und Gemüse": [4, 3, 1, 1, 4, 4], "Vegi-Bolognese mit Linsen oder Sojahack": [4, 5, 1, 2, 2, 4], "Reis mit Tofu und Gemüse": [4, 3, 1, 1, 4, 4], "Reis mit Ei und Gemüse": [4, 3, 1, 1, 4, 3], "Pasta mit Tomatensauce": [3, 2, 1, 2, 5, 4], "Gemüsecurry mit Reis": [5, 4, 1, 2, 3, 4], "Quinoa mit Gemüse oder Quinoa-Salat": [5, 4, 1, 1, 3, 3], "Couscous mit Gemüse": [4, 3, 1, 1, 4, 3], "Linsendal mit Reis": [4, 5, 1, 1, 2, 4], "Pasta mit Thon-Tomatensauce": [3, 2, 1, 2, 4, 4], "Pasta mit Poulet und Pesto": [2, 2, 1, 1, 3, 5], "Hörnli mit Hüttenkäse und Gemüse": [3, 2, 1, 1, 4, 4], "Lasagne mit Linsen oder Hackfleisch": [2, 2, 1, 2, 1, 5], "Poulet-Reis-Pfanne mit Ei (Fried Rice)": [3, 2, 1, 1, 3, 4], "Chili sin Carne mit Reis": [4, 5, 1, 2, 2, 4], "Risotto mit Poulet und Erbsen": [2, 2, 1, 1, 4, 4], "Burrito-Bowl mit Reis, Bohnen und Poulet oder Hackfleisch": [4, 5, 1, 1, 2, 5], "Kartoffel-Gemüse-Blech mit Poulet oder Kichererbsen": [5, 4, 1, 1, 3, 4], "Poulet-Wraps mit Bohnen und Salat": [4, 4, 1, 1, 3, 4], "Couscous-Salat mit Feta und Kichererbsen": [4, 4, 1, 1, 3, 3], "Nudel-Pfanne mit Rindfleisch oder Tofu und Gemüse": [4, 3, 2, 1, 3, 4]};/* [Vitamine, Ballaststoffe, zugesetzter Zucker, natürlicher Zucker, Verdaulichkeit, Energie] 1–5 */
const CRIT=[["carbs", "Carbs", "Carbs (Kohlenhydrate)", "Kohlenhydrate sind der wichtigste Treibstoff für Training und Spiel. Sie füllen die Energiespeicher in den Muskeln. 5 = viele Carbs. Vor und nach intensiven Einheiten sind sie besonders wichtig. Langsame Carbs (Vollkorn, Hafer, Hülsenfrüchte) halten lange an, schnelle Carbs (Weissbrot, Früchte, Zucker) geben rasch Energie, z. B. kurz vor oder zwischen Spielen.", "up"], ["prot", "Protein", "Protein (Eiweiss)", "Protein baut Muskeln auf und repariert sie nach dem Training. Es macht auch satt. 5 = viel Protein. Ideal ist eine proteinreiche Portion bei jeder Hauptmahlzeit und nach dem Training (ca. 20–30 g).", "up"], ["fat", "Fett", "Fett", "Fett liefert Energie und hilft, Vitamine aufzunehmen, wird aber langsam verdaut. Vor Training und Match darum wenig Fett. 5 = viel Fett, darum rot. Gesunde Fette (Nüsse, Avocado, Oliven- und Rapsöl, Fisch) sind besser als gesättigte Fette (Butter, Rahm, fetter Käse, Wurst).", "down"], ["health", "Gesund", "Gesundheit", "Gesamteindruck, wie gesund ein Gericht ist: wie viel Gemüse, Vollkorn und hochwertiges Protein drin ist und wie stark es verarbeitet ist. 5 = top, 1 = eher selten essen.", "up"], ["vit", "Vitamine", "Vitamine & Mineralstoffe", "Vitamine und Mineralstoffe (z. B. Vitamin C, Eisen, Calcium, Magnesium) stärken das Immunsystem, die Knochen und das Blut und helfen bei der Erholung. Viel Gemüse, Früchte, Hülsenfrüchte, Nüsse und Vollkorn geben einen hohen Wert. Im Wachstum besonders wichtig: Calcium für die Knochen und Eisen für die Ausdauer.", "up"], ["fib", "Ballaststoffe", "Ballaststoffe", "Ballaststoffe sind Pflanzenfasern, die der Körper nicht verdaut, z. B. in Vollkorn, Gemüse, Früchten, Hülsenfrüchten und Nüssen. Reich an Ballaststoffen heisst: macht lange satt, hält den Blutzucker stabil (keine Energie-Tiefs) und ist gut für Darm und Verdauung. Aber: Ballaststoffreiches braucht Zeit im Magen und kann beim Training drücken. Darum ballaststoffreich mit Abstand zum Training essen, kurz davor eher wenig.", "up"], ["sugadd", "Zucker zugesetzt", "Zugesetzter Zucker", "Zugesetzter (raffinierter) Zucker ist Zucker, der bei der Herstellung oder beim Kochen dazukommt: Haushaltszucker, Honig, Sirup, Konfi, Schokolade, Süssgetränke, Riegel. Er gibt sehr schnell Energie, die aber auch schnell wieder weg ist, macht nicht satt, bringt kaum Vitamine und schadet den Zähnen. Kurz vor oder zwischen Spielen ist etwas davon okay, sonst lieber wenig. 5 = viel zugesetzter Zucker, darum rot.", "down"], ["sugnat", "Zucker natürlich", "Natürlicher Zucker", "Natürlicher Zucker steckt von Natur aus in Früchten, Dörrfrüchten, Gemüse und Milch (Fruchtzucker, Milchzucker). Er kommt zusammen mit Ballaststoffen, Vitaminen und Wasser, darum geht er langsamer ins Blut und ist kein Problem. Früchte sind ein guter Snack vor dem Training. Nur Dörrfrüchte und Fruchtsäfte sind sehr konzentriert: kleine Portionen. 5 = viel natürlicher Zucker.", "none"], ["dig", "Verdaulichkeit", "Verdaulichkeit", "Wie leicht ein Gericht im Magen liegt. 5 = leicht verdaulich: gut kurz vor Training und Match. 1 = liegt schwer (viel Fett, Ballaststoffe oder grosse Portion): mindestens 3 Stunden Abstand zum Training halten, besser am Abend oder am Restday.", "up"], ["kcal", "Energie", "Energie (Kalorien)", "Wie viel Energie eine Portion liefert. Das ist weder gut noch schlecht: An intensiven Trainingstagen und am Matchday braucht ihr mehr Energie, an Restdays weniger. 5 = sehr viel Energie.", "none"]];
function allScores(n){const r=SC[n];if(!r)return null;const x=SX[n]||[];return [r[0],r[1],r[2],r[3],x[0],x[1],x[2],x[3],x[4],x[5]]}
function goodOf(n){const a=allScores(n);if(!a)return null;return a.map((v,i)=>v==null?null:CRIT[i][4]==="down"?6-v:CRIT[i][4]==="none"?0:v)}
const GHUE=[0,0,30,52,95,135];/* 1 rot · 2 orange · 3 gelb · 4 hellgrün · 5 grün */
function gcol(g){return g?`--gh:${GHUE[g]}`:""}
function scoreHTML(n,cls){const a=allScores(n);if(!a)return "";const g=goodOf(n);
  return `<span class="scores${cls?" "+cls:""}">${CRIT.map((c,i)=>a[i]==null?"":`<button type="button" class="sc ${g[i]?"g":"neutral"}" style="${gcol(g[i])}" data-crit="${c[0]}" aria-label="${esc(c[2])} ${a[i]} von 5, Erklärung anzeigen" title="Was heisst das?">${c[1]} <b>${a[i]}</b>/5</button>`).join("")}</span>`}
function openCrit(id){const c=CRIT.find(x=>x[0]===id);if(!c)return;document.getElementById("critTitle").textContent=c[2];
  document.getElementById("critText").textContent=c[3];
  document.getElementById("critScale").textContent=c[0]==="sugnat"?"Keine Farbe: natürlicher Zucker ist in normalen Mengen kein Problem.":c[4]==="none"?"Keine Farbe: mehr oder weniger ist je nach Tag richtig.":c[4]==="down"?"Farbe: 1 = grün (wenig, gut) … 5 = rot (viel, ungünstig).":"Farbe: 5 = grün (viel, gut) … 1 = rot (wenig, ungünstig).";
  critModal.hidden=false;document.getElementById("critClose").focus()}
function isProtRich(n,sk){const x=NUT[n];return !!x&&x.p>=(MAINS.includes(sk)||sk==="fruehstueck"?22:12)}
/* Eignung: aus Verdaulichkeit (DP) und Profil abgeleitet */
function suitOf(n){const p=DP[n]||{},x=NUT[n]||{},r=[];
  if(p.fast)r.push(["kurz","bis 1 h vor dem Training"]);
  if(p.pre&&!p.fib&&!p.heavy)r.push(["vor","2–3 h vor Training/Match"]);
  if(p.pre&&!p.fib&&!p.heavy&&x.f!=="u"&&x.k!=="l")r.push(["match","Matchday"]);
  if(p.rec)r.push(["nach","nach dem Training"]);
  if(p.fib||x.k==="l")r.push(["frei","mit Abstand zum Training / Restday"]);
  return r}
const SUIT_SHORT={kurz:"bis 1 h vorher",vor:"2–3 h vorher",match:"Matchday",nach:"nach Training",frei:"Restday"};
function nutBadges(n,sk){const x=NUT[n];if(!x)return scoreHTML(n);const b=[];
  b.push(`<span class="nb p${isProtRich(n,sk)?" hi":""}" title="Protein ca. ${x.p} g">P ${x.p} g</span>`);
  if(x.k)b.push(`<span class="nb k${x.k}" title="${KTXT[x.k]}">${x.k==="s"?"Carbs schnell":x.k==="l"?"Carbs langsam":"Carbs gemischt"}</span>`);
  if(x.f)b.push(`<span class="nb f${x.f}" title="${FTXT[x.f]}">${x.f==="g"?"gesunde Fette":"gesättigte Fette"}</span>`);
  suitOf(n).forEach(([c,t])=>b.push(`<span class="nb s-${c}" title="Geeignet: ${t}">${SUIT_SHORT[c]}</span>`));
  return scoreHTML(n)+`<span class="nbs">${b.join("")}</span>`}
function nutLine(n,sk){const x=NUT[n];if(!x)return "";const r=SC[n];const t=[(r?`Bewertung: Kohlenhydrate ${r[0]}/5, Protein ${r[1]}/5, Fett ${r[2]}/5, Gesundheit ${r[3]}/5 (${HTXT[r[3]]})`:""),`Protein ca. ${x.p} g${isProtRich(n,sk)?" (proteinreich)":""}`].filter(Boolean);
  if(x.k)t.push(KTXT[x.k]);if(x.f)t.push(FTXT[x.f]);const su=suitOf(n).map(a=>a[1]);if(su.length)t.push("geeignet: "+su.join(", "));
  return t.join(" · ")+"."}
/* Proteinbedarf: ca. 1,3–1,6 g pro kg Körpergewicht, je nach Belastung */
const PROT_KG={leicht:1.3,mittel:1.5,intensiv:1.6,ganztag:1.7,spiel:1.6};
function weightKg(){const w=+state.kg;return w>=25&&w<=120?w:55}
function protTarget(k){const t=state.plan[k].t||"leicht";return Math.round(weightKg()*(PROT_KG[t]||1.4)/5)*5}
function protDay(k){const d=state.plan[k];let g=0;SLOTS.forEach(([sk])=>{if(d.s[sk])g+=protOf(d.s[sk]);extrasOf(k,sk).forEach(n=>g+=protOf(n))});return g}
function protPill(k){const g=protDay(k),t=protTarget(k),ok=g>=t*0.9;
  return `<span class="protpill${ok?" ok":""}" title="Protein ca. ${g} g, Bedarf ca. ${t} g">Protein ${g}/${t} g</span>`}
const OPTIONS={
  fruehstueck:[
    {n:"Protein-Birchermüesli",r:"Protein-Birchermüesli",d:"Magerquark oder Skyr, Haferflocken, geraffelter Apfel, geschnittene Banane, saisonale Früchte, eine Handvoll Nüsse. Mit Zimt, Honig oder Datteln verfeinern."},
    {n:"Vollkornbrot mit Avocado und Eiern"},
    {n:"Vollkornbrot mit Butter und Konfi, Frucht + Proteinshake",r:"Proteinshake",d:"Konfi oder anderer süsser Aufstrich."},
    {n:"Vollkornbrot mit Bündnerfleisch, Philadelphia und Gurken",m:1,d:"Bündnerfleisch hat sehr viel Protein."},
    {n:"Pfannen-Oats mit Beeren und Skyr",r:"Pfannen-Oats",d:"Haferflocken in der Pfanne mit Wasser erhitzen, gefrorene Beeren oder Banane und Honig untermischen. Zusammen mit Skyr essen."},
    {n:"Zopf mit Konfi oder Honig",d:"Gut verdaulich, ideal 2–3 h vor einem Spiel."}
  ],
  znueni:[
    {n:"Frucht und eine Handvoll Nüsse"},{n:"Skyr mit Frucht"},
    {n:"Darvida"},{n:"Studentenfutter"},{n:"Banane"},{n:"Apfel"},{n:"Orange"},{n:"Mandarine/Clementine"},{n:"Kaki"},{n:"Nektarine/Pfirsich"},{n:"Birne"},{n:"Proteinshake",r:"Proteinshake"}
  ],
  mittag:null,
  vor:[
    {n:"Sandwich mit Fleisch und/oder Käse",d:"Eher 2–3 h vor dem Training."},{n:"Banane"},{n:"Apfel"},{n:"Orange"},{n:"Mandarine/Clementine"},{n:"Kaki"},{n:"Nektarine/Pfirsich"},{n:"Birne"},
    {n:"Getreidewaffeln (Mais, Reis, Amaranth usw.)"},{n:"Riegel"},{n:"Dörrfrüchte"},{n:"Frucht und eine Handvoll Nüsse"}
  ],
  nach:[
    {n:"Schokoladenmilch"},{n:"Brötli"},{n:"Schokoladenmilch und Sandwich"},{n:"Proteinshake",r:"Proteinshake"},
    {n:"Trinkmahlzeit-Smoothie (YourStarter: Mango, Banane, Spinat)",d:"Tiefgekühlter Becher (252 g) mit ca. 3 dl Milch oder Wasser 30–60 Sekunden mixen. Pro Becher: 427 kcal, 58 g Kohlenhydrate, 13 g Protein (mit Milch ca. 23 g), 13 g Fett, 15 g Ballaststoffe, ohne Zuckerzusatz."}
  ],
  abend:null
};
const HAUPT=[
  {n:"Spaghetti Bolognese oder Hörnli mit Ghackets, evtl. Apfelmus",m:1,d:"Reich an Kohlenhydraten und Protein. Geeignet für intensive Trainingstage und den Spieltag."},
  {n:"Reis mit Poulet und Gemüse",m:1,d:"Reich an Kohlenhydraten und Protein, geeignet für intensive Trainingstage und den Spieltag. Mit Gemüse (Broccoli, Rüebli, Bohnen usw.) noch gesünder."},
  {n:"Vegi-Bolognese mit Linsen oder Sojahack",v:1,d:"Vegetarische Alternative: reich an Kohlenhydraten und Protein, geeignet für intensive Trainingstage und den Matchday."},
  {n:"Reis mit Tofu und Gemüse",v:1,d:"Vegetarische Alternative zu Reis mit Poulet: Kohlenhydrate und Protein."},
  {n:"Reis mit Ei und Gemüse",v:1,d:"Vegetarische Alternative zu Reis mit Poulet: Kohlenhydrate und Protein."},
  {n:"Pasta mit Tomatensauce",d:"Reich an Kohlenhydraten. Geeignet zum Carboloading vor dem Matchtag."},
  {n:"Gemüsecurry mit Reis",d:"Gesund, der Reis liefert viele Kohlenhydrate."},
  {n:"Quinoa mit Gemüse oder Quinoa-Salat",d:"Gesund."},
  {n:"Couscous mit Gemüse",d:"Gesund."},
  {n:"Linsendal mit Reis",d:"Gesund, liefert Kohlenhydrate und mit den Linsen auch Protein."},
  {n:"Pasta mit Thon-Tomatensauce",m:1,d:"Thon aus der Dose in Tomatensauce, dazu Erbsen oder Mais. Sehr schnell, viel Protein."},
  {n:"Pasta mit Poulet und Pesto",m:1,d:"Pouletstreifen anbraten, mit Pesto und Cherrytomaten mischen."},
  {n:"Hörnli mit Hüttenkäse und Gemüse",v:1,d:"Hüttenkäse, Spinat oder Zucchetti untermischen. Leichte Variante der Älplermagronen."},
  {n:"Lasagne mit Linsen oder Hackfleisch",d:"Etwas aufwändiger, reicht aber für 2–3 Tage und lässt sich gut aufwärmen. Mit Linsen vegetarisch."},
  {n:"Poulet-Reis-Pfanne mit Ei (Fried Rice)",m:1,d:"Reis vom Vortag mit Ei, Poulet, Erbsen und Rüebli anbraten. Ideal für Reste."},
  {n:"Chili sin Carne mit Reis",v:1,d:"Kidneybohnen, Mais und Tomaten. Lässt sich in grosser Menge vorkochen."},
  {n:"Risotto mit Poulet und Erbsen",m:1,d:"Cremig und gut verdaulich, gut als Abendessen vor dem Matchday."},
  {n:"Burrito-Bowl mit Reis, Bohnen und Poulet oder Hackfleisch",m:1,d:"Reis, Bohnen, Rindshack oder Poulet, Mais, Salsa, etwas Käse oder Joghurt."},
  {n:"Kartoffel-Gemüse-Blech mit Poulet oder Kichererbsen",d:"Alles auf ein Blech und ab in den Ofen. Mit Kichererbsen vegetarisch."},
  {n:"Poulet-Wraps mit Bohnen und Salat",m:1,d:"Vollkorn-Tortillas. Gut auch kalt für unterwegs oder zwischen zwei Spielen."},
  {n:"Couscous-Salat mit Feta und Kichererbsen",v:1,d:"Kalt essbar, gut zum Vorbereiten."},
  {n:"Nudel-Pfanne mit Rindfleisch oder Tofu und Gemüse",d:"Mie- oder Udon-Nudeln mit Sojasauce, Broccoli und Peperoni. Mit Tofu vegetarisch."}
];
OPTIONS.mittag=HAUPT;OPTIONS.abend=HAUPT;
const BIRCHER_SNACK={n:"Protein-Birchermüesli (kleine Portion)",r:"Protein-Birchermüesli",d:"Magerquark oder Skyr, Haferflocken, geraffelter Apfel, Banane, saisonale Früchte, ein paar Nüsse. Mit Zimt, Honig oder Datteln verfeinern. Lässt sich gut im Glas mitnehmen."};
["znueni","vor","nach"].forEach(k=>OPTIONS[k].unshift(BIRCHER_SNACK));
const NONE="";
const SNACKS=["znueni","vor","nach"],MAINS=["mittag","abend"];
const RECIPES={
  "Protein-Birchermüesli":{z:["Magerquark oder Skyr","Haferflocken","Apfel, geraffelt","Banane, geschnitten","Weitere saisonale Früchte","Eine Handvoll Nüsse","Zimt, Honig oder Datteln"],a:"Alles mischen und mit Zimt, Honig oder Datteln verfeinern und süssen.",st:["Magerquark oder Skyr und Haferflocken in eine Schüssel geben.","Apfel dazuraffeln, Banane schneiden und mit den anderen Früchten dazugeben.","Nüsse darüberstreuen.","Mit Zimt, Honig oder Datteln abschmecken."]},
  "Pfannen-Oats":{z:["Haferflocken","Wasser","Gefrorene Beeren oder Banane","Honig","Skyr"],a:"Haferflocken in der Pfanne mit Wasser erhitzen, gefrorene Beeren oder Banane und Honig untermischen. Zusammen mit Skyr essen.",st:["Haferflocken mit Wasser in eine Pfanne geben.","Unter Rühren erhitzen, bis es cremig wird.","Gefrorene Beeren oder Banane und Honig untermischen.","Zusammen mit Skyr essen."]},
  "Proteinshake":{z:["1–2 Bananen (können auch gefroren sein)","Magerquark","Peanut Butter","Datteln","Nach Belieben Beeren","Milch (ca. 2–3 dl)","Wasser nach Bedarf, bis der Shake trinkbar ist","Optional Proteinpulver"],a:"Alles mit Milch und etwas Wasser mit Stabmixer oder Nutribullet mixen. Proteinpulver ist nicht nötig, Magerquark hat schon viel Protein.",st:["Bananen, Magerquark, Peanut Butter und Datteln in den Mixbecher geben.","Nach Belieben Beeren dazugeben.","Milch dazugiessen und so viel Wasser ergänzen, bis die Konsistenz passt.","Mit Stabmixer oder Nutribullet cremig mixen.","Proteinpulver ist nicht nötig, Magerquark hat schon viel Protein."]}
};
function recipeFor(cat,name){if(!name)return null;const o=OPTIONS[cat].find(x=>x.n===name);return o&&o.r&&RECIPES[o.r]?o.r:null}
const TZ=[["morgen","Morgentraining"],["nachmittag","Nachmittagstraining"],["abend","Abendtraining"]];
function isTraining(d){return d.t==="intensiv"||d.t==="mittel"||d.t==="ganztag"}
const SZ=[["morgen","Morgenspiel"],["nachmittag","Nachmittagsspiel"],["abend","Abendspiel"]];
const RZ=[["recovery","Active Recovery Session"]];
const SUBS={spiel:{f:"sz",l:SZ,a:"Spiele"},ganztag:{f:"tz",l:TZ,a:"Trainings"},intensiv:{f:"tz",l:TZ,a:"Trainings"},mittel:{f:"tz",l:TZ,a:"Trainings"},leicht:{f:"rz",l:RZ,a:"Erholung"}};
function typeName(d){return d.t&&TYPES[d.t]?TYPES[d.t].n:""}
function timeOpts(d){return SUBS[d.t]||null}
const ACTS=[["schule","Schule"],["arbeit","Arbeit"],["sauna","Sauna"],["recovery","Active Recovery"],["physio","Physio"],["massage","Massage"],["anderes","Anderes"]];
const ACT_IC={
  arbeit:["M4 8h16v11H4z","M9 8V5h6v3","M4 13h16"],
  schule:["M4 4.5h6a3 3 0 0 1 3 3V20a2 2 0 0 0-2-2H4z","M20 4.5h-6a3 3 0 0 0-1 .2","M20 4.5V18h-7a2 2 0 0 0-1 .3"],
  sauna:["M8 3c-1.2 1.6 1.2 2.6 0 4.5","M12 3c-1.2 1.6 1.2 2.6 0 4.5","M16 3c-1.2 1.6 1.2 2.6 0 4.5","M3 12h18v4H3z","M5 16v4M19 16v4"],
  recovery:["M3 12a9 9 0 1 0 2.6-6.4L3 8","M3 3v5h5","M12 8v4l3 2"],
  physio:["M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z","M12 7.5v9M7.5 12h9"],
  massage:["M8 12V5.5a1.5 1.5 0 0 1 3 0V11","M11 10.5V4a1.5 1.5 0 0 1 3 0v6.5","M14 10.5V5.5a1.5 1.5 0 0 1 3 0V13","M17 11.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1.5a6 6 0 0 1-5-2.7L4 15.5a1.5 1.5 0 0 1 2.5-1.6L8 16"],
  anderes:["M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z","M12 8v4.5l3 1.5"]
};
function actIcon(kd,size){return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="var(--k-${kd==="schule"||kd==="arbeit"?"schule":"well"})" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(ACT_IC[kd]||ACT_IC.anderes).map(x=>`<path d="${x}"/>`).join("")}</svg>`}
const ACT_INFO={sauna:"Hitzeschockproteine werden ab ca. 20 Minuten bei 90 °C aktiviert. Nicht am Tag vor dem Matchday (Dehydrierung und Salzverlust). Nur in gesundem Zustand, also nicht, wenn du angeschlagen bist. Die Sauna sofort verlassen, wenn du dich nicht gut fühlst."};
function actWarn(kd,k){if(kd!=="sauna")return "";const nx=state.plan[nextKey(k)],d=state.plan[k];
  if(nx&&nx.t==="spiel")return "Morgen ist Matchday: heute keine Sauna (Dehydrierung und Salzverlust).";
  if(d&&d.t==="spiel")return "Heute ist Matchday: keine Sauna vor dem Spiel.";return ""}
function actName(kd){const a=ACTS.find(x=>x[0]===kd);return a?a[1]:"Eintrag"}
function actsOf(d){return (d&&Array.isArray(d.act)?d.act:[]).map((a,i)=>{const st=toMin(a.s);if(st===null)return null;let en=toMin(a.e);if(en===null||en<=st)en=st+60;return {i,k:a.k,s:st,e:en,label:String(a.n||"").trim()||actName(a.k)}}).filter(Boolean).sort((a,b)=>a.s-b.s)}
function tzNames(d){return sessionsOf(d).map(x=>`${x.label} ${fmtTime(x.s)}–${fmtTime(x.e)}`).concat(actsOf(d).map(a=>`${a.label} ${fmtTime(a.s)}–${fmtTime(a.e)}`))}
const EXAMPLE={
  mo:{t:"mittel",ses:[{s:"18:00",e:"19:30",n:"Clubtraining"}],tr:"",s:{fruehstueck:"Protein-Birchermüesli",znueni:"Apfel",mittag:"Couscous mit Gemüse",vor:"Banane",nach:"Schokoladenmilch",abend:"Spaghetti Bolognese oder Hörnli mit Ghackets, evtl. Apfelmus"}},
  di:{t:"intensiv",ses:[{s:"18:30",e:"20:30",n:"Selektion"}],tr:"",s:{fruehstueck:"Vollkornbrot mit Butter und Konfi, Frucht + Proteinshake",znueni:"Skyr mit Frucht",mittag:"Linsendal mit Reis",vor:"Sandwich mit Fleisch und/oder Käse",nach:"Schokoladenmilch und Sandwich",abend:"Reis mit Poulet und Gemüse"}},
  mi:{t:"leicht",ses:[],tr:"",s:{fruehstueck:"Pfannen-Oats mit Beeren und Skyr",znueni:"Frucht und eine Handvoll Nüsse",mittag:"Quinoa mit Gemüse oder Quinoa-Salat",vor:"Apfel",nach:NONE,abend:"Gemüsecurry mit Reis"}},
  do:{t:"mittel",ses:[{s:"18:00",e:"19:30",n:"Clubtraining"}],tr:"",s:{fruehstueck:"Vollkornbrot mit Bündnerfleisch, Philadelphia und Gurken",znueni:"Mandarine/Clementine",mittag:"Reis mit Poulet und Gemüse",vor:"Getreidewaffeln (Mais, Reis, Amaranth usw.)",nach:"Proteinshake",abend:"Couscous mit Gemüse"}},
  fr:{t:"leicht",ses:[],tr:"Tag vor dem Spiel",s:{fruehstueck:"Vollkornbrot mit Avocado und Eiern",znueni:"Skyr mit Frucht",mittag:"Gemüsecurry mit Reis",vor:"Birne",nach:NONE,abend:"Pasta mit Tomatensauce"}},
  sa:{t:"spiel",ses:[{s:"10:00",e:"11:30",n:"Turnier Spiel 1"},{s:"14:00",e:"15:30",n:"Turnier Spiel 2"}],tr:"",s:{fruehstueck:"Zopf mit Konfi oder Honig",znueni:"Banane",mittag:"Reis mit Poulet und Gemüse",vor:"Banane",nach:"Schokoladenmilch und Sandwich",abend:"Spaghetti Bolognese oder Hörnli mit Ghackets, evtl. Apfelmus"}},
  so:{t:"leicht",ses:[],tr:"Erholung",s:{fruehstueck:"Protein-Birchermüesli",znueni:NONE,mittag:"Linsendal mit Reis",vor:"Frucht und eine Handvoll Nüsse",nach:NONE,abend:"Quinoa mit Gemüse oder Quinoa-Salat"}}
};
const KEY="u15-ernaehrungswoche-v2";
let state=load();
(function migrateNames(){const RN={"Zopf mit Konfi oder Honig, etwas Käse, Banane":"Zopf mit Konfi oder Honig","Reis mit Tofu oder Ei und Gemüse":"Reis mit Tofu und Gemüse","Joghurt mit Frucht":"Skyr mit Frucht","Darvida mit Käse":"Darvida","Sandwich mit Schinken und Käse":"Sandwich mit Fleisch und/oder Käse","Reiswaffeln":"Getreidewaffeln (Mais, Reis, Amaranth usw.)","Getreideriegel":"Riegel","Schokoladenmilch und Brötli":"Brötli"};let ch=false;
  const DEL=["Ruchbrot mit Käse","Rüebli-Sticks und Käse","Banane + Brot mit Honig","Sandwich mit Käse","Trinkjoghurt","Quark mit Früchten","Zwischen den Spielen: Banane, Brot mit Honig, Dörrfrüchte","Trinkjoghurt und Frucht","Sandwich mit Schinken oder Käse"];
  Object.values(state.plan||{}).forEach(d=>Object.keys(d.s||{}).forEach(k=>{if(DEL.includes(d.s[k])){d.s[k]="";ch=true}}));
  if(state.hidden){const n=state.hidden.length;state.hidden=state.hidden.filter(x=>!DEL.includes(x));if(state.hidden.length!==n)ch=true}
  Object.values(state.plan||{}).forEach(d=>Object.keys(d.s||{}).forEach(k=>{if(RN[d.s[k]]){d.s[k]=RN[d.s[k]];ch=true}}));
  if(state.hidden)state.hidden=state.hidden.map(n=>{if(RN[n]){ch=true;return RN[n]}return n});
  if(ch)save()})();
const menu={day:null,sub:null};
let activeDay=(()=>{const d=new Date().getDay();return DAYS[(d+6)%7][0]})();

function clone(o){return JSON.parse(JSON.stringify(o))}
function load(){
  try{const raw=localStorage.getItem(KEY);if(raw){const s=JSON.parse(raw);if(s&&(s.plan||(Array.isArray(s.plans)&&s.plans.length)))return s}}catch(e){}
  return {name:"",plan:clone(EXAMPLE),custom:{}};
}
function uid(){return Math.random().toString(36).slice(2,9)}
function activePlan(){return (state.plans||[]).find(p=>p.id===state.active)}
function ensurePlans(){
  if(Array.isArray(state.plans)&&state.plans.length&&activePlan())return;
  const p={id:uid(),name:state.name||"",plan:state.plan,veg:!!state.veg,sleepWeek:state.sleepWeek||null};
  state.plans=[p];state.active=p.id;
}
function syncActive(){const a=activePlan();if(a){a.name=state.name||"";a.plan=state.plan;a.veg=!!state.veg;a.kg=state.kg||null;a.sleepWeek=state.sleepWeek||null;a.food=state.food!==false}}
function prevKey(k){return DAYS[(DAYS.findIndex(x=>x[0]===k)+6)%7][0]}
function dayName(k){return DAYS.find(x=>x[0]===k)[1]}
/* Mealprep: Zmittag = Reste vom Znacht am Vorabend */
function syncMP(){if(!state.plan)return;DAYS.forEach(([k])=>{const d=state.plan[k];if(d&&d.mp){const p=state.plan[prevKey(k)];d.s.mittag=(p&&p.s.abend)||""}})}
function mpAll(){return DAYS.every(([k])=>state.plan[k]&&state.plan[k].mp)}
function renderMPBtn(){const b=document.getElementById("mpBtn");if(!b)return;const on=mpAll(),some=DAYS.some(([k])=>state.plan[k]&&state.plan[k].mp);
  b.setAttribute("aria-pressed",on);b.textContent=on?"🍱 Mealprep: an":some?"🍱 Mealprep: teilweise":"🍱 Mealprep"}
function renderVegBtn(){const b=document.getElementById("vegBtn");if(b){b.setAttribute("aria-pressed",!!state.veg);b.textContent=state.veg?"🌱 Vegetarisch: an":"🌱 Vegetarisch"}const c=document.getElementById("vegToggle");if(c)c.checked=!!state.veg}
function save(){syncMP();if(Array.isArray(state.plans))syncActive();try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}cloudSave();if(window.czSendHook)window.czSendHook()}
/* Nur in Claude: Pläne zusätzlich in der Datenbank des Artifacts speichern (geräteübergreifend).
   Auf GitHub Pages gibt es window.claude nicht – dort bleibt alles im Browser. */
var cloud=null,cloudReady=false,cloudT=null,cloudLast="";
function cloudSave(){if(!cloud||!cloudReady)return;clearTimeout(cloudT);cloudT=setTimeout(async()=>{
  const j=JSON.stringify(state);if(j===cloudLast)return;
  if(j.length>400000){flash("Zu viele Daten für den Claude-Speicher – im Browser gespeichert.");return}
  try{await cloud.doc("coach/main").set({j,at:Date.now()});cloudLast=j}catch(e){}},800)}
async function cloudInit(){
  if(!(window.claude&&window.claude.use))return;let db=null;try{db=await window.claude.use("db")}catch(e){}if(!db)return;cloud=db;
  try{const m=await db.doc("coach/main").get();
    if(m.exists){const main=JSON.parse(m.data().j);if(main&&Array.isArray(main.plans)&&main.plans.length){state=main;ensurePlans();loadActive();cloudLast=JSON.stringify(state);
      try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}refreshAll()}}
    cloudReady=true;if(!m.exists)cloudSave();
    /* Pläne, die Claude für dich abgelegt hat */
    const inbox=await db.collection("inbox").get();state.imported=state.imported||{};
    for(const d of inbox.docs){const c=codeFrom("#plan="+String((d.data()||{}).code||""));if(c&&!state.imported[c])await importCode(c)}
  }catch(e){cloudReady=true}}
function isMeat(cat,name){return OPTIONS[cat].some(o=>o.n===name&&o.m)}
function isHidden(name){return (state.hidden||[]).includes(name)}
function isFav(name){return !!name&&(state.fav||[]).includes(name)}
function optionsFor(cat){return OPTIONS[cat].filter(o=>!(state.veg&&o.m)&&!isHidden(o.n)).concat((state.custom[cat]||[]).map(n=>({n,custom:true})))}
function detailFor(cat,name){const o=optionsFor(cat).find(x=>x.n===name);const tg=typeof dishTags==="function"?dishTags(name):"";return [o&&o.d?o.d:"",tg,typeof nutLine==="function"?nutLine(name,cat):""].filter(Boolean).join(" ")}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}

const ICONS={
  spiel:["M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z","m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z","M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0","M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"],
  intensiv:[{"d":"M14.6 1.4a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 1 0 0-4.2z","f":1},"M13 6.6 9.5 12","M12.6 7.6 11.6 10.6 13.4 12.6","M12.6 7.6 14.8 10 15 14.6","M9.5 12 12.6 15.4 12 20.8","M9.5 12 6.8 16 2.6 18.4","M12.4 11.4 20 20.6","M20 20.6c.8.5 1.8.4 2.8-.4","M1.5 5.5h4","M1 8.5h5","M2 11.5h3.5"],
  ganztag:[{"d":"M14.6 1.4a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 1 0 0-4.2z","f":1},"M13 6.6 9.5 12","M12.6 7.6 11.6 10.6 13.4 12.6","M12.6 7.6 14.8 10 15 14.6","M9.5 12 12.6 15.4 12 20.8","M9.5 12 6.8 16 2.6 18.4","M12.4 11.4 20 20.6","M20 20.6c.8.5 1.8.4 2.8-.4","M1.5 5.5h4","M1 8.5h5","M2 11.5h3.5","M21 1.5l-2.2 3.3h2.6l-2.2 3.3"],
  mittel:[{"d":"M14.6 1.4a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 1 0 0-4.2z","f":1},"M13 6.6 9.5 12","M12.6 7.6 11.6 10.6 13.4 12.6","M12.6 7.6 14.8 10 15 14.6","M9.5 12 12.6 15.4 12 20.8","M9.5 12 6.8 16 2.6 18.4","M12.4 11.4 20 20.6","M20 20.6c.8.5 1.8.4 2.8-.4"],
  leicht:["M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3", "M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z", "M4 18v2", "M20 18v2", "M12 4v9"]
};
function icon(t,size){return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="var(--t-${t})" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[t].map(d=>typeof d==="string"?`<path d="${d}"/>`:`<path d="${d.d}" fill="var(--t-${t})" stroke="none"/>`).join("")}</svg>`}
function plateSVG(p,type){
  const c=["var(--t-leicht)","var(--t-mittel)","var(--t-intensiv)"];
  let a=-Math.PI/2,out="";
  p.forEach((f,i)=>{const b=a+f*2*Math.PI;const x1=22+20*Math.cos(a),y1=22+20*Math.sin(a),x2=22+20*Math.cos(b),y2=22+20*Math.sin(b);
    out+=`<path d="M22 22 L${x1.toFixed(2)} ${y1.toFixed(2)} A20 20 0 ${f>.5?1:0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z" fill="${c[i]}" stroke="var(--surface)" stroke-width="1.5"/>`;a=b});
  return `<svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">${out}</svg>`;
}
function renderPlates(){
  const el=document.getElementById("plates");
  el.innerHTML=Object.entries(TYPES).map(([k,t])=>
    `<span class="lchip" title="${esc(t.h)}"><span class="ticon sm" data-t="${k}">${icon(k,15)}</span>${t.n}</span>`).join("")+
    `<span class="lchip plain"><b>Jeden Tag:</b> mind. 8 h Schlaf · 2 l Wasser</span>`;
}

const SHORT={fruehstueck:"Frühstück",znueni:"Znüni",mittag:"Zmittag",vor:"Zvieri",abend:"Znacht",nach:"Nach Training"};
/* Mehrere Snacks: zusätzliche Gerichte in d.x[slot] */
/* Auswahl-Liste: Favoriten zuerst */
function optList(list,sel){const hs=(a,b)=>healthOf(b.n)-healthOf(a.n);const f=list.filter(o=>isFav(o.n)).sort(hs),r=list.filter(o=>!isFav(o.n)).sort(hs);
  const one=o=>`<option value="${esc(o.n)}"${sel(o)?" selected":""}>${isFav(o.n)?"♥ ":""}${esc(o.n)}${o.custom?" ★":""}</option>`;
  return f.length?`<optgroup label="Favoriten">${f.map(one).join("")}</optgroup><optgroup label="Alle Gerichte">${r.map(one).join("")}</optgroup>`:r.map(one).join("")}
function extrasOf(k,sk){const d=state.plan[k];return (d&&d.x&&Array.isArray(d.x[sk]))?d.x[sk]:[]}
function fullDish(k,sk){const v=state.plan[k].s[sk]||"";return [v].concat(extrasOf(k,sk)).filter(Boolean).join(" + ")}
function extraChips(k,sk,pre){const x=extrasOf(k,sk);if(!x.length)return "";
  return `<div class="xchips">${x.map((n,i)=>`<span class="xchip">+ ${esc(n)}<button type="button" id="${pre}xdel-${k}-${sk}-${i}" data-xdel="${k}|${sk}|${i}" aria-label="${esc(n)} entfernen" title="Entfernen">×</button></span>`).join("")}</div>`}
function extraAdd(k,sk,pre){if(!SNACKS.includes(sk))return "";const have=new Set([state.plan[k].s[sk]].concat(extrasOf(k,sk)));
  return `<span class="minibtn addx">＋<select id="${pre}xadd-${k}-${sk}" data-xadd="${k}|${sk}" aria-label="Weiteren Snack hinzufügen" title="Weiteren Snack hinzufügen"><option value="" selected>Weiteren Snack wählen …</option>${optList(optionsFor(sk).filter(o=>!have.has(o.n)),()=>false)}</select></span>`}
function bmTag(k,sk,v){const d=state.plan[k];if(!d.mp)return "";const t=x=>`<span class="mptag">🍱 ${x}</span>`;
  if(sk==="fruehstueck"&&v===BM){const pv=state.plan[prevKey(k)],nx=state.plan[nextKey(k)];
    if(pv.mp&&pv.s.fruehstueck===BM&&!(state.plan[prevKey(prevKey(k))].s.fruehstueck===BM&&state.plan[prevKey(prevKey(k))].mp))return t(`Vom ${dayName(prevKey(k))} vorbereitet`);
    const more=[];if(nx.mp&&nx.s.fruehstueck===BM)more.push(`Frühstück am ${dayName(nextKey(k))}`);
    ["vor","nach"].forEach(x=>{if(d.s[x]===BMS)more.push(x==="vor"?"Zvieri":"Snack nach dem Training")});
    return more.length?t(`Am Vorabend mehr machen, reicht auch für: ${more.join(" und ")}`):""}
  if((sk==="vor"||sk==="nach")&&v===BMS&&d.s.fruehstueck===BM)return t("Aus der Frühstücksportion");
  return ""}
function dishPick(id,k,sk,v,label,big){
  const opts=optionsFor(sk),mp=sk==="mittag"&&!!state.plan[k].mp,known=mp||!v||opts.some(o=>o.n===v),pk=prevKey(k);
  const mpOpt=sk==="mittag"?`<option value="__mp__"${mp?" selected":""}>🍱 Reste vom Znacht am ${dayName(pk)}</option>`:"";
  const tag=mp?`<span class="mptag">🍱 Reste vom Znacht am ${dayName(pk)}</span>`:sk==="abend"&&state.plan[nextKey(k)].mp&&v?`<span class="mptag">🍱 1 Portion mehr kochen für Zmittag am ${dayName(nextKey(k))}</span>`:bmTag(k,sk,v);
  return `<span class="dishpick${big?" big":""}${v?"":" empty"}${mp?" mp":""}"><span class="dishname" aria-hidden="true">${v?esc(v):mp?"Znacht am Vorabend noch leer":"Gericht wählen"}${tag}</span><select id="${id}" data-day="${k}" data-slot="${sk}" aria-label="${esc(label)}${v?": "+esc(v):""}${mp?" (Reste vom Vorabend)":""}">
    <option value=""${v||mp?"":" selected"}>– keine –</option>${mpOpt}${optList(opts,o=>o.n===v&&!mp)}${known?"":`<option value="${esc(v)}" selected>${esc(v)}</option>`}<option value="__add__">＋ Eigenes Gericht hinzufügen …</option>
  </select></span>`;
}
function renderTabs(){
  document.getElementById("daytabs").innerHTML=DAYS.map(([k,,s])=>
    `<button type="button" data-tab="${k}" aria-pressed="${k===activeDay}">${s}</button>`).join("");
}

function renderFood(){const on=state.food!==false;document.body.classList.toggle("nofood",!on);const b=document.getElementById("foodBtn");if(b){b.setAttribute("aria-pressed",on);b.textContent=on?"🍽 Essen anzeigen":"🍽 Essen ausgeblendet"}}
function renderTable(){renderFood();syncMP();renderMPBtn();renderVegBtn();if(typeof renderPlBtn==="function")renderPlBtn();renderWeekTable();if(typeof renderToday==="function")renderToday()}
function dinnerSeg(k,d,id){
  return `<div class="seg" role="group" aria-label="Nachtessen"><button type="button" id="${id}-vor" data-dinner="${k}|vor" aria-pressed="${d.dinner==="vor"}">vor Training</button><button type="button" id="${id}-nach" data-dinner="${k}|nach" aria-pressed="${d.dinner!=="vor"}">nach Training</button></div>`;
}
function wakeFor(k){ensureSleep();const i=DAYS.findIndex(x=>x[0]===k);const w=toMin(state.sleepWeek[DAYS[(i+6)%7][0]].wake);return w===null?390:w}
/* Dauer → Höhe: 0,75 px pro Minute, damit lange Blöcke (Schule, Arbeit) sichtbar länger sind */
function durStyle(x,minH){const a=toMin(x.s),b=toMin(x.e);if(a==null||b==null||b<=a)return minH?` style="min-height:${minH}px"`:"";return ` style="min-height:${Math.max(Math.round(Math.min(b-a,720)*0.75),minH||0)}px"`}
/* Mahlzeiten zu- und aufklappen: Grundeinstellung für alle (state.mealsOpen) plus einzelne Ausnahmen */
const mealFlip=new Set();
function mealOpen(k,sk){const flip=mealFlip.has(k+"|"+sk);return state.mealsOpen?!flip:flip}
function renderMealsBtn(){const b=document.getElementById("mealsBtn");if(!b)return;b.textContent=state.mealsOpen?"▴ Alle Mahlzeiten zuklappen":"▾ Alle Mahlzeiten aufklappen";b.setAttribute("aria-pressed",!!state.mealsOpen)}
function miniMeal(k,sk,t,n,L,style){const d=state.plan[k],sn=SLOTS.find(x=>x[0]===sk)[1],val=d.s[sk]||NONE,ex=extrasOf(k,sk),it={t};
  return `<div class="witem meal mini${style?" inblock":""}" data-time="${it.t}"${style||""}><button type="button" class="mmini" id="mm-${k}-${sk}" data-mtog="${k}|${sk}" aria-expanded="false" aria-label="${esc(sn)} ${esc(n)} um ${fmtTime(it.t)}: ${esc(val||"nichts gewählt")}. Aufklappen" title="${esc(val||"")}">
        <span class="mmt">${fmtTime(it.t)}</span><span class="mml">${esc(L[sk]||SHORT[sk]||sn)}</span><span class="mmd">${val?esc(val.split(" (")[0])+(ex.length?` <span class="mmx">+${ex.length}</span>`:""):"–"}</span><span class="mmc" aria-hidden="true">▸</span></button></div>`}
/* Mahlzeit fällt in einen Block (Schule, Arbeit, Training)? Dann klein im Block anzeigen, an der passenden Höhe */
function nestMeals(k,blocks,meals){const res=new Map(),last={};meals.slice().sort((x,y)=>x.t-y.t).forEach(m=>{if(mealOpen(k,m.sk))return;
    const b=blocks.find(b=>m.t>b.s&&m.t<b.e);if(!b)return;const h=Math.round(Math.min(b.e-b.s,720)*0.75);
    /* passt die kleine Zeile in den Block (unter Name und Zeit)? Sonst bleibt sie hinter dem Block */
    const floor=Math.max(58,(last[b.key]??-99)+38);let top=Math.max(Math.round((m.t-b.s)*0.75),floor);if(top+36>h)top=h-36;if(top<floor)return;
    last[b.key]=top;m.top=top;m.nested=true;if(!res.has(b.key))res.set(b.key,[]);res.get(b.key).push(m)});return res}
function nestLayout(k,list,b,n,L){if(!list||!list.length)return {html:"",minH:0};
  return {html:list.map(m=>miniMeal(k,m.sk,m.t,n,L,` style="top:${m.top}px"`)).join(""),minH:0}}
function renderWeekTable(){renderMealsBtn();
  const t=document.getElementById("week");ensureSleep();const sw=matchWarnings();
  t.innerHTML=DAYS.map(([k,n],di)=>{
    const d=state.plan[k];if(!Array.isArray(d.ses))d.ses=[];
    const {T,H,L,R}=planTimes(k,wakeFor(k));
    const items=[];
    SLOTS.forEach(([sk],o)=>items.push({t:T[sk],o,kind:"meal",sk}));
    d.ses.forEach((x,i)=>{const st=toMin(x.s);items.push({t:st===null?2000+i:st,o:-1,kind:"ses",i})});
    if(!Array.isArray(d.act))d.act=[];
    d.act.forEach((x,i)=>{const st=toMin(x.s);items.push({t:st===null?2100+i:st,o:-2,kind:"act",i})});
    /* gleiche Uhrzeit: Mahlzeit vor dem Block (z. B. Schokomilch 13:40 vor Schule ab 13:40) */
    items.sort((a,b)=>a.t-b.t||(b.kind==="meal")-(a.kind==="meal")||a.o-b.o);
    const blocks=items.filter(it=>it.kind!=="meal").map(it=>{const x=it.kind==="act"?d.act[it.i]:d.ses[it.i],a=toMin(x.s),e=toMin(x.e);return a!=null&&e!=null&&e-a>=45?{key:it.kind+it.i,s:a,e}:null}).filter(Boolean);
    const nest=nestMeals(k,blocks,items.filter(it=>it.kind==="meal"));
    const lay={};blocks.forEach(b=>lay[b.key]=nestLayout(k,nest.get(b.key),b,n,L));const NL={html:"",minH:0};
    const body=items.filter(it=>!it.nested).map(it=>{
      if(it.kind==="act"){const x=d.act[it.i],st=toMin(x.s);
        return `<div class="witem act" data-k="${x.k}" data-time="${it.t}"><div class="wbody"${durStyle(x,(lay["act"+it.i]||NL).minH)}><div class="whead">${actIcon(x.k,16)}
          <input type="text" class="sesname" id="tactn-${k}-${it.i}" data-act="${k}|${it.i}|n" value="${esc(x.n||"")}" placeholder="${esc(actName(x.k))}" aria-label="Name ${esc(actName(x.k))}">
          <select class="daymv" id="dmv-act-${k}-${it.i}" data-daymv="${k}|act|${it.i}" aria-label="Auf einen anderen Tag verschieben" title="Auf einen anderen Tag verschieben">${DAYS.map(([dk,dn])=>`<option value="${dk}"${dk===k?" selected":""}>${dn.slice(0,2)}</option>`).join("")}</select>${st===null?"":`<button type="button" class="draghandle" id="dha-${k}-${it.i}" data-drag="${k}|act|${it.i}" aria-label="${esc(actName(x.k))} verschieben, auch mit Pfeiltasten" title="Ziehen zum Verschieben">⠿</button>`}</div>
          <div class="trow"><span class="tpick"><span class="tshow" aria-hidden="true">${x.s?esc(x.s):"--:--"}</span><input type="time" class="tedit" id="tact-${k}-${it.i}-s" data-act="${k}|${it.i}|s" value="${esc(x.s||"")}" aria-label="Start ${n}"></span><span aria-hidden="true">–</span><span class="tpick"><span class="tshow" aria-hidden="true">${x.e?esc(x.e):"--:--"}</span><input type="time" class="tedit" id="tact-${k}-${it.i}-e" data-act="${k}|${it.i}|e" value="${esc(x.e||"")}" aria-label="Ende ${n}"></span>
          <button type="button" class="xbtn" id="tactdel-${k}-${it.i}" data-actdel="${k}|${it.i}" aria-label="Eintrag entfernen" title="Entfernen">×</button></div>
          ${actWarn(x.k,k)?`<div class="detail warn">${esc(actWarn(x.k,k))}</div>`:""}
          ${ACT_INFO[x.k]?`<details class="info detail"><summary>Info</summary>${esc(ACT_INFO[x.k])}</details>`:""}
          ${(lay["act"+it.i]||NL).html}
        </div></div>`}
      if(it.kind==="ses"){const x=d.ses[it.i],st=toMin(x.s);
        return `<div class="witem train" data-t="${d.t||"mittel"}" data-time="${it.t}"><div class="wbody"${durStyle(x,(lay["ses"+it.i]||NL).minH)}><div class="whead">${icon(d.t||"mittel",16)}
          <input type="text" class="sesname" id="tsesn-${k}-${it.i}" data-ses="${k}|${it.i}|n" data-pre="t" value="${esc(x.n||"")}" placeholder="${esc(sesLabel(d.t,st))}" aria-label="Name der Einheit">
          <select class="daymv" id="dmv-ses-${k}-${it.i}" data-daymv="${k}|ses|${it.i}" aria-label="Auf einen anderen Tag verschieben" title="Auf einen anderen Tag verschieben">${DAYS.map(([dk,dn])=>`<option value="${dk}"${dk===k?" selected":""}>${dn.slice(0,2)}</option>`).join("")}</select>${st===null?"":`<button type="button" class="draghandle" id="dhs-${k}-${it.i}" data-drag="${k}|ses|${it.i}" aria-label="Einheit verschieben, auch mit Pfeiltasten" title="Ziehen zum Verschieben">⠿</button>`}</div>
          <div class="trow"><span class="tpick"><span class="tshow" aria-hidden="true">${x.s?esc(x.s):"--:--"}</span><input type="time" class="tedit" id="tses-${k}-${it.i}-s" data-ses="${k}|${it.i}|s" data-pre="t" value="${esc(x.s||"")}" aria-label="Start ${n}"></span><span aria-hidden="true">–</span><span class="tpick"><span class="tshow" aria-hidden="true">${x.e?esc(x.e):"--:--"}</span><input type="time" class="tedit" id="tses-${k}-${it.i}-e" data-ses="${k}|${it.i}|e" data-pre="t" value="${esc(x.e||"")}" aria-label="Ende ${n}"></span>
          <button type="button" class="xbtn" id="tsesdel-${k}-${it.i}" data-sesdel="${k}|${it.i}" data-pre="t" aria-label="Einheit entfernen" title="Entfernen">×</button></div>
          ${gymLink(x)}
          ${(lay["ses"+it.i]||NL).html}
        </div></div>`}
      const sk=it.sk,sn=SLOTS.find(x=>x[0]===sk)[1],val=d.s[sk]||NONE,rec=recipeFor(sk,val);
      if(!mealOpen(k,sk))return miniMeal(k,sk,it.t,n,L);
      return `<div class="witem meal" data-time="${it.t}"><div class="wbody"><div class="whead"><button type="button" class="mclose" id="mc-${k}-${sk}" data-mtog="${k}|${sk}" aria-expanded="true" aria-label="${esc(sn)} zuklappen" title="Zuklappen">▾</button><span class="tpick wtime"><span class="tshow" aria-hidden="true">${fmtTime(it.t)}</span><input type="time" class="tedit" id="mt-${k}-${sk}" data-mtime="${k}|${sk}" value="${fmtTime(it.t)}" aria-label="Uhrzeit ${sn} ändern" title="Uhrzeit ändern"></span>
        <span class="wlabel" title="${esc(L[sk]||sn)}">${esc(L[sk]||SHORT[sk]||sn)}</span><button type="button" class="draghandle" id="dh-${k}-${sk}" data-drag="${k}|${sk}" aria-label="${sn} verschieben, auch mit Pfeiltasten" title="Ziehen zum Verschieben">⠿</button></div>
        ${dishPick(`sel-${k}-${sk}`,k,sk,val,`${sn} ${n}`)}${val&&SC[val]?`<div class="wscore" title="Kohlenhydrate · Protein · Fett · Gesundheit (je von 5). Grün = günstig, rot = ungünstig">${(()=>{const g=goodOf(val),r=SC[val];const a=allScores(val);return [["Carbs",0],["P",1],["F",2],["Vit",4],["Ball",5],["Zusatzzucker",6],["Gesund",3]].filter(([,i])=>a[i]!=null).map(([l,i])=>`<span class="g" style="${gcol(g[i])}">${l} ${a[i]}${l==="Gesund"?"/5":""}</span>`).join(" · ")})()}</div>`:""}${extraChips(k,sk,"w")}
        ${state.veg&&isMeat(sk,val)?`<div class="detail warn">Nicht vegetarisch, bitte ersetzen.</div>`:isHidden(val)?`<div class="detail warn">Ausgeblendet, bitte ersetzen.</div>`:""}
        <div class="wacts"><button type="button" class="minibtn" id="rr-${k}-${sk}" data-reroll="${k}|${sk}" aria-label="Anderer Vorschlag: ${sn} ${n}" title="Anderer Vorschlag">↻</button>${extraAdd(k,sk,"w")}${rec?`<button type="button" class="minibtn" data-recipe="${esc(rec)}">Rezept</button>`:""}</div>
      </div></div>`;
    }).join("");
    const v=state.sleepWeek[k],nt=nightOf(k),nx=DAYS[(di+1)%7];
    return `<div class="daycol${k===activeDay?" active":""}" data-day="${k}">
      <div class="dayhead"><span class="dayname">${n}</span>
        <button type="button" class="typebtn" id="typebtn-${k}" data-t="${d.t}" data-typemenu="${k}" aria-haspopup="dialog" aria-expanded="${menu.day===k}" aria-label="Tagestyp ${n}: ${typeName(d)||"nicht gewählt"}"><span>${typeName(d)||"Tagestyp wählen"}</span><span class="caret">▾</span></button>
        ${protPill(k)}
        <input type="text" class="trainfield" id="train-${k}" data-train="${k}" value="${esc(d.tr||"")}" placeholder="Notizen" aria-label="Notizen ${n}">
        <button type="button" class="addentry" id="tadd-${k}" data-addentry="${k}">＋ Eintrag</button>
      </div>
      <div class="dayitems" data-wk="${k}">${body}</div>
      <div class="sleepcell" data-night="${k}" data-level="${nt?nt.level:"leer"}" aria-current="${k===sleepSel}">
        <span class="wlabel">Schlaf</span>
        <label class="slabel" for="bed-${k}">Schlafen</label>
        <input type="time" id="bed-${k}" data-sleep="${k}" data-f="bed" value="${esc(v.bed||"")}">
        <label class="slabel" for="wake-${k}">Aufstehen (${nx[2]})</label>
        <input type="time" id="wake-${k}" data-sleep="${k}" data-f="wake" value="${esc(v.wake||"")}">
        <span class="ndur" id="dur-${k}">${nt?fmtShort(nt.dur):"–"}</span>
        <span class="nwarn" id="warn-${k}">${sw[k]?`Vor dem Matchday am ${sw[k].join(" und ")}: mind. 8 h`:""}</span>
      </div>
    </div>`;
  }).join("");
}

function renderCustom(){
  document.getElementById("addCat").innerHTML=SLOTS.map(([k,n])=>`<option value="${k}">${n}</option>`).join("");
  const chips=[];
  SLOTS.forEach(([k,n])=>(state.custom[k]||[]).forEach((c,i)=>chips.push(
    `<span class="chip">${esc(n)}: ${esc(c)} <button type="button" data-rm="${k}|${i}" aria-label="${esc(c)} entfernen">×</button></span>`)));
  document.getElementById("customChips").innerHTML=chips.length?chips.join(""):`<span class="empty">Noch keine eigenen Optionen. Sie erscheinen mit ★ in der Auswahl.</span>`;
}

function planText(){
  const lines=[];
  lines.push("Ernährungswoche"+(state.name?" – "+state.name:"")+(state.veg?" (vegetarisch)":""));
  lines.push("Jeden Tag: mind. 8 h Schlaf, mind. 2 l Wasser ausserhalb des Trainings");
  DAYS.forEach(([k,n])=>{
    const d=state.plan[k];
    lines.push("");
    {const info=[typeName(d)].concat(tzNames(d),d.tr?[d.tr]:[]).filter(Boolean);lines.push(info.length?`${n} (${info.join(", ")})`:n)}
    SLOTS.forEach(([sk,sn])=>{const v=fullDish(k,sk);if(v)lines.push(`• ${sn}: ${v}${sk==="mittag"&&d.mp?" (Reste vom Vorabend)":""}`)});
  });
  return lines.join("\n");
}
function renderText(){document.getElementById("planText").value=planText()}

function renderAll(){renderTabs();renderTable();renderCustom();renderText();if(document.getElementById("sleepResult")&&typeof sleepSel!=="undefined")renderNights()}

function flash(msg){const s=document.getElementById("status");s.textContent=msg;clearTimeout(flash.t);flash.t=setTimeout(()=>s.textContent="",2500)}

document.addEventListener("change",e=>{
  const te=e.target.closest&&e.target.closest("[data-mtime],[data-itime]");
  if(te){clearTimeout(teTimer);teTimer=setTimeout(()=>commitTime(te),1500);return}
  const el=e.target;
  if(el.dataset.train){renderToday();return}
  if(el.dataset.tick){const lg=ensureLog(dkey(hDate));if(el.dataset.tick==="sleep")lg.s=el.checked;else lg.m[el.dataset.tick]=el.checked;pruneLog();save();renderToday();const a=document.getElementById(el.id);if(a)a.focus();return}
  if(el.id==="vegToggle"){state.veg=el.checked;save();renderTable();renderText();renderLikes();return}
  if(el.dataset.xadd){const [k,sk]=el.dataset.xadd.split("|"),d=state.plan[k];if(!el.value)return;d.x=d.x||{};(d.x[sk]=d.x[sk]||[]).push(el.value);
    save();renderTable();renderText();flash(`${el.value} dazu`);const a=document.getElementById(el.id);if(a)a.focus();return}
  if(el.dataset.slot&&el.value==="__add__"){const k=el.dataset.day,sk=el.dataset.slot;el.value=state.plan[k].mp&&sk==="mittag"?"__mp__":state.plan[k].s[sk]||"";openDish(k,sk,el.id);return}
  if(el.dataset.slot&&el.value==="__mp__"){const k=el.dataset.day;state.plan[k].mp=true;save();renderTable();renderText();flash(`Zmittag = Reste vom Znacht am ${dayName(prevKey(k))}`);const a=document.getElementById(el.id);if(a)a.focus();return}
  if(el.dataset.slot==="mittag")state.plan[el.dataset.day].mp=false;
  if(el.dataset.slot){state.plan[el.dataset.day].s[el.dataset.slot]=el.value;save();renderTable();renderText();
    const again=document.getElementById(el.id);if(again)again.focus()}
  else if(el.dataset.tmsub){const d=state.plan[menu.day];const sub=SUBS[menu.sub];d.t=menu.sub;const cur=new Set(d[sub.f]||[]);el.checked?cur.add(el.value):cur.delete(el.value);d[sub.f]=sub.l.map(([k])=>k).filter(k=>cur.has(k));save();renderTable();renderText();renderMenu();
    const again=document.getElementById(el.id);if(again)again.focus()}
});
document.addEventListener("input",e=>{
  const el=e.target;
  if(el.dataset.train){state.plan[el.dataset.train].tr=el.value;save();renderText()}
  if(el.id==="athlete"){state.name=el.value;save();renderText();renderPlanBar()}
  if(el.id==="kg"){const v=parseFloat(el.value);state.kg=v>=25&&v<=120?Math.round(v):null;save();renderTable()}
});
document.addEventListener("click",e=>{
  const tab=e.target.closest("[data-tab]");
  if(tab){activeDay=tab.dataset.tab;renderTabs();renderTable();return}
  const fb=e.target.closest("[data-fav]");
  if(fb){const n=fb.dataset.fav,on=!isFav(n),inLikes=!!fb.closest("#likeGroups"),fid=fb.id;
    state.fav=on?(state.fav||[]).concat([n]):(state.fav||[]).filter(x=>x!==n);save();renderLikes();renderTable();
    const again=fid?document.getElementById(fid):[...document.querySelectorAll("#likeGroups [data-fav]")].find(b=>b.dataset.fav===n);if(again&&(fid||inLikes))again.focus();
    flash(on?`„${n}“ ist jetzt ein Favorit`:`„${n}“ ist kein Favorit mehr`);return}
  const hb=e.target.closest("[data-hide]");
  if(hb){const n=hb.dataset.hide;state.hidden=(state.hidden||[]).concat([n]);state.fav=(state.fav||[]).filter(x=>x!==n);save();renderLikes();renderTable();flash(`„${n}“ ausgeblendet`);return}
  const ub=e.target.closest("[data-unhide]");
  if(ub){const n=ub.dataset.unhide;state.hidden=(state.hidden||[]).filter(x=>x!==n);save();renderLikes();renderTable();flash(`„${n}“ wieder eingeblendet`);return}
  const rb=e.target.closest("[data-recipe]");
  if(rb){openRecipe(rb.dataset.recipe,rb);return}
  const trig=e.target.closest("[data-typemenu]");
  if(trig){const k=trig.dataset.typemenu;if(menu.day===k){closeMenu(true)}else{menu.day=k;menu.tid=trig.id;menu.sub=state.plan[k].t||null;renderTable();renderMenu();const f=document.querySelector("#typemenu [aria-pressed=true]")||document.querySelector("#typemenu .tm-type");if(f)f.focus()}return}
  const tt=e.target.closest("[data-tmtype]");
  if(tt){const d=state.plan[menu.day];d.t=tt.dataset.tmtype;menu.sub=d.t;save();renderTable();renderText();renderMenu();const b=document.getElementById("tm-"+d.t);if(b)b.focus();return}
  if(e.target.closest("[data-tmclose]")){closeMenu(true);return}
  if(menu.day&&!e.target.closest("#typemenu")){closeMenu(false)}
  const rm=e.target.closest("[data-rm]");
  if(rm){const [k,i]=rm.dataset.rm.split("|");const name=state.custom[k][+i];state.custom[k].splice(+i,1);save();renderAll();flash(`„${name}“ entfernt`);return}
});
document.getElementById("addBtn").addEventListener("click",()=>{
  const cat=document.getElementById("addCat").value;const inp=document.getElementById("addText");const v=inp.value.trim();
  if(!v){flash("Bitte zuerst einen Namen eingeben.");inp.focus();return}
  if(optionsFor(cat).some(o=>o.n.toLowerCase()===v.toLowerCase())){flash("Diese Option gibt es schon.");return}
  (state.custom[cat]=state.custom[cat]||[]).push(v);save();inp.value="";renderAll();
  document.getElementById("addCat").value=cat;flash("Hinzugefügt");
});
document.getElementById("addText").addEventListener("keydown",e=>{if(e.key==="Enter")document.getElementById("addBtn").click()});
document.getElementById("copyBtn").addEventListener("click",()=>{
  const txt=planText();
  const fallback=()=>{const ta=document.getElementById("planText");ta.value=txt;ta.focus();ta.select();flash("Text markiert – jetzt kopieren.")};
  try{navigator.clipboard.writeText(txt).then(()=>flash("Plan kopiert"),fallback)}catch(err){fallback()}
});
let clearArmed=false;
document.getElementById("clearBtn").addEventListener("click",e=>{
  const b=e.currentTarget;
  if(!clearArmed){clearArmed=true;b.textContent="Wirklich alles leeren?";b.classList.add("warn");
    setTimeout(()=>{clearArmed=false;b.textContent="Plan leeren";b.classList.remove("warn")},4000);return}
  clearArmed=false;b.textContent="Plan leeren";b.classList.remove("warn");
  DAYS.forEach(([k])=>{const d=state.plan[k];d.t="";d.tr="";d.tz=[];d.sz=[];d.rz=[];d.ses=[];d.mt={};d.mp=false;d.x={};SLOTS.forEach(([sk])=>d.s[sk]=NONE)});
  save();renderAll();flash("Plan geleert");
});
let resetArmed=false;
document.getElementById("resetBtn").addEventListener("click",e=>{
  const b=e.currentTarget;
  if(!resetArmed){resetArmed=true;b.textContent="Wirklich zurücksetzen?";b.classList.add("warn");
    setTimeout(()=>{resetArmed=false;b.textContent="Beispielwoche wiederherstellen";b.classList.remove("warn")},4000);return}
  resetArmed=false;b.textContent="Beispielwoche wiederherstellen";b.classList.remove("warn");
  state.plan=clone(EXAMPLE);save();renderAll();flash("Beispielwoche wiederhergestellt");
});

/* Alle Gerichte / ausblenden */
function likeGroups(){
  const uniq=list=>{const seen=new Set();return list.filter(o=>!seen.has(o.n)&&seen.add(o.n))};
  const cu=ks=>ks.flatMap(k=>((state.custom||{})[k]||[]).map(n=>({n,custom:true})));
  return [["Frühstück",uniq(OPTIONS.fruehstueck.concat(cu(["fruehstueck"])))],["Mittag- und Nachtessen",uniq(HAUPT.concat(cu(MAINS)))],["Snacks",uniq(OPTIONS.znueni.concat(OPTIONS.vor,OPTIONS.nach,cu(SNACKS)))]];
}
function listSlot(n){return ["fruehstueck","znueni","vor","nach","mittag"].find(sk=>OPTIONS[sk].some(o=>o.n===n))||"znueni"}
function renderLikes(){
  document.getElementById("likeGroups").innerHTML=likeGroups().map(([title,list])=>{
    const on=list.filter(o=>!isHidden(o.n)),off=list.filter(o=>isHidden(o.n));
    return `<div class="likegroup"><h3>${title} <span class="empty">(${on.length}${on.filter(o=>isFav(o.n)).length?` · ${on.filter(o=>isFav(o.n)).length} ♥`:""})</span></h3><div class="chips">${on.slice().sort((a,b)=>isFav(b.n)-isFav(a.n)||healthOf(b.n)-healthOf(a.n)).map(o=>`<span class="chip${state.veg&&o.m?" meat":""}${isFav(o.n)?" fav":""}"><button type="button" class="favbtn" data-fav="${esc(o.n)}" aria-pressed="${isFav(o.n)}" aria-label="${esc(o.n)} als Favorit">${isFav(o.n)?"♥":"♡"}</button><span class="chipname">${esc(o.n)}${nutBadges(o.n,listSlot(o.n))}</span><button type="button" data-hide="${esc(o.n)}" aria-label="${esc(o.n)} ausblenden">×</button></span>`).join("")||`<span class="empty">Alles ausgeblendet.</span>`}</div>${off.length?`<div class="eyebrow">Ausgeblendet</div><div class="chips">${off.map(o=>`<span class="chip off">${esc(o.n)}<button type="button" data-unhide="${esc(o.n)}" aria-label="${esc(o.n)} wieder einblenden">+</button></span>`).join("")}</div>`:""}</div>`}).join("");
}

/* Rezepte */
const recipeModal=document.getElementById("recipeModal");let recipeReturn=null;
function renderRecipeList(){document.getElementById("recipeList").innerHTML=Object.entries(RECIPES).map(([n,r])=>`<button type="button" data-recipe="${esc(n)}">${esc(n)}<span>${r.z.length} Zutaten</span></button>`).join("")}
function openRecipe(name,from){const r=RECIPES[name];if(!r)return;recipeReturn=from||null;
  document.getElementById("recipeBody").innerHTML=`<div class="eyebrow">Rezept</div><h3 id="recipeTitle">${esc(name)}</h3><div class="eyebrow">Zutaten</div><ul>${r.z.map(z=>`<li>${esc(z)}</li>`).join("")}</ul><div class="eyebrow">Zubereitung</div>${r.st?`<ol class="recipesteps">${r.st.map(x=>`<li>${esc(x)}</li>`).join("")}</ol>`:`<p>${esc(r.a)}</p>`}`;
  recipeModal.hidden=false;recipeModal.querySelector(".modalclose").focus()}
function closeRecipe(){recipeModal.hidden=true;if(recipeReturn&&document.body.contains(recipeReturn))recipeReturn.focus()}
recipeModal.addEventListener("click",e=>{if(e.target===recipeModal||e.target.closest("[data-close-recipe]"))closeRecipe()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!recipeModal.hidden)closeRecipe()});
renderRecipeList();renderLikes();

/* Kaskaden-Menü für den Tagestyp */
const menuEl=document.getElementById("typemenu");
function subHTML(){
  const d=state.plan[menu.day];const sub=SUBS[menu.sub];
  if(!sub)return `<div class="empty">Wähle links einen Tagestyp.</div>`;
  return `<div class="eyebrow">${menu.sub==="spiel"?"Spielzeiten":menu.sub==="leicht"?"Recovery Session (optional)":"Trainingszeiten"} · ${TYPES[menu.sub].n}</div>
    <p class="tmhint">Uhrzeit eintragen, Morgen, Nachmittag oder Abend wird automatisch erkannt.</p>`+
    sesEditor(menu.day,"m")+`<button type="button" class="primary" data-tmclose="1">Fertig</button>`;
}
function renderMenu(){
  if(!menu.day){menuEl.hidden=true;return}
  const d=state.plan[menu.day];
  menuEl.innerHTML=`<div class="tm-types">${Object.entries(TYPES).map(([tk,tv])=>
    `<button type="button" class="tm-type${tk===menu.sub?" preview":""}" id="tm-${tk}" data-tmtype="${tk}" data-t="${tk}" aria-pressed="${tk===d.t}">${icon(tk,18)}${tv.n}<span class="arrow">›</span></button>`).join("")}</div>
    <div class="tm-sub" id="tmsub">${subHTML()}</div>`;
  menuEl.hidden=false;positionMenu();
}
function previewSub(tk){
  if(!menu.day||tk===menu.sub)return;menu.sub=tk;
  menuEl.querySelectorAll(".tm-type").forEach(b=>b.classList.toggle("preview",b.dataset.tmtype===tk));
  document.getElementById("tmsub").innerHTML=subHTML();
}
function positionMenu(){
  if(window.innerWidth<=520){menuEl.classList.add("sheet");menuEl.style.left="";menuEl.style.top="";return}
  menuEl.classList.remove("sheet");
  const trig=document.getElementById(menu.tid||("typebtn-"+menu.day));
  if(!trig||!trig.offsetParent){closeMenu(false);return}
  const r=trig.getBoundingClientRect();const w=menuEl.offsetWidth,h=menuEl.offsetHeight;
  let left=Math.max(16,Math.min(r.left,window.innerWidth-w-16));
  let top=r.bottom+4;if(top+h>window.innerHeight-8)top=r.top-h-4>8?r.top-h-4:window.innerHeight-h-8;
  menuEl.style.left=left+"px";menuEl.style.top=Math.max(8,top)+"px";
}
function closeMenu(focusTrigger){
  if(!menu.day)return;const k=menu.day;menu.day=null;menu.sub=null;menuEl.hidden=true;renderWeekTable();renderToday();
  const t=document.getElementById(menu.tid||("typebtn-"+k));menu.tid=null;if(t){t.setAttribute("aria-expanded","false");if(focusTrigger)t.focus()}
}
menuEl.addEventListener("pointerover",e=>{const b=e.target.closest("[data-tmtype]");if(b&&e.pointerType==="mouse"&&!menuEl.classList.contains("sheet"))previewSub(b.dataset.tmtype)});
menuEl.addEventListener("focusin",e=>{const b=e.target.closest("[data-tmtype]");if(b)previewSub(b.dataset.tmtype)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu.day)closeMenu(true)});
window.addEventListener("resize",()=>{if(menu.day)positionMenu()});
document.querySelector(".tablewrap").addEventListener("scroll",()=>{if(menu.day)positionMenu()});
window.addEventListener("scroll",()=>{if(menu.day)positionMenu()},{passive:true});

/* Schlafrechner: eine Nacht pro Tag (Abend des Tages bis Morgen des Folgetages) */
const SLEEP_TEXT={
  gruen:["Genug Schlaf","Sehr gut. Mit mindestens 8 Stunden Schlaf erholt sich dein Körper, und du bist bereit für Training und Spiel."],
  orange:["Etwas zu wenig","Das ist zu wenig Schlaf. Wenn es nur einmal vorkommt, ist das aber kein grosses Problem für deine Leistungsfähigkeit. Schau, dass du mindestens die 2 Nächte vor einem Spiel 8 Stunden oder mehr schläfst."],
  rot:["Viel zu wenig","Weniger als 7 Stunden Schlaf hat einen stark negativen Einfluss auf deine Leistungsfähigkeit, Lernfähigkeit, Konzentration, dein Muskelwachstum, dein Immunsystem und deine Erholung. Verletzungen können häufiger werden. Das solltest du unbedingt verhindern."]
};
function toMin(v){const m=/^(\d{1,2}):(\d{2})/.exec(v||"");return m?(+m[1])*60+(+m[2]):null}
function fmtDur(min){const h=Math.floor(min/60),m=min%60;return m?`${h} h ${m} min`:`${h} h`}
function fmtShort(min){const h=Math.floor(min/60),m=min%60;return m?`${h}:${String(m).padStart(2,"0")} h`:`${h} h`}
function fmtTime(min){min=((min%1440)+1440)%1440;return String(Math.floor(min/60)).padStart(2,"0")+":"+String(min%60).padStart(2,"0")}
function sleepLevel(d){return d>=480?"gruen":d>=420?"orange":"rot"}
function clearDefaultSleep(sw){
  if(!sw)return false;const def=k=>k==="fr"||k==="sa"?["23:00","08:00"]:["22:00","06:30"];
  if(DAYS.every(([k])=>sw[k]&&sw[k].bed===def(k)[0]&&sw[k].wake===def(k)[1])){DAYS.forEach(([k])=>sw[k]={bed:"",wake:""});return true}return false;
}
function nightOf(k){
  const n=(state.sleepWeek&&state.sleepWeek[k])||{};
  const bed=toMin(n.bed),wake=toMin(n.wake);
  if(bed===null||wake===null)return null;
  let dur=(wake-bed+1440)%1440;if(dur===0)dur=1440;
  return {bed,wake,dur,level:sleepLevel(dur)};
}
function nightLabel(i){return `${DAYS[i][2]} → ${DAYS[(i+1)%7][2]}`}
/* Nächte vor einem Matchday: die zwei Nächte, die am Matchday-Morgen bzw. am Vortag enden */
function matchWarnings(){
  const w={};
  DAYS.forEach(([k,n],i)=>{
    if(state.plan[k].t!=="spiel")return;
    [ (i+6)%7, (i+5)%7 ].forEach(j=>{const nt=nightOf(DAYS[j][0]);if(nt&&nt.dur<480)(w[DAYS[j][0]]=w[DAYS[j][0]]||[]).push(n)});
  });
  return w;
}
let sleepSel=null;
function ensureSleep(){
  if(!state.sleepWeek){
    const old=state.sleep||{};state.sleepWeek={};
    DAYS.forEach(([k])=>state.sleepWeek[k]={bed:"",wake:""});
  }
}
function renderSleepAvg(){
  const all=DAYS.map(([k])=>nightOf(k)).filter(Boolean);
  document.getElementById("sleepAvg").textContent=all.length?`Durchschnitt diese Woche: ${fmtDur(Math.round(all.reduce((a,b)=>a+b.dur,0)/all.length))} · ${all.filter(x=>x.level==="gruen").length} von ${all.length} Nächten mit mind. 8 h`:"";
}
function renderNights(){
  ensureSleep();
  if(sleepSel===null){let worst=null;DAYS.forEach(([k])=>{const nt=nightOf(k);if(nt&&(!worst||nt.dur<worst.dur))worst={k,dur:nt.dur}});sleepSel=worst?worst.k:"mo"}
  document.querySelectorAll(".sleepcell").forEach(c=>c.setAttribute("aria-current",String(c.dataset.night===sleepSel)));
  renderSleepAvg();renderSleepDetail();
}
function selectNight(k){if(k===sleepSel)return;sleepSel=k;document.querySelectorAll(".sleepcell").forEach(c=>c.setAttribute("aria-current",String(c.dataset.night===sleepSel)));renderSleepDetail()}
function renderSleepDetail(){
  const i=DAYS.findIndex(([k])=>k===sleepSel);const k=sleepSel;const nt=nightOf(k);const res=document.getElementById("sleepResult");
  document.getElementById("sleepNight").textContent=`Nacht ${DAYS[i][1]} auf ${DAYS[(i+1)%7][1]}`;
  if(!nt){res.dataset.level="leer";document.getElementById("sleepHours").textContent="–";document.getElementById("sleepTag").textContent="Noch leer";
    document.getElementById("sleepText").textContent="Gib ein, wann du schlafen gehst und wann du aufstehen musst.";document.getElementById("sleepHint").textContent="";document.getElementById("sleepFill").style.width="0";return}
  res.dataset.level=nt.level;
  document.getElementById("sleepHours").textContent=fmtDur(nt.dur);
  document.getElementById("sleepTag").textContent=SLEEP_TEXT[nt.level][0];
  document.getElementById("sleepText").textContent=SLEEP_TEXT[nt.level][1];
  document.getElementById("sleepFill").style.width=Math.min(100,nt.dur/720*100)+"%";
  const w=matchWarnings()[k];
  document.getElementById("sleepHint").textContent=(nt.level==="gruen"?"":`Für 8 Stunden Schlaf müsstest du spätestens um ${fmtTime(nt.wake-480)} schlafen.`)+(w?` Diese Nacht ist vor dem Matchday am ${w.join(" und ")}.`:"");
}
document.addEventListener("input",e=>{
  const el=e.target;if(!el.dataset||!el.dataset.sleep)return;
  const k=el.dataset.sleep;ensureSleep();state.sleepWeek[k][el.dataset.f]=el.value;save();
  const nt=nightOf(k);const cell=el.closest(".sleepcell");cell.dataset.level=nt?nt.level:"leer";
  document.getElementById("dur-"+k).textContent=nt?fmtShort(nt.dur):"–";
  const w=matchWarnings();DAYS.forEach(([d])=>{const x=document.getElementById("warn-"+d);if(x)x.textContent=w[d]?`Vor dem Matchday am ${w[d].join(" und ")}: mind. 8 h`:""});
  selectNight(k);renderSleepAvg();renderSleepDetail();renderToday();
});
document.getElementById("week").addEventListener("click",e=>{const c=e.target.closest(".sleepcell");if(c)selectNight(c.dataset.night)});
document.getElementById("week").addEventListener("focusin",e=>{const c=e.target.closest(".sleepcell");if(c)selectNight(c.dataset.night)});
renderNights();

/* Plan als Link teilen */
const SITE="https://ctvzeller-boop.github.io/ernaehrungsplan-u15/";
function b64url(bytes){let bin="";bytes.forEach(b=>bin+=String.fromCharCode(b));return btoa(bin).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function unb64url(str){const bin=atob(str.replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from(bin,c=>c.charCodeAt(0))}
async function pipe(bytes,stream){const res=new Response(new Blob([bytes]).stream().pipeThrough(stream));return new Uint8Array(await res.arrayBuffer())}
/* Was ein geteilter Plan mitbringt: Name, Woche, Vegi, Gewicht, Schlafzeiten, «Essen anzeigen» */
function hasSleep(sw){return !!sw&&Object.values(sw).some(x=>x&&(x.bed||x.wake))}
function planShare(){const o={n:state.name||"",v:!!state.veg,p:state.plan};if(state.kg)o.kg=state.kg;if(hasSleep(state.sleepWeek))o.sw=state.sleepWeek;if(state.food===false)o.nf=1;return o}
async function encodePlan(){
  const o=planShare();
  const data=new TextEncoder().encode(JSON.stringify(o));
  if(typeof CompressionStream!=="undefined"){try{return "z"+b64url(await pipe(data,new CompressionStream("deflate-raw")))}catch(e){}}
  return "b"+b64url(data);
}
async function decodePlan(code){
  let bytes=unb64url(code.slice(1));
  if(code[0]==="z")bytes=await pipe(bytes,new DecompressionStream("deflate-raw"));
  return JSON.parse(new TextDecoder().decode(bytes));
}
function baseUrl(){const l=window.location;return /^https?:$/.test(l.protocol)&&!/claude\.ai$/.test(l.hostname)&&!/claudeusercontent|claude\.site/.test(l.hostname)?l.origin+l.pathname:SITE}
function codeFrom(str){const m=String(str||"").match(/#plan=([zb][A-Za-z0-9_-]+)/);return m?m[1]:null}
document.getElementById("shareBtn").addEventListener("click",async()=>{
  let link;try{link=baseUrl()+"#plan="+await encodePlan()}catch(e){flash("Link konnte nicht erstellt werden.");return}
  if(navigator.share&&matchMedia("(pointer:coarse)").matches){navigator.share({title:"Ernährungsplan"+(state.name?" "+state.name:""),url:link}).catch(()=>{});return}
  const fallback=()=>{location.hash="#bearbeiten";setTimeout(()=>{const ta=document.getElementById("planText");ta.value=link;ta.focus();ta.select()},60);flash("Link im Feld markiert – jetzt kopieren.")};
  try{navigator.clipboard.writeText(link).then(()=>flash("Link kopiert – jetzt dem Athleten schicken."),fallback)}catch(e){fallback()}
});
/* Pläne verwalten */
function loadActive(){const p=activePlan();if(!p)return;state.name=p.name||"";state.plan=p.plan;state.veg=!!p.veg;state.kg=p.kg||null;state.sleepWeek=p.sleepWeek||null;state.food=p.food!==false;clearDefaultSleep(state.sleepWeek);migratePlan(state.plan)}
function refreshAll(){document.getElementById("athlete").value=state.name||"";document.getElementById("kg").value=state.kg||"";document.getElementById("vegToggle").checked=!!state.veg;
  if(typeof sleepSel!=="undefined")sleepSel=null;renderPlanBar();renderAll();renderLikes()}
function switchPlan(id){if(id===state.active)return;save();state.active=id;loadActive();save();refreshAll()}
function emptyPlan(){const o={};DAYS.forEach(([k])=>{o[k]={t:"",tr:"",ses:[],s:{}};SLOTS.forEach(([sk])=>o[k].s[sk]=NONE)});return o}
function renderPlanBar(){
  const el=document.getElementById("planBar");if(!el)return;
  el.innerHTML=state.plans.map(p=>`<button type="button" class="stab" data-plan="${p.id}" aria-pressed="${p.id===state.active}"><span>${esc(p.name||"Ohne Name")}</span></button>`).join("")+
    `<button type="button" class="stab add" id="newPlanBtn">+ Neuer Plan</button><button type="button" class="stab add" id="addCoachBtn">＋ Plan vom Coach</button>`;
}
let importedId=null,replacedBackup=null;
/* Der Link bleibt in der Adresszeile: so landet der Plan auch in der Homescreen-App (iPhone speichert die App getrennt vom Browser). */
async function importCode(code){
  state.imported=state.imported||{};
  const known=state.imported[code];
  if(known&&state.plans.some(p=>p.id===known)){switchPlan(known);flash("Plan geöffnet");return true}
  try{const d=await decodePlan(code);if(!d||!d.p)throw 0;migratePlan(d.p);save();
    const norm=x=>String(x||"").trim().toLowerCase();
    let old=state.plans.find(p=>norm(d.n)&&norm(p.name)===norm(d.n));
    const fresh=state.plans.length===1&&!state.plans[0].name&&!Object.values(state.imported).includes(state.plans[0].id);
    if(!old&&fresh)old=state.plans[0];
    const txt=document.getElementById("shareBannerText"),undo=document.getElementById("undoImport");
    if(old){
      replacedBackup=JSON.parse(JSON.stringify(old));
      old.plan=d.p;old.veg=!!d.v;if(d.n)old.name=d.n;if(d.kg)old.kg=d.kg;if(hasSleep(d.sw))old.sleepWeek=d.sw;old.food=!d.nf;
      state.imported[code]=old.id;importedId=null;state.active=old.id;loadActive();save();refreshAll();
      txt.textContent=fresh&&!norm(replacedBackup.name)?"Du hast einen Plan vom Coach erhalten. Er ersetzt die Beispielwoche.":`«${old.name||"Plan"}» wurde vom Coach aktualisiert. Deine abgehakten Mahlzeiten bleiben erhalten.`;
      undo.textContent=fresh&&!norm(replacedBackup.name)?"Beispielwoche zurückholen":"Alte Version zurückholen";
    }else{
      replacedBackup=null;
      const p={id:uid(),name:d.n||"Geteilter Plan",plan:d.p,veg:!!d.v,kg:d.kg||null,sleepWeek:hasSleep(d.sw)?d.sw:null,food:!d.nf};
      state.plans.push(p);state.imported[code]=p.id;importedId=p.id;state.active=p.id;loadActive();save();refreshAll();
      txt.textContent="Du hast einen Plan vom Coach erhalten. Er ist jetzt unter deinen Plänen gespeichert.";undo.textContent="Wieder entfernen";
    }
    document.getElementById("shareBanner").hidden=false;browserHint();showView("heute",true);return true
  }catch(e){flash("Der geteilte Plan konnte nicht gelesen werden.");return false}
}
document.getElementById("undoImport").addEventListener("click",()=>{
  if(replacedBackup){const i=state.plans.findIndex(x=>x.id===replacedBackup.id);if(i>=0)state.plans[i]=replacedBackup;replacedBackup=null;
    state.active=state.plans[i>=0?i:0].id;loadActive();save();refreshAll();document.getElementById("shareBanner").hidden=true;flash("Alte Version wiederhergestellt");return}
  state.plans=state.plans.filter(p=>p.id!==importedId);if(!state.plans.length)state.plans.push({id:uid(),name:"",plan:clone(EXAMPLE),veg:false,sleepWeek:null});
  state.active=state.plans[state.plans.length-1].id;loadActive();save();refreshAll();document.getElementById("shareBanner").hidden=true;flash("Geteilter Plan entfernt")});
document.getElementById("closeBanner").addEventListener("click",()=>{document.getElementById("shareBanner").hidden=true});
document.addEventListener("click",async e=>{
  const pb=e.target.closest("[data-plan]");if(pb){switchPlan(pb.dataset.plan);return}
  if(e.target.closest("#newPlanBtn")){save();const p={id:uid(),name:"",plan:emptyPlan(),veg:false,sleepWeek:null};state.plans.push(p);state.active=p.id;loadActive();save();refreshAll();
    showView("woche",true);const a=document.getElementById("athlete");a.focus();flash("Neuer Plan – Name eintragen und Tagestypen wählen");return}
  if(e.target.closest("#addCoachBtn")){
    try{if(navigator.clipboard&&navigator.clipboard.readText){const t=await navigator.clipboard.readText();const c=codeFrom(t);if(c){await importCode(c);return}}}catch(_){}
    pasteModal.hidden=false;document.getElementById("pasteInput").value="";document.getElementById("pasteInput").focus();return}
});
const pasteModal=document.getElementById("pasteModal");
pasteModal.addEventListener("click",e=>{if(e.target===pasteModal||e.target.closest("[data-close]"))pasteModal.hidden=true});
document.getElementById("pasteGo").addEventListener("click",async()=>{const c=codeFrom(document.getElementById("pasteInput").value);
  if(!c){flash("Das ist kein Plan-Link.");return}pasteModal.hidden=true;await importCode(c)});
document.getElementById("copyHereBtn").addEventListener("click",()=>{const u=location.href;
  try{navigator.clipboard.writeText(u).then(()=>flash("Link kopiert – jetzt die App öffnen"),()=>flash("Bitte Link in der Adresszeile kopieren"))}catch(e){flash("Bitte Link in der Adresszeile kopieren")}});
document.getElementById("browserClose").addEventListener("click",()=>{document.getElementById("browserBanner").hidden=true});
/* Plan löschen */
let delArmed=false;
document.getElementById("delPlanBtn").addEventListener("click",e=>{const b=e.currentTarget;
  if(!delArmed){delArmed=true;b.textContent=`«${state.name||"Ohne Name"}» wirklich löschen?`;b.classList.add("warn");
    setTimeout(()=>{delArmed=false;b.textContent="Diesen Plan löschen";b.classList.remove("warn")},4000);return}
  delArmed=false;b.textContent="Diesen Plan löschen";b.classList.remove("warn");
  const name=state.name||"Ohne Name";state.plans=state.plans.filter(p=>p.id!==state.active);
  if(!state.plans.length)state.plans.push({id:uid(),name:"",plan:clone(EXAMPLE),veg:false,sleepWeek:null});
  state.active=state.plans[0].id;loadActive();save();refreshAll();flash(`«${name}» gelöscht`)});
/* Backup */
async function saveBackup(){save();const data=JSON.stringify(Object.assign({app:"cz-nutrition",v:1,saved:Date.now()},state));const d=new Date();
  const filename=`CZ-Nutrition-Backup-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}.json`;
  const blob=new Blob([data],{type:"application/json"});
  if(downloadsApi){try{const r=await downloadsApi.save({filename,data:blob});flash(r&&r.status==="saved"?"Backup gespeichert":"Backup übergeben")}catch(e){flash(e&&e.code==="declined"?"Abgebrochen":"Speichern hier nicht möglich")}return}
  try{const f=new File([blob],filename,{type:"application/json"});if(navigator.canShare&&navigator.canShare({files:[f]})&&matchMedia("(pointer:coarse)").matches){await navigator.share({files:[f],title:"CZ Nutrition Backup"});flash("Backup übergeben");return}}catch(e){if(e&&e.name==="AbortError"){flash("Abgebrochen");return}}
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);flash("Backup gespeichert")}
document.getElementById("bkSave").addEventListener("click",saveBackup);
document.getElementById("bkLoad").addEventListener("click",()=>document.getElementById("bkFile").click());
document.getElementById("bkFile").addEventListener("change",async e=>{const f=e.target.files&&e.target.files[0];e.target.value="";if(!f)return;
  try{const d=JSON.parse(await f.text());if(!d||!(Array.isArray(d.plans)||d.plan))throw 0;delete d.app;delete d.v;delete d.saved;
    if(!Array.isArray(d.plans)){d.plans=[{id:uid(),name:d.name||"",plan:d.plan,veg:!!d.veg,sleepWeek:d.sleepWeek||null}];d.active=d.plans[0].id}
    save();
    /* zusammenführen statt überschreiben */
    const ids=new Set(d.plans.map(p=>p.id)),ex=JSON.stringify(EXAMPLE);const plans=d.plans.concat(state.plans.filter(p=>!ids.has(p.id)&&!(!p.name&&JSON.stringify(p.plan)===ex)));
    const log=Object.assign({},state.log||{},d.log||{});
    const uni=(a,b)=>Array.from(new Set((a||[]).concat(b||[])));
    const custom={};SLOTS.forEach(([sk])=>{const u=uni((state.custom||{})[sk],(d.custom||{})[sk]);if(u.length)custom[sk]=u});
    state=Object.assign({},state,d,{plans,log,custom,fav:uni(state.fav,d.fav),hidden:uni(state.hidden,d.hidden),imported:Object.assign({},state.imported||{},d.imported||{})});
    if(!activePlan())state.active=state.plans[0].id;loadActive();save();refreshAll();flash(`Backup geladen – ${state.plans.length} ${state.plans.length===1?"Plan":"Pläne"}`)}
  catch(err){flash("Diese Datei ist kein CZ-Nutrition-Backup.")}});

/* ---------- Datum, Log, Serien ---------- */
const MONTHS=["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
function startOfDay(d){const x=new Date(d);x.setHours(0,0,0,0);return x}
function addDays(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return x}
function dkey(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function wkey(d){return DAYS[(d.getDay()+6)%7][0]}
function nextKey(k){return DAYS[(DAYS.findIndex(x=>x[0]===k)+1)%7][0]}
function getLog(dk){return (state.log&&state.log[dk])||{m:{},w:0}}
function ensureLog(dk){state.log=state.log||{};if(!state.log[dk])state.log[dk]={m:{},w:0};return state.log[dk]}
function pruneLog(){if(!state.log)return;const lim=dkey(addDays(new Date(),-150));Object.keys(state.log).forEach(k=>{if(k<lim)delete state.log[k]})}
let hDate=startOfDay(new Date());
function streak(test,applies){
  let d=startOfDay(new Date()),n=0;
  if(!test(dkey(d)))d=addDays(d,-1);
  for(let i=0;i<150;i++){if(!applies||applies(d)){if(test(dkey(d)))n++;else break}d=addDays(d,-1)}
  return n;
}
function isSportDay(d){const p=state.plan[wkey(d)];return p&&sessionsOf(p).some(x=>!x.rec)}

/* ---------- Zeiten aus Training, Spiel und Schlaf ---------- */
const DEF_START={morgen:570,nachmittag:840,abend:1110,recovery:600};
function sesLabel(t,start){
  if(t==="leicht")return "Active Recovery Session";
  if(start===null||start===undefined)return t==="spiel"?"Neues Spiel":"Neue Einheit";
  return (start<720?"Morgen":start<1020?"Nachmittags":"Abend")+(t==="spiel"?"spiel":"training");
}
function sessionsOf(d){
  if(!d||!d.t)return [];
  if(Array.isArray(d.ses)){
    const rec=d.t==="leicht",dur=rec?60:90;
    return d.ses.map((x,i)=>{const st=toMin(x.s);if(st===null)return null;let en=toMin(x.e);if(en===null||en<=st)en=st+dur;const auto=sesLabel(d.t,st),nm=String(x.n||"").trim();return {i,s:st,e:en,rec,auto,named:!!nm,label:nm||auto,l:x.l||"",g:x.g||""}}).filter(Boolean).sort((a,b)=>a.s-b.s);
  }
  const o=timeOpts(d);if(!o)return [];
  const sel=d[o.f]||[],rec=d.t==="leicht";
  if(rec&&!sel.length)return [];
  const dur=rec?60:90,found=[],re=/(\d{1,2})[:.](\d{2})(?:\s*(?:–|-|bis)\s*(\d{1,2})[:.](\d{2}))?/g;let m;
  while((m=re.exec(String(d.tr||"")))){if(+m[1]>23||+m[2]>59)continue;const st=+m[1]*60+ +m[2];let en=m[3]?+m[3]*60+ +m[4]:st+dur;if(en<=st)en=st+dur;found.push({s:st,e:en})}
  const list=found.length?found:sel.map(k=>({s:DEF_START[k],e:DEF_START[k]+dur,guess:true}));
  list.sort((a,b)=>a.s-b.s);
  const word=d.t==="spiel"?"spiel":"training";
  return list.map(x=>Object.assign({},x,{rec,label:rec?"Active Recovery Session":(x.s<720?"Morgen":x.s<1020?"Nachmittags":"Abend")+word}));
}
function migratePlan(plan){
  let ch=false;
  Object.values(plan||{}).forEach(d=>{if(!Array.isArray(d.ses)){d.ses=sessionsOf(d).map(x=>({s:fmtTime(x.s),e:fmtTime(x.e)}));ch=true}});
  return ch;
}
function planTimes(k,wake){
  const d=state.plan[k],S=sessionsOf(d),sport=S.filter(x=>!x.rec);
  const T={fruehstueck:Math.max(wake+15,360),znueni:600,mittag:735,vor:960,abend:1110,nach:1230},H={},L={},R={};
  const within=t=>S.find(x=>t>x.s-30&&t<x.e);
  const what=d.t==="spiel"?"Spiel":"Training";
  // Znüni
  const z=within(T.znueni);
  if(z){const pre=z.s-60;if(pre>=T.fruehstueck+45){T.znueni=pre;H.znueni="Kleiner Snack ca. 1 h vor dem Start."}else T.znueni=z.e+20}
  // Schule: Mittagessen in die Mittagspause, Znüni in die Pause
  const school=actsOf(d).filter(a=>a.k==="schule"||a.k==="arbeit"),inSchool=t=>school.find(b=>t>b.s&&t<b.e);
  if(school.length){
    if(school[0].s-T.fruehstueck<25&&school[0].s>T.fruehstueck-60)H.fruehstueck={w:1,t:"Die Schule beginnt um "+fmtTime(school[0].s)+": früh genug aufstehen und nicht ohne Frühstück los."};
    if(inSchool(T.znueni))H.znueni="In der Pause, z. B. im Rucksack mitnehmen.";
    const gaps=school.slice(1).map((b,i)=>({s:school[i].e,e:b.s})).filter(g=>g.e-g.s>=30);
    const lunch=gaps.find(g=>g.s>=630&&g.s<=840);
    if(lunch){T.mittag=lunch.s+10;H.mittag="In der Mittagspause ("+fmtTime(lunch.s)+"–"+fmtTime(lunch.e)+")."}
    else{const blk=inSchool(T.mittag);if(blk){T.mittag=blk.e+10;H.mittag="Nach der Schule."}}
  }
  // Mittagessen
  const mm=within(T.mittag);
  if(mm)T.mittag=mm.e+30;
  else{const nx=sport.find(x=>x.s>T.mittag&&x.s-T.mittag<120);
    if(nx){const prev=sport.filter(x=>x.e<=nx.s&&x!==nx).pop();T.mittag=Math.max(nx.s-150,prev?prev.e+20:0,660);H.mittag="Etwa 2–3 h vor dem "+what+": genug Kohlenhydrate, nicht zu fettig."}}
  if(sport.length){
    const first=sport[0],last=sport[sport.length-1];
    const gap=first.s-T.fruehstueck;
    if(gap>0&&gap<150)H.fruehstueck=gap<=75?{w:1,t:"Nur noch wenig Zeit bis zum Start: lieber etwas Leichtes, z. B. Zopf oder Banane."}:"Etwa 2 h vor dem Start: normal frühstücken, nichts Schweres.";
    if(sport.length>=2&&d.t==="spiel"){T.vor=sport[0].e+10;L.vor="Zwischen den Spielen";H.vor="Kleine Portionen und regelmässig Wasser."}
    else{const tg=sport.find(x=>x.s>=780);if(tg){T.vor=Math.min(tg.s-45,Math.max(tg.s-120,T.mittag+60));H.vor="Ca. 1–2 h vor dem "+what+": etwas Leichtes mit Kohlenhydraten."}}
    T.nach=last.e+10;L.nach="Nach dem "+what;H.nach="Innerhalb von ca. 1 h: Kohlenhydrate und Protein.";
    if(T.mittag>last.e&&T.mittag-last.e<=60)H.nach="Das Mittagessen kommt gleich danach, ein kleiner Snack oder gar nichts reicht.";
    const ev=sport.find(x=>x.e>T.abend-60&&x.s<T.abend+90);
    if(ev){R.dinnerChoice=true;
      if(d.dinner==="vor"){
        T.abend=Math.max(T.mittag+150,ev.s-120);H.abend="Ca. 2 h vor dem "+what+": Hauptmahlzeit, nicht zu fettig.";
        if(T.vor>T.abend-60){T.vor=T.mittag+Math.round((T.abend-T.mittag)/30)*15;H.vor="Snack zwischen Mittag- und Nachtessen."}
        H.nach="Nach dem "+what+": Kohlenhydrate und Protein, heute deine Erholungsmahlzeit.";
      }else{T.abend=Math.max(T.abend,ev.e+45);H.abend="Nach dem "+what+": Kohlenhydrate und Protein auffüllen.";
        if(ev===last&&T.abend-T.nach<=50)H.nach="Das Nachtessen kommt bald, ein kleiner Snack reicht."}}
    if(d.t==="spiel"){H.fruehstueck=H.fruehstueck||"Matchday: nur Bekanntes essen, gut verdaulich.";}
  }else L.nach="Snack am Abend";
  if(school.length){
    const vb=inSchool(T.vor);
    if(vb){const nx=sport.find(x=>x.s>=vb.e);if(!nx||nx.s-vb.e>=40){T.vor=vb.e+10;H.vor=H.vor?H.vor+" Direkt nach der Schule.":"Direkt nach der Schule."}else H.vor="In der letzten Pause vor dem Training."}
    const zb=inSchool(T.znueni);if(zb&&!H.znueni)H.znueni="In der Pause.";
  }
  if(d.mt)Object.keys(d.mt).forEach(x=>{if(x in T){T[x]=d.mt[x];delete H[x];(R.moved=R.moved||{})[x]=1}});
  Object.keys(T).forEach(x=>{T[x]=Math.min(Math.max(T[x],300),1425)});
  return {T,H,L,S,R};
}

/* ---------- Trainings- und Spielzeiten erfassen ---------- */
function addLabel(t){return t==="spiel"?"+ Spiel":t==="leicht"?"+ Recovery Session":"+ Training"}
function sesEditor(k,pre){
  const d=state.plan[k];if(!Array.isArray(d.ses))d.ses=[];
  const n=DAYS.find(x=>x[0]===k)[1];
  return `<div class="sesed" id="${pre}sesed-${k}">${d.ses.map((x,i)=>`<div class="sesrow">
      <input type="text" class="sesname" id="${pre}sesn-${k}-${i}" data-ses="${k}|${i}|n" data-pre="${pre}" value="${esc(x.n||"")}" placeholder="${esc(sesLabel(d.t,toMin(x.s)))}" aria-label="Name der Einheit">
      <span class="sestimes"><label for="${pre}ses-${k}-${i}-s">von</label><input type="time" id="${pre}ses-${k}-${i}-s" data-ses="${k}|${i}|s" data-pre="${pre}" value="${esc(x.s||"")}" aria-label="Start ${n}">
      <button type="button" class="iconbtn" id="${pre}sesdel-${k}-${i}" data-sesdel="${k}|${i}" data-pre="${pre}" aria-label="Einheit entfernen">×</button>
      <label for="${pre}ses-${k}-${i}-e">bis</label><input type="time" id="${pre}ses-${k}-${i}-e" data-ses="${k}|${i}|e" data-pre="${pre}" value="${esc(x.e||"")}" aria-label="Ende ${n}"></span>
    </div>`).join("")}<button type="button" class="linkbtn sesadd" id="${pre}sesadd-${k}" data-sesadd="${k}" data-pre="${pre}">${addLabel(d.t)}</button></div>`;
}
document.getElementById("week").addEventListener("focusout",e=>{
  const el=e.target;if(!el.dataset||!((el.dataset.pre==="t"&&el.dataset.ses)||el.dataset.act))return;
  const card=el.closest(".witem");if(card&&e.relatedTarget&&card.contains(e.relatedTarget))return;
  setTimeout(()=>{const id=document.activeElement&&document.activeElement.id;renderWeekTable();if(id){const f=document.getElementById(id);if(f)f.focus()}},0);
});
function refreshSesEditor(k,pre,focusId){
  if(pre==="t"){renderWeekTable();const f=focusId&&document.getElementById(focusId);if(f)f.focus();return}
  const el=document.getElementById(pre+"sesed-"+k);if(el)el.outerHTML=sesEditor(k,pre);
  if(pre==="m"&&menu.day)positionMenu();
  const f=focusId&&document.getElementById(focusId);if(f)f.focus();
}
document.addEventListener("input",e=>{
  const el=e.target;if(!el.dataset||!el.dataset.ses)return;
  const [k,i,f]=el.dataset.ses.split("|"),d=state.plan[k];
  if(el.dataset.pre==="m"&&menu.sub&&d.t!==menu.sub){d.t=menu.sub}
  d.ses[+i][f]=el.value;save();
  const nm=document.getElementById(el.dataset.pre+"sesn-"+k+"-"+i);if(nm)nm.placeholder=sesLabel(d.t,toMin(d.ses[+i].s));
  renderToday();renderText();
});
document.addEventListener("click",e=>{
  const dn=e.target.closest("[data-dinner]");
  if(dn){const [k,v]=dn.dataset.dinner.split("|");state.plan[k].dinner=v;if(state.plan[k].mt)delete state.plan[k].mt.abend;save();const id=dn.id;renderTable();const f=document.getElementById(id);if(f)f.focus();flash(v==="vor"?"Nachtessen vor dem Training":"Nachtessen nach dem Training");return}
  const ad=e.target.closest("[data-sesadd]");
  if(ad){const k=ad.dataset.sesadd,pre=ad.dataset.pre,d=state.plan[k];if(pre==="m"&&menu.sub&&d.t!==menu.sub)d.t=menu.sub;
    if(!Array.isArray(d.ses))d.ses=[];d.ses.push({s:"",e:""});save();refreshSesEditor(k,pre,`${pre}ses-${k}-${d.ses.length-1}-s`);return}
  const dl=e.target.closest("[data-sesdel]");
  if(dl){const [k,i]=dl.dataset.sesdel.split("|"),pre=dl.dataset.pre;state.plan[k].ses.splice(+i,1);save();refreshSesEditor(k,pre,`${pre}sesadd-${k}`);renderToday();renderText();return}
});

let teTimer=null;
function commitTime(te){clearTimeout(teTimer);teTimer=null;if(!te.isConnected||te.value===te.defaultValue)return;
  const t=toMin(te.value),ref=te.dataset.itime||te.dataset.mtime,keep=document.activeElement===te?te.id:null;
  if(te.dataset.itime){if(t!==null)moveItem(ref,t,keep);return}
  const [k,sk]=ref.split("|"),d=state.plan[k];
  if(t===null){if(d.mt)delete d.mt[sk];save();renderTable();flash(`${slotName(sk)}: Zeit wieder automatisch`)}
  else moveItem(ref,t,keep)}
document.addEventListener("focusout",e=>{if(e.target.matches&&e.target.matches("input.tedit")&&teTimer)commitTime(e.target)});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches&&e.target.matches("input.tedit")){e.preventDefault();commitTime(e.target)}});
/* ---------- Mahlzeiten verschieben (Drag & Drop, Pfeiltasten) ---------- */
let drag=null;
function timedSibs(list,skip){return [...list.children].filter(c=>c!==skip&&c.dataset&&c.dataset.time!==undefined&&!c.classList.contains("dropline"))}
function timeBetween(prev,next){
  const p=prev?+prev.dataset.time:null,n=next&&+next.dataset.time<1999?+next.dataset.time:null;
  let t=p!==null&&n!==null?(p+n)/2:p!==null?p+30:n!==null?n-30:null;
  if(t===null)return null;t=Math.round(t/5)*5;return Math.min(Math.max(t,300),1425);
}
/* Training oder Termin auf einen anderen Tag: gleiche Uhrzeit, Tagestyp und Essenszeiten um das Training passen sich an */
function moveDay(ref,k2){const [k,a,b]=ref.split("|");if(!k2||k2===k)return;const d=state.plan[k],d2=state.plan[k2],arr=a==="ses"?d.ses:d.act,x=arr&&arr[+b];if(!x)return;
  arr.splice(+b,1);if(a==="ses"){if(!Array.isArray(d2.ses))d2.ses=[];d2.ses.push(x);
    if(!d2.t||d2.t==="leicht")d2.t="mittel";else if(d2.t==="mittel"&&d2.ses.length>1)d2.t="intensiv";
    if(!d.ses.length&&d.t!=="spiel")d.t="leicht";else if(d.t==="intensiv"&&d.ses.length===1)d.t="mittel";
    [d,d2].forEach(z=>{if(z.mt)["vor","abend","nach"].forEach(sk=>delete z.mt[sk]);if(z.s&&z.s.nach===NONE)delete z.s.nach})}
  else{if(!Array.isArray(d2.act))d2.act=[];d2.act.push(x)}
  save();renderTable();renderText();const nm=a==="ses"?(String(x.n||"").trim()||"Einheit"):(String(x.n||"").trim()||actName(x.k));
  flash(`${nm} auf ${DAYS.find(z=>z[0]===k2)[1]} ${x.s||""}${x.e?"–"+x.e:""} verschoben${a==="ses"?" – Essenszeiten um das Training neu berechnet":""}. Zeit antippen zum Ändern.`)}
function moveItem(ref,t,focusId){
  if(t===null)return;const [k,a,b]=ref.split("|"),d=state.plan[k];
  if(a==="ses"||a==="act"){const arr=a==="ses"?d.ses:d.act,x=arr&&arr[+b];if(!x)return;
    const st=toMin(x.s),en=toMin(x.e),dur=st!==null&&en!==null&&en>st?en-st:(a==="ses"?(d.t==="leicht"?60:90):60);
    x.s=fmtTime(t);x.e=fmtTime(Math.min(t+dur,1439));save();renderTable();renderText();
    flash(`${a==="ses"?(String(x.n||"").trim()||"Einheit"):(String(x.n||"").trim()||actName(x.k))} auf ${fmtTime(t)}–${x.e} verschoben`);
  }else{d.mt=d.mt||{};d.mt[a]=t;save();renderTable();flash(`${slotName(a)} auf ${fmtTime(t)} verschoben`)}
  if(focusId){const f=document.getElementById(focusId);if(f)f.focus()}
}
document.addEventListener("pointerdown",e=>{
  const h=e.target.closest("[data-drag]");if(!h||e.button>0)return;
  const item=h.closest("[data-time]"),list=item.parentElement,r=item.getBoundingClientRect();
  e.preventDefault();
  const ghost=item.cloneNode(true);ghost.removeAttribute("id");ghost.querySelectorAll("[id]").forEach(x=>x.removeAttribute("id"));
  ghost.classList.add("dragghost");Object.assign(ghost.style,{width:r.width+"px",left:r.left+"px",top:r.top+"px"});document.body.appendChild(ghost);
  const ph=document.createElement(item.tagName);ph.className="dropline";ph.setAttribute("aria-hidden","true");list.insertBefore(ph,item);
  item.classList.add("dragging");
  drag={item,list,ghost,ph,dy:e.clientY-r.top,ref:h.dataset.drag,h};
  try{h.setPointerCapture(e.pointerId)}catch(_){}
});
document.addEventListener("pointermove",e=>{
  if(!drag)return;
  drag.ghost.style.top=(e.clientY-drag.dy)+"px";
  { const el=document.elementFromPoint(e.clientX,e.clientY),col=el&&el.closest(".daycol"),L2=col&&col.querySelector(".dayitems");
    if(L2&&L2!==drag.list&&!/\|(fruehstueck|znueni|mittag|vor|abend|nach)$/.test(drag.ref)&&/\|(ses|act)\|/.test(drag.ref)){drag.list=L2;drag.cross=L2.dataset.wk!==drag.ref.split("|")[0]?L2.dataset.wk:null;
      document.querySelectorAll(".dayitems.dropday").forEach(x=>x.classList.remove("dropday"));if(drag.cross)L2.classList.add("dropday")} }
  let before=null;for(const c of timedSibs(drag.list,drag.item)){const r=c.getBoundingClientRect();if(e.clientY<r.top+r.height/2){before=c;break}}
  if(drag.ph.nextSibling!==before)drag.list.insertBefore(drag.ph,before);
  if(e.clientY<70)window.scrollBy(0,-14);else if(e.clientY>window.innerHeight-100)window.scrollBy(0,14);
});
function endDrag(cancel){
  if(!drag)return;const g=drag;drag=null;
  g.ghost.remove();g.item.classList.remove("dragging");
  const sibs=[...g.list.children];const idx=sibs.indexOf(g.ph);
  let prev=null,next=null;
  for(let i=idx-1;i>=0;i--){const c=sibs[i];if(c!==g.item&&c.dataset.time!==undefined&&!c.classList.contains("dropline")){prev=c;break}}
  for(let i=idx+1;i<sibs.length;i++){const c=sibs[i];if(c!==g.item&&c.dataset.time!==undefined&&!c.classList.contains("dropline")){next=c;break}}
  const unchanged=sibs[idx+1]===g.item||sibs[idx-1]===g.item;
  g.ph.remove();
  document.querySelectorAll(".dayitems.dropday").forEach(x=>x.classList.remove("dropday"));
  if(!cancel&&g.cross){moveDay(g.ref,g.cross);return}
  if(cancel||unchanged)return;
  moveItem(g.ref,timeBetween(prev,next),g.h.id);
}
document.addEventListener("pointerup",()=>endDrag(false));
document.addEventListener("pointercancel",()=>endDrag(true));
document.addEventListener("keydown",e=>{
  const h=e.target.closest&&e.target.closest("[data-drag]");if(!h)return;
  if(e.key==="Escape"&&drag){endDrag(true);return}
  if(e.key!=="ArrowUp"&&e.key!=="ArrowDown")return;
  e.preventDefault();
  const item=h.closest("[data-time]"),sibs=timedSibs(item.parentElement,null),i=sibs.indexOf(item);
  const ref=h.dataset.drag;
  if(e.key==="ArrowUp"&&i>0)moveItem(ref,timeBetween(sibs[i-2]||null,sibs[i-1]),h.id);
  if(e.key==="ArrowDown"&&i<sibs.length-1&&+sibs[i+1].dataset.time<1999)moveItem(ref,timeBetween(sibs[i+1],sibs[i+2]||null),h.id);
});

/* ---------- Eigenes Gericht direkt bei der Mahlzeit hinzufügen ---------- */
function dishGroup(sk){return SNACKS.includes(sk)?SNACKS:MAINS.includes(sk)?MAINS:[sk]}
const dishModal=document.getElementById("dishModal");let dishCtx=null;
function openDish(k,sk,from){dishCtx={k,sk,from};
  const g=dishGroup(sk);document.getElementById("dishTitle").textContent="Neues Gericht: "+slotName(sk);
  document.getElementById("dishHint").textContent=g===SNACKS?"Erscheint danach bei allen Snacks (Znüni, Zvieri, nach dem Training).":g===MAINS?"Erscheint danach beim Mittag- und Nachtessen.":"Erscheint danach in der Auswahl.";
  document.getElementById("dishInput").placeholder=g===SNACKS?"z. B. Snickers":g===MAINS?"z. B. Älplermagronen":"z. B. Rührei mit Brot";
  document.getElementById("dishInput").value="";dishModal.hidden=false;document.getElementById("dishInput").focus()}
function closeDish(){dishModal.hidden=true;const f=dishCtx&&dishCtx.from&&document.getElementById(dishCtx.from);if(f)f.focus()}
document.addEventListener("click",e=>{const b=e.target.closest("[data-adddish]");if(!b)return;const [k,sk]=b.dataset.adddish.split("|");openDish(k,sk,b.id)});
const critModal=document.getElementById("critModal");
critModal.addEventListener("click",e=>{if(e.target===critModal||e.target.closest("[data-close]"))critModal.hidden=true});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!critModal.hidden)critModal.hidden=true});
document.addEventListener("click",e=>{const c=e.target.closest&&e.target.closest("[data-crit]");if(c){e.preventDefault();e.stopPropagation();openCrit(c.dataset.crit)}},true);
dishModal.addEventListener("click",e=>{if(e.target===dishModal||e.target.closest("[data-close]"))closeDish()});
document.getElementById("dishForm").addEventListener("submit",e=>{e.preventDefault();if(!dishCtx)return;
  const v=document.getElementById("dishInput").value.trim();if(!v){flash("Bitte einen Namen eingeben.");return}
  const {k,sk}=dishCtx;const ex=optionsFor(sk).find(o=>o.n.toLowerCase()===v.toLowerCase());const name=ex?ex.n:v;
  if(!ex)dishGroup(sk).forEach(x=>{state.custom[x]=state.custom[x]||[];if(!state.custom[x].includes(name))state.custom[x].push(name)});
  if(isHidden(name))state.hidden=state.hidden.filter(x=>x!==name);
  state.plan[k].s[sk]=name;save();dishModal.hidden=true;renderAll();renderLikes();
  const f=document.getElementById(dishCtx.from);if(f)f.focus();flash(ex?`«${name}» ausgewählt`:`«${name}» hinzugefügt`)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){if(!dishModal.hidden)closeDish();else if(!pasteModal.hidden)pasteModal.hidden=true}});

/* ---------- Einträge hinzufügen (Training, Schule, Sauna, Physio …) ---------- */
const addModal=document.getElementById("addModal");let addCtx=null;
const GYM_IC=`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>`;
function trainCode(str){const m=String(str||"").match(/#e=([zbyc][A-Za-z0-9_-]+)/);return m?m[1]:null}
async function trainInfo(code){let bytes=unb64url(code.slice(1));if(code[0]==="z"||code[0]==="y")bytes=await pipe(bytes,new DecompressionStream("deflate-raw"));
  const d=JSON.parse(new TextDecoder().decode(bytes));return {t:String(d.t||"Gym-Einheit"),n:Array.isArray(d.i)?d.i.length:0}}
function gymTitle(x){return x.g||(/^Gym:\s*/.test(x.n||x.label||"")?String(x.n||x.label).replace(/^Gym:\s*/,""):"")}
function gymLink(x){const t=gymTitle(x);if(!t&&!x.l)return "";const base=/^https?:$/.test(location.protocol)&&!/claude/.test(location.hostname)?"training/":SITE+"training/";
  const href=t?base+"#open="+encodeURIComponent("t:"+t):trainUrl(x.l);return `<a class="gymlink" href="${esc(href)}">Training öffnen ›</a>`}
function trainUrl(code){const l=window.location;const base=/^https?:$/.test(l.protocol)&&!/claude/.test(l.hostname)?l.origin+l.pathname.replace(/[^/]*$/,""):SITE;return base+"training/#e="+code}
let gymPick="";
function workoutSessions(){try{const t=JSON.parse(localStorage.getItem("u15-trainingseinheit-v1")||"null");return ((t&&t.sessions)||[]).filter(x=>(x.items||[]).length&&x.t)}catch(e){return []}}
async function showGymForm(){gymPick="";const W=workoutSessions();const F=[...new Set(W.map(x=>x.folder||""))].sort((a,b)=>!a?1:!b?-1:a.localeCompare(b,"de"));
  document.getElementById("addList").innerHTML=(W.length?`<p class="hint">Einheit aus deinem Workout wählen:</p><div class="gympick">${F.map(f=>(F.length>1?`<h4>${esc(f||"Ohne Ordner")}</h4>`:"")+W.filter(x=>(x.folder||"")===f).map(x=>`<button type="button" data-gympick="${esc(x.t)}" aria-pressed="false">${esc(x.t)}</button>`).join("")).join("")}</div>
    <details><summary class="hint">… oder Link einer Einheit einfügen</summary>`:`<p class="hint">Im Workout bei der Einheit auf «Einheit als Link teilen» tippen, dann den Link hier einfügen.</p>`)+`
    <input type="url" id="gymLink" placeholder="https://…/training/#e=…" aria-label="Link der Einheit">${W.length?"</details>":""}
    <div class="sestimes"><label for="gymS">von</label><input type="time" id="gymS" aria-label="Start"><span></span><label for="gymE">bis</label><input type="time" id="gymE" aria-label="Ende"></div>
    <button type="button" class="primary" id="gymGo">Einheit einfügen</button>`;
  const li=document.getElementById("gymLink");if(!W.length){li.focus();try{if(navigator.clipboard&&navigator.clipboard.readText){const t=await navigator.clipboard.readText();if(trainCode(t))li.value=t.trim()}}catch(e){}}
  else{const f=document.querySelector("[data-gympick]");if(f)f.focus()}
}
addModal.addEventListener("click",e=>{const b=e.target.closest("[data-gympick]");if(!b)return;gymPick=b.dataset.gympick;document.querySelectorAll("[data-gympick]").forEach(x=>x.setAttribute("aria-pressed",x===b));const s=document.getElementById("gymS");if(s&&!s.value)s.focus()});
addModal.addEventListener("click",async e=>{if(!e.target.closest("#gymGo")||!addCtx)return;
  const code=trainCode(document.getElementById("gymLink").value);if(!code&&!gymPick){flash("Bitte eine Einheit wählen oder einen Link einfügen.");return}
  const s=document.getElementById("gymS").value,en=document.getElementById("gymE").value;if(!s){flash("Bitte die Startzeit eintragen.");document.getElementById("gymS").focus();return}
  let info={t:gymPick,n:0};if(code){try{info=await trainInfo(code)}catch(err){flash("Die Einheit konnte nicht gelesen werden.");return}}
  else{const w=workoutSessions().find(x=>x.t===gymPick);info.n=w?w.items.length:0}
  const k=addCtx.k,d=state.plan[k];if(!Array.isArray(d.ses))d.ses=[];if(!d.t||d.t==="leicht")d.t="mittel";
  const eDef=en||fmtTime(toMin(s)+60);const o={s,e:eDef,n:"Gym: "+info.t,g:info.t};if(code)o.l=code;d.ses.push(o);save();addModal.hidden=true;activeDay=k;renderTabs();renderTable();renderText();
  flash(`«${info.t}» eingefügt${info.n?` (${info.n} Übungen)`:""}`)});
function openAdd(k,from){addCtx={k,from};const d=state.plan[k],n=DAYS.find(x=>x[0]===k)[1];
  document.getElementById("addTitle").textContent="Eintrag am "+n;
  document.getElementById("addList").innerHTML=`<button type="button" class="addopt" data-addkind="gym">${GYM_IC}<span>Gym-Einheit aus Workout<small>Öffnet sich später mit einem Tipp im Workout</small></span></button><button type="button" class="addopt" data-addkind="ses">${d.t?icon(d.t==="leicht"?"leicht":d.t,22):icon("mittel",22)}<span>${d.t==="spiel"?"Spiel":d.t==="leicht"?"Active Recovery Session (Tagestyp)":"Training"}<small>bestimmt Essenszeiten und Tagestyp</small></span></button>`+
    ACTS.map(([kd,nm])=>`<button type="button" class="addopt" data-addkind="${kd}">${actIcon(kd,22)}<span>${nm}${kd==="schule"?"<small>Essen in den Pausen und nach der Schule</small>":""}</span></button>`).join("");
  addModal.hidden=false;const f=addModal.querySelector(".addopt");if(f)f.focus()}
function closeAdd(){addModal.hidden=true;const f=addCtx&&document.getElementById(addCtx.from);if(f)f.focus()}
addModal.addEventListener("click",e=>{if(e.target===addModal||e.target.closest("[data-close]")){closeAdd();return}
  const o=e.target.closest("[data-addkind]");if(!o||!addCtx)return;const k=addCtx.k,d=state.plan[k],kd=o.dataset.addkind;
  if(kd==="gym"){showGymForm();return}
  addModal.hidden=true;
  if(kd==="ses"){if(!Array.isArray(d.ses))d.ses=[];if(!d.t)d.t="mittel";d.ses.push({s:"",e:""});var fid=`tses-${k}-${d.ses.length-1}-s`}
  else{if(!Array.isArray(d.act))d.act=[];const def=kd==="schule"?{s:"",e:""}:{s:"",e:""};d.act.push(Object.assign({k:kd},def));var fid=`tact-${k}-${d.act.length-1}-s`}
  save();activeDay=k;if(document.getElementById("view-woche").hidden)location.hash="#woche";
  renderTabs();renderTable();renderText();setTimeout(()=>{const f=document.getElementById(fid);if(f){f.scrollIntoView({block:"center"});f.focus()}},80);
  flash(kd==="ses"?"Zeit eintragen":actName(kd)+": Zeit eintragen")});
document.addEventListener("click",e=>{
  const ab=e.target.closest("[data-addentry]");if(ab){openAdd(ab.dataset.addentry,ab.id);return}
  const ad=e.target.closest("[data-actdel]");if(ad){const [k,i]=ad.dataset.actdel.split("|");state.plan[k].act.splice(+i,1);save();renderTable();renderText();const f=document.getElementById("tadd-"+k);if(f)f.focus();return}
});
document.addEventListener("input",e=>{const el=e.target;if(!el.dataset||!el.dataset.act)return;
  const [k,i,f]=el.dataset.act.split("|");state.plan[k].act[+i][f]=el.value;save();renderToday();renderText()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!addModal.hidden)closeAdd()});

/* ---------- Trainingsplan aus PDF importieren (läuft komplett im Browser) ---------- */
const PDFJS="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
function loadScript(src){return new Promise((res,rej)=>{if(document.querySelector(`script[src="${src}"]`)){res();return}const sc=document.createElement("script");sc.src=src;sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)})}
async function pdfLines(buf){
  await loadScript(PDFJS+"pdf.min.js");await loadScript(PDFJS+"pdf.worker.min.js");
  const lib=window.pdfjsLib;lib.GlobalWorkerOptions.workerSrc=PDFJS+"pdf.worker.min.js";
  const pdf=await lib.getDocument({data:buf,disableWorker:true,isEvalSupported:false}).promise;const out=[];
  for(let p=1;p<=Math.min(pdf.numPages,6);p++){const pg=await pdf.getPage(p);const tc=await pg.getTextContent();
    const rows=[];tc.items.forEach(it=>{const t=String(it.str||"");if(!t)return;const x=it.transform[4],y=it.transform[5];
      let r=rows.find(r=>Math.abs(r.y-y)<3);if(!r){r={y,items:[]};rows.push(r)}r.items.push({x,w:it.width||0,t})});
    /* Buchstaben zu Wörtern, Wörter zu Zellen: grosse Lücken trennen die Tabellenspalten */
    rows.sort((a,b)=>b.y-a.y).forEach(r=>{r.items.sort((a,b)=>a.x-b.x);let cur="",end=null;const cells=[];
      r.items.forEach(it=>{if(end!==null){const gap=it.x-end;if(gap>12){cells.push(cur);cur=""}else if(gap>1.2&&!/\s$/.test(cur))cur+=" "}cur+=it.t;end=it.x+it.w});
      cells.push(cur);const cl=cells.map(c=>c.replace(/\s+/g," ").trim()).filter(Boolean);if(cl.length)out.push(cl)})}
  return out;
}
const DAYRE=[["mo",/^(montag|mo\.?)$/i],["di",/^(dienstag|di\.?)$/i],["mi",/^(mittwoch|mi\.?)$/i],["do",/^(donnerstag|do\.?)$/i],["fr",/^(freitag|fr\.?)$/i],["sa",/^(samstag|sa\.?)$/i],["so",/^(sonntag|so\.?)$/i]];
function parseTraining(lines){
  const res=[];let last=null;
  lines.forEach(cells=>{
    const txt=cells.join(" ");const tm=txt.match(/(\d{1,2})[:.](\d{2})\s*(?:–|-|—|bis)\s*(\d{1,2})[:.](\d{2})/);
    let day=null;for(const c of cells.concat(txt.split(/\s+/))){const f=DAYRE.find(([,re])=>re.test(c.replace(/[:,]$/,"")));if(f){day=f[0];break}}
    if(day)last=day;
    if(!tm||!(day||last))return;
    const s=`${tm[1].padStart(2,"0")}:${tm[2]}`,e=`${tm[3].padStart(2,"0")}:${tm[4]}`;
    const rest=cells.filter(c=>!DAYRE.some(([,re])=>re.test(c.replace(/[:,]$/,"")))).map(c=>c.replace(/(\d{1,2})[:.](\d{2})\s*(?:–|-|—|bis)\s*(\d{1,2})[:.](\d{2})/,"").replace(/^[\s–—-]+|[\s–—-]+$/g,"").trim()).filter(c=>c&&!/^[\d:.\s–—-]+$/.test(c));
    const nm=rest.length>=2?rest.slice(1).join(" ")+", "+rest[0]:rest.join(" ");
    res.push({k:day||last,s,e,n:nm.slice(0,60)});
  });
  return res;
}
let impRows=[];
function renderImp(){
  document.getElementById("impList").innerHTML=impRows.map((r,i)=>`<div class="improw">
    <input type="checkbox" id="imp-on-${i}" data-imp="${i}|on"${r.on?" checked":""} aria-label="Übernehmen">
    <select data-imp="${i}|k" aria-label="Tag">${DAYS.map(([k,n])=>`<option value="${k}"${k===r.k?" selected":""}>${n}</option>`).join("")}</select>
    <input type="time" data-imp="${i}|s" value="${r.s}" aria-label="Start"><input type="time" data-imp="${i}|e" value="${r.e}" aria-label="Ende">
    <input type="text" data-imp="${i}|n" value="${esc(r.n)}" aria-label="Name">
  </div>`).join("")||`<p class="empty">Keine Trainings gefunden.</p>`;
}
document.getElementById("impBtn").addEventListener("click",()=>document.getElementById("impFile").click());
document.getElementById("impFile").addEventListener("change",async e=>{const f=e.target.files&&e.target.files[0];e.target.value="";if(!f)return;
  flash("PDF wird gelesen …");
  try{const lines=await pdfLines(await f.arrayBuffer());impRows=parseTraining(lines).map(r=>Object.assign(r,{on:true}));}
  catch(err){flash("Das PDF konnte nicht gelesen werden. Ist es ein Foto oder Scan? Dann bitte die Zeiten von Hand eintragen.");return}
  document.getElementById("impHint").textContent=impRows.length?`${impRows.length} Trainings erkannt in «${f.name}». Prüfe Tag, Zeit und Name und passe sie bei Bedarf an.`:"In diesem PDF wurden keine Trainings mit Wochentag und Uhrzeit gefunden. Gescannte PDFs und Fotos lassen sich nicht lesen.";
  renderImp();document.getElementById("impModal").hidden=false;flash("")});
document.getElementById("impList").addEventListener("input",e=>{const t=e.target.dataset.imp;if(!t)return;const [i,f]=t.split("|");impRows[+i][f]=f==="on"?e.target.checked:e.target.value});
document.getElementById("impList").addEventListener("change",e=>{const t=e.target.dataset.imp;if(!t)return;const [i,f]=t.split("|");impRows[+i][f]=f==="on"?e.target.checked:e.target.value});
document.getElementById("impModal").addEventListener("click",e=>{if(e.target.id==="impModal"||e.target.closest("[data-close]"))document.getElementById("impModal").hidden=true});
document.getElementById("impGo").addEventListener("click",()=>{
  const rows=impRows.filter(r=>r.on&&toMin(r.s)!==null);if(!rows.length){flash("Nichts ausgewählt.");return}
  const repl=document.getElementById("impReplace").checked,days=new Set(rows.map(r=>r.k));
  days.forEach(k=>{const d=state.plan[k];if(repl||!Array.isArray(d.ses))d.ses=[];
    rows.filter(r=>r.k===k).forEach(r=>d.ses.push({s:r.s,e:r.e,n:r.n}));
    const sp=d.ses.length;if(!d.t||d.t==="leicht")d.t=sp>=2?"intensiv":"mittel";else if(d.t==="mittel"&&sp>=2)d.t="intensiv"});
  save();document.getElementById("impModal").hidden=true;renderAll();location.hash="#woche";
  flash(`${rows.length} Trainings an ${days.size} Tagen übernommen. Tipp: «Woche automatisch füllen».`)});

/* ---------- Woche automatisch füllen ---------- */
const CARB=["Spaghetti Bolognese oder Hörnli mit Ghackets, evtl. Apfelmus","Reis mit Poulet und Gemüse","Vegi-Bolognese mit Linsen oder Sojahack","Reis mit Tofu und Gemüse","Reis mit Ei und Gemüse","Pasta mit Tomatensauce","Linsendal mit Reis","Pasta mit Thon-Tomatensauce","Pasta mit Poulet und Pesto","Hörnli mit Hüttenkäse und Gemüse","Lasagne mit Linsen oder Hackfleisch","Poulet-Reis-Pfanne mit Ei (Fried Rice)","Chili sin Carne mit Reis","Risotto mit Poulet und Erbsen","Burrito-Bowl mit Reis, Bohnen und Poulet oder Hackfleisch","Kartoffel-Gemüse-Blech mit Poulet oder Kichererbsen","Poulet-Wraps mit Bohnen und Salat","Nudel-Pfanne mit Rindfleisch oder Tofu und Gemüse"];
const LIGHT=["Gemüsecurry mit Reis","Quinoa mit Gemüse oder Quinoa-Salat","Couscous mit Gemüse","Linsendal mit Reis","Reis mit Ei und Gemüse","Reis mit Tofu und Gemüse","Chili sin Carne mit Reis","Kartoffel-Gemüse-Blech mit Poulet oder Kichererbsen","Couscous-Salat mit Feta und Kichererbsen"];
const FRUIT=["Apfel","Orange","Mandarine/Clementine","Kaki","Nektarine/Pfirsich","Birne","Banane"];
const PRE=["Sandwich mit Fleisch und/oder Käse","Banane","Getreidewaffeln (Mais, Reis, Amaranth usw.)","Riegel","Dörrfrüchte","Protein-Birchermüesli (kleine Portion)"];
const ZN=["Skyr mit Frucht","Protein-Birchermüesli (kleine Portion)","Frucht und eine Handvoll Nüsse","Darvida","Studentenfutter"].concat(FRUIT);
const PREF={
  fruehstueck:{spiel:["Zopf mit Konfi oder Honig","Pfannen-Oats mit Beeren und Skyr","Vollkornbrot mit Butter und Konfi, Frucht + Proteinshake"]},
  znueni:{spiel:["Banane","Darvida","Getreidewaffeln (Mais, Reis, Amaranth usw.)"].concat(FRUIT),intensiv:ZN,mittel:ZN,leicht:FRUIT.concat(["Frucht und eine Handvoll Nüsse","Skyr mit Frucht"])},
  mittag:{spiel:CARB,intensiv:CARB,mittel:CARB.concat(LIGHT),leicht:LIGHT},
  abend:{spiel:CARB,intensiv:CARB,mittel:CARB.concat(LIGHT),leicht:LIGHT},
  vor:{spiel:["Banane","Getreidewaffeln (Mais, Reis, Amaranth usw.)","Riegel","Dörrfrüchte"],intensiv:PRE,mittel:PRE.concat(FRUIT),leicht:FRUIT.concat(["Frucht und eine Handvoll Nüsse"])},
  nach:{spiel:["Schokoladenmilch und Sandwich","Schokoladenmilch","Proteinshake"],intensiv:["Schokoladenmilch und Sandwich","Proteinshake","Schokoladenmilch","Protein-Birchermüesli (kleine Portion)"],mittel:["Schokoladenmilch","Proteinshake","Brötli","Protein-Birchermüesli (kleine Portion)"],leicht:[]}
};
Object.values(PREF).forEach(o=>{if(o.intensiv)o.ganztag=o.intensiv});
const HARD=["intensiv","ganztag","spiel"];
function dishTags(n){const p=DP[n];if(!p)return "";const t=[];
  if(p.fast)t.push("schnelle Kohlenhydrate, gut kurz vor dem Training");else if(p.pre)t.push("leicht verdaulich, gut 2–3 h vor dem Training");
  if(p.fib)t.push("viele Nahrungsfasern, gut mit Abstand zum Training");
  if(p.heavy)t.push("eher schwer, nicht direkt vor dem Training");
  if(p.rec)t.push("Kohlenhydrate und Protein, gut nach dem Training");
  if(/Proteinshake/.test(n))t.push("Shake vor allem an intensiven Tagen");
  return t.length?t.join(" · ").replace(/^./,c=>c.toUpperCase())+".":""}
function dishContext(k,sk){
  const d=state.plan[k],{T,S}=planTimes(k,wakeFor(k)),t=T[sk],sp=S.filter(x=>!x.rec);
  const nx=sp.find(x=>x.s>=t),pv=sp.filter(x=>x.e<=t).pop();
  return {pre:nx?nx.s-t:null,post:pv?t-pv.e:null,type:d.t||"leicht"};
}
function fitsCtx(n,sk,c){const p=DP[n]||{};
  if(/Proteinshake/.test(n)&&!HARD.includes(c.type))return false;
  if(c.pre!==null&&c.pre<=180){if(p.fib||p.heavy)return false;if(SNACKS.includes(sk)&&c.pre<=90&&DP[n]&&!p.fast)return false}
  return true}
function prefCtx(n,sk,c){const p=DP[n]||{};
  if(c.pre!==null&&c.pre<=180)return SNACKS.includes(sk)&&c.pre<=90?!!p.fast:!!(p.pre||p.fast);
  if(c.post!==null&&c.post<=120)return !!p.rec;
  if(SNACKS.includes(sk)||sk==="fruehstueck")return !p.fast&&!p.heavy;
  return !!p.fib}
function candidates(k,sk){
  const d=state.plan[k],t=TYPES[d.t]?d.t:"leicht";
  let pref=PREF[sk]&&PREF[sk][t];
  if(sk==="abend"&&state.plan[nextKey(k)].t==="spiel")pref=["Pasta mit Tomatensauce","Risotto mit Poulet und Erbsen"].concat(CARB);
  if(sk==="nach"&&t==="leicht"&&sessionsOf(d).length)pref=["Schokoladenmilch","Protein-Birchermüesli (kleine Portion)"];
  const avail=optionsFor(sk).map(o=>o.n);
  if(pref&&!pref.length)return [];
  let c=pref?pref.filter(n=>avail.includes(n)):avail.slice();
  (state.custom[sk]||[]).forEach(n=>{if(!c.includes(n))c.push(n)});
  if(!c.length)c=avail;
  const ctx=dishContext(k,sk),ok=c.filter(n=>fitsCtx(n,sk,ctx));
  return ok.length?ok:c;
}
function preferred(k,sk,pool){const ctx=dishContext(k,sk),p=pool.filter(n=>prefCtx(n,sk,ctx));return p.length?p:pool}
function autoFill(){
  const used={};
  DAYS.forEach(([k])=>{const d=state.plan[k];d.x={};if(d.mp){const pv=state.plan[prevKey(k)];d.s.mittag=pv.s.abend||""}
    SLOTS.forEach(([sk])=>{
      if(sk==="mittag"&&d.mp)return;
      const c=candidates(k,sk);if(!c.length){d.s[sk]=NONE;return}
      let pool=c.filter(n=>!(sk==="abend"&&n===d.s.mittag));if(!pool.length)pool=c;
      if(!((sk==="abend"&&state.plan[nextKey(k)].t==="spiel")||(sk==="fruehstueck"&&d.t==="spiel")))pool=preferred(k,sk,pool);
      let pick;
      if((sk==="abend"&&state.plan[nextKey(k)].t==="spiel")||(sk==="fruehstueck"&&d.t==="spiel"))pick=pool[0];
      else{const eff=n=>(used[n]||0)-(isFav(n)?1:0)-(healthOf(n)-2)*0.5;const min=Math.min(...pool.map(eff));const best=pool.filter(n=>eff(n)===min);pick=best[Math.floor(Math.random()*best.length)]}
      d.s[sk]=pick;used[pick]=(used[pick]||0)+1;
    });
    balanceProtein(k,used)});
  mealprepBircher();
  syncMP();DAYS.forEach(([k])=>balanceProtein(k,used));syncMP();bmLock=new Set();
  save();renderTable();renderText();
}
/* Mealprep: Protein-Birchermüesli auf Vorrat. Grosse Portion am Vorabend machen,
   dann Frühstück an zwei Tagen hintereinander und/oder eine kleine Portion als Zvieri bzw. nach dem Training. */
const BM="Protein-Birchermüesli",BMS="Protein-Birchermüesli (kleine Portion)";
function bmOK(k,sk){if(isHidden(sk==="fruehstueck"?BM:BMS))return false;if(sk==="fruehstueck"&&state.plan[k].t==="spiel")return false;
  return fitsCtx(sk==="fruehstueck"?BM:BMS,sk,dishContext(k,sk))}
let bmLock=new Set();
function mealprepBircher(){let skip=0,batches=0;bmLock=new Set();
  DAYS.forEach(([k],i)=>{const d=state.plan[k];if(skip){skip--;return}
    if(batches>=2||!d.mp||!bmOK(k,"fruehstueck"))return;
    const nk=nextKey(k),nd=state.plan[nk],two=i<6&&nd.mp&&bmOK(nk,"fruehstueck");
    if(d.s.fruehstueck!==BM&&!(two&&Math.random()<0.6))return;
    d.s.fruehstueck=BM;bmLock.add(k+"|fruehstueck");batches++;skip=1;
    if(two){nd.s.fruehstueck=BM;bmLock.add(nk+"|fruehstueck");skip=2}
    const sn=["nach","vor"].find(sk=>d.s[sk]&&d.s[sk]!==BMS&&bmOK(k,sk)&&(sk==="nach"||!isProtRich(d.s[sk],sk)));
    if(sn&&(!two||Math.random()<0.5)){d.s[sn]=BMS;bmLock.add(k+"|"+sn)}
    else if(!two){/* nur ein Tag: dann mindestens als Snack wiederverwenden */const s2=["nach","vor"].find(sk=>d.s[sk]&&bmOK(k,sk));if(s2){d.s[s2]=BMS;bmLock.add(k+"|"+s2)}}
  })}
/* Protein auffüllen: tauscht Gerichte gegen passende, proteinreichere, bis der Tagesbedarf ungefähr gedeckt ist */
function balanceProtein(k,used){const d=state.plan[k],target=protTarget(k);
  const fixed=sk=>bmLock.has(k+"|"+sk)||(sk==="mittag"&&d.mp)||(sk==="abend"&&state.plan[nextKey(k)].t==="spiel")||(sk==="fruehstueck"&&d.t==="spiel");
  for(let round=0;round<4&&protDay(k)<target;round++){let best=null;
    SLOTS.forEach(([sk])=>{if(fixed(sk)||!d.s[sk])return;const cur=d.s[sk];
      let pool=preferred(k,sk,candidates(k,sk)).filter(n=>n!==cur&&!(sk==="abend"&&n===d.s.mittag)&&!(sk==="mittag"&&n===d.s.abend));
      pool.forEach(n=>{const gain=protOf(n)-protOf(cur);if(gain<=0)return;const sc=gain+healthOf(n)*2-((used&&used[n])||0)*8+(isFav(n)?4:0);if(!best||sc>best.sc)best={sk,n,sc,cur}})});
    if(!best)break;d.s[best.sk]=best.n;if(best.sk==="abend")syncMP();if(used){used[best.cur]=Math.max(0,(used[best.cur]||1)-1);used[best.n]=(used[best.n]||0)+1}}
}
function reroll(k,sk,btnId){
  if(sk==="mittag"&&state.plan[k].mp){reroll(prevKey(k),"abend",btnId);flash(`Znacht am ${dayName(prevKey(k))} und Zmittag am ${dayName(k)} neu`);return}
  const d=state.plan[k],cur=d.s[sk];
  let c=candidates(k,sk);if(!c.length)c=optionsFor(sk).map(o=>o.n);
  let pool=c.filter(n=>n!==cur&&!(sk==="abend"&&n===d.s.mittag)&&!(sk==="mittag"&&n===d.s.abend));
  if(!pool.length)pool=c.filter(n=>n!==cur);
  if(!pool.length){flash("Keine weitere passende Option.");return}
  const pf=new Set(preferred(k,sk,pool)),wt=n=>(isFav(n)?3:1)*(pf.has(n)?3:1);
  const wsum=pool.reduce((a,n)=>a+wt(n),0);let r=Math.random()*wsum,pick=pool[pool.length-1];
  for(const n of pool){r-=wt(n);if(r<0){pick=n;break}}
  d.s[sk]=pick;save();renderTable();renderText();
  const b=document.getElementById(btnId);if(b)b.focus();
}
let autoArmed=false;
document.addEventListener("click",e=>{const b=e.target.closest("[data-xdel]");if(!b)return;const [k,sk,i]=b.dataset.xdel.split("|"),d=state.plan[k];
  const n=d.x[sk].splice(+i,1)[0];save();renderTable();renderText();flash(`${n} entfernt`);
  const f=document.getElementById(b.id.replace(/xdel-.*/,"xadd-"+k+"-"+sk));if(f)f.focus()});
document.addEventListener("change",e=>{const s=e.target.closest&&e.target.closest("[data-daymv]");if(!s)return;moveDay(s.dataset.daymv,s.value)});
document.getElementById("mealsBtn").addEventListener("click",()=>{state.mealsOpen=!state.mealsOpen;mealFlip.clear();save();renderWeekTable()});
document.getElementById("week").addEventListener("click",e=>{const b=e.target.closest("[data-mtog]");if(!b)return;const key=b.dataset.mtog;mealFlip.has(key)?mealFlip.delete(key):mealFlip.add(key);renderWeekTable();
  const f=document.getElementById((mealOpen(...key.split("|"))?"mc-":"mm-")+key.replace("|","-"));if(f)f.focus()});
document.getElementById("foodBtn").addEventListener("click",()=>{state.food=state.food===false;save();renderTable();renderText();flash(state.food?"Mahlzeiten werden angezeigt":"Mahlzeiten ausgeblendet – nur Termine und Trainings")});
document.getElementById("vegBtn").addEventListener("click",()=>{state.veg=!state.veg;save();renderTable();renderText();renderLikes();
  const n=state.veg?DAYS.reduce((a,[k])=>a+SLOTS.filter(([sk])=>isMeat(sk,state.plan[k].s[sk])).length,0):0;
  flash(state.veg?(n?`Vegetarisch an · ${n} Gerichte mit Fleisch markiert, mit ↻ ersetzen`:"Vegetarisch an"):"Vegetarisch aus");});
/* ---------- Planner: Schule/Arbeit und Trainings dieser Woche übernehmen ---------- */
const PL_KEY="cz-planner-v1",PL_TRAIN=new Set(["unihockey","gym","match","sport","lauf","velo"]),PL_NAMES={unihockey:"Unihockeytraining",gym:"Gym",match:"Match",sport:"Sport",lauf:"Laufen",velo:"Velo"};
function plState(){try{const x=JSON.parse(localStorage.getItem("cz-planner-v1")||"null");return x&&x.tpl&&Object.values(x.tpl).some(d=>(d.b||[]).length)?x:null}catch(e){return null}}
function plWeek(st){const now=new Date(),mon=new Date(now.getFullYear(),now.getMonth(),now.getDate());mon.setDate(mon.getDate()-((mon.getDay()+6)%7));
  const key=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  let tsess=[];try{tsess=(JSON.parse(localStorage.getItem("u15-trainingseinheit-v1")||"null")||{}).sessions||[]}catch(e){}
  const out={};DAYS.forEach(([k],i)=>{const dt=new Date(mon);dt.setDate(mon.getDate()+i);const t=st.tpl[k]||{b:[]},o=(st.ov||{})[key(dt)];
    let b=(t.b||[]).filter(x=>!(o&&(o.del||[]).includes(x.id))).map(x=>(o&&o.mod&&o.mod[x.id])||x);if(o&&o.add)b=b.concat(o.add);
    const nm=x=>x.k==="gym"?((tsess.find(z=>z.id===x.sid)||{}).t||x.t||"Gym"):(x.t||PL_NAMES[x.k]);
    out[k]={train:b.filter(x=>PL_TRAIN.has(x.k)&&x.s).map(x=>({s:x.s,e:x.e||"",n:nm(x),k:x.k})).sort((a,c)=>a.s.localeCompare(c.s)),
      school:b.filter(x=>(x.k==="schule"||x.k==="arbeit")&&x.s).flatMap(x=>{const a=toMin(x.s),e=toMin(x.e);
        /* durchgehender Schul-/Arbeitstag: Mittagspause 12:00–13:00 einplanen, damit das Zmittag dort Platz hat */
        return a!=null&&e!=null&&a<=11*60+30&&e>=13*60+30?[{s:x.s,e:"12:00"},{s:"13:00",e:x.e}]:[{s:x.s,e:x.e||""}]}),
      rec:b.filter(x=>x.k==="rec"&&x.s).map(x=>({s:x.s,e:x.e||"",n:x.t||""})),
      other:b.filter(x=>x.k==="termin"&&x.s).map(x=>({s:x.s,e:x.e||"",n:x.t||""})),
      work:b.some(x=>x.k==="arbeit"),wake:t.wake||"",bed:t.bed||""}});return out}
function plDayType(tr){if(!tr.length)return "leicht";if(tr.some(x=>x.k==="match"))return "spiel";
  const mins=tr.reduce((a,x)=>{const s=toMin(x.s),e=toMin(x.e);return a+(e!=null&&e>s?e-s:60)},0);
  if(mins>=300)return "ganztag";if(tr.length>=2||mins>=150)return "intensiv";return "mittel"}
function renderPlBtn(){const b=document.getElementById("plBtn");if(b)b.hidden=!plState()}
function importPlanner(){const st=plState();if(!st){flash("Im Planner ist noch nichts eingetragen.");return}const w=plWeek(st);let n=0;
  ensureSleep();
  DAYS.forEach(([k],i)=>{const d=state.plan[k],x=w[k];d.ses=x.train.map(t=>t.k==="gym"?{s:t.s,e:t.e,n:"Gym: "+t.n,g:t.n}:{s:t.s,e:t.e,n:t.n});n+=d.ses.length;
    d.act=(d.act||[]).filter(a=>a.k!=="schule"&&a.k!=="arbeit"&&!a.pl).concat(x.school.map(c=>({k:x.work?"arbeit":"schule",s:c.s,e:c.e,pl:1})),x.rec.map(c=>Object.assign({k:"recovery",s:c.s,e:c.e,pl:1},c.n?{n:c.n}:{})),x.other.map(c=>Object.assign({k:"anderes",s:c.s,e:c.e,pl:1},c.n?{n:c.n}:{})));
    d.t=plDayType(x.train);d.mt={};
    /* Schlaf: Planner «Aufstehen am Tag k» = Nutrition «Aufstehen nach der Nacht vor k» */
    if(x.bed)state.sleepWeek[k].bed=x.bed;if(x.wake)state.sleepWeek[DAYS[(i+6)%7][0]].wake=x.wake});
  save();renderTable();renderText();flash(`Aus dem Planner übernommen: ${n} Trainings, Schule/Arbeit und Tagestypen dieser Woche. Die Essenszeiten passen sich an.`)}
document.getElementById("plBtn").addEventListener("click",importPlanner);
addEventListener("pageshow",renderPlBtn);
document.getElementById("mpBtn").addEventListener("click",()=>{const on=!mpAll();
  DAYS.forEach(([k])=>{state.plan[k].mp=on});save();renderTable();renderText();
  flash(on?"Mealprep an: Zmittag = Reste vom Znacht am Vorabend":"Mealprep aus");});
document.getElementById("autoBtn").addEventListener("click",e=>{
  const b=e.currentTarget;
  if(!autoArmed){autoArmed=true;b.textContent="Alle Mahlzeiten ersetzen?";b.classList.add("warn");
    setTimeout(()=>{autoArmed=false;b.textContent="Woche automatisch füllen";b.classList.remove("warn")},4000);return}
  autoArmed=false;b.textContent="Woche automatisch füllen";b.classList.remove("warn");
  autoFill();flash("Woche gefüllt. Mit ↻ tauschst du einzelne Mahlzeiten.");
});

/* ---------- Heute ---------- */
const BOTTLE=h=>`<svg width="${Math.round(h*0.5)}" height="${h}" viewBox="0 0 20 40" aria-hidden="true"><path class="wfillshape" d="M7.5 1.5h5v5l3.5 4.5v25.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V11l3.5-4.5z"/><path d="M7.5 4.5h5"/></svg>`;
const DRINKS=[[250,"Glas",`<svg width="22" height="26" viewBox="0 0 24 30" aria-hidden="true"><path class="wfillshape" d="M4 3h16l-2.1 23.3a1.6 1.6 0 0 1-1.6 1.5H7.7a1.6 1.6 0 0 1-1.6-1.5z"/></svg>`],[500,"0,5 l",BOTTLE(30)],[750,"0,75 l",BOTTLE(35)],[1000,"1 l",BOTTLE(40)],[1500,"1,5 l",BOTTLE(48)]];
const WATER_GOAL=2000;
function waterMl(lg){return lg.ml!=null?lg.ml:(lg.w||0)*250}
function fmtL(ml){return String(Math.round(ml/50)*50/1000).replace(".",",")+"\u00a0l"}
function slotName(sk){return SLOTS.find(x=>x[0]===sk)[1]}
function renderToday(){
  const tl=document.getElementById("hTimeline");if(!tl)return;
  ensureSleep();
  const today=startOfDay(new Date()),diff=Math.round((hDate-today)/864e5);
  const k=wkey(hDate),idx=DAYS.findIndex(x=>x[0]===k),d=state.plan[k],dk=dkey(hDate),lg=getLog(dk),canTick=diff<=0;
  const wake=toMin(state.sleepWeek[wkey(addDays(hDate,-1))].wake);const wk=wake===null?390:wake,noWake=wake===null;
  const {T,H,L,S,R}=planTimes(k,wk),sport=S.filter(x=>!x.rec);
  document.getElementById("hDate").textContent=diff===0?"Heute":diff===1?"Morgen":diff===-1?"Gestern":DAYS[idx][1];
  /* Morgen-Check, Beschwerden und Trainingsbewertung (shared/wellness.js) – nur für den heutigen Tag */
  const hc=document.getElementById("hCheck");if(hc&&window.CZW){hc.innerHTML=diff===0?CZW.cardHTML():"";
    if(!hc._czw){hc._czw=1;CZW.bindCard(hc,{statsHref:"stats/",onChange:()=>renderToday(),sleep:()=>{const y=state.sleepWeek[wkey(addDays(new Date(),-1))]||{};return {bed:y.bed||"",wake:y.wake||""}}})}}
  /* Teamtrainings und Spiele aus der Planung der Coaches */
  const ht=document.getElementById("hTeam");if(ht&&window.CZW&&CZW.teamHTML){ht.innerHTML=CZW.teamHTML(hDate);if(!ht._czw){ht._czw=1;document.addEventListener("czw-team",()=>renderToday());ht.addEventListener("click",e=>{if(CZW.teamClick)CZW.teamClick(e,()=>renderToday());else if(e.target.closest("[data-czw=su]"))CZW.openSuSetup(()=>renderToday())});CZW.suSync()}}
  document.getElementById("hDateSub").textContent=`${DAYS[idx][1]}, ${hDate.getDate()}. ${MONTHS[hDate.getMonth()]}`;
  // Hero
  document.getElementById("hHero").innerHTML=`<div class="hero" data-t="${d.t||""}">
    <span class="hicon">${d.t?icon(d.t,32):""}</span>
    <h3>${state.food===false?(S.length?"Trainingstag":"Dein Tag"):d.t?esc(typeName(d)):"Noch kein Tagestyp"}</h3>
    <p>${state.food===false?(S.length?"":"Kein Training geplant."):d.t?esc(TYPES[d.t].h):"Wähle einen Tagestyp, damit Vorschläge und Zeiten passen."}</p>
    <div class="hmeta">${S.map(x=>`<span class="pill">${esc(x.label)} ${fmtTime(x.s)}–${fmtTime(x.e)}</span>`).join("")}${d.tr?`<span class="pill">${esc(d.tr)}</span>`:""}${!S.length&&(d.t==="mittel"||d.t==="intensiv"||d.t==="ganztag"||d.t==="spiel")?`<span class="pill">Uhrzeit fehlt: unter «Tagestyp ändern» eintragen</span>`:""}
      <button type="button" class="typebtn" id="htypebtn-${k}" data-typemenu="${k}" data-t="${d.t||""}" aria-haspopup="dialog" aria-expanded="${menu.day===k}">Tagestyp ändern ▾</button><button type="button" class="addentry" id="hadd-${k}" data-addentry="${k}">＋ Eintrag</button></div>
  </div>`;
  // Banner: Matchday heute oder morgen
  let ban="";
  if(d.t==="spiel"){
    const now=new Date(),mins=now.getHours()*60+now.getMinutes();
    let cd="";if(diff===0&&sport.length&&sport[0].s>mins){const r=sport[0].s-mins;cd=`<div class="count">Erstes Spiel in ${r>=60?Math.floor(r/60)+" h ":""}${r%60} min</div>`}
    ban=`<div class="banner"><h3>Matchday</h3>${cd}<ul><li>Nur Bekanntes essen, nichts Neues ausprobieren.</li><li>Frühstück ca. 2–3 h vor dem ersten Spiel.</li><li>Zwischen den Spielen kleine Snacks und regelmässig Wasser.</li><li>Nach dem letzten Spiel: Kohlenhydrate und Protein.</li></ul></div>`;
  }else if(state.plan[nextKey(k)].t==="spiel"){
    const nt=nightOf(k),ab=d.s.abend;
    const sl=nt?(nt.dur>=480?`Dein Schlafplan: ${fmtTime(nt.bed)} bis ${fmtTime(nt.wake)} (${fmtDur(nt.dur)}). Gut so.`:`Für 8 h Schlaf spätestens um ${fmtTime(nt.wake-480)} ins Bett.`):"Mindestens 8 h schlafen.";
    ban=`<div class="banner"><h3>${diff===0?"Morgen":"Am "+DAYS[(idx+1)%7][1]} ist Matchday</h3><ul><li>Am Abend viele Kohlenhydrate${ab?`, z. B. ${esc(ab)}`:", z. B. Pasta"}.</li><li>Nichts Neues ausprobieren.</li><li>${esc(sl)}</li><li>Trinkflasche und Snacks für zwischen den Spielen einpacken.</li></ul></div>`;
  }
  document.getElementById("hBanner").innerHTML=ban;
  // Serien (nur heute)
  let st="";
  if(diff===0){
    const items=[
      [streak(x=>!!getLog(x).m.fruehstueck),"Tage mit Frühstück"],
      [streak(x=>!!getLog(x).m.nach,isSportDay),"Trainings mit Snack danach"],
      [streak(x=>waterMl(getLog(x))>=WATER_GOAL),"Tage mit 2 l Wasser"],
      [streak(x=>!!getLog(x).s),"Nächte mit mind. 8 h"]
    ].filter(x=>x[0]>=2);
    st=items.map(([n,t])=>`<span class="streak"><b>${n}</b>${t}</span>`).join("");
  }
  document.getElementById("hStreaks").innerHTML=st;
  // Zeitleiste
  const items=[];
  items.push({t:wk-1,kind:"wake"});
  SLOTS.forEach(([sk],o)=>{const v=d.s[sk]||NONE;if(sk==="nach"&&!sport.length&&!v)return;items.push({t:T[sk],kind:"meal",sk,o})});
  S.forEach(x=>items.push({t:x.s,kind:"session",x}));
  actsOf(d).forEach(a=>items.push({t:a.s,kind:"act",a}));
  const nt=nightOf(k);if(nt)items.push({t:nt.bed<720?nt.bed+1440:nt.bed,kind:"sleep",nt});
  const KR={wake:0,session:1,meal:2,act:3,sleep:4};items.sort((a,b)=>a.t-b.t||(KR[a.kind]??2)-(KR[b.kind]??2));
  tl.innerHTML=items.map(it=>{
    if(it.kind==="wake"){const ok=!!lg.s;
      return `<li class="tl${ok?" done":""}" data-time="${it.t}"><div class="tltime">${noWake?"":fmtTime(wk)}</div><div class="tlbody"><div class="tlhead"><span class="eyebrow">Aufstehen${noWake?" · Zeit im Wochenplan unter «Schlaf» eintragen":""}</span>
        <label class="tick"><input type="checkbox" id="tick-sleep" data-tick="sleep"${ok?" checked":""}${canTick?"":" disabled"}><span>${ok?"Mind. 8 h geschlafen":"Mind. 8 h geschlafen?"}</span></label></div></div></li>`}
    if(it.kind==="act"){const a=it.a;
      return `<li class="tl act" data-k="${a.k}" data-time="${it.t}"><div class="tltime"><span class="tpick"><span class="tshow" aria-hidden="true">${fmtTime(a.s)}</span><input type="time" class="tedit" id="hat-${a.i}" data-itime="${k}|act|${a.i}" value="${fmtTime(a.s)}" aria-label="Startzeit ${esc(a.label)} ändern" title="Uhrzeit ändern"></span></div><div class="tlbody">${actIcon(a.k,22)}<div><b>${esc(a.label)}</b><button type="button" class="draghandle tldh" id="hdha-${a.i}" data-drag="${k}|act|${a.i}" aria-label="${esc(a.label)} verschieben, auch mit Pfeiltasten" title="Ziehen zum Verschieben">⠿</button><div class="tlhint">${a.label!==actName(a.k)?esc(actName(a.k))+" · ":""}${fmtTime(a.s)}–${fmtTime(a.e)}</div>${actWarn(a.k,k)?`<p class="tlhint warn">${esc(actWarn(a.k,k))}</p>`:""}${ACT_INFO[a.k]?`<details class="info"><summary>Info</summary>${esc(ACT_INFO[a.k])}</details>`:""}</div></div></li>`}
    if(it.kind==="session"){const x=it.x;
      return `<li class="tl session" data-t="${d.t}" data-time="${it.t}"><div class="tltime"><span class="tpick"><span class="tshow" aria-hidden="true">${fmtTime(x.s)}</span><input type="time" class="tedit" id="hst-${x.i}" data-itime="${k}|ses|${x.i}" value="${fmtTime(x.s)}" aria-label="Startzeit ${esc(x.label)} ändern" title="Uhrzeit ändern"></span></div><div class="tlbody">${icon(d.t,22)}<div><b>${esc(x.label)}</b><button type="button" class="draghandle tldh" id="hdhs-${x.i}" data-drag="${k}|ses|${x.i}" aria-label="${esc(x.label)} verschieben, auch mit Pfeiltasten" title="Ziehen zum Verschieben">⠿</button><div class="tlhint">${x.named?esc(x.auto)+" · ":""}${fmtTime(x.s)}–${fmtTime(x.e)}</div>${gymLink(x)}</div></div></li>`}
    if(it.kind==="sleep"){const n=it.nt;
      return `<li class="tl sleepitem" data-level="${n.level}" data-time="${it.t}"><div class="tltime">${fmtTime(n.bed)}</div><div class="tlbody"><b>Schlafen</b><span class="ndur">${fmtShort(n.dur)}</span><span class="tlhint">bis ${fmtTime(n.wake)} · ${SLEEP_TEXT[n.level][0]}${n.dur<480?`. Für 8 h spätestens um ${fmtTime(n.wake-480)} ins Bett.`:""}</span></div></li>`}
    const sk=it.sk,v=d.s[sk]||NONE,done=!!lg.m[sk]&&!!v,opts=optionsFor(sk),known=!v||opts.some(o=>o.n===v);
    const h=H[sk],hint=h?(typeof h==="string"?`<p class="tlhint">${esc(h)}</p>`:`<p class="tlhint warn">${esc(h.t)}</p>`):"";
    const warn=state.veg&&isMeat(sk,v)?`<p class="tlhint warn">Nicht vegetarisch, bitte ersetzen.</p>`:isHidden(v)?`<p class="tlhint warn">Ausgeblendet, bitte ersetzen.</p>`:"";
    const info=detailFor(sk,v),rec=recipeFor(sk,v);
    return `<li class="tl meal${done?" done":""}" data-time="${it.t}"><div class="tltime"><span class="tpick"><span class="tshow" aria-hidden="true">${fmtTime(it.t)}</span><input type="time" class="tedit" id="hmt-${sk}" data-mtime="${k}|${sk}" value="${fmtTime(it.t)}" aria-label="Uhrzeit ${esc(slotName(sk))} ändern" title="Uhrzeit ändern"></span></div><div class="tlbody">
      <div class="tlhead"><span class="tlgrip"><button type="button" class="draghandle" id="hdh-${sk}" data-drag="${k}|${sk}" aria-label="${esc(slotName(sk))} verschieben, auch mit Pfeiltasten" title="Ziehen zum Verschieben">⠿</button><span class="eyebrow">${esc(L[sk]||slotName(sk))}</span></span>${v?`<label class="tick"><input type="checkbox" id="tick-${sk}" data-tick="${sk}"${done?" checked":""}${canTick?"":" disabled"}><span>${done?"Gegessen":"Abhaken"}</span></label>`:""}</div>
      ${dishPick(`hsel-${sk}`,k,sk,v,slotName(sk),true)}${extraChips(k,sk,"h")}
      ${v?scoreHTML(v,"inline"):""}${v?extrasOf(k,sk).map(n=>scoreHTML(n,"inline x")?`<span class="xscore">+ ${esc(n)}</span>${scoreHTML(n,"inline x")}`:"").join(""):""}
      ${warn}${hint}
      <div class="tlactions"><button type="button" class="minibtn" id="hrr-${sk}" data-reroll="${k}|${sk}" aria-label="Anderer Vorschlag: ${esc(slotName(sk))}" title="Anderer Vorschlag">↻</button>${extraAdd(k,sk,"h")}${v?`<button type="button" class="minibtn favbtn" id="hfav-${sk}" data-fav="${esc(v)}" aria-pressed="${isFav(v)}" aria-label="${esc(v)} als Favorit" title="Favorit">${isFav(v)?"♥":"♡"}</button>`:""}${rec?`<button type="button" class="minibtn" data-recipe="${esc(rec)}">Rezept</button>`:""}${info?`<details class="info"><summary>Info</summary>${esc(info)}</details>`:""}</div>
    </div></li>`;
  }).join("");
  // Wasser
  const ml=waterMl(lg),pct=Math.min(100,Math.round(ml/WATER_GOAL*100)),full=ml>=WATER_GOAL,hasE=(lg.e&&lg.e.length)||(lg.ml==null&&lg.w);
  {const g=protDay(k),t=protTarget(k),pp=Math.min(100,Math.round(g/t*100)),ok=g>=t*0.9;
  document.getElementById("hProt").innerHTML=`<div class="tlhead"><h2>Protein</h2><span class="pill">ca. ${g} g von ${t} g</span></div>
    <div class="wbar${ok?" full":""}" role="progressbar" aria-label="Protein heute laut Plan" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pp}"><div class="wfill" style="width:${pp}%"></div></div>
    <p class="hint">${ok?"Der Plan deckt den Proteinbedarf für heute.":`Es fehlen noch ca. ${t-g} g. Ein proteinreicher Snack hilft, z. B. Skyr mit Frucht.`} Richtwert: ${String(PROT_KG[state.plan[k].t||"leicht"]||1.4).replace(".",",")} g pro kg bei ${weightKg()} kg.</p>`}
  document.getElementById("hWater").innerHTML=`<div class="tlhead"><h2>Wasser</h2><span class="pill">${fmtL(ml)} von 2 l</span></div>
    <p class="hint">Tippe an, was du getrunken hast. Ziel: mind. 2&nbsp;l ausserhalb des Trainings.</p>
    <div class="drinks" role="group" aria-label="Getränk hinzufügen">${DRINKS.map(([v,l,ic])=>`<button type="button" class="drink" id="drink-${v}" data-drink="${v}" aria-label="${l} Wasser hinzufügen"${canTick?"":" disabled"}>${ic}<span>${l}</span></button>`).join("")}</div>
    <div class="wbar${full?" full":""}" role="progressbar" aria-label="Wasser heute" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><div class="wfill" style="width:${pct}%"></div></div>
    <div class="wrow"><span class="wpct${full?" full":""}">${pct} %</span><span class="hint">${full?"Ziel erreicht. Im Training zusätzlich trinken.":`Noch ${fmtL(WATER_GOAL-ml)} bis zum Ziel`}</span>${hasE&&canTick?`<button type="button" class="linkbtn" id="drinkUndo" data-drinkundo="1">Letztes rückgängig</button>`:""}</div>`;
}
document.addEventListener("click",e=>{
  const nb=e.target.closest("[data-hday]");
  if(nb){hDate=addDays(hDate,+nb.dataset.hday);renderToday();return}
  const dr=e.target.closest("[data-drink]");
  if(dr){const lg=ensureLog(dkey(hDate));if(lg.ml==null){lg.e=Array.from({length:lg.w||0},()=>250);lg.ml=(lg.w||0)*250}
    const v=+dr.dataset.drink;lg.e=(lg.e||[]).concat([v]);lg.ml+=v;pruneLog();save();renderToday();const a=document.getElementById(dr.id);if(a)a.focus();flash(`+ ${fmtL(v)}`);return}
  if(e.target.closest("[data-drinkundo]")){const lg=ensureLog(dkey(hDate));if(lg.ml==null){lg.e=Array.from({length:lg.w||0},()=>250);lg.ml=(lg.w||0)*250}
    const v=(lg.e||[]).pop();if(v){lg.ml=Math.max(0,lg.ml-v);save();renderToday();flash(`− ${fmtL(v)}`);const u=document.getElementById("drinkUndo")||document.getElementById("drink-250");if(u)u.focus()}return}
  const rr=e.target.closest("[data-reroll]");
  if(rr){const [k,sk]=rr.dataset.reroll.split("|");reroll(k,sk,rr.id);return}
});

/* ---------- Navigation ---------- */
const VIEWS=["heute","woche","gerichte","trainer"];
function showView(v,scroll){
  if(v==="bearbeiten")v="trainer";
  if(!VIEWS.includes(v))v="heute";
  VIEWS.forEach(x=>{document.getElementById("view-"+x).hidden=x!==v});
  document.querySelectorAll("[data-nav]").forEach(a=>{if(a.dataset.nav===v)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  closeMenu(false);if(scroll)window.scrollTo(0,0);
}
window.addEventListener("hashchange",()=>{const c=codeFrom(location.hash);if(c)importCode(c);else showView(location.hash.slice(1),true)});
document.getElementById("shareBtn2").addEventListener("click",()=>document.getElementById("shareBtn").click());

/* PDF-Export */
const TYPE_RGB={leicht:[226,242,232],mittel:[250,239,217],intensiv:[251,228,223],ganztag:[239,229,251],spiel:[227,236,250]};
function pdfSafe(s){return String(s||"").replace(/⅓/g,"1/3").replace(/★/g,"").replace(/[^\x00-\xFF–—•]/g,"")}
function buildPDF(){
  const {jsPDF}=window.jspdf;
  const doc=new jsPDF({orientation:"landscape",unit:"mm",format:"a4"});
  const W=297,H=210,M=12,INK=[20,35,44],MUTED=[96,112,121],ACC=[29,99,201],LINE=[220,227,232],SOFT=[244,247,249];
  const STRONG={leicht:[46,139,87],mittel:[183,121,31],intensiv:[194,65,45],ganztag:[122,63,194],spiel:[29,99,201]};
  const T=x=>pdfSafe(x);
  function band(title,sub){
    doc.setFillColor(...INK);doc.rect(0,0,W,22,"F");
    doc.setTextColor(255,255,255);doc.setFont("helvetica","bold");doc.setFontSize(19);doc.text(T(title),M,13.2);
    doc.setFont("helvetica","normal");doc.setFontSize(8.5);doc.setTextColor(185,200,210);doc.text(T(sub),M,18.4);
    if(state.name){doc.setFont("helvetica","bold");doc.setFontSize(12);doc.setTextColor(255,255,255);doc.text(T(state.name),W-M,12.6,{align:"right"})}
    if(state.veg){doc.setFont("helvetica","normal");doc.setFontSize(8.5);doc.setTextColor(150,215,175);doc.text("Vegetarisch",W-M,18.4,{align:"right"})}
  }
  band(state.food===false?"Wochenplan":"Wochenplan mit Ernährung","CZ Plan · Unihockey");
  // daily line
  doc.setFontSize(9);doc.setFont("helvetica","bold");doc.setTextColor(...INK);doc.text("Jeden Tag:",M,29.5);
  const lw=doc.getTextWidth("Jeden Tag:")+2;doc.setFont("helvetica","normal");doc.setTextColor(...MUTED);
  doc.text(T("mind. 8 h Schlaf  ·  mind. 2 l Wasser ausserhalb des Trainings"),M+lw,29.5);

  const links=[];
  const head=[["Mahlzeit"].concat(DAYS.map(()=>""))];
  const PT={};DAYS.forEach(([k])=>{PT[k]=planTimes(k,wakeFor(k)).T});
  const body=SLOTS.map(([sk,sn])=>[T(sn)].concat(DAYS.map(([k])=>{const v=state.plan[k].s[sk];if(!v&&!extrasOf(k,sk).length)return "–";return fmtTime(PT[k][sk])+"  "+T(fullDish(k,sk))+(sk==="mittag"&&state.plan[k].mp?"\n(Reste vom Vorabend)":"")+(recipeFor(sk,v)?"\n» Rezept":"")})));
  doc.setFontSize(7.2);const colW0=(W-2*M-32)/7-4.4;
  const headH=Math.max(24,...DAYS.map(([k])=>{const d=state.plan[k];const tl=d.t?Math.min(2,doc.splitTextToSize(T(typeName(d)),colW0).length):0;
    const ex=tzNames(d).concat(d.tr?[d.tr]:[]).reduce((a,e)=>a+Math.min(2,doc.splitTextToSize(T(e),colW0).length),0);return 9+4.4+tl*3.6+ex*3+2}));
  doc.autoTable({
    head,body,startY:33,margin:{left:M,right:M,bottom:16},theme:"grid",
    styles:{font:"helvetica",fontSize:7.8,cellPadding:{top:2.2,right:2.2,bottom:2.2,left:2.4},textColor:INK,lineColor:LINE,lineWidth:.2,valign:"top",overflow:"linebreak"},
    headStyles:{fillColor:SOFT,textColor:MUTED,fontStyle:"bold",fontSize:7,minCellHeight:headH,valign:"bottom"},
    bodyStyles:{minCellHeight:13},
    alternateRowStyles:{fillColor:[251,252,253]},
    columnStyles:{0:{cellWidth:32,fontStyle:"bold",fontSize:8.2,fillColor:SOFT}},
    didParseCell:c=>{
      if(c.section==="head"&&c.column.index>0){const t=state.plan[DAYS[c.column.index-1][0]].t;c.cell.styles.fillColor=TYPE_RGB[t]||SOFT}
      if(c.section==="body"&&c.column.index>0){const raw=c.cell.raw;if(raw==="–")c.cell.styles.textColor=[170,180,186];
        const k=DAYS[c.column.index-1][0],sk=SLOTS[c.row.index][0];if(recipeFor(sk,state.plan[k].s[sk]))c.cell.styles.textColor=ACC}
    },
    didDrawCell:c=>{
      if(c.section==="head"&&c.column.index>0){
        const [k,n]=DAYS[c.column.index-1];const d=state.plan[k];const col=STRONG[d.t]||[180,190,196];
        doc.setFillColor(...col);doc.rect(c.cell.x,c.cell.y,c.cell.width,1.6,"F");
        let y=c.cell.y+7;const x=c.cell.x+2.4,w=c.cell.width-4.4;
        doc.setFont("helvetica","bold");doc.setFontSize(10.5);doc.setTextColor(...INK);doc.text(T(n),x,y);y+=4.4;
        if(d.t){doc.setFontSize(7.2);doc.setTextColor(...col);doc.splitTextToSize(T(typeName(d)),w).slice(0,2).forEach(l=>{doc.text(l,x,y);y+=3.6})}
        doc.setFont("helvetica","normal");doc.setFontSize(6.8);doc.setTextColor(...MUTED);
        const extra=tzNames(d).concat(d.tr?[d.tr]:[]);
        extra.forEach(e=>{doc.splitTextToSize(T(e),w).slice(0,2).forEach(l=>{if(y<c.cell.y+c.cell.height-1){doc.text(l,x,y);y+=3}})});
      }
      if(c.section==="body"&&c.column.index>0){const k=DAYS[c.column.index-1][0],sk=SLOTS[c.row.index][0];const r=recipeFor(sk,state.plan[k].s[sk]);
        if(r)links.push({page:doc.internal.getCurrentPageInfo().pageNumber,x:c.cell.x,y:c.cell.y,w:c.cell.width,h:c.cell.height,r})}
    }
  });
  // legend
  let ly=doc.lastAutoTable.finalY+7;const colW=(W-2*M)/Object.keys(TYPES).length;
  Object.entries(TYPES).forEach(([k,t],i)=>{const x=M+i*colW;
    doc.setFillColor(...STRONG[k]);doc.roundedRect(x,ly-2.8,3.2,3.2,.6,.6,"F");
    doc.setFont("helvetica","bold");doc.setFontSize(7.6);doc.setTextColor(...INK);const nl=doc.splitTextToSize(T(t.n),colW-8);doc.text(nl,x+5,ly);
    doc.setFont("helvetica","normal");doc.setFontSize(7);doc.setTextColor(...MUTED);doc.text(doc.splitTextToSize(T(t.h),colW-8),x+5,ly+3.4*nl.length+0.6)});

  // recipes
  const used=[];DAYS.forEach(([k])=>SLOTS.forEach(([sk])=>{const r=recipeFor(sk,state.plan[k].s[sk]);if(r&&!used.includes(r))used.push(r)}));
  const pos={};
  if(used.length){
    doc.addPage();band("Rezepte","Zu den Mahlzeiten in diesem Plan");
    const cw=(W-2*M-12)/2;let col=0,y=34;
    used.forEach(name=>{const r=RECIPES[name];
      const steps=doc.setFontSize(9)&&doc.splitTextToSize(T(r.a),cw);
      const need=10+5+r.z.length*4.6+7+steps.length*4.4+8;
      if(y+need>H-16){if(col===0){col=1;y=34}else{doc.addPage();band("Rezepte","Zu den Mahlzeiten in diesem Plan");col=0;y=34}}
      const x=M+col*(cw+12);
      pos[name]={page:doc.internal.getCurrentPageInfo().pageNumber};
      doc.setFillColor(...ACC);doc.rect(x,y-4.6,1.2,6,"F");
      doc.setFont("helvetica","bold");doc.setFontSize(13);doc.setTextColor(...INK);doc.text(T(name),x+4,y);y+=8;
      doc.setFontSize(7.5);doc.setTextColor(...MUTED);doc.text("ZUTATEN",x,y);y+=5;
      doc.setFont("helvetica","normal");doc.setFontSize(9);doc.setTextColor(...INK);
      r.z.forEach(z=>{doc.text("•",x+1,y);doc.text(T(z),x+5,y);y+=4.6});
      y+=2.4;doc.setFont("helvetica","bold");doc.setFontSize(7.5);doc.setTextColor(...MUTED);doc.text("ZUBEREITUNG",x,y);y+=5;
      doc.setFont("helvetica","normal");doc.setFontSize(9);doc.setTextColor(...INK);doc.text(steps,x,y);y+=steps.length*4.4+10;
    });
  }
  links.forEach(l=>{if(pos[l.r]){doc.setPage(l.page);doc.link(l.x,l.y,l.w,l.h,{pageNumber:pos[l.r].page})}});
  // footer
  const pages=doc.getNumberOfPages();
  for(let i=1;i<=pages;i++){doc.setPage(i);doc.setFont("helvetica","normal");doc.setFontSize(7);doc.setTextColor(150,160,166);
    doc.text(T("Ernährungswoche"+(state.name?" · "+state.name:"")),M,H-7);doc.text(`Seite ${i} von ${pages}`,W-M,H-7,{align:"right"})}
  return doc;
}
let downloadsApi=null;
const pdfBtn=document.getElementById("pdfBtn");
if(window.claude&&typeof window.claude.use==="function"){
  window.claude.use("downloads").then(d=>{downloadsApi=d;pdfBtn.hidden=!d}).catch(()=>{pdfBtn.hidden=true});
}else{pdfBtn.hidden=false}
pdfBtn.addEventListener("click",()=>{
  if(!window.jspdf){flash("PDF konnte nicht erstellt werden: keine Internetverbindung.");return}
  const doc=buildPDF();
  const filename="Ernaehrungswoche"+(state.name?"_"+state.name.trim().replace(/\s+/g,"_"):"")+".pdf";
  if(downloadsApi){
    downloadsApi.save({filename,data:doc.output("blob")})
      .then(r=>flash(r.status==="saved"?"PDF gespeichert":"PDF übergeben"))
      .catch(e=>{const c=e&&e.code;
        if(c==="declined")flash("Speichern abgebrochen");
        else if(c==="rate_limited")flash("Bitte einen Moment warten und nochmals versuchen.");
        else{flash("PDF-Export ist hier nicht verfügbar.");pdfBtn.hidden=true}});
  }else{doc.save(filename)}
});

ensurePlans();loadActive();
document.getElementById("athlete").value=state.name||"";document.getElementById("kg").value=state.kg||"";
document.getElementById("vegToggle").checked=!!state.veg;
save();
renderPlates();renderPlanBar();renderAll();showView(codeFrom(location.hash)?"heute":location.hash.slice(1));
/* App auf dem Homescreen */
const isStandalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
/* iPhone: Links aus WhatsApp öffnen immer im Browser, die Homescreen-App hat einen eigenen Speicher */
function browserHint(){if(isStandalone||!/^https?:$/.test(location.protocol)||/claude/.test(location.hostname)||!isIOS)return;
  const b=document.getElementById("browserBanner");if(b)b.hidden=false}
let installEvt=null;
function showInstall(){
  let dismissed=false;try{dismissed=localStorage.getItem(KEY+"-noinstall")==="1"}catch(e){}
  if(isStandalone||dismissed||!/^https?:$/.test(location.protocol)||/claude/.test(location.hostname))return;
  const txt=document.getElementById("installText");
  if(installEvt){txt.textContent=" Dann öffnest du deinen Plan mit einem Tipp, auch ohne Browser.";document.getElementById("installBtn").hidden=false}
  else if(isIOS)txt.textContent=" In Safari unten auf «Teilen» (Quadrat mit Pfeil) tippen, dann «Zum Home-Bildschirm». Tipp: zuerst den Link vom Coach öffnen, dann speichern – so ist der Plan gleich in der App.";
  else if(matchMedia("(pointer:coarse)").matches)txt.textContent=" Im Browser-Menü ⋮ «Zum Startbildschirm hinzufügen» wählen.";
  else return;
  document.getElementById("installCard").hidden=false}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installEvt=e;showInstall()});
document.getElementById("installBtn").addEventListener("click",async()=>{if(!installEvt)return;installEvt.prompt();try{await installEvt.userChoice}catch(e){}installEvt=null;document.getElementById("installCard").hidden=true});
document.getElementById("installClose").addEventListener("click",()=>{document.getElementById("installCard").hidden=true;try{localStorage.setItem(KEY+"-noinstall","1")}catch(e){}});
if("serviceWorker" in navigator&&location.protocol==="https:"&&!/claude/.test(location.hostname)){navigator.serviceWorker.register("sw.js").catch(()=>{})}
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
showInstall();cloudInit();
/* ---------- Konto (gleiches Konto wie Planner und Workout): Plan vom Coach übernehmen ---------- */
const SB_URL="https://momvxwtwrciwrkepkeig.supabase.co",SB_KEY="sb_publishable_m4X4Gblz8gWM0XAngsjiiQ_K1WbhBVl",AKEY="cz-training-auth";
let sb=null,sbUser=null;
async function encodeObj(o){const data=new TextEncoder().encode(JSON.stringify(o));
  if(typeof CompressionStream!=="undefined"){try{return "z"+b64url(await pipe(data,new CompressionStream("deflate-raw")))}catch(e){}}return "b"+b64url(data)}
async function pullCoachPlan(){if(!sb||!sbUser)return;
  try{const {data,error}=await sb.from("nutrition_state").select("data,updated_at").eq("user_id",sbUser.id).maybeSingle();if(error||!data||!data.data||!data.data.p)return;
    if(state.coachUpd===data.updated_at&&state.plans.some(p=>p.id===state.coachPlan))return;
    const o=data.data,ok=await importCode(await encodeObj(o));
    if(ok){state.coachUpd=data.updated_at;state.coachPlan=state.active;save()}}catch(e){}}
async function sbInit(){try{sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:AKEY}})}catch(e){sb=null;return}
  try{const {data}=await sb.auth.getSession();sbUser=data&&data.session?data.session.user:null}catch(e){}
  if(sbUser){pullCoachPlan();coachCheck()}
  if(window.CZW)CZW.attach(sb,sbUser);
  sb.auth.onAuthStateChange((ev,s2)=>{const was=sbUser;sbUser=s2?s2.user:null;if(sbUser&&!was){pullCoachPlan();coachCheck();if(window.CZW)CZW.attach(sb,sbUser)}if(!sbUser&&window.CZW)CZW.attach(null,null)});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&sbUser)pullCoachPlan()})}
/* ---------- Coach: aktuellen Plan direkt an einen Spieler schicken (auch Änderungen) ---------- */
let sbCoach=false,cPlayers=[],cSent={};
const nrm=x=>String(x||"").trim().toLowerCase();
async function coachCheck(){try{const r=await sb.rpc("is_coach");sbCoach=!r.error&&r.data===true}catch(e){sbCoach=false}
  if(!sbCoach)return;try{let r=await sb.rpc("coach_players");if(r.error)r=await sb.rpc("my_players");cPlayers=(r.data||[]).slice().sort((a,b)=>String(a.name||a.email).localeCompare(String(b.name||b.email),"de"))}catch(e){}
  await loadSent();renderSendBtn()}
async function loadSent(){cSent={};const ids=cPlayers.map(p=>p.player_id);if(!ids.length)return;
  try{const r=await sb.from("nutrition_state").select("user_id,data,updated_at").in("user_id",ids);(r.data||[]).forEach(x=>cSent[x.user_id]=x)}catch(e){}}
function planObj(){return JSON.parse(JSON.stringify(planShare()))}
function sentTo(){/* Spieler, die genau diesen Plan (gleicher Name) haben */return cPlayers.filter(p=>cSent[p.player_id]&&nrm(cSent[p.player_id].data.n)===nrm(state.name))}
const changed=x=>JSON.stringify(x.data.p)!==JSON.stringify(state.plan)||!!x.data.v!==!!state.veg||(x.data.kg||null)!==(state.kg||null);
function guessWho(){const s=sentTo();if(s.length)return s[0].player_id;const n=nrm(state.name);const m=cPlayers.find(p=>nrm(p.name)===n)||cPlayers.find(p=>n&&nrm(p.name).split(" ")[0]===n.split(" ")[0]);return m?m.player_id:""}
function renderSendBtn(){const b=document.getElementById("sendPlBtn");if(!b)return;b.hidden=!sbCoach;if(!sbCoach)return;
  const s=sentTo(),dirty=s.some(x=>changed(cSent[x.player_id]));
  b.textContent=s.length?`📤 ${dirty?"Änderungen an":"An"} ${String(s[0].name||s[0].email).split(" ")[0]}${s.length>1?` +${s.length-1}`:""} schicken`:"📤 An Spieler schicken";
  b.classList.toggle("primary",dirty)}
function sendNowTxt(){const id=document.getElementById("sendWho").value,x=cSent[id];const el=document.getElementById("sendNow");
  if(!id){el.textContent="";return}if(!x){el.textContent="Hat noch keinen Plan von dir.";return}
  const same=nrm(x.data.n)===nrm(state.name);el.textContent=same?(changed(x)?`Hat «${x.data.n}» – deine Änderungen hier sind noch nicht geschickt.`:`Hat «${x.data.n}» schon in dieser Version.`):`Hat jetzt «${x.data.n||"Plan"}». Er wird durch «${state.name||"diesen Plan"}» ersetzt.`}
function openSend(){const sel=document.getElementById("sendWho");const g=guessWho();
  sel.innerHTML=`<option value="">– Spieler wählen –</option>`+cPlayers.map(p=>`<option value="${esc(p.player_id)}"${p.player_id===g?" selected":""}>${esc(p.name||p.email||"Spieler")}</option>`).join("");
  document.getElementById("sendErr").textContent="";sendNowTxt();document.getElementById("sendModal").hidden=false}
async function doSend(){const id=document.getElementById("sendWho").value,err=document.getElementById("sendErr"),btn=document.getElementById("sendGo");if(!id){err.textContent="Bitte einen Spieler wählen.";return}
  btn.disabled=true;err.textContent="";const now=new Date().toISOString(),p=cPlayers.find(x=>x.player_id===id),first=String(p.name||p.email||"Spieler").split(" ")[0];const done=[];
  try{save();const r=await sb.from("nutrition_state").upsert({user_id:id,coach_id:sbUser.id,data:planObj(),updated_at:now});if(r.error)throw r.error;done.push("Ernährungsplan");
    if(false){const q=await sb.from("planner_state").select("data").eq("user_id",id).maybeSingle();const prev=(q.data&&q.data.data)||null;
      const tpl=plannerTpl();if(prev&&prev.tpl)DAYS.forEach(([k])=>{((prev.tpl[k]&&prev.tpl[k].b)||[]).filter(b=>b.k==="gym").forEach(b=>tpl[k].b.push(b))});
      const school=Object.values(state.plan).some(d=>(d.act||[]).some(a=>a.k==="schule"));
      const data=Object.assign({},prev||{},{tpl,ov:{},upd:Date.now()});if(!data.prof)data.prof=school?"jung":"jung";if(data.food==null)data.food=true;if(data.goal==null)data.goal=9;delete data.view;
      const w=await sb.from("planner_state").upsert({user_id:id,data,updated_at:now});if(w.error)throw w.error;done.push("Wochenplan")}
    document.getElementById("sendModal").hidden=true;await loadSent();renderSendBtn();flash(`Plan an ${first} geschickt`)}
  catch(e){const m=String(e&&((e.code?e.code+": ":"")+(e.message||""))||e);err.textContent=(done.length?done.join(", ")+" geschickt, aber ":"")+(/nutrition_state/.test(m)&&/exist|find|schema/i.test(m)?"zuerst das SQL auf der Start-Seite in Supabase ausführen.":"Fehler: "+m)}
  btn.disabled=false}
document.getElementById("sendPlBtn").addEventListener("click",openSend);
window.czSendHook=()=>{if(!sbCoach)return;clearTimeout(window.czSendHook.t);window.czSendHook.t=setTimeout(renderSendBtn,300)};
document.getElementById("sendGo").addEventListener("click",doSend);
document.getElementById("sendWho").addEventListener("change",sendNowTxt);
document.getElementById("sendModal").addEventListener("click",e=>{if(e.target.id==="sendModal"||e.target.closest("[data-close]"))document.getElementById("sendModal").hidden=true});
{let has=false;try{has=!!localStorage.getItem(AKEY)}catch(e){}
 if(has&&!/claude/.test(location.hostname)){let tries=0;const go=()=>{if(window.supabase&&window.supabase.createClient){sbInit();return}if(++tries<150)setTimeout(go,100)};go()}}
/* ---------- Spieler-Paket (start/): Plan und daraus abgeleitete Planner-Woche ---------- */
function plannerTpl(){ensureSleep();const tpl={},GYM=/gym|kraft|athletik|krafttraining|fitness/i;
  DAYS.forEach(([k],i)=>{const d=state.plan[k],sw=state.sleepWeek,wake=sw[DAYS[(i+6)%7][0]].wake||(k==="sa"||k==="so"?"08:00":"06:30"),bed=sw[k].bed||(k==="fr"||k==="sa"?"22:30":"21:30");
    const {T,S}=planTimes(k,toMin(wake));const b=[],id=uid;
    actsOf(d).forEach(a=>{const kind=a.k==="schule"?"schule":a.k==="anderes"?"termin":"rec";const o={id:id(),k:kind,s:fmtTime(a.s),e:fmtTime(a.e)};if(kind!=="schule"&&a.label)o.t=a.label;b.push(o)});
    S.forEach(x=>{const nm=x.named?x.label:"";let kind=x.rec?"rec":d.t==="spiel"?"match":GYM.test(nm)?"sport":"unihockey";
      const o={id:id(),k:kind,s:fmtTime(x.s),e:fmtTime(x.e)};if(nm)o.t=nm;else if(x.rec)o.t="Active Recovery";b.push(o)});
    SLOTS.forEach(([sk])=>{const v=fullDish(k,sk);if(!v)return;b.push({id:id(),k:"essen",meal:sk,s:fmtTime(Math.round(T[sk]/5)*5),t:v})});
    tpl[k]={b,wake,bed}});
  return tpl}
window.czPlans=()=>{save();return state.plans.map(p=>({id:p.id,name:p.name||"",active:p.id===state.active}))};
window.czExport=(id,gyms)=>{const prev=state.active;if(id&&id!==prev)switchPlan(id);
  /* Gym-Einheiten von der Start-Seite: alte Einträge dieser Einheiten ersetzen, dann neu an den gewählten Tagen eintragen */
  if(gyms){const titles=new Set(gyms.titles||[]);DAYS.forEach(([k])=>{const d=state.plan[k];d.ses=(d.ses||[]).filter(x=>!(x.g&&titles.has(x.g)))});
    (gyms.place||[]).forEach(g=>{const d=state.plan[g.d];if(!d)return;if(!Array.isArray(d.ses))d.ses=[];if(!d.t||d.t==="leicht")d.t="mittel";const st=toMin(g.s);d.ses.push({s:g.s,e:fmtTime(st+60),n:"Gym: "+g.t,g:g.t})});save()}
  const obj=JSON.parse(JSON.stringify(planShare()));
  const tpl=plannerTpl(),school=Object.values(state.plan).some(d=>(d.act||[]).some(a=>a.k==="schule"));
  if(id&&id!==prev)switchPlan(prev);return {obj,tpl,school}};
{const c=codeFrom(location.hash);if(c)importCode(c)}
/* Design: Automatisch (wie Handy) · Dunkel · Hell */
(function(){const b=document.getElementById("themeBtn");if(!b)return;const L={"":"Automatisch",dark:"Dunkel",light:"Hell"};
  const get=()=>{try{return localStorage.getItem("cz-theme")||""}catch(e){return ""}};
  const show=()=>{const t=get();b.innerHTML=`<span class="tdot" aria-hidden="true"></span>Design: ${L[t]}`;b.setAttribute("aria-label",`Design: ${L[t]} – tippen zum Wechseln`)};
  b.addEventListener("click",()=>{const order=["","dark","light"];const n=order[(order.indexOf(get())+1)%3];try{n?localStorage.setItem("cz-theme",n):localStorage.removeItem("cz-theme")}catch(e){}
    if(n)document.documentElement.dataset.theme=n;else delete document.documentElement.dataset.theme;show()});show()})();
