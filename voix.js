/* Découpage des textes lus à voix haute, partagé par le site (app.js) et par le script qui
   pré-enregistre la voix naturelle (outils/voix.py). Chaque phrase connue a un fichier audio
   audio/voix/<clé>.m4a ; une phrase inconnue est lue par la synthèse vocale du navigateur. */
window.Voix = (() => {
  const propre = t => String(t).replace(/\s+/g, ' ').trim();
  function phrases(t) { return (propre(t).match(/[^.!?…;:]+[.!?…;:]*\s*/g) || [t]).map(propre).filter(x => /[\p{L}\p{N}]/u.test(x)); }
  /* FNV-1a 32 bits, en hexadécimal : même calcul en JavaScript et en Python */
  function cle(t) { let h = 0x811c9dc5; for (const c of propre(t)) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); }
  return { phrases, cle };
})();
