/* =========================================================
   ELS PELUTS EN 3D · Nala i Nera amb three.js (lib/three-r188b.min.js)
   index.html només crida Peluts3D.crea(...). Si el mòbil no pot
   amb el 3D, torna null i l'app dibuixa els peluts en SVG com abans.

   Com està fet:
   1. Els cossos són una sola superfície suau (es calcula en obrir l'app).
   2. El pèl són capes fines amb milers de pèls (fragment shader).
   3. Cada pelut té esquelet; les potes busquen el terra soles (IK)
      i tot es mou amb molles, així cap moviment talla l'anterior.
   ========================================================= */
window.Peluts3D = (function(){
  "use strict";
  const T = window.THREE;
  if (!T) return { crea: () => null };

  /* ---------- utilitats ---------- */
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const lim = (x, a, b) => x < a ? a : x > b ? b : x;
  const mescla = (a, b, t) => a + (b - a) * t;
  const suau = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const atzar = (a, b) => a + Math.random() * (b - a);
  function aleatori(s){ return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const color = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
  const barreja = (a, b, t) => [mescla(a[0], b[0], t), mescla(a[1], b[1], t), mescla(a[2], b[2], t)];

  /* ---------- 1. superfícies suaus a partir de formes simples ---------- */
  // Cada forma: {os, d(x,y,z)} → distància a la seua superfície (negativa per dins)
  function elipse(os, c, r){
    return { os, d(x, y, z){
      const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], e = (z - c[2]) / r[2];
      const k0 = Math.sqrt(a*a + b*b + e*e), k1 = Math.sqrt(a*a/(r[0]*r[0]) + b*b/(r[1]*r[1]) + e*e/(r[2]*r[2]));
      return k1 < 1e-6 ? -Math.min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1;
    } };
  }
  function tub(os, a, b, ra, rb){
    const dx = b[0]-a[0], dy = b[1]-a[1], dz = b[2]-a[2], l2 = dx*dx + dy*dy + dz*dz;
    return { os, d(x, y, z){
      const px = x-a[0], py = y-a[1], pz = z-a[2], t = lim((px*dx + py*dy + pz*dz) / l2, 0, 1);
      const qx = px - dx*t, qy = py - dy*t, qz = pz - dz*t;
      return Math.sqrt(qx*qx + qy*qy + qz*qz) - (ra + (rb - ra) * t);
    } };
  }
  const unio = (formes, k) => (x, y, z) => {
    let d = 1e9;
    for (let i = 0; i < formes.length; i++){
      const e = formes[i].d(x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k;
      d = Math.min(d, e) - h * h * k * .25;
    }
    return d;
  };
  // «surface nets»: converteix la distància en triangles
  function malla(sdf, mn, mx, h){
    const nx = Math.ceil((mx[0]-mn[0])/h)+1, ny = Math.ceil((mx[1]-mn[1])/h)+1, nz = Math.ceil((mx[2]-mn[2])/h)+1;
    const D = new Float32Array(nx*ny*nz), id = (i,j,k) => i + nx*(j + ny*k);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[id(i,j,k)] = sdf(mn[0]+i*h, mn[1]+j*h, mn[2]+k*h);
    const vert = new Int32Array(nx*ny*nz).fill(-1), pos = [], ind = [];
    const C = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
    const A = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
    for (let k = 0; k < nz-1; k++) for (let j = 0; j < ny-1; j++) for (let i = 0; i < nx-1; i++){
      const v = C.map(c => D[id(i+c[0], j+c[1], k+c[2])]); let n = 0, x = 0, y = 0, z = 0;
      for (const [a,b] of A) if ((v[a] < 0) !== (v[b] < 0)){
        const t = v[a] / (v[a] - v[b]); n++;
        x += C[a][0] + (C[b][0]-C[a][0])*t; y += C[a][1] + (C[b][1]-C[a][1])*t; z += C[a][2] + (C[b][2]-C[a][2])*t;
      }
      if (n){ vert[id(i,j,k)] = pos.length/3; pos.push(mn[0]+(i+x/n)*h, mn[1]+(j+y/n)*h, mn[2]+(k+z/n)*h); }
    }
    const cara = (a,b,c,d,gir) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; gir ? ind.push(a,c,b,a,d,c) : ind.push(a,b,c,a,c,d); };
    for (let k = 1; k < nz-1; k++) for (let j = 1; j < ny-1; j++) for (let i = 1; i < nx-1; i++){
      const d0 = D[id(i,j,k)] < 0;
      if (d0 !== D[id(i+1,j,k)] < 0) cara(vert[id(i,j-1,k-1)], vert[id(i,j,k-1)], vert[id(i,j,k)], vert[id(i,j-1,k)], !d0);
      if (d0 !== D[id(i,j+1,k)] < 0) cara(vert[id(i-1,j,k-1)], vert[id(i-1,j,k)], vert[id(i,j,k)], vert[id(i,j,k-1)], !d0);
      if (d0 !== D[id(i,j,k+1)] < 0) cara(vert[id(i-1,j-1,k)], vert[id(i,j-1,k)], vert[id(i,j,k)], vert[id(i-1,j,k)], !d0);
    }
    const nor = new Float32Array(pos.length), e = h * .4;
    for (let p = 0; p < pos.length; p += 3){
      for (let r = 0; r < 3; r++){
        const x = pos[p], y = pos[p+1], z = pos[p+2];
        let gx = sdf(x+e,y,z) - sdf(x-e,y,z), gy = sdf(x,y+e,z) - sdf(x,y-e,z), gz = sdf(x,y,z+e) - sdf(x,y,z-e);
        const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
        nor[p] = gx; nor[p+1] = gy; nor[p+2] = gz;
        if (r < 2){ const d = lim(sdf(x,y,z), -h, h); pos[p] -= gx*d; pos[p+1] -= gy*d; pos[p+2] -= gz*d; }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.BufferAttribute(nor, 3)); g.setIndex(ind);
    return g;
  }

  /* ---------- 2. el pèl ---------- */
  let texPel = null;
  function texturaPel(){
    if (texPel) return texPel;
    const N = 40, C = 10, r = aleatori(7), pts = [];
    for (let i = 0; i < C*C*C; i++) pts.push([r(), r(), r(), .5 + r()*.5, r()]);
    const dades = new Uint8Array(N*N*N*2); let o = 0;
    for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){
      const x = i*C/N, y = j*C/N, z = k*C/N, ci = Math.floor(x), cj = Math.floor(y), ck = Math.floor(z); let h = 0, g = 0;
      for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++){
        const p = pts[(ci+a+C)%C + C*((cj+b+C)%C + C*((ck+c+C)%C))];
        const d = Math.hypot(ci+a+p[0]-x, cj+b+p[1]-y, ck+c+p[2]-z), v = p[3] * (1 - d/.95);
        if (v > h){ h = v; g = p[4]; }
      }
      dades[o++] = Math.min(255, h*300); dades[o++] = g*255;
    }
    const t = new T.Data3DTexture(dades, N, N, N);
    t.format = T.RGFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping;
    t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true;
    return texPel = t;
  }
  // op: {dens: pèls per unitat, arrel: quant s'enfosqueix l'arrel, ris: quant s'arrissa, uVent}
  function materialPel(op, capa){
    const m = new T.MeshLambertMaterial({ vertexColors: true });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { tPel: {value: texturaPel()}, uDens: {value: op.dens / 10}, uArrel: {value: op.arrel}, uRis: {value: op.ris || 0}, uVent: op.uVent });
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
        attribute vec4 aPel; uniform vec3 uVent; varying vec3 vRep; varying float vCapa; varying float vLlarg;
        ${capa ? "attribute float aCapa;" : ""}`)
        .replace("#include <begin_vertex>", `
        ${capa ? "float cp = aCapa;" : "float cp = 0.0;"}
        vRep = position; vCapa = cp; vLlarg = aPel.w;
        vec3 transformed = position + aPel.w * (normal * cp * (1.0 - .28 * cp) + (aPel.xyz + uVent) * cp * cp);`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
        uniform highp sampler3D tPel; uniform float uDens, uArrel, uRis; varying vec3 vRep; varying float vCapa; varying float vLlarg;`)
        .replace("#include <color_fragment>", `#include <color_fragment>
        vec3 q = vRep + uRis * vCapa * sin(vRep.yzx * 23.0 + vCapa * 4.5 + vec3(0.0, 2.0, 4.0));
        vec2 pel = texture(tPel, q * uDens).rg;
        ${capa ? "if (vLlarg < .004 || pel.r < vCapa) discard;" : ""}
        diffuseColor.rgb *= mix(uArrel, 1.06, smoothstep(0.0, .85, vCapa + (1.0 - smoothstep(.0, .03, vLlarg)))) * (.9 + .2 * pel.g);`);
    };
    m.customProgramCacheKey = () => "pel" + (capa ? 1 : 0);
    return m;
  }
  // pinta(x,y,z,nx,ny,nz) → {c:[r,g,b], l: llargària, p:[x,y,z] cap on cau el pèl}
  function vestix(g, pinta){
    const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count*3), a = new Float32Array(p.count*4);
    for (let i = 0; i < p.count; i++){
      const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), r = pinta(p.getX(i), p.getY(i), p.getZ(i), nx, ny, nz);
      c.set(r.c, i*3); const k = r.p[0]*nx + r.p[1]*ny + r.p[2]*nz;
      a.set([r.p[0]-nx*k, r.p[1]-ny*k, r.p[2]-nz*k, r.l], i*4);
    }
    g.setAttribute("color", new T.BufferAttribute(c, 3)); g.setAttribute("aPel", new T.BufferAttribute(a, 4));
    return g;
  }
  function peluda(g, op, esquelet){
    const grup = new T.Group(), gi = new T.InstancedBufferGeometry();
    for (const k in g.attributes) gi.setAttribute(k, g.attributes[k]);
    gi.setIndex(g.index); gi.instanceCount = op.capes;
    gi.setAttribute("aCapa", new T.InstancedBufferAttribute(Float32Array.from({length: op.capes}, (_, i) => (op.capes - i) / op.capes * .97), 1));
    const M = (geo, mat) => { const m = esquelet ? new T.SkinnedMesh(geo, mat) : new T.Mesh(geo, mat); m.frustumCulled = false; grup.add(m); return m; };
    const pell = M(g, materialPel(op, false)), pel = M(gi, materialPel(op, true));
    pell.castShadow = pell.receiveShadow = pel.receiveShadow = true;
    grup.userData = { pell, pel, capes: op.capes };
    return grup;
  }
  // pesos de l'esquelet: cada punt segueix els ossos de les formes que té més a prop
  function pesa(g, formes, ossos, k){
    const p = g.attributes.position, si = new Uint16Array(p.count*4), sw = new Float32Array(p.count*4);
    for (let i = 0; i < p.count; i++){
      const w = new Map(), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      for (const f of formes){ const v = Math.exp(-k * Math.max(-.05, f.d(x,y,z))), o = ossos.indexOf(f.os); if (v > (w.get(o) || 0)) w.set(o, v); }
      const m = [...w].sort((a,b) => b[1]-a[1]).slice(0, 4), t = m.reduce((s,e) => s + e[1], 0);
      m.forEach(([o,v], j) => { si[i*4+j] = o; sw[i*4+j] = v/t; });
    }
    g.setAttribute("skinIndex", new T.BufferAttribute(si, 4)); g.setAttribute("skinWeight", new T.BufferAttribute(sw, 4));
  }

  /* ---------- peces xicotetes ---------- */
  const mat = (c, extra) => new T.MeshLambertMaterial(Object.assign({ color: c }, extra));
  const brill = (c, r) => new T.MeshStandardMaterial({ color: c, roughness: r === undefined ? .25 : r, metalness: 0 });
  function peca(geo, m, pare, x, y, z, ombra){ const o = new T.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); if (ombra !== false) o.castShadow = true; if (pare) pare.add(o); return o; }
  const bola = (r, s) => new T.SphereGeometry(r, s || 20, s ? Math.ceil(s*.7) : 14);
  const corba = (pts, r, n) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), n || 14, r, 7);
  function formaCor(m){ const s = new T.Shape(); s.moveTo(0, -m); s.bezierCurveTo(-1.5*m, .05*m, -.95*m, 1.05*m, 0, .42*m); s.bezierCurveTo(.95*m, 1.05*m, 1.5*m, .05*m, 0, -m); return s; }
  function textura(w, h, fn){ const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
  // punt de la superfície del cap mirant de front (per a posar ulls, nas i boca al seu lloc)
  function front(sdf, x, y){ let z = .9; for (let i = 0; i < 60; i++){ const d = sdf(x, y, z); if (d < .001) break; z -= Math.max(d, .003); if (z < -.5) break; } return z; }

  function sobre(){
    const g = new T.Group(); peca(new T.RoundedBoxGeometry(.34, .22, .018, 2, .008), mat("#fffdf9"), g);
    const l = mat("#2a2626"); peca(corba([[-.165,.105,.011],[0,-.02,.014],[.165,.105,.011]].map(p => p), .005, 2), l, g);
    peca(new T.ExtrudeGeometry(formaCor(.038), {depth:.012, bevelEnabled:true, bevelSize:.006, bevelThickness:.006, bevelSegments:2}), brill("#d9536f", .4), g, 0, -.005, .01);
    return g;
  }
  function bufanda(rx, rz, gruix){
    const g = new T.Group(), roig = mat("#c8303a"), blanc = mat("#fff4ec");
    const a = peca(new T.TorusGeometry(1, gruix/rx, 12, 36), roig, g); a.rotation.x = Math.PI/2; a.scale.set(rx, rz, rx*1.25);
    const penja = new T.Group(); penja.position.set(rx*.5, -.01, rz*.93 + gruix*1.15); g.add(penja);
    peca(bola(gruix*1.05), roig, penja).scale.set(1.05, .95, .8);
    const tela = new T.Group(); penja.add(tela);
    peca(new T.RoundedBoxGeometry(gruix*1.9, .3, .035, 2, .015), roig, tela, 0, -.17, 0);
    for (const y of [-.24, -.275]) peca(new T.BoxGeometry(gruix*1.93, .014, .038), blanc, tela, 0, y, 0, false);
    g.userData.tela = tela; return g;
  }
  function mariner(r){
    const g = new T.Group(), b = mat("#ffffff"), pts = (a) => a.map(p => new T.Vector2(p[0]*r, p[1]*r));
    peca(new T.LatheGeometry(pts([[.86,0],[.92,.2],[.86,.48],[.66,.7],[.36,.8],[.001,.83]]), 36), b, g).material.side = T.DoubleSide;
    peca(new T.LatheGeometry(pts([[.84,-.04],[1.0,-.02],[1.14,.14],[1.2,.36],[1.15,.38],[1.06,.2],[.9,.1]]), 36), b, g);
    const c = peca(new T.TorusGeometry(1.175*r, .035*r, 8, 40), mat("#1f3a6b"), g, 0, .27*r, 0); c.rotation.x = Math.PI/2;
    for (let i = 0; i < 6; i++){ const a = i*Math.PI/3; peca(corba([[Math.cos(a)*.93*r,.22*r,Math.sin(a)*.93*r],[Math.cos(a)*.75*r,.63*r,Math.sin(a)*.75*r],[0,.835*r,0]], .008*r*1.6, 8), mat("#dcd5ca"), g, 0, 0, 0, false); }
    return g;
  }
  function barretFesta(){
    const g = new T.Group(); peca(new T.ConeGeometry(.13, .34, 28), brill("#d9536f", .5), g, 0, .17, 0);
    for (const [y, r] of [[.09,.1],[.2,.056]]) peca(new T.TorusGeometry(r, .011, 6, 28), mat("#fff"), g, 0, y, 0).rotation.x = Math.PI/2;
    peca(bola(.045, 12), brill("#f4c64a", .4), g, 0, .35, 0); return g;
  }
  function flor(){
    const g = new T.Group(); for (let i = 0; i < 5; i++){ const a = i*Math.PI*.4; peca(bola(.042, 12), mat("#f2a6b8"), g, Math.cos(a)*.05, Math.sin(a)*.05, 0).scale.z = .45; }
    peca(bola(.028, 10), mat("#f4c64a"), g, 0, 0, .018); return g;
  }
  function ulleres(sep, r){
    const g = new T.Group(), n = brill("#141414", .15);
    for (const s of [-1, 1]){ const v = peca(new T.CylinderGeometry(r, r*.92, .025, 28), n, g, s*sep, 0, 0); v.rotation.x = Math.PI/2; v.scale.z = .82;
      peca(corba([[s*(sep+r*.95),.02,0],[s*(sep+r*1.35),.03,-.12],[s*(sep+r*1.4),.03,-.26]], .012, 6), n, g);
      peca(new T.BoxGeometry(.05, .012, .004), new T.MeshBasicMaterial({color:"#8d97a8"}), g, s*sep - .02, r*.4, .015, false).rotation.z = .5; }
    peca(corba([[-sep+r*.8,.02,0],[0,.045,.012],[sep-r*.8,.02,0]], .013, 6), n, g); return g;
  }

  /* ---------- ulls amb parpelles ---------- */
  function ull(op){
    const g = new T.Group(), r = op.r, mira = new T.Group(); g.add(mira); peca(bola(r, 32), op.mat, mira, 0, 0, 0, false);
    const ll = new T.MeshBasicMaterial({color:"#ffffff"});
    const llums = [peca(bola(r*.2, 10), ll, g, r*.3, r*(op.pupila ? .16 : .4), r*.9, false), peca(bola(r*.1, 8), ll, g, -r*.32, -r*.3, r*.9, false)];
    const cupes = [1.1, 1.05].map(k => new T.SphereGeometry(r*k, 26, 12, 0, Math.PI*2, 0, Math.PI/2));
    const parp = (c, sota) => { const p = new T.Group(); peca(cupes[sota ? 1 : 0], mat(c, {side: T.DoubleSide}), p, 0, 0, 0, false);
      if (!sota){ const v = peca(new T.TorusGeometry(r*1.09, r*op.vora, 6, 30), new T.MeshBasicMaterial({color: op.linia}), p, 0, 0, 0, false); v.rotation.x = Math.PI/2; }
      else p.scale.y = -1; g.add(p); return p; };
    const dalt = parp(op.parp, false), baix = parp(op.parpB || op.parp, true);
    g.userData = { mira, set(t){ dalt.rotation.x = mescla(-1.15, .5, t); baix.rotation.x = mescla(.95, -.42, t*t); llums.forEach(l => { l.visible = t < .72; }); } };
    g.userData.set(.3); return g;
  }

  /* ---------- 3. els dos models ---------- */
  const TERRA = .07;   // altura del «canell» quan la pota toca terra
  const OS = ["maluc","llom","pit","coll","fL1","fL2","fL3","fR1","fR2","fR3","hL1","hL2","hL3","hR1","hR2","hR3","c0","c1","c2","c3","c4","c5"];
  const PARE = { llom:"maluc", pit:"llom", coll:"pit", fL1:"pit", fL2:"fL1", fL3:"fL2", fR1:"pit", fR2:"fR1", fR3:"fR2", hL1:"maluc", hL2:"hL1", hL3:"hL2", hR1:"maluc", hR2:"hR1", hR3:"hR2", c0:"maluc", c1:"c0", c2:"c1", c3:"c2", c4:"c3", c5:"c4" };

  function plaGata(){
    const J = { maluc:[0,.56,-.34], llom:[0,.59,-.06], pit:[0,.58,.2], coll:[0,.7,.34], fL1:[.125,.5,.25], fL2:[.13,.28,.21], fL3:[.13,TERRA,.25], hL1:[.14,.5,-.34], hL2:[.165,.27,-.24], hL3:[.16,TERRA,-.36] };
    for (let i = 0; i < 6; i++) J["c"+i] = [0, .62 + i*.012, -.5 - i*.155];
    const F = [ elipse("maluc", [0,.54,-.33], [.225,.225,.25]), elipse("llom", [0,.545,-.06], [.205,.215,.26]), elipse("pit", [0,.56,.19], [.2,.225,.21]), tub("coll", [0,.62,.26], [0,.78,.38], .165, .15) ];
    return { nom:"gat", J, F, malucR:.225, cap:[0,.94,.44], k:.13 };
  }
  function plaGossa(){
    const J = { maluc:[0,.5,-.28], llom:[0,.53,-.04], pit:[0,.53,.18], coll:[0,.66,.3], fL1:[.135,.45,.2], fL2:[.14,.25,.17], fL3:[.14,TERRA,.2], hL1:[.15,.44,-.27], hL2:[.17,.24,-.18], hL3:[.165,TERRA,-.29] };
    for (let i = 0; i < 6; i++) J["c"+i] = [0, .6 + i*.045, -.42 - i*.055];
    const F = [ elipse("maluc", [0,.49,-.26], [.23,.22,.23]), elipse("llom", [0,.51,-.04], [.225,.22,.24]), elipse("pit", [0,.52,.17], [.22,.235,.21]), tub("coll", [0,.58,.22], [0,.76,.32], .18, .17) ];
    return { nom:"gos", J, F, malucR:.23, cap:[0,.95,.38], k:.13 };
  }
  function potes(P, r){
    const J = P.J, mir = (a) => [-a[0], a[1], a[2]];
    for (const k of ["fL1","fL2","fL3","hL1","hL2","hL3"]) J[k.replace("L","R")] = mir(J[k]);
    for (const c of ["L","R"]){
      P.F.push(tub("f"+c+"1", J["f"+c+"1"], J["f"+c+"2"], r.f1, r.f2), tub("f"+c+"2", J["f"+c+"2"], J["f"+c+"3"], r.f2, r.f3));
      const a = J["f"+c+"3"]; P.F.push(elipse("f"+c+"3", [a[0], a[1]-.008, a[2]+.045], r.peu));
      P.F.push(tub("h"+c+"1", J["h"+c+"1"], J["h"+c+"2"], r.h1, r.h2), tub("h"+c+"2", J["h"+c+"2"], J["h"+c+"3"], r.h2, r.f3));
      const b = J["h"+c+"3"]; P.F.push(elipse("h"+c+"3", [b[0], b[1]-.008, b[2]+.06], [r.peu[0], r.peu[1], r.peu[2]*1.2]));
    }
    return P;
  }

  const COL = { pell:color("#93816c"), clar:color("#b09d85"), ratlla:color("#4a3e33"), blanc:color("#fdf9f2"), rosa:color("#ec9fb0"), neu:color("#ffffff"), crema:color("#f6e6cd") };

  function cosGata(){
    const P = potes(plaGata(), { f1:.095, f2:.072, f3:.06, h1:.15, h2:.085, peu:[.07,.058,.092] });
    for (let i = 0; i < 6; i++){ const a = P.J["c"+i], b = i < 5 ? P.J["c"+(i+1)] : [0, a[1]+.012, a[2]-.13]; P.F.push(tub("c"+i, a, b, i ? .062 - i*.002 : .075, .06 - i*.002)); }
    P.pinta = (x, y, z, nx, ny, nz) => {
      const cua = z < -.56 && y > .5; let r, bl = 0, l = .05;
      if (cua) r = suau(-.1, .5, Math.sin((z + .56) * 38)) + (z < -1.3 ? 1 : 0);
      else {
        const ax = Math.abs(x), ona = Math.sin(z*27 + Math.sin(y*11)*1.3 + ax*4);
        r = suau(.05, .6, ona) * suau(.3, .5, y) * suau(.02, .09, ax) + suau(.05, .03, ax) * suau(.68, .74, y) * suau(.3, 0, z);
        if (y < .4) r = Math.max(r, suau(.2, .7, Math.sin(y*46)) * suau(.17, .22, y) * .9);
        bl = Math.max(suau(.15, .1, ax) * suau(.27, .34, z) * suau(1, .8, y), suau(.2, .15, y), suau(.42, .34, y) * suau(.13, .08, ax));
        l = mescla(.022, .055, suau(.1, .32, y)); if (z > .28 && y > .4) l = .07;
      }
      const base = barreja(COL.pell, COL.clar, suau(.5, .34, y) * .7);
      return { c: barreja(barreja(base, COL.ratlla, lim(r, 0, 1) * .88), COL.blanc, bl), l, p: cua ? [0,-.05,-1.1] : [0, -.65, -.75] };
    };
    P.g = malla(unio(P.F, P.k), [-.42,-.04,-1.62], [.42,.98,.6], .036); return P;
  }
  const flocs = (x, y, z, f) => Math.sin(x*f+1) * Math.sin(y*f+2) * Math.sin(z*f);
  function cosGossa(){
    const P = potes(plaGossa(), { f1:.115, f2:.095, f3:.088, h1:.15, h2:.11, peu:[.088,.066,.105] });
    for (let i = 0; i < 6; i++){ const a = P.J["c"+i], b = i < 5 ? P.J["c"+(i+1)] : [0, a[1]+.05, a[2]-.04]; P.F.push(tub("c"+i, a, b, .05 + i*.014, .06 + i*.014)); }
    P.pinta = (x, y, z) => { const o = flocs(x,y,z,17); return { c: barreja(COL.neu, COL.crema, lim(.1 - o*.3, 0, .32)), l: mescla(.055, .11, suau(.08, .36, y)), p: [Math.sin(y*19+z*9)*.45, -.55 + Math.sin(x*21)*.25, Math.sin(x*17+y*13)*.45] }; };
    const u = unio(P.F, P.k);
    P.g = malla((x,y,z) => u(x,y,z) - .017 * flocs(x,y,z,24) * suau(.05,.2,y), [-.45,-.05,-1.06], [.45,1.16,.55], .039); return P;
  }

  /* ---------- caps ---------- */
  function capGata(op){
    const g = new T.Group();
    const sdf = unio([ elipse("c",[0,.03,0],[.315,.285,.285]), elipse("c",[.15,-.085,.08],[.165,.14,.17]), elipse("c",[-.15,-.085,.08],[.165,.14,.17]),
      elipse("c",[.055,-.1,.255],[.082,.068,.075]), elipse("c",[-.055,-.1,.255],[.082,.068,.075]), elipse("c",[0,-.165,.2],[.075,.055,.075]), tub("c",[0,.07,.22],[0,-.045,.285],.06,.045) ], .09);
    const geo = malla(sdf, [-.42,-.34,-.36], [.42,.4,.44], .026);
    const uy = .015, ux = .13;
    vestix(geo, (x, y, z) => {
      const ax = Math.abs(x), dv = z > .05 ? 1 : suau(-.05, .05, z);
      let r = suau(.1, .75, Math.cos(ax*46 - .2)) * suau(.1, .17, y) * suau(-.2, -.02, z) * suau(.03, .06, ax);
      r = Math.max(r, suau(.15, .75, Math.sin(y*44 + ax*7)) * suau(.2, .26, ax) * suau(.12, .04, y));
      r = Math.max(r, suau(.3, .8, Math.sin(z*30)) * suau(-.05, -.12, z) * suau(.0, .1, y));
      const flama = suau(.012, -.012, ax - mescla(.022, .085, suau(.24, -.06, y))) * suau(.32, .22, y);
      const morro = suau(.02, -.02, Math.hypot(ax*.85, (y+.13)*1.05) - .155) * suau(.05, .15, z), barba = suau(-.13, -.19, y) * suau(-.05, .05, z);
      const e = Math.hypot(ax - ux, (y - uy)*1.15), nas = Math.hypot(ax, y + .06);
      const l = .05 * suau(.07, .125, e + (z < 0 ? 1 : 0)) * (z > .1 ? suau(.03, .1, nas) : 1) * mescla(1, .5, morro) + .006;
      const d = Math.hypot(x, y + .06, z - .3) || 1;
      return { c: barreja(barreja(barreja(COL.pell, COL.clar, dv * suau(.16, .04, e) * .6), COL.ratlla, lim(r, 0, 1) * .85), COL.blanc, lim(flama*dv + morro + barba, 0, 1)), l: l * mescla(1, 1.35, suau(.2, .28, ax)), p: [x/d*.9, (y+.06)/d*.8 - .2, (z-.3)/d*.9] };
    });
    const cap = peluda(geo, op); g.add(cap); const pel = [cap];
    // orelles: la de la dreta (mirant-la de front) va doblegada, com la de Nala
    const orella = (s, doble) => {
      const o = new T.Group(), U = 14, W = 12, pos = [], col = [], pl = [], ix = [];
      const punt = (u, v, dins) => {
        const w = .125 * Math.pow(1 - v, .72) * (1 + .25*v), corb = (1 - u*u) * .055 * (1 - v*.6), gruix = dins ? 0 : -.028 * (1 - Math.pow(Math.abs(u), 3)) * (1 - v*v);
        let y = v*.235, z = -corb + gruix; const q = .42;
        if (doble && v > q){ const t = v - q, a = Math.min(t*9, 2.35), h = t*.235; y = q*.235 + Math.sin(a)*.03 + (a > 1.5 ? -(h - .04)*.55 : h*.4); z = -corb*.4 + (1 - Math.cos(a))*.035 + h*.75 + gruix*(a > 1.5 ? -1 : 1); }
        return [u*w, y, z];
      };
      for (const dins of [0, 1]) for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++){
        const u = i/U*2 - 1, v = j/W; pos.push(...punt(u, v, dins));
        const rosa = dins && Math.abs(u) < .74 && v < .86; col.push(...(rosa ? COL.rosa : barreja(COL.pell, COL.ratlla, .25 + .5*suau(.5, 1, v))));
        pl.push(0, .3, dins ? .2 : -.4, rosa ? .001 : .026);
      }
      const n = (U+1)*(W+1);
      for (const d of [0, 1]) for (let j = 0; j < W; j++) for (let i = 0; i < U; i++){ const a = d*n + j*(U+1)+i, b = a+1, c = a+U+1, e = c+1; d ? ix.push(a,b,c,b,e,c) : ix.push(a,c,b,b,c,e); }
      const ge = new T.BufferGeometry(); ge.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); ge.setAttribute("color", new T.Float32BufferAttribute(col, 3)); ge.setAttribute("aPel", new T.Float32BufferAttribute(pl, 4)); ge.setIndex(ix); ge.computeVertexNormals();
      const p = peluda(ge, Object.assign({}, op, {capes: 8})); p.userData.pell.material.side = T.DoubleSide; o.add(p); pel.push(p);
      o.position.set(s*.185, .225, .02); o.rotation.set(-.05, s*.22, -s*.3, "YXZ"); o.userData.base = o.rotation.clone(); g.add(o); return o;
    };
    const orelles = [orella(-1, false), orella(1, true)];
    // ulls verds, ben oberts i amb la pupil·la gran
    const iris = textura(1024, 512, (c, w, h) => { const x = w/4, y = h/2, R = w/(2*Math.PI);   // el centre de l'ull mira cap a +z
      c.fillStyle = "#2a2a1c"; c.fillRect(0,0,w,h); const d = c.createRadialGradient(x, y + R*.35, R*.2, x, y, R*1.12); d.addColorStop(0, "#d3e58a"); d.addColorStop(.55, "#9fc04e"); d.addColorStop(.88, "#6f9138"); d.addColorStop(1, "#2f3a1c");
      c.fillStyle = d; c.beginPath(); c.arc(x, y, R*1.12, 0, 7); c.fill(); c.strokeStyle = "rgba(60,85,25,.28)"; c.lineWidth = 3; for (let i = 0; i < 44; i++){ const a = i/44*6.283; c.beginPath(); c.moveTo(x + Math.cos(a)*R*.6, y + Math.sin(a)*R*.6); c.lineTo(x + Math.cos(a)*R*.98, y + Math.sin(a)*R*.98); c.stroke(); }
      c.fillStyle = "#120f0d"; c.beginPath(); c.ellipse(x, y, R*.6, R*.7, 0, 0, 7); c.fill(); });
    const mUll = new T.MeshStandardMaterial({ map: iris, roughness: .12 }), ulls = [-1, 1].map(s => {
      const u = ull({ r:.084, mat:mUll, pupila:true, parp:"#8a7864", parpB:"#cdbfa9", linia:"#2b231d", vora:.07 });
      u.position.set(s*ux, uy, front(sdf, s*ux, uy) - .047); u.rotation.set(-.02, s*.26, 0); g.add(u); return u; });
    // nas rosa amb la taqueta, boca i bigots
    const zn = front(sdf, 0, -.055), sn = new T.Shape(); sn.moveTo(0,-.026); sn.quadraticCurveTo(-.012,-.02,-.034,.01); sn.quadraticCurveTo(-.032,.021,0,.018); sn.quadraticCurveTo(.032,.021,.034,.01); sn.quadraticCurveTo(.012,-.02,0,-.026);
    peca(new T.ExtrudeGeometry(sn, {depth:.012, bevelEnabled:true, bevelSize:.007, bevelThickness:.009, bevelSegments:3}), brill("#ee93a8", .45), g, 0, -.055, zn - .006, false);
    peca(bola(.007, 8), new T.MeshBasicMaterial({color:"#5b4739"}), g, -.014, -.05, zn + .0135, false).scale.z = .4;
    const f = (x, y) => [x, y, front(sdf, x, y) + .014], fosc = mat("#4a3b32");
    peca(corba([[0,-.082,front(sdf,0,-.082)+.012], f(0,-.112)], .0055, 4), fosc, g, 0,0,0,false);
    for (const s of [-1, 1]) peca(corba([f(0,-.112), f(s*.025,-.13), f(s*.055,-.132), f(s*.083,-.117)], .0058), fosc, g, 0,0,0,false);
    const boca = peca(bola(.034, 14), new T.MeshBasicMaterial({color:"#7c3540"}), g, 0, -.143, front(sdf, 0, -.143) - .004, false);
    const mb = new T.MeshBasicMaterial({color:"#fffaf0"});
    for (const s of [-1, 1]) for (const [dy, l] of [[.03,.25],[-.002,.28],[-.036,.24]]){ const a = f(s*.09, -.095 + dy*.35); peca(corba([a, [s*(.09+l*.5), a[1]+dy*.9+.012, a[2]+.01], [s*(.09+l), a[1]+dy*1.9-.012, a[2]-.09]], .0028, 10), mb, g, 0,0,0,false); }
    return { g, pel, orelles, ulls, boca:{set: v => { boca.visible = v > .04; boca.scale.set(.75+v*.25, Math.max(.05, v*1.25), .5); }}, front:(x,y) => front(sdf,x,y), dalt:.3, ull:[ux,uy] };
  }

  function capGossa(op){
    const g = new T.Group();
    const u = unio([ elipse("c",[0,.05,0],[.33,.315,.3]), elipse("c",[.15,-.06,.06],[.17,.15,.18]), elipse("c",[-.15,-.06,.06],[.17,.15,.18]), elipse("c",[0,-.1,.27],[.125,.09,.13]), elipse("c",[0,-.17,.2],[.1,.07,.1]) ], .1);
    const sdf = (x,y,z) => u(x,y,z) - .016 * flocs(x,y,z,22) * (z > .2 ? .2 : 1);
    const geo = malla(sdf, [-.44,-.34,-.42], [.44,.46,.5], .029), ux = .125, uy = .05;
    vestix(geo, (x, y, z) => {
      const ax = Math.abs(x), e = Math.hypot(ax - ux, y - uy) + (z < 0 ? 1 : 0), nas = Math.hypot(ax, y + .045, (z - .4)), morro = suau(.17, .1, Math.hypot(ax, y + .12)) * suau(.12, .22, z), o = flocs(x,y,z,17);
      const l = .115 * suau(.055, .15, e) * mescla(1, .36, morro) * suau(.045, .1, nas) + .006, d = Math.hypot(x, y, z) || 1;
      return { c: barreja(barreja(COL.neu, COL.crema, lim(.08 - o*.3, 0, .3)), COL.crema, lim(morro*.75 + suau(.1, .05, e)*.5, 0, .85)), l, p: [x/d*.3 + Math.sin(y*19+z*9)*.35, -.3 + Math.sin(x*21)*.25, Math.sin(x*17+y*13)*.35 - .1] };
    });
    const cap = peluda(geo, op); g.add(cap); const pel = [cap];
    const orelles = [-1, 1].map(s => {
      const o = new T.Group(), q = unio([ elipse("c",[0,-.05,0],[.07,.09,.07]), elipse("c",[s*.02,-.18,.01],[.085,.13,.085]) ], .08);
      const ge = malla((x,y,z) => q(x,y,z) - .012*flocs(x,y,z,26), [-.17,-.36,-.15], [.17,.1,.15], .03);
      vestix(ge, (x, y, z) => ({ c: barreja(COL.neu, COL.crema, .5 + suau(-.05, -.3, y)*.4), l:.1, p:[Math.sin(y*19+z*9)*.35, -.7, Math.sin(x*17+y*13)*.35] }));
      const p = peluda(ge, op); o.add(p); pel.push(p); o.position.set(s*.3, .12, -.01); o.rotation.set(0, 0, s*.2); o.userData.base = o.rotation.clone(); g.add(o); return o; });
    const mU = brill("#17110f", .08), ulls = [-1, 1].map(s => {
      const w = ull({ r:.062, mat:mU, pupila:false, parp:"#efe0c8", linia:"#3a2c26", vora:.09 }); w.position.set(s*ux, uy, front(sdf, s*ux, uy) - .008); w.rotation.set(0, s*.22, 0); g.add(w); return w; });
    const zn = front(sdf, 0, -.045), nas = peca(bola(.055, 20), brill("#1d1717", .22), g, 0, -.045, zn + .006, false); nas.scale.set(1.12, .82, .75);
    peca(bola(.012, 8), new T.MeshBasicMaterial({color:"#a79c9c"}), g, -.018, -.022, zn + .042, false).scale.set(1.5,.7,.5);
    const f = (x, y) => [x, y, front(sdf, x, y) + .03], fosc = mat("#3a3030");
    peca(corba([[0,-.085,front(sdf,0,-.085)+.028], f(0,-.12)], .007, 4), fosc, g, 0,0,0,false);
    for (const s of [-1, 1]) peca(corba([f(0,-.12), f(s*.03,-.142), f(s*.065,-.14), f(s*.092,-.12)], .0075), fosc, g, 0,0,0,false);
    const zb = front(sdf, 0, -.155), boca = peca(bola(.045, 14), new T.MeshBasicMaterial({color:"#6d2c37"}), g, 0, -.152, zb + .012, false);
    const ll = new T.Group(); ll.position.set(0, -.155, zb + .03); g.add(ll); peca(bola(.036, 14), mat("#ee8ea1"), ll, 0, -.03, .008, false).scale.set(.85, 1.25, .34);
    return { g, pel, orelles, ulls, front:(x,y) => front(sdf,x,y), dalt:.35, ull:[ux,uy],
      boca:{set: (v, llengua) => { boca.visible = v > .04; boca.scale.set(.8+v*.2, Math.max(.05, v), .45); ll.visible = v > .12; ll.scale.setScalar(lim(v*1.3, .01, 1)); ll.rotation.x = -.25 + llengua*.2; }} };
  }

  /* ---------- 4. un pelut viu: esquelet, molles i postures ---------- */
  // Totes les postures són números; les molles van d'una a l'altra.
  const POSA = {
    dret:   { hy:.56, hz:-.34, pitch:.02, llom:0, corba:0, coll:0, capP:0, capY:0, capR:0, fx:1, fz:0, hx:1, hzp:0, cuaP:.9, cuaC:.12, cuaN:.12, cuaL:0, seu:0, jau:0 },
    seu:    { hy:.262, hz:-.3, pitch:.66, llom:.1, corba:0, coll:.05, capP:0, capY:0, capR:0, fx:.72, fz:-.03, hx:1.42, hzp:.2, cuaP:-.5, cuaC:.015, cuaN:.47, cuaL:.54, seu:1, jau:0 },
    menja:  { hy:.55, hz:-.34, pitch:-.2, llom:-.12, corba:0, coll:.95, capP:.62, capY:0, capR:0, fx:1.25, fz:.05, hx:1, hzp:0, cuaP:.55, cuaC:.06, cuaN:.06, cuaL:0, seu:0, jau:0 },
    ajup:   { hy:.5, hz:-.36, pitch:-.42, llom:-.1, corba:0, coll:-.1, capP:-.05, capY:0, capR:0, fx:1.25, fz:.24, hx:1.1, hzp:0, cuaP:1.0, cuaC:.12, cuaN:.12, cuaL:0, seu:0, jau:0 },
    dorm:   { hy:.225, hz:-.27, pitch:-.03, llom:-.04, corba:-1.5, coll:.92, capP:.2, capY:0, capR:-.1, fx:.8, fz:.16, hx:1.05, hzp:.24, cuaP:-.42, cuaC:.0, cuaN:.42, cuaL:.62, seu:0, jau:1 },
  };
  const POSA_GOS = {
    dret:  { hy:.5, hz:-.28, cuaP:.2, cuaC:.24 }, seu: { hy:.255, hz:-.25, pitch:.62, fz:-.02, hzp:.16, cuaP:.75, cuaC:.2, cuaN:.2, cuaL:0 },
    menja: { hy:.5, hz:-.28, coll:.85, cuaP:.4, cuaC:.24 }, ajup: { hy:.48, hz:-.3, cuaP:.5, cuaC:.22 },
    dorm:  { hy:.235, hz:-.22, corba:1.35, coll:.85, capR:.1, hzp:.18, cuaP:0, cuaC:.05, cuaN:.05, cuaL:-.45 },
  };
  const q1 = new T.Quaternion(), q2 = new T.Quaternion(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), e1 = new T.Euler();
  const vx = V(), vy = V(), vz = V();
  // base ortogonal: «y» cap a -direcció, «x» el més paregut possible al costat
  function base(m, dir, costat){ vy.copy(dir).negate().normalize(); vz.copy(costat).cross(vy).normalize(); vx.copy(vy).cross(vz); return m.makeBasis(vx, vy, vz); }

  function pelut(pla, cap, op){
    const arrel = new T.Group(), os = {}, J = pla.J;
    for (const n of OS){ const b = os[n] = new T.Bone(), p = PARE[n]; b.position.set(...J[n]); if (p){ b.position.sub(V(...J[p])); os[p].add(b); } else arrel.add(b); b.userData.rep = b.position.clone(); }
    vestix(pla.g, pla.pinta); pesa(pla.g, pla.F, OS, 26);
    const cos = peluda(pla.g, op, true); arrel.add(cos); arrel.updateMatrixWorld(true);
    const esq = new T.Skeleton(OS.map(n => os[n])); cos.children.forEach(m => m.bind(esq, new T.Matrix4()));
    const osCap = new T.Group(); osCap.position.set(pla.cap[0], pla.cap[1], pla.cap[2]).sub(V(...J.coll)); os.coll.add(osCap); osCap.add(cap.g);

    const gata = pla.nom === "gat", posa = {}; for (const k in POSA) posa[k] = Object.assign({}, POSA[k], gata ? {} : POSA_GOS[k]);
    const S = {};   // molles: valor, velocitat, destí, rigidesa
    const RIG = { capY:42, capP:52, capR:38, parp:420, boca:300, y:0, cuaL:30, cuaP:40, cuaC:40, ore:160 };
    const crea1 = (k, v) => S[k] = { v, u:0, imp:0, d:v, f:v, k:RIG[k] || 46, tau: /^(parp|ore|esq|boca)$/.test(k) ? 0 : /^p[LR]/.test(k) ? .045 : .085 };
    for (const k in posa.seu) crea1(k, posa.seu[k]);
    for (const k of ["ore","parp","boca","pLx","pLy","pLz","pRx","pRy","pRz","esq","miraX","miraY"]) crea1(k, 0);
    for (const k of ["pLx","pLy","pLz","pRx","pRy","pRz"]) S[k].k = 150;
    S.esq.k = 260;
    const obre = gata ? .1 : .06;  S.parp.v = S.parp.d = obre;
    const A = {
      nom: pla.nom, gata, arrel, os, osCap, cap, S, x:0, z:0, y:0, gir:0, vel:0, fase:0, ona:0, cami:null, salt:null, t:0, posaAra:"seu", ocupat:false, content:0, remena:0, mastega:0, ronc:0, parpella:atzar(1,4), tanca:0, obre, viu:1, fResp:0, fMast:0, fRem:0, fCua:0, vent:op.uVent.value, vAnt:V(), pAnt:V(), pelades:[cos, ...cap.pel],
      va(o){ for (const k in o) if (S[k]) S[k].d = o[k]; },
      posa(n, extra){ A.posaAra = n; A.va(posa[n]); if (extra) A.va(extra); },
      ja(){ for (const k in S){ S[k].v = S[k].f = S[k].d; S[k].u = S[k].imp = 0; } },
      colp(k, u){ S[k].imp += u; },
      // camina fins a (x,z) i acaba mirant cap a «gir»
      camina(x, z, gir, dur){ if (A.salt) A.salt.lliure = true; A.cami = { x0:A.x, z0:A.z, g0:A.gir, x1:x, z1:z, g1:gir, t:0, dur, dir: Math.hypot(x-A.x, z-A.z) > .25 ? Math.atan2(x-A.x, z-A.z) : null }; },
      salta(h, dur, x, z){ A.salt = { h, dur, t:0, x0:A.x, z0:A.z, x1:x === undefined ? A.x : x, z1:z === undefined ? A.z : z }; },
      // el cap mira cap a un punt de l'habitació
      mira(p, forca){ const f = forca === undefined ? 1 : forca, c = osCap.getWorldPosition(V()), dx = p.x-c.x, dy = p.y-c.y, dz = p.z-c.z; let a = Math.atan2(dx, dz) - A.gir; a = Math.atan2(Math.sin(a), Math.cos(a));
        S.capY.d = lim(a, -1.15, 1.15) * f; S.capP.d = lim(-Math.atan2(dy, Math.hypot(dx, dz)), -.6, .7) * f; },
      capMon(v){ return osCap.getWorldPosition(v || V()); },
      pas
    };
    const cam = ["fL","fR","hL","hR"].map(n => {
      const a = os[n+"1"], b = os[n+"2"], c = os[n+"3"], r1 = b.userData.rep.clone(), r2 = c.userData.rep.clone();
      return { n, a, b, c, r1, r2, l1:r1.length(), l2:r2.length(), peu:J[n+"3"], davant:n[0] === "f", s:n[1] === "L" ? 1 : -1, fase:(n === "fL" || n === "hR") ? 0 : Math.PI, R1:base(new T.Matrix4(), r1, V(1,0,0)).clone().invert(), R2:base(new T.Matrix4(), r2, V(1,0,0)).clone().invert() };
    });
    const inv = new T.Quaternion(), qr = new T.Quaternion(), H = V(), D = V(), K = V(), polo = V(), cost = V(), peu = V();
    const enArrel = (o, q) => o.getWorldQuaternion(q).premultiply(inv);

    function pas(dt, calma){
      A.t += dt; const t = A.t;
      /* parpelleig */
      A.parpella -= dt; if (A.parpella < 0){ A.parpella = atzar(2.2, 6); A.tanca = .13; }
      A.tanca -= dt; const dormint = S.jau.d > .5;
      S.parp.d = dormint || A.content > 0 || A.tanca > 0 ? 1 : obre; A.content -= dt;
      for (const k in S){ const m = S[k], im = m.imp * (1 - Math.exp(-dt/.045)); m.imp -= im; m.u += im; const am = 2 * Math.sqrt(m.k) * (k === "esq" ? .32 : k === "ore" ? .4 : k[0] === "p" && k.length === 3 ? .85 : .95); m.f = m.tau ? m.f + (m.d - m.f) * (1 - Math.exp(-dt / m.tau)) : m.d; m.u += (m.k * (m.f - m.v) - am * m.u) * dt; m.v += m.u * dt; }
      const v = k => S[k].v;
      /* moviment per l'habitació */
      let vel = 0;
      if (A.cami){ const c = A.cami; c.t += dt; const p = lim(c.t / c.dur, 0, 1), e = p*p*p*(p*(p*6-15)+10), x = mescla(c.x0,c.x1,e), z = mescla(c.z0,c.z1,e); vel = Math.hypot(x-A.x, z-A.z) / dt;
        const cap = (a, b, q) => a + Math.atan2(Math.sin(b-a), Math.cos(b-a)) * q; let g;
        if (c.dir === null) g = cap(c.g0, c.g1, e); else g = p < .5 ? cap(c.g0, c.dir, suau(0,.42,p)) : cap(c.dir, c.g1, suau(.55,1,p));
        vel += Math.abs(Math.atan2(Math.sin(g-A.gir), Math.cos(g-A.gir))) / dt * .16; A.gir = g; A.x = x; A.z = z; if (p >= 1) A.cami = null; }
      let puja = 0;
      if (A.salt){ const s = A.salt; s.t += dt; const p = lim(s.t / s.dur, 0, 1); puja = s.h*Math.pow(4*p*(1-p), 1.4); if (!s.lliure){ A.x = mescla(s.x0,s.x1,p); A.z = mescla(s.z0,s.z1,p); } if (p >= 1){ A.salt = null; A.colp("esq", -2.4); } }
      A.vel += (vel - A.vel) * Math.min(1, dt*9); const PASA = .13, marxa = lim(A.vel / .35, 0, 1); A.fase += A.vel * dt * Math.PI / (2*PASA);
      /* cos */
      // cada ritme porta el seu compte i la seua força, així canviar de ritme no fa mai un bot
      const cap1 = (k, d, vel) => A[k] += (d - A[k]) * (1 - Math.exp(-dt*vel));
      const viu = cap1("viu", calma || dormint ? 0 : 1, 3), der = (a, b) => viu * (Math.sin(t*a + b) + .6*Math.sin(t*a*1.71 + b*2.3));
      A.fResp += dt * mescla(2.1, 1.35, lim(v("jau"), 0, 1)); const resp = calma ? 0 : Math.sin(A.fResp), ron = A.ronc > 0 ? Math.sin(t*70)*.0025 : 0; A.ronc -= dt;
      const esq = 1 + lim(v("esq"), -.3, .3); arrel.position.set(A.x, A.y + puja, A.z); arrel.rotation.y = A.gir; arrel.scale.set(op.mida / Math.sqrt(esq), op.mida * esq, op.mida / Math.sqrt(esq));
      const bot = (1 - Math.cos(A.fase*2)) * .011 * marxa;
      os.maluc.position.set(0, v("hy") + resp*.004 + bot + ron, v("hz")); const cb = v("corba"), balanc = Math.sin(A.fase)*.05*marxa + A.ona*.12*(1-v("seu"));
      os.maluc.rotation.set(-v("pitch"), balanc - cb*.1, Math.sin(A.fase)*.03*marxa); os.llom.rotation.set(-v("llom"), cb*.42 - balanc, 0); os.pit.rotation.set(-resp*.006, cb*.42 - balanc*.6 + der(.47,3)*.012, der(.41,5)*.014);
      const rs = 1 + resp*(dormint ? .03 : .016); os.pit.scale.set(rs, rs, 1); os.llom.scale.set(1 + resp*(dormint ? .035 : .008), 1 + resp*(dormint ? .03 : .006), 1);
      const mast = Math.sin(t*15) * cap1("fMast", A.mastega > 0 ? 1 : 0, 11); A.mastega -= dt;
      os.coll.rotation.set(v("coll") + mast*.035, cb*.3 + v("capY")*.25, 0);
      arrel.updateMatrixWorld(true); inv.copy(arrel.getWorldQuaternion(q1)).invert();
      /* cap: orientació absoluta, així sempre pot mirar-te */
      enArrel(os.coll, qr).invert(); q2.setFromEuler(e1.set(v("capP") + mast*.05 + resp*.012 + der(.83,1)*.014, v("capY") + der(.57,2)*.03, v("capR") + der(.69,4)*.018, "YXZ")); osCap.quaternion.copy(qr.multiply(q2)); osCap.scale.setScalar(op.cap / rs);
      /* potes: cada peu té el seu lloc i la pota s'hi adapta */
      for (const c of cam){
        const f = A.fase + c.fase, si = Math.sin(f), sb = c.s === 1 ? "pL" : "pR", aire = lim(puja * 3, 0, 1);
        if (c.davant){ peu.set(c.peu[0]*v("fx") + v(sb+"x"), c.peu[1] + v(sb+"y"), c.peu[2] + v("fz") + v(sb+"z")); if (v("jau") > .01){ const j = v("jau"); peu.x += cb*.1*j; } }
        else peu.set(c.peu[0]*v("hx"), c.peu[1], c.peu[2] + v("hzp"));
        peu.z += -Math.cos(f)*PASA*marxa + (c.davant ? .12 : -.16)*aire; peu.y += Math.max(0, si)*.085*marxa + aire*.03;
        arrel.worldToLocal(c.a.getWorldPosition(H)); D.copy(peu).sub(H); const L = c.l1 + c.l2; let d = D.length(), est = 1; if (d > L*.985){ est = d / (L*.985); } const l1 = c.l1*est, l2 = c.l2*est; d = Math.max(d, Math.abs(l1-l2)*1.05 + .01); D.normalize();
        polo.set(c.davant ? 0 : c.s*mescla(.1,.75,Math.max(v("seu"), v("jau"))), c.davant ? .1 : .35*v("seu"), c.davant ? -1 : 1); polo.addScaledVector(D, -polo.dot(D)).normalize();
        const ca = lim((l1*l1 + d*d - l2*l2) / (2*l1*d), -1, 1), sa = Math.sqrt(1 - ca*ca);
        K.copy(D).multiplyScalar(ca*l1).addScaledVector(polo, sa*l1); cost.set(1,0,0);
        c.b.position.copy(c.r1).multiplyScalar(est); c.c.position.copy(c.r2).multiplyScalar(est);
        q1.setFromRotationMatrix(m1.multiplyMatrices(base(m2, K, cost), c.R1)); enArrel(c.a.parent, qr).invert(); c.a.quaternion.copy(qr).multiply(q1);
        peu.sub(H).sub(K); cost.set(1,0,0); q2.setFromRotationMatrix(m1.multiplyMatrices(base(m2, peu, cost), c.R2)); c.b.quaternion.copy(q1).invert().multiply(q2);
        const cai = c.davant && v(sb+"y") > .05 ? lim(v(sb+"y")*2.2, 0, .9) : Math.max(0, si)*.5*marxa + aire*.7;
        c.c.quaternion.copy(q2).invert().multiply(q1.setFromEuler(e1.set(cai, c.davant ? 0 : c.s*.22*v("seu"), 0)));
      }
      /* cua */
      const rem = cap1("fRem", A.remena > 0 ? 1 : 0, 5); A.remena -= dt; A.fCua += dt * (gata ? mescla(1.5, 3.4, rem) : mescla(6, 16, rem)); A.ona = gata ? 0 : Math.sin(A.fCua) * mescla(.2, .5, rem) * viu;
      for (let i = 0; i < 6; i++){ const b = os["c"+i], ones = calma ? 0 : gata ? Math.sin(A.fCua - i*.75) * mescla(.012, .035 + i*.022, viu) : A.ona * (i ? .22 : .8);
        if (gata && !i) b.quaternion.copy(enArrel(os.maluc, qr).invert().multiply(q1.setFromEuler(e1.set(v("cuaP"), v("cuaL")*.3 + ones, 0, "YXZ"))));
        else if (gata) b.rotation.set(i === 1 ? v("cuaN") : v("cuaC")*(i > 2 ? 1.5 : 1), v("cuaL") + ones, 0); else b.rotation.set(i ? v("cuaC") : v("cuaP") - .3 + v("pitch")*.6, v("cuaL"), ones); }
      /* cara */
      cap.ulls.forEach(u => { u.userData.set(lim(v("parp"), 0, 1)); u.userData.mira.rotation.set(v("miraY"), v("miraX"), 0); });
      cap.boca.set(Math.max(0, v("boca") + (mast > 0 ? mast*.5 : 0)), Math.sin(t*11));
      cap.orelles.forEach((o, i) => { const b = o.userData.base, s = i ? 1 : -1; if (gata) o.rotation.set(b.x - v("ore")*.35, b.y + s*v("ore")*.35, b.z - s*v("ore")*.3, "YXZ"); else o.rotation.set(b.x - A.vent.z*.5 + v("capP")*-.5, 0, b.z + s*(lim(A.vent.y*.9, -.15, .9) + v("ore")*.3) - v("capR")*.6 + A.vent.x*.4); });
      /* el pèl i les orelles s'endarrerixen quan es mou */
      osCap.getWorldPosition(D); if (A.pAnt.lengthSq() === 0) A.pAnt.copy(D); K.copy(D).sub(A.pAnt).divideScalar(dt).applyQuaternion(inv).multiplyScalar(-.32); A.pAnt.copy(D);
      A.vAnt.x += ((lim(K.x,-1,1) - A.vent.x)*120 - A.vAnt.x*13)*dt; A.vAnt.y += ((lim(K.y,-1,1) - A.vent.y)*120 - A.vAnt.y*13)*dt; A.vAnt.z += ((lim(K.z,-1,1) - A.vent.z)*120 - A.vAnt.z*13)*dt; A.vent.addScaledVector(A.vAnt, dt);
      if (A.tela){ A.tela.rotation.x = lim(-A.vent.z*.6 + v("pitch")*.35 - v("coll")*.2, -.9, .9); A.tela.rotation.z = A.vent.x*.7; }
    }
    A.posa("seu"); A.ja(); return A;
  }

  // ajunta les peces quietes en poques malles: moltes menys ordres per a la gràfica
  function fusiona(arrel){
    arrel.updateMatrixWorld(true); const inv = arrel.matrixWorld.clone().invert(), grups = new Map(), fora = [];
    (function mira(o){ for (const f of o.children){ if (f.userData.mou) continue; if (f.isMesh && !f.material.transparent && !f.isSkinnedMesh && !f.geometry.isInstancedBufferGeometry){
        const m = f.material, unic = m.map || m.isMeshBasicMaterial, k = [unic ? m.uuid : [m.type, m.side, m.roughness, m.emissive.getHex()].join(), f.castShadow, f.receiveShadow].join("|");
        if (!grups.has(k)) grups.set(k, {m, unic, c:f.castShadow, r:f.receiveShadow, l:[]}); grups.get(k).l.push(f); fora.push(f); } mira(f); } })(arrel);
    for (const G of grups.values()){
      const pos = [], nor = [], uv = [], col = [], ind = [], M = new T.Matrix4(), N = new T.Matrix3(), a = V();
      for (const f of G.l){ const g = f.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, b = pos.length/3, c = f.material.color; M.multiplyMatrices(inv, f.matrixWorld); N.getNormalMatrix(M);
        for (let i = 0; i < p.count; i++){ a.fromBufferAttribute(p, i).applyMatrix4(M); pos.push(a.x,a.y,a.z); a.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); nor.push(a.x,a.y,a.z); uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); col.push(c.r,c.g,c.b); }
        if (g.index) for (let i = 0; i < g.index.count; i++) ind.push(b + g.index.getX(i)); else for (let i = 0; i < p.count; i++) ind.push(b + i); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos,3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor,3)); if (G.m.map) g.setAttribute("uv", new T.Float32BufferAttribute(uv,2));
      let m = G.m; if (!G.unic){ m = m.clone(); m.color.set("#ffffff"); m.vertexColors = true; g.setAttribute("color", new T.Float32BufferAttribute(col,3)); }
      g.setIndex(ind); const o = new T.Mesh(g, m); o.castShadow = G.c; o.receiveShadow = G.r; o.userData.fusio = true; arrel.add(o);
    }
    fora.forEach(f => { if (f.children.length){ f.geometry = new T.BufferGeometry(); f.visible = true; } else f.parent.remove(f); });
    return arrel;
  }

  /* ---------- 5. l'habitació ---------- */
  function habitacio(o){
    const g = new T.Group(), Z = -1.35, negre = brill("#1a1918", .5), anim = [];
    const paret = peca(new T.PlaneGeometry(9, 5), mat("#f6ede3"), g, 0, 2.5, Z, false); paret.receiveShadow = true;
    const fusta = textura(1024, 512, (c, w, h) => { const r = aleatori(3); c.fillStyle = "#dcc5ab"; c.fillRect(0,0,w,h); for (let j = 0; j < 8; j++){ let x = -r()*200; while (x < w){ const l = 220 + r()*160; c.fillStyle = `hsl(${30+r()*4} ${40+r()*8}% ${74+r()*5}%)`; c.fillRect(x, j*64, l-2, 62); c.strokeStyle = "rgba(150,110,70,.13)"; for (let k = 0; k < 4; k++){ const y = j*64 + 8 + r()*46; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x+l*.3, y+r()*8-4, x+l*.6, y+r()*8-4, x+l-2, y); c.stroke(); } x += l; } } });
    const terra = peca(new T.PlaneGeometry(9, 4.5), mat("#ffffff", {map: fusta}), g, 0, 0, Z + 2.25, false); terra.rotation.x = -Math.PI/2; terra.receiveShadow = true;
    peca(new T.BoxGeometry(9, .13, .05), mat("#fffaf4"), g, 0, .065, Z + .025).receiveShadow = true;
    /* finestra: el cel canvia amb l'hora */
    const cel = o.esNit ? ["#1c2547","#3b4878"] : o.hora < 9 ? ["#f6c9a4","#fbe6cf"] : o.hora >= 18 ? ["#ee9f7c","#f9d9bf"] : ["#8fc8ec","#dbeffa"], baix = o.hora < 9 || o.hora >= 18;
    const tCel = textura(512, 512, (c, w, h) => { const d = c.createLinearGradient(0,0,0,h); d.addColorStop(0, cel[0]); d.addColorStop(1, cel[1]); c.fillStyle = d; c.fillRect(0,0,w,h);
      if (o.esNit){ const r = aleatori(5); c.fillStyle = "#fff"; for (let i = 0; i < 40; i++){ c.globalAlpha = .4 + r()*.6; c.beginPath(); c.arc(r()*w, r()*h*.75, 1.5 + r()*2.2, 0, 7); c.fill(); } c.globalAlpha = 1; c.fillStyle = "#f6efd6"; c.beginPath(); c.arc(365, 150, 46, 0, 7); c.fill(); c.fillStyle = "#222c52"; c.beginPath(); c.arc(388, 134, 42, 0, 7); c.fill(); }
      else { const y = baix ? 345 : 135, l = c.createRadialGradient(365, y, 10, 365, y, 150); l.addColorStop(0, "rgba(255,240,190,.9)"); l.addColorStop(1, "rgba(255,240,190,0)"); c.fillStyle = l; c.fillRect(0,0,w,h); c.fillStyle = "#fbd65f"; c.beginPath(); c.arc(365, y, 48, 0, 7); c.fill(); }
      const tur = (col, y, a, f) => { c.fillStyle = col; c.beginPath(); c.moveTo(0,h); for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x*f)*a); c.lineTo(w,h); c.fill(); };
      tur(o.esNit ? "#2a3558" : "#b7d6a5", 400, 16, .013); tur(o.esNit ? "#212b4a" : "#9cc48b", 445, 12, .021); });
    const f = new T.Group(); f.position.set(-1.12, 1.78, Z); g.add(f);
    peca(new T.PlaneGeometry(1.15, 1.1), new T.MeshBasicMaterial({map:tCel}), f, 0, 0, .012, false);
    if (!o.esNit){ const mn = new T.MeshBasicMaterial({color:"#ffffff", transparent:true, opacity:.92}); for (const [x,y,s,vv] of [[-.25,.25,1,.05],[.2,.02,.7,.035]]){ const n = new T.Group(); for (const [a,b,r] of [[-.08,0,.05],[0,.025,.065],[.08,0,.05]]) peca(new T.CircleGeometry(r, 20), mn, n, a, b, 0, false); peca(new T.PlaneGeometry(.17,.05), mn, n, 0, -.025, 0, false); n.userData.mou = true; n.position.set(x, y, .014); n.scale.setScalar(s); f.add(n); anim.push(t => { n.position.x = ((x + t*vv*.35 + .35) % .7 + .7) % .7 - .35; }); } }
    for (const [w,h,x,y] of [[1.25,.06,0,.56],[1.25,.06,0,-.56],[.06,1.18,-.6,0],[.06,1.18,.6,0],[.04,1.1,0,0],[1.15,.04,0,0]]) peca(new T.BoxGeometry(w,h,.06), negre, f, x, y, .03);
    peca(new T.RoundedBoxGeometry(1.45, .06, .2, 2, .02), mat("#fffaf4"), f, 0, -.62, .09);
    const barra = peca(new T.CylinderGeometry(.018, .018, 1.75, 12), negre, f, 0, .68, .14); barra.rotation.z = Math.PI/2; for (const s of [-1,1]) peca(bola(.04, 14), negre, f, s*.88, .68, .14);
    for (const s of [-1,1]){ const cg = new T.PlaneGeometry(.42, 1.36, 28, 12), p = cg.attributes.position; for (let i = 0; i < p.count; i++){ const u = p.getX(i)/.42 + .5, y = p.getY(i)/1.36 + .5; const ample = mescla(1, .62, Math.sin(Math.min(1, (1-y)*1.7)*Math.PI/2)*(1 - .25*suau(.4,0,y))); p.setX(i, s*(.36 + (u*ample)*.42 - .0) * 1 + s*mescla(0,.42*(1-ample),1)); p.setZ(i, Math.sin(u*Math.PI*7)*.028 + .14); } cg.computeVertexNormals(); const co = peca(cg, mat("#f4c6d1", {side:T.DoubleSide}), f, 0, 0, 0, false);       co.userData.mou = true; anim.push(t => { co.rotation.z = Math.sin(t*.7 + s)*.006; }); }
    /* quadre amb el cor */
    const q = new T.Group(); q.position.set(.02, 1.98, Z + .03); g.add(q); peca(new T.RoundedBoxGeometry(.42, .52, .05, 2, .015), negre, q); peca(new T.PlaneGeometry(.35, .45), mat("#fffdfa"), q, 0, 0, .027, false);
    peca(new T.ExtrudeGeometry(formaCor(.095), {depth:.012, bevelEnabled:true, bevelSize:.012, bevelThickness:.012, bevelSegments:4, curveSegments:18}), brill("#d9536f", .45), q, 0, -.01, .03);
    /* moble, tele i la rosa */
    const m = new T.Group(); m.position.set(1.28, 0, Z + .24); g.add(m); peca(new T.RoundedBoxGeometry(1.25, .42, .4, 3, .03), brill("#211f1e", .55), m, 0, .32, 0).receiveShadow = true;
    peca(new T.BoxGeometry(.008, .36, .01), mat("#3a3735"), m, 0, .32, .2, false); for (const s of [-1,1]){ peca(bola(.018, 10), mat("#a08f7c"), m, s*.06, .33, .21); for (const z of [-.12,.12]) peca(new T.CylinderGeometry(.022,.016,.12,10), negre, m, s*.52, .06, z); }
    const tele = new T.Group(); tele.position.set(-.12, .53, -.02); m.add(tele); peca(new T.RoundedBoxGeometry(.95, .58, .05, 3, .02), brill("#141414", .35), tele, 0, .37, 0); peca(new T.BoxGeometry(.3, .02, .16), negre, tele, 0, .01, 0); peca(new T.BoxGeometry(.06, .1, .04), negre, tele, 0, .06, 0);
    const mTele = new T.MeshBasicMaterial({color:"#25304a"}); peca(new T.PlaneGeometry(.88, .51), mTele, tele, 0, .37, .0265, false);
    const reflex = new T.Shape(); reflex.moveTo(-.44,.25); reflex.lineTo(-.18,.25); reflex.lineTo(-.44,-.02); peca(new T.ShapeGeometry(reflex), new T.MeshBasicMaterial({color:"#ffffff", transparent:true, opacity:.07}), tele, 0, .37, .028, false);
    const rosa = new T.Group(); rosa.position.set(.5, .53, .03); m.add(rosa); peca(new T.CylinderGeometry(.085, .06, .14, 22), brill("#d9536f", .5), rosa, 0, .07, 0); peca(corba([[0,.13,0],[-.012,.25,.01],[.004,.36,0]], .01, 8), mat("#3d6b47"), rosa);
    for (const [a,y] of [[-1,.22],[1,.27]]){ const h = peca(bola(.05, 12), mat("#4a7d55"), rosa, a*.05, y, 0); h.scale.set(1,.2,.5); h.rotation.z = a*.5; }
    const flr = new T.Group(); flr.position.y = .4; rosa.add(flr); peca(bola(.045, 14), mat("#c4405d"), flr); for (let i = 0; i < 9; i++){ const a = i*2.4, r = i < 4 ? .024 : .042, p = peca(bola(.04, 12), mat(i < 4 ? "#e36e88" : "#d9536f"), flr, Math.cos(a)*r, i < 4 ? .012 : -.004, Math.sin(a)*r); p.scale.set(.42, 1, .95); p.rotation.set(0, -a, -.28); }
    rosa.userData.mou = true; fusiona(rosa); anim.push(t => { rosa.rotation.z = Math.sin(t*.9)*.012; });
    /* catifa */
    const cat = peca(new T.CylinderGeometry(1, 1.01, .025, 64), mat("#f1ccd5"), g, 0, .0125, .28); cat.scale.set(1.98, 1, .92); cat.receiveShadow = true; cat.castShadow = false;
    const punts = mat("#ffffff"); for (let i = 0; i < 64; i++){ const a = i/64*Math.PI*2, p = peca(new T.BoxGeometry(.085, .006, .016), punts, g, Math.cos(a)*1.84, .027, .28 + Math.sin(a)*.83, false); p.rotation.y = -Math.atan2(Math.cos(a)*.83, -Math.sin(a)*1.84); p.receiveShadow = true; }
    /* Nadal: l'arbre amb llumetes i regals */
    if (o.esNadal){
      const a = new T.Group(); a.position.set(.02, 0, Z + .42); g.add(a); peca(new T.CylinderGeometry(.06, .07, .22, 14), mat("#7a5a3c"), a, 0, .11, 0); const r = aleatori(9), verds = ["#2f5d3b","#386a45","#417750"];
      [[.44,.46,.38],[.35,.42,.66],[.25,.36,.93]].forEach(([rad,h,y], n) => { const c = new T.ConeGeometry(rad, h, 40, 5), p = c.attributes.position; for (let i = 0; i < p.count; i++){ const an = Math.atan2(p.getZ(i), p.getX(i)), b = suau(h/2, -h/2, p.getY(i)); p.setY(i, p.getY(i) + Math.sin(an*9 + n)*.022*b); const k = 1 + Math.sin(an*9 + n)*.05*b; p.setX(i, p.getX(i)*k); p.setZ(i, p.getZ(i)*k); } c.computeVertexNormals(); peca(c, mat(verds[n]), a, 0, y, 0).receiveShadow = true; });
      const llums = [0,1].map(() => new T.MeshBasicMaterial({color:"#ffe7a0"})), cols = ["#d9536f","#f4c64a","#fffaf0","#d9536f"];
      [[.4,.24,7],[.31,.55,6],[.21,.84,5]].forEach(([rad,y,n], k) => { for (let i = 0; i < n; i++){ const an = i/n*Math.PI*2 + k*.6; if (Math.sin(an) < -.25) continue; peca(bola(.034, 14), brill(cols[(i+k)%4], .25), a, Math.cos(an)*rad, y, Math.sin(an)*rad); const an2 = an + .42, l = peca(bola(.013, 8), llums[i%2], a, Math.cos(an2)*rad*.86, y + .1, Math.sin(an2)*rad*.86, false); } });
      const es = new T.Shape(); for (let i = 0; i < 10; i++){ const an = Math.PI/2 + i*Math.PI/5, d = i%2 ? .042 : .095; i ? es.lineTo(Math.cos(an)*d, Math.sin(an)*d) : es.moveTo(Math.cos(an)*d, Math.sin(an)*d); }
      peca(new T.ExtrudeGeometry(es, {depth:.02, bevelEnabled:true, bevelSize:.008, bevelThickness:.012, bevelSegments:2}), new T.MeshLambertMaterial({color:"#f4c64a", emissive:"#7a5a10"}), a, 0, 1.17, -.01);
      for (const [x,z,s,c1,c2] of [[-.36,.2,.2,"#d9536f","#fff"],[.36,.16,.17,"#1f3a6b","#f4c64a"]]){ const b = new T.Group(); b.position.set(x, 0, z); b.rotation.y = x; a.add(b); peca(new T.RoundedBoxGeometry(s,s*.8,s,2,.01), mat(c1), b, 0, s*.4, 0).receiveShadow = true; peca(new T.BoxGeometry(s*1.02,s*.82,s*.16), mat(c2), b, 0, s*.4, 0); peca(new T.BoxGeometry(s*.16,s*.82,s*1.02), mat(c2), b, 0, s*.4, 0); for (const k of [-1,1]){ const l = peca(new T.TorusGeometry(s*.13, s*.04, 8, 16), mat(c2), b, k*s*.13, s*.88, 0); l.scale.y = .7; } }
      anim.push(t => llums.forEach((l, i) => { const k = .45 + .55*Math.pow(.5 + .5*Math.sin(t*2.2 + i*Math.PI), 1.5); l.color.setRGB(1*k+.15, .78*k+.1, .3*k+.05); }));
    }
    if (o.esCumple){ const cols = ["#d9536f","#f4c64a","#1a1918","#9fd0ee"], fil = x => 2.62 - .3*(1 - (x/2.3)**2); peca(corba(Array.from({length:9}, (_, i) => { const x = -2.3 + i*.575; return [x, fil(x), Z + .06]; }), .008, 30), mat("#6f6a66"), g);
      for (let i = 0; i < 15; i++){ const x = -2.1 + i*.3, s = new T.Shape(); s.moveTo(-.1,0); s.lineTo(.1,0); s.lineTo(0,-.2); const b = peca(new T.ShapeGeometry(s), mat(cols[i%4], {side:T.DoubleSide}), g, x, fil(x), Z + .07); b.userData.mou = true; anim.push(t => { b.rotation.x = Math.sin(t*1.4 + i*.7)*.12; }); }
      for (const [x,z,h,c] of [[-1.95,-.85,1.35,"#d9536f"],[-1.72,-1.0,1.6,"#f4c64a"],[2.02,-.6,1.5,"#9fd0ee"]]){ const b = new T.Group(); b.position.set(x,0,z); g.add(b); const e = peca(bola(.17, 26), brill(c, .2), b, 0, h, 0); e.scale.y = 1.18; peca(corba([[0,h-.2,0],[.03,h*.6,0],[0,.02,0]], .004, 10), mat("#8a8580"), b, 0,0,0,false); b.userData.mou = true; anim.push(t => { b.rotation.z = Math.sin(t*.8 + x*3)*.03; }); } }
    fusiona(g); return { g, anim, mTele };
  }
  function llitet(){
    const g = new T.Group(); const a = peca(new T.TorusGeometry(.6, .13, 16, 44), mat("#cf4a66"), g, 0, .11, 0); a.rotation.x = Math.PI/2; a.scale.set(1, .84, 1); a.receiveShadow = true;
    const c = peca(bola(.58, 30), mat("#f8d3db"), g, 0, .07, 0); c.scale.set(1, .13, .84); c.receiveShadow = true; return fusiona(g);
  }
  function bol(c){
    const g = new T.Group(); peca(new T.LatheGeometry([[0,.01],[.15,0],[.185,.02],[.165,.09],[.15,.095],[.135,.05],[0,.04]].map(p => new T.Vector2(...p)), 32), brill(c, .35), g).receiveShadow = true;
    const pi = new T.Group(); g.add(pi); const r = aleatori(4), mm = [mat("#9a6432"), mat("#83522a")]; for (let i = 0; i < 26; i++){ const a = r()*6.28, d = Math.sqrt(r())*.115; peca(bola(.024, 8), mm[i%2], pi, Math.cos(a)*d, .075 + (.115-d)*.35 + r()*.01, Math.sin(a)*d).scale.y = .7; }
    pi.userData.mou = true; fusiona(pi); fusiona(g); g.userData.pinso = pi; return g;
  }

  /* ---------- 6. l'escena ---------- */
  function crea(caixa, o){
    let R; const llenc = document.createElement("canvas");
    try { R = new T.WebGLRenderer({ canvas: llenc, antialias: true, powerPreference: "high-performance" }); if (!(R.getContext() instanceof WebGL2RenderingContext)) throw 0; } catch(e){ return null; }
    const calma = !!o.calma, escena = new T.Scene(), camera = new T.PerspectiveCamera(24.5, 340/260, 1, 20);
    escena.background = new T.Color("#f6ede3"); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
    /* llum segons l'hora */
    const LL = o.esNit ? { cel:"#fff0dc", terra:"#b58f78", amb:2.0, sol:"#ffe0b4", dir:1.65, p:[1.6,3.6,3.4] } : o.hora < 9 || o.hora >= 18 ? { cel:"#fff6ee", terra:"#dcc0a8", amb:2.25, sol:"#ffe0c2", dir:1.75, p:[-2.6,2.9,3.2] } : { cel:"#ffffff", terra:"#dcc3ab", amb:2.35, sol:"#fff3df", dir:1.85, p:[-2.2,4,3.4] };
    const amb = new T.HemisphereLight(LL.cel, LL.terra, LL.amb), sol = new T.DirectionalLight(LL.sol, LL.dir); sol.position.set(...LL.p); sol.target.position.set(0,.3,0); sol.castShadow = true; sol.shadow.mapSize.set(1024,1024); sol.shadow.radius = 4; sol.shadow.bias = -.0012; sol.shadow.normalBias = .03;
    Object.assign(sol.shadow.camera, {left:-2.6, right:2.6, top:2.6, bottom:-1.6, near:.5, far:9}); escena.add(amb, sol, sol.target);
    const hab = habitacio(o); escena.add(hab.g);

    const gat = (() => { const op = { dens:58, arrel:.62, ris:.0, capes:14, uVent:{value:V()}, mida:1, cap:1.02 }; return pelut(cosGata(), capGata(op), op); })();
    const gos = (() => { const op = { dens:27, arrel:.74, ris:.018, capes:16, uVent:{value:V()}, mida:1, cap:1 }; return pelut(cosGossa(), capGossa(op), op); })();
    escena.add(gat.arrel, gos.arrel); const tots = [gat, gos];
    const CASA = { gat:{x:-.8, z:.12, g:.34}, gos:{x:.84, z:.14, g:-.34} }, LLIT = { gat:{x:-.9, z:.3, g:1.2}, gos:{x:.9, z:.32, g:-1.2} };
    tots.forEach(p => { const c = CASA[p.nom]; p.x = c.x; p.z = c.z; p.gir = c.g; });

    /* roba i complements */
    const posaBufanda = (p, rx, rz, gr, y, z, inc) => { const b = bufanda(rx, rz, gr); b.position.set(0, y, z); b.rotation.x = inc; p.os.coll.add(b); p.tela = b.userData.tela; };
    if (o.esNadal){ posaBufanda(gat, .2, .195, .055, .02, .02, .5); posaBufanda(gos, .235, .225, .06, .03, .02, .45); }
    const gorro = mariner(.23); gorro.position.set(.02, .36, .0); gorro.rotation.set(.04, 0, -.14); fusiona(gorro); gos.cap.g.add(gorro);
    if (o.esCumple){ const b = barretFesta(); b.position.set(-.05, .3, .03); b.rotation.set(.05, 0, .16); gat.cap.g.add(b); }
    if (o.esEstiu && o.esDeDia){ const a = ulleres(.13, .1); a.position.set(0, .02, .33); gat.cap.g.add(a); const b = ulleres(.128, .1); b.position.set(0, .055, .385); gos.cap.g.add(b); }
    if (o.esPrimavera){ if (!o.esCumple){ const f = flor(); f.position.set(-.13, .3, .16); f.rotation.set(-.35, -.3, 0); gat.cap.g.add(f); } const f = flor(); f.position.set(-.27, .24, .23); f.rotation.set(-.2,-.5,0); f.scale.setScalar(1.15); gos.cap.g.add(f); }

    /* carta, bols, pilota, llits, cors i zetes */
    const carta = sobre(), zc = gat.cap.front(0, -.13) + .05; escena.add(carta); carta.visible = false;
    const bols = { gat: bol("#d9536f"), gos: bol("#1f1d1c") }; bols.gat.position.set(-.45, .025, .84); bols.gos.position.set(.45, .025, .86);
    const llits = { gat: llitet(), gos: llitet() }; for (const k in llits){ llits[k].position.set(LLIT[k].x, .02, LLIT[k].z); escena.add(bols[k], llits[k]); bols[k].visible = llits[k].visible = false; }
    const pilota = new T.Group(); peca(bola(.095, 26), mat("#cfe24f"), pilota); for (const s of [-1,1]){ const c = peca(new T.TorusGeometry(.075, .006, 6, 34), mat("#fff"), pilota, s*.06, 0, 0, false); c.rotation.y = Math.PI/2; } escena.add(pilota); pilota.visible = false;
    const gCor = new T.ExtrudeGeometry(formaCor(.085), {depth:.02, bevelEnabled:true, bevelSize:.02, bevelThickness:.024, bevelSegments:4, curveSegments:12}); gCor.translate(0,0,-.01);
    const cors = Array.from({length:10}, (_, i) => { const m = new T.Mesh(gCor, new T.MeshLambertMaterial({color: i%3 ? "#e2405f" : "#f59ab0", emissive: i%3 ? "#5a0f1e" : "#5a2430"})); m.visible = false; m.userData.t = 9; escena.add(m); return m; });
    const tZ = textura(96, 96, (c) => { c.font = "800 78px Inter, system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 9; c.strokeStyle = "rgba(60,52,120,.55)"; c.strokeText("z", 48, 44); c.fillStyle = "#efeaff"; c.fillText("z", 48, 44); });
    const zetes = Array.from({length:6}, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({map:tZ, transparent:true, depthTest:false})); s.visible = false; s.userData = {p: tots[i%2], f: i/6*2 + (i%2)*.4}; escena.add(s); return s; });

    /* ---- rellotge i guions ---- */
    let temps = 0, guio = [], n0 = 0, foscor = 0, foscorD = 0, estat = {dorm:false, carta:null, menjat:false}, cartaVol = null, ocupat = false;
    const en = (s, fn) => { guio.push({t: temps + s, n: n0++, fn}); };
    const buida = () => { guio = []; pil = null; };
    const pop = [];   // coses que apareixen o desapareixen amb un botet
    function mostra(ob, si, ja){ const u = ob.userData; if (u.si === si) return; u.si = si; if (ja){ ob.visible = si; ob.scale.setScalar(1); return; } ob.visible = true; pop.push({ob, si, t:0}); }
    let pil = null;   // trajectòria de la pilota: trossos {a,b,h,d}
    const REP = .12;
    function llanca(trossos){ pil = {trossos, i:0, t:0}; pilota.visible = true; pilota.scale.setScalar(1); }

    function seu(p){ p.posa("seu"); p.S.boca.d = !p.gata ? .32 : 0; }
    function calmaCap(p){ p.va({capY: -p.gir*.75, capP: .02, capR: 0}); }
    function acasa(p, dur){ const c = CASA[p.nom]; p.posa("dret"); calmaCap(p); p.camina(c.x, c.z, c.g, dur); en(dur - .12, () => { seu(p); calmaCap(p); }); }

    // deixa-ho tot net abans de començar una acció nova
    function neteja(){ buida(); pilota.visible = false; for (let i = pop.length - 1; i >= 0; i--) if (pop[i].ob === pilota) pop.splice(i, 1); for (const p of tots){ p.segueix = false; p.mastega = 0; p.va({pLx:0,pLy:0,pLz:0,pRx:0,pRy:0,pRz:0,ore:0}); } }
    // Nala porta la carta a la boca; per a menjar i jugar la deixa a terra un moment
    function posaCarta(lloc){ carta.visible = true; carta.scale.setScalar(1);
      if (lloc === "boca"){ gat.cap.g.add(carta); carta.position.set(.01, -.2, zc + .05); carta.rotation.set(-.12, 0, -.1); }
      else { escena.attach(carta); carta.position.set(.02, .045, 1.04); carta.rotation.set(-Math.PI/2, 0, .22); carta.scale.setScalar(1.1); } }
    const deixaCarta = s => { if (estat.carta !== "boca") return; posaCarta("terra"); en(s, () => { if (estat.carta === "boca" && !estat.dorm){ posaCarta("boca"); gat.S.boca.d = 0; } }); };
    function menjar(){
      if (estat.dorm) return 0;
      if (calma){ for (const k in bols) mostra(bols[k], true, true); pinta(); return 0; }
      neteja(); deixaCarta(7.3); ocupat = true; mostra(bols.gat, true); mostra(bols.gos, true); for (const k in bols){ bols[k].userData.pinso.visible = true; bols[k].userData.pinso.scale.setScalar(1); }
      for (const p of tots){ const b = bols[p.nom].position, s = p.gata ? -1 : 1, g = -s*.3, d = p.gata ? .73 : .7; p.S.ore.d = 0; p.mira(b); p.colp("ore", 3);
        const x = b.x - Math.sin(g)*d, z = b.z - Math.cos(g)*d, r = p.gata ? 0 : .12;
        en(.4 + r, () => { p.posa("dret"); p.S.boca.d = 0; if (!p.gata) p.remena = 6; }); en(.6 + r, () => { p.camina(x, z, g, 1.15); p.va({capP:.35}); });
        en(1.55 + r, () => p.posa("menja"));
        en(2.15 + r, () => { p.mastega = 1.3; p.content = p.gata ? 1.2 : 3; }); en(3.55 + r, () => { p.va({capP:.42, coll:.74}); }); en(3.95 + r, () => { p.va({capP:.62, coll:p.gata ? .95 : .85}); }); en(4.25 + r, () => { p.mastega = 1; });
        en(5.4 + r, () => { p.posa("dret"); p.content = .9; p.S.boca.d = .3; }); en(5.75 + r, () => { p.S.boca.d = 0; }); en(6 + r, () => acasa(p, 1.2)); }
      en(2.3, () => { bols.gat.userData.buida = bols.gos.userData.buida = temps; }); en(7.6, () => { ocupat = false; }); return 7500;
    }
    function jugar(){
      if (estat.dorm || calma) return 0;
      neteja(); deixaCarta(6.2); ocupat = true; buidaBols(); const gx = CASA.gat.x, dx = CASA.gos.x;
      en(0, () => llanca([{a:[-.1,1.7,2.4], b:[.1,REP,.95], h:.1, d:0.512}, {b:[-.34,REP,.72], h:.4, d:0.512}, {b:[-.27,.32,.78], h:.16, d:0.317},
        {b:[.05,REP,.8], h:.75, d:0.61}, {b:[.17,1.12,.82], h:.35, d:0.439}, {b:[.0,REP,.85], h:.5, d:0.634}, {b:[-.33,.8,.86], h:.3, d:0.415}, {b:[-.05,REP,.9], h:.3, d:0.561}, {b:[.16,REP,.95], h:.16, d:0.366}, {b:[.3,REP,1.0], h:.04, d:0.488}]));
      for (const p of tots){ p.posa("dret"); p.S.boca.d = p.gata ? 0 : .5; p.segueix = true; p.colp("ore", 4); } gos.remena = 5;
      gat.camina(gx + .12, .2, .55, .7); gos.camina(dx - .02, .16, -.5, .7);
      en(0.76, () => { gat.posa("ajup"); gat.va({cuaP:.6}); });
      en(1.2, () => { gat.posa("dret", {pitch:.16}); gat.va({pLx:-.02, pLy:.42, pLz:.3}); });       // manotada
      en(1.39, () => gat.va({pLx:-.1, pLy:.2, pLz:.42})); en(1.63, () => gat.va({pLx:0, pLy:0, pLz:0, pitch:.02}));
      en(1.61, () => { gos.posa("ajup"); gos.colp("esq", -1.6); });
      en(2.03, () => { gos.posa("dret", {pitch:.3}); gos.salta(.34, .64); gos.colp("esq", 1.6); });                     // salta i la toca amb el nas
      en(2.68, () => { gos.posa("dret"); gat.posa("ajup", {hy:.4}); gat.colp("esq", -1.2); });
      en(3, () => { gat.posa("dret", {pitch:.42}); gat.salta(.3, .62); gat.va({pLy:.34, pLz:.26, pRy:.4, pRz:.24}); gat.colp("esq", 1.5); });
      en(3.6, () => { gat.posa("dret"); gat.va({pLy:0, pLz:0, pRy:0, pRz:0}); gos.posa("ajup"); });
      en(4.33, () => { gos.posa("dret"); gos.salta(.12, .36); }); en(4.82, () => { for (const p of tots){ p.segueix = false; p.content = 1; acasa(p, 1.1); } corsA(gat, 2); corsA(gos, 2); });
      en(5.25, () => { pil = null; pop.push({ob:pilota, si:false, t:0}); }); en(6.4, () => { ocupat = false; }); return 6300;
    }
    function mim(q){
      const p = q === "gat" ? gat : gos; if (estat.dorm || calma) return; corsA(p, 4); if (ocupat) return; p.ultim = temps; p.va({capY: -p.gir, capP: p.gata ? -.16 : -.2, capR: p.gata ? .2 : -.24}); p.content = 1.5; p.colp("esq", -1.1);
      if (p.gata){ p.ronc = 2; p.S.ore.d = .5; p.remena = 2; en(.55, () => p.va({capR:-.17})); en(1.1, () => p.va({capR:.12})); } else { p.remena = 2.6; p.S.boca.d = .85; en(.25, () => { if (p.posaAra === "seu") p.salta(.09, .38); }); en(.62, () => p.va({capR:.2})); }
      en(1.7, () => { if (temps - p.ultim < 1.6) return; p.S.ore.d = 0; calmaCap(p); if (!estat.dorm && p.posaAra === "seu") seu(p); });
    }
    function corsA(p, n){ if (calma) return; let k = 0; for (const c of cors){ if (k >= n) break; if (c.userData.t < 1.7) continue; const h = p.capMon(); c.userData = {t:-k*.13, x:h.x + atzar(-.24,.24), y:h.y + .3, z:h.z + .25, f:atzar(0,6), v:atzar(.42,.62)}; k++; } }
    function buidaBols(ja){ mostra(bols.gat, false, ja); mostra(bols.gos, false, ja); }

    function gita(p, ja){ const l = LLIT[p.nom], s = p.gata ? 1 : -1; const jau = () => { p.posa("dorm"); p.va({capY: -l.g*.9, boca:0}); p.S.boca.d = 0; };
      if (ja){ p.x = l.x; p.z = l.z; p.gir = l.g; p.y = .1; p.cami = p.salt = null; jau(); p.ja(); return; }
      p.posa("dret"); p.S.boca.d = 0; p.va({capP:.15}); en(.1, () => { p.camina(l.x, l.z, l.g - s*2.4, 1.15); }); en(1.3, () => p.camina(l.x, l.z, l.g, 1.15)); en(2.35, jau); en(2.8, () => { p.S.boca.d = .8; p.content = .9; }); en(3.5, () => { p.S.boca.d = 0; }); }

    /* L'app diu com ha d'estar tot; ací es veu què ha canviat */
    function posaEstat(e, ja){
      if (calma) ja = true;
      if (e.menjat !== undefined && ja && e.menjat && !e.dorm){ mostra(bols.gat, true, true); mostra(bols.gos, true, true); for (const k in bols) bols[k].userData.pinso.scale.setScalar(.45); }
      if (e.dorm && !estat.dorm){ neteja(); ocupat = false; if (ja){ buidaBols(true); mostra(llits.gat, true, true); mostra(llits.gos, true, true); foscor = 1; } else { buidaBols(); mostra(llits.gat, true); mostra(llits.gos, true); } foscorD = 1; gita(gat, ja); gita(gos, ja); }
      if (e.carta !== estat.carta){ if (!e.carta && estat.carta && !ja){ cartaVol = {t:0, p:carta.getWorldPosition(V()), q:carta.getWorldQuaternion(new T.Quaternion())}; escena.attach(carta); if (!e.dorm){ gat.colp("capP", -4); gat.remena = 2; } }
        else if (e.carta) posaCarta(e.carta);
        else carta.visible = false; }
      estat = Object.assign({}, estat, e); if (calma && W){ for (let i = 0; i < 90; i++) pas(1/60); pinta(); }
    }

    /* gestos quan estan tranquil·les */
    let seg = {gat:atzar(1.5,3), gos:atzar(2.5,4)};
    const GEST = {
      gat: [
        () => { gat.va({capY:-gat.gir + atzar(-.6,.9), capP:atzar(-.15,.1)}); en(atzar(1.4,2.4), () => lliure(gat) && calmaCap(gat)); },
        () => { gat.mira(gos.capMon(), .9); en(1.8, () => lliure(gat) && calmaCap(gat)); },
        () => { if (estat.carta === "boca") return; gat.va({pLx:-.1, pLy:.52, pLz:.12, capP:.32, capY:.12, capR:.16}); for (let i = 0; i < 4; i++) en(.55 + i*.42, () => { if (!lliure(gat)) return; gat.va({capP:.46, pLy:.56}); gat.S.boca.d = .28; gat.content = .5; en(.2, () => { if (lliure(gat)) gat.va({capP:.3, pLy:.52}); gat.S.boca.d = 0; }); }); en(2.5, () => { gat.va({pLx:0,pLy:0,pLz:0}); if (lliure(gat)) calmaCap(gat); }); },   // es llava la pateta
        () => { gat.colp("ore", 9); en(.3, () => gat.colp("ore", 6)); }, () => { gat.content = .55; gat.va({capR:.14}); en(1.2, () => lliure(gat) && calmaCap(gat)); } ],
      gos: [
        () => { gos.va({capR:atzar(0,1) < .5 ? .3 : -.3, capY:-gos.gir}); gos.S.boca.d = 0; en(1.5, () => { if (lliure(gos)){ calmaCap(gos); gos.S.boca.d = .32; } }); },
        () => { gos.remena = 1.8; gos.S.boca.d = .7; en(1.8, () => { if (lliure(gos)) gos.S.boca.d = .32; }); },
        () => { gos.mira(gat.capMon(), .9); gos.remena = 1.2; en(1.8, () => lliure(gos) && calmaCap(gos)); },
        () => { gos.va({capY:-gos.gir + atzar(-.8,.4), capP:-.12}); en(1.6, () => lliure(gos) && calmaCap(gos)); } ]
    };
    const lliure = p => !ocupat && !estat.dorm && p.posaAra === "seu";

    /* ---- càmera: arrossega de costat per a vore l'habitació en 3D ---- */
    let W = 0, gir = 0, girD = 0, girU = 0, arros = null;
    llenc.style.cssText = "display:block;width:100%;height:100%;border-radius:16px;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;cursor:pointer;outline:none";
    const raig = new T.Raycaster(), pt = new T.Vector2(), aux = V();
    function toca(ev){ const b = llenc.getBoundingClientRect(); return tocaA((ev.clientX - b.left)/b.width*2 - 1, 1 - (ev.clientY - b.top)/b.height*2); }
    function tocaA(x, y){ raig.setFromCamera(pt.set(x, y), camera); let millor = null, dm = 1e9; for (const p of tots){ const s = [[p.capMon(V()), .46], [p.os.llom.getWorldPosition(V()), .42], [p.os.maluc.getWorldPosition(V()), .36]]; for (const [c, r] of s){ const d = raig.ray.distanceToPoint(c); if (d < r && d/r < dm){ dm = d/r; millor = p.nom; } } } return millor; }
    llenc.addEventListener("pointerdown", e => { arros = {x:e.clientX, y:e.clientY, g:girD, mou:false}; });
    llenc.addEventListener("pointermove", e => { if (!arros) return; const d = e.clientX - arros.x; if (Math.abs(d) > 9) arros.mou = true; if (arros.mou && !calma) girD = lim(arros.g - d*.0032, -.34, .34); });
    const solta = () => { arros = null; en(.9, () => { if (!arros) girD = 0; }); };
    llenc.addEventListener("pointerup", e => { const m = arros && !arros.mou; solta(); if (m){ const q = toca(e); if (q) o.onToc(q); } });
    llenc.addEventListener("pointercancel", solta); llenc.addEventListener("pointerleave", () => { if (arros) solta(); });

    /* ---- un pas de temps ---- */
    const nitC = new T.Color("#7d86c9"), diaC = new T.Color(LL.cel), diaS = new T.Color(LL.sol), nitS = new T.Color("#aab4ff"), teleA = new T.Color(o.esNit ? "#4f6bb0" : "#25304a"), teleB = new T.Color("#151a28");
    function pas(dt){
      temps += dt;
      guio.sort((a,b) => a.t - b.t || a.n - b.n); while (guio.length && guio[0].t <= temps) guio.shift().fn();
      /* pilota */
      if (pil){ let s = pil.trossos[pil.i]; pil.t += dt; while (s && pil.t > s.d){ pil.t -= s.d; pil.i++; const n = pil.trossos[pil.i]; if (n) n.a = s.b; s = n; }
        if (s){ const p = pil.t/s.d, x = mescla(s.a[0],s.b[0],p), z = mescla(s.a[2],s.b[2],p); pilota.rotation.z -= (x - pilota.position.x)*7; pilota.rotation.x += (z - pilota.position.z)*7; pilota.position.set(x, mescla(s.a[1],s.b[1],p) + 4*s.h*p*(1-p), z); } else pil = null; }
      if (!calma && !estat.dorm && !ocupat) for (const p of tots){ if ((seg[p.nom] -= dt) < 0 && lliure(p) && temps - (p.ultim || -9) > 2){ seg[p.nom] = atzar(3.4, 6.5); const G = GEST[p.nom]; let i; do i = Math.floor(Math.random()*G.length); while (i === p.gestAnt); p.gestAnt = i; G[i](); } }
      const N = Math.max(1, Math.ceil(dt / .009)); for (const p of tots){ if (p.segueix && pilota.visible) p.mira(pilota.position); if (estat.dorm || Math.abs(p.y) > 1e-4){ const l = LLIT[p.nom], d = Math.hypot(p.x-l.x, p.z-l.z); p.vy = (p.vy || 0) + (((estat.dorm && d < .5 ? .1 : 0) - p.y)*90 - (p.vy || 0)*19)*Math.min(dt, .02); p.y += p.vy*Math.min(dt, .02); } for (let i = 0; i < N; i++) p.pas(dt/N, calma); }
      for (const k in bols){ const b = bols[k].userData; if (b.buida && temps > b.buida){ const f = lim((temps - b.buida)/2.4, 0, 1); b.pinso.scale.setScalar(mescla(1, .45, f)); if (f >= 1) b.buida = 0; } }
      for (let i = pop.length - 1; i >= 0; i--){ const q = pop[i]; q.t += dt; const p = lim(q.t/.42, 0, 1), e = 1 + 2.4*Math.pow(p-1,3) + 1.4*Math.pow(p-1,2); q.ob.scale.setScalar(Math.max(.001, q.si ? e : 1 - p*p)); if (p >= 1){ q.ob.visible = q.si; pop.splice(i, 1); } }
      for (const c of cors){ const u = c.userData; if (u.t >= 1.7){ c.visible = false; continue; } u.t += dt; const p = u.t/1.7; c.visible = u.t > 0; c.position.set(u.x + Math.sin(u.t*3.4 + u.f)*.07, u.y + u.t*u.v, u.z); c.rotation.set(0, Math.sin(u.t*3 + u.f)*.6, Math.sin(u.t*2.5 + u.f)*.18); c.scale.setScalar(Math.max(.001, suau(0,.14,p) * (1 - suau(.68,1,p)) * 1.1)); }
      foscor += (foscorD - foscor) * Math.min(1, dt*1.6);
      for (const z of zetes){ const u = z.userData; z.visible = estat.dorm && u.p.S.jau.v > .9; if (!z.visible) continue; const p = calma ? .3 + u.f*.2 : ((temps*.38 + u.f) % 2) / 2; u.p.capMon(aux); z.position.set(aux.x + (u.p.gata ? -1 : 1)*(.16 + p*.2) + Math.sin(p*7)*.05, aux.y + .38 + p*.62, aux.z + .1); z.material.opacity = Math.max(0, Math.sin(Math.min(p*1.15,1)*Math.PI)); z.scale.setScalar(.12 + p*.13); }
      if (cartaVol){ const c = cartaVol; c.t += dt; const p = lim(c.t/.95, 0, 1), e = p*p*(3-2*p); carta.position.set(mescla(c.p.x, 0, e), mescla(c.p.y, 1.15, e) + Math.sin(p*Math.PI)*.18, mescla(c.p.z, 3.3, e)); q1.setFromEuler(e1.set(0, Math.sin(p*Math.PI)*.5, 0)); carta.quaternion.copy(c.q).slerp(q1, e); carta.scale.setScalar(p < .75 ? 1 : 1 - suau(.75,1,p)*.98); if (p >= 1){ carta.visible = false; cartaVol = null; } }
      amb.intensity = mescla(LL.amb, 1.15, foscor); amb.color.copy(diaC).lerp(nitC, foscor); sol.intensity = mescla(LL.dir, .9, foscor); sol.color.copy(diaS).lerp(nitS, foscor); hab.mTele.color.copy(teleA).lerp(teleB, foscor); if (o.esNit && foscor < .5 && !calma) hab.mTele.color.multiplyScalar(1 + Math.sin(temps*2.3)*.05 + Math.sin(temps*7.1)*.03);
      if (!calma) for (const f of hab.anim) f(temps);
      girU += ((girD - gir)*55 - girU*13)*Math.min(dt,.02); gir += girU*Math.min(dt,.02);
      const g = gir + (calma ? 0 : Math.sin(temps*.32)*.012); camera.position.set(Math.sin(g)*6.6, 1.62, Math.cos(g)*6.6); camera.lookAt(0, 1.03, 0);
    }
    const pinta = () => R.render(escena, camera);

    /* ---- bucle: només treballa quan es veu, i baixa la qualitat si el mòbil no arriba ---- */
    let viu = false, visible = true, dormit = false, ant = 0, req = 0, lent = 0, dpr = Math.min(2, devicePixelRatio || 1), Hh = 0, fotos = 0, fps = 0, tFps = 0, finestres = 0, dS = 1/60, sostre = false, abans = 0;
    function mida(){ const w = caixa.clientWidth; if (!w) return; W = w; Hh = Math.round(w*260/340); R.setPixelRatio(dpr); R.setSize(W, Hh, false); camera.aspect = W/Hh; camera.updateProjectionMatrix(); if (!viu) pinta(); }
    function quadre(ara){ req = 0; if (!viu) return; req = requestAnimationFrame(quadre); const d = (ara - ant)/1000; ant = ara; if (d <= 0) return; dS += (Math.min(d, .05) - dS) * (Math.abs(d - dS) > .02 ? .5 : .12); pas(dS); pinta();
      fotos++; tFps += Math.min(d, .25); if (tFps > 1.5){ fps = fotos/tFps; finestres++;
        // si baixar la qualitat no ha servit de res, el límit és del mòbil (estalvi de bateria): es torna a pujar i ja està
        if (abans && finestres > 1){ if (fps < abans*1.12 && fps > 24){ sostre = true; nivell = Math.max(0, nivell - 1); aplica(); } abans = 0; }
        else if (finestres > 1 && fps < (sostre ? 24 : nivell < 2 ? 50 : 26)) lent += fps < 12 ? 2 : 1; else lent = 0;
        fotos = tFps = 0; if (lent >= 2){ lent = 0; if (nivell < 3){ abans = fps; nivell++; aplica(); } else if (fps < 12 && o.onLent){ acaba(); o.onLent(); } } } }
    let nivell = 0;
    function acaba(){ dormit = true; revisa(); R.dispose(); }
    function aplica(){ dpr = Math.min(2, devicePixelRatio || 1, [2,1.5,1.25,1][nivell]); for (const p of tots) for (const q of p.pelades){ const u = q.userData; u.pel.geometry.instanceCount = Math.round(u.capes*[1,.75,.6,.5][nivell]); const a = u.pel.geometry.attributes.aCapa, n = u.pel.geometry.instanceCount; for (let i = 0; i < n; i++) a.setX(i, (n-i)/n*.97); a.needsUpdate = true; } mida(); }
    function revisa(){ const cal = !calma && !dormit && visible && !document.hidden; if (cal === viu) return; viu = cal; if (viu){ ant = performance.now(); lent = fotos = tFps = 0; if (!req) req = requestAnimationFrame(quadre); } }
    let obsM = null, obsV = null, tPerdut = 0;
    caixa.innerHTML = ""; caixa.appendChild(llenc); llenc.setAttribute("role", "img"); llenc.setAttribute("aria-label", o.etiqueta || "");
    if ("ResizeObserver" in window) (obsM = new ResizeObserver(() => { if (caixa.clientWidth !== W) mida(); })).observe(caixa); else addEventListener("resize", mida);
    if ("IntersectionObserver" in window) (obsV = new IntersectionObserver(e => { visible = e[e.length-1].isIntersecting; revisa(); })).observe(caixa);
    // l'iPhone pot tancar el 3D mentre l'app està en segon pla: si en tornar no el recupera prompte, s'avisa l'app
    const perdut = () => R.getContext().isContextLost();
    function vigila(){ clearTimeout(tPerdut); if (!document.hidden && perdut()) tPerdut = setTimeout(() => { if (document.hidden || !perdut()) return; tanca(); if (o.onPerdut) o.onPerdut(); }, 1200); }
    const torna = () => { revisa(); vigila(); };
    function tanca(){ dormit = true; revisa(); if (obsM) obsM.disconnect(); else removeEventListener("resize", mida); if (obsV) obsV.disconnect(); document.removeEventListener("visibilitychange", torna); llenc.removeEventListener("webglcontextrestored", recupera); R.dispose(); }
    function recupera(){ clearTimeout(tPerdut); dormit = false; mida(); revisa(); }
    document.addEventListener("visibilitychange", torna);
    llenc.addEventListener("webglcontextlost", e => { e.preventDefault(); dormit = true; revisa(); vigila(); }); llenc.addEventListener("webglcontextrestored", recupera);

    posaEstat(o.estat || {}, true); tots.forEach(p => { if (!estat.dorm){ seu(p); calmaCap(p); p.ja(); } });
    if (estat.carta === "boca") gat.S.boca.d = gat.S.boca.v = 0;
    for (let i = 0; i < 30; i++) pas(1/60); mida(); pinta();

    return {
      estat: e => posaEstat(e, false), menjar, jugar, mim,
      etiqueta: t => llenc.setAttribute("aria-label", t),
      // posició del cap en % de l'escena (per a la cueta de la bombolla)
      capX: q => { (q === "gat" ? gat : gos).capMon(aux).project(camera); return lim((aux.x*.5 + .5)*100, 10, 90); },
      arrenca: revisa, _prova: { pas, pinta, para(){ dormit = true; revisa(); }, tocaA, R, camera, gat, gos, get fps(){ return fps; }, get nivell(){ return nivell; }, info: () => R.info.render }
    };
  }
  return { crea };
})();
