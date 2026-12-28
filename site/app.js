'use strict';
{
  const $ = id => document.getElementById(id);
  const PARIS = {timeZone: 'Europe/Paris'};
  const format = options => new Intl.DateTimeFormat('fr-FR', options);
  const heure = format({...PARIS, hour: '2-digit', minute: '2-digit'});
  const jourLong = format({timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long'});
  const dateCourte = format({timeZone: 'UTC', day: 'numeric', month: 'long'});
  const cleJour = new Intl.DateTimeFormat('en-CA', {...PARIS, year: 'numeric', month: '2-digit', day: '2-digit'});
  const pct = new Intl.NumberFormat('fr-FR', {style: 'percent', maximumFractionDigits: 0});
  const nombre = new Intl.NumberFormat('fr-FR', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const deux = new Intl.NumberFormat('fr-FR', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const euros = new Intl.NumberFormat('fr-FR', {style: 'currency', currency: 'EUR', signDisplay: 'exceptZero'});
  const MISE = 10;                                        // tous les bilans en argent supposent la même mise partout
  const gainDe = l => l.cote && l.juste !== null ? MISE * (l.juste ? l.cote - 1 : -1) : null;
  const enDate = texte => new Date(`${texte}T00:00:00Z`);
  const majuscule = texte => texte[0].toUpperCase() + texte.slice(1);
  const grandEcran = matchMedia('(min-width: 900px)');
  const FORME = {V: 'victoire', N: 'nul', D: 'défaite'};
  const CHOISIE = {1: 'dom', '1X': 'dom', 2: 'ext', X2: 'ext'};
  const VERBE = {1: 'gagne', 2: 'gagne', '1X': 'ne perd pas', X2: 'ne perd pas'};
  const vue = {jour: null, ligue: '', choisi: null};
  let matchs = [], donnees = null, retour = null;

  function el(nom, attributs = {}, ...enfants) {
    const noeud = document.createElement(nom);
    for (const [cle, valeur] of Object.entries(attributs)) {
      if (cle === 'clic') noeud.addEventListener('click', valeur);
      else if (valeur !== null && valeur !== undefined && valeur !== false) noeud.setAttribute(cle, valeur);
    }
    noeud.append(...enfants.filter(enfant => enfant !== null && enfant !== undefined));
    return noeud;
  }
  const cle = m => `${m.jour ?? m.date}|${m.domicile}|${m.exterieur}`;
  const forme = liste => !liste?.length ? '–' : el('span', {class: 'forme', role: 'img', 'aria-label': liste.map(r => FORME[r]).join(', ')},
    ...liste.map(r => el('i', {class: r}, r)));
  const note = p => el('b', {class: p.confiance >= .8 ? 'score fort' : 'score'}, pct.format(p.confiance));
  // Onglets à pastille glissante, d'après Pradeepsaranbishnoi (uiverse.io), licence MIT, voir LICENCES.txt.
  // La pastille part de sa place précédente et se cale sur la largeur du texte choisi.
  const places = new WeakMap();
  const suivreTaille = new ResizeObserver(entrees => { for (const {target} of entrees) if (target.isConnected) caler(target); else suivreTaille.unobserve(target); });
  function caler(barre) {
    const choisi = barre.querySelector('[aria-pressed=true]'), pastille = barre.querySelector('.glisseur');
    if (!choisi?.offsetWidth) return null;
    pastille.style.width = `${choisi.offsetWidth}px`;
    pastille.style.transform = `translateX(${choisi.offsetLeft}px)`;
    return {width: pastille.style.width, transform: pastille.style.transform, x: choisi.offsetLeft - (barre.parentElement.clientWidth - choisi.offsetWidth) / 2};
  }
  function onglets(zone, options, actif, action) {
    const defilement = zone.scrollLeft, avaitFocus = zone.contains(document.activeElement), depart = places.get(zone);
    const pastille = el('span', {class: 'glisseur', 'aria-hidden': 'true'});
    const barre = el('div', {class: 'glisse'}, pastille, ...options.map(([valeur, texte, nombre]) =>
      el('button', {type: 'button', 'aria-pressed': String(valeur === actif), 'aria-label': nombre ? `${texte}, ${nombre}` : null, clic: () => action(valeur)}, texte, nombre ? el('i', {class: 'bulle'}, String(nombre)) : null)));
    if (depart) Object.assign(pastille.style, {width: depart.width, transform: depart.transform, transition: 'none'});
    zone.replaceChildren(barre);
    zone.scrollLeft = defilement;
    pastille.getBoundingClientRect();
    pastille.style.transition = '';
    const place = caler(barre);
    if (place) {
      places.set(zone, place);
      if (depart && depart.transform !== place.transform) zone.scrollTo({left: place.x, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    }
    if (avaitFocus) barre.querySelector('[aria-pressed=true]').focus({preventScroll: true});
    suivreTaille.observe(barre);
  }

  // L'ancien contenu sort d'un côté pendant que le nouveau entre de l'autre. sens : 1 vers le suivant, -1 vers le précédent.
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  function defiler(zones, sens, changer) {
    const presentes = zones.map($).filter(Boolean);
    if (calme.matches) return changer();
    const copies = presentes.map(zone => {
      zone.querySelector(':scope > .sortant')?.remove();
      const copie = el('div', {class: 'sortant', 'aria-hidden': 'true', inert: ''}, ...[...zone.childNodes].map(n => n.cloneNode(true)));
      for (const n of copie.querySelectorAll('[id], [data-cle], [data-suivre]')) for (const a of ['id', 'data-cle', 'data-suivre']) n.removeAttribute(a);
      return copie;
    });
    changer();
    const reglage = {duration: 380, easing: 'cubic-bezier(.25, .8, .25, 1)'};
    presentes.forEach((zone, i) => {
      const nouveaux = zone.nodeName === 'P' ? [zone.appendChild(el('span', {}, ...zone.childNodes))] : [...zone.children];
      for (const n of nouveaux) n.animate([{transform: `translateX(${105 * sens}%)`}, {transform: 'none'}], reglage);
      zone.classList.add('glissiere');
      zone.append(copies[i]);
      copies[i].animate([{transform: 'none'}, {transform: `translateX(${-105 * sens}%)`}], {...reglage, fill: 'forwards'}).finished
        .then(() => { copies[i].remove(); if (!zone.querySelector(':scope > .sortant')) zone.classList.remove('glissiere'); }, () => {});
    });
  }
  // balayer vers la gauche : suivant ; vers la droite : précédent
  function balayage(zone, aller) {
    let depart = null;
    zone.addEventListener('touchstart', e => { depart = e.touches.length === 1 && !e.target.closest('.ligues') ? e.touches[0] : null; }, {passive: true});
    zone.addEventListener('touchend', e => {
      if (!depart) return;
      const dx = e.changedTouches[0].clientX - depart.clientX, dy = e.changedTouches[0].clientY - depart.clientY;
      depart = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) aller(dx < 0 ? 1 : -1);
    }, {passive: true});
  }

  function dessin(chemin) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), trait = document.createElementNS(svg.namespaceURI, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    trait.setAttribute('d', chemin);
    svg.append(trait);
    return svg;
  }
  // Suivre un pari : la liste reste sur cet appareil.
  let suivis = garde.lire('suivis', []);
  const suivi = match => suivis.find(s => cle(s) === cle(match));
  const commence = match => match.instant ? match.instant <= new Date() : match.date < cleJour.format(new Date());
  function basculer(match) {
    if (commence(match)) return;
    const p = match.pronostic;
    suivis = suivi(match) ? suivis.filter(s => cle(s) !== cle(match)) : [...suivis, {date: match.jour, championnat: match.championnat, div: match.div,
      domicile: match.domicile, exterieur: match.exterieur, marche: p.marche, texte: p.texte, confiance: p.confiance, score: null, juste: null}];
    garde.ecrire('suivis', suivis);
    for (const bouton of document.querySelectorAll('[data-suivre]')) if (bouton.dataset.suivre === cle(match)) peindre(bouton, match);
    profil();
  }
  // Case dont le contour se déroule en coche. Animation de SelfMadeSystem (uiverse.io), licence MIT, voir LICENCES.txt.
  function caseACocher() {
    const svg = dessin('M 0 16 V 56 A 8 8 90 0 0 8 64 H 56 A 8 8 90 0 0 64 56 V 8 A 8 8 90 0 0 56 0 H 8 A 8 8 90 0 0 0 8 V 16 L 32 48 L 64 16 V 8 A 8 8 90 0 0 56 0 H 8 A 8 8 90 0 0 0 8 V 56 A 8 8 90 0 0 8 64 H 56 A 8 8 90 0 0 64 56 V 16');
    svg.setAttribute('viewBox', '0 0 64 64');
    svg.firstChild.setAttribute('pathLength', '575.0541381835938');
    return svg;
  }
  function peindre(bouton, match) {
    const oui = Boolean(suivi(match)), grand = bouton.classList.contains('large');
    bouton.setAttribute('aria-pressed', String(oui));
    bouton.disabled = commence(match);
    if (!grand) bouton.setAttribute('aria-label', `${oui ? 'Ne plus suivre' : 'Suivre'} : ${match.pronostic.texte}`);
    if (grand) bouton.lastChild.textContent = oui ? 'Pari suivi' : bouton.disabled ? 'Match commencé' : 'Suivre ce pari';
  }
  function boutonSuivre(match, grand) {
    const bouton = el('button', {type: 'button', class: grand ? 'suivre large' : 'suivre', 'data-suivre': cle(match), clic: () => basculer(match)}, caseACocher(), grand ? el('span') : null);
    peindre(bouton, match);
    return bouton;
  }

  // le score vu en direct, sinon celui que le site connaît déjà
  const scoreDe = m => direct.de(m) ?? (m.score ? {etat: 'fini', buts: m.score.split('-').map(Number)} : null);
  function moment(match, balise = 'span') {
    const d = scoreDe(match);
    if (d?.etat === 'direct') return el(balise, {class: 'heure en-direct'}, d.minute);
    return el(balise, {class: 'heure'}, d?.etat === 'fini' ? 'Fini' : d?.etat === 'reporte' ? 'Reporté' : match.instant ? heure.format(match.instant) : '–');
  }
  const bienPaye = p => p.cote * p.confiance > 1;
  // la cote dit combien de fois il faut avoir raison ; l'IA dit combien de fois elle pense avoir raison
  function blocCote(match) {
    const p = match.pronostic, c = match.cotes;
    if (!p?.cote) return el('div', {class: 'carte texte'}, el('h3', {}, 'La cote'), el('p', {}, 'Pas encore connue. Elle arrive en général le mardi ou le vendredi avant le match.'));
    const faut = 1 / p.cote, bon = bienPaye(p), chiffre = (v, t) => el('div', {}, el('b', {}, v), el('span', {}, t));
    return el('div', {class: 'carte texte'}, el('div', {class: 'verdict'}, el('h3', {}, 'La cote'), el('b', {class: bon ? 'score fort' : 'score'}, bon ? 'Prix correct' : 'Mal payé')),
      el('div', {class: 'trois'}, chiffre(deux.format(p.cote), 'Cote moyenne'), chiffre(pct.format(faut), 'Il faut avoir raison'), chiffre(pct.format(p.confiance), 'L’IA y croit')),
      el('p', {}, bon ? `Bon prix à partir de ${deux.format(Math.ceil(100 / p.confiance) / 100)}. Ici tu es au-dessus, mais ce n’est pas une garantie de gain.` : `Même si l’IA estime bien ses chances, tu perds à la longue à ce prix. Il faudrait au moins ${deux.format(Math.ceil(100 / p.confiance) / 100)}.`),
      ['1X', 'X2'].includes(p.marche) ? el('p', {}, 'Cote calculée en partageant la mise entre la victoire et le nul.') : null,
      c ? el('p', {class: 'issues'}, ...[['1', match.domicile], ['N', 'Nul'], ['2', match.exterieur]].map(([i, nom]) => el('span', {}, nom, el('b', {}, deux.format(c[i]))))) : null);
  }
  function rangee(match) {
    const p = match.pronostic, choisie = CHOISIE[p?.marche], d = scoreDe(match);
    const bouton = el('button', {type: 'button', class: 'match', 'data-cle': cle(match), clic: evenement => ouvrir(match, evenement.currentTarget)},
      moment(match),
      el('span', {class: 'equipes'}, ...[['dom', match.domicile], ['ext', match.exterieur]].map(([cote, nom], i) =>
        el('span', {class: choisie === cote ? 'equipe choisie' : 'equipe'}, blason(nom), el('span', {}, nom), d?.buts && d.etat !== 'reporte' ? el('b', {class: 'but'}, String(d.buts[i])) : null))),
      p && el('span', {class: 'avis'}, d?.etat === 'fini' ? el('b', {class: direct.verdict(p.marche, d.buts) ? 'score fort' : 'score rate'}, direct.verdict(p.marche, d.buts) ? 'Juste' : 'Raté') : note(p), el('span', {}, VERBE[p.marche] ?? p.texte), p.cote ? el('span', {class: bienPaye(p) ? 'cote bonne' : 'cote'}, deux.format(p.cote)) : null));
    return el('div', {class: 'ligne'}, bouton, p && boutonSuivre(match, false));
  }
  const pays = div => el('i', {class: `pays ${div.replace(/\d/, '')}`, 'aria-hidden': 'true'});
  function parLigue(liste, ligne = rangee) {
    return [...new Set(liste.map(m => m.championnat))].map(ligue => {
      const matchsLigue = liste.filter(m => m.championnat === ligue);
      return el('div', {class: 'carte'}, el('h2', {class: 'ligue'}, pays(matchsLigue[0].div), ligue), ...matchsLigue.map(m => ligne(m)));
    });
  }

  function changerJour(pas) {
    const jours = [...new Set(matchs.map(m => m.jour))].sort(), suivant = jours[jours.indexOf(vue.jour) + pas];
    if (suivant) defiler(['date', 'liste'], pas, () => { vue.jour = suivant; afficher(); });
  }
  function afficher() {
    const jours = [...new Set(matchs.map(m => m.jour))].sort();
    if (!jours.includes(vue.jour)) vue.jour = jours[0] ?? null;
    const rang = jours.indexOf(vue.jour);
    $('jours').hidden = !jours.length;
    $('date').textContent = vue.jour ? majuscule(jourLong.format(enDate(vue.jour))) : '';
    for (const [id, pas] of [['avant', -1], ['apres', 1]]) {
      $(id).disabled = !jours[rang + pas];
      $(id).onclick = () => changerJour(pas);
    }

    const duJour = matchs.filter(m => m.jour === vue.jour);
    const ligues = [...new Set(duJour.filter(m => m.pronostic).map(m => m.championnat))].sort((a, b) => a.localeCompare(b, 'fr'));
    if (!ligues.includes(vue.ligue)) vue.ligue = '';
    const compte = ligue => duJour.filter(m => m.pronostic && (!ligue || m.championnat === ligue)).length;
    $('ligues').hidden = ligues.length < 2;
    onglets($('ligues'), ['', ...ligues].map(l => [l, l || 'Tous', compte(l)]), vue.ligue, ligue => { vue.ligue = ligue; afficher(); });

    const visibles = duJour.filter(m => !vue.ligue || m.championnat === vue.ligue);
    const retenus = visibles.filter(m => m.pronostic).sort((a, b) => b.pronostic.confiance - a.pronostic.confiance);
    const muets = visibles.filter(m => !m.pronostic).sort((a, b) => (a.instant ?? 0) - (b.instant ?? 0));
    const blocs = retenus.length ? parLigue(retenus) : [el('p', {class: 'carte vide'}, matchs.length ? 'Aucun match assez clair ce jour-là.' : 'Aucun match dans les prochains jours.')];
    if (muets.length) blocs.push(el('details', {}, el('summary', {}, `${muets.length} match${muets.length > 1 ? 's' : ''} sans pronostic`), ...parLigue(muets)));
    const deplie = $('liste').querySelector(':scope > details')?.open;
    $('liste').replaceChildren(...blocs);
    if (deplie && $('liste').querySelector(':scope > details')) $('liste').querySelector(':scope > details').open = true;

    if (grandEcran.matches) {
      const garde = visibles.find(m => cle(m) === vue.choisi) ?? retenus[0] ?? visibles[0];
      if (garde) selectionner(garde); else $('detail').replaceChildren();
    }
  }

  function selectionner(match) {
    const meme = vue.choisi === cle(match);
    vue.choisi = cle(match);
    for (const bouton of document.querySelectorAll('[data-cle]')) {
      if (bouton.dataset.cle === vue.choisi) bouton.setAttribute('aria-current', 'true'); else bouton.removeAttribute('aria-current');
    }
    const p = match.pronostic, {domicile, exterieur} = match.equipes;
    const valeur = v => v === null || v === undefined ? '–' : nombre.format(v);
    const duel = (texte, champ, moins) => {
      const a = domicile[champ], b = exterieur[champ], case_ = (x, y) => el('td', {}, el('span', {class: (moins ? x < y : x > y) ? 'mieux' : null}, valeur(x)));
      return el('tr', {}, case_(a, b), el('th', {scope: 'row'}, texte), case_(b, a));
    };
    const marches = match.marches.filter(m => m.texte !== p?.texte).map(m => el('div', {class: 'taux'}, el('span', {}, m.texte), el('b', {}, pct.format(m.chance))));
    $('detail').replaceChildren(...[
      verre(el('button', {type: 'button', class: 'fermer', 'aria-label': 'Fermer', clic: fermer}, dessin('M7 7l10 10M17 7L7 17'))),
      el('div', {class: 'barre'}, pays(match.div), match.championnat),
      el('div', {class: 'affiche'}, el('span', {}, blason(match.domicile), match.domicile), el('div', {class: 'tableau'}, scoreDe(match)?.buts && scoreDe(match).etat !== 'reporte' ? el('b', {}, scoreDe(match).buts.join(' – ')) : null, moment(match, scoreDe(match) ? 'span' : 'b')),
        el('span', {}, blason(match.exterieur), match.exterieur)),
      p ? el('div', {class: 'carte texte'}, el('div', {class: 'verdict'}, el('h2', {}, p.texte), note(p)), ...p.raisons.map(r => el('p', {}, r)),
          el('h3', {}, 'Le risque'), el('p', {}, p.risque), boutonSuivre(match, true))
        : el('div', {class: 'carte texte'}, el('h2', {}, 'Pas de pronostic'), el('p', {}, 'Ce match n’est pas assez clair.')),
      p ? blocCote(match) : null,
      el('div', {class: 'carte'}, el('h3', {}, 'Face à face'),
        el('table', {}, el('tbody', {}, el('tr', {}, el('td', {}, forme(domicile.forme)), el('th', {scope: 'row'}, 'Forme'), el('td', {}, forme(exterieur.forme))),
          duel('Points par match', 'points_match'), duel('Buts marqués', 'marques'), duel('Buts encaissés', 'encaisses', true), duel('Tirs cadrés', 'tirs_cadres')))),
      ...(marches.length ? [el('div', {class: 'carte'}, el('h3', {}, 'Autres possibilités'), ...marches.slice(0, 4),
        el('details', {}, el('summary', {}, 'Voir tout'), ...marches.slice(4)))] : [])].filter(Boolean));
    if (!meme) $('detail').scrollTop = 0;
  }
  function ouvrir(match, bouton) {
    selectionner(match);
    if (grandEcran.matches) return;
    retour = bouton;
    document.documentElement.classList.add('ouvert');
    $('voile').hidden = false;
    $('detail').setAttribute('role', 'dialog');
    $('detail').setAttribute('aria-modal', 'true');
    $('detail').focus({preventScroll: true});
  }
  function fermer() {
    if (!document.documentElement.classList.contains('ouvert')) return;
    document.documentElement.classList.remove('ouvert');
    $('voile').hidden = true;
    $('detail').removeAttribute('role');
    $('detail').removeAttribute('aria-modal');
    retour?.focus({preventScroll: true});
  }

  const taux = g => el('div', {class: 'taux'}, el('span', {}, g.nom), el('b', {}, pct.format(g.justes / g.total)));
  const moisLong = format({timeZone: 'UTC', month: 'long', year: 'numeric'});
  const cal = {jours: new Map(), mois: null, jour: null, lancement: null};

  // tout ce que l'IA avait annoncé sur ce match, du plus sûr au moins sûr, avec ce qui est vraiment passé
  let annonces = new Map(), marchesDirect = {};
  const NOMS = {1: '{d} gagne', 2: '{e} gagne', '1X': '{d} ne perd pas', X2: '{e} ne perd pas', 'O1.5': 'Plus de 1,5 but', 'O2.5': 'Plus de 2,5 buts', 'U2.5': 'Moins de 2,5 buts', 'U3.5': 'Moins de 3,5 buts',
    BTTS: 'Les deux équipes marquent', NO_BTTS: 'Une équipe ne marque pas', DOM_MARQUE: '{d} marque', EXT_MARQUE: '{e} marque', 'MT_O0.5': 'Au moins 1 but en 1re mi-temps'};
  const nommer = (m, d, e) => NOMS[m].replace('{d}', d).replace('{e}', e);
  function rangeeReglee(l) {
    const rangee = rangeeSimple(l), a = annonces.get(cle(l)), buts = l.score?.split('-').map(Number);
    if (!a || !buts) return rangee;
    const liste = Object.entries(a.chances).map(([m, chance]) => [m, chance, a.justes?.[m] ?? direct.verdict(m, buts)]).filter(x => x[2] !== null).sort((x, y) => y[1] - x[1]);
    return el('details', {class: 'marches-regles'}, el('summary', {'aria-label': `Voir tous les marchés de ${l.domicile} – ${l.exterieur}`}, rangee),
      el('p', {class: 'sous-titre'}, `Tous les marchés : ${liste.filter(x => x[1] >= .5 && x[2]).length} justes sur les ${liste.filter(x => x[1] >= .5).length} que l’IA croyait probables`),
      ...liste.map(([m, chance, juste]) => el('div', {class: 'taux'}, el('span', {}, nommer(m, l.domicile, l.exterieur)), el('span', {class: 'verdict-marche'}, pct.format(chance), el('b', {class: juste ? 'gagne' : 'perd'}, juste ? 'Passé' : 'Raté')))));
  }
  function carteMarches() {
    const liste = Object.entries(marchesDirect).filter(([, b]) => b.total).sort((a, b) => b[1].justes / b[1].total - a[1].justes / a[1].total);
    return liste.length ? el('details', {class: 'carte'}, el('summary', {}, 'Tous les marchés, en direct'), el('p', {class: 'sous-titre'}, 'Quand l’IA donnait 50 % ou plus. Un marché qui passe souvent est aussi payé moins cher.'),
      ...liste.map(([m, b]) => el('div', {class: 'taux'}, el('span', {}, nommer(m, 'L’équipe à domicile', 'L’équipe à l’extérieur'), el('small', {}, `${b.justes} sur ${b.total}, ${pct.format(b.prevu / b.total)} attendus`)), el('b', {}, pct.format(b.justes / b.total))))) : null;
  }
  function rangeeSimple(l) {
    const vif = l.juste === null ? direct.de(l) : null, choisie = CHOISIE[l.marche], buts = l.score?.split('-') ?? vif?.buts ?? ['', ''];
    return el('div', {class: 'match regle'},
      el('span', {class: 'equipes'}, ...[['dom', l.domicile], ['ext', l.exterieur]].map(([cote, nom], i) =>
        el('span', {class: choisie === cote ? 'equipe choisie' : 'equipe'}, blason(nom), el('span', {}, nom), el('b', {class: 'but'}, buts[i])))),
      el('span', {class: 'avis'}, el('b', {class: l.juste === null ? 'score' : l.juste ? 'score fort' : 'score rate'}, l.juste === null ? vif?.etat === 'direct' ? vif.minute : vif?.etat === 'reporte' ? 'Reporté' : 'À venir' : l.juste ? 'Juste' : 'Raté'),
        el('span', {}, VERBE[l.marche] ?? l.texte), l.cote ? el('span', {class: l.juste === null ? 'cote' : l.juste ? 'cote bonne' : 'cote perdue'}, l.juste === null ? deux.format(l.cote) : euros.format(gainDe(l))) : null));
  }
  function changerMois(pas) {
    const mois = [...cal.jours.keys()].map(c => c.slice(0, 7)).sort(), [a, m] = cal.mois.split('-').map(Number);
    const vise = new Date(Date.UTC(a, m - 1 + pas, 1)).toISOString().slice(0, 7);
    if (vise >= mois[0] && vise <= mois.at(-1)) defiler(['calendrier'], pas, () => { cal.mois = vise; choisirJour(); });
  }
  function calendrier() {
    const [annee, mois] = cal.mois.split('-').map(Number);
    const cles = [...cal.jours.keys()].sort(), premier = cles[0].slice(0, 7), dernier = cles.at(-1).slice(0, 7);
    const compte = liste => { const r = liste.filter(l => l.juste !== null); return [r.filter(l => l.juste).length, r.length]; };
    const vide = (new Date(Date.UTC(annee, mois - 1, 1)).getUTCDay() + 6) % 7, nombreJours = new Date(Date.UTC(annee, mois, 0)).getUTCDate();
    const cases = Array.from({length: nombreJours}, (_, i) => {
      const cleDuJour = `${cal.mois}-${String(i + 1).padStart(2, '0')}`, liste = cal.jours.get(cleDuJour);
      if (!liste) return el('span', {class: 'case'}, String(i + 1));
      const [justes, total] = compte(liste), part = justes / total;
      return el('button', {type: 'button', class: `case ${!total ? 'attente' : part >= .8 ? 'bon' : part >= .5 ? 'moyen' : 'mauvais'}`, 'aria-pressed': String(cleDuJour === cal.jour),
        'aria-label': `${jourLong.format(enDate(cleDuJour))}, ${total ? `${justes} justes sur ${total}` : `${liste.length} à venir`}`,
        clic: () => { cal.jour = cleDuJour; calendrier(); $('calendrier').querySelector('[aria-pressed=true]')?.focus({preventScroll: true}); }},
        String(i + 1), el('small', {}, total ? `${justes}/${total}` : String(liste.length)));
    });
    const [justes, total] = compte(cles.filter(c => c.startsWith(cal.mois)).flatMap(c => cal.jours.get(c)));
    const fleche = (sens, pas, bloque) => {
      const bouton = $(sens).cloneNode(true);
      bouton.removeAttribute('id');
      bouton.setAttribute('aria-label', pas < 0 ? 'Mois précédent' : 'Mois suivant');
      bouton.disabled = bloque;
      bouton.addEventListener('click', () => changerMois(pas));
      return bouton;
    };
    const duJour = cal.jours.get(cal.jour) ?? [];
    $('calendrier').replaceChildren(
      el('div', {class: 'carte'},
        el('div', {class: 'jour'}, fleche('avant', -1, cal.mois <= premier), el('p', {'aria-live': 'polite'}, majuscule(moisLong.format(enDate(`${cal.mois}-01`)))), fleche('apres', 1, cal.mois >= dernier)),
        el('div', {class: 'mois'}, ...['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(j => el('span', {class: 'initiale', 'aria-hidden': 'true'}, j)), ...Array.from({length: vide}, () => el('span')), ...cases),
        total ? el('p', {class: 'total'}, el('span', {}, `${justes} justes sur ${total}`), el('b', {}, pct.format(justes / total))) : null,
        ...(argentDu => argentDu.length ? [el('p', {class: 'total'}, el('span', {}, `${MISE} € sur chacun des ${argentDu.length} avec cote`), el('b', {class: argentDu.reduce((a, g) => a + g, 0) >= 0 ? 'gagne' : 'perd'}, euros.format(argentDu.reduce((a, g) => a + g, 0))))] : [])(cles.filter(c => c.startsWith(cal.mois)).flatMap(c => cal.jours.get(c)).map(gainDe).filter(g => g !== null))),
      ...(duJour.length ? [el('h2', {class: 'titre-jour'}, majuscule(jourLong.format(enDate(cal.jour))), el('small', {}, cal.jour < cal.lancement ? 'Matchs rejoués en test' : 'En direct')), ...parLigue(duJour, rangeeReglee)] : []));
  }
  // en changeant de mois, on ouvre le dernier jour déjà joué
  function choisirJour() {
    const duMois = [...cal.jours.keys()].filter(c => c.startsWith(cal.mois)).sort();
    cal.jour = duMois.filter(c => cal.jours.get(c).some(l => l.juste !== null)).at(-1) ?? duMois[0] ?? null;
    calendrier();
  }
  let caisse = null;
  // la même mise sur chaque pronostic : avoir raison ne suffit pas, il faut être assez payé
  function carteArgent() {
    if (!caisse?.test && !caisse?.direct) return null;
    const pour100 = b => 100 * b.gain / b.paris, ton = b => b.gain >= 0 ? 'gagne' : 'perd';
    const ligne = (nom, b) => b ? el('div', {class: 'taux'}, el('span', {}, nom, el('small', {}, `${b.justes} justes sur ${b.paris}, cote moyenne ${deux.format(b.cote)}`)), el('b', {class: ton(b)}, euros.format(pour100(b)))) : null;
    return el('div', {class: 'carte'}, el('h2', {class: 'ligue'}, 'Gain pour 100 € misés'), ...[ligne('En direct', caisse.direct), ligne('En test, tout jouer', caisse.test), ligne('En test, seulement au bon prix', caisse.test_bien_payes)].filter(Boolean));
  }
  function resultats(journal, fiabilite) {
    const entier = new Intl.NumberFormat('fr-FR');
    const somme = champ => fiabilite.saisons.reduce((total, g) => total + g[champ], 0);
    const annonce = {'sûr': 'Quand l’IA annonce 80 % ou plus', solide: 'Quand elle annonce 70 à 80 %'};
    const champs = ['date', 'championnat', 'div', 'domicile', 'exterieur', 'score', 'marche', 'texte', 'confiance', 'juste'];
    cal.lancement = journal.map(l => l.publie_le).sort()[0] ?? '9999';
    const rejoues = fiabilite.calendrier.map(l => Object.fromEntries(champs.map((c, i) => [c, l[i]]))).filter(l => l.date < cal.lancement).map(l => ({...l, cote: caisse?.cotes[cle(l)] ?? null}));
    cal.jours = new Map();
    for (const l of [...rejoues, ...journal]) cal.jours.set(l.date, [...(cal.jours.get(l.date) ?? []), l]);
    if (cal.jours.size && !cal.mois) {
      cal.mois = [...cal.jours].filter(([, liste]) => liste.some(l => l.juste !== null)).map(([c]) => c).sort().at(-1)?.slice(0, 7) ?? [...cal.jours.keys()].sort()[0].slice(0, 7);
      choisirJour();
    } else if (cal.jours.size) calendrier();
    const pli = (titre, contenu) => el('details', {class: 'carte'}, el('summary', {}, titre), ...contenu);
    $('bilan').replaceChildren(...[carteArgent(), carteMarches()].filter(Boolean),
      el('div', {class: 'carte'}, el('h2', {class: 'ligue'}, 'Toutes les saisons testées, depuis 2017'), el('div', {class: 'bloc'}, el('p', {class: 'grand'}, pct.format(somme('justes') / somme('total'))),
        el('p', {}, `${entier.format(somme('justes'))} justes sur ${entier.format(somme('total'))}`)), ...fiabilite.niveaux.map(g => taux({...g, nom: annonce[g.nom]}))),
      pli('Par type de pronostic', fiabilite.types.map(taux)),
      pli('Par saison', fiabilite.saisons.map(taux)),
      el('p', {class: 'note'}, 'L’IA ne connaît ni les blessures, ni les suspensions, ni les compositions.'));
  }

  // Tickets : les pronostics les plus sûrs d'une journée, réunis deux par deux. Style d'après dexter-st (uiverse.io), licence MIT, voir LICENCES.txt.
  let derniersBillets = null, billetVu = 0, retourne = false;
  function billets(...donneesBillets) {
    if (donneesBillets.length) derniersBillets = donneesBillets;
    if (!derniersBillets) return;
    const [liste, bilan] = derniersBillets, entier = new Intl.NumberFormat('fr-FR');
    const complets = liste.map(t => ({...t, paris: t.matchs.map(p => matchs.find(m => m.domicile === p.domicile && m.exterieur === p.exterieur)).filter(m => m?.pronostic)}))
      .filter(t => t.paris.length === t.matchs.length)
      .sort((a, b) => a.paris.some(commence) - b.paris.some(commence) || b.confiance - a.confiance);
    if (!complets.length) {
      $('tickets').replaceChildren(el('p', {class: 'carte vide'}, 'Pas de ticket assez sûr pour les prochains jours. Mieux vaut attendre.'));
      return;
    }
    const bilanBillet = t => {
      const sorts = t.paris.map(m => { const d = scoreDe(m); return d?.etat === 'fini' ? direct.verdict(m.pronostic.marche, d.buts) : null; });
      if (sorts.includes(false)) return el('p', {}, 'Ticket', el('b', {}, 'Perdu'));
      if (sorts.every(Boolean)) return el('p', {}, 'Ticket', el('b', {}, 'Gagné'));
      return el('p', {}, t.paris.some(commence) ? 'En cours' : 'Confiance', el('b', {}, pct.format(t.confiance)));
    };
    // deux moitiés détachables, une par match, aux couleurs de l'équipe choisie
    const moitie = (t, m, haut) => {
      const cote = CHOISIE[m.pronostic.marche], choisie = cote === 'ext' ? m.exterieur : m.domicile, autre = cote === 'ext' ? m.domicile : m.exterieur;
      return habiller(el('div', {class: `moitie ${haut ? 'haut' : 'bas'}`}, el('i', {class: 'motif', 'aria-hidden': 'true'}), el('i', {class: 'holo', 'aria-hidden': 'true'}, el('u')), el('i', {class: 'eclat', 'aria-hidden': 'true'}, el('u')), el('i', {class: 'grain', 'aria-hidden': 'true'}),
        haut ? el('div', {class: 'entete'}, el('span', {}, 'Ticket'), el('p', {}, majuscule(jourLong.format(enDate(m.jour))))) : null,
        el('div', {class: 'pari'}, blason(choisie, true), el('div', {}, el('h2', {}, m.pronostic.texte),
          el('p', {}, `${cote ? `Contre ${autre}` : `${m.domicile} – ${m.exterieur}`}, ${(d => d?.etat === 'fini' || d?.etat === 'direct' ? `${d.buts.join('–')}${d.minute && d.etat === 'direct' ? `, ${d.minute}` : ''}` : m.instant ? heure.format(m.instant) : 'heure à fixer')(scoreDe(m))}`))),
        haut ? null : el('div', {class: 'pied'}, bilanBillet(t), el('span', {class: 'code', 'aria-hidden': 'true'}))), choisie);
    };
    const fiches = complets.map((t, i) => {
      const moities = t.paris.map((m, k) => moitie(t, m, k === 0));
      return el('article', {class: 'billet', 'aria-label': `Ticket ${i + 1} sur ${complets.length}`}, el('div', {class: 'devant'}, ...moities), dosDeTicket(moities.map(teinte)));
    });
    const scene = el('div', {class: 'scene', tabindex: 0, role: 'group', 'aria-label': 'Tickets : glisse pour changer, touche pour retourner'}, ...fiches);
    const points = complets.map((_, i) => el('button', {type: 'button', 'aria-label': `Voir le ticket ${i + 1}`, clic: () => manege.aller(i)}));
    const suivre = el('button', {type: 'button', class: 'suivre large'}, caseACocher(), el('span'));
    const complet = () => complets[billetVu].paris.every(suivi);
    const etat = () => { suivre.setAttribute('aria-pressed', String(complet())); suivre.disabled = complets[billetVu].paris.some(commence); suivre.lastChild.textContent = complet() ? 'Paris suivis' : suivre.disabled ? 'Matchs commencés' : `Suivre ces ${complets[billetVu].paris.length} paris`; };
    suivre.addEventListener('click', () => { const cible = !complet(); for (const m of complets[billetVu].paris) if (Boolean(suivi(m)) !== cible) basculer(m); etat(); });
    const coteTicket = el('p', {class: 'cote-ticket'});
    const montrerBillet = i => {
      billetVu = i;
      const c = complets[i].paris.map(m => m.pronostic.cote), totale = c.every(Boolean) ? c.reduce((a, x) => a * x, 1) : null;
      coteTicket.textContent = totale ? `Cote totale ${deux.format(totale)}. Il faudrait au moins ${deux.format(Math.ceil(100 / complets[i].confiance) / 100)}.` : 'Cote pas encore connue.';
      fiches.forEach((f, k) => { f.classList.toggle('net', k === i); f.setAttribute('aria-hidden', String(k !== i)); points[k].setAttribute('aria-current', String(k === i)); });
      etat();
    };
    $('tickets').replaceChildren(scene, el('div', {class: 'points', hidden: complets.length < 2}, ...points),
      el('div', {class: 'sous-billet'}, suivre,
        bilan?.total ? el('p', {}, `En test depuis 2017 : ${entier.format(bilan.justes)} tickets gagnants sur ${entier.format(bilan.total)}, soit ${pct.format(bilan.justes / bilan.total)}.`) : null,
        coteTicket, el('p', {}, 'Un seul match raté et le ticket est perdu.')));
    montrerBillet(Math.min(billetVu, complets.length - 1));
    const manege = orbite(scene, fiches, {depart: billetVu, retourne, surChange: i => { montrerBillet(i); window.vibrer?.(); }, surRetour: oui => { retourne = oui; }});
  }

  // Tickets risqués : deux vainqueurs, cote totale d'au moins 2.
  let risques = null;
  function afficherRisques() {
    const etat = p => { const d = direct.de(p); return p.juste !== null ? p.juste : d?.etat === 'fini' ? direct.verdict(p.marche, d.buts) : null; };
    const bilan = (nom, b) => { const g = 100 * b.gain / b.paris; return el('div', {class: 'taux'}, el('span', {}, nom, el('small', {}, `${new Intl.NumberFormat('fr-FR').format(b.justes)} passé${b.justes > 1 ? 's' : ''} sur ${new Intl.NumberFormat('fr-FR').format(b.paris)}, cote moyenne ${deux.format(b.cote)}`)), el('b', {class: g >= 0 ? 'gagne' : 'perd'}, euros.format(g))); };
    const pari = p => {
      const choisie = p.marche === '2' ? p.exterieur : p.domicile, autre = p.marche === '2' ? p.domicile : p.exterieur, d = direct.de(p), sort = etat(p), instant = p.coup_d_envoi && new Date(p.coup_d_envoi);
      const score = p.score?.replace('-', '–') ?? (d?.buts && d.etat !== 'reporte' ? d.buts.join('–') : null);
      return el('div', {class: 'pari-risque'}, blason(choisie), el('div', {}, el('h3', {}, p.texte), el('p', {}, `${['1', '2'].includes(p.marche) ? `Contre ${autre}` : `${p.domicile} – ${p.exterieur}`}, ${d?.etat === 'reporte' ? 'reporté' : score ? `${score}${d?.etat === 'direct' ? `, ${d.minute}` : ''}` : instant ? heure.format(instant) : 'heure à fixer'}`)),
        sort === null ? el('b', {class: 'score'}, `${p.estimee ? '≈ ' : ''}${deux.format(p.cote)}`) : el('b', {class: sort ? 'score fort' : 'score rate'}, sort ? 'Juste' : 'Raté'));
    };
    const ticket = t => {
      const sorts = t.paris.map(etat), sort = sorts.includes(false) ? false : sorts.every(Boolean) ? true : null;
      return el('article', {class: 'carte risque'}, el('h2', {class: 'ligue'}, el('span', {}, `${t.genre === 'melange' ? 'Mélange' : 'Vainqueurs'}, ${jourLong.format(enDate(t.date))}`), sort === null ? null : el('b', {class: sort ? 'gagne' : 'perd'}, sort ? 'Gagné' : 'Perdu')),
        el('div', {class: 'entete-risque'}, el('div', {}, el('span', {}, t.paris.some(p => p.estimee) ? 'Cote estimée' : 'Cote totale'), el('b', {}, deux.format(t.cote))), el('div', {}, el('span', {}, 'Chances'), el('b', {}, pct.format(t.chance))), el('div', {}, el('span', {}, sort === null ? `Gain pour ${MISE} €` : `Pour ${MISE} €`), el('b', {class: sort === false ? 'perd' : 'gagne'}, euros.format(sort === false ? -MISE : MISE * (t.cote - 1))))), ...t.paris.map(pari));
    };
    const jour = cleJour.format(new Date()), liste = risques?.tickets ?? [], venir = liste.filter(t => t.date >= jour), passes = liste.filter(t => t.date < jour).reverse();
    $('risques').replaceChildren(
      el('p', {class: 'explique'}, 'Deux paris, cote totale d’au moins 2 : chaque jour, un ticket de vainqueurs et un qui mélange les marchés. Ils ratent plus souvent qu’ils ne passent.'),
      ...(venir.length ? venir.map(ticket) : [el('p', {class: 'carte vide'}, 'Pas de ticket risqué pour les deux prochains jours.')]),
      ...(risques?.test ? [el('div', {class: 'carte'}, el('h2', {class: 'ligue'}, 'Gain pour 100 € misés'), ...[['vainqueurs', 'Vainqueurs'], ['melange', 'Mélange']].flatMap(([g, nom]) => [
        ...(risques.direct?.[g] ? [bilan(`${nom}, en direct`, risques.direct[g])] : []), ...(risques.test[g] ? [bilan(`${nom}, en test depuis 2015`, risques.test[g])] : [])]))] : []),
      ...(passes.length ? [el('details', {class: 'carte'}, el('summary', {}, `Tickets passés (${passes.length})`), ...passes.slice(0, 30).map(ticket))] : []));
  }

  // Profil : pseudo, photo, historique et réglages, tout reste dans ce navigateur.
  const VIDE = {pseudo: '', photo: ''};
  let identite = garde.lire('profil', VIDE), edition = null, filtre = 'tous', effacer = false;
  const zoneFiltres = el('div', {class: 'ligues', role: 'group', 'aria-label': 'Filtrer mes paris'});
  const avatar = photo => photo ? el('img', {class: 'avatar', src: photo, alt: ''}) : el('span', {class: 'avatar'}, dessin('M12 12.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c.8-3.800 3.700-5.500 7.500-5.500s6.700 1.700 7.500 5.500'));
  async function reduire(fichier) {
    const image = await createImageBitmap(fichier), cote = Math.min(image.width, image.height), toile = el('canvas', {width: 256, height: 256});
    toile.getContext('2d').drawImage(image, (image.width - cote) / 2, (image.height - cote) / 2, cote, cote, 0, 0, 256, 256);
    return toile.toDataURL('image/jpeg', .85);
  }
  function fiche(message = '') {
    if (!edition) {
      $('fiche').replaceChildren(el('div', {class: 'carte identite'}, avatar(identite.photo),
        el('div', {}, el('h2', {}, identite.pseudo || 'Invité'), el('p', {}, identite.pseudo ? 'Profil gardé sur cet appareil' : 'Crée ton profil avec un pseudo et une photo')),
        el('button', {type: 'button', class: 'bouton', clic: () => { edition = {...identite}; fiche(); $('pseudo').focus(); }}, identite.pseudo ? 'Modifier' : 'Créer')));
      return;
    }
    const choisir = async evenement => {
      const [fichier] = evenement.target.files;
      if (!fichier) return;
      edition.pseudo = $('pseudo').value;
      try { edition.photo = await reduire(fichier); fiche(); } catch { fiche('Cette image ne peut pas être lue. Essaie une photo JPG ou PNG.'); }
    };
    const enregistrer = evenement => {
      evenement.preventDefault();
      const pseudo = $('pseudo').value.trim();
      if (!pseudo) { edition.pseudo = ''; fiche('Écris un pseudo pour enregistrer.'); $('pseudo').focus(); return; }
      identite = {pseudo, photo: edition.photo};
      const garde_ = garde.ecrire('profil', identite);
      edition = null;
      fiche();
      if (!garde_) $('fiche').querySelector('p').textContent = 'Ce navigateur bloque l’enregistrement : le profil disparaîtra à la fermeture';
    };
    const champ = el('input', {id: 'pseudo', type: 'text', maxlength: 20, autocomplete: 'nickname', placeholder: 'Ton pseudo', 'aria-label': 'Pseudo'});
    champ.value = edition.pseudo;
    const photo = el('input', {type: 'file', accept: 'image/*', class: 'cache', id: 'photo'});
    photo.addEventListener('change', choisir);
    const formulaire = el('form', {class: 'carte edition'}, el('div', {class: 'portrait'}, avatar(edition.photo), photo, el('label', {for: 'photo', class: 'bouton'}, edition.photo ? 'Changer la photo' : 'Ajouter une photo')),
      champ, message ? el('p', {class: 'alerte', role: 'alert'}, message) : null,
      el('div', {class: 'actions'}, el('button', {type: 'button', class: 'bouton', clic: () => { edition = null; fiche(); }}, identite.pseudo ? 'Annuler' : 'Rester invité'), el('button', {type: 'submit', class: 'bouton plein'}, 'Enregistrer')));
    formulaire.addEventListener('submit', enregistrer);
    $('fiche').replaceChildren(formulaire);
  }
  // les résultats arrivent du journal ; une fois connus, ils sont gardés avec le pari
  function regler(journal) {
    let change = false;
    for (const s of suivis) {
      const l = s.juste === null && journal.find(j => j.domicile === s.domicile && j.exterieur === s.exterieur && j.marche === s.marche && Math.abs(enDate(j.date) - enDate(s.date)) <= 864e5);
      if (l && l.juste !== null) { s.juste = l.juste; s.score = l.score; change = true; }
    }
    if (change) garde.ecrire('suivis', suivis);
  }
  function profil() {
    if (!edition) fiche();
    const regles = suivis.filter(s => s.juste !== null), justes = regles.filter(s => s.juste).length;
    const FILTRES = {tous: ['Tous', () => true], attente: ['En attente', s => s.juste === null], justes: ['Justes', s => s.juste === true], rates: ['Ratés', s => s.juste === false]};
    const liste = suivis.filter(FILTRES[filtre][1]).sort((a, b) => b.date.localeCompare(a.date));
    const chiffre = (valeur, texte) => el('div', {}, el('b', {}, valeur), el('span', {}, texte));
    $('suivis').replaceChildren(
      el('div', {class: 'carte'}, el('div', {class: 'chiffres'}, chiffre(regles.length ? pct.format(justes / regles.length) : '–', 'Réussite'), chiffre(String(justes), 'Justes'),
        chiffre(String(regles.length - justes), 'Ratés'), chiffre(String(suivis.length - regles.length), 'En attente')),
        suivis.length ? zoneFiltres : null),
      ...(liste.length ? [...new Set(liste.map(s => s.date))].map(date => el('div', {class: 'carte'}, el('h2', {class: 'ligue'}, majuscule(jourLong.format(enDate(date)))), ...liste.filter(s => s.date === date).map(rangeeReglee)))
        : [el('p', {class: 'carte vide'}, suivis.length ? 'Aucun pari ici pour le moment.' : 'Coche la case à côté d’un pari pour le suivre. Tu le retrouveras ici avec son résultat.')]));
    if (suivis.length) onglets(zoneFiltres, Object.entries(FILTRES).map(([nom, [texte, test]]) => [nom, texte, suivis.filter(test).length]), filtre, nom => { filtre = nom; profil(); });
    const theme = garde.lire('theme', 'auto');
    $('reglages').replaceChildren(el('div', {class: 'carte'}, el('h2', {class: 'ligue'}, 'Réglages'),
      el('div', {class: 'reglage'}, el('span', {}, 'Apparence'), el('div', {class: 'segments', role: 'group', 'aria-label': 'Apparence'}, ...[['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']].map(([valeur, texte]) =>
        el('button', {type: 'button', 'aria-pressed': String(valeur === theme), clic: () => { garde.ecrire('theme', valeur); appliquerTheme(valeur); redessiner(); }}, texte)))),
      el('div', {class: 'reglage'}, el('span', {}, effacer ? 'Tout effacer pour de bon ?' : 'Profil et historique'), el('div', {class: 'actions'},
        effacer ? el('button', {type: 'button', class: 'bouton', clic: () => { effacer = false; profil(); }}, 'Non') : null,
        el('button', {type: 'button', class: 'bouton danger', clic: () => {
          if (effacer) { suivis = []; identite = VIDE; edition = null; garde.ecrire('suivis', suivis); garde.ecrire('profil', identite); filtre = 'tous'; }
          effacer = !effacer;
          redessiner();
        }}, effacer ? 'Oui, effacer' : 'Effacer')))));
  }
  function redessiner() {
    if (donnees) afficher();
    if (cal.jours.size) calendrier();
    billets();
    afficherRisques();
    profil();
  }

  // Direct : une lecture par minute quand un match suivi par l'application se joue, sinon rien.
  let registre = [], bilanSaisons = null;
  const aSurveiller = () => [...matchs.filter(m => !m.score), ...(risques?.tickets ?? []).flatMap(t => t.paris).filter(p => p.juste === null && p.coup_d_envoi).map(p => ({...p, instant: new Date(p.coup_d_envoi)}))];
  function reporterScores() {
    for (const l of registre) {
      const d = l.juste === null && direct.de(l);
      if (d && d.etat === 'fini') { l.score = d.buts.join('-'); l.juste = direct.verdict(l.marche, d.buts); }
    }
    regler(registre);
  }
  async function suivreLeDirect() {
    if (document.hidden || !bilanSaisons || !await direct.lire(direct.aSuivre(aSurveiller()))) return;
    reporterScores();
    afficher();
    resultats(registre, bilanSaisons);
    afficherRisques();
    billets();
    profil();
  }

  const VUES = ['matchs', 'ticket', 'risque', 'resultats', 'profil'];
  function montrer(nom) {
    fermer();
    for (const section of VUES) $(section).hidden = section !== nom;
    for (const bouton of document.querySelectorAll('[data-vue]')) {
      if (bouton.dataset.vue === nom) bouton.setAttribute('aria-current', 'page'); else bouton.removeAttribute('aria-current');
    }
    document.body.classList.toggle('seul', nom !== 'matchs');
    if (nom === 'ticket') billets();
    document.querySelector('.onglets').style.setProperty('--rang', VUES.indexOf(nom));
    scrollTo(0, 0);
  }

  // ouvert par double-clic, le navigateur interdit fetch : les mêmes données arrivent par un script
  const copieLocale = () => new Promise((fini, echec) => {
    const script = el('script', {src: 'data/local.js'});
    script.onload = () => fini(window.DONNEES);
    script.onerror = echec;
    document.head.append(script);
  });
  const lire = async nom => {
    if (location.protocol === 'file:') return (window.DONNEES ?? await copieLocale())[nom];
    const reponse = await fetch(`data/${nom}.json`, {cache: 'no-cache'});
    if (!reponse.ok) throw new Error(nom);
    return reponse.json();
  };
  // Si une version plus récente est en ligne, on la prend tout de suite (une seule tentative par version).
  async function verifierVersion() {
    const version = texte => texte.match(/app\.js\?v=(\w+)/)?.[1], actuelle = version(document.documentElement.outerHTML);
    if (!actuelle || !location.protocol.startsWith('http')) return;
    try {
      const enLigne = version(await (await fetch('./', {cache: 'no-cache'})).text());
      if (!enLigne || enLigne === actuelle || garde.lire('version-essayee', '') === enLigne) return;
      if (!garde.ecrire('version-essayee', enLigne)) return;
      await fetch('./', {cache: 'reload'});
      location.reload();
    } catch { /* hors ligne */ }
  }
  async function charger() {
    try {
      const [pronostics, journal, fiabilite, argent] = await Promise.all([lire('pronostics'), lire('journal'), lire('fiabilite'), lire('argent').catch(() => null)]);
      const suivi = await lire('marches').catch(() => null);
      annonces = new Map((suivi?.matchs ?? []).map(l => [cle(l), l]));
      marchesDirect = suivi?.marches ?? {};
      risques = await lire('risque').catch(() => null);
      caisse = argent;
      donnees = pronostics;
      matchs = pronostics.matchs.map(m => {
        const instant = m.coup_d_envoi ? new Date(m.coup_d_envoi) : null;
        return {...m, instant, jour: instant ? cleJour.format(instant) : m.date};
      }).filter(m => m.jour >= cleJour.format(new Date()));
      const instant = await lire('heure').then(h => new Date(h.instant), () => null);
      $('etat').textContent = `Analyse de l’IA : ${dateCourte.format(instant ?? enDate(donnees.mis_a_jour))}${instant ? ` à ${heure.format(instant)}` : ''}`;
      const age = Math.floor((enDate(cleJour.format(new Date())) - enDate(donnees.mis_a_jour)) / 864e5);
      $('retard').hidden = age < 2;
      $('retard').textContent = `Pronostics pas à jour depuis ${age} jours. Ne t’y fie pas pour l’instant.`;
      registre = journal;
      bilanSaisons = fiabilite;
      await direct.lire(direct.aSuivre(aSurveiller()));
      reporterScores();
      afficher();
      resultats(journal, fiabilite);
      billets(pronostics.tickets ?? [], fiabilite.tickets);
      afficherRisques();
      profil();
    } catch (erreur) {
      console.error(erreur);
      $('etat').textContent = matchs.length ? 'Hors ligne : derniers pronostics connus.' : 'Pronostics injoignables. Vérifie la connexion puis rouvre l’application.';
    }
  }

  for (const bouton of document.querySelectorAll('[data-vue]')) bouton.addEventListener('click', () => montrer(bouton.dataset.vue));
  $('voile').addEventListener('click', fermer);
  balayage($('matchs'), changerJour);
  balayage($('calendrier'), pas => { if (cal.jours.size) changerMois(pas); });
  addEventListener('keydown', evenement => {
    if (evenement.key === 'Escape') fermer();
    if (evenement.key === 'Tab' && document.documentElement.classList.contains('ouvert')) { evenement.preventDefault(); $('detail').querySelector('.fermer').focus(); }
    if (['ArrowDown', 'ArrowUp'].includes(evenement.key) && document.activeElement?.dataset.cle) {
      const tous = [...document.querySelectorAll('[data-cle]')].filter(b => b.offsetParent);
      const suivant = tous[tous.indexOf(document.activeElement) + (evenement.key === 'ArrowDown' ? 1 : -1)];
      if (suivant) { evenement.preventDefault(); suivant.focus(); if (grandEcran.matches) suivant.click(); }
    }
  });
  grandEcran.addEventListener('change', () => { fermer(); if (donnees) afficher(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { charger(); verifierVersion(); } });
  verifierVersion();
  setInterval(suivreLeDirect, 6e4);
  setInterval(() => { if (!document.hidden) charger(); }, 9e5);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { appliquerTheme(garde.lire('theme', 'auto')); redessiner(); });
  profil();
  charger();
}
