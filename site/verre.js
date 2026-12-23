'use strict';
// Verre liquide : le fond est réfracté par les bords bombés, et le reflet suit la lumière.
// La réfraction demande Chrome ou Edge ; ailleurs (iPhone compris) le verre reste flou, avec le même reflet.
{
  const SVG = 'http://www.w3.org/2000/svg';
  let refracte = !garde.lire('verre-simple', false) && /Chrome\//.test(navigator.userAgent) && CSS.supports('backdrop-filter', 'url(#a)');
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const verres = new Set();
  const noeud = (nom, attributs, ...enfants) => {
    const n = document.createElementNS(SVG, nom);
    for (const [cle, valeur] of Object.entries(attributs)) n.setAttribute(cle, valeur);
    n.append(...enfants);
    return n;
  };
  let atelier;

  // Carte de déplacement : rouge = décalage horizontal, vert = vertical, gris = aucun.
  function carte(l, h, rayon) {
    const toile = document.createElement('canvas');
    toile.width = l;
    toile.height = h;
    const crayon = toile.getContext('2d'), image = crayon.createImageData(l, h), bord = Math.min(18, h / 2);
    for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) {
      const px = x + .5 - l / 2, py = y + .5 - h / 2;
      const qx = Math.abs(px) - l / 2 + rayon, qy = Math.abs(py) - h / 2 + rayon;
      const dehors = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const profondeur = rayon - dehors - Math.min(Math.max(qx, qy), 0);
      const nx = dehors ? Math.max(qx, 0) / dehors * Math.sign(px) : qx > qy ? Math.sign(px) : 0;
      const ny = dehors ? Math.max(qy, 0) / dehors * Math.sign(py) : qx > qy ? 0 : Math.sign(py);
      const t = Math.min(Math.max(1 - profondeur / bord, 0), 1);
      const force = 1 - Math.sqrt(1 - t * t);           // profil d'un bord arrondi en quart de cercle
      image.data.set([128 - 127 * nx * force, 128 - 127 * ny * force, 128, 255], (y * l + x) * 4);
    }
    crayon.putImageData(image, 0, 0);
    return toile.toDataURL();
  }
  function filtre(l, h, rayon) {
    const id = `verre-${l}-${h}-${rayon}`;
    if (document.getElementById(id)) return id;
    atelier ??= document.body.appendChild(noeud('svg', {width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute'}));
    const canal = (nom, echelle, rang) => [
      noeud('feDisplacementMap', {in: 'SourceGraphic', in2: 'carte', scale: echelle, xChannelSelector: 'R', yChannelSelector: 'G', result: `d${nom}`}),
      noeud('feColorMatrix', {in: `d${nom}`, values: [0, 1, 2].map(i => `${i === rang ? [0, 1, 2].map(j => +(j === rang)).join(' ') : '0 0 0'} 0 0`).join(' ') + ' 0 0 0 1 0', result: nom})];
    // le rouge, le vert et le bleu ne dévient pas tout à fait pareil : léger prisme sur les bords
    atelier.append(noeud('filter', {id, x: 0, y: 0, width: l, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB'},
      noeud('feImage', {href: carte(l, h, rayon), x: 0, y: 0, width: l, height: h, preserveAspectRatio: 'none', result: 'carte'}),
      ...canal('r', 58, 0), ...canal('v', 52, 1), ...canal('b', 46, 2),
      noeud('feBlend', {in: 'r', in2: 'v', mode: 'screen', result: 'rv'}), noeud('feBlend', {in: 'rv', in2: 'b', mode: 'screen'})));
    return id;
  }
  const mesure = new ResizeObserver(entrees => {
    for (const {target} of entrees) {
      if (!target.isConnected) { mesure.unobserve(target); verres.delete(target); continue; }
      const l = target.offsetWidth, h = target.offsetHeight;
      if (l && h && refracte) target.style.backdropFilter = `blur(5px) url(#${filtre(l, h, Math.round(Math.min(h, l) / 2))}) saturate(1.5)`;
    }
  });
  window.verre = element => {
    element.classList.add('verre');
    verres.add(element);
    mesure.observe(element);
    eclairer();
    return element;
  };

  // Si l'appareil peine pendant un défilement (moins de 50 images par seconde), on garde le verre mais sans la réfraction.
  if (refracte) {
    let mesures = [], avant = 0, fin = 0, enCours = false;
    const image = t => {
      if (avant) mesures.push(t - avant);
      avant = t;
      if (t < fin && mesures.length < 90) return requestAnimationFrame(image);
      enCours = false;
      avant = 0;
      if (mesures.length < 45) return;
      const mediane = mesures.sort((a, b) => a - b)[mesures.length >> 1];
      if (mediane > 20) {
        refracte = false;
        garde.ecrire('verre-simple', true);
        for (const v of verres) v.style.backdropFilter = '';
      }
      removeEventListener('scroll', surveiller, {capture: true});
    };
    function surveiller() {
      fin = performance.now() + 150;
      if (!enCours) { enCours = true; requestAnimationFrame(image); }
    }
    addEventListener('scroll', surveiller, {passive: true, capture: true});
  }

  // La lumière : un point dans l'écran (0 à 1), que le reflet rejoint en douceur.
  const lumiere = {x: .25, y: 0}, cible = {x: .25, y: 0};
  let image = 0;
  function eclairer() {
    image ||= requestAnimationFrame(() => {
      image = 0;
      const dx = cible.x - lumiere.x, dy = cible.y - lumiere.y, pas = calme.matches ? 1 : .14;
      lumiere.x += dx * pas;
      lumiere.y += dy * pas;
      for (const v of verres) {
        if (!v.isConnected) { verres.delete(v); mesure.unobserve(v); continue; }
        const r = v.getBoundingClientRect();
        if (!r.width) continue;
        const zoom = v.currentCSSZoom ?? 1, l = r.width / zoom, h = r.height / zoom;
        const x = (lumiere.x * innerWidth - r.left) / zoom, y = (lumiere.y * innerHeight - r.top) / zoom;
        v.style.setProperty('--angle', `${Math.atan2(x - l / 2, h / 2 - y)}rad`);
        v.style.setProperty('--x', `${Math.min(Math.max(x, 0), l)}px`);
        v.style.setProperty('--y', `${Math.min(Math.max(y, 0), h)}px`);
      }
      if (Math.abs(dx) + Math.abs(dy) > .002) eclairer();
    });
  }
  function viser(x, y) {
    if (calme.matches) return;
    cible.x = x;
    cible.y = y;
    eclairer();
  }
  let penche = false;
  // Seul un geste sur le verre lui-même déplace le reflet : cliquer ou défiler ailleurs ne le concerne pas.
  const surLeVerre = e => {
    if (e.target.closest?.('.verre') && (!penche || e.pointerType === 'mouse')) viser(e.clientX / innerWidth, e.clientY / innerHeight);
  };
  addEventListener('pointermove', surLeVerre, {passive: true});
  addEventListener('pointerdown', surLeVerre, {passive: true});
  const incliner = e => {
    if (e.gamma === null || e.beta === null) return;
    penche = true;
    viser(.5 + Math.max(-1, Math.min(1, e.gamma / 35)) * .9, .5 + Math.max(-1, Math.min(1, (e.beta - 45) / 35)) * .9);
  };
  if (typeof DeviceOrientationEvent !== 'undefined') {
    if (DeviceOrientationEvent.requestPermission) {
      // l'iPhone exige un accord, donné après un appui sur le menu
      document.querySelector('.menu').addEventListener('click', () => DeviceOrientationEvent.requestPermission()
        .then(reponse => { if (reponse === 'granted') addEventListener('deviceorientation', incliner); }).catch(() => {}), {once: true});
    } else addEventListener('deviceorientation', incliner);
  }
  window.verre(document.querySelector('.menu'));
}
