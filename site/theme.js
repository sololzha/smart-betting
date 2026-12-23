'use strict';
// Chargé avant l'affichage, pour ne pas passer du clair au sombre sous les yeux.
{
  const racine = document.documentElement, systeme = matchMedia('(prefers-color-scheme: dark)');
  const origine = racine.dataset.theme;
  const memoire = {};
  // La mémoire du navigateur peut être bloquée : l'application continue alors sans rien retenir.
  window.garde = {
    lire(cle, defaut) {
      if (cle in memoire) return memoire[cle];
      try { return JSON.parse(localStorage.getItem(`foot-ia-${cle}`)) ?? defaut; } catch { return defaut; }
    },
    ecrire(cle, valeur) {
      memoire[cle] = valeur;
      try { localStorage.setItem(`foot-ia-${cle}`, JSON.stringify(valeur)); return true; } catch { return false; }
    }
  };
  window.estSombre = () => racine.dataset.theme ? racine.dataset.theme === 'dark' : systeme.matches;
  window.appliquerTheme = choix => {
    if (choix !== 'auto') racine.dataset.theme = choix;
    else if (origine) racine.dataset.theme = origine;
    else delete racine.dataset.theme;
    for (const meta of document.querySelectorAll('meta[name=theme-color]')) meta.content = window.estSombre() ? '#000000' : '#f4f4f4';
  };
  window.appliquerTheme(window.garde.lire('theme', 'auto'));
}
