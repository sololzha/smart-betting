'use strict';
// Couleurs des clubs : [principale, seconde, motif]. Motif « v » : rayures, « h » : cerceaux, dans la seconde couleur.
{
  const [N, B, R, J, O, V] = ['#1b1d22', '#ffffff', '#d8202f', '#ffd21f', '#f47b20', '#0b8a4b'];
  const [BLEU, MARINE, CIEL, BORDEAUX, VIOLET, ROSE] = ['#1650b8', '#16264f', '#7cbcec', '#7a1e35', '#5b2d8c', '#f0a3bd'];
  const COULEURS = {
    // Angleterre
    'Arsenal': [R, B], 'Aston Villa': [BORDEAUX, CIEL], 'Bournemouth': [R, N, 'v'], 'Brentford': [R, B, 'v'], 'Brighton': [BLEU, B, 'v'],
    'Chelsea': [BLEU, BLEU], 'Coventry': [CIEL, CIEL], 'Crystal Palace': [BLEU, R, 'v'], 'Everton': [BLEU, B], 'Fulham': [B, N],
    'Hull': [O, N, 'v'], 'Ipswich': [BLEU, B], 'Leeds': [B, B], 'Liverpool': [R, R], 'Man City': [CIEL, B], 'Man United': [R, N],
    'Newcastle': [N, B, 'v'], "Nott'm Forest": [R, B], 'Sunderland': [R, B, 'v'], 'Tottenham': [B, MARINE],
    'Birmingham': [BLEU, B], 'Blackburn': [BLEU, B], 'Bolton': [B, MARINE], 'Bristol City': [R, R], 'Burnley': [BORDEAUX, CIEL],
    'Cardiff': [BLEU, BLEU], 'Charlton': [R, B], 'Derby': [B, N], 'Lincoln': [R, B, 'v'], 'Middlesbrough': [R, B], 'Millwall': [MARINE, B],
    'Norwich': [J, V], 'Portsmouth': [BLEU, B], 'Preston': [B, MARINE], 'QPR': [BLEU, B, 'h'], 'Sheffield United': [R, B, 'v'],
    'Southampton': [R, B, 'v'], 'Stoke': [R, B, 'v'], 'Swansea': [B, B], 'Watford': [J, N], 'West Brom': [MARINE, B, 'v'],
    'West Ham': [BORDEAUX, CIEL], 'Wolves': ['#f9a61a', N], 'Wrexham': [R, B],
    // France
    'Angers': [N, B, 'v'], 'Auxerre': [B, BLEU], 'Brest': [R, B], 'Le Havre': [CIEL, MARINE], 'Le Mans': [R, J], 'Lens': [R, J, 'v'],
    'Lille': [R, MARINE], 'Lorient': [O, N], 'Lyon': [B, BLEU], 'Marseille': [B, CIEL], 'Monaco': [R, B], 'Nice': [R, N, 'v'],
    'Paris FC': [MARINE, MARINE], 'Paris SG': [MARINE, R], 'Rennes': [R, N], 'Strasbourg': [BLEU, B], 'Toulouse': [VIOLET, B], 'Troyes': [BLEU, B],
    'Annecy': [R, B], 'Boulogne': [R, N], 'Clermont': [R, BLEU], 'Dijon': [R, B], 'Dunkerque': [BLEU, B], 'Grenoble': [BLEU, B],
    'Guingamp': [R, N], 'Laval': [O, N], 'Metz': [BORDEAUX, B], 'Montpellier': [MARINE, O], 'Nancy': [R, B], 'Nantes': [J, V],
    'Pau FC': [J, BLEU], 'Red Star': [V, B], 'Reims': [R, B], 'Rodez': [R, J], 'Sochaux': [J, MARINE], 'St Etienne': [V, V],
    // Espagne
    'Alaves': [BLEU, B, 'v'], 'Ath Bilbao': [R, B, 'v'], 'Ath Madrid': [R, B, 'v'], 'Barcelona': ['#1d3f94', '#a5123f', 'v'], 'Betis': [V, B, 'v'],
    'Celta': [CIEL, CIEL], 'Elche': [B, V], 'Espanol': [BLEU, B, 'v'], 'Getafe': [BLEU, BLEU], 'La Coruna': [BLEU, B, 'v'],
    'Levante': [BLEU, BORDEAUX, 'v'], 'Malaga': [CIEL, B, 'v'], 'Osasuna': [R, MARINE], 'Real Madrid': [B, B], 'Santander': [B, N],
    'Sevilla': [B, R], 'Sociedad': [BLEU, B, 'v'], 'Valencia': [B, N], 'Vallecano': [B, R], 'Villarreal': [J, J],
    'Albacete': [B, B], 'Almeria': [R, B, 'v'], 'Andorra': [BLEU, J], 'Cadiz': [J, BLEU], 'Castellon': [N, B, 'v'], 'Celta B': [CIEL, CIEL],
    'Cordoba': [V, B, 'v'], 'Eibar': [BORDEAUX, BLEU, 'v'], 'Girona': [R, B, 'v'], 'Granada': [R, B, 'h'], 'Las Palmas': [J, BLEU],
    'Leganes': [BLEU, B, 'v'], 'Mallorca': [R, N], 'Oviedo': [BLEU, BLEU], 'Sociedad B': [BLEU, B, 'v'], 'Sp Gijon': [R, B, 'v'],
    'Tenerife': [B, BLEU], 'Valladolid': [VIOLET, B, 'v'],
    // Italie
    'Atalanta': [BLEU, N, 'v'], 'Bologna': [R, MARINE, 'v'], 'Cagliari': [R, MARINE], 'Como': [BLEU, BLEU], 'Fiorentina': [VIOLET, VIOLET],
    'Frosinone': [J, BLEU], 'Genoa': [R, MARINE], 'Inter': [BLEU, N, 'v'], 'Juventus': [N, B, 'v'], 'Lazio': [CIEL, B], 'Lecce': [J, R, 'v'],
    'Milan': [R, N, 'v'], 'Monza': [R, B], 'Napoli': ['#2a9ae0', B], 'Parma': [B, N], 'Roma': [BORDEAUX, '#f3a01c'], 'Sassuolo': [V, N, 'v'],
    'Torino': [BORDEAUX, BORDEAUX], 'Udinese': [B, N, 'v'], 'Venezia': [N, O], 'Ascoli': [N, B, 'v'], 'Avellino': [V, V], 'Benevento': [J, R, 'v'],
    'Carrarese': [CIEL, B], 'Catanzaro': [J, R], 'Cesena': [B, N], 'Cremonese': [R, '#8b8f98', 'v'], 'Empoli': [BLEU, BLEU],
    'Juve Stabia': [J, BLEU], 'Mantova': [B, R], 'Modena': [J, BLEU], 'Padova': [B, R], 'Palermo': [ROSE, N], 'Pisa': [BLEU, N, 'v'],
    'Sampdoria': [BLEU, B], 'Sudtirol': [B, R], 'Verona': [BLEU, J], 'Vicenza': [R, B, 'v'], 'Virtus Entella': [CIEL, B],
    // Allemagne
    'Augsburg': [B, R], 'Bayern Munich': [R, R], 'Dortmund': [J, N], 'Ein Frankfurt': [N, R], 'Elversberg': [B, N], 'FC Koln': [B, R],
    'Freiburg': [R, N], 'Hamburg': [B, R], 'Hoffenheim': [BLEU, BLEU], 'Leverkusen': [R, N], "M'gladbach": [B, N], 'Mainz': [R, B],
    'Paderborn': [BLEU, N], 'RB Leipzig': [B, R], 'Schalke 04': [BLEU, B], 'Stuttgart': [B, R], 'Union Berlin': [R, B], 'Werder Bremen': [V, B],
    'Bielefeld': [BLEU, N], 'Bochum': [BLEU, B], 'Braunschweig': [J, BLEU], 'Cottbus': [R, B], 'Darmstadt': [BLEU, B], 'Dresden': [J, N],
    'Greuther Furth': [B, V, 'h'], 'Hannover': [R, N], 'Heidenheim': [R, BLEU], 'Hertha': [BLEU, B, 'v'], 'Holstein Kiel': [BLEU, B],
    'Kaiserslautern': [R, R], 'Karlsruhe': [BLEU, B], 'Magdeburg': [BLEU, B], 'Nurnberg': [BORDEAUX, N], 'Osnabruck': [VIOLET, B],
    'St Pauli': ['#5b3a26', B], 'Wolfsburg': ['#58ab27', B],
    // League One
    'AFC Wimbledon': [BLEU, J], 'Barnsley': [R, B], 'Blackpool': [O, B], 'Bradford': [BORDEAUX, J, 'v'], 'Bromley': [B, N], 'Burton': [J, N],
    'Cambridge': [J, N], 'Doncaster': [R, B, 'h'], 'Huddersfield': [BLEU, B, 'v'], 'Leicester': [BLEU, B], 'Leyton Orient': [R, B], 'Luton': [O, MARINE],
    'Mansfield': [J, BLEU], 'Milton Keynes Dons': [B, N], 'Notts County': [N, B, 'v'], 'Oxford': [J, MARINE], 'Peterboro': [BLEU, B], 'Plymouth': [V, B],
    'Reading': [BLEU, B, 'h'], 'Sheffield Weds': [BLEU, B, 'v'], 'Stevenage': [R, B], 'Stockport': [BLEU, B], 'Wigan': [BLEU, B, 'v'], 'Wycombe': [CIEL, MARINE],
    // Pays-Bas, Belgique, Portugal, Turquie, Écosse
    'AZ Alkmaar': [R, B], 'Twente': [R, B], 'Utrecht': [R, B], 'Groningen': [V, B], 'Heerenveen': [BLEU, B, 'v'], 'Nijmegen': [R, V], 'Zwolle': [BLEU, B],
    'Sparta Rotterdam': [R, B, 'v'], 'Go Ahead Eagles': [R, J], 'For Sittard': [J, V], 'Excelsior': [N, R], 'Willem II': [R, B], 'Den Haag': [J, V], 'Cambuur': [J, BLEU], 'Telstar': [B, N],
    'Antwerp': [R, B], 'Gent': [BLEU, B], 'Charleroi': [N, B, 'v'], 'St. Gilloise': [J, BLEU], 'Mechelen': [J, R, 'v'], 'Westerlo': [J, BLEU], 'Cercle Brugge': [V, N],
    'St Truiden': [J, BLEU], 'Oud-Heverlee Leuven': [B, N], 'Waregem': [R, V], 'Beveren': [J, BLEU], 'Lommel SK': [V, B], 'Kortrijk': [R, B],
    'Guimaraes': [B, N], 'Santa Clara': [R, B], 'Rio Ave': [V, B, 'v'], 'Famalicao': [B, BLEU], 'Gil Vicente': [R, BLEU], 'Estoril': [J, BLEU], 'Moreirense': [V, B],
    'Arouca': [J, BLEU], 'Casa Pia': [N, B], 'Nacional': [N, B, 'v'], 'Maritimo': [V, R, 'v'], 'Alverca': [R, BLEU], 'Estrela': [R, V, 'v'], 'Academico Viseu': [N, B],
    'Konyaspor': [V, B], 'Samsunspor': [R, B], 'Goztep': [J, R], 'Kasimpasa': [BLEU, B], 'Alanyaspor': [O, V], 'Rizespor': [V, BLEU], 'Kocaelispor': [V, N], 'Eyupspor': [VIOLET, J],
    'Buyuksehyr': [O, MARINE], 'Gaziantep': [R, N], 'Genclerbirligi': [R, N],
    'Dundee': [MARINE, B], 'Dundee United': [O, N], 'Kilmarnock': [BLEU, B, 'v'], 'Motherwell': ['#f5a81c', BORDEAUX], 'St Mirren': [N, B, 'v'], 'Falkirk': [MARINE, B], 'St Johnstone': [BLEU, B],
    'Ajax': [B, R], 'PSV Eindhoven': [R, B, 'v'], 'Feyenoord': [R, B], 'Anderlecht': [VIOLET, B], 'Club Brugge': [BLEU, N, 'v'], 'Genk': [BLEU, B],
    'Standard': [R, B], 'Benfica': [R, B], 'Porto': [BLEU, B, 'v'], 'Sp Lisbon': [V, B, 'h'], 'Sp Braga': [R, B],
    'Besiktas': [B, N], 'Fenerbahce': [J, MARINE, 'v'], 'Galatasaray': ['#a8142b', '#f9a61a'], 'Trabzonspor': [BORDEAUX, CIEL, 'v'],
    'Celtic': [V, B, 'h'], 'Rangers': [BLEU, B], 'Aberdeen': [R, R], 'Hibernian': [V, B], 'Hearts': [BORDEAUX, B]
  };
  const SVG = 'http://www.w3.org/2000/svg';
  const forme = (nom, attributs) => {
    const noeud = document.createElementNS(SVG, nom);
    for (const [cle, valeur] of Object.entries(attributs)) noeud.setAttribute(cle, valeur);
    return noeud;
  };
  const pastille = club => {
    const svg = forme('svg', {viewBox: '0 0 32 32', class: 'blason', 'aria-hidden': 'true'});
    const [une, deux, motif] = COULEURS[club] ?? ['#7b7f87', '#7b7f87'];
    if (motif) {
      svg.append(forme('circle', {cx: 16, cy: 16, r: 16, fill: une}));
      // rayures coupées aux bords du cercle
      svg.append(forme('path', {fill: deux, d: 'M13.5 .2v31.6a16 16 0 0 1-5-1.7V1.900a16 16 0 0 1 5-1.700zM18.5 .2a16 16 0 0 1 5 1.700v28.200a16 16 0 0 1-5 1.700z', transform: motif === 'h' ? 'rotate(90 16 16)' : ''}));
    } else {
      svg.append(forme('circle', {cx: 16, cy: 16, r: 16, fill: deux}), forme('circle', {cx: 16, cy: 16, r: deux === une ? 16 : 10.5, fill: une}));
    }
    svg.append(forme('circle', {cx: 16, cy: 16, r: 15.5, class: 'bord'}));
    if (!COULEURS[club]) {
      const lettre = forme('text', {x: 16, y: 21.500, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#fff'});
      lettre.textContent = club[0];
      svg.append(lettre);
    }
    return svg;
  };
  // Habille un élément aux couleurs du club : fond, texte lisible dessus, et accent pris dans la seconde couleur.
  const lumiere = hex => {
    const [r, v, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
    return .2126 * r + .7152 * v + .0722 * b;
  };
  const contraste = (a, b) => { const [x, y] = [lumiere(a), lumiere(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
  window.habiller = (element, club) => {
    const [fond, seconde, motif] = COULEURS[club] ?? ['#3b3f49', '#ffffff'];
    const texte = contraste(fond, '#ffffff') >= 4 ? '#ffffff' : '#14161a';
    element.style.setProperty('--fond-club', fond);
    element.style.setProperty('--texte-club', texte);
    element.style.setProperty('--second-club', seconde === fond ? texte : seconde);
    element.style.setProperty('--accent-club', contraste(fond, seconde) >= 3 ? seconde : texte);
    element.classList.toggle('clair', lumiere(fond) > .7);
    if (motif) element.classList.add(motif === 'v' ? 'rayures' : 'cerceaux');
    return element;
  };
  // la couleur vive d'un club, pour éclairer le dos des tickets
  window.teinte = element => {
    const vive = c => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v) > 50; };
    return ['--fond-club', '--second-club'].map(n => element.style.getPropertyValue(n)).find(vive) ?? '#8d95a3';
  };
  const adresse = (numero, dossier) => `https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/${dossier}/${numero}.png&w=160&h=160`;
  window.blason = (club, surClair = false) => {
    const numero = window.LOGOS[club];
    if (!numero) return pastille(club);
    const cadre = document.createElement('span'), image = document.createElement('img');
    cadre.className = 'blason';
    image.alt = '';
    image.loading = 'lazy';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => cadre.replaceWith(pastille(club)));
    image.src = adresse(numero, !surClair && window.estSombre() && !window.SANS_SOMBRE.has(numero) ? '500-dark' : '500');
    cadre.append(image);
    return cadre;
  };
}
