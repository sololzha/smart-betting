'use strict';
// Tickets qui tournent en 3D : on glisse pour changer, on touche celui du centre pour le retourner.
{
  const L = 300, H = 460;  // taille du ticket avant mise à l'échelle
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const borne = (a, x, b) => Math.min(b, Math.max(a, x)), modulo = (a, m) => ((a % m) + m) % m;

  // Dos : le logo en verre, éclairé par les deux clubs. Relief et ombre sont dans dos.webp, seules les couleurs changent ici.
  const LOGO = '<g transform="translate(-3.750 71.330) scale(.615)"><path d="M104 284l92 96 112-139" fill="none" stroke="#fff" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/><circle cx="376" cy="156" r="48" fill="#fff"/></g>';
  let numero = 0;
  window.dosDeTicket = ([a, b]) => {
    const id = `dos${++numero}`, halo = (nom, c) => `<radialGradient id="${id}${nom}"><stop stop-color="${c}"/><stop offset=".45" stop-color="${c}" stop-opacity=".62"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
    const lignes = Array.from({length: 17}, (_, i) => `M-20 ${i * 36 - 70}L320 ${i * 36 - 10}`).join('');
    const fond = `<path fill="#08080a" d="M0 0h300v460H0z"/><circle cx="50" cy="82" r="255" fill="url(#${id}a)"/><circle cx="262" cy="392" r="245" fill="url(#${id}b)"/><path d="${lignes}" stroke="#fff" stroke-opacity=".17"/>`;
    const dos = document.createElement('div');
    dos.className = 'dos';
    dos.innerHTML = `<svg viewBox="0 0 300 460" aria-hidden="true"><defs>${halo('a', a)}${halo('b', b)}<linearGradient id="${id}c" x2=".5" y2="1"><stop stop-color="#fff" stop-opacity=".42"/><stop offset=".55" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity=".24"/></linearGradient><mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="460">${LOGO}</mask></defs>${fond}<g mask="url(#${id}m)"><g transform="translate(150 230) rotate(-9) scale(1.700) translate(-150 -230)">${fond}</g><path fill="url(#${id}c)" d="M0 0h300v460H0z"/></g></svg>`;
    return dos;
  };

  window.orbite = (scene, fiches, {depart, retourne, surChange, surRetour}) => {
    const n = fiches.length, boucle = n > 3;
    const couches = fiches.map(f => ({f, dos: f.querySelector('.dos'), devant: [...f.querySelectorAll('.moitie')], holo: [...f.querySelectorAll('.holo > u')], eclat: [...f.querySelectorAll('.eclat > u')]}));
    let p = depart, but = depart, v = 0, tour = retourne ? 1 : 0, butTour = tour, vTour = 0, prise = null, image = 0, avant = 0, temps = 0, geste = 0;
    let ix = 0, iy = 0, cx = 0, cy = 0, k = 1, rayon = 0, optique = 0, visible = false, vu = depart;

    function poser() {
      couches.forEach(({f, dos, devant, holo, eclat}, i) => {
        const d = boucle ? modulo(i - p + n / 2, n) - n / 2 : i - p, a = Math.abs(d), pres = 1 - borne(0, a, 1), w = borne(-2, d, 2) * 1.12;
        const opaque = borne(0, 2.5 - a * 1.45, 1);
        f.style.visibility = opaque < .02 ? 'hidden' : '';
        if (opaque < .02) return;
        const x = Math.sin(w) * rayon, z = (Math.cos(w) - 1) * L * k * 1.35, angle = d * -142 + tour * 180 * pres + ix * 13 * pres;
        f.style.transform = `translate3d(${x}px,${(Math.cos(w) - 1) * 80 * k}px,${z}px) rotateZ(${d * -9}deg) rotateY(${angle}deg) rotateX(${-iy * 9 * pres}deg) scale(${1 - borne(0, a * .06, .1)})`;
        f.style.opacity = opaque;
        f.style.zIndex = 100 - Math.round(a * 20);
        // quelle face regarde l'écran, en tenant compte de la perspective
        const r = angle * Math.PI / 180, face = Math.cos(r) * (optique - z) - Math.sin(r) * x > 0;
        dos.style.visibility = face ? 'hidden' : 'inherit';
        for (const m of devant) m.style.visibility = face ? 'inherit' : 'hidden';
        if (!face) return;
        const glisse = modulo(d * 260 + ix * 95 + iy * 40, 226.5) - 113;
        for (const u of holo) u.style.transform = `translateX(${glisse}px)`;
        const passe = d * 420 + ix * 150;
        for (const u of eclat) { u.style.display = Math.abs(passe) > 330 ? 'none' : ''; u.style.transform = `translateX(${passe}px)`; }
      });
      const i = boucle ? modulo(Math.round(p), n) : borne(0, Math.round(p), n - 1);
      if (i !== vu) { vu = i; surChange(i); }
    }
    function avancer(t) {
      image = 0;
      if (!scene.isConnected) return;
      const dt = Math.min((t - avant) / 1000 || .016, .032);
      avant = t; temps += dt; geste += dt;
      if (!prise) for (let i = 0; i < 2; i++) { v += ((but - p) * 95 - v * 15.5) * dt / 2; p += v * dt / 2; }
      vTour += ((butTour - tour) * 70 - vTour * 13) * dt; tour += vTour * dt;
      // au repos le ticket flotte un peu, puis s'arrête pour ménager la batterie
      const vie = borne(0, (20 - geste) / 3, 1), e = 1 - Math.exp(-dt * 7);
      ix += (cx + Math.sin(temps * .9) * .38 * vie - ix) * e;
      iy += (cy + Math.cos(temps * .7) * .22 * vie - iy) * e;
      poser();
      if (geste < 22 || prise) lancer();
    }
    function lancer() { if (!image && visible && !document.hidden) image = requestAnimationFrame(avancer); }
    function reveiller() { geste = 0; if (!image) avant = performance.now(); if (calme.matches) { if (!prise) p = but; tour = butTour; ix = iy = 0; poser(); } else lancer(); }
    function aller(cible) {
      if (!boucle) cible = borne(0, cible, n - 1);
      if (cible !== but && butTour) { butTour = 0; surRetour(false); }
      but = cible;
      reveiller();
    }
    function tourner() { butTour = 1 - butTour; surRetour(Boolean(butTour)); window.vibrer?.(); reveiller(); }

    // le ticket prend toute la place libre entre le haut de la page et la barre du bas
    function mesurer() {
      if (!scene.isConnected) { removeEventListener('resize', mesurer); return; }
      if (!scene.clientWidth) return;
      const zoom = scene.currentCSSZoom ?? 1, menu = document.querySelector('.menu').getBoundingClientRect(), grand = matchMedia('(min-width: 900px)').matches;
      let haut = scene.getBoundingClientRect().top / zoom + scrollY;
      for (let e = scene.parentElement; e && e !== document.body; e = e.parentElement) haut += e.scrollTop;
      let dessous = 0;
      for (let e = scene.nextElementSibling; e; e = e.nextElementSibling) { const s = getComputedStyle(e); dessous += e.offsetHeight + parseFloat(s.marginTop) + parseFloat(s.marginBottom); }
      const libre = (grand ? innerHeight - 14 : menu.top - 10) / zoom - haut - dessous;
      k = borne(.62, Math.min((libre - 44) / H, scene.clientWidth * .73 / L), grand ? 1.5 : 1.15);
      rayon = borne(L * k * .885, scene.clientWidth * .36, L * k * 1.2);
      optique = 1100 * k;
      scene.style.setProperty('--k', k);
      scene.style.height = `${Math.round(H * k + 44)}px`;
      scene.style.perspective = `${optique}px`;
      poser();
    }

    const local = e => { const r = scene.getBoundingClientRect(), z = scene.currentCSSZoom ?? 1; return [(e.clientX - r.left - r.width / 2) / z, (e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1]; };
    scene.addEventListener('pointerdown', e => {
      if (prise || e.button) return;
      v = 0;
      prise = {id: e.pointerId, x: local(e)[0], p, dx: 0, trace: [[e.timeStamp, local(e)[0]]]};
      scene.setPointerCapture(e.pointerId);
      scene.classList.add('attrape');
      reveiller();
    });
    scene.addEventListener('pointermove', e => {
      const [x, gx, gy] = local(e);
      cx = borne(-1, gx, 1); cy = borne(-1, gy, 1);
      if (prise?.id === e.pointerId) {
        prise.dx = x - prise.x;
        p = prise.p - prise.dx / (L * k * .92);
        if (!boucle) { const dehors = p - borne(0, p, n - 1); p -= dehors * .7; }
        prise.trace.push([e.timeStamp, x]);
        if (prise.trace.length > 5) prise.trace.shift();
      }
      reveiller();
    });
    scene.addEventListener('pointerleave', () => { cx = cy = 0; });
    const lacher = e => {
      if (prise?.id !== e.pointerId) return;
      const {x, p: origine, dx, trace} = prise, [t0, x0] = trace[0], [t1, x1] = trace.at(-1);
      prise = null;
      scene.classList.remove('attrape');
      if (e.pointerType !== 'mouse') cx = cy = 0;
      if (Math.abs(dx) < 6) {
        if (e.type === 'pointerup' && Math.abs(x) <= L * k / 2 && Math.abs(but - p) < .3) tourner();
        aller(Math.round(p) + (e.type === 'pointerup' && Math.abs(x) > L * k / 2 ? Math.sign(x) : 0));
        return;
      }
      const elan = t1 > t0 && e.timeStamp - t1 < 80 ? -(x1 - x0) / (t1 - t0) * 1000 / (L * k * .92) : 0, base = Math.round(origine);
      v = borne(-7, elan, 7);
      // un tiers de ticket ou un petit élan suffit pour changer
      const pas = p - origine + elan * .2;
      aller(Math.abs(pas) > .3 ? base + Math.sign(pas) : base);
    };
    scene.addEventListener('pointerup', lacher);
    scene.addEventListener('pointercancel', lacher);
    scene.addEventListener('keydown', e => {
      const pas = {ArrowRight: 1, ArrowLeft: -1}[e.key];
      if (pas) { e.preventDefault(); aller(but + pas); }
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tourner(); }
    });
    addEventListener('resize', mesurer);
    const suivi = new ResizeObserver(() => { if (scene.isConnected) mesurer(); else suivi.disconnect(); });
    suivi.observe(scene.parentElement);
    const regard = new IntersectionObserver(vues => {
      if (!scene.isConnected) { regard.disconnect(); return; }
      visible = vues.at(-1).isIntersecting;
      if (visible) { mesurer(); reveiller(); }
    });
    regard.observe(scene);
    document.addEventListener('visibilitychange', function retour() { if (!scene.isConnected) document.removeEventListener('visibilitychange', retour); else reveiller(); });
    mesurer();
    // par le chemin le plus court
    return {aller: i => aller(boucle ? but + modulo(i - but + n / 2, n) - n / 2 : i)};
  };
}
