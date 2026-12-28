"""Pronostique les prochains matchs, écrit pronostics.json et tient le journal des résultats."""
import argparse
import json
import re
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import numpy as np

import cotes
import donnees
import espn
import risque
import suivi
from cerveau import Cerveau, reponses
from connaissance import NOMS, etudier
from strategie import DEBUT_DE_SAISON, choisir, composer_tickets, libelle, propositions, resultat

ICI = Path(__file__).parent


def analyser(marche, x, match):
    """Les faits du terrain qui portent le pronostic, puis ce qui peut le faire échouer."""
    v = dict(zip(NOMS, x))
    ecrire = lambda phrases: [re.sub(r"(\d)\.(\d)", r"\1,\2", texte) for vrai, texte in phrases if vrai]
    if marche not in ("1", "2", "1X", "X2"):
        total = (v["attaque_dom"] + v["defense_dom"] + v["attaque_ext"] + v["defense_ext"]) / 2
        plus25 = (v["plus25_10_dom"] + v["plus25_10_ext"]) / 2
        faits = [(total, 2.7, f"Leurs matchs récents donnent {total:.1f} buts en moyenne"),
                 (plus25, .5, f"{plus25:.0%} de leurs 10 derniers matchs ont dépassé 2,5 buts".replace("%", " %"))]
        beaucoup = marche in ("O2.5", "BTTS")
        pour = ecrire(((valeur >= seuil) == beaucoup, texte) for valeur, seuil, texte in faits)
        contre = ecrire(((valeur >= seuil) != beaucoup, texte) for valeur, seuil, texte in faits)
        return pour or ["L’ensemble des indicateurs va dans ce sens, sans facteur dominant"], (
            contre or ["Un but très tôt peut changer tout le match"])[0]

    a, b = ("dom", "ext") if marche in ("1", "1X") else ("ext", "dom")
    A, B = match[a], match[b]
    points = lambda e: f"{v[f'points5_{e}']:.1f} point{'s' if v[f'points5_{e}'] >= 1.95 else ''} par match sur les 5 derniers"
    buts = lambda cle: f"{v[cle]:.1f} but{'s' if v[cle] >= 1.95 else ''} par match"
    lieu = {"dom": "à domicile", "ext": "à l’extérieur"}
    ecart = v["elo_ecart"] * (1 if a == "dom" else -1)
    pour = ecrire([
        (ecart > 50, f"{A} a un niveau {'nettement ' if ecart > 120 else ''}supérieur sur la durée"),
        (v[f"points5_{a}"] >= 2, f"{A} prend {points(a)}"),
        (v[f"points5_{b}"] <= .8, f"{B} ne prend que {points(b)}" if v[f"points5_{b}"] else f"{B} a perdu ses 5 derniers matchs"),
        (v[f"defense_lieu_{b}"] >= 1.6, f"{B} encaisse {buts(f'defense_lieu_{b}')} {lieu[b]}"),
        (v[f"attaque_lieu_{a}"] >= 1.6, f"{A} marque {buts(f'attaque_lieu_{a}')} {lieu[a]}"),
        (v[f"repos_{a}"] - v[f"repos_{b}"] >= 3, f"{A} a eu plus de repos"),
    ])
    contre = ecrire([
        (v[f"points5_{b}"] >= 1.8, f"{B} est en forme : {points(b)}"),
        (v[f"points5_{a}"] <= 1, f"{A} traverse une mauvaise passe : {points(a)}"),
        (v[f"defense_lieu_{a}"] >= 1.5, f"{A} encaisse {buts(f'defense_lieu_{a}')} {lieu[a]}"),
        (v[f"repos_{b}"] - v[f"repos_{a}"] >= 3, f"{B} a eu plus de repos"),
        (marche in ("1", "2"), "Un match nul suffit à faire échouer ce pronostic"),
    ])
    return pour[:2] or ["L’ensemble des indicateurs va dans ce sens, sans facteur dominant"], (
        contre or ["Rien de net dans les chiffres. Restent les absences, que l’IA ne connaît pas"])[0]


def coup_d_envoi(match):
    """Le calendrier donne l'heure de Londres ; on publie l'instant exact."""
    try:
        heure = time.fromisoformat(match["heure"])
    except ValueError:
        return None
    return datetime.combine(match["jour"], heure, ZoneInfo("Europe/London")).astimezone(timezone.utc).isoformat()


