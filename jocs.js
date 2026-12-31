/* =========================================================
   ELS JOCS DE LA MAMA · unir-ne tres, blocs i sopa de lletres
   Sense rellotge, sense anuncis i sense perdre mai: si s'encalla, la gateta ajuda.
   index.html crida Jocs.munta(...). Els textos són en jocs-paraules.js.
   ========================================================= */
window.Jocs = (function(){
  "use strict";
  const atzarDe = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const tria = (a, r) => a[Math.floor((r || Math.random)() * a.length)];
  const mescla = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor((r || Math.random)() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* =====================================================================
     UNIR-NE TRES: les regles (sense dibuix). El tauler és una llista de 7×8;
     cada fitxa és {k: quina és, e: "" | "h" fila | "v" columna | "b" voltant | "r" totes les iguals}
     ===================================================================== */
  const T3 = (() => {
    const C = 7, F = 8, N = C * F;
    const NOMS = ["gates", "roses", "peixos", "pilotes de llana", "gorres de mariner", "xocolates"];
    // les mantes van en blocs al mig, per files, i simètriques
    const mantes = q => [...Array(N).keys()].sort((a, b) => { const d = i => Math.abs((i / C | 0) - 3.5) * 1.1 + Math.abs(i % C - 3); return d(a) - d(b) || a - b; }).slice(0, q);
    // mode difícil: sempre les 6 fitxes, més coses per arreplegar, mantes des del principi i menys moviments
    function nivellFort(n){
      const quants = n < 4 ? 2 : 3, ks = mescla([0,1,2,3,4,5], atzarDe(n * 6133 + 71)).slice(0, quants);
      const cada = quants === 2 ? 15 + n * 2 : Math.min(16 + Math.floor(n / 2), 26), manta = mantes(Math.min(8 + n, 30));
      return { tipus:6, metes:ks.map(k => [k, cada]), manta, mov: Math.max(20, 26 - Math.floor(n / 4)) };
    }
    // cada nivell és sempre el mateix (surt del seu número)
    function nivell(n, fort){
      if (fort) return nivellFort(n);
      const r = atzarDe(n * 7919 + 13), tipus = n < 7 ? 5 : 6;
      const quants = n < 3 ? 1 : n < 9 ? 2 : 3;
      const ks = mescla([...Array(tipus).keys()], r).slice(0, quants);
      const cada = quants === 1 ? 10 + n * 2 : quants === 2 ? Math.min(11 + n, 20) : Math.min(8 + Math.floor(n / 2), 20);
      const metes = ks.map(k => [k, cada]);
      const manta = [];
      if (n >= 5 && n % 2){
        manta.push(...mantes(Math.min(6 + (n - 5), 24)));
      }
      const mov = Math.min(34, 18 + quants * 3 + (tipus === 6 ? 3 : 0) + (manta.length ? 4 : 0)) - Math.min(4, Math.floor(n / 12));
      return { tipus, metes, manta, mov };
    }
    const veins = (a, b) => { const dc = Math.abs(a % C - b % C), df = Math.abs((a / C | 0) - (b / C | 0)); return dc + df === 1; };
    function series(g){
      const s = [];
      for (let f = 0; f < F; f++) for (let c = 0; c < C;){ const i = f*C + c, k = g[i] ? g[i].k : -1; let n = 1; while (c + n < C && k >= 0 && g[i+n] && g[i+n].k === k) n++; if (n >= 3) s.push({ d:"h", c:[...Array(n)].map((_, j) => i + j) }); c += n; }
      for (let c = 0; c < C; c++) for (let f = 0; f < F;){ const i = f*C + c, k = g[i] ? g[i].k : -1; let n = 1; while (f + n < F && k >= 0 && g[i+n*C] && g[i+n*C].k === k) n++; if (n >= 3) s.push({ d:"v", c:[...Array(n)].map((_, j) => i + j*C) }); f += n; }
      return s;
    }
    const abast = (g, i) => { const f = i / C | 0, c = i % C, e = g[i].e, o = [];
      if (e === "h") for (let x = 0; x < C; x++) o.push(f*C + x);
      if (e === "v") for (let y = 0; y < F; y++) o.push(y*C + c);
      if (e === "b") for (let y = Math.max(0, f-1); y <= Math.min(F-1, f+1); y++) for (let x = Math.max(0, c-1); x <= Math.min(C-1, c+1); x++) o.push(y*C + x);
      if (e === "r"){ const q = {}; g.forEach(p => { if (p && p.k >= 0) q[p.k] = (q[p.k] || 0) + 1; }); const k = +Object.keys(q).sort((a, b) => q[b] - q[a])[0]; g.forEach((p, j) => { if (p && p.k === k) o.push(j); }); }
      return o; };
    // afig tot el que esclata en cadena
    function cadena(g, inici, jaFetes){
      const fora = new Set(inici), cua = [...fora], fetes = new Set(jaFetes || []);
      while (cua.length){ const i = cua.pop(); if (!g[i] || !g[i].e || fetes.has(i)) continue; fetes.add(i); for (const j of abast(g, i)) if (!fora.has(j)){ fora.add(j); cua.push(j); } }
      return fora;
    }
    // què passa amb el tauler tal com està: {fora:Set, noves:[[lloc, fitxa]]} o null
    function esclata(g, moguda){
      const s = series(g); if (!s.length) return null;
      const noves = [], usades = new Set(), nH = new Set(), nV = new Set();
      s.forEach(x => x.c.forEach(i => (x.d === "h" ? nH : nV).add(i)));
      const lloc = x => (moguda || []).find(m => x.c.includes(m) && !usades.has(m)) ?? x.c[x.c.length >> 1];
      const posa = (i, e, x) => { if (!usades.has(i)){ noves.push([i, { k: e === "r" ? -1 : g[i].k, e }]); usades.add(i); } x.fet = true; };
      s.filter(x => x.c.length >= 5).forEach(x => posa(lloc(x), "r", x));
      s.forEach(x => { if (x.fet) return; const creu = x.c.find(i => nH.has(i) && nV.has(i)); if (creu === undefined) return; const altres = s.filter(y => y.c.includes(creu)); if (altres.some(y => y.fet)) return; posa(creu, "b", x); altres.forEach(y => y.fet = true); });
      s.forEach(x => { if (!x.fet && x.c.length === 4) posa(lloc(x), x.d, x); });
      return { fora: cadena(g, s.flatMap(x => x.c)), noves };
    }
    // un canvi de fitxes: què esclata de colp per ser especials (o null)
    function especials(g, a, b){
      const A = g[a], B = g[b]; if (!A.e && !B.e) return null;
      if (A.e === "r" || B.e === "r"){
        if (A.e === "r" && B.e === "r") return { fora: new Set(g.keys()), noves: [] };
        const k = A.e === "r" ? B.k : A.k, r = A.e === "r" ? a : b;
        return { fora: cadena(g, [r, ...[...g.keys()].filter(i => g[i].k === k)], [r]), noves: [] };
      }
      return A.e && B.e ? { fora: cadena(g, [a, b]), noves: [] } : null;
    }
    const canvia = (g, a, b) => { const h = g.slice(); h[a] = g[b]; h[b] = g[a]; return h; };
    function jugades(g){
      const o = [];
      for (let i = 0; i < N; i++) for (const j of [i % C < C-1 ? i+1 : -1, i + C < N ? i+C : -1]){
        if (j < 0) continue;
        const e = especials(g, i, j) || esclata(canvia(g, i, j), [i, j]); if (e) o.push({ a:i, b:j, e });
      }
      return o;
    }
    function nou(tipus, r){
      for (;;){
        const g = []; for (let i = 0; i < N; i++){ let k; do k = Math.floor((r || Math.random)() * tipus); while ((i % C > 1 && g[i-1].k === k && g[i-2].k === k) || (i >= 2*C && g[i-C].k === k && g[i-2*C].k === k)); g.push({ k, e:"" }); }
        if (jugades(g).length) return g;
      }
    }
    function remena(g){
      for (let t = 0; t < 200; t++){ const h = mescla(g); if (!series(h).length && jugades(h).length) return h; }
      return null;
    }
    // caiguda: torna el tauler nou i d'on ve cada fitxa (files negatives = entra per dalt)
    function cau(g, tipus, r){
      const h = Array(N), ve = Array(N);
      for (let c = 0; c < C; c++){ let y = F - 1; for (let f = F - 1; f >= 0; f--) if (g[f*C+c]){ h[y*C+c] = g[f*C+c]; ve[y*C+c] = f; y--; } const buits = y + 1; for (; y >= 0; y--){ h[y*C+c] = { k: Math.floor((r || Math.random)() * tipus), e:"" }; ve[y*C+c] = y - buits; } }
      return { g:h, ve };
    }
    // la millor jugada per a la pista: la que més ajuda a les metes
    function pista(g, metes, manta){
      let m = null, mv = -1;
      for (const j of jugades(g)){ const h = canvia(g, j.a, j.b); let v = j.e.fora.size * .2 + j.e.noves.length * 3; for (const i of j.e.fora){ if (metes.some(q => q[1] > 0 && h[i].k === q[0])) v += 2; if (manta.includes(i)) v += 2; } if (v > mv){ mv = v; m = j; } }
      return m;
    }
    // resta de les metes i de les mantes el que ha esclatat
    function compta(g, fora, metes, manta){
      for (const i of fora){ const m = g[i] && metes.find(q => q[0] === g[i].k); if (m && m[1] > 0) m[1]--; const j = manta.indexOf(i); if (j >= 0) manta.splice(j, 1); }
    }
    const fet = (metes, manta) => !manta.length && metes.every(m => m[1] <= 0);
    return { C, F, N, NOMS, nivell, veins, series, esclata, especials, canvia, jugades, nou, remena, cau, pista, compta, fet };
  })();

  /* =====================================================================
     BLOCS: les regles. Tauler de 8×8 amb 0 (buit) o el número del color
     ===================================================================== */
  const BL = (() => {
    const M = 8;
    const de = t => t.map(l => l.split("/").map(x => [...x].map(Number)));
    const FACILS = de(["1","11","1/1","111","1/1/1","11/11","10/11","01/11","11/10","11/01"]);
    const MITJANS = de(["1111","1/1/1/1","111/010","010/111","10/11/10","01/11/01","110/011","011/110","10/11/01","01/11/10","100/111","001/111","111/100","111/001","11/10/10","11/01/01","10/10/11","01/01/11"]);
    const GRANS = de(["111/111","11/11/11","111/111/111","11111","1/1/1/1/1","100/100/111","001/001/111","111/100/100","111/001/001"]);
    const nivell = (n, fort) => fort ? { linies: Math.min(7 + n, 20), plens: Math.min(10 + n * 2, 24) } : { linies: Math.min(3 + n, 14), plens: n < 4 ? 0 : Math.min((n - 3) * 2, 18) };
    const cap = (t, p, f, c) => f >= 0 && c >= 0 && f + p.length <= M && c + p[0].length <= M && p.every((l, y) => l.every((v, x) => !v || !t[(f+y)*M + c+x]));
    const llocs = (t, p) => { const o = []; for (let f = 0; f <= M - p.length; f++) for (let c = 0; c <= M - p[0].length; c++) if (cap(t, p, f, c)) o.push([f, c]); return o; };
    const posa = (t, p, f, c, col) => { const h = t.slice(); p.forEach((l, y) => l.forEach((v, x) => { if (v) h[(f+y)*M + c+x] = col; })); return h; };
    function plenes(t){
      const o = new Set(); let n = 0;
      for (let i = 0; i < M; i++){ const f = [...Array(M)].map((_, j) => i*M + j), c = [...Array(M)].map((_, j) => j*M + i); for (const l of [f, c]) if (l.every(q => t[q])){ n++; l.forEach(q => o.add(q)); } }
      return { n, caselles:o };
    }
    const buida = (t, s) => t.map((v, i) => s.has(i) ? 0 : v);
    // com més solta quede la peça, pitjor; com més línies, millor
    function millor(t, p){
      let m = null, mv = -1e9;
      for (const [f, c] of llocs(t, p)){ const h = posa(t, p, f, c, 9), l = plenes(h); let v = l.n * 40;
        p.forEach((q, y) => q.forEach((k, x) => { if (!k) return; const a = f+y, b = c+x; for (const [i, j] of [[a-1,b],[a+1,b],[a,b-1],[a,b+1]]) v += i < 0 || j < 0 || i >= M || j >= M ? 1 : t[i*M+j] ? 1.4 : 0; }));
        const u = buida(h, l.caselles); for (let i = 0; i < M*M; i++) if (!u[i] && (i % M === 0 || u[i-1]) && (i % M === M-1 || u[i+1]) && (i < M || u[i-M]) && (i >= M*M-M || u[i+M])) v -= 5;
        if (v > mv){ mv = v; m = { f, c, v, t:u, n:l.n }; } }
      return m;
    }
    function tres(t, n, fort){
      const pGran = fort ? Math.min(.45, .28 + .02 * n) : Math.min(.24, .03 * n), pMitja = fort ? .5 : Math.min(.5, .2 + .03 * n);
      const una = () => { const r = Math.random(); return tria(r < pGran ? GRANS : r < pGran + pMitja ? MITJANS : FACILS); };
      const ordres = [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
      // les tres han de cabre, almenys en un ordre: així mai toca una mà impossible
      for (let i = 0; i < 40; i++){ const p = i < 30 ? [una(), una(), una()] : [tria(FACILS), tria(FACILS), tria(FACILS)]; for (const o of ordres){ let h = t; if (o.every(k => { const m = millor(h, p[k]); if (m) h = m.t; return m; })) return p; } }
      return [FACILS[0], FACILS[0], FACILS[1]];
    }
    function nou(n, fort){
      const t = Array(M*M).fill(0), q = nivell(n, fort).plens;
      // els blocs de partida van en parelles arrimades als costats, no escampats
      let k = 0; while (k < q){ const f = Math.floor(Math.random()*M), c = tria([0, 1, M-3, M-2]); const i = f*M + c; if (!t[i] && !t[i+1] && t.slice(f*M, f*M+M).filter(Boolean).length < 4){ const col = 1 + Math.floor(Math.random()*6); t[i] = t[i+1] = col; k += 2; } }
      return t;
    }
    // la gateta fa lloc: lleva files plenes fins que càpia alguna peça
    function feslloc(t, peces){
      const fora = new Set(); let h = t.slice(), voltes = 0;
      while (voltes < 2 || !peces.some(p => llocs(h, p).length)){
        let m = 0, mv = -1; for (let f = 0; f < M; f++){ const v = h.slice(f*M, f*M+M).filter(Boolean).length; if (v > mv){ mv = v; m = f; } }
        if (mv <= 0) break;
        for (let c = 0; c < M; c++) if (h[m*M+c]){ fora.add(m*M+c); h[m*M+c] = 0; } voltes++;
      }
      return { t:h, fora };
    }
    return { M, nivell, cap, llocs, posa, plenes, buida, millor, tres, nou, feslloc, tots:[...FACILS, ...MITJANS, ...GRANS] };
  })();

  /* =====================================================================
     SOPA DE LLETRES: les regles
     ===================================================================== */
  const SL = (() => {
    const pla = p => p.toUpperCase().replace(/Ç/g, "\u0001").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u0001/g, "Ç");
    const DIRS = [[0,1],[1,0],[1,1],[-1,1],[0,-1],[-1,0],[-1,-1],[1,-1]];
    const nivell = (n, fort) => fort ? { mida: n < 3 ? 8 : 9, paraules: Math.min(9, 6 + Math.floor((n - 1) / 2)), dirs: 8 } : ({ mida: Math.min(9, 6 + Math.floor((n - 1) / 3)), paraules: Math.min(8, 4 + Math.floor((n - 1) / 2)), dirs: n < 4 ? 2 : n < 8 ? 3 : n < 13 ? 4 : 8 });
    function nou(n, temes, fort){
      const { mida, paraules, dirs } = nivell(n, fort), tema = temes[(n - 1) % temes.length];
      for (let volta = 0; volta < 300; volta++){
        const triades = [];
        for (const p of mescla([...new Set(tema.paraules)])){ const q = pla(p), al = [...q].reverse().join(""); if (triades.length === paraules || q.length > mida || q.length < 2) continue;
          if (triades.some(x => { const y = pla(x); return y.includes(q) || q.includes(y) || y.includes(al) || al.includes(y); })) continue; triades.push(p); }
        const g = Array(mida * mida).fill(""), llocs = {}; let be = true;
        for (const p of triades.slice().sort((a, b) => b.length - a.length)){
          const q = pla(p), op = [];
          for (let f = 0; f < mida; f++) for (let c = 0; c < mida; c++) for (let d = 0; d < dirs; d++){ const [y, x] = DIRS[d], ff = f + y*(q.length-1), cc = c + x*(q.length-1); if (ff < 0 || cc < 0 || ff >= mida || cc >= mida) continue; if ([...q].every((l, i) => { const v = g[(f+y*i)*mida + c+x*i]; return !v || v === l; })) op.push([f, c, d]); }
          if (!op.length){ be = false; break; }
          const d = tria([...new Set(op.map(o => o[2]))]), o = tria(op.filter(o => o[2] === d)), [y, x] = DIRS[d];
          [...q].forEach((l, i) => g[(o[0]+y*i)*mida + o[1]+x*i] = l); llocs[p] = [o[0]*mida + o[1], (o[0]+y*(q.length-1))*mida + o[1]+x*(q.length-1)];
        }
        if (!be || !triades.length) continue;
        // en el mode difícil, les lletres de farcit són les de les paraules: despisten més
        const farcit = [...(fort ? triades.map(pla).join("") : "AAAEEEIOOULLRRSSTTNNMCDPBGVF")];
        for (let i = 0; i < g.length; i++) if (!g[i]) g[i] = tria(farcit);
        return { mida, tema:tema.nom, paraules:triades, g, llocs, fetes:[] };
      }
      return null;
    }
    // caselles entre dos punts en línia recta (o null)
    function linia(a, b, m){
      const f = a / m | 0, c = a % m, df = (b / m | 0) - f, dc = b % m - c, n = Math.max(Math.abs(df), Math.abs(dc));
      if (df && dc && Math.abs(df) !== Math.abs(dc)) return null;
      return [...Array(n + 1)].map((_, i) => (f + Math.sign(df)*i)*m + c + Math.sign(dc)*i);
    }
    const quina = (s, cel) => { const t = cel.map(i => s.g[i]).join(""), r = [...t].reverse().join(""); return s.paraules.find(p => !s.fetes.some(f => f[0] === p) && (pla(p) === t || pla(p) === r)); };
    return { pla, nivell, nou, linia, quina };
  })();

  /* =====================================================================
     DIBUIXOS
     ===================================================================== */
  const POTA = `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="#fff"><ellipse cx="12" cy="16" rx="5.4" ry="4.4"/><ellipse cx="4.8" cy="11" rx="2.1" ry="2.8"/><ellipse cx="9.2" cy="6.6" rx="2.1" ry="2.9"/><ellipse cx="14.8" cy="6.6" rx="2.1" ry="2.9"/><ellipse cx="19.2" cy="11" rx="2.1" ry="2.8"/></g></svg>`;
  const COLORS = ["", "#d9536f", "#e0a63a", "#4d8a5b", "#4a7fb0", "#8c7c69", "#7a62a8"];
  const usa = id => `<svg viewBox="0 0 48 48" aria-hidden="true"><use href="#${id}"/></svg>`;
  let o = null, arrel = null, J = null, so = null, viu = null, focusAbans = null;
  function simbols(){
    const cap = o.capGat.replace(/ class="ulls"/g, "").replace(/#gGat/g, "#jgGat"), mar = o.mariner;
    const petals = [0,72,144,216,288].map(a => `<ellipse cx="0" cy="-9" rx="9.6" ry="10.4" fill="#d9536f" stroke="#b9415d" transform="rotate(${a})"/>`).join("");
    const d = document.createElement("div");
    d.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
      <radialGradient id="jgGat" cx=".42" cy=".3" r=".85"><stop offset="0" stop-color="#a0907c"/><stop offset="1" stop-color="#776755"/></radialGradient>
      <radialGradient id="jgLlana" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#ffdc7c"/><stop offset="1" stop-color="#e5a62c"/></radialGradient></defs>
      <symbol id="jCap" viewBox="-33 -114 66 60">${cap}</symbol>
      <symbol id="j0" viewBox="0 0 48 48"><g transform="translate(24 86.5) scale(.755)">${cap}</g></symbol>
      <symbol id="j1" viewBox="0 0 48 48"><g transform="translate(24 24)"><path d="M12 14 Q22 12 21 21 Q12 22 9 15 Z M-12 14 Q-22 12 -21 21 Q-12 22 -9 15 Z" fill="#3d6b47"/>${petals}<circle r="9" fill="#e36e88"/><path d="M-.5 -.5 m-3.5 0 a3.5 3.5 0 1 1 7 0 a5.6 5.6 0 1 1 -11.2 0" stroke="#a8304a" stroke-width="1.8" fill="none" stroke-linecap="round"/></g></symbol>
      <symbol id="j2" viewBox="0 0 48 48"><path d="M32 24 L45 13 Q42 24 45 35 Z" fill="#3c86b8"/><path d="M17 13 Q23 5 29 13 Z" fill="#3c86b8"/><path d="M3 25 C9 9 27 8 36 24 C27 40 9 41 3 25 Z" fill="#62b1dd"/><path d="M5 28 C12 38 25 37 33 27 C24 33 13 33 5 28 Z" fill="#c9e8f6"/><circle cx="12" cy="22" r="3.6" fill="#fff"/><circle cx="12.4" cy="22" r="2.1" fill="#161616"/><path d="M19 16 Q23 24 19 32 M25 18 Q28 24 25 30" stroke="#3c86b8" stroke-width="1.8" fill="none" stroke-linecap="round"/></symbol>
      <symbol id="j3" viewBox="0 0 48 48"><path d="M34 37 Q42 45 46 38" stroke="#e5a62c" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="23" cy="24" r="18.5" fill="url(#jgLlana)"/><path d="M8 16 Q24 14 38 32 M6 24 Q20 20 32 39 M14 9 Q32 10 41 25 M10 35 Q16 18 34 10 M18 41 Q22 26 40 18" stroke="#bd8118" stroke-width="1.9" fill="none" stroke-linecap="round" opacity=".75"/></symbol>
      <symbol id="j4" viewBox="0 0 48 48"><g transform="translate(24 28.5) scale(1.12) translate(-1 106) ">${mar.replace(/#d6cec2/g, "#7f93b8").replace(/#e7e0d5/g, "#a9b8d3")}</g></symbol>
      <symbol id="j5" viewBox="0 0 48 48"><g transform="rotate(8 24 24)"><rect x="8" y="4" width="32" height="40" rx="5" fill="#5b3420"/><g fill="#7c4a2e"><rect x="11" y="7" width="12" height="10" rx="2"/><rect x="25" y="7" width="12" height="10" rx="2"/><rect x="11" y="19" width="12" height="10" rx="2"/><rect x="25" y="19" width="12" height="10" rx="2"/></g><path d="M7 28 L14 31 L20 27 L27 31 L34 27 L41 30 V40 Q41 45 36 45 H12 Q7 45 7 40 Z" fill="#8561b0"/><path d="M24 42 C17 37 19 32 22 33 Q24 34 24 35 Q24 34 26 33 C29 32 31 37 24 42 Z" fill="#fff"/></g></symbol>
      <symbol id="jh" viewBox="0 0 48 48"><path d="M1 24 L9 17 V31 Z M47 24 L39 17 V31 Z" fill="#fff" stroke="#161616" stroke-width="2" stroke-linejoin="round"/></symbol>
      <symbol id="jv" viewBox="0 0 48 48"><path d="M24 1 L17 9 H31 Z M24 47 L17 39 H31 Z" fill="#fff" stroke="#161616" stroke-width="2" stroke-linejoin="round"/></symbol>
      <symbol id="jb" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="none" stroke="#fff" stroke-width="5"/><circle cx="24" cy="24" r="22" fill="none" stroke="#161616" stroke-width="2.4" stroke-dasharray="7 6.8"/></symbol>
      <symbol id="jr" viewBox="0 0 48 48"><path d="M24 43 C1 27 4 7 16 7 Q23 7 24 14 Q25 7 32 7 C44 7 47 27 24 43 Z" fill="#161616"/><g fill="#fff"><ellipse cx="24" cy="26.5" rx="5" ry="4"/><ellipse cx="16.8" cy="21.6" rx="2" ry="2.7"/><ellipse cx="21.2" cy="17.6" rx="2" ry="2.7"/><ellipse cx="26.8" cy="17.6" rx="2" ry="2.7"/><ellipse cx="31.2" cy="21.6" rx="2" ry="2.7"/></g></symbol>
      <symbol id="jm" viewBox="0 0 48 48"><rect x="6" y="6" width="36" height="36" rx="8" fill="#f9dbe2" stroke="#d9839a" stroke-width="2.4"/><path d="M8 26 L26 8 M10 38 L38 10 M22 40 L40 22" stroke="#f3a9b9" stroke-width="5"/></symbol>
      <symbol id="jBlocs" viewBox="0 0 48 48"><g stroke="#fff" stroke-width="2"><rect x="4" y="17" width="14" height="14" rx="4" fill="#d9536f"/><rect x="4" y="31" width="14" height="14" rx="4" fill="#d9536f"/><rect x="18" y="31" width="14" height="14" rx="4" fill="#d9536f"/><rect x="18" y="17" width="14" height="14" rx="4" fill="#e0a63a"/><rect x="18" y="3" width="14" height="14" rx="4" fill="#e0a63a"/><rect x="32" y="31" width="14" height="14" rx="4" fill="#4d8a5b"/></g></symbol>
      <symbol id="jSopa" viewBox="0 0 48 48"><rect x="3" y="3" width="42" height="42" rx="10" fill="#fff" stroke="#ebe5df" stroke-width="2"/><rect x="6" y="17.5" width="36" height="13" rx="6.5" fill="#f3bcc8"/><g font-family="Inter,-apple-system,sans-serif" font-weight="800" font-size="11" text-anchor="middle" fill="#161616"><text x="12.5" y="15">R</text><text x="24" y="15">O</text><text x="35.5" y="15">S</text><text x="12.5" y="28">C</text><text x="24" y="28">O</text><text x="35.5" y="28">R</text><text x="12.5" y="41">A</text><text x="24" y="41">L</text><text x="35.5" y="41">M</text></g></symbol>
    </svg>`;
    document.body.appendChild(d.firstChild);
  }

  /* ================= SONS FLUIXETS ================= */
  const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  function sona(quins, pas){
    if (!J.so) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      so = so || new AC(); if (so.state !== "running") so.resume().catch(() => {});
      quins.forEach((n, i) => { const t = so.currentTime + i * (pas || .09), os = so.createOscillator(), g = so.createGain(); os.type = "sine"; os.frequency.value = NOTES[Math.min(n, 5)]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045, t + .015); g.gain.exponentialRampToValueAtTime(.0004, t + .38); os.connect(g).connect(so.destination); os.start(t); os.stop(t + .4); });
    } catch(e){}
  }

  /* ================= MARC COMÚ ================= */
  const JOCS = {
    tres:     { nom:"Unir-ne tres",     ico:"j1",     obri:obriTres,  ajuda:"Toca una fitxa i arrossega-la cap al costat per a unir-ne tres d'iguals 🐾" },
    blocs:    { nom:"Encaixar blocs",   ico:"jBlocs", obri:obriBlocs, ajuda:"Arrossega els blocs al tauler per a omplir files i columnes 🐾" },
    paraules: { nom:"Sopa de lletres",  ico:"jSopa",  obri:obriSopa,  ajuda:"Passa el dit per damunt de cada paraula de la llista 🐾" },
  };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; if (tag === "button") e.type = "button"; return e; };
  const desa = () => o.guarda("jocs", JSON.stringify(J));
  const espera = ms => new Promise(r => setTimeout(r, o.calma ? Math.min(ms, 90) : ms));
  function carrega(){
    J = { so:true, passats:0 };
    try { const g = JSON.parse(o.llig("jocs") || "null"); if (g && typeof g === "object") J = Object.assign(J, g); } catch(e){}
    for (const k in JOCS){ if (!J[k] || typeof J[k] !== "object") J[k] = {}; if (!Number.isInteger(J[k].n) || J[k].n < 1) J[k] = { n:1, vist:J[k].vist }; }
  }
  // La partida en marxa. El mode difícil (J[id].dif) té el seu tauler a part, en el mateix nivell:
  // en desactivar-lo, el tauler normal continua tal com estava.
  function partida(id){
    const E = J[id]; if (!E.dif) return E;
    if (!E.fort || typeof E.fort !== "object" || E.fort.n !== E.n) E.fort = { n:E.n };
    return E.fort;
  }
  function canviaMode(){
    const { id, prova, acabat } = viu; if (acabat || prova.ocupat && prova.ocupat() || arrel.querySelector(".j-velo")) return;
    J[id].dif = !J[id].dif; desa(); sona(J[id].dif ? [1, 4] : [4, 1]); obri(id);
    diu(J[id].dif ? "Mode difícil activat 🔥 Torna a tocar-lo per a llevar-lo" : "Tornem al mode normal 💛", true);
    arrel.querySelector(".j-dif").focus({ preventScroll:true });
  }
  function diu(text, content){
    if (!viu) return; viu.diu.textContent = o.nom(text);
    if (content){ viu.cara.classList.remove("content"); void viu.cara.offsetWidth; viu.cara.classList.add("content"); }
  }
  function botons(llista){
    const d = el("button", "j-dif"); d.textContent = "🔥 Més difícil"; d.setAttribute("aria-pressed", !!J[viu.id].dif); d.onclick = canviaMode;
    viu.baix.replaceChildren(...llista.map(([t, fn]) => { const b = el("button"); b.textContent = t; b.onclick = fn; return b; }), d);
  }
  function panell(titol, text, boto, fn, segon, fn2){
    const v = el("div", "j-velo"), p = el("div", "j-panell", `<svg viewBox="-33 -114 66 60" aria-hidden="true"><use href="#jCap" x="-33" y="-114" width="66" height="60"/></svg><h3></h3><p></p>`);
    p.setAttribute("role", "alertdialog"); p.setAttribute("aria-label", titol);
    p.querySelector("h3").textContent = titol; p.querySelector("p").textContent = o.nom(text);
    const b = el("button", "boto"); b.textContent = boto; b.onclick = () => { v.remove(); fn(); };
    const c = el("button", "enllac"); c.textContent = segon; c.onclick = () => { v.remove(); fn2(); };
    p.append(b, c); v.appendChild(p); arrel.appendChild(v); b.focus({ preventScroll:true });
  }
  // nivell superat: es guarda ja el següent, així pot tancar l'app sense perdre res
  function guanyat(id){
    const n = J[id].n; J[id] = { n:n + 1, vist:1, dif:!!J[id].dif }; J.passats++; desa(); sona([0, 2, 3, 5], .13); viu.acabat = true;
    const descans = J.passats % 4 === 0;
    panell(`Nivell ${n} superat! 🌹`, tria(descans ? FRASES_DESCANS : FRASES_NIVELL), "Següent nivell", () => obri(id), "Ja està per ara", tanca);
  }
  function obri(id){
    const joc = JOCS[id];
    if (!arrel){
      focusAbans = document.activeElement; arrel = el("section", "joc"); arrel.setAttribute("role", "dialog"); arrel.setAttribute("aria-label", joc.nom);
      o.enObrir(); document.body.appendChild(arrel);
    }
    if (viu && viu.neteja) viu.neteja();
    arrel.innerHTML = `<div class="j-cap"><button type="button" class="j-rodo">‹ Tornar</button><h2 tabindex="-1">${joc.nom}<small>Nivell ${J[id].n}${J[id].dif ? " · 🔥" : ""}</small></h2><button type="button" class="j-rodo" aria-label="Sons"></button></div>
      <div class="j-dalt"><svg class="j-cara" aria-hidden="true"><use href="#jCap"/></svg><p class="j-diu" role="status"></p></div>`;
    const [tornar, bSo] = arrel.querySelectorAll(".j-rodo");
    viu = { id, sub:arrel.querySelector("h2 small"), diu:arrel.querySelector(".j-diu"), cara:arrel.querySelector(".j-cara"), metes:el("div", "j-metes"), baix:el("div", "j-baix") };
    tornar.onclick = tanca;
    const pSo = () => { bSo.textContent = J.so ? "🔔" : "🔕"; bSo.setAttribute("aria-pressed", J.so); }; pSo();
    bSo.onclick = () => { J.so = !J.so; desa(); pSo(); sona([2]); };
    arrel.append(viu.metes); arrel.scrollTop = 0;
    joc.obri(viu); arrel.append(viu.baix);
    diu(J[id].vist ? J[id].n % 3 ? "Tranquil·la i sense presses 💛" : "{gat} juga amb tu 🐱💕" : joc.ajuda);
    J[id].vist = 1; desa();
    arrel.querySelector("h2").focus({ preventScroll:true });
  }
  function tanca(){
    if (!arrel) return; if (viu && viu.neteja) viu.neteja();
    viu = null; arrel.remove(); arrel = null; pintaMenu(); o.enTancar(); if (focusAbans && focusAbans.isConnected) focusAbans.focus({ preventScroll:true });
  }
  function pintaMenu(){
    o.menu.replaceChildren(...Object.keys(JOCS).map(id => { const b = el("button", "", `${usa(JOCS[id].ico)}<span>${JOCS[id].nom}</span><small>Nivell ${J[id].n}${J[id].dif ? " 🔥" : ""}</small>`); b.onclick = () => obri(id); return b; }));
  }

  /* ================= UNIR-NE TRES: pantalla ================= */
  function obriTres(jo){
    const E = partida("tres"), fort = !!J.tres.dif, def = T3.nivell(E.n, fort), { C, F, N } = T3;
    const bo = E.g && Array.isArray(E.g) && E.g.length === N && E.g.every(p => p && Number.isInteger(p.k) && p.k < def.tipus) && Array.isArray(E.metes) && Array.isArray(E.manta) && E.mov >= 0;
    const comenca = () => { E.g = T3.nou(def.tipus); E.metes = def.metes.map(m => m.slice()); E.manta = def.manta.slice(); E.mov = def.mov; };
    if (!bo){ comenca(); desa(); }
    let g = E.g.map(p => ({ k:p.k, e:p.e })), ocupat = false, triada = -1, t0 = null, tPista = 0;
    const tauler = el("div", "t-tauler"), caselles = [], dom = new Map(), meu = () => viu === jo;
    tauler.setAttribute("aria-label", "Tauler de fitxes");
    for (let i = 0; i < N; i++){ const c = el("div", "t-casella"); c.style.left = (i % C) * 100 / C + "%"; c.style.top = (i / C | 0) * 100 / F + "%"; caselles.push(c); tauler.appendChild(c); }
    arrel.append(tauler);
    const situa = (e, f, c) => { e.style.transform = `translate(${c*100}%,${f*100}%)`; };
    const cara = p => (p.e === "r" ? usa("jr") : `<svg viewBox="0 0 48 48" aria-hidden="true"><use href="#j${p.k}"/>${p.e ? `<use href="#j${p.e}"/>` : ""}</svg>`);
    function fitxa(p, f, c){ const e = el("div", "t-fitxa sense", `<div class="t-dins">${cara(p)}</div>`); situa(e, f, c); dom.set(p, e); tauler.appendChild(e); return e; }
    function tot(){ dom.forEach(e => e.remove()); dom.clear(); g.forEach((p, i) => fitxa(p, i / C | 0, i % C)); void tauler.offsetWidth; dom.forEach(e => e.classList.remove("sense")); }
    function pinta(){
      caselles.forEach((c, i) => c.classList.toggle("manta", E.manta.includes(i)));
      jo.metes.innerHTML = E.metes.map(([k, q]) => `<span class="j-meta${q <= 0 ? " fet" : ""}" aria-label="${T3.NOMS[k]}: ${q > 0 ? "en falten " + q : "fet"}">${usa("j" + k)}${q > 0 ? q : "✓"}</span>`).join("") +
        (def.manta.length ? `<span class="j-meta${E.manta.length ? "" : " fet"}" aria-label="mantes per plegar">${usa("jm")}${E.manta.length || "✓"}</span>` : "");
      jo.sub.textContent = `Nivell ${E.n}${fort ? " 🔥" : ""} · ${E.mov} ${E.mov === 1 ? "moviment" : "moviments"}`;
    }
    const llevaPista = () => { clearTimeout(tPista); tauler.querySelectorAll(".pista").forEach(e => e.classList.remove("pista")); };
    function mostraPista(){ llevaPista(); if (!meu() || ocupat) return; const p = T3.pista(g, E.metes, E.manta); if (p) [p.a, p.b].forEach(i => dom.get(g[i]).classList.add("pista")); }
    const programa = () => { clearTimeout(tPista); tPista = setTimeout(mostraPista, 15000); };
    jo.neteja = () => clearTimeout(tPista);
    const marca = i => { if (triada >= 0 && g[triada]) dom.get(g[triada]).classList.remove("triada"); triada = i; if (i >= 0) dom.get(g[i]).classList.add("triada"); };
    const mou = (i) => situa(dom.get(g[i]), i / C | 0, i % C);

    async function canvi(a, b){
      if (ocupat || !meu() || jo.acabat) return; ocupat = true; marca(-1); llevaPista();
      const esp = T3.especials(g, a, b); g = T3.canvia(g, a, b); mou(a); mou(b); await espera(240); if (!meu()) return;
      // «especials» mira les caselles d'abans del canvi: les dos mogudes esclaten igualment
      let r = esp || T3.esclata(g, [b, a]);
      if (!r){ g = T3.canvia(g, a, b); mou(a); mou(b); await espera(240); if (!meu()) return; ocupat = false; diu("Per ací no se'n junten tres. {gat} t'ensenya una pista 💡"); mostraPista(); return; }
      if (esp){ esp.fora.add(a); esp.fora.add(b); }
      E.mov--; let volta = 0, total = 0;
      while (r){
        total += r.fora.size; T3.compta(g, r.fora, E.metes, E.manta); pinta(); sona([Math.min(volta, 5), Math.min(volta + 2, 5)], .06);
        const h = g.slice(); r.fora.forEach(i => { const p = h[i]; if (p){ dom.get(p).classList.add("fora"); h[i] = null; } });
        const velles = [...r.fora].map(i => g[i]).filter(Boolean);
        r.noves.forEach(([i, p]) => { h[i] = p; fitxa(p, i / C | 0, i % C); });
        await espera(230); if (!meu()) return;
        velles.forEach(p => { const e = dom.get(p); if (e) e.remove(); dom.delete(p); });
        const q = T3.cau(h, def.tipus); g = q.g;
        g.forEach((p, i) => { if (!dom.has(p)) fitxa(p, q.ve[i], i % C); }); void tauler.offsetWidth;
        g.forEach((p, i) => { const e = dom.get(p); e.classList.remove("sense"); e.classList.add("cau"); mou(i); });
        await espera(350); if (!meu()) return; dom.forEach(e => e.classList.remove("cau"));
        r = T3.esclata(g); volta++;
      }
      if (T3.fet(E.metes, E.manta)) return guanyat("tres");
      if (!T3.jugades(g).length){ g = T3.remena(g) || T3.nou(def.tipus); tot(); diu("No en quedava cap: {gat} ho ha remenat tot 🐾", true); }
      else if (total >= 9) diu(tria(FRASES_ANIM), true);
      E.g = g; desa(); pinta(); ocupat = false; programa();
      if (E.mov <= 0) senseMoviments();
    }
    function senseMoviments(){
      panell("Quasi ho tens! 💛", "{gat} et porta 5 moviments més, perquè acabes tranquil·la 🐱", "Gràcies, continue", () => { E.mov = 5; desa(); pinta(); programa(); }, "Començar el nivell de nou", refes);
    }
    function refes(){ if (ocupat) return; triada = -1; comenca(); g = E.g.slice(); desa(); tot(); pinta(); programa(); diu("Tauler nou, sense presses 💛"); }

    const on = e => { const b = tauler.getBoundingClientRect(), c = Math.floor((e.clientX - b.left) / b.width * C), f = Math.floor((e.clientY - b.top) / b.height * F); return c < 0 || f < 0 || c >= C || f >= F ? -1 : f*C + c; };
    tauler.addEventListener("pointerdown", e => { if (ocupat || !e.isPrimary) return; const i = on(e); if (i < 0) return; e.preventDefault(); if (triada >= 0 && T3.veins(triada, i)){ const a = triada; return void canvi(a, i); } const igual = triada === i; marca(i); t0 = { i, x:e.clientX, y:e.clientY, igual }; try { tauler.setPointerCapture(e.pointerId); } catch(x){} });
    tauler.addEventListener("pointermove", e => { if (!t0 || ocupat) return; const dx = e.clientX - t0.x, dy = e.clientY - t0.y, m = tauler.clientWidth / C * .38; if (Math.max(Math.abs(dx), Math.abs(dy)) < m) return; const i = t0.i, c = i % C, f = i / C | 0; t0 = null; const c2 = c + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0), f2 = f + (Math.abs(dx) > Math.abs(dy) ? 0 : Math.sign(dy)); if (c2 < 0 || f2 < 0 || c2 >= C || f2 >= F) return marca(-1); canvi(i, f2*C + c2); });
    tauler.addEventListener("pointerup", () => { if (t0 && t0.igual) marca(-1); t0 = null; });
    tauler.addEventListener("pointercancel", () => { t0 = null; });
    botons([["💡 Pista", () => { if (!ocupat) mostraPista(); }], ["↻ De nou", refes]]);
    tot(); pinta(); programa(); if (E.mov <= 0) senseMoviments();
    jo.prova = { canvi, pista:() => T3.pista(g, E.metes, E.manta), ocupat:() => ocupat, g:() => g, posa:x => { g = x; E.g = g; tot(); pinta(); }, dom, E };
  }

  /* ================= ENCAIXAR BLOCS: pantalla ================= */
  function obriBlocs(jo){
    const E = partida("blocs"), fort = !!J.blocs.dif, def = BL.nivell(E.n, fort), M = BL.M, meu = () => viu === jo;
    const peces = () => { E.peces = BL.tres(E.t, E.n, fort).map(p => ({ p, c:1 + Math.floor(Math.random()*6) })); };
    const comenca = () => { E.t = BL.nou(E.n, fort); E.falten = def.linies; peces(); };
    const bo = Array.isArray(E.t) && E.t.length === M*M && Array.isArray(E.peces) && E.peces.length === 3 && E.peces.some(Boolean) && E.peces.every(q => !q || (Array.isArray(q.p) && Array.isArray(q.p[0]) && COLORS[q.c])) && E.falten > 0;
    if (!bo){ comenca(); desa(); }
    let ocupat = false, vol = null;
    const tauler = el("div", "b-tauler"), safata = el("div", "b-safata"), cel = [...Array(M*M)].map(() => el("div", "b-c"));
    tauler.setAttribute("aria-label", "Tauler de blocs"); tauler.append(...cel); arrel.append(tauler, safata);
    const pinta = () => {
      cel.forEach((c, i) => { c.className = "b-c" + (E.t[i] ? " b-ple" : ""); c.style.setProperty("--c", COLORS[E.t[i]] || ""); c.innerHTML = E.t[i] ? POTA : ""; });
      jo.metes.innerHTML = `<span class="j-meta">${usa("jBlocs")}${E.falten === 1 ? "Falta 1 línia" : `Falten ${E.falten} línies`}</span>`;
    };
    function dibuixPeca(q, mida){ const d = el("div", "b-peca"); d.style.gridTemplateColumns = `repeat(${q.p[0].length},${mida}px)`; d.style.gridAutoRows = mida + "px"; q.p.forEach(l => l.forEach(v => { const c = el("div", v ? "b-ple" : "", v ? POTA : ""); c.style.setProperty("--c", COLORS[q.c]); d.appendChild(c); })); return d; }
    function pintaSafata(){ safata.replaceChildren(...E.peces.map((q, i) => { const l = el("div", "b-lloc"); if (q){ l.appendChild(dibuixPeca(q, innerHeight <= 620 ? 14 : 18)); l.classList.toggle("no", !BL.llocs(E.t, q.p).length); l.addEventListener("pointerdown", e => agafa(e, i, l)); } return l; })); }
    const netejaMarques = () => cel.forEach((c, i) => { c.classList.remove("b-ombra", "b-pista", "b-fila"); if (!E.t[i]) c.style.removeProperty("--c"); });
    const midaCel = () => { const a = cel[0].getBoundingClientRect(), b = cel[1].getBoundingClientRect(); return { a, pas:b.left - a.left }; };
    function agafa(e, i, lloc){
      if (ocupat || vol || !meu() || jo.acabat || !e.isPrimary) return; e.preventDefault(); netejaMarques(); safata.querySelectorAll(".pista").forEach(x => x.classList.remove("pista"));
      const { pas } = midaCel(), q = E.peces[i], d = dibuixPeca(q, pas - 2); d.classList.add("b-vol"); arrel.appendChild(d); lloc.firstChild.style.visibility = "hidden";
      vol = { i, q, d, lloc, pas, w:q.p[0].length * pas, h:q.p.length * pas, on:null, id:e.pointerId };
      vol.dit = e.pointerType === "mouse" ? 0 : 46;   // la peça va per damunt del dit, que no la tape
      mou(e); addEventListener("pointermove", mou); addEventListener("pointerup", solta); addEventListener("pointercancel", solta);
    }
    function mou(e){
      if (!vol || e.pointerId !== vol.id) return;
      const x = e.clientX - vol.w / 2, y = e.clientY - vol.dit - (vol.dit ? vol.h : vol.h / 2); vol.d.style.transform = `translate(${x}px,${y}px)`;
      const { a, pas } = midaCel(), c = Math.round((x - a.left) / pas), f = Math.round((y - a.top) / pas); netejaMarques(); vol.on = null;
      if (!BL.cap(E.t, vol.q.p, f, c)) return; vol.on = [f, c];
      vol.q.p.forEach((l, yy) => l.forEach((v, xx) => { if (v){ const k = cel[(f+yy)*M + c+xx]; k.classList.add("b-ombra"); k.style.setProperty("--c", COLORS[vol.q.c]); } }));
      BL.plenes(BL.posa(E.t, vol.q.p, f, c, 1)).caselles.forEach(k => cel[k].classList.add("b-fila"));
    }
    function amolla(){ removeEventListener("pointermove", mou); removeEventListener("pointerup", solta); removeEventListener("pointercancel", solta); const v = vol; vol = null; if (v) v.d.remove(); netejaMarques(); return v; }
    function solta(e){
      if (!vol || e.pointerId !== vol.id) return; const v = amolla();
      if (v.on && e.type === "pointerup") colloca(v.i, v.on[0], v.on[1]); else if (v.lloc.firstChild) v.lloc.firstChild.style.visibility = "";
    }
    jo.neteja = amolla;
    async function colloca(i, f, c){
      const q = E.peces[i]; if (ocupat || !q || !BL.cap(E.t, q.p, f, c)) return; ocupat = true;
      E.t = BL.posa(E.t, q.p, f, c, q.c); E.peces[i] = null;
      const l = BL.plenes(E.t); pinta();
      // es guarda ja amb la línia resolta, per si tanca l'app a mitjan animació
      E.t = BL.buida(E.t, l.caselles); E.falten = Math.max(0, E.falten - l.n); const passa = !E.falten;
      if (!passa && !E.peces.some(Boolean)) peces();
      if (!passa) desa(); pintaSafata();
      if (l.n){ sona([1, 3, 5].slice(0, 1 + l.n), .08); l.caselles.forEach(k => cel[k].classList.add("b-fora")); if (l.n > 1 || Math.random() < .5) diu(tria(FRASES_ANIM), true); await espera(390); if (!meu()) return; pinta(); }
      else sona([0]);
      if (passa) return guanyat("blocs");
      ocupat = false; await comprova();
    }
    async function comprova(){
      if (E.peces.some(q => q && BL.llocs(E.t, q.p).length)) return;
      ocupat = true; const r = BL.feslloc(E.t, E.peces.filter(Boolean).map(q => q.p)); diu("No en cabia cap més: {gat} ha fet lloc amb la poteta 🐾", true);
      E.t = r.t; desa(); await espera(500); if (!meu()) return; r.fora.forEach(k => cel[k].classList.add("b-fora")); sona([3, 2, 0], .1); await espera(390); if (!meu()) return; ocupat = false; pinta(); pintaSafata();
    }
    function ajuda(){
      if (ocupat || vol) return; netejaMarques(); let m = null, qi = -1;
      E.peces.forEach((q, i) => { if (!q) return; const x = BL.millor(E.t, q.p); if (x && (!m || x.v > m.v)){ m = x; qi = i; } }); if (!m) return;
      [...safata.children].forEach((l, i) => l.classList.toggle("pista", i === qi));
      E.peces[qi].p.forEach((l, y) => l.forEach((v, x) => { if (v) cel[(m.f+y)*M + m.c+x].classList.add("b-pista"); })); diu("{gat} la posaria ací 🐾");
    }
    botons([["💡 Pista", ajuda], ["↻ De nou", () => { if (ocupat || vol) return; comenca(); desa(); pinta(); pintaSafata(); diu("Tauler nou, sense presses 💛"); }]]);
    pinta(); pintaSafata(); comprova();
    jo.prova = { E, colloca, ocupat:() => ocupat, posa:t => { E.t = t; pinta(); pintaSafata(); return comprova(); } };
  }

  /* ================= SOPA DE LLETRES: pantalla ================= */
  function obriSopa(jo){
    const E = partida("paraules"), meu = () => viu === jo, TINTES = ["#f3bcc8", "#f7dc98", "#b9dcc0", "#b8d8ee", "#d9cbee", "#e0d3c2", "#f8c9a6", "#cfe0a4"];
    const s0 = E.s; if (!s0 || !Array.isArray(s0.g) || s0.g.length !== s0.mida ** 2 || !Array.isArray(s0.paraules) || !Array.isArray(s0.fetes) || !s0.llocs){ E.s = SL.nou(E.n, TEMES_PARAULES, !!J.paraules.dif); desa(); }
    const S = E.s, m = S.mida, tauler = el("div", "s-tauler"), lletres = el("div", "s-lletres"), llista = el("div", "s-llista");
    let ini = -1, fi = -1, arros = false, tPista = 0;
    tauler.style.setProperty("--n", m); lletres.style.gridTemplateColumns = `repeat(${m},1fr)`; lletres.style.gridTemplateRows = `repeat(${m},1fr)`;
    lletres.append(...S.g.map(l => { const x = el("span"); x.textContent = l; return x; }));
    tauler.innerHTML = `<svg viewBox="0 0 ${m} ${m}" aria-hidden="true"></svg>`; tauler.append(lletres); tauler.setAttribute("aria-label", "Sopa de lletres");
    arrel.append(tauler, llista);
    const ratlla = (a, b, c) => `<line x1="${a % m + .5}" y1="${(a / m | 0) + .5}" x2="${b % m + .5001}" y2="${(b / m | 0) + .5}" stroke="${c}" stroke-width=".74" stroke-linecap="round"/>`;
    function pinta(){
      tauler.firstChild.innerHTML = S.fetes.map(f => ratlla(f[1], f[2], TINTES[S.paraules.indexOf(f[0]) % 8])).join("") + (ini >= 0 ? ratlla(ini, fi < 0 ? ini : fi, "#d9536f66") : "");
    }
    function pintaLlista(){
      llista.replaceChildren(...S.paraules.map((p, i) => { const x = el("span"); x.textContent = p; if (S.fetes.some(f => f[0] === p)){ x.className = "fet"; x.style.setProperty("--c", TINTES[i % 8]); } return x; }));
      jo.metes.innerHTML = `<span class="j-meta"></span><span class="j-meta">${S.fetes.length} de ${S.paraules.length}</span>`; jo.metes.firstChild.textContent = S.tema;
    }
    const on = e => { const b = tauler.getBoundingClientRect(), c = Math.floor((e.clientX - b.left) / b.width * m), f = Math.floor((e.clientY - b.top) / b.height * m); return [f, c]; };
    // el dit no va mai recte del tot: s'ajusta a la direcció més pròxima
    function ajusta(f, c){
      const f0 = ini / m | 0, c0 = ini % m, df = f - f0, dc = c - c0; if (!df && !dc) return ini;
      const a = Math.round(Math.atan2(df, dc) / (Math.PI / 4)), y = Math.round(Math.sin(a * Math.PI / 4)), x = Math.round(Math.cos(a * Math.PI / 4)); let n = Math.max(Math.abs(df), Math.abs(dc));
      while (n && (f0 + y*n < 0 || c0 + x*n < 0 || f0 + y*n >= m || c0 + x*n >= m)) n--;
      return (f0 + y*n)*m + c0 + x*n;
    }
    function prova(a, b){
      const l = SL.linia(a, b, m), p = l && SL.quina(S, l); if (!p) return false;
      S.fetes.push([p, a, b]); llevaPista(); sona([1, 3, 4], .08); diu(tria(FRASES_ANIM), true); pintaLlista(); desa();
      if (S.fetes.length === S.paraules.length){ jo.acabat = true; setTimeout(() => { if (meu()) guanyat("paraules"); }, o.calma ? 90 : 700); }
      return true;
    }
    const llevaPista = () => { clearTimeout(tPista); lletres.querySelectorAll(".pista").forEach(x => x.classList.remove("pista")); };
    jo.neteja = llevaPista;
    tauler.addEventListener("pointerdown", e => { if (jo.acabat || !e.isPrimary) return; const [f, c] = on(e); if (f < 0 || c < 0 || f >= m || c >= m) return; e.preventDefault(); try { tauler.setPointerCapture(e.pointerId); } catch(x){}
      // també val tocar la primera lletra i després l'última
      if (ini >= 0 && !arros){ const i = f*m + c, ok = i !== ini && prova(ini, i); if (ok || i === ini){ ini = fi = -1; pinta(); return; } }
      ini = f*m + c; fi = ini; arros = true; pinta(); });
    tauler.addEventListener("pointermove", e => { if (!arros) return; const n = ajusta(...on(e)); if (n !== fi){ fi = n; pinta(); } });
    tauler.addEventListener("pointerup", () => { if (!arros) return; arros = false; if (fi !== ini){ prova(ini, fi); ini = fi = -1; } pinta(); });
    tauler.addEventListener("pointercancel", () => { arros = false; ini = fi = -1; pinta(); });
    botons([["💡 Pista", () => { if (jo.acabat) return; llevaPista(); const p = S.paraules.find(x => !S.fetes.some(f => f[0] === x)), l = SL.linia(S.llocs[p][0], S.llocs[p][1], m); l.slice(0, 2).forEach(i => lletres.children[i].classList.add("pista")); diu(`{gat} ha vist com comença «${p}» 🐾`); tPista = setTimeout(llevaPista, 7000); }],
      ["↻ Una altra", () => { if (jo.acabat) return; delete E.s; obri("paraules"); }]]);
    pinta(); pintaLlista(); jo.prova = { S, prova };
  }

  /* opcions: menu (on van els botons), capGat i mariner (dibuixos de l'app), nom(text), guarda, llig, calma, enObrir, enTancar */
  function munta(opcions){ o = opcions; carrega(); simbols(); pintaMenu(); }
  return { munta, get obert(){ return !!arrel; }, _prova: { T3, BL, SL, obri, tanca, viu:() => viu } };
})();
