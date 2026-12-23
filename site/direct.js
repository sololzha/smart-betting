'use strict';
// Scores en direct, lus chez ESPN par l'application elle-même : rien à attendre de la mise à jour du site.
{
  const LIGUES = {E0: 'eng.1', E1: 'eng.2', E2: 'eng.3', F1: 'fra.1', F2: 'fra.2', SP1: 'esp.1', SP2: 'esp.2', I1: 'ita.1', I2: 'ita.2', D1: 'ger.1', D2: 'ger.2', N1: 'ned.1', B1: 'bel.1', P1: 'por.1', T1: 'tur.1', SC0: 'sco.1'};
  const clubs = new Map(Object.entries(window.LOGOS).map(([nom, numero]) => [String(numero), nom]));
  const jourAmericain = new Intl.DateTimeFormat('en-CA', {timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'});   // ESPN classe ses matchs par jour de New York
  const scores = new Map();
  const cle = m => `${m.domicile}|${m.exterieur}`;

  window.direct = {
    de: m => scores.get(cle(m)),
    // vrai, faux ou null selon le score final
    verdict(marche, buts) {
      const [a, b] = buts;
      return {1: a > b, 2: b > a, '1X': a >= b, X2: b >= a, 'O1.5': a + b > 1, 'O2.5': a + b > 2, 'U2.5': a + b < 3, 'U3.5': a + b < 4, BTTS: a > 0 && b > 0, NO_BTTS: !(a > 0 && b > 0), DOM_MARQUE: a > 0, EXT_MARQUE: b > 0}[marche] ?? null;
    },
    // les matchs commencés dont on n'a pas encore le résultat final
    aSuivre: matchs => matchs.filter(m => m.instant && m.instant <= new Date(Date.now() + 3e5) && Date.now() - m.instant < 1296e5 && !['fini', 'reporte'].includes(scores.get(cle(m))?.etat)),
    // rend vrai si un score a changé
    async lire(matchs) {
      const demandes = new Set(matchs.filter(m => LIGUES[m.div]).map(m => `${LIGUES[m.div]}/scoreboard?dates=${jourAmericain.format(m.instant).replaceAll('-', '')}`));
      let change = false;
      await Promise.all([...demandes].map(async adresse => {
        try {
          const reponse = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${adresse}`);
          if (!reponse.ok) return;
          for (const e of (await reponse.json()).events ?? []) {
            const camps = Object.fromEntries(e.competitions[0].competitors.map(c => [c.homeAway, c])), type = e.status.type;
            const [domicile, exterieur] = ['home', 'away'].map(c => clubs.get(String(camps[c]?.team.id)));
            const etat = ['STATUS_FULL_TIME', 'STATUS_FINAL'].includes(type.name) ? 'fini' : ['STATUS_POSTPONED', 'STATUS_CANCELED', 'STATUS_ABANDONED'].includes(type.name) ? 'reporte' : type.state === 'in' ? 'direct' : null;
            if (!domicile || !exterieur || !etat) continue;
            const nouveau = {etat, buts: [Number(camps.home.score), Number(camps.away.score)], minute: type.name === 'STATUS_HALFTIME' ? 'Mi-temps' : e.status.displayClock};
            const nom = `${domicile}|${exterieur}`;
            if (JSON.stringify(scores.get(nom)) !== JSON.stringify(nouveau)) { scores.set(nom, nouveau); change = true; }
          }
        } catch { /* hors ligne : on réessaiera dans une minute */ }
      }));
      return change;
    }
  };
}
