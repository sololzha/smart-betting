"""Tickets risqués, cote totale entre 2 et 3 : un ticket de deux vainqueurs et un ticket qui mélange les marchés.

Les règles viennent de matchs rejoués de 2015 à 2026 (voir TEST). Aucune ne gagne d'argent sur la durée : c'est un jeu fictif."""
import json
from datetime import date, timedelta
from functools import lru_cache
from itertools import combinations
from math import exp
from pathlib import Path

import cotes
from strategie import libelle

COTE_MIN, COTE_MAX, COTE_PARI, CHANCE_PARI = 2, 3, 1.25, .5
D_AVANCE, CANDIDATS = 2, 16
VAINQUEURS, BUTS = ("1", "2"), ("O1.5", "O2.5", "U2.5", "BTTS")
QUESTIONS = {"1": "dom", "2": "ext", "O1.5": "plus15", "O2.5": "plus25", "BTTS": "btts"}
MARGE_ESTIMEE = 1.06      # ce que prend en général un bookmaker sur ces marchés
TEST = {"vainqueurs": {"paris": 1228, "justes": 525, "gain": -53.35, "cote": 2.263}, "melange": {"paris": 967, "justes": 429, "gain": -65.71, "cote": 2.106}}


@lru_cache(4096)
def buts_attendus(p1: float, p2: float, plus25: float) -> tuple[float, float]:
    """Les buts de chaque équipe qui expliquent à la fois le vainqueur et le nombre de buts des bookmakers (loi de Poisson)."""
    bas, haut = .4, 7.
    for _ in range(30):
        total = (bas + haut) / 2
        bas, haut = (total, haut) if 1 - exp(-total) * (1 + total + total * total / 2) < plus25 else (bas, total)
    def ecart(difference):
        a, b = (total + difference) / 2, (total - difference) / 2
        p, q = [exp(-a)], [exp(-b)]
        for k in range(1, 11):
            p.append(p[-1] * a / k)
            q.append(q[-1] * b / k)
        return sum(x * y * ((i > j) - (j > i)) for i, x in enumerate(p) for j, y in enumerate(q))
    bas, haut = .1 - total, total - .1
    for _ in range(22):
        milieu = (bas + haut) / 2
        bas, haut = (milieu, haut) if ecart(milieu) < p1 - p2 else (bas, milieu)
    return (total + milieu) / 2, (total - milieu) / 2


def paris_possibles(forces: dict, lues: dict) -> dict:
    """{marché: (chance, cote, cote estimée ?)}. La chance vient pour moitié de l'IA, pour moitié des bookmakers sans leur marge."""
    marge = sum(1 / lues[i] for i in ("1", "N", "2"))
    juste = {"1": 1 / lues["1"] / marge, "2": 1 / lues["2"] / marge}
    prix = {"1": lues["1"], "2": lues["2"]}
    if lues.get("O2.5") and lues.get("U2.5"):
        juste["O2.5"] = 1 / lues["O2.5"] / (1 / lues["O2.5"] + 1 / lues["U2.5"])
        prix.update({"O2.5": lues["O2.5"], "U2.5": lues["U2.5"]})
        a, b = buts_attendus(round(juste["1"], 3), round(juste["2"], 3), round(juste["O2.5"], 3))
        juste["O1.5"], juste["BTTS"] = 1 - exp(-a - b) * (1 + a + b), (1 - exp(-a)) * (1 - exp(-b))
    sortie = {m: (.5 * p + .5 * forces[QUESTIONS[m]], prix.get(m) or round(1 / p / MARGE_ESTIMEE, 2), m not in prix) for m, p in juste.items() if QUESTIONS[m] in forces}
    if "O2.5" in sortie:
        sortie["U2.5"] = (1 - sortie["O2.5"][0], prix["U2.5"], False)
    return sortie


def corriger(chance: float, marche: str, bilans: dict) -> float:
    """L'IA apprend de ses vrais résultats : si un marché passe moins souvent que prévu, elle y croit moins. Il en faut beaucoup pour la convaincre."""
    b = bilans.get(marche)
    return min(.97, chance * (300 + b["justes"]) / (300 + b["prevu"])) if b else chance


