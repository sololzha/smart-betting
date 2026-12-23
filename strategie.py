"""Transforme les estimations en pronostics : se taire quand le match n'est pas clair."""

SUR, SOLIDE = .80, .70      # confiance minimum, désaccord déjà retiré
APPORT_MINIMUM = .10        # il faut faire nettement mieux que la moyenne du championnat, sinon le pronostic est banal
EVIDENTS = ("DOM_MARQUE", "EXT_MARQUE", "O1.5", "MT_O0.5")   # souvent vrais, mais ils n'apprennent rien
DEBUT_DE_SAISON = 5         # matchs joués avant de faire confiance à la forme d'une équipe

# marché : (libellé, question, réponse attendue oui/non)
MARCHES = {
    "1": ("{dom} gagne", "dom", True), "2": ("{ext} gagne", "ext", True),
    "1X": ("{dom} ne perd pas", "ext", False), "X2": ("{ext} ne perd pas", "dom", False),
    "O1.5": ("Plus de 1,5 but", "plus15", True), "O2.5": ("Plus de 2,5 buts", "plus25", True),
    "U2.5": ("Moins de 2,5 buts", "plus25", False), "U3.5": ("Moins de 3,5 buts", "plus35", False),
    "BTTS": ("Les deux équipes marquent", "btts", True), "NO_BTTS": ("Une équipe ne marque pas", "btts", False),
    "DOM_MARQUE": ("{dom} marque", "dom_marque", True), "EXT_MARQUE": ("{ext} marque", "ext_marque", True),
    "MT_O0.5": ("Au moins 1 but en 1re mi-temps", "mt_plus05", True),
}


def propositions(estimations, i, habitudes):
    """Tous les marchés du match, du plus sûr au moins sûr."""
    sortie = []
    for code, (_, question, oui) in MARCHES.items():
        moyenne, desaccord = estimations[question][0][i], estimations[question][1][i]
        chance = moyenne if oui else 1 - moyenne
        habitude = habitudes[question] if oui else 1 - habitudes[question]
        sortie.append({"marche": code, "confiance": float(chance - desaccord), "chance": float(chance), "apport": float(chance - habitude)})
    return sorted(sortie, key=lambda p: -p["confiance"])


def choisir(propositions_du_match, joues_dom, joues_ext):
    """Le pronostic sûr qui en dit le plus sur ce match, ou None si l'IA préfère s'abstenir."""
    if min(joues_dom, joues_ext) < DEBUT_DE_SAISON:
        return None
    retenus = [p for p in propositions_du_match
               if p["marche"] not in EVIDENTS and p["confiance"] >= SOLIDE and p["apport"] >= APPORT_MINIMUM]
    if not retenus:
        return None
    choix = max(retenus, key=lambda p: p["apport"])
    return {**choix, "niveau": "sûr" if choix["confiance"] >= SUR else "solide"}


def composer_ticket(confiances):
    """Les deux pronostics les plus sûrs d'une journée, si l'ensemble reste sûr. Rend (positions, confiance) ou None."""
    if len(confiances) < 2:
        return None
    a, b = sorted(range(len(confiances)), key=lambda i: -confiances[i])[:2]
    ensemble = confiances[a] * confiances[b]
    return ((a, b), ensemble) if ensemble >= SOLIDE else None


def resultat(marche, reponses_du_match):
    """True/False, ou None si l'information manque."""
    _, question, oui = MARCHES[marche]
    valeur = reponses_du_match[question]
    return None if valeur != valeur else bool(valeur) == oui


def libelle(marche, match):
    return MARCHES[marche][0].format(dom=match["dom"], ext=match["ext"])
