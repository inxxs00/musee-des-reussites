/* Liste toutes les phrases que le site lit à voix haute (mêmes formules que app.js).
   Usage : node outils/textes-voix.js > phrases.json */
const fs = require('fs'), path = require('path');
global.window = {};
const lire = f => eval(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
lire('data.js'); lire('voix.js'); lire('boutique-data.js'); lire('boutique.js');
const M = window.MUSEE, V = window.Voix;
const salle = id => M.salles.find(s => s.id === id) || (M.collections || []).find(s => s.id === id);
const nomLieu = s => (M.salles.some(x => x.id === s.id) ? 'Salle ' : '') + s.nom;
const trouve = id => M.oeuvres.find(o => o.id === id) || M.futur.find(o => o.id === id);
const textes = [
  'Bonjour, et bienvenue au musée des réussites. Je vais te lire les œuvres, à ton rythme.',
  'Voici ma voix. Elle te plaît ?'
];
[...M.salles, ...(M.collections || [])].forEach(s => {
  const os = M.oeuvres.filter(o => o.salle === s.id).sort((a, b) => a.annee - b.annee);
  textes.push(`${nomLieu(s)}. ${s.intro} ` + os.map(o => `${o.date}. ${o.titre}.`).join(' '));
});
[...M.oeuvres, ...M.futur].forEach(o => {
  [o.texte, o.simple].filter(Boolean).forEach(t => textes.push(`${o.titre}. ${o.date || o.annee}. ${o.salle ? '' : 'Fiction. '}${t}`));
});
M.visite.forEach((e, i) => textes.push(`Étape ${i + 1}. ${e.titre}. ${e.texte}`));
const E = M.ephemere;
textes.push(`Exposition éphémère : ${E.titre}. ${E.intro} ` + E.oeuvres.map(trouve).map(o => `${o.date}. ${o.titre}.`).join(' '));
M.quiz.forEach((q, i) => textes.push(`Question ${i + 1}. ${q.q} ` + q.choix.map((x, j) => `Réponse ${j + 1} : ${x}.`).join(' ')));
/* Boutique caméléon : résumé de chaque produit, pour chaque niveau */
textes.push(...window.Boutique.textesAudio());
const vues = new Map();
textes.forEach(t => V.phrases(t).forEach(p => vues.set(V.cle(p), p)));
process.stdout.write(JSON.stringify([...vues].map(([cle, texte]) => ({ cle, texte })), null, 1));
