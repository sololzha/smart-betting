"""python -m unittest"""
import io
import json
import os
import unittest
from datetime import date, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import numpy as np

import donnees
import espn
from cerveau import reponses
from connaissance import etudier
from predire import figer, garder, tenir_journal, tickets
from strategie import choisir, composer_tickets, resultat


def match(jour, dom, ext, buts):
    return {"div": "F1", "jour": jour, "heure": "", "saison": donnees.saison_de(jour), "dom": dom, "ext": ext, "buts": buts, "mi_temps": (0, 0)}


class Tests(unittest.TestCase):
    def test_jamais_de_futur(self):
        debut = date(2025, 8, 1)
        matchs = [match(debut + timedelta(days=i // 2), *(("A", "B") if i % 2 else ("C", "D")), (i % 4, i % 3)) for i in range(40)]
        avant, _ = etudier(matchs)
        for m in matchs[30:]:
            m["buts"] = (9, 0)
        apres, _ = etudier(matchs)
        np.testing.assert_array_equal(avant[:32], apres[:32])   # le résultat du jour ne change pas sa description
        self.assertFalse(np.array_equal(avant[32:], apres[32:], equal_nan=True))

    def test_resultats(self):
        r = {n: y[0] for n, y in reponses([match(date(2025, 8, 1), "A", "B", (1, 1))]).items()}
        self.assertEqual([resultat(m, r) for m in ("1", "1X", "X2", "O1.5", "U2.5", "BTTS", "MT_O0.5")], [False, True, True, True, True, True, False])

    def test_abstention(self):
        p = lambda c, a: {"marche": "1X", "confiance": c, "chance": c, "apport": a}
        self.assertEqual(choisir([p(.95, .01), p(.83, .1)], 10, 10)["niveau"], "sûr")
        gagne, marque = {**p(.72, .3), "marche": "1"}, {**p(.93, .4), "marche": "DOM_MARQUE"}
        self.assertEqual(choisir([marque, p(.88, .2), gagne], 10, 10)["marche"], "1")   # le plus parlant, jamais l'évident
        self.assertIsNone(choisir([marque], 10, 10))
        self.assertIsNone(choisir([p(.69, .3)], 10, 10))
        self.assertIsNone(choisir([p(.95, .3)], 10, 2))

    def test_espn(self):
        def evenement(numero, jour, etat, score, dom="359", ext="364"):
            stats = lambda n: [{"name": s, "displayValue": str(n)} for s in ("totalShots", "shotsOnTarget", "wonCorners")]
            return {"id": numero, "date": f"{jour}T20:00Z", "status": {"type": {"name": etat, "state": "post" if score else "pre"}}, "competitions": [{"competitors": [
                {"homeAway": "home", "score": str(score[0] if score else 0), "team": {"id": dom}, "statistics": stats(9)},
                {"homeAway": "away", "score": str(score[1] if score else 0), "team": {"id": ext}, "statistics": stats(4)}]}]}
        clubs = espn.noms()
        self.assertEqual((clubs["359"], clubs["393"], len(clubs)), ("Arsenal", "Nott'm Forest", 306))
        fini, prevu = (espn.traduire(evenement(*e), "E0", clubs) for e in (("1", "2026-12-20", "STATUS_FULL_TIME", (2, 1)), ("2", "2026-12-26", "STATUS_SCHEDULED", None, "364", "359")))
        self.assertEqual((fini["dom"], fini["ext"], fini["buts"], fini["tirs"], fini["heure"]), ("Arsenal", "Liverpool", (2, 1), (9.0, 4.0), "20:00"))
        self.assertIsNone(prevu["buts"])
        self.assertIsNone(espn.traduire(evenement("3", "2026-12-26", "STATUS_POSTPONED", None), "E0", clubs))
        ancien = {**fini, "jour": date(2026, 12, 21)}      # le même match, déjà dans l'historique à un jour près
        with patch("builtins.print"):
            self.assertEqual(len(espn.fusionner([ancien], [prevu], [fini, prevu])[0]), 1)
            matchs, prochains = espn.fusionner([], [], [fini, prevu])
        self.assertEqual((len(matchs), len(prochains)), (1, 1))

    def test_ticket(self):
        self.assertEqual([p for p, _ in composer_tickets([.81, .9, .85, .82, .7])], [(1, 2), (3, 0)])   # chaque match une seule fois
        self.assertEqual(composer_tickets([.83, .73]), [])   # 61 % ensemble : pas assez sûr
        self.assertEqual(composer_tickets([.95]), [])

    def test_jour_en_cours(self):
        jour = date(2026, 12, 26)
        f = lambda n, c: {"date": jour.isoformat(), "domicile": n, "exterieur": n + "2", "pronostic": {"confiance": c}}
        publies = tickets([f("A", .9), f("B", .85)])
        fiches = [f("B", .85), f("C", .95), f("D", .8)]             # A est terminé, C et D arrivent
        garder(fiches, [f("A", .9)], [match(jour, "A", "A2", (1, 0))], jour)
        self.assertEqual(fiches[-1]["score"], "1-0")
        self.assertEqual([[m["domicile"] for m in t["matchs"]] for t in tickets(fiches, publies)], [["A", "B"], ["C", "D"]])

    def test_journal_fige_puis_regle(self):
        jour = date(2026, 1, 3)
        fiche = lambda c: {"date": jour.isoformat(), "championnat": "Ligue 1", "domicile": "A", "exterieur": "B", "pronostic": {"marche": "1X", "confiance": c}}
        with TemporaryDirectory() as dossier:
            fichier = Path(dossier) / "journal.json"
            tenir_journal(fichier, [fiche(.8)], [], jour)
            self.assertEqual(tenir_journal(fichier, [fiche(.9)], [match(jour, "A", "B", (0, 1))], jour), [False])
            ligne, = json.loads(fichier.read_text(encoding="utf-8"))
            self.assertEqual((ligne["confiance"], ligne["score"]), (.8, "0-1"))
            ligne.update(texte="A ne perd pas", niveau="sûr", raisons=[], risque="")
            fichier.write_text(json.dumps([ligne]), encoding="utf-8")
            nouvelle = fiche(.9)
            figer([nouvelle], fichier)
            self.assertEqual(nouvelle["pronostic"]["confiance"], .8)   # l'application montre le pronostic publié en premier

    def test_telechargement(self):
        csv = b"Div,Date,Time,HomeTeam,AwayTeam,FTHG,FTAG\nF1,03/01/2026,20:00,A,B,2,1\n"
        vus = []
        def ouvrir(requete, timeout):
            vus.append(requete.full_url)
            if "E1" in requete.full_url:
                raise OSError("404")
            return io.BytesIO(csv)
        with TemporaryDirectory() as dossier, patch("urllib.request.urlopen", ouvrir), patch("builtins.print"):
            donnees.telecharger(Path(dossier), 2024, date(2026, 1, 4))
            premier = len(vus)
            donnees.telecharger(Path(dossier), 2024, date(2026, 1, 4))
            self.assertEqual(len(vus) - premier, 2)            # tout est frais, sauf les deux échecs retentés
            del vus[premier:]
            for fichier in Path(dossier).rglob("*.csv"):
                os.utime(fichier, (0, 0))
            donnees.telecharger(Path(dossier), 2024, date(2026, 1, 4))
            self.assertEqual((premier, len(donnees.charger(Path(dossier)))), (33, 1))
            self.assertIn("https://www.football-data.co.uk/mmz4281/2526/F1.csv", vus)
            self.assertEqual(len(vus) - premier, 18)   # calendrier, saison en cours, et l'échec retenté


if __name__ == "__main__":
    unittest.main()
