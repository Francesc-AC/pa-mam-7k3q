/* =========================================================
   ELS JOCS · textos que es poden canviar (llapis ✏️ en GitHub)
   ========================================================= */

/* Sopa de lletres: cada nivell agafa un tema, en ordre, i torna a començar.
   Les paraules, en majúscules, amb els seus accents, sense espais ni guions, de 3 a 9 lletres.
   Cada tema necessita almenys 4 paraules de 6 lletres o menys. */
const TEMES_PARAULES = [
  { nom: "La gateta 🐱",          paraules: ["GATA","POTA","BIGOT","CUA","MIAU","LLANA","PEIX","ORELLA","SOFÀ","PILOTA","MANTA","LLET"] },
  { nom: "El teu roser 🌹",       paraules: ["ROSA","FULLA","TERRA","AIGUA","FLOR","ESPINA","ABELLA","PÈTAL","JARDÍ","ARREL","GESMIL","LLUM"] },
  { nom: "Xocolate i dolços 🍫",  paraules: ["XOCOLATE","COCA","MEL","SUCRE","PASTÍS","GALETA","CANELLA","FLAM","BUNYOL","NATA","GELAT","ORXATA"] },
  { nom: "Paella de diumenge 🥘", paraules: ["PAELLA","ARRÒS","TOMACA","FOC","SAL","OLI","CULLERA","PLAT","SAFRÀ","FESOLS","LLIMA","TAULA","POLLASTRE"] },
  { nom: "Sofà i 9-1-1 📺",       paraules: ["BOMBER","SIRENA","CASC","FOC","ESCALA","CAMIÓ","RESCAT","RÀDIO","EQUIP","TELE","SOFÀ","CAPÍTOL"] },
  { nom: "Música 🎶",             paraules: ["ESTOPA","GUITARRA","CANÇÓ","RUMBA","BALL","VEU","RITME","DISC","LLETRA","CONCERT","PIANO","FESTA"] },
  { nom: "Viatges ✈️",            paraules: ["ARMÈNIA","TOURÉM","MALETA","AVIÓ","MAPA","TREN","HOTEL","MUNTANYA","FOTO","PONT","LLAC","POSTAL"] },
  { nom: "La Ribera 🍊",          paraules: ["TARONJA","XÚQUER","SÉQUIA","HORTA","RIU","POBLE","CAMÍ","PLAÇA","MERCAT","FALLA","BARRACA","PONT"] },
  { nom: "Estiu ☀️",              paraules: ["PLATJA","SOL","MAR","ARENA","ONA","TOVALLA","GELAT","BARCA","CALOR","OMBRA","MELÓ","ESTIU"] },
  { nom: "A descansar 🌙",        paraules: ["LLIT","COIXÍ","MANTA","SOMNI","LLUNA","NIT","CALMA","SILENCI","PIJAMA","SOFÀ","ESTEL"] },
  { nom: "Nadal 🎄",              paraules: ["TORRÓ","ESTRELA","REIS","ARBRE","NEU","REGAL","NADALA","BETLEM","FESTA","CARTA","FAMÍLIA"] },
  { nom: "T'estime ❤️",           paraules: ["MAMA","FILL","BES","AMOR","COR","RIURE","CASA","JUNTS","ABRAÇADA","FAMÍLIA","FELIÇ","JULI"] },
];

/* {gat}, {gos} i {firma} es canvien pels seus noms */
const FRASES_NIVELL = [
  "Molt bé, mama! 🌹",
  "{gat} està ben orgullosa de tu 🐱💕",
  "Que bé se't dona! 🥰",
  "Miau! (vol dir: quina artista) 😻",
  "Un altre nivell! {firma} t'envia un beset 💋",
  "{gat} mou la cua de contenta 🐾",
  "Ho has fet preciós 💛",
];
const FRASES_ANIM = ["Molt bé! 💕", "Miau! 😻", "Així m'agrada 🐾", "Que bonic! 🌹", "Prrrr... 💛"];
/* De tant en tant, en passar de nivell. {gos} és un record tendre: només consells, res del dia a dia */
const FRASES_DESCANS = [
  "{gos} et recomana descansar un poquet els ulls 💛 El joc t'espera ací",
  "{gos} et recomana una onceta de xocolate entre nivell i nivell 🍫💛",
  "{gos} et recorda que eres la millor 🥇❤️",
];