def portrait(nom, memoire, lieu):
    equipe = memoire.equipes[nom]
    chiffre = lambda cle: round(equipe.moyennes[cle], 1) if cle in equipe.moyennes else None
    return {"forme": ["V" if p == 3 else "N" if p else "D" for _, _, p in list(equipe.recents)[-5:]],
            "marques": chiffre(f"marques_{lieu}"), "encaisses": chiffre(f"encaisses_{lieu}"),
            "tirs_cadres": chiffre("cadres"), "points_match": round(equipe.points / equipe.joues, 1) if equipe.joues else None}


def pronostiquer(matchs, prochains):
    X, memoire = etudier(matchs)
    cibles = reponses(matchs)
    saisons = np.array([m["saison"] for m in matchs])
    divisions = np.array([m["div"] for m in matchs])
    utiles, recents = saisons > saisons.min(), saisons >= saisons.max() - 3
    cerveau = Cerveau().apprendre(X[utiles], {n: y[utiles] for n, y in cibles.items()})
    vecteurs = np.array([memoire.decrire(m) for m in prochains], float)
    estimations, sortie = cerveau.estimer(vecteurs), []
    joues = NOMS.index("joues_dom"), NOMS.index("joues_ext")
    for i, match in enumerate(prochains):
        ligue = recents & (divisions == match["div"])
        fiche = {"championnat": donnees.CHAMPIONNATS[match["div"]], "div": match["div"], "date": match["jour"].isoformat(),
                 "coup_d_envoi": coup_d_envoi(match), "domicile": match["dom"], "exterieur": match["ext"], "equipes": {"domicile": portrait(match["dom"], memoire, "dom"), "exterieur": portrait(match["ext"], memoire, "ext")},
                 "pronostic": None, "marches": []}
        sortie.append(fiche)
        if not ligue.any():
            continue
        liste = propositions(estimations, i, {n: float(np.nanmean(y[ligue])) for n, y in cibles.items()})
        fiche["marches"] = [{"marche": p["marche"], "texte": libelle(p["marche"], match), "chance": round(p["chance"], 3)} for p in liste]
        if min(vecteurs[i, joues]) >= DEBUT_DE_SAISON:
            fiche["forces"] = {q: round(float(estimations[q][0][i]), 3) for q in ("dom", "ext", "plus15", "plus25", "btts")}
        choix = choisir(liste, *vecteurs[i, joues])
        if choix:
            pour, risque = analyser(choix["marche"], vecteurs[i], match)
            fiche["pronostic"] = {"marche": choix["marche"], "texte": libelle(choix["marche"], match), "confiance": round(choix["confiance"], 3),
                                  "niveau": choix["niveau"], "raisons": pour, "risque": risque}
    return sorted(sortie, key=lambda f: -(f["pronostic"] or {"confiance": 0})["confiance"])


def figer(fiches, fichier):
    """Un pronostic déjà publié ne change plus : l'application montre celui du journal."""
    publies = {(l["date"], l["domicile"], l["exterieur"]): l for l in json.loads(fichier.read_text(encoding="utf-8"))}
    for fiche in fiches:
        ligne = publies.get((fiche["date"], fiche["domicile"], fiche["exterieur"]))
        if ligne:
            fiche["pronostic"] = {cle: ligne[cle] for cle in ("marche", "texte", "confiance", "niveau", "raisons", "risque")}


def coter(fiches, fichier, lues, secours):
    """Met la cote sur chaque pronostic. Dans le journal, elle est figée la première fois qu'elle est connue."""
    chercher = lambda l: {**(secours.get((l["domicile"], l["exterieur"])) or {}), **(cotes.trouver(lues, l["date"], l["domicile"], l["exterieur"]) or {})} or None
    journal = json.loads(fichier.read_text(encoding="utf-8"))
    for ligne in journal:
        if not ligne.get("cote"):
            ligne["cote"] = cotes.du_pari(ligne["marche"], chercher(ligne) if ligne["juste"] is None else cotes.trouver(lues, ligne["date"], ligne["domicile"], ligne["exterieur"]))
    fichier.write_text(json.dumps(journal, ensure_ascii=False, indent=1), encoding="utf-8")
    figees = {(l["date"], l["domicile"], l["exterieur"]): l["cote"] for l in journal}
    for fiche in fiches:
        if not fiche.get("score"):
            fiche["cotes"] = chercher(fiche)
        if fiche["pronostic"]:
            fiche["pronostic"]["cote"] = figees.get((fiche["date"], fiche["domicile"], fiche["exterieur"]))
    return journal


