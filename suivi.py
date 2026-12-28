"""Garde tout ce que l'IA a annoncé, match par match et marché par marché, puis le compare aux vrais scores.

`python suivi.py` affiche le point complet : pronostics, tickets, marchés, argent."""
import json
from datetime import date, timedelta
from pathlib import Path

from cerveau import reponses
from strategie import MARCHES, libelle, resultat

DOSSIER = Path(__file__).parent / "site" / "data"
SEUIL = .5          # un marché compte quand l'IA le croyait plus probable qu'improbable


def verdict(marche, match):
    return resultat(marche, {n: y[0] for n, y in reponses([match]).items()})


def tenir(fichier: Path, fiches, matchs, aujourd_hui: date) -> dict:
    """Ce qui est annoncé est figé la première fois ; seul le résultat s'ajoute ensuite."""
    lignes = json.loads(fichier.read_text(encoding="utf-8"))["matchs"] if fichier.exists() else []
    connus = {(l["domicile"], l["exterieur"], l["date"]) for l in lignes}
    for f in fiches:
        if f["marches"] and not f.get("score") and (f["domicile"], f["exterieur"], f["date"]) not in connus:
            lignes.append({**{c: f[c] for c in ("date", "div", "domicile", "exterieur")}, "publie_le": aujourd_hui.isoformat(),
                           "chances": {m["marche"]: m["chance"] for m in f["marches"]}, "score": None, "justes": None})
    joues = {(m["dom"], m["ext"], m["jour"] + timedelta(days=e)): m for m in matchs[-3000:] for e in (-1, 0, 1)}
    for l in lignes:
        match = joues.get((l["domicile"], l["exterieur"], date.fromisoformat(l["date"])))
        if match and (l["justes"] is None or None in l["justes"].values()):     # la mi-temps arrive parfois plus tard
            l["score"], l["justes"] = "{}-{}".format(*match["buts"]), {m: verdict(m, match) for m in l["chances"]}
    donnees = {"matchs": lignes, "marches": bilan(lignes)}
    fichier.write_text(json.dumps(donnees, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return donnees


def bilan(lignes) -> dict:
    """{marché: combien de fois annoncé probable, combien de fois juste, combien attendu}"""
    sortie = {}
    for l in lignes:
        for m, chance in l["chances"].items():
            juste = (l["justes"] or {}).get(m)
            if chance >= SEUIL and juste is not None:
                b = sortie.setdefault(m, {"total": 0, "justes": 0, "prevu": 0})
                b["total"], b["justes"], b["prevu"] = b["total"] + 1, b["justes"] + juste, round(b["prevu"] + chance, 3)
    return sortie


def rapport(dossier: Path = DOSSIER) -> str:
    lire = lambda nom: json.loads((dossier / f"{nom}.json").read_text(encoding="utf-8"))
    journal, argent, risque, suivi = (lire(n) for n in ("journal", "argent", "risque", "marches"))
    pour100 = lambda b: f"{b['justes']}/{b['paris']} justes, cote moyenne {b['cote']:.2f}, {100 * b['gain'] / b['paris']:+.2f} € pour 100 €" if b else "rien de réglé"
    regles = [l for l in journal if l["juste"] is not None]
    texte = [f"Mise à jour : {lire('pronostics')['mis_a_jour']}", f"Pronostics : {sum(l['juste'] for l in regles)}/{len(regles)} justes, {sum(l['confiance'] for l in regles):.1f} attendus, {len(journal) - len(regles)} en attente"]
    for niveau in ("sûr", "solide"):
        l = [x["juste"] for x in regles if x["niveau"] == niveau]
        texte.append(f"  {niveau} : {sum(l)}/{len(l)}")
    texte += [f"En argent : {pour100(argent['direct'])}", *(f"Tickets risqués, {g} : {pour100(b)}" for g, b in risque["direct"].items())]
    texte += [f"  {t['date']} {t['genre']} cote {t['cote']} {({None: 'en attente', True: 'GAGNÉ', False: 'perdu'})[t['juste']]} : " + " + ".join(f"{p['domicile']}-{p['exterieur']} {p['texte']} ({p['score'] or 'à venir'})" for p in t["paris"]) for t in risque["tickets"][-14:]]
    texte.append("Marchés que l'IA croyait probables à 50 % ou plus :")
    for m, b in sorted(suivi["marches"].items(), key=lambda x: -x[1]["justes"] / x[1]["total"]):
        texte.append(f"  {libelle(m, {'dom': 'Domicile', 'ext': 'Extérieur'}):32} {b['justes']}/{b['total']} justes, {b['prevu']:.1f} attendus")
    return "\n".join(texte)


if __name__ == "__main__":
    print(rapport())
