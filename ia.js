/* IA du musée. Tout est calculé dans le navigateur : aucun serveur, aucune donnée envoyée, aucune clé.
   Quatre briques, chacune simple et explicable au visiteur :
   1. TF-IDF + similarité cosinus : comprendre de quoi parle chaque œuvre et ce qui intéresse le visiteur.
   2. Échantillonnage de Thompson (bandit manchot, l'algorithme qui porte le nom de la machine à sous) :
      choisir les salles à proposer en équilibrant « ce qu'il aime » et « ce qu'il n'a pas encore essayé ».
   3. Classement Elo : estimer le niveau du visiteur et régler la difficulté du duel « Avant ou après ? ».
   4. Stratégie de bluff du croupier : bluffer plus souvent quand le visiteur est sûr de lui.
   IA.charger(oeuvres) doit être appelé une fois, avec la liste des œuvres réelles. */
window.IA = (() => {
  const CLE = 'musee-ia';
  const VIDES = new Set(('alors aussi autre avant avec avoir bien car cela celle celui cent ces cette chaque comme dans depuis des deux donc dont elle elles entre est et etre eux fait faire fois font ici ils jamais leur leurs mais meme mille moins nous par parmi pas pendant peut plus pour premier premiere pres puis quand que quel quelle qui sans selon ses son sont sous sur tous tout toute toutes tres une vers vous ainsi annee annees apres grand grande grandes jour mois nouveau nouvelle personnes pays partie premiers prix etait avait sera seront peuvent pouvoir ont plusieurs fin debut ans janvier fevrier mars avril juin juillet aout septembre octobre novembre decembre autorise utilise permet devient recoit adopte adoptent cree reste reussite reussites monde ensemble recoivent contre').split(' '));

  /* ---------- 1. TF-IDF ---------- */
  const sansAccent = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  const racine = m => m.length > 5 ? m.replace(/(ement|ations?|iques?|euses?|eurs?|ees?|es|s|x)$/, '') : m.replace(/s$/, '');
  function mots(t) {
    return sansAccent(t.toLowerCase()).split(/[^a-z0-9]+/).filter(m => m.length > 3 && !VIDES.has(m) && !/^\d+$/.test(m)).map(racine);
  }
  let oeuvres = [], vecteurs = new Map(), libelles = new Map(), idf = new Map();
  function charger(liste) {
    oeuvres = liste;
    const docs = liste.map(o => { const ms = mots(`${o.titre} ${o.titre} ${o.texte}`); return { o, ms }; });
    const df = new Map();
    docs.forEach(d => new Set(d.ms).forEach(m => df.set(m, (df.get(m) || 0) + 1)));
    const N = docs.length;
    df.forEach((n, m) => idf.set(m, Math.log(1 + N / n)));
    docs.forEach(d => {
      const tf = new Map(); d.ms.forEach(m => tf.set(m, (tf.get(m) || 0) + 1));
      const v = new Map(); let n2 = 0;
      tf.forEach((c, m) => { const w = (1 + Math.log(c)) * Math.log(1 + N / df.get(m)); v.set(m, w); n2 += w * w; });
      const n = Math.sqrt(n2) || 1; v.forEach((w, m) => v.set(m, w / n));
      vecteurs.set(d.o.id, v);
    });
    /* mot lisible pour chaque racine (le premier rencontré) */
    liste.forEach(o => `${o.titre} ${o.texte}`.toLowerCase().split(/[^a-zà-öø-ÿ0-9]+/).forEach(m => { const r = racine(sansAccent(m)); if (!libelles.has(r) && m.length > 3) libelles.set(r, m); }));
  }
  const cosinus = (a, b) => { let s = 0; const [p, g] = a.size < b.size ? [a, b] : [b, a]; p.forEach((w, m) => { const x = g.get(m); if (x) s += w * x; }); return s; };

  /* ---------- État du visiteur (gardé dans ce navigateur) ---------- */
  let E;
  const vierge = () => ({ signaux: {}, salles: {}, elo: 1000, duels: 0, bluffs: { faits: 0, demasques: 0 } });
  try { E = { ...vierge(), ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch (e) { E = vierge(); }
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(E)); } catch (e) {} };
  function oublier() { E = vierge(); sauver(); }

  /* Signal d'intérêt : ouvrir une œuvre (+1), l'écouter (+1,5), « ça m'intéresse » (+2), « pas pour moi » (-1) */
  function signal(id, poids) {
    E.signaux[id] = Math.max(-2, Math.min(6, (E.signaux[id] || 0) + poids));
    const o = oeuvres.find(x => x.id === id);
    if (o) { const b = E.salles[o.salle] || { a: 1, b: 1 }; if (poids > 0) b.a += Math.min(poids, 2); else b.b += 1; E.salles[o.salle] = b; }
    sauver();
  }
  /* Profil = somme des vecteurs des œuvres aimées, pondérée par le signal */
  function profil() {
    const p = new Map(); let n2 = 0;
    Object.entries(E.signaux).forEach(([id, s]) => { const v = vecteurs.get(id); if (!v || !s) return; v.forEach((w, m) => p.set(m, (p.get(m) || 0) + w * s)); });
    p.forEach(w => n2 += w * w); const n = Math.sqrt(n2) || 1; p.forEach((w, m) => p.set(m, w / n));
    return p;
  }
  function interets(k = 6) {
    return [...profil().entries()].filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1]).slice(0, k).map(([m]) => libelles.get(m) || m);
  }

  /* ---------- 2. Échantillonnage de Thompson ---------- */
  function gamma(k) { /* Marsaglia et Tsang */
    if (k < 1) return gamma(k + 1) * Math.pow(Math.random(), 1 / k);
    const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) { let x, v; do { const u1 = Math.random(), u2 = Math.random(); x = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = Math.random(); if (u < 1 - .0331 * x ** 4 || Math.log(u) < .5 * x * x + d * (1 - v + Math.log(v))) return d * v; }
  }
  const beta = (a, b) => { const x = gamma(a); return x / (x + gamma(b)); };
  const salle = s => E.salles[s] || { a: 1, b: 1 };
  function preferences(ids) { return ids.map(s => { const { a, b } = salle(s); return { id: s, moyenne: a / (a + b), essais: a + b - 2 }; }); }

  /* ---------- Roulette guidée : probabilité de chaque case ---------- */
  /* Score d'une œuvre = 55 % ressemblance avec le profil + 30 % tirage de Thompson pour sa salle + 15 % nouveauté,
     réduit si l'œuvre est déjà vue (on veut faire découvrir).
     Puis softmax, mélangé avec 15 % d'uniforme : toutes les cases restent possibles. Le zéro (aile du futur) garde 1/37. */
  function probabilites(vus) {
    const p = profil(), tirages = {};
    const scores = oeuvres.map(o => {
      if (!(o.salle in tirages)) { const { a, b } = salle(o.salle); tirages[o.salle] = beta(a, b); }
      const sim = p.size ? Math.max(0, cosinus(p, vecteurs.get(o.id))) : 0;
      const neuf = vus.has(o.id) ? 0 : 1;
      return (.55 * sim + .30 * tirages[o.salle] + .15 * neuf) * (neuf ? 1 : .6);
    });
    const T = .14, mx = Math.max(...scores), ex = scores.map(s => Math.exp((s - mx) / T)), z = ex.reduce((a, b) => a + b, 0);
    const reste = 36 / 37;
    const pr = {}; oeuvres.forEach((o, i) => { pr[o.id] = reste * (.85 * ex[i] / z + .15 / oeuvres.length); });
    return { pr, zero: 1 / 37, tirages };
  }
  /* Pourquoi cette œuvre ? mots partagés avec le profil, salle préférée, nouveauté */
  function pourquoi(o, vus) {
    const p = profil(), v = vecteurs.get(o.id), r = [];
    if (p.size && v) {
      const com = [...v.keys()].filter(m => (p.get(m) || 0) > 0).sort((a, b) => p.get(b) * v.get(b) - p.get(a) * v.get(a)).slice(0, 3).map(m => libelles.get(m) || m);
      if (com.length) r.push(`proche de ce que tu as aimé : ${com.join(', ')}`);
    }
    const s = salle(o.salle); if (s.a + s.b > 3 && s.a / (s.a + s.b) > .6) r.push('dans une salle qui te plaît');
    if (!vus.has(o.id)) r.push('pas encore vue');
    return r.length ? r : ['pour te faire découvrir autre chose'];
  }

  /* ---------- 3. Elo : niveau du visiteur au duel « Avant ou après ? » ---------- */
  /* Difficulté d'une paire : plus les deux dates sont proches, plus c'est dur. */
  const difficulte = ecart => 1500 - 70 * Math.min(ecart, 15);
  const chance = (elo, d) => 1 / (1 + Math.pow(10, (d - elo) / 400));
  /* Choisit l'écart d'années qui donne au visiteur environ 70 % de chances : ni trop facile, ni décourageant. */
  function ecartCible() { const d = E.elo + 400 * Math.log10(1 / .7 - 1); return Math.max(1, Math.min(15, Math.round((1500 - d) / 70))); }
  function paire(liste) {
    const g = ecartCible(); let best = [], bd = 1e9;
    for (let i = 0; i < liste.length; i++) for (let j = 0; j < liste.length; j++) {
      const a = liste[i], b = liste[j]; if (i === j || a.annee === b.annee) continue;
      const d = Math.abs(Math.abs(a.annee - b.annee) - g) + Math.random() * .9;
      if (d < bd - .5) { bd = d; best = [[a, b]]; } else if (Math.abs(d - bd) <= .5) best.push([a, b]);
    }
    const [a, b] = best[Math.floor(Math.random() * best.length)];
    return { a, b, ecart: Math.abs(a.annee - b.annee), chance: chance(E.elo, difficulte(Math.abs(a.annee - b.annee))) };
  }
  function resultatDuel(p, gagne) { E.elo = Math.round(E.elo + 32 * ((gagne ? 1 : 0) - p.chance)); E.duels++; sauver(); return E.elo; }

  /* ---------- 4. Le croupier bluffe ---------- */
  /* Plus tes chances sont grandes, plus il bluffe (entre 10 % et 35 %) : il tente de te faire douter quand tu es en confiance. */
  function croupier(p) {
    const taux = Math.max(.1, Math.min(.35, .1 + .5 * (p.chance - .5)));
    const verite = p.b.annee > p.a.annee ? 'apres' : 'avant', bluff = Math.random() < taux;
    return { dit: bluff ? (verite === 'apres' ? 'avant' : 'apres') : verite, bluff, taux, verite };
  }
  /* compté seulement quand la donne est jouée */
  const bluffJoue = (bluff, vu) => { if (bluff) E.bluffs.faits++; if (vu) E.bluffs.demasques++; sauver(); };

  /* ---------- Recherche pour le copilote : requête -> œuvres classées par similarité cosinus ---------- */
  const SYN = { malaria: 'paludisme', planete: 'planete exoplanete', ia: 'intelligence artificielle', robot: 'robot intelligence', rechauffement: 'climat climatique', climatique: 'climat', ocean: 'ocean haute mer', fusee: 'fusee lanceur spatial', vaccins: 'vaccin', handicap: 'handicapees', femmes: 'femme filles', ecole: 'education', adn: 'adn genetique' };
  function vecteurRequete(texte) {
    const ms = mots(sansAccent(texte.toLowerCase()).split(/[^a-z0-9]+/).map(m => SYN[m] ? m + ' ' + SYN[m] : m).join(' '));
    const v = new Map(); let n2 = 0;
    ms.forEach(m => { const w = idf.get(m); if (w) v.set(m, (v.get(m) || 0) + w); });
    v.forEach(w => n2 += w * w); const n = Math.sqrt(n2) || 1; v.forEach((w, m) => v.set(m, w / n));
    return v;
  }
  function chercher(texte, k = 5) {
    const q = vecteurRequete(texte);
    if (!q.size) return [];
    return oeuvres.map(o => ({ o, score: cosinus(q, vecteurs.get(o.id)), mots: [...q.keys()].filter(m => vecteurs.get(o.id).has(m)).map(m => libelles.get(m) || m) }))
      .filter(r => r.score > 0).sort((a, b) => b.score - a.score).slice(0, k);
  }

  return { charger, chercher, signal, interets, preferences, probabilites, pourquoi, paire, resultatDuel, croupier, bluffJoue, oublier, ecartCible,
    get etat() { return E; } };
})();
