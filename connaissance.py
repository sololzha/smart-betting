"""Ce que l'IA sait des équipes AVANT chaque match : niveau, attaque, défense, forme, fatigue, enjeu."""
from collections import defaultdict, deque
from itertools import groupby
from math import log1p

import numpy as np

VITESSE = .08          # poids du dernier match dans les moyennes glissantes
AVANTAGE_DOMICILE = 65

NOMS = ["elo_ecart", "elo_dom", "elo_ext", "buts_ligue", "domicile_ligue", "bttsl_ligue"]
_EQUIPE = ["attaque", "defense", "attaque_lieu", "defense_lieu", "tirs", "tirs_subis", "cadres", "cadres_subis",
           "corners", "corners_subis", "points5", "buts5", "encaisses5", "plus25_10", "deux_marquent_10", "sans_marquer_10",
           "clean_10", "repos", "matchs_15j", "points_match", "rang", "joues", "serie"]
NOMS += [f"{nom}_{camp}" for camp in ("dom", "ext") for nom in _EQUIPE] + ["duels", "duels_ecart", "duels_buts"]


class Equipe:
    def __init__(self):
        self.elo, self.saison = 1500., None
        self.moyennes = {}
        self.recents = deque(maxlen=10)      # (marqués, encaissés, points)
        self.jours = deque(maxlen=12)
        self.points = self.joues = 0

    def nouvelle_saison(self, saison):
        if self.saison is not None:
            self.elo = 1500 + .8 * (self.elo - 1500)
        self.saison, self.points, self.joues = saison, 0, 0

    def moyenne(self, nom, valeur):
        self.moyennes[nom] = valeur if nom not in self.moyennes else (1 - VITESSE) * self.moyennes[nom] + VITESSE * valeur


def _part(valeurs, defaut=np.nan):
    valeurs = list(valeurs)
    return sum(valeurs) / len(valeurs) if valeurs else defaut


class Memoire:
    """Lit les matchs dans l'ordre. `decrire` ne regarde jamais le résultat du match décrit."""

    def __init__(self):
        self.equipes = defaultdict(Equipe)
        self.ligues = defaultdict(lambda: deque(maxlen=380))
        self.duels = defaultdict(lambda: deque(maxlen=6))
        self.classement = defaultdict(set)

    def _equipe(self, nom, match):
        equipe = self.equipes[nom]
        if equipe.saison != match["saison"]:
            equipe.nouvelle_saison(match["saison"])
        self.classement[match["div"], match["saison"]].add(nom)
        return equipe

    def _profil(self, nom, equipe, match, lieu):
        recents, cinq = list(equipe.recents), list(equipe.recents)[-5:]
        moyennes = [equipe.moyennes.get(cle, np.nan) for cle in (
            "marques", "encaisses", f"marques_{lieu}", f"encaisses_{lieu}", "tirs", "tirs_subis",
            "cadres", "cadres_subis", "corners", "corners_subis")]
        par_match = equipe.points / equipe.joues if equipe.joues else np.nan
        rivaux = [self.equipes[r] for r in self.classement[match["div"], match["saison"]] if r != nom]
        rang = _part((r.points / r.joues < par_match for r in rivaux if r.joues)) if equipe.joues >= 3 else np.nan
        serie = 0
        for marques, encaisses, _ in reversed(recents):
            signe = (marques > encaisses) - (marques < encaisses)
            if not signe or serie * signe < 0:
                break
            serie += signe
        return moyennes + [
            _part(r[2] for r in cinq), _part(r[0] for r in cinq), _part(r[1] for r in cinq),
            _part(r[0] + r[1] > 2 for r in recents), _part(r[0] > 0 and r[1] > 0 for r in recents),
            _part(r[0] == 0 for r in recents), _part(r[1] == 0 for r in recents),
            min((match["jour"] - equipe.jours[-1]).days, 21) if equipe.jours else 21,
            sum((match["jour"] - jour).days <= 15 for jour in equipe.jours), par_match, rang, equipe.joues, serie]

    def decrire(self, match):
        dom, ext = self._equipe(match["dom"], match), self._equipe(match["ext"], match)
        ligue = self.ligues[match["div"]]
        duels = [(d if hote == match["dom"] else -d, total) for hote, d, total in self.duels[frozenset((match["dom"], match["ext"]))]]
        return [dom.elo - ext.elo, dom.elo, ext.elo, _part((l[0] for l in ligue), 2.6), _part((l[1] for l in ligue), .44),
                _part((l[2] for l in ligue), .52),
                *self._profil(match["dom"], dom, match, "dom"), *self._profil(match["ext"], ext, match, "ext"),
                len(duels), _part(d[0] for d in duels), _part(d[1] for d in duels)]

    def apprendre(self, match):
        dom, ext = self._equipe(match["dom"], match), self._equipe(match["ext"], match)
        a, b = match["buts"]
        attendu = 1 / (1 + 10 ** (-(dom.elo + AVANTAGE_DOMICILE - ext.elo) / 400))
        gain = 20 * (1 + .6 * log1p(max(abs(a - b) - 1, 0))) * ((a > b) + .5 * (a == b) - attendu)
        dom.elo += gain
        ext.elo -= gain
        for equipe, pour, contre, lieu, cote in ((dom, a, b, "dom", 0), (ext, b, a, "ext", 1)):
            points = 3 if pour > contre else int(pour == contre)
            for cle, valeur in (("marques", pour), ("encaisses", contre), (f"marques_{lieu}", pour), (f"encaisses_{lieu}", contre)):
                equipe.moyenne(cle, valeur)
            for nom in ("tirs", "cadres", "corners"):
                if match.get(nom):
                    equipe.moyenne(nom, match[nom][cote])
                    equipe.moyenne(f"{nom}_subis", match[nom][1 - cote])
            equipe.recents.append((pour, contre, points))
            equipe.jours.append(match["jour"])
            equipe.points += points
            equipe.joues += 1
        self.ligues[match["div"]].append((a + b, a > b, a > 0 and b > 0))
        self.duels[frozenset((match["dom"], match["ext"]))].append((match["dom"], a - b, a + b))


def etudier(matchs, memoire=None):
    """Décrit chaque journée entière avant d'en apprendre les résultats."""
    memoire, lignes = memoire or Memoire(), []
    for _, journee in groupby(matchs, key=lambda m: m["jour"]):
        journee = list(journee)
        lignes += [memoire.decrire(match) for match in journee]
        for match in journee:
            memoire.apprendre(match)
    return np.array(lignes, float), memoire
