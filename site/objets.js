'use strict';
// La collection : plaques de joueurs, trophées, grands moments, stades et petits objets. Palmarès vérifiés le 23 décembre 2026.
{
  window.RARETES = {
    commun: {nom: 'Commun', teinte: '#b9713d', double: 5}, solide: {nom: 'Solide', teinte: '#d99a5b', double: 10}, rare: {nom: 'Rare', teinte: '#cfd5dd', double: 20},
    epique: {nom: 'Épique', teinte: '#a640ff', double: 50}, legende: {nom: 'Légende', teinte: '#f0b429', double: 125}
  };
  window.FAMILLES = {joueur: 'Joueurs', trophee: 'Trophées', moment: 'Moments', objet: 'Stades et objets'};
  const METAL = {commun: 'bronze', solide: 'bronze', rare: 'argent', epique: 'noir', legende: 'or'}, POSTES = {A: 'Attaquant', M: 'Milieu', D: 'Défenseur', G: 'Gardien'};
  const tout = [];
  const ajoute = o => tout.push({metal: METAL[o.rarete], ...o});

  // ---------- joueurs ----------
  for (const j of JOUEURS) ajoute({id: `j|${j.id}`, famille: 'joueur', forme: 'plaque', rarete: j.rarete, nom: j.nom, sous: j.club ?? j.pays, numero: j.maillot, signature: (j.prenom ? `${j.prenom[0]}. ` : '') + j.nom, detail: j.palmares ?? POSTES[j.poste], ballons: Number(/^(\d) Ballons d’or/.exec(j.palmares ?? '')?.[1] ?? 0), prenom: j.prenom, note: j.note});

  // ---------- Ballons d'or ----------
  const BALLONS = `1956 Stanley Matthews|1957 Alfredo Di Stéfano|1958 Raymond Kopa|1959 Alfredo Di Stéfano|1963 Lev Yashin|1965 Eusébio|1966 Bobby Charlton|1968 George Best|1969 Gianni Rivera|1970 Gerd Müller|1971 Johan Cruyff|1972 Franz Beckenbauer|1973 Johan Cruyff|1974 Johan Cruyff|1976 Franz Beckenbauer|1978 Kevin Keegan|1979 Kevin Keegan|1980 Karl-Heinz Rummenigge|1981 Karl-Heinz Rummenigge|1982 Paolo Rossi|1983 Michel Platini|1984 Michel Platini|1985 Michel Platini|1987 Ruud Gullit|1988 Marco van Basten|1989 Marco van Basten|1990 Lothar Matthäus|1991 Jean-Pierre Papin|1992 Marco van Basten|1993 Roberto Baggio|1994 Hristo Stoichkov|1995 George Weah|1996 Matthias Sammer|1997 Ronaldo Nazário|1998 Zinédine Zidane|1999 Rivaldo|2000 Luís Figo|2001 Michael Owen|2002 Ronaldo Nazário|2003 Pavel Nedvěd|2004 Andriy Shevchenko|2005 Ronaldinho|2006 Fabio Cannavaro|2007 Kaká|2008 Cristiano Ronaldo|2009 Lionel Messi|2010 Lionel Messi|2011 Lionel Messi|2012 Lionel Messi|2013 Cristiano Ronaldo|2014 Cristiano Ronaldo|2015 Lionel Messi|2016 Cristiano Ronaldo|2017 Cristiano Ronaldo|2018 Luka Modrić|2019 Lionel Messi|2021 Lionel Messi|2022 Karim Benzema|2023 Lionel Messi|2024 Rodri|2025 Ousmane Dembélé|2026 Harry Kane`;
  for (const l of BALLONS.split('|')) { const an = l.slice(0, 4), qui = l.slice(5); ajoute({id: `bo|${an}`, famille: 'trophee', forme: 'ballon', rarete: 'legende', nom: `Ballon d’or ${an}`, sous: qui, plaque: [qui, `Ballon d’or ${an}`]}); }

  // ---------- Souliers d'or européens, puis meilleurs buteurs du Mondial ----------
  const SOULIERS = `1997 34 Ronaldo Nazário|2001 35 Henrik Larsson|2002 42 Mário Jardel|2003 29 Roy Makaay|2004 30 Thierry Henry|2005 25 Thierry Henry|2005 25 Diego Forlán|2006 31 Luca Toni|2007 26 Francesco Totti|2008 31 Cristiano Ronaldo|2009 32 Diego Forlán|2010 34 Lionel Messi|2011 40 Cristiano Ronaldo|2012 50 Lionel Messi|2013 46 Lionel Messi|2014 31 Luis Suárez|2014 31 Cristiano Ronaldo|2015 48 Cristiano Ronaldo|2016 40 Luis Suárez|2017 37 Lionel Messi|2018 34 Lionel Messi|2019 36 Lionel Messi|2020 36 Ciro Immobile|2021 41 Robert Lewandowski|2022 35 Robert Lewandowski|2023 36 Erling Haaland|2024 36 Harry Kane|2025 31 Kylian Mbappé|2026 36 Harry Kane`;
  for (const l of SOULIERS.split('|')) { const [an, n] = l.split(' '), qui = l.slice(8); ajoute({id: `so|${an}|${qui}`, famille: 'trophee', forme: 'medaille', metal: 'or', rarete: 'epique', icone: 'soulier', nom: `Soulier d’or ${an}`, sous: `${qui}, ${n} buts`, haut: `Soulier d’or ${an}`, bas: `${qui}, ${n} buts`}); }
  const BUTEURS = `1982 6 Paolo Rossi|1986 6 Gary Lineker|1990 6 Salvatore Schillaci|1994 6 Hristo Stoichkov|1998 6 Davor Šuker|2002 8 Ronaldo Nazário|2006 5 Miroslav Klose|2010 5 Thomas Müller|2014 6 James Rodríguez|2018 6 Harry Kane|2022 8 Kylian Mbappé|2026 10 Kylian Mbappé`;
  for (const l of BUTEURS.split('|')) { const [an, n] = l.split(' '), qui = l.slice(5 + n.length + 1); ajoute({id: `bu|${an}`, famille: 'trophee', forme: 'medaille', metal: 'or', rarete: 'epique', icone: 'soulier', nom: `Meilleur buteur du Mondial ${an}`, sous: `${qui}, ${n} buts`, haut: `Buteur du Mondial ${an}`, bas: `${qui}, ${n} buts`}); }

  // ---------- gardiens ----------
  for (const l of `1994 Michel Preud’homme|1998 Fabien Barthez|2002 Oliver Kahn|2006 Gianluigi Buffon|2010 Iker Casillas|2014 Manuel Neuer|2018 Thibaut Courtois|2022 Emiliano Martínez|2026 Unai Simón`.split('|')) ajoute({id: `ga|${l.slice(0, 4)}`, famille: 'trophee', forme: 'medaille', metal: 'or', rarete: 'epique', icone: 'gant', nom: `Gant d’or du Mondial ${l.slice(0, 4)}`, sous: l.slice(5), haut: `Gant d’or ${l.slice(0, 4)}`, bas: l.slice(5)});
  for (const l of `2019 Alisson|2021 Gianluigi Donnarumma|2022 Thibaut Courtois|2023 Emiliano Martínez|2024 Emiliano Martínez|2025 Gianluigi Donnarumma|2026 Unai Simón`.split('|')) ajoute({id: `ya|${l.slice(0, 4)}`, famille: 'trophee', forme: 'medaille', rarete: 'rare', icone: 'gant', nom: `Trophée Yachine ${l.slice(0, 4)}`, sous: l.slice(5), haut: `Trophée Yachine ${l.slice(0, 4)}`, bas: l.slice(5)});

  // ---------- coupes : année, vainqueur, score, battu, tirs au but ----------
  const coupe = (code, modele, metal, titre, rarete, lignes) => { for (const l of lignes.split('|')) { const [an, a, s, b, t] = l.split(';'), r = typeof rarete === 'function' ? rarete(an) : rarete; ajoute({id: `${code}|${an}`, famille: 'trophee', forme: 'coupe', modele, metal, rarete: r, nom: `${titre} ${an}`, sous: `${a} ${s} ${b}${t ? `, ${t} aux tirs au but` : ''}`, annee: an, plaque: [a, `${titre} ${an}`]}); } };
  coupe('mo', 'mondial', 'or', 'Mondial', an => an >= 1998 || ['1958', '1970', '1986'].includes(an) ? 'legende' : 'epique', `1930;Uruguay;4-2;Argentine|1934;Italie;2-1;Tchécoslovaquie|1938;Italie;4-2;Hongrie|1950;Uruguay;2-1;Brésil|1954;Allemagne;3-2;Hongrie|1958;Brésil;5-2;Suède|1962;Brésil;3-1;Tchécoslovaquie|1966;Angleterre;4-2;Allemagne|1970;Brésil;4-1;Italie|1974;Allemagne;2-1;Pays-Bas|1978;Argentine;3-1;Pays-Bas|1982;Italie;3-1;Allemagne|1986;Argentine;3-2;Allemagne|1990;Allemagne;1-0;Argentine|1994;Brésil;0-0;Italie;3-2|1998;France;3-0;Brésil|2002;Brésil;2-0;Allemagne|2006;Italie;1-1;France;5-3|2010;Espagne;1-0;Pays-Bas|2014;Allemagne;1-0;Argentine|2018;France;4-2;Croatie|2022;Argentine;3-3;France;4-2|2026;Espagne;1-0;Argentine`);
  coupe('lc', 'champions', 'argent', 'Ligue des champions', 'epique', `1993;Marseille;1-0;Milan|1994;Milan;4-0;Barcelone|1995;Ajax;1-0;Milan|1996;Juventus;1-1;Ajax;4-2|1997;Dortmund;3-1;Juventus|1998;Real Madrid;1-0;Juventus|1999;Manchester United;2-1;Bayern Munich|2000;Real Madrid;3-0;Valence|2001;Bayern Munich;1-1;Valence;5-4|2002;Real Madrid;2-1;Leverkusen|2003;Milan;0-0;Juventus;3-2|2004;Porto;3-0;Monaco|2005;Liverpool;3-3;Milan;3-2|2006;Barcelone;2-1;Arsenal|2007;Milan;2-1;Liverpool|2008;Manchester United;1-1;Chelsea;6-5|2009;Barcelone;2-0;Manchester United|2010;Inter;2-0;Bayern Munich|2011;Barcelone;3-1;Manchester United|2012;Chelsea;1-1;Bayern Munich;4-3|2013;Bayern Munich;2-1;Dortmund|2014;Real Madrid;4-1;Atlético|2015;Barcelone;3-1;Juventus|2016;Real Madrid;1-1;Atlético;5-3|2017;Real Madrid;4-1;Juventus|2018;Real Madrid;3-1;Liverpool|2019;Liverpool;2-0;Tottenham|2020;Bayern Munich;1-0;Paris SG|2021;Chelsea;1-0;Manchester City|2022;Real Madrid;1-0;Liverpool|2023;Manchester City;1-0;Inter|2024;Real Madrid;2-0;Dortmund|2025;Paris SG;5-0;Inter|2026;Paris SG;1-1;Arsenal;4-3`);
  coupe('eu', 'euro', 'argent', 'Euro', 'rare', `1960;URSS;2-1;Yougoslavie|1964;Espagne;2-1;URSS|1968;Italie;2-0;Yougoslavie|1972;Allemagne;3-0;URSS|1976;Tchécoslovaquie;2-2;Allemagne;5-3|1980;Allemagne;2-1;Belgique|1984;France;2-0;Espagne|1988;Pays-Bas;2-0;URSS|1992;Danemark;2-0;Allemagne|1996;Allemagne;2-1;Tchéquie|2000;France;2-1;Italie|2004;Grèce;1-0;Portugal|2008;Espagne;1-0;Allemagne|2012;Espagne;4-0;Italie|2016;Portugal;1-0;France|2020;Italie;1-1;Angleterre;3-2|2024;Espagne;2-1;Angleterre`);
  coupe('ca', 'afrique', 'or', 'Coupe d’Afrique', 'rare', `1998;Égypte;2-0;Afrique du Sud|2000;Cameroun;2-2;Nigeria;4-3|2002;Cameroun;0-0;Sénégal;3-2|2004;Tunisie;2-1;Maroc|2006;Égypte;0-0;Côte d’Ivoire;4-2|2008;Égypte;1-0;Cameroun|2010;Égypte;1-0;Ghana|2012;Zambie;0-0;Côte d’Ivoire;8-7|2013;Nigeria;1-0;Burkina Faso|2015;Côte d’Ivoire;0-0;Ghana;9-8|2017;Cameroun;2-1;Égypte|2019;Algérie;1-0;Sénégal|2021;Sénégal;0-0;Égypte;4-2|2023;Côte d’Ivoire;2-1;Nigeria|2025;Sénégal;1-0;Maroc`);
  coupe('co', 'amerique', 'argent', 'Copa América', 'rare', `1999;Brésil;3-0;Uruguay|2001;Colombie;1-0;Mexique|2004;Brésil;2-2;Argentine;4-2|2007;Brésil;3-0;Argentine|2011;Uruguay;3-0;Paraguay|2015;Chili;0-0;Argentine;4-1|2016;Chili;0-0;Argentine;4-2|2019;Brésil;3-1;Pérou|2021;Argentine;1-0;Brésil|2024;Argentine;1-0;Colombie`);

  // ---------- grands moments : rareté, titre, équipe, score, équipe, date, détail, dessin ----------
  const MOMENTS = `L;La Remontada;Barcelone;6-1;Paris SG;8 mars 2017;Sergi Roberto, 95e minute;chrono
L;Le 7-1;Brésil;1-7;Allemagne;8 juillet 2014;Demi-finale du Mondial;but
L;La main de Dieu;Argentine;2-1;Angleterre;22 juin 1986;Diego Maradona, 51e minute;gant
L;Le but du siècle;Argentine;2-1;Angleterre;22 juin 1986;Diego Maradona, 55e minute;soulier
L;Les deux têtes de Zidane;France;3-0;Brésil;12 juillet 1998;Finale du Mondial;etoile
L;Le coup de tête;Italie;1-1;France;9 juillet 2006;Zinédine Zidane, 110e minute;cartonr
L;Le miracle d’Istanbul;Liverpool;3-3;Milan;25 mai 2005;Mené 3-0 à la mi-temps;coupe
L;Le triplé de Mbappé;Argentine;3-3;France;18 décembre 2022;Finale du Mondial;soulier
L;Pelé à 17 ans;Brésil;5-2;Suède;29 juin 1958;Deux buts en finale du Mondial;couronne
E;93:20;Manchester City;3-2;QPR;13 mai 2012;Sergio Agüero, champion;chrono
E;La volée de Zidane;Real Madrid;2-1;Leverkusen;15 mai 2002;Finale à Glasgow;soulier
E;Le retourné de Ronaldo;Juventus;0-3;Real Madrid;3 avril 2018;Applaudi par tout Turin;soulier
E;Leicester champion;Leicester;1er;;2 mai 2016;Coté à 5 000 contre 1;couronne
E;La frappe de Pavard;France;4-3;Argentine;30 juin 2018;Huitième de finale du Mondial;soulier
E;Les Invincibles;Arsenal;0;défaite;Saison 2003-04;38 matchs de championnat;couronne
E;Le corner de Liverpool;Liverpool;4-0;Barcelone;7 mai 2019;Origi, 79e minute;corner
E;Le 8-2;Barcelone;2-8;Bayern Munich;14 août 2020;Quart de finale à Lisbonne;but
E;La tête de Ramos;Real Madrid;4-1;Atlético;24 mai 2014;Égalisation à 92:48;chrono
E;Le but d’Iniesta;Espagne;1-0;Pays-Bas;11 juillet 2010;116e minute de la finale;etoile
E;Le but en or;France;2-1;Italie;2 juillet 2000;David Trezeguet, 103e minute;etoile
E;La tête de Boli;Marseille;1-0;Milan;26 mai 1993;43e minute à Munich;coupe
E;Les 91 buts de Messi;Lionel Messi;91;buts;Année 2012;Record sur une année civile;ballon
E;Fontaine, 13 buts;Just Fontaine;13;buts;Mondial 1958;Record sur un seul Mondial;soulier
E;Les 9 minutes de Lewandowski;Bayern Munich;5-1;Wolfsburg;22 septembre 2015;Cinq buts en neuf minutes;chrono
E;Le penalty de Baggio;Brésil;0-0;Italie;17 juillet 1994;Tirs au but 3-2;penalty
E;La volée de van Basten;Pays-Bas;2-0;URSS;25 juin 1988;Finale de l’Euro;soulier
E;Le but de Carlos Alberto;Brésil;4-1;Italie;21 juin 1970;86e minute de la finale;ballon
E;L’arrêt de Martínez;Argentine;3-3;France;18 décembre 2022;Face à Kolo Muani, 123e minute;gant
E;Paris, enfin;Paris SG;5-0;Inter;31 mai 2025;Première Ligue des champions;coupe
E;Ferran Torres;Espagne;1-0;Argentine;19 juillet 2026;But en prolongation, en finale;etoile
E;Le Barça de rêve;Real Madrid;2-6;Barcelone;2 mai 2009;Doublé de Messi à Madrid;but
E;Fergie Time;Manchester United;2-1;Bayern Munich;26 mai 1999;Deux buts après la 90e;chrono
R;La panenka;Tchécoslovaquie;2-2;Allemagne;20 juin 1976;Finale de l’Euro, 5-3 aux tirs au but;penalty
R;La manita;Barcelone;5-0;Real Madrid;29 novembre 2010;Doublé de David Villa;gant
R;La nuit de Séville;Allemagne;3-3;France;8 juillet 1982;Tirs au but 5-4;chrono
R;Le but de Götze;Allemagne;1-0;Argentine;13 juillet 2014;113e minute de la finale;etoile
R;Le but d’Éder;Portugal;1-0;France;10 juillet 2016;109e minute de la finale;etoile
R;Ronaldinho ovationné;Real Madrid;0-3;Barcelone;19 novembre 2005;Applaudi par Bernabéu;couronne
R;La chevauchée de Messi;Barcelone;5-2;Getafe;18 avril 2007;Parti de son propre camp;soulier
R;Le choc saoudien;Argentine;1-2;Arabie saoudite;22 novembre 2022;Al-Dawsari, 53e minute;but
R;Le Cameroun surprend;Argentine;0-1;Cameroun;8 juin 1990;Omam-Biyik, match d’ouverture;ballon
R;Le Sénégal surprend;France;0-1;Sénégal;31 mai 2002;Bouba Diop, 30e minute;ballon
R;Le Maracanaço;Brésil;1-2;Uruguay;16 juillet 1950;Ghiggia, 79e minute;coupe
R;Le triplé de Lucas;Ajax;2-3;Tottenham;8 mai 2019;Demi-finale, 96e minute;chrono
R;Le retourné de Rooney;Manchester United;2-1;Manchester City;12 février 2011;77e minute du derby;soulier
R;Le Maroc en demie;Maroc;1-0;Portugal;10 décembre 2022;Première demie pour l’Afrique;etoile
R;Le coup franc de Carlos;France;1-1;Brésil;3 juin 1997;Tournoi de France;ballon
R;Henry à Bernabéu;Real Madrid;0-1;Arsenal;21 février 2006;47e minute;soulier
R;Onze buts à Monaco;Monaco;8-3;La Corogne;5 novembre 2003;Ligue des champions;but
R;Le « Iniestazo »;Chelsea;1-1;Barcelone;6 mai 2009;93e minute de la demie;chrono
R;Le retourné d’Ibrahimović;Suède;4-2;Angleterre;14 novembre 2012;Quatre buts à lui seul;soulier
R;Le retourné de Bale;Real Madrid;3-1;Liverpool;26 mai 2018;Finale à Kiev;soulier
R;Klose, 16 buts;Miroslav Klose;16;buts;De 2002 à 2014;Quatre Mondiaux;soulier
R;Le 4-0 de Paris;Paris SG;4-0;Barcelone;14 février 2017;Doublé de Di María;but
R;Le triplé de Benzema;Real Madrid;3-1;Paris SG;9 mars 2022;Huitième de finale;soulier
R;Rodrygo, 90e et 91e;Real Madrid;3-1;Manchester City;4 mai 2022;Demi-finale retour;chrono
R;La nuit de Rome;Rome;3-0;Barcelone;10 avril 2018;Manolas, 82e minute;etoile
R;La demie de folie;Inter;4-3;Barcelone;6 mai 2025;Frattesi, 99e minute;chrono
R;La main de Suárez;Uruguay;1-1;Ghana;2 juillet 2010;Quart de finale du Mondial;cartonr
R;Le match du siècle;Italie;4-3;Allemagne;17 juin 1970;Cinq buts en prolongation;chrono
R;Le contrôle de Bergkamp;Pays-Bas;2-1;Argentine;4 juillet 1998;Quart de finale à Marseille;soulier
R;La course d’Owen;Argentine;2-2;Angleterre;30 juin 1998;À 18 ans, à Saint-Étienne;soulier
R;La volée de James;Colombie;2-0;Uruguay;28 juin 2014;28e minute;soulier
R;La tête de van Persie;Espagne;1-5;Pays-Bas;13 juin 2014;44e minute;ballon
R;Le scorpion de Giroud;Arsenal;3-0;Crystal Palace;1er janvier 2017;17e minute;soulier
R;L’Islande sort l’Angleterre;Angleterre;1-2;Islande;27 juin 2016;Huitième de finale de l’Euro;tambour
R;Yamal à 16 ans;Espagne;2-1;France;9 juillet 2024;Demi-finale de l’Euro;etoile
R;Le Real de Di Stéfano;Real Madrid;7-3;Francfort;18 mai 1960;Quatre buts de Puskás;couronne`;
  const RANG = {R: 'rare', E: 'epique', L: 'legende'};
  for (const l of MOMENTS.split('\n')) { const [r, titre, a, score, b, date, detail, icone] = l.split(';'); ajoute({id: `m|${titre}`, famille: 'moment', forme: 'billet', rarete: RANG[r], nom: titre, sous: `${a} ${score}${b ? ` ${b}` : ''}, ${date}`, court: `${a} ${score}${b ? ` ${b}` : ''}`, titre, a, score, b, date, detail, icone}); }

  // ---------- stades : ville, année d'ouverture, dessin ----------
  const STADES = `R;Camp Nou;Barcelone;1957;anneau|R;Santiago-Bernabéu;Madrid;1947;anneau|R;Maracanã;Rio de Janeiro;1950;anneau|R;Wembley;Londres;2007;arche|R;San Siro;Milan;1926;tours|R;Old Trafford;Manchester;1910;tribune|R;Anfield;Liverpool;1884;tribune|R;Stade de France;Saint-Denis;1998;anneau|S;Parc des Princes;Paris;1972;tours|S;Vélodrome;Marseille;1937;arche|S;Allianz Arena;Munich;2005;anneau|S;Signal Iduna Park;Dortmund;1974;tours|S;La Bombonera;Buenos Aires;1940;tribune|S;Monumental;Buenos Aires;1938;anneau|S;Azteca;Mexico;1966;anneau|S;Diego-Maradona;Naples;1959;anneau|S;Celtic Park;Glasgow;1892;tribune|S;Ibrox;Glasgow;1899;tribune|S;Emirates;Londres;2006;anneau|S;Stamford Bridge;Londres;1877;tribune|S;Tottenham Stadium;Londres;2019;arche|S;Villa Park;Birmingham;1897;tribune|S;Geoffroy-Guichard;Saint-Étienne;1931;tribune|S;Bollaert;Lens;1933;tribune|S;Groupama Stadium;Lyon;2016;arche|S;Pierre-Mauroy;Lille;2012;anneau|S;La Beaujoire;Nantes;1984;arche|S;Estádio da Luz;Lisbonne;2003;arche|S;Dragão;Porto;2003;arche|S;Johan-Cruyff Arena;Amsterdam;1996;tours|S;De Kuip;Rotterdam;1937;anneau|S;Metropolitano;Madrid;2017;anneau|S;Mestalla;Valence;1923;tribune|S;San Mamés;Bilbao;2013;anneau|S;Loujniki;Moscou;1956;anneau|S;Lusail;Lusail;2021;anneau|S;Centenario;Montevideo;1930;tours`;
  for (const l of STADES.split('|')) { const [r, nom, ville, an, dessin] = l.split(';'); ajoute({id: `s|${nom}`, famille: 'objet', forme: 'medaille', rarete: r === 'R' ? 'rare' : 'solide', icone: dessin, nom, sous: `${ville}, ouvert en ${an}`, haut: nom, bas: `${ville} ${an}`}); }

  // ---------- petits objets ----------
  const OBJETS = `sifflet;Sifflet;de l’arbitre|cartonj;Carton jaune;avertissement|cartonr;Carton rouge;expulsion|brassard;Brassard;du capitaine|soulier;Crampons;terrain sec|gant;Gants;du gardien|ballon;Ballon;du match|but;Cage;7,32 m sur 2,44 m|corner;Corner;quart de cercle|chrono;Temps additionnel;plus cinq minutes|panneau;Remplacement;le 9 sort, le 20 entre|echarpe;Écharpe;du supporter|tactique;Tableau noir;4-3-3|penalty;Penalty;onze mètres|maillot;Maillot;numéro 10|protege;Protège-tibias;la paire|tambour;Tambour;du kop|video;Vidéo;arbitre assistant|piece;Pile ou face;l’engagement|gourde;Gourde;mi-temps|billetterie;Billet;tribune nord|plot;Plot;entraînement|couronne;Homme du match;élu par le public|etoile;Une étoile;sur le maillot`;
  for (const l of OBJETS.split('|')) { const [icone, nom, sous] = l.split(';'); ajoute({id: `o|${nom}`, famille: 'objet', forme: 'medaille', rarete: 'commun', icone, nom, sous: sous[0].toUpperCase() + sous.slice(1), haut: nom, bas: sous}); }

  window.OBJETS = tout.map((o, i) => ({...o, rang: i}));
}
