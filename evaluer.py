"""Rejoue le passé : l'IA apprend jusqu'à une saison, puis pronostique la suivante."""
import argparse
import json
import pickle
from pathlib import Path

import numpy as np

import donnees
from cerveau import Cerveau, reponses
from connaissance import NOMS, etudier
from strategie import choisir, composer_tickets, propositions, resultat, libelle


def rejouer(matchs, premiere=2017):
    X, _ = etudier(matchs)
    cibles = reponses(matchs)
    saisons = np.array([m["saison"] for m in matchs])
    divisions = np.array([m["div"] for m in matchs])
    joues = NOMS.index("joues_dom"), NOMS.index("joues_ext")
    lignes, toutes = [], []
    for saison in range(premiere, saisons.max() + 1):
        passe, test = np.flatnonzero((saisons < saison) & (saisons >= saisons.min() + 1)), np.flatnonzero(saisons == saison)
        if not len(test):
            continue
        estimations = Cerveau().apprendre(X[passe], {n: y[passe] for n, y in cibles.items()}).estimer(X[test])
        recent = passe[saisons[passe] >= saison - 3]
        habitudes = {d: {n: float(np.nanmean(y[recent[divisions[recent] == d]])) for n, y in cibles.items()}
                     for d in set(divisions[test]) if (divisions[recent] == d).any()}
        for k, i in enumerate(test):
            if divisions[i] not in habitudes:
                continue
            liste, verite = propositions(estimations, k, habitudes[divisions[i]]), {n: y[i] for n, y in cibles.items()}
            for p in liste:
                toutes.append((saison, p["marche"], p["chance"], p["confiance"], p["apport"], resultat(p["marche"], verite)))
            choix = choisir(liste, X[i, joues[0]], X[i, joues[1]])
            if choix:
                lignes.append({**choix, "saison": saison, "match": matchs[i], "juste": resultat(choix["marche"], verite)})
        print(f"Saison {saison}-{saison + 1} : {len(test)} matchs étudiés", flush=True)
    return lignes, toutes, saisons


def resume(lignes):
    justes = [l["juste"] for l in lignes if l["juste"] is not None]
    return f"{sum(justes)}/{len(justes)} = {np.mean(justes):.1%}" if justes else "aucun"


TYPES = {"1": "Vainqueur", "2": "Vainqueur", "1X": "Ne perd pas", "X2": "Ne perd pas"}


def pour_le_site(lignes):
    """Ce que montre l'onglet Résultats."""
    regles = [l for l in lignes if l["juste"] is not None]
    def compter(cle):
        groupes = {}
        for ligne in regles:
            groupes.setdefault(cle(ligne), []).append(ligne["juste"])
        return [{"nom": nom, "justes": int(sum(v)), "total": len(v)} for nom, v in groupes.items()]
    journees = {}
    for ligne in regles:
        journees.setdefault(ligne["match"]["jour"], []).append(ligne)
    tickets = [all(jour[i]["juste"] for i in positions) for jour in journees.values()
               for positions, _ in composer_tickets([l["confiance"] for l in jour])]
    ordre = lambda noms: lambda g: noms.index(g["nom"])
    return {
        "niveaux": sorted(compter(lambda l: l["niveau"]), key=ordre(["sûr", "solide"])),
        "tickets": {"justes": sum(tickets), "total": len(tickets)},
        "types": sorted(compter(lambda l: TYPES.get(l["marche"], "Nombre de buts")), key=ordre(["Vainqueur", "Ne perd pas", "Nombre de buts"])),
        "saisons": sorted(compter(lambda l: f"{l['saison']}-{(l['saison'] + 1) % 100:02d}"), key=lambda g: g["nom"], reverse=True),
        # le calendrier : une ligne par pronostic, sur les deux dernières saisons
        "calendrier": [[l["match"]["jour"].isoformat(), donnees.CHAMPIONNATS[l["match"]["div"]], l["match"]["div"], l["match"]["dom"], l["match"]["ext"],
                        "{}-{}".format(*l["match"]["buts"]), l["marche"], libelle(l["marche"], l["match"]), round(l["confiance"], 2), int(l["juste"])]
                       for l in sorted(regles, key=lambda l: l["match"]["jour"]) if l["saison"] >= regles[-1]["saison"] - 1],
    }


if __name__ == "__main__":
    analyse = argparse.ArgumentParser()
    analyse.add_argument("--data", type=Path, default=donnees.DOSSIER)
    analyse.add_argument("--premiere", type=int, default=2017)
    analyse.add_argument("--sauver", type=Path)
    analyse.add_argument("--site", type=Path, help="écrit aussi le fichier de l'onglet Résultats")
    options = analyse.parse_args()
    lignes, toutes, saisons = rejouer(donnees.charger(options.data), options.premiere)
    if options.sauver:
        options.sauver.write_bytes(pickle.dumps((lignes, toutes)))
    if options.site:
        options.site.write_text(json.dumps(pour_le_site(lignes), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for niveau in ("sûr", "solide"):
        print(f"\nNiveau {niveau} : {resume([l for l in lignes if l['niveau'] == niveau])}")
        for saison in sorted({l["saison"] for l in lignes}):
            print(f"  {saison}-{saison + 1} : {resume([l for l in lignes if l['niveau'] == niveau and l['saison'] == saison])}")
    print("\nPar marché :")
    for marche in sorted({l["marche"] for l in lignes}):
        print(f"  {marche:<11}{resume([l for l in lignes if l['marche'] == marche])}")
