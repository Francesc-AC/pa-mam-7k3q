/* =========================================================
   PER A TU · versió adaptada als gustos de la mama
   Edita este fitxer des de GitHub (llapis ✏️).
   ========================================================= */

const CONFIG = {
  nom: "Mama",
  firma: "Francesc",
  inici: "2026-12-25",
  cumple: "07-21",
  whatsapp: "34663927396",                 // el teu número amb prefix, ex: "34612345678"
  ciutat: { nom: "Carcaixent", lat: 39.1219, lon: -0.4481 },
  fotos: [],
  gat: "Nala",           // noms per defecte dels peluts (ella els pot canviar)
  gos: "Nera",
};

const DATES_ESPECIALS = {
  "12-25": "Bon Nadal, mama!! 🎄💝 Este és el meu regal: una app només per a tu. Cada dia tindràs una carta meua 💌, {gat} t'esperarà per a esmorzar i el teu roser anirà florint 🌹 Obri-la quan vulgues, que sempre hi haurà alguna cosa bonica esperant-te. T'estime moltíssim ❤️🥰",
  "12-31": "Últim dia de l'any 🥂✨ Gràcies per un any més cuidant-me i estimant-me tant 💕 L'any que ve, més i millor!",
  "01-01": "Bon any nou, mama!! 🎉💛 Que siga un any ple de coses bones, de molta salut i de moltes roses 🌹",
  "01-06": "Bon dia de Reis! 👑🎁 Ja saps que el millor regal que tinc ets tu 💕",
  "07-21": "PER MOLTS ANYS, MAMA!!! 🎂🎉🥳 Hui és el teu dia i vull que el gaudisques moltíssim 💝 Gràcies per ser la millor mare del món. T'estime amb tot el meu cor ❤️🌹",
  "dia-mare": "Feliç dia de la mare!! 💐🌹 Hui el dia sencer és per a tu. Gràcies per tot, de veritat 🥹❤️",
};

const RASQUES = {
  "12-25": "Val per un dia sencer amb mi, sense mòbil i fent el que tu vulgues 📵💕",
  "07-21": "Val per un sopar on tu vulgues. Pague jo 😎🍽️",
};

/* Ixen quan toca una rosa del roser */
const SORPRESES = [
  "Esta rosa és per a tu 🌹💕",
  "Val per una abraçada ben forta 🤗",
  "Val per una tableta de xocolate 🍫😋",
  "Pla per a esta nit: sofà, manta i un capítol de 9-1-1 📺🚒",
  "{gat} et diu: miau 🐱💕",
  "{gos} t'envia besets 🐶💋",
  "Ets la millor mare del món 🥇❤️",
  "Que no se t'oblide descansar 😴🌙",
  "Has fet florir este roser 🌹🌱",
  "Estopa a tota veu, que el dia ho demana 🎶🎤",
  "Una paelleta este diumenge? 🥘💛",
  "Un racó tranquil com Tourém, per a tu 🇵🇹💛",
  "Hui toca acabar de treballar i posar els peus en alt 🛋️💕",
  "Val per un berenar amb mi, tu tries on ☕🍰",
  "Un dia d'estos, Armènia ens espera 🇦🇲✈️💛",
  "A la taula i al llit, al primer crit 🍽️😴 (i hui, primer a descansar)",
  "Gràcies per cuidar-me sempre tan bé 🥹❤️",
  "Val per una tarda de sofà amb tu i {gat} 🐱🛋️",
  "Ets el meu lloc tranquil, mama 🏡💕",
  "Hui et mereixes una onceta extra de xocolate 🍫✨",
  "Un estiu ple de sol i de calma t'espera ☀️🌊",
  "Val per un capítol de 9-1-1 sense que ningú et moleste 📺🚒",
  "Pense en tu encara que no t'ho diga 💭❤️",
  "Estes roses creixen igual que el que t'estime 🌹🌱",
  "Val per una paella feta entre els dos 🥘👨‍🍳",
  "Una cançó d'Estopa i un somriure, per a tu 🎶😊",
  "Respira fondo: tot està bé 🌸💛",
  "Val per un passeig tranquil pel poble, junts 🚶‍♀️🚶‍♂️💕",
  "Que bonic és tindre't de mare 🥰🌹",
  "Has arribat a 30 roses: el roser està ple d'amor 🌹💝",
];

