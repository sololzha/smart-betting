'use strict';
// Numéro de chaque club chez ESPN, qui héberge les logos. Club absent ou image injoignable : la pastille prend le relais.
window.LOGOS = {
  // Angleterre
  'Arsenal': 359, 'Aston Villa': 362, 'Bournemouth': 349, 'Brentford': 337, 'Brighton': 331, 'Chelsea': 363, 'Coventry': 388, 'Crystal Palace': 384,
  'Everton': 368, 'Fulham': 370, 'Hull': 306, 'Ipswich': 373, 'Leeds': 357, 'Liverpool': 364, 'Man City': 382, 'Man United': 360, 'Newcastle': 361,
  "Nott'm Forest": 393, 'Sunderland': 366, 'Tottenham': 367, 'Birmingham': 392, 'Blackburn': 365, 'Bolton': 358, 'Bristol City': 333, 'Burnley': 379,
  'Cardiff': 347, 'Charlton': 372, 'Derby': 374, 'Lincoln': 314, 'Middlesbrough': 369, 'Millwall': 391, 'Norwich': 381, 'Portsmouth': 385,
  'Preston': 394, 'QPR': 334, 'Sheffield United': 398, 'Southampton': 376, 'Stoke': 336, 'Swansea': 318, 'Watford': 395, 'West Brom': 383,
  'West Ham': 371, 'Wolves': 380, 'Wrexham': 352, 'AFC Wimbledon': 3802, 'Barnsley': 397, 'Blackpool': 346, 'Bradford': 387, 'Bromley': 3129,
  'Burton': 2567, 'Cambridge': 351, 'Doncaster': 279, 'Huddersfield': 335, 'Leicester': 375, 'Leyton Orient': 309, 'Luton': 301, 'Mansfield': 304,
  'Milton Keynes Dons': 390, 'Notts County': 340, 'Oxford': 311, 'Peterboro': 342, 'Plymouth': 307, 'Reading': 338, 'Sheffield Weds': 399,
  'Stevenage': 285, 'Stockport': 400, 'Wigan': 350, 'Wycombe': 344,
  // France
  'Auxerre': 172, 'Monaco': 174, 'Angers': 7868, 'Brest': 6997, 'Le Havre': 3236, 'Le Mans': 2697, 'Lens': 175, 'Lille': 166, 'Lorient': 273,
  'Lyon': 167, 'Marseille': 176, 'Nice': 2502, 'Paris FC': 6851, 'Paris SG': 160, 'Rennes': 169, 'Strasbourg': 180, 'Toulouse': 179, 'Troyes': 170,
  'Nancy': 3267, 'Annecy': 18066, 'Boulogne': 7869, 'Clermont': 3171, 'Dijon': 3170, 'Dunkerque': 7732, 'Grenoble': 6994, 'Guingamp': 171,
  'Metz': 177, 'Montpellier': 274, 'Nantes': 165, 'Pau FC': 10678, 'Red Star': 11884, 'Rodez': 7719, 'St Etienne': 178, 'Sochaux': 272,
  'Laval': 3266, 'Reims': 3243,
  // Espagne
  'Alaves': 96, 'Ath Bilbao': 93, 'Ath Madrid': 1068, 'Barcelona': 83, 'Celta': 85, 'La Coruna': 90, 'Elche': 3751, 'Espanol': 88, 'Getafe': 2922,
  'Levante': 1538, 'Malaga': 99, 'Osasuna': 97, 'Santander': 87, 'Vallecano': 101, 'Betis': 244, 'Real Madrid': 86, 'Sociedad': 89, 'Sevilla': 243,
  'Valencia': 94, 'Villarreal': 102, 'Albacete': 2737, 'Almeria': 6832, 'Burgos': 12597, 'Sabadell': 11487, 'Castellon': 4438, 'Ceuta': 5404,
  'Cadiz': 3842, 'Cordoba': 8447, 'Eibar': 3752, 'Eldense': 7320, 'Andorra': 20179, 'Girona': 9812, 'Granada': 3747, 'Las Palmas': 98,
  'Leganes': 17534, 'Mallorca': 84, 'Celta B': 131858, 'Oviedo': 92, 'Sociedad B': 20983, 'Valladolid': 95, 'Sp Gijon': 3788, 'Tenerife': 245,
  // Italie
  'Milan': 103, 'Roma': 104, 'Atalanta': 105, 'Bologna': 107, 'Cagliari': 2925, 'Como': 2572, 'Fiorentina': 109, 'Frosinone': 4057, 'Genoa': 3263,
  'Inter': 110, 'Juventus': 111, 'Lazio': 112, 'Lecce': 113, 'Monza': 4007, 'Napoli': 114, 'Parma': 115, 'Sassuolo': 3997, 'Torino': 239,
  'Udinese': 118, 'Venezia': 17530, 'Arezzo': 3345, 'Ascoli': 3346, 'Benevento': 4059, 'Carrarese': 3988, 'Catanzaro': 3257, 'Cesena': 3337,
  'Cremonese': 4050, 'Empoli': 2574, 'Verona': 119, 'Juve Stabia': 3975, 'Mantova': 3991, 'Modena': 2573, 'Padova': 3952, 'Palermo': 2923,
  'Pisa': 3956, 'Sampdoria': 2734, 'Sudtirol': 11139, 'Avellino': 4055, 'Vicenza': 120, 'Virtus Entella': 11137,
  // Allemagne
  'Union Berlin': 598, 'Leverkusen': 131, 'Bayern Munich': 132, 'Dortmund': 124, "M'gladbach": 268, 'Ein Frankfurt': 125, 'Augsburg': 3841,
  'FC Koln': 122, 'Hamburg': 127, 'Mainz': 2950, 'RB Leipzig': 11420, 'Freiburg': 126, 'Paderborn': 3307, 'Elversberg': 10388, 'Schalke 04': 133,
  'Hoffenheim': 7911, 'Stuttgart': 134, 'Werder Bremen': 137, 'Heidenheim': 6418, 'Magdeburg': 10382, 'Nurnberg': 269, 'Bielefeld': 2506,
  'Dresden': 7017, 'Cottbus': 123, 'Hannover': 2428, 'Hertha': 129, 'Holstein Kiel': 7884, 'Kaiserslautern': 130, 'Karlsruhe': 4471,
  'Darmstadt': 3812, 'Greuther Furth': 3070, 'St Pauli': 270, 'Braunschweig': 3067, 'Bochum': 121, 'Osnabruck': 7013, 'Wolfsburg': 138,
  // Pays-Bas
  'Den Haag': 2726, 'AZ Alkmaar': 140, 'Ajax': 139, 'Excelsior': 2566, 'Groningen': 145, 'Twente': 152, 'Utrecht': 153, 'Feyenoord': 142,
  'For Sittard': 143, 'Go Ahead Eagles': 3706, 'Heerenveen': 146, 'Nijmegen': 147, 'Zwolle': 2565, 'PSV Eindhoven': 148, 'Cambuur': 3736,
  'Sparta Rotterdam': 151, 'Telstar': 3735, 'Willem II': 156,
  // Belgique
  'Anderlecht': 441, 'Antwerp': 17544, 'Cercle Brugge': 3610, 'Club Brugge': 570, 'Gent': 3611, 'Kortrijk': 5786, 'Mechelen': 7879, 'Westerlo': 606,
  'Lommel': 22269, 'Oud-Heverlee Leuven': 5579, 'RAAL La Louviere': 131235, 'Genk': 938, 'Charleroi': 3616, 'St Truiden': 936, 'Standard': 559,
  'St. Gilloise': 5807, 'Waasland-Beveren': 13450, 'Waregem': 4691,
  // Portugal
  'Academico Viseu': 21607, 'Alverca': 21613, 'Arouca': 15784, 'Benfica': 1929, 'Sp Braga': 2994, 'Nacional': 3472, 'Casa Pia': 21581,
  'Estoril': 12216, 'Estrela': 21610, 'Famalicao': 12698, 'Porto': 437, 'Gil Vicente': 3699, 'Maritimo': 552, 'Moreirense': 3696, 'Rio Ave': 3822,
  'Santa Clara': 12215, 'Sp Lisbon': 2250, 'Guimaraes': 5309,
  // Turquie
  'Alanyaspor': 9078, 'Amedspor': 132335, 'Besiktas': 1895, 'Rizespor': 7656, 'Erzurumspor': 19267, 'Eyupspor': 20729, 'Fenerbahce': 436,
  'Galatasaray': 432, 'Gaziantep': 20070, 'Genclerbirligi': 996, 'Goztep': 789, 'Buyuksehyr': 7914, 'Kasimpasa': 6870, 'Kocaelispor': 995,
  'Konyaspor': 7648, 'Samsunspor': 11429, 'Trabzonspor': 997, 'Corum': 132334,
  // Écosse
  'Aberdeen': 263, 'Celtic': 256, 'Dundee': 261, 'Dundee United': 264, 'Falkirk': 254, 'Hearts': 262, 'Hibernian': 258, 'Kilmarnock': 260,
  'Motherwell': 266, 'Rangers': 257, 'St Johnstone': 267, 'St Mirren': 250
};
// Ces logos n'ont pas de version dessinée pour fond sombre.
window.SANS_SOMBRE = new Set([388, 3802, 387, 3129, 351, 279, 309, 340, 307, 344, 2697, 3171, 3266, 92, 245, 4059, 3988, 3257, 3991, 4055, 120, 11137, 4471, 9078, 7656, 19267, 436, 789, 6870, 254]);
