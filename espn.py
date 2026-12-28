"""Calendrier et scores récents, sans clé : ESPN les donne plus tôt que football-data.co.uk."""
import json
import re
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import cotes
from donnees import saison_de

ADRESSE = "https://site.api.espn.com/apis/site/v2/sports/soccer/{ligue}/scoreboard?dates={jour:%Y%m%d}"
LIGUES = {"E0": "eng.1", "E1": "eng.2", "E2": "eng.3", "F1": "fra.1", "F2": "fra.2", "SP1": "esp.1", "SP2": "esp.2", "I1": "ita.1",
          "I2": "ita.2", "D1": "ger.1", "D2": "ger.2", "N1": "ned.1", "B1": "bel.1", "P1": "por.1", "T1": "tur.1", "SC0": "sco.1"}
STATS = {"tirs": "totalShots", "cadres": "shotsOnTarget", "corners": "wonCorners"}
LONDRES = ZoneInfo("Europe/London")     # l'historique est daté à l'heure de Londres


def noms() -> dict[str, str]:
    """{numéro ESPN: nom du club dans l'historique}, d'après la liste des logos."""
    texte = (Path(__file__).parent / "site" / "logos.js").read_text(encoding="utf-8").split("window.SANS_SOMBRE")[0]
    return {numero: a or b for a, b, numero in re.findall(r"""(?:'([^'\n]+)'|"([^"\n]+)"): (\d+)""", texte)}


def traduire(evenement: dict, div: str, clubs: dict) -> dict | None:
    """Un match ESPN au format de l'historique ; None si reporté, annulé ou club inconnu."""
    camps = {c["homeAway"]: c for c in evenement["competitions"][0]["competitors"]}
    dom, ext = (clubs.get(str(camps[c]["team"]["id"])) for c in ("home", "away"))
    etat = evenement["status"]["type"]
    if not dom or not ext:
        inconnus = [c["team"].get("displayName") for c in camps.values() if str(c["team"]["id"]) not in clubs]
        print(f"Club ESPN sans correspondance : {inconnus} ({div})")
        return None
    fini = etat["name"] in ("STATUS_FULL_TIME", "STATUS_FINAL")
    if not fini and etat["state"] not in ("pre", "in") or etat["name"] in ("STATUS_POSTPONED", "STATUS_CANCELED", "STATUS_ABANDONED"):
        return None
    instant = datetime.fromisoformat(evenement["date"].replace("Z", "+00:00")).astimezone(LONDRES)
    match = {"div": div, "jour": instant.date(), "heure": f"{instant:%H:%M}", "saison": saison_de(instant.date()), "dom": dom, "ext": ext,
             "buts": (int(camps["home"]["score"]), int(camps["away"]["score"])) if fini else None, "mi_temps": None}
    if not fini and etat["state"] == "pre":
        match["cotes"] = cotes.d_espn(evenement["competitions"][0])
    for nom, cle in STATS.items():
        valeurs = [next((float(s["displayValue"]) for s in camps[c].get("statistics", []) if s["name"] == cle), None) for c in ("home", "away")]
        match[nom] = tuple(valeurs) if fini and None not in valeurs and sum(valeurs) else None
    return match


def lire(aujourd_hui: date, avant: int = 6, apres: int = 4) -> list[dict] | None:
    """Les matchs récents et à venir, ou None si ESPN ne répond pas."""
    clubs, demandes = noms(), [(div, aujourd_hui + timedelta(days=n)) for div in LIGUES for n in range(-avant, apres + 1)]

    def demander(demande):
        div, jour = demande
        requete = urllib.request.Request(ADRESSE.format(ligue=LIGUES[div], jour=jour), headers={"User-Agent": "foot-ia/1.0"})
        try:
            with urllib.request.urlopen(requete, timeout=30) as reponse:
                return [(div, e) for e in json.load(reponse).get("events", [])]
        except (OSError, ValueError) as erreur:
            print(f"ESPN n'a pas répondu : {div} {jour} ({erreur})")
            return None

    with ThreadPoolExecutor(8) as equipe:
        reponses = list(equipe.map(demander, demandes))
    if sum(r is None for r in reponses) > len(reponses) // 4:
        return None
    vus = {e["id"]: (div, e) for r in reponses if r for div, e in r}
    return [m for div, e in vus.values() if (m := traduire(e, div, clubs))]


def fusionner(matchs: list[dict], prochains: list[dict], recents: list[dict]) -> tuple[list[dict], list[dict]]:
    """Ajoute ce que l'historique n'a pas encore ; ESPN l'emporte pour le calendrier."""
    connus = {}
    for m in matchs[-3000:]:
        connus.setdefault((m["dom"], m["ext"]), []).append(m["jour"])
    nouveaux = [m for m in recents if m["buts"] is not None
                and not any(abs((m["jour"] - j).days) <= 2 for j in connus.get((m["dom"], m["ext"]), []))]
    clubs = {m[c] for m in matchs if m["saison"] >= matchs[-1]["saison"] - 12 for c in ("dom", "ext")} if matchs else set()
    for club in sorted({m[c] for m in recents for c in ("dom", "ext")} - clubs):
        print(f"Club absent de l'historique : {club}")
    actuels = {m[c] for m in matchs if m["saison"] == matchs[-1]["saison"] for c in ("dom", "ext")} if matchs else set()
    if orphelins := sorted(actuels - set(noms().values())):
        print(f"Clubs de cette saison sans numéro ESPN : {orphelins}")
    cales = {(m["dom"], m["ext"]): m for m in [*prochains, *(m for m in recents if m["buts"] is None)]}
    for m in recents:
        if m["buts"] is not None:
            cales.pop((m["dom"], m["ext"]), None)
    return (sorted([*matchs, *nouveaux], key=lambda m: (m["jour"], m["div"], m["dom"])),
            sorted(cales.values(), key=lambda m: (m["jour"], m["heure"], m["div"], m["dom"])))