/* Com estàs hui? */
const ESTATS = [
  { emoji: "😊", nom: "Bé",            resposta: "Que bé, mama! M'alegra moltíssim 🥰💛",                                    wa: "Hui estic bé 😊" },
  { emoji: "😴", nom: "Cansada",       resposta: "Ai, mama... 🥺 Hui toca descansar: sofà, manteta i 9-1-1. Te'l mereixes 🛋️💕", wa: "Hui estic cansadeta 😴" },
  { emoji: "😕", nom: "Regular",       resposta: "Vaja, mama 🫂 Vols que et cride? Dona-li al botó i m'ho dius 💕",            wa: "Hui estic regular... 😕" },
  { emoji: "🥰", nom: "Molt contenta", resposta: "Ooh, que bonic! 🥰 Conta-m'ho tot, que vull saber-ho 💛",                    wa: "Hui estic molt contenta 🥰" },
];

/* ---------- ELS PELUTS ---------- */
/* Quan els toca. {gat} i {gos} es canvien pels seus noms */
const FRASES_GAT = [
  "Miau 🐱 (vol dir que t'estime)",
  "Prrrr... prrrr... 💕",
  "{gat} diu que hui estàs guapíssima 😻",
  "{gat} vol que descanses un poquet 😴",
  "Miau! Una onceta de xocolate per a tu i una llauneta per a mi? 🍫🐟",
  "{gat} s'ha posat a la teua falda 🥰",
  "Miau miau! Que tingues un dia preciós 🌹",
  "{gat} vol vore 9-1-1 amb tu al sofà 📺🛋️",
];
// {gos} és la gosseta que ja no està: frases tendres de record, sense coses del dia a dia
const FRASES_GOS = [
  "{gos} hui et recomana descansar i vore 9-1-1 📺💛",
  "{gos} et cuida des d'on està 🐶🌟",
  "{gos} et diu que t'estima molt 💕",
  "{gos} et recomana una onceta de xocolate 🍫💛",
  "{gos} hui et recomana posar Estopa i somriure 🎶😊",
  "{gos} et recorda que eres la millor 🥇❤️",
  "{gos} t'envia besets de part de {firma} 💋",
];
const FRASES_JOC = [
  "Quin partidàs! 🎾 {gat} està encantada",
  "{gat} ha atrapat la pilota! 🐱⚽",
  "Has guanyat tu, com sempre 😄🏆",
  "{gat} en vol una altra! 🐱🧶",
];
const FRASES_MENJAR = [
  "Ja ha esmorzat! 🍽️ Ara esmorza tu també, mama ☕💛",
  "Ñam ñam! 😋 {gat} et dona les gràcies",
  "Panxeta plena, cor content 🐾💕",
];

/* Ix a la nit (a partir de les 9), quan mira el mòbil abans de dormir */
const BONES_NITS = [
  "Bona nit, mama 🌙 Ara toca descansar, que te'l mereixes 😴💕",
  "A la taula i al llit, al primer crit! 🛏️😄 Hui el crit és meu: a descansar, mama 💛",
  "Tanca els ullets, mama 🌙✨ Demà t'espera una carta nova 💌",
  "Bona nit 🌙 Que dormes tan a gust com {gat} 🐱💤",
  "Hui has fet moltíssim. Ara a descansar, mama 💛😴",
  "Dolços somnis 🌙 (de xocolate, si pot ser 🍫)",
  "Bona nit, mama. T'estime fins a la lluna i tornada 🌙💕",
];

