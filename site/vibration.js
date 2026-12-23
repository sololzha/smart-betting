'use strict';
// Petit retour sous le doigt. Android : vibration. iPhone : aucun accès direct, on bascule donc un interrupteur
// invisible, qu'iOS accompagne lui-même d'un léger « toc » (sans effet sur les versions qui ne le permettent pas).
{
  const tactile = matchMedia('(pointer: coarse)');
  let interrupteur = null;
  if (!navigator.vibrate) {
    interrupteur = document.createElement('label');
    interrupteur.className = 'cache';
    interrupteur.setAttribute('aria-hidden', 'true');
    const bouton = document.createElement('input');
    bouton.type = 'checkbox';
    bouton.tabIndex = -1;
    bouton.setAttribute('switch', '');
    interrupteur.append(bouton);
    document.body.append(interrupteur);
  }
  window.vibrer = () => {
    if (!tactile.matches) return;
    if (interrupteur) interrupteur.click();
    else navigator.vibrate(6);
  };
  document.addEventListener('click', e => {
    const cible = e.target.closest?.('button, summary');
    if (!cible || cible.disabled || !e.isTrusted || !tactile.matches) return;
    if (interrupteur) interrupteur.click();
    else navigator.vibrate(cible.classList.contains('suivre') ? 18 : 9);
  }, {capture: true});
}
