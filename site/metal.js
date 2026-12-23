'use strict';
// Les objets en métal : chaque dessin en gris devient un relief gravé, posé sur une vraie forme en 3D.
// metal.poser(zone) remplit les vignettes ; metal.vivre(zone, objet) affiche l'objet en grand, à faire tourner.
{
  const T = window.THREE, A = 'Anton,Impact,sans-serif', PLUME = "'Mrs Saint Delafield',cursive";
  const METAL = {bronze: ['#b9713d', .29], argent: ['#dfe3e8', .20], or: ['#ffc64a', .19], noir: ['#30303a', .30, '#ffc24a']};
  const FOND = {bronze: '#3a2415', argent: '#2a303c', noir: '#241a3a', or: '#3a2b10'};
  const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), G = v => `rgb(${v},${v},${v})`, TAU = Math.PI * 2;
  const net = t => String(t).replace(/[^\x00-\xff’]/g, c => c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));  // les polices n'ont pas toutes les lettres
  const hasard = t => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const texture = (c, srgb) => { const t = new T.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.encoding = T.sRGBEncoding; return t; };

  // ---------- gravure ----------
  function flou(s, w, h, r) {
    const t = new Float32Array(s.length), n = 2 * r + 1;
    for (let q = 0; q < 2; q++) {
      for (let y = 0; y < h; y++) { let a = 0; const o = y * w; for (let x = -r; x <= r; x++) a += s[o + borne(x, 0, w - 1)]; for (let x = 0; x < w; x++) { t[o + x] = a / n; a += s[o + Math.min(w - 1, x + r + 1)] - s[o + Math.max(0, x - r)]; } }
      for (let x = 0; x < w; x++) { let a = 0; for (let y = -r; y <= r; y++) a += t[borne(y, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { s[y * w + x] = a / n; a += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
    }
    return s;
  }
  function graver(W, H, dessin, metal, e = 1, force = 7) {
    const w = Math.round(W * e), h = Math.round(H * e), n = w * h, c = toile(w, h), k = c.getContext('2d', {willReadFrequently: true}), rayon = r => Math.max(1, Math.round(r * e));
    k.scale(e, e); k.fillStyle = G(128); k.fillRect(0, 0, W, H); dessin(k, W, H);
    const d = k.getImageData(0, 0, w, h).data, a = new Float32Array(n), b = new Float32Array(n);
    for (let i = 0; i < n; i++) a[i] = b[i] = d[4 * i] / 255;
    flou(b, w, h, rayon(5));
    const g = new Float32Array(a);
    if (e > .7) flou(a, w, h, 1);
    for (let i = 0; i < n; i++) a[i] = a[i] * .55 + b[i] * .45;
    const large = flou(new Float32Array(g), w, h, rayon(14)), [teinte, poli, second] = METAL[metal], col = new T.Color(teinte), or = second && new T.Color(second);
    const N = toile(w, h), C = toile(w, h), Q = toile(w, h), kn = N.getContext('2d'), kc = C.getContext('2d'), kq = Q.getContext('2d'), ni = kn.createImageData(w, h), ci = kc.createImageData(w, h), qi = kq.createImageData(w, h), nd = ni.data, cd = ci.data, qd = qi.data, f = force * Math.min(1, e * 1.25);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, p = 4 * i, grain = (Math.random() - .5) * .035, v = g[i];
      const nx = -(a[y * w + Math.min(w - 1, x + 1)] - a[y * w + Math.max(0, x - 1)]) * f + grain, ny = (a[Math.min(h - 1, y + 1) * w + x] - a[Math.max(0, y - 1) * w + x]) * f + grain, l = Math.hypot(nx, ny, 1);
      nd[p] = (nx / l * .5 + .5) * 255; nd[p + 1] = (ny / l * .5 + .5) * 255; nd[p + 2] = (1 / l * .5 + .5) * 255; nd[p + 3] = 255;
      // noir et or : tout ce qui dépasse est doré, la signature aussi
      const dore = or ? Math.max(borne((v - .62) / .08), borne((.24 - v) / .06)) : 0, creux = borne((large[i] - v) * 2.6) * (1 - dore), ombre = 1 - creux * .62;
      const r = or ? col.r + (or.r - col.r) * dore : col.r, ve = or ? col.g + (or.g - col.g) * dore : col.g, bl = or ? col.b + (or.b - col.b) * dore : col.b;
      cd[p] = r * 255 * ombre; cd[p + 1] = ve * 255 * ombre * (1 - creux * .12); cd[p + 2] = bl * 255 * ombre * (1 - creux * .2); cd[p + 3] = 255;
      qd[p + 1] = borne(poli - dore * .1 + creux * .35) * 255; qd[p + 2] = 255; qd[p + 3] = 255;
    }
    kn.putImageData(ni, 0, 0); kc.putImageData(ci, 0, 0); kq.putImageData(qi, 0, 0);
    const r = texture(Q);
    return new T.MeshStandardMaterial({map: texture(C, true), normalMap: texture(N), roughnessMap: r, metalnessMap: r, metalness: 1, roughness: 1, envMapIntensity: 1.25});
  }

  // ---------- outils de dessin ----------
  const cadre = (k, x, y, w, h, r) => { k.beginPath(); k.roundRect(x, y, w, h, r); };
  function ecrire(k, t, x, y, p, v, max, police = A) {
    t = net(t); k.font = `400 ${p}px ${police}`; k.textAlign = 'center'; k.textBaseline = 'alphabetic';
    const l = k.measureText(t).width;
    if (max && l > max) { p *= max / l; k.font = `400 ${p}px ${police}`; }
    k.fillStyle = G(v); k.fillText(t, x, y);
    return p;
  }
  function arc(k, t, x, y, r, p, v, bas, max = 2.5) {
    t = net(t).toUpperCase(); k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = G(v);
    const largeurs = p => { k.font = `400 ${p}px ${A}`; return [...t].map(c => k.measureText(c).width + p * .09); };
    let L = largeurs(p), s = L.reduce((a, b) => a + b, 0) / r;
    if (s > max) { L = largeurs(p * max / s); s = max; }
    let a = bas ? Math.PI / 2 + s / 2 : -Math.PI / 2 - s / 2;
    [...t].forEach((c, i) => { const d = L[i] / r, sens = bas ? -1 : 1; a += sens * d / 2; k.save(); k.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); k.rotate(a + sens * Math.PI / 2); k.fillText(c, 0, 0); k.restore(); a += sens * d / 2; });
  }
  function petitBallon(k, x, y, r, v) {
    k.save(); k.translate(x, y); k.beginPath(); k.arc(0, 0, r, 0, 7); k.fillStyle = G(v); k.fill(); k.clip(); k.fillStyle = k.strokeStyle = G(Math.max(60, v - 85)); k.lineWidth = r * .1;
    for (let i = 0; i <= 5; i++) { const a = i * TAU / 5 - Math.PI / 2, [cx, cy, m, d] = i === 5 ? [0, 0, .36, 0] : [Math.cos(a) * r * .95, Math.sin(a) * r * .95, .3, a]; k.beginPath(); for (let q = 0; q < 5; q++) { const b = d + q * TAU / 5 - (i === 5 ? Math.PI / 2 : 0); k.lineTo(cx + Math.cos(b) * r * m, cy + Math.sin(b) * r * m); } k.fill(); if (i < 5) { k.beginPath(); k.moveTo(Math.cos(a) * r * .33, Math.sin(a) * r * .33); k.lineTo(Math.cos(a) * r * .72, Math.sin(a) * r * .72); k.stroke(); } }
    k.restore();
  }
  function etoile(k, x, y, r, v) { k.beginPath(); for (let q = 0; q < 10; q++) { const z = q % 2 ? r * .42 : r, t = q * Math.PI / 5 - Math.PI / 2; k.lineTo(x + Math.cos(t) * z, y + Math.sin(t) * z); } k.closePath(); k.fillStyle = G(v); k.fill(); }
  // fonds gravés à la machine
  const TRAMES = {
    ondes(k, w, h) { for (let y = -10; y < h + 20; y += 20) { k.beginPath(); for (let x = 0; x <= w; x += 8) k.lineTo(x, y + Math.sin(x * .03 + y * .02) * 7); k.stroke(); } },
    biais(k, w, h) { for (let i = -h; i < w + h; i += 15) { k.beginPath(); k.moveTo(i, 0); k.lineTo(i + h * .55, h); k.stroke(); } },
    croix(k, w, h) { for (const s of [-1, 1]) for (let i = -h; i < w + h; i += 30) { k.beginPath(); k.moveTo(i, s > 0 ? 0 : h); k.lineTo(i + h * .7, s > 0 ? h : 0); k.stroke(); } },
    chevrons(k, w, h) { for (let y = -60; y < h + 80; y += 26) { k.beginPath(); for (let x = 0, i = 0; x <= w + 100; x += 100, i++) k.lineTo(x, y + (i % 2 ? 50 : 0)); k.stroke(); } },
    rayons(k, w, h, y0) { for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; k.beginPath(); k.moveTo(w / 2 + Math.cos(a) * 60, y0 + Math.sin(a) * 60); k.lineTo(w / 2 + Math.cos(a) * 1400, y0 + Math.sin(a) * 1400); k.stroke(); } },
    rosace(k, w, h, y0) { for (let i = 0; i < 24; i++) { k.beginPath(); k.ellipse(w / 2, y0, 420, 170, i * Math.PI / 24, 0, 7); k.stroke(); } },
    cercles(k, w, h, y0) { for (let r = 30; r < 1100; r += 18) { k.beginPath(); k.arc(w / 2, y0, r, 0, 7); k.stroke(); } },
    ruches(k, w, h) { for (let i = -1; i < h / 52 + 1; i++) for (let j = -1; j < w / 60 + 1; j++) { const x = j * 60 + (i % 2) * 30, y = i * 52; k.beginPath(); for (let q = 0; q < 6; q++) k.lineTo(x + Math.sin(q * TAU / 6) * 31, y + Math.cos(q * TAU / 6) * 31); k.closePath(); k.stroke(); } }
  };
  const CHOIX = {bronze: ['ondes', 'chevrons', 'croix'], argent: ['biais', 'ruches', 'cercles'], noir: ['ruches', 'rayons', 'biais'], or: ['rayons', 'rosace']};
  function tramer(k, w, h, y0, metal, id) { k.fillStyle = G(104); k.fillRect(0, 0, w, h); k.strokeStyle = G(138); k.lineWidth = 2.2; const c = CHOIX[metal]; TRAMES[c[hasard(id) % c.length]](k, w, h, y0); }

  // ---------- petits dessins en relief, centrés, environ 400 de large ----------
  // P : tracé plein, L : trait
  const P = (k, d, v = 208) => { k.fillStyle = G(v); k.fill(new Path2D(d)); }, L = (k, d, l = 8, v = 120) => { k.strokeStyle = G(v); k.lineWidth = l; k.lineCap = k.lineJoin = 'round'; k.stroke(new Path2D(d)); };
  const rond = (k, x, y, r, v = 208) => { k.beginPath(); k.arc(x, y, r, 0, 7); k.fillStyle = G(v); k.fill(); };
  const carton = (k, incline) => { k.save(); k.rotate(incline); cadre(k, -96, -150, 192, 300, 20); k.fillStyle = G(212); k.fill(); k.strokeStyle = G(150); k.lineWidth = 6; cadre(k, -78, -132, 156, 264, 12); k.stroke(); k.restore(); };
  const DESSINS = {
    soulier(k) { k.scale(1.12, 1.12); P(k, 'M-205-92C-180-118-130-122-96-108C-70-60-10-28 60-14C130 0 196 14 212 52C216 72 206 82 188 84H-190C-214 60-196 10-206-30Z'); L(k, 'M-200 58C-80 66 80 70 206 62', 5); L(k, 'M-74-66l34-30M-48-53l34-26M-22-40l34-22M4-27l34-18M30-14l34-14', 7, 245); L(k, 'M-196-66C-160-84-124-82-100-70M-150 40C-90-10-20 30 60 24', 5, 130); for (const q of [-176, -132, -20, 50, 120, 166]) P(k, `M${q - 13} 84h26l-5 28h-16Z`, 196); },
    gant(k) { P(k, 'M-92 190V40L-150-30C-168-58-134-84-112-62L-78-22V-150C-78-184-30-184-30-150V-60H-22V-176C-22-212 28-212 28-176V-60H36V-158C36-192 84-192 84-158V-50H92V-112C92-144 134-144 134-112V60C134 110 116 130 108 150V190Z'); L(k, 'M-92 140H108M-92 168H108', 6); L(k, 'M-54-140V-40M3-166V-40M60-148V-36M113-104V-20', 5, 150); L(k, 'M-60 40C-20 70 50 70 96 36', 8, 130); },
    ballon(k) { petitBallon(k, 0, 0, 178, 214); },
    coupe(k) { k.translate(0, 14); P(k, 'M-92-168H92C92-60 58-8 22 14L18 70 62 96V128H-62V96L-18 70-22 14C-58-8-92-60-92-168Z'); L(k, 'M88-140C160-150 150-46 58-34M-88-140C-160-150-150-46-58-34', 20, 206); L(k, 'M-88-140H88', 5); petitBallon(k, 0, -78, 40, 240); },
    etoile(k) { etoile(k, 0, 10, 190, 212); L(k, 'M0-120V110M-120-30L70 110M120-30L-70 110', 4, 160); },
    couronne(k) { P(k, 'M-170-90L-90 20 0-140 90 20 170-90 140 120H-140Z'); P(k, 'M-140 136H140V168H-140Z', 196); for (const [x, y] of [[-170, -104], [0, -156], [170, -104]]) rond(k, x, y, 20, 225); L(k, 'M-120 90H120', 6); },
    sifflet(k) { P(k, 'M-190-70H60C130-70 176-24 176 40C176 108 126 154 62 154C-4 154-46 110-50 48L-190 10Z'); rond(k, 62, 42, 56, 120); rond(k, 62, 42, 30, 220); P(k, 'M-70-70V-34H-20V-70Z', 110); L(k, 'M150-60L186-120', 14, 200); rond(k, 188, -128, 20, 200); },
    cartonj(k) { carton(k, .14); }, cartonr(k) { carton(k, -.3); carton(k, .12); },
    brassard(k) { P(k, 'M-160-80C-60-120 60-120 160-80V90C60 130-60 130-160 90Z'); L(k, 'M-156-56C-60-94 60-94 156-56M-156 66C-60 104 60 104 156 66', 8); ecrire(k, 'C', 0, 58, 150, 245); k.strokeStyle = G(120); k.lineWidth = 4; k.strokeText('C', 0, 58); },
    but(k) { L(k, 'M-200 110V-110H200V110', 22, 214); let d = ''; for (let i = -160; i <= 160; i += 40) d += `M${i}-96V${88}`; for (let y = -64; y <= 90; y += 38) d += `M-186 ${y}H186`; L(k, d, 5, 180); L(k, 'M-230 118H230', 10, 190); petitBallon(k, 90, 74, 42, 240); },
    corner(k) { L(k, 'M-60 170V-170', 18, 214); P(k, 'M-50-170L130-116-50-56Z', 220); L(k, 'M-60 170H170M-60 170L-170 110', 10, 190); L(k, 'M20 170A90 90 0 0 0-130 132', 7, 180); petitBallon(k, 90, 130, 38, 240); },
    chrono(k) { rond(k, 0, 24, 150, 206); rond(k, 0, 24, 122, 112); P(k, 'M-26-170H26V-122H-26Z'); L(k, 'M112-100L140-128', 22, 206); let d = ''; for (let i = 0; i < 12; i++) d += `M${Math.sin(i * .5236) * 108} ${24 - Math.cos(i * .5236) * 108}L${Math.sin(i * .5236) * 90} ${24 - Math.cos(i * .5236) * 90}`; L(k, d, 7, 215); L(k, 'M0 24V-56M0 24L52 54', 13, 225); rond(k, 0, 24, 14, 240); },
    panneau(k) { cadre(k, -180, -110, 360, 190, 26); k.fillStyle = G(206); k.fill(); cadre(k, -160, -92, 154, 154, 12); k.fillStyle = G(110); k.fill(); cadre(k, 6, -92, 154, 154, 12); k.fill(); ecrire(k, '9', -84, 42, 140, 225); ecrire(k, '20', 84, 42, 140, 225); L(k, 'M-120 80V160M120 80V160', 20, 206); },
    echarpe(k) { P(k, 'M-200-90C-80-30 80-30 200-90V0C80 60-80 60-200 0Z'); for (const x of [-150, -76, 0, 76, 150]) L(k, `M${x} ${-66 + 34 * (1 - (x / 150) ** 2)}V${22 + 34 * (1 - (x / 150) ** 2) - 6}`, 26, 150); L(k, 'M-196 4V60M-176 12V68M-156 18V74M196 4V60M176 12V68M156 18V74', 8, 200); },
    tactique(k) { cadre(k, -190, -140, 380, 280, 16); k.fillStyle = G(202); k.fill(); cadre(k, -172, -122, 344, 244, 8); k.fillStyle = G(112); k.fill(); L(k, 'M0-122V122M-172-50H-120V50H-172M172-50H120V50H172', 5, 165); k.beginPath(); k.arc(0, 0, 44, 0, 7); k.stroke(); for (const [x, y] of [[-150, 0], [-96, -84], [-104, -28], [-104, 28], [-96, 84], [-30, -60], [-40, 0], [-30, 60], [60, -84], [84, 0], [60, 84]]) rond(k, x, y, 13, 235); L(k, 'M84 0C110-20 124-30 140-24', 6, 235); },
    penalty(k) { L(k, 'M-200 60V-140H200V60', 14, 200); L(k, 'M-230 66H230', 8, 180); k.save(); k.scale(1, .36); rond(k, 0, 400, 60, 170); k.restore(); petitBallon(k, 0, 104, 52, 240); L(k, 'M0 34C40-20 100-60 150-96', 8, 225); P(k, 'M176-116L128-104 154-70Z', 225); },
    maillot(k) { P(k, 'M-70-160C-40-130 40-130 70-160L190-100 150-10 104-34V170H-104V-34L-150-10-190-100Z'); L(k, 'M-60-150C-36-116 36-116 60-150', 7); ecrire(k, '10', 0, 100, 170, 245); k.strokeStyle = G(120); k.lineWidth = 4; k.strokeText('10', 0, 100); },
    protege(k) { for (const s of [-1, 1]) { k.save(); k.translate(s * 90, 0); k.scale(s, 1); P(k, 'M-60-160C-20-190 40-190 66-150C76-40 60 90 26 170C6 190-24 190-40 168C-66 80-76-60-60-160Z'); L(k, 'M-34-130C-46-30-34 80-14 150M34-130C40-30 28 80 10 146', 7, 130); k.restore(); } },
    tambour(k) { P(k, 'M-160-70V80C-120 140 120 140 160 80V-70Z'); k.save(); k.scale(1, .34); rond(k, 0, -206, 160, 232); k.restore(); L(k, 'M-160-40L-110 104-60 0 0 122 60 0 110 104 160-40', 7, 125); L(k, 'M-130-180L10-80M150-190L60-86', 14, 225); rond(k, 14, -78, 20, 235); rond(k, 56, -80, 20, 235); },
    video(k) { cadre(k, -190, -130, 380, 230, 20); k.fillStyle = G(206); k.fill(); cadre(k, -168, -108, 336, 186, 8); k.fillStyle = G(108); k.fill(); P(k, 'M-44-64L64-14-44 36Z', 228); P(k, 'M-40 100H40L60 150H-60Z'); },
    piece(k) { rond(k, 0, 0, 160, 206); k.strokeStyle = G(120); k.lineWidth = 6; k.beginPath(); k.arc(0, 0, 134, 0, 7); k.stroke(); petitBallon(k, 0, 0, 92, 236); L(k, 'M-210-110C-190-160-160-186-120-200M210 110C190 160 160 186 120 200', 12, 200); },
    gourde(k) { P(k, 'M-70-90H70C92-60 84-30 72-10C84 30 92 60 80 160C70 184-70 184-80 160C-92 60-84 30-72-10C-84-30-92-60-70-90Z'); P(k, 'M-50-130H50V-100H-50Z', 196); P(k, 'M-22-186H22V-138H-22Z', 220); L(k, 'M-70 20H70M-74 54H74M-76 88H76', 7, 135); },
    billetterie(k) { k.rotate(-.2); P(k, 'M-190-90H190V-26A26 26 0 0 0 190 26V90H-190V26A26 26 0 0 0-190-26Z'); k.setLineDash([12, 14]); L(k, 'M80-80V80', 6); k.setLineDash([]); petitBallon(k, -80, 0, 56, 240); L(k, 'M112-40V40M130-40V40M150-40V40', 9, 130); },
    plot(k) { P(k, 'M-34-150H34L110 110H-110Z'); P(k, 'M-160 110H160V150H-160Z', 196); L(k, 'M-56-70H56M-82 20H82', 26, 140); },
    // stades
    anneau(k) { k.save(); k.scale(1, .52); for (const [r, v] of [[210, 206], [176, 150], [150, 206], [118, 108]]) rond(k, 0, 0, r, v); k.restore(); P(k, 'M-74-26H74L96 30H-96Z', 200); L(k, 'M0-26V30M-84 2H84', 4, 130); P(k, 'M-210 6C-200 130 200 130 210 6V54C190 160-190 160-210 54Z', 196); let d = ''; for (let i = -9; i <= 9; i++) d += `M${i * 21} ${100 - Math.abs(i) ** 2 * .7}V${128 - Math.abs(i) ** 2 * .9}`; L(k, d, 6, 130); },
    arche(k) { L(k, 'M-200 60C-150-200 150-200 200 60', 16, 220); L(k, 'M-120-60L-90 40M-60-108L-46 34M0-126V32M60-108L46 34M120-60L90 40', 4, 180); P(k, 'M-220 60C-120 20 120 20 220 60V130H-220Z', 200); L(k, 'M-200 84H200M-170 84V126M-120 84V126M-70 84V126M-20 84V126M30 84V126M80 84V126M130 84V126M180 84V126', 6, 125); },
    tours(k) { P(k, 'M-210-120H-160V130H-210ZM160-120H210V130H160ZM-90-140H-50V60H-90ZM50-140H90V60H50Z', 214); P(k, 'M-220-60H220V-24H-220Z', 200); P(k, 'M-160 0H160V130H-160Z', 190); let d = ''; for (let y = 26; y < 130; y += 26) d += `M-150 ${y}H150`; for (let y = -104; y < 130; y += 26) d += `M-204 ${y}H-166M166 ${y}H204`; L(k, d, 6, 125); },
    tribune(k) { P(k, 'M-210-40L0-130 210-40V-10H-210Z', 212); P(k, 'M-190 0H190V130H-190Z', 192); L(k, 'M-160-36H160M-90-66H90', 5, 150); for (let y = 24; y < 80; y += 26) for (let x = -166; x <= 166; x += 22) rond(k, x, y + (y > 30 ? 4 : 0), 7, 235); P(k, 'M-30 84H30V130H-30Z', 108); L(k, 'M-210-40V130M210-40V130', 12, 205); L(k, 'M0-130V-176', 7, 205); P(k, 'M4-178L56-162 4-146Z', 215); }
  };

  // ---------- faces gravées ----------
  function plaque(o) {
    return (k, w, h) => {
      const y0 = h * .36, max = w - 190;
      k.save(); cadre(k, 40, 40, w - 80, h - 80, 34); k.clip(); tramer(k, w, h, y0 - 5, o.metal, o.id);
      if (o.rarete === 'legende') { k.strokeStyle = G(150); k.lineWidth = 5; for (const r of [200, 236]) { k.beginPath(); k.arc(w / 2, y0, r, 0, 7); k.stroke(); } }
      k.restore(); bordure(k, w, h);
      const p = o.numero > 9 ? 400 : 430;
      ecrire(k, o.numero, w / 2, y0 + 150, p, 212, 560); k.strokeStyle = G(120); k.lineWidth = 5; k.strokeText(o.numero, w / 2, y0 + 150);
      cadre(k, 78, h * .572, w - 156, 152, 14); k.fillStyle = G(150); k.fill(); k.strokeStyle = G(195); k.lineWidth = 4; k.stroke();
      k.save(); k.translate(w / 2, h * .575 + 112); k.rotate(-.045); k.font = `400 190px ${PLUME}`;
      const s = net(o.signature), e = Math.min(1, (w - 200) / k.measureText(s).width); k.scale(e, e); k.textAlign = 'center'; k.fillStyle = k.strokeStyle = G(28); k.lineWidth = 2.5; k.fillText(s, 0, 0); k.strokeText(s, 0, 0); k.restore();
      cadre(k, 78, h * .722, w - 156, h * .228, 14); k.fillStyle = G(112); k.fill();
      ecrire(k, o.nom.toUpperCase(), w / 2, h * .822, 104, 214, max); ecrire(k, o.sous, w / 2, h * .822 + 54, 44, 215, max);
      if (o.ballons) for (let i = 0; i < o.ballons; i++) petitBallon(k, w / 2 + (i - (o.ballons - 1) / 2) * 62, h * .822 + 98, 25, 216); else ecrire(k, o.detail, w / 2, h * .822 + 112, 40, 215, max);
    };
  }
  function bordure(k, w, h) {
    k.strokeStyle = G(205); k.lineWidth = 13; cadre(k, 40, 40, w - 80, h - 80, 34); k.stroke(); k.strokeStyle = G(172); k.lineWidth = 4; cadre(k, 60, 60, w - 120, h - 120, 22); k.stroke();
    for (const [x, y] of [[88, 88], [w - 88, 88], [88, h - 88], [w - 88, h - 88]]) { rond(k, x, y, 13, 215); k.save(); k.translate(x, y); k.rotate(.7); k.fillStyle = G(120); k.fillRect(-10, -2, 20, 4); k.restore(); }
  }
  // un billet : titre en haut, score au milieu, date sur la souche
  function billet(o) {
    return (k, w, h) => {
      const max = w - 170, y1 = h * .74;
      tramer(k, w, h, h * .3, o.metal, o.id);
      k.strokeStyle = G(190); k.lineWidth = 8; cadre(k, 36, 36, w - 72, y1 - 66, 18); k.stroke(); cadre(k, 36, y1 + 30, w - 72, h - y1 - 66, 18); k.stroke();
      k.fillStyle = G(150); for (let x = 70; x < w - 60; x += 34) k.fillRect(x, y1 - 4, 18, 8);
      k.save(); k.translate(w / 2, h * .175); k.scale(.62, .62); DESSINS[o.icone](k); k.restore();
      cadre(k, 62, h * .305, w - 124, y1 - h * .305 - 56, 12); k.fillStyle = G(112); k.fill();
      ecrire(k, o.titre.toUpperCase(), w / 2, h * .378, 84, 218, max);
      k.fillStyle = G(200); k.fillRect(w / 2 - 60, h * .397, 120, 6);
      ecrire(k, o.a.toUpperCase(), w / 2, h * .46, 54, 212, max); const p = ecrire(k, o.score, w / 2, h * .608, 176, 220, max); k.strokeStyle = G(120); k.lineWidth = p * .02; k.strokeText(net(o.score), w / 2, h * .608);
      if (o.b) ecrire(k, o.b.toUpperCase(), w / 2, h * .672, 54, 212, max);
      cadre(k, 62, y1 + 56, w - 124, h - y1 - 118, 10); k.fillStyle = G(112); k.fill();
      ecrire(k, o.date, w / 2, y1 + 122, 62, 218, max); ecrire(k, o.detail, w / 2, y1 + 178, 42, 215, max);
    };
  }
  function medaille(o) {
    return (k, w, h) => {
      const x = w / 2, y = h / 2;
      if (o.metal === 'noir') { k.fillStyle = G(108); k.fillRect(0, 0, w, h); }
      k.strokeStyle = G(215); k.lineWidth = 26; k.beginPath(); k.arc(x, y, w / 2 - 22, 0, 7); k.stroke();
      for (let i = 0; i < 120; i++) { const a = i / 120 * TAU; rond(k, x + Math.cos(a) * (w / 2 - 46), y + Math.sin(a) * (w / 2 - 46), 5, 196); }
      k.save(); k.beginPath(); k.arc(x, y, w * .34, 0, 7); k.clip(); tramer(k, w, h, y, o.metal, o.id); k.restore();
      k.strokeStyle = G(180); k.lineWidth = 5; k.beginPath(); k.arc(x, y, w * .345, 0, 7); k.stroke();
      arc(k, o.haut, x, y, w * .392, 66, 212); arc(k, o.bas, x, y, w * .392, 52, 212, true, 2.7);
      k.save(); k.translate(x, y); k.scale(1.3, 1.3); DESSINS[o.icone](k); k.restore();
    };
  }

  // ---------- formes ----------
  let commun = null;
  const uni = (metal, r = .24) => new T.MeshStandardMaterial({color: METAL[metal === 'noir' ? 'noir' : metal][0], metalness: 1, roughness: r, side: T.DoubleSide});
  function marbre() {
    const c = toile(512, 256), k = c.getContext('2d'), alea = (a, b) => a + Math.random() * (b - a);
    k.fillStyle = '#101014'; k.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 46; i++) { k.strokeStyle = `rgba(210,205,195,${Math.random() * .22})`; k.lineWidth = Math.random() * 2.2; let x = Math.random() * 512, y = Math.random() * 256; k.beginPath(); k.moveTo(x, y); for (let q = 0; q < 7; q++) k.lineTo(x += alea(-60, 60), y += alea(-40, 40)); k.stroke(); }
    return new T.MeshStandardMaterial({map: texture(c, true), roughness: .16, metalness: .1});
  }
  const tour = (points, matiere, lisse) => { let p = points.map(a => new T.Vector2(...a)); if (lisse) p = new T.SplineCurve(p).getSpacedPoints(lisse); return new T.Mesh(new T.LatheGeometry(p, 96), matiere); };
  function contour(w, h, r, encoche) {
    const s = new T.Shape(), x = w / 2, y = h / 2;
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r);
    if (encoche) { s.lineTo(x, encoche - .13); s.absarc(x, encoche, .13, -Math.PI / 2, Math.PI / 2, true); }
    s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r);
    if (encoche) { s.lineTo(-x, encoche + .13); s.absarc(-x, encoche, .13, Math.PI / 2, -Math.PI / 2, true); }
    s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    return s;
  }
  function plat(g, forme, w, h, matiere, tranche) {
    const b = new T.Mesh(new T.ExtrudeGeometry(forme, {depth: .12, bevelThickness: .05, bevelSize: .05, bevelSegments: 5, curveSegments: 20}), tranche); b.position.z = -.17; g.add(b);
    const f = new T.ShapeGeometry(forme, 20), p = f.attributes.position, u = f.attributes.uv;
    for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
    const m = new T.Mesh(f, matiere); m.position.z = .004; g.add(m);
  }
  function socle(g, o, e) {
    const or = uni(o.metal === 'argent' ? 'argent' : 'or', .2);
    commun ??= marbre();
    g.add(tour([[0, -1.70], [1.02, -1.70], [1.0, -1.62], [.92, -.98], [.86, -.92], [0, -.92]], commun), tour([[0, -1.82], [1.10, -1.82], [1.10, -1.76], [1.08, -1.70], [.98, -1.70]], or));
    const pl = new T.Mesh(new T.CylinderGeometry(.975, 1.012, .42, 64, 1, true, -.66, 1.32), graver(960, 300, (k, w, h) => { k.fillStyle = G(118); k.fillRect(0, 0, w, h); k.strokeStyle = G(205); k.lineWidth = 9; cadre(k, 16, 16, w - 32, h - 32, 16); k.stroke(); ecrire(k, o.plaque[0].toUpperCase(), w / 2, 150, 118, 30, w - 100); ecrire(k, o.plaque[1].toUpperCase(), w / 2, 236, 66, 30, w - 100); }, o.metal === 'argent' ? 'argent' : 'or', e, 6));
    pl.position.y = -1.33; g.add(pl);
    return or;
  }
  let facettes = null;
  function ballonOr(e) {
    if (!facettes) {
      const v = [], o = 1.618; for (const a of [-1, 1]) for (const b of [-o, o]) v.push([0, a, b], [a, b, 0], [b, 0, a]);
      const n5 = v.map(p => new T.Vector3(...p).normalize()), n6 = [], pres = (a, b) => n5[a].distanceTo(n5[b]) < 1.2;
      for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) if (pres(a, b) && pres(b, c) && pres(a, c)) n6.push(new T.Vector3().add(n5[a]).add(n5[b]).add(n5[c]).normalize());
      facettes = [...n5.map(q => [q, 1 / .9393]), ...n6.map(q => [q, 1 / .9149])];
    }
    // la même sphère sert à tous les ballons d'or d'une même taille
    return graver(1024, 512, k => {
      const w = Math.round(1024 * e), h = Math.round(512 * e), im = k.createImageData(w, h);
      for (let y = 0; y < h; y++) { const t = (y + .5) / h * Math.PI, sy = Math.cos(t), s = Math.sin(t); for (let x = 0; x < w; x++) { const f = (x + .5) / w * TAU, X = -Math.cos(f) * s, Z = Math.sin(f) * s; let a = -9, b = -9, ia = 0; for (let i = 0; i < 32; i++) { const n = facettes[i][0], d = (X * n.x + sy * n.y + Z * n.z) * facettes[i][1]; if (d > a) { b = a; a = d; ia = i; } else if (d > b) b = d; } const g = 60 + (ia < 12 ? 118 : 140) * Math.sqrt(borne((a - b) / .028)); im.data.set([g, g, g, 255], 4 * (y * w + x)); } }
      k.putImageData(im, 0, 0);
    }, 'or', e, 9);
  }
  const spheres = {};
  const COUPES = {
    mondial: {bande: [.06, .36], corps: [[0, -.92], [.62, -.92], [.58, -.84], [.24, -.62], [.17, -.36], [.24, -.12], [.62, .12], [.86, .52], [.88, .94], [.92, 1.02]], anses: [[[.84, .82], [1.22, .86], [1.24, .40], [.92, .14], [.56, .06]]], ballon: [1.06, .66], dessin: 'godrons'},
    champions: {bande: [.27, .60], corps: [[0, -.92], [.54, -.92], [.50, -.84], [.24, -.68], [.24, -.54], [.52, -.18], [.74, .34], [.72, .82], [.52, 1.16], [.50, 1.34], [.66, 1.62], [.70, 1.66]], anses: [], dessin: 'etoiles'},
    euro: {bande: [.12, .40], corps: [[0, -.92], [.50, -.92], [.46, -.82], [.15, -.60], [.14, -.24], [.30, .02], [.48, .42], [.56, .92], [.66, 1.40], [.70, 1.46]], anses: [], dessin: 'torsade'},
    afrique: {bande: [.05, .33], corps: [[0, -.92], [.66, -.92], [.62, -.82], [.26, -.62], [.22, -.32], [.44, -.10], [.86, .22], [1.0, .66], [.98, .86]], anses: [[[.98, .70], [1.30, .92], [1.36, .52], [1.10, .22], [.84, .18]]], ballon: [1.0, .52], dessin: 'chevrons'},
    amerique: {bande: [.07, .33], corps: [[0, -.92], [.78, -.92], [.76, -.72], [.52, -.68], [.50, -.42], [.26, -.34], [.24, -.10], [.60, .20], [.80, .62], [.80, 1.0], [.88, 1.08]], anses: [[[.78, .92], [1.14, 1.02], [1.16, .56], [.72, .42]]], dessin: 'godrons'}
  };
  function coupe(g, o, e) {
    const c = COUPES[o.modele], or = socle(g, o, e);
    const m = graver(2048, 700, (k, w, h) => {
      k.fillStyle = G(150); k.fillRect(0, 0, w, h); k.strokeStyle = G(112); k.lineWidth = 7;
      const [haut, bas] = c.bande.map(v => v * h);
      if (c.dessin === 'godrons') for (let x = 0; x < w; x += 64) { k.beginPath(); k.moveTo(x, h); k.lineTo(x, bas); k.arc(x + 32, bas, 32, Math.PI, 0); k.stroke(); }
      if (c.dessin === 'torsade') for (let x = -h; x < w + h; x += 64) { k.beginPath(); k.moveTo(x, h); k.lineTo(x + 260, bas); k.stroke(); }
      if (c.dessin === 'chevrons') for (let y = bas; y < h; y += 34) { k.beginPath(); for (let x = 0, i = 0; x <= w; x += 32, i++) k.lineTo(x, y + (i % 2 ? 26 : 0)); k.stroke(); }
      if (c.dessin === 'etoiles') { for (let i = 0; i < 16; i++) etoile(k, i * 128 + 64, bas + 34, 34, 215); for (let x = 0; x < w; x += 64) { k.beginPath(); k.moveTo(x, h); k.lineTo(x, bas + 92); k.stroke(); } }
      k.fillStyle = G(205); k.fillRect(0, bas - 26, w, 9); k.fillRect(0, haut, w, 9);
      // l'année fait le tour : devant et derrière
      for (const x of [w / 2, w]) for (const d of x === w ? [0, -w] : [0]) { const p = Math.min(170, (bas - haut) * .72), y = (haut + bas - 17) / 2 + p * .43; ecrire(k, o.annee, x + d, y, p, 225); k.strokeStyle = G(95); k.lineWidth = 5; k.strokeText(o.annee, x + d, y); }
    }, o.metal, e, 7);
    for (const n of ['map', 'normalMap', 'roughnessMap']) { m[n].wrapS = T.RepeatWrapping; m[n].offset.x = .5; }
    m.side = T.DoubleSide; g.add(tour(c.corps, m, 70));
    for (const a of c.anses) for (const s of [-1, 1]) g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(a.map(([x, y]) => new T.Vector3(x * s, y, 0))), 40, .055, 12), or));
    if (c.ballon) { const b = new T.Mesh(new T.SphereGeometry(c.ballon[1], 64, 48), sphere(e)); b.position.y = c.ballon[0]; g.add(b); }
  }
  const sphere = e => { const m = spheres[e] ??= ballonOr(e); m.userData.garde = true; return m; };
  function former(o, e) {
    const g = new T.Group(), tranche = uni(o.metal);
    if (o.forme === 'plaque') plat(g, contour(2.5, 3.5, .16), 2.5, 3.5, graver(800, 1120, plaque(o), o.metal, e), tranche);
    if (o.forme === 'billet') plat(g, contour(2.35, 3.5, .06, 3.5 / 2 - 3.5 * .74), 2.35, 3.5, graver(752, 1120, billet(o), o.metal, e), tranche);
    if (o.forme === 'medaille') {
      const b = tour([[0, -.12], [1.62, -.12], [1.68, -.07], [1.68, .05], [1.62, .10], [0, .10]], tranche), dents = new T.InstancedMesh(new T.BoxGeometry(.03, .02, .10), tranche, 150), d = new T.Object3D();
      b.rotation.x = Math.PI / 2;
      for (let i = 0; i < 150; i++) { const a = i / 150 * TAU; d.position.set(Math.cos(a) * 1.685, Math.sin(a) * 1.685, -.01); d.rotation.z = a; d.updateMatrix(); dents.setMatrixAt(i, d.matrix); }
      const f = new T.Mesh(new T.CircleGeometry(1.625, 128), graver(1024, 1024, medaille(o), o.metal, e)); f.position.z = .104;
      g.add(b, dents, f); g.scale.setScalar(.8);
    }
    if (o.forme === 'ballon') { const or = socle(g, o, e), s = new T.Mesh(new T.SphereGeometry(1.02, 96, 64), sphere(e)); s.position.y = .72; g.add(tour([[0, -.92], [.78, -.92], [.74, -.86], [.34, -.76], [.26, -.62], [.30, -.44], [.46, -.34], [.50, -.26], [0, -.30]], or), s); g.position.y = .1; }
    if (o.forme === 'coupe') { coupe(g, o, e); g.position.y = .1; }
    return g;
  }
  const liberer = g => g.traverse(m => { if (!m.isMesh) return; m.geometry.dispose(); const x = m.material; if (x === commun || x.userData.garde) return; for (const n of ['map', 'normalMap', 'roughnessMap']) x[n]?.dispose(); x.dispose(); });

  // ---------- un seul moteur, partagé entre les vignettes et la vue en grand ----------
  let R = null, S, cam, axe, fondVue, enVue = null;
  function eclairer() {
    const st = new T.Scene(); st.background = new T.Color(.13, .13, .14);
    for (const [x, y, z, w, h, i] of [[-4, 3.5, 4, 1.4, 6, 9], [-1.6, 4, 5, .5, 6, 5], [4.5, 1, 3.5, 1.6, 5, 4.6], [0, 6, 1, 7, 2.4, 6], [0, -5, 3, 7, 1.4, 1.2], [3.2, -2, 5, .4, 5, 3], [0, 0, -6, 5, 5, .85]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(i, i, i), side: T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); }
    S.environment = new T.PMREMGenerator(R).fromScene(st, .012).texture;
  }
  function preparer() {
    if (R) return true;
    try { R = new T.WebGLRenderer({antialias: true, alpha: true}); } catch { return false; }
    R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
    S = new T.Scene(); cam = new T.PerspectiveCamera(28, 1, .1, 50); axe = new T.Group(); S.add(axe);
    const l = new T.DirectionalLight('#fff', 1.3); l.position.set(-2, 3, 5); S.add(l);
    eclairer();
    R.domElement.addEventListener('webglcontextrestored', eclairer);
    return true;
  }
  function cadrer(w, h, marge) { R.setSize(w, h, false); cam.aspect = w / h; cam.position.set(0, .12, Math.max(3.72 * marge, 2.7 * marge / cam.aspect) / 2 / Math.tan(.2443)); cam.lookAt(0, -.04, 0); cam.updateProjectionMatrix(); }
  const pret = Promise.all([document.fonts.load('80px Anton'), document.fonts.load("80px 'Mrs Saint Delafield'")]).catch(() => {});

  // ---------- vignettes ----------
  const images = new Map(), file = [];
  let occupe = false;
  const veille = new IntersectionObserver(v => { for (const e of v) { const z = e.target; if (e.isIntersecting) { if (!file.includes(z)) file.push(z); } else { const i = file.indexOf(z); if (i >= 0) file.splice(i, 1); } } tourner(); }, {rootMargin: '200px'});
  async function dessinerVignette(o) {
    if (images.has(o.id)) return images.get(o.id);
    await pret;
    const g = former(o, .5);
    R.setPixelRatio(1); cadrer(330, 462, 1.09); axe.add(g); axe.rotation.set(.05, -.24, 0); S.background = null;
    R.render(S, cam);
    const c = toile(330, 462); c.getContext('2d').drawImage(R.domElement, 0, 0);
    axe.remove(g); liberer(g);
    let url = c.toDataURL('image/webp', .88);
    if (!url.startsWith('data:image/webp')) url = c.toDataURL();  // Safari : png
    images.set(o.id, url);
    if (images.size > 240) images.delete(images.keys().next().value);  // garde la mémoire du téléphone légère
    return url;
  }
  async function tourner() {
    if (occupe || enVue) return;
    occupe = true;
    while (file.length && !enVue) {
      const z = file.shift(); veille.unobserve(z);
      if (z.isConnected && !z.firstElementChild?.matches('img')) try { z.innerHTML = `<img src="${await dessinerVignette(OBJETS[z.dataset.objet])}" alt="">`; } catch (e) { console.error(e); }
      await new Promise(r => setTimeout(r, 12));
    }
    occupe = false;
    if (file.length && !enVue) tourner();
  }

  window.metal = {
    pret, former, liberer,
    vignette: o => `<span class="vignette" data-objet="${o.rang}">${images.has(o.id) ? `<img src="${images.get(o.id)}" alt="">` : ''}</span>`,
    poser(zone) { if (!preparer()) { for (const z of zone.querySelectorAll('.vignette:empty')) z.textContent = OBJETS[z.dataset.objet].nom; return; } for (const z of zone.querySelectorAll('.vignette:empty')) veille.observe(z); },
    // affiche un objet en grand ; renvoie {changer, arreter}
    async vivre(zone, o) {
      if (!preparer()) { zone.textContent = o.nom; return {changer: async n => { zone.textContent = n.nom; }, arreter() {}}; }
      await pret;
      const vue = enVue = {}, calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
      while (occupe) await new Promise(r => setTimeout(r, 8));  // laisse finir la vignette en cours
      let g = null, ax = -.3, ay = 0, vx = 0, prise = null, libre = -9e9, dernier = 0, debut = 0;
      const poser = n => { if (g) { axe.remove(g); liberer(g); } g = former(n, 1); axe.add(g); zone.style.setProperty('--halo', FOND[n.metal]); ax = -.3; ay = 0; vx = 0; libre = -9e9; debut = performance.now(); };
      poser(o); zone.append(R.domElement);
      const taille = () => { if (enVue !== vue || !zone.clientWidth) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); cadrer(zone.clientWidth, zone.clientHeight, 1.12); };
      taille(); const oeil = new ResizeObserver(taille); oeil.observe(zone);
      const fin = new AbortController(), ecoute = (n, f) => zone.addEventListener(n, f, {signal: fin.signal});
      ecoute('pointerdown', e => { prise = [e.clientX, e.clientY]; vx = 0; });
      ecoute('pointermove', e => { if (!prise) return; const d = (e.clientX - prise[0]) * .009; if (Math.abs(d) > .02) zone.setPointerCapture(e.pointerId); ax += d; vx = d * 60; ay = borne(ay + (e.clientY - prise[1]) * .005, -.6, .6); prise = [e.clientX, e.clientY]; });
      for (const n of ['pointerup', 'pointercancel']) ecoute(n, () => { prise = null; libre = performance.now(); });
      const pas = n => {
        if (enVue !== vue) return;
        requestAnimationFrame(pas);
        const dt = Math.min(.05, (n - dernier) / 1000 || 0); dernier = n;
        if (!prise) { ax += vx * dt; vx *= Math.exp(-dt * 2.6); if (n - libre > 900) { const t = (n - debut) / 1000, c = Math.round(ax / TAU) * TAU + (calme ? -.25 : -Math.cos(t * .9) * .42); ax += (c - ax) * (1 - Math.exp(-dt * 2)); ay += ((calme ? 0 : Math.sin(t * .7) * .12) - ay) * (1 - Math.exp(-dt * 2)); } }
        axe.rotation.set(ay, ax, 0); R.render(S, cam);
      };
      requestAnimationFrame(pas);
      return {changer: async n => poser(n), arreter() { if (enVue !== vue) return; enVue = null; oeil.disconnect(); fin.abort(); R.domElement.remove(); if (g) { axe.remove(g); liberer(g); } setTimeout(tourner, 60); }};
    }
  };
}