/* Cartes diàries, una per dia, en ordre */
const MISSATGES = [
  "Bon dia, mama ☀️💛 Només volia que començares el dia sabent que t'estime moltíssim 🥰",
  "Tu coneixes mitja Ribera i mitja Ribera et coneix a tu 😊 I jo, el més orgullós de ser el fill de la Juli 💕",
  "Si hui és un dia difícil, recorda que has pogut amb tots els d'abans 💪🌹 Amb este també, mama.",
  "Jo programe apps, però a mi em vas fer tu, amb tot el teu amor 💻❤️",
  "Recordatori amb amor: beu aigua i descansa un poquet, vale? 💧😴💕",
  "Gràcies per tindre tanta paciència quan vaig canviar de carrera 🙏 Si ara estic on estic, és gràcies a tu 💛",
  "Hui fes alguna cosa només per a tu: el sofà, la manta i un capítol de 9-1-1 🛋️📺🚒",
  "No t'ho dic prou, però estic molt orgullós de tu, mama 🥹❤️",
  "Quan era xicotet tu m'ho arreglaves tot 🧸 I encara ara ho continues fent. Gràcies per cuidar-me sempre 💕",
  "Pensa en el millor dia que hem passat junts ☀️ Jo ja el tinc triat... després me'l dius i a vore si coincidim 🥰",
  "Ets molt més forta del que et penses, mama 💪🌹",
  "Si estàs llegint açò, ja m'has fet feliç el dia 😊💛 Fins demà!",
  "Hui no cal que ho faces tot perfecte 🌸 Amb fer-ho ja és molt. I tu sempre fas moltíssim.",
  "T'envie una abraçada ben forta 🤗💕 La de veritat te la done quan em veges.",
  "Coses que m'has ensenyat: tractar bé la gent, no rendir-me mai i no anar a casa de ningú amb les mans buides 🎁💛",
  "Ets la meua persona preferida per a parlar de tot i de res ❤️🥰",
  "Si estàs cansada, para cinc minutets ☕ El món pot esperar, i tu t'ho mereixes 💕",
  "Que sàpies que hui estàs guapíssima 🌹✨ (ho diu l'app i ho dic jo)",
  "Sempre tens temps per a tothom 💛 Hui guarda't un ratet només per a tu, mama 🌸",
  "Ja queda menys per a acabar de treballar 💪 I després... sofà i descans, que te'l mereixes 🛋️💛",
  "Gràcies per estar sempre, fins i tot quan no t'ho demane 🫶❤️",
  "Pots cridar-me quan vulgues, mama 📱💕 Sempre tindré temps per a tu.",
  "Hui et recepte una onça de xocolate 🍫 Ordres del teu fill 🥰",
  "Hui t'envie una cosa que no es veu però que és enorme: tot el meu agraïment 🧡🙏",
  "Posa't una d'Estopa i canta-la a tota veu 🎶🎤 Que el dia s'ho mereix!",
  "Ja saps que a mi em costa dir coses boniques... per això he fet una app que te les diu cada dia 🥰💌",
  "Tu sempre preguntes a tothom com està 💛 Hui pregunta-t'ho a tu mateixa, i cuida't molt 🌸",
  "{gat} i {gos} t'envien besets 🐱🐶💕 (i jo també)",
  "El teu roser creix un poquet cada dia 🌹 Com jo, gràcies a tu 🌱",
  "Que tingues un dia tan bo com una paella de diumenge 🥘💛",
  "Si algú hui et fa enfadar, recorda que tens un fill que sempre, sempre està de la teua part 🤗❤️",
  "Somies amb Armènia ✈️ Que els somnis bonics també es fan realitat, mama 💛",
  "Eixes coses que fas sense que ningú se n'adone? Jo sí que me n'adone. Gràcies, mama 🫶",
  "Tanca els ulls i imagina't a Tourém 🇵🇹 Aquell poblet tan tranquil on tant t'agradaria tornar... que hui el teu dia siga així de bonic 💛",
  "Mama, gràcies per ser casa, estigues on estigues 🏡💕",
  "Ja portem més d'un mes de cartes! 💌 I encara me'n queden moltíssimes per escriure't 🥰",
];
