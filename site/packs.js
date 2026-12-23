'use strict';
// OTB Pack : un pari suivi et gagné rapporte des points, un pack coûte le prix d'un pari gagné.
{
  const GAIN = 100;
  // chances des deux premiers objets, puis de l'objet garanti
  const PACK = {prix: 100, objets: 3, promesse: '3 objets, au moins 1 rare', chances: {commun: .42, solide: .36, rare: .2, epique: .015, legende: .005}, derniere: {rare: .78, epique: .18, legende: .04}};
  const FORTES = ['epique', 'legende'], FORTES_MAX = 2;
  const calme = matchMedia('(prefers-reduced-motion: reduce)'), $ = id => document.getElementById(id), nombre = new Intl.NumberFormat('fr-FR'), pct = new Intl.NumberFormat('fr-FR', {style: 'percent', maximumFractionDigits: 1});
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const attendre = ms => new Promise(r => setTimeout(r, ms));
  const VIDE = {points: 0, objets: {}, payes: [], ouverts: 0};
  let etat = {...VIDE, ...garde.lire('packs', VIDE)}, filtre = 'joueur', manquants = false, affiche = etat.points;
  const sauver = () => garde.ecrire('packs', etat);

  // ---------- points ----------
  function crediter() {
    const gagnes = garde.lire('suivis', []).filter(s => s.juste === true).map(s => [s.date, s.domicile, s.exterieur, s.marche].join('|')).filter(c => !etat.payes.includes(c));
    if (!gagnes.length) return;
    etat.payes.push(...gagnes);
    gagner(gagnes.length * GAIN);
  }
  function gagner(points) { etat.points += points; sauver(); if (window.sachet && $('ouvrir') && !$('packs').hidden) dessinerPoints(); }
  function dessinerPoints() {
    const depart = affiche, fin = etat.points, t0 = performance.now(), cible = $('packs').querySelector('.solde b');
    affiche = fin;
    const pas = t => { const k = calme.matches ? 1 : Math.min((t - t0) / 600, 1); cible.textContent = nombre.format(Math.round(depart + (fin - depart) * (1 - (1 - k) ** 3))); if (k < 1 && affiche === fin) requestAnimationFrame(pas); };
    requestAnimationFrame(pas);
    boutonOuvrir();
  }
  // un trophée est d'abord tiré par genre, sinon les Ballons d'or, plus nombreux, prendraient toute la place
  const genre = o => o.famille === 'trophee' ? o.id.slice(0, 2) : '';
  // une fois sur deux un joueur, sinon un trophée, un moment ou un objet
  function choisirDans(rarete, pris) {
    const libres = OBJETS.filter(o => o.rarete === rarete && !pris.includes(o)), joueurs = libres.filter(o => o.famille === 'joueur'), autres = libres.filter(o => o.famille !== 'joueur');
    let sac = joueurs.length && Math.random() < .5 ? joueurs : autres;
    if (sac === autres) { const familles = [...new Set(autres.map(o => o.famille))], f = familles[Math.floor(Math.random() * familles.length)]; sac = autres.filter(o => o.famille === f); const genres = [...new Set(sac.map(genre))], g = genres[Math.floor(Math.random() * genres.length)]; sac = sac.filter(o => genre(o) === g); }
    return sac[Math.floor(Math.random() * sac.length)];
  }
  function tirer(p) {
    const sort = chances => { let r = Math.random(); for (const [nom, c] of Object.entries(chances)) if ((r -= c) < 0) return nom; return Object.keys(chances)[0]; };
    const pris = [];
    // l'objet garanti d'abord, puis les autres : jamais plus de deux épiques ou légendes dans un pack
    for (let i = 0; i < p.objets; i++) {
      let rarete = sort(i === 0 && p.derniere ? p.derniere : p.chances);
      if (FORTES.includes(rarete) && pris.filter(j => FORTES.includes(j.rarete)).length >= FORTES_MAX) rarete = 'rare';
      pris.push(choisirDans(rarete, pris));
    }
    const ordre = Object.keys(RARETES);
    return pris.sort((x, y) => ordre.indexOf(x.rarete) - ordre.indexOf(y.rarete));
  }

  // ---------- boutique et vitrine ----------
  function boutonOuvrir() {
    const b = $('ouvrir'), manque = PACK.prix - etat.points;
    b.disabled = manque > 0;
    b.textContent = manque > 0 ? `Il manque ${nombre.format(manque)} points` : `Ouvrir pour ${PACK.prix} points`;
  }
  const ligne = (titre, chances) => `<tr><th>${titre}</th>${Object.keys(RARETES).map(r => `<td>${chances[r] ? pct.format(chances[r]) : '–'}</td>`).join('')}</tr>`;
  const tableau = () => `<table><tr><th></th>${Object.values(RARETES).map(r => `<td><i style="background:${r.teinte}"></i>${r.nom}</td>`).join('')}</tr>${ligne('Deux objets', PACK.chances)}${ligne('Le garanti', PACK.derniere)}</table><p>Deux épiques ou légendes au maximum par pack.</p>`;
  // un objet posé dans la vitrine, avec son nom lisible dessous
  const place = (o, n) => `<button type="button" class="place" data-voir="${o.rang}">${metal.vignette(o)}<strong>${o.nom}</strong><small>${o.court ?? o.sous}</small>${n > 1 ? `<em>×${n}</em>` : ''}</button>`;
  function vitrine() {
    const a = o => etat.objets[o.id], zone = $('vitrine'), rang = Object.keys(RARETES), eus = OBJETS.filter(a).length, vus = OBJETS.filter(o => o.famille === filtre);
    const miens = vus.filter(a).sort((x, y) => rang.indexOf(y.rarete) - rang.indexOf(x.rarete) || (y.note ?? 0) - (x.note ?? 0) || (x.famille === 'trophee' ? y.id.slice(3, 7) - x.id.slice(3, 7) : 0) || x.rang - y.rang), reste = vus.filter(o => !a(o));
    zone.innerHTML = `<div class="album-tete"><h2>Ma vitrine</h2><b>${eus} sur ${OBJETS.length}</b></div><div class="avance"><i style="width:${eus / OBJETS.length * 100}%"></i></div>
      <div class="filtres" role="group" aria-label="Choisir un rayon">${Object.entries(FAMILLES).map(([k, nom]) => { const f = OBJETS.filter(o => o.famille === k); return `<button type="button" data-filtre="${k}" aria-pressed="${k === filtre}">${nom} <small>${f.filter(a).length}/${f.length}</small></button>`; }).join('')}</div>
      ${miens.length ? `<div class="grille">${miens.map(o => place(o, a(o))).join('')}</div>` : '<p class="rayon-vide">Rien dans ce rayon pour l’instant. Ouvre un pack pour le remplir.</p>'}
      ${reste.length ? `<button type="button" class="bouton voir-manquants" data-manquants aria-expanded="${manquants}">${manquants ? 'Cacher' : 'Voir'} ${reste.length > 1 ? `les ${reste.length} objets qui manquent` : 'l’objet qui manque'}</button>` : ''}
      ${manquants && reste.length ? `<ul class="manque">${reste.map(o => `<li style="--r:${RARETES[o.rarete].teinte}"><b>${o.nom}</b><span>${o.sous}</span></li>`).join('')}</ul>` : ''}`;
    metal.poser(zone);
  }
  function dessiner() {
    $('packs').innerHTML = `<h1 class="cache">Packs</h1><div class="solde carte"><div><b>${nombre.format(affiche)}</b><span>points</span></div><p>Chaque pari suivi et gagné rapporte ${GAIN} points. Un pari raté n’en retire pas.</p></div>
      <button type="button" class="etal" id="etal" aria-label="Ouvrir un OTB Pack"></button>
      <p id="promesse">${PACK.promesse}</p><button type="button" id="ouvrir" class="large"></button><details class="chances"><summary>Voir les chances</summary><div>${tableau()}</div></details>
      <div id="vitrine"></div>`;
    boutonOuvrir();
    sachet.exposer($('etal'));
    vitrine();
  }
  function brancher() {
    const zone = $('packs');
    zone.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.id === 'ouvrir' || b.id === 'etal') ouvrir();
      else if (b.dataset.filtre) { filtre = b.dataset.filtre; vitrine(); zone.querySelector(`[data-filtre=${filtre}]`).focus({preventScroll: true}); }
      else if (b.dataset.voir) voir(OBJETS[b.dataset.voir]);
      else if ('manquants' in b.dataset) { manquants = !manquants; vitrine(); }
    });
  }

  // ---------- plein écran ----------
  function ecran(classe) {
    const d = h(`<dialog class="scene-pack ${classe}"></dialog>`);
    document.body.append(d);
    d.addEventListener('close', () => d.remove());
    d.showModal();
    return d;
  }
  const fiche = (o, plus = '') => `<div class="fiche-objet"><span class="rarete" style="--r:${RARETES[o.rarete].teinte}">${RARETES[o.rarete].nom}</span><h2>${o.nom}</h2><p>${o.sous}</p>${plus}</div>`;
  async function voir(o) {
    const d = ecran('loupe'), n = etat.objets[o.id] ?? 0;
    d.innerHTML = `<div class="plateau"></div>${fiche(o, n > 1 ? `<p>Tu l’as ${n} fois.</p>` : '')}<button type="button" class="bouton" data-fermer>Fermer</button>`;
    d.addEventListener('click', e => { if (e.target.closest('[data-fermer]')) d.close(); });
    const vue = await metal.vivre(d.querySelector('.plateau'), o);
    if (d.isConnected) d.addEventListener('close', () => vue.arreter()); else vue.arreter();
  }
  // un pack : on paie, on déchire, les trois objets sortent
  async function ouvrir(d) {
    if ((etat.points < PACK.prix) || (!d && document.querySelector('.scene-pack'))) return;
    const objets = tirer(PACK), neufs = [];
    etat.points -= PACK.prix;
    etat.ouverts++;
    let rendu = 0;
    for (const o of objets) { const deja = etat.objets[o.id] ?? 0; etat.objets[o.id] = deja + 1; neufs.push(!deja); if (deja) rendu += RARETES[o.rarete].double; }
    etat.points += rendu;
    sauver();
    if (!d) { d = ecran('ouverture'); d.addEventListener('close', () => { sachet.exposer($('etal')); dessinerPoints(); vitrine(); }); }
    d.innerHTML = `<div class="scene-sachet"></div><div class="sortie"><p class="consigne">Glisse le doigt pour déchirer</p><button type="button" class="bouton" data-lancer>Ouvrir d’un coup</button></div>`;
    d.querySelector('[data-lancer]').addEventListener('click', e => { e.target.disabled = true; sachet.lancer(); });
    await sachet.ouvrir(d.querySelector('.scene-sachet'), objets);
    if (!d.isConnected || !d.open) return;
    // le plus rare est au milieu, comme à l'écran
    const encore = etat.points >= PACK.prix, sortie = d.querySelector('.sortie');
    sortie.innerHTML = `<div class="gains">${[0, 2, 1].map(i => { const o = objets[i]; return `<button type="button" data-voir="${o.rang}"><span class="rarete" style="--r:${RARETES[o.rarete].teinte}">${RARETES[o.rarete].nom}</span><strong>${o.nom}</strong><small>${o.court ?? o.sous}</small><em>${neufs[i] ? 'Nouveau' : `Double, +${RARETES[o.rarete].double} points`}</em></button>`; }).join('')}</div>
      <div class="fin">${encore ? `<button type="button" class="large" data-encore>Encore un, ${PACK.prix} points</button>` : ''}<button type="button" class="${encore ? 'bouton' : 'large'}" data-fin>Fermer</button><p>Il te reste ${nombre.format(etat.points)} points.</p></div>`;
    if (!calme.matches) sortie.animate([{opacity: 0}, {opacity: 1}], 250);
    sortie.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.voir) voir(OBJETS[b.dataset.voir]);
      else if ('encore' in b.dataset) ouvrir(d);
      else if ('fin' in b.dataset) d.close();
    });
  }

  // la 3D pèse lourd : elle n'est chargée qu'à la première visite de l'onglet
  const version = new URL(document.currentScript.src).search;
  let chargement = null;
  const charger = () => chargement ??= (async () => {
    for (const nom of ['joueurs', 'three.min', 'objets', 'metal', 'sachet']) await new Promise((ok, non) => { const s = document.createElement('script'); s.src = `${nom}.js${version}`; s.onload = ok; s.onerror = non; document.head.append(s); });
    brancher();
  })();
  window.packs = {crediter, async montrer() {
    crediter();
    if (!window.sachet) $('packs').innerHTML = '<p class="rayon-vide" role="status">Chargement des packs…</p>';
    try { await charger(); } catch { chargement = null; $('packs').innerHTML = '<p class="rayon-vide">Les packs n’ont pas pu se charger. Vérifie ta connexion, puis reviens sur cet onglet.</p>'; return; }
    if (!$('packs').hidden) { dessiner(); dessinerPoints(); }
  }};
}
