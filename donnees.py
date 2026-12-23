"""Charge les matchs de foot (format football-data.co.uk) : data/<saison>/<division>.csv."""
import csv
import time
import urllib.request
from datetime import date, datetime
from pathlib import Path

DOSSIER = Path(__file__).parent / "data"
SITE = "https://www.football-data.co.uk"
CHAMPIONNATS = {
    "E0": "Premier League", "E1": "Championship", "E2": "League One", "F1": "Ligue 1", "F2": "Ligue 2",
    "SP1": "La Liga", "SP2": "La Liga 2", "I1": "Serie A", "I2": "Serie B", "D1": "Bundesliga",
    "D2": "Bundesliga 2", "N1": "Eredivisie", "B1": "Jupiler League", "P1": "Primeira Liga",
    "T1": "Süper Lig", "SC0": "Scottish Premiership",
}
STATS = {"tirs": ("HS", "AS"), "cadres": ("HST", "AST"), "corners": ("HC", "AC")}


def saison_de(jour: date) -> int:
    """Année de début de saison."""
    return jour.year - (jour.month < 7)


def code_saison(annee: int) -> str:
    return f"{annee % 100:02d}{(annee + 1) % 100:02d}"


def _jour(texte):
    for modele in ("%d/%m/%Y", "%d/%m/%y"):
        try:
            return datetime.strptime((texte or "").strip(), modele).date()
        except ValueError:
            pass
    return None


def _nombre(texte):
    try:
        return float(texte)
    except (TypeError, ValueError):
        return None


def lire(fichier: Path, division: str | None = None):
    with open(fichier, encoding="utf-8-sig", errors="replace", newline="") as flux:
        for ligne in csv.DictReader(flux):
            jour, div = _jour(ligne.get("Date")), division or ligne.get("Div")
            dom, ext = (ligne.get("HomeTeam") or "").strip(), (ligne.get("AwayTeam") or "").strip()
            if not jour or not dom or not ext or div not in CHAMPIONNATS:
                continue
            match = {"div": div, "jour": jour, "heure": ligne.get("Time") or "", "saison": saison_de(jour), "dom": dom, "ext": ext}
            buts = _nombre(ligne.get("FTHG")), _nombre(ligne.get("FTAG"))
            mi_temps = _nombre(ligne.get("HTHG")), _nombre(ligne.get("HTAG"))
            match["buts"] = None if None in buts else (int(buts[0]), int(buts[1]))
            match["mi_temps"] = None if None in mi_temps else (int(mi_temps[0]), int(mi_temps[1]))
            for nom, colonnes in STATS.items():
                valeurs = tuple(_nombre(ligne.get(c)) for c in colonnes)
                match[nom] = None if None in valeurs else valeurs
            yield match


def charger(dossier: Path = DOSSIER, depuis: int = 2009) -> list[dict]:
    """Tous les matchs joués, sans doublon, du plus ancien au plus récent."""
    matchs = {}
    for fichier in sorted(dossier.glob("[0-9][0-9][0-9][0-9]/*.csv")):
        for match in lire(fichier, fichier.stem):
            if match["buts"] is not None and match["saison"] >= depuis:
                matchs[match["jour"], match["dom"], match["ext"]] = match
    return sorted(matchs.values(), key=lambda m: (m["jour"], m["div"], m["dom"]))


def a_venir(dossier: Path = DOSSIER, aujourd_hui: date | None = None) -> list[dict]:
    fichier, aujourd_hui = dossier / "fixtures.csv", aujourd_hui or date.today()
    if not fichier.exists():
        return []
    matchs = [m for m in lire(fichier) if m["buts"] is None and m["jour"] >= aujourd_hui]
    return sorted(matchs, key=lambda m: (m["jour"], m["heure"], m["div"], m["dom"]))


def telecharger(dossier: Path = DOSSIER, depuis: int = 2009, aujourd_hui: date | None = None) -> tuple[bool, bool]:
    """Récupère l'historique une fois, puis la saison en cours et le calendrier. Dit lesquels ont pu être renouvelés."""
    renouveles, calendrier = 0, False
    en_cours = saison_de(aujourd_hui or date.today())
    cibles = [(f"{SITE}/fixtures.csv", dossier / "fixtures.csv", True)]
    for annee in range(depuis, en_cours + 1):
        for div in CHAMPIONNATS:
            code = code_saison(annee)
            cibles.append((f"{SITE}/mmz4281/{code}/{div}.csv", dossier / code / f"{div}.csv", annee == en_cours))
    for adresse, fichier, renouveler in cibles:
        frais = fichier.exists() and time.time() - fichier.stat().st_mtime < 36000     # inutile de redemander avant dix heures
        if fichier.exists() and (not renouveler or frais):
            calendrier |= fichier.name == "fixtures.csv"
            renouveles += renouveler and fichier.name != "fixtures.csv"
            continue
        fichier.parent.mkdir(parents=True, exist_ok=True)
        try:
            with urllib.request.urlopen(urllib.request.Request(adresse, headers={"User-Agent": "foot-ia/1.0"}), timeout=30) as reponse:
                contenu = reponse.read()
        except OSError as erreur:
            print(f"Non récupéré : {adresse} ({erreur})")
            continue
        if b"HomeTeam" in contenu[:3000]:
            fichier.write_bytes(contenu)
            calendrier |= fichier.name == "fixtures.csv"
            renouveles += renouveler and fichier.name != "fixtures.csv"
    return renouveles >= len(CHAMPIONNATS) // 2, calendrier