def argent(dossier, lues, journal):
    """Le bilan en argent : en direct, et sur les matchs rejoués en test."""
    fichier, rejoues = dossier / "fiabilite.json", []
    if fichier.exists():
        champs = ("date", "championnat", "div", "domicile", "exterieur", "score", "marche", "texte", "confiance", "juste")
        lancement = min((l["publie_le"] for l in journal), default="9999")
        rejoues = [dict(zip(champs, l)) for l in json.loads(fichier.read_text(encoding="utf-8"))["calendrier"]]
        rejoues = [{**l, "cote": cotes.du_pari(l["marche"], cotes.trouver(lues, l["date"], l["domicile"], l["exterieur"]))} for l in rejoues if l["date"] < lancement]
    valeur = [l for l in rejoues if l["cote"] and l["cote"] * l["confiance"] > 1]
    return {"direct": cotes.bilan(journal), "test": cotes.bilan(rejoues), "test_bien_payes": cotes.bilan(valeur),
            "depuis": rejoues[0]["date"] if rejoues else None,
            "cotes": {f"{l['date']}|{l['domicile']}|{l['exterieur']}": l["cote"] for l in rejoues if l["cote"]}}


def garder(fiches, anciennes, matchs, aujourd_hui):
    """Un match du jour reste affiché quand il est terminé, avec son score."""
    presents, joues = {(f["domicile"], f["exterieur"]) for f in fiches}, {(m["dom"], m["ext"], m["jour"].isoformat()): m for m in matchs[-3000:]}
    for f in anciennes:
        if f["date"] >= aujourd_hui.isoformat() and (f["domicile"], f["exterieur"]) not in presents:
            match = joues.get((f["domicile"], f["exterieur"], f["date"]))
            if match:
                fiches.append({**f, "score": "{}-{}".format(*match["buts"])})


def tickets(fiches, anciens=()):
    """Des tickets de deux matchs du même jour, assez sûrs. Un ticket déjà publié ne change plus."""
    presents = {(f["domicile"], f["exterieur"]) for f in fiches if f["pronostic"]}
    sortie = [t for t in anciens if all((m["domicile"], m["exterieur"]) in presents for m in t["matchs"])]
    pris = {(m["domicile"], m["exterieur"]) for t in sortie for m in t["matchs"]}
    for jour in sorted({f["date"] for f in fiches}):
        retenues = [f for f in fiches if f["date"] == jour and f["pronostic"] and not f.get("score") and (f["domicile"], f["exterieur"]) not in pris]
        for positions, confiance in composer_tickets([f["pronostic"]["confiance"] for f in retenues]):
            sortie.append({"date": jour, "confiance": round(confiance, 3),
                           "matchs": [{"domicile": retenues[i]["domicile"], "exterieur": retenues[i]["exterieur"]} for i in positions]})
    return sorted(sortie, key=lambda t: -t["confiance"])


def tenir_journal(fichier, fiches, matchs, aujourd_hui):
    """Un pronostic est figé la première fois qu'il est publié, puis réglé avec le score réel."""
    journal = json.loads(fichier.read_text(encoding="utf-8")) if fichier.exists() else []
    connus = {(l["date"], l["domicile"], l["exterieur"]) for l in journal}
    for fiche in fiches:
        if fiche["pronostic"] and (fiche["date"], fiche["domicile"], fiche["exterieur"]) not in connus:
            journal.append({**{k: fiche.get(k) for k in ("date", "championnat", "div", "domicile", "exterieur")}, **fiche["pronostic"],
                            "publie_le": aujourd_hui.isoformat(), "score": None, "juste": None})
    joues = {(m["jour"].isoformat(), m["dom"], m["ext"]): m for m in matchs[-20000:]}
    for ligne in journal:
        match = joues.get((ligne["date"], ligne["domicile"], ligne["exterieur"]))
        if ligne["juste"] is None and match:
            ligne["score"] = "{}-{}".format(*match["buts"])
            ligne["juste"] = resultat(ligne["marche"], {n: y[0] for n, y in reponses([match]).items()})
    fichier.write_text(json.dumps(journal, ensure_ascii=False, indent=1), encoding="utf-8")
    return [l["juste"] for l in journal if l["juste"] is not None]


def copie_locale(dossier):
    """Les mêmes données en script, pour ouvrir le site par double-clic."""
    contenu = {nom: json.loads((dossier / f"{nom}.json").read_text(encoding="utf-8"))
               for nom in ("pronostics", "journal", "fiabilite", "heure", "argent", "risque", "marches") if (dossier / f"{nom}.json").exists()}
    (dossier / "local.js").write_text("window.DONNEES = " + json.dumps(contenu, ensure_ascii=False, separators=(",", ":")) + ";", encoding="utf-8")


