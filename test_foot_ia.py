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

import cotes
import donnees
import espn
import risque
import suivi
from cerveau import reponses
from connaissance import etudier
from predire import coter, figer, garder, tenir_journal, tickets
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

    def test_cotes(self):
        self.assertEqual((cotes.americaine("+120"), cotes.americaine(-150), cotes.americaine("EVEN"), cotes.americaine(None)), (2.2, 1.67, None, None))
        lues = {"1": 2.0, "N": 3.0, "2": 4.0, "O2.5": 1.9, "U2.5": 1.9}
        self.assertEqual([cotes.du_pari(m, lues) for m in ("1", "2", "1X", "X2", "U2.5", "BTTS")], [2.0, 4.0, 1.2, 1.71, 1.9, None])
        self.assertIsNone(cotes.du_pari("1X", None))
        self.assertIsNone(cotes.d_espn({"odds": [None]}))
        self.assertIsNone(cotes.d_espn({}))
        self.assertEqual(cotes.d_espn({"odds": [{"homeTeamOdds": {"moneyLine": -110}, "awayTeamOdds": {"moneyLine": 280}, "drawOdds": {"moneyLine": 260}}]}), {"1": 1.91, "N": 3.6, "2": 3.8})
        camps = {"homeTeamOdds": {"moneyLine": -110}, "awayTeamOdds": {"moneyLine": 280}, "drawOdds": {"moneyLine": 260}, "overOdds": -120, "underOdds": 100}
        self.assertEqual(cotes.d_espn({"odds": [{**camps, "overUnder": 2.5}]})["O2.5"], 1.83)
        self.assertNotIn("O2.5", cotes.d_espn({"odds": [{**camps, "overUnder": 3.5}]}))
        self.assertEqual(cotes.d_espn({"odds": [{"moneyline": {"home": {"close": {"odds": "-110"}}, "away": {"close": {"odds": "+280"}}, "draw": {"open": {"odds": "+260"}}}}]})["N"], 3.6)
        self.assertEqual(cotes.bilan([{"cote": 1.5, "juste": True}, {"cote": 1.5, "juste": False}, {"cote": None, "juste": True}, {"cote": 2, "juste": None}]),
                         {"paris": 2, "justes": 1, "gain": -.5, "cote": 1.5})
        with TemporaryDirectory() as dossier:
            dossier = Path(dossier)
            (dossier / "2627").mkdir()
            tete = "Div,Date,Time,HomeTeam,AwayTeam,FTHG,FTAG,B365H,B365D,B365A,AvgH,AvgD,AvgA\n"
            (dossier / "2627" / "F1.csv").write_text(tete + "F1,26/12/2026,20:00,A,B,1,0,1.9,3,4,2,3,4\nF1,27/12/2026,20:00,C,D,1,0,1.9,3,4,,,\n")
            lues = cotes.charger(dossier)
            self.assertEqual((lues["2026-12-26", "A", "B"]["1"], lues["2026-12-27", "C", "D"]["1"]), (2.0, 1.9))
            ligne = {"date": "2026-12-26", "domicile": "A", "exterieur": "B", "marche": "1", "juste": None}
            fichier, fiche = dossier / "journal.json", {**ligne, "pronostic": {"marche": "1"}}
            fichier.write_text(json.dumps([ligne]))
            coter([fiche], fichier, lues, {})
            self.assertEqual((fiche["pronostic"]["cote"], fiche["cotes"]["N"]), (2.0, 3.0))
            lues["2026-12-26", "A", "B"]["1"] = 1.5
            coter([fiche], fichier, lues, {})
            self.assertEqual(fiche["pronostic"]["cote"], 2.0)       # une cote notée ne change plus

    def test_risque(self):
        jour = date(2026, 12, 29)
        def f(nom, dom, ext, trio, heure="20:00", buts=(2.6, 1.45)):
            return {"date": jour.isoformat(), "div": "E0", "championnat": "Premier League", "domicile": nom, "exterieur": nom + "2", "pronostic": None,
                    "coup_d_envoi": f"2026-12-29T{heure}:00+00:00", "forces": {"dom": dom, "ext": ext, "plus15": .75, "plus25": .5, "btts": .5},
                    "cotes": {**dict(zip(("1", "N", "2"), trio)), "O2.5": buts[0], "U2.5": buts[1]}}
        fiches = [f("A", .7, .1, (1.45, 4.5, 7)), f("B", .1, .65, (6, 4.2, 1.55)), f("D", .9, .05, (1.1, 9, 20)), f("E", .8, .1, (1.4, 5, 8), "08:00"),
                  f("G", .7, .1, (1.44, 4.6, 7), buts=(1.5, 2.5)), f("H", .4, .3, (2.4, 3.3, 3), buts=(1.6, 2.3))]
        with TemporaryDirectory() as dossier:
            fichier = Path(dossier) / "risque.json"
            tenir = lambda fiches, matchs: risque.tenir(fichier, fiches, matchs, jour, "2026-12-29T10:00:00+00:00", suivi.verdict)["tickets"]
            tickets_ = {t["genre"]: t for t in tenir(fiches, [])}
            vainqueurs = tickets_["vainqueurs"]
            self.assertEqual([p["texte"] for p in vainqueurs["paris"]], ["G gagne", "A gagne"])     # D paie trop peu, E a commencé
            self.assertEqual(len({p["domicile"] for t in tickets_.values() for p in t["paris"]}), 4)
            self.assertTrue(all(t["cote"] >= 2 for t in tickets_.values()))
            fiches[0]["cotes"]["1"] = 1.9
            self.assertEqual({t["cote"] for t in tenir(fiches, [])}, {t["cote"] for t in tickets_.values()})      # figés
            m = lambda n, b: match(jour, n, n + "2", b)
            trouver = lambda ts: next(t for t in ts if t["genre"] == "vainqueurs")["juste"]
            self.assertIsNone(trouver(tenir([], [m("A", (1, 0))])))
            self.assertIs(trouver(tenir([], [m("A", (1, 0)), m("G", (1, 1))])), False)
        a, b = risque.buts_attendus(.5, .25, .55)
        self.assertGreater(a, b)
        self.assertLess(risque.corriger(.8, "1", {"1": {"justes": 50, "prevu": 80}}), .8)
        self.assertEqual(risque.corriger(.8, "2", {}), .8)

    def test_suivi(self):
        jour = date(2026, 12, 29)
        fiche = lambda c: {"date": jour.isoformat(), "div": "F1", "domicile": "A", "exterieur": "B", "marches": [{"marche": "1X", "chance": c}, {"marche": "O1.5", "chance": .7}, {"marche": "2", "chance": .2}]}
        with TemporaryDirectory() as dossier:
            fichier = Path(dossier) / "marches.json"
            suivi.tenir(fichier, [fiche(.8)], [], jour)
            d = suivi.tenir(fichier, [fiche(.9)], [match(jour, "A", "B", (1, 0))], jour)
            ligne, = d["matchs"]
            self.assertEqual((ligne["chances"]["1X"], ligne["score"], ligne["justes"]), (.8, "1-0", {"1X": True, "O1.5": False, "2": False}))
            self.assertEqual(d["marches"], {"1X": {"total": 1, "justes": 1, "prevu": .8}, "O1.5": {"total": 1, "justes": 0, "prevu": .7}})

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
