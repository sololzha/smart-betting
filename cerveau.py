"""Plusieurs avis indépendants par question ; l'IA baisse sa confiance quand ils divergent."""
import numpy as np
from joblib import Parallel, delayed
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

QUESTIONS = {
    "dom": lambda a, b, m: a > b,
    "ext": lambda a, b, m: b > a,
    "plus15": lambda a, b, m: a + b > 1,
    "plus25": lambda a, b, m: a + b > 2,
    "plus35": lambda a, b, m: a + b > 3,
    "btts": lambda a, b, m: a > 0 and b > 0,
    "dom_marque": lambda a, b, m: a > 0,
    "ext_marque": lambda a, b, m: b > 0,
    "mt_plus05": lambda a, b, m: None if m is None else sum(m) > 0,
}
AVIS = 3


def reponses(matchs):
    sortie = {}
    for nom, question in QUESTIONS.items():
        valeurs = [question(*match["buts"], match["mi_temps"]) for match in matchs]
        sortie[nom] = np.array([np.nan if v is None else float(v) for v in valeurs])
    return sortie


def _apprendre(X, y, graine):
    connus = np.flatnonzero(~np.isnan(y))
    tirage = np.random.default_rng(graine).choice(connus, len(connus))
    arbres = HistGradientBoostingClassifier(max_iter=130, learning_rate=.04, max_leaf_nodes=12, min_samples_leaf=250,
                                            l2_regularization=20, max_features=.4, random_state=graine)
    lineaire = make_pipeline(SimpleImputer(), StandardScaler(), LogisticRegression(C=.01, max_iter=500))
    return [modele.fit(X[tirage], y[tirage]) for modele in (arbres, lineaire)]


class Cerveau:
    def apprendre(self, X, cibles, coeurs=-1):
        taches = [(nom, graine) for nom in cibles for graine in range(AVIS)]
        modeles = Parallel(n_jobs=coeurs)(delayed(_apprendre)(X, cibles[nom], graine) for nom, graine in taches)
        self.modeles = {nom: [] for nom in cibles}
        for (nom, _), paire in zip(taches, modeles):
            self.modeles[nom] += paire
        return self

    def estimer(self, X):
        """{question: (probabilité moyenne, désaccord entre les avis)}"""
        sortie = {}
        for nom, modeles in self.modeles.items():
            avis = np.array([modele.predict_proba(X)[:, 1] for modele in modeles])
            sortie[nom] = avis.mean(0), avis.std(0)
        return sortie