def main():
    analyse = argparse.ArgumentParser(description="Pronostique les prochains matchs de foot.")
    analyse.add_argument("--data", type=Path, default=donnees.DOSSIER)
    analyse.add_argument("--sortie", type=Path, default=ICI / "site" / "data")
    analyse.add_argument("--jours", type=int, default=4, help="au-delà, la forme aura changé avant le match")
    analyse.add_argument("--hors-ligne", action="store_true", help="ne télécharge rien")
    options = analyse.parse_args()
    aujourd_hui, recents = date.today(), None
    if not options.hors_ligne:
        saisons, calendrier = donnees.telecharger(options.data)
        recents = espn.lire(aujourd_hui, apres=options.jours)
        if not saisons or (recents is None and not calendrier):
            raise SystemExit("Les matchs récents n'ont pas pu être téléchargés : rien n'est publié, l'ancienne version reste en place.")
    matchs, prochains = donnees.charger(options.data), donnees.a_venir(options.data, aujourd_hui)
    if recents:
        matchs, prochains = espn.fusionner(matchs, prochains, recents)
    prochains = [m for m in prochains if aujourd_hui <= m["jour"] <= aujourd_hui + timedelta(days=options.jours)]
    if not matchs:
        raise SystemExit("Aucun historique trouvé : vérifie la connexion ou le dossier de données.")
    fiches = pronostiquer(matchs, prochains) if prochains else []
    options.sortie.mkdir(parents=True, exist_ok=True)
    bilan = tenir_journal(options.sortie / "journal.json", fiches, matchs, aujourd_hui)
    figer(fiches, options.sortie / "journal.json")
    publie = options.sortie / "pronostics.json"
    ancien = {"tickets": [], "matchs": [], **(json.loads(publie.read_text(encoding="utf-8")) if publie.exists() else {})}
    garder(fiches, ancien["matchs"], matchs, aujourd_hui)
    secours = {(m["dom"], m["ext"]): m["cotes"] for m in recents or [] if m.get("cotes")}
    lues = cotes.charger(options.data)
    journal = coter(fiches, options.sortie / "journal.json", lues, secours)
    (options.sortie / "argent.json").write_text(json.dumps(argent(options.sortie, lues, journal), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    suivis = suivi.tenir(options.sortie / "marches.json", fiches, matchs, aujourd_hui)
    risques = risque.tenir(options.sortie / "risque.json", fiches, matchs, aujourd_hui, datetime.now(timezone.utc).isoformat(), suivi.verdict, suivis["marches"])
    print(f"{sum(t['juste'] is None for t in risques['tickets'])} tickets risqués en attente.")
    avec = [f for f in fiches if f["pronostic"]]
    print(f"Matchs avec cotes : {sum(bool(f.get('cotes')) for f in fiches)} sur {len(fiches)}, dont {sum('O2.5' in (f.get('cotes') or {}) for f in fiches)} avec les buts. ESPN en donne {len(secours)}, dont {sum('O2.5' in c for c in secours.values())} avec les buts.")
    print(f"Cotes connues pour {sum(bool(f['pronostic']['cote']) for f in avec)} pronostics sur {len(avec)}.")
    (options.sortie / "heure.json").write_text(json.dumps({"instant": datetime.now(timezone.utc).isoformat(timespec="seconds")}), encoding="utf-8")
    (options.sortie / "pronostics.json").write_text(json.dumps(
        {"mis_a_jour": aujourd_hui.isoformat(), "dernier_match_connu": matchs[-1]["jour"].isoformat(),
         "bilan": {"regles": len(bilan), "justes": sum(bilan)}, "tickets": tickets(fiches, ancien["tickets"]), "matchs": fiches}, ensure_ascii=False, indent=1), encoding="utf-8")
    copie_locale(options.sortie)
    print(f"{len(fiches)} matchs étudiés, {sum(f['pronostic'] is not None for f in fiches)} pronostics retenus.\n")
    print(suivi.rapport(options.sortie) + "\n")
    for f in fiches:
        if f["pronostic"]:
            p = f["pronostic"]
            print(f"[{p['niveau']}] {p['confiance']:.0%}  {p['texte']}  |  {f['domicile']} - {f['exterieur']} ({f['championnat']}, {f['date']})")
            print("        " + ". ".join(p["raisons"]))


if __name__ == "__main__":
    main()
