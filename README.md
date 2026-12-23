# Foot IA

Pronostique 16 championnats sans regarder les cotes, et s'abstient quand un match n'est pas clair.

    pip install -r requirements.txt
    python predire.py      # met à jour les données, écrit site/data/pronostics.json et journal.json
    python evaluer.py --site site/data/fiabilite.json   # rejoue les saisons passées (environ 5 minutes)
    python -m unittest     # vérifie les règles

Pour voir l'application sur ce PC : double-clic sur `site/index.html`.

GitHub refait tout chaque heure (`.github/workflows/mise-a-jour.yml`). Si le téléchargement échoue, l'ancienne version reste en ligne.

| Fichier | Rôle |
|---|---|
| `donnees.py` | télécharge et lit les matchs (football-data.co.uk) |
| `espn.py` | calendrier et scores récents (ESPN, sans clé) |
| `connaissance.py` | niveau, attaque, défense, forme, fatigue, classement, duels |
| `cerveau.py` | six avis par question ; la confiance baisse s'ils divergent |
| `strategie.py` | choisit le pronostic sûr le plus parlant ou s'abstient |
| `predire.py` | prochains matchs, raisons et journal |
| `evaluer.py` | taux de réussite sur des saisons jamais vues |
| `site/packs.js` | points, OTB Pack et vitrine ; `sachet.js` et `metal.js` dessinent la 3D, `objets.js` liste les objets |

Non pris en compte : blessures, suspensions, compositions, météo, coupes.
