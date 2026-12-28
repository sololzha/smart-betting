"""Cotes de chaque match, sans clé : calendrier et saisons de football-data.co.uk, puis ESPN en secours."""
import csv
from pathlib import Path

import donnees

ISSUES = {"1": ("AvgH", "B365H"), "N": ("AvgD", "B365D"), "2": ("AvgA", "B365A"), "O2.5": ("Avg>2.5", "B365>2.5"), "U2.5": ("Avg<2.5", "B365<2.5")}


def _cote(valeur):
    valeur = donnees._nombre(valeur)
    return round(valeur, 2) if valeur and 1 < valeur < 100 else None


def charger(dossier: Path, saisons: int = 2) -> dict:
    """{(jour, domicile, extérieur): cotes}, moyenne des bookmakers relevée avant le match, sinon Bet365."""
    fichiers = [f for d in sorted(dossier.glob("[0-9][0-9][0-9][0-9]"))[-saisons:] for f in sorted(d.glob("*.csv"))]
    trouvees = {}
    for fichier in [*fichiers, *([dossier / "fixtures.csv"] if (dossier / "fixtures.csv").exists() else [])]:
        with open(fichier, encoding="utf-8-sig", errors="replace", newline="") as flux:
            for ligne in csv.DictReader(flux):
                jour = donnees._jour(ligne.get("Date"))
                lues = {}
                for source in (0, 1):       # les trois issues viennent toujours de la même source
                    trio = {i: _cote(ligne.get(ISSUES[i][source])) for i in ("1", "N", "2")}
                    if None not in trio.values():
                        lues = trio
                        break
                for source in (0, 1):
                    duo = {i: _cote(ligne.get(ISSUES[i][source])) for i in ("O2.5", "U2.5")}
                    if None not in duo.values():
                        lues.update(duo)
                        break
                if jour and lues:
                    trouvees[jour.isoformat(), (ligne.get("HomeTeam") or "").strip(), (ligne.get("AwayTeam") or "").strip()] = lues
    return trouvees


def americaine(valeur):
    """-150 devient 1,67 et +120 devient 2,20."""
    try:
        n = float(str(valeur).replace("+", ""))
    except ValueError:
        return None
    return _cote(1 + (n / 100 if n > 0 else 100 / -n)) if abs(n) >= 100 else None


def d_espn(competition: dict) -> dict | None:
    """Les trois issues chez ESPN, qui n'apparaissent que peu avant le match."""
    for offre in competition.get("odds") or []:
        if not offre:
            continue
        lignes = offre.get("moneyline") or {}
        lire = lambda camp, champ: americaine((offre.get(champ) or {}).get("moneyLine") or ((lignes.get(camp) or {}).get("close") or (lignes.get(camp) or {}).get("open") or {}).get("odds"))
        trio = {"1": lire("home", "homeTeamOdds"), "N": lire("draw", "drawOdds"), "2": lire("away", "awayTeamOdds")}
        if None not in trio.values() and 1 < sum(1 / c for c in trio.values()) < 1.25:
            total = offre.get("total") or {}
            buts = lambda sens: americaine(offre.get(f"{sens}Odds") or ((total.get(sens) or {}).get("close") or (total.get(sens) or {}).get("open") or {}).get("odds"))
            duo = {"O2.5": buts("over"), "U2.5": buts("under")}
            if donnees._nombre(offre.get("overUnder")) == 2.5 and None not in duo.values() and 1 < sum(1 / c for c in duo.values()) < 1.25:
                trio.update(duo)
            return trio
    return None


def du_pari(marche: str, cotes: dict | None) -> float | None:
    """La cote d'un pronostic. « Ne perd pas » se calcule en partageant la mise entre la victoire et le nul."""
    if not cotes:
        return None
    if marche in ("1X", "X2"):
        a, n = cotes.get(marche.replace("X", "")), cotes.get("N")
        return round(1 / (1 / a + 1 / n), 2) if a and n else None
    return cotes.get(marche)


def trouver(cotes: dict, jour: str, dom: str, ext: str) -> dict | None:
    """Le calendrier peut avoir un jour d'écart selon le fuseau."""
    from datetime import date, timedelta
    for ecart in (0, 1, -1):
        if lues := cotes.get(((date.fromisoformat(jour) + timedelta(days=ecart)).isoformat(), dom, ext)):
            return lues
    return None


def bilan(lignes) -> dict | None:
    """Ce que rapporte la même mise sur chaque pronostic réglé dont la cote est connue. Gain pour 1 € misé, en tout."""
    regles = [(l["cote"], l["juste"]) for l in lignes if l.get("cote") and l["juste"] is not None]
    return {"paris": len(regles), "justes": sum(j for _, j in regles), "gain": round(sum(c * j - 1 for c, j in regles), 2),
            "cote": round(sum(c for c, _ in regles) / len(regles), 3)} if regles else None
