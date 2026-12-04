/* Charge les scripts du musée dans le DOM simulé, dans le même ordre que index.html. */
const SCRIPTS = {
  'data.js': () => import('../data.js'),
  'voix.js': () => import('../voix.js'),
  'ia.js': () => import('../ia.js'),
  'copilote.js': () => import('../copilote.js'),
  'boutique-data.js': () => import('../boutique-data.js'),
  'boutique.js': () => import('../boutique.js')
};
export async function charger(...fichiers) {
  for (const f of fichiers) await SCRIPTS[f]();
}