def composer(paris: list[dict], genre: str) -> tuple[dict, dict] | None:
    """La paire la plus probable parmi celles qui paient assez, sur deux matchs différents."""
    marches = VAINQUEURS if genre == "vainqueurs" else VAINQUEURS + BUTS
    par_match = {}
    for p in sorted(paris, key=lambda p: -p["chance"]):
        if p["marche"] in marches and p["cote"] >= COTE_PARI and p["chance"] >= CHANCE_PARI:
            par_match.setdefault((p["domicile"], p["exterieur"]), []).append(p)
    retenus = sorted((p for liste in par_match.values() for p in liste[:2]), key=lambda p: -p["chance"])[:CANDIDATS]
    famille = lambda p: "vainqueur" if p["marche"] in VAINQUEURS else p["marche"]
    paires = [(a, b) for a, b in combinations(retenus, 2)
              if a["domicile"] != b["domicile"] and COTE_MIN <= a["cote"] * b["cote"] <= COTE_MAX and (genre == "vainqueurs" or famille(a) != famille(b))]
    return max(paires, key=lambda p: p[0]["chance"] * p[1]["chance"], default=None)


def candidats(fiches, instant, bilans) -> list[dict]:
    sortie = []
    for f in fiches:
        if f.get("score") or not f.get("forces") or not f.get("cotes") or not f.get("coup_d_envoi") or f["coup_d_envoi"] <= instant:
            continue
        for marche, (chance, cote, estimee) in paris_possibles(f["forces"], f["cotes"]).items():
            sortie.append({**{c: f[c] for c in ("date", "div", "championnat", "domicile", "exterieur", "coup_d_envoi")}, "marche": marche,
                           "texte": libelle(marche, {"dom": f["domicile"], "ext": f["exterieur"]}), "chance": round(corriger(chance, marche, bilans), 3),
                           "cote": cote, "estimee": estimee, "score": None, "juste": None})
    return sortie


def tenir(fichier: Path, fiches, matchs, aujourd_hui: date, instant: str, verdict, bilans: dict | None = None) -> dict:
    """Un ticket publié ne change plus, ni sa cote ; il est réglé avec les vrais scores."""
    tickets = json.loads(fichier.read_text(encoding="utf-8"))["tickets"] if fichier.exists() else []
    possibles = candidats(fiches, instant, bilans or {})
    for jour in sorted({p["date"] for p in possibles}):
        if date.fromisoformat(jour) > aujourd_hui + timedelta(days=D_AVANCE):
            continue
        for genre in ("vainqueurs", "melange"):
            deja = [t for t in tickets if t["date"] == jour]
            if any(t["genre"] == genre for t in deja):
                continue
            pris = {p["domicile"] for t in deja for p in t["paris"]}
            paire = composer([p for p in possibles if p["date"] == jour and p["domicile"] not in pris], genre)
            if paire:
                tickets.append({"date": jour, "genre": genre, "cote": round(paire[0]["cote"] * paire[1]["cote"], 2), "chance": round(paire[0]["chance"] * paire[1]["chance"], 3),
                                "publie_le": aujourd_hui.isoformat(), "juste": None, "paris": list(paire)})
    joues = {(m["dom"], m["ext"], m["jour"] + timedelta(days=e)): m for m in matchs[-3000:] for e in (-1, 0, 1)}
    for ticket in tickets:
        for p in ticket["paris"]:
            match = joues.get((p["domicile"], p["exterieur"], date.fromisoformat(p["date"]))) if p["juste"] is None else None
            if match:
                p["score"], p["juste"] = "{}-{}".format(*match["buts"]), verdict(p["marche"], match)
        sorts = [p["juste"] for p in ticket["paris"]]
        ticket["juste"] = False if False in sorts else True if all(sorts) else None
    tickets.sort(key=lambda t: (t["date"], -t["chance"]))
    donnees = {"tickets": tickets, "test": TEST, "direct": {g: cotes.bilan([t for t in tickets if t["genre"] == g]) for g in ("vainqueurs", "melange")}}
    fichier.write_text(json.dumps(donnees, ensure_ascii=False, indent=1), encoding="utf-8")
    return donnees
